# QuarScope rebrand — scope map

Status: branch `rebrand/quarscope`. Compatibility layer only; no package, repo,
Tauri identifier or domain rename yet. Do not merge before review.

## Names

| Layer | Name | Legacy |
|---|---|---|
| Platform / umbrella | **QuarScope** | — |
| Agent runtime | **QuarScope Harness** | AegisAi Harness |
| Offline triage product | **QuarScope RE** | AegisAI RE / Aegis RE |
| Desktop | QuarScope Desktop | AegisAi Harness desktop |
| CLI | `quarscope` (aliases `quarscope-re`, legacy `aegisai`, `aegisai-harness`, `aegis-re`) | `aegisai` |
| Env prefix | `QUARSCOPE_*` | `AEGISAI_*` (aliased) |

## Inventory (current tree)

564 files scanned (excluding `vendor/`, `ggml/`, `node_modules/`, `data/`,
build output). Counts are raw occurrences and overlap:

| Pattern | Count | Meaning |
|---|---:|---|
| `AegisAi Harness` | 82 | Product brand, rename |
| `AegisAi` | 122 | Brand prefix, rename |
| `AegisAI` | 3 | Brand variant, rename |
| `Aegis RE` | 17 | Product brand, rename |
| `aegisai-harness` | 67 | Repo/package/URL, phase 2 |
| `aegisai` | 302 | CLI/package/env/URL, mixed |
| `AEGISAI_` | 402 | Env vars (49 unique), aliased |
| `Aegis Method Pack` | 3 | Third-party, keep |
| `vendor/aegis` | 14 | Third-party, keep |
| `aegis_skills` | 9 | Internal module / third-party integration, keep for now |

## Symbol map

| Current | New | Phase |
|---|---|---|
| `AegisAi Harness` / `AegisAI Harness` | `QuarScope Harness` | now (brand-facing) / phase 2 (remaining) |
| `AegisAI RE` / `Aegis RE` | `QuarScope RE` | now (brand-facing) / phase 2 (remaining) |
| README/web UI/CLI banner/TUI title/Tauri window title | QuarScope names | now |
| `quarscope`, `quarscope-re` bins | new aliases; old bins kept | now |
| `QUARSCOPE_*` env vars | new prefix; `AEGISAI_*` mapped at startup | now |
| `QUARSCOPE_DATA_DIR` | works now via the alias layer; default dir migration later | now / phase 2 |
| npm package `aegisai-harness` | `quarscope-harness` (or `quarscope`) | phase 2 |
| repo `aegisai-harness` | `quarscope-harness` (GitHub redirects) | phase 2 |
| Tauri `productName`, `identifier`, publisher, installer names | QuarScope names | phase 2 |
| `AegisAi-Harness-*-Setup.exe` | `QuarScope-*-Setup.exe` | phase 2 |
| `getaegisre.com` / `aegisai-harness` docs URL | `quarscope.com` or `quarscope.dev` | phase 2 |
| default data dir | `%LOCALAPPDATA%\QuarScope` / `~/.quarscope` | phase 2 |
| i18n strings (40), installers, wiki, historical docs | QuarScope names | phase 2 |
| `CHANGELOG` history | leave; rebrand entry added | now |

## Third-party Aegis (keep)

These are not product brand references and must keep their attribution:

- `vendor/aegis` submodule and its skills.
- **Aegis Method Pack** (MIT, GanyuanRan/Aegis).
- `src/aegis_skills.js` and any `Aegis` skill names/attribution.
- `THIRD_PARTY_NOTICES.md` references.
- Historical changelog/issue/PR text.

Do not rename the third-party pack. `THIRD_PARTY_NOTICES.md` now states that
“Aegis” there refers to the third-party pack, not the QuarScope brand.

## Compatibility layer implemented here

- `src/brand.js`: `BRAND` constants, `env(name, fallback)` and `mapLegacyEnv()`.
- `mapLegacyEnv()` runs at the top of `src/index.js` and `src/core/config.js`,
  before any env reads. Every `QUARSCOPE_*` value is copied to the matching
  `AEGISAI_*` name, so the existing 187 read sites keep working; the new prefix
  wins when both are set. Legacy-only configs are untouched.
- 49 unique `AEGISAI_*` names are covered automatically — no per-site edits.
- `package.json`: added `quarscope` and `quarscope-re` bins; legacy bins remain.
- `tests/brand_compat.test.js`: brand constants, alias precedence, legacy-only,
  and bin-alias checks.

## Phase 2 checklist (not in this branch)

1. Rename package/repo to `quarscope-harness`; update badges, links and clone
   instructions; GitHub redirects old repo URLs.
2. Rename Tauri `productName`/`identifier`/publisher and installer artifacts,
   with a data/update migration for the identifier change.
3. Register the domain (`quarscope.com` primary, `quarscope.dev` docs); redirect
   `getaegisre.com` for at least 12 months; update canonical URLs.
4. Migrate the default data dir and copy existing `AegisAI` data on first run.
5. Replace the remaining brand strings in i18n, docs/wiki, installers, Docker,
   package metadata and shell wrappers. Do not touch third-party Aegis text.
6. Remove legacy bins/env aliases in the next major (leave at least one minor
   release of overlap).

## Legal / brand notes

- Preliminary checks: GitHub `quarscope` user/org absent; npm/PyPI `quarscope`
  absent; `quarscope.com/.dev/.io/.ai` have no RDAP records; no exact
  “QuarScope” software mark surfaced. `QRSCOPE` (restaurant menu management) and
  `Quark`/`Quarx` are different marks/industries. This is **not** legal clearance.
- Use `QuarScope™` now. Before filing, run USPTO/EUIPO/UKIPO clearance for
  “QuarScope” in Class 9 (downloadable software) and Class 42 (software
  services). “RE” stays a descriptive product suffix.
- Keep the Aegis Method Pack attribution; it is a third-party component.
