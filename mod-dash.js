/* =====================================================================
   mod-dash.js — داشبورد الشاشة الرئيسية (أسفل اختيار التطبيقات)
   - يُبنى من البيانات المحمّلة أصلًا في الواجهة (لا طلبات جديدة للخادم).
   - يظهر لكل مستخدم ما تتيحه صلاحياته فقط (محاسبة / مبيعات / مشتريات / إنتاج / موارد بشرية).
   - الرسوم بـ SVG/CSS بلا مكتبات خارجية، وبألوان الهوية (--p / --a) ويدعم الوضع الداكن.
   - الأرقام المرتبطة (أرصدة الخزائن، أكبر المدينين) هايبر لينك يفتح جدول الحركات.
   يُستدعى من launcher() في mod-ux.js عبر window.homeDash().
   ===================================================================== */
(()=>{
'use strict';
const Z=0.004;
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const nz=v=>(+v||0);
const AC=()=>D.acc||{};
const has=k=>{try{return avMods().includes(k)}catch(e){return false}};
/* هل الشاشة v ضمن مديول k ومتاحة لهذا المستخدم؟ (نفس قاعدة القائمة الجانبية) */
const canGo=(k,v)=>{try{return !!(MODS[k]&&MODS[k].has()&&MODS[k].nav().some(n=>n[0]===v&&tl(n[0])!=='x'))}catch(e){return false}};
const accOK=()=>{const a=AC();return !!(has('acc')&&a.linked&&a.role&&a.role!=='none'&&a.sum)};
const salOK=()=>{const s=D.sal;return !!(has('sal')&&s&&s.linked&&Array.isArray(s.sinv))};
const safe=fn=>{try{return fn()||''}catch(e){try{console.error('dashboard',e)}catch(_){}return ''}};

/* ---------- تنسيق الأرقام ---------- */
const money=v=>f(Math.round(nz(v)*100)/100).replace(/\.00$/,'');
const short=v=>{const a=Math.abs(v),s=v<0?'-':'';
  if(a>=1e6)return s+(a/1e6).toFixed(a>=1e7?0:1).replace(/\.0$/,'')+' مليون';
  if(a>=1e3)return s+(a/1e3).toFixed(a>=1e4?0:1).replace(/\.0$/,'')+' ألف';
  return s+Math.round(a)};
const nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p};

/* ---------- أيقونات ---------- */
const IC={
  wallet:'<path d="M3 7a2 2 0 012-2h12a2 2 0 012 2v1"/><path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2v-8a2 2 0 00-2-2H5"/><circle cx="16.5" cy="13" r="1.2"/>',
  chart:'<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3 3 0 010 5.6"/><path d="M18 14.8c1.8.6 3 2.2 3 4.7"/>',
  truck:'<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  coins:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
  chev:'<path d="M15 6l-6 6 6 6"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  refresh:'<path d="M20 11a8 8 0 10-.8 4.2"/><path d="M20 5v6h-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const ic=(k,n=20)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||''}</svg>`;

/* ---------- التنسيق ---------- */
const css=()=>{
  if(document.getElementById('hd-css'))return;
  const st=document.createElement('style');st.id='hd-css';
  st.textContent=`
.hd{width:100%;max-width:none;margin:0 0 56px;padding:0}
.hd-top{display:flex;align-items:center;gap:12px;margin:34px 4px 16px;flex-wrap:wrap}
.hd-top h2{margin:0;font-size:19px;color:var(--pt,var(--p));display:flex;align-items:center;gap:10px}
.hd-top h2:before{content:"";width:5px;height:22px;border-radius:4px;background:linear-gradient(var(--a),color-mix(in srgb,var(--a) 35%,var(--p)))}
.hd-top .d{color:var(--m);font-size:12.5px;margin-inline-start:auto}
.hd-rf{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;border:1px solid var(--l);background:var(--c);color:var(--m);cursor:pointer;transition:.18s}
.hd-rf:hover{color:var(--p);border-color:color-mix(in srgb,var(--p) 40%,var(--l));transform:rotate(60deg)}
.hd-k{display:grid;gap:14px;grid-template-columns:repeat(var(--n,4),minmax(0,1fr))}
@media(max-width:1040px){.hd-k{grid-template-columns:repeat(var(--n1,2),minmax(0,1fr))}}
@media(max-width:620px){.hd-k{grid-template-columns:repeat(2,minmax(0,1fr))}.hd-k>:last-child:nth-child(odd){grid-column:1/-1}}
.hd-kc{position:relative;display:block;width:100%;text-align:start;font:inherit;color:var(--t);background:var(--c);border:1px solid var(--l);border-radius:18px;padding:16px 16px 14px;box-shadow:var(--shd,0 1px 2px rgba(16,24,40,.05));overflow:hidden;transition:transform .18s,box-shadow .18s,border-color .18s}
button.hd-kc{cursor:pointer}
.hd-kc:before{content:"";position:absolute;inset-inline:0;top:0;height:3px;background:linear-gradient(90deg,var(--tone),transparent 85%)}
button.hd-kc:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--tone) 45%,var(--l));box-shadow:0 16px 30px -18px color-mix(in srgb,var(--tone) 60%,transparent)}
.hd-ki{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--tone) 13%,transparent);color:var(--tone)}
.hd-kl{color:var(--m);font-size:12.5px;margin-top:12px}
.hd-kv{font-size:26px;font-weight:800;letter-spacing:-.3px;line-height:1.3;font-variant-numeric:tabular-nums}
.hd-ks{margin-top:6px;font-size:12px;color:var(--m);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.hd-chip{padding:1px 9px;border-radius:99px;font-weight:700;font-size:11.5px}
.hd-up{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}
.hd-dn{background:color-mix(in srgb,#b3261e 13%,transparent);color:#b3261e}
.hd-sp{position:absolute;inset-inline-end:14px;top:18px}
.hd-g{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px;margin-top:14px}
.hd-p{grid-column:span var(--md,12);display:flex;flex-direction:column;background:var(--c);border:1px solid var(--l);border-radius:18px;padding:16px 18px 14px;box-shadow:var(--shd,0 1px 2px rgba(16,24,40,.05));min-width:0}
.hd-p h3{margin:0 0 6px;font-size:15px;color:var(--t);display:flex;align-items:center;gap:8px}
.hd-p h3 small{margin-inline-start:auto;color:var(--m);font-weight:400;font-size:12px}
@media(max-width:979px){.hd-p{grid-column:1/-1}}
@media(min-width:1600px){.hd-p{grid-column:span var(--lg,var(--md,12))}}
.hd-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));column-gap:14px;align-content:start}
.hd-ch{flex:1;min-height:250px;display:grid;grid-template-columns:48px minmax(0,1fr);grid-template-rows:minmax(0,1fr) 28px;margin-top:6px}
.hd-chy{grid-area:1/1;position:relative;margin-top:26px}
.hd-ty{position:absolute;inset-inline:0;bottom:calc(var(--k)*100%);transform:translateY(50%);font-size:10.5px;color:var(--m);white-space:nowrap}
.hd-chp{grid-area:1/2;position:relative;margin-top:26px}
.hd-chg i{position:absolute;inset-inline:0;height:0;border-top:1px dashed var(--l)}
.hd-chg i:first-child{border-top-style:solid}
.hd-chc{position:absolute;inset:0;display:flex}
.hd-cc{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}
.hd-cv{font-size:11.5px;font-weight:700;color:var(--t);margin-bottom:5px;white-space:nowrap}
.hd-cb{display:block;width:min(58%,72px);border-radius:10px 10px 3px 3px;background:linear-gradient(var(--p),color-mix(in srgb,var(--p) 38%,transparent))}
.hd-cc.cur .hd-cb{background:linear-gradient(var(--a),color-mix(in srgb,var(--a) 45%,transparent))}
.hd-chx{grid-area:2/2;display:flex}
.hd-chx span{flex:1;text-align:center;font-size:11.5px;color:var(--m);padding-top:9px}
.hd-chx span.cur{color:var(--t);font-weight:700}
.hd-r{margin:12px 0}
.hd-rt{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px}
.hd-rt>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hd-rt a.dd,.hd-rt b{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}
.hd a.dd,.hd-f a.dd{color:var(--pt,var(--p))}.hd a.dd:hover{color:var(--a)}
.hd-tr{height:8px;border-radius:99px;background:var(--s);margin-top:6px;overflow:hidden}
.hd-tr i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--p),color-mix(in srgb,var(--p) 50%,var(--a)))}
.hd-tr i.w{background:linear-gradient(90deg,#b3261e,color-mix(in srgb,#b3261e 55%,var(--a)))}
.hd-a{display:flex;align-items:center;gap:12px;width:100%;font:inherit;color:var(--t);text-align:start;background:transparent;border:0;border-radius:12px;padding:9px 8px;cursor:pointer;transition:background .15s}
.hd-a:hover{background:var(--s)}
.hd-ad{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none;background:var(--s);color:var(--m)}
.hd-a.on .hd-ad{background:color-mix(in srgb,var(--a) 20%,transparent);color:color-mix(in srgb,var(--a) 70%,#000)}
.hd-al{flex:1;font-size:13.5px}
.hd-an{min-width:30px;text-align:center;padding:1px 10px;border-radius:99px;font-weight:800;font-size:13px;background:var(--s);color:var(--m);font-variant-numeric:tabular-nums}
.hd-a.on .hd-an{background:var(--p);color:#fff}
.hd-a>svg:last-child{color:var(--m);opacity:.6;flex:none}
.hd-ok{display:flex;align-items:center;gap:10px;color:var(--ok);padding:14px 6px;font-size:13.5px}
.hd-rl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr));column-gap:32px;align-content:start}
.hd-f{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid var(--l)}
.hd-f:last-child{border-bottom:0}
.hd-fd{color:var(--m);font-size:12px;width:78px;flex:none;font-variant-numeric:tabular-nums}
.hd-ft{flex:1;min-width:0}
.hd-ft b{display:block;font-size:13.5px;font-weight:700}
.hd-ft small{color:var(--m);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hd-fa{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.hd-pill{padding:1px 9px;border-radius:99px;font-size:11.5px;font-weight:700;background:var(--s);color:var(--m);white-space:nowrap}
.hd-pill.ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}
.hd-pill.dr{background:color-mix(in srgb,var(--a) 22%,transparent);color:color-mix(in srgb,var(--a) 60%,#000)}
.hd-empty{color:var(--m);padding:16px 4px;font-size:13px}
@media(max-width:560px){.hd-kv{font-size:23px}.hd-fd{width:64px}.hd-ch{grid-template-columns:38px minmax(0,1fr);min-height:230px}.hd-ty{font-size:9.5px}.hd-cv{font-size:10.5px}}
@keyframes hdUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes hdW{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes hdG{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.hd-an-on .hd-kc,.hd-an-on .hd-p{animation:hdUp .55s ease both;animation-delay:calc(var(--i,0)*70ms)}
.hd-an-on .hd-tr i{transform-origin:right;animation:hdW .9s cubic-bezier(.2,.8,.2,1) both;animation-delay:.25s}
.hd-an-on .hd-cb{transform-origin:bottom;animation:hdG .8s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*70ms + .2s)}
@media(prefers-reduced-motion:reduce){.hd *{animation:none!important;transition:none!important}}
@media print{.hd{display:none}}
`;
  document.head.appendChild(st);
};

/* ---------- بطاقات المؤشرات ---------- */
const kpi=(i,o)=>{
  const go=o.go&&canGo(o.go.split('|')[0],o.go.split('|')[1]);
  const body=`<span class="hd-ki">${ic(o.icon)}</span>${o.spark||''}<div class="hd-kl">${esc(o.label)}</div>${o.html||`<div class="hd-kv" style="--len:${String(o.val).length}"><bdi dir="ltr">${o.val}</bdi></div>`}${o.sub?`<div class="hd-ks">${o.sub}</div>`:''}`;
  const st=`--tone:${o.tone};--i:${i}`;
  return go?`<button type="button" class="hd-kc" data-k="${o.k}" data-a="dhgo" data-i="${esc(o.go)}" style="${st}">${body}</button>`:`<div class="hd-kc" data-k="${o.k}" style="${st}">${body}</div>`;
};
const chip=(p,inv)=>{if(!isFinite(p))return '';const up=inv?p<=0:p>=0;return `<span class="hd-chip ${up?'hd-up':'hd-dn'}">${p>=0?'▲':'▼'} ${Math.abs(Math.round(p))}%</span>`};

/* مبيعات آخر 6 أشهر (قبل الضريبة) من حسابات المبيعات في دفتر الأستاذ: تشمل فواتير المبيعات والقيود اليدوية وأي مديول آخر
   يرحّل على حساب مبيعات، ولا تشمل المعكوس. (ما يُرجعه الخادم في D.sal.glSales: آخر 13 شهرًا، الأخير هو الشهر الحالي.)
   عند غياب بيانات الدفتر (خادم لم يُحدَّث بعد) تُحسب من فواتير المبيعات المرحّلة كما كانت. */
const salesSeries=()=>{
  const gl=D.sal&&Array.isArray(D.sal.glSales)&&D.sal.glSales.length>=6?D.sal.glSales:null;
  if(gl){const s6=gl.slice(-6).map(o=>({key:o.ym,label:MONTHS[(+String(o.ym).slice(5,7)||1)-1],v:nz(o.v)}));s6.gl=true;return s6}
  const t=today(),y=+t.slice(0,4),m=+t.slice(5,7)-1,ser=[],idx={};
  for(let i=5;i>=0;i--){const d=new Date(y,m-i,1);const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');idx[key]=ser.length;ser.push({key,label:MONTHS[d.getMonth()],v:0})}
  (D.sal.sinv||[]).forEach(x=>{if(['مسودة','ملغي'].includes(x.st))return;const k=String(x.date||'').slice(0,7);if(k in idx)ser[idx[k]].v+=nz(x.sub)});
  return ser;
};
const spark=ser=>{
  const W=84,H=34,mx=Math.max(1,...ser.map(o=>o.v)),n=ser.length;
  const pts=ser.map((o,i)=>[(W-4)*(1-i/(n-1))+2,H-4-(H-8)*Math.max(0,o.v)/mx]);   /* الأقدم يمينًا (اتجاه القراءة العربية) */
  const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const area=line+` L${pts[n-1][0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H} Z`;
  return `<svg class="hd-sp" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="hdsp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--tone);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--tone);stop-opacity:0"/></linearGradient></defs><path d="${area}" fill="url(#hdsp)"/><path d="${line}" fill="none" style="stroke:var(--tone)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[n-1][0].toFixed(1)}" cy="${pts[n-1][1].toFixed(1)}" r="2.6" style="fill:var(--tone)"/></svg>`;
};

const kpiList=()=>{
  const out=[];
  if(accOK()){const s=AC().sum;
    out.push({k:'cash',label:'النقدية والبنوك',val:money(s.cash),icon:'wallet',tone:'var(--p)',go:'acc|c_bk',
      sub:`<span>${(AC().accounts||[]).filter(a=>a.cash).length} حساب نقدي/بنكي</span>`});
  }
  let ser=null;
  if(salOK()){
    ser=salesSeries();const cur=ser[5].v,prev=ser[4].v;
    out.push({k:'sales',label:'مبيعات الشهر (قبل الضريبة)',val:money(cur),icon:'chart',tone:'var(--a)',go:'sal|s_dash',spark:spark(ser),
      sub:(prev>Z?chip((cur-prev)/prev*100)+'<span>عن الشهر السابق</span>':'<span>لا مبيعات في الشهر السابق للمقارنة</span>')});
    const custs=D.sal.custs||[],ar=custs.reduce((s,c)=>s+Math.max(0,nz(c.bal)),0),t=today();
    const open=(D.sal.sinv||[]).filter(x=>['مرحّل','مقبوض جزئيًا'].includes(x.st));
    const late=open.filter(x=>x.due&&x.due<t).reduce((s,x)=>s+Math.max(0,nz(x.total)-nz(x.paid)-nz(x.auto)-nz(x.returned)),0);
    out.push({k:'ar',label:'مستحق على العملاء',val:money(ar),icon:'users',tone:'var(--ok)',go:'sal|s_cus',
      sub:late>Z?`<span class="hd-chip hd-dn">متأخر ${money(late)}</span>`:`<span>${custs.filter(c=>nz(c.bal)>Z).length} عميل رصيده مدين</span>`});
  }
  if(accOK()){const s=AC().sum;
    out.push({k:'ap',label:'مستحق للموردين',val:money(s.ap),icon:'truck',tone:'#b3261e',go:'acc|c_ap',
      sub:`<span>التزامات قائمة</span>`});
    const pr=nz(s.profit);
    out.push({k:pr<0?'loss':'profit',label:pr<0?'صافي الخسارة':'صافي الربح',val:money(Math.abs(pr)),icon:'coins',tone:'var(--ink)',go:'acc|c_rep',
      sub:`<span>إيرادات ${short(nz(s.rev))}</span><span>مصروفات ${short(nz(s.exp))}</span>`});
  }
  /* إنتاج اليوم: المنفَّذ من المخطط، ولو لا أوامر اليوم يظهر إنتاج الشهر */
  if(has('mfg')&&D.mfg&&Array.isArray(D.mfg.orders)&&canGo('mfg','m_mo')){
    const t=today(),L=D.mfg.orders.filter(o=>o.st!=='ملغي'),T=L.filter(o=>(o.doneDate||o.date)===t),sm=(a,k)=>a.reduce((s,o)=>s+nz(o[k]),0);
    if(T.length){const pl=sm(T,'plan'),gd=sm(T.filter(o=>o.st==='مكتمل'),'good'),pc=pl>0?Math.min(100,Math.round(gd/pl*100)):0,C=2*Math.PI*39;
      out.splice(Math.min(1,out.length),0,{k:'prod',label:'إنتاج اليوم',val:'',go:'mfg|m_mo',tone:'var(--ink)',
        html:`<div class="hd-pr"><div><div class="hd-kv">${f(gd).replace(/\.00$/,'')}</div><div class="hd-ks">من ${f(pl).replace(/\.00$/,'')} وجبة</div></div><svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label="اكتمل ${pc}% من إنتاج اليوم"><circle cx="52" cy="52" r="39" fill="none" stroke="#fff" stroke-width="16"/>${pc?`<circle cx="52" cy="52" r="39" fill="none" stroke="var(--ink)" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(C*pc/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 52 52)"/>`:''}<text x="52" y="58" text-anchor="middle" font-size="17" font-weight="600" fill="var(--ink)">${pc}%</text></svg></div>`})}
    else{const M=L.filter(o=>o.st==='مكتمل'&&String(o.doneDate||o.date).slice(0,7)===t.slice(0,7));if(L.length)out.splice(Math.min(1,out.length),0,{k:'prod',label:'إنتاج الشهر',val:f(sm(M,'good')).replace(/\.00$/,''),go:'mfg|m_mo',tone:'var(--ink)',sub:'<span>لا توجد أوامر إنتاج اليوم</span>'})}
  }
  /* خامات تحت الحد الأدنى */
  if(has('inv')&&D.inv&&Array.isArray(D.inv.items)&&Array.isArray(D.inv.stock)&&canGo('inv','i_stock')){
    const q={};D.inv.stock.forEach(s=>{q[s.item]=nz(q[s.item])+nz(s.q)});
    const W=D.inv.items.filter(i=>i.active&&nz(i.min)>0&&nz(q[i.id])<nz(i.min)).sort((a,b)=>nz(q[a.id])/a.min-nz(q[b.id])/b.min);
    if(W.length)out.push({k:'low',label:'خامات تحت الحد الأدنى',val:'',go:'inv|i_stock',tone:'var(--ink)',
      html:`<div class="hd-lw">${W.slice(0,3).map(i=>`<span>${esc(i.name)}<b>${q3(nz(q[i.id]))} ${esc(i.unit||'')}</b></span>`).join('')}</div>`,sub:`<span>${W.length>3?'و'+(W.length-3)+' أصناف أخرى':'الرصيد أقل من الحد المحدد للصنف'}</span>`});
  }
  return {list:out,ser};
};

/* ---------- الرسم البياني للمبيعات (HTML/CSS مرن: يملأ عرض اللوحة وارتفاعها على أي شاشة) ---------- */
const salesPanel=ser=>{
  if(!ser)return '';
  const n=ser.length,tot=ser.reduce((s,o)=>s+o.v,0),mx=Math.max(...ser.map(o=>o.v)),top=nice(Math.max(mx*1.06,1));
  const head=`<h3>${ic('chart',18)} المبيعات الشهرية <small>آخر 6 أشهر${ser.gl?' من حسابات المبيعات':''} — الإجمالي ${money(tot)}</small></h3>`;
  if(tot<=Z)return head+'<div class="hd-empty">لا توجد مبيعات مرحّلة في آخر 6 أشهر.</div>';
  const ticks=[1,2,3,4].map(k=>`<span class="hd-ty" style="--k:${k/4}">${short(top*k/4)}</span>`).join('');
  const grid=[0,1,2,3,4].map(k=>`<i style="bottom:${k*25}%"></i>`).join('');
  const cols=ser.map((o,i)=>`<div class="hd-cc${i===n-1?' cur':''}" style="--i:${i}" title="${esc(o.label)}: ${esc(f(o.v))}">${o.v>0?`<span class="hd-cv">${short(o.v)}</span>`:''}<b class="hd-cb" style="height:${o.v>0?Math.max(1.5,o.v/top*100).toFixed(1):0}%"></b></div>`).join('');
  const xs=ser.map((o,i)=>`<span${i===n-1?' class="cur"':''}>${o.label}</span>`).join('');
  return head+`<div class="hd-ch" role="img" aria-label="المبيعات الشهرية لآخر 6 أشهر"><div class="hd-chy">${ticks}</div><div class="hd-chp"><div class="hd-chg">${grid}</div><div class="hd-chc">${cols}</div></div><div class="hd-chx">${xs}</div></div>`;
};
/* ---------- بانتظار الإجراء ---------- */
const actionsPanel=()=>{
  const it=[],dr=x=>x&&x.st==='مسودة',vt=t=>['REC','PAYV'].includes(String(t).replace(/^REV-/,''));
  const add=(label,n,go)=>{const p=go.split('|');if(canGo(p[0],p[1]))it.push({label,n,go})};
  if(salOK()){
    add('فواتير مبيعات مسودة',(D.sal.sinv||[]).filter(dr).length,'sal|s_inv');
    add('طلبات مناسبات مسودة',(D.sal.ords||[]).filter(dr).length,'sal|s_ord');
  }
  if(has('proc')&&AC().linked&&Array.isArray(AC().pinv))add('فواتير مشتريات مسودة',AC().pinv.filter(dr).length,'proc|p_inv');
  if(has('mfg')&&D.mfg&&Array.isArray(D.mfg.orders)&&['admin','manager'].includes(D.mfg.role))add('أوامر إنتاج بانتظار الاعتماد',D.mfg.orders.filter(x=>x.st==='مخطط').length,'mfg|m_mo');
  if(accOK()&&Array.isArray(AC().je)){
    add('قيود يومية مسودة',AC().je.filter(j=>dr(j)&&!vt(j.type)).length,'acc|c_je');
    add('سندات قبض وصرف مسودة',AC().je.filter(j=>dr(j)&&vt(j.type)).length,'acc|c_vch');
  }
  if(has('proc')&&['admin','approver'].includes((D.user||{}).role)&&Array.isArray(D.pr))add('طلبات شراء جديدة للاعتماد',D.pr.filter(p=>p.st==='جديد').length,'proc|p_pr');
  if(has('hr')&&D.hr&&Array.isArray(D.hr.leaves))add('إجازات بانتظار الاعتماد',D.hr.leaves.filter(l=>l.st==='معلقة').length,'hr|h_lv');
  if(!it.length)return '';
  it.sort((a,b)=>b.n-a.n);
  const pend=it.reduce((s,x)=>s+x.n,0);
  const rows=it.slice(0,Math.min(8,Math.max(5,it.filter(x=>x.n).length))).map(x=>`<button type="button" class="hd-a${x.n?' on':''}" data-a="dhgo" data-i="${esc(x.go)}"><span class="hd-ad">${ic('doc',18)}</span><span class="hd-al">${esc(x.label)}</span><b class="hd-an">${x.n}</b>${ic('chev',16)}</button>`).join('');
  return `<h3>${ic('clock',18)} بانتظار الإجراء <small>${pend?pend+' مستند':'لا شيء معلّق'}</small></h3>${pend?'':`<div class="hd-ok">${ic('check',20)} لا توجد مستندات مسودة أو معلّقة.</div>`}<div class="hd-acts">${rows}</div>`;
};

/* ---------- أرصدة الخزائن والبنوك / أكبر المدينين ---------- */
const cashPanel=()=>{
  if(!accOK())return '';
  const bal=AC().bal||{},L=(AC().accounts||[]).filter(a=>a.cash).map(a=>({a,b:nz(bal[a.id])})).sort((x,y)=>y.b-x.b);
  if(!L.length)return '';
  const tot=L.reduce((s,x)=>s+Math.max(0,x.b),0)||1;
  return `<h3>${ic('wallet',18)} الخزائن والبنوك <small>الإجمالي ${money(AC().sum.cash)}</small></h3>`+L.slice(0,6).map(x=>
    `<div class="hd-r"><div class="hd-rt"><span>${esc(x.a.code+' · '+x.a.name)}</span>${ddl('acm',x.a.id,`<span style="color:${x.b<-Z?'#b3261e':'inherit'}">${money(x.b)}</span>`,'عرض حركات الحساب')}</div><div class="hd-tr"><i style="width:${Math.max(x.b>Z?3:0,Math.round(Math.max(0,x.b)/tot*100))}%"></i></div></div>`).join('');
};
const debtorsPanel=()=>{
  if(!salOK())return '';
  const top=(D.sal.custs||[]).filter(c=>nz(c.bal)>Z).sort((a,b)=>nz(b.bal)-nz(a.bal)).slice(0,6);
  if(!top.length)return `<h3>${ic('users',18)} أكبر المستحقات على العملاء</h3><div class="hd-ok">${ic('check',20)} لا توجد مستحقات على العملاء.</div>`;
  const mx=nz(top[0].bal)||1;
  return `<h3>${ic('users',18)} أكبر المستحقات على العملاء <small>اضغط الرقم لعرض الحركات</small></h3>`+top.map(c=>
    `<div class="hd-r"><div class="hd-rt"><span>${esc(c.name)}</span>${ddl('mvc',c.id,money(c.bal),'عرض حركات العميل')}</div><div class="hd-tr"><i class="w" style="width:${Math.max(3,Math.round(nz(c.bal)/mx*100))}%"></i></div></div>`).join('');
};

/* ---------- آخر الحركات ---------- */
const recentPanel=()=>{
  const items=[];
  if(salOK())(D.sal.sinv||[]).filter(x=>x.st!=='ملغي').slice(0,8).forEach(x=>items.push({d:String(x.date||''),no:x.no,t:'فاتورة مبيعات',w:x.partyName||x.custName||'',a:nz(x.total),st:x.st,l:esc(x.no)}));
  if(accOK()&&Array.isArray(AC().je))AC().je.filter(j=>j.st!=='مسودة').slice(0,8).forEach(j=>{
    const a=(j.lines||[]).reduce((s,l)=>s+nz(l.dr),0);
    items.push({d:String(j.date||''),no:j.no,t:/^(REV-)?(REC|PAYV)$/.test(String(j.type))?'سند':'قيد يومية',w:j.memo||'',a,st:j.st,l:ddl('vje2',j.id,esc(j.no),'فتح القيد')});
  });
  if(!items.length)return '';
  items.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
  return `<h3>${ic('doc',18)} آخر الحركات</h3><div class="hd-rl">`+items.slice(0,8).map(x=>
    `<div class="hd-f"><span class="hd-fd">${esc(x.d)}</span><div class="hd-ft"><b>${esc(x.t)} ${x.l}</b><small>${esc(x.w||'—')}</small></div><span class="hd-fa">${money(x.a)}</span><span class="hd-pill${x.st==='مرحّل'||x.st==='مقبوض'?' ok':x.st==='مسودة'?' dr':''}">${esc(x.st||'')}</span></div>`).join('')+'</div>';
};

/* ---------- التجميع ---------- */
const anim=()=>{const n=Date.now(),ok=n-(window.__hdT||0)>20000;if(ok)window.__hdT=n;return ok};
/* md = عدد أعمدة اللوحة (من 12) على الشاشات المتوسطة، lg = على الشاشات العريضة (≥1600px)؛ أقل من 980px كل لوحة بعرض كامل */
const wrap=(html,md,lg,i,p='')=>html?`<div class="hd-p" data-p="${p}" style="--i:${i+4};--md:${md};--lg:${lg}">${html}</div>`:'';

window.homeDash=()=>{
  if(!D.user)return '';
  css();
  const K=safe(()=>kpiList())||{list:[],ser:null};
  const kp=(K.list||[]).map((o,i)=>kpi(i,o)).join('');
  const sales=safe(()=>salesPanel(K.ser)),acts=safe(actionsPanel),cash=safe(cashPanel),debt=safe(debtorsPanel),rec=safe(recentPanel);
  /* الصف الأول: الرسم + بانتظار الإجراء */
  const r1=[sales,acts].filter(Boolean),a2=r1.length===2;
  let panels=r1.map((h,i)=>wrap(h,a2?(i?5:7):12,a2?(i?5:7):12,i,h===sales?'sales':'acts')).join('');
  /* الصف الثاني: الخزائن + أكبر المدينين + آخر الحركات (ثلاث لوحات متجاورة على الشاشات العريضة) */
  const r2=[['c',cash],['d',debt],['r',rec]].filter(x=>x[1]),n2=r2.length;
  panels+=r2.map((x,i)=>wrap(x[1],n2===3?(x[0]==='r'?12:6):n2===2?6:12,n2===3?4:n2===2?6:12,i+2)).join('');
  if(!kp&&!panels)return '';
  const d=new Date().toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  return `<section class="hd${anim()?' hd-an-on':''}" aria-label="لوحة المؤشرات"><div class="hd-top"><h2>أهلًا، ${esc(D.user.name)}</h2><span class="d">${esc(d)}</span><button type="button" class="hd-rf" data-a="dhref" title="تحديث البيانات" aria-label="تحديث البيانات">${ic('refresh',17)}</button></div>${kp?`<div class="hd-k" style="--n:${K.list.length};--n1:${K.list.length>=5?3:Math.min(K.list.length,K.list.length===4?2:3)}">${kp}</div>`:''}<div class="hd-g">${panels}</div></section>`;
};

/* التنقل من الداشبورد: مديول|شاشة */
A.dhgo=i=>{const p=String(i||'').split('|');if(!p[0])return;A.mod(p[0]);if(p[1])A.go(p[1])};
A.dhref=async()=>{try{await load()}catch(e){toast(e.message,1)}};
})();
