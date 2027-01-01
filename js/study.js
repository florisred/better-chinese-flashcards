// Study: queue, card rendering, side controls, presets, delegation/keyboard.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
let queue=[], qIndex=0, stage=0, currentCard=null, queueDate=null, practice=false, lastGradeUndo=null;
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
  practice=false; lastGradeUndo=null;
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
  practice=true; lastGradeUndo=null;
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
    area.innerHTML=`<div class="flash"><div class="big">Done for now</div><p class="muted">${state.session.total?`Reviewed ${state.session.done} of ${state.session.total}.`:'No cards due.'}</p>${lastGradeUndo?'<button class="flipbtn" data-action="go-back">← Go back</button>':''}<button class="flipbtn" data-action="rebuild">Restart session</button>${continueNote}</div>`;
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
    </div>
    <p class="muted small" id="speakStatus" aria-live="polite" style="text-align:center;margin:8px 0 0"></p>` : '';
  area.innerHTML=`
    <div class="flash" id="flashCard">
      <div class="meta">${escHtml(deckName(c.deckId))}, ${qIndex+1} of ${queue.length}</div>
      ${body}
      ${finalExtras}
      ${lastGradeUndo?`<div class="flex" style="justify-content:center;margin-top:12px"><button class="secondary" data-action="go-back">← Go back</button></div>`:''}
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
// Snapshot everything a grade can change, taken before grading, so Go back
// can restore the card, the session counts, today's log entry and any
// completed-session record exactly. Pure apart from the state/todayStr
// globals, so tests can exercise it directly.
function captureGradeUndo(card, practice, qIndex, queueLength){
  const entry=state.log.find(x=>x.date===todayStr());
  return { cardId:card.id, practice:!!practice, state:{...card.state}, qIndex, queueLength,
    session:{...state.session}, sessionsLength:(state.sessions||[]).length,
    logEntry: entry ? {...entry} : null };
}
function applyGradeUndo(snapshot){
  if(!snapshot) return null;
  const card=state.cards.find(x=>x.id===snapshot.cardId);
  if(!card) return null;
  card.state={...snapshot.state};
  state.session={...snapshot.session};
  state.sessions=(state.sessions||[]).slice(0, snapshot.sessionsLength);
  const todayEntry=state.log.find(x=>x.date===todayStr());
  if(snapshot.logEntry){
    if(todayEntry) Object.assign(todayEntry, snapshot.logEntry);
    else state.log.push({...snapshot.logEntry});
  } else if(todayEntry){
    // The grade created today's entry; undo removes it again.
    state.log=state.log.filter(x=>x.date!==todayStr());
  }
  return { qIndex:snapshot.qIndex, queueLength:snapshot.queueLength };
}
// Go back: undo only the most recent grade. The card returns on its final
// side so it can be graded again; grading again replaces the snapshot.
function undoLastGrade(){
  if(!lastGradeUndo) return;
  const snapshot=lastGradeUndo; lastGradeUndo=null;
  const restored=applyGradeUndo(snapshot);
  if(!restored) return;
  queue=queue.slice(0, restored.queueLength);
  qIndex=restored.qIndex; stage=maxStage();
  currentCard=queue[qIndex]||null;
  if(document.activeElement) document.activeElement.blur();
  save(); renderStudy();
}
function rate(g){ if(!currentCard) return;
  lastGradeUndo=captureGradeUndo(currentCard, practice, qIndex, queue.length);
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
// Pronunciation: the OS speech voice, but picked well instead of the
// first zh voice the browser happens to return. Pure helpers are tested
// in tests/run.js; speakCard() is the DOM side.
function isChineseVoice(v){ return !!v && typeof v.lang==='string' && /^zh(?:-|_)/i.test(v.lang); }
// Rank Mandarin voices: zh-CN over zh-TW/HK, local (installed) over
// cloud-only, named/enhanced voices over generic defaults.
function scoreChineseVoice(v){
  if(!isChineseVoice(v)) return 0;
  let score=5;
  const lang=(v.lang||'').toLowerCase();
  if(lang.startsWith('zh-cn')) score+=5;
  else if(lang.startsWith('zh-tw')) score+=4;
  else if(lang.startsWith('zh-hk')) score+=3;
  if(v.localService) score+=3;
  const name=String(v.name||'');
  if(/Microsoft/i.test(name)) score+=6;
  else if(/Google/i.test(name)) score+=4;
  if(/Ting|Mei|Sin-ji|Linda|Yun|Hui|Fan/i.test(name)) score+=3;
  if(/enhanced|premium|neural|high quality/i.test(name)) score+=3;
  if(v.default) score-=1;
  return score;
}
function pickChineseVoice(voices, preferredName){
  if(!Array.isArray(voices) || !voices.length) return null;
  if(typeof preferredName==='string' && preferredName){
    const exact=voices.find(v=>v.name===preferredName) || voices.find(v=>String(v.name||'').toLowerCase()===preferredName.toLowerCase());
    if(exact && isChineseVoice(exact)) return exact;
  }
  const candidates=voices.filter(isChineseVoice);
  if(!candidates.length) return null;
  return candidates.sort((a,b)=> scoreChineseVoice(b)-scoreChineseVoice(a)
    || (b.localService?1:0)-(a.localService?1:0)
    || String(a.lang||'').localeCompare(String(b.lang||'')))[0];
}
function utteranceLangForVoice(voice, script){
  if(voice && isChineseVoice(voice)) return voice.lang;
  return script==='traditional' ? 'zh-TW' : 'zh-CN';
}
function clampVoiceRate(v){ const n=+v; return Number.isFinite(n) ? Math.min(1.5, Math.max(0.5, n)) : 0.95; }
// What Pronounce reads: the displayed script's main text, then the
// example sentence when enabled and present.
function pronounceTexts(card, script, includeExample){
  const main=script==='traditional' ? (card.traditional||card.simplified||'') : (card.simplified||card.traditional||'');
  const texts=main.trim() ? [main.trim()] : [];
  if(includeExample && typeof card.exampleZh==='string' && card.exampleZh.trim()) texts.push(card.exampleZh.trim());
  return texts;
}
let cachedVoices=[], speaking=false, speakingBtn=null, speakToken=0;
function setSpeakStatus(text, warn){
  const el=document.getElementById('speakStatus') || document.getElementById('voiceStatus');
  if(el) el.textContent=text||'';
}
function refreshVoiceOptions(){
  const select=document.getElementById('voiceSelect');
  if(!select) return;
  if(typeof speechSynthesis==='undefined' || !speechSynthesis){
    select.innerHTML='<option value="">No speech available</option>'; select.disabled=true; return;
  }
  try{ cachedVoices=speechSynthesis.getVoices()||[]; }catch(e){ cachedVoices=[]; }
  const zh=cachedVoices.filter(isChineseVoice).sort((a,b)=>scoreChineseVoice(b)-scoreChineseVoice(a));
  select.innerHTML='<option value="">Automatic (best available)</option>' + zh.map(v=>`<option value="${escHtml(v.name)}">${escHtml(v.name)} (${escHtml(v.lang)})${v.localService?' · local':''}</option>`).join('');
  if(state.settings.voiceName && !zh.some(v=>v.name===state.settings.voiceName)){
    state.settings.voiceName=''; save();
  }
  if(document.activeElement!==select) select.value=state.settings.voiceName||'';
}
function speakCard(card, btn){
  if(!card) return;
  if(typeof speechSynthesis==='undefined' || !speechSynthesis){
    setSpeakStatus('Pronunciation is not available in this browser.'); return;
  }
  const texts=pronounceTexts(card, state.settings.script, state.settings.voiceIncludeExample!==false);
  if(!texts.length){ setSpeakStatus('Nothing to pronounce for this card.'); return; }
  const token=++speakToken;
  try{ speechSynthesis.cancel(); }catch(e){ console.error('speech cancel failed:', e); }
  let voice=null;
  try{ if(!cachedVoices.length) cachedVoices=speechSynthesis.getVoices()||[]; voice=pickChineseVoice(cachedVoices, state.settings.voiceName); }catch(e){ console.error('voice lookup failed:', e); }
  const rate=clampVoiceRate(state.settings.voiceRate);
  const lang=utteranceLangForVoice(voice, state.settings.script);
  if(!voice) setSpeakStatus('No Mandarin voice found — using the system default voice. Install a Mandarin voice for better pronunciation.');
  else setSpeakStatus('Speaking: ' + texts.join(' · '));
  speaking=true; speakingBtn=btn||null;
  if(btn){ btn.disabled=true; btn.textContent='Speaking…'; }
  let remaining=texts.length;
  const done=()=>{ if(--remaining!==0 || token!==speakToken) return;
    speaking=false; if(speakingBtn===btn && btn){ btn.disabled=false; btn.textContent='Pronounce'; } speakingBtn=null;
    if(!voice) return; // keep the no-Mandarin-voice warning visible
    setSpeakStatus('');
  };
  try{
    texts.forEach(text=>{
      const u=new SpeechSynthesisUtterance(text);
      u.lang=lang; u.rate=rate; u.pitch=1; u.volume=1;
      if(voice) u.voice=voice;
      u.onend=done; u.onerror=done;
      speechSynthesis.speak(u);
    });
  }catch(e){ console.error('speak failed:', e); if(btn){ btn.disabled=false; btn.textContent='Pronounce'; } speaking=false; speakingBtn=null; setSpeakStatus('Pronunciation failed — try again.'); }
}
if(typeof speechSynthesis!=='undefined' && speechSynthesis){
  speechSynthesis.onvoiceschanged=refreshVoiceOptions;
  refreshVoiceOptions();
}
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
    if(!seg.dataset.side) return; // pronunciation speed seg has its own sync below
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
  // Pronunciation controls (voice list itself is refreshed by refreshVoiceOptions).
  const vs=document.getElementById('voiceSelect');
  if(vs && document.activeElement!==vs) vs.value=s.voiceName||'';
  const rateSeg=document.getElementById('voiceRateSeg');
  if(rateSeg) rateSeg.querySelectorAll('button').forEach(b=>{
    const active=Math.abs(parseFloat(b.dataset.value)-s.voiceRate)<1e-9;
    b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active));
  });
  const inc=document.getElementById('voiceIncludeExample');
  if(inc && document.activeElement!==inc) inc.checked=s.voiceIncludeExample!==false;
}
document.querySelectorAll('.seg').forEach(seg=>seg.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b||b.disabled) return;
  const side=seg.dataset.side, role=seg.dataset.role;
  if(!side) return; // pronunciation speed seg is wired separately below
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
  const card=state.cards.find(x=>x.id===btn.dataset.speak); if(card) speakCard(card, btn);
});
document.getElementById('voiceSelect')?.addEventListener('change',e=>{
  state.settings.voiceName=e.target.value; if(document.activeElement) document.activeElement.blur(); save(); syncSideControls();
});
document.getElementById('voiceRateSeg')?.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  state.settings.voiceRate=clampVoiceRate(b.dataset.value); if(document.activeElement) document.activeElement.blur(); save(); syncSideControls();
});
document.getElementById('voiceIncludeExample')?.addEventListener('change',e=>{
  state.settings.voiceIncludeExample=e.target.checked; if(document.activeElement) document.activeElement.blur(); save(); syncSideControls();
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
  else if(a==='go-back') undoLastGrade();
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
  if(e.key==='Backspace' || e.key.toLowerCase()==='u'){ if(lastGradeUndo){ e.preventDefault(); undoLastGrade(); } return; }
  if(e.code==='Space'||e.key==='Enter'){ e.preventDefault(); if(!isFinalStage()) advanceStage(); }
  if(isFinalStage() && ['1','2','3','4'].includes(e.key)) rate(['again','hard','good','easy'][parseInt(e.key)-1]);
  if(isFinalStage() && e.key.toLowerCase()==='p' && currentCard){
    const btn=document.querySelector('#studyArea [data-speak]'); speakCard(currentCard, btn||null);
  }
});

