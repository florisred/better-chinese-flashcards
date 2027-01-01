// Add/Edit card form.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Add / Edit ----------
function clearForm(){ document.getElementById('cardForm').reset(); document.getElementById('editingId').value=''; document.getElementById('formTitle').textContent='Add a new card'; document.getElementById('saveBtn').textContent='Save card'; document.getElementById('formMsg').textContent='For many cards, use Import / Export.'; }
document.getElementById('clearForm').addEventListener('click',clearForm);
document.getElementById('cardForm').addEventListener('submit',e=>{
  e.preventDefault();
  const simp=document.getElementById('fSimp').value.trim(); const meaning=document.getElementById('fMeaning').value.trim();
  if(!simp||!meaning){ document.getElementById('formMsg').textContent='Simplified characters and meaning are required.'; return; }
  const deckId=document.getElementById('fDeck').value||state.decks.find(d=>!d.archived)?.id;
  if(!deckId){ document.getElementById('formMsg').textContent='Create a deck first, then add a card.'; return; }
  const data={deckId, simplified:simp,
    traditional:document.getElementById('fTrad').value.trim()||simp, pinyin:document.getElementById('fPinyin').value.trim(),
    meaning, hsk:parseInt(document.getElementById('fHsk').value)||null,
    tags:document.getElementById('fTags').value.split(',').map(s=>s.trim()).filter(Boolean),
    exampleZh:document.getElementById('fExZh').value.trim(), exampleEn:document.getElementById('fExEn').value.trim(),
    notes:document.getElementById('fNotes').value.trim()};
  const id=document.getElementById('editingId').value;
  if(id){
    const c=state.cards.find(x=>x.id===id);
    if(!c){ document.getElementById('formMsg').textContent='That card no longer exists, so nothing was saved.'; return; }
    Object.assign(c,data);
  }
  else state.cards.push({id:uid(), createdAt:Date.now(), ...data, state:{reps:0,ease:2.5,interval:0,due:Date.now(),lastReview:null,lapses:0}});
  save(); clearForm(); buildQueue(); document.getElementById('formMsg').textContent='Saved.'; renderBrowse();
});

