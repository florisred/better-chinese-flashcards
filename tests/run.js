// Extract pure functions from js/*.js and test them in Node (no deps).
const fs=require('fs');
const jsFiles=fs.readdirSync(__dirname+'/../js').filter(f=>f.endsWith('.js')).sort()
  .map(f=>fs.readFileSync(__dirname+'/../js/'+f,'utf8'));
function extract(name){
  for(const src of jsFiles){
    const start=src.indexOf(`function ${name}(`);
    if(start<0) continue;
    const i=src.indexOf('{',start); let depth=0,end=-1;
    for(let j=i;j<src.length;j++){ if(src[j]==='{')depth++; else if(src[j]==='}'){depth--; if(depth===0){end=j+1;break;}} }
    return src.slice(start,end);
  }
  throw new Error('missing '+name);
}
const aliases=(()=>{ for(const src of jsFiles){ const s=src.indexOf('const XLSX_ALIASES='), e=src.indexOf('};',s)+2; if(s>=0) return src.slice(s,e); } throw new Error('missing XLSX_ALIASES'); })();
const seedFixes=(()=>{ for(const src of jsFiles){ const s=src.indexOf('const SEED_PINYIN_FIXES='), e=src.indexOf('];',s)+2; if(s>=0) return src.slice(s,e); } throw new Error('missing SEED_PINYIN_FIXES'); })();
const stubs="const exportFlags={progress:true,meta:true}; const LS_KEY='better-chinese-flashcards-v1'; const _lsStore={}; const localStorage={getItem:(k)=>k in _lsStore?_lsStore[k]:null, setItem:(k,v)=>{_lsStore[k]=String(v);}, removeItem:(k)=>{delete _lsStore[k];}}; const document={getElementById:(id)=>({checked:id==='exportProgress'?exportFlags.progress:exportFlags.meta})}; const deckName=(id)=>id==='d1'?'HSK 1':'(deleted)'; const gradeState={log:[],session:{done:0,total:0,correct:0}}; let state=gradeState; function save(){} function todayStr(){ return '2026-01-15'; } function selectedDeckIds(){ return 'all'; }";
const src=[aliases,seedFixes,stubs,extract('isNew'),extract('dueAfter'),extract('nextInterval'),extract('logReview'),extract('gradeCard'),extract('medianOf'),extract('detectCSVDelimiter'),extract('parseCSV'),extract('isSafeId'),extract('validImportedState'),extract('importFormatMatches'),extract('validateBackup'),extract('colLetter'),extract('rowsToCards'),extract('rowFromCells'),extract('textFromTNodes'),extract('parseDeckDueDate'),extract('deckDueInfo'),extract('normalizeDeckDueDates'),extract('normalizeSettings'),extract('isValidState'),extract('sanitizeLoadedState'),extract('acceptParsed'),extract('loadSecondaryState'),extract('fixSeedPinyin'),extract('remainingNewCards'),extract('studyPool'),extract('extraCardCount'),extract('newBatchSize'),extract('dedupeQueue'),extract('shuffleQueue'),extract('xmlEscape'),extract('crc32'),extract('zipStore'),extract('xlsxCell'),extract('buildXLSX'),extract('trimTextValue'),extract('normalizeImportedCard'),extract('normalizeImportedCards'),extract('textKey'),extract('pinyinKey'),extract('isDuplicateCard'),extract('findDuplicateCardIndex'),extract('findDuplicateCard'),extract('mergeImportedFields'),extract('findDeckById'),extract('findDeckByName'),extract('resolveImportDeck'),extract('cardRowValues'),extract('toCSV'),extract('exportJSONPayload'),extract('isChineseVoice'),extract('scoreChineseVoice'),extract('pickChineseVoice'),extract('utteranceLangForVoice'),extract('clampVoiceRate'),extract('pronounceTexts'),extract('captureGradeUndo'),extract('applyGradeUndo')].join('\n');
const factory=new Function(src+'; return {isNew,dueAfter,nextInterval,gradeCard,medianOf,detectCSVDelimiter,parseCSV,isSafeId,validImportedState,importFormatMatches,validateBackup,colLetter,rowsToCards,rowFromCells,textFromTNodes,parseDeckDueDate,deckDueInfo,normalizeDeckDueDates,normalizeSettings,isValidState,sanitizeLoadedState,acceptParsed,loadSecondaryState,fixSeedPinyin,remainingNewCards,studyPool,extraCardCount,newBatchSize,dedupeQueue,shuffleQueue,buildXLSX,normalizeImportedCard,normalizeImportedCards,textKey,pinyinKey,isDuplicateCard,findDuplicateCardIndex,findDuplicateCard,mergeImportedFields,findDeckById,findDeckByName,resolveImportDeck,cardRowValues,toCSV,exportJSONPayload,isChineseVoice,scoreChineseVoice,pickChineseVoice,utteranceLangForVoice,clampVoiceRate,pronounceTexts,captureGradeUndo,applyGradeUndo,exportFlags,localStorage,LS_KEY,state};');
const {isNew,dueAfter,nextInterval,gradeCard,medianOf,detectCSVDelimiter,parseCSV,isSafeId,validImportedState,importFormatMatches,validateBackup,colLetter,rowsToCards,rowFromCells,textFromTNodes,parseDeckDueDate,deckDueInfo,normalizeDeckDueDates,normalizeSettings,isValidState,sanitizeLoadedState,acceptParsed,loadSecondaryState,fixSeedPinyin,remainingNewCards,studyPool,extraCardCount,newBatchSize,dedupeQueue,shuffleQueue,buildXLSX,normalizeImportedCard,normalizeImportedCards,textKey,pinyinKey,isDuplicateCard,findDuplicateCardIndex,findDuplicateCard,mergeImportedFields,findDeckById,findDeckByName,resolveImportDeck,cardRowValues,toCSV,exportJSONPayload,isChineseVoice,scoreChineseVoice,pickChineseVoice,utteranceLangForVoice,clampVoiceRate,pronounceTexts,captureGradeUndo,applyGradeUndo,exportFlags,localStorage,LS_KEY,state}=factory();
let fails=0;
function check(name,cond){ if(!cond){ fails++; console.error('FAIL',name); } else console.log('ok',name); }
check('isNew never studied', isNew({state:{reps:0,lapses:0}}));
check('isNew failed once', !isNew({state:{reps:0,lapses:1}}));
check('isNew reviewed', !isNew({state:{reps:1,lapses:0}}));
check('remainingNewCards none used', remainingNewCards(20,0)===20);
check('remainingNewCards some used', remainingNewCards(20,5)===15);
check('remainingNewCards limit reached', remainingNewCards(20,20)===0);
check('remainingNewCards limit lowered below used', remainingNewCards(10,20)===0);
check('newBatchSize daily respects cap', newBatchSize(20,20,false)===0 && newBatchSize(20,5,false)===15);
check('newBatchSize continue ignores cap', newBatchSize(20,20,true)===20 && newBatchSize(20,5,true)===20);
check('extraCardCount counts new and due, not future', (()=>{ const now=Date.now(); state.decks=[{id:'d1'}]; state.cards=[{id:'n1',deckId:'d1',state:{reps:0,lapses:0,due:now}}, {id:'d1c',deckId:'d1',state:{reps:1,lapses:0,due:now-1}}, {id:'f1',deckId:'d1',state:{reps:1,lapses:0,due:now+86400000}}]; return extraCardCount()===2; })());
check('extraCardCount excludes archived decks', (()=>{ const now=Date.now(); state.decks=[{id:'d1',archived:true}]; state.cards=[{id:'n1',deckId:'d1',state:{reps:0,lapses:0,due:now}}]; return extraCardCount()===0; })());
check('dedupeQueue keeps first occurrence in order', dedupeQueue([{id:'a'},{id:'b'},{id:'a'},{id:'c'}]).map(c=>c.id).join('|')==='a|b|c');
check('dedupeQueue drops null entries', dedupeQueue([{id:'a'},null,{id:'a'}]).length===1);
check('dedupeQueue empty stays empty', dedupeQueue([]).length===0);
check('shuffleQueue rng=0 is deterministic', shuffleQueue(['a','b','c','d'],()=>0).join('|')==='b|c|d|a');
check('shuffleQueue rng near 1 keeps order', shuffleQueue(['a','b','c','d'],()=>0.999999).join('|')==='a|b|c|d');
check('shuffleQueue preserves every card and length', (()=>{ const out=shuffleQueue([1,2,3,4,5]); return out.length===5 && [...out].sort((a,b)=>a-b).join('|')==='1|2|3|4|5'; })());
check('shuffleQueue does not mutate input', (()=>{ const input=['a','b','c','d']; shuffleQueue(input,()=>0); return input.join('|')==='a|b|c|d'; })());
check('shuffleQueue empty and singleton unchanged', shuffleQueue([]).length===0 && shuffleQueue(['x']).join('|')==='x');
check('shuffleQueue varies with rng', shuffleQueue(['a','b','c','d'],()=>0).join('|')!==shuffleQueue(['a','b','c','d'],()=>0.999999).join('|'));
check('again new =1', nextInterval({state:{reps:0,interval:0,ease:2.5}},'again')===1);
check('good new =1', nextInterval({state:{reps:0,interval:0,ease:2.5}},'good')===1);
check('easy new =4', nextInterval({state:{reps:0,interval:0,ease:2.5}},'easy')===4);
check('hard grows', nextInterval({state:{reps:2,interval:10,ease:2.5}},'hard')>10);
check('good keeps', nextInterval({state:{reps:2,interval:10,ease:2.5}},'good')>=10);
check('hard new =1', nextInterval({state:{reps:0,interval:0,ease:2.5}},'hard')===1);
for(const prev of [1,3,10]) for(const ease of [1.3,2.5]){
  const card={state:{reps:2,interval:prev,ease}};
  const hard=nextInterval(card,'hard'), good=nextInterval(card,'good'), easy=nextInterval(card,'easy');
  check(`intervals increase prev=${prev} ease=${ease}`, hard>prev && hard<good && good<easy);
  check(`again stays 1 prev=${prev} ease=${ease}`, nextInterval(card,'again')===1);
}
check('dueAfter 23:00 +1d -> next day 04:00', dueAfter(new Date(2026,0,15,23,0).getTime(),1)===new Date(2026,0,16,4,0).getTime());
check('dueAfter 02:00 +1d -> same day 04:00', dueAfter(new Date(2026,0,15,2,0).getTime(),1)===new Date(2026,0,15,4,0).getTime());
check('dueAfter 23:00 +4d -> +4 days 04:00', dueAfter(new Date(2026,0,15,23,0).getTime(),4)===new Date(2026,0,19,4,0).getTime());
check('dueAfter 02:00 +4d -> study day +4 04:00', dueAfter(new Date(2026,0,15,2,0).getTime(),4)===new Date(2026,0,18,4,0).getTime());
check('again on new: lapses 1, ease unchanged, due now', (()=>{ const c={state:{reps:0,ease:2.5,interval:0,due:0,lastReview:null,lapses:0}}; const before=Date.now(); gradeCard(c,'again'); const s=c.state; return s.reps===0 && s.interval===1 && s.lapses===1 && s.ease===2.5 && s.due>=before && s.due<=Date.now(); })());
check('again on reviewed: lapses +1, ease -0.2, due now', (()=>{ const c={state:{reps:3,ease:2.5,interval:10,due:0,lastReview:null,lapses:0}}; const before=Date.now(); gradeCard(c,'again'); const s=c.state; return s.reps===0 && s.interval===1 && s.lapses===1 && Math.abs(s.ease-2.3)<1e-9 && s.due>=before && s.due<=Date.now(); })());
check('again on already failed: lapses and ease unchanged, due now', (()=>{ const c={state:{reps:0,ease:2.5,interval:1,due:0,lastReview:null,lapses:1}}; const before=Date.now(); gradeCard(c,'again'); const s=c.state; return s.reps===0 && s.interval===1 && s.lapses===1 && s.ease===2.5 && s.due>=before && s.due<=Date.now(); })());
check('again on reviewed at ease floor keeps 1.3', (()=>{ const c={state:{reps:1,ease:1.3,interval:2,due:0,lastReview:null,lapses:0}}; gradeCard(c,'again'); return c.state.lapses===1 && c.state.ease===1.3 && c.state.reps===0 && c.state.interval===1; })());
check('good on new due at 04:00', (()=>{ const c={state:{reps:0,ease:2.5,interval:0,due:0,lastReview:null,lapses:0}}; gradeCard(c,'good'); const d=new Date(c.state.due); return c.state.interval===1 && d.getHours()===4 && d.getMinutes()===0; })());
// Go back: snapshot before a grade, then restore it after grading.
check('go-back restores a new card grade (state, session, new log entry removed)', (()=>{ state.cards=[{id:'c1',state:{reps:0,ease:2.5,interval:0,due:0,lastReview:null,lapses:0}}]; state.log=[]; state.session={done:0,total:1,correct:0}; state.sessions=[];
  const snap=captureGradeUndo(state.cards[0], false, 0, 1); gradeCard(state.cards[0],'good');
  const restored=applyGradeUndo(snap); const s=state.cards[0].state;
  return snap.logEntry===null && restored && restored.qIndex===0 && restored.queueLength===1 && s.reps===0 && s.interval===0 && s.lapses===0 && state.session.done===0 && state.session.total===1 && state.log.length===0; })());
check('go-back restores an existing log entry and session counts', (()=>{ state.cards=[{id:'c1',state:{reps:1,ease:2.5,interval:3,due:123,lastReview:111,lapses:0}}]; state.log=[{date:'2026-01-15',reviews:1,correct:1,again:0,hard:0,good:1,easy:0,introduced:1}]; state.session={done:1,total:2,correct:1}; state.sessions=[{date:'2026-01-15',done:1,total:2,correct:1}];
  const snap=captureGradeUndo(state.cards[0], false, 1, 2); gradeCard(state.cards[0],'again');
  const restored=applyGradeUndo(snap); const s=state.cards[0].state; const e=state.log[0];
  return restored.qIndex===1 && restored.queueLength===2 && s.reps===1 && s.interval===3 && s.due===123 && s.lapses===0 && state.session.done===1 && state.sessions.length===1 && e.reviews===1 && e.good===1 && e.again===0 && e.introduced===1; })());
check('go-back truncates a completed-session record', (()=>{ state.cards=[{id:'c1',state:{reps:0,ease:2.5,interval:0,due:0,lastReview:null,lapses:0}}]; state.log=[]; state.session={done:1,total:1,correct:1}; state.sessions=[];
  const snap=captureGradeUndo(state.cards[0], false, 0, 1); state.sessions.push({date:'2026-01-15',done:1,total:1,correct:1});
  applyGradeUndo(snap); return state.sessions.length===0; })());
check('go-back on unknown card returns null', applyGradeUndo({cardId:'missing',state:{},qIndex:0,queueLength:1,session:{},sessionsLength:0,logEntry:null})===null);
check('median even', medianOf([1,2,3,4])===2.5);
check('median odd', medianOf([1,2,3])===2);
check('median empty', medianOf([])===0);
const csv='\uFEFFsimplified,traditional,pinyin,meaning\n你好,你好,nǐ hǎo,hello\n';
check('BOM header parsed', parseCSV(csv).length===1 && parseCSV(csv)[0].simplified==='你好');
const headerless='你好,你好,nǐ hǎo,hello,HSK 1,1,greeting';
check('headerless positional', parseCSV(headerless)[0].simplified==='你好' && parseCSV(headerless)[0].meaning==='hello');
const quoted='simplified,meaning\n"a,b","x""y"';
check('quoted csv', parseCSV(quoted)[0].simplified==='a,b' && parseCSV(quoted)[0].meaning==='x"y');
const rows=[['simplified','traditional','pinyin','meaning','deck','hsk','tags'],['你好','你好','nǐ hǎo','hello','HSK 1',1,'daily life, greetings']];
check('rowsToCards header', rowsToCards(rows)[0].tags==='daily life, greetings');
check('rowsToCards headerless', rowsToCards([['你好','你好','nǐ hǎo','hello','HSK 1',1,'greeting']])[0].meaning==='hello');
check('rowFromCells A,B,D,E leaves C empty', (()=>{ const r=rowFromCells([{ref:'A1',value:'a'},{ref:'B1',value:'b'},{ref:'D1',value:'d'},{ref:'E1',value:'e'}]); return r.length===5 && r[2]==='' && r[3]==='d' && r[4]==='e'; })());
check('rowFromCells no ref uses next column', (()=>{ const r=rowFromCells([{ref:'A1',value:'a'},{ref:'',value:'b'},{ref:'D1',value:'d'}]); return r.length===4 && r[1]==='b' && r[2]==='' && r[3]==='d'; })());
check('rowFromCells AA column', rowFromCells([{ref:'AA1',value:'x'}]).length===27 && rowFromCells([{ref:'AA1',value:'x'}])[26]==='x');
check('textFromTNodes ignores rPh', textFromTNodes([{textContent:'你好',closest:()=>null},{textContent:'nǐhǎo',closest:()=>({})},{textContent:'!',closest:()=>null}])==='你好!');
check('semicolon CSV', (()=>{ const c=parseCSV('Chinese;Pinyin;English\n你好;nǐ hǎo;hello'); return c.length===1 && c[0].simplified==='你好' && c[0].pinyin==='nǐ hǎo' && c[0].meaning==='hello'; })());
check('tab CSV', (()=>{ const c=parseCSV('Chinese\tPinyin\tEnglish\n你好\tnǐ hǎo\thello'); return c.length===1 && c[0].simplified==='你好' && c[0].pinyin==='nǐ hǎo' && c[0].meaning==='hello'; })());
check('headers Chinese,Pinyin,English', (()=>{ const c=parseCSV('Chinese,Pinyin,English\n你好,nǐ hǎo,hello'); return c.length===1 && c[0].simplified==='你好' && c[0].pinyin==='nǐ hǎo' && c[0].meaning==='hello'; })());
check('spaces after commas trimmed', (()=>{ const c=parseCSV('Chinese, Pinyin, English\n你好, nǐ hǎo, hello'); return c.length===1 && c[0].simplified==='你好' && c[0].pinyin==='nǐ hǎo' && c[0].meaning==='hello'; })());
check('quote inside field is literal', (()=>{ const c=parseCSV('simplified,meaning\nsay "hi,hello'); return c.length===1 && c[0].simplified==='say "hi' && c[0].meaning==='hello'; })());
check('headerless row trimmed', (()=>{ const c=parseCSV(' 你好 , 你好 , nǐ hǎo , hello '); return c.length===1 && c[0].simplified==='你好' && c[0].meaning==='hello'; })());
check('headerless row positional', (()=>{ const c=parseCSV('你好,你好,nǐ hǎo,hello,HSK 1,1,greeting'); return c.length===1 && c[0].simplified==='你好' && c[0].meaning==='hello' && c[0].deck==='HSK 1'; })());
check('Dutch headers via parseCSV', (()=>{ const c=parseCSV('Vereenvoudigd,Pin yin,Betekenis\n你好,nǐ hǎo,hello'); return c.length===1 && c[0].simplified==='你好' && c[0].pinyin==='nǐ hǎo' && c[0].meaning==='hello'; })());
check('single header match is data, not header', (()=>{ const c=rowsToCards([['simplified','你好','nǐ hǎo','hello']]); return c.length===1 && c[0].simplified==='simplified' && c[0].meaning==='hello'; })());
check('rowsToCards headerless trims values', (()=>{ const c=rowsToCards([[' 你好 ',' 你好 ',' nǐ hǎo ',' hello ']]); return c.length===1 && c[0].simplified==='你好' && c[0].meaning==='hello'; })());
check('detectCSVDelimiter ignores quoted delimiters', detectCSVDelimiter('"a,b";c;d')===';' && detectCSVDelimiter('a,b,c')===',' && detectCSVDelimiter('a\tb\tc')==='\t');
check('parseCSV warns on U+FFFD', (()=>{ try{ parseCSV('simplified,meaning\n\uFFFD,hello'); return false; }catch(e){ return e.message.includes('CSV UTF-8'); } })());
check('safe id', isSafeId('abc-1_2') && !isSafeId('x"<script>') && !isSafeId(''));
check('valid state', validImportedState({reps:1,ease:2.5,interval:3,due:1,lapses:0}) && !validImportedState({reps:'x',ease:2,interval:1,due:1,lapses:0}));
check('colLetter AA', colLetter(26)==='AA' && colLetter(0)==='A');
check('due date valid', parseDeckDueDate('2026-01-15')==='2026-01-15');
check('due date invalid rejected', parseDeckDueDate('15/01/2026')===null && parseDeckDueDate('')===null && parseDeckDueDate(null)===null && parseDeckDueDate('2026-13-01')===null);
const todayKey=(()=>{const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
check('due today', deckDueInfo({dueDate:todayKey})?.text.includes('(today)'));
check('due no date', deckDueInfo({})===null && deckDueInfo({dueDate:'bogus'})===null);
check('seed pinyin fixed on exact old entry', (()=>{ const s={cards:[{simplified:'电脑',pinyin:'diǎnǎo'}]}; fixSeedPinyin(s); return s.cards[0].pinyin==='diànnǎo'; })());
check('seed pinyin untouched when user edited', (()=>{ const s={cards:[{simplified:'电脑',pinyin:'diànnǎo'},{simplified:'牛奶',pinyin:'niǔnǎi'}]}; fixSeedPinyin(s); return s.cards[0].pinyin==='diànnǎo' && s.cards[1].pinyin==='niǔnǎi'; })());
check('json import accepts backup', importFormatMatches('json','backup') && importFormatMatches('json','json') && !importFormatMatches('json','csv') && !importFormatMatches('csv','backup') && importFormatMatches('csv','csv'));
const validBackup={format:'backup',version:1,decks:[{id:'d1',name:'HSK 1'}],cards:[{id:'c1',deckId:'d1',simplified:'你好',traditional:'你好',pinyin:'nǐ hǎo',meaning:'hello',hsk:1,state:{reps:0,ease:2.5,interval:0,due:1,lapses:0}}],settings:{theme:'light'},log:[{date:'2026-01-01',reviews:1,correct:1}],sessions:[{date:'2026-01-01',done:1,total:1,correct:1}],session:{done:0,total:0,correct:0}};
const validResult=validateBackup(validBackup);
check('valid backup validates', validResult && validResult.decks.length===1 && validResult.cards.length===1 && validResult.skipped===0);
check('valid backup missing tags becomes empty list', validResult.cards[0].tags.length===0);
check('valid backup keeps log and sessions', validResult.log.length===1 && validResult.sessions.length===1 && validResult.session.done===0);
check('damaged backup rejected', validateBackup({...validBackup,decks:[{id:'bad id',name:'HSK 1'}]})===null && validateBackup({...validBackup,format:'json'})===null && validateBackup({...validBackup,decks:[{id:'d1',name:42}]})===null);
const skippedResult=validateBackup({...validBackup,cards:[validBackup.cards[0],{id:'bad id',deckId:'d1',simplified:'x',meaning:'y',state:{reps:0,ease:2.5,interval:0,due:1,lapses:0}}]});
check('bad card left out, not whole backup rejected', skippedResult && skippedResult.cards.length===1 && skippedResult.skipped===1);
const filteredResult=validateBackup({...validBackup,log:[{date:'2026-01-01',reviews:1,correct:1},{date:'15/01/2026',reviews:1,correct:1},{date:'2026-01-02',reviews:'x',correct:1}],sessions:[{date:'2026-01-01',done:1,total:1,correct:1},{date:'bad',done:1,total:1,correct:1}]});
check('log and sessions keep only dated numeric entries', filteredResult && filteredResult.log.length===1 && filteredResult.sessions.length===1);
check('normalizeImportedCard rejects non-objects', normalizeImportedCard(null)===null && normalizeImportedCard('x')===null && normalizeImportedCard([])===null && normalizeImportedCard(42)===null);
check('normalizeImportedCard trims text fields', (()=>{ const c=normalizeImportedCard({simplified:' 你好 ', traditional:' 你好 ', pinyin:' nǐ hǎo ', meaning:' hello ', deck:' HSK 1 ', notes:' n '}); return c.simplified==='你好' && c.traditional==='你好' && c.pinyin==='nǐ hǎo' && c.meaning==='hello' && c.deck==='HSK 1' && c.notes==='n'; })());
check('normalizeImportedCard tags string to list', normalizeImportedCard({tags:'a, b, ,c'}).tags.join('|')==='a|b|c');
check('normalizeImportedCard tags array trimmed', normalizeImportedCard({tags:[' a ','','b ']}).tags.join('|')==='a|b');
check('normalizeImportedCard tags missing becomes list', normalizeImportedCard({}).tags.length===0);
check('normalizeImportedCard createdAt valid kept', normalizeImportedCard({createdAt:12345}).createdAt===12345);
check('normalizeImportedCard createdAt invalid becomes now', (()=>{ const before=Date.now(); const c=normalizeImportedCard({createdAt:'bad'}); return Number.isFinite(c.createdAt) && c.createdAt>=before; })());
check('normalizeImportedCard createdAt missing becomes now', Number.isFinite(normalizeImportedCard({}).createdAt));
check('normalizeImportedCard hsk parsed', normalizeImportedCard({hsk:'2'}).hsk===2 && normalizeImportedCard({hsk:'bad'}).hsk===null);
check('normalizeImportedCard example aliases', (()=>{ const c=normalizeImportedCard({example_zh:' 你好吗？ ', example_en:' How? '}); return c.exampleZh==='你好吗？' && c.exampleEn==='How?' && c.example_zh==='你好吗？'; })());
check('normalizeImportedCards filters non-objects', normalizeImportedCards([{simplified:'你好'}, null, 'x', {simplified:'谢谢'}]).length===2);
check('textKey ignores capitals and spaces', textKey(' Hello ')==='hello');
check('pinyinKey ignores capitals and spaces', pinyinKey(' Nǐ Hǎo ')==='nǐhǎo');
check('duplicate by id first', isDuplicateCard({id:'c1',simplified:'长',pinyin:'cháng',meaning:'long'}, {id:'c1',simplified:'其他',pinyin:'qí',meaning:'other'}));
check('duplicate by simplified and pinyin', isDuplicateCard({simplified:'长',pinyin:'cháng',meaning:'long'}, {simplified:'长',pinyin:'CHÁNG',meaning:'different'}));
check('duplicate by simplified and meaning', isDuplicateCard({simplified:'长',pinyin:'cháng',meaning:'long'}, {simplified:'长',pinyin:'zhǎng',meaning:'long'}));
check('same simplified different pinyin and meaning is not duplicate', !isDuplicateCard({simplified:'长',pinyin:'cháng',meaning:'long'}, {simplified:'长',pinyin:'zhǎng',meaning:'to grow'}));
check('duplicate ignores spaces in pinyin', isDuplicateCard({simplified:'你好',pinyin:'nǐ hǎo',meaning:'hello'}, {simplified:'你好',pinyin:'nǐhǎo',meaning:'hi'}));
check('duplicate needs pinyin or meaning match', !isDuplicateCard({simplified:'你好',pinyin:'nǐ hǎo',meaning:'hello'}, {simplified:'你好',pinyin:'',meaning:''}));
check('findDuplicateCard only same deck', (()=>{ const cards=[{id:'a',deckId:'d1',simplified:'长',pinyin:'cháng',meaning:'long'}]; return findDuplicateCard(cards,'d1',{simplified:'长',pinyin:'cháng',meaning:'x'})?.id==='a' && findDuplicateCard(cards,'d2',{simplified:'长',pinyin:'cháng',meaning:'x'})===null && findDuplicateCardIndex(cards,'d1',{simplified:'长',pinyin:'cháng',meaning:'x'})===0; })());
check('mergeImportedFields keeps existing when imported empty', (()=>{ const m=mergeImportedFields({simplified:'你好',pinyin:'nǐ hǎo',meaning:'hello',hsk:1,tags:['a'],exampleZh:'你好吗？',notes:'keep'}, {simplified:'',pinyin:'',meaning:'',hsk:null,tags:[],example_zh:'',notes:''}); return m.pinyin==='nǐ hǎo' && m.meaning==='hello' && m.hsk===1 && m.tags.join('|')==='a' && m.exampleZh==='你好吗？' && m.notes==='keep'; })());
check('mergeImportedFields updates non-empty fields', (()=>{ const m=mergeImportedFields({simplified:'你好',pinyin:'nǐ hǎo',meaning:'hello',hsk:1,tags:['a'],notes:'old'}, {simplified:' 你好 ', pinyin:'nǐhǎo', meaning:'hi', hsk:2, tags:['b'], notes:'new'}); return m.pinyin==='nǐhǎo' && m.meaning==='hi' && m.hsk===2 && m.tags.join('|')==='b' && m.notes==='new'; })());
check('mergeImportedFields does not touch id or state', (()=>{ const m=mergeImportedFields({id:'c1',deckId:'d1',state:{reps:1}}, {id:'c2',deckId:'d2',simplified:'你好'}); return m.id==='c1' && m.deckId==='d1' && m.state.reps===1; })());
check('findDeckByName trimmed and case-insensitive', findDeckByName([{id:'d1',name:'HSK 1'}], ' hsk 1 ')?.id==='d1');
check('findDeckByName prefers active over archived', findDeckByName([{id:'arch',name:'HSK 1',archived:true},{id:'act',name:'HSK 1'}], 'HSK 1')?.id==='act');
check('findDeckByName falls back to archived', findDeckByName([{id:'arch',name:'HSK 1',archived:true}], 'HSK 1')?.id==='arch');
check('findDeckByName none', findDeckByName([{id:'d1',name:'HSK 1'}], 'Nope')===null && findDeckByName([], '')===null);
check('findDeckById', findDeckById([{id:'d1',name:'HSK 1'}], 'd1')?.name==='HSK 1' && findDeckById([{id:'d1'}], 'x')===null);
check('resolveImportDeck by id', resolveImportDeck([{id:'d1',name:'HSK 1'}], {deckId:'d1'}, []).deck?.id==='d1');
check('resolveImportDeck by trimmed name ignoring capitals', resolveImportDeck([{id:'d1',name:'HSK 1'}], {deck:' hsk 1 '}, []).deck?.id==='d1');
check('resolveImportDeck name from file deck list', resolveImportDeck([{id:'d1',name:'HSK 1'}], {deckId:'meta1'}, [{id:'meta1',name:'HSK 1'}]).deck?.id==='d1');
check('resolveImportDeck prefers active deck by name', resolveImportDeck([{id:'arch',name:'HSK 1',archived:true},{id:'act',name:'HSK 1'}], {deck:'HSK 1'}, []).deck?.id==='act');
check('resolveImportDeck no deck', resolveImportDeck([{id:'d1',name:'HSK 1'}], {}, []).deck===null && resolveImportDeck([{id:'d1',name:'HSK 1'}], {deckId:'unknown'}, []).name==='');
check('toCSV starts with BOM', toCSV([{deckId:'d1',simplified:'你好',traditional:'你好',pinyin:'nǐ hǎo',meaning:'hello',hsk:1,tags:[],exampleZh:'',exampleEn:'',notes:''}], ['simplified','meaning']).charCodeAt(0)===0xFEFF);
check('exportJSONPayload always includes deck name', (()=>{ exportFlags.progress=true; const p=exportJSONPayload([{id:'d1',name:'HSK 1'}], [{id:'c1',deckId:'d1',simplified:'你好',state:{reps:1}}]); return p.cards[0].deck==='HSK 1' && p.cards[0].state?.reps===1; })());
check('exportJSONPayload strips state without progress but keeps deck', (()=>{ exportFlags.progress=false; const p=exportJSONPayload([{id:'d1',name:'HSK 1'}], [{id:'c1',deckId:'d1',simplified:'你好',state:{reps:1}}]); exportFlags.progress=true; return p.cards[0].deck==='HSK 1' && !('state' in p.cards[0]); })());
check('acceptParsed sanitizes malformed card and deck', (()=>{ const s={decks:[{id:'',name:42}],cards:[{id:'c1',deckId:42,simplified:42,meaning:'hello',hsk:'bad',tags:'a, b',state:{reps:'x',ease:-1,interval:'x',due:'bad',lastReview:'x',lapses:'x'}}],settings:{},log:[]}; const r=acceptParsed(s); return r && r.decks[0].id==='deck-1' && r.decks[0].name==='Unnamed deck' && r.cards[0].simplified==='' && r.cards[0].hsk===null && r.cards[0].tags.join('|')==='a|b' && r.cards[0].state.reps===0 && r.cards[0].state.ease===2.5 && Number.isFinite(r.cards[0].state.due) && r.cards[0].state.lastReview===null; })());
check('acceptParsed rejects shape-invalid state', acceptParsed({decks:[],cards:[{id:'c1'}],settings:{},log:[]})===null && acceptParsed({decks:[],cards:[],settings:{}})===null);
check('normalizeSettings clamps negative statsRange and newPerDay', (()=>{ const s={decks:[],cards:[],log:[],settings:{statsRange:-5,newPerDay:0}}; normalizeSettings(s); return s.settings.statsRange===14 && s.settings.newPerDay===20; })());
check('normalizeSettings floors fractional statsRange', (()=>{ const s={decks:[],cards:[],log:[],settings:{statsRange:2.7,newPerDay:3.9}}; normalizeSettings(s); return s.settings.statsRange===2 && s.settings.newPerDay===3; })());
check('loadSecondaryState reads secondary key', (()=>{ localStorage.setItem(LS_KEY+'-secondary',JSON.stringify({decks:[{id:'d1',name:'HSK 1'}],cards:[],settings:{},log:[]})); const r=loadSecondaryState(); return r && r.decks.length===1 && r.decks[0].name==='HSK 1'; })());
check('loadSecondaryState returns null for corrupt secondary', (()=>{ localStorage.setItem(LS_KEY+'-secondary','{invalid'); return loadSecondaryState()===null; })());
// Store IPC handlers: load the real main.js with a fake 'electron' module.
// The fake event accepts only the FIRST returnValue assignment, like Electron.
{
  const os=require('os');
  const path=require('path');
  const Module=require('module');
  const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'better-chinese-flashcards-store-'));
  const handlers={};
  const fakeElectron={
    app:{ getPath:()=>tempDir, whenReady:()=>new Promise(()=>{}), on:()=>{}, quit:()=>{}, requestSingleInstanceLock:()=>true },
    BrowserWindow:class{ static getAllWindows(){ return []; } },
    ipcMain:{ on:(channel,fn)=>{ handlers[channel]=fn; } },
    dialog:{ showErrorBox:()=>{} },
  };
  const originalLoad=Module._load;
  Module._load=function(request,parent,isMain){
    if(request==='electron') return fakeElectron;
    return originalLoad.apply(this,arguments);
  };
  try { require(path.join(__dirname,'..','main.js')); }
  finally { Module._load=originalLoad; }
  function makeEvent(){
    let value, assigned=false;
    const event={};
    Object.defineProperty(event,'returnValue',{
      get(){ return value; },
      set(v){ if(!assigned){ assigned=true; value=v; } },
    });
    return event;
  }
  function callStore(channel,payload){
    const event=makeEvent();
    handlers[channel](event,payload);
    return event.returnValue;
  }
  check('store:load with no file gives null', callStore('store:load')===null);
  const savedPayload=JSON.stringify({cards:[],settings:{}});
  check('store:save gives true', callStore('store:save',savedPayload)===true);
  check('store:load gives exactly saved text', callStore('store:load')===savedPayload);
  const fileBefore=fs.readFileSync(path.join(tempDir,'data.json'),'utf8');
  check('store:save invalid JSON gives false', callStore('store:save','{invalid')===false);
  check('store:save invalid JSON leaves file unchanged', fs.readFileSync(path.join(tempDir,'data.json'),'utf8')===fileBefore);
  const goodBak=JSON.stringify({cards:[{id:'c1'}],settings:{theme:'dark'}});
  fs.writeFileSync(path.join(tempDir,'data.json.bak'), goodBak, 'utf8');
  fs.writeFileSync(path.join(tempDir,'data.json'), '{invalid', 'utf8');
  check('damaged data.json with good .bak returns .bak text', callStore('store:load')===goodBak);
  check('damaged data.json restored from .bak', fs.readFileSync(path.join(tempDir,'data.json'),'utf8')===goodBak);
  check('damaged data.json preserved as corrupt file', fs.readdirSync(tempDir).some(f=>f.startsWith('data.json.corrupt-') && f.endsWith('.json')));
  fs.writeFileSync(path.join(tempDir,'data.json'), '{invalid', 'utf8');
  const nextPayload=JSON.stringify({cards:[{id:'c2'}],settings:{}});
  check('save after damaged data.json gives true', callStore('store:save', nextPayload)===true);
  check('save after damaged data.json does not replace .bak', fs.readFileSync(path.join(tempDir,'data.json.bak'),'utf8')===goodBak);
  check('save after damaged data.json writes new data', fs.readFileSync(path.join(tempDir,'data.json'),'utf8')===nextPayload);
  fs.rmSync(tempDir,{recursive:true,force:true});
}
check('isChineseVoice zh-CN and zh_TW only', isChineseVoice({lang:'zh-CN'}) && isChineseVoice({lang:'zh_TW'}) && !isChineseVoice({lang:'en-US'}) && !isChineseVoice({}));
check('scoreChineseVoice zh-CN beats zh-TW, local beats cloud', scoreChineseVoice({name:'Generic',lang:'zh-CN',localService:true}) > scoreChineseVoice({name:'Generic',lang:'zh-TW',localService:false}));
check('scoreChineseVoice Microsoft and named voices beat generic', scoreChineseVoice({name:'Microsoft Yaoyao',lang:'zh-CN',localService:true}) > scoreChineseVoice({name:'Generic',lang:'zh-CN',localService:true}));
check('scoreChineseVoice non-Chinese is 0', scoreChineseVoice({name:'Google',lang:'en-US'})===0);
check('pickChineseVoice picks best Mandarin over English', (()=>{ const voices=[{name:'English',lang:'en-US',localService:true},{name:'Google Mandarin',lang:'zh-CN',localService:false},{name:'Microsoft Ting',lang:'zh-CN',localService:true}]; return pickChineseVoice(voices,'')?.name==='Microsoft Ting'; })());
check('pickChineseVoice honours explicit preference', (()=>{ const voices=[{name:'Google Mandarin',lang:'zh-CN'},{name:'Microsoft Ting',lang:'zh-CN',localService:true}]; return pickChineseVoice(voices,'Google Mandarin')?.name==='Google Mandarin'; })());
check('pickChineseVoice returns null with no Mandarin', pickChineseVoice([{name:'English',lang:'en-US'}],'')===null && pickChineseVoice([],'')===null);
check('utteranceLangForVoice keeps voice lang, falls back by script', utteranceLangForVoice({lang:'zh-TW'},'simplified')==='zh-TW' && utteranceLangForVoice(null,'traditional')==='zh-TW' && utteranceLangForVoice(null,'simplified')==='zh-CN' && utteranceLangForVoice(null,'both')==='zh-CN');
check('clampVoiceRate clamps and defaults', clampVoiceRate(0.7)===0.7 && clampVoiceRate(2)===1.5 && clampVoiceRate(0.1)===0.5 && clampVoiceRate('x')===0.95);
check('pronounceTexts simplified + example', pronounceTexts({simplified:'你好',traditional:'你好',exampleZh:'你好吗？'},'simplified',true).join('|')==='你好|你好吗？');
check('pronounceTexts traditional without example', pronounceTexts({simplified:'会',traditional:'會',exampleZh:'我会。'},'traditional',false).join('|')==='會');
check('pronounceTexts skips missing example', pronounceTexts({simplified:'好',traditional:'好',exampleZh:''},'both',true).join('|')==='好');
check('normalizeSettings old save gets pronunciation defaults', (()=>{ const s={decks:[],cards:[],log:[],settings:{}}; normalizeSettings(s); return s.settings.voiceName==='' && s.settings.voiceRate===0.95 && s.settings.voiceIncludeExample===true; })());
check('normalizeSettings keeps explicit voice choice', (()=>{ const s={decks:[],cards:[],log:[],settings:{voiceName:'Microsoft Ting',voiceRate:0.7,voiceIncludeExample:false}}; normalizeSettings(s); return s.settings.voiceName==='Microsoft Ting' && s.settings.voiceRate===0.7 && s.settings.voiceIncludeExample===false; })());
check('normalizeSettings clamps bad voiceRate', (()=>{ const s={decks:[],cards:[],log:[],settings:{voiceRate:99}}; normalizeSettings(s); return s.settings.voiceRate===0.95; })());
(async()=>{
  const blob=buildXLSX([['simplified','meaning'],['你好','hello']]);
  const text=new TextDecoder().decode(await blob.arrayBuffer());
  check('xlsx rels content type correct', text.includes('application/vnd.openxmlformats-package.relationships+xml'));
  check('xlsx rels content type wrong absent', !text.includes('application/opentpackage+xml'));
  if(fails) process.exit(1);
  console.log('All tests passed');
})();
