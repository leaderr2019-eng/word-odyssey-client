const worlds=['Долина рассвета','Изумрудный лес','Острова мечты','Сады сакуры','Золотые пески','Северное сияние','Лавандовый край','Кленовый перевал','Альпийские луга','Маяк на краю света','Белый берег','Бамбуковая тропа','Хрустальный грот','Солнечные холмы','Долина ветров','Затерянный храм','Лес светлячков','Город каналов','Остров королей','Небесный архипелаг'];
const chapters=['Первые шаги','За поворотом','Приглашение в путь','Ветер странствий','На привале','Дальние тропы','Тихий час','В предгорьях','Путеводная звезда','За горизонтом'];
function worldIndex(){return Math.floor(state.level/500)%20}
function region(){return worlds[worldIndex()]}
function scenery(i=worldIndex()){app.style.setProperty('--scene','url(view-'+i+'.webp)')}
let cacheKey='',cacheLevel;
function puzzleNumber(){return daily?[...(ds.date||dayKey())].reduce((a,c)=>a*31+c.charCodeAt(0),0):state.level}
function level(){
 const n=puzzleNumber();
 const k=(daily?'d':'c')+n;
 if(cacheKey===k)return cacheLevel;
 let record=campaign[n%campaign.length];
 if(!daily&&n>=10000){
  let base=reserve[(n-10000)%reserve.length];
  let seed=n+11;
  for(let offset=0;offset<reserve.length;offset++){
   base=reserve[(n-10000+offset)%reserve.length];
   let choices=vocabulary.filter(w=>fits(w,base));
   if(!choices.length)continue;
   for(let j=choices.length-1;j>0;j--){
    let i=(seed=seed*16807%2147483647)%(j+1);
    [choices[i],choices[j]]=[choices[j],choices[i]]
   }
   let anchor=choices.reduce((a,b)=>a.length>b.length?a:b,'');
   const {placed}=build(anchor,choices);
   if(placed.length>=3&&[...base].every(c=>placed.some(({w})=>w.split(c).length>=base.split(c).length))){
    record=[base,...placed.map(({w,x,y,d})=>[w,x,y,d])];break
   }
  }
 }
 const [base,...rows]=record,cells=new Map();
 const placed=rows.map(([w,x,y,d])=>{
  [...w].forEach((c,j)=>cells.set([x+j*(1-d),y+j*d].join(','),c));
  return {w,x,y,d}
 });
 cacheKey=k;return cacheLevel={base,cells,placed}
}
const answerEdition=8;
const revisedPuzzles=new Set([163,176,183,192,208,266,291,364,402,537,542,547,558,637,658,703,921,996,1007,1059,1216,1232,1243,1329,1349,1382,1464,1479,1494,1516,1559,1663,1847,1863,1916,1924,2034,2049,2089,2110,2160,2179,2254,2257,2275,2279,2295,2305,2334,2391,2511,2542,2561,2588,2600,2788,2796,2815,2984,3011,3033,3060,3123,3125,3169,3258,3277,3281,3323,3327,3361,3411,3459,3511,3518,3529,3531,3543,3564,3586,3635,3658,3684,3755,3780,3825,3829,3927,3929,3981,4010,4026,4030,4044,4054,4131,4170,4186,4216,4237,4327,4362,4369,4370,4379,4393,4396,4428,4439,4508,4515,4664,4714,4728,4742,4750,4846,4868,4869,4895,4903,4912,4916,4949,4963,4964,5001,5014,5042,5057,5064,5104,5110,5127,5147,5162,5231,5240,5275,5332,5411,5427,5460,5472,5475,5481,5514,5539,5541,5552,5631,5650,5673,5727,5817,5856,5886,5953,5964,5996,6001,6026,6052,6058,6066,6132,6151,6184,6221,6228,6235,6236,6300,6307,6395,6409,6417,6425,6430,6450,6514,6515,6521,6565,6579,6581,6587,6607,6632,6740,6747,6792,6806,6843,6849,6859,6862,6876,6896,6979,6996,6998,7057,7110,7124,7163,7215,7283,7354,7378,7396,7402,7418,7422,7430,7434,7461,7463,7465,7467,7468,7474,7498,7500,7524,7525,7535,7537,7557,7593,7656,7681,7692,7713,7750,7772,7779,7787,7809,7827,7837,7844,7930,7943,8000,8007,8042,8043,8097,8098,8121,8154,8164,8191,8199,8207,8229,8271,8319,8322,8398,8421,8422,8471,8487,8498,8503,8521,8541,8558,8587,8601,8603,8637,8647,8692,8728,8742,8789,8802,8809,8830,8837,8857,8880,8882,8896,8901,8920,8968,8989,9000,9003,9023,9024,9041,9048,9072,9084,9107,9109,9114,9129,9144,9159,9161,9163,9205,9208,9235,9251,9281,9312,9335,9337,9347,9351,9362,9369,9382,9437,9441,9453,9473,9489,9499,9503,9545,9559,9569,9588,9632,9635,9666,9743,9783,9794,9796,9800,9825,9854,9859,9930,9931,9968,9969,9983]);
function preparePuzzle(){
 const p=progress();
 if(!p.found.length&&!p.bonus.length&&!p.revealed.length){p.edition=answerEdition;return}
 const l=level(),answers=l.placed.map(a=>a.w);
 const index=daily?puzzleNumber()%campaign.length:state.level;
 const changed=(!p.edition || (p.edition<answerEdition && (index>=campaign.length||revisedPuzzles.has(index))) ||
   p.found.some(w=>!answers.includes(w)) || p.revealed.some(k=>!l.cells.has(k)));
 const bonus=[...new Set(p.bonus)].filter(w=>vocabulary.includes(w)&&fits(w,l.base)&&!answers.includes(w));
 if(!changed&&bonus.length===p.bonus.length)return;
 if(changed){
  // Keep matching words, then transfer one credit per replaced answer.
  const prior=[...new Set(p.found)],count=Math.min(prior.length,answers.length-1);
  const keep=prior.filter(w=>answers.includes(w));
  p.found=[...keep,...answers.filter(w=>!keep.includes(w))].slice(0,count);
  // Relocate hints to cells that are still hidden, without another charge.
  const hidden=new Set(l.cells.keys());
  for(const a of l.placed)if(p.found.includes(a.w)){
   for(let j=0;j<a.w.length;j++)hidden.delete([a.x+j*(1-a.d),a.y+j*a.d].join(','))
  }
  const hints=[...new Set(p.revealed)];
  const kept=hints.filter(k=>hidden.delete(k));
  p.revealed=[...kept,...hidden].slice(0,hints.length)
 }
 p.bonus=bonus;p.edition=answerEdition;save()
}
const glyphs={
 garden:'M12 22V10M12 17Q2 17 2 7Q12 7 12 17M12 12Q12 2 22 2Q22 12 12 12',
 book:'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',
 crown:'M3 6L8 11L12 3L16 11L21 6L19 17H5ZM6 21H18',
 map:'M2 5L9 2L15 6L22 3V19L15 22L9 18L2 21ZM9 2V18M15 6V22',
 sun:'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12',
 gift:'M3 11H21V6H3ZM5 11V21H19V11M12 6V21M12 6C1 6 9 -4 12 6C23 6 15 -4 12 6',
 star:'M12 2L14 9L22 12L14 15L12 22L10 15L2 12L10 9Z'
};
function ico(name){const id=({map:0,garden:1,gift:10,book:3,crown:4,sun:15})[name];if(id!==undefined)return gem(id);return '<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>'}
function home(){clearGuide();if(pkPending)setTimeout(()=>{if(pkPending&&!modal.open&&screen==='home')joinStart()},0);
 drag=false;screen='home';daily=false;scenery();
 let n=state.level;
 app.innerHTML=header()+`<main class="landing"><div class="brand">${wordmark()}</div>${dust(14)}
 <div class="launch"><small>${n>=10000?'БЕСКОНЕЧНЫЙ МИР':'МИР '+(worldIndex()+1)+'　 /　 ГЛАВА '+(Math.floor(n%500/50)+1)}</small>
 <h2>${region()}</h2><div class="route" aria-label="До бонуса осталось уровней: ${10-n%10}">
 ${Array.from({length:10},(_,i)=>'<i class="'+(i<n%10?'past':i===n%10?'here':'')+'"></i>').join('')}
 ${gem(2)}<b>Ур. ${n-n%10+10}</b></div>
 <button class="gold play" onclick="start(false)">Играть <span>Уровень ${n+1}</span></button>
 <div class="pair"><button onclick="start(true)">${ico('sun')}${state.daily===dayKey()?'День пройден':'Слово дня'}</button><button onclick="activities()">${ico('gift')}События</button></div>
 ${online.token?'<div class="syncStatus">'+esc(statusText)+'</div>':''}</div></main>
 <nav class="dock">${[['map','Карта','journey'],['garden','Сад','garden'],['gift','Лавка','shop'],['book','Альбом','album'],['crown','Рейтинг','standings']].map(([i,n,f])=>`<button onclick="${f}()">${i==='gift'?gem(2):ico(i)}${n}</button>`).join('')}</nav>`;
 window.scrollTo(0,0)
}
function bonusCoins(){return daily?50:(state.level+1)%50===0?100:(state.level+1)%10===0?40:20}
addEventListener('resize',()=>{if(screen==='game'&&!modal.open)drawBoard()});
