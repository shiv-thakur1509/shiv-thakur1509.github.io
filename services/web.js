(()=>{const $=s=>document.querySelector(s),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* hero: parallax + drifting light specks around the pod */
const hf=$('.hf'),img=hf.querySelector('img'),cv=$('#fx'),cx=cv.getContext('2d');
if(!RM){hf.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=hf.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;img.style.transform=`scale(1.025) translate(${(-x*1.4).toFixed(2)}%,${(-y*1).toFixed(2)}%)`});
hf.addEventListener('pointerleave',()=>img.style.transform='scale(1.025)');
let W,H,seen=true,raf=0;const P=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),s:.5+Math.random()*1.6,v:.02+Math.random()*.05,p:Math.random()*6}));
const size=()=>{W=cv.width=hf.clientWidth;H=cv.height=hf.clientHeight};size();addEventListener('resize',size);
const draw=t=>{raf=0;t/=1000;cx.clearRect(0,0,W,H);const m=W<760,ox=m?.1:.6,ow=m?.8:.36;
for(const p of P){const y=(p.y-t*p.v%1+1)%1;cx.globalAlpha=Math.sin(y*Math.PI)*(.35+.35*Math.sin(t*2+p.p));cx.fillStyle='#9dffe4';cx.beginPath();cx.arc((ox+p.x*ow)*W+Math.sin(t+p.p)*8,(.54+y*.28)*H,p.s,0,7);cx.fill()}
if(seen)raf=requestAnimationFrame(draw)};
new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen&&!raf)raf=requestAnimationFrame(draw)}).observe(hf)}
/* search simulator */
const T={bakery:['bakery','Fresh cakes and bread, baked today',[['Birthday cake','from ₹450'],['Pastry box','from ₹240']],'Order now'],
clinic:['dentist','Gentle care, easy appointments',[['Check-up','Book online'],['Teeth cleaning','Book online']],'Book visit'],
gym:['gym','Train with coaches who know you',[['Free trial class','This week'],['Monthly plan','See prices']],'Free trial'],
salon:['salon','Look good, book in a minute',[['Haircut','from ₹300'],['Bridal make-up','Ask us']],'Book slot'],
store:['furniture store','See it online, visit to buy',[['Sofas','View range'],['Dining sets','View range']],'Ask price']};
const nm=$('#bn'),ty=$('#bt'),sc=$('#scn'),sb=$('#sb'),out=$('#out');let on=false;
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function sim(){const [q,line,items,cta]=T[ty.value],n=esc(nm.value.trim()||'Your Business');sb.textContent=`🔍 ${q} near me`;
sc.innerHTML=on?`<div class="res me"><b>${n}</b><span>Website · Open now · Call · Directions</span></div><div class="site"><div class="cv"><b>${n}</b>${line}</div><div class="bt"><i>${cta}</i><i>WhatsApp</i></div><ul>${items.map(i=>`<li><span>${i[0]}</span><b>${i[1]}</b></li>`).join('')}</ul></div>`
:`<div class="res"><b>Another ${q}</b><span>Website · Photos · Prices · Book online</span></div><div class="res"><b>One more ${q}</b><span>Website · Reviews · WhatsApp</span></div><div class="res dim"><b>${n}</b><span>No website. No prices, no photos, no way to book.</span></div>`;
sc.style.animation='none';sc.offsetWidth;sc.style.animation='';
out.textContent=on?'The customer sees what you sell and can contact you right there, even when your shop is closed.':'The customer finds others who show more, and may never call to ask you.';
document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.on==='1')===on)))}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{on=b.dataset.on==='1';sim()});nm.oninput=sim;ty.onchange=sim;sim();
/* reasons */
const R=[['People search before they visit','Many customers look you up online before they call or walk in. A website gives them your services, prices, photos, timings and location in one place.','Someone new in your area searches at night. Your page answers them without a phone call.'],
['It builds trust','A clear website with real photos, reviews and contact details shows that your business is real and takes its work seriously.','Two shops quote the same price. The one a customer can check first usually feels safer.'],
['It works 24 hours','Your website keeps taking enquiries and bookings while you are busy, closed or asleep.','A table, an appointment or a quote request can arrive at 11 pm and wait for you in the morning.'],
['It belongs to you','A social page follows the platform’s rules and can change its reach at any time. Your website and your customer list stay yours.','Keep using Instagram and WhatsApp, and send people from there to a place you control.'],
['No enquiry gets lost','Forms and booking buttons save every name and number in one list, so you know who to call back.','Instead of searching through chats, you open one dashboard and follow up.'],
['Your ads work harder','An ad needs somewhere to send people. A fast page with one clear action turns more clicks into enquiries and lets you measure what you paid for.','You can see which ad brought the call, then spend more on what works.']];
const rl=$('#rl'),rp=$('#rp');
function pick(i){[...rl.children].forEach((b,k)=>{b.setAttribute('aria-selected',String(k===i));b.tabIndex=k===i?0:-1});const [h,p,e]=R[i];rp.innerHTML=`<div class="scn" style="padding:0;font-size:inherit"><h3>${h}</h3><p>${p}</p><p class="ex">${e}</p></div>`}
R.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.role='tab';b.textContent=r[0];b.onclick=()=>pick(i);rl.append(b)});
rl.onkeydown=e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();const i=([...rl.children].indexOf(document.activeElement)+d+R.length)%R.length;pick(i);rl.children[i].focus()};pick(0);
/* quick check */
const boxes=[...document.querySelectorAll('#chk input')],bar=$('.meter i'),vd=$('#vd');
function score(){const n=boxes.filter(b=>b.checked).length;bar.style.width=n*20+'%';vd.textContent=n===5?'Great, customers can do all five. We can help you bring more of them in.':`Customers can do ${n} of 5 today. A website can cover the other ${5-n}.`}
boxes.forEach(b=>b.onchange=score);score()})();
