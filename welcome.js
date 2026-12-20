// The SDK is the login authority. Account caches are separate from guest saves.
const pkFaces=['🌿','🦊','🦋','🦉'];
let signingIn=false,pkSequence=0,pkPending=false;
function currentPk(){return portal?.player?.isAuthorized===true?portal.player.id:''}
async function pkProof(id){
 if(!id||currentPk()!==id)throw Error('account');
 const jwt=await pkWait(portal.player.getSignedData());
 if(currentPk()!==id||!jwt)throw Error('account');
 return jwt
}
function welcomeBox(content){
 travelDialog('<section id="joinBox"><div class="overline">WORD ODYSSEY · ПИКАБУ</div>'+content+'</section>')
}
function joinLater(){
 ++pkSequence;signingIn=false;if(online.token)plan();modal.close();modal.oncancel=null;
 if(screen==='ranking')ranking()
}
const joinSkip='<button class="joinSkip" type="button" onclick="joinLater()">Продолжить без привязки</button>';
function joinError(e){
 const msg=e.code===409?'Профиль уже связан с аккаунтом. Проверь вход или восстанови исходный профиль.':
 e.code===403?'Не удалось подтвердить вход. Войди на Пикабу заново.':
 e.code===400?'Проверь имя и аватар.':
 'Сейчас нет связи с облаком. Прогресс на устройстве сохранён.';
 welcomeBox('<h2>Профиль Пикабу</h2><p>'+msg+'</p><button class="gold" onclick="joinStart()">Повторить</button>'+joinSkip)
}
function joinForm(){
 const name=String(portal.player.name||'').trim().slice(0,24);
 welcomeBox('<h2>Добро пожаловать<br>в Мир слов!</h2><p>Выбери аватар и имя для рейтинга. Их увидят другие игроки.</p>'+
 '<form id="joinForm" onsubmit="joinSubmit(event)"><fieldset><legend>Твой аватар</legend>'+
 pkFaces.map((v,i)=>'<label><input type="radio" name="face" value="'+i+'" '+(i===1?'checked':'')+' aria-label="'+['Росток','Лис','Бабочка','Сова'][i]+'"><span>'+gem([6,12,14,13][i])+'</span></label>').join('')+
 '</fieldset><label for="joinName">Имя в игре · 2–24 символа</label><input id="joinName" autocomplete="off" placeholder="Твой ник" value="'+esc(name)+'" required minlength="2" maxlength="24">'+
 '<small>Сохраним твой прогресс в облаке и привяжем к этому аккаунту Пикабу.</small><button class="gold" type="submit">Начать путешествие</button></form>'+
 '<button class="joinSkip" onclick="joinImport()">У меня есть файл .wo</button>'+joinSkip)
}
function joinImport(){joinLater();transfer(false)}
async function joinSubmit(e){
 e.preventDefault();
 const name=$('joinName'),value=name.value.trim();
 name.setCustomValidity(value.length<2||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)?'Выбери другое имя, от 2 до 24 символов':'');
 name.oninput=()=>name.setCustomValidity('');
 if(!name.reportValidity())return;
 await joinStart('create',{name:value,avatar:pkFaces[Number(new FormData(e.target).get('face'))],save:structuredClone(state)})
}
async function joinLogin(){
 if(signingIn||pkPaying)return;
 pkPaying=true;lifecycle();
 try{await portal.auth.openAuthDialog()}catch{}finally{pkPaying=false;lifecycle()}
 if(currentPk())joinStart()
}
function restorePk(d,id,action){
 if(!d.profile?.id||!d.save?.garden||id!==currentPk())throw Error('missing');
 const baseKey='word-odyssey-v01',baseOnline='wo-online';
 const same=online.id===d.profile.id,guest=!online.token;
 const ns=':pk:'+d.profile.id;
 // Preserve unsynced local changes and let the existing conflict UI arbitrate.
 const saved=same?online:JSON.parse(localStorage.getItem(baseOnline+ns)||'null');
 const previous=same?state:JSON.parse(localStorage.getItem(baseKey+ns)||'null');
 const dirty=saved?.id===d.profile.id&&previous&&canon(previous)!==saved.base;
 const clash=dirty&&canon(d.save)!==saved.base&&canon(previous)!==canon(d.save);
 const legacy=same&&!online.pk;
 const previousToken=legacy?online.token:saved?.legacyToken;
 clearTimeout(timer);
 KEY=baseKey+ns;OKEY=baseOnline+ns;
 online={...d.profile,pk:id,token:'sdk',url:HOST,legacyToken:previousToken,
  revision:d.revision,proofs:dirty?saved.proofs||[]:[],goal:d.profile.score,
  base:dirty?saved.base:canon(d.save)};
 state=dirty?previous:d.save;
 conflict=clash?d:null;
 localStorage.setItem(KEY,JSON.stringify(state));storeProfile();
 if(legacy||guest&&action==='create'){
  // Keep the new save scoped to this profile rather than carrying it to a new guest.
  if(legacy)localStorage.removeItem(baseOnline);
  localStorage.removeItem(baseKey)
 }
 modal.oncancel=null;modal.close();statusText='Профиль Пикабу · '+online.name;
 initActivities();home();
 if(conflict){resolveCloud();return}
 collectCredit();setTimeout(()=>{plan(300);pkRefresh(false,true)},0)
}
async function joinStart(action='lookup',details={}){
 if(signingIn||pkPaying||adBusy||online.pk)return;
 if(!currentPk()){
  welcomeBox('<h2>Мир слов</h2><p>Войди через Пикабу, чтобы продолжить игру на другом устройстве.</p>'+
   (portal?.auth?'<button class="gold" onclick="joinLogin()">Войти на Пикабу</button>':'<p>Открой игру на площадке Пикабу.</p>')+joinSkip);return
 }
 pkPending=false;const id=currentPk(),seq=++pkSequence;
 signingIn=true;
 welcomeBox('<h2>Ищем твой профиль…</h2><p role="status">Сверяем прогресс с облаком</p>'+(action==='lookup'?joinSkip:''));
 modal.oncancel=e=>{if(action!=='lookup'){e.preventDefault();return}++pkSequence;signingIn=false};
 try{
  clearTimeout(timer);
  if(busy)await pkWait(new Promise(resolve=>{let i=0;const check=()=>busy&&++i<110?setTimeout(check,100):resolve();check()}));
  if(busy||conflict)throw {code:409};
  if(action==='link'){
   if(!online.token)throw Error('missing');
   await sync(false,true);
   if(conflict||!online.revision||online.base!==canon(state))throw {code:409}
  }
  if(seq!==pkSequence)return;
  const player=await pkProof(id);
  const d=await api(action==='link'?'/pikabu/link':'/pikabu/profile',{action,player,...details},action==='link'?online:{});
  if(seq!==pkSequence||!$('joinBox')||!modal.open||id!==currentPk())return;
  if(d.linked){
   if(online.token&&online.id!==d.profile.id){
    welcomeBox('<h2>Найден другой профиль</h2><p>На Пикабу — '+esc(d.profile.name)+'. На устройстве — '+esc(online.name)+'. Сохранения останутся раздельными.</p><button id="switchPk" class="gold">Открыть профиль Пикабу</button>'+joinSkip);
    $('switchPk').onclick=()=>restorePk(d,id,action)
   }else restorePk(d,id,action)
  }else if(online.token){
   welcomeBox('<h2>Продолжить игру?</h2><p>Привязать профиль «'+esc(online.name)+'» (уровень '+(state.level+1)+') к аккаунту Пикабу «'+esc(portal.player.name)+'»? Прогресс и покупки останутся с этим профилем. Сменить привязку в игре нельзя.</p><button class="gold" onclick="joinStart(\'link\')">Привязать профиль</button>'+joinSkip)
  }else joinForm()
 }catch(e){if(seq===pkSequence&&$('joinBox')&&modal.open)joinError(e)}
 finally{if(seq===pkSequence){signingIn=false;modal.oncancel=null;if(online.token&&!online.pk)plan()}}
}
function pkWelcome(){
 const begin=()=>{
  if(online.pk&&online.pk!==currentPk()){location.reload();return}
  if(!startedGame||online.pk||signingIn||pkPaying)return;
  if((screen==='home'||screen==='ranking')&&!modal.open)joinStart();
  else if(currentPk()){pkPending=true;toast('Профиль Пикабу проверим в главном меню.')}
 };
 portal.on?.('userAuthorized',begin);
 if(currentPk())begin();
 else if(!online.token&&portal.auth){
  try{if(localStorage.getItem('wo-pk-intro'))return;localStorage.setItem('wo-pk-intro','1')}catch{}
  begin()
 }
}
