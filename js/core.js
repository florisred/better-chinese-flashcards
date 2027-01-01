// Core: seeds, settings, load/save, navigation, deck selection, scheduling.
// Classic script: shares the global scope with the other js/ files; load order is the order in index.html.
const LS_KEY='better-chinese-flashcards-v1';
const uid=()=> 'c_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
function dayKey(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
const todayStr=()=>dayKey(new Date());
function fmtDue(ts){ if(!ts) return '—'; const d=new Date(ts); return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); }
function isNew(c){ return c.state.reps===0 && !c.state.lapses; }
function statusOf(c){ if(isNew(c)) return 'new'; if(c.state.interval>=21) return 'mastered'; if(c.state.interval>0 && c.state.interval<21) return 'review'; return 'learning'; }
// Deck due date: optional YYYY-MM-DD deadline (e.g. an exam). Stored as
// deck.dueDate (string or null); never affects card scheduling.
function parseDeckDueDate(v){ if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null; const t=Date.parse(v+'T00:00:00'); return Number.isFinite(t)?v:null; }
function deckDueInfo(d){
  const v=parseDeckDueDate(d&&d.dueDate); if(!v) return null;
  const due=new Date(v+'T00:00:00'); const today=new Date(); today.setHours(0,0,0,0);
  const days=Math.round((due-today)/86400000);
  const fmt=due.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  if(days===0) return {date:v,days,text:`Due ${fmt} (today)`};
  if(days>0) return {date:v,days,text:`Due ${fmt} (in ${days} day${days>1?'s':''})`};
  return {date:v,days,text:`Due ${fmt} (overdue by ${-days} day${-days>1?'s':''})`};
}
function normalizeDeckDueDates(decks){ (decks||[]).forEach(d=>{ if(d) d.dueDate=parseDeckDueDate(d.dueDate); }); }

const SEED_DECKS=[
 {id:'hs1',name:'HSK 1',desc:'80 core words (starter subset)'},
 {id:'hs2',name:'HSK 2',desc:'Travel, daily life and basic verbs'},
 {id:'phrases',name:'Common phrases',desc:'Greetings, shopping and everyday expressions'},
];
const SEED_CARDS=[
 // deck, simp, trad, pinyin, meaning, hsk, exZh, exEn
 ['hs1','你好','你好','nǐ hǎo','hello','1','你好，我叫李明。','Hello, my name is Li Ming.'],
 ['hs1','我','我','wǒ','I; me','1','我是一名学生。','I am a student.'],
 ['hs1','你','你','nǐ','you','1','你好吗？','How are you?'],
 ['hs1','他','他','tā','he; him','1','他是我的朋友。','He is my friend.'],
 ['hs1','她','她','tā','she; her','1','她是老师。','She is a teacher.'],
 ['hs1','是','是','shì','to be','1','我是一名学生。','I am a student.'],
 ['hs1','好','好','hǎo','good','1','我很好，谢谢。','I am fine, thank you.'],
 ['hs1','人','人','rén','person; people','1','这个人是我的老师。','This person is my teacher.'],
 ['hs1','大','大','dà','big','1','这是一间大房子。','This is a big house.'],
 ['hs1','小','小','xiǎo','small','1','小孩子在学校。','The child is at school.'],
 ['hs1','上','上','shàng','up; on','1','书在桌子上。','The book is on the table.'],
 ['hs1','下','下','xià','down; under','1','水在杯子下面。','The water is under the cup.'],
 ['hs1','在','在','zài','at; in','1','我在学校。','I am at school.'],
 ['hs1','去','去','qù','to go','1','我去商店。','I go to the shop.'],
 ['hs1','来','来','lái','to come','1','请来坐。','Please come and sit.'],
 ['hs1','有','有','yǒu','to have','1','我有一本书。','I have a book.'],
 ['hs1','不','不','bù','not; no','1','我不去。','I am not going.'],
 ['hs1','会','會','huì','can; will','1','我会说汉语。','I can speak Chinese.'],
 ['hs1','能','能','néng','can; be able to','1','我能走路。','I can walk.'],
 ['hs1','可以','可以','kěyǐ','can; may','1','你可以进来了。','You may come in.'],
 ['hs1','一','一','yī','one','1','',''],
 ['hs1','二','二','èr','two','1','',''],
 ['hs1','三','三','sān','three','1','',''],
 ['hs1','四','四','sì','four','1','',''],
 ['hs1','五','五','wǔ','five','1','',''],
 ['hs1','六','六','liù','six','1','',''],
 ['hs1','七','七','qī','seven','1','',''],
 ['hs1','八','八','bā','eight','1','',''],
 ['hs1','九','九','jiǔ','nine','1','',''],
 ['hs1','十','十','shí','ten','1','',''],
 ['hs1','百','百','bǎi','hundred','1','',''],
 ['hs1','千','千','qiān','thousand','1','',''],
 ['hs1','万','萬','wàn','ten thousand','1','',''],
 ['hs1','天','天','tiān','day; sky','1','今天天气很好。','The weather is good today.'],
 ['hs1','年','年','nián','year','1','今年我二十岁。','I am twenty years old this year.'],
 ['hs1','月','月','yuè','month; moon','1','这个月我很忙。','This month I am busy.'],
 ['hs1','日','日','rì','day; sun','1','',''],
 ['hs1','时间','時間','shíjiān','time','1','时间几点？','What time is it?'],
 ['hs1','今天','今天','jīntiān','today','1','今天是星期一。','Today is Monday.'],
 ['hs1','昨天','昨天','zuótiān','yesterday','1','昨天我去商店。','Yesterday I went to the shop.'],
 ['hs1','明天','明天','míngtiān','tomorrow','1','明天我去学校。','Tomorrow I go to school.'],
 ['hs1','现在','現在','xiànzài','now','1','现在几点？','What time is it now?'],
 ['hs1','早','早','zǎo','early; morning','1','我早上起床。','I get up in the morning.'],
 ['hs1','晚','晚','wǎn','late; evening','1','晚上我看电视。','In the evening I watch TV.'],
 ['hs1','吃','吃','chī','to eat','1','我吃米饭。','I eat rice.'],
 ['hs1','喝','喝','hē','to drink','1','我喝水。','I drink water.'],
 ['hs1','说','說','shuō','to speak; to say','1','我会说汉语。','I can speak Chinese.'],
 ['hs1','问','問','wèn','to ask','1','我问老师一个问题。','I ask the teacher a question.'],
 ['hs1','答','答','dá','to answer','1','',''],
 ['hs1','看','看','kàn','to look; to see','1','我看电视。','I watch TV.'],
 ['hs1','听','聽','tīng','to listen','1','我听音乐。','I listen to music.'],
 ['hs1','读','讀','dú','to read','1','我读一本书。','I read a book.'],
 ['hs1','写','寫','xiě','to write','1','我写一封信。','I write a letter.'],
 ['hs1','学','學','xué','to learn; to study','1','我学汉语。','I learn Chinese.'],
 ['hs1','做','做','zuò','to do; to make','1','我做饭。','I cook.'],
 ['hs1','买','買','mǎi','to buy','1','我买一本书。','I buy a book.'],
 ['hs1','卖','賣','mài','to sell','1','商店卖东西。','The shop sells things.'],
 ['hs1','住','住','zhù','to live; to reside','1','我住在北京。','I live in Beijing.'],
 ['hs1','家','家','jiā','home; family','1','我回家。','I go home.'],
 ['hs1','学校','學校','xuéxiào','school','1','我在学校学习。','I study at school.'],
 ['hs1','学生','學生','xuésheng','student','1','我是学生。','I am a student.'],
 ['hs1','老师','老師','lǎoshī','teacher','1','我的老师是李老师。','My teacher is Teacher Li.'],
 ['hs1','朋友','朋友','péngyou','friend','1','这是我的朋友。','This is my friend.'],
 ['hs1','汉语','漢語','Hànyǔ','Chinese language','1','我学汉语。','I learn Chinese.'],
 ['hs1','中国','中國','Zhōngguó','China','1','中国很大。','China is big.'],
 ['hs1','美国','美國','Měiguó','United States','1','',''],
 ['hs1','钱','錢','qián','money','1','我没有钱。','I have no money.'],
 ['hs1','多少','多少','duōshao','how much; how many','1','多少钱？','How much does it cost?'],
 ['hs1','什么','什麼','shénme','what','1','你想要什么？','What do you want?'],
 ['hs1','谁','誰','shuí','who','1','这是谁？','Who is this?'],
 ['hs1','哪','哪','nǎ','which','1','你住在哪？','Where do you live?'],
 ['hs1','那','那','nà','that','1','那个人是谁？','Who is that person?'],
 ['hs1','这','這','zhè','this','1','这本书很好。','This book is good.'],
 ['hs1','也','也','yě','also; too','1','我也去商店。','I also go to the shop.'],
 ['hs1','就','就','jiù','just; right away','1','我马上就去。','I will go right away.'],
 ['hs1','才','才','cái','only; only then','1','我才知道。','I only just found out.'],
 ['hs1','又','又','yòu','again','1','我又去商店。','I go to the shop again.'],
 ['hs1','还','還','hái','still; also','1','我还有一本书。','I still have a book.'],
 ['hs1','没有','沒有','méiyǒu','have not; no','1','我没有钱。','I have no money.'],
 ['hs1','东西','東西','dōngxi','thing','1','我买东西。','I buy things.'],
 ['hs2','机场','機場','jīchǎng','airport','2','我们去机场。','We go to the airport.'],
 ['hs2','医生','醫生','yīshēng','doctor','2','医生给我看病。','The doctor examines me.'],
 ['hs2','医院','醫院','yīyuàn','hospital','2','我去医院看病。','I go to the hospital.'],
 ['hs2','工作','工作','gōngzuò','work; job','2','我每天工作。','I work every day.'],
 ['hs2','电脑','電腦','diànnǎo','computer','2','我用电脑写信。','I use a computer to write letters.'],
 ['hs2','手机','手機','shǒujī','mobile phone','2','我用手机打电话。','I use my phone to call.'],
 ['hs2','电视','電視','diànshì','television','2','我晚上看电视。','I watch TV in the evening.'],
 ['hs2','电影','電影','diànyǐng','movie','2','我们看电影。','We watch a movie.'],
 ['hs2','图书','圖書','túshū','book','2','图书在书架上。','The books are on the shelf.'],
 ['hs2','故事','故事','gùshì','story','2','我想听一个故事。','I want to hear a story.'],
 ['hs2','音乐','音樂','yīnyuè','music','2','我听音乐。','I listen to music.'],
 ['hs2','唱歌','唱歌','chànggē','to sing a song','2','我喜欢唱歌。','I like singing.'],
 ['hs2','跳舞','跳舞','tiàowǔ','to dance','2','她喜欢跳舞。','She likes dancing.'],
 ['hs2','游泳','游泳','yóuyǒng','to swim','2','夏天我去游泳。','In summer I go swimming.'],
 ['hs2','跑步','跑步','pǎobù','to jog; to run','2','我每天跑步。','I jog every day.'],
 ['hs2','旅行','旅行','lǚxíng','travel','2','我喜欢旅行。','I like travelling.'],
 ['hs2','飞机','飛機','fēijī','airplane','2','我坐飞机去北京。','I fly to Beijing.'],
 ['hs2','火车','火車','huǒchē','train','2','我坐火车去上海。','I take the train to Shanghai.'],
 ['hs2','车站','車站','chēzhàn','station','2','车站在那里。','The station is over there.'],
 ['hs2','银行','銀行','yínháng','bank','2','我去银行取钱。','I go to the bank to withdraw money.'],
 ['hs2','钱包','錢包','qiánbāo','wallet','2','我的钱包不见了。','My wallet is missing.'],
 ['hs2','衣服','衣服','yīfu','clothes','2','我买一件衣服。','I buy a piece of clothing.'],
 ['hs2','鞋','鞋','xié','shoes','2','我的鞋子很大。','My shoes are big.'],
 ['hs2','眼睛','眼睛','yǎnjing','eyes','2','她的眼睛很美。','Her eyes are beautiful.'],
 ['hs2','手','手','shǒu','hand','2','我的手很冷。','My hands are cold.'],
 ['hs2','头','頭','tóu','head','2','我头痛。','I have a headache.'],
 ['hs2','头发','頭髮','tóufa','hair','2','她的头发很长。','Her hair is long.'],
 ['hs2','脸','臉','liǎn','face','2','你脸红了。','Your face is red.'],
 ['hs2','身体','身體','shēntǐ','body','2','我身体很好。','My body is healthy.'],
 ['hs2','姐姐','姐姐','jiějie','older sister','2','我有一个姐姐。','I have an older sister.'],
 ['hs2','哥哥','哥哥','gēge','older brother','2','我有一个哥哥。','I have an older brother.'],
 ['hs2','弟弟','弟弟','dìdì','younger brother','2','我有一个弟弟。','I have a younger brother.'],
 ['hs2','妹妹','妹妹','mèimei','younger sister','2','我有一个妹妹。','I have a younger sister.'],
 ['hs2','爸爸','爸爸','bàba','dad','2','我爸爸是医生。','My dad is a doctor.'],
 ['hs2','妈妈','媽媽','māma','mom','2','我妈妈做饭。','My mom cooks.'],
 ['hs2','爷爷','爺爺','yéye','grandfather','2','我爷爷住在北京。','My grandfather lives in Beijing.'],
 ['hs2','奶奶','奶奶','nǎinai','grandmother','2','我奶奶很慈祥。','My grandmother is kind.'],
 ['hs2','妻子','妻子','qīzi','wife','2','',''],
 ['hs2','丈夫','丈夫','zhàngfu','husband','2','',''],
 ['hs2','结婚','結婚','jiéhūn','to marry','2','他们结婚了。','They got married.'],
 ['hs2','咖啡','咖啡','kāfēi','coffee','2','我喝咖啡。','I drink coffee.'],
 ['hs2','牛奶','牛奶','niúnǎi','milk','2','我喝牛奶。','I drink milk.'],
 ['hs2','面条','麵條','miàntiáo','noodles','2','我吃面条。','I eat noodles.'],
 ['hs2','米饭','米飯','mǐfàn','rice','2','我吃米饭。','I eat rice.'],
 ['hs2','水','水','shuǐ','water','2','喝水。','Drink water.'],
 ['hs2','茶','茶','chá','tea','2','我喝茶。','I drink tea.'],
 ['hs2','饭','飯','fàn','meal; rice','2','我们吃饭。','We eat a meal.'],
 ['hs2','早饭','早飯','zǎofàn','breakfast','2','我吃早饭。','I eat breakfast.'],
 ['hs2','午饭','午飯','wǔfàn','lunch','2','我吃午饭。','I eat lunch.'],
 ['hs2','晚饭','晚飯','wǎnfàn','dinner','2','我们吃晚饭。','We eat dinner.'],
 ['hs2','房间','房間','fángjiān','room','2','我的房间很大。','My room is big.'],
 ['hs2','房子','房子','fángzi','house','2','这是一间房子。','This is a house.'],
 ['hs2','楼','樓','lóu','building','2','这栋楼很高。','This building is tall.'],
 ['hs2','门','門','mén','door; gate','2','门开了。','The door opened.'],
 ['hs2','窗口','窗口','chuāngkǒu','window','2','窗口开了。','The window opened.'],
 ['hs2','桌子','桌子','zhuōzi','table','2','书在桌子上。','The book is on the table.'],
 ['hs2','椅子','椅子','yǐzi','chair','2','请坐椅子。','Please sit on the chair.'],
 ['hs2','床','床','chuáng','bed','2','我睡在床上。','I sleep on the bed.'],
 ['hs2','被子','被子','bèizi','quilt','2','我盖被子。','I cover myself with a quilt.'],
 ['phrases','谢谢','謝謝','xièxie','thank you','1','谢谢你！','Thank you!'],
 ['phrases','对不起','對不起','duìbuqǐ','sorry','1','对不起，我迟到了。','Sorry, I am late.'],
 ['phrases','没关系','沒關係','méi guānxi','no problem; it\'s OK','1','没关系。','No problem.'],
 ['phrases','请','請','qǐng','please','1','请坐。','Please sit down.'],
 ['phrases','再见','再見','zàijiàn','goodbye','1','再见！','Goodbye!'],
 ['phrases','早安','早安','zǎo ān','good morning','1','早安！','Good morning!'],
 ['phrases','晚安','晚安','wǎn ān','good night','1','晚安。','Good night.'],
 ['phrases','多少钱','多少錢','duōshao qián','how much? (price)','1','这本书多少钱？','How much is this book?'],
 ['phrases','太贵了','太貴了','tài guì le','too expensive','1','太贵了！','Too expensive!'],
 ['phrases','方便','方便','fāngbiàn','convenient','1','这里很方便。','It is convenient here.'],
 ['phrases','慢慢来','慢慢來','mànmàn lái','take it slow','1','慢慢来，别急。','Take it slow, don\'t rush.'],
 ['phrases','没问题','沒問題','méi wèntí','no problem','1','没问题！','No problem!'],
 ['phrases','可以吗','可以嗎','kěyǐ ma','can I? / may I?','1','我可以进来了吗？','May I come in?'],
 ['phrases','你好吗','你好嗎','nǐ hǎo ma','how are you?','1','你好吗？','How are you?'],
 ['phrases','我很好','我很好','wǒ hěn hǎo','I am fine','1','我很好，谢谢。','I am fine, thanks.'],
 ['phrases','不客气','不客氣','bú kèqi','you\'re welcome','1','不客气。','You\'re welcome.'],
 ['phrases','喜欢','喜歡','xǐhuan','to like','1','我喜欢汉语。','I like Chinese.'],
 ['phrases','不喜欢','不喜歡','bù xǐhuan','don\'t like','1','我不喜欢吃面条。','I don\'t like eating noodles.'],
 ['phrases','真的吗','真的嗎','zhēnde ma','really?','1','真的吗？','Really?'],
 ['phrases','是的','是的','shìde','yes','1','是的，我去。','Yes, I go.'],
 ['phrases','不是','不是','búshì','no; not','1','不是，我不去。','No, I am not going.'],
 ['phrases','好的','好的','hǎo de','OK; all right','1','好的，我知道了。','OK, I know.'],
 ['phrases','行','行','xíng','OK; fine','1','行，就这样吧。','OK, let\'s do it that way.'],
];

function seedState(){
  const now=Date.now();
  return {
    version:1, decks:SEED_DECKS.map(d=>({...d})),
    cards:SEED_CARDS.map(([deck,simp,trad,py,meaning,hsk,exZh,exEn],i)=>({
      id:uid()+i, deckId:deck, simplified:simp, traditional:trad, pinyin:py, meaning, hsk:hsk?parseInt(hsk):null,
      tags:[], exampleZh:exZh, exampleEn:exEn, notes:'', createdAt:now,
      state:{reps:0,ease:2.5,interval:0,due:now,lastReview:null,lapses:0}
    })),
    settings:{view:'study',script:'both',frontField:'chinese',frontExtra:'none',backField:'english',backExtra:'pinyin',showPinyinFront:false,showMeaningFront:false,threeSided:false,side1:'chinese',side2:'pinyin',side3:'english',setupCollapsed:false,setupOpen:false,newPerDay:20,selectedDeck:'all',selectedDecks:['all'],theme:'light',statsRange:14,statsScope:'all',statsPanels:null,voiceName:'',voiceRate:0.95,voiceIncludeExample:true},
    log:[], session:{done:0,total:0,correct:0}, sessions:[]
  };
}
function normalizeSettings(s){
  const st=s.settings||{};
  if(!['study','browse','add','decks','stats','import','docs'].includes(st.view)) st.view='study';
  st.script=st.script||'both';
  st.frontField=st.frontField||'chinese';
  st.backField=st.backField||'english';
  if(!st.frontExtra && st.showPinyinFront && st.showMeaningFront){ st.frontField='pinyin'; st.frontExtra='english'; }
  else if(!st.frontExtra) st.frontExtra=st.showPinyinFront?'pinyin':(st.showMeaningFront?'english':'none');
  st.backExtra=st.backExtra||'pinyin';
  st.newPerDay=Number.isFinite(+st.newPerDay)&&+st.newPerDay>=1?Math.floor(+st.newPerDay):20; st.theme=st.theme||'light';
  // Legacy states could store an extra equal to its own main; coerce to none
  // so the duplicate can never be carried forward (the UI now disables it).
  if(st.frontExtra===st.frontField) st.frontExtra='none';
  if(st.backExtra===st.backField) st.backExtra='none';
  // 3-sided mode: three distinct fields, one per side, in order. Repair
  // invalid / duplicate values by filling the missing field(s).
  const sideFields=['chinese','pinyin','english'];
  st.threeSided=!!st.threeSided;
  st.setupCollapsed=!!st.setupCollapsed;
  st.setupOpen=!!st.setupOpen;
  if(!sideFields.includes(st.side1)) st.side1='chinese';
  if(!sideFields.includes(st.side2)||st.side2===st.side1) st.side2=sideFields.find(f=>f!==st.side1);
  if(!sideFields.includes(st.side3)||st.side3===st.side1||st.side3===st.side2) st.side3=sideFields.find(f=>f!==st.side1&&f!==st.side2);
  // Keep an explicit empty array: it means "no decks selected", not "all".
  st.selectedDecks=Array.isArray(st.selectedDecks)?st.selectedDecks:[st.selectedDeck||'all'];
  st.selectedDeck=st.selectedDecks.includes('all')?'all':(st.selectedDecks[0]||'all');
  st.statsRange=Number.isFinite(+st.statsRange)&&+st.statsRange>=1?Math.floor(+st.statsRange):14;
  st.statsScope=st.statsScope||'all';
  if(!Array.isArray(st.statsPanels)) st.statsPanels=null; // null = show every panel
  // Pronunciation: older saves have none of these; default to automatic
  // best-voice selection at normal speed, reading the example too.
  st.voiceName=typeof st.voiceName==='string'?st.voiceName:'';
  st.voiceRate=Number.isFinite(+st.voiceRate)&&+st.voiceRate>=0.5&&+st.voiceRate<=1.5?+st.voiceRate:0.95;
  st.voiceIncludeExample=st.voiceIncludeExample!==false;
  s.sessions=Array.isArray(s.sessions)?s.sessions:[];
  normalizeDeckDueDates(s.decks);
  // Older log entries only had reviews/correct; give them grade fields so stats can
  // distinguish them from the new grade-level logging without inventing data.
  (s.log||[]).forEach(e=>{ e.again=e.again||0; e.hard=e.hard||0; e.good=e.good||0; e.easy=e.easy||0; });
  return s;
}
let loadWarning=false;
// Seed pinyin corrections for saved data: only fix a card when both its
// simplified text and its pinyin exactly match an old wrong seed entry.
// User-edited pinyin (or text) never matches, so it is never overwritten.
const SEED_PINYIN_FIXES=[
 ['电脑','diǎnǎo','diànnǎo'],
 ['牛奶','niúrǔ','niúnǎi'],
 ['窗口','chāngkǒu','chuāngkǒu'],
 ['妻子','qīzǐ','qīzi'],
 ['眼睛','yǎnjīng','yǎnjing'],
 ['楼','lú','lóu'],
 ['头发','tóufà','tóufa'],
 ['丈夫','zhàngfǔ','zhàngfu'],
 ['学生','xuéshēng','xuésheng'],
];
function fixSeedPinyin(s){
  if(!s||!Array.isArray(s.cards)) return s;
  for(const c of s.cards){
    const fix=SEED_PINYIN_FIXES.find(([simp,old])=>c.simplified===simp && c.pinyin===old);
    if(fix) c.pinyin=fix[2];
  }
  return s;
}
function isValidState(s){ return s && Array.isArray(s.decks) && Array.isArray(s.cards) && s.settings && typeof s.settings==='object' && Array.isArray(s.log) && s.cards.every(c=>c && typeof c.id==='string' && c.state && typeof c.state==='object'); }
// Repair malformed-but-parseable saved data instead of reseeding over it:
// every render/sort path assumes string text fields, array tags, and finite
// numeric state values, so coerce all of them here.
function sanitizeLoadedState(s){
  if(!s || typeof s!=='object') return s;
  s.decks=(Array.isArray(s.decks)?s.decks:[]).filter(d=>d && typeof d==='object').map((d,i)=>({
    ...d, id:typeof d.id==='string' && d.id ? d.id : 'deck-'+(i+1),
    name:typeof d.name==='string' && d.name.trim() ? d.name : 'Unnamed deck',
    desc:typeof d.desc==='string' ? d.desc : '', archived:!!d.archived }));
  s.cards=(Array.isArray(s.cards)?s.cards:[]).filter(c=>c && typeof c==='object' && typeof c.id==='string' && c.state && typeof c.state==='object').map(c=>{
    const text=k=>typeof c[k]==='string' ? c[k] : '';
    const st=c.state;
    return { ...c, deckId:typeof c.deckId==='string' ? c.deckId : '',
      simplified:text('simplified'), traditional:text('traditional'), pinyin:text('pinyin'), meaning:text('meaning'),
      hsk:parseInt(c.hsk)||null,
      tags:Array.isArray(c.tags) ? c.tags.filter(t=>typeof t==='string').map(t=>t.trim()).filter(Boolean)
        : typeof c.tags==='string' ? c.tags.split(',').map(t=>t.trim()).filter(Boolean) : [],
      exampleZh:text('exampleZh')||text('example_zh'), exampleEn:text('exampleEn')||text('example_en'),
      example_zh:text('example_zh')||text('exampleZh'), example_en:text('example_en')||text('exampleEn'),
      notes:text('notes'), createdAt:Number.isFinite(c.createdAt) ? c.createdAt : Date.now(),
      state:{ reps:Number.isFinite(st.reps)&&st.reps>=0 ? st.reps : 0,
        ease:Number.isFinite(st.ease)&&st.ease>0 ? st.ease : 2.5,
        interval:Number.isFinite(st.interval)&&st.interval>=0 ? st.interval : 0,
        due:Number.isFinite(st.due) ? st.due : Date.now(),
        lastReview:Number.isFinite(st.lastReview) ? st.lastReview : null,
        lapses:Number.isFinite(st.lapses)&&st.lapses>=0 ? st.lapses : 0 } };
  });
  s.log=Array.isArray(s.log) ? s.log : [];
  s.sessions=Array.isArray(s.sessions) ? s.sessions : [];
  s.session=s.session && typeof s.session==='object'
    ? { done:Number.isFinite(s.session.done)?s.session.done:0, total:Number.isFinite(s.session.total)?s.session.total:0, correct:Number.isFinite(s.session.correct)?s.session.correct:0 }
    : { done:0, total:0, correct:0 };
  return s;
}
function acceptParsed(parsed){
  if(!isValidState(parsed)) return null;
  return normalizeSettings(sanitizeLoadedState(fixSeedPinyin(parsed)));
}
// The secondary key is written by save() when the primary store fails. Read
// it back (after the primary/legacy keys) so a failed save is not lost on
// restart.
function loadSecondaryState(){
  try{ const raw=localStorage.getItem(LS_KEY+'-secondary'); if(!raw) return null; return acceptParsed(JSON.parse(raw)); }
  catch(e){ console.error('Secondary localStorage state unreadable:', e); return null; }
}
function load(){
  // Electron: file-backed store via the preload bridge (window.store).
  // Synchronous, so the existing load-at-startup flow is unchanged.
  if(typeof window!=='undefined' && window.store && window.store.load){
    let raw=null; try{ raw=window.store.load(); }catch(e){ console.error('window.store.load failed:', e); }
    if(typeof raw==='string' && raw){
      try{ const s=acceptParsed(JSON.parse(raw)); if(s) return s; loadWarning=true; }catch(e){ console.error('Failed to parse stored state:', e); loadWarning=true; }
      // Preserve the corrupt payload before reseeding — never silently overwrite it.
      try{ window.store.backupCorrupt(raw); }catch(e){ console.error('window.store.backupCorrupt failed:', e); }
    } else {
      // No file yet: one-time migration from the legacy localStorage key.
      try{ const legacy=localStorage.getItem(LS_KEY); if(legacy){ const s=acceptParsed(JSON.parse(legacy)); if(s){ try{ window.store.save(JSON.stringify(s)); }catch(e){ console.error('window.store.save failed during legacy migration:', e); } return s; } } }catch(e){ console.error('Legacy localStorage migration failed:', e); }
      const secondary=loadSecondaryState(); if(secondary){ try{ window.store.save(JSON.stringify(secondary)); }catch(e){ console.error('window.store.save failed for secondary state:', e); } return secondary; }
    }
    const s=seedState(); try{ window.store.save(JSON.stringify(s)); }catch(e){ console.error('window.store.save failed for seed state:', e); } return s;
  }
  // Plain-browser fallback (opening index.html directly): localStorage.
  let raw=null; try{ raw=localStorage.getItem(LS_KEY); }catch(e){ console.error('localStorage.getItem failed:', e); }
  if(raw){ try{ const s=acceptParsed(JSON.parse(raw)); if(s) return s; loadWarning=true; }catch(e){ console.error('Failed to parse stored localStorage state:', e); loadWarning=true; }
    try{ localStorage.setItem(LS_KEY+'-backup',raw); }catch(e){ console.error('localStorage backup of corrupt state failed:', e); } }
  const secondary=loadSecondaryState(); if(secondary){ try{ localStorage.setItem(LS_KEY,JSON.stringify(secondary)); }catch(e){ console.error('localStorage restore of secondary state failed:', e); } return secondary; }
  const s=seedState(); try{ localStorage.setItem(LS_KEY,JSON.stringify(s)); }catch(e){ console.error('localStorage.setItem failed for seed state:', e); } return s; }
let state=load();
function save(){
  let ok=true;
  if(typeof window!=='undefined' && window.store && window.store.save){
    try{ ok=window.store.save(JSON.stringify(state))!==false; }catch(e){ console.error('window.store.save failed:', e); ok=false; }
    if(!ok){ try{ localStorage.setItem(LS_KEY+'-secondary',JSON.stringify(state)); }catch(e2){ console.error('localStorage secondary save failed:', e2); } }
  } else {
    try{ localStorage.setItem(LS_KEY,JSON.stringify(state)); }catch(e){ console.error('localStorage.setItem failed:', e); ok=false; try{ localStorage.setItem(LS_KEY+'-secondary',JSON.stringify(state)); }catch(e2){ console.error('localStorage secondary save failed:', e2); } }
  }
  const w=document.getElementById('saveWarn'); if(w) w.hidden=ok;
  if(loadWarning){ const lw=document.getElementById('loadWarn'); if(lw) lw.hidden=false; }
  refreshHeader(); }
function deckName(id){ const d=state.decks.find(d=>d.id===id); return d?d.name:'(deleted)'; }
function isDue(c){ return c.state.due<=Date.now(); }

// ---------- Navigation ----------
// One switcher for every view change (tabs, Edit, Study-a-deck, restore on
// load): toggles the active tab/section, renders that view, and remembers
// the view in settings so a refresh lands back on the same page.
function showView(view){
  if(!['study','browse','add','decks','stats','import','docs'].includes(view)) view='study';
  document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('active',x.dataset.view===view));
  document.querySelectorAll('main > section').forEach(s=>s.classList.toggle('active',s.id==='view-'+view));
  if(view==='browse') renderBrowse();
  if(view==='decks') renderDecks();
  if(view==='stats') renderStats();
  if(view==='add' && typeof clearForm==='function') clearForm();
  if(view==='study'){
    if(document.activeElement) document.activeElement.blur();
    if(typeof maybeRebuildQueue==='function') maybeRebuildQueue();
    else if(!queue.length && state.cards.length) buildQueue(); else renderStudy();
  }
  if(view==='import'){ renderExportDeckPicker(); renderImportDestSelect(); }
  if(state.settings.view!==view){ state.settings.view=view; save(); }
}
document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
function refreshHeader(){
  const due=state.cards.filter(isDue).length;
  document.getElementById('duePill').textContent='Due: '+due;
  document.getElementById('totalPill').textContent='Cards: '+state.cards.length;
}
// Archived decks are hidden from every selection (Study dropdown, Decks
// checkboxes, Browse/Add filters) but keep their cards; unarchiving restores them.
function activeDecks(){ return state.decks.filter(d=>!d.archived); }
function isAllSelected(){
  const sel=state.settings.selectedDecks||['all']; const act=activeDecks();
  return sel.includes('all') || (act.length>0 && act.every(d=>sel.includes(d.id)));
}
function setSelectedDecks(ids){
  // ids = checked individual (active) deck ids (may be empty = nothing selected)
  state.settings.selectedDecks = ids.length===activeDecks().length && ids.length>0 ? ['all'] : ids;
  state.settings.selectedDeck = isAllSelected() ? 'all' : (ids[0]||'all');
  save();
}
function selectedDeckIds(){ return isAllSelected() ? 'all' : (state.settings.selectedDecks||[]); }
// One status line only: the deck(s) and what is left. Deck selection is
// made solely on the Decks page (its checkboxes write selectedDecks).
function renderStudyDeckSummary(){
  const el=document.getElementById('statusLine'); if(!el) return;
  const act=activeDecks();
  const ids=selectedDeckIds();
  const pool=ids==='all'?act:act.filter(d=>ids.includes(d.id));
  if(!pool.length){ el.textContent='No decks selected'; return; }
  const label=pool.length===1?pool[0].name:`${pool.length} decks`;
  let dueN,newN;
  if(typeof queue!=='undefined' && queue.length){
    const left=queue.slice(qIndex);
    newN=left.filter(isNew).length; dueN=left.length-newN;
  } else {
    const todayEntry=state.log.find(x=>x.date===todayStr());
    const introducedToday=todayEntry ? (todayEntry.introduced||0) : 0;
    const remaining=remainingNewCards(state.settings.newPerDay, introducedToday);
    newN=Math.min(remaining, pool.reduce((a,d)=>a+state.cards.filter(c=>c.deckId===d.id && isNew(c)).length,0));
    dueN=pool.reduce((a,d)=>a+state.cards.filter(c=>c.deckId===d.id && !isNew(c) && isDue(c)).length,0);
  }
  el.textContent=`${label}, ${dueN} due, ${newN} new`;
}
function fillDeckSelects(){
  const act=activeDecks();
  const opts=[{id:'all',name:'All decks'},...act];
  ['browseDeck','fDeck'].forEach(id=>{
    const el=document.getElementById(id); if(!el) return;
    const prev=el.value||state.settings.selectedDeck;
    el.innerHTML=opts.map(d=>`<option value="${escHtml(d.id)}">${escHtml(d.name)}</option>`).join('');
    if(id==='fDeck') el.innerHTML=act.map(d=>`<option value="${escHtml(d.id)}">${escHtml(d.name)}</option>`).join('');
    el.value = (id==='fDeck' ? act.some(d=>d.id===prev) : opts.some(d=>d.id===prev)) ? prev : (id==='fDeck' ? (act[0]?.id||'') : 'all');
  });
  renderStudyDeckSummary();
}
function logReview(grade){
  const d=todayStr();
  let e=state.log.find(x=>x.date===d); if(!e){ e={date:d,reviews:0,correct:0,again:0,hard:0,good:0,easy:0}; state.log.push(e); }
  e.reviews++; if(grade!=='again') e.correct++;
  if(grade in e) e[grade]++;
}

// ---------- Scheduling (SM-2 style) ----------
// Study day starts at 04:00 local: subtract 4 hours from now to find
// which study day it is, add the interval, and set the due time to 04:00.
function dueAfter(now, days){
  const d=new Date(now-4*60*60*1000);
  d.setHours(4,0,0,0);
  d.setDate(d.getDate()+days);
  return d.getTime();
}
function nextInterval(c,grade){
  if(grade==='again') return 1;
  if(c.state.reps===0){
    if(grade==='hard' || grade==='good') return 1;
    if(grade==='easy') return 4;
    return 1;
  }
  const prev=Math.max(1, c.state.interval||0);
  const hard=Math.max(prev+1, Math.round(prev*1.2));
  if(grade==='hard') return hard;
  const good=Math.max(hard+1, Math.round(prev*c.state.ease));
  if(grade==='good') return good;
  if(grade==='easy') return Math.max(good+1, Math.round(prev*c.state.ease*1.3));
  return 1;
}
function gradeCard(c,grade){
  const wasNew=isNew(c);
  const s=c.state; const iv=nextInterval(c,grade); const now=Date.now();
  if(grade==='again'){
    // Reviewed card: count a lapse and lower ease. New card: set lapses
    // to 1 and leave ease alone. Already failed (reps 0, lapses > 0):
    // leave both alone. Either way, stay due until remembered.
    if(s.reps>0){ s.lapses++; s.ease=Math.max(1.3,s.ease-0.2); }
    else if(wasNew){ s.lapses=1; }
    s.reps=0; s.interval=1; s.due=now;
  }
  else if(grade==='hard'){ s.reps++; s.ease=Math.max(1.3,s.ease-0.15); }
  else if(grade==='good'){ s.reps++; }
  else if(grade==='easy'){ s.reps++; s.ease=Math.min(3.0,s.ease+0.1); }
  if(grade!=='again'){ s.interval=iv; s.due=dueAfter(now,iv); }
  s.lastReview=now;
  logReview(grade);
  if(wasNew){
    const e=state.log.find(x=>x.date===todayStr());
    if(e) e.introduced=(e.introduced||0)+1;
  }
  state.session.done++; if(grade!=='again') state.session.correct++;
  save();
}

// ---------- Study ----------
