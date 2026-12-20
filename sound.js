// Local audio preferences intentionally stay on this device.
const mixer = (() => {
 const prefs=[
  ['fx','Игровые звуки','wo-sound',70],
  ['score','Музыка','wo-melody',48],
  ['wild','Звуки природы','wo-river',36]
 ];
 const enabled={},vol={},bus={},wet={},fxSources=new Set();
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const existing=read(KEY)!==null;
 for(const [id,,key,def] of prefs){
   const saved=read(key),level=read('wo-volume-'+id);
   enabled[id]=saved===null?(id==='fx'||!existing&&!['0','false'].includes(read('wo-sound'))):!['0','false'].includes(saved);
   if(saved===null)write(key,id==='fx'?String(enabled[id]):+enabled[id]);
   vol[id]=level!==null&&Number.isFinite(+level)?Math.min(100,Math.max(0,+level)):def;
 }
 let ctx,master,clock,unlocked=false,paused=false,river,air,next=0,step=0,place='',birdAt=0,dropAt=0;
 const active=id=>enabled[id]&&vol[id]>0;
 const pitch=m=>440*2**((m-69)/12);
 const locationKey=()=>screen==='garden'||screen==='album'?'garden':screen==='game'?'puzzle':'harbour';
 const themes={harbour:'Золотой парус',puzzle:'Тихий перевал',garden:'Мятная поляна'};
 const rate={harbour:76,puzzle:68,garden:86};
 const rand=(a,b)=>a+(b-a)*Math.random();
 function gain(to,v){
  const node=ctx.createGain();node.gain.value=v;node.connect(to);return node
 }
 function glide(param,v,time=.065){
  param.cancelScheduledValues(ctx.currentTime);
  param.setTargetAtTime(v,ctx.currentTime,time)
 }
 function output(id){
  if(ctx)glide(bus[id].gain,active(id)?(vol[id]/100)**1.35:0,.018)
 }
 function connect(){
  if(ctx)return true;
  try{
   const Context=window.AudioContext||window.webkitAudioContext;
   if(!Context)return false;
   ctx=new Context();
   const limiter=ctx.createDynamicsCompressor();
   limiter.threshold.value=-10;limiter.knee.value=9;limiter.ratio.value=5;
   limiter.attack.value=.005;limiter.release.value=.24;limiter.connect(ctx.destination);
   master=gain(limiter,1.5);
   // Separate echoes before the faders so muting a layer also mutes its tail.
   for(const [id] of prefs){
    bus[id]=gain(master,0);
    output(id);
    const delay=ctx.createDelay(1);
    delay.delayTime.value=id==='fx'?.115:.275;
    const damp=ctx.createBiquadFilter();damp.frequency.value=2450;
    delay.connect(damp);damp.connect(gain(delay,.29));damp.connect(bus[id]);
    wet[id]=gain(delay,id==='fx'?.12:.23)
   }
   return true
  }catch{ctx=null;return false}
 }
 function route(source,id,pan,echo=true){
  let node=source;
  if(ctx.createStereoPanner){
   node=ctx.createStereoPanner();node.pan.value=pan;source.connect(node)
  }
  node.connect(bus[id]);if(echo)node.connect(wet[id])
 }
 function schedule(node,id,start,end){
  if(id==='fx'){
   fxSources.add(node);node.onended=()=>fxSources.delete(node)
  }
  node.start(start);node.stop(end)
 }
 // A rounded hammer attack, a drifting string layer, and a brighter plucked timbre.
 const patches={
  piano:[[1,1,1],[2.001,.32,.6],[3.007,.14,.38],[4.015,.046,.2],[1.002,.25,.76]],
  harp:[[1,1,1],[2,.24,.52],[3,.19,.3],[5,.09,.19]],
  strings:[[1,1,1],[1.004,.55,1],[1.996,.29,.88],[3.008,.10,.7]],
  glass:[[1,1,1],[2,.19,.47],[3.01,.07,.29],[4.13,.052,.25]],
  wood:[[1,1,1],[2.78,.24,.42],[4.5,.075,.29]]
 };
 const samples=new Map();
 function sample(type,midi){
  // Cache one octave-spaced bank. The samples are faded at both ends.
  const base=12*Math.round(midi/12),key=type+base;
  if(!samples.has(key)){
   const hz=pitch(base),sr=24000,len=type==='strings'?6:4,buf=ctx.createBuffer(1,sr*len,sr),out=buf.getChannelData(0);
   for(const [ratio,amp,decay] of patches[type]){
    const rad=2*Math.PI*ratio*hz/sr,fall=Math.exp(-1/(sr*decay*(type==='strings'?3.4:1.04)));
    let v=amp*.58;
    for(let i=0;i<out.length;i++){out[i]+=Math.sin(rad*i)*v;v*=fall}
   }
   samples.set(key,buf)
  }
  return [samples.get(key),2**((midi-base)/12)]
 }
 function note(id,n,t,d,v,type='piano',pan=0){
  const [buf,speed]=sample(type,n),src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=buf;src.playbackRate.value=speed;src.connect(g);route(g,id,pan);
  const a=g.gain,soft=type==='strings',end=t+Math.min(d,buf.duration/speed-.01);
  a.setValueAtTime(0,t);
  a.linearRampToValueAtTime(v,t+Math.min(d*.21,soft?.65:.009));
  if(id==='score'){
   a.exponentialRampToValueAtTime(v*(soft?.67:.22),t+(end-t)*.67);
  }
  a.exponentialRampToValueAtTime(.00004,end);
  schedule(src,id,t,end+.004)
 }
 // Scale degrees in D major. Each bar contains eight eighth-note positions.
 const scale=[0,2,4,5,7,9,11];
 const key=n=>62+12*Math.floor(n/7)+scale[(n%7+7)%7];
 const harmony=[
  [-7,-3,0,2,4],[-9,-5,-2,0,2],[-11,-7,-4,-2,1],[-10,-6,-3,-1,1],
  [-12,-8,-5,-3,0],[-13,-9,-6,-4,-2],[-10,-6,-3,0,1],[-7,-3,-1,1,4]
 ];
 const charts={
  harbour:{
   chords:[0,1,2,6,0,4,5,3,1,2,0,3,5,1,6,0],
   lead:['4..5.72.','0...2.4.','3..5.43.','1.......','2.1.0.2.','4..6.52.','3.2.1...','....1.3.',
         '5..7.94.','8.7.5...','4..0.24.','6.......','5.3.1.3.','2..0.2..','1.4.6.1.','0.......']},
  puzzle:{
   chords:[1,2,0,3,1,5,2,6,0,7,1,2,5,6,3,0],
   lead:['2...0...','...3..5.','4..2....','1.......','0...2...','3..1....','...0.3..','4.......',
         '7..4....','..6...4.','5...2...','3.......','1..3..5.','4...0...','1..4....','2.......']},
  garden:{
   chords:[2,0,5,3,2,1,6,0,2,0,1,4,5,2,3,0],
   lead:['5.7..5.3','2...4..2','1.3.5..3','4...1...','3..5.7..','9.7.5.2.','4.1...4.','7.......',
         '8..7.5.3','4..2.0..','2.5..7.5','4...2...','3.1..3.5','7.5..3..','1..4.6..','7.......']}
 };
 function score(t,beat){
  const chart=charts[place],bar=(step>>3)%16,k=step%8;
  const chord=harmony[chart.chords[bar]],line=chart.lead[bar][k];
  const quiet=place==='puzzle',garden=place==='garden';
  const pluck=garden?'harp':'piano';
  if(k===0){
   note('score',key(chord[0]),t,beat*9,.29,'piano',-.12);
   for(let i=2;i<=4;i++)note('score',key(chord[i]),t+.035,beat*9,.082,'strings',(i-3)*.52)
  }
  const pattern=quiet?[-1,-1,1,-1,3,-1,2,-1]:[-1,1,2,3,1,-1,4,2];
  const part=pattern[k];
  if(part>=0)note('score',key(chord[part]),t+.018,beat*5,k%2?.103:.124,pluck,k%3?.26:-.31);
  if(line!=='.')note('score',key(Number(line))+12,t+.009,beat*6,quiet?.177:.204,pluck,-.07);
  step=(step+1)%128
 }
 function noise(kind){
  const src=ctx.createBufferSource(),sr=24000;
  src.buffer=ctx.createBuffer(2,sr*8,sr);
  for(let ch=0;ch<2;ch++){
   const data=src.buffer.getChannelData(ch);
   let low=0,slow=0;
   for(let i=0;i<data.length;i++){
    const white=Math.random()*2-1;
    low+=.35*(white-low);slow+=.022*(white-slow);
    const swell=1+.22*Math.sin(2*Math.PI*i/data.length*(ch+2))+.12*Math.sin(2*Math.PI*i/data.length*7+ch);
    data[i]=(kind==='water'?low-slow:slow)*swell*Math.min(1,i/300,(data.length-i)/300)
   }
  }
  src.loop=true;
  const g=gain(bus.wild,0);src.connect(g);src.start();
  return {src,g}
 }
 function landscape(){
  if(!active('wild')){
   for(const bed of [river,air])if(bed){glide(bed.g.gain,0,.03);bed.src.stop(ctx.currentTime+.2)}
   river=air=null;return
  }
  river??=noise('water');air??=noise('wind');
  glide(river.g.gain,place==='garden'?.124:place==='puzzle'?.047:.079,.68);
  glide(air.g.gain,place==='harbour'?.30:.20,.8)
 }
 function chirp(id,t,start,peak,finish,d,amp,pan){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.connect(g);route(g,id,pan);
  o.frequency.setValueAtTime(start,t);
  o.frequency.exponentialRampToValueAtTime(peak,t+d*.44);
  o.frequency.exponentialRampToValueAtTime(finish,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+d*.23);
  g.gain.exponentialRampToValueAtTime(.00003,t+d);
  schedule(o,id,t,t+d)
 }
 function natural(t){
  if(t>birdAt){
   const pan=rand(-.75,.75),f=rand(1590,2230);
   chirp('wild',t,f,f*1.35,f*.98,.21,.041,pan);
   chirp('wild',t+.225,f*1.14,f*1.45,f*.81,.25,.034,pan);
   if(Math.random()>.5)chirp('wild',t+.54,f*1.28,f*1.08,f*.8,.16,.026,pan);
   birdAt=t+rand(6,12)*(place==='garden'?.68:place==='puzzle'?1.8:1)
  }
  if(t>dropAt){
   const f=rand(420,930);
   chirp('wild',t,f,f*1.6,f*1.71,.105,.023,rand(-.82,.82));
   dropAt=t+rand(.15,.83)
  }
 }
 function pump(){
  if(!ctx||blocked()||paused)return;
  const scene=locationKey(),t=ctx.currentTime;
  if(scene!==place){
   place=scene;step=0;next=t+.045;birdAt=t+rand(1.5,3.8);
   landscape()
  }
  if(active('wild'))natural(t+.02);
  if(!active('score'))return;
  const beat=30/rate[place];
  if(next<t-.05)next=t+.025;
  while(next<t+.15){score(next,beat);next+=beat}
 }
 function run(){
  if(!unlocked||blocked()||!prefs.some(([id])=>active(id))||!connect())return;
  paused=false;
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  if(!clock&&(active('score')||active('wild'))){
   if(active('wild')&&!river&&place===locationKey())landscape();
   pump();clock=setInterval(pump,80)
  }
 }
 function pause(){
  if(!ctx||paused)return;
  paused=true;clearInterval(clock);clock=null;
  for(const src of fxSources)src.stop();
  ctx.suspend().catch(()=>{})
 }
 function unlock(){
  if(blocked())return;
  unlocked=true;run()
 }
 for(const event of ['pointerdown','pointerup','keydown','touchend'])document.addEventListener(event,unlock,{capture:true,passive:true});
 function fx(name,value){
  if(!active('fx')||blocked()||!unlocked)return;
  run();if(!ctx)return;
  const t=ctx.currentTime+.008;
  function play(list,separation,duration,volume,type='glass'){
   list.forEach((n,j)=>note('fx',n,t+j*separation,duration,volume,type,(j%3-1)*.09))
  }
  switch(name){
   case 'tick':play([81],0,.052,.064,'wood');break;
   case 'lid':play([50,57],.075,.26,.13,'wood');break;
   case 'tap': play([76],0,.092,.088,'wood');break;
   case 'letter': case 'back':{
    const j=Math.max(0,value-1),n=62+[0,2,4,7,9,12,14,16,19,21][Math.min(j,9)];
    play([n],0,name==='back'?.14:.33,name==='back'?.094:.165,'harp');break
   }
   case 'word':play([69,74,78],.065,.64,.146);break;
   case 'bonus':play([71,76,81,83],.062,.53,.144);break;
   case 'again':play([69,66],.078,.17,.097,'wood');break;
   case 'miss':play([54,50],.07,.15,.097,'wood');break;
   case 'shuffle':play([67,71,74,79],.048,.25,.098,'harp');break;
   case 'hint':play([78,81,86],.082,.52,.123);break;
   case 'win':play([62,69,74,78,81],.084,.96,.149,'piano');break;
   case 'water':for(let i=0;i<4;i++)chirp('fx',t+i*.085,440+i*90,815+i*125,900+i*120,.127,.067,i*.14-.2);break;
   case 'crop':play([66,69,74,78],.105,.66,.15);break;
   case 'gift':play([74,78,81,86],.09,.67,.127);break;
   case 'plant':play([57,62],.08,.22,.115,'wood');break;
   default:play([69+12*Math.log2(value/440)],0,.4,.127)
  }
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest('button,[role="button"]');
  if(btn&&!btn.disabled&&!btn.matches('#shuffle,.companion,.care .gold,.wares button,.catalog button,.logbook .gold'))fx('tap')
 },true);
 function change(id,v,level){
  const key=prefs.find(p=>p[0]===id)[2];
  if(level){
   vol[id]=+v;write('wo-volume-'+id,v)
  }else{
   enabled[id]=v;write(key,id==='fx'?String(v):+v)
  }
  const row=$('mix-'+id);
  row.querySelector('output').textContent=vol[id]+'%';
  row.querySelector('[type=range]').disabled=!enabled[id];
  row.style.setProperty('--level',vol[id]+'%');
  if(ctx)output(id);
  const running=!!clock;unlock();
  if(ctx&&id==='wild'&&(running||!river))landscape();
  if(!active('wild')&&!active('score')){clearInterval(clock);clock=null}
  if(!level&&id==='fx'&&v)fx('word')
 }
 function settings(){
  travelDialog(`<section class="mixPanel">${closeTravel()}
   <div class="overline">Word Odyssey · 1.11.0</div><h2>Настройки звука</h2>
   ${prefs.map(([id,label],j)=>`<div id="mix-${id}" class="mixRow" style="--level:${vol[id]}%">
   <label><input type="checkbox" ${enabled[id]?'checked':''} onchange="mixer.change('${id}',this.checked,false)"><span></span>${label}</label>
   <div><input type="range" min="0" max="100" step="1" value="${vol[id]}" aria-label="Громкость · ${label}" ${enabled[id]?'':'disabled'} oninput="mixer.change('${id}',this.value,true)" onchange="${j===0?"mixer.fx('letter',3)":''}"><output>${vol[id]}%</output></div></div>`).join('')}
   <small>Тема «${themes[locationKey()]}»</small>
   <button class="gold" onclick="modal.close()">Готово</button></section>`)
 }
 return {fx,run,pause,change,settings}
})();
function settings(){mixer.settings()}
function tone(f=440){mixer.fx('tone',f)}
