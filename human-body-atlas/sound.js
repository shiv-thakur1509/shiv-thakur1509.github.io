/* Sound for the site. Web Audio only. Nothing is created or loaded until sound is on.
   Sound.page(hash, kind)  the page that is open now: kind is body, chapter, dept, list or login
   Sound.quiz(true|false)  call when a quiz starts and ends; the music fades out and back in */
(()=>{
const LEVEL={ambient:.25,focus:.18,intro:.35},FILE={ambient:'ambient.mp3',focus:'focus-music.mp3'},
 INTRO={cardiology:'cardiology',neurology:'neurology','respiratory-medicine':'respiratory',orthopaedics:'orthopedics'};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const heard=new Set;try{for(const d of JSON.parse(sessionStorage.getItem('intros')||'[]'))heard.add(d)}catch{}
const mark=(d,on)=>{on?heard.add(d):heard.delete(d);try{sessionStorage.setItem('intros',JSON.stringify([...heard]))}catch{}};
let on=ls('sound')=='1',vol=Math.min(1,Math.max(0,parseFloat(ls('soundVol')??'1')));if(!(vol>=0))vol=1;
let ctx=null,master,duck,music=null,intro=null,busyTill=0,turn=0,quiz=false,now={hash:'',kind:'body'},live=false,offT=0;
const files={},pos={},err={};

/* a gain that knows its own value at any moment, so a fade can start in the middle of another fade */
const fader=(out,v)=>{const g=ctx.createGain();g.gain.value=v;g.connect(out);let a=v,b=v,s=0,e=0;const at=t=>t>=e?b:t<=s?a:a+(b-a)*(t-s)/(e-s);
 return{g,at,to(x,sec,t=ctx.currentTime){const y=at(t),p=g.gain;p.cancelScheduledValues(ctx.currentTime);p.setValueAtTime(y,t);p.linearRampToValueAtTime(x,t+Math.max(.02,sec));a=y;b=x;s=t;e=t+Math.max(.02,sec)}}};
const load=f=>files[f]||(files[f]=fetch('audio/'+f).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(b=>{err[f]=0;ui();return b},()=>{delete files[f];err[f]=1;ui();return null}));
/* loop without a gap: cut the silence MP3 adds at both ends, then blend the last 8 ms into the first so there is no click. A track that already joins smoothly is left as it is */
function seamless(b){const n=b.length,c=b.numberOfChannels,D=[];for(let i=0;i<c;i++)D.push(b.getChannelData(i));const q=i=>D.every(d=>Math.abs(d[i])<1e-4),lim=Math.min(n>>2,Math.round(b.sampleRate*.055));let s=0,e=n;while(s<lim&&q(s))s++;while(n-e<lim&&q(e-1))e--;
 const x=D.every(d=>Math.abs(d[s]-d[e-1])<.015)?0:Math.min(Math.round(b.sampleRate*.008),(e-s)>>2),L=e-s-x,o=ctx.createBuffer(c,L,b.sampleRate);D.forEach((d,k)=>{const w=o.getChannelData(k);w.set(d.subarray(s,s+L));for(let i=0;i<x;i++){const u=i/x*Math.PI/2;w[i]=d[s+i]*Math.sin(u)+d[s+L+i]*Math.cos(u)}});return o}

function stopMusic(sec){const m=music;if(!m)return;music=null;const t=ctx.currentTime;pos[m.name]=(m.off+t-m.t0)%m.len;m.f.to(0,sec);m.src.stop(t+sec+.05);delete files[FILE[m.name]]}
async function play(name,sec,after=0){if(music&&music.name==name)return;stopMusic(Math.min(sec,1.2));const my=turn,raw=await load(FILE[name]);if(!raw||my!=turn||!live||music)return;
 const b=seamless(raw),src=ctx.createBufferSource(),f=fader(duck.g,0),t=Math.max(ctx.currentTime+.02,after),off=(pos[name]||0)%b.duration;src.buffer=b;src.loop=true;src.connect(f.g);src.start(t,off);f.to(LEVEL[name],sec,t);music={name,src,f,t0:t,off,len:b.duration}}
function stopIntro(sec=.6){const i=intro;if(!i)return false;intro=null;const t=ctx.currentTime;i.src.onended=null;if(t<i.t){try{i.src.stop()}catch{}i.src.disconnect();mark(i.dept,0);return true}i.f.to(0,sec);i.src.stop(t+sec+.02);busyTill=t+sec+.05;return true}
async function open(dept){const my=turn,f=`intro-${INTRO[dept]||'common'}.mp3`,t0=ctx.currentTime,next=now.kind=='login'?'ambient':'focus';stopMusic(1);load(FILE[next]);const b=await load(f);if(my!=turn||!live)return;if(!b)return play(next,3);
 const src=ctx.createBufferSource(),g=fader(duck.g,LEVEL.intro),t=Math.max(ctx.currentTime+.02,t0+1,busyTill);src.buffer=b;src.connect(g.g);src.start(t);intro={src,f:g,t,dept};mark(dept,1);src.onended=()=>{if(my==turn&&live){intro=null;play(next,3)}}}
/* decide what this page should sound like */
function apply(){if(!live)return;turn++;const cut=stopIntro(),{hash,kind}=now,d=hash.slice(3);if(quiz)return play(kind=='chapter'||kind=='dept'?'focus':'ambient',1.5);
 if(kind=='dept'&&!heard.has(d))return open(d);if(kind=='login'&&!heard.has('login'))return open('login');
 play(kind=='list'?(music?music.name:cut?'focus':'ambient'):kind=='body'||kind=='login'?'ambient':'focus',cut?3:1.5,cut?busyTill:0)}

const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function start(){if(!on)return;clearTimeout(offT);if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx=new C;master=fader(ctx.destination,0);duck=fader(master.g,quiz?0:1)}
 if(document.hidden)return;if(ctx.state!='running'){await Promise.race([ctx.resume().catch(()=>{}),wait(250)])}ui();if(!on||ctx.state!='running'||document.hidden)return;if(live)return;live=true;master.to(vol,.3);apply()}
function stop(){turn++;live=false;ui();if(!ctx)return;master.to(0,.35);const i=intro,m=music;intro=null;if(i){i.src.onended=null;if(ctx.currentTime<i.t)mark(i.dept,0)}music=null;if(m){pos[m.name]=(m.off+ctx.currentTime-m.t0)%m.len;delete files[FILE[m.name]]}
 const end=ctx.currentTime+.4;for(const x of[i,m])if(x){try{x.src.stop(end)}catch{}}offT=setTimeout(()=>{if(!on)ctx.suspend()},600)}
const blocked=()=>on&&ctx&&ctx.state!='running'&&!document.hidden;
const S=window.Sound={page(hash,kind){if(hash==now.hash&&kind==now.kind)return;now={hash,kind};box.classList.remove('open');fit();if(on)live?apply():start()},
 quiz(v){v=!!v;if(v==quiz)return;quiz=v;if(!ctx)return;if(v&&live&&intro){turn++;stopIntro();play('focus',1.5,busyTill)}duck.to(v?0:1,v?1:2)}};

/* button and slider */
const $=i=>document.getElementById(i),box=$('snd'),btn=$('sndB'),rng=$('sndV'),off=$('sndO'),msg=$('sndM');
const small=()=>innerWidth<=760;
function ui(){box.classList.toggle('on',on);btn.setAttribute('aria-pressed',on);btn.setAttribute('aria-label',on?'Sound is on':'Sound is off');btn.title=on?'Sound on':'Sound off';rng.value=Math.round(vol*100);rng.style.setProperty('--v',vol*100+'%');const b=blocked(),k=now.kind!='chapter'&&now.kind!='dept'?'ambient':'focus';box.classList.toggle('wait',!!b);msg.textContent=b?'Click anywhere to start':err[FILE[k]]?'Music could not load':'';msg.hidden=!msg.textContent||!on;fit()}
function fit(){const p=$('sndP');p.style.marginLeft='';if(small()&&box.classList.contains('open')&&on)p.style.marginLeft=Math.min(0,innerWidth-12-p.getBoundingClientRect().right)+'px'}
const set=v=>{on=v;ls('sound',v?'1':'0');ui();v?start():stop()};
let armed=0;/* the click that unlocks the sound must not also switch it off */
for(const n of['pointerdown','keydown'])btn.addEventListener(n,()=>{armed=blocked()?1:0},true);
btn.onclick=()=>{if(armed||blocked()){armed=0;start();box.classList.add('open');fit();return}if(!on){set(true);box.classList.add('open');fit()}else if(small()){box.classList.toggle('open');fit()}else set(false)};
off.onclick=()=>{set(false);box.classList.remove('open');btn.focus()};
rng.oninput=()=>{vol=rng.value/100;ls('soundVol',vol);ui();if(live)master.to(vol,.06)};
addEventListener('pointerdown',e=>{if(!box.contains(e.target))box.classList.remove('open')},true);
for(const n of['click','keydown','touchend'])addEventListener(n,e=>{if(btn.contains(e.target)&&blocked())armed=1;if(on&&(!ctx||ctx.state!='running'))start()},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ctx||!on)return;if(document.hidden)ctx.suspend();else if(live)ctx.resume().then(ui,ui);else start()});
ui();
})();
