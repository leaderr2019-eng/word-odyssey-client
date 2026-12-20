let portal=null,adBusy=false,nativeSleep=false,pauseAt=0,playing=false,startedGame=false;
let tutorialWord='',award=0,nextAd=Date.now()+180000,between=0,androidReply=null;
// Count only visible time after the game is ready. A rewarded attempt
// always protects the next transition, even if the player skips the ad.
const adGap=180000;
let adHiddenAt=null, retryRewardAt=0, changingLevel=false;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)adHiddenAt??=Date.now();
 else if(adHiddenAt!==null){nextAd+=Date.now()-adHiddenAt;adHiddenAt=null}
});
function cooldownButtons(){
 retryRewardAt=Date.now()+15000;
 const buttons=document.querySelectorAll('button[data-ad]');
 for(const b of buttons)b.disabled=true;
 setTimeout(()=>{
  if(Date.now()>=retryRewardAt)for(const b of buttons)if(b.isConnected)b.disabled=false
 },15050)
}
function blocked(){return pkPaying||adBusy||document.hidden||nativeSleep}
function countEvent(k){const a=state.metrics??={};a[k]=(Number(a[k])||0)+1}
function extraSpin(){const a=initActivities();return a.spin===dayKey()&&a.extra!==dayKey()&&channel!=='web'}
function videoButton(kind,text){
 if(channel==='web'||(kind==='chest'&&state.chestDate===dayKey()))return '';
 if(isPremium()){
  if(kind==='hint'&&premiumHintUsed())return '';
  return '<button class="video" data-perk="'+kind+'" onclick="watch(this)">✦ '+text+'<small>Премиум</small></button>'
 }
 return '<button class="video" data-ad="'+kind+'" onclick="watch(this)" aria-label="'+text+' за просмотр рекламы"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1L11 6L2 11Z"/></svg> '+text+'<small>Реклама</small></button>'
}
async function continueGame(){
 if(blocked()||changingLevel||!modal.open||!modal.querySelector('.result'))return;
 changingLevel=true;
 try{
  if(!pkWorking&&!isPremium()&&!daily&&between>=4&&Date.now()>=nextAd){
   const shown=await advertise('interstitial');
   if(shown)between=0;
   nextAd=Date.now()+(shown?adGap:60000)
  }
  modal.close();if(daily)home();else start(false)
 }finally{changingLevel=false}
}
async function watch(btn){
 const kind=btn.dataset.ad||btn.dataset.perk,date=dayKey(),free=isPremium();
 if(btn.dataset.perk&&!free||free&&kind==='hint'&&premiumHintUsed())return;
 if(!free&&pkWorking){toast('Проверяем покупки…');return}
 if(!btn.isConnected||blocked()||btn.disabled||kind==='double'&&!award||kind==='spin'&&!extraSpin()||kind==='chest'&&state.chestDate===date)return;
 if(!free&&Date.now()<retryRewardAt){toast('Реклама пока недоступна. Попробуйте чуть позже');return}
 btn.disabled=true;
 const success=free||await advertise(kind);if(Date.now()>=retryRewardAt)btn.disabled=false;
 nextAd=Date.now()+adGap;
 if(!success||!btn.isConnected||date!==dayKey()||btn.closest('dialog')&&!modal.open){
  toast(success?'Открой награду снова':Date.now()<retryRewardAt?'Реклама недоступна. Попробуйте позже':'Просмотр прерван. Награда не выдана');return
 }
 countEvent(kind+(free?'Premium':'Paid'));
 if(kind==='hint'){if(free){progress().freeLetter=freeLetterKey();btn.remove()}hint(1,0,true);return}
 if(kind==='spin'){spinPrize(true);return}
 const value=kind==='double'?award:40;
 if(kind==='double')award=0;else state.chestDate=date;
 state.coins+=value;btn.remove();save();updateBar();
 if(kind==='chest'){revealGift(free?'Сундук Премиум':'Сундук за видео',[[5,value]],'chest');return}
 tone(920);toast('Получено · +'+value+' монет')
}
function lifecycle(){
 if(blocked()){
  if(!pauseAt)pauseAt=Date.now();
  if(drag){drag=false;selected=[];if($('wheel'))updateWheel()}
  mixer.pause()
 }else if(pauseAt){
  if(sprint&&$('sprintClock'))sprint.end+=Date.now()-pauseAt;
  pauseAt=0;mixer.run()
 }
 const active=startedGame&&!blocked()&&!modal.open&&screen==='game';
 if(active!==playing){playing=active;try{portal?.features?.GameplayAPI?.[active?'start':'stop']()}catch{}}
}
function nativePause(v){nativeSleep=v;lifecycle()}
document.addEventListener('visibilitychange',lifecycle);
modal.addEventListener('cancel',e=>{if(pkPaying||adBusy){e.preventDefault();e.stopImmediatePropagation()}},{capture:true});
function nativeBack(){if(adBusy)return;if(modal.open){modal.oncancel?.();modal.close()}else if(screen!=='home')home();else Odyssey.minimize()}
function androidDone(id,ok){if(androidReply?.id===id){androidReply.resolve(ok);androidReply=null}}
async function adCall(full){
 const unit=portal?.ads?.[full?'fullscreen':'rewarded'];
 let timer;
 try{
  if(!unit)return null;
  const available=await Promise.race([
   unit.canShow(),new Promise(resolve=>timer=setTimeout(()=>resolve(false),full?1800:3500))
  ]);
  if(!available||document.hidden||nativeSleep)return null;
  return await unit.show()
 }finally{clearTimeout(timer)}
}
async function advertise(kind){
 if(isPremium()||adBusy||pkPaying)return false;
 adBusy=true;countEvent(kind+'Request');lifecycle();
 const waitBox=document.createElement('div');waitBox.id='adWait';waitBox.setAttribute('role','status');waitBox.textContent=kind==='interstitial'?'Переход к следующему уровню…':'Загрузка рекламы…';(modal.open?modal:document.body).append(waitBox);
 app.inert=true;modal.inert=true;document.body.classList.add('waiting');
 const full=kind==='interstitial';
 let ok=false,t,result;
 try{
  result=await Promise.race([adCall(full),new Promise(r=>t=setTimeout(()=>r(null),150000))]);
  ok=result?.rendered===true&&(full||result.reward===true)
 }catch{}
 finally{
  waitBox.remove();clearTimeout(t);androidReply=null;adBusy=false;app.inert=false;modal.inert=false;document.body.classList.remove('waiting');lifecycle();
  if(!full&&!ok&&result?.rendered!==true)cooldownButtons();
  countEvent(kind+(ok?'Complete':result?.rendered?'Skipped':'Failed'));save()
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
 function ready(){if(!portal||sent||!startedGame)return;sent=true;playing=false;setTimeout(()=>pkRefresh(false,true),0);
  try{if(channel==='pikabu')portal.gameStarted();else portal.features.LoadingAPI.ready()}catch{}lifecycle()}
 await enterWorld(Promise.race([connect().then(ready).catch(()=>{}),new Promise(r=>setTimeout(r,3500))]));
 nextAd=Date.now()+adGap;adHiddenAt=document.hidden?Date.now():null;startedGame=true;ready();lifecycle()
}
const portraits={'🦊':12,'🦉':13,'🦋':14,'🌿':6,'🪙':5,'🌱':6,'💧':7,'⚙':11,'🎁':10};
const emblems={'❄':'<g fill="none" stroke="#bcefff" stroke-width="1.8" stroke-linecap="round">'+[0,60,120,180,240,300].map(a=>'<path transform="rotate('+a+' 12 12)" d="M12 12V1M8 4L12 7L16 4"/>').join('')+'</g>','⤨':'<path d="M2 6H5C11 6 12 18 18 18H22M2 18H5Q8 18 10 15M14 9Q16 6 19 6H22M18 2L22 6L18 10M18 14L22 18L18 22" stroke="currentColor" stroke-linejoin="round" fill="none" stroke-width="2"/>'};
function decorate(node){
 if(node.nodeType===1){
  if(node.matches('svg,option,select,script,style,textarea,i.pic'))return;
  for(const child of [...node.childNodes])decorate(child);
 }else if(node.nodeType===3&&/[🦊🦉🦋🌿🪙🌱💧⚙🎁⤨❄]/u.test(node.data)&&!node.parentElement?.closest('svg,select,textarea')){
  const fragment=document.createDocumentFragment();
  for(const part of node.data.split(/([🦊🦉🦋🌿🪙🌱💧⚙🎁⤨❄])/u)){
   if(!part)continue;
   if(!emblems[part]&&!(part in portraits)){fragment.append(part);continue}
   const el=document.createElement('span');el.className='emblem';el.setAttribute('role','img');
   el.setAttribute('aria-label',({'❄':'снежинки','🪙':'монеты','🌱':'семена','💧':'роса','⚙':'настройки','🎁':'подарок','⤨':'перемешать'})[part]||'аватар');
   el.innerHTML=emblems[part]?'<svg viewBox="0 0 24 24">'+emblems[part]+'</svg>':gem(portraits[part]);fragment.append(el)
  }
  node.replaceWith(fragment)
 }
}
const artworkObserver=new MutationObserver(records=>{
 for(const mutation of records)for(const child of mutation.addedNodes)if(child.isConnected)decorate(child);
 sceneChange();lifecycle()
});
for(const el of [app,modal])artworkObserver.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
