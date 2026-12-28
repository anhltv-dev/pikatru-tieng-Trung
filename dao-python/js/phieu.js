// Exam paper look (Microsoft Forms style) for the practice-exam questions, and the full mock exam: 50 questions, 45 minutes.
var Phieu = (function () {
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  // colours of the Python IDLE editor, as in the pictures of the real exam
  function code(s) {
    return esc(s).replace(/("[^"\n]*"|'[^'\n]*')|\b(for|in|if|elif|else|and|or|not|while)\b|\b(print|range|input|int|float|str)\b|(&gt;&gt;&gt;|^>>>)/gm, function (m, a, b, c, d) { return '<i class="' + (a ? 's' : b ? 'k' : c ? 'b' : 'p') + '">' + m + '</i>'; });
  }
  // one question as on the form; pre = prefix of the option ids
  function html(q) {
    return '<div class="fq"><div class="fh"><b class="fn">' + q.form + '</b><p>' + esc(q.q) + ' <u>*</u> <small>(1 điểm)</small></p>' + (q.code ? '<pre>' + code(q.code) + '</pre>' : '') + '</div>' +
      q.opts.map(function (o, i) { return '<button class="fo" data-o="' + i + '"><s></s>' + (q.mono ? '<pre>' + code(o[0]) + '</pre>' : '<span>' + esc(o[0]) + '</span>') + '</button>'; }).join('') + '</div>';
  }

  // ---------- full mock exam ----------
  var KEY = 'daoPython.thithu', MIN = 45, E = null, box, C = null, tick = 0;
  function put() { try { if (E && !E.done) localStorage.setItem(KEY, JSON.stringify({ end: E.end, a: E.a })); else localStorage.removeItem(KEY); } catch (e) { } }
  function get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  // cfg = { qs, close(), done(list of [id, right]) }
  function open(cfg) {
    C = cfg; box = $('thi'); var old = get(); if (old && old.end < Date.now()) old = null;
    E = { end: old ? old.end : 0, a: old ? old.a : {}, done: false }; box.classList.remove('hide');
    if (E.end) paper(); else intro();
  }
  function intro() {
    box.innerHTML = '<div class="fp fx"><h1>TIN 10 - KIỂM TRA HỌC KỲ I (PYTHON) FOR</h1><p class="fi"><b>Hình thức: Trắc nghiệm<br>Số lượng câu hỏi: ' + C.qs.length + '<br>Thời gian làm bài: ' + MIN + ' phút<br>Lưu ý:<br>- Đây là bài thi thử, làm lại bao nhiêu lần cũng được<br>- Không có gợi ý, không có đọc câu hỏi, giống hệt lúc thi thật<br>- Bài làm chỉ nằm trên máy này, không gửi đi đâu cả</b></p><div class="fe"><button class="fb" data-x="start">Bắt đầu làm bài</button><button class="fb w" data-x="quit">Để sau</button></div></div>'; box.scrollTop = 0;
  }
  function paper() {
    box.innerHTML = '<div class="ft2"><b id="fT"></b><span id="fN"></span><button data-x="quit">Tạm rời</button></div><div class="fp fx"><h1>TIN 10 - KIỂM TRA HỌC KỲ I (PYTHON) FOR</h1><p class="fr2"><u>*</u> Bắt buộc</p>' +
      ['Họ và tên học sinh (như giấy khai sinh)', 'Lớp', 'STT trong bảng điểm'].map(function (t, i) { return '<div class="fq"><div class="fh"><b class="fn">' + (i + 1) + '</b><p>' + t + ' <u>*</u></p></div><input class="ff" autocomplete="off" maxlength="60" placeholder="Nhập câu trả lời của bạn"></div>'; }).join('') +
      C.qs.map(html).join('') + '<div class="fe"><button class="fb" data-x="send">Gửi</button><span id="fW"></span></div></div>';
    box.scrollTop = 0; blocks().forEach(function (b, i) { mark(b, E.a[C.qs[i].id]); }); count(); clearInterval(tick); tick = setInterval(clock, 500); clock();
  }
  function blocks() { return [].slice.call(box.querySelectorAll('.fq')).slice(3); }
  function mark(b, k) { [].forEach.call(b.querySelectorAll('.fo'), function (o) { o.classList.toggle('on', +o.dataset.o === k); }); }
  function count() { $('fN').textContent = 'Đã làm ' + Object.keys(E.a).length + '/' + C.qs.length + ' câu'; }
  function clock() { if (!E || E.done || !$('fT')) return clearInterval(tick); var s = Math.max(0, Math.ceil((E.end - Date.now()) / 1000)); $('fT').textContent = '⏱ ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); $('fT').className = s < 300 ? 'hot' : ''; if (!s) grade(true); }
  function send() {
    var all = [].slice.call(box.querySelectorAll('.fq')), miss = all.filter(function (b, i) { var no = i < 3 ? !b.querySelector('input').value.trim() : E.a[C.qs[i - 3].id] === undefined; b.classList.toggle('miss', no); return no; });
    if (miss.length) { $('fW').textContent = 'Còn ' + miss.length + ' mục chưa điền.'; miss[0].scrollIntoView({ block: 'center' }); return; }
    grade(false);
  }
  function grade(late) {
    clearInterval(tick); E.done = true; put(); var r = C.qs.map(function (q) { var k = E.a[q.id]; return [q.id, k !== undefined && !!q.opts[k][1]]; }), n = r.filter(function (x) { return x[1]; }).length, left = C.qs.filter(function (q) { return E.a[q.id] === undefined; }).length, p = n / C.qs.length * 10;
    C.done(r);
    box.innerHTML = '<div class="fp fx"><h1>' + (late ? 'Hết giờ! ' : '') + 'Kết quả bài thi thử</h1><div class="fs"><b>' + (Math.round(p * 10) / 10) + '</b><span>điểm (thang 10)<br>Đúng ' + n + '/' + C.qs.length + ' câu' + (left ? ', bỏ trống ' + left : '') + '</span></div><p class="fi"><b>' + (p >= 9 ? '🏆 Xuất sắc! Vào phòng thi cứ bình tĩnh như vậy nhé!' : p >= 7 ? '💪 Tốt lắm! Xem lại mấy câu sai bên dưới là vững.' : '🌱 Chưa sao cả! Đọc kĩ lời giải bên dưới rồi thi thử lại nhé.') + '</b></p>' + (n < C.qs.length ? '<p class="fi">Các câu sai đã được ghi vào Sổ tay để ôn lại.</p>' : '') + '<div class="fe"><button class="fb" data-x="again">Thi thử lại</button><button class="fb w" data-x="quit">Quay lại đảo</button></div>' + C.qs.map(html).join('') + '<div class="fe"><button class="fb w" data-x="quit">Quay lại đảo</button></div></div>';
    [].forEach.call(box.querySelectorAll('.fq'), function (b, i) {
      var q = C.qs[i], k = E.a[q.id], ok = r[i][1]; mark(b, k); b.classList.add(ok ? 'good' : 'bad');
      [].forEach.call(b.querySelectorAll('.fo'), function (o, j) { o.disabled = true; if (q.opts[j][1]) o.classList.add('ok'); else if (j === k) o.classList.add('no'); });
      var e = document.createElement('p'); e.className = 'fa'; e.textContent = (ok ? '✅ Đúng. ' : k === undefined ? '⭕ Chưa trả lời. ' : '❌ Sai. ' + (q.opts[k][2] || '') + ' ') + '💡 ' + q.ex; b.appendChild(e);
    }); box.scrollTop = 0;
  }
  function quit() { clearInterval(tick); put(); box.classList.add('hide'); box.innerHTML = ''; var f = C.close; E = null; f(); }
  document.addEventListener('click', function (e) {
    if (!E || !box.contains(e.target)) return; var o = e.target.closest('.fo'), x = e.target.closest('[data-x]');
    if (o && !E.done && E.end) { var b = o.closest('.fq'), i = blocks().indexOf(b); E.a[C.qs[i].id] = +o.dataset.o; mark(b, +o.dataset.o); b.classList.remove('miss'); count(); put(); }
    else if (x) { x = x.dataset.x; if (x === 'quit') quit(); else if (x === 'send') send(); else if (x === 'start') { E.end = Date.now() + MIN * 60000; put(); paper(); } else if (x === 'again') { E = { end: 0, a: {}, done: false }; intro(); } }
  });
  return { html: html, open: open };
})();
