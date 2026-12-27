/* =====================================================================
   mod-settings.js — مديول الإعدادات (لمدير النظام)
   • مركز الإعدادات: كل الإعدادات في مكان واحد مع بحث وقائمة «اكتمال الإعداد»
   • كل شاشة إعدادات: أقسام واضحة، وشريط «تغييرات لم تُحفظ» (حفظ / تراجع)، ولا يضيع ما كتبته لو انتقلت لشاشة أخرى
   • المظهر: قوالب جاهزة وتحكم كامل يُطبَّق أمامك مباشرة قبل الحفظ. واجهة الدخول: معاينة حية كمبيوتر وموبايل
   • سجل العمليات بالبحث والتصفية على السجل كله، وحالة النظام والنسخ الاحتياطي
   الحفظ كله عبر نفس إجراءات الخادم (saveSettings / saveSecurity / saveNotifCfg) وهو من يتحقق من القيم.
   ===================================================================== */
(()=>{
'use strict';
const pj=(v,d={})=>{if(v&&typeof v==='object')return v;try{return JSON.parse(v||'')||d}catch(e){return d}};
const NAV=[['a_home','مركز الإعدادات',''],
 ['a_org','بيانات الشركة','الشركة والهوية'],['a_ui','مظهر النظام','الشركة والهوية'],['a_login','واجهة الدخول','الشركة والهوية'],
 ['a_users','المستخدمون','المستخدمون والأمان'],['a_prof','الأدوار والصلاحيات','المستخدمون والأمان'],['a_guide','دليل الصلاحيات','المستخدمون والأمان'],['a_sec','الحماية والجلسات','المستخدمون والأمان'],
 ['a_proj','الفروع','البيانات الأساسية'],['a_dept','الإدارات','البيانات الأساسية'],
 ['a_ops','سياسات التشغيل','السياسات'],['a_je','قيود اليومية','السياسات'],['a_ntf','الإشعارات','السياسات'],
 ['a_sys','حالة النظام والنسخ','النظام'],['a_log','سجل العمليات','النظام']];
MODS.adm.nav=()=>NAV.map(x=>x.slice());
/* مفاتيح الشاشات القديمة (روابط محفوظة) */
const OLD={a_set:'a_org',a_bak:'a_sys'};
{const o=window.render;window.render=function(){if(typeof view==='string'&&OLD[view]&&mod==='adm')view=OLD[view];return o.apply(this,arguments)}}

/* ---------- إطار نموذج الإعدادات ---------- */
const DR={};                                   /* مسودة كل شاشة: المفتاح ← القيمة المعدّلة */
const dr=()=>DR[view]||(DR[view]={});
const dirty=k=>Object.keys(DR[k||view]||{}).length;
const PG={};                                   /* تعريف الشاشات: {vals(), save(o)} */
const val=k=>{const d=DR[view]||{};return k in d?d[k]:PG[view].vals()[k]};
const attr=(k,c='')=>`data-k="${k}" name="s_${k}" ${c}`;
const R=(t,h,ctl,cls='')=>`<div class="sg-r ${cls}"><div class="sg-l"><b>${t}</b>${h?`<small>${h}</small>`:''}</div><div class="sg-c">${ctl}</div></div>`;
const txt=(k,o={})=>`<input ${attr(k)} type="${o.t||'text'}" value="${esc(val(k)??'')}"${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.max?` maxlength="${o.max}"`:''}${o.t==='number'?` min="${o.min??0}"${o.mx!==undefined?` max="${o.mx}"`:''} inputmode="decimal"`:''}${o.ltr?' dir="ltr"':''}>${o.u?`<span class="sg-u">${o.u}</span>`:''}`;
const sw=(k,on='مفعّل',off='موقوف')=>{const v=!!val(k)&&String(val(k))!=='false';return `<label class="swt"><input type="checkbox" role="switch" ${attr(k)}${v?' checked':''}><i></i><span data-on="${on}" data-off="${off}"></span></label>`};
const seg=(k,L)=>`<div class="sgm" role="radiogroup">${L.map(([v,t,x])=>`<label><input type="radio" name="s_${k}" data-k="${k}" value="${v}"${String(val(k))===String(v)?' checked':''}><span>${x||''}${t}</span></label>`).join('')}</div>`;
const col=(k,clr)=>`<span class="clr"><input type="color" ${attr(k)} value="${esc(val(k)||clr||'#000000')}"><code>${esc(val(k)||'تلقائي')}</code>${clr&&val(k)?`<button type="button" class="b s o" data-a="sgClr" data-i="${k}">تلقائي</button>`:''}</span>`;
const sec=(t,d,rows)=>`<section class="box sgs"><div class="sgs-h"><h3>${t}</h3>${d?`<p>${d}</p>`:''}</div>${rows.join('')}</section>`;
const bar=()=>`<div class="sg-bar" id="sgb"${dirty()?'':' hidden'}><span>لديك تغييرات لم تُحفظ</span><button type="button" class="b o" data-a="sgRev">تراجع</button><button type="button" class="b g" data-a="sgSave">حفظ</button></div>`;
const page=(t,sub,body)=>`<div class="tb"><h2>${t}</h2></div>${sub?`<p class="sg-sub">${sub}</p>`:''}<div class="sgf" data-sg="${view}">${body}</div>${bar()}`;
const same=(a,b)=>String(a??'')===String(b??'');
const setV=(k,v)=>{const b=PG[view].vals()[k],d=dr();if(same(v,b)||(typeof b==='boolean'&&String(b)===String(v)))delete d[k];else d[k]=v;const e=$('#sgb');if(e)e.hidden=!dirty();if(PG[view].live)PG[view].live(k)};
const onEd=e=>{const x=e.target;if(!x||!x.dataset||!x.dataset.k||!x.closest('.sgf'))return;
  if(x.type==='radio'){if(x.checked){setV(x.dataset.k,x.value);if(PG[view].redraw&&PG[view].redraw(x.dataset.k))redraw()}return}
  if(x.type==='checkbox'){setV(x.dataset.k,x.checked);if(PG[view].redraw&&PG[view].redraw(x.dataset.k))redraw();return}
  setV(x.dataset.k,x.value);if(x.type==='color'){const c=x.parentElement.querySelector('code');if(c)c.textContent=x.value;if(e.type==='change')redraw()}};
document.addEventListener('input',onEd);document.addEventListener('change',onEd);
const redraw=()=>{const y=scrollY;render();scrollTo(0,y)};
A.sgClr=k=>{setV(k,'');redraw()};
A.sgRev=()=>{delete DR[view];if(PG[view].live)PG[view].live();redraw()};
A.sgSave=async()=>{const b=$('#sgb .b.g');if(b)b.disabled=true;const v=view,d=Object.assign({},DR[v]);
  try{const r=await PG[v].save(d);if(r!==false){delete DR[v];render()}}catch(e){toast(e.message,1)}finally{const z=$('#sgb .b.g');if(z)z.disabled=false}};
addEventListener('beforeunload',e=>{if(D.user&&Object.keys(DR).some(k=>dirty(k))){e.preventDefault();e.returnValue=''}});
const SAVE=async(o,msg)=>{const j=await run('saveSettings',o,msg);return j===false?false:true};
const cur=k=>S()[k];

/* ---------- مركز الإعدادات ---------- */
const act=L=>(L||[]).filter(x=>x.active!==false).length;
const HUB=()=>{const c=S(),ap=D.ap||{},u=D.users||[],L=D.log||[];return[
 ['الشركة والهوية',[['a_org','building','بيانات الشركة','الاسم واللوجو وبيانات الفواتير المطبوعة',c.org],['a_ui','palette','مظهر النظام','الألوان والخط والمسافات وشكل القوائم والبلاطات',(PRE.find(p=>isPre(p))||{t:'مخصص'}).t],['a_login','door','واجهة الدخول','تصميم شاشة الدخول ونصوصها وصورتها',{split:'نموذج ولوحة',center:'بطاقة في المنتصف'}[LG(c.lgn).lay]]]],
 ['المستخدمون والأمان',[['a_users','user','المستخدمون','الحسابات والأدوار ونطاق البيانات',act(u)+' نشط من '+u.length],['a_prof','shield','الأدوار والصلاحيات','ما يراه ويفعله كل دور',(D.profiles||[]).length+' دور'],['a_sec','lock','الحماية والجلسات','مدة الجلسة وقفل المحاولات وكلمة المرور','جلسة '+SE().hours+' ساعة'],['a_guide','list','دليل الصلاحيات','شرح ما تسمح به كل صلاحية','']]],
 ['البيانات الأساسية',[['a_proj','branch','الفروع','أكواد الفروع ومراكز تكلفتها',act(D.projects)+' فرع'],['a_dept','hr','الإدارات','الإدارات ومسؤولوها (يُستخدمون في الاعتمادات)',act(D.depts)+' إدارة']]],
 ['السياسات',[['a_ops','gear','سياسات التشغيل','ربط المخازن والسماحات والضريبة والفرع','ضريبة '+(+c.vat||0)+'%'],['a_je','acc','قيود اليومية','الأبعاد الإلزامية في القيد اليدوي والسندات',(String(c.jeReq||'').split(',').filter(Boolean).length||'لا')+' بُعد إلزامي'],['ap_cfg','ap','سلاسل الاعتماد','من يعتمد كل مستند وبأي ترتيب',(ap.rules||[]).filter(r=>r.active).length+' سلسلة فعّالة'],['a_ntf','bell','الإشعارات','إرسال الإشعارات بالبريد',(D.extra||{}).notifMail?'البريد مفعّل':'داخل النظام فقط']]],
 ['النظام',[['a_sys','db','حالة النظام والنسخ','حجم البيانات والنسخ الاحتياطي والتصدير',''],['a_log','clock','سجل العمليات','من فعل ماذا ومتى',L[0]?'آخر عملية '+new Date(L[0].time).toLocaleTimeString('en-GB').slice(0,5):''],['i_imp','imp','استيراد البيانات','إدخال بيانات من Excel','']]]]};
const STEPS=()=>{const c=S(),ap=D.ap||{};return[['بيانات الشركة',!!c.org&&c.org!=='شركة الكيترينج','a_org'],['لوجو الشركة',!!c.logo,'a_org'],['الرقم الضريبي',!!c.taxNo,'a_org'],['دليل الفروع',(D.projects||[]).length>0,'a_proj'],['دليل الإدارات',(D.depts||[]).length>0,'a_dept'],['مستخدمون غير المدير',(D.users||[]).length>1,'a_users'],['سلسلة اعتماد واحدة على الأقل',(ap.rules||[]).some(r=>r.active),'ap_cfg'],['بريد المستخدمين (لاستعادة كلمة المرور)',(D.users||[]).filter(x=>x.active!==false).every(x=>x.email),'a_users']]};
A.sgo=v=>{const k={ap_cfg:'ap',i_imp:'imp'}[v]||'adm';if(!navTo(k,v))toast('هذه الشاشة غير متاحة لحسابك',1)};
V.a_home=()=>{const st=STEPS(),n=st.filter(x=>x[1]).length,left=st.filter(x=>!x[1]);
 return `<div class="tb"><h2>مركز الإعدادات</h2><input id="hbq" type="search" placeholder="ابحث في الإعدادات…" autocomplete="off"></div>
 ${left.length?`<section class="box hb-st"><div class="hb-p"><b>اكتمال الإعداد ${n} من ${st.length}</b><div class="hb-b"><i style="width:${n/st.length*100}%"></i></div></div><div class="hb-l">${left.map(x=>`<button type="button" class="b s o" data-a="sgo" data-i="${x[2]}">${x[0]}</button>`).join('')}</div></section>`:''}
 ${HUB().map(([g,L])=>`<section class="hb-g"><h3>${g}</h3><div class="hb-c">${L.map(([k,ic,t,d,s])=>`<button type="button" class="hbi" data-a="sgo" data-i="${k}" data-q="${esc(t+' '+d+' '+g)}"><i>${svg(ic,22)}</i><span><b>${t}</b><small>${d}</small></span>${s?`<em>${esc(s)}</em>`:''}</button>`).join('')}</div></section>`).join('')}<p class="mu" id="hbn" hidden>لا توجد إعدادات بهذا الاسم.</p>`};
document.addEventListener('input',e=>{if(e.target.id!=='hbq')return;const q=e.target.value.trim();let n=0;$$('.hbi').forEach(b=>{const h=!!q&&!b.dataset.q.includes(q);b.hidden=h;if(!h)n++});$$('.hb-g').forEach(g=>{g.hidden=![...g.querySelectorAll('.hbi')].some(b=>!b.hidden)});const z=$('#hbn');if(z)z.hidden=n>0});

/* ---------- بيانات الشركة ---------- */
const imgIn=(fl,cb)=>{if(!fl)return;const r=new FileReader();r.onerror=()=>toast('تعذّر قراءة الصورة',1);r.onload=()=>{const im=new Image();im.onerror=()=>toast('الملف ليس صورة صالحة',1);im.onload=()=>cb(im);im.src=r.result};r.readAsDataURL(fl)};
const drop=(id,t,h)=>`<label class="drz" for="${id}">${svg('imp',22)}<span><b>${t}</b><small>${h}</small></span><input type="file" id="${id}" accept="image/*" hidden></label>`;
/* PNG شفاف: تُزال الخلفية البيضاء المتصلة بالحواف ويُصغَّر حتى يناسب حد التخزين */
function logoPng(im,keepBg){const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;let k=Math.min(1,256/Math.max(w,h));
  for(let t=0;t<8;t++){const W=Math.max(16,Math.round(w*k)),H=Math.max(16,Math.round(h*k)),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,H);
    if(!keepBg){const d=x.getImageData(0,0,W,H),p=d.data,seen=new Uint8Array(W*H),st=[];const wh=i=>p[i*4+3]>0&&p[i*4]>232&&p[i*4+1]>232&&p[i*4+2]>232;
      const push=i=>{if(!seen[i]&&wh(i)){seen[i]=1;st.push(i)}};for(let a=0;a<W;a++){push(a);push((H-1)*W+a)}for(let b=0;b<H;b++){push(b*W);push(b*W+W-1)}
      while(st.length){const i=st.pop(),a=i%W,b=(i-a)/W;p[i*4+3]=0;if(a>0)push(i-1);if(a<W-1)push(i+1);if(b>0)push(i-W);if(b<H-1)push(i+W)}
      x.putImageData(d,0,0)}
    const u=c.toDataURL('image/png');if(u.length<=44000)return u;k*=.8}return null}
const jpg=im=>{for(const [w,q] of [[1100,.72],[960,.62],[820,.55],[700,.48],[600,.42],[500,.36],[420,.3]]){const k=Math.min(1,w/Math.max(im.naturalWidth,1)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',q);if(u.length<=44000)return u}return ''};
const isData=v=>/^data:/.test(v||'');
PG.a_org={vals:()=>{const c=S();return{org:c.org,tag:c.tag,taxNo:c.taxNo,crNo:c.crNo,tel:c.tel,mail:c.mail,addr:c.addr,logo:c.logo}},save:o=>SAVE(o,'تم حفظ بيانات الشركة'),live:()=>{const p=$('#dcp');if(p)p.innerHTML=docPv()}};
const docPv=()=>{const g=k=>esc(val(k)||'');return `<div class="dcp-h">${val('logo')?`<img src="${g('logo')}" alt="">`:''}<div><b>${g('org')||'—'}</b><small>${g('tag')}</small><small>${[val('taxNo')?'الرقم الضريبي: '+g('taxNo'):'',val('crNo')?'السجل التجاري: '+g('crNo'):''].filter(Boolean).join(' — ')}</small></div><em>فاتورة مبيعات</em></div><div class="dcp-l"><i></i><i></i><i></i></div><div class="dcp-f">${[g('addr'),g('tel'),g('mail')].filter(Boolean).join(' | ')||'بيانات التواصل تظهر هنا'}</div>`};
V.a_org=()=>page('بيانات الشركة','تظهر في أعلى كل مستند مطبوع وفي الشاشات وأيقونة الرابط.',
 sec('الهوية','',[R('اسم الشركة','',txt('org',{max:120})),R('وصف مختصر','يظهر تحت الاسم في المستندات وشاشة الدخول',txt('tag',{max:120})),
  R('اللوجو','PNG أو JPG. تُزال الخلفية البيضاء تلقائيًا ويُصغَّر الحجم.',`<div class="lgx">${val('logo')?`<span class="lgx-i"><img src="${esc(val('logo'))}" alt="اللوجو الحالي"></span>`:''}${drop('fLogo',val('logo')?'تغيير اللوجو':'اختيار صورة','من الجهاز أو الكاميرا')}${val('logo')?`<span class="lgx-b"><button type="button" class="b s o" data-a="lgbg">إزالة الخلفية البيضاء</button><button type="button" class="b s r" data-a="lgdel">حذف اللوجو</button></span>`:''}<details><summary>استخدام رابط بدل الرفع</summary><input ${attr('logo')} dir="ltr" value="${isData(val('logo'))?'':esc(val('logo')||'')}" placeholder="logo.png أو https://…"></details></div>`,'top')])
 +sec('البيانات القانونية','تُطبع على الفواتير.',[R('الرقم الضريبي','',txt('taxNo',{ltr:1,max:40})),R('السجل التجاري','',txt('crNo',{ltr:1,max:40}))])
 +sec('التواصل','تُطبع أسفل المستندات.',[R('الهاتف','',txt('tel',{ltr:1,t:'tel',max:60})),R('البريد الإلكتروني','',txt('mail',{ltr:1,t:'email',max:80})),R('العنوان','',txt('addr',{max:180}))])
 +`<section class="box sgs"><div class="sgs-h"><h3>شكل رأس المستند</h3></div><div class="dcp" id="dcp">${docPv()}</div></section>`);
A.lgdel=()=>{setV('logo','');redraw()};
A.lgbg=()=>{const v=val('logo');if(!v)return;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const u=logoPng(im);if(!u){toast('الصورة كبيرة',1);return}setV('logo',u);redraw();toast('أُزيلت الخلفية، اضغط حفظ')}catch(e){toast('تعذّر معالجة هذا الرابط؛ ارفع الصورة من جهازك',1)}};im.onerror=()=>toast('تعذّر قراءة اللوجو',1);im.src=v};
document.addEventListener('change',e=>{const x=e.target;if(!x||!x.files||!x.files[0])return;
  if(x.id==='fLogo')imgIn(x.files[0],im=>{const u=logoPng(im);if(!u){toast('الصورة كبيرة؛ استخدم رابط اللوجو',1);return}setV('logo',u);redraw()});
  if(x.id==='fLgn')imgIn(x.files[0],im=>{const u=jpg(im);if(!u){toast('الصورة كبيرة؛ ارفعها مع ملفات النظام واكتب اسمها في خانة الرابط',1);return}setV('loginImg',u);if(val('art')!=='image')setV('art','image');redraw()})});
['dragover','drop'].forEach(ev=>document.addEventListener(ev,e=>{const z=e.target.closest&&e.target.closest('.drz');if(!z)return;e.preventDefault();z.classList.toggle('on',ev==='dragover');if(ev==='drop'&&e.dataTransfer.files[0]){const i=z.querySelector('input[type=file]');i.files=e.dataTransfer.files;i.dispatchEvent(new Event('change',{bubbles:true}))}}));
document.addEventListener('dragleave',e=>{const z=e.target.closest&&e.target.closest('.drz');if(z)z.classList.remove('on')});

/* ---------- مظهر النظام ---------- */
const UD={mode:'auto',font:'readex',size:'m',dens:'normal',rad:'round',side:'dark',nav:'full',tiles:'color',tbl:'lines',head:'plain',pal:'classic',c1:'',c2:'',c3:'',sc:'',bg:''};
const uiNow=()=>Object.assign({},UD,pj(S().ui),{p:S().p,a:S().a});
const PRE=[
 {t:'البلاطات',p:'#0f5c4a',a:'#ffd95a',u:{}},
 {t:'بحري',p:'#1b4b8f',a:'#ffc94d',u:{pal:'cool',side:'brand'}},
 {t:'رمادي هادئ',p:'#2f3e46',a:'#84c5b1',u:{pal:'mono',tiles:'soft',rad:'soft',tbl:'stripe'}},
 {t:'تراكوتا',p:'#9a3b26',a:'#f3b562',u:{pal:'warm',side:'light'}},
 {t:'خمري',p:'#6d1f3a',a:'#f0c35a',u:{pal:'warm',side:'brand',rad:'soft'}},
 {t:'مؤسسي',p:'#0b4f8a',a:'#f2a53b',u:{pal:'cool',side:'light',tiles:'plain',rad:'sharp',tbl:'grid',dens:'compact',font:'cairo'}},
 {t:'ليلي',p:'#12806a',a:'#ffd166',u:{mode:'dark',tiles:'soft'}},
 {t:'زيتوني',p:'#4a5d23',a:'#e9b949',u:{pal:'custom',c1:'#d5e0b5',c2:'#e8dcc0',c3:'#e59b6a',font:'plex'}}];
const isPre=p=>{const n=uiNow();return n.p.toLowerCase()===p.p&&n.a.toLowerCase()===p.a&&Object.keys(UD).every(k=>String(n[k]||'')===String((p.u[k]!==undefined?p.u[k]:UD[k])||''))};
const uiDraft=()=>{const o=Object.assign(uiNow(),DR.a_ui||{}),u={};Object.keys(UD).forEach(k=>{if(o[k]&&o[k]!==UD[k])u[k]=o[k]});return{p:o.p,a:o.a,ui:JSON.stringify(u)}};
PG.a_ui={vals:uiNow,redraw:k=>['pal','side'].includes(k),live:()=>GHUI(uiDraft()),
 save:async()=>{const d=uiDraft();return SAVE({p:d.p,a:d.a,ui:d.ui},'تم حفظ المظهر لكل المستخدمين')}};
/* المسودة تُطبَّق على النظام أمامك وأنت في هذه الشاشة فقط؛ الخروج منها يرجّع المظهر المحفوظ */
{const o=window.applyTheme;window.applyTheme=function(){const on=mod==='adm'&&view==='a_ui'&&!(window.UX&&UX.home)&&D.user&&dirty('a_ui');window.__uiHold=!!on;o.apply(this,arguments);if(on)GHUI(uiDraft())}}
const sws=L=>`<i class="sw3">${L.map(c=>`<u style="background:${c}"></u>`).join('')}</i>`;
A.uiPre=i=>{const p=PRE[+i],d={};const b=uiNow();[['p',p.p],['a',p.a]].concat(Object.keys(UD).map(k=>[k,p.u[k]!==undefined?p.u[k]:UD[k]])).forEach(([k,v])=>{if(!same(b[k],v))d[k]=v});DR.a_ui=d;redraw()};
const curPre=()=>{const o=Object.assign(uiNow(),DR.a_ui||{});return PRE.findIndex(p=>o.p.toLowerCase()===p.p&&o.a.toLowerCase()===p.a&&Object.keys(UD).every(k=>String(o[k]||'')===String((p.u[k]!==undefined?p.u[k]:UD[k])||'')))};
const sample=()=>`<div class="smp"><div class="hd-k"><div class="hd-kc" data-k="cash" style="--len:7"><p class="hd-kl">النقدية</p><p class="hd-kv">128,450</p><p class="hd-ks">بيانات للمعاينة</p></div><div class="hd-kc" data-k="sales" style="--len:6"><p class="hd-kl">المبيعات</p><p class="hd-kv">24,240</p><p class="hd-ks">هذا الشهر</p></div><div class="hd-kc" data-k="ar" style="--len:6"><p class="hd-kl">العملاء</p><p class="hd-kv">26,156</p><p class="hd-ks">مستحق</p></div><div class="hd-kc" data-k="low" style="--len:6"><p class="hd-kl">النواقص</p><p class="hd-kv">3</p><p class="hd-ks">تحت الحد</p></div></div>
 <div class="box"><table data-nolg data-notf data-nocard data-noseq data-ux="1"><thead><tr><th>المستند</th><th>القيمة</th><th>الحالة</th></tr></thead><tbody><tr><td>فاتورة مبيعات</td><td>4,320.00</td><td><span class="st ok" data-c="1">مرحّل</span></td></tr><tr><td>أمر توريد</td><td>1,653.00</td><td><span class="st wt" data-c="1">مسودة</span></td></tr><tr><td>طلب صرف</td><td>850.00</td><td><span class="st no" data-c="1">مرفوض</span></td></tr></tbody></table><div class="smp-b"><button type="button" class="b" tabindex="-1">حفظ</button><button type="button" class="b g" tabindex="-1">+ جديد</button><button type="button" class="b o" tabindex="-1">طباعة</button><button type="button" class="b r" tabindex="-1">حذف</button><input value="خانة إدخال" readonly tabindex="-1" aria-label="مثال خانة"></div></div></div>`;
V.a_ui=()=>{const cp=curPre();
 return page('مظهر النظام','التغيير يظهر أمامك فورًا على النظام كله، ولا يصل لباقي المستخدمين إلا بعد الحفظ.',
 `<section class="box sgs"><div class="sgs-h"><h3>قوالب جاهزة</h3><p>ابدأ من قالب ثم عدّل ما تريد.</p></div><div class="prs">${PRE.map((p,i)=>`<button type="button" class="pre${i===cp?' on':''}" data-a="uiPre" data-i="${i}" aria-pressed="${i===cp}"><i class="pre-v" style="--x:${p.p};--y:${p.a};--z:${p.u.side==='light'?'#fff':p.u.side==='brand'?p.p:'#15201d'};--b:${p.u.mode==='dark'?'#0d1311':'#e7ebee'};--w:${p.u.mode==='dark'?'#18211e':'#fff'};--m1:${(p.u.pal==='custom'?[p.u.c1]:GHPAL[p.u.pal||'classic'])[0]};--rr:${{sharp:'2px',soft:'5px'}[p.u.rad]||'8px'}"><u></u><u></u><u></u><u></u></i><b>${p.t}</b></button>`).join('')}</div></section>
 <section class="box sgs smp-w"><div class="sgs-h"><h3>معاينة</h3></div>${sample()}</section>`
 +sec('الألوان','',[R('اللون الأساسي','الأزرار النشطة والروابط ورؤوس المستندات المطبوعة',col('p')),R('اللون الثانوي','الأزرار المميزة والعنصر النشط في القائمة',col('a')),
   R('ألوان البلاطات','',seg('pal',[['classic','كلاسيك',sws(GHPAL.classic)],['cool','بارد',sws(GHPAL.cool)],['warm','دافئ',sws(GHPAL.warm)],['mono','محايد',sws(GHPAL.mono)],['custom','مخصص']]))]
   .concat(val('pal')==='custom'?[R('البلاطة الأولى','المبيعات',col('c1',GHPAL.classic[0])),R('البلاطة الثانية','مستحقات العملاء',col('c2',GHPAL.classic[1])),R('البلاطة الثالثة','النواقص والتنبيهات',col('c3',GHPAL.classic[2]))]:[])
   .concat([R('لون الخلفية','في الوضع الفاتح',col('bg','#e7ebee'))]))
 +sec('الخط والمساحات','',[R('الخط','',seg('font',[['readex','Readex Pro'],['cairo','Cairo'],['tajawal','Tajawal'],['plex','IBM Plex'],['almarai','Almarai'],['noto','Noto Kufi']])),R('حجم الخط','',seg('size',[['s','صغير'],['m','عادي'],['l','كبير'],['xl','أكبر']])),
   R('كثافة العرض','عدد الصفوف الظاهرة في الشاشة',seg('dens',[['compact','مضغوط'],['normal','عادي'],['relaxed','مريح']])),R('الزوايا','',seg('rad',[['sharp','حادة'],['soft','ناعمة'],['round','دائرية']]))])
 +sec('القوائم والشاشات','',[R('القائمة الجانبية','«أيقونات» توفّر مساحة وتتسع عند المرور عليها',seg('nav',[['full','كاملة'],['mini','أيقونات']])),R('لون القائمة','',seg('side',[['dark','داكنة'],['brand','بلون الهوية'],['light','فاتحة']])),R('لون خاص للقائمة','يغلب على الاختيار السابق',col('sc','#15201d')),
   R('الشريط العلوي','',seg('head',[['plain','بلون الخلفية'],['brand','بلون الهوية']])),R('بلاطات الرئيسية','',seg('tiles',[['color','ملوّنة'],['soft','هادئة'],['plain','بيضاء']])),R('الجداول','',seg('tbl',[['lines','خطوط'],['stripe','صفوف متبادلة'],['grid','شبكة']])),
   R('الوضع الافتراضي','كل مستخدم يقدر يغيّره لنفسه من قائمة حسابه',seg('mode',[['auto','حسب الجهاز'],['light','فاتح'],['dark','داكن']]))]))};

/* ---------- واجهة الدخول ---------- */
const LK=['lay','pos','art','ttl','sub','btn','hl','hs','note','ntp','foot','lsz','fit','dim','c1','c2'];
const LT=['hideLogo','hideTag','hideNet','hideFg'];
const lgNow=()=>{const L=LG(S().lgn),o={loginImg:S().loginImg||''};LK.forEach(k=>{o[k]=L[k]});if(!L.art)o.art=okImg(S().loginImg)?'image':'tiles';LT.forEach(k=>{o['s_'+k]=!L[k]});return o};
const lgDraft=()=>{const o=Object.assign(lgNow(),DR.a_login||{}),D0=LG(''),l={};LK.forEach(k=>{if(o[k]!==''&&o[k]!==undefined&&!same(o[k],D0[k]))l[k]=k==='dim'?+o[k]:o[k]});if(o.art)l.art=o.art;LT.forEach(k=>{if(!o['s_'+k])l[k]=true});return{lgn:JSON.stringify(l),loginImg:o.loginImg}};
let LPV='d',lpT=0;
const lgPv=()=>{const f=$('#lpv');if(!f)return;const d=lgDraft(),c=Object.assign({},S(),{loginImg:d.loginImg}),doc=f.contentDocument;if(!doc)return;
  const w=LPV==='m'?390:1280,h=LPV==='m'?780:720,bx=f.parentElement,k=Math.min(1,bx.clientWidth/w,LPV==='m'?.72:1);f.style.width=w+'px';f.style.height=h+'px';f.style.transform=`scale(${k})`;bx.style.height=h*k+'px';f.style.insetInlineStart=(bx.clientWidth-w*k)/2+'px';
  if(!doc.getElementById('v')){doc.open();doc.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+[...document.querySelectorAll('style,link[rel=stylesheet]')].map(e=>e.tagName==='LINK'?`<link rel="stylesheet" href="${esc(e.href)}">`:e.outerHTML).join('')+'<style>*{pointer-events:none}html{overflow:hidden}</style></head><body><main id="v"></main></body></html>');doc.close()}
  const t=document.documentElement.getAttribute('data-theme');if(t)doc.documentElement.setAttribute('data-theme',t);
  GHUI(S(),doc.documentElement,f.contentWindow);doc.getElementById('v').innerHTML=authShell(loginForm(c,LG(d.lgn)),c,LG(d.lgn))};
const lgPvS=()=>{clearTimeout(lpT);lpT=setTimeout(lgPv,60)};
addEventListener('resize',()=>{if(view==='a_login')lgPvS()});
PG.a_login={vals:lgNow,redraw:k=>['lay','art'].includes(k),live:lgPvS,save:()=>SAVE(lgDraft(),'تم حفظ واجهة الدخول')};
A.lgPv=k=>{LPV=k;$$('[data-a=lgPv]').forEach(b=>b.classList.toggle('on',b.dataset.i===k));lgPv()};
A.lgdi=()=>{setV('loginImg','');if(val('art')==='image')setV('art','tiles');redraw()};
{const o=window.render;window.render=function(){const r=o.apply(this,arguments);if(D.user&&view==='a_login'&&!(window.UX&&UX.home))lgPvS();return r}}
const LY=[['split','start','النموذج يمين'],['split','end','النموذج يسار'],['center','start','بطاقة في المنتصف']];
A.lgLay=i=>{const x=LY[+i];setV('lay',x[0]);setV('pos',x[1]);redraw()};
V.a_login=()=>{const art=val('art'),ctr=val('lay')==='center',tx=!ctr&&(art==='image'||art==='panel'||art==='plain');
 return page('واجهة الدخول','أول شاشة يراها كل مستخدم. المعاينة تتغير مع كل تعديل.',
 `<section class="box sgs lpw"><div class="sgs-h"><h3>معاينة</h3><span class="vs">${[['d','كمبيوتر'],['m','موبايل']].map(([k,t])=>`<button type="button" data-a="lgPv" data-i="${k}" class="${LPV===k?'on':''}">${t}</button>`).join('')}</span></div><div class="lpv-b"><iframe id="lpv" title="معاينة شاشة الدخول" tabindex="-1" sandbox="allow-same-origin"></iframe></div></section>`
 +`<section class="box sgs"><div class="sgs-h"><h3>التخطيط</h3></div><div class="prs ly">${LY.map((x,i)=>{const on=val('lay')===x[0]&&(x[0]==='center'||val('pos')===x[1]);return `<button type="button" class="pre${on?' on':''}" data-a="lgLay" data-i="${i}" aria-pressed="${on}"><i class="ly-v ${x[0]} ${x[1]}"><u></u><u></u></i><b>${x[2]}</b></button>`}).join('')}</div></section>`
 +sec(ctr?'الخلفية':'اللوحة الجانبية','',[R('المحتوى','',seg('art',[['tiles','رسومات البلاطات'],['image','صورة'],['panel','لون متدرج'],['plain','لون سادة']]))]
  .concat(art==='image'?[R('الصورة','أفقية وواضحة (مطبخ، قاعة، منتجات). تُضغط تلقائيًا.',`<div class="lgx">${val('loginImg')?`<span class="lgx-i w"><img src="${esc(val('loginImg'))}" alt="صورة الدخول الحالية"></span>`:''}${drop('fLgn',val('loginImg')?'تغيير الصورة':'اختيار صورة','من الجهاز أو الكاميرا')}${val('loginImg')?'<span class="lgx-b"><button type="button" class="b s r" data-a="lgdi">حذف الصورة</button></span>':''}<details><summary>رابط بجودة أعلى</summary><input ${attr('loginImg')} dir="ltr" value="${isData(val('loginImg'))?'':esc(val('loginImg')||'')}" placeholder="login.jpg أو https://…"></details></div>`,'top'),
   R('موضع الصورة','الجزء الذي يبقى ظاهرًا عند القص',seg('fit',[['top','أعلى'],['center','وسط'],['bottom','أسفل']])),R('تعتيم الصورة','يوضّح النص المكتوب فوقها',`<input type="range" min="0" max="85" step="5" ${attr('dim')} value="${+val('dim')||0}">`)]:[])
  .concat(art==='panel'||art==='plain'?[R('اللون','',col('c1',S().p))].concat(art==='panel'?[R('لون نهاية التدرج','',col('c2','#0a2a22'))]:[]):[])
  .concat(tx?[R('عنوان فوق اللوحة','اختياري',txt('hl',{max:90})),R('سطر توضيحي','اختياري',txt('hs',{max:200}))]:[]))
 +sec('نصوص النموذج','',[R('العنوان','',txt('ttl',{max:60})),R('سطر تحت العنوان','اختياري',txt('sub',{max:160})),R('نص زر الدخول','',txt('btn',{max:30})),R('تنويه للمستخدمين','مثل موعد صيانة أو تعليمات. يظهر قبل الخانات.',txt('note',{max:240})),R('نوع التنويه','',seg('ntp',[['info','معلومة'],['warn','تنبيه']])),R('نص أسفل الشاشة','مثل رقم الدعم الفني',txt('foot',{max:160}))])
 +sec('العناصر الظاهرة','',[R('اللوجو والاسم','',sw('s_hideLogo','ظاهر','مخفي')),R('حجم اللوجو','',seg('lsz',[['s','صغير'],['m','عادي'],['l','كبير']])),R('الوصف المختصر','',sw('s_hideTag','ظاهر','مخفي')),R('حالة الاتصال','',sw('s_hideNet','ظاهر','مخفي')),R('رابط نسيت كلمة المرور','يعمل لمن له بريد مسجّل',sw('s_hideFg','ظاهر','مخفي'))]))};

/* ---------- سياسات التشغيل ---------- */
PG.a_ops={vals:()=>{const c=S();return{invLink:c.invLink!==false,tol:c.tol,pinvTol:c.pinvTol??0,allowNegativeStock:String(c.allowNegativeStock)==='true',vat:c.vat,projReq:String(c.projReq)==='true'}},save:o=>SAVE(o,'تم حفظ السياسات')};
V.a_ops=()=>page('سياسات التشغيل','قواعد يفرضها الخادم على كل المستخدمين.',
 sec('المشتريات والمخازن','',[R('الاستلام من المخازن فقط','أمر التوريد لا يُعتبر مستلمًا إلا بإذن استلام من المخزن',sw('invLink')),R('السماح بزيادة الاستلام','أقصى زيادة عن كمية أمر التوريد',txt('tol',{t:'number',mx:100,u:'%'})),R('السماح بفرق سعر المورد','فوق هذه النسبة لا يرحّل الفاتورة إلا مدير الحسابات',txt('pinvTol',{t:'number',mx:100,u:'%'})),
  R('البيع والصرف بالسالب','تُحتسب الكمية الناقصة بآخر تكلفة معروفة وتُسوّى عند أول استلام. لا يشمل التحويلات والجرد.',sw('allowNegativeStock','مسموح','ممنوع'))])
 +sec('الضرائب والفروع','',[R('نسبة الضريبة الافتراضية','تظهر في الفواتير الجديدة ويمكن تغييرها في كل فاتورة',txt('vat',{t:'number',mx:100,u:'%'})),R('الفرع إلزامي','في طلبات الشراء وأوامر التوريد وطلبات الصرف',sw('projReq','إلزامي','اختياري'))]));

/* ---------- قيود اليومية ---------- */
const JD=[['proj','الفرع','يفيد في أداء كل فرع. يجعل الفرع إلزاميًا في الفواتير أيضًا'],['cc','مركز التكلفة',''],['emp','الموظف',''],['sup','المورد',''],['party','الطرف','عميل أو مورد أو مخزن أو موظف أو أصل، حسب الحساب المختار']];
PG.a_je={vals:()=>{const on=String(S().jeReq||'').split(','),o={};JD.forEach(x=>{o[x[0]]=on.includes(x[0])});return o},save:d=>{const o=Object.assign(PG.a_je.vals(),d);return SAVE({jeReq:JD.map(x=>x[0]).filter(k=>o[k]).join(',')},'تم حفظ إعدادات القيود')}};
V.a_je=()=>page('قيود اليومية','تسري على القيد اليدوي وسندات القبض والصرف. القيود التلقائية من المستندات لا تتأثر.',sec('خانات إلزامية في كل سطر','الحساب إلزامي دائمًا.',JD.map(x=>R(x[1],x[2],sw(x[0],'إلزامي','اختياري')))));

/* ---------- الحماية والجلسات ---------- */
PG.a_sec={vals:()=>{const e=SE();return{hours:e.hours,idle:e.idle,maxFails:e.maxFails,lockMin:e.lockMin,pwMin:e.pwMin,pwMix:!!e.pwMix}},
 save:async d=>{const j=await api('saveSecurity',Object.assign(PG.a_sec.vals(),d));tok=j.token;tokSet(tok);toast('تم حفظ إعدادات الحماية');await load(1);return true}};
V.a_sec=()=>page('الحماية والجلسات','تسري على كل المستخدمين فورًا، ويفرضها الخادم.',
 sec('الجلسات','',[R('مدة الجلسة','بعدها يُطلب تسجيل الدخول من جديد',txt('hours',{t:'number',min:1,mx:720,u:'ساعة'})),R('الخروج عند عدم النشاط','يُطبَّق عند فتح الصفحة أو تحديثها. صفر = معطّل',txt('idle',{t:'number',mx:1440,u:'دقيقة'}))])
 +sec('محاولات الدخول','',[R('عدد المحاولات الخاطئة','قبل قفل الحساب مؤقتًا',txt('maxFails',{t:'number',min:3,mx:20,u:'محاولة'})),R('مدة القفل','',txt('lockMin',{t:'number',min:1,mx:360,u:'دقيقة'}))])
 +sec('كلمة المرور','',[R('أقل طول','',txt('pwMin',{t:'number',min:6,mx:32,u:'حرف'})),R('حروف وأرقام معًا','',sw('pwMix','مطلوب','غير مطلوب'))])
 +sec('إجراءات','',[R('إنهاء كل الجلسات','يخرج كل المستخدمين ما عداك من كل الأجهزة','<button type="button" class="b r" data-a="srev">إنهاء الجلسات</button>')]));
A.srev=async()=>{if(!confirm('سيُطلب من كل المستخدمين (ما عداك) تسجيل الدخول من جديد. متابعة؟'))return;try{const j=await api('revokeSessions');tok=j.token;tokSet(tok);toast('تم إنهاء كل الجلسات الأخرى');await load(1)}catch(e){toast(e.message,1)}};

/* ---------- الإشعارات ---------- */
PG.a_ntf={vals:()=>({notifMail:!!(D.extra||{}).notifMail}),save:async d=>{const j=await run('saveNotifCfg',{notifMail:d.notifMail},'تم حفظ إعدادات الإشعارات');return j===false?false:true}};
V.a_ntf=()=>{const no=(D.users||[]).filter(u=>u.active!==false&&!u.email);return page('الإشعارات','الإشعارات تظهر دائمًا داخل النظام من أيقونة الجرس.',
 sec('البريد الإلكتروني','',[R('إرسال نسخة بالبريد','لكل مستخدم له بريد مسجّل',sw('notifMail'))])
 +(no.length?`<section class="box sgs"><div class="sgs-h"><h3>مستخدمون بلا بريد (${no.length})</h3><p>لن تصلهم إشعارات البريد ولا كود استعادة كلمة المرور.</p></div><div class="hb-l">${no.slice(0,30).map(u=>`<button type="button" class="b s o" data-a="nu" data-i="${esc(u.username)}">${esc(u.name)}</button>`).join('')}</div></section>`:''))};

/* ---------- حالة النظام ---------- */
let SI=null,SIl=0;
const LBL={Users:'المستخدمون',Log:'سجل العمليات',Notifs:'الإشعارات',JE:'القيود',InvDoc:'مستندات المخازن',InvLedger:'حركات المخزون',Ledger:'دفتر المخزون',PR:'طلبات الشراء',PO:'أوامر التوريد',SInv:'فواتير المبيعات',PInv:'فواتير المشتريات',Items:'الأصناف',Customers:'العملاء',Suppliers:'الموردون',Employees:'الموظفون',Accounts:'الحسابات',ProdOrders:'أوامر الإنتاج',Recipes:'الوصفات',WfRuns:'سجل الاعتمادات',Payments:'المدفوعات',Receipts:'التحصيلات',Settings:'الإعدادات والعدّادات',Notes:'الملاحظات',Files:'المرفقات',Attach:'المرفقات',Leaves:'الإجازات',PayRuns:'مسيرات الرواتب',CatOrders:'طلبات المناسبات',ImportLog:'سجل الاستيراد',Budgets:'الموازنات',Warehouses:'المخازن',Projects:'الفروع',Depts:'الإدارات',Profiles:'الأدوار',JL:'سطور القيود',AssetDep:'إهلاك الأصول',Assets:'الأصول الثابتة',OhItems:'بنود المصروفات التشغيلية',Banks:'البنوك والخزائن',Transfers:'التحويلات',Advances:'العهد والسلف',Packages:'باقات المنيو',CatDeposits:'العربون',ItemCats:'تصنيفات الأصناف',Contracts:'العقود',CostCenters:'مراكز التكلفة',RFQ:'طلبات العروض',Cheques:'الشيكات',BankLines:'كشوف البنك',AccrualCodes:'أكواد الاستحقاق',Accruals:'الاستحقاقات',AccrualRuns:'دفعات الاستحقاق',PeriodLocks:'أقفال الفترات',WfRules:'سلاسل الاعتماد',Delegations:'التفويضات'};
V.a_sys=()=>{if(!SI&&!SIl){SIl=1;api('sysInfo').then(j=>{SI=j}).catch(e=>{SI={err:e.message}}).finally(()=>{SIl=0;if(view==='a_sys')render()})}
 const x=SI,ok=x&&!x.err,has=n=>ok&&x.triggers&&x.triggers.includes(n),pct=ok?Math.min(100,x.cells/1e7*100):0;
 return `<div class="tb"><h2>حالة النظام والنسخ</h2><button type="button" class="b o" data-a="sysRe">تحديث</button></div>${!x?'<div class="box mu">جارٍ القراءة…</div>':x.err?`<div class="box">${esc(x.err)}</div>`:`
 <div class="cards"><div class="card"><small>حجم البيانات</small><h2>${pct<.1?'أقل من 0.1':pct.toFixed(1)}%</h2><small>من سعة ملف Google Sheets</small></div><div class="card"><small>آخر نسخة احتياطية</small><h2 style="font-size:19px">${x.backup.at?esc(new Date(x.backup.at).toLocaleDateString('en-GB')):'لا توجد'}</h2><small>${x.backup.on?'مستودع GitHub مضبوط':'لم يُضبط مستودع النسخ'}</small></div><div class="card"><small>رسائل البريد المتبقية اليوم</small><h2>${x.mail===null?'—':x.mail}</h2></div></div>
 <section class="box sgs"><div class="sgs-h"><h3>المهام التلقائية</h3><p>تُثبَّت من محرر Apps Script بتشغيل الدالة المذكورة مرة واحدة.</p></div>${[['warmCache','تجهيز البيانات للسرعة','setup'],['onSheetChange','التقاط التعديل اليدوي في الشيت','setup'],['processAccrualsDaily','ترحيل الاستحقاقات اليومية','setup'],['contractAlerts','تنبيهات العقود وتذكير الاعتمادات','installContractAlerts'],['backupToGitHub','النسخ الاحتياطي اليومي','installDailyBackup']].map(([f,t,i])=>R(t,has(f)?'':x.triggers?'شغّل '+i:'تعذّرت قراءة المشغّلات',`<span class="st ${has(f)?'ok':'wt'}" data-c="1">${has(f)?'يعمل':x.triggers?'غير مثبّت':'غير معروف'}</span>`)).join('')}</section>`}
 <section class="box sgs"><div class="sgs-h"><h3>النسخ والتصدير</h3></div>${R('نسخة احتياطية الآن','نسخة JSON كاملة إلى مستودع GitHub خاص (GH_REPO و GH_TOKEN في خصائص Apps Script)','<button type="button" class="b" data-a="bk">إنشاء نسخة</button>')}${R('تصدير كل البيانات','ملف Excel واحد، ورقة لكل جدول','<button type="button" class="b o" data-a="xall">تصدير Excel</button>')}${R('تحديث النسخة على هذا الجهاز','يمسح ملفات الواجهة والبيانات المؤقتة ويعيد التحميل. لا يمس قاعدة البيانات.','<button type="button" class="b o" data-a="sysClr">مسح وإعادة التحميل</button>')}</section>
 ${ok?`<div class="box"><h3>حجم الجداول</h3>${tbl(['الجدول','عدد السجلات'],x.rows.map(r=>[esc(LBL[r.n]||r.n),r.r<0?'<span class="st no" data-c="1">غير موجود: شغّل setup</span>':r.r.toLocaleString('en-US')]))}</div>`:''}`};
A.sysRe=()=>{SI=null;render()};
A.bk=async()=>{try{const j=await api('backup');toast('تم النسخ إلى '+j.path);SI=null;if(view==='a_sys')render()}catch(e){toast(e.message,1)}};
A.sysClr=async()=>{if(typeof outBox==='function'&&outBox().length){toast('توجد عمليات لم يتأكد حفظها؛ أعد إرسالها أولًا',1);return}if(!confirm('سيُعاد تحميل النظام من جديد. متابعة؟'))return;
 try{if(window.caches)for(const k of await caches.keys())await caches.delete(k);const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistrations();for(const x of r||[])await x.unregister()}catch(e){}bootClear();Object.keys(DR).forEach(k=>delete DR[k]);location.reload()};

/* ---------- سجل العمليات ---------- */
const LF={q:'',user:'',act:'',from:'',to:'',page:0};let LGd=null,LGk='',lgT=0;
const lgLoad=()=>{const k=JSON.stringify(LF);if(LGk===k&&LGd)return;LGk=k;api('logList',LF).then(j=>{if(LGk!==k)return;LGd=j;if(view==='a_log')render()}).catch(e=>{LGd={rows:[],n:0,acts:[],err:e.message};if(view==='a_log')render()})};
(window.GHB=window.GHB||[]).push({on:()=>false,get:()=>LGd,fetch:()=>null,set:()=>{},clear:()=>{LGk=''}});
V.a_log=()=>{lgLoad();const j=LGd,un=n=>{const u=(D.users||[]).find(x=>x.username===n);return u?u.name:n},pg=j?Math.ceil(j.n/(j.size||100)):0;
 return `<div class="tb"><h2>سجل العمليات</h2><button type="button" class="b o" data-a="lgX">تصدير الظاهر</button></div>
 <div class="box lgf-b"><div class="db" data-nodf><div><label>بحث</label><input id="lfQ" type="search" value="${esc(LF.q)}" placeholder="رقم مستند، اسم، تفاصيل"></div><div><label>المستخدم</label><select id="lfU"><option value="">الكل</option>${(D.users||[]).map(u=>`<option value="${esc(u.username)}"${u.username===LF.user?' selected':''}>${esc(u.name)}</option>`).join('')}</select></div><div><label>نوع العملية</label><select id="lfA"><option value="">الكل</option>${((j&&j.acts)||[]).map(a=>`<option${a===LF.act?' selected':''}>${esc(a)}</option>`).join('')}</select></div><div><label>من</label><input id="lfF" type="date" value="${LF.from}"></div><div><label>إلى</label><input id="lfT" type="date" value="${LF.to}"></div></div></div>
 <div class="box" data-nodf>${!j?'<p class="mu">جارٍ التحميل…</p>':j.err?esc(j.err):`<table data-nodf data-card><thead><tr><th>العملية</th><th>المستخدم</th><th>المرجع</th><th>التفاصيل</th><th>الوقت</th></tr></thead><tbody>${j.rows.map(l=>`<tr><td><b>${esc(l.action)}</b></td><td>${esc(un(l.user))}</td><td>${esc(l.ref)}</td><td>${esc(l.details)}</td><td>${esc(new Date(l.time).toLocaleString('en-GB'))}</td></tr>`).join('')||'<tr><td colspan="5" style="text-align:center">لا توجد عمليات بهذه الشروط</td></tr>'}</tbody></table>
 <div class="pgr"><span class="mu">${j.n.toLocaleString('en-US')} عملية</span>${pg>1?`<button type="button" class="b s o" data-a="lgP" data-i="-1"${LF.page?'':' disabled'}>الأحدث</button><b>${LF.page+1} / ${pg}</b><button type="button" class="b s o" data-a="lgP" data-i="1"${LF.page<pg-1?'':' disabled'}>الأقدم</button>`:''}</div>`}</div>`};
A.lgP=i=>{LF.page=Math.max(0,LF.page+ +i);LGd=null;render()};
A.lgX=()=>{if(LGd&&LGd.rows.length)XL.download('سجل العمليات',XL.build([{name:'السجل',rows:[['الوقت','المستخدم','العملية','المرجع','التفاصيل'].map(v=>({v,h:true}))].concat(LGd.rows.map(l=>[new Date(l.time).toLocaleString('en-GB'),l.user,l.action,l.ref,l.details].map(x=>String(x??'')))),widths:[20,16,26,24,60]}]))};
const lgSet=(k,v,ms)=>{if(LF[k]===v)return;LF[k]=v;LF.page=0;clearTimeout(lgT);lgT=setTimeout(lgLoad,ms)};
document.addEventListener('input',e=>{if(e.target.id==='lfQ')lgSet('q',e.target.value.trim(),450)});
document.addEventListener('change',e=>{const k={lfU:'user',lfA:'act',lfF:'from',lfT:'to'}[e.target.id];if(k)lgSet(k,e.target.value,0)});

/* ---------- المستخدمون: مؤشرات وتصفية فوق نفس الجدول ---------- */
let UF='all';
A.uf=k=>{UF=k;render()};
{const o=V.a_users;V.a_users=()=>{const all=D.users||[],F={all:()=>true,on:u=>u.active!==false,off:u=>u.active===false,admin:u=>u.role==='admin',none:u=>u.role!=='admin'&&!u.profName,mail:u=>u.active!==false&&!u.email};
 const T=[['all','الكل'],['on','نشط'],['off','معطّل'],['admin','مدير النظام'],['none','بلا دور'],['mail','بلا بريد']].filter(x=>x[0]==='all'||all.some(F[x[0]]));if(!T.some(x=>x[0]===UF))UF='all';
 const keep=D.users;let h;try{D.users=all.filter(F[UF]);h=o()}finally{D.users=keep}
 const chips=`<div class="fchips">${T.map(([k,t])=>`<button type="button" data-a="uf" data-i="${k}" class="${k===UF?'on':''}">${t} (${all.filter(F[k]).length})</button>`).join('')}</div>`;
 const i=h.indexOf('<div class="box"');return i<0?h+chips:h.slice(0,i)+chips+h.slice(i)}}

const st=document.createElement('style');st.id='set-css';st.textContent=`
.sg-sub{margin:-8px 0 18px;color:var(--m);max-width:70ch}
.sgf{display:grid;gap:18px;max-width:1080px}.sgf>.box{margin:0}
.sgs-h{display:flex;align-items:baseline;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;margin-bottom:6px}.sgs-h h3{margin:0!important}.sgs-h p{margin:0;color:var(--m);font-size:13px}
.sg-r{display:grid;grid-template-columns:minmax(200px,1fr) minmax(260px,1.35fr);gap:8px 28px;align-items:center;padding:14px 0;border-top:1px solid color-mix(in srgb,var(--l) 75%,transparent)}.sgs-h+.sg-r{border-top:0}.sg-r.top{align-items:start}
.sg-l b{display:block;font-weight:500}.sg-l small{display:block;color:var(--m);font-size:12.5px;line-height:1.6;margin-top:2px}
.sg-c{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap}.sg-c>input:not([type=range]){flex:1 1 200px;min-width:0}.sg-c>input[type=number]{flex:0 1 130px}.sg-u{color:var(--m)}.sg-c input[type=range]{flex:1;accent-color:var(--p);min-height:36px}
.swt{display:inline-flex;align-items:center;gap:12px;cursor:pointer;min-height:40px}.swt input{position:absolute;opacity:0;width:1px;height:1px}.swt i{width:50px;height:30px;border-radius:99px;background:color-mix(in srgb,var(--m) 42%,var(--c));position:relative;transition:background .15s;flex:none}.swt i::after{content:'';position:absolute;top:4px;inset-inline-start:4px;width:22px;height:22px;border-radius:50%;background:#fff;transition:inset-inline-start .15s}.swt input:checked+i{background:var(--p)}.swt input:checked+i::after{inset-inline-start:24px}.swt input:focus-visible+i{outline:3px solid color-mix(in srgb,var(--p) 40%,transparent);outline-offset:2px}.swt span::before{content:attr(data-off);color:var(--m)}.swt input:checked~span::before{content:attr(data-on);color:var(--t)}
.sgm{display:flex;flex-wrap:wrap;gap:6px}.sgm label{cursor:pointer}.sgm input{position:absolute;opacity:0;width:1px;height:1px}.sgm span{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:var(--rb);background:var(--s);font-size:13.5px}.sgm input:checked+span{background:var(--btn);color:var(--btt)}.sgm input:focus-visible+span{outline:2.5px solid var(--p);outline-offset:2px}
.sw3{display:inline-flex}.sw3 u{width:14px;height:14px;border-radius:50%;margin-inline-start:-4px;box-shadow:0 0 0 1.5px var(--c)}.sw3 u:first-child{margin:0}
.clr{display:inline-flex;align-items:center;gap:12px}.clr input[type=color]{width:64px;height:42px;padding:3px;cursor:pointer;background:var(--s);border:0;border-radius:var(--ri)}.clr code{font:inherit;font-size:13px;color:var(--m);direction:ltr}
.prs{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px;margin-top:8px}.pre{border:2px solid transparent;border-radius:var(--rt);background:var(--s);padding:10px 10px 12px;font:inherit;color:var(--t);cursor:pointer;display:grid;gap:10px}.pre b{font-weight:500;font-size:13.5px}.pre.on{border-color:var(--p);background:color-mix(in srgb,var(--p) 8%,var(--c))}.pre:focus-visible{outline:2.5px solid var(--p);outline-offset:2px}
.pre-v{display:grid;grid-template-columns:18px 1fr 1fr;grid-template-rows:26px 26px;gap:4px;padding:6px;background:var(--b);border-radius:var(--ri)}.pre-v u{border-radius:var(--rr);background:var(--w)}.pre-v u:nth-child(1){grid-row:1/3;background:var(--z)}.pre-v u:nth-child(2){background:var(--x)}.pre-v u:nth-child(3){background:var(--y)}.pre-v u:nth-child(4){grid-column:2/4;background:linear-gradient(90deg,var(--w) 50%,var(--m1) 50%)}
.prs.ly{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}.ly-v{height:74px;display:flex;gap:5px;padding:7px;background:var(--l);border-radius:var(--ri)}.ly-v u{background:var(--c);border-radius:6px;flex:1}.ly-v u:nth-child(2){flex:1.6;background:var(--p)}.ly-v.end{flex-direction:row-reverse}.ly-v.center{background:var(--p);align-items:center;justify-content:center}.ly-v.center u:nth-child(2){display:none}.ly-v.center u{flex:0 0 38%;height:80%}
.smp .hd-k{gap:10px}.smp .hd-kc{min-height:118px;padding:16px;flex:1 1 130px}.smp .hd-kc[data-k=cash]{flex:1.4 1 170px}.smp .hd-kv{font-size:24px!important;padding-block:6px}.smp>.box{background:var(--bg);margin:14px 0 0}.smp table{background:var(--c);border-radius:var(--rt)}.smp-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.smp-b input{flex:1 1 140px;min-width:0}
.lpv-b{position:relative;overflow:hidden;border-radius:var(--rt);background:var(--bg);min-height:200px;direction:rtl}.lpv-b iframe{position:absolute;top:0;border:0;transform-origin:top right;border-radius:14px}
.lgx{display:flex;flex-wrap:wrap;gap:12px;align-items:center;width:100%}.lgx-i{display:grid;place-items:center;width:92px;height:92px;border-radius:var(--rt);background:var(--s);padding:8px}.lgx-i img{max-width:100%;max-height:100%;object-fit:contain}.lgx-i.w{width:150px;padding:0;overflow:hidden}.lgx-i.w img{width:100%;height:100%;object-fit:cover}.lgx details{flex:1 1 100%}.lgx details input{width:100%;margin-top:8px}.lgx-b{display:flex;gap:6px;flex-wrap:wrap}.lgx summary{color:var(--m);font-size:13px}
.drz{display:flex;align-items:center;gap:14px;flex:1 1 220px;border:2px dashed var(--l);border-radius:var(--rt);padding:16px 18px;cursor:pointer;color:var(--m)}.drz:hover,.drz.on{border-color:var(--p);background:color-mix(in srgb,var(--p) 6%,transparent)}.drz b{display:block;font-weight:500;color:var(--t)}.drz small{font-size:12.5px}.drz:focus-within{border-color:var(--p)}
.dcp{background:#fff;color:#222;border:1px solid var(--l);border-radius:var(--ri);padding:18px;max-width:620px}.dcp-h{display:flex;gap:14px;align-items:center;border-bottom:3px solid var(--p);padding-bottom:12px}.dcp-h img{height:54px;max-width:110px;object-fit:contain}.dcp-h b{display:block;font-size:16px}.dcp-h small{display:block;color:#555;font-size:12px}.dcp-h em{margin-inline-start:auto;font-style:normal;font-weight:600;color:var(--p)}.dcp-l{display:grid;gap:9px;padding:18px 0}.dcp-l i{height:9px;border-radius:5px;background:#e9edeb}.dcp-l i:last-child{width:46%}.dcp-f{border-top:1px solid #ddd;padding-top:9px;text-align:center;font-size:12px;color:#555}
.sg-bar{position:sticky;bottom:14px;z-index:20;display:flex;align-items:center;gap:10px;max-width:1080px;margin-top:18px;padding:10px 12px;padding-inline-start:22px;border-radius:var(--rt);background:var(--side,#15201d);color:#fff;box-shadow:0 0 0 1px color-mix(in srgb,#fff 14%,transparent),0 16px 40px rgba(8,20,16,.32)}.sg-bar[hidden]{display:none}.sg-bar span{flex:1;font-weight:500}.sg-bar .b.o{background:rgba(255,255,255,.14);color:#fff}
.hb-g{margin-bottom:22px}.hb-g[hidden]{display:none}.hb-g h3{margin:0 0 10px;font-size:15px;font-weight:600;color:var(--m)}.hb-c{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:12px}
.hbi{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center;text-align:start;border:0;border-radius:var(--rt);background:var(--c);color:var(--t);font:inherit;padding:16px;cursor:pointer;min-height:88px}.hbi[hidden]{display:none}.hbi:hover{background:var(--mint2)}.hbi:focus-visible{outline:2.5px solid var(--p);outline-offset:2px}.hbi i{grid-row:1/3;width:48px;height:48px;border-radius:var(--ri);background:var(--mint2);display:grid;place-items:center;color:var(--pt)}.hbi b{display:block;font-weight:600;font-size:15px}.hbi small{color:var(--m);font-size:12.5px;line-height:1.5}.hbi em{grid-column:2;font-style:normal;font-size:12.5px;font-weight:500;color:var(--pt)}
.hb-st{display:grid;gap:14px}.hb-p{display:grid;gap:10px}.hb-b{height:10px;border-radius:99px;background:var(--s);overflow:hidden}.hb-b i{display:block;height:100%;background:var(--p);border-radius:99px}.hb-l{display:flex;flex-wrap:wrap;gap:6px}
.pgr{display:flex;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap}.pgr .mu{flex:1}
#hbq{flex:0 1 280px}
@media(max-width:760px){.sg-r{grid-template-columns:minmax(0,1fr);gap:10px}.sg-c>input[type=number]{flex:0 1 150px}.sgf{gap:12px}.sg-bar{bottom:10px;padding-inline-start:16px}.prs{grid-template-columns:repeat(2,minmax(0,1fr))}.hbi{min-height:76px;padding:14px}#hbq{flex:1 1 100%!important}.sg-sub{margin-top:-4px}}
`;document.head.appendChild(st);
})();
