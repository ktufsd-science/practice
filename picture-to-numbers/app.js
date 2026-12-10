// Picture to Numbers: endless practice turning physics pictures into signed numbers and graphs.
// Runs on top of look/work.js (step menu, part colors, Back/Next, text size). Each practice step has a
// <div class="practice" data-mode="..."> that this file fills with one problem at a time.
//
// Scoring: only the first try on each problem counts. A miss gets a targeted hint and one more try, then the worked
// answer. Results (per skill, first-try sign mistakes, best streak) are kept in this browser's localStorage so a
// refresh does not wipe them; nothing is sent anywhere. Students copy the summary into a Canvas text entry.
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var R = function (a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; };
var pick = function (a) { return a[R(0, a.length - 1)]; };
var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
// Show a number with a true minus sign.
// Round half away from zero (the classroom rule), immune to binary float errors such as 0.575 showing as 0.57.
var rnd = function (x, d) { var k = Math.pow(10, d); return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * k + 1e-7) / k; };
var f = function (x, d) { d = d == null ? 2 : d; var s = (Math.abs(x) < 1e-9 ? 0 : rnd(x, d)).toFixed(d); return s.charAt(0) === '-' ? '−' + s.slice(1) : s; };
var sg = function (x, d) { return (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d == null ? 2 : d); };
var dirWord = function (d) { return d > 0 ? 'right' : 'left'; };

var MODES = ['signs', 'tables', 'graphs'];
var NAMES = { signs: 'Arrows to signs', tables: 'Tables to diagrams', graphs: 'Vectors to graphs' };

// ---------- saved results (this browser only) ----------
var KEY = 'ptn:results';
var S;
// The goal (Andy Wann, 2026-12-10): each skill is done after 10 answered problems, or early with 5 first-try
// correct answers in a row. The skills open in order. n counts answered problems; run is the current streak.
var GOAL_N = 10, GOAL_RUN = 5;
function freshGoal() { return { n: 0, run: 0, done: false, how: '' }; }
function fresh() { return { by: { signs: { c: 0, t: 0 }, tables: { c: 0, t: 0 }, graphs: { c: 0, t: 0 } }, goal: { signs: freshGoal(), tables: freshGoal(), graphs: freshGoal() }, signErr: 0, best: 0, since: new Date().toLocaleDateString() }; }
try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
if (!S || !S.by || !S.by.signs) S = fresh();
if (!S.goal) S.goal = { signs: freshGoal(), tables: freshGoal(), graphs: freshGoal() }; // results saved before goals existed
function prevMode(m) { return MODES[MODES.indexOf(m) - 1]; }
function isOpen(m) { var pm = prevMode(m); return !pm || S.goal[pm].done; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

// ---------- drawing ----------
var INK = '#1d2240', KEYC = '#5b2a9a', FONT = 'Lato,system-ui,sans-serif';
function arrow(x1, y1, x2, y2, c, w) {
  c = c || INK; w = w || 2.5;
  var a = Math.atan2(y2 - y1, x2 - x1), h = 11;
  var p1 = [x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4)], p2 = [x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4)];
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + (x2 - 6 * Math.cos(a)) + '" y2="' + (y2 - 6 * Math.sin(a)) + '" stroke="' + c + '" stroke-width="' + w + '"/><polygon points="' + x2 + ',' + y2 + ' ' + p1 + ' ' + p2 + '" fill="' + c + '"/>';
}
function txt(x, y, s, o) { return '<text x="' + x + '" y="' + y + '" fill="' + INK + '" font-size="15" text-anchor="middle" font-family="' + FONT + '" ' + (o || '') + '>' + s + '</text>'; }
function plusKey(x, y, dir) {
  var v = { right: [-20, 0, 20, 0], left: [20, 0, -20, 0], up: [0, 20, 0, -20], down: [0, -20, 0, 20] }[dir];
  return '<rect x="' + (x - 32) + '" y="' + (y - 32) + '" width="64" height="64" rx="6" fill="#f0eaf8" stroke="' + KEYC + '" stroke-width="2"/>' + arrow(x + v[0], y + v[1], x + v[2], y + v[3], KEYC, 3) +
    '<text x="' + x + '" y="' + (y - 40) + '" fill="' + KEYC + '" font-size="15" font-weight="700" text-anchor="middle" font-family="' + FONT + '">+ direction</text>';
}
function ground(x1, x2, y) {
  var g = '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + INK + '" stroke-width="2"/>';
  for (var i = 0; i < Math.floor((x2 - x1) / 14); i++) g += '<line x1="' + (x1 + i * 14) + '" y1="' + y + '" x2="' + (x1 + i * 14 - 8) + '" y2="' + (y + 9) + '" stroke="' + INK + '" stroke-width="1"/>';
  return g;
}
function cart(x, y, w, h, lab) {
  return '<rect x="' + x + '" y="' + (y - h - 12) + '" width="' + w + '" height="' + h + '" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
    '<circle cx="' + (x + w * 0.22) + '" cy="' + (y - 7) + '" r="7" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="' + (x + w * 0.78) + '" cy="' + (y - 7) + '" r="7" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
    (lab ? txt(x + w / 2, y - h / 2 - 7, lab, 'font-weight="700" font-size="17"') : '');
}
// Horizontal velocity arrow beside an object; dir +1 right, -1 left.
// len (optional) draws the arrow to scale; arrows in one picture share a scale so longer means faster.
function varrow(xL, xR, y, dir, lab, len) {
  len = len || 70;
  if (dir > 0) return arrow(xR + 10, y, xR + 10 + len, y) + txt(xR + 10 + len / 2, y - 12, lab);
  return arrow(xL - 10, y, xL - 10 - len, y) + txt(xL - 10 - len / 2, y - 12, lab);
}
function svg(w, h, inner, desc) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + desc.replace(/"/g, '&quot;') + '">' + inner + '</svg>'; }

// Small graph for a choice. kind 'ft': a hump with sign a and height b (1 tall, under 1 short).
// kind 'vt': a straight line from a to b (values from -1 to 1). All choices share one scale.
function miniGraph(kind, title, a, b) {
  var g = '<line x1="22" y1="10" x2="22" y2="100" stroke="' + INK + '" stroke-width="1.5"/><line x1="22" y1="55" x2="150" y2="55" stroke="' + INK + '" stroke-width="1.5"/>';
  g += '<text x="16" y="59" fill="' + INK + '" font-size="13" text-anchor="end" font-family="' + FONT + '">0</text><text x="150" y="70" fill="' + INK + '" font-size="13" text-anchor="end" font-family="' + FONT + '" font-style="italic">t</text>';
  g += '<text x="26" y="16" fill="' + INK + '" font-size="13" font-family="' + FONT + '" font-style="italic">' + (kind === 'ft' ? 'F' : 'v') + '</text>';
  if (kind === 'ft') {
    var pts = [];
    for (var i = 0; i <= 30; i++) { var t = i / 30; pts.push((50 + t * 70) + ',' + (55 - a * b * 40 * Math.sin(Math.PI * t))); }
    g += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="2.5"/>';
  } else g += '<line x1="22" y1="' + (55 - a * 40) + '" x2="140" y2="' + (55 - b * 40) + '" stroke="' + INK + '" stroke-width="2.5"/>';
  if (title) g += '<text x="86" y="114" fill="' + INK + '" font-size="15" font-weight="700" text-anchor="middle" font-family="' + FONT + '">' + title + '</text>';
  return '<svg viewBox="0 0 160 ' + (title ? 120 : 106) + '" aria-hidden="true" focusable="false">' + g + '</svg>';
}
// Words for a choice, describing what a sighted student sees without saying which is right.
function ftWords(name, a, b) { return name + ': a ' + (b < 1 ? 'short' : 'tall') + ' hump ' + (a > 0 ? 'above' : 'below') + ' the zero line'; }
function vtWords(a, b) {
  var side = a > 0 ? 'above' : 'below', far = function (v) { return Math.abs(v) > 0.5 ? 'far from zero' : 'close to zero'; };
  return 'A straight line ' + side + ' zero. It starts ' + far(a) + ' and ends ' + far(b) + '.';
}

// ---------- problem makers ----------
// A numeric problem: {scene, pre?, q, round?, unit, ans, dp, why[], wrongIf?, hint}
// A choice problem:  {scene, q, mc:[{k, html, words}], why[], miss{k: text}, signKeys[], hint}
var SPEEDS = [0.5, 0.8, 1.2, 1.5, 2.0, 2.4, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0];
var SIGN_HINT = 'Before any math: right and up are positive, and left and down are negative. Which arrows point left or down?';
var gen = {
  signs: function () {
    var t = R(0, 2), plus, s1, v, ans, dir;
    if (t === 0) {
      v = pick(SPEEDS);
      if (Math.random() < 0.4) { // a ball moving straight up or down; the words do not say which way
        var down = Math.random() < 0.5; plus = 'up'; // Andy Wann: up is always positive
        ans = (down ? -1 : 1) * (plus === 'up' ? 1 : -1) * v;
        var vd = down ? 'down' : 'up';
        return { scene: svg(640, 230, '<circle cx="300" cy="115" r="22" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + (down ? arrow(340, 80, 340, 170) : arrow(340, 170, 340, 80)) + txt(395, 130, v.toFixed(1) + ' m/s') + plusKey(560, 120, plus),
            'A ball with a velocity arrow pointing ' + vd + ', labeled ' + v.toFixed(1) + ' meters per second. The plus direction key points ' + plus + '.'),
          q: 'A ball is thrown straight up or straight down. The arrow shows its velocity. Write its velocity as a signed value.', unit: 'm/s', ans: ans, dp: 1, hint: SIGN_HINT,
          why: ['The + direction is <b>' + plus + '</b>.', 'The arrow points <b>' + vd + '</b>, which is ' + (vd === plus ? 'with' : 'against') + ' the + direction.', 'So v = <b>' + f(ans, 1) + ' m/s</b>.'] };
      }
      dir = pick([1, -1]); plus = 'right'; // right is always positive
      ans = dir * (plus === 'right' ? 1 : -1) * v;
      return { scene: svg(640, 200, ground(40, 600, 160) + cart(260, 160, 110, 55, '') + varrow(260, 370, 95, dir, v.toFixed(1) + ' m/s') + plusKey(570, 70, plus),
          'A cart with a velocity arrow pointing ' + dirWord(dir) + ', labeled ' + v.toFixed(1) + ' meters per second. The plus direction key points ' + plus + '.'),
        q: 'Write the velocity of the cart as a signed value.', unit: 'm/s', ans: ans, dp: 1, hint: SIGN_HINT,
        why: ['The + direction is <b>' + plus + '</b>.', 'The cart\'s arrow points <b>' + dirWord(dir) + '</b>: ' + (dirWord(dir) === plus ? 'with' : 'against') + ' the + direction.', 'So v = <b>' + f(ans, 1) + ' m/s</b>.'] };
    }
    if (t === 1) { // total momentum of two carts; either cart can move either way
      var m1, m2, v1, v2, d1, d2, sv1, sv2;
      plus = 'right';
      do {
        m1 = pick([1.0, 1.5, 2.0, 2.5, 3.0]); m2 = pick([0.5, 1.0, 1.5, 2.0]);
        v1 = pick(SPEEDS.slice(0, 8)); v2 = pick(SPEEDS.slice(0, 8)); d1 = pick([-1, 1]); d2 = pick([-1, 1]);
        sv1 = d1 * v1; sv2 = d2 * v2; ans = m1 * sv1 + m2 * sv2;
      } while (Math.abs(ans) < 0.2); // never a total so close to zero that the sign is a guess
      return { scene: svg(680, 210, ground(20, 660, 170) + cart(130, 170, 110, 55, '1') + txt(185, 82, m1.toFixed(1) + ' kg') + varrow(130, 240, 125, d1, v1.toFixed(1) + ' m/s', 25 + v1 * 16) + cart(440, 170, 90, 48, '2') + txt(485, 90, m2.toFixed(1) + ' kg') + varrow(440, 530, 125, d2, v2.toFixed(1) + ' m/s', 25 + v2 * 16) + plusKey(615, 60, plus),
          'Cart 1, ' + m1.toFixed(1) + ' kilograms, with a velocity arrow pointing ' + dirWord(d1) + ', labeled ' + v1.toFixed(1) + ' meters per second. Cart 2, ' + m2.toFixed(1) + ' kilograms, with a velocity arrow pointing ' + dirWord(d2) + ', labeled ' + v2.toFixed(1) + ' meters per second. The plus direction key points right.'),
        q: 'Calculate the total momentum of the two-cart system.', unit: 'kg·m/s', ans: ans, dp: 2, hint: SIGN_HINT + ' Then use p = mv for each cart and add.',
        why: ['Right is positive. Cart 1 moves ' + dirWord(d1) + ', so v₁ = ' + f(sv1, 1) + ' m/s.', 'Cart 2 moves ' + dirWord(d2) + ', so v₂ = ' + f(sv2, 1) + ' m/s.', 'p = (' + m1.toFixed(1) + ')(' + f(sv1, 1) + ') + (' + m2.toFixed(1) + ')(' + f(sv2, 1) + ') = <b>' + f(ans) + ' kg·m/s</b>.'],
        wrongIf: [{ v: m1 * v1 + m2 * v2, msg: 'That total treats every arrow as positive. Right is positive and left is negative. Check each arrow.', sign: true }, { v: -(m1 * v1 + m2 * v2), msg: 'That total treats every arrow as negative. Right is positive and left is negative. Check each arrow.', sign: true }] };
    }
    // two horizontal forces on a box; the bigger force is on either side
    var big = R(5, 12) * 5, small = R(1, 6) * 4, Fr, Fl;
    if (Math.random() < 0.5) { Fr = big; Fl = small; } else { Fr = small; Fl = big; }
    plus = 'right'; ans = Fr - Fl;
    var l1 = Math.min(150, Fr * 2.2), l2 = Math.min(130, Fl * 2.2);
    return { scene: svg(640, 200, ground(80, 460, 150) + '<rect x="230" y="80" width="90" height="70" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + arrow(320, 115, 320 + l1, 115) + txt(320 + l1 / 2, 103, Fr + ' N') + arrow(230, 115, 230 - l2, 115) + txt(230 - l2 / 2, 103, Fl + ' N') + plusKey(570, 70, plus),
        'A box with a ' + Fr + ' newton force arrow pointing right and a ' + Fl + ' newton force arrow pointing left. The plus direction key points right.'),
      q: 'Two horizontal forces act on the box. Write the net horizontal force as a signed value.', unit: 'N', ans: ans, dp: 0, hint: SIGN_HINT + ' Then add the signed forces.',
      why: ['Right is positive. The ' + Fr + ' N force points right: +' + Fr + ' N. The ' + Fl + ' N force points left: −' + Fl + ' N.', 'F<sub>net</sub> = <b>' + f(ans, 0) + ' N</b>.'],
      wrongIf: [{ v: Fr + Fl, msg: 'You added the two sizes. Opposite arrows get opposite signs.', sign: true }, { v: -(Fr + Fl), msg: 'You added the two sizes. Opposite arrows get opposite signs.', sign: true }] };
  },

  tables: function () {
    var names = shuffle(['P', 'Q', 'R', 'S']);
    var masses = shuffle([0.20, 0.25, 0.40, 0.50, 0.60, 0.75, 0.80]).slice(0, 4).sort(function (x, y) { return x - y; });
    var rows = ['P', 'Q', 'R', 'S'].map(function (n, i) { return [n, masses[i]]; });
    var M = {}; rows.forEach(function (r) { M[r[0]] = r[1]; });
    var a = names[0], b = names[1]; // a on the left, b on the right
    // The math is done with glider a moving forward (+1). flip = -1 mirrors the picture so glider a starts on the
    // right and moves left; right stays positive, so every signed value is flip times the forward value.
    var flip = pick([1, -1]);
    var va, vb, db, pa, pb, P0;
    do { va = pick([0.40, 0.60, 0.80, 1.0, 1.2]); vb = pick([0.20, 0.30, 0.40, 0.50, 0.60]); db = pick([-1, 1]); pa = M[a] * va; pb = M[b] * db * vb; P0 = pa + pb; }
    while (Math.abs(P0) < 0.05 || (db > 0 && va < vb + 0.15)); // the gliders must be closing on each other
    var tbl = '<table class="data"><caption>Table 1: Glider masses</caption><tr><th scope="col">Glider</th><th scope="col">Mass (kg)</th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1].toFixed(2) + '</td></tr>'; }).join('') + '</table>';
    var GL = function (v) { return 22 + Math.abs(v) * 60; }; // glider arrow length, to scale
    var X = function (x) { return flip > 0 ? x : 640 - x - 80; }; // glider position, mirrored when flip is -1
    var track = function (y) { return '<rect x="30" y="' + y + '" width="580" height="12" fill="none" stroke="' + INK + '" stroke-width="1.5"/>'; };
    var glider = function (x, y, lab) { return '<rect x="' + x + '" y="' + (y - 40) + '" width="80" height="40" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' + txt(x + 40, y - 14, lab, 'font-weight="700" font-size="17"'); };
    var key = flip > 0 ? plusKey(585, 52, 'right') : plusKey(55, 52, 'right');
    var A0 = flip * va, B0 = flip * db * vb, Pa = flip * pa, Pb = flip * pb, Ptot = flip * P0; // signed, right positive
    var before = txt(320, 20, 'Before', 'font-weight="700"') + track(110) + glider(X(60), 110, a) + varrow(X(60), X(60) + 80, 70, Math.sign(A0), va.toFixed(2) + ' m/s', GL(va)) + glider(X(380), 110, b) + varrow(X(380), X(380) + 80, 70, Math.sign(B0), vb.toFixed(2) + ' m/s', GL(vb));
    var beforeWords = 'Before the collision, glider ' + a + ' moves ' + dirWord(A0) + ' at ' + va.toFixed(2) + ' meters per second and glider ' + b + ' moves ' + dirWord(B0) + ' at ' + vb.toFixed(2) + ' meters per second.';
    var mixups = [];
    rows.forEach(function (r) { rows.forEach(function (s) { if (r[0] !== s[0] && !(r[0] === a && s[0] === b)) mixups.push(r[1] * A0 + s[1] * B0); }); });
    if (Math.random() < 0.5) {
      return { scene: svg(640, 140, before + key, beforeWords + ' The plus direction key points right.'), pre: tbl,
        q: 'Using Table 1 and the diagram, calculate the total momentum of gliders ' + a + ' and ' + b + ' before the collision.', round: 'Round to the nearest 0.001 kg·m/s.', unit: 'kg·m/s', ans: Ptot, dp: 3,
        hint: 'Find glider ' + a + ' and glider ' + b + ' in Table 1. Then sign each velocity (right is positive, left is negative) and add p = mv for each.',
        why: ['Find each glider in Table 1. ' + a + ' → ' + M[a].toFixed(2) + ' kg, ' + sg(A0) + ' m/s, p = ' + f(Pa, 3) + '.', b + ' → ' + M[b].toFixed(2) + ' kg, ' + sg(B0) + ' m/s, p = ' + f(Pb, 3) + '.', 'Total = <b>' + f(Ptot, 3) + ' kg·m/s</b>. The other two rows in the table are not in the picture.'],
        wrongIf: [{ v: M[a] * va + M[b] * vb, msg: 'That total treats both arrows as positive. Right is positive and left is negative.', sign: true }, { v: -(M[a] * va + M[b] * vb), msg: 'That total treats both arrows as negative. Right is positive and left is negative.', sign: true }].concat(mixups.map(function (x) { return { v: x, msg: 'Check which rows you used. Match each letter in the picture to its own row in Table 1.' }; })) };
    }
    var vaf, vbf, tries = 0;
    var ke = function (m, v) { return 0.5 * m * v * v; }, K0 = ke(M[a], va) + ke(M[b], vb);
    // Reject results where the gliders pass through each other or kinetic energy goes up.
    var bad = function () { return vbf < vaf + 0.05 || Math.abs(vbf) < 0.05 || ke(M[a], vaf) + ke(M[b], vbf) > K0; };
    do { vaf = pick([-0.40, -0.30, -0.20, -0.10, 0.10, 0.20]); vbf = (P0 - M[a] * vaf) / M[b]; } while (bad() && ++tries < 60);
    if (bad()) return gen.tables();
    var Af = flip * vaf, Bf = flip * vbf; // signed, right positive
    var after = txt(320, 170, 'After', 'font-weight="700"') + track(260) + glider(X(160), 260, a) + varrow(X(160), X(160) + 80, 220, Math.sign(Af), Math.abs(vaf).toFixed(2) + ' m/s', GL(vaf)) + glider(X(380), 260, b) + txt(flip > 0 ? 540 : 100, 225, 'v<tspan font-size="11" dy="4">' + b + '</tspan><tspan dy="-4"> = ?</tspan>');
    return { scene: svg(640, 290, before + after + key, beforeWords + ' After the collision, glider ' + a + ' moves ' + dirWord(Af) + ' at ' + Math.abs(vaf).toFixed(2) + ' meters per second, and the velocity of glider ' + b + ' is unknown. The plus direction key points right.'), pre: tbl,
      q: 'The track has no friction, so the momentum of the two gliders is conserved. Calculate the velocity of glider ' + b + ' after the collision, as a signed value.', round: 'Round to the nearest 0.01 m/s.', unit: 'm/s', ans: Bf, dp: 2,
      hint: 'Total momentum before = total momentum after. Find each glider\'s mass in Table 1 and sign every velocity first.',
      why: ['p before = (' + M[a].toFixed(2) + ')(' + sg(A0) + ') + (' + M[b].toFixed(2) + ')(' + sg(B0) + ') = ' + f(Ptot, 3) + ' kg·m/s.', 'After: ' + f(Ptot, 3) + ' = (' + M[a].toFixed(2) + ')(' + sg(Af) + ') + (' + M[b].toFixed(2) + ')v.', 'v = <b>' + f(Bf, 2) + ' m/s</b> (' + dirWord(Bf) + ').'],
      wrongIf: [{ v: flip * (P0 + M[a] * vaf) / M[b], msg: 'Check the sign of glider ' + a + '\'s velocity after the collision. Its arrow points ' + dirWord(Af) + '.', sign: true }] };
  },

  graphs: function () {
    var plus = 'right', s1 = 1; // right is always positive (Andy Wann, 2026-12-10)
    if (Math.random() < 0.5) { // a collision and its force pair
      var AB = shuffle(['Cart A', 'Cart B', 'Cart C', 'Cart D']).slice(0, 2), A = AB[0], B = AB[1];
      // A is the cart moving toward B. flip = -1 mirrors the picture: A starts on the right and moves left.
      var flip = pick([1, -1]);
      var fA = -flip, fB = flip; // A is pushed back against its motion, B is pushed the way A was moving
      var lw = R(70, 120), rw = R(60, 110), bMoves = Math.random() < 0.5;
      var Ax = flip > 0 ? 110 : 640 - 110 - lw, Bx = flip > 0 ? 370 : 640 - 370 - rw;
      var sizeWords = lw > rw + 10 ? A + ' is bigger.' : rw > lw + 10 ? B + ' is bigger.' : 'The carts are about the same size.';
      var s = svg(640, 200, ground(20, 620, 170) + cart(Ax, 170, lw, 50, '') + txt(Ax + lw / 2, 95, A, 'font-weight="700"') + varrow(Ax, Ax + lw, 125, flip, 'moving', 50) + cart(Bx, 170, rw, 45, '') + txt(Bx + rw / 2, 100, B, 'font-weight="700"') + (bMoves ? varrow(Bx, Bx + rw, 125, -flip, 'moving', 50) : txt(Bx + rw / 2, 145, 'at rest', 'font-size="12"')) + plusKey(575, 70, plus),
        A + ', on the ' + (flip > 0 ? 'left' : 'right') + ', moves ' + dirWord(flip) + ' toward ' + B + ', which is ' + (bMoves ? 'moving ' + dirWord(-flip) : 'at rest') + '. ' + sizeWords + ' The plus direction key points right.');
      var opts = shuffle([{ k: 'right', g: [[fA, 1], [fB, 1]] }, { k: 'swap', g: [[fB, 1], [fA, 1]] }, { k: 'unequal', g: rw > lw + 10 ? [[fA, 0.45], [fB, 1]] : [[fA, 1], [fB, 0.45]] } /* the distractor gives the bigger (or the moving) cart the bigger force */, { k: 'same', g: [[fB, 1], [fB, 1]] }]);
      return { scene: s,
        q: A + ' collides head-on with ' + B + '. Which pair of graphs shows the force on each cart from the other cart during the collision?', round: 'All the graphs use the same scale.',
        mc: opts.map(function (o) { return { k: o.k, html: '<span class="pair">' + miniGraph('ft', A, o.g[0][0], o.g[0][1]) + miniGraph('ft', B, o.g[1][0], o.g[1][1]) + '</span>', words: ftWords(A, o.g[0][0], o.g[0][1]) + '. ' + ftWords(B, o.g[1][0], o.g[1][1]) + '.' }; }),
        hint: 'Ask two questions. Which way does each cart get pushed? Are the two pushes the same size?',
        why: ['During contact, ' + B + ' pushes ' + A + ' to the <b>' + dirWord(fA) + '</b> and ' + A + ' pushes ' + B + ' to the <b>' + dirWord(fB) + '</b>.', 'Right is positive, so the force on ' + A + ' is ' + (fA > 0 ? 'positive (above the zero line)' : 'negative (below the zero line)') + ' and the force on ' + B + ' is ' + (fB > 0 ? 'positive (above the zero line)' : 'negative (below the zero line)') + '.', 'Newton\'s third law: the two forces are <b>equal in size</b>, even if one cart is bigger or moving faster.'],
        miss: { swap: 'The directions are swapped. Ask: which way does each cart get shoved?', unequal: 'Compare the two peak heights. The bigger or faster cart does not push harder: the two forces in a third-law pair are always equal in size.', same: 'The two carts cannot push each other the same way. The forces point in opposite directions.' },
        signKeys: ['swap', 'same'] };
    }
    // A motion diagram: dots every second, velocity arrows at each dot, steady speeding up or slowing down.
    var dir = pick([1, -1]), speeding = Math.random() < 0.5, sign = dir * s1;
    var v = speeding ? [1, 2, 3, 4] : [4, 3, 2, 1];
    // Equal time steps: each gap is the average velocity over that second, so the dots and arrows agree.
    var xs = [100]; for (var i = 1; i < 4; i++) xs.push(xs[i - 1] + (v[i - 1] + v[i]) * 25);
    if (dir < 0) xs = xs.map(function (x) { return 640 - x; });
    var inner = xs.map(function (x, i) { var len = v[i] * 20; return '<circle cx="' + x + '" cy="130" r="6" fill="' + INK + '"/>' + arrow(x, 95, x + dir * len, 95) + txt(x, 160, 't = ' + i + ' s', 'font-size="12"'); }).join('');
    var s2 = svg(640, 180, '<line x1="20" y1="130" x2="620" y2="130" stroke="#9aa0c2" stroke-width="1.5"/>' + inner + plusKey(600, 50, plus),
      'Four dots show where a cart is at t = 0, 1, 2 and 3 seconds. The cart moves ' + dirWord(dir) + ', and the dots get ' + (speeding ? 'farther apart' : 'closer together') + '. At each dot a velocity arrow points ' + dirWord(dir) + '; the arrows get ' + (speeding ? 'longer' : 'shorter') + ' each second. The plus direction key points ' + plus + '.');
    var lines = [[0.9, 0.25], [0.25, 0.9], [-0.9, -0.25], [-0.25, -0.9]];
    var key = function (l) { return (l[0] > 0 ? 'pos' : 'neg') + (Math.abs(l[1]) > Math.abs(l[0]) ? 'up' : 'down'); };
    var want = (sign > 0 ? 'pos' : 'neg') + (speeding ? 'up' : 'down');
    var miss = {};
    lines.forEach(function (l) {
      var k = key(l); if (k === want) return;
      var signOK = k.slice(0, 3) === want.slice(0, 3), trendOK = k.slice(3) === want.slice(3);
      miss[k] = signOK ? 'Your sign is right. Now the trend: longer arrows mean the line moves away from zero. Shorter arrows mean it moves toward zero.'
        : trendOK ? 'Your trend is right. Now check the sign: arrows that point right are positive, and arrows that point left are negative.'
        : 'Start with the sign: right is positive and left is negative. Then check whether the arrows get longer or shorter.';
    });
    return { scene: s2,
      q: 'The dots show where a cart is every 1 second. Each arrow shows the cart\'s velocity at that moment. Which velocity-time graph matches the motion?',
      mc: shuffle(lines.map(function (l) { return { k: key(l) === want ? 'right' : key(l), html: miniGraph('vt', '', l[0], l[1]), words: vtWords(l[0], l[1]) }; })),
      hint: 'First the sign: right is positive and left is negative. Then the trend: do the arrows get longer or shorter?',
      why: ['+ is <b>' + plus + '</b>. The arrows point <b>' + dirWord(dir) + '</b>, so every velocity is <b>' + (sign > 0 ? 'positive' : 'negative') + '</b>: the line stays ' + (sign > 0 ? 'above' : 'below') + ' zero.', 'The arrows get <b>' + (speeding ? 'longer' : 'shorter') + '</b> (and the dots get ' + (speeding ? 'farther apart' : 'closer together') + '), so the line moves ' + (speeding ? 'away from' : 'toward') + ' zero.'],
      miss: miss, signKeys: Object.keys(miss).filter(function (k) { return k.slice(0, 3) !== want.slice(0, 3); }) };
  }
};

// ---------- one problem on screen ----------
var boxes = {}, cur = {}, count = { signs: 0, tables: 0, graphs: 0 };
function dots(k, total, cls) { var h = ''; for (var i = 0; i < total; i++) h += '<i class="' + cls + (i < k ? ' on' : '') + '"></i>'; return h; }
function tallyHTML(m) {
  var b = S.by[m], g = S.goal[m];
  if (g.done) return '<span class="goalmet">Goal met</span><span>Correct on the first try: <b>' + b.c + '</b> of <b>' + b.t + '</b></span><span>In a row: <b>' + g.run + '</b></span>';
  return '<span class="meter"><span>Problems answered: <b>' + g.n + '</b> of <b>' + GOAL_N + '</b></span><span class="cells" aria-hidden="true">' + dots(g.n, GOAL_N, 'cell') + '</span></span>' +
    '<span class="meter"><span>Right on the first try in a row: <b>' + Math.min(g.run, GOAL_RUN) + '</b> of <b>' + GOAL_RUN + '</b></span><span class="cells" aria-hidden="true">' + dots(g.run, GOAL_RUN, 'star') + '</span></span>' +
    '<span class="goalnote">Answer ' + GOAL_N + ' problems, or get ' + GOAL_RUN + ' in a row right on the first try. Each problem counts once. A wrong first try resets only your in-a-row count.</span>';
}
function lockedHTML(m) {
  var pm = prevMode(m);
  return '<div class="box lock"><h4>Finish ' + NAMES[pm] + ' to open ' + NAMES[m] + '</h4><p>Answer ' + GOAL_N + ' problems there, or get ' + GOAL_RUN + ' in a row right on the first try.</p>' +
    '<p>' + NAMES[pm] + ': <b>' + S.goal[pm].n + '</b> of ' + GOAL_N + ' problems, <b>' + Math.min(S.goal[pm].run, GOAL_RUN) + '</b> of ' + GOAL_RUN + ' in a row.</p>' +
    '<div class="btns"><a class="btn" href="#s-' + pm + '">Go to ' + NAMES[pm] + '</a></div></div>';
}
function render(m, focus) {
  var box = boxes[m];
  if (!isOpen(m)) { cur[m] = null; box.innerHTML = lockedHTML(m); return; }
  var p = gen[m]();
  cur[m] = { p: p, tries: 0, done: false }; count[m]++;
  var pk = (p.scene.match(/plus direction key points (\w+)/) || [])[1];
  var body;
  if (p.mc) {
    body = '<div class="opts" role="group" aria-label="Choices">' + p.mc.map(function (o, i) {
      return '<button type="button" class="opt" data-i="' + i + '" aria-label="Choice ' + (i + 1) + ': ' + o.words + '"><span class="n">(' + (i + 1) + ')</span><span class="tag"></span>' + o.html + '</button>';
    }).join('') + '</div>' +
      '<div class="btns"><button type="button" class="btn sec hintb">Hint</button><button type="button" class="btn sec showb" hidden>Show the answer</button></div>';
  } else {
    var id = 'ans-' + m;
    body = '<form class="frm"><label class="f" for="' + id + '">Your answer (' + p.unit + ')</label><div class="ansrow"><input type="text" id="' + id + '" inputmode="decimal" autocomplete="off" spellcheck="false"' + (p.round ? ' aria-describedby="rnd-' + m + '"' : '') + '><span class="unit">' + p.unit + '</span><button class="btn">Check</button><button type="button" class="btn sec hintb">Hint</button><button type="button" class="btn sec showb" hidden>Show the answer</button></div></form>';
  }
  box.innerHTML = '<div class="tally">' + tallyHTML(m) + '</div>' +
    '<h3 class="probnum" tabindex="-1">Problem ' + count[m] + '</h3>' +
    '<figure class="scene">' + p.scene + (pk ? '<figcaption>The + direction is ' + pk + '.</figcaption>' : '') + '</figure>' + (p.pre || '') +
    '<p class="ask">' + p.q + (p.round ? '<span class="round" id="rnd-' + m + '">' + p.round + '</span>' : '') + '</p>' + body +
    '<div class="hint" aria-live="polite"></div><div class="fb" role="status" aria-live="polite" tabindex="-1"></div>' +
    '<div class="btns"><button type="button" class="btn sec newb">Skip to a new problem</button></div>';
  $('.newb', box).addEventListener('click', function () { render(m, true); });
  $('.hintb', box).addEventListener('click', function () { $('.hint', box).textContent = p.hint; });
  $('.showb', box).addEventListener('click', function () { reveal(m, 'Here is how to do it.'); });
  if (p.mc) $$('.opt', box).forEach(function (b) { b.addEventListener('click', function () { choose(m, +b.getAttribute('data-i'), b); }); });
  else $('.frm', box).addEventListener('submit', function (e) { e.preventDefault(); checkNum(m); });
  if (focus) { window.__raStop && window.__raStop(); $('.probnum', box).focus(); var top = box.getBoundingClientRect().top; if (top < 0) box.scrollIntoView({ block: 'start' }); }
}
var news = {}; // what to celebrate when the current problem ends
function score(m, ok, signMiss, answered) {
  var g = S.goal[m];
  S.by[m].t++;
  if (ok) { S.by[m].c++; g.run++; S.best = Math.max(S.best, g.run); } else { g.run = 0; if (signMiss) S.signErr++; }
  if (answered !== false) g.n++; // showing the answer before trying breaks the streak but is not an answered problem
  if (!g.done && (g.run >= GOAL_RUN || g.n >= GOAL_N)) { g.done = true; g.how = g.run >= GOAL_RUN ? 'run' : 'ten'; news[m] = 'done'; }
  else if (!g.done && ok && g.run === 3) news[m] = 'three';
  save();
  MODES.forEach(function (k) { var t = boxes[k] && $('.tally', boxes[k]); if (t) t.innerHTML = tallyHTML(k); });
  updateMenu();
}
function updateMenu() {
  MODES.forEach(function (k, i) {
    var b = $('#sidenav button[data-i="' + (i + 1) + '"]'), o = $('#mobsel option[value="' + (i + 1) + '"]');
    var st = S.goal[k].done ? 'Done' : isOpen(k) ? '' : 'Locked';
    if (b) {
      b.classList.toggle('locked', st === 'Locked'); b.classList.toggle('met', st === 'Done');
      var tag = $('.gtag', b); if (!tag) { tag = document.createElement('span'); tag.className = 'gtag'; b.appendChild(tag); }
      tag.textContent = st;
    }
    if (o) o.textContent = NAMES[k] + (st ? ' (' + st.toLowerCase() + ')' : '');
  });
  var gl = $('#goallist'); if (gl) gl.innerHTML = MODES.map(function (k) {
    var g = S.goal[k], st = g.done ? '<b>Done</b>' : isOpen(k) ? g.n + ' of ' + GOAL_N + ' problems, ' + Math.min(g.run, GOAL_RUN) + ' of ' + GOAL_RUN + ' in a row' : 'Opens after ' + NAMES[prevMode(k)];
    return '<li class="' + (g.done ? 'met' : isOpen(k) ? 'open' : 'locked') + '"><span>' + NAMES[k] + '</span><span>' + st + '</span></li>';
  }).join('');
}
function cheer(m) {
  var what = news[m]; news[m] = null; if (!what) return '';
  if (what === 'three') return '<div class="cheer small"><b>3 in a row.</b> Two more right on the first try and this skill is done.</div>';
  var g = S.goal[m], nx = MODES[MODES.indexOf(m) + 1];
  var all = MODES.every(function (k) { return S.goal[k].done; });
  return '<div class="cheer big"><h3>' + (all ? 'All three skills done!' : NAMES[m] + ': goal met!') + '</h3>' +
    '<p>' + (g.how === 'run' ? 'You got ' + GOAL_RUN + ' in a row right on the first try.' : 'You answered ' + GOAL_N + ' problems.') + (all ? ' Open My results and copy them.' : nx ? ' ' + NAMES[nx] + ' is open now.' : '') + '</p>' +
    '<div class="btns"><a class="btn" href="#s-' + (nx && !all ? nx : 'results') + '">' + (nx && !all ? 'Go to ' + NAMES[nx] : 'See my results') + '</a></div>' + '</div>';
}
function say(m, cls, head, extra, showWhy) {
  var c = cur[m], fb = $('.fb', boxes[m]);
  fb.className = 'fb ' + cls;
  fb.innerHTML = '<h3>' + head + '</h3>' + (extra ? '<p>' + extra + '</p>' : '') + (showWhy ? '<ol>' + c.p.why.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ol>' : '');
}
function finish(m) {
  var c = cur[m], box = boxes[m]; c.done = true;
  $('.showb', box).hidden = true; $('.hintb', box).hidden = true;
  var chk = $('.frm .btn:not(.sec)', box); if (chk) chk.disabled = true;
  var inp = $('.frm input', box); if (inp) inp.readOnly = true;
  if (c.p.mc) $$('.opt', box).forEach(function (b) {
    b.disabled = true;
    if (c.p.mc[+b.getAttribute('data-i')].k === 'right') { b.classList.add('right'); $('.tag', b).textContent = 'Correct'; }
  });
  var nb = $('.newb', box); nb.textContent = 'New problem'; nb.classList.remove('sec');
  var ch = cheer(m); if (ch) { $('.fb', box).insertAdjacentHTML('beforeend', ch); if (/cheer big/.test(ch)) { nb.textContent = 'Keep practicing here'; nb.classList.add('sec'); } }
  $('.fb', box).focus({ preventScroll: true });
}
function reveal(m, head) {
  if (cur[m].done) return;
  if (cur[m].tries === 0) score(m, false, false, false); // showing the answer before any try counts as a miss, not an answer
  say(m, 'no', head, '', true); finish(m);
}
var NUM = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
function checkNum(m) {
  var c = cur[m], p = c.p, box = boxes[m]; if (c.done) return;
  var raw = $('.frm input', box).value.trim().replace(/^[−–—‒]/, '-');
  if (!NUM.test(raw)) { $('.hint', box).textContent = raw === '' ? 'Type a number first.' : 'Type just the number, with a minus sign if it is negative. The unit is already there.'; return; }
  $('.hint', box).textContent = '';
  var x = parseFloat(raw);
  // Any entry that rounds correctly at the stated place is right: within half a unit of that place.
  var tol = 0.5 * Math.pow(10, -p.dp) + 1e-7;
  var ok = Math.abs(x - p.ans) <= tol;
  if (ok) {
    if (c.tries === 0) score(m, true);
    say(m, 'ok', c.tries === 0 ? 'Correct.' : 'Correct on your second try.', c.tries === 0 ? '' : 'Only first tries count in your results, but now you know the move.', true);
    finish(m); return;
  }
  var extra = '', signMiss = false;
  if (Math.abs(Math.abs(x) - Math.abs(p.ans)) <= tol) { extra = 'Right size, wrong sign. Right and up are positive. Left and down are negative.'; signMiss = true; }
  else if (p.wrongIf) p.wrongIf.some(function (w) { if (Math.abs(x - w.v) <= tol) { extra = w.msg; signMiss = !!w.sign; return true; } return false; });
  if (c.tries === 0) {
    score(m, false, signMiss); c.tries = 1;
    say(m, 'hm', 'Not yet. Your first try is recorded. You have one more try.', extra || p.hint, false);
    $('.showb', box).hidden = false;
    var inp = $('.frm input', box); inp.focus(); inp.select();
  } else { say(m, 'no', 'Not yet. Here is how to do it.', extra, true); finish(m); }
}
function choose(m, i, btn) {
  var c = cur[m], p = c.p; if (c.done || btn.disabled) return;
  var o = p.mc[i], ok = o.k === 'right';
  if (ok) {
    if (c.tries === 0) score(m, true);
    say(m, 'ok', c.tries === 0 ? 'Correct.' : 'Correct on your second try.', c.tries === 0 ? '' : 'Only first tries count in your results, but now you know the move.', true);
    finish(m); return;
  }
  btn.classList.add('wrong'); btn.disabled = true; $('.tag', btn).textContent = 'Not this one';
  if (c.tries === 0) {
    score(m, false, (p.signKeys || []).indexOf(o.k) > -1); c.tries = 1;
    say(m, 'hm', 'Not yet. Your first try is recorded. You have one more try.', p.miss[o.k] || p.hint, false);
    $('.showb', boxes[m]).hidden = false; $('.fb', boxes[m]).focus({ preventScroll: true });
  } else { say(m, 'no', 'Not yet. Here is how to do it.', p.miss[o.k] || '', true); finish(m); }
}

// ---------- results ----------
function pct(c, t) { return t ? Math.round(100 * c / t) + '%' : ''; }
function goalWords(k) {
  var g = S.goal[k];
  return g.done ? (g.how === 'run' ? 'Met (' + GOAL_RUN + ' in a row)' : 'Met (' + GOAL_N + ' problems)') : isOpen(k) ? 'Not yet (' + g.n + ' of ' + GOAL_N + ')' : 'Not open yet';
}
function showResults() {
  var tc = 0, tt = 0, rows = MODES.map(function (k) { var b = S.by[k]; tc += b.c; tt += b.t; return [NAMES[k], b.c, b.t, goalWords(k)]; });
  var met = MODES.filter(function (k) { return S.goal[k].done; }).length;
  $('#rtable').innerHTML = '<div class="tablewrap"><table class="data"><caption>First tries since ' + S.since + '</caption><tr><th scope="col">Skill</th><th scope="col">Goal</th><th scope="col">Correct</th><th scope="col">Tried</th><th scope="col">Score</th></tr>' +
    rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[3] + '</td>' + (r[2] ? '<td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + pct(r[1], r[2]) + '</td>' : '<td colspan="3" class="none">No problems yet</td>') + '</tr>'; }).join('') +
    '<tr><td><b>Total</b></td><td><b>' + met + ' of 3 met</b></td><td><b>' + tc + '</b></td><td><b>' + tt + '</b></td><td><b>' + pct(tc, tt) + '</b></td></tr></table></div>' +
    '<p>Likely sign mistakes on first tries: <b>' + S.signErr + '</b>. Best streak: <b>' + S.best + '</b>.</p>';
  $('#rtext').value = ['Picture to Numbers practice results', 'Self-reported. Only first tries count.', 'Since: ' + S.since + '   Copied: ' + new Date().toLocaleDateString()]
    .concat(rows.map(function (r) { return r[0] + ': goal ' + r[3].charAt(0).toLowerCase() + r[3].slice(1) + '. ' + (r[2] ? r[1] + ' of ' + r[2] + ' correct (' + pct(r[1], r[2]) + ')' : 'No problems yet'); }))
    .concat(['Goals met: ' + met + ' of 3', 'Total: ' + tc + ' of ' + tt + ' correct' + (tt ? ' (' + pct(tc, tt) + ')' : ''), 'Likely sign mistakes on first tries: ' + S.signErr, 'Best streak: ' + S.best]).join('\n');
  $('#copied').className = 'fb'; $('#copied').textContent = '';
}
$('#copy').addEventListener('click', function () {
  var ta = $('#rtext'), msg = $('#copied');
  function selected() { ta.focus(); ta.select(); msg.className = 'fb hm'; msg.textContent = 'Your results are selected. Press Ctrl+C to copy them.'; }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(function () { msg.className = 'fb ok'; msg.textContent = 'Copied. If your teacher assigned this in Canvas, paste them into that assignment.'; }, selected);
  else selected();
});
$('#restart').addEventListener('click', function () {
  if (!confirm('Clear your results on this computer and start over?')) return;
  S = fresh(); save(); showResults();
  MODES.forEach(function (k) { if (boxes[k]) render(k, false); });
  updateMenu();
});

// ---------- wiring to the step menu ----------
$$('.practice').forEach(function (el) { boxes[el.getAttribute('data-mode')] = el; });
// Only five sections, so keep every menu group open: students should see all three skills at once.
$$('#sidenav details').forEach(function (d) { d.open = true; });
function onStep(step) {
  var box = $('.practice', step);
  if (box) { var m = box.getAttribute('data-mode'); if (!cur[m]) render(m, false); else { var t = $('.tally', box); if (t) t.innerHTML = tallyHTML(m); } }
  updateMenu();
  if (step.id === 's-results') showResults();
}
document.addEventListener('stepchange', function (e) { onStep(e.detail.step); });
// Test hook for automated checks only (?ptntest in the address); students never see it.
if (/[?&]ptntest\b/.test(location.search)) window.__ptn = { cur: cur, boxes: boxes, S: function () { return S; } };
if (window.KTWork) onStep(KTWork.steps[KTWork.current()]);

// ---------- read aloud ----------
 // <read-aloud-engine>
 // READ ALOUD ENGINE (2026-11-22). Source of truth: ktufsd/shared/read-aloud-engine.js. It is pasted word for word
 // into For the Birds (for-the-birds/site/app.js) and the practice site (questar-practice/assets/tools.js) by
 // ktufsd/shared/install-read-aloud.py; edit this file and rerun that script, never the pasted copies. Reviewed by Codex.
 // What it guards against, because students reported hearing nothing:
 //  - one long utterance being cut off or dropped: text is read in pieces of at most 200 characters
 //  - a late event from an earlier piece touching the current one: every attempt has its own identity and timers
 //  - speech that never starts (dropped after a cancel, a stuck engine, a blocked voice): one retry with the
 //    browser's default voice, then onFail, so the page can show help and a Try again button (a fresh tap)
 //  - speech that starts but never reports its end: a timer based on the piece's length moves on
 //  - the code undoing a student's Pause: the pause choice is tracked and every timer stops while paused
 // The first speak() always runs inside the click that started it, which phones and tablets require.
 function makeSpeaker(o){
  var SS=window.speechSynthesis, queue=[], cur=null, gen=0, userPaused=false, state="idle";
  function setState(s){ if(s!==state){ state=s; if(o.onState) o.onState(s); } }
  function kill(a){ if(!a) return; a.dead=true; clearTimeout(a.startT); clearTimeout(a.doneT); }
  function engineCancel(){ try{ if(SS.speaking||SS.pending||SS.paused) SS.cancel(); }catch(e){} }
  function stop(){ gen++; queue=[]; userPaused=false; kill(cur); cur=null; engineCancel(); setState("idle"); }
  function fail(kind,a){ var rest=[a.item].concat(queue); stop(); if(o.onFail) o.onFail(kind,rest); }
  function armStart(a){ clearTimeout(a.startT); a.startT=setTimeout(function(){ if(a.dead||a.started||userPaused) return; if(a.tries<1) retry(a); else fail("nostart",a); },2500); }
  function armDone(a){ clearTimeout(a.doneT);
   var words=a.item.text.split(/\s+/).length, ms=Math.round(words/(2.2*(a.rate||1))*1800)+5000;
   a.doneT=setTimeout(function(){ if(a.dead||userPaused) return; kill(a); cur=null; engineCancel(); next(a.g); },ms); }
  function retry(a){ kill(a); cur=null; engineCancel(); var g=a.g;
   setTimeout(function(){ if(g!==gen) return; if(userPaused){ queue.unshift(a.item); return; } attempt(a.item,g,a.tries+1); },250); }
  function attempt(item,g,tries){
   var u=new SpeechSynthesisUtterance(item.text), a={item:item,g:g,tries:tries,u:u,started:false,dead:false,rate:o.getRate()};
   cur=a; u.rate=a.rate; u.volume=1; u.lang="en-US";
   var v=tries===0?o.getVoice():null; if(v) u.voice=v;   // the retry lets the browser pick its own voice
   u.onstart=function(){ if(a.dead) return; a.started=true; clearTimeout(a.startT); if(!userPaused) armDone(a); };
   u.onend=function(){ if(a.dead) return; kill(a); cur=null; next(g); };
   u.onerror=function(e){ if(a.dead) return; var err=e&&e.error;
    if(err==="not-allowed"){ fail("tap",a); return; }
    if(!a.started&&tries<1){ retry(a); return; }
    fail(a.started?"stalled":"nostart",a); };
   if(o.onItem&&tries===0) o.onItem(item);
   try{ if(SS.paused) SS.resume(); }catch(e){}   // left paused by an earlier read, never by the student (userPaused is false here)
   SS.speak(u); armStart(a); }
  function next(g){ if(g!==gen||userPaused) return; var item=queue.shift(); if(!item){ setState("idle"); return; } attempt(item,g,0); }
  return {
   play:function(items){ stop(); queue=items.slice(); if(!queue.length) return; setState("playing"); next(gen); },
   stop:stop,
   pause:function(){ if(state!=="playing") return; userPaused=true; if(cur){ clearTimeout(cur.startT); clearTimeout(cur.doneT); } try{ SS.pause(); }catch(e){} setState("paused"); },
   resume:function(){ if(state!=="paused") return; userPaused=false; setState("playing"); try{ SS.resume(); }catch(e){}
    if(cur&&!cur.dead){ if(cur.started) armDone(cur); else armStart(cur); } else next(gen); },
   state:function(){ return state; }
  };
 }
 // Pieces of at most 200 characters: whole sentences when they fit, then whole words, then a hard cut.
 function splitForSpeech(t){
  var out=[], buf="";
  function push(s){ s=s.trim(); if(/[a-z0-9]/i.test(s)) out.push(s); }
  (t.match(/[^.!?]+[.!?]*/g)||[t]).forEach(function(p){
   if(p.length>200){ if(buf){ push(buf); buf=""; } var w="";
    p.split(/(\s+)/).forEach(function(x){ while(x.length>200){ if(w){ push(w); w=""; } push(x.slice(0,200)); x=x.slice(200); }
     if((w+x).length>200){ push(w); w=x; } else w+=x; });
    buf=w; return; }
   if((buf+p).length>200&&buf){ push(buf); buf=p; } else buf+=p; });
  if(buf) push(buf);
  return out;
 }
 // Words shown when a student cannot hear the reading.
 var CANT_HEAR="Turn up the volume. Check that sound is going to your speakers or headphones, and that this tab is not muted. On an iPhone or iPad, also try turning Silent mode off.";
 // </read-aloud-engine>
(function () {
  if (!('speechSynthesis' in window) || typeof makeSpeaker !== 'function') { var g = $('#ra-page'); if (g) g.closest('.grp').hidden = true; return; }
  var rateSel = $('#ra-rate'), curEl = null, playing = false, retryItems = null;
  try { var r0 = localStorage.getItem('ptn:rate'); if (r0) rateSel.value = r0; } catch (e) {}
  rateSel.addEventListener('change', function () { try { localStorage.setItem('ptn:rate', rateSel.value); } catch (e) {} });
  var SKIP = '[hidden],script,style,textarea,.hide,[aria-hidden="true"],.hint:empty';
  function speakable(el) {
    var out = [];
    (function walk(n) {
      if (n.nodeType === 3) { out.push(n.nodeValue); return; }
      if (n.nodeType !== 1 || n.matches(SKIP)) return;
      if (n.tagName === 'BUTTON') { if (n.classList.contains('opt')) out.push(' ' + n.getAttribute('aria-label') + '. '); return; }
      if (n.tagName === 'INPUT') { out.push(' ' + (n.value || 'blank') + ' '); return; }
      if (n.tagName.toLowerCase() === 'svg') { if (n.getAttribute('role') === 'img') out.push(' Picture: ' + (n.getAttribute('aria-label') || '') + '. '); return; }
      var blockish = /^(P|LI|TD|TH|H2|H3|H4|DIV|LABEL|SUMMARY|FIGCAPTION|CAPTION|TR)$/.test(n.tagName);
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (blockish) out.push('. ');
    })(el);
    return out.join('');
  }
  function clean(t) {
    return t.replace(/kg·m\/s/g, 'kilogram meters per second').replace(/(\d)\s*m\/s/g, '$1 meters per second').replace(/\bm\/s\b/g, 'meters per second')
      .replace(/(\d)\s*N\b/g, '$1 newtons').replace(/−/g, 'minus ').replace(/\+ direction/g, 'plus direction').replace(/\+ key/g, 'plus key').replace(/\+ is/g, 'plus is')
      .replace(/(\.\s*){2,}/g, '. ').replace(/([?!:])\s*\./g, '$1').replace(/\s+/g, ' ').trim();
  }
  var BLOCKS = 'h2,p,li,figure>svg[role=img],figcaption,table,.opt,summary,.box h4,.fb h3,label.f';
  function blocks(sec) {
    var all = $$(BLOCKS, sec).filter(function (el) { return el.getClientRects().length > 0; });
    return all.filter(function (el) { return !all.some(function (o) { return o !== el && o.contains(el); }); });
  }
  function mark(el) { if (curEl) curEl.classList.remove('reading'); curEl = el; if (el) { el.classList.add('reading'); var r = el.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  var help = $('#ra-help'), cant = $('#ra-cant');
  $('#ra-help-text').textContent = CANT_HEAR;
  function showHelp(lead) { $('#ra-help-lead').textContent = lead; help.classList.remove('hide'); cant.setAttribute('aria-expanded', 'true'); }
  function hideHelp() { help.classList.add('hide'); cant.setAttribute('aria-expanded', 'false'); }
  function setUI() { $('#ra-stop').disabled = !playing; $('#ra-page span').textContent = playing ? 'Start page over' : 'Read this page'; }
  var speaker = makeSpeaker({
    getVoice: function () {
      var vs = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); }), best = null;
      vs.forEach(function (v) { if (!best && v.localService && /en-US/i.test(v.lang)) best = v; });
      return best;
    },
    getRate: function () { return +rateSel.value || 1; },
    onItem: function (it) { if (it.el !== curEl) mark(it.el); },
    onState: function (st) { playing = st !== 'idle'; if (!playing) mark(null); setUI(); },
    onFail: function (kind, items) { retryItems = items; showHelp(kind === 'tap' ? 'Tap Try again to start the reading.' : kind === 'stalled' ? 'The reading stopped.' : 'The reading did not start.'); }
  });
  function stop() { speaker.stop(); }
  window.__raStop = stop;
  function play(els) { var items = []; els.forEach(function (el) { splitForSpeech(clean(speakable(el))).forEach(function (t) { items.push({ el: el, text: t }); }); }); hideHelp(); retryItems = null; if (items.length) speaker.play(items); }
  $('#ra-page').addEventListener('click', function () { play(blocks($('section.step.on'))); });
  $('#ra-stop').addEventListener('click', stop);
  cant.addEventListener('click', function () { if (help.classList.contains('hide')) showHelp("Can't hear the reading?"); else hideHelp(); });
  $('#ra-again').addEventListener('click', function () { var it = retryItems; hideHelp(); retryItems = null; if (it && it.length) speaker.play(it); else play(blocks($('section.step.on'))); });
})();
})();
