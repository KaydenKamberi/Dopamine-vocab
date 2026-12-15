/* Pure game rules. No DOM. Works as a browser global (DVLogic) and as a Node module. */
(function (root) {
  'use strict';

  var SAVE_KEY = 'dopamineVocab.v1';
  var CODE_PREFIX = 'DVOCAB1-';
  var MAX_MISS = 10;
  var BOSS_WAVE_SIZE = 12;

  var RANKS = [
    [0, 'NPC'],
    [500, 'Yapper in Training'],
    [1500, 'Word Goblin'],
    [3000, 'Syllable Slayer'],
    [5000, 'Dictionary Demon'],
    [7500, 'Vocab Overlord'],
    [10000, 'Final Form']
  ];

  /* ---------- helpers ---------- */

  function shuffle(arr, rng) {
    rng = rng || Math.random;
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Seeded RNG for tests.
  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return (s >>> 0) / 4294967296;
    };
  }

  function uniq(arr) {
    var seen = {}, out = [];
    for (var i = 0; i < arr.length; i++) {
      if (!seen[arr[i]]) { seen[arr[i]] = true; out.push(arr[i]); }
    }
    return out;
  }

  /* ---------- data ---------- */

  function buildDict(WORDS, NOTES) {
    var dict = {};
    for (var i = 0; i < WORDS.length; i++) {
      var r = WORDS[i];
      dict[r[0]] = { word: r[0], def: r[1], trick: r[2], pic: r[3], note: (NOTES && NOTES[r[0]]) || '' };
    }
    return dict;
  }

  function allUniqueWords(LISTS) {
    var all = [];
    for (var i = 0; i < LISTS.length; i++) all = all.concat(LISTS[i]);
    return uniq(all);
  }

  /* ---------- save state ---------- */

  function defaultState() {
    return {
      v: 1,
      completed: {},     // list index -> true
      crowns: {},        // list index -> true (perfect)
      xp: 0,
      words: {},         // word -> { miss: n, seen: n, ok: n }
      seenTick: 0,
      boss: { done: [], wavesDone: 0, defeated: false },
      settings: { sound: true, volume: 0.7, chill: false, unlockAll: false }
    };
  }

  function num(x, def, min, max) {
    x = Number(x);
    if (!isFinite(x)) return def;
    if (min !== undefined && x < min) x = min;
    if (max !== undefined && x > max) x = max;
    return x;
  }

  // Turn anything into a valid state. Unknown fields are dropped, missing ones defaulted.
  function sanitizeState(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;
    var k;
    if (raw.completed && typeof raw.completed === 'object') {
      for (k in raw.completed) if (raw.completed[k] && /^\d+$/.test(k)) s.completed[k] = true;
    }
    if (raw.crowns && typeof raw.crowns === 'object') {
      for (k in raw.crowns) if (raw.crowns[k] && /^\d+$/.test(k)) s.crowns[k] = true;
    }
    s.xp = Math.floor(num(raw.xp, 0, 0, 1e9));
    s.seenTick = Math.floor(num(raw.seenTick, 0, 0, 1e9));
    if (raw.words && typeof raw.words === 'object') {
      for (k in raw.words) {
        var w = raw.words[k];
        if (!w || typeof w !== 'object') continue;
        s.words[k] = {
          miss: Math.floor(num(w.miss, 0, 0, MAX_MISS)),
          seen: Math.floor(num(w.seen, 0, 0, 1e9)),
          ok: Math.floor(num(w.ok, 0, 0, 1e9))
        };
      }
    }
    if (raw.boss && typeof raw.boss === 'object') {
      if (Array.isArray(raw.boss.done)) s.boss.done = uniq(raw.boss.done.filter(function (x) { return typeof x === 'string'; }));
      s.boss.wavesDone = Math.floor(num(raw.boss.wavesDone, 0, 0, 100));
      s.boss.defeated = !!raw.boss.defeated;
    }
    if (raw.settings && typeof raw.settings === 'object') {
      var st = raw.settings;
      if (typeof st.sound === 'boolean') s.settings.sound = st.sound;
      s.settings.volume = num(st.volume, 0.7, 0, 1);
      if (typeof st.chill === 'boolean') s.settings.chill = st.chill;
      if (typeof st.unlockAll === 'boolean') s.settings.unlockAll = st.unlockAll;
    }
    return s;
  }

  function wordRec(state, w) {
    if (!state.words[w]) state.words[w] = { miss: 0, seen: 0, ok: 0 };
    return state.words[w];
  }

  function missWeight(state, w) { return state.words[w] ? state.words[w].miss : 0; }

  function addMiss(state, w) {
    var r = wordRec(state, w);
    r.miss = Math.min(MAX_MISS, r.miss + 2);
  }

  // Correct in a main round with no miss on it this round.
  function cleanCorrect(state, w) {
    var r = wordRec(state, w);
    r.miss = Math.max(0, r.miss - 1);
    r.ok += 1;
  }

  function markOk(state, w) { wordRec(state, w).ok += 1; }

  function markSeen(state, words) {
    state.seenTick += 1;
    for (var i = 0; i < words.length; i++) wordRec(state, words[i]).seen = state.seenTick;
  }

  /* ---------- unlocking ---------- */

  function isListOpen(state, i) {
    if (i === 0) return true;
    if (state.settings.unlockAll) return true;
    return !!state.completed[i - 1];
  }

  function isBossOpen(state, numLists) {
    return !!state.completed[numLists - 1] || !!state.settings.unlockAll;
  }

  function nextToPlay(state, numLists) {
    for (var i = 0; i < numLists; i++) if (!state.completed[i]) return isListOpen(state, i) ? i : -1;
    return 'boss';
  }

  function wordsMastered(state) {
    var n = 0;
    for (var k in state.words) if (state.words[k].ok > 0 && state.words[k].miss === 0) n++;
    return n;
  }

  /* ---------- round building ---------- */

  // Words for the single matching round of list `li`.
  function buildListRound(LISTS, li, state, rng) {
    rng = rng || Math.random;
    var current = uniq(LISTS[li].slice());
    if (li === 0) return current;
    var inCurrent = {};
    current.forEach(function (w) { inCurrent[w] = true; });
    var earlier = [];
    for (var i = 0; i < li; i++) earlier = earlier.concat(LISTS[i]);
    var pool = uniq(earlier).filter(function (w) { return !inCurrent[w]; });

    var missed = shuffle(pool.filter(function (w) { return missWeight(state, w) > 0; }), rng);
    missed.sort(function (a, b) { return missWeight(state, b) - missWeight(state, a); }); // stable sort keeps random ties
    var others = shuffle(pool.filter(function (w) { return missWeight(state, w) <= 0; }), rng);
    others.sort(function (a, b) {
      var sa = state.words[a] ? state.words[a].seen : 0;
      var sb = state.words[b] ? state.words[b].seen : 0;
      return sa - sb;
    });

    var target = Math.min(10, pool.length);
    var older = missed.slice(0, 7);
    var restMissed = missed.slice(7);
    var oi = 0;
    while (older.length < target && oi < others.length) older.push(others[oi++]);
    var mi = 0;
    while (older.length < target && mi < restMissed.length) older.push(restMissed[mi++]);
    return uniq(current.concat(older));
  }

  // Redemption words: all missed, padded with random fillers from the main round up to 5.
  function buildRedemption(missedWords, mainWords, rng) {
    var words = uniq(missedWords.slice());
    var have = {};
    words.forEach(function (w) { have[w] = true; });
    var fillers = shuffle(mainWords.filter(function (w) { return !have[w]; }), rng);
    var i = 0;
    while (words.length < 5 && i < fillers.length) words.push(fillers[i++]);
    return words;
  }

  /* ---------- a matching board ---------- */

  function createRound(words, kind, rng) {
    return {
      kind: kind || 'main',            // 'main' | 'redeem'
      words: words.slice(),
      bank: shuffle(words, rng),
      defs: shuffle(words, rng),
      matched: {},
      missed: {},
      wrongPairs: {},
      matchedCount: 0,
      wrongCount: 0
    };
  }

  // placed: word the player chose. target: word whose definition slot was clicked.
  // Returns { result: 'correct'|'wrong'|'invalid', newMisses: [...], firstTime: bool }
  function attempt(round, placed, target) {
    if (round.matched[placed] || round.matched[target]) return { result: 'invalid', newMisses: [] };
    if (round.words.indexOf(placed) < 0 || round.words.indexOf(target) < 0) return { result: 'invalid', newMisses: [] };
    if (placed === target) {
      round.matched[placed] = true;
      round.matchedCount++;
      round.bank = round.bank.filter(function (w) { return w !== placed; });
      return { result: 'correct', newMisses: [], clean: !round.missed[placed] };
    }
    round.wrongCount++;
    var key = placed + '>' + target;
    var newMisses = [];
    if (!round.wrongPairs[key]) {
      round.wrongPairs[key] = true;
      newMisses = [placed, target];
      round.missed[placed] = true;
      round.missed[target] = true;
    }
    return { result: 'wrong', newMisses: newMisses };
  }

  function roundDone(round) { return round.matchedCount >= round.words.length; }

  function missedList(round) {
    return round.words.filter(function (w) { return round.missed[w]; });
  }

  /* ---------- XP and ranks ---------- */

  function matchXp(combo, golden) {
    var bonus = Math.min(30, 2 * Math.max(0, combo - 1));
    var xp = 10 + bonus;
    return golden ? xp * 5 : xp;
  }

  var XP_PERFECT = 200;
  var XP_LIST = 100;

  function rankFor(xp) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][0]) idx = i;
    var next = RANKS[idx + 1];
    return {
      index: idx,
      name: RANKS[idx][1],
      min: RANKS[idx][0],
      next: next ? next[0] : null,
      nextName: next ? next[1] : null,
      progress: next ? (xp - RANKS[idx][0]) / (next[0] - RANKS[idx][0]) : 1
    };
  }

  /* ---------- boss ---------- */

  function bossRemaining(state, allWords) {
    var done = {};
    state.boss.done.forEach(function (w) { done[w] = true; });
    return allWords.filter(function (w) { return !done[w]; });
  }

  // Next wave: highest missWeight first among remaining words.
  function bossNextWave(state, allWords, rng) {
    var rem = shuffle(bossRemaining(state, allWords), rng);
    rem.sort(function (a, b) { return missWeight(state, b) - missWeight(state, a); });
    var wave = rem.slice(0, BOSS_WAVE_SIZE);
    // If the last chunk would be tiny, it is still a wave; 96 / 12 = 8 waves exactly.
    return wave;
  }

  function bossWaveCount(allWords) { return Math.ceil(allWords.length / BOSS_WAVE_SIZE); }

  /* ---------- progress codes ---------- */

  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function b64encode(str) {
    if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(str)));
    return Buffer.from(str, 'utf8').toString('base64');
  }

  function b64decode(str) {
    if (typeof atob === 'function') return decodeURIComponent(escape(atob(str)));
    return Buffer.from(str, 'base64').toString('utf8');
  }

  function exportCode(state) {
    var json = JSON.stringify(sanitizeState(state));
    return CODE_PREFIX + b64encode(json) + '.' + hash(json);
  }

  // Returns { ok: true, state } or { ok: false, error }
  function importCode(code) {
    try {
      code = String(code || '').replace(/\s+/g, '');
      if (code.indexOf(CODE_PREFIX) !== 0) return { ok: false, error: "That doesn't look like a Dopamine Vocab progress code." };
      var body = code.slice(CODE_PREFIX.length);
      var dot = body.lastIndexOf('.');
      if (dot < 0) return { ok: false, error: 'That code is incomplete. Try copying it again.' };
      var json = b64decode(body.slice(0, dot));
      if (hash(json) !== body.slice(dot + 1)) return { ok: false, error: 'That code got damaged. Try copying it again.' };
      var raw = JSON.parse(json);
      if (!raw || raw.v !== 1) return { ok: false, error: 'That code is from a different version.' };
      return { ok: true, state: sanitizeState(raw) };
    } catch (e) {
      return { ok: false, error: 'That code got damaged. Try copying it again.' };
    }
  }

  /* ---------- storage (storage object injected so Node can test) ---------- */

  function loadState(storage) {
    try {
      var txt = storage.getItem(SAVE_KEY);
      if (!txt) return { state: defaultState(), ok: true, fresh: true };
      return { state: sanitizeState(JSON.parse(txt)), ok: true, fresh: false };
    } catch (e) {
      return { state: defaultState(), ok: false, fresh: true };
    }
  }

  function saveState(storage, state) {
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  var api = {
    SAVE_KEY: SAVE_KEY, RANKS: RANKS, MAX_MISS: MAX_MISS, BOSS_WAVE_SIZE: BOSS_WAVE_SIZE,
    XP_PERFECT: XP_PERFECT, XP_LIST: XP_LIST,
    shuffle: shuffle, makeRng: makeRng, uniq: uniq,
    buildDict: buildDict, allUniqueWords: allUniqueWords,
    defaultState: defaultState, sanitizeState: sanitizeState,
    missWeight: missWeight, addMiss: addMiss, cleanCorrect: cleanCorrect, markOk: markOk, markSeen: markSeen,
    isListOpen: isListOpen, isBossOpen: isBossOpen, nextToPlay: nextToPlay, wordsMastered: wordsMastered,
    buildListRound: buildListRound, buildRedemption: buildRedemption,
    createRound: createRound, attempt: attempt, roundDone: roundDone, missedList: missedList,
    matchXp: matchXp, rankFor: rankFor,
    bossRemaining: bossRemaining, bossNextWave: bossNextWave, bossWaveCount: bossWaveCount,
    exportCode: exportCode, importCode: importCode,
    loadState: loadState, saveState: saveState
  };

  root.DVLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
