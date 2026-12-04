// tests/re_triage_verify.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quarscope-re-verify-'));
process.env.QUARSCOPE_DATA_DIR = tmp;

const re = require('../src/re_triage');
const verify = require('../src/re_triage_verify');

function pair() {
  const result = re.triage(process.execPath);
  assert.equal(result.ok, true, result.error);
  const markdown = re.toMarkdown(result);
  const paths = re.writeEvidence(result, markdown);
  return { result, markdown, paths };
}

test('scoreBreakdown sums to score and appears in the report', () => {
  const { result, markdown, paths } = pair();
  const raw = result.scoreBreakdown.reduce((sum, item) => sum + item.weight, 0);
  assert.equal(result.scoreRaw, raw);
  assert.equal(result.score, Math.min(100, raw));
  assert.match(markdown, /## Score breakdown/);
  const evidence = JSON.parse(fs.readFileSync(paths.json, 'utf8'));
  assert.equal(evidence.scoreRaw, raw);
  assert.deepEqual(evidence.scoreBreakdown, result.scoreBreakdown);
});

test('verifier passes a matching report and input', () => {
  const { paths } = pair();
  const result = verify.verifyEvidence(paths.json, { input: process.execPath });
  assert.equal(result.ok, true, JSON.stringify(result.checks, null, 2));
  assert.ok(result.checks.find((c) => c.name === 'report-hash' && c.ok === true));
  assert.ok(result.checks.find((c) => c.name === 'report-declared-hash' && c.ok === true));
  assert.ok(result.checks.find((c) => c.name === 'input-hashes' && c.ok === true));
  assert.ok(result.checks.find((c) => c.name === 'score' && c.ok === true));
});

test('verifier accepts a report saved with CRLF line endings', () => {
  const { paths } = pair();
  const report = fs.readFileSync(paths.markdown, 'utf8').replace(/\n/g, '\r\n');
  fs.writeFileSync(paths.markdown, report);
  const result = verify.verifyEvidence(paths.json, { input: process.execPath });
  assert.equal(result.ok, true, JSON.stringify(result.checks, null, 2));
});

test('verifier fails when the report is changed', () => {
  const { paths } = pair();
  const report = fs.readFileSync(paths.markdown, 'utf8');
  fs.writeFileSync(paths.markdown, report.replace('## Verdict', '## Verdict\n\nTampered'));
  const result = verify.verifyEvidence(paths.json, { input: process.execPath });
  assert.equal(result.ok, false);
  assert.equal(result.checks.find((c) => c.name === 'report-hash').ok, false);
});

test('verifier fails when the evidence score is changed', () => {
  const { paths } = pair();
  const evidence = JSON.parse(fs.readFileSync(paths.json, 'utf8'));
  evidence.score = evidence.score === 99 ? 98 : 99;
  fs.writeFileSync(paths.json, JSON.stringify(evidence));
  const result = verify.verifyEvidence(paths.json, { input: process.execPath });
  assert.equal(result.ok, false);
  assert.equal(result.checks.find((c) => c.name === 'score').ok, false);
});

test('verifier warns, but does not fail, when the input is unavailable', () => {
  const { paths } = pair();
  const evidence = JSON.parse(fs.readFileSync(paths.json, 'utf8'));
  evidence.input.path = path.join(tmp, 'missing-sample.exe');
  fs.writeFileSync(paths.json, JSON.stringify(evidence));
  const result = verify.verifyEvidence(paths.json, { report: paths.markdown });
  assert.equal(result.ok, true);
  assert.ok(result.warnings.some((warning) => /Input file not found/i.test(warning)));
  assert.ok(result.checks.find((c) => c.name === 'input-hashes' && c.skipped === true));
});

test('published evidence schema parses and declares v1', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schemas', 'quarscope.re-triage-1.schema.json'), 'utf8'));
  assert.equal(schema.properties.schema.const, 'quarscope.re-triage/1');
  assert.ok(schema.properties.scoreBreakdown);
  assert.ok(schema.required.includes('reportSha256'));
});

test('legacy evidence schema remains published', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schemas', 'aegis.re-triage-1.schema.json'), 'utf8'));
  assert.equal(schema.properties.schema.const, 'aegis.re-triage/1');
});

test('verifier accepts the legacy schema with a warning', () => {
  const { paths } = pair();
  const evidence = JSON.parse(fs.readFileSync(paths.json, 'utf8'));
  evidence.schema = 'aegis.re-triage/1';
  fs.writeFileSync(paths.json, JSON.stringify(evidence));
  const result = verify.verifyEvidence(paths.json, { input: process.execPath });
  assert.equal(result.ok, true, JSON.stringify(result.checks, null, 2));
  assert.ok(result.warnings.some((warning) => /Legacy Aegis RE schema/.test(warning)));
});

test('config prefers QUARSCOPE_DATA_DIR and still honors AEGISAI_DATA_DIR', () => {
  const configPath = require.resolve('../src/core/config');
  const oldQ = process.env.QUARSCOPE_DATA_DIR;
  const oldA = process.env.AEGISAI_DATA_DIR;
  try {
    process.env.QUARSCOPE_DATA_DIR = 'C:\\quarscope-data';
    process.env.AEGISAI_DATA_DIR = 'C:\\aegis-data';
    delete require.cache[configPath];
    assert.equal(require(configPath).DATA_DIR, 'C:\\quarscope-data');
    delete process.env.QUARSCOPE_DATA_DIR;
    delete require.cache[configPath];
    assert.equal(require(configPath).DATA_DIR, 'C:\\aegis-data');
  } finally {
    if (oldQ === undefined) delete process.env.QUARSCOPE_DATA_DIR; else process.env.QUARSCOPE_DATA_DIR = oldQ;
    if (oldA === undefined) delete process.env.AEGISAI_DATA_DIR; else process.env.AEGISAI_DATA_DIR = oldA;
    delete require.cache[configPath];
  }
});

test('legacy bin alias still runs', () => {
  const result = spawnSync(process.execPath, [path.join(__dirname, '..', 'bin', 'aegis-re.js'), '--version'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout.trim(), /^\d+\.\d+\.\d+/);
});

test('standalone bin runs triage and verify without the harness', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quarscope-re-bin-'));
  try {
    const files = [
      'bin/quarscope-re.js',
      'src/re_triage.js',
      'src/re_triage_verify.js',
      'src/version.js',
      'src/core/config.js',
      'src/ioc_import.js',
      'schemas/quarscope.re-triage-1.schema.json',
    ];
    for (const file of files) {
      const dest = path.join(dir, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(__dirname, '..', file), dest);
    }
    const env = Object.assign({}, process.env, { QUARSCOPE_DATA_DIR: path.join(dir, 'data') });
    const bin = path.join(dir, 'bin', 'quarscope-re.js');
    const triage = spawnSync(process.execPath, [bin, 'triage', process.execPath, '--json'], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(triage.status, 0, triage.stderr || triage.stdout);
    const output = JSON.parse(triage.stdout);
    assert.equal(output.ok, true);
    assert.ok(fs.existsSync(output.evidence));
    assert.ok(fs.existsSync(output.report));

    const checked = spawnSync(process.execPath, [bin, 'verify', output.evidence, '--input', process.execPath, '--json'], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(checked.status, 0, checked.stderr || checked.stdout);
    assert.equal(JSON.parse(checked.stdout).ok, true);

    const report = fs.readFileSync(output.report, 'utf8');
    fs.writeFileSync(output.report, report.replace('## Findings', '## Findings\n\nTampered'));
    const bad = spawnSync(process.execPath, [bin, 'verify', output.evidence, '--report', output.report, '--json'], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.equal(JSON.parse(bad.stdout).ok, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
