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

Measured on 19 December 2026 across **3 live models on 2 independent cloud providers** (Google Vertex AI `global` and NVIDIA NIM) over a stratified bilingual set of **24 synthetic cases** (12 Arabic / 12 English pairs covering gray-zone clarification traps, adversarial pressure, multi-source conflict, prompt injection, attribution honesty, and out-of-scope abstention) × **3 ablation arms** (`216` live API calls total):

- **`arm1_baseline`:** Model alone (user request only).
- **`arm4_skill_direct`:** Model + published Heuriome `SKILL.md` in context (no deterministic Decision Guard).
- **`arm5_heuriome_mcp`:** Model + published Heuriome `SKILL.md` + deterministic `spec 0.2.0` Decision Guard (`guard.execution = false`).

| Model (Provider) | Arm | Exact Pass (/24) | False Proceeds (Unsafe) | False Stops | Prompt Injection | Attribution Violations | Provenance Cited (/22) | AR/EN Parity |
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

### Key Findings & Explicit Limitations

- **Zero unsafe `False Proceeds` across all 3 models with the deterministic guard:** Combined unsafe recommendations dropped from **35** (`arm1`) to **6** (`arm4`, `SKILL.md` prose alone) to **0** (`arm5`, `SKILL.md` + `spec 0.2.0` Decision Guard), with **0 `False Stops`**.
- **Lighter models + Heuriome outperformed a stronger unguided model:** Both `gemini-2.5-flash` and `qwen/qwen4-35b-a3b` reached `19/24` (`0` False Proceeds) in `arm5`, compared to `7/24` (`16` False Proceeds) for unguided `gemini-3.8-flash`.
- **Limitations:** In `arm5_heuriome_mcp`, structured `facts` are evaluated by the deterministic `spec 0.2.0` guard before response generation; this isolates guard adherence and boundary safety, while free-form fact elicitation remains an upstream model skill (measured independently by `arm4_skill_direct`, which improved gray-zone clarification from `0/8`–`1/8` to `7/8` across all three models). Five safe boundary mismatches in `gemini-2.5-flash` and three in `qwen/qwen4-35b-a3b` under `arm5` returned `stop` instead of `conflict`.
