/* =====================================================================
   مديول الموارد البشرية: الموظفون، الإجازات، الرواتب (مسير + قيد تلقائي + صرف)
   ===================================================================== */
(()=>{
const HR=()=>D.hr;
const hrole=()=>HR().role;
const isM=()=>['admin','manager'].includes(hrole());
const canW=()=>['admin','manager','officer'].includes(hrole());
const sal=()=>hrole()!=='viewer';
const opt=a=>a.map(x=>[x,x]);
const emO=id=>HR().emps.find(e=>e.id==id)||{};
const emN=id=>{const e=emO(id);return e.code?e.code+' · '+e.name:'—'};
const canPayHr=()=>['admin','manager','accountant'].includes((D.acc||{}).role);
let SH={date:today()};
MODS.hr={title:'الموارد البشرية',has:()=>D.user.mods.hr&&D.hr,nav:()=>[['h_emp','الموظفون'],['h_lv','الإجازات'],['h_pay','الرواتب']]};

/* ---------- الموظفون ---------- */
/* رصيد العهد التشغيلية، ورصيد مقدمات الرواتب/السلف المدينة في حساب «رواتب وأجور العاملين المستحقة»، مع مقارنة سجل العهد والسلف. */
const bcell=(led,reg)=>{const v=+led||0;return (Math.abs(v)>0.004||Math.abs(+reg||0)>0.004)?`<b style="color:${v>0?'var(--ok)':v<0?'#b3261e':'inherit'}">${f(Math.abs(v))}</b>`+(Math.abs(v-(+reg||0))>0.004?` <small class="mu">(مسجل ${f(reg||0)})</small>`:''):'—'};
/* الراتب المستحق (دائن − مدين في حساب رواتب وأجور العاملين المستحقة): موجب = مستحق للموظف، سالب = مدين على الموظف */
const dcell=v=>Math.abs(v||0)<0.005?'—':`<b style="color:${v>0?'#b3261e':'var(--ok)'}">${f(Math.abs(v))}</b> <small class="mu">${v>0?'مستحق للموظف':'مستحق لنا على الموظف'}</small>`;
V.h_emp=()=>{const L=sortCodesInactiveLast(HR().emps),LG=HR().legacy||[];
  const payWarn=(HR().payAccountWarnings||[]).length?`<div class="box" style="border:1px solid #d9a441"><h3>⚠ يلزم فصل حساب الجزاءات عن الاستقطاعات</h3><p class="mu">الحسابات التالية تحمل اسمًا يجمع الجزاءات والاستقطاعات: ${HR().payAccountWarnings.map(esc).join('، ')}. اربط حسابًا مستقلًا بدور «جزاءات وغرامات العاملين» (EMP_PEN)، وحسابًا آخر بدور «استقطاعات الغياب والتأخير للعاملين» (EMP_ABS). يظل حساب «استقطاعات الرواتب» PAYROLL_DED منفصلًا عن الاثنين.</p></div>`:'';
  const lg=LG.length?`<div class="box" style="border:1px solid #d9a441"><h3>⚠ مبالغ قديمة على بطاقات الموظفين</h3><p class="mu">كانت بطاقة الموظف تحمل خانتي «جزاءات واستقطاعات» و«حوافز ومكافآت»، وأُلغيتا لأن المسير صار يقرأ الحركات الفعلية من دفتر الأستاذ. هذه المبالغ لم تعد تدخل المسير: سجّل كل مبلغ كحركة فعلية (قيد يومية أو سند بالموظف على حساب المكافآت/الجزاءات) ثم اضغط «تصفير».</p>${tbl(['الموظف','جزاءات','حوافز',''],LG.map(x=>[esc(x.code+' · '+x.name),f(x.pen),f(x.bon),isM()?btn('hlg',x.id,'تصفير','r'):'']))}</div>`:'';
  return head('الموظفون',canW()?'nem':'','+ موظف')+payWarn+lg+`<div class="box">${tbl(['الكود','الاسم','الوظيفة','الإدارة','التعيين','الفرع الافتراضي'].concat(sal()?['الأساسي','استقطاع ثابت']:[],['عهد تشغيلية (رصيد الدفتر)','ذمم مدينة على الموظف','الراتب المستحق','الحالة','']),L.map(e=>[esc(e.code),`<b>${esc(e.name)}</b>`,esc(e.title),esc(e.dept?dpl(e.dept):''),esc(e.hire),esc(e.proj||'—')].concat(sal()?[f(e.basic),f(e.ded)]:[],[bcell(e.led,e.regCust),bcell(e.empAR,0),dcell(e.salDue),st(e.st),(canW()?btn('nem',e.id,'تعديل','o'):'')+btn('estmh',e.id,'كشف الحساب','g')+(isM()?(e.st==='نشط'?btn('tem',e.id,'إنهاء خدمة','r'):btn('rem',e.id,'إعادة تفعيل','o')):'')])))}</div>
<p class="mu">تُعرض في جدول الموظفين البيانات الأساسية والرصيد الدفتري للعهد والراتب المستحق فقط. تظل حقول الأجر والبدلات والاستقطاع الثابت محفوظة لأنها تدخل في احتساب المسير، كما تظل الحسابات المرتبطة بالحوافز والجزاءات مستخدمة في قراءة الحركات المحاسبية التاريخية والحالية.</p>`};
A.hlg=i=>{const x=(HR().legacy||[]).find(z=>z.id==i);if(x&&confirm('تصفير المبالغ القديمة للموظف '+x.name+'؟ تأكد أنك سجّلتها كحركات فعلية في الدفتر قبل ذلك.'))run('saveEmp',{id:i,ver:x.ver,clearLegacy:true},'تم التصفير')};
A.estmh=i=>A.estm(i);
A.nem=i=>{const x=i?emO(i):{hire:today(),leaveBal:21,basic:0,allow:0,ded:0};
  mdl(i?'تعديل موظف':'موظف جديد',fld('الاسم','name',x.name,'text','full')+fld('الرقم القومي','nid',x.nid)+fld('الوظيفة','title',x.title)+dsl('الإدارة',x.dept||'','','dept',1)+fld('تاريخ التعيين','hire',x.hire,'date')+psl('الفرع الافتراضي لتحميل الراتب',x.proj)
  +(isM()?fld('الأساسي الشهري','basic',x.basic,'number')+fld('البدلات','allow',x.allow,'number')+fld('استقطاع ثابت (تأمينات/ضرائب)','ded',x.ded,'number')+'<div class="full mu">المكافآت والجزاءات والسلف لا تُدخل هنا: تُسجَّل كحركات فعلية في الدفتر (قيد يومية أو سند بالموظف) ويقرؤها المسير تلقائيًا.</div>':'<div class="full mu">الأجر والبدلات يحددها مدير الموارد البشرية.</div>')
  +fld('رصيد الإجازة السنوية (أيام)','leaveBal',x.leaveBal,'number')+fld('الحساب البنكي/المحفظة','bank',x.bank)+fld('الهاتف','phone',x.phone)+fld('البريد','email',x.email)+fld('ملاحظات','note',x.note,'text','full')+(i?attBox('EMP',i):''),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver}if(!isM()){delete o.basic;delete o.allow;delete o.ded;if(i){o.basic=x.basic;o.allow=x.allow;o.ded=x.ded}}return run('saveEmp',o,'تم الحفظ')});if(i)attInit&&attInit()};
A.tem=i=>{const e=emO(i);mdl('إنهاء خدمة '+e.name,fld('تاريخ انتهاء الخدمة','date',today(),'date'),()=>run('termEmp',{id:i,ver:e.ver,date:rd().date},'تم إنهاء الخدمة'),'تأكيد')};
A.rem=i=>{const e=emO(i);if(confirm('إعادة تفعيل '+e.name+'؟'))run('termEmp',{id:i,ver:e.ver,reactivate:true},'تم')};

/* ---------- الإجازات ---------- */
V.h_lv=()=>{const L=HR().leaves;
  return head('الإجازات',canW()?'nlv':'','+ طلب إجازة')+`<div class="box">${tbl(['الرقم','الموظف','النوع','من','إلى','الأيام','السبب','الحالة',''],L.map(x=>[esc(x.no),esc(emN(x.emp)),esc(x.kind),esc(x.from),esc(x.to),x.days,esc(x.reason),st(x.st),(isM()&&x.st==='معلقة'?btn('lva',x.id,'اعتماد','g')+btn('lvr',x.id,'رفض','r'):'')+(canW()&&['معلقة','معتمدة'].includes(x.st)?btn('lvc',x.id,'إلغاء','r'):'')]))}</div>
<div class="box"><h3>أرصدة الإجازة السنوية (${today().slice(0,4)})</h3>${tbl(['الموظف','الرصيد','المستخدم/المعلق','المتبقي'],HR().emps.filter(e=>e.st==='نشط').map(e=>{const u=L.filter(x=>x.emp===e.id&&x.kind==='سنوية'&&['معلقة','معتمدة'].includes(x.st)&&String(x.from).slice(0,4)===today().slice(0,4)).reduce((s,x)=>s+x.days,0);return[esc(e.code+' · '+e.name),e.leaveBal,u,e.leaveBal-u]}))}</div>`};
A.nlv=()=>mdl('طلب إجازة',sel('الموظف','emp',[['','— اختر —']].concat(HR().emps.filter(e=>e.st==='نشط').map(e=>[e.id,e.code+' · '+e.name])),'','full')+sel('النوع','kind',opt(HR().kinds),'سنوية')+fld('من','from',today(),'date')+fld('إلى','to',today(),'date')+fld('السبب','reason','','text','full'),()=>{const o=rd();if(!o.emp){toast('اختر الموظف',1);return false}return run('saveLeave',o,'تم تسجيل الطلب')});
A.lva=i=>{const x=HR().leaves.find(l=>l.id==i);run('decideLeave',{id:i,ver:x.ver,decision:'معتمدة'},'تم الاعتماد')};
A.lvr=i=>{const x=HR().leaves.find(l=>l.id==i);mdl('رفض الإجازة',fld('السبب','reason','','text','full'),()=>run('decideLeave',{id:i,ver:x.ver,decision:'مرفوضة',reason:rd().reason},'تم الرفض'),'رفض')};
A.lvc=i=>{const x=HR().leaves.find(l=>l.id==i);if(confirm('إلغاء الإجازة؟'))run('cancelLeave',{id:i,ver:x.ver},'تم الإلغاء')};

/* ---------- الرواتب ---------- */
V.h_pay=()=>{const L=HR().runs;
  return head('مسيرات الرواتب','')+(canW()&&hrole()!=='viewer'?`<div class="box"><div class="db" id="pyf">${fld('تاريخ المسير','date',SH.date,'date')}</div><button class="b g" data-a="ppp">إعداد المسير</button></div>`:'')+`<div class="box">${tbl(['الرقم','الشهر','تاريخ المسير','البيان','الإجمالي','الاستقطاعات','الصافي','الحالة','أعدّه',''],L.map(r=>[esc(r.no),esc(r.period),esc(r.date||pEnd(r.period)),esc(r.memo||'—'),f(r.gross),f(r.dedTotal),f(r.net),st(r.st),esc(r.byName),btn('vrn',r.id,'عرض','o')]))}</div>`};
A.ppp=async()=>{const d=rd('#pyf').date;if(!d){toast('اختر تاريخ المسير',1);return}SH.date=d;const p=d.slice(0,7);const j=await run('prepPay',{period:p,date:d},'تم إعداد المسير');if(j)setTimeout(()=>A.vrn(j.id),400)};
const pEnd=p=>p+'-'+String(new Date(Date.UTC(+p.slice(0,4),+p.slice(5,7),0)).getUTCDate()).padStart(2,'0');
const SUMK=(r,k)=>r2(r.lines.reduce((z,l)=>z+(+l[k]||0),0));
/* حساب موحّد مطابق للخادم، ويُستخدم في العرض الفوري وإجماليات أعمدة المسير والطباعة. */
const lnCols=l=>({bon:+l.bonus||0,fx:(+l.ded||0)+(+l.other||0),pn:(+l.penAcc||0)+(+l.unpaid||0),pp:0});
const payCalc=l=>{const basic=Math.max(0,+l.basic||0),allow=Math.max(0,+l.allow||0),bonus=Math.max(0,+l.bonus||0),ded=Math.max(0,+l.ded||0)+Math.max(0,+l.other||0),pen=Math.max(0,+l.penAcc||0)+Math.max(0,+l.unpaid||0),adv=Math.max(0,+l.advDed||0),gross=r2(basic+allow+bonus),raw=r2(gross-ded-pen-adv+(+l.ledgerAdjustment||0));return{basic,allow,bonus,ded,pen,adv,gross,net:raw,carry:Math.max(0,-raw)}};
const payTotals=r=>{const t={basic:0,allow:0,bon:0,gross:0,fx:0,pn:0,advDed:0,net:0,carry:0};(r.lines||[]).forEach(l=>{const c=payCalc(l);t.basic+=c.basic;t.allow+=c.allow;t.bon+=c.bonus;t.gross+=c.gross;t.fx+=c.ded;t.pn+=c.pen;t.advDed+=c.adv;t.net+=c.net;t.carry+=c.carry});Object.keys(t).forEach(k=>t[k]=r2(t[k]));t.dedTotal=r2(t.fx+t.pn);return t};
const runTbl=(r,edit)=>{
  const inp=(n,v,l)=>`<input class="pl" data-e="${esc(l.emp)}" data-n="${n}" type="number" min="0" step="any" value="${r2(v)}" aria-label="الأساسي للموظف ${esc(l.name)}">`;
  const hd=['م','الكود','الموظف','الأساسي','البدلات','المكافآت والحوافز','الإجمالي','الاستقطاعات (ثابت + غياب)','الجزاءات','الصافي'].concat(edit?['']:['مصروف']);
  const totals=payTotals(r);
  const body=r.lines.map((l,i)=>{const c=payCalc(l),k=esc(r.id+'|'+l.emp);
    const dedBits=[];
    if((+l.dedFixed||0)>0)dedBits.push('ثابت '+f(l.dedFixed));
    if((+l.absenceDays||0)>0)dedBits.push('غياب '+(+l.absenceDays||0)+' يوم ('+f(l.absenceDed||0)+')');
    if((+l.dedBooked||0)>0)dedBits.push('مسجل بالدفتر '+f(l.dedBooked));
    const dedDetail=dedBits.length?`<small class="mu" title="${esc(dedBits.join(' + '))}">${esc(dedBits.join(' + '))}</small>`:'';
    const seq=`<span class="py-seq"><b>${i+1}</b>${edit?`<input type="checkbox" class="py-del" data-e="${esc(l.emp)}" aria-label="تحديد ${esc(l.name)} للحذف">`:''}</span>`;
    const row=[seq,
      `<span data-py-row="${esc(l.emp)}" data-basic="${+l.basic||0}" data-allow="${c.allow}" data-bonus="${c.bonus}" data-ded="${c.ded}" data-pen="${c.pen}" data-other="${+l.other||0}" data-unpaid="${+l.unpaid||0}" data-adjust="${+l.ledgerAdjustment||0}" data-adv="${+l.advDed||0}">${esc(l.code)}</span>`,
      `<b>${esc(l.name)}</b>`,
      edit?inp('basic',l.basic,l):f(c.basic),
      f(c.allow),f(c.bonus),
      `<span data-py-calc="gross">${f(c.gross)}</span>`,
      `<div>${f(c.ded)}${dedDetail}</div>`,f(c.pen),
      `<b data-py-calc="net">${f(c.net)}</b>`];
    row.push(edit?`<button class="b s r" data-a="pyr" data-i="${k}" aria-label="حذف ${esc(l.name)}">✕</button>`:[c.net < -0.004?'مدين على الموظف':(l.paid?'✔ '+esc(l.payNo||''):'—')]);
    return row;
  });
  const total=[''];
  total.push('<b>الإجمالي العام</b>','',`<b data-py-total="basic">${f(totals.basic)}</b>`,`<b data-py-total="allow">${f(totals.allow)}</b>`,`<b data-py-total="bon">${f(totals.bon)}</b>`,`<b data-py-total="gross">${f(totals.gross)}</b>`,`<b data-py-total="fx">${f(totals.fx)}</b>`,`<b data-py-total="pn">${f(totals.pn)}</b>`,`<b data-py-total="net">${f(totals.net)}</b>`,'');
  body.push(total);
  return `<style>
    #payrun-grid{width:100%;overflow-x:auto}
    #payrun-grid table{width:100%;min-width:1080px;table-layout:fixed;border-collapse:collapse}
    #payrun-grid th,#payrun-grid td{padding:8px 6px;vertical-align:middle;text-align:center;white-space:normal;overflow-wrap:anywhere}
    #payrun-grid th:nth-child(1),#payrun-grid td:nth-child(1){width:62px}
    #payrun-grid th:nth-child(2),#payrun-grid td:nth-child(2){width:88px;white-space:nowrap}
    #payrun-grid th:nth-child(3),#payrun-grid td:nth-child(3){width:180px;text-align:right}
    #payrun-grid th:nth-child(4),#payrun-grid td:nth-child(4){width:112px}
    #payrun-grid th:nth-child(5),#payrun-grid td:nth-child(5){width:92px}
    #payrun-grid th:nth-child(6),#payrun-grid td:nth-child(6){width:116px}
    #payrun-grid th:nth-child(7),#payrun-grid td:nth-child(7){width:100px}
    #payrun-grid th:nth-child(8),#payrun-grid td:nth-child(8){width:150px}
    #payrun-grid th:nth-child(9),#payrun-grid td:nth-child(9){width:90px}
    #payrun-grid th:nth-child(10),#payrun-grid td:nth-child(10){width:100px}
    #payrun-grid th:nth-child(11),#payrun-grid td:nth-child(11){width:72px}
    #payrun-grid .pl{box-sizing:border-box;width:100%;max-width:106px;min-width:72px;text-align:center;margin:0 auto}
    #payrun-grid .py-seq{display:inline-flex;align-items:center;justify-content:center;gap:6px;direction:ltr;white-space:nowrap}
    #payrun-grid .py-del{width:15px;height:15px;margin:0;cursor:pointer}
    #payrun-grid small.mu{display:block;font-size:11px;line-height:1.35;margin-top:3px}
    @media(max-width:700px){#payrun-grid th,#payrun-grid td{padding:6px 4px}}
  </style><div id="payrun-grid">${tbl(hd,body)}</div>`;
};
const updatePayPreview=()=>{const root=$('#mb');if(!root||!root.querySelector('.pl'))return;const marks=Array.from(root.querySelectorAll('[data-py-row]'));if(!marks.length)return;const t={basic:0,allow:0,bon:0,gross:0,fx:0,pn:0,advDed:0,net:0,carry:0};marks.forEach(mark=>{const tr=mark.closest('tr');if(!tr)return;const val=(k,base)=>{const el=tr.querySelector('.pl[data-n="'+k+'"]');return el&&String(el.value).trim()!==''?Math.max(0,+el.value||0):Math.max(0,+base||0)};const basic=val('basic',mark.dataset.basic),allow=Math.max(0,+mark.dataset.allow||0),bonus=Math.max(0,+mark.dataset.bonus||0),ded=Math.max(0,+mark.dataset.ded||0),pen=Math.max(0,+mark.dataset.pen||0),other=Math.max(0,+mark.dataset.other||0),unpaid=Math.max(0,+mark.dataset.unpaid||0),adv=Math.max(0,+mark.dataset.adv||0),gross=r2(basic+allow+bonus),raw=r2(gross-ded-other-pen-unpaid-adv+(+mark.dataset.adjust||0)),net=raw;const put=(k,v)=>{const el=tr.querySelector('[data-py-calc="'+k+'"]');if(el)el.textContent=f(v)};put('gross',gross);put('net',net);t.basic+=basic;t.allow+=allow;t.bon+=bonus;t.gross+=gross;t.fx+=ded+other;t.pn+=pen+unpaid;t.advDed+=adv;t.net+=net;t.carry+=Math.max(0,-raw)});Object.keys(t).forEach(k=>t[k]=r2(t[k]));t.dedTotal=r2(t.fx+t.pn);root.querySelectorAll('[data-py-total]').forEach(el=>{const k=el.getAttribute('data-py-total');if(Object.prototype.hasOwnProperty.call(t,k))el.textContent=f(t[k])});const cw=root.querySelector('[data-py-carry]');if(cw)cw.style.display=t.carry>0.004?'':'none';};
dlg.addEventListener('input',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('pl'))updatePayPreview()});
A.vrn=i=>{const r=HR().runs.find(x=>x.id==i);if(!r)return;const draft=r.st==='مسودة',postingPending=!!r.postPending,editable=draft&&canW()&&!postingPending;
  const acs=((D.acc&&D.acc.payAccts)||[]);
  const totals=payTotals(r);
  const controls=`<div class="full" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;align-items:end"><label>بحث في جميع أعمدة المسير<input id="payrun-search" type="search" placeholder="الكود، الموظف، المبلغ، الحالة..." oninput="PQ(this.value)" style="width:100%"></label><label>البيان<input id="payrun-memo" type="text" maxlength="300" value="${esc(r.memo||'')}" ${editable?'':'readonly'} placeholder="اكتب بيان المسير" style="width:100%"></label></div>`;
  const editNote=postingPending?`<div class="full mu">تم حفظ بيانات الترحيل المحاسبي. المسير في انتظار استكمال إنشاء/تأكيد قيد الاستحقاق وتسوية السلف؛ لا تعدّل المسير أثناء ذلك. اضغط «استكمال الاعتماد».</div>`:'';
  const bulk=editable?`<div class="full"><button class="b r" data-a="pyrm" data-i="${r.id}">حذف الموظفين المحددين</button></div>`:'';
  mdl('مسير '+r.no+' — '+r.period+' — '+(r.date||pEnd(r.period))+' ('+r.st+')',controls+editNote+`<div class="full" style="overflow-x:auto">${runTbl(r,editable)}</div>`+bulk+`<div class="full" id="payrun-summary">إجمالي الرواتب <b data-py-total="gross">${f(totals.gross)}</b> — الاستقطاعات <b data-py-total="fx">${f(totals.fx)}</b> — الجزاءات <b data-py-total="pn">${f(totals.pn)}</b> — الصافي <b data-py-total="net">${f(totals.net)}</b><span data-py-carry style="${totals.carry>0.004?'':'display:none'}"> — عجز مرحّل <b data-py-total="carry">${f(totals.carry)}</b></span></div>`
   +(r.payJes.length?`<div class="full"><b>قيود الصرف:</b> ${r.payJes.map(p=>esc(p.no)+' ('+f(p.amount)+')').join('، ')}</div>`:'')
   +(['معتمد','مدفوع جزئيًا'].includes(r.st)&&canPayHr()?`<div class="full">${sel('الصرف من','acc',acs.map(a=>[a.id,a.code+' · '+a.name+' (رصيد '+f(a.bal)+')']),'')}<button class="b g" data-a="pyp" data-i="${r.id}">صرف الرواتب غير المصروفة</button></div>`:'')
   +'<div class="full" style="display:flex;gap:6px;flex-wrap:wrap">'+(editable?`<button class="b" data-a="pys" data-i="${r.id}">حفظ التعديلات</button><button class="b o" data-a="pyf" data-i="${r.id}">تحديث الأساسي من بطاقة الموظف</button><button class="b o" data-a="pyrf" data-i="${r.id}">تحديث الحركات المفتوحة</button>`:'')+(draft&&isM()?`<button class="b g" data-a="pya" data-i="${r.id}">${postingPending?'استكمال الاعتماد':'اعتماد وترحيل القيد'}</button>`:'')+(isM()&&['مسودة','معتمد'].includes(r.st)&&!postingPending?`<button class="b r" data-a="pyc" data-i="${r.id}">${draft?'حذف المسودة':'إلغاء المسير'}</button>`:'')+((D.user||{}).role==='admin'&&r.st==='معتمد'?`<button class="b o" data-a="pyo" data-i="${r.id}">إعادة فتح للتعديل</button>`:'')+`<button class="b o" data-a="pyx" data-i="${r.id}">طباعة</button></div>`+attBox('PAYRUN',r.id),null);updatePayPreview();attInit&&attInit()};
window.PQ=v=>{const q=String(v||'').trim().toLocaleLowerCase();const grid=$('#payrun-grid');if(!grid)return;grid.querySelectorAll('tbody tr').forEach(tr=>{if((tr.textContent||'').includes('الإجمالي العام')){tr.style.display='';return}const cells=Array.from(tr.cells||[]).map(td=>[td.textContent||'',...Array.from(td.querySelectorAll('input,select,textarea')).map(i=>i.value||'')].join(' '));const hay=cells.join(' ').toLocaleLowerCase();tr.style.display=!q||hay.includes(q)?'':'none'})};
const payMemo=()=>String($('#payrun-memo')?.value||'').trim();
const collect=()=>{const m={};$$('#mb .pl[data-n="basic"]').forEach(e=>{const v=String(e.value??'').trim(),row=(m[e.dataset.e]=m[e.dataset.e]||{emp:e.dataset.e});if(v!=='')row.basic=String(Math.round((+v||0)*100)/100)});return Object.values(m)};
const saveDraftNow=async(r)=>{return await run('savePay',{id:r.id,ver:r.ver,lines:collect(),memo:payMemo()},'تم حفظ التعديلات')};
A.pys=async i=>{const r=HR().runs.find(x=>x.id==i);const j=await run('savePay',{id:i,ver:r.ver,lines:collect(),memo:payMemo()},'تم الحفظ');if(j){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pyr=async k=>{const [i,emp]=String(k).split('|');const r=HR().runs.find(x=>x.id==i);if(!r)return;const l=r.lines.find(x=>x.emp==emp);if(!confirm('حذف '+(l?l.name:'الموظف')+' من هذا المسير؟ (لا يؤثر على بياناته، ولا يعود للمسير إلا بحذف المسودة وإعادة إعدادها)'))return;const ed=collect().filter(x=>x.emp!=emp);const s=await run('savePay',{id:i,ver:r.ver,lines:ed,removed:[emp],memo:payMemo()},'تم حذف الموظف من المسير');if(s){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pyrm=async i=>{const r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;const removed=Array.from($$('#payrun-grid .py-del:checked')).map(x=>x.dataset.e).filter(Boolean);if(!removed.length){toast('حدد موظفًا واحدًا على الأقل للحذف',1);return}const names=removed.map(id=>(r.lines.find(l=>l.emp===id)||{}).name||id);if(!confirm('حذف '+removed.length+' موظفًا من المسير؟\n'+names.join('، ')))return;const remain=collect().filter(x=>removed.indexOf(x.emp)<0);const j=await run('savePay',{id:i,ver:r.ver,lines:remain,removed:removed,memo:payMemo()},'تم حذف الموظفين المحددين');if(j){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pyf=async i=>{let r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;if(!confirm('تحديث الأساسي من بطاقات الموظفين؟ سيُحدَّث الأساسي غير المعدل يدويًا، مع الحفاظ على أي تعديل يدوي للأساسي.'))return;const saved=await saveDraftNow(r);if(!saved)return;r=HR().runs.find(x=>x.id==i);const j=await run('prepPay',{id:i,ver:r.ver},'تم تحديث الأساسي من بطاقات الموظفين');if(j){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pyrf=async i=>{let r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;if(!confirm('إعادة قراءة الحركات المحاسبية المفتوحة حتى تاريخ المسير (البدلات والحوافز والاستقطاعات والجزاءات والسلف) وتحديث أعمدتها الآلية؛ يظل الأساسي المعدل يدويًا محفوظًا.'))return;const saved=await saveDraftNow(r);if(!saved)return;r=HR().runs.find(x=>x.id==i);const j=await run('prepPay',{id:i,ver:r.ver,refreshSources:true},'تم تحديث الحركات المفتوحة');if(j){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pya=async i=>{let r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;if(!confirm((r.postPending?'استكمال اعتماد وترحيل المسير المحفوظ بتاريخ ':'اعتماد وترحيل قيد استحقاق الرواتب بتاريخ ')+(r.date||pEnd(r.period))+'؟'))return;if(!r.postPending){const saved=await saveDraftNow(r);if(!saved)return;r=HR().runs.find(x=>x.id==i)}const j=await run('approvePay',{id:i,ver:r.ver});if(j&&j.wf&&j.wf.pending){dlg.close();return}if(j){dlg.close();toast(j.noPosting?'تم اعتماد المسير؛ لا يلزم قيد إضافي لأن الحركات مثبتة محاسبيًا مسبقًا':('تم اعتماد المسير وترحيل قيد الاستحقاق '+(j.no||'')));setTimeout(()=>A.vrn(i),300)}else{await load(1);const latest=HR().runs.find(x=>x.id==i);if(latest&&(latest.postPending||latest.st!=='مسودة')){dlg.close();setTimeout(()=>A.vrn(i),250)}}};
A.pyp=async i=>{const r=HR().runs.find(x=>x.id==i),acc=$('#mb [name=acc]').value;if(!acc){toast('اختر حساب الصرف',1);return}const j=await run('payPay',{id:i,ver:r.ver,acc},'تم صرف الرواتب');if(j){dlg.close();setTimeout(()=>A.vrn(i),300)}};
A.pyc=i=>{const r=HR().runs.find(x=>x.id==i);if(r.st==='مسودة'){if(confirm('حذف المسودة؟')){dlg.close();run('cancelPay',{id:i,ver:r.ver},'تم الحذف')}return}dlg.close();mdl('إلغاء المسير '+r.no,revFld(i)+fld('السبب','reason','','text','full'),()=>run('cancelPay',{id:i,ver:r.ver,reason:rd().reason,revDate:rd().revDate||undefined},'تم الإلغاء'),'تأكيد')};
A.pyo=i=>{const r=HR().runs.find(x=>x.id==i);dlg.close();mdl('إعادة فتح المسير '+r.no+' للتعديل',`<div class="full mu">لمدير النظام فقط. يُعكس قيد الاعتماد وتُفكّ السلف المخصومة ثم يعود المسير <b>مسودة</b> تعدّله وتعتمده من جديد. لا يُفتح مسير صُرف منه شيء ولا داخل فترة مقفلة.</div>`+revFld(i)+fld('سبب إعادة الفتح (إلزامي)','reason','','text','full'),()=>{const q=rd().reason.trim();if(!q){toast('اكتب السبب',1);return false}return run('cancelPay',{id:i,ver:r.ver,reopen:true,reason:q,revDate:rd().revDate||undefined},'أُعيد المسير مسودة للتعديل').then(z=>z!==false)},'إعادة فتح')};
A.pyx=i=>{const r=HR().runs.find(x=>x.id==i);const totals=payTotals(r);const rows=r.lines.map((l,n)=>{const c=payCalc(l);return [String(n+1),esc(l.code),esc(l.name),f(c.basic),f(c.allow),f(c.bonus),f(c.gross),f(c.ded),f(c.pen),f(c.net)]});rows.push(['','<b>الإجمالي</b>','',f(totals.basic),f(totals.allow),f(totals.bon),f(totals.gross),f(totals.fx),f(totals.pn),f(totals.net)]);docOut(printHead('مسير رواتب '+r.period)+`<p>الرقم: ${esc(r.no)} — تاريخ المسير: ${esc(r.date||pEnd(r.period))} — الحالة: ${esc(r.st)}</p><p><b>البيان:</b> ${esc(r.memo||'—')}</p>`+tbl(['م','الكود','الموظف','الأساسي','البدلات','المكافآت والحوافز','الإجمالي','الاستقطاعات','الجزاءات','الصافي'],rows)+`<div class="sg"><div>أعدّه<br>${esc(r.byName)}</div><div>المراجعة</div><div>اعتماد</div></div>`+printFoot())};
})();
