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
  'Hoàn hảo! Rồng Quên Bài đang run rồi đấy!', 'Chuẩn không cần chỉnh!', 'Đập trúng phóc! Quá siêu!', 'Đúng rồi! Lại gần phá đảo thêm một bước!'
];
var CHEER = [
  'Gần đúng rồi! Thử lại nhé!', 'Không sao đâu! Nhà sáng chế nào cũng từng sai!', 'Bình tĩnh nào, suy nghĩ thêm chút nữa nhé!',
  'Cố lên! Lần này sẽ đúng!', 'Sai một chút thôi, mình học thêm được một điều mới!', 'Đừng bỏ cuộc! Đọc kĩ lại câu hỏi nhé!'
];
var LINES = {
  start: 'Rồng Quên Bài đã đánh cắp sáu viên ngọc tri thức! Hãy khám phá sáu vùng đất, trả lời đúng để lấy lại ngọc, rồi đánh bại Rồng để phá đảo!',
  gem: 'Tuyệt vời! Một viên ngọc tri thức đã trở về!',
  portal: 'Đủ sáu viên ngọc rồi! Cổng tới hang Rồng đã mở ở giữa đảo. Đi thôi!',
  boss: 'Ta là Rồng Quên Bài! Ngươi có nhớ hết bài không? Trả lời đúng thì ta mới chịu thua!',
  win: 'Phá đảo rồi! Rồng Quên Bài đã chịu thua, và cả hòn đảo lại sáng rực! Bạn thật sự là nhà vô địch tri thức!',
  retry: 'Câu này mình gặp lại nè! Lần này chắc chắn sẽ đúng!'
};
if (typeof module !== 'undefined') module.exports = { LANDS: LANDS, PRAISE: PRAISE, CHEER: CHEER, LINES: LINES };
else var ZONES = buildZones(PACK, PICK.subject);
