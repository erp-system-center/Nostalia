/* =====================================================================
   mod-mvx.js — «من أين جاء هذا الرقم»: نافذة واحدة لكل الأرقام في كل المديولات
   الضغط على أي رقم يعرض الحركات والمراجع التي كوّنته، ومجموعها هو الرقم نفسه (وليس كشف الحساب):
     التاريخ | المرجع | النوع | البيان | القيمة | المسدد | المتبقي | القيد
   - الأرصدة تفتح على الحركات المفتوحة فقط، أي ما بقي بعد مقابلة كل سداد بما سدّده، ومنها يمكن التحويل إلى «كل الحركات».
   - الضغط على المرجع يفتح المستند المكتوب نفسه، والضغط على رقم القيد يفتح القيد نفسه.
   - «كشف الحساب» زر داخل النافذة لمن يريده.
   الاستدعاء: ddl('why', WHY(k,id,{p,a,from,to,proj,b,po,f}), النص) — الخادم: numWhy في Refs.gs
   ===================================================================== */
(()=>{
'use strict';
const KS=['k','id','p','a','from','to','proj','b','po','f'];
window.WHY=(k,id,o={})=>{const r=[k,id].concat(KS.slice(2).map(x=>o[x]===undefined||o[x]===null?'':o[x]));while(r.length>2&&r[r.length-1]==='')r.pop();return r.join('|')};
let W=null; /* {q المطلوب، j الرد} */
const N=v=>`<bdi dir="ltr">${v}</bdi>`;
/* أنواع حركات المخزون التي ليست أنواع قيود */
const NT={TRF:'تحويل مخزني','TRF-OUT':'تحويل صادر','TRF-IN':'تحويل وارد',ISS:'صرف مخزني',GRN:'استلام مخزني',OPN:'رصيد افتتاحي',DNI:'استلام عيني','CNT-ADJ':'تسوية جرد','CNT-VAL':'استكمال تكلفة جرد','CNT-UNDO':'إلغاء تسوية جرد','NEG-SETTLE':'تسوية تكلفة بيع بالسالب'};
const ty=t=>{t=String(t||'');const b=t.replace(/^REV-/,'');return (NT[b]?(b!==t?'عكس: ':'')+NT[b]:window.JTN?JTN(t):t)||'—'};
const doc=no=>!no?'—':window.REFNO&&REFNO(no)?`<a class="dd" data-a="refx" data-i="${esc(no)}" title="فتح ${esc(no)}">${esc(no)}</a>`:esc(no);
const cols=()=>{const j=W.j,op=j.mode==='open',Q=j.q,fm=Q?q3:f,h=[['التاريخ',r=>esc(r.d)],['المرجع',r=>doc(r.no)],['النوع',r=>esc(ty(r.t))]];
  if(j.wh)h.push([j.wl||'الطرف',r=>esc(r.w||'—')]);
  if(j.rows.some(r=>r.m))h.push(['البيان',r=>`<span>${esc(r.m||'—')}</span>`]);
  if(op)h.push([Q?'الوارد':'القيمة',r=>N(fm(r.v)),'v'],[Q?'المنصرف منه':'المسدد منها',r=>Math.abs(r.v-r.l)>0.0005?N(fm(r2x(r.v-r.l))):'—','s'],['المتبقي',r=>`<b>${N(fm(r.l))}</b>`,'l']);
  else if(j.cost)h.push(['الكمية',r=>N(q3(r.q)),'q'],['القيمة',r=>N(f(r.v)),'v']);
  else if(j.flow||(!j.more&&!j.rows.some(r=>r.v<0)))h.push(['القيمة',r=>`<b>${N(fm(r.v))}</b>`,'v']);
  else h.push(['زيادة',r=>r.v>0?N(fm(r.v)):'—','i'],['نقص',r=>r.v<0?N(fm(-r.v)):'—','o']);
  if(j.jes&&j.rows.some(r=>r.je&&r.je!==r.no))h.push(['القيد',r=>doc(r.je)]);
  return h};
const r2x=v=>Math.round(v*1000)/1000;
const val=(c,r)=>({v:r.v,s:r2x(r.v-r.l),l:r.l,q:r.q,i:Math.max(0,r.v),o:Math.max(0,-r.v)})[c]||0;
const body=()=>{const j=W.j,H=cols(),Q=j.q,fm=Q?q3:f;
  if(!j.rows.length)return '<div class="mu nw-e">لا توجد حركات لهذا الرقم.</div>';
  const m=j.more,sum=c=>r2x(j.rows.reduce((s,r)=>s+val(c,r),0)+(!m?0:c==='l'||c==='v'&&(j.flow||j.cost)?m.v:c==='i'?m.i:c==='o'?m.o:0)),n=H.findIndex(h=>h[2]);
  const rows=j.rows.map(r=>H.map(h=>h[1](r)));
  if(m)rows.push(H.map((h,i)=>i===0?'أقدم':i===2?`${m.n} حركة`:h[2]==='l'||(h[2]==='v'&&(j.flow||j.cost))?N(fm(m.v)):h[2]==='i'?N(fm(m.i)):h[2]==='o'?N(fm(m.o)):''));
  const foot=H.map((h,i)=>i<n?'':h[2]&&!(m&&(h[2]==='s'||(h[2]==='v'&&j.mode==='open')||h[2]==='q'))?`<td><b>${N((h[2]==='q'?q3:fm)(sum(h[2])))}</b></td>`:'<td></td>').join('');
  return `<div class="nw-w">${tbl(H.map(h=>h[0]),rows).replace('<table','<table data-card data-nolg data-notf data-noseq id="nwt"').replace('</tbody>',`</tbody><tfoot><tr><td colspan="${n}"><b>الإجمالي</b></td>${foot}</tr></tfoot>`)}</div>`+(m?`<p class="mu">يظهر أحدث ${j.rows.length} حركة، والأقدم مجمّعة في سطر واحد حتى يطابق المجموع الرقم.</p>`:'')};
const hero=()=>{const j=W.j,c=j.cost,p=W.q.p,Q=j.q;
  const v=c&&p==='avg'?f(c.q?c.v/c.q:0):(Q?q3:f)(j.neg?-j.total:j.total);
  return `<div class="nw-h"><div><small>${esc([j.who,j.sub].filter(Boolean).join(' — '))}</small><strong>${N(v)}${Q?` <i>${esc(Q)}</i>`:''}</strong>${c&&p==='avg'?`<span>${N(f(c.v))} قيمة ÷ ${N(q3(c.q))} ${esc(c.u||'')}</span>`:j.side?`<span>${esc(j.side)}</span>`:''}</div>`
   +`<div class="nw-b">${j.sw?`<span class="nw-s" role="group" aria-label="عرض">${[['open','المكوِّنة للرقم الآن'],['all',`كل الحركات (${j.nAll})`]].map(x=>`<button type="button" data-a="whym" data-i="${x[0]}" aria-pressed="${j.mode===x[0]}" class="${j.mode===x[0]?'on':''}">${x[1]}</button>`).join('')}</span>`:''}`
   +(j.rows.length&&canA('g_gen','uiXls')?'<button type="button" class="b s o" data-a="whyx">Excel</button>':'')
   +(j.st&&typeof A[j.st[0]]==='function'?`<button type="button" class="b s o" data-a="${esc(j.st[0])}" data-i="${esc(j.st[1])}">كشف الحساب</button>`:'')+'</div></div>'
   +(j.sw&&j.mode==='open'?`<p class="mu nw-n">${Q?'الواردات التي ما زال منها رصيد، بعد خصم المنصرف من الأقدم فالأحدث.':'الحركات التي لم تُسدَّد بالكامل. كل سداد يقابل مرجعه أولًا، ثم الأقدم فالأحدث.'}</p>`:'')};
const paint=()=>{const e=document.getElementById('nwb');if(e)e.innerHTML=hero()+body()};
const get=q=>{const o={};KS.forEach(k=>{if(q[k])o[k]=q[k]});if(q.m)o.m=q.m;return api('numWhy',o)};
A.why=async i=>{const p=String(i||'').split('|'),q={};KS.forEach((k,n)=>{q[k]=p[n]||''});if(!q.k||!q.id)return;
  try{const j=await get(q);if(!j)return;css();W={q,j};window.MDL_KEEP=1;mdl(j.t+(j.who?': '+j.who:''),'<div class="full" id="nwb"></div>',null);paint()}catch(e){toast(e.message,1)}};
A.whym=async m=>{if(!W)return;const q=Object.assign({},W.q,{m});try{const j=await get(q);W={q,j};paint()}catch(e){toast(e.message,1)}};
A.whyx=()=>{if(!W)return;const H=cols(),j=W.j,pl=h=>{const e=document.createElement('i');e.innerHTML=h;return e.textContent};
  xlTables({tables:[{name:String(j.t).slice(0,31),cols:H.map(h=>h[0]),rows:j.rows.map(r=>H.map(h=>h[2]?val(h[2],r):pl(h[1](r))))}]},j.t+(j.who?' - '+j.who:''))};
/* الأسماء السابقة لنفس الإجراء */
A.mvc=i=>{const p=String(i||'').split('|');return A.why(WHY('c',p[0]))};
A.mvs=i=>{const p=String(i||'').split('|');return A.why(WHY('s',p[0]))};
A.mve=i=>{const p=String(i||'').split('|');return A.why(WHY('e',p[0],{a:p[1]||'SAL_PAY'}))};

/* فتح قيد برقمه: من القائمة المحمّلة، وإلا يُجلب من الخادم (القيود الأقدم من آخر 300 قيد) */
A.mvje=async no=>{no=String(no||'');if(!no)return;
  try{const loc=((D.acc&&D.acc.je)||[]).find(x=>String(x.no)===no);if(loc){if(A.vje2)A.vje2(loc.id);else A.vje(loc.id);return}
    const r=await api('jeGet',{no});if(!r||!r.je){toast('تعذّر العثور على القيد '+no,1);return}await A.vje(r.je)}catch(e){toast(e.message,1)}};
/* قيد من كشف الموظف لمن لا يرى القيود: عرض مقيَّد بسطور الموظف */
A.mvej=async i=>{const p=String(i||'').split('|'),emp=p[0],id=p[1];if(!emp||!id)return;
  try{const j=await api('empJE',{emp,id});if(!j)return;
    mdl('القيد '+j.no,kv('الرقم',j.no)+kv('النوع',ty(j.type))+kv('الحالة',j.st||'')+kv('التاريخ',j.date||'')+kv('أعدّه',j.byName||'')+`<div class="full"><label>البيان</label>${esc(j.memo||'')}</div><div class="full" style="overflow-x:auto">${tbl(['الحساب','مدين','دائن','البيان'],(j.lines||[]).map(l=>[esc(l.accName||'حساب غير معروف'),l.dr?f(l.dr):'',l.cr?f(l.cr):'',esc(l.memo||'')]))}</div>`,null)}catch(e){toast(e.message,1)}};

const css=()=>{if(document.getElementById('nw-css'))return;const s=document.createElement('style');s.id='nw-css';s.textContent=`
.nw-h{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px 24px;margin:0 0 14px}
.nw-h small,.nw-h span{display:block;color:var(--m);font-size:calc(13.5px*var(--fz,1))}.nw-h strong{display:block;font-size:calc(32px*var(--fz,1));font-weight:600;line-height:1.35;letter-spacing:-.01em}.nw-h strong i{font-style:normal;font-size:.5em;font-weight:500;color:var(--m)}
.nw-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.nw-h .nw-s{display:inline-flex;gap:2px;padding:3px;border-radius:var(--rb);background:var(--s)}
.nw-s button{border:0;background:none;color:var(--m);font:inherit;font-size:calc(13px*var(--fz,1));font-weight:500;padding:0 13px;min-height:34px;border-radius:calc(var(--rb) - 3px);cursor:pointer}.nw-s button.on{background:var(--btn);color:var(--btt)}.nw-s button:focus-visible{outline:2.5px solid var(--p);outline-offset:1px}
.nw-n{margin:-4px 0 10px}.nw-w{overflow-x:auto}#nwt td{font-variant-numeric:tabular-nums}#nwt tfoot td{border-top:1.5px solid var(--l);padding-top:12px}.nw-e{padding:26px 0;text-align:center}
@media(max-width:620px){.nw-h strong{font-size:calc(26px*var(--fz,1))}.nw-b{width:100%}.nw-s{flex:1}.nw-s button{flex:1;padding:0 8px}}`;document.head.appendChild(s)};
css();
})();
