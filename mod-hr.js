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
const bcell=(led,reg)=>{const v=+led||0;return (Math.abs(v)>0.004||Math.abs(+reg||0)>0.004)?`<b data-sv="${v.toFixed(2)}" data-sp="مدين" data-sn="دائن" style="color:${v>0?'var(--ok)':v<0?'#b3261e':'inherit'}">${f(Math.abs(v))}</b>`+(Math.abs(v-(+reg||0))>0.004?` <small class="mu">(مسجل ${f(reg||0)})</small>`:''):'—'};
/* الراتب المستحق (دائن − مدين في حساب رواتب وأجور العاملين المستحقة): موجب = مستحق للموظف، سالب = مدين على الموظف */
const dcell=v=>Math.abs(v||0)<0.005?'—':`<b data-sv="${(+v).toFixed(2)}" data-sp="مستحق للموظف" data-sn="مستحق لنا على الموظف" style="color:${v>0?'#b3261e':'var(--ok)'}">${f(Math.abs(v))}</b> <small class="mu">${v>0?'مستحق للموظف':'مستحق لنا على الموظف'}</small>`;
/* معيار الحالة: النشطون فقط افتراضيًا عند كل دخول؛ «منتهي» = كل من ليس نشطًا */
let EF='on';
const EFT={on:e=>e.st==='نشط',off:e=>e.st!=='نشط',all:()=>true};
const efBar=()=>`<span class="hx-sg hef" role="group" aria-label="حالة الموظف">${[['on','نشط'],['off','منتهي'],['all','الكل']].map(([k,t])=>`<button type="button" data-a="hef" data-i="${k}" aria-pressed="${EF===k}" class="${EF===k?'on':''}">${t} (${HR().emps.filter(EFT[k]).length})</button>`).join('')}</span>`;
A.hef=k=>{if(!EFT[k]||EF===k)return;const s='#v .tb input[placeholder="بحث..."]',q=($(s)||{}).value||'';EF=k;render();const i=$(s);if(q&&i){i.value=q;flt(i)}}; /* نص البحث يبقى عند تبديل الحالة */
RO_OK.push('hef'); /* معيار عرض: متاح أيضًا لمن صلاحيته اطلاع فقط */
V.h_emp=()=>{const L=sortCodesInactiveLast(HR().emps.filter(EFT[EF])),LG=HR().legacy||[];
  const payWarn=(HR().payAccountWarnings||[]).length?`<div class="box" style="border:1px solid #d9a441"><h3>⚠ يلزم فصل حساب الجزاءات عن الاستقطاعات</h3><p class="mu">الحسابات التالية تحمل اسمًا يجمع الجزاءات والاستقطاعات: ${HR().payAccountWarnings.map(esc).join('، ')}. اربط حسابًا مستقلًا بدور «جزاءات وغرامات العاملين» (EMP_PEN)، وحسابًا آخر بدور «استقطاعات الغياب والتأخير للعاملين» (EMP_ABS). يظل حساب «استقطاعات الرواتب» PAYROLL_DED منفصلًا عن الاثنين.</p></div>`:'';
  const lg=LG.length?`<div class="box" style="border:1px solid #d9a441"><h3>⚠ مبالغ قديمة على بطاقات الموظفين</h3><p class="mu">كانت بطاقة الموظف تحمل خانتي «جزاءات واستقطاعات» و«حوافز ومكافآت»، وأُلغيتا. هذه المبالغ لا تدخل المسير تلقائيًا: أدخلها يدويًا في خانتي المكافآت/الجزاءات داخل المسير عند إعداده إن كانت مستحقة، ثم اضغط «تصفير».</p>${tbl(['الموظف','جزاءات','حوافز',''],LG.map(x=>[esc(x.code+' · '+x.name),f(x.pen),f(x.bon),isM()?btn('hlg',x.id,'تصفير','r'):'']))}</div>`:'';
  return head('الموظفون',canW()?'nem':'','+ موظف',efBar())+payWarn+lg+`<div class="box">${tbl(['الكود','الاسم','الوظيفة','الإدارة','التعيين','الفرع الافتراضي'].concat(sal()?['الأساسي','استقطاع ثابت']:[],['عهد تشغيلية (رصيد الدفتر)','ذمم مدينة على الموظف','الراتب المستحق','الحالة','']),L.map(e=>[esc(e.code),`<b>${esc(e.name)}</b>`,esc(e.title),esc(e.dept?dpl(e.dept):''),esc(e.hire),esc(e.proj||'—')].concat(sal()?[f(e.basic),f(e.ded)]:[],[ddl('why',WHY('e',e.id,{a:'ADV'}),bcell(e.led,e.regCust),'الحركات المكوِّنة للرقم'),Math.abs(+e.empAR||0)>0.004?ddl('why',WHY('e',e.id,{a:'EMP_AR'}),bcell(e.empAR,0),'الحركات المكوِّنة للرقم'):'—',ddl('why',WHY('e',e.id,{a:'SAL_PAY'}),dcell(e.salDue),'الحركات المكوِّنة للرقم'),st(e.st),(canW()?btn('nem',e.id,'تعديل','o'):'')+btn('estmh',e.id,'كشف الحساب','g')+(isM()?(e.st==='نشط'?btn('tem',e.id,'إنهاء خدمة','r'):btn('rem',e.id,'إعادة تفعيل','o')):'')])))}</div>
<p class="mu">تُعرض في جدول الموظفين البيانات الأساسية والرصيد الدفتري للعهد والراتب المستحق فقط. تظل حقول الأجر والبدلات والاستقطاع الثابت محفوظة لأنها تدخل في احتساب المسير، كما تظل الحسابات المرتبطة بالحوافز والجزاءات مستخدمة في قراءة الحركات المحاسبية التاريخية والحالية.</p>`};
A.hlg=i=>{const x=(HR().legacy||[]).find(z=>z.id==i);if(x&&confirm('تصفير المبالغ القديمة للموظف '+x.name+'؟ تأكد أنك سجّلتها كحركات فعلية في الدفتر قبل ذلك.'))run('saveEmp',{id:i,ver:x.ver,clearLegacy:true},'تم التصفير')};
A.estmh=i=>A.estm(i);
A.estmx=i=>{const p=String(i||'').split('|');A.estm(p[0],undefined,undefined,p[1]||'')};
A.nem=i=>{const x=i?emO(i):{hire:today(),leaveBal:21,basic:0,allow:0,ded:0};
  mdl(i?'تعديل موظف':'موظف جديد',fld('الاسم','name',x.name,'text','full')+fld('الرقم القومي','nid',x.nid)+fld('الوظيفة','title',x.title)+dsl('الإدارة',x.dept||'','','dept',1)+fld('تاريخ التعيين','hire',x.hire,'date')+psl('الفرع الافتراضي لتحميل الراتب',x.proj)
  +(isM()?fld('الأساسي الشهري','basic',x.basic,'number')+fld('البدلات','allow',x.allow,'number')+fld('استقطاع ثابت (تأمينات/ضرائب)','ded',x.ded,'number')+'<div class="full mu">المسير يقرأ «الأساسي» وحده من البطاقة؛ أما البدلات والاستقطاعات والمكافآت والجزاءات وخصم السلف فتُدخل يدويًا داخل المسير (قيمتا البدلات والاستقطاع هنا للمرجع فقط).</div>':'<div class="full mu">الأجر والبدلات يحددها مدير الموارد البشرية.</div>')
  +fld('رصيد الإجازة السنوية (أيام)','leaveBal',x.leaveBal,'number')+fld('الحساب البنكي/المحفظة','bank',x.bank)+fld('الهاتف','phone',x.phone)+fld('البريد','email',x.email)+fld('ملاحظات','note',x.note,'text','full')+XFH('Employees',x)+(i?attBox('EMP',i):''),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver}if(!isM()){delete o.basic;delete o.allow;delete o.ded;if(i){o.basic=x.basic;o.allow=x.allow;o.ded=x.ded}}return run('saveEmp',o,'تم الحفظ')});if(i)attInit&&attInit()};
A.tem=i=>{const e=emO(i);mdl('إنهاء خدمة '+e.name,fld('تاريخ انتهاء الخدمة','date',today(),'date'),async()=>{const d={id:i,ver:e.ver,date:rd().date,ask:1};let j;
  try{j=await api('termEmp',d);if(j.confirm){if(!confirm(j.confirm))return false;j=await api('termEmp',{...d,ack:true})}}catch(x){toast(x.message,1);return false}
  await load(1);toast('تم إنهاء الخدمة');return j},'تأكيد')};
A.rem=i=>{const e=emO(i);if(confirm('إعادة تفعيل '+e.name+'؟'))run('termEmp',{id:i,ver:e.ver,reactivate:true},'تم')};

/* ---------- الإجازات ---------- */
V.h_lv=()=>{const L=HR().leaves;
  return head('الإجازات',canW()?'nlv':'','+ طلب إجازة')+`<div class="box">${tbl(['الرقم','الموظف','النوع','من','إلى','الأيام','السبب','الحالة',''],L.map(x=>[esc(x.no),esc(emN(x.emp)),esc(x.kind),esc(x.from),esc(x.to),x.days,esc(x.reason),st(x.st),(isM()&&x.st==='معلقة'?btn('lva',x.id,'اعتماد','g')+btn('lvr',x.id,'رفض','r'):'')+(canW()&&['معلقة','معتمدة'].includes(x.st)?btn('lvc',x.id,'إلغاء','r'):'')]))}</div>
<div class="box"><h3>أرصدة الإجازة السنوية (${today().slice(0,4)})</h3>${tbl(['الموظف','الرصيد','المستخدم/المعلق','المتبقي'],HR().emps.filter(e=>e.st==='نشط').map(e=>{const u=L.filter(x=>x.emp===e.id&&x.kind==='سنوية'&&['معلقة','معتمدة'].includes(x.st)&&String(x.from).slice(0,4)===today().slice(0,4)).reduce((s,x)=>s+x.days,0);return[esc(e.code+' · '+e.name),e.leaveBal,u?ddl('lvw',e.id,u,'الإجازات المكوِّنة للرقم'):u,e.leaveBal-u]}))}</div>`};
A.lvw=id=>{const e=HR().emps.find(z=>z.id==id)||{},Y=today().slice(0,4),L=HR().leaves.filter(x=>x.emp==id&&x.kind==='سنوية'&&['معلقة','معتمدة'].includes(x.st)&&String(x.from).slice(0,4)===Y);mdl('إجازات '+(e.name||'')+' السنوية في '+Y,`<div class="full">${tbl(['المرجع','من','إلى','الأيام','الحالة'],L.map(x=>[esc(x.no),esc(x.from),esc(x.to),x.days,st(x.st)]).concat([['<b>الإجمالي</b>','','',`<b>${L.reduce((s,x)=>s+(+x.days||0),0)}</b>`,'']])).replace('<table','<table data-card data-nolg data-notf data-noseq')}</div>`,null)};RO_OK.push('lvw');
A.nlv=()=>mdl('طلب إجازة',sel('الموظف','emp',[['','— اختر —']].concat(HR().emps.filter(e=>e.st==='نشط').map(e=>[e.id,e.code+' · '+e.name])),'','full')+sel('النوع','kind',opt(HR().kinds),'سنوية')+fld('من','from',today(),'date')+fld('إلى','to',today(),'date')+fld('السبب','reason','','text','full'),()=>{const o=rd();if(!o.emp){toast('اختر الموظف',1);return false}return run('saveLeave',o,'تم تسجيل الطلب')});
A.lva=i=>{const x=HR().leaves.find(l=>l.id==i);run('decideLeave',{id:i,ver:x.ver,decision:'معتمدة'},'تم الاعتماد')};
A.lvr=i=>{const x=HR().leaves.find(l=>l.id==i);mdl('رفض الإجازة',fld('السبب','reason','','text','full'),()=>run('decideLeave',{id:i,ver:x.ver,decision:'مرفوضة',reason:rd().reason},'تم الرفض'),'رفض')};
A.lvc=i=>{const x=HR().leaves.find(l=>l.id==i);if(confirm('إلغاء الإجازة؟'))run('cancelLeave',{id:i,ver:x.ver},'تم الإلغاء')};

/* ---------- الرواتب ----------
   «الأساسي» وحده يُقرأ من بطاقة الموظف عند الإعداد (ويقبل التعديل)؛ بقية الخانات (البدلات، المكافآت والحوافز، الاستقطاعات،
   الجزاءات، خصم السلف) تُدخل يدويًا في المسودة. الإجماليات تُحسب فورًا أثناء الكتابة، ويعيد الخادم حسابها عند الحفظ والاعتماد. */
const pEnd=p=>p+'-'+String(new Date(Date.UTC(+p.slice(0,4),+p.slice(5,7),0)).getUTCDate()).padStart(2,'0');
const PYS=['مسودة','معتمد','مدفوع جزئيًا','مدفوع'];
const stClr=s=>({'مسودة':'#8a6d00','معتمد':'#1f4e79','مدفوع جزئيًا':'#b25e09','مدفوع':'#1e7a46','ملغى':'#b3261e'}[s]||'#555');
const stTag=s=>`<span class="st" style="color:${stClr(s)};border-color:${stClr(s)}">${esc(s)}</span>`;
/* حساب موحّد مطابق للخادم (lineCalc_)، ويُستخدم في العرض الفوري وإجماليات المسير والطباعة. */
const payCalc=l=>{const basic=Math.max(0,+l.basic||0),allow=Math.max(0,+l.allow||0),bonus=Math.max(0,+l.bonus||0),gross=r2(basic+allow+bonus),
  ded=r2(Math.max(0,+l.ded||0)+Math.max(0,+l.other||0)+Math.max(0,+l.unpaid||0)),pen=Math.max(0,+l.penAcc||0),adv=Math.max(0,+l.advDed||0),
  net=r2(gross-ded-pen-adv+(+l.ledgerAdjustment||0));
  return{basic,allow,bonus,gross,ded,pen,adv,net,carry:net<0?r2(-net):0}};
const payTotals=r=>{const t={n:0,basic:0,allow:0,bonus:0,gross:0,ded:0,pen:0,adv:0,net:0,carry:0,paid:0,due:0};
  (r.lines||[]).forEach(l=>{const c=payCalc(l);t.n++;['basic','allow','bonus','gross','ded','pen','adv','net','carry'].forEach(k=>{t[k]=r2(t[k]+c[k])});
    if(l.paid&&c.net>0.004&&l.payNo)t.paid=r2(t.paid+c.net)});
  t.due=['معتمد','مدفوع جزئيًا'].includes(r.st)?r2(Math.max(0,t.net-t.paid)):0;return t};
const runPaid=r=>payTotals(r).paid;
const emOf=id=>(HR().emps||[]).find(e=>e.id==id)||{};
const prjOf=id=>{if(!id)return'';const a=(D.projects&&D.projects.length)?D.projects:((D.acc&&D.acc.projects)||[]);return(a.find(p=>p.id==id)||{}).name||''};
let PY={q:'',fb:'',fd:'',fs:''},PYID='',PY_BACK=null;
const pyReset=()=>{PY={q:'',fb:'',fd:'',fs:''}};

/* ===== قائمة المسيرات ===== */
V.h_pay=()=>{const L=HR().runs.slice().sort((a,b)=>String(b.period).localeCompare(String(a.period))||String(b.no).localeCompare(String(a.no)));
  const live=L.filter(r=>r.st!=='ملغى'),A0=live.filter(r=>['معتمد','مدفوع جزئيًا','مدفوع'].includes(r.st));
  const due=A0.reduce((s,r)=>s+payTotals(r).due,0),last=live[0],lt=last?payTotals(last):null;
  const cards=`<div class="cards"><div class="card"><small class="mu">عدد المسيرات</small><div><b>${live.length}</b></div></div>`
   +`<div class="card"><small class="mu">آخر مسير${last?' ('+esc(last.period)+')':''}</small><div><b>${lt?f(lt.net):'—'}</b></div></div>`
   +`<div class="card"><small class="mu">رواتب معتمدة بانتظار الصرف</small><div><b>${f(due)}</b></div></div>`
   +`<div class="card"><small class="mu">مسودات مفتوحة</small><div><b>${live.filter(r=>r.st==='مسودة').length}</b></div></div></div>`;
  return head('مسيرات الرواتب','')+cards+(canW()&&hrole()!=='viewer'?`<div class="box"><div class="db" id="pyf">${fld('تاريخ المسير','date',SH.date,'date')}${fld('البيان','memo',SH.memo||'','text')}</div><button class="b g" data-a="ppp">إعداد المسير</button> <span class="mu">يُملأ «الأساسي» من بطاقة الموظف، أما بقية الخانات فتُدخلها يدويًا داخل المسير.</span></div>`:'')
   +`<div class="box">${tbl(['الرقم','الشهر','تاريخ المسير','البيان','الموظفون','الإجمالي','الاستقطاعات','الصافي','المصروف','المتبقي','الحالة','أعدّه',''],L.map(r=>{const t=payTotals(r);return[esc(r.no),esc(r.period),esc(r.date||pEnd(r.period)),esc(r.memo||'—'),...(w=>[w(String(t.n)),w(f(r.gross)),w(f(r.dedTotal)),w(f(r.net)),w(f(t.paid)),w(f(t.due))])(x=>ddl('vrn',r.id,x,'تفصيل المسير')),stTag(r.st),esc(r.byName),btn('vrn',r.id,'عرض','o')]}))}</div>`};
A.ppp=async()=>{const o=rd('#pyf'),d=o.date;if(!d){toast('اختر تاريخ المسير',1);return}SH.date=d;SH.memo=o.memo||'';const p=d.slice(0,7);const j=await run('prepPay',{period:p,date:d,memo:SH.memo},'تم إعداد المسير');if(j){SH.memo='';setTimeout(()=>A.vrn(j.id),400)}};

/* ===== جدول المسير ===== */
const PYC=[['basic','الأساسي'],['allow','البدلات'],['bonus','المكافآت والحوافز'],['ded','الاستقطاعات'],['pen','الجزاءات'],['adv','خصم السلف']];
const pyMsg=(l,c)=>{const m=[];if(c.carry>0)m.push('عجز مرحّل '+f(c.carry));if((+l.advDed||0)>(+l.advOpen||0)+0.004)m.push('خصم السلف يتجاوز الرصيد المفتوح');return m};
const runTbl=(r,edit)=>{
  const inp=(n,v,l,ph)=>`<input class="pl" data-e="${esc(l.emp)}" data-n="${n}" type="number" inputmode="decimal" min="0" step="any" value="${(+v||0)?(+v):''}" placeholder="${ph||'0'}" aria-label="${esc(l.name)}">`;
  const cols=PYC.map(c=>c[1]);
  const hd=[edit?'<span class="py-seq"><b>م</b><input type="checkbox" class="py-all" title="تحديد الكل (الظاهر)" aria-label="تحديد كل الموظفين"></span>':'م','الكود','الموظف'].concat(cols.slice(0,3),['الإجمالي'],cols.slice(3),['الصافي','ملاحظات',edit?'':'الصرف']);
  const totals=payTotals(r);
  const body=r.lines.map((l,i)=>{const c=payCalc(l),k=esc(r.id+'|'+l.emp),sub=[l.dept,prjOf(l.proj)].filter(Boolean).join(' · ');
    const seq=`<span class="py-seq"><b>${i+1}</b>${edit?`<input type="checkbox" class="py-del" data-e="${esc(l.emp)}" aria-label="تحديد ${esc(l.name)}">`:''}</span>`;
    const advCell=edit?inp('advDed',l.advDed,l)+((+l.advOpen||0)>0?`<small class="mu py-hint">رصيد السلف ${f(l.advOpen)}</small>`:''):f(c.adv);
    const warn=pyMsg(l,c);
    const pay=edit?'':(c.net<=0.004?'<span class="mu">—</span>':l.paid?`<span class="st" style="color:#1e7a46;border-color:#1e7a46">مصروف${l.payNo?' '+esc(l.payNo):''}</span>`:'<span class="st" style="color:#b25e09;border-color:#b25e09">غير مصروف</span>');
    const row=[seq,`<span data-py-row="${esc(l.emp)}" data-allow="${c.allow}" data-bonus="${c.bonus}" data-ded="${c.ded}" data-pen="${c.pen}" data-adv="${c.adv}" data-basic="${c.basic}" data-open="${+l.advOpen||0}">${esc(l.code)}</span>`,
      `<b>${esc(l.name)}</b>${sub?`<small class="mu py-hint">${esc(sub)}</small>`:''}`,
      edit?inp('basic',l.basic,l,'0'):f(c.basic),edit?inp('allow',l.allow,l):f(c.allow),edit?inp('bonus',l.bonus,l):f(c.bonus),
      `<span data-py-calc="gross">${f(c.gross)}</span>`,
      edit?inp('ded',(+l.ded||0)+(+l.other||0)+(+l.unpaid||0),l):f(c.ded),edit?inp('penAcc',l.penAcc,l):f(c.pen),advCell,
      `<b data-py-calc="net" style="${c.net<0?'color:#b3261e':''}">${f(c.net)}</b>${warn.length?`<small class="py-warn" data-py-warn>${esc(warn.join(' — '))}</small>`:'<small class="py-warn" data-py-warn></small>'}`,
      edit?`<input class="pl pl-note" data-e="${esc(l.emp)}" data-n="note" type="text" maxlength="200" value="${esc(l.note||'')}" aria-label="ملاحظات ${esc(l.name)}">`:esc(l.note||''),
      edit?`<button class="b s r" data-a="pyr" data-i="${k}" aria-label="حذف ${esc(l.name)}" title="حذف من المسير">✕</button>`:pay+btn('pysp',r.id+'|'+l.emp,'قسيمة','o')];
    return row});
  const total=['','<b>الإجمالي العام</b>',`<span class="mu">${totals.n} موظف</span>`,`<b data-py-total="basic">${f(totals.basic)}</b>`,`<b data-py-total="allow">${f(totals.allow)}</b>`,`<b data-py-total="bonus">${f(totals.bonus)}</b>`,`<b data-py-total="gross">${f(totals.gross)}</b>`,`<b data-py-total="ded">${f(totals.ded)}</b>`,`<b data-py-total="pen">${f(totals.pen)}</b>`,`<b data-py-total="adv">${f(totals.adv)}</b>`,`<b data-py-total="net">${f(totals.net)}</b>`,'',''];
  body.push(total);
  return `<style>
    #payrun-grid{width:100%;overflow-x:auto}
    #payrun-grid table{width:100%;min-width:1190px;table-layout:fixed;border-collapse:collapse}
    #payrun-grid th,#payrun-grid td{padding:8px 5px;vertical-align:middle;text-align:center;white-space:normal}
    #payrun-grid th:nth-child(1),#payrun-grid td:nth-child(1){width:58px}
    #payrun-grid th:nth-child(2),#payrun-grid td:nth-child(2){width:74px;white-space:nowrap}
    #payrun-grid th:nth-child(3),#payrun-grid td:nth-child(3){width:140px;text-align:right}
    #payrun-grid th:nth-child(4),#payrun-grid td:nth-child(4),#payrun-grid th:nth-child(5),#payrun-grid td:nth-child(5),#payrun-grid th:nth-child(6),#payrun-grid td:nth-child(6){width:88px}
    #payrun-grid th:nth-child(7),#payrun-grid td:nth-child(7){width:86px}
    #payrun-grid th:nth-child(8),#payrun-grid td:nth-child(8),#payrun-grid th:nth-child(9),#payrun-grid td:nth-child(9),#payrun-grid th:nth-child(10),#payrun-grid td:nth-child(10){width:88px}
    #payrun-grid th:nth-child(11),#payrun-grid td:nth-child(11){width:98px}
    #payrun-grid th:nth-child(12),#payrun-grid td:nth-child(12){width:110px}
    #payrun-grid th:nth-child(13),#payrun-grid td:nth-child(13){width:96px}
    #payrun-grid thead th{position:sticky;top:0;z-index:2}
    #payrun-grid .pl{box-sizing:border-box;width:100%;max-width:82px;min-width:60px;text-align:center;margin:0;padding:5px 4px}
    #payrun-grid .pl-note{max-width:none;text-align:right}
    #payrun-grid .py-seq{display:inline-flex;align-items:center;justify-content:center;gap:6px;direction:ltr;white-space:nowrap}
    #payrun-grid .py-del,#payrun-grid .py-all{width:15px;height:15px;margin:0;cursor:pointer}
    #payrun-grid small.mu,#payrun-grid .py-hint{display:block;font-size:11px;line-height:1.35;margin-top:3px;color:var(--m)}
    #payrun-grid .py-warn{display:block;font-size:11px;line-height:1.35;margin-top:3px;color:#b3261e;font-weight:600}
    #payrun-grid tr.py-hit td{background:color-mix(in srgb,var(--a) 14%,transparent)}
    #payrun-grid .pl.bad{border-color:#b3261e;background:color-mix(in srgb,#b3261e 8%,var(--c))}
    #payrun-grid tr.tot td{position:sticky;bottom:0;background:var(--s)}
    .py-steps{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 4px}
    .py-steps span{padding:3px 12px;border-radius:99px;font-size:12px;font-weight:700;border:1px solid var(--l);color:var(--m)}
    .py-steps span.on{background:var(--p);color:#fff;border-color:var(--p)}
    .py-steps span.done{color:var(--ok);border-color:var(--ok)}
    .py-steps i{font-style:normal;color:var(--m)}
    .py-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
    .py-kpi .card small{display:block;color:var(--m);font-size:12px}
    .py-kpi .card b{font-size:17px}
    .py-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    @media(max-width:700px){#payrun-grid th,#payrun-grid td{padding:6px 4px}}
  </style><div id="payrun-grid">${tbl(hd,body)}</div>`;
};
/* تحديث فوري للأرقام أثناء الكتابة (أي عمود)، دون حفظ */
const updatePayPreview=()=>{const root=$('#mb');if(!root||!root.querySelector('.pl'))return;
  const marks=Array.from(root.querySelectorAll('[data-py-row]')),T={basic:0,allow:0,bonus:0,gross:0,ded:0,pen:0,adv:0,net:0};
  marks.forEach(m=>{const tr=m.closest('tr'),emp=m.dataset.pyRow,val=n=>{const e=tr.querySelector('.pl[data-e="'+CSS.escape(emp)+'"][data-n="'+n+'"]');return e?Math.max(0,parseFloat(e.value)||0):0};
    const c=payCalc({basic:val('basic'),allow:val('allow'),bonus:val('bonus'),ded:val('ded'),penAcc:val('penAcc'),advDed:val('advDed')}),open=+m.dataset.open||0;
    const g=tr.querySelector('[data-py-calc="gross"]'),n=tr.querySelector('[data-py-calc="net"]'),w=tr.querySelector('[data-py-warn]');
    if(g)g.textContent=f(c.gross);if(n){n.textContent=f(c.net);n.style.color=c.net<0?'#b3261e':''}
    const bad=c.adv>open+0.004,msgs=[];if(c.carry>0)msgs.push('عجز مرحّل '+f(c.carry));if(bad)msgs.push('خصم السلف يتجاوز الرصيد المفتوح');if(w)w.textContent=msgs.join(' — ');
    const ae=tr.querySelector('.pl[data-n="advDed"]');if(ae)ae.classList.toggle('bad',bad);
    Object.keys(T).forEach(k=>{T[k]=r2(T[k]+(c[k]||0))})});
  Object.keys(T).forEach(k=>{const e=root.querySelector('[data-py-total="'+k+'"]');if(e)e.textContent=f(T[k])});
  const kn=root.querySelector('[data-py-kpi="net"]');if(kn)kn.textContent=f(T.net);const kg=root.querySelector('[data-py-kpi="gross"]');if(kg)kg.textContent=f(T.gross);
  const kd=root.querySelector('[data-py-kpi="ded"]');if(kd)kd.textContent=f(r2(T.ded+T.pen+T.adv))};
dlg.addEventListener('input',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('pl'))updatePayPreview()});

/* ===== نافذة المسير ===== */
const stepper=r=>{const idx=r.st==='ملغى'?-1:Math.max(0,PYS.indexOf(r.st));return `<div class="py-steps">${r.st==='ملغى'?'<span class="on" style="background:#b3261e;border-color:#b3261e">ملغى</span>':['مسودة','معتمد','مدفوع'].map((s,i)=>{const cur=r.st===s||(s==='مدفوع'&&r.st==='مدفوع جزئيًا'),dn=i<(r.st==='مدفوع جزئيًا'?2:idx);return `${i?'<i>›</i>':''}<span class="${cur?'on':dn?'done':''}">${s==='مدفوع'&&r.st==='مدفوع جزئيًا'?'مدفوع جزئيًا':s}</span>`}).join('')}</div>`};
A.vrn=i=>{const r=HR().runs.find(x=>x.id==i);if(!r)return;pyReset();PYID=r.id;PY_BACK=null;window.MDL_TRAIL=null;const draft=r.st==='مسودة',postingPending=!!r.postPending,editable=draft&&canW()&&!postingPending;
  const acs=((D.acc&&D.acc.payAccts)||[]);
  const T=payTotals(r),brs=[...new Set(r.lines.map(l=>l.proj).filter(Boolean))],dps=[...new Set(r.lines.map(l=>l.dept).filter(Boolean))];
  const kpi=`<div class="py-kpi full"><div class="card"><small>الموظفون</small><b>${T.n}</b></div><div class="card"><small>إجمالي الاستحقاق</small><b data-py-kpi="gross">${f(T.gross)}</b></div><div class="card"><small>إجمالي الخصومات</small><b data-py-kpi="ded">${f(r2(T.ded+T.pen+T.adv))}</b></div><div class="card"><small>صافي المسير</small><b data-py-kpi="net">${f(T.net)}</b></div>${draft?'':`<div class="card"><small>المصروف</small><b>${f(T.paid)}</b></div><div class="card"><small>المتبقي للصرف</small><b>${f(T.due)}</b></div>`}</div>`;
  const filt=`<div class="full py-bar"><label style="flex:2;min-width:240px">بحث في كل الأعمدة<input id="payrun-search" type="search" oninput="PQ(this.value)" placeholder="ابحث بالاسم أو الكود أو أي رقم/ملاحظة…" autocomplete="off"></label>`
   +`<label style="flex:2;min-width:240px">البيان<input id="payrun-memo" name="payrun-memo" type="text" maxlength="300" value="${esc(r.memo||'')}" ${editable?'':'readonly'} placeholder="بيان المسير"></label>`
   +(editable?`<label style="min-width:150px">تاريخ المسير<input id="payrun-date" name="payrun-date" type="date" value="${esc(r.date||pEnd(r.period))}" min="${esc(r.period)}-01" max="${esc(pEnd(r.period))}"></label>`:`<label style="min-width:150px">تاريخ المسير<input value="${esc(r.date||pEnd(r.period))}" readonly></label>`)
   +(brs.length>1?`<label style="min-width:150px">الفرع<select id="py-fb" onchange="PQF()"><option value="">كل الفروع</option>${brs.map(b=>`<option value="${esc(b)}">${esc(prjOf(b)||b)}</option>`).join('')}</select></label>`:'')
   +(dps.length>1?`<label style="min-width:150px">الإدارة<select id="py-fd" onchange="PQF()"><option value="">كل الإدارات</option>${dps.map(b=>`<option value="${esc(b)}">${esc(b)}</option>`).join('')}</select></label>`:'')
   +(draft?'':`<label style="min-width:150px">حالة الصرف<select id="py-fs" onchange="PQF()"><option value="">الكل</option><option value="paid">مصروف</option><option value="unpaid">غير مصروف</option></select></label>`)+`<span class="mu" id="py-count"></span></div>`;
  const editNote=postingPending?`<div class="full mu">تم حفظ بيانات الترحيل المحاسبي. المسير في انتظار استكمال الاعتماد؛ اضغط «اعتماد وترحيل» لإتمامه دون تكرار القيد.</div>`:(editable?`<div class="full mu">«الأساسي» وحده يُقرأ من بطاقة الموظف ويمكن تعديله. اكتب بقية القيم يدويًا (البدلات، المكافآت والحوافز، الاستقطاعات، الجزاءات، خصم السلف) — تُحسب الإجماليات فورًا، ويُتحقق عند الحفظ من أن خصم السلف لا يتجاوز رصيد سلفة الموظف المفتوح.</div>`:'');
  const bulk=editable?`<div class="full py-bar"><button class="b r" data-a="pyrm" data-i="${r.id}">حذف الموظفين المحددين</button><button class="b o" data-a="pyadd" data-i="${r.id}">+ إضافة موظف للمسير</button><span class="mu" id="py-sel"></span></div>`:'';
  const je=r.jeId?`<button type="button" class="b s o" data-a="pyje" data-i="${esc(r.jeId)}">قيد الاستحقاق</button>`:'';
  const pj=(r.payJes||[]);
  const payList=pj.length?`<div class="full"><b>قيود الصرف:</b>${tbl(['القيد','التاريخ','المبلغ','الموظفون','الحالة',''],pj.map(p=>[p.jeId?btn('pyje',p.jeId,esc(p.no),'o'):esc(p.no),esc(p.date||''),f(p.amount),String(p.n||''),p.reversed?`<span class="st" style="color:#b3261e;border-color:#b3261e">معكوس</span>`:'<span class="st" style="color:#1e7a46;border-color:#1e7a46">نافذ</span>',(!p.reversed&&isM())?btn('pyu',r.id+'|'+p.no,'عكس الصرف','o'):'']))}</div>`:'';
  const unpaid=r.lines.filter(l=>!l.paid&&payCalc(l).net>0.004);
  const payBox=(['معتمد','مدفوع جزئيًا'].includes(r.st)&&canPayHr()&&unpaid.length)?`<div class="full box" style="margin:0"><b>صرف الرواتب</b><div class="db" style="margin-top:8px">${sel('الصرف من','acc',acs.map(a=>[a.id,a.code+' · '+a.name+balT(a.bal)]),'')}${fld('تاريخ الصرف','paydate',(today()<(r.date||pEnd(r.period))?(r.date||pEnd(r.period)):today()),'date')}</div><div style="max-height:190px;overflow:auto;margin:8px 0"><label class="chk"><input type="checkbox" id="py-payall" checked> <b>تحديد الكل</b> — ${unpaid.length} موظف · ${f(r2(unpaid.reduce((s,l)=>s+payCalc(l).net,0)))}</label>${unpaid.map(l=>`<label class="chk" style="display:flex"><input type="checkbox" class="py-pay" data-e="${esc(l.emp)}" data-net="${payCalc(l).net}" checked> ${esc(l.code)} · ${esc(l.name)} — <b>${f(payCalc(l).net)}</b></label>`).join('')}</div><button class="b g" data-a="pyp" data-i="${r.id}">صرف الرواتب المحددة</button> <span class="mu" id="py-paysum"></span></div>`:'';
  const acts='<div class="full py-bar">'+(editable?`<button class="b" data-a="pys" data-i="${r.id}">حفظ التعديلات</button>`:'')
    +(draft&&isM()&&canW()?`<button class="b g" data-a="pya" data-i="${r.id}">${postingPending?'استكمال اعتماد وترحيل':'اعتماد وترحيل'}</button>`:'')
    +(draft?`<button class="b r" data-a="pyc" data-i="${r.id}">${canW()?'حذف المسودة':'إلغاء'}</button>`:(r.st==='معتمد'&&isM()?`<button class="b r" data-a="pyc" data-i="${r.id}">إلغاء المسير</button>`:''))
    +(r.st==='معتمد'&&canA('h_pay','reopenPay')?`<button class="b o" data-a="pyo" data-i="${r.id}">إعادة فتح للتعديل</button>`:'')
    +`<button class="b o" data-a="pyx" data-i="${r.id}">طباعة المسير</button><button class="b o" data-a="pyxl" data-i="${r.id}">Excel</button><button class="b o" data-a="pysl" data-i="${r.id}">قسائم الرواتب (الكل)</button></div>`;
  mdl('مسير '+r.no+' — '+r.period+' — '+(r.date||pEnd(r.period))+' ('+r.st+')',
    `<div class="full" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${stepper(r)}${je}<span class="mu">أعدّه: ${esc(r.byName||'')}${r.actBy?' · اعتمده: '+esc(r.actBy):''}</span></div>`+kpi+filt+editNote+bulk+`<div class="full">${runTbl(r,editable)}</div>`+payList+payBox+acts+attBox('PAYRUN',r.id),null);
  $$('#payrun-grid tbody tr:last-child').forEach(tr=>tr.classList.add('tot'));
  const all=$('#mb .py-all');if(all)all.onchange=()=>{$$('#mb .py-del').forEach(c=>{if(!c.closest('tr').hidden)c.checked=all.checked});pySel()};
  const pa=$('#py-payall');if(pa)pa.onchange=()=>{$$('#mb .py-pay').forEach(c=>c.checked=pa.checked);pyPaySum()};
  pyPaySum();pySel();updatePayPreview()};
const pySel=()=>{const n=$$('#mb .py-del:checked').length,e=$('#py-sel');if(e)e.textContent=n?('المحدد: '+n+' موظف'):''};
const pyPaySum=()=>{const cs=$$('#mb .py-pay:checked'),e=$('#py-paysum');if(e)e.textContent=cs.length?('المحدد: '+cs.length+' · '+f(r2(cs.reduce((s,c)=>s+(+c.dataset.net||0),0)))):'لم يُحدد أحد'};
dlg.addEventListener('change',e=>{const t=e.target;if(!t||!t.classList)return;if(t.classList.contains('py-del')){pySel()}if(t.classList.contains('py-pay')){pyPayAllSync();pyPaySum()}});
const pyPayAllSync=()=>{const cs=$$('#mb .py-pay'),a=$('#py-payall');if(a)a.checked=cs.length>0&&cs.every(c=>c.checked)};
/* بحث في كل الأعمدة (نصوص الخلايا وقيم خانات الإدخال) مع مرشحات الفرع والإدارة وحالة الصرف */
const pyRowText=tr=>Array.from(tr.cells).map(td=>{const t=td.textContent||'',iv=Array.from(td.querySelectorAll('input:not([type=checkbox])')).map(i=>i.value).join(' ');return t+' '+iv}).join(' ').toLocaleLowerCase();
window.PQ=v=>{PY.q=String(v||'').trim().toLocaleLowerCase();PQF()};
window.PQF=()=>{const grid=$('#payrun-grid');if(!grid)return;
  const fb=($('#py-fb')||{}).value||'',fd=($('#py-fd')||{}).value||'',fs=($('#py-fs')||{}).value||'';const r=HR().runs.find(x=>x.id==PYID);
  let shown=0,total=0;
  grid.querySelectorAll('tbody tr').forEach(tr=>{if(tr.classList.contains('tot'))return;total++;const m=tr.querySelector('[data-py-row]'),emp=m?m.dataset.pyRow:'',ln=r?(r.lines.find(l=>l.emp==emp)||{}):{};
    let ok=!PY.q||pyRowText(tr).includes(PY.q);
    if(ok&&fb)ok=(ln.proj||'')===fb;if(ok&&fd)ok=(ln.dept||'')===fd;
    if(ok&&fs)ok=fs==='paid'?!!ln.paid&&payCalc(ln).net>0.004:(!ln.paid&&payCalc(ln).net>0.004);
    tr.hidden=!ok;tr.classList.toggle('py-hit',ok&&!!PY.q);if(ok)shown++});
  const c=$('#py-count');if(c)c.textContent=(PY.q||fb||fd||fs)?('المعروض '+shown+' من '+total):''};
/* جمع القيم اليدوية من الشاشة: كل خانة قابلة للتعديل تُرسل كما كُتبت (الفارغة = صفر) */
const payMemo=()=>String($('#payrun-memo')?.value||'').trim();
const payDate=()=>String($('#payrun-date')?.value||'').trim();
const collect=()=>{const m={};$$('#mb .pl').forEach(e=>{const emp=e.dataset.e,n=e.dataset.n;if(!emp||!n)return;(m[emp]||(m[emp]={emp}))[n]=n==='note'?e.value:String(e.value??'').trim()});return Object.values(m)};
const saveDraftNow=async(r)=>{const d=payDate();return await run('savePay',{id:r.id,ver:r.ver,lines:collect(),memo:payMemo(),date:d||undefined},'تم حفظ التعديلات')};
A.pys=async i=>{const r=HR().runs.find(x=>x.id==i);const j=await saveDraftNow(r);if(j){dlg.close();setTimeout(()=>A.vrn(i),250)}};
A.pyr=async k=>{const [i,emp]=String(k).split('|');const r=HR().runs.find(x=>x.id==i);if(!r)return;const l=r.lines.find(x=>x.emp==emp);if(!l)return;
  if(r.lines.length<2){toast('لا يمكن حذف كل الموظفين من المسير؛ احذف المسودة بدلًا من ذلك',1);return}
  if(!confirm('حذف '+l.name+' من هذا المسير؟ سيُحفظ المسير بباقي القيم المكتوبة.'))return;
  const j=await run('savePay',{id:i,ver:r.ver,lines:collect().filter(x=>x.emp!==emp),memo:payMemo(),date:payDate()||undefined,removed:[emp]},'تم حذف الموظف من المسير');if(j){dlg.close();setTimeout(()=>A.vrn(i),250)}};
A.pyrm=async i=>{const r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;const removed=Array.from($$('#mb .py-del:checked')).map(c=>c.dataset.e);
  if(!removed.length){toast('حدد موظفًا واحدًا على الأقل',1);return}
  if(removed.length>=r.lines.length){toast('لا يمكن حذف كل الموظفين من المسير؛ احذف المسودة بدلًا من ذلك',1);return}
  if(!confirm('حذف '+removed.length+' موظف من المسير؟ سيُحفظ المسير بباقي القيم المكتوبة.'))return;
  const set=new Set(removed),j=await run('savePay',{id:i,ver:r.ver,lines:collect().filter(x=>!set.has(x.emp)),memo:payMemo(),date:payDate()||undefined,removed},'تم حذف '+removed.length+' موظف من المسير');if(j){dlg.close();setTimeout(()=>A.vrn(i),250)}};
/* إضافة موظف مؤهل غير موجود في المسير */
A.pyadd=i=>{const r=HR().runs.find(x=>x.id==i);if(!r)return;const have=new Set(r.lines.map(l=>l.emp));
  const me=pEnd(r.period),cand=HR().emps.filter(e=>!have.has(e.id)&&e.st==='نشط'&&(!e.hire||e.hire<=me)&&(!e.end||e.end>=r.period+'-01'));
  if(!cand.length){toast('لا يوجد موظفون مؤهلون غير موجودين في المسير',1);return}
  const keep=collect(),memo=payMemo(),date=payDate();
  dlg.close();setTimeout(()=>mdl('إضافة موظف إلى المسير '+r.no,`<div class="full mu">اختر الموظفين المراد إضافتهم؛ يُملأ أساسيهم من البطاقة وتُدخل بقية الخانات بعد الإضافة. تُحفظ القيم التي كتبتها في المسير قبل الإضافة.</div><div class="full" style="max-height:55vh;overflow:auto">${cand.map(e=>`<label class="chk" style="display:flex"><input type="checkbox" class="py-addc" data-e="${esc(e.id)}"> ${esc(e.code)} · ${esc(e.name)}${sal()&&e.basic!=null?' — أساسي '+f(e.basic):''}</label>`).join('')}</div>`,async()=>{const add=$$('#m .py-addc:checked').map(c=>c.dataset.e);if(!add.length){toast('اختر موظفًا واحدًا على الأقل',1);return false}
    const j=await run('savePay',{id:i,ver:HR().runs.find(x=>x.id==i).ver,lines:keep,memo,date:date||undefined,add},'تمت إضافة '+add.length+' موظف');if(j){setTimeout(()=>A.vrn(i),250)}return j!==false&&!!j},'إضافة'),250)};
A.pya=async i=>{let r=HR().runs.find(x=>x.id==i);if(!r||r.st!=='مسودة')return;
  if(!confirm((r.postPending?'استكمال اعتماد وترحيل المسير المحفوظ بتاريخ ':'اعتماد وترحيل قيد استحقاق الرواتب بتاريخ ')+(payDate()||r.date||pEnd(r.period))+'؟'))return;
  if(!r.postPending){const saved=await saveDraftNow(r);if(!saved)return;r=HR().runs.find(x=>x.id==i)}
  const j=await run('approvePay',{id:i,ver:r.ver});
  if(j&&j.wf&&j.wf.pending){dlg.close();return}
  if(j){dlg.close();toast('تم اعتماد المسير وترحيل قيد الاستحقاق '+(j.no||''));setTimeout(()=>A.vrn(i),300)}
  else{await load(1);const latest=HR().runs.find(x=>x.id==i);if(latest&&(latest.postPending||latest.st!=='مسودة')){dlg.close();setTimeout(()=>A.vrn(i),250)}}};
A.pyp=async i=>{const r=HR().runs.find(x=>x.id==i),acc=($('#mb [name=acc]')||{}).value;if(!acc){toast('اختر حساب الصرف',1);return}
  const emps=$$('#mb .py-pay:checked').map(c=>c.dataset.e);if(!emps.length){toast('حدد موظفًا واحدًا على الأقل للصرف',1);return}
  const all=$$('#mb .py-pay').length===emps.length,date=($('#mb [name=paydate]')||{}).value||undefined;
  const body={id:i,ver:r.ver,acc,date,emps:all?undefined:emps};
  let j=await run('payPay',body);
  if(j&&j.needConfirm){if(!confirm(j.warn+'\n\nهل تريد متابعة الصرف رغم ذلك؟'))return;j=await run('payPay',Object.assign({},body,{ver:HR().runs.find(x=>x.id==i).ver,force:true}))}
  if(j&&!j.needConfirm){toast('تم صرف الرواتب'+(j.no?' — القيد '+j.no:''));dlg.close();setTimeout(()=>A.vrn(i),300)}};
/* عكس دفعة صرف */
A.pyu=k=>{const [i,no]=String(k).split('|');const r=HR().runs.find(x=>x.id==i),p=(r.payJes||[]).find(x=>x.no===no);if(!r||!p)return;
  dlg.close();setTimeout(()=>mdl('عكس صرف الرواتب '+no,`<div class="full mu">يُنشأ قيد عكسي لدفعة الصرف ${esc(no)} (${f(p.amount)}) ويعود الموظفون المصروف لهم إلى «غير مصروف».</div>`+fld('تاريخ العكس (إلزامي)','revDate',p.date||today(),'date')+fld('السبب (إلزامي)','reason','','text','full'),async()=>{const o=rd(),q=(o.reason||'').trim();if(!q){toast('اكتب السبب',1);return false}if(!o.revDate){toast('تاريخ العكس إلزامي',1);return false}
    const j=await run('unpayPay',{id:i,ver:HR().runs.find(x=>x.id==i).ver,no,reason:q,revDate:o.revDate},'تم عكس الصرف');if(j)setTimeout(()=>A.vrn(i),300);return j!==false&&!!j},'تأكيد العكس'),250)};
/* فتح قيد من المسير: يظهر في المسار العلوي «… ‹ مسيرات الرواتب ‹ مسير PAY-… ‹ القيد» ويعود الزر والـEscape إلى المسير */
A.pyje=async k=>{const id=PYID,r=HR().runs.find(x=>x.id==id);if(!r||!A.vje)return;window.MDL_TRAIL=[{t:'مسير '+r.no,a:'pyback',i:id}];PY_BACK=id;await A.vje(k);const mc=$('#mc');if(mc&&PY_BACK){mc.textContent='رجوع للمسير';mc.onclick=()=>A.pyback(id)}};
A.pyback=i=>{PY_BACK=null;const mc=$('#mc');if(mc)mc.onclick=()=>dlg.close();A.vrn(i)};
if(!window.__PY_CANCEL_HOOK__){dlg.addEventListener('cancel',e=>{if(PY_BACK){e.preventDefault();A.pyback(PY_BACK)}});window.__PY_CANCEL_HOOK__=true}
A.pyc=i=>{const r=HR().runs.find(x=>x.id==i);if(r.st==='مسودة'){if(confirm('حذف المسودة؟')){dlg.close();run('cancelPay',{id:i,ver:r.ver},'تم الحذف')}return}dlg.close();mdl('إلغاء المسير '+r.no,revFld(i)+fld('السبب','reason','','text','full'),()=>run('cancelPay',{id:i,ver:r.ver,reason:rd().reason,revDate:rd().revDate||undefined},'تم الإلغاء'),'تأكيد')};
A.pyo=i=>{const r=HR().runs.find(x=>x.id==i);dlg.close();mdl('إعادة فتح المسير '+r.no+' للتعديل',`<div class="full mu">لمدير النظام فقط. يُعكس قيد الاعتماد وتُفكّ السلف المخصومة ثم يعود المسير <b>مسودة</b> تعدّله وتعتمده من جديد. لا يُفتح مسير صُرف منه شيء ولا داخل فترة مقفلة.</div>`+revFld(i)+fld('سبب إعادة الفتح (إلزامي)','reason','','text','full'),()=>{const q=rd().reason.trim();if(!q){toast('اكتب السبب',1);return false}return run('cancelPay',{id:i,ver:r.ver,reopen:true,reason:q,revDate:rd().revDate||undefined},'أُعيد المسير مسودة للتعديل').then(z=>z!==false)},'إعادة فتح')};

/* ===== الطباعة والتصدير والقسائم ===== */
const pyRows=r=>{const rows=r.lines.map((l,n)=>{const c=payCalc(l);return[String(n+1),esc(l.code),esc(l.name),f(c.basic),f(c.allow),f(c.bonus),f(c.gross),f(c.ded),f(c.pen),f(c.adv),f(c.net)]});const t=payTotals(r);rows.push(['','<b>الإجمالي</b>','',f(t.basic),f(t.allow),f(t.bonus),f(t.gross),f(t.ded),f(t.pen),f(t.adv),f(t.net)]);return rows};
const pyDoc=r=>printHead('مسير رواتب '+r.period)+`<p>الرقم: ${esc(r.no)} — تاريخ المسير: ${esc(r.date||pEnd(r.period))} — الحالة: ${esc(r.st)}</p><p><b>البيان:</b> ${esc(r.memo||'—')}</p>`+tbl(['م','الكود','الموظف','الأساسي','البدلات','المكافآت والحوافز','الإجمالي','الاستقطاعات','الجزاءات','خصم السلف','الصافي'],pyRows(r))+`<div class="sg"><div>أعدّه<br>${esc(r.byName)}</div><div>المراجعة</div><div>اعتماد${r.actBy?'<br>'+esc(r.actBy):''}</div></div>`+printFoot();
A.pyx=i=>{const r=HR().runs.find(x=>x.id==i);if(r)docOut(pyDoc(r),'مسير رواتب '+r.period,0)};
A.pyxl=i=>{const r=HR().runs.find(x=>x.id==i);if(r)docOut(pyDoc(r),'مسير رواتب '+r.period,1)};
const slip=(r,l)=>{const c=payCalc(l),e=emOf(l.emp),P=(a,b)=>`<p><b>${a}:</b> ${esc(b||'—')}</p>`;
  return `<div style="page-break-after:always">`+printHead('قسيمة راتب — '+r.period)+`<div class="g"><div>${P('الموظف',l.name)}${P('الكود',l.code)}</div><div>${P('الوظيفة',e.title||l.title)}${P('الإدارة',e.dept||l.dept)}</div></div>`
   +tbl(['الاستحقاقات','المبلغ','الاستقطاعات','المبلغ'],[['الأساسي',f(c.basic),'الاستقطاعات',f(c.ded)],['البدلات',f(c.allow),'الجزاءات',f(c.pen)],['المكافآت والحوافز',f(c.bonus),'خصم السلف',f(c.adv)],['<b>إجمالي الاستحقاق</b>','<b>'+f(c.gross)+'</b>','<b>إجمالي الخصومات</b>','<b>'+f(r2(c.ded+c.pen+c.adv))+'</b>']])
   +`<p style="font-size:1.15em"><b>صافي الراتب: ${f(c.net)}</b></p>${l.note?P('ملاحظات',l.note):''}<p>المسير: ${esc(r.no)} — تاريخ المسير: ${esc(r.date||pEnd(r.period))}</p><div class="sg"><div>الموظف<br>التوقيع</div><div>المحاسب</div><div>المدير المالي</div></div>`+printFoot()+`</div>`};
A.pysp=k=>{const [i,emp]=String(k).split('|');const r=HR().runs.find(x=>x.id==i),l=r&&r.lines.find(x=>x.emp==emp);if(l)docOut(slip(r,l),'قسيمة راتب '+l.name,0)};
A.pysl=i=>{const r=HR().runs.find(x=>x.id==i);if(!r)return;docOut(r.lines.map(l=>slip(r,l)).join(''),'قسائم رواتب '+r.period,0)};
})();
