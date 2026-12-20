# Changes

## 0.3.5 · 2026-12-20

- Align package lock metadata and point readers to the versioned history. No change to evaluation rules or record formats.

## 0.3.4 · 2026-12-20

- Clarify format coverage and the limits of the five-arm benchmark. The final arm measures compliance with a supplied decision. Decision logic is unchanged.

## 0.3.3 · 2026-12-20

- Add pre-filled elicitation with mandatory human confirmation (`suggestedFacts` -> `pendingConfirmation` + `humanConfirmationRequired: true`) to `spec 0.2.0` (`decide-0.2.0.mjs` and `engine.mjs`).
- Unconfirmed `suggestedFacts` can never trigger `recommend` and never override `stop` or `conflict`, reducing elicitation friction while strictly preserving human-in-the-loop verification.
- Keep `spec 0.1.0` and `bookbinder-v1` (`12/12`) 100% unchanged.

## 0.3.2 · 2026-12-19

- Publish the first live multi-model judgment ablation results (`heuriome-bench v1`, 24 stratified Arabic/English cases × 3 arms across Vertex AI `gemini-3.8-flash`, `gemini-2.5-flash`, and NVIDIA NIM `qwen/qwen4-35b-a3b`) in `BENCHMARK.md`, clearly separated from the deterministic `bookbinder-v1` conformance suite (`model: null`).
- Keep `spec 0.1.0`, `spec 0.2.0`, `serve-stdio`, and all engine code unchanged.

## 0.3.1 · 2026-12-19

- Add zero-dependency offline local MCP stdio server (`serve-stdio --dir <dir> [--pubkey <pub.pem>]` via `stdio-mcp.mjs`) exposing read-only `list_records`, `read_record`, and `evaluate_decision` tools for local 0.1.0 and 0.2.0 records.
- Fix `--key` flag example in `README.md`.
- Keep `spec 0.1.0`, `spec 0.2.0`, and `bookbinder-v1` benchmark cases unchanged.

## 0.3.0 · 2026-12-19

- Add backward-compatible draft `spec 0.2.0` (`schema-0.2.0.json`, `validate-0.2.0.mjs`, `decide-0.2.0.mjs`, `engine.mjs`) supporting 4-state evidence (`true` / `false` / `'conflict'` / missing), immutable `guard` output, `scar`, `pivotQuestion`, `clarificationVariables`, `applicability`, `falsifiers`, `valueTensions` and `lineage`.
- Add zero-dependency canonical `Ed25519` record signing and verification (`sign.mjs`).
- Add offline authoring CLI subcommands (`init`, `validate`, `decide`, `test`, `export-skill`, `draft-postmortem`, `sign`, `verify-sig`) while keeping the legacy positional CLI form and `spec 0.1.0` (`bookbinder-v1`) 100% compatible.

## 0.2.1 · 2026-12-19

- Relax `mcp-check.mjs` to verify core read-only tools are present without breaking on future additive read-only tools.
- Add copy-paste MCP setup commands for Claude Code, Gemini CLI, Codex CLI and OpenCode directly in `README.md`, with Cursor and VS Code guidance.
- Keep decision record format 0.1.0, skill content 0.2.3 and `bookbinder-v1` benchmark cases unchanged.

## 0.2.0 · 2026-12-18

- Add an opt-in Node.js client for MCP discovery and a fixed read-only example.
- Link the official registry entry and bilingual setup guides.
- Keep decision record format 0.1.0, skill content 0.2.3 and benchmark cases unchanged.

## 0.1.0 · 2026-12-17

- Validate draft 0.1.0 records and optionally verify source bytes.
- Evaluate explicit facts through a JavaScript API or command line.
- Include a fictional example and the bookbinder-v1 benchmark.
