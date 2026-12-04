// src/brand.js
// QuarScope brand constants and the AegisAi compatibility layer.
// New environment variables use QUARSCOPE_*; existing AEGISAI_* reads keep
// working through mapLegacyEnv() so the rename does not break current installs.

const BRAND = Object.freeze({
  name: 'QuarScope',
  harness: 'QuarScope Harness',
  re: 'QuarScope RE',
  legacyHarness: 'AegisAi Harness',
  legacyRe: 'AegisAI RE',
  envPrefix: 'QUARSCOPE_',
  legacyEnvPrefix: 'AEGISAI_',
});

function env(name, fallback, source = process.env) {
  return source[BRAND.envPrefix + name]
    ?? source[BRAND.legacyEnvPrefix + name]
    ?? fallback;
}

function mapLegacyEnv(source = process.env) {
  // QUARSCOPE_* wins when both prefixes are present. Legacy-only configs are
  // untouched, so existing AEGISAI_* installs keep working.
  for (const key of Object.keys(source)) {
    if (!key.startsWith(BRAND.envPrefix)) continue;
    const legacy = BRAND.legacyEnvPrefix + key.slice(BRAND.envPrefix.length);
    source[legacy] = source[key];
  }
  return source;
}

module.exports = { BRAND, env, mapLegacyEnv };
