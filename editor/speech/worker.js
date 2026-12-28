// Speech tools for VoiceCut and the video editor. Everything runs on this device from the files in this folder.
import './safari.js';
import {env,pipeline,WhisperTextStreamer,StyleTextToSpeech2Model,Tensor} from './lib/transformers.web.min.js';
import {phonemize} from './lib/phonemizer.js';
import {phrase,spell} from './hindi.js';
// the "remote" host is this folder on our own site: nothing is fetched from anywhere else
env.allowLocalModels=false;env.allowRemoteModels=true;env.remoteHost=new URL('./',import.meta.url).href;env.remotePathTemplate='{model}/';
env.backends.onnx.wasm.wasmPaths=new URL('./lib/',import.meta.url).href;env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,Math.max(1,(navigator.hardwareConcurrency||4)-1)):1;
const post=(m,x)=>self.postMessage(m,x||[]);
const files={};
const progress=d=>{if(d.status!=='progress'||!/onnx$/.test(d.file||''))return;files[d.file]=[d.loaded,d.total];const v=Object.values(files);post({t:'load',p:Math.min(.99,v.reduce((a,x)=>a+x[0],0)/v.reduce((a,x)=>a+x[1],0))});};
const opt={device:'wasm',dtype:'q8',progress_callback:progress};
const asrs={};let tts=null,tok=null;const voices={};

async function stt({pcm,lang}){
  // Hindi has its own model: it writes Hinglish and gives a time for every word
  const hi=lang==='hindi',name=hi?'whisper-hinglish':'whisper-base',asr=asrs[name]||(asrs[name]=await pipeline('automatic-speech-recognition',name,opt));
  post({t:'work',p:0});
  const SR=16000,WIN=28,total=pcm.length/SR,segs=[];let at=0;
  while(at<total-.1){ // one window at a time, cut at the quietest spot so words stay whole
    let end=Math.min(total,at+WIN);
    if(end<total){let best=Infinity,bt=end;for(let t=end-6;t<end;t+=.05){let e=0;const i0=Math.floor(t*SR);for(let i=i0;i<i0+1600;i+=4)e+=Math.abs(pcm[i]||0);if(e<best){best=e;bt=t+.05;}}end=bt;}
    const PAD=.4,cut=pcm.subarray(Math.floor(at*SR),Math.floor(end*SR)),part=new Float32Array(cut.length+PAD*SR),span=end-at;part.set(cut,PAD*SR); // without a short silence first the model often misses the first word
    let mx=0;for(const v of part)if(Math.abs(v)>mx)mx=Math.abs(v);
    if(mx>.004){
      const o={return_timestamps:hi?'word':true,language:hi?'en':lang,task:'transcribe',max_new_tokens:220,streamer:new WhisperTextStreamer(asr.tokenizer,{callback_function:()=>{},on_chunk_start:x=>post({t:'work',p:Math.min(.99,(at+Math.min(x,span))/total)})})};
      const r=await asr(part,o);
      for(const c of r.chunks||[]){const a=at+Math.max(0,(c.timestamp[0]??0)-PAD),b=at+Math.min((c.timestamp[1]??span+PAD)-PAD,span);if(c.text.trim()&&a<end)segs.push({text:c.text,a,b:Math.max(b,a+(hi?.08:.3))});}
    }
    at=end;post({t:'work',p:Math.min(.99,at/total)});
  }
  post({t:'done',segs,words:hi});
}
const PUNC=/([;:,.!?¡¿—…"«»“”()]+)/;
async function phones(text,hi,gb){
  if(hi)text=spell(text);
  const out=[];for(const part of text.split(PUNC)){if(!part.trim())continue;if(PUNC.test(part)){out.push(part+' ');continue;}
    out.push((/^\s/.test(part)&&out.length&&!out.at(-1).endsWith(' ')?' ':'')+(hi?await phrase(part,w=>phonemize(w,'en-us')):(await phonemize(part.trim(),gb?'en':'en-us')).join(' ')));}
  let p=out.join('').replace(/ʲ/g,'j').replace(/\s+/g,' ').trim();
  if(!hi)p=p.replace(/r/g,'ɹ').replace(/x/g,'k').replace(/ɬ/g,'l').replace(/(?<=nˈaɪn)ti(?!ː)/g,gb?'ti':'di').replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g,'z');
  return p;
}
function sentences(t){ // short pieces keep the voice natural and the model within its limit
  const s=t.replace(/[।॥]/g,'.').split(/(?<=[.!?…])\s+|\n+/).map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x)),out=[];
  for(let x of s){while(x.length>220){let i=x.lastIndexOf(',',220);if(i<60)i=x.lastIndexOf(' ',220);if(i<60)i=220;out.push(x.slice(0,i+1).trim());x=x.slice(i+1).trim();}if(x)out.push(x);}
  return out;
}
// Sets the length of every silence inside a sentence. marks = where its commas are (0 to 1): the pause nearest each comma stays, the rest are slips
function pauses(d,SR,marks,k,hi){
  const w=Math.round(SR*.01),n=Math.floor(d.length/w),e=new Float32Array(n);let pk=0;for(let i=0;i<n;i++){let s=0;for(let j=i*w;j<i*w+w;j++)s+=d[j]*d[j];e[i]=Math.sqrt(s/w);if(e[i]>pk)pk=e[i];}
  const th=Math.max(.003,pk*.035),runs=[];let a=-1;for(let i=0;i<=n;i++){if(i<n&&e[i]<th){if(a<0)a=i;}else if(a>=0){if(a>0&&i<n&&i-a>=5)runs.push({a:a*w,b:i*w});a=-1;}}
  for(const x of runs){const l=(x.b-x.a)/SR;x.t=hi?Math.min(l,.09):l;}
  for(const m of marks){let best=null,top=0;for(const x of runs){const far=Math.abs((x.a+x.b)/2/d.length-m),v=(x.b-x.a)/SR*Math.exp(-((far/.05)**2));if(!x.m&&far<.13&&v>top){top=v;best=x;}}
    if(best){const l=(best.b-best.a)/SR;best.m=1;best.t=(hi?Math.min(Math.max(l,.18),.24):l)*k;}}
  const F=Math.round(SR*.008),out=[];let from=0;
  for(const x of runs){const want=Math.round(x.t*SR),len=x.b-x.a;if(Math.abs(want-len)<w)continue;const half=Math.min(want,len)>>1,L=d.slice(from,x.a+half);for(let i=0;i<F&&i<L.length;i++)L[L.length-1-i]*=i/F;out.push(L);if(want>len)out.push(new Float32Array(want-half*2));from=x.b-half;for(let i=0;i<F;i++)d[from+i]*=i/F;}
  out.push(d.slice(from));const y=new Float32Array(out.reduce((s,x)=>s+x.length,0));let o=0;for(const x of out){y.set(x,o);o+=x.length;}return y;
}
async function speak({text,voice,speed,rest=.18,pause=1}){
  if(!tts){tok=(await (await fetch(new URL('./kokoro/tokenizer.json',import.meta.url))).json()).model.vocab;tts=await StyleTextToSpeech2Model.from_pretrained('kokoro',opt);}
  if(!voices[voice]){const r=await fetch(new URL('./kokoro/voices/'+voice+'.bin',import.meta.url));if(!r.ok)throw new Error('This voice could not be loaded');voices[voice]=new Float32Array(await r.arrayBuffer());}
  const SR=24000,list=sentences(text),chunks=[],segs=[];let n=0;const gap=Math.round(rest*pause*SR);
  for(let i=0;i<list.length;i++){post({t:'work',p:i/list.length,k:1/list.length});
    const ids=[...await phones(list[i],voice[0]==='h',voice[0]==='b')].map(c=>tok[c]).filter(x=>x!==undefined).slice(0,508),k=ids.length,input_ids=new Tensor('int64',[0,...ids,0].map(BigInt),[1,k+2]);
    const stops=new Set([...',;:—…–.!?'].map(c=>tok[c]));const {waveform}=await tts({input_ids,style:new Tensor('float32',voices[voice].slice(k*256,k*256+256),[1,256]),speed:new Tensor('float32',[speed],[1])});
    const d=waveform.data;let a=0,b=d.length;while(a<b&&Math.abs(d[a])<.004)a++;while(b>a&&Math.abs(d[b-1])<.004)b--;a=Math.max(0,a-600);b=Math.min(d.length,b+1200);
    const q=pauses(d.slice(a,b),SR,ids.flatMap((c,j)=>j<k-1&&stops.has(c)?[j/k]:[]),pause,voice[0]==='h');segs.push({text:list[i],a:n/SR,b:(n+q.length)/SR});chunks.push(q);n+=q.length;if(i<list.length-1){chunks.push(new Float32Array(gap));n+=gap;}}
  const pcm=new Float32Array(n);let o=0;for(const c of chunks){pcm.set(c,o);o+=c.length;}
  post({t:'done',pcm,sr:SR,segs},[pcm.buffer]);
}
self.onmessage=async({data:d})=>{try{await(d.t==='stt'?stt(d):speak(d));}catch(e){console.error(e);post({t:'error',m:/memory|alloc/i.test(String(e))?'This device does not have enough memory for this tool':'The speech tool failed: '+(e&&e.message||e)});}};
