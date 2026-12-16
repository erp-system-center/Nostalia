/* =====================================================================
   mod-mvx.js — شاشات «الحركات» المكوِّنة للأرقام المرتبطة (هايبر لينك)
   عند الضغط على رقم/رصيد مرتبط بعميل أو مورد أو موظف تُفتح شاشة تعرض الحركات التي
   كوّنت هذا الرقم نفسه، وليس كشف الحساب:
       التاريخ | رقم القيد | نوع الحركة | البيان | مدين | دائن | الرصيد
   - الفترة الافتراضية «كل الفترات» حتى يطابق «الرصيد الختامي» الرقم الذي ضُغط عليه.
   - رقم القيد رابط يفتح القيد، و«رجوع» يعود إلى شاشة الحركات كما تركتها (نظام النوافذ المتسلسلة).
   - زر «كشف الحساب» داخل الشاشة يبقى متاحًا لمن يريد الكشف الرسمي.
   الإجراءات: mvc (عميل) · mvs (مورد) · mve (موظف: معرّف|حساب)
   تعتمد على واجهات الخادم الموجودة (custStmt / supStmt / empStmt) دون أي واجهة جديدة.
   ===================================================================== */
(()=>{
'use strict';
const Z=0.004;
let MV={k:'',id:'',acc:'',hl:'',from:'',to:'',j:null};

/* صلاحية رؤية القيد المحاسبي (نفس شرط واجهات القيود في الخادم) */
const canAcc=()=>{const a=D.acc||{};return !!(a.linked&&a.role&&a.role!=='none')};

/* إعداد كل نوع: اسم الواجهة، مفتاح المعرّف، عرض الرصيد (لونه واتجاهه مطابقان لما في الشاشة الأصلية) */
const KD={
  c:{name:'العميل',ttl:'حركات العميل',api:'custStmt',key:'cust',refF:'inv',refL:'فاتورة',
     who:j=>((j.cust&&j.cust.code)?j.cust.code+' · ':'')+((j.cust&&j.cust.name)||''),
     /* رصيد العميل = مدين − دائن (الموجب مدين = مستحق لنا) */
     sd:v=>`<b style="color:${v<-Z?'var(--ok)':v>Z?'#b3261e':'inherit'}">${f(Math.abs(v))}</b>${v>Z?' مدين':v<-Z?' دائن':''}`},
  s:{name:'المورد',ttl:'حركات المورد',api:'supStmt',key:'sup',refF:'po',refL:'أمر توريد',
     who:j=>(j.sup&&j.sup.name)||'',
     /* رصيد المورد = دائن − مدين (الموجب دائن = مستحق له علينا) */
     sd:v=>`<b style="color:${v>Z?'#b3261e':v<-Z?'var(--ok)':'inherit'}">${f(Math.abs(v))}</b>${v>Z?' دائن':v<-Z?' مدين':''}`},
  e:{name:'الموظف',ttl:'حركات الموظف',api:'empStmt',key:'emp',refF:'',refL:'',
     who:j=>((j.emp&&j.emp.code)?j.emp.code+' · ':'')+((j.emp&&j.emp.name)||''),
     /* رصيد حساب الموظف = مدين − دائن */
     sd:v=>`<b style="color:${v>Z?'var(--ok)':v<-Z?'#b3261e':'inherit'}">${f(Math.abs(v))}</b>${v>Z?' مدين':v<-Z?' دائن':''}`}
};

/* تمييز بسيط لسطور فاتورة/أمر توريد معيّن حين يُفتح الرابط من سطره */
if(!document.getElementById('mvx-css')){
  const st=document.createElement('style');st.id='mvx-css';
  st.textContent='.mvh{display:none} tr:has(>td>.mvh) td{background:color-mix(in srgb,var(--a) 18%,transparent)}';
  document.head.appendChild(st);
}

/* رقم القيد: رابط يفتح القيد إن أمكن، وإلا نص */
const jeCell=r=>{
  const no=esc(r.no||'');if(!r.no)return '';
  if(MV.k==='e')return r.jeId?ddl('mvej',MV.id+'|'+r.jeId,no,'فتح القيد'):no;
  return canAcc()?ddl('mvje',r.no,no,'فتح القيد'):no;
};
const amt=v=>(+v>Z?f(v):'');

/* جدول الحركات: الأحدث أولًا، الرصيد الختامي في الأعلى ورصيد أول المدة في الأسفل (كما في «حركات الحساب») */
const table=j=>{
  const K=KD[MV.k],rows=(j.rows||[]).slice().reverse().map(r=>{
    const ref=K.refF?(r[K.refF]||''):'';
    const mark=(MV.hl&&ref&&String(ref)===String(MV.hl))?'<i class="mvh"></i>':'';
    return [mark+esc(r.date||''),jeCell(r),esc(r.type||''),
      esc(r.memo||'')+(ref?` <small class="mu">(${K.refL} ${esc(ref)})</small>`:''),
      amt(r.dr),amt(r.cr),K.sd(+r.bal||0)];
  });
  const opening=+j.opening||0;
  if(!rows.length&&Math.abs(opening)<=Z)
    return '<div class="mu" style="padding:14px">لا توجد حركات'+((MV.from||MV.to)?' في الفترة المحددة':'')+'.</div>';
  const out=[['','','','<b>الرصيد الختامي</b>','','',K.sd(+j.closing||0)]].concat(rows);
  if(MV.from||Math.abs(opening)>Z)out.push(['','','','<b>رصيد أول المدة</b>','','',K.sd(opening)]);
  return tbl(['التاريخ','رقم القيد','نوع الحركة','البيان','مدين','دائن','الرصيد'],out);
};

const summary=j=>{
  const K=KD[MV.k],per=(MV.from||MV.to)?esc((MV.from||'البداية')+' إلى '+(MV.to||'اليوم')):'كل الفترات';
  return `<div class="full mu" id="mvsum">${K.name}: <b>${esc(K.who(j))}</b>${j.accName?' — الحساب: <b>'+esc(j.accName)+'</b>':''} — الفترة: ${per} — ${(j.rows||[]).length} حركة — إجمالي المدين <b>${f(j.totalDr||0)}</b> · إجمالي الدائن <b>${f(j.totalCr||0)}</b></div>`;
};

const toolbar=j=>{
  const accs=j.accounts||[],inList=accs.some(a=>a.id===j.acc);
  const accSel=(MV.k==='e'&&accs.length>1&&inList)?sel('الحساب','mvacc',accs.map(a=>[a.id,a.name]),j.acc):'';
  let stb='';
  if(MV.k==='c')stb=`<button type="button" class="b o" data-a="cst" data-i="${esc(MV.id)}">كشف الحساب</button>`;
  else if(MV.k==='s')stb=`<button type="button" class="b o" data-a="sst" data-i="${esc(MV.id)}">كشف الحساب</button>`;
  else if(inList)stb=`<button type="button" class="b o" data-a="estmx" data-i="${esc(MV.id+'|'+j.acc)}">كشف الحساب</button>`;
  return `<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','mvf',MV.from,'date')}${fld('إلى تاريخ','mvt',MV.to,'date')}${accSel}${HR.box()}<button type="button" class="b" data-a="mvgo">عرض</button><button type="button" class="b o" data-a="mvall">كل الفترات</button>${stb}</div>`;
};

const draw=j=>{
  const K=KD[MV.k];
  mdl(K.ttl+': '+K.who(j),toolbar(j)+summary(j)+`<div class="full" style="overflow-x:auto">${table(j)}</div>`,null);
};

const show=async()=>{
  try{
    const K=KD[MV.k],o={from:MV.from,to:MV.to};
    o[K.key]=MV.id;
    if(MV.k==='e'&&MV.acc)o.acc=MV.acc;
    const j=await api(K.api,HR.p(o));
    if(!j)return;
    MV.j=j;
    if(MV.k==='e'&&j.acc)MV.acc=j.acc;
    draw(j);
  }catch(e){toast(e.message,1)}
};

const open=(k,id,acc,hl)=>{
  if(!id)return;
  MV={k:k,id:String(id),acc:acc||'',hl:hl||'',from:'',to:'',j:null};
  return show();
};

A.mvc=i=>{const p=String(i||'').split('|');return open('c',p[0],'',p[1]||'')};   /* عميل [|رقم فاتورة للتمييز] */
A.mvs=i=>{const p=String(i||'').split('|');return open('s',p[0],'',p[1]||'')};   /* مورد [|رقم أمر توريد للتمييز] */
A.mve=i=>{const p=String(i||'').split('|');return open('e',p[0],p[1]||'','')};   /* موظف | حساب (ADV / SAL_PAY / EMP_AR / معرّف الحساب) */

A.mvgo=()=>{
  const v=n=>(($('#m [name='+n+']'))||{}).value||'';
  MV.from=v('mvf');MV.to=v('mvt');
  const a=$('#m [name=mvacc]');if(a&&a.value)MV.acc=a.value;
  return show();
};
A.mvall=()=>{MV.from='';MV.to='';return show()};

/* فتح قيد من شاشة حركات عميل/مورد: من القائمة المحمّلة، وإلا بالبحث عنه بالرقم (قد يكون خارج آخر 300 قيد) */
A.mvje=async no=>{
  no=String(no||'');
  try{
    const loc=((D.acc&&D.acc.je)||[]).find(x=>String(x.no)===no);
    if(loc){if(A.vje2)A.vje2(loc.id);else A.vje(loc.id);return}
    const r=await api('listJE',{q:no});
    const j=((r&&r.list)||[]).find(x=>String(x.no)===no);
    if(!j){toast('تعذّر العثور على القيد '+no,1);return}
    await A.vje(j);
  }catch(e){toast(e.message,1)}
};

/* فتح قيد من شاشة حركات موظف: عرض مقيَّد بسطور الموظف (نفس واجهة كشف الموظف) ويعود «رجوع» إلى الحركات */
A.mvej=async i=>{
  const p=String(i||'').split('|'),emp=p[0],id=p[1];
  if(!emp||!id)return;
  try{
    const j=await api('empJE',{emp:emp,id:id});
    if(!j)return;
    const row=(MV.j&&MV.k==='e'&&MV.id===emp?(MV.j.rows||[]):[]).find(r=>String(r.jeId)===String(id))||{};
    const lines=(j.lines||[]).map(l=>[esc(l.accName||'حساب غير معروف'),l.dr?f(l.dr):'',l.cr?f(l.cr):'',esc(l.memo||'')]);
    mdl('القيد '+j.no,
      kv('الرقم',j.no)+kv('النوع',row.type||'')+kv('الحالة',j.st||'')+kv('التاريخ',j.date||'')+kv('أعدّه',j.byName||'')
      +`<div class="full"><label>البيان</label>${esc(j.memo||'')}</div><div class="full" style="overflow-x:auto">${tbl(['الحساب','مدين','دائن','البيان'],lines)}</div>`,null);
  }catch(e){toast(e.message,1)}
};
})();
