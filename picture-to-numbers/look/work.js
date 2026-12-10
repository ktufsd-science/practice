// KTUFSD SCIENCE WORK PAGE: one step at a time, with a folding step menu, a colored accent per part, a progress bar
// and Back/Next. Generalized from the For the Birds step code (ktufsd/for-the-birds/site/app.js) so any long student
// page can use it without copying that site's activity logic.
//
// Markup it expects (see templates/work.html):
//   <section class="step" id="s-..." data-part="Session 1, Part 1: Chickadee" data-title="Step 3: Plan" [data-accent="teal"]>
//   <nav class="side" id="sidenav"></nav>   <select id="mobsel"></select>
//   <button class="btn back" id="backbtn">  <div class="prog"><span id="progbar"></span></div>  <span id="stepnum">  <button class="btn next" id="nextbtn">
//
// PART ACCENT: a step's data-accent wins; otherwise every step in a part shares one color, and parts take the accents
// in order (teal, magenta, violet, royal, purple, then around again). The menu groups by the text of data-part before
// any comma or colon, so "Session 1, Part 1" and "Session 1, Part 2" share the "Session 1" color, as in For the Birds.
//
// Hooks for the site's own script: window.KTWork.go(i), KTWork.steps, KTWork.current(), and a "stepchange" event on
// document with detail {index, step}. Progress (current step and steps seen) is kept in this browser only.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var steps = $$('section.step');
  if (!steps.length) return;
  var ACCENTS = ['teal', 'magenta', 'violet', 'royal', 'purple'];
  var KEY = 'ktwork:' + (document.body.getAttribute('data-site') || location.pathname);
  var S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var family = function (p) { return (p || '').split(/[,:]/)[0].trim(); };

  // Accent for every step.
  var famAccent = {}, n = 0;
  steps.forEach(function (s) {
    var f = family(s.getAttribute('data-part'));
    if (!famAccent[f]) famAccent[f] = s.getAttribute('data-accent') || ACCENTS[n++ % ACCENTS.length];
    if (!s.getAttribute('data-accent')) s.setAttribute('data-accent', famAccent[f]);
  });

  // Step menu (folding groups) and the phone menu (a select with groups).
  var nav = $('#sidenav'), sel = $('#mobsel'), h = '', oh = '', last = null;
  steps.forEach(function (s, i) {
    var p = s.getAttribute('data-part') || '', t = s.getAttribute('data-title') || ('Step ' + (i + 1));
    if (p !== last) { if (last !== null) { h += '</details>'; oh += '</optgroup>'; } h += '<details><summary>' + esc(p) + '</summary>'; oh += '<optgroup label="' + esc(p) + '">'; last = p; }
    h += '<button type="button" data-i="' + i + '"><span class="dot" aria-hidden="true"></span><span>' + esc(t) + '</span></button>';
    oh += '<option value="' + i + '">' + esc(t) + '</option>';
  });
  if (nav) { nav.innerHTML = h + '</details>'; $$('button', nav).forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-i')); }); }); }
  if (sel) { sel.innerHTML = oh + '</optgroup>'; sel.addEventListener('change', function () { go(+sel.value); }); }

  var cur = 0, trail = [];
  var back = $('#backbtn'), next = $('#nextbtn'), bar = $('#progbar'), num = $('#stepnum');
  function go(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(steps.length - 1, i));
    if (!opts.init && !opts.back && i !== cur) trail.push(cur);
    if (window.__raStop) window.__raStop(); // stop the shared read aloud engine, if the page has it
    cur = i;
    steps.forEach(function (s, j) { s.classList.toggle('on', j === cur); });
    document.body.setAttribute('data-accent', steps[cur].getAttribute('data-accent'));
    S.seen = S.seen || {}; S.seen[steps[cur].id] = 1; S.cur = steps[cur].id; store();
    if (nav) {
      $$('button', nav).forEach(function (b, j) {
        b.classList.toggle('on', j === cur); b.classList.toggle('seen', !!S.seen[steps[j].id]);
        if (j === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      var on = $('button.on', nav); if (on) on.closest('details').open = true;
    }
    if (sel) sel.value = cur;
    if (bar) bar.style.width = ((cur + 1) / steps.length * 100) + '%';
    if (num) num.textContent = (cur + 1) + ' of ' + steps.length;
    if (back) back.disabled = !trail.length && cur === 0;
    if (next) { next.textContent = cur === steps.length - 1 ? 'Done' : 'Next'; next.disabled = cur === steps.length - 1; }
    if (!opts.init) {
      window.scrollTo(0, 0);
      var hd = $('h2', steps[cur]); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
      if (steps[cur].id && history.replaceState) history.replaceState(null, '', '#' + steps[cur].id);
    }
    document.dispatchEvent(new CustomEvent('stepchange', { detail: { index: cur, step: steps[cur] } }));
  }
  if (back) back.addEventListener('click', function () { go(trail.length ? trail.pop() : cur - 1, { back: true }); });
  if (next) next.addEventListener('click', function () { go(cur + 1); });
  // Links inside the page like <a href="#s-3"> jump to that step.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#s-"]'); if (!a) return;
    var k = steps.findIndex(function (s) { return '#' + s.id === a.getAttribute('href'); });
    if (k > -1) { e.preventDefault(); go(k); }
  });

  // TEXT SIZE: A- and A+ in the toolbar step the whole page between 15px and 23px, remembered in this browser.
  var size = +S.size || 17;
  function setSize(v) { size = Math.max(15, Math.min(23, v)); document.body.style.fontSize = size + 'px'; S.size = size; store(); }
  if (S.size) setSize(size);
  var dn = $('#ts-down'), up = $('#ts-up');
  if (dn) dn.addEventListener('click', function () { setSize(size - 2); });
  if (up) up.addEventListener('click', function () { setSize(size + 2); });

  // Start where the link points, else where this student left off, else the first step.
  var start = steps.findIndex(function (s) { return location.hash && '#' + s.id === location.hash; });
  if (start < 0) start = steps.findIndex(function (s) { return s.id === S.cur; });
  go(Math.max(0, start), { init: true });
  // A #s-... link would otherwise make the browser scroll past the masthead to the section; start at the top instead.
  if (start > -1 && location.hash) { window.scrollTo(0, 0); addEventListener('load', function () { window.scrollTo(0, 0); }); }
  window.KTWork = { go: go, steps: steps, current: function () { return cur; } };
})();
