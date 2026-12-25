// Films for lands 1-3 (Bến Khởi Động, Làng Đặt Tên, Kho Kiểu Dữ Liệu). Helpers come from minh_hoa.js through Film.add.
Film.add(function (H) {
  var F = H.F, V = H.V, S = H.S, G = H.G, TL = H.TL, TR = H.TR, OUT = H.OUT, ERR = H.ERR;
  return {
    // ---------- Bến Khởi Động ----------
    k1: function () { return V(['🐍 Python (thông dịch)', 'Viết code', 'Bấm chạy', 'Chạy luôn từng lệnh'], ['🏗️ Pascal, C++', 'Viết code', 'Build ra file chạy', 'Rồi mới chạy']); },
    k2: function () { return G(['Pascal', 'phải build', 1], ['C++', 'phải build', 1], ['Python', 'chạy thẳng', 0], ['Thonny', 'phần mềm soạn code', 0]); },
    k3: function () { return V(['📝 Notepad++', 'Đơn giản', 'Debug phải cài plugin'], ['🐍 Thonny', 'Nhẹ, mở nhanh', 'Debug trực quan'], ['🏭 PyCharm', 'Nặng', 'Cần project']); },
    k4: function () { return F(['F5', 'Chạy (Run)'], ['Ctrl+F5', 'Debug từng bước'], ['Ctrl+C', 'Dừng chương trình']); },
    k5: function () { return TR(['while 1 > 0:', "    print('Mãi')"], [[0, 'đúng', ''], [1, '', 'Mãi'], [0, 'đúng', ''], [1, '', 'Mãi'], [0, 'vẫn đúng...', ''], [1, 'Ctrl+C', 'dừng!']], 'Điều kiện luôn đúng: bấm Ctrl + C để thoát'); },
    k6: function () { return F(['🐣', 'Người mới học'], ['🐍', 'Chọn Thonny'], ['🔍', 'Xem từng bước chạy']); },
    k7: function () { return OUT(['# Chương trình chào', "print('Xin chào!')", "print('Mời học Python')"], ['Xin chào!', 'Mời học Python'], 'Dòng # là chú thích, không in ra'); },
    k8: function () { return V(['Pascal', 'var a: integer;', 'begin', 'a := 0;'], ['Python', '# ghi chú tên bài', 'a = 0', '(xong!)']); },
    k9: function () { return TR(['import math', 'print(math.sqrt(16))'], [[0, 'mở thư viện math', ''], [1, '√16 = 4.0', '4.0']], 'sqrt luôn trả về số thực'); },
    k10: function () { return ERR(['a = 25', 'b = sqrt(a)', 'print(b)'], 1, 'from math import sqrt  (thêm ở đầu)', 'Máy chưa biết sqrt nếu chưa lấy từ math'); },
    k10w: function () { return OUT(['from math import sqrt', 'a = 25', 'b = sqrt(a)', 'print(b)'], ['5.0'], 'Thêm một dòng là chạy được'); },
    k11: function () { return OUT(["print('Học Python thật vui')"], ['Học Python thật vui'], 'Python dùng Unicode: gõ tiếng Việt thoải mái'); },
    // ---------- Làng Đặt Tên ----------
    t1: function () { return G(['dem', 'chữ cái', 1], ['_tong', 'bắt đầu bằng _', 1], ['diemTB', 'chữ hoa thường', 1], ['2a', 'đầu là chữ số', 0], ['so-luong', 'có dấu -', 0], ['for', 'từ khoá', 0]); },
    t2: function () { return G(['tongLop', 'hợp lệ', 1], ['tong_lop', 'hợp lệ', 1], ['tong@lop', 'có ký tự @', 0]); },
    t3: function () { return TR(['diem = 8', 'Diem = 10', 'print(diem)'], [[0, 'diem=8', ''], [1, 'diem=8  Diem=10', ''], [2, 'lấy diem', '8']], 'diem và Diem là hai biến khác nhau'); },
    t3w: function () { return ERR(['tong = 5', 'print(Tong)'], 1, 'print(tong)', 'Tong chưa từng được gán: NameError'); },
    t4: function () { return G(['True', 'viết hoa', 1], ['False', 'viết hoa', 1], ['None', 'viết hoa', 1], ['if', 'viết thường', 0], ['and', 'viết thường', 0], ['print', 'không phải từ khoá', 0]); },
    t5: function () { return ERR(['if = 5', 'print(if)'], 0, 'neu = 5', 'Đổi sang tên không trùng từ khoá'); },
    t6: function () { return V(['🔒 Hằng', 'TONG = 100', 'MAX_DIEM = 10', 'viết HOA'], ['📦 Biến', 'tong = 0', 'dem = 1', 'viết thường']); },
    t7: function () { return G(['# tính tổng', 'chú thích'], ['dem = 0', 'biến'], ['MAX_DIEM = 10', 'hằng'], ["''' ... '''", 'chú thích nhiều dòng']); },
    t8: function () { return OUT(["# print('A')", "print('B')", "'''", "print('C')", "'''"], ['B'], '# che một dòng, ba dấu nháy che nhiều dòng'); },
    t8w: function () { return OUT(['print(7)  # in ra so 7'], ['7'], 'Phần sau # là chú thích'); },
    t9: function () { return F(['📚', 'Thư viện math'], ['√', 'sqrt'], ['〰️', 'sin, cos'], ['🧮', 'tên chuẩn']); },
    t10: function () { return G(['so_hoc_sinh', 'gợi nhớ', 1], ['x1', 'khó hiểu', 0], ['so hoc sinh', 'có dấu cách', 0]); },
    t11: function () { return TR(['a = 3', 'a = a + 2', 'a = a * 10', 'print(a)'], [[0, 'a=3', ''], [1, 'a=5', ''], [2, 'a=50', ''], [3, 'a=50', '50']], 'Biến giữ giá trị mới nhất'); },
    t11w: function () { return TR(['a = 2', 'b = a', 'a = b - 1', 'print(a)'], [[0, 'a=2', ''], [1, 'a=2  b=2', ''], [2, 'a=1  b=2', ''], [3, 'a=1', '1']], 'Lệnh gán: tính vế phải trước, cất vào vế trái'); },
    // ---------- Kho Kiểu Dữ Liệu ----------
    u1: function () { return F(['🔢', 'Numbers'], ['🔤', 'String'], ['📋', 'List'], ['📎', 'Tuple'], ['📖', 'Dictionary']); },
    u2: function () { return G(['5', 'int'], ['5.0', 'float'], ["'5'", 'str'], ['True', 'bool']); },
    u3: function () { return TR(['a = int(5.5)', 'print(a)'], [[0, '5.5 cắt đuôi: a=5', ''], [1, 'a=5', '5']], 'int() cắt bỏ phần thập phân, không làm tròn'); },
    u3w: function () { return OUT(['print(int(9.9))'], ['9'], 'Cắt .9 chứ không làm tròn lên 10'); },
    u4: function () { return TR(['a = float(5)', 'print(a)'], [[0, 'a=5.0', ''], [1, 'a=5.0', '5.0']], 'Số thực viết bằng dấu chấm'); },
    u4w: function () { return TR(["x = float('2.5')", 'print(x + 1)'], [[0, 'x=2.5', ''], [1, '2.5 + 1', '3.5']], 'float() đổi xâu số thành số thực'); },
    u5: function () { return ERR(['a = str(5)', 'b = 3', 'print(a + b)'], 2, 'print(a + str(b))  ➜ 53', "Xâu '5' không cộng được với số 3"); },
    u6: function () { return S("ord('A') = [65]   ord('a') = {97}", 'Chữ hoa và chữ thường có mã khác nhau', '🔤'); },
    u7: function () { return F(["'Â'", 'ký tự', '➜ ord'], ['194', 'mã số', '➜ chr'], ["'Â'", 'lại là ký tự', '➜']); },
    u8: function () { return V(['Pascal', "char: 'A'", 'string: "AB"'], ['Python', "str: 'A'", "str: 'AB'", "len('A') = 1"]); },
    u9: function () { return TR(["a = 'Học Python'", 'a = 5', 'a = 5.5', 'print(type(a))'], [[0, 'a là str', ''], [1, 'a là int', ''], [2, 'a là float', ''], [3, 'a là float', "<class 'float'>"]], 'Biến tự đổi kiểu theo giá trị gán vào'); },
    u10: function () { return G(['True', 'đúng', 1], ['False', 'sai', 1], ['true', 'sai chính tả', 0], ['0 và 1', 'là int', 0]); },
    u11: function () { return OUT(['print(2**64)'], ['18446744073709551616'], 'int không giới hạn: in đủ 20 chữ số'); }
  };
});
