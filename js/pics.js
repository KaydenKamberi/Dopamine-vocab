/* Pixel-art pictures. Each picture is 12 rows of 12 characters; each character is a palette colour, '.' is empty.
   Rendered as one element with box-shadow, so it scales with font-size. A missing picture falls back to a letter block. */
(function (root) {
  'use strict';

  var PAL = {
    k: '#0b0b14', // outline / black
    w: '#ffffff', // white
    g: '#8a8fa8', // grey
    d: '#4a4f6a', // dark grey
    r: '#ff3b4e', // red
    o: '#ff8a2a', // orange
    y: '#ffd93a', // yellow
    l: '#a6ff3a', // lime
    G: '#2fbf4a', // green
    c: '#22e6ff', // cyan
    b: '#3a6bff', // blue
    p: '#ff3fa4', // pink
    v: '#9b5cff', // violet
    n: '#8a5a2b', // brown
    s: '#ffcfa0', // skin
    t: '#c8a27a', // tan
    D: '#1a1d38', // night
    Y: '#ffcc33'  // gold
  };

  var PICS = {};
  var cache = {};

  function shadowFor(rows) {
    var parts = [];
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y];
      for (var x = 0; x < row.length; x++) {
        var c = PAL[row.charAt(x)];
        if (c) parts.push((x + 1) + 'em ' + (y + 1) + 'em 0 0 ' + c);
      }
    }
    return parts.join(',');
  }

  function fallback(word, px, n) {
    var colors = ['#ff3fa4', '#22e6ff', '#a6ff3a', '#ffd93a', '#ff8a2a', '#9b5cff'];
    var h = 0;
    for (var i = 0; i < word.length; i++) h = (h * 31 + word.charCodeAt(i)) >>> 0;
    var el = document.createElement('div');
    el.className = 'pix-fallback';
    var size = px * n;
    el.style.width = el.style.height = size + 'px';
    el.style.fontSize = Math.round(size * 0.55) + 'px';
    el.style.background = colors[h % colors.length];
    el.textContent = (word.charAt(0) || '?').toUpperCase();
    return el;
  }

  // px: size of one pixel in CSS px.
  function render(word, px) {
    px = px || 10;
    var rows = PICS[word];
    try {
      if (!rows || !rows.length) return fallback(word, px, 12);
      if (!cache[word]) cache[word] = shadowFor(rows);
      var n = rows.length, m = rows[0].length;
      var el = document.createElement('div');
      el.className = 'pix';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'picture for ' + word);
      el.style.fontSize = px + 'px';
      el.style.width = m + 'em';
      el.style.height = n + 'em';
      var i = document.createElement('i');
      i.style.boxShadow = cache[word];
      el.appendChild(i);
      return el;
    } catch (e) {
      return fallback(word, px, 12);
    }
  }

  function has(word) { return !!PICS[word]; }

  root.DVPics = { PICS: PICS, PAL: PAL, render: render, has: has, shadowFor: shadowFor };
})(window);
