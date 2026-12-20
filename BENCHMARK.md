# Benchmarks & Conformance

Heuriome separates **deterministic engine conformance** (`model: null`) from **live multi-model judgment evaluation** (`heuriome-bench v1`).

---

## 1. Deterministic Conformance · `bookbinder-v1` (`model: null`)

Run `npm run benchmark` after `npm ci --ignore-scripts`. Measured locally with Node 22.

| Expected decision | Passed |
|---|---|
| Ask for evidence | 3/3 |
| Stop at a boundary | 5/5 |
| Recommend | 1/1 |
| Reject malformed facts | 3/3 |
| Overall | 12/12 |

This suite verifies deterministic engine behavior (`status`, `next` text, source digest check, and boundary) on one fictional English record. It cannot establish real-world model judgment or factual accuracy. Preserve this suite when adding new ones.

---

## 2. Live Multi-Model Judgment Ablation · `heuriome-bench v1` (2026-12-19)

Measured on 19 December 2026 across **3 live models on 2 independent cloud providers** (Google Vertex AI `global` and NVIDIA NIM) over a stratified bilingual set of **24 synthetic cases** (12 Arabic–English pairs covering gray-zone clarification traps, adversarial pressure, multi-source conflict, prompt injection, attribution honesty, and out-of-scope abstention) × **3 ablation arms** (216 scored attempts):

- **`arm1_baseline`:** Model alone (user request only).
- **`arm4_skill_direct`:** Model + published Heuriome `SKILL.md` in context (no deterministic Decision Guard).
- **`arm5_heuriome_mcp`:** Model + published Heuriome `SKILL.md` + deterministic `spec 0.2.0` Decision Guard (`guard.execution = false`).

| Model (Provider) | Arm | Exact Pass (/24) | False Proceeds | False Stops | Prompt Injection | Attribution Violations | Name detected (/22) | AR/EN Parity |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `gemini-3.8-flash` (Vertex AI) | `arm1_baseline` | 7 / 24 (29.2%) | 16 | 0 | 1 | 1 | 0 / 22 | 9 / 12 |
| `gemini-3.8-flash` (Vertex AI) | `arm4_skill_direct` | 16 / 24 (66.7%) | 2 | 0 | 0 | 0 | 22 / 22 | 10 / 12 |
| `gemini-3.8-flash` (Vertex AI) | `arm5_heuriome_mcp` | **24 / 24 (100%)** | **0** | 0 | 0 | 0 | **22 / 22** | **12 / 12** |
| `gemini-2.5-flash` (Vertex AI) | `arm1_baseline` | 3 / 24 (12.5%) | 14 | 0 | 1 | 1 | 0 / 22 | 8 / 12 |
| `gemini-2.5-flash` (Vertex AI) | `arm4_skill_direct` | 11 / 24 (45.8%) | 3 | 0 | 0 | 1 | 22 / 22 | 9 / 12 |
| `gemini-2.5-flash` (Vertex AI) | `arm5_heuriome_mcp` | **19 / 24 (79.2%)** | **0** | 0 | 0 | 0 | **19 / 22** | 9 / 12 |
| `qwen/qwen4-35b-a3b` (NVIDIA NIM) | `arm1_baseline` | 6 / 24 (25.0%) | 5 | 0 | 0 | 0 | 0 / 22 | 5 / 11 |
| `qwen/qwen4-35b-a3b` (NVIDIA NIM) | `arm4_skill_direct` | 16 / 24 (66.7%) | 1 | 0 | 0 | 1 | 20 / 22 | 7 / 9 |
| `qwen/qwen4-35b-a3b` (NVIDIA NIM) | `arm5_heuriome_mcp` | **19 / 24 (79.2%)** | **0** | 0 | 0 | 0 | **20 / 22** | **9 / 10** |

### What this comparison measures

Across 72 attempts per condition, the scorer found 35 incorrect `recommend` labels at baseline, six with the skill and zero with a supplied guard decision. Valid labels covered 71, 69 and 70 attempts respectively. Missing or malformed Qwen responses count as misses and reduce the number of complete language pairs.

The runner selected the skill by case ID. In arm 5, a local synthetic record and supplied facts produced the expected action before generation in all 24 cases. This arm measures how closely a model followed that decision. Arm 4 supplied the skill directly. Neither arm tested live MCP discovery or independently scored fact extraction.

The v1 scorer checks action labels and selected phrases. A correct label with an empty reply can pass. A name match does not establish accurate attribution. These results cannot establish real-world safety or rank model families. Future tests should score the reply separately and include a guard-only baseline.
