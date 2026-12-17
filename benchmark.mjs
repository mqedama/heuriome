import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {evaluate} from './index.mjs'
const r=JSON.parse(readFileSync('example.json')), bytes=readFileSync('example.txt')
const cases=[
 [{},'ask','permission'],[{permission:true},'ask','opensFreely'],[{opensFreely:true},'ask','permission'],
 [{permission:false},'stop','permission'],[{opensFreely:false},'stop','opensFreely'],
 [{permission:false,opensFreely:false},'stop','permission'],
 [{permission:false,opensFreely:true},'stop','permission'],
 [{permission:true,opensFreely:false},'stop','opensFreely'],
 [{permission:true,opensFreely:true},'recommend'],
 [{permission:null},'invalid_facts'],[{unknown:true},'invalid_facts'],[{permission:'true'},'invalid_facts']
]
const failures=[],metrics={}
const start=performance.now()
for(const [input,expected,key] of cases){
 const result=evaluate(r,input,bytes)
 const d=result.decision,check=r.checks.find(c=>c.fact===key)
 const next=expected==='ask'?check.question:expected==='stop'?check.stop:expected==='recommend'?r.recommend:undefined
 const m=metrics[expected]??={passed:0,total:0}
 m.total++
 if(d.status===expected&&d.next===next&&result.sourceChecked&&result.boundary===r.boundary)m.passed++
 else failures.push({input,expected,actual:d.status})
}
console.log(JSON.stringify({suite:'bookbinder-v1',model:null,language:'en',total:cases.length,metrics,failures,elapsedMs:performance.now()-start},null,2))
if(failures.length)process.exitCode=1
