function gem(n,name=''){
 return '<i class="gem g'+n+'" '+(name?'role="img" aria-label="'+name+'"':'aria-hidden="true"')+' style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></i>'
}
function clues(pattern,word=''){
 return [...pattern].map((c,i)=>'<b class="clue '+(c==='🟩'?'exact':c==='🟨'?'near':'absent')+'">'+(word[i]||'')+'</b>').join('')
}
let demoDelay,stageBefore='',lastPage=null;
function hideDemo(){
 clearTimeout(demoDelay);$('demo')?.remove()
}
function clearGuide(){
 hideDemo();tutorialWord='';$('leaveLesson')?.remove();
 const strip=app.querySelector('.lessonStrip');if(strip)strip.replaceWith($('current'));
 positions.forEach(p=>p.el.classList.remove('guide'))
}
function teach(d){
 if(d||state.tutorial)return;
 state.tutorial=true;if(state.level>0){save();return}
 tutorialWord=level().placed.find(a=>!progress().found.includes(a.w))?.w||'';
 if(!tutorialWord)return;
 countEvent('tutorial');save();
 const spare=letters.slice();for(const c of tutorialWord)spare.splice(spare.indexOf(c),1);
 letters=[...tutorialWord,...spare];drawWheel();
 const strip=document.createElement('div');strip.className='lessonStrip';
 $('current').before(strip);strip.append($('current'));
 modal.innerHTML='<section class="lesson">'+gem(12)+'<small>ПЕРВЫЕ ШАГИ</small><h2>Собери слово</h2><div class="example">'+[...tutorialWord].map(c=>'<b>'+c+'</b>').join('')+'</div><p>Зажми первую букву и проведи по остальным. На последней отпусти.</p><button class="gold" onclick="modal.close();showDemo()">Попробовать</button><button class="skip" onclick="finishLesson(false);modal.close()">Пропустить</button></section>';
 modal.oncancel=()=>finishLesson(false);modal.showModal();
 $('current').insertAdjacentHTML('afterend','<button id="leaveLesson" onclick="finishLesson(false)">Пропустить</button>');
 guideLetter()
}
function showDemo(){
 hideDemo();if(!tutorialWord||drag||modal.open||!$('wheel')||selected.length)return;
 const rack=letters.slice(),pts=[...tutorialWord].map(c=>{let i=rack.indexOf(c);rack[i]='';return positions[i]});
 if(pts.some(p=>!p))return;
 let d=pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
 $('wheel').insertAdjacentHTML('beforeend','<svg id="demo" viewBox="0 0 100 100" aria-hidden="true"><path d="'+d+'" stroke="#16a493" stroke-linecap="round" fill="none" stroke-width="1.5" stroke-dasharray="2 3"/><g id="finger"><circle r="6" fill="none" stroke="#e6a233"/><path transform="translate(2 3)" d="M1 7V1Q2 -2 4 1V5Q12 4 12 9L11 14H4L-2 8Q-3 5 1 7" fill="#fffbed" stroke="#865528" stroke-width=".65"/></g></svg>');
 const finger=$('finger');if(!slowMotion){
 const motion=document.createElementNS('http://www.w3.org/2000/svg','animateMotion');
 motion.setAttribute('path',d);motion.setAttribute('dur',Math.max(2.1,pts.length*.62)+'s');motion.setAttribute('repeatCount','indefinite');finger.append(motion)
 }else finger.remove()
}
function guideLetter(){
 if(!tutorialWord||!$('wheel'))return;
 if(progress().found.includes(tutorialWord)){finishLesson(true);return}
 let prefix=selected.map(i=>letters[i]).join(''),ok=tutorialWord.startsWith(prefix);
 let k=ok?letters.findIndex((c,i)=>c===tutorialWord[prefix.length]&&!selected.includes(i)):-1;
 positions.forEach((p,i)=>p.el.classList.toggle('guide',k===i));
 msg(!ok?'Вернись к предыдущей букве':prefix===tutorialWord?'Отпусти, чтобы проверить':'Собери «'+tutorialWord+'»');
 $('current').innerHTML=[...tutorialWord].map((c,i)=>'<b class="'+(i<prefix.length&&ok?'got':'')+'">'+c+'</b>').join('');
 hideDemo();if(!selected.length&&!drag)demoDelay=setTimeout(showDemo,650)
}
function finishLesson(ok){
 if(!tutorialWord)return;
 clearGuide();countEvent(ok?'learned':'skipped');save();$('current').textContent='';
 msg(ok?'Получилось! Теперь найди другие слова':'Соедините буквы');
 if(ok){tone(880);$('shuffle').classList.add('tip');setTimeout(()=>{if($('shuffle')?.classList.contains('tip')&&!drag&&!modal.open&&$('message')?.textContent.startsWith('Получилось'))msg('Кнопка в центре перемешает буквы')},1900)}
}
function victory(n){
 clearGuide();award=n;updateBar();if(!daily)between++;
 const xp=experience(),gain=daily?20:10;
 const prize=(i,k,name)=>'<div>'+gem(i,name)+'<strong>+'+k+'</strong><small>'+name+'</small></div>';
 modal.innerHTML='<section class="result"><div class="rays"></div>'+gem(!daily&&state.level%10===0?2:4)+'<small>'+(daily?'КРОССВОРД ДНЯ':'УРОВЕНЬ '+state.level)+'</small><h2>'+(daily?'День удался!':state.level%50===0?'Глава пройдена!':state.level%10===0?'Бонусный уровень пройден!':'Победа!')+'</h2><div class="loot">'+prize(5,n,'Монеты')+prize(6,daily?15:5+perk('seed'),'Семена')+prize(7,daily?10:2+perk('dew'),'Роса')+'</div><div class="xpLabel">Ур. '+(1+Math.floor(xp/100))+'<span>+'+gain+' XP</span></div><div class="xpTrack"><i style="width:'+xp%100+'%"></i></div><button class="gold" onclick="continueGame()">'+(daily?'На главную':'Следующий уровень')+'</button>'+(n?videoButton('double','Удвоить · ещё '+n+' монет'):'')+'</section>'
 const board=$('board'),cols=getComputedStyle(board).gridTemplateColumns.split(' ').length;
 const rows=board.children.length/cols;
 const grid=document.createElement('div');
 grid.className='mosaic';
 const size=Math.floor(Math.min(32,innerHeight*.23/rows,Math.min(276,innerWidth*.76)/cols))-2;
 grid.style.gridTemplateColumns='repeat('+cols+','+size+'px)';
 grid.style.fontSize=size*.69+'px';
 Array.from(board.children).forEach((cell,i)=>{
   const tile=document.createElement('b');
   tile.textContent=cell.textContent;
   tile.style.setProperty('--h',[275,213,163,96,39,12,333][(i%cols+Math.floor(i/cols))%7]);
   grid.append(tile);
 });
 modal.querySelector('.loot').before(grid);
 if(!daily)showNewTitle();

}
function celebrate(){
 if(slowMotion)return;
 let card=modal.querySelector('.result');
 animateLoot(card,experience(),daily?20:10);
 const layer=document.createElement('div');
 layer.popover='manual';
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;background:transparent;overflow:hidden;pointer-events:none';
 modal.append(layer);
 if(layer.showPopover)layer.showPopover();
 else layer.style.position='absolute';
 const colors=['#ffbd30','#ff517c','#55eaca','#ad80ff','#56baff','#fff494'];
 for(let i=0;i<108;i++){
   const bit=document.createElement('i'),side=i%2?1:-1;
   bit.style.cssText='position:absolute;width:8px;height:13px;border-radius:1px;left:'+(side>0?0:100)+'%;top:0;background:'+colors[Math.floor(Math.random()*6)];
   layer.append(bit);
   const reach=side*(3+Math.random()**2*27),peak=Math.random()*65-14;
   const frames=Array.from({length:25},(_,j)=>{
     const t=j/24,x=reach*(1-(1-t)**3)+3*Math.sin(t*11+i),y=peak+((t-.38)**2)*(110-peak)/.3844;
     return {transform:'translate('+x+'vw,'+y+'vh) rotate('+(i*47+t*680*side)+'deg) rotateY('+(t*920+i*30)+'deg)',opacity:Math.min(1,(1-t)*6)};
   });
   bit.animate(frames,{duration:2100+Math.random()*900,delay:Math.random()*420,fill:'both'});
 }
 setTimeout(()=>layer.remove(),3500);
 card.querySelectorAll('.loot strong').forEach((el,i)=>{
  let n=+el.textContent,t=performance.now()+490+i*175;
  function tick(now){if(!card.isConnected)return;let k=Math.max(0,Math.min(1,(now-t)/520));el.textContent='+'+Math.round(n*(1-(1-k)**3));if(k<1)requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
  setTimeout(()=>{if(card.isConnected&&modal.open&&!blocked())tone([523,659,784][i])},490+i*175)
 })
}
function sceneChange(){
 const page=app.querySelector('main');if(!page||page===lastPage)return;
 lastPage=page;
 if(!slowMotion&&(stageBefore!==screen||screen==='game')){
 page.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});
 if(stageBefore&&stageBefore!==screen){
 const veil=document.createElement('div');veil.className='breeze';app.append(veil);veil.onanimationend=()=>veil.remove();setTimeout(()=>veil.remove(),700)
 }}
 stageBefore=screen
}

function animateLoot(card,xp,gain){
 const pop=[{transform:'scale(.3)',opacity:0},{transform:'scale(1.24)',opacity:1,offset:.65},{transform:'scale(1)',opacity:1}];
 card.querySelectorAll('.mosaic b:not(:empty)').forEach((tile,i)=>{
   tile.animate(pop,{delay:80+i*9,duration:270,fill:'backwards'});
 });
 card.querySelectorAll('.loot .gem').forEach((icon,i)=>{
   const delay=320+i*175;
   icon.animate(pop,{delay,duration:390,fill:'backwards'});
   for(let j=0;j<8;j++){
     const star=document.createElement('i');
     star.style.cssText='position:absolute;left:50%;top:27%;height:7px;width:4px;pointer-events:none;background:#fff9ce;box-shadow:0 0 6px gold;border-radius:50%';
     icon.parentElement.style.position='relative';
     icon.parentElement.append(star);
     const ray='rotate('+45*j+'deg) translateY(';
     star.animate([{transform:ray+'12px)',opacity:0},{opacity:1,offset:.23},{transform:ray+'42px) scale(.3)',opacity:0}],{delay:delay+185,duration:490,fill:'both'}).onfinish=()=>star.remove();
   }
 });
 const bar=card.querySelector('.xpTrack i'),label=card.querySelector('.xpLabel');
 const start=(xp-gain)%100,end=xp%100,up=end<start;
 const width=v=>({width:v+'%'});
 const frames=up?[width(start),{...width(100),offset:.6},{...width(0),offset:.61},width(end)]:[width(start),width(end)];
 bar.animate(frames,{delay:1030,duration:750,fill:'backwards',easing:'ease-in-out'});
 if(up){
   const text=label.firstChild,final=text.data;
   text.data='Ур. '+Math.floor(xp/100);
   setTimeout(()=>{
     text.data=final;
     if(!card.isConnected||!modal.open)return;
     label.animate([{color:'#ffdc73',transform:'scale(1.06)'},{transform:'scale(1)'}],450);
     if(!blocked())tone(1046);
   },1450);
 }
}
