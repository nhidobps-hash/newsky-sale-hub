/**
 * TIỆN ÍCH NEWSKY (dùng cùng Code.gs và PhongThuy.gs bản PIN riêng)
 * 1) Code.gs, trong doGet: đổi  html = ganThem_(html);  thành  html = tienIch_(ganThem_(html));
 * 2) Chạy hàm caiDatTienIch một lần và cấp quyền (Trang tính, Drive).
 */
const MB_FOLDER_ID = '1FOadRQBZuZFcmYFhPuSJ1FZoGVJEyACn';

function caiDatTienIch() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['dongBoGioHang', 'dongBoDayDu', 'saoLuu'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dongBoDayDu').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('saoLuu').timeBased().everyDays(1).atHour(1).create();
  saoLuu();
  dongBoDayDu();
  try { DriveApp.getFolderById(MB_FOLDER_ID).getName(); Logger.log('Mở được thư mục mặt bằng.'); }
  catch (e) { Logger.log('KHÔNG mở được thư mục mặt bằng: ' + e.message); }
}

function trangThai_() {
  const sh = ss_().getSheetByName(SH.PRICE), n = sh.getLastRow() - 1, m = {};
  sh.getRange(2, 1, n, 13).getValues().forEach(function (r) { m[String(r[0]).trim()] = String(r[12] || 'Còn').trim(); });
  return m;
}

/* Đồng bộ giỏ hàng, ghi lại giờ thành công và căn đổi trạng thái */
function dongBoDayDu() {
  const truoc = trangThai_();
  dongBoGioHang();
  const sau = trangThai_();
  PropertiesService.getScriptProperties().setProperty('GIO_TS', String(Date.now()));
  const doi = Object.keys(sau).filter(function (k) { return truoc[k] && truoc[k] !== sau[k]; })
    .map(function (k) { return [Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), k, truoc[k], sau[k]]; });
  if (!doi.length) return;
  const ss = ss_();
  let sh = ss.getSheetByName('ThayDoiCan');
  if (!sh) {
    sh = ss.insertSheet('ThayDoiCan');
    sh.getRange('A:D').setNumberFormat('@');
    sh.getRange(1, 1, 1, 4).setValues([['Thời gian', 'Mã căn', 'Trạng thái cũ', 'Trạng thái mới']]).setFontWeight('bold');
  }
  sh.getRange(sh.getLastRow() + 1, 1, doi.length, 4).setNumberFormat('@').setValues(doi);
  try { baoThayDoi_(doi); } catch (e) { Logger.log('Không đăng được thông báo căn đổi: ' + e.message); }
}

/* Tự đăng thông báo khi có căn cọc hoặc căn hủy (trống lại) trên giỏ hàng */
function baoThayDoi_(doi) {
  const daCoc = function (s) { return s === 'Đã cọc' || s === 'Đã bán'; };
  const coc = [], huy = [];
  doi.forEach(function (d) {
    const ma = d[1], cu = d[2], moi = d[3];
    if (daCoc(moi) && !daCoc(cu)) coc.push(ma);
    else if (moi === 'Còn' && cu !== 'Còn') huy.push(ma);
  });
  if (!coc.length && !huy.length) return;
  const ds = function (a) { return a.slice(0, 15).join(', ') + (a.length > 15 ? ' và ' + (a.length - 15) + ' căn khác' : ''); };
  const hanDen = iso_(new Date(Date.now() + 864e5));
  const dang = function (tieude, noidung) {
    withLock_(function () {
      const t = rows_(SH.NOTE, NOTE_COLS);
      put_(t.sh, NOTE_COLS, 0, { id: newId_('TB'), ngay: now_(), tieude: tieude, noidung: noidung, muc: 'Quan trọng', den: hanDen, nguoi: 'Giỏ hàng (tự động)' });
    });
  };
  if (coc.length) dang('Căn vừa cọc: ' + ds(coc),
    'Giỏ hàng vừa ghi nhận ' + coc.length + ' căn đã cọc: ' + ds(coc) + '.\nNếu khách của bạn đang quan tâm các căn này, báo khách ngay và gợi ý căn tương đương. Không chào các căn này nữa.');
  if (huy.length) dang('Căn hủy, trống lại: ' + ds(huy),
    'Giỏ hàng vừa ghi nhận ' + huy.length + ' căn trở lại trạng thái còn: ' + ds(huy) + '.\nXem tab Khách & hôm nay, nếu có khách từng hỏi các căn này thì liên hệ lại. Kiểm tra giỏ hàng trước khi báo giá.');
}

/* Sao lưu hằng ngày, giữ 14 bản gần nhất do hàm này tạo */
function saoLuu() {
  const ten = 'NewSky Sao lưu', tienTo = 'NewSky-saoluu-';
  const ds = DriveApp.getFoldersByName(ten);
  const thuMuc = ds.hasNext() ? ds.next() : DriveApp.createFolder(ten);
  DriveApp.getFileById(ss_().getId()).makeCopy(tienTo + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd-HHmm'), thuMuc);
  const cu = [], it = thuMuc.getFiles();
  while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(tienTo) === 0) cu.push(f); }
  cu.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }).slice(14).forEach(function (f) { f.setTrashed(true); });
}

function tiTinhTrang(pin) {
  checkPin_(pin);
  const ts = Number(PropertiesService.getScriptProperties().getProperty('GIO_TS')) || 0;
  const sh = ss_().getSheetByName('ThayDoiCan');
  let doi = [];
  if (sh && sh.getLastRow() > 1) {
    const dau = Math.max(2, sh.getLastRow() - 39);
    doi = sh.getRange(dau, 1, sh.getLastRow() - dau + 1, 4).getDisplayValues().reverse();
  }
  return out_({ phut: ts ? Math.floor((Date.now() - ts) / 60000) : null, doi: doi });
}

/* Tên file mặt bằng chứa đúng tầng và block hay không */
function khopMatBang_(ten, tang, block) {
  const t = String(ten).normalize('NFC').toUpperCase();
  if (t.indexOf('BLOCK ' + block) < 0) return false;
  const phan = t.split('BLOCK')[0].replace(/TẦNG/g, ' ');
  const re = /(\d+)\s*-\s*(\d+)|(\d+)/g;
  let m;
  while ((m = re.exec(phan))) {
    if (m[3] !== undefined ? +m[3] === tang : (tang >= +m[1] && tang <= +m[2])) return true;
  }
  return false;
}
function tiMatBang(pin, ma) {
  checkPin_(pin);
  const m = /^([AB])[12]\.(\d+)-(\d+)$/.exec(String(ma));
  if (!m) throw new Error('Mã căn không hợp lệ.');
  const hang = [DriveApp.getFolderById(MB_FOLDER_ID)];
  for (let i = 0; i < hang.length && i < 30; i++) {
    const files = hang[i].getFiles();
    while (files.hasNext()) {
      const f = files.next();
      if (/^image\//.test(f.getMimeType()) && khopMatBang_(f.getName(), +m[2], m[1])) {
        const b = f.getBlob();
        return out_({ ten: f.getName(), anh: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) });
      }
    }
    const con = hang[i].getFolders();
    while (con.hasNext()) hang.push(con.next());
  }
  throw new Error('Chưa thấy ảnh mặt bằng tầng ' + m[2] + ' block ' + m[1] + ' trong thư mục.');
}

function tiQuanLy(pin, mpin) {
  checkPin_(pin); checkMgr_(mpin);
  const m = {};
  function s(t) { return m[t] || (m[t] = { sale: t, goi: 0, hen: 0, xem: 0, giu: 0, coc: 0, khach: 0, nong: 0, quahan: 0, cho: 0 }); }
  const nay = new Date(), homNay = iso_(nay);
  const thu2 = iso_(new Date(nay.getTime() - ((Number(Utilities.formatDate(nay, TZ, 'u')) - 1) * 864e5)));
  const sh = ss_().getSheetByName(SH.KPI), n = sh.getLastRow() - 1;
  if (n > 0) sh.getRange(2, 1, n, KPI_HEAD.length).getValues().forEach(function (r) {
    if (!isDate_(r[2]) || iso_(r[2]) < thu2) return;
    const o = s(String(r[1]));
    const v = function (k) { return Number(r[3 + KPI_FIELDS.indexOf(k)]) || 0; };
    o.goi += v('calls'); o.hen += v('meetings'); o.xem += v('visits'); o.giu += v('holds'); o.coc += v('deposits');
  });
  rows_(SH.CUS, CUS_COLS).list.forEach(function (c) {
    if (!c.sale) return;
    const o = s(c.sale); o.khach++;
    if (['Đã cọc', 'Ngừng'].indexOf(c.tt) >= 0) return;
    if (c.muc === 'Nóng') o.nong++;
    if (c.goilai && c.goilai < homNay) o.quahan++;
  });
  rows_(SH.HOLD, HOLD_COLS).list.forEach(function (h) { if (h.tt === 'Chờ duyệt') s(h.sale).cho++; });
  return out_({ tu: thu2, sale: Object.keys(m).sort().map(function (k) { return m[k]; }) });
}

function tienIch_(html) {
  html = html.split('TB 30, 31/TB-SHQT').join('TB 29, 30, 31/TB-SHQT')
    .split('cam kết thuê sau nhận nhà').join('cam kết thuê lại sau Thông báo bàn giao');
  /* Lãi thả nổi: 3 kịch bản 12, 14, 16%/năm (mức tham khảo cuối tháng 11/2026) */
  [['const R=[0.09,0.105,0.12];', 'const R=[0.12,0.14,0.16];'],
   ['[0.09,0.105,0.12].map(r=>', '[0.12,0.14,0.16].map(r=>'],
   ['kịch bản 9–12%', 'kịch bản 12–16%'],
   ['sum+=a;const date=m>=H?addMonths(bg,m-H):addMonths(coc,m);',
    'sum+=a;const date=m>=H?addMonths(bg,m-H):addMonths(coc,m);if(/7 ngày sau/.test(d))date.setDate(date.getDate()+7);'],
   ['document.getElementById("qp-print").onclick=()=>{draw();window.print()}',
    'document.getElementById("qp-print").onclick=()=>{draw();if(window.tiBoSung)window.tiBoSung();setTimeout(()=>window.print(),300)}']]
    .forEach(function (x) { html = html.split(x[0]).join(x[1]); });
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + tienIchClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function tienIchClient_() {
  var gia = null, tt = null, anh = {}, dangTai = {};
  var VT = {"12":{"A1-6":[88.5,258.1,76.5,99.0],"A1-7":[110.0,141.4,77.5,99.0],"A1-14":[507.5,141.4,57.5,99.0],"A1-16":[515.0,259.5,60.0,97.6],"A1-18":[487.5,418.7,62.5,120.2],"A2-13":[386.5,748.2,77.0,99.0],"A2-14":[400.0,631.5,60.0,98.3],"A2-15":[398.5,548.1,75.5,83.5],"A2-16":[426.0,450.5,61.5,118.8],"A2-5":[785.0,633.0,61.5,96.9],"A2-6":[785.0,748.2,61.5,99.0],"B1-1":[200.0,544.6,78.5,120.2],"B1-3":[87.5,544.6,56.0,104.7],"B1-4":[10.0,543.1,77.5,121.6],"B1-5":[10.0,397.5,77.5,122.3],"B1-7":[144.0,251.1,78.5,122.3],"B1-10":[336.0,268.7,85.0,155.6],"B1-11":[336.0,397.5,85.0,106.1],"B1-12":[279.0,397.5,57.0,120.2],"B1-2":[144.0,544.6,56.0,104.7],"B1-6":[87.5,397.5,56.0,122.3],"B1-8":[222.5,251.1,56.5,122.3],"B1-9":[279.0,251.1,57.0,122.3],"B2-2":[421.0,397.5,85.0,106.1],"B2-3":[421.0,268.7,85.0,155.6],"B2-9":[811.0,413.7,115.0,106.1],"B2-10":[898.5,543.1,85.5,111.0],"B2-15":[563.5,544.6,78.0,120.2],"B2-1":[506.0,397.5,58.0,120.2],"B2-6":[620.0,251.1,78.5,122.3],"B2-8":[755.0,413.7,56.0,106.1],"B2-5":[563.5,251.1,56.5,122.3],"B2-13":[712.5,544.6,70.0,113.2],"B2-14":[641.5,544.6,71.0,113.2],"B2-4":[506.5,251.1,57.0,122.3],"B2-7":[699.0,413.7,56.0,106.1],"B2-11":[840.0,544.6,58.5,120.2],"B2-12":[782.5,544.6,57.5,120.2]},"19":{"A1-6":[130.0,260.3,77.5,100.4],"B1-1":[202.0,533.2,78.5,120.9],"B1-2":[145.5,533.2,56.5,105.4],"B1-4":[11.5,531.8,77.5,122.3],"B1-10":[338.0,256.7,85.5,156.3],"B1-11":[338.0,386.1,85.5,106.1],"B2-1":[508.5,386.1,58.0,120.2],"B2-2":[423.5,386.1,85.0,106.1],"B2-3":[423.5,256.7,85.0,156.3],"B2-4":[509.0,239.0,57.0,123.1],"B2-5":[566.0,239.0,56.5,123.1],"B2-6":[622.5,239.0,79.0,123.1],"B2-7":[702.0,402.4,56.0,106.1],"B2-8":[758.0,402.4,56.0,106.1],"B2-9":[814.0,402.4,115.5,106.1],"B2-10":[902.0,531.8,85.5,111.7],"B2-12":[785.5,533.2,57.5,120.9],"B2-13":[715.5,533.2,70.0,113.9],"B2-14":[644.5,533.2,71.0,113.9],"B2-15":[566.0,533.2,78.5,120.9]},"20":{"A1-7":[80.0,147.1,77.0,99.0],"A2-6":[753.5,752.5,61.5,99.0],"A2-13":[355.5,752.5,77.0,99.0],"A2-14":[369.0,636.5,60.0,97.6],"B1-1":[201.5,536.1,79.0,120.9],"B1-2":[145.0,536.1,56.5,105.4],"B1-4":[9.5,534.7,78.5,122.3],"B1-10":[339.0,257.4,85.5,157.0],"B1-11":[339.0,387.6,85.5,106.8],"B2-1":[510.5,387.6,58.5,120.9],"B2-2":[424.5,387.6,86.0,106.8],"B2-3":[424.5,257.4,86.0,157.0],"B2-6":[625.5,239.7,79.5,123.1],"B2-7":[705.5,403.8,56.5,106.8],"B2-8":[762.0,403.8,56.5,106.8],"B2-9":[818.5,403.8,116.0,106.8],"B2-10":[906.5,534.7,86.5,111.7],"B2-13":[719.0,536.1,70.5,113.9],"B2-14":[647.0,536.1,72.0,113.9],"B2-15":[568.5,536.1,78.5,120.9]},"4":{"A2-6":[775.5,719.2,61.5,99.0],"A2-13":[377.0,719.2,77.0,99.0],"A2-14":[390.5,602.5,60.0,98.3],"B1-1":[265.0,572.8,72.0,110.3],"B1-2":[213.5,572.8,51.5,96.2],"B1-3":[161.5,572.8,51.5,96.2],"B1-4":[90.0,571.4,71.5,111.7],"B1-7":[213.5,302.7,72.0,113.2],"B1-8":[285.5,302.7,52.0,113.2],"B1-10":[390.0,319.0,78.0,143.6],"B1-11":[390.0,437.8,78.0,97.6],"B2-1":[546.5,437.8,53.0,110.3],"B2-2":[468.0,437.8,78.5,97.6],"B2-3":[468.0,319.0,78.5,143.6],"B2-5":[599.0,302.7,52.0,113.2],"B2-6":[651.0,303.4,72.5,112.4],"B2-9":[827.0,452.6,105.5,97.6],"B2-10":[907.0,571.4,79.0,102.5],"B2-12":[800.5,572.8,53.0,110.3],"B2-13":[736.0,572.8,64.5,104.0],"B2-14":[671.0,572.8,65.0,104.0],"B2-15":[599.0,572.8,72.0,110.3]},"5":{"A2-6":[814.5,741.9,62.0,99.0],"A2-13":[415.0,741.9,77.5,99.0],"A2-14":[428.5,624.5,60.5,99.0],"A2-15":[427.0,541.0,76.0,83.5],"A2-16":[454.5,443.4,62.0,118.8],"B1-1":[201.5,533.2,76.0,116.0],"B1-4":[18.5,531.8,75.0,117.4],"B1-5":[18.5,391.8,75.0,118.1],"B1-7":[147.5,250.4,76.0,118.1],"B1-10":[332.5,267.3,82.0,149.9],"B1-11":[332.5,391.8,82.0,101.8],"B1-3":[93.5,533.2,54.0,101.1],"B1-2":[147.5,533.2,54.0,101.1],"B1-12":[278.0,391.8,55.0,116.0],"B2-2":[414.5,391.8,82.0,101.8],"B2-3":[414.5,267.3,82.0,149.9],"B2-6":[606.5,250.4,75.5,118.1],"B2-9":[790.5,407.4,111.0,102.5],"B2-10":[875.0,531.8,82.0,107.5],"B2-13":[695.5,533.2,67.5,109.6],"B2-14":[627.0,533.2,68.5,109.6],"B2-15":[552.0,533.2,75.0,116.0],"B2-1":[496.5,391.8,56.0,116.0],"B2-7":[682.5,407.4,54.0,102.5],"B2-8":[736.5,407.4,54.0,102.5],"B2-11":[818.5,533.2,56.0,116.0]},"10":{"A2-13":[422.5,734.8,77.0,99.0],"A2-14":[436.0,618.1,60.0,98.3],"A2-15":[434.5,534.7,75.5,83.5],"A2-16":[462.0,437.8,61.5,118.1],"B1-1":[204.0,557.3,78.5,120.2],"B1-4":[13.5,555.9,78.0,121.6],"B1-5":[13.5,410.2,78.0,122.3],"B1-7":[148.0,263.8,78.5,122.3],"B1-10":[340.0,281.5,85.0,155.6],"B1-11":[340.0,410.2,85.0,106.1],"B2-1":[510.0,410.2,58.0,120.2],"B2-2":[425.0,410.2,85.0,106.1],"B2-3":[425.0,281.5,85.0,155.6],"B2-6":[624.0,263.8,78.5,122.3],"B2-10":[902.5,555.9,85.5,111.7],"B2-13":[716.5,557.3,70.0,113.9],"B2-15":[567.5,557.3,78.0,120.9]},"11":{"A2-13":[407.0,745.4,80.0,103.3],"A2-14":[421.0,623.1,62.5,102.5],"A2-15":[419.5,536.1,78.5,87.0],"A2-16":[448.0,434.2,64.0,124.5],"B1-1":[213.5,540.3,76.5,116.7],"B1-3":[104.5,540.3,54.5,101.8],"B1-4":[29.0,538.9,75.5,118.1],"B1-5":[29.0,397.5,75.5,118.8],"B1-7":[159.5,255.3,76.0,118.8],"B1-10":[346.0,272.3,82.5,151.3],"B1-11":[346.0,397.5,82.5,103.3],"B2-2":[428.5,397.5,82.5,103.3],"B2-3":[428.5,272.3,82.5,151.3],"B2-6":[622.0,255.3,76.0,118.8],"B2-10":[892.5,538.9,83.0,108.2],"B2-14":[643.0,540.3,69.0,109.6],"B2-15":[567.0,540.3,76.0,116.7]},"3":{"B1-1":[218.0,507.1,76.5,117.4],"B1-2":[163.5,507.1,54.5,101.8],"B1-3":[108.0,507.1,55.0,101.8],"B1-4":[32.5,505.7,75.5,118.8],"B1-11":[350.5,363.5,83.0,104.0],"B1-12":[295.0,363.5,55.5,117.4],"B2-1":[516.0,363.5,57.0,117.4],"B2-2":[433.5,363.5,82.5,104.0],"B2-5":[572.5,221.4,55.0,118.8],"B2-6":[627.5,221.4,76.5,118.8],"B2-8":[759.0,379.8,54.5,103.3],"B2-10":[899.0,505.7,83.0,108.2],"B2-11":[842.0,507.1,57.0,117.4],"B2-12":[786.0,507.1,56.0,117.4],"B2-13":[717.5,507.1,68.5,110.3],"B2-15":[572.5,507.1,76.0,117.4]}};
  var MBH = {
    A1: [[1, 6, 'ĐB', 'TN'], [7, 15, 'TN', 'ĐB'], [16, 18, 'ĐB', 'ĐN'], [19, 19, 'ĐB', 'TB']],
    A2: [[1, 5, 'TN', 'ĐB'], [6, 13, 'ĐB', 'TN'], [14, 16, 'TN', 'TB'], [17, 17, 'TN', 'ĐN']],
    B1: [[1, 4, 'ĐB', 'TN'], [5, 10, 'TN', 'ĐB'], [11, 12, 'ĐB', 'TN']],
    B2: [[1, 2, 'ĐB', 'TN'], [3, 9, 'TN', 'ĐB'], [10, 15, 'ĐB', 'TN']] };
  var TEN = { 'B': 'Bắc', 'ĐB': 'Đông Bắc', 'Đ': 'Đông', 'ĐN': 'Đông Nam', 'N': 'Nam', 'TN': 'Tây Nam', 'T': 'Tây', 'TB': 'Tây Bắc' };
  var TOT = { 1: 'ĐN Đ N B', 2: 'ĐB T TB TN', 3: 'N B ĐN Đ', 4: 'B N Đ ĐN', 6: 'T ĐB TN TB', 7: 'TB TN ĐB T', 8: 'TN TB T ĐB', 9: 'Đ ĐN B N' };
  function $(id) { return document.getElementById(id); }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function goi(ten, args, ok, loi) {
    var r = google.script.run.withSuccessHandler(function (x) { ok(JSON.parse(x)); }).withFailureHandler(function (e) { if (loi) loi(String(e.message || e)); });
    r[ten].apply(r, [PINV].concat(args || []));
  }
  function huong(ma) {
    var m = /^([AB][12])\.(\d+)-(\d+)$/.exec(ma);
    if (!m || +m[2] < 3 || +m[2] > 29) return null;
    var r = MBH[m[1]].filter(function (x) { return +m[3] >= x[0] && +m[3] <= x[1]; })[0];
    return r ? { cua: r[2], bc: r[3] } : null;
  }
  function thue(u) { return u.pn === 3 ? (u.tt < 80 ? 14 : 15) : (u.pn === 2 ? (u.tt < 65 ? 11 : 13) : 15); }
  function tr(n) { return (n / 1e6).toFixed(2).replace('.', ','); }
  function ty(n) { return (n / 1e9).toFixed(2).replace('.', ',') + ' tỷ'; }
  function coVat(p) { return p * (1 + gia.vat); }
  function bang(dau, hang) { return '<div class="tablewrap"><table><thead><tr>' + dau.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + hang.map(function (h) { return '<tr>' + h.map(function (o) { return '<td>' + o + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }

  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var tab = document.createElement('a'); tab.href = '#cong-cu'; tab.textContent = 'Công cụ'; nav.insertBefore(tab, nav.children[1]);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-cong-cu';
  sec.innerHTML = '<h2>Gợi ý 3 căn cho khách</h2><div class="card"><div class="filters">' +
    '<label class="field">Ngân sách có VAT (tỷ)<input id="ti-ns" type="number" step="0.1" placeholder="3.2"></label>' +
    '<label class="field">Vốn đến ký HĐMB (triệu)<input id="ti-von" type="number" placeholder="Có thể bỏ trống"></label>' +
    '<label class="field">PTTT<select id="ti-pt"><option value="10">PTTT 10</option><option value="09">PTTT 09</option><option value="08">PTTT 08</option></select></label>' +
    '<label class="field">Số phòng ngủ<select id="ti-pn"><option value="">Tất cả</option><option value="2">2PN</option><option value="3">3PN</option><option value="0">Shophouse</option></select></label>' +
    '<label class="field">Năm sinh âm lịch<input id="ti-nam" type="number" placeholder="Có thể bỏ trống"></label>' +
    '<label class="field">Giới tính<select id="ti-gt"><option value="nam">Nam</option><option value="nu">Nữ</option></select></label></div>' +
    '<button class="btn pri" type="button" id="ti-goiy" style="margin-top:10px">Gợi ý căn</button><div id="ti-goiy-kq" style="margin-top:10px"></div></div>' +
    '<h2 style="margin-top:22px">So sánh 2–3 căn</h2><div class="card"><div class="filters"><label class="field">Căn 1<input id="ti-c1" placeholder="B1.21-01"></label><label class="field">Căn 2<input id="ti-c2" placeholder="B2.29-09"></label><label class="field">Căn 3<input id="ti-c3" placeholder="Có thể bỏ trống"></label></div>' +
    '<button class="btn pri" type="button" id="ti-ss" style="margin-top:10px">So sánh</button><div id="ti-ss-kq" style="margin-top:10px"></div></div>' +
    '<h2 style="margin-top:22px">Căn vừa đổi trạng thái</h2><div class="card" id="ti-doi">Chưa có thay đổi được ghi nhận.</div>' +
    '<h2 style="margin-top:22px">Bảng quản lý cả nhóm</h2><div class="card"><div class="filters"><label class="field">Mã quản lý<input id="ti-mql" type="password" autocomplete="off"></label></div><button class="btn" type="button" id="ti-ql" style="margin-top:10px">Xem tổng hợp</button><div id="ti-ql-kq" style="margin-top:10px"></div></div>';
  main.appendChild(sec);
  tab.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    tab.setAttribute('aria-current', 'page'); taiGia(); taiTinhTrang();
  });

  var thanh = document.createElement('div'); thanh.className = 'callout'; thanh.style.marginBottom = '10px'; thanh.textContent = 'Đang kiểm tra giờ cập nhật giỏ hàng…';
  var tra = $('v-tra-can'); if (tra) tra.insertBefore(thanh, tra.firstChild);
  var nhac = document.createElement('div'); nhac.className = 'callout'; nhac.style.cssText = 'margin-bottom:10px;display:none;cursor:pointer';
  if (tra) tra.insertBefore(nhac, thanh);

  function taiGia(xong) {
    goi('getData', [], function (d) {
      if (!d.units) return;
      gia = { vat: +d.cfg.VAT || 0.1, ds: d.units.map(function (r) { return { ma: r[0], pn: +r[3], tim: +r[5], tt: +r[6], view: r[7], p: { '08': +r[8], '09': +r[9], '10': +r[10] }, st: r[11] }; }), m: {} };
      gia.ds.forEach(function (u) { gia.m[u.ma] = u; });
      document.querySelectorAll('.ti-gia').forEach(function (x) { x.remove(); });
      them(); if (xong) xong();
    });
  }

  var khachCan = [];
  function veDoi() {
    if (!tt || !tt.doi.length) return;
    $('ti-doi').innerHTML = bang(['Thời gian', 'Căn', 'Trạng thái', 'Khách của bạn đang quan tâm'], tt.doi.map(function (d) {
      var k = khachCan.filter(function (c) { return String(c.can || '').toUpperCase().indexOf(d[1]) >= 0; }).map(function (c) { return es(c.ten || c.sdt); }).join(', ');
      return [es(d[0]), '<b>' + es(d[1]) + '</b>', es(d[2]) + ' → <b>' + es(d[3]) + '</b>', k ? '<span class="pill warn">' + k + '</span>' : ''];
    }));
  }
  function veThanh() {
    if (!tt) return;
    var cu = tt.phut === null || tt.phut > 15;
    thanh.style.cssText = 'margin-bottom:10px;' + (cu ? 'background:#fde2e0;color:#8a1c14;border:1px solid #b3261e' : '');
    thanh.textContent = tt.phut === null ? 'Chưa rõ giờ cập nhật giỏ hàng. Kiểm tra giỏ trước khi báo khách.' : 'Giỏ hàng cập nhật ' + tt.phut + ' phút trước' + (cu ? '. Đã quá 15 phút, kiểm tra giỏ trước khi báo khách.' : '.');
  }
  function veNhac() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    var nay = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    var can = khachCan.filter(function (c) { return c.goilai && c.goilai <= nay && ['Đã cọc', 'Ngừng'].indexOf(c.tt) < 0; });
    var doi = {}; (tt ? tt.doi : []).forEach(function (x) { if (x[0].slice(0, 10) === nay) doi[x[1]] = x[3]; });
    var lq = Object.keys(doi).filter(function (m) { return khachCan.some(function (c) { return String(c.can || '').toUpperCase().indexOf(m) >= 0; }); });
    var chu = [];
    if (can.length) chu.push(can.length + ' khách cần gọi hôm nay: ' + can.slice(0, 3).map(function (c) { return c.ten || c.sdt; }).join(', ') + (can.length > 3 ? '…' : ''));
    if (lq.length) chu.push('Căn khách quan tâm vừa đổi: ' + lq.map(function (m) { return m + ' (' + doi[m] + ')'; }).join(', '));
    nhac.style.display = chu.length ? 'block' : 'none'; nhac.textContent = chu.join(' · ') + (chu.length ? ' (bấm để xem khách)' : '');
  }
  nhac.onclick = function () { var a = document.querySelector('nav.tabs a[data-v="khach"]'); if (a) a.click(); };
  function taiTinhTrang() {
    goi('tiTinhTrang', [], function (r) {
      tt = r; veThanh();
      goi('getCustomers', [''], function (c) { khachCan = c; veNhac(); veDoi(); });
      veDoi();
    }, function () { thanh.textContent = 'Không kiểm tra được giờ cập nhật giỏ hàng.'; });
  }

  function viTri(ma) {
    var m = /^([AB][12])\.(\d+)-(\d+)$/.exec(ma);
    if (!m) return null;
    var t = +m[2], g = t >= 5 && t <= 9 ? '5' : ((t >= 12 && t <= 18) || (t >= 21 && t <= 29) ? '12' : String(t));
    return VT[g] && VT[g][m[1] + '-' + (+m[3])] || null;
  }
  function khungMB(src, ma) {
    var w = document.createElement('div'); w.style.cssText = 'position:relative;width:100%';
    var i = document.createElement('img'); i.src = src; i.alt = 'Mặt bằng tầng, căn ' + ma; i.style.cssText = 'display:block;width:100%;background:#fff'; w.appendChild(i);
    var v = viTri(ma);
    if (v) {
      var k = document.createElement('div'); k.className = 'ti-khung';
      k.style.cssText = 'position:absolute;box-sizing:border-box;border:3px solid #e00000;background:rgba(255,0,0,.14);left:' + v[0] / 10 + '%;top:' + v[1] / 10 + '%;width:' + v[2] / 10 + '%;height:' + v[3] / 10 + '%';
      w.appendChild(k);
    }
    return w;
  }
  function taiAnh(ma, ok, loi) {
    if (anh[ma]) return ok(anh[ma]);
    if (dangTai[ma]) { dangTai[ma].push([ok, loi]); return; }
    dangTai[ma] = [[ok, loi]];
    goi('tiMatBang', [ma], function (r) { anh[ma] = r.anh; var c = dangTai[ma]; delete dangTai[ma]; c.forEach(function (x) { x[0](r.anh); }); },
      function (e) { var c = dangTai[ma]; delete dangTai[ma]; c.forEach(function (x) { if (x[1]) x[1](e); }); });
  }
  function lop(tieude) {
    var o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.88);overflow:auto;padding:12px';
    o.innerHTML = '<div style="position:sticky;top:0;left:0;z-index:2;display:flex;gap:8px;flex-wrap:wrap;align-items:center;color:#fff;background:#111;padding:6px"><b>' + es(tieude) + '</b><button class="btn pri" type="button" data-x>Đóng</button></div>';
    document.body.appendChild(o);
    o.querySelector('[data-x]').onclick = function () { o.remove(); };
    return o;
  }
  function moMatBang(ma) {
    var o = lop('Căn ' + ma + (viTri(ma) ? ' (khung đỏ)' : ' · số căn ' + ma.split('-')[1]));
    var z = document.createElement('button'); z.className = 'btn pri'; z.type = 'button'; z.textContent = 'Phóng to / thu nhỏ'; o.firstChild.insertBefore(z, o.firstChild.lastChild);
    var p = document.createElement('p'); p.style.color = '#fff'; p.textContent = 'Đang tải mặt bằng…'; o.appendChild(p);
    taiAnh(ma, function (src) {
      var w = khungMB(src, ma); w.style.marginTop = '8px'; p.remove(); o.appendChild(w);
      z.onclick = function () {
        w.style.width = w.style.width === '100%' ? '250%' : '100%';
        var k = w.querySelector('.ti-khung'); if (k && w.style.width !== '100%') k.scrollIntoView({ block: 'center', inline: 'center' });
      };
    }, function (e) { p.textContent = e.replace('Error: ', ''); });
  }

  function ganMB(q, ma, src) {
    if (q.querySelector('.ti-mb')) return;
    var d = document.createElement('div'); d.className = 'ti-mb'; d.style.cssText = 'width:78%;margin:10px auto 0';
    if (viTri(ma)) { var t = document.createElement('div'); t.style.cssText = 'font-weight:700;margin-bottom:4px'; t.textContent = 'Vị trí căn ' + ma + ' trên mặt bằng tầng (khung đỏ)'; d.appendChild(t); }
    d.appendChild(khungMB(src, ma));
    q.insertBefore(d, q.querySelector('.qp-note'));
  }

  function veTrang(trang) {
    var C = getComputedStyle, R = trang.getBoundingClientRect(), S = 2;
    var cv = document.createElement('canvas'); cv.width = Math.ceil(R.width * S); cv.height = Math.ceil(R.height * S);
    var x = cv.getContext('2d'); x.scale(S, S); x.fillStyle = '#fff'; x.fillRect(0, 0, R.width, R.height);
    function ve(n) {
      if (n.nodeType === 3) {
        var st = C(n.parentNode), re = /\S+/g, m;
        x.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; x.fillStyle = st.color; x.textBaseline = 'middle';
        while ((m = re.exec(n.nodeValue))) {
          var g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length);
          var r = g.getBoundingClientRect();
          var chu = st.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0];
          if (r.width) x.fillText(chu, r.left - R.left, r.top - R.top + r.height / 2, r.width + 1);
        }
        return;
      }
      if (n.nodeType !== 1) return;
      var s = C(n); if (s.display === 'none' || s.visibility === 'hidden') return;
      var b = n.getBoundingClientRect(), l = b.left - R.left, t = b.top - R.top;
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') { x.fillStyle = s.backgroundColor; x.fillRect(l, t, b.width, b.height); }
      if (n.tagName === 'IMG') { if (n.naturalWidth) x.drawImage(n, l, t, b.width, b.height); return; }
      [['Top', l, t, b.width, 0], ['Bottom', l, t + b.height, b.width, 1], ['Left', l, t, 0, b.height], ['Right', l + b.width, t, 2, b.height]].forEach(function (c) {
        var d = parseFloat(s['border' + c[0] + 'Width']); if (!d || s['border' + c[0] + 'Style'] === 'none') return;
        x.fillStyle = s['border' + c[0] + 'Color'];
        if (c[0] === 'Top') x.fillRect(c[1], c[2], c[3], d); else if (c[0] === 'Bottom') x.fillRect(c[1], c[2] - d, c[3], d);
        else if (c[0] === 'Left') x.fillRect(c[1], c[2], d, c[4]); else x.fillRect(c[1] - d, c[2], d, c[4]);
      });
      for (var i = 0; i < n.childNodes.length; i++) ve(n.childNodes[i]);
    }
    ve(trang);
    return cv.toDataURL('image/jpeg', 0.92);
  }
  function taoAnh() {
    them();
    var goc = document.querySelector('#qp-prev .qp-page'); if (!goc) return;
    var m = /[AB][12]\.\d+-\d+/.exec(goc.textContent), ma = m ? m[0] : '';
    var o = lop('Ảnh báo giá ' + ma), p = document.createElement('p'); p.style.color = '#fff'; p.textContent = 'Đang tạo ảnh…'; o.appendChild(p);
    function lam() {
      var khay = document.createElement('div'); khay.style.cssText = 'position:absolute;left:-12000px;top:0;width:800px;background:#fff';
      var ban = (document.querySelector('#qp-prev .qp-page') || goc).cloneNode(true);
      ban.style.cssText = 'width:800px;max-width:800px;margin:0;padding:20px;box-sizing:border-box';
      var luoi = ban.querySelector('.qp-grid'); if (luoi) luoi.style.gridTemplateColumns = 'repeat(4,1fr)';
      khay.appendChild(ban); document.body.appendChild(khay);
      var cho = Array.prototype.map.call(ban.querySelectorAll('img'), function (i) { return i.decode ? i.decode().catch(function () {}) : null; });
      Promise.all(cho).then(function () {
        var url = veTrang(ban), coMB = !!ban.querySelector('.ti-mb'); khay.remove();
        var ten = 'BaoGia-' + ma.replace('.', '-') + '.jpg';
        p.textContent = 'Điện thoại: nhấn giữ vào ảnh để lưu hoặc chia sẻ. Máy tính: bấm Tải ảnh, hoặc chuột phải vào ảnh để sao chép rồi dán vào Zalo.' + (coMB ? '' : ' Ảnh này chưa kèm mặt bằng.');
        var a = document.createElement('a'); a.className = 'btn'; a.href = url; a.download = ten; a.textContent = 'Tải ảnh'; o.firstChild.insertBefore(a, o.firstChild.lastChild);
        try {
          var nh = atob(url.split(',')[1]), u8 = new Uint8Array(nh.length); for (var j = 0; j < nh.length; j++) u8[j] = nh.charCodeAt(j);
          var f = new File([u8], ten, { type: 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [f] })) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'btn pri'; b.textContent = 'Chia sẻ';
            b.onclick = function () { navigator.share({ files: [f] }).catch(function (e) { if (e.name !== 'AbortError') p.textContent = 'Máy không cho chia sẻ trực tiếp. Nhấn giữ vào ảnh để lưu rồi gửi.'; }); };
            o.firstChild.insertBefore(b, o.firstChild.lastChild);
          }
        } catch (e) {}
        var i = document.createElement('img'); i.id = 'ti-anhbg'; i.src = url; i.alt = 'Báo giá ' + ma; i.style.cssText = 'display:block;width:100%;max-width:820px;margin:8px auto;background:#fff'; o.appendChild(i);
      }).catch(function (e) { khay.remove(); p.textContent = 'Chưa tạo được ảnh: ' + e.message + '. Dùng nút In / Lưu PDF.'; });
    }
    if (!ma) return lam();
    taiAnh(ma, function (src) { document.querySelectorAll('#qp-prev .qp-page').forEach(function (q) { ganMB(q, ma, src); }); lam(); }, lam);
  }

  function them() {
    var ten = document.querySelector('#detail .unitcode');
    if (gia && ten && !document.querySelector('#detail .ti-gia')) {
      var u = gia.m[ten.textContent.trim()];
      if (u) {
        var c = document.createElement('div'); c.className = 'card ti-gia'; c.style.gridColumn = '1 / -1';
        c.innerHTML = '<div class="row"><h3>Đơn giá (triệu/m²)</h3><span class="sp"></span><button class="btn sm pri" type="button" data-mb>Xem mặt bằng tầng</button></div>' +
          bang(['Cách tính', 'PTTT 08', 'PTTT 09', 'PTTT 10'], [['Tim tường, chưa VAT', u.tim, false], ['Tim tường, có VAT', u.tim, true], ['Thông thủy, chưa VAT', u.tt, false], ['Thông thủy, có VAT', u.tt, true]].map(function (h) {
            return [h[0]].concat(['08', '09', '10'].map(function (k) { return h[1] > 0 ? tr((h[2] ? coVat(u.p[k]) : u.p[k]) / h[1]) : '-'; }));
          }));
        c.querySelector('[data-mb]').onclick = function () { moMatBang(u.ma); };
        $('detail').appendChild(c);
      }
    }
    var nutIn = $('qp-print');
    if (nutIn && !$('ti-anh')) {
      var na = document.createElement('button'); na.type = 'button'; na.id = 'ti-anh'; na.className = 'btn'; na.textContent = 'Lưu ảnh gửi Zalo'; na.onclick = taoAnh;
      nutIn.parentNode.insertBefore(na, nutIn);
    }
    document.querySelectorAll('.qp-page').forEach(function (q) {
      if (q.getAttribute('data-ti')) return;
      q.setAttribute('data-ti', '1');
      var m = /[AB][12]\.\d+-\d+/.exec((q.querySelector('.qp-grid') || q).textContent), g = q.querySelector('.qp-grid');
      if (!m || !g) return;
      var d = huong(m[0]);
      [['Cửa chính', d ? TEN[d.cua] : 'Cần kiểm tra'], ['Ban công', d ? TEN[d.bc] : 'Cần kiểm tra']].forEach(function (x) {
        var e = document.createElement('div'); e.innerHTML = '<span>' + x[0] + '</span><b>' + x[1] + '</b>'; g.appendChild(e);
      });
      taiAnh(m[0], function (src) { document.querySelectorAll('.qp-page').forEach(function (p) { if (p.textContent.indexOf(m[0]) >= 0) ganMB(p, m[0], src); }); });
    });
  }
  window.tiBoSung = them;
  new MutationObserver(them).observe(document.body, { childList: true, subtree: true });

  $('ti-goiy').onclick = function () {
    var box = $('ti-goiy-kq');
    if (!gia) { box.textContent = 'Đang tải giá, bấm lại sau vài giây.'; return taiGia(); }
    var ns = +$('ti-ns').value * 1e9, von = +$('ti-von').value * 1e6, k = $('ti-pt').value, pn = $('ti-pn').value, nam = +$('ti-nam').value, tot = null;
    if (!(ns > 0)) { box.textContent = 'Nhập ngân sách.'; return; }
    if (nam >= 1930 && nam <= 2015) { var s = nam % 9, c = $('ti-gt').value === 'nam' ? (11 - s) % 9 : (s + 4) % 9; if (c === 0) c = 9; if (c === 5) c = $('ti-gt').value === 'nam' ? 2 : 8; tot = TOT[c].split(' '); }
    var ls = gia.ds.filter(function (u) { var T = coVat(u.p[k]); return u.st === 'Còn' && T <= ns && (pn === '' || u.pn === +pn) && (!von || T * (k === '08' ? 0.15 : 0.1) <= von); }).map(function (u) {
      var d = huong(u.ma), h = tot && d ? (tot.indexOf(d.cua) >= 0 ? 1 : 0) + (tot.indexOf(d.bc) >= 0 ? 1 : 0) : 0;
      return { u: u, d: d, h: h };
    }).sort(function (a, b) { return b.h - a.h || b.u.p[k] - a.u.p[k]; }).slice(0, 3);
    box.innerHTML = ls.length ? bang(['Căn', 'PN · m² thông thủy', 'Giá có VAT', 'Đến ký HĐMB', 'Cửa · ban công', 'Hợp tuổi'], ls.map(function (x) {
      var u = x.u, T = coVat(u.p[k]);
      return ['<b>' + es(u.ma) + '</b>', (u.pn || 'SH') + ' · ' + u.tt, ty(T), Math.round(T * (k === '08' ? 0.15 : 0.1) / 1e6) + ' triệu', x.d ? TEN[x.d.cua] + ' · ' + TEN[x.d.bc] : 'Cần kiểm tra', tot ? (x.d ? x.h + '/2 hướng' : 'Cần kiểm tra') : '-'];
    })) + '<p class="note">Ưu tiên hợp hướng, rồi giá sát ngân sách. Kiểm tra giỏ hàng trước khi gửi.</p>' : '<p class="note">Không có căn còn phù hợp. Thử tăng ngân sách hoặc vốn.</p>';
  };
  $('ti-ss').onclick = function () {
    var box = $('ti-ss-kq');
    if (!gia) { box.textContent = 'Đang tải giá, bấm lại sau vài giây.'; return taiGia(); }
    var ds = ['ti-c1', 'ti-c2', 'ti-c3'].map(function (i) { return gia.m[$(i).value.trim().toUpperCase()]; }).filter(Boolean);
    if (ds.length < 2) { box.textContent = 'Nhập đúng ít nhất 2 mã căn.'; return; }
    function h(n, f) { return [n].concat(ds.map(f)); }
    var hang = [h('Trạng thái', function (u) { return es(u.st); }), h('Phòng ngủ', function (u) { return u.pn || 'Shophouse'; }), h('Thông thủy · tim tường (m²)', function (u) { return u.tt + ' · ' + u.tim; }),
      h('View', function (u) { return es(u.view); }), h('Cửa chính', function (u) { var d = huong(u.ma); return d ? TEN[d.cua] : 'Cần kiểm tra'; }), h('Ban công', function (u) { var d = huong(u.ma); return d ? TEN[d.bc] : 'Cần kiểm tra'; })];
    ['08', '09', '10'].forEach(function (k) { hang.push(h('Giá có VAT · PTTT ' + k, function (u) { return ty(coVat(u.p[k])); })); });
    hang.push(h('Triệu/m² thông thủy có VAT · PTTT 10', function (u) { return tr(coVat(u.p['10']) / u.tt); }));
    hang.push(h('Thuê cam kết (triệu/tháng)', thue));
    box.innerHTML = bang(['Tiêu chí'].concat(ds.map(function (u) { return es(u.ma); })), hang);
  };
  $('ti-ql').onclick = function () {
    var box = $('ti-ql-kq'); box.textContent = 'Đang tải…';
    goi('tiQuanLy', [$('ti-mql').value], function (r) {
      box.innerHTML = '<p class="note">KPI từ ' + es(r.tu) + '</p>' + bang(['Sale', 'Gọi', 'Hẹn', 'Xem', 'Giữ', 'Cọc', 'Khách', 'Nóng', 'Quá hẹn gọi', 'Chờ duyệt giữ'], r.sale.map(function (s) { return [es(s.sale), s.goi, s.hen, s.xem, s.giu, s.coc, s.khach, s.nong, s.quahan, s.cho]; }));
    }, function (e) { box.textContent = e.replace('Error: ', ''); });
  };

  var cho = setInterval(function () {
    var g = $('gate');
    if (g && !g.hidden) return;
    clearInterval(cho); taiGia(); taiTinhTrang();
    setInterval(taiTinhTrang, 60000); setInterval(taiGia, 300000);
  }, 1500);
}