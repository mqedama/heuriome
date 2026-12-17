import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {evaluate,verify} from './index.mjs'
const record=JSON.parse(readFileSync('example.json'))
const source=readFileSync('example.txt')
test('source verification and advice retain provenance',()=>{
  const advice=evaluate(record,{},source)
  assert.equal(advice.sourceChecked,true)
  assert.equal(evaluate(record).sourceChecked,false)
  assert.deepEqual(advice.source,record.source)
  for(const field of ['id','author','authority','boundary','interpretation','version','language','spec'])
    assert.equal(advice[field],record[field])
  assert.throws(()=>evaluate(record,{},Buffer.concat([source,Buffer.from(' ')])))
})
test('unsupported versions, actions, conflicting attribution and reserved facts fail',()=>{
  for(const edit of [{spec:'0.2.0'},{authority:'execute'},{action:'send'},{interpretation:'author'},
    {source:{...record.source,uri:'file:///unknown'}},{checks:[record.checks[0],record.checks[0]]},
    {checks:[{...record.checks[0],fact:'constructor'}]}])assert.throws(()=>verify({...record,...edit}))
})
test('unknown and malformed are distinct',()=>{
  for(const input of [null,[],1,{permission:'yes'},{unknown:false},Object.create({permission:true}),
    {get permission(){throw Error('getter executed')}}])
    assert.equal(evaluate(record,input).decision.status,'invalid_facts')
  assert.deepEqual(evaluate(record).decision.missing,['permission','opensFreely'])
  assert.deepEqual(evaluate(record,{opensFreely:false}).decision.reasons,['opensFreely'])
})
test('CLI exit codes',()=>{
  for(const [input,code] of [['{}',0],['bad json',1],['{"permission":null}',2]]){
    const res=spawnSync(process.execPath,['cli.mjs','example.json',input,'example.txt'],{encoding:'utf8'})
    assert.equal(res.status,code)
    if(!code)assert.equal(JSON.parse(res.stdout).sourceChecked,true)
  }
})
