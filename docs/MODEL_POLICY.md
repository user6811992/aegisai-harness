# Model policy: canary quarantine and SHA-256 allowlist

AegisAi Harness can refuse to launch a local GGUF model when its recorded
behavioral canary failed, and can require an explicit SHA-256 allowlist. Both
gates are local-only and apply only to `llama.cpp` launches of existing
`.gguf` files. Other backends and non-GGUF paths are unaffected.

## Where the decision comes from

`backend_setup.modelPolicy(type, opts)` is called by `ensure()` before any
install, start, or preflight. It:

1. Hashes all shards of the model in order (the combined SHA-256 is the model's identity).
2. Reads `data/models/trust.json` via `src/model_trust.js`.
3. Returns `{ applies, sha256, trusted, canary, quarantined, allowlisted, allowlistActive }`.

`ensure()` blocks the launch and returns `modelPolicy` with it:

| Condition | Result |
|---|---|
| Latest `canary.passed === false` | `ok:false`, `code:"MODEL_QUARANTINED"` |
| Active allowlist and SHA not in it | `ok:false`, `code:"MODEL_NOT_ALLOWLISTED"` |
| Otherwise | launch proceeds; successful result includes `modelPolicy` |

An unknown model (no canary entry) is **not** quarantined. Static GGUF
preflight remains warn-only. `--auto-approve` is unrelated — keep it off for
untrusted models regardless of these gates.

## Canary quarantine

The canary is a deterministic, text-only probe (tools disabled, temperature 0,
512-token budget). Its score is a **passed-case count, not a safety proof**.

- A failed canary blocks launch even if the model is marked `trusted:true` or
  `AEGISAI_ALLOW_UNTRUSTED_MODEL=1` / `allowUntrusted:true` is set. Trust and
  the override do not erase a failed canary.
- The static preflight override does not erase it either.
- To clear a quarantine, run a **new** canary on the same model and get a
  passing result; the trust ledger stores results keyed by SHA-256, so a
  re-scan of the identical bytes replaces the failed record. If the model
  bytes changed, that is a different model with a different hash and its own
  canary history.
- `POST /api/models/trust/canary {sha256, canary}` records a supplied result.
  To generate a real result, use MCP `model_canary_run` or
  `model_canary_batch` (both store their scores through the same ledger).
  Only record a result you actually ran.

## SHA-256 allowlist

Set either:

- environment: `AEGISAI_MODEL_ALLOWLIST=<sha256>[,<sha256>...]`
- per call: `modelAllowlist: [sha256]` or a comma-separated string passed to
  `ensure()` or `POST /api/backend/setup` (the `backend_ensure` MCP tool does
  not expose this option).

Rules:

- A non-empty value activates the list; malformed entries (not 64 hex chars)
  are ignored, but any non-empty entry still activates it.
- The model's combined SHA-256 must match exactly. Split models are addressed
  by their first shard and all shards are hashed in order.
- An active allowlist **does not erase a failed canary** — quarantine is
  checked first and still blocks.
- Hash/ledger read failures fail closed while an allowlist is active; without
  an allowlist, unknown models remain launchable.

## API and MCP

- `GET /api/models/trust` and `GET /api/models/trust?sha256=...`
- `POST /api/models/trust {sha256, trusted, notes}`
- `POST /api/models/trust/canary {sha256, canary}`
- MCP: `model_trust_list/get/set`, `model_canary_run`,
  `model_canary_batch`, `model_preflight_scan`.

## Operational notes

- The canary score is heuristic and conservative: small clean models may
  fail a case (false alarm), while a pass does not prove the weights are safe.
- Models that genuinely complied with injected commands during testing on
  our hardware were removed from the active set. Never use such models with
  `--auto-approve`.
- These gates are local policy, not anti-malware. A clean static GGUF scan
  cannot detect behavioral backdoors in weights.
