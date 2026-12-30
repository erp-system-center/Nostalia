/* =====================================================================
   mod-svc.js — دليل الخدمات (المبيعات والمشتريات) + تصنيفات الأصناف بحساباتها الافتراضية
   + قوائم أسعار البيع. التابات: s_svc و s_pl (من المبيعات)، p_svc (من المشتريات)، c_icat (من الحسابات). الخادم: Coding.gs
   الآلية: الخدمة لها كود SRV وحساب إيراد (عند البيع) وحساب مصروف (عند الشراء)؛ وإن تُركا تُورَّث من «تصنيف» الخدمة، وإلا الافتراضي النظامي.
   ===================================================================== */
(()=>{
const SV=()=>D.svc||{svcs:[],cats:[],revAccs:[],expAccs:[]};
const accNm=(l,id)=>{const a=(l||[]).find(x=>x.id==id);return a?a.code+' · '+a.name:''};
const catOf=n=>SV().cats.find(c=>c.active&&c.name===n);
const effRev=s=>{if(s.revAcc&&accNm(SV().revAccs,s.revAcc))return accNm(SV().revAccs,s.revAcc);const c=catOf(s.cat);return c&&c.revAcc&&accNm(SV().revAccs,c.revAcc)?accNm(SV().revAccs,c.revAcc)+' <small class="mu">(من التصنيف)</small>':'<span class="mu">إيرادات المبيعات (افتراضي)</span>'};
const effExp=s=>{if(s.acc&&accNm(SV().expAccs,s.acc))return accNm(SV().expAccs,s.acc);const c=catOf(s.cat);return c&&c.expAcc&&accNm(SV().expAccs,c.expAcc)?accNm(SV().expAccs,c.expAcc)+' <small class="mu">(من التصنيف)</small>':'<span class="mu">مصروف الخدمات (افتراضي)</span>'};
const canS=()=>D.sal&&['admin','officer','manager'].includes(D.sal.role);
const canP=()=>D.user&&['admin','procurement','manager'].includes(D.user.role);
const canC=()=>D.acc&&['admin','manager'].includes(D.acc.role);
const bd=on=>`<span class="st">${on?'نشط':'موقوف'}</span>`;

/* ---------- دليل الخدمات ---------- */
const svcView=(mode)=>{
  const can=mode==='s'?canS():canP(),L=sortCodesInactiveLast(SV().svcs);
  return head(mode==='s'?'دليل الخدمات (للبيع)':'دليل الخدمات (للشراء)',can?(mode==='s'?'nsvs':'nsvp'):'','+ خدمة جديدة')
   +`<div class="box">${tbl(['الكود','الخدمة','الوحدة','سعر البيع','التصنيف','حساب الإيراد (البيع)','حساب المصروف (الشراء)','الحالة',''],L.map(s=>[esc(s.code),esc(s.name),esc(s.unit),f(s.price),esc(s.cat)||'—',effRev(s),effExp(s),bd(s.active),can?btn(mode==='s'?'nsvs':'nsvp','e|'+s.id,'تعديل','o')+btn(mode==='s'?'dsvs':'dsvp',s.id,'حذف','r'):'']))}</div>`
   +`<p class="mu">كل خدمة لها كود ثابت (SRV-0001...) وتُباع في فاتورة المبيعات وتُشترى في فاتورة المشتريات. <b>الحساب يُحدَّد تلقائيًا:</b> حساب الخدمة ← حساب تصنيفها ← الحساب النظامي الافتراضي. أنشئ التصنيفات وحساباتها من «تصنيفات الأصناف» في الحسابات.</p>`;
};
V.s_svc=()=>svcView('s');
V.p_svc=()=>svcView('p');
const svcForm=(mode,arg)=>{
  const id=(arg||'').startsWith('e|')?arg.slice(2):'',x=id?SV().svcs.find(s=>s.id==id):{active:true,price:0};if(id&&!x)return;
  const catOpts=[['','— بدون تصنيف —']].concat(SV().cats.filter(c=>c.active||c.name===x.cat).map(c=>[c.name,c.name]));
  mdl(id?'تعديل خدمة '+x.code:'خدمة جديدة',
   fld('اسم الخدمة','name',x.name||'','text','full')+fld('الوحدة','unit',x.unit||'خدمة','text')+fld('سعر البيع الافتراضي','price',x.price??0,'number')
   +sel('التصنيف (يورّث حساباته)','cat',catOpts,x.cat||'','full')
   +sel('حساب الإيراد (عند البيع)','revAcc',[['','— حسب التصنيف / الافتراضي —']].concat(SV().revAccs.map(a=>[a.id,a.code+' · '+a.name])),x.revAcc||'')
   +sel('حساب المصروف (عند الشراء)','acc',[['','— حسب التصنيف / الافتراضي —']].concat(SV().expAccs.map(a=>[a.id,a.code+' · '+a.name])),x.acc||'')
   +(id?sel('الحالة','active',[['true','نشطة'],['false','موقوفة']],x.active?'true':'false'):'')+XFH('Services',x),
   ()=>{const o=rd();if(!(o.name||'').trim()){toast('أدخل اسم الخدمة',1);return false}
    return run(mode==='s'?'saveSvc':'saveSvcP',{...o,id:id||undefined},'تم حفظ الخدمة').then(r=>r!==false)})};
A.nsvs=a=>{if(canS())svcForm('s',a)};
A.nsvp=a=>{if(canP())svcForm('p',a)};
const svcDel=(mode,i)=>{const x=SV().svcs.find(s=>s.id==i);if(x&&confirm('حذف الخدمة «'+x.name+'»؟ (لا تُحذف إن استُخدمت في مستندات؛ أوقفها بدل الحذف)'))run(mode==='s'?'delSvc':'delSvcP',{id:i},'تم حذف الخدمة')};
A.dsvs=i=>svcDel('s',i);
A.dsvp=i=>svcDel('p',i);

/* ---------- تصنيفات الأصناف والخدمات ---------- */
V.c_icat=()=>{
  const L=sortCodesInactiveLast(SV().cats);
  return head('تصنيفات الأصناف والخدمات',canC()?'nic':'','+ تصنيف جديد')
   +`<div class="box">${tbl(['الكود','التصنيف','حساب الإيراد الافتراضي','حساب المصروف الافتراضي','الحالة',''],L.map(c=>[esc(c.code),esc(c.name),esc(accNm(SV().revAccs,c.revAcc))||'<span class="mu">—</span>',esc(accNm(SV().expAccs,c.expAcc))||'<span class="mu">—</span>',bd(c.active),canC()?btn('nic','e|'+c.id,'تعديل','o')+btn('dic',c.id,'حذف','r'):'']))}</div>`
   +`<p class="mu">التصنيف يحمل حسابات افتراضية تَرثها كل الأصناف والخدمات التي تحمل اسمه (مثل: «تموين» ← إيرادات التموين / مصروف التموين). حساب الصنف نفسه يتغلّب على حساب التصنيف. أنشئ حسابات الإيراد والمصروف من دليل الحسابات أولًا.</p>`;
};
A.nic=arg=>{if(!canC())return;const id=(arg||'').startsWith('e|')?arg.slice(2):'',x=id?SV().cats.find(c=>c.id==id):{active:true};if(id&&!x)return;
  mdl(id?'تعديل تصنيف '+x.code:'تصنيف جديد',fld('اسم التصنيف','name',x.name||'','text','full')
   +sel('حساب الإيراد الافتراضي','revAcc',[['','— بدون —']].concat(SV().revAccs.map(a=>[a.id,a.code+' · '+a.name])),x.revAcc||'')
   +sel('حساب المصروف الافتراضي','expAcc',[['','— بدون —']].concat(SV().expAccs.map(a=>[a.id,a.code+' · '+a.name])),x.expAcc||'')
   +(id?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):'')+XFH('ItemCats',x),
   ()=>{const o=rd();if(!(o.name||'').trim()){toast('أدخل اسم التصنيف',1);return false}return run('saveICat',{...o,id:id||undefined,ver:x.ver},'تم حفظ التصنيف').then(r=>r!==false)})};
A.dic=i=>{const x=SV().cats.find(c=>c.id==i);if(x&&confirm('حذف التصنيف «'+x.name+'»؟'))run('delICat',{id:i},'تم الحذف')};

/* ---------- قوائم الأسعار (المبيعات ← الإعداد) ----------
   سعر القائمة يظهر تلقائيًا في فاتورة المبيعات (mod-sales.js). متوسط سعر البيع المرجّح = قيمة المبيعات بعد الخصم وقبل الضريبة ÷ الكمية المباعة (فواتير مرحّلة). */
const SAL=()=>D.sal||{},pls=()=>SAL().pls||[],canPl=()=>['admin','manager'].includes(SAL().role);
const plSt=p=>{const t=today();return !p.active?'موقوفة':p.start&&t<p.start?'تبدأ '+p.start.split('-').reverse().join('/'):p.end&&t>p.end?'منتهية':'سارية'};
const sellable=()=>(SAL().items||[]).filter(i=>i.active);
const avgOf=id=>((SAL().avgS||{})[id]||[0,0,0,''])
const costOf=id=>{const L=((D.inv||{}).cost&&D.inv.stock)||null;if(!L)return null;let q=0,v=0;L.forEach(s=>{if(s.item===id){q+=+s.q||0;v+=+s.v||0}});return q>0&&v>0?v/q:0};
V.s_pl=()=>{
  if(!SAL().linked)return head('قوائم الأسعار')+'<div class="box mu">الربط المحاسبي غير مُفعَّل؛ يفعّله مدير النظام من مديول الحسابات.</div>';
  const L=sortCodesInactiveLast(pls()),cu=id=>(SAL().custs||[]).filter(c=>c.pl===id).length;
  return head('قوائم الأسعار',canPl()?'npl0':'','+ قائمة أسعار')
   +`<div class="box">${tbl(['الكود','القائمة','من تاريخ','إلى تاريخ','عدد الأصناف','عملاء مرتبطون','الحالة',''],L.map(p=>[esc(p.code),`<b>${esc(p.name)}</b>`+(p.def?' <span class="st">الافتراضية</span>':''),esc(p.start)||'—',esc(p.end)||'—',Object.keys(p.lines).length,cu(p.id),`<span class="st">${esc(plSt(p))}</span>`,btn('vpl',p.id,'عرض الأسعار','g')+(canPl()?btn('npl0',p.id,'تعديل','o')+btn('cpl',p.id,'نسخ','o')+btn('dpl0',p.id,'حذف','r'):'')]))}</div>`
   +`<p class="mu">في فاتورة المبيعات تُختار القائمة تلقائيًا: <b>قائمة العميل</b> (من بيانات العميل) ثم <b>القائمة الافتراضية</b>، ويظهر سعر الصنف منها. الصنف غير الموجود في القائمة يأخذ سعر البيع المسجل عليه. الأسعار قبل الضريبة، وتعديل القائمة لا يغيّر الفواتير المحفوظة.</p>`};
const pct1=(a,b)=>b>0?((a-b)/b*100):null,sgp=n=>n==null?'—':`<span style="color:${n>=0?'var(--ok)':'#b3261e'}">${n>0?'\u200e+':''}${n.toFixed(1)}%</span>`;
const plHead=()=>['الكود','الصنف','الوحدة'].concat(costOf('')!==null?['متوسط التكلفة']:[],['متوسط سعر البيع (مرجّح)','سعر البيع المسجل','سعر القائمة','الفرق عن المتوسط %']);
const plRowsV=p=>Object.keys(p.lines).map(id=>(SAL().items||[]).find(i=>i.id===id)).filter(Boolean).map(i=>{const a=avgOf(i.id),c=costOf(i.id),pr=p.lines[i.id];return[esc(i.code),esc(i.name),esc(i.unit)].concat(c!==null?[c>0?f(c):'—']:[],[a[0]>0?f(a[0]):'—',i.price?f(i.price):'—',`<b>${f(pr)}</b>`,sgp(a[0]>0?pct1(pr,a[0]):null)])});
A.vpl=i=>{const p=pls().find(z=>z.id===i);if(!p)return;mdl('قائمة أسعار '+p.code+' · '+p.name,kv('من تاريخ',p.start)+kv('إلى تاريخ',p.end)+kv('الحالة',plSt(p)+(p.def?' — الافتراضية':''))+(p.note?kv('ملاحظات',p.note):'')+`<div class="full" style="overflow-x:auto">${tbl(plHead(),plRowsV(p))}</div><div class="full"><button type="button" class="b g" data-a="plp" data-i="${esc(i)}">طباعة</button> <button type="button" class="b g" data-a="plx" data-i="${esc(i)}">Excel</button> <span class="mu">النسخة المطبوعة للعميل تعرض سعر القائمة فقط.</span></div>`,null)};
const plOut=(i,x)=>{const p=pls().find(z=>z.id===i);if(!p)return;docOut(printHead('قائمة أسعار — '+p.name)+`<div class="g"><div><p><b>الكود:</b> ${esc(p.code)}</p></div><div>${p.start?`<p><b>من تاريخ:</b> ${esc(p.start)}</p>`:''}${p.end?`<p><b>إلى تاريخ:</b> ${esc(p.end)}</p>`:''}</div></div>`+tbl(['الكود','الصنف','الوحدة','السعر (قبل الضريبة)'],Object.keys(p.lines).map(id=>(SAL().items||[]).find(z=>z.id===id)).filter(Boolean).map(z=>[esc(z.code),esc(z.name),esc(z.unit),f(p.lines[z.id])]))+printFoot(),'قائمة أسعار '+p.name,x)};
A.plp=i=>plOut(i,0);A.plx=i=>plOut(i,1);
const plRow=(i,p)=>{const a=avgOf(i.id),c=costOf(i.id);return `<tr data-i="${esc(i.id)}"><td>${esc(i.code)}</td><td>${esc(i.name)}</td><td>${esc(i.unit)}</td>${c!==null?`<td>${c>0?f(c):'—'}</td>`:''}<td>${a[0]>0?`<span title="من ${q3(a[1])} ${esc(i.unit)} مباعة، وآخر سعر ${f(a[2])}">${f(a[0])}</span>`:'—'}</td><td>${i.price?f(i.price):'—'}</td><td><input class="plv" type="number" min="0" step="any" value="${p??''}" style="width:110px" aria-label="سعر ${esc(i.name)}"></td><td class="pld">—</td></tr>`};
window.plCalc=()=>{let n=0;$$('#plt tbody tr').forEach(r=>{const v=r.querySelector('.plv').value,a=avgOf(r.dataset.i)[0];if(v!=='')n++;r.querySelector('.pld').innerHTML=v===''||!(a>0)?'—':sgp(pct1(+v,a))});const e=$('#pln');if(e)e.textContent=n+' صنف له سعر في القائمة'};
window.plFlt=()=>{const q=($('#plq').value||'').trim().toLowerCase(),o=$('#plo').checked;$$('#plt tbody tr').forEach(r=>{r.hidden=(!!q&&!r.textContent.toLowerCase().includes(q))||(o&&r.querySelector('.plv').value==='')})};
/* تعبئة/تعديل جماعي للصفوف الظاهرة فقط (بعد البحث) */
window.plBulk=()=>{const src=$('#pls').value,k=1+(+$('#plk').value||0)/100,rn=+$('#plr').value||0;let n=0,z=0;
  $$('#plt tbody tr').forEach(r=>{if(r.hidden)return;const i=(SAL().items||[]).find(x=>x.id===r.dataset.i)||{},e=r.querySelector('.plv');
    const b=src==='cur'?+e.value:src==='price'?+i.price:src==='avg'?avgOf(i.id)[0]:src==='cost'?costOf(i.id)||0:0;if(!(b>0)){if(src!=='cur'||e.value!=='')z++;return}
    let v=b*k;v=rn?Math.round(v/rn)*rn:Math.round(v*100)/100;e.value=+v.toFixed(4);n++});
  plCalc();toast(n?'حُسب سعر '+n+' صنف'+(z?'، و'+z+' بلا قيمة أساس فلم تتغير':''):'لا توجد أصناف ظاهرة لها قيمة أساس',!n)};
const plForm=(x,id)=>{const its=(SAL().items||[]).filter(i=>i.active||(x.lines||{})[i.id]!==undefined),has=i=>(x.lines||{})[i.id]!==undefined,ord=its.slice().sort((a,b)=>has(b)-has(a)||(b.pk==='منتج تام')-(a.pk==='منتج تام'));
  mdl(id?'تعديل قائمة أسعار '+x.code:'قائمة أسعار جديدة',fld('اسم القائمة','name',x.name||'','text','full')+fld('من تاريخ (اختياري)','start',x.start||'','date')+fld('إلى تاريخ (اختياري)','end',x.end||'','date')
   +sel('الاستخدام','def',[['false','تُختار يدويًا أو من بيانات العميل'],['true','القائمة الافتراضية لكل الفواتير']],x.def?'true':'false')+sel('الحالة','active',[['true','نشطة'],['false','موقوفة']],x.active===false?'false':'true')
   +`<div class="full" style="border:1px solid var(--l);border-radius:16px;padding:12px 16px"><b>حساب الأسعار دفعة واحدة</b><div class="pc-fb" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin:8px 0 0"><div><label>الأساس</label><select id="pls"><option value="price">سعر البيع المسجل على الصنف</option><option value="avg">متوسط سعر البيع المرجّح</option>${costOf('')!==null?'<option value="cost">متوسط التكلفة</option>':''}<option value="cur">السعر الحالي في القائمة</option></select></div><div><label>زيادة أو خفض %</label><input id="plk" type="number" step="any" value="0" style="width:100px"></div><div><label>التقريب</label><select id="plr"><option value="0">بدون (قرشين)</option><option value="0.25">ربع جنيه</option><option value="0.5">نصف جنيه</option><option value="1">جنيه</option><option value="5">5 جنيه</option></select></div><div><button type="button" class="b o" onclick="plBulk()">تطبيق على الأصناف الظاهرة</button></div></div></div>`
   +`<div class="full" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><input id="plq" placeholder="بحث عن صنف" oninput="plFlt()" style="max-width:240px"><label class="chk"><input type="checkbox" id="plo" onchange="plFlt()"> الأصناف المسعّرة فقط</label><span class="mu" id="pln"></span></div>`
   +`<div class="full" style="overflow:auto;max-height:52vh"><table id="plt" data-nolg data-notf><thead><tr>${plHead().map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${ord.map(i=>plRow(i,(x.lines||{})[i.id])).join('')}</tbody></table></div><p class="full mu">اترك السعر فارغًا للصنف الذي لا يدخل القائمة. ولتعديل أسعار كثيرة من إكسل: الاستيراد ← تعديل التكويدات ← أسعار القوائم.</p>`+fld('ملاحظات','note',x.note||'','text','full'),
   ()=>{const o=rd(),L=$$('#plt tbody tr').map(r=>({i:r.dataset.i,p:r.querySelector('.plv').value})).filter(l=>l.p!=='');if(!(o.name||'').trim()){toast('أدخل اسم قائمة الأسعار',1);return false}if(!L.length){toast('اكتب سعر صنف واحد على الأقل',1);return false}
    return run('savePl',{name:o.name,start:o.start,end:o.end,def:o.def,active:o.active,note:o.note,lines:L,id:id||undefined,ver:x.ver},'تم حفظ قائمة الأسعار').then(r=>r!==false)});
  $('#plt').addEventListener('input',plCalc);plCalc();
  /* صنف كُوّد من جهاز آخر أثناء التسعير: يُضاف صفه في آخر الجدول دون المساس بالأسعار المكتوبة */
  window.LVF=()=>{const t=$('#plt');if(!t)return;const have=new Set([...t.tBodies[0].rows].map(r=>r.dataset.i)),nw=(SAL().items||[]).filter(i=>i.active&&!have.has(i.id));if(!nw.length)return;t.tBodies[0].insertAdjacentHTML('beforeend',nw.map(i=>plRow(i)).join(''));plFlt();toast('أُضيف للجدول: '+nw.slice(0,2).map(i=>i.name).join('، ')+(nw.length>2?' و'+(nw.length-2)+' غيرها':''))}};
A.npl0=i=>{if(!canPl())return;const x=i?pls().find(p=>p.id===i):{lines:{},def:!pls().some(p=>p.def)};if(x)plForm(x,i||'')};
A.cpl=i=>{const x=pls().find(p=>p.id===i);if(x&&canPl())plForm({...x,name:x.name+' (نسخة)',def:false,ver:undefined},'')};
A.dpl0=i=>{const x=pls().find(p=>p.id===i);if(x&&confirm('حذف قائمة الأسعار «'+x.name+'»؟'))run('delPl',{id:i},'تم حذف القائمة')};

/* ---------- التنقل ---------- */
const wrap=(k,items)=>{const m=MODS[k];if(!m)return;const o=m.nav;m.nav=()=>o().concat(items())};
wrap('sal',()=>[['s_svc','دليل الخدمات'],['s_pl','قوائم الأسعار']]);
wrap('proc',()=>canP()?[['p_svc','دليل الخدمات']]:[]);
if(typeof NAVX!=='undefined'&&NAVX.acc)NAVX.acc.push(['c_icat','تصنيفات الأصناف']);
})();
