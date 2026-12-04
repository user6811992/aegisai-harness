# Static triage ΓÇö suspicious-demo.exe

_Generated offline by Aegis RE v1.0.72 at 2026-12-04T01:43:09.152Z._

## Verdict

**High-risk static indicators** ΓÇö static review score **61/100**

> Static heuristics only. Not a malware verdict. A clean score does not prove the file is safe.

## File

| Field | Value |
|---|---|
| Name | `suspicious-demo.exe` |
| Path | `C:\cases\suspicious-demo.exe` |

## Findings

### **HIGH** ΓÇö Writable and executable section(s)

- **Rule:** `PE-RWX`
- **Evidence:** .text entropy=7.301
- **Why it matters:** RWX sections are uncommon in normal builds and are used for runtime code injection or unpacking.

### **LOW** ΓÇö No import table

- **Rule:** `PE-NO-IMPORTS`
- **Evidence:** The import directory is empty or unreadable.
- **Why it matters:** Packers and shellcode loaders often resolve APIs dynamically instead of importing them.

### **INFO** ΓÇö No embedded Authenticode signature

- **Rule:** `PE-UNSIGNED`
- **Evidence:** Security directory is absent or empty.
- **Why it matters:** Windows catalog signatures are not checked here; absence of an embedded signature is context, not proof of malice.

### **LOW** ΓÇö Missing or implausible PE timestamp

- **Rule:** `PE-TIMESTAMP`
- **Evidence:** raw=0
- **Why it matters:** A zero or impossible timestamp can indicate a manipulated or generated PE.

### **MEDIUM** ΓÇö Persistence-related strings

- **Rule:** `STR-PERSIST`
- **Evidence:** schtasks /create /tn Updater
- **Why it matters:** Strings referencing scheduled tasks, Run keys, or service creation can indicate persistence setup.

### **MEDIUM** ΓÇö Injection-related strings

- **Rule:** `STR-INJECT`
- **Evidence:** CreateRemoteThread \| WriteProcessMemory
- **Why it matters:** These strings align with process injection or memory manipulation workflows.

### **LOW** ΓÇö Command/interpreter strings

- **Rule:** `STR-EXEC`
- **Evidence:** powershell -enc SQBFAFgA
- **Why it matters:** Scripting and command interpreters are common in installers and also in loaders.

### **LOW** ΓÇö Embedded URL(s)

- **Rule:** `IOC-URL`
- **Evidence:** http://demo.invalid/gate.php
- **Why it matters:** URLs in a binary may be update endpoints, telemetry, or command-and-control; correlate before judging.

## Limitations

- Static heuristic triage only; this is not a malware verdict.
- No execution, unpacking, emulation, or dynamic behavior analysis.
- Embedded Authenticode signatures are detected but not cryptographically verified; catalog signatures are not checked.
- Imports and strings are capability signals; legitimate software can match the same patterns.
- Files over 256 MB are rejected; strings are scanned from the first 64 MB.

## Evidence integrity

- Report body SHA-256: `53753424674db91341e9b0e06da57cfd5cc74f3c53465a0797f42c41dd0c9356`
- Engine: Aegis RE 1.0.72, rules v1
- Schema: `aegis.re-triage/1`
- Generated: 2026-12-04T01:43:09.152Z

