/* =====================================================================
   مديول المخازن: الأصناف، المخازن، الأرصدة، الاستلام (GRN) من المشتريات،
   طلبات وأذون الصرف، التحويل بين المخازن، الجرد، الرصيد الافتتاحي، فحص السلامة
   ===================================================================== */
(()=>{
const IV=()=>D.inv||{role:'none',cost:false,wh:[],items:[],stock:[],docs:[],pos:[]};
const itm=id=>IV().items.find(i=>i.id==id)||D.catalog.find(i=>i.id==id)||{};
const whn=id=>(IV().wh.find(w=>w.id==id)||{}).name||'—';
const iname=id=>{const i=itm(id);return i.code?i.code+' · '+i.name:'—'};
const unit=id=>itm(id).unit||'';
const isM=()=>iis('admin','manager')||is('admin');
const ro=()=>iis('admin','manager','storekeeper')||is('admin');   // يستطيع تنفيذ حركات
const roleOf=()=>is('admin')?'admin':ir();
const actWh=()=>IV().wh.filter(w=>w.active);
const DT={REQ:'طلب صرف',ISS:'إذن صرف',GRN:'إذن استلام',TRF:'تحويل مخزني',CNT:'جرد',OPN:'رصيد افتتاحي',DNI:'استلام عيني'};
const docs=t=>IV().docs.filter(d=>d.type==t);
const vdoc=id=>IV().docs.find(d=>d.id==id);
const accLabel=id=>{const a=((D.acc||{}).accounts||[]).find(z=>z.id===id);return a?(a.code+' · '+a.name):(id||'')};
const stockSummary=(wh,item)=>{let q=0,v=0;IV().stock.forEach(s=>{if(s.item==item&&(!wh||s.wh==wh)){q+=+s.q||0;v+=+s.v||0}});q=Math.round(q*1000)/1000;v=Math.round(v*100)/100;return{q,v,avg:q>0?Math.round(v/q*10000)/10000:0}};
const stk=(wh,item)=>stockSummary(wh,item).q;

MODS.inv={title:'المخازن',has:()=>D.user.mods.inv,nav:()=>{
  const r=roleOf();
  if(r=='requester')return[['i_dash','لوحة التحكم'],['i_req','طلبات الصرف']];
  const N=[['i_dash','لوحة التحكم'],['i_stock','الأرصدة'],['i_req','طلبات الصرف'],['i_grn','الاستلام'],['i_iss','الصرف'],['i_trf','التحويلات'],['i_cnt','الجرد'],['i_items','الأصناف']];
  if(r=='admin'||r=='manager')N.push(['i_wh','المخازن']);
  return N;
}};

/* ---------- محرر البنود العام ---------- */
// mode: q = صنف + كمية | opn = صنف + كمية + تكلفة الوحدة (الجرد له شاشته الخاصة أسفل الملف)
const ityp=i=>(i&&i.type)||'مخزني';
const iopts=(s,all)=>'<option value="">— اختر الصنف —</option>'+IV().items.filter(i=>(i.active||i.id==s)&&(all||ityp(i)==='مخزني')).map(i=>`<option value="${esc(i.id)}"${bcA(i)}${i.id==s?' selected':''}>${esc(i.code)} · ${esc(i.name)}</option>`).join('');
const lrow=(mode,x={})=>{const sel=`<select class="li" style="min-width:200px">${iopts(x.item)}</select>`,
  qi=`<input class="lq" type="number" min="0" step="any" value="${x.q??''}" style="width:90px">`;
  let cells=`<td>${sel}<div class="sub av"></div></td><td class="un">${esc(unit(x.item))}</td>`;
  if(mode=='opn')cells+=`<td>${qi}</td><td><input class="lc" type="number" min="0" step="any" value="${x.c??''}" style="width:100px"></td>`;
  else cells+=`<td>${qi}</td>`;
  return `<tr>${cells}<td><button type="button" class="b s r" onclick="this.closest('tr').remove()">✕</button></td></tr>`};
const lhead={q:['الصنف','الوحدة','الكمية'],opn:['الصنف','الوحدة','الكمية','تكلفة الوحدة']};
const led=(mode,rows)=>`<div class="full" style="overflow-x:auto"><table id="le" data-mode="${mode}"><thead><tr>${lhead[mode].map(h=>`<th>${h}</th>`).join('')}<th></th></tr></thead><tbody>${(rows&&rows.length?rows:[{}]).map(x=>lrow(mode,x)).join('')}</tbody></table><button type="button" class="b o s" style="margin-top:6px" onclick="ladd()">+ إضافة صنف</button></div>`;
(window.LVR=window.LVR||{}).le=()=>lrow($('#le').dataset.mode==='opn'?'opn':'q'); /* قوائم البنود تُحدَّث لحظيًا بالتكويد الجديد (mod-live.js) */
window.ladd=()=>{const m=$('#le').dataset.mode;$('#le tbody').insertAdjacentHTML('beforeend',lrow(m));icalc()};
const lget=()=>{const m=$('#le').dataset.mode;return $$('#le tbody tr').map(r=>({item:r.querySelector('.li').value,q:r.querySelector('.lq').value,c:(r.querySelector('.lc')||{}).value})).filter(x=>x.item||x.q!=='')};
// عرض المتاح/الرصيد الدفتري حسب المخزن المختار في نفس النافذة
window.icalc=()=>{const t=$('#le');if(!t)return;const m=t.dataset.mode,w=($('#m [name=wh]')||{}).value;
  t.querySelectorAll('tbody tr').forEach(r=>{const id=r.querySelector('.li').value;r.querySelector('.un').textContent=unit(id);
    const av=r.querySelector('.av');
    if(av)av.textContent=!id?'':(m=='q'&&iis('requester')&&!is('admin')?'المتاح بالمخازن: '+q3(D.avail[id]||0):(w?'المتاح بالمخزن: '+q3(stk(w,id)):'المتاح بالمخازن: '+q3(D.avail[id]||0)))});
};
const prevHook=mdlHook;mdlHook=()=>{prevHook&&prevHook();icalc()};
dlg.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.matches('#le .li,#m [name=wh]'))icalc();
  if(t.matches('#dirIssue .li'))window.dirCalc&&window.dirCalc();
  if(t.name=='poId')A.grnFill();
});
const lines=(it,mode)=>{
  const cost=IV().cost,isDirectIssue=mode==='iss'&&it.some(x=>x.price!=null),h=['م','الصنف'];
  if(isDirectIssue)h.push('البيان','الوحدة','الكمية','القيمة','الإجمالي');
  else {h.push('الوحدة');if(mode=='grn')h.push('البيان','الكمية','المعامل');else h.push('الكمية');}
  /* طلب الصرف: عمود «المصروف حتى الآن» يُضاف للصفوف عند توفره، فيجب أن يكون له رأس يطابقه */
  if(mode=='req'&&it.some(x=>x.i!=null))h.push('المصروف');
  if(cost&&mode!='req')h.push(mode=='opn'?'تكلفة الوحدة':'تكلفة المخزون');
  return tbl(h,it.map((x,n)=>{
    if(mode=='grn'){const r=[n+1,x.ns?'<small class="mu">خدمة / غير مخزني</small>':esc(iname(x.item)),esc(x.ns?x.u:unit(x.item)),esc(x.d),q3(x.q),x.ns?'—':q3(x.cf)];if(cost)r.push(f(x.v));return r}
    if(isDirectIssue){const r=[n+1,esc(iname(x.item)),esc(x.n||''),esc(unit(x.item)),q3(x.q),f(x.price||0),f(x.amount||0)];if(cost)r.push(f(x.v||0));return r}
    const r=[n+1,esc(iname(x.item)),esc(unit(x.item)),q3(x.q)];
    if(mode=='req'){const g=x.i;if(g!=null)r.push(q3(g))}
    if(cost&&mode=='opn')r.push(f(x.c));else if(cost&&mode!='req')r.push(x.v==null?'—':f(x.v));
    return r}));
};

/* ---------- الأرصدة ---------- */
let swf='';
V.i_stock=()=>{const cost=IV().cost,h=['الكود','الصنف','الوحدة','الرصيد','الحد الأدنى','الحالة'];if(cost)h.push('متوسط التكلفة','القيمة');h.push('');
  const wopt='<option value="">كل المخازن</option>'+sortCodesInactiveLast(IV().wh).map(w=>`<option value="${esc(w.id)}"${w.id==swf?' selected':''}>${esc(w.name)}</option>`).join('');
  const rows=sortCodesInactiveLast(IV().items.filter(i=>i.active||stk(swf,i.id))).map(i=>{const b=stockSummary(swf,i.id),q=b.q,v=b.v;
    const low=i.min>0&&q<=i.min,r=[esc(i.code),esc(i.name),esc(i.unit),ddl('why',WHY('i',i.id,{p:'q',a:swf}),q3(q),'الحركات المكوِّنة للرقم'),q3(i.min),low?'<span class="st" style="background:#fde2e2;color:#a11">تحت الحد</span>':'<span class="st">طبيعي</span>'];
    if(cost)r.push(b.avg>0?ddl('why',WHY('i',i.id,{p:'avg',a:swf}),f(b.avg),'الحركات المكوِّنة للرقم'):'—',ddl('why',WHY('i',i.id,{p:'v',a:swf}),f(v),'الحركات المكوِّنة للرقم'));r.push(btn('card',i.id,'كشف حساب','o'));return r});
  return head('أرصدة المخازن','',' ',`<select class="sel-sm" onchange="swf_(this.value)">${wopt}</select>`)+`<div class="box">${tbl(h,rows)}</div>`};
window.swf_=v=>{swf=v;render()};
let CARD_ITEM='';
const cardRowsHtml=(j,cost)=>{
  const h=['التاريخ','النوع','المستند','المخزن'];if(j.mode!=='value')h.push('الكمية','الرصيد الكمي');if(j.mode!=='qty'&&cost)h.push('القيمة','الرصيد القيمي');
  return tbl(h,j.rows.map(r=>{const a=[r.date,esc(({MIS:'صرف للإنتاج',MRT:'مرتجع إنتاج',MFR:'استلام منتج تام','REV-MIS':'عكس صرف إنتاج','REV-MRT':'عكس مرتجع إنتاج','REV-MFR':'عكس استلام منتج','CNT-ADJ':'تسوية جرد','CNT-VAL':'استكمال تكلفة جرد','CNT-UNDO':'إلغاء تسوية جرد','NEG-SETTLE':'تسوية تكلفة بيع بالسالب','REV-NEG-SETTLE':'عكس تسوية بيع بالسالب'})[r.type]||r.type),esc(r.docNo),esc(whn(r.wh))];if(j.mode!=='value')a.push(q3(r.qty),q3(r.bq));if(j.mode!=='qty'&&cost)a.push(f(r.value),f(r.bv));return a}));
};
const cardFetch=async()=>api('stockCard',HR.p({item:CARD_ITEM,wh:swf||undefined,from:($('#m [name=cardFrom]')||{}).value||'',to:($('#m [name=cardTo]')||{}).value||'',mode:($('#m [name=cardMode]')||{}).value||'both',hideRev:($('#m [name=hideRev]')||{}).checked!==false}));
A.card=async(i,ttl)=>{try{CARD_ITEM=i;const j=await api('stockCard',HR.p({item:i,wh:swf||undefined,mode:'both',hideRev:true})),cost=IV().cost;
  mdl((ttl||'كشف حساب الصنف')+': '+j.item.code+' · '+j.item.name,`<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','cardFrom','','date')}${fld('إلى تاريخ','cardTo','','date')}${cost?sel('طريقة العرض','cardMode',[['qty','كمية'],['value','قيمة'],['both','كمية وقيمة']],'both'):''}${HR.box()}<button type="button" class="b" data-a="cardf">عرض النتائج</button></div><div class="full mu" id="cardtot"></div><div class="full" id="cardbody" style="overflow-x:auto">${cardRowsHtml(j,cost)}</div><div class="full"><button class="b g" data-a="cardp" data-i="${esc(i)}">طباعة</button> <button class="b g" data-a="cardx" data-i="${esc(i)}">Excel</button></div>`,null);A.cardTotals(j)}catch(e){toast(e.message,1)}};
A.mvi=i=>A.why(WHY('i',i,{p:'q'})); /* رصيد صنف في كل المخازن */
A.cardTotals=j=>{const b=$('#cardtot');if(!b)return;b.innerHTML='رصيد أول المدة: '+(j.mode==='value'?f(j.openingV):q3(j.openingQ))+' — رصيد آخر المدة: '+(j.mode==='value'?f(j.closingV):q3(j.closingQ));};
A.cardf=async()=>{try{const j=await cardFetch(),b=$('#cardbody');if(b)b.innerHTML=cardRowsHtml(j,IV().cost);A.cardTotals(j)}catch(e){toast(e.message,1)}};
const cardOut=async(i,x)=>{try{const j=await api('stockCard',HR.p({item:i,wh:swf||undefined,from:($('#m [name=cardFrom]')||{}).value||'',to:($('#m [name=cardTo]')||{}).value||'',mode:($('#m [name=cardMode]')||{}).value||'both',hideRev:($('#m [name=hideRev]')||{}).checked!==false})),cost=IV().cost;docOut(printHead('كشف حساب الصنف — '+j.item.name)+cardRowsHtml(j,cost)+`<p>رصيد أول المدة: ${j.mode==='value'?f(j.openingV):q3(j.openingQ)} — رصيد آخر المدة: ${j.mode==='value'?f(j.closingV):q3(j.closingQ)}</p>`+printFoot(),'كشف حساب '+j.item.name,x?1:0)}catch(e){toast(e.message,1)}};
A.cardp=i=>cardOut(i,0);A.cardx=i=>cardOut(i,1);

/* ---------- عرض مستند + طباعة + عكس ---------- */
const hdr=d=>kv('الرقم',d.no)+kv('النوع',DT[d.type])+kv('الحالة',d.st)+kv('التاريخ',d.date)+(d.wh?kv(d.type=='TRF'?'من مخزن':'المخزن',whn(d.wh)):'')+(d.wh2?kv('إلى مخزن',whn(d.wh2)):'')+(d.refNo?kv('المرجع',d.refNo):'')+(d.party&&!(d.type=='ISS'&&d.partyAcc)?kv(d.type=='GRN'?'المورد':'الجهة / المستلم',d.type=='REQ'?dpl(d.party):d.party):'')+(d.partyAcc?kv('الحساب المقابل',accLabel(d.partyAcc)):'')+(d.proj?kv('الفرع',pjl(d.proj)):'')+(d.dn?kv('رقم إذن التسليم',d.dn):'')+kv('أعدّه',d.byName)+(d.actBy?kv('آخر إجراء بواسطة',d.actBy):'')+(d.reason?kv('السبب / الملاحظة',d.reason):'')+(d.rev?kv('العكس',String(d.rev).split('|').slice(1).join(' — ')):'');
A.vd=i=>{const d=vdoc(i);if(d&&d.type==='CNT')return A.cvw(i);const m={REQ:'req',ISS:'iss',GRN:'grn',TRF:'trf',OPN:'opn',DNI:'opn'}[d.type];
  const it=d.type=='REQ'?d.items.map((x,n)=>Object.assign({},x,{i:(d.iss||[])[n]||0})):d.items;
  mdl(DT[d.type]+' '+d.no,hdr(d)+`<div class="full" style="overflow-x:auto">${lines(it,m=='req'?'req':m)}${d.type=='REQ'?'<p class="mu">آخر عمود: الكمية المصروفة حتى الآن</p>':''}</div>`+(d.note?`<div class="full"><label>ملاحظات</label>${esc(d.note)}</div>`:'')+attBox(d.type=='REQ'?'REQ':'DOC',d.id),null)};
A.pd=(i,x)=>{const d=vdoc(i);if(d&&d.type==='CNT')return A.cpr(i,x);const m={ISS:'iss',GRN:'grn',TRF:'trf',REQ:'req',OPN:'opn',DNI:'opn'}[d.type],cost=IV().cost;
  const it=d.type=='REQ'?d.items.map((x,n)=>Object.assign({},x,{i:(d.iss||[])[n]||0})):d.items;
  const P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'';
  docOut(printHead(DT[d.type])+`<div class="g"><div>${P('الرقم',d.no)+P('التاريخ',d.date)+P('الحالة',d.st)}</div><div>${P(d.type=='TRF'?'من مخزن':'المخزن',d.wh?whn(d.wh):'')+P('إلى مخزن',d.wh2?whn(d.wh2):'')}</div><div>${P('المرجع',d.refNo)+(d.party&&!(d.type=='ISS'&&d.partyAcc)?P(d.type=='GRN'?'المورد':'الجهة / المستلم',d.type=='REQ'?dpl(d.party):d.party):'')+(d.partyAcc?P('الحساب المقابل',accLabel(d.partyAcc)):'')}</div><div>${P('الفرع',pjl(d.proj))+P('رقم إذن التسليم',d.dn)}</div></div>`+lines(it,m)+(d.note?`<p><b>ملاحظات:</b> ${esc(d.note)}</p>`:'')+`<div class="sg"><div>أعدّه<br>${esc(d.byName)}</div><div>أمين المخزن</div><div>المستلم / المعتمد</div></div>`+printFoot(),DT[d.type]+' '+d.no,x)};
A.pdx=i=>A.pd(i,1);
A.rev=i=>{const d=vdoc(i);mdl('عكس '+DT[d.type]+' '+d.no,`<div class="full mu">يُنشئ حركة عكسية في دفتر المخزون (لا يحذف المستند الأصلي) ويعيد حالة ${d.type=='GRN'?'أمر التوريد':'طلب الصرف'}.</div>`+revFld(i)+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب العكس',1);return false}return run('reverseDoc',{id:i,reason:r,revDate:rd().revDate||undefined},'تم عكس المستند')},'تأكيد العكس')};
const rvBtn=d=>isM()&&d.st=='مرحّل'?btn('rev',d.id,'عكس','r'):'';

/* ---------- طلبات الصرف ---------- */
V.i_req=()=>{const me=D.user.username,can=['admin','manager','storekeeper','requester'].includes(roleOf());
  return head('طلبات الصرف',can?'nreq':'','+ طلب صرف جديد')+`<div class="box">${tbl(['الرقم','التاريخ','الطالب','الجهة','الفرع','الحالة','إجراءات'],docs('REQ').map(x=>{const own=x.by==me;let b=btn('vd',x.id,'عرض','o');
    if(x.st=='جديد'&&isM()&&(!own||is('admin')))b+=btn('rok',x.id,'اعتماد')+btn('rrj',x.id,'رفض','r');
    if((own||is('admin'))&&['جديد','مرفوض'].includes(x.st))b+=btn('nreq',x.id,x.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o');
    if(['معتمد','مصروف جزئيًا'].includes(x.st)&&ro())b+=btn('iss',x.id,'صرف','g');
    if(x.st=='جديد'||x.st=='مرفوض'){if(own||isM())b+=btn('rcn',x.id,'إلغاء','o')}else if(x.st=='معتمد'&&isM())b+=btn('rcn',x.id,'إلغاء','o');
    return[x.no,x.date,esc(x.byName),esc(x.type=='REQ'||!x.type?dpl(x.party):x.party),esc(pjl(x.proj)),st(x.st)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),b]}))}</div>`};
A.nreq=i=>{const x=i?vdoc(i):{items:[],date:today()};mdl(i?'تعديل طلب صرف':'طلب صرف جديد',dsl('الجهة / القسم الطالب',x.party)+fld('التاريخ','date',x.date,'date')+psl('الفرع',x.proj,'full')+led('q',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=lget().filter(z=>z.item||z.q!=='');
  if(!o.dept.trim()||!it.length){toast('أدخل الجهة وصنفًا واحدًا على الأقل',1);return false}if(it.some(z=>!z.item||!(+z.q>0))){toast('اختر الصنف وأدخل كمية أكبر من صفر لكل بند',1);return false}
  return run('saveReq',{...o,items:it.map(z=>({item:z.item,q:+z.q})),id:i||undefined,ver:x.ver},'تم حفظ الطلب')})};
A.rok=i=>{if(confirm('اعتماد طلب الصرف؟'))run('decideReq',{id:i,ver:vdoc(i).ver,decision:'معتمد'},'تم اعتماد الطلب')};
A.rrj=i=>mdl('رفض طلب الصرف '+vdoc(i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decideReq',{id:i,ver:vdoc(i).ver,decision:'مرفوض',reason:r},'تم رفض الطلب')},'تأكيد الرفض');
A.rcn=i=>{if(confirm('تأكيد إلغاء طلب الصرف؟'))run('cancelReq',{id:i,ver:vdoc(i).ver},'تم إلغاء الطلب')};

/* ---------- الصرف (ISS) ---------- */
/* الصرف المباشر = بلا طلب صرف ولا فاتورة مبيعات. دورته كالفواتير: مسودة ← ترحيل ← إعادة فتح للتعديل (مدير النظام) */
const isDir=x=>x.type==='ISS'&&!x.refId&&(!!x.partyAcc||!x.refNo),oldV=x=>x.st==='معكوس'&&/^نسخة قبل التعديل/.test(x.reason||'');
const issActs=x=>btn('vd',x.id,'عرض','o')+(isM()&&isDir(x)&&x.st==='مسودة'?btn('diss',x.id,'تعديل','o')+btn('issp',x.id,'ترحيل','g')+btn('issd',x.id,'حذف','r'):btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g'))+(canA('i_iss','reopenIss')&&isDir(x)&&x.st==='مرحّل'?btn('issr',x.id,'إعادة فتح للتعديل','o'):'')+rvBtn(x);
V.i_iss=()=>head('أذون الصرف',isM()?'diss':'',' + صرف مباشر (بدون طلب)')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','الطلب','الحساب المقابل','الحالة','إجراءات'],docs('ISS').map(x=>[esc(x.no)+(oldV(x)?'<br><small class="mu">نسخة قبل التعديل</small>':''),x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),st(x.st)+(x.st==='مسودة'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),issActs(x)]))}</div>`;
A.issp=i=>{const d=vdoc(i),t=d.items.reduce((s,x)=>s+(+x.amount||0),0);mdl('ترحيل إذن الصرف '+d.no,kv('المخزن',whn(d.wh))+kv('التاريخ',d.date)+kv('الحساب المقابل',d.party)+kv('القيمة',f(t))+`<div class="full mu">يُخصم ${d.items.length} صنف من المخزن بمتوسط التكلفة ويُنشأ قيد الصرف بتاريخ الإذن.</div>`,()=>run('postIssue',{id:i,ver:d.ver},'تم ترحيل إذن الصرف').then(r=>r!==false),'ترحيل الصرف')};
A.issd=i=>{const d=vdoc(i);if(confirm('حذف مسودة إذن الصرف '+d.no+'؟'+(/^أُعيد فتحه/.test(d.reason||'')?'\nالإذن الأصلي معكوس بالفعل، فحذف المسودة يعني إلغاء الصرف نهائيًا.':'')))run('delIss',{id:i,ver:d.ver},'تم حذف المسودة')};
A.issr=i=>{const d=vdoc(i);mdl('إعادة فتح إذن الصرف '+d.no+' للتعديل',`<div class="full mu">لمدير النظام أو لمن مُنح هذا الخيار. يُعكس القيد والمخزون ثم يعود الإذن <b>مسودة</b> بنفس رقمه، تعدّل المخزن والأصناف والكميات والقيم والحساب المقابل ثم تُعيد ترحيله. لا يتم داخل فترة مقفلة.</div>`+revFld(i)+fld('سبب إعادة الفتح (إلزامي)','reason','','ta','full'),()=>{const o=rd(),r=o.reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('reopenIss',{id:i,ver:d.ver,reason:r,revDate:o.revDate||undefined},'أُعيد الإذن مسودة للتعديل').then(z=>{if(z&&z.id)setTimeout(()=>A.diss(z.id),80);return z!==false})},'إعادة فتح')};
const whSel=(v)=>{const a=actWh().filter(w=>iis('admin','manager')||is('admin')||(D.user.wh||[]).includes('*')||(D.user.wh||[]).includes(w.id));return sel('المخزن','wh',a.map(w=>[w.id,w.name]),v||mainWhId(a));};
A.iss=i=>{const r=vdoc(i),rem=r.items.map((x,n)=>({item:x.item,rem:Math.round((x.q-((r.iss||[])[n]||0))*1000)/1000})).filter(x=>x.rem>0);
  mdl('صرف على الطلب '+r.no,`<div class="full mu">الجهة: ${esc(dpl(r.party))} — يتم تحديد الكمية المصروفة لكل صنف (الافتراضي = المتبقي من الطلب).</div>`+whSel()+fld('التاريخ','date',today(),'date')+fld('المستلم (اختياري)','party',r.party)+
  `<div class="full" style="overflow-x:auto"><table id="le" data-mode="iss"><thead><tr><th>الصنف</th><th>الوحدة</th><th>المتبقي بالطلب</th><th>الكمية المصروفة</th></tr></thead><tbody>${rem.map(x=>`<tr data-i="${esc(x.item)}"><td>${esc(iname(x.item))}<input class="li" type="hidden" value="${esc(x.item)}"><div class="sub av"></div></td><td class="un">${esc(unit(x.item))}</td><td>${q3(x.rem)}</td><td><input class="lq" type="number" min="0" step="any" value="${x.rem}" style="width:90px"></td></tr>`).join('')}</tbody></table></div>`+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),it=$$('#le tbody tr').map(t=>({item:t.dataset.i,q:+t.querySelector('.lq').value||0})).filter(x=>x.q>0);
    if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length){toast('أدخل كمية لصنف واحد على الأقل',1);return false}
    return run('postIssue',{reqId:i,wh:o.wh,date:o.date,party:o.party,note:o.note,items:it},'تم ترحيل إذن الصرف')},'ترحيل الصرف')};
const dirAccs=()=>((D.acc||{}).accounts||[]).filter(a=>a.active&&!['INV','AP','AR','SUP_AR','SAL_PAY'].includes(a.sys)&&['asset','expense'].includes(a.type)&&(!a.cash||((D.acc||{}).banks||[]).some(b=>b.acc==a.id)));
const dirPtyO=acc=>{const p=PTY.of(acc);if(!p)return '';let o;if(p.k==='bnk'){const L=PTY.bnk(acc);o=(L.length===1?'':'<option value="">— اختر الخزينة / البنك —</option>')+L.map(b=>`<option value="${esc(b.id)}"${L.length===1?' selected':''}>${esc(b.code+' · '+b.name+' ('+b.kind+')')}</option>`).join('')}
  else o=`<option value="">— اختر ${esc(p.l)} —</option>`+PTY.list(p.k).map(z=>`<option value="${esc(z[0])}">${esc(z[1])}</option>`).join('');
  return o};
/* الطرف المرتبط بالحساب المقابل: يظهر بجانبه (على يساره) عند اختيار حساب مرتبط بأطراف (خزينة/بنك، موظف، أصل مكوَّد) بنفس قاعدة قيود اليومية */
window.dirPty=keep=>{const m=$('#m'),box=m&&m.querySelector('.dr-pt');if(!box)return;const acc=(m.querySelector('[name=partyAcc]')||{}).value,p=(acc&&window.PTY)?PTY.of(acc):null,se=box.querySelector('select'),lb=box.querySelector('label');
  if(!p){box.hidden=true;se.innerHTML='';box.dataset.k='';return}
  se.innerHTML=dirPtyO(acc);if(keep&&[...se.options].some(z=>z.value===keep))se.value=keep;lb.textContent=p.l+' *';box.dataset.k=p.k;box.hidden=false};
dlg.addEventListener('change',e=>{if(e.target&&e.target.name==='partyAcc'&&e.target.closest&&e.target.closest('#m'))window.dirPty()});
const dirRow=(x={})=>`<tr><td><select class="li" style="min-width:190px">${iopts(x.item)}</select><div class="sub av"></div></td><td><input class="dn" maxlength="200" value="${esc(x.n||'')}" placeholder="البيان" style="min-width:140px"></td><td class="un">${esc(unit(x.item))}</td><td><input class="lq" type="number" min="0" step="any" value="${x.q??''}" style="width:85px"></td><td><input class="dp" type="number" min="0" step="any" value="${x.price??''}" style="width:100px"></td><td class="dtot">0.00</td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();dirCalc()">×</button></td></tr>`;
window.dirCalc=()=>{$$('#dirIssue tbody tr').forEach(r=>{const q=+r.querySelector('.lq').value||0,p=+r.querySelector('.dp').value||0,id=r.querySelector('.li').value,w=($('#m [name=wh]')||{}).value,allowNeg=D.settings&&(D.settings.allowNegativeStock===true||String(D.settings.allowNegativeStock).toLowerCase()==='true');r.querySelector('.dtot').textContent=f(q*p);r.querySelector('.un').textContent=unit(id);const av=r.querySelector('.av');if(av){if(!id)av.textContent='';else if(!w)av.textContent='اختر المخزن';else{const have=stk(w,id);av.innerHTML='المتاح في المخزن: <b>'+q3(have)+'</b>'+(q>have?(allowNeg?' <span style="color:#986000">— سيسمح بالصرف بالسالب</span>':' <span style="color:#b3261e">— رصيد غير كافٍ</span>'):'')}}})};window.dirAdd=()=>{$('#dirIssue tbody').insertAdjacentHTML('beforeend',dirRow());dirCalc()};
dlg.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#dirIssue'))window.dirCalc()});
window.LVR.dirIssue=()=>dirRow();(window.LVH=window.LVH||{}).partyRef=e=>{const b=e.closest('.dr-pt'),acc=($('#m [name=partyAcc]')||{}).value;return b&&!b.hidden&&acc?dirPtyO(acc):null};
A.diss=async i=>{try{if(window.PTY)await PTY.load()}catch(e){}
  const x=i?vdoc(i):null;if(i&&(!x||x.st!=='مسودة'))return;
  mdl(x?'تعديل إذن الصرف '+x.no:'صرف مباشر بدون طلب (مدير المخازن)',`<div class="full mu">يسجل الصرف على الحساب المقابل بسعره/قيمته، ويُخفض المخزون بمتوسط التكلفة؛ ويثبت الفرق ضمن إيرادات المبيعات وتكلفة المبيعات وفق القيد المحاسبي.</div>`+whSel(x&&x.wh)+fld('التاريخ','date',x?x.date:today(),'date')+`<div class="w2 dr-acc" style="display:flex;gap:10px;align-items:flex-end"><div style="flex:1;min-width:0">${sel('الحساب المقابل','partyAcc',[['','— اختر الحساب المقابل —']].concat(dirAccs().map(a=>[a.id,a.code+' · '+a.name])),x?x.partyAcc:'')}</div><div class="dr-pt" hidden style="flex:1;min-width:0"><label>الطرف</label><select name="partyRef"></select></div></div>`+psl('الفرع',x?x.proj:'')+`<div class="full" style="overflow-x:auto"><table id="dirIssue"><thead><tr><th>الصنف</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>القيمة</th><th>الإجمالي</th><th></th></tr></thead><tbody>${(x&&x.items.length?x.items:[{}]).map(dirRow).join('')}</tbody></table><button type="button" class="b o s" onclick="dirAdd()">+ إضافة صنف</button></div>`+fld('سبب الصرف المباشر (إلزامي)','note',x?x.note:'','ta','full')+sel('بعد الحفظ','issMode',[['post','ترحيل الصرف الآن'],['draft','حفظ كمسودة للتعديل والترحيل لاحقًا']],x?'draft':'post','full'),async()=>{const o=rd(),it=$$('#dirIssue tbody tr').map(r=>({item:r.querySelector('.li').value,q:+r.querySelector('.lq').value||0,n:r.querySelector('.dn').value,price:+r.querySelector('.dp').value||0})).filter(x=>x.item||x.q);
  if(!o.wh||!o.partyAcc||!(o.note||'').trim()){toast('اختر المخزن والحساب المقابل واكتب سبب الصرف',1);return false}
  {const pb=$('#m .dr-pt');if(pb&&!pb.hidden&&!o.partyRef){toast('اختر '+(pb.querySelector('label').textContent||'الطرف').replace(' *',''),1);return false}}
  if(!it.length||it.some(z=>!z.item||!(z.q>0)||!(z.price>=0))){toast('أدخل صنفًا وكمية وقيمة صحيحة لكل سطر',1);return false}
  const now=o.issMode!=='draft';delete o.issMode;
  if(!x&&now)return run('postIssue',{...o,items:it},'تم ترحيل إذن الصرف');
  const j=await run('saveIss',{...o,items:it,id:x?x.id:undefined,ver:x?x.ver:undefined},now?'':'تم حفظ الإذن كمسودة');if(!j)return false;
  if(now){const v=vdoc(j.id);const p=await run('postIssue',{id:j.id,ver:v?v.ver:undefined},'تم حفظ التعديل وترحيل إذن الصرف');if(!p)toast('حُفظ التعديل كمسودة، ولم يتم الترحيل. راجع الرسالة ثم اضغط «ترحيل»',1)}return true},'حفظ');window.dirPty(x&&x.partyRef);window.dirCalc()};

/* ---------- الاستلام (GRN) ---------- */
V.i_grn=()=>head('الاستلام المخزني',ro()?'ngrn':'','+ استلام من أمر توريد')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','أمر التوريد','المورد','إذن التسليم','الحالة','إجراءات'],docs('GRN').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),esc(x.dn),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')+rvBtn(x)]))}</div>`;
A.ngrn=()=>{const P=IV().pos;if(!P.length){toast('لا توجد أوامر توريد معتمدة بانتظار الاستلام',1);return}
  mdl('استلام مخزني من أمر توريد',sel('أمر التوريد','poId',[['','— اختر أمر التوريد —']].concat(P.map(p=>[p.id,p.no+' — '+p.sup+(p.st=='مستلم جزئيًا'?' (جزئي)':'')])),P.length==1?P[0].id:'','full')+whSel()+fld('التاريخ','date',today(),'date')+fld('رقم إذن تسليم المورد','dn')+`<div class="full" id="gl"></div>`+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),ls=$$('#gl tbody tr').map(r=>({pl:+r.dataset.pl,q:+r.querySelector('.gq').value||0,item:r.querySelector('.gi').value,kind:r.querySelector('.gk').value,life:+r.querySelector('.gl').value||0,cf:+r.querySelector('.gc').value||1})).filter(x=>x.q>0);
    if(!o.poId||!o.wh){toast('اختر أمر التوريد والمخزن',1);return false}if(!ls.length){toast('أدخل كمية مستلمة لبند واحد على الأقل',1);return false}
    const bad=ls.find(x=>!x.item&&!x.kind);if(bad){toast('اربط كل بند مستلم بصنف، أو اختر له معالجة (صنف جديد / خدمة / مستهلك)',1);return false}
    const nl=ls.find(x=>!x.item&&x.kind==='nw:أصل'&&!(x.life>0));if(nl){toast('حدّد العمر الإنتاجي (بالأشهر) للأصل الجديد',1);return false}
    return run('postGrn',{poId:o.poId,wh:o.wh,date:o.date,dn:o.dn,note:o.note,lines:ls.map(x=>{const o2={pl:x.pl,q:x.q,cf:x.cf};if(x.item)o2.item=x.item;else if(x.kind.startsWith('nw:'))o2.nw={type:x.kind.slice(3),life:x.life};else{o2.ns=true;o2.kind=x.kind.slice(4)}return o2})},'تم ترحيل الاستلام')},'ترحيل الاستلام');
  A.grnFill()};
const grnRow=r=>{const gi=r.querySelector('.gi'),it=itm(gi.value),t=gi.value?ityp(it):'',k=r.querySelector('.gk');r.querySelector('.gt').innerHTML=gi.value?`<span class="mu">النوع: ${esc(t)} — ${t==='مخزني'?'يدخل المخزن':t==='أصل'?'أصل ثابت':'مصروف'}</span>`:'';k.disabled=!!gi.value;if(gi.value)k.value='';r.querySelector('.gl').hidden=!(k.value==='nw:أصل')};
dlg.addEventListener('change',e=>{const r=e.target&&e.target.closest&&e.target.closest('#gl tr[data-pl]');if(r&&(e.target.classList.contains('gi')||e.target.classList.contains('gk')))grnRow(r)});
/* معامل الاستلام الافتراضي: وحدة بند أمر التوريد = وحدة شراء الصنف */
const grnCf=x=>{const i=itm(x.it),n=s=>String(s||'').trim();return i&&i.pf>0&&n(i.pu)===n(x.u)&&n(x.u)!==n(i.unit)?i.pf:1};
A.grnFill=()=>{const g=$('#gl');if(!g)return;const id=($('#m [name=poId]')||{}).value,p=IV().pos.find(x=>x.id==id);if(!p){g.innerHTML='';return}
  const rec=p.rec||[];
  g.innerHTML=`<div style="overflow-x:auto"><table><thead><tr><th>البيان</th><th>المطلوب</th><th>المستلم سابقًا</th><th>المتبقي</th><th>الكمية المستلمة الآن</th><th>الصنف (من الدليل)</th><th>إن لم يكن له صنف</th><th>معامل التحويل</th></tr></thead><tbody>${p.items.map((x,n)=>{const r=rec[n]||0,m=Math.max(0,Math.round((x.q-r)*1000)/1000);
    return `<tr data-pl="${n}"><td>${esc(x.d)}<br><small class="mu">${esc(x.u)}</small></td><td>${q3(x.q)}</td><td>${q3(r)}</td><td>${q3(m)}</td><td><input class="gq" type="number" min="0" step="any" value="${m}" style="width:90px"></td><td><select class="gi" style="min-width:170px">${iopts(x.it,true)}</select><div class="sub gt"></div></td><td><select class="gk" style="min-width:170px"><option value="">— اختر المعالجة —</option>${x.an?`<option value="svc:${esc(x.k||'خدمة')}" selected>مصروف: ${esc(x.an)}</option>`:''}<option value="nw:مخزني">+ صنف مخزني جديد (يدخل المخزن)</option><option value="nw:مستهلك">+ صنف مستهلك جديد (مصروف)</option><option value="nw:أصل">+ أصل ثابت جديد</option><option value="svc:خدمة">خدمة (مصروف خدمات)</option><option value="svc:مستهلك">مستهلك بدون صنف (مصروف مواد)</option></select> <input class="gl" type="number" min="1" placeholder="العمر بالأشهر" style="width:90px" hidden></td><td><input class="gc" type="number" min="0" step="any" value="${x.cf||grnCf(x)}" style="width:70px" title="كم وحدة مخزنية تساوي وحدة الشراء الواحدة"></td></tr>`}).join('')}</tbody></table><p class="mu">معامل التحويل: عدد وحدات المخزن لكل وحدة شراء (مثال: الشراء بالكرتونة والمخزن بالقطعة → 12). التكلفة تُحسب تلقائيًا من سعر أمر التوريد.</p><p class="mu">نوع الصنف هو الذي يحدد القيد: المخزني → المخزون، المستهلك والخدمة → مصروف، الأصل → الأصول الثابتة. البند بلا صنف (مثل «شاكوش» جديد) اختر له «+ صنف جديد» ليُكوَّد ويُوجَّه صحيحًا.</p></div>`;$$('#gl tr[data-pl]').forEach(grnRow)};

/* ---------- التحويل بين المخازن ---------- */
V.i_trf=()=>{const me=D.user.username;return head('التحويل بين المخازن',ro()?'ntrf':'','+ تحويل جديد')+`<div class="box">${tbl(['الرقم','التاريخ','من','إلى','الحالة','إجراءات'],docs('TRF').map(x=>{let b=btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g');
  if(ro()){if(x.st=='مسودة')b+=btn('ntrf',x.id,'تعديل','o')+btn('tsd',x.id,'إرسال');if(x.st=='مرسل')b+=btn('trc',x.id,'تأكيد الاستلام','g');
    if(x.st=='مسودة'&&(x.by==me||isM()))b+=btn('tcn',x.id,'إلغاء','o');if(x.st=='مرسل'&&isM())b+=btn('tcn',x.id,'إلغاء (إرجاع للمصدر)','o')}
  return[x.no,x.date,esc(whn(x.wh)),esc(whn(x.wh2)),st(x.st),b]}))}</div>`};
A.ntrf=i=>{const x=i?vdoc(i):{items:[],date:today()};const o=actWh().map(w=>[w.id,w.name]);
  mdl(i?'تعديل تحويل':'تحويل مخزني جديد',sel('من مخزن','wh',o.filter(a=>whSel(0).includes('value="'+a[0]+'"')),x.wh||mainWhId(IV().wh))+sel('إلى مخزن','wh2',o,x.wh2||((IV().wh||[]).find(w=>w.id!==(x.wh||mainWhId(IV().wh)))||{}).id||'')+fld('التاريخ','date',x.date,'date')+led('q',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const v=rd(),it=lget();
    if(!v.wh||!v.wh2||v.wh==v.wh2){toast('اختر مخزنين مختلفين',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0))){toast('أضف أصنافًا بكميات أكبر من صفر',1);return false}
    return run('saveTrf',{...v,items:it.map(z=>({item:z.item,q:+z.q})),id:i||undefined,ver:x.ver},'تم حفظ التحويل')})};
A.tsd=i=>{if(confirm('إرسال التحويل؟ سيُخصم من المخزن المصدر فورًا.'))run('sendTrf',{id:i,ver:vdoc(i).ver},'تم إرسال التحويل')};
A.trc=i=>{if(confirm('تأكيد استلام التحويل في المخزن المستلم؟'))run('receiveTrf',{id:i,ver:vdoc(i).ver},'تم استلام التحويل')};
A.tcn=i=>{const d=vdoc(i);if(d.st=='مسودة'){if(confirm('إلغاء التحويل؟'))run('cancelTrf',{id:i,ver:d.ver},'تم الإلغاء');return}
  mdl('إلغاء التحويل '+d.no,revFld(i)+fld('سبب الإلغاء (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return run('cancelTrf',{id:i,ver:d.ver,reason:r,revDate:rd().revDate||undefined},'تم الإلغاء وإرجاع الكميات')},'تأكيد الإلغاء')};

/* ---------- الجرد ----------
   القائمة ← إعداد (مخزن وتاريخ ونطاق) ← ورقة العد (كميات فقط بلا أي تكلفة) ← تقديم ← مراجعة الفروق واعتمادها.
   بنود الجرد لا تصل مع بيانات النظام العامة؛ تُقرأ من الخادم عند فتح المحضر (cntGet). */
const CK={all:'شامل',cat:'تصنيفات محددة',neg:'الأرصدة السالبة',pick:'أصناف مختارة'};
const arN=s=>String(s==null?'':s).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toLowerCase();
/* بحث بأي جزء من أي كلمة: كل ما كُتب يجب أن يظهر في الاسم أو الكود أو الباركود، بأي ترتيب */
const hayOf=i=>{const x=itm(i);return arN([x.name,x.code,x.barcode,x.nameEn,x.cat].filter(Boolean).join(' '))};
const hit=(h,q)=>q.every(w=>h.includes(w)),words=v=>arN(v).split(/\s+/).filter(Boolean);
/* الكمية: أرقام عربية أو إنجليزية، ويُقبل الجمع والضرب (3*12+5) لمن يعدّ كراتين أو أكثر من رف */
const qNum=v=>{const t=arN(v).replace(/٫/g,'.').replace(/[,٬\s]/g,'').replace(/[×x]/g,'*');if(t==='')return null;if(!/^\d*\.?\d+(?:[+*]\d*\.?\d+)*$/.test(t.replace(/(\d)\.(?=[+*]|$)/g,'$1')))return NaN;
  const n=t.split('+').reduce((a,p)=>a+p.split('*').reduce((m,z)=>m*(+z),1),0);return Math.round(n*1000)/1000};
const sgn=n=>(n>0?'+':'')+q3(n),dCls=n=>n>0?'cvp':n<0?'cvn':'';
const nmCell=(i,tags='')=>{const x=itm(i);return `<b>${esc(x.name||'—')}</b><small class="mu">${esc(x.code||'')}${x.loc?' · رف '+esc(x.loc):''}</small>${tags}`};
const unCell=i=>{const x=itm(i),a=x.pf>1&&x.pu?[x.pu,x.pf]:x.sf>1&&x.su?[x.su,x.sf]:null;return esc(x.unit||'')+(a?`<small class="mu">${esc(a[0])} = ${q3(a[1])}</small>`:'')};
const tg=(t,c='')=>`<span class="ctg ${c}">${t}</span>`;

const LK=id=>'gh_cnt:'+D.user.username+':'+id,lkGet=id=>{try{return JSON.parse(localStorage.getItem(LK(id))||'null')}catch(e){return null}},lkDel=id=>{try{localStorage.removeItem(LK(id))}catch(e){}};
const cMine=x=>x.by===D.user.username,cAppr=x=>x.st==='مقدم'&&!x.open&&isM()&&canA('i_cnt','decideCnt')&&(!cMine(x)||is('admin')),cEd=x=>x.open&&ro()&&canA('i_cnt','saveCnt');
V.i_cnt=()=>{const cost=IV().cost,h=['الرقم','التاريخ','المخزن','النطاق','المعدود','عدد الفروق'];if(cost)h.push('قيمة العجز','قيمة الزيادة');h.push('الحالة','إجراءات');
  return head('الجرد',ro()?'ncnt':'','+ جرد جديد')+`<div class="box">${tbl(h,docs('CNT').map(x=>{const s=x.s||{},ed=cEd(x),pend=ed&&lkGet(x.id),post=x.st==='مرحّل';let b='';
    if(ed)b+=btn('cgo',x.id,s.rc?'إعادة العد':s.done?'متابعة العد':'بدء العد','g')+(s.done?btn('csb',x.id,'تقديم للاعتماد'):'');
    if(cAppr(x))b+=btn('crv',x.id,'مراجعة واعتماد','g');else if(!ed)b+=btn('vd',x.id,'عرض','o');
    if(post&&s.nc&&isM()&&canA('i_cnt','cntCost'))b+=btn('ccs',x.id,'استكمال تكلفة '+s.nc,'g');
    if(post)b+=btn('pd',x.id,'طباعة','o');
    if(ed)b+=btn('cps',x.id,'ورقة العد','o');
    if(ed&&(cMine(x)||isM()))b+=btn('dcnt',x.id,'حذف','r');
    const r=[x.no,x.date,esc(whn(x.wh)),esc(CK[x.k]||'—')+(x.blind?'<br><small class="mu">الدفتري مخفي عن العادّ</small>':''),`${s.done||0} من ${s.n||0}`+(pend?'<br><small class="warn">كميات لم تُحفظ على هذا الجهاز</small>':''),s.diff===undefined||!s.done?'—':q3(s.diff)];
    if(cost)r.push(post?f(s.vs):'—',post?f((s.vo||0)+(s.vn||0)):'—');
    r.push((x.open&&x.st==='مقدم'?st('أُعيد للتعديل'):st(x.st))+(x.reason&&['مرفوض','مقدم','ملغي'].includes(x.st)?`<br><small class="mu">${esc(x.reason)}</small>`:''),b);return r}))}</div>`};

/* ---- الإعداد ---- */
A.ncnt=()=>{if(!actWh().length){toast('أضف مخزنًا أولًا',1);return}
  const cats=[...new Set(IV().items.filter(i=>ityp(i)==='مخزني'&&i.cat).map(i=>String(i.cat).trim()))].sort((a,b)=>a.localeCompare(b,'ar'));
  mdl('جرد جديد',whSel()+fld('تاريخ الجرد','date',today(),'date')
   +sel('نطاق الجرد','kind',[['all','شامل: كل أصناف المخزن'],['cat','تصنيفات محددة'],['neg','الأصناف ذات الرصيد السالب فقط'],['pick','أصناف أختارها بنفسي أثناء العد']].filter(k=>k[0]!=='cat'||cats.length),'all')
   +`<div data-cz>${sel('أصناف رصيدها صفر','zero',[['moved','ما سبق له حركة في هذا المخزن'],['all','كل الأصناف النشطة في الدليل'],['none','لا تُضاف']],'moved')}</div>`
   +`<div class="full" data-cc hidden><label>التصنيفات</label><div class="cct">${cats.map(c=>`<label class="chk"><input type="checkbox" class="ccat" value="${esc(c)}"> ${esc(c)}</label>`).join('')}</div></div>`
   +(isM()?`<div class="full"><label class="chk"><input type="checkbox" class="cbl"> إخفاء الرصيد الدفتري عن القائم بالعد (يظهر لمدير المخازن فقط)</label></div>`:'')
   +fld('ملاحظات','note','','ta','full')
   +'<p class="full mu">تُجهَّز ورقة العد مرتبة حسب الرف ثم التصنيف، وتستطيع إضافة أي صنف أثناء العد حتى لو كان بلا رصيد. الرصيد الدفتري يُحسب بنهاية تاريخ الجرد.</p>',
   async()=>{const o=rd(),cs=$$('#m .ccat:checked').map(c=>c.value);if(!o.wh){toast('اختر المخزن',1);return false}if(o.kind==='cat'&&!cs.length){toast('اختر تصنيفًا واحدًا على الأقل',1);return false}
    const j=await run('saveCnt',{wh:o.wh,date:o.date,kind:o.kind,zero:o.zero,cats:cs,blind:!!($('#m .cbl')||{}).checked,note:o.note},'');if(!j)return false;setTimeout(()=>A.cgo(j.id),120);return true},'تجهيز ورقة العد');
  const di=$('#m [name=date]');if(di)di.max=today();
  const sy=()=>{const k=$('#m [name=kind]').value;$('#m [data-cc]').hidden=k!=='cat';$('#m [data-cz]').hidden=k==='neg'||k==='pick'};$('#m [name=kind]').addEventListener('change',sy);sy()};

/* ---- ورقة العد ---- */
let CT=null; /* {g المحضر من الخادم, L الأسطر, q كلمات البحث, f التصفية, dirty} */
const cLv=l=>l.cnt===null||l.cnt===undefined?null:l.cnt,cDf=l=>cLv(l)===null||l.sys===undefined?null:Math.round((l.cnt-l.sys)*1000)/1000;
const CF={all:['الكل',()=>true],fr:['كُوّد حديثًا',l=>!!l.fr],un:['لم يُعد',l=>cLv(l)===null],diff:['به فرق',l=>!!cDf(l)],neg:['رصيده سالب',l=>l.sys<0],nb:['بلا رصيد دفتري',l=>l.sys===0],rc:['مطلوب إعادة عدّه',l=>!!l.rc]};
const cTags=l=>(l.fr?tg('صنف جديد','cfr'):'')+(l.rc?tg('إعادة عد'+(l.c0!==undefined?': كان '+q3(l.c0):''),'cw'):'')+(l.sys<0?tg('سالب','cvn'):l.sys===0?tg(l.nb?'لا حركة له هنا':'بلا رصيد'):'');
const cRow=(l,n)=>`<tr data-k="${esc(l.item)}"><td class="cx1">${n+1}</td><td class="cnm">${nmCell(l.item,cTags(l))}</td><td>${unCell(l.item)}</td>${CT.g.hide?'':`<td class="cnu">${q3(l.sys)}</td>`}<td class="cqt"><input class="cq" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" value="${cLv(l)===null?'':l.cnt}" aria-label="الكمية الفعلية: ${esc(itm(l.item).name)}"></td>${CT.g.hide?'':`<td class="cnu cdf ${dCls(cDf(l))}">${cDf(l)===null?'—':sgn(cDf(l))}</td>`}<td><input class="cnt-n" type="text" maxlength="120" value="${esc(l.n||'')}" placeholder="ملاحظة" aria-label="ملاحظة"></td><td class="cx2"><button type="button" class="b s o" data-a="crm" data-i="${esc(l.item)}" title="حذف من الورقة" aria-label="حذف من الورقة">✕</button></td></tr>`;
const cCols=()=>[['#','w1'],['الصنف',''],['الوحدة','w2']].concat(CT.g.hide?[]:[['الدفتري','w2']],[['الفعلي','w3']],CT.g.hide?[]:[['الفرق','w2']],[['ملاحظة','w4'],['','w1']]);
const cTable=()=>{$('#ctw').innerHTML=`<table id="ct" data-nolg data-notf data-noseq><thead><tr>${cCols().map(h=>`<th class="${h[1]}">${h[0]}</th>`).join('')}</tr></thead><tbody>${CT.L.map(cRow).join('')}</tbody></table><p class="cempty mu" hidden></p>`;CT.R=new Map([...$('#ct').tBodies[0].rows].map(r=>[r.dataset.k,r]));cView()};
const cHead=()=>{const n=CT.L.length,d=CT.L.filter(l=>cLv(l)!==null).length,b=$('#cpg');if(!b)return;b.innerHTML=`<div class="cpb"><i style="width:${n?Math.round(d/n*100):0}%"></i></div><span><b>${d}</b> من ${n} صنف${CT.dirty?' · <span class="warn">لم يُحفظ</span>':''}</span>`;
  $('#cfl').innerHTML=Object.keys(CF).filter(k=>!(CT.g.hide&&['diff','neg','nb'].includes(k))).map(k=>[k,CF[k][0],CT.L.filter(CF[k][1]).length]).filter(x=>x[0]==='all'||x[2]||x[0]===CT.f).map(x=>`<button type="button" class="${CT.f===x[0]?'on':''}" data-a="cfl" data-i="${x[0]}">${x[1]} <b>${x[2]}</b></button>`).join('')};
const cView=()=>{const w=words(CT.q);let v=0;CT.L.forEach(l=>{const r=CT.R.get(l.item),on=CF[CT.f][1](l)&&(!w.length||hit(CT.H.get(l.item)||CT.H.set(l.item,hayOf(l.item)).get(l.item),w));r.hidden=!on;if(on)v++});cHead();
  const e=$('#ctw .cempty');if(e){e.hidden=!!v;e.textContent=!CT.L.length?'ابحث بأي جزء من اسم الصنف أو كوده لإضافته إلى الورقة.':'لا توجد أصناف مطابقة في الورقة.'}
  const A0=$('#cadd');if(!A0)return;const inn=new Set(CT.L.map(l=>l.item)),M=w.length?IV().items.filter(i=>i.active&&ityp(i)==='مخزني'&&!inn.has(i.id)&&hit(hayOf(i.id),w)):[];
  A0.innerHTML=M.length?`<span class="mu">غير موجود في الورقة، اضغط للإضافة:</span>${M.slice(0,12).map(i=>`<button type="button" class="b s o" data-a="cnadd" data-i="${esc(i.id)}">+ ${esc(i.name)} <small class="mu">${esc(i.code)}</small></button>`).join('')}${M.length>12?`<span class="mu">و${M.length-12} غيرها، اكتب جزءًا أدق</span>`:''}`:''};
const cKeep=()=>{if(!CT)return;CT.dirty=true;clearTimeout(CT.t);const C=CT;CT.t=setTimeout(()=>{if(!C.dirty)return;try{localStorage.setItem(LK(C.g.id),JSON.stringify({at:Date.now(),L:C.L.map(l=>[l.item,cLv(l),l.n||''])}))}catch(e){}},300)};
A.cgo=async id=>{let g;try{g=await api('cntGet',{id})}catch(e){toast(e.message,1);return}
  if(!g.open){A.cvw(id);return}
  CT={g,L:g.lines,q:'',f:g.lines.some(l=>l.rc)?'rc':'all',H:new Map(),dirty:false,rm:[],known:new Set(IV().items.map(i=>i.id)),nm:new Map()};
  (g.news||[]).forEach(i=>{if(itm(i).name)CT.L.push({item:i,cnt:null,sys:g.hide?undefined:0,nw:1,fr:1})});if((g.news||[]).length)cBook();
  const k=lkGet(id);let back=0;
  if(k&&Array.isArray(k.L)){const by=new Map(CT.L.map(l=>[l.item,l]));k.L.forEach(([i,c,n])=>{let l=by.get(i);if(!l){if(!itm(i).name)return;l={item:i,cnt:null,sys:CT.g.hide?undefined:0,nw:1};CT.L.push(l)}if(cLv(l)!==c||(l.n||'')!==n){l.cnt=c;l.n=n;back++}});if(back){CT.dirty=true;cBook()}else lkDel(id)}
  mdl('ورقة عدّ الجرد '+g.no,`<div class="full chd"><span><b>${esc(whn(g.wh))}</b> · ${esc(g.date.split('-').reverse().join('/'))} · ${esc(CK[g.k]||'أصناف مختارة')}${g.cr?' · جهّزه '+esc(g.cr):''}</span><div id="cpg"></div></div>`
   +(g.reason?`<div class="full cwr"><b>${g.lines.some(l=>l.rc)?'مطلوب إعادة العد':'أُعيد إليك'}:</b> ${esc(g.reason)}</div>`:'')
   +(g.hide?'<div class="full mu">الرصيد الدفتري مخفي في هذا الجرد. اكتب ما تعدّه فعليًا فقط.</div>':'')
   +`<div class="full ctb"><input id="csq" type="search" autocomplete="off" placeholder="ابحث أو أضف صنفًا: أي جزء من الاسم أو الكود أو الباركود" aria-label="بحث في الورقة أو إضافة صنف"><div class="wch" id="cfl"></div><div id="cadd"></div></div><div class="full" id="ctw"></div>`
   +`<details class="full cdt"><summary>بيانات الجرد</summary><div class="db">${fld('تاريخ الجرد','date',g.date,'date')}${fld('ملاحظات','note',g.note||'')}${isM()?`<div><label class="chk"><input type="checkbox" class="cbl"${g.blind?' checked':''}> إخفاء الدفتري عن القائم بالعد</label></div>`:''}</div></details>`
   +`<div class="ftrbar" data-ftr><button type="button" class="b" data-a="csv" data-i="${esc(id)}">حفظ</button><button type="button" class="b g" data-a="csb" data-i="${esc(id)}">تقديم للاعتماد</button><button type="button" class="b o" data-a="cps" data-i="${esc(id)}">طباعة ورقة العد</button><span class="mu">الخانة الفارغة تعني «لم يُعد»، والصفر يعني أن الصنف غير موجود. ويمكنك كتابة 3*12+5</span></div>`,null);
  window.LVF=()=>{if(CT&&$('#ct'))cLive()}; /* تكويد جديد أو معدَّل أثناء العد: يظهر في الورقة فورًا */
  $('#ms').style.display='none';const di=$('#m [name=date]');if(di)di.max=today();
  cTable();cStick();if(back)toast('استُرجعت '+back+' كمية كتبتها على هذا الجهاز ولم تُحفظ');if(!isT_())setTimeout(()=>{const e=$('#csq');e&&e.focus()},60)};
const cStick=()=>{const b=$('#mb .ctb'),m=$('#mb');if(!b||!m)return;const f=()=>{if(b.isConnected)m.style.setProperty('--cth',(b.offsetHeight-22)+'px');else o.disconnect()},o=new ResizeObserver(f);o.observe(b);f()};
const isT_=()=>!!(window.isT&&window.isT());
/* التزامن أثناء العد: كل صنف مخزني يُكوَّد الآن ويقع في نطاق الجرد (شامل أو تصنيفاته) يُضاف سطرًا في آخر الورقة،
   ويُحدَّث اسم الصنف ووحدته إن عُدِّلا. لا يُعاد رسم الجدول: الكميات والملاحظات المكتوبة ومكان المؤشر كما هي تمامًا */
const cScope=i=>CT.g.z!=='none'&&i.active&&ityp(i)==='مخزني'&&(CT.g.k==='all'||(CT.g.k==='cat'&&(CT.g.cats||[]).some(c=>arN(c).trim()===arN(i.cat).trim())));
const cLive=()=>{
  const inn=new Set(CT.L.map(l=>l.item)),nw=IV().items.filter(i=>!CT.known.has(i.id));nw.forEach(i=>CT.known.add(i.id));
  const add=nw.filter(i=>!inn.has(i.id)&&!CT.rm.includes(i.id)&&cScope(i));
  if(add.length){const tb=$('#ct').tBodies[0];add.forEach(i=>{const l={item:i.id,cnt:null,sys:CT.g.hide?undefined:0,nw:1,fr:1};CT.L.push(l);const t=document.createElement('tbody');t.innerHTML=cRow(l,CT.L.length-1);const r=t.firstElementChild;tb.appendChild(r);CT.R.set(i.id,r)});
    CT.B=null;cBook();toast('أُضيف لورقة العد: '+add.slice(0,2).map(i=>i.name).join('، ')+(add.length>2?' و'+(add.length-2)+' غيرها':''))}
  CT.H.clear();CT.L.forEach(l=>{const x=itm(l.item),k=[x.name,x.code,x.unit,x.loc].join('|'),o=CT.nm.get(l.item),r=CT.R.get(l.item);CT.nm.set(l.item,k);if(o!==undefined&&o!==k&&r){const c=r.querySelector('.cnm');c.innerHTML=nmCell(l.item,cTags(l));if(c.nextElementSibling)c.nextElementSibling.innerHTML=unCell(l.item)}});
  cView()};
/* رصيد الأصناف المضافة للورقة */
const cBook=async()=>{const C=CT;if(!C||C.g.hide)return;if(!C.B)try{C.B=await api('stockAt',{wh:C.g.wh,date:C.g.date})}catch(e){return}if(CT!==C)return;C.L.forEach(l=>{if(!l.nw)return;l.sys=+C.B.q[l.item]||0;l.nb=C.B.moved[l.item]?undefined:1;delete l.nw;const r=C.R&&C.R.get(l.item);if(r){const u=r.querySelector('.cnu'),d=r.querySelector('.cdf'),x=cDf(l);if(u)u.textContent=q3(l.sys);if(d){d.textContent=x===null?'—':sgn(x);d.className='cnu cdf '+dCls(x)}const c=r.querySelector('.cnm');if(c)c.innerHTML=nmCell(l.item,cTags(l))}});if($('#ct'))cHead()}; /* الخلايا الدفترية فقط: ما يكتبه العادّ في الصف لا يُمس */
A.cfl=k=>{CT.f=k;cView()};
A.cnadd=i=>{if(!CT||CT.L.some(l=>l.item===i))return;const l={item:i,cnt:null,sys:CT.g.hide?undefined:0,nw:1};CT.L.unshift(l);CT.f='all';CT.q='';const s=$('#csq');if(s)s.value='';cKeep();cTable();const r=CT.R.get(i);if(r)r.querySelector('.cq').focus();cBook()};
A.crm=i=>{const l=CT.L.find(x=>x.item===i);if(!l)return;if(cLv(l)!==null&&!confirm('حذف «'+itm(i).name+'» من ورقة العد؟ كميته المكتوبة ستضيع.'))return;CT.L=CT.L.filter(x=>x!==l);if(!CT.rm.includes(i))CT.rm.push(i);cKeep();cTable()};
dlg.addEventListener('input',e=>{const t=e.target;if(!CT||!t.closest)return;if(t.id==='csq'){CT.q=t.value;cView();return}if(t.closest('.cdt')){CT.dirty=true;cHead();return}
  const r=t.closest('#ct tr');if(!r)return;const l=CT.L.find(x=>x.item===r.dataset.k);if(!l)return;
  if(t.classList.contains('cnt-n')){l.n=t.value;cKeep();return}
  const v=qNum(t.value);t.classList.toggle('bad',Number.isNaN(v));if(Number.isNaN(v))return;l.cnt=v;const d=r.querySelector('.cdf'),x=cDf(l);if(d){d.textContent=x===null?'—':sgn(x);d.className='cnu cdf '+dCls(x)}cKeep();clearTimeout(CT.h);CT.h=setTimeout(()=>{if(CT)cHead()},250)});
dlg.addEventListener('change',e=>{const t=e.target;if(!CT||!t.classList||!t.classList.contains('cq'))return;const v=qNum(t.value);if(Number.isNaN(v)){toast('الكمية غير صحيحة',1);return}t.value=v===null?'':v});
/* لوحة المفاتيح: Enter والسهمان بين الأصناف الظاهرة، وEnter في البحث (أو قارئ الباركود) يذهب للصنف أو يضيفه */
dlg.addEventListener('keydown',e=>{const t=e.target;if(!CT||!t.classList)return;
  if(t.id==='csq'&&e.key==='Enter'){e.preventDefault();const v=[...CT.R.values()].filter(r=>!r.hidden),w=t.value.trim(),ex=w&&IV().items.find(i=>i.active&&ityp(i)==='مخزني'&&(String(i.barcode||'')===w||String(i.code).toLowerCase()===w.toLowerCase()));
    const go=i=>{const r=CT.R.get(i);if(r){t.value='';CT.q='';CT.f='all';cView();const q=r.querySelector('.cq');q.focus();q.select()}else A.cnadd(i)};
    if(ex)go(ex.id);else if(v.length===1)go(v[0].dataset.k);else if(!v.length){const b=$$('#cadd [data-a=cnadd]');if(b.length===1)A.cnadd(b[0].dataset.i)}else v[0].querySelector('.cq').focus();return}
  if(t.classList.contains('cq')&&['Enter','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const L=[...CT.R.values()].filter(r=>!r.hidden).map(r=>r.querySelector('.cq')).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1),n=L[L.indexOf(t)+(e.key==='ArrowUp'?-1:1)];if(n){n.focus();n.select()}else t.blur()}});
dlg.addEventListener('close',()=>{const C=CT;if(!C)return;CT=null;if(C.dirty){try{localStorage.setItem(LK(C.g.id),JSON.stringify({at:Date.now(),L:C.L.map(l=>[l.item,cLv(l),l.n||''])}))}catch(e){}toast('الكميات محفوظة على هذا الجهاز فقط. افتح ورقة العد واضغط حفظ لإرسالها.',1);if(view==='i_cnt')render()}});
const cSave=async()=>{const C=CT;if([...$$('#ct .cq')].some(e=>e.classList.contains('bad'))){toast('صحّح الكميات المكتوبة بالأحمر',1);return false}
  const dt=($('#m .cdt [name=date]')||{}).value||C.g.date,j=await api('saveCnt',{id:C.g.id,ver:C.g.ver,date:dt,note:($('#m .cdt [name=note]')||{}).value,blind:$('#m .cbl')?$('#m .cbl').checked:undefined,items:C.L.map(l=>({item:l.item,cnt:cLv(l),n:l.n||undefined})),rm:C.rm.length?C.rm:undefined});
  clearTimeout(C.t);C.dirty=false;C.g.ver=j.dup?null:j.ver;lkDel(C.g.id);if(dt!==C.g.date||j.dup)C.re=1;return true};
A.csv=async id=>{try{if(!await cSave())return;const re=CT.re;cHead();toast('حُفظ العد');if(re){dlg.close();A.cgo(id)}}catch(e){toast(e.message,1)}};
/* التقديم: ما لم يُعد يُترك كما هو أو يُعتبر صفرًا، بقرار صريح */
A.csb=async id=>{let ver;
  if(CT&&CT.g.id===id){try{if(CT.dirty){if(!await cSave())return}}catch(e){toast(e.message,1);return}ver=CT.g.ver;if(CT.re||!ver){A.csv(id);return}}else{if(lkGet(id)){toast('توجد كميات لم تُحفظ على هذا الجهاز. افتح ورقة العد واحفظها أولًا.',1);return}ver=vdoc(id).ver}
  const send=async rest=>{let j;try{j=await api('submitCnt',{id,ver,rest})}catch(e){toast(e.message,1);return}
    if(j.needRest){const n=j.needRest;const w=sheet({title:n+' صنف لم يُعد',cls:'copt',html:`<button type="button" class="mn-i" data-r="skip"><span>اتركها كما هي<small>لا يتغير رصيدها، وتظهر في المحضر «لم يُعد»</small></span></button><button type="button" class="mn-i" data-r="zero"><span>اعتبرها صفرًا<small>غير موجودة في المخزن، ويصبح رصيدها صفرًا بعد الاعتماد</small></span></button>`});
      w.querySelector('.sht-b').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;e.stopPropagation();sheetClose();if(b.dataset.r==='zero'&&!confirm('سيصبح رصيد '+n+' صنف صفرًا بعد الاعتماد. متابعة؟'))return;send(b.dataset.r)};return}
    if(dlg.open)dlg.close();await load(1);toast(j.wf&&j.wf.pending?j.wf.msg:'قُدِّم الجرد للاعتماد')};
  if(!(CT&&CT.g.id===id)&&!confirm('تقديم الجرد للاعتماد؟'))return;send()};
A.dcnt=async i=>{const d=vdoc(i);if(!confirm('حذف الجرد '+d.no+' نهائيًا؟ لم يُرحَّل منه شيء للمخزون.'))return;const j=await run('delCnt',{id:i,ver:d.ver},'');if(j){lkDel(i);if(!j.warn)toast('تم حذف الجرد')}};

/* ---- المراجعة والعرض ---- */
let CR=null; /* {g, f, q} */
const RF={diff:['به فرق',l=>!!l.delta||!!l.v],nc:['بلا تكلفة',l=>!!l.nc],neg:['كان رصيده سالبًا',l=>l.sys<0],nb:['بلا رصيد دفتري',l=>l.sys===0],late:['له جرد أحدث',l=>!!l.late],un:['لم يُعد',l=>cLv(l)===null],all:['الكل',()=>true]};
const rTags=l=>(l.late?tg('له جرد أحدث: '+esc(l.late)):'')+(l.rc&&l.c0!==undefined&&cLv(l)!==null?tg('أُعيد عدّه: كان '+q3(l.c0)):'')+(l.z?tg('لم يُعد واعتُبر صفرًا','cw'):'')+(l.was!==undefined?tg('الدفتري وقت التقديم '+q3(l.was),'cw'):'')+(l.nq?tg('منها '+q3(l.nq)+' تغطي رصيدًا سالبًا'):'');
const rDl=l=>l.delta!==undefined?l.delta:cDf(l);
const rBody=()=>{const {g,f:ff,q}=CR,w=words(q),ap=CR.ap,cc=g.cost&&isM()&&(ap||g.st==='مرحّل'),val=l=>(+l.v||0)+(+l.vt||0);
  const L=g.lines.filter(l=>RF[ff][1](l)&&(!w.length||hit(hayOf(l.item),w))).sort((a,b)=>Math.abs(val(b))-Math.abs(val(a))||Math.abs(rDl(b)||0)-Math.abs(rDl(a)||0));
  $('#rfl').innerHTML=Object.keys(RF).map(k=>[k,RF[k][0],g.lines.filter(RF[k][1]).length]).filter(x=>x[2]||x[0]===ff).filter(x=>!(g.hide&&['diff','neg','nb'].includes(x[0]))).map(x=>`<button type="button" class="${ff===x[0]?'on':''}" data-a="rfl" data-i="${x[0]}">${x[1]} <b>${x[2]}</b></button>`).join('');
  const h=(ap?['']:[]).concat(['الصنف','الوحدة'],g.hide?[]:['الدفتري'],['الفعلي'],g.hide?[]:['الفرق'],g.cost?['تكلفة الوحدة','قيمة الفرق']:[],['ملاحظة']);
  $('#rtw').innerHTML=L.length?`<table id="crt" data-nolg data-notf data-noseq data-card><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${L.map(l=>{const d=rDl(l),u=cLv(l)===null;
    const c=!g.cost?'':`<td class="cnu">${l.nc&&cc?`<input class="rcst" type="text" inputmode="decimal" autocomplete="off" data-k="${esc(l.item)}" value="${CR.C[l.item]??l.sg??''}" placeholder="بلا تكلفة" aria-label="تكلفة وحدة ${esc(itm(l.item).name)}">${l.sg?`<small class="mu">مقترح: ${esc(l.sgs)}</small>`:''}`:l.unit?f(l.unit)+(l.src&&l.src!=='متوسط المخزون'?`<small class="mu">${esc(l.src)}</small>`:''):l.nc?tg('بلا تكلفة','cw'):'—'}</td><td class="cnu ${dCls(val(l))}">${l.nc?(cc&&cNum(CR.C[l.item]??l.sg??'')>0?f(cNum(CR.C[l.item]??l.sg)*l.delta):'0.00'):val(l)?f(val(l)):'—'}</td>`;
    return `<tr>${ap?`<td><input type="checkbox" class="rck" data-k="${esc(l.item)}"${CR.K.has(l.item)?' checked':''} aria-label="إعادة عد ${esc(itm(l.item).name)}"></td>`:''}<td class="cnm">${nmCell(l.item,rTags(l))}</td><td>${unCell(l.item)}</td>${g.hide?'':`<td class="cnu">${q3(l.sys)}</td>`}<td class="cnu">${u?'<span class="mu">لم يُعد</span>':q3(l.cnt)}</td>${g.hide?'':`<td class="cnu ${dCls(d)}">${u||l.late||d===null||d===undefined?'—':sgn(d)}</td>`}${c}<td>${esc(l.n||'')}</td></tr>`}).join('')}</tbody></table>`:'<p class="mu cempty">لا توجد أصناف مطابقة.</p>';
  const b=$('#crcn');if(b){b.disabled=!CR.K.size;b.textContent='إعادة عدّ المحدد ('+CR.K.size+')'}};
const cOpen=async(id,ap,ff)=>{let g;try{g=await api('cntGet',{id})}catch(e){toast(e.message,1);return}
  const s=g.sum,net=(s.vo||0)+(s.vn||0)-(s.vs||0);CR={g,ap,q:'',f:ff&&g.lines.some(RF[ff][1])?ff:s.diff?'diff':'all',K:new Set(),C:{}};
  const cards=[['أصناف معدودة',s.done+' من '+s.n]].concat(s.diff===undefined?[]:[['أصناف بها فرق',q3(s.diff)]],g.cost?[['قيمة العجز',f(s.vs)],['قيمة الزيادة',f(s.vo)]].concat(s.vn?[['تسوية أرصدة سالبة',f(s.vn)]]:[],[['صافي الأثر على المخزون',f(net)]]):[]);
  const post=g.st==='مرحّل';
  mdl((ap?'مراجعة الجرد ':'الجرد ')+g.no,`<div class="full chd"><span><b>${esc(whn(g.wh))}</b> · ${esc(g.date.split('-').reverse().join('/'))} · ${esc(CK[g.k]||'أصناف مختارة')} · عدّه ${esc(g.byName)}${g.cr?' · جهّزه '+esc(g.cr):''}${post&&g.actBy?' · اعتمده '+esc(g.actBy):''} ${st(g.st)}</span></div>`
   +`<div class="full cards ccd">${cards.map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`
   +(g.warn.length?`<ul class="full cwr">${g.warn.map(w=>`<li>${esc(w.t)}</li>`).join('')}</ul>`:'')+(g.reason?`<div class="full cwr"><b>السبب:</b> ${esc(g.reason)}</div>`:'')
   +(post&&s.nc&&g.cost?`<div class="full cwr">${s.nc} صنف دخل المخزون بكميته وبقيمة صفر لأنه بلا تكلفة. اكتب تكلفة وحدته ثم «حفظ التكاليف»، فتُقيَّم كمية الجرد كلها، ويُحمَّل ما بيع منها على تكلفة المبيعات.</div>`:'')
   +`<div class="full ctb"><input id="rsq" type="search" autocomplete="off" placeholder="بحث بأي جزء من الاسم أو الكود" aria-label="بحث"><div class="wch" id="rfl"></div></div><div class="full" id="rtw"></div>${g.note?`<div class="full"><label>ملاحظات</label>${esc(g.note)}</div>`:''}`+attBox('DOC',id)
   +`<div class="ftrbar" data-ftr>${ap?`<button type="button" class="b" data-a="cok" data-i="${esc(id)}">اعتماد وترحيل</button><button type="button" class="b o" id="crcn" data-a="crc" data-i="${esc(id)}" disabled>إعادة عدّ المحدد (0)</button><button type="button" class="b r" data-a="crj" data-i="${esc(id)}">رفض</button>`:''}${post&&s.nc&&g.cost&&isM()?`<button type="button" class="b" data-a="ccst" data-i="${esc(id)}">حفظ التكاليف</button>`:''}<button type="button" class="b o" data-a="pd" data-i="${esc(id)}">طباعة</button><button type="button" class="b o" data-a="pdx" data-i="${esc(id)}">Excel</button></div>`,null);
  rBody();cStick()};
A.cvw=id=>cOpen(id,false);A.crv=id=>cOpen(id,true);A.ccs=id=>cOpen(id,false,'nc');A.rfl=k=>{CR.f=k;rBody()};
dlg.addEventListener('input',e=>{const t=e.target;if(!CR||!t.classList)return;if(t.id==='rsq'){CR.q=t.value;rBody()}else if(t.classList.contains('rcst')){CR.C[t.dataset.k]=t.value;const c=cNum(t.value),l=CR.g.lines.find(x=>x.item===t.dataset.k),d=t.closest('td').nextElementSibling;t.classList.toggle('bad',c!==null&&!(c>0));if(d)d.textContent=c>0?f(c*l.delta):'0.00'}});
dlg.addEventListener('change',e=>{const t=e.target;if(!CR||!t.classList||!t.classList.contains('rck'))return;t.checked?CR.K.add(t.dataset.k):CR.K.delete(t.dataset.k);const b=$('#crcn');b.disabled=!CR.K.size;b.textContent='إعادة عدّ المحدد ('+CR.K.size+')'});
const cNum=v=>{const t=arN(v).replace(/٫/g,'.').replace(/[,٬\s]/g,'');return t===''?null:+t};
const cCosts=()=>{const o=[];let bad=0;CR.g.lines.forEach(l=>{if(!l.nc)return;const v=cNum(CR.C[l.item]??l.sg??'');if(v===null)return;if(!(v>0))bad++;else o.push({item:l.item,c:v})});if(bad){toast('تكلفة الوحدة يجب أن تكون رقمًا أكبر من صفر',1);return null}return o};
A.cok=async id=>{if(!CR||CR.g.id!==id){A.crv(id);return}const g=CR.g,cs=g.cost?cCosts():[];if(!cs)return;
  if(cs.length){try{await api('cntCost',{id,ver:g.ver,costs:cs})}catch(e){toast(e.message,1);return}}
  const body={id,ver:g.ver,decision:'مرحّل'},n=g.sum.diff||0;if(!g.warn.length&&!confirm('اعتماد الجرد وترحيل '+n+' فرق على المخزون؟'))return;
  let j;try{j=await api('decideCnt',body);if(j.needConfirm){if(!confirm(j.warn+'\n\nاعتماد الجرد وترحيل فروقه؟'))return;j=await api('decideCnt',Object.assign({},body,{force:true}))}}catch(e){toast(e.message,1);return}
  if(dlg.open)dlg.close();await load(1);toast(j.wf&&j.wf.pending?'✓ '+j.wf.msg:'تم اعتماد الجرد'+(j.sum?' وترحيل '+j.sum.diff+' فرق':''))};
const cRej=(id,items)=>{const g=CR&&CR.g.id===id?CR.g:null,ver=g?g.ver:vdoc(id).ver,no=g?g.no:vdoc(id).no;if(dlg.open)dlg.close();
  mdl(items?'إعادة عدّ '+items.length+' صنف من '+no:'رفض الجرد '+no,(items?`<div class="full mu">تُفرَّغ كميات هذه الأصناف ليعدّها أمين المخزن من جديد، ويبقى باقي العد كما هو: ${esc(items.slice(0,8).map(i=>itm(i).name).join('، '))}${items.length>8?' …':''}</div>`:'')+fld(items?'التعليمات (إلزامي)':'سبب الرفض (إلزامي)','reason',items?'يرجى إعادة عدّ الأصناف المحددة':'','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('decideCnt',{id,ver,decision:'مرفوض',reason:r,recount:items||undefined},items?'أُعيد الجرد لأمين المخزن لإعادة العد':'تم رفض الجرد')},items?'إرسال لإعادة العد':'تأكيد الرفض')};
A.crj=id=>cRej(id);A.crc=id=>cRej(id,[...CR.K]);
A.ccst=async id=>{const cs=cCosts();if(!cs)return;if(!cs.length){toast('أدخل تكلفة صنف واحد على الأقل',1);return}if(!confirm('حفظ تكلفة '+cs.length+' صنف وإنشاء قيدها؟ لا تُعدَّل بعد الحفظ.'))return;const j=await run('cntCost',{id,ver:CR.g.ver,costs:cs},'استُكملت تكلفة '+cs.length+' صنف');if(j&&dlg.open)dlg.close()};

/* ---- الطباعة ---- */
const cPrHead=(t,g)=>printHead(t)+`<div class="g"><div><p><b>الرقم:</b> ${esc(g.no)}</p><p><b>تاريخ الجرد:</b> ${g.date}</p></div><div><p><b>المخزن:</b> ${esc(whn(g.wh))}</p><p><b>النطاق:</b> ${esc(CK[g.k]||'أصناف مختارة')}</p></div></div>`;
A.cps=async id=>{let g;try{g=await api('cntGet',{id})}catch(e){toast(e.message,1);return}
  docOut(cPrHead('ورقة عدّ',g)+tbl(['م','الكود','الصنف','الوحدة','العدد الفعلي','ملاحظات'],g.lines.map((l,n)=>[n+1,esc(itm(l.item).code||''),esc(itm(l.item).name||'')+(itm(l.item).loc?' — رف '+esc(itm(l.item).loc):''),unCell(l.item),'<span style="display:inline-block;min-width:90px">&nbsp;</span>','<span style="display:inline-block;min-width:110px">&nbsp;</span>']))+'<div class="sg"><div>القائم بالعد</div><div>أمين المخزن</div><div>لجنة الجرد</div></div>'+printFoot(),'ورقة عد '+g.no)};
A.cpr=async(id,x)=>{let g;try{g=await api('cntGet',{id})}catch(e){toast(e.message,1);return}
  const s=g.sum,h=['م','الصنف','الوحدة'].concat(g.hide?[]:['الدفتري'],['الفعلي'],g.hide?[]:['الفرق'],g.cost?['تكلفة الوحدة','قيمة الفرق']:[],['ملاحظات']),v=l=>(+l.v||0)+(+l.vt||0);
  docOut(cPrHead('محضر جرد',g)+tbl(h,g.lines.map((l,n)=>[n+1,esc(iname(l.item)),esc(unit(l.item))].concat(g.hide?[]:[q3(l.sys)],[cLv(l)===null?'لم يُعد':q3(l.cnt)],g.hide?[]:[cLv(l)===null||l.late?'—':sgn(rDl(l)||0)],g.cost?[l.nc?'بلا تكلفة':l.unit?f(l.unit):'—',v(l)?f(v(l)):'—']:[],[esc(l.n||'')+(l.late?' له جرد أحدث':'')])))
   +(g.cost?`<div class="tt"><p><span>العجز</span><span>${f(s.vs)}</span></p><p><span>الزيادة</span><span>${f(s.vo)}</span></p>${s.vn?`<p><span>تسوية أرصدة سالبة</span><span>${f(s.vn)}</span></p>`:''}<p><span>الصافي</span><span>${f((s.vo||0)+(s.vn||0)-(s.vs||0))}</span></p></div>`:'')
   +(g.note?`<p><b>ملاحظات:</b> ${esc(g.note)}</p>`:'')+`<div class="sg"><div>القائم بالعد<br>${esc(g.byName)}</div><div>أمين المخزن</div><div>المعتمد<br>${g.st==='مرحّل'?esc(g.actBy||''):''}</div></div>`+printFoot(),'محضر جرد '+g.no,x)};
{const c=document.createElement('style');c.id='cnt-css';c.textContent=`
.chd{display:flex;flex-wrap:wrap;align-items:center;gap:10px 24px;justify-content:space-between}#cpg{display:flex;align-items:center;gap:12px;font-variant-numeric:tabular-nums}.cpb{width:180px;height:8px;border-radius:99px;background:var(--s);overflow:hidden}.cpb i{display:block;height:100%;background:var(--p);border-radius:99px;transition:width .2s}
.cwr{margin:0;padding:12px 16px;border-radius:var(--rt,10px);background:var(--sun2,#fff4cf);line-height:1.8}ul.cwr{padding-inline-start:34px}
.ctb{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;position:sticky;top:-22px;z-index:4;background:var(--c);padding:10px 0;margin:-6px 0}.ctb>input{flex:1 1 320px;max-width:460px}.wch b{font-weight:600;margin-inline-start:4px;font-variant-numeric:tabular-nums}#cadd{display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1 1 100%}#cadd:empty{display:none}
#ct,#crt{width:100%}#ct td,#crt td{vertical-align:middle}#ct th,#crt th{position:sticky;top:var(--cth,40px);z-index:3;background:var(--s)}#ct small,#crt small{display:block;font-size:12px}.cnm b{font-weight:600}.cnu{font-variant-numeric:tabular-nums;white-space:nowrap}
#ct th.w1{width:56px}#ct th.w2{width:112px}#ct th.w3{width:150px}#ct th.w4{width:24%}#ct .cq{width:128px;min-height:40px;text-align:center;font-size:15px;font-weight:600}#ct .cnt-n{min-width:120px}#ct .cx1{color:var(--m);width:40px}#ct .cx2{width:44px}.cq.bad,.rcst.bad{border-color:#b3261e!important;color:#b3261e;box-shadow:0 0 0 2px rgba(179,38,30,.15)}#crt .rcst{width:110px;text-align:center}
.cvp{color:var(--ok);font-weight:600}.cvn{color:var(--cor-t,#b3261e);font-weight:600}.ctg{display:inline-block;margin:3px 0 0 6px;padding:0 9px;border-radius:var(--rb,99px);background:var(--s);font-size:12px;font-weight:500;color:var(--m)}.ctg.cvn{background:var(--coral2,#fdecea);color:var(--cor-t,#8f1d16)}.ctg.cw{background:var(--sun2,#fff4cf);color:var(--t)}.ctg.cfr{background:var(--mint2,#dff2e8);color:var(--pt,var(--p));font-weight:600}
.copt .mn-i{background:var(--s);border-radius:var(--rt,10px);margin-bottom:8px}.cct{display:flex;flex-wrap:wrap;gap:4px 14px;max-height:220px;overflow:auto}.cempty{text-align:center;padding:30px 10px}.cdt summary{cursor:pointer;font-weight:600;color:var(--p)}
@media(min-width:761px){#ct{table-layout:fixed}}
@media(max-width:760px){.ctb{gap:8px}.ctb>input{max-width:none;flex-basis:100%}.ctb .wch{flex-wrap:nowrap;overflow-x:auto;width:100%;scrollbar-width:none}.ctb .wch button{flex:none}.cpb{width:110px}#dfx .ftrbar>.mu,#dfx .ftrbar>[data-a=cps],#dfx .ftrbar>[data-a=pdx]{display:none}
#m #ctw,#m #rtw{overflow:visible!important}#ct.redit>tbody>tr:not([hidden]){grid-template-columns:1fr 1fr 1fr!important}#ct.redit td.cx1{display:none}#ct.redit td.cnm{grid-column:1/-1!important;display:block!important;padding-inline-end:52px!important}#ct.redit td.cx2{position:absolute;inset-inline-end:10px;top:10px;width:auto!important}#ct.redit td.cqt{grid-column:1/-1!important;order:5}#ct.redit td:has(.cnt-n){grid-column:1/-1!important;order:6}#ct.redit td:has(.cnt-n)::before,#ct.redit td.cnm::before,#crt.redit td.cnm::before{display:none}#ct .cq{width:100%!important;min-height:50px;font-size:18px}
#crt.redit td.cnm,#crt.rcard td.cnm{grid-column:1/-1!important;display:block!important}}
`;document.head.appendChild(c)}

/* ---------- الأصناف ---------- */
V.i_items=()=>{const cost=IV().cost,heads=['الكود','الصنف','النوع','نوع المنتج','الوحدة','وحدة الشراء','التصنيف','الحد الأدنى','الرصيد الكلي'];if(cost)heads.push('متوسط التكلفة');heads.push('الحالة','');return head('دليل الأصناف',ro()?'nitm':'','+ صنف جديد')+`<div class="box">${tbl(heads,sortCodesInactiveLast(IV().items).map(i=>{const b=stockSummary('',i.id),row=[esc(i.code),esc(i.name),`<span class="st">${esc(ityp(i))}</span>`,esc(i.pk||'—'),esc(i.unit),i.pu?`${esc(i.pu)} <small class="mu">(${q3(i.pf)} ${esc(i.unit)})</small>`:'—',esc(i.cat),ityp(i)==='مخزني'?q3(i.min):'—',ityp(i)==='مخزني'?ddl('why',WHY('i',i.id,{p:'q'}),q3(b.q),'الحركات المكوِّنة للرقم'):'—'];if(cost)row.push(ityp(i)==='مخزني'?(b.avg>0?ddl('why',WHY('i',i.id,{p:'avg'}),f(b.avg),'الحركات المكوِّنة للرقم'):'—'):'—');row.push(i.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',btn('card',i.id,'كشف حساب','g')+(isM()?btn('nitm',i.id,'تعديل','o')+(ityp(i)==='مخزني'?btn('mvitm',i.id,'نقل الحركات','o'):'')+btn('ditm',i.id,'حذف','r'):''));return row}))}</div>`};
const expAccs=(asset)=>((D.acc&&D.acc.accounts)||[]).filter(a=>a.active&&(asset?a.type==='asset'&&!a.cash&&!a.sys:a.type==='expense')).map(a=>[a.id,a.code+' · '+a.name]);
const itmSync=()=>{const t=($('#m [name=type]')||{}).value;$$('#m .it-life').forEach(e=>e.hidden=t!=='أصل');$$('#m .it-acc').forEach(e=>e.hidden=t==='مخزني');$$('#m .it-stk').forEach(e=>e.hidden=t!=='مخزني');const s=$('#m [name=acc]');if(s){const cur=s.value;s.innerHTML=[['','— الحساب الافتراضي للنوع —']].concat(expAccs(t==='أصل')).map(o=>`<option value="${esc(o[0])}"${o[0]==cur?' selected':''}>${esc(o[1])}</option>`).join('')}};
dlg.addEventListener('change',e=>{if(e.target&&e.target.name==='type'&&$('#m .it-life'))itmSync()});
A.nitm=i=>{const x=i?{...itm(i)}:{active:true};x.__nostk=ityp(x)!=='مخزني';mdl(i?'تعديل صنف '+x.code:'صنف جديد',fld('اسم الصنف','name',x.name,'text','full')+fld(i?'كود الصنف (تغييره لا يؤثر على الحركات)':'كود الصنف (فارغ = تلقائي)','code',x.code||'')+sel('نوع الصنف (يحدد المعالجة المحاسبية عند الاستلام)','type',[['مخزني','مخزني — يدخل المخزن (عدد وأدوات، مواد، شاكوش...)'],['مستهلك','مستهلك — مصروف مباشر عند الاستلام (بدون مخزون)'],['خدمة','خدمة — مصروف خدمات'],['أصل','أصل ثابت — يُسجَّل في الأصول الثابتة']],ityp(x),'full')+`<div class="it-acc full"${ityp(x)==='مخزني'?' hidden':''}>${sel('الحساب (اختياري)','acc',[['','— الحساب الافتراضي للنوع —']].concat(expAccs(ityp(x)==='أصل')),x.acc||'')}</div><div class="it-life"${ityp(x)==='أصل'?'':' hidden'}>${fld('العمر الإنتاجي (بالأشهر)','life',x.life||'','number')}</div>`+fld('وحدة القياس (الأساسية للمخزون)','unit',x.unit)+(i?'<div class="full" id="ufbox" hidden></div>':'')+XFH('Items',x,{only:['وحدات الشراء والبيع']})+sel('التصنيف (يورّث حسابات الإيراد/المصروف)','cat',[['','— بدون —']].concat(((D.svc||{}).cats||[]).filter(c=>c.active||c.name===x.cat).map(c=>[c.name,c.name])).concat(x.cat&&!((D.svc||{}).cats||[]).some(c=>c.name===x.cat)?[[x.cat,x.cat+' (غير مكوَّد)']]:[]),x.cat||'')+sel('حساب الإيراد (عند البيع)','revAcc',[['','— حسب التصنيف / الافتراضي —']].concat(((D.svc||{}).revAccs||[]).map(a=>[a.id,a.code+' · '+a.name])),x.revAcc||'')+sel('دور الصنف في الإنتاج','pk',[['','— غير محدد —'],['خامة','خامة'],['نصف مصنّع','نصف مصنّع (يدخل في منتجات أخرى)'],['منتج تام','منتج تام (يُباع للعميل)'],['مواد تعبئة وتغليف','مواد تعبئة وتغليف (كراتين، أفلام، ملصقات، ...)'],['مستلزمات تقديم','مستلزمات تقديم (أطباق، أكياس، ... تُصرف بالعدد الصحيح)']],x.pk||'')+fld('سعر البيع الافتراضي (للمبيعات)','price',x.price||'','number')+(IV().cost?fld('السعر المعياري (لحساب تكلفة المنتجات)','std',x.std||'','number'):'')+(IV().cost&&ityp(x)==='مخزني'?`<div class="full" style="background:var(--soft);padding:10px;border-radius:8px"><b>متوسط التكلفة المرجّح الحالي:</b> ${i&&stockSummary('',x.id).avg>0?f(stockSummary('',x.id).avg)+' ج.م':'لا توجد تكلفة مسجلة بعد'}<div class="mu">يُحسب من إجمالي قيمة المخزون ÷ إجمالي كميته، وفق المتوسط المرجّح المستخدم في الأرصدة.</div></div>`:'')+`<div class="it-stk"${ityp(x)==='مخزني'?'':' hidden'}>${fld('الحد الأدنى للمخزون','min',x.min||0,'number')}</div>`+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):'')+XFH('Items',x,{skip:['وحدات الشراء والبيع']}),()=>{const o=rd(),m=o.ufm;delete o.ufm;[['pu','pf','الشراء'],['su','sf','البيع']].forEach(([a,b,t])=>{o[a]=(o[a]||'').trim()});for(const [a,b,t] of [['pu','pf','الشراء'],['su','sf','البيع']])if(o[a]&&o[a]!==o.unit.trim()&&!(+o[b]>0)){toast('اكتب معامل وحدة '+t+': كل 1 '+o[a]+' = كم '+o.unit+'؟',1);return false}if(!o.name.trim()||!o.unit.trim()){toast('أدخل اسم الصنف والوحدة',1);return false}
  if(m==='conv'){if(!(+o.uf>0)){toast('اكتب معامل تحويل الوحدة',1);return false}if(!confirm('تحويل وحدة «'+x.name+'» من '+x.unit+' إلى '+o.unit+' (كل 1 '+x.unit+' = '+(+o.uf)+' '+o.unit+')؟\nتُحوَّل كل الكميات المسجلة في الحركات والمستندات والوصفات، وتبقى القيم المالية كما هي.'))return false}else delete o.uf;
  return run('saveItem',{...o,id:i||undefined},'تم حفظ الصنف')});if(i)unitSync(x)};
/* تغيير وحدة صنف عليه حركات: تصحيح اسم فقط، أو تحويل فعلي بمعامل */
const unitSync=x=>{const inp=$('#m [name=unit]'),box=$('#ufbox');if(!inp||!box)return;const s=stockSummary('',x.id);
  const prev=()=>{const e=$('#ufp'),k=+($('#m [name=uf]')||{}).value||0,m=($('#m [name=ufm]:checked')||{}).value,u=inp.value.trim();if(!e)return;const fw=$('#uffw');if(fw)fw.hidden=m!=='conv';
    e.innerHTML=m!=='conv'?`الكميات تبقى كما هي: الرصيد ${q3(s.q)} يُقرأ ${q3(s.q)} ${esc(u)}.`:k>0?`الرصيد: ${q3(s.q)} ${esc(x.unit)} ← <b>${q3(s.q*k)} ${esc(u)}</b>${IV().cost&&s.avg>0?` · متوسط التكلفة: ${f(s.avg)} ← <b>${(s.avg/k).toLocaleString('en-US',{maximumFractionDigits:4})}</b>`:''}. الحد الأدنى وسعر البيع والسعر المعياري تتحول تلقائيًا ما لم تغيّرها في هذه الشاشة.`:'اكتب المعامل لترى الرصيد بعد التحويل.'};
  const draw=()=>{const u=inp.value.trim(),ch=!!u&&u!==String(x.unit||'').trim();if(box.hidden===!ch){if(ch)prev();return}box.hidden=!ch;if(!ch){box.innerHTML='';return}
    box.innerHTML=`<div style="background:var(--soft,var(--s));padding:12px 14px;border-radius:10px"><b>تغيير الوحدة من «${esc(x.unit)}»</b><label class="chk"><input type="radio" name="ufm" value="name" checked> تصحيح اسم الوحدة فقط (الكميات المسجلة صحيحة كما هي)</label><label class="chk"><input type="radio" name="ufm" value="conv"> تحويل فعلي بمعامل (الكميات المسجلة بالوحدة القديمة)</label><div id="uffw" hidden style="margin-top:8px"><label>كل 1 ${esc(x.unit)} يساوي كم من الوحدة الجديدة؟</label><input name="uf" type="number" min="0" step="any" placeholder="مثال: 1000 لتحويل كجم إلى جرام" style="max-width:260px"></div><p class="mu" id="ufp" style="margin:8px 0 0"></p></div>`;prev()};
  inp.addEventListener('input',draw);inp.addEventListener('change',draw);box.addEventListener('input',prev);box.addEventListener('change',prev)};
A.ditm=i=>{const x=itm(i);if(confirm('حذف الصنف «'+x.name+'» نهائيًا من الدليل؟\nلا يُحذف إن كانت عليه حركات أو مستخدمًا في مستندات؛ انقل حركاته أولًا بزر «نقل الحركات».'))run('delItem',{id:i},'تم حذف الصنف')};
/* نقل حركات صنف إلى صنف آخر: كل الحركات، أو مستندات محددة */
let MV=null;
A.mvitm=async i=>{let j;try{j=await api('itemMoveInfo',{id:i})}catch(e){toast(e.message,1);return}
  const x=itm(i),T=sortCodesInactiveLast(IV().items).filter(z=>z.active&&z.id!==i&&ityp(z)==='مخزني');MV={i,j};
  if(!T.length){toast('لا يوجد صنف مخزني آخر لنقل الحركات إليه',1);return}
  mdl('نقل حركات الصنف '+x.code+' · '+x.name,`<div class="full mu">تنتقل الحركات بكمياتها وقيمها كما هي إلى الصنف الآخر، فلا يتغير إجمالي قيمة المخزون ولا أي قيد محاسبي.${j.use?' مستخدم حاليًا في: '+esc(j.use)+'.':''}</div>`
   +kv('الرصيد الحالي',q3(stk('',i))+' '+x.unit)+kv('مستندات عليها حركات',String(j.n))
   +sel('الصنف المنقول إليه','to',[['','— اختر الصنف —']].concat(T.map(z=>[z.id,z.code+' · '+z.name+' ('+z.unit+')'])),'','full')
   +`<div class="full" id="mvf" hidden><label id="mvfl"></label><input name="f" type="number" min="0" step="any" value=""></div>`
   +sel('ما الذي يُنقل؟','scope',[['all','كل الحركات وكل استخدامات الصنف (فواتير، وصفات، أوامر، قوائم أسعار)'],['docs','مستندات محددة فقط']],'all','full')
   +`<div class="full" id="mvd" hidden style="max-height:46vh;overflow:auto">${tbl(['','المستند','النوع','التاريخ','المخزن','المرجع','الكمية'].concat(IV().cost?['القيمة']:[],['الحالة']),j.docs.map(d=>[`<input type="checkbox" class="mvc" value="${esc(d.id)}" aria-label="تحديد ${esc(d.no)}">`,esc(d.no),esc(({MIS:'صرف للإنتاج',MRT:'مرتجع إنتاج',MFR:'استلام منتج تام'})[d.type]||DT[d.type]||d.type),esc(d.date),esc(whn(d.wh)),esc(d.party||''),q3(d.q)].concat(IV().cost?[f(d.v||0)]:[],[esc(d.st)]))).replace('<table','<table data-nolg data-notf')}</div>`
   +sel('الصنف الحالي بعد النقل','after',[['keep','يبقى كما هو (لتسجيل حركات أخرى عليه)'],['stop','يُوقف'],['del','يُحذف نهائيًا من الدليل']],'keep','full'),
   async()=>{const o=rd(),t=itm(o.to);if(!o.to){toast('اختر الصنف المنقول إليه',1);return false}const fv=$('#mvf').hidden?'':o.f;
    if(!$('#mvf').hidden&&!(+fv>0)){toast('اكتب معامل التحويل بين الوحدتين',1);return false}
    const ds=$$('#mvd .mvc:checked').map(c=>c.value);if(o.scope==='docs'&&!ds.length){toast('حدد مستندًا واحدًا على الأقل',1);return false}
    if(!confirm('نقل '+(o.scope==='docs'?ds.length+' مستند':'كل حركات')+' «'+x.name+'» إلى «'+t.name+'»؟'+(+fv>0&&+fv!==1?'\nكل 1 '+x.unit+' = '+(+fv)+' '+t.unit:'')+(o.scope==='all'?'\nبعد النقل لا يمكن فصل حركات الصنفين تلقائيًا.':'')+(o.after==='del'?'\nسيُحذف الصنف الحالي نهائيًا.':'')))return false;
    const r=await run('moveItem',{from:i,to:o.to,f:fv,scope:o.scope,docs:o.scope==='docs'?ds:undefined,after:o.scope==='docs'?'keep':o.after},'');if(!r)return false;
    toast('نُقلت '+r.moves+' حركة في '+r.docs+' مستند'+(r.done?'. '+r.done:''));return true},'نقل الحركات');
  const m=$('#mb'),sy=()=>{if(!$('#mvd'))return;const t=itm(($('#m [name=to]')||{}).value),d=$('#m [name=scope]').value==='docs',nu=s=>String(s||'').trim();$('#mvd').hidden=!d;const a=$('#m [name=after]');a.closest('.full').style.display=d?'none':'';
    const df=!!t.id&&nu(t.unit)!==nu(x.unit);$('#mvf').hidden=!df;if(df)$('#mvfl').textContent='الوحدتان مختلفتان: كل 1 '+x.unit+' يساوي كم '+t.unit+'؟'};
  m.addEventListener('change',sy);sy()};

/* ---------- المخازن + رصيد افتتاحي + فحص السلامة ---------- */
V.i_wh=()=>head('المخازن','nwh','+ مخزن جديد',`<button class="b o" data-a="opn" data-i="">رصيد افتتاحي</button><button class="b o" data-a="rec" data-i="">فحص سلامة الأرصدة</button>`)+`<div class="box">${tbl(['الكود','المخزن','النوع','الموقع','أمين المخزن','الفرع','الحالة',''],sortCodesInactiveLast(IV().wh).map(w=>[esc(w.code),esc(w.name),esc(w.kind||'—'),esc(w.loc),esc(w.keeper||'—'),esc(((D.projects||[]).find(p=>p.id===w.proj)||{}).name||'—'),w.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',btn('nwh',w.id,'تعديل','o')]))}</div>`;
A.nwh=i=>{const x=i?IV().wh.find(w=>w.id==i):{active:true};mdl(i?'تعديل مخزن':'مخزن جديد',fld('اسم المخزن','name',x.name,'text','full')+fld('الموقع','loc',x.loc,'text','full')+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):'')+XFH('Warehouses',x),()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم المخزن',1);return false}return run('saveWh',{...o,id:i||undefined},'تم حفظ المخزن')})};
A.opn=()=>{if(!actWh().length){toast('أضف مخزنًا أولًا',1);return}mdl('رصيد افتتاحي',`<div class="full mu">يُستخدم مرة واحدة لتحميل الأرصدة الحالية قبل بدء التشغيل. التكلفة إلزامية لكل صنف.</div>`+whSel()+fld('التاريخ','date',today(),'date')+led('opn',[])+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),it=lget();
  if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0)||!(+z.c>0))){toast('أدخل الصنف والكمية وتكلفة الوحدة (أكبر من صفر) لكل بند',1);return false}
  return run('postOpn',{...o,items:it.map(z=>({item:z.item,q:+z.q,c:+z.c}))},'تم ترحيل الرصيد الافتتاحي')},'ترحيل')};
A.rec=async()=>{try{const j=await api('reconcile');mdl('فحص سلامة الأرصدة',`<div class="full">${j.issues.length?`<p style="color:#a11"><b>تم العثور على ${j.issues.length} ملاحظة:</b></p><ul>${j.issues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="good"><b>✔ لا توجد اختلافات.</b></p>`}<p class="mu">تمت مطابقة ${j.ledgerRows} حركة في دفتر المخزون مع ${j.docs} مستند وأوامر التوريد وطلبات الصرف.</p></div>`,null)}catch(e){toast(e.message,1)}};
})();
