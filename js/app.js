/* Screens and input. */
(function () {
  'use strict';

  var L = window.DVLogic;
  var dict = L.buildDict(WORDS, NOTES);
  var ALL = L.allUniqueWords(LISTS);
  var NUM = LISTS.length;

  /* ---------------- storage ---------------- */

  var storage = null;
  try { storage = window.localStorage; } catch (e) { storage = null; }
  var memStore = {};
  if (!storage) storage = { getItem: function (k) { return memStore[k] || null; }, setItem: function () { throw new Error('blocked'); } };

  var loaded = L.loadState(storage);
  var state = loaded.state;
  var storageOk = loaded.ok;
  if (loaded.fresh) {
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.settings.chill = true; } catch (e) { /* ignore */ }
  }

  function save() {
    var ok = L.saveState(storage, state);
    if (!ok) storageOk = false;
    $('storage-msg').hidden = storageOk;
  }

  FX.init(function () { return state.settings; });

  /* ---------------- tiny DOM helpers ---------------- */

  function $(id) { return document.getElementById(id); }
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }
  function say(msg) { var s = $('sr-live'); s.textContent = ''; setTimeout(function () { s.textContent = msg; }, 30); }
  function fmtTime(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  var app = $('app');
  var screen = 'home';
  var run = null;
  var hideDefs = false;

  function setScreen(name, title) {
    screen = name;
    closeModal();
    FX.setRainbow(false);
    FX.clearOverlays();
    app.innerHTML = '';
    $('top-title').textContent = title || 'DOPAMINE VOCAB';
    $('home-btn').hidden = name === 'home';
    window.scrollTo(0, 0);
  }

  /* ---------------- top bar ---------------- */

  function refreshMute() {
    var b = $('mute-btn');
    b.textContent = state.settings.sound ? '♪' : '×';
    b.classList.toggle('off', !state.settings.sound);
    b.setAttribute('aria-pressed', state.settings.sound ? 'false' : 'true');
    b.title = state.settings.sound ? 'Sound is on (click to mute)' : 'Sound is off (click to unmute)';
    document.body.classList.toggle('chill', !!state.settings.chill);
  }
  $('mute-btn').addEventListener('click', function () {
    state.settings.sound = !state.settings.sound;
    save(); refreshMute(); FX.applyVolume();
    FX.play('click');
  });
  $('gear-btn').addEventListener('click', openSettings);
  $('home-btn').addEventListener('click', function () { leaveTo(showHome); });

  function leaveTo(fn) {
    if ((screen === 'play' || screen === 'interstitial') && run && !run.finished) {
      confirmBox('Leave this round?', 'The board resets if you leave. Your XP and miss memory are kept.', 'LEAVE', 'KEEP PLAYING', function () { run = null; fn(); });
    } else fn();
  }

  document.addEventListener('pointerdown', FX.unlockAudio, true);
  document.addEventListener('keydown', FX.unlockAudio, true);

  /* ---------------- modal ---------------- */

  var modalReturn = null;
  function openModal(content, onClose) {
    closeModal();
    modalReturn = document.activeElement;
    var back = h('div', { class: 'modal-back', role: 'dialog', 'aria-modal': 'true' });
    var box = h('div', { class: 'modal' }, content);
    back.appendChild(box);
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
    back._onClose = onClose;
    $('modal-root').appendChild(back);
    var f = box.querySelector('[data-autofocus]') || box.querySelector('button, input, textarea');
    if (f) f.focus();
  }
  function closeModal() {
    var root = $('modal-root');
    var back = root.firstChild;
    if (!back) return;
    root.innerHTML = '';
    if (back._onClose) back._onClose();
    if (modalReturn && modalReturn.focus && document.body.contains(modalReturn)) modalReturn.focus({ preventScroll: true });
    modalReturn = null;
  }
  function modalOpen() { return !!$('modal-root').firstChild; }

  function confirmBox(title, text, yesLabel, noLabel, onYes, danger) {
    openModal([
      h('h2', { text: title }),
      h('p', { text: text }),
      h('div', { class: 'btn-row' }, [
        h('button', { class: 'btn dark', type: 'button', 'data-autofocus': true, text: noLabel, onclick: closeModal }),
        h('button', { class: 'btn ' + (danger ? 'red' : 'pink'), type: 'button', text: yesLabel, onclick: function () { closeModal(); onYes(); } })
      ])
    ]);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modalOpen()) { closeModal(); e.preventDefault(); return; }
      if (screen === 'play' && run && run.selected) { deselect(); e.preventDefault(); }
    }
  });

  /* ---------------- settings ---------------- */

  function toggleRow(label, desc, get, set) {
    var btn = h('button', { class: 'toggle', type: 'button', 'aria-pressed': String(!!get()) }, [h('span', { class: 'sw' }), h('span', { text: get() ? 'ON' : 'OFF' })]);
    btn.addEventListener('click', function () {
      set(!get());
      btn.setAttribute('aria-pressed', String(!!get()));
      btn.lastChild.textContent = get() ? 'ON' : 'OFF';
    });
    return h('div', { class: 'set-row' }, [h('span', { class: 'lab' }, [label, desc ? h('span', { class: 'desc', text: desc }) : null]), btn]);
  }

  function openSettings() {
    var s = state.settings;
    var vol = h('input', { type: 'range', min: '0', max: '100', value: String(Math.round(s.volume * 100)), 'aria-label': 'Volume' });
    vol.addEventListener('input', function () { s.volume = Number(vol.value) / 100; FX.applyVolume(); });
    vol.addEventListener('change', function () { save(); FX.play('pop', 3); });

    var codeBox = h('textarea', { readonly: true, 'aria-label': 'Your progress code', hidden: true });
    var copyMsg = h('div', { class: 'msg-ok' });
    var copyBtn = h('button', { class: 'btn cyan small', type: 'button', text: 'COPY PROGRESS CODE' });
    copyBtn.addEventListener('click', function () {
      var code = L.exportCode(state);
      codeBox.hidden = false;
      codeBox.value = code;
      codeBox.focus(); codeBox.select();
      var done = function () { copyMsg.className = 'msg-ok'; copyMsg.textContent = 'Copied! Paste it somewhere safe (email it to yourself).'; };
      var manual = function () {
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        if (ok) done(); else { copyMsg.className = 'msg-ok'; copyMsg.textContent = 'Code is selected: press Ctrl+C to copy it.'; }
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, manual);
        else manual();
      } catch (e) { manual(); }
    });

    var loadBox = h('textarea', { 'aria-label': 'Paste a progress code', placeholder: 'Paste a progress code here' });
    var loadMsg = h('div', { class: 'msg-ok' });
    var loadBtn = h('button', { class: 'btn small', type: 'button', text: 'LOAD PROGRESS CODE' });
    loadBtn.addEventListener('click', function () {
      var res = L.importCode(loadBox.value);
      if (!res.ok) { loadMsg.className = 'msg-bad'; loadMsg.textContent = res.error + ' Your current progress was not changed.'; FX.play('bonk'); return; }
      state = res.state;
      FX.init(function () { return state.settings; });
      save(); refreshMute(); FX.applyVolume();
      loadMsg.className = 'msg-ok'; loadMsg.textContent = 'Progress loaded!';
      FX.play('jingle');
      setTimeout(function () { closeModal(); run = null; showHome(); }, 700);
    });

    var resetBtn = h('button', { class: 'btn red small', type: 'button', text: 'RESET PROGRESS' });
    resetBtn.addEventListener('click', function () {
      confirmBox('Reset everything?', 'This wipes your XP, completed lists, crowns and miss memory on this computer. Settings are kept. This cannot be undone.', 'RESET', 'CANCEL', function () {
        var keep = state.settings;
        state = L.defaultState();
        state.settings = keep;
        save(); run = null; showHome();
      }, true);
    });

    openModal([
      h('h2', { text: 'SETTINGS' }),
      toggleRow('Sound', null, function () { return s.sound; }, function (v) { s.sound = v; save(); refreshMute(); FX.applyVolume(); }),
      h('div', { class: 'set-row' }, [h('span', { class: 'lab', text: 'Volume' }), vol]),
      toggleRow('Chill mode', 'Turns off screen shake, glows and most particles.', function () { return s.chill; }, function (v) { s.chill = v; save(); refreshMute(); FX.setRainbow(false); }),
      toggleRow('Unlock all lists', 'Study in any order. Lists are not marked complete.', function () { return s.unlockAll; }, function (v) { s.unlockAll = v; save(); }),
      h('div', { class: 'set-row' }, [h('span', { class: 'lab' }, ['Move progress', h('span', { class: 'desc', text: 'Saves stay on this computer. Copy a code here, then load it on another computer.' })])]),
      h('div', { style: 'padding:10px 0' }, [copyBtn, copyMsg, codeBox]),
      h('div', { style: 'padding:10px 0; border-bottom:1px solid #333760' }, [loadBox, h('div', { style: 'margin-top:8px' }, loadBtn), loadMsg]),
      h('div', { class: 'set-row' }, [h('span', { class: 'lab', text: 'Start over' }), resetBtn]),
      h('div', { class: 'btn-row' }, [h('button', { class: 'btn', type: 'button', 'data-autofocus': true, text: 'DONE', onclick: closeModal })])
    ], function () { if (screen === 'home') showHome(true); });
  }

  /* ---------------- pixel decorations ---------------- */

  function crownEl(px) { return DVPics.render('__crown', px || 3); }

  /* ---------------- HOME ---------------- */

  function rankBlock() {
    var rk = L.rankFor(state.xp);
    var pct = Math.round(rk.progress * 100);
    return h('div', { class: 'stats-card' }, [
      h('div', { class: 'rank-sub' }, [h('span', { text: 'RANK' }), h('span', { text: L.wordsMastered(state) + ' / ' + ALL.length + ' words mastered' })]),
      h('div', { class: 'rank-name', text: rk.name }),
      h('div', { class: 'xpbar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('div', { style: 'width:' + pct + '%' })),
      h('div', { class: 'rank-sub' }, [
        h('span', { text: state.xp + ' XP' }),
        h('span', { text: rk.next ? (rk.next - state.xp) + ' XP to ' + rk.nextName : 'MAX RANK' })
      ])
    ]);
  }

  function showHome(keepScroll) {
    var y = window.scrollY;
    setScreen('home');
    run = null;
    var next = L.nextToPlay(state, NUM);
    var bossOpen = L.isBossOpen(state, NUM);
    var mainBtn;
    if (next === 'boss') {
      mainBtn = h('button', { class: 'btn big pink pulse', type: 'button', text: state.boss.defeated ? 'FIGHT THE BOSS AGAIN' : 'FIGHT THE FINAL BOSS', onclick: showBoss });
    } else if (next === -1) {
      // Only possible if a list was skipped via unlock-all, then turned off.
      var first = 0; while (state.completed[first]) first++;
      mainBtn = h('button', { class: 'btn big pulse', type: 'button', text: 'PLAY LIST ' + (first + 1), onclick: function () { showLearn(first); } });
    } else {
      mainBtn = h('button', { class: 'btn big pulse', type: 'button', text: (next === 0 && !state.completed[0] && state.xp === 0 ? 'START LIST 1' : 'PLAY LIST ' + (next + 1)), onclick: function () { showLearn(next); } });
    }

    var tiles = [];
    for (var i = 0; i < NUM; i++) (function (i) {
      var open = L.isListOpen(state, i), done = !!state.completed[i], crown = !!state.crowns[i];
      var cls = 'tile ' + (done ? 'done' : open ? 'open' : 'locked') + (i === next ? ' next' : '');
      var stateTxt = done ? (crown ? 'perfect' : 'complete') : open ? (i === next ? 'play next' : 'open') : 'locked';
      var t = h('button', { class: cls, type: 'button', disabled: !open, 'aria-label': 'List ' + (i + 1) + ', ' + LISTS[i].length + ' words, ' + stateTxt },
        [h('div', { class: 'num', text: String(i + 1) }), h('div', { class: 'lbl', text: LISTS[i].length + ' words' }), h('div', { class: 'state', text: stateTxt })]);
      if (crown) { var c = crownEl(4); c.classList.add('crown'); t.appendChild(c); }
      if (open) t.addEventListener('click', function () { showLearn(i); });
      tiles.push(t);
    })(i);
    var bossDone = state.boss.defeated;
    var bossTxt = bossDone ? 'defeated' : bossOpen ? (state.boss.wavesDone ? 'wave ' + (state.boss.wavesDone + 1) + ' of ' + L.bossWaveCount(ALL) : 'all ' + ALL.length + ' words') : 'finish list 10';
    var bossTile = h('button', { class: 'tile boss ' + (bossDone ? 'done' : bossOpen ? 'open' : 'locked'), type: 'button', disabled: !bossOpen, 'aria-label': 'Final Boss, ' + bossTxt }, [
      DVPics.render('__boss', bossOpen ? 5 : 4),
      h('div', null, [h('div', { class: 'num', text: 'FINAL BOSS' }), h('div', { class: 'state', text: bossTxt })])
    ]);
    if (bossOpen) bossTile.addEventListener('click', showBoss);
    tiles.push(bossTile);

    app.appendChild(h('div', { class: 'home' }, [
      h('div', { class: 'home-head' }, [h('h1', { class: 'logo', html: 'DOPAMINE<br>VOCAB' }), rankBlock()]),
      h('div', { class: 'play-next' }, [mainBtn, h('div', { class: 'hint', text: 'Study the cards, then match words to definitions. Missed words come back until you own them.' })]),
      h('div', { class: 'map' }, tiles),
      h('div', { class: 'foot-note', text: 'Progress saves automatically on this computer. Use Settings to move it to another one.' })
    ]));
    if (keepScroll) window.scrollTo(0, y); else mainBtn.focus({ preventScroll: true });
  }

  /* ---------------- LEARN ---------------- */

  function card(w, extraTag) {
    var d = dict[w];
    var picWrap = h('div', { class: 'pic-wrap' }, DVPics.render(w, 9));
    var c = h('div', { class: 'card' }, [
      picWrap,
      extraTag ? h('span', { class: 'old-tag', text: extraTag }) : null,
      h('div', { class: 'word', text: d.word }),
      h('div', { class: 'def reveal', text: d.def }),
      h('div', { class: 'trick reveal' }, [h('b', { text: 'Trick: ' }), d.trick]),
      d.note ? h('div', { class: 'note reveal', text: 'Note: ' + d.note }) : null,
      h('span', { class: 'tap-hint', text: 'Click to reveal' })
    ]);
    function flip() { if (hideDefs) { c.classList.toggle('shown'); FX.play('select'); } }
    c.addEventListener('click', flip);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    return c;
  }

  function showLearn(li) {
    setScreen('learn', 'LIST ' + (li + 1) + ': STUDY');
    var words = LISTS[li];
    learnScreen('LIST ' + (li + 1), words.length + ' words' + (li > 0 ? '. The matching round also mixes in 10 older words.' : '.'), words, 'START MATCHING', function () { startList(li); });
  }

  function learnScreen(title, sub, words, goLabel, onGo) {
    var cardsEl = h('div', { class: 'cards' + (hideDefs ? ' hide-defs' : '') }, words.map(function (w) { return card(w); }));
    function applyTabs() { Array.prototype.forEach.call(cardsEl.children, function (c) { if (hideDefs) { c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button'); } else { c.removeAttribute('tabindex'); c.removeAttribute('role'); } }); }
    applyTabs();
    var tog = h('button', { class: 'toggle', type: 'button', 'aria-pressed': String(hideDefs) }, [h('span', { class: 'sw' }), h('span', { text: 'Hide definitions' })]);
    tog.addEventListener('click', function () {
      hideDefs = !hideDefs;
      tog.setAttribute('aria-pressed', String(hideDefs));
      cardsEl.classList.toggle('hide-defs', hideDefs);
      Array.prototype.forEach.call(cardsEl.children, function (c) { c.classList.remove('shown'); });
      applyTabs();
      FX.play('click');
    });
    var go = h('button', { class: 'btn big pulse', type: 'button', text: goLabel, onclick: onGo });
    app.appendChild(h('div', { class: 'learn' }, [
      h('div', { class: 'screen-head' }, [h('div', null, [h('h2', { text: title }), h('div', { class: 'sub', style: 'margin:4px 0 0', text: sub })]), tog]),
      cardsEl,
      h('div', { class: 'sticky-go' }, go)
    ]));
    go.focus({ preventScroll: true });
  }

  /* ---------------- PLAY ---------------- */

  function newRun(kind, li, mainWords) {
    return {
      kind: kind, li: li, mainWords: mainWords,
      combo: 0, bestCombo: 0, xpEarned: 0, correct: 0, wrong: 0,
      t0: Date.now(), everMissed: {}, mainMissed: false, redeemNum: 0,
      round: null, selected: null, finished: false, bossHits: 0, startRank: L.rankFor(state.xp).index
    };
  }

  function startList(li) {
    var words = L.buildListRound(LISTS, li, state);
    L.markSeen(state, words); save();
    run = newRun('list', li, words);
    startRound(L.createRound(words, 'main'));
  }

  function roundTitle() {
    if (run.kind === 'boss') return 'BOSS WAVE ' + (state.boss.wavesDone + 1) + (run.round.kind === 'redeem' ? ': RUN IT BACK' : '');
    return 'LIST ' + (run.li + 1) + (run.round.kind === 'redeem' ? ': RUN IT BACK' + (run.redeemNum > 1 ? ' #' + run.redeemNum : '') : ': MATCH');
  }

  var ui = {};

  function startRound(round) {
    run.round = round;
    run.selected = null;
    setScreen('play', roundTitle());
    ui.bank = h('div', { class: 'bank', role: 'group', 'aria-label': 'Word bank' });
    ui.prog = h('span', { class: 'progress-pill' });
    ui.combo = h('span', { class: 'combo' });
    ui.xp = h('span', { class: 'xp-pill' });
    var label = h('span', { class: 'round-label' + (round.kind === 'redeem' ? ' redeem' : ''), text: round.kind === 'redeem' ? 'RUN IT BACK' : (run.kind === 'boss' ? 'BOSS WAVE' : 'MATCH THEM') });
    var head = h('div', { class: 'bank-head' }, [label, ui.prog, ui.combo, h('span', { class: 'spacer' }), ui.xp]);
    var bankWrap = h('div', { class: 'bank-wrap' });
    if (run.kind === 'boss') {
      ui.hp = h('div');
      ui.hpTxt = h('span', { class: 'hp-txt' });
      ui.bossMini = DVPics.render('__boss', 3); ui.bossMini.classList.add('boss-mini');
      bankWrap.appendChild(h('div', { class: 'boss-bar' }, [ui.bossMini, h('div', { class: 'hp' }, ui.hp), ui.hpTxt]));
    }
    bankWrap.appendChild(head);
    bankWrap.appendChild(ui.bank);

    round.bank.forEach(function (w) {
      var chip = h('button', { class: 'chip', type: 'button', 'data-word': w, 'aria-pressed': 'false', text: w });
      chip.addEventListener('click', function () { onChip(w, chip); });
      ui.bank.appendChild(chip);
    });

    ui.defs = h('div', { class: 'defs', role: 'group', 'aria-label': 'Definitions' });
    ui.rows = {};
    round.defs.forEach(function (w) {
      var slot = h('span', { class: 'slot', text: 'drop here' });
      var row = h('button', { class: 'def-row', type: 'button', 'data-word': w, 'aria-label': 'Definition: ' + dict[w].def + '. Empty slot.' }, [slot, h('span', { class: 'dtext', text: dict[w].def })]);
      row.addEventListener('click', function () { onRow(w, row); });
      ui.rows[w] = row;
      ui.defs.appendChild(row);
    });

    app.appendChild(h('div', { class: 'play' }, [bankWrap, ui.defs]));
    if (run.combo >= 15) FX.setRainbow(true);
    updateHud();
    var first = ui.bank.querySelector('.chip');
    if (first) first.focus({ preventScroll: true });
  }

  function updateHud() {
    var r = run.round;
    ui.prog.textContent = r.matchedCount + ' / ' + r.words.length;
    ui.combo.textContent = run.combo >= 2 ? 'COMBO x' + run.combo : 'COMBO -';
    ui.combo.className = 'combo' + (run.combo >= 10 ? ' fire' : run.combo >= 5 ? ' hot' : '');
    ui.xp.textContent = '+' + run.xpEarned + ' XP';
    if (run.kind === 'boss') {
      var left = ALL.length - state.boss.done.length - run.bossHits;
      ui.hp.style.width = (100 * left / ALL.length) + '%';
      ui.hpTxt.textContent = 'BOSS HP ' + left + ' / ' + ALL.length;
    }
  }

  function chipEl(w) { return ui.bank.querySelector('.chip[data-word="' + w + '"]'); }

  function setArmed(on) {
    Array.prototype.forEach.call(ui.defs.children, function (r) { r.classList.toggle('armed', on && !r.classList.contains('locked')); });
  }

  function deselect() {
    if (!run.selected) return;
    var c = chipEl(run.selected);
    if (c) { c.classList.remove('sel'); c.setAttribute('aria-pressed', 'false'); }
    run.selected = null;
    setArmed(false);
  }

  function onChip(w, chip) {
    if (run.selected === w) { deselect(); FX.play('click'); return; }
    deselect();
    run.selected = w;
    chip.classList.add('sel');
    chip.setAttribute('aria-pressed', 'true');
    setArmed(true);
    FX.play('select');
    say(w + ' selected. Now choose its definition.');
  }

  function onRow(target, row) {
    var r = run.round;
    if (r.matched[target]) return;
    if (!run.selected) {
      ui.bank.classList.remove('nudge'); void ui.bank.offsetWidth; ui.bank.classList.add('nudge');
      FX.play('nudge');
      say('Pick a word from the bank first.');
      return;
    }
    var placed = run.selected;
    var res = L.attempt(r, placed, target);
    if (res.result === 'invalid') return;
    var chip = chipEl(placed);
    if (res.result === 'correct') onCorrect(placed, row, chip, res);
    else onWrong(placed, target, row, chip, res);
  }

  function onCorrect(w, row, chip, res) {
    var r = run.round;
    run.selected = null;
    setArmed(false);
    if (chip) chip.parentNode.removeChild(chip);
    run.combo++;
    if (run.combo > run.bestCombo) run.bestCombo = run.combo;
    run.correct++;
    var golden = Math.random() < 1 / 12;
    var xp = L.matchXp(run.combo, golden);
    state.xp += xp;
    run.xpEarned += xp;
    if (r.kind === 'main' && res.clean) L.cleanCorrect(state, w); else L.markOk(state, w);
    if (run.kind === 'boss' && r.kind === 'main') run.bossHits++;
    save();

    var slot = row.querySelector('.slot');
    slot.innerHTML = '';
    slot.appendChild(h('span', { class: 'placed', text: w }));
    row.classList.add('locked');
    if (golden) row.classList.add('gold');
    row.setAttribute('aria-disabled', 'true');
    row.setAttribute('aria-label', 'Matched: ' + w + ', ' + dict[w].def);
    FX.correct(slot, run.combo, xp, golden);
    if (run.kind === 'boss' && ui.bossMini) { ui.bossMini.classList.remove('hit'); void ui.bossMini.offsetWidth; ui.bossMini.classList.add('hit'); FX.play('bossHit'); }
    // A rank-up during play is shown on the victory screen, so nothing covers the definitions.
    updateHud();
    say('Correct! ' + w + '.');

    if (L.roundDone(r)) { setTimeout(roundFinished, 650); return; }
    var next = ui.bank.querySelector('.chip');
    if (next) next.focus({ preventScroll: true });
  }

  function onWrong(placed, target, row, chip, res) {
    run.combo = 0;
    run.wrong++;
    FX.comboBreak();
    res.newMisses.forEach(function (w) { L.addMiss(state, w); run.everMissed[w] = true; });
    if (run.round.kind === 'main') run.mainMissed = true;
    save();
    deselect();
    FX.wrong(chip);
    row.classList.remove('bad'); void row.offsetWidth; row.classList.add('bad');
    updateHud();
    say('Not that one. ' + placed + ' went back to the bank.');
    if (chip) chip.focus({ preventScroll: true });
  }

  function roundFinished() {
    if (!run || screen !== 'play') return;
    var missed = L.missedList(run.round);
    if (!missed.length) { finishRun(); return; }
    run.redeemNum++;
    showRunItBack(missed);
  }

  function showRunItBack(missed) {
    var nextWords = L.buildRedemption(missed, run.mainWords);
    setScreen('interstitial', run.kind === 'boss' ? 'BOSS WAVE' : 'LIST ' + (run.li + 1));
    FX.play('hype');
    var go = h('button', { class: 'btn big pink pulse', type: 'button', text: "LET'S GO", onclick: function () { startRound(L.createRound(nextWords, 'redeem')); } });
    app.appendChild(h('div', { class: 'center-screen' }, [
      h('div', { class: 'big-title redeem wobble', text: run.redeemNum > 1 ? 'RUN IT BACK AGAIN' : 'RUN IT BACK' }),
      h('div', { class: 'sub', text: missed.length + (missed.length === 1 ? ' word is' : ' words are') + ' trying to escape. Lock ' + (missed.length === 1 ? 'it' : 'them') + ' in for good.' }),
      h('div', { class: 'sub', style: 'color:#a9adc9;font-size:16px', text: 'Combo is still alive: ' + (run.combo >= 2 ? 'x' + run.combo : 'start a new one') + '.' }),
      h('div', { class: 'btn-row' }, go)
    ]));
    go.focus();
  }

  /* ---------------- VICTORY ---------------- */

  function finishRun() {
    run.finished = true;
    var perfect = !run.mainMissed;
    var bonus = L.XP_LIST + (perfect ? L.XP_PERFECT : 0);
    state.xp += bonus;
    run.xpEarned += bonus;
    var bossDefeatedNow = false;
    if (run.kind === 'list') {
      state.completed[run.li] = true;
      if (perfect) state.crowns[run.li] = true;
    } else {
      state.boss.done = L.uniq(state.boss.done.concat(run.mainWords));
      state.boss.wavesDone++;
      if (!L.bossRemaining(state, ALL).length) { state.boss.defeated = true; bossDefeatedNow = true; }
    }
    save();
    var newRank = L.rankFor(state.xp);
    showVictory(perfect, bossDefeatedNow);
    FX.celebrate(perfect || bossDefeatedNow);
    if (newRank.index > run.startRank) setTimeout(function () { if (screen === 'victory') FX.rankUp(newRank.name); }, 1300);
  }

  function countUp(el, to, ms) {
    var t0 = performance.now();
    function step(t) {
      var p = Math.min(1, (t - t0) / ms);
      el.textContent = '+' + Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1 && document.body.contains(el)) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function showVictory(perfect, bossDefeated) {
    var isBoss = run.kind === 'boss';
    var title = isBoss ? (bossDefeated ? 'BOSS DEFEATED' : 'WAVE ' + state.boss.wavesDone + ' CLEARED') : 'LIST ' + (run.li + 1) + ' CLEARED';
    setScreen('victory', isBoss ? 'FINAL BOSS' : 'LIST ' + (run.li + 1));
    var acc = run.correct + run.wrong ? Math.round(100 * run.correct / (run.correct + run.wrong)) : 100;
    var xpV = h('div', { class: 'v', text: '+0' });

    var nextLabel, nextFn;
    if (isBoss) {
      if (bossDefeated) { nextLabel = 'HOME'; nextFn = showHome; }
      else { nextLabel = 'NEXT WAVE'; nextFn = showBoss; }
    } else if (run.li + 1 < NUM) {
      var ni = run.li + 1;
      nextLabel = 'NEXT LIST'; nextFn = function () { showLearn(ni); };
    } else { nextLabel = 'FIGHT THE FINAL BOSS'; nextFn = showBoss; }
    var nextBtn = h('button', { class: 'btn big pulse', type: 'button', text: nextLabel, onclick: nextFn });
    var li = run.li;
    var buttons = [nextBtn];
    if (!isBoss) buttons.push(h('button', { class: 'btn cyan', type: 'button', text: 'REPLAY', onclick: function () { showLearn(li); } }));
    if (!(isBoss && bossDefeated)) buttons.push(h('button', { class: 'btn dark', type: 'button', text: 'HOME', onclick: showHome }));

    var missedWords = run.mainWords.filter(function (w) { return run.everMissed[w]; });
    var review = null;
    if (missedWords.length) {
      review = h('div', { class: 'review' }, [h('h3', { text: 'ONE LAST LOOK' })].concat(missedWords.map(function (w) {
        var d = dict[w];
        return h('div', { class: 'review-item' }, [DVPics.render(w, 5), h('div', null, [h('div', { class: 'w', text: w }), h('div', { class: 'd', text: d.def }), h('div', { class: 't', text: 'Trick: ' + d.trick })])]);
      })));
    }

    app.appendChild(h('div', { class: 'center-screen' }, [
      perfect ? crownEl(9) : null,
      bossDefeated ? DVPics.render('__boss', 8) : null,
      h('div', { class: 'big-title wobble', text: perfect ? 'PERFECT!' : title }),
      h('div', { class: 'sub', text: perfect ? title + ' with zero misses. Crown earned.' : (bossDefeated ? 'All ' + ALL.length + ' words. You are the final form.' : 'Every missed word got locked in. Huge.') }),
      h('div', { class: 'stat-row' }, [
        h('div', { class: 'stat' }, [xpV, h('div', { class: 'k', text: 'XP earned' })]),
        h('div', { class: 'stat' }, [h('div', { class: 'v', text: 'x' + run.bestCombo }), h('div', { class: 'k', text: 'Best combo' })]),
        h('div', { class: 'stat' }, [h('div', { class: 'v', text: acc + '%' }), h('div', { class: 'k', text: 'Accuracy' })]),
        h('div', { class: 'stat' }, [h('div', { class: 'v', text: fmtTime(Date.now() - run.t0) }), h('div', { class: 'k', text: 'Time' })])
      ]),
      h('div', { class: 'btn-row' }, buttons),
      review
    ]));
    countUp(xpV, run.xpEarned, 1200);
    nextBtn.focus();
  }

  /* ---------------- BOSS ---------------- */

  function showBoss() {
    setScreen('boss', 'FINAL BOSS');
    run = null;
    var waves = L.bossWaveCount(ALL);
    if (state.boss.defeated && !L.bossRemaining(state, ALL).length) {
      var again = h('button', { class: 'btn big pink pulse', type: 'button', text: 'FIGHT AGAIN', onclick: function () {
        state.boss = { done: [], wavesDone: 0, defeated: true }; save(); showBoss();
      } });
      app.appendChild(h('div', { class: 'center-screen' }, [
        DVPics.render('__boss', 10),
        h('div', { class: 'big-title', text: 'BOSS DEFEATED' }),
        h('div', { class: 'sub', text: 'You beat all ' + ALL.length + ' words. Fight again to keep them fresh: your most-missed words come first.' }),
        h('div', { class: 'btn-row' }, [again, h('button', { class: 'btn dark', type: 'button', text: 'HOME', onclick: showHome })])
      ]));
      again.focus();
      return;
    }
    var wave = L.bossNextWave(state, ALL);
    var left = L.bossRemaining(state, ALL).length;
    var waveNo = state.boss.wavesDone + 1;
    var fight = h('button', { class: 'btn big pink pulse', type: 'button', text: 'START WAVE ' + waveNo, onclick: function () { startBossWave(wave); } });
    var study = h('button', { class: 'btn cyan', type: 'button', text: 'STUDY THIS WAVE', onclick: function () {
      setScreen('learn', 'BOSS WAVE ' + waveNo + ': STUDY');
      learnScreen('WAVE ' + waveNo + ' OF ' + waves, wave.length + ' words. Your most-missed words come first.', wave, 'START WAVE ' + waveNo, function () { startBossWave(wave); });
    } });
    app.appendChild(h('div', { class: 'center-screen' }, [
      DVPics.render('__boss', 10),
      h('div', { class: 'big-title wobble', text: 'THE FINAL BOSS' }),
      h('div', { class: 'sub', text: 'Every word. ' + waves + ' waves of 12. Each correct match is a hit. Finished waves are saved, so you can come back later.' }),
      h('div', { class: 'boss-bar', style: 'max-width:600px;margin:10px auto' }, [h('div', { class: 'hp' }, h('div', { style: 'width:' + (100 * left / ALL.length) + '%' })), h('span', { class: 'hp-txt', text: 'HP ' + left + ' / ' + ALL.length })]),
      h('div', { class: 'sub', text: 'Wave ' + waveNo + ' of ' + waves }),
      h('div', { class: 'btn-row' }, [fight, study, h('button', { class: 'btn dark', type: 'button', text: 'HOME', onclick: showHome })])
    ]));
    fight.focus();
  }

  function startBossWave(wave) {
    L.markSeen(state, wave); save();
    run = newRun('boss', -1, wave);
    startRound(L.createRound(wave, 'main'));
  }

  /* ---------------- boot ---------------- */

  refreshMute();
  $('storage-msg').hidden = storageOk;
  // Probe that writes actually work (some browsers allow reads but block writes on file://).
  save();

  // Debug/review helper: index.html#gallery shows every picture.
  if (location.hash === '#gallery') {
    setScreen('gallery', 'PICTURES');
    var g = h('div', { class: 'gallery' });
    ALL.concat(['__crown', '__boss']).forEach(function (w) { g.appendChild(h('div', { class: 'g' }, [DVPics.render(w, 8), h('div', { text: w })])); });
    app.appendChild(g);
  } else {
    showHome();
  }

  window.__dv = { getState: function () { return state; }, dict: dict };
})();
