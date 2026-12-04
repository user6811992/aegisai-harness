# QuarScope RE

Offline static triage for analysts who cannot upload the sample.

This folder is the product surface: a one-page offer, a sample report, and a
3-minute demo on
[the landing page](https://getaegisre.com/). The standalone triage entrypoint
does not load the harness:

```bash
node bin/aegis-re.js triage <file>
node bin/aegis-re.js verify <evidence.json> --report <report.md>
```

It reads the file, parses PE/ELF/Mach-O headers, hashes it, extracts strings and
indicators, scores documented findings, and writes:

- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.md` — Markdown report
- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.json` — evidence bundle

No network, no child processes, no sample execution.

## Install (Windows)

The pilot installer pins the source tag, checks Node.js 22.13+, installs under
`%LOCALAPPDATA%\AegisRE`, runs a self-test, and creates `aegis-triage.cmd`.
No admin rights and no PATH changes.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-aegis-re.ps1
```

On an air-gapped machine, pass the release zip and its SHA-256:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-aegis-re.ps1 `
  -ZipPath .\aegisai-harness-1.0.74.zip -Sha256 <sha256>
```

## Demo

Generate the synthetic fixture (a non-executable PE with an RWX section and
suspicious strings; not malware):

```bash
node scripts/make-re-demo.js
node bin/aegis-re.js triage aegis-re/demo/suspicious-demo.exe
node bin/aegis-re.js verify docs/aegis-re/sample-evidence.json --report docs/aegis-re/sample-report.md
```

The checked-in sample report and evidence bundle were generated from that
fixture. They are clearly labeled as synthetic.

## Pilot

**$2,500 fixed fee, 10 seats, 2 weeks.**

- Install and offline configuration on one analyst machine.
- Local model setup (Ollama, LM Studio, or llama.cpp).
- Two workflows: static triage and agent-assisted deep dive.
- Report + evidence template for the case file.
- 60-minute handover and one follow-up session.
- Bring 3–5 representative samples; nothing is uploaded.
- Pilot fee is credited toward the first annual support and updates plan if
  the team continues. The engine is MIT-licensed; the plan covers support and
  packaged updates, not access to the code.

Delivery is remote: screen share or remote desktop, with the installer script
doing the local setup. No on-site visit is required.

CTA on the page books a 15-minute demo via Cal.com. Card payment or invoice by email.

## What this is not

- Not a malware verdict. The score is a static review score.
- Not a sandbox, emulator, or unpacker.
- Not a replacement for Ghidra or IDA. The harness can drive external tools
  when they are configured.
- Embedded Authenticode signatures are detected but not verified; catalog
  signatures are not checked.
- Files over 256 MB are rejected; strings are scanned from the first 64 MB.

## Files

- `../docs/aegis-re/index.html` — redirect to the canonical page at
  https://getaegisre.com/ (source:
  https://github.com/user6811992/user6811992.github.io).
- `../docs/aegis-re/sample-report.md` — generated report for the synthetic fixture.
- `../docs/aegis-re/sample-evidence.json` — matching evidence bundle.
- `../src/re_triage.js` — triage engine.
- `../src/re_triage_verify.js` — offline report/input/score verifier.
- `../bin/aegis-re.js` — standalone triage/verify entrypoint.
- `../schemas/aegis.re-triage-1.schema.json` — evidence schema.
- `../tests/re_triage.test.js` — unit + integration tests.
- `../tests/re_triage_verify.test.js` — verifier, schema, and standalone-bin tests.
- `../scripts/make-re-demo.js` — fixture generator and self-check.
- `../scripts/install-aegis-re.ps1` — pinned, self-testing pilot installer. It
  uses the standalone bin when the source includes it, otherwise falls back to
  the harness CLI.
