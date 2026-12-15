/* Run with: node tests/logic.test.js */
'use strict';
var path = require('path');
var D = require(path.join(__dirname, '..', 'js', 'words.js'));
var L = require(path.join(__dirname, '..', 'js', 'logic.js'));

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + (e && e.message)); }
}
function eq(a, b, msg) { if (a !== b) throw new Error((msg || '') + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }
function ok(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }
function noDupes(arr) { var s = {}; arr.forEach(function (w) { ok(!s[w], 'duplicate ' + w); s[w] = 1; }); }

var dict = L.buildDict(D.WORDS, D.NOTES);
var ALL = L.allUniqueWords(D.LISTS);

console.log('Data');
test('96 unique words', function () { eq(ALL.length, 96); eq(Object.keys(dict).length, 96); eq(D.WORDS.length, 96); });
test('98 list entries', function () { eq(D.LISTS.reduce(function (n, l) { return n + l.length; }, 0), 98); });
test('lists 1-9 have 10 words, list 10 has 8', function () {
  eq(D.LISTS.length, 10);
  for (var i = 0; i < 9; i++) eq(D.LISTS[i].length, 10, 'list ' + (i + 1));
  eq(D.LISTS[9].length, 8);
});
test('every list word has data', function () {
  D.LISTS.forEach(function (l) { l.forEach(function (w) { ok(dict[w], 'missing ' + w); ok(dict[w].def && dict[w].trick && dict[w].pic, 'incomplete ' + w); }); });
});
test('no list has internal duplicates', function () { D.LISTS.forEach(noDupes); });
test('precipitous carries its note', function () { ok(dict.precipitous.note.length > 0); eq(dict.precipitous.def, 'extremely steep'); });

console.log('Rounds');
test('list 1 round has 10 words', function () { eq(L.buildListRound(D.LISTS, 0, L.defaultState(), L.makeRng(1)).length, 10); });
test('lists 2-9 rounds have 20 words, list 10 has 18', function () {
  for (var seed = 1; seed < 30; seed++) {
    var st = L.defaultState();
    for (var i = 1; i < 10; i++) {
      var r = L.buildListRound(D.LISTS, i, st, L.makeRng(seed * 31 + i));
      eq(r.length, i === 9 ? 18 : 20, 'list ' + (i + 1));
    }
  }
});
test('no duplicates in any round, including shared words', function () {
  for (var seed = 1; seed < 50; seed++) {
    var st = L.defaultState();
    // random miss history
    var rng = L.makeRng(seed);
    ALL.forEach(function (w) { if (rng() < 0.3) { st.words[w] = { miss: Math.floor(rng() * 10), seen: Math.floor(rng() * 20), ok: 0 }; } });
    for (var i = 0; i < 10; i++) noDupes(L.buildListRound(D.LISTS, i, st, L.makeRng(seed + i)));
  }
});
test('list 2 round contains all of list 1', function () {
  var r = L.buildListRound(D.LISTS, 1, L.defaultState(), L.makeRng(5));
  D.LISTS[0].forEach(function (w) { ok(r.indexOf(w) >= 0, w); });
});
test('current list word is not used as an older word (propitious in list 4, promulgate in list 10)', function () {
  var r4 = L.buildListRound(D.LISTS, 3, L.defaultState(), L.makeRng(2));
  eq(r4.filter(function (w) { return w === 'propitious'; }).length, 1);
  var r10 = L.buildListRound(D.LISTS, 9, L.defaultState(), L.makeRng(2));
  eq(r10.filter(function (w) { return w === 'promulgate'; }).length, 1);
});
test('missed words take priority (up to 7, highest first)', function () {
  var st = L.defaultState();
  var missed = ['foment', 'parity', 'dogmatic', 'penury', 'onus', 'vapid', 'inane', 'extol', 'laxity'];
  missed.forEach(function (w, i) { st.words[w] = { miss: 10 - i, seen: 99, ok: 0 }; });
  var r = L.buildListRound(D.LISTS, 7, st, L.makeRng(3));
  var older = r.slice(D.LISTS[7].length);
  eq(older.length, 10);
  // The 7 highest-weighted missed words must all be in.
  missed.slice(0, 7).forEach(function (w) { ok(older.indexOf(w) >= 0, 'expected ' + w); });
  // The other 3 come from non-missed words.
  older.slice(7).forEach(function (w) { eq(L.missWeight(st, w), 0, w); });
});
test('least recently seen fill the rest', function () {
  var st = L.defaultState();
  // Mark lists 1-6 as seen recently, list 7 long ago.
  for (var i = 0; i < 6; i++) D.LISTS[i].forEach(function (w) { st.words[w] = { miss: 0, seen: 50, ok: 1 }; });
  D.LISTS[6].forEach(function (w) { st.words[w] = { miss: 0, seen: 1, ok: 1 }; });
  var r = L.buildListRound(D.LISTS, 7, st, L.makeRng(9));
  var older = r.slice(10);
  older.forEach(function (w) { ok(D.LISTS[6].indexOf(w) >= 0, w + ' should be from list 7'); });
});
test('more missed words are used if too few others remain', function () {
  var st = L.defaultState();
  D.LISTS[0].forEach(function (w) { st.words[w] = { miss: 4, seen: 1, ok: 0 }; });
  var r = L.buildListRound(D.LISTS, 1, st, L.makeRng(4));
  eq(r.length, 20);
  D.LISTS[0].forEach(function (w) { ok(r.indexOf(w) >= 0, w); });
});

console.log('Matching and miss memory');
test('wrong match records both words once per pair', function () {
  var st = L.defaultState();
  var round = L.createRound(D.LISTS[0], 'main', L.makeRng(1));
  var a = L.attempt(round, 'foment', 'parity');
  eq(a.result, 'wrong'); eq(a.newMisses.length, 2);
  a.newMisses.forEach(function (w) { L.addMiss(st, w); });
  var b = L.attempt(round, 'foment', 'parity');
  eq(b.result, 'wrong'); eq(b.newMisses.length, 0);
  eq(L.missWeight(st, 'foment'), 2); eq(L.missWeight(st, 'parity'), 2);
  eq(round.bank.length, 10, 'word stays in bank');
});
test('missWeight caps at 10 and floors at 0', function () {
  var st = L.defaultState();
  for (var i = 0; i < 9; i++) L.addMiss(st, 'onus');
  eq(L.missWeight(st, 'onus'), 10);
  for (i = 0; i < 15; i++) L.cleanCorrect(st, 'onus');
  eq(L.missWeight(st, 'onus'), 0);
});
test('correct match removes word from bank and locks slot', function () {
  var round = L.createRound(D.LISTS[0], 'main', L.makeRng(1));
  eq(L.attempt(round, 'seethe', 'seethe').result, 'correct');
  eq(round.bank.indexOf('seethe'), -1);
  eq(L.attempt(round, 'foment', 'seethe').result, 'invalid');
});
test('redemption pads to 5 with fillers from the main round', function () {
  var main = D.LISTS[1].slice();
  var r = L.buildRedemption(['acuity', 'parlay'], main, L.makeRng(2));
  eq(r.length, 5); noDupes(r);
  ok(r.indexOf('acuity') >= 0 && r.indexOf('parlay') >= 0);
  r.forEach(function (w) { ok(main.indexOf(w) >= 0); });
  eq(L.buildRedemption(main.slice(0, 7), main, L.makeRng(2)).length, 7);
});
test('redemption repeats until every missed word is matched cleanly', function () {
  var main = D.LISTS[2].slice();
  var mainRound = L.createRound(main, 'main', L.makeRng(1));
  L.attempt(mainRound, 'penury', 'languid'); // miss penury + languid
  main.forEach(function (w) { L.attempt(mainRound, w, w); });
  ok(L.roundDone(mainRound));
  var missed = L.missedList(mainRound);
  eq(missed.length, 2);
  var rounds = 0, filler;
  while (missed.length) {
    rounds++;
    var words = L.buildRedemption(missed, main, L.makeRng(rounds));
    var r = L.createRound(words, 'redeem', L.makeRng(rounds));
    if (rounds === 1) {
      filler = words.filter(function (w) { return missed.indexOf(w) < 0; })[0];
      L.attempt(r, 'penury', filler); // miss again, and miss a filler
    }
    words.forEach(function (w) { L.attempt(r, w, w); });
    missed = L.missedList(r);
    if (rounds === 1) { ok(missed.indexOf('penury') >= 0); ok(missed.indexOf(filler) >= 0, 'filler joins missed set'); ok(missed.indexOf('languid') < 0); }
    ok(rounds < 10, 'runaway');
  }
  eq(rounds, 2);
});

console.log('XP and ranks');
test('match XP', function () {
  eq(L.matchXp(1, false), 10); eq(L.matchXp(2, false), 12); eq(L.matchXp(16, false), 40); eq(L.matchXp(40, false), 40);
  eq(L.matchXp(1, true), 50);
});
test('ranks', function () {
  eq(L.rankFor(0).name, 'NPC'); eq(L.rankFor(499).name, 'NPC'); eq(L.rankFor(500).name, 'Yapper in Training');
  eq(L.rankFor(10000).name, 'Final Form'); eq(L.rankFor(10000).next, null);
});

console.log('Unlocking');
test('lists unlock in order', function () {
  var st = L.defaultState();
  ok(L.isListOpen(st, 0)); ok(!L.isListOpen(st, 1)); ok(!L.isBossOpen(st, 10));
  st.completed[0] = true; ok(L.isListOpen(st, 1)); ok(!L.isListOpen(st, 2));
  eq(L.nextToPlay(st, 10), 1);
  st.settings.unlockAll = true; ok(L.isListOpen(st, 9)); ok(L.isBossOpen(st, 10)); ok(!st.completed[9]);
});

console.log('Boss');
test('boss has 8 waves of 12 covering every word, missed words first', function () {
  var st = L.defaultState();
  st.words.revile = { miss: 10, seen: 0, ok: 0 };
  st.words.foment = { miss: 6, seen: 0, ok: 0 };
  eq(L.bossWaveCount(ALL), 8);
  var seen = [];
  for (var i = 0; i < 8; i++) {
    var wave = L.bossNextWave(st, ALL, L.makeRng(i + 1));
    eq(wave.length, 12);
    if (i === 0) { eq(wave[0], 'revile'); eq(wave[1], 'foment'); }
    seen = seen.concat(wave);
    st.boss.done = st.boss.done.concat(wave);
  }
  noDupes(seen); eq(seen.length, 96);
  eq(L.bossNextWave(st, ALL, L.makeRng(1)).length, 0);
});

console.log('Saving');
test('save survives export and import', function () {
  var st = L.defaultState();
  st.xp = 1234; st.completed[0] = true; st.completed[1] = true; st.crowns[0] = true;
  st.words.foment = { miss: 4, seen: 3, ok: 2 }; st.seenTick = 3;
  st.boss.done = ['foment']; st.settings.sound = false; st.settings.chill = true;
  var code = L.exportCode(st);
  var res = L.importCode(code);
  ok(res.ok, res.error);
  eq(JSON.stringify(res.state), JSON.stringify(L.sanitizeState(st)));
  ok(L.importCode('  ' + code.slice(0, 20) + '\n' + code.slice(20) + ' ').ok, 'whitespace tolerated');
});
test('damaged codes are rejected', function () {
  var code = L.exportCode(L.defaultState());
  ok(!L.importCode('').ok);
  ok(!L.importCode('hello').ok);
  ok(!L.importCode(code.slice(0, -3)).ok);
  var mid = Math.floor(code.length / 2);
  var bad = code.slice(0, mid) + (code[mid] === 'A' ? 'B' : 'A') + code.slice(mid + 1);
  ok(!L.importCode(bad).ok);
  ok(typeof L.importCode('DVOCAB1-!!!!.zz').error === 'string');
});
test('storage: load/save, blocked and damaged storage', function () {
  var mem = {};
  var store = { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = v; } };
  var st = L.loadState(store).state; st.xp = 77;
  ok(L.saveState(store, st));
  eq(L.loadState(store).state.xp, 77);
  mem[L.SAVE_KEY] = '{broken';
  var r = L.loadState(store); ok(!r.ok); eq(r.state.xp, 0);
  var blocked = { getItem: function () { throw new Error('no'); }, setItem: function () { throw new Error('no'); } };
  ok(!L.loadState(blocked).ok); ok(!L.saveState(blocked, st));
});
test('older saves with missing fields still load', function () {
  var s = L.sanitizeState({ v: 1, xp: 50, completed: { 0: true } });
  eq(s.xp, 50); ok(s.completed[0]); eq(s.settings.sound, true); ok(Array.isArray(s.boss.done));
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
