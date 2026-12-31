/* =====================================================================
   mod-custody.js — العهد النقدية (مجموعة داخل الحسابات): طلب صرف عهدة، طلب استعاضة، طلب تسوية، سجل العهد
   • مقدّم الطلب يكتب البنود حرة، والمالية أو مدير النظام يوجّهها إلى المكوَّد عند التسوية.
   • المتبقي من العهدة أو المستحق للموظف يُحسب ويظهر أثناء الكتابة وفي الطباعة وفي السجل.
   المحرك والتحقق في الخادم: Custody.gs
   ===================================================================== */
(()=>{
'use strict';
const C=()=>D.cus||{fin:false,lv:'none',me:null,types:[],open:[],req:{list:[]},emps:[],whs:[]};
const K={CUR:{t:'c_cr',l:'طلب صرف عهدة',ls:'طلبات صرف العهد',nw:'+ طلب صرف عهدة'},CUT:{t:'c_ct',l:'طلب استعاضة عهدة',ls:'طلبات استعاضة العهد',nw:'+ طلب استعاضة'},CUS:{t:'c_cs',l:'طلب تسوية عهدة',ls:'طلبات تسوية العهد',nw:'+ طلب تسوية'}};
[['c_cr','طلب صرف عهدة'],['c_ct','طلب استعاضة عهدة'],['c_cs','طلب تسوية عهدة'],['c_cl','سجل العهد']].forEach(x=>NAVX.acc.push(x));
/* «مقدّم طلبات عهد»: لا يرى من الحسابات إلا هذه المجموعة */
{const o=MODS.acc.nav,own=['c_cr','c_ct','c_cs','c_cl'];MODS.acc.nav=()=>{const n=o();return D.user&&D.user.role!=='admin'&&D.user.acc==='requester'?((D.acc||{}).linked?n.filter(x=>own.includes(x[0])):[]):n}}
const RX={},R=i=>((C().req||{}).list||[]).find(x=>x.id==i)||RX[i],L=x=>r2((+x.q||0)*(+x.p||0)),sm=a=>r2((a||[]).reduce((s,x)=>s+L(x),0));
const mine=x=>x.by===D.user.username,adm=()=>D.user.role==='admin',can=(x,a)=>canA(K[x.kind].t,a),unR=x=>(x.items||[]).filter(z=>!(z.it||z.acc)).length;
const opn=i=>C().open.find(a=>a.id==i);
const ST={f:{},T:null,ld:0,err:'',lf:'open'};
const FLT=[['','الكل',()=>true],['wait','بانتظار الاعتماد',x=>x.st==='جديد'],['go','بانتظار التنفيذ',x=>x.st==='معتمد'],['done','منفّذة',x=>['منصرف','مسوّى'].includes(x.st)],['no','مرفوضة وملغاة',x=>['مرفوض','ملغي'].includes(x.st)]];
const stN=x=>x.st==='معتمد'?(x.kind==='CUS'?'معتمد، بانتظار الترحيل':'معتمد، بانتظار الصرف'):x.st;
const resT=x=>{const z=x.res||{};if(x.kind!=='CUS'||x.st!=='مسوّى')return'';return {keep:'متبقٍ مع الموظف '+f(z.x),return:'رُد المتبقي '+f(z.x),pay:'صُرفت زيادة '+f(z.x),due:z.due>0?'مستحق للموظف '+f(z.due):'صُرف المستحق '+f(z.paid||z.x),even:'مطابقة'}[z.mode]||''};

/* ---------- شاشات الطلبات ---------- */
const canNew=k=>canA(K[k].t,'saveCus')&&['admin','manager','accountant','requester'].includes(C().lv);
const acts=x=>{const my=apMine(x.kind,x.id);let b=btn('cuv',x.id,'عرض','o')+btn('cup',x.id,'طباعة','g')+btn('cupx',x.id,'Excel','g');
  if(x.st==='جديد'&&(adm()||(my&&C().lv==='manager'))&&can(x,'decideCus'))b+=btn('cuok',x.id,'اعتماد')+btn('curj',x.id,'رفض','r');
  if(can(x,'saveCus')&&((mine(x)||adm())&&['جديد','مرفوض'].includes(x.st)||(my&&!mine(x))))b+=btn('cue',x.id,x.st==='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o');
  if(C().fin){
    if(x.kind==='CUS'&&['جديد','معتمد'].includes(x.st)&&can(x,'routeCus'))b+=btn('curt',x.id,unR(x)?'توجيه البنود':'تعديل التوجيه','o');
    if(x.st==='معتمد'&&x.kind!=='CUS'&&can(x,'payCus'))b+=btn('cupay',x.id,'صرف','g');
    if(x.st==='معتمد'&&x.kind==='CUS'&&can(x,'postCus'))b+=btn('cups',x.id,'ترحيل التسوية','g');
    if(x.st==='مسوّى'&&(x.res||{}).due>0&&can(x,'dueCus'))b+=btn('cudu',x.id,'صرف المستحق','g');
    if(['منصرف','مسوّى'].includes(x.st)&&can(x,'undoCus'))b+=btn('cuun',x.id,'عكس','o')}
  if(can(x,'delCus')&&(((mine(x)||adm())&&['جديد','مرفوض','معتمد'].includes(x.st))||(C().fin&&x.st==='معتمد')))b+=btn('cudl',x.id,x.st==='جديد'?'سحب الطلب':'إلغاء','r');
  return b};
const screen=k=>{const A0=C().req.list.filter(x=>x.kind===k),cur=ST.f[k]||'',F=FLT.find(z=>z[0]===cur)||FLT[0],me=C().me;
  const h=['الرقم','التاريخ','الموظف المسؤول','الإدارة'].concat(k==='CUR'?['النوع']:['العهدة'],['الغرض','القيمة (ج.م)'],k==='CUR'?['التسوية المتوقعة']:[],['الحالة','إجراءات']);
  return head(K[k].ls,canNew(k)?'cunw':'',K[k].nw).replace('data-a="cunw" data-i=""',`data-a="cunw" data-i="${k}"`)
  +(!C().fin&&C().lv==='requester'&&!me?'<div class="box cu-w"><b>حسابك غير مرتبط ببطاقة موظف.</b> اطلب من مدير النظام ربطه من شاشة المستخدمين حتى تستطيع تقديم طلبات العهد.</div>':'')
  +`<div class="fchips">${FLT.map(([v,t,fn])=>`<button type="button" data-a="cuf" data-i="${k}|${v}" class="${v===cur?'on':''}" aria-pressed="${v===cur}">${t} (${A0.filter(fn).length})</button>`).join('')}</div>`
  +`<div class="box">${tbl(h,A0.filter(F[2]).map(x=>[esc(x.no),esc(x.date),esc((x.empCode?x.empCode+' · ':'')+x.empName),esc(dpl(x.dept)),esc(k==='CUR'?x.ctype:x.advNo),esc(x.purpose)].concat([f(x.amount)],k==='CUR'?[esc(x.due)]:[],[st(stN(x))+(x.reason&&['مرفوض','ملغي'].includes(x.st)?`<br><small class="mu">${esc(x.reason)}</small>`:'')+(resT(x)?`<br><small class="mu">${esc(resT(x))}</small>`:'')+(k==='CUS'&&C().fin&&['جديد','معتمد'].includes(x.st)&&unR(x)?`<br><small class="rtw">${unR(x)} بند بلا توجيه</small>`:''),acts(x)])))}</div>`};
V.c_cr=()=>screen('CUR');V.c_ct=()=>screen('CUT');V.c_cs=()=>screen('CUS');
A.cuf=i=>{const [k,v]=i.split('|');ST.f[k]=v;render()};

/* ---------- النموذج ---------- */
const box=(l,v,c='')=>`<div class="cu-b ${c}"><small>${l}</small><b>${v}</b></div>`;
const advInfo=a=>a?`<div class="cu-g">${box('قيمة العهدة',f(a.amount))+box('سُوّي منها',f(r2(a.settled+a.returned)))+box('المتبقي الآن',f(a.left),'hi')+box('تاريخ الصرف',esc(a.date))}</div>${a.purpose?`<p class="mu">${esc(a.purpose)}</p>`:''}`:'<p class="mu">اختر العهدة لعرض رصيدها.</p>';
const diffH=(a,t)=>{if(!a)return'';const d=r2(a.left-t);return `<div class="cu-g">${box('المتبقي قبل التسوية',f(a.left))+box('إجمالي المصروفات',f(t))+(d>=0?box('المتبقي من العهدة',f(d),'ok'):box('المستحق للموظف',f(-d),'due'))}</div>`};
/* أول تسوية: بنود طلب الصرف كنقطة بداية */
const srcItems=a=>{const s=a&&C().req.list.find(x=>x.kind==='CUR'&&x.adv===a.id);return s?s.items:null};
const form=(k,x,ap,then)=>{
  const c=C(),nw=!x.id,emps=c.emps,em=nw?(c.me||null):{id:x.emp,code:x.empCode,name:x.empName,dept:x.dept},E=i=>emps.find(e=>e.id===i)||(em&&em.id===i?em:null);
  const advs=c.open.filter(a=>nw||a.id===x.adv||c.fin||mine(x)),aOpt=[['','— اختر العهدة —']].concat(advs.map(a=>[a.id,a.no+' · '+(c.fin?a.empName+' · ':'')+'المتبقي '+f(a.left)]));
  if(k!=='CUR'&&nw&&!advs.length){toast('لا توجد عهدة مصروفة ومفتوحة'+(c.fin?'':' باسمك'),1);return}
  const free=x.id&&x.adv&&!advs.some(a=>a.id===x.adv)?{id:x.adv,no:x.advNo,amount:x.advAmt||0,left:x.left||0,settled:0,returned:0,date:'',empName:x.empName}:null,AD=i=>advs.find(a=>a.id===i)||(free&&free.id===i?free:null);
  const hd=ap?kv('الموظف المسؤول',(x.empCode?x.empCode+' · ':'')+x.empName)+kv('الإدارة',dpl(x.dept))+(k==='CUR'?kv('النوع',x.ctype):kv('العهدة',x.advNo))+kv('التاريخ',x.date)+'<p class="full mu">تعديلك أثناء الاعتماد يُسجَّل في الطلب ويُبلَّغ به مقدّمه، وتبقى مراحل الاعتماد السابقة كما هي.</p>'
   :fld('التاريخ','date',x.date||today(),'date')
   +(k==='CUR'?(c.fin?sel('الموظف المسؤول','emp',[['','— اختر الموظف —']].concat(emps.map(e=>[e.id,e.code+' · '+e.name]),!nw&&!emps.some(e=>e.id===x.emp)?[[x.emp,x.empName]]:[]),nw?(em?em.id:''):x.emp):`<div><label>الموظف المسؤول</label><input value="${esc(em?em.name:'')}" readonly></div>`)
     +`<div><label>الرقم الوظيفي</label><input id="cuC" value="${esc(em?em.code:'')}" readonly></div>`
     +dsl('الإدارة',(nw?(em&&em.dept):x.dept)||(D.user.dept||''))
     +`<div><label>قيمة العهدة (إجمالي المطلوب)</label><input id="cuV" value="${f(x.amount||0)}" readonly></div>`
     +sel('نوع العهدة','ctype',[['','— اختر —']].concat(c.types.map(t=>[t,t])),x.ctype||'')
     +fld('تاريخ التسوية المتوقع','due',x.due||'','date')
     +psl('الفرع *',x.proj,'','— اختر الفرع —')
    :sel('العهدة','adv',aOpt.concat(free?[[free.id,free.no]]:[]),x.adv||(advs.length===1?advs[0].id:''),''));
  const body=hd+(k!=='CUR'?`<div class="full" id="cuI"></div>`:'')
   +fld(k==='CUR'?'الغرض العام من العهدة':k==='CUT'?'الغرض من الاستعاضة':'بيان التسوية','purpose',x.purpose||'','text','full')
   +(k==='CUT'?fld('مبلغ الاستعاضة','amount',x.amount||'','number'):(k==='CUS'&&!ap?'<div class="full" id="cuS"></div>':'')+FL.html(x.items||[],{unit:false,price:'القيمة',tot:k==='CUR'?'إجمالي المطلوب':'إجمالي المصروفات'})+(k==='CUS'?'<div class="full" id="cuD"></div>':''))
   +fld('ملاحظات','note',x.note||'','ta','full');
  const advId=()=>{const e=$('#m [name=adv]');return e?e.value:x.adv||''};
  FL.on=t=>{const v=$('#cuV');if(v)v.value=f(t);const d=$('#cuD');if(d)d.innerHTML=diffH(AD(advId()),t)};
  mdl((nw?'':'تعديل ')+K[k].l+(x.no?' '+x.no:''),body,async()=>{const o=rd(),it=k==='CUT'?null:FL.get(),e=it?FL.bad(it):'';
    if(k==='CUR'&&!ap){if(c.fin&&!o.emp){toast('اختر الموظف المسؤول',1);return false}if(!o.ctype){toast('اختر نوع العهدة',1);return false}if(!o.due){toast('حدّد تاريخ التسوية المتوقع',1);return false}if(o.due<o.date){toast('تاريخ التسوية المتوقع قبل تاريخ الطلب',1);return false}if(PJ().length&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}}
    if(k!=='CUR'&&!ap&&!o.adv){toast('اختر العهدة',1);return false}if(!(o.purpose||'').trim()){toast('اكتب الغرض',1);return false}if(e){toast(e,1);return false}
    if(k==='CUT'&&!(+o.amount>0)){toast('أدخل مبلغ الاستعاضة',1);return false}if(it&&!(FL.total()>0)){toast('أدخل قيمة البنود',1);return false}
    const j=await run('saveCus',{kind:k,id:x.id||undefined,ver:x.ver,...o,items:it||undefined},'حُفظ الطلب وأُرسل للاعتماد');
    if(j&&typeof then==='function')setTimeout(()=>then(j),250);else if(j&&nw&&k==='CUS')setTimeout(()=>{if(R(j.id)){A.cuv(j.id);toast('أرفق صور الفواتير من خانة المرفقات')}},500);return j},'حفظ وإرسال');
  const sy=()=>{const a=AD(advId()),i=$('#cuI'),s=$('#cuS'),src=k==='CUS'&&nw?srcItems(a):null;if(i)i.innerHTML=advInfo(a);if(s)s.innerHTML=src&&src.length?`<button type="button" class="b o s" id="cuCp">نسخ بنود طلب الصرف (${src.length})</button> <small class="mu">ثم عدّلها بما صُرف فعلًا</small>`:'';FL.calc();
    const b=$('#cuCp');if(b)b.onclick=()=>{if(FL.get().length&&!confirm('استبدال البنود المكتوبة ببنود طلب الصرف؟'))return;$('#fl tbody').innerHTML=src.map(z=>FL.row({d:z.d,q:z.q,p:z.p},{unit:false})).join('');FL.calc()}};
  const ae=$('#m [name=adv]'),ee=$('#m [name=emp]');if(ae)ae.addEventListener('change',sy);
  if(ee)ee.addEventListener('change',()=>{const e=E(ee.value);$('#cuC').value=e?e.code:'';const de=$('#m [name=dept]');if(de&&e&&e.dept){const p=dpf(e.dept);de.value=p?p.code:e.dept}});
  sy()};
A.cunw=k=>{const c=C();if(!c.fin&&!c.me){toast('حسابك غير مرتبط ببطاقة موظف؛ اطلب من مدير النظام ربطه',1);return}form(k,{})};
A.cue=(i,then)=>{const x=R(i);if(x)form(x.kind,x,!mine(x)&&x.st==='جديد',then)};
A.cun=i=>{const [k,a]=i.split('|');if(dlg.open)dlg.close();setTimeout(()=>form(k,{adv:a}),60)};

/* ---------- القرار والتنفيذ ---------- */
A.cuok=i=>{const x=R(i),oth=((D.ap||{}).chain||[]).includes(x.kind+'|'+i)&&!apMine(x.kind,i);if(confirm(oth?'هذا الطلب في مرحلة معتمد آخر. اعتمادك هنا يُسجَّل نيابةً عنه ويكمل المرحلة. متابعة؟':'اعتماد '+K[x.kind].l+' '+x.no+' بقيمة '+f(x.amount)+'؟'))run('decideCus',{id:i,ver:x.ver,decision:'معتمد'},'تم اعتماد الطلب')};
const why=(t,l,ok,fn)=>mdl(t,fld(l,'reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return fn(r)},ok);
A.curj=i=>{const x=R(i);why('رفض '+K[x.kind].l+' '+x.no,'سبب الرفض (إلزامي)','تأكيد الرفض',r=>run('decideCus',{id:i,ver:x.ver,decision:'مرفوض',reason:r},'تم رفض الطلب'))};
A.cudl=i=>{const x=R(i);if(x.st==='جديد'&&mine(x)){if(confirm('سحب الطلب '+x.no+'؟'))run('delCus',{id:i,ver:x.ver},'سُحب الطلب');return}why('إلغاء '+K[x.kind].l+' '+x.no,'سبب الإلغاء','تأكيد الإلغاء',r=>run('delCus',{id:i,ver:x.ver,reason:r},'أُلغي الطلب'))};
const cashS=(l,n='cash')=>sel(l,n,[['','— اختر —']].concat(((D.acc||{}).payAccts||[]).map(a=>[a.id,a.code+' · '+a.name+balT(a.bal)])),'','full');
A.cupay=i=>{const x=R(i),a=x.kind==='CUT'?opn(x.adv):null;mdl((x.kind==='CUR'?'صرف العهدة — ':'صرف الاستعاضة — ')+x.no,`<div class="full cu-g">${box('الموظف',esc(x.empName))+box('المبلغ',f(x.amount),'hi')+(a?box('المتبقي قبلها',f(a.left))+box('بعدها',f(r2(a.left+x.amount))):box('التسوية المتوقعة',esc(x.due)))}</div>`+cashS('يُصرف من')+fld('تاريخ الصرف','date',today(),'date'),()=>{const o=rd();if(!o.cash){toast('اختر الخزينة أو البنك',1);return false}return run('payCus',{id:i,ver:x.ver,cash:o.cash,date:o.date},x.kind==='CUR'?'صُرفت العهدة ورُحّل القيد':'زُوّدت العهدة ورُحّل القيد')},'صرف وترحيل')};
A.curt=(i,then)=>{const x=R(i);if(!x)return;routeDlg({t:'توجيه بنود التسوية '+x.no,lines:x.items,cf:1,note:'العهدة '+x.advNo+'، '+x.empName+'.',act:async Ls=>{if(!Ls.length){if(typeof then==='function'&&!unR(x))setTimeout(()=>then(x),50);return true}const j=await run('routeCus',{id:i,ver:x.ver,lines:Ls},'حُفظ توجيه البنود');if(j&&typeof then==='function')setTimeout(()=>then(j),250);return j}})};
A.cups=async i=>{const x=R(i);if(!x)return;if(unR(x)){toast('وجّه البنود أولًا ثم رحّل التسوية');A.curt(i,()=>{const y=R(i);if(y&&!unR(y))A.cups(i);else toast('بقيت بنود بلا توجيه',1)});return}
  let M;try{M=await api('routeMeta')}catch(e){toast(e.message,1);return}
  const a=opn(x.adv)||{left:0,amount:0},t=sm(x.items),d=r2(a.left-t),it=z=>M.items.find(q=>q.id===z.it),stk=x.items.some(z=>(it(z)||{}).type==='مخزني'),W=C().whs||[];
  const lb=z=>{if(z.acc)return'مصروف: '+(z.an||'');const q=it(z);return q?q.type+': '+q.code+' · '+q.name+(q.type==='مخزني'?' ('+q3(r2(z.q*(z.cf||1)))+' '+q.unit+')':''):'—'};
  mdl('ترحيل تسوية '+x.no,`<div class="full cu-g">${box('الموظف',esc(x.empName))+box('المتبقي قبل التسوية',f(a.left))+box('إجمالي المصروفات',f(t))+(d>=0?box('المتبقي من العهدة',f(d),'ok'):box('المستحق للموظف',f(-d),'due'))}</div><div class="full" style="overflow-x:auto">${tbl(['م','البيان','الإجمالي','التوجيه'],x.items.map((z,n)=>[n+1,esc(z.d),f(L(z)),esc(lb(z))]))}</div>`
   +fld('تاريخ التسوية','date',today(),'date')+(stk?sel('المخزن المستلم للأصناف المخزنية','wh',[['','— اختر المخزن —']].concat(W.map(w=>[w.id,w.name])),W.length===1?W[0].id:mainWhId(W)):'')
   +(Math.abs(d)>0.004?`<div class="full"><label>${d>0?'المتبقي '+f(d):'المستحق للموظف '+f(-d)}</label><div class="sgm" id="cuM">${(d>0?[['keep','يبقى مع الموظف والعهدة مفتوحة'],['return','رُدّ نقدًا وتُقفل العهدة']]:[['pay','يُصرف له الآن'],['due','يُسجَّل مستحقًا له']]).map(([v,l],n)=>`<label><input type="radio" name="cuMd" value="${v}"${(d>0&&/مستديمة/.test(x.ctype)?n===0:d>0?n===1:n===0)?' checked':''}><span>${l}</span></label>`).join('')}</div></div><div class="full" id="cuCs">${cashS(d>0?'يُودَع في':'يُصرف من')}</div>`:''),
   ()=>{const o=rd(),m=($('#cuM input:checked')||{}).value||'',c=m==='return'||m==='pay';if(stk&&!o.wh){toast('اختر المخزن',1);return false}if(c&&!o.cash){toast('اختر الخزينة أو البنك',1);return false}
    return run('postCus',{id:i,ver:x.ver,date:o.date,wh:o.wh||undefined,rem:d>0?m:undefined,over:d<0?m:undefined,cash:c?o.cash:undefined},'رُحّلت التسوية')},'ترحيل');
  const g=$('#cuM');if(g){const s=()=>{$('#cuCs').hidden=!['return','pay'].includes(($('#cuM input:checked')||{}).value)};g.addEventListener('change',s);s()}};
A.cudu=i=>{const x=R(i);mdl('صرف المستحق للموظف — '+x.no,`<div class="full cu-g">${box('الموظف',esc(x.empName))+box('المستحق له',f(x.res.due),'due')}</div>`+cashS('يُصرف من')+fld('التاريخ','date',today(),'date'),()=>{const o=rd();if(!o.cash){toast('اختر الخزينة أو البنك',1);return false}return run('dueCus',{id:i,ver:x.ver,cash:o.cash,date:o.date},'صُرف المستحق ورُحّل القيد')},'صرف وترحيل')};
A.cuun=i=>{const x=R(i),pd=x.kind==='CUS'&&(x.res||{}).paid>0;why(pd?'عكس صرف المستحق — '+x.no:'عكس '+({CUR:'صرف العهدة ',CUT:'صرف الاستعاضة ',CUS:'ترحيل التسوية '}[x.kind])+x.no,'سبب العكس (إلزامي)','عكس',r=>run('undoCus',{id:i,ver:x.ver,reason:r},'تم العكس بقيد عكسي'))};

/* ---------- العرض والطباعة ---------- */
const rtT=z=>z.acc?'مصروف: '+(z.an||''):z.it?((D.catalog||[]).find(c=>c.id===z.it)||{}).name||'موجَّه إلى المكوَّد':'';
A.cuv=i=>{const x=R(i);if(!x)return;const z=x.res||{},a=opn(x.adv);
  mdl(K[x.kind].l+' '+x.no,kv('الحالة',stN(x))+kv('التاريخ',x.date)+kv('الموظف المسؤول',x.empName)+kv('الرقم الوظيفي',x.empCode)+kv('الإدارة',dpl(x.dept))+kv('الفرع',pjl(x.proj))+(x.kind==='CUR'?kv('نوع العهدة',x.ctype)+kv('قيمة العهدة',f(x.amount))+kv('التسوية المتوقعة',x.due):kv('مبلغ الطلب',f(x.amount)))+(x.advNo?kv('رقم العهدة',x.advNo):'')+kv('مقدّم الطلب',x.byName)+(x.actBy?kv('آخر إجراء بواسطة',x.actBy):'')+(x.jeNo?kv('القيد',x.jeNo):'')+(z.cash?kv('الخزينة',z.cash):'')+(z.grnNo?kv('إذن الاستلام',z.grnNo+' — '+z.wh):'')
   +`<div class="full"><label>الغرض</label>${esc(x.purpose)}</div>`+(x.reason?`<div class="full"><label>السبب</label>${esc(x.reason)}</div>`:'')
   +(x.kind==='CUT'?'':`<div class="full" style="overflow-x:auto">${tbl(['م','البيان','الكمية','القيمة','الإجمالي'],x.items.map((q,n)=>[n+1,esc(q.d)+(rtT(q)?`<br><small class="mu">${esc(rtT(q))}</small>`:''),q3(q.q),f(q.p),f(L(q))]))}<p class="cu-t"><b>${x.kind==='CUR'?'إجمالي المطلوب':'إجمالي المصروفات'}: ${f(x.amount)}</b></p></div>`)
   +(x.kind==='CUS'?(x.st==='مسوّى'?`<div class="full cu-g">${box('المتبقي قبل التسوية',f(z.had))+box('المصروف',f(z.spent))+(z.mode==='pay'||z.mode==='due'?box(z.due>0?'المستحق للموظف':'صُرف للموظف',f(z.x),'due'):box(z.mode==='return'?'رُد نقدًا':'المتبقي مع الموظف',f(z.x||0),'ok'))}</div>`:a?`<div class="full">${diffH(a,x.amount)}</div>`:''):'')
   +editsH(x.edits)+attBox('CUSR',x.id)+(x.note?`<div class="full"><label>ملاحظات</label>${esc(x.note)}</div>`:'')+`<div class="full" id="cuFl"></div><div class="full">${btn('cup',x.id,'طباعة','g')} ${btn('cupx',x.id,'Excel','g')}</div>`,null);
  if(x.st==='جديد')api('wfDoc',{kind:x.kind,id:x.id}).then(j=>{const e=$('#cuFl');if(e&&j.flow.length)e.innerHTML='<label>مراحل الاعتماد</label>'+apFlow(j.flow,j.level)}).catch(()=>{})};
A.cup=(i,xl)=>{const x=R(i);if(!x)return;const z=x.res||{},a=opn(x.adv),P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'',had=x.st==='مسوّى'?z.had:a?a.left:null,d=had==null?null:r2(had-x.amount);
  docOut(printHead(K[x.kind].l)+`<div class="g"><div><h4>بيانات الطلب</h4>${P('رقم الطلب',x.no)+P('التاريخ',x.date)+P('الحالة',x.st)+P('رقم العهدة',x.advNo)+(x.kind==='CUR'?P('نوع العهدة',x.ctype)+P('التسوية المتوقعة',x.due):'')}</div><div><h4>الموظف المسؤول</h4>${P('الاسم',x.empName)+P('الرقم الوظيفي',x.empCode)+P('الإدارة',dpl(x.dept))+P('الفرع',pjl(x.proj))}</div></div>${P('الغرض',x.purpose)}
  ${x.kind==='CUT'?'':`<table><thead><tr><th>م</th><th>البيان</th><th>الكمية</th><th>القيمة</th><th>الإجمالي</th></tr></thead><tbody>${x.items.map((q,n)=>`<tr><td>${n+1}</td><td>${esc(q.d)}</td><td>${q.q}</td><td>${f(q.p)}</td><td>${f(L(q))}</td></tr>`).join('')}</tbody></table>`}
  <div class="tt"><p><span>${{CUR:'إجمالي المطلوب (ج.م)',CUT:'مبلغ الاستعاضة (ج.م)',CUS:'إجمالي المصروفات (ج.م)'}[x.kind]}</span><span>${f(x.amount)}</span></p>${x.kind==='CUS'&&d!=null?`<p><span>المتبقي قبل التسوية</span><span>${f(had)}</span></p><p><span>${d>=0?'المتبقي من العهدة':'المستحق للموظف'}</span><span>${f(Math.abs(d))}</span></p>`:''}</div>
  ${x.note?`<p><b>ملاحظات:</b> ${esc(x.note)}</p>`:''}<div class="sg"><div>الموظف المسؤول<br>${esc(x.empName)}</div><div>${['معتمد','منصرف','مسوّى'].includes(x.st)?'المعتمد':'مدير الإدارة / المعتمد'}</div><div>الإدارة المالية${x.jeNo?'<br>قيد '+esc(x.jeNo):''}</div></div>`+printFoot(),K[x.kind].l+' '+x.no,xl)};
A.cupx=i=>A.cup(i,1);

/* ---------- سجل العهد ---------- */
const rr=()=>{if(view==='c_cl'&&!(window.UX&&UX.home))render()};
(window.GHB=window.GHB||[]).push({on:()=>view==='c_cl',get:()=>ST.T,fetch:()=>api('cusList'),set:j=>{ST.T=j;rr()},clear:()=>{ST.T=null}});
const LF=[['open','مفتوحة',a=>a.st==='مصروفة'],['late','تجاوزت تاريخ التسوية',a=>a.late>0],['owe','مستحق للموظف',a=>a.owe>0],['done','مسوّاة',a=>a.st==='مسوّاة'],['all','الكل',()=>true]];
const aSt=a=>a.st==='مصروفة'?(a.late>0?'متأخرة '+a.late+' يومًا':a.settled>0?'مسوّاة جزئيًا':'مفتوحة'):a.owe>0?'مستحق للموظف':a.st==='مسوّاة'?'مسوّاة':a.st;
V.c_cl=()=>{if(!ST.T&&!ST.ld&&!ST.err){ST.ld=1;api('cusList').then(j=>{ST.T=j;ST.ld=0;rr()}).catch(e=>{ST.ld=0;ST.err=e.message;rr()})}
  if(ST.err)return head('سجل العهد')+`<div class="box">${esc(ST.err)} <button class="b s o" data-a="cul">إعادة المحاولة</button></div>`;if(!ST.T)return head('سجل العهد')+'<div class="box ldbx"><span>جارٍ التحميل…</span></div>';
  const T=ST.T,O=T.list.filter(LF[0][2]),F=LF.find(z=>z[0]===ST.lf)||LF[0],s=(a,k)=>r2(a.reduce((x,z)=>x+(+z[k]||0),0)),fin=C().fin;
  return head('سجل العهد','','',`<button class="b o" data-a="culp">طباعة السجل</button>`)
  +`<div class="cards">${[['عهد مفتوحة',O.length],['المتبقي مع الموظفين',f(s(O,'left'))],['تجاوزت تاريخ التسوية',T.list.filter(LF[1][2]).length],['مستحق للموظفين',f(s(T.list,'owe'))]].map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`
  +`<div class="fchips">${LF.map(([v,t,fn])=>`<button type="button" data-a="culf" data-i="${v}" class="${v===F[0]?'on':''}" aria-pressed="${v===F[0]}">${t} (${T.list.filter(fn).length})</button>`).join('')}</div>`
  +`<div class="box">${tbl(['رقم العهدة','الموظف','الإدارة','النوع','الغرض','تاريخ الصرف','التسوية المتوقعة','القيمة','المسوّى','المردود','المتبقي','الحالة','إجراءات'],T.list.filter(F[2]).map(a=>[`<span style="white-space:nowrap">${esc(a.no)}</span>`,esc((a.empCode?a.empCode+' · ':'')+a.empName),esc(dpl(a.dept)),esc(a.ctype),esc(a.purpose),esc(a.date),esc(a.due||'—'),...(w=>[w(f(a.amount)),w(f(a.settled)),w(f(a.returned)),a.owe>0?w(`<span class="rtw">له ${f(a.owe)}</span>`):w(f(a.left))])(x=>ddl('culv',a.id,x,'ما تم على العهدة')),st(aSt(a)),
    btn('culv',a.id,'ما تم عليها','o')+btn('culs',a.id,'طباعة','g')+(a.st==='مصروفة'&&opn(a.id)?(canNew('CUT')&&tabOn('c_ct')?btn('cun','CUT|'+a.id,'استعاضة','o'):'')+(canNew('CUS')&&tabOn('c_cs')?btn('cun','CUS|'+a.id,'تسوية','o'):''):'')
    +(fin&&a.legacy&&canA('c_adv','saveAdv')?(a.st==='مسودة'?btn('culi',a.id,'صرف','g')+btn('culc',a.id,'حذف','r'):a.st==='مصروفة'&&!a.hn?btn('culc',a.id,'إلغاء','r'):a.hn&&!a.lastReq?btn('culu',a.id,'عكس آخر حركة','o'):''):'')]))}</div>`
  +((T.led||[]).length?`<div class="box"><h3>أرصدة على حساب «عهد العاملين» خارج السجل</h3><p class="mu">حركات قُيّدت بقيود يومية أو سندات. سجّلها هنا لتُسوّى من نفس الدورة، دون إنشاء قيد جديد.</p>${tbl(['الموظف','رصيد الدفتر','المسجّل','الفرق',''],T.led.map(r=>[esc(r.code+' · '+r.name),ddl('why',WHY('e',r.emp,{a:'ADV'}),f(r.bal),'الحركات المكوِّنة للرقم'),f(r.reg),`<b>${f(r.diff)}</b>`,r.diff>0.004&&fin&&canA('c_cl','adoptAdv')?btn('culad',r.emp,'تسجيل في سجل العهد','g'):'']))}</div>`:'')
  +(Math.abs(T.none||0)>0.004?`<p class="mu">يوجد ${f(T.none)} على حساب «عهد العاملين» بلا تحديد موظف (حركات تاريخية).</p>`:'')};
A.cul=()=>{ST.T=null;ST.err='';render()};A.culf=v=>{ST.lf=v;render()};
const La=i=>((ST.T||{}).list||[]).find(a=>a.id==i),mut=async(a,d,m)=>{ST.T=null;const j=await run(a,d,m);rr();return j};
/* الرصيد بعد كل حركة: المنصرف للموظف ناقص مصروفاته وما ردّه */
const evB=a=>{let b=0;return a.ev.map(e=>{const mv=e.o||e.s||e.r;if(e.k==='off')b=0;else b=r2(b+(e.o||0)-(e.s||0)-(e.r||0));return[e.o?f(e.o):'',e.s?f(e.s):'',e.r?f(e.r):'',mv||e.k==='off'?(b<-0.004?'له '+f(-b):f(b)):'']})},EVH=['التاريخ','الحركة','بواسطة','المنصرف للموظف','المصروفات','المردود','الرصيد','القيد','ملاحظة'];
const evT=a=>{const B=evB(a);return tbl(EVH,a.ev.map((e,i)=>[esc(e.d),esc(e.t),esc(e.by||'—'),...B[i],e.je?(e.jeId&&typeof A.vje2==='function'&&tabOn('c_je')?ddl('ref',e.je,esc(e.je),'فتح المستند'):esc(e.je)):'—',esc(e.m||'')]))};
const sumG=a=>`<div class="full cu-g">${box('القيمة',f(a.amount))+box('المسوّى',f(a.settled))+box('المردود',f(a.returned))+(a.owe>0?box('المستحق للموظف',f(a.owe),'due'):box('المتبقي',f(a.left),a.left>0.004?'hi':'ok'))}</div>`;
A.culv=i=>{const a=La(i);if(a)mdl('العهدة '+a.no,kv('الموظف المسؤول',a.empName)+kv('الرقم الوظيفي',a.empCode)+kv('الإدارة',dpl(a.dept))+kv('النوع',a.ctype)+kv('التسوية المتوقعة',a.due)+kv('الحالة',aSt(a))+`<div class="full"><label>الغرض</label>${esc(a.purpose||'—')}</div>`+sumG(a)+`<div class="full"><label>ما تم على العهدة</label><div style="overflow-x:auto" data-notf>${evT(a)}</div></div><div class="full">${btn('culs',a.id,'طباعة','g')}</div>`,null)};
A.culs=i=>{const a=La(i);if(!a)return;const P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'';docOut(printHead('كشف عهدة')+`<div class="g"><div><h4>العهدة</h4>${P('الرقم',a.no)+P('النوع',a.ctype)+P('تاريخ الصرف',a.date)+P('التسوية المتوقعة',a.due)+P('الحالة',aSt(a))}</div><div><h4>الموظف المسؤول</h4>${P('الاسم',a.empName)+P('الرقم الوظيفي',a.empCode)+P('الإدارة',dpl(a.dept))}</div></div>${P('الغرض',a.purpose)}${(B=>tbl(EVH,a.ev.map((e,i)=>[esc(e.d),esc(e.t),esc(e.by||''),...B[i],esc(e.je||''),esc(e.m||'')])))(evB(a))}<div class="tt"><p><span>القيمة</span><span>${f(a.amount)}</span></p><p><span>المسوّى والمردود</span><span>${f(r2(a.settled+a.returned))}</span></p><p><span>${a.owe>0?'المستحق للموظف':'المتبقي'}</span><span>${f(a.owe>0?a.owe:a.left)}</span></p></div>`+printFoot(),'كشف عهدة '+a.no)};
A.culp=()=>{const F=LF.find(z=>z[0]===ST.lf)||LF[0],X=((ST.T||{}).list||[]).filter(F[2]);docOut(printHead('سجل العهد — '+F[1])+tbl(['رقم العهدة','الموظف','الإدارة','النوع','الغرض','تاريخ الصرف','التسوية المتوقعة','القيمة','المسوّى','المردود','المتبقي','الحالة'],X.map(a=>[esc(a.no),esc(a.empName),esc(dpl(a.dept)),esc(a.ctype),esc(a.purpose),esc(a.date),esc(a.due||''),f(a.amount),f(a.settled),f(a.returned),f(a.owe>0?-a.owe:a.left),esc(aSt(a))]))+printFoot(),'سجل العهد')};
/* عهد أُنشئت قبل الطلبات */
A.culi=i=>{const a=La(i);if(confirm('صرف العهدة '+a.no+' بقيمة '+f(a.amount)+'؟'))mut('issueAdv',{id:i,ver:a.ver},'تم الصرف وترحيل القيد')};
A.culc=i=>{const a=La(i);if(a.st==='مسودة'){if(confirm('حذف المسودة '+a.no+'؟'))mut('cancelAdv',{id:i,ver:a.ver},'تم الحذف');return}why('إلغاء العهدة '+a.no,'السبب','تأكيد',r=>mut('cancelAdv',{id:i,ver:a.ver,reason:r},'أُلغيت العهدة'))};
A.culu=i=>{const a=La(i);why('عكس آخر حركة على العهدة '+a.no,'السبب','عكس',r=>mut('undoAdvSettle',{id:i,ver:a.ver,reason:r},'تم العكس'))};
A.culad=e=>{const r=((ST.T||{}).led||[]).find(x=>x.emp==e);if(r)mdl('تسجيل عهدة من رصيد الدفتر — '+r.name,`<div class="full mu">سيُسجَّل الفرق <b>${f(r.diff)}</b> عهدة مفتوحة باسم الموظف، بلا قيد جديد لأن أثره المحاسبي قائم.</div>`+sel('النوع','kind',[['عهدة','عهدة مؤقتة'],['عهدة نثرية','عهدة مستديمة']],'عهدة')+fld('الغرض','purpose','','text','full'),()=>{const o=rd();return mut('adoptAdv',{emp:e,kind:o.kind,purpose:o.purpose},'سُجّلت العهدة')},'تسجيل')};
/* من صندوق الاعتمادات: المستند قد لا يكون ضمن قوائم المستخدم */
window.CUX=RX;

const css=document.createElement('style');css.id='cu-css';css.textContent=`
.cu-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.cu-b{background:var(--s);border-radius:var(--rt,12px);padding:12px 16px;min-width:0}.cu-b small{display:block;color:var(--m);font-size:12.5px}.cu-b b{font-weight:600;font-size:16px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.cu-b.hi{background:var(--a);color:var(--ak,var(--ink))}.cu-b.ok{background:var(--mint2)}.cu-b.due{background:var(--coral2);color:var(--cor-t)}.cu-b:is(.hi,.due) small{color:inherit}.cu-t{text-align:end;margin:8px 0 0}.cu-w{line-height:1.9}#cuI .mu{margin:8px 0 0}
#cuV{font-weight:700;font-variant-numeric:tabular-nums}`;document.head.appendChild(css);
})();
