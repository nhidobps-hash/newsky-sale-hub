/**
 * KỊCH BẢN GỌI ĐIỆN: tab mới trong NewSky Sale Hub
 * 1) Tạo file script mới tên KichBanGoi.gs, dán toàn bộ file này.
 * 2) Code.gs, trong doGet, đổi dòng:
 *      html = tienIch_(ganThem_(html));
 *    thành:
 *      html = kichBanGoi_(tienIch_(ganThem_(html)));
 * 3) Lưu, rồi Triển khai → Quản lý triển khai → Sửa → Phiên bản mới.
 * Tab "Gọi điện" cũ giữ nguyên. Tab mới nằm ngay sau nó.
 */
function kichBanGoi_(html) {
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + kichBanGoiClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* PIN được dùng tab này. Đổi ở đây, hoặc đặt Script Property KB_PIN (nhiều PIN cách nhau bằng dấu phẩy). */
const KB_PIN_MAC_DINH = '949494';

function kbQuyen(pin) {
  checkPin_(pin);
  const ds = String(PropertiesService.getScriptProperties().getProperty('KB_PIN') || KB_PIN_MAC_DINH)
    .split(',').map(function (s) { return s.trim(); });
  return out_({ ok: ds.indexOf(String(pin).trim()) >= 0 });
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function kichBanGoiClient_() {
  var gia = null, ds = [], cur = null;
  var TT = ['Mới', 'Đã gọi', 'Đã gửi báo giá', 'Hẹn xem nhà mẫu', 'Đã xem nhà mẫu', 'Giữ chỗ', 'Đã cọc', 'Ngừng'];
  function $(id) { return document.getElementById(id); }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function v(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function toast(t) { var e = $('toast'); if (!e) return; e.textContent = t; e.classList.add('show'); setTimeout(function () { e.classList.remove('show'); }, 1800); }
  function tyF(n) { return (n / 1e9).toFixed(2).replace('.', ',') + ' tỷ'; }
  function thueMuc(pn, tt) { return pn === 3 ? (tt < 80 ? 14 : 15) : (pn === 2 ? (tt < 65 ? 11 : 13) : 15); }
  function ctx() {
    var xh = cur && cur.xh ? cur.xh : (v('p-xh') || 'Anh');
    return { X: xh, x: xh.toLowerCase(), ten: cur && cur.ten ? cur.ten : (v('p-ten') || '[tên khách]'), sale: v('p-sale') || '[tên sale]', sdt: v('p-sdt') || '[SĐT]' };
  }

  function stages(c) {
    var X = c.X, x = c.x, t = c.ten;
    var g2 = gia && gia.min2 ? tyF(gia.min2) : '[mở tab Tra căn xem giá 2PN thấp nhất]';
    var g3 = gia && gia.min3 ? tyF(gia.min3) : '[mở tab Tra căn xem giá 3PN thấp nhất]';
    return [
      ['0. Trước khi nhấc máy (1 phút)', 'Gọi khi đã có số trong tay. Nói sai một con số mất uy tín hơn mất một cuộc gọi.', [
        ['o', 'Mở tab Khách: biết khách này là ai, gọi lần mấy, lần trước hẹn gì.'],
        ['o', 'Xem giỏ hàng còn cập nhật trong 15 phút (thanh trên tab Tra căn). Chọn sẵn 2 căn để gửi.'],
        ['o', 'Chính sách đổi theo thông báo mới. Kiểm tra thư mục CSBH và PTTT có thông báo số 35 trở lên chưa trước khi nêu số.'],
        ['o', 'Thuê cam kết (TB 34/TB-SHQT): chỉ áp dụng căn giao dịch thành công, khách phải chọn chính sách lúc ký Thỏa thuận đăng ký, và căn nằm trong danh sách đính kèm (594 căn, gần như trùng giỏ hàng). Căn mới phát sinh ngoài danh sách thì hỏi admin trước khi nói.'],
        ['o', 'PTTT 09 và 10: lãi cố định tại MB (09 tối đa 30 tháng, 10 tối đa 18 tháng). Hỏi cán bộ MB bằng văn bản lãi sau thời gian cố định, rồi mới nói số với khách.'],
        ['o', 'Mục tiêu cuộc gọi: một lịch hẹn xem nhà mẫu, hoặc ít nhất một lần kết bạn Zalo.']]],
      ['1. Mở đầu 15 giây', 'Nói rõ mình là ai, vì sao gọi, xin 2 phút.', [
        ['s', 'Dạ em chào ' + x + ' ' + t + ', em là ' + c.sale + ' bên dự án Bcons NewSky, mặt tiền QL13, Lái Thiêu. ' + X + ' vừa để lại thông tin quan tâm căn hộ, ' + x + ' cho em xin 2 phút hỏi nhanh nhu cầu, không hợp em dừng ngay ạ?'],
        ['s', 'Khách giới thiệu: Dạ em là ' + c.sale + ', anh/chị [tên người giới thiệu] nhờ em gọi gửi ' + x + ' thông tin dự án ạ.'],
        ['s', 'Data cũ: Dạ trước đây ' + x + ' có quan tâm căn hộ khu Lái Thiêu, Thuận An. Bên em vừa có bảng giá và cách thanh toán mới, ' + x + ' còn đang tìm nhà không ạ?'],
        ['o', 'Khách bận: "Em gọi lại 12h trưa hay 19h tối tiện hơn ạ?" rồi ghi giờ hẹn vào CRM.']]],
      ['2. Khai thác nhu cầu (hỏi nhiều, nói ít)', 'Hỏi từng câu, chờ khách nói hết. Ghi vào tab Hỏi khách.', [
        ['s', 'Mình mua để ở hay cho thuê ạ? Nhà mình mấy người, cần 2 hay 3 phòng ngủ?'],
        ['s', 'Hiện ' + x + ' đang thuê hay ở nhà người thân? Đi làm ở khu nào, giờ đi và về khoảng mấy giờ ạ?'],
        ['s', X + ' dự tính tổng khoảng bao nhiêu, tiền sẵn có bao nhiêu, có tính vay ngân hàng không ạ?'],
        ['s', 'Thu nhập hai vợ chồng mỗi tháng khoảng bao nhiêu, đang trả khoản vay nào khác không, để em tính phần vay cho thoải mái ạ?'],
        ['s', X + ' thích tầng cao hay thấp, có kiêng hướng hay số tầng nào không ạ?'],
        ['s', 'Ngoài bên em, ' + x + ' đang xem dự án nào nữa? Nếu ưng căn thì quyết trong tháng này không, ai cùng quyết định ạ?'],
        ['o', 'Nhắc lại bằng lời khách rồi chờ khách gật đầu: "Vậy em hiểu mình cần ..., vốn khoảng ..., muốn trả nhẹ, đúng không ạ?"']]],
      ['3. Vị trí và so sánh (chỉ nói điều kiểm chứng được)', 'Không nhận định giá thị trường nếu chưa có nguồn và ngày. Khách so với dự án khác thì mở tab Đối thủ, so căn với căn.', [
        ['s', 'Dự án mặt tiền QL13, trục nối TP.HCM với Bình Dương, P. Lái Thiêu, cạnh trạm thu phí Vĩnh Phú. Gần Lotte Mart, chợ Lái Thiêu, BV Hạnh Phúc, BV Becamex và các khu công nghiệp VSIP 1, Đồng An, Linh Trung.'],
        ['s', X + ' đi làm khu nào để em tính đúng thời gian đi lại? Mình chạy thử tuyến đó vào giờ cao điểm, em đi cùng và ghé nhà mẫu luôn ạ. Số phút trên tờ rơi chỉ là tham khảo.'],
        ['s', 'Theo quy hoạch có tuyến đường sắt đô thị dọc QL13, là điểm cộng dài hạn. Hiện tại giá trị dựa vào QL13 và các khu công nghiệp xung quanh.'],
        ['s', 'Nếu ' + x + ' đang so với dự án khác, em so cùng đơn vị: giá trên m² thông thủy, đã VAT, cùng cách thanh toán, có hay không có nội thất. Em làm bảng so căn với căn gửi ' + x + ' ạ.'],
        ['s', 'Em nói thật: căn hộ là tài sản dài hạn, em không dự đoán giá tăng bao nhiêu. Em chỉ chia sẻ số liệu có văn bản của dự án.'],
        ['d', 'Không nói: "chắc chắn tăng giá", "Metro đã chạy hoặc trước cửa", "mật độ 36,87%", số liệu thị trường không rõ nguồn.']]],
      ['4. Ngân hàng và tiền', 'Nguyên tắc an toàn trước, gói vay sau. Lãi và hạn mức thực tế do cán bộ tín dụng báo.', [
        ['s', 'Nguyên tắc em hay khuyên: tiền trả nợ mỗi tháng, cộng các khoản nợ khác, nên dưới khoảng 40% thu nhập hộ. Ngân hàng có thể duyệt cao hơn, nhưng sống sẽ áp lực. Mua nhà mà áp lực trả nợ thì không đáng.'],
        ['s', 'Khi vay ' + x + ' cần phân biệt ba thứ: lãi ưu đãi trong một thời gian, lãi thả nổi sau đó có thể tăng, và phí trả nợ trước hạn theo ngân hàng. Em luôn tính thêm kịch bản lãi cao hơn 2 đến 3% để mình không bị sốc.'],
        ['s', 'PTTT 09: ngân hàng giải ngân 50%, 7 ngày sau khi ký HĐMB. CĐT cam kết lãi không vượt 6,9%/năm, nếu lãi thực tế cao hơn thì CĐT trả phần chênh. Thời gian cam kết tối đa 48 tháng kể từ giải ngân, nhưng không quá 24 tháng sau Thông báo bàn giao. Gói lãi cố định tại ngân hàng MB tối đa 30 tháng.'],
        ['s', 'Em nói rõ để ' + x + ' khỏi hiểu nhầm: 48 tháng là thời gian CĐT cam kết lãi, không phải ân hạn nợ gốc. Thông báo PTTT 09 không ghi ân hạn gốc, nên chuyện trả gốc và lãi sau thời gian cố định em xác nhận với MB rồi báo ' + x + ' chính xác.'],
        ['s', 'PTTT 10: ngân hàng giải ngân 3 lần, 10%, 20% và 20%, lần đầu 7 ngày sau HĐMB, hai lần sau cách 7 ngày sau các đợt tự đóng ở tháng thứ 5 và tháng thứ 10. Với mỗi lần giải ngân, CĐT hỗ trợ lãi và ân hạn nợ gốc từ ngày giải ngân đến khi gửi Thông báo bàn giao, tối đa 18 tháng.'],
        ['s', 'Em tính cụ thể theo ngày giải ngân của ' + x + '. Nếu bàn giao trễ hơn dự kiến thì phần vượt 18 tháng của mỗi lần giải ngân ' + x + ' tự trả lãi. Hai gói chỉ áp dụng khách cá nhân, CĐT không hỗ trợ phí tất toán trước hạn.'],
        ['s', 'Đến ký HĐMB: PTTT 09 và 10 lũy tiến 10% giá trị căn hộ (gồm cọc 5% giá chưa VAT). PTTT 08 không vay, chiết khấu 5,65%, đến HĐMB lũy tiến 15%. Giá đã gồm VAT, chưa gồm phí bảo trì 2%.'],
        ['s', 'Hồ sơ vay thường gồm CCCD, giấy xác nhận tình trạng hôn nhân, hợp đồng lao động và sao kê lương hoặc chứng minh thu nhập khác. Em kết nối cán bộ tín dụng thẩm định sơ bộ trước khi ' + x + ' đặt cọc để biết hạn mức thật.'],
        ['d', 'Không nói: "4 năm không trả gốc" (48 tháng là thời gian CĐT cam kết lãi, không phải ân hạn gốc), "PTTT 10 không trả lãi đến bàn giao" khi chưa nói giới hạn 18 tháng, "chắc chắn duyệt vay", lãi thả nổi cụ thể khi chưa có báo giá ngân hàng.']]],
      ['5. Dự án trong 30 giây', 'Ba ý, không đọc catalogue. Chi tiết dùng tab Kiến thức.', [
        ['s', 'Vị trí: mặt tiền QL13, P. Lái Thiêu, cạnh trạm thu phí Vĩnh Phú, gần Lotte Mart, BV Hạnh Phúc, BV Becamex và các khu công nghiệp.'],
        ['s', 'Quy mô: 2 tháp 29 tầng, 79 tiện ích trên 4 tầng, hồ bơi 40 m ở tầng 3. Pháp lý: giấy phép xây dựng số 3288 ngày 09/10/2024, bàn giao dự kiến Quý II/2028, sớm hoặc chậm 90 ngày theo hợp đồng.'],
        ['s', 'Giá đang còn: 2PN từ khoảng ' + g2 + ', 3PN từ khoảng ' + g3 + ', đã gồm VAT, theo PTTT 08. Giá chênh theo tầng, hướng và cách thanh toán, ' + x + ' cho em biết cần mấy phòng để em báo đúng căn.'],
        ['d', 'Không đọc cả bảng giá qua điện thoại. Không hứa tặng nội thất. Nhớ nói: bàn giao hoàn thiện cơ bản, chưa có máy lạnh.']]],
      ['6. Xử lý từ chối nhanh', 'Đồng cảm, hỏi lại lý do thật, trả lời bằng số có văn bản, chốt bước nhỏ. Câu lạ thì gõ vào tab Từ chối.', [
        ['s', 'Giá cao: Dạ em hiểu. ' + X + ' đang so với dự án nào ạ? Em so cùng đơn vị: giá trên m² thông thủy, đã VAT, cùng cách thanh toán.'],
        ['s', 'Để suy nghĩ: Dạ đúng rồi ạ. ' + X + ' đang cân nhắc nhất về giá, cách thanh toán hay vị trí để em giải đáp đúng chỗ?'],
        ['s', 'Sợ lãi suất: Dạ lo vậy là thực tế. PTTT 10: CĐT hỗ trợ lãi từ ngày giải ngân đến khi có Thông báo bàn giao, tối đa 18 tháng; nếu bàn giao trễ thì phần quá hạn ' + x + ' tự trả. Sau đó lãi thả nổi theo ngân hàng, em tính sẵn kịch bản lãi cao hơn để mình xem mỗi tháng có gánh được không. Nếu không ổn em khuyên giảm khoản vay.'],
        ['s', 'Sợ tiến độ: Dạ ' + x + ' lo vậy là đúng. Em gửi ảnh công trường có ngày chụp, giấy phép xây dựng, và mình ghé xem tận nơi. Thời hạn bàn giao ghi trong hợp đồng.'],
        ['s', 'Người nhà chưa đồng ý: Dạ việc lớn cả nhà cùng quyết là chuẩn. Cuối tuần mời cả nhà ghé nhà mẫu, em giải thích trực tiếp điều mọi người còn băn khoăn ạ?'],
        ['s', 'Khách hỏi điều chưa có văn bản: Dạ câu này em muốn trả lời chính xác nên em kiểm tra văn bản của chủ đầu tư rồi nhắn ' + x + ' trong hôm nay ạ. (Rồi phải nhắn đúng hẹn.)']]],
      ['7. Chốt hẹn (luôn hai lựa chọn)', 'Chốt lịch gặp, không chốt cọc qua điện thoại. Mời cả người cùng quyết định.', [
        ['s', 'Em gửi ' + x + ' 2 căn hợp nhất qua Zalo số này luôn nhé. Cuối tuần ' + x + ' ghé nhà mẫu sáng thứ 7 hay chiều chủ nhật tiện hơn ạ? Mình đi mấy người để em chuẩn bị chỗ ngồi?'],
        ['s', 'Em ghi lại: [ngày, giờ, địa điểm]. Em nhắn Zalo bản đồ ngay và nhắc lại trước một ngày. Cảm ơn ' + x + ' đã dành thời gian ạ.']]],
      ['8. Trong 5 phút sau cuộc gọi', 'Làm ngay khi còn nhớ.', [
        ['o', 'Kết bạn Zalo, gửi tin Gửi tổng quan dự án (tab Nhắn khách).'],
        ['o', 'Ghi kết quả vào ô bên dưới: trạng thái, mức độ, ngày gọi lại, ghi chú.'],
        ['o', 'Khách có nhu cầu rõ: gửi báo giá căn phù hợp từ tab Tra căn, hẹn nhắn lại theo lịch Ngày 0, 1, 3, 7, 14.']]],
      ['9. Khách đầu tư cho thuê', 'Tính dòng tiền thật và nói cả rủi ro. Dùng ô tính bên dưới để so tiền thuê với tiền góp.', [
        ['s', 'Mình định cho thuê lâu dài hay bán lại sau vài năm ạ? Vốn bỏ ra bao nhiêu, có vay không, và nếu có vài tháng nhà trống thì dòng tiền của mình có chịu được không ạ?'],
        ['s', 'Nguồn khách thuê: kỹ sư, chuyên gia, nhân viên khu công nghiệp VSIP 1, Đồng An, Linh Trung.'],
        ['s', 'CĐT có chính sách cam kết thuê lại trong 24 tháng kể từ ngày CĐT phát hành Thông báo bàn giao, trả tiền thuê hằng tháng. Mức theo diện tích thông thủy: 2PN dưới 65 m² là 11 triệu, từ 65 m² là 13 triệu; 3PN dưới 80 m² là 14 triệu, từ 80 m² là 15 triệu; shophouse là 15 triệu.'],
        ['s', 'Em nói rõ để ' + x + ' khỏi hiểu nhầm: ' + x + ' chọn chính sách này ngay lúc ký Thỏa thuận đăng ký, thanh toán đúng hạn và tuân thủ hợp đồng mua bán thì mới được hưởng. Căn của ' + x + ' có nằm trong danh sách đính kèm thông báo không, em kiểm tra rồi báo chính xác.'],
        ['s', 'Mức thuê đã bao gồm các loại thuế và phí liên quan, CĐT trả đúng mức cam kết và không khấu trừ tại nguồn. ' + X + ' có trách nhiệm tự kê khai và nộp thuế với cơ quan thuế nếu có theo quy định, em khuyên ' + x + ' hỏi thêm kế toán.'],
        ['s', 'Trong thời gian xây chưa có tiền thuê. Thuê cam kết tính từ Thông báo bàn giao, dự kiến Quý II/2028. Nếu sau này ' + x + ' chuyển nhượng hợp đồng, người nhận chuyển nhượng được kế thừa chính sách khi vẫn đủ điều kiện. Em tính dòng tiền cả giai đoạn xây lẫn giai đoạn cho thuê.'],
        ['s', 'Em so tiền thuê mỗi tháng với tiền góp ngân hàng, ở mức lãi hiện tại và ở mức lãi cao hơn 2%. Con số em đọc ở ô tính. ' + X + ' thấy khoản chênh đó mình gánh được không ạ?'],
        ['s', 'Sau 24 tháng cam kết, tiền thuê theo thị trường, có thể cao hơn hoặc thấp hơn, em không cam kết. Căn chưa có máy lạnh, nên cần chuẩn bị chi phí trang bị trước khi cho thuê.'],
        ['s', 'Ngoài lãi còn có phí bảo trì 2% khi nhận nhà, phí quản lý vận hành (CĐT công bố khi bàn giao), thuế và phí cho thuê theo quy định hiện hành. Em khuyên ' + x + ' hỏi thêm kế toán hoặc cơ quan thuế để tính chính xác.'],
        ['d', 'Không nói: "căn nào cũng thuê 15 triệu" (15 triệu chỉ cho 3PN từ 80 m² và shophouse), "khách không phải đóng thuế", "lợi nhuận X%/năm", "lướt sóng chắc lời", "tiền thuê đủ trả hết lãi" khi chưa tính, hay hứa mua lại.'],
        ['o', 'Khách vốn vay mỏng: khuyên vay ít hơn hoặc chọn căn nhỏ hơn. Ghi CRM mục đích Cho thuê.']]]
    ];
  }

  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var tab = document.createElement('a'); tab.href = '#kich-ban'; tab.textContent = 'Kịch bản gọi';
  var ref = nav.querySelector('a[data-v="goi-dien"]');
  nav.insertBefore(tab, ref ? ref.nextSibling : null);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-kich-ban';
  sec.innerHTML =
    '<h2>Kịch bản gọi tư vấn: nhu cầu, ngân hàng, dự án</h2>' +
    '<p class="lead">Đi theo thứ tự 0 đến 8. Chọn khách để tên và xưng hô tự điền. Mỗi mục có nút chép lời thoại. Câu khách nói lạ thì dùng tab Từ chối.</p>' +
    '<div class="card"><div class="filters"><label class="field" for="kb-khach">Khách<select id="kb-khach"><option value="">Không chọn, dùng tên ở đầu trang</option></select></label></div>' +
    '<div id="kb-hs" class="note" style="margin-top:8px"></div></div>' +
    '<div id="kb-stages" style="margin-top:14px"></div>' +
    '<div class="card" style="margin-top:14px"><div class="row"><h3>Tính nhanh trả góp để đọc cho khách</h3><span class="sp"></span><button class="btn sm" type="button" id="kb-lay">Lấy căn đang chọn ở Tra căn</button></div>' +
    '<div class="filters" style="margin-top:8px">' +
    '<label class="field" for="kb-gia">Giá căn có VAT (tỷ)<input id="kb-gia" type="number" step="0.01" min="0"></label>' +
    '<label class="field" for="kb-vay">Vay (% giá căn)<input id="kb-vay" type="number" step="5" min="0" max="100" value="50"></label>' +
    '<label class="field" for="kb-ls">Lãi thả nổi giả định (%/năm), thay bằng báo giá ngân hàng<input id="kb-ls" type="number" step="0.1" min="0" value="14" placeholder="Hỏi cán bộ tín dụng"></label>' +
    '<label class="field" for="kb-nam">Thời hạn (năm)<input id="kb-nam" type="number" step="1" min="1" max="35" value="20"></label>' +
    '<label class="field" for="kb-tn">Thu nhập hộ (triệu/tháng)<input id="kb-tn" type="number" step="1" min="0"></label>' +
    '<label class="field" for="kb-no">Nợ khác (triệu/tháng)<input id="kb-no" type="number" step="0.5" min="0"></label>' +
    '<label class="field" for="kb-thue">Thuê cam kết (triệu/tháng, khách đã chọn chính sách lúc ký thỏa thuận)<input id="kb-thue" type="number" step="0.5" min="0"></label></div>' +
    '<div class="callout" id="kb-kq" style="margin-top:10px">Nhập giá căn và lãi suất.</div>' +
    '<p class="note" style="margin-top:6px">Trả đều gốc lãi, số tham khảo. Hạn mức và lãi thực tế do ngân hàng quyết định.</p></div>' +
    '<div class="card" style="margin-top:14px"><h3>Ghi kết quả cuộc gọi vào CRM</h3>' +
    '<div class="filters" style="margin-top:8px">' +
    '<label class="field" for="kb-tt">Trạng thái<select id="kb-tt">' + TT.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></label>' +
    '<label class="field" for="kb-muc">Mức độ<select id="kb-muc"><option>Nóng</option><option selected>Ấm</option><option>Lạnh</option></select></label>' +
    '<label class="field" for="kb-next">Gọi lại ngày<input id="kb-next" type="date"></label>' +
    '<label class="field" for="kb-log" style="grid-column:1/-1">Kết quả, khách nói gì<textarea id="kb-log" rows="3"></textarea></label></div>' +
    '<div class="row" style="margin-top:8px"><button class="btn pri" type="button" id="kb-save">Lưu vào tab Khách</button><span class="note" id="kb-st"></span></div></div>';
  main.appendChild(sec);

  function ve() {
    var c = ctx();
    var mo = {};
    Array.prototype.forEach.call(document.querySelectorAll('#kb-stages details'), function (d, i) { mo[i] = d.open; });
    $('kb-stages').innerHTML = stages(c).map(function (s, i) {
      var open = Object.keys(mo).length ? mo[i] : i === 0;
      return '<details' + (open ? ' open' : '') + '><summary>' + es(s[0]) + '</summary><div class="body"><p class="note">' + es(s[1]) + '</p>' +
        s[2].map(function (l) { return '<div class="' + ({ s: 'say', d: 'dont', o: 'do' }[l[0]]) + '">' + es(l[1]) + '</div>'; }).join('') +
        '<div class="row"><button class="btn sm" type="button" data-cp="' + i + '">Chép lời thoại</button></div></div></details>';
    }).join('');
    $('kb-hs').textContent = cur ? ['Nhu cầu: ' + (cur.nhucau || '-'), 'Căn quan tâm: ' + (cur.can || '-'), 'Gọi lại: ' + (cur.goilai || '-'), 'Ghi chú: ' + (cur.ghichu || '-')].join(' · ') : '';
  }
  $('kb-stages').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cp]'); if (!b) return;
    var txt = stages(ctx())[+b.getAttribute('data-cp')][2].filter(function (l) { return l[0] === 's'; }).map(function (l) { return l[1]; }).join('\n\n');
    if (!txt) { toast('Mục này là việc cần làm, không có lời thoại'); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Đã chép lời thoại'); }, function () { toast('Không chép được, bôi đen thủ công'); });
  });

  function taiGia(xong) {
    call('getData').then(function (d) {
      var vat = +d.cfg.VAT || 0.1, m = {}, min2 = 0, min3 = 0;
      d.units.forEach(function (r) {
        var pn = +r[3], tt = +r[6], T08 = +r[8] * (1 + vat);
        m[r[0]] = { T: +r[10] * (1 + vat), th: thueMuc(pn, tt) };
        if (r[11] !== 'Còn' || !(T08 > 0)) return;
        if (pn === 2 && (!min2 || T08 < min2)) min2 = T08;
        if (pn === 3 && (!min3 || T08 < min3)) min3 = T08;
      });
      gia = { m: m, min2: min2, min3: min3 };
      ve();
      if (xong) xong();
    }).catch(function () { if (xong) xong(); });
  }

  function taiKhach() {
    call('getCustomers', v('p-sale')).then(function (r) {
      ds = r || [];
      $('kb-khach').innerHTML = '<option value="">Không chọn, dùng tên ở đầu trang</option>' + ds.map(function (c, i) { return '<option value="' + i + '">' + es((c.xh || '') + ' ' + (c.ten || c.sdt || '(chưa tên)') + ' · ' + (c.tt || 'Mới')) + '</option>'; }).join('');
      cur = null; ve();
    }).catch(function () { ds = []; });
  }
  $('kb-khach').addEventListener('change', function () { cur = this.value === '' ? null : ds[+this.value]; if (cur) { if (cur.tt) $('kb-tt').value = cur.tt; if (cur.muc) $('kb-muc').value = cur.muc; } ve(); });
  ['p-xh', 'p-ten', 'p-sale', 'p-sdt'].forEach(function (i) { var e = $(i); if (e) e.addEventListener('input', ve); });

  function tinh() {
    var G = +v('kb-gia') * 1e9, p = +v('kb-vay') / 100, ls = +v('kb-ls') / 100, n = +v('kb-nam') * 12, tn = +v('kb-tn') * 1e6, no = +v('kb-no') * 1e6, o = $('kb-kq');
    if (!(G > 0) || !(ls > 0) || !(n > 0)) { o.textContent = 'Nhập giá căn và lãi suất.'; return; }
    function pm(r) { var P = G * p, m = r / 12; return P * m / (1 - Math.pow(1 + m, -n)); }
    function tr(x) { return (x / 1e6).toFixed(1).replace('.', ',') + ' triệu'; }
    var a = pm(ls), b = pm(ls + 0.02), s = 'Vay ' + (G * p / 1e9).toFixed(2).replace('.', ',') + ' tỷ, ' + (n / 12) + ' năm: lãi ' + (ls * 100).toFixed(1).replace('.', ',') + '% trả khoảng ' + tr(a) + '/tháng; nếu lãi tăng thêm 2% thì khoảng ' + tr(b) + '/tháng.';
    if (tn > 0) { var d = (b + no) / tn; s += ' Ở mức lãi cao hơn, nợ/thu nhập khoảng ' + Math.round(d * 100) + '%' + (d <= 0.4 ? ' (dưới 40%, thoải mái).' : d <= 0.5 ? ' (40 đến 50%, sát, nên cân nhắc giảm vay).' : ' (trên 50%, cao, nên giảm khoản vay hoặc kéo dài thời hạn).'); }
    var th = +v('kb-thue') * 1e6;
    if (th > 0) {
      s += ' Đầu tư cho thuê: thuê cam kết ' + tr(th) + '/tháng (24 tháng kể từ Thông báo bàn giao, khách phải chọn chính sách lúc ký thỏa thuận đăng ký) ' + (th >= a ? 'đủ trả khoản góp ở lãi hiện tại, dư ' + tr(th - a) : 'thấp hơn khoản góp ở lãi hiện tại, thiếu ' + tr(a - th)) + '/tháng';
      s += (th >= b ? '; ở lãi cao hơn 2% vẫn đủ, dư ' + tr(th - b) : '; ở lãi cao hơn 2% thiếu ' + tr(b - th)) + '/tháng. Tiền thuê gộp khoảng ' + (th * 12 / G * 100).toFixed(1).replace('.', ',') + '%/năm trên giá căn, chưa trừ phí quản lý, thuế, thời gian trống và chi phí trang bị. Chỉ tính trong 24 tháng cam kết, sau đó theo thị trường.';
    }
    o.textContent = s;
  }
  ['kb-gia', 'kb-vay', 'kb-ls', 'kb-nam', 'kb-tn', 'kb-no', 'kb-thue'].forEach(function (i) { $(i).addEventListener('input', tinh); });
  $('kb-lay').onclick = function () {
    var u = document.querySelector('#detail .unitcode'); if (!u) { toast('Chọn căn ở tab Tra căn trước'); return; }
    var ma = u.textContent.trim();
    function dat() { var r = gia && gia.m[ma]; if (r) { $('kb-gia').value = (r.T / 1e9).toFixed(2); $('kb-thue').value = ''; tinh(); toast('Mức thuê theo diện tích: ' + r.th + ' triệu. Chỉ điền khi khách chọn chính sách lúc ký thỏa thuận'); } }
    if (gia) return dat();
    taiGia(dat);
  };

  $('kb-save').onclick = function () {
    var st = $('kb-st'), c = ctx(), rec = { sale: c.sale, tt: v('kb-tt'), muc: v('kb-muc'), goilai: v('kb-next'), log: v('kb-log') || ('Cập nhật: ' + v('kb-tt')) };
    if (cur) rec.id = cur.id; else { rec.xh = c.X; rec.ten = v('p-ten'); if (!rec.ten) { st.textContent = 'Chọn khách hoặc điền tên khách ở đầu trang.'; return; } }
    st.textContent = 'Đang lưu…';
    call('saveCustomer', rec).then(function () { st.textContent = 'Đã lưu.'; $('kb-log').value = ''; taiKhach(); }).catch(function (e) { st.textContent = String(e && e.message || e).replace(/^Error:\s*/, ''); });
  };

  tab.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    tab.setAttribute('aria-current', 'page');
    taiKhach(); taiGia(); ve(); window.scrollTo(0, 0);
  });
  tab.style.display = 'none';
  var hoi = setInterval(function () {
    var g = $('gate');
    if (g && !g.hidden) return;
    clearInterval(hoi);
    call('kbQuyen').then(function (r) {
      if (r && r.ok) { tab.style.display = ''; taiGia(); } else { tab.remove(); sec.remove(); }
    }).catch(function () { tab.remove(); sec.remove(); });
  }, 1500);
  if (window.enhanceSelects) window.enhanceSelects();
}