/* =====================================================================
   مديول المشتريات: لوحة التحكم، طلبات الشراء، أوامر التوريد، الموردون
   يعتمد على نواة الواجهة في index.html (D, A, V, MODS, mdl, run, tbl ...)
   ===================================================================== */
(()=>{
const L=x=>r2((+x.q||0)*(+x.p||0)),sum=it=>r2(it.reduce((s,x)=>s+L(x),0)),VT=p=>r2(sum(p.items)*(+p.vat||0)/100),T=p=>r2(sum(p.items)+VT(p));
const supN=id=>(D.sup.find(s=>s.id==id)||{}).name||'—';
const ver=(k,id)=>D[k].find(x=>x.id==id);
const canAvail=()=>is('admin','approver','procurement')||(D.user.inv&&D.user.inv!=='none');
const catItem=id=>D.catalog.find(i=>i.id==id);
const apOf=id=>(D.acc.ap||[]).find(x=>x.po==id);
const canPayNow=p=>S().accLink&&(canA('p_po','payPO')||canA('c_ap','payPO'))&&D.acc.payAccts.length&&apOf(p.id)&&apOf(p.id).o>0.004;

MODS.proc={title:'المشتريات',has:()=>D.user.mods.proc,nav:()=>{
  const N=[['p_dash','لوحة التحكم'],['p_pr','طلبات الشراء']];
  if(is('admin','approver','procurement','finance'))N.push(['p_po','أوامر التوريد']);
  if(is('admin','procurement'))N.push(['p_sup','الموردون']);
  return N;
}};

/* ---------- الجدول الحر: م / البيان / الوحدة / الكمية / السعر / الإجمالي (طلب الشراء، وطلبات العهد بلا عمود الوحدة) ---------- */
const FL=window.FL={
 row:(x={},o={})=>`<tr data-o="${x.o??''}"><td class="fln"></td><td><input class="fd" value="${esc(x.d)}" placeholder="اكتب البيان" maxlength="200"></td>${o.unit===false?'':`<td><input class="fu" value="${esc(x.u)}" maxlength="30"></td>`}<td><input class="fq" type="number" min="0" step="any" value="${x.q??''}"></td><td><input class="fp" type="number" min="0" step="any" value="${x.p??''}"></td><td class="lt">${f(L(x))}</td><td><button type="button" class="b s r" data-fl="del" aria-label="حذف البند">✕</button></td></tr>`,
 html:(items,o={})=>`<div class="full" style="overflow-x:auto"><table id="fl" data-unit="${o.unit===false?0:1}" data-tot="${esc(o.tot||'الإجمالي')}"><thead><tr><th>م</th><th>البيان</th>${o.unit===false?'':'<th>الوحدة</th>'}<th>الكمية</th><th>${o.price||'السعر'}</th><th>الإجمالي</th><th></th></tr></thead><tbody>${(items&&items.length?items.map((x,i)=>({...x,o:i})):[{},{},{}]).map(x=>FL.row(x,o)).join('')}</tbody></table><div class="flf"><button type="button" class="b o s" data-fl="add">+ إضافة بند</button><b id="flt"></b></div></div>`,
 rows:()=>$$('#fl tbody tr').map(r=>{const v=c=>{const e=r.querySelector(c);return e?e.value.trim():''};return{o:r.dataset.o,d:v('.fd'),u:v('.fu'),q:+v('.fq')||0,p:+v('.fp')||0}}),
 get:()=>FL.rows().filter(x=>x.d||x.q||x.p),
 bad:it=>{if(!it.length)return'أضف بندًا واحدًا على الأقل';const n=FL.rows().filter(x=>x.d||x.q||x.p);const a=n.findIndex(x=>!x.d);if(a>=0)return'اكتب البيان للبند '+(a+1);const b=n.findIndex(x=>!(x.q>0));return b>=0?'أدخل كمية أكبر من صفر للبند '+(b+1):''},
 total:()=>r2(FL.rows().reduce((s,x)=>s+L(x),0)),
 calc:()=>{if(!$('#fl'))return;$$('#fl tbody tr').forEach((r,i)=>{r.querySelector('.fln').textContent=i+1;r.querySelector('.lt').textContent=f(L({q:r.querySelector('.fq').value,p:r.querySelector('.fp').value}))});const t=FL.total(),e=$('#flt');if(e)e.textContent=$('#fl').dataset.tot+': '+f(t);if(FL.on)FL.on(t)}
};
dlg.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#fl'))FL.calc()});
dlg.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fl]');if(!b)return;const T=$('#fl tbody');if(b.dataset.fl==='add'){T.insertAdjacentHTML('beforeend',FL.row({},{unit:$('#fl').dataset.unit!=='0'}));const n=T.lastElementChild.querySelector('.fd');if(n)n.focus()}else{b.closest('tr').remove();if(!T.children.length)T.insertAdjacentHTML('beforeend',FL.row({},{unit:$('#fl').dataset.unit!=='0'}))}FL.calc()});

/* ---------- توجيه البنود إلى المكوَّد (طلبات الشراء وتسويات العهد) ----------
   routeDlg({t: العنوان, lines, note, top: html إضافي, act(lines, extra) ← وعد, ok}) */
let RM=null,RMv='';
const nrm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim().toLowerCase();
const rMeta=async()=>{if(!RM||RMv!==D.v){RM=await api('routeMeta');RMv=D.v}return RM};
const itL=i=>`${i.code} · ${i.name} (${i.type})`;
const rVal=(k,x,M)=>k==='acc'?`<select class="ra"><option value="">— اختر حساب المصروف —</option>${M.accs.map(a=>`<option value="${esc(a.id)}"${a.id===x.acc?' selected':''}>${esc(a.code+' · '+a.name)}</option>`).join('')}</select>`
 :k==='nw'?`<div class="rtn"><select class="rt" aria-label="النوع">${M.nw.map(t=>`<option>${esc(t)}</option>`).join('')}</select><input class="rnm" value="${esc(x.d)}" placeholder="اسم الصنف أو الخدمة" maxlength="150"><input class="ru" value="${esc(x.u)}" placeholder="الوحدة" maxlength="30">${M.cats.length?`<select class="rc" aria-label="التصنيف"><option value="">بلا تصنيف</option>${M.cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select>`:''}<input class="rl" type="number" min="1" max="600" placeholder="العمر بالأشهر" hidden></div>`
 :`<select class="ri"><option value="">— اختر صنفًا أو خدمة —</option>${M.items.map(i=>`<option value="${esc(i.id)}"${i.id===x.it?' selected':''}>${esc(itL(i))}</option>`).join('')}</select>`;
window.routeDlg=async o=>{
  let M;try{M=await rMeta()}catch(e){toast(e.message,1);return}
  const LN=o.lines.map(x=>{const y={...x};if(!y.it&&!y.acc){const m=M.items.find(i=>nrm(i.name)===nrm(y.d));if(m){y.it=m.id;y.sug=1}}return y});
  const cfH=(r,x)=>{if(!o.cf)return;const s=r.querySelector('.ri'),it=s&&M.items.find(i=>i.id===s.value);let e=r.querySelector('.rcw');if(!it||it.type!=='مخزني'){if(e)e.remove();return}if(!e){e=document.createElement('label');e.className='rcw';r.querySelector('.rtv').appendChild(e)}e.innerHTML=`كل 1 من البيان = <input class="rcf" type="number" min="0" step="any" value="${it.id===x.it&&x.cf||1}"> ${esc(it.unit)}`};
  mdl(o.t,`<p class="full mu">وجّه كل بيان إلى صنف أو خدمة مكوَّدة، أو إلى حساب مصروف مباشرة${M.nw.length?'، أو كوِّده الآن':''}. نوع الصنف يحدد أثره: المخزني يدخل المخزن، والخدمة والمستهلك مصروف، والأصل يُسجَّل في الأصول الثابتة.${o.note?' '+esc(o.note):''}</p>${o.top||''}<div class="full rtx">${LN.map((x,i)=>{const k=x.acc?'acc':'it';return `<div class="rtr" data-i="${i}"><div class="rtd"><b>${i+1}. ${esc(x.d)}</b><small>${q3(x.q)} ${esc(x.u||'')} × ${f(x.p)} = ${f(L(x))}${x.sug?' <em>مقترح بالاسم</em>':''}</small></div><div class="sgm" role="radiogroup" aria-label="توجيه البند ${i+1}">${[['it','مكوَّد'],['acc','حساب مصروف']].concat(M.nw.length?[['nw','تكويد جديد']]:[]).filter(z=>z[0]!=='acc'||M.accs.length).map(([v,t])=>`<label><input type="radio" name="rk${i}" value="${v}"${v===k?' checked':''}><span>${t}</span></label>`).join('')}</div><div class="rtv">${rVal(k,x,M)}</div></div>`}).join('')}</div>`,
  ()=>{const out=[];for(const r of $$('#mb .rtr')){const i=+r.dataset.i,k=r.querySelector('input[type=radio]:checked').value,x=o.lines[i],v=c=>{const e=r.querySelector(c);return e?e.value.trim():''};
      if(k==='it'){if(v('.ri')){const c=r.querySelector('.rcf')?+v('.rcf'):0;if(r.querySelector('.rcf')&&!(c>0)){toast('البند '+(i+1)+': أدخل معامل التحويل',1);return false}if(v('.ri')!==x.it)out.push({i,it:v('.ri'),...(c&&c!==1?{cf:c}:{})});else if(c&&c!==(x.cf||1))out.push({i,cfOnly:true,cf:c})}else if(x.it||x.acc)out.push({i,clr:true})}
      else if(k==='acc'){if(v('.ra')){if(v('.ra')!==x.acc)out.push({i,acc:v('.ra')})}else if(x.it||x.acc)out.push({i,clr:true})}
      else{const t=v('.rt');if(t==='أصل'&&!(+v('.rl')>0)){toast('البند '+(i+1)+': حدّد العمر الإنتاجي للأصل بالأشهر',1);return false}out.push({i,nw:{type:t,name:v('.rnm'),unit:v('.ru'),cat:v('.rc'),life:+v('.rl')||0}})}}
    return o.act(out)},o.ok||'حفظ التوجيه');
  const bx=$('#mb .rtx');bx.addEventListener('change',e=>{const r=e.target.closest('.rtr');if(!r)return;const i=+r.dataset.i;
    if(e.target.type==='radio'){r.querySelector('.rtv').innerHTML=rVal(e.target.value,LN[i],M)}
    if(e.target.classList.contains('rt')){const l=r.querySelector('.rl');if(l)l.hidden=e.target.value!=='أصل'}
    cfH(r,LN[i])});
  $$('#mb .rtr').forEach(r=>cfH(r,LN[+r.dataset.i]));
};
const rtOk=x=>!!(x.it||x.acc),unR=x=>(x.items||[]).filter(z=>!rtOk(z)).length;
const canRt=()=>canA('p_pr','routePR');
const rtTxt=x=>{if(x.acc)return'مصروف: '+(x.an||'حساب مصروف');const c=x.it&&(catItem(x.it)||((RM||{}).items||[]).find(i=>i.id===x.it));return c?(c.type||'صنف')+': '+c.code+(nrm(c.name)===nrm(x.d)?'':' · '+c.name):x.it?'موجَّه إلى صنف مكوَّد':''};
/* المستند من قائمتي أو من ملخص صندوق الاعتمادات (معتمد بلا مديول المشتريات) */
const PRX=window.PRX={};
const prOf=i=>D.pr.find(p=>p.id==i)||PRX[i];
A.rpr=(i,then)=>{const x=prOf(i);if(!x)return;routeDlg({t:'توجيه بنود '+x.no,lines:x.items,act:async L=>{if(!L.length){if(typeof then==='function'&&!unR(x)){setTimeout(()=>then(x),50)}return true}
  const j=await run('routePR',{id:x.id,ver:x.ver,lines:L},'حُفظ توجيه البنود');if(j&&typeof then==='function')setTimeout(()=>then(j),250);return j}})};

/* ---------- محرر بنود أمر التوريد (الصنف أو الخدمة + البيان كما يُكتب) ---------- */
const copts=(s,x={})=>'<option value="">— بلا توجيه —</option>'+(x.acc?`<option value="acc:${esc(x.acc)}" selected>مصروف: ${esc(x.an||'حساب مصروف')}</option>`:'')+D.catalog.map(i=>`<option value="${esc(i.id)}"${bcA(i)}${i.id==s?' selected':''}>${esc(i.code)} · ${esc(i.name)}</option>`).join('');
const prow=(x={})=>`<tr><td${D.catalog.length?'':' hidden'}><select class="lk" data-an="${esc(x.an||'')}" data-k="${esc(x.k||'')}">${copts(x.it,x)}</select><div class="sub av"></div></td><td><input class="zd" value="${esc(x.d)}" placeholder="اكتب البيان"></td><td><input class="zu" value="${esc(x.u)}" style="width:70px"></td><td><input class="zq" type="number" min="0" step="any" value="${x.q??''}" style="width:75px" oninput="pcalc()"></td><td><input class="zp" type="number" min="0" step="any" value="${x.p??''}" style="width:95px" oninput="pcalc()"></td><td class="lt">${f(L(x))}</td><td><button type="button" class="b s r" onclick="this.closest('tr').remove();pcalc()">✕</button></td></tr>`;
const ped=it=>`<div class="full" style="overflow-x:auto"><table id="it"><thead><tr><th${D.catalog.length?'':' hidden'}>التوجيه إلى صنف أو خدمة</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead><tbody>${(it.length?it:[{}]).map(prow).join('')}</tbody></table><button type="button" class="b o s" style="margin-top:6px" onclick="$('#it tbody').insertAdjacentHTML('beforeend',prow())">+ إضافة بند</button> <b id="sm" style="float:left"></b></div>`;
const pgi=()=>$$('#it tbody tr').map(r=>{const i=['.zd','.zu','.zq','.zp'].map(c=>r.querySelector(c)),s=r.querySelector('select.lk'),v=s.value,a=v.startsWith('acc:');return{it:a?'':v,...(a?{acc:v.slice(4),k:s.dataset.k}:{}),d:i[0].value.trim(),u:i[1].value.trim(),q:+i[2].value||0,p:+i[3].value||0}}).filter(x=>x.d||x.q||x.p||x.it);
window.prow=prow;
window.pcalc=()=>{if(!$('#it'))return;let s=0;$$('#it tbody tr').forEach(r=>{const i=['.zd','.zu','.zq','.zp'].map(c=>r.querySelector(c)),t=L({q:i[2].value,p:i[3].value});r.querySelector('.lt').textContent=f(t);s+=t;
  const sl=r.querySelector('select'),av=r.querySelector('.av');if(sl&&av){const c=catItem(sl.value),u=i[1].value.trim();av.textContent=[(c&&canAvail())?'المتاح بالمخزن: '+q3(D.avail[sl.value]||0)+(c?' '+c.unit:''):'',c&&c.pf>0&&u===c.pu?'كل 1 '+c.pu+' = '+q3(c.pf)+' '+c.unit+(+i[2].value>0?' (يدخل المخزن '+q3(i[2].value*c.pf)+')':''):''].filter(Boolean).join(' · ')}});
  $('#sm').textContent='الإجمالي: '+f(r2(s))};
mdlHook=()=>{window.pcalc();FL.calc()};
// عند اختيار صنف: الوحدة فقط. البيان يكتبه المستخدم ولا يُملأ باسم الصنف
dlg.addEventListener('change',e=>{
  if(!(e.target&&e.target.matches&&e.target.matches('#it select.lk')))return;
  const r=e.target.closest('tr'),i=['.zd','.zu'].map(c=>r.querySelector(c)),c=catItem(e.target.value);
  if(c){if(!i[1].value.trim()||i[1].dataset.au){i[1].value=c.pu||c.unit;i[1].dataset.au=1}}
  window.pcalc();
});

const itemsView=(it,vat,rec,rt)=>{
  const sb=sum(it),showAv=canAvail()&&it.some(x=>x.it),showRec=Array.isArray(rec);
  const h=['م','البيان','الوحدة','الكمية','السعر','الإجمالي'];if(showRec)h.push('المستلم');if(showAv)h.push('المتاح بالمخزن');
  const rows=it.map((x,n)=>{const r=[n+1,esc(x.d)+(rtTxt(x)?`<br><small class="mu">${esc(rtTxt(x))}</small>`:rt?'<br><small class="rtw">لم يُوجَّه بعد</small>':''),esc(x.u),x.q,f(x.p),f(L(x))];if(showRec)r.push(q3(rec[n]||0)+' / '+q3(x.q));if(showAv)r.push(x.it?q3(D.avail[x.it]||0):'—');return r});
  return `<div class="full" style="overflow-x:auto">${tbl(h,rows)}<p style="text-align:left"><b>${vat!=null?`قبل الضريبة: ${f(sb)} — الضريبة (${vat}%): ${f(r2(sb*vat/100))} — الإجمالي: ${f(sb+r2(sb*vat/100))}`:`الإجمالي التقديري: ${f(sb)}`}</b></p></div>`;
};

/* ---------- لوحة التحكم ---------- */
V.p_dash=()=>{const me=D.user.username,all=is('admin','approver','procurement','finance')&&tabOn('p_po'),sPR=tabOn('p_pr'),mDoc=((D.ap||{}).mineDocs||[]).filter(k=>/^P[RO]\|/.test(k)).length,po=D.po.filter(p=>p.st!='ملغي'),by={};po.forEach(p=>by[p.sup]=(by[p.sup]||0)+T(p));
const e=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6),mx=e[0]?e[0][1]:1,n=(l,s)=>l.filter(x=>x.st==s).length;
const apPay=(D.acc.ap||[]).filter(x=>x.o>0.004).length,todo=mDoc+(is('admin','procurement')?n(D.pr,'معتمد')+(S().invLink?0:n(D.po,'معتمد')):0)+(is('admin','finance')?(S().accLink?apPay:n(D.po,'مستلم')):0)+D.pr.filter(x=>x.by==me&&x.st=='مرفوض').length;
const cd=[['بانتظار إجراء منك',todo]];
if(all)cd.push(...(sPR?[['طلبات شراء جديدة',n(D.pr,'جديد')]]:[]),['أوامر قيد التنفيذ',n(D.po,'مسودة')+n(D.po,'معتمد')+n(D.po,'مستلم جزئيًا')],['إجمالي المشتريات (ج.م)',f(po.reduce((s,p)=>s+T(p),0))],['مستحق السداد (ج.م)',S().accLink?f((D.acc.ap||[]).reduce((s,x)=>s+x.o,0)):f(po.filter(p=>['معتمد','مستلم جزئيًا','مستلم'].includes(p.st)).reduce((s,p)=>s+T(p),0))]);
else if(sPR)cd.push([is('approver','procurement','finance')?'إجمالي الطلبات':'إجمالي طلباتي',D.pr.length],['قيد الاعتماد',n(D.pr,'جديد')],['معتمدة',n(D.pr,'معتمد')+n(D.pr,'محوّل')],['مرفوضة',n(D.pr,'مرفوض')]);
return `<div class="cards">${cd.map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`+
(all?`<div class="box"><h3>أعلى الموردين إنفاقًا</h3>${e.length?e.map(x=>`<div style="display:flex;gap:10px;align-items:center;margin:6px 0"><span style="width:160px">${esc(supN(x[0]))}</span><div style="flex:1"><div class="bar" style="width:${x[1]/mx*100}%"></div></div><b>${f(x[1])}</b></div>`).join(''):'<span class="mu">لا توجد أوامر توريد بعد</span>'}</div>`:'')+
(sPR?`<div class="box"><h3>آخر طلبات الشراء</h3>${tbl(['الرقم','التاريخ','الجهة','الفرع','التقدير','الحالة'],D.pr.slice(0,5).map(p=>[p.no,p.date,esc(dpl(p.dept)),esc(pjl(p.proj)),f(sum(p.items)),st(p.st)]))}</div>`:'')+
(all?`<div class="box"><h3>آخر أوامر التوريد</h3>${tbl(['الرقم','التاريخ','المورد','الإجمالي','الحالة'],D.po.slice(0,5).map(p=>[p.no,p.date,esc(supN(p.sup)),f(T(p)),st(p.st)]))}</div>`:'')};

/* ---------- طلبات الشراء ---------- */
V.p_pr=()=>{const me=D.user.username;return head('طلبات الشراء','npr','+ طلب شراء جديد')+`<div class="box">${tbl(['الرقم','التاريخ','الطالب','الجهة','الفرع','التقدير (ج.م)','الحالة','إجراءات'],D.pr.map(x=>{const own=x.by==me;let b=btn('vpr',x.id,'عرض','o')+btn('ppr',x.id,'طباعة','g')+btn('pprx',x.id,'Excel','g');
const my=apMine('PR',x.id);
if(x.st=='جديد'&&(is('admin')||(my&&is('approver'))))b+=btn('ok',x.id,'اعتماد')+btn('rj',x.id,'رفض','r');
if(((own||is('admin'))&&['جديد','مرفوض'].includes(x.st))||(my&&!own))b+=btn('npr',x.id,x.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o');
if(canRt()&&['جديد','معتمد'].includes(x.st)&&unR(x))b+=btn('rpr',x.id,'توجيه البنود','o');
if(x.st=='معتمد'&&is('admin','procurement'))b+=btn('cv',x.id,'تحويل لأمر توريد','g');
if(x.st!='محوّل'&&(is('admin')||(own&&x.st=='جديد')))b+=btn('dpr',x.id,'حذف','r');
return[x.no,x.date,esc(x.byName),esc(dpl(x.dept)),esc(pjl(x.proj)),f(sum(x.items)),st(x.st)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:'')+(canRt()&&['جديد','معتمد'].includes(x.st)&&unR(x)?`<br><small class="rtw">${unR(x)} بند بلا توجيه</small>`:''),b]}))}</div>`};
A.vpr=i=>{const x=prOf(i),wt=['جديد','معتمد'].includes(x.st);mdl('طلب شراء '+x.no,kv('الرقم',x.no)+kv('الحالة',x.st)+kv('الطالب',x.byName)+kv('التاريخ',x.date)+kv('الجهة',dpl(x.dept))+kv('الفرع',pjl(x.proj))+(x.reason?kv('سبب الرفض',x.reason):'')+(x.actBy?kv('آخر إجراء بواسطة',x.actBy):'')+itemsView(x.items,null,null,wt&&canRt())+editsH(x.edits)+attBox('PR',x.id)+(x.note?`<div class="full"><label>ملاحظات</label>${esc(x.note)}</div>`:'')+`<div class="full">${btn('ppr',x.id,'طباعة','g')} ${btn('pprx',x.id,'Excel','g')} ${wt&&canRt()?btn('rpr',x.id,unR(x)?'توجيه البنود':'تعديل التوجيه','o'):''}</div>`,null)};
A.npr=(i,then)=>{const x=i?prOf(i):{items:[],date:today()},ap=!!i&&x.by!==D.user.username&&x.st==='جديد';FL.on=null;mdl(i?'تعديل طلب شراء '+(x.no||''):'طلب شراء جديد',(ap?kv('مقدّم الطلب',x.byName)+kv('الجهة',dpl(x.dept))+kv('الفرع',pjl(x.proj))+kv('التاريخ',x.date)+'<p class="full mu">تعديلك أثناء الاعتماد يُسجَّل في الطلب ويُبلَّغ به مقدّمه، وتبقى مراحل الاعتماد السابقة كما هي.</p>':dsl('الجهة / القسم الطالب',x.dept)+fld('التاريخ','date',x.date,'date')+psl('الفرع *',x.proj,'full','— اختر الفرع —'))+FL.html(x.items)+fld('ملاحظات','note',x.note,'ta','full'),async()=>{const o=rd(),it=FL.get(),e=FL.bad(it);if(!ap&&!(o.dept||'').trim()){toast('أدخل الجهة الطالبة',1);return false}if(!ap&&PJ().length&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}if(e){toast(e,1);return false}const j=await run('savePR',{...o,...(ap?{dept:x.dept,proj:x.proj,date:x.date}:{}),items:it,id:i||undefined,ver:x.ver},'تم حفظ الطلب');if(j&&typeof then==='function')setTimeout(()=>then(j),250);return j})};
const editsH=window.editsH=L=>(L||[]).length?`<div class="full"><label>تعديلات أثناء الاعتماد</label><ul class="edl">${L.map(e=>`<li><b>${esc(e.byName)}</b> <small>${esc((z=>{const d=new Date(z),p=n=>String(n).padStart(2,'0');return isNaN(d)?String(z||''):d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())})(e.at))}</small><br>${e.ch.map(esc).join('<br>')}</li>`).join('')}</ul></div>`:'';
const ovr=(k,id,q)=>((D.ap||{}).chain||[]).includes(k+'|'+id)&&!apMine(k,id)?'هذا المستند في مرحلة معتمد آخر. اعتمادك هنا يُسجَّل نيابةً عنه ويكمل المرحلة. متابعة؟':q;
A.ok=i=>{if(confirm(ovr('PR',i,'اعتماد هذا الطلب؟')))run('decidePR',{id:i,ver:ver('pr',i).ver,decision:'معتمد'},'تم اعتماد الطلب')};
A.rj=i=>mdl('رفض الطلب '+ver('pr',i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decidePR',{id:i,ver:ver('pr',i).ver,decision:'مرفوض',reason:r},'تم رفض الطلب')},'تأكيد الرفض');
A.dpr=i=>{if(confirm('تأكيد حذف الطلب؟'))run('delPR',{id:i},'تم الحذف')};
A.cv=i=>{const x=ver('pr',i);if(!x)return;if(!unR(x)){A.npo('',i);return}if(!canRt()){toast('بنود الطلب تحتاج توجيهًا إلى المكوَّد أولًا',1);return}toast('وجّه البنود أولًا ثم يُفتح أمر التوريد');A.rpr(i,()=>{const y=ver('pr',i);if(y&&!unR(y))A.npo('',i);else toast('بقيت بنود بلا توجيه؛ أكملها لإنشاء أمر التوريد',1)})};
/* طباعة طلب الشراء (A4 بنفس هوية أمر التوريد) / تصدير Excel */
A.ppr=(i,xl)=>{const x=ver('pr',i);if(!x)return;const sb=sum(x.items),P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'',ap=['معتمد','محوّل'].includes(x.st)&&x.actBy;
docOut(printHead('طلب شراء')+`
<div class="g"><div><h4>بيانات الطلب</h4>${P('رقم الطلب',x.no)+P('التاريخ',x.date)+P('الحالة',x.st)}</div><div><h4>الجهة الطالبة</h4>${P('الجهة / القسم',dpl(x.dept))+P('مقدّم الطلب',x.byName)+P('الفرع',pjl(x.proj))}</div></div>
<table><thead><tr><th>م</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>السعر التقديري</th><th>الإجمالي</th></tr></thead><tbody>${x.items.map((z,n)=>`<tr><td>${n+1}</td><td>${esc(z.d)}</td><td>${esc(z.u)}</td><td>${z.q}</td><td>${f(z.p)}</td><td>${f(L(z))}</td></tr>`).join('')}</tbody></table>
<div class="tt"><p><span>الإجمالي التقديري (ج.م)</span><span>${f(sb)}</span></p></div>
${x.st=='مرفوض'&&x.reason?`<p><b>سبب الرفض:</b> ${esc(x.reason)}</p>`:''}${x.note?`<p><b>ملاحظات:</b> ${esc(x.note)}</p>`:''}<div class="sg"><div>مقدّم الطلب<br>${esc(x.byName)}</div><div>${ap?'المعتمد<br>'+esc(x.actBy):'مدير الإدارة / المعتمد'}</div><div>إدارة المشتريات</div></div>`+printFoot(),'طلب شراء '+x.no,xl)};
A.pprx=i=>A.ppr(i,1);

/* ---------- أوامر التوريد ---------- */
const recPct=p=>{if(!['معتمد','مستلم جزئيًا','مستلم','مدفوع'].includes(p.st))return '—';const tot=p.items.reduce((s,x)=>s+x.q*x.p,0)||1,got=p.items.reduce((s,x,i)=>s+Math.min(x.q,(p.rec||[])[i]||0)*x.p,0);return Math.round(got/tot*100)+'%'};
const nx=p=>{
  if(p.st=='مسودة')return['معتمد','اعتماد',['admin','approver']];
  if(p.st=='معتمد'&&!S().invLink)return['مستلم','تأكيد الاستلام',['admin','procurement']];
  if(p.st=='مستلم'&&!S().accLink)return['مدفوع','تسجيل السداد',['admin','finance']];
  return null;
};
V.p_po=()=>{const ac=S().accLink;return head('أوامر التوريد',is('admin','procurement')?'npo':'','+ أمر توريد جديد')+`<div class="box">${tbl(['الرقم','التاريخ','المورد','طلب الشراء','الإجمالي (ج.م)','الاستلام'].concat(ac?['المسدد','المتبقي للمورد']:[]).concat(['الحالة','إجراءات']),D.po.map(p=>{const n=nx(p),a=apOf(p.id);
return[p.no,p.date,esc(supN(p.sup)),esc(p.prno),f(T(p)),recPct(p)].concat(ac?[a?f(a.p):'—',a?f(a.o):'—']:[]).concat([st(p.st),
btn('vpo',p.id,'عرض','o')+(n&&(n[0]=='معتمد'?is('admin')||(is('approver')&&apMine('PO',p.id)):is(...n[2]))?btn('adv',p.id+'|'+n[0],n[1]):'')+(canPayNow(p)?btn('pay',p.id,'سداد','g'):'')+(['معتمد','مستلم جزئيًا'].includes(p.st)&&is('admin','procurement')?btn('cls',p.id,'إغلاق الاستلام','o'):'')+btn('pp',p.id,'طباعة','g')+btn('ppx',p.id,'Excel','g')+(p.st=='مسودة'&&is('admin','procurement')?btn('npo',p.id,'تعديل','o'):'')+(['مسودة','معتمد'].includes(p.st)&&is('admin','procurement')?btn('adv',p.id+'|ملغي','إلغاء','o'):'')+(canA('p_po','delPO')&&['مسودة','ملغي'].includes(p.st)?btn('dpo',p.id,'حذف','r'):'')])}))}</div>`};
A.vpo=i=>{const p=ver('po',i),s=D.sup.find(x=>x.id==p.sup)||{};mdl('أمر توريد '+p.no,kv('الرقم',p.no)+kv('الحالة',p.st)+kv('المورد',s.name)+kv('التاريخ',p.date)+kv('طلب الشراء',p.prno)+kv('الفرع',pjl(p.proj))+kv('موقع التسليم',p.loc)+kv('تاريخ التسليم',p.dd)+kv('نسبة الاستلام',recPct(p))+(Array.isArray(p.inv)&&p.inv.some(z=>+z)?kv('المفوتر (كميات)',p.inv.map((z,n)=>q3(z||0)+' / '+q3((p.items[n]||{}).q||0)).join(' ، ')):'')+(S().accLink&&apOf(p.id)?kv('المفوتر (شامل الضريبة)',f(apOf(p.id).b))+kv('المسدد',f(apOf(p.id).p))+kv('المتبقي للمورد',f(apOf(p.id).o)):'')+(p.actBy?kv('آخر إجراء بواسطة',p.actBy):'')+itemsView(p.items,p.vat,p.rec)+attBox('PO',p.id)+(p.note?`<div class="full"><label>ملاحظات</label>${esc(p.note)}</div>`:'')+`<div class="full">${btn('pp',p.id,'طباعة','g')} ${btn('ppx',p.id,'Excel','g')}</div>`,null)};
A.adv=i=>{const[id,to]=i.split('|');if(confirm(to=='ملغي'?'تأكيد إلغاء أمر التوريد؟':to=='معتمد'?ovr('PO',id,'اعتماد أمر التوريد؟'):'تأكيد الإجراء؟'))run('advancePO',{id,ver:ver('po',id).ver,to},'تم تحديث الحالة')};
A.cls=i=>{const p=ver('po',i);mdl('إغلاق استلام '+p.no,`<div class="full mu">يُستخدم للخدمات (بدون استلام مخزني) أو لإقفال أمر استلم جزئيًا ولن يُورَّد باقيه. بعد الإغلاق يصبح الأمر "مستلم" وجاهزًا للسداد.</div>`+fld('سبب الإغلاق (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإغلاق',1);return false}return run('closeReceipt',{id:i,ver:p.ver,reason:r},'تم إغلاق الاستلام')},'تأكيد الإغلاق')};
A.dpo=i=>{if(confirm('تأكيد حذف أمر التوريد نهائيًا؟'))run('delPO',{id:i},'تم الحذف')};
A.npo=(i,prId)=>{if(!D.sup.length){toast('أضف مورّدًا أولًا',1);return}
const from=prId?ver('pr',prId):null;
const x=i?ver('po',i):{items:from?from.items:[],date:today(),vat:S().vat,pay:'تحويل بنكي',term:'خلال 15 يوم من الاستلام',proj:from?from.proj:'',prno:from?from.no:''};
mdl(i?'تعديل أمر توريد':'أمر توريد جديد',sel('المورد','sup',[['','— اختر المورد —']].concat(D.sup.filter(s=>s.active!==false||s.id===x.sup).map(s=>[s.id,(s.code?s.code+' · ':'')+s.name])),x.sup||'')+fld('التاريخ','date',x.date,'date')+fld('موقع التسليم','loc',x.loc)+fld('تاريخ التسليم','dd',x.dd,'date')+psl('الفرع *',x.proj,'','— اختر الفرع —')+fld('رقم طلب الشراء','prno',x.prno)+fld('طريقة الدفع','pay',x.pay)+fld('مدة السداد','term',x.term)+fld('الضريبة %','vat',x.vat,'number')+ped(x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=pgi(),nd=it.findIndex(z=>!z.d);if(nd>=0){toast('اكتب البيان للبند '+(nd+1),1);return false}if(!it.length||it.some(z=>z.q<=0)){toast('أضف بندًا واحدًا على الأقل بكمية أكبر من صفر',1);return false}if(PJ().length&&!o.proj){toast('اختر الفرع (إلزامي)',1);return false}return run('savePO',{...o,items:it,id:i||undefined,ver:x.ver,prId:from?from.id:undefined},'تم حفظ أمر التوريد')})};
A.pp=(i,x)=>{const p=ver('po',i),s=D.sup.find(x=>x.id==p.sup)||{},sb=sum(p.items),v=VT(p),P=(l,t)=>`<p><b>${l}:</b> ${esc(t)}</p>`;
docOut(printHead('أمر توريد')+`
<div class="g"><div><h4>بيانات أمر التوريد</h4>${P('رقم الأمر',p.no)+P('التاريخ',p.date)+P('رقم طلب الشراء',p.prno)+P('الفرع',pjl(p.proj))}</div><div><h4>بيانات المورد</h4>${P('الاسم',s.name)+P('العنوان',s.addr)+P('الهاتف',s.phone)+P('الرقم الضريبي',s.tax)}</div><div><h4>بيانات التسليم</h4>${P('الموقع',p.loc)+P('تاريخ التسليم',p.dd)}</div><div><h4>شروط الدفع</h4>${P('طريقة الدفع',p.pay)+P('مدة السداد',p.term)}</div></div>
<table><thead><tr><th>م</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>${p.items.map((x,n)=>`<tr><td>${n+1}</td><td>${esc(x.d)}</td><td>${esc(x.u)}</td><td>${x.q}</td><td>${f(x.p)}</td><td>${f(L(x))}</td></tr>`).join('')}</tbody></table>
<div class="tt"><p><span>الإجمالي قبل الضريبة</span><span>${f(sb)}</span></p><p><span>الضريبة (${p.vat}%)</span><span>${f(v)}</span></p><p><span>الإجمالي النهائي (ج.م)</span><span>${f(sb+v)}</span></p></div>
${p.note?`<p><b>ملاحظات:</b> ${esc(p.note)}</p>`:''}<div class="sg"><div>أعدّه<br>${esc(p.byName)}</div><div>المدير المالي</div><div>المدير التنفيذي / الختم</div></div>`+printFoot(),'أمر توريد '+p.no,x)};
A.ppx=i=>A.pp(i,1);

/* ---------- الموردون ---------- */
V.p_sup=()=>head('الموردون','nsup','+ مورد جديد')+`<div class="box">${tbl(['الكود','الاسم','النشاط','المسؤول','الهاتف','العنوان','الرقم الضريبي','مهلة السداد','الحالة','عدد الأوامر','إجمالي التعامل','الرصيد الختامي','إجراءات'],sortCodesInactiveLast(D.sup).map(s=>{const o=D.po.filter(p=>p.sup==s.id&&p.st!='ملغي');return[esc(s.code||'—'),esc(s.name),esc(s.cat),esc(s.contact||'—'),esc(s.phone),esc(s.addr),esc(s.tax),s.terms?s.terms+' يوم':'—',st(s.active===false?'موقوف':'نشط'),o.length,f(o.reduce((a,p)=>a+T(p),0)),s.bal==null?'—':(Math.abs(s.bal)<0.005?'0.00':(()=>{const h=`<span style="color:${s.bal>0?'#b3261e':'var(--ok)'}" title="${s.bal>0?'مستحق للمورد':'مستحق على المورد'}">${f(Math.abs(s.bal))} ${s.bal>0?'دائن':'مدين'}</span>`;return(typeof A.sst==='function'&&D.acc&&D.acc.linked&&D.user.mods.acc)?ddl('mvs',s.id,h,'عرض حركات المورد'):h})()),(typeof A.sst==='function'&&D.acc&&D.acc.linked&&D.user.mods.acc?btn('sst',s.id,'كشف حساب','g'):'')+btn('nsup',s.id,'تعديل','o')+btn('dsup',s.id,'حذف','r')]}))}</div>`;
A.nsup=i=>{const x=i?D.sup.find(s=>s.id==i):{};mdl(i?'تعديل مورد':'مورد جديد',fld('اسم المورد','name',x.name,'text','full')+fld('الكود (فارغ = تلقائي)','code',x.code||'')+fld('النشاط','cat',x.cat)+fld('الهاتف','phone',x.phone)+fld('العنوان','addr',x.addr)+fld('الرقم الضريبي','tax',x.tax)+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active===false?'false':'true'):'')+XFH('Suppliers',x),()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم المورد',1);return false}return run('saveSup',{...o,id:i||undefined,ver:i?x.ver:undefined},'تم حفظ المورد')})};
A.dsup=i=>{if(confirm('تأكيد حذف المورد؟'))run('delSup',{id:i},'تم الحذف')};
const css=document.createElement('style');css.textContent=`.flf{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:8px}#flt{font-variant-numeric:tabular-nums;font-size:16px}.rtw{color:var(--cor-t,#b3261e);font-weight:600}
@media(min-width:761px){dialog#m table[data-lg] td.lgs{display:table-cell}dialog#m #fl td,dialog#m #fl td.lgs{vertical-align:middle;padding-top:6px}dialog#m #fl td.lgs{text-align:start}}
.edl{margin:6px 0 0;padding-inline-start:18px;line-height:1.8;font-size:13.5px}
.rtx{display:grid;gap:10px}.rtr{display:grid;grid-template-columns:minmax(0,1.1fr) auto minmax(0,1.4fr);gap:10px 14px;align-items:center;background:var(--s);border-radius:var(--rt,12px);padding:12px 14px}.rtd b{display:block;font-weight:600;overflow-wrap:anywhere}.rtd small{color:var(--m);font-size:12.5px}.rtd em{font-style:normal;color:var(--ok);font-weight:600}.rtr .sgm span{background:var(--c)}.rtr .sgm input:checked+span{background:var(--btn)}.rtv :is(select,input,.ss){width:100%!important;min-width:0!important;box-sizing:border-box}.rtv :is(select,input){background-color:var(--c)!important}.rtn{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px}.rtn .rnm{grid-column:span 2}.rcw{display:flex!important;align-items:center;gap:8px;margin-top:6px!important;font-size:13px;color:var(--m)}.rcw input{width:90px!important}
@media(max-width:860px){.rtr{grid-template-columns:minmax(0,1fr)}}`;document.head.appendChild(css);
})();
