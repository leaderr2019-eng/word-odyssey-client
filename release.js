let portal=null,adBusy=false,nativeSleep=false,pauseAt=0,playing=false,startedGame=false;
let tutorialWord='',award=0,nextAd=Date.now()+180000,between=0,androidReply=null;
function blocked(){return adBusy||document.hidden||nativeSleep}
function countEvent(k){const a=state.metrics??={};a[k]=(Number(a[k])||0)+1}
function teach(d){
 tutorialWord='';
 if(d||state.tutorial)return;
 state.tutorial=true;
 if(state.level>0){save();return}
 countEvent('tutorial');save();
 tutorialWord=level().placed.find(a=>!progress().found.includes(a.w))?.w||'';
 show('Первое слово','Проведи по подсвеченным буквам, не отрывая палец или кнопку мыши. Отпусти на последней букве. В игре Ё заменяется на Е.');
 modal.querySelector('.gold').textContent='Попробовать';
 modal.insertAdjacentHTML('beforeend',' <button onclick="finishLesson(false);modal.close()">Пропустить</button>');
 modal.oncancel=()=>finishLesson(false);guideLetter()
}
function finishLesson(ok){
 if(!tutorialWord)return;
 tutorialWord='';positions.forEach(p=>p.el.classList.remove('guide'));
 countEvent(ok?'learned':'skipped');save();msg(ok?'Получилось! Попробуй сам':'Соедините буквы')
}
function guideLetter(){
 if(!tutorialWord||!$('wheel'))return;
 if(progress().found.includes(tutorialWord))return finishLesson(true);
 const current=selected.map(i=>letters[i]).join('');
 const right=tutorialWord.startsWith(current);
 const idx=right?letters.findIndex((c,i)=>!selected.includes(i)&&c===tutorialWord[current.length]):-1;
 positions.forEach((p,i)=>p.el.classList.toggle('guide',idx===i));
 msg(!right?'Отпусти и начни заново':current===tutorialWord?'Отпусти, чтобы проверить':'Собери слово «'+tutorialWord+'»')
}
function extraSpin(){const a=initActivities();return a.spin===dayKey()&&a.extra!==dayKey()&&channel!=='web'}
function videoButton(kind,text){
 if(channel==='web'||(kind==='chest'&&state.chestDate===dayKey()))return '';
 return '<button class="video" data-ad="'+kind+'" onclick="watch(this)" aria-label="'+text+' за просмотр рекламы"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1L11 6L2 11Z"/></svg> '+text+'<small>Реклама</small></button>'
}
function victory(n){
 award=n;updateBar();tutorialWord='';if(!daily)between++;
 modal.insertAdjacentHTML('afterbegin','<div class="sunburst">'+ico('crown')+'</div>');
 if(n)modal.insertAdjacentHTML('beforeend',videoButton('double','Удвоить · ещё '+n+' монет'))
}
async function continueGame(){
 if(adBusy)return;
 if(!daily&&channel!=='web'&&between>=4&&Date.now()>=nextAd){
  between=0;nextAd=Date.now()+180000;await advertise('interstitial')
 }
 modal.close();if(daily)home();else start(false)
}
async function watch(btn){
 const kind=btn.dataset.ad,date=dayKey();
 if(!btn.isConnected||adBusy||btn.disabled||kind==='double'&&!award||kind==='spin'&&!extraSpin()||kind==='chest'&&state.chestDate===date)return;
 btn.disabled=true;
 const success=await advertise(kind);btn.disabled=false;
 if(!success||!btn.isConnected||date!==dayKey()||btn.closest('dialog')&&!modal.open){
  toast(success?'Открой награду снова':'Видео не завершено или недоступно');return
 }
 countEvent(kind+'Paid');nextAd=Date.now()+180000;
 if(kind==='hint'){hint(1,0,true);return}
 if(kind==='spin'){spinPrize(true);return}
 const value=kind==='double'?award:40;
 if(kind==='double')award=0;else state.chestDate=date;
 state.coins+=value;btn.remove();save();updateBar();tone(920);toast('Получено · +'+value+' монет')
}
function lifecycle(){
 if(blocked()){
  if(!pauseAt)pauseAt=Date.now();
  if(drag){drag=false;selected=[];if($('wheel'))updateWheel()}
  audio?.suspend().catch(()=>{})
 }else if(pauseAt){
  if(sprint&&$('sprintClock'))sprint.end+=Date.now()-pauseAt;
  pauseAt=0;playAmbient()
 }
 const active=startedGame&&!blocked()&&!modal.open&&screen==='game';
 if(active!==playing){playing=active;try{portal?.features?.GameplayAPI?.[active?'start':'stop']()}catch{}}
}
function nativePause(v){nativeSleep=v;lifecycle()}
document.addEventListener('visibilitychange',lifecycle);
modal.addEventListener('cancel',e=>{if(adBusy){e.preventDefault();e.stopImmediatePropagation()}},{capture:true});
function nativeBack(){if(adBusy)return;if(modal.open){modal.oncancel?.();modal.close()}else if(screen!=='home')home();else Odyssey.minimize()}
function androidDone(id,ok){if(androidReply?.id===id){androidReply.resolve(ok);androidReply=null}}
async function adCall(full){
 if(channel==='android')return new Promise(resolve=>{
  let id=Date.now();androidReply={id,resolve};Odyssey.showAd(full,id)
 });
 if(channel==='pikabu'){
  const unit=portal.ads[full?'fullscreen':'rewarded'];
  if(!await unit.canShow())return false;
  const result=await unit.show();return full?!!result?.rendered:!!result?.reward
 }
 if(channel!=='yandex'||!portal)return false;
 return new Promise(resolve=>{
  let earned=false;
  portal.adv[full?'showFullscreenAdv':'showRewardedVideo']({callbacks:{
   onRewarded:()=>earned=true,onClose:shown=>resolve(full?!!shown:earned),onError:()=>resolve(false),onOffline:()=>resolve(false)
  }})
 })
}
async function advertise(kind){
 if(adBusy)return false;
 adBusy=true;countEvent(kind+'Request');lifecycle();
 const waitBox=document.createElement('div');waitBox.id='adWait';waitBox.setAttribute('role','status');waitBox.textContent='Загрузка видео…';(modal.open?modal:document.body).append(waitBox);
 app.inert=true;modal.inert=true;document.body.classList.add('waiting');
 let ok=false,t;
 try{ok=await Promise.race([adCall(kind==='interstitial'),new Promise(r=>t=setTimeout(()=>r(false),150000))])}catch{}
 finally{
  waitBox.remove();clearTimeout(t);androidReply=null;adBusy=false;app.inert=false;modal.inert=false;document.body.classList.remove('waiting');lifecycle();
  countEvent(kind+(ok?'Complete':'Failed'));save()
 }
 return ok
}
async function launchGame(){
 const startTime=performance.now();
 async function connect(){
  if(!['pikabu','yandex'].includes(channel))return;
  const script=document.createElement('script');
  script.src=channel==='pikabu'?'https://games.pikabu.ru/sdk/sdk.js':'/sdk.js';
  await new Promise((ok,no)=>{script.onload=ok;script.onerror=no;document.head.append(script)});
  portal=await(channel==='pikabu'?PkbSDK.init():YaGames.init());
  if(channel==='yandex'){
   portal.on?.('game_api_pause',()=>nativePause(true));
   portal.on?.('game_api_resume',()=>nativePause(false))
  }
 }
 let sent=false;
 function ready(){if(!portal||sent||!startedGame)return;sent=true;playing=false;
  try{if(channel==='pikabu')portal.gameStarted();else portal.features.LoadingAPI.ready()}catch{}lifecycle()}
 await Promise.race([connect().then(ready).catch(()=>{}),new Promise(r=>setTimeout(r,3500))]);
 setTimeout(()=>{$('dawn').remove();startedGame=true;ready();lifecycle()},Math.max(0,950-performance.now()+startTime))
}
const emblems={
 '🪙':'<circle cx="12" cy="12" r="10" fill="#ec942a" stroke="#ffe293" stroke-width="2"/><path fill="#fff3ba" d="M12 4L14 10L20 12L14 14L12 20L10 14L4 12L10 10Z"/>',
 '🌱':'<path fill="#abe978" d="M11 22V14Q2 14 2 5Q10 5 12 12Q13 2 23 2Q23 13 14 13V22Z"/>',
 '💧':'<path fill="#67d5f9" stroke="#ddfbff" d="M12 1C10 6 3 12 4 16A8 8 0 0 0 20 16C21 12 14 6 12 1Z"/><path stroke="white" fill="none" stroke-width="2" d="M8 13Q6 16 10 19"/>',
 '⚙':'<g stroke="currentColor" stroke-width="2.8" fill="none"><circle cx="12" cy="12" r="7"/><path d="M12 1V5M12 19V23M1 12H5M19 12H23M4 4L7 7M17 17L20 20M4 20L7 17M17 7L20 4"/></g><circle cx="12" cy="12" r="2" fill="currentColor"/>',
 '🎁':'<path d="M3 9H21V22H3Z" fill="#ff8565"/><path d="M12 9C-2 6 8 -3 12 9C16 -3 26 6 12 9M12 9V22M2 11H22" stroke="#ffe592" stroke-width="3" fill="none"/>',
 '⤨':'<path d="M2 6H5C11 6 12 18 18 18H22M2 18H5Q8 18 10 15M14 9Q16 6 19 6H22M18 2L22 6L18 10M18 14L22 18L18 22" stroke="currentColor" stroke-linejoin="round" fill="none" stroke-width="2"/>'
};
const portraits={'🦊':69,'🦉':70,'🦋':59,'🌿':0};
function decorate(node){
 if(node.nodeType===1){
  if(node.matches('svg,option,select,script,style,textarea,i.pic'))return;
  for(const child of [...node.childNodes])decorate(child);
 }else if(node.nodeType===3&&/[🦊🦉🦋🌿🪙🌱💧⚙🎁⤨]/u.test(node.data)&&!node.parentElement?.closest('svg,select,textarea')){
  const fragment=document.createDocumentFragment();
  for(const part of node.data.split(/([🦊🦉🦋🌿🪙🌱💧⚙🎁⤨])/u)){
   if(!part)continue;
   if(!emblems[part]&&!(part in portraits)){fragment.append(part);continue}
   const el=document.createElement('span');el.className='emblem';el.setAttribute('role','img');
   el.setAttribute('aria-label',({'🪙':'монеты','🌱':'семена','💧':'роса','⚙':'настройки','🎁':'подарок','⤨':'перемешать'})[part]||'аватар');
   el.innerHTML=emblems[part]?'<svg viewBox="0 0 24 24">'+emblems[part]+'</svg>':sprite(portraits[part]);fragment.append(el)
  }
  node.replaceWith(fragment)
 }
}
const artworkObserver=new MutationObserver(records=>{
 for(const mutation of records)for(const child of mutation.addedNodes)if(child.isConnected)decorate(child);
 lifecycle()
});
for(const el of [app,modal])artworkObserver.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
