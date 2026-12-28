// Hindi (Devanagari) to IPA, in the notation the Kokoro voices expect.
const C={क:'k',ख:'kʰ',ग:'ɡ',घ:'ɡʰ',ङ:'ŋ',च:'ʧ',छ:'ʧʰ',ज:'ʤ',झ:'ʤʰ',ञ:'ɲ',ट:'ʈ',ठ:'ʈʰ',ड:'ɖ',ढ:'ɖʰ',ण:'ɳ',त:'t',थ:'tʰ',द:'d',ध:'dʰ',न:'n',प:'p',फ:'pʰ',ब:'b',भ:'bʰ',म:'m',य:'j',र:'r',ल:'l',व:'ʋ',श:'ʃ',ष:'ʃ',स:'s',ह:'h',ळ:'l'};
const N={क:'k',ख:'kʰ',ग:'ɡ',ज:'z',ड:'ɽ',ढ:'ɽʰ',फ:'f',य:'j'}; // letters with a nukta
const V={अ:'ə',आ:'aː',इ:'ɪ',ई:'iː',उ:'ʊ',ऊ:'uː',ऋ:'rɪ',ए:'eː',ऐ:'ɛː',ओ:'oː',औ:'ɔː',ऑ:'ɔː',ऍ:'æ'};
const M={'ा':'aː','ि':'ɪ','ी':'iː','ु':'ʊ','ू':'uː','ृ':'rɪ','े':'eː','ै':'ɛː','ो':'oː','ौ':'ɔː','ॉ':'ɔː','ॅ':'æ'};
const ODD={यह:'jˈeː',वह:'ʋˈoː',ये:'jˈeː',वो:'ʋˈoː',है:'hɛː',हैं:'hɛ̃ː',में:'mẽː',और:'ˈɔːr',न:'nə',व:'ʋə',कि:'kɪ',पर:'pˈər'};
export function word(w){
  w=w.normalize('NFD').replace(/ँ/g,'ं');const odd=ODD[w];if(odd)return odd;
  const u=[]; // {c: consonants, v: vowel or null, sch: inherent vowel, nas}
  let c='';const ch=[...w];
  for(let i=0;i<ch.length;i++){const x=ch[i];
    if(C[x]){let k=C[x];if(ch[i+1]==='़'){k=N[x]||k;i++;}
      const nx=ch[i+1];if(x==='ज'&&nx==='्'&&ch[i+2]==='ञ'){c+='ɡj';i+=2;}else c+=k;
      const n2=ch[i+1];if(n2==='्'){i++;if(i===ch.length-1){u.push({c,v:null});c='';}else c+='\u0001';}
      else if(M[n2]){u.push({c,v:M[n2]});c='';i++;}else{u.push({c,v:'ə',sch:1});c='';}}
    else if(V[x])u.push({c:'',v:V[x]});
    else if(x==='ं'&&u.length)u.at(-1).nas=1;
    else if(x==='ः'&&u.length)u.at(-1).vis=1;}
  const L=u.length,cl=x=>x.c.includes('\u0001');
  // silent inherent vowels: the last one, then alternate ones inside the word
  if(L>1&&u[L-1].sch&&!u[L-1].nas&&!(cl(u[L-1])&&/[jrʋl]$/.test(u[L-1].c)))u[L-1].v=null;
  for(let i=L-2;i>0;i--){const a=u[i-1],b=u[i],d=u[i+1];if(b.sch&&!b.nas&&!b.vis&&!cl(b)&&b.c&&a.v&&d.v&&d.c&&!cl(d)&&!a.nas)b.v=null;}
  let st=u.findIndex((x,i)=>x.v&&(x.v.endsWith('ː')));if(st<0)st=u.findIndex(x=>x.v);
  return u.map((x,i)=>{let v=x.v||'',t='';
    if(x.nas&&v){const n=u[i+1],f=n&&n.c?n.c[0]:'';
      if(v.endsWith('ː')||!f||/[jrʋlʃsh]/.test(f))v=v[0]+'\u0303'+v.slice(1);else t=/[kɡ]/.test(f)?'ŋ':/[ʧʤ]/.test(f)?'n':/[ʈɖ]/.test(f)?'ɳ':/[pbm]/.test(f)?'m':'n';}
    if(x.vis)t+='h';return x.c.replace(/\u0001/g,'')+(i===st?'ˈ':'')+v+t;}).join('');
}
const D='शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'.split(' ');
function num(n){if(n<100)return D[n];for(const [k,w] of [[1e7,'करोड़'],[1e5,'लाख'],[1e3,'हज़ार'],[100,'सौ']])if(n>=k)return num(Math.floor(n/k))+' '+w+(n%k?' '+num(n%k):'');}
export const spell=t=>t.replace(/[०-९]/g,x=>x.charCodeAt(0)-0x966).replace(/(\d),(?=\d)/g,'$1').replace(/₹\s*(\d+)/g,'$1 रुपये').replace(/(\d+)\s*%/g,'$1 प्रतिशत')
  .replace(/(\d+)\.(\d+)/g,(m,a,b)=>a+' दशमलव '+[...b].join(' ')).replace(/\d+/g,m=>m.length>9?[...m].map(x=>D[+x]).join(' '):num(+m));
// words in Latin letters go to the English rules
// Small words lean on the word before them, as in natural speech: no stress and no gap ("dukaan ko", not "dukaan, ko")
const LEAN=new Set('का की के को में से पर ने तक है हैं हूँ हूं हो था थी थे थीं ही भी तो लिए वाला वाली वाले जी'.split(' '));
const SOFT=new Set('रहा रही रहे गया गई गए दिया दी दिए लिया ली कि और या जो यह वह ये वो एक न ना मैं हम आप तुम इस उस इन उन'.split(' ')); // unstressed, but a word of their own
export async function phrase(t,english){let o='';for(const w of t.trim().split(/\s+/)){if(!w)continue;let p,lean=false;
    if(/[\u0900-\u097F]/.test(w)){const k=w.replace(/[^\u0900-\u097F]/g,'');p=word(k);lean=!!o&&LEAN.has(k);if(lean||SOFT.has(k))p=p.replace('ˈ','');}
    else p=(await english(w)).join(' ').replace(/tʃ/g,'ʧ').replace(/dʒ/g,'ʤ');
    o+=(o&&!lean?' ':'')+p;}return o;}
