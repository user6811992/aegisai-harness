# Aegis RE

Offline static triage for analysts who cannot upload the sample.

This folder is the product surface: a one-page offer and a sample report. The
working command lives in the harness:

```bash
node src/index.js --re-triage <file>
```

It reads the file, parses PE/ELF/Mach-O headers, hashes it, extracts strings and
indicators, scores documented findings, and writes:

- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.md` — Markdown report
- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.json` — evidence bundle

No network, no child processes, no sample execution.

## Demo

Generate the synthetic fixture (a non-executable PE with an RWX section and
suspicious strings; not malware):

```bash
node scripts/make-re-demo.js
node src/index.js --re-triage aegis-re/demo/suspicious-demo.exe
```

The checked-in `sample-report.md` was generated from that fixture. It is
deterministic enough for a sales page but clearly labeled as synthetic.

## Pilot

**$2,500 fixed fee, 10 seats, 2 weeks.**

- Install and offline configuration on one analyst machine.
- Local model setup (Ollama, LM Studio, or llama.cpp).
- Two workflows: static triage and agent-assisted deep dive.
- Report + evidence template for the case file.
- 60-minute handover and one follow-up session.
- Bring 3–5 representative samples; nothing is uploaded.
- Pilot fee is credited toward the first annual license if the team continues.

CTA on the page opens a GitHub issue with a pilot template.

## What this is not

- Not a malware verdict. The score is a static review score.
- Not a sandbox, emulator, or unpacker.
- Not a replacement for Ghidra or IDA. The harness can drive external tools
  when they are configured.
- Embedded Authenticode signatures are detected but not verified; catalog
  signatures are not checked.
- Files over 256 MB are rejected; strings are scanned from the first 64 MB.

## Files

- `../docs/aegis-re/index.html` — single-file landing page, no external assets.
- `../docs/aegis-re/sample-report.md` — generated report for the synthetic fixture.
- `../src/re_triage.js` — triage engine.
- `../tests/re_triage.test.js` — unit + integration tests.
- `../scripts/make-re-demo.js` — fixture generator and self-check.
