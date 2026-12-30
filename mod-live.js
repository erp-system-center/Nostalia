/* =====================================================================
   mod-live.js — التحديث اللحظي أثناء التسجيل
   عند وصول تغيير من جهاز آخر والمستخدم داخل نموذج (فاتورة، بطاقة تكلفة، قيد، طلب، ...):
   - النموذج المفتوح لا يُعاد بناؤه أبدًا: لا بند يُحذف ولا خانة تتغير ولا المؤشر ينتقل.
   - ما يتغير هو محتوى القوائم فقط: التكويد الجديد (صنف، مورد، عميل، حساب، فرع، مخزن...) يظهر في قوائم النموذج وكل بنوده فورًا،
     حتى لو كانت قائمة البحث مفتوحة والمستخدم يكتب فيها، ويُحدَّث الاسم المعدَّل، ويُرفع الموقوف (إلا ما اختاره المستخدم بالفعل).
   كيف تُعرف القوائم الجديدة:
   ١) قوائم أعلى النموذج: يُسأل الإجراء الذي فتحه عن محتواه الحالي دون عرضه (probe)، ويُطبَّق الفرق فقط.
   ٢) قوائم البنود: من نفس دالة السطر المستخدمة في زر «+ بند»، مسجّلة في LVR بمعرّف الجدول: LVR.sil=tr=>siRow({k:...}).
   ٣) قائمة يتغير محتواها حسب خانة أخرى: مسجّلة في LVH باسم الخانة: LVH.party=el=>options.
   ٤) ما لا تغطيه القواعد السابقة: يضبط النموذج بعد فتحه window.LVF=()=>{...} فتُستدعى مع كل تحديث.
   ===================================================================== */
(()=>{
'use strict';
const LVR=window.LVR=window.LVR||{},LVH=window.LVH=window.LVH||{};
const STOP=new Error('__live_probe__');let PR=null,BASE=null;
const tpl=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};

/* ---------- قراءة محتوى النموذج الحالي من إجرائه دون عرضه ---------- */
{const o=window.mdl;window.mdl=function(t,body,fn){
  if(PR){const p=PR,act=window.actNow&&actNow();
    if(String(t)===p.title){p.end(String(body));throw STOP}
    if(!act){p.end(null);throw STOP}}            /* نافذة أخرى لم يطلبها المستخدم: لا تحل محل ما يكتبه */
  BASE={t:String(t),b:String(body),f:!!fn};window.LVF=null;
  return o.apply(this,arguments)}}
addEventListener('error',e=>{if(e.error===STOP)e.preventDefault()});
addEventListener('unhandledrejection',e=>{if(e.reason===STOP)e.preventDefault()});
{const o=window.toast;window.toast=function(m){if(m===STOP.message)return;return o.apply(this,arguments)}}
const probe=op=>new Promise(res=>{
  let done=0;const me=PR={title:op.title,end:b=>{if(done)return;done=1;if(PR===me)PR=null;res(b)}};
  const cf=window.confirm,ts=window.toast;let r;
  window.confirm=()=>false;window.toast=()=>{};dlg.close=()=>{};
  try{r=A[op.a](op.i)}catch(e){if(e!==STOP)console.warn('live',e)}
  finally{window.confirm=cf;window.toast=ts;delete dlg.close}
  if(done)return;
  const late=()=>setTimeout(()=>me.end(null),500);
  if(r&&r.then)r.then(late,late);else late();
  setTimeout(()=>me.end(null),15000)});

/* ---------- تحديث قائمة دون المساس باختيار المستخدم ---------- */
const NEW=[];
const lab=o=>o.textContent.trim(),dat=o=>JSON.stringify(o.dataset);
const note=o=>{if(o.value&&!NEW.includes(lab(o)))NEW.push(lab(o))};
const put=(o,x)=>{o.textContent=x.textContent;Object.keys(o.dataset).forEach(k=>delete o.dataset[k]);Object.assign(o.dataset,x.dataset)};
const mk=x=>{const c=document.createElement('option');c.value=x.value;put(c,x);return c};
/* القائمة كما تُبنى الآن (F): يُضاف الجديد في مكانه ويُعدَّل الاسم ويُرفع الموقوف، دون إعادة بناء القائمة (سريع مع آلاف الأصناف وعشرات البنود) */
const info=F=>F._lv||(F._lv=(()=>{const N=[...F.options],at=new Set();N.forEach(o=>{for(const a of o.attributes)if(a.name.startsWith('data-'))at.add(a.name)});return{N,v:N.map(o=>o.value),t:N.map(o=>o.textContent),at:[...at],a:N.map(o=>[...at].map(k=>o.getAttribute(k))),ix:new Map(N.map((o,i)=>[o.value,i]))}})());
const full=(s,F)=>{if(!s)return 0;const I=info(F),L=s.options,n0=L.length,si=s.selectedIndex,same=(o,k)=>{if(o.textContent!==I.t[k])return false;for(let i=0;i<I.at.length;i++)if(o.getAttribute(I.at[i])!==I.a[k][i])return false;return true};
  let k=0,eq=true;for(let i=0;i<n0&&eq;i++){const o=L[i];if(o.value===I.v[k]){if(!same(o,k))eq=false;k++}else if(i!==si||I.ix.has(o.value))eq=false}
  if(eq&&k===I.N.length)return 0;
  const cur=si>=0?L[si]:null,M=new Map();let n=0;[...L].forEach(o=>{const x=I.ix.get(o.value);if(x===undefined){if(o!==cur){o.remove();n++}return}M.set(o.value,o);if(!same(o,x)){put(o,I.N[x]);n++}});
  let p=null;I.N.forEach((x,i)=>{const e=M.get(I.v[i]);if(e){p=e;return}const c=mk(x),g=x.parentNode.nodeName==='OPTGROUP'?x.parentNode.label:'',pg=p&&p.parentNode.nodeName==='OPTGROUP'?p.parentNode.label:'';
    if(g&&g!==pg){let G=[...s.querySelectorAll('optgroup')].find(z=>z.label===g);if(!G){G=document.createElement('optgroup');G.label=g;s.appendChild(G)}G.prepend(c)}else if(!g&&pg){const f=s.querySelector('optgroup');f?f.before(c):s.appendChild(c)}else if(p)p.after(c);else s.prepend(c);
    M.set(I.v[i],c);p=c;note(x);n++});
  if(cur&&s.options[s.selectedIndex]!==cur&&cur.isConnected)cur.selected=true;
  return n?1:0};
/* الفرق بين محتوى النموذج وقت آخر تحديث (B) ومحتواه الآن (N): يُطبَّق على القائمة الظاهرة */
const diff=(s,B,N)=>{const val=o=>o.value,bm=new Map([...B.options].map(o=>[o.value,o])),nm=new Map([...N.options].map(o=>[o.value,o]));
  const add=[...N.options].filter(o=>!bm.has(o.value)),del=[...B.options].filter(o=>!nm.has(o.value)),chg=[...N.options].filter(o=>{const b=bm.get(o.value);return b&&(lab(b)!==lab(o)||dat(b)!==dat(o))});
  if(!add.length&&!del.length&&!chg.length)return 0;
  const L=[...s.options].filter(o=>o.value&&!o.selected);                 /* قائمة استبدلها المستخدم باختيار آخر (مثل عميل ← مورد): لا يخصها هذا الفرق */
  if(L.length?L.filter(o=>bm.has(o.value)).length<L.length*.6:[...B.options].filter(val).length>1&&s.options.length<2)return 0;
  let n=0;const lm=()=>new Map([...s.options].map(o=>[o.value,o]));let M=lm();
  chg.forEach(o=>{const e=M.get(o.value);if(e&&lab(e)!==lab(o)||e&&dat(e)!==dat(o)){put(e,o);n++}});
  del.forEach(o=>{const e=M.get(o.value);if(e&&!e.selected){e.remove();n++}});
  M=lm();const all=[...N.options];
  add.forEach(o=>{if(M.has(o.value))return;const c=mk(o);let k=all.indexOf(o)-1,p=null;while(k>=0&&!(p=M.get(all[k].value)))k--;
    if(p)p.after(c);else s.prepend(c);M.set(o.value,c);note(o);n++});
  return n};
window.LVO=(s,html)=>{if(!s)return 0;const t=tpl('<select>'+html+'</select>').firstChild;return full(s,t)};

/* ---------- تطبيق التحديث على النموذج المفتوح ---------- */
const box=()=>['mb','dfx'].map(i=>document.getElementById(i)).filter(Boolean);
const inRow=e=>{const t=e.closest('table[id]');return !!(t&&LVR[t.id]&&e.closest('tbody'))};
const cls=e=>(String(e.className).split(/\s+/).filter(c=>c&&!/^(dtn|bad)$/.test(c))[0]||'')+(e.dataset.k&&e.tagName==='SELECT'&&e.classList.contains('jx')?'~'+e.dataset.k:'');
const keyOf=e=>{if(e.name)return 'n:'+e.name;if(e.id)return '#'+e.id;if(e.closest('tbody,.rtx'))return '';const d=Object.keys(e.dataset).filter(k=>!/^(ss|lk|lg)$/.test(k))[0];return d?'d:'+d+(e.dataset[d]||''):cls(e)?'c:'+cls(e):''};
const named=roots=>{const c={},m=new Map();roots.forEach(r=>r.querySelectorAll('select').forEach(e=>{if(inRow(e))return;const k=keyOf(e);if(!k)return;c[k]=(c[k]||0)+1;m.set(k+'~'+c[k],e)}));return m};
const rows=()=>{let n=0;Object.keys(LVR).forEach(id=>{const t=document.getElementById(id);if(!t||!t.tBodies||!t.tBodies[0]||!dlg.contains(t))return;
  const memo={};[...t.tBodies[0].rows].forEach(tr=>{const L=[...tr.querySelectorAll('select')];if(!L.length)return;let F;
    try{const h=LVR[id](tr);if(!h)return;F=memo[h]||(memo[h]=tpl('<table><tbody>'+h+'</tbody></table>'))}catch(e){console.warn('live',id,e);return}
    const c={},m={};F.querySelectorAll('select').forEach(e=>{const k=cls(e);c[k]=(c[k]||0)+1;m[k+c[k]]=e});const d={};
    L.forEach(e=>{const k=cls(e);d[k]=(d[k]||0)+1;const f0=m[k+d[k]];if(f0)n+=full(e,f0)})})});return n};
const heads=(B,N,skip)=>{let n=0;const b=named([B]),w=named([N]);named(box()).forEach((e,k)=>{if(skip.has(e))return;const x=b.get(k),y=w.get(k);if(x&&y)n+=diff(e,x,y)});
  N.querySelectorAll('datalist[id]').forEach(d=>{const e=document.getElementById(d.id);if(e&&e.innerHTML!==d.innerHTML)e.innerHTML=d.innerHTML});
  /* قوائم اختيار متعدد بمربعات (الموردون في طلب عروض الأسعار، حسابات بند المصروف): يُضاف الجديد في مكانه */
  const ck=r=>[...r.querySelectorAll('label>input[type=checkbox][value]')].filter(i=>i.value&&i.value!=='on'),old=new Set(ck(B).map(i=>i.value)),L=ck(N);
  L.forEach((i,k)=>{if(old.has(i.value)||box().some(r=>ck(r).some(z=>z.value===i.value)))return;let p=null,j=k-1;
    for(;j>=0&&!p;j--){if(L[j].closest('label').parentNode!==i.closest('label').parentNode)break;p=ck(document.getElementById('mb')).find(z=>z.value===L[j].value)}
    if(!p){for(j=k+1;j<L.length&&!p;j++){if(L[j].closest('label').parentNode!==i.closest('label').parentNode)break;p=ck(document.getElementById('mb')).find(z=>z.value===L[j].value);if(p){const c=i.closest('label').cloneNode(true);p.closest('label').before(c);NEW.push(c.textContent.trim());n++;return}}return}
    const c=i.closest('label').cloneNode(true);p.closest('label').after(c);NEW.push(c.textContent.trim());n++});
  return n};
const casc=done=>{let n=0;box().forEach(r=>r.querySelectorAll('select[name]').forEach(e=>{const g=LVH[e.name];if(!g)return;try{const h=g(e);if(typeof h==='string'){done.add(e);n+=window.LVO(e,h)}}catch(x){console.warn('live',e.name,x)}}));return n};
let run0=0;
/* تُستدعى بعد وصول البيانات الجديدة (index.html: syncOpen) */
window.dlgLive=async ch=>{
  if(!dlg.open||!BASE)return false;const my=++run0,b0=BASE;NEW.length=0;let n=0;
  const alive=()=>dlg.open&&BASE===b0&&my===run0;
  if(typeof window.LVF==='function'){try{await window.LVF()}catch(e){console.warn('live',e)}}
  if(!alive())return false;
  if(b0.f){const done=new Set();n+=rows();n+=casc(done);
    const op=window.dlgOp&&dlgOp();
    if(op&&typeof A[op.a]==='function'&&(ch||A[op.a].constructor.name!=='AsyncFunction')){
      for(let k=0;k<40&&(PR||(window.actNow&&actNow()));k++)await new Promise(r=>setTimeout(r,250));   /* إجراء للمستخدم جارٍ الآن: ننتظر */
      if(!alive())return false;
      const nb=await probe(op);if(!alive())return false;
      if(nb!==null){if(nb!==b0.b)n+=heads(tpl(b0.b),tpl(nb),done);b0.b=nb}}
    if(typeof lockProj==='function'&&((D.user.scope||{}).projs||[]).length){box().forEach(r=>r.querySelectorAll('select[name=proj],select.jp').forEach(e=>{delete e.dataset.lk}));lockProj()}
    try{window.dlgCalcs&&dlgCalcs()}catch(e){}}
  const L=NEW.slice();NEW.length=0;
  if(L.length)toast('أُضيف للقوائم الآن: '+L.slice(0,2).join('، ')+(L.length>2?' و'+(L.length-2)+' غيرها':''));
  return n>0};

/* ---------- الشاشات (خارج النوافذ) ----------
   إعادة رسم الشاشة المعروضة نفسها بسبب تحديث وصل من جهاز آخر تُبقي نص البحث والفلاتر وما كُتب في خاناتها */
{const o=window.render;window.render=function(){
  if(!window.LVBG)return o.apply(this,arguments);
  const k=mod+'/'+view,q=$('#v input[placeholder="بحث..."]'),qv=q?q.value:'',ui=uiSnap(),sy=scrollY,r=o.apply(this,arguments);
  if(mod+'/'+view===k){const q2=$('#v input[placeholder="بحث..."]');if(q2&&qv&&!q2.value){q2.value=qv;flt(q2)}try{uiRestore(ui)}catch(e){}scrollTo(0,sy)}
  return r}}
/* فلتر قائمة الدخل: قيمه تتبع البُعد المختار، فتُبنى قائمته قبل إرجاع القيمة */
{const o=window.uiRestore;window.uiRestore=function(S){o.apply(this,arguments);const d=$('#ifd'),v=$('#ifv'),z=S&&S.out.find(x=>x.k==='#ifv~1');if(d&&v&&d.value&&z&&v.value!==z.v&&A.ieF){A.ieF();v.value=z.v;v.__d=1}}}
})();
