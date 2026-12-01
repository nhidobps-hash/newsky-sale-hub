/**
 * BCONS NEWSKY – SALE HUB (Google Apps Script web app)
 * ----------------------------------------------------
 * Cài đặt (1 lần):
 *  1. Mở Apps Script (từ Google Sheet: Tiện ích mở rộng → Apps Script, hoặc project độc lập ở script.google.com).
 *     Với project độc lập, setup() tự tạo Google Sheet "NewSky Sale Hub – Data" trong Drive và ghi link vào Nhật ký.
 *  2. Dán file này vào Code.gs, tạo file HTML tên "Index" và dán nội dung Index.html.
 *  3. Chọn hàm setup → Chạy → cấp quyền. Sheet sẽ có các tab: HuongDan, CauHinh, BangGia, KPI, KhachMat, PhieuTuVan,
 *     DoiThu, TuChoi, KhachHang, ThongBao, DaDocThongBao, GiuCho (các tab mới cũng tự tạo khi dùng lần đầu).
 *  4. (Nên làm) Ở tab CauHinh, điền APP_PIN (ví dụ 4–6 số) để chỉ người có mã mới mở được app.
 *  5. Triển khai → Tùy chọn triển khai mới → Ứng dụng web: Thực thi với tư cách "Tôi", Người có quyền truy cập
 *     "Bất kỳ ai có Tài khoản Google" (hoặc "Bất kỳ ai" nếu sale không dùng Gmail) → Triển khai → copy link /exec.
 * Cập nhật giá: sửa cột "Đơn giá gốc" hoặc tham số ở CauHinh; đổi "Trạng thái" căn đã bán thành "Đã bán".
 */

const APP_TITLE = 'NewSky Sale Hub';
const SH = { CFG: 'CauHinh', PRICE: 'BangGia', KPI: 'KPI', LOST: 'KhachMat', FORM: 'PhieuTuVan', GUIDE: 'HuongDan', RIVAL: 'DoiThu', OBJ: 'TuChoi', CUS: 'KhachHang', NOTE: 'ThongBao', READ: 'DaDocThongBao', HOLD: 'GiuCho' };
const VIEWS = ['TN - TB', 'TB - ĐB', 'Đông Bắc', 'Đông Nam', 'Tây Nam', 'TN - ĐN', 'Tây Bắc', 'ĐB - ĐN', 'ĐB - TB'];
const TZ = 'Asia/Ho_Chi_Minh';

const KPI_FIELDS = ['calls', 'answered', 'zalo', 'meetings', 'visits', 'holds', 'deposits', 'leads', 'posts'];
const KPI_HEAD = ['Thời gian cập nhật', 'Sale', 'Ngày', 'Cuộc gọi', 'Nghe máy', 'Kết bạn Zalo', 'Hẹn gặp', 'Xem nhà mẫu', 'Giữ chỗ', 'Cọc', 'Lead tự tạo', 'Bài đăng', 'Ghi chú'];
const LOST_HEAD = ['Thời gian', 'Sale', 'Ngày', 'Khách', 'Nguồn', 'Rơi ở bước', 'Lý do chính', 'Đang so với dự án', 'Có thể quay lại', 'Bài học / ghi chú'];
const FORM_HEAD = ['Thời gian', 'Sale', 'Xưng hô', 'Tên khách', 'SĐT / Zalo', 'Nguồn', 'Mục đích', 'Loại căn', 'Ngân sách (tỷ)', 'Tiền mặt (triệu)', 'Thu nhập hộ (triệu/tháng)', 'Nợ đang trả (triệu/tháng)', 'Hướng / tầng ưu tiên', 'Khi nào quyết định', 'Đang so với / vướng mắc', 'Căn quan tâm', 'PTTT quan tâm', 'Mức độ', 'Bước tiếp theo', 'Ngày gọi lại'];

/* ------------------------------------------------------------------ web */
function doGet() {
  let html = HtmlService.createHtmlOutputFromFile('Index').getContent();
  /* Chính sách thuê lại theo TB 34/TB-SHQT ngày 12/11/2026: [cũ, mới] */
  const SUA = [
    ['u.thue=(u.pn===0||u.tt>=NG2)?TH3:(u.tt>=NG1?TH2:TH1);',
     'u.thue=(u.pn===0||(u.pn===3&&u.tt>=NG2))?TH3:(u.pn===3?14e6:(u.tt>=NG1?TH2:TH1));'],
    ['dưới 65 m² thuê 11 triệu, 65 đến dưới 80 m² thuê 13 triệu, từ 80 m² và shophouse thuê 15 triệu.',
     '2PN dưới 65 m² thuê 11 triệu, 2PN từ 65 m² thuê 13 triệu, 3PN dưới 80 m² thuê 14 triệu, 3PN từ 80 m² và shophouse thuê 15 triệu.'],
    ['["11·13·15","triệu thuê cam kết","Dưới 65 m² · 65–dưới 80 m² · từ 80 m² và shophouse; 24 tháng sau nhận nhà","Slide GĐS – chờ văn bản"]',
     '["11–15","triệu thuê cam kết","2PN: 11 (dưới 65 m²), 13 (từ 65 m²) · 3PN: 14 (dưới 80 m²), 15 (từ 80 m²) · Shophouse: 15","TB 34/TB-SHQT"]'],
    ['["Căn 70 m² thông thủy cam kết thuê bao nhiêu?","13 triệu/tháng × 24 tháng (theo slide GĐS, cần văn bản CĐT)"]',
     '["Căn 3PN 70 m² thông thủy cam kết thuê bao nhiêu?","14 triệu/tháng, trong 24 tháng kể từ Thông báo bàn giao (TB 34/TB-SHQT)"]'],
    ['Chính sách cam kết thuê 24 tháng: 11 / 13 / 15 triệu theo diện tích thông thủy (theo slide GĐS – xin văn bản CĐT trước khi gửi số cho khách).',
     'Cam kết thuê lại 24 tháng: 11 đến 15 triệu theo số phòng ngủ và diện tích thông thủy (TB 34/TB-SHQT).'],
    ['Thuê cam kết 11/13/15 triệu theo diện tích (slide GĐS) – <b>chờ văn bản CĐT</b> trước khi đưa số cho khách.',
     'Thuê cam kết 11/13/14/15 triệu (TB 34/TB-SHQT), CĐT trả hằng tháng, giá đã gồm thuế phí, áp dụng căn trong danh sách đính kèm.'],
    ['<li>Văn bản cam kết thuê 11/13/15 triệu (hiện chỉ có trong slide GĐS)</li>', ''],
    ['11 / 13 / 15 triệu (theo slide GĐS, chờ văn bản CĐT)', '11 / 13 / 14 / 15 triệu (TB 34/TB-SHQT)'],
    ['Thuê cam kết 11/13/15 triệu theo diện tích (chờ văn bản)', 'Thuê cam kết 11/13/14/15 triệu (TB 34/TB-SHQT)'],
    ['theo slide GĐS – em xin văn bản CĐT trước khi chốt số với ${c.x}.', 'theo Thông báo 34/TB-SHQT ngày 12/11/2026.'],
    ['trong 24 tháng sau nhận nhà (theo chính sách CĐT)',
     'trong 24 tháng kể từ Thông báo bàn giao, khách chọn chính sách lúc ký Thỏa thuận đăng ký, mức đã gồm thuế phí, khách tự kê khai thuế nếu có (TB 34/TB-SHQT)'],
    ['cam kết thuê 24 tháng sau nhận nhà.', 'cam kết thuê 24 tháng kể từ Thông báo bàn giao.'],
    ['triệu/tháng trong 24 tháng kể từ Thông báo bàn giao (TB 34/TB-SHQT)',
     'triệu/tháng trong 24 tháng kể từ Thông báo bàn giao, khách chọn chính sách lúc ký Thỏa thuận đăng ký, mức đã gồm thuế phí, khách tự kê khai thuế nếu có (TB 34/TB-SHQT)'],
    ['không trả lãi đến khi nhận nhà (tối đa ${HT10} tháng)',
     'CĐT hỗ trợ lãi và ân hạn gốc từ ngày giải ngân đến Thông báo bàn giao, tối đa ${HT10} tháng; quá 18 tháng khách tự trả'],
    ['CĐT hỗ trợ lãi đến khi nhận nhà, chiết khấu 2,15%',
     'CĐT hỗ trợ lãi và ân hạn gốc đến Thông báo bàn giao (tối đa 18 tháng), chiết khấu 2,15%']
  ];
  SUA.forEach(function (c) { html = html.split(c[0]).join(c[1]); });
  html = maTran_(hocMatBang_(luyenGoi_(kichBanGoi_(tienIch_(ganThem_(html))))));
  return HtmlService.createHtmlOutput(html)
    .setTitle(APP_TITLE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) throw new Error('Chưa chạy hàm setup() trong Apps Script.');
  return ss;
}

function cfg_() {
  const sh = ss_().getSheetByName(SH.CFG);
  if (!sh) throw new Error('Thiếu tab CauHinh – hãy chạy setup().');
  const vals = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 2).getValues();
  const o = {};
  vals.forEach(([k, v]) => {
    if (!k) return;
    const key = String(k).trim();
    o[key] = isDate_(v) ? Utilities.formatDate(v, TZ, key === 'NGAY_BANG_GIA' ? 'dd/MM/yyyy' : 'yyyy-MM-dd') : v;
  });
  return o;
}

/* PIN RIÊNG: tab Sale gồm cột A Tên sale, B Mã PIN (từ 6 ký tự), C Khóa (gõ x để khóa) */
function checkPin_(pin) {
  const p = String(pin || '').trim();
  const sh = ss_().getSheetByName('Sale');
  if (p.length >= 6 && sh && sh.getLastRow() > 1) {
    const hop = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getDisplayValues()
      .filter(function (r) { return String(r[1]).trim() === p; });
    if (hop.length === 1 && String(hop[0][0]).trim() && !String(hop[0][2]).trim()) return String(hop[0][0]).trim();
  }
  Utilities.sleep(1500);
  throw new Error('PIN_SAI');
}
/* Chạy 1 lần trong trình biên tập để tạo tab Sale */
function taoTabSale() {
  const ss = ss_();
  if (ss.getSheetByName('Sale')) { Logger.log('Tab Sale đã có.'); return; }
  const sh = ss.insertSheet('Sale');
  sh.getRange('A:C').setNumberFormat('@');
  sh.getRange(1, 1, 1, 3).setValues([['Tên sale', 'Mã PIN (từ 6 ký tự, không trùng)', 'Khóa (gõ x để khóa)']]).setFontWeight('bold');
  sh.setFrozenRows(1); sh.setColumnWidths(1, 3, 220);
}
/* Ẩn tên sale khác trong danh sách giữ chỗ */
function giuCho_(toi) {
  const m = holdMap_();
  Object.keys(m).forEach(function (k) { if (m[k].sale !== toi) m[k].sale = 'Sale khác'; });
  return m;
}
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
/* google.script.run trả null nếu kết quả có Date → luôn trả chuỗi JSON */
function out_(o) { return JSON.stringify(o); }
function iso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function toDate_(s) { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function clean_(s, n) { return String(s == null ? '' : s).replace(/^[=+\-@]/, "'$&").slice(0, n || 500); }
function num_(v) {
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : 0;
  let t = String(v == null ? '' : v).replace(/[^0-9.,-]/g, '');
  if (!t) return 0;
  // "89,36" → 89.36 ; "1.234.567" → 1234567 ; "1,234,567.5" → 1234567.5
  if (t.indexOf(',') >= 0 && t.indexOf('.') >= 0) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.indexOf(',') >= 0) t = /,\d{3}$/.test(t) && t.split(',').length > 2 ? t.replace(/,/g, '') : t.replace(',', '.');
  else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '');
  const x = Number(t); return isFinite(x) && x >= 0 ? x : 0;
}
function rate_(v, def) {
  if (typeof v === 'number' && isFinite(v)) return v > 1 ? v / 100 : v;
  const s = String(v == null ? '' : v); const x = num_(s);
  if (!s.trim() || !isFinite(x)) return def;
  return s.indexOf('%') >= 0 || x > 1 ? x / 100 : x;
}

/* ------------------------------------------------------------------ API */
function getData(pin) {
  let toi; try { toi = checkPin_(pin); } catch (e) { if (String(e.message).indexOf('PIN_SAI') >= 0) return out_({ needPin: true }); throw e; }
  try { cfgEnsure_('QUANLY_PIN', '', 'Mã quản lý: duyệt giữ chỗ, đăng thông báo. Để trống = tắt chức năng quản lý.'); } catch (e) {}
  const c = cfg_();
  delete c.APP_PIN;
  const hasMgr = !!String(c.QUANLY_PIN || '').trim(); delete c.QUANLY_PIN;
  const sh = ss_().getSheetByName(SH.PRICE);
  const n = sh.getLastRow() - 1;
  const v = n > 0 ? sh.getRange(2, 1, n, 13).getValues() : [];
  // Tính giá ngay tại server từ cột I (đơn giá gốc) – không phụ thuộc công thức J–L của Sheet.
  // Cột I trống/sai → lấy đơn giá gốc trong bảng giá gốc 13/11/2026 (UNITS).
  const seed = {}; UNITS.forEach(u => { seed[u[0]] = u; });
  const ck8 = rate_(c.CK_08, 0.0565), ck10 = rate_(c.CK_10, 0.0215);
  const units = v.filter(r => String(r[0]).trim()).map(r => {
    const ma = String(r[0]).trim(), s0 = seed[ma] || [];
    let tt = num_(r[6]); if (!(tt > 0)) tt = Number(s0[2]) || 0;
    let tim = num_(r[5]); if (!(tim > 0)) tim = Number(s0[1]) || 0;
    let goc = num_(r[8]); if (!(goc > 1000)) goc = Number(s0[6]) || 0;
    const p08 = Math.round(Math.round(goc * (1 - ck8)) * tt), p09 = Math.round(goc * tt), p10 = Math.round(Math.round(goc * (1 - ck10)) * tt);
    return [ma, String(r[1] || ma.split('.')[0]), num_(r[2]), num_(r[3]) || Number(s0[3]) || 0, num_(r[4]) || Number(s0[4]) || 0,
      tim, tt, String(r[7] || ''), p08, p09, p10, String(r[12] || 'Còn').trim() || 'Còn'];
  });
  let holds = {}; try { holds = giuCho_(toi); } catch (e) { holds = {}; }
  return out_({ cfg: c, units, holds, mgr: hasMgr, sheetUrl: '', today: iso_(new Date()) });
}

function saveKPI(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  const sale = clean_(rec.sale, 80).trim();
  if (!sale) throw new Error('Điền tên sale ở đầu trang trước khi lưu.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss_().getSheetByName(SH.KPI);
    const day = String(rec.date);
    const row = [new Date(), sale, toDate_(day)].concat(KPI_FIELDS.map(f => num_(rec[f]))).concat([clean_(rec.note, 500)]);
    const n = sh.getLastRow() - 1;
    if (n > 0) {
      const keys = sh.getRange(2, 2, n, 2).getValues();
      for (let i = 0; i < keys.length; i++) {
        if (String(keys[i][0]) === sale && isDate_(keys[i][1]) && iso_(keys[i][1]) === day) {
          sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
          return out_({ ok: true, updated: true });
        }
      }
    }
    sh.appendRow(row);
    return out_({ ok: true, updated: false });
  } finally { lock.releaseLock(); }
}

function getMyKPI(pin, sale) {
  sale = checkPin_(pin);
  const sh = ss_().getSheetByName(SH.KPI);
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  return out_(sh.getRange(2, 1, n, KPI_HEAD.length).getValues()
    .filter(r => String(r[1]) === String(sale) && isDate_(r[2]))
    .map(r => { const o = { date: iso_(r[2]), note: String(r[12] || '') }; KPI_FIELDS.forEach((f, j) => o[f] = Number(r[3 + j]) || 0); return o; }));
}

function getTeamWeek(pin, startIso) {
  const toi = checkPin_(pin);
  const sh = ss_().getSheetByName(SH.KPI);
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  const s = toDate_(startIso), e = new Date(s.getTime() + 7 * 864e5);
  const agg = {};
  sh.getRange(2, 1, n, KPI_HEAD.length).getValues().forEach(r => {
    if (String(r[1]) !== toi || !isDate_(r[2]) || r[2] < s || r[2] >= e) return;
    const k = String(r[1]); agg[k] = agg[k] || { sale: k };
    KPI_FIELDS.forEach((f, j) => agg[k][f] = (agg[k][f] || 0) + (Number(r[3 + j]) || 0));
  });
  return out_(Object.values(agg).sort((a, b) => (b.deposits - a.deposits) || (b.holds - a.holds) || (b.visits - a.visits) || (b.meetings - a.meetings) || (b.calls - a.calls)));
}

function saveLost(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  if (!String(rec.sale || '').trim()) throw new Error('Điền tên sale ở đầu trang trước khi lưu.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    ss_().getSheetByName(SH.LOST).appendRow([new Date(), clean_(rec.sale, 80), toDate_(rec.date), clean_(rec.customer, 80), clean_(rec.source, 60),
      clean_(rec.step, 40), clean_(rec.reason, 60), clean_(rec.rival, 80), rec.comeback ? 'Có' : 'Không', clean_(rec.note, 500)]);
    return out_({ ok: true });
  } finally { lock.releaseLock(); }
}

function getMyLost(pin, sale) {
  sale = checkPin_(pin);
  const sh = ss_().getSheetByName(SH.LOST);
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  return out_(sh.getRange(2, 1, n, LOST_HEAD.length).getValues().filter(r => String(r[1]) === String(sale))
    .slice(-50).reverse().map(r => ({ date: isDate_(r[2]) ? iso_(r[2]) : '', customer: r[3], source: r[4], step: r[5], reason: r[6], rival: r[7], comeback: r[8], note: r[9] })));
}

function saveForm(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  if (!String(rec.sale || '').trim()) throw new Error('Điền tên sale ở đầu trang trước khi lưu.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const f = ['xh', 'ten', 'sdt', 'source', 'md', 'type', 'ns', 'cash', 'tn', 'no', 'view', 'when', 'so', 'unit', 'pttt', 'level', 'next'];
    const row = [new Date(), clean_(rec.sale, 80)].concat(f.map(k => clean_(rec[k], 300)));
    row.push(rec.callback ? toDate_(rec.callback) : '');
    ss_().getSheetByName(SH.FORM).appendRow(row);
    return out_({ ok: true });
  } finally { lock.releaseLock(); }
}

function getMyForms(pin, sale) {
  sale = checkPin_(pin);
  const sh = ss_().getSheetByName(SH.FORM);
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  return out_(sh.getRange(2, 1, n, FORM_HEAD.length).getValues().filter(r => String(r[1]) === String(sale)).slice(-40).reverse()
    .map(r => ({ at: isDate_(r[0]) ? iso_(r[0]) : '', xh: r[2], ten: r[3], sdt: r[4], md: r[6], type: r[7], ns: r[8], unit: r[15], pttt: r[16], level: r[17], next: r[18], callback: isDate_(r[19]) ? iso_(r[19]) : '' })));
}


/* ================================================================== BẢNG DÙNG CHUNG (lưu chữ, không lưu Date) */
function tbl_(name, cols) {
  const ss = ss_(); let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map(c => c[1])]).setFontWeight('bold').setBackground('#f3f3f3').setWrap(true);
    sh.setFrozenRows(1);
    sh.getRange(2, 1, 1000, cols.length).setNumberFormat('@');
    sh.setColumnWidths(1, cols.length, 130);
  } else {
    const h = sh.getRange(1, 1, 1, cols.length).getValues()[0];
    cols.forEach((c, i) => { if (!String(h[i]).trim()) sh.getRange(1, i + 1).setValue(c[1]).setFontWeight('bold').setBackground('#f3f3f3'); });
  }
  return sh;
}
function rows_(name, cols) {
  const sh = tbl_(name, cols), n = sh.getLastRow() - 1;
  if (n <= 0) return { sh, list: [] };
  const v = sh.getRange(2, 1, n, cols.length).getValues();
  return { sh, list: v.map((r, i) => { const o = { _row: i + 2 }; cols.forEach((c, j) => { o[c[0]] = isDate_(r[j]) ? Utilities.formatDate(r[j], TZ, 'yyyy-MM-dd') : String(r[j]); }); return o; }) };
}
function put_(sh, cols, rowNo, o) {
  const row = cols.map(c => clean_(o[c[0]] == null ? '' : o[c[0]], c[2] || 500));
  if (rowNo) sh.getRange(rowNo, 1, 1, cols.length).setNumberFormat('@').setValues([row]);
  else { const r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, cols.length).setNumberFormat('@').setValues([row]); }
}
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function newId_(p) { return p + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 36).toString(36).toUpperCase(); }
function withLock_(fn) { const l = LockService.getScriptLock(); l.waitLock(10000); try { return fn(); } finally { l.releaseLock(); } }
function cfgEnsure_(key, val, note) {
  const sh = ss_().getSheetByName(SH.CFG); const n = sh.getLastRow();
  const keys = sh.getRange(1, 1, n, 1).getValues().map(r => String(r[0]).trim());
  if (keys.indexOf(key) < 0) sh.getRange(n + 1, 1, 1, 3).setValues([[key, val, note]]);
}
function checkMgr_(mpin) {
  cfgEnsure_('QUANLY_PIN', '', 'Mã quản lý: duyệt giữ chỗ, đăng thông báo. Để trống = tắt chức năng quản lý.');
  const want = String(cfg_().QUANLY_PIN || '').trim();
  if (!want) throw new Error('Chưa đặt QUANLY_PIN ở tab CauHinh.');
  if (String(mpin || '').trim() !== want) throw new Error('Sai mã quản lý.');
}

/* ------------------------------------------------------------------ KHÁCH HÀNG (CRM mini) */
const CUS_COLS = [['id', 'Mã KH'], ['tao', 'Ngày tạo'], ['sale', 'Sale'], ['xh', 'Xưng hô'], ['ten', 'Tên khách'], ['sdt', 'SĐT / Zalo'],
  ['nguon', 'Nguồn'], ['nhucau', 'Nhu cầu / ngân sách', 500], ['can', 'Căn quan tâm'], ['tt', 'Trạng thái'], ['muc', 'Mức độ'],
  ['goilai', 'Ngày gọi lại'], ['mocCS', 'Mốc chăm sóc (ngày gặp/gửi giá)'], ['ghichu', 'Ghi chú', 1500], ['capnhat', 'Cập nhật'], ['lichsu', 'Lịch sử', 5000]];
function getCustomers(pin, sale) {
  sale = checkPin_(pin);
  const s = String(sale || '').trim(); if (!s) return out_([]);
  return out_(rows_(SH.CUS, CUS_COLS).list.filter(o => o.sale === s).map(o => { delete o._row; return o; }));
}
function saveCustomer(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  const sale = String(rec.sale || '').trim(); if (!sale) throw new Error('Điền tên sale ở đầu trang trước khi lưu.');
  return withLock_(() => {
    const t = rows_(SH.CUS, CUS_COLS); const phone = String(rec.sdt || '').replace(/\D/g, '');
    let cur = rec.id ? t.list.find(o => o.id === rec.id && o.sale === sale) : null;
    if (!cur && phone.length >= 9) cur = t.list.find(o => o.sale === sale && String(o.sdt).replace(/\D/g, '') === phone);
    if (!cur && !String(rec.ten || '').trim() && !phone) throw new Error('Cần tên hoặc SĐT khách.');
    const o = Object.assign({}, cur || { id: newId_('KH'), tao: now_().slice(0, 10), sale }, {});
    CUS_COLS.forEach(c => { if (['id', 'tao', 'sale', 'lichsu', 'capnhat'].indexOf(c[0]) < 0 && rec[c[0]] !== undefined) o[c[0]] = String(rec[c[0]]); });
    o.capnhat = now_();
    if (rec.log) o.lichsu = (now_() + ' – ' + String(rec.log).slice(0, 300) + (o.lichsu ? '\n' + o.lichsu : '')).slice(0, 5000);
    put_(t.sh, CUS_COLS, cur ? cur._row : 0, o);
    const res = Object.assign({}, o); delete res._row;
    return out_({ ok: true, updated: !!cur, item: res });
  });
}

/* ------------------------------------------------------------------ THÔNG BÁO */
const NOTE_COLS = [['id', 'Mã'], ['ngay', 'Ngày đăng'], ['tieude', 'Tiêu đề', 200], ['noidung', 'Nội dung', 3000], ['muc', 'Mức (Quan trọng / Thường)'], ['den', 'Hiệu lực đến (yyyy-mm-dd, trống = luôn hiện)'], ['nguoi', 'Người đăng']];
const READ_COLS = [['tg', 'Thời gian'], ['sale', 'Sale'], ['id', 'Mã thông báo']];
function getNotices(pin, sale) {
  sale = checkPin_(pin);
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); const s = String(sale || '').trim();
  const read = {}; if (s) rows_(SH.READ, READ_COLS).list.forEach(r => { if (r.sale === s) read[r.id] = 1; });
  const list = rows_(SH.NOTE, NOTE_COLS).list.filter(o => o.tieude.trim() && (!o.den.trim() || o.den >= today)).map(o => {
    if (!o.id) { o.id = 'TB' + o._row; }
    return { id: o.id, ngay: o.ngay, tieude: o.tieude, noidung: o.noidung, muc: o.muc, den: o.den, nguoi: o.nguoi, read: !!read[o.id] };
  }).reverse();
  return out_(list);
}
function markRead(pin, sale, id) {
  sale = checkPin_(pin); const s = String(sale || '').trim(); if (!s || !id) return out_({ ok: true });
  return withLock_(() => { const t = rows_(SH.READ, READ_COLS);
    if (!t.list.some(r => r.sale === s && r.id === id)) put_(t.sh, READ_COLS, 0, { tg: now_(), sale: s, id: id });
    return out_({ ok: true }); });
}
function postNotice(pin, mpin, rec) {
  checkPin_(pin); checkMgr_(mpin);
  if (!String(rec.tieude || '').trim()) throw new Error('Nhập tiêu đề.');
  return withLock_(() => { const t = rows_(SH.NOTE, NOTE_COLS);
    put_(t.sh, NOTE_COLS, 0, { id: newId_('TB'), ngay: now_(), tieude: rec.tieude, noidung: rec.noidung, muc: rec.muc || 'Thường', den: rec.den || '', nguoi: rec.nguoi || 'Quản lý' });
    return out_({ ok: true }); });
}
function readStats(pin, mpin) {
  checkPin_(pin); checkMgr_(mpin);
  const r = rows_(SH.READ, READ_COLS).list; const m = {};
  r.forEach(x => { (m[x.id] = m[x.id] || []).push(x.sale); });
  return out_(m);
}

/* ------------------------------------------------------------------ GIỮ CHỖ */
const HOLD_COLS = [['id', 'Mã'], ['tg', 'Thời gian xin'], ['sale', 'Sale'], ['ma', 'Mã căn'], ['khach', 'Khách'], ['sdt', 'SĐT khách'], ['ghichu', 'Ghi chú', 800],
  ['tt', 'Trạng thái (Chờ duyệt / Đã duyệt / Từ chối / Đã hủy / Trả căn / Đã cọc)'], ['duyet', 'Người duyệt / lý do', 300], ['tgduyet', 'Thời gian duyệt']];
const HOLD_LIVE = ['Chờ duyệt', 'Đã duyệt'];
function priceRow_(ma) {
  const sh = ss_().getSheetByName(SH.PRICE); const n = sh.getLastRow() - 1;
  const ids = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === ma) return { sh, row: i + 2 };
  return null;
}
function holdMap_() { const m = {}; rows_(SH.HOLD, HOLD_COLS).list.forEach(h => { if (HOLD_LIVE.indexOf(h.tt) >= 0) m[h.ma] = { sale: h.sale, tt: h.tt, tg: h.tg }; }); return m; }
function requestHold(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  const sale = String(rec.sale || '').trim(), ma = String(rec.ma || '').trim();
  if (!sale) throw new Error('Điền tên sale ở đầu trang trước.');
  if (!String(rec.khach || '').trim()) throw new Error('Nhập tên khách giữ chỗ.');
  return withLock_(() => {
    const pr = priceRow_(ma); if (!pr) throw new Error('Không tìm thấy căn ' + ma);
    const st = String(pr.sh.getRange(pr.row, 13).getValue() || 'Còn').trim();
    if (st !== 'Còn') throw new Error('Căn ' + ma + ' đang ở trạng thái "' + st + '".');
    const t = rows_(SH.HOLD, HOLD_COLS);
    const live = t.list.find(h => h.ma === ma && HOLD_LIVE.indexOf(h.tt) >= 0);
    if (live) throw new Error('Căn ' + ma + ' đã có ' + (live.sale === sale ? 'bạn' : 'sale khác') + ' xin giữ (' + live.tt + ').');
    put_(t.sh, HOLD_COLS, 0, { id: newId_('GC'), tg: now_(), sale, ma, khach: rec.khach, sdt: rec.sdt, ghichu: rec.ghichu, tt: 'Chờ duyệt' });
    return out_({ ok: true });
  });
}
function getHolds(pin, sale) {
  sale = checkPin_(pin); const s = String(sale || '').trim();
  return out_(rows_(SH.HOLD, HOLD_COLS).list.filter(h => !s || h.sale === s).map(h => { delete h._row; return h; }).reverse().slice(0, 100));
}
function cancelHold(pin, sale, id) {
  sale = checkPin_(pin);
  return withLock_(() => { const t = rows_(SH.HOLD, HOLD_COLS); const h = t.list.find(x => x.id === id);
    if (!h || h.sale !== String(sale).trim()) throw new Error('Không tìm thấy yêu cầu.');
    if (h.tt !== 'Chờ duyệt') throw new Error('Yêu cầu đã ' + h.tt + ' – nhờ quản lý xử lý.');
    h.tt = 'Đã hủy'; h.tgduyet = now_(); put_(t.sh, HOLD_COLS, h._row, h); return out_({ ok: true }); });
}
function mgrHolds(pin, mpin) {
  checkPin_(pin); checkMgr_(mpin);
  return out_(rows_(SH.HOLD, HOLD_COLS).list.map(h => { delete h._row; return h; }).reverse().slice(0, 200));
}
function decideHold(pin, mpin, id, action, note) {
  checkPin_(pin); checkMgr_(mpin);
  const map = { approve: ['Đã duyệt', 'Giữ chỗ'], reject: ['Từ chối', null], release: ['Trả căn', 'Còn'], deposit: ['Đã cọc', 'Đã bán'] };
  if (!map[action]) throw new Error('Thao tác không hợp lệ.');
  return withLock_(() => {
    const t = rows_(SH.HOLD, HOLD_COLS); const h = t.list.find(x => x.id === id); if (!h) throw new Error('Không tìm thấy yêu cầu.');
    if (action === 'approve' || action === 'reject') { if (h.tt !== 'Chờ duyệt') throw new Error('Yêu cầu đang ở trạng thái ' + h.tt); }
    else if (h.tt !== 'Đã duyệt') throw new Error('Chỉ trả căn / ghi cọc cho yêu cầu đã duyệt.');
    if (action === 'approve') { const pr = priceRow_(h.ma); const st = String(pr.sh.getRange(pr.row, 13).getValue() || 'Còn').trim(); if (st !== 'Còn') throw new Error('Căn đang "' + st + '" – không duyệt được.'); }
    h.tt = map[action][0]; h.duyet = String(note || 'Quản lý').slice(0, 300); h.tgduyet = now_();
    put_(t.sh, HOLD_COLS, h._row, h);
    if (map[action][1]) { const pr = priceRow_(h.ma); if (pr) pr.sh.getRange(pr.row, 13).setValue(map[action][1]); }
    return out_({ ok: true, tt: h.tt });
  });
}

/* ------------------------------------------------------------------ đối thủ */
const RIVAL_COLS = [['ten', 'Tên dự án'], ['alias', 'Tên gọi khác / từ khóa tìm'], ['cdt', 'Chủ đầu tư'], ['vitri', 'Vị trí'], ['quymo', 'Quy mô'],
  ['socan', 'Số căn'], ['tinhtrang', 'Tình trạng / bàn giao'], ['giatu', 'Giá từ (tr/m²)'], ['giaden', 'Giá đến (tr/m²)'], ['loaigia', 'Nguồn giá / cách tính'],
  ['thanhtoan', 'Thanh toán / chính sách'], ['tienich', 'Tiện ích nổi bật'], ['hoanthien', 'Bàn giao / hoàn thiện'], ['phaply', 'Pháp lý'],
  ['manh', 'Điểm mạnh của họ'], ['khac', 'NewSky khác ở đâu'], ['cautraloi', 'Câu trả lời mẫu'], ['nguon', 'Nguồn'], ['capnhat', 'Cập nhật'],
  ['canmau', 'Căn mẫu (loại | m² | giá tỷ | ghi chú – mỗi căn 1 dòng)'], ['pttt', 'PTTT / chính sách (tên | vốn ban đầu | lợi thế – mỗi PTTT 1 dòng)']];

function rivalsSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(SH.RIVAL);
  if (sh) { syncRivalSeed_(sh); return sh; }
  sh = ss.insertSheet(SH.RIVAL);
  sh.getRange(1, 1, 1, RIVAL_COLS.length).setValues([RIVAL_COLS.map(c => c[1])]).setFontWeight('bold').setBackground('#f3f3f3').setWrap(true);
  sh.setFrozenRows(1); sh.setFrozenColumns(1);
  sh.getRange(2, 1, 200, RIVAL_COLS.length).setNumberFormat('@');
  sh.getRange(2, 8, 200, 2).setNumberFormat('0.0');
  sh.getRange(2, 1, RIVAL_SEED.length, RIVAL_COLS.length).setValues(RIVAL_SEED.map(o => RIVAL_COLS.map(c => o[c[0]] === undefined ? '' : o[c[0]])));
  sh.setColumnWidths(1, RIVAL_COLS.length, 170);
  sh.getRange(2, 1, RIVAL_SEED.length, RIVAL_COLS.length).setWrap(true).setVerticalAlignment('top');
  PropertiesService.getScriptProperties().setProperty('RIVAL_SEED_VER', RIVAL_SEED_VER);
  return sh;
}

/* Thêm các dự án mới trong RIVAL_SEED mà tab DoiThu chưa có (chạy 1 lần mỗi phiên bản dữ liệu; không sửa dòng sale đã chỉnh). */
const RIVAL_SEED_VER = '2026-11-21d';
function syncRivalSeed_(sh) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('RIVAL_SEED_VER') === RIVAL_SEED_VER) return;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (props.getProperty('RIVAL_SEED_VER') === RIVAL_SEED_VER) return;
    // tiêu đề cột mới (bảng cũ chưa có)
    const hdr = sh.getRange(1, 1, 1, RIVAL_COLS.length).getValues()[0];
    RIVAL_COLS.forEach((c, i) => { if (!String(hdr[i]).trim()) sh.getRange(1, i + 1).setValue(c[1]).setFontWeight('bold').setBackground('#f3f3f3').setWrap(true); });
    const n = sh.getLastRow() - 1;
    const have = {};
    if (n > 0) {
      const vals = sh.getRange(2, 1, n, RIVAL_COLS.length).getValues();
      const seedBy = {}; RIVAL_SEED.forEach(o => { seedBy[String(o.ten).trim().toLowerCase()] = o; });
      vals.forEach((r, i) => {
        const key = String(r[0]).trim().toLowerCase(); have[key] = 1;
        const o = seedBy[key]; if (!o) return;
        // chỉ điền ô đang trống – không ghi đè chỗ sale đã sửa
        let ch = false;
        RIVAL_COLS.forEach((c, j) => {
          const sv = o[c[0]]; if (c[0] === 'capnhat' || sv === undefined || sv === '') return;
          const cur = String(r[j]).trim();
          if (cur === '') { r[j] = sv; ch = true; return; }
          if (c[0] === 'canmau' || c[0] === 'pttt') { // thêm dòng mới của dữ liệu gốc, giữ dòng sale đã nhập
            const have = {}; cur.split('\n').forEach(l => { have[l.replace(/\s/g, '').toLowerCase()] = 1; });
            const add = String(sv).split('\n').filter(l => l.trim() && !have[l.replace(/\s/g, '').toLowerCase()]);
            if (add.length) { r[j] = cur + '\n' + add.join('\n'); ch = true; }
          }
        });
        if (ch) sh.getRange(i + 2, 1, 1, RIVAL_COLS.length).setValues([r]).setWrap(true).setVerticalAlignment('top');
      });
    }
    const add = RIVAL_SEED.filter(o => !have[String(o.ten).trim().toLowerCase()]);
    if (add.length) {
      const start = sh.getLastRow() + 1;
      sh.getRange(start, 1, add.length, RIVAL_COLS.length).setNumberFormat('@');
      sh.getRange(start, 8, add.length, 2).setNumberFormat('0.0');
      sh.getRange(start, 1, add.length, RIVAL_COLS.length).setValues(add.map(o => RIVAL_COLS.map(c => o[c[0]] === undefined ? '' : o[c[0]])))
        .setWrap(true).setVerticalAlignment('top');
    }
    props.setProperty('RIVAL_SEED_VER', RIVAL_SEED_VER);
  } finally { lock.releaseLock(); }
}

function getRivals(pin) {
  checkPin_(pin);
  const sh = rivalsSheet_();
  const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  return out_(sh.getRange(2, 1, n, RIVAL_COLS.length).getValues().filter(r => String(r[0]).trim()).map(r => {
    const o = {};
    RIVAL_COLS.forEach((c, j) => o[c[0]] = isDate_(r[j]) ? Utilities.formatDate(r[j], TZ, 'dd/MM/yyyy') : r[j]);
    return o;
  }));
}

/* ------------------------------------------------------------------ thư viện câu trả lời từ chối (cả nhóm dùng chung) */
const OBJ_HEAD = ['Thời gian', 'Sale', 'Khách nói', 'Câu trả lời', 'Nhóm'];
function objSheet_() {
  const ss = ss_(); let sh = ss.getSheetByName(SH.OBJ);
  if (sh) return sh;
  sh = ss.insertSheet(SH.OBJ);
  sh.getRange(1, 1, 1, OBJ_HEAD.length).setValues([OBJ_HEAD]).setFontWeight('bold').setBackground('#f3f3f3');
  sh.setFrozenRows(1); sh.setColumnWidths(1, 2, 120); sh.setColumnWidths(3, 1, 320); sh.setColumnWidths(4, 1, 520); sh.setColumnWidths(5, 1, 140);
  sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  return sh;
}
function getObjs(pin) {
  checkPin_(pin);
  const sh = objSheet_(); const n = sh.getLastRow() - 1;
  if (n <= 0) return out_([]);
  return out_(sh.getRange(2, 1, n, OBJ_HEAD.length).getValues().filter(r => String(r[2]).trim() && String(r[3]).trim())
    .map(r => ({ t: isDate_(r[0]) ? iso_(r[0]) : String(r[0]), sale: String(r[1]), q: String(r[2]), a: String(r[3]), nhom: String(r[4]) })).slice(-500));
}
function saveObj(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  const q = clean_(rec.q, 500).trim(), a = clean_(rec.a, 2000).trim();
  if (!q || !a) throw new Error('Cần có câu khách nói và câu trả lời.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { objSheet_().appendRow([new Date(), clean_(rec.sale, 80), q, a, clean_(rec.nhom, 80)]); return out_({ ok: true }); }
  finally { lock.releaseLock(); }
}

function saveRival(pin, rec) {
  const toi = checkPin_(pin);
  rec = Object.assign({}, rec, { sale: toi });
  const name = String(rec.ten || '').trim();
  if (!name) throw new Error('Nhập tên dự án.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = rivalsSheet_();
    rec.capnhat = Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy') + (rec.sale ? ' – ' + clean_(rec.sale, 60) : '');
    const row = RIVAL_COLS.map(c => (c[0] === 'giatu' || c[0] === 'giaden')
      ? (rec[c[0]] === '' || rec[c[0]] == null || !isFinite(Number(rec[c[0]])) ? '' : Number(rec[c[0]]))
      : clean_(rec[c[0]], 1500));
    const n = sh.getLastRow() - 1;
    const key = name.toLowerCase();
    if (n > 0) {
      const names = sh.getRange(2, 1, n, 1).getValues();
      for (let i = 0; i < names.length; i++) {
        if (String(names[i][0]).trim().toLowerCase() === key) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return out_({ ok: true, updated: true }); }
      }
    }
    sh.appendRow(row);
    return out_({ ok: true, updated: false });
  } finally { lock.releaseLock(); }
}

/* ------------------------------------------------------------------ setup */
function setup() {
  const daCo = PropertiesService.getScriptProperties().getProperty('SS_ID');
  if (daCo || (SpreadsheetApp.getActiveSpreadsheet() && SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SH.PRICE))) throw new Error('App đã cài đặt, không chạy lại setup() để tránh mất dữ liệu.');
  // Dùng Sheet gắn với script; nếu là project độc lập (script.google.com) thì dùng Sheet đã tạo trước đó hoặc tạo Sheet mới.
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss && props.getProperty('SS_ID')) { try { ss = SpreadsheetApp.openById(props.getProperty('SS_ID')); } catch (e) { ss = null; } }
  if (!ss) ss = SpreadsheetApp.create('NewSky Sale Hub – Data');
  props.setProperty('SS_ID', ss.getId());
  Logger.log('Google Sheet dữ liệu: ' + ss.getUrl());
  ss.setSpreadsheetTimeZone(TZ);

  const sheet = (name) => ss.getSheetByName(name) || ss.insertSheet(name);
  const head = (sh, h) => {
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#f3f3f3').setWrap(true);
    sh.setFrozenRows(1);
  };

  // Hướng dẫn
  const g = sheet(SH.GUIDE);
  g.clear();
  g.getRange(1, 1, 9, 1).setValues([
    ['NEWSKY SALE HUB – DỮ LIỆU CỦA WEB APP'],
    ['• CauHinh: tham số chung (VAT, chiết khấu, lãi suất, ngày bàn giao, mức thuê, mục tiêu KPI, APP_PIN). Sửa ở cột B.'],
    ['• BangGia: 594 căn. Đổi giá = sửa cột I "Đơn giá gốc (đ/m² TT)"; cột J–L tự tính. Căn đã bán: đổi cột M thành "Đã bán" hoặc "Giữ chỗ".'],
    ['• KhachHang: danh sách khách của từng sale (tab Khách & hôm nay). GiuCho: yêu cầu giữ căn – quản lý duyệt trong app (nút Quản lý, mã QUANLY_PIN ở CauHinh).'],
    ['• ThongBao: quản lý đăng trong app hoặc gõ thẳng 1 dòng (Tiêu đề, Nội dung, Mức, Hiệu lực đến). DaDocThongBao: ai đã đọc. TuChoi: thư viện câu trả lời của nhóm.'],
    ['• KPI: mỗi sale mỗi ngày 1 dòng, app tự ghi/ghi đè. KhachMat, PhieuTuVan: app tự thêm dòng. DoiThu: dữ liệu đối thủ – sửa trực tiếp hoặc qua app.'],
    ['• Không đổi tên tab, không chèn cột vào giữa các tab dữ liệu.'],
    ['• Nguồn giá: file "13112026 - FILE CHECK GIÁ - BCONS NEWSKY GHC PS". PTTT theo TB 30/TB-SHQT, 31/TB-SHQT (05/10/2026).'],
    ['• Thông tin khách hàng là dữ liệu cá nhân: chỉ chia sẻ Sheet cho người quản lý.'],
    [''],
    ['Triển khai: Apps Script → Triển khai → Ứng dụng web (Thực thi: Tôi). Sau khi sửa code: Quản lý triển khai → Sửa → Phiên bản mới.']
  ]);
  g.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  g.setColumnWidth(1, 900);

  // Cấu hình
  const c = sheet(SH.CFG);
  c.clear();
  const cfg = [
    ['Tham số', 'Giá trị', 'Ghi chú'],
    ['APP_PIN', '', 'Mã vào app (để trống = không hỏi mã). Nên đặt 4–6 số.'],
    ['VAT', 0.1, 'Thuế VAT'],
    ['PBT', 0.02, 'Phí bảo trì, tính trên giá chưa VAT'],
    ['CK_08', 0.0565, 'Chiết khấu PTTT 08 trên giá chưa VAT'],
    ['CK_10', 0.0215, 'Chiết khấu PTTT 10 trên giá chưa VAT'],
    ['LS_09', 0.069, 'PTTT 09: KH trả lãi tối đa'],
    ['HTLS_10_THANG', 18, 'PTTT 10: CĐT hỗ trợ lãi + ân hạn gốc tối đa (tháng)'],
    ['KY_HDMB_SAU_COC', 1, 'Ký HĐMB sau cọc (tháng)'],
    ['SO_SAU_BG', 12, 'Nhận sổ sau bàn giao (tháng) – giả định'],
    ['NGAY_BAN_GIAO', new Date(2028, 5, 30), 'Bàn giao dự kiến Quý II/2028'],
    ['NGUONG_1', 65, 'm² thông thủy'],
    ['NGUONG_2', 80, 'm² thông thủy'],
    ['THUE_1', 11000000, 'Thuê cam kết dưới ngưỡng 1 (theo slide GĐS – chờ văn bản CĐT)'],
    ['THUE_2', 13000000, 'Từ ngưỡng 1 đến dưới ngưỡng 2'],
    ['THUE_3', 15000000, 'Từ ngưỡng 2 và shophouse'],
    ['NGAY_BANG_GIA', '13/11/2026', 'Hiện trên báo giá'],
    ['KE_HOACH_BAT_DAU', new Date(2026, 10, 23), 'Ngày 1 của kế hoạch 30 ngày'],
    ['MT_GOI', 150, 'Mục tiêu tuần – cuộc gọi'],
    ['MT_NGHE', 90, 'Mục tiêu tuần – nghe máy'],
    ['MT_ZALO', 50, 'Mục tiêu tuần – kết bạn Zalo'],
    ['MT_HEN', 4, 'Mục tiêu tuần – hẹn gặp'],
    ['MT_XEM', 3, 'Mục tiêu tuần – xem nhà mẫu'],
    ['MT_GIU', 1, 'Mục tiêu tuần – giữ chỗ'],
    ['MT_COC', 1, 'Mục tiêu tuần – cọc'],
    ['MT_LEAD', 10, 'Mục tiêu tuần – lead tự tạo'],
    ['MT_BAI', 3, 'Mục tiêu tuần – bài đăng'],
    ['QUANLY_PIN', '', 'Mã quản lý: duyệt giữ chỗ, đăng thông báo. Để trống = tắt chức năng quản lý.']
  ];
  c.getRange(1, 1, cfg.length, 3).setValues(cfg);
  c.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#f3f3f3');
  c.getRange(2, 2, cfg.length - 1, 1).setBackground('#fff2cc').setFontColor('#1f4e9e');
  c.getRange('B17').setNumberFormat('@').setValue('13/11/2026');
  c.getRange('B11').setNumberFormat('dd/mm/yyyy');
  c.getRange('B18').setNumberFormat('dd/mm/yyyy');
  c.getRange('B3:B7').setNumberFormat('0.00%');
  c.getRange('B14:B16').setNumberFormat('#,##0');
  c.setColumnWidths(1, 1, 170); c.setColumnWidths(2, 1, 120); c.setColumnWidths(3, 1, 460);
  c.setFrozenRows(1);

  // Bảng giá (công thức đọc chiết khấu từ CauHinh)
  const p = sheet(SH.PRICE);
  p.clear();
  head(p, ['Mã căn', 'Cụm', 'Tầng', 'PN', 'WC', 'DT tim tường (m²)', 'DT thông thủy (m²)', 'Hướng view', 'Đơn giá gốc (đ/m² TT)',
    'Giá PTTT 08 chưa VAT', 'Giá PTTT 09 chưa VAT', 'Giá PTTT 10 chưa VAT', 'Trạng thái']);
  const rows = UNITS.map((u, i) => {
    const r = i + 2; const [ma, tim, tt, pn, wc, v, goc] = u; const parts = ma.split('.');
    return [ma, parts[0], Number(parts[1].split('-')[0]), pn, wc, tim, tt, VIEWS[v], goc,
      `=ROUND(ROUND(I${r}*(1-CauHinh!$B$5),0)*G${r},0)`, `=ROUND(I${r}*G${r},0)`, `=ROUND(ROUND(I${r}*(1-CauHinh!$B$6),0)*G${r},0)`, 'Còn'];
  });
  p.getRange(2, 1, rows.length, 13).setValues(rows);
  p.getRange(2, 6, rows.length, 2).setNumberFormat('0.00');
  p.getRange(2, 9, rows.length, 4).setNumberFormat('#,##0');
  p.getRange(2, 9, rows.length, 1).setFontColor('#1f4e9e');
  p.getRange(2, 13, rows.length, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Còn', 'Giữ chỗ', 'Đã bán'], true).build());
  p.setFrozenColumns(1);
  p.setColumnWidths(1, 13, 110);

  head(sheet(SH.KPI), KPI_HEAD);
  sheet(SH.KPI).getRange('C:C').setNumberFormat('dd/mm/yyyy');
  head(sheet(SH.LOST), LOST_HEAD);
  sheet(SH.LOST).getRange('C:C').setNumberFormat('dd/mm/yyyy');
  rivalsSheet_();
  tbl_(SH.CUS, CUS_COLS); tbl_(SH.NOTE, NOTE_COLS); tbl_(SH.READ, READ_COLS); tbl_(SH.HOLD, HOLD_COLS);
  head(sheet(SH.FORM), FORM_HEAD);
  sheet(SH.FORM).getRange('T:T').setNumberFormat('dd/mm/yyyy');

  const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  ss.setActiveSheet(g);
  SpreadsheetApp.flush();
  Logger.log('Xong: đã tạo ' + rows.length + ' căn. Mở Sheet ở link trên để đặt APP_PIN, rồi Triển khai → Ứng dụng web.');
  return ss.getUrl();
}

/* 594 căn: [mã, DT tim tường, DT thông thủy, PN, WC, chỉ số view, đơn giá gốc đ/m² TT] – file giá 13/11/2026 */
const UNITS = [["A1.12-06",98.8,89.36,3,3,0,55152648],["A1.13-06",98.8,89.36,3,3,0,54243385],["A1.13-07",98.48,89.26,3,3,1,52430180],["A1.14-06",98.8,89.36,3,3,0,55152648],["A1.14-07",98.48,89.26,3,3,1,53337393],["A1.15-07",98.48,89.26,3,3,1,53394799],["A1.16-07",98.48,89.26,3,3,1,54642345],["A1.17-06",98.8,89.36,3,3,0,55266434],["A1.17-07",98.48,89.26,3,3,1,53451179],["A1.18-14",65.68,59.62,2,2,2,55792093],["A1.19-06",98.8,89.36,3,3,0,57369940],["A1.20-07",98.48,89.26,3,3,1,54018060],["A1.21-06",98.8,89.36,3,3,0,55209029],["A1.21-07",98.48,89.26,3,3,1,53394799],["A1.23-06",98.8,89.36,3,3,0,55096268],["A1.23-07",98.48,89.26,3,3,1,53281013],["A1.24-07",98.48,89.26,3,3,1,52146227],["A1.25-06",98.8,89.36,3,3,0,55096268],["A1.25-16",72.47,66.11,3,2,3,59461951],["A1.26-18",73.85,67.71,2,2,3,53274447],["A1.27-06",98.8,89.36,3,3,0,54528362],["A1.27-16",72.47,66.11,3,2,3,58899171],["A1.28-06",98.8,89.36,3,3,0,53959432],["A1.28-16",72.47,66.11,3,2,3,58335366],["A1.29-06",98.8,89.36,3,3,0,52253665],["A2.1-05",167.3,148.52,0,1,4,59621625],["A2.1-06",123.27,111.81,0,1,4,59463840],["A2.4-06",74.68,66.71,3,2,5,60148768],["A2.4-13",98.48,88.75,3,3,0,51875726],["A2.4-14",73.8,65.7,3,2,6,58621369],["A2.5-06",74.68,66.71,3,2,5,62277900],["A2.5-13",98.48,88.75,3,3,0,53986407],["A2.5-14",72.88,65.64,3,2,6,60055484],["A2.5-15",73.31,66.76,2,2,6,53467166],["A2.5-16",72.65,66.19,2,2,6,53442563],["A2.6-13",98.48,88.75,3,3,0,54157599],["A2.6-15",73.31,66.76,2,2,6,53638358],["A2.6-16",72.65,66.19,2,2,6,53612730],["A2.7-06",74.68,66.71,3,2,5,62393737],["A2.7-13",98.48,88.75,3,3,0,54100193],["A2.7-14",72.88,65.64,3,2,6,60169270],["A2.7-15",73.31,66.76,2,2,6,53580952],["A2.7-16",72.65,66.19,2,2,6,53555324],["A2.8-13",98.48,88.75,3,3,0,54899771],["A2.8-14",72.88,65.64,3,2,6,60969873],["A2.8-15",73.31,66.76,2,2,6,54372329],["A2.8-16",72.65,66.19,2,2,6,54346702],["A2.9-06",74.68,66.71,3,2,5,63602330],["A2.9-13",98.48,88.75,3,3,0,55299560],["A2.9-15",73.31,66.76,2,2,6,54765968],["A2.9-16",72.65,66.19,2,2,6,54740340],["A2.10-13",98.48,89.22,3,3,0,55007771],["A2.10-14",72.88,66.07,3,2,6,60968848],["A2.10-15",73.31,66.97,2,2,6,54594776],["A2.10-16",72.65,66.44,2,2,6,54534295],["A2.11-13",98.48,89.22,3,3,0,53984721],["A2.11-14",72.88,66.07,3,2,6,59947848],["A2.11-15",73.31,66.97,2,2,6,53580952],["A2.11-16",72.65,66.44,2,2,6,53522521],["A2.12-13",98.48,89.22,3,3,0,53928340],["A2.12-14",72.88,66.07,3,2,6,59891468],["A2.12-15",73.31,66.97,2,2,6,53525597],["A2.12-16",72.65,66.44,2,2,6,53467166],["A2.13-05",74.68,67.06,3,2,7,59549084],["A2.13-06",74.68,67.06,3,2,5,61266127],["A2.13-13",98.48,89.22,3,3,0,53021127],["A2.13-14",72.88,66.07,3,2,6,58984254],["A2.13-15",73.31,66.97,2,2,6,52625559],["A2.13-16",72.65,66.44,2,2,6,52567128],["A2.14-13",98.48,89.22,3,3,0,53928340],["A2.14-14",72.88,66.07,3,2,6,59891468],["A2.14-15",73.31,66.97,2,2,6,53525597],["A2.14-16",72.65,66.44,2,2,6,53467166],["A2.15-06",74.68,67.06,3,2,5,62239972],["A2.15-13",98.48,89.22,3,3,0,53984721],["A2.15-14",72.88,66.07,3,2,6,59947848],["A2.16-06",74.68,67.06,3,2,5,63499820],["A2.16-13",98.48,89.22,3,3,0,55234318],["A2.16-14",72.88,66.07,3,2,6,61196420],["A2.16-15",73.31,66.97,2,2,6,54820298],["A2.16-16",72.65,66.44,2,2,6,54759817],["A2.17-05",74.68,67.06,3,2,7,60579310],["A2.17-06",74.68,67.06,3,2,5,62296352],["A2.17-13",98.48,89.22,3,3,0,54042126],["A2.17-14",72.88,66.07,3,2,6,60005254],["A2.17-16",72.65,66.44,2,2,6,53579927],["A2.18-06",74.68,67.06,3,2,5,63556200],["A2.18-13",98.48,89.22,3,3,0,55290698],["A2.18-14",72.88,66.07,3,2,6,61252800],["A2.20-06",74.68,67.06,3,2,5,62869383],["A2.20-13",98.48,89.22,3,3,0,54610032],["A2.20-14",73.69,66.07,3,2,6,61245625],["A2.21-13",98.48,89.22,3,3,0,53984721],["A2.21-14",72.88,66.07,3,2,6,59947848],["A2.21-15",73.31,66.97,2,2,6,53580952],["A2.22-06",74.68,67.06,3,2,5,62182566],["A2.22-13",98.48,89.22,3,3,0,53928340],["A2.22-14",72.88,66.07,3,2,6,59891468],["A2.22-15",73.31,66.97,2,2,6,53525597],["A2.22-16",72.65,66.44,2,2,6,53467166],["A2.23-05",74.68,67.06,3,2,7,60407093],["A2.23-13",98.48,89.22,3,3,0,53872985],["A2.23-14",72.88,66.07,3,2,6,59834062],["A2.23-15",73.31,66.97,2,2,6,53470241],["A2.23-16",72.65,66.44,2,2,6,53410785],["A2.24-06",74.68,67.06,3,2,5,60979099],["A2.24-13",98.48,89.22,3,3,0,52737174],["A2.24-14",72.88,66.07,3,2,6,58701326],["A2.24-16",72.65,66.44,2,2,6,52286251],["A2.25-05",74.68,67.06,3,2,7,60407093],["A2.25-13",98.48,89.22,3,3,0,53872985],["A2.25-14",72.88,66.07,3,2,6,59834062],["A2.25-15",73.31,66.97,2,2,6,53470241],["A2.25-16",72.65,66.44,2,2,6,53410785],["A2.26-05",74.68,67.06,3,2,7,60407093],["A2.26-06",74.68,67.06,3,2,5,62125160],["A2.26-13",98.48,89.22,3,3,0,53872985],["A2.26-14",72.88,66.07,3,2,6,59834062],["A2.26-15",73.31,66.97,2,2,6,53470241],["A2.26-16",72.65,66.44,2,2,6,53410785],["A2.27-06",74.68,67.06,3,2,5,61552130],["A2.27-13",98.48,89.22,3,3,0,53305079],["A2.27-14",72.88,66.07,3,2,6,59268207],["A2.27-15",73.31,66.97,2,2,6,52906436],["A2.27-16",72.65,66.44,2,2,6,52849031],["A2.28-06",74.68,67.06,3,2,5,60979099],["A2.28-14",72.88,66.07,3,2,6,58701326],["A2.28-15",73.31,66.97,2,2,6,52343656],["A2.28-16",72.65,66.44,2,2,6,52286251],["A2.29-05",74.68,67.06,3,2,7,57545014],["A2.29-06",74.68,67.06,3,2,5,59263081],["A2.29-16",72.65,66.44,2,2,6,50598936],["B1.1-01",148.1,133.84,0,1,4,58009605],["B1.1-02",124.49,112.29,0,1,4,59795490],["B1.1-03",104.48,93.73,0,1,4,60122115],["B1.1-04",140.17,124.39,0,1,0,57938250],["B1.1-05",167.66,150.94,0,1,8,60470850],["B1.1-06",128.09,116.23,0,1,2,62217540],["B1.3-01",77.81,70.06,3,2,5,57960179],["B1.3-02",55.15,49.89,2,2,4,61951919],["B1.3-03",55.15,49.98,2,2,4,61840183],["B1.3-04",74.71,66.65,3,2,0,65414706],["B1.3-11",74.86,67.92,3,2,4,63186139],["B1.3-12",55.05,49.43,2,2,4,59552159],["B1.4-01",77.81,70.06,3,2,5,55842068],["B1.4-02",55.15,49.89,2,2,4,58542436],["B1.4-03",55.15,49.98,2,2,4,58436851],["B1.4-04",74.82,66.65,3,2,0,63536386],["B1.4-07",77.83,70.04,3,2,1,61722501],["B1.4-08",55.17,49.87,2,2,2,57448654],["B1.4-10",74.86,67.92,3,2,2,60060822],["B1.4-11",74.86,67.92,3,2,4,61220744],["B1.5-01",77.81,70.06,3,2,5,56647026],["B1.5-04",74.82,66.65,3,2,0,64183561],["B1.5-05",74.68,66.78,3,2,1,62788400],["B1.5-07",77.83,70.04,3,2,1,62390661],["B1.5-10",74.86,67.92,3,2,2,60749476],["B1.5-11",74.86,67.92,3,2,4,61883237],["B1.6-01",77.81,70.06,3,2,5,56818218],["B1.6-03",55.15,49.98,2,2,4,60705397],["B1.6-04",74.82,66.65,3,2,0,64355778],["B1.6-05",74.68,66.78,3,2,1,62960617],["B1.6-07",77.83,70.04,3,2,1,62561853],["B1.6-10",74.86,67.92,3,2,2,60919643],["B1.6-11",74.86,67.92,3,2,4,62053403],["B1.7-01",77.81,70.06,3,2,5,56760812],["B1.7-02",55.15,49.89,2,2,4,60758702],["B1.7-03",55.15,49.98,2,2,4,60649016],["B1.7-04",74.82,66.65,3,2,0,64297347],["B1.7-05",74.68,66.78,3,2,1,62903211],["B1.7-07",77.83,70.04,3,2,1,62505473],["B1.7-10",74.86,67.92,3,2,2,60863262],["B1.7-11",74.86,67.92,3,2,4,61997023],["B1.8-01",77.81,70.06,3,2,5,57560390],["B1.8-02",55.15,49.89,2,2,4,61553155],["B1.8-03",55.15,49.98,2,2,4,61442444],["B1.8-04",74.82,66.65,3,2,0,65106151],["B1.8-05",74.68,66.78,3,2,1,63707915],["B1.8-07",77.83,70.04,3,2,1,63305051],["B1.8-10",74.86,67.92,3,2,2,61655665],["B1.8-11",74.86,67.92,3,2,4,62789425],["B1.8-12",55.05,49.43,2,2,4,59151345],["B1.9-01",77.81,70.06,3,2,5,57960179],["B1.9-02",55.15,49.89,2,2,4,61951919],["B1.9-03",55.15,49.98,2,2,4,61840183],["B1.9-04",74.82,66.65,3,2,0,65511066],["B1.9-05",74.68,66.78,3,2,1,64110779],["B1.9-07",77.83,70.04,3,2,1,63704840],["B1.9-10",74.86,67.92,3,2,2,62053403],["B1.9-11",74.86,67.92,3,2,4,63186139],["B1.9-12",55.05,49.43,2,2,4,59552159],["B1.10-01",77.81,70.39,3,2,5,57688528],["B1.10-04",74.82,66.89,3,2,0,65275293],["B1.10-05",74.68,67.0,3,2,1,63900634],["B1.10-07",77.83,70.38,3,2,1,63397310],["B1.10-10",74.86,68.1,3,2,2,61889387],["B1.10-11",74.86,68.1,3,2,4,63020073],["B1.11-01",77.81,70.39,3,2,5,56665478],["B1.11-03",55.15,50.23,2,2,4,60516779],["B1.11-04",74.82,66.89,3,2,0,64240967],["B1.11-05",74.68,67.0,3,2,1,62868358],["B1.11-07",77.83,70.38,3,2,1,62374260],["B1.11-10",74.86,68.1,3,2,2,60871463],["B1.11-11",74.86,68.1,3,2,4,62002148],["B1.12-01",77.81,70.39,3,2,5,56608072],["B1.12-03",55.15,50.23,2,2,4,60460398],["B1.12-04",74.82,66.89,3,2,0,64182536],["B1.12-05",74.68,67.0,3,2,1,62810952],["B1.12-07",77.83,70.38,3,2,1,62315829],["B1.12-10",74.86,68.1,3,2,2,60815083],["B1.12-11",74.86,68.1,3,2,4,61944743],["B1.12-12",55.05,49.84,2,2,4,57982731],["B1.13-01",77.81,70.39,3,2,5,55698809],["B1.13-02",55.15,50.12,2,2,4,59687473],["B1.13-04",74.82,66.89,3,2,0,63261996],["B1.13-05",74.68,67.0,3,2,1,61893488],["B1.13-07",77.83,70.38,3,2,1,61406565],["B1.13-10",74.86,68.1,3,2,2,59909919],["B1.13-11",74.86,68.1,3,2,4,61040605],["B1.14-01",77.81,70.39,3,2,5,56608072],["B1.14-02",55.15,50.12,2,2,4,60592636],["B1.14-03",55.15,50.23,2,2,4,60460398],["B1.14-04",74.82,66.89,3,2,0,64182536],["B1.14-05",74.68,67.0,3,2,1,62810952],["B1.14-06",55.13,50.01,2,2,2,59570611],["B1.14-07",77.83,70.38,3,2,1,62315829],["B1.14-10",74.86,68.1,3,2,2,60815083],["B1.14-11",74.86,68.1,3,2,4,61944743],["B1.15-02",55.15,50.12,2,2,4,60649016],["B1.15-04",74.82,66.89,3,2,0,65782750],["B1.15-05",74.68,67.0,3,2,1,64377199],["B1.15-06",55.13,50.01,2,2,2,59626992],["B1.15-07",77.83,70.38,3,2,1,63871242],["B1.15-10",74.86,68.1,3,2,2,62332378],["B1.15-11",74.86,68.1,3,2,4,63490200],["B1.16-01",77.81,70.39,3,2,5,57915075],["B1.16-03",55.15,50.23,2,2,4,61759200],["B1.16-04",74.82,66.89,3,2,0,65504915],["B1.16-05",74.68,67.0,3,2,1,64129231],["B1.16-07",77.83,70.38,3,2,1,63623857],["B1.16-10",74.86,68.1,3,2,2,62115935],["B1.16-11",74.86,68.1,3,2,4,63244570],["B1.17-01",77.81,70.39,3,2,5,56721858],["B1.17-03",55.15,50.23,2,2,4,60572134],["B1.17-04",74.82,66.89,3,2,0,64297347],["B1.17-05",74.68,67.0,3,2,1,62925764],["B1.17-07",77.83,70.38,3,2,1,62430640],["B1.17-10",74.86,68.1,3,2,2,60927844],["B1.17-11",74.86,68.1,3,2,4,62058529],["B1.18-01",77.81,70.39,3,2,5,57972480],["B1.18-04",74.82,66.89,3,2,0,65563346],["B1.18-05",74.68,67.0,3,2,1,64186637],["B1.18-07",77.83,70.38,3,2,1,63681262],["B1.18-10",74.86,68.1,3,2,2,62171290],["B1.18-11",74.86,68.1,3,2,4,63301975],["B1.19-01",77.81,70.39,3,2,5,58825364],["B1.19-02",55.15,50.12,2,2,4,62799676],["B1.19-04",74.82,66.89,3,2,0,66425455],["B1.19-10",74.86,68.1,3,2,2,63020073],["B1.19-11",74.86,68.1,3,2,4,64149733],["B1.20-01",77.81,70.39,3,2,5,57289764],["B1.20-02",55.15,50.12,2,2,4,61271252],["B1.20-04",74.82,66.89,3,2,0,64872428],["B1.20-10",74.86,68.1,3,2,2,61492674],["B1.20-11",74.86,68.1,3,2,4,62623359],["B1.21-01",77.81,70.39,3,2,5,58025449],["B1.21-02",55.15,50.12,2,2,4,60649016],["B1.21-04",74.82,66.89,3,2,0,65782750],["B1.21-05",74.68,67.0,3,2,1,64377199],["B1.21-06",55.13,50.01,2,2,2,59626992],["B1.21-07",77.83,70.38,3,2,1,63871242],["B1.21-08",55.17,50.11,2,2,2,59551134],["B1.21-09",54.76,49.73,2,2,2,59560360],["B1.21-10",74.86,68.1,3,2,2,62332378],["B1.21-11",74.86,68.1,3,2,4,63490200],["B1.22-02",55.15,50.12,2,2,4,60592636],["B1.22-04",74.82,66.89,3,2,0,64182536],["B1.22-05",74.68,67.0,3,2,1,62810952],["B1.22-07",77.83,70.38,3,2,1,62315829],["B1.22-10",74.86,68.1,3,2,2,60815083],["B1.22-11",74.86,68.1,3,2,4,61944743],["B1.23-01",77.81,70.39,3,2,5,56551692],["B1.23-03",55.15,50.23,2,2,4,60402992],["B1.23-04",74.82,66.89,3,2,0,64125131],["B1.23-05",74.68,67.0,3,2,1,62753547],["B1.23-06",55.13,50.01,2,2,2,59514231],["B1.23-07",77.83,70.38,3,2,1,62259449],["B1.23-10",74.86,68.1,3,2,2,60758702],["B1.23-11",74.86,68.1,3,2,4,61889387],["B1.24-01",77.81,70.39,3,2,5,55414856],["B1.24-04",74.82,66.89,3,2,0,62974968],["B1.24-05",74.68,67.0,3,2,1,61607485],["B1.24-06",55.13,50.01,2,2,2,58380470],["B1.24-07",77.83,70.38,3,2,1,61122613],["B1.24-08",55.17,50.11,2,2,2,58306663],["B1.24-09",54.76,49.73,2,2,2,58314864],["B1.24-10",74.86,68.1,3,2,2,59628017],["B1.24-11",74.86,68.1,3,2,4,60758702],["B1.24-12",55.05,49.84,2,2,4,56790540],["B1.25-02",55.15,50.12,2,2,4,60536255],["B1.25-03",55.15,50.23,2,2,4,60402992],["B1.25-04",74.82,66.89,3,2,0,64125131],["B1.25-05",74.68,67.0,3,2,1,62753547],["B1.25-06",55.13,50.01,2,2,2,59514231],["B1.25-07",77.83,70.38,3,2,1,62259449],["B1.25-10",74.86,68.1,3,2,2,60758702],["B1.25-11",74.86,68.1,3,2,4,61889387],["B1.26-01",77.81,70.39,3,2,5,56551692],["B1.26-02",55.15,50.12,2,2,4,60536255],["B1.26-03",55.15,50.23,2,2,4,60402992],["B1.26-04",74.82,66.89,3,2,0,64125131],["B1.26-05",74.68,67.0,3,2,1,62753547],["B1.26-06",55.13,50.01,2,2,2,59514231],["B1.26-07",77.83,70.38,3,2,1,62259449],["B1.26-10",74.86,68.1,3,2,2,60758702],["B1.26-11",74.86,68.1,3,2,4,61889387],["B1.27-01",77.81,70.39,3,2,5,57326348],["B1.27-02",55.15,50.12,2,2,4,59970400],["B1.27-03",55.15,50.23,2,2,4,59838162],["B1.27-04",74.82,66.89,3,2,0,65075250],["B1.27-05",74.68,67.0,3,2,1,63672848],["B1.27-06",55.13,50.01,2,2,2,58947350],["B1.27-07",77.83,70.38,3,2,1,63172140],["B1.27-08",55.17,50.11,2,2,2,58872518],["B1.27-09",54.76,49.73,2,2,2,58881744],["B1.27-10",74.86,68.1,3,2,2,61637475],["B1.27-11",74.86,68.1,3,2,4,62795297],["B1.27-12",55.05,49.84,2,2,4,57358445],["B1.28-03",55.15,50.23,2,2,4,59275382],["B1.28-04",74.82,66.89,3,2,0,62974968],["B1.28-05",74.68,67.0,3,2,1,61607485],["B1.28-06",55.13,50.01,2,2,2,58380470],["B1.28-07",77.83,70.38,3,2,1,61122613],["B1.28-10",74.86,68.1,3,2,2,59628017],["B1.28-11",74.86,68.1,3,2,4,60758702],["B1.29-01",77.81,70.39,3,2,5,54999158],["B1.29-02",55.15,50.12,2,2,4,57708005],["B1.29-03",55.15,50.23,2,2,4,57580892],["B1.29-04",74.82,66.89,3,2,0,62718669],["B1.29-05",74.68,67.0,3,2,1,61326763],["B1.29-06",55.13,50.01,2,2,2,56679829],["B1.29-07",77.83,70.38,3,2,1,60843900],["B1.29-08",55.17,50.11,2,2,2,56608072],["B1.29-09",54.76,49.73,2,2,2,56616273],["B1.29-10",74.86,68.1,3,2,2,59322882],["B1.29-11",74.86,68.1,3,2,4,60480703],["B1.29-12",55.05,49.84,2,2,4,55086824],["B2.1-15",118.03,106.49,0,1,2,63692880],["B2.1-18",162.85,143.58,0,1,5,60032670],["B2.1-19",172.61,154.7,0,1,4,51181635],["B2.1-20",157.36,140.05,0,1,4,55505145],["B2.1-21",126.91,115.98,0,1,4,56813655],["B2.1-22",150.25,135.9,0,1,0,59073900],["B2.3-01",55.05,49.43,2,2,4,59552159],["B2.3-02",74.86,67.92,3,2,4,63186139],["B2.3-05",55.17,49.87,2,2,2,60861212],["B2.3-06",77.83,69.99,3,2,7,63750969],["B2.3-08",55.17,49.74,2,2,2,61020103],["B2.3-10",80.47,71.8,3,2,5,65404455],["B2.3-11",47.37,41.83,2,1,4,64921633],["B2.3-12",47.25,42.05,2,1,4,64418309],["B2.3-13",65.54,59.17,2,2,4,58660322],["B2.3-15",77.83,70.06,3,2,0,57974531],["B2.4-01",55.05,49.43,2,2,4,56116024],["B2.4-02",74.86,67.92,3,2,4,61220744],["B2.4-03",74.86,67.92,3,2,2,60060822],["B2.4-05",55.17,49.87,2,2,2,57448654],["B2.4-06",77.83,69.99,3,2,7,61766588],["B2.4-09",94.7,85.42,3,3,7,50731174],["B2.4-10",80.47,71.8,3,2,5,61945768],["B2.4-12",47.25,42.05,2,1,4,60951421],["B2.4-13",65.54,59.17,2,2,4,55241614],["B2.4-14",65.69,59.22,2,2,4,55321572],["B2.4-15",77.83,70.06,3,2,0,55856764],["B2.5-02",74.86,67.92,3,2,4,61883237],["B2.5-03",74.86,67.92,3,2,2,60749476],["B2.5-06",77.83,69.99,3,2,7,62435766],["B2.5-09",94.7,85.54,3,3,7,52767023],["B2.5-10",80.47,71.8,3,2,5,64079001],["B2.5-13",65.54,59.17,2,2,4,57350245],["B2.5-14",65.69,59.22,2,2,4,57432253],["B2.5-15",77.83,70.06,3,2,0,56661377],["B2.6-02",74.86,67.92,3,2,4,62053403],["B2.6-03",74.86,67.92,3,2,2,60919643],["B2.6-06",77.83,69.99,3,2,7,62606957],["B2.6-10",80.47,71.8,3,2,5,64251218],["B2.6-14",65.69,59.22,2,2,4,57603444],["B2.6-15",77.83,70.06,3,2,0,56832569],["B2.7-01",55.05,49.43,2,2,4,58348692],["B2.7-02",74.86,67.92,3,2,4,61997023],["B2.7-03",74.86,67.92,3,2,2,60863262],["B2.7-06",77.83,69.99,3,2,7,62550577],["B2.7-07",55.13,49.73,2,2,2,58081141],["B2.7-08",55.17,49.74,2,2,2,59822786],["B2.7-10",80.47,71.8,3,2,5,64192787],["B2.7-13",65.54,59.17,2,2,4,57464031],["B2.7-14",65.69,59.22,2,2,4,57547064],["B2.7-15",77.83,70.06,3,2,0,56776189],["B2.8-01",55.05,49.43,2,2,4,59151345],["B2.8-02",74.86,67.92,3,2,4,62789425],["B2.8-03",74.86,67.92,3,2,2,61655665],["B2.8-06",77.83,69.99,3,2,7,63350155],["B2.8-09",94.7,85.54,3,3,7,53677311],["B2.8-10",80.47,71.8,3,2,5,65000566],["B2.8-11",47.37,41.83,2,1,4,64513643],["B2.8-13",65.54,59.17,2,2,4,58260533],["B2.8-14",65.69,59.22,2,2,4,58344592],["B2.8-15",77.83,70.06,3,2,0,57574742],["B2.9-01",55.05,49.43,2,2,4,59552159],["B2.9-02",74.86,67.92,3,2,4,63186139],["B2.9-03",74.86,67.92,3,2,2,62053403],["B2.9-06",77.83,69.99,3,2,7,65280992],["B2.9-09",94.7,85.54,3,3,7,54076075],["B2.9-10",80.47,71.8,3,2,5,65404455],["B2.9-13",65.54,59.17,2,2,4,58660322],["B2.9-14",65.69,59.22,2,2,4,58744381],["B2.9-15",77.83,70.06,3,2,0,57974531],["B2.10-01",55.05,49.84,2,2,4,59062162],["B2.10-02",74.86,68.1,3,2,4,63020073],["B2.10-03",74.86,68.1,3,2,2,61889387],["B2.10-06",77.83,70.36,3,2,7,63415761],["B2.10-10",80.47,72.09,3,2,5,65141005],["B2.10-13",65.54,59.45,2,2,4,58383545],["B2.10-15",77.83,70.39,3,2,0,57702879],["B2.11-02",74.86,68.1,3,2,4,62002148],["B2.11-03",74.86,68.1,3,2,2,60871463],["B2.11-06",77.83,70.36,3,2,7,62391686],["B2.11-10",80.47,72.09,3,2,5,64107704],["B2.11-14",65.69,59.49,2,2,4,57455830],["B2.11-15",77.83,70.39,3,2,0,56679829],["B2.12-02",74.86,68.1,3,2,4,61944743],["B2.12-03",74.86,68.1,3,2,2,60815083],["B2.12-09",94.7,85.89,3,3,7,52778299],["B2.12-10",80.47,72.09,3,2,5,64050298],["B2.12-15",77.83,70.39,3,2,0,56622424],["B2.13-01",55.05,49.84,2,2,4,57074493],["B2.13-02",74.86,68.1,3,2,4,61040605],["B2.13-03",74.86,68.1,3,2,2,59909919],["B2.13-06",77.83,70.36,3,2,7,61423992],["B2.13-08",55.17,50.11,2,2,2,58589591],["B2.13-09",94.7,85.89,3,3,7,51871085],["B2.13-10",80.47,72.09,3,2,5,63131809],["B2.13-15",77.83,70.39,3,2,0,55713160],["B2.14-02",74.86,68.1,3,2,4,61944743],["B2.14-03",74.86,68.1,3,2,2,60815083],["B2.14-05",55.17,50.11,2,2,2,59494754],["B2.14-06",77.83,70.36,3,2,7,62334281],["B2.14-09",94.7,85.89,3,3,7,52778299],["B2.14-10",80.47,72.09,3,2,5,64050298],["B2.14-15",77.83,70.39,3,2,0,56622424],["B2.15-02",74.86,68.1,3,2,4,63490200],["B2.15-03",74.86,68.1,3,2,2,62332378],["B2.15-05",55.17,50.11,2,2,2,59551134],["B2.15-06",77.83,70.36,3,2,7,63889087],["B2.15-08",55.17,50.11,2,2,2,59551134],["B2.15-10",80.47,72.09,3,2,5,64107704],["B2.15-15",77.83,70.39,3,2,0,58040145],["B2.16-02",74.86,68.1,3,2,4,63244570],["B2.16-03",74.86,68.1,3,2,2,62115935],["B2.16-10",80.47,72.09,3,2,5,65369602],["B2.16-15",77.83,70.39,3,2,0,57930451],["B2.17-02",74.86,68.1,3,2,4,62058529],["B2.17-03",74.86,68.1,3,2,2,60927844],["B2.17-05",55.17,50.11,2,2,2,59608540],["B2.17-06",77.83,70.36,3,2,7,62448067],["B2.17-10",80.47,72.09,3,2,5,64165109],["B2.17-13",65.54,59.45,2,2,4,57419951],["B2.17-15",77.83,70.39,3,2,0,56736210],["B2.18-02",74.86,68.1,3,2,4,63301975],["B2.18-03",74.86,68.1,3,2,2,62171290],["B2.18-06",77.83,70.36,3,2,7,63699714],["B2.18-10",80.47,72.09,3,2,5,65428033],["B2.18-13",65.54,59.45,2,2,4,58667498],["B2.18-14",65.69,59.49,2,2,4,58761807],["B2.18-15",77.83,70.39,3,2,0,57987857],["B2.19-01",55.05,49.84,2,2,4,60197972],["B2.19-02",74.86,68.1,3,2,4,64149733],["B2.19-03",74.86,68.1,3,2,2,63020073],["B2.19-04",54.76,49.73,2,2,2,61712045],["B2.19-05",55.17,50.11,2,2,2,61701794],["B2.19-06",77.83,70.36,3,2,7,64552597],["B2.19-07",55.13,50.02,2,2,2,60067785],["B2.19-08",55.17,50.11,2,2,2,61701794],["B2.19-09",94.7,85.89,3,3,7,54988414],["B2.19-10",80.47,72.09,3,2,5,66288092],["B2.19-12",47.25,42.28,2,1,4,65216862],["B2.19-13",65.54,59.45,2,2,4,59517306],["B2.19-14",65.69,59.49,2,2,4,59613665],["B2.19-15",77.83,70.39,3,2,0,58840740],["B2.20-01",55.05,49.84,2,2,4,58664423],["B2.20-02",74.86,68.1,3,2,4,62623359],["B2.20-03",74.86,68.1,3,2,2,61492674],["B2.20-06",77.83,70.36,3,2,7,63016997],["B2.20-07",55.13,50.02,2,2,2,58538336],["B2.20-08",55.17,50.11,2,2,2,60174395],["B2.20-09",94.7,85.89,3,3,7,53458965],["B2.20-10",80.47,72.09,3,2,5,64739165],["B2.20-13",65.54,59.45,2,2,4,57986832],["B2.20-14",65.69,59.49,2,2,4,58080116],["B2.20-15",77.83,70.39,3,2,0,57305140],["B2.21-01",55.05,49.84,2,2,4,58040137],["B2.21-02",74.86,68.1,3,2,4,63490200],["B2.21-03",74.86,68.1,3,2,2,62332378],["B2.21-04",54.76,49.73,2,2,2,59560360],["B2.21-06",77.83,70.36,3,2,7,63889087],["B2.21-07",55.13,50.02,2,2,2,57916100],["B2.21-08",55.17,50.11,2,2,2,59551134],["B2.21-09",94.7,85.89,3,3,7,52834679],["B2.21-10",80.47,72.09,3,2,5,64107704],["B2.21-11",47.37,42.18,2,1,4,63342979],["B2.21-12",47.25,42.28,2,1,4,63033399],["B2.22-02",74.86,68.1,3,2,4,61944743],["B2.22-03",74.86,68.1,3,2,2,60815083],["B2.22-05",55.17,50.11,2,2,2,59494754],["B2.22-06",77.83,70.36,3,2,7,62334281],["B2.22-09",94.7,85.89,3,3,7,52778299],["B2.22-10",80.47,72.09,3,2,5,64050298],["B2.22-13",65.54,59.45,2,2,4,57306165],["B2.22-15",77.83,70.39,3,2,0,56622424],["B2.23-02",74.86,68.1,3,2,4,61889387],["B2.23-03",74.86,68.1,3,2,2,60758702],["B2.23-04",54.76,49.73,2,2,2,59447599],["B2.23-05",55.17,50.11,2,2,2,59438373],["B2.23-06",77.83,70.36,3,2,7,62277900],["B2.23-09",94.7,85.89,3,3,7,52721918],["B2.23-10",80.47,72.09,3,2,5,63992893],["B2.23-14",65.69,59.49,2,2,4,57342044],["B2.23-15",77.83,70.39,3,2,0,56566043],["B2.24-02",74.86,68.1,3,2,4,60758702],["B2.24-03",74.86,68.1,3,2,2,59628017],["B2.24-04",54.76,49.73,2,2,2,58314864],["B2.24-05",55.17,50.11,2,2,2,58306663],["B2.24-06",77.83,70.36,3,2,7,61140039],["B2.24-10",80.47,72.09,3,2,5,62844781],["B2.24-12",47.25,42.28,2,1,4,61768426],["B2.24-15",77.83,70.39,3,2,0,55429207],["B2.25-02",74.86,68.1,3,2,4,61889387],["B2.25-03",74.86,68.1,3,2,2,60758702],["B2.25-04",54.76,49.73,2,2,2,59447599],["B2.25-05",55.17,50.11,2,2,2,59438373],["B2.25-06",77.83,70.36,3,2,7,62277900],["B2.25-07",55.13,50.02,2,2,2,57802314],["B2.25-08",55.17,50.11,2,2,2,59438373],["B2.25-09",94.7,85.89,3,3,7,52721918],["B2.25-10",80.47,72.09,3,2,5,63992893],["B2.25-11",47.37,42.18,2,1,4,63228168],["B2.25-12",47.25,42.28,2,1,4,62918588],["B2.25-13",65.54,59.45,2,2,4,57249785],["B2.25-15",77.83,70.39,3,2,0,56566043],["B2.26-01",55.05,49.84,2,2,4,57926351],["B2.26-02",74.86,68.1,3,2,4,61889387],["B2.26-03",74.86,68.1,3,2,2,60758702],["B2.26-04",54.76,49.73,2,2,2,59447599],["B2.26-06",77.83,70.36,3,2,7,62277900],["B2.26-07",55.13,50.02,2,2,2,57802314],["B2.26-08",55.17,50.11,2,2,2,59438373],["B2.26-09",94.7,85.89,3,3,7,52721918],["B2.26-10",80.47,72.09,3,2,5,63992893],["B2.26-13",65.54,59.45,2,2,4,57249785],["B2.26-14",65.69,59.49,2,2,4,57342044],["B2.26-15",77.83,70.39,3,2,0,56566043],["B2.27-01",55.05,49.84,2,2,4,57358445],["B2.27-02",74.86,68.1,3,2,4,62795297],["B2.27-03",74.86,68.1,3,2,2,61637475],["B2.27-04",54.76,49.73,2,2,2,58881744],["B2.27-05",55.17,50.11,2,2,2,58872518],["B2.27-06",77.83,70.36,3,2,7,63189985],["B2.27-07",55.13,50.02,2,2,2,57235433],["B2.27-08",55.17,50.11,2,2,2,58872518],["B2.27-09",94.7,85.89,3,3,7,52155038],["B2.27-10",80.47,72.09,3,2,5,63418837],["B2.27-11",47.37,42.18,2,1,4,62650012],["B2.27-12",47.25,42.28,2,1,4,62343507],["B2.27-15",77.83,70.39,3,2,0,57341043],["B2.28-02",74.86,68.1,3,2,4,60758702],["B2.28-03",74.86,68.1,3,2,2,59628017],["B2.28-04",54.76,49.73,2,2,2,58314864],["B2.28-05",55.17,50.11,2,2,2,58306663],["B2.28-06",77.83,70.36,3,2,7,61140039],["B2.28-08",55.17,50.11,2,2,2,58306663],["B2.28-09",94.7,85.89,3,3,7,51588158],["B2.28-10",80.47,72.09,3,2,5,62844781],["B2.28-15",77.83,70.39,3,2,0,55429207],["B2.29-01",55.05,49.84,2,2,4,55086824],["B2.29-02",74.86,68.1,3,2,4,60480703],["B2.29-03",74.86,68.1,3,2,2,59322882],["B2.29-04",54.76,49.73,2,2,2,56616273],["B2.29-05",55.17,50.11,2,2,2,56608072],["B2.29-06",77.83,70.36,3,2,7,60860696],["B2.29-07",55.13,50.02,2,2,2,54967912],["B2.29-08",55.17,50.11,2,2,2,56608072],["B2.29-09",94.7,85.89,3,3,7,49886492],["B2.29-10",80.47,72.09,3,2,5,61122613],["B2.29-15",77.83,70.39,3,2,0,55013853]];

/* Dữ liệu đối thủ ban đầu (tin rao & báo chí 11/2026 – chỉ để tham khảo) */
const RIVAL_SEED = [
{
"ten": "A&T Sky Garden",
"alias": "AT Sky Garden, A&T, A T, Sky Garden",
"cdt": "CTCP Đầu tư Phát triển Đô thị A&T Bình Dương",
"vitri": "QL13 giao Ngô Quyền, P. Lái Thiêu (gần Nguyễn Kim, nhà thờ Phú Long)",
"quymo": "Cao đến 40 tầng, 2 hầm; Sky Bridge tầng 21",
"socan": "",
"tinhtrang": "Đã bàn giao từ 7/2026 – có nhà ở ngay",
"giatu": 35,
"giaden": 38,
"loaigia": "Tin rao bán lại 2PN 63–74 m² ~2,26–2,69 tỷ; chưa rõ diện tích tim tường hay thông thủy",
"thanhtoan": "Hàng bán lại: trả phần lớn khi công chứng, vay NH tối đa 70–80% (tin rao)",
"tienich": "Hồ bơi vô cực, hồ trẻ em, nhà trẻ, thư viện, phòng golf 3D, Sky Bridge, công viên chủ đề",
"hoanthien": "Theo tin rao: thiết bị TOTO, Kohler, Panasonic…",
"phaply": "GPXD toàn phần (theo tin rao)",
"manh": "Có nhà ở ngay, giá bán lại thấp, nhiều căn view sông",
"khac": "Hàng mới từ CĐT, ~10% đến ký HĐMB, giãn tiền đến 2028, CĐT hỗ trợ lãi (PTTT 10), mặt tiền QL13",
"cautraloi": "Nếu anh/chị cần vào ở ngay và có sẵn gần đủ tiền thì căn bán lại là lựa chọn hợp lý. Nếu muốn vốn ban đầu nhẹ, trả dần và có cam kết thuê sau nhận nhà thì NewSky phù hợp hơn.",
"nguon": "batdongsan.com.vn T8/2026; CBRE Residential; muaban.net (cho thuê 2PN ~5,5 tr/tháng)",
"capnhat": "21/11/2026",
"canmau": "2PN|63|2.26|Bán lại (tin rao), chưa rõ tim tường/thông thủy\n2PN|74|2.69|Bán lại (tin rao)\n1PN+|46.9|1.75|Bán lại (tin rao)\n1PN+|47|2.0|Bán lại, bao thuế phí (tin rao)\n2PN|73.5|2.8|Bán lại 2PN 2WC (tin rao)\n3PN|91|3.45|Bán lại 3PN 2WC (tin rao)\n3PN|95|3.36|Bán lại, full VAT (tin rao)\n3PN|95|3.75|Bán lại, bao phí (tin rao)",
"pttt": "Mua lại căn đã bàn giao|Trả phần lớn khi công chứng|Vay NH 70–80%; có nhà ở ngay (tin rao)"
},
{
"ten": "Happy One Mori",
"alias": "Mori, Happy One, Van Xuan",
"cdt": "Vạn Xuân Group",
"vitri": "Đường Lái Thiêu 14, P. Lái Thiêu (trong khu, không mặt tiền QL13)",
"quymo": "Đất 10.802 m², mật độ 34,6%",
"socan": "~1.400 căn (studio, 1PN, 2PN, shophouse)",
"tinhtrang": "Đang xây (đã xong cọc đại trà)",
"giatu": 38,
"giaden": 39,
"loaigia": "Tin rao: 2PN 66–67 m² ~2,55–2,6 tỷ; 3PN 77 m² ~3,7 tỷ",
"thanhtoan": "Quảng cáo: CK đến 4%, gói đầu tư 150–350 tr, thanh toán vượt CK đến 15,5%, HTLS 0% 18–24 tháng",
"tienich": "TTTM, công viên, quảng trường, đường chạy bộ, hồ bơi tràn bờ, gym, yoga, BBQ",
"hoanthien": "Quảng cáo: bàn giao cao cấp, smart home",
"phaply": "",
"manh": "Giá mềm, nhiều chiết khấu; CĐT đã bàn giao Happy One Central",
"khac": "NewSky thẳng mặt tiền QL13; nhiều căn 2PN 2WC và 3PN hơn; 79 tiện ích trên 4 tầng",
"cautraloi": "Anh/chị so giúp em cùng loại căn 2PN 2WC và cùng cách thanh toán, em làm bảng hai bên cạnh nhau cho rõ.",
"nguon": "Cafeland; Tuổi Trẻ, Báo Đầu tư (bài PR 2026); batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|66|2.55|Tin rao\n3PN|77|3.7|Tin rao\n1PN|44|1.7|Tin rao: giá F0 38,6 tr/m², CK đến 15,5%, bàn giao Q2/2028\n2PN|84|4.2|2PN 2WC – giá tham khảo 8/2025\n3PN|108|5.1|Giá tham khảo 8/2025",
"pttt": "Thanh toán chuẩn|—|CK đến 4% (quảng cáo)\nThanh toán vượt tiến độ|—|CK đến 15,5% (quảng cáo)\nVay ngân hàng|—|HTLS 0% 18–24 tháng (quảng cáo)\nGói đầu tư|150–350 tr|Vốn đầu nhỏ (quảng cáo)"
},
{
"ten": "The Emerald 68",
"alias": "Emerald 68, Emerald, Le Phong",
"cdt": "Lê Phong Group (Coteccons xây dựng)",
"vitri": "68 Vĩnh Phú 16, liền QL13 (cửa ngõ, gần BV Hạnh Phúc)",
"quymo": "Đất >7.100 m², 2 tháp 39 tầng",
"socan": "770 căn",
"tinhtrang": "Cất nóc 03/01/2026, đã bàn giao cư dân đầu tiên",
"giatu": 52,
"giaden": 57,
"loaigia": "Tin rao: 1PN+ 48,4 m² ~2,78 tỷ; 2PN 56 m² ~2,89 tỷ",
"thanhtoan": "",
"tienich": "",
"hoanthien": "",
"phaply": "",
"manh": "Đã cất nóc, nhận nhà sớm, gần BV Hạnh Phúc",
"khac": "NewSky đất rộng gần gấp 3 (19.779,5 m²), 79 tiện ích, 29 tầng thay vì 39, thanh toán giãn đến 2028",
"cautraloi": "Bên kia hợp nếu anh/chị muốn nhận nhà sớm; bên em rộng đất, nhiều cây xanh và tiền trả trước nhẹ hơn. Anh/chị ưu tiên điều nào hơn ạ?",
"nguon": "VnBusiness; Diễn đàn Doanh nghiệp 03/01/2026; muaban.net T10/2026",
"capnhat": "21/11/2026",
"canmau": "1PN+|48.4|2.78|Tin rao\n2PN|56|2.89|Tin rao\n2PN|66.2|3.54|Tin rao, đã VAT\n3PN|87|4.7|Hàng CĐT căn góc, CK 6% (tin rao)\n3PN|87.5|4.85|Chuyển nhượng (tin rao)",
"pttt": "Cọc trần|—|CK đến 17%, miễn lãi đến nhận nhà + 24 tháng (tin rao)\nKý HĐMB|10%|Trả góp 10 tr/tháng (tin rao)"
},
{
"ten": "SkySOLIS",
"alias": "Sky Solis, Saigon Thuan An Central, Sai Gon Thuan An, SkyWorld",
"cdt": "SkyWorld Development Berhad (Malaysia)",
"vitri": "88/10 ĐL Bình Dương (QL13), P. Lái Thiêu, cạnh Lotte Mart, BV Becamex",
"quymo": "~1 ha, 2 tháp 40 tầng, 3 hầm; hệ số sử dụng đất 12,98",
"socan": "Dân số dự kiến 2.743 người",
"tinhtrang": "Khởi công 7/2026",
"giatu": 55,
"giaden": 55,
"loaigia": "Tin rao ~55 tr/m² (chưa rõ VAT, diện tích)",
"thanhtoan": "Booking 50 tr (tin rao)",
"tienich": "",
"hoanthien": "",
"phaply": "Điều chỉnh QH 1/500 (02/2026)",
"manh": "CĐT nước ngoài, sát Lotte Mart, 40 tầng",
"khac": "NewSky có GPXD từ 10/2024, bàn giao dự kiến Q2/2028; mật độ thấp hơn (hệ số 9,09 so với 12,98)",
"cautraloi": "Hai bên cùng Lái Thiêu, cùng QL13. Khác nhau lớn nhất là tiến độ và mật độ – em gửi anh/chị ảnh công trường bên em để mình xem.",
"nguon": "Cafeland; EdgeProp (Malaysia); batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "",
"pttt": "Booking|50 tr|Giữ chỗ (tin rao)"
},
{
"ten": "La Pura",
"alias": "Lusso, Lusso Saigon, Astral City, Phat Dat, PDR",
"cdt": "CTCP Phát triển BĐS Phát Đạt (PDR)",
"vitri": "QL13 / 999 Nguyễn Thị Minh Khai, P. Bình Hòa – Thuận Giao (gần VSIP)",
"quymo": "8 tháp, 4 cụm; riêng Lusso 2 tháp 1.136 căn",
"socan": "",
"tinhtrang": "Cất nóc tháp Zenia 07/05/2026; tin rao: nhận nhà cuối 2026",
"giatu": 44,
"giaden": 61,
"loaigia": "batdongsan.com.vn T11/2026: 44–60,8 tr/m²",
"thanhtoan": "Quảng cáo: thanh toán 10% đến khi nhận nhà; HTLS 24 tháng (tin rao)",
"tienich": "Quảng cáo 100+ tiện ích, concept dưỡng lành",
"hoanthien": "Bàn giao nội thất (quảng cáo)",
"phaply": "",
"manh": "Quy mô lớn, thanh toán nhẹ, bàn giao nội thất",
"khac": "NewSky gần trung tâm Lái Thiêu hơn (Lotte Mart, chợ Lái Thiêu); 1 công trình 2 tháp, không phải đại đô thị nhiều giai đoạn",
"cautraloi": "Anh/chị hỏi giúp em giá bên kia đã gồm nội thất và VAT chưa, tính trên diện tích nào, để em so cùng một đơn vị.",
"nguon": "Thị trường Tài chính Tiền tệ 18/05/2026; VCCI; VnEconomy; batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "1PN|45|2.3|Tin rao, TT 11% đến nhận nhà\n1PN+|56.15|2.54|Tin rao (Lusso), 11% ký HĐMB\n2PN|54|2.32|Tin rao: 43 tr/m² chưa VAT\n2PN|62|2.6|Tin rao (Lusso), 11% đến nhận nhà\n2PN|66|3.19|Tin rao, 15% đến nhận nhà\n3PN|76.31|4.6|Tin rao (Lusso Saigon)\n3PN|85|4.9|Tin rao (Lusso), 11% đến nhận nhà",
"pttt": "Giãn thanh toán|10% đến nhận nhà|HTLS 24 tháng (tin rao)\nLusso Saigon|11% ký HĐMB|Thanh toán 11% đến nhận nhà, ân hạn nợ gốc đến 5 năm (tin rao)\nThanh toán sớm|—|Giá ~37,8 tr/m² chưa VAT (tin rao)\nVay|—|43 tr/m² chưa VAT, miễn lãi 24 tháng (tin rao)"
},
{
"ten": "Symlife Thuận An",
"alias": "Symlife",
"cdt": "",
"vitri": "Mặt tiền QL13, P. Vĩnh Phú",
"quymo": "",
"socan": "659 căn",
"tinhtrang": "",
"giatu": 38,
"giaden": 50,
"loaigia": "batdongsan.com.vn: 38,25–50,08 tr/m²",
"thanhtoan": "Tin rao: thanh toán 21% tới khi nhận nhà",
"tienich": "",
"hoanthien": "",
"phaply": "",
"manh": "",
"khac": "",
"cautraloi": "",
"nguon": "batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|70|2.55|Tin rao, DT tim tường (thông thủy ~65,4)\n2PN|70.6|2.79|Tin rao, DT tim tường\n2PN|80.8|3.4|Tin rao, DT tim tường\n3PN|92|3.61|Tin rao, CK 130 tr, DT tim tường\n3PN|92.1|3.8|Tin rao, ~250 tr chờ nhận nhà, DT tim tường",
"pttt": "Giãn thanh toán|21% tới nhận nhà|(tin rao)"
},
{
"ten": "Opal Skyline",
"alias": "Opal",
"cdt": "",
"vitri": "P. Lái Thiêu",
"quymo": "",
"socan": "",
"tinhtrang": "Đã có sổ – hàng bán lại",
"giatu": 31,
"giaden": 36,
"loaigia": "Tin rao: studio ~1,4 tỷ, 2PN 65 m² ~2,05–2,3 tỷ",
"thanhtoan": "Bán lại, vay NH 70% (tin rao)",
"tienich": "",
"hoanthien": "",
"phaply": "Sổ hồng (tin rao)",
"manh": "Rẻ, có sổ, ở ngay",
"khac": "Nhà mới, 79 tiện ích, vốn ban đầu thấp, CĐT hỗ trợ lãi",
"cautraloi": "Khách cần nhà ngay và đủ tiền thì nói thật; ghi CRM, đừng ép.",
"nguon": "batdongsan.com.vn T8/2026",
"capnhat": "21/11/2026",
"canmau": "2PN|65|2.05|Bán lại có sổ (tin rao)\n2PN|65|2.3|Bán lại có sổ (tin rao)",
"pttt": "Mua lại có sổ|Trả gần hết khi công chứng|Vay NH 70% (tin rao)"
},
{
"ten": "EcoXuân / Setia Edenia",
"alias": "Eco Xuan, Ecoxuan, EcoXuân, Setia Edenia, Setia, Edenia",
"cdt": "",
"vitri": "P. Lái Thiêu, gần Lotte Mart",
"quymo": "",
"socan": "",
"tinhtrang": "EcoXuân đã có sổ (bán lại); Setia Edenia đang bán từ CĐT",
"giatu": 34,
"giaden": 48,
"loaigia": "EcoXuân bán lại 2PN 67 m² ~2,27–2,5 tỷ; Setia Edenia ~48 tr/m², booking 50 tr (tin rao)",
"thanhtoan": "",
"tienich": "",
"hoanthien": "",
"phaply": "",
"manh": "",
"khac": "",
"cautraloi": "",
"nguon": "batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|67|2.27|EcoXuân bán lại có sổ (tin rao)\n2PN|67|2.5|EcoXuân bán lại có sổ (tin rao)",
"pttt": "Setia Edenia – mua từ CĐT|Booking 50 tr|Đang bán từ CĐT (tin rao)\nEcoXuân – mua lại|Trả gần hết khi công chứng|Có sổ"
},
{
"ten": "Monrei Saigon",
"alias": "Monrei",
"cdt": "Theo tin rao: Mitsubishi",
"vitri": "P. Thuận Giao",
"quymo": "",
"socan": "",
"tinhtrang": "",
"giatu": 38,
"giaden": 42,
"loaigia": "Quảng cáo ~38 tr/m²; tin rao 2PN 52 m² ~2,2 tỷ",
"thanhtoan": "Quảng cáo: thanh toán 15% đến khi nhận nhà",
"tienich": "",
"hoanthien": "",
"phaply": "",
"manh": "Chuẩn Nhật (quảng cáo), thanh toán nhẹ",
"khac": "NewSky mặt tiền QL13 tại Lái Thiêu",
"cautraloi": "",
"nguon": "batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|52|2.2|Tin rao",
"pttt": "Giãn thanh toán|15% đến nhận nhà|(quảng cáo)"
},
{
"ten": "Stown Gateway",
"alias": "Stown, SGW, STC",
"cdt": "STC Group",
"vitri": "Mặt tiền QL13, P. Vĩnh Phú",
"quymo": "Đất 8.552,2 m²",
"socan": "",
"tinhtrang": "",
"giatu": "",
"giaden": "",
"loaigia": "",
"thanhtoan": "",
"tienich": "",
"hoanthien": "",
"phaply": "",
"manh": "",
"khac": "",
"cautraloi": "",
"nguon": "Thư viện Pháp luật",
"capnhat": "21/11/2026",
"canmau": "",
"pttt": ""
},
{
"ten": "The Emerald Boulevard",
"alias": "Emerald Boulevard, Emerald Bou, Đại lộ Ngọc Lục Bảo, Ngoc Luc Bao, Le Phong QL13",
"cdt": "Cty TNHH BĐS Hiền Phúc (Tập đoàn Lê Phong)",
"vitri": "Mặt tiền QL13 giao Vĩnh Phú 10, P. Bình Hòa (Vĩnh Phú, Thuận An cũ) – gần cổng chào, KĐT Vạn Phúc",
"quymo": "Đất >10.000 m²; 3 tháp 40 tầng, 3 hầm; TTTM ~4.000 m², trường mầm non",
"socan": "",
"tinhtrang": "Khởi công 23/01/2026 – đang xây, chưa có ngày bàn giao chính thức",
"giatu": 59,
"giaden": 65,
"loaigia": "Tin rao 2PN 59–65 tr/m² (vd 3,5 tỷ/59 m²; 4,01 tỷ/64 m²), chưa rõ VAT/diện tích",
"thanhtoan": "Tin rao: ưu đãi đến 13%, thanh toán linh hoạt, booking giá gốc đợt 1",
"tienich": "TTTM nội khu, mầm non, khu vui chơi, nhiều tầng tiện ích; quảng cáo 'tứ diện view sông'",
"hoanthien": "Bàn giao hoàn thiện, tích hợp Samsung SmartThings (theo báo/tin rao)",
"phaply": "Đã khởi công; cần hỏi GPXD & đủ điều kiện bán HTTTL",
"manh": "Cùng trục QL13, gần TP.HCM hơn; thương hiệu Lê Phong (Emerald); bàn giao có nội thất + smarthome",
"khac": "NewSky giá/m² thấp hơn rõ; có GPXD từ 10/2024, đi trước về tiến độ; đất 19.779,5 m² với 2 tháp 29 tầng (thưa hơn 3 tháp 40 tầng trên ~1 ha)",
"cautraloi": "Emerald Boulevard đẹp nhưng giá đang khoảng 60 triệu/m², mới khởi công đầu 2026. NewSky cùng trục QL13, giá mềm hơn nhiều, đã có GPXD từ 2024. Mình so cùng 1 căn 2PN tổng tiền phải trả nhé.",
"nguon": "thitruongtaichinhtiente.vn 05/02/2026; diendandoanhnghiep.vn 23/01/2026; batdongsan.com.vn; baovanhoa.vn",
"capnhat": "21/11/2026",
"canmau": "1PN|29.3|1.85|Tin rao\n1PN+|48.4|3.14|Tin rao, bàn giao Samsung SmartThings\n2PN|59|3.5|Tin rao, đã trừ ưu đãi đến 13%\n2PN|60|3.6|Tin rao, bàn giao full nội thất\n2PN|64|4.01|Tin rao, giá gốc đợt 1\n3PN|87.18|5.1|Tin rao, đã trừ ưu đãi 13%, full nội thất\n3PN|87|5.45|Tin rao, full nội thất Samsung\n3PN|87.26|5.97|Tin rao",
"pttt": "Ưu đãi mua sớm|—|Ưu đãi đến 13% cho 2PN view sông (tin rao)\nBooking đợt 1|—|Giá gốc đợt 1, đàm phán thanh toán linh hoạt (tin rao)\nThanh toán đầu|10%|3PN khoảng 544–550 tr (tin rao)"
},
{
"ten": "The Emerald River Park",
"alias": "Emerald River Park, River Park, Emerald Marina, ben du thuyen, Le Phong song Sai Gon",
"cdt": "Tập đoàn Lê Phong",
"vitri": "Đường Bờ Bao sông Sài Gòn, P. Lái Thiêu (Bình Nhâm, Thuận An cũ) – cạnh bến du thuyền",
"quymo": "18.456 m²; 2 khối 40 tầng, 2 hầm",
"socan": "2.460 SP: 1.790 căn hộ, 650 condotel, 20 shophouse",
"tinhtrang": "Đã khởi công; nhận booking giai đoạn 1 (chưa có ngày bàn giao chính thức)",
"giatu": 47,
"giaden": 52,
"loaigia": "Tin rao 47,5–52 tr/m² (vd 1,9 tỷ/40 m²; 3,36 tỷ/70 m²); Cafeland tham khảo 42–45",
"thanhtoan": "Tin rao: booking 30 tr/suất (hoàn nếu không mua), CK 5% cho 300 KH đầu, HTLS 0%/24 tháng",
"tienich": "Bến du thuyền, công viên ven sông ~10.000 m², hồ bơi vô cực, pickleball, sauna, thư viện trên cao",
"hoanthien": "Dự kiến bàn giao kèm thiết bị Hafele, Grohe, Samsung; có tủ lạnh, máy giặt, tivi",
"phaply": "Đã khởi công; hỏi GPXD, xác nhận đủ điều kiện bán; lưu ý có condotel (không phải căn hộ ở)",
"manh": "View sông Sài Gòn + bến du thuyền; full nội thất; cùng phường Lái Thiêu",
"khac": "NewSky mặt tiền QL13 (đi lại, cho thuê dễ), 100% căn hộ ở (không lẫn condotel), giá/m² thấp hơn, có GPXD từ 10/2024",
"cautraloi": "Bên đó mạnh view sông và full nội thất, giá khoảng 48–52 triệu/m², còn là dự án mới khởi công. Nếu anh/chị ở thật, cần đi làm, cho thuê kỹ sư thì mặt tiền QL13 của NewSky thuận hơn đường Bờ Bao. Mình cộng thử tiền nội thất vào NewSky để so cho công bằng nhé.",
"nguon": "cafeland.vn (cập nhật 2/2026); batdongsan.com.vn; tienphong.vn; vnbusiness.vn",
"capnhat": "21/11/2026",
"canmau": "1PN|40|1.92|Tin rao, mở bán đợt đầu\n1PN|61|3.0|Tin rao, full nội thất Samsung\n2PN|57|2.79|Tin rao\n2PN|70|3.36|Tin rao\n2PN|74|3.55|Tin rao",
"pttt": "Booking|30 tr|Hoàn 100% nếu không mua (tin rao)\nKhách sớm|—|CK 5% cho 300 khách đầu (tin rao)\nVay ngân hàng|—|HTLS 0%/24 tháng (tin rao)"
},
{
"ten": "Green Skyline (Skyline Central)",
"alias": "Green Skyline, Skyline Central, TBS Land, TBS Green Skyline, Green Square, Green Tower Di An",
"cdt": "TBS Land (TBS Group)",
"vitri": "QL1K giao GS1, P. Đông Hòa (Dĩ An cũ) – đối diện GO! Dĩ An, cạnh BV Hoàn Mỹ Thủ Đức, trong KĐT Green Square 39 ha",
"quymo": "1,32 ha; 4 tháp 28–40 tầng",
"socan": "1.296 căn",
"tinhtrang": "Đã cất nóc, hoàn thành ~90%; bàn giao dự kiến cuối 2026",
"giatu": 53,
"giaden": 64,
"loaigia": "Tin rao 53,7–64,6 tr/m² (2PN 68 m² 3,66 tỷ có VAT; 65 m² 4,03–4,2 tỷ)",
"thanhtoan": "Tin rao: CK đến 10–18,5%, hỗ trợ lãi đến 36 tháng, giãn thanh toán đến nhận nhà",
"tienich": "Tiện ích City Resort, công viên nội khu, Savills vận hành; 3 mặt tiền thương mại",
"hoanthien": "Häfele, Kohler, Panasonic; tháp T1 và Skyline Central bàn giao full nội thất",
"phaply": "Đã có giấy phép mở bán (theo tin rao)",
"manh": "Nhà sắp nhận cuối 2026, xem được thực tế; sát Thủ Đức – Làng Đại học",
"khac": "NewSky giá/m² thấp hơn khá nhiều, vốn ban đầu 10–15% và giãn đến 2028; nằm QL13 Lái Thiêu cho khách làm ở Thuận An, VSIP",
"cautraloi": "Green Skyline có lợi thế sắp nhận nhà, nhưng giá đang 54–64 triệu/m². Nếu anh/chị chưa cần ở ngay trong 2026, NewSky cho vốn đầu nhẹ, trả giãn đến 2028 và tổng tiền thấp hơn đáng kể cho cùng diện tích.",
"nguon": "znews.vn; vneconomy.vn; batdongsan.com.vn T8/2026; guland.vn",
"capnhat": "21/11/2026",
"canmau": "Studio|44|2.2|Tin rao: gốc 2,6 tỷ, đã trừ ưu đãi\n1PN+|55|2.7|Tin rao: gốc 3,3 tỷ, đã trừ ưu đãi\n2PN|68|3.656|Tin rao, đã VAT\n2PN|65|4.03|Tin rao\n3PN|90|4.3|Tin rao: gốc 5,1 tỷ, đã trừ ưu đãi",
"pttt": "Chiết khấu|—|CK 10–18,5% (tin rao)\nVay ngân hàng|—|Hỗ trợ lãi đến 36 tháng, voucher 100 tr (tin rao)\nGiãn đến nhận nhà|—|Giãn tiến độ thanh toán đến nhận nhà cuối 2026 (báo)"
},
{
"ten": "Diamond Boulevard",
"alias": "Diamond, Diamond Bou, chung cu Tan An, Tecco QL13, Tecco Thuan Giao",
"cdt": "CTCP Tổng công ty Tecco Miền Nam",
"vitri": "Mặt tiền QL13, P. Thuận Giao – sát AEON Bình Dương, cách VSIP 1 ~500 m",
"quymo": "6.690 m²; 30 tầng",
"socan": "683 căn",
"tinhtrang": "Đã xây xong; bàn giao dự kiến Q3/2026",
"giatu": 36,
"giaden": 43,
"loaigia": "Báo nêu ~36 tr/m²; tin rao 2PN 53 m² 1,9–2,3 tỷ (35,9–43,4 tr/m²)",
"thanhtoan": "Tin rao: 10% ký HĐMB, 50% nhận nhà, vay đến 70%; CK 2%, tặng 1 năm tiền thuê + 2 năm phí QL",
"tienich": "Tiện ích nội khu cơ bản; ngoại khu AEON, chợ Thuận Giao",
"hoanthien": "Bàn giao full nội thất (theo tin rao)",
"phaply": "Đã có sổ đỏ/HĐMB (tin xác thực trên batdongsan)",
"manh": "Giá rẻ, nhà xong, full nội thất, gần AEON/VSIP",
"khac": "NewSky đất gần 3 lần (19.779,5 m²), 79 tiện ích trên 4 tầng; gần TP.HCM hơn (Lái Thiêu); căn rộng hơn – nhiều 2PN 2WC, 3PN",
"cautraloi": "Diamond rẻ và có nhà, hợp khách cần ở ngay ngân sách 2 tỷ. Nhưng đất chỉ ~6.700 m², tiện ích ít, căn nhỏ. Nếu anh/chị muốn sống lâu dài, nhiều tiện ích và gần TP.HCM hơn, NewSky đáng để so thêm.",
"nguon": "cafeland.vn; plo.vn; thitruongtaichinhtiente.vn; guland.vn; batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|53|1.9|Tin rao\n2PN|53|2.3|Tin rao, full nội thất, nhận nhà Q3/2026\n2PN|59|2.1|Tin rao, full nội thất, góp 8 tr/tháng\n3PN|82|3.2|Tin rao, góp 8 tr/tháng",
"pttt": "Ký HĐMB|10%|Full nội thất (tin rao)\nNhận nhà|50%|Vay NH đến 70% (tin rao)\nƯu đãi|—|CK 2%, tặng 1 năm tiền thuê + 2 năm phí quản lý (tin rao)"
},
{
"ten": "The Rivana",
"alias": "Rivana, Rivana Thuan An, Dat Phuoc",
"cdt": "CTCP Đầu tư Đạt Phước",
"vitri": "Mặt tiền QL13, P. Vĩnh Phú (nay P. Lái Thiêu/Bình Hòa) – gần cổng chào Bình Dương",
"quymo": "11.882 m²; mật độ XD 38%",
"socan": "1.023 căn",
"tinhtrang": "Đã bàn giao 2023; sổ hồng từ 10/2024",
"giatu": 40,
"giaden": 46,
"loaigia": "Tin rao bán lại 1PN 51–52 m² 2,3–2,45 tỷ (44–46 tr/m²); Cafeland 35–41,9",
"thanhtoan": "Hàng bán lại có sổ, vay NH đến 80% (tin rao)",
"tienich": "Tiện ích nội khu cơ bản; gần BV Hạnh Phúc (2 km)",
"hoanthien": "Đã ở; tùy căn bán lại",
"phaply": "Sổ hồng đầy đủ",
"manh": "Có sổ, ở ngay, cùng trục QL13; giá thuê 2PN ~6,5–9 tr/tháng (tin rao)",
"khac": "NewSky là nhà mới, đất ~19.780 m² (gấp 1,7 lần), 79 tiện ích; vốn ban đầu nhẹ, không cần trả gần hết tiền như mua nhà có sổ",
"cautraloi": "Rivana có sổ, ở ngay – hợp nếu anh/chị đủ tiền. Nếu muốn đóng dần, căn mới, tiện ích nhiều hơn mà vẫn mặt tiền QL13 thì NewSky hợp hơn.",
"nguon": "cafeland.vn; rumavi.com; thuvienphapluat.vn 08/2025; batdongsan.com.vn; muaban.net",
"capnhat": "21/11/2026",
"canmau": "1PN|51.1|2.35|Bán lại, bao thuế phí (tin rao)\n1PN|52|2.45|Bán lại có sổ (tin rao)\n2PN|74|3.35|Bán lại bao phí, có sổ (tin rao)",
"pttt": "Mua lại có sổ|Trả gần hết khi công chứng|Vay NH đến 80% (tin rao)"
},
{
"ten": "AVA Center",
"alias": "AVA, AVA Plaza, Alva Plaza, An Phu Center, Tyson An Phu",
"cdt": "Cty TNHH Tyson An Phú (AVA Group)",
"vitri": "Mặt tiền Thủ Khoa Huân, P. Thuận An (An Phú cũ) – sát QL13",
"quymo": "7.343 m²; tháp A 40 tầng + tháp B 6 tầng TMDV, 2 hầm",
"socan": "~834–845 căn",
"tinhtrang": "Khởi công 8/2024 (Hòa Bình thi công); bàn giao dự kiến Q2/2028 (tin rao)",
"giatu": 38,
"giaden": 45,
"loaigia": "Tin rao 38–42,7 tr/m²; batdongsan ghi 35,2–44,9",
"thanhtoan": "Tin rao: 15% ký HĐMB, góp ~5 tr/tháng; VPBank bảo lãnh, vay 0% 2 năm, ân hạn gốc 3 năm; 'mua nhà 0 đồng'",
"tienich": "36+ tiện ích, phòng bác sĩ, giữ trẻ, chăm sóc thú cưng",
"hoanthien": "Bàn giao full nội thất (tin rao)",
"phaply": "Có ngân hàng bảo lãnh (tin rao); hỏi GPXD",
"manh": "Full nội thất, góp tháng nhẹ, cùng thời điểm bàn giao với NewSky",
"khac": "NewSky mặt tiền QL13 trực diện; đất gần 2,7 lần, 2 tháp 29 tầng thay vì 1 tháp 40 tầng; tiện ích 79 hạng mục trên 4 tầng",
"cautraloi": "AVA cùng thời điểm nhận nhà với NewSky và bàn giao nội thất. Khác biệt lớn là quy mô: NewSky gần 20.000 m² đất, tiện ích nhiều hơn, mặt tiền QL13. Mình so cùng 1 căn 2PN, cộng tiền nội thất để thấy chênh thật.",
"nguon": "cafeland.vn; batdongsan.com.vn T8/2026; guland.vn; muaban.net",
"capnhat": "21/11/2026",
"canmau": "1PN|45|1.86|Tin rao, full nội thất\n2PN|63|2.69|Tin rao\n2PN|67.5|2.69|Tin rao, full nội thất",
"pttt": "Ký HĐMB|15%|Sau đó góp ~5 tr/tháng (tin rao)\nVay ngân hàng|—|VPBank vay 0% 2 năm, ân hạn gốc 3 năm (tin rao)\nƯu đãi mở bán|Booking 30 tr|Tặng 2 chỉ vàng, CK 0,5% (tin rao)"
},
{
"ten": "TT AVIO",
"alias": "Avio, TT Avio, Orion, thap Orion, TT Capital, Avio Homes",
"cdt": "CTCP Avio Homes (liên doanh Nhật – TT Capital)",
"vitri": "P. Tân Đông Hiệp (nay P. Dĩ An) – gần QL1K, Mỹ Phước–Tân Vạn",
"quymo": "Nhiều tháp (Avio, Orion…); 1PN 40 m² – 3PN 81 m²",
"socan": "",
"tinhtrang": "Đã bán hết (sold out); hàng chuyển nhượng, giao nhà 2027 (tin rao)",
"giatu": 40,
"giaden": 42,
"loaigia": "Tin rao chuyển nhượng 39,9–41,5 tr/m² (1,6 tỷ/40 m²; 2,2 tỷ/53 m²)",
"thanhtoan": "Gốc: 20% trong 6 tháng, +10% ký HĐMB, góp 9 tr/tháng không vay đến nhận nhà",
"tienich": "Quảng cáo 89 tiện ích",
"hoanthien": "Bàn giao nội thất, bếp Hafele, tủ bếp An Cường",
"phaply": "Báo 2023 từng đặt câu hỏi pháp lý; hỏi kỹ trước khi so",
"manh": "Giá thấp, góp tháng cố định 9 tr",
"khac": "NewSky mặt tiền QL13 Lái Thiêu, CĐT pháp lý đầy đủ (QĐ 2074, GPXD 3288); mua trực tiếp CĐT, không qua chuyển nhượng",
"cautraloi": "TT AVIO đã hết hàng CĐT, giờ chỉ còn căn chuyển nhượng. Nếu anh/chị muốn mua thẳng CĐT, pháp lý rõ từng bước và gần TP.HCM hơn, NewSky là lựa chọn an tâm hơn.",
"nguon": "batdongsan.com.vn; baodautu.vn; thoibaotaichinhvietnam.vn",
"capnhat": "21/11/2026",
"canmau": "1PN|40.07|1.6|Chuyển nhượng, giao nhà 2027 (tin rao)\n2PN|53|2.2|Chuyển nhượng, full nội thất (tin rao)",
"pttt": "PTTT gốc của CĐT|20% trong 6 tháng + 10% ký HĐMB|Góp 9 tr/tháng không vay đến nhận nhà (báo)\nMua chuyển nhượng|Theo thỏa thuận|Hàng CĐT đã hết"
},
{
"ten": "Picity Sky Park",
"alias": "PiCity, Picity Sky Park, Sky Park, SkyZen, Pi Group",
"cdt": "Pi Group (pháp nhân: CTCP Khách sạn Đầu tư Kim Sơn)",
"vitri": "QL1A giao Phạm Văn Đồng, P. An Bình (Dĩ An cũ) – cầu vượt Linh Xuân",
"quymo": "10.611 m²; 3 block, cao 149 m",
"socan": "1.319 căn hộ + 226 officetel + 22 shophouse",
"tinhtrang": "Bàn giao dự kiến Q4/2026 – Q1/2027",
"giatu": 44,
"giaden": 48,
"loaigia": "Tin chuyển nhượng 44–47,5 tr/m² full thuế phí (2,45 tỷ/55 m²; 2,85 tỷ/60 m²)",
"thanhtoan": "Chủ yếu hàng chuyển nhượng; vay 70% (phân khu SkyZen)",
"tienich": "Tiện ích nội khu, gần BV Quốc tế Hoàn Mỹ",
"hoanthien": "Hoàn thiện cơ bản + Smart Home",
"phaply": "Báo 2023 phản ánh huy động vốn khi chưa đủ điều kiện – hỏi kỹ",
"manh": "Sát Phạm Văn Đồng, Thủ Đức; sắp nhận nhà",
"khac": "NewSky mua trực tiếp CĐT, pháp lý từng bước công khai; mật độ thấp hơn (đất 19.779,5 m² cho ~1.536 căn); có PTTT CĐT trả lãi đến bàn giao",
"cautraloi": "Picity sát Phạm Văn Đồng, sắp nhận nhà, nhưng giờ chủ yếu là hàng chuyển nhượng, mật độ khá dày. NewSky mua thẳng CĐT, đất rộng hơn, thanh toán nhẹ theo tiến độ.",
"nguon": "thuvienphapluat.vn; thuviennhadat.vn; batdongsan.com.vn; nhadautu.vn 08/2023",
"capnhat": "21/11/2026",
"canmau": "1PN+|55|2.45|Chuyển nhượng, full thuế phí (tin rao)\n2PN|60|2.6|Chuyển nhượng (tin rao)\n2PN|60|2.85|Chuyển nhượng, full thuế phí (tin rao)\n2PN|71.34|3.1|Chuyển nhượng, full thuế phí (tin rao)",
"pttt": "Mua chuyển nhượng|Theo thỏa thuận|Vay 70%, ân hạn gốc lãi 24 tháng (phân khu SkyZen)"
},
{
"ten": "Phú Đông SkyOne",
"alias": "SkyOne, Sky One, Phu Dong Sky One, Phu Dong",
"cdt": "CTCP Địa ốc Phú Đông (Phú Đông Group)",
"vitri": "ĐT743C giao Vũng Thiện, P. Dĩ An (Tân Đông Hiệp cũ)",
"quymo": "5.615 m²; 2 tháp 29 tầng",
"socan": "780 căn (42–72 m²)",
"tinhtrang": "Cất nóc 5/2026; bàn giao dự kiến Q3/2027",
"giatu": 38,
"giaden": 48,
"loaigia": "Báo: từ 38 tr/m²; tin rao 55,9 m² ~2,71 tỷ (~48 tr/m²)",
"thanhtoan": "10% (~269 tr) rồi trả góp; MB Bank bảo lãnh nghĩa vụ CĐT",
"tienich": "30+ tiện ích tầng trệt & tầng 4: hồ bơi nước ấm, mầm non, sky garden",
"hoanthien": "Bếp điện, hút mùi, tủ bếp; TOTO, Ferroli, Hafele/Kohler",
"phaply": "Sổ hồng lâu dài (CĐT công bố)",
"manh": "Giá vừa túi, CĐT đã làm nhiều dự án Dĩ An, sắp nhận nhà",
"khac": "NewSky mặt tiền QL13 (đường lớn), đất gần 3,5 lần, 79 tiện ích trên 4 tầng; phù hợp khách làm Thuận An – Lái Thiêu – TP.HCM",
"cautraloi": "SkyOne giá mềm, sắp nhận, hợp khách làm ở Dĩ An. NewSky đất rộng gấp ~3,5 lần, mặt tiền QL13, tiện ích nhiều hơn – nếu anh/chị đi về TP.HCM hoặc Thuận An thì thuận hơn.",
"nguon": "thuviennhadat.vn; sggp.org.vn; baodautu.vn; thitruongtaichinhtiente.vn; guland.vn",
"capnhat": "21/11/2026",
"canmau": "1PN+|55.9|2.71|Tin rao",
"pttt": "Thanh toán đầu|10% (~269 tr)|Trả góp phần còn lại; MB Bank bảo lãnh (tin rao, báo)"
},
{
"ten": "Orchard Heights / Orchard Collection (Sycamore)",
"alias": "Orchard Heights, Orchard Collection, Orchard Grand, Orchard Hill, Sycamore, CapitaLand, Capitaland Binh Duong",
"cdt": "CapitaLand Development (liên doanh Becamex IDC / UOA)",
"vitri": "Đại lộ Hùng Vương, P. Bình Dương (TP mới Bình Dương)",
"quymo": "Tổng dự án Sycamore 18,9 ha; Orchard Heights 6.995 m²",
"socan": "Orchard Heights 436 căn (đã đặt chỗ hết); Orchard Collection 1.025 căn",
"tinhtrang": "Heights bàn giao dự kiến Q2/2027; Collection là phân khu cuối đang bán",
"giatu": 50,
"giaden": 74,
"loaigia": "Heights từ 50 tr/m² (CBRE); Collection tin rao 58,9–74 tr/m² (2PN 101 m² 5,95 tỷ)",
"thanhtoan": "Collection: 10% ký HĐMB, ~300 tr/năm trong 2026–2027",
"tienich": "Tiện ích chuẩn resort trong đại đô thị 18,9 ha",
"hoanthien": "Chuẩn CapitaLand; có duplex, 4PN",
"phaply": "Người Việt sở hữu lâu dài; nước ngoài 50 năm",
"manh": "Thương hiệu Singapore, đại đô thị, căn lớn",
"khac": "NewSky tổng tiền thấp hơn rất nhiều (căn 2PN NewSky so với 5–6 tỷ bên đó); gần TP.HCM hơn ~20 km; hợp ngân sách 2–4 tỷ",
"cautraloi": "CapitaLand là phân khúc khác: căn 2PN khoảng 6 tỷ, ở TP mới Bình Dương. Nếu ngân sách của anh/chị 2–4 tỷ và cần gần TP.HCM, NewSky sát hơn với nhu cầu.",
"nguon": "capitaland.com 2025; residential.cbrevietnam.com; vietdaily.vn; thesaigontimes.vn 11/07/2026; batdongsan.com.vn",
"capnhat": "21/11/2026",
"canmau": "2PN|101|5.95|Orchard Collection, giá F0 (tin rao)\n3PN|136|10.07|Orchard Collection (tin rao)",
"pttt": "Ký HĐMB|10%|Sau đó ~300 tr/năm trong 2026–2027 (báo)"
},
{
"ten": "Legacy Central / Legacy Prime",
"alias": "Legacy, Legacy Central, Legacy Prime, Kim Oanh, chung cu Thuan Giao",
"cdt": "CTCP ĐT&PT Thuận Lợi (Kim Oanh Group)",
"vitri": "Đường Thuận Giao 25, P. Thuận Giao – gần VSIP 1, AEON",
"quymo": "2 block 29 tầng, 1 hầm",
"socan": "Legacy Central 1.802 căn (30–56 m²); Legacy Prime 859 căn",
"tinhtrang": "Legacy Central bàn giao 5/2024, đã có sổ",
"giatu": 29,
"giaden": 32,
"loaigia": "Tin rao bán lại 29–32 tr/m² (studio 33 m² ~1 tỷ; 42 m² 1,25–1,34 tỷ)",
"thanhtoan": "Hàng bán lại có sổ, vay NH đến 80%",
"tienich": "3 tầng tiện ích",
"hoanthien": "Đã ở; nội thất tùy căn",
"phaply": "Sổ hồng riêng",
"manh": "Rất rẻ, có sổ, cho thuê công nhân/kỹ sư VSIP (studio ~5,5 tr/tháng)",
"khac": "NewSky căn rộng hơn (2PN 2WC, 3PN), mặt tiền QL13, mật độ thấp hơn nhiều, tiện ích 79 hạng mục – phân khúc khác",
"cautraloi": "Legacy rất rẻ vì căn nhỏ 30–56 m², mật độ dày, đường nội phường. Nếu anh/chị cần căn gia đình 2–3 phòng ngủ, mặt tiền QL13, tiện ích nhiều thì NewSky là bước lên khác hẳn.",
"nguon": "nongnghiepmoitruong.vn 05/2024; theleader.vn; batdongsan.com.vn; tuoitre.vn",
"capnhat": "21/11/2026",
"canmau": "Studio|33|1.0|Bán lại có sổ (tin rao)\n1PN+|42|1.25|Bán lại có sổ (tin rao)\n2PN|60|1.8|Legacy Prime (tin rao)",
"pttt": "Mua lại có sổ|Trả gần hết khi công chứng|Vay NH đến 80% (tin rao)"
},
{
"ten": "Happy One Central",
"alias": "Happy One Central, Happy One TDM, Van Xuan, Happy One Thu Dau Mot",
"cdt": "CTCP Tập đoàn Địa ốc Vạn Xuân",
"vitri": "113 Đường 30/4, P. Phú Hòa (nay P. Phú Lợi), Thủ Dầu Một",
"quymo": "1,02 ha; 2 tòa 43 tầng",
"socan": "1.450 căn",
"tinhtrang": "Cất nóc 7/2023; hàng bán lại / giỏ hàng còn lại",
"giatu": 34,
"giaden": 43,
"loaigia": "batdongsan: 34,4–42,6 tr/m²",
"thanhtoan": "Hàng bán lại; trước đây CĐT có chương trình cam kết lợi nhuận",
"tienich": "Thiết kế Ong&Ong, cảnh quan LJ-Asia; 'căn hộ 4.0'",
"hoanthien": "Theo tiêu chuẩn CĐT; tùy căn bán lại",
"phaply": "Sổ hồng lâu dài (theo batdongsan)",
"manh": "Trung tâm Thủ Dầu Một, giá thuê 5–12 tr/tháng",
"khac": "NewSky gần TP.HCM hơn (Lái Thiêu, cửa ngõ QL13); đất gần gấp 2; 2 tháp 29 tầng thay vì 43 tầng",
"cautraloi": "Nếu anh/chị làm ở Thủ Dầu Một thì Happy One Central tiện. Nếu đi về TP.HCM, Thuận An hay muốn mật độ thưa hơn, NewSky ở Lái Thiêu hợp hơn.",
"nguon": "batdongsan.com.vn T8/2026; baodautu.vn; vnexpress.net",
"capnhat": "21/11/2026",
"canmau": "",
"pttt": "Mua lại|Theo thỏa thuận|Hỏi giá bán lại hiện tại"
}
];
function kiemTraThue() {
  doGet().getContent().split('\n').forEach(function (d, i) {
    if (/24 tháng|không trả lãi/.test(d)) Logger.log((i + 1) + ': ' + d.trim().slice(0, 400));
  });
}