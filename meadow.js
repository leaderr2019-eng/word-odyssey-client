let meadow=0;
function bedMarkup(id){
 const item=state.garden.slots[id],plant=item?.type==='plant',ready=plant&&item.water===2;
 const name=item?(plant?plants:decorations)[item.id]:'Посадить';
 const label=plant?name+(ready?' · Собрать урожай':' · Полив '+item.water+' из 2'):name;
 const art=!item?'<b>+</b>':!plant?sprite(30+item.id):
   (item.water?sprite(item.id,'bloom stage'+item.water):'<span class="shoot">'+gem(6)+'</span>')+
   '<em>'+(ready?gem(5):gem(7))+'</em>';
 return `<button id="plot${id}" class="bed pos${id%6} ${!item?'vacant':ready?'ripe':''}" aria-label="${label}" onclick="plotMenu(${id})">${art}</button>`
}
function garden(page=meadow){
 initGarden();screen='garden';scenery(20);window.scrollTo(0,0);
 const g=state.garden,pages=Math.ceil(g.slots.length/6);
 meadow=Math.max(0,Math.min(pages-1,page));
 const breeze=Array.from({length:11},(_,i)=>`<i style="left:${(i*31)%89}%;--t:${8+i%6}s;animation-delay:-${(i*1.73)%10}s"></i>`).join('');
 app.innerHTML=header()+`<main class="green orchard">
 <div class="stock"><span>${gem(6,'Семена')}<strong id="seedStock"></strong></span><b>Мой сад</b><span>${gem(7,'Роса')}<strong id="dewStock"></strong></span></div>
 <div class="lawn"><div class="pollen" aria-hidden="true">${breeze}</div>
 ${g.slots.slice(meadow*6,meadow*6+6).map((_,j)=>bedMarkup(meadow*6+j)).join('')}
 <div id="visitors"></div>
 <div class="pager"><button aria-label="Предыдущая поляна" onclick="garden(meadow-1)" ${!meadow?'disabled':''}>‹</button><span>Поляна ${meadow+1} / ${pages}</span><button aria-label="Следующая поляна" onclick="garden(meadow+1)" ${meadow+1>=pages?'disabled':''}>›</button></div></div>
 <div class="gardenNote" role="status"></div>
 <div class="pair"><button onclick="album()">${gem(3)}<span id="albumCount"></span></button>${g.slots.length<24?'<button class="gold" onclick="expandGarden()">+3 места · '+expandCost()+' '+gem(6,'Семена')+'</button>':'<button onclick="home()">Главная</button>'}</div></main>`;
 showWildlife();gardenStats()
}
function showWildlife(){
 const g=state.garden,id=petId(),host=$('visitors');
 if(!host)return;
 // Reuse existing visitors so unlocking one doesn't restart the others.
 const old=host.querySelector('.companion');
 if(old&&Number(old.dataset.pet)!==id)old.remove();
 if(id!=null&&!host.querySelector('.companion')){
   const motion=[3,5,8].includes(id)?'bird':[2,1].includes(id)?'rabbit':'walker';
   const face=[3,6,9].includes(id)?-1:1;
   host.insertAdjacentHTML('beforeend',`<button class="companion ${motion}" data-pet="${id}" style="--face:${face}" aria-label="${animals[id]} · ${petEffects[id]}" onclick="greetPet(this)"><span>${sprite(65+id)}</span></button>`)
 }
 const ids=g.butterflies.slice(-3);
 for(const el of host.querySelectorAll('.flutter'))if(!ids.includes(+el.dataset.bug))el.remove();
 for(const bug of ids){
   if(host.querySelector('[data-bug="'+bug+'"]'))continue;
   host.insertAdjacentHTML('beforeend',`<div aria-hidden="true" class="flutter path${bug%3}" data-bug="${bug}" style="--beat:${.32+.045*(bug%4)}s"><span>${sprite(50+bug)}${sprite(50+bug)}</span></div>`)
 }
}
function gardenStats(notice=''){
 const g=state.garden;
 $('seedStock').textContent=g.seeds;$('dewStock').textContent=g.dew;
 $('albumCount').textContent='Альбом · '+(g.animals.length+g.butterflies.length)+'/25';
 const local=g.slots.slice(meadow*6,meadow*6+6);
 app.querySelector('.gardenNote').innerHTML=notice||(local.some(p=>p?.type==='plant')?
   'Капля — полить, монета — собрать урожай':local.includes(null)?'Нажми «+», чтобы выбрать растение или декор':'Нажми на украшение, чтобы убрать его')
}
function greetPet(el){
 const id=petId();
 gardenStats('<div><strong>'+animals[id]+'</strong> · '+petEffects[id]+'</div>');
 tone(740);
 if(!slowMotion){
   el.querySelector('span').animate([{transform:'translateY(0)'},{transform:'translateY(-25%) rotate(-7deg)'},{transform:'translateY(0)'}],460);
   scatter(el,'heart',4)
 }
}
function plotMenu(i){
 const g=state.garden,p=g.slots[i];if(!p)return catalog(i,'plant');
 const plant=p.type==='plant',ripe=p.water===2;
 const action=ripe?'Собрать · '+(8+p.id+perk('crop'))+' монет':g.dew<3?'Не хватает росы':'Полить · 3 '+gem(7,'росы');
 const cycle=plant?`<div class="cycle">${['Росток','Рост','Урожай'].map((t,j)=>`<span class="${p.water===j?'now':p.water>j?'done':''}">${t}</span>`).join('')}</div>
 <small>Полив ${p.water} из 2 · Роса ${g.dew}</small>
 <button class="gold" ${!ripe&&g.dew<3?'disabled':''} onclick="${ripe?'harvest':'water'}(${i})">${action}</button>`:'';
 travelDialog(`<section class="care">${closeTravel()}<div class="overline">${plant?'Растение':'Украшение'}</div><h2>${(plant?plants:decorations)[p.id]}</h2>${sprite(p.id+(plant?0:30),'big')}${cycle}
 <button class="uproot" onclick="if(confirm('Убрать без возврата семян?'))removePlot(${i})">Убрать</button></section>`)
}
function tendBed(i,kind,coins=0,found=[]){
 const current=$('plot'+i);
 if(!current)return;
 current.outerHTML=bedMarkup(i);
 const bed=$('plot'+i),p=state.garden.slots[i];
 if(kind==='harvest'){
   updateBar();mixer.fx('crop');
   if(found.length)showWildlife();
   const next=gardenMilestone();
   const entries=found.map(([id,n])=>sprite(id)+n).join(' · ');
   gardenStats(`<div class="picked">${gem(5)} +${coins} монет · +5 XP</div>${entries?'<div class="discover">В альбоме: '+entries+'</div>':next}`);
   if(!slowMotion){scatter(bed,'spark',10);flyCoins(bed)}
 }else if(kind==='water'){
   gardenStats(p.water===2?'<strong>Можно собирать урожай!</strong>':'Ещё один полив до урожая');
   if(!slowMotion)scatter(bed,'rain',13)
 }else gardenStats();
 if(slowMotion||!p)return;
 const art=bed.querySelector('.shoot,.pic');
 art.animate([{transform:'scale(.25)',opacity:.25},{transform:'scale(1.12)',opacity:1,offset:.7},{transform:'scale(1)'}],{duration:570,delay:kind==='water'?230:0,easing:'ease-out',fill:'backwards'})
}
function gardenMilestone(){
 const g=state.garden;
 const goals=[];
 if(g.butterflies.length<butterflies.length)goals.push([2-g.harvests%2,'Новая бабочка']);
 if(g.animals.length<animals.length)goals.push([5-g.harvests%5,'Новый питомец']);
 if(!goals.length)return '';
 const [count,title]=goals.sort((a,b)=>a[0]-b[0])[0];
 return '<small>'+title+' через '+count+' '+(count===1?'урожай':count<5?'урожая':'урожаев')+'</small>'
}
function scatter(host,kind,count){
 for(let k=0;k<count;k++){
   const el=document.createElement('span'),turn=k/count*Math.PI*2;
   el.className='gardenFx '+kind;el.setAttribute('aria-hidden','true');
   host.append(el);
   const x=Math.cos(turn)*host.offsetWidth*.48,y=Math.sin(turn)*host.offsetWidth*.44;
   const frames=kind==='rain'?
    [{transform:'translate(18px,-78px) scale(.5)',opacity:0},{opacity:1,offset:.22},{transform:'translate('+x*.7+'px,15px)',opacity:1,offset:.83},{transform:'translate('+x+'px,8px) scale(.15)',opacity:0}]:
    [{transform:'scale(.25)',opacity:0},{opacity:1,offset:.25},{transform:'translate('+x+'px,'+(kind==='heart'?-60:y-14)+'px) rotate(35deg)',opacity:0}];
   el.animate(frames,{duration:kind==='rain'?490:930,delay:k*(kind==='heart'?100:30),fill:'both'}).onfinish=()=>el.remove()
 }
}
function flyCoins(bed){
 const a=bed.getBoundingClientRect(),wallet=$('coins'),b=wallet.getBoundingClientRect();
 const x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height/2-a.top-a.height/2;
 for(let k=0;k<7;k++){
   const el=document.createElement('span');el.className='cropCoin';el.innerHTML=gem(5);document.body.append(el);
   el.style.left=a.left+a.width/2+'px';el.style.top=a.top+a.height/2+'px';
   const mid='translate('+(x*.25+(k-3)*14)+'px,'+(y*.45-35)+'px)';
   el.animate([{transform:'scale(.4)',opacity:0},{transform:mid,opacity:1,offset:.43},{transform:'translate('+x+'px,'+y+'px) scale(.65)',opacity:0}],{duration:760,delay:k*62,easing:'ease-in',fill:'both'}).onfinish=()=>el.remove()
 }
 wallet.animate([{scale:1},{scale:1.13,boxShadow:'0 0 16px #fc3'},{scale:1}],{delay:700,duration:480})
}
