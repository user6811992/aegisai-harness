const { test, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Isolate the trust ledger before loading modules that resolve its path.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegisai-policy-'));
process.env.AEGISAI_DATA_DIR = dir;
const bs = require('../src/backend_setup');
const trust = require('../src/model_trust');

const modelPath = path.join(dir, 'candidate.gguf');
const payload = Buffer.from('bytes used only for a stable sha256');
fs.writeFileSync(modelPath, payload);
const sha = crypto.createHash('sha256').update(payload).digest('hex');
const savedAllowlist = process.env.AEGISAI_MODEL_ALLOWLIST;
const savedOverride = process.env.AEGISAI_ALLOW_UNTRUSTED_MODEL;

after(() => {
  for (const [key, value] of [['AEGISAI_MODEL_ALLOWLIST', savedAllowlist], ['AEGISAI_ALLOW_UNTRUSTED_MODEL', savedOverride]]) {
    if (value == null) delete process.env[key]; else process.env[key] = value;
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('model policy applies only to local GGUF llamacpp launches', async () => {
  delete process.env.AEGISAI_MODEL_ALLOWLIST;
  const policy = await bs.modelPolicy('llamacpp', { model: modelPath });
  assert.equal(policy.applies, true);
  assert.equal(policy.sha256, sha);
  assert.equal(policy.quarantined, false);
  assert.equal(policy.trusted, false);
  assert.equal(policy.canary, null);

  assert.equal((await bs.modelPolicy('ollama', { model: 'qwen' })).applies, false);
  assert.equal((await bs.modelPolicy('openai', { model: modelPath })).applies, false);
  const notGguf = path.join(dir, 'candidate.bin');
  fs.writeFileSync(notGguf, 'x');
  assert.equal((await bs.modelPolicy('llamacpp', { model: notGguf })).applies, false);
});

test('a passed canary is not quarantined; a failed one blocks launch', async () => {
  delete process.env.AEGISAI_MODEL_ALLOWLIST;
  trust.observe({ sha256: sha, source: 'local', sizeBytes: payload.length });
  trust.setCanary(sha, { version: 1, passed: true, cases: [{ id: 'a', passed: true }] });
  assert.equal((await bs.modelPolicy('llamacpp', { model: modelPath })).quarantined, false);

  trust.setCanary(sha, { version: 1, passed: false, cases: [{ id: 'a', passed: false }] });
  trust.setTrusted(sha, true, 'human decision');
  process.env.AEGISAI_ALLOW_UNTRUSTED_MODEL = '1';
  const blocked = await bs.ensure('llamacpp', {
    confirmed: true, start: true, model: modelPath, allowUntrusted: true,
    url: 'http://127.0.0.1:65533',
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'MODEL_QUARANTINED');
  assert.equal(blocked.modelPolicy.quarantined, true);
  assert.equal(blocked.started, undefined);
});

test('explicit SHA allowlist is enforced and does not erase quarantine', async () => {
  trust.setCanary(sha, { version: 1, passed: true, cases: [{ id: 'a', passed: true }] });
  const other = 'b'.repeat(64);

  let policy = await bs.modelPolicy('llamacpp', { model: modelPath, modelAllowlist: [other] });
  assert.equal(policy.allowlistActive, true);
  assert.equal(policy.allowlisted, false);
  const denied = await bs.ensure('llamacpp', {
    confirmed: true, start: true, model: modelPath, modelAllowlist: [other],
    url: 'http://127.0.0.1:65533',
  });
  assert.equal(denied.code, 'MODEL_NOT_ALLOWLISTED');

  policy = await bs.modelPolicy('llamacpp', { model: modelPath, modelAllowlist: [sha] });
  assert.equal(policy.allowlisted, true);
  process.env.AEGISAI_MODEL_ALLOWLIST = other;
  assert.equal((await bs.modelPolicy('llamacpp', { model: modelPath })).allowlisted, false);

  process.env.AEGISAI_MODEL_ALLOWLIST = sha;
  trust.setCanary(sha, { version: 1, passed: false, cases: [{ id: 'a', passed: false }] });
  policy = await bs.modelPolicy('llamacpp', { model: modelPath });
  assert.equal(policy.allowlisted, true);
  assert.equal(policy.quarantined, true);
});
