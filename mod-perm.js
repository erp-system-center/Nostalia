/* =====================================================================
   mod-perm.js — صلاحيات الدور
   • شاشة «صلاحيات الدور»: كل المديولات والشاشات والخيارات في صفحة واحدة، بتفعيل أو إلغاء لكل خيار أو شاشة أو نوع أو مديول أو الكل.
     تُرسم من سجل الخادم (Perms.gs ← permMap)، فأي خيار جديد يُضاف للنظام يظهر فيها تلقائيًا.
   • PM.state / PM.compile: نموذج واحد لحالة الدور تستخدمه هذه الشاشة ومصمم الشاشات (mod-ui.js)، فلا يختلف أحدهما عن الآخر.
   • PM.gate: يخفي عن المستخدم أي زر يرفضه الخادم لدوره (D.user.noApi)، فلا يضغط زرًا ثم يُرفض.
   ===================================================================== */
(()=>{
'use strict';
/* ---------- زر الواجهة ← إجراءات الخادم التي ينفذها ---------- */
const MULTI={saveJE:['c_je','c_vch'],postJE:['c_je','c_vch'],rejectJE:['c_je','c_vch'],reverseJE:['c_je','c_vch'],delJE:['c_je','c_vch'],editPostedJE:['c_je','c_vch'],reverseDoc:['i_grn','i_iss','i_cnt','i_wh'],impRun:['i_imp','i_upd'],payPO:['c_ap','p_po'],saveCus:['c_cr','c_ct','c_cs'],decideCus:['c_cr','c_ct','c_cs'],delCus:['c_cr','c_ct','c_cs'],undoCus:['c_cr','c_ct','c_cs'],payCus:['c_cr','c_ct'],adoptAdv:['c_adv','c_cl']};
const JEA=['saveJE','postJE','rejectJE','reverseJE','delJE','editPostedJE'];
/* أزرار ينفذها كود لا يظهر اسم إجرائه في نص المعالج، أو يتغير إجراؤها حسب السجل */
const BTN={npl0:['savePl'],cpl:['savePl'],nsvs:['saveSvc'],nsvp:['saveSvcP'],dsvs:['delSvc'],dsvp:['delSvcP'],nbm:['saveBom'],reccp:['saveBom'],pys:['savePay'],impGo:['impRun'],impCont:['impRun'],
 bkV:['saveJE'],bkV2:['saveJE'],nct:['saveContract'],mstGo:['mstExport'],impXp:['mstExport'],rosi:['reopenSinv'],ropi:['reopenPinv'],pyo:['reopenPay'],issr:['reopenIss'],njp:['editPostedJE'],nje:['saveJE'],xmo:['cancelMO'],
 api1:[],apr1:[],apb1:[],apgo:[],apv:[],apw:[],aped:[],aprt:[],apsg:[], // قرارات صندوق الاعتمادات: يحكمها الخادم حسب السلسلة
 cunw:['saveCus'],cue:['saveCus'],cun:['saveCus'],cups:['postCus'],curt:['routeCus'],cv:['savePO'],
 chsend:['noteAdd'],chdel:['noteDel'],attRm:['delAttach'],
 bkGo:i=>{const o=typeof BULK!=='undefined'&&BULK[i];return o&&o.act?[o.act]:[]},
 nitm:i=>[i?'editItem':'saveItem'],diss:i=>i?['saveIss']:['saveIss','postIssue'],
 adv:i=>{const t=String(i||'').split('|')[1];return[t==='معتمد'?'approvePO':t==='ملغي'?'cancelPO':'advancePO']}};
const BTAB={bkV:'c_vch',bkV2:'c_vch',nvc:'c_vch'};
const ro=a=>/^(ping|pub|bootstrap)$/.test(a)||(typeof LD_READ!=='undefined'&&LD_READ.test(a))||/(Dash|Cats|Inbox|Runs)$/.test(a)||/^(att|note)List$/.test(a);
const memo={};
const apisOf=(name,seen=new Set(),d=0)=>{const out=new Set();if(seen.has(name)||d>3||typeof A[name]!=='function')return out;seen.add(name);
  const src=String(A[name]),re=/\b(?:run|api|rapi|mut)\(\s*['"]([A-Za-z0-9_]+)['"]/g;let m;while((m=re.exec(src)))out.add(m[1]);
  const re2=/\bA\.([A-Za-z0-9_]+)\(/g;while((m=re2.exec(src)))apisOf(m[1],seen,d+1).forEach(x=>out.add(x));return out};
const apis=(n,i)=>{const b=Object.prototype.hasOwnProperty.call(BTN,n)?BTN[n]:null;if(b)return typeof b==='function'?b(i):b;return memo[n]||(memo[n]=[...apisOf(n)])};
const jeTab=i=>{const j=i&&((D.acc||{}).je||[]).find(x=>x.id==i);return j?(/^(REV-)?(REC|PAYV)$/.test(String(j.type))?'c_vch':'c_je'):''};
const tabsFor=(a,n,i,v)=>{const T=MULTI[a];if(!T)return null;const t=BTAB[n]||(JEA.includes(a)&&jeTab(i))||(T.includes(v)?v:'');return t?[t]:T};
const label=e=>((e.textContent||'')+' '+(e.title||'')).replace(/\s+/g,' ');
/* أزرار التصدير والطباعة العامة تُعرف من عنوانها، فتشمل أي زر جديد */
const genOf=(e,L)=>{const v=typeof view==='string'?view:'';if(L.some(a=>!ro(a))||/^i_(imp|upd)$/.test(v)||e.dataset.a==='bimp')return '';const t=label(e);
  return /Excel|إكسل|CSV/i.test(t)?'uiXls':/طباعة|PDF/i.test(t)&&!/عرض/.test(t)?'uiPrint':''};
let NA=null,DT={},DC={};
const denySync=()=>{const L=D.user&&D.user.noApi||[];if(NA===L)return;NA=L;DT={};DC={};L.forEach(k=>{const p=k.split('|');(DT[p[1]]=DT[p[1]]||[]).push(p[0])})};
const apiOff=(a,n,i,v)=>{const d=DT[a];if(!d)return false;const T=tabsFor(a,n,i,v);return T?T.every(t=>d.includes(t)):true};
const btnOff=e=>{if(!D.user||D.user.role==='admin')return false;denySync();if(!NA.length)return false;
  const n=e.dataset.a,i=e.dataset.i||'',v=typeof view==='string'?view:'';if(!n)return false;
  const L=apis(n,i);
  const g=genOf(e,L);if(g&&DT[g])return true;
  if(!L.length)return false;
  const w=L.filter(a=>!ro(a)),X=w.length?w:L;
  return X.every(a=>apiOff(a,n,i,v))};
window.btnOff=btnOff;
const gate=root=>{if(!root||!D.user||D.user.role==='admin')return;denySync();if(!NA.length)return;
  root.querySelectorAll('[data-a]').forEach(e=>{if(btnOff(e))e.remove()});
  root.querySelectorAll('input.bk').forEach(e=>{const k=e.dataset.bk||((String(e.getAttribute('onclick')||'').match(/bkAll\('(\w+)'/)||[])[1]);if(k&&BTN.bkGo(k).length&&apiOff(BTN.bkGo(k)[0],'bkGo','',typeof view==='string'?view:''))e.remove()})};

/* ---------- نموذج حالة الدور ---------- */
let MAP=null,OPT={},TABM={},ORD={};
const load0=async f=>{if(MAP&&!f)return MAP;MAP=await api('permMap',{});OPT={};TABM={};
  Object.keys(MAP.tabs).forEach(m=>MAP.tabs[m]=MAP.tabs[m].filter(t=>!MAP.admTabs.includes(t)));
  Object.entries(MAP.tabs).forEach(([m,L])=>L.forEach(t=>{TABM[t]=m}));
  Object.entries(MAP.reg).forEach(([t,L])=>L.forEach(o=>{OPT[t+'|'+o.a]=o}));
  /* ترتيب المستويات من الأقل صلاحية للأعلى */
  Object.entries(MAP.levels).forEach(([m,L])=>{const c=r=>Object.values(OPT).filter(o=>!o.g&&lvOk({[m]:r},o.lv)).length*10+(MAP.tabs[m]||[]).filter(t=>tabOk({[m]:r},t)).length;ORD[m]=L.slice().sort((a,b)=>c(a)-c(b))});
  return MAP};
const lvOk=(lv,s)=>!s||s.split('&').every(p=>p.split(';').some(x=>{const[m,L]=x.split(':'),r=lv[m];return !!r&&r!=='none'&&(L==='*'||L.split(',').includes(r))}));
const miss=(lv,s)=>s?s.split('&').filter(p=>!lvOk(lv,p)).length:0; /* كم شرطًا ناقصًا (خيار قد يحتاج مستوى في مديولين) */
const tabOk=(lv,t)=>{const m=TABM[t];if(m==='ap'||m==='gen')return true;const r=lv[m];if(!r||r==='none')return false;const s=MAP.tabLv[t];return !s||(s.includes(':')?lvOk(lv,s):s.split(',').includes(r))};
const opts=t=>MAP.reg[t]||[];
const NOLV=['ap','gen'];
const state=p=>{const z=MAP.pr[p.id]||{on:[],see:[]},S={id:p.id,p,name:p.name,lv:{},see:new Set(z.see),on:new Set(),sens:new Set((p.ui&&p.ui.sens)||[]),hide:new Set((p.ui&&p.ui.hide)||[])};
  Object.keys(MAP.levels).forEach(m=>{S.lv[m]=(p.mods&&p.mods[m])||'none'});
  ['ap_in','ap_dl','g_gen'].forEach(t=>{if((p.tabs||{})[t]!=='x')S.see.add(t)});
  z.on.forEach(k=>{if(S.see.has(k.split('|')[0]))S.on.add(k)});return S};
/* أقل مستوى في المديول يكفي كل المفعّل الآن */
const need=(S,m)=>{const all=[...S.on].filter(k=>OPT[k]&&OPT[k].lv.includes(m+':')),tabs=(MAP.tabs[m]||[]).filter(t=>S.see.has(t));
  const bad=lv=>all.reduce((n,k)=>n+miss(lv,OPT[k].lv),0)+tabs.filter(t=>!tabOk(lv,t)).length;
  if(!bad(S.lv))return S.lv[m];
  let best=S.lv[m],n=bad(S.lv);(ORD[m]||[]).forEach(r=>{const b=bad({...S.lv,[m]:r});if(b<n){n=b;best=r}});return best};
const LN=(m,r)=>((typeof MODR!=='undefined'&&MODR[m]||{})[r]||r).replace(/\s*\(.*\)$/,'');
const fit=(S,ms)=>{const msg=[];ms.forEach(m=>{const r=need(S,m);if(r!==S.lv[m]){S.lv[m]=r;msg.push('«'+MODN[m]+'» أصبح بمستوى «'+LN(m,r)+'»')}});return msg};
const modsOf=k=>{const o=OPT[k],own=TABM[k.split('|')[0]];if(!o.lv)return NOLV.includes(own)?[]:[own];const L=[...new Set(o.lv.split(/[&;]/).map(x=>x.split(':')[0]))];return L.includes(own)?[own].concat(o.lv.includes('&')?L.filter(x=>x!==own):[]):L};
const setOpt=(S,k,on)=>{const t=k.split('|')[0];if(!OPT[k])return[];if(!on){S.on.delete(k);return[]}S.on.add(k);S.see.add(t);return fit(S,modsOf(k))};
const setSee=(S,t,on)=>{if(on){S.see.add(t);const m=TABM[t];return NOLV.includes(m)?[]:fit(S,[m])}S.see.delete(t);opts(t).forEach(o=>S.on.delete(t+'|'+o.a));return[]};
/* تغيير مستوى المديول: ما يفتحه المستوى الجديد يُفعَّل، وما لا يسمح به يُغلق، وما أغلقته أنت يبقى مغلقًا */
const setLv=(S,m,r)=>{const old={...S.lv},nw={...S.lv,[m]:r};S.lv=nw;
  (MAP.tabs[m]||[]).forEach(t=>{const a=tabOk(old,t),b=tabOk(nw,t);if(!b)S.see.delete(t);else if(!a)S.see.add(t)});
  Object.keys(OPT).forEach(k=>{const o=OPT[k],t=k.split('|')[0];if(TABM[t]!==m&&!o.lv.includes(m+':'))return;
    const a=lvOk(old,o.lv)&&tabOk(old,t),b=lvOk(nw,o.lv)&&S.see.has(t);if(!b)S.on.delete(k);else if(!a&&!o.g)S.on.add(k)})};
const tabAll=(S,t,on)=>{if(!on)return setSee(S,t,false);let msg=setSee(S,t,true);const m=TABM[t];
  opts(t).forEach(o=>{S.on.add(t+'|'+o.a)});if(!NOLV.includes(m))msg=msg.concat(fit(S,[m]));
  opts(t).forEach(o=>{if(!lvOk(S.lv,o.lv))S.on.delete(t+'|'+o.a)});return msg};
const modAll=(S,m,on)=>{if(!on){(MAP.tabs[m]||[]).forEach(t=>setSee(S,t,false));if(!NOLV.includes(m))S.lv[m]='none';Object.keys(OPT).forEach(k=>{if(S.on.has(k)&&!lvOk(S.lv,OPT[k].lv))S.on.delete(k)});return}
  if(!NOLV.includes(m))S.lv[m]=ORD[m][ORD[m].length-1];
  (MAP.tabs[m]||[]).forEach(t=>{S.see.add(t);opts(t).forEach(o=>{if(lvOk(S.lv,o.lv))S.on.add(t+'|'+o.a)})})};
const allSet=(S,on)=>{Object.keys(MAP.tabs).forEach(m=>modAll(S,m,on));if(on){Object.keys(MAP.tabs).forEach(m=>modAll(S,m,true));S.hide.clear();S.sens.clear()}};
const ownKeys=(n,i,v)=>{if(!MAP)return[];const out=[];apis(n,i).filter(a=>!ro(a)).forEach(a=>{const T=tabsFor(a,n,'',v);(T||[v]).forEach(t=>{if(t===v&&OPT[t+'|'+a])out.push(t+'|'+a)})});return out};
/* حالة الشاشة ← ما يُحفظ في الدور */
const compile=S=>{const mods={},tabs={},deny={},dapi=[],grant=new Set();
  Object.keys(S.lv).forEach(m=>{const vis=(MAP.tabs[m]||[]).some(t=>S.see.has(t)),lv0={...S.lv,[m]:'none'},used=vis||[...S.on].some(k=>OPT[k]&&!lvOk(lv0,OPT[k].lv));mods[m]=used?S.lv[m]:'none'});
  S.on.forEach(k=>{if(OPT[k]&&OPT[k].g)grant.add(OPT[k].a)});
  Object.entries(MAP.tabs).forEach(([m,L])=>L.forEach(t=>{
    const O=opts(t).filter(o=>lvOk(mods,o.lv)),on=o=>S.on.has(t+'|'+o.a),off=o=>{if(!on(o)&&(!o.g||grant.has(o.a)))dapi.push(t+'|'+o.a)};
    if(m==='gen'){O.forEach(off);return}
    if(!S.see.has(t)){if(m==='ap'||tabOk(mods,t)||(mods[m]!=='none')||O.length)tabs[t]='x';return}
    const w=O.filter(o=>o.v!=='x');
    if(w.length&&!w.some(on))tabs[t]='r';
    else ['c','a','d'].forEach(v=>{const L=w.filter(o=>o.v===v);if(L.length&&!L.some(on))deny[t]=(deny[t]||'')+v;else L.forEach(off)});
    O.filter(o=>o.v==='x').forEach(off)}));
  /* زر أُخفي في تصميم الشاشات وله خيار هنا: القرار للخيار، فلا يبقى مخفيًا بعد تفعيله */
  const hide=[...S.hide].filter(k=>{if(k[0]!=='a')return true;const[v,n]=k.slice(2).split('|');return!ownKeys(n,'',v).length&&!ownKeys(n,'x',v).length});
  return {mods,tabs,deny,ui:{hide,sens:[...S.sens],denyApi:dapi,grant:[...grant],v2:1}}};
const save=async S=>{const p=(D.profiles||[]).find(x=>x.id===S.id)||S.p,c=compile(S);
  const r=await run('saveProfile',{id:p.id,name:p.name,desc:p.desc==='auto'?'':p.desc,active:p.active,limits:p.limits||{},scope:p.scope||{},...c},'تم حفظ صلاحيات الدور «'+p.name+'»');
  MAP=null;return r};
window.PM={gate,btnOff,load:load0,state,compile,save,setOpt,setSee,setLv,tabAll,modAll,allSet,ownKeys,map:()=>MAP,opt:k=>OPT[k],tabMod:t=>TABM[t],lvOk,tabOk};

/* ---------- الشاشة ---------- */
const VB=[['v','عرض'],['c','إنشاء وتعديل'],['a','اعتماد وترحيل'],['d','حذف وإلغاء'],['x','كشوف وتصدير']];
const SN={hr_pay:'الرواتب ومسيراتها',hr_id:'هوية الموظفين وبياناتهم البنكية وأرقامهم',inv_cost:'تكلفة المخزون وقيمته'};
const MT=m=>m==='gen'?'خيارات عامة لكل الشاشات':m==='ap'?'الاعتمادات':MODN[m];
const TT=t=>{if(t==='g_gen')return 'المرفقات والنقاش والتصدير والطباعة';for(const m in TABL){const x=TABL[m][1].find(z=>z[0]===t);if(x)return x[1]}return t};
let C=null;                                   /* {S, base, open:Set, q, only} */
const key=S=>JSON.stringify([Object.entries(S.lv),[...S.see].sort(),[...S.on].sort(),[...S.sens].sort(),[...S.hide].sort()]);
const dirty=()=>!!C&&key(C.S)!==C.base;
const cnt=(S,L)=>{let n=0,k=0;L.forEach(t=>{if(t!=='g_gen'){n++;if(S.see.has(t))k++}opts(t).forEach(o=>{n++;if(S.on.has(t+'|'+o.a))k++})});return[k,n]};
const box=(a,k,n,all,lbl,extra='')=>`<input type="checkbox" data-pm="${a}" data-k="${esc(k)}"${n&&n===all?' checked':''}${n&&n<all?' data-ind="1"':''} aria-label="${esc(lbl)}"${extra}>`;
const row=(S,t)=>{const O=opts(t),op=C.open.has(t),q=C.q;
  const hit=o=>q&&o.l.includes(q);
  return `<div class="pm-r${S.see.has(t)||t==='g_gen'?'':' off'}" data-t="${t}"><div class="pm-n">${O.length?`<button type="button" class="pm-x" data-a="pmx" data-i="${t}" aria-expanded="${op}" title="كل خيارات الشاشة">${svg('chev',14)}<span>${esc(TT(t))}</span></button>`:`<span class="pm-x0">${esc(TT(t))}</span>`}</div>
   ${VB.map(([v,l])=>{if(v==='v')return `<label class="pm-c">${t==='g_gen'?'<i>—</i>':box('see',t,S.see.has(t)?1:0,1,'عرض '+TT(t))}<small>${l}</small></label>`;
     const L=O.filter(o=>o.v===v),n=L.filter(o=>S.on.has(t+'|'+o.a)).length;
     return L.length?`<label class="pm-c">${box('vb',t+'|'+v,n,L.length,l+' — '+TT(t))}${n&&n<L.length?`<em>${n}/${L.length}</em>`:''}<small>${l}</small></label>`:`<span class="pm-c"><i>—</i><small>${l}</small></span>`}).join('')}
   ${op?`<div class="pm-o">${VB.slice(1).map(([v,l])=>{const L=O.filter(o=>o.v===v);return L.length?`<div><b>${l}</b>${L.map(o=>{const k=t+'|'+o.a,ok=lvOk(S.lv,o.lv);return `<label class="chk${hit(o)?' hit':''}">${box('o',k,S.on.has(k)?1:0,1,o.l)} <span>${esc(o.l)}${o.g?' <span class="pm-g">خيار خاص</span>':''}${ok||S.on.has(k)?'':' <small>يرفع مستوى المديول</small>'}</span></label>`}).join('')}</div>`:''}).join('')}</div>`:''}</div>`};
const card=(S,m)=>{const L=MAP.tabs[m],q=C.q,rows=L.filter(t=>!q||TT(t).includes(q)||MT(m).includes(q)||opts(t).some(o=>o.l.includes(q)));if(!rows.length)return '';
  const[k,n]=cnt(S,L),has=!NOLV.includes(m);
  return `<section class="box pm-m" data-m="${m}"><div class="pm-hd">${box('m',m,k,n,'كل خيارات '+MT(m))}<h3>${esc(MT(m))}</h3><span class="pm-k">${k} من ${n}</span>
    ${has?`<label class="pm-l">المستوى <select data-pm="lv" data-k="${m}"><option value="none">بدون وصول</option>${ORD[m].map(r=>`<option value="${r}"${S.lv[m]===r?' selected':''}>${esc((MODR[m]||{})[r]||r)}</option>`).join('')}</select></label>`:''}
    <span class="pm-b"><button type="button" class="b s" data-a="pmon" data-i="${m}">تفعيل الكل</button><button type="button" class="b s o" data-a="pmoff" data-i="${m}">إلغاء الكل</button></span></div>
    ${m==='ap'?'<p class="mu">صندوق الاعتمادات يظهر لمن له دور في الاعتماد. سلاسل الاعتماد وسجل القرارات لمدير النظام فقط.</p>':''}
    ${m==='imp'?'<p class="mu">يستورد ويعدّل فقط البيانات التي يسمح بها مستواه في المديول التابعة له (الأصناف من المخازن، الحسابات من الحسابات، وهكذا).</p>':''}
    ${m==='gen'?'':`<div class="pm-h"><span>الشاشة</span>${VB.map(x=>`<span>${x[1]}</span>`).join('')}</div>`}${rows.map(t=>row(S,t)).join('')}</section>`};
const page=()=>{const S=C.S,u=(D.users||[]).filter(x=>x.prof===S.id&&x.role!=='admin').length,all=Object.values(MAP.tabs).flat(),[k,n]=cnt(S,all);
  const hd=[...S.hide].length;
  return `<div class="tb"><h2>صلاحيات الدور: ${esc(S.name)}</h2><button type="button" class="b o" data-a="pmback">رجوع للأدوار</button></div>
  <div class="box pm-t"><div class="pm-t1"><input type="search" id="pmq" placeholder="ابحث عن شاشة أو خيار…" value="${esc(C.q)}" aria-label="بحث في الصلاحيات"><span class="pm-k">${k} من ${n} مفعّل${u?' — يسري على '+u+' مستخدم':''}</span></div>
   <div class="pm-t2"><button type="button" class="b g" data-a="pmall">تفعيل كل الصلاحيات</button><button type="button" class="b r" data-a="pmnone">إلغاء كل الصلاحيات</button><button type="button" class="b o" data-a="pmexp">${C.open.size?'طي الخيارات':'عرض كل الخيارات'}</button><button type="button" class="b o" data-a="pmdz">الأعمدة والكروت والحقول</button></div>
   <p class="mu">المربع المحدد = مسموح. المستوى يحدد البيانات التي يراها الدور وأقصى خيارات المديول، ويُرفع تلقائيًا إذا فعّلت خيارًا أعلى منه. الإعدادات والمستخدمون وسلاسل الاعتماد لمدير النظام فقط ولا تُمنح لدور.</p></div>
  ${Object.keys(MAP.tabs).map(m=>card(S,m)).join('')||'<div class="box mu">لا توجد خيارات تطابق البحث.</div>'}
  ${C.q?'':`<section class="box pm-m"><div class="pm-hd"><h3>بيانات حساسة</h3><span class="pm-k">إلغاء التحديد يحجبها من الخادم نفسه</span></div><div class="pm-s">${Object.keys(MAP.sens).map(g=>`<label class="chk">${box('sn',g,S.sens.has(g)?0:1,1,SN[g]||g)} <span>يرى ${esc(SN[g]||g)}</span></label>`).join('')}</div>${hd?`<p class="mu">من تصميم الشاشات: ${hd} عنصر مخفي (أعمدة وكروت وحقول وأزرار). <button type="button" class="b s o" data-a="pmhid">إظهارها كلها</button></p>`:''}</section>`}
  <div class="sg-bar" id="pmbar"${dirty()?'':' hidden'}><span>لديك تغييرات لم تُحفظ</span><button type="button" class="b o" data-a="pmrev">تراجع</button><button type="button" class="b g" data-a="pmsave">حفظ الصلاحيات</button></div>`};
const ind=v=>v.querySelectorAll('[data-ind]').forEach(e=>{e.indeterminate=true});
const paint=()=>{const v=$('#pmw');if(!v||!C)return;const f=document.activeElement&&document.activeElement.id==='pmq',pos=f?document.activeElement.selectionStart:0,sc=window.scrollY,ak=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.pm?[document.activeElement.dataset.pm,document.activeElement.dataset.k]:null;
  v.innerHTML=page();ind(v);
  if(f){const q=$('#pmq');q.focus();q.setSelectionRange(pos,pos)}else if(ak){const e=v.querySelector(`[data-pm="${ak[0]}"][data-k="${CSS.escape(ak[1])}"]`);if(e)e.focus({preventScroll:true})}
  if(Math.abs(window.scrollY-sc)>1)window.scrollTo(0,sc)};
const say=m=>{if(m&&m.length)toast([...new Set(m)].join('، '))};
const fresh=()=>{const p=(D.profiles||[]).find(x=>x.id===C.S.id);if(!p){C=null;return}C.S=state(p);C.base=key(C.S)};
{const o=V.a_prof;V.a_prof=()=>{if(!C)return o();setTimeout(()=>{const v=$('#pmw');if(v)ind(v)},0);return '<div id="pmw">'+page()+'</div>'}}
/* الخروج من الشاشة بتغييرات غير محفوظة: يبقى ما عدّلته حتى ترجع، والخروج النهائي بزر «رجوع» */
A.pmgo=async i=>{const p=(D.profiles||[]).find(x=>x.id==i);if(!p)return;try{dlg.close()}catch(e){}
  try{await load0(true)}catch(e){toast(e.message,1);return}
  C={S:state(p),open:new Set(),q:''};C.base=key(C.S);if(mod!=='adm'||view!=='a_prof'||(window.UX&&UX.home))navTo('adm','a_prof');else render();window.scrollTo(0,0)};
A.pmback=()=>{if(dirty()&&!confirm('لديك تغييرات لم تُحفظ. الخروج بدون حفظ؟'))return;C=null;render()};
A.pmx=t=>{C.open.has(t)?C.open.delete(t):C.open.add(t);paint()};
A.pmexp=()=>{if(C.open.size)C.open.clear();else Object.keys(MAP.reg).forEach(t=>C.open.add(t));paint()};
A.pmon=m=>{modAll(C.S,m,true);paint()};
A.pmoff=m=>{modAll(C.S,m,false);paint()};
A.pmall=()=>{allSet(C.S,true);paint();toast('تم تفعيل كل الخيارات، ومنها الخيارات الخاصة. اضغط «حفظ الصلاحيات» للتطبيق')};
A.pmnone=()=>{allSet(C.S,false);paint();toast('تم إلغاء كل الخيارات. اضغط «حفظ الصلاحيات» للتطبيق')};
A.pmhid=()=>{C.S.hide.clear();paint()};
A.pmrev=()=>{fresh();render()};
A.pmdz=()=>{const i=C.S.id;if(dirty()){toast('احفظ الصلاحيات أولًا ثم افتح تصميم الشاشات',1);return}C=null;A.dzgo(i)};
A.pmsave=async()=>{const b=$('#pmbar .g');if(b)b.disabled=true;try{await save(C.S);await load0(true);fresh();render()}catch(e){toast(e.message,1);if(b)b.disabled=false}};
document.addEventListener('change',e=>{const t=e.target;if(!C||!t||!t.dataset||!t.dataset.pm||!t.closest('#v'))return;const a=t.dataset.pm,k=t.dataset.k,on=t.checked,S=C.S;let m=[];
  if(a==='lv')setLv(S,k,t.value);
  else if(a==='m')modAll(S,k,on);
  else if(a==='see')m=setSee(S,k,on);
  else if(a==='o')m=setOpt(S,k,on);
  else if(a==='vb'){const[tb,v]=k.split('|');opts(tb).filter(o=>o.v===v).forEach(o=>{m=m.concat(setOpt(S,tb+'|'+o.a,on))})}
  else if(a==='sn')on?S.sens.delete(k):S.sens.add(k);
  say(m);paint()});
document.addEventListener('input',e=>{if(C&&e.target&&e.target.id==='pmq'){C.q=e.target.value.trim();paint()}});
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});

/* ---------- دليل الصلاحيات: من السجل نفسه ---------- */
const guide=()=>`${head('دليل الصلاحيات (ما يسمح به كل مستوى)')}${Object.keys(MAP.levels).map(m=>`<div class="box"><h3>مديول ${esc(MODN[m])}</h3>${tbl(['الشاشة','الخيار','النوع'].concat(ORD[m].map(r=>LN(m,r))),(MAP.tabs[m]||[]).flatMap(t=>[[esc(TT(t)),'عرض الشاشة','عرض'].concat(ORD[m].map(r=>tabOk({[m]:r},t)?'✓':'—'))].concat(opts(t).map(o=>[esc(TT(t)),esc(o.l),esc((VB.find(x=>x[0]===o.v)||[])[1]||'')].concat(ORD[m].map(r=>o.g?(lvOk({[m]:r},o.lv)?'يُمنح':'—'):lvOk({[m]:r},o.lv)?'✓':'—'))))))}</div>`).join('')}<div class="box mu">«يُمنح» = خيار خاص مغلق افتراضيًا، يفعّله مدير النظام للدور من «صلاحيات الدور». أي خيار مسموح في المستوى يمكن إغلاقه لدور بعينه من نفس الشاشة. مدير النظام يملك كل شيء.</div>`;
V.a_guide=()=>{if(MAP)return guide();load0().then(()=>{if(view==='a_guide')render()}).catch(e=>toast(e.message,1));return head('دليل الصلاحيات')+'<div class="box ldbx"><span>جارٍ التحميل…</span></div>'};

const st=document.createElement('style');st.textContent=`
.pm-t{display:grid;gap:10px}.pm-t1,.pm-t2{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.pm-t1 input{flex:1 1 260px;max-width:420px}.pm-t p{margin:0}
.pm-k{color:var(--m);font-size:13px}
#v .box.pm-m{padding:0;overflow:hidden}.pm-m>.pm-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;background:var(--s);border-bottom:1px solid var(--l)}.pm-m>.pm-hd h3{margin:0;font-size:16px}
.pm-m>p{margin:0;padding:10px 16px}.pm-l{display:flex;align-items:center;gap:8px;margin-inline-start:auto;font-size:13px;color:var(--m)}.pm-l select{width:250px}.pm-b{display:flex;gap:6px}.pm-m>.pm-hd>.pm-b:nth-child(4){margin-inline-start:auto}
.pm-h,.pm-r{display:grid;grid-template-columns:minmax(170px,1.6fr) repeat(5,minmax(84px,1fr));align-items:center;padding:0 16px}
.pm-h{color:var(--m);font-size:12.5px;padding-block:8px;border-bottom:1px solid var(--l)}.pm-h span:not(:first-child){text-align:center}
.pm-r{border-bottom:1px solid var(--l);min-height:44px}.pm-r:last-child{border-bottom:0}.pm-r.off .pm-n{color:var(--m)}
.pm-x{display:flex;align-items:center;gap:6px;background:none;border:0;color:inherit;font:inherit;padding:8px 0;cursor:pointer;text-align:start}.pm-x svg{transition:transform .15s;flex:none;color:var(--m)}.pm-x[aria-expanded=true] svg{transform:rotate(-90deg)}.pm-x0{padding-inline-start:20px}
.pm-c{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;cursor:pointer}span.pm-c{cursor:default}.pm-c i{color:var(--m);font-style:normal;opacity:.5}.pm-c em{font-style:normal;font-size:12px;color:var(--m)}.pm-c small{display:none}
.pm-m input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:var(--p);flex:none;cursor:pointer}
.pm-o{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px 22px;padding:6px 20px 14px}.pm-o b{display:block;font-size:12.5px;color:var(--m);font-weight:600;margin:4px 0}
.pm-o .chk,.pm-s .chk{display:flex;align-items:flex-start;gap:8px;margin:0;padding:5px 0;line-height:1.5}.pm-o .hit{background:color-mix(in srgb,var(--a) 35%,transparent);border-radius:6px;padding-inline:6px}.pm-o small{color:var(--m)}
.pm-g{display:inline-block;font-size:11.5px;padding:0 7px;border-radius:9px;border:1px solid color-mix(in srgb,#b26a00 50%,transparent);color:#9a5b00}
:root[data-theme=dark] .pm-g{color:#f0b45c}
.pm-s{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px;padding:10px 16px}
@media(max-width:760px){.pm-h{display:none}.pm-r{grid-template-columns:repeat(5,minmax(0,1fr));padding:6px 10px 10px}.pm-n{grid-column:1/-1}.pm-c{flex-direction:column;gap:3px;min-height:48px}.pm-c small{display:block;font-size:10.5px;color:var(--m);text-align:center;line-height:1.25}.pm-l{margin-inline-start:0;flex:1 1 100%}.pm-l select{flex:1;width:auto}.pm-m>.pm-hd{padding:10px 12px}.pm-m>.pm-hd>.pm-b:nth-child(4){margin-inline-start:0}.pm-t2 .b{flex:1 1 44%}.pm-o{padding:4px 6px 10px}}
`;document.head.appendChild(st);
})();
