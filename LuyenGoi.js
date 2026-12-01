/**
 * LUYỆN GỌI: tab tập tư vấn qua điện thoại và gặp trực tiếp
 * 1) Tạo file script mới tên LuyenGoi.gs, dán toàn bộ file này.
 * 2) Code.gs, trong doGet, đổi dòng:
 *      html = kichBanGoi_(tienIch_(ganThem_(html)));
 *    thành:
 *      html = luyenGoi_(kichBanGoi_(tienIch_(ganThem_(html))));
 * 3) Lưu, rồi Triển khai → Quản lý triển khai → Sửa → Phiên bản mới.
 * Câu trả lời mẫu theo chính sách trong app ngày 30/11/2026. Chính sách đổi thì sửa tại đây.
 */
function luyenGoi_(html) {
  const i = html.lastIndexOf('</body>');
  return html.slice(0, i) + '<script>(' + luyenGoiClient_.toString() + ')();</scr' + 'ipt>' + html.slice(i);
}

/* Chạy trên trình duyệt. Không viết chú thích hai gạch chéo hay đường link trong hàm này. */
function luyenGoiClient_() {
  /* Mỗi câu: [nhóm, hình thức (G gọi, T trực tiếp, C cả hai), khách nói, trả lời mẫu, lưu ý] */
  var Q = [
    ['Mở đầu', 'T', '(Khách vừa bước vào nhà mẫu, nhìn quanh)', 'Dạ em chào anh/chị, em là [tên]. Mời anh/chị ngồi uống nước. Mình đã biết dự án qua đâu rồi ạ?', 'Đứng dậy chào, cười, đừng đọc giới thiệu ngay.'],
    ['Mở đầu', 'G', 'Alo, ai vậy?', 'Dạ em chào anh/chị, em là [tên] bên dự án Bcons NewSky, QL13, Lái Thiêu. Anh/chị cho em xin 2 phút hỏi nhanh nhu cầu được không ạ?', 'Chậm, rõ, mỉm cười khi nói.'],
    ['Mở đầu', 'G', 'Anh đang họp.', 'Dạ em xin lỗi đã làm phiền. 12 giờ trưa hay 7 giờ tối em gọi lại tiện hơn ạ?', 'Đưa 2 khung giờ, gọi đúng hẹn.'],
    ['Mở đầu', 'G', 'Ai cho em số của anh?', 'Dạ em xin lỗi vì gọi đột ngột. Em kiểm tra lại nguồn rồi báo anh. Nếu anh không muốn nhận cuộc gọi, em ghi nhận và ngừng liên hệ ạ.', 'Không bịa nguồn. Khách từ chối thì ghi Ngừng.'],
    ['Mở đầu', 'G', 'Anh không có nhu cầu.', 'Dạ em hiểu. Cho em hỏi một câu thôi: mình đã có nhà ưng ý rồi hay hiện chưa tính mua ạ?', 'Chỉ hỏi một câu, không nài.'],
    ['Mở đầu', 'G', 'Chị hết quan tâm rồi.', 'Dạ vâng ạ. Chị cho em hỏi mình đã mua nơi khác hay còn vướng về giá, thanh toán để em ghi nhận đúng ạ?', 'Lắng nghe lý do thật.'],
    ['Mở đầu', 'G', 'Gửi Zalo đi, anh xem sau.', 'Dạ em gửi ngay. Để gửi đúng căn, anh cần 2 hay 3 phòng ngủ và tầm tài chính khoảng bao nhiêu ạ?', 'Xin được ít nhất một thông tin.'],
    ['Mở đầu', 'G', 'Nhiều người gọi quá, phiền lắm.', 'Dạ em xin lỗi anh/chị. Em chỉ gửi một tin tóm tắt, khi nào cần thì mình nhắn em. Anh/chị đồng ý không ạ?', 'Tôn trọng câu trả lời.'],
    ['Nhu cầu', 'C', 'Em tư vấn đi, chị nghe.', 'Dạ trước khi giới thiệu em xin hỏi: mình mua để ở hay cho thuê, và nhà mình mấy người ạ?', 'Hỏi trước, nói sau.'],
    ['Nhu cầu', 'C', 'Anh chưa biết mua loại nào.', 'Dạ mình có mấy người ở, anh đi làm khu nào và muốn góp mỗi tháng tối đa bao nhiêu để em gợi ý ạ?', 'Từ nhu cầu ra loại căn.'],
    ['Nhu cầu', 'C', 'Hỏi thu nhập chi vậy em?', 'Dạ em hỏi để tính khoản trả hằng tháng cho vừa sức. Anh/chị nói khoảng thôi cũng được ạ.', 'Giải thích lý do, không ép.'],
    ['Giá', 'C', 'Giá bao nhiêu em?', 'Dạ giá tùy tầng, hướng và cách thanh toán. Anh/chị cần 2 hay 3 phòng ngủ để em báo đúng căn đang còn ạ?', 'Số cụ thể lấy ở tab Tra căn.'],
    ['Giá', 'C', 'Giá cao quá.', 'Dạ em hiểu. Mình đang so với dự án nào ạ? Em so cùng diện tích thông thủy, đã VAT, cùng cách thanh toán cho công bằng.', 'Không chê đối thủ.'],
    ['Giá', 'C', 'Giá này gồm hết chưa?', 'Dạ giá đã gồm VAT, chưa gồm phí bảo trì 2% tính trên giá chưa VAT. Em liệt kê từng khoản trong báo giá gửi mình ạ.', 'Không nói là trọn gói.'],
    ['Giá', 'C', 'Bớt thêm cho anh đi.', 'Dạ chiết khấu theo chính sách chủ đầu tư, em không tự hứa thêm. Nếu không vay, PTTT 08 đang chiết khấu 5,65%. Em tính cho anh xem ạ.', 'Không hứa giảm ngoài văn bản.'],
    ['Giá', 'T', 'Sao căn tầng này giá khác tầng kia?', 'Dạ giá chênh theo tầng, hướng, view và diện tích. Em mở hai căn so cạnh nhau để mình chọn ạ.', 'Dùng mục So sánh ở tab Công cụ.'],
    ['Giá', 'C', 'Đợi giá giảm rồi mua.', 'Dạ em không dự đoán được giá lên hay xuống. Mình chốt trước ngân sách và căn ưng ý, rồi quyết khi thấy vừa sức ạ.', 'Không dọa tăng giá.'],
    ['Thanh toán', 'C', 'Cần bao nhiêu tiền để mua?', 'Dạ đến khi ký hợp đồng mua bán: PTTT 09 và 10 là 10% giá trị căn, PTTT 08 là 15%, đã gồm cọc. Mình đang sẵn khoảng bao nhiêu ạ?', 'Sau đó còn các đợt tiếp theo, phải nói rõ.'],
    ['Thanh toán', 'C', 'Cọc bao nhiêu?', 'Dạ cọc 5% giá chưa VAT, khoản này nằm trong tỷ lệ đóng đến khi ký hợp đồng mua bán.', 'Điều kiện hoàn cọc: đọc văn bản, không đoán.'],
    ['Thanh toán', 'C', 'Anh không muốn vay ngân hàng.', 'Dạ mình có thể chọn PTTT 08: không vay, chiết khấu 5,65%, đến hợp đồng mua bán đóng 15%. Em gửi lịch đóng từng đợt ạ.', 'Gửi lịch từ tab Tra căn.'],
    ['Thanh toán', 'C', 'Anh đổi cách thanh toán sau được không?', 'Dạ em chưa dám trả lời khi chưa xem văn bản. Em kiểm tra với chủ đầu tư rồi nhắn anh trong hôm nay ạ.', 'Hẹn rồi phải nhắn.'],
    ['Vay và lãi', 'C', 'PTTT 09 là sao?', 'Dạ ngân hàng giải ngân 50%. Chủ đầu tư cam kết lãi không vượt 6,9%/năm, tối đa 48 tháng từ giải ngân nhưng không quá 24 tháng sau Thông báo bàn giao.', '48 tháng không phải ân hạn gốc.'],
    ['Vay và lãi', 'C', 'PTTT 10 là anh không trả lãi tới khi nhận nhà đúng không?', 'Dạ chủ đầu tư hỗ trợ lãi và ân hạn gốc từ ngày giải ngân đến Thông báo bàn giao, tối đa 18 tháng. Quá 18 tháng thì mình tự trả ạ.', 'Bắt buộc nói giới hạn 18 tháng.'],
    ['Vay và lãi', 'C', 'Hết ưu đãi lãi bao nhiêu?', 'Dạ sau thời gian cố định lãi theo ngân hàng và có thể tăng. Em xin mức bằng văn bản từ cán bộ tín dụng, đồng thời tính sẵn kịch bản cao hơn 2 đến 3%.', 'Không tự đoán lãi.'],
    ['Vay và lãi', 'C', 'Anh có nợ xe, vay được không?', 'Dạ còn tùy thu nhập và khoản đang trả. Em kết nối ngân hàng thẩm định sơ bộ trước khi anh đặt cọc ạ.', 'Không hứa chắc duyệt.'],
    ['Vay và lãi', 'C', 'Thu nhập 30 triệu mua nổi không?', 'Dạ mình nên giữ tổng tiền trả nợ dưới khoảng 40%, tức khoảng 12 triệu mỗi tháng gồm cả nợ khác. Em tính thử theo căn mình chọn ạ.', 'Dùng ô tính ở tab Kịch bản gọi hoặc hỏi ngân hàng.'],
    ['Vay và lãi', 'C', 'Trả trước hạn có bị phạt không?', 'Dạ phí trả trước hạn theo ngân hàng, chủ đầu tư không hỗ trợ khoản này. Em xin biểu phí cụ thể gửi mình ạ.', 'Không nói là miễn phí.'],
    ['Pháp lý và tiến độ', 'C', 'Pháp lý sao em?', 'Dạ dự án có giấy phép xây dựng số 3288 ngày 09/10/2024. Em gửi bản chụp các văn bản đang có để mình tự kiểm tra ạ.', 'Chỉ nói giấy tờ mình có trong tay.'],
    ['Pháp lý và tiến độ', 'C', 'Bao giờ nhận nhà?', 'Dạ bàn giao dự kiến Quý II/2028, có thể sớm hoặc chậm 90 ngày theo hợp đồng ạ.', 'Luôn có chữ dự kiến.'],
    ['Pháp lý và tiến độ', 'C', 'Lỡ chậm bàn giao thì sao?', 'Dạ lo vậy là đúng. Quyền lợi khi chậm ghi trong hợp đồng, em mở đúng điều khoản để mình đọc cùng ạ.', 'Không tự nêu mức bồi thường.'],
    ['Pháp lý và tiến độ', 'C', 'Bao lâu có sổ? Sở hữu bao lâu?', 'Dạ hai câu này em muốn trả lời theo văn bản. Em kiểm tra hợp đồng mẫu rồi nhắn mình trong hôm nay ạ.', 'Không trả lời theo trí nhớ.'],
    ['Vị trí', 'C', 'Dự án ở đâu?', 'Dạ mặt tiền QL13, phường Lái Thiêu, cạnh trạm thu phí Vĩnh Phú, gần Lotte Mart, chợ Lái Thiêu và BV Hạnh Phúc.', 'Hỏi tiếp khách đi làm ở đâu.'],
    ['Vị trí', 'C', 'QL13 kẹt xe lắm.', 'Dạ giờ cao điểm là điều nên kiểm tra. Anh/chị đi làm khu nào, mình chạy thử đúng giờ đi làm rồi quyết ạ.', 'Không nói là không kẹt.'],
    ['Vị trí', 'C', 'Nghe nói sắp có metro?', 'Dạ theo quy hoạch có tuyến đường sắt đô thị dọc QL13. Đó là triển vọng dài hạn, mình đừng tính như đã có ạ.', 'Không nêu năm hoàn thành.'],
    ['Căn hộ và tiện ích', 'C', 'Có gì hơn chỗ khác?', 'Dạ dự án có 2 tháp 29 tầng, 79 tiện ích trên 4 tầng, hồ bơi 40 m ở tầng 3. Mình quan tâm tiện ích nào nhất ạ?', 'Ba ý rồi hỏi lại.'],
    ['Căn hộ và tiện ích', 'T', 'Bàn giao có nội thất không?', 'Dạ bàn giao hoàn thiện cơ bản, chưa có máy lạnh. Em đưa danh mục bàn giao để mình tính chi phí thêm ạ.', 'Không hứa tặng nội thất.'],
    ['Căn hộ và tiện ích', 'T', 'Diện tích này tính kiểu gì?', 'Dạ có diện tích tim tường và thông thủy. Thông thủy là phần sử dụng bên trong, em chỉ cả hai con số trên báo giá ạ.', 'Chỉ vào mặt bằng khi giải thích.'],
    ['Căn hộ và tiện ích', 'C', 'Phí quản lý bao nhiêu? Chỗ đậu ô tô sao?', 'Dạ em chưa có văn bản chính thức trong tay. Em hỏi lại chủ đầu tư rồi báo mình, không dám nói áng chừng ạ.', 'Không biết thì hẹn trả lời.'],
    ['Căn hộ và tiện ích', 'C', 'Nuôi chó mèo được không?', 'Dạ cái này theo nội quy tòa nhà. Em kiểm tra rồi nhắn mình ạ.', 'Không đoán.'],
    ['Cho thuê', 'C', 'Cam kết thuê bao nhiêu?', 'Dạ theo diện tích thông thủy: 2PN dưới 65 m² là 11 triệu, từ 65 m² là 13 triệu; 3PN dưới 80 m² là 14 triệu, từ 80 m² là 15 triệu; shophouse 15 triệu. Thời hạn 24 tháng từ Thông báo bàn giao.', 'Kèm điều kiện chọn lúc ký Thỏa thuận đăng ký.'],
    ['Cho thuê', 'C', 'Mua xong lúc nào muốn đăng ký thuê cũng được hả?', 'Dạ không ạ. Mình phải chọn chính sách lúc ký Thỏa thuận đăng ký, đóng đúng hạn, tuân thủ hợp đồng và căn thuộc danh sách áp dụng.', 'Nói đủ điều kiện.'],
    ['Cho thuê', 'C', 'Tiền thuê có phải đóng thuế không?', 'Dạ mức thuê đã gồm thuế phí liên quan, chủ đầu tư không khấu trừ tại nguồn. Mình tự kê khai và nộp thuế nếu có theo quy định.', 'Không nói là miễn thuế.'],
    ['Cho thuê', 'C', 'Hết 24 tháng thì sao?', 'Dạ sau đó tiền thuê theo thị trường, có thể cao hơn hoặc thấp hơn, em không cam kết ạ.', 'Không hứa giá thuê.'],
    ['Cho thuê', 'C', 'Đầu tư lời bao nhiêu phần trăm?', 'Dạ em không cam kết lợi nhuận. Em tính dòng tiền thật: tiền thuê, tiền góp, phí và lúc nhà trống để mình tự đánh giá.', 'Không nêu phần trăm lời.'],
    ['So sánh', 'C', 'Dự án kia rẻ hơn.', 'Dạ giá đó đã VAT chưa, tính trên diện tích nào, có nội thất không ạ? Em làm bảng so hai căn cùng điều kiện.', 'Mở tab Đối thủ.'],
    ['So sánh', 'C', 'Bên kia nhận nhà ở ngay.', 'Dạ nếu mình cần ở ngay và đủ tiền thì căn có sẵn hợp hơn. Nếu cần trả dần thì em tính phương án bên em để mình so ạ.', 'Trung thực, không ép.'],
    ['So sánh', 'C', 'Mua nhà đất sướng hơn chung cư.', 'Dạ mỗi loại một ưu điểm. Với ngân sách và nơi làm việc của mình, anh/chị ưu tiên đất riêng hay tiện ích và đi lại ạ?', 'Không chê nhà đất.'],
    ['Gia đình và phong thủy', 'C', 'Để hỏi vợ đã.', 'Dạ việc lớn nên bàn kỹ. Cuối tuần mời cả hai ghé nhà mẫu, chị nhà đang quan tâm nhất điều gì ạ?', 'Mời người cùng quyết định.'],
    ['Gia đình và phong thủy', 'C', 'Ba mẹ nói đừng mua chung cư.', 'Dạ ba mẹ lo là có lý do. Mình biết ông bà ngại nhất điều gì không ạ, em gửi đúng thông tin đó.', 'Không phản bác người nhà.'],
    ['Gia đình và phong thủy', 'T', 'Hướng này hợp tuổi anh không?', 'Dạ anh cho em năm sinh âm lịch, em tra để tham khảo. Mình xem thêm nắng, gió và view thực tế nữa ạ.', 'Phong thủy chỉ để tham khảo.'],
    ['Chốt', 'C', 'Để anh suy nghĩ.', 'Dạ đúng rồi ạ. Anh đang cân nhắc nhất về giá, thanh toán hay vị trí để em gửi đúng thông tin?', 'Tìm vướng mắc thật.'],
    ['Chốt', 'G', 'Bữa nào rảnh anh qua.', 'Dạ sáng thứ 7 hay chiều chủ nhật tiện cho anh hơn ạ? Em giữ lịch và nhắc anh trước một ngày.', 'Luôn hai lựa chọn.'],
    ['Chốt', 'T', 'Căn này còn không, mai anh quay lại.', 'Dạ hiện trạng thái em kiểm tra ngay trên giỏ hàng. Em không giữ miệng được; muốn giữ thì mình làm yêu cầu giữ chỗ để quản lý duyệt ạ.', 'Không dọa sắp hết nếu không đúng.'],
    ['Chốt', 'T', 'Anh ưng rồi, giờ làm gì?', 'Dạ em cảm ơn anh. Mình rà lại căn, giá, cách thanh toán và điều kiện cọc, rồi em lập yêu cầu giữ chỗ ạ.', 'Cho khách đọc văn bản trước khi chuyển tiền.'],
    ['Gặp trực tiếp', 'T', 'Anh đi xem cho biết thôi.', 'Dạ anh cứ xem thoải mái. Cho em hỏi anh muốn xem căn mấy phòng ngủ trước ạ?', 'Mời nước, đừng bám sát.'],
    ['Gặp trực tiếp', 'T', 'Nhà mẫu nhìn nhỏ nhỉ.', 'Dạ nhà mình mấy người và cần để những đồ lớn nào ạ? Mình đo thử, nếu chật em giới thiệu căn lớn hơn.', 'Thừa nhận cảm nhận của khách.'],
    ['Gặp trực tiếp', 'T', 'Em nói hay quá, có thật không đó?', 'Dạ anh/chị cứ kiểm tra. Điều nào em nói cũng nên có trong văn bản, chưa có thì em ghi lại và xin xác nhận ạ.', 'Bình tĩnh, đưa giấy tờ.']
  ];
  var FLOW = ['Mở đầu', 'Nhu cầu', 'Giá', 'Thanh toán', 'Vay và lãi', 'Chốt'];
  function $(id) { return document.getElementById(id); }
  function es(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var yeu = {};
  try { yeu = JSON.parse(localStorage.getItem('lg_yeu') || '{}') || {}; } catch (e) { yeu = {}; }
  function luu() { try { localStorage.setItem('lg_yeu', JSON.stringify(yeu)); } catch (e) {} }
  var bai = [], cur = -1, dem = { n: 0, tot: 0, tam: 0, chua: 0 }, gio = null;

  var nav = document.querySelector('nav.tabs'), main = document.querySelector('main');
  var tab = document.createElement('a'); tab.href = '#luyen-goi'; tab.textContent = 'Luyện gọi'; nav.appendChild(tab);
  var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-luyen-goi';
  var nhom = [];
  Q.forEach(function (q) { if (nhom.indexOf(q[0]) < 0) nhom.push(q[0]); });
  sec.innerHTML = '<h2>Luyện gọi và tư vấn trực tiếp (' + Q.length + ' tình huống)</h2>' +
    '<p class="lead">Đọc câu khách nói, trả lời thành tiếng trong 30 giây, rồi mới xem câu mẫu. Không cần thuộc lòng.</p>' +
    '<div class="card"><div class="filters">' +
    '<label class="field" for="lg-ht">Hình thức<select id="lg-ht"><option value="G">Điện thoại</option><option value="T">Trực tiếp</option><option value="">Cả hai</option></select></label>' +
    '<label class="field" for="lg-nhom">Nhóm câu<select id="lg-nhom"><option value="">Tất cả, trộn ngẫu nhiên</option><option value="flow">Một cuộc trọn vẹn (6 bước)</option><option value="yeu">Câu cần luyện lại</option>' + nhom.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></label></div>' +
    '<button class="btn pri" type="button" id="lg-bd" style="margin-top:10px">Bắt đầu lượt mới</button></div>' +
    '<div class="card" id="lg-the" style="margin-top:14px;display:none"><div class="row"><span class="note" id="lg-vt"></span><span class="sp"></span><b id="lg-gio"></b></div>' +
    '<h3 id="lg-khach" style="margin:10px 0"></h3>' +
    '<div class="row"><button class="btn" type="button" id="lg-nghe">Nghe khách nói</button><button class="btn pri" type="button" id="lg-xem">Xem câu mẫu</button></div>' +
    '<div id="lg-dap" style="display:none;margin-top:10px"><div class="say" id="lg-mau"></div><div class="do" id="lg-luuy"></div>' +
    '<p class="note">Bạn trả lời thế nào?</p><div class="row"><button class="btn" type="button" data-d="tot">Trôi chảy</button><button class="btn" type="button" data-d="tam">Tạm được</button><button class="btn" type="button" data-d="chua">Chưa được</button></div></div></div>' +
    '<div class="callout" id="lg-kq" style="margin-top:14px">Chọn hình thức và nhóm câu rồi bấm bắt đầu.</div>';
  main.appendChild(sec);

  function tron(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function loc(ht) { return Q.map(function (q, i) { return i; }).filter(function (i) { return !ht || Q[i][1] === 'C' || Q[i][1] === ht; }); }
  function dung() { if (gio) clearInterval(gio); gio = null; }
  function tong() { return 'Đã luyện ' + dem.n + ' câu: ' + dem.tot + ' trôi chảy, ' + dem.tam + ' tạm được, ' + dem.chua + ' chưa được. Cần luyện lại: ' + Object.keys(yeu).length + ' câu.'; }
  function tiep() {
    dung();
    if (!bai.length) { $('lg-the').style.display = 'none'; $('lg-kq').textContent = 'Xong lượt này. ' + tong(); return; }
    cur = bai.shift();
    var q = Q[cur], s = 30;
    $('lg-the').style.display = ''; $('lg-dap').style.display = 'none';
    $('lg-vt').textContent = q[0] + ' · còn ' + bai.length + ' câu sau câu này';
    $('lg-khach').textContent = 'Khách: "' + q[2] + '"';
    $('lg-mau').textContent = q[3]; $('lg-luuy').textContent = q[4];
    $('lg-gio').textContent = s + ' giây';
    gio = setInterval(function () { s--; $('lg-gio').textContent = s > 0 ? s + ' giây' : 'Hết giờ, cứ nói tiếp cho trọn câu'; if (s <= 0) dung(); }, 1000);
  }
  $('lg-bd').onclick = function () {
    var ht = $('lg-ht').value, n = $('lg-nhom').value, ds = loc(ht);
    if (n === 'flow') bai = FLOW.map(function (f) { return tron(ds.filter(function (i) { return Q[i][0] === f; }))[0]; }).filter(function (i) { return i !== undefined; });
    else if (n === 'yeu') bai = tron(ds.filter(function (i) { return yeu[Q[i][2]]; }));
    else bai = tron(ds.filter(function (i) { return !n || Q[i][0] === n; }));
    dem = { n: 0, tot: 0, tam: 0, chua: 0 };
    if (!bai.length) { dung(); $('lg-the').style.display = 'none'; $('lg-kq').textContent = 'Không có câu phù hợp. Đổi hình thức hoặc nhóm câu.'; return; }
    $('lg-kq').textContent = 'Bắt đầu. Hít một hơi, nói chậm.';
    tiep();
  };
  $('lg-xem').onclick = function () { dung(); $('lg-dap').style.display = ''; };
  $('lg-nghe').onclick = function () {
    if (!window.speechSynthesis) { $('lg-kq').textContent = 'Máy này không đọc được thành tiếng.'; return; }
    var u = new SpeechSynthesisUtterance(Q[cur][2]); u.lang = 'vi-VN';
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
  };
  $('lg-dap').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-d]'); if (!b) return;
    var d = b.getAttribute('data-d'); dem.n++; dem[d]++;
    if (d === 'chua') yeu[Q[cur][2]] = 1; else if (d === 'tot') delete yeu[Q[cur][2]];
    luu(); $('lg-kq').textContent = tong(); tiep();
  });
  tab.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelectorAll('section.view').forEach(function (s) { s.classList.toggle('on', s === sec); });
    document.querySelectorAll('nav.tabs a').forEach(function (x) { x.removeAttribute('aria-current'); });
    tab.setAttribute('aria-current', 'page'); window.scrollTo(0, 0);
  });
  if (window.enhanceSelects) window.enhanceSelects();
}