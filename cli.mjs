#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {evaluate} from './index.mjs'
const usage='node cli.mjs record.json [facts-json] [local-source-file]'
try{
  const [file,input='{}',source,...extra]=process.argv.slice(2)
  if(file==='--help') console.log(usage)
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
