#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'
import {evaluate} from './index.mjs'

const SUBCOMMANDS=new Set(['init','validate','decide','test','export-skill','draft-postmortem','sign','verify-sig','serve-stdio'])
const usage='Usage:\n  heuriome record.json [facts-json] [local-source-file]\n  heuriome <init|validate|decide|test|export-skill|draft-postmortem|sign|verify-sig|serve-stdio> [...args]'

const args=process.argv.slice(2)
const first=args[0]

if(first && SUBCOMMANDS.has(first)){
  const authorCli=join(dirname(fileURLToPath(import.meta.url)),'author-cli.mjs')
  const res=spawnSync(process.execPath,[authorCli,...args],{stdio:'inherit'})
  process.exit(res.status ?? 1)
}

try{
  const [file,input='{}',source,...extra]=args
  if(file==='--help' || file==='-h') console.log(usage)
  else{
    if(!file||extra.length)throw Error(usage)
    const result=evaluate(JSON.parse(readFileSync(file,'utf8')),JSON.parse(input),
      source===undefined?undefined:readFileSync(source))
    console.log(JSON.stringify(result,null,2))
    if(result.decision.status==='invalid_facts')process.exitCode=2
  }
}catch(error){
  console.error(error.message)
  process.exitCode=1
}
