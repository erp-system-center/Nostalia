/* =====================================================================
   الخزينة والأصول الثابتة (تابات داخل الحسابات): تحويلات، شيكات، تسوية بنكية، عهد وسلف، أصول ثابتة
   البيانات تُجلب عند فتح كل تاب وتُمسح بعد أي عملية
   ===================================================================== */
(()=>{
[['c_trn','التحويلات'],['c_chq','الشيكات'],['c_bnk','التسوية البنكية'],['c_adv','السلف'],['c_fa','الأصول الثابتة']].forEach(x=>NAVX.acc.push(x));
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
const loading=k=>'<div class="box ldbx"><span>جارٍ التحميل…</span></div>';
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

/* ---------- السلف ----------
   المصدر الوحيد هو كشف حساب الموظف على «رواتب وأجور العاملين المستحقة»: كل سلفة تظهر مهما كان مستندها (سلفة، سند، قيد، فاتورة آجلة)،
   وما سدّدها (مسير، رد نقدي، قيد) يُخصم منها تلقائيًا. لا يوجد «غير مسجل»: الرقم هنا هو رقم الكشف. العهد النقدية لها شاشاتها (mod-custody.js). */
let LF='open';
const LT={ADV:'سلفة',PAYV:'سند صرف',MAN:'قيد يومية',SINV:'فاتورة مبيعات آجلة',PAYP:'زيادة في صرف الراتب',PAYR:'خصومات تزيد على الراتب',LNC:'رصيد من الحساب القديم'},lt=t=>LT[t]||(window.JTN?JTN(t):t);
const lDays=d=>Math.max(0,Math.round((Date.parse(today())-Date.parse(d))/864e5)),dy=n=>n===0?'اليوم':'منذ '+(n===1?'يوم':n===2?'يومين':n+(n%100>=3&&n%100<=10?' أيام':n%100>=11?' يومًا':' يوم'));
const lnO=i=>((TS.adv||{}).loans||[]).find(x=>x.je+'~'+x.emp===i),lnE=id=>((TS.adv||{}).emps||[]).find(x=>x.emp==id)||{};
const lnS=x=>x.left<=0.004?'مسددة':x.paid>0.004?'مسددة جزئيًا':'مفتوحة';
V.c_adv=()=>{const T=need('adv','listAdv');if(!T)return head('السلف')+loading();if(T.err)return bad(T);
  if(!T.loans)return head('السلف')+'<div class="box mu">شاشة السلف الجديدة تحتاج نشر ملفات Apps Script المرفقة معها كإصدار جديد.</div>';
  const why=(k,id,o,t,tip)=>ddl('why',WHY(k,id,o),t,tip||'الحركات المكوِّنة للرقم'),E=T.emps.filter(e=>e.bal>0.004),old=T.legacy,opn=T.loans.filter(x=>x.left>0.004),dn=T.loans.filter(x=>x.left<=0.004),L=LF==='open'?opn:LF==='done'?dn:T.loans,dsum=T.drafts.reduce((s,r)=>s+(+r.amount||0),0);
  const act=x=>{const i=x.je+'~'+x.emp;let b='';if(x.left>0.004)b+=x.inv?btn('refx',x.no,'فتح الفاتورة','o'):cw()?btn('sad',i,'رد نقدي','g'):'';if(cw()&&x.undo)b+=btn('uad',i,'عكس آخر رد','o');if(cw()&&x.id&&!(x.paid>0.004)&&!x.h)b+=btn('cad',x.id,'إلغاء','r');return b};
  return head('السلف ومقدمات الرواتب',cw()?'nad':'','+ سلفة')
   +`<div class="cards"><div class="card"><div class="mu">المفتوح على الموظفين</div><b>${T.open>0.004?why('e','*',{p:'pos',a:'SAL_PAY'},f(T.open)):f(0)}</b></div><div class="card"><div class="mu">موظفون عليهم سلف</div><b>${T.n}</b></div><div class="card"><div class="mu">منها أقدم من 90 يومًا</div><b>${f(T.old90)}</b></div><div class="card"><div class="mu">مسودات بانتظار الصرف</div><b>${T.drafts.length}</b>${T.drafts.length?`<small class="mu">بقيمة ${f(dsum)}</small>`:''}</div></div>`
   +(old&&old.rows.length?`<div class="box ln-old"><div><h3>أرصدة على حساب السلف القديم ${esc(old.acc.code)}: ${f(old.total)}</h3><p>هذا حساب موقوف لا يدخل في كشوف الموظفين ولا في أرقام هذه الشاشة، وعليه ${old.rows.length===1?'رصيد واحد':old.rows.length===2?'رصيدان':old.rows.length+(old.rows.length<=10?' أرصدة':' رصيدًا')} من قبل توحيد السلف. اقفله مرة واحدة: تحدد لكل موظف هل السلفة تُنقل إلى كشفه، أم أن كشفه مضبوط والرصيد القديم يُقفل دون أن يتأثر.</p></div>${old.mgr&&canA('c_adv','loanOldClose')?btn('lox','','مراجعة وإقفال','g'):'<span class="mu">الإقفال من صلاحية مدير الحسابات.</span>'}</div>`:'')
   +(T.drafts.length?`<div class="box"><h3>مسودات بانتظار الصرف</h3>${tbl(['الرقم','الموظف','التاريخ','المبلغ','الصرف من','الغرض',''],T.drafts.map(r=>[esc(r.no),esc(r.empName),esc(r.date),`<b>${f(r.amount)}</b>`,esc(cn(T.cash,r.cash)),esc(r.purpose||'—'),cw()?btn('iad',r.id,'صرف','g')+btn('nad',r.id,'تعديل','o')+btn('cad',r.id,'حذف','r'):'']))}</div>`:'')
   +`<div class="box"><h3>الموظفون الذين عليهم رصيد</h3>${tbl(['الموظف','الرصيد المفتوح','عدد السلف','أقدم سلفة','آخر سداد',''],E.map(e=>[esc(e.code+' · '+e.name)+(e.st&&e.st!=='نشط'?` <small class="warn">${esc(e.st)}</small>`:''),why('e',e.emp,{a:'SAL_PAY'},`<b>${f(e.bal)}</b>`),e.n,e.first?`${esc(e.first)} <small class="mu">${dy(lDays(e.first))}</small>`:'—',esc(e.last||'—'),btn('estmx',e.emp+'|SAL_PAY','كشف الحساب','o')]))}<p class="mu">الرصيد هو نفسه الرصيد المدين في كشف حساب الموظف على «${esc(T.acc?T.acc.name:'رواتب وأجور العاملين المستحقة')}». من له راتب مستحق يغطي سلفته لا يظهر هنا.</p>${Math.abs(T.none||0)>0.004?`<p class="warn">يوجد ${why('e','-',{a:'SAL_PAY'},f(Math.abs(T.none)))} على حساب الرواتب المستحقة بلا موظف محدد. افتح حركاته وحدد الموظف في القيد.</p>`:''}</div>`
   +`<div class="box"><div class="ln-t"><h3>السلف وما سُدد منها</h3><span class="nw-s" role="group" aria-label="حالة السلفة">${[['open','مفتوحة',opn.length],['done','مسددة',dn.length],['all','الكل',T.loans.length]].map(x=>`<button type="button" data-a="lnf" data-i="${x[0]}" aria-pressed="${LF===x[0]}" class="${LF===x[0]?'on':''}">${x[1]} (${x[2]})</button>`).join('')}</span></div>${tbl(['المرجع','النوع','الموظف','التاريخ','المبلغ','المسدد','المتبقي','البيان','الحالة',''],L.map(x=>{const e=lnE(x.emp),k={a:x.je};if(x.k&&!String(x.k).includes('|'))k.b=x.k;
     return[`<a class="dd" data-a="refx" data-i="${esc(x.no)}" title="فتح المستند">${esc(x.no)}</a>`,esc(lt(x.t)),esc((e.code?e.code+' · ':'')+(e.name||'')),esc(x.d),ddl('refx',x.jeNo,f(x.v),'فتح قيد السلفة'),x.paid>0.004?why('l',x.emp,k,f(x.paid),'ما سدّد هذه السلفة'):'—',x.left>0.004?`<b>${f(x.left)}</b>`:'—',esc(x.m||'—'),st(lnS(x)),act(x)]}))}${T.more&&LF!=='open'?`<p class="mu">تظهر أحدث 400 سلفة مسددة، وأقدم منها ${T.more} في كشوف الموظفين.</p>`:''}</div>`
   +(old&&old.done&&!old.rows.length?`<p class="mu">أُقفل حساب السلف القديم بالقيد ${esc(old.done.no)} بتاريخ ${esc(old.done.date)}. ${old.mgr&&canA('c_adv','loanOldUndo')?btn('lou',old.done.id,'تراجع عن الإقفال','o'):''}</p>`:'')};
A.lnf=k=>{LF=k;render()};RO_OK.push('lnf','refx','estmx');
A.nad=i=>{if(!TS['adv'])return;const T=TS.adv,x=i?T.drafts.find(r=>r.id==i):{kind:'سلفة',date:today()};if(!x)return;
  mdl(i?'تعديل سلفة':'سلفة جديدة',sel('الموظف','emp',[['','— اختر الموظف —']].concat((D.emps||[]).filter(e=>e.st==='نشط'||e.id==x.emp).map(e=>[e.id,e.code+' · '+e.name])),x.emp||'','full')+'<div class="full mu" id="lnh" hidden></div>'+fld('التاريخ','date',x.date,'date')+fld('المبلغ','amount',x.amount,'number')+csel(T.cash,'cash',x.cash,'الصرف من')+psl('الفرع (اختياري)',x.proj)+fld('الغرض','purpose',x.purpose,'text','full')+'<p class="full mu">تُقيَّد على الموظف في كشف حسابه، وتُسدَّد من مسير الرواتب أو بردها نقدًا.</p>',
  ()=>{const o=rd();if(!o.emp){toast('اختر الموظف',1);return false}if(!(+o.amount>0)){toast('أدخل مبلغًا أكبر من صفر',1);return false}o.kind='سلفة';if(i){o.id=i;o.ver=x.ver}return mut('saveAdv',o,'تم الحفظ')});
  const E=T.emps,s=$('#m [name=emp]'),h=()=>{const e=$('#lnh'),z=E.find(q=>q.emp==s.value);if(!e)return;e.hidden=!s.value;e.innerHTML=!s.value?'':z&&z.bal>0.004?`عليه الآن <b>${f(z.bal)}</b> في ${z.n===1?'سلفة واحدة':z.n===2?'سلفتين':z.n+' سلف'} مفتوحة.`:z&&z.bal<-0.004?`لا سلف عليه، وله <b>${f(-z.bal)}</b> رواتب مستحقة لم تُصرف.`:'لا سلف مفتوحة عليه.'};if(s){s.addEventListener('change',h);h()}};
A.iad=i=>{if(!TS['adv'])return;const r=TS.adv.drafts.find(x=>x.id==i);if(r&&confirm('صرف '+f(r.amount)+' إلى '+r.empName+'؟'))mut('issueAdv',{id:i,ver:r.ver},'تم الصرف وترحيل القيد')};
A.cad=i=>{if(!TS['adv'])return;const r=TS.adv.drafts.find(x=>x.id==i);if(r){if(confirm('حذف المسودة '+r.no+'؟'))mut('cancelAdv',{id:i,ver:r.ver},'تم الحذف');return}
  const x=TS.adv.loans.find(q=>q.id==i);if(!x)return;mdl('إلغاء السلفة '+x.no,'<p class="full mu">يُعكس قيد الصرف ويعود المبلغ إلى الخزينة.</p>'+revFld(x.d)+fld('السبب','reason','','text','full'),()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return mut('cancelAdv',{id:i,ver:x.ver,reason:o.reason,revDate:o.revDate||undefined},'تم الإلغاء')},'تأكيد')};
A.uad=i=>{const x=lnO(i);if(!x||!x.undo)return;const n=x.undo;mdl('عكس آخر رد للسلفة '+x.no,`<p class="full mu">يُعكس القيد ${esc(n.no)} ويعود المبلغ على الموظف.</p>`+revFld(n.je||x.d)+fld('السبب','reason','','text','full'),()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return mut('undoAdvSettle',Object.assign(n.je?{je:n.je}:{id:n.id,ver:n.ver},{reason:o.reason,revDate:o.revDate||undefined}),'تم العكس')},'تأكيد')};
A.sad=i=>{const x=lnO(i);if(!x)return;const T=TS.adv,e=lnE(x.emp);
  mdl('رد نقدي: '+(e.name||'')+' — '+x.no,`<p class="full mu">المتبقي على هذه السلفة <b>${f(x.left)}</b>. القيد: مدين الخزينة / دائن حساب الموظف.</p>`+fld('المبلغ المردود','ret',x.left,'number')+fld('تاريخ الرد','date',today(),'date')+csel(T.cash,'cashIn',x.cash||'','يُودَع في','full'),
   ()=>{const o=rd();if(!(+o.ret>0)){toast('أدخل مبلغًا أكبر من صفر',1);return false}if(!o.cashIn){toast('اختر الخزينة أو البنك',1);return false}return mut('settleAdv',Object.assign(x.id?{id:x.id,ver:x.ver,items:[]}:{emp:x.emp,je:x.je,k:x.k},{date:o.date,returned:+o.ret,cashIn:o.cashIn}),'تم تسجيل الرد')})};
/* إقفال الحساب القديم: قرار واحد لكل موظف مع أثره على كشفه قبل الحفظ */
A.lox=()=>{const O=(TS.adv||{}).legacy;if(!O||!O.rows.length)return;const accs=((D.acc||{}).accounts||[]).filter(a=>a.active&&!a.cash&&['equity','expense','revenue'].includes(a.type)&&!a.sys||a.id===O.eq),bv=v=>Math.abs(v)<0.005?'0.00':f(Math.abs(v))+` <small class="mu">${v>0?'عليه':'له'}</small>`;
  const es=[['','— صاحب المبلغ —']].concat((D.emps||[]).map(e=>[e.id,e.code+' · '+e.name]));
  mdl('إقفال حساب السلف القديم '+O.acc.code,`<div class="full ln-w"><p><b>نقل إلى كشف الموظف:</b> السلفة حقيقية ولم تُسجَّل في كشفه، فتظهر فيه بعد الإقفال.</p><p><b>إقفال بلا أثر على الكشف:</b> كشف الموظف مضبوط، والرصيد القديم مكرر أو سُوّي من قبل. يُقفل على الحساب الذي تختاره هنا.</p></div>`
   +fld('تاريخ القيد','date',today(),'date')+sel('حساب الإقفال بلا أثر','acc',[['','— اختر الحساب —']].concat(accs.map(a=>[a.id,a.code+' · '+a.name])),O.eq||'')+fld('ملاحظة (اختياري)','note','')
   +`<div class="full ln-q"><span>لكل الموظفين:</span><button type="button" class="b s o" data-a="loq" data-i="sal">نقل إلى الكشف</button><button type="button" class="b s o" data-a="loq" data-i="acc">إقفال بلا أثر</button></div>`
   +`<div class="full" style="overflow-x:auto">${tbl(['الموظف','على الحساب القديم','كشفه الآن','القرار','كشفه بعد الإقفال'],O.rows.map(r=>[esc((r.code?r.code+' · ':'')+r.name)+(r.emp==='-'?`<div hidden data-as>${sel('','as',es,'')}</div>`:''),ddl('why',WHY('e',r.emp,{a:O.acc.id}),bv(r.v)),r.emp==='-'?'—':ddl('why',WHY('e',r.emp,{a:'SAL_PAY'}),bv(r.stm)),`<select class="lod" data-e="${esc(r.emp)}" aria-label="قرار ${esc(r.name)}"><option value="">— اختر —</option><option value="sal">نقل إلى كشف الموظف</option><option value="acc">إقفال بلا أثر على الكشف</option></select>`,'<span class="loa">—</span>'])).replace('<table','<table data-card data-nolg data-notf data-noseq id="lot"')}</div>`,
   ()=>{const o=rd(),R=$$('#lot .lod').map(s=>({s,r:O.rows.find(q=>q.emp===s.dataset.e)})).filter(x=>x.s.value);if(!R.length){toast('اختر القرار لموظف واحد على الأقل',1);return false}if(R.some(x=>x.s.value==='acc')&&!o.acc){toast('اختر حساب الإقفال',1);return false}
    const as=($('#lot [name=as]')||{}).value||'';if(R.some(x=>x.r.emp==='-'&&x.s.value==='sal')&&!as){toast('اختر الموظف صاحب المبلغ',1);return false}
    const n=R.length,left=O.rows.length-n;if(!confirm(`إقفال ${n} من ${O.rows.length}`+(left?`، ويبقى ${left} لوقت لاحق`:'')+'؟'))return false;
    return mut('loanOldClose',{date:o.date,note:o.note,rows:R.map(x=>({emp:x.r.emp,v:x.r.v,to:x.s.value==='sal'?'sal':o.acc,as:x.r.emp==='-'?as:undefined}))},'تم إقفال الأرصدة القديمة')},'إقفال');
  const sy=()=>$$('#lot .lod').forEach(s=>{const r=O.rows.find(q=>q.emp===s.dataset.e),c=s.closest('tr').querySelector('.loa'),d=s.closest('tr').querySelector('[data-as]');if(d)d.hidden=s.value!=='sal';c.innerHTML=!s.value||r.emp==='-'?'—':s.value==='sal'?`<b>${bv(Math.round((r.stm+r.v)*100)/100)}</b>`:bv(r.stm)+' <small class="mu">كما هو</small>'});
  $('#lot').addEventListener('change',sy);A.loq=v=>{$$('#lot .lod').forEach(s=>{if(v==='sal'&&s.dataset.e==='-')return;s.value=v});sy()}};
A.lou=id=>mdl('التراجع عن إقفال الحساب القديم','<p class="full mu">تُعكس قيود الإقفال وتعود الأرصدة على الحساب القديم كما كانت.</p>'+revFld((TS.adv.legacy.done||{}).date)+fld('السبب','reason','','text','full'),()=>{const o=rd();if(!o.reason.trim()){toast('اكتب السبب',1);return false}return mut('loanOldUndo',{id,reason:o.reason,revDate:o.revDate||undefined},'تم التراجع')},'تأكيد');
{const s=document.createElement('style');s.textContent=`.box.ln-old{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;background:var(--sun2,#fff4cf)}.ln-old>div{flex:1 1 420px}.ln-old h3{margin:0 0 4px}.ln-old p{margin:0;max-width:78ch;line-height:1.8}.ln-t{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.ln-t h3{margin:0}.ln-t .nw-s{display:inline-flex;gap:2px;padding:3px;border-radius:var(--rb);background:var(--s)}.ln-w p{margin:0 0 6px;line-height:1.8;max-width:80ch}.ln-q{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--m)}#lot td{vertical-align:middle}#lot .lod{min-width:210px}`;document.head.appendChild(s)}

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
  +(i?'':sel('الاقتناء','acq',[['existing','موجود بالفعل (لا قيد — يُرحَّل رصيده الافتتاحي بقيد يدوي)'],['cash','شراء نقدي الآن (قيد: مدين الأصول / دائن الخزينة)']],'existing','full')+csel(T.cash,'cash','','حساب السداد (للشراء النقدي)')+fld('مجمع الإهلاك الافتتاحي (للأصول قبل بداية التطبيق)','openDep','0','number'))+fld('ملاحظات','note',x.note,'text','full')+XFH('Assets',x)+(lock?'<div class="full mu">بدأ الإهلاك: التكلفة والعمر وتاريخ الاقتناء مقفلة.</div>':''),
  ()=>{const o=rd();if(i){o.id=i;o.ver=x.ver}return mut('saveAsset',o,'تم الحفظ')})};
A.xfa=i=>{if(!TS['fa'])return;if(confirm('حذف الأصل؟'))mut('delAsset',{id:i},'تم الحذف')};
A.dfa=i=>{if(!TS['fa'])return;const T=TS.fa,a=T.list.find(x=>x.id==i);mdl('استبعاد '+a.name+' — الصافي '+f(a.nbv),fld('تاريخ الاستبعاد','date',today(),'date')+fld('مبلغ البيع (0 للتخريد)','amount','0','number')+csel(T.cash,'cash','','يُحصَّل في'),()=>{const o=rd();return mut('disposeAsset',{id:i,ver:a.ver,date:o.date,amount:o.amount,cash:o.cash||undefined},'تم الاستبعاد وترحيل القيد')})};
A.rdp=()=>{const p=rd('#dpf').period;if(!p){toast('اختر الشهر',1);return}if(confirm('تشغيل الإهلاك حتى '+p+'؟ سيتم إنشاء قيد مستقل لكل شهر غير مُحمّل، بما في ذلك الأشهر المستقبلية.'))mut('runDep',{period:p}).then(j=>{if(j)toast('تم إنشاء '+(j.runs||1)+' قيد إهلاك بإجمالي '+f(j.total))})};
A.udp=p=>mdl('عكس إهلاك '+p,revFld(p)+fld('السبب','reason','','text','full'),()=>mut('undoDep',{period:p,reason:rd().reason,revDate:rd().revDate||undefined},'تم العكس'),'تأكيد');
})();
