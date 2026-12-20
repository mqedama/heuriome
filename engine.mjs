// Version-routing Heuriome engine supporting spec 0.1.0 and draft 0.2.0 without silent downgrade.
import {verify as verify01} from './validate.mjs'
import {decide as decide01} from './decide.mjs'
import {verify02} from './validate-0.2.0.mjs'
import {decide02} from './decide-0.2.0.mjs'

export const supportedSpecs=['0.1.0','0.2.0']

export function verifyRecord(record,{bytes,publicKeyPem}={}){
 if(!record||typeof record!=='object'||Array.isArray(record))throw Error('Record must be a JSON object')
 if(record.spec==='0.1.0'){
  if(publicKeyPem!==undefined)throw Error('Spec 0.1.0 does not support Ed25519 signatures')
  return verify01(record,bytes)
 }
 if(record.spec==='0.2.0')return verify02(record,{bytes,publicKeyPem})
 throw Error('Unsupported Heuriome spec version: '+String(record.spec))
}

export function evaluateRecord(record,facts={},{bytes,publicKeyPem,suggestedFacts}={}){
 const verified=verifyRecord(record,{bytes,publicKeyPem})
 const decision=verified.spec==='0.2.0'?decide02(verified,facts,{suggestedFacts}):decide01(verified,facts)
 return {
  spec:verified.spec,
  id:verified.id,
  version:verified.version,
  language:verified.language,
  author:verified.author,
  authority:verified.authority,
  interpretation:verified.interpretation,
  source:verified.source,
  sourceChecked:bytes!==undefined,
  signatureChecked:publicKeyPem!==undefined,
  boundary:verified.boundary,
  ...(verified.guard?{guard:verified.guard}:{}),
  decision
 }
}
