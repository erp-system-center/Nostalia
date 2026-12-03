/* =====================================================================
   Bank.gs — البنوك والخزائن (داخل مديول الحسابات)
   سجل بنوك وخزائن ومحافظ إلكترونية، كل واحد مربوط بحساب نقدية في دليل الحسابات (موجود أو يُنشأ تلقائيًا).
   - الأرصدة والكشف من دفتر الأستاذ مباشرة (لا أرصدة مخزنة)
   - رصيد افتتاحي بقيد مرحّل (من/إلى حساب الرصيد الافتتاحي) يمكن عكسه
   - يتكامل مع التحويلات والشيكات والتسوية البنكية والسندات (كلها تعمل على حسابات النقدية نفسها)
   ===================================================================== */
var SHEETS = (typeof SHEETS === 'undefined') ? {} : SHEETS;
var API = (typeof API === 'undefined') ? {} : API;

SHEETS.Banks = ['id', 'code', 'kind', 'name', 'acc', 'bankName', 'branch', 'accNo', 'iban', 'swift', 'currency', 'custodian', 'minBal', 'note', 'active', 'openJe', 'openAmt', 'openDate', 'by', 'byName', 'at', 'updatedAt', 'ver'];

var BK_KINDS_ = ['خزينة', 'بنك', 'محفظة إلكترونية', 'أخرى'];

function bkRows_() { return SHEETS.Banks ? rows_('Banks') : []; }
function bkGet_(id) { const b = find_('Banks', String(id || '')); if (!b) throw missing_(); return b; }
function bkMgr_(u) { needLinked_(); needAcc_(u, ['admin', 'manager']); }

// حساب مرتبط صالح لبنك/خزينة: أصل نشط، ليس حساب دور نظام (مخزون/موردون/عهد/مقدم خدمة ...)
function bkAccOk_(a) {
  if (!a) throw new Error('اختر حسابًا من دليل الحسابات');
  if (a.type !== 'asset') throw new Error('الحساب المرتبط يجب أن يكون من نوع «أصول»');
  if (!isOn_(a.active)) throw new Error('الحساب "' + a.name + '" موقوف');
  if (a.sys && a.cash !== 'true') throw new Error('الحساب "' + a.name + '" مخصص لدور في النظام (' + a.sys + ') ولا يصلح كبنك/خزينة');
}

function bkBal_(lines, accId) { let b = 0; lines.forEach(function (l) { if (l.acc === accId) b = r2_(b + l.dr - l.cr); }); return b; }

API.bkList = function (u) {
  treR_(u);
  const lines = jl_();
  const bal = {}, last = {}, n = {};
  lines.forEach(function (l) {
    bal[l.acc] = r2_((bal[l.acc] || 0) + l.dr - l.cr);
    if (!last[l.acc] || l.date > last[l.acc]) last[l.acc] = l.date;
    n[l.acc] = (n[l.acc] || 0) + 1;
  });
  const un = {};
  if (SHEETS.BankLines) rows_('BankLines').forEach(function (x) { if (!(x.matched && x.matched !== 'false' && x.matched !== '')) { const o = un[x.acc] || (un[x.acc] = { n: 0, v: 0 }); o.n++; o.v = r2_(o.v + (+x.amount || 0)); } });
  const accs = accounts_(), byId = {};
  accs.forEach(function (a) { byId[a.id] = a; });
  const banks = bkRows_();
  const linked = {};
  banks.forEach(function (b) { linked[b.acc] = 1; });
  const list = banks.map(function (b) {
    const a = byId[b.acc] || {};
    const bl = bal[b.acc] || 0, min = +b.minBal || 0;
    return {
      id: b.id, code: b.code, kind: b.kind, name: b.name, acc: b.acc, accCode: a.code || '', accName: a.name || '؟', bankName: b.bankName, branch: b.branch, accNo: b.accNo, iban: b.iban, swift: b.swift,
      currency: b.currency || 'EGP', custodian: b.custodian, minBal: min, note: b.note, active: isOn_(b.active), openJe: b.openJe, openAmt: +b.openAmt || 0, openDate: b.openDate,
      bal: bl, last: last[b.acc] || '', n: n[b.acc] || 0, unmatchedN: (un[b.acc] || {}).n || 0, unmatchedV: (un[b.acc] || {}).v || 0,
      alert: bl < -0.004 ? 'رصيد سالب' : (min > 0 && bl < min ? 'أقل من الحد الأدنى' : ''), ver: +b.ver || 1
    };
  }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  const cand = accs.filter(function (a) { return a.type === 'asset' && isOn_(a.active) && !linked[a.id] && !(a.sys && a.cash !== 'true'); })
    .sort(function (a, b) { return a.code < b.code ? -1 : 1; })
    .map(function (a) { return { id: a.id, code: a.code, name: a.name, cash: a.cash === 'true', bal: bal[a.id] || 0 }; });
  return { list: list, cand: cand, orphans: cand.filter(function (a) { return a.cash; }).length, kinds: BK_KINDS_ };
};

API.saveBk = function (u, d) {
  bkMgr_(u);
  const self = String(d.id || '');
  const name = s_(d.name, 120);
  if (!name) throw new Error('أدخل اسم البنك / الخزينة');
  const kind = BK_KINDS_.indexOf(d.kind) >= 0 ? d.kind : '';
  if (!kind) throw new Error('اختر النوع (خزينة / بنك / محفظة إلكترونية / أخرى)');
  const all = bkRows_();
  if (all.some(function (b) { return b.id !== self && String(b.name).trim().toLowerCase() === name.toLowerCase(); })) throw new Error('يوجد بنك/خزينة بنفس الاسم');
  const bankName = s_(d.bankName, 100), accNo = s_(d.accNo, 40), iban = s_(d.iban, 40).replace(/\s+/g, '').toUpperCase(), swift = s_(d.swift, 20).toUpperCase();
  if (kind === 'بنك' && !bankName) throw new Error('أدخل اسم البنك');
  if (iban && !/^[A-Z0-9]{8,34}$/.test(iban)) throw new Error('رقم الآيبان غير صحيح');
  if (swift && !/^[A-Z0-9]{8,11}$/.test(swift)) throw new Error('كود السويفت غير صحيح');
  const currency = s_(d.currency, 6).toUpperCase() || 'EGP';
  const min = d.minBal === '' || d.minBal == null ? 0 : Number(d.minBal);
  if (!isFinite(min) || min < 0 || min > 1e12) throw new Error('الحد الأدنى للرصيد غير صحيح');
  const active = (d.active === false || d.active === 'false') ? 'false' : 'true';
  let r = self ? bkGet_(self) : null;
  if (r) stale_(r, d);

  // الحساب المرتبط: موجود في الدليل أو يُنشأ تلقائيًا
  let acc = null, created = false;
  if (d.newAcc === true || d.newAcc === 'true') {
    if (r) throw new Error('إنشاء حساب جديد متاح عند إضافة بنك/خزينة جديدة فقط');
    const nm = s_(d.accName, 120) || name;
    const accs = accounts_();
    if (accs.some(function (a) { return String(a.name).trim() === nm; })) throw new Error('يوجد حساب بنفس الاسم "' + nm + '" في الدليل؛ اربطه كحساب موجود أو غيّر الاسم');
    acc = { id: uid_(), code: accNextCode_('asset', 'نقدية وبنوك', accs), name: nm, type: 'asset', grp: 'نقدية وبنوك', cash: 'true', sys: '', active: 'true', updatedAt: nowIso_() };
    created = true;
  } else {
    const aid = String(d.acc || (r ? r.acc : ''));
    acc = accById_(aid);
    bkAccOk_(acc);
    if (all.some(function (b) { return b.id !== self && b.acc === acc.id; })) throw new Error('الحساب "' + acc.name + '" مرتبط ببنك/خزينة آخر');
    if (r && r.acc !== acc.id && r.openJe) throw new Error('لا يمكن تغيير الحساب بعد تسجيل رصيد افتتاحي (اعكس الرصيد الافتتاحي أولًا)');
  }
  const o = { kind: kind, name: name, acc: acc.id, bankName: bankName, branch: s_(d.branch, 100), accNo: accNo, iban: iban, swift: swift, currency: currency, custodian: s_(d.custodian, 100), minBal: String(min), note: s_(d.note, 300), active: active };
  if (created) put_('Accounts', acc);
  else if (acc.cash !== 'true') { acc.cash = 'true'; acc.updatedAt = nowIso_(); put_('Accounts', acc); log_(u, 'تحويل حساب إلى نقدية', acc.code, acc.name); }
  // الإيقاف/التفعيل يُنقل للحساب نفسه (حتى يختفي من قوائم اختيار الخزائن) ما لم يكن حساب نظام
  if (!created && r && !acc.sys && String(acc.active) !== active) { acc.active = active; acc.updatedAt = nowIso_(); put_('Accounts', acc); }
  if (r) {
    Object.assign(r, o, { updatedAt: nowIso_(), ver: (+r.ver || 1) + 1 });
    log_(u, 'تعديل ' + r.kind, r.code, name);
  } else {
    r = Object.assign({ id: uid_(), code: nextCode_('BK', 3) }, o, { openJe: '', openAmt: '', openDate: '', by: u.username, byName: u.name, at: nowIso_(), updatedAt: nowIso_(), ver: 1 });
    log_(u, 'إضافة ' + kind, r.code, name + ' ← ' + acc.code);
  }
  put_('Banks', r);
  let warn = '';
  const ob = d.opening === '' || d.opening == null ? 0 : Number(d.opening);
  if (!self && ob) {
    try { API.bkOpen(u, { id: r.id, amount: ob, date: d.openDate }); } catch (e) { warn = 'تم الحفظ لكن لم يُسجَّل الرصيد الافتتاحي: ' + e.message; }
  }
  return warn ? { id: r.id, code: r.code, acc: acc.id, warn: warn } : { id: r.id, code: r.code, acc: acc.id };
};

API.delBk = function (u, d) {
  bkMgr_(u);
  const r = bkGet_(d.id);
  stale_(r, d);
  if (r.openJe) throw new Error('عليه رصيد افتتاحي مسجّل؛ اعكسه أولًا أو أوقف البنك/الخزينة بدل الحذف');
  del_('Banks', r.id);
  log_(u, 'حذف ' + r.kind, r.code, r.name + ' (الحساب باقٍ في الدليل)');
};

API.bkOpen = function (u, d) {
  bkMgr_(u);
  const r = bkGet_(d.id);
  if (r.openJe) throw new Error('سبق تسجيل رصيد افتتاحي لهذا الحساب؛ اعكسه أولًا لإعادة التسجيل');
  if (!isOn_(r.active)) throw new Error('الحساب موقوف');
  const amount = r2_(d.amount);
  if (!(amount > 0) || amount > 1e12) throw new Error('أدخل رصيدًا افتتاحيًا أكبر من صفر');
  const date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('أدخل تاريخ الرصيد الافتتاحي');
  accPre_(date);
  const acc = accById_(r.acc);
  bkAccOk_(acc);
  const memo = 'رصيد افتتاحي — ' + r.name + ' (' + r.code + ')';
  const je = createJE_(u, { date: date, type: 'OPENBK', src: 'BK', srcId: r.id, srcNo: r.code, memo: memo, st: 'مرحّل',
    lines: [{ acc: acc.id, dr: amount, cr: 0, memo: memo }, { acc: accSys_('OPEN_EQ').id, dr: 0, cr: amount, memo: memo }] });
  Object.assign(r, { openJe: je.id, openAmt: String(amount), openDate: date, updatedAt: nowIso_(), ver: (+r.ver || 1) + 1 });
  put_('Banks', r);
  log_(u, 'رصيد افتتاحي ' + r.kind, r.code, amount + ' بتاريخ ' + date);
  return { id: r.id, jeNo: je.no };
};

API.bkOpenRev = function (u, d) {
  bkMgr_(u);
  const r = bkGet_(d.id);
  if (!r.openJe) throw new Error('لا يوجد رصيد افتتاحي مسجّل');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب عكس الرصيد الافتتاحي');
  const je = find_('JE', r.openJe);
  if (!je) throw missing_();
  if (je.st === 'مرحّل') reverseJE_(u, je, reason);
  Object.assign(r, { openJe: '', openAmt: '', openDate: '', updatedAt: nowIso_(), ver: (+r.ver || 1) + 1 });
  put_('Banks', r);
  log_(u, 'عكس رصيد افتتاحي', r.code, reason);
};

API.bkStmt = function (u, d) {
  treR_(u);
  const b = bkGet_(d.id);
  const g = API.gl(u, { acc: b.acc, from: d.from, to: d.to, hideRev: d.hideRev });
  return { bank: { id: b.id, code: b.code, kind: b.kind, name: b.name, bankName: b.bankName, accNo: b.accNo, iban: b.iban, currency: b.currency || 'EGP' }, gl: g };
};

// فحص سلامة ربط البنوك بدليل الحسابات (يُستدعى من فحص النظام)
function bankCheck_() {
  const out = [], seen = {};
  const byId = {};
  accounts_().forEach(function (a) { byId[a.id] = a; });
  bkRows_().forEach(function (b) {
    const a = byId[b.acc];
    if (!a) { out.push('بنك/خزينة بلا حساب في الدليل: ' + b.code + ' ' + b.name); return; }
    if (a.type !== 'asset') out.push('حساب ' + b.code + ' ليس أصلًا: ' + a.name);
    if (a.cash !== 'true') out.push('حساب ' + b.code + ' غير معلَّم كنقدية: ' + a.name);
    if (seen[b.acc]) out.push('الحساب ' + a.name + ' مرتبط بأكثر من بنك/خزينة (' + seen[b.acc] + ' و ' + b.code + ')');
    seen[b.acc] = b.code;
    if (b.openJe) {
      const je = find_('JE', b.openJe);
      if (!je) out.push('رصيد افتتاحي بلا قيد: ' + b.code);
      else if (je.st !== 'مرحّل') out.push('قيد الرصيد الافتتاحي غير مرحّل: ' + b.code);
    }
  });
  return out;
}
