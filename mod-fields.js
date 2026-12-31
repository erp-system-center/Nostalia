/* =====================================================================
   mod-fields.js — معايير التكويد الإضافية في كل نماذج التكويد
   التعريف يأتي من الخادم (Fields.gs ← D.xf) فأي معيار يُضاف هناك يظهر هنا وفي ملفات Excel بلا تعديل في الشاشات.
   XFH(الدليل، السجل، {only|skip:[أقسام]}) ← أقسام الحقول داخل نافذة التكويد
   ===================================================================== */
(()=>{
const defs=n=>((D.xf||{})[n]||[]);
const sensHid=k=>!!k&&D.user&&D.user.role!=='admin'&&((D.user.ui||{}).sens||[]).includes(k);
const refs={
 sups:()=>((D.xr||{}).sups||[]),
 projs:()=>(D.projects||[]).filter(p=>p.active!==false).map(p=>[p.id,p.code+' · '+p.name]),
 ccs:()=>(D.cc||[]).filter(c=>c.active!==false).map(c=>[c.id,c.code+' · '+c.name]),
 emps:()=>((D.hr||{}).emps||D.emps||[]).filter(e=>!e.st||e.st==='نشط').map(e=>[e.id,(e.code?e.code+' · ':'')+e.name])
};
const box=(f,x)=>{const v=x[f.k],n=esc(f.k),h=f.h?`<small class="xfh">${esc(f.h)}</small>`:'';let i;
  if(f.t==='yn')i=`<select name="${n}"><option value="false">لا</option><option value="true"${v===true||v==='true'?' selected':''}>نعم</option></select>`;
  else if(f.t==='enum'||f.t==='ref'){let o=f.t==='enum'?f.o.map(z=>[z,z]):refs[f.r]();if(v&&!o.some(z=>z[0]===v))o=o.concat([[v,f.t==='enum'?v:'السجل المحدد (موقوف أو غير متاح)']]);
    i=`<select name="${n}"><option value="">— غير محدد —</option>${o.map(z=>`<option value="${esc(z[0])}"${z[0]===v?' selected':''}>${esc(z[1])}</option>`).join('')}</select>`}
  else if(f.t==='long')i=`<textarea name="${n}" rows="2" maxlength="500">${esc(v??'')}</textarea>`;
  else i=`<input name="${n}" value="${esc(v??'')}" ${f.t==='num'||f.t==='int'?`type="number" min="0"${f.mx?` max="${f.mx}"`:''} step="${f.t==='int'?1:'any'}"`:f.t==='date'?'type="date"':f.t==='phone'?'type="tel" maxlength="25"':f.t==='email'?'type="email"':`type="text" maxlength="${f.m||120}"`}>`;
  return `<div class="${f.t==='long'?'full':''}${f.stk?' it-stk':''}"${f.stk&&x.__nostk?' hidden':''}><label>${esc(f.l)}</label>${i}${h}</div>`};
window.XFH=(n,x,o)=>{x=x||{};o=o||{};
  return defs(n).filter(([s])=>(!o.only||o.only.includes(s))&&!(o.skip||[]).includes(s)).map(([s,F])=>{const L=F.filter(f=>!sensHid(f.sens)&&!(f.pay&&!(D.user.role==='admin'||(D.hr||{}).role==='manager')));if(!L.length)return'';
    const all=L.every(f=>f.stk);
    return `<div class="full xfs${all?' it-stk':''}"${all&&x.__nostk?' hidden':''}><h4>${esc(s)}</h4><div class="xfg">${L.map(f=>box(f,x)).join('')}</div></div>`}).join('')};
/* الطرف العام (عميل عام، مورد عام): علامة بجانب اسمه في الدليل لأنه لا يدخل في ترتيب المؤشرات ونسبها */
window.GENT=x=>x&&x.gen?' <small class="mu" title="لا يدخل في ترتيب ونسب مؤشرات العملاء والموردين. يمكن تغييره من بطاقته">خارج المؤشرات</small>':'';
/* توضيح حي لمعامل الوحدة أثناء الكتابة */
document.addEventListener('input',e=>{const n=e.target&&e.target.name;if(!['pu','pf','su','sf','unit'].includes(n))return;const g=k=>document.querySelector('#m [name='+k+']');if(!g('pf'))return;
  [['pu','pf'],['su','sf']].forEach(([a,b])=>{const A0=g(a),B0=g(b),h=B0&&B0.parentElement.querySelector('.xfh');if(!A0||!h)return;const u=(g('unit')||{}).value||'وحدة القياس';if(!h.dataset.t)h.dataset.t=h.textContent;h.textContent=A0.value.trim()?`كل 1 ${A0.value.trim()} = ${B0.value||'؟'} ${u}`:h.dataset.t})});
/* بحث الباركود في قوائم اختيار الصنف (لا يظهر في النص، ويطابقه البحث) */
window.bcA=i=>i&&i.barcode?` data-bc="${esc(i.barcode)}"`:'';
/* وحدات بديلة للصنف: [[الاسم، المعامل]] بلا وحدة القياس */
window.altUnits=(i,first)=>{if(!i)return[];const L=[];(first==='p'?[['pu','pf'],['su','sf']]:[['su','sf'],['pu','pf']]).forEach(([u,k])=>{if(i[u]&&+i[k]>0&&!L.some(z=>z[0]===i[u]))L.push([i[u],+i[k]])});return L};
/* خانة وحدة البند في الفاتورة (تظهر فقط لصنف له وحدة شراء/بيع مختلفة) */
window.auCell=(i,cur,first)=>{const L=altUnits(i,first);if(cur&&!L.some(z=>z[0]===cur.au)&&cur.au)L.push([cur.au,+cur.af]);if(!L.length)return'';
  return `<select class="dau" aria-label="وحدة البند"><option value="" data-f="1">${esc(i.unit)}</option>${L.map(z=>`<option value="${esc(z[0])}" data-f="${z[1]}"${cur&&cur.au===z[0]?' selected':''}>${esc(z[0])} ×${q3(z[1])}</option>`).join('')}</select>`};
window.auOf=r=>{const s=r.querySelector('.dau'),o=s&&s.selectedOptions[0];return s&&s.value?{au:s.value,af:+o.dataset.f||1}:{au:'',af:1}};
/* تاريخ الاستحقاق من مهلة السداد */
window.dueBy=(date,days)=>{if(!date||!(+days>0))return'';const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+ +days);return d.toISOString().slice(0,10)};
const st=document.createElement('style');st.textContent=`
dialog#m .xfs{border-top:1px solid var(--l);padding-top:14px;margin-top:4px}dialog#m .xfs h4{margin:0 0 10px;font-size:14px;font-weight:600}
dialog#m .xfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px 14px;align-items:start}dialog#m .xfg>.full{grid-column:1/-1}dialog#m .xfg>div[hidden],dialog#m .xfs[hidden]{display:none}
.xfh{display:block;color:var(--m);font-size:12px;line-height:1.6;margin-top:4px}.dau{margin-top:6px;width:100%;min-width:96px}
@media(max-width:700px){dialog#m .xfg{grid-template-columns:minmax(0,1fr)}}`;document.head.appendChild(st);
})();
