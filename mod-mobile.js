/* =====================================================================
   mod-mobile.js — توافق الهواتف واللمس (يُحمَّل بعد mod-tbl.js)
   ١) لوحة سفلية (sheet) موحّدة: القوائم الطويلة، قوائم المسار، خيارات الشريط العلوي، ترتيب وتصفية الجداول
   ٢) قوائم الاختيار الطويلة تُفتح كلوحة بخيارات كبيرة وبحث اختياري، بلا لوحة مفاتيح تغطي الخيارات
   ٣) جداول القوائم وبنود المستندات تتحول لبطاقات على الهاتف (نفس الجدول ونفس الأزرار)، والتقارير الرقمية تُمرَّر أفقيًا وأول عمود ثابت
   ٤) زر الرجوع في الهاتف/المتصفح يرجع داخل النظام (يغلق النافذة أولًا ثم الشاشة السابقة) ورابط لكل شاشة
   ٥) تنزيل الملفات على iPhone والتطبيق المثبّت عبر «حفظ / مشاركة»
   ===================================================================== */
(()=>{
'use strict';
const MQ=matchMedia('(max-width:760px)'),TQ=matchMedia('(pointer:coarse)');
window.isM=()=>MQ.matches;
window.isT=()=>TQ.matches;
const X='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
/* سفاري على iPhone لا يرسل النقر للصفحة من عنصر غير زر إلا بوجود مستمع لمس */
document.addEventListener('touchstart',()=>{},{passive:true});

/* ---------- ١) اللوحة السفلية ---------- */
let SH=null;
const host=()=>[...document.querySelectorAll('dialog[open]')].filter(d=>d.id!=='ldr').pop()||document.body;
window.sheetOpen=()=>!!SH;
window.sheetClose=()=>{if(!SH)return;const s=SH;SH=null;s.el.classList.remove('on');document.documentElement.classList.remove('sht-on');setTimeout(()=>s.el.remove(),180);if(s.o.onClose)try{s.o.onClose()}catch(e){}};
/* o={title,html,search:نص الحقل أو فارغ,onSearch,onClose,cls} */
window.sheet=o=>{
  if(SH)sheetClose();
  const w=document.createElement('div');w.className='sht '+(o.cls||'');
  w.innerHTML=`<div class="sht-bg"></div><div class="sht-p" role="dialog" aria-modal="true" aria-label="${esc(o.title||'')}"><div class="sht-h"><b>${esc(o.title||'')}</b><button type="button" class="sht-x" aria-label="إغلاق">${X}</button></div>${o.search?`<div class="sht-q"><input type="search" placeholder="${esc(o.search)}" autocomplete="off"></div>`:''}<div class="sht-b">${o.html||''}</div></div>`;
  host().appendChild(w);SH={el:w,o};document.documentElement.classList.add('sht-on');if(window.navGuard)navGuard();
  requestAnimationFrame(()=>w.classList.add('on'));
  w.querySelector('.sht-bg').onclick=w.querySelector('.sht-x').onclick=e=>{e.stopPropagation();sheetClose()};
  const q=w.querySelector('.sht-q input');if(q&&o.onSearch)q.oninput=()=>o.onSearch(q.value,w.querySelector('.sht-b'));
  return w};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SH){e.preventDefault();e.stopPropagation();sheetClose()}},true);

/* قائمة خيارات: لوحة سفلية على الهاتف، وقائمة منسدلة بجوار الزر على الكمبيوتر
   groups=[[عنوان المجموعة,[{t,s,ic,on,n,go}]]] */
let PM=null;
window.menuClose=()=>{if(PM){PM.el.remove();if(PM.anc)PM.anc.setAttribute('aria-expanded','false');PM=null}};
const mItems=groups=>groups.map(([g,L],gi)=>(g?`<div class="mn-g">${esc(g)}</div>`:'')+L.map((x,i)=>`<button type="button" class="mn-i${x.on?' on':''}" data-mi="${gi}.${i}">${x.ic?svg(x.ic,18):''}<span>${esc(x.t)}${x.s?`<small>${esc(x.s)}</small>`:''}</span>${x.n?`<em>${x.n}</em>`:''}</button>`).join('')).join('');
window.menuAt=(anc,title,groups)=>{
  if(PM&&PM.anc===anc){menuClose();return}
  menuClose();
  const pick=e=>{const b=e.target.closest('[data-mi]');if(!b)return;e.stopPropagation();const [g,i]=b.dataset.mi.split('.').map(Number),x=groups[g][1][i];menuClose();sheetClose();if(x&&x.go)x.go()};
  if(isM()){const w=sheet({title,html:mItems(groups)});w.querySelector('.sht-b').onclick=pick;return}
  const el=document.createElement('div');el.className='mnu';el.setAttribute('role','menu');el.innerHTML=mItems(groups);host().appendChild(el);el.onclick=pick;
  const r=anc.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;
  el.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';
  el.style.top=(r.bottom+6+h>innerHeight-8&&r.top-h-6>8?r.top-h-6:Math.min(r.bottom+6,Math.max(8,innerHeight-h-8)))+'px';
  anc.setAttribute('aria-expanded','true');PM={el,anc};
  const f=el.querySelector('.on')||el.querySelector('.mn-i');if(f)f.focus({preventScroll:true});
  el.onkeydown=e=>{const L=[...el.querySelectorAll('.mn-i')],i=L.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length].focus()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();menuClose();anc.focus()}}};
document.addEventListener('click',e=>{if(PM&&!e.target.closest('.mnu')&&!(PM.anc&&PM.anc.contains(e.target)))menuClose()},true);
addEventListener('resize',()=>{if(PM)menuClose()});
document.addEventListener('scroll',e=>{if(PM&&!(e.target.closest&&e.target.closest('.mnu')))menuClose()},true);

/* ---------- ٢) قوائم الاختيار الطويلة باللمس ---------- */
const ARN=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[\u064B-\u0652]/g,'').toLowerCase();
window.ssSheetLive=sel=>{if(SH&&SH.sel===sel&&SH.live)SH.live()};
window.ssSheet=(sel,pick)=>{
  if(SH&&SH.sel===sel)return;
  const lb=sel.closest('.ss'),td=lb&&lb.closest('td'),fl=lb&&lb.parentElement.querySelector(':scope>label'),t=(td&&td.dataset.l)||(fl&&fl.textContent)||sel.getAttribute('aria-label')||'اختر';
  let all=[...sel.options].filter(o=>!o.disabled);
  const draw=q=>{const k=ARN(q).trim(),L=k?all.filter(o=>ARN(o.textContent+' '+(o.dataset.bc||'')).includes(k)):all;
    return L.length?L.slice(0,400).map(o=>`<button type="button" class="mn-i${o.index===sel.selectedIndex?' on':''}" data-ix="${o.index}"><span>${esc(o.textContent.trim())||'—'}</span></button>`).join('')+(L.length>400?'<p class="mu" style="padding:8px 14px">اكتب في البحث لعرض باقي القائمة.</p>':''):'<p class="mu" style="padding:14px">لا توجد نتائج</p>'};
  const w=sheet({title:String(t).trim(),html:draw(''),search:all.length>9?'بحث في القائمة':'',onSearch:(q,b)=>{b.innerHTML=draw(q);b.scrollTop=0}});
  /* تكويد جديد وصل والقائمة مفتوحة: تُحدَّث في مكانها بنفس نص البحث */
  SH.live=()=>{all=[...sel.options].filter(o=>!o.disabled);const b=w.querySelector('.sht-b'),q=w.querySelector('.sht-q input'),y=b.scrollTop;b.innerHTML=draw(q?q.value:'');b.scrollTop=y};
  SH.sel=sel;w.querySelector('.sht-b').onclick=e=>{const b=e.target.closest('[data-ix]');if(!b)return;e.stopPropagation();const o=sel.options[+b.dataset.ix];sheetClose();if(o)pick(o)};
  const on=w.querySelector('.mn-i.on');if(on)on.scrollIntoView({block:'center'})};

/* ---------- ٣) الجداول على الهاتف ---------- */
const clean=h=>h.textContent.replace(/[⇅↑↓▲▼↕]/g,'').replace(/\s+/g,' ').trim();
const WIDE=/^(البند|البيان|الصنف|الخامة|الحساب|الوصف|الطرف|ملاحظات|المكوّن|الأبعاد)/;
const NAME=/^(الاسم|اسم|الصنف|العميل|المورد|الحساب|البيان|المستند|الخدمة|الفرع|الإدارة|المنتج|الأصل)/;
const kind=t=>{const b=t.tBodies[0],n=t.tHead.rows[0].cells.length;
  if(t.dataset.lg||t.id==='jl'||(b&&b.querySelector('td>input:not([type=checkbox]):not([type=hidden]),td select,td textarea')))return 'e';
  if(n<3)return '';
  if(t.dataset.card!==undefined)return 'c';
  if(t.dataset.scr!==undefined)return 's';
  const rows=b?[...b.rows].filter(r=>r.cells.length===n).slice(0,12):[];
  if(rows.some(r=>r.querySelector('button,.b,input[type=checkbox]')))return 'c';
  return n>3?'s':''};
const EMP=/^[—–-]?$/;
const cardT=t=>{
  if(!t.tHead||t.tHead.rows.length!==1||t.closest('.pm,#ps,[data-nocard],.cmd'))return;
  const m=isM(),hs=[...t.tHead.rows[0].cells],n=hs.length,k=m?kind(t):'';
  t.classList.toggle('rcard',k==='c');t.classList.toggle('redit',k==='e');t.classList.toggle('rscr',k==='s');
  if(!k){const cb=t.previousElementSibling;if(cb&&cb.classList.contains('cbar'))cb.remove();return}
  const L=hs.map(clean),lead=hs.findIndex(h=>!h.classList.contains('sq')&&!h.querySelector('input[type=checkbox]')&&clean(h));
  const nx=lead+1,nm=/^(الكود|كود|الرقم|رقم|اسم المستخدم)/.test(L[lead]||'')&&NAME.test(L[nx]||'')?nx:-1,s1=k==='s'&&nm>0?nm:lead;
  const st=L.indexOf('الحالة'),act=/^(إجراءات|الإجراءات|إجراء)?$/.test(L[n-1])?n-1:-1;
  [...t.rows].forEach(r=>{if(r.parentElement===t.tHead){if(k==='s'&&r.cells[s1])r.cells[s1].classList.add('c1');return}
    if(r.cells.length!==n){r.classList.add('rx');return}
    [...r.cells].forEach((c,i)=>{const l=L[i]||'';if((c.dataset.l||'')!==l)c.dataset.l=l;
      const ck=!!c.querySelector(':scope>input[type=checkbox].bk');
      c.classList.toggle('c1',i===(k==='s'?s1:lead));if(k==='c')c.classList.toggle('c2',i===nm);
      if(k==='c'){c.classList.toggle('cs',i===st&&i!==lead);c.classList.toggle('ca',i===act);c.classList.toggle('ck',ck);c.classList.toggle('ce',i!==lead&&i!==act&&!ck&&!c.firstElementChild&&EMP.test(c.textContent.trim()))}
      if(k==='e'){c.classList.toggle('cw',WIDE.test(l));c.classList.toggle('cx',!l&&!!c.querySelector('button'))}})});
  if(k==='c'&&!t.closest('dialog')){const has=t.tBodies[0]&&t.tBodies[0].rows.length>2;let cb=t.previousElementSibling;
    if(has&&!(cb&&cb.classList.contains('cbar'))&&hs.some(h=>h.classList.contains('sr'))){cb=document.createElement('div');cb.className='cbar';
      const all=hs[0]&&hs[0].querySelector('input.bk[onclick]')?'<label class="chk"><input type="checkbox" class="cball"> تحديد الكل</label>':'';
      cb.innerHTML=all+`<button type="button" class="b s o" data-a="tsort">${svg('list',15)} ترتيب وتصفية</button>`;t.before(cb);
      const c=cb.querySelector('.cball');if(c)c.onchange=()=>{const h=t.tHead.querySelector('input.bk');if(h&&h.checked!==c.checked)h.click()}}}};
A.tsort=()=>{const b=document.activeElement&&document.activeElement.closest('.cbar')||(window.event&&window.event.target.closest('.cbar')),t=b&&b.nextElementSibling;if(!t||t.tagName!=='TABLE')return;
  const hs=[...t.tHead.rows[0].cells].filter(h=>h.classList.contains('sr'));
  menuAt(b,'ترتيب أو تصفية حسب',[['',hs.map(h=>({t:clean(h),s:h.classList.contains('asc')?'مرتّب تصاعديًا':h.classList.contains('dsc')?'مرتّب تنازليًا':h.classList.contains('fl')?'عليه تصفية':'',on:h.matches('.asc,.dsc,.fl'),go:()=>setTimeout(()=>h.click(),30)}))]])};
let q=0;const cards=()=>{q=0;if(!D.user)return;document.querySelectorAll('#v table,dialog[open] table').forEach(t=>{try{cardT(t)}catch(e){console.error('card',e)}})};
const plan=()=>{if(!q)q=requestAnimationFrame(cards)};
new MutationObserver(ms=>{if(!isM())return;if(ms.some(m=>m.target.closest&&(m.target.closest('table')||[...m.addedNodes].some(x=>x.nodeType===1&&(x.tagName==='TABLE'||x.tagName==='TR'||x.querySelector&&x.querySelector('table'))))))plan()}).observe(document.body,{childList:true,subtree:true});
MQ.addEventListener('change',plan);
{const o=window.render;window.render=function(){const r=o.apply(this,arguments);plan();return r}}

/* ---------- الشريط العلوي على الهاتف ---------- */
A.mmore=()=>{const b=$('#hb [data-a=mmore]');menuAt(b,'خيارات الشاشة',[['',[
  ...(canA('g_gen','uiXls')?[{t:'تصدير الشاشة إلى Excel',ic:'imp',go:()=>A.xl()}]:[]),{t:'تحديث البيانات',ic:'undo',go:()=>A.ref()},
  {t:'حالة الاتصال والحفظ',ic:'ok',s:($('#netc')||{}).textContent||'',go:()=>A.netbox()}]]])};
A.msrch=()=>{const all=[];avMods().forEach(k=>MODS[k].nav().filter(n=>tl(n[0])!=='x').forEach(n=>all.push({k,v:n[0],t:n[1],m:MODS[k].title})));
  const draw=v=>{const z=ARN(v).trim(),L=z?all.filter(x=>ARN(x.t+' '+x.m).includes(z)):all;let g='';
    return L.map(x=>(x.m!==g?`<div class="mn-g">${esc(g=x.m)}</div>`:'')+`<button type="button" class="mn-i" data-go="${x.k}/${x.v}"><span>${esc(x.t)}</span></button>`).join('')||'<p class="mu" style="padding:14px">لا توجد نتائج</p>'};
  const w=sheet({title:'بحث عن شاشة',search:'اكتب اسم الشاشة',html:draw(''),onSearch:(v,b)=>{b.innerHTML=draw(v)}});
  w.querySelector('.sht-b').onclick=e=>{const b=e.target.closest('[data-go]');if(!b)return;e.stopPropagation();sheetClose();const [k,v]=b.dataset.go.split('/');navTo(k,v)};
  w.querySelector('.sht-q input').focus()};
{const o=window.render;window.render=function(){const r=o.apply(this,arguments);const hb=$('#hb');
  if(D.user&&hb&&!hb.querySelector('.mo')){const bl=hb.querySelector('[data-a=bell]');if(bl)bl.insertAdjacentHTML('beforebegin',`<button class="b s h ib mo" data-a="msrch" aria-label="بحث عن شاشة">${svg('search',18)}</button>`);
    const pv=hb.querySelector('.pv');if(pv)pv.insertAdjacentHTML('beforebegin',`<button class="b s h ib mo" data-a="mmore" aria-label="خيارات الشاشة"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></button>`)}
  return r}}

/* ---------- ٤) التنقّل: رابط لكل شاشة وزر الرجوع ---------- */
const HK=()=>UX.home?'home':mod+'/'+view;
let LK='',POP=false,BOOTED=false,NN=0;
const hs=(k,rep)=>{try{const u=location.pathname+location.search+'#/'+k;if(rep)history.replaceState({k,n:NN},'',u);else history.pushState({k,n:++NN},'',u)}catch(e){}};
const okV=(k,v)=>avMods().includes(k)&&MODS[k].nav().some(n=>n[0]===v&&tl(v)!=='x');
window.navTo=(k,v)=>{if(!avMods().includes(k))return false;UX.home=false;UX.fold=false;if(mod!==k&&view)LASTV[mod]=view;mod=k;view=v||'';if(v)LASTV[k]=v;render();window.scrollTo(0,0);return true};
const goK=k=>{if(k==='home'){UX.home=true;render();return}const [m,v]=k.split('/');if(okV(m,v))navTo(m,v);else{UX.home=true;render()}};
/* نافذة أو لوحة فُتحت قبل أي تنقّل: خطوة احتياطية حتى يغلقها زر الرجوع بدل الخروج من النظام */
window.navGuard=()=>{if(NN===0&&D.user)hs(HK())};
{const o=window.render;window.render=function(){
  if(D.user&&API_URL&&!BOOTED){BOOTED=true;const m=/^#\/([a-z]+)\/([a-z0-9_]+)$/.exec(location.hash||'');if(m&&okV(m[1],m[2])){UX.home=false;mod=m[1];view=m[2];LASTV[mod]=view}}
  const r=o.apply(this,arguments);
  if(!D.user){if(BOOTED){BOOTED=false;LK='';NN=0;try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}return r}
  const k=HK();if(k!==LK){if(!LK)hs(k,true);else if(!POP)hs(k);LK=k;rec(k)}
  return r}}
addEventListener('popstate',e=>{
  if(!D.user)return;
  const back=()=>hs(HK());
  if(SH){sheetClose();back();return}
  if(PM){menuClose();back();return}
  const od=host();
  if(od!==document.body&&od.id!=='m'){back();const c=od.querySelector('[data-close],.b.o');if(c)c.click();else od.close();return}
  if(dlg.open){back();const c=$('#mc');if(c&&!c.hidden)c.click();return}
  if(innerWidth<900&&!document.body.classList.contains('sb-off')&&!$('#side').hidden){A.sbt();back();return}
  const s=e.state;if(!s||!s.k){const m=/^#\/(home|[a-z]+\/[a-z0-9_]+)$/.exec(location.hash||'');if(m){POP=true;try{goK(m[1])}finally{POP=false}}return}
  NN=s.n||0;POP=true;try{goK(s.k)}finally{POP=false}});
{const o=window.mdl;window.mdl=function(){const r=o.apply(this,arguments);if(dlg.open)navGuard();return r}}
/* آخر الشاشات المفتوحة في هذه الجلسة (زر الساعة في المسار) */
let RC=[];const rec=k=>{if(k==='home')return;RC=[k].concat(RC.filter(x=>x!==k)).slice(0,10)};
window.recentViews=()=>RC.map(k=>{const [m,v]=k.split('/');if(!okV(m,v))return null;const n=MODS[m].nav().find(x=>x[0]===v);return{k:m,v,t:n[1],m:MODS[m].title}}).filter(Boolean);

/* ---------- ٥) الملفات ---------- */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const APP=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
/* حفظ ملف: على iPhone أو التطبيق المثبّت تظهر «حفظ / مشاركة» (التنزيل المباشر لا يعمل هناك دائمًا)، وغير ذلك تنزيل عادي */
window.saveFile=(name,blob)=>{
  const dl=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000)};
  let fl=null;try{fl=new File([blob],name,{type:blob.type})}catch(e){}
  if((IOS||APP())&&fl&&navigator.canShare&&navigator.canShare({files:[fl]})){
    const w=sheet({title:'الملف جاهز',html:`<p class="sht-f">${esc(name)}</p><button type="button" class="b" data-k="s">حفظ / مشاركة</button><button type="button" class="b o" data-k="d">تنزيل مباشر</button>`,cls:'sht-file'});
    w.querySelector('[data-k=s]').onclick=e=>{e.stopPropagation();navigator.share({files:[fl],title:name}).then(()=>sheetClose()).catch(x=>{if(x&&x.name!=='AbortError'){sheetClose();dl()}})};
    w.querySelector('[data-k=d]').onclick=e=>{e.stopPropagation();sheetClose();dl()};return}
  dl()};

const st=document.createElement('style');st.id='mob-css';st.textContent=`
[data-a],[data-gs],[data-mi],[data-ix],summary,th.sr,label.chk,.ci{cursor:pointer;touch-action:manipulation}
button,a,input,select,textarea,summary{-webkit-tap-highlight-color:transparent}
.sht{position:fixed;inset:0;z-index:9990;display:flex;align-items:flex-end;justify-content:center}
.sht-bg{position:absolute;inset:0;background:rgba(10,20,17,.5);opacity:0;transition:opacity .18s}
.sht-p{position:relative;width:100%;max-width:640px;max-height:min(82vh,82dvh);display:flex;flex-direction:column;background:var(--c);color:var(--t);border-radius:var(--r) var(--r) 0 0;padding-bottom:env(safe-area-inset-bottom,0px);transform:translateY(24px);opacity:0;transition:transform .18s,opacity .18s;box-shadow:0 -14px 44px rgba(10,25,20,.28)}
.sht.on .sht-bg{opacity:1}.sht.on .sht-p{transform:none;opacity:1}
.sht-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px 8px;font-size:16.5px}.sht-h b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis}
.sht-x{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:var(--s);color:var(--t);display:grid;place-items:center;cursor:pointer}
.sht-q{padding:4px 16px 10px}.sht-q input{width:100%;box-sizing:border-box;background:var(--s)!important}
.sht-b{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px 12px 18px;display:flex;flex-direction:column;gap:2px}
.sht-f{font-weight:600;margin:4px 8px 12px;overflow-wrap:anywhere}.sht-file .b{min-height:52px;margin:4px 0}
.mn-i{display:flex;align-items:center;gap:12px;width:100%;min-height:42px;padding:8px 14px;border:0;border-radius:var(--ri);background:none;color:var(--t);font:inherit;font-size:14px;text-align:start;cursor:pointer}
.mn-i:hover,.mn-i:focus-visible{background:var(--s);outline:none}.mn-i.on{background:var(--a);color:var(--ink,#15201d);font-weight:600}
.mn-i span{flex:1;min-width:0}.mn-i small{display:block;font-size:12px;font-weight:400;opacity:.8}.mn-i .ic{flex:none;opacity:.8}.mn-i em{font-style:normal;background:var(--coral,#ff9e85);color:var(--ink,#15201d);border-radius:var(--rb);padding:0 8px;font-size:12px;font-weight:600}
.mn-g{padding:12px 14px 4px;font-size:12.5px;color:var(--m);font-weight:500}
.sht .mn-i{min-height:50px;font-size:15.5px}
.mnu{position:fixed;z-index:9980;min-width:220px;max-width:min(340px,calc(100vw - 16px));max-height:min(70vh,520px);overflow-y:auto;overscroll-behavior:contain;background:var(--c);color:var(--t);border-radius:var(--rt);padding:8px;box-shadow:0 18px 44px rgba(10,25,20,.24)}
html.sht-on{overflow:hidden}html.sht-on #toast{bottom:auto;top:18px}
@media(min-width:761px){.sht{align-items:center;padding:20px}.sht-p{border-radius:var(--r);max-width:560px;padding-bottom:8px}}
.mo{display:none!important}
@media(max-width:760px){.mo{display:inline-flex!important}#hb [data-a=xl],#hb [data-a=ref],#hb .gsb{display:none!important}}
/* التواريخ باللمس: الحقل كله يفتح منتقي التاريخ الأصلي للهاتف */
@media(pointer:coarse){.dtw>.dtn{inset:0!important;height:100%!important;min-height:0!important;pointer-events:auto;z-index:2;cursor:pointer;-webkit-appearance:none}.dtw>.dtb{pointer-events:none}
 input:not([type=checkbox]):not([type=radio]):not(#z),select:not(#z),textarea:not(#z){font-size:16px!important}
 .b.s,.vs button,.itabs button{min-height:38px}td .b.s{min-height:38px;padding-inline:14px}input[type=checkbox],input[type=radio]{min-width:22px;min-height:22px}}
@media print{.sht,.mnu{display:none!important}}
`;document.head.appendChild(st);
})();
