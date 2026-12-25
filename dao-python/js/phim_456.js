// Films for lands 4-6 (phép toán, vào ra, rẽ nhánh và lặp). Helpers come from js/minh_hoa.js via Film.add.
// TR(lines, rows, note): trace table, rows = [line index, variables, printed]. OUT(lines, out, note): code + screen. ERR(lines, bad, fixed, note): bug line then the fix.
Film.add(function (H) {
  var F = H.F, V = H.V, S = H.S, G = H.G, TR = H.TR, OUT = H.OUT, ERR = H.ERR;
  return {
    // ---------- Vườn Phép Toán ----------
    p1: function () { return F(['7 : 2', '= 3 dư 1'], ['//', 'lấy phần nguyên: 3'], ['%', 'lấy phần dư: 1']); },
    p2: function () { return OUT(['print(10 / 2)', 'print(10 // 2)'], ['5.0', '5'], '/ luôn ra số thực, // ra số nguyên'); },
    p3: function () { return G(['2 ** 3', '= 8', 1], ['17 // 2', '= 8', 1], ['26 % 9', '= 8', 1], ['2 * 3', '= 6', 0], ['17 % 2', '= 1', 0], ['16 // 3', '= 5', 0]); },
    p4: function () { return ERR(['a = 2', 'b = 8', 'x = -b/2*a'], 2, 'x = -b/(2*a)', '-b/2*a = (-8/2)*2 = -8.0. Có ngoặc mới ra -2.0'); },
    p5: function () { return S('[import math] rồi gọi [math.sqrt(16)] được {4.0}', 'Hàm sqrt nằm trong module math', '🧮'); },
    p6: function () { return G(['x ** 2', 'lũy thừa', 1], ['x * x', 'nhân', 1], ['pow(x, 2)', 'hàm có sẵn', 1], ['x ^ 2', 'phép trên bit', 0], ['sqr(x)', 'không có', 0], ['x2', 'tên biến', 0]); },
    p7: function () { return TR(['x = 5', 'print(x > 3 and x < 4)'], [[0, 'x = 5', ''], [1, 'x > 3: True', ''], [1, 'x < 4: False', ''], [1, 'True and False', 'False']], 'and cần cả hai vế cùng đúng'); },
    p8: function () { return TR(['a = 10', 'b = 3', 'print(a % b == 1 or a < b)'], [[0, 'a = 10', ''], [1, 'b = 3', ''], [2, 'a % b = 1: True', ''], [2, 'True or False', 'True']], 'or chỉ cần một vế đúng'); },
    p9: function () { return TR(['x = 5', 'x += 3', 'x *= 2', 'print(x)'], [[0, 'x = 5', ''], [1, 'x = 8', ''], [2, 'x = 16', ''], [3, '', '16']], 'x += 3 là x = x + 3'); },
    p10: function () { return V(['Viết gọn', 'x -= 2', 'x //= 2', 'x **= 2'], ['Viết đầy đủ', 'x = x - 2', 'x = x // 2', 'x = x ** 2']); },
    p11: function () { return V(['Có sẵn', 'abs(x)', 'print(x)', 'int(x)'], ['Cần import math', 'math.sqrt(x)', 'math.log(x)', 'math.pi']); },
    // ---------- Xưởng Vào Ra ----------
    r1: function () { return OUT(["x = input('Gõ số: ')", 'print(type(x))'], ['Gõ số: 5', "<class 'str'>"], 'Gõ số mà vẫn nhận được xâu'); },
    r2: function () { return TR(['a = input()', 'b = input()', 'print(a + b)'], [[0, "a = '2'", ''], [1, "b = '3'", ''], [2, "'2' + '3'", '23']], 'Hai xâu cộng nhau là nối xâu'); },
    r3: function () { return ERR(["n = input('Lớp có mấy người? ')", "print('Bạn có', n - 1, 'người bạn')"], 0, "n = int(input('Lớp có mấy người? '))", 'Xâu không trừ được, phải đổi sang số'); },
    r4: function () { return OUT(['n = int(input())', "print('Vậy bạn có', n - 1, 'người bạn')"], ['40', 'Vậy bạn có 39 người bạn'], 'print chèn dấu cách giữa các phần'); },
    r5: function () { return G(['int(input())', 'số nguyên', 1], ['float(input())', 'số thực', 1], ['int("7")', 'số 7', 1], ['input()', 'xâu', 0], ['str(7)', 'xâu', 0], ['"7"', 'xâu', 0]); },
    r6: function () { return V(['Vị trí', '{0} là a = 3', '{1} là b = 4'], ['Kết quả', '{1} và {0}', '4 và 3']); },
    r7: function () { return OUT(['s = 7', 'print(f"Tổng là {s:.2f}")'], ['Tổng là 7.00'], ':.2f là 2 chữ số sau dấu chấm'); },
    r8: function () { return OUT(['print("Kết quả:", 2 * 3)'], ['Kết quả: 6'], 'Trong nháy in nguyên văn, ngoài nháy thì tính'); },
    r9: function () { return OUT(["a = int(input('Nhập a: '))", "b = int(input('Nhập b: '))", 's = a + b', "print('Tổng là', s)"], ['Nhập a: 2', 'Nhập b: 3', 'Tổng là 5'], 'Nhập, tính, rồi in'); },
    r10: function () { return OUT(['from math import pi', "a = float(input('Nhập a: '))", 's = pi * a**2 / 2', "print(f'{s:.4f}')"], ['Nhập a: 2', '6.2832'], 'Nửa hình tròn bán kính 2'); },
    r11: function () { return OUT(["t = '{0} + {1} = {2:.2f}'", 'print(t.format(1, 2, 3))'], ['1 + 2 = 3.00'], '{2:.2f}: giá trị số 2, lấy 2 chữ số lẻ'); },
    // ---------- Mê Cung Rẽ Nhánh và Lặp ----------
    l1: function () { return F(['2', 'bắt đầu'], ['4', 'nhảy 2'], ['6', 'nhảy 2'], ['8', 'nhảy 2'], ['10', 'không lấy', '✋']); },
    l2: function () { return TR(['s = 0', 'for i in range(1, 5):', '    s += i', 'print(s)'], [[0, 's = 0', ''], [2, 'i=1  s=1', ''], [2, 'i=2  s=3', ''], [2, 'i=3  s=6', ''], [2, 'i=4  s=10', ''], [3, '', '10']], 'range(1, 5) cho i = 1, 2, 3, 4'); },
    l3: function () { return ERR(['a = 9', 'if a % 3 == 0', "    print('chia hết cho 3')"], 1, 'if a % 3 == 0:', 'Sau điều kiện if luôn có dấu hai chấm'); },
    l4: function () { return V(['delta < 0', 'Vô nghiệm'], ['delta == 0', 'Nghiệm kép', 'x = -b/(2*a)'], ['delta > 0', 'Hai nghiệm', 'x1 và x2']); },
    l5: function () { return G(['2024', 'chia hết 4', 1], ['2000', 'chia hết 400', 1], ['1996', 'chia hết 4', 1], ['1900', 'chia hết 100', 0], ['2023', 'không chia hết 4', 0], ['2100', 'chia hết 100', 0]); },
    l6: function () { return TR(['n = 7', 'if n > 10:', "    print('A')", 'elif n > 5:', "    print('B')", 'else:', "    print('C')"], [[0, 'n = 7', ''], [1, '7 > 10: False', ''], [3, '7 > 5: True', ''], [4, '', 'B']], 'Gặp nhánh đúng đầu tiên thì thôi'); },
    l7: function () { return TR(['m = 12', 'n = 8', 'while m != n:', '    if m > n: m -= n', '    else: n -= m', 'print(m)'], [[2, 'm=12  n=8', ''], [3, 'm=4  n=8', ''], [4, 'm=4  n=4', ''], [5, '', '4']], 'Trừ số lớn cho số nhỏ tới khi bằng nhau'); },
    l8: function () { return F(['100', 'bắt đầu'], ['99', 'lùi 1'], ['…', 'lùi 1'], ['1', 'cuối cùng'], ['0', 'không lấy', '✋']); },
    l9: function () { return OUT(['m = int(input())', 'n = int(input())', 's = 0', 'for i in range(m, n + 1):', '    if i % 3 == 0 or i % 5 == 0:', '        s += i', 'print(s)'], ['3', '10', '33'], '3 + 5 + 6 + 9 + 10 = 33'); },
    l10: function () { return TR(['i = 2', 'while i <= 10:', '    print(i)', '    i += 2'], [[1, 'i = 2', ''], [2, '', '2'], [3, 'i = 4', ''], [2, '', '4'], [3, 'i = 6', ''], [2, '… tới', '10'], [1, 'i = 12: dừng', '']], 'In trước, tăng sau'); },
    l11: function () { return V(['Python ✅', 'Thụt lề đều nhau', 'Dấu : sau if, for, while'], ['Không phải Python ❌', 'begin … end (Pascal)', '{ } (C++)']); },
    l12: function () { return TR(['a = 2', 'n = 0', 'while a < 50:', '    a = a * 2', '    n += 1', 'print(n)'], [[3, 'a=4   n=1', ''], [3, 'a=8   n=2', ''], [3, 'a=16  n=3', ''], [3, 'a=32  n=4', ''], [3, 'a=64  n=5', ''], [2, '64 < 50: False', ''], [5, '', '5']], 'Đếm số lần nhân đôi trước khi vượt 50'); }
  };
});
