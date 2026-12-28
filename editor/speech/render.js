// Heavy sound work off the main thread. Keeps the original and its cleaned copy so small edits stay quick.
import {denoise,splice,stretch,pitch} from './dsp.js';
let src=null,sr=48000,clean=null,cleanAmt=-1;
self.onmessage=({data:d})=>{try{
  if(d.pcm){src=d.pcm;sr=d.sr;clean=null;cleanAmt=-1;return;}
  let x=src;if(d.noise>0){if(cleanAmt!==d.noise){clean=denoise(src,sr,d.noise);cleanAmt=d.noise;}x=clean;}
  x=splice(x,sr,d.keep);x=pitch(x,sr,d.pitch);x=stretch(x,sr,d.speed);self.postMessage({id:d.id,x},[x.buffer]);
}catch(e){self.postMessage({id:d.id,err:String(e&&e.message||e)});}};
