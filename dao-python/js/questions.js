// The six lands of the island (fixed scenery) and the lines shared by every question pack.
// A pack zone may override name, icon, gem and intro; lands without questions are open for a stroll (off).
var LANDS = [
  { id: 'dat', name: 'Thung Lũng Đất', icon: '🌱', color: '#7ed957', gem: 'Ngọc Đất' },
  { id: 'chat', name: 'Phòng Thí Nghiệm Pha Lê', icon: '🧪', color: '#4fd8ff', gem: 'Ngọc Pha Lê' },
  { id: 'nangluong', name: 'Vịnh Năng Lượng', icon: '⚡', color: '#ffd23f', gem: 'Ngọc Năng Lượng' },
  { id: 'hoa', name: 'Vườn Hoa Khổng Lồ', icon: '🌸', color: '#ff8ad4', gem: 'Ngọc Hoa' },
  { id: 'sangche', name: 'Xưởng Sáng Chế', icon: '⚙️', color: '#ff9a3c', gem: 'Ngọc Sáng Chế' },
  { id: 'dienthoai', name: 'Thành Phố Điện Thoại', icon: '📱', color: '#a78bff', gem: 'Ngọc Kết Nối' }
];
function buildZones(pack, subject) {
  return LANDS.map(function (l) {
    var z = Object.assign({}, l, pack.zones.filter(function (k) { return k.id === l.id; })[0]);
    if (!z.qs || (subject && z.subject !== subject)) { z.qs = []; z.off = true; }
    return z;
  });
}
var PRAISE = [
  'Chính xác! Quá đỉnh luôn!', 'Tuyệt vời! Bộ não siêu cấp!', 'Đúng rồi! Giỏi quá đi!', 'Xuất sắc! Cứ thế phát huy nhé!',
  'Hoàn hảo! Rắn Bug đang run rồi đấy!', 'Chuẩn không cần chỉnh!', 'Đập trúng phóc! Quá siêu!', 'Đúng rồi! Lại gần phá đảo thêm một bước!'
];
var CHEER = [
  'Gần đúng rồi! Thử lại nhé!', 'Không sao đâu! Lập trình viên nào cũng từng gặp lỗi!', 'Bình tĩnh nào, đọc lại từng dòng code nhé!',
  'Cố lên! Lần này sẽ đúng!', 'Sai một chút thôi, mình học thêm được một điều mới!', 'Đừng bỏ cuộc! Đọc kĩ lại câu hỏi nhé!'
];
var LINES = {
  start: 'Rắn Bug đã chui vào chương trình của hòn đảo và lấy mất sáu viên ngọc mã nguồn! Hãy đi qua sáu vùng đất, trả lời đúng để lấy lại ngọc, rồi diệt Rắn Bug để phá đảo!',
  gem: 'Tuyệt vời! Một viên ngọc mã nguồn đã trở về!',
  portal: 'Đủ sáu viên ngọc rồi! Cổng tới Hang Bug đã mở ở giữa đảo. Đi thôi!',
  boss: 'Ssss! Ta là Rắn Bug! Code của ngươi toàn lỗi! Trả lời đúng hết thì ta mới chịu thua!',
  win: 'Phá đảo rồi! Rắn Bug đã bị diệt, chương trình của hòn đảo chạy mượt trở lại! Mun đúng là thợ săn bug số một!',
  retry: 'Câu này gặp lại nè! Lần này chắc chắn sẽ đúng!'
};
if (typeof module !== 'undefined') module.exports = { LANDS: LANDS, PRAISE: PRAISE, CHEER: CHEER, LINES: LINES };
else var ZONES = buildZones(PACK, PICK.subject);
