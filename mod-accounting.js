/* =====================================================================
   مديول الحسابات: لوحة التحكم، القيود، الموردون والسداد، دفتر الأستاذ، ميزان المراجعة،
   القوائم المالية (قائمة الدخل حسب الفرع، المركز المالي، تقادم الموردين)،
   دليل الحسابات، الفروع ومراكز الربح، الفترات وفحص السلامة
   ===================================================================== */
(()=>{
const AC=()=>D.acc;
const ar=()=>AC().role;
const isAM=()=>['admin','manager'].includes(ar());
const canJE=()=>['admin','manager','accountant'].includes(ar());
const accO=id=>AC().accounts.find(a=>a.id==id)||{};
const accN=id=>{const a=accO(id);return a.code?a.code+' · '+a.name:'—'};
const prjN=id=>id?((AC().projects.find(p=>p.id==id)||{}).name||'؟'):'غير موزع';
const TYPES={asset:'أصول',liability:'خصوم',equity:'حقوق الملكية',revenue:'إيرادات',expense:'مصروفات'};
const JT={MAN:'قيد يدوي',EXP:'مصروف',REC:'سند قبض',PAYV:'سند صرف',PAYR:'مسير رواتب',PAYP:'صرف رواتب',GRN:'استلام مخزني',ISS:'صرف مخزني',OPN:'رصيد افتتاحي مخزني',CNT:'تسوية جرد',PAY:'سداد مورد',PINV:'فاتورة مشتريات',SINV:'فاتورة مبيعات',RCT:'تحصيل عميل',ODP:'عربون عميل (دفعة مقدمة)',OPENAP:'قيد افتتاحي',OPENBK:'رصيد افتتاحي بنك/خزينة',TRN:'تحويل نقدي',ADV:'صرف عهدة/سلفة',ADVS:'تسوية عهدة',DEP:'إهلاك أصول',FAP:'اقتناء أصل',FAD:'استبعاد أصل',MIS:'صرف خامات للتصنيع',MRT:'مرتجع خامات من التصنيع',MFR:'استلام منتج تام',MTM:'تحميل عمل تصنيع',MVR:'تسوية فروقات التصنيع',ACCR:'تحميل استحقاق'};
const jtN=t=>String(t).startsWith('REV-')?'عكس: '+(JT[t.slice(4)]||t.slice(4)):(JT[t]||t);
window.JTN=jtN;
const jTot=j=>Math.round(j.lines.reduce((s,l)=>s+(+l.dr||0),0)*100)/100;
const yStart=()=>today().slice(0,4)+'-01-01';
const ST={tb:{from:yStart(),to:today(),proj:''},gl:{acc:'',from:yStart(),to:today(),proj:''},ie:{from:yStart(),to:today(),dim:'',fdim:'',fval:'',accountView:'all'},bs:{to:today(),accountView:'all'},age:{to:today()},rt:'ie'};
const jeById=id=>AC().je.find(j=>j.id==id)||(JR.res&&JR.res.list.find(j=>j.id==id));

MODS.acc={title:'الحسابات',has:()=>D.user.mods.acc,nav:()=>{
  if(!AC().linked)return ar()=='admin'?[['c_act','تفعيل الحسابات']]:[['c_na','غير مفعّل']];
  const N=[['c_dash','لوحة التحكم'],['c_je','القيود اليومية'],['c_vch','المقبوضات والمدفوعات'],['c_ap','الموردون والسداد'],['c_gl','دفتر الأستاذ'],['c_tb','ميزان المراجعة'],['c_rep','قائمة الدخل'],['c_bs','المركز المالي'],['c_age','تقادم أرصدة الموردين'],['c_accrual_report','تقرير الاستحقاقات'],['c_coa','دليل الحسابات'],['c_prj','الفروع ومراكز الربح'],['c_map','ربط الحسابات'],['c_per','الإعداد والإقفال']];
  return N.concat(NAVX.acc);
}};

/* ---------- غير مفعّل ---------- */
V.c_na=()=>`<div class="box"><h3>مديول الحسابات غير مفعّل بعد</h3><p class="mu">يفعّله مدير النظام. بعد التفعيل تُنشأ القيود تلقائيًا من المشتريات والمخازن.</p></div>`;
V.c_act=()=>`<div class="box"><h3>تفعيل الربط المحاسبي</h3>
<p>عند التفعيل يحدث الآتي، ولا يمكن التراجع عنه:</p>
<ul><li>يُنشأ دليل حسابات جاهز لنشاط الكيترينج (يمكن تعديله وإضافة حسابات).</li>
<li>يُرحَّل قيد افتتاحي تلقائي بقيمة المخزون الحالية وبما استُلم ولم يُسدَّد من أوامر التوريد.</li>
<li>كل استلام وصرف وجرد ورصيد افتتاحي مخزني يُنشئ قيده تلقائيًا، وسداد الموردين يتم بدفعات من الخزينة أو البنك.</li>
<li>لا تُقبل مستندات مخزنية أو قيود بتاريخ قبل اليوم (بداية التطبيق المحاسبي)، ويصبح ربط المخازن بالمشتريات إلزاميًا.</li></ul>
<p class="mu">قبل التفعيل: أدخل الأرصدة الافتتاحية للمخزون، وأنهِ أو أغلق أوامر التوريد التي لا تريدها في المستحقات.</p>
<button class="b" data-a="cact">تفعيل الربط المحاسبي</button></div>`;
A.cact=()=>{if(confirm('تفعيل الربط المحاسبي؟ لا يمكن التراجع عن هذا الإجراء.'))run('enableAcc',{},'تم تفعيل الحسابات')};

/* ---------- لوحة التحكم ---------- */
V.c_dash=()=>{const s=AC().sum||{cash:0,ap:0,rev:0,exp:0,cogs:0,gross:0,profit:0},dr=AC().je.filter(j=>j.st=='مسودة'),cash=AC().accounts.filter(a=>a.cash);
  const cd=[['النقدية والبنوك (ج.م)',f(s.cash)],['مستحق للموردين (ج.م)',f(s.ap)],['إجمالي الإيرادات',f(s.rev)],['مجمل الربح',f(s.gross)],['إجمالي المصروفات (شامل تكلفة المبيعات)',f(s.exp)],['صافي الربح / (الخسارة)',f(s.profit)]];
  if(isAM())cd.push(['قيود بانتظار الترحيل',dr.length]);
  return `<div class="cards">${cd.map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>
<div class="box"><h3>أرصدة الخزائن والبنوك</h3>${tbl(['الحساب','الرصيد'],cash.map(a=>[esc(a.code+' · '+a.name),f(AC().bal[a.id]||0)]))}</div>
<div class="box"><h3>آخر القيود</h3>${tbl(['الرقم','التاريخ','النوع','البيان','المبلغ','الحالة'],AC().je.filter(j=>j.st!='مسودة').slice(0,8).map(j=>[j.no,j.date,jtN(j.type),esc(j.memo),f(jTot(j)),st(j.st)]))}</div>
<p class="mu">${AC().closedTo?'الفترة مُقفلة حتى '+esc(AC().closedTo)+'. ':'لا توجد فترة مُقفلة. '}بداية التطبيق المحاسبي: ${esc(AC().start)} (تُقبل حركات بتواريخ أقدم وتدخل في الأرصدة الافتتاحية).</p>`};

/* ---------- القيود ---------- */
const jsel=(s,manual)=>'<option value="">— الحساب —</option>'+AC().accounts.filter(a=>a.active).map(a=>`<option value="${esc(a.id)}"${a.id==s?' selected':''}>${esc(a.code)} · ${esc(a.name)}</option>`).join('');
const psel=s=>{const cur=s||mainProjId(AC().projects||[]);return '<option value="">غير موزع</option>'+AC().projects.filter(p=>p.active||p.id==cur).map(p=>`<option value="${esc(p.id)}"${p.id==cur?' selected':''}>${esc(p.code+' · '+p.name)}</option>`).join('')};
const EMPR=['ADV','EMP_LOAN','SAL_PAY'];
const needEmp=id=>{const a=AC().accounts.find(q=>q.id==id);return !!a&&(EMPR.includes(a.sys)||(!a.sys&&(a.code==='1410'||a.code==='1415')&&a.type==='asset'&&!a.cash))};
/* الطرف المرتبط بالحساب: يظهر بجانبه عند اختيار حساب مرتبط بمديول (موردين / عملاء / عهد ورواتب / مخزون) */
const PRT={AP:['sup','المورد'],SUP_AR:['sup','المورد'],AR:['cust','العميل'],INV:['wh','المخزن'],ADV:['emp','الموظف'],EMP_LOAN:['emp','الموظف'],SAL_PAY:['emp','الموظف'],SAL_EXP:['emp','الموظف'],FA:['asset','الأصل المكوَّد']};
/* حسابات الرواتب والأجور (المصروف والمستحق): يظهر لها اختيار الموظف المكوَّد بالطرف. تُعرف بدور النظام أو بكود الحساب المعتاد أو باسمه (رواتب/أجور/مرتبات) فتعمل حتى لو لم يُربط الحساب بدور؛ ولا يُشمل «استقطاعات الرواتب» */
const salAcc=a=>{if(!a||a.cash)return false;if(a.sys)return a.sys==='SAL_EXP'||a.sys==='SAL_PAY';return ['5210','2310'].includes(a.code)||(['expense','liability'].includes(a.type)&&/(رواتب|مرتبات|أجور|اجور)/.test(a.name||'')&&!/استقطاع|خصم/.test(a.name||''))};
/* حسابات الجزاءات والاستقطاعات والمكافآت والحوافز: يظهر لها اختيار الموظف بالطرف (اختياريًا). تُعرف بدور استقطاعات الرواتب أو باسم الحساب.
   كلمات (جزاء/عقوبة/استقطاع/مكافأة/حافز/بونص/علاوة) واضحة وحدها؛ أما «خصم/خصومات» فكلمة ملتبسة: خصم مسموح به وخصم مكتسب وخصم نقدي وخصم تجاري خصومات تجارية لا علاقة لها بالموظفين،
   فلا تُعدّ استقطاعًا إلا إذا ذُكر معها ما يدل على الموظفين أو الرواتب (موظفين / راتب / غياب / تأخير ...) */
const HR_CTX=/(موظف|عاملين|راتب|رواتب|مرتب|أجور|اجور|غياب|تأخير|تاخير|إجازة|اجازة|إجازات|اجازات|سلف)|(^|\s)(ال)?عمال(\s|$)/;
const hrDedAcc=a=>{if(!a||a.cash)return false;if(a.sys)return ['PAYROLL_DED','EMP_BONUS','EMP_PEN'].includes(a.sys);if(!['expense','liability','revenue','income'].includes(a.type))return false;const n=a.name||'';return /(جزاء|عقوبة|عقوبات|استقطاع|مكافأ|مكافآ|حافز|حوافز|حوافـز|بونص|علاوة)/.test(n)||(/(خصم|خصومات)/.test(n)&&HR_CTX.test(n))};
const bnkOf=acc=>(AC().banks||[]).filter(b=>b.acc==acc);
const salFind=()=>{const L=(AC().accounts||[]).filter(a=>a.active&&!a.cash&&a.sys!=='SAL_EXP'&&a.code!=='5210'&&(a.sys==='SAL_PAY'||(/(رواتب|مرتبات|أجور|اجور|واجور)/.test(a.name||'')&&/مستحق/.test(a.name||'')&&!/استقطاع|خصم|تأمين|ضريب/.test(a.name||''))));return ((L.find(a=>a.sys==='SAL_PAY')||L.find(a=>a.type==='liability')||L[0])||{}).id||''};
const partyOf=id=>{const a=AC().accounts.find(q=>q.id==id);if(!a)return null;if(a.cash)return {k:'bnk',l:'الخزينة / البنك'};const k0=a.sys||((a.code==='1410'&&a.type==='asset'&&!a.cash)?'ADV':'')||((a.code==='1415'&&a.type==='asset'&&!a.cash)?'EMP_LOAN':'')||((salAcc(a)||hrDedAcc(a))?'SAL_EXP':''),k=['PAYROLL_DED','EMP_BONUS','EMP_PEN'].includes(k0)?'SAL_EXP':k0;return PRT[k]?{k:PRT[k][0],l:PRT[k][1],opt:k==='SAL_EXP'}:null};
const pList=k=>k==='asset'?(AC().assetsAll||[]).map(z=>[z.code,z.code+' · '+z.name]):k==='sup'?((JLS&&JLS.sup)||AC().sups||[]).map(z=>[z.id,z.name]):k==='cust'?(AC().custs||[]).map(z=>[z.id,z.code+' · '+z.name]):k==='wh'?(AC().whs||[]).map(z=>[z.id,z.name]):((JLS&&JLS.emp&&JLS.emp.length)?JLS.emp.map(z=>[z.id,z.name]):(D.emps||[]).filter(e=>e.st==='نشط').map(e=>[e.id,e.code+' · '+e.name]));
const pq=(acc,cur)=>{const p=partyOf(acc);if(!p)return '<select class="jq" disabled><option value="">—</option></select>';
  if(p.k==='bnk'){const L=bnkOf(acc);if(!L.length)return '<select class="jq" disabled><option value="">غير مربوط في الخزينة والبنوك</option></select>';return `<select class="jq" data-pk="bnk">${L.length>1?'<option value="">— اختر —</option>':''}${L.map(b=>`<option value="${esc(b.id)}"${(L.length===1||b.id==cur)?' selected':''}>${esc(b.code+' · '+b.name+' ('+b.kind+')')}</option>`).join('')}</select>`}return `<select class="jq" data-pk="${p.k}"><option value="">— اختر ${p.l}${(p.opt||PARTYREQ())?'':' (اختياري)'} —</option>${pList(p.k).map(z=>`<option value="${esc(z[0])}"${z[0]==cur?' selected':''}>${esc(z[1])}</option>`).join('')}</select>`};
const pName=l=>(((AC().accounts||[]).find(a=>a.id==l.acc)||{}).sys==='FA'&&l.ref)?(((AC().assetsAll||[]).find(z=>z.code===l.ref)||{}).name?l.ref+' · '+(AC().assetsAll.find(z=>z.code===l.ref)||{}).name:l.ref):l.sup?((AC().sups||[]).find(s=>s.id==l.sup)||{}).name||'؟':l.cust?((AC().custs||[]).find(c=>c.id==l.cust)||{}).name||'؟':l.wh?((AC().whs||[]).find(w=>w.id==l.wh)||{}).name||'؟':(bnkOf(l.acc)[0]?bnkOf(l.acc)[0].code+' · '+bnkOf(l.acc)[0].name:'');
const empN=id=>{const e=(D.emps||[]).find(q=>q.id==id);return e?e.code+' · '+e.name:''};
/* أبعاد تحليلية على سطر القيد (كأنظمة ERP): مركز تكلفة، موظف، مورد — بجانب الحساب والفرع */
const JDM=[['cc','مركز التكلفة'],['emp','الموظف'],['sup','المورد']];
/* «الطرف» اختياري افتراضيًا؛ يُلزَم فقط إذا فعّله مدير النظام في إعدادات قيود اليومية (الإدارة ← قيود اليومية) — ولا يُعدّ بُعدًا تحليليًا فلا يدخل JREQ */
const PARTYREQ=()=>String((D.settings||{}).jeReq||'').split(',').includes('party');
const JREQ=()=>String((D.settings||{}).jeReq||'').split(',').filter(k=>k&&k!=='party');
const JALL=[['proj','الفرع']].concat(JDM);
/* عمود «الفرع» في أسطر القيد لا يظهر إلا إذا جُعل «الفرع» إلزاميًا في إعدادات قيود اليومية (الإدارة ← قيود اليومية) */
const brOn=()=>JREQ().includes('proj');
let JLS=null,JLT=0,JS=['cc'];
const jlLoad=async()=>{if(JLS&&Date.now()-JLT<60000)return;JLT=Date.now();try{JLS=await api('jeDims')}catch(e){JLS=JLS||{}}};
/* تحديث لحظي (index.html: GHB): أبعاد القيود تُحدَّث وقت فتح نموذج، وإلا تُفرَّغ */
(window.GHB=window.GHB||[]).push({on:()=>!!document.getElementById('m')&&document.getElementById('m').open,get:()=>JLS,fetch:()=>api('jeDims'),set:j=>{JLS=j;JLT=Date.now()},clear:()=>{JLT=0}});
const jsLoad=()=>{try{const v=JSON.parse(localStorage.getItem('gh_jdims')||'null');if(Array.isArray(v))return v.filter(k=>JDM.some(d=>d[0]===k))}catch(e){}return ['cc']};
const jsMust=()=>{JREQ().forEach(k=>{if(k!=='proj'&&!JS.includes(k))JS.push(k)});JS=JDM.map(d=>d[0]).filter(z=>JS.includes(z))};
const jsSave=()=>{try{localStorage.setItem('gh_jdims',JSON.stringify(JS))}catch(e){}};
const dopt=(k,cur)=>'<option value="">— بدون —</option>'+((JLS&&JLS[k])||[]).map(x=>`<option value="${esc(x.id)}"${x.id==cur?' selected':''}>${esc(x.name)}</option>`).join('');
const dname=(k,id)=>{if(!id)return '';const x=((JLS&&JLS[k])||[]).find(q=>q.id==id);if(x)return x.name;if(k==='cc'){const c=(D.cc||[]).find(q=>q.id==id);if(c)return c.code+' · '+c.name}if(k==='emp')return empN(id)||'؟';return '؟'};
const jhead=()=>'<tr><th>الحساب</th><th>الطرف</th><th>مدين</th><th>دائن</th>'+(brOn()?'<th>الفرع</th>':'')+JS.map(k=>'<th>'+JDM.find(d=>d[0]===k)[1]+'</th>').join('')+'<th>بيان السطر</th><th></th></tr>';
const jrow=(x={})=>{
  const hid=(brOn()?'':` data-h-proj="${esc(x.proj||mainProjId(AC().projects||[]))}"`)+JDM.filter(d=>!JS.includes(d[0])).map(d=>` data-h-${d[0]}="${esc(x[d[0]]||'')}"`).join('');
  return `<tr${hid}><td><select class="ja" style="min-width:210px">${jsel(x.acc,true)}</select></td><td class="jqc">${pq(x.acc,(partyOf(x.acc)||{}).k?((partyOf(x.acc).k==='asset')?x.ref:x[partyOf(x.acc).k]):'')}</td><td><input class="jd" type="number" min="0" step="any" value="${x.dr||''}" style="width:100px" oninput="jcalc()"></td><td><input class="jc" type="number" min="0" step="any" value="${x.cr||''}" style="width:100px" oninput="jcalc()"></td>${brOn()?`<td><select class="jp" style="min-width:140px">${psel(x.proj)}</select></td>`:''}${JS.map(k=>`<td><select class="jx" data-k="${k}" style="min-width:140px">${dopt(k,x[k])}</select></td>`).join('')}<td><input class="jm" value="${esc(x.memo)}" placeholder="بيان السطر" style="min-width:130px"></td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();jcalc()">✕</button></td></tr>`};
const jpicker=()=>`<div class="full" id="jdm"><span class="mu">أبعاد تحليلية للأسطر:</span> ${JDM.map(([k,l])=>`<label class="chk"><input type="checkbox" data-jdm="${k}"${JS.includes(k)?' checked':''}${JREQ().includes(k)?' disabled':''}> ${l}</label>`).join('')}</div>`;
const jtbl=lines=>`<thead>${jhead()}</thead><tbody>${lines.map(jrow).join('')}</tbody>`;
window.jadd=()=>{$('#jl tbody').insertAdjacentHTML('beforeend',jrow());jcalc()};
window.jcalc=()=>{if(!$('#jl'))return;let d=0,c=0;$$('#jl tbody tr').forEach(r=>{d+=+r.querySelector('.jd').value||0;c+=+r.querySelector('.jc').value||0});d=r2(d);c=r2(c);
  const e=$('#jt');if(!e)return;const ok=d==c&&d>0;e.innerHTML=`<span class="jb">مدين: <b>${f(d)}</b></span><span class="jb">دائن: <b>${f(c)}</b></span><span class="jb ${ok?'ok':'bad'}">الفرق: <b>${f(r2(d-c))}</b> ${ok?'✓ متوازن':'✗ غير متوازن'}</span>`};
const jget=()=>$$('#jl tbody tr').map(r=>{const o={acc:r.querySelector('.ja').value,dr:+r.querySelector('.jd').value||0,cr:+r.querySelector('.jc').value||0,proj:(r.querySelector('.jp')||{value:r.getAttribute('data-h-proj')||''}).value,memo:r.querySelector('.jm').value.trim()};JDM.forEach(([k])=>{const e=r.querySelector('.jx[data-k="'+k+'"]');o[k]=e?e.value:(r.getAttribute('data-h-'+k)||'')});const q=r.querySelector('.jq[data-pk]');if(q&&q.value&&q.dataset.pk!=='bnk'){o[q.dataset.pk]=q.value;if(q.dataset.pk==='asset')o.ref=q.value}return o}).filter(l=>l.acc||l.dr||l.cr);
const jrebuild=()=>{const ls=jget();$('#jl').innerHTML=jtbl(ls.length?ls:[{},{}]);jcalc()};
dlg.addEventListener('change',e=>{const el=e.target;if(!el||!el.classList)return;if(el.classList.contains('ja')&&$('#jl')){const c=el.closest('tr').querySelector('.jqc');if(c)c.innerHTML=pq(el.value,'');return}if(el.dataset&&el.dataset.jdm&&$('#jl')){const k=el.dataset.jdm;if(el.checked){if(!JS.includes(k))JS.push(k)}else JS=JS.filter(z=>z!==k);JS=JDM.map(d=>d[0]).filter(z=>JS.includes(z));jsSave();jrebuild();return}if(el.name==='oth'){const w=$('#vemp');if(w)w.style.display=needEmp(el.value)?'':'none'}});
const prevH=mdlHook;mdlHook=()=>{prevH&&prevH();jcalc()};

let JR={f:{from:'',to:'',type:'',src:'',st:'',q:'',emp:''},res:null};
const JTK=Object.keys(JT);
/* نتائج الفلتر تخص الشاشة التي شُغِّل منها (kind)؛ تُهمل في الأخرى حتى لا تظهر قائمة شاشة داخل شاشة أخرى */
const jList=kind=>(JR.res&&JR.res.kind===kind)?JR.res.list:AC().je;
const VCHT=['REC','PAYV'],isVT=t=>VCHT.includes(String(t).replace(/^REV-/,''));
const jeScreen=kind=>{const me=D.user.username,vch=kind==='vch',RS=(JR.res&&JR.res.kind===kind)?JR.res:null,L=jList(kind).filter(j=>!vch||isVT(j.type)); /* «القيود اليومية» تعرض كل القيود (السندات وقيود كل المديولات)، و«المقبوضات والمدفوعات» السندات فقط */
  const fb=`<div class="box"><div class="db" id="jrf">${fld('من تاريخ','from',JR.f.from,'date')}${fld('إلى تاريخ','to',JR.f.to,'date')}<input type="hidden" name="kind" value="${kind}">${sel('النوع','type',[['','الكل']].concat((vch?VCHT:JTK).map(k=>[k,JT[k]])),vch?(VCHT.includes(JR.f.type)?JR.f.type:''):(JR.f.type||''))}${sel('المصدر','src',[['','الكل'],['manual','يدوي'],['auto','تلقائي (من المستندات)']],JR.f.src)}${sel('الحالة','st',[['','الكل'],['مسودة','مسودة'],['مرحّل','مرحّل'],['مرفوض','مرفوض'],['معكوس','معكوس']],JR.f.st)}${sel('الموظف','emp',[['','الكل']].concat((D.emps||[]).map(e=>[e.id,e.code+' · '+e.name])),JR.f.emp)}${fld('بحث (رقم/بيان/مستند)','q',JR.f.q)}</div><button class="b" data-a="jrun">عرض</button> <button class="b o" data-a="jrst">كل القيود الحديثة</button> <button class="b g" data-a="jxl">تصدير تفاصيل القيود (الحسابات والحركات) إلى Excel (للفترة)</button>${RS?`<span class="mu"> — ${RS.total} قيد${RS.truncated?' (معروض أول '+RS.list.length+' — ضيّق الفلتر)':''}</span>`:`<span class="mu"> — يعرض آخر 300 قيد${vch?'':' بكل أنواعها (تشمل سندات القبض والصرف وقيود كل المديولات)'}؛ استخدم الفلتر لأي فترة</span>`}</div>`;
  return (vch?head('المقبوضات والمدفوعات','','',(canJE()?`<button class="b g" data-a="nvc" data-i="REC">+ سند قبض</button><button class="b g" data-a="nvc" data-i="PAYV">+ سند صرف</button>`:'')+(isAM()?bkBar('je'):'')):head('القيود اليومية',canJE()?'nje':'','+ قيد يدوي',(isAM()?bkBar('je'):'')))+fb+`<div class="box" data-nodf>${tbl((isAM()?[bkHead('je')]:[]).concat(['الرقم','التاريخ','النوع','المصدر','البيان','المبلغ','الحالة','إجراءات']),L.map(j=>{const man=['MAN','REC','PAYV'].includes(j.type)&&!j.src,own=j.by==me;let b=btn('vje',j.id,'عرض','o')+btn('pje',j.id,'طباعة','g')+btn('pjex',j.id,'Excel','g');
  if(man&&['مسودة','مرفوض'].includes(j.st)&&canJE()&&(own||isAM()))b+=btn('nje',j.id,j.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o')+btn('djc',j.id,'حذف','r');
  if(man&&j.st=='مسودة'&&isAM()&&(!own||ar()=='admin'))b+=btn('pst',j.id,'ترحيل')+btn('rjj',j.id,'رفض','r');
  if(man&&j.st=='مرحّل'&&ar()=='admin')b+=btn('nje',j.id,'تعديل (مدير)','o');
  if(man&&j.st=='مرحّل'&&isAM())b+=btn('rvj',j.id,'عكس','r');
  const emps=[...new Set(j.lines.filter(l=>l.emp).map(l=>empN(l.emp)))],bkc=isAM()?[(man&&j.st=='مسودة'&&(!own||ar()=='admin'))?bkCell('je',j.id):'']:[];
  return bkc.concat([j.no,j.date,jtN(j.type),j.src?`<span class="st">تلقائي</span> <small class="mu">${esc(j.srcNo||'')}</small>`:'يدوي',esc(j.memo)+(emps.length?`<br><small class="mu">👤 ${esc(emps.join('، '))}</small>`:'')+(j.st=='مرفوض'&&j.reason?`<br><small class="mu">${esc(j.reason)}</small>`:''),f(jTot(j)),st(j.st),b])}))}</div>`};
V.c_je=()=>jeScreen('je');V.c_vch=()=>jeScreen('vch');
bkReg('je',{act:'postJE',label:'ترحيل المحدد',nm:id=>(jeById(id)||{}).no||id,pay:id=>{const j=jeById(id);return j&&j.st=='مسودة'?{id,ver:j.ver}:null}});
const jrQ=()=>{const o=rd('#jrf');JR.f=o;return o};
A.jrun=async()=>{const o=jrQ();try{JR.res=await api('listJE',o);JR.res.kind=o.kind;render()}catch(e){toast(e.message,1)}};
A.jrst=()=>{JR={f:{from:'',to:'',type:'',src:'',st:'',q:'',emp:''},res:null};render()};
A.jxl=async()=>{const o=jrQ();if(!o.from||!o.to){toast('حدّد «من تاريخ» و«إلى تاريخ» للتصدير',1);return}try{const j=await api('exportJE',o);window.xlTables(j,'القيود والحركات '+o.from+' إلى '+o.to)}catch(e){toast(e.message,1)}};
const jhdr=j=>kv('الرقم',j.no)+kv('النوع',jtN(j.type))+kv('الحالة',j.st)+kv('التاريخ',j.date)+kv('أعدّه',j.byName)+(j.actBy?kv('آخر إجراء بواسطة',j.actBy):'')+(j.srcNo&&j.src?kv('المستند المصدر',j.srcNo):'')+(j.reason?kv('السبب',j.reason):'');
const jtab=j=>{const ks=JDM.map(d=>d[0]).filter(k=>j.lines.some(l=>l[k])),ex=j.lines.some(l=>l.cust||l.wh||bnkOf(l.acc).length||(((AC().accounts||[]).find(a=>a.id==l.acc)||{}).sys==='FA'&&l.ref));const bp=brOn()||j.lines.some(l=>l.proj);return tbl(['الحساب','مدين','دائن'].concat(bp?['الفرع']:[],ks.map(k=>JDM.find(d=>d[0]===k)[1]),ex?['العميل / المخزن / الخزينة / الأصل']:[],['البيان']),j.lines.map(l=>[esc(accN(l.acc)),l.dr?f(l.dr):'',l.cr?f(l.cr):''].concat(bp?[esc(prjN(l.proj))]:[],ks.map(k=>esc(dname(k,l[k]))),ex?[esc(pName(l))]:[],[esc(l.memo)])).concat([['<b>الإجمالي</b>','<b>'+f(jTot(j))+'</b>','<b>'+f(jTot(j))+'</b>'].concat(bp?['']:[],ks.map(()=>''),ex?['']:[],[''])]))};
A.vje=async i=>{await jlLoad();const j=jeById(i);mdl('قيد '+j.no,jhdr(j)+`<div class="full"><label>البيان</label>${esc(j.memo)}</div><div class="full" style="overflow-x:auto">${jtab(j)}</div>`+attBox('JE',j.id),null)};
A.pje=async(i,x)=>{await jlLoad();const j=jeById(i),P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'';
  docOut(printHead(j.type=='REC'?'سند قبض':j.type=='PAYV'?'سند صرف':'قيد يومية')+`<div class="g"><div>${P('الرقم',j.no)+P('التاريخ',j.date)}</div><div>${P('النوع',jtN(j.type))+P('الحالة',j.st)}</div></div>${P('البيان',j.memo)}`+jtab(j)+`<div class="sg"><div>أعدّه<br>${esc(j.byName)}</div><div>المراجع / المحاسب</div><div>المعتمد${j.actBy&&j.st!='مسودة'?'<br>'+esc(j.actBy):''}</div></div>`+printFoot(),(j.type=='REC'?'سند قبض ':j.type=='PAYV'?'سند صرف ':'قيد ')+j.no,x)};
A.pjex=i=>A.pje(i,1);
A.nje=async i=>{await jlLoad();JS=[];const x=i?jeById(i):{lines:[{},{}],date:today(),memo:'',type:'MAN'};const posted=!!x.id&&x.st=='مرحّل';
  if(posted&&x.accrual){toast('لا يمكن تعديل قيد مرتبط باستحقاق مرحّل؛ استخدم العكس المحاسبي حتى تُعكس جميع التحميلات الشهرية معه.',1);return}
  JS=JDM.map(d=>d[0]).filter(z=>JS.includes(z));jsMust();
  const ac0=x.accrual?(typeof x.accrual==='string'?(()=>{try{return JSON.parse(x.accrual)}catch(e){return null}})():x.accrual):null;
  const acCodes=(AC().accrualCodes||[]).filter(c=>c.active||c.id===(ac0||{}).codeId);
  const acOptions=[['','— اختر الاستحقاق المكود —']].concat(acCodes.map(c=>[c.id,c.code+' · '+c.name+' — '+accN(c.expenseAcc)]));
  const acHidden=ac0&&ac0.codeId?JSON.stringify({codeId:ac0.codeId,startDate:ac0.startDate||'',endDate:ac0.endDate||''}):'';
  const acSummary=ac0&&ac0.codeId?((acCodes.find(c=>c.id===ac0.codeId)||{}).name||ac0.name||'استحقاق')+' — '+(ac0.startDate||'')+' إلى '+(ac0.endDate||''):'لم يتم تحديد استحقاق';
  const accrualBox=!posted?`<div style="display:flex;align-items:center;justify-content:flex-start;gap:10px;flex-wrap:wrap;direction:ltr;width:100%"><button type="button" class="b o" onclick="openJEAccrual()">الاستحقاقات</button><span id="jeAccrualSummary" class="mu" style="direction:rtl;text-align:right">${esc(acSummary)}</span><button type="button" class="b s r" onclick="clearJEAccrual()" ${acHidden?'':'hidden'} id="jeAccrualClear">إزالة</button><input type="hidden" name="accrual" value="${esc(acHidden)}"></div>
  <div id="jeAccrualLayer" style="display:none;position:fixed;inset:0;z-index:10020;background:rgba(0,0,0,.48);align-items:center;justify-content:center;padding:16px"><div style="background:var(--panel,#fff);color:var(--text,inherit);width:min(560px,96vw);max-height:90vh;overflow:auto;border-radius:14px;padding:18px;box-shadow:0 16px 48px #0005"><h3 style="margin:0 0 8px">إعداد الاستحقاق</h3><p class="mu">اختر كود الاستحقاق المرتبط بحساب المصروف، ثم حدّد أول وآخر تاريخ تحميل شهري. عدد الدفعات يُحسب تلقائيًا ويشمل تاريخي البداية والانتهاء.</p>${sel('الاستحقاق المكود','jeAccrualCode',acOptions,(ac0||{}).codeId||'','full')}
  <div class="db">${fld('تاريخ البدء','jeAccrualStart',(ac0||{}).startDate||'','date')}${fld('تاريخ الانتهاء','jeAccrualEnd',(ac0||{}).endDate||'','date')}</div>
  <div id="jeAccrualHint" class="full mu" style="margin:8px 0">${acCodes.length?'سيتم احتساب عدد الأشهر من تاريخي البداية والانتهاء.':'لا توجد أكواد استحقاق نشطة؛ أضف كودًا من الإعداد والإقفال أولًا.'}</div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="b" onclick="confirmJEAccrual()">موافقة</button><button type="button" class="b o" onclick="cancelJEAccrual()">إلغاء</button></div></div></div>`:'';
  const dateAccrualRow=`<div class="full" style="display:grid;grid-template-columns:minmax(220px,320px) minmax(240px,1fr);gap:14px;align-items:end;direction:rtl"><div>${fld('التاريخ','date',x.date,'date')}</div><div style="min-width:0;display:flex;align-items:center;justify-content:flex-start;direction:ltr;min-height:54px;gap:10px;flex-wrap:wrap">${posted?'':accrualBox}</div></div>`;
  mdl(posted?'تعديل قيد مُرحَّل (مدير النظام)':i?'تعديل قيد':'قيد يدوي جديد',dateAccrualRow+fld('البيان','memo',x.memo,'text','full')+(posted?fld('سبب التعديل (إلزامي — يُسجَّل في سجل العمليات)','reason','','text','full'):'')+`<div class="full" style="overflow-x:auto"><table id="jl">${jtbl(x.lines)}</table></div><div class="full ftrbar" data-ftr><button type="button" class="b o s" onclick="jadd()">+ سطر</button><span id="jt" class="ftrt"></span></div><div class="full mu">${posted?'يُعدَّل القيد المُرحَّل في مكانه ويُسجَّل ما قبل التعديل في سجل العمليات.':'يحفظ كمسودة، ويرحّله مدير حسابات آخر.'} الحسابات المرتبطة بمديول (الموردون / العملاء / العهد / السلف / الرواتب / المخزون) يظهر بجانبها الطرف لتختاره (اختياريًا، ويصير إلزاميًا إن فعّلته إعدادات قيود اليومية). تنبيه: القيد على المخزون يغيّر قيمة الدفتر فقط ولا يغيّر كميات المخزن (للكميات استخدم الجرد).</div>`,()=>{const o=rd(),l=jget();
    if(!o.memo.trim()){toast('اكتب بيان القيد',1);return false}
    if(PARTYREQ())for(const [n,ln] of l.entries()){const pp=partyOf(ln.acc);if(pp&&!pp.opt&&pp.k!=='bnk'&&!ln[pp.k]){toast('السطر '+(n+1)+': اختر '+pp.l+' (الطرف إلزامي حسب إعدادات قيود اليومية)',1);return false}}
    for(const [n,ln] of l.entries()){for(const k of JREQ()){if(!ln[k]){toast('السطر '+(n+1)+': '+JALL.find(d=>d[0]===k)[1]+' إلزامي',1);return false}}}
    let accrual=null;if(o.accrual){try{accrual=JSON.parse(o.accrual)}catch(e){toast('بيانات الاستحقاق غير صحيحة؛ افتح نافذته وأعد التأكيد',1);return false}}
    if(posted){if(!(o.reason||'').trim()){toast('اكتب سبب التعديل',1);return false}return run('editPostedJE',{id:i,ver:x.ver,date:o.date,memo:o.memo,reason:o.reason,lines:l},'تم تعديل القيد المُرحَّل')}return run('saveJE',{id:i||undefined,ver:x.ver,type:x.type||'MAN',date:o.date,memo:o.memo,lines:l,accrual:accrual},'تم حفظ القيد كمسودة')});
  if(!posted&&acHidden){const sel=$('#m [name=jeAccrualCode]');if(sel)sel.value=ac0.codeId}
};
window.openJEAccrual=()=>{const el=$('#jeAccrualLayer');if(!el)return;el.style.display='flex';const h=$('#jeAccrualHint');if(h)h.textContent=(AC().accrualCodes||[]).some(c=>c.active)?'يُحسب عدد الدفعات شهريًا، وتُحمّل كل دفعة في يوم الشهر الموافق لتاريخ البدء.':'لا توجد أكواد استحقاق نشطة؛ أضف كودًا من شاشة الإعداد والإقفال أولًا.'};
window.cancelJEAccrual=()=>{const el=$('#jeAccrualLayer');if(el)el.style.display='none'};
window.clearJEAccrual=()=>{const h=$('#m [name=accrual]'),s=$('#jeAccrualSummary'),b=$('#jeAccrualClear');if(h)h.value='';if(s)s.textContent='لم يتم تحديد استحقاق';if(b)b.hidden=true;window.cancelJEAccrual()};
window.confirmJEAccrual=()=>{const codeId=($('#m [name=jeAccrualCode]')||{}).value||'',start=($('#m [name=jeAccrualStart]')||{}).value||'',end=($('#m [name=jeAccrualEnd]')||{}).value||'';const code=(AC().accrualCodes||[]).find(c=>c.id===codeId&&c.active);if(!code){toast('اختر استحقاقًا مكودًا نشطًا',1);return}const valid=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const p=d.split('-').map(Number),x=new Date(Date.UTC(p[0],p[1]-1,p[2]));return x.getUTCFullYear()===p[0]&&x.getUTCMonth()===p[1]-1&&x.getUTCDate()===p[2]};if(!valid(start)||!valid(end)||start>end){toast('أدخل تاريخي بداية وانتهاء صحيحين',1);return}const journalDate=($('#m [name=date]')||{}).value||'';if(journalDate&&start<=journalDate){toast('يجب أن يكون تاريخ بدء التحميل بعد تاريخ القيد الأصلي',1);return}const a=start.split('-').map(Number),b=end.split('-').map(Number),diff=(b[0]-a[0])*12+b[1]-a[1];if(diff<0||diff>120){toast('مدة الاستحقاق يجب ألا تتجاوز 121 شهرًا',1);return}const y=a[0]+Math.floor((a[1]-1+diff)/12),m=(a[1]-1+diff)%12+1,last=new Date(Date.UTC(y,m,0)).getUTCDate(),expected=y+'-'+('0'+m).slice(-2)+'-'+('0'+Math.min(a[2],last)).slice(-2);if(expected!==end){toast('تاريخ الانتهاء يجب أن يوافق يوم التحميل الشهري نفسه وفق تاريخ البدء',1);return}const count=diff+1,amount=jget().filter(l=>l.acc===code.expenseAcc&&(+l.dr||0)>0).reduce((s,l)=>r2(s+(+l.dr||0)),0);const h=$('#m [name=accrual]');if(h)h.value=JSON.stringify({codeId,startDate:start,endDate:end});const sm=$('#jeAccrualSummary');if(sm)sm.textContent=code.name+' — '+start+' إلى '+end+' — '+count+' دفعات'+(amount>0?' — '+f(amount/count)+' ج.م تقريبًا لكل شهر':'');const cl=$('#jeAccrualClear');if(cl)cl.hidden=false;window.cancelJEAccrual()};
/* ---------- سندات القبض والصرف: متعددة الأسطر، لكل سطر طرف (حساب / عميل / مورد / موظف / أخرى) وبيان ومبلغ ---------- */
const VTY=[['acc','حساب من الدليل'],['cust','عميل'],['sup','مورد'],['emp','موظف'],['oth','أخرى']];
const vOpt=(arr,v,ph)=>`<option value="">${ph}</option>`+arr.map(a=>`<option value="${esc(a[0])}"${a[0]==v?' selected':''}>${esc(a[1])}</option>`).join('');
const vAccL=()=>AC().accounts.filter(a=>a.active&&!a.cash&&!['INV','AP','AR','FA'].includes(a.sys)&&!EMPR.includes(a.sys)&&!((a.code==='1410'||a.code==='1415')&&!a.sys)).map(a=>[a.id,a.code+' · '+a.name]);
const vOff=t=>`<select class="vx" disabled><option>${t}</option></select>`;
const vCells=(t,x)=>{const P=AC().party||{};
  if(t==='cust')return [`<select class="vg">${vOpt((AC().custs||[]).map(c=>[c.id,c.code+' · '+c.name]),x.g,'— اختر العميل —')}</select>`,vOff('حساب العملاء')];
  if(t==='sup')return [`<select class="vg">${vOpt((AC().sups||[]).map(c=>[c.id,c.name]),x.g,'— اختر المورد —')}</select>`,vOff('حساب الموردين')];
  if(t==='emp')return [`<select class="vg">${vOpt((D.emps||[]).filter(e=>e.st==='نشط').map(e=>[e.id,e.code+' · '+e.name]),x.g,'— اختر الموظف —')}</select>`,`<select class="vx"><option value="adv">عهدة</option><option value="loan">سلفة</option><option value="sal">مستحقات / رواتب</option></select>`];
  if(t==='oth')return [`<input class="vg" type="text" placeholder="اسم المستفيد / الجهة" value="${esc(x.g||'')}">`,`<select class="vx">${vOpt(vAccL(),x.xa,'— اختر الحساب —')}</select>`];
  return [`<select class="vg">${vOpt(vAccL(),x.g,'— اختر الحساب —')}</select>`,vOff('—')]};
const vRow=(x={})=>{const t=x.t||'acc',c=vCells(t,x);
  return `<tr><td><select class="vt">${VTY.map(z=>`<option value="${z[0]}"${z[0]===t?' selected':''}>${z[1]}</option>`).join('')}</select></td><td class="vc1">${c[0]}</td><td class="vc2">${c[1]}</td><td><input class="vm" type="text" placeholder="البيان"></td><td><input class="va" type="number" min="0" step="any" placeholder="0.00"></td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();vcalc()">×</button></td></tr>`};
window.vRowH=()=>vRow();
window.vcalc=()=>{const e=$('#vtt');if(!e)return;let t=0;$$('#vl tbody tr').forEach(r=>{t+=+r.querySelector('.va').value||0});t=r2(t);e.innerHTML='<span class="jb">إجمالي السند: <b>'+f(t)+'</b></span><span class="jb '+(t>0?'ok':'bad')+'">مدين: <b>'+f(t)+'</b> | دائن: <b>'+f(t)+'</b> '+(t>0?'✓ متوازن':'—')+'</span>'};
dlg.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('vt')){const r=t.closest('tr'),c=vCells(t.value,{});r.querySelector('.vc1').innerHTML=c[0];r.querySelector('.vc2').innerHTML=c[1]}});
dlg.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#vl'))vcalc()});
A.nvc=async t=>{await jlLoad();const rq=JREQ().filter(k=>!['proj','emp'].includes(k)),empReq=JREQ().includes('emp'),rec=t=='REC',cash=AC().accounts.filter(a=>a.cash&&a.active);
  mdl(rec?'سند قبض':'سند صرف',fld('التاريخ','date',today(),'date')+sel(rec?'استلام في (خزينة/بنك)':'الصرف من (خزينة/بنك)','cash',cash.map(a=>[a.id,a.code+' · '+a.name+' (رصيد '+f(AC().bal[a.id]||0)+')']))
   +sel('الفرع','proj',[['','غير موزع']].concat(AC().projects.filter(p=>p.active).map(p=>[p.id,p.name])),mainProjId(AC().projects||[]))
   +(empReq?sel('الموظف (إلزامي للأسطر بلا موظف)','emp',[['','— اختر الموظف —']].concat((D.emps||[]).filter(e=>e.st==='نشط').map(e=>[e.id,e.code+' · '+e.name])),''):'')
   +rq.map(k=>sel(JDM.find(d=>d[0]===k)[1]+' *','v_'+k,[['','— اختر —']].concat(((JLS&&JLS[k])||[]).map(x=>[x.id,x.name])))).join('')
   +fld('البيان العام للسند','memo','','text','full')
   +`<div class="full" style="overflow-x:auto"><table id="vl"><thead><tr><th>النوع</th><th>${rec?'المُسدِّد / الحساب':'المستفيد / الحساب'}</th><th>الحساب المقابل</th><th>البيان</th><th>المبلغ</th><th></th></tr></thead><tbody>${vRow()}${vRow()}</tbody></table></div><div class="full ftrbar" data-ftr><button type="button" class="b o s" onclick="$('#vl tbody').insertAdjacentHTML('beforeend',window.vRowH());vcalc()">+ سطر</button><span id="vtt" class="ftrt"></span></div>`
   +`<div class="full mu">كل سطر له طرف: حساب من الدليل، أو عميل / مورد (دفعة على حسابه)، أو موظف (عهدة / سلفة / مستحقات رواتب)، أو جهة أخرى بحساب تختاره. يُحفظ كمسودة ويرحّله مدير حسابات آخر.</div>`,
  ()=>{const o=rd(),P=AC().party||{};
    if(!o.memo.trim()){toast('اكتب البيان العام للسند',1);return false}
    if(!o.cash){toast('اختر الخزينة / البنك',1);return false}
    if(JREQ().includes('proj')&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}
    for(const k of rq){if(!o['v_'+k]){toast(JDM.find(d=>d[0]===k)[1]+' إلزامي',1);return false}}
    const L=[];let tot=0,n=0;
    for(const r of $$('#vl tbody tr')){
      const ty=r.querySelector('.vt').value,gi=r.querySelector('.vg'),g=gi.value.trim(),m=r.querySelector('.vm').value.trim(),a=r2(+r.querySelector('.va').value||0);
      if(!a&&!g&&!m)continue;n++;
      const bad=w=>{toast('السطر '+n+': '+w,1);return false};
      if(!(a>0))return bad('أدخل المبلغ');
      const nm=gi.tagName==='SELECT'?((gi.selectedOptions[0]||{}).textContent||'').trim():g;
      let acc='',x={},who='';
      if(ty==='acc'){if(!g)return bad('اختر الحساب');acc=g}
      else if(ty==='cust'){if(!g)return bad('اختر العميل');if(!P.ar)return bad('لا يوجد حساب عملاء بعد (يُنشأ تلقائيًا مع أول فاتورة مبيعات)');acc=P.ar;x.cust=g;who='العميل: '+nm}
      else if(ty==='sup'){if(!g)return bad('اختر المورد');if(!P.ap)return bad('لا يوجد حساب موردين');acc=P.ap;x.sup=g;who='المورد: '+nm}
      else if(ty==='emp'){if(!g)return bad('اختر الموظف');const k=r.querySelector('.vx').value;acc=k==='sal'?(P.sal||salFind()):k==='loan'?P.loan:P.adv;if(!acc)return bad(k==='sal'?'لا يوجد حساب رواتب مستحقة بعد':k==='loan'?'لا يوجد حساب سلف العاملين بعد (يُنشأ عند تشغيل setup() أو عند أول سلفة)':'لا يوجد حساب عهد العاملين بعد');x.emp=g;who='الموظف: '+nm}
      else{if(!g)return bad('اكتب اسم المستفيد / الجهة');acc=r.querySelector('.vx').value;if(!acc)return bad('اختر الحساب');who='المستفيد: '+g}
      const y=Object.assign({acc,proj:o.proj,memo:[who,m].filter(Boolean).join(' — ')||o.memo},x,rec?{dr:0,cr:a}:{dr:a,cr:0});
      rq.forEach(k=>{if(!y[k])y[k]=o['v_'+k]});if(empReq&&!y.emp){if(!o.emp)return bad('اختر الموظف (إلزامي)');y.emp=o.emp}
      if(PARTYREQ()&&!y.emp&&needEmp(acc))return bad('اختر الموظف لهذا الحساب');
      L.push(y);tot=r2(tot+a)}
    if(!L.length){toast('أدخل سطرًا واحدًا على الأقل',1);return false}
    const cl={acc:o.cash,proj:o.proj,memo:o.memo};rq.forEach(k=>cl[k]=o['v_'+k]);if(empReq)cl.emp=o.emp;
    L.push(rec?Object.assign(cl,{dr:tot,cr:0}):Object.assign(cl,{dr:0,cr:tot}));
    return run('saveJE',{type:t,date:o.date,memo:o.memo,lines:rec?[L[L.length-1]].concat(L.slice(0,-1)):L},'تم حفظ السند كمسودة')});
  vcalc()};
A.djc=i=>{if(confirm('حذف المسودة؟'))run('delJE',{id:i},'تم الحذف')};
A.pst=i=>{if(confirm('ترحيل القيد إلى دفتر الأستاذ؟'))run('postJE',{id:i,ver:jeById(i).ver},'تم ترحيل القيد')};
A.rjj=i=>mdl('رفض القيد '+jeById(i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('rejectJE',{id:i,ver:jeById(i).ver,reason:r},'تم رفض القيد')},'تأكيد الرفض');
const isAccrualJE=i=>{const j=jeById(i);return !!(j&&j.accrual&&j.accrual.id)||(AC().accruals||[]).some(a=>a.jeId===i)};
const accrualRevFld=i=>{const j=jeById(i);if(!isAccrualJE(i))return revFld(i);return `<div class="full mu">سيُعكس القيد الأصلي بتاريخ القيد نفسه (${esc(j.date)}), وستُعكس كل دفعة تحميل شهري بتاريخ قيدها الأصلي. بهذه الطريقة لا تنتقل آثار العكس إلى أحدث شهر ولا تتشوّه الأرصدة التاريخية. إذا كانت إحدى هذه الفترات مقفلة، يجب إعادة فتحها أولًا.</div>`};
A.rvj=i=>mdl('عكس القيد '+jeById(i).no,accrualRevFld(i)+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب العكس',1);return false}return run('reverseJE',{id:i,ver:jeById(i).ver,reason:r,revDate:(isAccrualJE(i)?jeById(i).date:rd().revDate)||undefined},'تم عكس القيد')},'تأكيد العكس');

/* ---------- الموردون والسداد ---------- */
const payBtn=a=>AC().payAccts.length&&a.o>0.004?btn('pay',a.po,'سداد','g'):'';
V.c_ap=()=>{const A_=AC().ap,sup={},sid={};A_.forEach(a=>{const o=sup[a.supName]||(sup[a.supName]={b:0,p:0,o:0});o.b+=a.b;o.p+=a.p;o.o+=a.o;sid[a.supName]=a.sup});
  const SL_=AC().supLedger||[],sT=SL_.reduce((a,o)=>({b:a.b+o.billed,p:a.p+o.paid,o:a.o+o.other,r:a.r+o.bal}),{b:0,p:0,o:0,r:0}),sBal=v=>'<b>'+f(Math.abs(v))+'</b> <small class="mu">'+(v>0.004?'دائن (له)':v<-0.004?'مدين (علينا)':'')+'</small>';
  return head('ذمم وأرصدة الموردين')+`<div class="box"><h3>أرصدة الموردين <small class="mu">— من الدفتر بكل مصادره: التوريد وفواتير المشتريات والسداد والقيود والسندات والتسويات</small></h3>${tbl(['المورد','فواتير ومشتريات','سداد','قيود وسندات وتسويات (صافي)','الرصيد',''],SL_.map(o=>[esc(o.name),f(o.billed),f(o.paid),f(o.other),sBal(o.bal),btn('sst',o.sup,'كشف حساب','g')]).concat(SL_.length?[['<b>الإجمالي</b>','<b>'+f(sT.b)+'</b>','<b>'+f(sT.p)+'</b>','<b>'+f(sT.o)+'</b>',sBal(sT.r),'']]:[]))}<p class="mu">الرصيد = فواتير ومشتريات − سداد ± القيود والسندات. «دائن» = مستحق للمورد، «مدين» = مستحق علينا من المورد (دفعة مقدمة).</p></div>
<div class="box"><h3>أوامر التوريد المستلمة</h3>${tbl(['أمر التوريد','المورد','الفرع','أول استلام','المفوتر','المسدد','المتبقي','الحالة',''],A_.map(a=>[a.no,esc(a.supName),esc(pjl(a.proj)),a.first||'—',f(a.b),f(a.p),f(a.o),st(a.st),payBtn(a)]))}</div>
<div class="box"><h3>دفعات السداد</h3>${tbl(['الرقم','التاريخ','أمر التوريد','المورد','المبلغ','المرجع','الحالة',''],AC().pays.map(p=>[p.no,p.date,esc(p.poNo),esc(p.supName),f(p.amount),esc(p.ref),st(p.st)+(p.st=='معكوس'&&p.reason?`<br><small class="mu">${esc(p.reason)}</small>`:''),p.st=='مرحّل'&&isAM()?btn('rpay',p.id,'عكس','r'):'']))}</div>`};
A.pay=poId=>{const a=(AC().ap||[]).find(x=>x.po==poId);if(!a){toast('لا يوجد مستحق على هذا الأمر',1);return}
  mdl('سداد '+a.no+' — '+a.supName,kv('المفوتر',f(a.b))+kv('المسدد',f(a.p))+kv('المتبقي',f(a.o))+sel('الدفع من','acc',AC().payAccts.map(x=>[x.id,x.code+' · '+x.name+' (رصيد '+f(x.bal)+')']))+fld('التاريخ','date',today(),'date')+fld('المبلغ','amount',a.o,'number')+fld('المرجع (رقم الشيك / التحويل)','ref')+fld('ملاحظات','note','','ta','full'),()=>{const o=rd();
    if(!(+o.amount>0)){toast('أدخل مبلغًا أكبر من صفر',1);return false}return run('payPO',{poId,acc:o.acc,date:o.date,amount:+o.amount,ref:o.ref,note:o.note},'تم تسجيل السداد')},'تسجيل السداد')};
A.rpay=i=>{const p=AC().pays.find(x=>x.id==i);mdl('عكس الدفعة '+p.no,`<div class="full mu">يُنشأ قيد عكسي وتعود المبالغ لمستحقات المورد.</div>`+revFld(i)+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب العكس',1);return false}return run('reversePay',{id:i,reason:r,revDate:rd().revDate||undefined},'تم عكس الدفعة')},'تأكيد العكس')};

/* ---------- عناصر التقارير ---------- */
const accOpts=s=>'<option value="">— اختر الحساب —</option>'+sortCodesInactiveLast(AC().accounts).map(a=>`<option value="${esc(a.id)}"${a.id==s?' selected':''}>${esc(a.code)} · ${esc(a.name)}${codeIsInactive(a)?' (موقوف — استعلام تاريخي)':''}</option>`).join('');
const pOpts=s=>'<option value="">كل الفروع</option><option value="-"'+(s=='-'?' selected':'')+'>غير موزع</option>'+sortCodesInactiveLast(AC().projects).map(p=>`<option value="${esc(p.id)}"${p.id==s?' selected':''}>${esc(p.name)}${codeIsInactive(p)?' (موقوف — استعلام تاريخي)':''}</option>`).join('');
const dr=(v,cr)=>v>0.004?f(v):'';
const rp=h=>{const e=$('#rp');if(e)e.innerHTML=h};
const bar=(items)=>`<div class="tb" style="flex-wrap:wrap;gap:8px">${items}</div>`;
const V$=id=>($('#'+id)||{}).value||'';
const rapi=async(a,d)=>{try{return await api(a,d)}catch(e){toast(e.message,1);return null}};

/* ---------- دفتر الأستاذ ---------- */
V.c_gl=()=>{const s=ST.gl;setTimeout(()=>s.acc&&A.glRun(),0);return head('دفتر الأستاذ','','',``)+bar(`<select id="gla" style="min-width:240px">${accOpts(s.acc)}</select><label>من</label><input id="glf" type="date" value="${s.from}"><label>إلى</label><input id="glt" type="date" value="${s.to}"><select id="glp" class="sel-sm">${pOpts(s.proj)}</select>${HR.box()}<button class="b" data-a="glRun">عرض</button><button class="b o" data-a="glPr">طباعة</button><button class="b o" data-a="glX">Excel</button>`)+`<div class="box" id="rp"><span class="mu">اختر الحساب ثم اضغط عرض.</span></div>`};
let GLR=null;
A.glRun=async()=>{const s=ST.gl;s.acc=V$('gla')||s.acc;s.from=V$('glf');s.to=V$('glt');s.proj=V$('glp');if(!s.acc){toast('اختر الحساب',1);return}
  const j=await rapi('gl',HR.p({acc:s.acc,from:s.from,to:s.to,proj:s.proj}));if(!j)return;GLR=j;
  rp(`<h3>${esc(j.acc.code+' · '+j.acc.name)}</h3><div style="overflow-x:auto">${tbl(['التاريخ','القيد','النوع','البيان','الفرع','مدين','دائن','الرصيد'],[['','','','<b>الرصيد الختامي</b>','','','','<b>'+f(j.close)+'</b>']].concat(j.rows.slice().reverse().map(r=>[r.date,`<a href="#" data-a="vje2" data-i="${esc(r.jeId)}">${esc(r.jeNo)}</a>`,jtN(r.jt),esc(r.memo),esc(prjN(r.proj)),dr(r.dr),dr(r.cr),f(r.bal)])).concat([['','','','<b>رصيد أول المدة</b>','','','',f(j.open)]]))}</div><p class="mu">الأحدث أولًا؛ الرصيد بعد كل حركة محسوب بالترتيب الزمني (موجب = مدين، سالب = دائن).</p>`)};
A.vje2=i=>{const j=jeById(i);if(j)A.vje(i);else toast('القيد خارج آخر 300 قيد محمّلة؛ ابحث عنه برقمه من النسخة الاحتياطية أو ضيّق الفترة',1)};
A.glPr=async x=>{if(!GLR){toast('اعرض التقرير أولًا',1);return}const s=ST.gl;const j=await rapi('gl',HR.p({acc:s.acc,from:s.from,to:s.to,proj:s.proj}));if(!j)return;docOut(printHead('دفتر الأستاذ — '+j.acc.name)+`<p>الفترة: ${esc(ST.gl.from)} إلى ${esc(ST.gl.to)}</p>`+tbl(['التاريخ','القيد','البيان','مدين','دائن','الرصيد'],[['','','الرصيد الختامي','','',f(j.close)]].concat(j.rows.slice().reverse().map(r=>[r.date,esc(r.jeNo),esc(r.memo),dr(r.dr),dr(r.cr),f(r.bal)])).concat([['','','رصيد أول المدة','','',f(j.open)]]))+printFoot(),'دفتر الأستاذ '+j.acc.name,x?1:0)};
A.glX=()=>A.glPr(1);

/* ---------- ميزان المراجعة ---------- */
const TBT=[['asset','الأصول'],['liability','الالتزامات'],['equity','حقوق الملكية'],['revenue','الإيرادات'],['expense','المصروفات']];
V.c_tb=()=>{const s=ST.tb;setTimeout(()=>A.tbRun(),0);return head('ميزان المراجعة')+bar(`<label>من</label><input id="tbf" type="date" value="${s.from}" style="width:auto"><label>إلى</label><input id="tbt" type="date" value="${s.to}" style="width:auto"><label style="font-weight:400"><input id="tbz" type="checkbox" style="width:auto"${s.zero?' checked':''}> إظهار الحسابات الصفرية</label><details style="display:inline-block"><summary class="mu" style="cursor:pointer">تصفية إضافية (اختياري)</summary><label>الفرع</label><select id="tbp" class="sel-sm" style="width:auto">${pOpts(s.proj)}</select></details><button class="b" data-a="tbRun">عرض</button><button class="b o" data-a="tbPr">طباعة</button>`)+`<div class="box" id="rp"></div>`};
let TBR=null;
const split=v=>[v>0.004?f(v):'',v<-0.004?f(-v):''];
const tbRows=j=>{const out=[];TBT.forEach(([t,n])=>{const L=j.rows.filter(r=>r.type===t);if(!L.length)return;
  out.push({h:n});let o=0,d=0,c=0,cl=0;L.forEach(r=>{out.push({r});o=r2(o+r.open);d=r2(d+r.dr);c=r2(c+r.cr);cl=r2(cl+r.close)});out.push({sub:'إجمالي '+n,o,d,c,cl})});
  const rest=j.rows.filter(r=>!TBT.some(x=>x[0]===r.type));rest.forEach(r=>out.push({r}));return out};
A.tbRun=async()=>{const s=ST.tb;if($('#tbf')){s.from=V$('tbf');s.to=V$('tbt');s.proj=V$('tbp');s.zero=!!($('#tbz')||{}).checked}
  const j=await rapi('tb',{from:s.from,to:s.to,proj:s.proj,zero:s.zero});if(!j)return;TBR=j;
  const T=j.totals,bal=Math.abs(T.dr-T.cr)<0.005&&Math.abs(T.open)<0.005&&Math.abs(T.close)<0.005;
  const body=tbRows(j).map(x=>x.h?`<tr><td colspan="8" style="background:var(--s);font-weight:700">${esc(x.h)}</td></tr>`:x.sub?`<tr style="font-weight:700"><td></td><td>${esc(x.sub)}</td>${split(x.o).map(v=>'<td>'+v+'</td>').join('')}<td>${f(x.d)}</td><td>${f(x.c)}</td>${split(x.cl).map(v=>'<td>'+v+'</td>').join('')}</tr>`:`<tr><td>${esc(x.r.code)}</td><td>${esc(x.r.name)}</td>${split(x.r.open).map(v=>'<td>'+v+'</td>').join('')}<td>${dr(x.r.dr)}</td><td>${dr(x.r.cr)}</td>${split(x.r.close).map(v=>'<td>'+v+'</td>').join('')}</tr>`).join('');
  rp(`<div style="overflow-x:auto"><table><thead><tr>${['الكود','الحساب','الافتتاحي مدين','الافتتاحي دائن','حركة مدينة','حركة دائنة','الختامي مدين','الختامي دائن'].map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${body||'<tr><td colspan="8" style="text-align:center;color:var(--m)">لا توجد حركة في الفترة</td></tr>'}<tr style="font-weight:700;border-top:2px solid var(--p)"><td></td><td>الإجمالي العام</td>${split(T.open).map(v=>'<td>'+v+'</td>').join('')}<td>${f(T.dr)}</td><td>${f(T.cr)}</td>${split(T.close).map(v=>'<td>'+v+'</td>').join('')}</tr></tbody></table></div>`+(s.proj?`<p class="mu">⚠ الميزان مُصفّى بفرع (${esc(s.proj==='-'?'غير موزع':((AC().projects.find(p=>p.id==s.proj)||{}).name||s.proj))}) — قد لا يتوازن لأن القيد الواحد يُوزَّع على أكثر من فرع. أزل التصفية للميزان العام.</p>`:`<p class="${bal?'good':''}">${bal?'✔ الميزان متوازن (إجمالي المدين = إجمالي الدائن).':'⚠ الميزان غير متوازن!'}</p>`))};
A.tbPr=()=>{if(!TBR){toast('اعرض التقرير أولًا',1);return}const j=TBR;const rows=tbRows(j).map(x=>x.h?[`<b>${esc(x.h)}</b>`,'','','','','','']:x.sub?['',`<b>${esc(x.sub)}</b>`,'<b>'+f(x.o)+'</b>','<b>'+f(x.d)+'</b>','<b>'+f(x.c)+'</b>','<b>'+f(x.cl)+'</b>']:[esc(x.r.code),esc(x.r.name),f(x.r.open),dr(x.r.dr),dr(x.r.cr),f(x.r.close)]).map(r=>r.slice(0,6));
  printHtml(printHead('ميزان المراجعة')+`<p>الفترة: ${esc(ST.tb.from)} إلى ${esc(ST.tb.to)}${ST.tb.proj?' — مُصفّى بفرع':''}</p>`+tbl(['الكود','الحساب','افتتاحي','مدين','دائن','ختامي'],rows.concat([['','<b>الإجمالي العام</b>','<b>'+f(j.totals.open)+'</b>','<b>'+f(j.totals.dr)+'</b>','<b>'+f(j.totals.cr)+'</b>','<b>'+f(j.totals.close)+'</b>']]))+printFoot())};

/* ---------- القوائم المالية ---------- */
const ACC_VIEW_OPTS=[['main','الحسابات الرئيسية'],['sub','الحسابات الفرعية'],['all','الكل']];
const accViewSelect=(id,value)=>`<label>عرض الحسابات</label><select id="${id}" data-ss="1">${ACC_VIEW_OPTS.map(([v,n])=>`<option value="${v}"${value===v?' selected':''}>${n}</option>`).join('')}</select>`;
const accViewName=v=>(ACC_VIEW_OPTS.find(x=>x[0]===v)||ACC_VIEW_OPTS[2])[1];
const repScreen=(t,title)=>{ST.rt=t;setTimeout(()=>A.repRun(),0);
  return head(title)+
  bar((t=='ie'?`<label>من</label><input id="rf" type="date" value="${ST.ie.from}"><label>إلى</label><input id="rt" type="date" value="${ST.ie.to}">`+accViewSelect('iview',ST.ie.accountView)+`<label>تقسيم الأعمدة</label><select id="idm" data-ss="1" onchange="A.ieFd()"><option value="">بدون تقسيم (القائمة ككل)</option>${Object.entries(IEDN).map(([k,n])=>`<option value="${k}"${ST.ie.dim==k?' selected':''}>حسب ${n}</option>`).join('')}</select><label>تصفية</label><select id="ifd" data-ss="1" onchange="A.ieF()"><option value="">بدون تصفية</option>${Object.entries(IEDN).filter(([k])=>k!==ST.ie.dim).map(([k,n])=>`<option value="${k}"${ST.ie.fdim==k?' selected':''}>${n}</option>`).join('')}</select><select id="ifv" data-ss="1" style="${ST.ie.fdim?'':'display:none'}"><option value="">— الكل —</option></select><button class="b o s" data-a="ieClr" type="button">مسح المعايير</button>`:t=='bs'?`<label>حتى تاريخ</label><input id="rt" type="date" value="${ST.bs.to}">`+accViewSelect('bview',ST.bs.accountView):`<label>حتى تاريخ</label><input id="rt" type="date" value="${ST[t].to}">`)+`<button class="b" data-a="repRun">عرض</button><button class="b o" data-a="repPr">طباعة</button>`)+`<div class="box" id="rp"></div>`};
V.c_rep=()=>repScreen('ie','قائمة الدخل');V.c_bs=()=>repScreen('bs','المركز المالي');V.c_age=()=>repScreen('age','تقادم أرصدة الموردين');
const IEDN={proj:'الفرع',cc:'مركز التكلفة',emp:'الموظف',sup:'المورد',cust:'العميل',wh:'المخزن'};
let IEL={};
A.ieFd=()=>{const fd=$('#ifd');if(!fd)return;const dm=V$('idm'),cur=fd.value;fd.innerHTML='<option value="">بدون تصفية</option>'+Object.entries(IEDN).filter(([k])=>k!==dm).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');fd.value=(cur&&cur!==dm)?cur:'';A.ieF()};
A.ieF=()=>{const k=V$('ifd'),e=$('#ifv');if(!e)return;const keep=e.value;e.style.display=k?'':'none';e.innerHTML=k?'<option value="">— الكل —</option><option value="-">غير محدد</option>'+((IEL[k]||[]).map(z=>`<option value="${esc(z.id)}">${esc(z.name)}</option>`).join('')):'<option value="">— الكل —</option>';e.value=(k&&k===ST.ie.fdim?(keep||ST.ie.fval):keep)||''};
A.ieClr=()=>{ST.ie.dim='';ST.ie.fdim='';ST.ie.fval='';render()};
A.repT=i=>{ST.rt=i;render()};
let REPH='';
A.repRun=async()=>{const t=ST.rt;if(t=='ie'){if($('#rf')){ST.ie.from=V$('rf');ST.ie.to=V$('rt');ST.ie.accountView=V$('iview')||'all';ST.ie.dim=V$('idm');ST.ie.fdim=V$('ifd');ST.ie.fval=ST.ie.fdim?V$('ifv'):''}}else if($('#rt')){ST[t].to=V$('rt');if(t==='bs')ST.bs.accountView=V$('bview')||'all'}
  if(t=='ie'){const j=await rapi('ie',{from:ST.ie.from,to:ST.ie.to,dim:ST.ie.dim,fdim:ST.ie.fdim,fval:ST.ie.fval,accountView:ST.ie.accountView});if(!j)return;IEL=j.lists||{};A.ieF();if($('#ifv')&&ST.ie.fdim)$('#ifv').value=ST.ie.fval||''
    const nd=!ST.ie.dim,cols=nd?[{id:'',n:'الإجمالي',fu:''}]:(j.cols||j.projects).map(p=>({id:p.id,n:p.name,fu:''})).concat([{id:'',n:ST.ie.dim=='proj'?'غير موزع':'غير محدد',fu:''}]);
    const sec=ty=>j.rows.filter(r=>r.type==ty),sm=key=>cols.map(c=>r2(((j.summary||{})[key]||{})[c.id]||0));
    const rv=sec('revenue'),cg=j.rows.filter(r=>r.type=='expense'&&r.cls=='cogs'),ex=j.rows.filter(r=>r.type=='expense'&&r.cls!='cogs'),rs=sm('revenue'),cs=sm('cogs'),es=sm('expense'),gp=rs.map((v,i)=>r2(v-cs[i])),tot=gp.map((v,i)=>r2(v-es[i])),hd=l=>['<b>'+l+'</b>'].concat(cols.map(()=>''),nd?[]:['']);
    const row=(r)=>[`<span style="display:inline-block;padding-right:${Math.min(8,+r.depth||0)*14}px">${r.depth?'↳ ':''}${esc(r.code+' · '+r.name)}</span>${r.isSubtotal?' <small class="mu">إجمالي الحساب والفروع</small>':''}`].concat(cols.map(c=>f(r.byDim[c.id]||0)),nd?[]:['<b>'+f(r.total)+'</b>']);
    const sumRow=(l,a)=>['<b>'+l+'</b>'].concat(a.map(v=>'<b>'+f(v)+'</b>'),nd?[]:['<b>'+f(r2(a.reduce((x,y)=>x+y,0)))+'</b>']);
    const h=['البند'].concat(cols.map(c=>esc(c.n)+(c.fu?'<br><small class="mu">'+esc(c.fu)+'</small>':'')),nd?[]:['الإجمالي']);
    REPH=`<h3>قائمة الدخل — ${esc(ST.ie.from)} إلى ${esc(ST.ie.to)} — عرض ${esc(accViewName(ST.ie.accountView))}${ST.ie.dim?' — حسب '+esc(IEDN[ST.ie.dim]):' — القائمة ككل'}${ST.ie.fdim?' (مصفّاة: '+esc(IEDN[ST.ie.fdim])+' = '+esc(ST.ie.fval==='-'?'غير محدد':((IEL[ST.ie.fdim]||[]).find(z=>z.id==ST.ie.fval)||{}).name||'الكل')+')':''}</h3><p class="mu">${ST.ie.accountView==='all'?'في عرض الكل، كل حساب له حسابات تابعة يعرض إجماليها، وتظهر الحسابات الأدنى للتفصيل؛ الإجمالي العام يحسب الحركات مرة واحدة فقط.':ST.ie.accountView==='main'?'يُعرض كل حساب رئيسي بإجمالي حركاته وحركات جميع حساباته الفرعية.':'يعرض هذا النمط كل حساب فرعي بقيمة حركته المباشرة، مع إظهار الحركة المباشرة على الحسابات الرئيسية المستقلة في سطر منفصل.'}</p><div style="overflow-x:auto">${tbl(h,[hd('الإيرادات')].concat(rv.map(row),[sumRow('إجمالي الإيرادات',rs)],[hd('تكلفة المبيعات')],cg.map(row),[sumRow('إجمالي تكلفة المبيعات',cs)],[sumRow('مجمل الربح',gp)],[hd('المصروفات التشغيلية والإدارية')],ex.map(row),[sumRow('إجمالي المصروفات التشغيلية',es)],[sumRow('صافي الربح / (الخسارة)',tot)]))}</div>`;rp(REPH)}
  else if(t=='bs'){const j=await rapi('bs',{to:ST.bs.to,accountView:ST.bs.accountView});if(!j)return;const sec=(l,a)=>[['<b>'+l+'</b>','']].concat(a.map(x=>[`<span style="display:inline-block;padding-right:${Math.min(8,+x.depth||0)*14}px">${x.depth?'↳ ':''}${esc(x.code+' · '+x.name)}</span>${x.isSubtotal?' <small class="mu">إجمالي الحساب والفروع</small>':''}`,f(x.v)]));
    REPH=`<h3>قائمة المركز المالي حتى ${esc(ST.bs.to)} — عرض ${esc(accViewName(ST.bs.accountView))}</h3><p class="mu">${ST.bs.accountView==='all'?'في عرض الكل، كل حساب له حسابات تابعة يعرض إجماليها، وتظهر الحسابات الأدنى للتفصيل؛ الإجمالي العام يحسب الحركات مرة واحدة فقط.':ST.bs.accountView==='main'?'يُعرض كل حساب رئيسي بإجمالي حركاته وحركات جميع حساباته الفرعية.':'يعرض هذا النمط كل حساب فرعي بقيمة حركته المباشرة، مع إظهار الحركة المباشرة على الحسابات الرئيسية المستقلة في سطر منفصل.'}</p><div style="overflow-x:auto">${tbl(['البند','المبلغ'],sec('الأصول',j.assets).concat([['<b>إجمالي الأصول</b>','<b>'+f(j.totals.assets)+'</b>']],sec('الخصوم',j.liabilities),[['<b>إجمالي الخصوم</b>','<b>'+f(j.totals.liabilities)+'</b>']],sec('حقوق الملكية',j.equity),[['ربح / (خسارة) الفترة (الإيرادات − المصروفات)',f(j.profit)],['<b>إجمالي حقوق الملكية</b>','<b>'+f(j.totals.equity)+'</b>'],['<b>إجمالي الخصوم وحقوق الملكية</b>','<b>'+f(j.totals.le)+'</b>']]))}</div><p class="${Math.abs(j.totals.assets-j.totals.le)<0.005?'good':''}">${Math.abs(j.totals.assets-j.totals.le)<0.005?'✔ الأصول = الخصوم + حقوق الملكية.':'⚠ المعادلة المحاسبية غير متوازنة!'}</p>`;rp(REPH)}
  else{const j=await rapi('apAging',{to:ST.age.to});if(!j)return;const B=['0-30 يوم','31-60','61-90','أكثر من 90'];
    REPH=`<h3>تقادم أرصدة الموردين حتى ${esc(ST.age.to)}</h3><div style="overflow-x:auto">${tbl(['أمر التوريد','المورد','الفرع','أول استلام','العمر (يوم)','الفئة','المتبقي'],j.rows.map(r=>[esc(r.no),esc(r.supName),esc(pjl(r.proj)),r.first,r.age,B[r.bucket],f(r.o)]).concat([['<b>الإجمالي</b>','','','','','','<b>'+f(j.total)+'</b>']]))}</div><div class="cards" style="margin-top:12px">${B.map((b,i)=>`<div class="card"><small>${b}</small><h2>${f(j.buckets[i])}</h2></div>`).join('')}</div>`;rp(REPH)}};
A.repPr=()=>{if(!REPH){toast('اعرض التقرير أولًا',1);return}printHtml(printHead('قوائم مالية')+REPH.replace(/<a [^>]*>/g,'').replace(/<\/a>/g,'')+printFoot())};

/* ---------- دليل الحسابات ---------- */
V.c_coa=()=>head('دليل الحسابات',isAM()?'nacc':'','+ حساب جديد')+`<div class="box">${tbl(['الكود','الحساب','الحساب الرئيسي','النوع','المجموعة','خصائص','الرصيد (مدين + / دائن −)','الحالة',''],sortCodesInactiveLast(AC().accounts).map(a=>[esc(a.code),esc(a.name),esc(accN(a.parentId)),TYPES[a.type],esc(a.grp),[a.cash?'خزينة/بنك':'',a.sys?'مرتبط بالنظام':''].filter(Boolean).join('، ')||'—',f(AC().bal[a.id]||0),a.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',isAM()?btn('nacc',a.id,'تعديل','o')+((!a.sys||String(a.sys).startsWith('PRV:'))?btn('xacc',a.id,'حذف','r'):''):'']))}</div><p class="mu">يمكن ربط الحساب بحساب رئيسي من نفس النوع. لا يمكن حذف حساب رئيسي ما دامت هناك حسابات فرعية مرتبطة به. حسابا المخزون والموردين تحت رقابة المخازن والمشتريات؛ لا يُرحَّل عليهما يدويًا.</p>`;
const ACC_GR={asset:['نقدية وبنوك','أصول متداولة','أصول ثابتة'],liability:['خصوم متداولة','خصوم طويلة الأجل'],equity:['حقوق الملكية'],revenue:['الإيرادات'],expense:['تكلفة المبيعات','المصروفات']};
const accGroups=ty=>{const s=new Set(ACC_GR[ty]||[]);AC().accounts.forEach(a=>{if(a.type===ty&&a.grp)s.add(a.grp)});return [...s]};
/* نفس خوارزمية الخادم (المعاينة فقط؛ الخادم هو الذي يقرر الكود النهائي) */
const accNext=(ty,gp)=>{const T={asset:1,liability:2,equity:3,revenue:4,expense:5}[ty];if(!T||!gp)return '';const all=AC().accounts,four=a=>/^\d{4}$/.test(a.code),used={},pf={},cnt={};
  all.forEach(a=>{used[a.code]=1;if(four(a))pf[a.code.slice(0,2)]=1});['4130','1230','1410','1510','1590','5310','5410','5420','5430','5440','5450','2310','2320'].forEach(c=>used[c]=1);
  all.forEach(a=>{if(a.type===ty&&a.grp===gp&&four(a)&&a.code[0]==T){const p=a.code.slice(0,2);cnt[p]=(cnt[p]||0)+1}});
  let p=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x]||(x<y?-1:1))[0];
  if(!p)for(let k=1;k<=9&&!p;k++)if(!pf[''+T+k])p=''+T+k;
  if(!p)return '';let mx=0;all.forEach(a=>{if(four(a)&&a.code.slice(0,2)===p&&!String(a.sys||'').startsWith('PRV:'))mx=Math.max(mx,+a.code)});
  const b=+p*100;for(let n=Math.floor(Math.max(mx,b)/10)*10+10;n<=b+90;n+=10)if(!used[''+n])return ''+n;for(let n=b+1;n<=b+99;n++)if(!used[''+n])return ''+n;return ''};
const accGrpHtml=(ty,cur)=>accGroups(ty).map(g=>`<option value="${esc(g)}"${g===cur?' selected':''}>${esc(g)}</option>`).join('')+'<option value="__new">+ مجموعة جديدة…</option>';
const accDescIds=id=>{const ids=new Set([String(id)]);let changed=true;while(changed){changed=false;AC().accounts.forEach(a=>{if(a.parentId&&ids.has(String(a.parentId))&&!ids.has(String(a.id))){ids.add(String(a.id));changed=true}})}return ids};
const accParentOpts=(ty,accountId,selected)=>{const excluded=accountId?accDescIds(accountId):new Set(),all=AC().accounts.filter(a=>a.type===ty&&!excluded.has(String(a.id))&&(a.active||String(a.id)===String(selected||''))).sort((a,b)=>String(a.code).localeCompare(String(b.code)));return [['','— بدون حساب رئيسي —']].concat(all.map(a=>[a.id,a.code+' · '+a.name+(a.active?'':' (موقوف)')]))};
const accParentField=(ty,accountId,selected)=>sel('الحساب الرئيسي','parentId',accParentOpts(ty,accountId,selected),selected||'','full');
window.accPrev=()=>{const ty=($('#m [name=type]')||{}).value,gs=$('#m [name=grpsel]'),gn=$('#m .accgn'),e=$('#m #accpv');if(!gs||!e)return;const nw=gs.value==='__new';if(gn)gn.hidden=!nw;
  const gp=nw?(($('#m [name=grpnew]')||{}).value||'').trim():gs.value,man=(($('#m [name=code]')||{}).value||'').trim();
  e.innerHTML=man?'كود يدوي: <b>'+esc(man)+'</b>':(gp?'الكود التلقائي المتوقع: <b>'+esc(accNext(ty,gp)||'سيحدده الخادم')+'</b>':'اختر المجموعة لعرض الكود')};
dlg.addEventListener('change',e=>{const n=e.target&&e.target.name;
  if(n==='type'&&$('#m #accParentWrap')){const wrap=$('#m #accParentWrap'),current=($('#m [name=parentId]')||{}).value||'',accountId=wrap.dataset.accountId||'';wrap.innerHTML=accParentField(e.target.value,accountId,current)}
  if(!$('#m #accpv'))return;
  if(n==='type'){const gs=$('#m [name=grpsel]');if(gs)gs.innerHTML=accGrpHtml(e.target.value,'')}
  if(n==='type'||n==='grpsel')accPrev()});
dlg.addEventListener('input',e=>{if($('#m #accpv')&&['grpnew','code'].includes(e.target&&e.target.name))accPrev()});
A.xacc=i=>{const a=accO(i);if(!a)return;const prv=String(a.sys||'').startsWith('PRV:');if(!confirm('حذف الحساب '+a.code+' · '+a.name+'؟'+(prv?'\nحساب وسيط قديم: ستُنقل حركاته التاريخية إلى حساب المورد (ضمن الموردين) ويُحذف الحساب.':'')))return;run('delAcc',{id:i},'تم حذف الحساب')};
A.nacc=i=>{const x=i?accO(i):{type:'expense',active:true,grp:'',parentId:''};
  mdl(i?'تعديل حساب':'حساب جديد',
   (i?fld('كود الحساب (ثابت)','code',x.code):`<div class="full mu">الكود يتولّد تلقائيًا: الخانة الأولى للنوع (1 أصول، 2 خصوم، 3 حقوق الملكية، 4 إيرادات، 5 مصروفات)، الثانية للمجموعة، والأخيرتان تسلسل بخطوة 10.</div>`)
   +fld('اسم الحساب','name',x.name,'text','full')+sel('النوع','type',Object.entries(TYPES),x.type)
   +`<div id="accParentWrap" data-account-id="${esc(i||'')}">${accParentField(x.type,i||'',x.parentId||'')}</div><div class="full mu">اختر الحساب الرئيسي من نفس نوع الحساب، أو اتركه بدون حساب رئيسي ليكون حسابًا مستقلًا. لا يمكن اختيار الحساب نفسه أو أحد حساباته الفرعية.</div>`
   +(i?fld('المجموعة (للعرض)','grp',x.grp):`<div><label>المجموعة</label><select name="grpsel">${accGrpHtml(x.type,'')}</select></div><div class="accgn" hidden>${fld('اسم المجموعة الجديدة','grpnew','')}</div>`)
   +(i?'':`<div class="full"><span id="accpv" class="mu"></span></div>`+fld('كود يدوي (اختياري — اتركه فارغًا للتوليد التلقائي)','code','','text','full'))
   +sel('خزينة / بنك؟ (يظهر في السداد والسندات)','cash',[['false','لا'],['true','نعم (أصل نقدي)']],String(!!x.cash))+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):'') ,
   ()=>{const o=rd();if(!i){o.grp=o.grpsel==='__new'?(o.grpnew||'').trim():o.grpsel;delete o.grpsel;delete o.grpnew}return run('saveAcc',{...o,id:i||undefined},'تم حفظ الحساب')});
  if(i){const c=$('#m [name=code]');if(c)c.readOnly=true}else accPrev()};

/* ---------- الفروع ---------- */
V.c_prj=()=>head('الفروع ومراكز الربح',isAM()?'nprj':'','+ فرع جديد')+`<div class="box">${tbl(['الكود','الفرع','إيرادات','مصروفات','الحالة',''],sortCodesInactiveLast(AC().projects).map(p=>{const j=AC().je.filter(x=>x.st=='مرحّل'||x.st=='معكوس'),sum=ty=>j.reduce((s,x)=>s+x.lines.filter(l=>l.proj==p.id&&accO(l.acc).type==ty).reduce((a,l)=>a+(ty=='revenue'?l.cr-l.dr:l.dr-l.cr),0),0);
  return[esc(p.code),esc(p.name),f(sum('revenue')),f(sum('expense')),p.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',isAM()?btn('nprj',p.id,'تعديل','o'):'']}))}</div><p class="mu">الفروع تُكوَّد مركزيًا (الإدارة ← الفروع) ويختارها المستخدم من قائمة في طلب الشراء وأمر التوريد وطلب الصرف، فتُوزَّع القيود عليها تلقائيًا؛ ما بلا فرع يظهر "غير موزع". الأرقام هنا من آخر القيود المحمّلة؛ التقرير الكامل في القوائم المالية.</p>`;

/* ---------- الفترات والفحص ---------- */
V.c_per=()=>{const codes=sortCodesInactiveLast(AC().accrualCodes||[]);
  const codeBox=`<div class="box"><h3>الاستحقاقات المكودة</h3><p class="mu">أنشئ كودًا لكل نوع مصروف مقدم، واربطه بحساب المصروف في شجرة الحسابات. عند أول ترحيل لاستحقاق سيُنشئ النظام تلقائيًا حساب أصل «مصروفات مدفوعة مقدمًا» إن لم يكن موجودًا. متابعة التحميلات الشهرية أصبحت في «تقرير الاستحقاقات» ضمن التقارير والتحليل.</p>${isAM()?'<button class="b" data-a="acNew">+ إضافة استحقاق مكود</button>':''}${codes.length?tbl(['الكود','اسم الاستحقاق','حساب المصروف','الحالة','إجراءات'],codes.map(c=>[esc(c.code),esc(c.name),esc(accN(c.expenseAcc)),c.active?'نشط':'موقوف',(isAM()?btn('acEdit',c.id,'تعديل','o')+(c.active?btn('acDel',c.id,'حذف','r'):''):'')])):'<p class="mu">لا توجد أكواد استحقاق حتى الآن.</p>'}</div>`;
  return head('الإعداد والإقفال')+codeBox+`<div class="box"><h3>إقفال الفترات</h3><p>${AC().closedTo?'الفترة مُقفلة حتى <b>'+esc(AC().closedTo)+'</b>: لا قيود ولا مستندات مخزنية ولا سداد بتاريخ ضمنها.':'لا توجد فترة مُقفلة.'}</p>${isAM()?`<button class="b" data-a="clp">إقفال حتى تاريخ</button> `:''}${ar()=='admin'&&AC().closedTo?`<button class="b o" data-a="rop">إعادة فتح (مدير النظام)</button>`:''}<p class="mu">لا يُقفل بوجود قيود غير مُرحَّلة ضمن الفترة. لا حاجة لقيود إقفال سنوية: ربح/خسارة الفترة يُحسب في قائمة المركز المالي.</p></div>
  <div class="box"><h3>قفل فترة محددة المدة</h3><p class="mu">يمنع إنشاء أو ترحيل أو تعديل أي حركة (قيود، فواتير، سندات، تحصيل، سداد، مخازن) بتاريخ داخل المدة، لجميع المستخدمين. يمكن قفل مدة في وسط السنة دون المدد الأخرى، ولا يفتحها أو يحذفها إلا مدير النظام بسبب مسجّل. يمكن إعادة قفل المدة المفتوحة وفتحها مرات متعددة.</p>${isAM()?'<p><button class="b" data-a="lkr">+ قفل مدة</button></p>':''}${(AC().locks||[]).length?tbl(['من','إلى','السبب','الحالة','قُفلت بواسطة','فُتحت','' ],(AC().locks||[]).map(l=>[esc(l.from),esc(l.to),esc(l.reason),l.st=='مقفلة'?'<span class="bd" style="background:#b3261e;color:#fff;padding:2px 8px;border-radius:6px">مقفلة</span>':'مفتوحة',esc(l.byName||''),l.st=='مفتوحة'?esc((l.reopenBy||'')+' — '+(l.reopenReason||'')):'—',(ar()=='admin'&&l.st=='مقفلة'?btn('ulr',l.id,'إعادة فتح','o'):'')+(isAM()&&l.st!='مقفلة'?btn('rlr',l.id,'إعادة قفل','g'):'')+(ar()=='admin'?btn('dlr',l.id,'حذف','r'):'')])):'<p class="mu">لا توجد مدد مقفلة.</p>'}</div>`};


/* ---------- تقرير الاستحقاقات ---------- */
let ACRF={from:yStart(),to:today(),codeId:'',proj:'',planStatus:'',runStatus:'',q:''},ACRR=null,ACRH='';
const ACR_PLAN_ST=[['','كل الحالات'],['تجهيز','تجهيز'],['نشط','نشط'],['مكتمل','مكتمل'],['قيد الإلغاء','قيد الإلغاء'],['ملغي','ملغي']];
const ACR_RUN_ST=[['','كل الحالات'],['مرحّل','مرحّل'],['معكوس','معكوس'],['قادم','قادم'],['مستحق غير مرحّل','مستحق غير مرحّل'],['متعثر','متعثر'],['ملغي','ملغي']];
const acrReportHtml=j=>{
  const t=j.totals||{},rows=j.rows||[];
  const summary=`<div class="cards" style="margin:8px 0 14px"><div class="card"><small>جداول الاستحقاق</small><h2>${+t.plans||0}</h2></div><div class="card"><small>الدفعات ضمن المعايير</small><h2>${+t.installments||0}</h2></div><div class="card"><small>إجمالي مبالغ النتائج</small><h2>${f(+t.amount||0)}</h2></div><div class="card"><small>تحميلات مُرحّلة</small><h2>${f(+t.posted||0)}</h2></div><div class="card"><small>مستحقة / متعثرة</small><h2>${f(+t.due||0)}</h2></div></div>`;
  const body=tbl(['تاريخ التحميل','الاستحقاق المكود','الدفعة','المبلغ','القيد الأصلي','تاريخ القيد الأصلي','قيد التحميل الشهري','الفرع','حالة الجدول','حالة الدفعة','ملاحظات'],rows.map(r=>[
    esc(r.dueDate),esc((r.code?r.code+' · ':'')+r.name),(+r.installment||0)+' / '+(+r.installments||0),f(r.amount),esc(r.sourceJeNo||'—'),esc(r.sourceDate||'—'),esc(r.runJeNo||'—'),esc(r.branch||'—'),st(r.planStatus||'—'),st(r.status||'—'),esc(r.reason||'—')
  ]));
  const period=(ACRF.from||'بلا بداية')+' إلى '+(ACRF.to||'بلا نهاية');
  return `<h3>تقرير الاستحقاقات</h3><p class="mu">الفترة: ${esc(period)} · الكود: ${esc(ACRF.codeId?(((AC().accrualCodes||[]).find(c=>c.id===ACRF.codeId)||{}).name||'—'):'كل الاستحقاقات')} · الفرع: ${esc(ACRF.proj?ACRF.proj==='-'?'غير موزع':((AC().projects||[]).find(p=>p.id===ACRF.proj)||{}).name||'—':'كل الفروع')} · حالة الجدول: ${esc(ACRF.planStatus||'الكل')} · حالة الدفعة: ${esc(ACRF.runStatus||'الكل')} ${ACRF.q?'· البحث: '+esc(ACRF.q):''}</p>${summary}<div style="overflow-x:auto">${body}</div><p class="mu">يعرض التقرير كل موعد تحميل شهري داخل الفترة المحددة، بما في ذلك الدفعات القادمة والمستحقة التي لم تُرحّل بعد. قيمة الدفعة موزعة على مستوى الفرع عند استخدام معيار الفرع.</p>`;
};
V.c_accrual_report=()=>{setTimeout(()=>A.acrRun(),0);return head('تقرير الاستحقاقات')+`<div class="box"><div class="db" id="acrf">${fld('من تاريخ التحميل','from',ACRF.from,'date')}${fld('إلى تاريخ التحميل','to',ACRF.to,'date')}${sel('الاستحقاق المكود','codeId',[['','كل الاستحقاقات']].concat(sortCodesInactiveLast(AC().accrualCodes||[]).map(c=>[c.id,c.code+' · '+c.name+(codeIsInactive(c)?' (موقوف — استعلام تاريخي)':'')])),ACRF.codeId)}${sel('الفرع','proj',[[ '', 'كل الفروع' ],['-','غير موزع']].concat(sortCodesInactiveLast(AC().projects||[]).map(p=>[p.id,p.code+' · '+p.name+(codeIsInactive(p)?' (موقوف — استعلام تاريخي)':'')])),ACRF.proj)}${sel('حالة الجدول','planStatus',ACR_PLAN_ST,ACRF.planStatus)}${sel('حالة الدفعة الشهرية','runStatus',ACR_RUN_ST,ACRF.runStatus)}${fld('بحث (الكود / الاسم / أرقام القيود)','q',ACRF.q)}</div><button class="b" data-a="acrRun">عرض التقرير</button> <button class="b o" data-a="acrClear">مسح المعايير</button> <button class="b g" data-a="acrPrint">طباعة</button> <button class="b g" data-a="acrExcel">تصدير Excel</button></div><div class="box" id="rp"><span class="mu">جارٍ تحميل تقرير الاستحقاقات...</span></div>`};
A.acrRun=async()=>{if($('#acrf'))ACRF=rd('#acrf');const j=await rapi('accrualReport',ACRF);if(!j)return;ACRR=j;ACRH=acrReportHtml(j);rp(ACRH)};
A.acrClear=()=>{ACRF={from:yStart(),to:today(),codeId:'',proj:'',planStatus:'',runStatus:'',q:''};ACRR=null;ACRH='';render()};
A.acrPrint=()=>{if(!ACRH){toast('اعرض التقرير أولًا',1);return}docOut(printHead('تقرير الاستحقاقات')+ACRH+printFoot(),'تقرير الاستحقاقات')};
A.acrExcel=()=>{if(!ACRR){toast('اعرض التقرير أولًا',1);return}const j=ACRR,t=j.totals||{};window.xlTables({tables:[{name:'تفاصيل الاستحقاقات',cols:['تاريخ التحميل','كود الاستحقاق','الاستحقاق','الدفعة','عدد الدفعات','المبلغ','رقم القيد الأصلي','تاريخ القيد الأصلي','رقم قيد التحميل','الفرع','حالة الجدول','حالة الدفعة','ملاحظات'],rows:(j.rows||[]).map(r=>[r.dueDate,r.code,r.name,+r.installment||0,+r.installments||0,+r.amount||0,r.sourceJeNo,r.sourceDate,r.runJeNo,r.branch,r.planStatus,r.status,r.reason])},{name:'ملخص التقرير',cols:['المؤشر','القيمة'],rows:[['جداول الاستحقاق',+t.plans||0],['الدفعات',+t.installments||0],['إجمالي المبالغ',+t.amount||0],['التحميلات المرحلة',+t.posted||0],['المستحق والمتعثر',+t.due||0],['الدفعات القادمة',+t.future||0],['الدفعات المعكوسة',+t.reversed||0],['الدفعات الملغاة',+t.cancelled||0]]}]},'تقرير الاستحقاقات')};

A.acNew=()=>{const exp=AC().accounts.filter(a=>a.active&&a.type==='expense');if(!exp.length){toast('لا توجد حسابات مصروفات نشطة في شجرة الحسابات',1);return}mdl('إضافة استحقاق مكود',fld('اسم الاستحقاق (مثل إيجار)','name','','text','full')+sel('حساب المصروف في شجرة الحسابات','expenseAcc',exp.map(a=>[a.id,a.code+' · '+a.name]),'','full')+sel('الحالة','active',[['true','نشط'],['false','موقوف']],'true','full')+'<div class="full mu">الكود يُنشأ تلقائيًا، ويمكن ربط كل كود بحساب مصروف واحد فقط.</div>',()=>{const o=rd();if(!o.name.trim()||!o.expenseAcc){toast('أدخل اسم الاستحقاق واختر حساب المصروف',1);return false}return run('saveAccrualCode',o,'تم حفظ كود الاستحقاق')})};
A.acEdit=i=>{const x=(AC().accrualCodes||[]).find(c=>c.id===i);if(!x)return;const exp=AC().accounts.filter(a=>a.active&&a.type==='expense'||a.id===x.expenseAcc);mdl('تعديل كود الاستحقاق '+x.code,fld('اسم الاستحقاق','name',x.name,'text','full')+sel('حساب المصروف في شجرة الحسابات','expenseAcc',exp.map(a=>[a.id,a.code+' · '+a.name]),x.expenseAcc,'full')+sel('الحالة','active',[['true','نشط'],['false','موقوف'] ],String(!!x.active),'full'),()=>{const o=rd();if(!o.name.trim()||!o.expenseAcc){toast('أدخل الاسم واختر حساب المصروف',1);return false}return run('saveAccrualCode',{id:i,ver:x.ver,name:o.name,expenseAcc:o.expenseAcc,active:o.active},'تم تعديل كود الاستحقاق')})};
A.acDel=i=>{const x=(AC().accrualCodes||[]).find(c=>c.id===i);if(!x)return;if(confirm('حذف كود الاستحقاق '+x.code+'؟ لن يُسمح بالحذف إذا ارتبط بأي جدول استحقاق.'))run('delAccrualCode',{id:i},'تم حذف كود الاستحقاق')};
A.acView=i=>{const a=(AC().accruals||[]).find(x=>x.id===i);if(!a)return;const rr=(AC().accrualRuns||[]).filter(x=>x.accrualId===i).sort((x,y)=>x.dueDate<y.dueDate?-1:1);const detail=`<div class="full db">${kv('كود الاستحقاق',a.code+' · '+a.name)}${kv('القيد الأصلي',a.jeNo)}${kv('حساب المصروف',accN(a.expenseAcc))}${kv('حساب المقدمات',accN(a.prepaidAcc))}${kv('إجمالي المبلغ',f(a.total)+' ج.م')}${kv('الفترة',a.startDate+' إلى '+a.endDate)}${kv('الدفعات',(+a.completed||0)+' من '+(+a.installments||0))}${kv('الدفعة التالية',a.nextDate||'لا توجد')}${kv('الحالة',a.st)}${a.reason?kv('ملاحظة المعالجة',a.reason):''}</div><div class="full"><h4>التحميلات التي تم ترحيلها</h4>${tbl(['تاريخ الاستحقاق','المبلغ','رقم القيد','الحالة',''],rr.map(r=>[esc(r.dueDate),f(r.amount),esc(r.jeNo||'—'),esc(r.st||''),r.jeId?btn('vje',r.jeId,'عرض القيد','o'):'']))}</div>`;mdl('تفاصيل الاستحقاق '+a.code,detail,null)};
V.c_chk=()=>head('فحص سلامة الدفاتر')+`<div class="box"><h3>فحص سلامة الدفاتر</h3><p class="mu">يتحقق من توازن كل قيد وميزان المراجعة، ومطابقة رصيد المخزون وحساب الموردين مع المخازن وأوامر التوريد، وسلامة الدفعات.</p>${['admin','manager','viewer'].includes(ar())?'<button class="b o" data-a="chk">تشغيل الفحص</button>':''}</div>`;
A.clp=()=>mdl('إقفال فترة',fld('إقفال حتى تاريخ (شامل)','date',today(),'date')+`<div class="full mu">بعد الإقفال لا يمكن الترحيل بتاريخ ضمن الفترة إلا بإعادة فتحها بواسطة مدير النظام.</div>`,()=>run('closePeriod',{date:rd().date},'تم إقفال الفترة'),'إقفال');
A.lkr=()=>mdl('قفل مدة محددة',fld('من تاريخ','from',today(),'date')+fld('إلى تاريخ','to',today(),'date')+fld('السبب (إلزامي)','reason','','ta','full')+'<div class="full mu">لا يمكن قفل مدة بها قيود غير مُرحَّلة، ولا تتقاطع مع مدة مقفلة أخرى.</div>',()=>{const o=rd();if(!o.reason.trim()){toast('اكتب سبب القفل',1);return false}return run('lockRange',{from:o.from,to:o.to,reason:o.reason},'تم قفل المدة')},'قفل');
A.ulr=i=>mdl('إعادة فتح مدة مقفلة',fld('السبب (إلزامي)','reason','','ta','full'),()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return run('unlockRange',{id:i,reason:o.reason},'تمت إعادة فتح المدة')},'إعادة فتح');
A.rlr=i=>mdl('إعادة قفل المدة',fld('السبب (إلزامي)','reason','','ta','full')+'<div class="full mu">تُقفل المدة بنفس تاريخيها (من/إلى). لا تُقفل بوجود قيود غير مُرحَّلة ولا مع تقاطع مدة مقفلة أخرى.</div>',()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return run('relockRange',{id:i,reason:o.reason},'تمت إعادة قفل المدة')},'قفل');
A.dlr=i=>mdl('حذف المدة',fld('السبب (إلزامي)','reason','','ta','full')+'<div class="full mu">يُحذف سجل المدة نهائيًا (وإن كانت مقفلة فتُفتح بالحذف) ويُسجَّل الحذف وسببه في سجل العمليات.</div>',()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return run('delLock',{id:i,reason:o.reason},'تم حذف المدة')},'حذف');
A.rop=()=>mdl('إعادة فتح الفترات',fld('فتح الفترات بعد التاريخ (اتركه فارغًا لفتح الكل)','date','','date')+fld('السبب (إلزامي)','reason','','ta','full'),()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return run('reopenPeriod',{date:o.date,reason:o.reason},'تمت إعادة الفتح')},'إعادة فتح');
A.chk=async()=>{const j=await rapi('acctCheck',{});if(!j)return;mdl('فحص سلامة الدفاتر',`<div class="full">${j.issues.length?`<p style="color:#a11"><b>${j.issues.length} ملاحظة:</b></p><ul>${j.issues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="good"><b>✔ الدفاتر سليمة ومطابقة للمخازن والمشتريات.</b></p>'}<p class="mu">تم فحص ${j.lines} سطر دفتر و${j.entries} قيد.</p></div>`,null)};

/* ---------- ربط الحسابات بأدوار النظام ---------- */
const MAPR=[['INV','asset','المخزون','المخازن: الاستلام يُدين والصرف يُدائن','lock'],['AP','liability','الموردون','المشتريات: ذمم الموردين والسداد','lock'],['AR','asset','العملاء','المبيعات: أرصدة العملاء والتحصيل','lock'],['VATIN','asset','ضريبة القيمة المضافة - مدخلات','فواتير المشتريات'],['VATOUT','liability','ضريبة القيمة المضافة - مخرجات','فواتير المبيعات'],['ISS_EXP','expense','مصروف صرف المواد','صرف المخزون على الطلبات والفروع'],['PROC_EXP','expense','مصروف الخدمات والأعمال','بنود الخدمات في أوامر التوريد'],['INV_ADJ','expense','فروقات الجرد','تسويات الجرد (زيادة/عجز)'],['PPV','expense','فروقات أسعار المشتريات','فواتير المشتريات المطابقة لأوامر التوريد'],['COGS','expense','تكلفة البضاعة المباعة','فواتير المبيعات وتكلفة الأصناف'],['OPEN_EQ','equity','الرصيد الافتتاحي','الأرصدة الافتتاحية للمخزون والموردين'],['SALES_REV','revenue','إيرادات المبيعات والخدمات','فواتير المبيعات'],['CUST_ADV','liability','دفعات مقدمة من العملاء','عربون طلبات المناسبات'],['ADV','asset','عهد العاملين','العهد: العهدة والعهدة النثرية'],['EMP_LOAN','asset','سلف العاملين','السلف: تُخصم من الراتب'],['EMP_BONUS','expense','مكافآت وحوافز العاملين','المسير يقرأ الحركات الموسومة بالموظف'],['EMP_PEN','revenue','جزاءات واستقطاعات العاملين','المسير يقرأ الحركات الموسومة بالموظف (حساب مقابل للجزاءات)'],['SAL_EXP','expense','مصروف الرواتب والأجور','قيد مسير الرواتب'],['SAL_PAY','liability','رواتب مستحقة','التزامات الرواتب وصرفها'],['PAYROLL_DED','liability','استقطاعات الرواتب المستحقة','ضرائب/تأمينات تُسدد للجهات'],['FA','asset','الأصول الثابتة','الأصول الثابتة بالتكلفة'],['ACCDEP','asset','مجمع الإهلاك','الإهلاك المتراكم'],['DEPEXP','expense','مصروف الإهلاك','مصروفات الإهلاك'],['FA_GAIN','revenue','أرباح استبعاد الأصول','استبعاد الأصول'],['FA_LOSS','expense','خسائر استبعاد الأصول','استبعاد الأصول'],['WIP','asset','الإنتاج تحت التشغيل','أوامر التشغيل'],['MFG_LAB','expense','أجور التصنيع','تكاليف التصنيع'],['MFG_OH','expense','أعباء التصنيع','تكاليف التصنيع'],['MFG_VAR','expense','فروقات التصنيع','تسوية تكلفة التصنيع']];
const TYN={asset:'أصول',liability:'خصوم',equity:'حقوق ملكية',revenue:'إيرادات',expense:'مصروفات'};
V.c_map=()=>{const A_=AC().accounts;
  return head('ربط الحسابات بأدوار النظام')+`<div class="box">${tbl(['الدور','يُستخدم في','النوع المطلوب','الحساب المرتبط حاليًا','إجراءات'],MAPR.map(m=>{const a=A_.find(x=>x.sys===m[0]);return[`<b>${esc(m[2])}</b><br><small class="mu">${m[0]}</small>`,esc(m[3]),TYN[m[1]],a?esc(a.code+' · '+a.name):m[5]?'<span class="mu">غير مربوط — يُتعرَّف على الحسابات بالاسم (مكافأة، حافز، عمولة، جزاء، غرامة، غياب...) إلى أن تربطه</span>':'<span class="mu">تلقائي (يُنشأ/يُربط بالكود المعتاد عند أول استخدام)</span>',isAM()?btn('map',m[0],'تغيير الحساب','o'):'']}))}</div>
<div class="box"><h3>ملاحظات</h3><p class="mu">• تغيير الربط يسري على القيود الجديدة فقط؛ القيود القديمة تبقى على حساباتها (ويظهر الفرق في ميزان المراجعة).<br>• المخزون والموردون لا يُنقلان بعد وجود قيود على الحساب الحالي أو الجديد لارتباطهما بتسوية الأرصدة؛ اربطهما قبل بدء العمل أو بحسابات لم تُستخدم.<br>• الحساب الواحد لا يؤدي إلا دورًا واحدًا، ولا يصح ربط حساب خزينة/بنك.<br>• لإضافة حساب جديد ثم ربطه: دليل الحسابات ← حساب جديد.<br>• حركات المكافآت والجزاءات/الاستقطاعات والسلف التي يراد تحميلها على الموظف في مسير الرواتب يجب أن تحمل بُعد «الموظف» في سطر القيد أو السند؛ لا تُحتسب الحركة غير الموسومة حتى لا تُنسب لموظف خطأ.<br>• تغيّر نسبة الضريبة الافتراضية يؤثر في الفواتير الجديدة فقط؛ الفاتورة المحفوظة تحتفظ بنسبة الضريبة المسجلة فيها ويمكن تعديلها من داخلها.</p></div>`};
A.map=k=>{const m=MAPR.find(x=>x[0]==k),cur=AC().accounts.find(x=>x.sys===k);
  const el=AC().accounts.filter(a=>a.type===m[1]&&a.active&&!a.cash&&(!a.sys||a.sys===k));
  mdl('ربط دور: '+m[2],`<div class="full mu">${esc(m[3])}${m[4]?'<br>هذا الدور لا يُنقل بعد وجود قيود على الحساب.':''}</div>`+sel('الحساب ('+TYN[m[1]]+')','acc',[['','— اختر —']].concat(el.map(a=>[a.id,a.code+' · '+a.name])),cur?cur.id:'','full'),()=>{const o=rd();if(!o.acc){toast('اختر الحساب',1);return false}return run('saveAccMap',{key:k,acc:o.acc},'تم ربط الحساب')})};

/* ---------- كشف حساب المورد (فترة + طباعة + Excel) ---------- */
let SS={id:'',from:'',to:'',res:null};
const ssHtml=(j,pr)=>{const S=j.sup,per=(j.from||j.to)?('من '+(j.from||'البداية')+' إلى '+(j.to||'اليوم')):'كل الفترات';
  const side=v=>v>0.004?'دائن (مستحق للمورد)':v<-0.004?'مدين (مستحق على المورد)':'متزن';
  const sd=v=>`<span style="color:${v>0.004?'#b3261e':v< -0.004?'var(--ok)':'inherit'}">${f(Math.abs(v))} ${v>0.004?'دائن':v< -0.004?'مدين':''}</span>`;
  const rows=[['<b>الرصيد الختامي</b>','','','','<b>وإجمالي الحركات</b>',`<b>${f(j.totalDr)}</b>`,`<b>${f(j.totalCr)}</b>`,`<b>${sd(j.closing)}</b>`]]
   .concat(j.rows.slice().reverse().map(r=>[esc(r.date),esc(r.no),esc(r.type),esc(r.po||'—'),esc(r.memo),r.dr?f(r.dr):'',r.cr?f(r.cr):'',sd(r.bal)]));
  rows.push(['','','','<b>رصيد افتتاحي</b>','','','',sd(j.opening)]);
  return (pr?printHead('كشف حساب مورد'):'')+`<p><b>المورد:</b> ${esc(S.name)}${S.phone?' — '+esc(S.phone):''}${S.tax?' — الرقم الضريبي '+esc(S.tax):''} &nbsp; <b>الفترة:</b> ${per}</p>`
   +tbl(['التاريخ','رقم القيد','البيان','أمر التوريد','التفاصيل','مدين','دائن','الرصيد'],rows)
   +`<p><b>الرصيد الختامي:</b> ${f(Math.abs(j.closing))} ج.م — ${side(j.closing)}</p>`+(pr?printFoot():'')};
const ssFetch=async()=>api('supStmt',HR.p({sup:SS.id,from:SS.from,to:SS.to}));
const ssShow=async()=>{const j=await api('supStmt',HR.p({sup:SS.id,from:SS.from,to:SS.to}));SS.res=j;const b=$('#ssbody');if(b)b.innerHTML=ssHtml(j,false);return j};
A.sst=async i=>{const t=today();SS={id:i,from:t.slice(0,4)+'-01-01',to:t,res:null};
  try{const j=await ssShow.call(null);
   mdl('كشف حساب المورد: '+j.sup.name,`<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','sfrom',SS.from,'date')}${fld('إلى تاريخ','sto',SS.to,'date')}${HR.box()}<button type="button" class="b" data-a="sstf">عرض الفترة</button><button type="button" class="b o" data-a="sstm" data-i="m">هذا الشهر</button><button type="button" class="b o" data-a="sstm" data-i="y">هذه السنة</button><button type="button" class="b o" data-a="sstm" data-i="a">كل الفترات</button></div><div class="full" id="ssbody" style="overflow-x:auto">${ssHtml(j,false)}</div><div class="full"><button class="b g" data-a="sstp">طباعة</button> <button class="b g" data-a="sstx">Excel</button></div>`,null)}catch(e){toast(e.message,1)}};
A.sstf=async()=>{SS.from=($('#m [name=sfrom]')||{}).value||'';SS.to=($('#m [name=sto]')||{}).value||'';try{await ssShow()}catch(e){toast(e.message,1)}};
A.sstm=async i=>{const t=today();const p=i==='m'?{from:t.slice(0,8)+'01',to:t}:i==='y'?{from:t.slice(0,4)+'-01-01',to:t}:{from:'',to:''};SS.from=p.from;SS.to=p.to;
  const a=$('#m [name=sfrom]'),b=$('#m [name=sto]');if(a)a.value=p.from;if(b)b.value=p.to;try{await ssShow()}catch(e){toast(e.message,1)}};
A.sstp=async()=>{if(!SS.res)return;try{const j=await ssFetch();docOut(ssHtml(j,true),'كشف حساب '+j.sup.name)}catch(e){toast(e.message,1)}};
A.sstx=async()=>{if(!SS.res)return;try{const j=await ssFetch();docOut(ssHtml(j,true),'كشف حساب '+j.sup.name,1)}catch(e){toast(e.message,1)}};
})();
