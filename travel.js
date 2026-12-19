const worlds=['Долина рассвета','Изумрудный лес','Острова мечты','Сады сакуры','Золотые пески','Северное сияние','Лавандовый край','Кленовый перевал','Альпийские луга','Маяк на краю света','Белый берег','Бамбуковая тропа','Хрустальный грот','Солнечные холмы','Долина ветров','Затерянный храм','Лес светлячков','Город каналов','Остров королей','Небесный архипелаг'];
const chapters=['Первые шаги','За поворотом','Приглашение в путь','Ветер странствий','На привале','Дальние тропы','Тихий час','В предгорьях','Путеводная звезда','За горизонтом'];
function worldIndex(){return Math.floor(state.level/500)%20}
function region(){return worlds[worldIndex()]}
function scenery(i=worldIndex()){app.style.setProperty('--scene','url(view-'+i+'.webp)')}
let cacheKey='',cacheLevel;
function level(){
 let p=progress(),day=ds.date||dayKey(),n=daily?[...day].reduce((a,c)=>a*31+c.charCodeAt(0),0):state.level;
 let legacy=!p.edition&&(p.found.length||p.bonus.length||p.revealed.length);
 if(legacy)return levels[n%levels.length];
 const k=(daily?'d':'c')+n;
 if(cacheKey===k)return cacheLevel;
 let record=campaign[n%campaign.length];
 if(!daily&&n>=10000){
  let base=reserve[(n-10000)%reserve.length];
  let seed=n+11;
  for(let offset=0;offset<reserve.length;offset++){
   base=reserve[(n-10000+offset)%reserve.length];
   let choices=vocabulary.filter(w=>fits(w,base));
   for(let j=choices.length-1;j;j--){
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
function preparePuzzle(){
 const p=progress();
 if(!p.found.length&&!p.bonus.length&&!p.revealed.length)p.edition=7;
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
function ico(name){return '<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>'}
function home(){
 drag=false;screen='home';daily=false;scenery();
 let n=state.level;
 app.innerHTML=header()+`<main class="landing"><div class="brand"><div>W O R D</div><h1>ODYSSEY</h1><small>✦　 М И Р　 С Л О В　 ✦</small></div>
 <div class="launch"><small>${n>=10000?'БЕСКОНЕЧНЫЙ МИР':'МИР '+(worldIndex()+1)+'　 /　 ГЛАВА '+(Math.floor(n%500/50)+1)}</small>
 <h2>${region()}</h2><div class="bar"><i style="width:${n%50*2}%"></i></div>
 <button class="gold play" onclick="start(false)">Играть <span>Уровень ${n+1}</span> ›</button>
 <div class="pair"><button onclick="start(true)">${ico('sun')}${state.daily===dayKey()?'День пройден':'Слово дня'}</button><button onclick="activities()">${ico('gift')}События</button></div>
 ${online.token?'<div class="syncStatus">'+esc(statusText)+'</div>':''}</div></main>
 <nav class="dock">${[['map','Карта','journey'],['garden','Сад','garden'],['gift','Лавка','shop'],['book','Альбом','album'],['crown','Рейтинг','ranking']].map(([i,n,f])=>`<button onclick="${f}()">${ico(i)}${n}</button>`).join('')}</nav>`;
 window.scrollTo(0,0)
}
function bonusCoins(){return daily?50:(state.level+1)%50===0?100:(state.level+1)%10===0?40:20}
addEventListener('resize',()=>{if(screen==='game'&&!modal.open)drawBoard()});
