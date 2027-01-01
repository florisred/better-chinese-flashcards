// Excel: hand-written ZIP/XML reader + writer, no dependencies.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Excel (.xlsx): minimal ZIP/XML reader + writer, no dependencies ----------
function xmlEscape(v){ return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function crc32(data){ let table=[]; for(let i=0;i<256;i++){ let c=i; for(let k=0;k<8;k++) c=c&1?(0xEDB88320^(c>>>1)):(c>>>1); table[i]=c>>>0; } let crc=0xFFFFFFFF; for(let i=0;i<data.length;i++) crc=table[(crc^data[i])&0xFF]^(crc>>>8); return (crc^0xFFFFFFFF)>>>0; }
function zipStore(files){
  const enc=new TextEncoder(); const chunks=[]; let offset=0; const central=[];
  for(const [name,content] of files){
    const nameBytes=enc.encode(name); const data=typeof content==='string'?enc.encode(content):content;
    const crc=crc32(data);
    const local=new DataView(new ArrayBuffer(30)); local.setUint32(0,0x04034b50,true); local.setUint16(4,20,true); local.setUint16(6,0,true); local.setUint16(8,0,true);
    local.setUint16(10,0,true); local.setUint16(12,0,true); local.setUint32(14,crc,true); local.setUint32(18,data.length,true); local.setUint32(22,data.length,true); local.setUint16(26,nameBytes.length,true); local.setUint16(28,0,true);
    chunks.push(new Uint8Array(local.buffer),nameBytes,data);
    central.push({nameBytes,crc,size:data.length,offset});
    offset+=30+nameBytes.length+data.length;
  }
  const centralChunks=[]; let centralSize=0;
  for(const c of central){ const h=new DataView(new ArrayBuffer(46)); h.setUint32(0,0x02014b50,true); h.setUint16(4,20,true); h.setUint16(6,20,true); h.setUint16(8,0,true); h.setUint16(10,0,true); h.setUint16(12,0,true); h.setUint16(14,0,true); h.setUint32(16,c.crc,true); h.setUint32(20,c.size,true); h.setUint32(24,c.size,true); h.setUint16(28,c.nameBytes.length,true); h.setUint16(30,0,true); h.setUint16(32,0,true); h.setUint16(34,0,true); h.setUint32(36,0,true); h.setUint32(42,c.offset,true);
    centralChunks.push(new Uint8Array(h.buffer),c.nameBytes); centralSize+=46+c.nameBytes.length; }
  const end=new DataView(new ArrayBuffer(22)); end.setUint32(0,0x06054b50,true); end.setUint16(4,0,true); end.setUint16(6,0,true); end.setUint16(8,central.length,true); end.setUint16(10,central.length,true); end.setUint32(12,centralSize,true); end.setUint32(16,offset,true); end.setUint16(20,0,true);
  return new Blob([...chunks,...centralChunks,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function colLetter(i){ let s=''; i++; while(i>0){ const m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; }
function xlsxCell(v,ref){ if(typeof v==='number') return `<c r="${ref}"><v>${v}</v></c>`; return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(v)}</t></is></c>`; }
function buildXLSX(rows){
  const sheetXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((x,j)=>xlsxCell(x,colLetter(j)+(i+1))).join('')}</row>`).join('')}</sheetData></worksheet>`;
  return zipStore([
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheets><sheet name="Flashcards" sheetId="1" r:id="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml',sheetXml],
  ]);
}
function toXLSXRows(cards,cols){
  return [cols].concat(cards.map(c=>cardRowValues(c,cols)));
}
function downloadBlob(name,blob){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),500); }
document.getElementById('exportXlsx').addEventListener('click',()=>doExport('xlsx'));
document.getElementById('sampleXlsx').addEventListener('click',()=>downloadBlob('sample.xlsx',buildXLSX([
  ['simplified','traditional','pinyin','meaning','deck','hsk','tags','example_zh','example_en','notes'],
  ['你好','你好','nǐ hǎo','hello','HSK 1',1,'greeting','你好吗？','How are you?',''],
  ['谢谢','謝謝','xièxie','thank you','Common phrases',1,'greeting','谢谢你！','Thank you!',''],
])));
async function readZip(buf){
  const view=new DataView(buf); let eocd=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65536);i--){ if(view.getUint32(i,true)===0x06054b50){ eocd=i; break; } }
  if(eocd<0) throw new Error('Not a ZIP (.xlsx) file');
  const count=view.getUint16(eocd+10,true), cdOff=view.getUint32(eocd+16,true);
  const entries={}; let p=cdOff;
  for(let n=0;n<count;n++){
    if(view.getUint32(p,true)!==0x02014b50) break;
    const method=view.getUint16(p+10,true), compSize=view.getUint32(p+20,true), nameLen=view.getUint16(p+28,true), extraLen=view.getUint16(p+30,true), commentLen=view.getUint16(p+32,true), localOff=view.getUint32(p+42,true);
    const name=new TextDecoder().decode(new Uint8Array(buf, p+46, nameLen));
    const localNameLen=view.getUint16(localOff+26,true), localExtraLen=view.getUint16(localOff+28,true);
    const start=localOff+30+localNameLen+localExtraLen;
    let data;
    if(method===0) data=new Uint8Array(buf,start,compSize);
    else if(method===8){
      if(!window.DecompressionStream) throw new Error('DecompressionStream not supported in this browser');
      const stream=new Blob([new Uint8Array(buf,start,compSize)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      const parts=[]; let total=0;
      for await (const chunk of stream){ parts.push(chunk); total+=chunk.length; }
      data=new Uint8Array(total); let off=0; for(const p of parts){ data.set(p,off); off+=p.length; }
    } else throw new Error('Unsupported ZIP compression method '+method);
    entries[name]=data; p+=46+nameLen+extraLen+commentLen;
  }
  return entries;
}
function textFromTNodes(tNodes){
  return [...tNodes].filter(t=>!(typeof t.closest==='function' && t.closest('rPh'))).map(t=>t.textContent ?? '').join('');
}
function rowFromCells(cells){
  const row=[]; let nextIndex=0;
  for(const cell of cells){
    const ref=cell?.ref||'';
    const letters=ref.replace(/[0-9]+$/,'');
    let index;
    if(letters){
      let n=0; for(const ch of letters) n=n*26+(ch.charCodeAt(0)-64);
      index=n-1;
    } else {
      index=nextIndex;
    }
    while(row.length<=index) row.push('');
    row[index]=cell?.value ?? '';
    nextIndex=index+1;
  }
  return row;
}
function parseSheetXML(xmlText,shared){
  const doc=new DOMParser().parseFromString(xmlText,'application/xml');
  return [...doc.querySelectorAll('row')].map(row=>{
    const entries=[...row.querySelectorAll('c')].map(c=>{
      const ref=c.getAttribute('r')||'';
      let val='';
      if(c.getAttribute('t')==='s'){ const v=c.querySelector('v'); val=shared[parseInt(v?.textContent||'-1')]||''; }
      else if(c.getAttribute('t')==='inlineStr'){ val=textFromTNodes(c.querySelectorAll('t')); }
      else { const v=c.querySelector('v'); val=v?v.textContent:''; const is=c.querySelector('is'); if(is) val=textFromTNodes(is.querySelectorAll('t')); }
      return {ref,value:val};
    });
    return rowFromCells(entries);
  });
}
const XLSX_ALIASES={
  simplified:['simplified','vereenvoudigd','chinese','simplified chinese','simplified characters','simplified (chinese)','simp','simp.','hanzi','hanzi (simplified)'],
  traditional:['traditional','traditioneel','traditional chinese','traditional characters','trad','trad.','hanzi (traditional)'],
  pinyin:['pinyin','pin yin','pin','拼音'],
  meaning:['meaning','english','engels','translation','vertaling','english meaning','betekenis','definition'],
  deck:['deck','map','mapje','folder','deck name','mapnaam'],
  hsk:['hsk','hsk level','level'],
  tags:['tags','tag','labels'],
  example_zh:['example_zh','example chinese','example','example sentence','voorbeeld','voorbeeld (chinees)','voorbeeld (chinese)'],
  example_en:['example_en','example english','example english sentence','voorbeeld (engels)','voorbeeld (english)'],
  notes:['notes','note','notities','opmerking','opmerkingen'],
};
function rowsToCards(rows){
  if(!rows.length) return [];
  const head=rows[0].map(h=>String(h||'').trim().toLowerCase());
  const idx={}; let headerMatches=0;
  head.forEach((h,i)=>{ for(const [key,aliases] of Object.entries(XLSX_ALIASES)){ if(aliases.includes(h)){ headerMatches++; if(idx[key]===undefined) idx[key]=i; break; } } });
  const hasHeader=headerMatches>=2;
  const start=hasHeader?1:0;
  const trimVal=v=>String(v??'').trim();
  const get=(r,key)=>{ const i=idx[key]; return i===undefined?'':trimVal(r[i]); };
  const positional=r=>({simplified:trimVal(r[0]),traditional:trimVal(r[1]),pinyin:trimVal(r[2]),meaning:trimVal(r[3]),deck:trimVal(r[4]),hsk:trimVal(r[5]),tags:trimVal(r[6]),example_zh:trimVal(r[7]),example_en:trimVal(r[8]),notes:trimVal(r[9])});
  return rows.slice(start).filter(r=>r.some(v=>String(v||'').trim())).map(r=> hasHeader?{simplified:get(r,'simplified'),traditional:get(r,'traditional'),pinyin:get(r,'pinyin'),meaning:get(r,'meaning'),deck:get(r,'deck'),hsk:get(r,'hsk'),tags:get(r,'tags'),example_zh:get(r,'example_zh'),example_en:get(r,'example_en'),notes:get(r,'notes')} : positional(r));
}
async function parseXLSX(buffer){
  const entries=await readZip(buffer);
  let shared=[];
  if(entries['xl/sharedStrings.xml']){ const d=new DOMParser().parseFromString(new TextDecoder().decode(entries['xl/sharedStrings.xml']),'application/xml'); shared=[...d.querySelectorAll('si')].map(si=>textFromTNodes(si.querySelectorAll('t'))); }
  const sheetNames=Object.keys(entries).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/sheet(\d+)/)[1])-parseInt(b.match(/sheet(\d+)/)[1]));
  if(!sheetNames.length) throw new Error('No worksheet found in this .xlsx file');
  // Every sheet is imported (each sheet's first row is treated as its header).
  return sheetNames.flatMap(n=>rowsToCards(parseSheetXML(new TextDecoder().decode(entries[n]),shared)));
}
document.getElementById('previewXlsx').addEventListener('click',async()=>{
  const msg=document.getElementById('xlsxMsg'); const f=document.getElementById('xlsxFile').files?.[0];
  if(!f){ msg.textContent='Choose an .xlsx file first.'; return; }
  try{ const list=await parseXLSX(await f.arrayBuffer());
    if(!list.length){ msg.textContent='No cards found in this .xlsx file.'; return; }
    pendingImport={format:'xlsx',list,decksMeta:[]};
    renderImportPreview('xlsx',list,[],msg);
  }catch(e){ msg.textContent='Excel import failed: '+e.message; }
});
document.getElementById('importXlsx').addEventListener('click',()=>importSelected('xlsx'));
document.getElementById('themeBtn').addEventListener('click',()=>{ state.settings.theme=state.settings.theme==='dark'?'light':'dark'; save(); document.body.classList.toggle('dark',state.settings.theme==='dark'); document.getElementById('themeBtn').textContent=state.settings.theme==='dark'?'Light mode':'Dark mode'; });

