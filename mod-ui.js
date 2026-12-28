/* =====================================================================
   تصميم واجهة الدور بالشكل الفعلي (مثل أنظمة الـ ERP)
   • المدير يفتح النظام بنفس شكله ويُعلّم بمربعات اختيار على كل ما يظهر لأصحاب الدور: عمود جدول / كارت مؤشر / حقل نموذج / زر.
   • المحفوظ في الدور (Profiles.ui): hide = عناصر مخفية من الشاشة (عمود c: / كارت k: / حقل f: / زر بلا إجراء خادم a:)
     وsens = مجموعات بيانات حساسة تُحجب من الخادم نفسه (فلا تصل المتصفح أصلًا).
   • المديول والتاب والزر الذي له خيار في «صلاحيات الدور» (mod-perm.js) يعدّل نفس الخيار، فالشاشتان وجهان لحالة واحدة.
   ===================================================================== */
(()=>{
const SENS={
 hr_pay:{t:'رواتب الموظفين ومسيرات الرواتب',pre:'h_',cols:['الأساسي','البدلات','مكافأة','استقطاع ثابت','استقطاع إضافي','خصم سلفة','الصافي','الاستقطاعات','الإجمالي','الراتب','جزاءات واستقطاعات','حوافز ومكافآت','السلف','المنصرف له','مكافآت','الأساسي والبدلات','السلف والمنصرف له','مكافآت وحوافز','جزاءات وخصومات','منصرف مقدمًا','سلف']},
 hr_id:{t:'هوية الموظفين وبياناتهم البنكية وتواصلهم',pre:'h_',cols:['الرقم القومي','البنك','الهاتف','البريد']},
 inv_cost:{t:'تكلفة وقيمة المخزون',pre:'i_',cols:['القيمة','المتوسط','متوسط التكلفة','التكلفة','القيمة الحالية']}
};
let DES=null;               // حالة وضع التصميم
const KEEP=['bootstrap','ping','pub'];
const readOnly=a=>KEEP.includes(a)||(typeof LD_READ!=='undefined'&&LD_READ.test(a))||/(Dash|Cats|Inbox|Runs)$/.test(a)||/^(att|note)List$/.test(a);
/* أزرار التنقل ليست خيارات صلاحية */
const NAVB=['go','mod','ng','home','itab','cmd','bell','prof','xl','ref','dzgo','dzsave','dzcancel','dzall','dznone','bcHome','bcMod','bcMods','bcTab','bcTabs','bcRec','uxv','sbt','mmore','msrch','netbox','tsort','out','dgo','dhgo','mvgo'];

/* ---------- عناصر الشاشة القابلة للتحكم ---------- */
const colLabel=th=>th.textContent.replace(/[⇅↑↓▲▼↕]/g,'').replace(/\s+/g,' ').trim();
const cardLabel=c=>{const m=c.querySelector('.mu')||c;return m.textContent.replace(/\s+/g,' ').trim().slice(0,60)};
const fieldWrap=el=>{const w=el.closest('#mb > div, #mb .db > div, #mb .full, #mb div');return w&&w.querySelector('label')&&w.querySelectorAll('[name]').length===1?w:null};
const items=(root,isDlg)=>{
  const v=typeof view==='string'?view:'',out=[];
  root.querySelectorAll('[data-a]').forEach(e=>{
    const a=e.dataset.a;if(!a||NAVB.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods,.bc'))return;
    const own=DES?PM.ownKeys(a,e.dataset.i||'',v):[]; /* زر له خيار في «صلاحيات الدور»: نفس الخيار، لا إخفاء منفصل */
    out.push({el:e,key:own.length?'p:'+own.join(','):'a:'+v+'|'+a,hk:'a:'+v+'|'+a,kind:'a'})});
  root.querySelectorAll('.card').forEach(c=>{const l=cardLabel(c);if(l)out.push({el:c,key:'k:'+v+'|'+l,kind:'k'})});
  root.querySelectorAll('table').forEach(t=>{const hr=t.tHead&&t.tHead.rows[0];if(!hr)return;
    [...hr.cells].forEach((th,i)=>{const l=colLabel(th);if(l)out.push({el:th,key:'c:'+v+'|'+l,kind:'c',table:t,idx:i})})});
  if(isDlg)root.querySelectorAll('[name]').forEach(e=>{const w=fieldWrap(e);if(w&&!e.closest('#dzbar'))out.push({el:w,key:'f:'+v+'|'+e.name,kind:'f'})});
  return out;
};
const sensHit=(label)=>{const v=typeof view==='string'?view:'';const S=D.user&&D.user.ui&&D.user.ui.sens||[];
  return S.some(g=>SENS[g]&&v.startsWith(SENS[g].pre)&&SENS[g].cols.includes(label))};
const hiddenSet=()=>DES?DES.hide:new Set((D.user&&D.user.ui&&D.user.ui.hide)||[]);

// حذف عدة أعمدة من جدول دفعة واحدة: تُلتقط خلايا كل صف سليم (عدد خلاياه n) قبل أي حذف حتى لا يتغير ترقيم الأعمدة
// أثناء الحذف (كان الحذف المتتابع يُسقط كل عمود بعد الأول). ويُحفظ ما حُذف لتنظيف الصفوف التي تُضاف لاحقًا بكامل أعمدتها
const removeCols=(t,idxs,n)=>{
  const idx=[...new Set(idxs)];
  [...t.rows].filter(r=>r.cells.length===n).forEach(r=>{const cs=idx.map(i=>r.cells[i]);cs.forEach(c=>c&&c.remove())});
  let prev=null;try{prev=t.dataset.dzr?JSON.parse(t.dataset.dzr):null}catch(e){}
  t.dataset.dzr=JSON.stringify({n:n,i:[...new Set((prev&&prev.n===n?prev.i:[]).concat(idx))]});
};
const fixAppended=root=>root.querySelectorAll('table[data-dzr]').forEach(t=>{try{const o=JSON.parse(t.dataset.dzr);removeCols(t,o.i,o.n)}catch(e){}});
const applyReal=(root,isDlg)=>{
  if(!D.user||D.user.role==='admin')return;PM.gate(root);const H=hiddenSet(),S=D.user.ui;if(!S||(!S.hide.length&&!S.sens.length))return;
  fixAppended(root);
  const its=items(root,isDlg),cols={};
  its.forEach(x=>{
    if(x.kind==='c'){if(H.has(x.key)||sensHit(colLabel(x.el))){(cols[x.table.dataset.dzt||(x.table.dataset.dzt=Math.random().toString(36).slice(2))]=cols[x.table.dataset.dzt]||{t:x.table,n:x.table.tHead.rows[0].cells.length,i:[]}).i.push(x.idx)}}
    else if(H.has(x.hk||x.key))x.el.remove()});
  Object.values(cols).forEach(c=>removeCols(c.t,c.i,c.n));
};

/* ---------- وضع التصميم ---------- */
const mk=(key,checked,title)=>{const i=document.createElement('input');i.type='checkbox';i.className='dz';i.dataset.dk=key;i.checked=checked;i.title=title||'ظاهر لأصحاب الدور';return i};
const VN={c:'إنشاء وتعديل',a:'اعتماد وترحيل',d:'حذف وإلغاء',x:'كشوف وتصدير'};
const modOn=k=>!!DES.st.lv[k]&&DES.st.lv[k]!=='none';
const isOn=key=>{const S=DES.st;if(key.startsWith('m:'))return modOn(key.slice(2));if(key.startsWith('t:'))return S.see.has(key.slice(2));if(key.startsWith('p:'))return key.slice(2).split(',').some(k=>S.on.has(k));return !DES.hide.has(key)};
const setOn=(key,on)=>{const S=DES.st;let m=[];
  if(key.startsWith('m:'))PM.modAll(S,key.slice(2),on);else if(key.startsWith('t:'))m=PM.setSee(S,key.slice(2),on);
  else if(key.startsWith('p:'))key.slice(2).split(',').forEach(k=>{m=m.concat(PM.setOpt(S,k,on))});
  else if(on)DES.hide.delete(key);else DES.hide.add(key);
  if(m.length)toast([...new Set(m)].join('، '))};
const colCells=(x)=>{const t=x.table;return [...t.rows].map(r=>r.cells.length===t.tHead.rows[0].cells.length?r.cells[x.idx]:null).filter(Boolean)};
const decorate=(root,isDlg)=>{
  if(!DES)return;const seen=new Set();
  items(root,isDlg).forEach(x=>{
    if(x.el.dataset.dzk)return;x.el.dataset.dzk=x.key;
    if(x.kind==='c')colCells(x).forEach(c=>{c.dataset.dzk=x.key});
    x.el.classList.toggle('dzoff',!isOn(x.key));if(x.kind==='c')colCells(x).forEach(c=>c.classList.toggle('dzoff',!isOn(x.key)));
    if(seen.has(x.key)&&x.kind==='a')return; seen.add(x.key);
    const cb=mk(x.key,isOn(x.key),{a:'إظهار هذا الزر/الخيار',c:'إظهار هذا العمود',k:'إظهار هذا الكارت',f:'إظهار هذا الحقل في النموذج'}[x.kind]);
    if(x.kind==='a')x.el.prepend(cb);else if(x.kind==='k'){x.el.style.position='relative';cb.classList.add('dzc');x.el.prepend(cb)}else if(x.kind==='f'){const l=x.el.querySelector('label');(l||x.el).prepend(cb)}else x.el.prepend(cb);
  });
  paintOn();
};
const paintOn=()=>{document.querySelectorAll('[data-dzk]').forEach(e=>e.classList.toggle('dzoff',!isOn(e.dataset.dzk)));document.querySelectorAll('input.dz').forEach(e=>{e.checked=isOn(e.dataset.dk)})};
const decorateNav=()=>{
  if(!DES)return;
  document.querySelectorAll('[data-a="mod"][data-i]').forEach(e=>{const k=e.dataset.i;if(!(k in MODN)||e.dataset.dzn||e.closest('.bc'))return;e.dataset.dzn=1;
    const key='m:'+k;e.dataset.dzk=key;e.classList.toggle('dzoff',!isOn(key));const cb=mk(key,isOn(key),'إظهار هذا المديول لأصحاب الدور');cb.classList.add('dzm');e.prepend(cb)});
  document.querySelectorAll('#nav [data-a="go"][data-i]').forEach(e=>{const k=e.dataset.i;if(e.dataset.dzn)return;e.dataset.dzn=1;
    const key='t:'+k;e.dataset.dzk=key;e.classList.toggle('dzoff',!isOn(key));const cb=mk(key,isOn(key),'إظهار هذا التاب لأصحاب الدور');cb.classList.add('dzt');e.prepend(cb)});
};
const curTab=()=>{const v=typeof view==='string'?view:'';let r=null;Object.values(TABL).forEach(([t,L])=>L.forEach(([k,n])=>{if(k===v)r=[k,n]}));return r};
const bar=()=>{let b=document.getElementById('dzbar');if(!DES){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='dzbar';document.body.appendChild(b)}
  const open=[...b.querySelectorAll('details[open]')].map(d=>d.dataset.p);
  const n=DES.hide.size,ct=curTab(),t=ct&&PM.map().reg[ct[0]]?ct[0]:'',O=t?PM.map().reg[t]:[],lvl=PM.map().levels;
  b.innerHTML=`<b>${svg('palette',18)} تصميم شاشات الدور: ${esc(DES.name)}</b><span class="mu">المربع المحدد = ظاهر. تنقّل بين الشاشات وافتح النوافذ وعلّم الأعمدة والكروت والحقول والأزرار (العمليات الفعلية معطّلة).</span>
  <details class="dzs" data-p="m"><summary>${svg('grid',16)} المديولات ومستواها</summary><div>${Object.keys(lvl).map(k=>`<label class="dzr"><span>${esc(MODN[k])}</span><select data-dzm="${k}">${[['none','بدون وصول']].concat(lvl[k].map(r=>[r,(MODR[k]||{})[r]||r])).map(([r,l])=>`<option value="${esc(r)}"${(DES.st.lv[k]||'none')===r?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`).join('')}</div></details>
  ${t&&O.length?`<details class="dzs" data-p="v"><summary>${svg('check',16)} خيارات الشاشة: ${esc(ct[1])}</summary><div>${O.map(o=>`<label class="chk"><input type="checkbox" data-dzo="${t+'|'+o.a}"${DES.st.on.has(t+'|'+o.a)?' checked':''}> ${esc(o.l)} <small class="mu">${VN[o.v]||''}</small></label>`).join('')}<div class="mu">يفرضها الخادم. نفس الخيارات في «صلاحيات الدور».</div></div></details>`:''}
  <details class="dzs" data-p="s"><summary>${svg('lock',16)} بيانات حساسة محجوبة (${DES.sens.size})</summary><div>${Object.entries(SENS).map(([k,s])=>`<label class="chk"><input type="checkbox" data-dzs="${k}"${DES.sens.has(k)?' checked':''}> حجب ${s.t}</label>`).join('')}<div class="mu">المحجوب لا يصل متصفح المستخدم أصلًا.</div></div></details>
  <button class="b o" data-a="dzall">إظهار كل الشاشة</button><button class="b o" data-a="dznone">إخفاء كل الشاشة</button>
  ${n?`<span class="dzn">مخفي: ${n}</span>`:''}<button class="b g" data-a="dzsave">حفظ التصميم</button><button class="b o" data-a="dzcancel">إلغاء</button>`;
  b.querySelectorAll('details').forEach(d=>{if(open.includes(d.dataset.p))d.open=true})};

document.addEventListener('click',e=>{
  const t=e.target;if(!DES||!t||!t.classList)return;
  if(t.classList.contains('dz')){e.stopPropagation();setOn(t.dataset.dk,t.checked);setTimeout(()=>{if(DES){paintOn();bar()}},0);return}
  if(t.dataset&&t.dataset.dzs!==undefined){e.stopPropagation();return}
},true);
document.addEventListener('change',e=>{const t=e.target;if(!DES||!t||!t.dataset)return;
  if(t.dataset.dzs){t.checked?DES.sens.add(t.dataset.dzs):DES.sens.delete(t.dataset.dzs);bar()}
  else if(t.dataset.dzm){PM.setLv(DES.st,t.dataset.dzm,t.value);paintOn();bar()}
  else if(t.dataset.dzo){setOn('p:'+t.dataset.dzo,t.checked);paintOn();bar()}});
/* إظهار أو إخفاء كل ما في الشاشة المفتوحة (أو النافذة المفتوحة فوقها) مرة واحدة */
const screenAll=on=>{const root=dlg.open?document.getElementById('mb'):document.getElementById('v');[...new Set([...root.querySelectorAll('[data-dzk]')].map(e=>e.dataset.dzk))].forEach(k=>{if(!/^[mt]:/.test(k))setOn(k,on)});paintOn();bar()};
A.dzall=()=>screenAll(true);A.dznone=()=>screenAll(false);

// منع العمليات الفعلية في وضع التصميم (القراءة فقط)
{const o=window.api;window.api=function(a){if(DES&&!readOnly(a)){toast('وضع التصميم: العمليات الفعلية معطّلة',1);return Promise.reject(new Error('وضع التصميم: العمليات الفعلية معطّلة'))}return o.apply(this,arguments)}}

A.dzgo=async i=>{const p=(D.profiles||[]).find(x=>x.id==i);if(!p)return;
  try{await PM.load(true)}catch(e){toast(e.message,1);return}
  const st=PM.state(p);DES={id:p.id,p,name:p.name,st,hide:st.hide,sens:st.sens};
  document.body.classList.add('dzmode');try{dlg.close()}catch(e){}
  UX.home=true;render();bar();toast('وضع التصميم: علّم على ما يظهر لأصحاب الدور «'+p.name+'»')};
A.dzcancel=()=>{if(!DES)return;if(!confirm('إلغاء التصميم بدون حفظ؟'))return;exit()};
const exit=()=>{DES=null;document.body.classList.remove('dzmode');document.querySelectorAll('input.dz').forEach(x=>x.remove());document.querySelectorAll('[data-dzk],[data-dzn]').forEach(x=>{delete x.dataset.dzk;delete x.dataset.dzn;x.classList.remove('dzoff')});bar();UX.home=true;render()};
A.dzsave=async()=>{if(!DES)return;const d=DES;
  DES=null;document.body.classList.remove('dzmode');
  try{await PM.save(d.st)}catch(e){toast(e.message,1);DES=d;document.body.classList.add('dzmode');render();bar();return}
  document.querySelectorAll('input.dz').forEach(x=>x.remove());document.querySelectorAll('[data-dzk],[data-dzn]').forEach(x=>{delete x.dataset.dzk;delete x.dataset.dzn;x.classList.remove('dzoff')});bar();render()};

/* ---------- الربط بالعرض ---------- */
{const o=window.render;window.render=function(){o.apply(this,arguments);try{
  const v=document.getElementById('v');if(!D.user||!v)return;
  if(DES){decorate(v,false);decorateNav();bar()}else{applyReal(v,false);PM.gate(document.getElementById('hb'))}watch()}catch(e){console.error('ui',e)}}}
{const o=window.mdl;window.mdl=function(){o.apply(this,arguments);try{
  const m=document.getElementById('mb');if(!m||!D.user)return;
  if(DES)decorate(m,true);else applyReal(m,true);watch()}catch(e){console.error('ui',e)}}}
/* إعادة تطبيق الإخفاء بعد أي تحديث جزئي للشاشة أو النافذة (تقارير تُحمَّل بعد الرسم، إعادة كتابة #v مباشرة، صفوف تُضاف، نتائج بحث)
   وإلا ظهرت الأزرار والأعمدة والحقول المخفية للدور من جديد. التطبيق متكرر الأمان (idempotent) ولا يُشغَّل لمدير النظام */
let OBS=null,OBS_BUSY=false,OBS_Q=0;
function watch(){
  if(OBS||typeof MutationObserver==='undefined')return;
  const run=()=>{OBS_Q=0;if(!D.user||(!DES&&D.user.role==='admin'))return;OBS_BUSY=true;
    try{const v=document.getElementById('v'),m=document.getElementById('mb');
      if(DES){if(v)decorate(v,false);if(m)decorate(m,true)}else{if(v)applyReal(v,false);if(m)applyReal(m,true)}}
    catch(e){console.error('ui',e)}finally{OBS.takeRecords();OBS_BUSY=false}};
  OBS=new MutationObserver(()=>{if(OBS_BUSY||OBS_Q)return;OBS_Q=requestAnimationFrame(run)});
  ['v','mb'].forEach(id=>{const e=document.getElementById(id);if(e)OBS.observe(e,{childList:true,subtree:true})});
}
const st=document.createElement('style');st.textContent=`
body.dzmode{padding-bottom:150px}body.dzmode #toast{bottom:150px}
#dzbar{position:fixed;left:0;right:0;bottom:0;z-index:90;background:color-mix(in srgb,var(--p) 78%,#000);color:#fff;padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;box-shadow:0 -4px 16px rgba(0,0,0,.25)}
#dzbar .mu{color:color-mix(in srgb,var(--p) 25%,#fff);font-size:12px;flex:1;min-width:260px}
#dzbar .dzs{position:relative}#dzbar .dzs summary{cursor:pointer;background:color-mix(in srgb,var(--p) 60%,#000);padding:6px 10px;border-radius:8px}
#dzbar .dzs>div{position:absolute;bottom:42px;right:0;background:#fff;color:#222;border-radius:10px;padding:12px;min-width:320px;box-shadow:0 6px 22px rgba(0,0,0,.3)}
#dzbar .dzs .chk{display:block;margin:4px 0;color:#222}
#dzbar .dzr{display:flex;justify-content:space-between;gap:10px;align-items:center;margin:5px 0;color:#222}#dzbar .dzr select{min-width:150px}
#dzbar summary{display:flex;align-items:center;gap:6px}#dzbar b{display:flex;align-items:center;gap:6px}
#dzbar .dzs>div{max-height:60vh;overflow:auto}
#dzbar .dzn{background:#c77a00;border-radius:12px;padding:3px 10px;font-size:12px}
input.dz{margin:0 4px}
input.dz.dzc{position:absolute;top:6px;left:6px;z-index:2}
input.dz.dzm,input.dz.dzt{margin-inline-end:6px}
.dzoff{opacity:.35;text-decoration:line-through}
td.dzoff,th.dzoff{background:repeating-linear-gradient(45deg,transparent 0 6px,rgba(179,38,30,.07) 6px 12px)}
`;document.head.appendChild(st);
})();
