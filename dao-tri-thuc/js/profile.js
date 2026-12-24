// The player's profile: one wallet, diligence days and progress of every pack, shared by all devices that hold the secret code.
// Each device only writes its own counters, so merging two copies never loses or double-counts anything.
var KHO = (typeof window !== 'undefined' && window.KHO_TEST) || 'https://banhmy-study-default-rtdb.asia-southeast1.firebasedatabase.app';   // Realtime Database URL; empty = this device only
var GIFTS = [
  { d: 3, id: 'xu', icon: '🟡', t: '30 xu' }, { d: 7, id: 'pet', icon: '🐶', t: 'Cún Bánh Mì đi theo' },
  { d: 15, id: 'pick', icon: '🌈', t: 'Cúp bảy sắc cầu vồng' }, { d: 30, id: 'wings', icon: '🕊️', t: 'Cánh bay' }
];
var Mi = (function () {
  'use strict';
  var GOAL = 5, STORE = 'daoTriThuc.mi', CODE = 'daoTriThuc.ma', D, dev, base = { score: 0, xu: 0, wins: 0 }, info = { state: '', at: 0 }, hooks = {}, timer, running = false, again = false;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } }
  function num(x) { return +x || 0; }
  function keys(a, b) { return Object.keys(Object.assign({}, a, b)); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------- counters: {device: {v: value, n: revision}} ----------
  function sum(c) { return Object.keys(c || {}).reduce(function (a, k) { return a + num(c[k].v); }, 0); }
  function bump(c, by) { if (!by) return; var m = c[dev] || { v: 0, n: 0 }; c[dev] = { v: num(m.v) + by, n: num(m.n) + 1 }; }
  function newest(a, b) { var o = {}; keys(a, b).forEach(function (k) { var x = (a || {})[k], y = (b || {})[k]; o[k] = !y || (x && num(x.n) >= num(y.n)) ? x : y; }); return o; }

  // ---------- merging ----------
  // ok = ids already answered; what is left is worked out from the pack, so questions added later simply show up as new
  function mergeZone(a, b) {
    a = a || {}; b = b || {};
    return { st: Math.max(num(a.st), num(b.st)), first: Math.max(num(a.first), num(b.first)), seen: Math.max(num(a.seen), num(b.seen)), stars: Math.max(num(a.stars), num(b.stars)), tried: Object.assign({}, a.tried, b.tried), ok: Object.assign({}, a.ok, b.ok) };
  }
  function mergeStat(a, b) {
    var o = {}; keys(a, b).forEach(function (k) { var x = (a || {})[k], y = (b || {})[k]; if (!x || !y) { o[k] = copy(x || y); return; }
      var m = num(x.r) + num(x.w) >= num(y.r) + num(y.w) ? x : y; o[k] = Object.assign({}, m, { r: Math.max(num(x.r), num(y.r)), w: Math.max(num(x.w), num(y.w)) }); }); return o;
  }
  function mergePack(a, b) {
    if (!a || !b) return copy(a || b);
    var ea = num(a.ep), eb = num(b.ep), t = ea >= eb ? a : b, o = { ep: Math.max(ea, eb), best: Math.max(num(a.best), num(b.best)), wins: newest(a.wins, b.wins), stat: mergeStat(a.stat, b.stat) };
    if (ea !== eb) { o.zones = copy(t.zones); o.boss = !!t.boss; o.sc = copy(t.sc); return o; }       // "play again" on one device restarts all
    o.zones = {}; keys(a.zones, b.zones).forEach(function (k) { o.zones[k] = mergeZone(a.zones[k], b.zones[k]); }); o.boss = !!(a.boss || b.boss); o.sc = newest(a.sc, b.sc); return o;
  }
  function merge(a, b) {
    var o = { v: 1, xu: newest(a.xu, b.xu), off: newest(a.off, b.off), days: {}, packs: {} };
    keys(a.days, b.days).forEach(function (d) { var x = (a.days || {})[d] || {}, y = (b.days || {})[d] || {}; o.days[d] = {}; keys(x, y).forEach(function (k) { o.days[d][k] = Math.max(num(x[k]), num(y[k])); }); });
    keys(a.packs, b.packs).forEach(function (k) { o.packs[k] = mergePack((a.packs || {})[k], (b.packs || {})[k]); });
    return o;
  }

  // ---------- diligence days ----------
  function dstr(t) { return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function today() { return dstr(new Date()); }
  function dayN(d) { var o = D.days[d] || {}; return Object.keys(o).reduce(function (a, k) { return a + num(o[k]); }, 0); }
  function stamps() { return Object.keys(D.days).filter(function (d) { return dayN(d) >= GOAL; }).length; }
  // one more finished question today; returns the news to celebrate
  function answered() {
    var d = today(), o = D.days[d] = D.days[d] || {}, was = dayN(d); o[dev] = num(o[dev]) + 1;
    if (was + 1 !== GOAL) return null; var n = stamps(); return { n: n, gift: GIFTS.filter(function (g) { return g.d === n; })[0] };
  }
  function owned(id) { var g = GIFTS.filter(function (k) { return k.id === id; })[0]; return stamps() >= g.d; }
  function isOff(id) { return !!(D.off[id] && D.off[id].v); }
  function toggle(id) { D.off[id] = { v: isOff(id) ? 0 : 1, n: num((D.off[id] || {}).n) + 1 }; store(); }

  // ---------- game state <-> profile ----------
  function xuTotal() { return Math.max(0, sum(D.xu) + (owned('xu') ? 30 : 0)); }
  function rebase(k, S) { var p = D.packs[k]; S.score = base.score = Math.max(0, sum(p.sc)); S.wins = base.wins = sum(p.wins); S.xu = base.xu = xuTotal(); S.best = p.best; }
  function view(k) {
    var p = D.packs[k]; if (!p) return null; p = copy(p);
    return { ep: num(p.ep), score: Math.max(0, sum(p.sc)), xu: xuTotal(), zones: p.zones, boss: p.boss, stat: p.stat, best: num(p.best), wins: sum(p.wins) };
  }
  function open(k, S) { if (!D.packs[k]) { base = { score: 0, xu: S.xu = xuTotal(), wins: 0 }; put(k, S); } else rebase(k, S); }
  function slim(z) { var o = {}; Object.keys(z).forEach(function (k) { o[k] = mergeZone(z[k]); }); return o; }
  function put(k, S) {
    var p = D.packs[k], ep = num(S.ep);
    if (!p) p = D.packs[k] = { ep: ep, zones: slim(S.zones), sc: {}, wins: {}, stat: {}, best: 0 };
    if (ep > num(p.ep)) { p.ep = ep; p.zones = slim(S.zones); p.boss = false; p.sc = {}; base.score = 0; }
    else Object.keys(S.zones).forEach(function (z) { p.zones[z] = mergeZone(S.zones[z], p.zones[z]); });
    bump(p.sc, S.score - base.score); bump(p.wins, S.wins - base.wins); bump(D.xu, S.xu - base.xu);
    p.best = Math.max(num(p.best), num(S.best), S.score); p.boss = !!(p.boss || S.boss); p.stat = copy(S.stat); rebase(k, S); store();
  }
  function store() { write(STORE, D); if (code() && KHO) { clearTimeout(timer); timer = setTimeout(sync, 4000); } }
  // copy merged data into the running game; the zone being played keeps its own queue
  function fill(k, S, busyZone) {
    var p = D.packs[k]; Object.keys(S.zones).forEach(function (z) { if (z !== busyZone && p.zones[z]) { Object.assign(S.zones[z], copy(p.zones[z])); } });
    S.ep = num(p.ep); S.boss = p.boss; S.stat = copy(p.stat); rebase(k, S);
  }

  // ---------- cloud ----------
  function code() { try { return localStorage.getItem(CODE) || ''; } catch (e) { return ''; } }
  function clean(c) { return String(c).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  // 8 digits unlock the long code kept encrypted in khoa.js; the long code itself also works. Resolves to true or false.
  function setCode(c) {
    c = clean(c);
    return (/^\d{8}$/.test(c) ? unlock(c) : Promise.resolve(/^[a-z0-9]{16}$/.test(c) ? c : '')).then(function (k) { if (!k) return false; write(CODE, k); info = { state: '', at: 0 }; sync(); return true; });
  }
  function unlock(so) {
    function b(x) { return Uint8Array.from(atob(x), function (k) { return k.charCodeAt(0); }); } var s = crypto.subtle;
    return s.importKey('raw', new TextEncoder().encode(so), 'PBKDF2', false, ['deriveKey']).then(function (k) { return s.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b(KHOA.s), iterations: KHOA.n }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); })
      .then(function (k) { return s.decrypt({ name: 'AES-GCM', iv: b(KHOA.i) }, k, b(KHOA.c)); }).then(function (r) { return new TextDecoder().decode(r); }, function () { return ''; });
  }
  // sign out of a borrowed computer: only wipes once everything is safely in the store
  function leave() {
    return sync().then(function () { if (info.state !== 'ok') return false; clearTimeout(timer); Object.keys(localStorage).forEach(function (k) { if (k.indexOf('daoTriThuc.') === 0) localStorage.removeItem(k); }); location.reload(); return true; });
  }
  function call(opt) {
    var ab = new AbortController(), t = setTimeout(function () { ab.abort(); }, 12000);
    return fetch(KHO.replace(/\/$/, '') + '/mi/' + code() + '.json', Object.assign({ signal: ab.signal, cache: 'no-store' }, opt)).then(function (r) {
      if (r.status === 401 || r.status === 403) throw Error('code'); if (!r.ok) throw Error('http'); return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function sync() {
    if (!KHO || !code()) return Promise.resolve(); if (running) { again = true; return Promise.resolve(); }
    running = true; clearTimeout(timer); info.state = 'run'; tell();
    return call().then(function (r) {
      var far = null; if (r && r.v) { far = JSON.parse(r.v); if (!far || !far.packs || !far.days) throw Error('data'); }
      if (hooks.flush) hooks.flush(); clearTimeout(timer);
      var m = far ? merge(D, far) : D;
      if (far && hooks.allow && !hooks.allow(m)) { again = true; throw Error('busy'); }       // a restart arrived mid-question: wait
      D = m; write(STORE, D); if (hooks.apply) hooks.apply();
      var out = JSON.stringify(D); if (far && same(D, far)) return; return call({ method: 'PUT', body: JSON.stringify({ v: out, t: Date.now() }), keepalive: out.length < 50000 });
    }).then(function () { info = { state: 'ok', at: Date.now() }; }, function (e) { info.state = e.message === 'code' ? 'code' : 'off'; if (e.message !== 'code') { clearTimeout(timer); timer = setTimeout(sync, 60000); } })
      .then(function () { running = false; tell(); if (again) { again = false; clearTimeout(timer); timer = setTimeout(sync, 5000); } });
  }
  function norm(o) { return o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().reduce(function (a, k) { a[k] = norm(o[k]); return a; }, {}) : o; }
  function same(a, b) { return JSON.stringify(norm(a)) === JSON.stringify(norm(b)); }
  function tell() { if (hooks.status) hooks.status(info); }

  // zones saved before 'ok' existed: every question of the pack that is no longer queued was answered
  function old(zs) {
    var o = {}; Object.keys(zs).forEach(function (k) { var z = zs[k], ok = {}; PACK.zones.forEach(function (l) { if (l.id === k) l.qs.forEach(function (q) { if (z.done || (z.q || []).indexOf(q.id) < 0) ok[q.id] = 1; }); }); o[k] = mergeZone(Object.assign({ ok: ok }, z)); }); return o;
  }
  // ---------- start ----------
  function start() {
    try { dev = localStorage.getItem('daoTriThuc.may'); } catch (e) { }
    if (!dev) { dev = 'm' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); write('daoTriThuc.may', dev); }
    D = read(STORE); if (D && D.days && D.packs) { D = merge(D, { xu: {}, off: {}, days: {}, packs: {} }); }
    else {       // first run of this version: take over the scores already on this device
      D = { v: 1, xu: {}, off: {}, days: {}, packs: {} };
      PACKS.forEach(function (p) { [''].concat(p.subjects.map(function (s) { return s.name; })).forEach(function (s) {
        var k = saveKey(p, s), o = read(k); if (!o || !o.zones) return; var c = { ep: 0, zones: old(o.zones), boss: !!o.boss, best: num(o.best), stat: o.stat || {}, sc: {}, wins: {} };
        bump(c.sc, num(o.score)); bump(c.wins, num(o.wins)); bump(D.xu, num(o.xu)); D.packs[k] = c; }); });
      write(STORE, D);
    }
    var m = /[#&]ma=([^&]+)/.exec(location.hash); if (m) { write(CODE, clean(decodeURIComponent(m[1]))); history.replaceState(null, '', location.pathname + location.search); }
    addEventListener('online', sync); document.addEventListener('visibilitychange', function () { if (document.hidden || Date.now() - info.at > 20000) sync(); });
  }
  if (typeof window !== 'undefined') start();
  return { GOAL: GOAL, hooks: hooks, view: view, open: open, put: put, fill: fill, pack: function (m, k) { return m.packs[k]; }, sync: sync, code: code, setCode: setCode, leave: leave, info: function () { return info; },
    today: today, dstr: dstr, dayN: dayN, stamps: stamps, answered: answered, owned: owned, has: function (id) { return owned(id) && !isOff(id); }, toggle: toggle, merge: merge };
})();
if (typeof module !== 'undefined') module.exports = Mi;
