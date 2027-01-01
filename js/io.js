// Import/Export: JSON, CSV, backup restore.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Import / Export ----------
function download(name,content,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([content],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),500); }
// Export: deck selection, combined vs per-deck files, column / progress options.
let exportDeckSel=null; // null = all decks selected
function radioVal(name){ const el=document.querySelector(`input[name="${name}"]:checked`); return el?el.value:null; }
function renderExportDeckPicker(){
  const el=document.getElementById('exportDeckList'); if(!el) return;
  const sel=exportDeckSel ?? state.decks.map(d=>d.id);
  el.innerHTML=state.decks.length ? state.decks.map(d=>{
    const n=state.cards.filter(c=>c.deckId===d.id).length;
    return `<label><input type="checkbox" data-export-deck="${escHtml(d.id)}" style="width:auto" ${sel.includes(d.id)?'checked':''}> ${escHtml(d.name)}${d.archived?' <span class="muted">(archived)</span>':''} <span class="muted small">${n} card(s)</span></label>`;
  }).join('') : '<span class="muted small">No decks yet.</span>';
  el.querySelectorAll('[data-export-deck]').forEach(cb=>cb.addEventListener('change',()=>{
    exportDeckSel=[...el.querySelectorAll('[data-export-deck]:checked')].map(x=>x.dataset.exportDeck);
  }));
}
function selectedExportDecks(){ return state.decks.filter(d=>exportDeckSel===null || exportDeckSel.includes(d.id)); }
function slugifyDeck(d){ const s=(d.name||d.id).trim().replace(/[^\w\u4e00-\u9fff\u3040-\u30ff-]/g,'-').replace(/^-+|-+$/g,''); return s||d.id; }
function exportColumns(){
  const order=['simplified','traditional','pinyin','meaning','deck','hsk','tags','example_zh','example_en','notes'];
  const on=new Set([...document.querySelectorAll('[data-export-col]:checked')].map(x=>x.dataset.exportCol));
  return order.filter(k=>['simplified','meaning','deck'].includes(k)||on.has(k));
}
function cardRowValues(c,cols){
  const vals={simplified:c.simplified,traditional:c.traditional,pinyin:c.pinyin||'',meaning:c.meaning,deck:deckName(c.deckId),hsk:c.hsk||'',tags:c.tags.join(', '),example_zh:c.exampleZh||'',example_en:c.exampleEn||'',notes:c.notes||''};
  return cols.map(k=>vals[k]);
}
function toCSV(cards,cols){ const esc=v=>`"${String(v||'').replaceAll('"','""')}"`;
  return '\uFEFF' + [cols.join(',')].concat(cards.map(c=>cardRowValues(c,cols).map(esc).join(','))).join('\n'); }
function exportJSONPayload(decks,cards){
  const progress=document.getElementById('exportProgress')?.checked ?? true;
  const meta=document.getElementById('exportDeckMeta')?.checked ?? true;
  return {
    decks: meta ? decks.map(d=>({id:d.id,name:d.name,desc:d.desc||'',archived:!!d.archived,dueDate:parseDeckDueDate(d.dueDate)})) : [],
    cards: cards.map(c=>{ const card=progress ? {...c} : (()=>{ const {state, ...rest}=c; return rest; })(); card.deck=deckName(c.deckId); return card; }),
  };
}
function doExport(kind){
  const msg=document.getElementById('exportMsg');
  const decks=selectedExportDecks();
  if(!decks.length){ msg.textContent='Select at least one deck to export.'; return; }
  const all=decks.length===state.decks.length;
  const mode=radioVal('exportMode')||'combined';
  const cols=exportColumns();
  const cardsFor=d=>state.cards.filter(c=>c.deckId===d.id);
  const nameFor=(d)=>`${slugifyDeck(d)}.${kind==='xlsx'?'xlsx':kind}`;
  const combinedName=`${all?'chinese-flashcards':'chinese-flashcards-selected'}.${kind==='xlsx'?'xlsx':kind}`;
  const write=(deck,cards)=>{
    if(kind==='json') download(nameFor(deck)||combinedName, JSON.stringify(exportJSONPayload(deck?[deck]:decks, cards),null,2),'application/json');
    else if(kind==='csv') download(nameFor(deck)||combinedName, toCSV(cards,cols),'text/csv');
    else downloadBlob(nameFor(deck)||combinedName, buildXLSX(toXLSXRows(cards,cols)));
  };
  if(mode==='separate'){
    decks.forEach(d=>write(d,cardsFor(d)));
    msg.textContent=`Downloaded ${decks.length} file(s). One per deck.`;
  } else {
    const allCards=decks.flatMap(cardsFor);
    if(kind==='json') download(combinedName, JSON.stringify(exportJSONPayload(decks,allCards),null,2),'application/json');
    else if(kind==='csv') download(combinedName, toCSV(allCards,cols),'text/csv');
    else downloadBlob(combinedName, buildXLSX(toXLSXRows(allCards,cols)));
    msg.textContent=`Exported ${allCards.length} card(s) from ${decks.length} deck(s) as one file.`;
  }
}
document.getElementById('exportBackup').addEventListener('click',()=>{
  download('chinese-flashcards-full-backup.json', JSON.stringify({format:'backup',version:1,decks:state.decks,cards:state.cards,settings:state.settings,log:state.log,sessions:state.sessions,session:state.session},null,2),'application/json');
  document.getElementById('exportMsg').textContent='Full backup downloaded (decks, cards, settings, review log, sessions).';
});
document.getElementById('exportJson').addEventListener('click',()=>doExport('json'));
document.getElementById('exportCsv').addEventListener('click',()=>doExport('csv'));
document.getElementById('exportSelectAll').addEventListener('click',()=>{ exportDeckSel=null; renderExportDeckPicker(); });
document.getElementById('exportSelectNone').addEventListener('click',()=>{ exportDeckSel=[]; renderExportDeckPicker(); });
document.getElementById('sampleCsv').addEventListener('click',()=>download('sample.csv','\uFEFFsimplified,traditional,pinyin,meaning,deck,hsk,tags,example_zh,example_en,notes\n你好,你好,nǐ hǎo,hello,HSK 1,1,greeting,你好吗？,How are you?,\n谢谢,謝謝,xièxie,thank you,Common phrases,1,greeting,谢谢你！,Thank you!,','text/csv'));
// Import: preview decks in the file, then import only the selected ones.
let pendingImport=null; // {format, list, decksMeta}
function renderImportDestSelect(){
  const el=document.getElementById('importDestDeck'); if(!el) return;
  const prev=el.value;
  const act=activeDecks();
  el.innerHTML=act.map(d=>`<option value="${d.id}">${escHtml(d.name)}</option>`).join('') || '<option value="">(no active decks)</option>';
  el.value=act.some(d=>d.id===prev)?prev:(act[0]?.id||'');
}
function getImportOptions(){
  return {
    dest: radioVal('importDest')||'file',
    destDeckId: document.getElementById('importDestDeck')?.value || '',
    newDeckName: document.getElementById('importNewDeckName')?.value?.trim() || '',
    createDecks: document.getElementById('importCreateDecks')?.checked ?? true,
    onDuplicate: radioVal('importDup')||'skip',
    preserveState: document.getElementById('importPreserveState')?.checked ?? true,
  };
}
function importGroupKey(raw,decksMeta){
  if(raw.deck && String(raw.deck).trim()) return String(raw.deck).trim();
  if(raw.deckId){
    const d=(decksMeta||[]).find(x=>x.id===raw.deckId) || state.decks.find(x=>x.id===raw.deckId);
    return d ? d.name : raw.deckId;
  }
  return '(no deck)';
}
function renderImportPreview(format,list,decksMeta,msgEl){
  const el=document.getElementById(format+'Preview');
  const groups=new Map();
  list.forEach(raw=>{ const k=importGroupKey(raw,decksMeta); groups.set(k,(groups.get(k)||0)+1); });
  el.innerHTML = groups.size ?
    `<h3>Decks in this file. Import selected (${list.length} card(s))</h3>
     <div class="deck-pick">${[...groups.entries()].map(([k,n])=>`<label><input type="checkbox" data-import-group="${escHtml(k)}" style="width:auto" checked> ${escHtml(k)} <span class="muted small">${n} card(s)</span></label>`).join('')}</div>
     <div class="flex"><button class="secondary" data-preview-all>Select all</button><button class="secondary" data-preview-none>Select none</button></div>`
    : '<h3>No cards found in this file.</h3>';
  el.querySelector('[data-preview-all]')?.addEventListener('click',()=>el.querySelectorAll('[data-import-group]').forEach(cb=>cb.checked=true));
  el.querySelector('[data-preview-none]')?.addEventListener('click',()=>el.querySelectorAll('[data-import-group]').forEach(cb=>cb.checked=false));
  msgEl.textContent=`Preview: ${list.length} card(s) in ${groups.size} deck(s). Tick the decks to import, then “Import selected decks”.`;
}
function isSafeId(v){ return typeof v==='string' && /^[A-Za-z0-9_-]+$/.test(v); }
function validImportedState(s){ return s && typeof s==='object' && Number.isFinite(s.reps) && Number.isFinite(s.ease) && Number.isFinite(s.interval) && Number.isFinite(s.due) && Number.isFinite(s.lapses); }
function importFormatMatches(requested, pending){
  if(requested==='json') return pending==='json' || pending==='backup';
  return requested===pending;
}
function validateBackup(data){
  if(!data || typeof data!=='object' || Array.isArray(data)) return null;
  if(data.format!=='backup') return null;
  if(!Array.isArray(data.decks) || !Array.isArray(data.cards)) return null;
  if(!data.settings || typeof data.settings!=='object' || Array.isArray(data.settings)) return null;
  if(!Array.isArray(data.log) || !Array.isArray(data.sessions)) return null;
  const decks=[]; const seenDeckIds=new Set();
  for(const d of data.decks){
    if(!d || typeof d!=='object' || !isSafeId(d.id) || seenDeckIds.has(d.id) || typeof d.name!=='string' || !d.name.trim()) return null;
    seenDeckIds.add(d.id); decks.push({...d});
  }
  const deckIds=new Set(decks.map(d=>d.id));
  const cards=[]; const seenCardIds=new Set(); let skipped=0;
  for(const c of data.cards){
    if(!c || typeof c!=='object' || !isSafeId(c.id) || seenCardIds.has(c.id) || !validImportedState(c.state)
      || typeof c.simplified!=='string' || !c.simplified.trim() || typeof c.meaning!=='string' || !c.meaning.trim()
      || !deckIds.has(c.deckId)){ skipped++; continue; }
    seenCardIds.add(c.id);
    cards.push({...c, hsk:parseInt(c.hsk)||null, tags:Array.isArray(c.tags)?c.tags.slice():[]});
  }
  const isDate=v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v+'T00:00:00'));
  const isNum=v=>typeof v==='number' && Number.isFinite(v);
  const log=data.log.filter(e=>e && typeof e==='object' && isDate(e.date) && isNum(e.reviews) && isNum(e.correct)
    && ['again','hard','good','easy','introduced'].every(k=>!(k in e) || isNum(e[k]))).map(e=>({...e}));
  const sessions=data.sessions.filter(e=>e && typeof e==='object' && isDate(e.date) && isNum(e.done) && isNum(e.total) && isNum(e.correct)).map(e=>({...e}));
  const session=data.session && typeof data.session==='object' && isNum(data.session.done) && isNum(data.session.total) && isNum(data.session.correct)
    ? {done:data.session.done,total:data.session.total,correct:data.session.correct} : {done:0,total:0,correct:0};
  return {decks, cards, settings:{...data.settings}, log, sessions, session, skipped};
}
let lastBackupSkipped=0;
function clearPendingImport(format){
  const relevant=format==='json' ? ['json','backup'] : [format];
  if(pendingImport && relevant.includes(pendingImport.format)) pendingImport=null;
  const previewEl=document.getElementById(format+'Preview');
  if(previewEl) previewEl.innerHTML='';
}
function trimTextValue(v){ return v===null||v===undefined ? '' : String(v).trim(); }
function normalizeImportedCard(raw){
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) return null;
  const text=v=>trimTextValue(v);
  const tags=Array.isArray(raw.tags) ? raw.tags.map(text).filter(Boolean)
    : typeof raw.tags==='string' ? raw.tags.split(',').map(text).filter(Boolean) : [];
  const hsk=(raw.hsk===null||raw.hsk===undefined||raw.hsk==='') ? null
    : (()=>{ const n=parseInt(String(raw.hsk),10); return Number.isFinite(n)&&n ? n : null; })();
  const exampleZh=text(raw.example_zh ?? raw.exampleZh);
  const exampleEn=text(raw.example_en ?? raw.exampleEn);
  return {
    ...raw,
    id:text(raw.id), deckId:text(raw.deckId),
    simplified:text(raw.simplified), traditional:text(raw.traditional), pinyin:text(raw.pinyin),
    meaning:text(raw.meaning), deck:text(raw.deck),
    hsk, tags,
    example_zh:exampleZh, exampleZh, example_en:exampleEn, exampleEn,
    notes:text(raw.notes),
    createdAt:typeof raw.createdAt==='number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
  };
}
function normalizeImportedCards(list){
  return (Array.isArray(list)?list:[]).map(normalizeImportedCard).filter(Boolean);
}
function textKey(v){ return trimTextValue(v).toLowerCase(); }
function pinyinKey(v){ return trimTextValue(v).toLowerCase().replace(/\s+/g,''); }
function isDuplicateCard(existing,imported){
  if(!existing || !imported) return false;
  if(imported.id && existing.id && String(imported.id).trim()===String(existing.id).trim()) return true;
  if(!textKey(existing.simplified) || textKey(existing.simplified)!==textKey(imported.simplified)) return false;
  const pinyinMatches=!!pinyinKey(existing.pinyin) && pinyinKey(existing.pinyin)===pinyinKey(imported.pinyin);
  const meaningMatches=!!textKey(existing.meaning) && textKey(existing.meaning)===textKey(imported.meaning);
  return pinyinMatches || meaningMatches;
}
function findDuplicateCardIndex(cards,deckId,imported){
  return (cards||[]).findIndex(c=>c.deckId===deckId && isDuplicateCard(c,imported));
}
function findDuplicateCard(cards,deckId,imported){
  const i=findDuplicateCardIndex(cards,deckId,imported);
  return i>=0 ? cards[i] : null;
}
function mergeImportedFields(existing,imported){
  const merged={...existing};
  const setText=(key,value)=>{ if(typeof value==='string' && value.trim()) merged[key]=value.trim(); };
  setText('simplified',imported.simplified);
  setText('traditional',imported.traditional);
  setText('pinyin',imported.pinyin);
  setText('meaning',imported.meaning);
  if(imported.hsk!==null && imported.hsk!==undefined && imported.hsk!==''){
    const n=parseInt(String(imported.hsk),10);
    if(Number.isFinite(n) && n) merged.hsk=n;
  }
  if(Array.isArray(imported.tags)){
    const t=imported.tags.map(v=>String(v??'').trim()).filter(Boolean);
    if(t.length) merged.tags=t;
  }
  setText('exampleZh',imported.example_zh || imported.exampleZh);
  setText('exampleEn',imported.example_en || imported.exampleEn);
  setText('notes',imported.notes);
  return merged;
}
function findDeckById(decks,id){ return (decks||[]).find(d=>d.id===id) || null; }
function findDeckByName(decks,name){
  const key=textKey(name); if(!key) return null;
  return (decks||[]).find(d=>!d.archived && textKey(d.name)===key)
    || (decks||[]).find(d=>textKey(d.name)===key) || null;
}
function resolveImportDeck(decks,raw,decksMeta){
  if(!raw || typeof raw!=='object') return {deck:null, name:''};
  if(raw.deckId){
    const byId=findDeckById(decks,raw.deckId);
    if(byId) return {deck:byId, name:String(byId.name||'').trim()};
  }
  const deckName=raw.deck ? String(raw.deck).trim() : '';
  if(deckName) return {deck:findDeckByName(decks,deckName), name:deckName};
  if(raw.deckId){
    const meta=(decksMeta||[]).find(d=>d && d.id===raw.deckId && String(d.name||'').trim());
    if(meta){ const name=String(meta.name).trim(); return {deck:findDeckByName(decks,name), name}; }
  }
  return {deck:null, name:''};
}
function importCards(list,msgEl,opts,decksMeta){
  opts=opts||getImportOptions();
  let added=0, updated=0, skippedDuplicate=0, skippedMissing=0, skippedNoDeck=0, archivedCount=0;
  const freshState=()=>({reps:0,ease:2.5,interval:0,due:Date.now(),lastReview:null,lapses:0});
  if(opts.dest==='file' && opts.createDecks && decksMeta){
    const refIds=new Set(list.map(r=>r?.deckId).filter(Boolean));
    const refNames=new Set(list.map(r=>String(r?.deck||'').trim().toLowerCase()).filter(Boolean));
    decksMeta.forEach(d=>{
      if(!d || typeof d!=='object' || !isSafeId(d.id) || !String(d.name||'').trim()) return;
      if(!(refIds.has(d.id) || refNames.has(String(d.name).trim().toLowerCase()))) return;
      if(state.decks.some(x=>x.id===d.id) || findDeckByName(state.decks, d.name)) return;
      state.decks.push({id:d.id, name:String(d.name).trim(), desc:d.desc||'', archived:!!d.archived, dueDate:parseDeckDueDate(d.dueDate)});
    });
  }
  let newDeckId=null, newDeckNameUsed='';
  const getOrCreateImportedDeck=()=>{
    const existing=findDeckByName(state.decks,'Imported');
    if(existing) return existing.id;
    const id=uid(); state.decks.push({id, name:'Imported', desc:'Imported', archived:false}); return id;
  };
  const isArchivedDeck=id=>{ const d=findDeckById(state.decks,id); return !!(d && d.archived); };
  list.forEach(raw=>{
    const card=normalizeImportedCard(raw);
    if(!card || !card.simplified || !card.meaning){ skippedMissing++; return; }
    let deckId=null;
    if(opts.dest==='new'){
      // Create the new deck lazily on the first valid card, so an all-skipped
      // import leaves no empty deck behind. A name matching a deck reuses it
      // (active decks preferred) instead of creating a duplicate-named one.
      if(!newDeckId){
        newDeckNameUsed=(opts.newDeckName||'Imported').trim()||'Imported';
        const match=findDeckByName(state.decks, newDeckNameUsed);
        if(match) newDeckId=match.id;
        else { newDeckId=uid(); state.decks.push({id:newDeckId, name:newDeckNameUsed, desc:'Imported', archived:false}); }
      }
      deckId=newDeckId;
    } else if(opts.dest==='existing'){
      deckId=opts.destDeckId && findDeckById(state.decks, opts.destDeckId) ? opts.destDeckId : null;
    } else {
      const resolved=resolveImportDeck(state.decks, card, decksMeta);
      if(resolved.deck) deckId=resolved.deck.id;
      else if(resolved.name && opts.createDecks){
        deckId=uid(); state.decks.push({id:deckId, name:resolved.name, desc:'Imported', archived:false});
      } else if(!resolved.name && opts.createDecks){
        deckId=getOrCreateImportedDeck();
      }
    }
    if(!deckId){ skippedNoDeck++; return; } // no silent fallback to the first active deck
    const existingIndex=findDuplicateCardIndex(state.cards, deckId, card);
    if(existingIndex>=0 && opts.onDuplicate==='skip'){ skippedDuplicate++; return; }
    if(existingIndex>=0 && opts.onDuplicate==='update'){
      const merged=mergeImportedFields(state.cards[existingIndex], card);
      if(opts.preserveState && validImportedState(card.state)) merged.state=card.state;
      state.cards[existingIndex]=merged;
      if(isArchivedDeck(deckId)) archivedCount++;
      updated++; return;
    }
    state.cards.push({id:(isSafeId(card.id) && !state.cards.some(c=>c.id===card.id))?card.id:uid(), deckId,
      simplified:card.simplified, traditional:card.traditional||card.simplified, pinyin:card.pinyin||'',
      meaning:card.meaning, hsk:card.hsk, tags:card.tags.slice(),
      exampleZh:card.example_zh||card.exampleZh||'', exampleEn:card.example_en||card.exampleEn||'', notes:card.notes||'',
      createdAt:card.createdAt, state:(opts.preserveState && validImportedState(card.state))?card.state:freshState()});
    if(isArchivedDeck(deckId)) archivedCount++;
    added++;
  });
  save(); fillDeckSelects(); renderExportDeckPicker(); renderImportDestSelect(); buildQueue(); renderBrowse();
  const skipped=skippedDuplicate+skippedMissing+skippedNoDeck;
  let msg=`Imported ${added} card(s), updated ${updated}, skipped ${skipped}.`;
  if(skipped) msg+=` Skipped: ${skippedDuplicate} duplicate(s), ${skippedMissing} missing characters or meaning, ${skippedNoDeck} no deck.`;
  if(newDeckNameUsed) msg+=` Into deck “${newDeckNameUsed}”.`;
  if(archivedCount) msg+=` ${archivedCount} card(s) went into an archived deck.`;
  msgEl.textContent=msg;
}
function importSelected(format){
  const msgEl=document.getElementById(format+'Msg');
  if(!pendingImport || !importFormatMatches(format,pendingImport.format)){ msgEl.textContent='Preview first, then import the selected decks.'; return; }
  if(pendingImport.format==='backup'){
    if(!confirm('Restore this full backup? Current decks, cards, settings and history will be replaced.')) return;
    if(!restoreBackup(pendingImport.backup)){ msgEl.textContent='This file is not a valid backup.'; return; }
    msgEl.textContent=lastBackupSkipped ? `Full backup restored. ${lastBackupSkipped} card(s) left out.` : 'Full backup restored.';
    clearPendingImport('json'); return;
  }
  const sel=[...document.getElementById(format+'Preview').querySelectorAll('[data-import-group]:checked')].map(x=>x.dataset.importGroup);
  if(!sel.length){ msgEl.textContent='Select at least one deck in the preview.'; return; }
  const list=pendingImport.list.filter(raw=>sel.includes(importGroupKey(raw,pendingImport.decksMeta)));
  importCards(list,msgEl,getImportOptions(),pendingImport.decksMeta);
  clearPendingImport(format);
}
document.getElementById('previewJson').addEventListener('click',()=>{
  clearPendingImport('json');
  try{ const data=JSON.parse(document.getElementById('jsonInput').value);
    if(data && data.format==='backup'){
      // Preview must use the same validation restoreBackup() will use, so a
      // preview never promises a restore that will then be rejected.
      const validated=validateBackup(data);
      if(!validated){ document.getElementById('jsonMsg').textContent='This file looks like a full backup, but it is not a valid backup.'; return; }
      pendingImport={format:'backup',list:data.cards,decksMeta:data.decks,backup:data};
      document.getElementById('jsonPreview').innerHTML='<h3>Full backup detected</h3><p class="muted small">Importing restores decks, cards, settings, review log and session history.'+(validated.skipped?` ${validated.skipped} card(s) would be left out.`:'')+'</p>';
      document.getElementById('jsonMsg').textContent='Full backup preview: restore replaces current data. Use “Import selected decks” to restore.';
      return;
    }
    const list=normalizeImportedCards(Array.isArray(data)?data:(data.cards||[]));
    const decksMeta=Array.isArray(data)?[]:(data.decks||[]);
    if(!list.length){ document.getElementById('jsonMsg').textContent='No cards found. Expected an array of cards or an object with a “cards” array.'; return; }
    pendingImport={format:'json',list,decksMeta};
    renderImportPreview('json',list,decksMeta,document.getElementById('jsonMsg'));
  }catch(e){ document.getElementById('jsonMsg').textContent='Invalid JSON: '+e.message; }
});
function restoreBackup(data){
  const validated=validateBackup(data);
  if(!validated){ lastBackupSkipped=0; return false; }
  lastBackupSkipped=validated.skipped;
  state.decks=validated.decks;
  state.cards=validated.cards;
  state.log=validated.log;
  state.sessions=validated.sessions;
  state.session=validated.session;
  state.settings={...state.settings, ...validated.settings};
  normalizeSettings(state);
  save(); fillDeckSelects(); renderExportDeckPicker(); renderImportDestSelect(); syncSideControls(); document.body.classList.toggle('dark',state.settings.theme==='dark'); buildQueue(); renderBrowse(); renderDecks(); renderStats();
  return true;
}
document.getElementById('importJson').addEventListener('click',()=>importSelected('json'));
function detectCSVDelimiter(firstLine){
  const counts={',':0,';':0,'\t':0}; let inQ=false;
  for(let i=0;i<firstLine.length;i++){
    const ch=firstLine[i];
    if(ch==='"'){
      if(inQ && firstLine[i+1]==='"'){ i++; continue; }
      inQ=!inQ;
    } else if(!inQ && (ch===','||ch===';'||ch==='\t')) counts[ch]++;
  }
  let best=',', bestCount=0;
  for(const d of [',',';','\t']) if(counts[d]>bestCount){ best=d; bestCount=counts[d]; }
  return best;
}
function parseCSV(text){
  text=String(text).replace(/^\uFEFF/,''); // strip BOM — it would corrupt the first header
  if(text.includes('\uFFFD')) throw new Error('This file contains replacement characters (U+FFFD). Save the file as "CSV UTF-8" and try again.');
  const delim=detectCSVDelimiter(text.split(/\r\n|\r|\n/)[0]||'');
  const rows=[]; let row=[], cur='', inQ=false;
  for(let i=0;i<text.length;i++){ const ch=text[i];
    if(ch==='"'){
      if(inQ){ if(text[i+1]==='"'){ cur+='"'; i++; } else inQ=false; }
      else if(cur.trim()==='') inQ=true;
      else cur+=ch;
    }
    else if(ch===delim&&!inQ){ row.push(cur);cur=''; }
    else if((ch==='\n'||ch==='\r')&&!inQ){ if(ch==='\r'&&text[i+1]==='\n')i++; row.push(cur); rows.push(row); row=[];cur=''; }
    else cur+=ch; }
  if(cur||row.length){ row.push(cur); rows.push(row); }
  if(!rows.length || !rows[0].length) return [];
  return rowsToCards(rows);
}
document.getElementById('previewCsv').addEventListener('click',()=>{
  clearPendingImport('csv');
  const txt=document.getElementById('csvInput').value;
  if(!txt.trim()){ document.getElementById('csvMsg').textContent='Paste CSV first.'; return; }
  let list; try{ list=normalizeImportedCards(parseCSV(txt)); }catch(e){ document.getElementById('csvMsg').textContent=e.message; return; }
  if(!list.length){ document.getElementById('csvMsg').textContent='No cards found in this CSV.'; return; }
  pendingImport={format:'csv',list,decksMeta:[]};
  renderImportPreview('csv',list,[],document.getElementById('csvMsg'));
});
document.getElementById('importCsv').addEventListener('click',()=>importSelected('csv'));
[['jsonFile','jsonInput'],['csvFile','csvInput']].forEach(([fileId,inputId])=>{
  document.getElementById(fileId).addEventListener('change',e=>{
    const f=e.target.files[0]; if(!f) return;
    clearPendingImport(fileId.replace('File','').toLowerCase());
    const r=new FileReader();
    r.onload=()=>document.getElementById(inputId).value=r.result; r.readAsText(f);
  });
  document.getElementById(inputId).addEventListener('input',()=>clearPendingImport(fileId.replace('File','').toLowerCase()));
});
document.getElementById('xlsxFile').addEventListener('change',()=>clearPendingImport('xlsx'));
