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
// mode: q = صنف + كمية | cnt = صنف + رصيد دفتري + كمية فعلية | opn = صنف + كمية + تكلفة الوحدة
const ityp=i=>(i&&i.type)||'مخزني';
const iopts=(s,all)=>'<option value="">— اختر الصنف —</option>'+IV().items.filter(i=>(i.active||i.id==s)&&(all||ityp(i)==='مخزني')).map(i=>`<option value="${esc(i.id)}"${bcA(i)}${i.id==s?' selected':''}>${esc(i.code)} · ${esc(i.name)}</option>`).join('');
const lrow=(mode,x={})=>{const sel=`<select class="li" style="min-width:200px">${iopts(x.item)}</select>`,
  qi=`<input class="lq" type="number" min="0" step="any" value="${x.q??x.cnt??''}" style="width:90px">`;
  let cells=`<td>${sel}<div class="sub av"></div></td><td class="un">${esc(unit(x.item))}</td>`;
  if(mode=='cnt'){const cs=IV().cost;cells+=`<td class="sy">—</td>`+(cs?`<td class="ac"><span class="au">—</span><input class="lc" type="number" min="0" step="any" value="${x.c??''}" placeholder="تكلفة الوحدة" title="تكلفة الوحدة — تُستخدم فقط إن لم توجد أي تكلفة سابقة للصنف" style="width:90px;display:none"></td>`:'')+`<td>${qi}</td><td class="df">—</td>`+(cs?`<td class="dv">—</td>`:'')}
  else if(mode=='opn')cells+=`<td>${qi}</td><td><input class="lc" type="number" min="0" step="any" value="${x.c??''}" style="width:100px"></td>`;
  else cells+=`<td>${qi}</td>`;
  return `<tr>${cells}<td><button type="button" class="b s r" onclick="this.closest('tr').remove()">✕</button></td></tr>`};
const lhead={q:['الصنف','الوحدة','الكمية'],cnt:['الصنف','الوحدة','الرصيد الدفتري','الكمية الفعلية'],opn:['الصنف','الوحدة','الكمية','تكلفة الوحدة']};
const lh=mode=>mode=='cnt'?(IV().cost?['الصنف','الوحدة','الرصيد الدفتري بالتاريخ','متوسط التكلفة','الكمية الفعلية','الفرق','قيمة الفرق']:['الصنف','الوحدة','الرصيد الدفتري بالتاريخ','الكمية الفعلية','الفرق']):lhead[mode];
const led=(mode,rows)=>`<div class="full" style="overflow-x:auto"><style>#le td{vertical-align:middle}#le td.sy,#le td.ac,#le td.df,#le td.dv{white-space:nowrap}</style><table id="le" data-mode="${mode}"><thead><tr>${lh(mode).map(h=>`<th>${h}</th>`).join('')}<th></th></tr></thead><tbody>${(rows&&rows.length?rows:[{}]).map(x=>lrow(mode,x)).join('')}</tbody></table><button type="button" class="b o s" style="margin-top:6px" onclick="ladd()">+ إضافة صنف</button></div>`;
window.ladd=()=>{const m=$('#le').dataset.mode;$('#le tbody').insertAdjacentHTML('beforeend',lrow(m));icalc()};
const lget=()=>{const m=$('#le').dataset.mode;return $$('#le tbody tr').map(r=>({item:r.querySelector('.li').value,q:r.querySelector('.lq').value,c:(r.querySelector('.lc')||{}).value,cnt:r.querySelector('.lq').value})).filter(x=>x.item||x.q!=='')};
// عرض المتاح/الرصيد الدفتري حسب المخزن المختار في نفس النافذة
window.icalc=()=>{const t=$('#le');if(!t)return;const m=t.dataset.mode,w=($('#m [name=wh]')||{}).value;
  t.querySelectorAll('tbody tr').forEach(r=>{const id=r.querySelector('.li').value;r.querySelector('.un').textContent=unit(id);
    const av=r.querySelector('.av'),sy=r.querySelector('.sy');
    if(m=='cnt'){const dt=($('#m [name=date]')||{}).value,AT=window.CNT_AT,okd=!!(AT&&w&&dt&&AT.key===w+'|'+dt),q0=okd&&id?(+AT.q[id]||0):null,cv=r.querySelector('.lq').value,dfE=r.querySelector('.df'),dvE=r.querySelector('.dv'),auE=r.querySelector('.au'),lcE=r.querySelector('.lc');
      if(sy)sy.textContent=!id?'—':(okd?q3(q0):'…');if(av)av.textContent='';
      const unitV=okd&&id&&AT.cost?(+AT.unit[id]||0):0;
      const d=(q0==null||cv==='')?null:Math.round(((+cv)-q0)*1000)/1000;
      if(dfE){dfE.textContent=d==null?'—':q3(d);dfE.style.color=d==null||d===0?'':(d<0?'#b3261e':'#1e7a46')}
      if(auE)auE.textContent=!id?'—':(okd&&AT.cost?(unitV>0?f(unitV):'غير معروفة'):'—');
      if(lcE)lcE.style.display=(okd&&AT.cost&&id&&!(unitV>0)&&d!=null&&d>0)?'':'none';
      if(dvE){let v=null;if(d!=null){const u2=unitV>0?unitV:(+(lcE&&lcE.value)||0);v=d===0?0:(u2>0||d<0?Math.round(d*u2*100)/100:null)}dvE.textContent=v==null?(d!=null&&d>0?'أدخل التكلفة':'—'):f(v);dvE.style.color=v==null||v===0?'':(v<0?'#b3261e':'#1e7a46');dvE.dataset.v=v==null?'':v}
      return}
    if(sy)sy.textContent=id&&w?q3(stk(w,id)):'—';
    if(av)av.textContent=!id?'':(m=='q'&&iis('requester')&&!is('admin')?'المتاح بالمخازن: '+q3(D.avail[id]||0):(w?'المتاح بالمخزن: '+q3(stk(w,id)):'المتاح بالمخازن: '+q3(D.avail[id]||0)))});
  if(m=='cnt'){const vs=[...t.querySelectorAll('tbody .dv')].map(e=>+e.dataset.v||0),over=vs.filter(x=>x>0).reduce((a,b)=>a+b,0),sh=vs.filter(x=>x<0).reduce((a,b)=>a+b,0),sm=$('#cnt-sum');if(sm)sm.textContent=IV().cost?('زيادة '+f(over)+' · عجز '+f(-sh)+' · صافي أثر الجرد '+f(over+sh)):''}
};
/* الجرد بتاريخ محدد: جلب الرصيد الدفتري ومتوسط التكلفة من حركات المخزن حتى تاريخ الجرد */
window.cntRefresh=async()=>{const t=$('#le');if(!t||t.dataset.mode!=='cnt')return;const w=($('#m [name=wh]')||{}).value,dt=($('#m [name=date]')||{}).value;
  if(!w||!dt){window.CNT_AT=null;icalc();return}
  const key=w+'|'+dt;if(window.CNT_AT&&window.CNT_AT.key===key){icalc();return}
  window.CNT_AT=null;icalc();
  try{const j=await api('stockAt',{wh:w,date:dt});if((($('#m [name=wh]')||{}).value+'|'+($('#m [name=date]')||{}).value)!==key)return;window.CNT_AT={key,...j};icalc()}catch(e){toast(e.message,1)}};
dlg.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.matches('#le .lq,#le .lc')&&$('#le')&&$('#le').dataset.mode==='cnt')icalc()});
const prevHook=mdlHook;mdlHook=()=>{prevHook&&prevHook();icalc();window.cntRefresh&&window.cntRefresh()};
dlg.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.matches('#le .li,#m [name=wh]'))icalc();
  if(t.matches('#m [name=wh],#m [name=date]'))window.cntRefresh&&window.cntRefresh();
  if(t.matches('#dirIssue .li'))window.dirCalc&&window.dirCalc();
  if(t.name=='poId')A.grnFill();
});
const lines=(it,mode)=>{
  const cost=IV().cost,isDirectIssue=mode==='iss'&&it.some(x=>x.price!=null),h=['م','الصنف'];
  if(isDirectIssue)h.push('البيان','الوحدة','الكمية','القيمة','الإجمالي');
  else {h.push('الوحدة');if(mode=='cnt')h.push('الدفتري','الفعلي','الفرق');else if(mode=='grn')h.push('البيان','الكمية','المعامل');else h.push('الكمية');}
  /* طلب الصرف: عمود «المصروف حتى الآن» يُضاف للصفوف عند توفره، فيجب أن يكون له رأس يطابقه */
  if(mode=='req'&&it.some(x=>x.i!=null))h.push('المصروف');
  if(cost&&mode!='cnt'&&mode!='req')h.push(mode=='opn'?'تكلفة الوحدة':'تكلفة المخزون');if(cost&&mode=='cnt')h.push('متوسط التكلفة','قيمة التسوية');
  return tbl(h,it.map((x,n)=>{
    if(mode=='grn'){const r=[n+1,x.ns?'<small class="mu">خدمة / غير مخزني</small>':esc(iname(x.item)),esc(x.ns?x.u:unit(x.item)),esc(x.d),q3(x.q),x.ns?'—':q3(x.cf)];if(cost)r.push(f(x.v));return r}
    if(mode=='cnt'){const r=[n+1,esc(iname(x.item)),esc(unit(x.item)),q3(x.sys),q3(x.cnt),x.delta==null?'—':q3(x.delta)];if(cost){r.push(x.unit?f(x.unit):'—');r.push(x.v==null?'—':f(x.v))}return r}
    if(isDirectIssue){const r=[n+1,esc(iname(x.item)),esc(x.n||''),esc(unit(x.item)),q3(x.q),f(x.price||0),f(x.amount||0)];if(cost)r.push(f(x.v||0));return r}
    const r=[n+1,esc(iname(x.item)),esc(unit(x.item)),q3(x.q)];
    if(mode=='req'){const g=x.i;if(g!=null)r.push(q3(g))}
    if(cost&&mode=='opn')r.push(f(x.c));else if(cost&&mode!='req')r.push(x.v==null?'—':f(x.v));
    return r}));
};

/* ---------- لوحة التحكم ---------- */
const lowItems=()=>IV().items.filter(i=>i.active&&i.min>0&&stk('',i.id)<=i.min);
V.i_dash=()=>{const r=roleOf(),d=IV().docs,n=(t,s)=>d.filter(x=>x.type==t&&x.st==s).length;
  if(r=='requester'){const m=d.filter(x=>x.type=='REQ');
    return `<div class="cards">${[['إجمالي طلباتي',m.length],['قيد الاعتماد',m.filter(x=>x.st=='جديد').length],['جاهزة / قيد الصرف',m.filter(x=>['معتمد','مصروف جزئيًا'].includes(x.st)).length],['تم صرفها',m.filter(x=>x.st=='مصروف').length]].map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div><div class="box"><h3>آخر طلباتي</h3>${tbl(['الرقم','التاريخ','الجهة','الحالة'],m.slice(0,6).map(x=>[x.no,x.date,esc(x.partyAcc?accLabel(x.partyAcc):x.party),st(x.st)]))}</div>`}
  const val=IV().stock.reduce((s,x)=>s+(x.v||0),0),low=lowItems();
  const on=tabOn,sK=on('i_stock'),cd=[];if(on('i_items')||sK)cd.push(['أصناف نشطة',IV().items.filter(i=>i.active).length]);if(sK)cd.push(['أصناف تحت الحد الأدنى',low.length]);
  if(IV().cost&&sK)cd.push(['قيمة المخزون (ج.م)',f(val)]);
  if(isM()&&on('i_req'))cd.push(['طلبات صرف بانتظار الاعتماد',n('REQ','جديد')]);if(isM()&&on('i_cnt'))cd.push(['جرد بانتظار الاعتماد',n('CNT','مقدم')]);
  if(on('i_req'))cd.push(['طلبات جاهزة للصرف',n('REQ','معتمد')+n('REQ','مصروف جزئيًا')]);if(on('i_grn'))cd.push(['أوامر توريد بانتظار الاستلام',IV().pos.length]);if(on('i_trf'))cd.push(['تحويلات في الطريق',n('TRF','مرسل')]);
  return `<div class="cards">${cd.map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`+
  (!sK?'':`<div class="box"><h3>أصناف تحت الحد الأدنى</h3>${tbl(['الكود','الصنف','الرصيد','الحد الأدنى','المقترح شراؤه','المورد الأساسي','مدة التوريد'],low.map(i=>{const b=stk('',i.id),n=Math.max((i.max>0?i.max:i.min*2)-b,i.moq||0),p=i.pf>0?Math.ceil(n/i.pf):0;return[esc(i.code),esc(i.name),q3(b)+' '+esc(i.unit),q3(i.min),p?`<b>${q3(p)} ${esc(i.pu)}</b> <small class="mu">(${q3(p*i.pf)} ${esc(i.unit)})</small>`:`<b>${q3(n)} ${esc(i.unit)}</b>`,esc((((D.xr||{}).sups||[]).find(s=>s[0]===i.sup)||[])[1]||'—'),i.lead?i.lead+' يوم':'—']}))}</div>`)+
  `<div class="box"><h3>آخر الحركات</h3>${tbl(['المستند','النوع','التاريخ','المخزن','الحالة'],d.filter(x=>x.type!='REQ').slice(0,8).map(x=>[x.no,DT[x.type],x.date,esc(whn(x.wh)),st(x.st)]))}</div>`};

/* ---------- الأرصدة ---------- */
let swf='';
V.i_stock=()=>{const cost=IV().cost,h=['الكود','الصنف','الوحدة','الرصيد','الحد الأدنى','الحالة'];if(cost)h.push('متوسط التكلفة','القيمة');h.push('');
  const wopt='<option value="">كل المخازن</option>'+sortCodesInactiveLast(IV().wh).map(w=>`<option value="${esc(w.id)}"${w.id==swf?' selected':''}>${esc(w.name)}</option>`).join('');
  const rows=sortCodesInactiveLast(IV().items.filter(i=>i.active||stk(swf,i.id))).map(i=>{const b=stockSummary(swf,i.id),q=b.q,v=b.v;
    const low=i.min>0&&q<=i.min,r=[esc(i.code),esc(i.name),esc(i.unit),ddl('mvi',i.id,q3(q),'حركات الصنف'),q3(i.min),low?'<span class="st" style="background:#fde2e2;color:#a11">تحت الحد</span>':'<span class="st">طبيعي</span>'];
    if(cost)r.push(b.avg>0?ddl('mvi',i.id,f(b.avg),'حركات الصنف'):'—',ddl('mvi',i.id,f(v),'حركات الصنف'));r.push(btn('card',i.id,'كشف حساب','o'));return r});
  return head('أرصدة المخازن','',' ',`<select class="sel-sm" onchange="swf_(this.value)">${wopt}</select>`)+`<div class="box">${tbl(h,rows)}</div>`};
window.swf_=v=>{swf=v;render()};
let CARD_ITEM='';
const cardRowsHtml=(j,cost)=>{
  const h=['التاريخ','النوع','المستند','المخزن'];if(j.mode!=='value')h.push('الكمية','الرصيد الكمي');if(j.mode!=='qty'&&cost)h.push('القيمة','الرصيد القيمي');
  return tbl(h,j.rows.map(r=>{const a=[r.date,esc(({MIS:'صرف للإنتاج',MRT:'مرتجع إنتاج',MFR:'استلام منتج تام','REV-MIS':'عكس صرف إنتاج','REV-MRT':'عكس مرتجع إنتاج','REV-MFR':'عكس استلام منتج'})[r.type]||r.type),esc(r.docNo),esc(whn(r.wh))];if(j.mode!=='value')a.push(q3(r.qty),q3(r.bq));if(j.mode!=='qty'&&cost)a.push(f(r.value),f(r.bv));return a}));
};
const cardFetch=async()=>api('stockCard',HR.p({item:CARD_ITEM,wh:swf||undefined,from:($('#m [name=cardFrom]')||{}).value||'',to:($('#m [name=cardTo]')||{}).value||'',mode:($('#m [name=cardMode]')||{}).value||'both',hideRev:($('#m [name=hideRev]')||{}).checked!==false}));
A.card=async(i,ttl)=>{try{CARD_ITEM=i;const j=await api('stockCard',HR.p({item:i,wh:swf||undefined,mode:'both',hideRev:true})),cost=IV().cost;
  mdl((ttl||'كشف حساب الصنف')+': '+j.item.code+' · '+j.item.name,`<div class="full db" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">${fld('من تاريخ','cardFrom','','date')}${fld('إلى تاريخ','cardTo','','date')}${cost?sel('طريقة العرض','cardMode',[['qty','كمية'],['value','قيمة'],['both','كمية وقيمة']],'both'):''}${HR.box()}<button type="button" class="b" data-a="cardf">عرض النتائج</button></div><div class="full mu" id="cardtot"></div><div class="full" id="cardbody" style="overflow-x:auto">${cardRowsHtml(j,cost)}</div><div class="full"><button class="b g" data-a="cardp" data-i="${esc(i)}">طباعة</button> <button class="b g" data-a="cardx" data-i="${esc(i)}">Excel</button></div>`,null);A.cardTotals(j)}catch(e){toast(e.message,1)}};
A.mvi=i=>A.card(i,'حركات الصنف'); /* الرقم المرتبط (كمية/تكلفة/قيمة) يفتح جدول حركات الصنف */
A.cardTotals=j=>{const b=$('#cardtot');if(!b)return;b.innerHTML='رصيد أول المدة: '+(j.mode==='value'?f(j.openingV):q3(j.openingQ))+' — رصيد آخر المدة: '+(j.mode==='value'?f(j.closingV):q3(j.closingQ));};
A.cardf=async()=>{try{const j=await cardFetch(),b=$('#cardbody');if(b)b.innerHTML=cardRowsHtml(j,IV().cost);A.cardTotals(j)}catch(e){toast(e.message,1)}};
const cardOut=async(i,x)=>{try{const j=await api('stockCard',HR.p({item:i,wh:swf||undefined,from:($('#m [name=cardFrom]')||{}).value||'',to:($('#m [name=cardTo]')||{}).value||'',mode:($('#m [name=cardMode]')||{}).value||'both',hideRev:($('#m [name=hideRev]')||{}).checked!==false})),cost=IV().cost;docOut(printHead('كشف حساب الصنف — '+j.item.name)+cardRowsHtml(j,cost)+`<p>رصيد أول المدة: ${j.mode==='value'?f(j.openingV):q3(j.openingQ)} — رصيد آخر المدة: ${j.mode==='value'?f(j.closingV):q3(j.closingQ)}</p>`+printFoot(),'كشف حساب '+j.item.name,x?1:0)}catch(e){toast(e.message,1)}};
A.cardp=i=>cardOut(i,0);A.cardx=i=>cardOut(i,1);

/* ---------- عرض مستند + طباعة + عكس ---------- */
const hdr=d=>kv('الرقم',d.no)+kv('النوع',DT[d.type])+kv('الحالة',d.st)+kv('التاريخ',d.date)+(d.wh?kv(d.type=='TRF'?'من مخزن':'المخزن',whn(d.wh)):'')+(d.wh2?kv('إلى مخزن',whn(d.wh2)):'')+(d.refNo?kv('المرجع',d.refNo):'')+(d.party&&!(d.type=='ISS'&&d.partyAcc)?kv(d.type=='GRN'?'المورد':'الجهة / المستلم',d.type=='REQ'?dpl(d.party):d.party):'')+(d.partyAcc?kv('الحساب المقابل',accLabel(d.partyAcc)):'')+(d.proj?kv('الفرع',pjl(d.proj)):'')+(d.dn?kv('رقم إذن التسليم',d.dn):'')+kv('أعدّه',d.byName)+(d.actBy?kv('آخر إجراء بواسطة',d.actBy):'')+(d.reason?kv('السبب / الملاحظة',d.reason):'')+(d.rev?kv('العكس',String(d.rev).split('|').slice(1).join(' — ')):'');
A.vd=i=>{const d=vdoc(i),m={REQ:'req',ISS:'iss',GRN:'grn',TRF:'trf',CNT:'cnt',OPN:'opn',DNI:'opn'}[d.type];
  const it=d.type=='REQ'?d.items.map((x,n)=>Object.assign({},x,{i:(d.iss||[])[n]||0})):d.items;
  mdl(DT[d.type]+' '+d.no,hdr(d)+`<div class="full" style="overflow-x:auto">${lines(it,m=='req'?'req':m)}${d.type=='REQ'?'<p class="mu">آخر عمود: الكمية المصروفة حتى الآن</p>':''}</div>`+(d.note?`<div class="full"><label>ملاحظات</label>${esc(d.note)}</div>`:'')+attBox(d.type=='REQ'?'REQ':'DOC',d.id),null)};
A.pd=(i,x)=>{const d=vdoc(i),m={ISS:'iss',GRN:'grn',TRF:'trf',REQ:'req',CNT:'cnt',OPN:'opn',DNI:'opn'}[d.type],cost=IV().cost;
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
/* الطرف المرتبط بالحساب المقابل: يظهر بجانبه (على يساره) عند اختيار حساب مرتبط بأطراف (خزينة/بنك، موظف، أصل مكوَّد) بنفس قاعدة قيود اليومية */
window.dirPty=keep=>{const m=$('#m'),box=m&&m.querySelector('.dr-pt');if(!box)return;const acc=(m.querySelector('[name=partyAcc]')||{}).value,p=(acc&&window.PTY)?PTY.of(acc):null,se=box.querySelector('select'),lb=box.querySelector('label');
  if(!p){box.hidden=true;se.innerHTML='';box.dataset.k='';return}
  let o;if(p.k==='bnk'){const L=PTY.bnk(acc);o=(L.length===1?'':'<option value="">— اختر الخزينة / البنك —</option>')+L.map(b=>`<option value="${esc(b.id)}"${L.length===1?' selected':''}>${esc(b.code+' · '+b.name+' ('+b.kind+')')}</option>`).join('')}
  else o=`<option value="">— اختر ${esc(p.l)} —</option>`+PTY.list(p.k).map(z=>`<option value="${esc(z[0])}">${esc(z[1])}</option>`).join('');
  se.innerHTML=o;if(keep&&[...se.options].some(z=>z.value===keep))se.value=keep;lb.textContent=p.l+' *';box.dataset.k=p.k;box.hidden=false};
dlg.addEventListener('change',e=>{if(e.target&&e.target.name==='partyAcc'&&e.target.closest&&e.target.closest('#m'))window.dirPty()});
const dirRow=(x={})=>`<tr><td><select class="li" style="min-width:190px">${iopts(x.item)}</select><div class="sub av"></div></td><td><input class="dn" maxlength="200" value="${esc(x.n||'')}" placeholder="البيان" style="min-width:140px"></td><td class="un">${esc(unit(x.item))}</td><td><input class="lq" type="number" min="0" step="any" value="${x.q??''}" style="width:85px"></td><td><input class="dp" type="number" min="0" step="any" value="${x.price??''}" style="width:100px"></td><td class="dtot">0.00</td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();dirCalc()">×</button></td></tr>`;
window.dirCalc=()=>{$$('#dirIssue tbody tr').forEach(r=>{const q=+r.querySelector('.lq').value||0,p=+r.querySelector('.dp').value||0,id=r.querySelector('.li').value,w=($('#m [name=wh]')||{}).value,allowNeg=D.settings&&(D.settings.allowNegativeStock===true||String(D.settings.allowNegativeStock).toLowerCase()==='true');r.querySelector('.dtot').textContent=f(q*p);r.querySelector('.un').textContent=unit(id);const av=r.querySelector('.av');if(av){if(!id)av.textContent='';else if(!w)av.textContent='اختر المخزن';else{const have=stk(w,id);av.innerHTML='المتاح في المخزن: <b>'+q3(have)+'</b>'+(q>have?(allowNeg?' <span style="color:#986000">— سيسمح بالصرف بالسالب</span>':' <span style="color:#b3261e">— رصيد غير كافٍ</span>'):'')}}})};window.dirAdd=()=>{$('#dirIssue tbody').insertAdjacentHTML('beforeend',dirRow());dirCalc()};
dlg.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#dirIssue'))window.dirCalc()});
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

/* ---------- الجرد ---------- */
V.i_cnt=()=>{const me=D.user.username;return head('الجرد',ro()?'ncnt':'','+ جرد جديد')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','الحالة','إجراءات'],docs('CNT').map(x=>{let b=btn('vd',x.id,'عرض','o');
  if(ro()&&['مسودة','مرفوض'].includes(x.st)&&(x.by==me||isM()))b+=btn('ncnt',x.id,'تعديل','o')+btn('csb',x.id,'تقديم للاعتماد')+btn('dcnt',x.id,'حذف','r');
  if(x.st=='مقدم'&&isM()&&(x.by!=me||is('admin')))b+=btn('cok',x.id,'اعتماد وترحيل')+btn('crj',x.id,'رفض','r');
  return[x.no,x.date,esc(whn(x.wh)),st(x.st)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),b]}))}</div>`};
A.ncnt=i=>{const x=i?vdoc(i):{items:[],date:today()};window.CNT_AT=null;
  mdl(i?'تعديل جرد':'جرد جديد',`<div class="full mu">الجرد يُجرى بتاريخ محدد: يُحسب «الرصيد الدفتري» من حركات المخزن حتى ذلك التاريخ، وتُقيَّم الفروق بمتوسط التكلفة المتبع في المخزون وتُرحَّل إلى حساب «فروقات الجرد» بتاريخ الجرد نفسه. يُعاد احتساب الرصيد الدفتري لحظة الاعتماد إن رُحِّلت حركات بتاريخ سابق بعد حفظ الجرد. رحّل المستندات المؤرخة قبل تاريخ الجرد (مثل فواتير المبيعات المسودة) قبل اعتماده.</div>`+whSel(x.wh)+fld('تاريخ الجرد','date',x.date,'date')+`<div class="full"><button type="button" class="b o s" onclick="cfill()">تعبئة بكل أصناف المخزن المختار بتاريخ الجرد</button> <span id="cnt-sum" class="mu"></span></div>`+led('cnt',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=lget();
    if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length||it.some(z=>!z.item||z.cnt===''||!(+z.cnt>=0))){toast('اختر الصنف وأدخل الكمية الفعلية لكل بند',1);return false}
    return run('saveCnt',{...o,items:it.map(z=>({item:z.item,cnt:+z.cnt,c:z.c||undefined})),id:i||undefined,ver:x.ver},'تم حفظ الجرد')});const di=$('#m [name=date]');if(di)di.max=today();window.cntRefresh&&window.cntRefresh()};
window.cfill=async()=>{const w=($('#m [name=wh]')||{}).value,dt=($('#m [name=date]')||{}).value;if(!w){toast('اختر المخزن أولًا',1);return}
  try{const j=await api('stockAt',{wh:w,date:dt});window.CNT_AT={key:w+'|'+dt,...j};
    const its=IV().items.filter(i=>i.active&&ityp(i)==='مخزني'&&Math.abs(+j.q[i.id]||0)>1e-9);
    if(!its.length){toast('لا توجد أصناف ذات رصيد في هذا المخزن بتاريخ '+dt,1);return}
    if($$('#le tbody tr').some(r=>r.querySelector('.li').value&&r.querySelector('.lq').value!=='')&&!confirm('ستُستبدل البنود الحالية بكل أصناف المخزن. متابعة؟'))return;
    $('#le tbody').innerHTML=its.map(i=>lrow('cnt',{item:i.id})).join('');icalc()}catch(e){toast(e.message,1)}};
A.csb=i=>{if(confirm('تقديم الجرد للاعتماد؟'))run('submitCnt',{id:i,ver:vdoc(i).ver},'تم تقديم الجرد')};
A.dcnt=i=>{const d=vdoc(i);if(confirm('حذف الجرد '+d.no+' نهائيًا؟ لم يُرحَّل منه شيء للمخزون.'))run('delCnt',{id:i,ver:d.ver},'تم حذف الجرد')};
A.cok=async i=>{if(!confirm('اعتماد الجرد وترحيل فروقه على المخزون؟'))return;const body={id:i,ver:vdoc(i).ver,decision:'مرحّل'};let j=await run('decideCnt',body);
  if(j&&j.needConfirm){if(!confirm(j.warn+'\n\nهل تريد اعتماد الجرد رغم ذلك؟'))return;j=await run('decideCnt',Object.assign({},body,{ver:vdoc(i).ver,force:true}))}
  if(j&&!j.needConfirm)toast('تم اعتماد الجرد وترحيل الفروق')};
A.crj=i=>mdl('رفض الجرد '+vdoc(i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decideCnt',{id:i,ver:vdoc(i).ver,decision:'مرفوض',reason:r},'تم رفض الجرد')},'تأكيد الرفض');

/* ---------- الأصناف ---------- */
V.i_items=()=>{const cost=IV().cost,heads=['الكود','الصنف','النوع','نوع المنتج','الوحدة','وحدة الشراء','التصنيف','الحد الأدنى','الرصيد الكلي'];if(cost)heads.push('متوسط التكلفة');heads.push('الحالة','');return head('دليل الأصناف',ro()?'nitm':'','+ صنف جديد')+`<div class="box">${tbl(heads,sortCodesInactiveLast(IV().items).map(i=>{const b=stockSummary('',i.id),row=[esc(i.code),esc(i.name),`<span class="st">${esc(ityp(i))}</span>`,esc(i.pk||'—'),esc(i.unit),i.pu?`${esc(i.pu)} <small class="mu">(${q3(i.pf)} ${esc(i.unit)})</small>`:'—',esc(i.cat),ityp(i)==='مخزني'?q3(i.min):'—',ityp(i)==='مخزني'?ddl('mvi',i.id,q3(b.q),'حركات الصنف'):'—'];if(cost)row.push(ityp(i)==='مخزني'?(b.avg>0?f(b.avg):'—'):'—');row.push(i.active?'<span class="st">نشط</span>':'<span class="st">موقوف</span>',btn('card',i.id,'كشف حساب','g')+(isM()?btn('nitm',i.id,'تعديل','o')+(ityp(i)==='مخزني'?btn('mvitm',i.id,'نقل الحركات','o'):'')+btn('ditm',i.id,'حذف','r'):''));return row}))}</div>`};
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
