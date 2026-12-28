// Voices, speaking types, ages and sound effects, shared by VoiceCut and the video editor
import {age as grow,loudness,limit} from './dsp.js';
export const SR=48000;
export const FX={none:'None',deep:'Deep',radio:'Radio',phone:'Phone',hall:'Big hall',echo:'Echo',robot:'Robot',mega:'Megaphone'};
export const FLAT={noise:false,clear:false,even:true,pitch:0,speed:1,fx:'none'};
export const VOICES={'Hindi':'hm_omega hm_psi hf_alpha hf_beta','English, American':'af_heart af_bella af_nicole af_aoede af_kore af_sarah af_nova af_alloy af_sky af_jessica af_river am_michael am_fenrir am_puck am_adam am_echo am_eric am_liam am_onyx am_santa','English, British':'bf_emma bf_isabella bf_alice bf_lily bm_george bm_fable bm_daniel bm_lewis'};
// How it is spoken. pace and rest shape the reading, set moves the sound controls
export const TYPE={normal:{n:'Normal'},news:{n:'News',pace:1,rest:.25,set:{clear:true}},story:{n:'Story',pace:.88,rest:.5,set:{pitch:-.5}},ad:{n:'Ad',pace:1,rest:.2,set:{pitch:.5,clear:true,fx:'radio'}},trailer:{n:'Trailer',pace:.84,rest:.6,set:{fx:'deep'}},calm:{n:'Calm',pace:.85,rest:.55,set:{pitch:-1}},energy:{n:'Energetic',pace:1.1,rest:.1,set:{pitch:1.5,clear:true}},whisper:{n:'Whisper',pace:.9,rest:.35,air:true}};
// m = man or boy, f = woman or girl. A boy starts from a woman's voice, which is closer to a child's
export const AGE={child:{m:{base:{h:'hf_beta',a:'af_heart',b:'bf_emma'},semi:2.5},f:{semi:4.5}},teen:{m:{semi:2.5,pace:1.05},f:{semi:1.8,pace:1.05}},adult:{m:{},f:{}},
  middle:{m:{semi:-2.4,pace:.94,dark:.15},f:{semi:-1.8,pace:.94,dark:.15}},senior:{m:{semi:-.8,pace:.82,shake:.012,breath:.5,dark:.4},f:{semi:-2.8,pace:.82,shake:.014,breath:.5,dark:.35}}};
export const AGES={child:'Child',teen:'Teenager',adult:'Young adult',middle:'Middle-aged',senior:'Senior'};
export function fillVoices(voice,type,age){
  for(const [g,l] of Object.entries(VOICES)){const o=document.createElement('optgroup');o.label=g;for(const v of l.split(' ')){const n=v.slice(3);o.append(new Option(n[0].toUpperCase()+n.slice(1)+(v[1]==='m'?', man':', woman'),v));}voice.append(o);}
  for(const [k,t] of Object.entries(TYPE))type.append(new Option(t.n,k));if(age){for(const [k,n] of Object.entries(AGES))age.append(new Option(n,k));age.value='adult';}
}
export async function at(x,from,to){if(from===to)return x.slice();const n=Math.max(1,Math.round(x.length*to/from)),c=new OfflineAudioContext(1,n,to),b=c.createBuffer(1,x.length,from),s=c.createBufferSource();b.copyToChannel(x,0);s.buffer=b;s.connect(c.destination);s.start();return (await c.startRendering()).getChannelData(0).slice();}
// Text to a finished voice. engine(message) must answer with the speech worker's result
export async function speak(engine,{text,voice,type='normal',age='adult',pace=1,pause=1}){
  const g=AGE[age][voice[1]],ty=TYPE[type],r=await engine({t:'tts',text,voice:g.base?g.base[voice[0]]:voice,speed:pace*(g.pace||1)*(ty.pace||1)*(voice[0]==='h'?1.06:1),rest:ty.rest,pause});
  let pcm=await at(r.pcm,r.sr,SR);if(g.semi)pcm=grow(pcm,SR,g);return {pcm,segs:r.segs,type:ty};
}
export async function effects(x,s){
  const tail=s.fx==='hall'?1.6:s.fx==='echo'?1.1:0,c=new OfflineAudioContext(1,x.length+Math.round(tail*SR),SR),b=c.createBuffer(1,x.length,SR),src=c.createBufferSource();b.copyToChannel(x,0);src.buffer=b;let n=src;
  const to=k=>{n.connect(k);n=k;return k;},f=(type,fr,g=0,q=.8)=>{const k=c.createBiquadFilter();k.type=type;k.frequency.value=fr;k.gain.value=g;k.Q.value=q;return to(k);},drive=a=>{const k=c.createWaveShaper(),v=new Float32Array(1025);for(let i=0;i<1025;i++)v[i]=Math.tanh((i/512-1)*a)/Math.tanh(a);k.curve=v;k.oversample='2x';return to(k);};
  const comp=(th,ra)=>{const k=c.createDynamicsCompressor();k.threshold.value=th;k.ratio.value=ra;k.attack.value=.004;k.release.value=.16;return to(k);},mix=(wet,g)=>{const a=c.createGain(),w=c.createGain();w.gain.value=g;n.connect(a);wet.connect(w);w.connect(a);n=a;};
  if(s.noise||s.clear)f('highpass',80);if(s.clear){f('peaking',260,-2.5,1);f('peaking',3400,3.5,.8);f('highshelf',9000,2.5);}if(s.even)comp(-26,3);
  if(s.fx==='deep')f('lowshelf',170,5);
  if(s.fx==='radio'){f('highpass',110);f('peaking',160,4,1);f('peaking',4200,4,.8);comp(-32,6);drive(1.6);}
  if(s.fx==='phone'){f('highpass',380,0,1);f('highpass',380);f('lowpass',3200,0,1);f('lowpass',3200);drive(3);}
  if(s.fx==='mega'){f('highpass',600);f('lowpass',4200);f('peaking',1800,8,1.4);drive(9);f('lowpass',5200);}
  if(s.fx==='robot'){const g=c.createGain(),o=c.createOscillator();g.gain.value=0;o.type='square';o.frequency.value=62;const sm=c.createBiquadFilter();sm.type='lowpass';sm.frequency.value=900;o.connect(sm);sm.connect(g.gain);o.start();to(g);const d=c.createDelay(.05),fb=c.createGain();d.delayTime.value=.009;fb.gain.value=.55;n.connect(d);d.connect(fb);fb.connect(d);mix(d,.7);}
  if(s.fx==='hall'){const L=Math.round(1.6*SR),ir=c.createBuffer(1,L,SR),d=ir.getChannelData(0);let r=7;for(let i=0;i<L;i++){r=r*16807%2147483647;d[i]=(r/1073741823.5-1)*Math.exp(-i/SR*3.6)*(i<SR*.02?i/(SR*.02):1);}const k=c.createConvolver();k.buffer=ir;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;n.connect(k);k.connect(lp);mix(lp,.5);}
  if(s.fx==='echo'){const d=c.createDelay(1),fb=c.createGain();d.delayTime.value=.27;fb.gain.value=.38;n.connect(d);d.connect(fb);fb.connect(d);mix(d,.42);}
  n.connect(c.destination);src.start();const y=(await c.startRendering()).getChannelData(0).slice();return s.even||s.fx!=='none'?loudness(y,SR,-16):limit(y,SR);
}
