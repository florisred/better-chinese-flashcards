// Decks: list, create, archive, rename, delete.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Decks ----------
let renameDeckId=null;
function renderDecks(){
  const sel=state.settings.selectedDecks||['all'];
  const byDue=(a,b)=>{ const da=parseDeckDueDate(a.dueDate), db=parseDeckDueDate(b.dueDate); if(!da&&!db) return 0; if(!da) return 1; if(!db) return -1; return da<db?-1:da>db?1:0; };
  const row=(d,archived)=>{ const cards=state.cards.filter(c=>c.deckId===d.id); const due=cards.filter(isDue).length; const dueInfo=deckDueInfo(d);
    const heading=renameDeckId===d.id
      ? `<div class="flex"><input id="renameInput" value="${escHtml(d.name)}" style="width:auto;flex:1" aria-label="Deck name"><button class="primary" data-action="rename-save" data-id="${escHtml(d.id)}">Save</button><button class="secondary" data-action="rename-cancel">Cancel</button></div>`
      : `<h2>${escHtml(d.name)}${archived?' <span class="muted small">· Archived</span>':''}</h2>`;
    const dueLine=dueInfo?` · ${escHtml(dueInfo.text)}`:'';
    return `<div class="cardbox deckrow" style="margin-bottom:12px${archived?';opacity:.65':''}">
      ${archived?`<div class="flex"><div>${heading}<p class="muted small">${escHtml(d.desc||'')} · ${cards.length} cards · ${due} due${dueLine}</p></div></div>`
      :`<label class="flex"><input type="checkbox" data-deck-check="${escHtml(d.id)}" style="width:auto" ${sel.includes('all')||sel.includes(d.id)?'checked':''}><div>${heading}<p class="muted small">${escHtml(d.desc||'')} · ${cards.length} cards · ${due} due${dueLine}</p></div></label>`}
      <div class="flex">${archived?`<button class="secondary" data-action="archive-deck" data-id="${escHtml(d.id)}">Unarchive</button>`
      :`<button class="secondary" data-action="study-deck" data-id="${escHtml(d.id)}">Study</button><button class="secondary" data-action="archive-deck" data-id="${escHtml(d.id)}">Archive</button>`}
      <button class="secondary" data-action="rename-deck" data-id="${escHtml(d.id)}">Rename</button><button class="danger" data-action="delete-deck" data-id="${escHtml(d.id)}">Delete</button></div>
      <div class="flex" style="margin-top:8px"><label class="small">Due date <input type="date" data-deck-due="${escHtml(d.id)}" value="${escHtml(d.dueDate||'')}" style="width:auto" aria-label="Due date for ${escHtml(d.name)}"></label><span class="muted small">Deadline reminder (e.g. exam) — clear it by emptying the field.</span></div></div>`; };
  const active=state.decks.filter(d=>!d.archived).sort(byDue), arch=state.decks.filter(d=>d.archived).sort(byDue);
  document.getElementById('deckList').innerHTML=
    (active.length?active.map(d=>row(d,false)).join(''):'<div class="empty">No active decks yet.</div>')
    + (arch.length?`<h3 class="small" style="margin:18px 0 10px">Archived decks (hidden from selection, cards kept)</h3>`+arch.map(d=>row(d,true)).join(''):'');
  document.querySelectorAll('[data-deck-check]').forEach(cb=>cb.addEventListener('change',()=>{
    const ids=[...document.querySelectorAll('[data-deck-check]:checked')].map(x=>x.dataset.deckCheck);
    // Rebuild the queue immediately — otherwise Study kept showing the old
    // selection until the next buildQueue() (e.g. tab switch did nothing).
    setSelectedDecks(ids); buildQueue(); renderDecks();
  }));
  document.querySelectorAll('[data-deck-due]').forEach(inp=>inp.addEventListener('change',()=>{
    const d=state.decks.find(x=>x.id===inp.dataset.deckDue); if(!d) return;
    d.dueDate=parseDeckDueDate(inp.value); save(); renderDecks();
  }));
}
function setDeckDueDate(id,value){ const d=state.decks.find(x=>x.id===id); if(!d) return; d.dueDate=parseDeckDueDate(value); save(); renderDecks(); }
function archiveDeck(id){
  const d=state.decks.find(x=>x.id===id); if(!d) return;
  d.archived=!d.archived;
  if(d.archived){
    // Remove from the study selection; if 'all' was selected, fall back to the
    // remaining active decks so the queue keeps working.
    const cur=state.settings.selectedDecks||[];
    if(cur.includes('all')) setSelectedDecks(activeDecks().map(x=>x.id));
    else if(cur.includes(id)) setSelectedDecks(cur.filter(x=>x!==id));
    else save();
  } else { save(); }
  fillDeckSelects(); renderDecks(); buildQueue();
}
function studyDeck(id){ setSelectedDecks([id]); showView('study'); buildQueue(); }
document.getElementById('studySelectedDecks').addEventListener('click',()=>{ showView('study'); buildQueue(); });
function renameDeck(id){ if(!state.decks.some(x=>x.id===id)) return; renameDeckId=id; renderDecks(); const inp=document.getElementById('renameInput'); if(inp){ inp.focus(); inp.select(); } }
function saveRename(id){ const inp=document.getElementById('renameInput'); const n=inp?.value?.trim(); renameDeckId=null; if(n){ const d=state.decks.find(x=>x.id===id); if(d){ d.name=n; save(); } } fillDeckSelects(); renderDecks(); renderBrowse(); }
function deleteDeck(id){ if(!confirm('Delete this deck and all its cards?')) return; const deck=state.decks.find(d=>d.id===id); const removedCards=state.cards.filter(c=>c.deckId===id); const prevSel=state.settings.selectedDecks; if(!deck) return; state.cards=state.cards.filter(c=>c.deckId!==id); state.decks=state.decks.filter(d=>d.id!==id); state.settings.selectedDecks=(state.settings.selectedDecks||[]).filter(x=>x!==id); if(!state.settings.selectedDecks.length) state.settings.selectedDecks=['all']; save(); fillDeckSelects(); renderDecks(); buildQueue(); showUndo('Deck deleted',()=>{ state.decks.push(deck); state.cards.push(...removedCards); state.settings.selectedDecks=prevSel; save(); fillDeckSelects(); renderDecks(); buildQueue(); }); }
document.getElementById('deckForm').addEventListener('submit',e=>{
  e.preventDefault(); const name=document.getElementById('newDeckName').value.trim(); if(!name) return;
  state.decks.push({id:uid(), name, desc:document.getElementById('newDeckDesc').value.trim(), archived:false, dueDate:parseDeckDueDate(document.getElementById('newDeckDue')?.value)}); save(); fillDeckSelects(); renderDecks(); e.target.reset();
});

