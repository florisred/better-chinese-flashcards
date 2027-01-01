// Study: queue, card rendering, side controls, presets, delegation/keyboard.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
let queue=[], qIndex=0, stage=0, currentCard=null, queueDate=null, practice=false;
function maxStage(){ return state.settings.threeSided ? 2 : 1; }
function isFinalStage(){ return stage>=maxStage(); }
function sideOrder(){ return [state.settings.side1, state.settings.side2, state.settings.side3]; }
function advanceStage(){ if(stage<maxStage()) stage++; renderStudy(); }
function remainingNewCards(newPerDay, introducedToday){
  return Math.max(0, newPerDay - introducedToday);
}
// Fisher–Yates shuffle on a copy, so the caller's array is left untouched.
// `rng` is injectable for tests; production uses Math.random.
function shuffleQueue(items, rng=Math.random){
  const out=[...items];
  for(let i=out.length-1; i>0; i--){
    const j=Math.floor(rng()*(i+1));
    [out[i], out[j]]=[out[j], out[i]];
  }
  return out;
}
function studyPool(){
  // Archived decks never enter the queue, whatever the selection says.
  let pool=state.cards.filter(c=>{ const d=state.decks.find(x=>x.id===c.deckId); return d && !d.archived; });
  const sel=selectedDeckIds();
  if(sel!=='all') pool=pool.filter(c=>sel.includes(c.deckId));
  return pool;
}
// Cards a "continue" session could still draw: due reviewed cards plus
// brand-new cards not yet introduced. Used to decide whether to offer
// Continue on the Done screen.
function extraCardCount(){
  const now=Date.now();
  return studyPool().filter(c=>isNew(c) || c.state.due<=now).length;
}
// How many new cards a queue draws: the daily cap for the first lesson,
// or a fresh batch of newPerDay for a continue session.
function newBatchSize(newPerDay, introducedToday, extra){
  return extra ? newPerDay : remainingNewCards(newPerDay, introducedToday);
}
function buildQueue(extra=false){
  const now=Date.now();
  const pool=studyPool();
  // Due reviewed cards and brand-new cards (reps === 0, capped by new-per-day
  // for the first lesson of the day) are mixed together and shuffled, so
  // the same set never appears in the same 1, 2, 3… order from one session
  // to the next. A continue session (extra=true) ignores the daily cap and
  // draws the next batch of up to newPerDay new cards, so the user can
  // keep learning past the daily lesson; grades then count normally.
  const due=pool.filter(c=>!isNew(c) && c.state.due<=now);
  const todayEntry=state.log.find(x=>x.date===todayStr());
  const introducedToday=todayEntry ? (todayEntry.introduced||0) : 0;
  const remaining=newBatchSize(state.settings.newPerDay, introducedToday, extra);
  const news=pool.filter(c=>isNew(c)).sort((a,b)=>a.createdAt-b.createdAt).slice(0,remaining);
  // Record an in-progress session before discarding it (rate() already records
  // a completed queue, so only partial sessions need this).
  if(state.session && state.session.done>0 && state.session.done<state.session.total){
    state.sessions.push({date:dayKey(new Date()),done:state.session.done,total:state.session.total,correct:state.session.correct});
    if(state.sessions.length>100) state.sessions=state.sessions.slice(-100);
  }
  practice=false;
  queue=shuffleQueue([...due,...news]); qIndex=0; stage=0; queueDate=todayStr(); state.session={done:0,total:queue.length,correct:0};
  currentCard=queue[0]||null;
  renderStudyDeckSummary(); renderStudy();
}
// Restart repeats the cards just studied (the current queue, de-duplicated),
// as a practice pass: grading again must not re-schedule cards or re-count
// new cards, so rate() skips gradeCard() while practice is true. Rebuilding
// from due/new instead would always come up empty right after a session —
// graded cards are no longer due and today's new-card cap is exhausted —
// which is why Restart used to appear to do nothing.
// With no previous queue to repeat, fall back to a fresh buildQueue().
function dedupeQueue(queue){
  const seen=new Set(), out=[];
  for(const c of queue){
    if(!c || seen.has(c.id)) continue;
    seen.add(c.id); out.push(c);
  }
  return out;
}
function restartSession(){
  if(state.session && state.session.done>0 && state.session.done<state.session.total){
    state.sessions.push({date:dayKey(new Date()),done:state.session.done,total:state.session.total,correct:state.session.correct});
    if(state.sessions.length>100) state.sessions=state.sessions.slice(-100);
    save();
  }
  const restarted=dedupeQueue(queue).filter(c=>{
    const d=state.decks.find(x=>x.id===c.deckId);
    return d && !d.archived && state.cards.some(x=>x.id===c.id);
  });
  if(!restarted.length){ buildQueue(); return; }
  practice=true;
  // Re-shuffled on every restart, so a repeat pass is not the same order again.
  queue=shuffleQueue(restarted); qIndex=0; stage=0; queueDate=todayStr();
  state.session={done:0,total:queue.length,correct:0};
  currentCard=queue[0]||null;
  renderStudyDeckSummary(); renderStudy();
}
// Continue after the daily lesson: a fresh, real session (not a practice
// repeat) that ignores the new-per-day cap and draws the next batch of
// new cards plus any due cards. Grades schedule and log normally, and
// the finished daily lesson was already recorded by rate(), so this
// must not re-record it (buildQueue only records partial sessions).
function continueSession(){
  buildQueue(true);
  if(document.activeElement) document.activeElement.blur();
}
// Rebuild only when the date has changed; an unfinished session on the
// same date is left untouched, and a finished same-day session keeps
// its Done screen (with Restart / Continue) instead of being rebuilt
// into an empty queue.
function maybeRebuildQueue(){
  if(!queue.length){ if(state.cards.length) buildQueue(); else renderStudy(); return; }
  if(queueDate!==todayStr()) buildQueue();
  else renderStudy();
}
window.addEventListener('focus',()=>{
  if(document.getElementById('view-study')?.classList.contains('active')) maybeRebuildQueue();
});
function displayScript(c){
  const s=state.settings.script;
  if(s==='simplified') return {main:c.simplified, alt:''};
  if(s==='traditional') return {main:c.traditional, alt:''};
  return {main:c.simplified, alt:c.traditional!==c.simplified?c.traditional:''};
}
function fieldLabel(f){ return {chinese:'Chinese',pinyin:'Pinyin',english:'English'}[f]||f; }
function renderField(c,field){
  if(field==='chinese'){ const d=displayScript(c); return `<div class="script">${escHtml(d.main)}</div>${d.alt?`<div class="alt">${state.settings.script==='traditional'?'Simplified: ':'Traditional: '}${escHtml(d.alt)}</div>`:''}`; }
  if(field==='pinyin') return `<div class="pinyin">${escHtml(c.pinyin||'—')}</div>`;
  return `<div class="meaning">${escHtml(c.meaning)}</div>`;
}
function renderExtra(c,field){
  if(!field||field==='none') return '';
  if(field==='chinese'){ const d=displayScript(c); return `<div class="alt">${fieldLabel(field)}: ${escHtml(d.main)}</div>`; }
  if(field==='pinyin') return c.pinyin?`<div class="alt">Pinyin: ${escHtml(c.pinyin)}</div>`:'' ;
  return `<div class="alt">English: ${escHtml(c.meaning)}</div>`;
}
function renderSide(c,primary,extra){
  return renderField(c,primary)+(extra&&extra!==primary?renderExtra(c,extra):'');
}
function renderThreeSide(c){
  // Progressive reveal: each flip adds the next side's field, keeping the
  // earlier fields visible, in the assigned Side 1 → 2 → 3 order.
  return sideOrder().slice(0,stage+1).map(f=>renderField(c,f)).join('');
}
function renderStudy(){
  renderStudyDeckSummary();
  const area=document.getElementById('studyArea');
  const fill=document.getElementById('progressFill');
  if(!queue.length || qIndex>=queue.length){
    const extra=extraCardCount();
    const continueNote=extra>0?`<button class="flipbtn" data-action="continue">Continue with more cards</button><p class="muted small">Next batch: up to ${state.settings.newPerDay} new cards${extra>state.settings.newPerDay?` (${extra} still available)`:''}. Grades count normally, past the daily lesson.</p>`:'';
    area.innerHTML=`<div class="flash"><div class="big">Done for now</div><p class="muted">${state.session.total?`Reviewed ${state.session.done} of ${state.session.total}.`:'No cards due.'}</p><button class="flipbtn" data-action="rebuild">Restart session</button>${continueNote}</div>`;
    fill.style.width='100%'; return;
  }
  currentCard=queue[qIndex]; const c=currentCard;
  if(stage>maxStage()) stage=maxStage();
  const final=isFinalStage();
  fill.style.width=Math.round((qIndex/queue.length)*100)+'%';
  const body = state.settings.threeSided ? renderThreeSide(c)
    : (stage===1 ? renderSide(c,state.settings.backField,state.settings.backExtra)
                  : renderSide(c,state.settings.frontField,state.settings.frontExtra));
  const finalExtras = final ? `
    ${c.exampleZh?`<div class="example"><div class="zh">${escHtml(c.exampleZh)}</div><div class="en">${escHtml(c.exampleEn||'')}</div></div>`:''}
    ${c.notes?`<p class="muted">${escHtml(c.notes)}</p>`:''}
    <div class="flex" style="justify-content:center;margin-top:12px">
      <button class="secondary" data-speak="${escHtml(c.id)}">Pronounce</button>
      <button class="secondary" data-action="edit" data-id="${escHtml(c.id)}">Edit</button>
    </div>` : '';
  area.innerHTML=`
    <div class="flash" id="flashCard">
      <div class="meta">${escHtml(deckName(c.deckId))}, ${qIndex+1} of ${queue.length}</div>
      ${body}
      ${finalExtras}
      ${!final?`<button class="flipbtn" data-action="advance">${state.settings.threeSided?'Reveal next side':'Flip card'}</button>`:''}
      ${final?`<div class="grades">
        <button class="grade a" data-action="rate" data-grade="again">Again<small>this session</small></button>
        <button class="grade h" data-action="rate" data-grade="hard">Hard<small>${nextInterval(c,'hard')}d</small></button>
        <button class="grade g" data-action="rate" data-grade="good">Good<small>${nextInterval(c,'good')}d</small></button>
        <button class="grade e" data-action="rate" data-grade="easy">Easy<small>${nextInterval(c,'easy')}d</small></button>
      </div>`:''}
    </div>`;
  // Clicking anywhere on the card toggles the stage (advance, or go back one
  // stage if already revealed) — but never when the click came from a button
  // (grade buttons contain a <small> label, so tagName alone is not enough).
  document.getElementById('flashCard').addEventListener('click',e=>{ if(!e.target.closest('button')){ if(stage>0){ stage--; renderStudy(); } else advanceStage(); } });
}
function flipCard(){ advanceStage(); }
function rate(g){ if(!currentCard) return;
  if(practice){
    // Practice pass (Restart session): advance only. Do not re-schedule,
    // re-log, or record a session — the cards were already graded once.
    qIndex++; stage=0; if(document.activeElement) document.activeElement.blur();
    state.session.done++; if(g!=='again') state.session.correct++;
    if(g==='again'){ queue.push(currentCard); state.session.total++; }
    renderStudy(); return;
  }
  gradeCard(currentCard,g); qIndex++; stage=0; if(document.activeElement) document.activeElement.blur();
  if(g==='again'){ queue.push(currentCard); state.session.total++; }
  // Record the completed session exactly once (when the last card is graded).
  if(queue.length && qIndex>=queue.length && state.session.total>0){
    state.sessions.push({date:dayKey(new Date()),done:state.session.done,total:state.session.total,correct:state.session.correct});
    if(state.sessions.length>100) state.sessions=state.sessions.slice(-100);
    save();
  }
  renderStudy(); }
function speak(text){ try{ const u=new SpeechSynthesisUtterance(text); u.lang='zh-CN'; u.rate=0.9; speechSynthesis.speak(u);}catch(e){ console.error('speak failed:', e); } }
function editCard(id){
  const c=state.cards.find(x=>x.id===id); if(!c) return;
  showView('add');
  fillDeckSelects();
  document.getElementById('editingId').value=id;
  document.getElementById('fDeck').value=c.deckId;
  document.getElementById('fSimp').value=c.simplified; document.getElementById('fTrad').value=c.traditional;
  document.getElementById('fPinyin').value=c.pinyin||''; document.getElementById('fMeaning').value=c.meaning;
  document.getElementById('fHsk').value=c.hsk||''; document.getElementById('fTags').value=c.tags.join(', ');
  document.getElementById('fExZh').value=c.exampleZh||''; document.getElementById('fExEn').value=c.exampleEn||''; document.getElementById('fNotes').value=c.notes||'';
  document.getElementById('formTitle').textContent='Edit card'; document.getElementById('saveBtn').textContent='Save changes';
  document.getElementById('formMsg').textContent='Editing does not change progress or schedule.';
  window.scrollTo(0,0);
}
document.getElementById('rebuildQueue').addEventListener('click',()=>{ restartSession(); if(document.activeElement) document.activeElement.blur(); });
// Segmented controls: exactly one Main per side; the Also-show option equal to
// Main is disabled, so a side can never show the same field twice. Front and
// back mains are independent — changing one never moves the other. Changes
// re-render the CURRENT card immediately, not the next one.
function syncSideControls(){
  const s=state.settings;
  document.querySelectorAll('.seg').forEach(seg=>{
    const side=seg.dataset.side, role=seg.dataset.role;
    const value = side==='mode' ? (s.threeSided?'three':'two')
      : side==='script' ? s.script
      : side.startsWith('side') ? s[side]
      : (role==='main' ? s[side+'Field'] : s[side+'Extra']);
    seg.querySelectorAll('button').forEach(b=>{
      b.classList.toggle('active', b.dataset.value===value);
      b.setAttribute('aria-pressed', b.dataset.value===value ? 'true' : 'false');
      if(role==='extra') b.disabled = b.dataset.value!=='none' && b.dataset.value===s[side+'Field'];
    });
  });
  // Show Front/Back in 2-sided mode, Side 1–3 in 3-sided mode.
  [['section-front',!s.threeSided],['section-back',!s.threeSided],
   ['section-side1',s.threeSided],['section-side2',s.threeSided],['section-side3',s.threeSided]]
    .forEach(([id,show])=>{ const el=document.getElementById(id); if(el) el.hidden=!show; });
  // Settings panel, closed by default (setupOpen, not the legacy setupCollapsed).
  const panel=document.getElementById('studyPanel');
  if(panel) panel.classList.toggle('open', !!s.setupOpen);
  const toggle=document.getElementById('setupToggle');
  if(toggle){ toggle.textContent='Settings'; toggle.setAttribute('aria-expanded', String(!!s.setupOpen)); }
  const layout=document.getElementById('cardLayout');
  if(layout && document.activeElement!==layout) layout.value=currentLayoutValue();
  const np=document.getElementById('newPerDay');
  if(np && document.activeElement!==np) np.value=s.newPerDay;
}
document.querySelectorAll('.seg').forEach(seg=>seg.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b||b.disabled) return;
  const side=seg.dataset.side, role=seg.dataset.role;
  if(side==='mode'){ state.settings.threeSided = b.dataset.value==='three'; stage=0; }
  else if(side==='script'){ state.settings.script=b.dataset.value; }
  else if(side.startsWith('side')){
    // Picking a field already used by another side swaps the two sides, so
    // the three sides always stay a permutation of Chinese/Pinyin/English.
    const other=['side1','side2','side3'].find(o=>o!==side && state.settings[o]===b.dataset.value);
    if(other) state.settings[other]=state.settings[side];
    state.settings[side]=b.dataset.value; stage=0;
  }
  else if(role==='main'){
    state.settings[side+'Field']=b.dataset.value;
    if(state.settings[side+'Extra']===b.dataset.value) state.settings[side+'Extra']='none';
  }
  else state.settings[side+'Extra']=b.dataset.value;
  if(document.activeElement) document.activeElement.blur();
  save(); syncSideControls(); renderStudyDeckSummary(); renderStudy();
}));
document.getElementById('setupToggle')?.addEventListener('click',()=>{
  state.settings.setupOpen=!state.settings.setupOpen;
  if(document.activeElement) document.activeElement.blur();
  save(); syncSideControls();
});
function currentLayoutValue(){
  const s=state.settings;
  for(const [key,p] of Object.entries(PRESETS)){
    const match = p.threeSided
      ? (s.threeSided && p.side1===s.side1 && p.side2===s.side2 && p.side3===s.side3)
      : (!s.threeSided && p.frontField===s.frontField && p.frontExtra===s.frontExtra && p.backField===s.backField && p.backExtra===s.backExtra);
    if(match) return key;
  }
  return 'custom';
}
const PRESETS={
  'chinese-english':{threeSided:false,frontField:'chinese',frontExtra:'none',backField:'english',backExtra:'pinyin'},
  'pinyin-chinese':{threeSided:false,frontField:'pinyin',frontExtra:'none',backField:'chinese',backExtra:'english'},
  'english-chinese':{threeSided:false,frontField:'english',frontExtra:'none',backField:'chinese',backExtra:'pinyin'},
  'chinese-pinyin-english':{threeSided:false,frontField:'chinese',frontExtra:'pinyin',backField:'english',backExtra:'none'},
  'three-chinese-pinyin-english':{threeSided:true,side1:'chinese',side2:'pinyin',side3:'english'},
  'three-pinyin-chinese-english':{threeSided:true,side1:'pinyin',side2:'chinese',side3:'english'},
  'three-english-chinese-pinyin':{threeSided:true,side1:'english',side2:'chinese',side3:'pinyin'},
};
document.getElementById('cardLayout')?.addEventListener('change',e=>{
  if(e.target.value==='custom' || !PRESETS[e.target.value]) return;
  Object.assign(state.settings, PRESETS[e.target.value]);
  stage=0;
  if(document.activeElement) document.activeElement.blur();
  save(); syncSideControls(); renderStudyDeckSummary(); renderStudy();
});
document.getElementById('newPerDay').addEventListener('change',e=>{ const v=parseInt(e.target.value); state.settings.newPerDay=isNaN(v)?20:Math.min(100,Math.max(1,v)); e.target.value=state.settings.newPerDay; if(document.activeElement) document.activeElement.blur(); save(); buildQueue(); });
// Pronunciation via delegation (card id only — no user text embedded in handlers).
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-speak]'); if(!btn) return;
  const card=state.cards.find(x=>x.id===btn.dataset.speak); if(card) speak(displayScript(card).main);
});
// All dynamic buttons use data-action + delegation — no user/imported ids are
// ever interpolated into inline handlers.
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-action]'); if(!btn) return;
  const a=btn.dataset.action;
  if(a==='rebuild') restartSession();
  else if(a==='continue') continueSession();
  else if(a==='choose-decks') showView('decks');
  else if(a==='advance') advanceStage();
  else if(a==='rate') rate(btn.dataset.grade);
  else if(a==='edit') editCard(btn.dataset.id);
  else if(a==='delete-card') deleteCard(btn.dataset.id);
  else if(a==='study-deck') studyDeck(btn.dataset.id);
  else if(a==='archive-deck') archiveDeck(btn.dataset.id);
  else if(a==='rename-deck') renameDeck(btn.dataset.id);
  else if(a==='delete-deck') deleteDeck(btn.dataset.id);
  else if(a==='rename-save') saveRename(btn.dataset.id);
  else if(a==='rename-cancel'){ renameDeckId=null; renderDecks(); }
});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(!document.getElementById('view-study').classList.contains('active')) return;
  if(['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement.tagName)) return;
  if(e.code==='Space'||e.key==='Enter'){ e.preventDefault(); if(!isFinalStage()) advanceStage(); }
  if(isFinalStage() && ['1','2','3','4'].includes(e.key)) rate(['again','hard','good','easy'][parseInt(e.key)-1]);
});

