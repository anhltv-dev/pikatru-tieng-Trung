// Voxel world: terrain generation, chunk meshes, block raycast, zone landmarks.
var World = (function () {
  var W = 208, H = 56, C = 104, WL = 9, CS = 16, N = W / CS;
  var vox = new Uint8Array(W * W * H), prot = new Uint8Array(W * W);
  var chunks = [], scene, matSolid, matPlant, anim = [], labels = [], waterMat;
  var ARENA = { x: 26, z: 26, y: 26, r: 17 };

  // ---------- textures: 16px tiles, padded so mip-maps do not bleed ----------
  var T = { grassTop: 0, grassSide: 1, dirt: 2, stone: 3, sand: 4, logSide: 5, logTop: 6, leaf: 7, plank: 8, brick: 9, wool: 10, path: 11, metal: 12, obsid: 13, glow: 14, ore: 15, tall: 16, flower: 17, tulip: 18, shroom: 19 };
  var COLS = 8, CELL = 128, IN = 64, PAD = 32, AW = 1024, AH = 512;

  function makeAtlas() {
    var cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
    var g = cv.getContext('2d', { willReadFrequently: true }), seed = 11;   // CPU canvas: GPU canvases sometimes upload as black under load
    function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function tile(i, draw) {
      var t = document.createElement('canvas'); t.width = t.height = 16;
      var c = t.getContext('2d', { willReadFrequently: true });
      draw(function (x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }, c);
      g.imageSmoothingEnabled = false;
      var ox = (i % COLS) * CELL, oy = Math.floor(i / COLS) * CELL;
      g.save(); g.beginPath(); g.rect(ox, oy, CELL, CELL); g.clip();
      var plant = i >= 16;
      for (var a = plant ? 0 : -1; a <= (plant ? 0 : 1); a++) for (var b = plant ? 0 : -1; b <= (plant ? 0 : 1); b++) g.drawImage(t, ox + PAD + a * IN, oy + PAD + b * IN, IN, IN);
      g.restore();
    }
    function speck(base, vary) {
      return function (p) {
        for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
          var v = (R() - 0.5) * vary;
          p(x, y, 'rgb(' + base.map(function (k) { return Math.max(0, Math.min(255, Math.round(k + v))); }).join() + ')');
        }
      };
    }
    // greyscale tiles are tinted per block with vertex colours
    tile(T.grassTop, speck([225, 225, 225], 50));
    tile(T.dirt, speck([150, 105, 70], 40));
    tile(T.grassSide, function (p) {
      speck([150, 105, 70], 40)(p);
      for (var x = 0; x < 16; x++) { var h = 5 + Math.floor(R() * 4); for (var y = 0; y < h; y++) { var v = 200 + Math.floor(R() * 45); p(x, y, 'rgb(' + v + ',' + v + ',' + v + ')'); } }
    });
    tile(T.stone, function (p) { speck([150, 152, 160], 22)(p); for (var i = 0; i < 26; i++) { var x = Math.floor(R() * 13), y = Math.floor(R() * 16); p(x, y, '#7d7f88'); p(x + 1, y, '#83858e'); p(x + 2, y, '#8b8d96'); } });
    tile(T.sand, speck([240, 220, 160], 22));
    tile(T.logSide, function (p) { for (var x = 0; x < 16; x++) for (var y = 0; y < 16; y++) { var v = (x % 4 === 0 ? -35 : 0) + (R() - 0.5) * 24; p(x, y, 'rgb(' + [128 + v, 90 + v, 55 + v].map(Math.round).join() + ')'); } });
    tile(T.logTop, function (p) { for (var x = 0; x < 16; x++) for (var y = 0; y < 16; y++) { var d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); p(x, y, d > 7 ? '#6e4d2e' : Math.floor(d) % 2 ? '#c9a06a' : '#b58a55'); } });
    tile(T.leaf, function (p) { for (var x = 0; x < 16; x++) for (var y = 0; y < 16; y++) { var v = R() < 0.22 ? 130 : 185 + R() * 60; v = Math.round(v); p(x, y, 'rgb(' + v + ',' + v + ',' + v + ')'); } });
    tile(T.plank, function (p) { for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var e = y % 4 === 3 || (x === (Math.floor(y / 4) % 2 ? 4 : 11)); var v = e ? -45 : (R() - 0.5) * 16; p(x, y, 'rgb(' + [200 + v, 155 + v, 95 + v].map(Math.round).join() + ')'); } });
    tile(T.brick, function (p) { for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var e = y % 8 === 7 || x === (y < 8 ? 7 : 15); var v = Math.round(e ? 150 : 215 + (R() - 0.5) * 24); p(x, y, 'rgb(' + v + ',' + v + ',' + v + ')'); } });
    tile(T.wool, function (p) { for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var e = x === 0 || y === 0 ? 255 : x === 15 || y === 15 ? 190 : 228 + (R() - 0.5) * 14; e = Math.round(e); p(x, y, 'rgb(' + e + ',' + e + ',' + e + ')'); } });
    tile(T.path, function (p) { speck([222, 190, 135], 26)(p); for (var i = 0; i < 18; i++) p(Math.floor(R() * 16), Math.floor(R() * 16), '#b08c58'); });
    tile(T.metal, function (p) { for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var e = x < 1 || y < 1 || x > 14 || y > 14; var b = (x === 3 || x === 12) && (y === 3 || y === 12); var v = b ? 110 : e ? 150 : 205 + (x + y) % 5 * 5; p(x, y, 'rgb(' + v + ',' + v + ',' + (v + 8) + ')'); } });
    tile(T.obsid, function (p) { speck([46, 32, 74], 26)(p); for (var i = 0; i < 14; i++) p(Math.floor(R() * 16), Math.floor(R() * 16), '#8a5cff'); });
    tile(T.glow, function (p) { for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var d = Math.hypot(x - 7.5, y - 7.5); var v = Math.round(Math.max(190, 262 - d * 6)); v = Math.min(255, v); p(x, y, 'rgb(' + v + ',' + v + ',' + v + ')'); } });
    tile(T.ore, function (p) { speck([150, 152, 160], 22)(p); ['#6df', '#fd5', '#f77', '#8f8'].forEach(function (c) { for (var i = 0; i < 3; i++) { var x = 1 + Math.floor(R() * 13), y = 1 + Math.floor(R() * 13); p(x, y, c); p(x + 1, y, c); p(x, y + 1, c); } }); });
    tile(T.tall, function (p) { for (var x = 1; x < 15; x += 2) { var h = 5 + Math.floor(R() * 9); for (var y = 16 - h; y < 16; y++) p(x + (y < 16 - h + 2 && R() < 0.5 ? 1 : 0), y, R() < 0.5 ? '#6cc24a' : '#4fa63a'); } });
    function stem(p) { for (var y = 8; y < 16; y++) p(7, y, '#3f9a3a'); p(8, 12, '#4fb548'); p(9, 11, '#4fb548'); p(6, 13, '#4fb548'); }
    tile(T.flower, function (p) { stem(p); [[7, 3], [5, 5], [9, 5], [7, 7], [6, 3], [8, 3], [5, 4], [5, 6], [9, 4], [9, 6], [6, 7], [8, 7], [6, 4], [8, 4], [6, 6], [8, 6]].forEach(function (a) { p(a[0], a[1], '#ffffff'); }); [[7, 5], [6, 5], [8, 5], [7, 4], [7, 6]].forEach(function (a) { p(a[0], a[1], '#ffc928'); }); });
    tile(T.tulip, function (p) { stem(p); for (var x = 5; x < 10; x++) for (var y = 3; y < 8; y++) if (!(y === 3 && x % 2 === 0)) p(x, y, x === 7 ? '#ff5f8f' : '#ff83ab'); });
    tile(T.shroom, function (p) { for (var y = 10; y < 16; y++) { p(7, y, '#f5e9d6'); p(8, y, '#e0d2ba'); } for (var x = 4; x < 12; x++) for (var y2 = 6; y2 < 10; y2++) if (!(y2 === 6 && (x < 6 || x > 9))) p(x, y2, (x + y2 * 3) % 5 === 0 ? '#fff' : '#e8413c'); });
    var tx = new THREE.DataTexture(new Uint8Array(g.getImageData(0, 0, AW, AH).data.buffer), AW, AH); tx.flipY = true; tx.generateMipmaps = true; tx.needsUpdate = true;
    tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestMipmapLinearFilter;
    return tx;
  }

  // ---------- block table ----------
  var B = [null], ID = {};
  function def(name, top, side, bottom, tint, topOnly) {
    ID[name] = B.length;
    B.push({ t: top, s: side === undefined ? top : side, b: bottom === undefined ? (side === undefined ? top : side) : bottom, c: new THREE.Color(tint || '#ffffff'), topOnly: !!topOnly, hex: tint || '#cccccc' });
  }
  def('grass', T.grassTop, T.grassSide, T.dirt, '#7fd957', 1);
  def('dirt', T.dirt); def('stone', T.stone); def('sand', T.sand);
  def('log', T.logTop, T.logSide, T.logTop); def('leaf', T.leaf, T.leaf, T.leaf, '#5cc24a');
  def('plank', T.plank); def('brick', T.brick, T.brick, T.brick, '#c9ccd6'); def('path', T.path, T.path, T.dirt);
  def('metal', T.metal); def('obsid', T.obsid); def('ore', T.ore);
  def('g_chat', T.grassTop, T.grassSide, T.dirt, '#79e6e0', 1); def('g_nang', T.grassTop, T.grassSide, T.dirt, '#d8e85a', 1);
  def('g_hoa', T.grassTop, T.grassSide, T.dirt, '#a4ee78', 1); def('g_sang', T.grassTop, T.grassSide, T.dirt, '#f0a94e', 1);
  def('g_dien', T.metal, T.metal, T.stone, '#b9b2ff');
  def('leafPink', T.leaf, T.leaf, T.leaf, '#ff9fd0'); def('leafOrange', T.leaf, T.leaf, T.leaf, '#ff9330'); def('leafRed', T.leaf, T.leaf, T.leaf, '#f0553a');
  def('leafCyan', T.leaf, T.leaf, T.leaf, '#5fe3ff'); def('leafPurple', T.leaf, T.leaf, T.leaf, '#b98aff'); def('leafLime', T.leaf, T.leaf, T.leaf, '#9be24d');
  [['white', '#ffffff'], ['black', '#2b2d3a'], ['red', '#ff4b4b'], ['orange', '#ff9a2e'], ['yellow', '#ffd93b'], ['green', '#3fce5a'], ['blue', '#3b8bff'], ['purple', '#9a5cff'], ['pink', '#ff86c8'], ['brown', '#6b432a'], ['cyan', '#39dcff']].forEach(function (a) { def(a[0], T.wool, T.wool, T.wool, a[1]); });
  [['glowY', '#fff07a'], ['glowC', '#8ff6ff'], ['glowP', '#ff9df0'], ['glowG', '#a8ff9a'], ['lava', '#ff7a1e']].forEach(function (a) { def(a[0], T.glow, T.glow, T.glow, a[1]); B[B.length - 1].c.multiplyScalar(1.7); });
  var PLANT0 = B.length;
  [['tall', T.tall], ['flower', T.flower], ['tulip', T.tulip], ['shroom', T.shroom]].forEach(function (a) { def(a[0], a[1]); });

  function idx(x, y, z) { return x + z * W + y * W * W; }
  function get(x, y, z) { return x < 0 || z < 0 || y < 0 || x >= W || z >= W || y >= H ? 0 : vox[idx(x, y, z)]; }
  function set(x, y, z, b) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (x >= 0 && z >= 0 && y >= 0 && x < W && z < W && y < H) vox[idx(x, y, z)] = typeof b === 'string' ? ID[b] : b; }
  function solid(x, y, z) { var b = get(x, y, z); return b > 0 && b < PLANT0; }

  // ---------- noise ----------
  function hash(x, z) { var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, z) {
    var xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var zones = [], BASE = 12, top = new Uint8Array(W * W);
  var SURF = { dat: 'grass', chat: 'g_chat', nangluong: 'g_nang', hoa: 'g_hoa', sangche: 'g_sang', dienthoai: 'g_dien' };

  function generate() {
    ZONES.forEach(function (z, k) {
      var a = -Math.PI / 2 + k * Math.PI / 3;
      var o = { id: z.id, x: Math.round(C + Math.cos(a) * 58), z: Math.round(C + Math.sin(a) * 58), a: a, stations: [] };
      [Math.PI, Math.PI - 1.9, Math.PI + 1.9].forEach(function (d) { o.stations.push({ x: Math.round(o.x + Math.cos(a + d) * 15), z: Math.round(o.z + Math.sin(a + d) * 15) }); });
      zones.push(o);
    });
    for (var z = 0; z < W; z++) for (var x = 0; x < W; x++) {
      var r = Math.hypot(x - C, z - C) + noise(x / 13, z / 13) * 9;
      var h = lerp(3, 13 + noise(x / 17, z / 17) * 9 + noise(x / 7, z / 7) * 3, 1 - smooth(82, 98, r));
      var ang = Math.atan2(z - C, x - C) + Math.PI / 2, mid = Math.abs(Math.sin(ang * 3));   // 1 halfway between zones
      h += smooth(0.75, 1, mid) * smooth(34, 52, r) * (1 - smooth(72, 86, r)) * (9 + noise(x / 5, z / 5) * 6);
      var flat = 1 - smooth(13, 20, Math.hypot(x - C, z - C)), near = null, nd = 1e9;
      zones.forEach(function (o) {
        var d = Math.hypot(x - o.x, z - o.z); if (d < nd) { nd = d; near = o; }
        flat = Math.max(flat, 1 - smooth(20, 27, d));
        var t = (x - C) * Math.cos(o.a) + (z - C) * Math.sin(o.a), p = Math.abs(-(x - C) * Math.sin(o.a) + (z - C) * Math.cos(o.a));
        if (t > 0 && t < 58) flat = Math.max(flat, 1 - smooth(3, 9, p));
        o._p = t > 0 && t < 42 ? p : 99;
      });
      h = Math.round(lerp(h, BASE, flat)); h = Math.max(2, Math.min(H - 20, h));
      var onPath = zones.some(function (o) { return o._p < 1.6 + noise(x / 3, z / 3) * 0.8; }) && nd > 20 && Math.hypot(x - C, z - C) > 11;
      var surf = nd < 33 ? SURF[near.id] : 'grass';
      if (h <= WL) surf = 'sand'; else if (h > 24) surf = 'stone';
      if (h > 28) surf = 'white';
      for (var y = 0; y <= h; y++) set(x, y, z, y === h ? (onPath ? 'path' : surf) : y > h - 3 ? (h <= WL ? 'sand' : 'dirt') : (hash(x * 3 + y, z * 5 - y) < 0.05 ? 'ore' : 'stone'));
      top[x + z * W] = h;
      var pr = Math.hypot(x - C, z - C) < 17 || nd < 21 || onPath;
      prot[x + z * W] = pr ? 1 : 0;
      var lane = nd < 19 && near.stations.some(function (s) { var ux = near.x - s.x, uz = near.z - s.z, k = Math.max(0, Math.min(1, ((x - s.x) * ux + (z - s.z) * uz) / (ux * ux + uz * uz))); return Math.hypot(x - s.x - ux * k, z - s.z - uz * k) < 5.5; });
      if (h > WL && !lane && !onPath && surf !== 'white' && surf !== 'stone' && surf !== 'g_dien') {
        var q = hash(x + 0.5, z + 9.1), stationClear = nd > 18 || nd < 4;
        if (q < 0.10) set(x, h + 1, z, 'tall');
        else if (q < (near.id === 'hoa' && nd < 33 ? 0.24 : 0.13)) set(x, h + 1, z, q * 1000 % 2 < 1 ? 'flower' : 'tulip');
        else if (q < 0.133 && near.id === 'dat') set(x, h + 1, z, 'shroom');
        if (stationClear && nd > 22 && Math.hypot(x - C, z - C) > 20 && x % 5 === 2 && z % 5 === 2 && hash(x, z) < 0.42) tree(x, h + 1, z, nd < 36 ? near.id : 'dat');
      }
    }
    plaza(); zones.forEach(function (o, k) { rim(o, k); }); arena(); parkour();
    LAND.dat(zones[0]); LAND.chat(zones[1]); LAND.nangluong(zones[2]); LAND.hoa(zones[3]); LAND.sangche(zones[4]); LAND.dienthoai(zones[5]);
  }

  function tree(x, y, z, kind) {
    var r = hash(x + 3, z + 7), h = 4 + Math.floor(r * 3);
    var leaf = { dat: 'leaf', chat: r < 0.5 ? 'leafCyan' : 'leafPurple', nangluong: 'leafLime', hoa: 'leafPink', sangche: r < 0.5 ? 'leafOrange' : 'leafRed', dienthoai: 'leafPurple' }[kind];
    if (kind === 'nangluong') {                                  // palm
      for (var i = 0; i < h + 2; i++) set(x, y + i, z, 'log');
      var ty = y + h + 2; set(x, ty, z, leaf);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { set(x + d[0], ty, z + d[1], leaf); set(x + 2 * d[0], ty, z + 2 * d[1], leaf); set(x + 3 * d[0], ty - 1, z + 3 * d[1], leaf); });
      return;
    }
    for (var dy = h - 2; dy <= h + 1; dy++) {
      var rad = dy < h ? 2 : 1;
      for (var a = -rad; a <= rad; a++) for (var b = -rad; b <= rad; b++) if (!(Math.abs(a) === rad && Math.abs(b) === rad && (dy === h + 1 || hash(x + a, z + b + dy) < 0.6))) set(x + a, y + dy, z + b, leaf);
    }
    for (var j = 0; j < h; j++) set(x, y + j, z, kind === 'chat' ? 'white' : 'log');
  }

  function disc(cx, y, cz, r, b) { for (var x = -Math.ceil(r); x <= r; x++) for (var z = -Math.ceil(r); z <= r; z++) if (x * x + z * z <= r * r) set(cx + x, y, cz + z, typeof b === 'function' ? b(x, z) : b); }
  function clear(cx, cz, r) { for (var y = BASE + 1; y < BASE + 12; y++) disc(cx, y, cz, r, 0); }
  function box(x0, y0, z0, x1, y1, z1, b) { for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) set(x, y, z, b); }

  function plaza() {
    clear(C, C, 13);
    disc(C, BASE, C, 12.4, function (x, z) { var r = Math.hypot(x, z); return r > 11.3 ? 'yellow' : r > 7.5 && r < 8.6 ? 'blue' : (x + z) & 1 ? 'white' : 'brick'; });
    // portal frame faces +z
    box(C - 3, BASE + 1, C - 6, C + 3, BASE + 1, C - 6, 'obsid'); box(C - 3, BASE + 7, C - 6, C + 3, BASE + 7, C - 6, 'obsid');
    box(C - 3, BASE + 1, C - 6, C - 3, BASE + 7, C - 6, 'obsid'); box(C + 3, BASE + 1, C - 6, C + 3, BASE + 7, C - 6, 'obsid');
    [-3, 3].forEach(function (d) { set(C + d, BASE + 8, C - 6, 'glowP'); });
    zones.forEach(function (o, k) {
      var a = o.a + Math.PI / 6, x = Math.round(C + Math.cos(a) * 9.6), z = Math.round(C + Math.sin(a) * 9.6);
      set(x, BASE + 1, z, 'brick'); set(x, BASE + 2, z, 'metal');
      o.ped = { x: x + 0.5, y: BASE + 3.8, z: z + 0.5 };
    });
  }
  var RIM = { dat: ['log', 'leaf'], chat: ['white', 'glowC'], nangluong: ['metal', 'glowY'], hoa: ['white', 'glowP'], sangche: ['brick', 'glowY'], dienthoai: ['black', 'glowC'] };
  function rim(o, k) {
    // lamp posts around the zone, plus a gate where the path comes in
    for (var i = 0; i < 12; i++) {
      var a = o.a + Math.PI + (i + 0.5) * Math.PI / 6, x = o.x + Math.cos(a) * 20, z = o.z + Math.sin(a) * 20;
      set(x, BASE + 1, z, RIM[o.id][0]); set(x, BASE + 2, z, RIM[o.id][0]); set(x, BASE + 3, z, RIM[o.id][1]);
    }
    o.stations.forEach(function (s) {
      clear(s.x, s.z, 2.5);
      disc(s.x, BASE, s.z, 2.3, function (x, z) { return x * x + z * z > 2 ? 'yellow' : 'glowY'; });
    });
  }
  function arena() {
    var A = ARENA;
    for (var d = 0; d < 11; d++) disc(A.x, A.y - d, A.z, A.r * Math.sqrt(1 - d / 11) + noise(d, 3) * 1.5, function (x, z) { var r = Math.hypot(x, z); return d ? 'obsid' : r > 14.5 && r < 15.6 ? 'lava' : hash(x, z) < 0.05 ? 'lava' : (x + z) & 1 ? 'obsid' : 'black'; });
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + 0.39, x = A.x + Math.cos(a) * 13, z = A.z + Math.sin(a) * 13, h = 4 + i % 3;
      for (var y = 1; y <= h; y++) set(x, A.y + y, z, 'obsid'); set(x, A.y + h + 1, z, 'lava');
    }
  }
  var parkourPts = [];
  function parkour() {
    var cols = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'], a0 = -Math.PI / 2 + Math.PI / 6;
    var cx = C + Math.cos(a0) * 26, cz = C + Math.sin(a0) * 26, base = top[Math.round(cx) + Math.round(cz) * W];
    for (var i = 0; i < 20; i++) {
      var a = i * 0.62, r = 5.2, x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r), y = base + 1 + i;
      if (i < 2) y = Math.max(y, top[x + z * W] + 1);
      for (var u = 0; u < 2; u++) for (var v = 0; v < 2; v++) { for (var k = 1; k < 4; k++) set(x + u, y + k, z + v, 0); set(x + u, y, z + v, cols[i % 8]); prot[x + u + (z + v) * W] = 1; }
      parkourPts.push([x + 1, y + 1.7, z + 1]);
    }
    var ty = base + 21; disc(Math.round(cx), ty, Math.round(cz), 3.2, function (x, z) { return x * x + z * z > 6 ? 'glowY' : 'white'; });
    parkourPts.push([Math.round(cx) + 0.5, ty + 1.7, Math.round(cz) + 0.5, 'chest']);
  }

  // ---------- helpers for non-voxel props ----------
  var boxG = null;
  function mat(c, o) { return new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
  function bx(par, c, sx, sy, sz, x, y, z, o) {
    boxG = boxG || new THREE.BoxGeometry(1, 1, 1);
    var m = new THREE.Mesh(boxG, c.isMaterial ? c : mat(c, o)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m;
  }
  function label(text, x, y, z, w, par, keep) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; var g = cv.getContext('2d'), fs = 54;
    do { g.font = '900 ' + fs + 'px "Segoe UI",system-ui,sans-serif'; fs -= 3; } while (g.measureText(text).width > 460 && fs > 16);
    var tw = g.measureText(text).width + 50; g.fillStyle = 'rgba(20,24,54,.82)'; g.beginPath();
    if (g.roundRect) g.roundRect(256 - tw / 2, 20, tw, 88, 22); else g.rect(256 - tw / 2, 20, tw, 88); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }));
    s.scale.set(w || 4, (w || 4) / 4, 1); s.position.set(x, y, z); (par || scene).add(s); if (!keep) labels.push(s); return s;
  }
  function group(x, y, z, ry) { var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; scene.add(g); return g; }

  // ---------- zone landmarks: each one shows the idea being studied ----------
  var LAND = {
    dat: function (o) {   // cut-away of the soil
      var x = o.x, z = o.z, y = BASE + 1; clear(x, z, 9);
      for (var a = -4; a <= 4; a++) for (var b = -1; b <= 1; b++) for (var h = 0; h < 8; h++) {
        var q = hash(a * 7 + h, b * 3 + h * 5), k = h > 6 ? 'grass' : h > 4 ? 'brown' : h > 2 ? 'dirt' : 'stone';
        if (h > 0 && h < 6 && q < 0.10) k = 'blue'; else if (h > 0 && h < 6 && q < 0.2) k = 0; else if (h > 1 && h < 5 && q < 0.34) k = 'stone';
        set(x + a, y + h, z + b, k);
      }
      tree(x - 2, y + 8, z, 'dat'); set(x + 2, y + 8, z, 'flower'); set(x + 3, y + 8, z, 'tulip');
      label('🍂 Mùn', x + 7, y + 6, z + .5, 4); label('⛰️ Chất khoáng', x + 7, y + 1.5, z + .5, 4); label('💧 Nước', x - 6, y + 4.5, z + .5, 4); label('💨 Không khí', x - 6, y + 2.5, z + .5, 4);
      var bub = []; for (var i = 0; i < 8; i++) bub.push(bx(scene, '#e8fbff', .22, .22, .22, 0, 0, 0, { transparent: true, opacity: .8 }));
      anim.push(function (t) { bub.forEach(function (m, i) { var p = (t * .3 + i / 8) % 1; m.position.set(x - 3.5 + i + Math.sin(t * 2 + i) * .2, y + 1 + p * 8, z + 2.3); }); });
    },
    chat: function (o) {  // solution vs. mixture that settles
      var x = o.x + .5, z = o.z + .5, y = BASE + 1; clear(o.x, o.z, 9);
      [-3.2, 3.2].forEach(function (d, k) {
        disc(o.x + Math.round(d), BASE, o.z, 2.6, 'purple');
        var g = group(x + d, y, z);
        bx(g, k ? '#7fc6ff' : '#4fd8ff', 3.4, 4, 3.4, 0, 2.2, 0, { transparent: true, opacity: .55 });
        [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(function (c) { bx(g, '#ffffff', .22, 5.4, .22, c[0], 2.7, c[1]); });
        bx(g, '#ffffff', 3.9, .25, 3.9, 0, .1, 0);
        if (k) bx(g, '#f0d790', 3.3, .9, 3.3, 0, .7, 0);
        var ps = []; for (var i = 0; i < 22; i++) ps.push(bx(g, k ? '#e5c46a' : '#ffffff', .2, .2, .2, 0, 0, 0));
        anim.push(function (t) {
          ps.forEach(function (m, i) {
            var a = hash(i, k) * 6.28, r = .3 + hash(i, 5) * 1.2;
            if (k) { var p = (t * .16 + hash(i, 9)) % 1; m.position.set(Math.cos(a) * r, 4 - Math.min(p * 1.6, 1) * 2.8, Math.sin(a) * r); }
            else m.position.set(Math.cos(a + t * .5) * r, .8 + (i / 22) * 3.2 + Math.sin(t + i) * .15, Math.sin(a + t * .5) * r);
          });
        });
        label(k ? '🏖️ Nước + cát: cát lắng xuống' : '🧂 Nước muối: tan đều', x + d * 1.15, y + 6.6, z, 6);
      });
      for (var i = 0; i < 7; i++) { var a = i * .9, cx = o.x + Math.cos(a) * 7.4, cz = o.z + Math.sin(a) * 7.4; if (Math.abs(Math.sin(a)) > .5) { set(cx, y, cz, 'glowC'); set(cx, y + 1, cz, i % 2 ? 'purple' : 'cyan'); } }
    },
    nangluong: function (o) {
      var x = o.x, z = o.z, y = BASE + 1; clear(x, z, 9);
      [[-5, -2], [5, -2]].forEach(function (p, k) {
        for (var h = 0; h < 11; h++) set(x + p[0], y + h, z + p[1], 'white');
        var g = group(x + p[0] + .5, y + 10.5, z + p[1] + .5, -o.a + Math.PI / 2 + Math.PI), rot = new THREE.Group(); g.add(rot); rot.position.z = 1.1; bx(g, '#ffffff', 1, 1, 1.6, 0, 0, .3);
        for (var b = 0; b < 3; b++) { var arm = new THREE.Group(); arm.rotation.z = b * 2.094; bx(arm, '#ffffff', .55, 4.6, .15, 0, 2.5, 0); bx(arm, '#ff5a5a', .56, .8, .16, 0, 4.6, 0); rot.add(arm); }
        anim.push(function (t) { rot.rotation.z = t * (1.1 + k * .25); });
      });
      // water wheel under a small waterfall
      box(x - 1, y, z - 3, x + 1, y + 6, z - 3, 'stone'); box(x - 1, y + 6, z - 2, x + 1, y + 6, z - 2, 'stone');
      var fall = []; for (var i = 0; i < 14; i++) fall.push(bx(scene, i % 3 ? '#4db8ff' : '#d8f4ff', .8, .7, .3, 0, 0, 0, { transparent: true, opacity: .85 }));
      anim.push(function (t) { fall.forEach(function (m, i) { var p = (t * .7 + i / 14) % 1; m.position.set(x + .1 + (i % 3) * .4, y + 6.8 - p * p * 6.6, z - .6 + p * .5); }); });
      var w = group(x + .5, y + 2.4, z + 1.6);
      for (i = 0; i < 8; i++) { var arm = new THREE.Group(); arm.rotation.x = i * Math.PI / 4; bx(arm, '#a8743c', 1.6, .16, .7, 0, 2, 0); bx(arm, '#7a5128', .2, 2, .2, .7, 1, 0); bx(arm, '#7a5128', .2, 2, .2, -.7, 1, 0); w.add(arm); }
      anim.push(function (t) { w.rotation.x = t * 1.3; });
      disc(x, BASE, z + 1, 3, 'blue');
      var s = group(x + .5, y + .2, z + 6.5); s.rotation.x = .5; bx(s, '#22408f', 4, .15, 2.2, 0, 1, 0); for (i = -1; i <= 1; i++) bx(s, '#bcd4ff', .06, .17, 2.2, i, 1.01, 0); bx(s, '#bcd4ff', 4, .17, .06, 0, 1.01, 0);
      label('💨 Điện gió', x - 5, y + 16.5, z - 1, 5); label('🌊 Thuỷ điện', x + .5, y + 8.6, z - 1, 5); label('☀️ Pin mặt trời', x + .5, y + 3.4, z + 7, 4);
    },
    hoa: function (o) {   // giant bisexual flower
      var x = o.x, z = o.z, y = BASE + 1; clear(x, z, 9);
      for (var h = 0; h < 5; h++) set(x, y + h, z, 'green');
      set(x + 1, y + 2, z, 'green'); set(x + 2, y + 3, z, 'green'); set(x + 3, y + 3, z, 'green'); set(x - 1, y + 1, z, 'green'); set(x - 2, y + 2, z, 'green');
      for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; for (var r = 1; r < 6; r++) { var w = r > 1 && r < 5 ? 1.2 : .5; disc(x + Math.round(Math.cos(a) * r), y + 5 + Math.floor(r / 2.4), z + Math.round(Math.sin(a) * r), w, r > 3 ? 'pink' : 'white'); } }
      box(x - 1, y + 6, z - 1, x + 1, y + 7, z + 1, 'leafLime'); for (h = 8; h < 11; h++) set(x, y + h, z, 'green'); set(x, y + 11, z, 'glowG');
      for (i = 0; i < 6; i++) { a = i * Math.PI / 3 + .52; var sx = x + Math.round(Math.cos(a) * 2.6), sz = z + Math.round(Math.sin(a) * 2.6); for (h = 6; h < 9; h++) set(sx, y + h, sz, 'white'); set(sx, y + 9, sz, 'glowY'); }
      label('♂️ Nhị (bao phấn)', x + 6.5, y + 10, z, 5); label('♀️ Nhuỵ', x, y + 13.6, z, 4); label('Bầu nhuỵ (chứa noãn)', x - 6.5, y + 8, z, 5.5);
      var bee = group(x, y + 12, z); bx(bee, '#ffd22e', .7, .5, .5, 0, 0, 0); bx(bee, '#33261a', .15, .52, .52, .12, 0, 0); bx(bee, '#33261a', .15, .52, .52, -.2, 0, 0);
      var w1 = bx(bee, '#ffffff', .3, .06, .6, 0, .35, .3, { transparent: true, opacity: .8 }), w2 = bx(bee, '#ffffff', .3, .06, .6, 0, .35, -.3, { transparent: true, opacity: .8 });
      anim.push(function (t) { bee.position.set(x + Math.cos(t * .8) * 5, y + 11.5 + Math.sin(t * 2), z + Math.sin(t * .8) * 5); bee.rotation.y = -t * .8 - Math.PI / 2; w1.rotation.x = Math.sin(t * 40) * .6; w2.rotation.x = -w1.rotation.x; });
    },
    sangche: function (o) {
      var x = o.x, z = o.z, y = BASE + 1; clear(x, z, 9); disc(x, BASE, z, 8.5, 'plank');
      var items = [['🚂 Giêm Oát · 1784', function (g) { bx(g, '#d8453a', 1, .9, 1, -.8, .9, 0); bx(g, '#35405e', 1.6, .8, .8, .4, .7, 0); bx(g, '#22293f', .3, .7, .3, .9, 1.4, 0); [-.9, -.1, .7].forEach(function (k) { bx(g, '#ffc83b', .5, .5, 1.1, k, .25, 0); }); var s = [0, 1, 2].map(function () { return bx(g, '#ffffff', .4, .4, .4, .9, 2, 0, { transparent: true, opacity: .7 }); }); anim.push(function (t) { s.forEach(function (m, i) { var p = (t * .6 + i / 3) % 1; m.position.y = 1.8 + p * 1.8; m.scale.setScalar(.25 + p * .5); }); }); }],
        ['🚗 Các Ben · 1886', function (g) { bx(g, '#3b8bff', 2.4, .6, 1.1, 0, .6, 0); bx(g, '#bfe4ff', 1.2, .6, 1, -.1, 1.2, 0); [[-.8, .6], [.8, .6], [-.8, -.6], [.8, -.6]].forEach(function (k) { bx(g, '#22242e', .55, .55, .25, k[0], .3, k[1]); }); }],
        ['☎️ A-lếch-xan-đơ · 1876', function (g) { bx(g, '#e84b4b', 1.6, .7, 1.2, 0, .4, 0); bx(g, '#ffffff', .7, .15, .7, 0, .8, .1); bx(g, '#a82f2f', 2.2, .35, .5, 0, 1.25, 0); bx(g, '#a82f2f', .5, .6, .5, -.9, 1.05, 0); bx(g, '#a82f2f', .5, .6, .5, .9, 1.05, 0); }],
        ['💡 Ê-đi-xơn · 1879', function (g) { bx(g, '#9aa2b5', .7, .7, .7, 0, .4, 0); var b = bx(g, '#fff1a0', 1.3, 1.4, 1.3, 0, 1.5, 0, { emissive: '#ffcf3b', emissiveIntensity: .8 }); anim.push(function (t) { b.material.emissiveIntensity = .5 + Math.sin(t * 3) * .4; }); }]];
      items.forEach(function (it, i) {
        var a = o.a + Math.PI / 4 + i * Math.PI / 2, px = Math.round(x + Math.cos(a) * 5.6), pz = Math.round(z + Math.sin(a) * 5.6);
        box(px - 1, y, pz - 1, px + 1, y, pz + 1, 'brick'); set(px, y + 1, pz, 'yellow');
        var g = group(px + .5, y + 2.1, pz + .5); it[1](g); anim.push(function (t) { g.rotation.y = t * .5 + i; });
        label(it[0], px + .5, y + 5.6, pz + .5, 5);
      });
      [[1.7, 0, 5.4, '#ffb638', 1], [-1.4, .7, 7.6, '#ff6a4b', -1.45]].forEach(function (c) {
        var g = group(x + .5 + c[0], y + c[2], z + .5 + c[1]), R = c[4] > 0 ? 1.9 : 1.3; bx(g, c[3], R * 1.7, R * 1.7, .6, 0, 0, 0);
        for (var k = 0; k < 8; k++) { var q = new THREE.Group(); q.rotation.z = k * Math.PI / 4; bx(q, c[3], .55, .6, .6, 0, R + .1, 0); g.add(q); } bx(g, '#5b3a1e', .7, .7, .7, 0, 0, 0);
        anim.push(function (t) { g.rotation.z = t * c[4] * .7; });
      });
      box(x, y, z, x, y + 4, z, 'metal');
    },
    dienthoai: function (o) {
      var x = o.x, z = o.z, y = BASE + 1; clear(x, z, 9); disc(x, BASE, z, 8.5, function (a, b) { return a === 0 || b === 0 ? 'glowC' : 'black'; });
      var g = group(x + .5, y, z + .5, Math.PI / 2 - o.a + Math.PI);
      bx(g, '#23263b', 6, 10.5, .8, 0, 5.6, 0); bx(g, '#8f9bff', 6.3, 10.8, .5, 0, 5.6, -.05);
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 460; var c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 9.7), new THREE.MeshBasicMaterial({ map: tx })); scr.position.set(0, 5.6, .42); g.add(scr);
      var last = -1, S = [['📱', 'Mở ứng dụng', '#3b5bff'], ['👤', 'Chọn tên', '#8a4bff'], ['📞', 'Nhấn gọi', '#17b45b'], ['🔴', 'Kết thúc', '#e0393e']];
      anim.push(function (t) {
        var k = Math.floor(t / 2) % 4; if (k === last) return; last = k; c.fillStyle = S[k][2]; c.fillRect(0, 0, 256, 460); c.fillStyle = 'rgba(255,255,255,.18)'; for (var i = 0; i < 12; i++) c.fillRect(22 + (i % 3) * 78, 310 + Math.floor(i / 3) * 36, 56, 24);
        c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '110px "Segoe UI Emoji",sans-serif'; c.fillText(S[k][0], 128, 180); c.font = '900 34px "Segoe UI",sans-serif'; c.fillText(S[k][1], 128, 255); tx.needsUpdate = true;
      });
      for (var i = 0; i < 10; i++) {      // neon towers behind the zone
        var a = o.a - 1.5 + i * .33, px = Math.round(o.x + Math.cos(a) * 25), pz = Math.round(o.z + Math.sin(a) * 25), h = 7 + Math.floor(hash(i, 4) * 11), n = ['glowC', 'glowP', 'glowY'][i % 3], b0 = Math.min(top[px + pz * W], BASE);
        for (var u = -1; u <= 1; u++) for (var v = -1; v <= 1; v++) for (var q = b0; q < BASE + h; q++) set(px + u, q, pz + v, q % 3 === 0 && q > BASE && (u + v) % 2 ? n : i % 2 ? 'blue' : 'purple');
        set(px, BASE + h, pz, n);
      }
      var rings = []; for (i = 0; i < 3; i++) { var m = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 6, 28), new THREE.MeshBasicMaterial({ color: '#7ff3ff', transparent: true })); m.position.set(x + .5, y + 12.5, z + .5); m.rotation.x = Math.PI / 2; scene.add(m); rings.push(m); }
      anim.push(function (t) { rings.forEach(function (m, i) { var p = (t * .4 + i / 3) % 1; m.scale.setScalar(.5 + p * 7); m.material.opacity = 1 - p; }); });
    }
  };

  // ---------- chunk meshing ----------
  var F = [
    [[-1, 0, 0], [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]], .8],
    [[1, 0, 0], [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]], .8],
    [[0, -1, 0], [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]], .6],
    [[0, 1, 0], [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]], 1],
    [[0, 0, -1], [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]], .9],
    [[0, 0, 1], [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]], .9]
  ], AO = [.55, .72, .87, 1];
  function uvOf(t, u, v) { return [((t % COLS) * CELL + PAD + u * IN) / AW, 1 - (Math.floor(t / COLS) * CELL + PAD + (1 - v) * IN) / AH]; }

  function buildChunk(cx, cz) {
    var P = [], NR = [], U = [], K = [], I = [], p2 = [], u2 = [], n2 = [], i2 = [], s = [0, 0, 0];
    for (var y = 0; y < H; y++) for (var z = cz * CS; z < (cz + 1) * CS; z++) for (var x = cx * CS; x < (cx + 1) * CS; x++) {
      var b = vox[idx(x, y, z)]; if (!b) continue; var bl = B[b];
      if (b >= PLANT0) {
        [[.15, .15, .85, .85], [.15, .85, .85, .15]].forEach(function (q) {
          var n = p2.length / 3; p2.push(x + q[0], y, z + q[1], x + q[2], y, z + q[3], x + q[0], y + .9, z + q[1], x + q[2], y + .9, z + q[3]);
          [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { var w = uvOf(bl.t, c[0], c[1]); u2.push(w[0], w[1]); n2.push(0, 1, 0); }); i2.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }); continue;
      }
      for (var f = 0; f < 6; f++) {
        var d = F[f][0], nx = x + d[0], ny = y + d[1], nz = z + d[2];
        if (ny < 0 || nx < 0 || nz < 0 || nx >= W || nz >= W || solid(nx, ny, nz)) continue;
        var t = f === 3 ? bl.t : f === 2 ? bl.b : bl.s, n = P.length / 3, ao = [], ax = d[0] ? [1, 2] : d[1] ? [0, 2] : [0, 1];
        var tint = !(bl.topOnly && f !== 3);
        for (var v = 0; v < 4; v++) {
          var c = F[f][1][v], o1 = [nx, ny, nz], o2 = [nx, ny, nz], o3 = [nx, ny, nz], a = ax[0], e = ax[1], sa = c[a] ? 1 : -1, se = c[e] ? 1 : -1;
          o1[a] += sa; o2[e] += se; o3[a] += sa; o3[e] += se;
          var A = solid(o1[0], o1[1], o1[2]), E = solid(o2[0], o2[1], o2[2]), l = A && E ? 0 : 3 - A - E - solid(o3[0], o3[1], o3[2]);
          ao.push(l); var w = uvOf(t, c[3], c[4]), k = AO[l] * F[f][2];
          P.push(x + c[0], y + c[1], z + c[2]); NR.push(d[0], d[1], d[2]); U.push(w[0], w[1]);
          if (tint) K.push(bl.c.r * k, bl.c.g * k, bl.c.b * k);
          else if (c[1]) K.push(lerp(1, bl.c.r, .55) * k, lerp(1, bl.c.g, .55) * k, lerp(1, bl.c.b, .55) * k); else K.push(k, k, k);
        }
        if (ao[1] + ao[2] < ao[0] + ao[3]) I.push(n, n + 1, n + 3, n, n + 3, n + 2); else I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
    }
    var old = chunks[cx + cz * N]; if (old) old.forEach(function (m) { scene.remove(m); m.geometry.dispose(); });
    var out = [];
    function mk(p, n, u, k, i, m) {
      if (!i.length) return; var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      if (k) g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(i);
      var me = new THREE.Mesh(g, m); me.receiveShadow = true; me.castShadow = !!k; me.matrixAutoUpdate = false; scene.add(me); out.push(me);
    }
    mk(P, NR, U, K, I, matSolid); mk(p2, n2, u2, null, i2, matPlant); chunks[cx + cz * N] = out;
  }
  function edit(x, y, z, b) {
    set(x, y, z, b); var a = Math.floor(x / CS), c = Math.floor(z / CS), todo = {};
    for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var u = Math.floor((x + i) / CS), v = Math.floor((z + j) / CS); if (u >= 0 && v >= 0 && u < N && v < N) todo[u + ',' + v] = [u, v]; }
    for (var k in todo) buildChunk(todo[k][0], todo[k][1]);
  }

  // DDA ray against blocks; returns {x,y,z,id,px,py,pz} (p* = empty cell in front)
  function ray(o, d, max) {
    var x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
    var dx = Math.abs(1 / d.x), dy = Math.abs(1 / d.y), dz = Math.abs(1 / d.z);
    var tx = sx ? (sx > 0 ? x + 1 - o.x : o.x - x) * dx : 1e9, ty = sy ? (sy > 0 ? y + 1 - o.y : o.y - y) * dy : 1e9, tz = sz ? (sz > 0 ? z + 1 - o.z : o.z - z) * dz : 1e9, px = x, py = y, pz = z, t = 0;
    while (t <= max) {
      var b = get(x, y, z); if (b) return { x: x, y: y, z: z, id: b, px: px, py: py, pz: pz, t: t };
      px = x; py = y; pz = z;
      if (tx < ty && tx < tz) { t = tx; x += sx; tx += dx; } else if (ty < tz) { t = ty; y += sy; ty += dy; } else { t = tz; z += sz; tz += dz; }
    }
    return null;
  }

  function init(sc) {
    scene = sc; generate();
    var at = makeAtlas();
    matSolid = new THREE.MeshLambertMaterial({ map: at, vertexColors: true });
    matPlant = new THREE.MeshLambertMaterial({ map: at, alphaTest: .4, side: THREE.DoubleSide });
    for (var a = 0; a < N; a++) for (var b = 0; b < N; b++) buildChunk(a, b);
    var cv = document.createElement('canvas'); cv.width = cv.height = 32; var g = cv.getContext('2d');
    for (var x = 0; x < 16; x++) for (var y = 0; y < 16; y++) { var v = hash(x, y); g.fillStyle = v > .86 ? '#9fe6ff' : v > .5 ? '#3fa9f0' : '#379fe8'; g.fillRect(x * 2, y * 2, 2, 2); }
    var wt = new THREE.CanvasTexture(cv); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(110, 110); wt.magFilter = THREE.NearestFilter; wt.colorSpace = THREE.SRGBColorSpace;
    waterMat = new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: .8 });
    var wm = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), waterMat); wm.rotation.x = -Math.PI / 2; wm.position.set(C, WL + .82, C); scene.add(wm);
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ color: '#2b78c8' })); sea.rotation.x = -Math.PI / 2; sea.position.set(C, 1.9, C); scene.add(sea);
  }
  function update(t) { for (var i = 0; i < anim.length; i++) anim[i](t); waterMat.map.offset.set(t * .008, Math.sin(t * .4) * .02); }
  function minimap() {
    var cv = document.createElement('canvas'); cv.width = cv.height = W; var g = cv.getContext('2d');
    for (var z = 0; z < W; z++) for (var x = 0; x < W; x++) {
      var y = H - 1; while (y > 0 && !solid(x, y, z)) y--;
      if (y < WL + 1) { g.fillStyle = y < WL - 3 ? '#2f86d6' : '#55b4f2'; } else { var b = B[get(x, y, z)], n = Object.keys(ID).filter(function (k) { return ID[k] === get(x, y, z); })[0]; g.fillStyle = { sand: '#f0dca0', stone: '#9a9ca5', path: '#debe87', dirt: '#96694a', log: '#805a37', plank: '#c89b5f', obsid: '#3a2860' }[n] || b.hex; }
      g.fillRect(x, z, 1, 1);
    }
    return cv;
  }
  return { W: W, H: H, C: C, WL: WL, BASE: BASE, ARENA: ARENA, ID: ID, B: B, zones: zones, labels: labels, parkour: parkourPts, init: init, update: update, get: get, solid: solid, edit: edit, ray: ray, minimap: minimap, bx: bx, mat: mat, label: label,
    isProt: function (x, z) { return x < 0 || z < 0 || x >= W || z >= W || prot[x + z * W] === 1 || Math.hypot(x - ARENA.x, z - ARENA.z) < 20; },
    topAt: function (x, z) { x = Math.floor(x); z = Math.floor(z); for (var y = H - 1; y > 0; y--) if (solid(x, y, z)) return y; return 0; }, plantId: PLANT0, hash: hash };
})();
