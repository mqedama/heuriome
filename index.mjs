import {verify} from './validate.mjs'
import {decide} from './decide.mjs'
import {verifyRecord,evaluateRecord} from './engine.mjs'
import {signRecord,verifySignature} from './sign.mjs'
import {loadLocalRecords,createStdioHandler,serveStdio} from './stdio-mcp.mjs'
export {verify,verifyRecord,evaluateRecord,signRecord,verifySignature,loadLocalRecords,createStdioHandler,serveStdio}

// Accept only a JSON object of explicit answers. Unknown answers are omitted.
export function evaluate(record, facts={}, sourceBytes){
  if(record && typeof record==='object' && record.spec==='0.2.0'){
    return evaluateRecord(record,facts,sourceBytes)
  }
  const r=verify(record,sourceBytes)
  const plain=facts!==null && typeof facts==='object' &&
    [null,Object.prototype].includes(Object.getPrototypeOf(facts)) &&
    Reflect.ownKeys(facts).every(key=>{
      const descriptor=Object.getOwnPropertyDescriptor(facts,key)
      return typeof key==='string' && descriptor.enumerable && 'value' in descriptor
    })
  return {
    id:r.id,version:r.version,spec:r.spec,language:r.language,
    authority:r.authority,author:r.author,source:{...r.source},
    sourceChecked:sourceBytes!==undefined,interpretation:r.interpretation,
    boundary:r.boundary,decision:decide(r,plain?facts:null)
  }
}
