/**
 * HỌC MẶT BẰNG: tab xem mặt bằng từng tầng, tra căn và đố nhanh
 * Cần có TienIch.gs (dùng hàm tiMatBang để lấy ảnh từ thư mục Drive).
 * 1) Tạo file script mới tên HocMatBang.gs, dán toàn bộ file này.
 * 2) Code.gs, trong doGet, bọc thêm hocMatBang_( ... ):
 *      html = hocMatBang_(luyenGoi_(kichBanGoi_(tienIch_(ganThem_(html)))));
 * 3) Lưu, rồi Triển khai → Quản lý triển khai → Sửa → Phiên bản mới.
 * Số liệu đọc từ bộ mặt bằng tầng đề ngày 12/2025. Có bản vẽ mới thì sửa tại đây.
 */
function hocMatBang_(html) {
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + hocMatBangClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function hocMatBangClient_() {
  /* Loại căn: [tim tường (TT), lọt lòng (LL), các căn ở tầng điển hình] */
  var LOAI = {
    'A1': ['47', '42', 'A1:4,5 A2:7,8 B2:11,12'],
    'A2': ['55', '50', 'A1:10,11 B1:2,3,6,8,9,12 B2:1,4,5,7,8'],
    'A2a': ['55', '49 đến 50', 'A1:19 A2:17'],
    'A3': ['58', '52', 'A1:1'],
    'B1': ['65,5', '59,5', 'A1:2,3,8,9,12,13,14 A2:1,2,3,4,9,10,11,12 B2:13,14'],
    'B2': ['75', '67', 'A2:5,6 B1:4,5'],
    'B3': ['73', '66 đến 67', 'A1:17 A2:15'],
    'B4': ['73 đến 74', '66 đến 68', 'A1:18 A2:16'],
    'B5': ['72,5 đến 73', '66', 'A1:16 A2:14'],
    'B6': ['75', '68', 'B1:10,11 B2:2,3'],
    'B7': ['78', '70', 'B1:1,7 B2:6,15'],
    'B8': ['80,5', '72', 'B2:10'],
    'C1': ['98,5', '89', 'A1:6,7,15 A2:13'],
    'C2': ['95', '86', 'B2:9']
  };
  /* Màu trên bản vẽ: [loại, tên màu, mã màu, TT, LL] theo các tầng 3 đến 29 */
  var MAU = [
    ['A1', 'Be', '#e8d5bd', '47,22 đến 47,37', '41,83 đến 42,28'],
    ['A2', 'Hồng nhạt', '#f9cbd4', '54,76 đến 55,17', '49,39 đến 50,23'],
    ['A2a', 'Xanh ngọc rất nhạt', '#cdebe8', '54,69 đến 55,14', '49,07 đến 49,81'],
    ['A3', 'Hồng cam', '#fbcabc', '57,78', '52,36'],
    ['B1', 'Xanh lá nhạt', '#c3e0ad', '65,54 đến 66,16', '59,13 đến 59,62'],
    ['B2', 'Xanh da trời nhạt', '#b0d5df', '74,68 đến 74,82', '66,65 đến 67,06'],
    ['B3', 'Xanh ngọc đậm', '#66d9d9', '72,77 đến 73,31', '65,83 đến 67,00'],
    ['B4', 'Hồng tím', '#f3a3ec', '72,65 đến 73,85', '66,19 đến 67,71'],
    ['B5', 'Vàng', '#f6ee66', '72,47 đến 73,80', '65,64 đến 66,11'],
    ['B6', 'Cam nhạt', '#fedcbb', '74,86', '67,92 đến 68,10'],
    ['B7', 'Tím nhạt', '#d4bedd', '77,81 đến 77,83', '69,99 đến 70,39'],
    ['B8', 'Xanh dương', '#9fc9ec', '80,47', '71,80 đến 72,09'],
    ['C1', 'Đỏ cam', '#ec8073', '98,48 đến 98,94', '88,07 đến 89,36'],
    ['C2', 'Xanh bạc hà', '#cde8c9', '94,70', '85,42 đến 85,89']
  ];
  var HUONG = {
    A1: [[1, 6, 'Đông Bắc', 'Tây Nam'], [7, 15, 'Tây Nam', 'Đông Bắc'], [16, 18, 'Đông Bắc', 'Đông Nam'], [19, 19, 'Đông Bắc', 'Tây Bắc']],
    A2: [[1, 5, 'Tây Nam', 'Đông Bắc'], [6, 13, 'Đông Bắc', 'Tây Nam'], [14, 16, 'Tây Nam', 'Tây Bắc'], [17, 17, 'Tây Nam', 'Đông Nam']],
    B1: [[1, 4, 'Đông Bắc', 'Tây Nam'], [5, 10, 'Tây Nam', 'Đông Bắc'], [11, 12, 'Đông Bắc', 'Tây Nam']],
    B2: [[1, 2, 'Đông Bắc', 'Tây Nam'], [3, 9, 'Tây Nam', 'Đông Bắc'], [10, 15, 'Đông Bắc', 'Tây Nam']]
  };
  var HOI = { A1: [6, 7, 15], A2: [5, 6, 13], B1: [4, 5, 7], B2: [6, 9, 10] };
  var THANG = { A1: [1, 16], A2: [1, 14], B1: [6, 12], B2: [1, 7] };
  var SO = { A1: 19, A2: 17, B1: 12, B2: 15 };
  var TANG = [
    [[2], 'A: văn phòng, nhà trẻ, sinh hoạt cộng đồng, căn 01 đến 07. B: căn 01 đến 22, sinh hoạt cộng đồng. Bản vẽ ghi Căn hộ, nhiều căn có cầu thang bên trong: hỏi quản lý loại hình trước khi tư vấn.'],
    [[3], 'A: hồ bơi, hồ trẻ em, gym, nhà trẻ, văn phòng. B: căn hộ, nhiều căn có sân vườn, B1 không có căn 05 đến 07. B1-10 và B2-03 ghi sân vườn 17,75 m².'],
    [[4], 'A: văn phòng, phòng giải trí, sinh hoạt cộng đồng, A2 căn 01 đến 14. B: đủ căn. A2-05 và B1-05 ghi sân vườn 93,35 m².'],
    [[5, 6, 7, 8, 9], 'A1 chỉ có căn 13 đến 19, phần còn lại là văn phòng. A2 và block B đủ căn.'],
    [[10], 'A1 chỉ có căn 13 đến 19, bên cạnh là sân ngoài trời. A2 và block B đủ căn.'],
    [[11], 'A1 chỉ có căn 13 đến 19. A2 và block B đủ căn.'],
    [[12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 29], 'Tầng điển hình: A1 căn 01 đến 19, A2 căn 01 đến 17, B1 căn 01 đến 12, B2 căn 01 đến 15.'],
    [[19], 'Có khu sinh hoạt ngoài trời. A1 căn 01 đến 16, A2 căn 01 đến 03 và 06 đến 14, B1 không có căn 05 và 06, B2 đủ.'],
    [[20], 'A1 căn 01 đến 16, A2 căn 01 đến 03 và 06 đến 14, B1 không có căn 05 và 06, B2 đủ.']
  ];
  function $(id) { return document.getElementById(id); }
  function hai(n) { return (n < 10 ? '0' : '') + n; }
  function ma(n, so) { return n + '-' + hai(so); }
  function loaiCua(n, so) {
    for (var k in LOAI) {
      var p = LOAI[k][2].split(' ');
      for (var i = 0; i < p.length; i++) { var a = p[i].split(':'); if (a[0] === n && a[1].split(',').indexOf(String(so)) >= 0) return k; }
    }
    return '';
  }
  function huong(n, so) { return HUONG[n].filter(function (x) { return so >= x[0] && so <= x[1]; })[0]; }
  function tron(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bat(a) { return a[Math.floor(Math.random() * a.length)]; }

  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var tab = document.createElement('a'); tab.href = '#hoc-mat-bang'; tab.textContent = 'Học mặt bằng'; nav.appendChild(tab);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-hoc-mat-bang';
  var tuyChon = '';
  for (var t = 2; t <= 29; t++) tuyChon += '<option value="' + t + '"' + (t === 12 ? ' selected' : '') + '>Tầng ' + t + '</option>';
  sec.innerHTML = '<h2>Học mặt bằng tầng</h2>' +
    '<p class="lead">Mép trên bản vẽ là Đông Bắc, dưới Tây Nam, phải Đông Nam, trái Tây Bắc. TT là diện tích tim tường, LL là lọt lòng (thông thủy).</p>' +
    '<div class="card"><div class="filters"><label class="field" for="hm-block">Block<select id="hm-block"><option value="A">Block A</option><option value="B">Block B</option></select></label>' +
    '<label class="field" for="hm-tang">Tầng<select id="hm-tang">' + tuyChon + '</select></label></div>' +
    '<div class="callout" id="hm-ghi" style="margin-top:10px"></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn pri" type="button" id="hm-xem">Xem mặt bằng</button><button class="btn" type="button" id="hm-to">Phóng to / thu nhỏ</button><span class="note" id="hm-st"></span></div>' +
    '<div style="overflow:auto;max-height:80vh;margin-top:10px"><img id="hm-anh" alt="Mặt bằng tầng" style="display:none;width:100%;max-width:none;background:#fff"></div></div>' +
    '<div class="card" style="margin-top:14px"><h3>Diện tích theo màu căn (m²)</h3><div class="tablewrap" style="overflow-x:auto;margin-top:8px"><table><thead><tr><th>Màu</th><th>Loại</th><th>TT</th><th>LL</th><th>Vị trí ở tầng điển hình</th></tr></thead><tbody>' +
    MAU.map(function (m) {
      var vt = LOAI[m[0]][2].split(' ').map(function (p) { var a = p.split(':'); return a[0] + ': ' + a[1].split(',').map(function (x) { return hai(+x); }).join(', '); }).join(' · ');
      return '<tr><td><span style="display:inline-block;width:16px;height:16px;border:1px solid #555;vertical-align:middle;margin-right:6px;background:' + m[2] + '"></span>' + m[1] + '</td><td><b>' + m[0] + '</b></td><td>' + m[3] + '</td><td>' + m[4] + '</td><td>' + vt + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="note">Màu trong bảng gần giống bản vẽ, nhìn mã loại để chắc chắn. Chưa gồm căn tầng 2. Diện tích từng căn xem trên bản vẽ hoặc tab Tra căn.</p></div>' +
    '<div class="card" style="margin-top:14px"><h3>Tra nhanh một căn (tầng điển hình 12 đến 18, 21 đến 29)</h3><div class="filters" style="margin-top:8px">' +
    '<label class="field" for="hm-nhanh">Nhánh<select id="hm-nhanh"><option>A1</option><option>A2</option><option>B1</option><option>B2</option></select></label>' +
    '<label class="field" for="hm-so">Căn số<input id="hm-so" type="number" min="1" max="19" value="1"></label></div><div class="callout" id="hm-tra" style="margin-top:10px"></div></div>' +
    '<div class="card" style="margin-top:14px"><h3>Đố nhanh</h3><p class="note">Câu hỏi về tầng điển hình và tiện ích.</p>' +
    '<button class="btn pri" type="button" id="hm-do">Câu mới</button><h3 id="hm-cau" style="margin:10px 0"></h3><div class="row" id="hm-chon"></div><p class="note" id="hm-diem"></p></div>';
  main.appendChild(sec);

  var kho = {}, dang = '';
  function ghiChu() {
    var tg = +$('hm-tang').value;
    $('hm-ghi').textContent = TANG.filter(function (x) { return x[0].indexOf(tg) >= 0; })[0][1];
  }
  function doiTang() { ghiChu(); dang = ''; $('hm-anh').style.display = 'none'; $('hm-st').textContent = ''; }
  function hien(src) { var a = $('hm-anh'); a.src = src; a.style.display = 'block'; a.style.width = '100%'; $('hm-st').textContent = ''; }
  $('hm-block').addEventListener('change', doiTang);
  $('hm-tang').addEventListener('change', doiTang);
  $('hm-xem').onclick = function () {
    var b = $('hm-block').value, tg = +$('hm-tang').value, khoa = b + tg;
    dang = khoa;
    if (kho[khoa]) return hien(kho[khoa]);
    $('hm-st').textContent = 'Đang tải ảnh…';
    call('tiMatBang', b + '1.' + tg + '-1').then(function (r) { kho[khoa] = r.anh; if (dang === khoa) hien(r.anh); })
      .catch(function (e) { if (dang === khoa) $('hm-st').textContent = String(e && e.message || e).replace(/^Error:\s*/, ''); });
  };
  $('hm-to').onclick = function () { var a = $('hm-anh'); a.style.width = a.style.width === '250%' ? '100%' : '250%'; };

  function tra() {
    var n = $('hm-nhanh').value, so = +$('hm-so').value, o = $('hm-tra');
    if (!(so >= 1 && so <= SO[n]) || so !== Math.floor(so)) { o.textContent = 'Nhánh ' + n + ' có căn 01 đến ' + hai(SO[n]) + '.'; return; }
    var k = loaiCua(n, so), l = LOAI[k], h = huong(n, so);
    o.textContent = ma(n, so) + ': căn loại ' + k + ', TT khoảng ' + l[0] + ' m², LL khoảng ' + l[1] + ' m². Cửa chính ' + h[2] + ', ban công ' + h[3] + '.' +
      (HOI[n].indexOf(so) >= 0 ? ' Căn đầu hồi.' : '') + (THANG[n].indexOf(so) >= 0 ? ' Sát cụm thang máy.' : '') + ' Số phòng ngủ và giá: xem tab Tra căn.';
  }
  $('hm-nhanh').addEventListener('change', tra);
  $('hm-so').addEventListener('input', tra);

  var dung = 0, tong = 0, daChon = false, dapAn = '';
  function cauHoi() {
    var n = bat(['A1', 'A2', 'B1', 'B2']), so = 1 + Math.floor(Math.random() * SO[n]), k = loaiCua(n, so), h = huong(n, so), loai = Math.floor(Math.random() * 5);
    function khac(ds, d, sl) { return tron(ds.filter(function (x) { return x !== d; })).slice(0, sl); }
    if (loai === 0) return ['Căn ' + ma(n, so) + ' (tầng điển hình) là loại nào?', k, khac(Object.keys(LOAI), k, 3)];
    if (loai === 1) return ['Ban công căn ' + ma(n, so) + ' hướng nào?', h[3], khac(['Đông Bắc', 'Tây Nam', 'Đông Nam', 'Tây Bắc'], h[3], 3)];
    if (loai === 2 && LOAI[k][1].indexOf('đến') < 0) return ['Căn ' + ma(n, so) + ' diện tích lọt lòng khoảng bao nhiêu m²?', LOAI[k][1], khac(['42', '50', '52', '59,5', '67', '68', '70', '72', '86', '89'], LOAI[k][1], 3)];
    if (loai === 2 || loai === 3) { n = bat(['A1', 'A2', 'B1', 'B2']);
      var d = bat(HOI[n]), sai = [];
      for (var s = 1; s <= SO[n]; s++) if (HOI[n].indexOf(s) < 0) sai.push(ma(n, s));
      return ['Căn nào là căn đầu hồi?', ma(n, d), tron(sai).slice(0, 3)];
    }
    return bat([
      ['Hồ bơi nằm ở tầng mấy?', 'Tầng 3', ['Tầng 2', 'Tầng 4', 'Tầng 19']],
      ['Tầng nào có sân vườn 93,35 m² ở A2-05 và B1-05?', 'Tầng 4', ['Tầng 3', 'Tầng 10', 'Tầng 19']],
      ['Trong các tầng sau, tầng nào có khu sinh hoạt ngoài trời giữa block A?', 'Tầng 19', ['Tầng 12', 'Tầng 20', 'Tầng 29']],
      ['Tầng 5 đến 9, nhánh A1 có những căn nào?', '13 đến 19', ['01 đến 19', '01 đến 12', '07 đến 15']]
    ]);
  }
  $('hm-do').onclick = function () {
    var q = cauHoi(); dapAn = q[1]; daChon = false; $('hm-cau').textContent = q[0];
    $('hm-chon').innerHTML = tron([q[1]].concat(q[2])).map(function (x) { return '<button class="btn" type="button" data-a="' + x + '">' + x + '</button>'; }).join('');
  };
  $('hm-chon').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b || daChon) return;
    daChon = true; tong++;
    var ok = b.getAttribute('data-a') === dapAn; if (ok) dung++;
    $('hm-diem').textContent = (ok ? 'Đúng. ' : 'Chưa đúng, đáp án: ' + dapAn + '. ') + 'Điểm: ' + dung + '/' + tong + '. Bấm Câu mới để tiếp.';
  });

  tab.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    tab.setAttribute('aria-current', 'page'); window.scrollTo(0, 0);
  });
  ghiChu(); tra();
  if (window.enhanceSelects) window.enhanceSelects();
}