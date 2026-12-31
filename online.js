const HOST='https://word-odyssey-api-po92.onrender.com';
const LEGACY_HOST='https://word-odyssey-server.onrender.com';let OKEY='wo-online';
let online={};
try{
 const profile=JSON.parse(localStorage.getItem(OKEY)||'{}');
 if(profile&&typeof profile==='object'&&!Array.isArray(profile)){
  online=profile;
  // The new Render service uses the same production database and accounts.
  if(typeof online.url==='string'&&online.url.replace(/\/$/,'')===LEGACY_HOST){
   online.url=HOST;localStorage.setItem(OKEY,JSON.stringify(online));
  }
 }
}catch{ /* The local game remains available if the profile cache is unreadable. */ }
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canon=x=>JSON.stringify(x,(_,v)=>v && typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
let busy=false, timer, conflict=null, statusText='На устройстве', tab=1, boards, started=false;
function storeProfile(){localStorage.setItem(OKEY,JSON.stringify(online))}
function notice(s){
 statusText=s;
 for(let el of document.querySelectorAll('.syncStatus'))el.textContent=s;
 if($('resolve'))$('resolve').hidden=!conflict;
}
function plan(ms=900){
 clearTimeout(timer);
 if(!started||!online.token||conflict||signingIn)return;
 if(online.base!==canon(state))notice('Изменения на устройстве');
 timer=setTimeout(()=>sync(),ms);
}
async function api(path,body,account=online){
 const headers={};
 if(body)headers['Content-Type']='application/json';
 if(account.pk&&path!='/ranking')headers.Authorization='Pikabu '+await pkProof(account.pk);
 else if(account.token&&path!='/ranking')headers.Authorization='Bearer '+account.id+'.'+account.token;
 const r=await fetch(HOST+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(path==="/pikabu/profile"||path==="/pikabu/link"?18000:85000)});
 if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{code:r.status});
 return r.json();
}
function adopt(d,account=online){
 if(!d.save?.garden||!Array.isArray(d.save.found))throw Error('save');
 localStorage.setItem('wo-before-restore',JSON.stringify({state,online}));
 online={...account,...d.profile,url:HOST,proofs:[],round:null,goal:d.profile.score,revision:d.revision,base:canon(d.save)};
 localStorage.setItem(KEY,JSON.stringify(d.save));storeProfile();location.reload();
}
function describe(s){return 'Уровень '+Number(s.level+1)+' · '+Number(s.coins)+' монет · урожай '+Number(s.garden?.harvests||0)}
function resolveCloud(){
 if(!conflict||busy)return;
 show('Две версии игры','<p>На устройстве</p><b>'+describe(state)+'</b><p>В облаке</p><b>'+describe(conflict.save)+'</b><p>Выбранная версия заменит другую целиком.</p><button onclick="chooseCloud(true)">Взять из облака</button> <button onclick="chooseCloud(false)">Оставить местную</button>');
}
function chooseCloud(remote){
 if(!conflict||busy||!confirm(remote?'Заменить местный прогресс облачным?':'Заменить облачный прогресс местным?'))return;
 modal.close();
 if(remote)return adopt(conflict);
 localStorage.setItem('wo-cloud-backup',JSON.stringify(conflict.save));
 online.base=canon(conflict.save);online.revision=conflict.revision;storeProfile();conflict=null;sync();
}
async function sync(restore=false,linking=false){
 if(!online.token||signingIn&&!linking)return; if(busy){if(!restore)plan(1800);return;}
 if(conflict&&!restore)return resolveCloud();
 if(online.url&&online.url.replace(/\/$/,'')!==HOST)return notice('Профиль другого сервера');
 busy=true;clearTimeout(timer);notice('Сверяем прогресс…');
 try{
  const d=await api('/save');
  Object.assign(online,d.profile);storeProfile();
  let local=canon(state),remote=canon(d.save);
  if(restore){
   if(!d.save)return notice('Облако пока пусто');
   if(confirm('Восстановить из облака? '+describe(d.save)))return adopt(d);
   return notice('Восстановление отменено');
  }
  if(d.save&&remote!==local&&remote!==online.base){
   if(!linking&&local===online.base&&['home','ranking'].includes(screen)&&!modal.open&&!sprint)return adopt(d);
   conflict=d;notice('Выбери версию в профиле');return;
  }
  if(d.profile.rules!==9||d.profile.answerEdition!==answerEdition)return notice('Нужно обновить сервер · прогресс сохранён на устройстве');
  online.revision=d.revision;collectCredit();local=canon(state);
  const sent=state.level;
  if(remote!==local){
   const out=await api('/save',{revision:d.revision,save:JSON.parse(local),proofs:online.proofs||[]});
   online.revision=out.revision;Object.assign(online,out.profile);
   if(out.verified)toast('Кубок недели · +1 очко');
  }
  online.proofs=(online.proofs||[]).filter(p=>p.level>=sent);
  localStorage.setItem(KEY,JSON.stringify(state));online.base=local;storeProfile();
  notice('Синхронизировано · № '+online.revision);
  if(screen==='ranking'){drawProfile();if($('ranks'))loadRanking()}
  if(local!==canon(state))plan();
 }catch(e){
  if(e.code===422)return notice('Проверь сохранение · сервер отклонил данные');notice(e.code===401?'Нет доступа к профилю':e.code===409?'Версия изменилась, сверяем…':'Сохранено локально · повторим позже');
  if(e.code!==401)timer=setTimeout(()=>sync(),e.code===409?1200:30000);
 }finally{busy=false;if(screen==='game'&&online.rules===9&&online.base===canon(state))requestRound()}
}
const tiers=['Бронзовая','Серебряная','Золотая','Платиновая','Алмазная','Мастерская','Легендарная'];
const steps=[0,5,15,30,50,80,120];
const tier=n=>steps.filter(x=>x<=n).length-1;
function transfer(out){
 if(!crypto.subtle)return show('Перенос','Открой игру через HTTPS или локальный файл в Chrome.');
 show(out?'Перенос профиля':'Вход по файлу',`<p>${out?'Сначала синхронизируй прогресс. Файл даёт доступ к аккаунту. Храни его и пароль отдельно.':'Выбери файл .wo и введи пароль. Загрузится последнее облачное сохранение.'}</p>
 <form onsubmit="transferFile(event,${out})">${out?'':'<input type="file" id="source" required accept=".wo">'}
 <input type="password" id="pass" required minlength="12" placeholder="Пароль от 12 символов">
 ${out?'<input type="password" id="again" required placeholder="Повтори пароль">':''}
 <button class="gold">${out?'Скачать':'Восстановить'}</button><p id="result"></p></form>`);
}
async function transferFile(e,out){
 e.preventDefault();if(busy)return;
 let result=$('result'),password=$('pass').value;
 if(out&&password!==$('again').value){result.textContent='Пароли различаются';return}
 busy=true;result.textContent='Подождите…';
 try{
  const enc=new TextEncoder(),file=out?null:$('source').files[0];
  if(file?.size>2048)throw Error();
  const data=out?crypto.getRandomValues(new Uint8Array(28)):new Uint8Array(await file.arrayBuffer());
  const raw=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  let mode={name:'AES-GCM',iv:data.slice(16,28)};
  if(out){
   const payload=enc.encode(JSON.stringify({id:online.id,token:online.legacyToken||online.token}));
   const blob=new Blob([data,await crypto.subtle.encrypt(mode,key,payload)]);
   if(window.Odyssey){let r=new FileReader();r.onload=()=>Odyssey.exportProfile(r.result.split(',')[1]);result.textContent='Выбери папку для сохранения файла.';r.readAsDataURL(blob);return}let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='WordOdyssey.wo';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   result.textContent='Сохрани файл. Пароль восстановить нельзя.';
  }else{
   const account=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(mode,key,data.slice(28))));
   if(!/^[a-f0-9]{32}$/.test(account.id)||!/^[a-f0-9]{64}$/.test(account.token))throw Error();
   const d=await api('/save',undefined,account);
   if(!d.save){result.textContent='В облаке пока нет прогресса';return}
   if(result.isConnected&&modal.open&&confirm('Заменить местную игру? '+d.profile.name+' · '+describe(d.save)))adopt(d,account);
   else result.textContent='Отменено';
  }
 }catch{result.textContent='Проверь файл, пароль и подключение к серверу.'}
 finally{busy=false;if(online.token&&online.base!==canon(state))plan()}
}
function bootCloud(){
 started=true;
 if(online.token)plan(4000);
 addEventListener('online',()=>plan(50));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)plan(200)});
}
