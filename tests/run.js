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
const src=[aliases,seedFixes,extract('isNew'),extract('nextInterval'),extract('medianOf'),extract('detectCSVDelimiter'),extract('parseCSV'),extract('isSafeId'),extract('validImportedState'),extract('importFormatMatches'),extract('validateBackup'),extract('colLetter'),extract('rowsToCards'),extract('rowFromCells'),extract('textFromTNodes'),extract('parseDeckDueDate'),extract('deckDueInfo'),extract('fixSeedPinyin'),extract('remainingNewCards'),extract('xmlEscape'),extract('crc32'),extract('zipStore'),extract('xlsxCell'),extract('buildXLSX')].join('\n');
const factory=new Function(src+'; return {isNew,nextInterval,medianOf,detectCSVDelimiter,parseCSV,isSafeId,validImportedState,importFormatMatches,validateBackup,colLetter,rowsToCards,rowFromCells,textFromTNodes,parseDeckDueDate,deckDueInfo,fixSeedPinyin,remainingNewCards,buildXLSX};');
const {isNew,nextInterval,medianOf,detectCSVDelimiter,parseCSV,isSafeId,validImportedState,importFormatMatches,validateBackup,colLetter,rowsToCards,rowFromCells,textFromTNodes,parseDeckDueDate,deckDueInfo,fixSeedPinyin,remainingNewCards,buildXLSX}=factory();
let fails=0;
function check(name,cond){ if(!cond){ fails++; console.error('FAIL',name); } else console.log('ok',name); }
check('isNew never studied', isNew({state:{reps:0,lapses:0}}));
check('isNew failed once', !isNew({state:{reps:0,lapses:1}}));
check('isNew reviewed', !isNew({state:{reps:1,lapses:0}}));
check('remainingNewCards none used', remainingNewCards(20,0)===20);
check('remainingNewCards some used', remainingNewCards(20,5)===15);
check('remainingNewCards limit reached', remainingNewCards(20,20)===0);
check('remainingNewCards limit lowered below used', remainingNewCards(10,20)===0);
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
// Store IPC handlers: load the real main.js with a fake 'electron' module.
// The fake event accepts only the FIRST returnValue assignment, like Electron.
{
  const os=require('os');
  const path=require('path');
  const Module=require('module');
  const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'better-chinese-flashcards-store-'));
  const handlers={};
  const fakeElectron={
    app:{ getPath:()=>tempDir, whenReady:()=>new Promise(()=>{}), on:()=>{}, quit:()=>{} },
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
  fs.rmSync(tempDir,{recursive:true,force:true});
}
(async()=>{
  const blob=buildXLSX([['simplified','meaning'],['你好','hello']]);
  const text=new TextDecoder().decode(await blob.arrayBuffer());
  check('xlsx rels content type correct', text.includes('application/vnd.openxmlformats-package.relationships+xml'));
  check('xlsx rels content type wrong absent', !text.includes('application/opentpackage+xml'));
  if(fails) process.exit(1);
  console.log('All tests passed');
})();
