// Catalog of revision rounds, newest first. Each round is one file in packs/ plus its voice clips in audio/<id>/.
// A land with more than 15 questions plays 12 per run; every restart after a win brings the next 12 (runOf in js/game.js).
// subjects: n = number of questions, lands = number of lands used (both checked by cong-cu/kiem_tra_cau_hoi.js)
var PACKS = [
  { id: '2026-12-tin-hoc-10', title: 'Ôn thi Tin học học kì 1', v: 3,
    subjects: [{ name: 'Tin học', icon: '🐍', n: 117, lands: 6 }] }
];
// current choice: PICK.pack = catalog entry, PICK.subject = '' (whole round) or one subject name
var PICK = (function () {
  var c = []; if (typeof module === 'undefined') try { c = JSON.parse(localStorage.getItem('daoPython.chon')) || []; } catch (e) { }
  var p = PACKS.filter(function (k) { return k.id === c[0]; })[0], s = p && p.subjects.some(function (k) { return k.name === c[1]; }) ? c[1] : '';
  return { pack: p || PACKS[0], subject: s, chosen: !!p };
})();
// every round and every subject keeps its own score; the first round keeps the original key so old progress survives
function saveKey(p, subject) { return (p.key || 'daoPython.' + p.id) + (subject ? '.' + subject : ''); }
if (typeof module !== 'undefined') module.exports = PACKS;
else document.write('<script src="packs/' + PICK.pack.id + '.js?v=' + PICK.pack.v + '"><\/script>');
