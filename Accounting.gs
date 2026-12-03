/**
 * مديول الحسابات: دليل الحسابات، القيود اليومية (قيد مزدوج)، دفتر الأستاذ، ميزان المراجعة،
 * قائمة الدخل (مجمل الربح وصافي الربح) حسب الفرع/مركز الربح، قائمة المركز المالي، سداد الموردين، إقفال الفترات.
 *
 * المبادئ:
 *  - دفتر القيود (JL) لا يُعدَّل ولا يُحذف: التصحيح بقيد عكسي فقط. كل رصيد يُحسب من الدفتر.
 *  - كل قيد متوازن (مدين = دائن) ويُتحقق منه في الخادم.
 *  - القيود التلقائية: الاستلام المخزني، الصرف، الجرد، الرصيد الافتتاحي، سداد الموردين.
 *  - حسابا المخزون والموردين تحت رقابة المديولين المصدر؛ لا يُرحَّل عليهما يدويًا.
 *  - فصل المهام: المحاسب يُعدّ القيد اليدوي ومدير الحسابات يرحّله (ليس هو نفسه إلا مدير النظام).
 */

var SHEETS = (typeof SHEETS === 'undefined') ? {} : SHEETS;
var API = (typeof API === 'undefined') ? {} : API;
var DEFAULT_SETTINGS = (typeof DEFAULT_SETTINGS === 'undefined') ? {} : DEFAULT_SETTINGS;

SHEETS.Accounts = ['id', 'code', 'name', 'type', 'grp', 'cash', 'sys', 'active', 'updatedAt', 'parentId'];
SHEETS.JE = ['id', 'no', 'date', 'type', 'src', 'srcId', 'srcNo', 'memo', 'lines', 'st', 'by', 'byName', 'actBy', 'reason', 'at', 'updatedAt', 'ver', 'rev', 'accrual'];
SHEETS.JL = ['id', 'jeId', 'jeNo', 'date', 'acc', 'dr', 'cr', 'proj', 'ref', 'memo', 'jt', 'emp', 'cc', 'sup', 'cust', 'wh'];
SHEETS.Payments = ['id', 'no', 'date', 'po', 'poNo', 'sup', 'supName', 'acc', 'amount', 'ref', 'note', 'st', 'by', 'byName', 'jeId', 'at', 'ver', 'reason', 'inv'];
SHEETS.AccrualCodes = ['id', 'code', 'name', 'expenseAcc', 'active', 'by', 'byName', 'at', 'updatedAt', 'ver'];
SHEETS.Accruals = ['id', 'jeId', 'jeNo', 'codeId', 'code', 'name', 'expenseAcc', 'prepaidAcc', 'total', 'startDate', 'endDate', 'installments', 'completed', 'nextDate', 'basis', 'st', 'by', 'byName', 'postedBy', 'postedByName', 'at', 'updatedAt', 'ver', 'reason'];
SHEETS.AccrualRuns = ['id', 'accrualId', 'dueDate', 'amount', 'jeId', 'jeNo', 'st', 'at', 'reversedJeId', 'reason', 'by'];

// accLink: الربط المحاسبي (لا يُفعَّل إلا عبر enableAcc ولا يُلغى) | closedTo: آخر تاريخ مُقفل | accStart: بداية التطبيق
Object.assign(DEFAULT_SETTINGS, { accLink: 'false', closedTo: '', accStart: '', jeReq: '' });

var ACC_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'];
var ACC_SYS = ['INV', 'AP', 'VATIN', 'ISS_EXP', 'PROC_EXP', 'INV_ADJ', 'OPEN_EQ'];
var EMP_ROLES_ = ['ADV', 'EMP_LOAN', 'SAL_PAY']; // حسابات تُلزم اختيار الموظف في القيد اليدوي
var ACC_LOCKED = ['INV', 'AP', 'AR']; // لا ترحيل يدوي عليهما
var JE_MANUAL = ['MAN', 'REC', 'PAYV'];
var AP_BILL = ['GRN', 'OPENAP'], AP_BILL_REV = ['REV-GRN', 'REV-OPENAP'];
var AP_ADJ = ['PINV', 'REV-PINV']; // فروق وإضافات فواتير المشتريات: صافي (دائن − مدين) يُضاف للمفوتر

var COA_SEED = [
  ['1110', 'الخزينة الرئيسية', 'asset', 'نقدية وبنوك', true, ''],
  ['1120', 'البنك - الحساب الجاري', 'asset', 'نقدية وبنوك', true, ''],
  ['1210', 'المخزون', 'asset', 'أصول متداولة', false, 'INV'],
  ['1310', 'ضريبة القيمة المضافة - مدخلات', 'asset', 'أصول متداولة', false, 'VATIN'],
  ['1260', 'مصروفات مدفوعة مقدمًا', 'asset', 'أصول متداولة', false, 'PREPAID'],
  ['1410', 'عهد العاملين', 'asset', 'أصول متداولة', false, ''],
  ['1415', 'سلف العاملين', 'asset', 'أصول متداولة', false, ''],
  ['2110', 'الموردون', 'liability', 'خصوم متداولة', false, 'AP'],
  ['2120', 'مصروفات مستحقة', 'liability', 'خصوم متداولة', false, ''],
  ['2130', 'ضرائب ومستحقات حكومية', 'liability', 'خصوم متداولة', false, ''],
  ['3110', 'رصيد افتتاحي', 'equity', 'حقوق الملكية', false, 'OPEN_EQ'],
  ['3120', 'أرباح محتجزة (سنوات سابقة)', 'equity', 'حقوق الملكية', false, ''],
  ['4110', 'إيرادات المبيعات والخدمات', 'revenue', 'الإيرادات', false, 'SALES_REV'],
  ['4120', 'إيرادات المناسبات والتموين', 'revenue', 'الإيرادات', false, ''],
  ['4190', 'إيرادات أخرى', 'revenue', 'الإيرادات', false, ''],
  ['5110', 'مواد وتوريدات مصروفة', 'expense', 'المصروفات', false, 'ISS_EXP'],
  ['5150', 'تكلفة البضاعة المباعة', 'expense', 'تكلفة المبيعات', false, 'COGS'],
  ['5120', 'مشتريات خدمات وأعمال', 'expense', 'المصروفات', false, 'PROC_EXP'],
  ['5130', 'فروقات جرد المخزون', 'expense', 'المصروفات', false, 'INV_ADJ'],
  ['5210', 'رواتب وأجور', 'expense', 'المصروفات', false, ''],
  ['5220', 'مصروفات إدارية وعمومية', 'expense', 'المصروفات', false, ''],
  ['5230', 'إيجارات', 'expense', 'المصروفات', false, ''],
  ['5240', 'كهرباء ومياه وغاز', 'expense', 'المصروفات', false, ''],
  ['5250', 'نقل وتوصيل', 'expense', 'المصروفات', false, ''],
  ['5260', 'تسويق وإعلان', 'expense', 'المصروفات', false, ''],
  ['5270', 'صيانة وإصلاحات', 'expense', 'المصروفات', false, ''],
  ['5290', 'مصروفات أخرى', 'expense', 'المصروفات', false, '']
];

/* ============================ الصلاحيات والحالة ============================ */

function r2_(n) { n = Number(n) || 0; return Math.round(n * 100 + (n < 0 ? -1e-9 : 1e-9)) / 100; }
function aRole_(u) { return u.role === 'admin' ? 'admin' : (u.acc || 'none'); }
function isAccMgr_(u) { const r = aRole_(u); return r === 'admin' || r === 'manager'; }
function needAcc_(u, roles) {
  if (roles.indexOf(aRole_(u)) < 0) throw new Error('غير مسموح لك بهذا الإجراء في مديول الحسابات');
}
function accLinked_() { return settings_().accLink === true; }
function needLinked_() { if (!accLinked_()) throw new Error('الربط المحاسبي غير مُفعَّل بعد (يفعّله مدير النظام من مديول الحسابات)'); }
function canPay_(u) { return ['admin', 'finance'].indexOf(u.role) >= 0 || ['admin', 'accountant', 'manager'].indexOf(aRole_(u)) >= 0; }
function today_() { return dt_(); }

function accounts_() { return rows_('Accounts'); }
function accById_(id) { return accounts_().filter(function (a) { return a.id === String(id); })[0]; }
function accSys_(key) {
  const a = accounts_().filter(function (x) { return x.sys === key; })[0];
  if (!a || !isOn_(a.active)) throw new Error('حساب النظام "' + key + '" غير موجود أو موقوف في دليل الحسابات');
  return a;
}

// قفل فترات محددة المدة (من–إلى): لا حركات ولا ترحيل بتاريخ داخل أي مدة مقفلة، ويُفتح القفل بسبب وبصلاحية مدير
SHEETS.PeriodLocks = ['id', 'from', 'to', 'reason', 'st', 'by', 'byName', 'at', 'reopenBy', 'reopenAt', 'reopenReason'];
function periodLockHit_(date) {
  if (!SHEETS.PeriodLocks) return null;
  return rows_('PeriodLocks').filter(function (l) { return l.st === 'مقفلة' && date >= l.from && date <= l.to; })[0] || null;
}
function periodLockMsg_(l) { return 'الفترة من ' + l.from + ' إلى ' + l.to + ' مقفلة' + (l.reason ? ' (' + l.reason + ')' : '') + '؛ لا يمكن تسجيل حركة بتاريخ داخلها'; }
function periodCheck_(date) {
  const s = settings_();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) throw new Error('التاريخ غير صحيح');
  // الحركات بتاريخ قبل بداية التطبيق المحاسبي مقبولة (تدخل في الأرصدة الافتتاحية للتقارير)؛ يُمنع فقط الترحيل داخل فترة مُقفلة
  if (s.closedTo && date <= s.closedTo) throw new Error('الفترة المحاسبية مُقفلة حتى ' + s.closedTo + '، لا يمكن الترحيل بهذا التاريخ');
  const lk = periodLockHit_(String(date));
  if (lk) throw new Error(periodLockMsg_(lk));
}

/* ============================ الدفتر ============================ */

function jl_() {
  let L = rows_('JL');
  if (VIEW_U_) { const ok = {}; rows_('JE').forEach(function (j) { ok[j.id] = 1; }); L = L.filter(function (l) { return ok[l.jeId]; }); } // تقارير نطاق المستخدم: أسطر قيوده فقط
  if (VIEW_U_ && !VIEW_U_.scope.mine && (VIEW_U_.scope.projs || []).length) L = L.filter(function (l) { return l.proj && branchAllowed_(VIEW_U_, l.proj); }); // قفل الفرع: أسطر فروعه فقط
  return L.map(function (r) { r.dr = +r.dr || 0; r.cr = +r.cr || 0; return r; });
}

// القيود المعكوسة وقيودها العكسية (تُخفى من الكشوف عند طلب hideRev)
function revIds_() {
  const m = {};
  rows_('JE').forEach(function (j) { if (j.st === 'معكوس' || String(j.type).indexOf('REV-') === 0 || String(j.rev || '').indexOf('of:') === 0) m[j.id] = 1; });
  return m;
}
function jlH_(hide) {
  const L = jl_();
  if (!hide) return L;
  const m = revIds_();
  return L.filter(function (l) { return !m[l.jeId]; });
}

// الأبعاد التحليلية لسطر القيد (المفتاح، الاسم). الحساب إلزامي دائمًا
var JE_DIMS_ = [['proj', 'الفرع'], ['cc', 'مركز التكلفة'], ['emp', 'الموظف'], ['sup', 'المورد']];
function jeReq_() {
  const v = String(settings_().jeReq || '').split(',');
  return JE_DIMS_.map(function (d) { return d[0]; }).filter(function (k) { return v.indexOf(k) >= 0; });
}

// الطرف (عميل / مورد / مخزن / موظف / أصل) على الأسطر المرتبطة بمديولات اختياري افتراضيًا،
// ويصير إلزاميًا للقيد اليدوي إذا فعّله مدير النظام (إعدادات قيود اليومية ← «الطرف»)
function jePartyReq_() { return String(settings_().jeReq || '').split(',').indexOf('party') >= 0; }

function bal_(lines, accId, upto) {
  let b = 0;
  lines.forEach(function (l) { if (l.acc === accId && (!upto || l.date <= upto)) b = r2_(b + l.dr - l.cr); });
  return b;
}

// تحقق وتطبيع أسطر القيد
function normLines_(arr, manual) {
  if (!Array.isArray(arr) || arr.length < 2) throw new Error('القيد يحتاج سطرين على الأقل');
  if (arr.length > 100) throw new Error('عدد أسطر القيد كبير جدًا');
  const accs = {};
  accounts_().forEach(function (a) { accs[a.id] = a; });
  const projs = {};
  projects_().forEach(function (p) { projs[p.id] = p; });
  const ccs = {};
  if (typeof ccRows_ === 'function') ccRows_().forEach(function (c) { ccs[c.id] = c; });
  const req = manual ? jeReq_() : [];
  const partyReq = manual && jePartyReq_();
  let dr = 0, cr = 0;
  const out = arr.map(function (x, i) {
    x = x || {};
    const a = accs[String(x.acc)];
    if (!a) throw new Error('السطر ' + (i + 1) + ': اختر حسابًا صحيحًا');
    if (manual && !isOn_(a.active)) throw new Error('السطر ' + (i + 1) + ': الحساب "' + a.name + '" موقوف');
    // العملاء والموردون: يُسمح بالقيد اليدوي/السند عليهما بشرط تحديد العميل أو المورد في السطر (دفعة على الحساب)
    // حسابات مرتبطة بمديولات: تُقبل يدويًا بشرط تحديد الطرف (مورد / عميل / مخزن) في السطر
    if (partyReq && ACC_LOCKED.indexOf(a.sys) >= 0 && !((a.sys === 'AP' && x.sup) || (a.sys === 'AR' && x.cust) || (a.sys === 'INV' && x.wh))) throw new Error('السطر ' + (i + 1) + ': ' + (a.sys === 'AP' ? 'اختر المورد (حساب الموردين)' : a.sys === 'AR' ? 'اختر العميل (حساب العملاء)' : 'اختر المخزن (حساب المخزون)'));
    const d = r2_(x.dr), c = r2_(x.cr);
    if (!(d >= 0) || !(c >= 0) || d > 1e12 || c > 1e12) throw new Error('السطر ' + (i + 1) + ': مبلغ غير صحيح');
    if ((d > 0) === (c > 0)) throw new Error('السطر ' + (i + 1) + ': أدخل مبلغًا في المدين أو الدائن (وليس الاثنين)');
    const pj = String(x.proj || '');
    if (pj && !projs[pj]) throw new Error('السطر ' + (i + 1) + ': فرع غير موجود');
    if (manual && pj && !isOn_(projs[pj].active)) throw new Error('السطر ' + (i + 1) + ': الفرع "' + projs[pj].name + '" موقوف');
    const cc = String(x.cc || '');
    if (cc && !ccs[cc]) throw new Error('السطر ' + (i + 1) + ': مركز تكلفة غير موجود');
    if (manual && cc && !isOn_(ccs[cc].active)) throw new Error('السطر ' + (i + 1) + ': مركز التكلفة "' + ccs[cc].name + '" موقوف');
    const em = String(x.emp || '');
    if (em && !(SHEETS.Employees && find_('Employees', em))) throw new Error('السطر ' + (i + 1) + ': موظف غير موجود');
    if (partyReq && !em && (EMP_ROLES_.indexOf(a.sys) >= 0 || (!a.sys && (a.code === '1410' || a.code === '1415') && a.type === 'asset')) && a.cash !== 'true') throw new Error('السطر ' + (i + 1) + ': اختر الموظف (حساب "' + a.name + '" خاص بالعهد/السلف/الرواتب)');
    const sp = String(x.sup || '');
    if (sp && !(SHEETS.Suppliers && find_('Suppliers', sp))) throw new Error('السطر ' + (i + 1) + ': مورد غير موجود');
    const cu = String(x.cust || '');
    if (cu && !(SHEETS.Customers && find_('Customers', cu))) throw new Error('السطر ' + (i + 1) + ': عميل غير موجود');
    if (manual && cu && a.sys !== 'AR') throw new Error('السطر ' + (i + 1) + ': العميل يُحدَّد على حساب العملاء فقط');
    const wh = String(x.wh || '');
    if (wh && !(SHEETS.Warehouses && find_('Warehouses', wh))) throw new Error('السطر ' + (i + 1) + ': مخزن غير موجود');
    if (manual && wh && a.sys !== 'INV') throw new Error('السطر ' + (i + 1) + ': المخزن يُحدَّد على حساب المخزون فقط');
    if (partyReq && a.sys === 'FA') { // حساب الأصول الثابتة: لا يُحفظ القيد إلا بأصل مكوَّد (يُخزَّن كوده في المرجع كما تفعل قيود الاقتناء والاستبعاد)
      const ast = SHEETS.Assets ? rows_('Assets').filter(function (r) { return r.code === String(x.ref || ''); })[0] : null;
      if (!ast) throw new Error('السطر ' + (i + 1) + ': اختر الأصل المكوَّد (حساب الأصول الثابتة)');
    }
    const got = { proj: pj, cc: cc, emp: em, sup: sp };
    req.forEach(function (k) {
      if (!got[k]) throw new Error('السطر ' + (i + 1) + ': البعد "' + JE_DIMS_.filter(function (q) { return q[0] === k; })[0][1] + '" إلزامي حسب إعدادات قيود اليومية');
    });
    dr = r2_(dr + d); cr = r2_(cr + c);
    return { acc: a.id, dr: d, cr: c, proj: pj, ref: String(x.ref || ''), memo: s_(x.memo, 200), emp: em, cc: cc, sup: sp, cust: cu, wh: wh };
  });
  if (Math.abs(dr - cr) > 0.004) throw new Error('القيد غير متوازن: المدين ' + dr + ' والدائن ' + cr);
  if (!(dr > 0)) throw new Error('إجمالي القيد يجب أن يكون أكبر من صفر');
  return out;
}

function appendJL_(je, lines) {
  append_('JL', lines.map(function (l) {
    return { id: uid_(), jeId: je.id, jeNo: je.no, date: je.date, acc: l.acc, dr: l.dr, cr: l.cr, proj: l.proj || '', ref: l.ref || '', memo: l.memo || '', jt: je.type, emp: l.emp || '', cc: l.cc || '', sup: l.sup || '', cust: l.cust || '', wh: l.wh || '' };
  }));
}

// فحص تطابق دفتر الأستاذ مع القيد نفسه؛ لا يكفي تساوي عدد الأسطر إذا حدث حفظ جزئي أو تكرار.
function ledgerMatchesJE_(je, lines) {
  const actual = rows_('JL').filter(function (l) { return l.jeId === je.id; });
  if (actual.length !== lines.length) return false;
  const keys = function (l, type, date) {
    return JSON.stringify([date || '', l.acc || '', r2_(l.dr), r2_(l.cr), l.proj || '', l.ref || '', l.memo || '', type || '', l.emp || '', l.cc || '', l.sup || '', l.cust || '', l.wh || '']);
  };
  return lines.every(function (l, i) { return keys(actual[i], actual[i].jt, actual[i].date) === keys(l, je.type, je.date); });
}

// إنشاء قيد (مسودة أو مرحّل). القيود التلقائية تُرحَّل مباشرة.
function createJE_(u, o) {
  const lines = normLines_(o.lines, !!o.manual);
  const je = {
    id: uid_(), no: next_('JE'), date: o.date, type: o.type, src: o.src || '', srcId: o.srcId || '', srcNo: o.srcNo || '',
    memo: s_(o.memo, 300), lines: JSON.stringify(lines), st: o.st || 'مرحّل', by: u.username, byName: u.name,
    actBy: o.st === 'مسودة' ? '' : u.name, reason: '', at: nowIso_(), updatedAt: nowIso_(), ver: 1, rev: o.rev || '', accrual: o.accrual || ''
  };
  put_('JE', je);
  if (je.st === 'مرحّل') appendJL_(je, lines);
  return je;
}

function jeBySrc_(src, srcId) {
  return rows_('JE').filter(function (j) { return j.src === src && j.srcId === String(srcId) && j.st === 'مرحّل' && j.type.indexOf('REV-') !== 0; })[0];
}

function reverseJE_(u, je, reason, effectiveDate) {
  // يسمح للمستندات المرتبطة باستحقاق بعكس كل حركة في تاريخها المحاسبي الأصلي،
  // بدل تجميع القيود العكسية كلها في أحدث تاريخ تحميل شهري.
  const date = String(effectiveDate || revDate_());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('تاريخ العكس غير صحيح');
  if (date < je.date) throw new Error('تاريخ العكس (' + date + ') لا يسبق تاريخ العملية الأصلية (' + je.date + ')');
  periodCheck_(date);
  const lines = J_(je.lines).map(function (l) { return { acc: l.acc, dr: l.cr, cr: l.dr, proj: l.proj, ref: l.ref, memo: l.memo, emp: l.emp || '', cc: l.cc || '', sup: l.sup || '', cust: l.cust || '', wh: l.wh || '' }; });
  const r = createJE_(u, { date: date, type: 'REV-' + je.type, src: je.src, srcId: je.srcId, srcNo: je.no, memo: 'عكس القيد ' + je.no + (reason ? ': ' + reason : ''), lines: lines, st: 'مرحّل', rev: 'of:' + je.id });
  je.st = 'معكوس'; je.rev = r.id; je.actBy = u.name; je.updatedAt = nowIso_(); je.ver = (+je.ver || 1) + 1;
  put_('JE', je);
  return r;
}

/* ============================ حسابات الموردين (من الدفتر) ============================ */

// لكل أمر توريد: المفوتر (استلامات + افتتاحي − معكوس) والمسدد (دفعات − معكوس)
function apMap_(lines, upto) {
  const ap = accounts_().filter(function (a) { return a.sys === 'AP'; })[0];
  const m = {};
  if (!ap) return m;
  lines.forEach(function (l) {
    if (l.acc !== ap.id || !l.ref || l.sup || (upto && l.date > upto)) return; // حركات مقدمي التحصيل (sup) ليست أوامر توريد
    const o = m[l.ref] || (m[l.ref] = { b: 0, p: 0, first: '' });
    if (AP_BILL.indexOf(l.jt) >= 0) { o.b = r2_(o.b + l.cr); if (l.cr > 0 && (!o.first || l.date < o.first)) o.first = l.date; }
    else if (AP_BILL_REV.indexOf(l.jt) >= 0) o.b = r2_(o.b - l.dr);
    else if (AP_ADJ.indexOf(l.jt) >= 0) o.b = r2_(o.b + l.cr - l.dr);
    else if (l.jt === 'PAY') o.p = r2_(o.p + l.dr);
    else if (l.jt === 'REV-PAY') o.p = r2_(o.p - l.cr);
  });
  Object.keys(m).forEach(function (k) { m[k].o = r2_(m[k].b - m[k].p); });
  return m;
}

function apList_(lines) {
  const m = apMap_(lines);
  const sups = {};
  rows_('Suppliers').forEach(function (s) { sups[s.id] = s.name; });
  const out = [];
  rows_('PO').forEach(function (p) {
    const a = m[p.id];
    if (!a) return;
    out.push({ po: p.id, no: p.no, sup: p.sup, supName: sups[p.sup] || '', date: p.date, proj: p.proj, st: p.st, b: a.b, p: a.p, o: a.o, first: a.first });
  });
  return out;
}

// الرصيد الختامي لكل مورد (دائن + = مستحق له، مدين − = مستحق عليه) من الدفتر: أوامر التوريد والسداد + حركات مقدمي التحصيل
function supBalances_() {
  const out = {};
  if (!accLinked_()) return null;
  const accs = accounts_(), ap = accs.filter(function (x) { return x.sys === 'AP'; })[0];
  const poSup = {}; rows_('PO').forEach(function (p) { poSup[p.id] = p.sup; });
  const prv = {}; accs.forEach(function (x) { if (String(x.sys || '').indexOf('PRV:') === 0) prv[x.id] = x.sys.slice(4); });
  jl_().forEach(function (l) {
    let sid = '';
    if (prv[l.acc]) sid = prv[l.acc];
    else if (ap && l.acc === ap.id) sid = l.sup || poSup[l.ref] || '';
    if (sid) out[sid] = r2_((out[sid] || 0) + l.cr - l.dr);
  });
  return out;
}

// أرصدة الموردين من الدفتر كاملًا (كل المصادر): فواتير التوريد والمشتريات، السداد، والقيود/السندات/التسويات المسجَّلة على حساب المورد
function supLedger_() {
  if (!accLinked_()) return [];
  const accs = accounts_(), ap = accs.filter(function (x) { return x.sys === 'AP'; })[0];
  const poSup = {}; rows_('PO').forEach(function (p) { poSup[p.id] = p.sup; });
  const prv = {}; accs.forEach(function (x) { if (String(x.sys || '').indexOf('PRV:') === 0) prv[x.id] = x.sys.slice(4); });
  const BILL = (typeof AP_BILL !== 'undefined' ? AP_BILL : []).concat(typeof AP_BILL_REV !== 'undefined' ? AP_BILL_REV : [], ['PINV', 'REV-PINV']);
  const out = {};
  jl_().forEach(function (l) {
    const sid = prv[l.acc] || ((ap && l.acc === ap.id) ? (l.sup || poSup[l.ref] || '') : '');
    if (!sid) return;
    const o = out[sid] || (out[sid] = { sup: sid, billed: 0, paid: 0, other: 0, bal: 0 }), net = r2_((+l.cr || 0) - (+l.dr || 0));
    if (BILL.indexOf(l.jt) >= 0) o.billed = r2_(o.billed + net);
    else if (l.jt === 'PAY' || l.jt === 'REV-PAY') o.paid = r2_(o.paid - net);
    else o.other = r2_(o.other + net);
    o.bal = r2_(o.bal + net);
  });
  const nm = {}; rows_('Suppliers').forEach(function (z) { nm[z.id] = z.name; });
  return Object.keys(out).map(function (k) { return Object.assign(out[k], { name: nm[k] || '(مورد محذوف)' }); })
    .filter(function (o) { return Math.abs(o.bal) > 0.004 || o.billed || o.paid || o.other; })
    .sort(function (a, b) { return a.name < b.name ? -1 : 1; });
}

/* ============================ كشف حساب المورد ============================
   كل حركات المورد في كشف واحد بفترة: فواتير التوريد (دائن)، السداد (مدين)
   الرصيد: دائن = مستحق للمورد، مدين = مستحق على المورد. */
var SUP_JT_ = { REC: 'سند قبض', PAYV: 'سند صرف', 'REV-REC': 'عكس سند قبض', 'REV-PAYV': 'عكس سند صرف', MAN: 'قيد يومية', 'REV-MAN': 'عكس قيد', PINV: 'فاتورة مشتريات (فروق/إضافات)', 'REV-PINV': 'عكس فاتورة مشتريات', PAY: 'سداد', 'REV-PAY': 'عكس سداد' };
API.supStmt = function (u, d) {
  reportRoles_(u);
  const sp = find_('Suppliers', String(d.sup || ''));
  if (!sp) throw new Error('اختر المورد');
  const from = dateOpt_(d.from, 'من تاريخ'), to = dateOpt_(d.to, 'إلى تاريخ');
  if (from && to && to < from) throw new Error('تاريخ النهاية قبل البداية');
  const accs = accounts_();
  const ap = accs.filter(function (a) { return a.sys === 'AP'; })[0];
  const prv = accs.filter(function (a) { return a.sys === 'PRV:' + sp.id; })[0];
  const poOf = {}; rows_('PO').forEach(function (p) { poOf[p.id] = p; });
  const mine = jlH_(d.hideRev).filter(function (l) {
    return (ap && l.acc === ap.id && (l.sup === sp.id || (!l.sup && poOf[l.ref] && poOf[l.ref].sup === sp.id))) || (prv && l.acc === prv.id);
  }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (String(a.jeNo) < String(b.jeNo) ? -1 : 1); });
  let opening = 0;
  mine.forEach(function (l) { if (from && l.date < from) opening = r2_(opening + l.cr - l.dr); });
  let bal = opening, tDr = 0, tCr = 0;
  const rows = [];
  mine.forEach(function (l) {
    if (from && l.date < from) return;
    if (to && l.date > to) return;
    bal = r2_(bal + l.cr - l.dr); tDr = r2_(tDr + l.dr); tCr = r2_(tCr + l.cr);
    const po = poOf[l.ref];
    const bill = (typeof AP_BILL !== 'undefined' && AP_BILL.indexOf(l.jt) >= 0);
    rows.push({ date: l.date, no: l.jeNo, type: bill ? 'فاتورة توريد' : (SUP_JT_[l.jt] || l.jt), po: po ? po.no : '', memo: l.memo || '', dr: l.dr, cr: l.cr, bal: bal });
  });
  return { sup: { id: sp.id, name: sp.name, phone: sp.phone || '', addr: sp.addr || '', tax: sp.tax || '' }, from: from, to: to, opening: opening, rows: rows, totalDr: tDr, totalCr: tCr, closing: bal, generated: today_(), hideRev: !!d.hideRev };
};

/* ============================ التفعيل ============================ */

API.enableAcc = function (u) {
  needAcc_(u, ['admin']);
  if (accLinked_()) throw new Error('الربط المحاسبي مُفعَّل بالفعل');
  if (!settings_().invLink) throw new Error('الربط المحاسبي يتطلب تفعيل ربط المخازن بالمشتريات (invLink) أولًا');
  if (!accounts_().length) {
    append_('Accounts', COA_SEED.map(function (a) {
      return { id: uid_(), code: a[0], name: a[1], type: a[2], grp: a[3], cash: a[4] ? 'true' : 'false', sys: a[5], active: 'true', updatedAt: nowIso_() };
    }));
  }
  ACC_SYS.forEach(accSys_);
  const day = today_();
  put_('Settings', { key: 'accStart', value: day });
  put_('Settings', { key: 'accLink', value: 'true' });

  // قيد افتتاحي تلقائي بالمخزون وأرصدة الموردين الحالية (ما تم استلامه ولم يُسدد)
  const inv = accSys_('INV'), ap = accSys_('AP'), vin = accSys_('VATIN'), oe = accSys_('OPEN_EQ');
  let stockV = 0;
  if (typeof stockMap_ === 'function') {
    const m = stockMap_(ledgerThrough_(today_()));
    Object.keys(m).forEach(function (k) { stockV = r2_(stockV + m[k].v); });
  }
  const lines = [];
  let totDr = 0, totCr = 0;
  const add = function (acc, dr, cr, o) { if (dr > 0 || cr > 0) { lines.push({ acc: acc, dr: dr, cr: cr, proj: (o && o.proj) || '', ref: (o && o.ref) || '', memo: (o && o.memo) || '' }); totDr = r2_(totDr + dr); totCr = r2_(totCr + cr); } };
  add(inv.id, stockV > 0 ? stockV : 0, stockV < 0 ? -stockV : 0, { memo: 'رصيد المخزون عند بدء التطبيق' });
  rows_('PO').forEach(function (p) {
    if (['مدفوع', 'ملغي', 'مسودة'].indexOf(p.st) >= 0) return;
    const items = J_(p.items), rec = J_(p.rec);
    let base = 0;
    items.forEach(function (x, i) { base = r2_(base + (+rec[i] || 0) * (+x.p || 0)); });
    if (!(base > 0)) return;
    const vat = r2_(base * (+p.vat || 0) / 100);
    const pj = projId_(p.proj);
    add(vin.id, vat, 0, { proj: pj, memo: 'ضريبة مدخلات ' + p.no });
    add(ap.id, 0, r2_(base + vat), { proj: pj, ref: p.id, memo: 'رصيد مورد ' + p.no });
  });
  const diff = r2_(totDr - totCr);
  if (diff < 0) add(oe.id, -diff, 0, { memo: 'رصيد افتتاحي' }); else if (diff > 0) add(oe.id, 0, diff, { memo: 'رصيد افتتاحي' });
  if (lines.length) createJE_(u, { date: day, type: 'OPENAP', memo: 'قيد افتتاحي تلقائي عند تفعيل الربط المحاسبي', lines: lines, st: 'مرحّل' });
  log_(u, 'تفعيل الربط المحاسبي', day, 'مخزون ' + stockV);
};

/* ============================ دليل الحسابات والفروع ============================ */

/* ترقيم الحسابات التلقائي (4 خانات): الخانة الأولى = النوع (1 أصول، 2 خصوم، 3 حقوق الملكية، 4 إيرادات، 5 مصروفات)،
   الخانة الثانية = المجموعة، الخانتان الأخيرتان = التسلسل بخطوة 10 (1110، 1120 ...). المجموعة الجديدة تأخذ أول رقم مجموعة فارغ للنوع. */
function accNextCode_(type, grp, all) {
  const T = { asset: 1, liability: 2, equity: 3, revenue: 4, expense: 5 }[type];
  if (!T) throw new Error('نوع الحساب غير صحيح');
  const four = function (a) { return /^\d{4}$/.test(a.code); };
  const used = {}, pfx = {}, cnt = {};
  all.forEach(function (a) { used[a.code] = 1; if (four(a)) pfx[a.code.slice(0, 2)] = 1; });
  // أكواد محجوزة لحسابات أدوار النظام التي تُنشأ عند أول استخدام (حتى لا يستولي عليها حساب عادي فيُربط بالدور بالخطأ)
  ['4130'].concat(typeof TRE_ACC_ !== 'undefined' ? Object.keys(TRE_ACC_).map(function (k) { return TRE_ACC_[k][0]; }) : [], typeof MFG_ACC_ !== 'undefined' ? Object.keys(MFG_ACC_).map(function (k) { return MFG_ACC_[k][0]; }) : []).forEach(function (c) { used[c] = 1; });
  all.forEach(function (a) { if (a.type === type && a.grp === grp && four(a) && a.code.charAt(0) === String(T)) { const p = a.code.slice(0, 2); cnt[p] = (cnt[p] || 0) + 1; } });
  let p = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x] || (x < y ? -1 : 1); })[0];
  if (!p) {
    for (let k = 1; k <= 9 && !p; k++) if (!pfx[String(T) + k]) p = String(T) + k;
    if (!p) throw new Error('لا توجد مجموعات فارغة لهذا النوع؛ استخدم مجموعة قائمة');
  }
  let mx = 0;
  all.forEach(function (a) { if (four(a) && a.code.slice(0, 2) === p && String(a.sys || '').indexOf('PRV:') !== 0) mx = Math.max(mx, +a.code); });
  const base = +p * 100;
  for (let n = Math.floor(Math.max(mx, base) / 10) * 10 + 10; n <= base + 90; n += 10) if (!used[String(n)]) return String(n);
  for (let n = base + 1; n <= base + 99; n++) if (!used[String(n)]) return String(n);
  throw new Error('امتلأت أكواد هذه المجموعة؛ اختر مجموعة أخرى');
}

// التحقق من الحساب الرئيسي ومنع الدورات داخل شجرة الحسابات.
function accParentValidate_(all, accountId, parentValue, type, current) {
  const parentId = s_(parentValue, 120);
  if (!parentId) return '';
  if (parentId === String(accountId || '')) throw new Error('لا يمكن اختيار الحساب نفسه حسابًا رئيسيًا له');
  const parent = all.filter(function (a) { return a.id === parentId; })[0];
  if (!parent) throw new Error('الحساب الرئيسي المحدد غير موجود في دليل الحسابات');
  if (parent.type !== type) throw new Error('يجب أن يكون الحساب الرئيسي من نفس نوع الحساب الفرعي');
  if (!isOn_(parent.active) && !(current && String(current.parentId || '') === parentId)) throw new Error('لا يمكن ربط الحساب بحساب رئيسي موقوف');

  // إذا كان الحساب المراد ربطه أحد أجداد الحساب الحالي فسيؤدي الاختيار إلى تكوين دورة.
  let node = parent;
  const seen = {};
  while (node) {
    if (node.id === String(accountId || '')) throw new Error('لا يمكن اختيار حساب فرعي تابع للحساب الحالي كحساب رئيسي له');
    if (seen[node.id]) throw new Error('توجد دورة غير صحيحة في تسلسل الحسابات؛ راجع شجرة الحسابات');
    seen[node.id] = true;
    const pid = String(node.parentId || '');
    node = pid ? all.filter(function (a) { return a.id === pid; })[0] || null : null;
  }
  return parentId;
}

API.saveAcc = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  let code = s_(d.code, 12);
  const name = s_(d.name, 120);
  if (!code) { // ترقيم تلقائي: رقم النوع + رقم المجموعة + تسلسل
    const ex = d.id ? accById_(String(d.id)) : null;
    if (ex) code = ex.code;
    else {
      const ty = String(d.type || ''), gp = s_(d.grp, 60);
      if (ACC_TYPES.indexOf(ty) < 0) throw new Error('نوع الحساب غير صحيح');
      if (!gp) throw new Error('اختر مجموعة الحساب');
      code = accNextCode_(ty, gp, accounts_());
    }
  }
  if (!/^[0-9A-Za-z.-]{2,12}$/.test(code)) throw new Error('كود الحساب: حروف/أرقام (2-12)');
  if (!name) throw new Error('أدخل اسم الحساب');
  const all = accounts_();
  if (all.some(function (a) { return a.id !== String(d.id || '') && a.code === code; })) throw new Error('كود الحساب مستخدم');
  if (all.some(function (a) { return a.id !== String(d.id || '') && a.name.trim() === name; })) throw new Error('اسم الحساب مستخدم');
  const type = String(d.type || '');
  if (ACC_TYPES.indexOf(type) < 0) throw new Error('نوع الحساب غير صحيح');
  const cash = (d.cash === true || d.cash === 'true') && type === 'asset';
  const active = (d.active === false || d.active === 'false') ? 'false' : 'true';
  const current = d.id ? all.filter(function (a) { return a.id === String(d.id); })[0] : null;
  if (d.id && !current) throw missing_();
  const parentId = accParentValidate_(all, current ? current.id : '', d.parentId, type, current);
  let r;
  if (d.id) {
    r = current;
    const children = all.filter(function (a) { return String(a.parentId || '') === r.id; });
    if (children.some(function (a) { return a.type !== type; })) throw new Error('لا يمكن تغيير نوع الحساب لوجود حسابات فرعية من النوع الحالي؛ انقل الحسابات الفرعية أولًا');
    if (active === 'false' && isOn_(r.active) && children.some(function (a) { return isOn_(a.active); })) throw new Error('لا يمكن إيقاف حساب رئيسي لديه حسابات فرعية نشطة؛ أوقف أو انقل الحسابات الفرعية أولًا');
    const lines = jl_();
    const used = lines.some(function (l) { return l.acc === r.id; });
    const legacyPrv = String(r.sys || '').indexOf('PRV:') === 0; // استثناء الحساب الوسيط القديم لمقدم التحصيل
    if (r.sys && (type !== r.type || code !== r.code || (active === 'false' && !legacyPrv))) throw new Error('حساب نظام: لا يمكن تغيير نوعه/كوده أو إيقافه');
    if (used && type !== r.type) throw new Error('لا يمكن تغيير نوع حساب عليه حركات');
    if (typeof bkRows_ === 'function' && bkRows_().some(function (b) { return b.acc === r.id; }) && (!cash || type !== 'asset')) throw new Error('هذا الحساب مرتبط ببنك/خزينة؛ لا يمكن إلغاء صفة النقدية أو تغيير نوعه');
    if (used && r.cash === 'true' && !cash) throw new Error('لا يمكن إلغاء صفة النقدية لحساب عليه حركات');
    // وجود حركات/رصيد لا يمنع إيقاف الحساب؛ تبقى القيود التاريخية كما هي، ويُمنع استخدام الحساب في الحركات الجديدة.
    Object.assign(r, { code: code, name: name, type: type, grp: s_(d.grp, 60), parentId: parentId, cash: cash ? 'true' : 'false', active: active, updatedAt: nowIso_() });
  } else {
    r = { id: uid_(), code: code, name: name, type: type, grp: s_(d.grp, 60), parentId: parentId, cash: cash ? 'true' : 'false', sys: '', active: 'true', updatedAt: nowIso_() };
  }
  put_('Accounts', r);
  // عند إيقاف حساب مستخدم تشغيليًا، أوقف الأكواد التابعة له والبنك/الخزينة المرتبطين به؛ لا تُحذف أي حركة تاريخية.
  if (d.id && active === 'false') {
    const stamp = nowIso_();
    if (SHEETS.AccrualCodes) rows_('AccrualCodes').filter(function (c) { return c.expenseAcc === r.id && isOn_(c.active); }).forEach(function (c) {
      c.active = 'false'; c.updatedAt = stamp; c.ver = (+c.ver || 1) + 1; put_('AccrualCodes', c);
      log_(u, 'إيقاف كود استحقاق مرتبط بحساب موقوف', c.code, c.name + ' — ' + r.code);
    });
    if (typeof bkRows_ === 'function') bkRows_().filter(function (b) { return b.acc === r.id && isOn_(b.active); }).forEach(function (b) {
      b.active = 'false'; b.updatedAt = stamp; b.ver = (+b.ver || 1) + 1; put_('Banks', b);
      log_(u, 'إيقاف بنك/خزينة لوقف الحساب المرتبط', b.code, b.name + ' — ' + r.code);
    });
  }
  log_(u, d.id ? 'تعديل حساب' : 'إضافة حساب', code, name);
};


// حذف حساب: العادي بلا حركات وغير مرتبط ببنك/دور؛ والحساب الوسيط القديم لمقدم التحصيل تُنقل حركاته إلى حساب المورد (الموردون + وسم المورد) ثم يُحذف
API.delAcc = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const r = accById_(String(d.id || ''));
  if (!r) throw missing_();
  const children = accounts_().filter(function (a) { return String(a.parentId || '') === r.id; });
  if (children.length) throw new Error('لا يمكن حذف حساب رئيسي مرتبط بحسابات فرعية؛ أعد ربط الحسابات الفرعية أولًا');
  const sys = String(r.sys || '');
  const lines = jl_().filter(function (l) { return l.acc === r.id; });
  if (sys.indexOf('PRV:') === 0) {
    const sid = sys.slice(4), ap = accSys_('AP');
    periodCheck_(today_());
    lines.forEach(function (l) { l.acc = ap.id; l.sup = sid; put_('JL', l); });
    rows_('JE').forEach(function (j) {
      const L = J_(j.lines); let ch = false;
      L.forEach(function (x) { if (x.acc === r.id) { x.acc = ap.id; x.sup = sid; ch = true; } });
      if (ch) { j.lines = JSON.stringify(L); put_('JE', j); }
    });
    del_('Accounts', r.id);
    log_(u, 'حذف حساب وسيط قديم', r.code, r.name + ' — نُقلت ' + lines.length + ' حركة إلى حساب المورد');
    return { moved: lines.length };
  }
  if (sys) throw new Error('حساب نظام: لا يُحذف');
  if (SHEETS.AccrualCodes && rows_('AccrualCodes').some(function (c) { return c.expenseAcc === r.id; })) throw new Error('الحساب مرتبط بكود استحقاق؛ غيّر ربط الكود أو أوقفه أولًا');
  if (lines.length) throw new Error('عليه حركات؛ أوقفه بدل الحذف');
  if (typeof bkRows_ === 'function' && bkRows_().some(function (b) { return b.acc === r.id; })) throw new Error('الحساب مرتبط ببنك/خزينة');
  del_('Accounts', r.id);
  log_(u, 'حذف حساب', r.code, r.name);
  return { moved: 0 };
};

/* ============================ ربط الحسابات بأدوار النظام (Account Determination) ============================
   كل دور (مخزون، موردون، ضريبة، إيراد مبيعات...) يشير إلى حساب واحد في دليل الحسابات. تغيير الربط يؤثر على القيود الجديدة فقط؛
   القيود القديمة تبقى على حساباتها. دورا المخزون والموردين مرتبطان بتسوية الأرصدة فلا يُنقلان بعد وجود حركات. */
var ACC_ROLE_SPEC = (typeof ACC_ROLE_SPEC === 'undefined') ? {} : ACC_ROLE_SPEC;
Object.assign(ACC_ROLE_SPEC, {
  INV: ['asset', 'المخزون', 'المخازن'],
  AP: ['liability', 'الموردون', 'المشتريات والمدفوعات'],
  VATIN: ['asset', 'ضريبة القيمة المضافة - مدخلات', 'المشتريات'],
  ISS_EXP: ['expense', 'مصروف صرف المواد', 'المخازن (الصرف)'],
  PROC_EXP: ['expense', 'مصروف الخدمات والأعمال', 'المشتريات (خدمات)'],
  INV_ADJ: ['expense', 'فروقات الجرد', 'المخازن (الجرد)'],
  PPV: ['expense', 'فروق أسعار المشتريات', 'فواتير المشتريات (فرق السعر عن أمر التوريد)'],
  AR: ['asset', 'العملاء (ذمم مدينة)', 'فواتير المبيعات'],
  SALES_REV: ['revenue', 'إيرادات المبيعات والخدمات', 'فواتير المبيعات'],
  VATOUT: ['liability', 'ضريبة القيمة المضافة - مخرجات', 'فواتير المبيعات'],
  CUST_ADV: ['liability', 'دفعات مقدمة من العملاء', 'عربون طلبات المناسبات'],
  COGS: ['expense', 'تكلفة البضاعة المباعة', 'فواتير المبيعات (تكلفة المخزون المباع)'],
  OPEN_EQ: ['equity', 'الرصيد الافتتاحي', 'الحسابات (الأرصدة الافتتاحية)']
});
API.saveAccMap = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const key = String(d.key || ''), spec = ACC_ROLE_SPEC[key];
  if (!spec) throw new Error('دور الربط غير معروف');
  const all = accounts_();
  const na = all.filter(function (a) { return a.id === String(d.acc || ''); })[0];
  if (!na) throw new Error('اختر حسابًا من الدليل');
  if (na.type !== spec[0]) throw new Error('نوع الحساب لا يناسب هذا الدور (المطلوب: ' + { asset: 'أصول', liability: 'خصوم', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' }[spec[0]] + ')');
  if (!isOn_(na.active)) throw new Error('الحساب موقوف');
  if (na.cash === 'true') throw new Error('لا يصح ربط حساب نقدية (خزينة/بنك) بهذا الدور');
  if (na.sys && na.sys !== key) throw new Error('الحساب مرتبط بالفعل بدور آخر (' + na.sys + ')؛ فُكّ ربطه أولًا بربط ذلك الدور بحساب آخر');
  const cur = all.filter(function (a) { return a.sys === key; })[0];
  if (cur && cur.id === na.id) return;
  if (ACC_LOCKED.indexOf(key) >= 0) {
    const lines = jl_();
    const touched = function (id) { return lines.some(function (l) { return l.acc === id; }); };
    if ((cur && touched(cur.id)) || touched(na.id)) throw new Error('لا يمكن نقل هذا الدور بعد وجود قيود على الحساب الحالي أو الجديد (يرتبط بتسوية المخزون/الموردين)');
  }
  if (cur) { cur.sys = ''; cur.updatedAt = nowIso_(); put_('Accounts', cur); }
  na.sys = key; na.updatedAt = nowIso_(); put_('Accounts', na);
  log_(u, 'ربط حساب بدور نظام', key, (cur ? cur.code + ' ← ' : '') + na.code + ' ' + na.name);
};

/* ============================ القيود اليدوية (مسودة ← ترحيل) ============================ */

function getJE_(id) {
  const j = find_('JE', String(id || ''));
  if (!j) throw missing_();
  return j;
}

/* ============================ الاستحقاقات والمصروفات المقدمة ============================ */
function ensurePrepaidAccount_() {
  let a = accounts_().filter(function (x) { return x.sys === 'PREPAID'; })[0];
  if (a) {
    if (a.type !== 'asset' || !isOn_(a.active)) throw new Error('حساب المصروفات المدفوعة مقدمًا غير صالح أو موقوف في دليل الحسابات');
    return a;
  }
  const all = accounts_();
  // في الأنظمة الحالية قد يكون كود 1260 مستخدمًا؛ لا نغيّر حسابًا قائمًا لمجرد تشابه الكود.
  const fixed = all.filter(function (x) { return x.code === '1260' && x.type === 'asset' && x.name === 'مصروفات مدفوعة مقدمًا'; })[0];
  if (fixed) {
    fixed.sys = 'PREPAID'; fixed.updatedAt = nowIso_(); put_('Accounts', fixed); return fixed;
  }
  const code = all.some(function (x) { return x.code === '1260'; }) ? accNextCode_('asset', 'أصول متداولة', all) : '1260';
  a = { id: uid_(), code: code, name: 'مصروفات مدفوعة مقدمًا', type: 'asset', grp: 'أصول متداولة', cash: 'false', sys: 'PREPAID', active: 'true', updatedAt: nowIso_() };
  put_('Accounts', a);
  return a;
}

function accrualMonthDate_(start, offset) {
  const p = String(start).split('-').map(Number);
  const ix = p[0] * 12 + (p[1] - 1) + (+offset || 0);
  const y = Math.floor(ix / 12), m = (ix % 12) + 1;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const day = Math.min(p[2], last);
  return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + day).slice(-2);
}

function accrualValidDate_(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const p = String(value).split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
}

function accrualInstallments_(start, end) {
  if (!accrualValidDate_(start) || !accrualValidDate_(end) || start > end) throw new Error('تاريخا بدء وانتهاء الاستحقاق غير صحيحين');
  const a = start.split('-').map(Number), b = end.split('-').map(Number);
  const diff = (b[0] - a[0]) * 12 + (b[1] - a[1]);
  if (diff < 0 || diff > 120) throw new Error('مدة الاستحقاق يجب ألا تتجاوز 121 شهرًا');
  if (accrualMonthDate_(start, diff) !== end) throw new Error('تاريخ الانتهاء يجب أن يطابق موعد الشهر الأخير وفق يوم تاريخ البدء');
  return diff + 1;
}

function accrualDraft_(value, journalDate, lines) {
  const v = typeof value === 'string' ? J_(value, null) : value;
  if (!v || !v.codeId) return null;
  const code = find_('AccrualCodes', String(v.codeId));
  if (!code || !isOn_(code.active)) throw new Error('كود الاستحقاق غير موجود أو موقوف');
  const exp = accById_(code.expenseAcc);
  if (!exp || exp.type !== 'expense' || !isOn_(exp.active)) throw new Error('حساب المصروف المرتبط بكود الاستحقاق غير موجود أو غير نشط');
  const start = String(v.startDate || v.start || ''), end = String(v.endDate || v.end || '');
  const installments = accrualInstallments_(start, end);
  if (start <= String(journalDate || '')) throw new Error('تاريخ بدء تحميل المصروف يجب أن يكون بعد تاريخ القيد الأصلي');
  const mappedLines = (lines || []).filter(function (l) { return l.acc === exp.id; });
  if (mappedLines.some(function (l) { return (+l.cr || 0) > 0; })) throw new Error('لا يمكن تحميل الاستحقاق على حساب المصروف إذا احتوى القيد على سطر دائن له');
  const basis = mappedLines.filter(function (l) { return (+l.dr || 0) > 0; });
  if (!basis.length) throw new Error('يجب أن يحتوي القيد على مبلغ مدين على حساب المصروف المرتبط بكود الاستحقاق: ' + exp.name);
  const cleanBasis = basis.map(function (l) {
    return { acc: l.acc, dr: r2_(l.dr), cr: 0, proj: l.proj || '', ref: l.ref || '', memo: l.memo || '', emp: l.emp || '', cc: l.cc || '', sup: l.sup || '', cust: l.cust || '', wh: l.wh || '' };
  });
  const total = cleanBasis.reduce(function (n, l) { return r2_(n + l.dr); }, 0);
  if (!(total > 0)) throw new Error('قيمة الاستحقاق يجب أن تكون أكبر من صفر');
  return { codeId: code.id, code: code.code, name: code.name, expenseAcc: exp.id, startDate: start, endDate: end, installments: installments, total: total, basis: cleanBasis };
}

function accrualSlice_(amount, count, index) {
  const cents = Math.round(r2_(amount) * 100); count = Math.max(1, +count || 1); index = +index || 0;
  const regular = Math.floor(cents / count), remainder = cents - regular * count;
  return r2_((regular + (index < remainder ? 1 : 0)) / 100);
}

API.saveAccrualCode = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const name = s_(d.name, 120);
  if (!name) throw new Error('أدخل اسم الاستحقاق');
  const expense = accById_(String(d.expenseAcc || ''));
  if (!expense || expense.type !== 'expense' || !isOn_(expense.active)) throw new Error('اختر حساب مصروف نشطًا من شجرة الحسابات');
  const active = d.active === false || d.active === 'false' ? 'false' : 'true';
  let row;
  if (d.id) {
    row = find_('AccrualCodes', String(d.id));
    if (!row) throw missing_();
    stale_(row, d);
    Object.assign(row, { name: name, expenseAcc: expense.id, active: active, updatedAt: nowIso_(), ver: (+row.ver || 1) + 1 });
  } else {
    if (rows_('AccrualCodes').some(function (x) { return String(x.name).trim() === name; })) throw new Error('اسم كود الاستحقاق مستخدم بالفعل');
    row = { id: uid_(), code: nextCode_('ACR', 4), name: name, expenseAcc: expense.id, active: active, by: u.username, byName: u.name, at: nowIso_(), updatedAt: nowIso_(), ver: 1 };
  }
  if (rows_('AccrualCodes').some(function (x) { return x.id !== row.id && String(x.name).trim() === name; })) throw new Error('اسم كود الاستحقاق مستخدم بالفعل');
  put_('AccrualCodes', row);
  log_(u, d.id ? 'تعديل كود استحقاق' : 'إضافة كود استحقاق', row.code, name + ' — ' + expense.code + ' · ' + expense.name);
  return { id: row.id, code: row.code };
};

API.delAccrualCode = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const row = find_('AccrualCodes', String(d.id || ''));
  if (!row) throw missing_();
  if (rows_('Accruals').some(function (x) { return x.codeId === row.id; })) throw new Error('لا يمكن حذف هذا الكود لارتباطه باستحقاقات حالية أو تاريخية؛ أوقفه بدل الحذف');
  if (rows_('JE').some(function (j) { const a = J_(j.accrual, null); return a && a.codeId === row.id && ['مسودة', 'مرفوض'].indexOf(j.st) >= 0; })) throw new Error('لا يمكن حذف الكود لأنه مستخدم في قيد غير مرحّل؛ عدّل القيد أو احذفه أولًا');
  del_('AccrualCodes', row.id);
  log_(u, 'حذف كود استحقاق', row.code, row.name);
};

API.saveJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager', 'accountant']);
  const type = JE_MANUAL.indexOf(d.type) >= 0 ? d.type : 'MAN';
  const date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('أدخل تاريخ القيد');
  periodCheck_(date);
  const memo = s_(d.memo, 300);
  if (!memo) throw new Error('اكتب بيان القيد');
  const lines = normLines_(d.lines, true);
  const ac = accrualDraft_(d.accrual, date, lines);
  if (ac && type !== 'MAN') throw new Error('خيار الاستحقاقات متاح للقيود اليومية اليدوية فقط');
  const acJson = ac ? JSON.stringify({ codeId: ac.codeId, code: ac.code, name: ac.name, expenseAcc: ac.expenseAcc, startDate: ac.startDate, endDate: ac.endDate, installments: ac.installments }) : '';
  if (d.id) {
    const j = getJE_(d.id);
    stale_(j, d);
    if (MANUAL_ONLY_(j) !== true) throw new Error('هذا قيد تلقائي ولا يُعدَّل');
    if (['مسودة', 'مرفوض'].indexOf(j.st) < 0) throw new Error('لا يمكن تعديل قيد مُرحَّل (اعكسه بقيد عكسي)');
    if (!(j.by === u.username || isAccMgr_(u))) throw new Error('يمكنك تعديل قيودك فقط');
    Object.assign(j, { date: date, type: type, memo: memo, lines: JSON.stringify(lines), accrual: acJson, st: 'مسودة', reason: '', updatedAt: nowIso_(), ver: (+j.ver || 1) + 1 });
    put_('JE', j);
    log_(u, 'تعديل قيد', j.no, memo);
    return { id: j.id, no: j.no };
  }
  const j = createJE_(u, { date: date, type: type, memo: memo, lines: lines, accrual: acJson, st: 'مسودة', manual: true });
  log_(u, 'إنشاء قيد (مسودة)', j.no, memo);
  ntfAp_('JE', j, function () { let s = 0; (Array.isArray(j.lines) ? j.lines : J_(j.lines)).forEach(function (l) { s += (+l.dr || 0); }); return r2_(s); }, function (v) { return v.role === 'admin' || v.acc === 'manager'; }, 'قيد بانتظار الترحيل', j.no + ' — ' + memo, 'je', j.id, u.username);
  return { id: j.id, no: j.no };
};

// تعديل قيد/سند مُرحَّل: لمدير النظام فقط، يستبدل أسطر الدفتر في مكانها ويُسجَّل قبل/بعد في سجل العمليات.
// يقتصر على القيود اليدوية والسندات (القيود التلقائية المرتبطة بمستند تُعدَّل من مستندها الأصلي)
API.editPostedJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin']);
  const j = getJE_(d.id);
  stale_(j, d);
  if (j.st !== 'مرحّل') throw new Error('هذا القيد ليس مُرحَّلًا');
  if (j.accrual || (SHEETS.Accruals && rows_('Accruals').some(function (a) { return a.jeId === j.id; }))) throw new Error('لا يمكن تعديل قيد مُرحَّل مرتبط بجدول استحقاقات؛ استخدم العكس المحاسبي حتى لا تختل التحميلات الشهرية');
  if (MANUAL_ONLY_(j) !== true) throw new Error('هذا قيد تلقائي مرتبط بمستند؛ يُعدَّل من المستند نفسه أو يُعكس');
  const date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('أدخل تاريخ القيد');
  periodCheck_(j.date); periodCheck_(date); // لا تعديل داخل فترة مقفلة (لا من تاريخه القديم ولا الجديد)
  const memo = s_(d.memo, 300);
  if (!memo) throw new Error('اكتب بيان القيد');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب التعديل');
  const lines = normLines_(d.lines, true);
  let dr = 0, cr = 0;
  lines.forEach(function (l) { dr = r2_(dr + l.dr); cr = r2_(cr + l.cr); });
  if (!(dr > 0) || Math.abs(dr - cr) > 0.004) throw new Error('القيد غير متوازن: مدين ' + dr + ' ≠ دائن ' + cr);
  const before = JSON.stringify(J_(j.lines)).slice(0, 700);
  rows_('JL').filter(function (l) { return l.jeId === j.id; }).forEach(function (l) { del_('JL', l.id); });
  Object.assign(j, { date: date, memo: memo, lines: JSON.stringify(lines), reason: 'عُدِّل: ' + reason, actBy: u.name, updatedAt: nowIso_(), ver: (+j.ver || 1) + 1 });
  put_('JE', j);
  appendJL_(j, lines);
  log_(u, 'تعديل قيد مُرحَّل', j.no, reason + ' | قبل: ' + before);
  return { id: j.id, no: j.no };
};

function MANUAL_ONLY_(j) { return JE_MANUAL.indexOf(j.type) >= 0 && !j.src; }

API.delJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager', 'accountant']);
  const j = getJE_(d.id);
  if (['مسودة', 'مرفوض'].indexOf(j.st) < 0 || !MANUAL_ONLY_(j)) throw new Error('لا يُحذف إلا القيد اليدوي غير المُرحَّل');
  if (!(j.by === u.username || isAccMgr_(u))) throw new Error('يمكنك حذف قيودك فقط');
  del_('JE', j.id);
  log_(u, 'حذف مسودة قيد', j.no, '');
};

API.rejectJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const j = getJE_(d.id);
  stale_(j, d);
  if (j.st !== 'مسودة') throw new Error('القيد ليس مسودة');
  if (j.by === u.username && u.role !== 'admin') throw new Error('لا يمكنك رفض قيد أعددته بنفسك');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب الرفض');
  Object.assign(j, { st: 'مرفوض', reason: reason, actBy: u.name, updatedAt: nowIso_(), ver: (+j.ver || 1) + 1 });
  put_('JE', j);
  log_(u, 'رفض قيد', j.no, reason);
  ntfTo_(j.by, 'قيد ' + j.no + ' مرفوض', reason, 'je', j.id, u.username);
};

API.postJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const j = getJE_(d.id);
  stale_(j, d);
  if (j.st !== 'مسودة' || !MANUAL_ONLY_(j)) throw new Error('القيد ليس مسودة يدوية');
  if (j.by === u.username && u.role !== 'admin') throw new Error('لا يمكنك ترحيل قيد أعددته بنفسك');
  periodCheck_(j.date);
  let lines = normLines_(J_(j.lines), true); // إعادة تحقق وقت الترحيل (حساب موقوف، فرع موقوف ...)
  let plan = null;
  const savedAccrual = J_(j.accrual, null);
  if (savedAccrual && savedAccrual.codeId) {
    const existingPlan = rows_('Accruals').filter(function (a) { return a.jeId === j.id; })[0] || null;
    if (existingPlan && existingPlan.st !== 'تجهيز') throw new Error('يوجد جدول استحقاق مرتبط بهذا القيد بالفعل؛ راجع الإعداد والإقفال');
    const ac = accrualDraft_(savedAccrual, j.date, lines);
    // التحقق من كل تواريخ التحميل قبل أي ترحيل؛ تُنشأ جميع قيود الأشهر (بما فيها المستقبلية) مع القيد الأصلي.
    for (let ai = 0; ai < ac.installments; ai++) periodCheck_(accrualMonthDate_(ac.startDate, ai));
    const prepaid = ensurePrepaidAccount_();
    const basis = ac.basis;
    // عند ترحيل القيد الأصلي يُحوَّل مدين حساب المصروف إلى أصل «مصروفات مدفوعة مقدمًا».
    // يُحمَّل حساب المصروف الفعلي على دفعاته الشهرية من خلال القيود التلقائية أدناه.
    lines = lines.map(function (l) {
      if (l.acc === ac.expenseAcc && (+l.dr || 0) > 0) return Object.assign({}, l, { acc: prepaid.id });
      return l;
    });
    lines = normLines_(lines, true);
    const id = existingPlan ? existingPlan.id : uid_();
    plan = existingPlan || {
      id: id, jeId: j.id, jeNo: j.no, codeId: ac.codeId, code: ac.code, name: ac.name,
      expenseAcc: ac.expenseAcc, prepaidAcc: prepaid.id, total: ac.total,
      startDate: ac.startDate, endDate: ac.endDate, installments: ac.installments,
      completed: 0, nextDate: ac.startDate, basis: JSON.stringify(basis), st: 'تجهيز',
      by: j.by || u.username, byName: j.byName || u.name, postedBy: u.username, postedByName: u.name,
      at: nowIso_(), updatedAt: nowIso_(), ver: 1, reason: ''
    };
    if (existingPlan) Object.assign(plan, { codeId: ac.codeId, code: ac.code, name: ac.name, expenseAcc: ac.expenseAcc, prepaidAcc: prepaid.id, total: ac.total, startDate: ac.startDate, endDate: ac.endDate, installments: ac.installments, completed: 0, nextDate: ac.startDate, basis: JSON.stringify(basis), postedBy: u.username, postedByName: u.name, updatedAt: nowIso_(), ver: (+existingPlan.ver || 1) + 1 });
    put_('Accruals', plan);
    j.accrual = JSON.stringify({ id: id, codeId: ac.codeId, code: ac.code, name: ac.name, expenseAcc: ac.expenseAcc, prepaidAcc: prepaid.id, startDate: ac.startDate, endDate: ac.endDate, installments: ac.installments, total: ac.total });
  }
  Object.assign(j, { lines: JSON.stringify(lines), st: 'مرحّل', actBy: u.name, reason: '', updatedAt: nowIso_(), ver: (+j.ver || 1) + 1 });
  put_('JE', j);
  appendJL_(j, lines);
  if (plan) {
    plan.st = 'نشط'; plan.updatedAt = nowIso_(); put_('Accruals', plan);
    log_(u, 'إنشاء جدول استحقاق', plan.code, plan.name + ' — ' + plan.total + ' / ' + plan.installments + ' أشهر — ' + plan.startDate + ' إلى ' + plan.endDate);
    // إثبات جميع دفعات الجدول فور ترحيل القيد الأصلي، حتى لو كانت تواريخها لم تحل بعد.
    // تبقى المعالجة اليومية كآلية استدراك آمنة للانقطاعات أو الجداول القديمة.
    try {
      processAccrualPlan_(plan, plan.endDate);
      plan.reason = ''; plan.updatedAt = nowIso_(); put_('Accruals', plan);
    } catch (acErr) {
      plan.reason = String(acErr && acErr.message || acErr).slice(0, 300); plan.updatedAt = nowIso_(); put_('Accruals', plan);
      log_(ACCRUAL_SYSTEM_USER_, 'تعذر استكمال تحميلات الاستحقاق المسبقة', plan.code, plan.reason);
    }
  }
  log_(u, 'ترحيل قيد', j.no, j.memo);
  ntfTo_(j.by, 'قيد ' + j.no + ' رُحِّل', j.memo, 'je', j.id, u.username);
};

// يعيد القيد العكسي المسجل لقيد أصلي، ويتحقق من عدم وجود أكثر من عكس واحد.
function accrualReversalOf_(original) {
  const found = rows_('JE').filter(function (x) { return String(x.rev || '') === 'of:' + original.id; });
  if (found.length > 1) throw new Error('يوجد أكثر من قيد عكسي للقيد ' + original.no + '؛ أوقفنا العملية لحماية الأرصدة وراجع سجل القيود.');
  const linked = original.rev ? find_('JE', String(original.rev)) : null;
  if (linked && String(linked.rev || '') !== 'of:' + original.id) throw new Error('مرجع القيد العكسي للقيد ' + original.no + ' غير متطابق؛ لم يتم إجراء أي تعديل.');
  if (found.length && linked && found[0].id !== linked.id) throw new Error('يوجد تعارض بين مرجع العكس وسجل القيود للقيد ' + original.no + '.');
  return found[0] || linked || null;
}

// يستدرك حالة توقف التنفيذ بعد إنشاء القيد العكسي وقبل تحديث حالة القيد الأصلي.
function adoptAccrualReversal_(original, reversal) {
  if (!reversal) return null;
  if (String(reversal.date) !== String(original.date)) throw new Error('تاريخ القيد العكسي للقيد ' + original.no + ' لا يطابق تاريخه الأصلي.');
  if (reversal.st !== 'مرحّل' || String(reversal.rev || '') !== 'of:' + original.id || reversal.type !== 'REV-' + original.type) throw new Error('القيد العكسي المرتبط بالقيد ' + original.no + ' غير مكتمل أو غير مطابق.');
  const ol = J_(original.lines, []), rl = J_(reversal.lines, []);
  if (!jeLinesBalancedForAudit_(ol) || !jeLinesBalancedForAudit_(rl) || !accrualInverseLinesMatch_(ol, rl)) throw new Error('تفاصيل القيد العكسي للقيد ' + original.no + ' لا تطابق القيد الأصلي.');
  if (!ledgerMatchesJE_(original, ol) || !ledgerMatchesJE_(reversal, rl)) throw new Error('دفتر الأستاذ لا يطابق القيد ' + original.no + ' أو قيده العكسي.');
  if (original.st !== 'معكوس' || String(original.rev || '') !== String(reversal.id)) {
    original.st = 'معكوس'; original.rev = reversal.id; original.updatedAt = nowIso_(); original.ver = (+original.ver || 1) + 1; put_('JE', original);
  }
  return reversal;
}

// مقارنة القيد الأصلي والعكسي على مستوى الحساب والأبعاد؛ يجب أن يكون كل مدين في الأصل دائنًا في العكس والعكس صحيحًا.
function accrualInverseLinesMatch_(originalLines, reversalLines) {
  const make = function (lines) {
    const map = {};
    (lines || []).forEach(function (l) {
      const key = JSON.stringify([l.acc || '', l.proj || '', l.ref || '', l.emp || '', l.cc || '', l.sup || '', l.cust || '', l.wh || '']);
      const v = map[key] || (map[key] = { dr: 0, cr: 0 });
      v.dr = r2_(v.dr + (+l.dr || 0)); v.cr = r2_(v.cr + (+l.cr || 0));
    });
    return map;
  };
  const a = make(originalLines), b = make(reversalLines), keys = {};
  Object.keys(a).forEach(function (k) { keys[k] = true; });
  Object.keys(b).forEach(function (k) { keys[k] = true; });
  return Object.keys(keys).every(function (k) {
    const x = a[k] || { dr: 0, cr: 0 }, y = b[k] || { dr: 0, cr: 0 };
    return Math.abs(x.dr - y.cr) <= 0.004 && Math.abs(x.cr - y.dr) <= 0.004;
  });
}

function accrualChildEntries_(plan) {
  const byId = {};
  rows_('JE').forEach(function (j) {
    if (j.src === 'ACCR' && String(j.srcId) === String(plan.id) && j.type === 'ACCR') byId[String(j.id)] = j;
  });
  const runs = SHEETS.AccrualRuns ? rows_('AccrualRuns').filter(function (r) { return String(r.accrualId) === String(plan.id); }) : [];
  const runDates = {};
  runs.forEach(function (r) {
    const runDateKey = String(r.dueDate || '');
    if (runDateKey && runDates[runDateKey]) throw new Error('يوجد أكثر من سجل تحميل للاستحقاق في التاريخ ' + runDateKey + '؛ أوقفنا العكس لتجنب التكرار.');
    if (runDateKey) runDates[runDateKey] = true;
    if (!r.jeId) {
      if (r.st === 'مرحّل' || r.st === 'معكوس') throw new Error('سجل تحميل بتاريخ ' + r.dueDate + ' مرحّل/معكوس لكنه لا يحتوي على رقم قيد؛ لم يتم عكس أي حركة.');
      return;
    }
    const child = find_('JE', String(r.jeId));
    if (!child) {
      if (r.st === 'مرحّل' || r.st === 'معكوس') throw new Error('سجل التحميل ' + r.dueDate + ' يشير إلى قيد غير موجود؛ لم يتم تنفيذ العكس حتى لا تختل الأرصدة.');
      return;
    }
    if (child.type !== 'ACCR' || (child.src === 'ACCR' && String(child.srcId) !== String(plan.id))) {
      throw new Error('مرجع سجل التحميل بتاريخ ' + r.dueDate + ' لا يطابق الاستحقاق ' + plan.code + '.');
    }
    if (String(child.date || '') !== String(r.dueDate || '')) {
      throw new Error('تاريخ قيد التحميل ' + child.no + ' لا يطابق تاريخ الدفعة المسجل (' + r.dueDate + ')؛ أوقفنا العكس لحماية الأرصدة.');
    }
    byId[String(child.id)] = child;
  });
  const children = Object.keys(byId).map(function (id) { return byId[id]; });
  children.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || String(a.no).localeCompare(String(b.no)); });
  for (let ci = 1; ci < children.length; ci++) {
    if (String(children[ci - 1].date) === String(children[ci].date)) {
      throw new Error('يوجد أكثر من قيد تحميل أصلي للاستحقاق في التاريخ ' + children[ci].date + '؛ أوقفنا العكس حتى لا تُعالج دفعة مكررة بصمت.');
    }
  }
  return { children: children, runs: runs };
}

// فحص نهائي بعد العكس: القيود الأصلية والعكسية يجب أن تتطابق سطرًا بسطر، ودفتر الأستاذ يجب أن يطابقها،
// وصافي كل حساب (وبالأخص حساب المصروفات المدفوعة مقدمًا) داخل حزمة الاستحقاق يجب أن يساوي صفرًا.
function auditAccrualReversal_(sourceJe, children, plan, runs) {
  const originals = [sourceJe].concat(children), netByAccount = {}, runByJe = {};
  (runs || []).forEach(function (r) { if (r.jeId) runByJe[String(r.jeId)] = r; });
  let checked = 0, reversedInstallments = 0;
  originals.forEach(function (original) {
    const reversal = accrualReversalOf_(original);
    if (!reversal) throw new Error('فشل فحص التسوية: لا يوجد قيد عكسي للقيد ' + original.no + '.');
    if (String(reversal.date) !== String(original.date)) throw new Error('فشل فحص التسوية: تاريخ عكس القيد ' + original.no + ' (' + reversal.date + ') لا يطابق تاريخ القيد الأصلي (' + original.date + ').');
    if (original.st !== 'معكوس' || reversal.st !== 'مرحّل') throw new Error('فشل فحص التسوية: حالة القيد أو قيده العكسي غير مكتملة للقيد ' + original.no + '.');
    if (String(original.rev || '') !== String(reversal.id) || String(reversal.rev || '') !== 'of:' + original.id) throw new Error('فشل فحص التسوية: مرجع العكس غير متطابق للقيد ' + original.no + '.');
    const ol = J_(original.lines, []), rl = J_(reversal.lines, []);
    if (!jeLinesBalancedForAudit_(ol) || !jeLinesBalancedForAudit_(rl)) throw new Error('فشل فحص التسوية: القيد ' + original.no + ' أو قيده العكسي غير متوازن.');
    if (!accrualInverseLinesMatch_(ol, rl)) throw new Error('فشل فحص التسوية: تفاصيل القيد العكسي لا تطابق القيد ' + original.no + ' حسابيًا وأبعاديًا.');
    if (!ledgerMatchesJE_(original, ol) || !ledgerMatchesJE_(reversal, rl)) throw new Error('فشل فحص التسوية: دفتر الأستاذ لا يطابق القيد ' + original.no + ' أو قيده العكسي.');
    [original, reversal].forEach(function (je) {
      rows_('JL').filter(function (l) { return String(l.jeId) === String(je.id); }).forEach(function (l) {
        netByAccount[l.acc] = r2_((netByAccount[l.acc] || 0) + (+l.dr || 0) - (+l.cr || 0));
      });
    });
    checked++;
    if (original !== sourceJe) {
      reversedInstallments++;
      const run = runByJe[String(original.id)];
      if (!run || run.st !== 'معكوس' || String(run.reversedJeId || '') !== String(reversal.id)) throw new Error('فشل فحص التسوية: سجل التحميل الشهري بتاريخ ' + original.date + ' لم يُحدَّث إلى حالة معكوس بصورة صحيحة.');
    }
  });
  const nonZero = Object.keys(netByAccount).filter(function (id) { return Math.abs(netByAccount[id]) > 0.004; });
  if (nonZero.length) {
    const details = nonZero.slice(0, 5).map(function (id) { const a = accById_(id); return (a ? a.code + ' ' + a.name : id) + ': ' + netByAccount[id].toFixed(2); }).join('، ');
    throw new Error('فشل فحص التسوية: بقي صافي غير صفري في حسابات حزمة الاستحقاق (' + details + '). ظل جدول الاستحقاق في حالة «قيد الإلغاء» لمنع أي تحميل جديد.');
  }
  const prepaidNet = r2_(netByAccount[String(plan.prepaidAcc)] || 0);
  if (Math.abs(prepaidNet) > 0.004) throw new Error('فشل فحص التسوية: رصيد المصروفات المدفوعة مقدمًا المتبقي من هذا الاستحقاق ' + prepaidNet.toFixed(2) + ' جنيه.');
  return { ok: true, checkedEntries: checked, reversedInstallments: reversedInstallments, prepaidBalance: prepaidNet };
}
function jeLinesBalancedForAudit_(lines) {
  if (!Array.isArray(lines) || lines.length < 2) return false;
  let dr = 0, cr = 0;
  lines.forEach(function (l) { dr = r2_(dr + (+l.dr || 0)); cr = r2_(cr + (+l.cr || 0)); });
  return dr > 0 && Math.abs(dr - cr) <= 0.004;
}

// إلغاء استحقاق كامل بطريقة قابلة للاستكمال: نوقف الجدول أولًا، نعكس كل تحميل قائم في تاريخه،
// ثم نعكس القيد الأصلي في تاريخه. لو انقطع التنفيذ يمكن إعادة الطلب دون تكرار القيود التي أُنشئت بالفعل.
function reverseAccrualBundle_(u, sourceJe, plan, reason, requestedDate) {
  const sourceDate = String(requestedDate || sourceJe.date || '');
  if (sourceDate !== String(sourceJe.date || '')) throw new Error('عكس قيد الاستحقاق يجب أن يكون بتاريخ القيد الأصلي (' + sourceJe.date + ')؛ وتُعكس التحميلات الشهرية كلٌ بتاريخ قيدها.');
  const bundle = accrualChildEntries_(plan), children = bundle.children, runs = bundle.runs;
  const sourceReversal = accrualReversalOf_(sourceJe);

  // تحقق مسبقًا من كل القيود والفترات قبل بدء العكس، إلا ما سبق عكسه فعلًا.
  if (sourceReversal) {
    adoptAccrualReversal_(sourceJe, sourceReversal);
  } else if (sourceJe.st === 'مرحّل') {
    periodCheck_(sourceDate);
    if (!jeLinesBalancedForAudit_(J_(sourceJe.lines, [])) || !ledgerMatchesJE_(sourceJe, J_(sourceJe.lines, []))) throw new Error('القيد الأصلي أو دفتر الأستاذ غير متطابق؛ أصلح سلامة القيد قبل عكس الاستحقاق.');
  } else {
    throw new Error('لا يمكن عكس الاستحقاق؛ حالة القيد الأصلي: ' + (sourceJe.st || 'غير محددة'));
  }

  children.forEach(function (child) {
    const reversal = accrualReversalOf_(child), childLines = J_(child.lines, []);
    if (reversal) {
      adoptAccrualReversal_(child, reversal);
    } else if (child.st === 'مرحّل') {
      periodCheck_(child.date);
      if (!jeLinesBalancedForAudit_(childLines) || !ledgerMatchesJE_(child, childLines)) throw new Error('قيد التحميل الشهري ' + child.no + ' أو دفتر الأستاذ غير متطابق؛ لم يبدأ عكس الاستحقاق.');
    } else {
      throw new Error('قيد التحميل الشهري ' + child.no + ' حالته ' + (child.st || 'غير محددة') + '؛ أصلح حالته قبل عكس الاستحقاق.');
    }
  });

  // أي سجل تحميل مرحّل يجب أن يشير إلى قيد عُثر عليه أعلاه؛ أما السجلات غير المرحلة فتُلغى مع الجدول.
  const childIds = {};
  children.forEach(function (c) { childIds[String(c.id)] = true; });
  runs.forEach(function (r) {
    if (r.jeId && !childIds[String(r.jeId)] && (r.st === 'مرحّل' || r.st === 'معكوس')) throw new Error('سجل التحميل بتاريخ ' + r.dueDate + ' يشير إلى قيد غير موجود ضمن الاستحقاق؛ لم يبدأ العكس.');
  });

  if (plan.st !== 'قيد الإلغاء' && plan.st !== 'ملغي') {
    plan.st = 'قيد الإلغاء'; plan.reason = reason; plan.nextDate = ''; plan.updatedAt = nowIso_(); put_('Accruals', plan);
  }

  // عكس قيود التحميل المنشأة بالفعل، وليس إنشاء عكوس للدفعات المستقبلية التي لم يُنشأ لها قيد.
  children.forEach(function (child) {
    let run = runs.filter(function (r) { return String(r.jeId) === String(child.id); })[0];
    if (!run) {
      run = { id: uid_(), accrualId: plan.id, dueDate: child.date, amount: J_(child.lines, []).filter(function (l) { return l.acc === plan.expenseAcc && (+l.dr || 0) > 0; }).reduce(function (sum, l) { return r2_(sum + l.dr); }, 0), jeId: child.id, jeNo: child.no, st: 'مرحّل', at: nowIso_(), reversedJeId: '', reason: 'استدراك سجل تحميل شهري مفقود', by: plan.by || '' };
      put_('AccrualRuns', run); runs.push(run);
    }
    let reversal = accrualReversalOf_(child);
    if (child.st === 'مرحّل') reversal = reverseJE_(u, child, 'عكس جدول الاستحقاق ' + plan.code + ': ' + reason, child.date);
    run.reversedJeId = reversal.id; run.st = 'معكوس'; run.reason = reason; put_('AccrualRuns', run);
  });

  let reversedSource = sourceReversal;
  if (sourceJe.st === 'مرحّل') reversedSource = reverseJE_(u, sourceJe, reason, sourceJe.date);
  if (!reversedSource) throw new Error('تعذر تحديد القيد العكسي للقيد الأصلي؛ جدول الاستحقاق ما زال في حالة قيد الإلغاء.');

  // لو تعثرت كتابة الحالة النهائية بعد إنشاء القيود، إعادة الطلب ستستكمل الفحص دون تكرار أي قيد.
  const audit = auditAccrualReversal_(sourceJe, children, plan, runs);
  plan.st = 'ملغي'; plan.reason = reason; plan.nextDate = ''; plan.updatedAt = nowIso_(); plan.ver = (+plan.ver || 1) + 1; put_('Accruals', plan);
  // إلغاء أي سجل شهري غير مرحّل مرتبط بالخطة حتى لا يظهر كمستحق بعد رد الاستحقاق.
  runs.forEach(function (run) {
    if (run.st !== 'معكوس') { run.st = 'ملغي'; run.reason = reason; put_('AccrualRuns', run); }
  });
  const unfinishedRuns = runs.filter(function (run) { return ['مرحّل', 'قيد التنفيذ', 'مجدول', 'مستحق', 'تجهيز'].indexOf(String(run.st || '')) >= 0; });
  if (unfinishedRuns.length) throw new Error('تم عكس القيود، لكن بقيت دفعات غير ملغاة في سجل الاستحقاق؛ ظل الجدول ملغيًا ويجب استكمال مراجعة هذه الدفعات: ' + unfinishedRuns.map(function (r) { return r.dueDate; }).join('، '));
  log_(u, 'عكس قيد مع استحقاقاته وتسوية أرصدتها', sourceJe.no, 'القيد العكسي ' + reversedSource.no + ' — عُكست ' + audit.reversedInstallments + ' تحميلات — أُلغيت الدفعات غير المنشأة — صافي المقدمات ' + audit.prepaidBalance.toFixed(2) + ' — ' + reason);
  return { reversal: reversedSource, audit: audit };
}

API.reverseJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const j = getJE_(d.id);
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب العكس');
  const plan = SHEETS.Accruals ? rows_('Accruals').filter(function (a) { return String(a.jeId) === String(j.id); })[0] : null;

  // إذا انقطع الطلب بعد عكس القيد الأصلي وقبل إنهاء الحالة، نسمح باستكمال التسوية دون إنشاء عكس جديد.
  if (plan) {
    if (j.st === 'مرحّل') stale_(j, d);
    else if (j.st === 'معكوس' && plan.st !== 'ملغي') {
      const existing = accrualReversalOf_(j);
      if (!existing) throw new Error('القيد الأصلي حالته معكوس لكن لا يوجد قيد عكسي مرتبط به؛ أوقفنا الاستكمال لحماية الدفاتر.');
    } else if (j.st === 'معكوس' && plan.st === 'ملغي') {
      const auditBundle = accrualChildEntries_(plan);
      const audit = auditAccrualReversal_(j, auditBundle.children, plan, auditBundle.runs);
      return { no: accrualReversalOf_(j).no, accrual: true, alreadyReversed: true, audit: audit };
    } else {
      throw new Error('لا يمكن عكس الاستحقاق؛ حالة القيد الأصلي: ' + (j.st || 'غير محددة'));
    }

    const requestedDate = String(d.revDate || j.date || '');
    const result = reverseAccrualBundle_(u, j, plan, reason, requestedDate);
    return { no: result.reversal.no, accrual: true, audit: result.audit };
  }

  stale_(j, d);
  if (j.st !== 'مرحّل') throw new Error('القيد ليس مُرحَّلًا أو سبق عكسه');
  if (!MANUAL_ONLY_(j)) throw new Error('قيد تلقائي: اعكس المستند المصدر وليس القيد');
  const r = reverseJE_(u, j, reason, String(d.revDate || revDate_()));
  log_(u, 'عكس قيد', j.no, 'بالقيد ' + r.no + ' — ' + reason);
  return { no: r.no };
};

API.payPO = function (u, d) {
  needLinked_();
  if (!canPay_(u)) throw new Error('غير مسموح لك بتسجيل سداد');
  const po = find_('PO', String(d.poId || ''));
  if (!po) throw new Error('أمر التوريد غير موجود');
  const date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('أدخل تاريخ السداد');
  periodCheck_(date);
  const amount = r2_(d.amount);
  if (!(amount > 0)) throw new Error('أدخل مبلغًا أكبر من صفر');
  const cash = accById_(d.acc);
  if (!cash || cash.cash !== 'true' || !isOn_(cash.active)) throw new Error('اختر حساب خزينة / بنك صحيحًا');
  const lines = jl_();
  const a = apMap_(lines, date)[po.id] || { b: 0, p: 0, o: 0 };
  if (amount > a.o + 0.004) throw new Error('المبلغ أكبر من المستحق على أمر التوريد (' + a.o + ')');
  if (bal_(lines, cash.id, date) - amount < -0.004) throw new Error('رصيد "' + cash.name + '" لا يكفي بتاريخ ' + date + ' (المتاح ' + bal_(lines, cash.id, date) + ')؛ سجّل الإيراد/الإيداع أو الرصيد الافتتاحي أولًا');
  const sup = find_('Suppliers', po.sup);
  const ap = accSys_('AP');
  const pay = { id: uid_(), no: next_('PAY'), date: date, po: po.id, poNo: po.no, sup: po.sup, supName: sup ? sup.name : '', acc: cash.id, amount: amount, ref: s_(d.ref, 80), note: s_(d.note, 300), st: 'مرحّل', by: u.username, byName: u.name, jeId: '', at: nowIso_(), ver: 1, reason: '' };
  const pj = projId_(po.proj);
  const je = createJE_(u, {
    date: date, type: 'PAY', src: 'PAY', srcId: pay.id, srcNo: pay.no, memo: 'سداد المورد ' + pay.supName + ' — ' + po.no + (pay.ref ? ' (' + pay.ref + ')' : ''),
    lines: [{ acc: ap.id, dr: amount, cr: 0, proj: pj, ref: po.id, memo: pay.no }, { acc: cash.id, dr: 0, cr: amount, proj: pj, memo: pay.no }], st: 'مرحّل'
  });
  pay.jeId = je.id;
  put_('Payments', pay);
  if (po.st === 'مستلم' && r2_(a.o - amount) <= 0.004) {
    po.st = 'مدفوع'; po.actBy = u.name; po.updatedAt = nowIso_(); po.ver = +po.ver + 1; put_('PO', po);
  }
  log_(u, 'سداد مورد', pay.no, po.no + ' — ' + amount);
  return { id: pay.id, no: pay.no };
};

API.reversePay = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const pay = find_('Payments', String(d.id || ''));
  if (!pay) throw missing_();
  if (pay.st !== 'مرحّل') throw new Error('الدفعة سبق عكسها');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب العكس');
  payReverseCore_(u, pay, reason);
};
// عكس دفعة سداد (يُستعمل من «عكس السداد» ومن إلغاء/إعادة فتح فاتورة مشتريات مسدَّدة)
function payReverseCore_(u, pay, reason) {
  const je = jeBySrc_('PAY', pay.id);
  if (!je) throw new Error('قيد الدفعة غير موجود');
  const r = reverseJE_(u, je, reason);
  Object.assign(pay, { st: 'معكوس', reason: reason, ver: (+pay.ver || 1) + 1 });
  put_('Payments', pay);
  if (typeof pinvPayRev_ === 'function') pinvPayRev_(pay);
  const po = find_('PO', pay.po);
  if (po && po.st === 'مدفوع') { po.st = 'مستلم'; po.actBy = u.name; po.updatedAt = nowIso_(); po.ver = +po.ver + 1; put_('PO', po); }
  log_(u, 'عكس سداد', pay.no, r.no + ' — ' + reason);
}

/* ============================ الإقفال ============================ */

function pendingAccrualsThrough_(date) {
  if (!SHEETS.Accruals) return [];
  return rows_('Accruals').filter(function (a) {
    return ['نشط', 'تجهيز', 'قيد الإلغاء'].indexOf(a.st) >= 0 && a.nextDate && a.nextDate <= date;
  });
}

API.closePeriod = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const date = String(d.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('أدخل تاريخ الإقفال');
  if (date > today_()) throw new Error('لا يمكن الإقفال بتاريخ مستقبلي');
  const s = settings_();
  if (s.closedTo && date <= s.closedTo) throw new Error('الفترة مُقفلة بالفعل حتى ' + s.closedTo);
  if (s.accStart && date < s.accStart) throw new Error('تاريخ الإقفال قبل بداية التطبيق المحاسبي');
  const open = rows_('JE').filter(function (j) { return ['مسودة', 'مرفوض'].indexOf(j.st) >= 0 && j.date <= date; });
  if (open.length) throw new Error('توجد ' + open.length + ' قيود غير مُرحَّلة بتاريخ ضمن الفترة (' + open[0].no + ')؛ رحّلها أو احذفها أولًا');
  const pending = pendingAccrualsThrough_(date);
  if (pending.length) throw new Error('توجد ' + pending.length + ' استحقاقات حان موعد تحميلها حتى ' + date + '؛ شغّل تحميل الاستحقاقات اليومي أو عالجها قبل إقفال الفترة. أول استحقاق: ' + pending[0].code + ' بتاريخ ' + pending[0].nextDate);
  put_('Settings', { key: 'closedTo', value: date });
  log_(u, 'إقفال فترة محاسبية', date, '');
};

API.lockRange = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const from = String(d.from || ''), to = String(d.to || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('أدخل تاريخ البداية والنهاية');
  if (from > to) throw new Error('تاريخ البداية بعد تاريخ النهاية');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب القفل');
  const open = rows_('JE').filter(function (j) { return ['مسودة', 'مرفوض'].indexOf(j.st) >= 0 && j.date >= from && j.date <= to; });
  if (open.length) throw new Error('توجد ' + open.length + ' قيود غير مُرحَّلة بتاريخ ضمن المدة (' + open[0].no + ')؛ رحّلها أو احذفها أولًا');
  const pending = pendingAccrualsThrough_(to);
  if (pending.length) throw new Error('توجد استحقاقات لم تُحمَّل بعد حتى ' + to + '؛ شغّل تحميل الاستحقاقات قبل قفل المدة. أول استحقاق: ' + pending[0].code + ' بتاريخ ' + pending[0].nextDate);
  const dup = rows_('PeriodLocks').filter(function (l) { return l.st === 'مقفلة' && l.from <= to && l.to >= from; })[0];
  if (dup) throw new Error('المدة تتقاطع مع مدة مقفلة من ' + dup.from + ' إلى ' + dup.to);
  put_('PeriodLocks', { id: uid_(), from: from, to: to, reason: reason, st: 'مقفلة', by: u.username, byName: u.name, at: nowIso_(), reopenBy: '', reopenAt: '', reopenReason: '' });
  log_(u, 'قفل فترة محددة', from + ' → ' + to, reason);
};
API.unlockRange = function (u, d) {
  needLinked_(); needAcc_(u, ['admin']);
  const l = find_('PeriodLocks', String(d.id || ''));
  if (!l || l.st !== 'مقفلة') throw new Error('المدة غير موجودة أو مفتوحة بالفعل');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب إعادة الفتح');
  l.st = 'مفتوحة'; l.reopenBy = u.name; l.reopenAt = nowIso_(); l.reopenReason = reason;
  put_('PeriodLocks', l);
  log_(u, 'فتح فترة محددة', l.from + ' → ' + l.to, reason);
};
// إعادة قفل مدة سبق فتحها (يمكن تكرار القفل والفتح أي عدد من المرات؛ كل مرة تُسجَّل في سجل العمليات)
API.relockRange = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager']);
  const l = find_('PeriodLocks', String(d.id || ''));
  if (!l) throw missing_();
  if (l.st === 'مقفلة') throw new Error('المدة مقفلة بالفعل');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب القفل');
  const open = rows_('JE').filter(function (j) { return ['مسودة', 'مرفوض'].indexOf(j.st) >= 0 && j.date >= l.from && j.date <= l.to; });
  if (open.length) throw new Error('توجد ' + open.length + ' قيود غير مُرحَّلة بتاريخ ضمن المدة (' + open[0].no + ')؛ رحّلها أو احذفها أولًا');
  const dup = rows_('PeriodLocks').filter(function (x) { return x.id !== l.id && x.st === 'مقفلة' && x.from <= l.to && x.to >= l.from; })[0];
  if (dup) throw new Error('المدة تتقاطع مع مدة مقفلة من ' + dup.from + ' إلى ' + dup.to);
  l.st = 'مقفلة'; l.reason = reason; l.by = u.username; l.byName = u.name; l.at = nowIso_();
  put_('PeriodLocks', l);
  log_(u, 'إعادة قفل فترة محددة', l.from + ' → ' + l.to, reason);
};
// حذف سجل مدة (مقفلة أو مفتوحة) نهائيًا من قائمة المدد؛ حذف مدة مقفلة يعني فتحها. مدير النظام فقط وبسبب إلزامي.
API.delLock = function (u, d) {
  needLinked_(); needAcc_(u, ['admin']);
  const l = find_('PeriodLocks', String(d.id || ''));
  if (!l) throw missing_();
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب الحذف');
  del_('PeriodLocks', l.id);
  log_(u, 'حذف مدة مقفلة/مفتوحة', l.from + ' → ' + l.to + ' (' + l.st + ')', reason);
};
API.reopenPeriod = function (u, d) {
  needLinked_(); needAcc_(u, ['admin']);
  const s = settings_();
  if (!s.closedTo) throw new Error('لا توجد فترة مُقفلة');
  const date = String(d.date || '');
  if (date !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('تاريخ غير صحيح');
  if (date !== '' && date >= s.closedTo) throw new Error('التاريخ الجديد يجب أن يكون أقدم من تاريخ الإقفال الحالي');
  const reason = s_(d.reason, 300);
  if (!reason) throw new Error('اكتب سبب إعادة الفتح');
  put_('Settings', { key: 'closedTo', value: date });
  log_(u, 'إعادة فتح فترة', date || '(الكل)', reason);
};

/* ============================ التشغيل الآلي للاستحقاقات ============================ */
var ACCRUAL_SYSTEM_USER_ = { username: 'system.accrual', name: 'النظام — تحميل الاستحقاقات', role: 'admin', acc: 'manager' };

function processAccrualPlan_(plan, throughDate) {
  if (!plan || plan.st !== 'نشط') return 0;
  throughDate = String(throughDate || today_());
  const sourceJe = find_('JE', String(plan.jeId || ''));
  if (!sourceJe || sourceJe.st !== 'مرحّل') throw new Error('القيد الأصلي للاستحقاق غير مرحّل؛ لا يمكن تنفيذ التحميل الشهري');
  const sourceLines = J_(sourceJe.lines, []), sourceLedger = rows_('JL').filter(function (l) { return l.jeId === sourceJe.id; });
  if (!ledgerMatchesJE_(sourceJe, sourceLines)) {
    sourceLedger.forEach(function (l) { del_('JL', l.id); });
    appendJL_(sourceJe, sourceLines); // استدراك آمن إذا انقطع الترحيل بعد حفظ القيد الأصلي أو اختلفت تفاصيل الدفتر.
  }
  const count = +plan.installments || 0;
  if (!(count > 0)) throw new Error('عدد دفعات الاستحقاق غير صالح');
  let completed = +plan.completed || 0, made = 0;
  while (completed < count) {
    const due = accrualMonthDate_(plan.startDate, completed);
    if (due > throughDate) break;
    const priorRun = rows_('AccrualRuns').filter(function (r) { return r.accrualId === plan.id && r.dueDate === due; })[0];
    if (priorRun) {
      completed++;
      plan.completed = completed; plan.nextDate = completed < count ? accrualMonthDate_(plan.startDate, completed) : '';
      if (completed >= count) plan.st = 'مكتمل';
      plan.updatedAt = nowIso_(); put_('Accruals', plan);
      continue;
    }
    // حماية إضافية من التكرار إذا نجح إنشاء القيد وتوقف التنفيذ قبل تسجيله في AccrualRuns.
    let je = rows_('JE').filter(function (j) { return j.src === 'ACCR' && j.srcId === plan.id && j.type === 'ACCR' && j.date === due; })[0];
    if (!je) {
      periodCheck_(due); // إن كانت الفترة مقفلة ينتظر الاستحقاق إعادة فتحها ولا يرحّل داخلها.
      const basis = J_(plan.basis, []), lines = [];
      const exp = accById_(plan.expenseAcc), prepaid = accById_(plan.prepaidAcc);
      if (!exp || exp.type !== 'expense' || !isOn_(exp.active)) throw new Error('حساب المصروف المرتبط بالاستحقاق غير موجود أو موقوف');
      if (!prepaid || prepaid.type !== 'asset' || !isOn_(prepaid.active)) throw new Error('حساب المصروفات المدفوعة مقدمًا غير موجود أو موقوف');
      basis.forEach(function (b) {
        const amount = accrualSlice_(b.dr, count, completed);
        if (!(amount > 0)) return;
        const memo = 'استحقاق ' + plan.code + ' — ' + due + ' — ' + plan.jeNo;
        const dims = { proj: b.proj || '', ref: b.ref || '', emp: b.emp || '', cc: b.cc || '', sup: b.sup || '', cust: b.cust || '', wh: b.wh || '' };
        lines.push(Object.assign({ acc: plan.expenseAcc, dr: amount, cr: 0, memo: b.memo || memo }, dims));
        lines.push(Object.assign({ acc: plan.prepaidAcc, dr: 0, cr: amount, memo: memo }, dims));
      });
      if (lines.length < 2) throw new Error('لم ينتج عن الاستحقاق قيد شهري صالح');
      je = createJE_(ACCRUAL_SYSTEM_USER_, { date: due, type: 'ACCR', src: 'ACCR', srcId: plan.id, srcNo: plan.code + ' / ' + due, memo: 'تحميل استحقاق ' + plan.name + ' عن ' + due + ' — القيد الأصلي ' + plan.jeNo, lines: lines, st: 'مرحّل' });
      // تُنسب الحركة لصاحب القيد الأصلي لأغراض نطاق «حركاتي فقط»، مع إظهار أن المُنشئ هو النظام.
      je.by = plan.by || 'system.accrual'; je.byName = 'النظام — تحميل الاستحقاقات'; je.actBy = 'النظام — تحميل الاستحقاقات'; put_('JE', je);
      log_(ACCRUAL_SYSTEM_USER_, 'تحميل استحقاق شهري', plan.code + ' / ' + due, je.no + ' — ' + je.memo);
    }
    const expectedLines = J_(je.lines, []), existingLedger = rows_('JL').filter(function (l) { return l.jeId === je.id; });
    if (!ledgerMatchesJE_(je, expectedLines)) {
      existingLedger.forEach(function (l) { del_('JL', l.id); });
      appendJL_(je, expectedLines);
    }
    // في حال توقف التنفيذ بعد إنشاء القيد الشهري وقبل تحديث بيانات صاحبه، استكمل الإسناد دون إنشاء قيد جديد.
    if (je.by !== (plan.by || 'system.accrual') || je.byName !== 'النظام — تحميل الاستحقاقات' || je.actBy !== 'النظام — تحميل الاستحقاقات') {
      je.by = plan.by || 'system.accrual'; je.byName = 'النظام — تحميل الاستحقاقات'; je.actBy = 'النظام — تحميل الاستحقاقات'; put_('JE', je);
    }
    const amount = J_(plan.basis, []).reduce(function (sum, b) { return r2_(sum + accrualSlice_(b.dr, count, completed)); }, 0);
    append_('AccrualRuns', [{ id: uid_(), accrualId: plan.id, dueDate: due, amount: amount, jeId: je.id, jeNo: je.no, st: 'مرحّل', at: nowIso_(), reversedJeId: '', reason: '', by: plan.by || '' }]);
    completed++; made++;
    plan.completed = completed; plan.nextDate = completed < count ? accrualMonthDate_(plan.startDate, completed) : '';
    if (completed >= count) plan.st = 'مكتمل';
    plan.updatedAt = nowIso_(); put_('Accruals', plan);
  }
  return made;
}

// مشغّل يومي من Google Apps Script. يعالج المواعيد المستحقة فقط، ويستدرك أي موعد فائت بعد انقطاع التشغيل.
function processAccrualsDaily() {
  if (!accLinked_() || !SHEETS.Accruals) return;
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  ctxBegin_(true);
  try {
    const today = today_();
    rows_('Accruals').filter(function (a) { return a.st === 'نشط' || a.st === 'تجهيز'; }).forEach(function (a) {
      try {
        if (a.st === 'تجهيز') {
          const source = find_('JE', String(a.jeId || ''));
          if (!source || source.st !== 'مرحّل') return; // ينتظر استكمال ترحيل القيد الأصلي.
          a.st = 'نشط'; a.updatedAt = nowIso_(); put_('Accruals', a);
        }
        processAccrualPlan_(a, today);
        if (a.reason) { a.reason = ''; a.updatedAt = nowIso_(); put_('Accruals', a); }
      } catch (e) {
        const issue = String(e && e.message || e).slice(0, 300), changed = a.reason !== issue;
        a.reason = issue; a.updatedAt = nowIso_(); put_('Accruals', a);
        if (changed) log_(ACCRUAL_SYSTEM_USER_, 'تعذر تحميل استحقاق', a.code, a.reason + ' — موعد ' + (a.nextDate || a.startDate));
      }
    });
    if (Object.keys(DIRTY_).length) bumpVer_();
  } finally {
    try { ctxEnd_(); } finally { lock.releaseLock(); }
  }
}

function installAccrualTrigger_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'processAccrualsDaily') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('processAccrualsDaily').timeBased().everyDays(1).atHour(2).create();
  return true;
}
function installDailyAccruals() {
  installAccrualTrigger_();
  Logger.log('تم تفعيل التحميل اليومي للاستحقاقات (التنفيذ اليومي في حدود الساعة 2 صباحًا حسب المنطقة الزمنية للمشروع)');
}

/* ============================ التقارير ============================ */

function reportRoles_(u) { needLinked_(); needAcc_(u, ['admin', 'manager', 'accountant', 'viewer']); }
function dateOpt_(v, name) {
  if (v === '' || v == null) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new Error(name + ' غير صحيح');
  return String(v);
}

// تقرير الاستحقاقات: صف مستقل لكل موعد تحميل شهري، مع احترام نطاق الفروع والمستخدم.
API.accrualReport = function (u, d) {
  reportRoles_(u);
  d = d || {};
  const from = dateOpt_(d.from, 'من تاريخ'), to = dateOpt_(d.to, 'إلى تاريخ');
  if (from && to && from > to) throw new Error('تاريخ البداية يجب ألا يتجاوز تاريخ النهاية');
  const codeId = String(d.codeId || ''), branch = String(d.proj || ''), planStatus = String(d.planStatus || ''), runStatus = String(d.runStatus || '');
  const q = String(d.q || '').trim().toLowerCase();
  const branchScope = branchLocked_(u) && !(scopeOn_(u) && u.scope.mine);
  if (branch && branch !== '-' && branchScope && !branchAllowed_(u, branch)) throw new Error('الفرع المحدد خارج نطاق صلاحياتك');

  const allProjects = projects_(), projectNames = {};
  allProjects.forEach(function (p) { projectNames[p.id] = p.name || p.code || ''; });
  const journalRows = rows_('JE'), journalMap = {};
  journalRows.forEach(function (j) { journalMap[j.id] = j; });
  const runMap = {};
  (SHEETS.AccrualRuns ? rows_('AccrualRuns') : []).forEach(function (r) { runMap[String(r.accrualId) + '|' + String(r.dueDate)] = r; });
  const today = today_(), rows = [], planIds = {};
  const plans = (SHEETS.Accruals ? rows_('Accruals') : []).slice();

  plans.forEach(function (plan) {
    if (codeId && String(plan.codeId || '') !== codeId) return;
    if (planStatus && String(plan.st || '') !== planStatus) return;
    if (scopeOn_(u) && u.scope.mine && String(plan.by || '') !== String(u.username || '')) return;

    const count = Math.max(0, +plan.installments || 0);
    if (!count) return;
    let basis = J_(plan.basis, []);
    // يُطبّق نطاق الفروع على تفاصيل المبلغ نفسه، لا على اسم الجدول فقط.
    if (branchScope) basis = basis.filter(function (b) { return b.proj && branchAllowed_(u, b.proj); });
    if (branch) basis = basis.filter(function (b) { return branch === '-' ? !b.proj : String(b.proj || '') === branch; });
    if ((branchScope || branch) && !basis.length) return;

    const source = journalMap[plan.jeId] || {};
    const projectIds = [];
    basis.forEach(function (b) { if (b.proj && projectIds.indexOf(b.proj) < 0) projectIds.push(b.proj); });
    const branchNames = projectIds.map(function (id) { return projectNames[id] || id; });
    const branchName = branchNames.length ? branchNames.join('، ') : 'غير موزع';
    const visibleTotal = r2_(basis.reduce(function (sum, b) { return sum + (+b.dr || 0); }, 0));
    const baseSearch = [plan.code, plan.name, plan.jeNo, source.no, source.memo, branchName].join(' ').toLowerCase();

    for (let i = 0; i < count; i++) {
      const due = accrualMonthDate_(plan.startDate, i);
      if (from && due < from) continue;
      if (to && due > to) continue;
      const run = runMap[String(plan.id) + '|' + due] || null;
      const amount = r2_(basis.reduce(function (sum, b) { return sum + accrualSlice_(+b.dr || 0, count, i); }, 0));
      let movementStatus;
      if (run) movementStatus = String(run.st || 'مرحّل');
      else if (String(plan.st || '') === 'ملغي') movementStatus = 'ملغي';
      else if (plan.reason) movementStatus = 'متعثر';
      else if (due <= today) movementStatus = 'مستحق غير مرحّل';
      else movementStatus = 'قادم';
      if (runStatus && movementStatus !== runStatus) continue;
      const searchText = (baseSearch + ' ' + (run ? run.jeNo || '' : '') + ' ' + (run ? run.reason || '' : '') + ' ' + due).toLowerCase();
      if (q && searchText.indexOf(q) < 0) continue;

      rows.push({
        planId: plan.id, codeId: plan.codeId, code: plan.code || '', name: plan.name || '',
        planStatus: plan.st || '', total: visibleTotal, sourceJeId: plan.jeId || '', sourceJeNo: plan.jeNo || source.no || '',
        sourceDate: source.date || '', sourceMemo: source.memo || '', startDate: plan.startDate || '', endDate: plan.endDate || '',
        dueDate: due, amount: amount, installment: i + 1, installments: count,
        status: movementStatus, runId: run ? run.id || '' : '', runJeId: run ? run.jeId || '' : '', runJeNo: run ? run.jeNo || '' : '',
        branch: branchName, reason: (run && run.reason) || plan.reason || '', nextDate: plan.nextDate || ''
      });
      planIds[plan.id] = 1;
    }
  });

  rows.sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : String(a.code).localeCompare(String(b.code)); });
  if (rows.length > 15000) throw new Error('نتائج التقرير تتجاوز 15,000 دفعة؛ ضيّق الفترة أو أضف كود استحقاق أو فرعًا محددًا');
  const totals = { plans: Object.keys(planIds).length, installments: rows.length, amount: 0, posted: 0, reversed: 0, due: 0, future: 0, cancelled: 0 };
  rows.forEach(function (r) {
    totals.amount = r2_(totals.amount + r.amount);
    if (r.status === 'مرحّل') totals.posted = r2_(totals.posted + r.amount);
    else if (r.status === 'معكوس') totals.reversed = r2_(totals.reversed + r.amount);
    else if (r.status === 'مستحق غير مرحّل' || r.status === 'متعثر') totals.due = r2_(totals.due + r.amount);
    else if (r.status === 'قادم') totals.future = r2_(totals.future + r.amount);
    else if (r.status === 'ملغي') totals.cancelled = r2_(totals.cancelled + r.amount);
  });
  return { rows: rows, totals: totals, filters: { from: from, to: to, codeId: codeId, proj: branch, planStatus: planStatus, runStatus: runStatus, q: q } };
};

// تجميع القيم الهرمية لدليل الحسابات. القيمة المباشرة لكل حساب تُحفظ منفصلة عن إجمالي فروعه.
// main = الحسابات الجذرية بإجمالي الفروع، sub = تفاصيل الحسابات الطرفية والحركات المباشرة على الآباء، all = الشجرة كاملة.
function accTreeCopy_(v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = {}; Object.keys(v).forEach(function (k) { o[k] = +v[k] || 0; }); return o;
  }
  return +v || 0;
}
function accTreeAdd_(a, b) {
  if ((a && typeof a === 'object') || (b && typeof b === 'object')) {
    const out = accTreeCopy_(a && typeof a === 'object' ? a : {});
    const src = b && typeof b === 'object' ? b : {};
    Object.keys(src).forEach(function (k) { out[k] = r2_((out[k] || 0) + (+src[k] || 0)); });
    return out;
  }
  return r2_((+a || 0) + (+b || 0));
}
function accTreeHasValue_(v) {
  if (v && typeof v === 'object') return Object.keys(v).some(function (k) { return Math.abs(+v[k] || 0) > 0.004; });
  return Math.abs(+v || 0) > 0.004;
}
function accTreeReport_(accs, direct, view) {
  view = ['main', 'sub', 'all'].indexOf(String(view || 'all')) >= 0 ? String(view || 'all') : 'all';
  const byId = {}, kids = {}, roots = [];
  accs.forEach(function (a) { byId[a.id] = a; kids[a.id] = []; });
  accs.forEach(function (a) {
    const p = byId[String(a.parentId || '')];
    if (p && p.id !== a.id && p.type === a.type) kids[p.id].push(a); else roots.push(a);
  });
  const sortCode = function (a, b) { return String(a.code).localeCompare(String(b.code)); };
  roots.sort(sortCode); Object.keys(kids).forEach(function (id) { kids[id].sort(sortCode); });
  const info = {}, stack = {};
  function calc(a, depth) {
    if (info[a.id]) return info[a.id];
    const own = accTreeCopy_(direct[a.id]);
    if (stack[a.id]) return { own: own, total: own, depth: depth, hasChildren: false };
    stack[a.id] = true;
    let total = accTreeCopy_(own);
    kids[a.id].forEach(function (ch) { total = accTreeAdd_(total, calc(ch, depth + 1).total); });
    delete stack[a.id];
    info[a.id] = { own: own, total: total, depth: depth, hasChildren: kids[a.id].length > 0 };
    return info[a.id];
  }
  roots.forEach(function (a) { calc(a, 0); });
  // استدراك للحسابات القديمة اليتيمة أو غير المتصلة بالجذر.
  accs.slice().sort(sortCode).forEach(function (a) { if (!info[a.id]) calc(a, 0); });
  const make = function (a, val, depth, extra) {
    return Object.assign({ id: a.id, code: a.code, name: a.name, type: a.type, parentId: a.parentId || '', depth: depth, hasChildren: kids[a.id].length > 0, isSubtotal: kids[a.id].length > 0, value: accTreeCopy_(val) }, extra || {});
  };
  const rows = [];
  function walkAll(a) {
    const n = info[a.id]; rows.push(make(a, n.hasChildren ? n.total : n.own, n.depth));
    kids[a.id].forEach(walkAll);
  }
  if (view === 'main') {
    roots.forEach(function (a) { const n = info[a.id]; rows.push(make(a, n.total, 0)); });
  } else if (view === 'all') {
    roots.forEach(walkAll);
    accs.slice().sort(sortCode).forEach(function (a) { if (!roots.some(function (r) { return r.id === a.id; }) && !info[a.id].hasChildren && !rows.some(function (r) { return r.id === a.id; })) rows.push(make(a, info[a.id].own, info[a.id].depth)); });
  } else {
    // عرض التفاصيل فقط: الحسابات الطرفية مباشرة، وأي حركة مباشرة على حساب أب تظهر في سطر مستقل حتى لا تضيع.
    function walkSub(a) {
      const n = info[a.id], children = kids[a.id];
      if (a.parentId) {
        // أظهر كل حساب فرعي بقيمته المباشرة، حتى إن كان هو نفسه حسابًا رئيسيًا لمستوى أدنى.
        rows.push(make(a, n.own, n.depth, { isSubtotal: false }));
      } else if (!children.length) {
        rows.push(make(a, n.own, n.depth, { isSubtotal: false }));
      } else if (accTreeHasValue_(n.own)) {
        rows.push({ id: a.id + '__direct', code: a.code + ' *', name: 'حركة مباشرة على ' + a.name, type: a.type, parentId: a.id, depth: n.depth + 1, hasChildren: false, isSubtotal: false, isDirectDetail: true, value: accTreeCopy_(n.own) });
      }
      children.forEach(walkSub);
    }
    roots.forEach(walkSub);
    accs.slice().sort(sortCode).forEach(function (a) { if (!rows.some(function (r) { return r.id === a.id || r.parentId === a.id; }) && !info[a.id].hasChildren) rows.push(make(a, info[a.id].own, info[a.id].depth)); });
  }
  return rows;
}

API.tb = function (u, d) {
  reportRoles_(u);
  const from = dateOpt_(d.from, 'من تاريخ'), to = dateOpt_(d.to, 'إلى تاريخ'), proj = String(d.proj || ''), zero = d.zero === true || d.zero === 'true';
  const accs = accounts_();
  const m = {};
  jl_().forEach(function (l) {
    if (proj && l.proj !== (proj === '-' ? '' : proj)) return;
    if (to && l.date > to) return;
    const o = m[l.acc] || (m[l.acc] = { open: 0, dr: 0, cr: 0 });
    if (from && l.date < from) o.open = r2_(o.open + l.dr - l.cr);
    else { o.dr = r2_(o.dr + l.dr); o.cr = r2_(o.cr + l.cr); }
  });
  let tOpen = 0, tDr = 0, tCr = 0;
  const rows = accs.sort(function (a, b) { return a.code < b.code ? -1 : 1; }).map(function (a) {
    const o = m[a.id] || { open: 0, dr: 0, cr: 0 };
    tOpen = r2_(tOpen + o.open); tDr = r2_(tDr + o.dr); tCr = r2_(tCr + o.cr);
    return { id: a.id, code: a.code, name: a.name, type: a.type, open: o.open, dr: o.dr, cr: o.cr, close: r2_(o.open + o.dr - o.cr) };
  }).filter(function (r) { return zero || r.open || r.dr || r.cr; });
  return { rows: rows, totals: { open: tOpen, dr: tDr, cr: tCr, close: r2_(tOpen + tDr - tCr) } };
};

API.gl = function (u, d) {
  reportRoles_(u);
  const acc = accById_(d.acc);
  if (!acc) throw new Error('اختر حسابًا');
  const from = dateOpt_(d.from, 'من تاريخ'), to = dateOpt_(d.to, 'إلى تاريخ'), proj = String(d.proj || '');
  let open = 0;
  const rows = [];
  const all = jlH_(d.hideRev).map(function (l, i) { l.i = i; return l; }).filter(function (l) { return l.acc === acc.id && (!proj || l.proj === (proj === '-' ? '' : proj)); });
  all.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.i - b.i; });
  let bal = 0;
  all.forEach(function (l) {
    if (to && l.date > to) return;
    if (from && l.date < from) { open = r2_(open + l.dr - l.cr); bal = open; return; }
    bal = r2_(bal + l.dr - l.cr);
    rows.push({ date: l.date, jeId: l.jeId, jeNo: l.jeNo, jt: l.jt, memo: l.memo, dr: l.dr, cr: l.cr, proj: l.proj, bal: bal });
  });
  return { acc: { id: acc.id, code: acc.code, name: acc.name, type: acc.type }, open: open, rows: rows, close: bal, hideRev: !!d.hideRev };
};

// قائمة الدخل: أعمدة حسب بُعد يختاره المستخدم (فرع / مركز تكلفة / موظف / مورد / عميل / مخزن) مع تصفية اختيارية ببُعد آخر
// (cls = cogs لحسابات تكلفة المبيعات). التصفية القيمة '-' = غير محدد
var IE_DIMS_ = ['proj', 'cc', 'emp', 'sup', 'cust', 'wh'];
function ieDimList_(k) {
  const R = function (sh, f) { return SHEETS[sh] ? rows_(sh).map(function (r) { return { id: r.id, name: f(r) }; }) : []; };
  const code = function (r) { return (r.code ? r.code + ' · ' : '') + r.name; };
  if (k === 'proj') return projects_().map(function (p) { return { id: p.id, name: code(p) }; });
  if (k === 'cc') return R('CostCenters', code);
  if (k === 'emp') return R('Employees', code);
  if (k === 'sup') return R('Suppliers', function (r) { return r.name; });
  if (k === 'cust') return R('Customers', code);
  if (k === 'wh') return R('Warehouses', function (r) { return r.name; });
  return [];
}
API.ie = function (u, d) {
  reportRoles_(u);
  const from = dateOpt_(d.from, 'من تاريخ'), to = dateOpt_(d.to, 'إلى تاريخ');
  const dim = IE_DIMS_.indexOf(d.dim) >= 0 ? d.dim : '';
  const fdim = IE_DIMS_.indexOf(d.fdim) >= 0 && d.fdim !== dim ? d.fdim : '', fval = fdim ? String(d.fval || '') : '';
  const view = ['main', 'sub', 'all'].indexOf(String(d.accountView || 'all')) >= 0 ? String(d.accountView || 'all') : 'all';
  const accs = accounts_().filter(function (a) { return a.type === 'revenue' || a.type === 'expense'; }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  const direct = {};
  accs.forEach(function (a) { direct[a.id] = {}; });
  jl_().forEach(function (l) {
    if ((from && l.date < from) || (to && l.date > to)) return;
    if (fdim && fval && (fval === '-' ? (l[fdim] || '') !== '' : (l[fdim] || '') !== fval)) return;
    const o = direct[l.acc] || (direct[l.acc] = {}), k = dim ? (l[dim] || '') : '';
    o[k] = r2_((o[k] || 0) + l.dr - l.cr);
  });
  const summary = { revenue: {}, cogs: {}, expense: {} };
  accs.forEach(function (a) {
    const sign = a.type === 'revenue' ? -1 : 1;
    const cls = a.type === 'expense' && (a.sys === 'COGS' || a.grp === 'تكلفة المبيعات') ? 'cogs' : '';
    const group = a.type === 'revenue' ? 'revenue' : (cls === 'cogs' ? 'cogs' : 'expense');
    Object.keys(direct[a.id] || {}).forEach(function (k) {
      const v = r2_(sign * direct[a.id][k]);
      direct[a.id][k] = v;
      summary[group][k] = r2_((summary[group][k] || 0) + v);
    });
  });
  const rows = accTreeReport_(accs, direct, view).map(function (r) {
    const sourceId = r.isDirectDetail ? r.parentId : r.id;
    const a = accs.filter(function (x) { return x.id === sourceId; })[0] || {};
    const byDim = r.value && typeof r.value === 'object' ? r.value : {};
    let total = 0; Object.keys(byDim).forEach(function (k) { total = r2_(total + (+byDim[k] || 0)); });
    return { id: r.id, code: r.code, name: r.name, type: r.type, cls: (r.type === 'expense' && (a.sys === 'COGS' || a.grp === 'تكلفة المبيعات')) ? 'cogs' : '', parentId: r.parentId, depth: r.depth, hasChildren: r.hasChildren, isSubtotal: r.isSubtotal, isDirectDetail: !!r.isDirectDetail, byProj: byDim, byDim: byDim, total: total };
  }).filter(function (r) { return r.total || Object.keys(r.byDim).some(function (k) { return r.byDim[k]; }); });
  const lists = {};
  IE_DIMS_.forEach(function (k) { lists[k] = ieDimList_(k); });
  if (typeof branchLocked_ === 'function' && branchLocked_(u)) lists.proj = lists.proj.filter(function (p) { return branchAllowed_(u, p.id); });
  return { rows: rows, summary: summary, accountView: view, dim: dim, fdim: fdim, fval: fval, cols: dim ? lists[dim] : [], projects: lists.proj, lists: lists };
};

API.bs = function (u, d) {
  reportRoles_(u);
  const to = dateOpt_(d.to, 'التاريخ');
  const view = ['main', 'sub', 'all'].indexOf(String(d.accountView || 'all')) >= 0 ? String(d.accountView || 'all') : 'all';
  const lines = jl_();
  let rev = 0, exp = 0;
  const sec = { asset: [], liability: [], equity: [] };
  const sums = { asset: 0, liability: 0, equity: 0 };
  const allAccs = accounts_().sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  const direct = {};
  allAccs.forEach(function (a) {
    const b = bal_(lines, a.id, to); direct[a.id] = b;
    if (a.type === 'revenue') rev = r2_(rev - b);
    else if (a.type === 'expense') exp = r2_(exp + b);
    else if (a.type === 'asset') sums.asset = r2_(sums.asset + b);
    else if (a.type === 'liability') sums.liability = r2_(sums.liability - b);
    else if (a.type === 'equity') sums.equity = r2_(sums.equity - b);
  });
  ['asset', 'liability', 'equity'].forEach(function (type) {
    const typed = allAccs.filter(function (a) { return a.type === type; });
    sec[type] = accTreeReport_(typed, direct, view).map(function (r) {
      const v = type === 'asset' ? (+r.value || 0) : r2_(-(+r.value || 0));
      return { id: r.id, code: r.code, name: r.name, parentId: r.parentId, depth: r.depth, hasChildren: r.hasChildren, isSubtotal: r.isSubtotal, isDirectDetail: !!r.isDirectDetail, v: v };
    }).filter(function (r) { return Math.abs(r.v) > 0.004; });
  });
  const profit = r2_(rev - exp);
  return { assets: sec.asset, liabilities: sec.liability, equity: sec.equity, accountView: view, profit: profit, totals: { assets: sums.asset, liabilities: sums.liability, equity: r2_(sums.equity + profit), le: r2_(sums.liability + sums.equity + profit) } };
};

API.apAging = function (u, d) {
  reportRoles_(u);
  const to = dateOpt_(d.to, 'التاريخ') || today_();
  const lines = jl_().filter(function (l) { return l.date <= to; });
  const list = apList_(lines).filter(function (x) { return x.o > 0.004; });
  // فواتير المشتريات المباشرة (بلا أمر توريد) غير المسددة
  if (SHEETS.PInv) {
    const sn = {}, al = autoAlloc_('sup').byInv; rows_('Suppliers').forEach(function (z) { sn[z.id] = z.name; });
    rows_('PInv').forEach(function (v) {
      if (v.po || ['مرحّل', 'مدفوع جزئيًا'].indexOf(v.st) < 0 || v.date > to) return;
      const o = r2_(+v.total - (+v.paid || 0) - (al[v.id] || 0));
      if (o > 0.004) list.push({ po: '', no: v.no, sup: v.sup, supName: sn[v.sup] || '', proj: '', first: v.date, o: o });
    });
  }
  const t0 = Date.parse(to + 'T00:00:00Z');
  const rows = list.map(function (x) {
    const age = x.first ? Math.max(0, Math.round((t0 - Date.parse(x.first + 'T00:00:00Z')) / 864e5)) : 0;
    return { po: x.po, no: x.no, sup: x.sup, supName: x.supName, proj: x.proj, first: x.first, age: age, bucket: age <= 30 ? 0 : age <= 60 ? 1 : age <= 90 ? 2 : 3, o: x.o };
  });
  const bk = [0, 0, 0, 0];
  rows.forEach(function (r) { bk[r.bucket] = r2_(bk[r.bucket] + r.o); });
  return { rows: rows, buckets: bk, total: r2_(bk[0] + bk[1] + bk[2] + bk[3]) };
};

// فحص سلامة الدفتر: التوازن، مطابقة المخزون والموردين مع المديولين المصدر
API.acctCheck = function (u) {
  needLinked_(); needAcc_(u, ['admin', 'manager', 'viewer']);
  const issues = [];
  const lines = jl_();
  const jes = rows_('JE');
  const byJe = {};
  lines.forEach(function (l) { (byJe[l.jeId] = byJe[l.jeId] || []).push(l); });
  let dr = 0, cr = 0;
  lines.forEach(function (l) { dr = r2_(dr + l.dr); cr = r2_(cr + l.cr); });
  if (Math.abs(dr - cr) > 0.004) issues.push('ميزان المراجعة غير متوازن: مدين ' + dr + ' ودائن ' + cr);
  const jeIds = {};
  jes.forEach(function (j) {
    jeIds[j.id] = 1;
    if (['مرحّل', 'معكوس'].indexOf(j.st) < 0) return;
    const mine = byJe[j.id] || [];
    const jl = J_(j.lines);
    let a = 0, b = 0, c = 0, e = 0;
    mine.forEach(function (l) { a = r2_(a + l.dr); b = r2_(b + l.cr); });
    jl.forEach(function (l) { c = r2_(c + (+l.dr || 0)); e = r2_(e + (+l.cr || 0)); });
    if (Math.abs(a - b) > 0.004) issues.push('قيد غير متوازن في الدفتر: ' + j.no);
    if (Math.abs(a - c) > 0.004 || Math.abs(b - e) > 0.004 || mine.length !== jl.length) issues.push('أسطر القيد ' + j.no + ' لا تطابق الدفتر');
  });
  Object.keys(byJe).forEach(function (k) { if (!jeIds[k]) issues.push('حركة دفتر بلا قيد: ' + byJe[k][0].jeNo); });
  const accIds = {};
  accounts_().forEach(function (a) { accIds[a.id] = a; });
  lines.forEach(function (l) { if (!accIds[l.acc]) issues.push('حركة على حساب غير موجود في ' + l.jeNo); });

  // المخزون: رصيد حساب المخزون = قيمة دفتر المخزون
  if (typeof stockMap_ === 'function') {
    const m = stockMap_(ledger_());
    let sv = 0;
    Object.keys(m).forEach(function (k) { sv = r2_(sv + m[k].v); });
    const invAcc = accounts_().filter(function (a) { return a.sys === 'INV'; })[0];
    const gl = invAcc ? bal_(lines, invAcc.id) : 0;
    if (Math.abs(gl - sv) > 0.011) issues.push('رصيد حساب المخزون (' + gl + ') لا يساوي قيمة دفتر المخزون (' + sv + ')');
  }
  // الموردون: رصيد الحساب = مجموع المستحق على أوامر التوريد، ولا مستحق سالب
  const apAcc = accounts_().filter(function (a) { return a.sys === 'AP'; })[0];
  const am = apMap_(lines);
  let so = 0;
  Object.keys(am).forEach(function (k) {
    so = r2_(so + am[k].o);
    if (am[k].o < -0.004) issues.push('مستحق سالب على أمر توريد ' + k);
  });
  const noRef = lines.filter(function (l) { return apAcc && l.acc === apAcc.id && !l.ref && !l.sup; }).length;
  if (noRef) issues.push('حركات على حساب الموردين بدون أمر توريد: ' + noRef);
  // العملاء: رصيد حساب العملاء = فواتير مرحّلة − تحصيلات سارية، ولكل فاتورة مرحّلة قيد
  const arAcc = accounts_().filter(function (a) { return a.sys === 'AR'; })[0];
  if (arAcc && SHEETS.SInv) {
    let exp = 0;
    rows_('SInv').forEach(function (x) {
      if (['مرحّل', 'مقبوض جزئيًا', 'مقبوض'].indexOf(x.st) >= 0) { exp = r2_(exp + (+x.total || 0)); if (!x.je) issues.push('فاتورة مبيعات مرحّلة بلا قيد: ' + x.no); }
    });
    rows_('Receipts').forEach(function (x) { if (x.st === 'مرحّل') exp = r2_(exp - (+x.amount || 0)); });
    if (Math.abs(bal_(lines, arAcc.id) - exp) > 0.011) issues.push('رصيد حساب العملاء لا يساوي فواتير المبيعات المرحّلة مطروحًا منها التحصيلات (' + bal_(lines, arAcc.id) + ' بدل ' + exp + ')');
  }
  let provNet = 0; // ما لنا عند مقدمي التحصيل (مدين) داخل حساب الموردين
  lines.forEach(function (l) { if (apAcc && l.acc === apAcc.id && l.sup) provNet = r2_(provNet + l.dr - l.cr); });
  if (apAcc && Math.abs(-bal_(lines, apAcc.id) - (so - provNet)) > 0.011) issues.push('رصيد حساب الموردين لا يساوي مجموع المستحق على أوامر التوريد مطروحًا منه مستحقاتك لدى مقدمي التحصيل');
  if (typeof bankCheck_ === 'function') bankCheck_().forEach(function (m) { issues.push(m); });
  if (typeof mfgCheck_ === 'function') mfgCheck_().forEach(function (m) { issues.push(m); });
  // الدفعات: كل دفعة مرحّلة لها قيد، والمعكوسة معكوس قيدها
  rows_('Payments').forEach(function (p) {
    const je = jes.filter(function (j) { return j.src === 'PAY' && j.srcId === p.id && j.type === 'PAY'; })[0];
    if (!je) { issues.push('دفعة بلا قيد: ' + p.no); return; }
    if (p.st === 'مرحّل' && je.st !== 'مرحّل') issues.push('دفعة مرحّلة وقيدها غير مرحّل: ' + p.no);
    if (p.st === 'معكوس' && je.st !== 'معكوس') issues.push('دفعة معكوسة وقيدها غير معكوس: ' + p.no);
    const jl = J_(je.lines).filter(function (l) { return (+l.dr) > 0; })[0];
    if (!jl || Math.abs((+jl.dr) - (+p.amount)) > 0.004) issues.push('مبلغ الدفعة ' + p.no + ' لا يطابق قيدها');
  });
  // حسابات النقدية لا تكون سالبة
  accounts_().filter(function (a) { return a.cash === 'true'; }).forEach(function (a) {
    if (bal_(lines, a.id) < -0.004) issues.push('رصيد سالب في حساب نقدية: ' + a.name);
  });
  return { issues: issues, lines: lines.length, entries: jes.length };
};

/* ============================ ربط المديولات (تُستدعى من المخازن والمشتريات) ============================ */

// قبل أي ترحيل مخزني: تأكد أن الفترة مفتوحة وأن حسابات النظام موجودة (حتى لا يفشل القيد بعد كتابة الحركة)
function accPre_(date) {
  if (!accLinked_()) return;
  periodCheck_(date);
  ACC_SYS.forEach(accSys_);
}

// استلام مخزني: مدين مخزون/مصروف خدمات + ضريبة مدخلات، دائن موردون
function accGrn_(u, doc, po, lines) {
  if (!accLinked_()) return;
  let stockV = 0, svcV = 0;
  const byAcc = {}, assets = [];
  lines.forEach(function (l) {
    if (!l.ns) { stockV = r2_(stockV + l.v); return; }
    // نوع الصنف يحدد الحساب: خدمة → مصروف الخدمات، مستهلك → مصروف المواد، أصل → الأصول الثابتة (أو حساب الصنف)
    const k = l.kind || 'خدمة';
    const acc = l.acc ? l.acc : (k === 'أصل' ? treAcc_('FA').id : (k === 'مستهلك' ? accSys_('ISS_EXP').id : accSys_('PROC_EXP').id));
    byAcc[acc] = r2_((byAcc[acc] || 0) + l.v); svcV = r2_(svcV + l.v);
    if (k === 'أصل') assets.push(l);
  });
  const base = r2_(stockV + svcV);
  const vat = r2_(base * (+po.vat || 0) / 100);
  const pj = projId_(po.proj);
  const L = [];
  if (stockV > 0) L.push({ acc: accSys_('INV').id, dr: stockV, cr: 0, proj: pj, memo: doc.no });
  Object.keys(byAcc).forEach(function (a) { if (byAcc[a] > 0) L.push({ acc: a, dr: byAcc[a], cr: 0, proj: pj, memo: doc.no }); });
  if (vat > 0) L.push({ acc: accSys_('VATIN').id, dr: vat, cr: 0, proj: pj, memo: doc.no });
  const tot = r2_(base + vat);
  if (tot > 0) {
    L.push({ acc: accSys_('AP').id, dr: 0, cr: tot, proj: pj, ref: po.id, memo: doc.no });
    const je = createJE_(u, { date: doc.date, type: 'GRN', src: 'GRN', srcId: doc.id, srcNo: doc.no, memo: 'استلام ' + doc.no + ' على ' + po.no + ' — ' + (doc.party || ''), lines: L, st: 'مرحّل' });
    // أصناف من نوع «أصل»: تُسجَّل في سجل الأصول الثابتة (وحدة بوحدة) بقيد الاقتناء نفسه فلا يتكرر الترحيل
    assets.forEach(function (l) {
      const n = (l.q === Math.floor(l.q) && l.q <= 200) ? l.q : 1, each = r2_(l.v / n);
      for (let i = 0; i < n; i++) {
        put_('Assets', { id: uid_(), code: nextCode_('FA', 4), name: l.d, cat: '', acqDate: doc.date, cost: each, salvage: 0, life: l.life || 60, loc: '', custodian: '', proj: pj, st: 'عامل', accDep: 0, depTo: '', jeAcq: je.id, dispDate: '', dispAmt: '', dispJe: '', note: 'من استلام ' + doc.no + ' (' + po.no + ')', by: u.username, at: nowIso_(), ver: 1, dep1: '' });
      }
    });
  }
  // أمر بلا قيمة مستحقة: لا شيء للسداد
  if (po.st === 'مستلم') {
    const a = apMap_(jl_())[po.id] || { o: 0 };
    if (a.o <= 0.004) po.st = 'مدفوع';
  }
}

// صرف: مدين مصروف مواد (حسب الفرع)، دائن مخزون
function accIss_(u, doc, lines) {
  if (!accLinked_()) return;
  const v = r2_(lines.reduce(function (s, l) { return s + l.v; }, 0));
  if (!(v > 0)) return;
  const pj = projId_(doc.proj);
  createJE_(u, {
    date: doc.date, type: 'ISS', src: 'ISS', srcId: doc.id, srcNo: doc.no, memo: 'صرف ' + doc.no + (doc.party ? ' — ' + doc.party : ''),
    lines: [{ acc: accSys_('ISS_EXP').id, dr: v, cr: 0, proj: pj, memo: doc.no }, { acc: accSys_('INV').id, dr: 0, cr: v, proj: pj, memo: doc.no }], st: 'مرحّل'
  });
}

function accOpn_(u, doc, lines) {
  if (!accLinked_()) return;
  const v = r2_(lines.reduce(function (s, l) { return s + r2_(l.q * l.c); }, 0));
  if (!(v > 0)) return;
  createJE_(u, {
    date: doc.date, type: 'OPN', src: 'OPN', srcId: doc.id, srcNo: doc.no, memo: 'رصيد افتتاحي مخزني ' + doc.no,
    lines: [{ acc: accSys_('INV').id, dr: v, cr: 0, memo: doc.no }, { acc: accSys_('OPEN_EQ').id, dr: 0, cr: v, memo: doc.no }], st: 'مرحّل'
  });
}

// جرد: صافي الفرق بين زيادة ونقص
function accCnt_(u, doc, lines) {
  if (!accLinked_()) return;
  const net = r2_(lines.reduce(function (s, l) { return s + (+l.v || 0); }, 0));
  if (Math.abs(net) < 0.004) return;
  const inv = accSys_('INV').id, adj = accSys_('INV_ADJ').id, a = Math.abs(net);
  createJE_(u, {
    date: today_(), type: 'CNT', src: 'CNT', srcId: doc.id, srcNo: doc.no, memo: 'تسوية جرد ' + doc.no,
    lines: net > 0 ? [{ acc: inv, dr: a, cr: 0, memo: doc.no }, { acc: adj, dr: 0, cr: a, memo: doc.no }] : [{ acc: adj, dr: a, cr: 0, memo: doc.no }, { acc: inv, dr: 0, cr: a, memo: doc.no }], st: 'مرحّل'
  });
}

// قبل عكس استلام/صرف: القيد المصدر لازم موجود (وإلا المستند سابق للتفعيل)، ولا يتجاوز المسدد المستحق
function accRevPre_(doc) {
  if (!accLinked_()) return;
  periodCheck_(revDate_());
  const je = jeBySrc_(doc.type, doc.id);
  if (!je) throw new Error('هذا المستند سابق لتفعيل الربط المحاسبي ولا يمكن عكسه؛ استخدم الجرد/التسوية');
  if (doc.type === 'GRN') {
    const ap = accSys_('AP');
    const credit = J_(je.lines).filter(function (l) { return l.acc === ap.id; }).reduce(function (s, l) { return r2_(s + (+l.cr || 0)); }, 0);
    const a = apMap_(jl_())[doc.refId] || { o: 0 };
    if (r2_(a.o - credit) < -0.004) throw new Error('سُدِّد للمورد أكثر من قيمة المستلم بعد العكس؛ اعكس دفعة السداد أولًا');
    if (SHEETS.Assets && rows_('Assets').some(function (x) { return x.jeAcq === je.id && (x.depTo || x.st !== 'عامل'); })) throw new Error('أصول هذا الاستلام بدأ إهلاكها أو استُبعدت؛ لا يمكن عكسه');
    if (typeof pinvOfGrn_ === 'function') { const iv = pinvOfGrn_(doc.id); if (iv) throw new Error('الاستلام مُفوتَر في فاتورة المشتريات ' + iv.no + '؛ ألغِ الفاتورة أولًا'); }
  }
}

function accRev_(u, doc, reason) {
  if (!accLinked_()) return;
  const je = jeBySrc_(doc.type, doc.id);
  if (je) {
    reverseJE_(u, je, reason);
    if (doc.type === 'GRN' && SHEETS.Assets) rows_('Assets').filter(function (x) { return x.jeAcq === je.id && !x.depTo && x.st === 'عامل'; }).forEach(function (x) { del_('Assets', x.id); });
  }
}

// إغلاق الاستلام بدون أي استلام لا معنى له محاسبيًا
function accClose_(po) {
  if (!accLinked_()) return;
  const a = apMap_(jl_())[po.id];
  if (!a || !(a.b > 0.004)) throw new Error('لا يمكن إغلاق استلام أمر بدون أي استلام مرحّل؛ ألغِ الأمر بدلًا من ذلك');
  if (r2_(a.o) <= 0.004) po.st = 'مدفوع';
}

/* ============================ بيانات الواجهة ============================ */

function bootstrapAcc_(u) {
  const s = settings_();
  const role = aRole_(u);
  const acc = { linked: s.accLink === true, role: role, locks: SHEETS.PeriodLocks ? rows_('PeriodLocks').sort(function (a, b) { return a.from < b.from ? 1 : -1; }) : [], closedTo: s.closedTo || '', start: s.accStart || '', accounts: [], projects: [], projNames: [], je: [], pays: [], ap: [], payAccts: [], bal: {}, sum: null };
  if (!acc.linked) return { acc: acc };
  acc.projNames = projects_().filter(function (p) { return isOn_(p.active); }).map(function (p) { return p.name; });
  const procSees = ['admin', 'approver', 'procurement', 'finance'].indexOf(u.role) >= 0;
  if (role === 'none' && !procSees) return { acc: acc };
  const lines = jl_();
  acc.ap = apList_(lines);
  const accs = accounts_();
  if (canPay_(u)) {
    acc.payAccts = accs.filter(function (a) { return a.cash === 'true' && isOn_(a.active); }).map(function (a) { return { id: a.id, code: a.code, name: a.name, bal: bal_(lines, a.id) }; });
  }
  if (role === 'none') return { acc: acc };
  const bal = {};
  lines.forEach(function (l) { bal[l.acc] = r2_((bal[l.acc] || 0) + l.dr - l.cr); });
  acc.bal = bal;
  acc.accounts = accs.sort(function (a, b) { return a.code < b.code ? -1 : 1; }).map(function (a) { return { id: a.id, code: a.code, name: a.name, type: a.type, grp: a.grp, parentId: a.parentId || '', cash: a.cash === 'true', sys: a.sys, active: isOn_(a.active) }; });
  acc.projects = projects_().map(function (p) { return { id: p.id, code: p.code, name: p.name, active: isOn_(p.active) }; });
  const jes = rows_('JE').map(function (j) { j.lines = J_(j.lines); j.accrual = J_(j.accrual, null); j.ver = +j.ver || 1; return j; }).reverse();
  const open = jes.filter(function (j) { return ['مسودة', 'مرفوض'].indexOf(j.st) >= 0; });
  const rest = jes.filter(function (j) { return ['مسودة', 'مرفوض'].indexOf(j.st) < 0; }).slice(0, 300);
  acc.je = open.concat(rest);
  acc.sups = rows_('Suppliers').map(function (x) { return { id: x.id, name: x.name }; });
  // أطراف السندات: العملاء وحسابات الأطراف (عملاء / موردون / عهد / رواتب مستحقة)
  acc.custs = SHEETS.Customers ? rows_('Customers').filter(function (c) { return isOn_(c.active); }).map(function (c) { return { id: c.id, code: c.code, name: c.name }; }) : [];
  const own = function (k) { return (accs.filter(function (a) { return a.sys === k && isOn_(a.active); })[0] || {}).id || ''; };
  acc.party = { ar: own('AR'), ap: own('AP'), adv: (typeof advAccFind_ === 'function' && advAccFind_('ADV') || {}).id || '', loan: (typeof advAccFind_ === 'function' && advAccFind_('EMP_LOAN') || {}).id || '', sal: own('SAL_PAY') || (typeof salPayAccFind_ === 'function' && (salPayAccFind_() || {}).id) || (function () { try { return typeof treAcc_ === 'function' ? treAcc_('SAL_PAY').id : ''; } catch (e) { return ''; } })() };
  acc.supLedger = supLedger_(); // ذمم الموردين من الدفتر بكل مصادرها (توريد، فواتير، سداد، قيود وسندات)
  // الخزائن والبنوك المكوَّدة في مديول الخزينة والبنوك (كل واحدة مربوطة بحساب واحد في الدليل) لتظهر كطرف عند اختيار حسابها في قيد اليومية
  acc.banks = (SHEETS.Banks ? rows_('Banks') : []).filter(function (b) { return isOn_(b.active); }).map(function (b) { return { id: b.id, code: b.code, kind: b.kind, name: b.name, acc: b.acc }; });
  // الأصول الثابتة المكوَّدة: المتاحة للاقتناء في فاتورة المشتريات (بلا قيد اقتناء) وكلها (العاملة) لاختيارها طرفًا في القيد اليدوي
  const astRows = (SHEETS.Assets ? rows_('Assets') : []).filter(function (a) { return a.st === 'عامل'; });
  acc.assetsAll = astRows.map(function (a) { return { id: a.id, code: a.code, name: a.name, cost: +a.cost || 0 }; });
  acc.assetsFree = astRows.filter(function (a) { return !a.jeAcq; }).map(function (a) { return { id: a.id, code: a.code, name: a.name, cost: +a.cost || 0 }; });
  acc.pinv = pinvList_().slice(0, 400); acc.invPos = pinvOpenPos_(); acc.pinvTol = +s.pinvTol || 0;
  // فاتورة المشتريات المباشرة: أصناف قابلة للشراء (مخزني / خدمة / مستهلك) ومخازن الاستلام المسموحة للمستخدم
  acc.pItems = rows_('Items').filter(function (i) { return isOn_(i.active) && ['مخزني', 'خدمة', 'مستهلك'].indexOf(itemType_(i)) >= 0; }).map(function (i) { return { id: i.id, code: i.code, name: i.name, unit: i.unit, type: itemType_(i), acc: i.acc || '', cat: i.cat || '' }; });
  acc.whs = rows_('Warehouses').filter(function (w) { return isOn_(w.active) && whOk_(u, w.id); }).map(function (w) { return { id: w.id, name: w.name }; });
  acc.pays = rows_('Payments').map(function (p) { p.amount = +p.amount || 0; p.ver = +p.ver || 1; return p; }).reverse().slice(0, 300);
  acc.accrualCodes = SHEETS.AccrualCodes ? rows_('AccrualCodes').map(function (c) { c.active = isOn_(c.active); c.ver = +c.ver || 1; return c; }).sort(function (a, b) { return String(a.code).localeCompare(String(b.code)); }) : [];
  acc.accruals = SHEETS.Accruals ? rows_('Accruals').map(function (a) { a.total = +a.total || 0; a.installments = +a.installments || 0; a.completed = +a.completed || 0; a.ver = +a.ver || 1; return a; }).reverse().slice(0, 300) : [];
  acc.accrualRuns = SHEETS.AccrualRuns ? rows_('AccrualRuns').reverse().slice(0, 1000) : [];
  let cash = 0, apT = 0, rev = 0, exp = 0, cogs = 0;
  accs.forEach(function (a) {
    const b = bal[a.id] || 0;
    if (a.cash === 'true') cash = r2_(cash + b);
    if (a.sys === 'AP') apT = r2_(-b);
    if (a.type === 'revenue') rev = r2_(rev - b);
    if (a.type === 'expense') { exp = r2_(exp + b); if (a.sys === 'COGS' || a.grp === 'تكلفة المبيعات') cogs = r2_(cogs + b); }
  });
  acc.sum = { cash: cash, ap: apT, rev: rev, exp: exp, cogs: cogs, gross: r2_(rev - cogs), profit: r2_(rev - exp) };
  return { acc: acc };
}

/* ============================ سجل القيود الكامل والتصدير لفترة ============================ */
var JT_AR_ = {
  MAN: 'قيد يدوي', REC: 'سند قبض', PAYV: 'سند صرف', GRN: 'استلام مخزني', ISS: 'صرف مخزني', OPN: 'رصيد افتتاحي مخزني', CNT: 'تسوية جرد', PAY: 'سداد مورد',
  OPENAP: 'قيد افتتاحي', TRN: 'تحويل نقدي', ADV: 'صرف عهدة/سلفة', ADVS: 'تسوية عهدة', DEP: 'إهلاك أصول', FAP: 'اقتناء أصل', FAD: 'استبعاد أصل',
  PAYR: 'مسير رواتب', PAYP: 'صرف رواتب', OPENBK: 'رصيد افتتاحي بنك/خزينة', ODP: 'عربون عميل (دفعة مقدمة)',
  EXP: 'مصروف', PINV: 'فاتورة مشتريات', SINV: 'فاتورة مبيعات', RCT: 'تحصيل عميل', ACCR: 'تحميل استحقاق',
  MIS: 'صرف خامات للتصنيع', MRT: 'مرتجع خامات من التصنيع', MFR: 'استلام منتج تام', MTM: 'تحميل عمل تصنيع', MVR: 'تسوية فروقات التصنيع'
};
function jtAr_(t) { t = String(t || ''); return t.indexOf('REV-') === 0 ? 'عكس: ' + (JT_AR_[t.slice(4)] || t.slice(4)) : (JT_AR_[t] || t); }
function jeTotal_(lines) { let t = 0; lines.forEach(function (l) { t += +l.dr || 0; }); return r2_(t); }
function jeFilter_(d) {
  const from = isDate_(d.from) ? d.from : '', to = isDate_(d.to) ? d.to : '';
  const q = String(d.q || '').trim().toLowerCase(), type = String(d.type || ''), src = String(d.src || ''), st = String(d.st || '');
  const emp = String(d.emp || ''), acc = String(d.acc || ''), proj = String(d.proj || ''), kind = String(d.kind || '');
  return function (j) {
    const vt = ['REC', 'PAYV'].indexOf(String(j.type).replace(/^REV-/, '')) >= 0;
    // «القيود اليومية» (kind=je) تعرض كل القيود: سندات القبض والصرف وقيود كل المديولات؛ وتاب «المقبوضات والمدفوعات» (kind=vch) يعرض السندات فقط
    if (kind === 'vch' && !vt) return false;
    if (from && j.date < from) return false;
    if (to && j.date > to) return false;
    if (type && j.type !== type && j.type !== 'REV-' + type) return false;
    if (src === 'manual' && j.src) return false;
    if (src === 'auto' && !j.src) return false;
    if (st && j.st !== st) return false;
    if ((emp || acc || proj) && !j.lines.some(function (l) { return (!emp || l.emp === emp) && (!acc || l.acc === acc) && (!proj || l.proj === proj); })) return false;
    if (q && (String(j.no) + ' ' + j.memo + ' ' + j.srcNo + ' ' + jtAr_(j.type)).toLowerCase().indexOf(q) < 0) return false;
    return true;
  };
}
function jeAll_() {
  return rows_('JE').map(function (j) { j.lines = J_(j.lines); j.ver = +j.ver || 1; return j; });
}
API.listJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager', 'accountant', 'viewer']);
  const f = jeFilter_(d), lim = Math.min(3000, Math.max(50, +d.limit || 1000));
  const all = jeAll_().filter(f).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.no < b.no ? 1 : -1); });
  return { list: all.slice(0, lim), total: all.length, truncated: all.length > lim };
};
API.exportJE = function (u, d) {
  needLinked_(); needAcc_(u, ['admin', 'manager', 'accountant', 'viewer']);
  if (!isDate_(d.from) || !isDate_(d.to) || d.to < d.from) throw new Error('حدّد فترة صحيحة (من / إلى)');
  const f = jeFilter_(d), jes = jeAll_().filter(f).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no < b.no ? -1 : 1); });
  let n = 0; jes.forEach(function (j) { n += j.lines.length; });
  if (n > 30000) throw new Error('الحركات (' + n + ') أكثر من الحد؛ ضيّق الفترة أو الفلتر');
  const acc = {}; accounts_().forEach(function (a) { acc[a.id] = a; });
  const prj = {}; projects_().forEach(function (p) { prj[p.id] = p; });
  const emp = {}; if (SHEETS.Employees) rows_('Employees').forEach(function (e) { emp[e.id] = e; });
  // أسماء الأطراف والأبعاد داخل كل سطر قيد (عميل / مورد / موظف / مخزن / مركز تكلفة / خزينة أو بنك مكوَّد)
  const nm = function (sh, f) { const m = {}; if (SHEETS[sh]) rows_(sh).forEach(function (r) { m[r.id] = f(r); }); return m; };
  const cusN = nm('Customers', function (r) { return (r.code ? r.code + ' ' : '') + r.name; }), supN = nm('Suppliers', function (r) { return r.name; }),
    whN = nm('Warehouses', function (r) { return r.name; }), ccN = nm('CostCenters', function (r) { return (r.code ? r.code + ' ' : '') + r.name; });
  const bnk = {}; if (SHEETS.Banks) rows_('Banks').forEach(function (b) { if (!bnk[b.acc]) bnk[b.acc] = (b.code ? b.code + ' ' : '') + b.name + ' (' + b.kind + ')'; });
  const head = [], mv = [], tot = {};
  jes.forEach(function (j) {
    head.push([j.no, j.date, jtAr_(j.type), j.src ? 'تلقائي' : 'يدوي', j.srcNo || '', j.memo, j.st, jeTotal_(j.lines), j.byName, j.actBy, j.reason || '']);
    j.lines.forEach(function (l, k) {
      const a = acc[l.acc] || {}, p = prj[l.proj], e = emp[l.emp];
      let pt = '', pn = '';
      if (l.cust) { pt = 'عميل'; pn = cusN[l.cust] || ''; } else if (l.sup) { pt = 'مورد'; pn = supN[l.sup] || ''; } else if (l.emp) { pt = 'موظف'; pn = e ? e.code + ' ' + e.name : ''; }
      else if (l.wh) { pt = 'مخزن'; pn = whN[l.wh] || ''; } else if (bnk[l.acc]) { pt = 'خزينة / بنك'; pn = bnk[l.acc]; }
      mv.push([j.no, j.date, jtAr_(j.type), j.src ? 'تلقائي' : 'يدوي', j.srcNo || '', j.st, j.memo, k + 1, a.code || '', a.name || '', pt, pn, p ? p.code + ' ' + p.name : '', ccN[l.cc] || '', +l.dr || 0, +l.cr || 0, l.memo || '', l.ref || '', j.byName]);
      if (j.st === 'مرحّل' || j.st === 'معكوس') { const t = tot[l.acc] = tot[l.acc] || { c: a.code || '', n: a.name || '', dr: 0, cr: 0 }; t.dr = r2_(t.dr + (+l.dr || 0)); t.cr = r2_(t.cr + (+l.cr || 0)); }
    });
  });
  const sum = Object.keys(tot).map(function (k) { return tot[k]; }).sort(function (a, b) { return a.c < b.c ? -1 : 1; }).map(function (t) { return [t.c, t.n, t.dr, t.cr, r2_(t.dr - t.cr)]; });
  log_(u, 'تصدير قيود وحركات', d.from + ' ← ' + d.to, jes.length + ' قيد، ' + n + ' حركة');
  return {
    // الورقة الأولى: أسطر القيود من الداخل (كل حساب وحركة على حدة) ثم إجماليات القيود وملخص الحسابات
    tables: [
      { name: 'تفاصيل القيود', cols: ['رقم القيد', 'التاريخ', 'النوع', 'المصدر', 'المستند المصدر', 'حالة القيد', 'بيان القيد', 'م', 'كود الحساب', 'الحساب', 'نوع الطرف', 'الطرف', 'الفرع', 'مركز التكلفة', 'مدين', 'دائن', 'بيان السطر', 'المرجع', 'أعدّه'], rows: mv },
      { name: 'إجماليات القيود', cols: ['الرقم', 'التاريخ', 'النوع', 'المصدر', 'المستند المصدر', 'البيان', 'الحالة', 'المبلغ', 'أعدّه', 'آخر إجراء بواسطة', 'سبب الرفض/العكس'], rows: head },
      { name: 'ملخص الحسابات', cols: ['كود الحساب', 'الحساب', 'إجمالي المدين', 'إجمالي الدائن', 'الصافي (مدين − دائن)'], rows: sum }
    ], period: d.from + ' ← ' + d.to
  };
};
