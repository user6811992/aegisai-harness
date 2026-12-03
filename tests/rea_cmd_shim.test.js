const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const rea = require('../src/rea');

test('rea: status handles a Windows .cmd shim', { skip: process.platform !== 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rea-shim-'));
  const shim = path.join(dir, 'rea.cmd');
  fs.writeFileSync(shim, '@echo off\r\necho 7.0.0\r\n');

  const previous = process.env.REA_BIN;
  process.env.REA_BIN = shim;
  try {
    const status = rea.status();
    assert.equal(status.available, true);
    assert.equal(status.version.ok, true);
    assert.match(status.version.version, /7\.0\.0/);
  } finally {
    if (previous === undefined) delete process.env.REA_BIN;
    else process.env.REA_BIN = previous;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
