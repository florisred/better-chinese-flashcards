// Docs search filter + init.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// Docs search: filter the docs sections by heading/text.
const docsSearchEl=document.getElementById('docsSearch');
if(docsSearchEl){
  const sections=[...document.querySelectorAll('#view-docs .docs-section')];
  const applyDocsFilter=()=>{
    const q=docsSearchEl.value.trim().toLowerCase();
    let shown=0;
    sections.forEach(s=>{ const hit=!q||s.textContent.toLowerCase().includes(q); s.style.display=hit?'':'none'; if(hit) shown++; });
    const count=document.getElementById('docsCount');
    if(count) count.textContent=q?`${shown} section(s) match “${docsSearchEl.value.trim()}”.`:'';
  };
  docsSearchEl.addEventListener('input',applyDocsFilter);
}
// init
fillDeckSelects();
renderExportDeckPicker(); renderImportDestSelect();
syncSideControls();
if(typeof refreshVoiceOptions==='function') refreshVoiceOptions();
document.body.classList.toggle('dark',state.settings.theme==='dark');
const themeBtn=document.getElementById('themeBtn');
if(themeBtn) themeBtn.textContent=state.settings.theme==='dark'?'Light mode':'Dark mode';
if(loadWarning) document.getElementById('loadWarn').hidden=false;
refreshHeader(); buildQueue(); showView(state.settings.view||'study');
