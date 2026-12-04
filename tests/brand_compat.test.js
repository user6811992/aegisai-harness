const { test } = require('node:test');
const assert = require('node:assert');
const { BRAND, env, mapLegacyEnv } = require('../src/brand');

test('brand: exposes the QuarScope names and legacy aliases', () => {
  assert.equal(BRAND.name, 'QuarScope');
  assert.equal(BRAND.harness, 'QuarScope Harness');
  assert.equal(BRAND.re, 'QuarScope RE');
  assert.equal(BRAND.legacyHarness, 'AegisAi Harness');
  assert.equal(BRAND.legacyRe, 'AegisAI RE');
});

test('brand: QUARSCOPE_* env maps to the legacy AEGISAI_* reads', () => {
  const source = { QUARSCOPE_TOKEN: 'new-token', QUARSCOPE_DATA_DIR: '/tmp/qs' };
  mapLegacyEnv(source);
  assert.equal(source.AEGISAI_TOKEN, 'new-token');
  assert.equal(source.AEGISAI_DATA_DIR, '/tmp/qs');
});

test('brand: new prefix wins when both are set', () => {
  const source = { QUARSCOPE_TOKEN: 'new', AEGISAI_TOKEN: 'old' };
  mapLegacyEnv(source);
  assert.equal(source.AEGISAI_TOKEN, 'new');
  assert.equal(env('TOKEN', '', source), 'new');
});

test('brand: legacy-only config is untouched and env() falls back', () => {
  const source = { AEGISAI_MODEL: 'legacy-model' };
  mapLegacyEnv(source);
  assert.equal(source.AEGISAI_MODEL, 'legacy-model');
  assert.equal(env('MODEL', 'default', source), 'legacy-model');
  assert.equal(env('MISSING', 'fallback', source), 'fallback');
});

test('brand: package exposes the quarscope CLI alias', () => {
  const pkg = require('../package.json');
  assert.equal(pkg.bin.quarscope, 'src/index.js');
  assert.equal(pkg.bin.aegisai, 'src/index.js');
});
