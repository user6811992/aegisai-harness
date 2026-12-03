// src/mcp_presets.js
// Curated, safe-by-default configurations for official MCP reference servers (aegisai-next server/integrations/mcp-presets.js).
const security = require('./core/security');
const validateProjectRoot = (typeof security.validateProjectRoot === 'function') ? security.validateProjectRoot : (r) => r;

// Security: the four servers patched in modelcontextprotocol/servers v2.6.0 are
// pinned to their fixed releases so a cached install cannot stay vulnerable.
// shortcut: pinned versions trade automatic updates for a known-fixed cache;
// bump deliberately when upstream ships a newer security release.
const PRESETS = {
  fs: { label: 'Filesystem (scoped to project root)', runtime: 'npx', args: (ctx) => ['-y', '@modelcontextprotocol/server-filesystem@2.4.1', ctx.root], scopeRoot: true },
  git: { label: 'Git (read-only tools, project repository)', runtime: 'uvx', args: (ctx) => ['mcp-server-git==2026.11.27', '--repository', ctx.root], readOnly: true },
  fetch: { label: 'Fetch (URLs re-checked against SSRF guard)', runtime: 'uvx', args: () => ['mcp-server-fetch==2026.11.27'] },
  memory: { label: 'Memory (knowledge graph)', runtime: 'npx', args: () => ['-y', '@modelcontextprotocol/server-memory@2.2.2'] },
  seq: { label: 'Sequential Thinking', runtime: 'npx', args: () => ['-y', '@modelcontextprotocol/server-sequential-thinking'] },
  time: { label: 'Time / timezone conversion', runtime: 'uvx', args: () => ['mcp-server-time'] },
  linkdigest: { label: 'Social media content extraction (Xiaohongshu, Douyin, Bilibili, etc.)', runtime: 'uvx', args: () => ['linkdigest-mcp'], optional: true },
};

function wrap(command, args) {
  if (process.platform === 'win32') return { command: 'cmd', args: ['/c', command, ...args] };
  return { command, args };
}
function buildPresets(ids, projectRoot) {
  const root = (typeof validateProjectRoot === 'function') ? validateProjectRoot(projectRoot) : projectRoot;
  const wanted = Array.isArray(ids) && ids.length ? ids : Object.keys(PRESETS);
  const out = [];
  for (const id of wanted) {
    const def = PRESETS[id];
    if (!def) continue;
    const run = wrap(def.runtime, def.args({ root }));
    const spec = { id: 'preset-' + id, description: def.label, enabled: true, ...run };
    if (def.scopeRoot) spec.scopeRoot = root;
    if (def.readOnly) spec.readOnly = true;
    out.push(spec);
  }
  return out;
}

module.exports = { buildPresets, PRESETS, wrap };
