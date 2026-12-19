const sprite=(n,cl='')=>`<i aria-hidden="true" class="pic ${cl}" style="background-position:${n%10*100/9}% ${Math.floor(n/10)*100/7}%"></i>`;
let meadow=0;
function garden(page=meadow){
 initGarden();screen='garden';scenery(20);window.scrollTo(0,0);
 const g=state.garden, pages=Math.ceil(g.slots.length/6);
 meadow=Math.max(0,Math.min(pages-1,page));
 const plot=(item,j)=>{
 let id=meadow*6+j,plant=item?.type==='plant',name=item?(plant?plants:decorations)[item.id]:'Посадить';
 return `<button class="bed pos${j}" aria-label="${name}" onclick="plotMenu(${id})">${item?sprite(item.id+(plant?0:30),plant?'bloom stage'+item.water:''):'<b>＋</b>'}${plant?'<em>'+(item.water===2?'✦':'💧')+'</em>':''}</button>`
 };
 app.innerHTML=header()+`<main class="green"><div class="stock"><span>🌱 ${g.seeds}</span><b>Мой сад</b><span>💧 ${g.dew}</span></div>
 <div class="lawn">${g.slots.slice(meadow*6,meadow*6+6).map(plot).join('')}
 ${g.animals.length?sprite(65+(g.pet??g.animals.at(-1)),'pet'):''}
 ${g.butterflies.slice(-3).map((i,j)=>'<div class="flight f'+j+'">'+sprite(50+i,'wings')+'</div>').join('')}
 <div class="pager"><button onclick="garden(meadow-1)" ${!meadow?'disabled':''}>‹</button><span>Поляна ${meadow+1} / ${pages}</span><button onclick="garden(meadow+1)" ${meadow+1>=pages?'disabled':''}>›</button></div></div>
 <small>${g.slots.every(p=>!p)?'Нажми + на лужайке, чтобы посадить первый цветок':'Нажми на растение для полива или сбора урожая'}</small>
 <div class="pair"><button onclick="album()">Альбом · ${g.animals.length+g.butterflies.length}/25</button>${g.slots.length<24?'<button class="gold" onclick="expandGarden()">+3 места · '+expandCost()+' 🌱</button>':'<button onclick="home()">Главная</button>'}</div></main>`;
}
function plotMenu(i){
 let g=state.garden,p=g.slots[i];if(!p)return catalog(i,'plant');
 let plant=p.type==='plant',ripe=p.water===2;
 show((plant?plants:decorations)[p.id],sprite(p.id+(plant?0:30),'big')+(plant?`<p>Полив · ${p.water}/2　 Роса · ${g.dew}</p>
 <button class="gold" ${!ripe&&g.dew<3?'disabled':''} onclick="${ripe?'harvest':'water'}(${i})">${ripe?'Собрать · '+(8+p.id+perk('crop'))+' монет':g.dew<3?'Не хватает росы':'Полить · 3 💧'}</button>`:'')+`<p><button onclick="if(confirm('Убрать без возврата семян?'))removePlot(${i})">Убрать</button></p>`);
}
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
function activities(){
 const a=initActivities();save();screen='activities';scenery(21);window.scrollTo(0,0);
 const data=[['Задания','taskScreen','book','Сегодня и за неделю'],['Календарь','calendarScreen','sun',a.calendar+' / 30 дней'],['Колесо удачи','spinScreen','star',a.spin===dayKey()?extraSpin()?'Ещё за видео':'До завтра':'Бесплатно'],['Достижения','achievementScreen','crown',a.achievements.length+' / 4'],['Картины','pictureScreen','map',Math.min(20,Math.floor(a.pictures/9))+' / 20'],['Кроссворд дня','start(true)','gift',state.daily===dayKey()?'Решён':'50 монет'],['Спринт','sprintStart','sun','60 секунд'],['Тайное слово','secretStart','book','6 попыток']];
 app.innerHTML=header()+`<main class="green"><h2>Приключения</h2><button class="winter" onclick="eventScreen()">Зимняя сказка<small>❄ ${a.event} · Сундуки ${a.eventClaims.length}/5</small></button><div class="quests">${data.map(([t,f,k,s])=>`<button onclick="${f.includes('(')?f:f+'()'}">${ico(k)}<b>${t}</b><small>${s}</small></button>`).join('')}</div></main>`
}
function updateBar(){
 let c=$('coins');if(c)c.textContent='🪙 '+state.coins;
 if(screen==='activities')activities()
}
function taskScreen(){
 let a=initActivities();
 activityDialog('Задания',[...tasks,['Пройти 30 уровней','levels',30,300]].map(([n,k,g,r],i)=>{
 let p=i===4?a.week:a.day,done=p.claimed.includes(i),v=Math.min(g,p[k]);
 return (i===0?'<h3>Сегодня</h3>':i===4?'<h3>За неделю</h3>':'')+`<div class="mission"><div>${n} · ${v}/${g}<progress value="${v}" max="${g}"></progress></div><button ${done||v<g?'disabled':'class="gold"'} onclick="claimTask(${i})">${done?'✓':r+' 🪙'}</button></div>`
 }).join(''))
}
function calendarScreen(){
 let a=initActivities(),done=a.lastGift===dayKey(),n=a.calendar===30&&!done?0:a.calendar;
 activityDialog('Календарь подарков',`<p>Пропуск дня сохраняет прогресс</p><div class="days">${Array.from({length:30},(_,i)=>`<div class="${i<n?'taken':i===n&&!done?'today':''}"><small>${i+1}</small><b>${i<n?'✓':30+i%7*10}</b></div>`).join('')}</div><button class="gold" ${done?'disabled':''} onclick="claimGift()">${done?'До завтра':'Забрать '+(30+n%7*10)+' монет'}</button>`)
}
const prizes=['30 🪙','60 🪙','20 🌱','15 💧','100 🪙'];
function spinScreen(){
 let a=initActivities(),done=a.spin===dayKey(),n=done?a.lastPrize??0:0;
 activityDialog('Колесо удачи',`<div class="dial"><div id="disc" style="transform:rotate(${-n*72}deg)">${prizes.map((p,i)=>`<b style="transform:rotate(${i*72}deg)">${p}</b>`).join('')}</div></div><p id="win">${done&&a.lastPrize!=null?'Твой приз · '+prizes[n]:'Одно вращение каждый день'}</p><button id="spin" class="gold" ${done?'disabled':''} onclick="spinPrize()">${done?'До завтра':'Вращать'}</button><div id="moreSpin">${extraSpin()?videoButton('spin','Ещё раз'):''}</div>`)
}
function spinPrize(extra=false){
 const a=initActivities();if(extra?!extraSpin():a.spin===dayKey())return;
 if(extra){a.extra=dayKey();$('moreSpin').replaceChildren()}
 const n=Math.floor(Math.random()*5);a.spin=dayKey();a.lastPrize=n;
 if(n===2)state.garden.seeds+=20;else if(n===3)state.garden.dew+=15;else state.coins+=parseInt(prizes[n]);
 save();updateBar();$('spin').disabled=true;
 let el=$('disc');el.style.transform='rotate('+(1800-n*72)+'deg)';
 setTimeout(()=>{if(el===$('disc')&&modal.open){$('win').textContent='Твой приз · '+prizes[n];$('spin').textContent='До завтра';if(extraSpin())$('moreSpin').innerHTML=videoButton('spin','Ещё раз');tone(880)}},matchMedia('(prefers-reduced-motion: reduce)').matches?0:2850)
}
function chest(text){
 return '<div class="boxArt"><i></i><b>✦</b></div><div class="drop">'+text+'</div>'
}
function claimEvent(i){
 const a=initActivities();if(!eventGoals[i]||a.event<eventGoals[i]||a.eventClaims.includes(i))return;
 a.eventClaims.push(i);state.coins+=50*(i+1);state.garden.seeds+=10*(i+1);save();updateBar();tone(820);
 activityDialog('Сундук '+(i+1),chest('+'+50*(i+1)+' монет · +'+10*(i+1)+' семян')+'<button onclick="eventScreen()">К событию</button>')
}
function journey(i=worldIndex()){
 const base=i*500,v=state.level;
 let dots=chapters.map((c,j)=>{
 let a=base+j*50,active=v>=a&&v<a+50;
 return `<button aria-label="${c}" class="way ${active?'here':v>=a+50?'past':''}" style="top:${7+j*9.5}%;left:${50+30*Math.sin(j*1.35)}%" onclick="stageInfo(${i},${j})">${v>=a+50?'✓':j+1}</button>`
 }).join('');
 const pts=chapters.map((_,j)=>[50+30*Math.sin(j*1.35),7+j*9.5].join(',')).join(' ');
 if(modal.open)modal.close();
 show(worlds[i],`<div class="pager"><button ${i?'':'disabled'} onclick="journey(${i-1})">‹</button><span>Мир ${i+1} / 20 · ${base+1}–${base+500}</span><button ${i===19?'disabled':''} onclick="journey(${i+1})">›</button></div><div class="trail" style="background-image:url(view-${i}.webp)"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#fff1bc" stroke-width="1.2" stroke-dasharray="2 1"/></svg>${dots}</div><div id="routeInfo">Выбери главу на карте</div>`);
 stageInfo(i,Math.max(0,Math.min(9,Math.floor((v-base)/50))));modal.scrollTop=0
}
function stageInfo(i,j){
 let a=i*500+j*50,v=state.level;
 $('routeInfo').innerHTML=`<b>${chapters[j]}</b> · ${a+1}–${a+50}<p>${v<a?'Откроется после уровня '+a:v>=a+50?'Глава пройдена':`<button class="gold" onclick="modal.close();start(false)">Играть · ${v+1}</button>`}</p>`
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
let nature=localStorage.getItem('wo-river')==='1',river,bar=0;
function settings(){
 show('Настройки',`<div class="toggles"><label>Игровые звуки<input type="checkbox" ${sound?'checked':''} onchange="sound=this.checked;localStorage.setItem('wo-sound',sound)"></label><label>Мелодия<input type="checkbox" ${music?'checked':''} onchange="toggleMusic(this.checked)"></label><label>Ручей и птицы<input type="checkbox" ${nature?'checked':''} onchange="nature=this.checked;localStorage.setItem('wo-river',+nature);playAmbient()"></label></div><small>Word Odyssey · 0.9</small>`)
}
function toggleMusic(on){music=on;localStorage.setItem('wo-melody',+on);playAmbient()}
function playAmbient(){
 clearInterval(musicTimer);if(river){river.stop();river=null}
 if(blocked()||!(music||nature))return;
 audio??=new AudioContext();audio.resume();
 if(nature){
  let b=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),d=b.getChannelData(0),v=0;
  for(let i=0;i<d.length;i++){v=v*.965+Math.random()*.06-.03;d[i]=v*(.22+.045*Math.sin(i/d.length*2*Math.PI))}
  river=audio.createBufferSource();river.buffer=b;river.loop=true;river.connect(audio.destination);river.start()
 }
 function note(f,t,d,g,end=f){
  const o=audio.createOscillator(),a=audio.createGain();t+=audio.currentTime;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+Math.min(.07,d*.25));a.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d)
 }
 function tick(){
  const m=bar++%32;
  if(music){
   let chord=[[50,57,62,66],[47,54,62,69],[43,55,59,66],[45,52,61,64]][m>>3];
   let pitch=chord[[0,1,2,3,1,2,3,2][m%8]];
   note(440*2**((pitch-69)/12),0,2.1,.035);
   if(m%4===0)note(440*2**(([74,76,78,81,79,78,76,73][m>>2]-69)/12),.11,2.4,.022)
  }
  if(nature&&m%16===3){note(1840,0,.18,.009,3000);note(2450,.22,.21,.008,1720)}
 }
 tick();musicTimer=setInterval(tick,540)
}
music=localStorage.getItem('wo-melody')==='1';
document.addEventListener('pointerdown',playAmbient,{once:true});
document.addEventListener('visibilitychange',playAmbient)
