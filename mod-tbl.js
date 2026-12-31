/* =====================================================================
   طبقة الجداول والشاشات (تُحمَّل بعد mod-ux.js وقبل mod-ui.js)
   ١) نافذة رأس العمود: ترتيب (أصغر↔أكبر / أ↔ي) + بحث بجزء من كلمة داخل العمود + تأكيد/إلغاء
   ٢) صف إجمالي فرعي (Sub Total) خافت أسفل كل جدول فيه قيم مالية، يتبع الصفوف المعروضة بعد التصفية
   ٣) حفظ حالة الشاشة: الفرز وتصفية الأعمدة والمعايير والتمرير تبقى كما هي عند الدخول لشاشة أخرى ثم الرجوع
   ٤) تسلسل النوافذ: الرجوع من شاشة الحركات إلى الشاشة السابقة كما تركتها (نفس الترتيب والتصفية والتمرير)
   ===================================================================== */
(()=>{
'use strict';
window.TBLX=true; /* علامة تعطّل الفرز القديم بالنقر المباشر على الرأس (mod-ux.js) لأن النافذة الجديدة تحلّ محلّه */

/* ---------- أنماط ---------- */
{const st=document.createElement('style');st.id='tbl-css';st.textContent=`
th.sr.fl{box-shadow:inset 0 -3px 0 var(--a)}
th.sr.fl::before{content:'';display:inline-block;width:9px;height:9px;margin-inline-end:5px;background:var(--a);clip-path:polygon(0 0,100% 0,62% 48%,62% 100%,38% 86%,38% 48%);vertical-align:-1px}
tr[data-cf="1"]{display:none}
.tfp{position:fixed;z-index:9999;width:256px;max-width:calc(100vw - 16px);background:var(--c);color:var(--t);border:1px solid var(--l);border-radius:10px;box-shadow:0 12px 30px #0003;padding:8px 8px 7px;font-size:13px;direction:rtl;text-align:right}
.tfp::after{content:'';position:absolute;left:var(--ax,50%);width:10px;height:10px;background:var(--c);border:1px solid var(--l);border-top:0;border-left:0;transform:translateX(-50%) rotate(45deg);bottom:-6px}
.tfp[data-pos=b]::after{bottom:auto;top:-6px;transform:translateX(-50%) rotate(225deg)}
.tfp .tfh{font-weight:800;font-size:12.5px;margin:0 0 3px;padding:0 2px 5px;border-bottom:1px solid var(--l);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tfp .tfo{display:flex;align-items:center;gap:8px;padding:4px 6px;border-radius:6px;cursor:pointer;margin:0;font-weight:600;font-size:12.5px;line-height:1.3}
.tfp .tfo:hover{background:var(--s)}
.tfp .tfo i{width:14px;height:14px;border:2px solid var(--m);border-radius:50%;flex:none;display:inline-block;box-sizing:border-box}
.tfp .tfo[aria-checked=true] i{border-color:var(--p);background:radial-gradient(circle,var(--p) 0 42%,transparent 48%)}
.tfp .tfo:focus-visible{outline:2px solid var(--a);outline-offset:1px}
.tfp .tfq{margin:5px 0 6px}
.tfp .tfq input{width:100%;box-sizing:border-box}
.tfp .tfa{display:flex;gap:8px}
.tfp .tfa .b{flex:1;justify-content:center}
.tfp .tfm{margin-top:5px;text-align:center}
.tfp .tfm a{font-size:12px;color:var(--m);cursor:pointer;text-decoration:underline}
tfoot.stf td{background:var(--s);color:var(--m);font-weight:700;font-size:12.5px;border-top:2px solid var(--l);border-bottom:0;font-variant-numeric:tabular-nums;white-space:nowrap}
tfoot.stf td.stl{color:var(--m);font-weight:800}
.lst .tfcl{margin-inline-start:10px;color:var(--p);cursor:pointer;text-decoration:underline}
#mcx[hidden]{display:none!important}
@media print{.tfp{display:none!important}}
a.dd{color:var(--p);cursor:pointer;text-decoration:none;border-bottom:1px dotted currentColor}
a.dd:hover{color:var(--a);border-bottom-style:solid}
`;document.head.appendChild(st)}

/* ---------- أدوات النص والأرقام ---------- */
const MARK=/[⇅↑↓▲▼↕]/g;
const ltxt=h=>h.textContent.replace(MARK,'').replace(/\s+/g,' ').trim();
const ARM={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه'};
const AR=s=>String(s==null?'':s).replace(/[\u064B-\u065F\u0670\u0640,]|[أإآٱىة]|\s+/g,m=>ARM[m]!==undefined?ARM[m]:(m.charCodeAt(0)<=32||/\s/.test(m)?' ':'')).trim().toLowerCase();
/* نص الخلية المطبَّع مع تخزينه مؤقتًا (يُعاد حسابه إن تغيّر النص) */
const cellN=c=>{const t=c.textContent;if(c._tx!==t){c._tx=t;c._nt=AR(t)}return c._nt};
const NUMRX=/^[\u200e\u200f\s]*[-−–+]?\(?\s*\d[\d,]*(?:\.\d+)?\s*\)?[\u200e\u200f\s]*$/;
const pnum=s=>{s=String(s).replace(/[\u200e\u200f\s]/g,'').replace(/[−–]/g,'-').replace(/,/g,'');let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}const v=+s;return s===''||isNaN(v)?NaN:(neg?-v:v)};
 /* قيمة الخلية الرقمية: إن وُجد داخلها عنصر data-sv (قيمة بإشارتها) اعتُمد، وإلا قُرئ النص.
    تُستعمل في الأعمدة التي يُكتب بجانب رقمها بيان (مثل «مستحق للموظف») ليدخل المجموع والترتيب. */
 const svEl=c=>c&&c.querySelector?c.querySelector('[data-sv]'):null;
 const cnum=c=>{const e=svEl(c);if(e){const v=parseFloat(e.getAttribute('data-sv'));return isNaN(v)?NaN:v}return pnum(c.textContent)};
 /* عرض مجموع عمود ذي قيم بإشارة: الصافي + اتجاهه (مدين/دائن أو مستحق للموظف/علينا) */
 const svFmt=(v,c)=>{const a=fmt(Math.abs(v));if(c.sp||c.sn)return a+(v>0.004&&c.sp?' '+c.sp:v<-0.004&&c.sn?' '+c.sn:'');return v<-0.004?'-'+a:a};
const dIso=t=>{let m=String(t).match(/(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];m=String(t).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
const EMPTY=x=>x===''||x==='—'||x==='-'||x==='–';

/* صفوف الإجمالي والملخصات (لا تدخل في الفرز ولا التصفية ولا الجمع) */
const TOTRX=/^\s*(?:ال)?(?:إجمالي|اجمالي|مجموع|مجمل|صافي|مجاميع)/;
const SUMRX=/^\s*(?:ال)?رصيد\s+(?:ال)?(?:ختامي|افتتاحي|أول|اول|آخر|اخر|سابق|مرحل|مرحّل)/;
/* أعمدة قابلة للجمع: مبالغ وقيم مالية فقط (لا أسعار ولا نسب ولا أكواد ولا كميات بوحدات مختلفة) */
const SUM_YES=/(مبلغ|قيمه|اجمالي|مدين|دائن|ضريبه|خصم|مدفوع|مسدد|محصل|مقبوض|متبقي|متبقى|مستحق|مفوتر|مردود|صافي|اساسي|بدلات|مكافات|مكافا|حوافز|جزاءات|جزاء|استحقاقات|استقطاعات|سلف|عهد|رصيد|ايراد|مصروف|موازنه|فعلي|انحراف|فرق|اجر|راتب|عموله|اهلاك|قسط|تحصيل|سداد|وارد|صادر|دفعه|عربون|تكلفه|استقطاع|مبيعات|مشتريات|ربح|خساره|رواتب)/;
const SUM_NO=/(%|وجبه|القائم ل|نسبه|معدل|سعر|متوسط|كود|رقم|هاتف|ايام|عدد|كميه|وحده|عمر|مده|مخطط)/;

const SKIP_T='.pm,#dzbar,[data-notf],.kb,#ps,.cmd';
const fmt=n=>(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

/* ---------- حالة الجداول الدائمة (تبقى بعد إعادة رسم الشاشة) ---------- */
let TS={};           /* مفتاح الجدول ← {s:{c,d}|null,q:{عمود:نص}} */
let BUSY=false;
const OBS=[];
const flush=()=>OBS.forEach(o=>o.takeRecords());

/* ---------- تحليل الجدول ---------- */
function eligible(t){
  if(!t.tHead||!t.tBodies[0]||t.closest(SKIP_T))return false;
  if(t.tHead.rows.length!==1)return false;
  const hr=t.tHead.rows[0];if(hr.cells.length<2)return false;
  if([...hr.cells].some(h=>h.colSpan>1||h.rowSpan>1))return false;
  const tb=t.tBodies[0];
  if(tb.querySelector('input:not([type=checkbox]):not([type=hidden]),select,textarea'))return false;   /* جداول الإدخال (بنود الفواتير والقيود ...) */
  if(tb.querySelector('td [style*="padding-right"],td [style*="padding-inline-start"]'))return false;    /* قوائم هرمية (قائمة الدخل والمركز المالي) */
  return true;
}
const labelOf=(r,lead)=>{for(let i=lead;i<r.cells.length;i++){const x=r.cells[i].textContent.trim();if(x)return x}return ''};
function kindOf(r,n,lead){
  if(r.cells.length!==n)return 's';
  const c=r.classList;
  if(c.contains('tot'))return 't';
  if(c.contains('stot')||c.contains('drrow')||r.hasAttribute('data-ph'))return 's';
  const l=labelOf(r,lead);
  if(TOTRX.test(l))return 't';
  if(SUMRX.test(l))return 's';
  return 'd';
}
function meta(t,force){
  const tb=t.tBodies[0],hr=t.tHead.rows[0],stamp=tb.rows.length+'|'+hr.cells.length;
  if(!force&&t._m&&t._m.stamp===stamp)return t._m;
  const th=[...hr.cells],n=th.length;
  let lead=0;while(lead<n&&(th[lead].classList.contains('sq')||th[lead].querySelector('input[type=checkbox]')))lead++;
  const labels=th.map(h=>ltxt(h)),seen={},keys=th.map((h,i)=>{
    if(i<lead||!labels[i]||h.querySelector('button,input,select'))return '';
    const k=AR(labels[i]);seen[k]=(seen[k]||0)+1;return seen[k]>1?k+'#'+seen[k]:k});
  const rows=[];let hasTot=false;const all=[...tb.rows],big=all.length>800;
  all.forEach((r,ix)=>{const k=(big&&ix>4&&ix<all.length-5&&r.cells.length===n&&!r.className)?'d':kindOf(r,n,lead);if(k==='d')rows.push(r);else if(k==='t'&&r.cells.length===n)hasTot=true});
  rows.forEach(r=>{if(r._oi===undefined)r._oi=(t._oiN=(t._oiN||0)+1)});
  const cols=th.map((h,i)=>{
    const c={i,type:'text',sum:false};if(!keys[i])return c;
    const sample=rows.length>600?rows.filter((r,k)=>k%Math.ceil(rows.length/600)===0):rows;
    const vals=sample.map(r=>r.cells[i].textContent.trim()).filter(x=>!EMPTY(x));
    const svc=sample.map(r=>r.cells[i]).filter(x=>svEl(x));   /* خلايا تحمل قيمة رقمية بإشارتها (data-sv) */
    if(vals.length){
      if(svc.length&&svc.length/vals.length>=.9){c.type='num';c.sv=true;const se=svEl(svc[0]);c.sp=se.getAttribute('data-sp')||'';c.sn=se.getAttribute('data-sn')||''}
      else if(vals.filter(x=>dIso(x)).length/vals.length>=.9&&!vals.every(x=>NUMRX.test(x)))c.type='date';
      else if(vals.filter(x=>NUMRX.test(x)).length/vals.length>=.9)c.type='num';
      c.ne=vals.length}
    return c});
  const lbl=labels.map(AR);
  const hasDC=lbl.some(x=>/(^|\s)مدين/.test(x))&&lbl.some(x=>/(^|\s)دائن/.test(x)),hasUnit=lbl.some(x=>/وحده/.test(x));
  cols.forEach(c=>{if(c.type!=='num'||!(c.ne>=1))return;const l=lbl[c.i];if(!SUM_YES.test(l)||SUM_NO.test(l))return;
    if(/رصيد/.test(l)&&hasDC)return;                    /* الرصيد التراكمي في كشوف الحساب لا يُجمع */
    if(/(رصيد|وارد|صادر)/.test(l)&&hasUnit)return;      /* كميات بوحدات مختلفة لا تُجمع */
    c.sum=true});
  const sumCols=cols.filter(c=>c.sum);
  const m=t._m={stamp,th,n,lead,labels,keys,rows,cols,hasTot,sumCols,showFoot:rows.length>=2&&sumCols.length>0};
  return m}

/* ---------- مفتاح الجدول الدائم ---------- */
function tkey(t,m){
  if(t.closest('dialog'))return '';
  const sig=m.keys.filter(Boolean).join('|').slice(0,160);
  let dup=0;for(const x of document.querySelectorAll('#v table')){if(x===t)break;if(x._sig===sig)dup++}
  t._sig=sig;
  return (typeof mod==='string'?mod:'')+'/'+(typeof view==='string'?view:'')+'|'+sig+'#'+dup}

/* ---------- الفرز ---------- */
function cmpFor(col,ci,dir){
  const d=dir==='dsc'?-1:1;
  if(col.type==='num')return(a,b)=>{const x=a.v,y=b.v,nx=isNaN(x),ny=isNaN(y);if(nx&&ny)return 0;if(nx)return 1;if(ny)return -1;return(x-y)*d};
  if(col.type==='date')return(a,b)=>{const x=a.v,y=b.v;if(!x&&!y)return 0;if(!x)return 1;if(!y)return -1;return(x<y?-1:x>y?1:0)*d};
  return(a,b)=>{const x=a.v,y=b.v;if(!x&&!y)return 0;if(!x)return 1;if(!y)return -1;return x.localeCompare(y,'ar',{numeric:true,sensitivity:'base'})*d}}
function sortRows(t,m,st){
  const tb=t.tBodies[0],ci=st.s?m.keys.indexOf(st.s.c):-1,col=ci>=0?m.cols[ci]:null;
  const val=!col?r=>r._oi:col.type==='num'?r=>cnum(r.cells[ci]):col.type==='date'?r=>dIso(r.cells[ci].textContent):r=>r.cells[ci].textContent.trim();
  const cmp=!col?(a,b)=>a.v-b.v:cmpFor(col,ci,st.s.d);
  const rows=[...tb.rows],isD=new Set(m.rows);
  let seg=[];
  const put=()=>{if(seg.length<2){seg=[];return}
    const arr=seg.map(r=>({r,v:val(r)}));arr.sort(cmp);
    const same=arr.every((x,k)=>x.r===seg[k]);
    if(!same){const after=seg[seg.length-1].nextSibling;arr.forEach(x=>tb.insertBefore(x.r,after))}
    seg=[]};
  rows.forEach(r=>{if(isD.has(r))seg.push(r);else put()});put()}

/* ---------- العدّادات والإجماليات ---------- */
const visible=r=>!r.hidden&&r.dataset.dr!=='1'&&r.dataset.cf!=='1';
function counts(t,m){
  const tot=m.rows.length,vis=m.rows.filter(visible).length,st=t._st||{},nf=Object.keys(st.q||{}).length;
  let l=t.parentElement&&t.parentElement.querySelector(':scope>.lst');
  if(!l&&nf){l=document.createElement('div');l.className='lst tfl';t.insertAdjacentElement('afterend',l)}
  if(!l)return;
  l.innerHTML=(vis===tot?tot:vis+' من '+tot)+' سجل'+(nf?' <a class="tfcl">مسح تصفية الأعمدة</a>':'');
  if(!nf&&l.classList.contains('tfl'))l.remove()}
function foot(t,m){
  let tf=t.querySelector(':scope>tfoot.stf');
  const vis=m.rows.filter(visible),sums={};
  if(!m.showFoot||(m.hasTot&&vis.length===m.rows.length)){if(tf)tf.remove();return}
  m.sumCols.forEach(c=>{let s=0;vis.forEach(r=>{const v=cnum(r.cells[c.i]);if(!isNaN(v))s+=v});sums[c.i]=Math.abs(s)<0.005?0:s});
  if(!tf){tf=document.createElement('tfoot');tf.className='stf';t.appendChild(tf)}
  const lc=m.cols.findIndex(c=>c.i>=m.lead&&!c.sum&&m.keys[c.i]);
  const tr=document.createElement('tr');tr.className='stot';
  const filtered=vis.length!==m.rows.length;
  for(let i=0;i<m.n;i++){
    const td=document.createElement('td');
    if(i<m.lead)td.className='sqx';
    else if(sums[i]!==undefined){const cc=m.cols[i];td.textContent=(cc&&cc.sv)?svFmt(sums[i],cc):fmt(sums[i])}
    else if(i===lc){td.className='stl';td.textContent=filtered?'المجموع ('+vis.length+' من '+m.rows.length+')':'المجموع'}
    tr.appendChild(td)}
  tf.replaceChildren(tr)}
function recalc(t){
  if(!t._tf||!t.isConnected)return;
  BUSY=true;try{const m=meta(t);counts(t,m);foot(t,m)}finally{BUSY=false;flush()}}

/* ---------- تطبيق الحالة (تصفية + ترتيب + مؤشرات) ---------- */
function apply(t){
  const m=meta(t),st=t._st;
  BUSY=true;
  try{
    const qs=Object.entries(st.q||{}).map(([k,v])=>[m.keys.indexOf(k),AR(v)]).filter(([i,v])=>i>=0&&v);
    m.rows.forEach(r=>{let ok=true;for(const [i,v] of qs){if(!cellN(r.cells[i]).includes(v)){ok=false;break}}
      if(ok){if(r.dataset.cf)delete r.dataset.cf}else r.dataset.cf='1'});
    sortRows(t,m,st);
    m.th.forEach((h,i)=>{const k=m.keys[i];if(!k)return;
      h.classList.toggle('asc',!!(st.s&&st.s.c===k&&st.s.d==='asc'));h.classList.toggle('dsc',!!(st.s&&st.s.c===k&&st.s.d==='dsc'));h.classList.toggle('fl',!!(st.q&&st.q[k]))});
    counts(t,m);foot(t,m);
  }finally{BUSY=false;flush()}}

function ensure(t){
  if(t._tf||t._ni||!t.isConnected)return;
  if(!eligible(t)){t._ni=1;return}
  const m=meta(t,true);if(m.rows.length<2)return;
  t._tf=1;const key=tkey(t,m);t._key=key;
  t._st=key?(TS[key]||(TS[key]={s:null,q:{}})):{s:null,q:{}};
  m.th.forEach((h,i)=>{if(!m.keys[i])return;h.classList.add('sr');h.title='اضغط للترتيب والبحث في العمود'});
  apply(t)}

/* ---------- نافذة رأس العمود ---------- */
let POP=null;
const closePop=()=>{if(POP){POP.el.remove();POP=null}};
function openPop(t,i){
  const th=t.tHead.rows[0].cells[i];
  if(POP&&POP.th===th){closePop();return}
  closePop();
  const m=meta(t),key=m.keys[i],st=t._st,col=m.cols[i];if(!key)return;
  const L=col.type==='num'?['من الأصغر إلى الأكبر','من الأكبر إلى الأصغر']:col.type==='date'?['من الأقدم إلى الأحدث','من الأحدث إلى الأقدم']:['من أ إلى ي','من ي إلى أ'];
  const cur=st.s&&st.s.c===key?st.s.d:'',q0=(st.q&&st.q[key])||'';
  const el=document.createElement('div');el.className='tfp';el.setAttribute('role','dialog');el.setAttribute('aria-label','ترتيب وبحث العمود');
  el.innerHTML=`<div class="tfh">${esc(m.labels[i])}</div>
<div class="tfo" role="radio" tabindex="0" data-d="asc" aria-checked="${cur==='asc'}"><i></i><span>↑ ترتيب ${L[0]}</span></div>
<div class="tfo" role="radio" tabindex="0" data-d="dsc" aria-checked="${cur==='dsc'}"><i></i><span>↓ ترتيب ${L[1]}</span></div>
<div class="tfq"><input type="search" placeholder="بحث بجزء من الكلمة في هذا العمود…" value="${esc(q0)}" autocomplete="off"></div>
<div class="tfa"><button type="button" class="b s tfok">تأكيد</button><button type="button" class="b s o tfx">إلغاء</button></div>
${(cur||q0)?'<div class="tfm"><a class="tfc">مسح ترتيب وبحث هذا العمود</a></div>':''}`;
  (t.closest('dialog')||document.body).appendChild(el);
  POP={el,th,t};place(true);/* الموضع: فوق رأس العمود مباشرة، وتحته إن لم تتسع المساحة أعلاه */
  const inp=el.querySelector('input[type=search]');
  const done=()=>{const rv=el.querySelector('.tfo[aria-checked=true]'),q=inp.value.trim();
    if(rv)st.s={c:key,d:rv.dataset.d};else if(st.s&&st.s.c===key)st.s=null;
    if(q)st.q[key]=q;else delete st.q[key];
    closePop();apply(t)};
  el.querySelector('.tfok').onclick=done;
  el.querySelector('.tfx').onclick=closePop;
  const clr=el.querySelector('.tfc');if(clr)clr.onclick=()=>{if(st.s&&st.s.c===key)st.s=null;delete st.q[key];closePop();apply(t)};
  el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();done()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop()}});
  /* خيارا الترتيب: اختيار واحد على الأكثر، والضغط على المحدد مرة أخرى يلغي اختياره */
  const opts=[...el.querySelectorAll('.tfo')];
  const pick=o=>{const was=o.getAttribute('aria-checked')==='true';opts.forEach(x=>x.setAttribute('aria-checked','false'));if(!was)o.setAttribute('aria-checked','true')};
  opts.forEach(o=>{o.addEventListener('click',()=>pick(o));o.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();e.stopPropagation();pick(o)}})});
  inp.focus();inp.select()}
document.addEventListener('click',e=>{
  const x=e.target;if(!x||!x.closest)return;
  if(x.closest('.tfp'))return;
  const th=x.closest('th.sr');
  if(th){const t=th.closest('table');if(t&&t._tf){const i=[...t.tHead.rows[0].cells].indexOf(th);if(i>=0){openPop(t,i);return}}}
  closePop();
  const c=x.closest('.tfcl');if(c){const t=c.closest('.lst').previousElementSibling;const tb=t&&t.tagName==='TABLE'?t:(c.closest('.lst').parentElement.querySelector('table'));if(tb&&tb._tf){tb._st.q={};apply(tb)}}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&POP){e.preventDefault();e.stopPropagation();closePop()}},true);
const place=init=>{if(!POP)return;if(window.isM&&isM()){el0();return}const{el,th}=POP;if(!th.isConnected){closePop();return}
  const r=th.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,hh=((document.querySelector('header')||{}).offsetHeight||56)+4;
  if(!init&&(r.bottom<hh||r.top>innerHeight)){closePop();return}
  let top=r.top-h-9,pos='t';if(top<hh){top=r.bottom+9;pos='b'}
  let left=r.left+r.width/2-w/2;left=Math.max(8,Math.min(left,innerWidth-w-8));
  el.style.top=Math.max(4,top)+'px';el.style.left=left+'px';el.dataset.pos=pos;el.style.setProperty('--ax',Math.max(14,Math.min(w-14,r.left+r.width/2-left))+'px')};
window.addEventListener('resize',place);
document.addEventListener('scroll',e=>{if(POP&&!(e.target.closest&&e.target.closest('.tfp')))place()},true);

/* على الهاتف النافذة لوحة سفلية ثابتة (التنسيق في theme-tiles.css) */
function el0(){const e=POP&&POP.el;if(e){e.style.top=e.style.left='';e.dataset.pos='m'}}

/* ---------- المراقبة: جداول جديدة، استبدال الصفوف، تغيّر الإخفاء ---------- */
let tmS=0,tmR=0;const dirty=new Set();
const scan=()=>{[$('#v'),$('#mb')].forEach(r=>{if(!r)return;r.querySelectorAll('table').forEach(t=>{if(!t._tf)ensure(t);else if(t._dirty){t._dirty=0;t._m=null;apply(t)}})})};
const schedScan=()=>{clearTimeout(tmS);tmS=setTimeout(()=>{try{scan()}catch(e){console.error('tbl',e)}},50)};
const schedRecalc=()=>{clearTimeout(tmR);tmR=setTimeout(()=>{dirty.forEach(t=>recalc(t));dirty.clear()},30)};
const obsC=new MutationObserver(recs=>{
  if(BUSY)return;
  for(const r of recs){const tg=r.target;const tb=tg&&tg.closest?tg.closest('tbody'):null;if(tb){const t=tb.closest('table');if(t&&t._tf)t._dirty=1}}
  schedScan()});
const obsA=new MutationObserver(recs=>{
  if(BUSY)return;
  for(const r of recs){const t=r.target.closest&&r.target.closest('table');if(t&&t._tf)dirty.add(t)}
  if(dirty.size)schedRecalc()});
OBS.push(obsC,obsA);
[$('#v'),$('#mb')].forEach(r=>{if(!r)return;obsC.observe(r,{childList:true,subtree:true});obsA.observe(r,{attributes:true,attributeFilter:['hidden','data-dr','data-cf'],subtree:true})});

/* =====================================================================
   حفظ حالة الشاشة (الفرز/التصفية عبر TS، والمعايير والتمرير هنا)
   ===================================================================== */
const VS={};let lastKey='';
const curKey=()=>{try{return(window.UX&&UX.home)||!D.user?'':(mod+'/'+view)}catch(e){return ''}};
const boxes=v=>[...v.querySelectorAll('[style*="overflow-x"],.box')];
const snapExtras=v=>({det:[...v.querySelectorAll('details')].map(d=>d.open),sx:boxes(v).map(e=>e.scrollLeft),y:window.scrollY});
const restoreExtras=(v,x)=>{if(!x)return;const d=[...v.querySelectorAll('details')];if(d.length===x.det.length)d.forEach((e,i)=>{e.open=x.det[i]});
  const b=boxes(v);if(b.length===x.sx.length)b.forEach((e,i)=>{if(x.sx[i])e.scrollLeft=x.sx[i]})};
let usr=false;['wheel','touchstart','keydown','mousedown'].forEach(ev=>addEventListener(ev,()=>{usr=true},{passive:true,capture:true}));
const scrollBack=y=>{if(!(y>0))return;usr=false;[0,120,350,800].forEach(ms=>setTimeout(()=>{if(!usr&&Math.abs(window.scrollY-y)>2)window.scrollTo(0,y)},ms))};
{const o=window.render;window.render=function(){
  const key0=lastKey,v0=$('#v');let ex=null,ui=null;
  if(v0&&key0){try{ex=snapExtras(v0);ui=typeof uiSnap==='function'?uiSnap():null;if(ui)ui.fk=null}catch(e){}}
  const r=o.apply(this,arguments);
  const key=curKey();
  try{
    if(!D.user){TS={};Object.keys(VS).forEach(k=>delete VS[k])}
    if(key0&&ex)VS[key0]={ex,ui};
    if(key){
      const v=$('#v');
      if(key===key0)restoreExtras(v,ex);
      else{const S=VS[key];if(S){if(S.ui&&typeof uiRestore==='function')uiRestore(S.ui);restoreExtras(v,S.ex);scrollBack(S.ex.y)}}
    }
    scan();
  }catch(e){console.error('vs',e)}
  lastKey=key;return r}}

/* =====================================================================
   تسلسل النوافذ: الرجوع إلى الشاشة السابقة كما تُركت
   ===================================================================== */
const STK=[];let LC=0,DT='';
/* آخر نقرة داخل النافذة: رابط/زر في جسم الشاشة فقط يُعدّ «دخولًا» لشاشة أعمق؛ أي نقرة أخرى (رجوع/حفظ/إلغاء) تُصفّره فلا تُكدَّس شاشات الرجوع التي تعيد فتح الشاشة السابقة بنفسها */
dlg.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mb [data-a]');LC=(b&&!/^(dr|dfx|ftr)/.test(b.dataset.a||''))?Date.now():0},true);
dlg.addEventListener('close',()=>{STK.length=0;DT=''});
/* داخل نافذة مُكدَّسة يُعاد تسمية زر «إغلاق» إلى «رجوع» (بعض الشاشات تغيّر نصه بعد فتحها) لأنه يرجع للشاشة السابقة */
{const mc=document.getElementById('mc');if(mc)new MutationObserver(()=>{if(STK.length&&mc.textContent.trim()==='إغلاق')mc.textContent='رجوع'}).observe(mc,{childList:true,characterData:true,subtree:true})}
dlg.addEventListener('click',e=>{const mc=e.target.closest&&e.target.closest('#mc');if(mc&&STK.length){e.preventDefault();e.stopImmediatePropagation();A.ddpop(STK.length-1)}},true);
A.ddpop=i=>{i=+i;if(!(i>=0&&i<STK.length))return;
  const s=STK[i];STK.length=i;
  const mb=$('#mb'),dfx=$('#dfx'),mc=$('#mc'),ms=$('#ms');
  mb.textContent='';mb.appendChild(s.frag);
  if(dfx){dfx.textContent='';dfx.appendChild(s.f2)}
  $('#mt').innerHTML=s.t;ms.style.display=s.ms;if(s.msT)ms.textContent=s.msT;if(mc){mc.textContent=s.mcT;mc.onclick=s.mcOn}
  H=s.H;DT=s.title;
  mb.scrollTop=s.sy;dlg.scrollTop=s.dsy;
  closePop();setTimeout(()=>{scan();dirty.clear()},0)};
{const o=window.mdl;window.mdl=function(t,body,fn,ok,forced){
  try{
    const prev=DT,fresh=Date.now()-LC<30000,keep=window.MDL_KEEP;LC=0;window.MDL_KEEP=0; /* MDL_KEEP: نافذة عرض فُتحت من داخل نموذج، فيبقى النموذج بما كُتب فيه ويعود كما هو */
    if(dlg.open&&!fn&&!forced&&!window.MDL_TRAIL&&fresh&&(keep||$('#ms').style.display==='none')&&prev&&String(t)!==prev&&STK.length<8){
      const mb=$('#mb'),dfx=$('#dfx'),mc=$('#mc'),frag=document.createDocumentFragment(),f2=document.createDocumentFragment();
      const sy=mb.scrollTop,dsy=dlg.scrollTop;
      while(mb.firstChild)frag.appendChild(mb.firstChild);
      if(dfx)while(dfx.firstChild)f2.appendChild(dfx.firstChild);
      STK.push({t:$('#mt').innerHTML,title:prev,frag,f2,sy,dsy,ms:$('#ms').style.display,msT:$('#ms').textContent,mcT:mc?mc.textContent:'',mcOn:mc?mc.onclick:null,H:H});
      window.MDL_TRAIL=STK.map((s,k)=>({t:s.title,a:'ddpop',i:k}));
    }
  }catch(e){console.error('stk',e)}
  DT=String(t);closePop();
  return o.apply(this,arguments)}}

})();
