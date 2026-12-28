// Sound tools: plain functions on mono Float32Array samples. No network, no browser objects.
const TAU=Math.PI*2;
export function fft(re,im,inv){
  const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  for(let L=2;L<=n;L<<=1){const h=L>>1,a=(inv?TAU:-TAU)/L,wr=Math.cos(a),wi=Math.sin(a);
    for(let i=0;i<n;i+=L){let cr=1,ci=0;for(let k=i;k<i+h;k++){const q=k+h,xr=re[q]*cr-im[q]*ci,xi=re[q]*ci+im[q]*cr;re[q]=re[k]-xr;im[q]=im[k]-xi;re[k]+=xr;im[k]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}}
  if(inv)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}
// Removes steady background noise: learns the noise from the quietest moments, then turns those frequencies down
export function denoise(x,sr,amount=1){
  if(amount<=0||x.length<sr*.3)return x.slice();
  const N=sr>30000?2048:1024,H=N>>2,B=N/2+1,F=Math.ceil(x.length/H)+4,win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=Math.sqrt(.5-.5*Math.cos(TAU*i/N));
  const re=new Float64Array(N),im=new Float64Array(N),mag=new Float32Array(F*B),en=new Float32Array(F);
  const load=f=>{const o=(f-3)*H;for(let i=0;i<N;i++){const p=o+i;re[i]=p>=0&&p<x.length?x[p]*win[i]:0;im[i]=0;}fft(re,im);};
  for(let f=0;f<F;f++){load(f);let e=0;for(let b=0;b<B;b++){const p=re[b]*re[b]+im[b]*im[b];mag[f*B+b]=p;e+=p;}en[f]=e;}
  const live=[...en.keys()].filter(f=>f>=3&&f<F-4&&en[f]>1e-9).sort((a,b)=>en[a]-en[b]),q=live.slice(0,Math.max(6,Math.floor(live.length*.1)));
  if(q.length<6)return x.slice();
  const noise=new Float32Array(B);for(const f of q)for(let b=0;b<B;b++)noise[b]+=mag[f*B+b]/q.length;
  const out=new Float32Array(x.length+N*2),floor=10**(-(6+20*amount)/20),prev=new Float32Array(B).fill(floor),g=new Float32Array(B);
  for(let f=0;f<F;f++){
    for(let b=0;b<B;b++){ // smoothed over neighbours so it does not sound watery
      const a=Math.max(0,b-2),z=Math.min(B-1,b+2);let p=0,k=0;for(let c=a;c<=z;c++){p+=mag[f*B+c];k+=noise[c];}
      const snr=p/(k*(1+2.2*amount)+1e-12);const t=Math.max(floor,snr<=1?0:Math.sqrt(1-1/snr));prev[b]=t>prev[b]?t*.8+prev[b]*.2:t*.35+prev[b]*.65;g[b]=prev[b];}
    load(f);for(let b=0;b<B;b++){re[b]*=g[b];im[b]*=g[b];if(b&&b<N/2){re[N-b]*=g[b];im[N-b]*=g[b];}}
    fft(re,im,true);const o=(f-3)*H;for(let i=0;i<N;i++)if(o+i>=0&&o+i<out.length)out[o+i]+=re[i]*win[i]*.5;
  }
  return out.slice(0,x.length);
}
// Changes length without changing pitch (rate 2 = twice as fast)
export function stretch(x,sr,rate){
  if(Math.abs(rate-1)<.005||x.length<sr*.1)return x.slice();
  const N=Math.round(sr*.04)&~1,H=N>>1,S=Math.round(sr*.012),L=Math.floor(x.length/rate),out=new Float32Array(L+N),win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(TAU*i/N);
  let last=0;for(let i=0;i<N&&i<x.length;i++)out[i]+=x[i]*(i<H?1:win[i]);
  for(let o=H;o<L;o+=H){
    const want=Math.round(o*rate),nat=last+H;let best=-Infinity,bp=want;
    for(let d=-S;d<=S;d+=2){const p=want+d;if(p<0||p+H>=x.length||nat+H>=x.length)continue;let c=0,e=1e-9;for(let i=0;i<H;i+=4){c+=x[p+i]*x[nat+i];e+=x[p+i]*x[p+i];}c/=Math.sqrt(e);if(c>best){best=c;bp=p;}}
    for(let i=0;i<N&&bp+i<x.length;i++)if(bp+i>=0)out[o+i]+=x[bp+i]*win[i];last=bp;
  }
  return out.slice(0,L);
}
export function resample(x,ratio){ // ratio 2 = half as many samples
  if(Math.abs(ratio-1)<1e-4)return x.slice();
  const L=Math.floor(x.length/ratio),out=new Float32Array(L),c=Math.min(1,1/ratio)*.97,W=Math.ceil(12/c);
  for(let i=0;i<L;i++){const p=i*ratio,k=Math.floor(p);let s=0,g=0;for(let j=k-W+1;j<=k+W;j++){const d=(p-j),t=d*c*Math.PI,w=Math.abs(t)<1e-6?1:Math.sin(t)/t,h=w*(.5+.5*Math.cos(Math.PI*d/W));g+=h;if(j>=0&&j<x.length)s+=x[j]*h;}out[i]=s/g;}
  return out;
}
export const pitch=(x,sr,semi)=>{const r=2**(semi/12);return Math.abs(semi)<.05?x.slice():resample(stretch(x,sr,1/r),r);};
// Moves a grown-up voice to another age: size of the voice (pitch), a shaky pitch, breath and less brightness
export function age(x,sr,{semi=0,shake=0,breath=0,dark=0}){
  let y=pitch(x,sr,semi);
  if(shake){const n=y.length,o=new Float32Array(n),W=TAU/sr;for(let i=0;i<n;i++){const d=Math.sin(i*W*5.3)*.7+Math.sin(i*W*3.1+1)*.3,p=i+shake*sr*d/(TAU*5.3),k=Math.floor(p),f=p-k;const a=y[k]||0,b=y[k+1]||0;o[i]=(a+(b-a)*f)*(1-shake*6*(.5+.5*Math.sin(i*W*5.3+.8)));}y=o;}
  if(breath||dark){let e=0,lp=0,ns=0,r=7;const a=1-Math.exp(-TAU*3200/sr),h=1-Math.exp(-TAU*1800/sr);
    for(let i=0;i<y.length;i++){e+=(Math.abs(y[i])-e)*.002;lp+=(y[i]-lp)*a;r=r*16807%2147483647;const w=r/1073741823.5-1;ns+=(w-ns)*h;y[i]=y[i]*(1-dark)+lp*dark+(w-ns)*e*breath;}}
  return y;
}
// Turns a voice into a whisper: keeps the mouth shapes (the smooth outline of the spectrum), swaps the buzz for air
export function whisper(x,sr){
  const N=1024,H=256,B=N/2,out=new Float32Array(x.length+N),win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=Math.sqrt(.5-.5*Math.cos(TAU*i/N));
  const re=new Float64Array(N),im=new Float64Array(N),m=new Float32Array(B+1),R=Math.max(2,Math.round(170*N/sr));let r=7;
  for(let o=-N+H;o<x.length;o+=H){let e=0;for(let i=0;i<N;i++){const v=x[o+i]||0;e+=v*v;re[i]=v*win[i];im[i]=0;}if(e<1e-7)continue;fft(re,im);for(let b=0;b<=B;b++)m[b]=re[b]*re[b]+im[b]*im[b];
    for(let b=0;b<=B;b++){let s=0,k=0;for(let c=Math.max(0,b-R);c<=Math.min(B,b+R);c++){s+=m[c];k++;}const f=b*sr/N,a=Math.sqrt(s/k)*(f<250?f/250*.3:f<1200?.3+.7*(f-250)/950:1.25);r=r*16807%2147483647;const t=r/2147483647*TAU;re[b]=a*Math.cos(t);im[b]=b&&b<B?a*Math.sin(t):0;if(b&&b<B){re[N-b]=re[b];im[N-b]=-im[b];}}
    fft(re,im,true);for(let i=0;i<N;i++)if(o+i>=0)out[o+i]+=re[i]*win[i]*.5;}
  return loudness(out.slice(0,x.length),sr,-20);
}
// Loudness in dB of the parts where someone is speaking
export function speechLevel(x,sr){
  const w=Math.round(sr*.4),h=w>>2,p=[];for(let i=0;i+w<=x.length||!p.length;i+=h){let s=0;const e=Math.min(x.length,i+w);for(let j=i;j<e;j++)s+=x[j]*x[j];p.push(s/Math.max(1,e-i));if(e>=x.length)break;}
  const a=p.filter(v=>v>1e-7);if(!a.length)return-Infinity;const m=a.reduce((s,v)=>s+v,0)/a.length,b=a.filter(v=>v>m*.1);return 10*Math.log10(b.reduce((s,v)=>s+v,0)/b.length);
}
export function loudness(x,sr,target=-16){
  const l=speechLevel(x,sr);if(l===-Infinity)return x.slice();const g=Math.min(30,10**((target-l)/20));return limit(x.map(v=>v*g),sr);
}
export function limit(x,sr,ceil=.89){ // looks 4 ms ahead so peaks are turned down, never clipped
  const A=Math.round(sr*.004),R=Math.exp(-1/(sr*.08)),n=x.length,need=new Float32Array(n),out=new Float32Array(n);
  const dq=[];let head=0;for(let i=n-1;i>=0;i--){const v=Math.abs(x[i]);while(dq.length>head&&Math.abs(x[dq[dq.length-1]])<=v)dq.pop();dq.push(i);while(dq[head]>i+A)head++;const m=Math.abs(x[dq[head]]);need[i]=m>ceil?ceil/m:1;}
  let g=1;for(let i=0;i<n;i++){g=need[i]<g?Math.max(need[i],g-(g-need[i])*(4/A)-1e-5):1-(1-g)*R;if(g>need[i]&&Math.abs(x[i])*g>ceil)g=ceil/Math.abs(x[i]);out[i]=x[i]*g;}
  return out;
}
// Where someone is speaking: [[start,end],…] in seconds
export function speechParts(x,sr){
  const w=Math.round(sr*.02),n=Math.floor(x.length/w),e=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(let j=i*w;j<i*w+w;j++)s+=x[j]*x[j];e[i]=Math.sqrt(s/w);}
  const s=[...e].sort((a,b)=>a-b),fl=s[Math.floor(n*.1)]||0,pk=s[Math.floor(n*.95)]||0,th=Math.max(fl*2.2,pk*.05,.0006),out=[];let a=-1;
  for(let i=0;i<=n;i++){if(i<n&&e[i]>th){if(a<0)a=i;}else if(a>=0){const p=out[out.length-1];if(p&&a*.02-p[1]<.16)p[1]=i*.02;else out.push([a*.02,i*.02]);a=-1;}}
  return out.filter(p=>p[1]-p[0]>.05);
}
// Quietest point near t, so a cut never lands in the middle of a sound
export function quiet(x,sr,t,r=.05){
  const w=Math.round(sr*.006);let best=Infinity,bt=t;for(let d=-r;d<=r+1e-9;d+=.003){const c=Math.round((t+d)*sr);if(c-w<0||c+w>=x.length)continue;let s=0;for(let i=c-w;i<c+w;i++)s+=x[i]*x[i];s*=1+Math.abs(d)*6;if(s<best){best=s;bt=t+d;}}
  return bt;
}
// Joins the kept parts with short fades so there are no clicks
export function splice(x,sr,keep){
  const F=Math.round(sr*.006),p=keep.map(([a,b])=>[Math.max(0,Math.round(a*sr)),Math.min(x.length,Math.round(b*sr))]).filter(([a,b])=>b-a>F*2),n=p.reduce((s,[a,b])=>s+b-a,0),out=new Float32Array(n);let o=0;
  p.forEach(([a,b],k)=>{const L=b-a;for(let i=0;i<L;i++){let g=1;if(i<F&&(k||a>0))g=i/F;if(L-i<F&&(k<p.length-1||b<x.length))g=Math.min(g,(L-i)/F);out[o+i]=x[a+i]*g;}o+=L;});
  return out;
}
export function wav(x,sr){
  const b=new ArrayBuffer(44+x.length*2),v=new DataView(b),t=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  t(0,'RIFF');v.setUint32(4,36+x.length*2,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);t(36,'data');v.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,x[i]))*32767,true);return b;
}
