import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import Ajv from 'ajv'
const schema=JSON.parse(readFileSync(new URL('./schema.json',import.meta.url),'utf8'))
const validate=new Ajv({strict:true,ownProperties:true}).compile(schema)
export function verify(record,bytes){
 if(!validate(record)){
  const e=validate.errors[0]
  throw Error(e.instancePath+' '+e.message)
 }
 const names=new Set()
 for(const {fact} of record.checks){
  if(names.has(fact)||Object.hasOwn(Object.prototype,fact))throw Error('Duplicate or reserved fact')
  names.add(fact)
 }
 const {source}=record
 const url=new URL(source.uri)
 if(!url.hostname||url.username||url.password)throw Error('Invalid source')
 if((source.kind==='illustration')!==(record.interpretation==='illustration'))throw Error('Illustration attribution mismatch')
 if(bytes!==undefined&&createHash('sha256').update(bytes).digest('hex')!==source.sha256)throw Error('Source digest mismatch')
 return record
}
