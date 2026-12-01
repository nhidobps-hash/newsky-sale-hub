/**
 * GIỎ HÀNG MA TRẬN: tầng theo hàng, số căn theo cột
 * 1) Tạo file script mới tên MaTran.gs, dán toàn bộ file này.
 * 2) Code.gs, trong doGet, bọc thêm maTran_( ... ):
 *      html = maTran_(hocMatBang_(luyenGoi_(kichBanGoi_(tienIch_(ganThem_(html))))));
 * 3) Lưu, rồi Triển khai → Quản lý triển khai → Sửa → Phiên bản mới.
 */
function maTran_(html) {
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + maTranClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function maTranClient_() {
  var ds = null, vat = 0.1, luc = '', chon = '', dangTai = false, nhanh = 'B1';
  function $(id) { return document.getElementById(id); }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dt(nhan, n) { var v = parseFloat(String(n).replace(',', '.')); return v > 0 ? nhan + ' ' + v.toFixed(2).replace('.', ',') + ' m²' : nhan + ' ?'; }
  function hai(n) { return (n < 10 ? '0' : '') + n; }
  function ty(n) { return n > 0 ? (n / 1e9).toFixed(2).replace('.', ',') : '?'; }
  function kieu(st) {
    if (st === 'Còn') return ['#2e9e4f', '#ffffff'];
    if (/cọc|coc/i.test(st)) return ['#d93025', '#ffffff'];
    if (/giữ|chờ/i.test(st)) return ['#ffc107', '#3d2e00'];
    return ['#cfcfcf', '#555555'];
  }
  function loaiPN(pn) { return pn > 0 ? pn + 'PN' : 'SH'; }

  var MB = [
    ['A1', '#e6d3bd', { A1: [4, 5], A2: [7, 8], B2: [11, 12] }],
    ['A2', '#f9c9d4', { A1: [10, 11], B1: [2, 3, 6, 8, 9, 12], B2: [1, 4, 5, 7, 8] }],
    ['A2a', '#d4efe9', { A1: [19], A2: [17] }],
    ['A3', '#fbc4b8', { A1: [1] }],
    ['B1', '#c5e0a5', { A1: [2, 3, 8, 9, 12, 13, 14], A2: [1, 2, 3, 4, 9, 10, 11, 12], B2: [13, 14] }],
    ['B2', '#b0d0dc', { A2: [5, 6], B1: [4, 5] }],
    ['B3', '#4fd6cf', { A1: [17], A2: [15] }],
    ['B4', '#ee8cf0', { A1: [18], A2: [16] }],
    ['B5', '#f2ef4a', { A1: [16], A2: [14] }],
    ['B6', '#fcd5b0', { B1: [10, 11], B2: [2, 3] }],
    ['B7', '#cbb5da', { B1: [1, 7], B2: [6, 15] }],
    ['B8', '#8fb8ee', { B2: [10] }],
    ['C1', '#ea7a68', { A1: [6, 7, 15], A2: [13] }],
    ['C2', '#b8dbb5', { B2: [9] }]
  ];
  var loaiMap = {};
  MB.forEach(function (m) {
    Object.keys(m[2]).forEach(function (nh) {
      m[2][nh].forEach(function (s) { loaiMap[nh + '-' + s] = m; });
    });
  });

  var HV_CAN = {'A1-06': 'TN - TB', 'A1-07': 'TB - ĐB', 'A1-14': 'Đông Bắc', 'A1-16': 'Đông Nam', 'A1-18': 'Đông Nam', 'A2-05': 'ĐB - ĐN', 'A2-06': 'TN - ĐN', 'A2-13': 'TN - TB', 'A2-14': 'Tây Bắc', 'A2-15': 'Tây Bắc', 'A2-16': 'Tây Bắc', 'A2.1-05': 'Tây Nam', 'A2.1-06': 'Tây Nam', 'B1-01': 'TN - ĐN', 'B1-02': 'Tây Nam', 'B1-03': 'Tây Nam', 'B1-04': 'TN - TB', 'B1-05': 'TB - ĐB', 'B1-06': 'Đông Bắc', 'B1-07': 'TB - ĐB', 'B1-08': 'Đông Bắc', 'B1-09': 'Đông Bắc', 'B1-10': 'Đông Bắc', 'B1-11': 'Tây Nam', 'B1-12': 'Tây Nam', 'B1.1-01': 'Tây Nam', 'B1.1-02': 'Tây Nam', 'B1.1-03': 'Tây Nam', 'B1.1-04': 'TN - TB', 'B1.1-05': 'ĐB - TB', 'B1.1-06': 'Đông Bắc', 'B2-01': 'Tây Nam', 'B2-02': 'Tây Nam', 'B2-03': 'Đông Bắc', 'B2-04': 'Đông Bắc', 'B2-05': 'Đông Bắc', 'B2-06': 'ĐB - ĐN', 'B2-07': 'Đông Bắc', 'B2-08': 'Đông Bắc', 'B2-09': 'ĐB - ĐN', 'B2-10': 'TN - ĐN', 'B2-11': 'Tây Nam', 'B2-12': 'Tây Nam', 'B2-13': 'Tây Nam', 'B2-14': 'Tây Nam', 'B2-15': 'TN - TB', 'B2.1-15': 'Đông Bắc', 'B2.1-18': 'TN - ĐN', 'B2.1-19': 'Tây Nam', 'B2.1-20': 'Tây Nam', 'B2.1-21': 'Tây Nam', 'B2.1-22': 'TN - TB'};
  var TT_HUONG = { 'TN': 'Tây Nam', 'TB': 'Tây Bắc', 'ĐB': 'Đông Bắc', 'ĐN': 'Đông Nam' };
  var NHAN_A = { 'Đông Bắc': 'sông Sài Gòn', 'Tây Bắc': 'sông Sài Gòn, Quận 12 (cũ), Gò Vấp (cũ)', 'Tây Nam': 'Landmark 81, trung tâm TP.HCM' };
  var NHAN_B = { 'Đông Bắc': 'Dĩ An, Thuận An (cũ)', 'Đông Nam': 'TP. Thủ Đức (cũ)', 'Tây Nam': 'Landmark 81, trung tâm TP.HCM' };
  function huongCua(u) {
    var s = HV_CAN[u.tang === 1 ? u.ma : u.nhanh + '-' + hai(u.so)];
    if (!s) return '';
    var hs = s.split(' - ').map(function (t) { return TT_HUONG[t] || t; });
    var nhan = u.nhanh.charAt(0) === 'A' ? NHAN_A : NHAN_B, ds = [];
    hs.forEach(function (h) { if (h === 'Đông Nam' && u.nhanh === 'B1') return; if (nhan[h] && ds.indexOf(nhan[h]) < 0) ds.push(nhan[h]); });
    if (ds.indexOf(NHAN_A['Tây Bắc']) >= 0 && u.nhanh.charAt(0) === 'A') ds = ds.filter(function (x) { return x !== 'sông Sài Gòn'; });
    return hs.join(' - ') + (ds.length ? ' (nhìn ' + ds.join(', ') + ')' : '');
  }
  var HUONG_NHANH = { A1: 'Sông Sài Gòn', A2: 'Landmark 81 · sông Sài Gòn', B1: 'Dĩ An · Landmark 81', B2: 'Dĩ An · Landmark 81 · Thủ Đức' };
  var SHL = ['SH', '#d8d8d8'];
  function loaiCan(u) { return u.tang === 1 ? SHL : loaiMap[u.nhanh + '-' + u.so]; }

  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var tab = document.createElement('a'); tab.href = '#ma-tran'; tab.textContent = 'Ma trận'; nav.insertBefore(tab, nav.children[1] || null);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-ma-tran';
  sec.innerHTML = '<h2>Giỏ hàng ma trận</h2><div id="mt-nh" style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"></div><div class="card"><div class="filters">' +
    '<label class="field" for="mt-mau">Tô màu theo<select id="mt-mau"><option value="mb" selected>Mặt bằng</option><option value="tt">Trạng thái</option></select></label>' +
    '<label class="field" for="mt-pt">Giá theo<select id="mt-pt"><option value="10">PTTT 10</option><option value="9">PTTT 09</option><option value="8">PTTT 08</option></select></label>' +
    '<label class="field" for="mt-pn">Phòng ngủ<select id="mt-pn"><option value="">Tất cả</option><option value="2">2PN</option><option value="3">3PN</option><option value="0">Shophouse</option></select></label>' +
    '<label class="field" for="mt-max">Giá tối đa có VAT (tỷ)<input id="mt-max" type="number" step="0.1" min="0"></label></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn pri" type="button" id="mt-tai">Tải lại giỏ</button><span class="note" id="mt-st"></span></div></div>' +
    '<p class="note" style="margin:10px 0">Ô mờ: không khớp bộ lọc. Dấu gạch: không có trong bảng giá. Số trong ô là giá có VAT (tỷ). TT: diện tích tim tường. LL: diện tích thông thủy.</p>' +
    '<div class="note" id="mt-ctm" style="margin:0 0 10px;line-height:1.8"></div>' +
    '<div class="callout" id="mt-ct">Bấm vào một căn để xem chi tiết.</div><div id="mt-bang" style="overflow:auto;max-height:75vh;margin-top:10px"></div>';
  main.appendChild(sec);

  function gia(u) { return u.p[$('mt-pt').value] * (1 + vat); }
  function khop(u) {
    var pn = $('mt-pn').value, mx = +$('mt-max').value;
    return (pn === '' || u.pn === +pn) && (!(mx > 0) || (gia(u) > 0 && gia(u) <= mx * 1e9));
  }
  function chiTiet() {
    var u = ds && ds.filter(function (x) { return x.ma === chon; })[0];
    if (!u) { $('mt-ct').textContent = 'Bấm vào một căn để xem chi tiết.'; return; }
    var lo = loaiCan(u);
    $('mt-ct').textContent = u.ma + ' · ' + u.st + ' · loại ' + (lo ? lo[0] : 'chưa rõ') + ' · ' + loaiPN(u.pn) + ' · thông thủy ' + u.tt + ' m², tim tường ' + u.tim + ' m² · hướng nhìn: ' + (huongCua(u) || u.view || 'chưa ghi') +
      ' · giá có VAT: PTTT 08 ' + ty(u.p['8'] * (1 + vat)) + ' tỷ, PTTT 09 ' + ty(u.p['9'] * (1 + vat)) + ' tỷ, PTTT 10 ' + ty(u.p['10'] * (1 + vat)) + ' tỷ. Chưa gồm phí bảo trì.';
  }
  function ve() {
    if (!ds) return;
    var n = nhanh, o = {}, tang = [], cot = [], con = 0, hop = 0, tong = 0, th = {};
    var mb = $('mt-mau').value === 'mb';
    ds.forEach(function (u) {
      th[u.nhanh] = th[u.nhanh] || [0, 0];
      th[u.nhanh][1]++;
      if (u.st === 'Còn') th[u.nhanh][0]++;
      if (u.nhanh !== n) return;
      o[u.tang + '-' + u.so] = u; tong++;
      if (tang.indexOf(u.tang) < 0) tang.push(u.tang);
      if (cot.indexOf(u.so) < 0) cot.push(u.so);
      if (u.st === 'Còn') { con++; if (khop(u)) hop++; }
    });
    tang.sort(function (a, b) { return b - a; }); cot.sort(function (a, b) { return a - b; });
    $('mt-st').textContent = 'Nhánh ' + n + ': còn ' + con + '/' + tong + ' căn, khớp bộ lọc ' + hop + '. Tải lúc ' + luc + '.';
    $('mt-nh').innerHTML = ['A1', 'A2', 'B1', 'B2'].map(function (b) {
      var t = th[b] || [0, 0], on = b === n;
      return '<button type="button" data-nh="' + b + '" style="cursor:pointer;padding:8px 16px;border-radius:8px;font:inherit;font-size:14px;line-height:1.35;text-align:center;border:2px solid ' + (on ? '#1a1a1a' : '#d0d0d0') + ';background:' + (on ? '#1a1a1a' : '#fff') + ';color:' + (on ? '#fff' : '#1a1a1a') + '"><b>Nhánh ' + b + '</b><br><span style="font-size:12px">còn ' + t[0] + '/' + t[1] + '</span><br><span style="font-size:11px;opacity:.85">' + HUONG_NHANH[b] + '</span></button>';
    }).join('');
    var chip = function (c, t) { return '<span style="display:inline-block;margin-right:10px;white-space:nowrap"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px;background:' + c + '"></i>' + t + '</span>'; };
    $('mt-ctm').innerHTML = mb
      ? '<b>Màu nền theo loại căn:</b> ' + MB.map(function (m) { return chip(m[1], m[0]); }).join('') + chip('#d8d8d8', 'SH (tầng 1)') + '<br><b>Nhãn trạng thái ở cuối ô:</b> ' + chip('#2e9e4f', 'Trống') + chip('#ffc107', 'Giữ hoặc chờ') + chip('#d93025', 'Đã cọc') + chip('#cfcfcf', 'Khác')
      : '<b>Màu nền theo trạng thái:</b> ' + chip('#2e9e4f', 'Trống') + chip('#ffc107', 'Giữ hoặc chờ') + chip('#d93025', 'Đã cọc') + chip('#cfcfcf', 'Khác');
    if (!tong) { $('mt-bang').textContent = 'Không có căn nào của nhánh này trong bảng giá.'; return; }
    var dau = 'position:sticky;background:#fff;color:#111;padding:4px 6px;font-size:12px;';
    var h = '<table style="border-collapse:separate;border-spacing:2px;width:auto"><thead><tr><th style="' + dau + 'top:0;left:0;z-index:3">Tầng</th>' +
      cot.map(function (c) { return '<th style="' + dau + 'top:0;z-index:2;text-align:center">' + hai(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    tang.forEach(function (t) {
      h += '<tr><th style="' + dau + 'left:0;z-index:1">' + t + '</th>' + cot.map(function (c) {
        var u = o[t + '-' + c];
        if (!u) return '<td style="text-align:center;padding:2px;color:#999">–</td>';
        var k = kieu(u.st), mo = khop(u) ? '' : 'opacity:.25;', lo = loaiCan(u);
        var nen = mb ? (lo ? lo[1] : '#ececec') : k[0];
        var chu = mb ? '#1a1a1a' : k[1];
        var d3 = mb ? (lo ? lo[0] : '?') + ' · ' + loaiPN(u.pn) : (u.st === 'Còn' ? 'Trống · ' + loaiPN(u.pn) : es(u.st));
        var the = mb ? '<span style="display:block;margin-top:2px;border-radius:3px;padding:1px 0;font-weight:700;background:' + k[0] + ';color:' + k[1] + '">' + (u.st === 'Còn' ? 'Trống' : es(u.st)) + '</span>' : '';
        return '<td style="padding:0"><button type="button" data-ma="' + es(u.ma) + '" title="' + es(u.ma + ' ' + u.st) + '" style="' + mo + 'min-width:84px;width:100%;padding:5px 3px;white-space:nowrap;cursor:pointer;border:' + (u.ma === chon ? '3px solid #1a1a1a' : '1px solid transparent') + ';border-radius:4px;background:' + nen + ';color:' + chu + ';font:inherit;font-size:12px;line-height:1.35"><span style="display:block;font-size:14px;font-weight:700;white-space:nowrap">' + es(u.ma) + '</span>' + ty(gia(u)) + '<br>' + dt('TT', u.tim) + '<br>' + dt('LL', u.tt) + '<br>' + d3 + the + '</button></td>';
      }).join('') + '</tr>';
    });
    var x = $('mt-bang').scrollLeft, y = $('mt-bang').scrollTop;
    $('mt-bang').innerHTML = h + '</tbody></table>';
    $('mt-bang').scrollLeft = x; $('mt-bang').scrollTop = y;
  }
  function tai() {
    if (dangTai) return;
    dangTai = true; $('mt-st').textContent = 'Đang tải giỏ hàng…';
    call('getData').then(function (d) {
      dangTai = false;
      vat = +d.cfg.VAT || 0.1; ds = [];
      d.units.forEach(function (r) {
        var m = /^([AB][12])\.(\d+)-(\d+)$/.exec(String(r[0]).trim());
        if (!m) return;
        ds.push({ ma: m[0], nhanh: m[1], tang: +m[2], so: +m[3], pn: +r[3], tim: r[5], tt: r[6], view: r[7], p: { '8': +r[8], '9': +r[9], '10': +r[10] }, st: String(r[11] || 'Còn').trim() });
      });
      var h = new Date(); luc = hai(h.getHours()) + ':' + hai(h.getMinutes());
      ve(); chiTiet();
    }).catch(function (e) { dangTai = false; $('mt-st').textContent = 'Chưa tải được: ' + String(e && e.message || e).replace(/^Error:\s*/, '') + (ds ? ' Bảng đang hiện là dữ liệu lúc ' + luc + '.' : ''); });
  }
  ['mt-mau', 'mt-pt', 'mt-pn'].forEach(function (i) { $(i).addEventListener('change', ve); });
  $('mt-nh').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-nh]'); if (!b) return;
    nhanh = b.getAttribute('data-nh'); chon = ''; ve(); chiTiet(); $('mt-bang').scrollTop = 0;
  });
  $('mt-max').addEventListener('input', ve);
  $('mt-tai').onclick = tai;
  $('mt-bang').addEventListener('click', function (e) { var b = e.target.closest('button[data-ma]'); if (!b) return; chon = b.getAttribute('data-ma'); ve(); chiTiet(); });
  tab.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    tab.setAttribute('aria-current', 'page'); tai(); window.scrollTo(0, 0);
  });
  if (window.enhanceSelects) window.enhanceSelects();
}