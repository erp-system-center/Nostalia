/* =====================================================================
   mod-refs.js — المراجع: أي رقم مستند يظهر في أي شاشة يُضغط فيفتح المستند نفسه
   - الأرقام (SINV-2026-001، GRN-...، JE-...) تتحول لروابط تلقائيًا في كل الجداول والنوافذ، حتى لو كانت داخل البيان أو الملاحظات.
   - الضغط يفتح المستند المكتوب نفسه: رقم القيد يفتح القيد، ورقم إذن الصرف يفتح الإذن، ومن شريط المسار أعلاه يُفتح أصله وما ترتب عليه.
   - أعلى كل مستند مفتوح شريط «مسار المستند»: ما قبله وما بعده، والضغط فيه يفتح المستند المكتوب نفسه.
   - المستند المحمّل على الجهاز يُفتح في شاشته فورًا، وغيره (أقدم، أو بلا شاشة عرض) يُقرأ من الخادم حسب الصلاحيات (Refs.gs).
   ===================================================================== */
(()=>{
'use strict';
const PRE='SINV|PINV|PO|PR|RFQ|PRD|ORD|DEP|RCT|PAY|JE|TRN|CHQ|ADV|ADR|ADT|ADS|LV|RQ|REQ|ISS|GRN|TRF|OPN|DNI|CNT|MIS|MRT|MFR',RX=new RegExp('(?:^|[^A-Za-z0-9_-])((?:'+PRE+')-\\d{4}-\\d{3,})(?![\\d-])','g');
const isNo=s=>new RegExp('^(?:'+PRE+')-\\d{4}-\\d{3,}$').test(String(s||''));
window.REFNO=isNo;
const AC=()=>D.acc||{},SL=()=>D.sal||{},IV=()=>D.inv||{},MF=()=>D.mfg||{},same=(L,k,v)=>(L||[]).find(x=>String(x[k])===String(v));
if(typeof RO_OK!=='undefined')RO_OK.push('ref','refx','refm');

/* ---------- الفتح ---------- */
/* شاشة العرض الأصلية لكل نوع، لو المستند محمّل على الجهاز */
const NAT={SINV:[()=>SL().sinv,'vsi'],PINV:[()=>AC().pinv,'vpi'],PO:[()=>D.po,'vpo'],PR:[()=>D.pr,'vpr'],RFQ:[()=>D.rfq,'rfv'],PRD:[()=>MF().orders,'vmo'],ORD:[()=>SL().ords,'vor'],DOC:[()=>IV().docs,'vd']};
const JEOK=()=>typeof A.vje==='function'&&AC().linked&&AC().role&&AC().role!=='none';
const native=(k,id)=>{if(k==='JE')return JEOK()?()=>A.vje(id):null;const n=NAT[k];return n&&typeof A[n[1]]==='function'&&same(n[0](),'id',id)?()=>A[n[1]](id):null};
/* من البيانات المحمّلة: يرجع دالة فتح الأصل، أو لا شيء فيُسأل الخادم */
const KPRE={SINV:'SINV',PINV:'PINV',PO:'PO',PR:'PR',RFQ:'RFQ',PRD:'PRD',ORD:'ORD'};
const local=(no,x,d=0)=>{const p=no.split('-')[0];if(d>4)return null;
  if(p==='JE'){if(!JEOK())return null;const j=same(AC().je,'no',no);if(!j)return null;if(x||!j.src)return ()=>A.vje(j.id);return isNo(j.srcNo)?local(j.srcNo,0,d+1):null}
  if(KPRE[p]){const r=same(NAT[KPRE[p]][0](),'no',no);return r?native(KPRE[p],r.id):null}
  const m=same(MF().docs,'no',no);if(m&&!x)return native('PRD',m.refId);
  const v=(IV().docs||[]).filter(z=>z.no===no);if(v.length!==1)return null;
  if(!x&&/^(ISS|GRN)$/.test(v[0].type)&&/^(SINV|PINV|AD[RST])-/.test(v[0].refNo||''))return local(v[0].refNo,1,d+1);
  return native('DOC',v[0].id)};
const F={m:v=>`<bdi dir="ltr">${f(v)}</bdi>`,q:v=>`<bdi dir="ltr">${q3(v)}</bdi>`},cell=(v,t)=>v===''||v===null||v===undefined?'—':t&&F[t]?F[t](v):esc(v);
const TABK={PAY:'acc|c_ap',RCT:'sal|s_inv',DEP:'sal|s_ord',TRN:'acc|c_trn',CHQ:'acc|c_chq',ADV:'acc|c_adv',LV:'hr|h_lv',RUN:'hr|h_pay',AST:'acc|c_fa',ACCR:'acc|c_accrual_report'};
const show=j=>{const n=j.n,v=j.v,go=TABK[n.k],can=go&&tabOn(go.split('|')[1]);
  mdl(n.t+' '+n.no,`<div class="full">${st(n.st||'—')}${can?` <button type="button" class="b s o" data-a="dhgo" data-i="${go}">فتح الشاشة</button>`:''}</div>`+v.f.map(r=>`<div><label>${esc(r[0])}</label><div>${cell(r[1],r[2])}</div></div>`).join('')
   +(v.rows.length?`<div class="full" style="overflow-x:auto">${tbl(v.cols.map(c=>esc(c[0])),v.rows.map(r=>r.map((c,i)=>cell(c,(v.cols[i]||[])[1]))))}</div>`:'')+(v.more?`<p class="full mu">بنود أخرى غير معروضة: ${v.more}</p>`:''),null)};
const TR={};let OWN=''; /* رقم المستند المفتوح: لا يصبح رابطًا لنفسه داخل نافذته */
const openNo=async(no,x)=>{no=String(no||'').trim();if(!isNo(no)){toast('رقم المستند غير صحيح',1);return false}
  const fn=local(no,x);if(fn){await fn();return true}
  const j=await api('refOpen',{no,x:x?1:undefined});TR[j.n.no]={v:D.v,t:j.trail,b:j.blk&&!x?j.blk:''};
  const nf=native(j.n.k,j.n.id);if(nf)await nf();else show(j);return true};
/* من سبق فتحها كقائمة تعديل لا تُستبدل: الروابط لا تُضاف داخل نماذج الإدخال أصلًا */
let busy=0;const run1=async no=>{if(busy&&Date.now()-busy<8000)return;busy=Date.now();try{await openSelf(no)}catch(e){toast(e.message,1)}finally{busy=0}};
/* الرقم المكتوب يفتح مستنده هو، ومساره في أعلى النافذة (ما قبله وما بعده). ولو كان خارج صلاحياته يُفتح أقرب مستند مرتبط يراه */
const openSelf=async no=>{try{return await openNo(no,1)}catch(e){if(!/خارج صلاحيات/.test(e.message))throw e;try{return await openNo(no,0)}catch(z){throw e}}};
A.ref=no=>no?run1(no):refNow();      /* المستند المكتوب نفسه — وبلا رقم: زر «تحديث» أعلى الشاشة */
A.refx=A.ref;
A.refm=i=>{const g=document.querySelector(`#mb .rft [data-g="${i}"]`);if(g)g.classList.add('all')};
window.REFOPEN=openSelf;

/* ---------- شريط مسار المستند ---------- */
const bar=(L,no,b)=>{const G=[];L.forEach(x=>{const t=x.t+(x.no===no?'*':''),g=G.find(z=>z.t===x.t);if(g)g.l.push(x);else G.push({t:x.t,l:[x]})});
  return (b?`<p class="mu rft-b">أصل هذه الحركة «${esc(b)}» وهو خارج صلاحيات دورك، فهذا أقرب مستند متاح لك.</p>`:'')+(L.length>1?`<div class="rft-r" role="navigation" aria-label="مسار المستند">${G.map((g,i)=>`<div class="rft-g${g.l.some(x=>x.no===no)?' on':''}" data-g="${i}"><small>${esc(g.t)}${g.l.length>1?' ('+g.l.length+')':''}</small>${g.l.map((x,n)=>x.no===no?`<b class="rft-c" aria-current="true">${esc(x.no)}</b>`:`<a class="dd${/ملغي|ملغى|معكوس|مرفوض/.test(x.st)?' off':''}${n>2?' x':''}" data-a="refx" data-i="${esc(x.no)}" title="${esc([x.st,x.d&&x.d.split('-').reverse().join('/')].filter(Boolean).join(' — '))}">${esc(x.no)}</a>`).join('')}${g.l.length>3?`<button type="button" class="rft-m" data-a="refm" data-i="${i}">و${g.l.length-3} أخرى</button>`:''}</div>`).join('')}</div>`:'')};
const fill=async(e,no)=>{let t=TR[no];if(!t||t.v!==D.v){const v=D.v;try{const j=await api('refTrail',{no});t=TR[no]={v,t:j.trail,b:''}}catch(x){return}}
  const L=t.t.filter(x=>x.no),h=bar(L,no,t.b);t.b='';if(h){e.innerHTML=h;e.hidden=false}};
{const o=window.mdl;window.mdl=function(t,body,fn){const r=o.apply(this,arguments),m=[...String(t||'').matchAll(RX)];OWN=m.length===1?m[0][1]:'';
  try{if(!fn){walk($('#mb'));if(OWN){css();const e=document.createElement('div');e.className='full rft';e.hidden=true;$('#mb').prepend(e);fill(e,OWN)}}}catch(x){try{console.error('refs',x)}catch(_){}}
  return r}}

/* ---------- تحويل الأرقام لروابط ---------- */
const NO='a,button,[data-a],input,textarea,select,option,script,style,svg,label,th,[contenteditable],.nolnk,.rft,#ps,#mt';
const form=()=>typeof H==='function';
const link=n=>{const s=n.nodeValue;if(!s||s.length<9||s.indexOf('-')<0)return;RX.lastIndex=0;const M=[...s.matchAll(RX)];if(!M.length)return;const p=n.parentElement;if(!p||p.closest(NO))return;
  if(form()&&p.closest('#mb'))return;
  const F=document.createDocumentFragment();let i=0;M.forEach(m=>{const a=m.index+m[0].length-m[1].length;if(a>i)F.append(s.slice(i,a));const own=m[1]===OWN&&p.closest('#mb'),e=document.createElement(own?'span':'a');e.textContent=m[1];if(own)e.className='nolnk';else{e.className='dd';e.dataset.a='ref';e.dataset.i=m[1];e.title='فتح '+m[1]}F.append(e);i=a+m[1].length});if(i<s.length)F.append(s.slice(i));p.replaceChild(F,n)};
const walk=r=>{if(r.nodeType===3){link(r);return}if(r.nodeType!==1||r.closest('.rft'))return;const w=document.createTreeWalker(r,4),L=[];let n;while((n=w.nextNode()))if(n.nodeValue.length>8&&n.nodeValue.indexOf('-')>0)L.push(n);L.forEach(link)};
let Q=[],on=0;const flush=()=>{on=0;const q=Q;Q=[];q.forEach(n=>{if(n.isConnected)walk(n)})};
const ob=new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1||n.nodeType===3)Q.push(n)}));if(Q.length&&!on){on=1;queueMicrotask(flush)}});
['v','mb'].forEach(id=>{const e=document.getElementById(id);if(e){ob.observe(e,{childList:true,subtree:true});walk(e)}});

/* ---------- الروابط الموجودة سابقًا على رقم القيد أو المستند: نفس القاعدة ---------- */
{const o=A.hxo;A.hxo=i=>{const no=String(i).split('|')[3];return isNo(no)?A.ref(no):o?o(i):0}}
/* كشف الموظف: من لا يرى الأصل يبقى له عرض القيد المقيّد بسطور الموظف */
['mvej','estje'].forEach(k=>{const o=A[k];if(!o)return;A[k]=async(i,no)=>{if(isNo(no)){try{if(await openNo(no,1))return}catch(e){}}return o(i)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=mvej],[data-a=estje]');if(!b)return;const no=b.textContent.trim();if(isNo(no)){e.stopPropagation();e.preventDefault();A[b.dataset.a](b.dataset.i,no)}},true);

const css=()=>{if(document.getElementById('rft-css'))return;const s=document.createElement('style');s.id='rft-css';s.textContent=`
.rft{margin:0 0 6px}.rft-b{margin:0 0 8px}.rft-r{display:flex;gap:22px;overflow-x:auto;padding:10px 14px;border-radius:10px;background:var(--s);scrollbar-width:thin}
.rft-g{position:relative;display:flex;flex-direction:column;gap:2px;flex:0 0 auto;align-items:flex-start}.rft-g+.rft-g::before{content:'';position:absolute;inset-inline-start:-15px;top:9px;width:7px;height:7px;border:solid var(--m);border-width:0 0 1.6px 1.6px;transform:rotate(45deg)}
.rft-g small{color:var(--m);font-size:calc(12px*var(--fz,1));white-space:nowrap}.rft-g a,.rft-c{font-size:calc(13px*var(--fz,1));white-space:nowrap;direction:ltr}.rft-c{font-weight:700}.rft-g a.off{opacity:.65;text-decoration:line-through}.rft-g a.x{display:none}.rft-g.all a.x{display:inline}.rft-g.all .rft-m{display:none}
.rft-m{border:0;background:none;color:var(--m);font:inherit;font-size:calc(12px*var(--fz,1));padding:0;cursor:pointer;text-decoration:underline}
@media(max-width:640px){.rft-r{flex-wrap:wrap;row-gap:12px}}
@media print{.rft{display:none}}`;document.head.appendChild(s)};
css();
})();
