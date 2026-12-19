const frameNames=['Песчаник','Малахит','Сапфир','Аметист','Солнечный венец'];
const frameLevels=[0,10,50,100,0];
const petEffects=['+2 монеты за урожай','+1 семя за уровень','+1 роса за уровень','+1 монета за бонусное слово','+3 монеты за уровень','+2 росы за уровень','+3 семени за уровень','+6 монет за урожай','+3 монеты за бонусное слово','+8 монет за уровень'];
function petId(){let g=state.garden;return g.animals.includes(g.pet)?g.pet:g.animals.at(-1)}
function perk(kind){
 const rewards=[['crop',2],['seed',1],['dew',1],['word',1],['coin',3],['dew',2],['seed',3],['crop',6],['word',3],['coin',8]];
 const p=rewards[petId()];return p?.[0]===kind?p[1]:0
}
function experience(){return state.total*10+state.garden.harvests*5+state.activities.pictures*20}
function frameAllowed(i){return i===4?online.podiums>0:state.total>=frameLevels[i]}
function dress(i){if(!frameAllowed(i))return;state.border=i;save();drawProfile();frames()}
function frames(){
 activityDialog('Рамка профиля',`<p>Открывай рамки за прохождение кампании. В рейтинге учитываются подтверждённые сервером очки.</p><div class="frames">${frameNames.map((name,i)=>`<button onclick="dress(${i})" ${frameAllowed(i)?'':'disabled'}><div class="crest rim${i}">${esc(online.avatar||'🌿')}</div>${name}<small>${i===(state.border||0)?'Выбрано':frameAllowed(i)?'Выбрать':i===4?'Топ-3 недели':frameLevels[i]+' уровней'}</small></button>`).join('')}</div>`)
}
function progressPanel(){
 let xp=experience(),id=petId();
 return `<button class="xp" onclick="frames()">Ур. ${1+Math.floor(xp/100)} · ${xp%100} / 100 XP　›<progress max="100" value="${xp%100}"></progress><small>Коллекция рамок</small></button>
 ${id!=null?`<div class="helper">${sprite(65+id)}<span>${animals[id]}<small>${petEffects[id]}</small></span></div>`:''}`
}
function cupInfo(){
 const last=online.last;
 return `<div class="cup"><div>Кубок недели</div><small>До понедельника, 03:00 МСК</small>
 <section>${[500,300,150].map((n,i)=>'<b>№ '+(i+1)+'<strong>'+n+' 🪙</strong></b>').join('')}</section>
 ${last?'<p>Неделя с '+esc(last.week)+' · место '+Number(last.place)+' · +'+Number(last.prize)+' монет</p>':''}
 <button onclick="leagueInfo()">Правила и лиги</button>
 <button class="gold" onclick="start(false)">Играть</button></div>`
}
function cupRules(){
 show('Кубок недели','<p>За каждую впервые пройденную головоломку кампании с 1-го по 10 000-й уровень можно получить одно очко. Для недельного зачёта нужен значок «Кубок» при старте и синхронизация до окончания недели. Сервер сверяет все ответы. Минимальное время — одна секунда.</p><p>Общий зачёт включает подтверждённые офлайн-решения. При равенстве недельных очков побеждает тот, кто набрал их раньше. Призы поступают при синхронизации после понедельника 00:00 UTC.</p><p>Опыт за кампанию · 10 XP, за урожай · 5 XP, за кроссворд дня · 20 XP.</p>'+tiers.map((t,i)=>'<div class="rankrow"><b>'+t+'</b><span>от '+steps[i]+'</span></div>').join(''))
}
let roundRequest=false;
function cupLabel(){
 if(!$('cupState'))return;
 const valid=online.round?.level===state.level;
 $('cupState').textContent=!online.token?'Гостевая игра':state.level>=10000?'Свободная игра':valid?'✦ Кубок · онлайн':roundRequest||busy?'Подключение…':'Вне турнира';
}
async function requestRound(){
 if(screen!=='game'||daily||!online.token||state.level>=10000||conflict||roundRequest)return;
 if(busy){cupLabel();return}
 if(online.base!==canon(state)){plan(60);cupLabel();return}
 const n=state.level;roundRequest=true;cupLabel();
 try{
  const result=await api('/round',{level:n});
  if(state.level===n){online.round=result;storeProfile()}
 }catch{if(state.level===n)delete online.round}
 finally{roundRequest=false;cupLabel();if(n!==state.level)requestRound()}
}
function trackSolution(){
 if(!online.token||state.level>=10000)return;
 online.proofs??=[];
 online.proofs.push({level:state.level,words:[...state.found],id:online.round?.level===state.level?online.round.id:null});
 online.proofs=online.proofs.slice(-500);delete online.round;storeProfile()
}
function collectCredit(){
 const due=(online.credit||0)-(state.paid||0);
 if(due<=0)return;
 state.paid=online.credit;state.coins+=due;
 localStorage.setItem(KEY,JSON.stringify(state));
 const c=$('coins');if(c)c.textContent='🪙 '+state.coins;
 toast('Получено из облака · +'+due+' монет')
}
function toast(message){
 $('flash')?.remove();const el=document.createElement('aside');el.id='flash';el.textContent=message;
 (modal.open?modal:document.body).append(el);setTimeout(()=>el.remove(),3000);
}
function shopArt(i,n){
 if(i>=4)return sprite(n);
 const icons=[
 '<path fill="#9e552a" stroke="#fdc974" stroke-width="4" d="M12 30L68 18Q80 18 80 29V75H12Z"/><rect x="10" y="33" width="79" height="48" rx="8" fill="#b36134" stroke="#ffce88" stroke-width="3"/><path d="M14 42H82M14 74H83" stroke="#fdd189" stroke-dasharray="4 4"/><g fill="#ffc149" stroke="#ffea8a" stroke-width="3"><circle cx="63" cy="27" r="18"/><circle cx="36" cy="57" r="20"/></g><text x="36" y="65" text-anchor="middle" fill="#b06915" font-size="24">✦</text>',
 '<path fill="#aa77d6" stroke="#efc7ff" stroke-width="3" d="M48 9L63 35L91 48L63 61L48 88L34 61L6 48L34 35Z"/><path fill="#f3d9fc" d="M48 9V48H6L34 35ZM48 88V48H91L63 61Z"/><path fill="#ffe59e" d="M81 8L86 21L97 25L86 29L81 42L77 29L64 25L77 21Z"/>',
 '<path fill="#5ed1e8" stroke="#cefff9" stroke-width="4" d="M36 17H62L60 32Q97 66 64 84Q49 91 33 84Q1 66 38 32Z"/><path fill="#1e78be" d="M28 52Q41 44 55 53Q62 58 71 52Q83 81 49 84Q16 81 28 52"/><path d="M38 43Q24 62 37 71" stroke="white" fill="none" stroke-width="5" stroke-linecap="round"/><rect x="33" y="10" width="32" height="15" rx="6" fill="#cc8647" stroke="#fddd96" stroke-width="3"/>',
 '<path d="M49 73V35" stroke="#c7ed82" stroke-width="5"/><path fill="#8bd250" stroke="#def9a8" stroke-width="3" d="M49 50Q47 15 10 16Q12 51 49 50ZM50 38Q55 6 90 9Q85 38 50 38Z"/><g fill="#c38443" stroke="#ffdd94" stroke-width="3"><ellipse cx="46" cy="73" rx="18" ry="12"/><ellipse cx="68" cy="72" rx="13" ry="10"/><ellipse cx="27" cy="75" rx="13" ry="10"/></g>'
 ];
 return '<svg class="merch" viewBox="0 0 100 100">'+icons[i]+'</svg>'
}
const goods=[
 ['Кошелёк','100 монет','35 семян',35,'seeds',30],
 ['3 подсказки','Открывает 3 буквы по одной','110 монет',110,'coins',46],
 ['Кувшин росы','18 капель','60 монет',60,'coins',38],
 ['Семена','20 семян','90 монет',90,'coins',0],
 ...[2,4,7,9,16,19].map((j,i)=>[decorations[j],'Установить в саду',(100+i*60)+' монет',100+i*60,'coins',j+30])
];
function canBuy(i){
 const g=goods[i];return g&&(g[4]==='coins'?state.coins:state.garden.seeds)>=g[3]&&(i<4||state.garden.slots.includes(null))
}
function buy(i){
 if(!canBuy(i))return;
 let g=state.garden,goodsRow=goods[i],where=g.slots.indexOf(null);
 if(i===0){g.seeds-=35;state.coins+=100}
 else{
  state.coins-=goodsRow[3];
  if(i===1)state.hints=(state.hints||0)+3;
  if(i===2)g.dew+=18;
  if(i===3)g.seeds+=20;
  if(i>=4){g.slots[where]={type:'deco',id:goodsRow[5]-30,water:0};meadow=Math.floor(where/6)}
 }
 state.orders=(state.orders||0)+1;save();tone(690);shop();
 toast(i<4?'Получено · '+(i===1?'3 подсказки':goodsRow[1]):'Установлено на поляне '+(meadow+1))
}
let gifting=false;
async function dailyPresent(){
 if(!online.token)return ranking();
 if(gifting||conflict||busy){toast('Заверши синхронизацию в профиле');return}
 gifting=true;
 try{
  const d=await api('/gift',{});
  Object.assign(online,d.profile);storeProfile();
  if(screen==='shop')shop();
  await sync()
 }catch{toast('Проверь подключение к серверу v0.9')}
 finally{gifting=false}
}
function shop(){
 screen='shop';daily=false;scenery(7);
 const done=online.today===new Date().toISOString().slice(0,10)&&online.gift===online.today;
 app.innerHTML=header()+`<main class="green shop"><div class="shopHead"><small>WORD ODYSSEY</small><h2>Лавка путника</h2>🌱 ${state.garden.seeds}　💧 ${state.garden.dew}　✦ ${state.hints||0}</div>
 <button class="present" onclick="dailyPresent()" ${done?'disabled':''}>${ico('gift')}<span>${done?'Подарок получен':'Подарок дня · 25 монет'}<small>${online.token?'Обновление в 03:00 МСК':'Войти в профиль'}</small></span>›</button>
 ${videoButton("chest","Сундук · 40 монет")}<div class="wares">${goods.map(([n,d,c,cost,currency,pic],i)=>`${i===4?'<h3>Украшения для сада</h3><small>Сразу займут свободное место. Снятие без возврата.</small>':''}<button ${canBuy(i)?'':'disabled'} onclick="buy(${i})">${shopArt(i,pic)}<strong>${n}</strong><small>${i>=4&&!state.garden.slots.includes(null)?'Нет свободных мест':d}</small><b>${c}</b></button>`).join('')}</div>
 <button onclick="garden()">В сад</button></main>`
}
