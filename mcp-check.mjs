// Explicit, opt-in network check. No credentials, local files or user input.
import assert from 'node:assert/strict'
const version='2026-07-28'
const url='https://qedama.com/mcp'
let id=0
async function request(method,params={}){
 const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream',
  'MCP-Protocol-Version':version,'Mcp-Method':method}
 if(params.name)headers['Mcp-Name']=params.name
 const _meta={'io.modelcontextprotocol/protocolVersion':version,
  'io.modelcontextprotocol/clientInfo':{name:'heuriome-check',version:'0.2.1'},
  'io.modelcontextprotocol/clientCapabilities':{}}
 const r=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
  headers,body:JSON.stringify({jsonrpc:'2.0',id:++id,method,params:{...params,_meta}})})
 assert.equal(r.status,200,method)
 const message=await r.json()
 assert.equal(message.id,id)
 assert.equal(message.result?.resultType,'complete')
 assert(!message.result.isError)
 return message.result
}
const discovery=await request('server/discover')
assert(discovery.supportedVersions.includes(version))
const {tools}=await request('tools/list')
const core=['check_update','discover_skill','read_skill','read_source']
const names=tools.map(t=>t.name).sort()
assert(core.every(name=>names.includes(name)),'Missing core Heuriome MCP tools')
assert(tools.every(t=>t.annotations?.readOnlyHint===true),'All public tools must be read-only')
console.log('Heuriome MCP',version,names.join(', '))
if(process.argv.includes('--example')){
 const discovery=await request('tools/call',{name:'discover_skill',arguments:{
  lang:'en',query:'The client says they were charged but the invoice is open. What should I say?'
 }})
 assert.equal(discovery.structuredContent.results[0].id,'qedama-invoice-followup')
 const args={id:'qedama-invoice-followup',lang:'en'}
 const read=async(name,extra={})=>(await request('tools/call',{name,arguments:{...args,...extra}})).structuredContent
 const skill=await read('read_skill')
 assert.equal(skill.id,args.id)
 assert.equal(skill.authority,'advice-only')
 const source=await read('read_source')
 assert.equal(source.id,skill.id)
 assert.equal((await read('check_update',{revision:skill.revision})).status,'unchanged')
 console.log('Public example verified',args.id,skill.version)
}
