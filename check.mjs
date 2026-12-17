import {readFileSync} from 'node:fs'
import {verify} from './validate.mjs'
import {decide} from './decide.mjs'
try{
 const [file,input='{}',source]=process.argv.slice(2)
 if(!file)throw Error('Usage: node check.mjs record.json [facts-json] [local-source-file]')
 const record=verify(JSON.parse(readFileSync(file,'utf8')),source?readFileSync(source):undefined)
 const decision=decide(record,JSON.parse(input))
 console.log(JSON.stringify({id:record.id,version:record.version,authority:record.authority,sourceChecked:!!source,boundary:record.boundary,decision},null,2))
 if(decision.status==='invalid_facts')process.exitCode=2
}catch(error){
 console.error(error.message)
 process.exitCode=1
}
