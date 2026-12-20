const sprite=(n,cl='')=>`<i aria-hidden="true" class="pic ${cl}" style="background-position:${n%10*100/9}% ${Math.floor(n/10)*100/7}%"></i>`;
function catalog(i,type){
 let g=state.garden,pl=type==='plant',list=pl?plants:decorations;
 activityDialog('Семена · '+g.seeds,`<div class="tabs"><button class="${pl?'gold':''}" onclick="catalog(${i},'plant')">Растения</button><button class="${pl?'':'gold'}" onclick="catalog(${i},'deco')">Декор</button></div>
 <div class="catalog">${list.map((name,j)=>{
 let cost=pl?5+j:10+j*2,locked=state.total<j*2;
 return `<button ${locked||g.seeds<cost?'disabled':''} onclick="placePlot(${i},'${type}',${j})">${sprite(j+(pl?0:30))}<b>${name}</b><small>${locked?'Ур. '+(j*2+1):cost+' 🌱'}</small><small>${rarity(j,list.length)}</small></button>`}).join('')}</div>`);modal.scrollTop=0
}
function album(group='animals'){
 initGarden();screen='album';scenery(20);window.scrollTo(0,0);
 let g=state.garden,a=group==='animals',list=a?animals:butterflies;
 app.innerHTML=header()+`<main class="green"><h2>Альбом природы</h2><section class="panel"><div class="tabs"><button class="${a?'gold':''}" onclick="album()">Звери · ${g.animals.length}/10</button><button class="${a?'':'gold'}" onclick="album('butterflies')">Бабочки · ${g.butterflies.length}/15</button></div>
 <p>Собрано урожаев · ${g.harvests}</p><small>${a?'Выбери открытого питомца для своего сада':'За каждые два урожая прилетает новая бабочка'}</small>
 <div class="collection">${list.map((name,j)=>`<button class="collect ${g[group].includes(j)?'':'dim'}" onclick="visitor(${a},${j})">${sprite(j+(a?65:50))}<b>${name}</b><small>${g[group].includes(j)?rarity(j,list.length):'Урожаи · '+(j+1)*(a?5:2)}</small></button>`).join('')}</div></section><button onclick="garden()">В сад</button></main>`
}
function visitor(a,j){
 const g=state.garden,have=(a?g.animals:g.butterflies).includes(j);
 show((a?animals:butterflies)[j],sprite(j+(a?65:50),'big '+(a?'':'wings'))+'<p>'+rarity(j,a?10:15)+'</p>'+(a?'<p>'+petEffects[j]+'</p>':'')+(have?(a?`<button class="gold" onclick="state.garden.pet=${j};save();modal.close();garden()">Поселить в саду</button>`:'Бабочка открыта'):'Собери ещё урожаев · '+((j+1)*(a?5:2)-g.harvests)))
}
function updateBar(){
 let c=$('coins');if(c)c.textContent='🪙 '+state.coins;
 if(screen==='activities')activities()
}
function calendarScreen(received=0){
 const a=initActivities(),done=a.lastGift===dayKey(),n=a.calendar===30&&!done?0:a.calendar;
 const cells=Array.from({length:30},(_,i)=>{
   const current=i===n&&!done,taken=i<n;
   return `<div class="stamp ${taken?'collected':current?'due':''} ${received&&i===n-1?'fresh':''}">
    <small>День ${i+1}</small><b>${taken?'✓':gem(5)+giftAmount(i)}</b></div>`
 }).join('');
 travelDialog(`<section class="logbook">${closeTravel()}
 <div class="overline">Собрано ${n} из 30</div><h2>Календарь подарков</h2>
 <div class="giftPanel">${gem(10)}<div><strong>${done?'Получено +'+giftAmount(n-1):'Сегодня +'+giftAmount(n)}</strong><small>Пропуск дня сохраняет прогресс</small></div>
 <span class="purse">${gem(5,'Монеты')}${state.coins}</span></div>
 <div class="stamps">${cells}</div>
 <button class="gold" ${done?'disabled':''} onclick="claimGift()">${done?'Завтра · +'+giftAmount(n%30)+' монет':'Забрать '+giftAmount(n)+' монет'}</button>
 </section>`);
 if(received)revealGift("Подарок дня",[[5,received]],"calendar");
}
function travelDialog(body){
 modal.oncancel=null;
 modal.innerHTML=body;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0
}
function closeTravel(){
 return '<button class="dismiss" aria-label="Закрыть" onclick="modal.close()">×</button>'
}
function journey(i=worldIndex()){
 const base=i*500,v=state.level,cleared=Math.min(500,Math.max(0,v-base));
 const points=[[16,15],[47,11],[80,18],[76,41],[46,38],[17,46],[23,68],[55,64],[83,73],[55,89]];
 const bends=[[29,8],[66,9],[96,30],[63,43],[26,33],[5,60],[37,70],[74,58],[80,91]];
 const tracks=bends.map(([x,y],j)=>{
   const d='M'+points[j]+' Q'+x+','+y+' '+points[j+1];
   return '<path class="shadowLine" d="'+d+'"/><path class="'+(cleared>=(j+1)*50?'sailed':'ahead')+'" d="'+d+'"/>'
 }).join('');
 const dots=points.map(([x,y],j)=>{
   const a=base+j*50,active=v>=a&&v<a+50,past=v>=a+50;
   return `<button class="port ${active?'current':past?'visited':''}" style="top:${y}%;left:${x}%;--n:${j}" aria-label="Глава ${j+1}. ${chapters[j]}. ${active?'Текущая':past?'Пройдена':'Закрыта'}" onclick="stageInfo(${i},${j})">${j+1}${past?'<small>✓</small>':''}</button>`
 }).join('');
 travelDialog(`<section class="atlas">
  ${closeTravel()}<div class="overline">Мир ${i+1} из 20</div>
  <div class="turnPage"><button aria-label="Предыдущий мир" ${i?'':'disabled'} onclick="journey(${i-1})">‹</button>
  <div><h2>${worlds[i]}</h2><small>Уровни ${base+1}–${base+500}</small></div>
  <button aria-label="Следующий мир" ${i===19?'disabled':''} onclick="journey(${i+1})">›</button></div>
  <div class="sea" style="background-image:linear-gradient(#0b193522,#06234444),url(view-${i}.webp)">
   <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${tracks}</svg>${dots}
   <span class="distance">${gem(0)} ${cleared} / 500</span>
  </div><div id="routeInfo" aria-live="polite"></div></section>`);
 stageInfo(i,Math.min(9,Math.floor(cleared/50)))
}
function stageInfo(i,j){
 const a=i*500+j*50,v=state.level,active=v>=a&&v<a+50;
 modal.querySelectorAll('.port').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===j)));
 $('routeInfo').innerHTML=`<div class="overline">Глава ${j+1} · ${a+1}–${a+50}</div>
 <h3>${chapters[j]}</h3>
 ${active?`<button class="gold" onclick="modal.close();start(false)">Играть · Уровень ${v+1}</button>`:
 `<button class="returnMap" onclick="journey()">${v<a?'После уровня '+a:'Пройдено ✓'} · Мой маршрут ›</button>`}`;
}
function flyWord(w,order){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const from=order.map(i=>positions[i].el.getBoundingClientRect());
 const item=level().placed.find(a=>a.w===w);
 [...w].forEach((ch,j)=>{
  const k=[item.x+(item.d?0:j),item.y+(item.d?j:0)].join(',');
  const dest=document.querySelector('[data-cell="'+k+'"]');if(!dest)return;
  const r=dest.getBoundingClientRect(),s=from[j],dx=s.x+s.width/2-r.x-r.width/2,dy=s.y+s.height/2-r.y-r.height/2;
  const ghost=dest.cloneNode(true);ghost.removeAttribute('data-cell');
  ghost.style.cssText='position:fixed;z-index:20;pointer-events:none;animation:none;left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;font-size:'+r.width*.55+'px';
  document.body.append(ghost);
  ghost.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(1.25)'},{transform:'translate(0,0)'}],{duration:380,delay:j*40,fill:'both',easing:'ease-out'}).onfinish=()=>ghost.remove()
 })
}
