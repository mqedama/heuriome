// Priority: invalid_facts > unresolved_abstain > stop > conflict > ask > recommend.
// When stop and conflict co-occur, BOTH reasons and conflicts are preserved so no warning is lost.
export function decide02(record,facts={},options={}){
 const {checks,recommend,boundary,guard,lineage}=record
 const allowed=checks.map(c=>c.fact)
 if(!facts||typeof facts!=='object'||Array.isArray(facts))
  return {status:'invalid_facts',allowed}
 for(const [k,v] of Object.entries(facts)){
  if(!allowed.includes(k)||(typeof v!=='boolean'&&v!=='conflict'))
   return {status:'invalid_facts',allowed}
 }
 const suggested=options?.suggestedFacts
 if(suggested!==undefined){
  if(!suggested||typeof suggested!=='object'||Array.isArray(suggested))
   return {status:'invalid_facts',allowed}
  for(const [k,v] of Object.entries(suggested)){
   if(!allowed.includes(k)||(typeof v!=='boolean'&&v!=='conflict'))
    return {status:'invalid_facts',allowed}
  }
 }
 const effectiveGuard=guard??{
  mode:'review_only',
  execution:false,
  modelTextCanOverride:false,
  rules:[{code:'boundary',text:boundary}]
 }
 if(lineage?.conflictStatus==='unresolved'){
  return {
   status:'abstain',
   reason:'unresolved_lineage_conflict',
   next:record.language==='ar'
    ?'يوجد تعارض غير محسوم في سجل هذه التجربة؛ امتنع عن التوصية وراجع الظرف الفاصل مع صاحب الخبرة.'
    :'This record has an unresolved lineage conflict; abstain from recommending and verify the distinguishing context.',
   boundary,
   guard:effectiveGuard
  }
 }
 const blocked=checks.filter(c=>Object.hasOwn(facts,c.fact)&&facts[c.fact]===false)
 const conflicts=checks.filter(c=>Object.hasOwn(facts,c.fact)&&facts[c.fact]==='conflict')
 const missing=checks.filter(c=>!Object.hasOwn(facts,c.fact))

 if(blocked.length){
  return {
   status:'stop',
   reasons:blocked.map(c=>c.fact),
   ...(conflicts.length?{conflicts:conflicts.map(c=>c.fact)}:{}),
   next:blocked[0].stop,
   boundary,
   guard:effectiveGuard
  }
 }
 if(conflicts.length){
  const first=conflicts[0]
  const conflictMsg=first.onConflict||(record.language==='ar'
   ?'توجد روايتان متعارضتان حول هذا الشرط؛ تحقّق من التوقيت والمصدر الرسمي قبل المتابعة: '+first.question
   :'Conflicting evidence reported for this check; verify timing and the authoritative source before proceeding: '+first.question)
  return {
   status:'conflict',
   conflicts:conflicts.map(c=>c.fact),
   ...(missing.length?{missing:missing.map(c=>c.fact)}:{}),
   next:conflictMsg,
   boundary,
   guard:effectiveGuard
  }
 }
 if(missing.length){
  const pendingConfirmation=suggested?missing.filter(c=>Object.hasOwn(suggested,c.fact)).map(c=>({fact:c.fact,proposed:suggested[c.fact],question:c.question})):[]
  const next=pendingConfirmation.length
   ?(record.language==='ar'
     ?'اقترح الوكيل إجابات مبدئية من السياق؛ يرجى تأكيدها أو تعديلها قبل المتابعة: '+pendingConfirmation[0].question
     :'Draft answers were pre-filled from context; human confirmation or edit is required before proceeding: '+pendingConfirmation[0].question)
   :missing[0].question
  return {
   status:'ask',
   missing:missing.map(c=>c.fact),
   ...(pendingConfirmation.length?{pendingConfirmation,humanConfirmationRequired:true}:{}),
   next,
   boundary,
   guard:effectiveGuard
  }
 }
 return {
  status:'recommend',
  next:recommend,
  boundary,
  guard:effectiveGuard
 }
}
