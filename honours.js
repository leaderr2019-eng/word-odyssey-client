// Titles use campaign progress. Claiming the existing milestone prize is independent.
const titles=['Новичок','Следопыт','Путешественник','Мастер слов','Легенда'];
const titleStage=()=>achievements.filter(([,goal])=>state.total>=goal).length;
const availablePrizes=()=>achievements.filter(([,goal],i)=>state.total>=goal&&!state.activities.achievements.includes(i)).length;
const numberText=n=>(Number(n)||0).toLocaleString('ru-RU');
const crestIcon=(avatar,frame,cls='')=>`<span class="seal rim${frameNames[frame]?Number(frame)||0:0} ${cls}">${esc(avatar||'🌿')}</span>`;
const gauge=(value,max)=>`<span class="gauge"><i style="width:${Math.min(100,100*value/max)}%"></i></span>`;
function leagueInfo(){cupRules()}
function drawProfile(){
 const card=$('playerCard');if(!card)return;
 const xp=experience(),pet=petId(),prizes=availablePrizes(),idx=titleStage();
 const weekly=online.weekly||0,league=tier(weekly),next=steps[league+1];
 card.innerHTML=`
 <div class="portrait">
  <button onclick="frames()" aria-label="Выбрать рамку">${crestIcon(online.avatar,frameAllowed(state.border)?state.border:0,'large')}</button>
  <h2>${esc(online.token?online.name:'Гость')}</h2>
  <div class="titleRibbon">${titles[idx]}</div>
 </div>
 <button class="experience" onclick="frames()"><span>Уровень профиля ${1+Math.floor(xp/100)}</span><b>${xp%100} / 100 XP</b>${gauge(xp%100,100)}<small>Рамки профиля ›</small></button>
 <div class="totals">${[['Пройдено',state.total],['Урожаев',state.garden.harvests],['Коллекция',(state.garden.animals.length+state.garden.butterflies.length)+'/25']].map(([label,n])=>`<span><b>${n}</b>${label}</span>`).join('')}</div>
 <button class="myBadges" onclick="achievementScreen()">${gem(4)}<span>Достижения<small>${prizes?'Наград к получению · '+prizes:idx<4?'Следующее звание · '+titles[idx+1]:'Все звания открыты'}</small></span><b>${idx}/4 ›</b></button>
 ${online.token?`<button class="leagueCard" onclick="leagueInfo()"><b>${tiers[league]} лига ›</b><span>За неделю · ${weekly}</span>
 ${gauge(next?weekly-steps[league]:1,next?next-steps[league]:1)}
 <small>${next?'До следующей лиги · '+(next-weekly):'Высшая лига'}</small><small>Всего очков · ${numberText(online.score)}</small></button>`:''}
 ${pet!=null?`<button class="helper" onclick="garden()">${sprite(65+pet)}<span>${animals[pet]}<small>${petEffects[pet]}</small></span></button>`:''}`
}
function standings(){ranking(true)}
function ranking(board=false){
 screen='ranking';daily=false;scenery(board?5:0);window.scrollTo(0,0);
 const transferTools=online.token?`<details><summary>Облако и перенос профиля</summary><button onclick="sync()">Синхронизировать</button><button onclick="sync(true)">Восстановить из облака</button><button onclick="transfer(true)">Скачать файл профиля</button></details>`:
 `<section class="vault"><h3>Сохранение в облаке</h3><form onsubmit="registerOnline(event)">
 <select aria-label="Аватар" id="avatar"><option value="🌿">Росток</option><option value="🦊">Лис</option><option value="🦋">Бабочка</option><option value="🦉">Сова</option></select>
 <input id="nickname" aria-label="Имя игрока" minlength="2" maxlength="24" placeholder="Имя игрока" required><button class="gold">Создать профиль</button></form>
 <button onclick="transfer(false)">У меня есть файл профиля</button></section>`;
 app.innerHTML=header()+`<main class="profile honours">
 <div class="shelfSwitch"><button aria-pressed="${!board}" onclick="ranking()">Профиль</button><button aria-pressed="${board}" onclick="standings()">Рейтинг</button></div>
 ${board?`<section class="arena">
 <div class="period"><button onclick="tab=1;drawRanks()">За неделю</button><button onclick="tab=0;drawRanks()">За всё время</button></div>
 <div id="ranks" aria-live="polite">Загрузка рейтинга…</div></section>
 <div class="cupActions"><button onclick="cupRules()">Правила и лиги</button><button class="gold" onclick="start(false)">Играть</button></div>`:
 `<section class="panel" id="playerCard"></section>${transferTools}`}
 <div class="syncStatus">${esc(statusText)}</div>
 <button id="resolve" class="gold" onclick="resolveCloud()" ${conflict?'':'hidden'}>Выбрать версию</button>
 <button onclick="home()">На главную</button></main>`;
 if(board){drawRanks();loadRanking()}else drawProfile();
 if(!conflict)sync()
}
let rankRequest=0,rankError=false;
async function loadRanking(){
 const ticket=++rankRequest,host=$('ranks');
 if(!host)return;
 try{
  const data=await api('/ranking');
  if(ticket!==rankRequest||!host.isConnected)return;
  if(!Array.isArray(data.weekly)||!Array.isArray(data.players))throw Error('ranking');
  boards=data;rankError=false
 }catch{
  if(ticket!==rankRequest||!host.isConnected)return;
  rankError=true
 }
 drawRanks()
}
function drawRanks(){
 const host=$('ranks');if(!host)return;
 app.querySelectorAll('.period button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===1-tab)));
 const retry=rankError?`<div class="retry">${boards?'Показаны последние загруженные данные':'Рейтинг пока недоступен'}<button onclick="loadRanking()">Обновить</button></div>`:'';
 if(!boards){if(retry)host.innerHTML=retry;return}
 const rows=tab?boards.weekly:boards.players,my=online.id?rows.findIndex(p=>p.id===online.id):-1;
 const score=p=>numberText(tab?p.weekly:p.score);
 const leaders=[1,0,2].filter(i=>rows[i]).map(i=>{
  const p=rows[i];
  return `<div class="champ position${i+1} ${my===i?'own':''}" aria-label="Место ${i+1}. ${esc(p.name)}. Очки ${score(p)}">
   ${i===0?gem(4):''}${crestIcon(p.avatar,p.frame)}
   <b title="${esc(p.name)}">${esc(p.name)}</b><strong>${score(p)}</strong>
   <div class="rostrum">${i+1}</div></div>`
 }).join('');
 const last=online.last;
 host.innerHTML=`<h2>${tab?'Кубок недели':'Общий зачёт'}</h2>
 <small>${tab?'До понедельника, 03:00 МСК':'Подтверждённые очки кампании'}</small>
 ${retry}
 ${leaders?`<div class="podium">${leaders}</div>`:'<p class="noRanks">Пока нет участников</p>'}
 ${tab?`<div class="prizeLine">${[500,300,150].map((n,i)=>`<span>№${i+1} ${gem(5,'монет')}<b>${n}</b></span>`).join('')}</div>`:''}
 ${my>=0?`<div class="myPlace">Моё место <b>№ ${my+1}</b><span>Очки · ${score(rows[my])}</span></div>`:
 online.token?'<p class="rankHelp">Твоего имени пока нет в списке</p>':'<button class="rankHelp" onclick="ranking()">Создать профиль для участия ›</button>'}
 ${tab&&last?'<small>Неделя с '+esc(last.week)+' · место '+Number(last.place)+' · +'+Number(last.prize)+' монет</small>':''}
 <div class="rankList">${rows.map((p,i)=>`<div class="rankrow ${my===i?'mine':''}"><span>${i+1}</span>${crestIcon(p.avatar,p.frame)}<b>${esc(p.name)}<small>${tiers[tier(Number(p.weekly)||0)]} лига</small></b><strong>${score(p)}</strong></div>`).join('')}</div>`;
}
const medal=i=>`<span class="medal medal${i}">${gem([0,3,9,4][i])}</span>`;
function achievementScreen(){
 const a=initActivities(),stage=titleStage();
 travelDialog(`<section class="badges">${closeTravel()}<div class="overline">Звания · ${stage} из 4</div><h2>Достижения</h2>
 <small>Пройдено уровней · ${state.total}</small>
 ${achievements.map(([name,goal,coins],i)=>{
  const done=a.achievements.includes(i),open=state.total>=goal;
  return `<div class="awardRow ${open?'earned':''}" data-award="${i}">${medal(i)}
  <div><b>${titles[i+1]}</b><small>${name===titles[i+1]?'Уровни':name} · ${Math.min(state.total,goal)}/${goal}</small>${gauge(state.total,goal)}</div>
  <button ${!done&&open?'class="gold"':'disabled'} onclick="claimAchievement(${i})">${done?'✓ Получено':(open?'<small>Забрать</small>':'')+gem(5,'монет')+' '+coins}</button></div>`
 }).join('')}
 <button class="allDone" onclick="modal.close()">Готово</button></section>`)
}
function titlePrize(i){
 const claimed=state.activities.achievements.includes(i);
 return `<div class="titlePrize" data-award="${i}">${medal(i)}<div><small>Новое звание</small><b>${titles[i+1]}</b></div>
 <button ${claimed?'disabled':'class="gold"'} onclick="claimAchievement(${i})">${claimed?'✓ Получено':'<small>Забрать</small>'+gem(5,'монет')+' '+achievements[i][2]}</button></div>`
}
function showNewTitle(){
 const i=achievements.findIndex(([,goal])=>state.total===goal);
 if(i>=0)modal.querySelector('.loot').insertAdjacentHTML('beforebegin',titlePrize(i))
}
function claimAchievement(i){
 const a=initActivities(),t=achievements[i];
 if(!Number.isInteger(i)||!t||state.total<t[1]||a.achievements.includes(i))return;
 a.achievements.push(i);state.coins+=t[2];save();updateBar();drawProfile();
 if(modal.querySelector('.result'))modal.querySelector('.titlePrize').outerHTML=titlePrize(i);
 else achievementScreen();
 const target=modal.querySelector('[data-award="'+i+'"]');
 target.querySelector('button').innerHTML='+'+t[2]+' '+gem(5,'монет')+' ✓';
 target.classList.add('paid');mixer.fx('gift');
 if(slowMotion)return;
 for(let j=0;j<12;j++){
  const star=document.createElement('i');
  star.className='prizeStar';target.append(star);
  const a=2*Math.PI*j/12;
  star.animate([{transform:'scale(.2)',opacity:0},{opacity:1,offset:.24},{transform:'translate('+Math.cos(a)*49+'px,'+Math.sin(a)*44+'px) rotate(110deg)',opacity:0}],{duration:900,delay:24*j,fill:'both'}).onfinish=()=>star.remove()
 }
}
