/* =====================================================================
   mod-boards.js — لوحات التحكم داخل المديولات: المشتريات، المبيعات، المخازن، الإنتاج، الحسابات
   - كل الأرقام من الخادم (Dash.gs ← modDash) حسب صلاحيات المستخدم ونطاقه، لفترة يختارها ومقارنة بالفترة السابقة لها.
   - الترتيب واحد في كل لوحة: المؤشرات ← القرارات المطلوبة ← الاتجاه والتحليل ← الجداول التي يُتخذ منها القرار.
   - أي مؤشر أو عمود يُضغط يفتح الحركات التي كوّنته (modDrill)، ومنها إلى المستند نفسه.
   - الرسوم من أدوات mod-mfg.js (window.PC)، وفتح المستندات من mod-dash.js (A.hxo).
   ===================================================================== */
(()=>{
'use strict';
const nz=v=>+v||0,r2=v=>Math.round(nz(v)*100)/100,N=v=>`<bdi dir="ltr">${v}</bdi>`;
const n0=v=>nz(v).toLocaleString('en-US',{maximumFractionDigits:0}),n1=v=>nz(v).toLocaleString('en-US',{maximumFractionDigits:1});
const m0=v=>Math.abs(nz(v))>=1000?n0(v):f(v).replace(/\.00$/,''),pc=v=>v===null||v===undefined?'—':n1(v)+'%';
const MN=PC.MON,mn=k=>MN[+k.slice(5,7)-1],mnL=k=>mn(k)+' '+k.slice(0,4),dL=d=>+d.slice(8)+' '+mn(d);
const cnt=(n,o)=>{const r=n%100;return n===1?o[0]:n===2?o[1]:n0(n)+' '+(r>=3&&r<=10?o[2]:r>=11?o[3]:o[4])};
const DAY=['يوم واحد','يومين','أيام','يومًا','يوم'],ITEM=['صنف واحد','صنفان','أصناف','صنفًا','صنف'],INVC=['فاتورة واحدة','فاتورتان','فواتير','فاتورة','فاتورة'],ORDC=['أمر واحد','أمران','أوامر','أمرًا','أمر'],MOVE=['حركة واحدة','حركتان','حركات','حركة','حركة'],DOCC=['مستند واحد','مستندان','مستندات','مستندًا','مستند'];
const days=n=>cnt(Math.round(n),DAY),uDay=n=>{const r=Math.round(n)%100;return r>=3&&r<=10?'أيام':r>=11?'يومًا':'يوم'};

const RF='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-.8 4.2"/><path d="M20 5v6h-6"/></svg>';

/* ---------- الفترة ---------- */
const PER=[['m','هذا الشهر'],['pm','الشهر السابق'],['m3','3 شهور'],['m6','6 شهور'],['y','هذه السنة'],['c','فترة محددة']];
const B=window.MDB={per:'m',from:'',to:'',proj:'',wh:'',d:{},k:{},err:{},busy:{},all:{}};
try{const s=JSON.parse(localStorage.getItem('gh_boards')||'{}')||{};if(PER.some(p=>p[0]===s.per&&s.per!=='c'))B.per=s.per}catch(e){}
const keep=()=>{try{localStorage.setItem('gh_boards',JSON.stringify({per:B.per}))}catch(e){}};
const ymS=(ym,n)=>{const k=+ym.slice(0,4)*12+ +ym.slice(5,7)-1+n;return Math.floor(k/12)+'-'+String(k%12+1).padStart(2,'0')};
const range=()=>{const t=today(),m=t.slice(0,7);if(B.per==='c'&&B.from&&B.to)return{from:B.from,to:B.to};
  if(B.per==='pm')return{from:ymS(m,-1)+'-01',to:PC.addD(m+'-01',-1)};
  return{from:(B.per==='m3'?ymS(m,-2):B.per==='m6'?ymS(m,-5):B.per==='y'?t.slice(0,4)+'-01':m)+'-01',to:t}};
const TAB={proc:'p_dash',sal:'s_dash',inv:'i_dash',mfg:'m_dash',acc:'c_dash'},TT={proc:'لوحة المشتريات',sal:'لوحة المبيعات',inv:'لوحة المخازن',mfg:'لوحة الإنتاج والتكاليف',acc:'لوحة الحسابات'};
const args=m=>Object.assign(range(),{m},m==='inv'?(B.wh?{wh:B.wh}:{}):(B.proj?{proj:B.proj}:{}));
const keyOf=m=>JSON.stringify(args(m))+'|'+(D.user||{}).username+'|'+D.v;
const perT=(a,b)=>a.slice(0,4)===b.slice(0,4)?dL(a)+' إلى '+dL(b)+' '+b.slice(0,4):dL(a)+' '+a.slice(0,4)+' إلى '+dL(b)+' '+b.slice(0,4);

const load1=async m=>{const k=keyOf(m);if(B.busy[m]===k||(typeof force!=='undefined'&&force)||D.user.mustChange)return;B.busy[m]=k;
  try{const j=await api('modDash',args(m));if(B.busy[m]!==k)return;B.d[m]=j;B.k[m]=k;B.err[m]=''}
  catch(e){if(B.busy[m]!==k)return;B.err[m]=/غير معروف/.test(e.message)?'لوحة التحكم تحتاج إضافة ملف Dash.gs في Apps Script ونشر إصدار جديد.':e.message}
  finally{if(B.busy[m]===k)B.busy[m]=''}
  paint(m)};
const paint=m=>{const e=document.getElementById('mdb');if(!e||e.dataset.m!==m)return;e.innerHTML=inner(m);const c=document.getElementById('mdcap');if(c)c.textContent=cap(m)};
const inner=m=>{const d=B.d[m],stale=!!d&&B.k[m]!==keyOf(m);
  if(!d)return B.err[m]?`<div class="box mdb-er"><p>${esc(B.err[m])}</p><button type="button" class="b" data-a="mdref">إعادة المحاولة</button></div>`:'<div class="mdb-sk" aria-label="جارٍ تجهيز المؤشرات"><div class="mdb-kk n6">'+'<div class="mdb-s1"></div>'.repeat(6)+'</div><div class="mdb-s2"></div></div>';
  let h='';try{h=VW[m](d)}catch(e){try{console.error('boards',e)}catch(_){}h='<div class="box mu">تعذر عرض اللوحة. حدّث الصفحة وحاول مرة أخرى.</div>'}
  return (B.err[m]?`<div class="pc-note bad">تعذر تحديث الأرقام: ${esc(B.err[m])}. المعروض آخر أرقام محمّلة. <button type="button" class="b s o" data-a="mdref">إعادة المحاولة</button></div>`:'')+`<div class="mdb-b${stale?' ld':''}">${h}</div>`};
const cap=m=>{const r=range(),d=B.d[m];return perT(r.from,r.to)+(d&&d.from===r.from&&d.to===r.to?'، والمقارنة بالفترة '+perT(d.pf,d.pt):'')};
const bar=m=>{const r=range(),pj=PJ().filter(p=>p.active!==false),wh=m==='inv'?((D.inv||{}).wh||[]).filter(w=>w.active!==false):[];
  return `<div class="mdb-bar"><h2>${TT[m]}</h2><div class="mdb-sg" role="group" aria-label="الفترة">${PER.map(p=>`<button type="button" data-a="mdp" data-i="${p[0]}" class="${B.per===p[0]?'on':''}" aria-pressed="${B.per===p[0]}">${p[1]}</button>`).join('')}</div>${
   m==='inv'?(wh.length>1?`<select aria-label="المخزن" onchange="mdbSet('wh',this.value)"><option value="">كل المخازن</option>${wh.map(w=>`<option value="${esc(w.id)}"${B.wh===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select>`:'')
   :pj.length>1?`<select aria-label="الفرع" onchange="mdbSet('proj',this.value)"><option value="">كل الفروع</option>${pj.map(p=>`<option value="${esc(p.code)}"${B.proj===p.code?' selected':''}>${esc(p.name)}</option>`).join('')}</select>`:''}<button type="button" class="mdb-rf" data-a="mdref" title="تحديث الأرقام" aria-label="تحديث الأرقام">${RF}</button></div>${
   B.per==='c'?`<div class="mdb-cu"><label>من <input type="date" id="mdf" value="${esc(B.from||r.from)}"></label><label>إلى <input type="date" id="mdt" value="${esc(B.to||r.to)}"></label><button type="button" class="b" data-a="mdcu">عرض</button></div>`:''}<p class="mdb-cap" id="mdcap">${cap(m)}</p>`};
const board=m=>{css();const ok=keyOf(m)===B.k[m];if(!ok||!B.d[m])setTimeout(()=>{if(view===TAB[m])load1(m)},0);return `<div class="mdb" data-nodf>${bar(m)}<div id="mdb" data-m="${m}">${inner(m)}</div></div>`};
window.mdbSet=(k,v)=>{B[k]=v;render()};
A.mdp=i=>{B.per=i;if(i==='c'){const r=range();if(!B.from){const t=today();B.from=t.slice(0,8)+'01';B.to=t}}keep();render()};
A.mdcu=()=>{const a=($('#mdf')||{}).value||'',b=($('#mdt')||{}).value||'';if(!a||!b){toast('حدد بداية الفترة ونهايتها',1);return}if(b<a){toast('تاريخ النهاية قبل البداية',1);return}B.from=a;B.to=b;render()};
A.mdref=async()=>{const m=Object.keys(TAB).find(k=>TAB[k]===view);if(!m)return;const b=document.querySelector('.mdb-rf');if(b)b.classList.add('on');try{if(typeof load==='function')await load()}catch(e){toast(e.message,1)}B.k[m]='';B.busy[m]='';await load1(m);const x=document.querySelector('.mdb-rf');if(x)x.classList.remove('on')};

/* ---------- المؤشر ----------
   dir: اتجاه التحسن (1 الزيادة أفضل، -1 النقص أفضل، 0 محايد) — pt: الفرق بالنقاط المئوية — dr: مصدر الحركات عند الضغط */
const chg=(v,p,dir,pt)=>{if(p===undefined||p===null||v===null||v===undefined)return '';const d=v-p;let t;
  if(pt){if(Math.abs(d)<.05)return '<span class="mdb-d">بلا تغير</span>';t=n1(Math.abs(d))+' نقطة'}
  else{if(Math.abs(p)<.005)return '';if((v<0)!==(p<0)&&Math.abs(v)>.005)return `<span class="mdb-d ${!dir?'':(d>0)===(dir>0)?'up':'dn'}">${d>0?'أعلى':'أقل'} من السابق</span>`;const x=d/Math.abs(p)*100;if(Math.abs(x)<.5)return '<span class="mdb-d">بلا تغير</span>';t=Math.abs(x)>999?'أكثر من 10 أضعاف':n0(Math.abs(x))+'%'}
  return `<span class="mdb-d ${!dir?'':(d>0)===(dir>0)?'up':'dn'}">${d>0?'زاد':'نقص'} ${t}</span>`};
const hidK=(v,L)=>{const H=(D.user.role!=='admin'&&D.user.ui&&D.user.ui.hide)||[];return !!H.length&&L.some(l=>H.some(h=>h.indexOf('k:'+v+'|'+l)===0))}; /* كارت أُخفي في تصميم الدور باسمه القديم يبقى مخفيًا */
const kpi=o=>{if(!o||(o.old&&hidK(view,o.old)))return '';const m=Object.keys(TAB).find(k=>TAB[k]===view),al=o.al&&((B.d[m]||{}).a||[]).some(x=>x.id===o.al),a=o.dr||al?` data-a="${o.dr?'mdx':'mda'}" data-i="${esc(o.dr||m+'|'+o.al)}" role="button" tabindex="0" title="${o.dr?'عرض الحركات':'عرض القائمة'}"`:'';
  return `<div class="card mdb-k${o.bad?' bad':''}${a?' lk':''}"${a}><small class="mu">${o.l}</small><h2>${o.v}${o.u?` <s>${o.u}</s>`:''}</h2><div class="mdb-ks">${o.c||''}${o.s?`<span>${o.s}</span>`:''}</div></div>`};
const kpis=L=>{const h=L.map(kpi).join('');const n=(h.match(/class="card mdb-k/g)||[]).length;return h?`<div class="mdb-kk n${n===7?4:n>6?4:n}">${h}</div>`:''};
const prevT=(p,fm=m0)=>p===undefined||p===null?'':'السابق '+N(fm(p));
document.addEventListener('keydown',e=>{const c=(e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('.mdb-k.lk,.mdb-c.lk');if(c&&e.target===c){e.preventDefault();(c.dataset.a?c:c.querySelector('[data-a]')||c).click()}});

/* ---------- القرارات المطلوبة ---------- */
const SV={3:['عاجل','bad'],2:['مهم','warn'],1:['متابعة','mut']};
const goP=(m,g)=>{const p=String(g||'').split('|');return p.length>1?p:[m,p[0]]};
const sideH=(d,lg)=>{const L=d.a.length,n=B.all[d.m]||L<=6?L:5;return Math.max(190,Math.min(420,n*66+(L>6?52:0)-66-(lg?28:0)))};
const actions=d=>{const m=d.m,L=d.a,all=B.all[m],S=all||L.length<=6?L:L.slice(0,5);
  if(!L.length)return PC.panel('القرارات المطلوبة','<p class="mdb-ok">لا يوجد شيء متأخر أو يحتاج قرارًا الآن.</p>');
  return PC.panel(`القرارات المطلوبة <small class="mu">(${L.length})</small>`,`<div class="mdb-al">${S.map(a=>`<div class="mdb-a" data-a="mda" data-i="${m}|${a.id}" role="button" tabindex="0"><span class="pc-chip ${SV[a.s][1]}">${SV[a.s][0]}</span><p><b>${esc(a.t)}</b><small>${esc(a.d)}</small></p><span class="mdb-av">${a.nl?`<b class="neg">${N(m0(a.v))}</b>`:`<b>${n0(a.n)}</b>${a.v&&!a.nv?`<small>${N(m0(a.v))} ج.م</small>`:''}`}</span>${svg('chev',16)}</div>`).join('')}</div>${L.length>6?`<button type="button" class="b o mdb-mr" data-a="mdall">${all?'عرض الأهم فقط':'عرض الكل ('+L.length+')'}</button>`:''}`)};
document.addEventListener('keydown',e=>{const c=(e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('.mdb-a');if(c&&e.target===c){e.preventDefault();c.click()}});
A.mdall=()=>{const m=Object.keys(TAB).find(k=>TAB[k]===view);B.all[m]=!B.all[m];paint(m)};
let XR=null;
if(typeof RO_OK!=='undefined')RO_OK.push('mdp','mdcu','mdref','mdall','mda','mdx','mdo','mdxl','cst','rec1','vmo','vor','vpr','vpi'); /* عرض فقط: متاحة لمن صلاحيته اطلاع */
/* رقم في لوحة: الحركات التي كوّنته (من نفس مصدره) */
const mx=(t,f,k,s,by,n,a,z)=>ddl('mdx',[f,k||'',s||'',by||'',n||'',a||'',z||''].join('¦'),t,'الحركات المكوِّنة للرقم');
const lnk=(r,t)=>r.o&&r.i?ddl('mdo',[r.o,r.i,r.j||'',r.n||''].join('|'),t,'فتح'):t;
A.mda=i=>{const p=i.split('|'),d=B.d[p[0]],a=d&&d.a.find(x=>x.id===p[1]);if(!a)return;const g=goP(p[0],a.go),can=tabOn(g[1]);
  if(a.nl){if(can)A.dhgo(g.join('|'));return}
  const showV=!!a.h[3],showN=!!a.h[0]&&a.rows.some(r=>r.n),H=[].concat(showN?[a.h[0]]:[],[a.h[1]],a.h[2]?[a.h[2]]:[],showV?[a.h[3]]:[]);
  XR={t:a.t,cols:H,rows:a.rows.map(r=>[].concat(showN?[r.n]:[],[r.p],a.h[2]?[r.m]:[],showV?[r.v]:[]))};
  const pr=a.act==='mdpr'&&p[0]==='inv'&&prOk();
  mdl(a.t,`<div class="full hx-dh"><div class="hx-dt"><p><span>العدد</span><strong>${n0(a.n)}</strong></p>${a.v&&!a.nv&&showV?`<p><span>${esc(a.h[3])}</span><strong>${N(f(a.v))}</strong></p>`:''}</div><div class="hx-db">${canA('g_gen','uiXls')?'<button type="button" class="b s o" data-a="mdxl">تصدير Excel</button>':''}${pr?'<button type="button" class="b s g" data-a="mdpr">إنشاء طلب شراء</button>':''}${can?`<button type="button" class="b s" data-a="dhgo" data-i="${g.join('|')}">فتح الشاشة</button>`:''}</div></div><p class="full mu mdb-dn">${esc(a.d)}</p>${a.n>a.rows.length?`<p class="full mu">يظهر أول ${a.rows.length} من ${a.n}.</p>`:''}<div class="full" style="overflow-x:auto">${tbl(H.map(esc),a.rows.map(r=>[].concat(showN?[lnk(r,esc(r.n||'—'))]:[],[showN?esc(r.p):lnk(r,esc(r.p||'—'))],a.h[2]?[esc(r.m)]:[],showV?[r.v?N(f(r.v)):'—']:[]))).replace('<table','<table data-card data-notf data-nodf')}</div>`)};
A.mdxl=()=>{if(!XR)return;if(!canA('g_gen','uiXls')){toast('التصدير إلى Excel غير مفعّل في صلاحيات دورك',1);return}xlTables({tables:[{name:XR.t.slice(0,31),cols:XR.cols,rows:XR.rows}]},XR.t)};

/* ---------- الحركات خلف الرقم: f المصدر ¦ k ¦ s ¦ by ¦ العنوان ¦ من ¦ إلى ---------- */
const TYN={PO:'أمر توريد',MO:'أمر إنتاج',ITEM:'صنف',SINV:'فاتورة مبيعات',PINV:'فاتورة مشتريات',GRN:'استلام مخزني',RCT:'تحصيل',DEP:'عربون',CNT:'جرد',ACC:'حساب',ISS:'صرف',MIS:'صرف للإنتاج',MFR:'استلام إنتاج',OPN:'رصيد افتتاحي',DNI:'استلام عيني'};
A.mdx=async i=>{const p=String(i||'').split('¦'),m=Object.keys(TAB).find(k=>TAB[k]===view),d=B.d[m];if(!d)return;let j;
  try{j=await api('modDrill',{f:p[0],k:p[1]||undefined,s:p[2]||undefined,by:p[3]||undefined,from:p[5]||d.from,to:p[6]||d.to,proj:B.proj&&m!=='inv'?B.proj:undefined,wh:B.wh&&m==='inv'?B.wh:undefined})}catch(e){toast(e.message,1);return}
  const u=j.u,fv=r=>u==='c'?'':u==='q'?q3(r.v)+(r.u?' '+esc(r.u):''):f(r.v),dt=j.rows.some(r=>r.d),H=['المستند'].concat(dt?['التاريخ']:[],['النوع','البيان','التفاصيل'],u==='c'?[]:[u==='q'?'الكمية':'المبلغ']),ttl=j.t+(p[4]?' — '+p[4]:'');
  XR={t:ttl,cols:H,rows:j.rows.map(r=>[r.n].concat(dt?[r.d]:[],[TYN[r.t]||(window.JTN?JTN(r.t):r.t),r.p,r.m],u==='c'?[]:[r.v]))};
  const one=new Set(j.rows.map(r=>r.u)).size<2;
  mdl(ttl,`<div class="full hx-dh"><div class="hx-dt">${u==='c'||(u==='q'&&!one)?'':`<p><span>الإجمالي</span><strong>${N(u==='q'?q3(j.total):f(j.total))}</strong></p>`}<p><span>العدد</span><strong>${n0(j.n)}</strong></p></div><div class="hx-db"><span class="mu">${j.now?'الوضع الآن':perT(p[5]||d.from,p[6]||d.to)}</span>${canA('g_gen','uiXls')?'<button type="button" class="b s o" data-a="mdxl">تصدير Excel</button>':''}</div></div>${j.n>j.rows.length?`<p class="full mu">يظهر أول ${j.rows.length} من ${n0(j.n)}. اختر فترة أقصر لعرض الباقي.</p>`:''}<div class="full" style="overflow-x:auto">${tbl(H,j.rows.map(r=>[lnk(r,esc(r.n||'—'))].concat(dt?[esc(r.d)]:[],[esc(TYN[r.t]||(window.JTN?JTN(r.t):r.t)),esc(r.p||'—'),esc(r.m||'—')],u==='c'?[]:[N(fv(r))]))).replace('<table','<table data-card data-nodf')}</div>`)};
/* فتح المستند في شاشته */
A.mdo=i=>{const p=String(i).split('|'),o=p[0],id=p[1],no=()=>toast('هذا السجل غير محمّل على جهازك أو خارج صلاحياتك',1);
  if(o==='tab')return A.dhgo(p.slice(1,3).join('|'));
  if(o==='acc'||o==='acm'){const m=Object.keys(TAB).find(k=>TAB[k]===view),d=B.d[m]||{};return A.why?A.why(WHY('a',id,Object.assign({proj:B.proj?(pjf(B.proj)||{}).id||'':''},o==='acm'?{p:'mv',from:d.from,to:d.to}:{}))):no()}
  if(o==='cust')return A.cst&&canA('s_cus','custStmt')?A.cst(id):no();
  if(o==='pr')return (D.pr||[]).some(x=>x.id==id)?A.vpr(id):no();
  if(o==='ord')return (((D.sal||{}).ords)||[]).some(x=>x.id==id)?A.vor(id):no();
  if(o==='rec'){if(!tabOn('m_bom'))return no();return A.rec1(id)}
  if(o==='ct')return A.dhgo('proc|p_ct');
  return A.hxo([o,id,p[2]||'',p[3]||''].join('|'))};

/* ---------- الرسوم ---------- */
/* أعمدة شهرية من سلسلة أو أكثر بنفس المقياس، تقبل السالب. rows=[{k,v:[],x:[[اسم,قيمة]]}] — dr(k) رابط الحركات */
const isoN=x=>'\u2066'+x+'\u2069',axf=n=>{const a=Math.abs(n);return a>=1e6?isoN(+(n/1e6).toFixed(1))+' م':a>=1e4?isoN(Math.round(n/1e3))+' ألف':a>=1e3?isoN(+(n/1e3).toFixed(1))+' ألف':isoN(n0(n))};
const nice=m=>{if(!(m>0))return 4;const p=10**Math.floor(Math.log10(m)),x=m/p;return[1,1.2,1.6,2,2.4,3.2,4,6,8,10].find(k=>x<=k+1e-9)*p};
const bars=({rows,series,col=PC.SER,dr,h=190,fmt=m0,cur})=>{const V=rows.flatMap(r=>r.v);if(!V.some(v=>v))return PC.noData('لا توجد حركات في هذه الشهور.');
  const hi=nice(Math.max(0,...V)),mn0=Math.min(0,...V),st=hi/4,lo=mn0<0?-Math.ceil(-mn0/st)*st:0,T=hi-lo,ticks=[];for(let t=hi;t>=lo-1e-9;t-=st)ticks.push(t);const one=series.length===1,zero=hi/T*100;
  return `${one?'':PC.legend(series,col)}<div class="pc-c mdb-ch" style="--H:${h}px"><div class="pc-y">${ticks.map(t=>`<span>${axf(t)}</span>`).join('')}</div><div class="pc-pl"><div class="pc-gr">${'<i></i>'.repeat(ticks.length)}</div>${rows.map(r=>{const tp=esc(`<b>${mnL(r.k)}</b>`+series.map((s,j)=>`<br>${one?'':`<i style="background:${col[j]}"></i>`}${s}: ${fmt(r.v[j])}`).join('')+(r.x||[]).map(x=>`<br>${x[0]}: ${x[1]}`).join('')+(dr?'<br><small>اضغط لعرض الحركات</small>':'')),D2=Array.isArray(dr);
    return `<div class="pc-b mdb-c${dr?' lk':''}" tabindex="0" data-tip="${tp}"${dr&&!D2?` data-a="mdx" data-i="${esc(dr(r.k))}"`:''}><div class="pc-bs">${r.v.map((v,j)=>{const H=Math.abs(v)/T*100;return `<u${D2&&v?` data-a="mdx" data-i="${esc(dr[j](r.k))}"`:''}><i style="height:${Math.max(v?0.6:0,H)}%;${v<0?`top:${zero}%;border-radius:0 0 4px 4px`:`bottom:${100-zero}%`};background:${col[j]}">${one&&v&&rows.length<=7?`<em${v<0?' class="lo"':''}>${axf(v)}</em>`:''}</i></u>`}).join('')}</div><span>${mn(r.k)}</span></div>`}).join('')}</div></div>`};
const monthR=k=>{const e=PC.addD(ymS(k,1)+'-01',-1),t=today();return[k+'-01',e>t?t:e]};
const drM=(fk,s)=>k=>{const r=monthR(k);return[fk,'',s||'','',mnL(k),r[0],r[1]].join('¦')};
const serM=(o,...m)=>Object.keys(o||{}).map(k=>({k,v:[o[k],...m.map(x=>nz((x||{})[k]))]}));
/* أشرطة ترتيب قابلة للضغط */
const rank=(L,o={})=>{L=L.filter(x=>x.v>0.004);if(!L.length)return PC.noData(o.no||'لا توجد بيانات في هذه الفترة.');const mx=Math.max(...L.map(x=>x.v)),T=o.tot||L.reduce((s,x)=>s+x.v,0);
  return `<div class="mdb-rk">${L.map(x=>`<${o.dr?'button type="button" data-a="mdx" data-i="'+esc(o.dr(x))+'"':'div'} class="mdb-r"><span>${esc(x.l)}</span><b>${N(m0(x.v))}</b><small>${n0(x.v/T*100)}%</small><i><u style="width:${Math.max(.8,x.v/mx*100)}%;background:${x.c||PC.SER[0]}"></u></i></${o.dr?'button':'div'}>`).join('')}</div>`};
const AGEB=[['n','لم يحن موعدها','var(--pc3)'],['0','متأخرة حتى 30 يومًا','var(--pcw)'],['1','31 إلى 60 يومًا','color-mix(in srgb,var(--pcw) 50%,var(--pcb))'],['2','61 إلى 90 يومًا','color-mix(in srgb,var(--pcb) 80%,var(--pcw))'],['3','أكثر من 90 يومًا','var(--pcb)']];
const ages=(a,fk)=>{const T=Object.values(a||{}).reduce((s,v)=>s+v,0);if(!(T>0.004))return PC.noData('لا توجد مستحقات مفتوحة.');const mx=Math.max(...Object.values(a));return `<div class="mdb-rk">${AGEB.map(b=>{const v=nz(a[b[0]]);return `<button type="button" class="mdb-r" data-a="mdx" data-i="${esc([fk,b[0],'','',b[1]].join('¦'))}"${v?'':' disabled'}><span>${b[1]}</span><b>${N(m0(v))}</b><small>${n0(v/T*100)}%</small><i><u style="width:${v?Math.max(.8,v/mx*100):0}%;background:${b[2]}"></u></i></button>`}).join('')}</div>`};
const donutC=(o,fk)=>{const L=Object.keys(o||{}).map(k=>({l:k,v:o[k]})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),T=L.reduce((s,x)=>s+x.v,0);return L.length?PC.donut({parts:L,mid:axf(T),sub:'ج.م',fmt:m0}):PC.noData('لا توجد بيانات في هذه الفترة.')};
const grid=(...a)=>{const L=a.filter(Boolean);return !L.length?'':L.length===1?L[0]:`<div class="pc-g">${L.join('')}</div>`},gridW=(a,b)=>!b?a:!a?b:`<div class="pc-g w">${a}${b}</div>`;
const goB=(t,l)=>{const p=t.split('|');return tabOn(p[1])?`<button type="button" class="b s o" data-a="dhgo" data-i="${t}">${l}</button>`:''};
const T=(h,r,at='')=>`<div class="mdb-t">${tbl(h,r).replace('<table','<table '+(/nocard/.test(at)?'':'data-card ')+'data-nolg data-noseq '+at)}</div>`;
const sgn=(v,dir,fm=m0,suf='')=>{const z=/^-?0(\.0+)?$/.test(fm(v));return `<span class="${z||!dir?'':(v>0)===(dir>0)?'pc-dn':'pc-up'}" data-sv="${r2(v)}">${z?'بلا تغير':N((v>0?'+':'')+fm(v)+suf)}</span>`};
const pcv=(v,p,dir)=>p&&(v<0)!==(p<0)&&v?`<span class="${dir?((v>p)===(dir>0)?'pc-dn':'pc-up'):''}">${v>p?'تحسن':'تراجع'}</span>`:!p?(v?'<span class="mu">جديد</span>':'—'):sgn((v-p)/Math.abs(p)*100,dir,n0,'%');
const shr=v=>`<span class="mdb-sh"><i style="width:${Math.max(1,Math.min(100,v)).toFixed(1)}%"></i><b>${n0(v)}%</b></span>`;
const genNote=(g,w,s)=>g&&Math.abs(g.v)>0.004?`<p class="mu mdb-fn">بخلاف ${N(m0(g.v))} ج.م مسجلة على «${w}»: داخلة في إجمالي ${s}، وغير داخلة في الترتيب والنسب.</p>`:'';
const PCR=()=>PC.SER;

const VW={};
/* ==== المشتريات ==== */
VW.proc=d=>{const k=d.k,c=d.c,t=d.t;
  let h=kpis([
   k.buy&&{l:'المشتريات قبل الضريبة',old:['إجمالي المشتريات'],v:N(m0(k.buy.v)),c:chg(k.buy.v,k.buy.p,0),s:prevT(k.buy.p),dr:'proc.buy'},
   k.px&&{l:'أثر تغير أسعار الشراء',v:N((k.px.v>0?'+':'')+m0(k.px.v)),bad:k.px.v>0&&k.buy&&k.px.v>k.buy.v*.03,s:k.px.n?'في '+cnt(k.px.n,['صنف واحد','صنفين','أصناف','صنفًا','صنف'])+' مقارنة بآخر شراء':'الأسعار ثابتة عن آخر شراء',dr:k.px.n?'proc.px':''},
   k.ap&&{l:'مستحق للموردين الآن',old:['مستحق السداد'],v:N(m0(k.ap.v)),bad:k.ap.late>0,s:k.ap.late>0?'منها متأخر '+N(m0(k.ap.late)):'لا يوجد متأخر',dr:'proc.ap'},
   k.open&&{l:'أوامر توريد لم تُستلم',old:['أوامر قيد التنفيذ'],v:N(m0(k.open.v)),s:cnt(k.open.n,ORDC),dr:'proc.open'},
   k.ont&&{l:'الالتزام بمواعيد التوريد',v:pc(k.ont.v),bad:k.ont.v!==null&&k.ont.v<70,c:chg(k.ont.v,k.ont.p,1,1),s:k.ont.n?'من '+cnt(k.ont.n,['أمر واحد','أمرين','أوامر','أمرًا','أمر']):'لا أوامر حان موعدها',dr:k.ont.n?'proc.ont':''},
   k.po&&!k.buy&&{l:'أوامر توريد معتمدة',old:['إجمالي المشتريات'],v:N(m0(k.po.v)),c:chg(k.po.v,k.po.p,0),s:prevT(k.po.p),dr:'proc.po'},
   k.po&&k.buy&&{l:'أوامر توريد معتمدة في الفترة',v:N(m0(k.po.v)),c:chg(k.po.v,k.po.p,0),s:cnt(k.po.n,ORDC),dr:'proc.po'}]);
  h+=gridW(actions(d),c.trend&&PC.panel('المشتريات الشهرية',bars({rows:serM(c.trend),series:['المشتريات'],dr:drM('proc.buy'),h:sideH(d)})));
  h+=grid(c.age&&PC.panel('المستحق للموردين حسب التأخير',ages(c.age,'proc.ap')),c.cat&&PC.panel('المشتريات حسب التصنيف',donutC(c.cat)));
  if((t.sup||[]).length)h+=PC.panel('أداء الموردين في الفترة',T(['المورد','المشتريات','النسبة','عن السابق','في الموعد','متوسط التأخير','أثر الأسعار'].concat(k.ap?['المستحق له']:[]),t.sup.map(x=>[`<b>${esc(x.n)}</b>`,ddl('mdx',['proc.buy',x.i,'','',x.n].join('¦'),N(m0(x.v))),shr(x.sh),pcv(x.v,x.p,0),x.o?`<span class="${x.ok/x.o<.7?'pc-up':''}">${x.ok} من ${x.o}</span>`:'—',x.late?days(x.late):x.o?'لا يوجد':'—',x.px?mx(sgn(x.px,-1),'proc.px',x.i,'','k2',x.n):'ثابت'].concat(k.ap?[x.due?mx(N(m0(x.due)),'proc.ap',x.i,'','k2',x.n):'—']:[])),'data-notf'),goB('proc|p_sup','الموردون'))+genNote(t.supGen,'مورد عام','المشتريات');
  if((t.px||[]).length)h+=PC.panel('الأصناف التي تغير سعرها',T(['الصنف','آخر سعر قبل الفترة','متوسط سعر الفترة','التغير','الكمية المشتراة','الأثر','آخر مورد'],t.px.map(x=>[ddl('mdo','item|'+x.i,esc(x.n),'حركات الصنف'),N(f(x.a)),N(f(x.b)),sgn(x.pc,-1,n1,'%'),q3(x.q)+' '+esc(x.u),mx(sgn(x.v,-1),'proc.px',x.i,'','',x.n),esc(x.sn)]),'data-notf'));
  return h||'<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>'};
/* مقدّم الطلب: طلباته فقط، وما يحتاج منه إجراء */
const myPr=()=>{const me=D.user.username,L=(D.pr||[]).filter(x=>x.by===me||is('approver','procurement','finance')),n=(...s)=>L.filter(x=>s.includes(x.st)),v=x=>(x.items||[]).reduce((s,l)=>s+nz(l.q)*nz(l.p),0),op=n('جديد','معتمد').sort((a,b)=>a.date<b.date?-1:1),rj=n('مرفوض').filter(x=>x.by===me);
  return `<div class="mdb" data-nodf><div class="mdb-bar"><h2>لوحة المشتريات</h2></div>`+kpis([{l:'قيد الاعتماد',v:n('جديد').length},{l:'معتمدة بانتظار الشراء',v:n('معتمد').length},{l:'صدر لها أمر توريد',v:n('محوّل').length},{l:'مرفوضة تحتاج تعديلك',v:rj.length,bad:rj.length>0}])
   +(rj.length?PC.panel('طلبات أُعيدت إليك',T(['الطلب','التاريخ','سبب الرفض','إجراءات'],rj.map(x=>[ddl('vpr',x.id,esc(x.no),'فتح الطلب'),esc(x.date),esc(x.reason||'—'),btn('npr',x.id,'تعديل وإعادة إرسال','o')]),'data-notf')):'')
   +PC.panel('طلبات لم تكتمل',op.length?T(['الطلب','التاريخ','الجهة','التقدير','الحالة','منذ'],op.map(x=>[ddl('vpr',x.id,esc(x.no),'فتح الطلب'),esc(x.date),esc(dpl(x.dept)),N(f(v(x))),st(x.st),days(Math.max(1,PC.diffD(x.date,today())))]),'data-notf'):'<p class="mdb-ok">لا توجد طلبات مفتوحة.</p>',canA('p_pr','savePR')&&tabOn('p_pr')?'<button type="button" class="b s g" data-a="npr" data-i="">+ طلب شراء جديد</button>':'')+'</div>'};
V.p_dash=()=>{css();const full=is('admin','approver','procurement','finance')&&tabOn('p_po');return full||tabOn('p_inv')?board('proc'):tabOn('p_pr')?myPr():'<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>'};

/* ==== المبيعات ==== */
VW.sal=d=>{const k=d.k,c=d.c,t=d.t,$=d.cost;
  let h=kpis([
   k.net&&{l:'صافي المبيعات قبل الضريبة',old:['مبيعات الشهر'],v:N(m0(k.net.v)),c:chg(k.net.v,k.net.p,1),s:prevT(k.net.p),dr:'sal.net'},
   k.gp&&{l:'مجمل الربح',v:N(m0(k.gp.v)),c:chg(k.gp.v,k.gp.p,1),s:k.gp.m===null?'':'الهامش '+pc(k.gp.m)+(k.gp.mp===null?'':'، السابق '+pc(k.gp.mp)),dr:'sal.gp'},
   k.col&&{l:'المحصّل من العملاء',old:['المحصّل هذا الشهر'],v:N(m0(k.col.v)),c:chg(k.col.v,k.col.p,1),s:prevT(k.col.p),dr:'sal.col'},
   k.ar&&{l:'مستحق على العملاء الآن',old:['مستحق على العملاء'],v:N(m0(k.ar.v)),bad:k.ar.late>k.ar.v*.3,s:k.ar.late>0?'منها متأخر '+N(m0(k.ar.late))+' ('+n0(k.ar.late/k.ar.v*100)+'%)':'لا يوجد متأخر',dr:'sal.ar'},
   k.dso&&{l:'متوسط أيام التحصيل',v:n0(k.dso.v),u:uDay(k.dso.v),s:'المستحق مقابل مبيعات آخر 90 يومًا'},
   k.aov&&{l:'متوسط الفاتورة',v:N(m0(k.aov.v)),c:chg(k.aov.v,k.aov.p,1),s:cnt(k.cnt.v,INVC)+'، السابق '+n0(k.cnt.p),dr:'sal.inv'},
   k.act&&$===!!(k.ord&&k.ord.n)&&{l:'عملاء اشتروا في الفترة',v:n0(k.act.v),c:chg(k.act.v,k.act.p,1),s:'السابق '+n0(k.act.p)},
   k.ord&&k.ord.n&&{l:'مناسبات مؤكدة قادمة',v:N(m0(k.ord.v)),s:cnt(k.ord.n,['مناسبة واحدة','مناسبتان','مناسبات','مناسبة','مناسبة'])}]);
  const tr=c.trend&&PC.panel($?'المبيعات ومجمل الربح شهريًا':'المبيعات الشهرية',bars({rows:serM(c.trend,...($?[c.gp]:[])).map(r=>$?Object.assign(r,{x:r.v[0]?[['الهامش',pc(r.v[1]/r.v[0]*100)]]:[]}):r),series:['المبيعات'].concat($?['مجمل الربح']:[]),dr:$?[drM('sal.net'),drM('sal.gp')]:drM('sal.net'),h:sideH(d,$)}));
  h+=gridW(actions(d),tr);
  const od=(t.ord||[]).length?PC.panel('المناسبات القادمة',T(['الموعد','العميل','الأفراد','الإجمالي','العربون','الإنتاج','الحالة'],t.ord.map(x=>[ddl('mdo','ord|'+x.i,esc(x.d),'فتح الطلب')+` <small class="mu">${x.a?'بعد '+days(x.a):'اليوم'}</small>`,esc(x.p),x.g||'—',N(m0(x.v)),x.dep?N(m0(x.dep)):'—',x.mo?'صدر أمر':'<span class="mu">لم يصدر</span>',st(x.st)]),'data-notf'),goB('sal|s_ord','طلبات المناسبات')):'';
  h+=grid(c.age&&PC.panel('المستحق على العملاء حسب التأخير',ages(c.age,'sal.ar')),c.proj&&PC.panel('المبيعات حسب الفرع',rank(c.proj.map(x=>({l:x.nm,v:x.v,k:x.k})),{dr:x=>['sal.net',x.k,'','pj',x.l].join('¦')}))||od);
  if((t.cust||[]).length)h+=PC.panel('أعلى العملاء شراءً في الفترة',T(['العميل','المبيعات','النسبة','عن السابق'].concat($?['مجمل الربح','الهامش']:[],k.ar?['الرصيد المستحق','منه متأخر']:[]),t.cust.map(x=>[x.i?ddl('mdo','cust|'+x.i,`<b>${esc(x.n)}</b>`,'كشف الحساب'):`<b>${esc(x.n)}</b>`,ddl('mdx',['sal.inv',(x.i?'cust:'+x.i:''),'','',x.n].join('¦'),N(m0(x.v))),shr(x.sh),pcv(x.v,x.p,1)].concat($?[mx(N(m0(x.gp)),'sal.gp',x.i?'cust:'+x.i:'','','',x.n),x.v?pc(x.gp/x.v*100):'—']:[],k.ar?[x.due?mx(N(m0(x.due)),'sal.ar',x.i,'','k2',x.n):'—',x.late?mx(`<span class="pc-up">${N(m0(x.late))}</span>`,'sal.ar',x.i,'l','k2',x.n):'—']:[])),'data-notf'),goB('sal|s_rep','تحليل المبيعات'))+genNote(t.custGen,'عميل عام','المبيعات');
  if((t.item||[]).length)h+=PC.panel('أعلى الأصناف مبيعًا',T(['الصنف','الكمية','المبيعات','عن السابق'].concat($?['مجمل الربح','الهامش']:[]),t.item.map(x=>[x.i?ddl('mdo','item|'+x.i,esc(x.n),'حركات الصنف'):esc(x.n),mx(q3(x.q)+' '+esc(x.u||''),'sal.iq',x.k,'','',x.n),mx(N(m0(x.v)),'sal.item',x.k,'','',x.n),pcv(x.v,x.p,1)].concat($?[x.gp===null?'—':mx(N(m0(x.gp)),'sal.igp',x.k,'','',x.n),x.m===null?'<span class="mu">بلا تكلفة</span>':`<span class="${x.m<0?'pc-up':''}">${pc(x.m)}</span>`]:[])),'data-notf'));
  if(c.proj)h+=od;
  return h||'<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>'};
V.s_dash=()=>(D.sal||{}).linked?board('sal'):`<div class="tb"><h2>لوحة المبيعات</h2></div><div class="box mu">الربط المحاسبي غير مُفعَّل بعد (يفعّله مدير النظام من مديول الحسابات).</div>`;

/* ==== المخازن ==== */
VW.inv=d=>{const k=d.k,c=d.c,t=d.t,$=d.cost;
  let h=kpis([
   k.val&&{l:'قيمة المخزون الآن',old:['قيمة المخزون'],v:N(m0(k.val.v)),c:chg(k.val.v,k.val.p,0),s:'أول الفترة '+N(m0(k.val.p)),dr:'inv.val'},
   k.cov&&{l:'المخزون يغطي',v:n0(k.cov.v),u:uDay(k.cov.v),bad:k.cov.v>120,s:'معدل الدوران '+n1(k.cov.turn)+' مرة في السنة'},
   k.low&&{l:'أصناف يلزم طلبها',old:['أصناف تحت الحد الأدنى'],v:n0(k.low.v),bad:k.low.v>0,s:(k.low.z?'منها نافد '+n0(k.low.z):'لا يوجد نافد')+($&&k.low.buy?'، تكلفتها '+N(m0(k.low.buy)):''),al:'low'},
   k.slow&&{l:'مخزون راكد 90 يومًا',v:$?N(m0(k.slow.v)):n0(k.slow.v),s:$?cnt(k.slow.n,ITEM)+(k.val&&k.val.v>0?'، '+n1(k.slow.v/k.val.v*100)+'% من القيمة':''):'صنف بلا صرف',dr:k.slow.n?'inv.slow':''},
   k.cnt&&{l:'دقة الجرد',v:k.cnt.v===null?'—':pc(k.cnt.v),bad:k.cnt.v!==null&&k.cnt.v<90,c:chg(k.cnt.v,k.cnt.p,1,1),s:!k.cnt.n?'لا جرد مرحّل في الفترة':$?'عجز '+N(m0(k.cnt.sh))+'، زيادة '+N(m0(k.cnt.ov)):'من '+cnt(k.cnt.n,['صنف واحد','صنفين','أصناف','صنفًا','صنف']),dr:$&&k.cnt.n?'inv.cnt':''},
   k.neg&&{l:'أرصدة بالسالب',v:n0(k.neg.v),bad:k.neg.v>0,s:k.neg.v?'صُرفت قبل تسجيل استلامها':'لا يوجد',al:'neg'},
   k.items&&!$&&{l:'أصناف لها رصيد',old:['أصناف نشطة'],v:n0(k.items.v)},
   k.grn&&!$&&{l:'أوامر بانتظار الاستلام',old:['أوامر توريد بانتظار الاستلام'],v:n0(k.grn.v),bad:k.grn.late>0,s:k.grn.late?'متأخر منها '+n0(k.grn.late):'',al:'grn'}]);
  h+=gridW(actions(d),c.stock&&PC.panel('قيمة المخزون آخر كل شهر',bars({rows:serM(c.stock),series:['قيمة المخزون'],h:sideH(d)})));
  if($)h+=grid(c.in&&PC.panel('الوارد والمنصرف شهريًا',bars({rows:serM(c.in,c.use),series:['الوارد','المنصرف'],col:[PCR()[0],PCR()[1]],dr:[drM('inv.in'),drM('inv.use')]})+'<p class="mu mdb-fn">الوارد: شراء وإنتاج وتبرعات. المنصرف: بيع وصرف وإنتاج. التحويلات والجرد غير محسوبة.</p>'),c.cat&&PC.panel('قيمة المخزون حسب التصنيف',donutC(c.cat)));
  const R=t.re||[];if(R.length)h+=PC.panel('خطة الطلب',T(['الصنف','الرصيد','الحد الأدنى','يكفي','في الطريق','الكمية المقترحة'].concat($?['تكلفتها']:[],['المورد الأساسي','مدة التوريد']),R.map(r=>[ddl('mdo','item|'+r.i,esc(r.n),'حركات الصنف')+(r.mk?' <span class="pc-chip info">يُنتج</span>':r.ok?' <span class="pc-chip good">مطلوب بالفعل</span>':''),ddl('why',WHY('i',r.i,{p:'q',a:B.wh}),`<span class="${r.q<=0?'pc-up':''}">${N(q3(r.q))}</span> ${esc(r.u)}`,'الحركات المكوِّنة للرقم'),r.min?q3(r.min):'—',r.cv===null?'—':r.cv===0?'<span class="pc-up">أقل من يوم</span>':`<span class="${r.cv<=r.lead?'pc-up':''}">${days(r.cv)}</span>`,r.on?q3(r.on):'—',r.need?`<b>${q3(r.nu)} ${esc(r.pu)}</b>`:'—'].concat($?[r.v?N(m0(r.v)):'—']:[],[esc(r.sup||'—'),days(r.lead)])),'data-notf')+'<p class="mu mdb-fn">الكمية المقترحة تكفي مدة التوريد و30 يومًا بعدها حسب استهلاك آخر 60 يومًا، أو تصل للحد الأقصى المسجل للصنف، بعد خصم الرصيد وما في الطريق.</p>',prOk()&&R.some(r=>r.need&&!r.mk)?'<button type="button" class="b s g" data-a="mdpr">إنشاء طلب شراء</button>':'');
  const ab=c.abc?PC.panel('الأصناف حسب أهميتها',T(['الفئة','الأصناف','من الاستهلاك','قيمة المخزون','كيف تتابعها'],[['a','أ','جرد شهري وحد أدنى مضبوط'],['b','ب','جرد كل 3 شهور'],['c','ج','قلّل المخزون واطلبه عند الحاجة']].map(x=>{const v=c.abc[x[0]],s=c.abc.a[1]+c.abc.b[1]+c.abc.c[1];return[`<b>${x[1]}</b>`,n0(v[0]),shr(s?v[1]/s*100:0),N(m0(v[2])),x[2]]}),'data-notf')+'<p class="mu mdb-fn">الترتيب بقيمة استهلاك آخر 180 يومًا: أ أول 80% منها، ب حتى 95%، ج الباقي.</p>'):'';
  const sl=(t.slow||[]).length?PC.panel('أصناف راكدة',T(['الصنف','الرصيد'].concat($?['القيمة']:[],['آخر صرف']),t.slow.map(x=>[esc(x.n),ddl('why',WHY('i',x.i,{p:'q',a:B.wh}),q3(x.q)+' '+esc(x.u||''),'الحركات المكوِّنة للرقم')].concat($?[ddl('why',WHY('i',x.i,{p:'v',a:B.wh}),N(m0(x.v)),'الحركات المكوِّنة للرقم')]:[],[x.never?`لم يُصرف منذ ${days(x.idle)}`:'منذ '+days(x.idle)])),'data-notf data-nocard')):'';
  h+=grid(ab,sl);return h||'<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>'};
const myReq=()=>{const L=((D.inv||{}).docs||[]).filter(x=>x.type==='REQ'),n=(...s)=>L.filter(x=>s.includes(x.st)),op=n('جديد','معتمد','مصروف جزئيًا').sort((a,b)=>a.date<b.date?-1:1);
  return `<div class="mdb" data-nodf><div class="mdb-bar"><h2>لوحة المخازن</h2></div>`+kpis([{l:'قيد الاعتماد',v:n('جديد').length},{l:'جاهزة أو قيد الصرف',v:n('معتمد','مصروف جزئيًا').length},{l:'تم صرفها',v:n('مصروف').length},{l:'مرفوضة',v:n('مرفوض').length}])
   +PC.panel('طلبات لم تكتمل',op.length?T(['الطلب','التاريخ','الجهة','الحالة','منذ'],op.map(x=>[ddl('vd',x.id,esc(x.no),'فتح الطلب'),esc(x.date),esc(x.party||'—'),st(x.st),days(Math.max(1,PC.diffD(x.date,today())))]),'data-notf'):'<p class="mdb-ok">لا توجد طلبات مفتوحة.</p>')+'</div>'};
V.i_dash=()=>{css();return D.user.role!=='admin'&&D.user.inv==='requester'?myReq():board('inv')};
/* من خطة الطلب إلى طلب شراء: يختار المستخدم الأصناف ويعدّل الكميات ثم يُحفظ الطلب موجهًا للأصناف نفسها */
const prOk=()=>D.user.role!=='none'&&tabOn('p_pr')&&canA('p_pr','savePR');
A.mdpr=()=>{const d=B.d.inv,R=((d||{}).t||{}).re||[],L=R.filter(r=>r.need>0&&!r.mk);if(!L.length){toast('لا توجد أصناف مقترحة للطلب',1);return}
  mdl('طلب شراء من خطة الطلب',dsl('الجهة / القسم الطالب','')+fld('التاريخ','date',today(),'date')+psl('الفرع *','','full','— اختر الفرع —')+`<div class="full" style="overflow-x:auto"><table id="mdpt" data-nolg data-notf data-noseq><thead><tr><th></th><th>الصنف</th><th>الرصيد</th><th>في الطريق</th><th>الكمية</th><th>الوحدة</th><th>سعر تقديري</th></tr></thead><tbody>${L.map((r,i)=>`<tr data-r="${i}"><td><input type="checkbox" class="mpc" aria-label="إضافة ${esc(r.n)}"${r.ok?'':' checked'}></td><td>${esc(r.n)}${r.sup?`<br><small class="mu">${esc(r.sup)}</small>`:''}</td><td>${N(q3(r.q))} ${esc(r.u)}</td><td>${r.on?q3(r.on):'—'}</td><td><input class="mpq" type="number" min="0" step="any" value="${r.nu}" style="width:100px" aria-label="كمية ${esc(r.n)}"></td><td>${esc(r.pu)}</td><td><input class="mpp" type="number" min="0" step="any" value="${r.p||0}" style="width:100px" aria-label="سعر ${esc(r.n)}"></td></tr>`).join('')}</tbody></table></div>`+fld('ملاحظات','note','من خطة الطلب في لوحة المخازن','ta','full'),async()=>{const o=rd(),it=[];
    for(const r of $$('#mdpt tbody tr')){if(!r.querySelector('.mpc').checked)continue;const x=L[+r.dataset.r],q=+r.querySelector('.mpq').value||0;if(!(q>0)){toast('أدخل كمية أكبر من صفر لصنف «'+x.n+'»',1);return false}it.push({d:x.n,it:x.i,u:x.pu,q,p:+r.querySelector('.mpp').value||0})}
    if(!it.length){toast('اختر صنفًا واحدًا على الأقل',1);return false}if(!(o.dept||'').trim()){toast('أدخل الجهة الطالبة',1);return false}if(PJ().length&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}
    return run('savePR',{dept:o.dept,date:o.date,proj:o.proj,note:o.note,items:it},'تم حفظ طلب الشراء')},'حفظ الطلب')};

/* ==== الإنتاج والتكاليف ==== */
VW.mfg=d=>{const k=d.k,c=d.c,t=d.t,$=d.cost,mix=d.mix;if(!k.good)return '<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>';
  const byU=o=>{const L=Object.entries(o||{}).sort((a,b)=>b[1]-a[1]);return !L.length?'0':L.length===1?n0(L[0][1])+` <s>${esc(L[0][0])}</s>`:L.slice(0,3).map(x=>`<span class="mdb-mu">${n0(x[1])} ${esc(x[0])}</span>`).join(' ')},one=Object.keys(k.good.u||{}).length<2&&!mix;
  let h=(window.mfgNotes?mfgNotes():'')+kpis([
   {l:'الإنتاج الصالح',old:['إنتاج الشهر'],v:byU(k.good.u),c:one?chg(k.good.v,k.good.p,1):'',s:one?(k.good.plan?n0(k.good.v/k.good.plan*100)+'% من المخطط، '+cnt(k.good.n,ORDC):'لا أوامر مكتملة'):cnt(k.good.n,ORDC)+' مكتملة',dr:'mfg.good'},
   k.unit?{l:'متوسط تكلفة الوحدة',old:['متوسط تكلفة الوحدة'],v:k.unit.v===null?'—':N(f(k.unit.v)),c:chg(k.unit.v,k.unit.p,-1),s:k.unit.p?prevT(k.unit.p,f):'',dr:'mfg.cost'}:k.cost&&{l:'تكلفة الإنتاج',old:['تكلفة إنتاج الشهر'],v:N(m0(k.cost.v)),c:chg(k.cost.v,k.cost.p,0),s:prevT(k.cost.p),dr:'mfg.cost'},
   k.var&&{l:'الزيادة عن التكلفة المعيارية',v:N((k.var.v>0?'+':'')+m0(k.var.v)),bad:k.var.pc!==null&&k.var.pc>=5,s:k.var.pc===null?'':(k.var.v>=0?'زيادة ':'وفر ')+pc(Math.abs(k.var.pc))+(k.var.p?'، السابق '+N(m0(k.var.p)):''),dr:'mfg.var'},
   {l:'هالك الإنتاج',old:['هالك الإنتاج'],v:pc(k.bad.v),c:chg(k.bad.v,k.bad.p,-1,1),s:one?n0(k.bad.q)+' من '+n0(k.bad.q+k.good.v):'متوسط نسب الأوامر',dr:'mfg.bad'},
   {l:'التسليم في الموعد',v:pc(k.ont.v),bad:k.ont.v!==null&&k.ont.v<80,c:chg(k.ont.v,k.ont.p,1,1),s:k.ont.n?'من '+cnt(k.ont.n,['أمر واحد','أمرين','أوامر','أمرًا','أمر']):'لا أوامر لها موعد',dr:k.ont.n?'mfg.ont':''},
   k.cap?{l:'استغلال الطاقة',v:pc(k.cap.v),bad:k.cap.v>100,c:chg(k.cap.v,k.cap.p,0,1),s:n0(k.cap.q)+' من '+n0(k.cap.cap)}:{l:'تحت التشغيل',old:['تحت التشغيل'],v:n0(k.wip.v),s:$&&k.wip.w?'خامات بقيمة '+N(m0(k.wip.w)):'',dr:k.wip.v?'mfg.wip':''}]);
  const mk=Object.keys(c.trend||{}),us=new Set(mk.flatMap(x=>Object.keys(c.trend[x][2]))),v1=us.size>1;
  const tr=PC.panel(v1&&$?'تكلفة الإنتاج الشهري':'الإنتاج الشهري'+(us.size===1?' ('+esc([...us][0])+')':''),v1&&!$?T(['الشهر','الإنتاج'],mk.map(x=>[mnL(x),Object.entries(c.trend[x][2]).map(z=>n0(z[1])+' '+esc(z[0])).join('، ')||'—']),'data-notf'):bars({rows:mk.map(x=>({k:x,v:[c.trend[x][v1?1:0]],x:$&&!v1&&c.trend[x][0]?[['تكلفة الوحدة',f(c.trend[x][1]/c.trend[x][0])]]:[]})),series:[v1?'التكلفة':'الإنتاج الصالح'],fmt:n0,dr:drM(v1?'mfg.cost':'mfg.good'),h:sideH(d)}));
  h+=gridW(actions(d),tr);
  if($){const U=c.unit,s=(U.s||[]).map(x=>({n:x.n,pts:x.pts.map(p=>({x:PC.diffD(U.a,p[0]),y:p[1],l:p[2]+' — '+p[0].split('-').reverse().join('/')}))}));h+=gridW(PC.panel('تكلفة الوحدة الفعلية لكل أمر',PC.lines({series:s,x0:0,x1:PC.diffD(U.a,U.b),xt:PC.xTicks(U.a,U.b)})),PC.panel('مكونات تكلفة الإنتاج في الفترة',PC.donut({mid:axf(c.mix[0]+c.mix[1]+c.mix[2]),sub:'ج.م',fmt:m0,parts:[['خامات',c.mix[0]],['تغليف',c.mix[1]],['مصروفات تشغيلية',c.mix[2]]].map(x=>({l:x[0],v:x[1]}))})))}
  if((t.prod||[]).length)h+=PC.panel('أداء المنتجات في الفترة',T(['المنتج','الصالح','عن السابق','الهالك'].concat($?['المعياري للوحدة','الفعلي للوحدة','الانحراف','السبب الأكبر','سعر البيع','الهامش']:[]),t.prod.map(x=>{const w=[['كميات الخامات',x.vq],['أسعار الخامات',x.vp],['المصروفات',x.voh]].sort((a,b)=>x.dv>=0?b[1]-a[1]:a[1]-b[1])[0]||[];return[$?ddl('rec1',x.i,`<b>${esc(x.n)}</b>`,'بطاقة التكلفة'):`<b>${esc(x.n)}</b>`,ddl('mdx',['mfg.good',x.i,'','',x.n].join('¦'),n0(x.good)+' '+esc(x.u)),pcv(x.good,x.p,1),`<span class="${x.bad>5?'pc-up':''}">${pc(x.bad)}</span>`].concat($?[N(f(x.std)),`<b>${N(f(x.act))}</b>`,ddl('mdx',['mfg.var',x.i,'','',x.n].join('¦'),sgn(x.dp,-1,n1,'%')),Math.abs(x.dv)<.5?'—':w[0]+' '+N((w[1]>0?'+':'')+m0(w[1])),x.price?N(f(x.price)):'<span class="mu">غير مسجل</span>',x.m===null?'—':`<span class="${x.m<0||(x.tm>0&&x.m<x.tm-.5)?'pc-up':'pc-dn'}">${pc(x.m)}</span>${x.tm>0?` <small class="mu">المستهدف ${n1(x.tm)}%</small>`:''}`]:[])}),'data-notf'),goB('mfg|m_rep','التقارير والتخطيط'));
  const cv=PC.panel('الخامات تكفي كم يوم إنتاج',(t.cover||[]).length?PC.hbars({max:30,rows:t.cover.map(x=>({l:x.n,v:Math.max(.3,Math.min(30,x.d)),x:x.d>=60?'أكثر من 60 يومًا':Math.floor(x.d)?days(Math.floor(x.d)):'أقل من يوم',t:'الرصيد '+q3(x.q)+' '+x.u,c:x.d<7?'var(--pcb)':x.d<14?'var(--pcw)':'var(--pc3)'}))})+'<p class="mu mdb-fn">أحمر: أقل من أسبوع، برتقالي: أقل من أسبوعين. حسب متوسط الصرف للإنتاج آخر 60 يومًا.</p>':PC.noData('يظهر بعد أول صرف خامات للإنتاج.'));
  const ord=i=>((D.mfg||{}).orders||[]).find(o=>o.id===i),rn=PC.panel('أوامر جارية',(t.run||[]).length?T(['الأمر','المنتج','الكمية','التسليم','الحالة','إجراءات'],t.run.map(o=>[ddl('vmo',o.i,esc(o.n),'فتح الأمر'),esc(o.p),q3(o.q)+' '+esc(o.u),o.due?`<span class="${o.due<today()?'pc-up':''}">${esc(o.due)}</span>`:'—',PC.chip(o.st),ord(o.i)&&PC.nextBtn?PC.nextBtn(ord(o.i)):'']),'data-notf'):'<p class="mdb-ok">لا توجد أوامر جارية.</p>',PC.canW()&&canA('m_mo','saveMO')&&tabOn('m_mo')?'<button type="button" class="b s g" data-a="nmo" data-i="">+ أمر إنتاج</button>':'');
  return h+gridW(rn,cv)};
V.m_dash=()=>board('mfg');

/* ==== الحسابات ==== */
VW.acc=d=>{const k=d.k,c=d.c,t=d.t,L=D.acc||{};
  const h0=kpis([
   k.rev&&{l:'الإيرادات',old:['إجمالي الإيرادات'],v:N(m0(k.rev.v)),c:chg(k.rev.v,k.rev.p,1),s:prevT(k.rev.p),dr:'acc.rev'},
   k.gross&&{l:'مجمل الربح',old:['مجمل الربح'],v:N(m0(k.gross.v)),c:chg(k.gross.v,k.gross.p,1),s:k.gross.m===null?'':'الهامش '+pc(k.gross.m)+(k.gross.mp===null?'':'، السابق '+pc(k.gross.mp)),dr:'acc.gross'},
   k.opex&&{l:'المصروفات بدون تكلفة المبيعات',old:['إجمالي المصروفات'],v:N(m0(k.opex.v)),c:chg(k.opex.v,k.opex.p,-1),s:k.opex.m===null?prevT(k.opex.p):pc(k.opex.m)+' من الإيرادات',dr:'acc.opex'},
   k.net&&{l:k.net.v<0?'صافي الخسارة':'صافي الربح',old:['صافي الربح'],v:N(m0(k.net.v)),bad:k.net.v<0,c:chg(k.net.v,k.net.p,1),s:prevT(k.net.p),dr:'acc.net'},
   k.cash&&{l:'النقدية والبنوك الآن',old:['النقدية والبنوك'],v:N(m0(k.cash.v)),bad:k.cash.v<0,s:k.run?'تغطي مدفوعات '+days(k.run.v):'',dr:'acc.bal'},
   k.cin&&{l:'صافي حركة النقدية',v:N((k.cin.v-k.cout.v>0?'+':'')+m0(k.cin.v-k.cout.v)),bad:k.cin.v<k.cout.v,s:'مقبوض '+N(m0(k.cin.v))+'، مدفوع '+N(m0(k.cout.v)),dr:'acc.cash'},
   k.ar&&{l:'مستحق على العملاء',v:N(m0(k.ar.v)),s:k.ar.late>0?'منها متأخر '+N(m0(k.ar.late)):'لا يوجد متأخر',dr:'sal.ar'},
   k.ap&&{l:'مستحق للموردين',old:['مستحق للموردين'],v:N(m0(k.ap.v)),bad:k.ap.late>0,s:k.ap.late>0?'منها متأخر '+N(m0(k.ap.late)):'لا يوجد متأخر',dr:'proc.ap'}]);
  const F=c.fc,fr=(l,v,s,o={})=>`<div class="${o.c||''}"><span>${l}${o.n?`<small>${o.n}</small>`:''}</span><b class="${v<0&&o.c?'neg':''}">${N((s||'')+m0(Math.abs(v))+(v<0&&o.c?'-':''))}</b></div>`;
  const fc=F&&PC.panel('توقع النقدية بعد 30 يومًا',`<div class="mdb-fc">${fr('النقدية الآن',F.cash,'')}${fr('يستحق على العملاء خلالها',F.inn,'+')}${fr('يستحق للموردين خلالها',F.out,'−',{n:'شامل المتأخر لهم'})}${fr('مدفوعات أخرى متوقعة',F.oth,'−',{n:'متوسط الشهر: رواتب وإيجارات ومصروفات'})}<div class="tt${F.end<0?' bad':''}"><span>المتوقع في ${dL(F.to)}</span><b>${N(m0(F.end))}</b></div></div>${F.late>0?`<p class="mdb-wi"><span>لو حصّلت متأخرات العملاء كلها (${N(m0(F.late))})</span><b>${N(m0(F.end+F.late))}</b></p>`:''}${F.out-F.apl>0.5&&F.end<0?`<p class="mdb-wi"><span>لو سددت المتأخر للموردين فقط الآن</span><b>${N(m0(F.end+F.out-F.apl))}</b></p>`:''}<p class="mu mdb-fn">متأخرات العملاء غير محسوبة في التوقع لأن موعد تحصيلها غير مؤكد. أوامر التوريد التي لم تُستلم غير محسوبة أيضًا.</p>`);
  let h=h0+gridW(actions(d),fc);
  if(c.trend){const R=Object.keys(c.trend).map(x=>{const v=c.trend[x];return{k:x,v:[v[0],r2(v[1]+v[2])],x:[['صافي الربح',m0(v[0]-v[1]-v[2])]]}});h+=grid(PC.panel('الإيرادات وإجمالي المصروفات شهريًا',bars({rows:R,series:['الإيرادات','المصروفات وتكلفة المبيعات'],col:[PCR()[0],PCR()[1]],dr:[drM('acc.rev'),drM('acc.exp')]})),c.cash&&PC.panel('المقبوض والمدفوع شهريًا',bars({rows:Object.keys(c.cash).map(x=>({k:x,v:c.cash[x],x:[['الصافي',m0(c.cash[x][0]-c.cash[x][1])]]})),series:['المقبوض','المدفوع'],col:[PCR()[2],PCR()[1]],dr:[drM('acc.cash','i'),drM('acc.cash','o')]})))}
  else if(c.cash)h+=PC.panel('المقبوض والمدفوع شهريًا',bars({rows:Object.keys(c.cash).map(x=>({k:x,v:c.cash[x],x:[['الصافي',m0(c.cash[x][0]-c.cash[x][1])]]})),series:['المقبوض','المدفوع'],col:[PCR()[2],PCR()[1]],dr:[drM('acc.cash','i'),drM('acc.cash','o')]}));
  let ie='';if(k.rev){const r=(l,x,dir,b,F)=>[b?`<b>${l}</b>`:l,mx(b?`<b>${N(m0(x.v))}</b>`:N(m0(x.v)),F,'','','',l),k.rev.v?pc(x.v/k.rev.v*100):'—',x.p?mx(N(m0(x.p)),F,'','','',l+' (السابق)',d.pf,d.pt):N(m0(x.p)),pcv(x.v,x.p,dir)];ie=PC.panel('ملخص قائمة الدخل',T(['البند','الفترة','من الإيرادات','السابق','التغير'],[r('الإيرادات',k.rev,1,0,'acc.rev'),r('تكلفة المبيعات',k.cogs,0,0,'acc.cogs'),r('مجمل الربح',k.gross,1,1,'acc.gross'),r('المصروفات',k.opex,-1,0,'acc.opex'),r('صافي الربح',k.net,1,1,'acc.net')],'data-notf data-nocard'),tabOn('c_rep')?'<button type="button" class="b s o" data-a="dgo" data-i="c_rep">قائمة الدخل</button>':'')}
  const ex=(t.exp||[]).length?PC.panel('أكبر المصروفات وتغيرها',T(['المصروف','الفترة','السابق','التغير'],t.exp.filter(x=>x.v>0||x.p>0).slice(0,8).map(x=>[esc(x.n),x.v?mx(N(m0(x.v)),'acc.exp',x.i,'','',x.n):N(m0(x.v)),x.p?mx(N(m0(x.p)),'acc.exp',x.i,'','',x.n+' (السابق)',d.pf,d.pt):'—',x.p?sgn((x.v-x.p)/Math.abs(x.p)*100,-1,n0,'%'):'<span class="mu">جديد</span>']),'data-notf data-nocard')):'';
  h+=grid(ie,ex);
  const cs=(t.cash||[]).length?PC.panel('الخزائن والبنوك',T(['الحساب','وارد الفترة','صادر الفترة','الرصيد الآن'],t.cash.map(x=>[esc(x.n),...[['drh',x.a],['crh',x.b]].map(z=>z[1]?ddl('why',WHY('a',x.i,{p:z[0],from:d.from,to:d.to,proj:B.proj?(pjf(B.proj)||{}).id||'':''}),N(m0(z[1])),'الحركات المكوِّنة للرقم'):N(m0(z[1]))),ddl('mdo','acc|'+x.i,`<b class="${x.v<0||(x.min&&x.v<x.min)?'pc-up':''}">${N(f(x.v))}</b>`,'حركات الحساب')]),'data-notf data-nocard'),goB('acc|c_bk','البنوك والخزينة')):'';
  const bd=(t.bud||[]).length?PC.panel('الموازنة مقابل الصرف',`<div class="mdb-bd">${t.bud.map(x=>{const o=x.pc>100,w=!o&&x.tm>=20&&x.fc>x.b*1.05;return `<div><p><b>${esc(x.n)}</b><small>${esc(x.pj)}، حتى ${esc(x.to)}</small></p><p><b class="${o?'pc-up':''}">${N(m0(x.a))}</b><small>من ${N(m0(x.b))} (${n0(x.pc)}%)</small></p><i data-tip="${esc(`<b>${esc(x.n)}</b><br>المنصرف: ${m0(x.a)}<br>الموازنة: ${m0(x.b)}<br>المتوقع آخر المدة: ${m0(x.fc)}<br>مضى من المدة: ${n0(x.tm)}%`)}" tabindex="0"><u style="width:${Math.min(100,x.pc).toFixed(1)}%;background:${o?'var(--pcb)':w?'var(--pcw)':'var(--pc3)'}"></u><s style="inset-inline-start:${Math.min(100,x.tm).toFixed(1)}%"></s></i></div>`}).join('')}</div><p class="mu mdb-fn">العلامة الرأسية هي ما مضى من مدة الموازنة. الصرف بعدها أسرع من الخطة.</p>`,goB('acc|c_bvr','تقرير الموازنة')):'';
  h+=grid(cs,bd);
  if(!h)return '<div class="box mu">لا توجد مؤشرات متاحة لدورك في هذه اللوحة.</div>';
  return h+`<p class="mu">${L.closedTo?'الفترة مُقفلة حتى '+esc(L.closedTo)+'. ':'لا توجد فترة مُقفلة. '}${L.start?'بداية التطبيق المحاسبي: '+esc(L.start)+'.':''}</p>`};
V.c_dash=()=>board('acc');

/* ---------- التنسيق ---------- */
const css=()=>{if(document.getElementById('mdb-css'))return;const s=document.createElement('style');s.id='mdb-css';s.textContent=`
.mdb-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 6px}.mdb-bar h2{margin:0;margin-inline-end:auto;font-size:calc(21px*var(--fz,1));color:var(--t)}
.mdb-sg{display:inline-flex;gap:2px;padding:3px;border-radius:var(--rb,10px);background:var(--c);border:1px solid var(--l)}.mdb-sg button{border:0;background:none;color:var(--m);font:inherit;font-size:calc(13.5px*var(--fz,1));font-weight:500;padding:0 12px;min-height:34px;border-radius:calc(var(--rb,10px) - 3px);cursor:pointer;white-space:nowrap}.mdb-sg button:hover{color:var(--t)}.mdb-sg button.on{background:var(--p);color:var(--pk,#fff)}
.mdb-bar select{width:auto;min-width:130px;max-width:220px}.mdb-rf{display:grid;place-items:center;width:40px;height:40px;border:1px solid var(--l);border-radius:var(--rb,10px);background:var(--c);color:var(--t);cursor:pointer}.mdb-rf.on svg{animation:mdbs 1s linear infinite}@keyframes mdbs{to{transform:rotate(360deg)}}
:is(.mdb-sg button,.mdb-rf,.mdb-r,.mdb-a,.mdb-k.lk):focus-visible{outline:2.5px solid var(--p);outline-offset:1px}
.mdb-cap{margin:0 0 14px;color:var(--m);font-size:calc(13px*var(--fz,1))}.mdb-cu{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:4px 0 8px}.mdb-cu label{display:flex;align-items:center;gap:6px;color:var(--m)}.mdb-cu input{width:auto}
.mdb-b{transition:opacity .2s}.mdb-b.ld{opacity:.55}.mdb-er{text-align:center;padding:40px 16px}
.mdb-s1,.mdb-s2{border-radius:12px;background:linear-gradient(90deg,var(--c),color-mix(in srgb,var(--m) 9%,var(--c)),var(--c));background-size:200% 100%;animation:mdbk 1.4s linear infinite}.mdb-s1{height:104px}.mdb-s2{height:300px}@keyframes mdbk{to{background-position:-200% 0}}
.mdb{container-type:inline-size}.mdb-kk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}.mdb-kk.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.mdb-kk.n5{grid-template-columns:repeat(5,minmax(0,1fr))}.mdb-kk.n1,.mdb-kk.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
@container (min-width:1080px){.mdb-kk.n6{grid-template-columns:repeat(6,minmax(0,1fr))}.mdb-kk.n6 .card.mdb-k{padding-inline:14px}#v .mdb-kk.n6 .mdb-k h2{font-size:calc(22px*var(--fz,1))}}@container (max-width:860px){.mdb .pc-g,.mdb .pc-g.w{grid-template-columns:minmax(0,1fr)}}@container (max-width:900px){.mdb-kk.n4,.mdb-kk.n5{grid-template-columns:repeat(3,minmax(0,1fr))}}
#v .mdb-kk .card.mdb-k{justify-content:flex-start;min-height:0;min-width:0;container-type:normal;background:var(--c);padding:14px 16px;gap:2px}#v .mdb-k small.mu{font-size:calc(13px*var(--fz,1));line-height:1.5}#v .mdb-k h2{font-size:calc(24px*var(--fz,1));line-height:1.4;margin:2px 0;font-variant-numeric:tabular-nums;white-space:nowrap}.mdb-k h2 s{text-decoration:none;font-size:.58em;font-weight:500;color:var(--m)}#v .mdb-k.bad h2{color:var(--pcb)}.mdb-mu{display:inline-block;font-size:.62em;margin-inline-end:6px}
.mdb-k.lk{cursor:pointer}@media(hover:hover){.mdb-k.lk:hover{border-color:var(--p)}}
.mdb-ks{display:flex;flex-wrap:wrap;align-items:center;gap:3px 8px;font-size:calc(12.5px*var(--fz,1));color:var(--m);line-height:1.6}
.mdb-d{font-weight:600;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--m) 12%,transparent);color:var(--t);white-space:nowrap}.mdb-d.up{background:color-mix(in srgb,var(--pcg) 15%,transparent);color:var(--pcg)}.mdb-d.dn{background:color-mix(in srgb,var(--pcb) 13%,transparent);color:var(--pcb)}
.mdb .pc-g{align-items:stretch}.mdb .pc-g>.box{min-width:0}.mdb .pc-h{margin-bottom:12px}.mdb .neg{color:var(--pcb)}
.mdb-al{display:grid}.mdb-a{display:grid;grid-template-columns:58px minmax(0,1fr) auto 16px;align-items:center;gap:4px 12px;padding:10px 6px;border-top:1px solid var(--l);cursor:pointer}.mdb-a:first-child{border-top:0}.mdb-a .pc-chip{text-align:center;padding-inline:0}.mdb-a p{margin:0;min-width:0}.mdb-a p b{display:block;font-weight:600;line-height:1.6}.mdb-a p small{display:block;color:var(--m);line-height:1.6;font-size:calc(12.5px*var(--fz,1))}.mdb-av{text-align:end}.mdb-av b{display:block;font-size:calc(17px*var(--fz,1));line-height:1.4;font-variant-numeric:tabular-nums}.mdb-av small{color:var(--m);white-space:nowrap;font-variant-numeric:tabular-nums}.mdb-a>svg{color:var(--m)}@media(hover:hover){.mdb-a:hover{background:var(--s)}}
.mdb-mr{margin-top:8px}.mdb-ok{margin:0;padding:22px 8px;text-align:center;color:var(--m)}.mdb-dn{margin:0 0 6px}
.mdb-ch{--h:var(--H)}.mdb-c{padding-inline:3px}.pc-b.mdb-c>span{white-space:nowrap;overflow-wrap:normal}@container (max-width:560px){.mdb-ch{--h:190px}.pc-b.mdb-c>span{font-size:10.5px}.mdb-c:not(:last-child) em{display:none}}.mdb-c .pc-bs u{position:relative;flex:0 1 34px;max-width:34px;height:100%;text-decoration:none}.mdb-c .pc-bs u i{position:absolute;inset-inline:0;max-width:none}.mdb-c em.lo{bottom:auto;top:100%}.mdb-c.lk{cursor:pointer}
.mdb-rk{display:grid;gap:4px}.mdb-r{display:grid;grid-template-columns:minmax(0,1fr) auto 40px;align-items:baseline;gap:4px 8px;border:0;background:none;color:var(--t);font:inherit;font-size:calc(13.5px*var(--fz,1));text-align:start;padding:7px 8px;margin-inline:-8px;border-radius:8px}button.mdb-r{cursor:pointer}button.mdb-r:disabled{cursor:default;opacity:.6}.mdb-r>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mdb-r b{font-weight:600;font-variant-numeric:tabular-nums}.mdb-r small{color:var(--m);text-align:end}.mdb-r>i{grid-column:1/-1;height:9px;border-radius:4px;background:var(--s);overflow:hidden}.mdb-r u{display:block;height:100%;border-radius:0 4px 4px 0;border-start-start-radius:0;border-end-start-radius:0;border-start-end-radius:4px;border-end-end-radius:4px}@media(hover:hover){button.mdb-r:not(:disabled):hover{background:var(--s)}}
.mdb-t{overflow-x:auto}.mdb .lst{display:none}.mdb-t table{width:100%}.mdb-t td{font-variant-numeric:tabular-nums}.mdb-fn{margin:10px 0 0;font-size:calc(12.5px*var(--fz,1));line-height:1.7}
.mdb-sh{display:inline-grid;grid-template-columns:54px auto;align-items:center;gap:7px}.mdb-sh::before{content:'';grid-area:1/1;height:7px;border-radius:4px;background:var(--s)}.mdb-sh i{grid-area:1/1;height:7px;border-radius:4px;background:var(--pc1)}.mdb-sh b{font-weight:500}
.mdb-fc{display:grid}.mdb-fc>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:9px 2px;border-bottom:1px solid var(--l)}.mdb-fc small{display:block;color:var(--m);font-size:calc(12px*var(--fz,1))}.mdb-fc b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.mdb-fc .tt{border:0;margin-top:8px;padding:12px 14px;border-radius:10px;background:color-mix(in srgb,var(--pcg) 12%,var(--c));font-weight:600}.mdb-fc .tt b{font-size:calc(21px*var(--fz,1))}.mdb-fc .tt.bad{background:color-mix(in srgb,var(--pcb) 11%,var(--c))}.mdb-fc .tt.bad b{color:var(--pcb)}
.mdb-wi{display:flex;justify-content:space-between;gap:12px;margin:10px 2px 0}.mdb-wi b{font-variant-numeric:tabular-nums;white-space:nowrap}.mdb-bd{display:grid;gap:14px}.mdb-bd>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px}.mdb-bd p{margin:0}.mdb-bd p+p{text-align:end}.mdb-bd p b{display:block;font-weight:600}.mdb-bd small{color:var(--m)}.mdb-bd i{grid-column:1/-1;position:relative;display:block;height:10px;margin:4px 0;border-radius:4px;background:var(--s)}.mdb-bd i u{display:block;height:100%;border-radius:4px}.mdb-bd i s{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--t)}
#mdpt td{vertical-align:middle}
.mdb-t table[data-nocard] td,.mdb-t table[data-nocard] th{padding-inline:8px}@media(max-width:620px){.mdb-t table[data-nocard]{font-size:calc(12.5px*var(--fz,1))}.mdb-t table[data-nocard] :is(td,th){padding-inline:5px}.mdb-bar h2{flex:1 1 60%}.mdb-sg{order:3;flex:1 1 100%;overflow-x:auto;scrollbar-width:none}.mdb-sg button{flex:1 0 auto;min-height:40px}.mdb-bar select{order:4;flex:1 1 100%;max-width:none}
 .mdb-kk,.mdb-kk.n4,.mdb-kk.n5,.mdb-kk.n6{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mdb-kk .card:last-child:nth-child(odd){grid-column:1/-1}#v .mdb-kk .card.mdb-k{padding:11px 12px}#v .mdb-k h2{font-size:calc(19px*var(--fz,1))}#v .mdb-k small.mu{font-size:calc(12px*var(--fz,1))}.mdb-ks{font-size:calc(11.5px*var(--fz,1))}
 .mdb-a{grid-template-columns:minmax(0,1fr) auto;padding:12px 4px}.mdb-a .pc-chip{grid-column:1;justify-self:start;padding-inline:10px}.mdb-a p{grid-column:1;grid-row:2}.mdb-av{grid-column:2;grid-row:1/3}.mdb-a>svg{display:none}}
@media(prefers-reduced-motion:reduce){.mdb-s1,.mdb-s2,.mdb-rf.on svg{animation:none}}
@media print{.mdb-sg,.mdb-rf,.mdb-mr{display:none}}
`;document.head.appendChild(s)};
})();
