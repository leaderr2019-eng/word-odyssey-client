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
 online.proofs.push({edition:answerEdition,level:state.level,words:[...state.found],id:online.round?.level===state.level?online.round.id:null});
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
 state.orders=(state.orders||0)+1;save();tone(690);refreshGoods(i);
 toast(i<4?'Получено · '+(i===1?'3 подсказки':goodsRow[1]):'Установлено на поляне '+(meadow+1))
}
let gifting=false;
async function dailyPresent(){
 if(!online.token)return ranking();
 if(gifting||conflict||busy){toast('Заверши синхронизацию в профиле');return}
 gifting=true;
 try{
  const before=state.paid||0,prev=online.gift;
  const d=await api('/gift',{});
  Object.assign(online,d.profile);storeProfile();
  if(screen==='shop')shop();
  await sync();
  if(screen==='shop'&&!modal.open&&online.gift!==prev&&online.gift===online.today&&state.paid-before>=25){
   $('flash')?.remove();revealGift('Подарок из лавки',[[5,25]],'shop')
  }
 }catch{toast('Проверь подключение к серверу v0.9')}
 finally{gifting=false}
}
let gardenShelf=false;
function shop(){
 if(screen!=='shop'){gardenShelf=false;window.scrollTo(0,0)}
 screen='shop';daily=false;scenery(7);
 const done=online.today===new Date().toISOString().slice(0,10)&&online.gift===online.today;
 app.innerHTML=header()+`<main class="green shop">
 <section class="shopHead"><h2>Лавка путника</h2><div class="stockRow"></div></section>
 <button class="gold" onclick="pkOpen()">Премиум и монеты</button>
 <button class="present" onclick="dailyPresent()" ${done?'disabled':''}>${gem(10)}<span>${done?'Подарок получен':'Подарок дня · 25 монет'}<small>${online.token?'Обновление в 03:00 МСК':'Войти в профиль'}</small></span><b>${done?'✓':'›'}</b></button>
 ${videoButton("chest","Сундук · 40 монет")}
 <div class="shelfSwitch"><button onclick="switchShelf(false)">Запасы</button><button onclick="switchShelf(true)">Украшения</button></div>
 <div class="wares"></div>
 <button class="toGarden" onclick="garden()">${gem(1)} Перейти в сад ›</button></main>`;
 refreshGoods()
}
function switchShelf(decor){
 if(gardenShelf===decor)return;
 gardenShelf=decor;refreshGoods()
}
function refreshGoods(purchased=-1){
 const g=state.garden,free=g.slots.filter(slot=>slot===null).length;
 if(purchased>=0)updateBar();
 app.querySelector('.stockRow').innerHTML=[[6,'Семена',g.seeds],[7,'Роса',g.dew],[8,'Подсказки',state.hints||0]].map(([id,title,v])=>`<span>${gem(id,title)}${v}</span>`).join('');
 app.querySelectorAll('.shelfSwitch button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(gardenShelf))));
 const tiles=app.querySelector('.wares');
 tiles.innerHTML=(gardenShelf?`<small>Свободных мест в саду: ${free} из ${g.slots.length}.<br>После снятия украшения монеты не возвращаются.</small>`:'')+
 goods.map(([n,d,c,cost,currency,pic],i)=>{
   if((i>=4)!==gardenShelf)return '';
   const art=i>=4?sprite(pic):gem([5,8,7,6][i]);
   const desc=i>=4?(free?'Установить в саду':'Нет свободных мест'):['100 монет','По одной букве','18 капель','20 семян'][i];
   return `<button data-item="${i}" ${canBuy(i)?'':'disabled'} onclick="buy(${i})">
   <span class="displayItem">${art}</span><strong>${n}</strong><small>${desc}</small>
   <b>${gem(currency==='coins'?5:6)}<span>${c}</span></b></button>`
 }).join('');
 if(purchased<0||slowMotion)return;
 const item=tiles.querySelector('[data-item="'+purchased+'"] .displayItem');
 item?.animate([{scale:1},{scale:1.26,rotate:'-7deg'},{scale:1}],{duration:480});
 const target=purchased===0?$('coins'):app.querySelectorAll('.stockRow span')[[0,2,1,0][purchased]];
 target?.animate([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 18px #ffdb65',scale:1.13},{scale:1}],{duration:650})
}
