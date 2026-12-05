# QuarScope RE

Offline static triage for analysts who cannot upload the sample.

This folder is the product surface: a one-page offer, a sample report, and a
3-minute demo on the landing page (`quarscope.com`, pending registration). The
standalone triage entrypoint does not load the harness:

```bash
node bin/quarscope-re.js triage <file>
node bin/quarscope-re.js verify <evidence.json> --report <report.md>
```

It reads the file, parses PE/ELF/Mach-O headers, hashes it, extracts strings and
indicators, scores documented findings, and writes:

- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.md` — Markdown report
- `data/re-evidence/<name>-<sha256-prefix>-<timestamp>.json` — evidence bundle

No network, no child processes, no sample execution.

## Install (Windows)

The pilot installer pins the source tag, checks Node.js 22.13+, installs under
`%LOCALAPPDATA%\QuarScopeRE`, runs a self-test, and creates
`quarscope-triage.cmd`. No admin rights and no PATH changes.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-quarscope-re.ps1
```

On an air-gapped machine, pass the release zip and its SHA-256:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-quarscope-re.ps1 `
  -ZipPath .\quarscope-re-2.0.0.zip -Sha256 <sha256>
```

## Install (Linux / macOS)

The CLI installer is POSIX shell and requires Node.js 22.13+.

```bash
./scripts/install-quarscope-re.sh
```

It installs to `${XDG_DATA_HOME:-$HOME/.local/share}/quarscope-re`, creates
`quarscope-triage` and the legacy `aegis-triage` wrapper, and runs a self-test.
No root and no PATH changes are made.

On an air-gapped machine, pass the release archive and its SHA-256:

```bash
./scripts/install-quarscope-re.sh --archive ./quarscope-re-2.0.0.tar.gz --sha256 <sha256>
```

Legacy names still work: `scripts/install-aegis-re.ps1` forwards to the new
Windows installer, and the installed `aegis-triage.cmd` / `aegis-triage` are
aliases for `quarscope-triage.cmd` / `quarscope-triage`.

## Platform support

- Triage engine, verifier, and reports: Linux, macOS, and Windows (Node.js 22.13+).
- Windows desktop shell: Tauri, Windows x64.
- Linux/macOS: the CLI is the primary interface. The local web UI
  (`node src/index.js --web`, http://127.0.0.1:8080) is available for
  agent-assisted workflows.

## Demo

Generate the synthetic fixture (a non-executable PE with an RWX section and
suspicious strings; not malware):

```bash
node scripts/make-re-demo.js
node bin/quarscope-re.js triage quarscope-re/demo/suspicious-demo.exe
node bin/quarscope-re.js verify docs/quarscope-re/sample-evidence.json --report docs/quarscope-re/sample-report.md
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

CTA on the page books a 15-minute demo. Card payment or invoice by email.

## What this is not

- Not a malware verdict. The score is a static review score.
- Not a sandbox, emulator, or unpacker.
- Not a replacement for Ghidra or IDA. The harness can drive external tools
  when they are configured.
- Embedded Authenticode signatures are detected but not verified; catalog
  signatures are not checked.
- Files over 256 MB are rejected; strings are scanned from the first 64 MB.

## Files

- `../docs/quarscope-re/index.html` — landing-page stub.
- `../docs/quarscope-re/sample-report.md` — generated report for the synthetic fixture.
- `../docs/quarscope-re/sample-evidence.json` — matching evidence bundle.
- `../src/re_triage.js` — triage engine.
- `../src/re_triage_verify.js` — offline report/input/score verifier.
- `../bin/quarscope-re.js` — standalone triage/verify entrypoint.
- `../schemas/quarscope.re-triage-1.schema.json` — evidence schema.
- `../schemas/aegis.re-triage-1.schema.json` — legacy schema, still accepted.
- `../tests/re_triage.test.js` — unit + integration tests.
- `../tests/re_triage_verify.test.js` — verifier, schema, and standalone-bin tests.
- `../scripts/make-re-demo.js` — fixture generator and self-check.
- `../scripts/install-quarscope-re.ps1` — pinned, self-testing Windows installer.
  It uses the standalone bin when the source includes it, otherwise falls back
  to the harness CLI.
- `../scripts/install-quarscope-re.sh` — pinned, self-testing Linux/macOS CLI
  installer. Supports `--archive` and `--sha256` for air-gapped machines.
