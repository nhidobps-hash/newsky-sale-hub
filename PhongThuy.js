/**
 * PHONG THỦY HƯỚNG NHÀ + ĐỒNG BỘ GIỎ HÀNG
 * 1) Trong Code.gs, hàm doGet, thêm dòng:  html = ganThem_(html);   ngay trước "return HtmlService..."
 * 2) Chọn hàm batDongBo → Chạy → cấp quyền.
 * 3) Xem Nhật ký thực thi và tab MauGio để đối chiếu; sửa cột B nếu màu nào bị nhận sai.
 */
const GIO_ID = '1KhhunYiuIj2PjmWJsq7TlbJsofZ8zBAxI8pUEEdYc9g';
const GIO_HANG_UU_TIEN = { 'Giữ chỗ': 1, 'Đã cọc': 2, 'Đã bán': 3 };

function batDongBo() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dongBoGioHang') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dongBoGioHang').timeBased().everyMinutes(5).create();
  dongBoGioHang();
}

function chuanTrangThai_(s) {
  const t = String(s || '').normalize('NFC').trim().toLowerCase();
  if (/^(đã )?bán$|^sold$/.test(t)) return 'Đã bán';
  if (/^(đã )?(đặt )?cọc$/.test(t)) return 'Đã cọc';
  if (/^(đang )?giữ( chỗ| căn)?$|^lock$/.test(t)) return 'Giữ chỗ';
  return '';
}
function trangThaiTuNote_(s) {
  const t = String(s || '').normalize('NFC').toLowerCase();
  if (/đã bán/.test(t)) return 'Đã bán';
  if (/cọc/.test(t)) return 'Đã cọc';
  if (/giữ|lock/.test(t)) return 'Giữ chỗ';
  return '';
}

/* Chú thích giỏ hàng: xám = LOCK, vàng = CỌC, đỏ = HT TTĐC, trắng = TRỐNG */
function mauMacDinh_(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(hex);
  if (!m) return '';
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  if (r >= 220 && g >= 220 && b <= 60) return 'Đã cọc';
  if (r >= 200 && g <= 50 && b <= 50) return 'Đã cọc';
  if (Math.max(r, g, b) - Math.min(r, g, b) <= 8 && r >= 120 && r <= 190) return 'Giữ chỗ';
  return '';
}

function docGio_(mauMap) {
  const re = /^[AB][12]\.\d{1,2}-\d{2}$/;
  const can = {}, mau = {}, moBan = {};
  const tabs = SpreadsheetApp.openById(GIO_ID).getSheets();
  function tab(gid) {
    const t = tabs.filter(function (x) { return x.getSheetId() === gid; })[0];
    if (!t) throw new Error('Không thấy tab gid ' + gid + ' trong giỏ hàng.');
    return t;
  }
  /* DS_CĂN: danh sách căn mở bán. RỔ HÀNG TỔNG: màu trạng thái */
  tab(1972458574).getDataRange().getDisplayValues().forEach(function (hang) {
    hang.forEach(function (o) { const m = String(o).trim().toUpperCase(); if (re.test(m)) moBan[m] = 1; });
  });
  const sh = tab(1192849291), vung = sh.getDataRange();
  const v = vung.getDisplayValues(), bg = vung.getBackgrounds(), nt = vung.getNotes();
  v.forEach(function (hang, i) {
    hang.forEach(function (o, j) {
      const ma = String(o).trim().toUpperCase();
      if (!re.test(ma) || !moBan[ma]) return;
      const m = String(bg[i][j]).toLowerCase();
      let st = trangThaiTuNote_(nt[i][j]);
      if (m && m !== '#ffffff') {
        mau[m] = mau[m] || { so: 0, vd: ma + ' (' + sh.getName() + ')' };
        mau[m].so++;
        st = st || (mauMap[m] ? chuanTrangThai_(mauMap[m]) : mauMacDinh_(m));
      }
      const cu = can[ma];
      if (!cu || (GIO_HANG_UU_TIEN[st] || 0) > (GIO_HANG_UU_TIEN[cu.st] || 0)) {
        can[ma] = { st: st, noi: sh.getName() + '!' + sh.getRange(i + 1, j + 1).getA1Notation() };
      }
    });
  });
  return { can: can, mau: mau };
}

function dongBoGioHang() {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = ss_();
    let tm = ss.getSheetByName('MauGio');
    if (!tm) {
      tm = ss.insertSheet('MauGio');
      tm.getRange(1, 1, 1, 4).setValues([['Mã màu', 'Trạng thái (Còn / Giữ chỗ / Đã cọc / Đã bán)', 'Số ô', 'Ví dụ']]).setFontWeight('bold');
      tm.setColumnWidths(1, 4, 220);
    }
    const mauMap = {}, dong = {};
    if (tm.getLastRow() > 1) tm.getRange(2, 1, tm.getLastRow() - 1, 2).getValues().forEach(function (r, i) {
      mauMap[String(r[0]).toLowerCase()] = r[1]; dong[String(r[0]).toLowerCase()] = i + 2;
    });

    const gio = docGio_(mauMap);
    Object.keys(gio.mau).forEach(function (m) {
      const r = dong[m] || tm.getLastRow() + 1;
      tm.getRange(r, 1).setValue(m).setBackground(m);
      tm.getRange(r, 3, 1, 2).setValues([[gio.mau[m].so, gio.mau[m].vd]]);
      if (!mauMap[m]) tm.getRange(r, 2).setValue(mauMacDinh_(m));
    });

    const soMa = Object.keys(gio.can).length;
    if (soMa < 50) throw new Error('Chỉ tìm thấy ' + soMa + ' mã căn trong giỏ hàng nên KHÔNG cập nhật. Gửi ảnh giỏ hàng để chỉnh cách đọc.');

    const dem = {};
    Object.keys(gio.can).forEach(function (k) { const t = gio.can[k].st || 'Trống / chưa rõ'; dem[t] = (dem[t] || 0) + 1; });
    Logger.log('Đếm theo giỏ hàng: ' + JSON.stringify(dem));

    const sh = ss.getSheetByName(SH.PRICE), n = sh.getLastRow() - 1;
    sh.getRange(1, 14).setValue('Ghi chú giỏ hàng');
    const ma = sh.getRange(2, 1, n, 1).getValues();
    const cu = sh.getRange(2, 13, n, 2).getValues();
    const luc = Utilities.formatDate(new Date(), TZ, 'dd/MM HH:mm');
    let doi = 0;
    const moi = cu.map(function (r, i) {
      let st = String(r[0] || 'Còn'), note = String(r[1] || '');
      const g = gio.can[String(ma[i][0]).trim()];
      if (g && g.st) {
        if (st !== g.st || note.indexOf('[Giỏ]') !== 0) { note = '[Giỏ] ' + g.st + ' – ' + g.noi + ' – ' + luc; if (st !== g.st) doi++; st = g.st; }
      } else if (g) {
        if (note.indexOf('[Giỏ]') === 0) { st = 'Còn'; note = ''; doi++; }
        if (note.indexOf('[Kiểm tra]') === 0) note = '';
      } else if (st === 'Còn' && !note) {
        note = '[Kiểm tra] Không thấy trong giỏ hàng – ' + luc;
      }
      return [st, note];
    });
    sh.getRange(2, 13, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Còn', 'Giữ chỗ', 'Đã cọc', 'Đã bán'], true).build());
    sh.getRange(2, 13, n, 2).setValues(moi);
    PropertiesService.getScriptProperties().setProperty('GIO_LUC', luc);
    Logger.log('Đọc ' + soMa + ' mã căn, đổi trạng thái ' + doi + ' căn.');
  } finally { lock.releaseLock(); }
}

function ptData(pin) {
  const toi = checkPin_(pin);
  const sh = ss_().getSheetByName(SH.PRICE), n = sh.getLastRow() - 1;
  const c = cfg_(), ck = rate_(c.CK_08, 0.0565);
  let holds = {}; try { holds = holdMap_(); } catch (e) {}
  const can = sh.getRange(2, 1, n, 14).getValues().map(function (r) {
    const ma = String(r[0]).trim(), tt = num_(r[6]), gia = Math.round(Math.round(num_(r[8]) * (1 - ck)) * tt) * 1.1;
    const h = holds[ma];
    return { ma: ma, pn: num_(r[3]), tt: tt, view: String(r[7]), gia: gia, st: String(r[12] || 'Còn'),
      note: [String(r[13] || ''), h ? 'App: ' + (h.sale === toi ? 'bạn' : 'sale khác') + ' (' + h.tt + ')' : ''].filter(String).join(' · ') };
  });
  return out_({ toi: toi, can: can, luc: PropertiesService.getScriptProperties().getProperty('GIO_LUC') || 'chưa đồng bộ' });
}

/* Đối chiếu TB 29, 30, 31/TB-SHQT ngày 05/10/2026: tỷ lệ từng đợt, tên đợt, điều kiện vay */
function suaPTTT_(html) {
  const tyLe = [
    ['"Ký HĐMB (lũy tiến đủ 15%)",15,', '"Ký HĐMB (lũy tiến đủ 15%)",10,'],
    ['"Ký HĐMB (lũy tiến đủ 10%)",10,', '"Ký HĐMB (lũy tiến đủ 10%)",5,'],
    ['a=Math.round(T*pct/100)-out[0].a;', 'a=Math.round(T*(pct+5)/100)-out[0].a;']
  ];
  /* chỉ đổi khi tìm thấy đủ cả ba, để số tiền không bị lệch */
  if (tyLe.every(function (c) { return html.indexOf(c[0]) >= 0; })) {
    tyLe.forEach(function (c) { html = html.split(c[0]).join(c[1]); });
  }
  [['"09":[["Ký HĐ đặt cọc"', '"09":[["Ký thỏa thuận đăng ký"'],
   ['"Ngân hàng giải ngân",50,', '"Ngân hàng giải ngân (7 ngày sau HĐMB)",50,'],
   ['"Ngân hàng giải ngân lần 1"', '"Ngân hàng giải ngân lần 1 (7 ngày sau HĐMB)"'],
   ['"Ngân hàng giải ngân lần 2"', '"Ngân hàng giải ngân lần 2 (7 ngày sau đợt 4)"'],
   ['"Ngân hàng giải ngân lần 3"', '"Ngân hàng giải ngân lần 3 (7 ngày sau đợt 6)"'],
   ['"PTTT 09: khách trả lãi', '"Chỉ áp dụng khách cá nhân, gói lãi cố định tối đa 30 tháng tại MB, CĐT không hỗ trợ phí tất toán trước hạn. PTTT 09: khách trả lãi'],
   ['"PTTT 10: CĐT hỗ trợ lãi', '"Chỉ áp dụng khách cá nhân, gói lãi cố định tối đa 18 tháng, CĐT không hỗ trợ phí tất toán trước hạn. PTTT 10: CĐT hỗ trợ lãi']
  ].forEach(function (c) { html = html.split(c[0]).join(c[1]); });
  return html;
}

function ganThem_(html) {
  html = suaPTTT_(html);
  html = html.replace(/u\.thue=[^;]*;/, function () {
    return 'u.thue=u.pn===3?(u.tt<NG2?14e6:15e6):(u.pn===2?(u.tt<NG1?11e6:13e6):15e6);';
  });
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + ptClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function ptClient_() {
  var HUONG = ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'];
  var TEN = { 'B': 'Bắc', 'ĐB': 'Đông Bắc', 'Đ': 'Đông', 'ĐN': 'Đông Nam', 'N': 'Nam', 'TN': 'Tây Nam', 'T': 'Tây', 'TB': 'Tây Bắc' };
  var SAO = [['Sinh Khí', 'tốt nhất: tài lộc, phát triển'], ['Thiên Y', 'tốt: sức khỏe'], ['Diên Niên', 'tốt: gia đạo, quan hệ'], ['Phục Vị', 'khá: bình yên, ổn định'],
    ['Họa Hại', 'xấu nhẹ: trắc trở'], ['Ngũ Quỷ', 'xấu: thị phi, hao tổn'], ['Lục Sát', 'xấu: bất hòa'], ['Tuyệt Mệnh', 'xấu nhất']];
  var CUNG = {
    1: ['Khảm', 'Đông tứ mệnh', 'ĐN Đ N B T ĐB TB TN'], 2: ['Khôn', 'Tây tứ mệnh', 'ĐB T TB TN Đ ĐN N B'],
    3: ['Chấn', 'Đông tứ mệnh', 'N B ĐN Đ TN TB ĐB T'], 4: ['Tốn', 'Đông tứ mệnh', 'B N Đ ĐN TB TN T ĐB'],
    6: ['Càn', 'Tây tứ mệnh', 'T ĐB TN TB ĐN Đ B N'], 7: ['Đoài', 'Tây tứ mệnh', 'TB TN ĐB T B N ĐN Đ'],
    8: ['Cấn', 'Tây tứ mệnh', 'TN TB T ĐB N B Đ ĐN'], 9: ['Ly', 'Đông tứ mệnh', 'Đ ĐN B N ĐB T TN TB'] };
  var NANG = {
    'B': ['Mát, ít nắng trực tiếp; khoảng giữa tháng 4 đến cuối tháng 8 có nắng chếch từ phía Bắc', 'Đón gió Bắc, Đông Bắc đầu mùa khô'],
    'ĐB': ['Nắng sáng, chiều mát', 'Đón gió Đông Bắc khoảng tháng 11 đến tháng 1'],
    'Đ': ['Nắng trực tiếp buổi sáng, chiều mát', 'Đón gió Đông trong mùa khô'],
    'ĐN': ['Nắng sáng vừa phải', 'Đón gió Đông Nam khoảng tháng 2 đến tháng 4'],
    'N': ['Nắng chếch nhiều hơn khoảng tháng 10 đến tháng 2', 'Đón gió Nam, Đông Nam cuối mùa khô'],
    'TN': ['Nắng chiều gắt, nên có rèm hoặc phim cách nhiệt', 'Đón gió mùa Tây Nam tháng 5 đến tháng 10, dễ tạt mưa'],
    'T': ['Nắng chiều gắt nhất, nên che nắng kỹ', 'Đón gió Tây trong mùa mưa, dễ tạt mưa'],
    'TB': ['Nắng xế chiều, rõ nhất khoảng tháng 4 đến tháng 8', 'Ít đón gió chủ đạo trong năm'] };
  var VT = { 'Đông Bắc': 'ĐB', 'Đông Nam': 'ĐN', 'Tây Nam': 'TN', 'Tây Bắc': 'TB', 'Đông': 'Đ', 'Tây': 'T', 'Nam': 'N', 'Bắc': 'B' };
  var CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
  var CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
  var data = null;
  /* [số căn đầu, số căn cuối, hướng cửa, hướng ban công]: đọc từ mặt bằng tầng 3 đến 29 */
  var MBH = {
    A1: [[1, 6, 'ĐB', 'TN'], [7, 15, 'TN', 'ĐB'], [16, 18, 'ĐB', 'ĐN'], [19, 19, 'ĐB', 'TB']],
    A2: [[1, 5, 'TN', 'ĐB'], [6, 13, 'ĐB', 'TN'], [14, 16, 'TN', 'TB'], [17, 17, 'TN', 'ĐN']],
    B1: [[1, 4, 'ĐB', 'TN'], [5, 10, 'TN', 'ĐB'], [11, 12, 'ĐB', 'TN']],
    B2: [[1, 2, 'ĐB', 'TN'], [3, 9, 'TN', 'ĐB'], [10, 15, 'ĐB', 'TN']] };
  function huongCan(ma) {
    var m = /^([AB][12])\.(\d+)-(\d+)$/.exec(ma);
    if (!m || +m[2] < 3 || +m[2] > 29) return null;
    var r = (MBH[m[1]] || []).filter(function (x) { return +m[3] >= x[0] && +m[3] <= x[1]; })[0];
    return r ? { cua: r[2], bc: r[3] } : null;
  }
  var GOC = 'https:' + '/' + '/drive.google.com/', MB_ID = '1FOadRQBZuZFcmYFhPuSJ1FZoGVJEyACn';
  var MB = GOC + 'drive/folders/' + MB_ID, MB_XEM = GOC + 'embeddedfolderview?id=' + MB_ID + '#grid';
  function $(id) { return document.getElementById(id); }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cung(nam, gioi) {
    var d = nam % 9, k = gioi === 'nam' ? (11 - d) % 9 : (d + 4) % 9;
    if (k === 0) k = 9;
    if (k === 5) k = gioi === 'nam' ? 2 : 8;
    return k;
  }
  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var a = document.createElement('a'); a.href = '#huong'; a.textContent = 'Hướng & Tuổi'; nav.insertBefore(a, nav.children[1]);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-huong';
  var bang = HUONG.map(function (h) { return '<tr><td><b>' + TEN[h] + '</b></td><td>' + NANG[h][0] + '</td><td>' + NANG[h][1] + '</td></tr>'; }).join('');
  sec.innerHTML = '<h2>Tra tuổi khách, chọn hướng, xem căn còn</h2>' +
    '<p class="lead">Theo Bát trạch (quan niệm phong thủy, dùng để tham khảo). Nhập năm sinh âm lịch: khách sinh tháng 1 hoặc đầu tháng 2 dương lịch cần kiểm tra Tết, Lập Xuân.</p>' +
    '<div class="card"><div class="filters">' +
    '<label class="field">Năm sinh âm lịch<input id="pt-nam" type="number" min="1930" max="2015" placeholder="VD: 1990"></label>' +
    '<label class="field">Mã căn<input id="pt-ma" placeholder="VD: B1.21"></label>' +
    '<label class="field">Giới tính<select id="pt-gioi"><option value="nam">Nam</option><option value="nu">Nữ</option></select></label>' +
    '<label class="field">Số phòng ngủ<select id="pt-pn"><option value="">Tất cả</option><option value="2">2PN</option><option value="3">3PN</option><option value="0">Shophouse</option></select></label>' +
    '<label class="field">Mức hợp<select id="pt-hop"><option value="co">Hợp ít nhất 1 hướng</option><option value="2">Hợp cả 2</option><option value="cua">Chỉ hợp cửa</option><option value="bc">Chỉ hợp ban công</option><option value="0">Không hợp</option><option value="">Tất cả</option></select></label>' +
    '<label class="field">Trạng thái<select id="pt-st"><option value="Còn">Chỉ căn còn</option><option value="">Tất cả</option><option value="Giữ chỗ">Giữ chỗ</option><option value="Đã cọc">Đã cọc</option><option value="Đã bán">Đã bán</option></select></label>' +
    '</div><div class="row" style="margin-top:10px"><button class="btn pri" type="button" id="pt-go">Xem hướng hợp</button><button class="btn" type="button" id="pt-tai">Tải lại giỏ hàng</button><span class="note" id="pt-luc"></span></div></div>' +
    '<div class="card" style="margin-top:14px"><h3>Mặt bằng tầng</h3><p class="note">Mở đúng file tầng của căn để xem vị trí, cửa chính và ban công quay hướng nào.</p>' +
    '<div class="row" style="margin:8px 0"><a class="btn pri" href="' + MB + '" target="_blank" rel="noopener">Mở thư mục mặt bằng tầng</a></div>' +
    '<iframe title="Mặt bằng tầng" loading="lazy" style="width:100%;height:360px;border:1px solid #ddd;border-radius:8px;background:#fff" src="' + MB_XEM + '"></iframe></div>' +
    '<div id="pt-kq" style="margin-top:14px"></div>' +
    '<h2 style="margin-top:22px">Nắng và gió theo 8 hướng (khu TP.HCM, tham khảo)</h2>' +
    '<div class="tablewrap"><table><thead><tr><th>Hướng</th><th>Nắng</th><th>Gió</th></tr></thead><tbody>' + bang + '</tbody></table></div>' +
    '<p class="note">Thực tế còn tùy tầng cao, nhà che chắn, giếng trời. Nên đứng tại căn hoặc nhà mẫu để cảm nhận.</p>' +
    '<h2 style="margin-top:22px">Cách xác định hướng</h2><div class="card"><ol class="steps">' +
    '<li>Mở la bàn trên điện thoại, để máy nằm ngang, tránh xa vật kim loại.</li>' +
    '<li>Đứng trong nhà tại cửa chính hoặc ban công, quay mặt ra ngoài.</li>' +
    '<li>Đọc số độ và nhập vào ô dưới. Đo 2–3 lần.</li>' +
    '<li>Trên bản vẽ: tìm mũi tên chỉ Bắc (N). Đông bên phải, Tây bên trái, Nam ở dưới khi mũi tên hướng lên.</li></ol>' +
    '<label class="field" style="max-width:220px;margin-top:8px">Số độ la bàn<input id="pt-do" type="number" min="0" max="360"></label><p id="pt-do-kq" style="margin-top:6px;font-weight:700"></p></div>' +
    '<div class="callout" style="margin-top:14px"><b>Lưu ý khi tư vấn:</b> hướng cửa chính và ban công đọc từ mặt bằng tầng 3–29, tính theo chiều đứng trong nhà nhìn ra. Shophouse tầng trệt và tầng 2 cần kiểm tra riêng. Nên đo lại bằng la bàn trước khi chốt. Block B theo tài liệu dự án: Tây nhìn sông Sài Gòn, Nam nhìn Landmark 81, Đông nhìn Thủ Đức, Bắc nhìn Thuận An.</div>';
  main.appendChild(sec);

  function tai(xong, loi) {
    $('pt-luc').textContent = 'Đang tải…';
    google.script.run.withSuccessHandler(function (r) { data = JSON.parse(r); khoaTen(); $('pt-luc').textContent = 'Giỏ hàng đồng bộ lúc: ' + data.luc; xong && xong(); })
      .withFailureHandler(function (e) { $('pt-luc').textContent = 'Lỗi: ' + e.message; loi && loi(); }).ptData(PINV);
  }
  function ve() {
    var nam = +$('pt-nam').value, box = $('pt-kq'), co = nam >= 1930 && nam <= 2015, sao = {}, h = '';
    if ($('pt-nam').value && !co) h = '<p class="note">Năm sinh cần từ 1930 đến 2015. Đang hiện tất cả căn.</p>';
    if (co) {
      var k = cung(nam, $('pt-gioi').value), c = CUNG[k], ds = c[2].split(' ');
      ds.forEach(function (d, i) { sao[d] = i; });
      h = '<div class="card"><h3>' + CAN[nam % 10] + ' ' + CHI[nam % 12] + ' ' + nam + ' · cung ' + c[0] + ' · ' + c[1] + '</h3><div class="tablewrap" style="margin-top:8px"><table><tbody>' +
        ds.map(function (d, i) { return '<tr><td><span class="pill ' + (i < 4 ? 'ok' : 'no') + '">' + SAO[i][0] + '</span></td><td><b>' + TEN[d] + '</b></td><td>' + SAO[i][1] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    }
    if (!data) { box.innerHTML = h; return; }
    var pn = $('pt-pn').value, st = $('pt-st').value, ma = $('pt-ma').value.trim().toUpperCase(), muc = $('pt-hop').value;
    var NHAN = { '2': 'Hợp cả 2', 'cua': 'Hợp cửa', 'bc': 'Hợp ban công', '0': 'Không hợp', 'kt': 'Cần kiểm tra' };
    var THU = { '2': 0, 'cua': 1, 'bc': 2, '0': 3, 'kt': 4 };
    var ls = data.can.filter(function (u) { return (pn === '' || u.pn === +pn) && (!st || u.st === st) && (!ma || u.ma.indexOf(ma) >= 0); }).map(function (u) {
      var d = huongCan(u.ma), m = '', diem = 99;
      if (co) {
        if (!d) m = 'kt';
        else { var c1 = sao[d.cua] < 4, c2 = sao[d.bc] < 4; m = c1 && c2 ? '2' : c1 ? 'cua' : c2 ? 'bc' : '0'; diem = sao[d.cua] + sao[d.bc]; }
      }
      return { u: u, d: d, m: m, diem: diem };
    }).filter(function (x) { return !co || !muc || (muc === 'co' ? x.m === '2' || x.m === 'cua' || x.m === 'bc' : x.m === muc); })
      .sort(function (x, y) { return (co ? THU[x.m] - THU[y.m] || x.diem - y.diem : 0) || x.u.gia - y.u.gia; });
    function o(h2) { return '<b>' + TEN[h2] + '</b>' + (co ? '<div><span class="pill ' + (sao[h2] < 4 ? 'ok' : 'no') + '">' + SAO[sao[h2]][0] + '</span></div>' : ''); }
    h += '<p class="note" style="margin:10px 0">' + ls.length + ' căn' + (ls.length > 150 ? ' (hiện 150 căn đầu, gõ mã căn hoặc lọc để thu hẹp)' : '') + '</p><div class="tablewrap"><table><thead><tr><th>Mã căn</th><th>PN · m²</th><th>Cửa chính</th><th>Ban công</th>' + (co ? '<th>Mức hợp</th>' : '') + '<th>Nắng · gió ở ban công</th><th>Mặt bằng</th><th class="r">Giá 08 có VAT</th><th>Trạng thái · ghi chú</th></tr></thead><tbody>' +
      ls.slice(0, 150).map(function (x) { var u = x.u, d = x.d, tang = (u.ma.split('.')[1] || '').split('-')[0];
        return '<tr data-pt="' + es(u.ma) + '"><td><b>' + es(u.ma) + '</b><div class="src">View: ' + es(u.view) + '</div></td><td>' + (u.pn || 'SH') + ' · ' + u.tt + '</td><td>' + (d ? o(d.cua) : 'Cần kiểm tra') + '</td><td>' + (d ? o(d.bc) : 'Cần kiểm tra') + '</td>' +
        (co ? '<td><b>' + NHAN[x.m] + '</b></td>' : '') + '<td><div class="src">' + (d ? NANG[d.bc][0] + '. ' + NANG[d.bc][1] + '.' : '') + '</div></td><td><a href="' + MB + '" target="_blank" rel="noopener">Tầng ' + es(tang) + '</a></td><td class="r num">' + (u.gia / 1e9).toFixed(2) + ' tỷ</td><td><b>' + es(u.st) + '</b><div class="src">' + es(u.note) + '</div></td></tr>'; }).join('') + '</tbody></table></div>';
    box.innerHTML = h;
    var theo = {}; data.can.forEach(function (u) { theo[u.ma] = u; });
    box.querySelectorAll('tr[data-pt]').forEach(function (tr) { toMau(tr, theo[tr.getAttribute('data-pt')]); });
  }
  a.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    a.setAttribute('aria-current', 'page');
    if (data) ve(); else tai(ve);
  });
  ['pt-nam', 'pt-ma'].forEach(function (i) { $(i).addEventListener('input', ve); });
  ['pt-gioi', 'pt-pn', 'pt-st', 'pt-hop'].forEach(function (i) { $(i).addEventListener('change', ve); });
  $('pt-go').onclick = function () { if (data) ve(); else tai(ve); };
  $('pt-tai').onclick = function () { tai(ve); };
  $('pt-do').oninput = function () { var v = this.value; $('pt-do-kq').textContent = v === '' ? '' : 'Hướng ' + TEN[HUONG[Math.round((((+v % 360) + 360) % 360) / 45) % 8]]; };
  var MAU = { 'Giữ chỗ': '#cfcfcf', 'Đã cọc': '#ffe94d', 'Đã bán': '#f4a6a0', 'Kiểm tra': '#ffd3a1' };
  function toMau(o, u) {
    if (!u) return;
    var c = MAU[u.note.indexOf('[Kiểm tra]') === 0 ? 'Kiểm tra' : u.st];
    if (!c) return;
    (o.cells ? Array.prototype.slice.call(o.cells) : [o]).forEach(function (x) {
      x.style.setProperty('background', c, 'important'); x.style.setProperty('color', '#1c1c1c', 'important');
    });
  }
  function ghiChuChiTiet() {
    var ten = document.querySelector('#detail .unitcode');
    if (!ten) return;
    var hang = ten.closest('.row');
    if (!hang || hang.querySelector('.pt-ct')) return;
    var u = data.can.filter(function (x) { return x.ma === ten.textContent.trim(); })[0];
    if (!u) return;
    var kt = u.note.indexOf('[Kiểm tra]') === 0;
    var p = document.createElement('span');
    p.className = 'pill pt-ct ' + (kt || u.st !== 'Còn' ? 'warn' : 'ok');
    p.textContent = 'Giỏ hàng: ' + (kt ? 'cần kiểm tra' : u.st);
    toMau(p, u);
    hang.appendChild(p);
    var d = document.createElement('div'); d.className = 'src'; d.style.cssText = 'width:100%;text-align:right';
    d.textContent = u.note || 'Đồng bộ lúc ' + data.luc;
    hang.appendChild(d);
  }
  function huongChiTiet() {
    var ten = document.querySelector('#detail .unitcode'), dl = document.querySelector('#detail dl.kv');
    if (!ten || !dl || dl.querySelector('.pt-hg')) return;
    var d = huongCan(ten.textContent.trim());
    [['Cửa chính', d ? TEN[d.cua] : 'Cần kiểm tra'], ['Ban công', d ? TEN[d.bc] : 'Cần kiểm tra']].forEach(function (x) {
      var t = document.createElement('dt'); t.className = 'pt-hg'; t.textContent = x[0];
      var v = document.createElement('dd'); v.textContent = x[1]; dl.appendChild(t); dl.appendChild(v);
    });
  }
  function ghiChu() {
    huongChiTiet();
    if (!data) return;
    ghiChuChiTiet();
    var m = {}, ds = {}; data.can.forEach(function (u) { ds[u.ma] = u; if (u.note) m[u.ma] = u.note; });
    document.querySelectorAll('tr[data-ma]').forEach(function (tr) {
      toMau(tr, ds[tr.getAttribute('data-ma')]);
      var t = m[tr.getAttribute('data-ma')];
      if (!t || !tr.cells[0] || tr.querySelector('.pt-note')) return;
      var d = document.createElement('div'); d.className = 'src pt-note'; d.textContent = t; tr.cells[0].appendChild(d);
    });
  }
  new MutationObserver(ghiChu).observe(main, { childList: true, subtree: true });
  var dangTai = false;
  var hen = setInterval(function () {
    var cong = $('gate');
    if (data) { clearInterval(hen); return; }
    if (dangTai || (cong && !cong.hidden)) return;
    dangTai = true;
    tai(function () { ghiChu(); khoaTen(); }, function () { clearInterval(hen); });
  }, 2000);
  function khoaTen() {
    var o = $('p-sale');
    if (!o || !data || !data.toi) return;
    o.value = data.toi; o.readOnly = true;
    o.dispatchEvent(new Event('change', { bubbles: true }));
    if ($('pt-doi')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'pt-doi'; b.className = 'btn'; b.textContent = 'Đăng xuất';
    b.onclick = function () { try { localStorage.removeItem('nsk-pin'); localStorage.removeItem('nsk-hub'); } catch (e) {} PINV = ''; location.reload(); };
    o.parentNode.appendChild(b);
  }
  if (window.enhanceSelects) window.enhanceSelects();
}