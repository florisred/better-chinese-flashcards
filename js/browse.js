// Browse: search/filter table, delete + undo.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Browse ----------
function renderBrowse(){
  const q=document.getElementById('search').value.trim().toLowerCase();
  const deck=document.getElementById('browseDeck').value; const st=document.getElementById('browseStatus').value;
  // Archived decks are hidden here too, matching the queue — pick an archived
  // deck in Stats to see its cards.
  let rows=state.cards.slice().filter(c=>{ const d=state.decks.find(x=>x.id===c.deckId); return d && !d.archived; }).sort((a,b)=>a.state.due-b.state.due);
  if(deck && deck!=='all') rows=rows.filter(c=>c.deckId===deck);
  if(st) rows=rows.filter(c=> st==='due' ? (!isNew(c) && isDue(c)) : statusOf(c)===st);
  if(q) rows=rows.filter(c=>[c.simplified,c.traditional,c.pinyin,c.meaning,c.tags.join(' '),deckName(c.deckId)].join(' ').toLowerCase().includes(q));
  document.getElementById('browseCount').textContent=rows.length+' card(s)';
  document.querySelector('#browseTable tbody').innerHTML=rows.map(c=>`<tr>
    <td><b>${escHtml(c.simplified)}</b></td><td>${escHtml(c.traditional)}</td><td>${escHtml(c.pinyin||'—')}</td><td>${escHtml(c.meaning)}</td>
    <td>${escHtml(deckName(c.deckId))}</td><td><span class="badge">${statusOf(c)}</span></td><td>${fmtDue(c.state.due)}</td>
    <td><div class="flex"><button class="secondary" data-action="edit" data-id="${escHtml(c.id)}">Edit</button><button class="danger" data-action="delete-card" data-id="${escHtml(c.id)}">Delete</button><button class="secondary" data-speak="${escHtml(c.id)}">Pronounce</button></div></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No cards match.</td></tr>';
}
let undoSnapshot=null, undoTimer=null;
function showUndo(text,restore){ undoSnapshot=restore; document.getElementById('undoText').textContent=text+'. Undo available for 10 seconds.'; document.getElementById('undoBar').hidden=false; clearTimeout(undoTimer); undoTimer=setTimeout(()=>{ document.getElementById('undoBar').hidden=true; undoSnapshot=null; },10000); }
document.getElementById('undoBtn').addEventListener('click',()=>{ if(undoSnapshot) undoSnapshot(); document.getElementById('undoBar').hidden=true; undoSnapshot=null; });
function deleteCard(id){ if(!confirm('Delete this card?')) return; const removed=state.cards.find(c=>c.id===id); if(!removed) return; state.cards=state.cards.filter(c=>c.id!==id); save(); renderBrowse(); if(queue) buildQueue(); showUndo('Card deleted',()=>{ state.cards.push(removed); save(); renderBrowse(); buildQueue(); }); }
['search','browseDeck','browseStatus'].forEach(id=>{ const el=document.getElementById(id); el.addEventListener('input',renderBrowse); el.addEventListener('change',renderBrowse); });

