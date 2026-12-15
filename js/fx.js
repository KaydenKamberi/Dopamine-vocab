/* Sound, particles, popups, shake. Every effect is fire-and-forget: nothing here ever blocks input. */
(function (root) {
  'use strict';

  var settings = function () { return { sound: true, volume: 0.7, chill: false }; };
  var ctx = null, master = null, audioFailed = false;
  var live = 0;
  var MAX_PARTICLES = 200;
  var COLORS = ['#ff3fa4', '#22e6ff', '#a6ff3a', '#ffd93a', '#ff8a2a', '#9b5cff', '#ffffff'];
  var GOLD = ['#ffcc33', '#fff3a8', '#ffb000', '#ffffff', '#ffe066'];

  function $(id) { return document.getElementById(id); }
  function chill() { return !!settings().chill; }
  function canAnimate(el) { return el && typeof el.animate === 'function'; }

  /* ---------------- audio ---------------- */

  function unlockAudio() {
    if (audioFailed) return;
    try {
      if (!ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) { audioFailed = true; return; }
        ctx = new AC();
        master = ctx.createGain();
        master.connect(ctx.destination);
        applyVolume();
      }
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    } catch (e) { audioFailed = true; ctx = null; }
  }

  function applyVolume() {
    if (!master) return;
    try {
      var s = settings();
      master.gain.value = s.sound ? Math.max(0, Math.min(1, s.volume)) * 0.6 : 0;
    } catch (e) { /* ignore */ }
  }

  function ready() {
    if (!settings().sound || audioFailed) return false;
    if (!ctx) unlockAudio();
    return !!ctx && ctx.state !== 'closed';
  }

  // One enveloped oscillator note.
  function tone(type, f0, f1, start, dur, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    var t = ctx.currentTime + start;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(start, dur, vol, hp) {
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 2000;
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(ctx.currentTime + start);
  }

  var NOTES = [0, 2, 4, 7, 9]; // pentatonic steps so rising combos always sound good
  function comboFreq(combo) {
    var n = Math.min(Math.max(combo, 1) - 1, 24);
    var oct = Math.floor(n / 5), step = NOTES[n % 5];
    return 392 * Math.pow(2, (oct * 12 + step) / 12);
  }

  var sounds = {
    pop: function (combo) {
      var f = comboFreq(combo);
      tone('triangle', f, f * 1.5, 0, 0.12, 0.5);
      tone('sine', f * 2, f * 3, 0.01, 0.09, 0.25);
      noise(0, 0.04, 0.12, 3500);
    },
    gold: function () {
      [1046, 1318, 1568, 2093, 2637].forEach(function (f, i) { tone('sine', f, f, i * 0.05, 0.25, 0.25); tone('triangle', f * 2, f * 2, i * 0.05, 0.12, 0.08); });
    },
    bonk: function () {
      tone('sine', 190, 80, 0, 0.18, 0.4);
      tone('square', 95, 60, 0, 0.08, 0.05);
    },
    nudge: function () { tone('sine', 260, 220, 0, 0.07, 0.15); },
    click: function () { tone('square', 880, 880, 0, 0.03, 0.06); },
    select: function () { tone('triangle', 660, 760, 0, 0.06, 0.18); },
    combo3: function () { [784, 988].forEach(function (f, i) { tone('square', f, f, i * 0.06, 0.1, 0.12); }); },
    combo5: function () { [659, 784, 988, 1318].forEach(function (f, i) { tone('square', f, f, i * 0.05, 0.1, 0.12); }); },
    jingle: function () {
      [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) { tone('square', f, f, i * 0.07, 0.14, 0.12); tone('triangle', f / 2, f / 2, i * 0.07, 0.14, 0.15); });
    },
    mega: function () {
      [523, 659, 784, 1046, 784, 1046, 1318, 1568, 2093].forEach(function (f, i) { tone('square', f, f, i * 0.06, 0.16, 0.12); });
      noise(0.5, 0.4, 0.15, 1500);
    },
    victory: function () {
      var seq = [[523, 0], [659, .12], [784, .24], [1046, .36], [784, .52], [1046, .64], [1318, .8]];
      seq.forEach(function (n) { tone('square', n[0], n[0], n[1], 0.2, 0.13); tone('triangle', n[0] / 2, n[0] / 2, n[1], 0.25, 0.18); });
    },
    perfect: function () {
      sounds.victory();
      [1568, 1760, 2093, 2349, 2637, 3136].forEach(function (f, i) { tone('sine', f, f, 1.0 + i * 0.07, 0.3, 0.2); });
      noise(0.95, 0.6, 0.12, 1200);
    },
    rankup: function () {
      [392, 523, 659, 784, 1046].forEach(function (f, i) { tone('sawtooth', f, f * 1.01, i * 0.1, 0.25, 0.09); tone('square', f, f, i * 0.1, 0.2, 0.08); });
      tone('triangle', 130, 260, 0.5, 0.6, 0.3);
    },
    hype: function () { tone('sawtooth', 220, 880, 0, 0.35, 0.12); tone('square', 330, 1320, 0.05, 0.3, 0.06); },
    bossHit: function () { tone('square', 140, 70, 0, 0.15, 0.2); noise(0, 0.08, 0.2, 600); }
  };

  function play(name, arg) {
    if (!ready() || !sounds[name]) return;
    try { sounds[name](arg); } catch (e) { /* audio errors never break the game */ }
  }

  /* ---------------- particles ---------------- */

  function rect(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }

  function burst(x, y, count, opts) {
    opts = opts || {};
    var layer = $('fx-layer');
    if (!layer || !canAnimate(layer)) return;
    if (chill()) count = Math.ceil(count / 5);
    var colors = opts.colors || COLORS;
    for (var i = 0; i < count; i++) {
      if (live >= MAX_PARTICLES) return;
      var p = document.createElement('div');
      p.className = 'particle';
      var size = (opts.size || 9) * (0.6 + Math.random() * 0.8);
      p.style.width = p.style.height = size.toFixed(1) + 'px';
      p.style.background = colors[(Math.random() * colors.length) | 0];
      if (Math.random() < 0.3) p.style.borderRadius = '50%';
      var ang = Math.random() * Math.PI * 2;
      var spd = (opts.speed || 140) * (0.4 + Math.random());
      var dx = Math.cos(ang) * spd, dy = Math.sin(ang) * spd - (opts.lift || 60);
      var rot = (Math.random() * 720 - 360) | 0;
      var dur = (opts.dur || 700) * (0.7 + Math.random() * 0.6);
      layer.appendChild(p);
      live++;
      var a = p.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) rotate(' + rot / 2 + 'deg) scale(1)', opacity: 1, offset: 0.6 },
        { transform: 'translate(' + (x + dx * 1.2) + 'px,' + (y + dy + 120) + 'px) rotate(' + rot + 'deg) scale(.4)', opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(.2,.7,.4,1)' });
      a.onfinish = a.oncancel = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); live--; }; })(p);
    }
  }

  function confetti(count, colors) {
    var layer = $('fx-layer');
    if (!layer || !canAnimate(layer)) return;
    if (chill()) count = Math.ceil(count / 6);
    var W = root.innerWidth, H = root.innerHeight;
    colors = colors || COLORS;
    for (var i = 0; i < count; i++) {
      if (live >= MAX_PARTICLES) return;
      var p = document.createElement('div');
      p.className = 'particle';
      p.style.width = (6 + Math.random() * 8).toFixed(1) + 'px';
      p.style.height = (8 + Math.random() * 10).toFixed(1) + 'px';
      p.style.background = colors[(Math.random() * colors.length) | 0];
      var x = Math.random() * W, drift = (Math.random() - 0.5) * 260;
      var dur = 1600 + Math.random() * 1600, delay = Math.random() * 500;
      var rot = (Math.random() * 1080 - 540) | 0;
      layer.appendChild(p);
      live++;
      var a = p.animate([
        { transform: 'translate(' + x + 'px,-30px) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (x + drift) + 'px,' + (H + 40) + 'px) rotate(' + rot + 'deg)', opacity: 0.9 }
      ], { duration: dur, delay: delay, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'backwards' });
      a.onfinish = a.oncancel = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); live--; }; })(p);
    }
  }

  function flyText(x, y, text, cls) {
    var layer = $('fx-layer');
    if (!layer || !canAnimate(layer)) return;
    var t = document.createElement('div');
    t.className = 'xp-fly' + (cls ? ' ' + cls : '');
    t.textContent = text;
    layer.appendChild(t);
    var a = t.animate([
      { transform: 'translate(' + (x - 30) + 'px,' + (y - 10) + 'px) scale(.6)', opacity: 0 },
      { transform: 'translate(' + (x - 30) + 'px,' + (y - 40) + 'px) scale(1.25)', opacity: 1, offset: 0.2 },
      { transform: 'translate(' + (x - 30) + 'px,' + (y - 110) + 'px) scale(1)', opacity: 0 }
    ], { duration: 900, easing: 'ease-out' });
    a.onfinish = a.oncancel = function () { if (t.parentNode) t.parentNode.removeChild(t); };
  }

  var lastPopup = null;
  function popup(text, cls) {
    var layer = $('popup-layer');
    if (!layer) return;
    if (lastPopup && lastPopup.parentNode) lastPopup.parentNode.removeChild(lastPopup);
    var p = document.createElement('div');
    p.className = 'popup' + (cls ? ' ' + cls : '');
    p.textContent = text;
    layer.appendChild(p);
    lastPopup = p;
    var tilt = (Math.random() * 10 - 5).toFixed(1);
    if (!canAnimate(p)) { setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 900); return; }
    var frames = chill()
      ? [{ transform: 'translate(-50%,-50%)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: 0.15 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-50%)', opacity: 0 }]
      : [
        { transform: 'translate(-50%,-50%) scale(.2) rotate(' + (-tilt * 3) + 'deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.25) rotate(' + tilt + 'deg)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(' + tilt + 'deg)', opacity: 1, offset: 0.3 },
        { transform: 'translate(-50%,-50%) scale(1.05) rotate(' + tilt + 'deg)', opacity: 1, offset: 0.75 },
        { transform: 'translate(-50%,-60%) scale(.9) rotate(' + tilt + 'deg)', opacity: 0 }
      ];
    var a = p.animate(frames, { duration: cls && cls.indexOf('huge') >= 0 ? 1500 : 1050, easing: 'ease-out' });
    a.onfinish = a.oncancel = function () { if (p.parentNode) p.parentNode.removeChild(p); };
  }

  /* ---------------- screen effects ---------------- */

  var shakeTimer = null;
  function shake(size) {
    if (chill()) return;
    var app = $('app');
    if (!app) return;
    app.classList.remove('shake-s', 'shake-m', 'shake-l');
    void app.offsetWidth;
    app.classList.add('shake-' + (size || 's'));
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(function () { app.classList.remove('shake-s', 'shake-m', 'shake-l'); }, 600);
  }

  var glowTimer = null;
  function edgeGlow(ms) {
    if (chill()) return;
    var g = $('edge-glow');
    if (!g) return;
    g.classList.add('on');
    clearTimeout(glowTimer);
    glowTimer = setTimeout(function () { g.classList.remove('on'); }, ms || 1100);
  }

  var hue = 0;
  function shiftHue(deg) {
    if (deg === null) hue = 0; else hue = (hue + (deg || 60)) % 360;
    document.documentElement.style.setProperty('--hue', hue + 'deg');
  }

  function setRainbow(on) {
    document.body.classList.toggle('rainbow', !!on && !chill());
  }

  function squash(el) {
    if (!el) return;
    el.classList.remove('squash'); void el.offsetWidth; el.classList.add('squash');
  }

  /* ---------------- composite events ---------------- */

  var LINES = ['SHEEEESH', 'BRAIN = HUGE', 'W RIZZ-ABULARY', 'NEURONS ACTIVATED', 'CERTIFIED YAPPER', 'DICTIONARY DEMON', 'TOO EASY', 'LOCKED IN',
    'BIG BRAIN ENERGY', 'GALAXY BRAIN', 'VOCAB GOD', 'PURE GENIUS', 'ON FIRE', 'UNSTOPPABLE', 'SAT WHO?', 'MAIN CHARACTER', 'BUILT DIFFERENT', 'NO NOTES', 'COOKING'];
  var lastLine = '';
  function line() {
    var l;
    do { l = LINES[(Math.random() * LINES.length) | 0]; } while (l === lastLine && LINES.length > 1);
    lastLine = l;
    return l;
  }

  function correct(slotEl, combo, xp, golden) {
    var r = rect(slotEl);
    play('pop', combo);
    if (golden) {
      play('gold');
      burst(r.x, r.y, 60, { colors: GOLD, speed: 220, size: 11 });
      flyText(r.x, r.y, '+' + xp + ' XP', 'gold');
      popup('GOLDEN WORD x5', 'gold small');
    } else {
      burst(r.x, r.y, combo >= 5 ? 34 : 18, { speed: combo >= 5 ? 200 : 140 });
      flyText(r.x, r.y, '+' + xp + ' XP');
    }
    squash(slotEl.querySelector('.placed') || slotEl);
    milestone(combo, golden);
  }

  function milestone(combo, golden) {
    if (combo >= 20 && combo % 5 === 0) {
      play('mega');
      confetti(150);
      edgeGlow(1600);
      shake('l');
      shiftHue(90);
      popup(combo + ' COMBO!! ' + line(), 'huge');
      return;
    }
    if (combo === 15) { play('jingle'); setRainbow(true); confetti(90); edgeGlow(1300); shake('m'); popup('RAINBOW MODE: ' + line()); return; }
    if (combo === 10) { play('jingle'); confetti(130); edgeGlow(1300); shake('m'); shiftHue(70); popup('10 COMBO! ' + line()); return; }
    if (combo === 5) { play('combo5'); shiftHue(60); shake('s'); if (!golden) popup(line()); return; }
    if (combo === 3) { play('combo3'); shake('s'); if (!golden) popup(line(), 'small'); return; }
    if (combo > 5 && combo % 5 === 0) { shiftHue(40); }
  }

  function wrong(chipEl) {
    play('bonk');
    if (chipEl) { chipEl.classList.remove('shake'); void chipEl.offsetWidth; chipEl.classList.add('shake'); }
  }

  function comboBreak() { setRainbow(false); }

  function celebrate(perfect) {
    if (perfect) {
      play('perfect');
      confetti(180);
      setTimeout(function () { confetti(120, GOLD); }, 700);
      edgeGlow(2000);
      shake('l');
      popup('PERFECT!!', 'huge gold');
    } else {
      play('victory');
      confetti(120);
      edgeGlow(1200);
    }
  }

  function rankUp(name) {
    play('rankup');
    var back = document.createElement('div');
    back.className = 'rankup-back';
    back.innerHTML = '<div class="rankup"><div class="r1">RANK UP</div><div class="r2"></div></div>';
    back.querySelector('.r2').textContent = name;
    document.body.appendChild(back);
    confetti(140);
    edgeGlow(1800);
    shake('m');
    if (canAnimate(back)) {
      back.querySelector('.rankup').animate([
        { transform: 'scale(.2) rotate(-10deg)', opacity: 0 },
        { transform: 'scale(1.15) rotate(3deg)', opacity: 1, offset: 0.2 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.35 },
        { transform: 'scale(1)', opacity: 1, offset: 0.85 },
        { transform: 'scale(.9)', opacity: 0 }
      ], { duration: 2400, easing: 'ease-out' });
      var a = back.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 2400 });
      a.onfinish = a.oncancel = function () { if (back.parentNode) back.parentNode.removeChild(back); };
    } else {
      setTimeout(function () { if (back.parentNode) back.parentNode.removeChild(back); }, 2400);
    }
  }

  function burstAt(el, count, colors) { var r = rect(el); burst(r.x, r.y, count, { colors: colors, speed: 220 }); }

  // Remove text overlays when the screen changes, so nothing lingers over new text.
  function clearOverlays() {
    var pl = $('popup-layer'); if (pl) pl.innerHTML = '';
    var rb = document.querySelectorAll('.rankup-back');
    for (var i = 0; i < rb.length; i++) rb[i].parentNode.removeChild(rb[i]);
  }

  root.FX = {
    clearOverlays: clearOverlays,
    init: function (getter) { settings = getter; },
    unlockAudio: unlockAudio, applyVolume: applyVolume, play: play,
    burst: burst, burstAt: burstAt, confetti: confetti, flyText: flyText, popup: popup,
    shake: shake, edgeGlow: edgeGlow, shiftHue: shiftHue, setRainbow: setRainbow, squash: squash,
    correct: correct, wrong: wrong, comboBreak: comboBreak, celebrate: celebrate, rankUp: rankUp,
    line: line, GOLD: GOLD
  };
})(window);
