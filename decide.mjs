// A known boundary takes priority over any missing answer. No effectful actions.
export function decide(rule,facts={}){
 const {checks,recommend}=rule
 if(!facts||typeof facts!=='object'||Array.isArray(facts)||Object.keys(facts).some(k=>!checks.some(c=>c.fact===k)||typeof facts[k]!=='boolean'))
  return {status:'invalid_facts',allowed:checks.map(c=>c.fact)}
 const blocked=checks.filter(c=>Object.hasOwn(facts,c.fact)&&facts[c.fact]===false)
 const missing=checks.filter(c=>!Object.hasOwn(facts,c.fact))
 if(blocked.length)return {status:'stop',reasons:blocked.map(c=>c.fact),next:blocked[0].stop}
 if(missing.length)return {status:'ask',missing:missing.map(c=>c.fact),next:missing[0].question}
 return {status:'recommend',next:recommend}
}
