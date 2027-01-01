// Lessons and question makers for dates. No drawing here, so the content can be tested in Node.
'use strict';
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DH = [...'零一二三四五六七八九'], DP = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
const numH = n => n < 10 ? DH[n] : (n < 20 ? '' : DH[n / 10 | 0]) + '十' + (n % 10 ? DH[n % 10] : '');
const numP = n => n < 10 ? DP[n] : (n < 20 ? '' : DP[n / 10 | 0]) + 'shí' + (n % 10 ? (n % 10 === 2 ? "'" : '') + DP[n % 10] : '');
const yearH = y => [...String(y)].map(c => DH[c]).join('') + '年', yearP = y => [...String(y)].map(c => DP[c]).join(' ') + ' nián';
const WD = [...'一二三四五六天'], WP = ['yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'tiān'], WV = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
// A thing to learn: hanzi, pinyin, Vietnamese
const N = n => ({ h: numH(n), p: numP(n), v: String(n) }), M = m => ({ h: numH(m) + '月', p: numP(m) + ' yuè', v: 'tháng ' + m });
const H = d => ({ h: numH(d) + '号', p: numP(d) + ' hào', v: 'ngày ' + d }), T = i => ({ h: '星期' + WD[i], p: 'xīngqī' + WP[i], v: WV[i] }), Y = y => ({ h: yearH(y), p: yearP(y), v: 'năm ' + y });
const MD = (m, d) => ({ h: M(m).h + H(d).h, p: M(m).p + ' ' + H(d).p, v: `ngày ${d} tháng ${m}` }), YMD = (y, m, d) => ({ h: yearH(y) + MD(m, d).h, p: yearP(y) + ' ' + MD(m, d).p, v: `ngày ${d}/${m}/${y}` });
const W = (h, p, v) => ({ h, p, v });
const DAYS = [W('前天', 'qiántiān', 'hôm kia'), W('昨天', 'zuótiān', 'hôm qua'), W('今天', 'jīntiān', 'hôm nay'), W('明天', 'míngtiān', 'ngày mai'), W('后天', 'hòutiān', 'ngày kia')];
const YEARS = [W('前年', 'qiánnián', 'năm kia'), W('去年', 'qùnián', 'năm ngoái'), W('今年', 'jīnnián', 'năm nay'), W('明年', 'míngnián', 'sang năm'), W('后年', 'hòunián', 'năm sau nữa')];
const SPAN = [W('上个星期', 'shàng ge xīngqī', 'tuần trước'), W('这个星期', 'zhège xīngqī', 'tuần này'), W('下个星期', 'xià ge xīngqī', 'tuần sau'), W('上个月', 'shàng ge yuè', 'tháng trước'), W('这个月', 'zhège yuè', 'tháng này'), W('下个月', 'xià ge yuè', 'tháng sau')];
const ASK = [W('今天几号？', 'jīntiān jǐ hào?', 'Hôm nay ngày mấy?'), W('今天几月几号？', 'jīntiān jǐ yuè jǐ hào?', 'Hôm nay ngày mấy tháng mấy?'), W('今天星期几？', 'jīntiān xīngqī jǐ?', 'Hôm nay thứ mấy?'), W('你的生日是几月几号？', 'nǐ de shēngrì shì jǐ yuè jǐ hào?', 'Sinh nhật bạn là ngày mấy tháng mấy?'), W('今年是哪一年？', 'jīnnián shì nǎ yì nián?', 'Năm nay là năm nào?')];
const TONES = ['āáǎà', 'ēéěè', 'īíǐì', 'ōóǒò', 'ūúǔù'];

// ---- question makers. kind: listen | read | say | pinyin | tone ----
const LABEL = { nghe: ['Nghe rồi bắn đúng lồng đèn', 'v'], doc: ['Chữ này nghĩa là gì?', 'v'], viet: ['Tiếng Trung viết thế nào?', 'h'], am: ['Đọc thế nào cho đúng?', 'p'] };
function choice(k, x, pool) {
  const f = LABEL[k][1], seen = new Set([x[f]]), o = [{ t: x[f], ok: true }];
  for (const y of mix(pool)) { if (o.length === 4) break; if (seen.has(y[f]) || y.h === x.h || y.v === x.v) continue; seen.add(y[f]); o.push({ t: y[f], ok: false }); }
  return { k, t: LABEL[k][0], f, big: k === 'viet' ? x.v : k === 'nghe' ? '' : x.h, noi: x.h, hide: k === 'am', o: mix(o), x };
}
// Near misses make better wrong answers than random ones
const ganSo = (n, lo, hi) => range(lo, hi).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) + (Math.random() - .5) * 5).slice(0, 9);
const four = ['nghe', 'nghe', 'doc', 'viet', 'am'];
const ofNum = (F, lo, hi) => () => { const n = lo + rnd(hi - lo + 1); return choice(pick(four), F(n), ganSo(n, lo, hi).map(F)); };
const ofList = L => () => choice(pick(four), pick(L), L);
function tone(L) { return () => { const x = pick(L), i = [...x.p].findIndex(c => TONES.some(t => t.includes(c))), t = TONES.find(s => s.includes(x.p[i])); return { k: 'thanh', t: 'Nghe và chọn đúng dấu thanh', f: 'p', big: x.h, noi: x.h, o: mix([...t].map(c => ({ t: x.p.slice(0, i) + c + x.p.slice(i + 1), ok: c === x.p[i] }))), x }; }; }
function order(F) { return () => { const { x, parts } = F(); return { k: 'xep', t: 'Bắn lần lượt cho đúng thứ tự', f: 'h', big: x.v, noi: '', parts, o: mix(parts).map(t => ({ t })), x }; }; }
// Reasoning in Chinese: read a fact, work out the next one
function think(big, p, v, ans, pool, f = 'h') { const q = choice('viet', ans, pool); return { ...q, k: 'nghi', t: 'Suy nghĩ một chút nhé', big, bigP: p, bigV: v, noi: big, x: ans }; }
const wrap7 = i => (i + 7) % 7;
const nextDay = () => { const n = 2 + rnd(27), up = Math.random() < .5; return think(`今天${numH(n)}号，${up ? '明天' : '昨天'}几号？`, `jīntiān ${numP(n)} hào, ${up ? 'míngtiān' : 'zuótiān'} jǐ hào?`, `Hôm nay ngày ${n}, ${up ? 'ngày mai' : 'hôm qua'} ngày mấy?`, H(up ? n + 1 : n - 1), ganSo(n, 1, 31).map(H)); };
const nextWeek = () => { const i = rnd(7), j = pick([-2, -1, 1, 2]), d = DAYS[j + 2]; return think(`今天星期${WD[i]}，${d.h}星期几？`, `jīntiān xīngqī${WP[i]}, ${d.p} xīngqī jǐ?`, `Hôm nay ${WV[i]}, ${d.v} thứ mấy?`, T(wrap7(i + j)), range(0, 6).map(T)); };
const nextMonth = () => { const m = 2 + rnd(10), up = Math.random() < .5, s = SPAN[up ? 5 : 3]; return think(`这个月是${numH(m)}月，${s.h}是几月？`, `zhège yuè shì ${numP(m)} yuè, ${s.p} shì jǐ yuè?`, `Tháng này là tháng ${m}, ${s.v} là tháng mấy?`, M(up ? m + 1 : m - 1), ganSo(m, 1, 12).map(M)); };
const nextYear = () => { const y = 2005 + rnd(30), j = pick([-1, 1]), s = YEARS[j + 2]; return think(`今年是${yearH(y)}，${s.h}是哪一年？`, `jīnnián shì ${yearP(y)}, ${s.p} shì nǎ yì nián?`, `Năm nay là ${y}, ${s.v} là năm nào?`, Y(y + j), range(y - 3, y + 3).map(Y)); };
const rDate = () => { const m = 1 + rnd(12); return [1990 + rnd(46), m, 1 + rnd(new Date(2027, m, 0).getDate())]; };
const around = ([y, m, d]) => [[y, m, d % 28 + 1], [y, m % 12 + 1, Math.min(d, 28)], [y + pick([-10, 10, 1]), m, d], [y, d <= 12 && d !== m ? d : (m + 4) % 12 + 1, d <= 12 && d !== m ? m : Math.min(d, 28)], [y - 1, m, d]];
const fullDate = () => { const a = rDate(); return choice(pick(['nghe', 'doc', 'viet']), YMD(...a), around(a).map(b => YMD(...b))); };
const monthDay = () => { const a = rDate(); return choice(pick(four), MD(a[1], a[2]), around(a).map(b => MD(b[1], b[2]))); };
const orderFull = order(() => { const [y, m, d] = rDate(); return { x: YMD(y, m, d), parts: [yearH(y), M(m).h, H(d).h] }; });
const orderLong = order(() => { const [y, m, d] = rDate(), t = T((new Date(y, m - 1, d).getDay() + 6) % 7), x = YMD(y, m, d); return { x: { h: x.h + '，' + t.h, p: x.p + ', ' + t.p, v: t.v + ', ' + x.v }, parts: [yearH(y), M(m).h, H(d).h, t.h] }; });
const orderNum = order(() => { const n = pick([21, 23, 24, 25, 26, 27, 28, 29]); return { x: N(n), parts: ['二', '十', DH[n % 10]] }; });
const answerIt = () => { // Which reply fits the question?
  const [y, m, d] = rDate(), w = rnd(7), R = [H(d), MD(m, d), T(w), { ...MD(m, d), h: '我的生日是' + MD(m, d).h, p: 'wǒ de shēngrì shì ' + MD(m, d).p, v: 'Sinh nhật tôi là ' + MD(m, d).v }, Y(new Date().getFullYear())], i = pick([0, 2, 3, 4]), q = ASK[i];
  const o = [R[i], ...mix([0, 2, 3, 4].filter(k => k !== i).map(k => R[k]))].slice(0, 4); return { k: 'dap', t: 'Chọn câu trả lời hợp với câu hỏi', f: 'h', big: q.h, bigP: q.p, bigV: q.v, noi: q.h, o: mix(o.map((r, n) => ({ t: r.h, ok: n === 0 }))), x: R[i] };
};

const ZONES = [
  { id: 'hanoi', ten: 'Hà Nội', cn: '河内', py: 'Hénèi', bai: 'Số đếm 1 – 10', chao: 'Mình khởi hành từ Hồ Gươm! Muốn đọc ngày tháng, trước hết phải thuộc số đếm.',
    the: [{ t: '一 đến 五', x: range(1, 5).map(N), tip: '一 二 三 là một, hai, ba nét ngang. 四 giống cái cửa sổ có rèm.' }, { t: '六 đến 十', x: range(6, 10).map(N), tip: '四 sì (4, thanh nặng xuống) và 十 shí (10, thanh đi lên) rất dễ lẫn. Nghe kỹ nhé!' }],
    gen: [ofNum(N, 1, 10), ofNum(N, 1, 10), tone(range(1, 10).map(N))] },
  { id: 'quelam', ten: 'Quế Lâm', cn: '桂林', py: 'Guìlín', bai: 'Số đếm 11 – 31', chao: 'Một tháng có tới 31 ngày. Ghép số như xếp hình là đọc được hết!',
    the: [{ t: '11 đến 19: 十 + số', x: [11, 12, 15, 19].map(N), tip: 'Giống “mười một, mười hai”: 十一, 十二.' }, { t: '20 đến 31: số + 十 + số', x: [20, 21, 25, 30, 31].map(N), tip: '二十五 là hai – mười – năm, tức là 25. Chú ý 十二 là 12, còn 二十 là 20.' }],
    gen: [ofNum(N, 11, 31), ofNum(N, 11, 31), () => choice(pick(four), N(pick([12, 20, 13, 30, 21])), [12, 20, 13, 30, 21, 31].map(N)), orderNum] },
  { id: 'thanhdo', ten: 'Thành Đô', cn: '成都', py: 'Chéngdū', bai: 'Tháng 月', chao: 'Gấu trúc kung fu dạy mình 12 tháng đây. Chỉ cần: số + 月!',
    the: [{ t: 'Số + 月 yuè', x: [1, 2, 3, 4, 6].map(M), tip: '月 vẽ hình mặt trăng khuyết. Một vòng trăng là một tháng.' }, { t: 'Nửa cuối năm', x: [7, 8, 10, 11, 12].map(M), tip: 'Tháng 2 là 二月, không nói 两月. 两个月 lại có nghĩa là “hai tháng”.' }],
    gen: [ofNum(M, 1, 12), ofNum(M, 1, 12), ofNum(M, 1, 12), nextMonth] },
  { id: 'taytang', ten: 'Tây Tạng', cn: '西藏', py: 'Xīzàng', bai: 'Ngày 号 và 日', chao: 'Lên tới cung Potala rồi! Ở đây mình học cách nói ngày trong tháng.',
    the: [{ t: 'Nói chuyện: số + 号 hào', x: [1, 5, 10, 22, 31].map(H), tip: 'Khi trò chuyện, người Trung Quốc hầu như luôn dùng 号.' }, { t: 'Văn viết: số + 日 rì', x: [W('一月一日', 'yī yuè yī rì', 'ngày 1 tháng 1'), W('日', 'rì', 'ngày; mặt trời')], tip: '日 vẽ hình mặt trời. Giấy tờ, sách báo, lịch in đều viết 日.' }, { t: 'Tháng đứng trước ngày', x: [[1, 1], [3, 8], [10, 20]].map(a => MD(...a)), tip: 'Ngược với tiếng Việt: nói tháng trước, ngày sau.' }],
    gen: [ofNum(H, 1, 31), monthDay, monthDay, nextDay] },
  { id: 'thaonguyen', ten: 'Thảo nguyên Nội Mông', cn: '内蒙古', py: 'Nèiměnggǔ', bai: 'Thứ trong tuần 星期', chao: 'Thảo nguyên rộng mênh mông! Đếm cừu, đếm ngựa, rồi đếm các ngày trong tuần nào.',
    the: [{ t: 'Thứ Hai đến thứ Năm', x: [0, 1, 2, 3].map(T), tip: 'Lệch một số với tiếng Việt: thứ Hai là 星期一. Lấy số của mình trừ đi 1!' }, { t: 'Cuối tuần', x: [4, 5, 6].map(T).concat(W('周末', 'zhōumò', 'cuối tuần')), tip: 'Chủ nhật là 星期天, không có 星期七. Văn viết dùng 星期日.' }],
    gen: [() => { const i = rnd(7); return choice(pick(four), T(i), range(0, 6).map(T)); }, () => { const i = rnd(7); return choice(pick(['nghe', 'doc', 'viet']), T(i), range(0, 6).map(T)); }, nextWeek] },
  { id: 'tayan', ten: 'Tây An', cn: '西安', py: "Xī'ān", bai: 'Hôm qua, hôm nay, ngày mai', chao: 'Đội quân đất nung canh giữ thời gian. Mình học cách nói quá khứ và tương lai nhé.',
    the: [{ t: 'Năm ngày quanh hôm nay', x: DAYS, tip: '前 là trước, 后 là sau. 前天 là hôm kia, 后天 là ngày kia.' }, { t: 'Tuần và tháng', x: SPAN, tip: '上 (trên) là đã qua, 下 (dưới) là sắp tới, như lật lịch từ trên xuống dưới.' }],
    gen: [ofList(DAYS), ofList(DAYS), ofList(SPAN), nextWeek, nextDay] },
  { id: 'thuonghai', ten: 'Thượng Hải', cn: '上海', py: 'Shànghǎi', bai: 'Năm 年', chao: 'Thành phố của tương lai! Mình học đọc năm, dễ lắm: đọc từng chữ số một.',
    the: [{ t: 'Đọc từng chữ số + 年 nián', x: [2027, 2020, 1999].map(Y), tip: '2027 là 二零二七年, không đọc “hai nghìn không trăm…”.' }, { t: 'Năm ngoái, năm nay, sang năm', x: YEARS, tip: 'Cẩn thận: năm ngoái là 去年, không phải 昨年.' }],
    gen: [() => { const y = 1985 + rnd(50); return choice(pick(['nghe', 'doc', 'viet']), Y(y), [y + 1, y - 1, y + 10, y - 10, y + 2].map(Y)); }, () => { const y = 1985 + rnd(50); return choice(pick(['nghe', 'viet']), Y(y), [y + 1, y - 1, y + 10, y - 10, y + 2].map(Y)); }, ofList(YEARS), nextYear] },
  { id: 'backinh', ten: 'Bắc Kinh', cn: '北京', py: 'Běijīng', bai: 'Ngày tháng năm đầy đủ', chao: 'Tới Cố Cung rồi! Giờ ghép tất cả lại: năm, tháng, ngày, thứ.',
    the: [{ t: 'Từ lớn tới nhỏ', x: [YMD(2027, 1, 1), YMD(2026, 10, 20)], tip: 'Năm → tháng → ngày → thứ. Cứ cái lớn nói trước.' }, { t: 'Hỏi và trả lời', x: ASK, tip: '几 là “mấy”. Muốn trả lời, chỉ cần thay 几 bằng con số.' }],
    gen: [fullDate, fullDate, orderFull, orderLong, answerIt, ofList(ASK)] },
  { id: 'truongthanh', ten: 'Vạn Lý Trường Thành', cn: '万里长城', py: 'Wànlǐ Chángchéng', bai: 'Thử thách cuối', chao: 'Trường Thành đây rồi! Trả lời đúng để thắp sáng các tháp lửa nhé.', cuoi: true, the: [], gen: [] }
];
ZONES[8].gen = ZONES.slice(0, 8).flatMap(z => z.gen.slice(0, 3)).concat(orderLong, answerIt, fullDate);
const SO_CAU = z => z.cuoi ? 15 : 10, QUA = z => z.cuoi ? 11 : 7;
function makeRun(z) { // No two equal questions in one visit
  const out = [], seen = new Set(), gens = []; let guard = 0;
  while (out.length < SO_CAU(z) && guard++ < 400) { if (!gens.length) gens.push(...mix(z.gen)); const q = gens.pop()(), key = q.k + q.x.h + q.big; if (seen.has(key)) continue; seen.add(key); q.z = z.id; out.push(q); }
  return out;
}
// Red envelopes hidden on the islands, two each
const LIXI = [
  ['元旦', 'Yuándàn', 'Tết Dương lịch', '一月一号'], ['新年快乐！', 'xīnnián kuàilè!', 'Chúc mừng năm mới!', ''], ['情人节', 'Qíngrén Jié', 'Lễ Tình nhân', '二月十四号'], ['妇女节', 'Fùnǚ Jié', 'Quốc tế Phụ nữ', '三月八号'], ['愚人节', 'Yúrén Jié', 'Cá tháng Tư', '四月一号'], ['劳动节', 'Láodòng Jié', 'Quốc tế Lao động', '五月一号'],
  ['儿童节', 'Értóng Jié', 'Quốc tế Thiếu nhi', '六月一号'], ['教师节', 'Jiàoshī Jié', 'Ngày Nhà giáo ở Trung Quốc', '九月十号'], ['国庆节', 'Guóqìng Jié', 'Quốc khánh Trung Quốc', '十月一号'], ['越南国庆节', 'Yuènán Guóqìng Jié', 'Quốc khánh Việt Nam', '九月二号'], ['圣诞节', 'Shèngdàn Jié', 'Giáng sinh', '十二月二十五号'], ['生日快乐！', 'shēngrì kuàilè!', 'Chúc mừng sinh nhật!', ''],
  ['春节', 'Chūnjié', 'Tết Nguyên đán', '农历正月初一'], ['元宵节', 'Yuánxiāo Jié', 'Rằm tháng Giêng', '农历正月十五'], ['端午节', 'Duānwǔ Jié', 'Tết Đoan ngọ', '农历五月初五'], ['中秋节', 'Zhōngqiū Jié', 'Tết Trung thu', '农历八月十五'], ['周末愉快！', 'zhōumò yúkuài!', 'Cuối tuần vui vẻ!', ''], ['明天见！', 'míngtiān jiàn!', 'Mai gặp nhé!', '']
];
if (typeof module !== 'undefined') module.exports = { ZONES, makeRun, SO_CAU, QUA, LIXI, N, M, H, T, Y, YMD };
