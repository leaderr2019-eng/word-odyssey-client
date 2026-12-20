const compass='<svg class="compass" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="#ffe2a0"><circle cx="60" cy="60" r="44" stroke-width="2"/><circle cx="60" cy="60" r="39" stroke-width="4" stroke-dasharray="1 4.1"/><circle cx="60" cy="60" r="31"/></g><g class="needle">'+[45,135,225,315,0,90,180,270].map((r,i)=>'<g transform="rotate('+r+' 60 60) translate(60 60) scale('+(i<4?.53:1)+')"><path d="M0 -59 L12 0 H0Z" fill="#fff7cd"/><path d="M0 -59 L-12 0 H0Z" fill="#ffb63e"/></g>').join('')+'<circle cx="60" cy="60" r="10" stroke="#ffdf91" stroke-width="4" fill="#14787e"/></g></svg>';
function wordmark(){return '<div class="mark">'+compass+'<em>WORD</em><strong>ODYSSEY</strong><small>МИР СЛОВ</small></div>'}
function dust(n){return '<div class="dust" aria-hidden="true">'+Array.from({length:n},()=>'<i style="left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s"></i>').join('')+'</div>'}
const dawn=document.getElementById('dawn'),slowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
dawn.innerHTML=dust(25)+wordmark()+'<section><div class="loadBar"><i></i></div><output aria-live="polite">Открываем карту…</output></section>';
let loadStep=0;
function reportLoad(p,title){
 if(p<=loadStep)return;loadStep=p;
 dawn.querySelector('.loadBar i').style.width=p+'%';
 dawn.querySelector('output').textContent=title
}
const sleepFor=ms=>new Promise(r=>setTimeout(r,ms));
const startedAt=performance.now();
const prepared=Promise.allSettled(['harbour.webp','treasures.webp','view-0.webp','art.webp'].map(url=>{
 let img=new Image();img.src=url;return img.decode()
}).concat([document.fonts.load('700 36px Cinzel'),document.fonts.load('600 18px Lora','Путь'),document.fonts.load('800 14px Nunito','Играть')]));
reportLoad(17,'Открываем карту…');
async function enterWorld(connection){
 await Promise.all([Promise.race([prepared,sleepFor(4500)]),connection]);
 await sleepFor(Math.max(0,(slowMotion?0:1450)-(performance.now()-startedAt)));
 reportLoad(100,'В путь!');
 await sleepFor(slowMotion?0:350);
 dawn.classList.add('vanish');document.getElementById('app').inert=false;
 await sleepFor(slowMotion?0:460);dawn.remove()
}
