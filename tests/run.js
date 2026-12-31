// Extract pure functions from index.html and test them in Node (no deps).
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function extract(name){
  const start=html.indexOf(`function ${name}(`);
  if(start<0) throw new Error('missing '+name);
  const i=html.indexOf('{',start); let depth=0,end=-1;
  for(let j=i;j<html.length;j++){ if(html[j]==='{')depth++; else if(html[j]==='}'){depth--; if(depth===0){end=j+1;break;}} }
  return html.slice(start,end);
}
const aliases=(()=>{ const s=html.indexOf('const XLSX_ALIASES='), e=html.indexOf('};',s)+2; return html.slice(s,e); })();
const src=[aliases,extract('nextInterval'),extract('medianOf'),extract('parseCSV'),extract('isSafeId'),extract('validImportedState'),extract('colLetter'),extract('rowsToCards')].join('\n');
const factory=new Function(src+'; return {nextInterval,medianOf,parseCSV,isSafeId,validImportedState,colLetter,rowsToCards};');
const {nextInterval,medianOf,parseCSV,isSafeId,validImportedState,colLetter,rowsToCards}=factory();
let fails=0;
function check(name,cond){ if(!cond){ fails++; console.error('FAIL',name); } else console.log('ok',name); }
check('again new =1', nextInterval({state:{reps:0,interval:0,ease:2.5}},'again')===1);
check('good new =1', nextInterval({state:{reps:0,interval:0,ease:2.5}},'good')===1);
check('easy new =4', nextInterval({state:{reps:0,interval:0,ease:2.5}},'easy')===4);
check('hard grows', nextInterval({state:{reps:2,interval:10,ease:2.5}},'hard')>10);
check('good keeps', nextInterval({state:{reps:2,interval:10,ease:2.5}},'good')>=10);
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
check('safe id', isSafeId('abc-1_2') && !isSafeId('x"<script>') && !isSafeId(''));
check('valid state', validImportedState({reps:1,ease:2.5,interval:3,due:1,lapses:0}) && !validImportedState({reps:'x',ease:2,interval:1,due:1,lapses:0}));
check('colLetter AA', colLetter(26)==='AA' && colLetter(0)==='A');
if(fails) process.exit(1);
console.log('All tests passed');
