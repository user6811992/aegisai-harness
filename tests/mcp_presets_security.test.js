const { test } = require('node:test');
const assert = require('node:assert');
const { buildPresets } = require('../src/mcp_presets');

test('mcp presets: security-fixed versions are pinned', () => {
  const presets = buildPresets(['fs', 'git', 'fetch', 'memory'], process.cwd());
  const byId = Object.fromEntries(presets.map((preset) => [preset.id, preset.args.join(' ')]));

  assert.match(byId['preset-fs'], /@modelcontextprotocol\/server-filesystem@2\.4\.1/);
  assert.match(byId['preset-git'], /mcp-server-git==2026\.11\.27/);
  assert.match(byId['preset-fetch'], /mcp-server-fetch==2026\.11\.27/);
  assert.match(byId['preset-memory'], /@modelcontextprotocol\/server-memory@2\.2\.2/);
});
