// Game loop: first-person controls, quiz sessions, rewards, dragon fight.
(function () {
  'use strict';
  function $(i) { return document.getElementById(i); }
  function show(e, on) { e.classList.toggle('hide', !on); }
  var W = World, C = W.C, TOUCH = matchMedia('(pointer:coarse)').matches, V3 = THREE.Vector3;
  var ACT = ZONES.filter(function (z) { return !z.off; }), NG = ACT.length;   // lands in play and gems needed
  var QS = {}; ACT.forEach(function (z) { z.qs.forEach(function (q) { q.zone = z; QS[q.id] = q; }); });
  var LET = 'ABCDEF', BCOL = ['#ff6b6b', '#4d9dff', '#ffb02e', '#a06bff', '#1fbf8f', '#ff7ac0'];
  function rand(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- save ----------
  var KEY = saveKey(PICK.pack, PICK.subject), COMMON = 'daoPython.chung', S;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function fresh() {
    var z = {}; ACT.forEach(function (k) { z[k.id] = { st: 0, q: [], ok: {}, first: 0, seen: 0, done: false, stars: 0 }; });
    return { score: 0, xu: 0, zones: z, boss: false };
  }
  // big lands play 12 questions per run and move on to the next 12 at every restart, the same on every device
  var RUN = 12, BIG = 15;
  // lands with practice-exam questions (q.form): all of those plus 4 of the older ones, the next 4 at every restart
  function runOf(z) { var n = z.qs.length, ex = z.qs.filter(function (q) { return q.form; }), old = z.qs.filter(function (q) { return !q.form; }); if (ex.length && old.length > 4) { var s = (S.ep || 0) * 4 % old.length; return ex.concat(old.concat(old).slice(s, s + 4)); } if (n <= BIG) return z.qs; var a = (S.ep || 0) * RUN % n; return z.qs.concat(z.qs).slice(a, a + RUN); }
  // queue = questions of this zone not answered yet; keeps the current order and appends new ones
  function queue(z) {
    var o = S.zones[z.id], left = runOf(z).map(function (q) { return q.id; }).filter(function (i) { return !o.ok[i]; }), q = (o.q || []).filter(function (i) { return left.indexOf(i) >= 0; });
    o.q = q.concat(shuffle(left.filter(function (i) { return q.indexOf(i) < 0; }))); o.done = !o.q.length; if (o.done) o.stars = o.stars || 1;
  }
  function load() {
    S = Mi.view(KEY); var com = read(COMMON) || {}, was = read(KEY) || {};   // was: settings from versions without the shared entry
    S = S || fresh(); S.zones = Object.assign(fresh().zones, S.zones); ACT.forEach(queue);
    S.stat = S.stat || {}; S.best = S.best || 0; S.wins = S.wins || 0; S.opts = com.opts || was.opts || {}; S.guide = com.guide || was.guide;
    Object.assign(Sound.opts, S.opts); Mi.open(KEY, S);
  }
  function save() { S.best = Math.max(S.best, S.score); S.opts = Object.assign({}, Sound.opts, { low: S.opts.low }); Mi.put(KEY, S); try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(COMMON, JSON.stringify({ opts: S.opts, guide: S.guide })); } catch (e) { } }
  load();

  // ---------- renderer ----------
  var R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
  R.autoClear = false; R.shadowMap.type = THREE.PCFShadowMap;
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .08, 700), hand = new THREE.Scene(), hcam = new THREE.PerspectiveCamera(60, 1, .05, 10);
  cam.rotation.order = 'YXZ';
  scene.fog = new THREE.Fog('#a8dcff', 60, 190);
  var hemi = new THREE.HemisphereLight('#dff2ff', '#b59a78', 1.9), sun = new THREE.DirectionalLight('#fff2d0', 2.3);
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  var sc = sun.shadow.camera; sc.left = sc.bottom = -42; sc.right = sc.top = 42; sc.near = 1; sc.far = 160;
  scene.add(hemi, sun, sun.target); hand.add(new THREE.HemisphereLight('#ffffff', '#b8a090', 2.4)); var hs = new THREE.DirectionalLight('#fff', 1.6); hs.position.set(-1, 2, 2); hand.add(hs);
  var skyU = { top: { value: new THREE.Color('#3f9bff') }, bot: { value: new THREE.Color('#bfe8ff') } };
  var sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying float h;void main(){gl_FragColor=vec4(mix(bot,top,smoothstep(0.,.55,h)),1.);\n#include <colorspace_fragment>\n}' }));
  scene.add(sky);
  var MOOD = {
    plaza: ['#3f9bff', '#bfe8ff'], dat: ['#4aa3ff', '#d5f3c8'], chat: ['#5a7bff', '#c9f6ff'], nangluong: ['#2f9dff', '#fff0b0'], hoa: ['#8a8bff', '#ffd3ec'],
    sangche: ['#ff9a55', '#ffe3b0'], dienthoai: ['#3a2c9a', '#c79bff'], boss: ['#24104a', '#d0473a']
  }, mood = 'plaza', cA = new THREE.Color(), cB = new THREE.Color();
  var sunBox = new THREE.Mesh(new THREE.BoxGeometry(46, 46, 4), new THREE.MeshBasicMaterial({ color: '#fff6c0', fog: false })); scene.add(sunBox);
  var low = TOUCH || !!S.opts.low, pr = 1;
  function quality(l) { low = l; R.shadowMap.enabled = !l; sun.castShadow = !l; pr = Math.min(devicePixelRatio || 1, l ? 1.25 : 1.75); scene.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; }); }); size(); }
  // iPhone web pages cannot rotate the screen, so an upright touch screen gets the whole page turned 90 degrees; pt() maps a touch into game coordinates.
  // answer blocks on a phone are drawn at full sharpness; walking around keeps the lighter setting
  var sharpOn = false;
  function sharp(on) { var r = on ? Math.max(pr, Math.min(devicePixelRatio || 1, 2)) : pr; if (on !== sharpOn) { sharpOn = on; if (R.getPixelRatio() !== r) R.setPixelRatio(r); } return r; }
  var ROT = false, VW = innerWidth, VH = innerHeight;
  function pt(e) { return ROT ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
  function size() {
    ROT = TOUCH && innerHeight > innerWidth; VW = ROT ? innerHeight : innerWidth; VH = ROT ? innerWidth : innerHeight; var w = VW, h = VH, o = $('root'), d = document.documentElement.style;
    o.classList.toggle('rot', ROT); o.style.width = ROT ? w + 'px' : ''; o.style.height = ROT ? h + 'px' : ''; d.setProperty('--vw', w / 100 + 'px'); d.setProperty('--vh', h / 100 + 'px'); scrollTo(0, 0);
    R.setPixelRatio(sharpOn ? Math.max(pr, Math.min(devicePixelRatio || 1, 2)) : pr); R.setSize(w, h, false); cam.aspect = hcam.aspect = w / h; cam.updateProjectionMatrix(); hcam.updateProjectionMatrix(); if (cur && cur.phone && state === 'ask') phoneBoards(); }
  addEventListener('resize', size); addEventListener('orientationchange', function () { setTimeout(size, 150); setTimeout(size, 600); });

  // ---------- player ----------
  var P = { p: new V3(C + .5, W.BASE + 1, C + 8), v: new V3(), yaw: 0, pitch: 0, ground: false, wet: false, bob: 0, swing: 1 };
  var keys = {}, mv = { x: 0, y: 0 }, state = 'title', T = 0, paused = false, drag = null, noLock = TOUCH;
  function hit(x, y, z) {
    for (var a = Math.floor(x - .3); a <= Math.floor(x + .3); a++) for (var b = Math.floor(y); b <= Math.floor(y + 1.75); b++) for (var c = Math.floor(z - .3); c <= Math.floor(z + .3); c++) if (W.solid(a, b, c)) return true;
    return false;
  }
  function move(dt) {
    var f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - mv.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + mv.x, l = Math.hypot(f, s);
    if (l > .1) { if (auto) setAuto(false); turnT = 0; } if (l > 1) { f /= l; s /= l; }
    var go = auto && lead(dt); if (go) { var gs = Math.sin(P.yaw), gc = Math.cos(P.yaw); f = (-gs * go.x - gc * go.z) * .9; s = (gc * go.x - gs * go.z) * .9; l = .9; }
    else if (turnT > 0) { turnT -= dt; var tt = target(); if (tt) turnTo(aim(tt), Math.min(1, dt * 4)); }
    var p = P.p, wet = p.y + .5 < W.WL + .8, sp = (keys.ShiftLeft || keys.ShiftRight || (TOUCH && l > .92) ? 8.6 : 6) * (wet ? .65 : 1), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), k = Math.min(1, dt * (P.ground ? 14 : 7));
    P.v.x += ((-sn * f + cs * s) * sp - P.v.x) * k; P.v.z += ((-cs * f - sn * s) * sp - P.v.z) * k;
    if (wet && !P.wet) Sound.fx('splash'); P.wet = wet;
    if (wet) { P.v.y += (keys.Space ? 22 : -5) * dt; P.v.y = Math.max(-3, Math.min(4.5, P.v.y)); }
    else { P.v.y = Math.max(-40, P.v.y - 26 * dt); if (keys.Space && P.ground) { P.v.y = 8.8; P.ground = false; Sound.fx('jump'); }
      else if (keys.Space && Mi.has('wings')) { if (!P.held && p.y < W.BASE + 24) { P.v.y = 10.5; Sound.fx('jump'); burst(p.x, p.y, p.z, 8, ['#ffffff', '#bfe8ff'], 3, .14, .6, 3); } P.v.y = Math.max(-2.2, P.v.y); } }
    P.held = !!keys.Space;
    var blocked = false, was = P.ground;
    ['x', 'z'].forEach(function (a) { var o = p[a]; p[a] = Math.max(1, Math.min(W.W - 1, o + P.v[a] * dt)); if (hit(p.x, p.y, p.z)) { p[a] = o; P.v[a] = 0; blocked = true; } });
    if (blocked && (was || wet) && l > .3) {       // auto-jump over one-block steps
      var dx = (-sn * f + cs * s) * .6, dz = (-cs * f - sn * s) * .6;
      if (hit(p.x + dx, p.y, p.z + dz) && !hit(p.x + dx, p.y + 1.05, p.z + dz) && !hit(p.x, p.y + 1.05, p.z)) { P.v.y = 7.9; was = false; }
    }
    var ny = p.y + P.v.y * dt; P.ground = false;
    if (hit(p.x, ny, p.z)) { if (P.v.y < 0) { p.y = Math.floor(ny) + 1.0001; if (hit(p.x, p.y, p.z)) p.y = Math.ceil(ny); P.ground = true; } P.v.y = 0; } else p.y = ny;
    if (p.y < 1) goHome();
    var v = Math.hypot(P.v.x, P.v.z); if (P.ground && v > 1) { var b0 = Math.floor(P.bob / Math.PI); P.bob += dt * v * 1.35; if (Math.floor(P.bob / Math.PI) !== b0) Sound.fx('step'); }
  }
  // ---------- way finding: distance field from the goal over walkable ground ----------
  var nav = null, auto = false, turnT = 0, stuck = { t: 0, x: 0, z: 0, n: 0 }, trail, edit0 = W.edit; W.edit = function () { nav = null; return edit0.apply(W, arguments); };
  function foot(x, z, h) {       // floor level next to a cell of level h: at most one step up or three down on the way to the goal
    for (var k = 0; k < 5; k++) { var y = h + [0, -1, 1, 2, 3][k]; if (y > W.WL + 1 && W.solid(x, y - 1, z) && !W.solid(x, y, z) && !W.solid(x, y + 1, z) && (y >= h || !W.solid(x, y + 2, z))) return y; } return 0;
  }
  function buildNav(t) {
    var n = W.W, d = new Uint16Array(n * n).fill(65535), h = new Uint8Array(n * n), gx = Math.floor(t.x), gz = Math.floor(t.z), B = [], c = 0, left = 1;
    if (t.i < 0) gz += 3; h[gz * n + gx] = foot(gx, gz, W.BASE + 1) || W.BASE + 1; d[gz * n + gx] = 0; B[0] = [gz * n + gx];
    for (; left; c++) {
      var L = B[c]; if (!L) continue; B[c] = null;
      for (var q = 0; q < L.length; q++) {
        var i = L[q]; left--; if (d[i] !== c) continue; var x = i % n, z = (i - x) / n, near = [];
        for (var k = 0; k < 8; k++) {
          var dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dz = [0, 0, 1, -1, 1, -1, 1, -1][k], X = x + dx, Z = z + dz; if (X < 1 || Z < 1 || X >= n - 1 || Z >= n - 1) continue;
          var y = foot(X, Z, h[i]); near[k] = y; if (!y || (k > 3 && (near[dx > 0 ? 0 : 1] !== h[i] || near[dz > 0 ? 2 : 3] !== h[i] || y !== h[i]))) continue;
          if (y > h[i]) { for (var u = h[i] + 2, low = false; u < y + 2; u++) if (W.solid(x, u, z)) low = true; if (low) continue; }      // head would hit a branch on the way down
          var j = Z * n + X, v = c + (k > 3 ? 7 : 5) + (y !== h[i] ? 9 : 0); if (v < d[j]) { d[j] = v; h[j] = y; (B[v] = B[v] || []).push(j); left++; }
        }
      }
    }
    return nav = { key: t.x + ',' + t.z, d: d, h: h, n: n };
  }
  // next cells from the player towards the goal; empty when no way on foot is known (up a tree, in the sea)
  function route(t, len) {
    if (!nav || nav.key !== t.x + ',' + t.z) buildNav(t); var n = nav.n, x = Math.floor(P.p.x), z = Math.floor(P.p.z), out = [], best = 65535, i = -1, r, a, b;
    for (r = 0; r < 4 && i < 0; r++) for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) { var j = (z + b) * n + x + a; if (nav.d[j] < best && Math.abs(nav.h[j] - P.p.y) < 4) { best = nav.d[j]; i = j; } }
    while (i >= 0 && out.length < len) {
      out.push({ x: i % n + .5, z: Math.floor(i / n) + .5, y: nav.h[i] }); if (!nav.d[i]) break; var m = nav.d[i], g = -1;
      for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var k = i + b * n + a; if (nav.d[k] < m && (!a || !b || (nav.d[i + a] < 65535 && nav.d[i + b * n] < 65535 && nav.h[i + a] === nav.h[i] && nav.h[i + b * n] === nav.h[i]))) { m = nav.d[k]; g = k; } } i = g;
    }
    return out;
  }
  function clearTo(c) {
    var dx = c.x - P.p.x, dz = c.z - P.p.z, l = Math.hypot(dx, dz), s = Math.ceil(l / .4), last = 0;
    for (var i = 0; i <= s; i++) for (var e = -1; e <= 1; e += 2) { var x = P.p.x + dx * i / s - dz / l * .4 * e, z = P.p.z + dz * i / s + dx / l * .4 * e, j = Math.floor(z) * nav.n + Math.floor(x); if (nav.d[j] === 65535 || (last && Math.abs(nav.h[j] - last) > 1)) return false; last = nav.h[j]; }
    return true;
  }
  function aim(t) {              // point to walk to right now: the farthest visible cell of the route
    if (Math.hypot(t.x - P.p.x, t.z - P.p.z) < 3.6) return t; var r = route(t, 9); if (!r.length) return t; for (var i = r.length - 1; i > 1; i--) if (clearTo(r[i])) return r[i]; return r[Math.min(1, r.length - 1)];
  }
  function turnTo(a, k) { var y = Math.atan2(-(a.x - P.p.x), -(a.z - P.p.z)); P.yaw += Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)) * k; P.pitch += (-.04 - P.pitch) * k; }
  function setAuto(on) {
    if (on && (state !== 'play' || mode === 'boss' || !target())) on = false; auto = on; stuck = { t: 0, x: P.p.x, z: P.p.z, n: 0 }; $('bGo').classList.toggle('on', on); $('bGo').textContent = on ? '✋' : '🧭';
    if (on) toast('🧭 Rô-bốt dẫn đường đây! Muốn tự đi thì kéo ' + (TOUCH ? 'vòng tròn bên trái.' : 'phím W A S D.'), 2600);
  }
  // walking direction for this frame while the robot leads
  function lead(dt) {
    var t = target(); if (!t || mode === 'boss') { setAuto(false); return null; } var a = aim(t); turnTo(a, Math.min(1, dt * 3.2)); stuck.t += dt;
    if (stuck.t > .8) { if (Math.hypot(P.p.x - stuck.x, P.p.z - stuck.z) < .8) { stuck.n++; nav = null; if (P.ground) { P.v.y = 8.8; P.ground = false; } if (stuck.n > 5) { setAuto(false); fade(function () { if (state === 'play' && mode !== 'boss') { goHome(); setAuto(true); toast('🤖 Chỗ đó khó đi quá, Rô-bốt đưa Mun ra đường lớn nhé!'); } }); return null; } } else stuck.n = 0; stuck.t = 0; stuck.x = P.p.x; stuck.z = P.p.z; }
    var x = a.x - P.p.x, z = a.z - P.p.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l };
  }
  function buildTrail() {
    var s = new THREE.Shape(); [[0, .62], [.55, 0], [.55, -.4], [0, .2], [-.55, -.4], [-.55, 0]].forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); });
    var g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); trail = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffd21e', transparent: true, opacity: .92, side: THREE.DoubleSide, depthWrite: false, fog: false }), 8); trail.frustumCulled = false; trail.r = []; trail.t = 0; scene.add(trail);
  }
  function stepTrail(t, dt) {
    var g = state === 'play' && mode !== 'boss' && target(); trail.visible = !!g; if (!g) return; trail.t -= dt; if (trail.t < 0) { trail.t = .15; trail.r = route(g, 22); trail.material.color.set(g.i < 0 ? '#ff9df0' : '#ffd21e'); }
    var r = trail.r; for (var i = 0; i < 8; i++) {
      var f = 2 + i * 2.4 + t * 2.2 % 2.4, a = Math.floor(f), p = r[a], q = r[a + 1], s = p && q ? Math.min(1, (f - 1.6) * .8) * Math.min(1, (20 - f) * .4) : 0;
      if (s > 0) { var o = r[Math.max(0, a - 1)], e = r[Math.min(r.length - 1, a + 2)], k = f - a; E0.set(0, Math.atan2(-(e.x - o.x), -(e.z - o.z)), 0); Q0.setFromEuler(E0); M4.compose(new V3(p.x + (q.x - p.x) * k, Math.max(p.y, q.y) + .07, p.z + (q.z - p.z) * k), Q0, new V3(s, s, s)); } else M4.makeScale(0, 0, 0);
      trail.setMatrixAt(i, M4);
    } trail.instanceMatrix.needsUpdate = true;
  }
  function goHome() { turnT = 0; P.p.set(C + .5, W.BASE + 1.01, C + 7.5); P.v.set(0, 0, 0); P.yaw = 0; P.pitch = 0; }

  // ---------- hand ----------
  var arm = new THREE.Group(), pick = new THREE.Group(), headMat; hand.add(arm);
  function buildHand() {
    W.bx(arm, '#ffcf9f', .13, .13, .34, 0, -.02, .08); W.bx(arm, '#ff7a3c', .15, .15, .4, 0, -.02, .4);
    W.bx(pick, '#8a5a2e', .055, .62, .055, 0, .2, 0); headMat = W.mat('#b07a45', { emissive: '#000000' });
    W.bx(pick, headMat, .5, .085, .08, 0, .5, 0); W.bx(pick, headMat, .09, .1, .08, .27, .44, 0); W.bx(pick, headMat, .09, .1, .08, -.27, .44, 0);
    pick.position.set(0, 0, -.12); pick.rotation.set(-.3, -.35, .12); pick.scale.setScalar(.8); arm.add(pick); arm.position.set(.46, -.4, -.85); arm.rotation.y = .25;
  }
  var TIER = [['Cúp gỗ', '#b07a45'], ['Cúp đá', '#a3a8b5'], ['Cúp đồng', '#f08a4b'], ['Cúp sắt', '#eef3ff'], ['Cúp vàng', '#ffd12e'], ['Cúp ngọc lục', '#2ee07c'], ['Cúp kim cương', '#4ff0ff']];
  function gemCount() { return ACT.filter(function (z) { return S.zones[z.id].done; }).length; }
  function tierNo() { return Math.round(gemCount() * 6 / NG); }
  function tier() { var t = TIER[tierNo()]; headMat.color.set(t[1]); headMat.emissive.set(t[1]).multiplyScalar(tierNo() > 3 ? .35 : 0); return t[0]; }

  // ---------- particles ----------
  var PN = 420, parts = [], pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), PN), M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), pc = new THREE.Color(), pi = 0, E0 = new THREE.Euler();
  pm.frustumCulled = false; scene.add(pm);
  for (var i = 0; i < PN; i++) { parts.push({ l: 0, p: new V3(), v: new V3(), s: 0, g: 1 }); pm.setMatrixAt(i, M4.makeScale(0, 0, 0)); pm.setColorAt(i, pc); }
  function burst(x, y, z, n, cols, sp, sz, life, g) {
    for (var k = 0; k < n; k++) {
      var o = parts[pi]; o.l = o.L = (life || .9) * (.6 + Math.random() * .6); o.p.set(x + (Math.random() - .5) * .6, y + (Math.random() - .5) * .6, z + (Math.random() - .5) * .6);
      o.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize().multiplyScalar(sp * (.4 + Math.random())); o.s = sz * (.6 + Math.random() * .8); o.g = g === undefined ? 12 : g;
      pm.setColorAt(pi, pc.set(rand(cols))); pi = (pi + 1) % PN;
    }
    pm.instanceColor.needsUpdate = true;
  }
  function stepParts(dt) {
    for (var k = 0; k < PN; k++) { var o = parts[k]; if (o.l <= 0) continue; o.l -= dt; o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); var s = o.l > 0 ? o.s * Math.min(1, o.l / o.L * 2) : 0; E0.set(o.l * 6, o.l * 5, 0); Q0.setFromEuler(E0); M4.compose(o.p, Q0, new V3(s, s, s)); pm.setMatrixAt(k, M4); }
    pm.instanceMatrix.needsUpdate = true;
  }
  var CONF = ['#ff5f6d', '#ffd84a', '#4fd8ff', '#7dff8f', '#c08bff', '#ff9ad8'];

  // ---------- ambience: clouds, petals, coins, animals, helper robot ----------
  var clouds = new THREE.Group(), petals, pet = [], coins = [], coinM, animals = [], bot, dog, rainbow = false, stationObj, portal, pedGems = [];
  function decorate() {
    var cm = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .9, emissive: '#8899aa', emissiveIntensity: .35 });
    for (var i = 0; i < 26; i++) { var g = new THREE.Group(), n = 3 + i % 4; for (var k = 0; k < n; k++) W.bx(g, cm, 8 + W.hash(i, k) * 9, 2.6, 7 + W.hash(k, i) * 7, k * 6 - n * 3, W.hash(i + k, 2) * 2, W.hash(k, i + 4) * 7).castShadow = false; g.position.set(W.hash(i, 1) * 420 - 100, 56 + W.hash(i, 3) * 16, W.hash(i, 8) * 420 - 100); clouds.add(g); }
    scene.add(clouds);
    petals = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, .03, .11), new THREE.MeshBasicMaterial({ color: '#fff' }), 90); petals.frustumCulled = false; scene.add(petals);
    for (i = 0; i < 90; i++) pet.push([Math.random() * 30, Math.random() * 14, Math.random() * 30, Math.random() * 6]);
    // coins
    var pts = [];
    W.zones.forEach(function (o) { for (var d = 16; d < 40; d += 4) pts.push([C + Math.cos(o.a) * d + .5, 0, C + Math.sin(o.a) * d + .5]); for (var k = 0; k < 6; k++) { var a = k * 1.05 + .5; pts.push([o.x + Math.cos(a) * 11.5, 0, o.z + Math.sin(a) * 11.5]); } });
    pts.forEach(function (p) { p[1] = W.topAt(p[0], p[2]) + 1.7; }); pts = pts.concat(W.parkour);
    pts.forEach(function (p) { coins.push({ p: new V3(p[0], p[1], p[2]), on: true, big: p[3] === 'chest' }); });
    coinM = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, .12), W.mat('#ffd23a', { emissive: '#ff9d00', emissiveIntensity: .45 }), coins.length); coinM.frustumCulled = false; scene.add(coinM);
    // animals
    [['sheep', '#ffffff', '#4b4038'], ['pig', '#ff9fb8', '#ff7f9f'], ['chick', '#ffe04a', '#ff9a2e']].forEach(function (d, k) {
      for (var n = 0; n < 5; n++) {
        var g = new THREE.Group(), s = d[0] === 'chick' ? .55 : 1; W.bx(g, d[1], .8, .7, 1.2, 0, .75, 0); W.bx(g, d[0] === 'sheep' ? d[2] : d[1], .55, .55, .5, 0, 1.1, -.75); W.bx(g, d[2], .3, .18, .14, 0, 1, -1.04);
        [-.2, .2].forEach(function (x) { W.bx(g, '#16161f', .1, .12, .06, x, 1.2, -1.01); });
        var legs = []; [[-.25, .4], [.25, .4], [-.25, -.4], [.25, -.4]].forEach(function (l) { legs.push(W.bx(g, d[2], .2, .45, .2, l[0], .22, l[1])); });
        g.scale.setScalar(s); scene.add(g); var a = W.hash(k, n) * 6.28, r = 20 + W.hash(n, k) * 14; animals.push({ g: g, legs: legs, x: C + Math.cos(a) * r, z: C + Math.sin(a) * r, a: a, t: 0, go: false, hop: 0 });
      }
    });
    // helper robot
    bot = new THREE.Group(); W.bx(bot, '#e9f3ff', .55, .45, .45, 0, 0, 0); W.bx(bot, '#1b2550', .46, .3, .05, 0, .01, .22); bot.eyes = [-.11, .11].map(function (x) { return W.bx(bot, new THREE.MeshBasicMaterial({ color: '#5ff5ff' }), .08, .12, .03, x, .03, .25); }); W.bx(bot, '#ff9a3c', .06, .2, .06, 0, .32, 0); bot.tip = W.bx(bot, new THREE.MeshBasicMaterial({ color: '#ffe04a' }), .13, .13, .13, 0, .46, 0); bot.arms = [-.36, .36].map(function (x) { return W.bx(bot, '#4fb8ff', .12, .3, .14, x, -.05, 0); }); bot.scale.setScalar(.72); scene.add(bot);
    // gift: puppy
    dog = new THREE.Group(); W.bx(dog, '#d9964a', .5, .45, .85, 0, .5, 0); W.bx(dog, '#d9964a', .48, .44, .42, 0, .86, .5); W.bx(dog, '#fff0d8', .26, .2, .2, 0, .77, .78); W.bx(dog, '#2a1a10', .1, .08, .06, 0, .84, .89); W.bx(dog, '#ff5f6d', .5, .1, .12, 0, .66, .36);
    [-.13, .13].forEach(function (x) { W.bx(dog, '#16161f', .07, .1, .05, x, .95, .72); W.bx(dog, '#8a5423', .14, .26, .14, x * 1.7, 1.08, .42); }); dog.tail = W.bx(dog, '#8a5423', .12, .38, .12, 0, .84, -.46);
    dog.legs = [[-.16, .28], [.16, .28], [-.16, -.28], [.16, -.28]].map(function (l) { return W.bx(dog, '#fff0d8', .14, .3, .14, l[0], .15, l[1]); }); scene.add(dog);
    // station crystal with light beam
    stationObj = new THREE.Group(); var cr = new THREE.Mesh(new THREE.OctahedronGeometry(.8), W.mat('#fff', { emissive: '#fff', emissiveIntensity: .5, flatShading: true })); cr.position.y = 1.9; cr.castShadow = true;
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(.55, .9, 70, 10, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 35;
    stationObj.add(cr, beam); stationObj.cr = cr; stationObj.beam = beam;
    stationObj.all = ZONES.map(function (z, k) { var g = stationObj.clone(), c = g.children[0], b = g.children[1]; c.material = c.material.clone(); b.material = b.material.clone(); c.material.color.set(z.color); c.material.emissive.set(z.color); b.material.color.set(z.color); g.visible = false; scene.add(g); return { g: g, c: c }; });
    // portal
    portal = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform float t;void main(){vec2 p=floor(u*20.)/20.-.5;float r=length(p),a=atan(p.y,p.x);float s=.5+.5*sin(a*3.+r*18.-t*4.);vec3 c=mix(vec3(.35,.05,.85),vec3(1.,.45,.95),s);gl_FragColor=vec4(c,.88);}' }));
    portal.position.set(C + .5, W.BASE + 4.5, C - 5.5); scene.add(portal); W.label('🐍 Hang Bug', C + .5, W.BASE + 9.8, C - 5.5, 6);
    W.zones.forEach(function (o, k) {
      var z = ZONES[k], m = new THREE.Mesh(new THREE.OctahedronGeometry(.6), W.mat(z.color, { emissive: z.color, emissiveIntensity: .6, flatShading: true })); m.position.set(o.ped.x, o.ped.y, o.ped.z); scene.add(m); pedGems.push(m);
      W.label(z.icon + ' ' + z.name, C + .5 + Math.cos(o.a) * 37, W.BASE + 7.5, C + .5 + Math.sin(o.a) * 37, 9);
    });
  }
  function refreshWorld() {
    ZONES.forEach(function (z, k) {
      if (z.off) { stationObj.all[k].g.visible = pedGems[k].visible = false; return; }
      var o = S.zones[z.id], s = stationObj.all[k], st = W.zones[k].stations[Math.min(o.st, 2)]; s.g.visible = !o.done; s.g.position.set(st.x + .5, W.BASE + 1, st.z + .5); pedGems[k].visible = o.done;
    });
    portal.visible = gemCount() === NG; tier(); showChests(); hud();
  }
  function ambient(t, dt) {
    stepTrail(t, dt); stepGold(t, dt); stepChests(t, dt);
    var big = state === 'ask' && cur && cur.phone; bot.visible = state !== 'title' && !big;
    dog.visible = state !== 'title' && !big && mode !== 'boss' && Mi.has('pet');
    if (dog.visible) {
      var ds = Math.sin(P.yaw), dc = Math.cos(P.yaw), side = .55 * cam.aspect, gx = P.p.x - ds * 5.2 + dc * side, gz = P.p.z - dc * 5.2 - ds * side, ex = gx - dog.position.x, ez = gz - dog.position.z, dd = Math.hypot(ex, ez), run = dd > .5;
      if (dd > 25) { dog.position.x = gx; dog.position.z = gz; } else if (run) { var dk = Math.min(1, dt * 3.2); dog.position.x += ex * dk; dog.position.z += ez * dk; }
      var face = run ? Math.atan2(ex, ez) : Math.atan2(P.p.x - dog.position.x, P.p.z - dog.position.z); dog.rotation.y += Math.atan2(Math.sin(face - dog.rotation.y), Math.cos(face - dog.rotation.y)) * Math.min(1, dt * 7);
      dog.position.y += (W.topAt(dog.position.x, dog.position.z) + 1 + (bot.cheer || run ? Math.abs(Math.sin(t * 9)) * .18 : 0) - dog.position.y) * Math.min(1, dt * 12); dog.tail.rotation.z = Math.sin(t * 14) * .5; dog.legs.forEach(function (l, i) { l.rotation.x = run ? Math.sin(t * 14 + (i % 3 ? 0 : Math.PI)) * .6 : 0; });
    }
    if (Mi.has('pick')) { rainbow = true; headMat.color.setHSL(t * .16 % 1, .95, .6); headMat.emissive.copy(headMat.color).multiplyScalar(.4); } else if (rainbow) { rainbow = false; tier(); }
    clouds.children.forEach(function (c, i) { c.position.x += dt * (1 + i % 3 * .5); if (c.position.x > 330) c.position.x = -120; });
    var col = { hoa: '#ffb3dc', sangche: '#ffb055', chat: '#b6f7ff', dienthoai: '#8ff6ff', nangluong: '#fff6a0', dat: '#c6f08a', boss: '#ff8a3c', plaza: '#ffffff' }[mood]; petals.material.color.set(col);
    var up = mood === 'boss' || mood === 'dienthoai' || mood === 'chat' ? 1 : -1;
    pet.forEach(function (p, i) { function w(a, c, s) { return c + ((a - c) % s + s * 1.5) % s - s / 2; } var y = w(p[1] + up * t * (.6 + p[3] * .1), cam.position.y, 14); M4.makeRotationFromEuler(E0.set(t + p[3], t * .7 + p[3], 0)); M4.setPosition(w(p[0] + Math.sin(t * .5 + p[3]) * 2 + t * .7, cam.position.x, 30), y, w(p[2] + Math.cos(t * .4 + p[3]) * 2, cam.position.z, 30)); petals.setMatrixAt(i, M4); }); petals.instanceMatrix.needsUpdate = true;
    coins.forEach(function (c, i) {
      if (c.on && state === 'play' && c.p.distanceTo(cam.position) < 1.9) { c.on = false; var n = c.big ? 20 : 1; S.xu += n; Sound.fx(c.big ? 'gem' : 'coin'); burst(c.p.x, c.p.y, c.p.z, c.big ? 50 : 8, ['#ffd23a', '#fff3a0'], 4, .12, .6); if (c.big) toast('🏆 Leo tới đỉnh rồi! Thưởng 20 xu!'); hud(); }
      E0.set(0, t * 2.5 + i, 0); Q0.setFromEuler(E0); var s = c.on && !cur ? c.big ? 2 : 1 : 0; M4.compose(new V3(c.p.x, c.p.y + Math.sin(t * 2 + i) * .1, c.p.z), Q0, new V3(s, s, s)); coinM.setMatrixAt(i, M4);
    }); coinM.instanceMatrix.needsUpdate = true;
    animals.forEach(function (a) {
      a.t -= dt; if (a.t < 0) { a.t = 1.5 + Math.random() * 3; a.go = Math.random() < .6; a.a += (Math.random() - .5) * 2.4; }
      if (a.go) { var nx = a.x - Math.sin(a.a) * dt * 1.4, nz = a.z - Math.cos(a.a) * dt * 1.4, h = W.topAt(nx, nz), h0 = W.topAt(a.x, a.z); if (Math.abs(h - h0) > 1 || h <= W.WL + 1) { a.a += 2; } else { a.x = nx; a.z = nz; } }
      a.hop = Math.max(0, a.hop - dt); var y = W.topAt(a.x, a.z) + 1; a.g.position.set(a.x, a.g.position.y + (y - a.g.position.y) * Math.min(1, dt * 9), a.z); if (a.hop) a.g.position.y = y + Math.sin(a.hop / .5 * Math.PI) * 1.4;
      a.g.rotation.y = a.a; a.legs.forEach(function (l, i) { l.rotation.x = a.go ? Math.sin(t * 9 + (i % 3 ? 0 : Math.PI)) * .5 : 0; });
    });
    var bd = new V3(-(cur ? 1.38 : 1.05) * Math.min(1.9, cam.aspect), state === 'ask' ? -1.25 : -.75, -3).applyEuler(cam.rotation).add(cam.position); bot.position.lerp(bd, Math.min(1, dt * 5)); bot.position.y += Math.sin(t * 2.4) * .004; bot.lookAt(cam.position);
    bot.cheer = Math.max(0, (bot.cheer || 0) - dt); if (bot.cheer) bot.rotateY(Math.sin(bot.cheer * 9) * 1.2); bot.arms.forEach(function (a, i) { a.rotation.x = bot.cheer ? -2.4 + Math.sin(t * 18 + i) * .5 : Math.sin(t * 2 + i * 3) * .25; }); bot.eyes.forEach(function (e) { e.scale.y = t % 3.4 < .12 ? .02 : .12; });
    stationObj.all.forEach(function (s, i) { s.c.rotation.y = t * 1.5; s.c.position.y = 1.9 + Math.sin(t * 2 + i) * .2; }); pedGems.forEach(function (m, i) { m.rotation.y = t + i; m.position.y = W.zones[i].ped.y + Math.sin(t * 2 + i) * .12; }); portal.material.uniforms.t.value = t;
  }

  // ---------- hidden secrets: chests that appear one by one as a land is solved, plus one secret of the day ----------
  var chests = [], SEC = {}; BIMAT.forEach(function (b, i) { SEC[b[0]] = { id: b[0], n: i + 1, land: b[1], icon: b[2], q: b[3], a: [b[4], b[5], b[6]], ex: b[7], go: b[8] }; });
  function buildChests() {
    var N = buildNav({ x: C + .5, z: C + 7.5, i: 0 }), home = Math.floor(C + 7.5) * N.n + C; nav = null;
    function walkable(p) { var m = buildNav({ x: p.x + .5, z: p.z + .5, i: 0 }), j = p.z * m.n + p.x; nav = null; return m.h[j] === p.y && m.d[home] < 65535; }       // the way there, not only the way back
    W.zones.forEach(function (o, k) {
      var cand = [], used = [], mine = BIMAT.filter(function (b) { return b[1] === o.id; }), x, z;
      for (x = o.x - 23; x <= o.x + 23; x++) for (z = o.z - 23; z <= o.z + 23; z++) {       // reachable on foot, away from the stations and the road, best behind something
        var r = Math.hypot(x - o.x, z - o.z), j = z * N.n + x; if (r < 12 || r > 23 || x < 2 || z < 2 || x > N.n - 3 || z > N.n - 3 || N.d[j] === 65535 || !N.d[j]) continue;
        if (Math.abs(Math.atan2(Math.sin(Math.atan2(z - o.z, x - o.x) - o.a - Math.PI), Math.cos(Math.atan2(z - o.z, x - o.x) - o.a - Math.PI))) < .45 || o.stations.some(function (s) { return Math.hypot(s.x - x, s.z - z) < 5.5; })) continue;
        var w = 0; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) if ((a || b) && W.solid(x + a, N.h[j] + 1, z + b)) w++; cand.push({ x: x, z: z, y: N.h[j], w: Math.min(w, 9) + W.hash(x, z) * 4 });
      }
      cand.sort(function (p, q) { return q.w - p.w; }); cand.forEach(function (p) { if (used.length < 4 && !used.some(function (u) { return Math.hypot(u.x - p.x, u.z - p.z) < 9; }) && walkable(p)) used.push(p); });
      used.forEach(function (p, n) {
        var g = new THREE.Group(), day = n === 3, c1 = day ? '#7a35d8' : '#9a5a26', au = W.mat('#ffd23a', { emissive: '#ff9d00', emissiveIntensity: .5 }); W.bx(g, c1, .95, .5, .65, 0, .25, 0); var lid = W.bx(g, c1, 1, .26, .7, 0, .64, 0); W.bx(g, au, 1.02, .08, .72, 0, .5, 0); W.bx(g, au, .2, .26, .08, 0, .5, .37);
        g.position.set(p.x + .5, p.y, p.z + .5); g.rotation.y = Math.atan2(C - p.x, C - p.z); g.visible = false; scene.add(g); chests.push({ g: g, lid: lid, zi: k, j: n, day: day, id: day ? '' : mine[n] && mine[n][0], near: false, t: 0 });
      });
    });
  }
  function daily() { var L = BIMAT.filter(function (b) { return !b[1]; }); if (L.some(function (b) { return Mi.found(b[0]) === Mi.today(); })) return ''; var f = L.filter(function (b) { return !Mi.found(b[0]); })[0]; return f ? f[0] : ''; }
  function dayLand() { return ZONES.indexOf(ACT[Math.floor(Date.parse(Mi.today()) / 864e5) % NG]); }
  function showChests() {
    var d = daily(), dl = dayLand();
    chests.forEach(function (c) { var z = ZONES[c.zi], o = S.zones[z.id]; if (c.day) c.id = c.zi === dl ? d : ''; c.g.visible = !!c.id && !Mi.found(c.id) && (c.day || z.off || o.done || o.st >= c.j); });
  }
  function stepChests(t, dt) {
    if (state !== 'play' || mode === 'boss') return;
    for (var i = 0; i < chests.length; i++) {
      var c = chests[i], p = c.g.position; if (!c.g.visible) continue; var d = Math.hypot(P.p.x - p.x, P.p.z - p.z); if (d > 30) { c.near = false; continue; }
      c.lid.position.y = .64 + Math.abs(Math.sin(t * 3)) * .1; c.t -= dt; if (c.t < 0) { c.t = .4; burst(p.x, p.y + 1, p.z, 2, c.day ? ['#d9a6ff', '#ffffff'] : ['#ffe04a', '#ffffff'], .8, .12, 1.3, -1.6); }
      if (d < 15 && !c.near) { c.near = true; bot.cheer = 2; Sound.fx('part'); toast('🤖 Bíp bíp! Quanh đây có gì đó lấp lánh… Mun tìm thử xem!', 3600); }
      if (d < 1.5 && Math.abs(P.p.y - p.y) < 2.2) return openSecret(c);
    }
  }
  var secNow = null;
  function secTotal() { return BIMAT.filter(function (b) { return Mi.found(b[0]); }).length; }
  function openSecret(c) {
    setAuto(false); paused = true; keys = {}; mv.x = mv.y = 0; $('stick').firstChild.style.transform = ''; unlock(); Sound.stopVoice(); Sound.fx('gem'); burst(c.g.position.x, c.g.position.y + 1, c.g.position.z, 50, CONF, 6, .18, 1.4); var s = secNow = SEC[c.id];
    menu('<h2>' + (c.day ? '🎁 Bí mật của ngày hôm nay' : '🎁 Mun tìm thấy một bí mật!') + '</h2><div class="bm"><span>' + s.icon + '</span><h3>' + s.q + '</h3><p>Đoán thử xem, đoán sai cũng không bị trừ điểm!</p>' + shuffle([0, 1, 2]).map(function (k) { return '<button class="btn b2" data-a="bmg" data-g="' + k + '">' + s.a[k] + '</button>'; }).join('') + '</div>');
  }
  function guessSecret(k) {
    if (!secNow || Mi.found(secNow.id)) return; var s = secNow; Mi.find(s.id); S.xu += 5; add(30); save(); hud(); showChests(); Sound.fx(k ? 'coin' : 'good');
    readSecret(s, k ? '😮 Bất ngờ chưa! Đáp án là:' : '🎯 Đoán trúng phóc!', '<p class="nt">+30 điểm · 🟡 +5 xu · Đã tìm được ' + secTotal() + '/' + BIMAT.length + ' bí mật</p>', '<button class="btn" data-a="go">Hay quá, đi tìm tiếp!</button>');
  }
  function readSecret(s, head, foot, btn) { menu('<h2>' + s.icon + ' ' + (head || 'Bí mật số ' + s.n) + '</h2><div class="bm">' + (head ? '' : '<h3>' + s.q + '</h3>') + '<h3 class="ok">' + s.a[0] + '</h3><p>💡 ' + s.ex + '</p><p class="try"><b>💻 Thử ngay trong Thonny:</b> ' + s.go + '</p>' + (foot || '') + '</div><div class="row">' + btn + '</div>'); $('menu').firstChild.scrollTop = 0; }
  function secrets(from) {
    if (from) bookFrom = from; var n = secTotal(), d = daily();
    menu('<h2>🎁 Sổ bí mật: ' + n + '/' + BIMAT.length + '</h2><p style="font-weight:800;margin-bottom:10px">' + (n >= 30 ? '👑 Bậc thầy khám phá' : n >= 15 ? '🧭 Nhà thám hiểm' : n >= 5 ? '🔎 Thám tử tò mò' : '🐣 Người khám phá tập sự') + ' · Rương ẩn khắp đảo, xong mỗi trạm lại có thêm rương mới.' + (d ? ' Rương hôm nay ở ' + ZONES[dayLand()].icon + ' <b>' + ZONES[dayLand()].name + '</b>!' : '') + '</p><div class="sg">' + BIMAT.map(function (b) {
      var z = ZONES.filter(function (k) { return k.id === b[1]; })[0]; return Mi.found(b[0]) ? '<button data-a="bm" data-g="' + b[0] + '"><i>' + b[2] + '</i>' + b[3] + '</button>' : '<div><i>❔</i>' + (z ? 'Trốn ở ' + z.name : 'Bí mật của ngày') + '</div>'; }).join('') + '</div><div class="row"><button class="btn b3" data-a="back">Đóng</button></div>');
  }

  // ---------- HUD ----------
  $('gems').innerHTML = ZONES.map(function (z) { return '<div' + (z.off ? ' class="hide"' : '') + ' title="' + z.gem + '">' + z.icon + '<i></i></div>'; }).join('');
  function zoneTotal(z) { return runOf(z).length; }
  function zoneLeft(z) { var o = S.zones[z.id], u = {}; o.q.forEach(function (i) { u[i] = 1; }); return Object.keys(u).length; }
  function hud() {
    $('sc').textContent = S.score; $('xu').textContent = S.xu; var dn = Mi.dayN(Mi.today()); $('cc').textContent = '🐍 ' + (dn < Mi.GOAL ? dn + '/' + Mi.GOAL + ' hôm nay' : 'Đủ hôm nay ✓'); $('combo').textContent = combo > 1 ? '🔥 Liên hoàn x' + combo : '';
    var g = $('gems').children, t = target(); ZONES.forEach(function (z, i) { if (z.off) return; var o = S.zones[z.id]; g[i].className = (o.done ? 'on ' : '') + (t && t.i === i ? 'cur' : ''); g[i].lastChild.textContent = o.done ? '★'.repeat(o.stars) : zoneTotal(z) - zoneLeft(z) + '/' + zoneTotal(z); });
    $('quest').innerHTML = mode === 'boss' ? '🐍 Diệt Rắn Bug!' : gemCount() === NG ? (S.boss ? '🏝️ Đã phá đảo! Vào cổng để đấu lại Rắn Bug' : '🐍 Vào cổng giữa đảo để diệt Rắn Bug!') : '🎯 Nhiệm vụ: tới viên pha lê ở<br><b>' + (t ? ZONES[t.i].icon + ' ' + ZONES[t.i].name : '') + '</b>';
  }
  var toastT; function toast(m, d) { var e = $('toast'); e.innerHTML = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, d || 2600); }
  function pop(m, c) { var e = document.createElement('div'); e.className = 'pop'; e.textContent = m; e.style.color = c; $('hud').appendChild(e); setTimeout(function () { e.remove(); }, 1300); }
  function flash(c) { var e = $('flash'); e.style.transition = 'none'; e.style.background = 'radial-gradient(transparent 45%,' + c + ')'; e.style.opacity = .9; requestAnimationFrame(function () { requestAnimationFrame(function () { e.style.transition = ''; e.style.opacity = 0; }); }); }
  function fade(cb) { $('fade').style.opacity = 1; setTimeout(function () { cb(); $('fade').style.opacity = 0; }, 480); }
  // next unfinished zone in order, unless the player is already inside one
  function target() {
    var b = null, bd = 1e9; ZONES.forEach(function (z, i) { var o = S.zones[z.id]; if (z.off || o.done) return; var s = W.zones[i].stations[Math.min(o.st, 2)], d = ZONES[i].id === zoneIn ? -1 : i; if (d < bd) { bd = d; b = { i: i, x: s.x + .5, z: s.z + .5, y: W.BASE + 4.2 }; } });
    if (!b && gemCount() === NG) b = { i: -1, x: C + .5, z: C - 5.5, y: W.BASE + 5 }; return b;
  }
  var mapBg, mg = $('map').getContext('2d'), tv = new V3();
  // angle from where the player looks to the goal; positive = left
  function aimYaw(t) { var y = Math.atan2(-(t.x - P.p.x), -(t.z - P.p.z)) - P.yaw; return Math.atan2(Math.sin(y), Math.cos(y)); }
  function markers() {
    var t = target(), m = $('mark'), on = state === 'play' && mode !== 'boss' && t; show(m, on);
    if (on) {
      var w0 = aimYaw(t), off = Math.abs(w0) > .75; m.classList.toggle('off', off);
      tv.set(t.x, t.y, t.z); var d = Math.hypot(t.x - P.p.x, t.z - P.p.z); tv.project(cam); var back = tv.z > 1, x = back ? -tv.x : tv.x, y = back ? -1 : tv.y; if (back) x = x > 0 ? 1 : -1;
      x = Math.max(-.86, Math.min(.86, x)); y = Math.max(-.55, Math.min(.72, y)); m.style.transform = 'translate(' + ((x + 1) / 2 * VW) + 'px,' + ((1 - y) / 2 * VH - 50) + 'px) translateX(-50%)';
      if (off) { x = w0 > 0 ? -.28 : .28; m.style.transform = 'translate(' + ((x + 1) / 2 * VW) + 'px,' + VH * .3 + 'px) translateX(-50%)'; m.firstChild.textContent = w0 > 0 ? '⬅' : '➡'; m.lastChild.textContent = w0 > 0 ? 'Quay trái' : 'Quay phải'; m.style.color = '#ffe04a'; }
      else { m.firstChild.textContent = back || Math.abs(tv.x) > .86 ? (x > 0 ? '▶' : '◀') : '▼'; m.lastChild.textContent = Math.round(d) + ' m'; m.style.color = t.i < 0 ? '#ff9df0' : ZONES[t.i].color; }
    }
    var k = 150 / 116, ox = 46; mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, 150, 150); mg.imageSmoothingEnabled = false; k = 150 / (W.W - 24); ox = 12;
    mg.drawImage(mapBg, ox, ox, W.W - 24, W.W - 24, 0, 0, 150, 150); mg.font = '16px "Segoe UI Emoji",sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    W.zones.forEach(function (o, i) { if (!ZONES[i].off) mg.fillText(S.zones[o.id].done ? '💎' : ZONES[i].icon, (o.x - ox) * k, (o.z - ox) * k); });
    chests.forEach(function (c) { if (c.g.visible && c.near) mg.fillText('🎁', (c.g.position.x - ox) * k, (c.g.position.z - ox) * k); });
    if (t && mode !== 'boss') { mg.beginPath(); mg.moveTo((P.p.x - ox) * k, (P.p.z - ox) * k); mg.lineTo((t.x - ox) * k, (t.z - ox) * k); mg.setLineDash([7, 5]); mg.lineWidth = 4; mg.strokeStyle = '#fff200'; mg.stroke(); mg.setLineDash([]); mg.beginPath(); mg.arc((t.x - ox) * k, (t.z - ox) * k, 9 + Math.sin(T * 5) * 3, 0, 7); mg.stroke(); }
    mg.translate((P.p.x - ox) * k, (P.p.z - ox) * k); mg.rotate(-P.yaw); mg.beginPath(); mg.moveTo(0, -9); mg.lineTo(6, 7); mg.lineTo(0, 3); mg.lineTo(-6, 7); mg.closePath(); mg.fillStyle = '#fff'; mg.strokeStyle = '#d01c1c'; mg.lineWidth = 3; mg.stroke(); mg.fill();
  }

  // ---------- quiz ----------
  var mode = 'zone', combo = 0, cur = null, boards = [], sess = null, glide = null;
  function wrap(g, text, w) { var out = [], l = ''; text.split(' ').forEach(function (k) { var n = l ? l + ' ' + k : k; if (g.measureText(n).width > w && l) { out.push(l); l = k; } else l = n; }); out.push(l); return out; }
  // biggest text (CSS px) that fits a block of w x h CSS px; the letter has its own strip on the left so the text gets the rest
  var STRIP = 27, mg0 = document.createElement('canvas').getContext('2d');
  function fitText(b, w, h) {
    var iw = w - STRIP - 17, ih = h - 16, fs = 28, L, ws; for (; ; fs -= .5) {
      mg0.font = font(b, fs * 4); L = b.raw ? b.text.split('\n') : [].concat.apply([], b.text.split('\n').map(function (x) { return wrap(mg0, x, iw * 4); })); ws = Math.max.apply(null, L.map(function (x) { return mg0.measureText(x).width; })) / 4;
      if (fs <= 7 || (ws <= iw && L.length * fs * 1.2 <= ih)) return { fs: fs, L: L, w: ws };
    }
  }
  function font(b, px) { return b.mono ? '700 ' + px + 'px Consolas,"Cascadia Mono",Menlo,"Courier New",monospace' : '800 ' + px + 'px "Segoe UI",system-ui,sans-serif'; }
  function drawBoard(b, st) {
    b.st = st; var g = b.cv.getContext('2d'), u = b.cv.width / b.w, w = b.w, h = b.h, on = st !== 'off', c = on ? st === 'ok' ? '#22b455' : b.col : '#6a6f86', e = 5; g.setTransform(u, 0, 0, u, 0, 0);
    g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = on ? st === 'read' ? '#fff2a6' : '#fffdf4' : '#c9ccd8'; g.fillRect(STRIP, e, w - STRIP - e, h - e * 2);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 3, w, 3); g.fillRect(w - 3, 0, 3, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '900 20px "Segoe UI",system-ui,sans-serif'; g.fillText(!on ? '✕' : st === 'ok' ? '✓' : b.let, STRIP / 2 + 1, h / 2 + 1);
    var t = fitText(b, w, h), left = b.raw && t.L.length > 1, x0 = STRIP + (w - STRIP - e) / 2; b.fs = t.fs; if (left) { g.textAlign = 'left'; x0 -= t.w / 2; }
    g.fillStyle = on ? '#1d2350' : '#7b8096'; g.font = font(b, t.fs); t.L.forEach(function (x, i) { g.fillText(x, x0, h / 2 + 1 + (i - (t.L.length - 1) / 2) * t.fs * 1.2); }); b.tx.needsUpdate = true;
  }
  // Phones: try the question on top and at the side, every number of columns, and keep the arrangement with the biggest text.
  // The blocks stand square to the camera, so their size on screen is exact.
  function phoneBoards() {
    var A = $('ask'), n = boards.length, best = null, gap = 7, D = 6.4, f = VH / 2 / Math.tan(36 * Math.PI / 180), h1 = .46, code = $('aCode');
    function use(side, cf) { A.classList.toggle('side', !!side); A.style.setProperty('--sw', side || 40); code.style.fontSize = cf ? cf + 'px' : ''; }
    [0, 40, 47, 53, 60].forEach(function (side) {   // side = width of the question panel in % of the screen, 0 = on top
      var cf = 0; if (cur.q.code) for (cf = side ? 16 : 13; cf > 11; cf--) { use(side, cf); if (code.scrollWidth <= code.clientWidth + 1 && (!side || A.offsetTop + A.offsetHeight <= VH - 6)) break; }
      use(side, cf); var x = side ? A.offsetLeft + A.offsetWidth + 8 : 58, y = side ? 46 : A.offsetTop + A.offsetHeight + 8, w = VW - 10 - x, h = VH - 8 - y; if (side && A.offsetTop + A.offsetHeight > VH) return;
      for (var c = 1; c <= n; c++) {
        var r = Math.ceil(n / c), bw = Math.min(430, (w - gap * (c - 1)) / c), bh = Math.min(170, (h - gap * (r - 1)) / r); if (bh < 30 || bw < 90) continue; bh = Math.min(bh, Math.max(56, bw * .62));
        var fs = boards.map(function (b) { return fitText(b, bw, bh).fs; }), lo = Math.min.apply(null, fs), sc = Math.min(lo, 21) + fs.reduce(function (a, b) { return a + b; }, 0) / n * .05 + bw * bh / 5e4 - (side ? .6 : 0) - (cur.q.code && code.scrollWidth > code.clientWidth + 1 ? 14 : 0);   // code cut off at the edge is worse than smaller text
        if (!best || sc > best.sc) best = { sc: sc, side: side, cf: cf, x: x, y: y, w: w, h: h, c: c, r: r, bw: bw, bh: bh };
      }
    });
    if (!best) best = { side: 0, cf: 11, x: 58, y: VH * .55, w: VW - 68, h: VH * .45 - 8, c: 2, r: Math.ceil(n / 2), bw: (VW - 68 - gap) / 2, bh: (VH * .45 - 8) / Math.ceil(n / 2) - gap };
    use(best.side, best.cf); var u = Math.max(2, sharp(true)), s = D / f, yaw = cur.spot.yaw, sy = Math.sin(yaw), cy = Math.cos(yaw), sh = Math.sin(h1), ch = Math.cos(h1), top = best.y + (best.h - best.r * best.bh - (best.r - 1) * gap) / 2;
    boards.forEach(function (b, k) {
      var row = Math.floor(k / best.c), inRow = row === best.r - 1 ? n - row * best.c : best.c, px = best.x + best.w / 2 + (k % best.c - (inRow - 1) / 2) * (best.bw + gap), py = top + best.bh / 2 + row * (best.bh + gap), rt = (px - VW / 2) * s, up = (VH / 2 - py) * s, d = D + .1, fw = d * ch - up * sh;
      b.w = best.bw; b.h = best.bh; b.cv.width = Math.round(b.w * u); b.cv.height = Math.round(b.h * u); b.tx.dispose(); b.m.scale.set(b.w * s, b.h * s, .4); b.m.rotation.order = 'YXZ'; b.m.rotation.x = h1;
      b.home.set(cur.spot.x - sy * fw + cy * rt, cur.spot.y + 1.62 + d * sh + up * ch, cur.spot.z - cy * fw - sy * rt); drawBoard(b, b.st);
    });
    if (glide) glide.h1 = h1; else P.pitch = h1;
  }
  function clearBoards() { boards.forEach(function (b) { scene.remove(b.m); b.tx.dispose(); }); boards = []; }
  // spot = {x,y,z,yaw}: where the player stands while answering
  // the "why" version of a question: same id for the statistics, own voice clips (<id>w_...)
  var lastDeep = {};
  function deep(id) { var v = VISAO[id], b = QS[id]; return v ? { id: id, vid: id + 'w', deep: true, type: 'one', zone: b.zone, src: '+', q: v[0], opts: [[v[1], 1], [v[2], 0, v[3]], [v[4], 0, v[5]]], ex: v[6], pic: b.pic, code: v[7] || '', mono: !!(v[7] && b.mono) } : b; }
  function vid(q) { return q.vid || q.id; }
  // a tall question panel (long program on a phone) must not cover the blocks: look up a little, and move the blocks back when they no longer fit below it
  function fitBoards(dist, mid, half, fx, fz) {
    var f = VH / 2 / Math.tan(36 * Math.PI / 180), low = $('ask').offsetTop + $('ask').offsetHeight + 10, d = dist, h;
    for (var i = 0; i < 40; i++, d *= 1.03) { h = Math.max(glide.h1, Math.atan((mid + half - 1.62) / d) - Math.atan((VH / 2 - low) / f)); if (VH / 2 + f * Math.tan(h - Math.atan((mid - half - 1.62) / d)) < VH - 6) break; }
    glide.h1 = h; boards.forEach(function (b) { b.home.x += fx * (d - dist); b.home.z += fz * (d - dist); });
  }
  function optText(q, i) { var t = q.opts[i][0]; return q.form ? t.replace(/^[A-D]\. /, '').trim() : t; }   // exam options carry their own A. B. C. D., the blocks have letters already
  function ask(id, spot, why) {
    var again = S.stat[id] && S.stat[id].again, dp = lastDeep[id] = !QS[id].form && !!(why || (again ? !lastDeep[id] : mode === 'boss')), q = dp ? deep(id) : QS[id], n = q.opts.length, order = q.opts.map(function (o, i) { return i; }); if (!q.fixed) order = shuffle(order);
    clearBoards(); state = 'ask'; document.exitPointerLock && 0; cur = { q: q, missed: false, step: 0, found: 0, need: q.type === 'multi' ? q.opts.filter(function (o) { return o[1]; }).length : 1, spot: spot, t0: T, lock: false };
    glide = { t: 0, p0: P.p.clone(), p1: new V3(spot.x, spot.y, spot.z), y0: P.yaw, y1: P.yaw + Math.atan2(Math.sin(spot.yaw - P.yaw), Math.cos(spot.yaw - P.yaw)), h0: P.pitch }; P.v.set(0, 0, 0);
    var cols = n > 4 ? 3 : n === 4 ? 2 : n, bw = cols === 3 ? 3.5 : 4.2, bh = bw / 2, rows = Math.ceil(n / cols), gap = .28, mid = .4 + (rows * bh + (rows - 1) * gap) / 2, need = (cols * (bw + gap)) / 2 / (Math.tan(36 * Math.PI / 180) * cam.aspect * .96), dist = Math.max(6.4, need), fx = -Math.sin(spot.yaw), fz = -Math.cos(spot.yaw), rx = Math.cos(spot.yaw), rz = -Math.sin(spot.yaw);
    glide.h1 = Math.atan((mid - 1.62) / dist) + .09; document.body.classList.add('asking');
    var phone = cur.phone = VH <= 520 || VW <= 900;
    order.forEach(function (oi, k) {
      var cv = document.createElement('canvas'); cv.width = 640; cv.height = 320; var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.generateMipmaps = !phone; if (phone) tx.minFilter = THREE.LinearFilter;
      var row = Math.floor(k / cols), inRow = row === rows - 1 ? n - row * cols : cols, u = (k % cols - (inRow - 1) / 2) * (bw + gap), v = ((rows - 1) / 2 - row) * (bh + gap);
      var side = new THREE.MeshLambertMaterial({ color: BCOL[k] }), m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .5), [side, side, side, side, new THREE.MeshBasicMaterial({ map: tx, fog: false }), side]);
      var b = { m: m, cv: cv, tx: tx, col: BCOL[k], let: LET[k], text: optText(q, oi), mono: !!q.mono, raw: !!(q.form && q.mono), oi: oi, on: true, home: new V3(spot.x + fx * dist + rx * u, spot.y + mid + v, spot.z + fz * dist + rz * u), shake: 0, k: k, w: 300, h: 150 }; m.scale.set(bw, bh, 1); m.rotation.y = spot.yaw; m.userData.b = b; m.position.copy(b.home); m.position.y += 9 + k; if (!phone) drawBoard(b); scene.add(m); boards.push(b);
    });
    W.labels.forEach(function (l) { l.visible = false; });
    show($('ask'), true); show($('ex'), false); $('aQ').textContent = q.q; $('aCode').textContent = q.code || ''; show($('aCode'), !!q.code); $('ask').classList.toggle('hc', !!q.code); $('ask').classList.toggle('lc', (q.code || '').split('\n').length > 4); var fig = q.deep ? '' : Film.still(q.id); $('aFig').innerHTML = fig; show($('aFig'), !!fig); $('aSrc').textContent = q.src === '+' ? '🌟 Câu hiểu sâu · ' + q.zone.subject : '📘 ' + q.src.replace(/^[A-Z]+(?= )/, q.zone.subject); $('aNo').textContent = sess.label();
    $('aTip').innerHTML = (TOUCH ? 'Chạm vào khối đáp án đúng' : 'Ngắm rồi <b>bấm chuột</b> để đập khối đáp án, hoặc bấm phím số 1–' + n + ' · <b>H</b> gợi ý (10 xu)'); stepText(); $('ask').classList.remove('side'); $('aCode').style.fontSize = ''; if (phone) { $('toast').classList.remove('on'); phoneBoards(); } else fitBoards(dist, mid, (rows * bh + (rows - 1) * gap) / 2, fx, fz);
    readAloud(again); Sound.fx('pop');
  }
  // full mock exam; from = 'title' | 'pause' | 'win'
  function mock(from) {
    Sound.stopVoice(); if (from === 'pause') show($('menu'), false); var qs = Object.keys(QS).map(function (i) { return QS[i]; }).filter(function (q) { return q.form; }).sort(function (a, b) { return a.form - b.form; });
    Phieu.open({ qs: qs, close: function () { if (from === 'pause') pauseMenu(); }, done: function (r) {
      var n = 0; r.forEach(function (x) { var st = S.stat[x[0]] = S.stat[x[0]] || { r: 0, w: 0 }; if (x[1]) { n++; st.r++; st.again = 0; } else { st.w++; st.again = 1; } }); S.score += n * 10; S.xu += n; Mi.earn(n * 10); save(); hud(); Sound.fx(n >= r.length * .7 ? 'gem' : 'good');
    } });
  }
  function stepText() { var q = cur.q; $('aStep').textContent = q.type === 'seq' ? '👉 ' + q.steps[cur.step][0] : q.type === 'multi' ? 'Đã tìm được ' + cur.found + ' / ' + cur.need : ''; }
  // question first, then every answer; the board being read lights up
  function readAloud(retry) {
    // Mun's game: the question (and step prompt) is read, the answer choices are not (owner 2026-12-26)
    var q = cur.q, c = cur, list = []; if (retry) list.push('l_retry'); list.push(vid(q) + '_q'); if (q.type === 'seq') list.push(q.id + '_s' + c.step);
    Sound.say.apply(null, list); return;
    boards.filter(function (b) { return b.on; }).forEach(function (b) { list.push('chu' + b.let, { clip: vid(q) + '_o' + b.oi, on: function () { if (cur === c) lightUp(b); } }); }); list.push({ on: function () { if (cur === c) lightUp(null); } });
    Sound.say.apply(null, list);
  }
  function lightUp(b) { boards.forEach(function (o) { if (o.on && o.read !== (o === b)) { o.read = o === b; drawBoard(o, o.read ? 'read' : ''); } }); }
  function smash(b, cols) { b.on = false; scene.remove(b.m); for (var i = 0; i < 5; i++) burst(b.m.position.x + (i - 2) * .7 * Math.cos(cur.spot.yaw), b.m.position.y, b.m.position.z - (i - 2) * .7 * Math.sin(cur.spot.yaw), 11, cols, 6, .28, 1); Sound.fx('brk'); }
  function choose(b) {
    if (state !== 'ask' || !b.on || cur.lock || glide || T - cur.t0 < .5) return; P.swing = 0; var q = cur.q, right = q.type === 'seq' ? q.steps[cur.step][1] === b.oi : !!q.opts[b.oi][1]; lightUp(null); Sound.stopVoice();
    if (!right) return wrong(b);
    if (q.type === 'seq') {
      cur.step++; var again = q.steps.slice(cur.step).some(function (s) { return s[1] === b.oi; });
      if (again) burst(b.m.position.x, b.m.position.y, b.m.position.z, 20, CONF, 5, .2); else smash(b, [b.col, '#ffffff', '#7dff8f']);
      if (cur.step < q.steps.length) { Sound.fx('part'); add(20); stepText(); Sound.say(q.id + '_s' + cur.step); return; }
    } else { cur.found++; smash(b, [b.col, '#ffffff', '#7dff8f']); stepText(); if (cur.found < cur.need) { Sound.fx('part'); add(20); return; } }
    finish();
  }
  function add(n) { Mi.earn(n); S.score = Math.max(0, S.score + n); pop((n > 0 ? '+' : '−') + Math.abs(n), n > 0 ? '#8dff9d' : '#ffb14a'); hud(); }
  function wrong(b) {
    var q = cur.q; cur.missed = true; combo = 0; Sound.setCombo(0); Sound.fx('bad'); add(mode === 'boss' ? -15 : -10); flash('rgba(255,120,40,.75)'); b.shake = .5; var i = Math.floor(Math.random() * CHEER.length);
    if (q.type !== 'seq') { b.on = false; drawBoard(b, 'off'); }
    toast('💪 ' + CHEER[i] + (q.opts[b.oi][2] ? '<br><span style="font-size:.86em;color:#ffe89a">' + b.let + ': ' + q.opts[b.oi][2] + '</span>' : q.type === 'seq' ? '<br><span style="font-size:.86em;color:#ffe89a">Khối này chưa phải lúc này đâu.</span>' : ''), 5200); Sound.say('cheer' + i); if (mode === 'boss') boss.attack();
  }
  function finish() {
    var q = cur.q, ok = !cur.missed, st = S.stat[q.id] = S.stat[q.id] || { r: 0, w: 0 }; cur.lock = true;
    if (ok) { combo++; st.r++; st.again = 0; } else { st.w++; st.again = 1; }
    // coins: double when a question missed on an earlier day is right today
    var td = Mi.today(), fixed = ok && (st.fix || (st.fix === undefined && st.w)) && st.wd !== td; if (!ok) { st.fix = 1; st.wd = td; } else if (fixed) st.fix = 0;
    cur.xu = ok ? fixed ? 4 : 2 : 0; cur.fixed = fixed; S.xu += cur.xu; cur.news = Mi.answered();
    var n = ok ? 100 + Math.min(combo - 1, 5) * 20 : 50; Sound.setCombo(combo); add(n); Sound.fx('good'); bot.cheer = 2; $('toast').classList.remove('on'); flash('rgba(90,255,140,.6)'); burst(cam.position.x - Math.sin(P.yaw) * 5, cam.position.y + 2, cam.position.z - Math.cos(P.yaw) * 5, 60, CONF, 7, .16, 1.5, 7);
    boards.forEach(function (b) { if (b.on) scene.remove(b.m); }); sess.answered(q.id, ok); save(); hud();
    var c = cur; setTimeout(function () { explain(q, ok, n, c); }, mode === 'boss' ? 1500 : 650); if (mode === 'boss') boss.hurt(ok);
  }
  function explain(q, ok, n, c) {
    if (cur !== c) return; state = 'explain'; show($('ask'), false); var e = $('ex'), i = Math.floor(Math.random() * PRAISE.length), k = e.querySelectorAll('h3,.pic,.ans,#exp,.src,.go'), fid = Film.has(vid(q)) ? vid(q) : q.id, film = Film.has(fid); show(e, true); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; e.classList.toggle('film', film); if (film) Film.play($('exf'), fid); else $('exf').innerHTML = '';
    k[0].textContent = ok ? '🎉 ' + PRAISE[i] : '👏 Làm được rồi! Câu này sẽ gặp lại để nhớ kĩ hơn nhé!'; k[1].innerHTML = q.pic.split(/\s+/).map(function (s, j) { return '<span style="animation-delay:' + (.15 + j * .16) + 's">' + s.replace(/</g, '&lt;') + '</span>'; }).join('');
    k[2].textContent = '✅ ' + (q.type === 'seq' ? q.steps.map(function (s) { return q.opts[s[1]][0]; }).join(' → ') : q.opts.map(function (o, i) { return o[1] ? optText(q, i) : ''; }).filter(Boolean).join(' · ')); k[3].textContent = '💡 ' + q.ex; k[4].textContent = ok ? '+' + n + ' điểm' + (combo > 1 ? ' · liên hoàn x' + combo : '') : '+50 điểm vì không bỏ cuộc'; if (c.xu) k[4].textContent += c.fixed ? ' · 🟡 +' + c.xu + ' xu gấp đôi vì đã nhớ câu từng sai!' : ' · 🟡 +' + c.xu + ' xu';
    show($('news'), !!c.news); if (c.news) { $('news').textContent = '🐍 Đủ ' + Mi.GOAL + ' câu hôm nay! Mun có ' + c.news.n + ' dấu chuyên cần.' + (c.news.gift ? ' 🎁 Mở quà: ' + c.news.gift.icon + ' ' + c.news.gift.t + '!' : ''); Sound.fx('gem'); bot.cheer = 4; }
    k[5].textContent = TOUCH ? '👉 Chạm để đi tiếp' : '👉 Bấm chuột hoặc Space để đi tiếp'; k[5].classList.remove('on'); c.ready = false; setTimeout(function () { c.ready = true; k[5].classList.add('on'); }, 1500);
    if (ok) Sound.say('praise' + i, vid(q) + '_e'); else Sound.say(vid(q) + '_e');
  }
  function next() { if (state !== 'explain' || !cur || !cur.ready) return; Sound.stopVoice(); clearInterval($('exf')._film); show($('ex'), false); clearBoards(); cur = null; sess.next(); }
  function endSession() { sharp(false); document.body.classList.remove('asking'); state = 'play'; cur = null; sess = null; glide = null; clearBoards(); show($('ask'), false); show($('ex'), false); W.labels.forEach(function (l) { l.visible = true; }); refreshWorld(); save(); turnT = 1.6; }
  function hint() {
    if (state !== 'ask' || cur.lock) return; if (S.xu < 10) return toast('💡 Gợi ý cần 10 xu. Nhặt thêm xu vàng trên đảo nhé!'); var q = cur.q, bad = q.type === 'seq' ? null : rand(boards.filter(function (b) { return b.on && !q.opts[b.oi][1]; }));
    if (q.type === 'seq') { var b = boards.filter(function (b) { return b.oi === q.steps[cur.step][1]; })[0]; b.shake = .8; drawBoard(b, 'read'); setTimeout(function () { if (b.on) drawBoard(b); }, 1500); } else if (bad) { bad.on = false; drawBoard(bad, 'off'); } else return toast('Các khối còn lại đều đúng rồi, đập thôi!');
    S.xu -= 10; Sound.fx('coin'); hud(); toast(q.type === 'seq' ? '💡 Khối đang sáng lên là đáp án của bước này!' : '💡 Một đáp án sai đã bị loại!');
  }

  function startZone(i) {
    setAuto(false);
    var z = ZONES[i], o = S.zones[z.id], wz = W.zones[i], s = wz.stations[Math.min(o.st, 2)], n = 0, right = [], bonus = false, last = o.st >= 2, size = Math.max(1, Math.ceil(zoneTotal(z) / 3));
    var spot = { x: s.x + .5, y: W.BASE + 1.01, z: s.z + .5, yaw: Math.atan2(-(wz.x - s.x), -(wz.z - s.z)) }; stationObj.all[i].g.visible = false;
    sess = {
      zone: z.id,
      label: function () { return bonus ? '🌟 Thử thách' : last ? 'Còn ' + o.q.length + ' câu' : 'Câu ' + (n + 1) + ' / ' + size; },
      answered: function (id, ok) { if (bonus) return; if (VISAO[id] && !lastDeep[id]) right.push(id); o.q.shift(); n++; if (!o.tried) o.tried = {}; if (!o.tried[id]) { o.tried[id] = 1; o.seen++; if (ok) o.first++; } if (ok) o.ok[id] = 1; else o.q.splice(Math.min(o.q.length, 2), 0, id); },
      next: function () {
        // every station closes with one "why" question about something just answered
        if (!bonus && right.length && (!o.q.length || (!last && n >= size))) { bonus = true; if (!o.q.length) { o.stars = starsOf(o); save(); } return ask(rand(right), spot, true); }
        if (!o.q.length) return gem(i);
        if (!last && n >= size) { o.st++; endSession(); Sound.fx('portal'); toast('✨ Xong một trạm! Viên pha lê tiếp theo đã hiện ra, chạy tới đó nào!', 4000); burst(spot.x, spot.y + 2, spot.z, 60, CONF, 8, .2, 1.4); return; }
        ask(o.q[0], spot);
      }
    };
    ask(o.q[0], spot);
  }
  function starsOf(o) { var r = o.first / Math.max(1, o.seen); return r >= .9 ? 3 : r >= .65 ? 2 : 1; }
  function gem(i) {
    var z = ZONES[i], o = S.zones[z.id]; o.done = true; o.stars = starsOf(o); S.xu += 10; endSession(); add(200); Sound.fx('gem'); bot.cheer = 4; var all = gemCount() === NG;
    toast('<span style="font-size:1.5em">' + z.icon + ' ' + z.gem + ' đã về tay!</span><br>' + '⭐'.repeat(o.stars) + ' · Nâng cấp: <b>' + TIER[tierNo()][0] + '</b> · +200 điểm, +10 xu' + (all ? '<br>🐍 Cổng Hang Bug ở giữa đảo đã mở!' : ''), 6500);
    for (var k = 0; k < 6; k++) setTimeout(function () { burst(P.p.x + (Math.random() - .5) * 12, P.p.y + 6, P.p.z + (Math.random() - .5) * 12, 45, CONF, 8, .2, 1.8, 6); Sound.fx('firework'); }, 400 + k * 350); Sound.say(all && NG === 6 ? 'l_portal' : 'l_gem')   /* that clip says six gems */;
  }

  // ---------- dragon ----------
  var boss = { g: null, hp: 0, max: 12, hurtT: 0, shots: [] };
  function buildDragon() {
    var g = boss.g = new THREE.Group(), B = '#3776ab', Y = '#ffd43b', D = '#1f4f7a', E = '#e2233f'; boss.mats = []; function b(p, c, a, d, e, x, y, z) { var m = W.bx(p, W.mat(c, { emissive: '#000000' }), a, d, e, x, y, z); boss.mats.push(m.material); return m; }
    b(g, B, 6, 4.6, .5, 0, 2.6, .6); b(g, Y, 4.4, 3.4, .3, 0, 2.5, .9); [[-1.2, 3], [1.1, 2], [-.4, 1.6]].forEach(function (q) { b(g, E, .5, .5, .2, q[0], q[1], 1.1); });   // cobra hood with red "bugs"
    var h = boss.head = new THREE.Group(); h.position.set(0, 4.4, 2.2); g.add(h); b(h, B, 3, 2.2, 3.4, 0, 0, 0); b(h, Y, 2.6, .5, 2.8, 0, -1.05, .3); boss.jaw = b(h, D, 2.6, .5, 2.6, 0, -1.35, .9);
    [-.75, .75].forEach(function (x) { b(h, '#ffffff', .8, .8, .1, x, .55, 1.72); b(h, E, .36, .5, .1, x, .5, 1.8); b(h, '#2a1050', .14, 1.7, .14, x * .7, 1.9, .2); b(h, E, .42, .42, .42, x * .7 + x * .1, 2.8, .2); });
    b(h, E, .26, .1, 1.3, 0, -1.15, 2.4); [-.18, .18].forEach(function (x) { b(h, E, .14, .1, .5, x, -1.15, 3.2); });   // forked tongue
    boss.wings = []; boss.tail = []; var p = g, n = 9; for (var i = 0; i < n; i++) { var t = new THREE.Group(), w = 2.6 - i * .2; t.position.set(0, i ? -.95 : 1.2, i ? -1.15 : -.4); b(t, i % 2 ? Y : B, w, w * .85, 1.5, 0, 0, -.6); if (i % 3 === 1) b(t, E, .45, .45, .2, w / 2 - .2, .2, -.2); p.add(t); p = t; boss.tail.push(t); }
    b(p, Y, .7, .6, 1.2, 0, 0, -1.6); g.visible = false; scene.add(g);
  }
  boss.attack = function () { var f = W.bx(scene, new THREE.MeshBasicMaterial({ color: '#ff7a1e' }), 1.1, 1.1, 1.1, 0, 0, 0); boss.head.getWorldPosition(f.position); boss.shots.push({ m: f, t: 0, from: f.position.clone(), to: null }); Sound.fx('roar'); };
  boss.hurt = function (ok) { var f = W.bx(scene, new THREE.MeshBasicMaterial({ color: '#7dfff5' }), .6, .6, .6, 0, 0, 0); f.position.copy(cam.position); boss.shots.push({ m: f, t: 0, from: cam.position.clone().add(new V3(.4, -.4, 0)), to: 1, ok: ok }); Sound.fx('laser'); };
  function stepBoss(t, dt) {
    if (mode !== 'boss') return; var A = W.ARENA, g = boss.g; boss.hurtT = Math.max(0, boss.hurtT - dt); var y = A.y + 8.6 + Math.sin(t * 1.4) * .6 - (boss.dead ? Math.min(5, (t - boss.dead) * 2.4) : 0); g.position.set(A.x + .5 + Math.sin(t * .6) * (boss.dead ? 0 : 1.8), y, A.z - 9 - boss.hurtT * 3); g.rotation.z = boss.dead ? 0 : Math.sin(t * .8) * .06; g.rotation.x = boss.hurtT * .6;
    boss.wings.forEach(function (w) { w.rotation.z = w.s * Math.sin(t * (boss.dead ? 9 : 4.5)) * .5; }); boss.tail.forEach(function (k, i) { k.rotation.y = Math.sin(t * 2 - i * .7) * .28; k.rotation.x = .1; }); boss.head.rotation.y = Math.sin(t * .9) * .2; boss.jaw.rotation.x = .1 + Math.max(0, Math.sin(t * 2.2)) * .3;
    boss.mats.forEach(function (m) { m.emissive.setRGB(boss.hurtT, boss.hurtT * .5, boss.hurtT * .3); });
    boss.shots = boss.shots.filter(function (s) { s.t += dt * 1.7; var to = s.to ? tv.copy(g.position) : tv.copy(cam.position); s.m.position.lerpVectors(s.from, to, Math.min(1, s.t)); s.m.rotation.set(t * 9, t * 7, 0); burst(s.m.position.x, s.m.position.y, s.m.position.z, 2, s.to ? ['#7dfff5', '#ffffff'] : ['#ff7a1e', '#ffd23a'], 1.5, .22, .5, 0);
      if (s.t < 1) return true; scene.remove(s.m); Sound.fx('boom'); shake = .5; if (s.to) { burst(to.x, to.y, to.z, 60, ['#ff5f6d', '#ffd84a', '#ffffff'], 10, .35, 1.2); boss.hurtT = 1; Sound.fx('roar'); if (s.ok) boss.hp--; bossBar(); } else flash('rgba(255,60,20,.9)'); return false; });
  }
  function bossBar() { $('bossbar').querySelector('.bar div').style.width = Math.max(0, boss.hp) / boss.max * 100 + '%'; }
  function startBoss() {
    setAuto(false);
    state = 'cut'; Sound.fx('portal'); fade(function () {
      var A = W.ARENA, pool = {}; ACT.forEach(function (z) { runOf(z).forEach(function (q) { pool[q.id] = 1; }); }); var all = shuffle(Object.keys(QS).filter(function (i) { return pool[i] || S.stat[i]; })); all.sort(function (a, b) { function w(i) { var s = S.stat[i]; return s ? s.w - s.r * .3 : 0; } return w(b) - w(a); });
      // half weak spots, half random, every zone represented where possible
      var pickd = all.slice(0, 6), rest = shuffle(all.slice(6)); ACT.forEach(function (z) { if (pickd.length < 12 && !pickd.some(function (i) { return QS[i].zone === z; })) pickd.push(rest.filter(function (i) { return QS[i].zone === z; })[0]); }); rest.forEach(function (i) { if (pickd.length < 12 && pickd.indexOf(i) < 0) pickd.push(i); }); pickd = shuffle(pickd);
      mode = 'boss'; boss.hp = boss.max = pickd.length; boss.dead = 0; boss.g.visible = true; bossBar(); show($('bossbar'), true); var spot = { x: A.x + .5, y: A.y + 1.01, z: A.z + 9, yaw: 0 }; P.p.set(spot.x, spot.y, spot.z); P.yaw = 0; P.pitch = .25; P.v.set(0, 0, 0); hud(); Sound.setMusic('boss'); Sound.fx('roar'); toast('🐍 <b>Ssss… Ta là Rắn Bug!</b><br>Code của ngươi toàn lỗi! Trả lời đúng hết thì ta mới chịu thua!', 5000); Sound.say('l_boss');
      sess = { label: function () { return '🐍 Còn ' + pickd.length + ' câu'; }, answered: function (id, ok) { pickd.shift(); if (!ok) pickd.splice(Math.min(pickd.length, 2), 0, id); }, next: function () { if (!pickd.length) return victory(); ask(pickd[0], spot); } };
      setTimeout(function () { if (mode === 'boss' && state === 'cut') ask(pickd[0], spot); }, 5200);
    });
  }
  function leaveBoss() { mode = 'zone'; boss.g.visible = false; show($('bossbar'), false); endSession(); goHome(); }
  function victory() {
    state = 'cut'; sharp(false); document.body.classList.remove('asking'); clearBoards(); show($('ask'), false); boss.hp = 0; bossBar(); boss.dead = T; S.boss = true; S.wins++; S.score += 1000; Mi.earn(1000); S.xu += 50; save(); hud(); Sound.setMusic('win'); Sound.fx('gem'); Sound.say('l_win'); bot.cheer = 9; var A = W.ARENA;
    (function () { var f = 0, n = 0; ACT.forEach(function (z) { f += S.zones[z.id].first; n += S.zones[z.id].seen; }); var p = Math.round(f / Math.max(1, n) * 100); setTimeout(function () { Online.won(S.score, p >= 90 ? 'HUYỀN THOẠI PYTHON' : p >= 70 ? 'THỢ SĂN BUG' : 'LẬP TRÌNH VIÊN KIÊN CƯỜNG'); }, 1200); })();
    toast('🐍 “Ssss… Hết lỗi thật rồi! Ta chịu thua!”', 5000); for (var k = 0; k < 26; k++) setTimeout(function () { burst(A.x + (Math.random() - .5) * 24, A.y + 7 + Math.random() * 7, A.z - 6 + Math.random() * 6, 50, [rand(CONF), rand(CONF), '#fff'], 9, .24, 1.6, 5); Sound.fx('firework'); }, k * 420);
    setTimeout(function () {
      state = 'win'; unlock(); show($('win'), true); var f = 0, n = 0; ACT.forEach(function (z) { f += S.zones[z.id].first; n += S.zones[z.id].seen; }); var p = Math.round(f / Math.max(1, n) * 100);
      $('win').querySelector('.big').innerHTML = '👑 ' + who() + ' đã diệt Rắn Bug! 👑<br>⭐ ' + S.score + ' điểm &nbsp; 🎯 Đúng ngay lần đầu: ' + p + '%<br>🏆 Danh hiệu: ' + (p >= 90 ? 'HUYỀN THOẠI PYTHON' : p >= 70 ? 'THỢ SĂN BUG' : 'LẬP TRÌNH VIÊN KIÊN CƯỜNG') + '<br>Số lần phá đảo: ' + S.wins + ' ' + cup(S.wins)[0] + ' ' + cup(S.wins)[1] + (ACT.some(function (z) { return z.qs.length > BIG; }) ? '<br><small>Bấm “Phá đảo lần nữa”: câu mới đang chờ!</small>' : '') + (p < 90 ? '<br><small>Chơi lại để đạt trên 90% nhé!</small>' : '');
    }, 7500);
  }

  // cup for the number of wins
  var CUPS = [[1, '🥉', 'Cúp Đồng'], [3, '🥈', 'Cúp Bạc'], [5, '🥇', 'Cúp Vàng'], [10, '💎', 'Cúp Kim Cương'], [20, '🐍', 'Chúa tể Bug']];
  function cup(n) { var c = CUPS.filter(function (k) { return n >= k[0]; }).pop(); return c ? [c[1], c[2]] : ['', '']; }
  function nextCup(n) { var c = CUPS.filter(function (k) { return n < k[0]; })[0]; return c ? ' · còn ' + (c[0] - n) + ' lần nữa là được ' + c[1] + ' ' + c[2] : ''; }
  // ---------- menus ----------
  function menu(html) { $('menu').firstChild.classList.remove('gold'); $('menu').firstChild.innerHTML = html; show($('menu'), true); }
  function pauseMenu() {
    if (state === 'title' || state === 'win') return; paused = true; Sound.stopVoice(); keys = {};
    menu('<h2>⏸️ Tạm nghỉ</h2><div class="set"><label>🎵 Nhạc <input type="range" id="oM" min="0" max="1" step=".05" value="' + Sound.opts.music + '"></label><label>🔔 Tiếng động <input type="range" id="oS" min="0" max="1" step=".05" value="' + Sound.opts.sfx + '"></label><label>🗣️ Giọng đọc <input type="range" id="oV" min="0" max="1" step=".05" value="' + Sound.opts.voice + '"></label><label><input type="checkbox" id="oL"' + (low ? ' checked' : '') + '> Đồ hoạ nhẹ (máy yếu)</label></div><div class="row"><button class="btn" data-a="go">▶️ Chơi tiếp</button><button class="btn b2" data-a="book">📒 Sổ tay</button><button class="btn b2" data-a="secp">🎁 Bí mật ' + secTotal() + '/' + BIMAT.length + '</button><button class="btn b2" data-a="tlp">✍️ Tự luận</button><button class="btn b2" data-a="mock">📝 Thi thử</button><button class="btn b2" data-a="filmp">🎬 Rạp phim</button><button class="btn b2" data-a="guide">❓ Cách chơi</button><button class="btn b2" data-a="pick">📚 Đổi môn</button><button class="btn b2" data-a="calpause">📅 Chuyên cần</button>' + (Mi.seat() ? '<button class="btn b2" data-a="rank">🏆 Xếp hạng</button>' : '') + '<button class="btn b3" data-a="home">🏝️ Về giữa đảo</button></div>');
    ['oM', 'oS', 'oV'].forEach(function (i, k) { $(i).oninput = function () { Sound.opts[['music', 'sfx', 'voice'][k]] = +this.value; Sound.apply(); save(); }; }); $('oL').onchange = function () { S.opts.low = this.checked; quality(this.checked); save(); };
  }
  function guide(from) {
    bookFrom = from; function r(i, t) { return '<div><b class="gi">' + i + '</b><span>' + t + '</span></div>'; }
    var ctl = TOUCH ? r('🕹️', '<b>Đi:</b> kéo vòng tròn bên trái') + r('👆', '<b>Nhìn quanh:</b> vuốt ở nửa màn hình bên phải') + r('🧭', '<b>Lạc đường?</b> Chạm nút la bàn, Rô-bốt dẫn đi tới nơi') + r('⬆️', '<b>Nhảy:</b> nút mũi tên lên') + r('⛏️', '<b>Đập khối, chọn đáp án:</b> chạm vào khối') + r('🧱', '<b>Đặt khối:</b> nút viên gạch') + r('📱', 'Cầm <b>ngang</b> điện thoại để chơi')
      : r('🚶', '<b>Đi:</b> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> &nbsp;<b>Chạy:</b> giữ <kbd>Shift</kbd>') + r('👀', '<b>Nhìn quanh:</b> di chuột') + r('🧭', '<b>Lạc đường?</b> bấm <kbd>G</kbd>, Rô-bốt dẫn đi tới nơi') + r('⬆️', '<b>Nhảy:</b> <kbd>Space</kbd>') + r('⛏️', '<b>Đập khối, chọn đáp án:</b> chuột trái, hoặc phím <kbd>1</kbd>–<kbd>6</kbd>') + r('🧱', '<b>Đặt khối:</b> chuột phải') + r('🏝️', '<b>Về giữa đảo:</b> <kbd>R</kbd> &nbsp;<b>Tạm nghỉ:</b> <kbd>Esc</kbd>');
    menu('<h2>❓ Cách chơi</h2><div class="gd"><h3>🎯 Nhiệm vụ phá đảo</h3>' + r('1', 'Đi theo <b>mũi tên vàng trên đất</b> tới <b>cột sáng</b> có viên pha lê.') + r('2', 'Đọc câu hỏi và đoạn code, rồi <b>đập đúng khối đáp án</b>.') + r('3', 'Xong 3 trạm của một vùng thì nhận <b>1 viên ngọc</b>.') + r('4', 'Đủ <b>' + NG + ' viên ngọc</b>, vào cổng ở giữa đảo để diệt <b>Rắn Bug</b>!')
      + '<h3>🎮 Điều khiển</h3>' + ctl + '<h3>⭐ Điểm và trợ giúp</h3>' + r('✅', 'Đúng ngay lần đầu: <b>+100 điểm</b>, đúng liên tiếp được thưởng thêm.') + r('💪', 'Sai: trừ 10 điểm, đọc gợi ý rồi thử lại. Câu đó sẽ gặp lại sau.') + r('💡', 'Bí quá? Dùng <b>10 xu vàng</b> để xin gợi ý' + (TOUCH ? ' (nút 💡).' : ' (phím <kbd>H</kbd>).')) + r('🎁', 'Trên đảo có <b>' + BIMAT.length + ' rương bí mật</b>. Rô-bốt kêu bíp bíp là rương ở gần đó!') + r('🌟', 'Cuối mỗi trạm có câu <b>thử thách</b>: hiểu vì sao thì mới trả lời được.') + r('🔊', 'Nghe đọc lại câu hỏi' + (TOUCH ? ': nút 🔊.' : ': phím <kbd>L</kbd>.'))
      + '</div><div class="row"><button class="btn" data-a="' + (from === 'start' ? 'start' : 'back') + '">' + (from === 'start' ? '▶️ Hiểu rồi, chơi thôi!' : 'Đóng') + '</button></div>'); $('menu').firstChild.scrollTop = 0;
  }
  var bookFrom = '';
  // ---------- diligence calendar, gifts, sharing between devices ----------
  var calM = 0;
  function calendar(from) {
    if (from) { bookFrom = from; calM = 0; } var now = new Date(), m = new Date(now.getFullYear(), now.getMonth() + calM, 1), lead = (m.getDay() + 6) % 7, len = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), n = Mi.stamps(), dn = Mi.dayN(Mi.today()), wk = 0, cells = '';
    for (var i = 0; i < (now.getDay() + 6) % 7 + 1; i++) if (Mi.dayN(Mi.dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))) >= Mi.GOAL) wk++;
    for (i = 0; i < lead; i++) cells += '<i></i>';
    for (i = 1; i <= len; i++) { var d = Mi.dstr(new Date(m.getFullYear(), m.getMonth(), i)), c = Mi.dayN(d); cells += '<i class="d' + (c >= Mi.GOAL ? ' ok' : '') + (d === Mi.today() ? ' now' : '') + '">' + (c >= Mi.GOAL ? '🐍' : i) + (c && c < Mi.GOAL ? '<u>' + c + '</u>' : '') + '</i>'; }
    var nx = GIFTS.filter(function (g) { return g.d > n; })[0];
    var h = '<h2>📅 Lịch chuyên cần của ' + who() + '</h2><div class="cal"><div><div class="mh"><button data-a="calp">◀</button><b>Tháng ' + (m.getMonth() + 1) + '/' + m.getFullYear() + '</b><button data-a="caln"' + (calM >= 0 ? ' disabled' : '') + '>▶</button></div><div class="mg">' + ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (x) { return '<b>' + x + '</b>'; }).join('') + cells + '</div></div><div class="cr">'
      + '<p><b>Hôm nay:</b> ' + (dn >= Mi.GOAL ? 'đã đủ, giỏi quá! 🐍' : dn + '/' + Mi.GOAL + ' câu, thêm ' + (Mi.GOAL - dn) + ' câu là được 🐍') + '</p><p><b>Tuần này:</b> ' + wk + ' ngày &nbsp; <b>Tất cả:</b> ' + n + ' ngày</p>'
      + GIFTS.map(function (g) { var own = n >= g.d; return '<div class="gf' + (own ? ' own' : '') + '"><span>' + (own ? g.icon : '🔒') + '</span><b>' + g.t + '<small>' + (own ? 'Đã nhận' : 'Còn ' + (g.d - n) + ' ngày') + '</small></b>' + (own && g.id !== 'xu' ? '<button data-a="gift" data-g="' + g.id + '">' + (Mi.has(g.id) ? 'Đang dùng ✓' : 'Dùng') + '</button>' : '') + '</div>'; }).join('')
      + '<p class="nt">' + (nx ? 'Nghỉ một hôm cũng không mất dấu nào đâu nhé!' : 'Mun đã nhận hết quà rồi. Siêu chăm chỉ!') + '</p></div></div>';
    if (KHO) h += '<div class="cl"><span id="cst"></span>' + (Mi.code() ? '<button data-a="sync">🔄 Lưu ngay</button>' : '') + '<button data-a="code">🔑 ' + (Mi.code() ? 'Thoát' : 'Nhập mã số') + '</button></div>';
    menu(h + '<div class="row"><button class="btn" data-a="back">Đóng</button></div>'); cloud(Mi.info());
  }
  function cloud(i) {
    var e = $('cst'); if (!e) return; e.textContent = !Mi.code() ? '📱 Điểm đang chỉ lưu trên máy này.' : i.state === 'run' ? '☁️ Đang lưu…' : i.state === 'ok' ? '☁️ Đã lưu chung lúc ' + new Date(i.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : i.state === 'code' ? '⚠️ Mã chưa đúng, con xem lại nhé!' : i.state === 'off' ? '📴 Chưa có mạng. Cứ chơi, có mạng game sẽ tự lưu.' : '☁️ Đang chờ lưu…';
  }
  function codeBox() {
    var on = !!Mi.code();
    menu('<h2>🔑 Mã số của con</h2><p style="font-weight:700">' + (on ? 'Máy này đã có mã. Dùng xong máy của người khác thì bấm Thoát nhé, điểm vẫn được giữ.' : 'Gõ 8 số của con để lấy điểm, xu và lịch chuyên cần về máy này.') + '</p>' + (on ? '' : '<input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="numeric" placeholder="0000 0000">') + '<p id="cerr"></p><div class="row">' + (on ? '<button class="btn" data-a="leave">🚪 Thoát khỏi máy này</button>' : '<button class="btn" data-a="codeok">Vào thôi!</button>') + '<button class="btn b3" data-a="cal">Quay lại</button></div>');
    if (!on) { $('code').focus(); $('code').onkeydown = function (e) { if (e.key === 'Enter') enterCode(); }; }
  }
  function enterCode() {
    $('cerr').textContent = 'Đang mở…'; Mi.setCode($('code').value).then(function (ok) { if (ok) { buttons(); if (Mi.played()) whose(); else signedIn(); } else if ($('cerr')) $('cerr').textContent = 'Mã số chưa đúng, con xem lại 8 số nhé!'; });
  }
  // ---------- players, nicknames, leaderboard ----------
  var ANI = ['🐣', '🐶', '🐱', '🦊', '🐼', '🐯', '🐸', '🐵', '🦄', '🐰', '🐨', '🐙'], ani = '', tab = 'd';
  Online.hooks.open = function () { if (locked()) unlock(); else if (!paused && (state === 'play' || state === 'ask' || state === 'explain')) pauseMenu(); };
  function who() { return Online.name() || Mi.me('n') || 'Mun'; }
  function buttons() { show($('bCode'), !!KHO && !Mi.code()); show($('bRank'), !!KHO && !!Mi.code()); }
  function whose() { menu('<h2>🤔 Điểm trên máy này là của con à?</h2><p style="font-weight:700">Máy này đã có người chơi trước đó.</p><div class="row"><button class="btn" data-a="mine">Của con, gộp vào</button><button class="btn b2" data-a="notmine">Của bạn khác</button></div>'); }
  function signedIn() { Mi.sync().then(function () { if (!Mi.seat()) calendar(bookFrom); else if (Mi.me('n')) ranking(bookFrom); else nickBox(); }); }
  function nickBox() {
    ani = Mi.me('a') || rand(ANI);
    menu('<h2>✏️ Biệt danh của con</h2><p style="font-weight:700">Các bạn sẽ thấy tên này trên bảng xếp hạng. Đừng dùng họ tên thật nhé!</p><input id="code" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Ví dụ: Siêu Rồng"><div class="ani">' + ANI.map(function (a) { return '<button data-a="ani" data-g="' + a + '"' + (a === ani ? ' class="on"' : '') + '>' + a + '</button>'; }).join('') + '</div><p id="cerr"></p><div class="row"><button class="btn" data-a="nickok">Xong!</button></div>');
    $('code').value = Mi.me('n'); $('code').onkeydown = function (e) { if (e.key === 'Enter') nickOk(); };
  }
  function nickOk() { var n = Mi.cut($('code').value); if (n.length < 2) { $('cerr').textContent = 'Biệt danh cần ít nhất 2 chữ nhé!'; return; } Mi.setMe(n, ani); ranking(bookFrom); }
  var KIND = { d: ['Hôm nay', 'Nhất ngày', 'hôm qua', '🌟'], w: ['Tuần này', 'Nhất tuần', 'tuần trước', '🏆'], m: ['Tháng này', 'Nhất tháng', 'tháng trước', '👑'] }, bd = null;
  function champs(l, k) { return Mi.rank(l, k, 1).filter(function (e) { return e.r === 1 && e.s > 0; }); }
  function ranking(from) {
    if (from) bookFrom = from; if (!bd) menu('<h2>🏆 Bảng xếp hạng</h2><p style="font-weight:700">Đang tải…</p><div class="row"><button class="btn" data-a="back">Đóng</button></div>'); else drawRank();
    var e = $('menu').firstChild.firstChild; Mi.board().then(function (l) { bd = l; if (e.isConnected || $('rk')) drawRank(); }, function (x) { if (!bd && e.isConnected) e.nextSibling.textContent = x.message === 'code' ? 'Bảng xếp hạng chưa được mở. Nhờ người lớn kiểm tra nhé!' : '📴 Chưa có mạng, lát nữa con xem lại nhé!'; });
  }
  function drawRank() {
    var h = '<h2 id="rk"><i>🏆</i> BẢNG VÀNG <i>🏆</i></h2><div class="hon">' + ['d', 'w', 'm'].map(function (k) { var c = champs(bd, k), t = KIND[k]; return '<div><span>' + t[3] + '</span><b>' + t[1] + '<small>' + t[2] + '</small></b><em>' + (c.length ? c.slice(0, 3).map(function (e) { return e.a + ' ' + e.n; }).join('<br>') : '<small>Đang chờ chủ nhân</small>') + '</em></div>'; }).join('') + '</div><div class="tabs">'
      + ['d', 'w', 'm'].map(function (k) { return '<button data-a="tab" data-g="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + KIND[k][0] + '</button>'; }).join('') + '</div>';
    var r = Mi.rank(bd, tab, 0), on = r.filter(function (e) { return e.s > 0; }), rest = r.filter(function (e) { return !e.s; }), you = function (e) { return e.mine ? ' me' : ''; };
    h += on.length ? '<div class="pod">' + [1, 0, 2].map(function (i) { var e = on[i]; return e ? '<div class="p' + e.r + you(e) + '"><u>' + (e.r === 1 ? '👑' : '') + '</u><span>' + e.a + '</span><b>' + e.n + '</b><div><strong>' + e.r + '</strong>' + e.s + ' điểm<small>🍞 ' + e.t + ' ngày</small></div></div>' : '<div class="p0"></div>'; }).join('') + '</div>' : '<p style="font-weight:800;padding:14px">Bục vàng đang trống. Con lên nhận hạng nhất đi nào!</p>';
    h += '<div class="rk">' + on.slice(3).map(function (e) { return '<div class="' + you(e) + '"><b>' + e.r + '</b><span>' + e.a + ' ' + e.n + '</span><small>🍞 ' + e.t + '</small><b>' + e.s + '</b></div>'; }).join('');
    if (rest.length) h += '<p class="nt">Chưa có điểm ' + KIND[tab][0].toLowerCase() + ': ' + rest.map(function (e) { return e.a + ' ' + e.n; }).join(', ') + '</p>';
    var c = $('menu').firstChild, y = c.querySelector('#rk') ? c.scrollTop : 0; menu(h + '</div><div class="row"><button class="btn" data-a="back">Đóng</button><button class="btn b3" data-a="nick">✏️ Đổi biệt danh</button></div>'); c.classList.add('gold'); c.scrollTop = y; drawGold();
  }
  // the same champions on a golden monument in the plaza
  var gold = null;
  function buildGold() {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    var g = new THREE.Group(), au = W.mat('#ffc21a', { emissive: '#c77a00', emissiveIntensity: .45 }), dk = W.mat('#e09a10', { emissive: '#7a4300', emissiveIntensity: .4 });
    [-3.7, 3.7].forEach(function (x) { W.bx(g, dk, 1.3, .5, 1.3, x, .25, 0); W.bx(g, au, .75, 6.4, .75, x, 3.4, 0); W.bx(g, dk, 1.1, .45, 1.1, x, 6.75, 0); W.bx(g, new THREE.MeshBasicMaterial({ color: '#fff3a0' }), .6, .6, .6, x, 7.25, 0); });
    W.bx(g, au, 7, .5, .7, 0, 6.35, 0); W.bx(g, au, 7, .5, .7, 0, 1.75, 0); W.bx(g, '#3a1c6e', 6.8, 4.3, .3, 0, 4.05, -.05); var f = new THREE.Mesh(new THREE.PlaneGeometry(6.64, 4.15), new THREE.MeshBasicMaterial({ map: tx, fog: false })); f.position.set(0, 4.05, .12); g.add(f);
    [[-.9, .8], [-.45, 1.05], [0, 1.4], [.45, 1.05], [.9, .8]].forEach(function (q) { W.bx(g, au, .4, q[1], .4, q[0], 6.6 + q[1] / 2, 0); }); W.bx(g, '#ff3b5c', .3, .3, .3, 0, 8.15, 0);
    g.position.set(C - 7.5, W.BASE + 1, C - 7.5); g.rotation.y = Math.atan2(8, 15); g.visible = false; scene.add(g); gold = { g: g, cv: cv, tx: tx, t: 0 };
  }
  function drawGold() {
    if (!gold) return; gold.g.visible = !!(Mi.seat() && bd); if (!gold.g.visible) return; var x = gold.cv.getContext('2d'), F = '"Segoe UI","Segoe UI Emoji",system-ui,sans-serif', bg = x.createLinearGradient(0, 0, 0, 640); bg.addColorStop(0, '#4a1f8f'); bg.addColorStop(1, '#1e0c4a'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 640);
    x.fillStyle = 'rgba(255,214,60,.13)'; for (var i = 0; i < 12; i++) { x.beginPath(); x.moveTo(512, 90); x.arc(512, 90, 900, i * Math.PI / 6, i * Math.PI / 6 + .26); x.fill(); }
    var au = x.createLinearGradient(0, 30, 0, 140); au.addColorStop(0, '#fff6b8'); au.addColorStop(.5, '#ffd021'); au.addColorStop(1, '#ff9d00'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 104px ' + F; x.fillStyle = '#7a3a00'; x.fillText('BẢNG VÀNG', 512, 92); x.fillStyle = au; x.fillText('BẢNG VÀNG', 512, 85);
    ['d', 'w', 'm'].forEach(function (k, i) {
      var y = 240 + i * 148, c = champs(bd, k), t = KIND[k]; x.fillStyle = 'rgba(255,208,60,.2)'; x.fillRect(40, y - 62, 944, 126); x.strokeStyle = '#ffd021'; x.lineWidth = 5; x.strokeRect(40, y - 62, 944, 126);
      x.textAlign = 'left'; x.font = '70px ' + F; x.fillStyle = '#fff'; x.fillText(t[3], 58, y + 4); x.font = '900 42px ' + F; x.fillStyle = '#ffe89a'; x.fillText(t[1], 158, y - 18); x.font = '700 29px ' + F; x.fillStyle = '#d9c8ff'; x.fillText(t[2], 158, y + 28);
      var n = c.length ? c.slice(0, 2).map(function (e) { return e.a + ' ' + e.n; }).join(', ') : 'Đang chờ chủ nhân', fs = 66; do { x.font = '900 ' + fs + 'px ' + F; fs -= 3; } while (fs > 24 && x.measureText(n).width > 570); x.textAlign = 'right'; x.fillStyle = c.length ? '#ffffff' : '#a792d8'; x.fillText(n, 962, y + 2);
    }); gold.tx.needsUpdate = true;
  }
  function stepGold(t, dt) { if (!gold || !gold.g.visible) return; gold.t -= dt; if (gold.t < 0) { gold.t = .35; var a = Math.random() * 7 - 3.5, r = gold.g.rotation.y; burst(gold.g.position.x + Math.cos(r) * a, W.BASE + 2 + Math.random() * 7, gold.g.position.z - Math.sin(r) * a + .5, 2, ['#fff6b8', '#ffd021', '#ffffff'], .8, .13, 1.1, -.5); } }
  // once per title won: a small ceremony when the champion starts playing
  function honour() {
    if (!Mi.seat() || !Mi.me('n')) return; Mi.board().then(function (l) {
      bd = l; drawGold(); var got = ['m', 'w', 'd'].filter(function (k) { return champs(l, k).some(function (e) { return e.mine; }); }), seen = read('daoPython.vinh') || {}, fresh = got.filter(function (k) { return seen[k] !== Mi.span(k, 1)[0]; });
      if (!fresh.length || state !== 'play') return; setTimeout(function () { if (state === 'play') cheerFor(fresh, seen); }, 7600);
    }, function () { });
  }
  function cheerFor(fresh, seen) {
    fresh.forEach(function (k) { seen[k] = Mi.span(k, 1)[0]; }); try { localStorage.setItem('daoPython.vinh', JSON.stringify(seen)); } catch (e) { }
      toast('<span style="font-size:1.5em">' + fresh.map(function (k) { return KIND[k][3]; }).join('') + ' Vinh danh ' + who() + '!</span><br>' + fresh.map(function (k) { return KIND[k][1] + ' (' + KIND[k][2] + ')'; }).join(' · '), 7000); Sound.fx('gem'); bot.cheer = 6;
      for (var i = 0; i < 6; i++) setTimeout(function () { burst(P.p.x + (Math.random() - .5) * 12, P.p.y + 6, P.p.z - 5 + (Math.random() - .5) * 8, 45, CONF, 8, .2, 1.8, 6); Sound.fx('firework'); }, 300 + i * 400);
  }
  Mi.hooks.status = cloud; Mi.hooks.flush = save;
  Mi.hooks.allow = function (m) { return !sess || Mi.pack(m, KEY).ep === (S.ep || 0); };
  Mi.hooks.apply = function () { Mi.fill(KEY, S, sess && sess.zone); ACT.forEach(function (z) { if (!sess || sess.zone !== z.id) queue(z); }); if (pedGems.length) { if (state === 'play' || state === 'title') refreshWorld(); else hud(); } if ($('cst')) calendar(); if (state === 'title' && !$('bPlay').disabled && (S.score || gemCount())) $('bPlay').textContent = '▶️ Chơi tiếp'; };
  // ---------- choose a revision round and subject ----------
  function pickName() { return (PICK.subject || PICK.pack.subjects.map(function (s) { return s.name; }).join(' + ')) + ' · ' + PICK.pack.title; }
  function picker(from) {
    bookFrom = from; save(); var h = '<h2>📚 Hôm nay ôn môn gì nào?</h2>';
    PACKS.forEach(function (p, i) {
      var L = p.subjects.map(function (s) { return { sub: s.name, t: s.icon + ' ' + s.name, n: s.n / s.lands > BIG ? s.lands * RUN : s.n, all: s.n, lands: s.lands }; });
      if (L.length > 1) L.unshift({ sub: '', t: '🌈 ' + (L.length === 2 ? 'Cả hai môn' : 'Tất cả ' + L.length + ' môn'), n: L.reduce(function (a, s) { return a + s.n; }, 0), all: L.reduce(function (a, s) { return a + s.all; }, 0), lands: L.reduce(function (a, s) { return a + s.lands; }, 0) }); else L[0].sub = '';
      h += '<h3 class="dot">🗓️ ' + p.title + '</h3><div class="zl">' + L.map(function (s) {
        var d = Mi.view(saveKey(p, s.sub)) || {}, z = d.zones || {}, g = Math.min(s.n, Object.keys(z).reduce(function (a, k) { return a + Object.keys(z[k].ok || {}).length; }, 0)), on = p === PICK.pack && s.sub === PICK.subject;
        return '<button class="pk' + (on ? ' on' : '') + '" data-a="set" data-p="' + i + '" data-s="' + s.sub + '"><b>' + s.t + '</b>' + (on ? '<em>✓</em>' : '') + '<small>' + '✅ ' + g + '/' + s.n + ' câu · ⭐ ' + (d.best || 0) + (d.wins ? ' · 👑 ' + d.wins : '') + (s.all > s.n ? '<br>Kho ' + s.all + ' câu, mỗi lượt câu mới' : '') + '</small><span class="m"><i style="width:' + g / s.n * 100 + '%"></i></span></button>';
      }).join('') + '</div>';
    });
    menu(h + '<p style="margin-top:12px;font-weight:700;opacity:.85">Mỗi lựa chọn có điểm và ngọc riêng, đổi qua lại không bị mất.</p><div class="row"><button class="btn b3" data-a="back">Đóng</button></div>'); $('menu').firstChild.scrollTop = 0;
  }
  function setPick(p, s) {
    var same = p === PICK.pack && s === PICK.subject; try { localStorage.setItem('daoPython.chon', JSON.stringify([p.id, s])); } catch (e) { same = true; }
    PICK.chosen = true; if (!same) { save(); Sound.stopVoice(); $('fade').style.opacity = 1; return location.reload(); }
    if (bookFrom === 'play') { show($('menu'), false); play(); } else if (bookFrom === 'pause') resume(); else show($('menu'), false);
  }
  function play() { if (!Online.name()) return Online.ask(play); if (!PICK.chosen && !S.score && !gemCount()) picker('play'); else if (S.guide) begin(); else guide('start'); }
  function book(from) {
    bookFrom = from; var h = '<h2>📒 Sổ tay của ' + who() + '</h2><p style="margin:-6px 0 10px;font-weight:800">📚 ' + pickName() + '</p><div class="zl">' + ACT.map(function (z) { var o = S.zones[z.id], d = zoneTotal(z) - zoneLeft(z); return '<div>' + z.icon + ' ' + z.name + ' ' + '⭐'.repeat(o.stars) + '<br><small>' + z.subject + ' · đã xong ' + d + '/' + zoneTotal(z) + ' câu</small><div class="m"><i style="width:' + d / zoneTotal(z) * 100 + '%;background:' + z.color + '"></i></div></div>'; }).join('') + '</div>';
    var w = Object.keys(S.stat).filter(function (i) { return QS[i] && S.stat[i].w; }).sort(function (a, b) { return S.stat[b].w - S.stat[a].w; });
    h += '<p style="margin-top:14px;font-weight:800">⭐ Kỷ lục: ' + S.best + ' điểm · 👑 Phá đảo: ' + S.wins + ' lần ' + cup(S.wins).join(' ') + nextCup(S.wins) + '</p><h2 style="font-size:23px;margin:14px 0 0">🔁 Câu cần ôn lại (' + w.length + ')</h2>' + (w.length ? w.map(function (i) { var q = QS[i]; return '<details><summary>' + q.zone.icon + ' ' + escH(q.q) + (q.code ? '<pre class="pc">' + q.code.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>' : '') + ' <small>(sai ' + S.stat[i].w + ' lần)</small></summary>✅ ' + (q.type === 'seq' ? q.steps.map(function (s) { return s[0].replace(/[:…]\s*$/, '') + ' → <b>' + q.opts[s[1]][0] + '</b>'; }).join('<br>') : q.opts.filter(function (o) { return o[1]; }).map(function (o) { return escH(o[0]).replace(/\n/g, '<br>'); }).join(' · ')) + '<br>💡 ' + escH(q.ex) + '</details>'; }).join('') : '<p style="margin-top:8px">Chưa có câu nào sai. Tuyệt vời!</p>');
    menu(h + '<div class="row"><button class="btn" data-a="back">Đóng</button><button class="btn b3" data-a="sec">🎁 Bí mật</button><button class="btn b3" data-a="films">🎬 Rạp phim</button><button class="btn b3" data-a="reset">🗑️ Chơi lại từ đầu</button></div>');
  }
  // ---------- film room: watch every illustration of the current round again ----------
  var filmAt = 0;
  function films(from, z, i) {
    if (from) bookFrom = from; var zs = ACT, zi = z === undefined ? Math.max(0, zs.findIndex(function (k) { return k.id === zoneIn; })) : z, qs = zs[zi].qs; filmAt = ((i || 0) + qs.length) % qs.length; var q = qs[filmAt]; Sound.stopVoice();
    menu('<h2>🎬 Rạp phim kiến thức</h2><div class="tabs ft">' + zs.map(function (k, n) { return '<button data-a="film" data-z="' + n + '" data-i="0" class="' + (n === zi ? 'on' : '') + '" title="' + k.name + '">' + k.icon + '</button>'; }).join('') + '</div><div class="fr"><div class="phim" id="fmv"></div><div><small>' + zs[zi].name + ' · ' + (filmAt + 1) + '/' + qs.length + '</small><h3>' + escH(q.q) + '</h3>' + (q.code ? '<pre class="pc">' + q.code.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>' : '') + '<p>💡 ' + escH(q.ex) + '</p></div></div><div class="row"><button class="btn b3" data-a="film" data-z="' + zi + '" data-i="' + (filmAt - 1) + '">◀ Trước</button><button class="btn" data-a="film" data-z="' + zi + '" data-i="' + (filmAt + 1) + '">Phim sau ▶</button><button class="btn b3" data-a="back">Đóng</button></div>');
    Film.play($('fmv'), q.id); Sound.say(q.id + '_e');
  }
  // ---------- written-answer room: hints one by one, then the model program; self-marked ----------
  var TLK = 'daoPython.tuluan';
  function escH(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function tuLuan(from, i, s) {
    if (from) bookFrom = from; var st = read(TLK) || {}, done = TULUAN.filter(function (b, k) { return st[k] === 1; }).length; Sound.stopVoice();
    if (i === undefined || i < 0) {
      menu('<h2>✍️ Phòng tự luận</h2><p style="font-weight:700;margin-bottom:10px">Viết chương trình ra giấy hoặc gõ vào Thonny trước, rồi mới mở gợi ý và bài mẫu. Tự chấm thật thà nhé! Đã làm đúng <b>' + done + '/' + TULUAN.length + '</b> bài.</p><div class="sg">' + TULUAN.map(function (b, k) { return '<button data-a="tl" data-i="' + k + '"><i>' + (st[k] === 1 ? '✅' : st[k] === 0 ? '🔁' : '✍️') + '</i>' + (k + 1) + '. ' + b.t + '</button>'; }).join('') + '</div><div class="row"><button class="btn b3" data-a="back">Đóng</button></div>'); $('menu').firstChild.scrollTop = 0; return;
    }
    var b = TULUAN[i], n = b.gy.length; s = s || 0;
    var h = '<h2>✍️ Bài ' + (i + 1) + ': ' + b.t + '</h2><div class="tlx"><p class="de">📝 ' + escH(b.de) + '</p><table class="vd"><tr><th>Nhập vào</th><th>Màn hình in ra</th></tr>' + b.vd.map(function (v) { return '<tr><td>' + escH(v[0]) + '</td><td>' + escH(v[1]) + '</td></tr>'; }).join('') + '</table>';
    if (s) h += '<ol class="gy">' + b.gy.slice(0, Math.min(s, n)).map(function (g) { return '<li>💡 ' + escH(g) + '</li>'; }).join('') + '</ol>';
    if (s > n) h += '<h3>📄 Bài mẫu</h3><pre class="pc">' + escH(b.mau) + '</pre>' + b.loi.map(function (l) { return '<p class="loi">⚠️ ' + escH(l) + '</p>'; }).join('') + '<p class="nt">' + b.src + ' · Gõ bài mẫu vào Thonny, bấm F5 và thử với các ví dụ ở trên.</p>';
    h += '</div><div class="row">' + (s < n ? '<button class="btn" data-a="tl" data-i="' + i + '" data-s="' + (s + 1) + '">💡 Gợi ý ' + (s + 1) + '/' + n + '</button>' : '') + (s <= n ? '<button class="btn b2" data-a="tl" data-i="' + i + '" data-s="' + (n + 1) + '">📄 Xem bài mẫu</button>' : '<button class="btn" data-a="tlok" data-i="' + i + '">✅ Mình viết đúng</button><button class="btn b2" data-a="tlno" data-i="' + i + '">🔁 Chưa đúng, luyện lại sau</button>') + '<button class="btn b3" data-a="tl" data-i="-1">◀ Danh sách</button></div>';
    menu(h); $('menu').firstChild.scrollTop = s > n ? 9999 : 0;
  }
  function tlMark(i, ok) { var st = read(TLK) || {}, first = ok && st[i] !== 1; st[i] = ok ? 1 : 0; try { localStorage.setItem(TLK, JSON.stringify(st)); } catch (e) { } if (first) { S.xu += 5; S.score += 50; Mi.earn(50); save(); hud(); } tuLuan('', -1); if (first) toast('✍️ Tự luận đúng: +50 điểm · 🟡 +5 xu'); }
  $('menu').onclick = function (e) {
    var b = e.target.closest('button'), a = b && b.dataset.a; if (!a) return;
    if (a === 'tl') tuLuan('', +b.dataset.i, +(b.dataset.s || 0)); else if (a === 'tlok') tlMark(+b.dataset.i, true); else if (a === 'tlno') tlMark(+b.dataset.i, false); else if (a === 'tlp') tuLuan('pause'); else if (a === 'mock') mock('pause'); else if (a === 'go') resume(); else if (a === 'home') { if (mode === 'boss') leaveBoss(); else if (state === 'play') goHome(); else { endSession(); goHome(); } resume(); } else if (a === 'book') book('pause'); else if (a === 'guide') guide('pause'); else if (a === 'filmp') films('pause'); else if (a === 'bmg') guessSecret(+b.dataset.g); else if (a === 'secp') secrets('pause'); else if (a === 'sec') secrets(); else if (a === 'bm') readSecret(SEC[b.dataset.g], '', '', '<button class="btn" data-a="sec">◀ Sổ bí mật</button>'); else if (a === 'films') films(bookFrom); else if (a === 'film') films('', +b.dataset.z, +b.dataset.i); else if (a === 'pick') picker('pause'); else if (a === 'cal') calendar(bookFrom); else if (a === 'calp') { calM--; calendar(); } else if (a === 'caln') { calM++; calendar(); } else if (a === 'gift') { Mi.toggle(b.dataset.g); calendar(); }
    else if (a === 'sync') Mi.sync(); else if (a === 'code') codeBox(); else if (a === 'codeok') { enterCode(); } else if (a === 'mine') signedIn(); else if (a === 'notmine') Mi.setAside(); else if (a === 'nick') nickBox(); else if (a === 'nickok') nickOk(); else if (a === 'ani') { ani = b.dataset.g; [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); }); } else if (a === 'tab') { tab = b.dataset.g; drawRank(); } else if (a === 'rank') ranking('pause'); else if (a === 'leave') { $('cerr').textContent = 'Đang lưu rồi thoát…'; Mi.leave().then(function (ok) { if (!ok && $('cerr')) $('cerr').textContent = 'Chưa lưu được lên mạng nên chưa thoát. Con kiểm tra mạng rồi thử lại nhé!'; }); } else if (a === 'calpause') calendar('pause'); else if (a === 'set') setPick(PACKS[b.dataset.p], b.dataset.s); else if (a === 'start') { S.guide = 1; save(); show($('menu'), false); begin(); } else if (a === 'back') { Sound.stopVoice(); if (bookFrom === 'pause') pauseMenu(); else show($('menu'), false); }
    else if (a === 'reset') { if (b.dataset.sure) { restart(); show($('menu'), false); paused = false; if (state !== 'title') { show($('win'), false); if (mode === 'boss') leaveBoss(); else { endSession(); goHome(); } lock(); } } else { b.dataset.sure = 1; b.textContent = 'Xoá điểm và ngọc, chắc chưa? Bấm lần nữa'; } }
  };
  function restart() { var k = S; S = fresh(); S.ep = (k.ep || 0) + 1; ACT.forEach(queue); S.xu = k.xu; S.stat = k.stat; S.best = k.best; S.wins = k.wins; S.opts = k.opts; S.guide = k.guide; combo = 0; coins.forEach(function (c) { c.on = true; }); save(); refreshWorld(); }
  function resume() { show($('menu'), false); paused = false; lock(); if (state === 'ask') readAloud(); }

  // ---------- input ----------
  var cv = $('c'), lockAt = 0;
  function lock() { if (noLock || !cv.requestPointerLock) return; lockAt = performance.now(); try { var p = cv.requestPointerLock(); if (p && p.catch) p.catch(function () { }); } catch (e) { } }
  function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  function locked() { return document.pointerLockElement === cv; }
  document.addEventListener('pointerlockchange', function () { if (!locked() && !noLock && !paused && (state === 'play' || state === 'ask' || state === 'explain')) pauseMenu(); });
  function look(dx, dy, k) { if (auto) return; turnT = 0; P.yaw -= dx * k; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch - dy * k)); if (cur && state === 'ask' && !glide) { var d = Math.atan2(Math.sin(P.yaw - cur.spot.yaw), Math.cos(P.yaw - cur.spot.yaw)); P.yaw = cur.spot.yaw + Math.max(-1, Math.min(1, d)); P.pitch = Math.max(-.7, Math.min(.7, P.pitch)); } }
  var ray = new THREE.Raycaster(), nd = new THREE.Vector2();
  function boardAt(x, y) { nd.set(x, y); ray.setFromCamera(nd, cam); var h = ray.intersectObjects(boards.filter(function (b) { return b.on; }).map(function (b) { return b.m; })); return h.length ? h[0].object.userData.b : null; }
  function act(x, y) {     // x,y in clip space
    if (paused) return; if (state === 'explain') return next(); P.swing = 0;
    if (state === 'ask') { var b = boardAt(x, y); if (b) choose(b); else Sound.fx('hit'); return; } if (state !== 'play') return;
    nd.set(x, y); ray.setFromCamera(nd, cam); var o = ray.ray.origin, d = ray.ray.direction;
    for (var i = 0; i < animals.length; i++) { var a = animals[i]; if (a.g.position.distanceTo(cam.position) < 4.5 && ray.ray.distanceToPoint(tv.copy(a.g.position).setY(a.g.position.y + .7)) < .8) { a.hop = .5; a.go = true; a.t = 2; Sound.fx('animal'); burst(a.x, a.g.position.y + 1.4, a.z, 8, ['#ff6b9a', '#ffb3cc'], 3, .14, .8, 3); return; } }
    var h = W.ray(o, d, 5.2); if (!h) return; Sound.fx('hit'); if (W.isProt(h.x, h.z) && h.id < W.plantId) { if (T - protT > 4) { protT = T; toast('🛡️ Khu này có phép bảo vệ. Ra bãi cỏ bên ngoài mà đào nhé!'); } return; } if (h.y < 3) return;
    var c = '#' + W.B[h.id].c.getHexString(); W.edit(h.x, h.y, h.z, 0); if (W.get(h.x, h.y + 1, h.z) >= W.plantId) W.edit(h.x, h.y + 1, h.z, 0); Sound.fx('brk'); burst(h.x + .5, h.y + .5, h.z + .5, 14, [c, c, '#c9b08a'], 3.4, .16, .7);
  }
  var protT = -9, wools = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'], wi = 0;
  function place(x, y) {
    if (paused || state !== 'play') return; nd.set(x, y); ray.setFromCamera(nd, cam); var h = W.ray(ray.ray.origin, ray.ray.direction, 5.2); if (!h || W.isProt(h.px, h.pz) || h.py >= W.H - 1) return; P.swing = 0;
    W.edit(h.px, h.py, h.pz, wools[wi++ % 8]); if (hit(P.p.x, P.p.y, P.p.z)) { W.edit(h.px, h.py, h.pz, 0); return; } Sound.fx('place');
  }
  document.addEventListener('mousemove', function (e) { if (locked()) { if (Math.abs(e.movementX) < 300) look(e.movementX, e.movementY, .0023); } });
  cv.addEventListener('mousedown', function (e) {
    if (TOUCH) return; Sound.init(); if (locked()) { if (e.button === 0) act(0, 0); else if (e.button === 2) place(0, 0); return; } if (paused) return;
    if (state === 'explain') return next(); drag = { x: e.clientX, y: e.clientY, m: 0, b: e.button }; if (!noLock && performance.now() - lockAt > 1300) lock();
  });
  addEventListener('mousemove', function (e) { if (drag && !locked() && !TOUCH) { look(e.clientX - drag.x, e.clientY - drag.y, .005); drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; } });
  addEventListener('mouseup', function (e) { if (drag && !TOUCH) { if (drag.m < 6 && !locked()) { var x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; if (drag.b === 2) place(x, y); else act(x, y); } drag = null; } });
  addEventListener('contextmenu', function (e) { e.preventDefault(); });
  addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); if (e.repeat) return; if (paused || state === 'title' || state === 'win') return; keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'Enter') next(); var m = /^(Digit|Numpad)([1-6])$/.exec(e.code); if (m && state === 'ask' && boards[m[2] - 1]) choose(boards[m[2] - 1]);
    if (e.code === 'KeyL') replay(); if (e.code === 'KeyH') hint(); if (e.code === 'KeyR' && state === 'play') { setAuto(false); goHome(); turnT = 1.6; } if (e.code === 'KeyG' && state === 'play') setAuto(!auto); if (e.code === 'KeyP' || e.code === 'Tab') { e.preventDefault(); if (locked()) unlock(); else pauseMenu(); }
  });
  addEventListener('keyup', function (e) { keys[e.code] = false; }); addEventListener('blur', function () { keys = {}; mv.x = mv.y = 0; });
  function replay() { if (state === 'ask') readAloud(); else if (state === 'explain') Sound.say(vid(cur.q) + '_e'); }
  $('bMenu').onclick = function () { if (locked()) unlock(); else pauseMenu(); }; $('bRep').onclick = replay; $('bHint').onclick = hint; $('bGo').onclick = function () { if (state === 'play') setAuto(!auto); };
  if (TOUCH) {
    var tc = {}, st = $('stick'); $('keys').innerHTML = 'Kéo <b>vòng tròn bên trái</b> để đi · Vuốt <b>bên phải</b> để nhìn · Chạm khối để đập<br>Lạc đường thì chạm 🧭 · Cầm ngang điện thoại để chơi nhé!';
    cv.addEventListener('touchstart', function (e) { e.preventDefault(); [].forEach.call(e.changedTouches, function (t) { var q = pt(t); tc[t.identifier] = { x: q.x, y: q.y, sx: q.x, sy: q.y, m: 0, mv: state === 'play' && q.x < VW * .4 && q.y > VH * .35 }; }); }, { passive: false });
    cv.addEventListener('touchmove', function (e) { e.preventDefault(); [].forEach.call(e.changedTouches, function (t) { var q = pt(t); var o = tc[t.identifier]; if (!o) return; o.m += Math.abs(q.x - o.x) + Math.abs(q.y - o.y); if (auto && o.m > 25) setAuto(false); if (o.mv) { var dx = (q.x - o.sx) / 50, dy = (q.y - o.sy) / 50, l = Math.max(1, Math.hypot(dx, dy)); mv.x = dx / l; mv.y = dy / l; st.firstChild.style.transform = 'translate(' + mv.x * 38 + 'px,' + mv.y * 38 + 'px)'; } else look(q.x - o.x, q.y - o.y, .006); o.x = q.x; o.y = q.y; }); }, { passive: false });
    ['touchend', 'touchcancel'].forEach(function (n) { cv.addEventListener(n, function (e) { [].forEach.call(e.changedTouches, function (t) { var q = pt(t); var o = tc[t.identifier]; delete tc[t.identifier]; if (!o) return; if (o.mv) { mv.x = mv.y = 0; st.firstChild.style.transform = ''; } if (o.m < 12 && n === 'touchend') act(q.x / VW * 2 - 1, 1 - q.y / VH * 2); }); }); });
    $('tJump').addEventListener('touchstart', function (e) { e.preventDefault(); keys.Space = true; }); $('tJump').addEventListener('touchend', function () { keys.Space = false; }); $('tPlace').addEventListener('touchstart', function (e) { e.preventDefault(); place(0, 0); }); show($('touch'), true);
  }

  // ---------- main loop ----------
  var armDown = 0, shake = 0, lastT = 0, fps = { t: 0, n: 0, done: low }, zoneIn = '';
  function frame(now) {
    requestAnimationFrame(frame); var raw = (now - lastT) / 1000; lastT = now; tick(Math.min(.05, raw || 0));
    if (!fps.done && state === 'play' && !document.hidden) { fps.t += raw; fps.n++; if (fps.t > 5) { if (fps.n / fps.t < 32) { quality(true); toast('Em Rô-bốt đã chỉnh đồ hoạ nhẹ hơn cho mượt!'); } fps.done = true; } }
  }
  function tick(dt) {
    if (!paused) {
      T += dt; if (state === 'play') { move(dt); events(); }
      if (glide) { glide.t += dt * 1.7; var k = Math.min(1, glide.t), e = k * k * (3 - 2 * k); P.p.lerpVectors(glide.p0, glide.p1, e); P.yaw = glide.y0 + (glide.y1 - glide.y0) * e; P.pitch = glide.h0 * (1 - e) + glide.h1 * e; if (k === 1) glide = null; }
      boards.forEach(function (b) { b.m.position.lerp(b.home, Math.min(1, dt * 7)); b.shake = Math.max(0, b.shake - dt); b.m.position.x += Math.sin(T * 60) * b.shake * .12; b.m.position.y += Math.sin(T * 1.8 + b.k) * .004; });
      stepParts(dt); stepBoss(T, dt); W.update(T); ambient(T, dt);
    }
    if (state === 'title') { var a = T * .07; cam.position.set(C + Math.cos(a) * 62, 46, C + Math.sin(a) * 62); cam.lookAt(C, 14, C); }
    else { var bob = P.ground && state === 'play' ? Math.min(1, Math.hypot(P.v.x, P.v.z) / 5) : 0; cam.position.set(P.p.x, P.p.y + 1.62 + Math.abs(Math.sin(P.bob)) * .07 * bob, P.p.z); shake = Math.max(0, shake - dt); cam.rotation.set(P.pitch + Math.sin(T * 70) * shake * .03, P.yaw + Math.cos(T * 63) * shake * .03, 0);
      var sprint = Math.hypot(P.v.x, P.v.z) > 7.3 && state === 'play' ? 80 : 72; if (Math.abs(cam.fov - sprint) > .1) { cam.fov += (sprint - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); } }
    cam.updateMatrixWorld();
    P.swing = Math.min(1, P.swing + dt * 4); var s = Math.sin(P.swing * Math.PI); armDown += ((state === 'ask' && s < .02 ? .8 : 0) - armDown) * Math.min(1, dt * 9); arm.position.set(.56 - s * .2, -.46 + Math.sin(P.bob * 2) * .012 + s * .08 - armDown, -.95 - s * .15); arm.rotation.x = -s * 1.1;
    var m = MOOD[mood], c = Math.min(1, dt * 1.6); skyU.top.value.lerp(cA.set(m[0]), c); skyU.bot.value.lerp(cB.set(m[1]), c); scene.fog.color.copy(skyU.bot.value); hemi.intensity += ((mood === 'boss' ? 1.5 : mood === 'dienthoai' ? 1.6 : 1.9) - hemi.intensity) * c;
    var far = low ? 130 : 190; scene.fog.far = state === 'title' ? 330 : far; scene.fog.near = state === 'title' ? 120 : far * .4;
    sky.position.copy(cam.position); var q = state === 'title' ? tv.set(C, 14, C) : P.p; sun.position.set(Math.round(q.x) + 38, q.y + 62, Math.round(q.z) + 26); sun.target.position.set(Math.round(q.x), q.y, Math.round(q.z)); sunBox.position.set(cam.position.x + 300, cam.position.y + 330, cam.position.z + 205); sunBox.lookAt(cam.position);
    if (state !== 'title') { markers(); $('cross').className = state === 'ask' && locked() && boardAt(0, 0) ? 'hot' : ''; show($('cross'), locked() && state !== 'explain'); }
    R.clear(); R.render(scene, cam); if (state === 'play' || (state === 'ask' && !(cur && cur.phone))) { R.clearDepth(); R.render(hand, hcam); }
  }
  function events() {
    if (mode === 'boss') return; var zi = -1; W.zones.forEach(function (o, i) { if (Math.hypot(P.p.x - o.x, P.p.z - o.z) < 24) zi = i; }); var id = zi < 0 ? 'plaza' : ZONES[zi].id;
    if (id !== zoneIn) { zoneIn = mood = id; Sound.setMusic(id); if (zi >= 0) { var z = ZONES[zi]; toast('<span style="font-size:1.4em">' + z.icon + ' ' + z.name + '</span><br>' + (z.off ? 'Lần này không có câu hỏi ở đây, cứ dạo chơi nhặt xu nhé!' : 'Ôn môn ' + z.subject), 3600); if (!z.off && !S.zones[z.id].done) Sound.say('z_' + z.id); } hud(); }
    ZONES.forEach(function (z, i) { var o = S.zones[z.id]; if (state !== 'play' || z.off || o.done) return; var s = W.zones[i].stations[Math.min(o.st, 2)]; if (Math.hypot(P.p.x - s.x - .5, P.p.z - s.z - .5) < 1.7 && P.p.y < W.BASE + 3) startZone(i); });
    if (state === 'play' && gemCount() === NG && Math.abs(P.p.x - C - .5) < 2.4 && Math.abs(P.p.z - C + 5.5) < .9 && P.p.y > W.BASE + 1.5 - 1) { mood = 'boss'; zoneIn = 'boss'; startBoss(); }
  }

  function begin() {
    Sound.init(); show($('title'), false); show($('hud'), true); state = 'play'; goHome(); turnT = 2.5; zoneIn = 'plaza'; mood = 'plaza'; Sound.setMusic('plaza'); refreshWorld(); lock();
    toast('🐍 <b>Rắn Bug đã lấy mất ' + NG + ' viên ngọc mã nguồn!</b><br>Đi theo mũi tên tới cột sáng, đập đúng khối đáp án để lấy lại ngọc rồi diệt Rắn Bug!', 9000); setTimeout(honour, 1500); setTimeout(function () { if (state === 'play' && !paused && mode !== 'boss' && daily()) toast('🎁 <b>Rương bí mật hôm nay</b> đang trốn ở ' + ZONES[dayLand()].icon + ' ' + ZONES[dayLand()].name + '.<br>Xem Mun có tìm ra không nhé!', 5200); }, 16000); if (NG === 6) Sound.say('l_start');   // that clip says six lands
  }
  $('bPlay').onclick = play; $('bPick').onclick = $('now').onclick = function () { picker('title'); }; $('bPick2').onclick = function () { picker('win'); }; $('now').textContent = '📚 ' + pickName(); $('bGuide').onclick = function () { guide('title'); }; $('bTL').onclick = function () { tuLuan('title'); }; $('bThi').onclick = function () { Sound.init(); mock('title'); }; $('bThi2').onclick = function () { mock('win'); }; $('bFilm').onclick = function () { Sound.init(); films('title'); }; buttons(); $('bRank').onclick = function () { bookFrom = 'title'; if (Mi.seat() && !Mi.me('n')) nickBox(); else ranking('title'); }; $('bCode').onclick = function () { bookFrom = 'title'; codeBox(); }; $('bCal').onclick = function () { calendar('title'); }; $('bBook').onclick = function () { book('title'); }; $('bBook2').onclick = function () { book('win'); };
  $('bAgain').onclick = function () { show($('win'), false); restart(); leaveBoss(); lock(); }; $('bStay').onclick = function () { show($('win'), false); leaveBoss(); lock(); };

  setTimeout(function () {
    W.init(scene); mapBg = W.minimap(); buildHand(); decorate(); buildTrail(); buildGold(); buildDragon(); buildChests(); Sound.setMusic('title'); refreshWorld(); quality(low); goHome();
    Mi.sync(); $('bPlay').disabled = false; $('bPlay').textContent = S.score || gemCount() ? '▶️ Chơi tiếp' : '▶️ Bắt đầu phiêu lưu!'; requestAnimationFrame(frame);
    // hooks for the automated play-through in cong-cu/
    window.__t = { chests: chests, endSession: endSession, S: function () { return S; }, P: P, tick: tick, get: function () { return { state: state, mode: mode, cur: cur && { q: cur.q, id: cur.q.id, type: cur.q.type, step: cur.step }, glide: !!glide, auto: auto, target: target(), combo: combo, boss: boss.hp, mood: mood, T: T }; }, boards: function () { return boards; }, choose: choose, next: next, keys: keys, begin: begin, W: W, setAuto: setAuto, navNow: function () { return nav; }, route: route, buildNav: function () { var t0 = performance.now(); buildNav(target()); return performance.now() - t0; }, noLock: function () { noLock = true; }, QS: QS, ask: function (id, why) { var sp = { x: P.p.x, y: P.p.y, z: P.p.z, yaw: P.yaw }; sess = { label: function () { return 'thử'; }, answered: function () {}, next: endSession }; ask(id, sp, why); }, info: R.info, boss: startBoss };
  }, 60);
})();
