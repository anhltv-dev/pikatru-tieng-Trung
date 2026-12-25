// Online corner for Mun's game (owner 2026-12-26): nickname, one chat room for everyone holding the game link,
// who is playing now, a win announcement other players can cheer, and the big celebration screen.
// Data lives in the owner's Firebase Realtime Database under /daoPython (rules: cong-cu/luat_firebase_dao_python.json).
var Online = (function () {
  'use strict';
  // the same file serves Bánh Mỳ's Đảo Tri Thức: that page sets window.ONLINE_CFG (own room, words and storage keys)
  var C = Object.assign({ room: 'daoPython', ns: 'daoPython', game: 'Đảo Python', win: 'PHÁ ĐẢO PYTHON', winMsg: 'phá đảo Python',
    quick: ['Chào cả nhà! 👋', 'Cố lên! 💪', 'Câu này khó quá 😵', 'Mình qua vùng mới rồi! 🎉', 'Hẹn gặp ở hang Rắn Bấc 🐍'],
    cheers: ['Chúc mừng! 🎉', 'Đỉnh quá! 🏆', 'Giỏi quá đi! 👏', 'Huyền thoại Python! 🐍👑'], suggest: null }, window.ONLINE_CFG || {});
  var DB = (window.ONLINE_TEST || 'https://banhmy-study-default-rtdb.asia-southeast1.firebasedatabase.app') + '/' + C.room;
  // ?thu=... : test messages are tagged and hidden from everyone not testing, so tests never litter the real room
  var TEST = /[?&]thu=/.test(location.search), TK = { '': 'thu', win: 'thuw', cheer: 'thuc' };
  var NAME = C.ns + '.ten', ID = C.ns + '.id', MAXN = 16, MAXM = 120;
  var me = { id: get(ID), name: get(NAME) || '' }, msgs = [], seen = {}, on = {}, ready = false, open = false, unread = 0, lastSend = 0, srvT = 0, beat, hooks = {};
  if (!me.id) { me.id = 'p' + Math.random().toString(36).slice(2, 12); set(ID, me.id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  // ---------- words kids should not send ----------
  var BAD = /(đ[ịi]t|l[ồo]n|c[ặa]c|đ[ée]o|\bđm+\b|\bdm+\b|\bvcl\b|\bvl\b|\bclm\b|\bcc\b|\bdcm\b|\bđcm\b|\bvkl\b|\bcmm\b|ch[óo] ch[ếe]t|\bfuck|\bshit|\bbitch)/gi;
  function tidy(s, n) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n).replace(BAD, function (w) { return '*'.repeat(w.length); }); }

  // ---------- styles ----------
  var css = '' +
    '#onBtn{position:fixed;right:10px;top:42%;z-index:60;border:0;border-radius:18px;padding:9px 12px;font:800 16px system-ui;background:#fff;color:#235;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer}' +
    '#onBtn b{background:#ff3b6b;color:#fff;border-radius:10px;padding:0 6px;margin-left:4px;font-size:13px}#onBtn i{font-style:normal;color:#18a058;font-size:13px}' +
    '#onTick{position:fixed;right:10px;top:calc(42% + 48px);z-index:60;max-width:min(320px,70vw);background:rgba(255,255,255,.95);color:#223;border-radius:14px;padding:7px 11px;font:700 14px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.3);opacity:0;transform:translateX(30px);transition:.35s;pointer-events:none}#onTick.on{opacity:1;transform:none}' +
    '#onBox{position:fixed;right:10px;top:10px;bottom:10px;width:min(380px,calc(100vw - 20px));z-index:90;background:#fffdf6;color:#223;border-radius:18px;box-shadow:0 10px 40px rgba(0,0,0,.5);display:none;flex-direction:column;font:15px system-ui;overflow:hidden}#onBox.on{display:flex}' +
    '#onBox header{background:linear-gradient(90deg,#2e7cf6,#22c1a4);color:#fff;padding:10px 14px;font-weight:800;display:flex;align-items:center;gap:8px}#onBox header span{flex:1}#onBox header button{border:0;background:rgba(255,255,255,.25);color:#fff;border-radius:10px;font-size:18px;width:34px;height:34px;cursor:pointer}' +
    '#onWho{padding:6px 12px;font-size:13px;color:#456;background:#eef6ff;border-bottom:1px solid #dde}' +
    '#onList{flex:1;overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;padding:10px 12px;display:flex;flex-direction:column;gap:6px}' +
    '.om{max-width:85%;padding:6px 10px;border-radius:14px;background:#eef1f7;align-self:flex-start;word-wrap:break-word}.om u{display:block;text-decoration:none;font-size:12px;font-weight:800;color:#2e7cf6}.om.mine{align-self:flex-end;background:#d8f5e3}.om.mine u{color:#18a058}' +
    '.om.win{align-self:stretch;max-width:none;background:linear-gradient(90deg,#ffe36e,#ffb347);font-weight:800;text-align:center}.om.cheer{background:#ffe1ef}' +
    '#onForm{display:flex;gap:6px;padding:8px;border-top:1px solid #dde}#onForm input{flex:1;min-width:0;border:2px solid #cfd8e6;border-radius:12px;padding:8px 10px;font:16px system-ui}#onForm button{border:0;border-radius:12px;background:#2e7cf6;color:#fff;font:800 15px system-ui;padding:0 14px;cursor:pointer}' +
    '#onQuick{display:flex;gap:6px;padding:0 8px 8px;flex-wrap:wrap}#onQuick button{border:0;border-radius:12px;background:#eef1f7;padding:5px 9px;font:14px system-ui;cursor:pointer}' +
    '#onName{position:fixed;inset:0;z-index:95;background:rgba(10,20,50,.6);display:none;align-items:center;justify-content:center}#onName.on{display:flex}' +
    '#onName div{background:#fffdf6;color:#223;border-radius:20px;padding:22px;width:min(380px,90vw);text-align:center;font:16px system-ui;box-shadow:0 10px 40px rgba(0,0,0,.5)}#onName h3{margin:0 0 6px;font-size:22px}#onName p{margin:0 0 12px;color:#567;font-size:14px}' +
    '#onName input{width:100%;box-sizing:border-box;border:3px solid #2e7cf6;border-radius:14px;padding:10px;font:700 20px system-ui;text-align:center}#onName button{margin-top:12px;border:0;border-radius:14px;background:linear-gradient(90deg,#2e7cf6,#22c1a4);color:#fff;font:800 18px system-ui;padding:10px 26px;cursor:pointer}#onName em{display:block;color:#d33;font-size:13px;min-height:18px;margin-top:6px;font-style:normal}' +
    '#onBan{position:fixed;left:50%;top:14px;transform:translate(-50%,-160%);z-index:92;background:linear-gradient(90deg,#ffd84d,#ff9f43,#ff6b9a);color:#3a1d00;border-radius:20px;padding:12px 16px;font:800 17px system-ui;box-shadow:0 8px 30px rgba(0,0,0,.45);text-align:center;transition:transform .5s cubic-bezier(.2,1.6,.4,1);max-width:92vw}#onBan.on{transform:translate(-50%,0)}' +
    '#onBan .r{display:flex;gap:6px;justify-content:center;margin-top:8px;flex-wrap:wrap}#onBan button{border:0;border-radius:12px;background:#fff;color:#c2410c;font:800 14px system-ui;padding:6px 10px;cursor:pointer}' +
    '#onBox input,#onName input{-webkit-user-select:text;user-select:text;touch-action:manipulation}#onBox,#onName,#onBan{touch-action:manipulation}' +
    '#onFx{position:fixed;inset:0;z-index:88;pointer-events:none;display:none}#onFx.on{display:block}' +
    '#onCel{position:fixed;inset:0;z-index:89;pointer-events:none;display:none;align-items:center;justify-content:center;flex-direction:column;text-align:center}#onCel.on{display:flex}' +
    '#onCel .t{font:900 clamp(34px,9vw,96px) system-ui;color:#fff;-webkit-text-stroke:3px #7a2cff;text-shadow:0 0 18px #ffde59,0 0 40px #ff6b9a;animation:onPop 1s cubic-bezier(.2,1.8,.4,1) both,onGlow 1.2s ease-in-out infinite alternate}' +
    '#onCel .s{margin-top:10px;font:800 clamp(18px,4vw,34px) system-ui;color:#fff;text-shadow:0 2px 8px #000;animation:onPop 1s .5s both}#onCel .c{font-size:clamp(60px,16vw,150px);animation:onSpin 1.6s cubic-bezier(.2,1.6,.4,1) both}' +
    '@keyframes onPop{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}@keyframes onGlow{from{filter:hue-rotate(0)}to{filter:hue-rotate(70deg) brightness(1.2)}}@keyframes onSpin{from{transform:scale(0) rotate(-540deg)}to{transform:none}}';
  var st = el('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- DOM ----------
  var btn = el('button'); btn.id = 'onBtn'; btn.innerHTML = '💬 Chat';
  var tick = el('div'); tick.id = 'onTick';
  var box = el('div'); box.id = 'onBox'; box.innerHTML = '<header><span>💬 Phòng chat ' + C.game + '</span><button id="onRn" title="Đổi tên">✏️</button><button id="onX" title="Đóng">✕</button></header><div id="onWho"></div><div id="onList"></div><div id="onForm"><input id="onIn" maxlength="' + MAXM + '" placeholder="Nhắn cho mọi người…" autocomplete="off"><button id="onSend">Gửi</button></div><div id="onQuick"></div>';
  var nameBox = el('div'); nameBox.id = 'onName'; nameBox.innerHTML = '<div><h3>👋 Bạn tên là gì?</h3><p>Nhập tên hoặc biệt danh để mọi người đang chơi nhận ra bạn và chat cùng nhau.</p><input id="onNm" maxlength="' + MAXN + '" placeholder="Ví dụ: Mun" autocomplete="off"><em id="onErr"></em><button id="onOk">Vào đảo! 🚀</button></div>';
  var ban = el('div'); ban.id = 'onBan';
  var fx = el('canvas'); fx.id = 'onFx';
  var cel = el('div'); cel.id = 'onCel';
  // inside #root, so the phone-upright rotation of the game turns these too
  function host() { return $('root') || document.body; }
  function VW() { return host().clientWidth || innerWidth; } function VH() { return host().clientHeight || innerHeight; }
  function mount() { [btn, tick, box, nameBox, ban, fx, cel].forEach(function (e) { host().appendChild(e); }); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  var QUICK = C.quick, CHEERS = C.cheers;

  // ---------- network ----------
  function url(p, q) { return DB + p + '.json' + (q ? '?' + q : ''); }
  function send(p, data, method) { return fetch(url(p), { method: method || 'POST', body: JSON.stringify(data), keepalive: method === 'DELETE' }).then(function (r) { return r.ok; }).catch(function () { return false; }); }
  function stream(p, q, fn) {
    if (!window.EventSource) return; var es, wait = 2000;
    (function go() {
      es = new EventSource(url(p, q));
      function h(e) { try { var d = JSON.parse(e.data); fn(d.path, d.data, e.type); wait = 2000; } catch (x) { } }
      es.addEventListener('put', h); es.addEventListener('patch', h);
      es.onerror = function () { if (es.readyState === 2) { setTimeout(go, wait); wait = Math.min(wait * 2, 60000); } };
    })();
  }
  function start() {
    if (start.done || !me.name) return; start.done = true;
    stream('/chat', 'orderBy=%22$key%22&limitToLast=40', function (path, data, type) {
      if (path === '/') { if (!data) return; Object.keys(data).sort().forEach(function (k) { add(k, data[k], !ready); }); ready = true; render(); return; }
      var k = path.slice(1).split('/')[0]; if (k && data && typeof data === 'object' && data.n) { add(k, data, false); render(); }
    });
    stream('/on', '', function (path, data) {
      if (path === '/') on = data || {}; else { var k = path.slice(1).split('/')[0]; if (data === null) delete on[k]; else if (path.split('/').length === 2) on[k] = data; }
      if (on[me.id] && on[me.id].t) srvT = on[me.id].t; who();
    });
    heart(); beat = setInterval(heart, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) heart(); });
    addEventListener('pagehide', function () { send('/on/' + me.id, null, 'DELETE'); });
  }
  function heart() { if (!document.hidden) send('/on/' + me.id, { n: me.name, t: { '.sv': 'timestamp' } }, 'PUT'); }
  function live() { var now = srvT || Date.now(); return Object.keys(on).filter(function (k) { return on[k] && on[k].n && now - on[k].t < 90000; }).map(function (k) { return on[k].n; }); }
  function who() {
    var l = live(); btn.innerHTML = '💬 Chat ' + (l.length ? '<i>● ' + l.length + '</i>' : '') + (unread ? '<b>' + unread + '</b>' : '');
    $('onWho') && ($('onWho').textContent = l.length ? '🟢 Đang chơi: ' + l.join(', ') : 'Chưa thấy ai khác đang chơi.');
  }

  // ---------- messages ----------
  function add(k, m, old) {
    if (seen[k] || !m || !m.n || !m.m) return; seen[k] = 1;
    if (/^thu/.test(m.k || '')) { if (!TEST) return; m = Object.assign({}, m, { k: { thuw: 'win', thuc: 'cheer' }[m.k] || '' }); } msgs.push({ k: k, n: m.n, m: m.m, t: m.t, kind: m.k || '', to: m.to || '' }); if (msgs.length > 80) msgs.shift();
    if (old) return; var mine = m.n === me.name, fresh = !srvT || Math.abs((m.t || 0) - srvT) < 180000;
    if (!open && !mine) { unread++; who(); flash(m.k === 'win' ? '🏆 ' + m.n + ' vừa phá đảo!' : m.n + ': ' + m.m); if (window.Sound && Sound.fx) Sound.fx('pop'); }
    if (!fresh) return;
    if (m.k === 'win' && !mine) cheerBanner(m.n);
    if (m.k === 'cheer' && m.to === me.name && !mine) gotCheer(m.n, m.m);
  }
  function render() {
    var L = $('onList'); if (!L) return; L.textContent = '';
    msgs.forEach(function (m) {
      var d = el('div', 'om' + (m.n === me.name ? ' mine' : '') + (m.kind === 'win' ? ' win' : m.kind === 'cheer' ? ' cheer' : ''));
      if (m.kind === 'win') d.textContent = '🏆 ' + m.n + ' ' + m.m;
      else { d.appendChild(el('u', '', m.n + (m.kind === 'cheer' && m.to ? ' → ' + m.to : ''))); d.appendChild(document.createTextNode(m.m)); }
      L.appendChild(d);
    });
    L.scrollTop = L.scrollHeight;
  }
  var tickT; function flash(t) { tick.textContent = t; tick.classList.add('on'); clearTimeout(tickT); tickT = setTimeout(function () { tick.classList.remove('on'); }, 6000); }
  function post(m, kind, to) {
    m = tidy(m, MAXM); if (!m || !me.name) return false; var now = Date.now(); if (now - lastSend < 1500) return false; lastSend = now;
    var d = { n: me.name, m: m, t: { '.sv': 'timestamp' } }; if (kind || TEST) d.k = TEST ? TK[kind || ''] : kind; if (to) d.to = tidy(to, MAXN);
    send('/chat', d).then(function (ok) { if (!ok) flash('⚠️ Chưa gửi được, kiểm tra mạng nhé.'); }); return true;
  }

  // ---------- chat box ----------
  function show(v) {
    open = v; box.classList.toggle('on', v);
    if (v) { if (!me.name) { show(false); return ask(function () { show(true); }); } unread = 0; who(); render(); if (hooks.open) hooks.open(); setTimeout(function () { if (!('ontouchstart' in window)) $('onIn').focus(); }, 50); }
    else if (hooks.close) hooks.close();
  }
  btn.onclick = function () { show(!open); };
  document.addEventListener('click', function (e) {
    if (e.target.id === 'onX') show(false);
    if (e.target.id === 'onRn') { show(false); ask(function () { show(true); }); }
    if (e.target.id === 'onSend') { if (post($('onIn').value)) $('onIn').value = ''; }
    if (e.target.dataset && e.target.dataset.q) post(e.target.dataset.q);
    if (e.target.dataset && e.target.dataset.ch) { post(e.target.dataset.ch, 'cheer', e.target.dataset.to); ban.classList.remove('on'); burstAt(VW() / 2, 70, 60); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.id === 'onIn') { e.stopPropagation(); if (e.key === 'Enter' && post(e.target.value)) e.target.value = ''; if (e.key === 'Escape') show(false); }
    if (e.target.id === 'onNm') { e.stopPropagation(); if (e.key === 'Enter') okName(); }
  }, true);
  function quick() { var q = $('onQuick'); if (!q) return; q.textContent = ''; QUICK.forEach(function (t) { var b = el('button', '', t); b.dataset.q = t; q.appendChild(b); }); }
  setTimeout(quick, 0);

  // ---------- nickname ----------
  var after;
  function ask(cb) { after = cb; nameBox.classList.add('on'); $('onNm').value = me.name || (C.suggest && C.suggest()) || ''; $('onErr').textContent = ''; setTimeout(function () { $('onNm').focus(); }, 50); }
  function okName() {
    var n = tidy($('onNm').value, MAXN); if (n.length < 2) { $('onErr').textContent = 'Tên cần ít nhất 2 chữ nhé.'; return; }
    if (/\*/.test(n)) { $('onErr').textContent = 'Chọn tên khác đẹp hơn nhé 😊'; return; }
    me.name = n; set(NAME, n); nameBox.classList.remove('on'); start(); heart(); who(); var c = after; after = null; if (c) c();
  }
  document.addEventListener('click', function (e) { if (e.target.id === 'onOk') okName(); });

  // ---------- someone else won ----------
  var banT;
  function cheerBanner(n) {
    ban.textContent = ''; ban.appendChild(el('div', '', '🏆 ' + n + ' vừa ' + C.win + '! 🎆'));
    var r = el('div', 'r'); CHEERS.forEach(function (c) { var b = el('button', '', c); b.dataset.ch = c; b.dataset.to = n; r.appendChild(b); }); ban.appendChild(r);
    ban.classList.add('on'); clearTimeout(banT); banT = setTimeout(function () { ban.classList.remove('on'); }, 20000);
    party(3500); fanfare(0.5);
  }
  // ---------- a cheer for me ----------
  function gotCheer(from, m) { celebrate('💌 ' + from, m, 5000, '🎊'); if (window.Sound && Sound.fx) Sound.fx('gem'); }

  // ---------- fireworks + confetti on a 2D overlay ----------
  var ctx, parts = [], fxEnd = 0, raf = 0, COLS = ['#ff3b6b', '#ffd84d', '#4dd2ff', '#7dff8f', '#c77dff', '#ff9f43', '#ffffff'];
  function burstAt(x, y, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = 2 + Math.random() * 6; parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 60 + Math.random() * 40, c: COLS[i % COLS.length], r: 2 + Math.random() * 2.5, g: .08 }); } }
  function confetti(n) { for (var i = 0; i < n; i++) parts.push({ x: Math.random() * VW(), y: -20 - Math.random() * VH() * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, life: 400, c: COLS[i % COLS.length], r: 4 + Math.random() * 4, g: .02, rot: Math.random() * 6, conf: 1 }); }
  function party(ms) {
    if (!ctx) ctx = fx.getContext('2d'); fx.width = VW(); fx.height = VH(); fx.classList.add('on'); fxEnd = Math.max(fxEnd, performance.now() + ms); confetti(Math.min(220, VW() / 4));
    if (!raf) raf = requestAnimationFrame(step);
  }
  var nextB = 0;
  function step(t) {
    ctx.clearRect(0, 0, fx.width, fx.height);
    if (t < fxEnd && t > nextB) { nextB = t + 260 + Math.random() * 300; burstAt(VW() * (.15 + Math.random() * .7), VH() * (.12 + Math.random() * .4), 70); if (window.Sound && Sound.fx) Sound.fx('firework'); if (Math.random() < .3) confetti(40); }
    parts = parts.filter(function (p) { return --p.life > 0 && p.y < VH() + 30; });
    parts.forEach(function (p) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; if (!p.conf) { p.vx *= .985; p.vy *= .985; }
      ctx.globalAlpha = p.conf ? 1 : Math.min(1, p.life / 40); ctx.fillStyle = p.c;
      if (p.conf) { p.rot += .1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
    if (parts.length || t < fxEnd) raf = requestAnimationFrame(step); else { raf = 0; fx.classList.remove('on'); }
  }
  // a short trumpet tune (own audio context so it works whatever the game's sound state is)
  var ac;
  function fanfare(vol) {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
    var N = [[523, 0, .16], [659, .16, .16], [784, .32, .16], [1047, .48, .5], [784, .98, .16], [1047, 1.14, .9]], t0 = ac.currentTime + .05, v = (vol || 1) * .16;
    N.forEach(function (n) { [1, 2].forEach(function (h, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = n[0] * h; g.gain.setValueAtTime(0, t0 + n[1]); g.gain.linearRampToValueAtTime(v / (i + 1), t0 + n[1] + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + n[1] + n[2]); o.connect(g); g.connect(ac.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + .05); }); });
  }
  var celT;
  function celebrate(big, small, ms, icon) {
    cel.textContent = ''; cel.appendChild(el('div', 'c', icon || '🏆')); cel.appendChild(el('div', 't', big)); if (small) cel.appendChild(el('div', 's', small));
    cel.classList.add('on'); clearTimeout(celT); celT = setTimeout(function () { cel.classList.remove('on'); }, ms || 7000); party((ms || 7000) + 1500); fanfare(1);
  }

  return {
    name: function () { return me.name; }, ask: ask, start: start, post: post, open: function () { show(true); }, isOpen: function () { return open; },
    hooks: hooks, celebrate: celebrate, party: party,
    won: function (score, title) { celebrate(me.name + ' PHÁ ĐẢO!', '🏆 ' + title + ' · ⭐ ' + score + ' điểm', 7000); post('đã ' + C.winMsg + '! ⭐ ' + score + ' điểm · ' + title, 'win'); }
  };
})();
if (Online.name()) Online.start();
