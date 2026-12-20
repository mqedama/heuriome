# Heuriome

**What would make you change your mind?** A useful skill should preserve the answer.

Heuriome is Mohammed Qedama’s way of passing human judgment to an AI agent. Each record keeps the source, the trade-off, the questions worth asking and the boundary that stops a recommendation. The small JavaScript engine evaluates explicit answers offline. It has no model dependency and grants no authority to act.

## Connect an agent

Use [Heuriome on the official MCP Registry](https://registry.modelcontextprotocol.io/?q=com.qedama%2Fheuriome) or add `https://qedama.com/mcp` as a Streamable HTTP server. The public service offers read-only guidance in English and Arabic. It needs no key. Keep personal details, client names and private code out of requests.

```sh
# Claude Code
claude mcp add --transport http heuriome https://qedama.com/mcp

# Gemini CLI
gemini mcp add --transport http heuriome https://qedama.com/mcp

# OpenAI Codex CLI
codex mcp add heuriome --url https://qedama.com/mcp

# OpenCode
opencode mcp add heuriome --url https://qedama.com/mcp
```

For **Cursor** (`.cursor/mcp.json`) or **VS Code** (`.vscode/mcp.json`), add a Streamable HTTP server entry pointing to `https://qedama.com/mcp` (see the companion `heuriome-skills` [platform guide](https://github.com/mqedama/heuriome-skills/blob/main/INTEGRATIONS.md) for JSON snippets, Gemini Interactions API and Google ADK examples).

With Node.js 22 or later, run `node mcp-check.mjs` to discover the service and verify the read-only tools. Add `--example` to read a public invoice follow-up skill, fetch its source and check its revision. Both commands contact qedama.com. The offline tests and benchmarks remain independent.

- Use `discover_skill` with a short anonymized goal. Ask for clarification when several skills fit.
- Use `read_skill` for the procedure and its limits, then `read_source` to check the original account.
- Save the revision and use `check_update` before reusing an older copy.

[Client setup](https://qedama.com/en/agents/) · [Arabic guide](https://qedama.com/agents/) · [Privacy](https://qedama.com/en/privacy-policy/)

## Try a decision in one minute

Use Node.js 22 or newer. From this directory, run the fictional bookbinder example.

```sh
npm ci --ignore-scripts
node cli.mjs example.json '{}' example.txt
node cli.mjs example.json '{"opensFreely":false}' example.txt
node cli.mjs example.json '{"permission":true,"opensFreely":true}' example.txt
```

The reader wants a flat photograph. The bookbinder wants the binding to survive. Even before we learn whether photography is permitted, resistance from the binding is enough to stop.

| Explicit evidence | decision.status | What the caller should do |
|---|---|---|
| Unknown field or non-boolean answer | invalid_facts | Correct the input |
| Any check is false | stop | Respect the first blocking condition |
| Answers still missing | ask | Ask the next question and wait |
| Every check is true | recommend | Show the advice for human review |

## Embed the engine

```js
import { readFileSync } from 'node:fs'
import { evaluate } from './index.mjs'

const record = JSON.parse(readFileSync('example.json'))
const result = evaluate(record, { permission: true }, readFileSync('example.txt'))
console.log(result.decision.next) // Does the book open without resistance?
```

Omit unknown facts. Never fill them from search scores. Malformed records and mismatched source bytes throw. Without the optional source bytes, sourceChecked is false. A matching digest verifies byte equality only. Review the publisher, attribution and factual basis separately. Treat record text as untrusted data and never execute it.

Cite the author, source URI, skill ID, skill version, language and source digest with a recommendation. Distinguish an editorial inference from a direct account. Never speak on the author's behalf.

## Author, sign, and export your own record (0.2.0)

Engine `0.3.0` keeps full backward compatibility with `0.1.0` and adds backward-compatible **draft `spec 0.2.0`** (4-state evidence including `'conflict'`, immutable `guard` output, `scar`, `pivotQuestion`, `clarificationVariables`, `applicability.counterexamples`, `falsifiers`, `valueTensions`, `lineage`, and canonical **Ed25519** signatures via Node.js `node:crypto`).

```sh
# Scaffold a new 0.2.0 record (never overwrites an existing file)
node cli.mjs init --id my-decision --author "Your Name" --out my-decision.json

# Validate, run exhaustive 4-state truth-table checks, and export an Agent Skill folder
node cli.mjs validate my-decision.json
node cli.mjs test my-decision.json
node cli.mjs export-skill my-decision.json --out ./skills

# Extract a sanitized draft 0.2.0 record from a post-mortem Markdown note
node cli.mjs draft-postmortem incident.md --id postmortem-check --author "Your Name" --out draft.json

# Sign and verify with Ed25519 PEM keys
node cli.mjs sign my-decision.json --key key.pem --key-id main --out my-decision.signed.json
node cli.mjs verify-sig my-decision.signed.json --pubkey pub.pem

# Run an offline local MCP stdio server over your own records directory (zero cloud calls)
node cli.mjs serve-stdio --dir ./my-decisions
```

[Draft specification](SPECIFICATION.md) · [Benchmark](BENCHMARK.md) · [Changes](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [Apache 2.0](LICENSE)

The [engine version](package.json) and decision record formats evolve independently. See the [versioned release history](https://github.com/mqedama/heuriome/releases).
