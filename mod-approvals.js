/* =====================================================================
   mod-approvals.js — الاعتمادات
   • صندوق الاعتمادات: كل ما ينتظر قرارك من كل المديولات، ما أرسلته أنت، وقراراتك السابقة. اعتماد فردي أو جماعي، إعادة للتعديل، رفض، وملخص المستند
   • سلاسل الاعتماد: مصمم مرئي (متى تنطبق ← المراحل ← التنفيذ) مع «تجربة» توضح من سيعتمد مستندًا بعينه
   • التفويض أثناء الغياب، وسجل القرارات بمدد الاعتماد
   المحرك والتحقق في الخادم: Approvals.gs
   ===================================================================== */
(()=>{
'use strict';
const ST={T:null,loading:0,err:'',H:null,hl:0,tab:'mine',kind:'',q:'',sort:'old',sel:new Set()};
const AP=()=>Object.assign({kinds:[],rules:[],deleg:[],people:[],n:0,sent:0,over:0,mine:false},D.ap||{});
const adm=()=>D.user&&D.user.role==='admin';
const uN=n=>{const u=(D.users||[]).find(x=>x.username===n);if(u)return u.name;const p=AP().people.find(x=>x.u===n);return p?p.n:(D.user&&D.user.username===n?D.user.name:n)};
const prN=id=>((D.profiles||[]).find(x=>x.id==id)||{name:id}).name;
const kN=k=>(AP().kinds.find(x=>x.kind===k)||{kind:k,label:k});
const KIC={'المشتريات':'proc','المبيعات':'sal','المخازن':'inv','الإنتاج':'mfg','الحسابات':'acc','الموارد البشرية':'hr'};
const kic=k=>KIC[kN(k).group]||'list';
const VW=['ap_in','ap_cfg','ap_dl','ap_hist'],rr=()=>{if(VW.includes(view)&&!(window.UX&&UX.home))render()};
const ago=d=>d<=0?'اليوم':d===1?'أمس':d===2?'منذ يومين':d<=10?'منذ '+d+' أيام':'منذ '+d+' يومًا';
const dt=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('en-GB')+' '+d.toTimeString().slice(0,5)};
const amt=x=>x.amount?(x.unit?q3(x.amount)+' '+x.unit:f(x.amount)):'';
const loadIn=force=>{if(force)ST.T=null;if(!ST.T&&!ST.loading){ST.loading=1;ST.err='';api('wfInbox').then(j=>{ST.T={list:j.wfl||[],hist:j.wfh||[]};ST.loading=0;rr()}).catch(e=>{ST.loading=0;ST.err=e.message;rr()})}return ST.T};
const upd=async()=>{ST.T=null;ST.H=null;await load(1);if(!dlg.open)rr()};
/* تحديث لحظي (index.html: GHB) */
(window.GHB=window.GHB||[]).push({on:()=>view==='ap_in',get:()=>ST.T,fetch:async()=>{const j=await api('wfInbox');return{list:j.wfl||[],hist:j.wfh||[]}},set:j=>{ST.T=j;rr()},clear:()=>{ST.T=null}},{on:()=>false,get:()=>ST.H,fetch:()=>null,set:()=>{},clear:()=>{ST.H=null}});
MOD_ORDER.splice(1,0,'ap');
MODS.ap={title:'الاعتمادات',has:()=>!!D.user&&(adm()||AP().mine||AP().sent>0),
 nav:()=>{const n=[['ap_in','صندوق الاعتمادات']];if(adm()||AP().mine)n.push(['ap_dl','التفويض']);if(adm()){n.push(['ap_cfg','سلاسل الاعتماد']);n.push(['ap_hist','سجل القرارات'])}return n}};

/* ---------- مسار المراحل ---------- */
const J3=l=>l.seq?' ثم ':l.all?' و ':' أو ';
window.apFlow=(levels,level)=>`<ol class="apf">${levels.map((l,i)=>{const s=i+1<level||(level>=99&&l.done.length)?'ok':i+1===level?'cur':'';
 return `<li class="${s}"><i>${s==='ok'?svg('check',14):i+1}</i><div><b>${esc(l.name)}</b>${l.done.map(d=>`<small>${esc(d.byName||d.by)}${d.via?' نيابةً عن '+esc(d.via):d.ov?' (اعتماد نيابةً من مدير النظام)':''}، ${esc(dt(d.at))}${d.note?'<br>«'+esc(d.note)+'»':''}</small>`).join('')}${s!=='ok'?`<small>${l.seq?'بالترتيب: ':l.done.length?'المتبقي من: ':''}${esc(l.who.join(J3(l)))||'لم يُحدَّد'}</small>${s==='cur'&&l.seq&&l.now&&l.now.length?`<small class="apn">الدور الآن على: ${esc(l.now.join('، '))}</small>`:''}`:''}</div></li>`}).join('')}</ol>`;

/* نافذة سؤال قصيرة: ملاحظة أو سبب ← true/false */
const ask=o=>new Promise(res=>{let done=false;const w=sheet({title:o.t,cls:'sht-ask',html:`${o.h||''}<label>${esc(o.l)}</label><textarea rows="3" maxlength="300"></textarea><div class="sht-a"><button type="button" class="b ${o.c||''}" data-k="y">${esc(o.ok)}</button><button type="button" class="b o" data-k="n">رجوع</button></div>`,onClose:()=>{if(!done)res(null)}});
  const ta=w.querySelector('textarea');if(!isT())ta.focus();
  w.querySelector('.sht-a').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;e.stopPropagation();if(b.dataset.k==='n'){sheetClose();return}const v=ta.value.trim();if(o.req&&!v){toast(o.req,1);ta.focus();return}done=true;sheetClose();res(v)}});
const find=i=>{const [k,id]=String(i).split('|');return((ST.T||{}).list||[]).find(a=>a.kind===k&&a.doc===id)};
const key=x=>x.kind+'|'+x.doc;
const send=async(x,note)=>{let j=await api(x.act,Object.assign({id:x.doc,ver:x.ver,note},x.args));if(j&&j.needConfirm){if(!confirm(j.warn||'متابعة رغم التنبيه؟'))return null;j=await api(x.act,Object.assign({id:x.doc,ver:x.ver,note,force:true},x.args))}return j};
const okMsg=j=>j&&j.wf&&j.wf.msg||j&&j.warn||'تم الاعتماد';
A.api1=async i=>{const x=find(i);if(!x)return;const n=await ask({t:(x.ov?'اعتماد نيابةً: ':'اعتماد ')+x.desc,h:`${x.ov&&!x.stuck?`<p class="pc-note warn">الدور الآن على ${esc((x.now||[]).join(J3(x.levels[x.level-1]||{})))}. اعتمادك يُسجَّل نيابةً ويكمل المرحلة كلها.</p>`:''}<p class="mu">${x.of>1?`المرحلة ${x.level} من ${x.of}: ${esc(x.levelName)}`:esc(x.label)}${amt(x)?'، القيمة '+amt(x):''}</p>`,l:'ملاحظة (اختياري)',ok:x.ov?'اعتماد نيابةً':'اعتماد',c:'g'});if(n===null)return;
  try{const j=await send(x,n);if(!j)return;ST.sel.delete(i);if(dlg.open)dlg.close();toast(okMsg(j));await upd()}catch(e){toast(e.message,1);upd()}};
A.apr1=async i=>{const x=find(i);if(!x||!x.rej)return;const r=await ask({t:'رفض '+x.desc,l:'سبب الرفض',ok:'رفض',c:'r',req:'اكتب سبب الرفض'});if(r===null)return;
  try{await api(x.rejAct,Object.assign({id:x.doc,ver:x.ver,reason:r},x.rej));ST.sel.delete(i);if(dlg.open)dlg.close();toast('تم الرفض وأُبلغ مقدّم الطلب');await upd()}catch(e){toast(e.message,1)}};
A.apb1=async i=>{const x=find(i);if(!x)return;const r=await ask({t:'إعادة '+x.desc+' للتعديل',h:`<p class="mu">يعود المستند إلى ${esc(x.byName||uN(x.by))}، وبعد تعديله تبدأ مراحل الاعتماد من أولها.</p>`,l:'المطلوب تعديله',ok:'إعادة للتعديل',req:'اكتب المطلوب تعديله'});if(r===null)return;
  try{await api('wfReturn',{kind:x.kind,id:x.doc,ver:x.ver,reason:r});ST.sel.delete(i);if(dlg.open)dlg.close();toast('أُعيد المستند للتعديل');await upd()}catch(e){toast(e.message,1)}};
const TABOF=new Proxy({},{get:(_,t)=>Object.keys(TABL).find(m=>TABL[m][1].some(x=>x[0]===t))});
const canOpen=x=>!!x.tab&&tabOn(x.tab);
/* سحب طلب تنفيذ لم يُعتمد بعد */
A.apw=async i=>{const x=find(i);if(!x||!confirm('سحب «'+x.desc+'»؟ لن يُنفَّذ.'))return;try{await api('wfReqDel',{id:x.doc,ver:x.ver});if(dlg.open)dlg.close();toast('سُحب الطلب');await upd()}catch(e){toast(e.message,1);upd()}};
/* تعديل المستند الممرَّر إليّ أو توجيه بنوده، ثم الرجوع لتفاصيله */
const reop=i=>async()=>{if(dlg.open)dlg.close();ST.T=null;try{const j=await api('wfInbox');ST.T={list:j.wfl||[],hist:j.wfh||[]}}catch(e){}rr();if(find(i))A.apv(i)};
A.aped=i=>{const x=find(i);if(!x)return;dlg.close();setTimeout(()=>x.kind==='PR'?A.npr(x.doc,reop(i)):A.cue(x.doc,reop(i)),60)};
A.aprt=i=>{const x=find(i);if(!x)return;dlg.close();setTimeout(()=>x.kind==='PR'?A.rpr(x.doc,reop(i)):A.curt(x.doc,reop(i)),60)};
/* من شاشة المديول: تفاصيل المستند وقراره */
A.apgo=async i=>{if(!find(i)){try{const j=await api('wfInbox');ST.T={list:j.wfl||[],hist:j.wfh||[]}}catch(e){toast(e.message,1);return}}if(find(i))A.apv(i);else toast('المستند لم يعد بانتظار قرارك',1)};
A.apo=i=>{const x=find(i);if(!x)return;if(dlg.open)dlg.close();if(canOpen(x))navTo(TABOF[x.tab],x.tab)};
A.apv=async i=>{const x=find(i);if(!x)return;let j;try{j=await api('wfDoc',{kind:x.kind,id:x.doc})}catch(e){toast(e.message,1);return}
  if(j.doc){(x.kind==='PR'?PRX:window.CUX||{})[x.doc]=Object.assign({kind:x.kind},j.doc)}
  const rt=j.route||{},ea=(rt.ed?btn('aped',key(x),'تعديل المستند','o'):'')+(rt.can?btn('aprt',key(x),rt.left?'توجيه البنود ('+rt.left+')':'تعديل التوجيه','o'):'');
  j.flow.forEach((l,n)=>{if(n+1===j.level)l.now=x.now});
  mdl(x.desc,`<div class="full apd"><div class="apd-f">${j.fields.map(([l,v])=>`<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}${j.amount?`<div class="hi"><small>القيمة</small><b>${j.unit?q3(j.amount)+' '+esc(j.unit):f(j.amount)}</b></div>`:''}</div>
   ${j.rows.length?`<div class="apd-t">${tbl(j.cols.map(esc),j.rows.map(r=>r.map(c=>esc(c))))}</div>`:''}${ea?`<div class="apd-e">${ea}${rt.can&&rt.left?`<small class="mu">${rt.left} بند لم يُوجَّه إلى المكوَّد بعد</small>`:''}</div>`:''}</div>${notes(x)}${typeof editsH==='function'?editsH(j.edits):''}${x.ret?`<div class="full apx-ret"><b>أُعيد للتعديل</b> من ${esc(x.ret.byName)}: ${esc(x.ret.reason)}</div>`:''}
   ${j.flow.length?`<div class="full"><label>مراحل الاعتماد: ${esc(x.chain)}</label>${apFlow(j.flow,j.level)}</div>`:''}
   <div class="full apd-a">${acts(x,1)}</div>${j.att?attBox(j.att,x.doc,1):''}`,null)};
/* تنبيهات تخص دور المستخدم في هذا المستند */
const notes=x=>(x.lim?`<p class="pc-note warn">${esc(x.lim)}</p>`:'')+(x.stuck?'<p class="pc-note warn">لا يوجد معتمد متاح لهذه الخطوة (حساب موقوف أو مقيّد بفرع آخر)، فوصلت إليك كمدير للنظام. راجع سلسلة الاعتماد.</p>':'')+(x.req?'<p class="mu apx-w">إجراء لم يُنفَّذ بعد: يُنفَّذ تلقائيًا باسم مقدّمه بعد آخر اعتماد.</p>':'');
const acts=(x,inD)=>{const k=key(x);return((x.mine||x.ov)&&!x.ret?(x.lim?'':btn('api1',k,x.ov&&!x.stuck?'اعتماد نيابةً':'اعتماد','g'))+(x.sent||x.req?'':btn('apb1',k,'إعادة للتعديل','o'))+(x.rej?btn('apr1',k,'رفض','r'):''):'')+(x.sent&&x.req?btn('apw',k,'سحب الطلب','o'):'')+(inD?'':btn('apv',k,'التفاصيل','o'))+(canOpen(x)?btn('apo',k,x.ret&&x.sent?'فتح للتعديل':'فتح الشاشة','o'):'')};

/* ---------- الصندوق ---------- */
const TABS=()=>{const L=(ST.T||{}).list||[],t=[['mine','بانتظار قراري',L.filter(x=>x.mine&&!x.ret).length],['sent','أرسلتها',L.filter(x=>x.sent).length]];if(adm())t.push(['all','كل المعلّق',L.length]);t.push(['hist','قراراتي',((ST.T||{}).hist||[]).length]);return t};
const card=x=>{const k=key(x),sel=ST.tab==='mine';return `<article class="apx${x.over?' late':''}${x.ret?' isret':''}">
 <div class="apx-h">${sel?`<label class="apx-c"><input type="checkbox" data-aps="${esc(k)}"${ST.sel.has(k)?' checked':''} aria-label="تحديد ${esc(x.desc)}"></label>`:''}<i class="apx-i">${svg(kic(x.kind),20)}</i><div class="apx-t"><b>${esc(x.desc).replace(/-/g,'\u2011')}</b><small>${esc([x.byName||uN(x.by),x.proj].filter(Boolean).join('، '))}</small></div><div class="apx-m">${amt(x)?`<b>${amt(x)}</b>`:''}<small class="${x.over?'late':''}">${ago(x.days)}${x.over?'، تجاوز المهلة':''}</small></div></div>
 ${x.ret?`<p class="apx-ret"><b>أُعيد للتعديل:</b> ${esc(x.ret.reason)} <small>(${esc(x.ret.byName)}، ${esc(dt(x.ret.at))})</small></p>`:x.levels.length?`<div class="apx-s" aria-label="المرحلة ${x.level} من ${x.of}">${x.levels.map((l,i)=>`<span class="${i+1<x.level?'ok':i+1===x.level?'cur':''}" title="${esc(l.who.join('، '))}">${i+1<x.level?svg('check',13):''}${esc(l.name)}</span>`).join('')}</div>${!x.mine||x.ov?`<p class="mu apx-w">بانتظار ${esc((x.now&&x.now.length?x.now:x.levels[x.level-1].who).join(J3(x.levels[x.level-1])))}</p>`:''}`:!x.mine?'<p class="mu apx-w">بانتظار صاحب صلاحية الاعتماد في المديول</p>':''}
 ${notes(x)}<div class="apx-a">${acts(x)}</div></article>`};
const histT=L=>L.length?`<div class="box">${tbl(['المستند','النوع','القيمة','مقدّم الطلب','الحالة','التاريخ','المراحل'],L.map(r=>[`<b>${esc(r.no)}</b>`,esc(r.label),r.amount?f(r.amount):'—',esc(r.byName),st(r.st),esc(String(r.end||r.at||'').slice(0,10)),btn('aph',r.id,(r.steps.filter(s=>!s.act).length)+' من '+r.of,'o')]))}</div>`:'';
A.aph=i=>{const r=((ST.H||{}).list||[]).concat(((ST.T||{}).hist)||[]).find(x=>x.id===i);if(!r)return;
  sheet({title:r.label+' '+r.no,html:`<p class="mu">${esc(r.name)}، قدّمه ${esc(r.byName)}</p><ol class="apf">${r.steps.map(s=>`<li class="${s.act?'bad':'ok'}"><i>${svg(s.act?(s.act==='رفض'?'x':'ret'):'check',14)}</i><div><b>${esc(s.name)}${s.act?': '+esc(s.act):''}</b><small>${esc(s.byName)}${s.via?' نيابةً عن '+esc(s.via):s.ov&&!s.act?' (اعتماد نيابةً من مدير النظام)':''}، ${esc(dt(s.at))}${s.note?'<br>«'+esc(s.note)+'»':''}</small></div></li>`).join('')||'<li><div>لا توجد خطوات بعد</div></li>'}</ol>`})};
V.ap_in=()=>{const T=loadIn();
  if(ST.err)return `<div class="tb"><h2>صندوق الاعتمادات</h2></div><div class="box">تعذّر التحميل: ${esc(ST.err)} <button class="b s o" data-a="apre">إعادة المحاولة</button></div>`;
  if(!T)return '<div class="tb"><h2>صندوق الاعتمادات</h2></div><div class="box ldbx"><span>جارٍ التحميل…</span></div>';
  const tabs=TABS();if(!tabs.some(t=>t[0]===ST.tab))ST.tab='mine';
  let L=T.list.filter({mine:x=>x.mine&&!x.ret,sent:x=>x.sent,all:()=>true,hist:()=>false}[ST.tab]);const kinds=[...new Set(L.map(x=>x.kind))],late=L.filter(x=>x.over).length;
  if(ST.kind&&!kinds.includes(ST.kind))ST.kind='';
  if(ST.kind)L=L.filter(x=>x.kind===ST.kind);if(ST.q){const q=ST.q.toLowerCase();L=L.filter(x=>[x.desc,x.no,x.byName,x.proj,x.chain].join(' ').toLowerCase().includes(q))}
  L=L.slice().sort(ST.sort==='big'?(a,b)=>b.amount-a.amount:ST.sort==='new'?(a,b)=>a.days-b.days:(a,b)=>(b.over-a.over)||b.days-a.days);
  const has=new Set(T.list.map(key));[...ST.sel].forEach(k=>{if(!has.has(k))ST.sel.delete(k)});const n=ST.sel.size;
  return `<div class="tb"><h2>صندوق الاعتمادات</h2><button type="button" class="b o" data-a="apre">تحديث</button></div>
  <div class="fchips">${tabs.map(([k,t,c])=>`<button type="button" data-a="apt" data-i="${k}" class="${k===ST.tab?'on':''}">${t}${c?` (${c})`:''}</button>`).join('')}</div>
  ${ST.tab==='hist'?(histT(T.hist)||'<div class="box apx-e"><b>لا توجد قرارات سابقة لك</b></div>'):`${T.list.length?`<div class="apx-f"><input id="apq" type="search" placeholder="بحث برقم أو اسم" value="${esc(ST.q)}" autocomplete="off">${kinds.length>1?`<select id="apk" aria-label="نوع المستند"><option value="">كل الأنواع</option>${kinds.map(k=>`<option value="${k}"${k===ST.kind?' selected':''}>${esc(kN(k).label)}</option>`).join('')}</select>`:''}<select id="aps" aria-label="الترتيب">${[['old','الأقدم أولًا'],['new','الأحدث أولًا'],['big','الأعلى قيمة']].map(([k,t])=>`<option value="${k}"${k===ST.sort?' selected':''}>${t}</option>`).join('')}</select>${ST.tab==='mine'&&L.length>1?`<label class="chk"><input type="checkbox" id="apall"${n&&L.every(x=>ST.sel.has(key(x)))?' checked':''}> تحديد الكل</label>`:''}</div>`:''}
  ${late&&ST.tab!=='sent'?`<p class="pc-note warn">${late} مستند تجاوز مهلة مرحلته.</p>`:''}
  <div class="apl">${L.map(card).join('')||`<div class="box apx-e">${svg('ok',30)}<b>${ST.q||ST.kind?'لا نتائج بهذه التصفية':{mine:'لا شيء ينتظر قرارك الآن',sent:'لا توجد مستندات لك قيد الاعتماد',all:'لا توجد مستندات معلّقة'}[ST.tab]}</b></div>`}</div>
  ${ST.tab==='mine'&&n?`<div class="sg-bar"><span>${n} مستند محدد</span><button type="button" class="b o" data-a="apsx">إلغاء التحديد</button><button type="button" class="b g" data-a="apsg">اعتماد المحدد</button></div>`:''}`}`};
A.apre=()=>{ST.T=null;rr()};A.apt=k=>{ST.tab=k;ST.sel.clear();rr()};A.apsx=()=>{ST.sel.clear();rr()};
A.apsg=async()=>{const L=[...ST.sel].map(find).filter(x=>x&&x.mine&&!x.lim);if(!L.length)return;const tot=L.reduce((a,x)=>a+(x.unit?0:x.amount),0);
  const n=await ask({t:'اعتماد '+L.length+' مستند',h:`<p class="mu">${tot?'إجمالي القيمة '+f(tot)+'. ':''}كل مستند يُعتمد على حدة، وما يتعذر اعتماده يظهر لك مع السبب.</p>`,l:'ملاحظة على الكل (اختياري)',ok:'اعتماد الكل',c:'g'});if(n===null)return;
  const H=ldrHold('جارٍ الاعتماد'),bad=[];let ok=0;for(let i=0;i<L.length;i++){H.set(i,L.length);try{if(await send(L[i],n)){ok++;ST.sel.delete(key(L[i]))}}catch(e){bad.push(L[i].desc+': '+e.message)}}
  H.end();toast('اعتُمد '+ok+' من '+L.length,!ok);await upd();if(bad.length)sheet({title:'تعذّر اعتماد '+bad.length,html:'<ul class="apb">'+bad.map(b=>`<li>${esc(b)}</li>`).join('')+'</ul>'})};
document.addEventListener('change',e=>{const x=e.target;if(x.dataset&&x.dataset.aps){x.checked?ST.sel.add(x.dataset.aps):ST.sel.delete(x.dataset.aps);rr()}
  if(x.id==='apk'){ST.kind=x.value;rr()}if(x.id==='aps'){ST.sort=x.value;rr()}
  if(x.id==='apall'){$$('[data-aps]').forEach(c=>x.checked?ST.sel.add(c.dataset.aps):ST.sel.delete(c.dataset.aps));rr()}});
let qT=0;document.addEventListener('input',e=>{if(e.target.id==='apq'){ST.q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{rr();const i=$('#apq');if(i){i.focus();i.setSelectionRange(ST.q.length,ST.q.length)}},250)}});

/* ---------- سلاسل الاعتماد: القائمة ---------- */
let WE=null,CF='all';                         /* WE = السلسلة المفتوحة في المصمم */
/* المعتمدون كرموز بترتيبهم المحفوظ: u:مستخدم، p:دور، m: مدير الإدارة */
const toks=l=>{const a=(l.users||[]).map(u=>'u:'+u).concat((l.profs||[]).map(p=>'p:'+p),l.mgr?['m:']:[]),o=l.ord||[],ix=s=>{const i=o.indexOf(s);return i<0?999:i};return a.map((s,i)=>[s,i]).sort((x,y)=>ix(x[0])-ix(y[0])||x[1]-y[1]).map(x=>x[0])};
const tokN=s=>s[0]==='u'?uN(s.slice(2)):s[0]==='p'?'دور '+prN(s.slice(2)):'مدير إدارة مقدّم الطلب';
const whoTxt=l=>toks(l).map(tokN),MJ={all:' و ',seq:' ثم '};
const condTxt=(r,k)=>{const c=r.cond||{},a=[];if(!k.noAmt&&(r.min||r.max))a.push(r.max?(r.min?'من '+q3(r.min)+' إلى ':'حتى ')+q3(r.max):'من '+q3(r.min)+' فأكثر');if((c.projs||[]).length)a.push('فرع '+c.projs.map(p=>(((D.projects||[]).find(x=>x.code===p))||{name:p}).name).join('، '));if((c.depts||[]).length)a.push('إدارة '+c.depts.map(p=>(((D.depts||[]).find(x=>x.code===p))||{name:p}).name).join('، '));return a.join('، ')||(k.unit?'كل الحالات':'كل المستندات')};
const flowH=(r,k)=>`<div class="wff"><span class="wfn s">${svg(kic(k.kind),16)}<b>${esc(condTxt(r,k))}</b></span>${r.levels.map((l,i)=>`<span class="wfa">${svg('chev',14)}</span><span class="wfn"><b>${i+1}. ${esc(l.name)}</b><small>${esc(whoTxt(l).join(MJ[l.mode]||' أو '))}</small>${MJ[l.mode]||l.sla?`<em>${[l.mode==='all'?'موافقة الكل':l.mode==='seq'?'بالترتيب':'',l.sla?'مهلة '+l.sla+' يوم':''].filter(Boolean).join('، ')}</em>`:''}</span>`).join('')}<span class="wfa">${svg('chev',14)}</span><span class="wfn e">${svg('check',15)}<b>يُنفَّذ</b></span></div>`;
V.ap_cfg=()=>{if(WE)return editor();
  const P=AP(),R=P.rules,G=[...new Set(P.kinds.map(k=>k.group))],on=k=>R.some(r=>r.kind===k.kind);const F={all:()=>true,on,off:k=>!on(k)};
  return `<div class="tb"><h2>سلاسل الاعتماد</h2><button type="button" class="b o" data-a="wfsim">تجربة</button><button type="button" class="b g" data-a="nwf" data-i="">+ سلسلة جديدة</button></div>
  <p class="sg-sub">المستند الذي له سلسلة يمر على مراحلها بالترتيب ثم يُنفَّذ. وما ليس له سلسلة يُعتمد بخطوة واحدة حسب صلاحيات المديول. والإجراءات الفورية (استلام، سداد، تحويل، عكس …) إن وُضعت لها سلسلة تُحفظ طلبًا ولا تُنفَّذ إلا بعد آخر اعتماد.</p>
  <div class="fchips">${[['all','كل المستندات'],['on','لها سلسلة'],['off','بلا سلسلة']].map(([k,t])=>`<button type="button" data-a="wfcf" data-i="${k}" class="${k===CF?'on':''}">${t} (${P.kinds.filter(F[k]).length})</button>`).join('')}</div>
  ${G.map(g=>{const K=P.kinds.filter(k=>k.group===g&&F[CF](k));return K.length?`<section class="wfg"><h3>${esc(g)}</h3>${K.map(k=>{const rs=R.filter(r=>r.kind===k.kind),b=k.base&&!rs.length?R.filter(r=>r.kind===k.base&&r.active):[];
   return `<div class="box wfk"><div class="wfk-h"><b>${esc(k.label)}</b><span class="mu">${rs.length?'':b.length?'تتبع سلسلة «'+esc(kN(k.base).label)+'»':k.req?'يُنفَّذ فورًا بلا اعتماد':'خطوة واحدة'}</span><button type="button" class="b s o" data-a="nwk" data-i="${k.kind}">+ سلسلة</button></div>${rs.map(r=>`<div class="wfr${r.active?'':' off'}"><div class="wfr-h"><b>${esc(r.name)}</b>${st(r.active?'فعّالة':'موقوفة')}<span class="wfr-b">${btn('nwf',r.id,'تعديل','o')}${btn('wftg',r.id,r.active?'إيقاف':'تفعيل','o')}${btn('wfcp',r.id,'نسخ','o')}${btn('xwf',r.id,'حذف','r')}</span></div>${flowH(r,k)}${(r.warn||[]).map(w=>`<p class="pc-note warn">${esc(w)}</p>`).join('')}</div>`).join('')}</div>`}).join('')}</section>`:''}).join('')}`};
A.wfcf=k=>{CF=k;rr()};
A.wftg=i=>{const r=AP().rules.find(x=>x.id===i);if(r)run('saveWf',Object.assign({},r,{active:!r.active}),r.active?'أُوقفت السلسلة':'فُعّلت السلسلة')};
A.xwf=i=>{const r=AP().rules.find(x=>x.id===i);if(r&&confirm('حذف سلسلة «'+r.name+'»؟ المستندات التي بدأت مراحلها تكمل عليها.'))run('delWf',{id:i},'تم حذف السلسلة')};

/* ---------- مصمم السلسلة ---------- */
const NEWL=()=>({name:'',users:[],profs:[],mgr:false,mode:'any',sla:0,ord:[],edit:true});
const TPL=[['مرحلة واحدة',()=>[NEWL()]],['مدير الإدارة ثم المالية',()=>[Object.assign(NEWL(),{name:'مدير الإدارة',mgr:true}),Object.assign(NEWL(),{name:'المالية'})]],['ثلاث مراحل',()=>[Object.assign(NEWL(),{name:'مدير الإدارة',mgr:true}),Object.assign(NEWL(),{name:'المالية'}),Object.assign(NEWL(),{name:'الإدارة العليا'})]]];
const open=(r,copy)=>{WE=JSON.parse(JSON.stringify(Object.assign({id:'',kind:'PR',name:'',min:0,max:0,active:true,levels:[NEWL()],cond:{}},r)));WE.cond=Object.assign({projs:[],depts:[]},WE.cond);WE.levels=WE.levels.map(l=>Object.assign(NEWL(),l));if(copy){WE.id='';WE.name+=' (نسخة)';WE.active=false}WE.err='';if(view!=='ap_cfg')navTo('ap','ap_cfg');else rr();scrollTo(0,0)};
A.nwk=k=>open({kind:k});A.nwf=i=>{const r=i?AP().rules.find(x=>x.id===i):{};if(r)open(r)};A.wfcp=i=>{const r=AP().rules.find(x=>x.id===i);if(r)open(r,1)};
A.wfex=()=>{if(WE&&WE.dirty&&!confirm('ترك التعديلات بدون حفظ؟'))return;WE=null;rr()};
const nA=l=>l.users.length+l.profs.length+(l.mgr?1:0);
const chk=()=>{const L=WE.levels,e=[];if(!WE.name.trim())e.push('اكتب اسم السلسلة.');if(+WE.max>0&&+WE.max<+WE.min)e.push('«إلى مبلغ» أقل من «من مبلغ».');const seen={};
  L.forEach((l,i)=>{if(!nA(l))e.push('المرحلة '+(i+1)+': أضف معتمدًا.');else if(l.users.length&&!l.profs.length&&!l.mgr&&(l.mode!=='any'?l.users.some(u=>seen[u]):l.users.every(u=>seen[u])))e.push('المرحلة '+(i+1)+': '+l.users.filter(u=>seen[u]).map(uN).join('، ')+' معتمد في مرحلة سابقة، ولا يعتمد الشخص مرحلتين.');l.users.forEach(u=>{seen[u]=1})});return e};
const mchip=(L,cur,f)=>`<div class="wch">${L.map(x=>`<button type="button" class="${cur.includes(x.code)?'on':''}" data-a="${f}" data-i="${esc(x.code)}" aria-pressed="${cur.includes(x.code)}">${esc(x.name)}</button>`).join('')||'<span class="mu">لم يُعرَّف شيء بعد</span>'}</div>`;
const editor=()=>{const k=kN(WE.kind),e=chk(),noHead=WE.levels.some(l=>l.mgr)&&!(D.depts||[]).some(d=>d.head);
 return `<div class="tb"><h2>${WE.id?'تعديل سلسلة اعتماد':'سلسلة اعتماد جديدة'}</h2><button type="button" class="b o" data-a="wfex">رجوع للسلاسل</button></div>
 <div class="sgf wfe">
 <section class="box sgs"><div class="sgs-h"><h3>المستند</h3></div><div class="wfe-g"><div><label for="weK">نوع المستند</label><select id="weK">${[...new Set(AP().kinds.map(x=>x.group))].map(g=>`<optgroup label="${esc(g)}">${AP().kinds.filter(x=>x.group===g).map(x=>`<option value="${x.kind}"${x.kind===WE.kind?' selected':''}>${esc(x.label)}</option>`).join('')}</optgroup>`).join('')}</select></div><div><label for="weN">اسم السلسلة</label><input id="weN" data-we="name" value="${esc(WE.name)}" maxlength="100" placeholder="مثال: مشتريات أكثر من 10,000"></div></div></section>
 <section class="box sgs"><div class="sgs-h"><h3>متى تنطبق؟</h3><p>اترك الشروط فارغة لتنطبق على كل المستندات. السلسلة ذات الفرع أو الإدارة تسبق العامة.</p></div>
  ${k.noAmt?'':`<div class="wfe-g"><div><label for="weMin">من ${k.unit?'عدد الأيام':'مبلغ'}</label><input id="weMin" data-we="min" type="number" min="0" value="${WE.min||''}" placeholder="0"></div><div><label for="weMax">إلى ${k.unit?'عدد الأيام':'مبلغ'}</label><input id="weMax" data-we="max" type="number" min="0" value="${WE.max||''}" placeholder="بلا حد أعلى"></div></div>`}
  ${['LV','PAY','CNT'].includes(WE.kind)?'':`<label class="wfe-l">الفروع</label>${mchip((D.projects||[]).filter(p=>p.active!==false||WE.cond.projs.includes(p.code)),WE.cond.projs,'wecp')}`}<label class="wfe-l">إدارة مقدّم الطلب</label>${mchip((D.depts||[]).filter(p=>p.active!==false||WE.cond.depts.includes(p.code)),WE.cond.depts,'wecd')}</section>
 <section class="box sgs"><div class="sgs-h"><h3>المراحل</h3>${WE.id||WE.levels.some(nA)?'':`<div class="wch">${TPL.map((t,i)=>`<button type="button" data-a="wetp" data-i="${i}">${t[0]}</button>`).join('')}</div>`}</div>
  <div class="wel">${WE.levels.map((l,i)=>`<div class="wev"><i class="wev-n">${i+1}</i><div class="wev-b"><div class="wev-h"><input id="weL${i}" data-wl="${i}" data-we="name" value="${esc(l.name)}" maxlength="60" placeholder="اسم المرحلة" aria-label="اسم المرحلة ${i+1}">${WE.levels.length>1?`<button type="button" class="b s o" data-a="weup" data-i="${i}" aria-label="تقديم المرحلة"${i?'':' disabled'}>▲</button><button type="button" class="b s o" data-a="wedn" data-i="${i}" aria-label="تأخير المرحلة"${i<WE.levels.length-1?'':' disabled'}>▼</button><button type="button" class="b s r" data-a="wedl" data-i="${i}">حذف</button>`:''}</div>
   <div class="wev-w${l.mode==='seq'?' seq':''}">${toks(l).map((s,n,a)=>`<span class="apc">${l.mode==='seq'?`<em class="weo">${n+1}</em>`:''}${svg({u:'user',p:'shield',m:'people'}[s[0]],14)}<span>${esc(tokN(s))}</span>${l.mode==='seq'?`<button type="button" data-a="weor" data-i="${i}|${n}|-1" aria-label="تقديم ${esc(tokN(s))}"${n?'':' disabled'}>▲</button><button type="button" data-a="weor" data-i="${i}|${n}|1" aria-label="تأخير ${esc(tokN(s))}"${n<a.length-1?'':' disabled'}>▼</button>`:''}<button type="button" data-a="werm" data-i="${i}|${s[0]}|${esc(s.slice(2))}" aria-label="إزالة ${esc(tokN(s))}">${svg('x',13)}</button></span>`).join('')}<button type="button" class="b s" data-a="weadd" data-i="${i}">+ معتمد</button></div>
   <div class="wev-o">${nA(l)>1?`<div class="sgm" role="radiogroup" aria-label="طريقة الموافقة">${[['any','يكفي واحد'],['all','موافقة الكل'],['seq','بالترتيب']].map(([v,t])=>`<label><input type="radio" name="wem${i}" data-wm="${i}" value="${v}"${(MJ[l.mode]?l.mode:'any')===v?' checked':''}><span>${t}</span></label>`).join('')}</div>`:''}<label class="wev-s">مهلة <input id="weS${i}" type="number" min="0" max="60" data-wl="${i}" data-we="sla" value="${l.sla||''}" placeholder="0"> يوم <small class="mu">بعدها يُنبَّه المعتمدون يوميًا</small></label>${k.ed||WE.kind==='PR'?`<label class="chk"><input type="checkbox" data-wed="${i}"${l.edit!==false?' checked':''}> يسمح للمعتمد بتعديل الطلب</label>`:''}</div>${l.mode==='seq'&&nA(l)>1?'<p class="mu weh">لا يظهر المستند للمعتمد إلا بعد اعتماد من قبله في الترتيب.</p>':''}</div></div>`).join('')}</div>
  ${WE.levels.length<6?'<button type="button" class="b o" data-a="wenl">+ مرحلة</button>':''}${noHead?'<p class="pc-note warn">اخترت «مدير الإدارة» ولم يُحدَّد مسؤول لأي إدارة بعد. حدّده من الإعدادات ← الإدارات.</p>':''}</section>
 <section class="box sgs"><div class="sgs-h"><h3>المسار</h3></div><div id="wef">${flowH(Object.assign({},WE,{min:+WE.min||0,max:+WE.max||0}),k)}</div><ul class="wfe-r"><li>لا يعتمد مقدّم المستند مستنده، ولا يعتمد الشخص مرحلتين.</li><li>المعتمد المعيّن هنا يظهر له المستند في صندوق الاعتمادات ويعتمده أيًا كانت صلاحيات دوره، ويرى هذا المستند وحده لا باقي المديول.</li><li>المستخدم المقيّد بفرع تصله مستندات فرعه فقط.</li><li>الحد المالي للدور يُطبَّق على من يعتمد المرحلة الأخيرة.</li><li>مدير النظام يستطيع الاعتماد نيابةً في أي مرحلة من «كل المعلّق»، ويُسجَّل ذلك.</li></ul></section></div>
 <div class="sg-bar" id="web"><span id="wee">${e.length?esc(e[0]):WE.active?'جاهزة للحفظ':'جاهزة للحفظ (موقوفة)'}</span><label class="swt"><input type="checkbox" role="switch" id="weA"${WE.active?' checked':''}><i></i><span data-on="فعّالة" data-off="موقوفة"></span></label><button type="button" class="b g" data-a="wesv">حفظ</button></div>`};
const live=()=>{const m=$('#wee'),w=$('#wef'),c=chk();if(m)m.textContent=c[0]||(WE.active?'جاهزة للحفظ':'جاهزة للحفظ (موقوفة)');if(w)w.innerHTML=flowH(Object.assign({},WE,{min:+WE.min||0,max:+WE.max||0}),kN(WE.kind))};
const wd=()=>{WE.dirty=1},wr=()=>{wd();const y=scrollY;rr();scrollTo(0,y)};
document.addEventListener('input',e=>{const x=e.target;if(!WE||!x.dataset||!x.dataset.we)return;const o=x.dataset.wl!==undefined?WE.levels[+x.dataset.wl]:WE;if(!o)return;o[x.dataset.we]=x.type==='number'?+x.value||0:x.value;wd();live()});
document.addEventListener('change',e=>{const x=e.target;if(!WE)return;if(x.id==='weK'){WE.kind=x.value;if(kN(x.value).noAmt){WE.min=0;WE.max=0}wr()}if(x.id==='weA'){WE.active=x.checked;wr()}if(x.dataset&&x.dataset.wed!==undefined){WE.levels[+x.dataset.wed].edit=x.checked;wd()}if(x.dataset&&x.dataset.wm!==undefined){const l=WE.levels[+x.dataset.wm];l.mode=x.value;if(x.value==='seq')l.ord=toks(l);wr()}});
const tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1)};
A.wecp=v=>{tog(WE.cond.projs,v);wr()};A.wecd=v=>{tog(WE.cond.depts,v);wr()};
A.wetp=i=>{WE.levels=TPL[+i][1]();wr()};A.wenl=()=>{WE.levels.push(NEWL());wr()};A.wedl=i=>{WE.levels.splice(+i,1);wr()};
A.weup=i=>{i=+i;const L=WE.levels;[L[i-1],L[i]]=[L[i],L[i-1]];wr()};A.wedn=i=>A.weup(+i+1);
A.weor=i=>{const [n,p,d]=i.split('|').map(Number),l=WE.levels[n],o=toks(l),q=p+d;if(q<0||q>=o.length)return;[o[p],o[q]]=[o[q],o[p]];l.ord=o;wr()};
A.werm=i=>{const [n,k,...v]=i.split('|'),l=WE.levels[+n];if(k==='m')l.mgr=false;else tog(k==='u'?l.users:l.profs,v.join('|'));wr()};
A.weadd=i=>{const l=WE.levels[+i],U=(D.users||[]).filter(u=>u.active!==false),Pf=(D.profiles||[]).filter(p=>p.active);
  const nrm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase();
  const draw=q=>{const m=s=>!q||nrm(s).includes(nrm(q)),r=(k,v,t,s,on,ic)=>`<button type="button" class="mn-i${on?' on':''}" data-w="${k}|${esc(v)}" aria-pressed="${on}">${svg(on?'check':ic,18)}<span>${esc(t)}<small>${esc(s)}</small></span></button>`;
   const a=m('مدير إدارة مقدم الطلب')?'<div class="mn-g">حسب مقدّم الطلب</div>'+r('m','','مدير إدارة مقدّم الطلب','يتغير حسب إدارة من أنشأ المستند',l.mgr,'people'):'',b=U.filter(u=>m(u.name+' '+u.username)).map(u=>r('u',u.username,u.name,u.role==='admin'?'مدير النظام':u.profName||'بلا دور',l.users.includes(u.username),'user')).join(''),c=Pf.filter(p=>m(p.name)).map(p=>r('p',p.id,p.name,'كل من له هذا الدور',l.profs.includes(p.id),'shield')).join('');
   return a+(b?'<div class="mn-g">أشخاص</div>'+b:'')+(c?'<div class="mn-g">أدوار</div>'+c:'')||'<p class="mu" style="padding:14px">لا توجد نتائج</p>'};
  let q0='';const w=sheet({title:'معتمدو المرحلة '+(+i+1),search:'بحث باسم أو دور',html:draw(''),onSearch:(q,b)=>{q0=q;b.innerHTML=draw(q)},onClose:wr});
  w.querySelector('.sht-b').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;e.stopPropagation();const [k,...v]=b.dataset.w.split('|');if(k==='m')l.mgr=!l.mgr;else tog(k==='u'?l.users:l.profs,v.join('|'));const bx=w.querySelector('.sht-b'),y=bx.scrollTop;bx.innerHTML=draw(q0);bx.scrollTop=y}};
A.wesv=async()=>{const e=chk();if(e.length){toast(e[0],1);return}const d={id:WE.id||undefined,kind:WE.kind,name:WE.name.trim(),min:+WE.min||0,max:+WE.max||0,active:WE.active,cond:WE.cond,levels:WE.levels.map((l,i)=>({name:l.name.trim()||'المرحلة '+(i+1),users:l.users,profs:l.profs,mgr:l.mgr,mode:l.mode,sla:+l.sla||0,ord:toks(l),edit:l.edit!==false}))};
  const j=await run('saveWf',d,'تم حفظ السلسلة');if(j!==false&&j!==undefined){WE=null;ST.T=null;rr()}};
/* تجربة سلسلة */
A.wfsim=()=>{const K=AP().kinds,w=sheet({title:'من سيعتمد هذا المستند؟',cls:'sht-ask',html:`<div class="wfe-g"><div><label>نوع المستند</label><select data-s="kind">${K.map(k=>`<option value="${k.kind}">${esc(k.label)}</option>`).join('')}</select></div><div><label>القيمة</label><input data-s="amount" type="number" min="0" value="1000"></div><div><label>مقدّم الطلب</label><select data-s="by"><option value="">أي شخص</option>${(D.users||[]).filter(u=>u.active!==false).map(u=>`<option value="${esc(u.username)}">${esc(u.name)}</option>`).join('')}</select></div><div><label>الفرع</label><select data-s="proj"><option value="">بدون فرع</option>${(D.projects||[]).map(p=>`<option value="${esc(p.code)}">${esc(p.name)}</option>`).join('')}</select></div></div><div class="sht-a"><button type="button" class="b g">اعرض المسار</button></div><div class="wfs"></div>`});
  w.querySelector('.sht-a .b').onclick=async e=>{e.stopPropagation();const o={};w.querySelectorAll('[data-s]').forEach(x=>{o[x.dataset.s]=x.value});const r=w.querySelector('.wfs');r.innerHTML='<p class="mu">جارٍ الحساب…</p>';
   try{const j=await api('wfSim',o);r.innerHTML=j.rule?`<p><b>تنطبق سلسلة «${esc(j.rule.name)}»</b></p>`+apFlow(j.levels.map(l=>({name:l.name,all:l.all,seq:l.seq,who:l.who,done:[]})),0):'<p><b>لا توجد سلسلة تنطبق.</b> '+(kN(o.kind).req?'يُنفَّذ فورًا بلا اعتماد.':'يُعتمد بخطوة واحدة حسب صلاحيات المديول.')+'</p>'}catch(x){r.innerHTML='<p>'+esc(x.message)+'</p>'}}};

/* ---------- التفويض ---------- */
const dst=x=>!x.active?'موقوف':x.end<today()?'منتهي':x.start>today()?'قادم':'ساري';
V.ap_dl=()=>{const W=AP().deleg.slice().sort((a,b)=>(dst(b)==='ساري')-(dst(a)==='ساري')||(a.start<b.start?1:-1)),me=D.user.username;
  return `<div class="tb"><h2>التفويض</h2><button type="button" class="b g" data-a="ndl" data-i="">+ تفويض</button></div><p class="sg-sub">من تفوّضه يرى ما ينتظر قرارك ويعتمد نيابةً عنك خلال الفترة، ويظهر ذلك في سجل المستند.</p>
  <div class="box">${W.length?tbl(['من','إلى','من تاريخ','إلى تاريخ','ملاحظة','الحالة',''],W.map(x=>[esc(uN(x.from)),esc(uN(x.to)),esc(x.start),esc(x.end),esc(x.note||''),st(dst(x)),adm()||x.from===me?btn('ndl',x.id,'تعديل','o')+(dst(x)==='ساري'?btn('dlend',x.id,'إنهاء الآن','o'):'')+btn('xdl',x.id,'حذف','r'):''])):'<div class="apx-e"><b>لا توجد تفويضات</b></div>'}</div>`};
A.ndl=i=>{const x=i?AP().deleg.find(r=>r.id==i):{start:today(),end:today(),active:true};if(!x)return;const P=AP().people,op=P.map(p=>[p.u,p.n]);
  mdl(i?'تعديل تفويض':'تفويض جديد',(adm()?sel('المفوِّض','from',op,x.from||D.user.username):'')+sel('المفوَّض إليه','to',[['','— اختر —']].concat(op.filter(p=>adm()||p[0]!==D.user.username)),x.to||'')+fld('من تاريخ','start',x.start,'date')+fld('إلى تاريخ','end',x.end,'date')+sel('الحالة','active',[['true','ساري'],['false','موقوف']],String(x.active!==false))+fld('ملاحظة','note',x.note||'','text','full'),
   ()=>{const o=rd();if(!o.to){toast('اختر المفوَّض إليه',1);return false}if(o.end<o.start){toast('تاريخ النهاية قبل البداية',1);return false}if(i)o.id=i;return run('saveDeleg',o,'تم حفظ التفويض')})};
A.dlend=i=>{const x=AP().deleg.find(r=>r.id==i);if(x&&confirm('إنهاء هذا التفويض الآن؟'))run('saveDeleg',Object.assign({},x,{active:false}),'انتهى التفويض')};
A.xdl=i=>{if(confirm('حذف التفويض؟'))run('delDeleg',{id:i},'تم الحذف')};

/* ---------- سجل القرارات ---------- */
const HF={kind:'',st:''};
V.ap_hist=()=>{if(!ST.H&&!ST.hl){ST.hl=1;api('wfRuns').then(j=>{ST.H=j;ST.hl=0;rr()}).catch(e=>{ST.hl=0;ST.H={list:[],err:e.message};rr()})}
  if(!ST.H)return '<div class="tb"><h2>سجل القرارات</h2></div><div class="box ldbx"><span>جارٍ التحميل…</span></div>';
  const A0=ST.H.list,K=[...new Set(A0.map(r=>r.kind))],S0=[...new Set(A0.map(r=>r.st))],L=A0.filter(r=>(!HF.kind||r.kind===HF.kind)&&(!HF.st||r.st===HF.st));
  const fin=A0.filter(r=>r.st==='مكتمل'&&r.steps.length),hr=fin.map(r=>(Date.parse(r.end)-Date.parse(r.at))/36e5).filter(x=>x>=0),av=hr.length?hr.reduce((a,b)=>a+b,0)/hr.length:0,rj=A0.filter(r=>r.st==='مرفوض').length,dn=fin.length+rj;
  return `<div class="tb"><h2>سجل القرارات</h2><select id="hfk" aria-label="النوع"><option value="">كل الأنواع</option>${K.map(k=>`<option value="${k}"${k===HF.kind?' selected':''}>${esc(kN(k).label)}</option>`).join('')}</select><select id="hfs" aria-label="الحالة"><option value="">كل الحالات</option>${S0.map(k=>`<option${k===HF.st?' selected':''}>${esc(k)}</option>`).join('')}</select><button type="button" class="b o" data-a="hfre">تحديث</button></div>
  ${dn?`<div class="cards"><div class="card"><small>قرارات مكتملة</small><h2>${dn}</h2></div><div class="card"><small>متوسط زمن الاعتماد</small><h2>${av<1?'أقل من ساعة':av<48?Math.round(av)+' ساعة':Math.round(av/24)+' يوم'}</h2></div><div class="card"><small>نسبة الرفض</small><h2>${Math.round(rj/dn*100)}%</h2></div></div>`:''}
  ${histT(L)||'<div class="box apx-e"><b>لا توجد قرارات مسجلة</b></div>'}`};
A.hfre=()=>{ST.H=null;rr()};
document.addEventListener('change',e=>{if(e.target.id==='hfk'){HF.kind=e.target.value;rr()}if(e.target.id==='hfs'){HF.st=e.target.value;rr()}});

/* ---------- شاشات المديولات: زر الاعتماد يظهر لمعتمد المرحلة الحالية فقط ---------- */
const BM={pst:'JE|REC|PAYV',rjj:'JE|REC|PAYV',lva:'LV',lvr:'LV',rok:'REQ',rrj:'REQ',cok:'CNT',crj:'CNT',apm:'MO',iad:'ADV',pya:'PAY',ok:'PR',rj:'PR',ppi:'PINV',psi:'SINV',issp:'ISS',tsd:'TRF',cuok:'CUR|CUT|CUS',curj:'CUR|CUT|CUS',culi:'ADV'};
/* الشاشة ← أنواع مستنداتها: من عليه الدور يجد زر القرار في صف المستند نفسه حتى لو لم يكن دوره في المديول معتمدًا */
const VK={p_pr:'PR',p_po:'PO',p_inv:'PINV',s_inv:'SINV',s_ord:'ORD',i_req:'REQ',i_cnt:'CNT',i_iss:'ISS',i_trf:'TRF',m_mo:'MO',c_je:'JE|REC|PAYV',c_vch:'REC|PAYV|JE',c_adv:'ADV',c_cr:'CUR',c_ct:'CUT',c_cs:'CUS',h_lv:'LV',h_pay:'PAY'};
const addGo=()=>{const P=D.ap;if(!P||!VK[view]||!D.user||D.user.role==='admin')return;const V0=document.getElementById('v');if(!V0)return;const ks=VK[view].split('|');
  (P.mineDocs||[]).forEach(d=>{const [k,id]=d.split('|');if(!ks.includes(k))return;const b=[...V0.querySelectorAll('td button[data-a]')].find(x=>String(x.dataset.i||'').split('|')[0]===id);const td=b&&b.closest('td');if(!td||td.querySelector('[data-a="apgo"]')||[...td.querySelectorAll('button[data-a]')].some(x=>BM[x.dataset.a]||(x.dataset.a==='adv'&&/معتمد$/.test(x.dataset.i))||(x.dataset.a==='ogo'&&/مؤكد$/.test(x.dataset.i))))return;
    const n=document.createElement('button');n.className='b s g';n.dataset.a='apgo';n.dataset.i=d;n.textContent='راجع واعتمد';td.insertBefore(n,td.firstChild)})};
let hq=0;
const RJ=new Set(['rjj','lvr','rrj','crj','rj','curj']);
const hideAp=()=>{hq=0;try{addGo()}catch(e){}const P=D.ap;if(!P||!D.user||!(P.chain||[]).length)return;const am=D.user.role==='admin';
  const ch=new Set(P.chain),mn=new Set(P.mineDocs||[]);
  document.querySelectorAll('button[data-a]').forEach(b=>{let ks=BM[b.dataset.a],id=b.dataset.i||'';
    if(b.dataset.a==='adv'){const [d,to]=id.split('|');if(to!=='معتمد')return;ks='PO';id=d}
    if(b.dataset.a==='ogo'){const [d,to]=id.split('|');if(to!=='مؤكد')return;ks='ORD';id=d}
    if(!ks)return;const k=ks.split('|').find(z=>ch.has(z+'|'+id));
    if(k&&!mn.has(k+'|'+id)&&am){if(RJ.has(b.dataset.a))return;/* ليس دوره: يفتح المستند وفيه تنبيه الاعتماد نيابةً */const n=document.createElement('button');n.type='button';n.className=b.className;n.dataset.a='apgo';n.dataset.i=k+'|'+id;n.textContent='اعتماد نيابةً';b.replaceWith(n);return}
    if(k&&!mn.has(k+'|'+id)){const sp=document.createElement('small');sp.className='mu';sp.textContent='بانتظار المعتمد';b.replaceWith(sp)}})};
new MutationObserver(()=>{if(!hq){hq=1;requestAnimationFrame(hideAp)}}).observe(document.body,{childList:true,subtree:true});

/* الواجهة الجديدة مع نسخة خادم أقدم: تنبيه واضح لمدير النظام بدل شاشات لا تعمل */
let OLDW=0;{const o=window.render;window.render=function(){const r=o.apply(this,arguments);if(!OLDW&&D.user&&D.ap&&!D.ap.people&&adm()&&!dlg.open){OLDW=1;setTimeout(()=>sheet({title:'ملفات Apps Script لم تُحدَّث',html:'<p style="margin:4px 8px 14px;line-height:1.9">الواجهة أحدث من ملفات الخادم، فلن تعمل الاعتمادات والاستيراد والإعدادات بالكامل. انسخ ملفات <b>.gs</b> المعدلة ثم انشر إصدارًا جديدًا: Deploy ← Manage deployments ← Edit ← New version.</p>'}),600)}return r}}

const css=document.createElement('style');css.id='ap-css';css.textContent=`
.tag{display:inline-block;background:var(--s);color:var(--t);border-radius:var(--rb);padding:1px 10px;margin:1px}
.apf{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:0}.apf li{display:grid;grid-template-columns:30px 1fr;gap:12px;padding-bottom:16px;position:relative}.apf li:not(:last-child)::before{content:'';position:absolute;inset-inline-start:14px;top:30px;bottom:0;width:2px;background:var(--l)}.apf i{width:30px;height:30px;border-radius:50%;background:var(--s);color:var(--m);display:grid;place-items:center;font-style:normal;font-weight:600;font-size:13px}.apf .ok i{background:var(--mint);color:var(--ink)}.apf .ok::before{background:var(--mint)!important}.apf .cur i{background:var(--a);color:var(--ak,var(--ink))}.apf .bad i{background:var(--coral2);color:var(--cor-t)}.apf b{display:block;font-weight:600;padding-top:3px}.apf small{display:block;color:var(--m);font-size:12.5px;line-height:1.7}
.apx-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}.apx-f input[type=search]{flex:1 1 220px;max-width:340px}.apx-f select{width:auto;min-width:150px}
.apl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:14px}.apl>.apx-e{grid-column:1/-1}
.apx{background:var(--c);border-radius:var(--r);padding:18px;display:flex;flex-direction:column;gap:14px;min-width:0}.apx.late{box-shadow:inset 0 0 0 2px var(--coral)}
.apx-h{display:flex;align-items:center;gap:12px;min-width:0}.apx-c{display:grid;place-items:center;min-width:32px;min-height:40px;cursor:pointer}.apx-c input{width:20px;height:20px}.apx-i{flex:none;width:42px;height:42px;border-radius:var(--ri);background:var(--mint2);color:var(--pt);display:grid;place-items:center}.apx-t{flex:1;min-width:0}.apx-t b{display:block;font-weight:600;overflow-wrap:anywhere}.apx-t small,.apx-m small{color:var(--m);font-size:12.5px}.apx-m{text-align:end;flex:none}.apx-m b{display:block;font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}.apx-m small.late{color:var(--cor-t);font-weight:600}
.apx-s{display:flex;flex-wrap:wrap;gap:6px}.apx-s span{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:var(--rb);background:var(--s);font-size:12.5px;color:var(--m)}.apx-s .ok{background:var(--mint2);color:var(--t)}.apx-s .cur{background:var(--a);color:var(--ak,var(--ink));font-weight:600}
.apx-w{margin:-6px 0 0}.apn{color:var(--t)!important;font-weight:600}.apx .pc-note{margin:0}.apd-e{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}.weo{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--p);color:var(--pk,#fff);font-style:normal;font-size:12px;font-weight:600}.wev-w.seq{flex-direction:column;align-items:stretch}.wev-w.seq .apc{padding-block:7px}.wev-w.seq .apc>span{flex:1}.wev-w.seq>.b{align-self:flex-start}.apc button[disabled]{opacity:.3;cursor:default}.weh{margin:0;font-size:13px}.apx-ret{margin:0;padding:12px 14px;border-radius:var(--rt);background:var(--sun2);line-height:1.7}.apx-ret b{font-weight:600}
.apx-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.apx-a .b{margin:0;min-height:38px;padding-inline:16px}.apx-a .b.g,.apd-a .b.g{background:var(--a);color:var(--ak,var(--ink))}
.apx-e{display:grid;place-items:center;gap:10px;padding:46px 20px!important;text-align:center;color:var(--m)}.apx-e b{color:var(--t);font-weight:600}.apx-e .ic{color:var(--ok)}
.apd-f{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.apd-f>div{background:var(--s);border-radius:var(--rt);padding:12px 16px;min-width:0}.apd-f small{display:block;color:var(--m);font-size:12.5px}.apd-f b{font-weight:600;overflow-wrap:anywhere}.apd-f .hi{background:var(--a);color:var(--ak,var(--ink))}.apd-f .hi small{color:inherit}.apd-t{margin-top:16px;overflow-x:auto}.apd-a{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:-1px;z-index:4;background:var(--c);padding:10px 0;margin:0!important}.apd-a .b{min-height:44px;padding-inline:22px;font-size:14.5px;margin:0}
.apb{margin:4px 18px;padding:0;line-height:1.9}
.sht-ask .sht-b{padding:6px 20px 20px;gap:8px}.sht-ask label{font-size:13px;color:var(--m)}.sht-ask textarea,.sht-ask .wfe-g :is(input,select){width:100%;box-sizing:border-box;background-color:var(--s)}.sht-a{display:flex;gap:8px;margin-top:8px}.sht-a .b{flex:1;min-height:48px}
.wfg{margin-bottom:22px}.wfg>h3{margin:0 0 10px;font-size:15px;font-weight:600;color:var(--m)}.wfk{margin-bottom:10px!important;padding:16px 20px}.wfk-h{display:flex;align-items:center;gap:12px}.wfk-h>b{font-weight:600;font-size:15px}.wfk-h>.mu{flex:1}
.wfr{border-top:1px solid var(--l);margin-top:12px;padding-top:14px}.wfr.off .wff{opacity:.55}.wfr-h{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:10px}.wfr-h>b{font-weight:600}.wfr-b{margin-inline-start:auto;display:flex;flex-wrap:wrap}
.wff{display:flex;flex-wrap:wrap;align-items:stretch;gap:6px}.wfn{display:flex;flex-direction:column;justify-content:center;gap:2px;padding:10px 16px;border-radius:var(--rt);background:var(--mint2);max-width:260px;min-width:0}.wfn b{font-weight:600;font-size:13.5px}.wfn small{color:color-mix(in srgb,var(--t) 78%,transparent);font-size:12.5px;line-height:1.6}.wfn em{font-style:normal;font-size:12px;font-weight:500;color:var(--pt)}.wfn.s{background:var(--s);flex-direction:row;align-items:center;gap:8px}.wfn.e{background:var(--side);color:#fff;flex-direction:row;align-items:center;gap:8px}.wfa{display:grid;place-items:center;color:var(--m)}
.wfe-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;margin-top:6px}.wfe-g label,.wfe-l{display:block;font-size:13px;color:var(--m);margin-bottom:6px}.wfe-l{margin-top:16px}.wfe-g :is(input,select,.ss){width:100%!important}
.wch{display:flex;flex-wrap:wrap;gap:6px}.wch button{border:0;border-radius:var(--rb);background:var(--s);color:var(--t);font:inherit;font-size:13.5px;min-height:38px;padding:0 15px;cursor:pointer}.wch button.on{background:var(--btn);color:var(--btt)}.wch button:focus-visible{outline:2.5px solid var(--p);outline-offset:2px}
.wel{display:grid;margin:12px 0}.wev{display:grid;grid-template-columns:36px 1fr;gap:14px;position:relative;padding-bottom:16px}.wev:not(:last-child)::before{content:'';position:absolute;inset-inline-start:17px;top:40px;bottom:0;width:2px;background:var(--l)}.wev-n{width:36px;height:36px;border-radius:50%;background:var(--p);color:var(--pk,#fff);display:grid;place-items:center;font-style:normal;font-weight:600}.wev-b{background:var(--s);border-radius:var(--rt);padding:14px 16px;display:grid;gap:12px;min-width:0}.wev-h{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.wev-h input{flex:1 1 180px;min-width:0;background-color:var(--c)!important}
.wev-w{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.apc{display:inline-flex;align-items:center;gap:7px;background:var(--c);border-radius:var(--rb);padding:5px 14px;padding-inline-end:5px;font-size:13.5px}.apc button{width:28px;height:28px;border:0;border-radius:50%;background:none;color:var(--m);cursor:pointer;display:grid;place-items:center}.apc button:hover{background:var(--coral2);color:var(--cor-t)}
.wev-o{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center}.wev-o .sgm span{background:var(--c)}.wev-o .sgm input:checked+span{background:var(--btn)}.wev-s{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}.wev-s input{width:76px!important;background-color:var(--c)!important}
.wfe-r{margin:16px 0 0;padding-inline-start:20px;color:var(--m);font-size:13px;line-height:1.9}.sg-bar .swt span::before{color:#fff!important}
@media(max-width:760px){.apx{padding:16px}.apx-a .b{flex:1 1 auto;min-height:44px}.apx-f select{flex:1 1 40%;min-width:0}.apx-f input[type=search]{flex-basis:100%;max-width:none}.wfe-g{grid-template-columns:minmax(0,1fr)}.wff{flex-direction:column;align-items:stretch}.wfn{max-width:none}.wfa .ic{transform:rotate(-90deg)}.wfr-b{margin-inline-start:0;width:100%}.wfr-b .b{flex:1 1 auto}.wev{grid-template-columns:1fr}.wev:not(:last-child)::before{display:none}.wev-n{position:absolute;top:-8px;inset-inline-start:-6px;width:28px;height:28px;font-size:13px;z-index:1}.apd-f{grid-template-columns:repeat(2,minmax(0,1fr))}.apd-a .b{flex:1 1 40%}}
`;document.head.appendChild(css);
})();
