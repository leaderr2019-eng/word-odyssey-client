// Pikabu only. Never persist SDK tokens.
const pkItems=[
 ['premium','Премиум навсегда',299],['coins500','500 монет',49],
 ['coins1200','1 200 монет',99],['coins3000','3 000 монет',199],['coins7000','7 000 монет',399]
];
let pkWorking=false,pkPaying=false,pkRows=[],pkOwner='',pkReady='',pkLog=[],pkLoaded=false;
function pkAccount(){
 const u=portal?.player;
 return online.token&&u?.isAuthorized&&u.id?online.id+':'+u.id:''
}
function isPremium(){return !!pkOwner&&pkOwner===pkAccount()}
function freeLetterKey(){return daily?'d'+ds.date:'l'+state.level}
function premiumHintUsed(){return progress().freeLetter===freeLetterKey()}
function pkApply(d,account){
 if(!d?.success||account!==pkAccount())throw Error('profile');
 const was=isPremium();
 pkOwner=d.premium?account:'';
 pkLog=d.history||[];
 if(isPremium()&&!was){
  for(const btn of document.querySelectorAll('button[data-ad]')){
   const k=btn.dataset.ad;
   btn.outerHTML=videoButton(k,{hint:'Буква',chest:'Сундук · 40 монет',spin:'Ещё раз',double:'Удвоить · ещё '+award+' монет'}[k])
  }
 }
 if(d.credit>(state.paid||0)&&!busy&&!conflict&&online.base===canon(state)){
  online.credit=d.credit;collectCredit();storeProfile();plan(50)
 }else if(d.credit>(state.paid||0))plan(200)
}
function pkView(note=''){
 const root=$('pkView');if(!root||!modal.open)return;
 const active=pkAccount(), ready=active&&active===pkReady&&!pkWorking&&!conflict;
 const buttons=pkItems.map(([sku,title,rub])=>{
  const product=pkRows.find(r=>r.id===sku&&r.price===rub*100&&r.currencyCode==='RUB');
  const owned=sku==='premium'&&isPremium();
  const price=owned?'Активен':product?esc(product.formattedPrice||rub+' ₽'):pkLoaded?'Недоступно':rub+' ₽';
  return '<button class="pkLine" '+(ready&&product&&!owned?'':'disabled')+' onclick="pkBuy(\''+sku+'\')">'+gem(sku==='premium'?2:5)+'<span>'+title+'</span><b>'+price+'</b></button>'
 }).join('');
 const history=active===pkReady&&active?pkLog.map(r=>'<p>'+esc(pkItems.find(x=>x[0]===r.sku)?.[1]||r.sku)+' · '+new Date(r.granted_at).toLocaleDateString('ru-RU')+'<br>№ '+esc(r.receipt)+'</p>').join(''):'';
 root.innerHTML='<p role="status">'+esc(note)+'</p>'+buttons+
 '<p>Премиум убирает рекламу на Пикабу. Без видео доступны буква на уровне, удвоение награды, ежедневный сундук и второе вращение.</p>'+
 (!online.token||conflict?'<button class="gold" onclick="modal.close();ranking()">Открыть профиль</button>':
 '<button '+(pkWorking?'disabled':'')+' onclick="pkRefresh(true)">'+(active?'Проверить покупки':'Войти на Пикабу')+'</button>')+
 (history?'<details><summary>История · до 30 покупок</summary>'+history+'</details>':'')
}
function pkOpen(){
 travelDialog('<section class="pkPanel">'+closeTravel()+'<div class="overline">Пикабу Игры</div><h2>Премиум и монеты</h2><div id="pkView"></div></section>');
 pkView('Загрузка…');pkRefresh()
}
async function pkSettle(r,account,player){
 if(!r||!pkItems.some(x=>x[0]===r.productId)||account!==pkAccount()||
   r.developerPayload!=='wo1:'+online.id||r.isConsumable!==(r.productId!=='premium'))throw Error('profile');
 const d=await api('/pikabu/claim',{player,purchase:await pkWait(r.getSignedData()),purchaseId:r.purchaseId,productId:r.productId});
 pkApply(d,account);
 if(r.isConsumable&&!(await pkWait(portal.store.consumePurchase(r.purchaseId)))?.success)throw Error('pending');
 return d
}
function pkWait(p){
 let t;return Promise.race([p,new Promise((_,reject)=>t=setTimeout(()=>reject(Error('timeout')),12000))]).finally(()=>clearTimeout(t))
}
async function pkRefresh(login=false,auto=false){
 if(pkWorking)return;
 pkWorking=true;pkReady='';pkLog=[];pkRows=[];pkLoaded=false;
 let msg='Проверяем покупки…',pending=false;
 pkView(msg);
 try{
  if(!online.token){msg='Создай облачный профиль или восстанови его из файла .wo.';return}
  if(!portal?.store){msg='Магазин доступен в игре на Пикабу.';return}
  if(login&&!portal.player.isAuthorized){
   pkPaying=true;lifecycle();try{await portal.auth.openAuthDialog()}finally{pkPaying=false;lifecycle()}
  }
  const account=pkAccount();
  if(!account){msg='Для оплаты войди на Пикабу.';return}
  if(busy)await pkWait(new Promise(resolve=>{let attempts=0;const wait=()=>busy&&++attempts<110?setTimeout(wait,100):resolve();wait()}));
  if((!auto||!online.revision)&&!busy&&!conflict)await sync();
  if(conflict||!online.revision){msg='Сначала синхронизируй прогресс в профиле.';return}
  const player=await pkWait(portal.player.getSignedData());
  const d=await api('/pikabu/status',{player});
  pkApply(d,account);
  const receipts=await pkWait(portal.store.getPurchases());
  for(const r of receipts){
   if(r.productId==='premium'&&d.premium)continue;
   pending=true;await pkSettle(r,account,player);pending=false
  }
  pkRows=await pkWait(portal.store.getProducts());pkLoaded=true;
  if(account!==pkAccount())throw Error('profile');
  pkReady=account;
  msg='Профиль · '+online.name+' · '+state.coins+' монет. Оплата через Пикабу без подписки.'
 }catch(e){
  msg=pending?'Покупка ожидает сверки. Не плати повторно. Восстанови исходный профиль и нажми «Проверить покупки».':
   e.code===409?'Этому аккаунту нужен исходный облачный профиль.':'Магазин пока недоступен. Повтори проверку позже.'
 }finally{pkWorking=false;pkView(msg)}
}
function pkBuy(sku){
 if(pkWorking||!pkReady||pkReady!==pkAccount()||conflict)return;
 const [id,title,rub]=pkItems.find(x=>x[0]===sku);
 if(!pkRows.some(x=>x.id===id&&x.price===rub*100&&x.currencyCode==='RUB')||id==='premium'&&isPremium())return;
 $('pkView').innerHTML='<h3>'+title+' · '+rub+' ₽</h3><p>Облачный профиль <b>'+esc(online.name)+'</b><br>Пикабу · '+esc(portal.player.name)+'</p><p>Первая покупка связывает эти два аккаунта. Для восстановления сохрани файл .wo и пароль к нему. Монеты поступят на общий баланс профиля. Премиум действует только на Пикабу.</p><button class="gold" onclick="pkOrder(\''+sku+'\')">К оплате · '+rub+' ₽</button> <button onclick="pkView()">Назад</button>'
}
async function pkOrder(sku){
 const account=pkAccount();
 if(pkWorking||!account||account!==pkReady||conflict||adBusy)return;
 pkWorking=pkPaying=true;pkReady='';lifecycle();let msg='Проверь покупки перед повторной оплатой.';
 pkView('Оплата через Пикабу…');
 try{
  const result=await portal.store.purchase({productId:sku,developerPayload:'wo1:'+online.id});
  if(!result.success){
   if(result.reason==='USER_CANCELLED'){msg='Оплата отменена.';pkReady=account}
   return
  }
  if(result.purchase.productId!==sku)throw Error('sku');
  const d=await pkSettle(result.purchase,account,await pkWait(portal.player.getSignedData()));
  pkReady=account;
  msg=sku==='premium'?'Премиум активен':d.fresh?'Монеты зачислены в облако. Баланс обновится при синхронизации.':'Эта покупка уже учтена.'
 }catch{msg='Проверь покупки. Если деньги списаны, не плати повторно.'}
 finally{pkPaying=pkWorking=false;lifecycle();pkView(msg);if(!modal.open)toast(msg)}
}
