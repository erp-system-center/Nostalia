/* =====================================================================
   mod-dash.js — الشاشة الرئيسية: اختيار التطبيقات، وتحته الرسوم التفاعلية
   - الرسوم تأتي من الخادم (Home.gs ← homeData) حسب صلاحيات المستخدم ونطاق بياناته، وتُحفظ في الذاكرة حتى لا تُطلب مع كل رجوع للرئيسية.
   - أي عمود أو سطر أو اسم سلسلة يُضغط يفتح الحركات التي كوّنته (homeDrill) من نفس مصدر الرقم، ومنها إلى المستند نفسه في مديوله.
   - الرسوم بـ SVG بلا مكتبات خارجية، تُرسم بعرض البطاقة الفعلي، وبلوني الشركة، وتدعم الوضع الداكن ولوحة المفاتيح.
   يُستدعى من launcher() في mod-ux.js: window.homeApps() للتطبيقات وwindow.homeDash() لما تحتها، ثم window.homeDraw() بعد الرسم.
   ===================================================================== */
(()=>{
'use strict';
const Z=0.004,nz=v=>(+v||0),r2=v=>Math.round(nz(v)*100)/100;
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const AC=()=>D.acc||{};
const has=k=>{try{return avMods().includes(k)}catch(e){return false}};
/* هل الشاشة v ضمن مديول k ومتاحة لهذا المستخدم؟ (نفس قاعدة القائمة الجانبية) */
const canGo=(k,v)=>{try{return !!(MODS[k]&&MODS[k].has()&&MODS[k].nav().some(n=>n[0]===v&&tl(n[0])!=='x'))}catch(e){return false}};
const accOK=()=>{const a=AC();return !!(has('acc')&&a.linked&&a.role&&a.role!=='none'&&a.sum)};
const salOK=()=>{const s=D.sal;return !!(has('sal')&&s&&s.linked&&Array.isArray(s.sinv))};
const safe=fn=>{try{return fn()||''}catch(e){try{console.error('home',e)}catch(_){}return ''}};
const money=v=>f(r2(v)).replace(/\.00$/,'');
/* مختصر داخل الرسم: الرقم وإشارته كتلة واحدة يليها «ألف» بترتيب القراءة العربي */
const iso=x=>'\u2066'+x+'\u2069';
const short=(v,sg)=>{const a=Math.abs(v),s=v<0?'-':sg&&a>=.5?'+':'';if(a>=999500)return iso(s+(a/1e6).toFixed(a>=1e7?1:2).replace(/\.?0+$/,''))+' م';if(a>=1e3)return iso(s+(a/1e3).toFixed(a>=1e4?0:1).replace(/\.0$/,''))+' ألف';return iso(s+Math.round(a))};
const step=v=>{if(!(v>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return(n<=1?1:n<=2?2:n<=5?5:10)*p};
const N=v=>`<bdi dir="ltr">${v}</bdi>`;

/* ---------- الرسوم ----------
   kind: time أعمدة عبر الزمن، rank ترتيب، age أعمار، plan مخطط ومنفَّذ، bal أرصدة الخزائن (من البيانات المحمّلة)
   ser: [المفتاح، الاسم، لون المكعب] */
const CH={
  fin:{t:'الإيرادات والمصروفات',kind:'time',ser:[['r','الإيرادات','g'],['e','المصروفات','y']],net:1,go:'acc|c_rep'},
  cash:{t:'حركة النقدية',kind:'time',ser:[['i','المقبوض','g'],['o','المدفوع','c']],go:'acc|c_bk'},
  bal:{t:'أرصدة الخزائن والبنوك',kind:'bal',go:'acc|c_bk'},
  sales:{t:'فواتير المبيعات والتحصيل',kind:'time',stack:1,ser:[['p','المحصَّل','g'],['d','المتبقي','y']],go:'sal|s_inv'},
  cust:{t:'العملاء الأعلى شراءً',kind:'rank',tone:'g',go:'sal|s_cus',cap:'مبيعات العملاء المحددين قبل الضريبة'},
  item:{t:'الأصناف الأعلى مبيعًا',kind:'rank',tone:'g',go:'sal|s_inv',cap:'مبيعات قبل الضريبة'},
  ar:{t:'المستحق على العملاء',kind:'age',now:1,go:'sal|s_cus'},
  ap:{t:'المستحق للموردين',kind:'age',now:1,go:'acc|c_ap'},
  exp:{t:'المصروفات حسب البند',kind:'rank',tone:'y',go:'acc|c_rep',cap:'إجمالي المصروفات'},
  buy:{t:'المشتريات حسب المورد',kind:'rank',tone:'m',go:'proc|p_inv',go2:'proc|p_po',cap:'مشتريات من الموردين المحددين قبل الضريبة'},
  stock:{t:'قيمة المخزون حسب المخزن',kind:'rank',tone:'m',now:1,go:'inv|i_stock',cap:'قيمة المخزون الآن'},
  icat:{t:'قيمة المخزون حسب التصنيف',kind:'rank',tone:'m',now:1,go:'inv|i_stock',cap:'قيمة المخزون الآن'},
  prod:{t:'تنفيذ أوامر الإنتاج',kind:'plan',go:'mfg|m_mo'},
  bud:{t:'الموازنات: المنصرف من المعتمد',kind:'plan',money:1,now:1,ser:[['l','الموازنة','m'],['g','المنصرف','g'],['c','الارتباطات','y']],go:'acc|c_bvr',go2:'acc|c_bud'}
};
/* البطاقات: كل بطاقة رسم أو رسمان يُبدَّل بينهما، وw وزن عرضها داخل الصف */
const CARDS=[{id:'fin',w:'l',c:['fin']},{id:'cash',w:'m',c:['cash','bal'],n:['الحركة','الأرصدة']},
  {id:'sales',w:'l',c:['sales']},{id:'top',w:'m',c:['cust','item'],n:['العملاء','الأصناف']},
  {id:'due',w:'s',t:'المستحقات',c:['ar','ap'],n:['العملاء','الموردون']},{id:'exp',w:'s',c:['exp']},{id:'buy',w:'s',c:['buy']},
  {id:'stk',w:'m',t:'قيمة المخزون',c:['stock','icat'],n:['المخازن','التصنيفات']},{id:'prod',w:'m',c:['prod']},{id:'bud',w:'m',c:['bud']}];
const AGE=[['0','حتى 30 يوم','m'],['1','31 إلى 60','y'],['2','61 إلى 90','c'],['3','أكثر من 90','r']];
const PER=[['m1','هذا الشهر'],['m3','3 شهور'],['m6','6 شهور'],['m12','12 شهر'],['y','هذه السنة']];
const H=window.HXT={per:'m6',proj:'',d:null,v:null,t:0,key:'',busy:0,err:'',tab:{},u:''};
try{const s=JSON.parse(localStorage.getItem('gh_charts')||'{}')||{};if(PER.some(p=>p[0]===s.per))H.per=s.per;H.tab=s.tab||{}}catch(e){}
const keep=()=>{try{localStorage.setItem('gh_charts',JSON.stringify({per:H.per,tab:H.tab}))}catch(e){}};
const range=()=>{const t=today(),y=+t.slice(0,4),m=+t.slice(5,7),n={m1:0,m3:2,m6:5,m12:11,y:m-1}[H.per];const k=y*12+m-1-n;return{from:Math.floor(k/12)+'-'+String(k%12+1).padStart(2,'0')+'-01',to:t}};
const keyNow=()=>{const r=range();return[r.from,r.to,H.proj,(D.user||{}).username].join('|')};

/* مفاتيح الزمن بالترتيب: شهور، أو أسابيع الشهر لو الفترة شهر واحد */
const times=d=>{const o=[],a=d.from,b=d.to;if(d.wk){const n=Math.min(5,Math.floor((+b.slice(8,10)-1)/7)+1);for(let i=1;i<=n;i++)o.push(b.slice(0,7)+'-w'+i);return o}
  let y=+a.slice(0,4),m=+a.slice(5,7);while(o.length<60){const k=y+'-'+String(m).padStart(2,'0');o.push(k);if(k>=b.slice(0,7))break;if(++m>12){m=1;y++}}return o};
const tName=(k,full)=>{const w=/-w(\d)$/.exec(k),mo=MN[+k.slice(5,7)-1],y=k.slice(0,4);if(w){const a=(+w[1]-1)*7+1,z=Math.min(a+6,new Date(+y,+k.slice(5,7),0).getDate());return full?`من ${a} إلى ${z} ${mo}`:a===z?String(a):a+' إلى '+z}return full?mo+' '+y:mo};

/* ---------- التطبيقات ---------- */
/* ---------- أيقونات التطبيقات ----------
   مجموعة واحدة بنفس الشبكة (48) ونفس الدرجات الثلاث، وكلها من ألوان الهوية: a الأساسي، b درجته الهادئة، y لون التمييز، w لون البطاقة */
const AIC={
 sal:'<path class="b" d="M9.5 20h29v18.5a3.5 3.5 0 0 1-3.5 3.5H13a3.5 3.5 0 0 1-3.5-3.5z"/><rect class="w" x="13.5" y="27.5" width="9.5" height="8" rx="2"/><path class="a" d="M27 29.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V42h-8z"/><path class="a" d="M13.5 5.5H18L15 18a4.5 4.5 0 0 1-9 0l4.3-10.5a3.2 3.2 0 0 1 3.2-2zM24 5.5h6L33 18a4.5 4.5 0 0 1-9 0z"/><path class="y" d="M18 5.5h6V18a4.5 4.5 0 0 1-9 0zM30 5.5h4.5a3.2 3.2 0 0 1 3.2 2L42 18a4.5 4.5 0 0 1-9 0z"/>',
 proc:'<path class="al4" d="M5.5 9h4.2a2.5 2.5 0 0 1 2.4 1.9L13 15"/><path class="b" d="M18 6.5h8.5a2 2 0 0 1 2 2V17H16V8.5a2 2 0 0 1 2-2z"/><path class="y" d="M30.5 10H37a2 2 0 0 1 2 2v5h-8.5z"/><path class="a" d="M11.5 15.5h29.3a2.5 2.5 0 0 1 2.4 3.1l-2.9 11.9a4 4 0 0 1-3.9 3H18.7a4 4 0 0 1-3.9-3.2z"/><path class="wl" d="M22 21v7M28 21v7M34 21v7"/><circle class="a" cx="20" cy="39.5" r="3.3"/><circle class="a" cx="35" cy="39.5" r="3.3"/>',
 inv:'<path class="y" d="M22.3 5.5a3.4 3.4 0 0 1 3.4 0l14.1 8.1L24 22.7 8.2 13.6z"/><path class="a" d="M6.7 16.3L22.5 25.4v17.2l-14.1-8.1a3.4 3.4 0 0 1-1.7-3z"/><path class="b" d="M41.3 16.3L25.5 25.4v17.2l14.1-8.1a3.4 3.4 0 0 0 1.7-3z"/><path class="wl" d="M11.5 27.8l4.2 2.4"/>',
 mfg:'<path class="b" d="M31.5 7.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 1.8L41 24H30.5z"/><path class="a" d="M6 18.6a1.6 1.6 0 0 1 2.5-1.3L17 23v-4.4a1.6 1.6 0 0 1 2.5-1.3L28 23h11a3.5 3.5 0 0 1 3.5 3.5V38a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z"/><rect class="y" x="12" y="29" width="6" height="6" rx="1.5"/><rect class="y" x="21" y="29" width="6" height="6" rx="1.5"/><rect class="w" x="31" y="29" width="6" height="13" rx="1.5"/>',
 hr:'<circle class="b" cx="33.5" cy="16.5" r="6"/><path class="b" d="M29 26.5h6a8.5 8.5 0 0 1 8.5 8.5v1.5a2.5 2.5 0 0 1-2.5 2.5H29z"/><circle class="y" cx="18.5" cy="14" r="8"/><path class="a" d="M4.5 37.5A12.5 12.5 0 0 1 17 25h3a12.5 12.5 0 0 1 12.5 12.5v1A3.5 3.5 0 0 1 29 42H8a3.5 3.5 0 0 1-3.5-3.5z"/><path class="wl" d="M14.5 33.5h8"/>',
 acc:'<rect class="b" x="24" y="10" width="17" height="31" rx="4"/><rect class="a" x="8" y="5.5" width="26" height="37" rx="5"/><rect class="y" x="13" y="10.5" width="16" height="8.5" rx="2.2"/><circle class="w" cx="15.3" cy="25.5" r="2"/><circle class="w" cx="21" cy="25.5" r="2"/><circle class="w" cx="26.7" cy="25.5" r="2"/><circle class="w" cx="15.3" cy="31.3" r="2"/><circle class="w" cx="21" cy="31.3" r="2"/><circle class="w" cx="15.3" cy="37" r="2"/><circle class="w" cx="21" cy="37" r="2"/><rect class="y" x="24.7" y="29.3" width="4" height="9.7" rx="2"/>',
 ap:'<rect class="b" x="14" y="9" width="27" height="33" rx="5"/><path class="a" d="M7.5 11a5 5 0 0 1 5-5H29a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H12.5a5 5 0 0 1-5-5z"/><path class="wl" d="M13.5 14h14M13.5 20.5h9M13.5 27h6"/><circle class="y" cx="33.5" cy="32" r="9.5"/><path class="al" d="M29.3 32.2l3 3 5.6-6"/>',
 imp:'<rect class="b" x="11" y="5.5" width="26" height="28" rx="4.5"/><path class="y" d="M21.8 11h4.4a1.5 1.5 0 0 1 1.5 1.5V18h3a1.5 1.5 0 0 1 1.1 2.5l-6.7 7.2a1.5 1.5 0 0 1-2.2 0l-6.7-7.2a1.5 1.5 0 0 1 1.1-2.5h3v-5.5a1.5 1.5 0 0 1 1.5-1.5z"/><path class="a" d="M6 30.5A2.5 2.5 0 0 1 8.5 28h5a2.5 2.5 0 0 1 2.3 1.5l1 2.2a2.5 2.5 0 0 0 2.3 1.5h9.8a2.5 2.5 0 0 0 2.3-1.5l1-2.2a2.5 2.5 0 0 1 2.3-1.5h5a2.5 2.5 0 0 1 2.5 2.5V38a4.5 4.5 0 0 1-4.5 4.5h-27A4.5 4.5 0 0 1 6 38z"/>',
 adm:'<path class="b" d="M8 13.5h32M8 24h32M8 34.5h32" style="fill:none;stroke:var(--i2);stroke-width:5;stroke-linecap:round"/><path d="M8 13.5h20M8 24h6M8 34.5h22" style="fill:none;stroke:var(--i1);stroke-width:5;stroke-linecap:round"/><circle class="a" cx="30" cy="13.5" r="6.3"/><circle class="w" cx="30" cy="13.5" r="2.3"/><circle class="y" cx="16" cy="24" r="6.3"/><circle class="a" cx="16" cy="24" r="2.3"/><circle class="a" cx="32" cy="34.5" r="6.3"/><circle class="w" cx="32" cy="34.5" r="2.3"/>'};
const aic=k=>AIC[k]?`<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">${AIC[k]}</svg>`:svg(k,28);
const pend=k=>{try{return window.modPending?modPending(k):0}catch(e){return 0}};
/* أعمدة شبكة التطبيقات: سطر واحد على الشاشات الكبيرة، وعلى المتوسطة والهاتف بحيث لا يبقى مربع وحيد في سطر */
const cn=n=>`--n:${n};--nt:${n<=5?n:n===6||n===9?3:Math.ceil(n/2)};--nm:${n===4||n===2?2:3}`;
window.homeApps=()=>{const ks=avMods(),d=new Date().toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',year:'numeric',month:'long',day:'numeric'});css();
  return `<div class="hx-top"><div><h2 class="hello">أهلًا، ${esc(D.user.name)}</h2><span>${esc(d)}</span></div></div>`
  +(ks.length?`<nav class="hx-apps" aria-label="التطبيقات" style="${cn(ks.length)}">${ks.map(k=>{const n=pend(k);return `<button type="button" class="app" data-a="mod" data-i="${k}"><i>${aic(k)}</i><b>${esc(MODS[k].title)}</b>${n?`<em title="${n} بانتظار الإجراء">${n}</em>`:''}</button>`}).join('')}</nav>`+(ks.length<3?ks.map(k=>`<section class="hx-c x hx-q"><div class="hx-h"><h3>شاشات ${esc(MODS[k].title)}</h3></div><div class="hx-a">${MODS[k].nav().filter(n=>tl(n[0])!=='x').map(n=>`<button type="button" data-a="dhgo" data-i="${k}|${esc(n[0])}"><span>${esc(n[1])}</span>${svg('chev',16)}</button>`).join('')}</div></section>`).join(''):'')
  :'<div class="box mu">لا توجد شاشات مفعّلة لحسابك. اطلب من مدير النظام تفعيل صلاحيات دورك'+(D.user.profName?' «'+esc(D.user.profName)+'»':'')+' ثم اضغط «تحديث».</div>')};

/* ---------- رسم الأعمدة ---------- */
const hit=(c,k,s,lb)=>`data-a="hxd" data-i="${esc([c,k,s,lb].join('¦'))}"`;
/* عمود مسطّح: طرف البيانات بزاوية 4 والقاعدة مستقيمة؛ up=0 للسالب، sq=1 لجزء تحته جزء آخر */
const colm=(x,y,w,h,t,up,sq)=>{h=Math.max(2,h);const r=sq?0:Math.min(4,h,w);return `<path class="f ${t}" d="${up?`M${x-w} ${y+h}V${y+r}Q${x-w} ${y} ${x-w+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h}Z`:`M${x-w} ${y}V${y+h-r}Q${x-w} ${y+h} ${x-w+r} ${y+h}H${x+w-r}Q${x+w} ${y+h} ${x+w} ${y+h-r}V${y}Z`}"/>`};
function cols(el,c,ex){
  const O=CH[c],R=(H.d.c[c]||{}).rows||[],V={};R.forEach(r=>{V[r.k+'|'+r.s]=nz(r.v)});
  const age=O.kind==='age',K=age?AGE.map(a=>a[0]):times(H.d),S=age?[['','',null]]:O.ser,val=(k,s)=>V[k+'|'+s]||0;
  const W=Math.max(240,el.clientWidth),n=K.length,net=O.net&&W/n>=30,HT=(age?212:net?268:250)+(ex||0),ax=age?0:54,pw=W-ax,sl=pw/n;
  const g=O.stack||age?1:S.length,cw=Math.max(3,Math.min(age?26:g>1?12:17,(sl*.7)/(g*2+(g>1?.3*(g-1):0)))),gap=g>1?Math.max(2,cw*.3):0;
  let mx=0,mn=0;K.forEach(k=>{if(O.stack){let p=0;S.forEach(s=>{p+=Math.max(0,val(k,s[0]))});mx=Math.max(mx,p)}else S.forEach(s=>{const v=val(k,s[0]);mx=Math.max(mx,v);mn=Math.min(mn,v)})});
  const stp=step((mx-mn)/4),top=Math.max(stp,Math.ceil(mx/stp-1e-9)*stp),low=Math.floor(mn/stp+1e-9)*stp,t0=age||O.stack||g===1?26:12,b0=net?48:28,ph=HT-t0-b0,sc=ph/(top-low||1),y0=HT-b0+low*sc;
  const X=i=>W-ax-sl*(i+.5);                                       /* الأقدم يمينًا: اتجاه القراءة العربية */
  let o='';
  if(!age){for(let i=0;low+stp*i<=top+stp/9;i++){const v=low+stp*i,y=HT-b0-(v-low)*sc,l=short(Math.abs(v)<stp/9?0:v);o+=`<line x1="0" x2="${pw}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="${Math.abs(v)<1e-9?'gz':'gl'}"/>`;o+=`<text x="${W-ax+8}" y="${(y+4).toFixed(1)}" class="tk">${l}</text>`}}
  const k3=net&&sl<64&&mx>=1e4,few=sl>=58&&(g===1||O.stack);
  K.forEach((k,i)=>{const x=X(i),lb=age?AGE[i][1]:tName(k,1),tot=S.reduce((a,s)=>a+val(k,s[0]),0);let m='',yT=y0;
    S.forEach((s,j)=>{const v=val(k,s[0]);if(Math.abs(v)<Z)return;const h=Math.abs(v)*sc,cx=O.stack||g===1?x:x+((g-1)/2-j)*(cw*2+gap),t=age?AGE[i][2]:s[2];
      const lst=!O.stack||j===S.length-1||!S.slice(j+1).some(z=>val(k,z[0])>Z),yy=O.stack?yT-h:v>0?y0-h:y0;if(O.stack)yT-=h;
      m+=`<g class="hb" tabindex="0" role="button" ${hit(c,k,s[0],(s[1]?s[1]+' — ':'')+lb)} aria-label="${esc((s[1]?s[1]+'، ':'')+lb+': '+money(v))}"><g class="hr" style="--d:${(i*35+j*60)}ms">${colm(cx,yy,cw,O.stack&&j?Math.max(2,h-2):h,t,O.stack||v>0,!lst)}</g></g>`});
    const t=O.stack?yT:y0-Math.max(0,tot)*sc;
    o+=`<g class="hs" data-k="${esc(k)}"><rect class="hh" x="${(x-sl/2).toFixed(1)}" y="0" width="${sl.toFixed(1)}" height="${HT}" ${tot||m?hit(c,k,'',lb):''}/>${m}`
      +(few&&tot>Z?`<text x="${x}" y="${(t-8).toFixed(1)}" class="vl">${short(tot)}</text>`:'')
      +`<text x="${x}" y="${HT-(net?24:6)}" class="xl">${esc(age?AGE[i][1]:sl<52?(k.includes('-w')?tName(k).split(' ')[0]:String(+k.slice(5,7))):tName(k))}</text>`
      +(net?(()=>{const q=r2(val(k,'r')-val(k,'e'));return `<text x="${x}" y="${HT-5}" class="nt ${q<0?'neg':''}">${k3?iso((q>499?'+':q<-499?'-':'')+Math.round(Math.abs(q)/1e3)):q?short(q,1):'0'}</text>`})():'')+'</g>'});
  el.innerHTML=`<svg class="hv" width="${W}" height="${HT}" role="group" aria-label="${esc(O.t)}">${o}</svg>`+(net?'<p class="hx-cap">الرقم أسفل كل '+(H.d.wk?'أسبوع':'شهر')+': صافي الربح (+) أو الخسارة (−)'+(k3?' بالألف':'')+'</p>':'');
}
/* ---------- الترتيب: أعلى 6 والباقي في «أخرى» ---------- */
const EMP='<div class="hx-emp">لا توجد حركات في هذه الفترة.</div>';
function rank(el,c){
  const O=CH[c],L=((H.d.c[c]||{}).rows||[]).slice().sort((a,b)=>b.v-a.v);if(!L.length){el.innerHTML=(H.d.c[c]||{}).gen?`<div class="hx-emp">كل ${c==='cust'?'المبيعات مسجلة على عميل عام':'المشتريات مسجلة على مورد عام'}، فلا يوجد ترتيب. حدِّد ${c==='cust'?'العميل':'المورد'} على الفاتورة ليظهر هنا.</div>`:EMP;return}
  const T=L.slice(0,L.length===7?7:6),rs=L.slice(T.length),rv=r2(rs.reduce((s,r)=>s+r.v,0)),mx=Math.max(T[0].v,rv,Z),tot=L.reduce((s,r)=>s+r.v,0);
  const row=(nm,v,i,t)=>`<button type="button" class="hx-r" ${i} style="--w:${Math.max(v>0?1.2:0,v/mx*100).toFixed(1)}%"><span class="n">${esc(nm)}</span><b>${N(money(v))}</b><small>${tot>0&&v>0?(v/tot<.005?'&lt;1':Math.round(v/tot*100))+'%':''}</small><i class="br ${t}"><u></u></i></button>`;
  el.innerHTML=`<div class="hx-l${L.length<5?' few':''}">${T.map(r=>row(r.nm||'—',r.v,hit(c,r.k,'',r.nm||'—'),O.tone)).join('')}${rs.length?row('أخرى ('+rs.length+')',rv,hit(c,'~'+T.length,'','أخرى'),'w'):''}</div>`;
}
/* ---------- الإنتاج: المنتَج من المخطط ---------- */
function plan(el,c){
  const P={};((H.d.c[c]||{}).rows||[]).forEach(r=>{const x=P[r.k]||(P[r.k]={k:r.k,nm:r.nm,u:r.u||'',l:0,g:0,c:0});x[r.s]=nz(r.v);if(r.u)x.u=r.u});
  const M=CH[c].money,Q=v=>M?money(v):q3(v),L=Object.values(P).sort((a,b)=>b.l-a.l).slice(0,6);if(!L.length){el.innerHTML=EMP;return}
  el.innerHTML=`<div class="hx-l${L.length<5?' few':''}">${L.map(x=>{const p=x.l>0?Math.round(x.g/x.l*100):x.g>0?100:0,ov=M&&x.g+x.c>x.l+Z;return `<button type="button" class="hx-r" ${hit(c,x.k,'',x.nm)} style="--w:${Math.min(100,p)}%"><span class="n">${esc(x.nm)}</span><b${ov?' class="neg"':''}>${N(Q(x.g))} <s>من ${N(Q(x.l))} ${esc(x.u)}${x.c>Z?'، ومرتبط '+N(Q(x.c)):''}</s></b><small>${p}%</small><i class="br tr ${ov?'r':'g'}"><u></u></i></button>`}).join('')}</div>`;
}
/* ---------- أرصدة الخزائن والبنوك ---------- */
function bal(el){
  const B=AC().bal||{},L=(AC().accounts||[]).filter(a=>a.cash).map(a=>({a,b:nz(B[a.id])})).filter(x=>Math.abs(x.b)>Z||x.a.active!==false).sort((x,y)=>y.b-x.b).slice(0,7),mx=Math.max(Z,...L.map(x=>Math.abs(x.b)));
  el.innerHTML=L.length?`<div class="hx-l${L.length<5?' few':''}">${L.map(x=>`<button type="button" class="hx-r" data-a="why" data-i="${esc(WHY('a',x.a.id))}" style="--w:${Math.max(Math.abs(x.b)>Z?1.2:0,Math.abs(x.b)/mx*100).toFixed(1)}%"><span class="n">${esc(x.a.name)}</span><b class="${x.b<-Z?'neg':''}">${N(money(x.b))}</b><small></small><i class="br ${x.b<0?'r':'g'}"><u></u></i></button>`).join('')}</div>`:EMP;
}

/* ---------- البطاقات ---------- */
const sum=c=>{const t=(H.d.c[c]||{}).tot||{};return Object.keys(t).reduce((s,k)=>s+nz(t[k]),0)};
const delta=(a,b,inv)=>{if(!(b>Z))return '';const p=Math.round((a-b)/b*100);if(!isFinite(p)||Math.abs(p)>999)return '';return `<span class="hx-dl ${(inv?p<=0:p>=0)?'up':'dn'}">${N((p>0?'+':'')+p+'%')}</span><span>عن الفترة السابقة</span>`};
/* الرقم الأهم أعلى كل بطاقة */
const hero=c=>{const o=H.d.c[c]||{},t=o.tot||{},S=sum(c);
  if(c==='fin'){const n=r2(nz(t.r)-nz(t.e)),p=o.prev;return[n<0?'صافي الخسارة':'صافي الربح',money(Math.abs(n)),p&&nz(p.r)>Z?'<span>الإيرادات</span> '+delta(nz(t.r),nz(p.r)):'',n<0]}
  if(c==='cash'||c==='bal')return['الرصيد الآن',money(c==='cash'?o.bal:(AC().sum||{}).cash),'',nz(o.bal)<0];
  if(c==='sales')return['إجمالي الفواتير',money(S),S>Z?`<span>تم تحصيل ${Math.round(nz(t.p)/S*100)}%</span>`:''];
  if(c==='cust'||c==='buy')return[CH[c].cap,money(S),(o.prev?delta(S,nz(o.prev[''])):'')+(o.gen?`<button type="button" class="hx-gen" ${hit(c,'~gen','',c==='cust'?'عميل عام':'مورد عام')} title="لا يدخل في الترتيب والنسب. اضغط لعرض حركاته">بخلاف ${N(money(o.gen.v))} على ${c==='cust'?'عميل عام':'مورد عام'}</button>`:'')];
  if(c==='ar'||c==='ap'){const l=((o.rows||[]).find(r=>r.k==='3')||{}).v;return['الإجمالي الآن',money(S),l>Z?`<span>منها ${N(money(l))} تأخرت أكثر من 90 يومًا</span>`:'']}
  if(c==='bud'){const l=r2(nz(t.l)-nz(t.g)-nz(t.c));return[l<0?'تجاوز الموازنة':'المتبقي من الموازنات السارية',money(Math.abs(l)),nz(t.l)>Z?`<span>صُرف ${Math.round(nz(t.g)/nz(t.l)*100)}% من ${N(money(t.l))}</span>`:'',l<0]}
  if(c==='prod'){const n=(o.rows||[]).filter(r=>r.s==='l').reduce((s,r)=>s+r.n,0),g=(o.rows||[]).filter(r=>r.s==='g').reduce((s,r)=>s+r.n,0);return['أوامر الإنتاج',String(n),`<span>${g} منها تم تنفيذه</span>`]}
  return[CH[c].cap||'',money(S),'']};
const avail=cd=>cd.c.filter(c=>c==='bal'?accOK()&&canGo('acc','c_bk')&&(AC().accounts||[]).some(a=>a.cash):H.d.c[c]);
const curC=cd=>{const L=avail(cd);return L.includes(H.tab[cd.id])?H.tab[cd.id]:L[0]};
const goOf=c=>[CH[c].go,CH[c].go2].find(g=>g&&canGo(...g.split('|')));
const legend=c=>{const O=CH[c];if(O.kind!=='time')return '';const t=(H.d.c[c]||{}).tot||{};
  return `<div class="hx-lg">${O.ser.map(s=>`<button type="button" ${hit(c,'',s[0],s[1])} title="عرض كل حركات ${esc(s[1])}"><i class="${s[2]}"></i><span>${esc(s[1])}</span><b>${N(money(t[s[0]]||0))}</b></button>`).join('')}</div>`};
const cardIn=(cd,c)=>{const O=CH[c],h=hero(c),L=avail(cd),go=goOf(c),er=(H.d.c[c]||{}).err;
  return `<div class="hx-h"><h3>${esc(L.length>1&&cd.t||O.t)}</h3>${L.length>1?`<span class="hx-sg" role="group" aria-label="عرض">${L.map(x=>`<button type="button" data-a="hxt" data-i="${cd.id}|${x}" aria-pressed="${x===c}" class="${x===c?'on':''}">${esc(cd.n[cd.c.indexOf(x)])}</button>`).join('')}</span>`:''}${go?`<button type="button" class="hx-go" data-a="dhgo" data-i="${go}" title="فتح ${esc(MODS[go.split('|')[0]].title)}" aria-label="فتح ${esc(O.t)} في المديول">${svg('chev',17)}</button>`:''}</div>`
  +`<div class="hx-n"><small>${esc(h[0])}</small><strong class="${h[3]?'neg':''}">${N(h[1])}</strong><p>${h[2]||''}</p></div>${legend(c)}<div class="hx-p">${er?`<div class="hx-emp">${esc(er)}</div>`:''}</div>`};
/* تُرسم كل البطاقات، ثم تُمدّ الأعمدة لتملأ ارتفاع صفها */
const drawAll=()=>{const L=CARDS.filter(cd=>avail(cd).length);L.forEach(cd=>{try{draw1(cd)}catch(e){console.error('chart',cd.id,e)}});
  L.map(cd=>{const p=document.querySelector(`.hx-c[data-c="${cd.id}"] .hx-p`),v=p&&p.querySelector('.hv');return v?[p,curC(cd),Math.min(190,Math.floor(p.clientHeight-[...p.children].reduce((s,x)=>s+x.getBoundingClientRect().height+(x.className==='hx-cap'?4:0),0)))]:0}).forEach(x=>{if(x&&x[2]>10)cols(...x)})};
const draw1=cd=>{const el=document.querySelector(`.hx-c[data-c="${cd.id}"]`);if(!el)return;const c=curC(cd),p=el.querySelector('.hx-p');if(!p||(H.d.c[c]||{}).err)return;const O=CH[c];
  if(O.kind==='time'||O.kind==='age'){if(!(((H.d.c[c]||{}).rows)||[]).length){p.innerHTML=EMP;return}cols(p,c)}else if(O.kind==='rank')rank(p,c);else if(O.kind==='plan')plan(p,c);else bal(p)};

/* ---------- بانتظار الإجراء / النواقص / آخر الحركات (من البيانات المحمّلة) ---------- */
const actionsPanel=()=>{
  const it=[],dr=x=>x&&x.st==='مسودة',vt=t=>['REC','PAYV'].includes(String(t).replace(/^REV-/,''));
  const add=(label,n,go)=>{const p=go.split('|');if(n&&canGo(p[0],p[1]))it.push({label,n,go})};
  add('مستندات بانتظار اعتمادك',((D.ap||{}).n)||0,'ap|ap_in');
  if(salOK()){add('فواتير مبيعات مسودة',(D.sal.sinv||[]).filter(dr).length,'sal|s_inv');add('طلبات مناسبات مسودة',(D.sal.ords||[]).filter(dr).length,'sal|s_ord')}
  if(has('proc')&&AC().linked&&Array.isArray(AC().pinv))add('فواتير مشتريات مسودة',AC().pinv.filter(dr).length,'proc|p_inv');
  if(has('mfg')&&D.mfg&&Array.isArray(D.mfg.orders)&&['admin','manager'].includes(D.mfg.role)&&D.user.role==='admin')add('أوامر إنتاج بانتظار الاعتماد',D.mfg.orders.filter(x=>x.st==='مخطط').length,'mfg|m_mo');
  if(has('mfg')&&D.mfg&&Array.isArray(D.mfg.orders)&&['admin','manager'].includes(D.mfg.role))add('طلبات إنتاج تنتظر قرارك (مراحل أو فروق خامات)',D.mfg.orders.filter(x=>x.wait&&(x.wait.by!==D.user.username||D.user.role==='admin')).length,'mfg|m_mo');
  if(accOK()&&Array.isArray(AC().je)){add('قيود يومية مسودة',AC().je.filter(j=>dr(j)&&!vt(j.type)).length,'acc|c_je');add('سندات قبض وصرف مسودة',AC().je.filter(j=>dr(j)&&vt(j.type)).length,'acc|c_vch')}
  if(has('proc')&&Array.isArray(D.pr)){if(is('admin','procurement'))add('طلبات شراء معتمدة لم تتحول لأمر توريد',D.pr.filter(p=>p.st==='معتمد').length,'proc|p_pr');add('طلبات شراء أُعيدت أو رُفضت',D.pr.filter(p=>p.by===(D.user||{}).username&&p.st==='مرفوض').length,'proc|p_pr')}
  if(has('hr')&&D.hr&&Array.isArray(D.hr.leaves))if(D.user.role==='admin')add('إجازات بانتظار الاعتماد',D.hr.leaves.filter(l=>l.st==='معلقة').length,'hr|h_lv');
  if(!it.length)return '';
  it.sort((a,b)=>b.n-a.n);
  return `<div class="hx-h"><h3>بانتظار الإجراء</h3></div><div class="hx-a">${it.map(x=>`<button type="button" data-a="dhgo" data-i="${esc(x.go)}"><b>${x.n}</b><span>${esc(x.label)}</span>${svg('chev',16)}</button>`).join('')}</div>`;
};
const lowPanel=()=>{
  if(!(has('inv')&&D.inv&&Array.isArray(D.inv.items)&&Array.isArray(D.inv.stock)&&canGo('inv','i_stock')))return '';
  const q={};D.inv.stock.forEach(s=>{q[s.item]=nz(q[s.item])+nz(s.q)});
  const L=D.inv.items.filter(i=>i.active&&nz(i.min)>0&&nz(q[i.id])<nz(i.min)).sort((a,b)=>nz(q[a.id])/a.min-nz(q[b.id])/b.min);
  if(!L.length)return '';
  return `<div class="hx-h"><h3>أصناف تحت الحد الأدنى</h3><small>${L.length}</small></div><div class="hx-l">${L.slice(0,6).map(i=>`<button type="button" class="hx-r" data-a="mvi" data-i="${esc(i.id)}" style="--w:${Math.max(0,Math.min(100,nz(q[i.id])/i.min*100)).toFixed(1)}%"><span class="n">${esc(i.name)}</span><b>${N(q3(nz(q[i.id])))} <s>من ${N(q3(i.min))} ${esc(i.unit||'')}</s></b><small></small><i class="br tr c"><u></u></i></button>`).join('')}</div>`;
};
const recentPanel=()=>{
  const it=[];
  if(salOK()&&canGo('sal','s_inv'))(D.sal.sinv||[]).filter(x=>x.st!=='ملغي').slice(0,7).forEach(x=>it.push({d:String(x.date||''),t:'فاتورة مبيعات',w:x.partyName||x.custName||'',a:nz(x.total),st:x.st,l:ddl('vsi',x.id,esc(x.no),'فتح الفاتورة')}));
  if(accOK()&&Array.isArray(AC().je)&&canGo('acc','c_je'))AC().je.filter(j=>j.st!=='مسودة'&&!/^(REV-)?SINV$/.test(String(j.type))).slice(0,7).forEach(j=>it.push({d:String(j.date||''),t:window.JTN?JTN(j.type):'قيد',w:j.memo||'',a:(j.lines||[]).reduce((s,l)=>s+nz(l.dr),0),st:j.st,l:ddl('ref',j.no,esc(j.no),'فتح المستند')}));
  if(!it.length)return '';
  it.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
  return `<div class="hx-h"><h3>آخر الحركات</h3></div><div class="hx-f">${it.slice(0,7).map(x=>`<div><span>${esc(x.d)}</span><p><b>${esc(x.t)} ${x.l}</b><small>${esc(x.w||'—')}</small></p><strong>${N(money(x.a))}</strong></div>`).join('')}</div>`;
};

/* ---------- الشاشة ---------- */
const canCharts=()=>['acc','sal','inv','mfg','proc'].some(has);
const bar=()=>{const B=typeof PJ==='function'?PJ().filter(p=>p.active!==false):[];
  return `<div class="hx-bar"><h2>مؤشرات النشاط</h2><span class="hx-sg" role="group" aria-label="الفترة">${PER.map(p=>`<button type="button" data-a="hxp" data-i="${p[0]}" aria-pressed="${H.per===p[0]}" class="${H.per===p[0]?'on':''}">${p[1]}</button>`).join('')}</span>${B.length>1?`<select id="hxb" aria-label="الفرع"><option value="">كل الفروع</option>${B.map(p=>`<option value="${esc(p.code)}"${H.proj===p.code?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}<button type="button" class="hx-rf" data-a="dhref" title="تحديث" aria-label="تحديث الرسوم">${RF}</button></div>`};
const RF='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-.8 4.2"/><path d="M20 5v6h-6"/></svg>';
const grid=()=>{const L=CARDS.filter(cd=>avail(cd).length);return L.map((cd,i)=>`<section class="hx-c ${cd.w}" data-c="${cd.id}" style="--i:${i}">${cardIn(cd,curC(cd))}</section>`).join('')};
window.homeDash=()=>{
  if(!D.user)return '';css();
  const P=[[actionsPanel,'x'],[lowPanel,'m'],[recentPanel,'m']].map(x=>[safe(x[0]),x[1]]).filter(x=>x[0]).map(x=>`<section class="hx-c ${x[1]}">${x[0]}</section>`).join('');
  const ch=canCharts()&&!(H.d&&H.key===keyNow()&&!CARDS.some(cd=>avail(cd).length));
  return (ch?`<div class="hx" id="hx">${bar()}<div class="hx-g${H.anim?'':' an'}" id="hxg"></div></div>`:'')+(P?`<div class="hx-g ft">${P}</div>`:'');
};
const paint=()=>{const g=document.getElementById('hxg');if(!g)return;
  if(!H.d){g.innerHTML=H.err?`<div class="box hx-er"><p>${esc(H.err)}</p><button type="button" class="b s" data-a="dhref">إعادة المحاولة</button></div>`:'<div class="box ldbx hx-er"><span>جارٍ تجهيز الرسوم…</span></div>';ldFill(g);return}
  const h=grid();if(!h){const x=document.getElementById('hx');if(x)x.remove();return}
  g.innerHTML=h;g.classList.toggle('ld',!!H.busy&&H.key!==keyNow());drawAll();
  if(!H.anim){H.anim=1;setTimeout(()=>g.classList.remove('an'),1600)}
  if(RO){RO.disconnect();lastW=g.clientWidth;RO.observe(g)}};
/* إعادة الرسم عند تغيّر العرض (تدوير الهاتف أو طي القائمة) */
let lastW=0,rT=0;const RO=window.ResizeObserver?new ResizeObserver(()=>{const g=document.getElementById('hxg');if(!g||!H.d||Math.abs(g.clientWidth-lastW)<4)return;clearTimeout(rT);rT=setTimeout(()=>{lastW=g.clientWidth;drawAll()},120)}):null;
const fetchD=async()=>{const k=keyNow(),v=D.v;if(H.busy===k||force||D.user.mustChange)return; /* كلمة مرور مؤقتة: لا طلبات قبل تغييرها */
  H.busy=k;H.t=Date.now();const g=document.getElementById('hxg');if(g&&H.d&&H.key!==k)g.classList.add('ld');
  try{const j=await api('homeData',Object.assign(range(),{proj:H.proj||undefined}));if(H.busy!==k)return;H.d=j;H.key=k;H.v=v;H.err=''}
  catch(e){if(H.busy!==k)return;H.err=/غير معروف/.test(e.message)?'الرسوم تحتاج إضافة ملف Home.gs في Apps Script ونشر إصدار جديد.':e.message;if(H.key!==k){H.d=null}}
  finally{if(H.busy===k){H.busy=0;if(D.user&&UX.home)paint()}}};
/* بعد كل رسم للرئيسية: من الذاكرة فورًا، ثم طلب جديد فقط لو تغيّرت الفترة أو البيانات */
let sT=0;
window.homeDraw=()=>{if(!document.getElementById('hxg'))return;const u=(D.user||{}).username;if(H.u!==u){H.u=u;H.d=null;H.key='';H.proj='';H.err=''}
  const k=keyNow();if(H.key!==k&&H.busy!==k)H.d=H.d&&H.key.split('|').pop()===u?H.d:null;paint();clearTimeout(sT);
  if(H.key!==k)fetchD();else if(H.v!==D.v){const w=Math.max(0,20000-(Date.now()-H.t));if(w)sT=setTimeout(()=>{if(UX.home&&D.user)fetchD()},w);else fetchD()}};

/* ---------- التلميح عند المرور ---------- */
const tip=()=>{let t=document.getElementById('hxtip');if(!t){t=document.createElement('div');t.id='hxtip';t.hidden=true;t.setAttribute('role','tooltip');document.body.appendChild(t)}return t};
const tipShow=(g,x,y)=>{const cd=g.closest('.hx-c');if(!cd||!H.d)return;const c=curC(CARDS.find(z=>z.id===cd.dataset.c)),O=CH[c],k=g.dataset.k,V={};((H.d.c[c]||{}).rows||[]).forEach(r=>{if(r.k===k)V[r.s]=r});
  const age=O.kind==='age',S=age?[['','المستحق',AGE.find(a=>a[0]===k)[2]]]:O.ser,n=Object.values(V).reduce((s,r)=>s+r.n,0),t=tip();
  t.innerHTML=`<b>${esc(age?AGE.find(a=>a[0]===k)[1]:tName(k,1))}</b>${S.map(s=>`<p><i class="${s[2]}"></i><span>${esc(s[1])}</span><strong>${N(money((V[s[0]]||{}).v||0))}</strong></p>`).join('')}${O.net?`<p class="t"><span>الصافي</span><strong>${N(money(nz((V.r||{}).v)-nz((V.e||{}).v)))}</strong></p>`:O.stack?`<p class="t"><span>الإجمالي</span><strong>${N(money(nz((V.p||{}).v)+nz((V.d||{}).v)))}</strong></p>`:''}<small>${n?`اضغط لعرض ${n} حركة`:'لا توجد حركات'}</small>`;
  t.hidden=false;const w=t.offsetWidth,h=t.offsetHeight;t.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';t.style.top=(y-h-14<8?y+18:y-h-14)+'px'};
const tipHide=()=>{const t=document.getElementById('hxtip');if(t)t.hidden=true};
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const g=e.target.closest&&e.target.closest('.hx-c .hs');if(g)tipShow(g,e.clientX,e.clientY);else tipHide()},{passive:true});
document.addEventListener('focusin',e=>{const b=e.target.closest&&e.target.closest('.hx-c .hb');if(b&&b.matches(':focus-visible')){const r=b.getBoundingClientRect();tipShow(b.closest('.hs'),r.left+r.width/2,r.top)}else tipHide()});
addEventListener('scroll',tipHide,{passive:true,capture:true});document.addEventListener('click',tipHide,true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('.hx-c .hb')){e.preventDefault();const b=e.target.closest('.hb');A.hxd(b.dataset.i)}});
document.addEventListener('change',e=>{if(e.target.id==='hxb'){H.proj=e.target.value;fetchD()}});

/* ---------- الحركات خلف الرقم ---------- */
let HD=null;
const TY={BUD:'موازنة',PO:'أمر توريد',MO:'أمر إنتاج',ITEM:'صنف',SINV:'فاتورة مبيعات',PINV:'فاتورة مشتريات',GRN:'استلام مخزني'};
const COL={prod:['أمر الإنتاج','التاريخ','المنتج','الحالة','البيان','الكمية'],stock:['الكود','الصنف','الرصيد','القيمة'],icat:['الكود','الصنف','الرصيد','القيمة'],ar:['الفاتورة','التاريخ','العميل','العمر','المتبقي'],ap:['المستند','التاريخ','النوع','المورد','العمر','المتبقي'],
  sales:['الفاتورة','التاريخ','العميل','الحالة','البيان','المبلغ'],cust:['الفاتورة','التاريخ','العميل','الحالة','المبلغ'],item:['الفاتورة','التاريخ','العميل','الكمية','القيمة'],buy:['المستند','التاريخ','النوع','المورد','البيان','المبلغ']};
const SN={g:'المنتَج',l:'المخطط',p:'المحصَّل',d:'المتبقي',r:'إيراد',e:'مصروف',i:'مقبوض',o:'مدفوع'};
const cells=(c,x,lk)=>{const m=lk(c==='prod'?q3(x.v):f(x.v)),no=lk(esc(x.n||'—')),t=esc(TY[x.t]||(window.JTN?JTN(x.t):x.t)),p=esc(x.p||'—'),s=esc(((CH[c].ser||[]).find(z=>z[0]===x.s)||[])[1]||SN[x.s]||'');
  return c==='prod'?[no,esc(x.d),p,st(x.m),s,m]:c==='stock'||c==='icat'?[no,p,esc(x.m),m]:c==='ar'?[no,esc(x.d),p,esc(x.m),m]:c==='ap'?[no,esc(x.d),t,p,esc(x.m),m]:c==='sales'?[no,esc(x.d),p,st(x.m),s,m]:c==='cust'?[no,esc(x.d),p,st(x.m),m]:c==='item'?[no,esc(x.d),p,esc(x.m),m]:c==='buy'?[no,esc(x.d),t,p,esc(x.m||'—'),m]
  :[no,esc(x.d),t,p,esc(x.m||'—')].concat(HD.mix?[s]:[],[m])};
A.hxd=async i=>{const p=String(i||'').split('¦'),c=p[0],O=CH[c];if(!O||!H.d)return;let k=p[1]||'',not;const o=H.d.c[c]||{};
  if(k[0]==='~'&&k!=='~gen'){not=(o.rows||[]).slice().sort((a,b)=>b.v-a.v).slice(0,+k.slice(1)).map(r=>r.k);k=''}
  const rg=O.now?{}:{from:H.d.from,to:H.d.to};let j;
  try{j=await api('homeDrill',Object.assign({c,k:k||undefined,s:p[2]||undefined,not,proj:H.key.split('|')[2]||undefined},rg))}catch(e){toast(e.message,1);return}
  const mix=!p[2]&&O.ser&&O.ser.length>1,head=COL[c]||['المستند','التاريخ','النوع','الحساب','البيان'].concat(mix?['التصنيف']:[],['المبلغ']);
  HD={c,mix,t:O.t+(p[3]?' — '+p[3]:''),j,head};
  const lk=x=>t=>x.o&&x.i?ddl('hxo',[x.o,x.i,x.j||'',x.n||''].join('|'),t,'فتح '+(TY[x.t]||'المستند')):t;
  /* رقم لكل سلسلة من نفس بيانات الرسم، ولا يُجمع إيراد على مصروف */
  const tt=mix||c==='prod'?(c==='prod'?[['l','المخطط'],['g','المنتَج']]:O.ser).map(s=>{const v=k?((o.rows||[]).find(r=>r.k===k&&r.s===s[0])||{}).v:(o.tot||{})[s[0]];return[s[1],c==='prod'?q3(v||0):money(v||0)]}):[['الإجمالي',money(j.total)]];
  const go=goOf(c),per=O.now?'الأرصدة حتى اليوم':O.kind==='time'&&k?'':'من '+H.d.from+' إلى '+H.d.to;
  mdl(HD.t,`<div class="full hx-dh"><div class="hx-dt">${tt.map(x=>`<p><span>${esc(x[0])}</span><strong>${N(x[1])}</strong></p>`).join('')}<p><span>عدد الحركات</span><strong>${j.n}</strong></p></div><div class="hx-db"><span class="mu">${esc(per)}</span>${canA('g_gen','uiXls')?'<button type="button" class="b s o" data-a="hxx">تصدير Excel</button>':''}${go?`<button type="button" class="b s" data-a="dhgo" data-i="${go}">فتح في ${esc(MODS[go.split('|')[0]].title)}</button>`:''}</div></div>`
   +(j.n>j.rows.length?`<p class="full mu">يظهر أول ${j.rows.length} حركة من ${j.n}. اختر فترة أقصر لعرض الباقي.</p>`:'')
   +`<div class="full" style="overflow-x:auto">${tbl(head,j.rows.map(x=>cells(c,x,lk(x)))).replace('<table','<table data-card')}</div>`)};
/* فتح المستند نفسه؛ لو أقدم من المحمّل على الجهاز يُفتح قيده */
A.hxo=i=>{const [o,id,je,no]=String(i).split('|'),in_=(L,v)=>(L||[]).some(x=>String(x.id)===id)&&typeof A[v]==='function';
  if(o==='item')return A.mvi?A.mvi(id):0;
  if(o==='je')return ((AC().je||[]).some(x=>x.id==id)||!A.mvje)?A.vje2(id):A.mvje(no);
  const L={sinv:[(D.sal||{}).sinv,'vsi'],pinv:[AC().pinv,'vpi'],po:[D.po,'vpo'],inv:[(D.inv||{}).docs,'vd'],mo:[(D.mfg||{}).orders,'vmo']}[o];
  if(L&&in_(L[0],L[1]))return A[L[1]](id);
  if(/^po:/.test(je)&&(D.po||[]).some(x=>String(x.id)===je.slice(3))&&A.vpo)return A.vpo(je.slice(3)); /* استلام خارج صلاحياته: أمر التوريد نفسه */
  const jj=je&&(AC().je||[]).find(x=>x.id==je);if(jj)return A.vje2(je);
  toast('المستند '+no+' غير محمّل على هذا الجهاز أو خارج صلاحياتك. ابحث عنه برقمه من البحث أعلى الشاشة',1)};
A.hxx=()=>{if(!HD)return;const c=HD.c,plain=h=>{const e=document.createElement('i');e.innerHTML=h;return e.textContent};
  xlTables({tables:[{name:HD.t.slice(0,31),cols:HD.head,rows:HD.j.rows.map(x=>{const r=cells(c,x,t=>t).map(plain);r[r.length-1]=nz(x.v);return r})}]},HD.t)};
/* زر «تصدير Excel» أعلى الشاشة وهو في الرئيسية: أرقام كل الرسوم الظاهرة، ورقة لكل رسم */
setTimeout(()=>{const o=A.xl;A.xl=function(){if(!(UX.home&&H.d))return o&&o.apply(this,arguments);if(!canA('g_gen','uiXls')){toast('التصدير إلى Excel غير مفعّل في صلاحيات دورك',1);return}
  const T=[];CARDS.forEach(cd=>avail(cd).forEach(c=>{if(c==='bal')return;const O=CH[c],R=((H.d.c[c]||{}).rows)||[];if(!R.length)return;const nm=k=>O.kind==='time'?tName(k,1):(AGE.find(a=>a[0]===k)||[])[1]||k,L=R.slice().sort(O.kind==='time'||O.kind==='age'?(a,b)=>a.k<b.k?-1:a.k>b.k?1:0:(a,b)=>b.v-a.v);
    T.push({name:O.t.slice(0,31),cols:['البند'].concat(O.ser||c==='prod'?['التصنيف']:[],['القيمة','عدد الحركات']),rows:L.map(r=>[O.kind==='rank'||O.kind==='plan'?r.nm||'—':nm(r.k)].concat(O.ser?[(O.ser.find(s=>s[0]===r.s)||[])[1]||'']:c==='prod'?[SN[r.s]||'']:[],[nz(r.v),r.n]))})}));
  if(!T.length){toast('لا توجد أرقام للتصدير في هذه الفترة',1);return}xlTables({tables:T},'مؤشرات النشاط من '+H.d.from+' إلى '+H.d.to)}},0);
A.hxp=i=>{if(H.per===i)return;H.per=i;keep();const b=document.querySelector('.hx-bar');if(b)b.querySelectorAll('[data-a=hxp]').forEach(x=>{const on=x.dataset.i===i;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});fetchD()};
A.hxt=i=>{const [id,c]=i.split('|'),cd=CARDS.find(x=>x.id===id),el=document.querySelector(`.hx-c[data-c="${id}"]`);H.tab[id]=c;keep();if(!cd||!el||!H.d)return;el.innerHTML=cardIn(cd,c);drawAll();const b=el.querySelector('.hx-sg .on');if(b)b.focus({preventScroll:true})};
/* التنقل من الرئيسية: مديول|شاشة */
A.dhgo=i=>{const p=String(i||'').split('|');if(!p[0])return;if(dlg.open){dlg.close();if(dlg.open)return}A.mod(p[0]);if(p[1])A.go(p[1])};
A.dhref=async()=>{const b=document.querySelector('.hx-rf');if(b)b.classList.add('on');try{await load();H.err='';await fetchD()}catch(e){toast(e.message,1)}finally{const x=document.querySelector('.hx-rf');if(x)x.classList.remove('on')}};

/* ---------- التنسيق ---------- */
const css=()=>{if(document.getElementById('hx-css'))return;const s=document.createElement('style');s.id='hx-css';s.textContent=`
.hx-top{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin:4px 2px 16px}.hx-top>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 16px}.hx-top span{color:var(--m);font-size:calc(14px*var(--fz,1))}
.hello{margin:0!important;text-align:start;font-size:calc(27px*var(--fz,1));font-weight:600;color:var(--t)}
.hx-apps{--i0:var(--c);--i1:var(--p);--i2:color-mix(in srgb,var(--p) 30%,#fff);--i3:var(--a);display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));max-width:calc(var(--n)*170px);gap:12px;margin:0 0 30px}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .hx-apps{--i1:color-mix(in srgb,var(--p) 58%,#d9fff2);--i2:color-mix(in srgb,var(--p) 74%,#7f9c93)}}:root[data-theme=dark] .hx-apps{--i1:color-mix(in srgb,var(--p) 58%,#d9fff2);--i2:color-mix(in srgb,var(--p) 74%,#7f9c93)}
.hx-apps svg .a{fill:var(--i1)}.hx-apps svg .b{fill:var(--i2)}.hx-apps svg .y{fill:var(--i3)}.hx-apps svg .w{fill:var(--i0)}.hx-apps svg :is(.wl,.al,.al4){fill:none;stroke-linecap:round;stroke-linejoin:round;stroke:var(--i0);stroke-width:2.6}.hx-apps svg .al{stroke:var(--ak,#15201d)}.hx-apps svg .al4{stroke:var(--i1);stroke-width:3.4}.hx-q{margin:-12px 0 26px}.hx-q .hx-a button{padding-inline:16px 12px}
.hx-apps .app{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;width:auto;min-width:0;border:0;border-radius:var(--r);background:var(--c);color:var(--t);font:inherit;padding:16px 8px 13px;text-align:center;cursor:pointer;box-shadow:none;transition:background .15s}
.hx-apps .app b{display:grid;align-items:center;flex:1;min-width:0;max-width:100%;font-weight:600;font-size:calc(14.5px*var(--fz,1));line-height:1.4;overflow-wrap:anywhere}
.hx-apps .app i{display:grid;place-items:center;width:64px;height:64px;flex:none;border-radius:var(--rt);background:color-mix(in srgb,var(--p) 9%,var(--c));color:var(--i1);transition:background .15s}.hx-apps .app i svg{transition:transform .18s cubic-bezier(.2,.8,.3,1)}
.hx-apps .app em{position:absolute;top:10px;inset-inline-start:calc(50% + 20px);box-shadow:0 0 0 3px var(--c);font-style:normal;font-size:13px;font-weight:600;min-width:24px;height:24px;line-height:24px;padding:0 6px;box-sizing:border-box;text-align:center;border-radius:8px;background:var(--coral);color:var(--coralk,#15201d)}
.hx-apps .app:focus-visible{outline:2.5px solid var(--p);outline-offset:2px}
@media(hover:hover){.hx-apps .app:hover{background:color-mix(in srgb,var(--p) 9%,var(--c));color:var(--t)}.hx-apps .app:hover i{background:var(--c)}.hx-apps .app:hover i svg{transform:translateY(-2px)}.hx-apps .app:hover em{box-shadow:none}}
@media(max-width:1180px){.hx-apps{grid-template-columns:repeat(var(--nt),minmax(0,1fr))}}
.hx-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 2px 14px}.hx-bar h2{margin:0;margin-inline-end:auto;font-size:calc(20px*var(--fz,1));font-weight:600}
.hx-sg{display:inline-flex;gap:2px;padding:3px;border-radius:var(--rb);background:var(--c)}.hx-sg button{border:0;background:none;color:var(--m);font:inherit;font-size:calc(13.5px*var(--fz,1));font-weight:500;padding:0 13px;min-height:36px;border-radius:calc(var(--rb) - 2px);cursor:pointer;white-space:nowrap}.hx-sg button:hover{color:var(--t)}.hx-sg button.on{background:var(--btn);color:var(--btt)}.hx-sg button:focus-visible,.hx-go:focus-visible,.hx-rf:focus-visible,.hx-lg button:focus-visible,.hx-a button:focus-visible{outline:2.5px solid var(--p);outline-offset:1px}
.hx-c .hx-sg{background:var(--s)}.hx-c .hx-sg button{min-height:30px;padding:0 11px;font-size:calc(12.5px*var(--fz,1))}
.hx-bar select{width:auto;min-width:130px;max-width:210px;border-color:transparent}
.hx-rf,.hx-go{display:grid;place-items:center;width:42px;height:42px;flex:none;border:0;border-radius:var(--rb);background:var(--c);color:var(--t);cursor:pointer}.hx-go{width:32px;height:32px;background:none;color:var(--m)}.hx-go:hover{background:var(--s);color:var(--t)}.hx-rf.on svg{animation:hxs 1s linear infinite}@keyframes hxs{to{transform:rotate(360deg)}}
.hx-g{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:14px;transition:opacity .2s}.hx-g.ld{opacity:.5}.hx-er{flex:1 1 100%;margin:0!important;text-align:center}.hx-er.ldbx{min-height:300px}
.hx-c{box-sizing:border-box;flex:1 1 380px;min-width:0;display:flex;flex-direction:column;background:var(--c);border-radius:var(--r);padding:18px 20px 16px}.hx-c.l{flex:1.62 1 560px}.hx-c.s{flex-basis:310px}.hx-c.x{flex:1 1 100%}
.hx-h{display:flex;align-items:center;gap:8px;min-height:36px}.hx-h h3{margin:0;margin-inline-end:auto;font-size:calc(15.5px*var(--fz,1));font-weight:600;color:var(--t);line-height:1.4}.hx-h>small{color:var(--m)}
.hx-gen{appearance:none;border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:var(--l);text-underline-offset:4px}.hx-gen:hover{color:var(--t)}
.hx-n{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px;margin:4px 0 2px}.hx-n small{flex:1 1 100%;color:var(--m);font-size:calc(13px*var(--fz,1))}.hx-n strong{font-size:calc(30px*var(--fz,1));font-weight:600;line-height:1.35;letter-spacing:-.01em}.hx-n p{margin:0;display:flex;flex-wrap:wrap;gap:4px 7px;align-items:center;color:var(--m);font-size:calc(13px*var(--fz,1))}
.hx-c .neg{color:var(--cor-t,#a82a14)!important}
.hx-dl{font-weight:600;padding:1px 8px;border-radius:6px;color:var(--t)}.hx-dl.up{background:var(--kg,var(--mint2))}.hx-dl.dn{background:var(--kc,var(--coral2))}
.hx-lg{display:flex;flex-wrap:wrap;gap:4px 6px;margin:6px -8px 0}.hx-lg button{display:inline-flex;align-items:center;gap:8px;border:0;background:none;color:var(--m);font:inherit;font-size:calc(13px*var(--fz,1));padding:4px 8px;min-height:32px;border-radius:8px;cursor:pointer}.hx-lg button:hover{background:var(--s)}.hx-lg b{font-weight:600;color:var(--t)}
.hx-lg i,#hxtip i{width:12px;height:12px;border-radius:3px;flex:none}
:is(.hx-lg,#hxtip) i.g{background:var(--h1,var(--p))}:is(.hx-lg,#hxtip) i.y{background:var(--h2,var(--a))}:is(.hx-lg,#hxtip) i.c{background:var(--coral)}:is(.hx-lg,#hxtip) i.m{background:color-mix(in srgb,var(--mint) 72%,var(--p))}:is(.hx-lg,#hxtip) i.r{background:#c2452c}
.hx-p{flex:1;min-width:0;margin-top:10px;display:flex;flex-direction:column;justify-content:flex-end}.hx-cap{margin:4px 0 0;font-size:calc(12px*var(--fz,1));color:var(--m);text-align:center}.hx-emp{flex:1;display:grid;place-items:center;min-height:150px;color:var(--m);text-align:center;padding:10px}
.hv{display:block;direction:ltr;font-family:inherit;overflow:visible;max-width:100%}.hv text{fill:var(--m);font-size:12px;direction:rtl}.hv .tk{text-anchor:end}.hv .xl,.hv .vl,.hv .nt{text-anchor:middle}.hv .vl{fill:var(--t);font-weight:600;font-size:12.5px;paint-order:stroke;stroke:var(--c);stroke-width:4px;stroke-linejoin:round}.hv .nt{fill:var(--ok);font-weight:600;font-size:12px}.hv .nt.neg{fill:var(--cor-t,#a82a14)}
.hv .gl{stroke:color-mix(in srgb,var(--l) 70%,transparent)}.hv .gz{stroke:color-mix(in srgb,var(--m) 45%,transparent)}.hv .hh{fill:transparent}.hv .hh[data-a],.hv .hb{cursor:pointer}
.hv .f.g{fill:var(--h1,var(--p))}.hv .f.y{fill:var(--h2,var(--a))}.hv .f.c{fill:var(--coral)}.hv .f.m{fill:color-mix(in srgb,var(--mint) 72%,var(--p))}.hv .f.r{fill:#c2452c}
.hv .hb{outline:none;transition:opacity .15s}.hv .hb:focus-visible path{stroke:var(--t);stroke-width:1.6;stroke-linejoin:round}
@media(hover:hover){.hv .hs:hover .hh{fill:color-mix(in srgb,var(--p) 5%,transparent)}.hv:has(.hb:hover) .hb:not(:hover){opacity:.45}}
.hx-l{display:flex;flex-direction:column;gap:2px;margin-inline:-8px;flex:1;justify-content:space-between}.hx-l.few{justify-content:flex-start;gap:12px}.hx-l.few .br{height:16px}
.hx-r{display:grid;grid-template-columns:minmax(0,1fr) auto 34px;align-items:baseline;gap:5px 8px;border:0;background:none;color:var(--t);font:inherit;font-size:calc(13.5px*var(--fz,1));text-align:start;padding:7px 8px;border-radius:10px;cursor:pointer}.hx-r:hover{background:var(--s)}.hx-r:focus-visible{outline:2.5px solid var(--p);outline-offset:-1px}
.hx-r .n{line-height:1.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hx-r b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.hx-r b s{text-decoration:none;font-weight:400;color:var(--m);font-size:.92em}.hx-r small{color:var(--m);font-size:calc(12px*var(--fz,1));text-align:end;font-variant-numeric:tabular-nums}.hx-r small:empty{display:none}.hx-r:has(small:empty){grid-template-columns:minmax(0,1fr) auto}
.br{grid-column:1/-1;display:block;height:10px}.br u{display:block;height:100%;width:var(--w);--cu:var(--p);background:var(--cu);border-start-end-radius:4px;border-end-end-radius:4px}.br.g u{--cu:var(--h1,var(--p))}.br.y u{--cu:var(--h2,var(--a))}.br.m u{--cu:color-mix(in srgb,var(--mint) 72%,var(--p))}.br.c u{--cu:var(--coral)}.br.w u{--cu:color-mix(in srgb,var(--m) 38%,var(--c))}.br.r u{--cu:#c2452c}
.br.tr{background:color-mix(in srgb,var(--t) 9%,transparent);border-start-end-radius:4px;border-end-end-radius:4px}
.hx-a{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:8px;margin-top:8px}.hx-a button{display:flex;align-items:center;gap:12px;min-height:48px;border:0;border-radius:var(--rt);background:var(--s);color:var(--t);font:inherit;font-size:calc(14px*var(--fz,1));padding:0 14px 0 10px;text-align:start;cursor:pointer}.hx-a button:hover{background:var(--mint2)}.hx-a b{min-width:30px;height:30px;line-height:30px;box-sizing:border-box;padding:0 7px;border-radius:8px;text-align:center;background:var(--a);color:var(--ak,#15201d);font-weight:600}.hx-a span{flex:1}.hx-a svg{color:var(--m)}
.hx-f>div{display:flex;align-items:center;gap:14px;padding:9px 0;border-bottom:1px solid color-mix(in srgb,var(--l) 75%,transparent);font-size:calc(13.5px*var(--fz,1))}.hx-f>div:last-child{border:0;padding-bottom:0}.hx-f span{color:var(--m);font-variant-numeric:tabular-nums;white-space:nowrap}.hx-f p{flex:1;min-width:0;margin:0}.hx-f p b{display:block;font-weight:500}.hx-f p small{display:block;color:var(--m);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hx-f strong{font-weight:600;font-variant-numeric:tabular-nums}
.hx-dh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 28px;background:var(--mint2);border-radius:var(--rt);padding:16px 20px;margin-bottom:6px}.hx-dt{display:flex;flex-wrap:wrap;gap:10px 40px}.hx-dt p{margin:0}.hx-dt span{display:block;color:var(--m);font-size:13px}.hx-dt strong{font-size:calc(24px*var(--fz,1));font-weight:600;line-height:1.4}.hx-db{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.hx-db .b.o{background:var(--c)}
#hxtip{position:fixed;z-index:60;pointer-events:none;min-width:168px;background:var(--side,#15201d);color:#fff;border-radius:12px;padding:11px 14px;font-size:13px;box-shadow:0 12px 32px rgba(8,20,16,.28)}#hxtip[hidden]{display:none}#hxtip b{display:block;font-weight:600;margin-bottom:5px}#hxtip p{display:flex;align-items:center;gap:8px;margin:3px 0}#hxtip strong{margin-inline-start:auto;padding-inline-start:18px;font-weight:600;font-variant-numeric:tabular-nums}#hxtip .t{border-top:1px solid rgba(255,255,255,.2);padding-top:5px;margin-top:6px}#hxtip small{display:block;margin-top:6px;opacity:.78}#hxtip i{box-shadow:0 0 0 1px rgba(255,255,255,.35)}
@keyframes hxu{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes hxc{from{transform:scaleY(0)}to{transform:none}}@keyframes hxw{from{width:0}}
.an>.hx-c{animation:hxu .5s ease both;animation-delay:calc(var(--i,0)*55ms)}.hr{transform-box:fill-box;transform-origin:50% 100%}.an .hr{animation:hxc .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--d,0ms) + 180ms)}.an .br u{animation:hxw .8s cubic-bezier(.2,.8,.2,1) both;animation-delay:.25s}
@media(max-width:620px){.hello{font-size:calc(22px*var(--fz,1))}.hx-apps{grid-template-columns:repeat(var(--nm),minmax(0,1fr));gap:8px;margin-bottom:24px}.hx-apps .app{padding:13px 6px 11px;gap:8px;border-radius:var(--rt)}.hx-apps .app i{width:56px;height:56px}.hx-apps .app i svg{width:36px;height:36px}.hx-apps .app b{font-size:calc(13px*var(--fz,1))}.hx-apps .app em{min-width:22px;height:22px;line-height:22px;font-size:12px;padding:0 5px;top:8px;inset-inline-start:calc(50% + 17px)}
 .hx-bar h2{flex:1 1 60%}.hx-bar .hx-sg{order:3;flex:1 1 100%;overflow-x:auto;scrollbar-width:none}.hx-bar .hx-sg button{flex:1 0 auto;min-height:40px;padding:0 8px}.hx-bar select{order:4;flex:1 1 100%;max-width:none}
 .hx-g{gap:10px}.hx-c,.hx-c.l,.hx-c.s{flex:1 1 100%;padding:16px 14px 14px}.hx-n strong{font-size:calc(26px*var(--fz,1))}.hx-go{width:40px;height:40px}.hx-c .hx-sg button{min-height:36px}.hx-r{padding-block:9px}.hx-dt{gap:8px 26px}.hx-dt strong{font-size:20px}.hx-db{width:100%}.hx-db .b{flex:1 1 auto;min-height:42px}}
@media(prefers-reduced-motion:reduce){.hx-g *,.hx-apps *{animation:none!important;transition:none!important}}
@media print{.hx,.hx-g,.hx-apps{display:none}}
`;document.head.appendChild(s)};
})();
