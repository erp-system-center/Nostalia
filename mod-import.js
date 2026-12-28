/* =====================================================================
   mod-import.js — الاستيراد من Excel في خمس خطوات: نوع البيانات ← الملف ← مطابقة الأعمدة ← المراجعة ← النتيجة
   • يقبل القالب الجاهز أو أي ملف من نظام آخر (تُطابق أعمدته تلقائيًا ويتذكرها)، أو لصق جدول مباشرة
   • المراجعة تعرض كل أخطاء الصف، مع تصحيح داخل النظام ومطابقة القيم غير المعروفة دفعة واحدة
   • انقطاع الشبكة لا يكرر الحفظ: الخادم يسجل الصفوف المحفوظة فيُستكمل الباقي فقط
   • «تعديل التكويدات»: تنزيل أي دليل ببياناته الحالية ← تعديله في إكسل ← رفعه؛ المطابقة بمعرّف السجل، ويُحفظ ما تغيّر فقط
   قارئ xlsx مدمج بدون مكتبات. كل صف يُحفظ في الخادم عبر نفس دوال الحفظ والصلاحيات (Import.gs)
   ===================================================================== */
(()=>{
/* ---------- قراءة الملفات ---------- */
const dec=new TextDecoder('utf-8');
const unesc=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(m,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,'&');
/* فك ضغط بجافاسكربت للهواتف التي لا تدعم DecompressionStream('deflate-raw') (آيفون قبل iOS 16.4) */
function inflateJs(src){
  let p=0,bb=0,bc=0,out=new Uint8Array(Math.max(1024,src.length*4)),n=0;
  const bits=k=>{while(bc<k){if(p>=src.length)throw new Error('ملف xlsx تالف');bb|=src[p++]<<bc;bc+=8}const v=bb&((1<<k)-1);bb>>>=k;bc-=k;return v};
  const put=x=>{if(n>=out.length){const o=new Uint8Array(out.length*2);o.set(out);out=o}out[n++]=x};
  const tree=l=>{const c=new Uint16Array(16),o=new Uint16Array(16),s=new Uint16Array(l.length);l.forEach(x=>c[x]++);c[0]=0;for(let i=1;i<16;i++)o[i]=o[i-1]+c[i-1];l.forEach((x,i)=>{if(x)s[o[x]++]=i});return{c,s}};
  const sym=t=>{let code=0,first=0,idx=0;for(let l=1;l<16;l++){code|=bits(1);const k=t.c[l];if(code-k<first)return t.s[idx+code-first];idx+=k;first=(first+k)<<1;code<<=1}throw new Error('ملف xlsx تالف')};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],CO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  let last=0;while(!last){last=bits(1);const ty=bits(2);
    if(ty===0){bb=0;bc=0;const len=src[p]|src[p+1]<<8;p+=4;for(let i=0;i<len;i++)put(src[p++]);continue}
    let lt,dt;if(ty===1){const l=[];for(let i=0;i<288;i++)l.push(i<144?8:i<256?9:i<280?7:8);lt=tree(l);dt=tree(new Array(30).fill(5))}
    else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,cl=new Array(19).fill(0);for(let i=0;i<nc;i++)cl[CO[i]]=bits(3);const ct=tree(cl),l=[];while(l.length<nl+nd){const s=sym(ct);if(s<16)l.push(s);else{const v=s===16?l[l.length-1]:0;let k=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(k--)l.push(v)}}lt=tree(l.slice(0,nl));dt=tree(l.slice(nl))}
    for(;;){const s=sym(lt);if(s<256){put(s);continue}if(s===256)break;const len=LB[s-257]+bits(LE[s-257]),d=sym(dt),ds=DB[d]+bits(DE[d]);for(let i=0;i<len;i++)put(out[n-ds])}}
  return out.subarray(0,n);
}
async function inflate(bytes){
  if(typeof DecompressionStream==='undefined')return inflateJs(bytes);
  let ds;try{ds=new DecompressionStream('deflate-raw')}catch(e){return inflateJs(bytes)}
  const w=ds.writable.getWriter();w.write(bytes);w.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}
async function unzip(buf){
  const b=new Uint8Array(buf),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error('الملف ليس xlsx صحيحًا');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out={};
  for(let i=0;i<n;i++){
    if(v.getUint32(p,true)!==0x02014b50)throw new Error('ملف xlsx تالف');
    const method=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=dec.decode(b.subarray(p+46,p+46+nl));
    p+=46+nl+el+cl;
    if(!/\.(xml|rels)$/i.test(name))continue;
    const ln=v.getUint16(off+26,true),le=v.getUint16(off+28,true),st=off+30+ln+le;
    const data=b.subarray(st,st+csz);
    out[name]=dec.decode(method===0?data:await inflate(data));
  }
  return out;
}
const colIdx=r=>{let n=0;for(const ch of r.replace(/[^A-Z]/gi,'').toUpperCase())n=n*26+ch.charCodeAt(0)-64;return n-1};
function sheetRows(xml,sst){
  const rows=[];
  const rre=/<row\b[^>]*?(?:\sr="(\d+)")?[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;let m,auto=0;
  while((m=rre.exec(xml))){
    auto++;const rn=m[1]?+m[1]:auto;auto=rn;const cells=[];
    if(m[2]){
      const cre=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c,ci=0;
      while((c=cre.exec(m[2]))){
        const at=c[1],ref=/\sr="([A-Z]+\d+)"/.exec(' '+at),t=/\st="(\w+)"/.exec(' '+at);
        const idx=ref?colIdx(ref[1]):ci;ci=idx+1;
        const body=c[2]||'';let val=null;
        const vv=/<v>([\s\S]*?)<\/v>/.exec(body);
        const ty=t?t[1]:'n';
        if(ty==='s'&&vv)val=sst[+vv[1]];
        else if(ty==='inlineStr'){val=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('')}
        else if(ty==='str'||ty==='e')val=vv?unesc(vv[1]):null;
        else if(ty==='b')val=vv?(vv[1]==='1'?'نعم':'لا'):null;
        else if(vv&&vv[1]!==''){const x=Number(vv[1]);val=isFinite(x)?x:unesc(vv[1])}
        cells[idx]=val;
      }
    }
    rows[rn-1]=cells;
  }
  for(let i=0;i<rows.length;i++)if(!rows[i])rows[i]=[];
  return rows;
}
async function readXlsx(buf){
  const f=await unzip(buf);
  if(!f['xl/workbook.xml'])throw new Error('الملف ليس xlsx صحيحًا');
  const sst=[];
  if(f['xl/sharedStrings.xml'])for(const m of f['xl/sharedStrings.xml'].matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g))sst.push([...(m[1]||'').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join(''));
  const rels={};
  for(const m of (f['xl/_rels/workbook.xml.rels']||'').matchAll(/<Relationship\b[^>]*>/g)){const id=/\sId="([^"]+)"/.exec(m[0]),tg=/\sTarget="([^"]+)"/.exec(m[0]);if(id&&tg)rels[id[1]]=tg[1].replace(/^\/?(xl\/)?/,'xl/')}
  const sheets=[];
  for(const m of f['xl/workbook.xml'].matchAll(/<sheet\b[^>]*>/g)){
    const nm=/\sname="([^"]*)"/.exec(m[0]),rid=/r:id="([^"]+)"/.exec(m[0]),hid=/state="(hidden|veryHidden)"/.test(m[0]);
    const path=rid&&rels[rid[1]];if(!nm||!path||!f[path])continue;
    sheets.push({name:unesc(nm[1]),hidden:hid,rows:sheetRows(f[path],sst)});
  }
  return sheets;
}
function parseCsv(text){
  text=text.replace(/^﻿/,'');
  const first=text.split('\n')[0]||'',sep=first.includes('\t')?'\t':(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===sep){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}
    else cur+=c;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return [{name:'CSV',hidden:false,rows:rows.map(r=>r.map(x=>x===''?null:x))}];
}
async function readFile(file){
  const buf=await file.arrayBuffer();
  if(/\.csv$|\.txt$/i.test(file.name)){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){t=new TextDecoder('windows-1256').decode(buf)}return {buf,sheets:parseCsv(t)}} // ملفات CSV العربية من إكسل غالبًا بترميز ويندوز
  return {buf,sheets:await readXlsx(buf)};
}
async function sha(buf,extra){
  const d=new Uint8Array(buf.byteLength+extra.length);d.set(new Uint8Array(buf));d.set(new TextEncoder().encode(extra),buf.byteLength);
  if(!(window.crypto&&crypto.subtle)){let o='';for(let k=1;k<=8;k++){let x=2166136261^k*16777619;for(let i=0;i<d.length;i++)x=Math.imul(x^d[i],16777619);o+=(x>>>0).toString(16).padStart(8,'0')}return o}
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',d));
  return [...h].map(x=>x.toString(16).padStart(2,'0')).join('');
}

/* ---------- المطابقة: عناوين الملف ← أعمدة النظام ---------- */
const nH=s=>String(s==null?'':s).toLowerCase().replace(/[*＊:()\[\]_\-./\\؟?]/g,' ').replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
const blankV=v=>v===null||v===undefined||(typeof v==='string'&&v.trim()==='');
/* مرادفات شائعة لعناوين ملفات الأنظمة الأخرى */
const SYN={name:'الاسم|اسم|name|full name|الاسم بالكامل|البيان',code:'الكود|كود|رمز|code|رقم الحساب|account code|id',phone:'تليفون|موبايل|رقم الهاتف|رقم الموبايل|المحمول|الجوال|phone|mobile|tel',email:'ايميل|الايميل|البريد|email|e mail',addr:'عنوان|address|المدينه',tax:'رقم التسجيل الضريبي|البطاقه الضريبيه|vat no|tax id|tax number',credit:'حد الدين|الحد الائتماني|credit limit',cat:'النشاط|التصنيف|الفئه|category',unit:'الوحده|وحده|unit|uom',price:'السعر|سعر|price|unit price|سعر الوحده',qty:'الكميه|كميه|qty|quantity|العدد|الرصيد',cost:'التكلفه|سعر التكلفه|سعر الشراء|cost|unit cost',date:'التاريخ|تاريخ|date|تاريخ الفاتوره|تاريخ القيد',item:'الصنف|اسم الصنف|كود الصنف|item|product|المنتج',wh:'المخزن|مخزن|warehouse|المستودع',acc:'الحساب|اسم الحساب|account',dr:'مدين|debit|dr',cr:'دائن|credit|cr',memo:'البيان|الوصف|description|memo|شرح القيد',lmemo:'بيان السطر|الشرح|ملاحظه',proj:'الفرع|فرع|branch|المشروع',cc:'مركز التكلفه|cost center',key:'رقم القيد|رقم الفاتوره|رقم المستند|invoice no|entry no|رقم',type:'النوع|نوع|type',grp:'المجموعه|group',min:'الحد الادني|حد الطلب|min|reorder',cust:'العميل|اسم العميل|customer|client',sup:'المورد|اسم المورد|supplier|vendor',title:'الوظيفه|المسمي الوظيفي|job title|position',dept:'الاداره|القسم|department',hire:'تاريخ التعيين|تاريخ الالتحاق|hire date',basic:'الراتب|المرتب|الراتب الاساسي|الاساسي|basic salary|salary',allow:'البدلات|بدلات|allowance',ded:'الاستقطاعات|الخصومات|deduction',nid:'الرقم القومي|رقم الهويه|national id',bank:'البنك|رقم الحساب البنكي|iban',note:'ملاحظات|ملاحظه|notes',emp:'الموظف|اسم الموظف|employee'};
const bare=s=>nH(s).split(' ').map(w=>w.replace(/^ال(?=..)/,'')).join(' ');
const score=(c,h)=>{const b=bare(h);if(!b)return 0;const a=bare(c.l);if(nH(c.l)===nH(h))return 100;if(a===b)return 98;const s=(SYN[c.k]||'').split('|').map(bare),k=s.indexOf(b);if(k>=0)return 90-k;const x=a.split(' '),y=b.split(' ');if(x.every(w=>y.includes(w)))return 72;if(s.some(z=>z&&z.split(' ').every(w=>y.includes(w))))return 60;const n=y.filter(w=>w.length>2&&x.includes(w)).length;return n?Math.round(55*n/Math.max(x.length,y.length)):0};
const MK='gh_impmap',mem=()=>{try{return JSON.parse(localStorage.getItem(MK)||'{}')}catch(e){return{}}},memSet=(k,m)=>{try{const o=mem();o[k]=m;localStorage.setItem(MK,JSON.stringify(o))}catch(e){}};
function autoMap(e,hdr){const sv=mem()[e.key]||{},P=[];e.cols.forEach(c=>hdr.forEach((h,i)=>{let s=score(c,h);if(e.upd&&s<100)return;if(s<100&&sv[c.k]&&sv[c.k]===nH(h))s=99;if(s>=40)P.push([s,c.k,i])}));P.sort((a,b)=>b[0]-a[0]);const m={},u=new Set();let ex=0;P.forEach(([s,k,i])=>{if(m[k]===undefined&&!u.has(i)){m[k]=i;u.add(i);if(s===100)ex++}});return{m,exact:e.upd?m._id!==undefined&&ex>1:ex===e.cols.length}}
/* صف العناوين: أكثر صف في أول 15 تطابقًا مع أعمدة النظام */
function findHead(e,rows){let b=-1,bs=-1;for(let i=0;i<Math.min(rows.length,15);i++){const r=rows[i]||[];if(!r.some(x=>!blankV(x)))continue;if(b<0)b=i;const s=e.cols.filter(c=>r.some(h=>typeof h==='string'&&score(c,h)>=80)).length;if(s>bs){bs=s;b=i}}return b}
function pickSheet(sheets){return sheets.find(s=>s.name==='البيانات')||visSheets(sheets)[0]||sheets[0]}
const visSheets=sh=>sh.filter(s=>!s.hidden&&s.name!=='التعليمات'&&s.name!=='Lists'&&s.rows.some(r=>r.some(x=>!blankV(x))));
/* الصفوف → وحدات حفظ: صف واحد، أو كل أسطر المستند الواحد معًا */
function toUnits(e,sheet,max,mp,hr){
  const rows=sheet.rows;if(hr===undefined)hr=findHead(e,rows);if(hr<0)throw new Error('الملف فارغ');
  const map=mp||autoMap(e,rows[hr]||[]).m,miss=e.cols.filter(c=>c.req&&map[c.k]===undefined);
  if(miss.length)throw new Error('أعمدة مطلوبة لم تُحدَّد: '+miss.map(c=>c.l).join('، '));
  const items=[];for(let r=hr+1;r<rows.length;r++){const w=rows[r]||[],o={_r:r+1};let any=false;e.cols.forEach(c=>{if(map[c.k]===undefined)return;const v=w[map[c.k]];o[c.k]=blankV(v)?'':v;if(!blankV(v))any=true});if(any)items.push(o)}
  if(!items.length)throw new Error('لا توجد صفوف بيانات بعد صف العناوين');
  if(items.length>max)throw new Error('عدد الصفوف '+items.length+' أكبر من الحد المسموح '+max+'. قسّم الملف.');
  const units=[];
  if(e.group){const gi={};items.forEach(o=>{const G=e.gcols||[],key=G.map(k=>String(o[k]==null?'':o[k]).trim()).join('|'),bl=G.some(k=>blankV(o[k]));if(bl||gi[key]===undefined){units.push({rows:[o]});if(!bl)gi[key]=units.length-1}else units[gi[key]].rows.push(o)})}
  else{const seen={},nm={};items.forEach(o=>{const u={rows:[o]};if(e.upd){if(!blankV(o._id)){const i=String(o._id).trim();if(seen[i]!==undefined)u.pre='معرّف السجل مكرر في الملف، موجود في الصف '+seen[i];else seen[i]=o._r}}else if(!e.txn){const sig=JSON.stringify(e.cols.map(c=>o[c.k]));if(seen[sig]!==undefined)u.pre='صف مكرر داخل الملف، مطابق للصف '+seen[sig];else{seen[sig]=o._r;
    if(UNIQ.includes(e.key)&&!blankV(o.name)){const n=nH(o.name);if(nm[n]!==undefined)u.pre='الاسم مكرر داخل الملف، موجود في الصف '+nm[n];else nm[n]=o._r}}}units.push(u)})}
  return{units,items};
}
const UNIQ=['accounts','items','customers','suppliers'];

/* ---------- القالب ---------- */
const cst=e=>e.cols.map(c=>c.t==='date'?8:(c.t==='text'||c.t==='phone'||c.t==='enum'||c.t==='ref'?6:0));
const TYL={text:'نص',num:'رقم',int:'عدد صحيح',date:'تاريخ (يوم/شهر/سنة)',phone:'هاتف',enum:'اختيار من القائمة',ref:'اختيار من القائمة',yn:'نعم / لا'};
function buildTemplate(ent,lists,rows){
  const N=Math.max(5001,(rows||[]).length+1001);
  const lk=[...new Set(ent.cols.filter(c=>c.list).map(c=>c.list))];
  const col=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const lcol={};lk.forEach((k,i)=>lcol[k]=col(i));
  const hdr=ent.cols.map(c=>({v:c.l+(c.req?' *':''),s:c.req?7:1}));
  const dv=[];
  ent.cols.forEach((c,i)=>{
    const L=col(i),sq=`${L}2:${L}${N}`;
    if(ent.upd&&(c.ro||c.k==='_id')){dv.push({sqref:sq,type:'custom',f1:'FALSE',err:c.ro?'عمود للعرض فقط؛ تعديله هنا لا يُحفظ':'لا تغيّر معرّف السجل؛ به يحافظ النظام على حركاته',prompt:c.hint||(c.ro?'للعرض فقط':''),promptT:c.l});return}
    if(c.list){const n=Math.max(2,(lists[c.list]||[]).length+1);dv.push({sqref:sq,type:'list',f1:`Lists!$${lcol[c.list]}$2:$${lcol[c.list]}$${n}`,warn:!!c.free,err:c.free?'القيمة ليست في القائمة (مسموح بمجموعة جديدة)':'اختر من القائمة المنسدلة فقط',prompt:c.hint||'',promptT:c.l})}
    else if(c.t==='yn')dv.push({sqref:sq,type:'list',f1:'"نعم,لا"',err:'اختر نعم أو لا',prompt:c.hint||'',promptT:c.l});
    else if(c.t==='num')dv.push({sqref:sq,type:'decimal',op:'greaterThanOrEqual',f1:'0',err:'أدخل رقمًا (0 أو أكبر)',prompt:c.hint||'',promptT:c.l});
    else if(c.t==='int')dv.push({sqref:sq,type:'whole',op:'greaterThanOrEqual',f1:'0',err:'أدخل عددًا صحيحًا',prompt:c.hint||'',promptT:c.l});
    else if(c.t==='date')dv.push({sqref:sq,type:'date',op:'greaterThan',f1:'36526',err:'أدخل تاريخًا صحيحًا (مثال 2026-10-14)',prompt:(c.hint?c.hint+' — ':'')+'يوم/شهر/سنة',promptT:c.l});
    else if(c.hint)dv.push({sqref:sq,type:'custom',f1:'TRUE',prompt:c.hint,promptT:c.l,err:''});
  });
  const S0=cst(ent),cell=(c,v,i)=>{if(blankV(v))return null;if(c.t==='date'){const d=toIso(v);return d?{v:Math.round(Date.parse(d+'T00:00:00Z')/864e5)+25569,s:8}:{v:String(v),s:6}}return typeof v==='number'?{v,s:0}:{v:String(v),s:S0[i]||6}};
  const data={name:'البيانات',rows:[hdr].concat((rows||[]).map(r=>ent.cols.map((c,i)=>cell(c,r[i],i)))),headerRow:1,dv,widths:ent.cols.map(c=>Math.max(14,Math.min(34,c.l.length*1.6+4))),colStyle:cst(ent)};
  const ins=(ent.upd?[[{v:'تعديل تكويد: '+ent.label,t:true}],[],
    ['1) عدّل القيم في ورقة «البيانات» مباشرة ثم احفظ الملف وارفعه من: الاستيراد ← تعديل التكويدات من Excel.'],
    ['2) لا تغيّر عمود «معرّف السجل»: به يتعرف النظام على السجل، فتبقى كل فواتيره وحركاته مرتبطة به حتى لو غيّرت الاسم أو الكود.'],
    ['3) يُحفظ ما تغيّر فقط. حذف صف أو عمود من الملف لا يحذفه من النظام، أما تفريغ خانة فيُفرغ قيمتها.'],
    ['4) الأعمدة المنسدلة تقبل قيم النظام فقط. ونزّل نسخة حديثة قبل كل تعديل حتى لا ترجّع قيمة قديمة فوق تعديل أحدث.'],
    ent.note?[{v:'ملاحظة: '+ent.note,b:true}]:[],[],
    [{v:'العمود',h:true},{v:'يُعدَّل؟',h:true},{v:'النوع',h:true},{v:'ملاحظات / القيم المسموحة',h:true}]]:[[{v:'تعليمات استيراد: '+ent.label,t:true}],[],
    ['1) املأ البيانات في ورقة «البيانات» ابتداءً من الصف الثاني، تحت عناوين الأعمدة.'],
    ['2) الأعمدة ذات العنوان البرتقالي (*) مطلوبة. الأعمدة المنسدلة تقبل قيم النظام فقط (انسخ/اختر من القائمة).'],
    ['3) القوائم مأخوذة من بيانات النظام وقت تنزيل هذا القالب؛ لو أضفت صنفًا/حسابًا/فرعًا جديدًا نزّل القالب مرة أخرى.'],
    ['4) التواريخ: يوم/شهر/سنة أو سنة-شهر-يوم. المبالغ أرقام بدون رموز عملة.'],
    ent.note?[{v:'ملاحظة: '+ent.note,b:true}]:[],[],
    [{v:'العمود',h:true},{v:'مطلوب؟',h:true},{v:'النوع',h:true},{v:'ملاحظات / القيم المسموحة',h:true}]])
    .concat(ent.cols.map(c=>[{v:c.l,b:true},ent.upd?(c.ro||c.k==='_id'?'لا':'نعم'):c.req?'نعم':'لا',TYL[c.t]||'',(c.hint?c.hint+' — ':'')+(c.t==='enum'?(lists[c.list]||[]).join(' / '):(c.t==='ref'?'من قائمة '+c.l+' في ورقة Lists':'')) ]));
  const ml=Math.max(1,...lk.map(k=>(lists[k]||[]).length));
  const lrows=[lk.map(k=>({v:k,b:true}))];
  for(let i=0;i<ml;i++)lrows.push(lk.map(k=>(lists[k]||[])[i]));
  return XL.build([data,{name:'التعليمات',rows:ins,widths:[30,10,22,90]},{name:'Lists',rows:lrows,hidden:true,widths:lk.map(()=>38)}]);
}

/* ---------- الحالة ---------- */
let CV='i_imp';const SV={}; // لكل تاب (استيراد / تعديل تكويدات) خطواته المستقلة
const NEW=()=>({v:CV,step:1,ent:'',file:'',sheets:null,si:0,hr:0,map:{},exact:false,units:[],hash:'',prev:null,force:false,opts:{},id:'',flt:'all',q:'',pg:0,cut:'',ran:false});
let ST=NEW(),META=null,mLoad=0,busy=false,LOG=null;
const useV=v=>{if(ST.v===v||busy)return;SV[ST.v]=ST;CV=v;ST=SV[v]||NEW()},UPV=()=>ST.v==='i_upd',ents=()=>(D.imp&&D.imp.ents)||[],isU=k=>/^upd_/.test(k);
const ent=()=>(META&&META.ents&&META.ents.find(e=>e.key===ST.ent))||null;
MODS.imp={title:'الاستيراد',has:()=>!!(D.user.mods.imp&&D.imp&&D.imp.ents&&D.imp.ents.length),nav:()=>[...(ents().some(k=>!isU(k))?[['i_imp','استيراد من Excel']]:[]),...(ents().some(isU)?[['i_upd','تعديل التكويدات من Excel']]:[]),['i_log','سجل الاستيراد']]};
const CAT=[['البيانات الأساسية',['accounts','items','services','customers','suppliers','employees']],['الأرصدة والقيود',['opn','je']],['فواتير سنوات سابقة',['sinvHist','pinvHist']]];
const INFO={accounts:['acc','دليل الحسابات','الأكواد والمجموعات وحسابات النقدية','acc','c_coa'],items:['inv','الأصناف','المنتجات والخامات ووحداتها وأسعارها','inv','i_items'],services:['list','دليل الخدمات','الخدمات التي تُباع أو تُشترى','sal','s_svc'],customers:['people','العملاء','بيانات التواصل وحدود الائتمان','sal','s_cus'],suppliers:['proc','الموردون','بيانات التواصل والنشاط','proc','p_sup'],employees:['hr','الموظفون','بيانات التعيين والأجور','hr','h_emp'],opn:['db','أرصدة المخزون الافتتاحية','كمية وتكلفة كل صنف في كل مخزن','inv','i_stock'],je:['edit','قيود اليومية','قيود يدوية متعددة الأسطر','acc','c_je'],sinvHist:['sal','فواتير مبيعات سابقة','فواتير مع تحصيلها','sal','s_inv'],pinvHist:['proc','فواتير مشتريات سابقة','فواتير مع سدادها','proc','p_inv']};
/* أنواع التعديل: الأيقونة، الاسم، الوصف، المديول، الشاشة */
const CATU=[['المخازن والإنتاج',['upd_items','upd_warehouses','upd_recipes','upd_oh']],['المبيعات والمشتريات',['upd_customers','upd_suppliers','upd_services','upd_prices','upd_packages']],['الحسابات',['upd_accounts','upd_icats','upd_ccs','upd_branches','upd_banks','upd_assets','upd_accruals']],['الإدارة والموظفون',['upd_employees','upd_depts']]];
Object.assign(INFO,{upd_items:['inv','الأصناف','الكود والاسم والوحدة والنوع والتصنيف والأسعار والحدود','inv','i_items'],upd_warehouses:['db','المخازن','الاسم والموقع والحالة','inv','i_wh'],upd_recipes:['edit','بطاقات المنتجات','الدفعة والهالك والهامش وساعات التشغيل','mfg','m_bom'],upd_oh:['list','المصروفات التشغيلية','القيمة والنوع وطريقة التحميل','mfg','m_pool'],
 upd_customers:['people','العملاء','التواصل وحد الائتمان وقائمة الأسعار','sal','s_cus'],upd_suppliers:['proc','الموردون','التواصل والنشاط والرقم الضريبي','proc','p_sup'],upd_services:['list','الخدمات','الاسم والوحدة والسعر والحسابات','sal','s_svc'],upd_prices:['sal','أسعار القوائم','سعر كل صنف في كل قائمة أسعار','sal','s_pl'],upd_packages:['list','باقات المنيو','الاسم والسعر وحساب الإيراد','sal','s_pkg'],
 upd_accounts:['acc','دليل الحسابات','الكود والاسم والمجموعة والحساب الرئيسي','acc','c_coa'],upd_icats:['list','تصنيفات الأصناف','الاسم وحسابات الإيراد والمصروف','acc','c_icat'],upd_ccs:['acc','مراكز التكلفة','الكود والاسم والمركز الأب','acc','c_cc'],upd_branches:['db','الفروع','الكود والاسم والفترة ومركز التكلفة','acc','c_prj'],upd_banks:['acc','الخزائن والبنوك','بيانات الحساب البنكي والمسؤول','acc','c_bk'],upd_assets:['db','الأصول الثابتة','البيانات والمكان والمسؤول','acc','c_fa'],upd_accruals:['edit','أكواد الاستحقاقات','الاسم وحساب المصروف','acc','c_per'],
 upd_employees:['hr','الموظفون','بيانات التعيين والتواصل والأجور','hr','h_emp'],upd_depts:['people','الإدارات','الكود والاسم والمسؤول','adm','a_dept']});
const inf=k=>INFO[k]||['imp',k,'','',''];
(window.GHB=window.GHB||[]).push({on:()=>false,get:()=>META,fetch:()=>null,set:()=>{},clear:()=>{if(META)META._t=0;LOG=null}});
async function meta(){if(!META||META._t<Date.now()-60000){const j=await api('impMeta');META=j;META._t=Date.now()}return META}
const VW=['i_imp','i_upd','i_log'],rr=()=>{if(VW.includes(view)&&!(window.UX&&UX.home))render()};
const cnt=n=>ent().group?(n===1?'مستند واحد':n+' مستند'):(n===1?'صف واحد':n+' صف');
const rowsOf=u=>u.rows.length>1?u.rows[0]._r+'–'+u.rows[u.rows.length-1]._r:u.rows[0]._r;
const chunks=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
const toIso=v=>{if(typeof v==='number')return v>20000&&v<80000?new Date(Date.UTC(1899,11,30)+Math.floor(v)*864e5).toISOString().slice(0,10):'';const t=String(v||'').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).trim(),p=(y,m,d)=>{const x=new Date(Date.UTC(+y,+m-1,+d));return x.getUTCMonth()===+m-1&&x.getUTCDate()===+d?x.toISOString().slice(0,10):''};let m;if((m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t)))return p(m[1],m[2],m[3]);if((m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(t)))return p(m[3],m[2],m[1]);return''};
const show=(c,v)=>{if(blankV(v))return'';if(c.t==='date'){const d=toIso(v);return d?d.split('-').reverse().join('/'):String(v)}if(typeof v==='number')return c.t==='num'?q3(v):String(v);const s=String(v);return c.t==='ref'&&s.includes(' · ')?s.split(' · ').slice(1).join(' · '):s};

/* ---------- الواجهة ---------- */
const STEPS=['نوع البيانات','الملف','مطابقة الأعمدة','المراجعة','النتيجة'],STEPU=['نوع التكويد','التنزيل والرفع','الأعمدة','مراجعة التغييرات','النتيجة'];
const stepper=()=>`<ol class="stp" aria-label="خطوات الاستيراد">${(UPV()?STEPU:STEPS).map((t,i)=>{const n=i+1,done=n<ST.step,can=done&&!ST.ran;return `<li class="${n===ST.step?'cur':done?'ok':''}"${n===ST.step?' aria-current="step"':''}>${can?`<button type="button" data-a="impStep" data-i="${n}">`:'<span>'}<i>${done?svg('check',14):n}</i><b>${t}</b>${can?'</button>':'</span>'}</li>`}).join('')}</ol>`;
V.i_imp=()=>{useV('i_imp');return wiz()};V.i_upd=()=>{useV('i_upd');return wiz()};
const wiz=()=>{
  if(!META&&!mLoad){mLoad=1;meta().then(()=>{mLoad=0;rr()}).catch(e=>{mLoad=0;toast(e.message,1)})}
  const e=ent();if(ST.step>1&&META&&!e)ST=NEW();
  return `<div class="tb"><h2>${ST.step>1&&e?(UPV()?'تعديل ':'استيراد ')+esc(inf(e.key)[1]):UPV()?'تعديل التكويدات من Excel':'استيراد من Excel'}</h2>${ST.step>1?'<button type="button" class="b o" data-a="impNew">بدء من جديد</button>':''}</div>${stepper()}${!META&&ST.step>1?'<div class="box ldbx"><span>جارٍ التحميل…</span></div>':[S1,S2,S3,S4,S5][ST.step-1]()}`};
/* 1 */
const S1=()=>{const ks=ents();return (UPV()?CATU:CAT).map(([g,L])=>{const K=L.filter(k=>ks.includes(k));return K.length?`<section class="hb-g"><h3>${g}</h3><div class="hb-c">${K.map(k=>{const f=inf(k);return `<button type="button" class="hbi" data-a="impPick" data-i="${k}"><i>${svg(f[0],22)}</i><span><b>${esc(f[1])}</b><small>${esc(f[2])}</small></span></button>`}).join('')}</div></section>`:''}).join('')+(UPV()?'<p class="mu">نزّل الدليل ببياناته الحالية، عدّل ما تريد في إكسل، ثم ارفعه. الفواتير والحركات المسجلة تبقى مرتبطة بنفس السجلات، ويُحفظ ما تغيّر فقط.</p>':'<p class="mu">عند تشغيل النظام لأول مرة استورد بنفس هذا الترتيب: البيانات الأساسية ثم الأرصدة ثم الفواتير السابقة.</p>')};
/* 2 */
const optH=e=>e.opts.length?`<div class="imo"><h4>خيارات الحفظ</h4>${e.opts.map(o=>`<label class="chk"><input type="checkbox" data-io="${esc(o.k)}"${ST.opts[o.k]?' checked':''}> ${esc(o.l)}</label>`).join('')}</div>`:'';
const S2U=()=>{const e=ent(),E=e.cols.filter(c=>!c.ro&&c.k!=='_id');return `<div class="im2"><section class="box"><h3>1. نزّل البيانات الحالية</h3><p>ملف إكسل فيه كل ${esc(inf(e.key)[1])} بكل معايير التكويد، وقوائم منسدلة من النظام.</p>
  <button type="button" class="b g" data-a="impXp">تنزيل ملف التعديل</button>
  <ul class="iml" style="margin-top:14px"><li>لا تغيّر عمود «معرّف السجل»؛ به تبقى الحركات مرتبطة بالسجل حتى لو تغيّر الاسم أو الكود.</li><li>حذف صف أو عمود من الملف لا يحذفه من النظام، أما تفريغ خانة فيُفرغ قيمتها.</li>${e.note?`<li>${esc(e.note)}</li>`:''}</ul>
  <details class="imd"><summary>المعايير القابلة للتعديل (${E.length})</summary><dl class="imc">${E.map(c=>`<div><dt>${esc(c.l)}</dt><dd>${esc(TYL[c.t]||'')}${c.hint?'، '+esc(c.hint):''}</dd></div>`).join('')}</dl></details></section>
  <section class="box"><h3>2. ارفع الملف بعد التعديل</h3>
  <label class="drz imz" for="impF">${svg('imp',26)}<span><b>اختر الملف المعدَّل</b><small>أو اسحبه هنا. ستراجع التغييرات قبل الحفظ.</small></span><input type="file" id="impF" accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain" hidden></label>${optH(e)}</section></div>`};
const S2=()=>{const e=ent();if(e.upd)return S2U();return `<div class="im2"><section class="box"><h3>ارفع الملف</h3>
  <label class="drz imz" for="impF">${svg('imp',26)}<span><b>اختر ملف Excel أو CSV</b><small>أو اسحبه هنا. حتى ${META.max.toLocaleString('en-US')} صف و8 ميجا.</small></span><input type="file" id="impF" accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain" hidden></label>
  <details class="imd"><summary>لصق البيانات بدل الرفع</summary><textarea id="impP" rows="5" placeholder="انسخ الجدول من Excel أو Google Sheets مع صف العناوين والصقه هنا"></textarea><button type="button" class="b o" data-a="impPaste">متابعة بالبيانات الملصوقة</button></details>
  ${optH(e)}</section>
  <section class="box"><h3>القالب الجاهز</h3><p>${esc(e.note||'')}</p><p class="mu">القالب فيه قوائم منسدلة من بيانات النظام الحالية. ولو عندك ملف جاهز من نظام آخر ارفعه كما هو وطابق أعمدته في الخطوة التالية.</p>
  <button type="button" class="b o" data-a="impTpl">تنزيل القالب</button>
  <details class="imd"><summary>الأعمدة (${e.cols.length})، المطلوب منها ${e.cols.filter(c=>c.req).length}</summary><dl class="imc">${e.cols.map(c=>`<div><dt>${esc(c.l)}${c.req?'<em>مطلوب</em>':''}</dt><dd>${esc(TYL[c.t]||'')}${c.hint?'، '+esc(c.hint):''}</dd></div>`).join('')}</dl></details></section></div>`};
/* 3 */
const cur=()=>ST.sheets[ST.si],hdr=()=>cur().rows[ST.hr]||[];
const sample=i=>{const o=[];for(let r=ST.hr+1;r<cur().rows.length&&o.length<3;r++){const v=(cur().rows[r]||[])[i];if(!blankV(v))o.push(v)}return o};
const S3=()=>{const e=ent(),H=hdr(),V0=visSheets(ST.sheets),used=new Set(Object.values(ST.map)),W=Math.max(...cur().rows.slice(ST.hr,ST.hr+20).map(r=>r.length),0),ix=[...Array(W).keys()].filter(i=>!blankV(H[i])||sample(i).length),miss=e.cols.filter(c=>c.req&&ST.map[c.k]===undefined),un=ix.filter(i=>!used.has(i)&&!blankV(H[i])&&nH(H[i])!==nH('سبب الرفض')),nm=i=>blankV(H[i])?'عمود '+(i+1):String(H[i]);
  return `<section class="box"><div class="imh"><div><label for="impSh">الورقة</label><select id="impSh"${V0.length<2?' disabled':''}>${(V0.length?V0:[cur()]).map(s=>`<option value="${ST.sheets.indexOf(s)}"${s===cur()?' selected':''}>${esc(s.name)}</option>`).join('')}</select></div><div><label for="impHr">صف العناوين</label><select id="impHr">${cur().rows.slice(0,15).map((r,i)=>[r,i]).filter(([r])=>r.some(x=>!blankV(x))).map(([r,i])=>`<option value="${i}"${i===ST.hr?' selected':''}>${esc((i+1)+': '+r.filter(x=>!blankV(x)).slice(0,4).join('، ').slice(0,60))}</option>`).join('')}</select></div></div>
  <p class="mu">${e.upd?'العمود غير الموجود في الملف يبقى كما هو في النظام. ':''}طوبقت ${e.cols.length-e.cols.filter(c=>ST.map[c.k]===undefined).length} من ${e.cols.length} تلقائيًا. راجعها وعدّل ما يلزم، وسيتذكرها النظام للملفات القادمة.</p>
  <div class="imm">${e.cols.map(c=>{const i=ST.map[c.k],s=i===undefined?[]:sample(i);return `<div class="imr${c.req&&i===undefined?' bad':i!==undefined?' ok':''}"><div class="imr-l"><b>${esc(c.l)}</b><small>${c.req?'مطلوب، ':''}${esc(TYL[c.t]||'')}</small></div><span class="imr-a">${svg('chev',15)}</span><select data-im="${esc(c.k)}" aria-label="عمود الملف المقابل لـ ${esc(c.l)}"><option value="">${c.req?'— اختر العمود —':'— غير موجود في الملف —'}</option>${ix.map(j=>`<option value="${j}"${j===i?' selected':''}>${esc(nm(j))}</option>`).join('')}</select><small class="imr-s">${s.map(v=>esc(show(c,v).slice(0,26))).join('، ')||'—'}</small></div>`}).join('')}</div>
  ${un.length?`<p class="mu">أعمدة في الملف لن تُستورد: ${un.map(i=>esc(nm(i))).join('، ')}</p>`:''}</section>
  <div class="sg-bar"><span>${miss.length?'حدّد: '+esc(miss.map(c=>c.l).join('، ')):'كل الأعمدة المطلوبة محددة'}</span><button type="button" class="b o" data-a="impStep" data-i="2">رجوع</button><button type="button" class="b g" data-a="impChk"${miss.length?' disabled':''}>فحص البيانات</button></div>`};
/* 4 */
const SN={ok:'سليم',bad:'يحتاج تصحيح',was:'محفوظ من قبل',skip:'مستبعد',done:'تم الحفظ',same:'بدون تغيير',fail:'رُفض',unsure:'غير مؤكد'},isBad=u=>u.st==='bad'||u.st==='fail';
const cn=()=>{const c={ok:0,bad:0,was:0,skip:0,done:0,unsure:0,same:0};ST.units.forEach(u=>{c[u.st==='fail'?'bad':u.st]++});return c};
const unk=()=>{const e=ent(),o={};ST.units.filter(isBad).forEach(u=>(u.errs||[]).forEach(x=>{const c=e.cols.find(z=>z.k===x.k);if(!c||!c.list||c.t==='yn')return;const w=u.rows.find(r=>r._r===x.r)||u.rows[0],v=w[x.k];if(blankV(v))return;const k=x.k+'|'+v;(o[k]=o[k]||{c,v,n:0}).n++}));return Object.values(o).sort((a,b)=>b.n-a.n)};
const pcols=()=>{const e=ent();if(e.upd){const h=['plName','code','name'].map(k=>e.cols.find(c=>c.k===k)).filter(c=>c&&ST.units.some(u=>!blankV(u.rows[0][c.k])));return h.length?h:e.cols.filter(c=>c.k==='_id')}const M=e.cols.filter(c=>ST.units.some(u=>u.rows.some(r=>!blankV(r[c.k]))));return M.filter(c=>c.req).concat(M.filter(c=>!c.req)).slice(0,5)};
const chgH=m=>esc(m||'').split('، ').map(x=>`<span class="imch">${x}</span>`).join('');
const S4=()=>{const e=ent(),c=cn(),U=unk(),T=[['all','الكل',ST.units.length],['ok',e.upd?'سيتغير':'سليم',c.ok],['bad','يحتاج تصحيح',c.bad],['was','محفوظ من قبل',c.was],['skip','مستبعد',c.skip],['same','بدون تغيير',c.same],['done','تم الحفظ',c.done]].filter(x=>x[0]==='all'||x[2]);if(!T.some(x=>x[0]===ST.flt))ST.flt='all';
  let L=ST.units.filter(u=>ST.flt==='all'||u.st===ST.flt||(ST.flt==='bad'&&isBad(u)));if(ST.q){const q=nH(ST.q);L=L.filter(u=>nH(u.rows.map(r=>e.cols.map(z=>show(z,r[z.k])).join(' ')).join(' ')+' '+(u.msg||'')).includes(q))}
  if(ST.flt==='all')L=L.slice().sort((a,b)=>isBad(b)-isBad(a));const P=50,pn=Math.max(1,Math.ceil(L.length/P));ST.pg=Math.min(ST.pg,pn-1);const C=pcols(),er=(u,k)=>(u.errs||[]).some(x=>x.k===k);
  return `<div class="cards imk"><div class="card"><small>${e.group?'المستندات':'الصفوف'}</small><h2>${ST.units.length}</h2></div><div class="card"><small>${e.upd?'سيتغير':'جاهز للاستيراد'}</small><h2>${c.ok}</h2></div><div class="card"><small>يحتاج تصحيح</small><h2>${c.bad}</h2></div></div>
  ${ST.prev?`<div class="box imw"><p><b>هذا الملف استُورد من قبل</b> يوم ${esc(String(ST.prev.at).slice(0,10).split('-').reverse().join('/'))} بواسطة ${esc(ST.prev.byName)}، وحُفظ منه ${ST.prev.ok} صف. ${ST.prev.saved?'الصفوف المحفوظة لن تتكرر.':''}</p><label class="chk"><input type="checkbox" id="impFo"${ST.force?' checked':''}> استيراد الصفوف المحفوظة مرة أخرى</label></div>`:''}
  ${U.length?`<section class="box"><h3>قيم غير موجودة في النظام</h3><p class="mu">اختر المقابل مرة واحدة ويُطبَّق على كل الصفوف.</p><div class="imm">${U.slice(0,20).map((x,i)=>`<div class="imr bad"><div class="imr-l"><b>${esc(String(x.v))}</b><small>${esc(x.c.l)}، ${x.n} صف</small></div><span class="imr-a">${svg('chev',15)}</span><select data-iv="${i}" aria-label="المقابل لـ ${esc(String(x.v))}"><option value="">— اختر من النظام —</option>${x.c.req?'':'<option value="__0">اتركها فارغة</option>'}${(META.lists[x.c.list]||[]).map(v=>`<option>${esc(v)}</option>`).join('')}</select></div>`).join('')}</div>${U.length>20?`<p class="mu">و${U.length-20} قيمة أخرى تظهر بعد تطبيق هذه.</p>`:''}<button type="button" class="b" data-a="impVals">تطبيق وإعادة الفحص</button></section>`:''}
  <section class="box"><div class="imf"><div class="fchips">${T.map(([k,t,n])=>`<button type="button" data-a="impFlt" data-i="${k}" class="${k===ST.flt?'on':''}">${t} (${n})</button>`).join('')}</div><input type="search" id="impQ" placeholder="بحث في الصفوف" value="${esc(ST.q)}" autocomplete="off">${c.bad?'<button type="button" class="b s o" data-a="impErr">تنزيل المرفوض</button>':''}</div>
  <div class="imt" data-nodf>${tbl(['الصف','الحالة'].concat(C.map(z=>esc(z.l)),[e.upd?'التغيير (القديم ← الجديد)':'الملاحظة','']),L.slice(ST.pg*P,ST.pg*P+P).map(u=>{const i=ST.units.indexOf(u),r=u.rows[0];return[rowsOf(u)+(u.rows.length>1?` <small class="mu">(${u.rows.length} أسطر)</small>`:''),st(SN[u.st])].concat(C.map(z=>er(u,z.k)?`<span class="ime">${esc(show(z,r[z.k]))||'فارغ'}</span>`:esc(show(z,r[z.k])))).concat([u.st==='ok'?(e.upd?chgH(u.msg):''):esc(u.st==='same'?'':u.msg||''),['done','was','unsure','same'].includes(u.st)?'':(u.st==='skip'?btn('impSkip',i,'إرجاع','o'):btn('impEd',i,isBad(u)?'تصحيح':'تعديل','o')+btn('impSkip',i,'استبعاد','o'))])}))}</div>
  ${pn>1?`<div class="pgr"><span class="mu">${L.length} نتيجة</span><button type="button" class="b s o" data-a="impPg" data-i="-1"${ST.pg?'':' disabled'}>السابق</button><b>${ST.pg+1} / ${pn}</b><button type="button" class="b s o" data-a="impPg" data-i="1"${ST.pg<pn-1?'':' disabled'}>التالي</button></div>`:''}</section>
  <div class="sg-bar"><span>${c.ok?(c.bad?`يُحفظ السليم فقط، ويبقى ${c.bad} للتصحيح`:e.upd?`${cnt(c.ok)} سيتغير، والباقي كما هو`:'كل البيانات جاهزة'):e.upd&&!c.bad?'الملف مطابق للبيانات الحالية؛ لا يوجد ما يُحفظ':'لا يوجد ما يُستورد بعد'}</span>${ST.ran?'<button type="button" class="b o" data-a="impStep" data-i="5">رجوع للنتيجة</button>':'<button type="button" class="b o" data-a="impStep" data-i="3">رجوع</button>'}<button type="button" class="b g" data-a="impGo"${c.ok?'':' disabled'}>${e.upd?'حفظ التعديلات':'استيراد'} ${c.ok||''}</button></div>`};
/* 5 */
const S5=()=>{const e=ent(),c=cn(),f=inf(e.key),done=ST.units.filter(u=>u.st==='done'),can=f[3]&&MODS[f[3]]&&MODS[f[3]].has()&&MODS[f[3]].nav().some(n=>n[0]===f[4]);
  return `<div class="cards imk"><div class="card"><small>تم حفظه</small><h2>${c.done}</h2></div><div class="card"><small>يحتاج تصحيح</small><h2>${c.bad}</h2></div>${c.was?`<div class="card"><small>كان محفوظًا من قبل</small><h2>${c.was}</h2></div>`:''}</div>
  ${c.unsure?`<div class="box imw"><p><b>انقطع الاتصال قبل اكتمال الحفظ.</b> بقي ${cnt(c.unsure)} لم يصل تأكيدها. اضغط «استكمال»: ما حُفظ فعلًا لن يتكرر.</p><button type="button" class="b g" data-a="impCont">استكمال</button></div>`:''}
  ${c.bad?`<div class="box"><h3>${cnt(c.bad)} لم تُحفظ</h3><ul class="iml">${ST.units.filter(isBad).slice(0,8).map(u=>`<li><b>الصف ${rowsOf(u)}</b> ${esc(u.msg)}</li>`).join('')}</ul>${c.bad>8?`<p class="mu">و${c.bad-8} أخرى.</p>`:''}<button type="button" class="b" data-a="impFixB">تصحيحها هنا</button> <button type="button" class="b o" data-a="impErr">تنزيلها في ملف Excel</button></div>`:''}
  ${e.upd&&c.same?`<p class="mu">${cnt(c.same)} بدون تغيير، بقيت كما هي.</p>`:''}
  ${done.length?`<div class="box"><h3>المحفوظ</h3>${tbl(['الصف','البيان','الرقم في النظام',e.upd?'التغيير (القديم ← الجديد)':'ملاحظة'],done.slice(0,200).map(u=>[rowsOf(u),esc(pcols().slice(0,2).map(z=>show(z,u.rows[0][z.k])).filter(Boolean).join('، ')),esc(u.ref||''),esc((u.msg||'').replace(/^تم( — )?/,''))]))}${done.length>200?`<p class="mu">يعرض أول 200 من ${done.length}.</p>`:''}</div>`:''}
  <div class="imn">${can?`<button type="button" class="b" data-a="impOpen">فتح ${esc(tl0(f[4]))}</button>`:''}<button type="button" class="b o" data-a="impAgain">ملف آخر من نفس النوع</button><button type="button" class="b o" data-a="impNew">نوع بيانات آخر</button></div>`};
const tl0=k=>{for(const m in TABL){const t=TABL[m][1].find(x=>x[0]===k);if(t)return t[1]}return'الشاشة'};

/* ---------- الإجراءات ---------- */
const top=()=>scrollTo(0,0);
A.impPick=async k=>{if(busy)return;const s=NEW();s.ent=k;s.step=2;ST=s;try{await meta()}catch(e){ST=NEW();toast(e.message,1)}rr();top()};
A.impNew=()=>{if(busy)return;if(ST.step>2&&!ST.ran&&ST.units.length&&!confirm('ترك الملف الحالي والبدء من جديد؟'))return;ST=NEW();rr();top()};
A.impAgain=()=>{const k=ST.ent,o=ST.opts;ST=NEW();ST.ent=k;ST.opts=o;ST.step=2;rr();top()};
A.impStep=n=>{n=+n;if(busy)return;if(n===1){A.impNew();return}if(n===3&&!ST.sheets)return;ST.step=n;rr();top()};
A.impOpen=()=>{const f=inf(ST.ent);navTo(f[3],f[4])};
A.impXp=()=>work('جارٍ تجهيز الملف',async()=>{const m=await meta(),e=ent(),j=await api('mstExport',{ent:e.key});if(!j.rows.length&&!e.opts.length)throw new Error('لا توجد سجلات للتصدير');
  XL.download('تعديل '+inf(e.key)[1]+' - '+today(),buildTemplate({...e,cols:j.cols,note:j.note},j.lists,j.rows));toast('تم تنزيل '+j.rows.length+' سجل'+(j.more?'. الحد الأقصى '+m.max+' سجل في الملف، وبقي '+j.more:''),!!j.more)});
A.mstGo=k=>{if(busy)return;if(!navTo('imp','i_upd')){toast('شاشة تعديل التكويدات غير متاحة لحسابك',1);return}useV('i_upd');A.impPick(k)};
A.impTpl=async()=>{try{const m=await meta(),e=ent();XL.download('قالب استيراد - '+inf(e.key)[1],buildTemplate(e,m.lists));toast('تم تجهيز القالب')}catch(x){toast(x.message,1)}};
A.impFlt=k=>{ST.flt=k;ST.pg=0;rr()};A.impPg=d=>{ST.pg+=+d;rr()};
A.impSkip=i=>{const u=ST.units[+i];if(u.st==='skip'){u.st=u.was0||'bad'}else{u.was0=u.st;u.st='skip'}rr()};
const intake=async(name,buf,sheets)=>{const e=ent(),sh=pickSheet(sheets);if(!sh||!sh.rows.some(r=>r.some(x=>!blankV(x))))throw new Error('الملف فارغ');
  const o=ST.opts;if(e.upd){const t=sheets.find(s=>s.name==='التعليمات'),h=t&&t.rows[0]&&String(t.rows[0][0]||''),was=h&&h.startsWith('تعديل تكويد: ')?h.slice(13).trim():'';if(was&&was!==e.label)throw new Error('هذا ملف تعديل «'+was+'»، والشاشة مفتوحة على «'+e.label+'». ارجع واختر النوع الصحيح.')}
  if(e.upd&&!autoMap(e,sh.rows[findHead(e,sh.rows)]||[]).exact)throw new Error('هذا ليس ملف تعديل '+inf(e.key)[1]+': عمود «معرّف السجل» غير موجود. نزّل ملف التعديل من هنا وعدّل فيه.');
  ST=Object.assign(NEW(),{ent:e.key,opts:o,step:2,file:name,sheets,si:sheets.indexOf(sh),hash:await sha(buf,'|'+e.key)});ST.hr=findHead(e,sh.rows);const m=autoMap(e,sh.rows[ST.hr]||[]);ST.map=m.m;ST.step=3;if(m.exact){try{await check()}catch(x){ST.step=2;ST.sheets=null;throw x}}};
const work=async(t,fn)=>{if(busy)return;busy=true;const H=ldrHold(t);try{await fn(H)}catch(x){toast(x.message||'تعذّر إكمال العملية',1)}H.end();busy=false;rr()};
const onFile=inp=>{const f=inp.files&&inp.files[0];if(!f)return;work('جارٍ قراءة الملف',async()=>{await meta();if(/\.xls$/i.test(f.name))throw new Error('صيغة xls القديمة غير مدعومة. افتح الملف واحفظه بصيغة xlsx ثم ارفعه.');if(f.size>8*1024*1024)throw new Error('الملف أكبر من 8 ميجا');const r=await readFile(f);await intake(f.name,r.buf,r.sheets);top()})};
A.impPaste=()=>{const t=($('#impP')||{}).value||'';if(!t.trim()){toast('الصق البيانات أولًا',1);return}work('جارٍ قراءة البيانات',async()=>{await meta();await intake('بيانات ملصوقة',new TextEncoder().encode(t).buffer,parseCsv(t));top()})};
/* فحص في الخادم على دفعات */
/* ملف التعديل: الصفوف المطابقة تمامًا للبيانات الحالية تُعرف من طلب واحد، فلا يُفحص في الخادم إلا ما تغيّر */
const nT=v=>String(v==null?'':v).replace(/\s+/g,' ').trim(),eqV=(c,a,b)=>{if(blankV(a)&&blankV(b))return true;if(blankV(a)||blankV(b))return false;if(c.t==='date'){const x=toIso(a);return!!x&&x===toIso(b)}if(c.t==='num'||c.t==='int')return typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<1e-9;return nT(a)===nT(b)};
async function preSame(L){const e=ent(),j=await api('mstExport',{ent:e.key}),ii=j.cols.findIndex(c=>c.k==='_id'),by={};j.rows.forEach(r=>{by[String(r[ii])]=r});
  L.forEach(u=>{const o=u.rows[0],r=by[nT(o._id)];if(!r)return;if(j.cols.every((c,i)=>c.ro||o[c.k]===undefined||eqV(c,o[c.k],r[i]))){u.st='same';u.msg='';u.errs=[]}})}
async function checkU(L,H){const e=ent();let n=0;for(const ch of chunks(L,40)){if(H)H.set(n,L.length,'جارٍ فحص الصفوف');const j=await api('impCheck',{ent:e.key,units:ch.map(u=>({rows:u.rows})),opts:ST.opts});j.results.forEach((r,i)=>{const u=ch[i];u.st=r.same?'same':r.ok?'ok':'bad';u.msg=r.msg;u.errs=r.errs||[]});n+=ch.length}if(H)H.set(L.length,L.length)}
const range=t=>{const s=new Set();String(t||'').split(',').forEach(p=>{const m=/^(\d+)(?:-(\d+))?$/.exec(p);if(m)for(let i=+m[1];i<=+(m[2]||m[1]);i++)s.add(i)});return s};
const markPrev=()=>{const s=ST.prev&&!ST.force?range(ST.prev.saved):new Set();ST.units.forEach(u=>{const w=u.rows.every(r=>s.has(r._r));if(w&&u.st!=='done'){u.st0=u.st;u.st='was';u.msg=''}else if(!w&&u.st==='was')u.st=u.st0||'ok'})};
async function check(H){const e=ent(),p=toUnits(e,cur(),META.max,ST.map,ST.hr);const pr=e.upd?{}:await api('impPrev',{ent:e.key,hash:ST.hash});ST.prev=pr.prev||null;ST.units=p.units;ST.id='';ST.flt='all';ST.pg=0;ST.q='';
  p.units.forEach(u=>{if(u.pre&&!(ST.opts.dupOk&&/^الاسم/.test(u.pre))){u.st='bad';u.msg=u.pre}});if(e.upd)await preSame(p.units.filter(u=>!u.st));await checkU(p.units.filter(u=>!u.st),H);markPrev();ST.step=4;const c=cn();if(c.bad&&!c.ok)ST.flt='bad';else if(e.upd&&c.ok&&!c.bad)ST.flt='ok'}
A.impChk=()=>work('جارٍ فحص البيانات',async H=>{const e=ent(),m={};Object.entries(ST.map).forEach(([k,i])=>{if(!blankV(hdr()[i]))m[k]=nH(hdr()[i])});memSet(e.key,m);await check(H);top()});
/* مطابقة القيم */
A.impVals=()=>{const U=unk(),ch=[];$$('[data-iv]').forEach(s=>{if(s.value!=='')ch.push([U[+s.dataset.iv],s.value==='__0'?'':s.value])});if(!ch.length){toast('اختر مقابلًا لقيمة واحدة على الأقل',1);return}
  work('جارٍ إعادة الفحص',async H=>{const T=new Set();ST.units.forEach(u=>{if(['done','was','unsure','same'].includes(u.st))return;u.rows.forEach(r=>ch.forEach(([x,v])=>{if(r[x.c.k]===x.v){r[x.c.k]=v;T.add(u)}}))});await checkU([...T],H);markPrev()})};
/* تصحيح صف أو مستند */
A.impEd=i=>{const u=ST.units[+i],e=ent();if(!u)return;const er=(r,k)=>(u.errs||[]).filter(x=>x.k===k&&(x.r===r._r||u.rows.length===1)).map(x=>x.m.replace(/^[^:]*: /,'')).join('، ');
  const F=(r,j,c)=>{const v=r[c.k],n='r'+j+'_'+c.k,b=er(r,c.k),L=META.lists[c.list]||[],lb=`<label>${esc(c.l)}${c.req?' *':''}</label>`,h=b?`<small class="ime-t">${esc(b)}</small>`:'',bad=b?' class="ime-i"':'';let x;
   if(c.t==='yn'||(c.list&&!c.free)){const S0=c.t==='yn'?['نعم','لا']:L,sv=blankV(v)?'':String(v),hit=S0.find(z=>z===sv)||(c.t==='ref'?S0.find(z=>z.split(' · ')[0].toLowerCase()===sv.toLowerCase()||nH(z.split(' · ').slice(1).join(' '))===nH(sv)):S0.find(z=>nH(z)===nH(sv)));x=`<select name="${n}"${bad}><option value="">—</option>${sv&&!hit?`<option value="${esc(sv)}" selected>${esc(sv)} (غير موجود)</option>`:''}${S0.map(z=>`<option${z===hit?' selected':''}>${esc(z)}</option>`).join('')}</select>`}
   else if(c.t==='date'&&(blankV(v)||toIso(v)))x=`<input type="date" name="${n}" value="${toIso(v)}"${bad}>`;
   else x=`<input name="${n}" value="${esc(blankV(v)?'':String(v))}"${c.t==='num'||c.t==='int'?' inputmode="decimal"':''}${bad}>`;
   return `<div>${lb}${x}${h}</div>`};
  const G=e.group&&u.rows.length>0,S0=u.rows.slice(0,40);
  mdl((G?'المستند في الصفوف ':'الصف ')+rowsOf(u),`${u.msg&&isBad(u)?`<p class="full pc-note warn">${esc(u.msg)}</p>`:''}${S0.map((r,j)=>(G?`<h4 class="full imeh">الصف ${r._r}</h4>`:'')+e.cols.map(c=>F(r,j,c)).join('')).join('')}`,async()=>{const o=rd();S0.forEach((r,j)=>e.cols.forEach(c=>{const v=o['r'+j+'_'+c.k];if(v===undefined)return;const old=r[c.k];if(c.t==='date'&&typeof old==='number'&&toIso(old)===v)return;if(typeof old==='number'&&String(old)===v)return;r[c.k]=v}));
   try{await checkU([u]);delete u.pre;markPrev()}catch(x){toast(x.message,1);return false}if(isBad(u)){toast(u.msg,1);dlg.close();rr();A.impEd(i);return false}toast('الصف سليم الآن');rr()},'حفظ وفحص')};
/* الحفظ */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// api تعيد المحاولة وحدها عند ضعف الشبكة. لو وصل الطلب وضاع رده (dup) نسأل الخادم مرة أخرى: الصفوف المحفوظة تعود «محفوظة» ولا تتكرر
async function callRetry(a,d){for(let i=0;;i++){try{const j=await api(a,d,newRid());if(j.results)return j;if(i>3)throw new Error('لم يصل رد الخادم')}catch(x){if(i>0||!/اتصال|الشبكة|رد الخادم|مشغول|Lock/i.test(x.message))throw x;await sleep(3000)}}}
const save=L=>work('جارٍ حفظ الاستيراد',async H=>{const e=ent(),nr=a=>a.reduce((s,u)=>s+u.rows.length,0);ST.cut='';
  if(!ST.id)ST.id=(await api('impBegin',{ent:e.key,hash:ST.hash,file:ST.file,total:nr(ST.units),force:ST.force})).id;
  let n=0;L.forEach(u=>{u.st='unsure'});ST.ran=true;
  for(const ch of chunks(L,10)){H.set(n,L.length,ent().upd?'جارٍ حفظ التعديلات':'جارٍ حفظ الاستيراد');let j;try{j=await callRetry('impRun',{id:ST.id,ent:e.key,units:ch.map(u=>({rows:u.rows})),opts:ST.opts})}catch(x){ST.cut=x.message;break}
    j.results.forEach((r,i)=>{const u=ch[i];u.st=r.ok?'done':'fail';u.msg=r.was?'':r.msg;u.ref=r.ref||'';u.errs=r.errs||[]});n+=ch.length;H.set(n,L.length)}
  const c=cn(),bad=ST.units.filter(u=>isBad(u)||u.st==='unsure');
  try{await api('impEnd',{id:ST.id,ok:nr(ST.units.filter(u=>u.st==='done')),fail:nr(bad),det:bad.slice(0,300).map(u=>[String(rowsOf(u)),u.st==='unsure'?'غير مؤكد: انقطع الاتصال':u.msg])})}catch(x){}
  LOG=null;ST.step=5;H.set(L.length,L.length,'جارٍ تحديث البيانات');try{await load(1)}catch(x){}META&&(META._t=0);top();toast(ST.cut?'انقطع الاتصال قبل اكتمال الحفظ':c.done+' تم حفظها'+(c.bad?'، و'+c.bad+' تحتاج تصحيح':''),!!ST.cut)});
A.impGo=()=>{const L=ST.units.filter(u=>u.st==='ok');if(!L.length)return;if(ST.prev&&ST.prev.old&&!ST.force&&!ST.id){toast('هذا الملف استُورد بالكامل من قبل. فعّل «استيراد الصفوف المحفوظة مرة أخرى» لو متأكد.',1);return}if(confirm(ent().upd?'حفظ التعديلات على '+cnt(L.length)+'؟':'حفظ '+cnt(L.length)+' في النظام؟'))save(L)};
A.impCont=()=>save(ST.units.filter(u=>u.st==='unsure'));
A.impFixB=()=>{ST.step=4;ST.flt='bad';ST.pg=0;rr();top()};
A.impErr=()=>{const e=ent(),R=[e.cols.map(c=>({v:c.l+(c.req?' *':''),s:c.req?7:1})).concat([{v:'سبب الرفض',s:1}])];ST.units.filter(isBad).forEach(u=>u.rows.forEach(r=>R.push(e.cols.map(k=>blankV(r[k.k])?null:r[k.k]).concat([u.msg]))));
  XL.download('مرفوض - '+inf(e.key)[1],XL.build([{name:'البيانات',rows:R,headerRow:1,widths:e.cols.map(()=>20).concat([60]),colStyle:cst(e)}]))};
document.addEventListener('change',ev=>{const x=ev.target;if(!x||!['i_imp','i_upd'].includes(view))return;
  if(x.id==='impF'){onFile(x);return}
  if(x.dataset.io)ST.opts[x.dataset.io]=x.checked;
  if(x.id==='impSh'||x.id==='impHr'){const e=ent();if(x.id==='impSh'){ST.si=+x.value;ST.hr=findHead(e,cur().rows)}else ST.hr=+x.value;ST.map=autoMap(e,hdr()).m;rr()}
  if(x.dataset.im){const k=x.dataset.im;if(x.value==='')delete ST.map[k];else{const v=+x.value;Object.keys(ST.map).forEach(z=>{if(ST.map[z]===v)delete ST.map[z]});ST.map[k]=v}const y=scrollY;rr();scrollTo(0,y)}
  if(x.id==='impFo'){ST.force=x.checked;markPrev();rr()}});
let qT=0;document.addEventListener('input',e=>{if(e.target.id==='impQ'){ST.q=e.target.value;ST.pg=0;clearTimeout(qT);qT=setTimeout(()=>{rr();const i=$('#impQ');if(i){i.focus();i.setSelectionRange(ST.q.length,ST.q.length)}},300)}});

/* ---------- سجل الاستيراد ---------- */
let lLoad=0;const LF={ent:'',q:''};
const lst=x=>x.st==='جاري'&&Date.now()-Date.parse(x.at)>18e5?'لم يكتمل':x.st;
V.i_log=()=>{
  if(!LOG&&!lLoad){lLoad=1;api('impLog').then(j=>{LOG=j.rows;lLoad=0;rr()}).catch(e=>{lLoad=0;LOG=[];toast(e.message,1);rr()})}
  if(!LOG)return '<div class="tb"><h2>سجل الاستيراد</h2></div><div class="box ldbx"><span>جارٍ التحميل…</span></div>';
  const K=[...new Set(LOG.map(x=>x.ent))],L=LOG.filter(x=>!LF.ent||x.ent===LF.ent);
  return `<div class="tb"><h2>سجل الاستيراد</h2>${K.length>1?`<select id="ilK" aria-label="النوع"><option value="">كل الأنواع</option>${K.map(k=>`<option value="${esc(k)}"${k===LF.ent?' selected':''}>${esc(inf(k)[1])}</option>`).join('')}</select>`:''}<button type="button" class="b o" data-a="impLogRef">تحديث</button></div><div class="box">${tbl(['الملف','النوع','التاريخ','المستخدم','الصفوف','تم','مرفوض','الحالة',''],L.map(x=>[`<b>${esc(x.file)}</b>`,esc(inf(x.ent)[1]),esc(new Date(x.at).toLocaleDateString('en-GB')+' '+new Date(x.at).toTimeString().slice(0,5)),esc(x.byName),x.total,x.ok,x.fail,st(lst(x)),x.det?btn('impDet',x.id,'المرفوض','o'):'']))}</div>`};
document.addEventListener('change',e=>{if(e.target.id==='ilK'){LF.ent=e.target.value;rr()}});
A.impLogRef=()=>{LOG=null;rr()};
A.impDet=async i=>{try{const j=await api('impLogGet',{id:i}),x=LOG.find(z=>z.id===i)||{};sheet({title:'المرفوض من '+(x.file||'الملف'),html:`<ul class="iml">${j.det.map(d=>`<li><b>الصف ${esc(d[0])}</b> ${esc(d[1])}</li>`).join('')||'<li>لا توجد تفاصيل</li>'}</ul>`})}catch(e){toast(e.message,1)}};

const css=document.createElement('style');css.id='imp-css';css.textContent=`
.stp{list-style:none;display:flex;gap:6px;margin:0 0 20px;padding:0;overflow-x:auto;scrollbar-width:none}.stp::-webkit-scrollbar{display:none}.stp li{flex:1 1 0;min-width:0}.stp :is(span,button){width:100%;display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 14px;border:0;border-radius:var(--rt);background:var(--c);color:var(--m);font:inherit;font-size:13.5px;text-align:start}.stp button{cursor:pointer;color:var(--t)}.stp button:hover{background:var(--mint2)}.stp b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stp i{flex:none;width:26px;height:26px;border-radius:50%;background:var(--s);display:grid;place-items:center;font-style:normal;font-size:12.5px;font-weight:600}.stp .ok i{background:var(--mint);color:var(--ink)}.stp .cur span{background:var(--btn);color:var(--btt)}.stp .cur i{background:var(--a);color:var(--ak,var(--ink))}.stp .cur b{font-weight:600}
.im2{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;align-items:start}.im2>.box{margin:0}.im2 h3{margin-top:0}.imz{min-height:150px;justify-content:center;border-color:color-mix(in srgb,var(--p) 40%,var(--l))}.imd{margin-top:16px}.imd summary{min-height:40px;display:flex;align-items:center;color:var(--pt);font-weight:500;cursor:pointer}.imd summary::before{content:'+';margin-inline-end:8px;font-size:17px}.imd[open] summary::before{content:'−'}.imd textarea{width:100%;box-sizing:border-box;margin-bottom:10px}
.imo{margin-top:18px;padding-top:14px;border-top:1px solid var(--l);display:grid;gap:4px}.imo h4{margin:0 0 4px;font-size:14px;font-weight:600}.imc{margin:0;display:grid}.imc>div{padding:9px 0;border-top:1px solid color-mix(in srgb,var(--l) 70%,transparent)}.imc dt{font-weight:500}.imc em{font-style:normal;font-size:12px;color:var(--pt);margin-inline-start:8px}.imc dd{margin:2px 0 0;color:var(--m);font-size:12.5px;line-height:1.7}
.imh{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:12px}.imh label{display:block;font-size:13px;color:var(--m);margin-bottom:6px}.imh :is(select,.ss){width:100%!important}
.imm{display:grid;gap:8px;margin:12px 0}.imr{display:grid;grid-template-columns:minmax(150px,1fr) 20px minmax(200px,1.3fr) minmax(0,1fr);gap:12px;align-items:center;padding:10px 16px;border-radius:var(--rt);background:var(--s)}.imr.bad{background:var(--coral2)}.imr-l b{display:block;font-weight:500;overflow-wrap:anywhere}.imr-l small,.imr-s{color:var(--m);font-size:12.5px}.imr.bad small{color:var(--t)}.imr-a{color:var(--m);display:grid;place-items:center}.imr select,.imr .ss{width:100%!important;background-color:var(--c)!important}.imr-s{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.imw{background:var(--sun2)!important}.imw p{margin:0 0 8px;line-height:1.8}.imf{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.imf .fchips{margin:0;flex:1 1 auto}.imf .fchips button{background:var(--s)}.imf .fchips button.on{background:var(--btn)}.imf input{flex:0 1 230px}
.imt{overflow-x:auto}.ime{background:var(--coral2);color:var(--cor-t);border-radius:var(--rb);padding:1px 10px}.ime-i{box-shadow:inset 0 0 0 2px var(--coral)!important}.ime-t{display:block;color:var(--cor-t);margin-top:4px;font-size:12.5px;line-height:1.6}.imeh{margin:10px 0 0;padding-top:14px;border-top:1px solid var(--l);font-weight:600}
.iml{list-style:none;margin:8px 0 14px;padding:0;display:grid;gap:6px}.iml li{padding:10px 14px;border-radius:var(--ri);background:var(--s);line-height:1.7}.iml b{font-weight:600;margin-inline-end:6px}.imn{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.imch{display:block;line-height:1.8}.imch+.imch{border-top:1px solid var(--l)}
.sg-bar .b[disabled]{opacity:.45}
@media(max-width:900px){.im2{grid-template-columns:minmax(0,1fr)}}
@media(max-width:760px){.stp li{flex:0 0 auto}.stp li:not(.cur) b{display:none}.stp li.cur{flex:1 1 auto}.stp :is(span,button){padding:6px 10px;justify-content:center}.stp .cur span{justify-content:flex-start}.imh{grid-template-columns:minmax(0,1fr)}.imr{grid-template-columns:minmax(0,1fr);gap:8px;padding:12px 14px}.imr-a{display:none}.imf input{flex:1 1 100%}.imz{min-height:110px}.imn .b{flex:1 1 100%;min-height:48px}}
`;document.head.appendChild(css);
/* زر «تعديل بالإكسل» في شاشة كل تكويد */
const MST={};Object.keys(INFO).filter(isU).forEach(k=>{MST[INFO[k][4]]=k});MST.a_proj='upd_branches';MST.p_svc='upd_services';delete MST.c_per;
document.addEventListener('DOMContentLoaded',()=>Object.keys(MST).forEach(t=>{const o=V[t],k=MST[t];if(typeof o!=='function')return;
  V[t]=function(){const h=o.apply(this,arguments);if(typeof h!=='string'||!ents().includes(k)||!h.trimStart().startsWith('<div class="tb"><h2'))return h;
    const b=`<button type="button" class="b o" data-a="mstGo" data-i="${k}" title="تنزيل البيانات في ملف إكسل وتعديلها ثم رفعها">تعديل بالإكسل</button>`,z=h.indexOf('</div>'),g=h.indexOf('<button class="b g"'),at=g>0&&g<z?g:z;return h.slice(0,at)+b+h.slice(at)}}));
window.IMPX={readXlsx,parseCsv,toUnits,buildTemplate,pickSheet,autoMap,inflateJs};
})();
