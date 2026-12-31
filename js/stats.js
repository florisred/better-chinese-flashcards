// Stats: helpers, panels, controls.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
// ---------- Stats ----------
// Helpers
function escHtml(v){ return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function pct(n,d){ return d?Math.round(n/d*100)+'%':'—'; }
function avgOf(a){ return a.length?a.reduce((x,y)=>x+y,0)/a.length:0; }
function medianOf(a){ if(!a.length) return 0; const s=[...a].sort((x,y)=>x-y); const mid=Math.floor(s.length/2); return s.length%2 ? s[mid] : (s[mid-1]+s[mid])/2; }
function dayAgo(n){ const d=new Date(); d.setDate(d.getDate()-n); return d; }
function startOfToday(){ const d=new Date(); d.setHours(0,0,0,0); return d; }
function daysDiff(a,b){ return Math.round((a-b)/86400000); }
function kpi(label,value,sub){ return `<div class="kpi"><h2>${escHtml(label)}</h2><div class="big">${value}</div>${sub?`<div class="sub">${escHtml(sub)}</div>`:''}</div>`; }
function hbar(label,value,max,color,display){ return `<div class="hbar"><span class="lbl">${label}</span><div class="track"><div class="fill" style="width:${max?Math.round(value/max*100):0}%;background:${color}"></div></div><span class="val">${display!==undefined?display:value}</span></div>`; }
function cardList(cards,extra){ return `<ul class="card-list">${cards.map(c=>`<li><b>${escHtml(c.simplified)}</b> <span class="muted small">${escHtml(c.pinyin||'')} · ${escHtml(c.meaning)} · ${escHtml(deckName(c.deckId))}${extra?extra(c):''}</span></li>`).join('')}</ul>`; }
function emptyScope(){ return '<p class="muted">No cards in this scope yet.</p>'; }
function retentionInDays(n){ let r=0,c=0; for(let i=0;i<n;i++){ const e=state.log.find(x=>x.date===dayKey(dayAgo(i))); if(e){ r+=e.reviews; c+=e.correct; } } return r?{reviews:r,correct:c,pct:Math.round(c/r*100)}:{reviews:0,correct:0,pct:null}; }
function reviewedCards(cards){ return cards.filter(c=>c.state.lastReview); }

const STAT_PANELS=[
 {id:'overview',group:'Overview',title:'Overview',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const reviewed=cards.filter(c=>c.state.lastReview).length;
   const overdue=cards.filter(c=>c.state.reps>0&&c.state.due<startOfToday()).length;
   const reviewedOnly=cards.filter(c=>c.state.reps>0);
   return `<div class="stat-grid">
     ${kpi('Cards in scope',cards.length, d.scope==='all'?'all decks':'deck: '+escHtml(deckName(d.scope)))}
     ${kpi('Due now',cards.filter(isDue).length,'incl. new cards')}
     ${kpi('Overdue',overdue,'reviewed, due before today')}
     ${kpi('New',cards.filter(c=>c.state.reps===0).length, pct(cards.filter(c=>c.state.reps===0).length,cards.length)+' of cards')}
     ${kpi('Learning',cards.filter(c=>statusOf(c)==='learning').length)}
     ${kpi('In review',cards.filter(c=>statusOf(c)==='review').length)}
     ${kpi('Mastered (≥21d)',cards.filter(c=>c.state.interval>=21).length, pct(cards.filter(c=>c.state.interval>=21).length,cards.length)+' of cards')}
     ${kpi('Ever reviewed',reviewed, pct(reviewed,cards.length)+' of cards')}
     ${kpi('Avg repetitions',avgOf(cards.map(c=>c.state.reps)).toFixed(1))}
     ${kpi('Avg ease',reviewedOnly.length?avgOf(reviewedOnly.map(c=>c.state.ease)).toFixed(2):'—', reviewedOnly.length+' reviewed cards')}
     ${kpi('Avg interval (reviewed)',reviewedOnly.length?Math.round(avgOf(reviewedOnly.map(c=>c.state.interval)))+'d':'—')}
     ${kpi('Decks',state.decks.length, state.decks.filter(x=>x.archived).length+' archived')}
   </div>`; }},
 {id:'due',group:'Overview',title:'Due & workload forecast',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const now=new Date(), today=startOfToday();
   const dueR=cards.filter(c=>c.state.reps>0&&isDue(c));
   const bucket=(lo,hi)=>cards.filter(c=>c.state.reps>0&&daysDiff(new Date(c.state.due),today)>=lo&&daysDiff(new Date(c.state.due),today)<=hi).length;
   const next14=[]; for(let i=0;i<14;i++){ const dt=dayAgo(-i); next14.push({date:dayKey(dt),label:dt.toLocaleDateString('en-GB',{day:'numeric',month:'short'}),n:cards.filter(c=>c.state.reps>0&&dayKey(new Date(c.state.due))===dayKey(dt)).length}); }
   const max=Math.max(1,...next14.map(x=>x.n));
   const mostOverdue=cards.filter(c=>c.state.reps>0&&c.state.due<today).sort((a,b)=>a.state.due-b.state.due).slice(0,5);
   const future=cards.filter(c=>c.state.reps>0&&c.state.due>now).sort((a,b)=>a.state.due-b.state.due)[0];
   return `<div class="stat-grid">
     ${kpi('Overdue',cards.filter(c=>c.state.reps>0&&c.state.due<today).length)}
     ${kpi('Due today',cards.filter(c=>c.state.reps>0&&dayKey(new Date(c.state.due))===dayKey(new Date())).length)}
     ${kpi('Due in 1–3 days',bucket(1,3))} ${kpi('Due in 4–7 days',bucket(4,7))}
     ${kpi('Due in 8–30 days',bucket(8,30))} ${kpi('Due after 30 days',cards.filter(c=>c.state.reps>0&&daysDiff(new Date(c.state.due),today)>30).length)}
     ${kpi('Next due',future?fmtDue(future.state.due):'—', future?escHtml(future.simplified):'')}
     ${kpi('Est. queue today',dueR.length+Math.min(cards.filter(c=>c.state.reps===0).length,state.settings.newPerDay), dueR.length+' due + up to '+state.settings.newPerDay+' new')}
   </div>
   <p class="small" style="margin-top:14px"><b>Next 14 days</b> <span class="muted">(reviewed cards only)</span></p>
   <div class="chart">${next14.map(x=>`<div class="bar" title="${x.date}: ${x.n} due" style="height:${Math.max(4,(x.n/max)*100)}px"></div>`).join('')}</div>
   <p class="muted small">${next14.map(x=>x.label).join(' · ')}</p>
   ${mostOverdue.length?`<p class="small" style="margin-top:12px"><b>Most overdue</b></p>${cardList(mostOverdue,c=>` · due ${fmtDue(c.state.due)} · ${daysDiff(today,new Date(c.state.due))}d overdue`)}`:''}`;
 }},
 {id:'retention',group:'Performance',title:'Retention & grading',render(d){
   const total=state.log.reduce((a,x)=>a+x.reviews,0), correct=state.log.reduce((a,x)=>a+x.correct,0);
   const grades={again:0,hard:0,good:0,easy:0}; state.log.forEach(e=>{ grades.again+=e.again||0; grades.hard+=e.hard||0; grades.good+=e.good||0; grades.easy+=e.easy||0; });
   const gradeTotal=grades.again+grades.hard+grades.good+grades.easy;
   const w7=retentionInDays(7), w14=retentionInDays(14), w30=retentionInDays(30);
   const todayE=state.log.find(x=>x.date===todayStr());
   const best=[...state.log].sort((a,b)=>b.reviews-a.reviews)[0];
   return `<div class="stat-grid">
     ${kpi('Reviews (all time)',total)} ${kpi('Retention',total?pct(correct,total):'—','not Again')}
     ${kpi('Again rate',gradeTotal?pct(grades.again,gradeTotal):'—', gradeTotal?'from grade-level log':'legacy log only')}
     ${kpi('Last 7 days',w7.pct===null?'—':w7.pct+'%', w7.reviews+' reviews')}
     ${kpi('Last 14 days',w14.pct===null?'—':w14.pct+'%', w14.reviews+' reviews')}
     ${kpi('Last 30 days',w30.pct===null?'—':w30.pct+'%', w30.reviews+' reviews')}
     ${kpi('Today',todayE?todayE.reviews+' reviews':'0 reviews', todayE?pct(todayE.correct,todayE.reviews)+' retention':'')}
     ${kpi('Best day',best?best.reviews+' reviews':'—', best?best.date+' · '+pct(best.correct,best.reviews)+' retention':'')}
   </div>
   ${gradeTotal?`<p class="small" style="margin-top:14px"><b>Grade mix</b> <span class="muted">(days with grade-level logging only)</span></p>
     ${hbar('Again',grades.again,gradeTotal,'var(--again)',pct(grades.again,gradeTotal))}
     ${hbar('Hard',grades.hard,gradeTotal,'var(--hard)',pct(grades.hard,gradeTotal))}
     ${hbar('Good',grades.good,gradeTotal,'var(--good)',pct(grades.good,gradeTotal))}
     ${hbar('Easy',grades.easy,gradeTotal,'var(--easy)',pct(grades.easy,gradeTotal))}`
   :`<p class="stat-note">Grade mix (Again / Hard / Good / Easy) starts recording from now. Older log entries only kept reviews + non-Again counts, so an exact grade split for those days is not recoverable.</p>`}`;
 }},
 {id:'habits',group:'Performance',title:'Habits & streaks',render(d){
   const active=new Set(state.log.filter(x=>x.reviews>0).map(x=>x.date));
   let streak=0; while(active.has(dayKey(dayAgo(streak)))) streak++;
   const sorted=[...active].sort();
   let longest=0, run=0, prev=null;
   sorted.forEach(k=>{ if(prev&&daysDiff(new Date(k+'T12:00:00'),new Date(prev+'T12:00:00'))===1) run++; else run=1; longest=Math.max(longest,run); prev=k; });
   let gap=0; for(let i=1;i<sorted.length;i++) gap=Math.max(gap,daysDiff(new Date(sorted[i]+'T12:00:00'),new Date(sorted[i-1]+'T12:00:00')));
   const activeCounts=state.log.filter(x=>x.reviews>0).map(x=>x.reviews);
   const last30Active=[...Array(30)].filter((_,i)=>active.has(dayKey(dayAgo(i)))).length;
   const last=sorted[sorted.length-1];
   const last7=state.log.filter(x=>{ const dd=daysDiff(new Date(x.date+'T12:00:00'),new Date()); return dd>=0&&dd<7; }).reduce((a,x)=>a+x.reviews,0);
   const prev7=state.log.filter(x=>{ const dd=daysDiff(new Date(x.date+'T12:00:00'),new Date()); return dd>=7&&dd<14; }).reduce((a,x)=>a+x.reviews,0);
   const weeks=[0,1,2,3].map(w=>{ let r=0,c=0; for(let i=w*7;i<w*7+7;i++){ const e=state.log.find(x=>x.date===dayKey(dayAgo(i))); if(e){ r+=e.reviews; c+=e.correct; } } return {label:w===0?'This week':w===1?'Last week':'Week −'+w,reviews:r,pct:r?Math.round(c/r*100):null}; });
   return `<div class="stat-grid">
     ${kpi('Current streak',streak+'d', active.has(todayStr())?'reviewed today':'last review '+ (last||'—'))}
     ${kpi('Longest streak',longest+'d')}
     ${kpi('Active days',active.size)}
     ${kpi('Avg per active day',activeCounts.length?avgOf(activeCounts).toFixed(1):'—')}
     ${kpi('Median per active day',activeCounts.length?medianOf(activeCounts):'—')}
     ${kpi('Longest gap',sorted.length>1?gap+'d':'—','between active days')}
     ${kpi('Active in last 30d',last30Active+' / 30d', pct(last30Active,30))}
     ${kpi('Last 7 vs prior 7',last7+' vs '+prev7, last7>prev7?'↑ up':last7<prev7?'↓ down':'→ flat')}
   </div>
   <table class="stat-table" style="margin-top:12px"><thead><tr><th>Period</th><th>Reviews</th><th>Retention</th></tr></thead>
   <tbody>${weeks.map(w=>`<tr><td>${w.label}</td><td>${w.reviews}</td><td>${w.pct===null?'—':w.pct+'%'}</td></tr>`).join('')}</tbody></table>`;
 }},
 {id:'activity',group:'Overview',title:'Activity chart',render(d){
   const {days}=d;
   if(days.length>180){
     const byMonth={}; days.forEach(dy=>{ const e=d.logByDate.get(dy.date); const key=dy.date.slice(0,7); byMonth[key]=byMonth[key]||{reviews:0,correct:0}; if(e){ byMonth[key].reviews+=e.reviews; byMonth[key].correct+=e.correct; } });
     return `<p class="stat-note">Range is too long for a daily chart — showing monthly totals instead.</p>
       <table class="stat-table"><thead><tr><th>Month</th><th>Reviews</th><th>Retention</th></tr></thead>
       <tbody>${Object.keys(byMonth).sort().map(k=>`<tr><td>${k}</td><td>${byMonth[k].reviews}</td><td>${byMonth[k].reviews?pct(byMonth[k].correct,byMonth[k].reviews):'—'}</td></tr>`).join('')}</tbody></table>`;
   }
   const vals=days.map(dy=>d.logByDate.get(dy.date)?.reviews||0);
   const max=Math.max(1,...vals);
   const total=vals.reduce((a,b)=>a+b,0);
   let cor=0; days.forEach(dy=>{ const e=d.logByDate.get(dy.date); if(e) cor+=e.correct; });
   const bestI=vals.indexOf(Math.max(...vals));
   return `<div class="chart">${days.map((dy,i)=>`<div class="bar" title="${dy.date}: ${vals[i]} reviews, ${d.logByDate.get(dy.date)?.correct||0} not Again" style="height:${Math.max(4,(vals[i]/max)*100)}px"></div>`).join('')}</div>
   <p class="muted small">${days.map(x=>x.label).join(' · ')}</p>
   <div class="stat-grid" style="margin-top:12px">
     ${kpi('Reviews in range',total)} ${kpi('Avg / day',(total/days.length).toFixed(1))}
     ${kpi('Retention in range',total?pct(cor,total):'—')}
     ${kpi('Best day',bestI>=0?vals[bestI]+' reviews':'—', bestI>=0?days[bestI].date:'')}
     ${kpi('Zero-review days',vals.filter(v=>v===0).length)}
   </div>`;
 }},
 {id:'mastery',group:'Mastery',title:'Mastery funnel',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const counts={new:0,learning:0,review:0,mastered:0};
   cards.forEach(c=>counts[statusOf(c)]++);
   const repsBuckets=[['0',0],['1',1],['2',2],['3',3],['4',4],['5',5],['6+',6]];
   const repsHist=repsBuckets.map(([lab,lo])=>({lab,n:cards.filter(c=>lo===6?c.state.reps>=6:c.state.reps===lo).length}));
   const reviewed=cards.filter(c=>c.state.reps>0);
   const intHist=[['1d',c=>c.state.interval===1],['2–3d',c=>c.state.interval>=2&&c.state.interval<=3],['4–7d',c=>c.state.interval>=4&&c.state.interval<=7],['8–14d',c=>c.state.interval>=8&&c.state.interval<=14],['15–20d',c=>c.state.interval>=15&&c.state.interval<=20],['21d+',c=>c.state.interval>=21]].map(([lab,f])=>({lab,n:reviewed.filter(f).length}));
   const near=cards.filter(c=>c.state.reps>0&&c.state.interval>=14&&c.state.interval<21).sort((a,b)=>b.state.interval-a.state.interval).slice(0,8);
   return `<div class="stackbar" role="img" aria-label="Status breakdown">
     <span style="width:${pct(counts.new,cards.length).replace('%','')}%;background:#b7791f" title="New: ${counts.new}"></span>
     <span style="width:${pct(counts.learning,cards.length).replace('%','')}%;background:var(--again)" title="Learning: ${counts.learning}"></span>
     <span style="width:${pct(counts.review,cards.length).replace('%','')}%;background:var(--easy)" title="Review: ${counts.review}"></span>
     <span style="width:${pct(counts.mastered,cards.length).replace('%','')}%;background:var(--good)" title="Mastered: ${counts.mastered}"></span></div>
   <div class="stat-grid" style="margin-top:12px">
     ${kpi('New',counts.new,pct(counts.new,cards.length))} ${kpi('Learning',counts.learning,pct(counts.learning,cards.length))}
     ${kpi('In review',counts.review,pct(counts.review,cards.length))} ${kpi('Mastered',counts.mastered,pct(counts.mastered,cards.length))}
   </div>
   <p class="small" style="margin-top:14px"><b>Repetitions</b></p>
   ${repsHist.map(h=>hbar(h.lab+' reps',h.n,Math.max(1,...repsHist.map(x=>x.n)),'var(--accent2)')).join('')}
   <p class="small" style="margin-top:12px"><b>Current interval</b> <span class="muted">(reviewed cards)</span></p>
   ${intHist.map(h=>hbar(h.lab,h.n,Math.max(1,...intHist.map(x=>x.n)),'var(--easy)')).join('')}
   ${near.length?`<p class="small" style="margin-top:12px"><b>Near mastered</b> <span class="muted">(interval 14–20d; one Good ≈ ${ 'next interval = round(interval × ease)' })</span></p>${cardList(near,c=>` · interval ${c.state.interval}d · ease ${c.state.ease.toFixed(1)} · next Good ≈ ${Math.round(c.state.interval*c.state.ease)}d`)}`:''}`;
 }},
 {id:'difficulty',group:'Mastery',title:'Difficulty & lapses',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const reviewed=cards.filter(c=>c.state.reps>0);
   const easeHist=[['< 1.8',c=>c.state.ease<1.8],['1.8–2.2',c=>c.state.ease>=1.8&&c.state.ease<=2.2],['2.3–2.7',c=>c.state.ease>=2.3&&c.state.ease<=2.7],['2.8–3.0',c=>c.state.ease>=2.8]].map(([lab,f])=>({lab,n:reviewed.filter(f).length}));
   const lapsesTotal=cards.reduce((a,c)=>a+c.state.lapses,0);
   const lapsed=cards.filter(c=>c.state.lapses>0);
   const topLapses=cards.filter(c=>c.state.lapses>0).sort((a,b)=>b.state.lapses-a.state.lapses).slice(0,5);
   const lowEase=reviewed.filter(c=>c.state.ease<2.0).sort((a,b)=>a.state.ease-b.state.ease).slice(0,8);
   const fragile=reviewed.filter(c=>c.state.reps>=5&&c.state.interval<=3).sort((a,b)=>a.state.interval-b.state.interval).slice(0,8);
   return `<div class="stat-grid">
     ${kpi('Total lapses',lapsesTotal)} ${kpi('Cards ever lapsed',lapsed.length, pct(lapsed.length,cards.length)+' of cards')}
     ${kpi('Avg ease (reviewed)',reviewed.length?avgOf(reviewed.map(c=>c.state.ease)).toFixed(2):'—')}
     ${kpi('Low-ease cards',reviewed.filter(c=>c.state.ease<2.0).length,'ease < 2.0')}
     ${kpi('Fragile',fragile.length,'≥5 reps but interval ≤ 3d')}
   </div>
   <p class="small" style="margin-top:14px"><b>Ease distribution</b> <span class="muted">(reviewed cards)</span></p>
   ${easeHist.map(h=>hbar(h.lab,h.n,Math.max(1,...easeHist.map(x=>x.n)),'var(--hard)')).join('')}
   ${topLapses.length?`<p class="small" style="margin-top:12px"><b>Most lapses</b></p>${cardList(topLapses,c=>` · ${c.state.lapses} lapses · ease ${c.state.ease.toFixed(1)}`)}`:''}
   ${lowEase.length?`<p class="small" style="margin-top:12px"><b>Lowest ease</b></p>${cardList(lowEase,c=>` · ease ${c.state.ease.toFixed(1)} · ${c.state.reps} reps · ${c.state.lapses} lapses`)}`:''}
   ${fragile.length?`<p class="small" style="margin-top:12px"><b>High reps, short interval</b></p>${cardList(fragile,c=>` · ${c.state.reps} reps · interval ${c.state.interval}d`)}`:''}`;
 }},
 {id:'decks',group:'Decks & content',title:'Per-deck health',render(d){
   const decks=d.scope==='all'?state.decks:state.decks.filter(x=>x.id===d.scope);
   if(!decks.length) return emptyScope();
   const rows=decks.map(deck=>{
     const cs=state.cards.filter(c=>c.deckId===deck.id);
     const rev=cs.filter(c=>c.state.reps>0);
     return {deck,cs,rev,due:cs.filter(isDue).length,overdue:cs.filter(c=>c.state.reps>0&&c.state.due<startOfToday()).length,
       nw:cs.filter(c=>c.state.reps===0).length,mast:cs.filter(c=>c.state.interval>=21).length,
       lapses:cs.reduce((a,c)=>a+c.state.lapses,0),
       last:cs.filter(c=>c.state.lastReview).sort((a,b)=>b.state.lastReview-a.state.lastReview)[0]?.state.lastReview||null};
   }).sort((a,b)=>b.due-a.due);
   const largest=rows.sort((a,b)=>b.cs.length-a.cs.length)[0];
   const best=rows.filter(r=>r.cs.length>=5).sort((a,b)=>(b.mast/b.cs.length)-(a.mast/a.cs.length))[0];
   return `<table class="stat-table"><thead><tr><th>Deck</th><th>Cards</th><th>Due</th><th>Overdue</th><th>New</th><th>Mastered</th><th>Avg ease</th><th>Avg reps</th><th>Lapses</th><th>Deck due date</th><th>Last review</th></tr></thead>
   <tbody>${rows.map(r=>`<tr><td><b>${escHtml(r.deck.name)}</b>${r.deck.archived?' <span class="badge">archived</span>':''}</td><td>${r.cs.length}</td><td>${r.due}</td><td>${r.overdue}</td><td>${r.nw}</td><td>${pct(r.mast,r.cs.length)} (${r.mast})</td><td>${r.rev.length?r.rev.map(c=>c.state.ease).reduce((a,b)=>a+b,0)/r.rev.length:'—'}</td><td>${r.cs.length?avgOf(r.cs.map(c=>c.state.reps)).toFixed(1):'—'}</td><td>${r.lapses}</td><td>${escHtml(deckDueInfo(r.deck)?.text||'—')}</td><td>${r.last?fmtDue(r.last):'—'}</td></tr>`).join('')}</tbody></table>
   <p class="stat-note">Largest deck: ${largest?escHtml(largest.deck.name)+' ('+largest.cs.length+')':'—'} · Highest mastered share (≥5 cards): ${best?escHtml(best.deck.name)+' ('+pct(best.mast,best.cs.length)+')':'—'} · Most due: ${rows[0]?escHtml(rows[0].deck.name)+' ('+rows[0].due+')':'—'}.</p>`;
 }},
 {id:'hsk',group:'Mastery',title:'By HSK level',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const levels=[1,2,3,4,5,6,null].map(l=>{
     const cs=cards.filter(c=>c.hsk===l);
     const rev=cs.filter(c=>c.state.reps>0);
     return {label:l===null?'Unrated':'HSK '+l,cs,rev,due:cs.filter(isDue).length,mast:cs.filter(c=>c.state.interval>=21).length,lapses:cs.reduce((a,c)=>a+c.state.lapses,0)};
   });
   return `<table class="stat-table"><thead><tr><th>Level</th><th>Cards</th><th>Due</th><th>Mastered</th><th>Reviewed</th><th>Avg ease</th><th>Avg reps</th><th>Lapses</th></tr></thead>
   <tbody>${levels.map(l=>`<tr><td><b>${l.label}</b></td><td>${l.cs.length}</td><td>${l.due}</td><td>${pct(l.mast,l.cs.length)} (${l.mast})</td><td>${pct(l.rev.length,l.cs.length)}</td><td>${l.rev.length?avgOf(l.rev.map(c=>c.state.ease)).toFixed(2):'—'}</td><td>${l.cs.length?avgOf(l.cs.map(c=>c.state.reps)).toFixed(1):'—'}</td><td>${l.lapses}</td></tr>`).join('')}</tbody></table>
   <p class="stat-note">${levels.filter(l=>l.label!=='Unrated').reduce((a,l)=>a+l.cs.length,0)} of ${cards.length} cards have an HSK level.</p>`;
 }},
 {id:'content',group:'Decks & content',title:'Content completeness',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const checks=[['Has pinyin',c=>!!c.pinyin],['Has example sentence',c=>!!c.exampleZh],['Has tags',c=>c.tags.length>0],['Has notes',c=>!!c.notes],['Simplified ≠ Traditional',c=>c.simplified!==c.traditional],['Has HSK level',c=>!!c.hsk]];
   const noPy=cards.filter(c=>!c.pinyin).slice(0,8), noEx=cards.filter(c=>!c.exampleZh).slice(0,8);
   const dupS=new Set(); const seen={}; cards.forEach(c=>{ if(seen[c.simplified]) dupS.add(c.simplified); seen[c.simplified]=1; });
   const dupM=new Set(); const seenM={}; cards.forEach(c=>{ if(seenM[c.meaning]) dupM.add(c.meaning); seenM[c.meaning]=1; });
   const longest=[...cards].sort((a,b)=>b.simplified.length-a.simplified.length).slice(0,3);
   return `${checks.map(([lab,f])=>hbar(lab,cards.filter(f).length,cards.length,'var(--easy)',pct(cards.filter(f).length,cards.length))).join('')}
   <div class="stat-grid" style="margin-top:14px">
     ${kpi('Avg characters / card',avgOf(cards.map(c=>c.simplified.length)).toFixed(1))}
     ${kpi('Single-character cards',cards.filter(c=>c.simplified.length===1).length, pct(cards.filter(c=>c.simplified.length===1).length,cards.length))}
     ${kpi('Duplicate simplified',dupS.size, dupS.size?'examples: '+[...dupS].slice(0,3).join(', '):'none')}
     ${kpi('Duplicate meanings',dupM.size, dupM.size?'examples: '+[...dupM].slice(0,3).join(', '):'none')}
     ${kpi('Total tags used',cards.reduce((a,c)=>a+c.tags.length,0))}
   </div>
   ${longest.length?`<p class="small" style="margin-top:12px"><b>Longest entries</b></p>${cardList(longest,c=>` · ${c.simplified.length} chars`)}`:''}
   ${noPy.length?`<p class="small" style="margin-top:12px"><b>Missing pinyin</b></p>${cardList(noPy)}`:''}
   ${noEx.length?`<p class="small" style="margin-top:12px"><b>Missing example sentence</b></p>${cardList(noEx)}`:''}`;
 }},
 {id:'language',group:'Decks & content',title:'Language insights',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const freq={}; cards.forEach(c=>[...c.simplified].forEach(ch=>freq[ch]=(freq[ch]||0)+1));
   const topChars=Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,12);
   const tones={'ā':1,'á':2,'ǎ':3,'à':4,'ē':1,'é':2,'ě':3,'è':4,'ī':1,'í':2,'ǐ':3,'ì':4,'ō':1,'ó':2,'ǒ':3,'ò':4,'ū':1,'ú':2,'ǔ':3,'ù':4,'ǖ':1,'ǘ':2,'ǚ':3,'Ǜ':4};
   const toneCounts=[0,0,0,0,0]; let syllables=0;
   cards.forEach(c=>{ (c.pinyin||'').split(/\s+/).filter(Boolean).forEach(sy=>{ syllables++; let t=0; [...sy].forEach(ch=>{ if(tones[ch]) t=tones[ch]; }); toneCounts[t? t-1 : 4]++; }); }); // unmarked syllables are counted separately — they may be tone 1 or neutral
   const tagFreq={}; cards.forEach(c=>c.tags.forEach(t=>tagFreq[t]=(tagFreq[t]||0)+1));
   const topTags=Object.entries(tagFreq).sort((a,b)=>b[1]-a[1]).slice(0,8);
   return `<p class="small"><b>Most frequent characters</b> <span class="muted">(${Object.keys(freq).length} distinct characters)</span></p>
   ${topChars.map(([ch,n])=>hbar(escHtml(ch),n,topChars[0][1],'var(--accent2)')).join('')}
   <p class="small" style="margin-top:14px"><b>Pinyin tones</b> <span class="muted">(${syllables} syllables)</span></p>
   ${['Tone 1','Tone 2','Tone 3','Tone 4','Unmarked'].map((lab,i)=>hbar(lab,toneCounts[i],Math.max(1,...toneCounts),'var(--easy)', toneCounts[i]+' ('+pct(toneCounts[i],syllables)+')')).join('')}
   <p class="small muted">“Unmarked” syllables have no tone mark — they may be tone 1 or neutral tone; they are not counted as neutral.</p>
   <div class="stat-grid" style="margin-top:14px">
     ${kpi('Avg syllables / card',syllables?avgOf(cards.filter(c=>c.pinyin).map(c=>c.pinyin.split(/\s+/).filter(Boolean).length)).toFixed(1):'—')}
     ${kpi('Cards with pinyin',cards.filter(c=>c.pinyin).length, pct(cards.filter(c=>c.pinyin).length,cards.length))}
     ${kpi('Cards with tone marks',cards.filter(c=>/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǛ]/.test(c.pinyin||'')).length)}
   </div>
   ${topTags.length?`<p class="small" style="margin-top:12px"><b>Most used tags</b></p>${topTags.map(([t,n])=>hbar(escHtml(t),n,topTags[0][1],'var(--hard)')).join('')}`:''}`;
 }},
 {id:'sessions',group:'Performance',title:'Sessions',render(d){
   const sess=state.sessions;
   if(!sess.length) return `<div class="stat-grid">${kpi('Current session',state.session.done+' / '+state.session.total, state.session.total?pct(state.session.correct,state.session.total)+' not Again':'no queue yet')}</div>
     <p class="stat-note">Completed sessions are recorded from now on (one entry per finished queue). Earlier sessions were not stored, so no history can be shown for them.</p>`;
   const last12=[...sess].slice(-12).reverse();
   return `<div class="stat-grid">
     ${kpi('Sessions recorded',sess.length)}
     ${kpi('Avg session size',avgOf(sess.map(s=>s.total)).toFixed(1))}
     ${kpi('Avg accuracy',pct(sess.reduce((a,s)=>a+s.correct,0),sess.reduce((a,s)=>a+s.total,0)),'not Again')}
     ${kpi('Largest session',Math.max(...sess.map(s=>s.total))+' cards')}
     ${kpi('Best session',Math.max(...sess.map(s=>s.correct))+' not Again')}
     ${kpi('Current session',state.session.done+' / '+state.session.total)}
   </div>
   <table class="stat-table" style="margin-top:12px"><thead><tr><th>Date</th><th>Reviewed</th><th>Not Again</th><th>Accuracy</th></tr></thead>
   <tbody>${last12.map(s=>`<tr><td>${s.date}</td><td>${s.done} / ${s.total}</td><td>${s.correct}</td><td>${pct(s.correct,s.total)}</td></tr>`).join('')}</tbody></table>`;
 }},
 {id:'growth',group:'Decks & content',title:'Collection growth',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const added7=cards.filter(c=>daysDiff(new Date(c.createdAt),new Date())<=7).length;
   const added30=cards.filter(c=>daysDiff(new Date(c.createdAt),new Date())<=30).length;
   const oldest=[...cards].sort((a,b)=>a.createdAt-b.createdAt)[0];
   const dayCounts={}; cards.forEach(c=>{ const k=dayKey(new Date(c.createdAt)); dayCounts[k]=(dayCounts[k]||0)+1; });
   const topDay=Object.entries(dayCounts).sort((a,b)=>b[1]-a[1])[0];
   const months={}; for(let i=5;i>=0;i--){ const dt=new Date(); dt.setDate(1); dt.setMonth(dt.getMonth()-i); const key=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0'); months[key]=cards.filter(c=>dayKey(new Date(c.createdAt)).slice(0,7)===key).length; }
   return `<div class="stat-grid">
     ${kpi('Added last 7 days',added7)} ${kpi('Added last 30 days',added30)}
     ${kpi('Oldest card',oldest?escHtml(oldest.simplified):'—', oldest?daysDiff(new Date(),new Date(oldest.createdAt))+' days old':'')}
     ${kpi('Cards per creation day (max)',topDay?topDay[1]:'—', topDay?topDay[0]:'')}
   </div>
   <table class="stat-table" style="margin-top:12px"><thead><tr><th>Month</th><th>Cards added</th></tr></thead>
   <tbody>${Object.entries(months).map(([k,n])=>`<tr><td>${k}</td><td>${n}</td></tr>`).join('')}</tbody></table>
   ${topDay&&topDay[1]>=cards.length/2?`<p class="stat-note">${topDay[1]} of ${cards.length} cards share one creation day (${topDay[0]}) — likely a seed/import batch, so monthly growth for that batch is not meaningful.</p>`:''}`;
 }},
 {id:'attention',group:'Action',title:'Needs attention',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const today=startOfToday();
   const overdue7=cards.filter(c=>c.state.reps>0&&daysDiff(today,new Date(c.state.due))>7).sort((a,b)=>a.state.due-b.state.due).slice(0,5);
   const lapsy=cards.filter(c=>c.state.lapses>=3).sort((a,b)=>b.state.lapses-a.state.lapses).slice(0,5);
   const lowEase=cards.filter(c=>c.state.reps>0&&c.state.ease<=1.5).sort((a,b)=>a.state.ease-b.state.ease).slice(0,5);
   const never=cards.filter(c=>!c.state.lastReview).sort((a,b)=>a.createdAt-b.createdAt).slice(0,5);
   const dueToday=cards.filter(c=>c.state.reps>0&&dayKey(new Date(c.state.due))===dayKey(new Date())).sort((a,b)=>a.state.due-b.state.due).slice(0,5);
   const group=(title,list,extra)=>list.length?`<p class="small" style="margin-top:12px"><b>${title}</b></p>${cardList(list,extra)}`:'';
   return group('Overdue by > 7 days',overdue7,c=>` · due ${fmtDue(c.state.due)}`)+group('3+ lapses',lapsy,c=>` · ${c.state.lapses} lapses`)+group('Ease ≤ 1.5',lowEase,c=>` · ease ${c.state.ease.toFixed(1)}`)+group('Never reviewed (oldest first)',never)+group('Due today',dueToday)
     || '<p class="muted">Nothing flagged — no overdue, lapse-heavy, low-ease, unreviewed or due-today cards in this scope.</p>';
 }},
 {id:'forecasts',group:'Action',title:'Mastery forecast',render(d){
   const {cards}=d; if(!cards.length) return emptyScope();
   const inReview=cards.filter(c=>c.state.reps>0&&c.state.interval<21);
   const crosses=inReview.filter(c=>Math.round(c.state.interval*c.state.ease)>=21).length;
   const dueIn=(n)=>cards.filter(c=>c.state.reps>0&&c.state.due<=new Date(Date.now()+n*86400000)).length;
   const newCount=cards.filter(c=>c.state.reps===0).length;
   const daysAtCap=state.settings.newPerDay?Math.ceil(newCount/state.settings.newPerDay):'—';
   return `<div class="stat-grid">
     ${kpi('In review (<21d)',inReview.length)}
     ${kpi('Master in one Good',crosses, 'next interval ≥ 21d')}
     ${kpi('Need ≥ 2 more reviews',inReview.length-crosses)}
     ${kpi('Due within 7 days',dueIn(7), 'incl. overdue')}
     ${kpi('Due within 30 days',dueIn(30), 'incl. overdue')}
     ${kpi('New cards left',newCount, '≈ '+daysAtCap+' days at '+state.settings.newPerDay+'/day')}
     ${kpi('Est. queue, next 7d',dueIn(7)+Math.min(newCount,state.settings.newPerDay*7), 'due + new cap')}
   </div>
   <p class="stat-note">Estimates assume a Good grade (next interval ≈ round(current interval × ease)) and the current new-per-day cap. Hard / Again reviews will change the picture.</p>`;
 }},
];

let statsWired=false;
function wireStatsControls(){
  if(statsWired) return; statsWired=true;
  document.getElementById('statsScope').addEventListener('change',e=>{ state.settings.statsScope=e.target.value; save(); renderStats(); });
  document.getElementById('statsRange').addEventListener('change',e=>{ state.settings.statsRange=parseInt(e.target.value)||14; save(); renderStats(); });
  document.getElementById('statsShowAll').addEventListener('click',()=>{ state.settings.statsPanels=null; save(); renderStats(); });
  document.getElementById('statsEssentials').addEventListener('click',()=>{ state.settings.statsPanels=['overview','due','retention','habits','decks','attention']; save(); renderStats(); });
  document.getElementById('statsHideAll').addEventListener('click',()=>{ state.settings.statsPanels=[]; save(); renderStats(); });
}
function renderStats(){
  wireStatsControls();
  let scope=state.settings.statsScope||'all';
  if(scope!=='all'&&!state.decks.some(x=>x.id===scope)) scope='all';
  state.settings.statsScope=scope;
  const cards=scope==='all'?state.cards:state.cards.filter(c=>c.deckId===scope);
  const range=state.settings.statsRange||14;
  const days=[];
  if(range===0){
    const first=[...state.log].filter(x=>x.reviews>0).map(x=>x.date).sort()[0];
    if(!first) document.getElementById('statsNote').textContent='No review history yet — “All time” falls back to the last 30 days until reviews are recorded. Card-based panels follow the deck scope. Review-log panels are recorded globally, not per deck.';
    const start=first?new Date(first+'T12:00:00'):dayAgo(29);
    const n=Math.max(1,Math.round((new Date()-start)/86400000)+1);
    for(let i=n-1;i>=0;i--){ const dt=dayAgo(i); days.push({date:dayKey(dt),label:dt.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}); }
  } else {
    for(let i=range-1;i>=0;i--){ const dt=dayAgo(i); days.push({date:dayKey(dt),label:dt.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}); }
  }
  const logByDate=new Map(state.log.map(e=>[e.date,e]));
  const scopeEl=document.getElementById('statsScope');
  const opts=[`<option value="all"${scope==='all'?' selected':''}>All decks</option>`].concat(state.decks.map(deck=>`<option value="${deck.id}"${scope===deck.id?' selected':''}>${escHtml(deck.name)}${deck.archived?' (archived)':''}</option>`));
  if(scopeEl.innerHTML!==opts.join('')) scopeEl.innerHTML=opts.join('');
  const rangeEl=document.getElementById('statsRange');
  if(rangeEl.value!==String(range)) rangeEl.value=String(range);
  const visible=state.settings.statsPanels===null?STAT_PANELS.map(p=>p.id):state.settings.statsPanels;
  const picker=document.getElementById('statsPicker');
  const groups=[...new Set(STAT_PANELS.map(p=>p.group))];
  picker.innerHTML=groups.map(g=>`<div><h3>${g}</h3>${STAT_PANELS.filter(p=>p.group===g).map(p=>`<label><input type="checkbox" data-stat-panel="${p.id}" ${visible.includes(p.id)?'checked':''}> ${p.title}</label>`).join('')}</div>`).join('');
  picker.querySelectorAll('[data-stat-panel]').forEach(cb=>cb.addEventListener('change',()=>{
    const on=[...picker.querySelectorAll('[data-stat-panel]:checked')].map(x=>x.dataset.statPanel);
    state.settings.statsPanels=on; save(); renderStats();
  }));
  const d={cards,scope,range,days,logByDate};
  document.getElementById('statsPanels').innerHTML=STAT_PANELS.filter(p=>visible.includes(p.id))
    .map(p=>`<div class="cardbox"><h2>${p.title}</h2>${p.render(d)}</div>`).join('')
    || '<div class="cardbox"><h2>No panels selected</h2><p class="muted">Tick a panel above (or use “Show all”) to see stats.</p></div>';
}

