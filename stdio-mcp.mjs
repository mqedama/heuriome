// Zero-dependency offline MCP stdio server (JSON-RPC 2.0 over newline-delimited stdin/stdout)
// Serves verified local 0.1.0 & 0.2.0 Heuriome decision records with read-only advice-only tools.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { verifyRecord, evaluateRecord } from './engine.mjs'

export function loadLocalRecords(dir, { publicKeyPem } = {}) {
  const entries = readdirSync(dir, { withFileTypes: true })
  const records = []
  for (const e of entries) {
    if (!e.isFile() || !e.name.endsWith('.json')) continue
    const raw = JSON.parse(readFileSync(join(dir, e.name), 'utf8'))
    if (!raw || typeof raw !== 'object' || !['0.1.0', '0.2.0'].includes(raw.spec)) continue
    const verified = verifyRecord(raw, { publicKeyPem })
    records.push({ file: e.name, record: verified })
  }
  records.sort((a, b) => a.record.id.localeCompare(b.record.id) || a.record.language.localeCompare(b.record.language))
  return records
}

export function createStdioHandler(records) {
  const tools = [
    {
      name: 'list_records',
      description: 'List all locally loaded Heuriome decision records (read-only, offline).',
      inputSchema: { type: 'object', properties: { language: { type: 'string', description: 'Optional BCP-47 language filter.' } }, additionalProperties: false },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    {
      name: 'read_record',
      description: 'Read one verified local Heuriome decision record by id (and optional language).',
      inputSchema: { type: 'object', properties: { id: { type: 'string' }, language: { type: 'string' } }, required: ['id'], additionalProperties: false },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    {
      name: 'evaluate_decision',
      description: 'Evaluate explicit verified facts (true, false, or "conflict"; omit unknowns) against a local Heuriome record. Advice only; never executes actions.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          language: { type: 'string' },
          facts: { type: 'object', additionalProperties: { oneOf: [{ type: 'boolean' }, { type: 'string', const: 'conflict' }] } }
        },
        required: ['id'],
        additionalProperties: false
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    }
  ]

  function findRecord(id, language) {
    const matches = records.filter(x => x.record.id === id && (!language || x.record.language === language))
    return matches[0]?.record || null
  }

  return function handleMessage(msg) {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
      return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' } }
    }
    const { id, method, params = {} } = msg
    if (method.startsWith('notifications/')) return null
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2025-11-25',
          capabilities: { tools: {} },
          serverInfo: { name: 'heuriome-local', version: '0.3.1' },
          instructions: 'Offline local Heuriome MCP server. Read-only advice only; never executes actions.'
        }
      }
    }
    if (method === 'ping') return { jsonrpc: '2.0', id, result: {} }
    if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools } }
    if (method === 'tools/call') {
      const name = params?.name
      const args = params?.arguments || {}
      if (name === 'list_records') {
        const list = records
          .filter(x => !args.language || x.record.language === args.language)
          .map(({ record: r }) => ({
            id: r.id, version: r.version, spec: r.spec, language: r.language,
            author: r.author, signed: Boolean(r.signature), checks: r.checks.map(c => c.fact)
          }))
        const structuredContent = { status: 'ok', count: list.length, records: list, authority: 'advice-only' }
        return { jsonrpc: '2.0', id, result: { structuredContent, content: [{ type: 'text', text: JSON.stringify(structuredContent) }] } }
      }
      if (name === 'read_record') {
        const rec = findRecord(args.id, args.language)
        if (!rec) return { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: 'Record not found. Call list_records to inspect available local record IDs.' }] } }
        const structuredContent = { status: 'ok', record: rec, authority: 'advice-only' }
        return { jsonrpc: '2.0', id, result: { structuredContent, content: [{ type: 'text', text: JSON.stringify(structuredContent) }] } }
      }
      if (name === 'evaluate_decision') {
        const rec = findRecord(args.id, args.language)
        if (!rec) return { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: 'Record not found. Call list_records to inspect available local record IDs.' }] } }
        const evaluated = evaluateRecord(rec, args.facts || {})
        if (evaluated.decision.status === 'invalid_facts') {
          return {
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: 'Invalid facts for ' + rec.id + '. Allowed fact keys: ' + rec.checks.map(c => c.fact).join(', ') + '.' }]
            }
          }
        }
        const structuredContent = { status: evaluated.decision.status, ...evaluated }
        return { jsonrpc: '2.0', id, result: { structuredContent, content: [{ type: 'text', text: JSON.stringify(structuredContent) }] } }
      }
      return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + String(name) } }
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } }
  }
}

export function serveStdio(dir, opts = {}) {
  const records = loadLocalRecords(dir, opts)
  const handle = createStdioHandler(records)
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  rl.on('line', line => {
    const trimmed = line.trim()
    if (!trimmed) return
    let reply
    try {
      reply = handle(JSON.parse(trimmed))
    } catch {
      reply = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }
    }
    if (reply) process.stdout.write(JSON.stringify(reply) + '\n')
  })
}
