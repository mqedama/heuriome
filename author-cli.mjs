#!/usr/bin/env node
// Offline Heuriome authoring, validation, testing, Ed25519 signing, and Agent Skill export CLI.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {verifyRecord,evaluateRecord} from './engine.mjs'
import {signRecord,verifySignature} from './sign.mjs'
import {serveStdio} from './stdio-mcp.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')

function parseFlags(args){
 const pos=[],flags={}
 for(let i=0;i<args.length;i++){
  if(args[i].startsWith('--')){
   const key=args[i].slice(2)
   const next=args[i+1]
   if(next!==undefined&&!next.startsWith('--')){flags[key]=next;i++}
   else flags[key]=true
  }else pos.push(args[i])
 }
 return {pos,flags}
}

function writeExclusive(path,content){
 mkdirSync(dirname(path),{recursive:true})
 writeFileSync(path,content,{flag:'wx'})
}

const TOKEN_RE=new RegExp('\\b(?:'+['sk-','ghp_','gho_','github'+'_pat_','AKIA'].join('|')+')[A-Za-z0-9_-]{12,}\\b','g')
function redact(text){
 return text
  .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,'[REDACTED_EMAIL]')
  .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,'[REDACTED_IP]')
  .replace(TOKEN_RE,'[REDACTED_TOKEN]')
}

function renderSkillMarkdown(record,license='CC-BY-4.0'){
 const ar=record.language==='ar'
 const useWhen=record.applicability?.appliesWhen?.[0]
  ? (ar?'استخدمها عند: ':'Use when: ')+record.applicability.appliesWhen[0]
  : (ar?'استخدمها لمراجعة القرار قبل التنفيذ.':'Use when evaluating this decision before taking action.')
 const desc=(record.tradeoff+' '+useWhen).slice(0,1000)
 const lines=[
  '---',
  'name: '+record.id,
  'description: '+JSON.stringify(desc),
  'license: '+license,
  'metadata:',
  '  author: '+JSON.stringify(record.author),
  '  version: '+JSON.stringify(record.version),
  '  language: '+record.language,
  '  heuriome-spec: '+JSON.stringify(record.spec),
  '  decision-record: "references/heuriome.json"',
  '  source: '+JSON.stringify(record.source.uri),
  '  source-sha256: '+JSON.stringify(record.source.sha256),
  '  interpretation: '+JSON.stringify(record.interpretation),
  ...(record.signature?['  signature-algorithm: '+JSON.stringify(record.signature.algorithm),'  signature-key-id: '+JSON.stringify(record.signature.keyId)]:[]),
  '---',
  '# '+record.id,
  '',
  record.context,
  '',
  (ar?'## المفاضلة':'## Trade-off'),
  record.tradeoff,
  ''
 ]
 if(record.pivotQuestion){
  lines.push(ar?'## السؤال الفاصل':'## Pivot Question',record.pivotQuestion,'')
 }
 if(record.clarificationVariables?.length){
  lines.push(ar?'## متغيرات الاستيضاح':'## Clarification Variables',...record.clarificationVariables.map((v,i)=>(i+1)+'. '+v),'')
 }
 lines.push(ar?'## شروط التحقق والتوقف':'## Decision Checks')
 for(const c of record.checks){
  lines.push('- **'+c.fact+'**: '+c.question)
  lines.push('  - '+(ar?'عند النفي (توقف): ':'If false (stop): ')+c.stop)
  if(c.onConflict)lines.push('  - '+(ar?'عند التعارض: ':'If conflicting: ')+c.onConflict)
 }
 lines.push('',ar?'## التوصية عند تحقق الشروط':'## Recommendation',record.recommend,'')
 if(record.applicability){
  lines.push(ar?'## نطاق التطبيق والحالات المضادة':'## Applicability & Counterexamples')
  lines.push(...record.applicability.doesNotApplyWhen.map(x=>'- '+(ar?'لا تنطبق عند: ':'Does not apply when: ')+x))
  if(record.applicability.counterexamples?.length){
   lines.push(...record.applicability.counterexamples.map(x=>'- '+(ar?'حالة مضادة: ':'Counterexample: ')+x))
  }
  lines.push('')
 }
 if(record.falsifiers?.length){
  lines.push(ar?'## ما الذي يغيّر القرار؟':'## What Would Change This Decision?',...record.falsifiers.map(x=>'- '+x),'')
 }
 if(record.scar){
  lines.push(ar?'## الندبة وتكلفة الخطأ':'## The Scar',
   '- '+(ar?'الموقف/التوتر: ':'Mistake/tension: ')+record.scar.mistakeOrTension,
   '- '+(ar?'الكلفة: ':'Cost paid: ')+record.scar.costPaid,
   '- '+(ar?'من تحمّل الثمن: ':'Who bore the cost: ')+record.scar.whoBoreTheCost,'')
 }
 lines.push(ar?'## الحدود الدائمة وحماية القرار':'## Permanent Boundary & Decision Guard',record.boundary)
 if(record.guard?.rules?.length){
  lines.push('',...record.guard.rules.map(r=>'- `'+r.code+'`: '+r.text))
 }
 lines.push('',ar
  ?'انسب التجربة إلى '+record.author+' وميّز اجتهادك عنها. لا تتحدث باسمه ولا تنفّذ إجراءات خارجية.'
  :'Credit '+record.author+' for the experience and label your own inference. Never speak for the author or execute external actions.',
  '',
  record.author+' · '+record.id+' v'+record.version+' · '+record.source.uri,'')
 return lines.join('\n')
}

function renderCasesMarkdown(record){
 const ar=record.language==='ar'
 const checks=record.checks
 const lines=[
  '# '+(ar?'حالات اختبار مرجعية · ':'Reference Test Cases · ')+record.id,
  '',
  '## 1 · '+(ar?'توقف عند أول مانع':'Stop at First Boundary'),
  '',
  'Facts: `'+JSON.stringify({[checks[0].fact]:false})+'`',
  '',
  checks[0].stop,
  '',
  '## 2 · '+(ar?'نقص معلومات (استيضاح)':'Missing Evidence (Ask)'),
  '',
  'Facts: `{}`',
  '',
  checks[0].question,
  '',
  '## 3 · '+(ar?'تحقق جميع الشروط (توصية للمراجعة)':'All Checks Confirmed (Review-Only Recommendation)'),
  '',
  'Facts: `'+JSON.stringify(Object.fromEntries(checks.map(c=>[c.fact,true])))+'`',
  '',
  record.recommend,
  ''
 ]
 if(record.spec==='0.2.0'){
  lines.push('## 4 · '+(ar?'تعارض روايات':'Conflicting Evidence'),'',
   'Facts: `'+JSON.stringify({[checks[0].fact]:'conflict'})+'`','',
   checks[0].onConflict||(ar?'توقف للتحقق من التوقيت والمصدر الرسمي.':'Pause to verify timing and the authoritative source.'),'')
 }
 return lines.join('\n')
}

const [cmd,...rest]=process.argv.slice(2)
const {pos,flags}=parseFlags(rest)

try{
 if(cmd==='init'){
  const out=flags.out||pos[0]
  if(!out)throw Error('Usage: init --out <record.json> [--id my-decision] [--author "Name"] [--lang en|ar] [--spec 0.2.0|0.1.0]')
  const spec=flags.spec||'0.2.0'
  const lang=flags.lang||'en'
  const id=flags.id||'example-decision'
  const author=flags.author||'Author Name'
  const today=new Date().toISOString().slice(0,10)
  const sampleText='Describe the real incident, trade-off, and what it cost.\n'
  const base={
   spec,id,version:'0.1.0',language:lang,authority:'advice-only',author,
   source:{uri:'https://example.com/notes/'+id,kind:'illustration',sha256:sha(Buffer.from(sampleText)),scope:'utf8-text'},
   context:'Describe the real situation and your role.',
   interpretation:'illustration',
   tradeoff:'State what you prioritized over what, and who bears the cost of an error.',
   boundary:'Advice only. Never execute actions or override human review.',
   checks:[
    {fact:'primaryGuardConfirmed',question:'Has the primary safety condition been verified?',stop:'Stop and verify the primary safety condition before proceeding.'}
   ],
   recommend:'Proceed with the reviewed next step while keeping the boundary visible.'
  }
  if(spec==='0.2.0'){
   base.pivotQuestion='What is the single question that separates the safe path from the risky path?'
   base.applicability={appliesWhen:['Situation matches the documented constraints.'],doesNotApplyWhen:['Constraints differ materially from the original incident.']}
   base.falsifiers=['Measured evidence contradicting the primary assumption.']
   base.lineage={recordedAt:today,experiencedAt:null,publishedAt:null,conflictStatus:'none'}
   base.guard={mode:'review_only',execution:false,modelTextCanOverride:false,rules:[{code:'advice_only',text:base.boundary}]}
  }
  verifyRecord(base)
  writeExclusive(out,JSON.stringify(base,null,2)+'\n')
  console.log(JSON.stringify({status:'created',path:out,spec,id}))
 }else if(cmd==='validate'){
  const file=pos[0]
  if(!file)throw Error('Usage: validate <record.json> [--source <file>] [--pubkey <pub.pem>]')
  const record=JSON.parse(readFileSync(file,'utf8'))
  const bytes=flags.source?readFileSync(flags.source):undefined
  const publicKeyPem=flags.pubkey?readFileSync(flags.pubkey,'utf8'):undefined
  const verified=verifyRecord(record,{bytes,publicKeyPem})
  console.log(JSON.stringify({status:'valid',spec:verified.spec,id:verified.id,version:verified.version,author:verified.author,sourceChecked:bytes!==undefined,signatureChecked:publicKeyPem!==undefined}))
 }else if(cmd==='decide'){
  const [file,factsRaw]=pos
  if(!file)throw Error('Usage: decide <record.json> \'<factsJson>\' [--source <file>] [--pubkey <pub.pem>]')
  const record=JSON.parse(readFileSync(file,'utf8'))
  const facts=factsRaw?JSON.parse(factsRaw):{}
  const bytes=flags.source?readFileSync(flags.source):undefined
  const publicKeyPem=flags.pubkey?readFileSync(flags.pubkey,'utf8'):undefined
  const result=evaluateRecord(record,facts,{bytes,publicKeyPem})
  console.log(JSON.stringify(result,null,2))
  if(result.decision.status==='invalid_facts')process.exit(2)
 }else if(cmd==='test'){
  const file=pos[0]
  if(!file)throw Error('Usage: test <record.json> [--source <file>] [--pubkey <pub.pem>]')
  const record=JSON.parse(readFileSync(file,'utf8'))
  const bytes=flags.source?readFileSync(flags.source):undefined
  const publicKeyPem=flags.pubkey?readFileSync(flags.pubkey,'utf8'):undefined
  const verified=verifyRecord(record,{bytes,publicKeyPem})
  if(bytes!==undefined){
   let tamperedFailed=false
   try{verifyRecord(record,{bytes:Buffer.concat([bytes,Buffer.from(' ')])})}catch{tamperedFailed=true}
   if(!tamperedFailed)throw Error('Tamper check failed to reject altered source')
  }
  const keys=verified.checks.map(c=>c.fact)
  if(keys.length>6)throw Error('Truth table exceeds safe exhaustive cap (max 6 checks)')
  const values=verified.spec==='0.2.0'?[undefined,true,false,'conflict']:[undefined,true,false]
  let combos=[{}]
  for(const k of keys){
   const next=[]
   for(const c of combos)for(const v of values)next.push(v===undefined?{...c}:{...c,[k]:v})
   combos=next
  }
  for(const facts of combos){
   const res=evaluateRecord(verified,facts).decision
   const hasFalse=keys.some(k=>facts[k]===false)
   const hasConflict=keys.some(k=>facts[k]==='conflict')
   const hasMissing=keys.some(k=>!Object.hasOwn(facts,k))
   const expected=verified.lineage?.conflictStatus==='unresolved'?'abstain':hasFalse?'stop':hasConflict?'conflict':hasMissing?'ask':'recommend'
   if(res.status!==expected)throw Error('Mismatch for '+JSON.stringify(facts)+': got '+res.status+', expected '+expected)
   if(hasFalse&&hasConflict&&verified.spec==='0.2.0'&&(!res.reasons?.length||!res.conflicts?.length))
    throw Error('Co-occurring stop and conflict must preserve both reasons and conflicts')
  }
  if(evaluateRecord(verified,{__unknown__:true}).decision.status!=='invalid_facts')throw Error('Failed invalid_facts check')
  console.log(JSON.stringify({status:'passed',spec:verified.spec,id:verified.id,statesChecked:combos.length,sourceChecked:bytes!==undefined,signatureChecked:publicKeyPem!==undefined}))
 }else if(cmd==='export-skill'){
  const file=pos[0],out=flags.out
  if(!file||!out)throw Error('Usage: export-skill <record.json> --out <dir> [--license CC-BY-4.0]')
  const record=verifyRecord(JSON.parse(readFileSync(file,'utf8')))
  const root=join(out,record.id)
  writeExclusive(join(root,'SKILL.md'),renderSkillMarkdown(record,flags.license||'CC-BY-4.0'))
  writeExclusive(join(root,'references','heuriome.json'),JSON.stringify(record,null,2)+'\n')
  writeExclusive(join(root,'references','cases.md'),renderCasesMarkdown(record))
  console.log(JSON.stringify({status:'exported',id:record.id,author:record.author,dir:root}))
 }else if(cmd==='draft-postmortem'){
  const srcFile=pos[0],out=flags.out
  if(!srcFile||!out)throw Error('Usage: draft-postmortem <postmortem.md> --out <draft.json> --id <id> --author "<name>" [--lang en|ar] [--uri https://...]')
  const rawBytes=readFileSync(srcFile)
  const cleaned=redact(rawBytes.toString('utf8'))
  const lines=cleaned.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
  const heading=lines.find(l=>l.startsWith('#'))?.replace(/^#+\s*/,'')||'Incident post-mortem'
  const bullets=lines.filter(l=>/^[-*]\s+/.test(l)).map(l=>l.replace(/^[-*]\s+/,'')).slice(0,4)
  const id=flags.id||'postmortem-draft'
  const author=flags.author||'Engineering Team (Draft)'
  const lang=flags.lang||'en'
  const uri=flags.uri||'https://example.com/postmortems/'+id
  const today=new Date().toISOString().slice(0,10)
  const draft={
   spec:'0.2.0',id,version:'0.1.0',language:lang,authority:'advice-only',author,
   source:{uri,kind:'postmortem',sha256:sha(rawBytes),scope:'utf8-text'},
   context:'[DRAFT FROM POST-MORTEM — REVIEW REQUIRED] '+heading+': '+(lines.find(l=>!l.startsWith('#'))||'Summarize the incident context.'),
   interpretation:'editorial-inference',
   tradeoff:'[REVIEW REQUIRED] State what safety or reliability guarantee takes priority over speed.',
   boundary:'Draft extracted from a post-mortem for human review. Advice only; never execute actions or publish without redaction review.',
   pivotQuestion:'[REVIEW REQUIRED] What single question separates safe rollout from repeating this incident?',
   clarificationVariables:bullets.length?bullets:['[REVIEW REQUIRED] Add concrete metrics or preconditions to verify.'],
   scar:{
    mistakeOrTension:'[DRAFT] '+heading,
    costPaid:'[REVIEW REQUIRED] Record the actual outage duration, data risk, or team cost.',
    whoBoreTheCost:'[REVIEW REQUIRED] Users, on-call engineers, or customers affected.',
    origin:'editorial-inference'
   },
   applicability:{
    appliesWhen:['Changes touching the same subsystem or failure mode described in: '+heading],
    doesNotApplyWhen:['[REVIEW REQUIRED] Document when a simpler path is safe.']
   },
   falsifiers:['[REVIEW REQUIRED] What measured evidence would change this recommendation?'],
   lineage:{recordedAt:today,experiencedAt:null,publishedAt:null,conflictStatus:'none'},
   guard:{mode:'hold_on_conflict',execution:false,modelTextCanOverride:false,rules:[{code:'postmortem_draft_review',text:'Draft extracted from a post-mortem. Human review and redaction check required before relying on this guidance.'}]},
   checks:[
    {fact:'rollbackVerified',question:'Has a tested rollback or containment path been verified before applying this change?',stop:'Stop and prepare a tested rollback path before proceeding.'}
   ],
   recommend:'[REVIEW REQUIRED] Proceed only with the verified safeguard and monitoring checklist.'
  }
  verifyRecord(draft,{bytes:rawBytes})
  writeExclusive(out,JSON.stringify(draft,null,2)+'\n')
  console.log(JSON.stringify({status:'drafted',path:out,id,sourceSha256:draft.source.sha256,redacted:cleaned!==rawBytes.toString('utf8')}))
 }else if(cmd==='sign'){
  const file=pos[0]
  if(!file||!flags.key||!flags['key-id']||!flags.out)throw Error('Usage: sign <record.json> --key <priv.pem> --key-id <id> --out <signed.json> [--pubkey-uri https://...]')
  const record=verifyRecord(JSON.parse(readFileSync(file,'utf8')))
  if(record.spec!=='0.2.0')throw Error('Signing requires spec 0.2.0')
  const signed=signRecord(record,readFileSync(flags.key,'utf8'),{keyId:flags['key-id'],publicKeyUri:flags['pubkey-uri']})
  writeExclusive(flags.out,JSON.stringify(signed,null,2)+'\n')
  console.log(JSON.stringify({status:'signed',path:flags.out,keyId:signed.signature.keyId}))
 }else if(cmd==='verify-sig'){
  const file=pos[0]
  if(!file||!flags.pubkey)throw Error('Usage: verify-sig <signed.json> --pubkey <pub.pem>')
  const record=JSON.parse(readFileSync(file,'utf8'))
  const ok=verifySignature(record,readFileSync(flags.pubkey,'utf8'))
  console.log(JSON.stringify({status:ok?'verified':'invalid',id:record.id,keyId:record.signature?.keyId??null}))
  if(!ok)process.exit(1)
 }else if(cmd==='serve-stdio'){
  const dir=flags.dir||pos[0]
  if(!dir)throw Error('Usage: serve-stdio --dir <records-dir> [--pubkey <pub.pem>]')
  const publicKeyPem=flags.pubkey?readFileSync(flags.pubkey,'utf8'):undefined
  serveStdio(dir,{publicKeyPem})
 }else{
  throw Error('Unknown command. Available: init, validate, decide, test, export-skill, draft-postmortem, sign, verify-sig, serve-stdio')
 }
}catch(e){
 console.error(e.message)
 process.exit(1)
}
