/* =====================================================================
   الخزينة والأصول الثابتة (تابات داخل الحسابات): تحويلات، شيكات، تسوية بنكية، عهد وسلف، أصول ثابتة
   البيانات تُجلب عند فتح كل تاب وتُمسح بعد أي عملية
   ===================================================================== */
(()=>{
[['c_trn','التحويلات'],['c_chq','الشيكات'],['c_bnk','التسوية البنكية'],['c_adv','العهد والسلف'],['c_fa','الأصول الثابتة']].forEach(x=>NAVX.acc.push(x));
let TS={},LD={},BK={acc:'',stmt:'',asOf:'',rep:null};
const cw=()=>['admin','manager','accountant'].includes((D.acc||{}).role);
const PJ=()=>(D.acc&&D.acc.projects)||[];
const pjl=id=>{const p=PJ().find(x=>x.id==id);return p?p.code+' · '+p.name:'—'};
const EXPA=()=>((D.acc&&D.acc.accounts)||[]).filter(a=>a.type==='expense'&&a.active!==false&&!['INV','AP'].includes(a.sys));
const LQ={};
const need=(k,act,data)=>{
  LQ[k]={act,data,view};
  if(TS[k])return TS[k];
  if(!LD[k]){LD[k]=1;api(act,data||{}).then(j=>{TS[k]=j;LD[k]=0;render()}).catch(e=>{LD[k]=0;TS[k]={err:e.message};render()})}
  return null};
/* تحديث لحظي (index.html: GHB): كل مفتاح محمَّل يُحدَّث إن كانت شاشته معروضة الآن، وإلا يُفرَّغ ليُحمَّل عند الدخول */
(window.GHB=window.GHB||[]).push({on:()=>true,
  get:()=>{const ks=Object.keys(TS).filter(x=>TS[x]&&!TS[x].err);if(!ks.length)return null;const o={};ks.forEach(k=>{if(LQ[k]&&LQ[k].view===view)o[k]=TS[k]});return o},
  fetch:async()=>{const out={},ks=Object.keys(TS).filter(x=>TS[x]&&!TS[x].err&&LQ[x]&&LQ[x].view===view);
    await Promise.all(ks.map(async k=>{try{out[k]=await api(LQ[k].act,LQ[k].data||{})}catch(e){}}));return out},
  set:o=>{let any=false;Object.keys(TS).forEach(k=>{if(LQ[k]&&LQ[k].view===view){if(o[k]){TS[k]=o[k];any=true}}else if(!TS[k]||!TS[k].err)delete TS[k]});if(any)render()},
  clear:()=>{TS={}}});
const loading=k=>'<div class="box mu">جارٍ التحميل…</div>';
const bad=T=>T&&T.err?`<div class="box" style="color:#c0392b">${esc(T.err)} <button class="b s" data-a="f2r">إعادة المحاولة</button></div>`:'';
A.f2r=()=>{TS={};LD={};render()};
const mut=async(a,d,msg)=>{TS={};const j=await run(a,d,msg);TS={};render();return j};
const cn=(L,id)=>{const a=(L||[]).find(x=>x.id==id);return a?esc(a.code+' · '+a.name):'—'};
const csel=(L,n,v,l='الحساب')=>sel(l,n,[['','— اختر —']].concat((L||[]).map(a=>[a.id,a.code+' · '+a.name])),v||'');

/* ---------- التحويلات ---------- */
V.c_trn=()=>{const T=need('trn','listTrn');if(!T)return head('التحويلات بين الحسابات النقدية')+loading();if(T.err)return bad(T);
  return head('التحويلات بين الحسابات النقدية',cw()?'ntr':'','+ تحويل جديد')+`<div class="box">${tbl(['الرقم','التاريخ','من','إلى','المبلغ','البيان','الحالة',''],T.list.map(r=>[esc(r.no),esc(r.date),cn(T.cash,r.from),cn(T.cash,r.to),f(r.amount),esc(r.memo||r.ref),st(r.st),cw()&&r.st==='منفّذ'?btn('xtr',r.id,'إلغاء','r'):'']))}</div><p class="mu">كل تحويل يُرحَّل فورًا بقيد (مدين الوجهة / دائن المصدر) ولا يؤثر على الإيرادات أو المصروفات. الإلغاء بقيد عكسي.</p>`};
A.ntr=()=>{const T=TS.trn;if(!T)return;mdl('تحويل بين حسابين نقديين',csel(T.cash,'from','','من حساب')+csel(T.cash,'to','','إلى حساب')+fld('التاريخ','date',today(),'date')+fld('المبلغ','amount','','number')+fld('مرجع','ref')+fld('بيان','memo','','text','full'),
  async()=>{const o=rd();return mut('saveTransfer',o,'تم التحويل')})};
A.xtr=i=>{if(!TS['trn'])return;const r=TS.trn.list.find(x=>x.id==i);mdl('إلغاء التحويل '+r.no,revFld(i)+fld('سبب الإلغاء','reason','','text','full'),()=>{const o=rd();return mut('cancelTransfer',{id:i,ver:r.ver,reason:o.reason,revDate:o.revDate||undefined},'تم الإلغاء')},'تأكيد الإلغاء')};

/* ---------- الشيكات ---------- */
const CST={'صادر':['محرّر','مسلَّم','مصروف','مرتجع','ملغى'],'وارد':['تحت التحصيل','محصّل','مرتد','ملغى']};
V.c_chq=()=>{const T=need('chq','listChq');if(!T)return head('الشيكات')+loading();if(T.err)return bad(T);
  const open=r=>['محرّر','مسلَّم','تحت التحصيل'].includes(r.st);
  const due=T.list.filter(r=>open(r)&&r.due<=T.today);
  return head('الشيكات',cw()?'ncq':'','+ شيك')+(due.length?`<div class="box" style="background:#fff3e0">⏰ ${due.length} شيك مستحق/متأخر: ${due.map(r=>esc(r.chqNo)).join('، ')}</div>`:'')+`<div class="box">${tbl(['الرقم','النوع','رقم الشيك','البنك','الطرف','المبلغ','التحرير','الاستحقاق','الحالة',''],T.list.map(r=>[esc(r.no),esc(r.dir),esc(r.chqNo),cn(T.cash,r.bank),esc(r.party),f(r.amount),esc(r.issue),`<span style="${open(r)&&r.due<=T.today?'color:#c0392b;font-weight:700':''}">${esc(r.due)}</span>`,st(r.st),cw()?btn('scq',r.id,'الحالة','o')+(r.st===CST[r.dir][0]?btn('ncq',r.id,'تعديل','o')+btn('dcq',r.id,'حذف','r'):''):'']))}</div><p class="mu">سجل متابعة للشيكات الصادرة والواردة؛ لا ينشئ قيودًا تلقائية (يُسجَّل الصرف/التحصيل الفعلي بالسداد أو القيود ثم يُطابَق في التسوية البنكية).</p>`};
A.ncq=i=>{if(!TS['chq'])return;const T=TS.chq,x=i?T.list.find(r=>r.id==i):{dir:'صادر',issue:today(),due:today()};
  mdl(i?'تعديل شيك':'شيك جديد',(i?'':sel('النوع','dir',[['صادر','صادر (ندفعه)'],['وارد','وارد (نستلمه)']],x.dir))+csel(T.cash,'bank',x.bank,'الحساب البنكي')+fld('رقم الشيك','chqNo',x.chqNo)+fld('الطرف (المستفيد/الساحب)','party',x.party)+fld('المبلغ','amount',x.amount,'number')+fld('تاريخ التحرير','issue',x.issue,'date')+fld('تاريخ الاستحقاق','due',x.due,'date')+fld('مرجع','ref',x.ref)+fld('ملاحظات','memo',x.memo,'text','full'),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver;o.dir=x.dir}return mut('saveCheque',o,'تم الحفظ')})};
A.scq=i=>{if(!TS['chq'])return;const r=TS.chq.list.find(x=>x.id==i);mdl('حالة الشيك '+r.chqNo,sel('الحالة','st',CST[r.dir].map(s=>[s,s]),r.st),()=>mut('setCheque',{id:i,ver:r.ver,st:rd().st},'تم'))};
A.dcq=i=>{if(!TS['chq'])return;const r=TS.chq.list.find(x=>x.id==i);if(confirm('حذف الشيك؟'))mut('delCheque',{id:i,ver:r.ver},'تم الحذف')};

/* ---------- التسوية البنكية ---------- */
const bkKey=()=>'bank:'+BK.acc;
V.c_bnk=()=>{const T0=need('bank0','listBank');if(!T0)return head('التسوية البنكية')+loading();if(T0.err)return bad(T0);
  if(!BK.acc){const b=T0.cash.find(c=>/بنك|bank/i.test(c.name))||T0.cash[0];BK.acc=b?b.id:'';BK.asOf=BK.asOf||today()}
  const T=BK.acc?need(bkKey(),'listBank',{acc:BK.acc}):{lines:[],book:[]};if(!T)return head('التسوية البنكية')+loading();if(T.err)return bad(T);
  const um=T.lines.filter(l=>!l.matched),mt=T.lines.filter(l=>l.matched);
  return head('التسوية البنكية')+`<div class="box"><div class="db">${sel('الحساب البنكي','bacc',T0.cash.map(c=>[c.id,c.code+' · '+c.name]),BK.acc)}</div>
${cw()?`<button class="b g" data-a="bimp">استيراد كشف حساب</button> <button class="b" data-a="bauto">مطابقة تلقائية (نفس المبلغ ±3 أيام)</button> <button class="b s r" data-a="bdel">حذف السطور غير المطابقة</button>`:''}</div>
<div class="box"><h3>تقرير التسوية</h3><div class="db" id="brp">${fld('رصيد كشف البنك الختامي','stmt',BK.stmt,'number')}${fld('حتى تاريخ','asOf',BK.asOf||today(),'date')}</div><button class="b" data-a="brep">عرض التقرير</button><div id="brr">${repHtml()}</div></div>
<div class="box"><h3>سطور البنك غير المطابقة (${um.length})</h3>${tbl(['التاريخ','البيان','المرجع','المبلغ',''],um.map(l=>[esc(l.date),esc(l.desc),esc(l.ref),f(l.amount),cw()?btn('bmt',l.id,'مطابقة يدوية','o'):'']))}</div>
<div class="box"><h3>حركات الدفتر غير المطابقة (${T.book.length})</h3>${tbl(['التاريخ','القيد','البيان','المبلغ'],T.book.map(l=>[esc(l.date),esc(l.jeNo),esc(l.memo),f(l.amt)]))}<p class="mu">تظهر هنا حركات الدفتر التي لم تقابلها حركة في الكشف (شيكات لم تُصرف، إيداعات في الطريق…). القيود المعكوسة مع عكسها لا تظهر.</p></div>
<div class="box"><h3>المطابَق (${mt.length})</h3>${tbl(['التاريخ','البيان','المبلغ',''],mt.slice(0,100).map(l=>[esc(l.date),esc(l.desc),f(l.amount),cw()?btn('bun',l.id,'فك المطابقة','o'):'']))}</div>`};
const repHtml=()=>{const r=BK.rep;if(!r)return '<p class="mu">أدخل رصيد الكشف الختامي واضغط «عرض التقرير».</p>';
  return `<table><tbody><tr><td>رصيد الدفتر (${esc(r.acc.name)}) في ${esc(r.asOf)}</td><td>${f(r.book)}</td></tr><tr><td>رصيد كشف البنك</td><td>${f(r.stmt)}</td></tr><tr><td>إيداعات بالدفتر لم تظهر في الكشف (في الطريق)</td><td>${f(r.inTransit)}</td></tr><tr><td>مدفوعات بالدفتر لم تظهر في الكشف (شيكات معلقة)</td><td>${f(r.outstanding)}</td></tr><tr><td>صافي حركات الكشف غير المسجلة بالدفتر</td><td>${f(r.bankOnly)}</td></tr><tr><td><b>الفرق غير المفسَّر</b></td><td><b style="color:${Math.abs(r.diff)<0.005?'var(--ok)':'#c0392b'}">${f(r.diff)} ${Math.abs(r.diff)<0.005?'✔ متطابق':'✘ راجع السطور غير المطابقة'}</b></td></tr></tbody></table>`};
const rerender=()=>{delete TS[bkKey()];render()};
document.addEventListener('change',e=>{if(e.target&&e.target.name==='bacc'){BK.acc=e.target.value;BK.rep=null;render()}});
A.bimp=()=>BK.acc&&mdl('استيراد كشف حساب بنكي',`<div class="full mu">ألصق السطور بصيغة: <b>التاريخ(YYYY-MM-DD),البيان,المبلغ,المرجع</b> — المبلغ موجب للإيداع وسالب للسحب. أو اختر ملف CSV.</div><div class="full"><input type="file" id="bcsv" accept=".csv,.txt"></div><div class="full"><label>السطور</label><textarea name="rows" rows="9" dir="ltr" style="width:100%"></textarea></div>`,async()=>{
  const rows=rd().rows.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>{const p=s.split(/[,;\t]/).map(x=>x.trim());return {date:p[0],desc:p[1]||'',amount:parseFloat((p[2]||'').replace(/[^\d.\-]/g,'')),ref:p[3]||''}}).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date));
  if(!rows.length){toast('لا توجد سطور صالحة (التاريخ أولًا بصيغة YYYY-MM-DD)',1);return false}
  const j=await mut('importBank',{acc:BK.acc,lines:rows});if(j)toast('أُضيف '+j.added+' سطر'+(j.dup?' (مكرر مُتجاهَل: '+j.dup+')':''));return !!j});
dlg.addEventListener('change',e=>{const el=e.target;if(el&&el.id==='bcsv'&&el.files[0]){const r=new FileReader();r.onload=()=>{$('#mb [name=rows]').value=String(r.result)};r.readAsText(el.files[0])}});
A.bauto=async()=>{TS={};const j=await run('matchBank',{auto:true,acc:BK.acc});TS={};render();if(j)toast('طُوبق '+j.matched+' سطر')};
A.bdel=()=>{if(confirm('حذف كل السطور غير المطابقة لهذا الحساب؟'))mut('delBankLines',{acc:BK.acc},'تم الحذف')};
A.bun=i=>mut('unmatchBank',{id:i},'تم فك المطابقة');
A.bmt=i=>{if(!TS[bkKey()])return;const T=TS[bkKey()],l=T.lines.find(x=>x.id==i);
  mdl('مطابقة يدوية: '+l.desc+' ('+f(l.amount)+')',sel('حركة الدفتر','jl',[['','— اختر —']].concat(T.book.map(b=>[b.id,b.date+' · '+b.jeNo+' · '+f(b.amt)+' · '+(b.memo||'')])),'','full')+`<label class="full"><input type="checkbox" name="force" style="width:auto"> السماح باختلاف المبلغ</label>`,()=>{const o=rd(),fc=$('#mb [name=force]').checked;if(!o.jl){toast('اختر حركة',1);return false}return mut('matchBank',{id:i,jl:o.jl,force:fc||undefined},'تمت المطابقة')})};
A.brep=async()=>{const o=rd('#brp');BK.stmt=o.stmt;BK.asOf=o.asOf;try{BK.rep=await api('bankRep',{acc:BK.acc,asOf:o.asOf,stmt:o.stmt});$('#brr').innerHTML=repHtml()}catch(e){toast(e.message,1)}};

/* ---------- العهد والسلف ---------- */
/* العهد التشغيلية على «عهد العاملين»، والسلف/مقدمات الرواتب على «رواتب وأجور العاملين المستحقة».
   الحساب 1415 موقوف ومخفى من دليل الحسابات، وتبقى أرصدته القديمة ظاهرة هنا للتسوية والتدقيق فقط. */
const AKIND=['عهدة','سلفة','عهدة نثرية'];
const accCodeOf=r=>{const AX=((TS.adv||{}).accs)||{},list=(D.acc&&D.acc.accounts)||[],a=r.acc?(list.find(x=>x.id==r.acc)||[AX.legacyLoan,AX.loan,AX.adv].find(x=>x&&x.id==r.acc)):null;if(a)return esc(a.code)+((a.active===false||(AX.legacyLoan&&AX.legacyLoan.id==a.id))?' <small class="mu">(تاريخي موقوف)</small>':'');const c=AX.adv||null;return (c?esc(c.code):'')+(r.kind==='سلفة'?' <small class="mu" title="سجل تاريخي لم يُحفظ له حساب محدد">(سجل قديم)</small>':'')};
V.c_adv=()=>{const T=need('adv','listAdv');if(!T)return head('العهد والسلف')+loading();if(T.err)return bad(T);
  const open=T.list.filter(r=>r.st==='مصروفة'),oc=open.filter(r=>r.kind!=='سلفة'),ol=open.filter(r=>r.kind==='سلفة'),sm=a=>a.reduce((s,r)=>s+r.left,0),sb=a=>(a||[]).reduce((s,r)=>s+r.bal,0);
  const AX=T.accs||{},accL=a=>a?esc(a.code+' · '+a.name):'<span class="mu">لم يُنشأ بعد</span>';
  const ledBox=(title,acc,LG,none,grp,stmtAcc)=>`<div class="box"><h3>${title} <small class="mu">— حساب ${accL(acc)}</small></h3>${LG.length?tbl(['الموظف','رصيد الدفتر','المسجل في السجل','غير مسجل',''],LG.map(r=>[`<a href="#" onclick="A.estm('${esc(r.emp)}',undefined,undefined,'${esc(stmtAcc||r.acc||'ADV')}');return false">${esc(r.code+' · '+r.name)}</a>`,ddl('estmx',r.emp+'|'+(stmtAcc||r.acc||'ADV'),`<b>${f(r.bal)}</b>`,'كشف حساب الموظف'),f(r.reg),Math.abs(r.diff)>0.004?`<b style="color:${r.diff>0?'#b3261e':'#8a6d00'}">${f(r.diff)}</b>`:'—',cw()&&r.diff>0.004?btn('adp',r.emp+'~'+grp,'تسجيل في سجل السلف/العهد','g'):''])):'<span class="mu">لا أرصدة على الموظفين في الدفتر.</span>'}${Math.abs(none||0)>0.004?`<p class="mu"><b style="color:#b3261e">تنبيه: يوجد ${f(none)} مقيّد على هذا الحساب بلا تحديد موظف (حركات تاريخية).</b></p>`:''}</div>`;
  const oldRows=T.ledgerLegacyLoan||[],showOld=oldRows.length>0||Math.abs(T.unassignedLegacyLoan||0)>0.004;
  return head('العهد والسلف',cw()?'nad':'','+ عهدة / سلفة')
    +`<div class="box">العهد التشغيلية المفتوحة: <b>${oc.length}</b> بمتبقٍ <b>${f(sm(oc))}</b> — رصيد دفتر «عهد العاملين»: <b>${f(sb(T.ledger))}</b><br>سلف ومقدمات الرواتب المفتوحة: <b>${ol.length}</b> بمتبقٍ <b>${f(sm(ol))}</b> — الرصيد المدين في «رواتب وأجور العاملين المستحقة»: <b>${f(sb(T.ledgerLoan))}</b></div>`
    +ledBox('أرصدة العهد التشغيلية من دفتر الأستاذ',AX.adv,T.ledger||[],T.unassigned,'C','ADV')
    +ledBox('السلف ومقدمات الرواتب من دفتر الأستاذ',AX.loan,T.ledgerLoan||[],T.unassignedLoan,'L','SAL_PAY')
    +(showOld?ledBox('أرصدة سلف تاريخية على الحساب القديم (للتسوية الانتقالية فقط)',AX.legacyLoan,oldRows,T.unassignedLegacyLoan,'X',AX.legacyLoan&&AX.legacyLoan.id):'')
    +`<p class="mu">الرصيد يُقرأ من دفتر الأستاذ ويشمل القيود اليدوية والتلقائية وسندات الصرف. «غير مسجل» يعني حركة مرتبطة بالموظف لكنها غير مسجلة بعد في سجل السلف/العهد. الحساب الموحد للسلف الجديدة هو «رواتب وأجور العاملين المستحقة»؛ أما الحساب التاريخي فلا تُنشأ عليه حركات جديدة.</p>`
    +`<div class="box">${tbl(['الرقم','النوع','الحساب','المسؤول','التاريخ','المبلغ','المصروف','المردود','المتبقي','الفرع','الغرض','الحالة',''],T.list.map(r=>[esc(r.no),esc(r.kind),accCodeOf(r),`<a href="#" onclick="A.estm('${esc(r.emp)}',undefined,undefined,'${r.kind==='سلفة'?(r.acc||'SAL_PAY'):'ADV'}');return false">${esc(r.empName||r.emp)}</a>`,esc(r.date),f(r.amount),f(r.settled),f(r.returned),f(r.left),esc(r.proj||'—'),esc(r.purpose),st(r.st),!cw()?'':r.st==='مسودة'?btn('nad',r.id,'تعديل','o')+btn('iad',r.id,'صرف','g')+btn('cad',r.id,'حذف','r'):r.st==='مصروفة'?btn('sad',r.id,'تسوية / رد','g')+(r.hist.length?btn('uad',r.id,'عكس آخر تسوية','o'):btn('cad',r.id,'إلغاء','r')):''] ))}</div><p class="mu">صرف العهدة التشغيلية: مدين «عهد العاملين» / دائن الخزينة. صرف سلفة أو مقدم راتب: مدين «رواتب وأجور العاملين المستحقة» / دائن الخزينة. رد السلفة نقدًا: مدين الخزينة / دائن حساب الرواتب المستحقة. تسوية العهدة التشغيلية تكون بالمصروفات والمردود النقدي فقط.</p>`};
A.adp=e=>{if(!TS['adv'])return;const [emp,grp]=String(e).split('~'),loan=grp==='L'||grp==='X',key=grp==='X'?'ledgerLegacyLoan':loan?'ledgerLoan':'ledger',r=((TS.adv[key])||[]).find(x=>x.emp==emp);if(!r)return;
  const accountId=loan?r.acc:'';
  mdl('تسجيل رصيد '+(loan?'سلفة / مقدم راتب':'عهدة تشغيلية')+' من الدفتر — '+r.name,`<div class="full mu">رصيد الدفتر ${f(r.bal)} والمسجل ${f(r.reg)}؛ سيُسجَّل الفرق <b>${f(r.diff)}</b> في السجل دون إنشاء قيد جديد، لأن الأثر المحاسبي قائم بالفعل.</div>`+(loan?'':sel('النوع','kind',['عهدة','عهدة نثرية'].map(k=>[k,k]),'عهدة'))+fld('ملاحظة (اختياري)','purpose','','text','full'),
  ()=>{const o=rd();return mut('adoptAdv',{emp:emp,kind:loan?'سلفة':o.kind,acc:accountId||undefined,purpose:o.purpose},'تم تسجيل الرصيد في سجل العهد والسلف')},'تسجيل')};
A.nad=i=>{if(!TS['adv'])return;const T=TS.adv,x=i?T.list.find(r=>r.id==i):{kind:'عهدة',date:today()};
  mdl(i?'تعديل':'عهدة / سلفة جديدة',sel('النوع','kind',AKIND.map(k=>[k,k]),x.kind)+'<div class="full mu">العهدة والعهدة النثرية تُقيَّدان على «عهد العاملين». السلفة/مقدم الراتب تُقيَّد مدينة على «رواتب وأجور العاملين المستحقة»، وتُسوّى من استحقاق الراتب أو بردها نقدًا.</div>'+sel('الموظف المسؤول','emp',[['','— اختر الموظف —']].concat((D.emps||[]).filter(e=>e.st==='نشط'||e.id==x.emp).map(e=>[e.id,e.code+' · '+e.name])),x.emp||'')+fld('التاريخ','date',x.date,'date')+fld('المبلغ','amount',x.amount,'number')+csel(T.cash,'cash',x.cash,'الصرف من')+psl('الفرع (اختياري)',x.proj)+fld('الغرض','purpose',x.purpose,'text','full'),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver}return mut('saveAdv',o,'تم الحفظ')})};
A.iad=i=>{if(!TS['adv'])return;const r=TS.adv.list.find(x=>x.id==i);if(confirm('صرف '+f(r.amount)+' للعهدة '+r.no+'؟'))mut('issueAdv',{id:i,ver:r.ver},'تم الصرف وترحيل القيد')};
A.cad=i=>{if(!TS['adv'])return;const r=TS.adv.list.find(x=>x.id==i);if(r.st==='مسودة'){if(confirm('حذف المسودة؟'))mut('cancelAdv',{id:i,ver:r.ver},'تم الحذف');return}
  mdl('إلغاء العهدة '+r.no,revFld(i)+fld('السبب','reason','','text','full'),()=>mut('cancelAdv',{id:i,ver:r.ver,reason:rd().reason,revDate:rd().revDate||undefined},'تم الإلغاء'),'تأكيد')};
A.uad=i=>{if(!TS['adv'])return;const r=TS.adv.list.find(x=>x.id==i);mdl('عكس آخر تسوية للعهدة '+r.no,revFld(i)+fld('السبب','reason','','text','full'),()=>mut('undoAdvSettle',{id:i,ver:r.ver,reason:rd().reason,revDate:rd().revDate||undefined},'تم العكس'),'تأكيد')};
A.sad=i=>{if(!TS['adv'])return;const T=TS.adv,r=T.list.find(x=>x.id==i),E=EXPA();
  if(r.kind==='سلفة'){
    mdl('رد سلفة / مقدم راتب '+r.no+' — المتبقي '+f(r.left),'<div class="full mu">لا تُحمَّل السلفة على المصروفات. رد المبلغ نقدًا يُنشئ قيدًا: مدين الخزينة / دائن «رواتب وأجور العاملين المستحقة». ويمكن تسويتها من خلال مسير الرواتب.</div>'+fld('تاريخ الرد','date',today(),'date','full')+fld('المبلغ المردود نقدًا','ret',r.left,'number')+csel(T.cash,'cashIn',r.cash,'يُودَع في'),
      ()=>{const o=rd();return mut('settleAdv',{id:i,ver:r.ver,date:o.date,items:[],returned:o.ret,cashIn:o.cashIn},'تم رد المبلغ وتسوية السلفة')});
    return;
  }
  const row=n=>`<div class="full" style="display:grid;grid-template-columns:2fr 1fr 2fr;gap:6px">${sel('حساب المصروف','a'+n,[['','—']].concat(E.map(a=>[a.id,a.code+' · '+a.name])),'')}${fld('المبلغ','m'+n,'','number')}${fld('بيان','d'+n)}</div>`;
  mdl('تسوية العهدة '+r.no+' — المتبقي '+f(r.left),fld('تاريخ التسوية','date',today(),'date','full')+row(1)+row(2)+row(3)+fld('مبلغ مردود نقدًا','ret','0','number')+csel(T.cash,'cashIn',r.cash,'يُودَع في'),
  ()=>{const o=rd(),items=[1,2,3].filter(n=>o['a'+n]||+o['m'+n]).map(n=>({acc:o['a'+n],amount:o['m'+n],memo:o['d'+n]}));return mut('settleAdv',{id:i,ver:r.ver,date:o.date,items,returned:o.ret,cashIn:o.cashIn},'تمت تسوية العهدة')})};

/* ---------- كشف حساب الموظف (حساب + فترة + رصيد أول المدة وآخر المدة + رصيد بعد كل حركة + طباعة + Excel) ----------
   كشف حركات فقط في جدول واحد على غرار كشف حساب المورد، حسب «الحساب» و«الفترة» المختارين. الافتراضي: حساب «رواتب وأجور مستحقة».
   الرصيد = مدين − دائن: مدين = على الموظف (عهد/سلف لم تُسوَّ)، دائن = مستحق للموظف (رواتب). الحركات الأحدث أولًا، ورصيد أول المدة في أسفل الجدول. */
let EST={id:'',from:'',to:'',acc:'',hideRev:true};
const estSd=v=>`<span style="color:${v>0.004?'var(--ok)':v< -0.004?'#b3261e':'inherit'}">${f(Math.abs(v))} ${v>0.004?'مدين':v< -0.004?'دائن':''}</span>`;
const estSide=v=>v>0.004?'مدين (مستحق على الموظف)':v<-0.004?'دائن (مستحق للموظف)':'متزن';
const estHtml=(j,pr)=>{const E=j.emp,per=(j.from||j.to)?('من '+(j.from||'البداية')+' إلى '+(j.to||'اليوم')):'كل الفترات',revText=j.hideRev?'الحركات المعكوسة مخفية':'الحركات المعكوسة ظاهرة';
  const hd=['التاريخ','رقم القيد','البيان','مرجع الحركة','التفاصيل','مدين','دائن','الرصيد'];
  const summary=Array(hd.length).fill('');summary[0]='<b>الرصيد الختامي</b>';summary[4]='<b>ملخص الفترة</b>';summary[5]=`<b>${f(j.totalDr)}</b>`;summary[6]=`<b>${f(j.totalCr)}</b>`;summary[7]=`<b>${estSd(j.closing)}</b>`;
  const rows=[summary].concat(j.rows.slice().reverse().map(r=>[esc(r.date),r.jeId?`<button type="button" data-a="estje" data-i="${esc(r.jeId)}" style="border:0;background:none;color:var(--link,var(--primary));text-decoration:underline;padding:0;cursor:pointer">${esc(r.no)}</button>`:esc(r.no),esc(r.type),esc(r.ref||'—'),esc(r.memo),r.dr?f(r.dr):'',r.cr?f(r.cr):'',estSd(r.bal)]));
  rows.push(['','','','','<b>رصيد افتتاحي</b>','','',estSd(j.opening)]);
  const footer=`<p><b>إجمالي المدين خلال الفترة:</b> ${f(j.totalDr)} ج.م &nbsp; <b>إجمالي الدائن:</b> ${f(j.totalCr)} ج.م</p><p><b>رصيد أول المدة:</b> ${f(Math.abs(j.opening))} ج.م — ${estSide(j.opening)}</p><p><b>الرصيد الختامي:</b> ${f(Math.abs(j.closing))} ج.م — ${estSide(j.closing)}</p>`;
  const heading=`<p><b>الموظف:</b> ${esc(E.code)} · ${esc(E.name)} &nbsp; <b>الحساب:</b> ${esc(j.accName)} &nbsp; <b>الفترة:</b> ${per} &nbsp; <b>عرض المعكوس:</b> ${revText}</p>`;
  return (pr?printHead('كشف حساب موظف'):'')+heading+tbl(hd,rows)+footer+(pr?printFoot():'');};
const estRead=()=>{const a=$('#m [name=efrom]'),b=$('#m [name=eto]'),c=$('#m [name=eacc]'),h=$('#m [name=ehideRev]');if(a)EST.from=a.value||'';if(b)EST.to=b.value||'';if(c&&c.value)EST.acc=c.value;if(h)EST.hideRev=!!h.checked};
const estShow=async()=>{const j=await api('empStmt',{emp:EST.id,from:EST.from,to:EST.to,acc:EST.acc,hideRev:EST.hideRev});EST.acc=j.acc;const x=$('#estbody');if(x)x.innerHTML=estHtml(j,false);return j};
A.estm=async(id,from,to,acc,hideRev)=>{const t=today();window.EMP_STMT_NAV=null;const mc=$('#mc');if(mc){mc.textContent='إغلاق';mc.onclick=()=>dlg.close()}EST={id:id,from:from===undefined?t.slice(0,4)+'-01-01':(from||''),to:to===undefined?t:(to||''),acc:acc||'',hideRev:hideRev===undefined?true:!!hideRev};
  try{const j=await estShow();
   const aopt=(j.accounts||[]).map(a=>[a.id,a.name]);
   mdl('كشف حساب الموظف: '+j.emp.code+' · '+j.emp.name,`<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','efrom',EST.from,'date')}${fld('إلى تاريخ','eto',EST.to,'date')}${sel('الحساب','eacc',aopt,EST.acc)}<label class="chk" style="white-space:nowrap;margin:0 4px 7px"><input type="checkbox" name="ehideRev"${EST.hideRev?' checked':''} style="width:auto"> إخفاء الحركات المعكوسة</label><button type="button" class="b" data-a="estf">عرض</button><button type="button" class="b o" data-a="estr" data-i="m">هذا الشهر</button><button type="button" class="b o" data-a="estr" data-i="y">هذه السنة</button><button type="button" class="b o" data-a="estr" data-i="a">كل الفترات</button></div><div class="full" id="estbody" style="overflow-x:auto">${estHtml(j,false)}</div><div class="full"><button class="b g" data-a="estp">طباعة</button> <button class="b g" data-a="estx">Excel</button> </div>`,null);return true}catch(e){toast(e.message,1);return false}};
A.estf=async()=>{estRead();try{await estShow()}catch(e){toast(e.message,1)}};
A.estje=async id=>{try{estRead();const parent={id:EST.id,from:EST.from,to:EST.to,acc:EST.acc,hideRev:EST.hideRev};const j=await api('empJE',{emp:EST.id,id:id});if(j&&A.vje){const em=(((D.hr||{}).emps)||[]).find(e=>e.id==parent.id)||{};window.EMP_STMT_NAV={...parent,empName:em.name||'',empCode:em.code||'',jeNo:j.no};await A.vje(j)}}catch(e){toast(e.message,1)}};
A.estback=async()=>{const p=window.EMP_STMT_NAV;if(!p)return;window.EMP_STMT_NAV=null;const ok=await A.estm(p.id,p.from,p.to,p.acc,p.hideRev);if(!ok){window.EMP_STMT_NAV=p;const mc=$('#mc');if(mc){mc.textContent='رجوع لكشف الحساب';mc.onclick=()=>A.estback&&A.estback()}}};
// زر الإغلاق/مفتاح Escape داخل قيد الموظف يعيد إلى كشف الحساب بدل الخروج إلى شاشة الموظفين.
if(!window.__EMP_STMT_CANCEL_HOOK__){dlg.addEventListener('cancel',e=>{if(window.EMP_STMT_NAV&&A.estback){e.preventDefault();A.estback()}});window.__EMP_STMT_CANCEL_HOOK__=true;}
A.estr=async i=>{estRead();const t=today(),p=i==='m'?{from:t.slice(0,8)+'01',to:t}:i==='y'?{from:t.slice(0,4)+'-01-01',to:t}:{from:'',to:''};EST.from=p.from;EST.to=p.to;
  const a=$('#m [name=efrom]'),b=$('#m [name=eto]');if(a)a.value=p.from;if(b)b.value=p.to;try{await estShow()}catch(e){toast(e.message,1)}};
const estOut=async x=>{estRead();try{const j=await api('empStmt',HR.p({emp:EST.id,from:EST.from,to:EST.to,acc:EST.acc,hideRev:EST.hideRev}));docOut(estHtml(j,true),'كشف حساب '+j.emp.name,x?1:0)}catch(e){toast(e.message,1)}};
A.estp=()=>estOut(0);A.estx=()=>estOut(1);

/* ---------- الأصول الثابتة ---------- */
V.c_fa=()=>{const T=need('fa','listAsset');if(!T)return head('الأصول الثابتة')+loading();if(T.err)return bad(T);
  const act=T.list.filter(a=>a.st==='عامل'),c=act.reduce((s,a)=>s+ +a.cost,0),d=act.reduce((s,a)=>s+(+a.accDep||0),0);
  return head('الأصول الثابتة',cw()?'nfa':'','+ أصل')+`<div class="box">عدد الأصول العاملة <b>${act.length}</b> — التكلفة <b>${f(c)}</b> — مجمع الإهلاك <b>${f(d)}</b> — صافي القيمة <b>${f(c-d)}</b></div>
<div class="box">${tbl(['الكود','الأصل','الفئة','الاقتناء','التكلفة','التخريدية','العمر (شهر)','القسط الشهري','المجمع','الصافي','الموقع / الأمين','الفرع','الحالة',''],T.list.map(a=>[esc(a.code),esc(a.name),esc(a.cat),esc(a.acqDate),f(a.cost),f(a.salvage),a.life,f(a.monthly),f(a.accDep),f(a.nbv),esc((a.loc||'—')+' / '+(a.custodian||'—')),esc(a.proj||'—'),st(a.st),!cw()||a.st!=='عامل'?'':btn('nfa',a.id,'تعديل','o')+btn('dfa',a.id,'استبعاد','r')+((a.depTo||a.jeAcq)?'':btn('xfa',a.id,'حذف','r'))]))}</div>
${cw()?`<div class="box"><h3>تشغيل الإهلاك الشهري (قسط ثابت)</h3><div class="db" id="dpf">${fld('عن شهر','period',today().slice(0,7),'month')}</div><button class="b g" data-a="rdp">تشغيل الإهلاك</button><p class="mu">يُحتسب لكل أصل عامل من شهر الاقتناء (شهر الاقتناء بالأيام فقط للأصول المحددة بذلك، وإلا شهر كامل) (أو من بعد آخر إهلاك) حتى الشهر المختار بقيد واحد (مدين مصروف الإهلاك على فرع الأصل / دائن مجمع الإهلاك). لا يتكرر لنفس الأصل والشهر. الاستبعاد يتطلب إهلاكًا حتى الشهر السابق.</p></div>`:''}
<div class="box"><h3>عمليات الإهلاك المنفَّذة</h3>${tbl(['الشهر','الإجمالي',''],T.runs.map(r=>[esc(r.period),f(r.amount),cw()&&r===T.runs[0]?btn('udp',r.period,'عكس','r'):'']))}</div>`};
A.nfa=i=>{if(!TS['fa'])return;const T=TS.fa,x=i?T.list.find(a=>a.id==i):{acqDate:today(),life:60,salvage:0};const lock=i&&x.depTo;
  mdl(i?'تعديل أصل':'أصل جديد',fld('اسم الأصل','name',x.name,'text','full')+fld('الفئة','cat',x.cat)+fld('تاريخ الاقتناء','acqDate',x.acqDate,'date')+fld('التكلفة','cost',x.cost,'number')+fld('القيمة التخريدية','salvage',x.salvage,'number')+fld('العمر الإنتاجي (بالأشهر)','life',x.life,'number')+(lock?'':sel('إهلاك شهر الاقتناء','dep1',[['day','بالأيام (من يوم الاقتناء حتى نهاية الشهر)'],['month','شهر كامل']],i?(x.dep1==='day'?'day':'month'):'day','full'))+fld('الموقع','loc',x.loc)+fld('الأمين / المسؤول','custodian',x.custodian)+psl('الفرع',x.proj)
  +(i?'':sel('الاقتناء','acq',[['existing','موجود بالفعل (لا قيد — يُرحَّل رصيده الافتتاحي بقيد يدوي)'],['cash','شراء نقدي الآن (قيد: مدين الأصول / دائن الخزينة)']],'existing','full')+csel(T.cash,'cash','','حساب السداد (للشراء النقدي)')+fld('مجمع الإهلاك الافتتاحي (للأصول قبل بداية التطبيق)','openDep','0','number'))+fld('ملاحظات','note',x.note,'text','full')+(lock?'<div class="full mu">بدأ الإهلاك: التكلفة والعمر وتاريخ الاقتناء مقفلة.</div>':''),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver}return mut('saveAsset',o,'تم الحفظ')})};
A.xfa=i=>{if(!TS['fa'])return;if(confirm('حذف الأصل؟'))mut('delAsset',{id:i},'تم الحذف')};
A.dfa=i=>{if(!TS['fa'])return;const T=TS.fa,a=T.list.find(x=>x.id==i);mdl('استبعاد '+a.name+' — الصافي '+f(a.nbv),fld('تاريخ الاستبعاد','date',today(),'date')+fld('مبلغ البيع (0 للتخريد)','amount','0','number')+csel(T.cash,'cash','','يُحصَّل في'),()=>{const o=rd();return mut('disposeAsset',{id:i,ver:a.ver,date:o.date,amount:o.amount,cash:o.cash||undefined},'تم الاستبعاد وترحيل القيد')})};
A.rdp=()=>{const p=rd('#dpf').period;if(!p){toast('اختر الشهر',1);return}if(confirm('تشغيل الإهلاك حتى '+p+'؟ سيتم إنشاء قيد مستقل لكل شهر غير مُحمّل، بما في ذلك الأشهر المستقبلية.'))mut('runDep',{period:p}).then(j=>{if(j)toast('تم إنشاء '+(j.runs||1)+' قيد إهلاك بإجمالي '+f(j.total))})};
A.udp=p=>mdl('عكس إهلاك '+p,revFld(p)+fld('السبب','reason','','text','full'),()=>mut('undoDep',{period:p,reason:rd().reason,revDate:rd().revDate||undefined},'تم العكس'),'تأكيد');
})();
