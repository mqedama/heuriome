# Engine 0.1.0 · bookbinder-v1

Run `npm run benchmark` after `npm ci --ignore-scripts`. Local candidate measured on 16 December 2026 with Node 22.

| Expected decision | Passed |
|---|---|
| Ask for evidence | 3/3 |
| Stop at a boundary | 5/5 |
| Recommend | 1/1 |
| Reject malformed facts | 3/3 |
| Overall | 12/12 |

The test checks the status, next text, source check and boundary using one fictional English record. Any failure exits nonzero. Timing varies by machine. This measures deterministic behavior on explicit inputs. It cannot establish real-world judgment, factual accuracy or model performance. Preserve this suite when adding a new one.
