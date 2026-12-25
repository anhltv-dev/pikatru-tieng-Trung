// Animated illustrations ("phim"): one per question id, drawn in code so there are no video files to load.
// Film.add(function (H) { return { id: function () {...} }; }) registers films (js/phim_*.js); H = templates and SVG helpers.
// Templates: F flow of cards, V columns, S sentence with marks, G cards with ticks, TL time line, TR code trace, OUT code + screen, ERR bug hunt; svg() = 480 x 240 scene.
var Film = (function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function dl(d) { return ' style="--d:' + d + 's"'; }
  // ---------- HTML templates ----------
  function F() {
    var a = [].slice.call(arguments), h = ''; a.forEach(function (c, i) { if (i) h += '<i class="ar"' + dl(i * .8 - .3) + '>' + (c[2] || '➜') + '</i>'; h += '<div class="fc"' + dl(i * .8) + '><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></div>'; });
    return '<div class="fl n' + a.length + '">' + h + '</div>';
  }
  function V(a, b, big) {
    function col(c, k) { return '<div class="vc c' + k + '"><h5>' + esc(c[0]) + '</h5>' + c.slice(1).map(function (t, i) { return '<div class="vi"' + dl(.4 + i * 1 + k * .5) + '>' + esc(t) + '</div>'; }).join('') + '</div>'; }
    return '<div class="vs">' + col(a, 0) + col(b, 1) + (big ? col(big, 2) : '') + '</div>';
  }
  function S(text, note, icon) {
    var n = 0, h = esc(text).replace(/\[([^\]]+)\]/g, function (m, t) { return '<mark class="m1"' + dl(.6 + .5 * n++) + '>' + t + '</mark>'; }).replace(/\{([^}]+)\}/g, function (m, t) { return '<mark class="m2"' + dl(.6 + .5 * n++) + '>' + t + '</mark>'; });
    return '<div class="se">' + (icon ? '<div class="ic">' + icon + '</div>' : '') + '<p>' + h + '</p><em' + dl(1.2 + .5 * n) + '>' + esc(note) + '</em></div>';
  }
  function G() { return '<div class="gr n' + arguments.length + '">' + [].slice.call(arguments).map(function (c, i) { return '<div class="gc' + (c[2] === 0 ? ' no' : '') + '"' + dl(i * .45) + '><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span>' + (c[2] === undefined ? '' : '<u>' + (c[2] ? '✅' : '❌') + '</u>') + '</div>'; }).join('') + '</div>'; }
  function TL() { return '<div class="tl"><hr>' + [].slice.call(arguments).map(function (c, i) { return '<div' + dl(.3 + i * .8) + '><b>' + esc(c[1]) + '</b><i></i><strong>' + esc(c[0]) + '</strong><span>' + esc(c[2]) + '</span></div>'; }).join('') + '</div>'; }
  // ---------- SVG helpers ----------
  function svg(b, cls) { return '<svg viewBox="0 0 480 240" class="' + (cls || '') + '">' + b + '</svg>'; }
  function r(x, y, w, h, f, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function c(x, y, q, f, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function p(d, f, o) { return '<path d="' + d + '" fill="' + (f || 'none') + '" ' + (o || '') + '/>'; }
  function l(d, col, w, o) { return p(d, 'none', 'stroke="' + col + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round" ' + (o || '')); }
  function t(s, x, y, z, col, d, o) { return '<text x="' + x + '" y="' + y + '" font-size="' + (z || 20) + '" fill="' + (col || '#1d2350') + '" ' + (o || '') + (d === undefined ? '' : ' class="in" style="--d:' + d + 's"') + '>' + esc(s) + '</text>'; }
  function a(b, cls, st) { return '<g class="' + cls + '" style="' + (st || '') + '">' + b + '</g>'; }
  function inn(b, d) { return a(b, 'in', '--d:' + d + 's'); }
  // moves from (x0,y0) to rest during s seconds after d
  function mv(b, x, y, s, d, loop) { return a(b, loop ? 'mvl' : 'mv', '--x:' + x + 'px;--y:' + y + 'px;--s:' + s + 's;--d:' + (d || 0) + 's'); }
  var SKY = r(0, 0, 480, 240, '#bfe9ff'), PAPER = r(0, 0, 480, 240, '#fffdf4'), CAP = 'text-anchor="middle"';
  function cap(s, d) { return inn(r(0, 208, 480, 32, 'rgba(22,26,58,.82)') + t(s, 240, 230, 18, '#ffe89a'), d === undefined ? 1 : d); }
  function star(x, y, R, f) { var d = ''; for (var i = 0; i < 10; i++) { var k = i % 2 ? R * .382 : R, g = -Math.PI / 2 + i * Math.PI / 5; d += (i ? 'L' : 'M') + (x + k * Math.cos(g)).toFixed(1) + ' ' + (y + k * Math.sin(g)).toFixed(1); } return p(d + 'Z', f); }
  function tree(x, y, k) { return r(x - 4 * k, y - 26 * k, 8 * k, 26 * k, '#8a5a2b') + c(x, y - 38 * k, 19 * k, '#3da34a') + c(x - 11 * k, y - 28 * k, 12 * k, '#4fbb5b') + c(x + 11 * k, y - 28 * k, 12 * k, '#4fbb5b'); }
  function flame(x, y) { return a(p('M' + (x - 14) + ' ' + y + 'q-6 -20 14 -38q20 18 14 38z', '#ff8a1f') + p('M' + (x - 7) + ' ' + y + 'q-2 -12 7 -22q9 10 7 22z', '#ffe04a'), 'fk'); }
  function boat(x, y, col) { return p('M' + (x - 32) + ' ' + y + 'h64l-12 18h-40z', col) + r(x - 2, y - 40, 4, 40, '#5b3a1c') + p('M' + (x + 3) + ' ' + (y - 38) + 'l24 30h-24z', '#fff'); }
  function rain(x, w, h, n) { var s = ''; for (var i = 0; i < n; i++) s += a(l('M' + (x + (i + .5) * w / n) + ' 20l-4 12', '#3f8fe0', 3), 'rn', '--d:' + (i * .37 % 1).toFixed(2) + 's;--y:' + h + 'px'); return s; }
  // ---------- code films ----------
  // a code panel; hl = [[lineIndex, delay, duration], ...] lights a line for a while, bad = line marked as the bug
  function codeBox(lines, hl, bad, fixed, fixAt) {
    var h = lines.map(function (s, i) {
      var marks = (hl || []).filter(function (k) { return k[0] === i; }).map(function (k) { return '<s style="--d:' + k[1] + 's;--t:' + k[2] + 's"></s>'; }).join('');
      var cls = i === bad ? ' class="bad"' : '';
      var fix = i === bad && fixed !== undefined ? '<em style="--d:' + fixAt + 's">' + esc(fixed) + '</em>' : '';
      return '<li' + cls + '>' + marks + '<code>' + (esc(s) || ' ') + '</code>' + fix + '</li>';
    }).join('');
    var w = Math.max.apply(null, lines.map(function (s, i) { return s.length + (i === bad && fixed !== undefined ? Math.max(0, fixed.length + 2 - s.length) : 0); }).concat(12));
    return '<ol class="cb" style="font-size:' + fit(w, lines.length, 19, 6) + 'em">' + h + '</ol>';
  }
  // shrink the font when lines are long or many (sized for a 440 px film, 30 units wide)
  function fit(w, n, cw, rows) { return Math.min(1.15, 1.15 * cw / w, 1.15 * rows / Math.max(rows, n)).toFixed(2); }
  // trace: rows = [[line, 'state', 'printed'], ...]; each row lights its line and appears in the table
  function TR(lines, rows, note) {
    var step = Math.min(1, 7 / Math.max(1, rows.length + 1)), hl = rows.map(function (r, i) { return [r[0], .3 + i * step, step]; });
    var tw = Math.max.apply(null, rows.map(function (r) { return String(r[1]).length + String(r[2] || '').length + 3; }).concat(16)), tb = '<table style="font-size:' + fit(tw, rows.length, 15, 6) + 'em"><tr><th>dòng</th><th>giá trị</th><th>in ra</th></tr>' + rows.map(function (r, i) { return '<tr' + dl(.3 + i * step) + '><td>' + (r[0] + 1) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2] || '') + '</td></tr>'; }).join('') + '</table>';
    return '<div class="cf' + (note ? ' hn' : '') + '">' + codeBox(lines, hl) + '<div class="tr">' + tb + '</div>' + (note ? '<p class="cn"' + dl(.5 + rows.length * step) + '>' + esc(note) + '</p>' : '') + '</div>';
  }
  // screen output: out = lines that appear one by one on a dark console
  function OUT(lines, out, note) {
    var hl = lines.map(function (s, i) { return [i, .2 + i * .45, .45]; }), t0 = .4 + lines.length * .45;
    return '<div class="cf' + (note ? ' hn' : '') + '">' + codeBox(lines, hl) + '<div class="sc" style="font-size:' + fit(Math.max.apply(null, out.map(function (s) { return s.length; }).concat(10)), out.length, 17, 7) + 'em"><b>Màn hình</b>' + out.map(function (s, i) { return '<div' + dl(t0 + i * .6) + '>' + (esc(s) || ' ') + '</div>'; }).join('') + '</div>' + (note ? '<p class="cn"' + dl(t0 + out.length * .6 + .3) + '>' + esc(note) + '</p>' : '') + '</div>';
  }
  // bug hunt: the bad line shakes red, then the corrected line appears under it
  function ERR(lines, bad, fixed, note) {
    return '<div class="cf ce' + (note ? ' hn' : '') + '">' + codeBox(lines, [[bad, .6, 1.4]], bad, fixed, 2) + (note ? '<p class="cn"' + dl(2.8) + '>' + esc(note) + '</p>' : '') + '</div>';
  }
  // ---------- one film per question: registered by js/phim_*.js ----------
  var A = {}, H = { F: F, V: V, S: S, G: G, TL: TL, TR: TR, OUT: OUT, ERR: ERR, svg: svg, r: r, c: c, p: p, l: l, t: t, a: a, inn: inn, mv: mv, cap: cap, star: star, esc: esc, PAPER: PAPER, SKY: SKY, CAP: CAP };
  var STILL = {};
  return {
    add: function (f) { var o = f(H); Object.keys(o).forEach(function (k) { A[k] = o[k]; }); },
    has: function (id) { return !!A[id]; }, get ids() { return Object.keys(A); },
    html: function (id) { return A[id] ? A[id]() : ''; },
    still: function (id) { return STILL[id] ? A[id](true).replace('0 0 480 240', STILL[id]) : ''; },
    // plays in el and starts again every 9 seconds while el stays on screen
    play: function (el, id) { clearInterval(el._film); el.innerHTML = this.html(id); if (!el.innerHTML) return; var me = this; el._film = setInterval(function () { if (!el.isConnected || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return clearInterval(el._film); el.innerHTML = me.html(id); }, 9000); }
  };
})();
if (typeof module !== 'undefined') module.exports = Film;
