// Pure Node.js Ed25519 canonical signing and verification for Heuriome 0.2.0 records.
import {sign,verify as cryptoVerify} from 'node:crypto'

function canonicalize(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value)
 if(Array.isArray(value))return '['+value.map(canonicalize).join(',')+']'
 const keys=Object.keys(value).sort()
 return '{'+keys.map(k=>JSON.stringify(k)+':'+canonicalize(value[k])).join(',')+'}'
}

export function payloadBytes(record){
 const {signature,...unsigned}=record
 return Buffer.from('heuriome-record-v0.2.0\n'+canonicalize(unsigned),'utf8')
}

export function signRecord(record,privateKeyPem,{keyId,publicKeyUri}={}){
 if(!keyId||typeof keyId!=='string')throw Error('keyId is required for signing')
 const bytes=payloadBytes(record)
 const sig=sign(null,bytes,privateKeyPem).toString('base64')
 return {
  ...record,
  signature:{
   algorithm:'ed25519',
   keyId,
   ...(publicKeyUri?{publicKeyUri}:{}),
   value:sig
  }
 }
}

export function verifySignature(record,publicKeyPem){
 if(!record?.signature||record.signature.algorithm!=='ed25519'||typeof record.signature.value!=='string')return false
 const bytes=payloadBytes(record)
 const sig=Buffer.from(record.signature.value,'base64')
 return cryptoVerify(null,bytes,publicKeyPem,sig)
}
