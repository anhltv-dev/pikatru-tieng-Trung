// Catalog of revision rounds, newest first. Each round is one file in packs/ plus its voice clips in audio/<id>/.
// A land with more than 15 questions plays 12 per run; every restart after a win brings the next 12 (runOf in js/game.js).
// subjects: n = number of questions, lands = number of lands used (both checked by cong-cu/kiem_tra_cau_hoi.js)
var PACKS = [
  { id: '2027-01-hoc-ki-1', title: 'Ôn cả học kì 1', v: 2,
    subjects: [{ name: 'Tiếng Việt', icon: '📖', n: 30, lands: 1 }, { name: 'Lịch sử và Địa lí', icon: '🗺️', n: 24, lands: 2 }, { name: 'Toán', icon: '🔢', n: 30, lands: 1 },
      { name: 'Khoa học', icon: '🔬', n: 12, lands: 1 }, { name: 'Công nghệ', icon: '⚙️', n: 9, lands: 1 }] },
  { id: '2026-12-khoa-hoc-cong-nghe', title: 'Đợt ôn tháng 12/2026', v: 1, key: 'daoTriThuc.v1',
    subjects: [{ name: 'Khoa học', icon: '🔬', n: 37, lands: 4 }, { name: 'Công nghệ', icon: '⚙️', n: 17, lands: 2 }] }
];
// current choice: PICK.pack = catalog entry, PICK.subject = '' (whole round) or one subject name
var PICK = (function () {
  var c = []; if (typeof module === 'undefined') try { c = JSON.parse(localStorage.getItem('daoTriThuc.chon')) || []; } catch (e) { }
  var p = PACKS.filter(function (k) { return k.id === c[0]; })[0], s = p && p.subjects.some(function (k) { return k.name === c[1]; }) ? c[1] : '';
  return { pack: p || PACKS[0], subject: s, chosen: !!p };
})();
// every round and every subject keeps its own score; the first round keeps the original key so old progress survives
function saveKey(p, subject) { return (p.key || 'daoTriThuc.' + p.id) + (subject ? '.' + subject : ''); }
if (typeof module !== 'undefined') module.exports = PACKS;
else document.write('<script src="packs/' + PICK.pack.id + '.js?v=' + PICK.pack.v + '"><\/script>');
