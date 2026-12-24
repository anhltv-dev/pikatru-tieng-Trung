// Procedural music + sound effects (Web Audio) and recorded voice clips.
var Sound = (function () {
  var ctx = null, master, musicBus, sfxBus, noiseBuf, timer = null;
  var song = null, step = 0, nextT = 0, songId = '', combo = 0;
  var opts = { music: 0.55, sfx: 0.8, voice: 1 };
  var voiceEl = null, voiceToken = 0, player = null;   // one shared player: phones only allow sound from an element first started by a tap

  // prog: chord roots as scale degrees, one per bar
  var SONGS = {
    title:     { bpm: 100, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'triangle', seed: 7, drums: 1 },
    plaza:     { bpm: 112, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4, 0, 5, 1, 4], lead: 'square', seed: 21, drums: 2 },
    dat:       { bpm: 108, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 0, 4, 5, 3, 1, 4], lead: 'triangle', seed: 33, drums: 2 },
    chat:      { bpm: 118, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 0, 6, 0, 3, 6, 4], lead: 'sine', seed: 45, drums: 2 },
    nangluong: { bpm: 128, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'square', seed: 58, drums: 3 },
    hoa:       { bpm: 104, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], prog: [3, 4, 2, 5, 3, 4, 0, 0], lead: 'triangle', seed: 64, drums: 1 },
    sangche:   { bpm: 122, root: 58, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 6, 3, 0, 0, 6, 3, 4], lead: 'square', seed: 77, drums: 3 },
    dienthoai: { bpm: 126, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6, 0, 5, 3, 4], lead: 'sawtooth', seed: 82, drums: 3 },
    boss:      { bpm: 146, root: 52, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 0, 5, 4, 0, 3, 5, 4], lead: 'sawtooth', seed: 99, drums: 4 },
    win:       { bpm: 132, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0, 5, 3, 4, 0], lead: 'square', seed: 5, drums: 3 }
  };

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function compose(id) {
    var d = SONGS[id], r = rng(d.seed * 7919), bars = [], motifs = [];
    for (var m = 0; m < 2; m++) {
      var rh = [];
      for (var i = 0; i < 8; i++) rh.push(i === 0 || r() < 0.62 ? 1 : 0);
      motifs.push(rh);
    }
    var pos = 4;
    for (var b = 0; b < 8; b++) {
      var notes = [], chord = d.prog[b], rh2 = motifs[b % 4 === 3 ? 1 : 0];
      for (var k = 0; k < 8; k++) {
        if (!rh2[k]) { notes.push(null); continue; }
        if (k % 4 === 0) {           // strong beat: nearest chord tone
          var best = 0, bd = 99;
          for (var o = -7; o <= 14; o += 7) [0, 2, 4].forEach(function (c) {
            var p = chord + c + o, dist = Math.abs(p - pos) + r() * 1.5;
            if (p >= 1 && p <= 11 && dist < bd) { bd = dist; best = p; }
          });
          pos = best;
        } else pos = Math.max(1, Math.min(11, pos + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]));
        notes.push(pos);
      }
      bars.push(notes);
    }
    d.bars = bars;
    return d;
  }
  function deg(d, n) { var l = d.scale.length, o = Math.floor(n / l); return d.root + o * 12 + d.scale[((n % l) + l) % l]; }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = opts.music * 0.5; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = opts.sfx; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var ch = noiseBuf.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 40);
  }

  function tone(bus, type, f, t, dur, vol, f2, cut) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    if (cut) { var l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); }
    else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(bus, t, dur, vol, type, f) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter();
    s.buffer = noiseBuf; l.type = type; l.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(l); l.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  function tick() {
    if (!song || ctx.state !== 'running') return;
    var s16 = 60 / song.bpm / 4;
    if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.18) { play16(step, nextT, s16); nextT += s16; step = (step + 1) % 256; }
  }
  function play16(st, t, s16) {
    var d = song, loop = st >> 7, bar = (st >> 4) % 8, i = st % 16, c = d.prog[bar], B = musicBus;
    // lead (second loop goes up an octave on some songs for variety)
    if (i % 2 === 0) {
      var n = d.bars[bar][i / 2];
      if (n !== null) tone(B, d.lead, hz(deg(d, n) + (loop && bar > 3 ? 12 : 0)), t, s16 * 3.2, d.lead === 'square' ? 0.11 : d.lead === 'sawtooth' ? 0.1 : 0.24, 0, 2600);
    }
    // arpeggio
    var arp = [0, 2, 4, 7, 4, 2, 7, 4][(i + bar) % 8];
    if (i % 2 === 1 || d.drums > 2) tone(B, 'sine', hz(deg(d, c + arp) + 12), t, s16 * 1.6, 0.07);
    // bass + pad
    if (i % 4 === 0 || (d.drums > 2 && i % 8 === 6)) tone(B, 'triangle', hz(deg(d, c) - 24), t, s16 * 3.4, 0.42);
    if (i === 0) [0, 2, 4].forEach(function (k) { tone(B, 'triangle', hz(deg(d, c + k)), t, s16 * 15, 0.06); });
    // drums
    if (d.drums > 1 && (i === 0 || i === 8 || (d.drums > 3 && i % 4 === 0))) tone(B, 'sine', 130, t, 0.16, 0.6, 42);
    if (d.drums > 1 && (i === 4 || i === 12)) noise(B, t, 0.12, 0.2, 'bandpass', 1900);
    if (i % 4 === 2 || (combo >= 3 && i % 2 === 0)) noise(B, t, 0.04, 0.1, 'highpass', 7500);
  }

  function setMusic(id) {
    if (id === songId) return;
    songId = id; song = compose(id); step = 0;
    if (ctx) nextT = ctx.currentTime + 0.12;
  }
  function duck(on) { if (ctx) musicBus.gain.setTargetAtTime(opts.music * 0.5 * (on ? 0.38 : 1), ctx.currentTime, 0.15); }

  var FX = {
    hit: function (t) { noise(sfxBus, t, 0.08, 0.35, 'lowpass', 900); tone(sfxBus, 'square', 180, t, 0.06, 0.1, 90); },
    brk: function (t) { noise(sfxBus, t, 0.22, 0.6, 'lowpass', 1500); tone(sfxBus, 'triangle', 240, t, 0.15, 0.3, 60); },
    place: function (t) { tone(sfxBus, 'triangle', 260, t, 0.09, 0.4, 170); },
    step: function (t) { noise(sfxBus, t, 0.05, 0.09, 'lowpass', 700); },
    jump: function (t) { tone(sfxBus, 'sine', 260, t, 0.16, 0.2, 520); },
    boing: function (t) { tone(sfxBus, 'sine', 180, t, 0.4, 0.4, 900); },
    splash: function (t) { noise(sfxBus, t, 0.35, 0.3, 'bandpass', 1100); },
    coin: function (t) { tone(sfxBus, 'square', 988, t, 0.08, 0.12); tone(sfxBus, 'square', 1319, t + 0.07, 0.25, 0.12); },
    pop: function (t) { tone(sfxBus, 'sine', 400, t, 0.1, 0.3, 800); },
    good: function (t) { [0, 4, 7, 12].forEach(function (n, i) { tone(sfxBus, 'square', hz(72 + n + Math.min(combo, 6)), t + i * 0.07, 0.3, 0.14, 0, 5000); }); noise(sfxBus, t, 0.2, 0.3, 'highpass', 4000); },
    part: function (t) { tone(sfxBus, 'square', hz(76), t, 0.12, 0.13); tone(sfxBus, 'square', hz(81), t + 0.08, 0.22, 0.13); },
    bad: function (t) { tone(sfxBus, 'triangle', 330, t, 0.18, 0.4, 260); tone(sfxBus, 'triangle', 247, t + 0.16, 0.35, 0.4, 170); },
    gem: function (t) { [0, 4, 7, 12, 16, 19, 24].forEach(function (n, i) { tone(sfxBus, 'triangle', hz(67 + n), t + i * 0.1, 0.6, 0.32); }); },
    portal: function (t) { tone(sfxBus, 'sawtooth', 80, t, 1.4, 0.2, 900, 1800); tone(sfxBus, 'sine', 300, t + 0.2, 1.2, 0.25, 1500); },
    laser: function (t) { tone(sfxBus, 'sawtooth', 1400, t, 0.3, 0.2, 160, 4000); },
    boom: function (t) { noise(sfxBus, t, 0.8, 0.9, 'lowpass', 500); tone(sfxBus, 'sine', 110, t, 0.6, 0.8, 30); },
    roar: function (t) { tone(sfxBus, 'sawtooth', 130, t, 0.9, 0.35, 55, 700); noise(sfxBus, t, 0.9, 0.35, 'bandpass', 420); },
    firework: function (t) { tone(sfxBus, 'sine', 500, t, 0.4, 0.1, 1600); noise(sfxBus, t + 0.4, 0.6, 0.45, 'bandpass', 1500); },
    animal: function (t) { tone(sfxBus, 'square', 500 + Math.random() * 300, t, 0.13, 0.12, 900); tone(sfxBus, 'square', 700, t + 0.13, 0.1, 0.1, 450); }
  };
  function fx(n) { if (ctx && ctx.state === 'running' && FX[n]) FX[n](ctx.currentTime + 0.005); }

  function stopVoice() { voiceToken++; if (voiceEl) { voiceEl.pause(); voiceEl = null; } duck(false); }
  // say('a', {clip, on}) plays clips one after another; on() runs as its clip starts; missing clips are skipped
  function say() {
    var list = [].slice.call(arguments); stopVoice();
    if (!opts.voice) return;
    var tk = voiceToken; duck(true);
    (function next() {
      if (tk !== voiceToken) return;
      if (!list.length) { voiceEl = null; duck(false); return; }
      var it = list.shift();
      if (typeof it !== 'string') { it.on(); if (!it.clip) return next(); it = it.clip; }
      var a = player = player || new Audio(), moved = false; a.src = 'audio/' + (/^(praise\d+|cheer\d+|l_\w+|chu[A-F])$/.test(it) ? '' : PICK.pack.id + '/') + it + '.mp3';
      function go() { if (!moved && tk === voiceToken) { moved = true; next(); } }
      voiceEl = a; a.volume = opts.voice; a.onended = go; a.onerror = go;
      var p = a.play(); if (p) p.catch(function () { if (tk === voiceToken) go(); });
    })();
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend(); if (voiceEl) voiceEl.pause(); }
    else { ctx.resume(); if (voiceEl) voiceEl.play().catch(function () {}); }
  });

  return {
    init: init, setMusic: setMusic, fx: fx, say: say, stopVoice: stopVoice, opts: opts,
    setCombo: function (c) { combo = c; },
    apply: function () { if (ctx) { musicBus.gain.value = opts.music * 0.5; sfxBus.gain.value = opts.sfx; } if (!opts.voice) stopVoice(); },
    state: function () { return { ctx: ctx && ctx.state, song: songId, step: step }; }
  };
})();
