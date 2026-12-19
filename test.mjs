import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateKeyPairSync} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {evaluate,verify,verifyRecord,evaluateRecord,signRecord,verifySignature} from './index.mjs'

const record=JSON.parse(readFileSync('example.json'))
const source=readFileSync('example.txt')

test('source verification and advice retain provenance (0.1.0)',()=>{
  const advice=evaluate(record,{},source)
  assert.equal(advice.sourceChecked,true)
  assert.equal(evaluate(record).sourceChecked,false)
  assert.deepEqual(advice.source,record.source)
  for(const field of ['id','author','authority','boundary','interpretation','version','language','spec'])
    assert.equal(advice[field],record[field])
  assert.throws(()=>evaluate(record,{},Buffer.concat([source,Buffer.from(' ')])))
})

test('unsupported versions, actions, conflicting attribution and reserved facts fail',()=>{
  for(const edit of [{spec:'0.9.0'},{authority:'execute'},{action:'send'},{interpretation:'author'},
    {source:{...record.source,uri:'file:///unknown'}},{checks:[record.checks[0],record.checks[0]]},
    {checks:[{...record.checks[0],fact:'constructor'}]}]){
    assert.throws(()=>verify({...record,...edit}))
    assert.throws(()=>verifyRecord({...record,...edit}))
  }
})

test('unknown and malformed are distinct (0.1.0)',()=>{
  for(const input of [null,[],1,{permission:'yes'},{unknown:false},Object.create({permission:true}),
    {get permission(){throw Error('getter executed')}}])
    assert.equal(evaluate(record,input).decision.status,'invalid_facts')
  assert.deepEqual(evaluate(record).decision.missing,['permission','opensFreely'])
  assert.deepEqual(evaluate(record,{opensFreely:false}).decision.reasons,['opensFreely'])
})

test('CLI exit codes (legacy positional form)',()=>{
  for(const [input,code] of [['{}',0],['bad json',1],['{"permission":null}',2]]){
    const res=spawnSync(process.execPath,['cli.mjs','example.json',input,'example.txt'],{encoding:'utf8'})
    assert.equal(res.status,code)
    if(!code)assert.equal(JSON.parse(res.stdout).sourceChecked,true)
  }
})

test('spec 0.2.0 4-state decisions, guard, and Ed25519 signature verification',()=>{
  const r02={
    ...record,
    spec:'0.2.0',
    checks:record.checks.map((c,i)=>i===0?{...c,onConflict:'Reconcile permission record independently.'}:c),
    scar:{costPaid:'Damaged spine',whoBoreTheCost:'Book owner',mistakeOrTension:'Trimmed without permission'},
    lineage:{recordedAt:'2026-12-19',conflictStatus:'none'}
  }
  const c1=evaluate(r02,{permission:'conflict',opensFreely:true})
  assert.equal(c1.decision.status,'conflict')
  assert.deepEqual(c1.decision.conflicts,['permission'])
  assert.equal(c1.decision.guard.execution,false)
  assert.equal(c1.decision.guard.modelTextCanOverride,false)

  const both=evaluate(r02,{permission:'conflict',opensFreely:false})
  assert.equal(both.decision.status,'stop')
  assert.deepEqual(both.decision.reasons,['opensFreely'])
  assert.deepEqual(both.decision.conflicts,['permission'])

  const unresolved=evaluateRecord({...r02,lineage:{recordedAt:'2026-12-19',conflictStatus:'unresolved'}},{permission:true,opensFreely:true})
  assert.equal(unresolved.decision.status,'abstain')

  const {publicKey,privateKey}=generateKeyPairSync('ed25519')
  const pubPem=publicKey.export({type:'spki',format:'pem'}).toString()
  const privPem=privateKey.export({type:'pkcs8',format:'pem'}).toString()
  const signed=signRecord(r02,privPem,{keyId:'test-key'})
  assert.equal(verifySignature(signed,pubPem),true)
  assert.equal(verifySignature({...signed,recommend:'Tampered'},pubPem),false)
})

test('CLI authoring subcommands (init, validate, test, export-skill)',()=>{
  const dir=mkdtempSync(join(tmpdir(),'heuriome-cli-test-'))
  try{
    const recPath=join(dir,'sample.json')
    const init=spawnSync(process.execPath,['cli.mjs','init','--id','sample-check','--author','External Engineer','--out',recPath],{encoding:'utf8'})
    assert.equal(init.status,0,init.stderr)
    const val=spawnSync(process.execPath,['cli.mjs','validate',recPath],{encoding:'utf8'})
    assert.equal(val.status,0,val.stderr)
    const tbl=spawnSync(process.execPath,['cli.mjs','test',recPath],{encoding:'utf8'})
    assert.equal(tbl.status,0,tbl.stderr)
    const skillDir=join(dir,'exported-skill')
    const exp=spawnSync(process.execPath,['cli.mjs','export-skill',recPath,'--out',skillDir],{encoding:'utf8'})
    assert.equal(exp.status,0,exp.stderr)
    const md=readFileSync(join(skillDir,'sample-check','SKILL.md'),'utf8')
    assert.match(md,/External Engineer/)
    // Verify offline serve-stdio JSON-RPC server
    const reqs=[
      JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',clientInfo:{name:'t',version:'1'},capabilities:{}}}),
      JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list'}),
      JSON.stringify({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'list_records',arguments:{}}}),
      JSON.stringify({jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'evaluate_decision',arguments:{id:'sample-check',facts:{primaryGuardConfirmed:true}}}})
    ].join('\n')+'\n'
    const stdio=spawnSync(process.execPath,['cli.mjs','serve-stdio','--dir',dir],{input:reqs,encoding:'utf8'})
    assert.equal(stdio.status,0,stdio.stderr)
    const lines=stdio.stdout.trim().split('\n').map(l=>JSON.parse(l))
    assert.equal(lines.length,4)
    assert.equal(lines[1].result.tools.length,3)
    assert.equal(lines[2].result.structuredContent.count,1)
    assert.equal(lines[3].result.structuredContent.status,'recommend')
  }finally{
    rmSync(dir,{recursive:true,force:true})
  }
})
