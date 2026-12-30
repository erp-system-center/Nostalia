/* =====================================================================
   مديول المبيعات: لوحة التحكم، العملاء (وكشف الحساب)، فواتير المبيعات والتحصيل، التقارير (تحليل المبيعات متعدد الأبعاد من حسابات المبيعات في الدفتر + أعمار الديون)
   ===================================================================== */
(()=>{
const SL=()=>D.sal||{custs:[],sinv:[],rcts:[],items:[],whs:[],stock:{},cash:[],revs:[],projects:[],pkgs:[],ords:[]};
const role=()=>SL().role;
const canW=()=>['admin','officer','manager'].includes(role());
const isMgr=()=>['admin','manager'].includes(role());
const COL={'مسودة':'#c77a00','مرحّل':'#1d5fa8','مقبوض':'var(--ok)','مقبوض جزئيًا':'#8a6d00','ملغي':'#777'};
const bd=s=>`<span class="st" style="background:${COL[s]||'#777'};color:#fff">${esc(s)}</span>`;
let DM=null,DMT=0;
const dimsLoad=async()=>{if(DM&&Date.now()-DMT<60000)return;DMT=Date.now();try{DM=await api('invDims')}catch(e){DM=DM||{}}};
/* تحديث لحظي (index.html: GHB): أبعاد النماذج تُحدَّث وقت فتح نموذج، وإلا تُفرَّغ */
(window.GHB=window.GHB||[]).push({on:()=>!!document.getElementById('m')&&document.getElementById('m').open,get:()=>DM,fetch:()=>api('invDims'),set:j=>{DM=j;DMT=Date.now()},clear:()=>{DMT=0}});
const P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'';
const noLink=t=>head(t)+'<div class="box mu">الربط المحاسبي غير مُفعَّل؛ يفعّله مدير النظام من مديول الحسابات.</div>';
MODS.sal={title:'المبيعات',has:()=>D.user.mods.sal&&D.sal,nav:()=>[['s_dash','لوحة التحكم'],['s_cus','العملاء'],['s_ord','طلبات المناسبات'],['s_pkg','باقات المنيو'],['s_inv','فواتير المبيعات'],['s_rep','التقارير']]};
/* ================= العملاء ================= */
let CS={};
V.s_cus=()=>{
  if(!SL().linked)return noLink('العملاء');
  const L=sortCodesInactiveLast(SL().custs),tot=L.reduce((s,c)=>s+c.bal,0);
  return head('العملاء',canW()?'ncu':'','+ عميل')
   +`<div class="cards"><div class="card"><div class="mu">عدد العملاء</div><b>${L.length}</b></div><div class="card"><div class="mu">إجمالي المستحق على العملاء</div><b>${f(tot)}</b></div></div>`
   +`<div class="box">${tbl(['الكود','العميل','الهاتف','الرقم الضريبي','حد الائتمان','الرصيد (مدين)','الحالة',''],L.map(c=>[esc(c.code),esc(c.name),esc(c.phone),esc(c.tax),c.credit?f(c.credit):'—',ddl('mvc',c.id,`<b style="color:${c.bal< -0.004?'var(--ok)':c.bal>0.004?'#b3261e':'inherit'}">${f(Math.abs(c.bal))}</b>`,'عرض حركات العميل'),c.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',btn('cst',c.id,'كشف حساب','g')+(canW()?btn('ncu',c.id,'تعديل','o'):'')+(isMgr()?btn('dcu',c.id,'حذف','r'):'')]))}</div>`};
A.dcu=i=>{const x=SL().custs.find(c=>c.id==i);if(x&&confirm('حذف العميل «'+x.name+'»؟ (لا يُحذف إن كانت عليه فواتير أو طلبات؛ أوقفه بدل الحذف)'))run('delCust',{id:i},'تم حذف العميل')};
A.ncu=i=>{const x=i?SL().custs.find(c=>c.id==i):{active:true};
  mdl(i?'تعديل عميل '+x.code:'عميل جديد',fld('اسم العميل','name',x.name||'','text','full')+fld('الهاتف','phone',x.phone||'')+fld('البريد','email',x.email||'')+fld('العنوان','addr',x.addr||'','text','full')+fld('الرقم الضريبي','tax',x.tax||'')+fld('حد الائتمان (0 = بلا حد)','credit',x.credit||0,'number')+sel('قائمة الأسعار','pl',[['','— القائمة الافتراضية —']].concat((SL().pls||[]).filter(p=>p.active||p.id===x.pl).map(p=>[p.id,p.code+' · '+p.name])),x.pl||'')+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):'')+fld('ملاحظات','note',x.note||'','ta','full')+XFH('Customers',x),
   ()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم العميل',1);return false}return run('saveCust',{...o,id:i||undefined,ver:x.ver},'تم حفظ العميل').then(r=>r!==false)})};
const csSd=v=>`<span style="color:${v< -0.004?'var(--ok)':v>0.004?'#b3261e':'inherit'}">${f(Math.abs(v))} ${v>0.004?'مدين':v< -0.004?'دائن':''}</span>`;
const csHtml=(j,pr)=>(pr?printHead('كشف حساب عميل'):'')+`<div class="g"><div>${P('العميل',j.cust.code+' · '+j.cust.name)+P('الهاتف',j.cust.phone)+P('الرقم الضريبي',j.cust.tax)}</div><div>${P('الفترة',(j.from||j.to)?('من '+(j.from||'البداية')+' إلى '+(j.to||'اليوم')):'كل الفترات')+P('تاريخ الإصدار',j.generated)}</div></div>`
  +tbl(['التاريخ','رقم القيد','النوع','الفاتورة','البيان','مدين','دائن','الرصيد'],[['','','','','<b>الرصيد الختامي (وإجمالي الحركات)</b>','<b>'+f(j.totalDr)+'</b>','<b>'+f(j.totalCr)+'</b>','<b>'+csSd(j.closing)+'</b>']].concat(j.rows.slice().reverse().map(r=>[esc(r.date),(!pr&&window.JELINK)?window.JELINK(r.no):esc(r.no),esc(r.type),esc(r.inv),esc(r.memo),r.dr>0.004?f(r.dr):'',r.cr>0.004?f(r.cr):'',csSd(r.bal)])).concat([['','','','','<b>رصيد أول المدة</b>','','',csSd(j.opening)]]))+`<p>الرصيد الختامي: <b>${csSd(j.closing)}</b> ج.م — ${j.closing>0.004?'مدين (مستحق لنا)':j.closing<-0.004?'دائن (مستحق للعميل)':'لا رصيد'}</p>`+(pr?printFoot():'');
const csShow=async()=>{const j=await api('custStmt',HR.p({cust:CS.id,from:CS.from,to:CS.to}));CS.res=j;const b=$('#csbody');if(b)b.innerHTML=csHtml(j,false);return j};
A.cst=async i=>{const t=today();CS={id:i,from:t.slice(0,4)+'-01-01',to:t,res:null};
  try{const j=await csShow();mdl('كشف حساب العميل: '+j.cust.name,`<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','sfrom',CS.from,'date')}${fld('إلى تاريخ','sto',CS.to,'date')}${HR.box()}<button type="button" class="b" data-a="cstf">عرض الفترة</button><button type="button" class="b o" data-a="cstm" data-i="a">كل الفترات</button></div><div class="full" id="csbody" style="overflow-x:auto">${csHtml(j,false)}</div><div class="full"><button class="b g" data-a="cstp">طباعة</button> <button class="b g" data-a="cstx">Excel</button></div>`,null)}catch(e){toast(e.message,1)}};
A.cstf=async()=>{CS.from=($('#m [name=sfrom]')||{}).value||'';CS.to=($('#m [name=sto]')||{}).value||'';try{await csShow()}catch(e){toast(e.message,1)}};
A.cstm=async()=>{CS.from='';CS.to='';const a=$('#m [name=sfrom]'),b=$('#m [name=sto]');if(a)a.value='';if(b)b.value='';try{await csShow()}catch(e){toast(e.message,1)}};
const csOut=async x=>{if(!CS.res)return;try{const j=await api('custStmt',HR.p({cust:CS.id,from:CS.from,to:CS.to}));docOut(csHtml(j,true),'كشف حساب '+j.cust.name,x)}catch(e){toast(e.message,1)}};
A.cstp=()=>csOut(0);A.cstx=()=>csOut(1);
A.aar=async()=>{try{const j=await api('arAging',{});
  mdl('أعمار الديون على العملاء',tbl(['0–30 يوم','31–60','61–90','أكثر من 90','الإجمالي'],[j.buckets.map(f).concat([f(j.total)])])+`<div class="full" style="overflow-x:auto">${tbl(['العميل','الفاتورة','التاريخ','الاستحقاق','العمر (يوم)','المتبقي'],j.rows.map(r=>[esc(r.custName),esc(r.no),esc(r.date),esc(r.due)||'—',r.age,f(r.o)]))}</div>`,null)}catch(e){toast(e.message,1)}};

/* ================= فواتير المبيعات ================= */
const SS={q:'',st:'مسودة'}; /* الحالة الافتراضية للقائمة: مسودة (يمكن اختيار «كل الحالات») */
const sfind=i=>SL().sinv.find(x=>x.id==i);
const sDiscAmt=l=>l&&l.discAmt!=null?(+l.discAmt||0):r2((+l.g||(+l.q||0)*(+l.p||0))*(+l.disc||0)/100); // توافق عرض خصومات الفواتير القديمة
const custN=id=>(SL().custs.find(c=>c.id==id)||{}).name||'';
V.s_inv=()=>{
  if(!SL().linked)return noLink('فواتير المبيعات');
  const q=SS.q.trim(),L=SL().sinv.filter(x=>(!SS.st||x.st===SS.st)&&(!q||(x.no+(x.partyName||x.custName||'')).includes(q)));
  const me=D.user.username,open=SL().sinv.filter(x=>['مرحّل','مقبوض جزئيًا'].includes(x.st)).reduce((s,x)=>s+Math.max(0,x.total-x.paid-(x.auto||0)-(x.returned||0)),0);
  const bkOk=x=>canW()&&x.st==='مسودة'&&(x.by===me||isMgr());
   const acts=x=>{let b=btn('vsi',x.id,'عرض / طباعة','o');
    if(canW()&&x.st==='مسودة'&&(x.by===me||isMgr()))b+=btn('nsi',x.id,'تعديل','o')+btn('psi',x.id,'ترحيل','g')+btn('dsi',x.id,'حذف','r');
    if(canW()&&['مرحّل','مقبوض جزئيًا'].includes(x.st)&&r2(x.total-x.paid-(x.auto||0)-(x.returned||0))>0.004)b+=btn('rsi',x.id,'تحصيل','g');
    if(canA('s_inv','reopenSinv')&&['مرحّل','مقبوض','مقبوض جزئيًا'].includes(x.st))b+=btn('rosi',x.id,'إعادة فتح للتعديل','o');
    if(isMgr()&&['مرحّل','مقبوض','مقبوض جزئيًا'].includes(x.st))b+=btn('csi',x.id,'إلغاء','r');
    return b};
  return head('فواتير المبيعات',canW()?'nsi':'','+ فاتورة مبيعات',(canW()?bkBar('si'):'')+`<select onchange="siF('st',this.value)"><option value="">كل الحالات</option>${['مسودة','مرحّل','مقبوض جزئيًا','مقبوض','ملغي'].map(s=>`<option${SS.st===s?' selected':''}>${s}</option>`).join('')}</select>`)
   +`<div class="cards"><div class="card"><div class="mu">مبيعات بانتظار التحصيل</div><b>${f(open)}</b></div><div class="card"><div class="mu">مسودات</div><b>${SL().sinv.filter(x=>x.st==='مسودة').length}</b></div></div>`
   +`<div class="box">${tbl((canW()?[bkHead('si')]:[]).concat(['الرقم','التاريخ','الطرف','الإجمالي','المحصَّل','المتبقي','الحالة','']),L.map(x=>(canW()?[bkOk(x)?bkCell('si',x.id):'']:[]).concat([esc(x.no)+(x.cashAcc?' <span class="st">نقدي</span>':''),esc(x.date),esc(x.partyName||x.custName),f(x.total),(x.cust&&x.st!=='مسودة')?ddl('mvc',x.cust+'|'+x.no,f(x.paid),'عرض حركات العميل'):f(x.paid),(x.cust&&x.st!=='مسودة')?ddl('mvc',x.cust+'|'+x.no,f(Math.max(0,r2(x.total-x.paid-(x.auto||0)-(x.returned||0)))),'عرض حركات العميل'):f(Math.max(0,r2(x.total-x.paid-(x.auto||0)-(x.returned||0)))),bd(x.st)+(x.auto?'<br><small class="mu">مسوّى بسند/قيد: '+f(x.auto)+'</small>':''),acts(x)])))}</div>
   <p class="mu">الترحيل الآجل: مدين حساب الطرف المحدد ← دائن إيراد المبيعات + ضريبة المخرجات. وللأصناف المخزنية: مدين تكلفة البضاعة المباعة ← دائن المخزون (بمتوسط التكلفة) مع خصم الكمية من المخزن.</p>`;
};
window.siF=(k,v)=>{SS[k]=v;render()};
bkReg('si',{act:'postSinv',label:'ترحيل المحدد',nm:id=>(sfind(id)||{}).no||id,pay:id=>{const x=sfind(id);return x&&x.st==='مسودة'?{id,ver:x.ver}:null}});
const catOf=n=>((D.svc||{}).cats||[]).find(c=>c.active&&c.name===n);
const revNm=id=>{const a=((D.svc||{}).revAccs||[]).find(z=>z.id==id);return a?a.code+' · '+a.name:''};
const revLabel=it=>{if(!it)return '';if(it.revAcc&&revNm(it.revAcc))return revNm(it.revAcc);const c=catOf(it.cat);if(c&&c.revAcc&&revNm(c.revAcc))return revNm(c.revAcc)+' (من التصنيف)';return 'إيرادات المبيعات (افتراضي)'};
/* ---- قائمة الأسعار في الفاتورة: قائمة العميل ← الافتراضية ← سعر الصنف المسجل ---- */
const plAll=()=>SL().pls||[],plLive=(p,d)=>p.active&&(!p.start||d>=p.start)&&(!p.end||d<=p.end);
const plCur=()=>{const e=$('#m [name=pl]');return e&&e.value?plAll().find(p=>p.id===e.value)||null:null};
const plPrice=id=>{const p=plCur();return p&&p.lines[id]!==undefined?p.lines[id]:null};
const plAuto=(type,party,date)=>{const c=type==='cust'?(SL().custs||[]).find(z=>z.id===party):null,L=plAll().filter(p=>plLive(p,date));return ((c&&c.pl&&L.find(p=>p.id===c.pl))||L.find(p=>p.def)||{}).id||''};
const plOpts=(cur,date)=>[['','— بدون قائمة (سعر الصنف المسجل) —']].concat(plAll().filter(p=>p.id===cur||plLive(p,date)).map(p=>[p.id,p.code+' · '+p.name+(p.def?' (الافتراضية)':'')]));
const defPrice=id=>{const l=plPrice(id);return l!==null?l:+((SL().items.find(z=>z.id==id)||{}).price)||0};
const avgSell=id=>((SL().avgS||{})[id]||[])[0]||0;
/* إعادة تسعير البنود: كل بند لم يُكتب سعره يدويًا يأخذ سعر القائمة الجديدة */
const plReprice=()=>{let n=0;$$('#sil tbody tr').forEach(r=>{const s=r.querySelector('.di');if(!s||!s.value)return;const p=r.querySelector('.dp');if(p.dataset.man)return;const v=r2(defPrice(s.value)*auOf(r).af);if(v>0&&+p.value!==v){p.value=v;n++}});return n};
const plTouch={man:false}; // هل اختار المستخدم القائمة بنفسه في هذه النافذة
const plSync=()=>{const m=$('#m'),e=m&&m.querySelector('[name=pl]');if(!e)return;const g=k=>(m.querySelector('[name='+k+']')||{}).value||'',d=g('date')||today();
  const want=plTouch.man&&plAll().some(p=>p.id===e.value&&plLive(p,d))?e.value:plTouch.man&&!e.value?'':plAuto(g('partyType')||'cust',g('party'),d),old=e.value;
  e.innerHTML=plOpts(want,d).map(o=>`<option value="${esc(o[0])}"${o[0]===want?' selected':''}>${esc(o[1])}</option>`).join('');e.value=want;if(want!==old){const n=plReprice();if(n)toast('حُدّثت أسعار '+n+' بند حسب '+((plCur()||{}).name||'سعر الصنف المسجل'))}};
const sdItems=(k,cur)=>SL().items.filter(i=>(i.active||i.id==cur)&&(k==='i'?i.type==='مخزني':i.type==='خدمة'));
const sdName=(k,x)=>k==='r'?`<input class="dd" value="${esc(x.d||'')}" placeholder="مثال: رسوم تركيب، إيراد متنوع" style="min-width:180px">`
  :`<select class="di" style="min-width:190px"><option value="">— اختر ${k==='i'?'الصنف':'الخدمة'} —</option>${sdItems(k,x.item).map(i=>`<option value="${esc(i.id)}"${bcA(i)}${i.id==x.item?' selected':''} data-p="${i.price||0}">${esc(i.code+' · '+i.name)} (${esc(i.unit)})</option>`).join('')}</select><div class="sub si_s mu"></div>`;
const sdAcc=(k,x)=>k==='r'?`<select class="dc2" style="min-width:170px"><option value="">— إيراد المبيعات (الافتراضي) —</option>${(SL().revs||[]).map(a=>`<option value="${esc(a.id)}"${a.id==x.acc?' selected':''}>${esc(a.code+' · '+a.name)}</option>`).join('')}</select>`:`<span class="mu da2">${esc(revLabel(SL().items.find(z=>z.id==x.item)))}</span>`;
const siIt=id=>SL().items.find(z=>z.id==id),siAu=x=>x.item?auCell(siIt(x.item),x.au?{au:x.au,af:x.af}:null,'s'):'';
const siRow=(x={})=>{const k=x.k||(x.item?((SL().items.find(z=>z.id==x.item)||{}).type==='مخزني'?'i':'v'):(x.d?'r':'i'));
  return `<tr><td><select class="dk"><option value="i"${k==='i'?' selected':''}>صنف مخزني</option><option value="v"${k==='v'?' selected':''}>خدمة</option><option value="r"${k==='r'?' selected':''}>إيراد</option></select></td><td class="dn">${sdName(k,x)}</td><td><input class="dbn" type="text" maxlength="200" value="${esc(x.n||'')}" placeholder="بيان البند"></td><td><input class="dq" type="number" min="0" step="any" value="${(x.au?x.aq:x.q)??1}" style="width:80px"><div class="duw">${siAu(x)}</div></td><td><input class="dp" type="number" min="0" step="any" value="${(x.au?x.ap:x.p)??''}"${x.__man?' data-man="1"':''} style="width:100px"><div class="sub dpl mu"></div></td><td class="dav">—</td><td><input class="ddc" type="number" min="0" step="any" value="${sDiscAmt(x)||''}" placeholder="0.00" title="قيمة الخصم"></td><td><input class="dvt" type="number" min="0" max="100" step="any" value="${x.vp??''}" placeholder="الفاتورة"></td><td class="da">0.00</td><td class="dc">${sdAcc(k,Object.assign({acc:x.racc},x))}</td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();siCalc()">×</button></td></tr>`};
window.siRowH=()=>siRow({k:'i'});
const siGet=()=>$$('#sil tbody tr').map(r=>{const k=r.querySelector('.dk').value,q=+r.querySelector('.dq').value||0,p=r.querySelector('.dp').value;
  const discAmt=r.querySelector('.ddc').value,vp=r.querySelector('.dvt').value;
  const n=r.querySelector('.dbn').value.trim();
  if(k==='r')return{k,d:r.querySelector('.dd').value.trim(),n,q,p,discAmt,vp,acc:r.querySelector('.dc2').value||undefined};
  const a=auOf(r);return a.au?{k,item:r.querySelector('.di').value||undefined,n,au:a.au,aq:q,ap:p,q,discAmt,vp}:{k,item:r.querySelector('.di').value||undefined,n,q,p,discAmt,vp}}).filter(l=>l.q>0&&(l.k==='r'?l.d:l.item));
window.siCalc=()=>{if(!$('#sil'))return;let sub=0,stock=false;const wh=($('#m [name=wh]')||{}).value,vp=+($('#m [name=vat]')||{}).value||0;let lv=0,vl=false,badDisc=false;
  $$('#sil tbody tr').forEach(r=>{const k=r.querySelector('.dk').value,q=+r.querySelector('.dq').value||0,p=+r.querySelector('.dp').value||0,g=r2(q*p),dc=Math.max(0,+r.querySelector('.ddc').value||0),bad=dc>g+0.004,v=r2(Math.max(0,g-dc)),vr=r.querySelector('.dvt').value,lp=vr===''?vp:Math.min(100,Math.max(0,+vr||0));if(bad)badDisc=true;sub+=v;lv+=r2(v*lp/100);if(vr!==''&&Math.abs(lp-vp)>1e-9)vl=true;r.querySelector('.da').textContent=f(v);
    {const di=r.querySelector('.di'),id=di?di.value:'',af=auOf(r).af,l1=id?plPrice(id):null,lp0=l1===null?null:r2(l1*af),av=id?avgSell(id)*af:0,e1=r.querySelector('.dpl'),e2=r.querySelector('.dav');const lh=!id?'':lp0!==null?(Math.abs(p-lp0)<0.00005?'سعر القائمة':`سعر القائمة: <a class="dd" data-a="plset" title="استخدام سعر القائمة">${f(lp0)}</a>`):plCur()?'<span style="color:#986000">خارج القائمة</span>':'';if(e1&&e1._h!==lh){e1._h=lh;e1.innerHTML=lh}if(e2)e2.innerHTML=av>0?`<span title="متوسط سعر البيع المرجّح من الفواتير المرحّلة (بعد الخصم وقبل الضريبة)">${f(av)}</span>`:'—'}
    if(k==='i'){stock=true;const id=r.querySelector('.di').value,s=r.querySelector('.si_s');if(s){if(id){const av=wh?(SL().stock[wh+'|'+id]||0):null,allowNeg=D.settings&&(D.settings.allowNegativeStock===true||String(D.settings.allowNegativeStock).toLowerCase()==='true');const q0=q*auOf(r).af,note=q0>av?(allowNeg?' <span style="color:#986000">— سيُسمح بالبيع بالسالب</span>':' <span style="color:#b3261e">— رصيد غير كافٍ</span>'):'';s.innerHTML=wh?`المتاح في المخزن: <b>${av}</b>${auOf(r).au?' '+esc((siIt(id)||{}).unit||''):''}${note}`:'اختر المخزن'}else s.textContent=''}}});
  const w=$('#m .si-wh');if(w)w.hidden=!stock;
  const va=vl?r2(lv):r2(sub*vp/100),e=$('#sit');
  if(e){const net=r2(sub+va),dr=net,cr=r2(r2(sub)+r2(va)),ok=net>0&&Math.abs(dr-cr)<0.005;
    e.innerHTML=`<span class="jb">الإجمالي بعد خصومات البنود: <b>${f(sub)}</b></span><span class="jb">الضريبة: <b>${f(va)}</b></span><span class="jb"><b>الصافي: ${f(net)}</b></span>`+(badDisc?'<span class="jb bad">يوجد خصم بند أكبر من قيمة البند</span>':'')+`<span class="jb ${ok?'ok':'bad'}" title="قيد الترحيل: مدين العملاء ← دائن الإيراد + الضريبة">القيد — مدين: <b>${f(dr)}</b> | دائن: <b>${f(cr)}</b> ${ok?'✓ متوازن':'—'}</span>`}};
dlg.addEventListener('input',e=>{const t=e.target;if(t&&t.closest&&(t.closest('#sil')||t.name==='vat')){if(t.classList.contains('dp'))t.dataset.man=t.value===''?'':'1';siCalc()}});
dlg.addEventListener('change',e=>{const t=e.target;if(!t||!t.classList)return;const r=t.closest&&t.closest('#sil tr');
  if(t.classList.contains('dk')&&r){const k=t.value;r.querySelector('.dn').innerHTML=sdName(k,{});r.querySelector('.dc').innerHTML=sdAcc(k,{});r.querySelector('.dp').value=''}
  if(t.name==='pl'&&t.closest('#m')&&$('#sil')){plTouch.man=true;const n=plReprice();siCalc();if(n)toast('حُدّثت أسعار '+n+' بند')}
  if(['party','partyType','date'].includes(t.name)&&t.closest('#m')&&$('#sil'))setTimeout(()=>{plSync();siCalc()},0);
  if(t.classList.contains('di')&&r){const p=r.querySelector('.dp');const it=siIt(t.value);r.querySelector('.duw').innerHTML=siAu({item:t.value});if(t.value){delete p.dataset.man;const v=defPrice(t.value);p.value=v>0?v:'';if(it&&it.vat!==undefined){const h=+($('#m [name=vat]')||{}).value||0;r.querySelector('.dvt').value=Math.abs(it.vat-h)>1e-9?it.vat:''}}const l=r.querySelector('.da2');if(l)l.textContent=revLabel(it)}
  if(t.classList.contains('dau')&&r){const p=r.querySelector('.dp'),v=defPrice(r.querySelector('.di').value);delete p.dataset.man;if(v>0)p.value=r2(v*auOf(r).af)}
  if(['party','partyType','date'].includes(t.name)&&t.closest('#m')&&$('#sil')){const m=$('#m'),g=k=>(m.querySelector('[name='+k+']')||{}).value||'',c=g('partyType')==='cust'?(SL().custs||[]).find(z=>z.id===g('party')):null,d=m.querySelector('[name=due]');if(d&&(!d.value||d.dataset.auto)){const v=c?dueBy(g('date'),c.terms):'';if(v||d.dataset.auto){d.value=v;d.dataset.auto='1'}}}
  if(t.name==='due')delete t.dataset.auto;
  if((r&&r.closest('#sil'))||t.name==='wh')siCalc()});
A.plset=()=>{};
dlg.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-a=plset]'),r=a&&a.closest('#sil tr');if(!r)return;const v=plPrice(r.querySelector('.di').value),p=r.querySelector('.dp');if(v!==null){p.value=r2(v*auOf(r).af);delete p.dataset.man;siCalc()}});
A.nsi=async i=>{if(!canW())return;await dimsLoad();plTouch.man=!!i;const x=i?sfind(i):{date:today(),items:[{}],vat:S().vat??SL().vat??14};if(i&&!x)return;
  const pt=x.partyType||'cust', pid=x.partyId||x.cust||'';
  const partyOpts=t=>{const src=t==='sup'?SL().suppliers||[]:t==='emp'?SL().employees||[]:SL().custs||[];return [['','— اختر الطرف —']].concat(src.filter(z=>z.active||z.id===pid).map(z=>[z.id,(z.code?z.code+' · ':'')+z.name]));};
  mdl(i?'تعديل فاتورة مبيعات '+x.no:'فاتورة مبيعات جديدة',
   sel('النوع','partyType',[['cust','عميل'],['sup','مورد'],['emp','موظف']],pt,'w1')+sel('الطرف','party',partyOpts(pt),pid,'w2')
   +fld('التاريخ','date',x.date,'date')+fld('تاريخ الاستحقاق','due',x.due||'','date')+fld('نسبة الضريبة %','vat',x.vat??S().vat??SL().vat??14,'number')+(brShow()?sel(brReq()?'الفرع *':'الفرع','proj',[['',brReq()?'— اختر الفرع —':'— بدون —']].concat((SL().projects||[]).map(p=>[p.id,p.code+' · '+p.name])),x.proj||mainProjId(SL().projects||PJ())||''):(x.proj||mainProjCode(SL().projects||PJ())?`<input type="hidden" name="proj" value="${esc(x.proj||mainProjCode(SL().projects||PJ()))}">`:''))
   +(plAll().length||x.pl?sel('قائمة الأسعار','pl',plOpts(i?x.pl||'':plAuto(pt,pid,x.date||today()),x.date||today()),i?x.pl||'':plAuto(pt,pid,x.date||today())):'')
   +sel('طريقة السداد','payMode',[['credit','آجل (على حساب الطرف)'],['cash','نقدًا (تُسدَّد فورًا على الخزينة/البنك)']],x.cashAcc?'cash':'credit')
   +`<div class="si-cash"${x.cashAcc?'':' hidden'}>${sel('حساب الخزينة / البنك','cashAcc',[['','— اختر الحساب —']].concat((SL().cash||[]).map(a=>[a.id,a.code+' · '+a.name])),x.cashAcc||'')}</div>`
   +`<div class="full mu si-empnote" hidden>فاتورة آجلة لموظف: تُقيَّد سلفة على حساب «رواتب وأجور العاملين المستحقة» وتظهر في كشف حساب الموظف وتُخصم من مستحقاته، ويُسجَّل تحصيلها نقدًا من شاشة الفواتير.</div>`
   +`<div class="si-wh"${(x.items||[]).some(l=>l.t==='مخزني')?'':' hidden'}>${sel('المخزن (للأصناف المخزنية)','wh',[['','— اختر المخزن —']].concat(SL().whs.map(w=>[w.id,w.name])),x.wh||mainWhId(SL().whs)||'')}</div>`
   +`<div class="full" style="overflow-x:auto"><table id="sil" data-colvis="حساب الإيراد:r"><thead><tr><th>النوع</th><th>البند</th><th>البيان</th><th>الكمية</th><th>السعر (قبل الضريبة)</th><th>متوسط سعر البيع</th><th>خصم (قيمة)</th><th>ضريبة %</th><th>القيمة (بعد الخصم)</th><th>حساب الإيراد</th><th></th></tr></thead><tbody>${(x.items&&x.items.length?x.items:[{}]).map(l=>siRow({...l,__man:!!(i&&l.item&&l.pp!==undefined&&Math.abs((l.au?l.ap/l.af:l.p)-l.pp)>0.005)||!!(i&&l.item&&l.pp===undefined),vp:(l.vp!=null&&l.vp!==''&&Math.abs(+l.vp-(+x.vat||0))>1e-9)?l.vp:''})).join('')}</tbody></table><div class="mu">«صنف مخزني» يخصم من المخزن ويقيّد التكلفة · «خدمة» من دليل الخدمات · «إيراد» بيان حر على حساب إيراد تختاره. حساب الإيراد لكل صنف/خدمة يُحدَّد من الصنف ثم تصنيفه ثم الافتراضي.</div></div><div class="full ftrbar" data-ftr><button type="button" class="b o s" onclick="$('#sil tbody').insertAdjacentHTML('beforeend',window.siRowH());siCalc()">+ بند</button><span id="sit" class="ftrt"></span></div>`
   +`<details class="full"><summary>أبعاد تحليلية (اختياري)</summary><div class="db">${sel('مركز التكلفة','cc',[['','— بدون —']].concat(((DM&&DM.cc)||[]).map(z=>[z.id,z.name])),x.cc||'')}${sel('حساب الإيراد الافتراضي (للبنود بلا حساب)','rev',[['','— إيراد المبيعات (الافتراضي) —']].concat((SL().revs||[]).map(a=>[a.id,a.code+' · '+a.name])),x.rev||'')}</div></details>`
   +fld('ملاحظات','note',x.note||'','ta','full'),
   ()=>{const o=rd(),it=siGet();if(!o.party){toast('اختر الطرف',1);return false}if(brReq()&&(SL().projects||[]).length&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}if(!it.length){toast('أضف بندًا واحدًا على الأقل',1);return false}
    if(it.some(l=>l.k==='i')&&!o.wh){toast('اختر المخزن للأصناف المخزنية',1);return false}
    if(o.payMode==='cash'&&!o.cashAcc){toast('اختر حساب الخزينة / البنك للسداد النقدي',1);return false}
    return run('saveSinv',{...o,partyId:o.party,partyType:o.partyType||'cust',cust:(o.partyType||'cust')==='cust'?o.party:'',cashAcc:o.payMode==='cash'?o.cashAcc:'',id:i||undefined,ver:x.ver,items:it},'تم حفظ الفاتورة كمسودة').then(r=>r!==false)});
  siEmpNote();siCalc()};
/* ملاحظة السلفة: تظهر عند اختيار «موظف» مع بيع آجل */
const siEmpNote=()=>{const m=$('#m'),n=m&&m.querySelector('.si-empnote');if(!n)return;const g=k=>(m.querySelector('[name='+k+']')||{}).value;n.hidden=!(g('partyType')==='emp'&&g('payMode')!=='cash')};
dlg.addEventListener('change',e=>{
  if(e.target&&e.target.name==='payMode'){const c=$('#m .si-cash');if(c)c.hidden=e.target.value!=='cash';siEmpNote()}
  if(e.target&&e.target.name==='partyType'){siEmpNote();const t=e.target.value,el=$('#m [name=party]');if(el){const src=t==='sup'?(SL().suppliers||[]):t==='emp'?(SL().employees||[]):(SL().custs||[]);el.innerHTML='<option value="">— اختر الطرف —</option>'+src.filter(z=>z.active).map(z=>`<option value="${esc(z.id)}">${esc((z.code?z.code+' · ':'')+z.name)}</option>`).join('');el.value='';}}
});
const cashN=id=>{const a=(SL().cash||[]).find(z=>z.id==id);return a?a.code+' · '+a.name:''};
A.dsi=i=>{if(confirm('حذف مسودة الفاتورة؟'))run('delSinv',{id:i},'تم الحذف')};
A.psi=i=>{const x=sfind(i);if(!x)return;const stock=x.items.some(l=>l.t==='مخزني');
  const negOn=D.settings&&(D.settings.allowNegativeStock===true||String(D.settings.allowNegativeStock).toLowerCase()==='true');
  mdl('ترحيل فاتورة المبيعات '+x.no,kv('الطرف',x.partyName||x.custName)+kv('الإجمالي',f(x.total))+`<div class="full mu">سيُرحَّل: مدين ${x.cashAcc?'حساب الخزينة/البنك المحدد':'حساب الطرف المحدد'} ${f(x.total)} ← دائن الإيراد ${f(x.sub)}${x.vatAmt?' + ضريبة '+f(x.vatAmt):''}.${x.cashAcc?' <b>تم اختيار السداد نقدًا؛ لن تُنشأ حركة على حساب الطرف.</b>':''}${stock?' وستُخصم الأصناف المخزنية من المخزن وتُقيَّد تكلفتها (متوسط التكلفة).':''}${stock&&negOn?' عند عدم كفاية الرصيد سيسمح النظام بالبيع بالسالب، ويُحتسب المخزون بالمتوسط المرجّح المتحرك.':''}</div>`,
   ()=>run('postSinv',{id:i,ver:x.ver},'تم ترحيل الفاتورة').then(r=>r!==false),'ترحيل')};
const rcNote=i=>{const rc=(SL().rcts||[]).filter(z=>z.inv===i&&z.st==='مرحّل');return rc.length?`<div class="full" style="background:#fff4e0;border:1px solid #e6c27a;border-radius:8px;padding:8px 12px">على الفاتورة <b>${rc.length}</b> تحصيل (إجمالي <b>${f(rc.reduce((a,z)=>a+(+z.amount||0),0))}</b>) <b>ستُعكس تلقائيًا</b> بنفس تاريخ العكس قبل الإلغاء/إعادة الفتح، ولذلك يجب ألا يسبق تاريخ العكس آخر تحصيل.</div>`:''};
A.csi=i=>{const x=sfind(i);mdl('إلغاء فاتورة المبيعات '+x.no,`<div class="full mu">يُعكس القيد وتعود كميات المخزن.</div>`+rcNote(i)+revFld(i)+fld('سبب الإلغاء (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('cancelSinv',{id:i,ver:x.ver,reason:r,revDate:rd().revDate||undefined},'تم الإلغاء').then(z=>z!==false)},'تأكيد الإلغاء')};
A.rosi=i=>{const x=sfind(i);mdl('إعادة فتح فاتورة المبيعات '+x.no+' للتعديل',`<div class="full mu">لمدير النظام فقط. يُعكس القيد والمخزون ثم تعود الفاتورة <b>مسودة</b> تعدّلها وتُعيد ترحيلها. لا يتم داخل فترة مقفلة.</div>`+rcNote(i)+revFld(i)+fld('سبب إعادة الفتح (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('cancelSinv',{id:i,ver:x.ver,reopen:true,reason:r,revDate:rd().revDate||undefined},'أُعيدت الفاتورة مسودة للتعديل').then(z=>z!==false)},'إعادة فتح')};
A.rsi=i=>{const x=sfind(i);const left=Math.max(0,r2(x.total-x.paid-(x.auto||0)-(x.returned||0)));
  const bks=SL().banks||[];mdl('تحصيل فاتورة '+x.no,kv('الطرف',x.partyName||x.custName)+kv('المتبقي',f(left))+(x.auto?`<div class="full mu">سُوّي منها <b>${f(x.auto)}</b> بسندات/قيود على حساب الطرف، والمتبقي أعلاه بعد التسوية.</div>`:'')+(x.returned?`<div class="full mu">خُفّضت قيمة الفاتورة بمرتجعات معتمدة قدرها <b>${f(x.returned)}</b>.</div>`:'')
   +(bks.length?sel('الإيداع في (خزينة / بنك)','bank',bks.map(b=>[b.id,b.code+' · '+b.name+' ('+b.kind+')'])):sel('الإيداع في','acc',(SL().cash||[]).map(a=>[a.id,a.code+' · '+a.name])))
   +sel('طريقة التحصيل','method',[['نقدي','نقدي'],['شيك','شيك'],['تحويل بنكي','تحويل بنكي'],['بطاقة','بطاقة']])+fld('تاريخ التحصيل','date',today(),'date')+fld('المبلغ','amount',left,'number')+fld('المرجع (رقم الشيك / التحويل)','ref')+fld('البيان','note','','text','full'),
   ()=>{const o=rd();if(!(+o.amount>0)){toast('أدخل المبلغ',1);return false}return run('recvSinv',{id:i,bank:o.bank,acc:o.acc,date:o.date,amount:+o.amount,ref:o.ref,note:[o.method,o.note].filter(Boolean).join(' — ')},'تم تسجيل التحصيل').then(r=>r!==false)})};
A.xrc=i=>{mdl('عكس التحصيل',revFld(i)+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('reverseRct',{id:i,reason:r,revDate:rd().revDate||undefined},'تم عكس التحصيل').then(z=>z!==false)},'تأكيد العكس')};
const sHas=x=>(x.items||[]).some(l=>sDiscAmt(l)>0||(l.vp!=null&&l.vp!==''&&Math.abs(+l.vp-(+x.vat||0))>1e-9)),sPad=x=>sHas(x)?['','']:[];
/* أعمدة للعرض الداخلي على الشاشة فقط، ولا تظهر في الفاتورة المطبوعة للعميل */
const sIn=x=>(x.items||[]).some(l=>l.item)?(x.pl?['سعر القائمة']:[]).concat(['متوسط سعر البيع']):[];
const sInV=(x,l)=>sIn(x).length?(x.pl?[l.pp!==undefined?f(l.pp*(l.au?+l.af:1)):'—']:[]).concat([l.item&&avgSell(l.item)>0?f(avgSell(l.item)*(l.au?+l.af:1)):'—']):[];
const siHtml=(x,pr)=>{const ptype=x.partyType||'cust',pid=x.partyId||x.cust;const cu=(ptype==='sup'?(SL().suppliers||[]):ptype==='emp'?(SL().employees||[]):SL().custs).find(c=>c.id==pid)||{};
  return (pr?printHead('فاتورة مبيعات'):'')+`<div class="g"><div>${P('رقم الفاتورة',x.no)+P('التاريخ',x.date)+P('الاستحقاق',x.due)+P('السداد',x.cashAcc?'نقدًا — '+cashN(x.cashAcc):'آجل')+P('الحالة',x.st)}</div><div>${P('النوع',ptype==='sup'?'مورد':ptype==='emp'?'موظف':'عميل')+P('الطرف',x.partyName||x.custName)+P('الهاتف',cu.phone)+P('العنوان',cu.addr)+P('الرقم الضريبي',cu.tax)}</div></div>`
   +tbl(['البيان','الوحدة','الكمية','السعر',...(pr?[]:sIn(x)),...(sHas(x)?['خصم (قيمة)','ضريبة %']:[]),'القيمة'],x.items.map(l=>[esc(l.d)+(l.n?'<br><small class="mu">'+esc(l.n)+'</small>':'')+(pr?'':' <small class="mu">('+({i:'صنف مخزني',v:'خدمة',r:'إيراد'}[l.k]||(l.item?(l.t==='مخزني'?'صنف مخزني':'خدمة'):'إيراد'))+(l.racc&&revNm(l.racc)?' — '+esc(revNm(l.racc)):'')+')</small>'),esc(l.au||l.u)+(l.au&&!pr?`<br><small class="mu">${q3(l.q)} ${esc(l.u)}</small>`:''),l.au?q3(l.aq):l.q,f(l.au?l.ap:l.p),...(pr?[]:sInV(x,l)),...(sHas(x)?[sDiscAmt(l)>0?f(sDiscAmt(l)):'—',(l.vp!=null?l.vp:x.vat)+'%']:[]),f(l.v)]).concat([['<b>الإجمالي (بعد الخصم)</b>','','','',...(pr?[]:sIn(x).map(()=>'')),...sPad(x),'<b>'+f(x.sub)+'</b>'],['ضريبة القيمة المضافة '+(sHas(x)&&x.items.some(l=>l.vp!=null&&Math.abs(+l.vp-(+x.vat||0))>1e-9)?'(حسب البنود)':x.vat+'%'),'','','',...(pr?[]:sIn(x).map(()=>'')),...sPad(x),f(x.vatAmt)],['<b>الصافي المستحق</b>','','','',...(pr?[]:sIn(x).map(()=>'')),...sPad(x),'<b>'+f(x.total)+'</b>']]))
   +((x.paid||x.auto||x.returned)?`<p>المحصَّل: <b>${f(x.paid||0)}</b> — التسويات على الحساب: <b>${f(x.auto||0)}</b> — المرتجعات: <b>${f(x.returned||0)}</b> — المتبقي: <b>${f(Math.max(0,r2(x.total-x.paid-(x.auto||0)-(x.returned||0))) )}</b></p>`:'')+(x.note?P('ملاحظات',x.note):'')+(pr?`<div class="sg"><div>أعدّه<br>${esc(x.byName)}</div><div>المحاسب</div><div>العميل / المستلم</div></div>`+printFoot():'')};
A.vsi=i=>{const x=sfind(i);if(!x)return;const rc=SL().rcts.filter(r=>r.inv==i);
  mdl('فاتورة مبيعات '+x.no,`<div class="full" style="overflow-x:auto">${siHtml(x,false)}</div>`+(rc.length?`<div class="full"><b>التحصيلات</b>${tbl(['الرقم','التاريخ','المبلغ','المرجع','الحالة',''],rc.map(r=>[esc(r.no),esc(r.date),f(r.amount),esc(r.ref),bd(r.st==='مرحّل'?'مقبوض':r.st==='معكوس'?'ملغي':r.st),isMgr()&&r.st==='مرحّل'?btn('xrc',r.id,'عكس','r'):'']))}</div>`:'')+`<div class="full"><button class="b g" data-a="psip" data-i="${esc(i)}">طباعة</button> <button class="b g" data-a="psix" data-i="${esc(i)}">Excel</button></div>`+(typeof attBox==='function'?attBox('SINV',x.id):''),null);if(typeof attInit==='function')attInit()};
A.psip=i=>{const x=sfind(i);if(x)docOut(siHtml(x,true),'فاتورة مبيعات '+x.no)};
A.psix=i=>{const x=sfind(i);if(x)docOut(siHtml(x,true),'فاتورة مبيعات '+x.no,1)};
/* ---- لوحة التحكم ---- */
V.s_dash=()=>{
  if(!SL().linked)return noLink('لوحة المبيعات');
  const t=today(),ym=t.slice(0,7),inv=SL().sinv.filter(x=>!['مسودة','ملغي'].includes(x.st));
  const gl=Array.isArray(SL().glSales)&&SL().glSales.length?SL().glSales:null,mon=gl?(+gl[gl.length-1].v||0):inv.filter(x=>x.date.slice(0,7)===ym).reduce((s,x)=>s+x.sub,0),open=inv.filter(x=>['مرحّل','مقبوض جزئيًا'].includes(x.st)),due=open.reduce((s,x)=>s+Math.max(0,x.total-x.paid-(x.auto||0)-(x.returned||0)),0);
  const late=open.filter(x=>x.due&&x.due<t).reduce((s,x)=>s+Math.max(0,x.total-x.paid-(x.auto||0)-(x.returned||0)),0);
  const col=SL().rcts.filter(r=>r.st==='مرحّل'&&!r.dep&&r.date.slice(0,7)===ym).reduce((s,r)=>s+r.amount,0)+(SL().ords||[]).reduce((s,o)=>s+(o.deps||[]).filter(p=>p.st==='مرحّل'&&p.date.slice(0,7)===ym).reduce((a,p)=>a+p.amount,0),0);
  const top=SL().custs.filter(c=>c.bal>0.004).sort((a,b)=>b.bal-a.bal).slice(0,6),mx=top[0]?top[0].bal:1;
  const sI=tabOn('s_inv')||tabOn('s_rep'),cards=!sI?[]:[['مبيعات الشهر (قبل الضريبة)',f(mon)],['المحصّل هذا الشهر',f(col)],['مستحق على العملاء',f(due)],['متأخر عن الاستحقاق',f(late)],['مسودات',SL().sinv.filter(x=>x.st==='مسودة').length]];
  return head('لوحة المبيعات')+`<div class="cards">${cards.map(c=>`<div class="card"><div class="mu">${c[0]}</div><b>${c[1]}</b></div>`).join('')}</div>`
   +(!tabOn('s_cus')&&!tabOn('s_rep')?'':`<div class="box"><h3>أكبر المستحقات على العملاء</h3>${top.length?top.map(c=>`<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="width:180px">${esc(c.name)}</span><div style="flex:1;background:#e5e5e5;height:10px;border-radius:5px"><div style="width:${Math.round(c.bal/mx*100)}%;height:10px;border-radius:5px;background:var(--p)"></div></div><b>${f(c.bal)}</b></div>`).join(''):'<span class="mu">لا مستحقات.</span>'}</div>`)
   +(window.catUpcoming&&tabOn('s_ord')?window.catUpcoming():'')
    +(!tabOn('s_inv')?'':`<div class="box"><h3>آخر الفواتير</h3>${tbl(['الرقم','التاريخ','العميل','الصافي','الحالة'],SL().sinv.slice(0,8).map(x=>[esc(x.no),esc(x.date),esc(x.partyName||x.custName),f(x.total),bd(x.st)]))}</div>`)};

/* ---- التقارير ---- */
/* تقارير المبيعات: تحليل متعدد الأبعاد من حسابات المبيعات في دفتر الأستاذ (واجهة salesCube).
   المبيعات = كل ما رُحّل على حسابات المبيعات: فواتير المبيعات + القيود اليدوية + أي مديول آخر، قبل الضريبة،
   ومردودات المبيعات مخصومة. كل حركة بتاريخ قيدها فيطابق كل شهر دفتر الأستاذ؛ والعكس في نفس شهر المستند يُحذف (صافيه صفر)،
   أما العكس في شهر لاحق فيظهر سالبًا في شهره (يمكن إخفاء المعكوس كليًا من الخيار أعلى الجدول).
   التجميع والأعمدة والتصفية تُحسب هنا دون العودة للخادم. */
const RP={from:'',to:'',init:0,dim:'month',dim2:'',meas:'n',f:{},hr:false,hasRp:false,data:null,dv:null,lk:'',busy:false,err:'',errk:'',dd:[],oth:{},cnt:{},opt:{}};
const srMN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const srNM=()=>(RP.data&&RP.data.names)||{};
const srNmOf=(g,k)=>(srNM()[g]||{})[k]||'غير معروف';
const srJTL={SINV:'فاتورة مبيعات',MAN:'قيد يومية',ISS:'صرف مخزني',REC:'سند قبض',PAYV:'سند صرف'};
const srIsRev=x=>String(x.s||'').indexOf('REV-')===0;
const srJT=t=>t==='SINV'?'فاتورة مبيعات':(window.JTN?window.JTN(t):(String(t).indexOf('REV-')===0?'عكس: '+(srJTL[String(t).slice(4)]||String(t).slice(4)):(srJTL[t]||t)));
const srKIND={i:'صنف مخزني',v:'خدمة',r:'إيراد حر (بدون صنف)'};
const srPAY={cash:'نقدي',credit:'آجل'};
/* أبعاد التحليل: key = قيمة البُعد لحركة المبيعات ('' = غير محدد)، lab = اسم العرض، time = بُعد زمني (يُرتَّب زمنيًا) */
const srDIMS=[
  {k:'day',t:'اليوم',time:1,key:x=>x.d,lab:k=>k},
  {k:'month',t:'الشهر',time:1,key:x=>x.d.slice(0,7),lab:k=>srMN[(+k.slice(5,7)||1)-1]+' '+k.slice(0,4)},
  {k:'qtr',t:'الربع',time:1,key:x=>x.d.slice(0,4)+'-Q'+(Math.floor((+x.d.slice(5,7)-1)/3)+1),lab:k=>'الربع '+k.slice(-1)+' — '+k.slice(0,4)},
  {k:'year',t:'السنة',time:1,key:x=>x.d.slice(0,4),lab:k=>k},
  {k:'party',t:'الطرف',none:'بدون طرف',key:x=>x.pi?(x.pt||'cust')+':'+x.pi:'',lab:k=>srNmOf('party',k)},
  {k:'item',t:'الصنف / الخدمة',none:'قيود ومصادر أخرى (بدون صنف)',key:x=>x.i||'',lab:k=>srNmOf('item',k)},
  {k:'cat',t:'تصنيف الصنف',none:'بدون تصنيف',key:x=>x.ct||'',lab:k=>k},
  {k:'kind',t:'نوع البند',none:'قيود ومصادر أخرى',key:x=>x.ik||'',lab:k=>srKIND[k]||k},
  {k:'proj',t:'الفرع',none:'بدون فرع',key:x=>x.p||'',lab:k=>srNmOf('proj',k)},
  {k:'cc',t:'مركز التكلفة',none:'بدون مركز تكلفة',key:x=>x.c||'',lab:k=>srNmOf('cc',k)},
  {k:'wh',t:'المخزن',none:'بدون مخزن',key:x=>x.w||'',lab:k=>srNmOf('wh',k)},
  {k:'acc',t:'حساب المبيعات',none:'—',key:x=>x.a||'',lab:k=>srNmOf('acc',k)},
  {k:'pay',t:'طريقة السداد',none:'غير محدد (قيد)',key:x=>x.ps||'',lab:k=>srPAY[k]||k},
  {k:'st',t:'حالة التحصيل',none:'قيود ومصادر أخرى',key:x=>x.st||'',lab:k=>k},
  {k:'src',t:'مصدر الحركة',none:'—',key:x=>x.s||'',lab:k=>srJT(k)},
  {k:'doc',t:'المستند',none:'—',key:x=>x.no||x.jn||'',lab:k=>k},
  {k:'by',t:'المُعِدّ',none:'غير محدد',key:x=>x.cb||'',lab:k=>k}
];
const srD={};srDIMS.forEach(d=>{srD[d.k]=d});
const srFilt=['party','item','cat','kind','proj','cc','wh','acc','pay','st','src','by'];
const srLab=(d,k)=>k===''?d.none:d.lab(k);
const srQ=n=>String(Math.round((+n||0)*1000)/1000);
const srCnt=g=>Object.keys(g.iv).length;
const srUnit=g=>{const u=Object.keys(g.u);return u.length===1?' '+esc(u[0]):''};
const srKey=()=>RP.from+'|'+RP.to;
const srPass=x=>{if(RP.hr&&x.rp)return false;for(const k in RP.f){const v=RP.f[k],s=srD[k];if(!v||!s)continue;if(s.key(x)!==(v==='~'?'':v))return false}return true};
const srCss=()=>{if(document.getElementById('sr-css'))return;const st=document.createElement('style');st.id='sr-css';st.textContent=`
.sr-row{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin:8px 0 0}
.sr-row>b{font-size:12px;color:var(--m);font-weight:700;margin-inline-end:2px}
.sr-pl{border:1px solid var(--l);background:var(--c);color:var(--t);border-radius:999px;padding:3px 11px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.sr-pl:hover{border-color:var(--p);color:var(--p)}
.sr-pl.on{background:var(--p);border-color:var(--p);color:#fff}
.sr-sep{width:1px;height:18px;background:var(--l);margin:0 4px}
.sr-fs{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-top:8px}
.sr-f{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--m);font-weight:600;min-width:150px;max-width:220px}
.sr-f select{font-weight:400;color:var(--t)}
.sr-f.on select{border-color:var(--p);box-shadow:0 0 0 1px var(--p)}
.sr-v{display:block;margin:-3px -6px;padding:3px 6px;border-radius:4px;--sr-bar:color-mix(in srgb,var(--p) 14%,transparent);background:linear-gradient(to left,var(--sr-bar) var(--w,0%),transparent var(--w,0%))}
.sr-cc{display:flex;align-items:stretch;gap:6px;height:176px;padding-top:18px}
.sr-bc{flex:1;min-width:22px;max-width:70px;display:flex;flex-direction:column;align-items:center}
.sr-bw{position:relative;flex:1;width:100%}
.sr-bw b{position:absolute;bottom:0;left:0;right:0;background:var(--p);border-radius:4px 4px 0 0;opacity:.85;transition:opacity .15s}
.sr-bw em{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;font-style:normal;font-size:10.5px;color:var(--m)}
.sr-bc:hover .sr-bw b{opacity:1;background:var(--a)}
.sr-bc i{font-style:normal;font-size:10.5px;color:var(--m);white-space:nowrap;margin-top:4px;direction:ltr}
.sr-note{font-size:12px;color:var(--m);margin:2px 2px 12px;line-height:1.8}
`;document.head.appendChild(st)};
const srShort=v=>{const a=Math.abs(v),s=v<0?'-':'';if(a>=1e6)return s+(a/1e6).toFixed(a>=1e7?0:1).replace(/\.0$/,'')+' م';if(a>=1e3)return s+(a/1e3).toFixed(a>=1e4?0:1).replace(/\.0$/,'')+' ألف';return s+Math.round(a)};
/* فترات سريعة */
const srQR=k=>{const t=today(),y=+t.slice(0,4),m=+t.slice(5,7),p=n=>String(n).padStart(2,'0'),ld=(Y,M)=>new Date(Y,M,0).getDate();
  if(k==='m')return[y+'-'+p(m)+'-01',t];
  if(k==='pm'){const Y=m>1?y:y-1,M=m>1?m-1:12;return[Y+'-'+p(M)+'-01',Y+'-'+p(M)+'-'+p(ld(Y,M))]}
  if(k==='q'){const M=Math.floor((m-1)/3)*3+1;return[y+'-'+p(M)+'-01',t]}
  if(k==='y')return[y+'-01-01',t];
  if(k==='py')return[(y-1)+'-01-01',(y-1)+'-12-31'];
  if(k==='12'){let Y=y,M=m-11;if(M<1){M+=12;Y--}return[Y+'-'+p(M)+'-01',t]}
  return['',''];
};
/* ---- جلب الحركات من الخادم (مرة لكل فترة، وتُحدَّث تلقائيًا عند تغيّر بيانات النظام) ---- */
const srIndex=()=>{
  const F=RP.data.facts,cnt={},opt={};
  srDIMS.forEach(d=>{if(d.time)return;const m={};F.forEach(x=>{m[d.key(x)]=1});const ks=Object.keys(m);cnt[d.k]=ks.length;
    if(srFilt.includes(d.k))opt[d.k]=ks.map(v=>[v===''?'~':v,srLab(d,v)]).sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'ar'))});
  RP.cnt=cnt;RP.opt=opt;RP.hasRp=F.some(x=>x.rp);
  Object.keys(RP.f).forEach(k=>{if(!(opt[k]||[]).some(o=>o[0]===RP.f[k]))delete RP.f[k]});
};
const srFetch=async key=>{
  try{const j=await api('salesCube',{from:RP.from,to:RP.to});RP.data=j;RP.lk=key;RP.dv=(D&&D.v)||null;RP.errk='';RP.err='';srIndex()}
  catch(e){RP.err=e.message;RP.errk=key}
  RP.busy=false;
  if(typeof view==='string'&&view==='s_rep')render();
};
/* ---- الحساب: تجميع الحركات المصفّاة حسب بُعد الصفوف (وبُعد الأعمدة إن وُجد) ---- */
const srCalc=()=>{
  const d=RP.data;if(!d)return null;
  const R=srD[RP.dim]||srD.month,C=(RP.dim2&&RP.dim2!==RP.dim&&srD[RP.dim2])||null;
  const F=d.facts.filter(srPass);
  const mk=()=>({n:0,q:0,ds:0,va:0,iv:{},u:{}});
  const add=(g,x)=>{g.n+=x.n;g.q+=x.q||0;g.ds+=x.ds||0;g.va+=x.va||0;if(x.iv&&!srIsRev(x))g.iv[x.iv]=1;if(x.u)g.u[x.u]=1};
  const T=Object.assign(mk(),{out:0,rev:0}),rows={},cols={};
  F.forEach(x=>{
    const rk=R.key(x),g=rows[rk]||(rows[rk]=Object.assign(mk(),{k:rk,cells:{}}));
    add(g,x);add(T,x);if(!x.iv)T.out+=x.n;if(srIsRev(x))T.rev+=x.n;
    if(C){const ck=C.key(x);add(cols[ck]||(cols[ck]=Object.assign(mk(),{k:ck})),x)}
  });
  const val=g=>RP.meas==='q'?g.q:RP.meas==='c'?srCnt(g):g.n;
  const RL=Object.values(rows),CL=Object.values(cols);
  RL.sort(R.time?(a,b)=>a.k<b.k?-1:a.k>b.k?1:0:C?(a,b)=>val(b)-val(a):(a,b)=>b.n-a.n);
  let oth=null,CL2=CL;
  if(C){
    CL.sort(C.time?(a,b)=>a.k<b.k?-1:a.k>b.k?1:0:(a,b)=>val(b)-val(a));
    if(!C.time&&CL.length>15){
      const rest=CL.slice(14),o=Object.assign(mk(),{k:'__oth',lab:'أخرى ('+rest.length+')'});oth={};
      rest.forEach(h=>{oth[h.k]=1;o.n+=h.n;o.q+=h.q;o.ds+=h.ds;o.va+=h.va;Object.assign(o.iv,h.iv);Object.assign(o.u,h.u)});
      CL2=CL.slice(0,14).concat([o]);
    }
    F.forEach(x=>{const g=rows[R.key(x)],ck0=C.key(x),ck=oth&&oth[ck0]?'__oth':ck0;add(g.cells[ck]||(g.cells[ck]=mk()),x)});
  }
  return{R,C,F,T,RL,CL:CL2,oth,val};
};
/* ---- الجدول: بُعد واحد (أعمدة قياس) أو جدول متقاطع (بُعد × بُعد) ---- */
const srPivot=(c,pr)=>{
  const{R,C,RL,CL,T,val}=c;
  const lnk=(txt,r,cc)=>pr?txt:ddl('srdd',RP.dd.push({r:r,c:cc})-1,txt,'عرض الحركات');
  const lab=g=>esc(srLab(R,g.k));
  if(!C){
    const hasDs=T.ds>0.004,hasVa=T.va>0.004,isItem=R.k==='item';
    const H=[R.t,'عدد الفواتير'].concat(isItem?['الكمية']:[],hasDs?['الخصم']:[],['صافي المبيعات'],hasVa?['الضريبة','الإجمالي بعد الضريبة']:[],['% من الإجمالي']);
    const mx=Math.max(0.01,...RL.map(g=>g.n));
    const row=g=>[lnk(lab(g),g.k,null),srCnt(g)||'—'].concat(isItem?[g.q?srQ(g.q)+srUnit(g):'—']:[],hasDs?[g.ds?f(g.ds):'—']:[],
      [pr?f(g.n):`<span class="sr-v" style="--w:${(Math.max(0,g.n)/mx*100).toFixed(1)}%">${lnk(f(g.n),g.k,null)}</span>`],
      hasVa?[g.va?f(g.va):'—',f(g.n+g.va)]:[],[T.n>0.004?(g.n/T.n*100).toFixed(1)+'%':'—']);
    const tot=['<b>الإجمالي</b>',srCnt(T)||'—'].concat(isItem?['']:[],hasDs?[f(T.ds)]:[],[f(T.n)],hasVa?[f(T.va),f(T.n+T.va)]:[],['100%']);
    return tbl(H,RL.map(row).concat([tot]));
  }
  if(CL.length>60)return '<div class="mu">عدد الأعمدة ('+CL.length+') كبير؛ اختر بُعدًا أقل تفصيلًا (مثل الشهر أو السنة) أو ضيّق الفترة أو أضف تصفية.</div>';
  const fm=v=>RP.meas==='q'?srQ(v):RP.meas==='c'?String(v):f(v),q=RP.meas==='q';
  const H=[R.t].concat(CL.map(h=>esc(h.k==='__oth'?h.lab:srLab(C,h.k))),['الإجمالي']);
  const body=RL.map(g=>[lnk(lab(g),g.k,null)].concat(CL.map(h=>{const x=g.cells[h.k],v=x?val(x):0;return v?(pr?fm(v):lnk(fm(v),g.k,h.k)):'—'}),[val(g)?(pr?fm(val(g)):lnk(fm(val(g)),g.k,null)):'—']));
  const tot=['<b>الإجمالي</b>'].concat(CL.map(h=>q||!val(h)?(q?'':'—'):fm(val(h))),[q?'':(val(T)?fm(val(T)):'—')]);
  return tbl(H,body.concat([tot]));
};
/* ---- الرسم الشهري ---- */
const srChart=F=>{
  const by={};F.forEach(x=>{const k=x.d.slice(0,7);by[k]=(by[k]||0)+x.n});
  let ks=Object.keys(by).sort(),yearly=false,src=by;
  if(ks.length<2)return '';
  if(ks.length>24){yearly=true;src={};ks.forEach(k=>{const y=k.slice(0,4);src[y]=(src[y]||0)+by[k]});ks=Object.keys(src).sort()}
  const mx=Math.max(1,...ks.map(k=>src[k]));
  const bars=ks.map(k=>{const v=src[k],nm=yearly?k:srMN[+k.slice(5,7)-1]+' '+k.slice(0,4),sh=yearly?k:k.slice(5,7)+'/'+k.slice(2,4),h=v>0?Math.max(1.5,v/mx*100).toFixed(1):0;
    return `<div class="sr-bc" title="${esc(nm)}: ${esc(f(v))}"><div class="sr-bw"><em style="bottom:calc(${h}% + 2px)">${v?srShort(v):''}</em><b style="height:${h}%"></b></div><i>${sh}</i></div>`}).join('');
  return `<div class="box"><h3>${yearly?'المبيعات السنوية':'المبيعات الشهرية'} <small class="mu">حسب الفترة والتصفية المختارة</small></h3><div class="sr-cc">${bars}</div></div>`;
};
/* ---- شريط الفترة ---- */
const srBar=()=>{
  const qr=[['m','هذا الشهر'],['pm','الشهر السابق'],['q','هذا الربع'],['y','هذه السنة'],['py','السنة السابقة'],['12','آخر 12 شهرًا'],['all','كل الفترات']];
  const on=k=>{const r=srQR(k);return r[0]===RP.from&&r[1]===RP.to};
  return `<div class="box"><div class="db" id="srf">${fld('من تاريخ','from',RP.from,'date')}${fld('إلى تاريخ','to',RP.to,'date')}</div>`
    +`<div class="sr-row"><b>فترة سريعة:</b>${qr.map(q=>`<button type="button" class="sr-pl${on(q[0])?' on':''}" data-a="srq" data-i="${q[0]}">${q[1]}</button>`).join('')}</div>`
    +`<div class="sr-row"><button class="b" data-a="srun">عرض</button> <button class="b o" data-a="aar" data-i="">أعمار الديون</button> <button class="b g" data-a="srp">طباعة</button> <button class="b g" data-a="srx">Excel</button></div></div>`;
};
/* ---- اختيار الأبعاد والتصفية ---- */
const srCtl=()=>{
  const cnt=RP.cnt||{},pill=d=>`<button type="button" class="sr-pl${RP.dim===d.k?' on':''}" data-a="srdim" data-i="${d.k}">${d.t}</button>`;
  const tm=srDIMS.filter(d=>d.time),an=srDIMS.filter(d=>!d.time&&(cnt[d.k]>=2||RP.dim===d.k));
  const dim2=srDIMS.filter(d=>d.k!==RP.dim&&(d.time||cnt[d.k]>=2||RP.dim2===d.k));
  const o2=`<option value="">بدون (عمود واحد)</option>`+dim2.map(d=>`<option value="${d.k}"${RP.dim2===d.k?' selected':''}>${d.t}</option>`).join('');
  const ms=[['n','صافي المبيعات'],['c','عدد الفواتير']].concat(RP.dim==='item'?[['q','الكمية']]:[]);
  const flt=srFilt.filter(k=>(RP.opt[k]||[]).length>=2).map(k=>{const d=srD[k];
    return `<label class="sr-f${RP.f[k]?' on':''}"><span>${d.t}</span><select onchange="srSet('f','${k}',this.value)"><option value="">الكل</option>${RP.opt[k].map(o=>`<option value="${esc(o[0])}"${RP.f[k]===o[0]?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`}).join('');
  return `<div class="box"><div class="sr-row" style="margin-top:0"><b>المبيعات حسب:</b>${tm.map(pill).join('')}<span class="sr-sep"></span>${an.map(pill).join('')}</div>`
    +`<div class="sr-fs"><label class="sr-f${RP.dim2?' on':''}"><span>تقسيم الأعمدة حسب</span><select onchange="srSet('dim2',this.value)">${o2}</select></label>`
    +(RP.dim2?`<label class="sr-f"><span>القيمة المعروضة</span><select onchange="srSet('meas',this.value)">${ms.map(m=>`<option value="${m[0]}"${RP.meas===m[0]?' selected':''}>${m[1]}</option>`).join('')}</select></label>`:'')
    +flt+(Object.keys(RP.f).length?`<button class="b o" data-a="srclr">مسح التصفية</button>`:'')+`</div>`
    +(RP.hasRp?`<label class="chk" style="font-weight:400;margin-top:8px"><input type="checkbox" ${RP.hr?'checked ':''}onchange="srSet('hr',this.checked)"> إخفاء المعكوس كليًا (المستند الأصلي وقيد عكسه) — قد لا يطابق الشهر دفتر الأستاذ</label>`:'')+`</div>`;
};
const srNote=()=>{const a=Object.values(srNM().acc||{});return `<p class="sr-note">المبيعات = صافي حسابات المبيعات في دفتر الأستاذ${a.length?' ('+esc(a.join('، '))+')':''} من فواتير المبيعات والقيود اليدوية وأي مديول آخر، قبل الضريبة ومردودات المبيعات مخصومة. كل حركة تُحتسب في شهر قيدها فيطابق كل شهر الدفتر؛ والمستند المعكوس في نفس شهره يُحذف مع عكسه، أما المعكوس في شهر لاحق فيبقى في شهره ويظهر عكسه سالبًا في شهر العكس. اضغط أي رقم لعرض حركاته.</p>`};
/* ---- محتوى الشاشة ---- */
const srBody=()=>{
  const c=srCalc();RP.dd=[];if(!c)return '';
  const{R,C,F,T}=c;RP.oth=c.oth||{};
  if(!F.length)return srCtl()+'<div class="box mu">لا توجد مبيعات تطابق الفترة والتصفية المختارة.</div>'+srNote();
  const nInv=srCnt(T),inN=T.n-T.out;
  const cards=[['صافي المبيعات (قبل الضريبة)',f(T.n)],['عدد الفواتير',nInv],['متوسط الفاتورة',nInv?f(inN/nInv):'—']];
  if(T.ds>0.004)cards.push(['الخصومات الممنوحة',f(T.ds)]);
  if(Math.abs(T.out)>0.004)cards.push(['مبيعات من خارج الفواتير (قيود/مديولات أخرى)',f(T.out)]);
  if(Math.abs(T.rev)>0.004)cards.push(['عكس مستندات بتاريخ لاحق (سالب)',f(T.rev)]);
  return srCtl()+`<div class="cards">${cards.map(k=>`<div class="card"><small>${k[0]}</small><h2>${k[1]}</h2></div>`).join('')}</div>`+srChart(F)
    +`<div class="box"><h3>المبيعات حسب ${esc(R.t)}${C?' × '+esc(C.t):''}</h3>${srPivot(c)}</div>`+srNote();
};
V.s_rep=()=>{
  if(!SL().linked)return noLink('تقارير المبيعات');
  srCss();
  if(!RP.init){RP.init=1;RP.from=today().slice(0,4)+'-01-01';RP.to=today()}
  const key=srKey(),stale=RP.data&&RP.dv!==null&&D&&D.v&&RP.dv!==D.v;
  if(!RP.busy&&(!RP.data||RP.lk!==key||stale)&&RP.errk!==key){RP.busy=true;setTimeout(()=>srFetch(key),0)}
  let body;
  if(RP.busy&&!RP.data)body='<div class="box mu">جارٍ تحميل المبيعات من حسابات المبيعات في الدفتر…</div>';
  else if(RP.err&&RP.errk===key)body=`<div class="box" style="color:#b3261e">${esc(RP.err)}</div>`;
  else if(RP.lk!==key)body='<div class="box mu">جارٍ تحميل المبيعات من حسابات المبيعات في الدفتر…</div>';
  else body=srBody();
  return head('تقارير المبيعات')+srBar()+body;
};
window.srSet=(k,v,w)=>{
  if(k==='f'){if(w)RP.f[v]=w;else delete RP.f[v]}
  else if(k==='dim2')RP.dim2=v===RP.dim?'':v;
  else RP[k]=v;
  if(RP.meas==='q'&&RP.dim!=='item')RP.meas='n';
  render();
};
A.srdim=k=>{if(!srD[k])return;RP.dim=k;if(RP.dim2===k)RP.dim2='';if(RP.meas==='q'&&k!=='item')RP.meas='n';render()};
A.srclr=()=>{RP.f={};render()};
A.srq=k=>{const r=srQR(k);RP.from=r[0];RP.to=r[1];RP.errk='';render()};
A.srun=()=>{const o=rd('#srf');if(o.from&&o.to&&o.to<o.from){toast('تاريخ النهاية قبل البداية',1);return}RP.from=o.from;RP.to=o.to;RP.lk='';RP.errk='';render()};
/* تفاصيل الحركات خلف أي رقم (صف أو خلية) */
const srPartyOf=x=>x.pi?(srNM().party||{})[(x.pt||'cust')+':'+x.pi]||'':'';
const srWhat=x=>x.i?(srNM().item||{})[x.i]||'':(x.m||'');
const srDoc=x=>{const no=x.no||x.jn||'—',tag=srIsRev(x)?' <small class="mu">(عكس)</small>':'';return((x.iv||x.jn)?ddl('srdoc',(x.iv||'')+'|'+(x.jn||''),esc(no),x.iv?'فتح الفاتورة':'فتح القيد'):esc(no))+tag};
A.srdd=i=>{
  const d=RP.dd[+i];if(!d||!RP.data)return;
  const R=srD[RP.dim]||srD.month,C=(RP.dim2&&RP.dim2!==RP.dim&&srD[RP.dim2])||null;
  const L=RP.data.facts.filter(x=>srPass(x)&&R.key(x)===d.r&&(d.c==null||!C||(d.c==='__oth'?RP.oth[C.key(x)]:C.key(x)===d.c)));
  let s=0;L.forEach(x=>{s+=x.n});
  const rows=L.slice(0,400).map(x=>[esc(x.d),srDoc(x),esc(srPartyOf(x))||'—',esc(srWhat(x))||'—',x.q?srQ(x.q)+(x.u?' '+esc(x.u):''):'—',f(x.n)]);
  mdl(R.t+': '+srLab(R,d.r)+(d.c!=null&&C?' — '+C.t+': '+(d.c==='__oth'?'أخرى':srLab(C,d.c)):''),
    `<p>عدد الحركات: <b>${L.length}</b> — صافي المبيعات: <b>${f(s)}</b></p><div class="full" style="overflow-x:auto">${tbl(['التاريخ','المستند','الطرف','البيان','الكمية','صافي المبيعات'],rows)}</div>`
    +(L.length>400?'<p class="mu">يُعرض أول 400 حركة فقط؛ أضف تصفية أو ضيّق الفترة.</p>':''),null);
};
A.srdoc=s=>{const p=String(s||'').split('|'),iv=p[0],jn=p[1];if(iv&&sfind(iv)){A.vsi(iv);return}if(jn&&A.vje2)A.vje2(jn);else toast('تعذّر فتح المستند',1)};
/* طباعة / Excel: نفس الجدول الظاهر (بالتجميع والتصفية الحاليين) */
const srOut=x=>{
  const c=srCalc();if(!c||!c.F.length){toast('لا توجد بيانات للطباعة',1);return}
  const R=c.R,C=c.C,fl=Object.keys(RP.f).filter(k=>RP.f[k]&&srD[k]).map(k=>srD[k].t+': '+srLab(srD[k],RP.f[k]==='~'?'':RP.f[k]));
  const html=printHead('تقرير المبيعات')+`<p><b>الفترة:</b> ${esc(RP.from||'البداية')} إلى ${esc(RP.to||'اليوم')}</p><p><b>التجميع:</b> حسب ${esc(R.t)}${C?' × '+esc(C.t):''}</p>`
    +(fl.length?`<p><b>التصفية:</b> ${esc(fl.join(' — '))}</p>`:'')+(RP.hr?'<p><b>ملاحظة:</b> المستندات المعكوسة مخفاة كليًا</p>':'')+`<p><b>صافي المبيعات (قبل الضريبة):</b> ${f(c.T.n)} — عدد الفواتير: ${srCnt(c.T)}</p>`
    +srPivot(c,true)+`<p class="mu">المبيعات من حسابات المبيعات في دفتر الأستاذ، قبل الضريبة، دون المستندات المعكوسة.</p>`+printFoot();
  docOut(html,'تقرير المبيعات',x);
};
A.srp=()=>srOut(0);A.srx=()=>srOut(1);

})();
