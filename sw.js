/* =====================================================================
   sw.js — تشغيل ملفات الواجهة من الجهاز: النظام يفتح فورًا حتى لو الشبكة ضعيفة أو مقطوعة
   • ملفات الواجهة (js / css / صور / خطوط): تُعرض من الجهاز فورًا، ويُجلب الأحدث في الخلفية للمرة القادمة.
   • index.html و config.js: من الشبكة أولًا (حتى 4 ثوانٍ)، وعند التعذر من الجهاز.
   • بيانات النظام (Apps Script / Firebase) لا تمر من هنا أبدًا ولا تُخزَّن.
   ===================================================================== */
const V='ghe-20270116';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.add('./')).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const save=(rq,rs)=>{if(rs&&(rs.ok||rs.type==='opaque')){const c=rs.clone();caches.open(V).then(x=>x.put(rq,c)).catch(()=>{})}return rs};
const netFirst=async rq=>{
  const c=await caches.open(V),net=fetch(rq).then(rs=>save(rq,rs));
  const t=new Promise(r=>setTimeout(()=>r(null),4000));
  try{const rs=await Promise.race([net,t]);if(rs)return rs}catch(e){/* لا شبكة */}
  return (await c.match(rq,{ignoreSearch:true}))||(await c.match('./'))||net;
};
const cacheFirst=async(rq,e)=>{
  const c=await caches.open(V),hit=await c.match(rq),net=fetch(rq).then(rs=>save(rq,rs));
  if(hit){e.waitUntil(net.catch(()=>{}));return hit}
  return net;
};
self.addEventListener('fetch',e=>{
  const rq=e.request;if(rq.method!=='GET')return;
  const u=new URL(rq.url),own=u.origin===location.origin,font=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!own&&!font)return;
  if(own&&(rq.mode==='navigate'||/(\/|index\.html|config\.js)$/.test(u.pathname))){e.respondWith(netFirst(rq));return}
  if(font||/\.(js|css|png|jpe?g|svg|ico|webp|woff2?|webmanifest)$/.test(u.pathname))e.respondWith(cacheFirst(rq,e));
});
