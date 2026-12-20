const weeklyQuest=['Пройти 30 уровней','levels',30,300];
function questList(a){
 return [...tasks,weeklyQuest].map(([label,key,goal,reward],i)=>{
  const data=i===tasks.length?a.week:a.day,done=data.claimed.includes(i),value=Math.min(goal,data[key]);
  return {label,goal,reward,done,value,ready:!done&&value>=goal}
 })
}
function activities(){
 const a=initActivities(),today=dayKey(),ready=questList(a).filter(q=>q.ready).length;
 save();screen='activities';daily=false;scenery(21);window.scrollTo(0,0);
 const wheel=a.spin!==today,available=eventGoals.filter((g,i)=>g<=a.event&&!a.eventClaims.includes(i)).length;
 const data=[
  ['Подарок дня','calendarScreen()',10,a.lastGift===today?'До завтра':'Забрать подарок',a.lastGift!==today],
  ['Колесо удачи','spinScreen()',-1,wheel?'Крутить бесплатно':extraSpin()?(isPremium()?'Ещё бесплатно':'Ещё за видео'):'До завтра',wheel],
  ['Задания','taskScreen()',3,ready?'Готово наград · '+ready:'День и неделя',ready],
  ['Достижения','achievementScreen()',4,availablePrizes()?'Есть награда':titleStage()+' из 4 званий',availablePrizes()],
  ['Картины','pictureScreen()',0,Math.min(20,Math.floor(a.pictures/9))+' из 20 картин'],
  ['Кроссворд дня','start(true)',15,state.daily===today?'Решён':'50 монет'],
  ['Спринт','sprintStart()',9,'60 секунд'],
  ['Тайное слово','secretStart()',8,a.secretDay===today?'Завершено':'6 попыток']
 ];
 app.innerHTML=header()+`<main class="green festival"><h2>События</h2>
  <button class="snowBanner" onclick="eventScreen()">
  <span class="overline">Сезонное событие</span><strong>Зимняя сказка</strong>
  <span class="snowCount">❄ ${a.event} · Сундуки ${a.eventClaims.length}/5</span>
  <span class="toSnow">${available?'Открыть сундук':'К событию'} ›</span>${gem(2)}</button>
  <div class="festivalGrid">${data.map(([label,action,icon,hint,lit])=>`<button onclick="${action}" class="${lit?'waitingPrize':''}">${icon<0?'<i class="tinyWheel" aria-hidden="true"></i>':gem(icon)}<b>${label}</b><small>${hint}</small></button>`).join('')}</div>
 </main>`
}
function taskScreen(taken=-1){
 const list=questList(initActivities());
 travelDialog(`<section class="questBook">${closeTravel()}<div class="overline">Задания</div><h2>Сегодня</h2>
 ${list.map(({label,goal,reward,done,value,ready},i)=>`${i===tasks.length?'<h3>На этой неделе</h3>':''}
 <div class="questLine ${ready?'unsealed':''} ${taken===i?'justWon':''}">
  <div><b>${label}</b><small>${value} из ${goal}</small>${gauge(value,goal)}</div>
  <button ${ready?'class="gold"':'disabled'} onclick="claimTask(${i})">${done?(taken===i?'+'+reward+' '+gem(5):'✓ Получено'):(ready?'<small>Забрать</small>':'')+gem(5,'монет')+' '+reward}</button></div>`).join('')}
 </section>`);
 if(taken>=0)mixer.fx('gift')
}
function winterLoot(i){return [[5,50*(i+1)],[6,10*(i+1)]]}
function eventScreen(){
 const a=initActivities();
 travelDialog(`<section class="snowBook">${closeTravel()}<div class="overline">Сундуки · ${a.eventClaims.length} из 5</div>
 <h2>Зимняя сказка</h2>
 <div class="snowSummary"><b>❄ ${a.event}</b><div>За уровень +1 ❄<br>За кроссворд дня +5 ❄</div></div>
 ${eventGoals.map((goal,i)=>{
  const done=a.eventClaims.includes(i),can=a.event>=goal&&!done;
  return `<div class="winterLine ${can?'unsealed':done?'opened':'sealed'}">${gem(2)}
  <div><b>Сундук ${i+1}</b><small>${winterLoot(i).map(([id,value])=>gem(id,id===5?'монет':'семян')+' '+value).join('　')}</small>
  ${gauge(a.event,goal)}</div>
  <button ${can?'class="gold"':'disabled'} onclick="claimEvent(${i})">${done?'✓ Получено':can?'Открыть':a.event+' / '+goal+' ❄'}</button>
  </div>`
 }).join('')}</section>`)
}
function claimEvent(i){
 const a=initActivities();
 if(!Number.isInteger(i)||!eventGoals[i]||a.event<eventGoals[i]||a.eventClaims.includes(i))return;
 const loot=winterLoot(i);
 a.eventClaims.push(i);state.coins+=loot[0][1];state.garden.seeds+=loot[1][1];
 save();updateBar();revealGift('Зимний сундук '+(i+1),loot,'winter')
}
const prizes=[
 [5,30,'монет'],[5,60,'монет'],[6,20,'семян'],[7,15,'капель росы'],[5,100,'монет']
];
function wheelLabel(n){
 const [id,value,label]=prizes[n];
 return gem(id)+' +'+value+' '+label
}
function spinScreen(){
 const a=initActivities(),done=a.spin===dayKey(),n=done&&prizes[a.lastPrize]?a.lastPrize:0;
 travelDialog(`<section class="fortune">${closeTravel()}<div class="overline">Каждый день</div><h2>Колесо удачи</h2>
 <div class="turntable"><div class="pointer"></div>
 <div class="bulbs">${Array.from({length:25},(_,i)=>'<i style="--j:'+i+'"></i>').join('')}</div>
 <div class="rimMask"><div id="fortuneDisc" style="--spin:${-n*72}deg" data-index="${n}">
 ${prizes.map(([id,value],i)=>`<div class="wedge" style="--pos:${i*72}deg"><span>${gem(id)}<b>${value}</b></span></div>`).join('')}
 </div></div><div class="boss">✦</div></div>
 <div class="wheelPanel"><div id="win" aria-live="polite">${done&&prizes[a.lastPrize]?wheelLabel(n):'Одно бесплатное вращение в день'}</div>
 <button id="spin" class="gold" ${done?'disabled':''} onclick="spinPrize()">${done?'До завтра':'Вращать'}</button>
 <div id="moreSpin">${extraSpin()?videoButton('spin','Ещё раз'):''}</div></div></section>`)
}
function spinPrize(extra=false){
 const a=initActivities(),disc=$('fortuneDisc'),day=dayKey();
 if(!disc||!modal.open||disc.dataset.turning||(extra?!extraSpin():a.spin===day))return;
 if(extra)a.extra=day;
 const n=Math.floor(Math.random()*prizes.length),[id,value]=prizes[n];
 a.spin=day;a.lastPrize=n;
 if(id===5)state.coins+=value;else state.garden[id===6?'seeds':'dew']+=value;
 // Commit before animating. Reopening or reloading always lands on this prize.
 save();updateBar();
 $('moreSpin').replaceChildren();$('spin').disabled=true;$('spin').textContent='Вращается…';
 $('win').textContent='Удачи!';disc.dataset.turning='1';
 const start=-Number(disc.dataset.index)*72,travel=1800+((-n*72-start+360)%360);
 let previous=0;
 function finish(){
  disc.style.setProperty('--spin',-n*72+'deg');disc.dataset.index=n;delete disc.dataset.turning;
  $('win').innerHTML=wheelLabel(n);$('spin').textContent='До завтра';
  if(extraSpin())$('moreSpin').innerHTML=videoButton('spin','Ещё раз');
  mixer.fx('gift');
  if(!slowMotion){
   $('win').animate([{scale:.76,opacity:0},{scale:1.13,offset:.7},{scale:1,opacity:1}],440);
   disc.children[n].classList.add('brightSector')
  }
 }
 if(slowMotion){finish();return}
 disc.querySelector('.brightSector')?.classList.remove('brightSector');
 const begin=performance.now();
 function frame(t){
  if(!disc.isConnected||!modal.open)return;
  const k=Math.min(1,Math.max(0,(t-begin)/3550)),offset=travel*(1-(1-k)**3.65);
  disc.style.setProperty('--spin',(start+offset)+'deg');
  const notch=Math.floor((offset+36)/72);
  if(notch!==previous){mixer.fx('tick');previous=notch}
  if(k<1)requestAnimationFrame(frame);else finish()
 }
 requestAnimationFrame(frame)
}
function revealGift(title,loot,kind){
 const chest=kind==='winter'||kind==='chest',icon=chest?2:10;
 const action=kind==='calendar'?'calendarScreen()':kind==='winter'?'eventScreen()':'modal.close()';
 const label=kind==='calendar'?'К календарю':kind==='winter'?'К событию':'Готово';
 travelDialog(`<section class="reveal">${closeTravel()}<div class="overline">Награда получена</div><h2>${title}</h2>
  <div class="treasureStage" aria-hidden="true"><div class="aura"></div>
   <div class="parcel ${chest?'coffer':'wrapped'}">
   ${chest?'':'<div class="filling">'+gem(5)+gem(5)+gem(5)+'</div>'}
   <div class="lower">${gem(icon)}</div><div class="glow"></div><div class="upper">${gem(icon)}</div>
   </div>
  </div>
  <div class="treasureDrops">${loot.map(([id,n])=>`<div>${gem(id)}<strong>+${n}</strong><small>${id===5?'Монеты':'Семена'}</small></div>`).join('')}</div>
  <button class="gold" onclick="${action}">${label}</button></section>`);
 const stage=modal.querySelector('.treasureStage');
 if(slowMotion){mixer.fx('gift');return}
 mixer.fx('lid');
 setTimeout(()=>{if(stage.isConnected&&modal.open)mixer.fx('gift')},620);
 const size=stage.offsetWidth;
 for(let j=0;j<20;j++){
  const el=document.createElement('span'),side=j%2?1:-1;
  el.className='rewardFly';el.innerHTML=j%3===0?'<i class="twinkle"></i>':gem(loot[j%loot.length][0]);
  stage.append(el);
  const x=side*size*(.15+.28*Math.random()),y=-size*(.14+Math.random()*.21);
  const frames=Array.from({length:19},(_,i)=>{
   const t=i/18;
   return {transform:'translate('+x*t+'px,'+(4*y*t*(1-t)+size*.24*t*t)+'px) rotate('+(side*160*t)+'deg) rotateY('+(t*360)+'deg)',opacity:Math.min(1,t*8,(1-t)*4)}
  });
  el.animate(frames,{duration:980+Math.random()*490,delay:510+j*27,fill:'both'}).onfinish=()=>el.remove()
 }
}
