// NYS Science Test Practice: launcher, test shell, review and results.
// Everything runs in the browser. Progress is saved only in this browser.
(() => {
  const h = ITEMS.h;
  const app = document.getElementById('app');
  const ZOOMS = [0.8, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const SPLITS = [30, 40, 50, 60, 70];
  const DEFAULT_SPLIT = 3;
  const ALL_TOOLS = ['calculator', 'ruler', 'protractor'];
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- storage (per-viewer convenience only) ----------
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('nysp:' + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('nysp:' + k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem('nysp:' + k); } catch (e) { } }
  };
  const freshState = () => ({ answers: {}, elim: {}, masked: {}, bookmarks: {}, notes: {}, idx: 0, scheme: 'white', zoom: 2, split: DEFAULT_SPLIT, submitted: false, selfScores: {}, accom: { masking: false, tts: false, zoom: 2 } });

  const cache = {};
  async function loadJSON(url) {
    if (cache[url]) return cache[url];
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Could not load ' + url);
    return (cache[url] = await r.json());
  }

  let T = null; // current test session
  // Grades 3, 4, 6, and 7 have no state test of their own. Their tabs list the
  // released Grade 5 or Grade 8 clusters whose science that grade has already
  // learned (the "grades" list in clusters/index.json, built by tools/build-index.js).
  const GRADE_NOTE = {
    3: 'Most question sets come from past Grade 5 state tests. Sets marked in yellow are KTUFSD practice questions. They only use science you learn in Grade 3, but the reading is written for Grade 5.',
    4: 'Most question sets come from past Grade 5 state tests. Sets marked in yellow are KTUFSD practice questions. They only use science you learn by the end of Grade 4, but the reading is written for Grade 5.',
    6: 'Most question sets come from past Grade 8 state tests. Sets marked in yellow are KTUFSD practice questions. They only use science you learn in Grade 6.',
    7: 'Most question sets come from past Grade 8 state tests. Sets marked in yellow are KTUFSD practice questions. They only use science you learn by the end of Grade 7.'
  };
  const onTab = (c, g) => (c.grades || [c.grade]).includes(g);

  // ---------- router ----------
  window.addEventListener('hashchange', route);
  route();
  function route() {
    cleanupTest();
    const m = location.hash.match(/^#\/(test|results|preview)\/([\w-]+)(?:\/(\d+))?(?:\/(key))?/);
    if (m && m[1] === 'test') startTest(m[2]);
    else if (m && m[1] === 'preview') startTest(m[2], { n: +m[3] || null, key: !!m[4] });
    else if (m && m[1] === 'results') showResults(m[2]);
    else showHome();
  }

  // ---------- home ----------
  async function showHome() {
    store.del('student'); // earlier versions saved a typed name; nothing stores one now
    document.title = 'NYS Science Test Practice';
    const grade = store.get('grade') || 5;
    app.innerHTML = '';
    const home = h('div', { class: 'home' });
    home.innerHTML = `
      <header class="home-hero"><div class="wrap">
        <h1>NYS Science Test Practice</h1>
        <p>Practice real questions from past New York State science tests on the same kind of screen you will see on test day. Use the tools at the bottom of the screen: highlighter, answer eliminator, notes, calculator, ruler, and more.</p>
      </div></header>
      <main class="home-main"><div class="wrap">
        <h2 class="step"><span>1</span> Choose your grade</h2>
        <div class="grade-tabs" role="group" aria-label="Choose your grade">
          ${[3, 4, 5, 6, 7, 8].map(g => `<button type="button" data-g="${g}" aria-pressed="${grade === g}">Grade ${g}</button>`).join('')}
        </div>
        ${GRADE_NOTE[grade] ? `<p class="grade-note">${GRADE_NOTE[grade]}</p>` : ''}
        <h2 class="step"><span>2</span> Find the questions your teacher gave you</h2>
        <label class="find"><span class="sr">Name of the question set</span>
          <input id="find" type="search" autocomplete="off" spellcheck="false" placeholder="Type the name, for example Meerkats">
        </label>
        <div class="cluster-list" id="grid" role="list"><p class="empty-note">Loading question sets...</p></div>
        <p class="home-foot">Your answers are saved only in this browser on this Chromebook. Nothing is sent anywhere. Most question sets on this site are released New York State Elementary-Level or Intermediate-Level Science Test questions (New York State Education Department). Sets marked in yellow as KTUFSD practice questions are not state test questions. The screen is modeled on the NYS computer-based test so students can practice with its tools. This site is not affiliated with NYSED, NWEA, or Questar.</p>
        <details class="privacy">
          <summary>Privacy statement</summary>
          <p>This site does not collect, store, or share any student information. There are no accounts, no logins, no name or email fields, no surveys, and no tracking or analytics of any kind. The site sets no cookies and loads nothing from other websites.</p>
          <p>While a student works, the answers, notes, and tool settings are saved in that student's own browser on that device so the work is not lost if the page closes. That information is never sent to the school, the teacher, or anyone else. It can be erased at any time with the Start over button or by clearing the browser's site data.</p>
          <p>To turn in work, the student copies a results summary and pastes it into a teacher's assignment in Canvas. The summary has no name on it. Canvas, not this site, identifies the student.</p>
          <p>This site is hosted on GitHub Pages. Like any web host, GitHub may keep standard server logs, such as the network address of a device that loads the page. This site cannot see those logs, does not use them, and has no way to connect them to a student. Text-to-speech, if a student turns it on, uses the voice built into the device or browser.</p>
          <p>Question sets labeled "Released NYS test" are released New York State Elementary-Level or Intermediate-Level Science Test questions. Sets labeled "KTUFSD practice questions" (shown in yellow) use public domain images and real data and are not official state test questions. The site is a classroom practice tool for Ken-Ton Union Free School District science students and teachers.</p>
        </details>
      </div></main>`;
    app.append(home);
    home.querySelectorAll('.grade-tabs button').forEach(b => b.addEventListener('click', () => { store.set('grade', +b.dataset.g); showHome(); }));
    const grid = home.querySelector('#grid');
    const find = home.querySelector('#find');
    const norm = t => t.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9 ]/g, '').trim();
    let list = [];
    const paint = () => {
      const q = norm(find.value);
      const shown = list.filter(c => !q || norm(c.title).includes(q) || c.title.toLowerCase().includes(find.value.trim().toLowerCase()));
      grid.innerHTML = '';
      if (!list.length) { grid.innerHTML = `<p class="empty-note">No Grade ${grade} question sets have been added yet.</p>`; return; }
      if (!shown.length) { grid.innerHTML = `<p class="empty-note">No Grade ${grade} question set matches "${esc(find.value)}". Check the spelling, or make sure you picked the right grade.</p>`; return; }
      shown.forEach(c => {
        const st = store.get('state:' + c.id);
        const inProg = st && !st.submitted && Object.keys(st.answers || {}).length;
        const done = st && st.submitted;
        const authored = c.source === 'ktufsd';
        const row = h('div', { class: 'cluster-row' + (authored ? ' authored' : ''), role: 'listitem' });
        row.innerHTML = `<div class="cr-name"><h3>${c.title}</h3>
          <div class="meta"><span class="src-tag${authored ? ' authored' : ''}">${authored ? 'KTUFSD practice questions' : 'Released NYS test'}</span> ${!authored && c.year ? `${c.year}${c.grade !== grade ? ` Grade ${c.grade}` : ''} NYS test` : ''}${c.numbers ? ` · Questions ${c.numbers}` : ''} · ${c.questions} questions</div></div>
          <div class="cr-actions"></div>`;
        const act = row.querySelector('.cr-actions');
        if (inProg) act.append(h('span', { class: 'progress-tag' }, 'In progress'));
        if (done) act.append(h('span', { class: 'progress-tag done' }, 'Submitted'));
        const go = h('button', { class: 'btn-primary', type: 'button', 'aria-label': (inProg ? 'Resume ' : 'Start ') + c.title }, inProg ? 'Resume' : 'Start');
        go.addEventListener('click', () => { location.hash = '#/test/' + c.id; });
        if (done) {
          const res = h('button', { class: 'btn-plain', type: 'button' }, 'See results');
          res.addEventListener('click', () => { location.hash = '#/results/' + c.id; });
          act.append(res);
        }
        if (inProg || done) {
          const again = h('button', { class: 'btn-plain', type: 'button' }, 'Start over');
          again.addEventListener('click', () => { if (confirm('Start "' + c.title + '" over? Your saved answers will be cleared.')) { store.del('state:' + c.id); location.hash = '#/test/' + c.id; } });
          act.append(again);
        }
        if (!done) act.append(go);
        grid.append(row);
      });
    };
    find.addEventListener('input', paint);
    find.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const first = grid.querySelector('.btn-primary');
      if (first && grid.querySelectorAll('.cluster-row').length === 1) first.click();
    });
    try {
      const idx = await loadJSON('clusters/index.json');
      list = idx.clusters.filter(c => onTab(c, grade)).sort((a, b) => norm(a.title).localeCompare(norm(b.title)));
      paint();
      find.focus();
    } catch (e) {
      grid.innerHTML = `<p class="empty-note">The list of question sets could not be loaded. Check your internet connection and refresh the page.</p>`;
    }
  }

  // ---------- modal helper ----------
  function modal(content, { onClose, closable = true, width } = {}) {
    const scrim = h('div', { class: 'scrim' });
    const m = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' });
    if (width) m.style.maxWidth = width + 'px';
    if (typeof content === 'string') m.innerHTML = content; else m.append(content);
    if (closable) {
      const x = h('button', { class: 'modal-x', type: 'button', 'aria-label': 'Close' }, ICON.close);
      x.addEventListener('click', () => { scrim.remove(); onClose && onClose(); });
      m.append(x);
    }
    scrim.append(m);
    document.body.append(scrim);
    const f = m.querySelector('button, input, select'); if (f) setTimeout(() => f.focus(), 20);
    return { scrim, m, close() { scrim.remove(); } };
  }

  // ---------- test ----------
  function cleanupTest() {
    if (!T) return;
    document.querySelectorAll('.panel, .measure, .line-reader, .tts-bar, .scrim, .dd-ghost').forEach(n => n.remove());
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    window.removeEventListener('online', T.onNet); window.removeEventListener('offline', T.onNet);
    window.removeEventListener('keydown', T.onKey);
    T = null;
  }

  // preview: open straight to question n without saving anything (teacher
  // proofreading and automated screenshots). key: show the answer key filled in.
  async function startTest(id, preview) {
    app.innerHTML = '<div class="home"><div class="home-main"><div class="wrap"><p class="empty-note">Loading test...</p></div></div></div>';
    let cl;
    try { cl = await loadJSON(`clusters/${id}/cluster.json`); }
    catch (e) { app.innerHTML = '<div class="home"><div class="home-main"><div class="wrap"><p class="empty-note">These questions could not be loaded.</p><p><a href="#/">Back to the list</a></p></div></div></div>'; return; }
    let state = preview ? null : store.get('state:' + id);
    const resuming = state && !state.submitted && (Object.keys(state.answers).length || state.idx);
    if (!state || state.submitted) { state = freshState(); if (cl.split != null) state.split = Math.max(0, SPLITS.indexOf(cl.split)) ; }
    T = { cl, id, state, base: `clusters/${id}/`, pages: {}, mode: null, open: {}, preview: !!preview, name: `Grade ${cl.grade} | ${cl.subject || 'Science'} | ${cl.title}` };
    document.title = cl.title + ' | NYS Science Test Practice';
    if (preview) {
      if (preview.key) cl.items.forEach(it => { const k = keyResponse(it); if (k != null) state.answers[it.n] = k; });
      const i = preview.n ? cl.items.findIndex(it => it.n === preview.n) : 0;
      buildShell(); go(Math.max(0, i));
      document.body.dataset.ready = '1';
    }
    else if (resuming) { buildShell(); go(state.idx); }
    else accommodations();
  }

  function save() { if (T && !T.preview) store.set('state:' + T.id, T.state); }

  // The response a student would give if they matched the key exactly.
  function keyResponse(it) {
    if (it.type === 'multi') {
      const parts = {};
      it.parts.forEach((p, i) => { const r = keyResponse(p); if (r != null) { parts[i] = r; T.state.answers[it.n + '_' + i] = r; } });
      return Object.keys(parts).length ? { parts } : null;
    }
    if (it.type === 'table' && it.key) {
      const r = {};
      Object.entries(it.key).forEach(([id, v]) => { r[id] = v === true ? true : [].concat(v)[0]; });
      return r;
    }
    if (it.type === 'cr' && it.parts) {
      const parts = {};
      it.parts.forEach((p, i) => { if (p.exemplar) parts[i] = { html: p.exemplar, text: p.exemplar }; });
      return Object.keys(parts).length ? { parts, text: it.parts.map((p, i) => `${p.label} ${p.exemplar || ''}`).join('\n') } : null;
    }
    if (it.key == null) return it.type === 'cr' && it.exemplar ? { html: it.exemplar, text: it.exemplar } : null;
    if (it.type === 'mc' || it.type === 'ms') return Array.isArray(it.key) ? [...it.key] : it.key;
    if (it.type === 'dragdrop' || it.type === 'inline') {
      const r = {}, used = new Set();
      Object.entries(it.key).forEach(([z, v]) => {
        const opts = [].concat(v);
        const pick = opts.find(o => it.reuse || !used.has(o)) || opts[0];
        used.add(pick); r[z] = pick;
      });
      return r;
    }
    return null;
  }

  function accommodations() {
    const a = T.state.accom;
    const body = h('div');
    body.innerHTML = `<h2 style="font-size:28px">Select Accommodations</h2>
      <p>Choose the tools you use on test day. On the real test, your teacher sets these for you based on your IEP or 504 plan.</p>
      <div class="accom-list">
        <div class="accom"><div class="ico">${ICON.eyeOff}</div><div><label><input type="checkbox" id="acc-mask" ${a.masking ? 'checked' : ''}> Answer masking</label><p>Hide answer choices so you can focus on one at a time. Use the eye button next to a choice to hide or show it.</p></div></div>
        <div class="accom"><div class="ico">${ICON.speaker}</div><div><label><input type="checkbox" id="acc-tts" ${a.tts ? 'checked' : ''}> Text-to-speech</label><p>Have the question or passage read aloud. Headphones are recommended.</p></div></div>
        <div class="accom"><div class="ico">${ICON.zoomPlus}</div><div><label for="acc-zoom">Initial page zoom</label><p>Sets the starting size of the text. Default is 100%.</p>
          <select id="acc-zoom">${ZOOMS.map((z, i) => `<option value="${i}" ${i === a.zoom ? 'selected' : ''}>${Math.round(z * 100)}%</option>`).join('')}</select></div></div>
      </div>
      <div class="btn-row" style="justify-content:flex-end"><button type="button" id="acc-go">Continue</button></div>`;
    const md = modal(body, { closable: false, width: 680 });
    buildShell(true);
    body.querySelector('#acc-go').addEventListener('click', () => {
      a.masking = body.querySelector('#acc-mask').checked;
      a.tts = body.querySelector('#acc-tts').checked;
      a.zoom = +body.querySelector('#acc-zoom').value;
      T.state.zoom = a.zoom;
      md.close();
      buildShell();
      directions(true);
    });
  }

  function toolsFor() {
    const g = T.cl.grade;
    const list = T.cl.tools || ALL_TOOLS;
    return list;
  }

  function buildShell(blank) {
    app.innerHTML = '';
    const shell = h('div', { class: 'tds' });
    const extra = toolsFor();
    shell.innerHTML = `
      <div class="top-bar">
        <div class="status" id="net">${ICON.check}<div>Online<small>Practice</small></div></div>
        <div class="test-name">${T.name}</div>
        <div class="top-links"><button type="button" id="dir-link">Directions</button><button type="button" id="signout">II/ Sign out</button></div>
      </div>
      ${T.cl.source === 'ktufsd' ? '<div class="authored-strip" role="note">KTUFSD practice questions</div>' : ''}
      <div class="nav-bar">
        <button class="btn-review" type="button" id="review">Review</button>
        <h1 id="qtitle" aria-live="polite"></h1>
        <div class="nav-right">
          <button class="btn-nav" type="button" id="prev" aria-label="Go to previous">${ICON.left}</button>
          <button class="btn-nav" type="button" id="next" aria-label="Go to next">${ICON.right}</button>
        </div>
      </div>
      <div class="content" id="content" data-scheme="${T.state.scheme}">
        <div class="pane pane-left" id="left" tabindex="-1" aria-label="Passage"></div>
        <div class="divider" id="divider"></div>
        <div class="pane pane-right" id="right" tabindex="-1" aria-label="Question"></div>
        <div class="split-ctl" id="splitctl">
          <button type="button" id="split-l" aria-label="Move divider left">${ICON.left}</button>
          <button type="button" class="mid" id="split-r0" aria-label="Reset divider">${ICON.reset}</button>
          <button type="button" id="split-r" aria-label="Move divider right">${ICON.right}</button>
        </div>
      </div>
      <div class="tool-bar" role="toolbar" aria-label="Test tools">
        <div class="zoom-group"><div class="zoom-btns">
          <button type="button" id="zreset" aria-label="Reset zoom">${ICON.reset}</button>
          <button type="button" id="zout" aria-label="Zoom out">${ICON.minus}</button>
          <button type="button" id="zin" aria-label="Zoom in">${ICON.plus}</button>
        </div><span>zoom</span></div>
        <button class="tool" type="button" data-tool="bookmark" aria-pressed="false">${ICON.bookmark}<span>bookmark</span></button>
        <button class="tool" type="button" data-tool="note" aria-pressed="false">${ICON.note}<span>note</span></button>
        <div class="tool-sep"></div>
        <button class="tool" type="button" data-tool="color" aria-pressed="false">${ICON.color}<span>color choices</span></button>
        <button class="tool" type="button" data-tool="highlighter" aria-pressed="false">${ICON.highlighter}<span>highlighter</span></button>
        <button class="tool" type="button" data-tool="eliminator" aria-pressed="false">${ICON.eliminator}<span>answer eliminator</span></button>
        ${extra.includes('calculator') ? `<button class="tool" type="button" data-tool="calculator" aria-pressed="false">${ICON.calculator}<span>calculator</span></button>` : ''}
        ${extra.includes('ruler') ? `<button class="tool" type="button" data-tool="ruler" aria-pressed="false">${ICON.ruler}<span>ruler</span></button>` : ''}
        ${extra.includes('protractor') ? `<button class="tool" type="button" data-tool="protractor" aria-pressed="false">${ICON.protractor}<span>protractor</span></button>` : ''}
        <button class="tool" type="button" data-tool="linereader" aria-pressed="false">${ICON.linereader}<span>line-reader</span></button>
        ${T.state.accom.tts ? `<button class="tool" type="button" data-tool="tts" aria-pressed="false">${ICON.speaker}<span>text-to-speech</span></button>` : ''}
      </div>`;
    app.append(shell);
    const $ = s => shell.querySelector(s);
    T.el = { shell, $, content: $('#content'), left: $('#left'), right: $('#right') };
    if (blank) { $('#splitctl').style.display = 'none'; return; }

    // network indicator
    T.onNet = () => {
      const on = navigator.onLine, n = $('#net');
      n.classList.toggle('off', !on);
      n.innerHTML = (on ? ICON.check : ICON.offline) + `<div>${on ? 'Online' : 'Offline'}<small>Practice</small></div>`;
    };
    window.addEventListener('online', T.onNet); window.addEventListener('offline', T.onNet);
    T.onNet();

    $('#prev').addEventListener('click', () => go(T.state.idx - 1));
    $('#next').addEventListener('click', () => go(T.state.idx + 1));
    $('#review').addEventListener('click', review);
    $('#dir-link').addEventListener('click', () => directions(false));
    $('#signout').addEventListener('click', signOut);
    $('#split-l').addEventListener('click', () => setSplit(T.state.split - 1));
    $('#split-r').addEventListener('click', () => setSplit(T.state.split + 1));
    $('#split-r0').addEventListener('click', () => setSplit(DEFAULT_SPLIT));
    $('#zreset').addEventListener('click', () => setZoom(T.state.accom.zoom));
    $('#zout').addEventListener('click', () => setZoom(T.state.zoom - 1));
    $('#zin').addEventListener('click', () => setZoom(T.state.zoom + 1));
    shell.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => toggleTool(b.dataset.tool)));

    // highlighter: mouseup/touchend inside panes
    const hlUp = () => {
      if (T.mode !== 'highlighter') return;
      const pane = T.el.content;
      setTimeout(() => TOOLS.highlightSelection(pane), 0);
    };
    T.el.content.addEventListener('mouseup', hlUp);
    T.el.content.addEventListener('touchend', hlUp);
    T.el.content.addEventListener('click', e => {
      if (T.mode !== 'highlighter') return;
      const mk = e.target.closest('mark.hl');
      if (mk && window.getSelection().isCollapsed) TOOLS.unhighlight(mk);
    });

    T.onKey = e => {
      if (e.target.closest && e.target.closest('.cr-edit, input, select, textarea')) return;
      if (document.querySelector('.scrim')) return;
      if (e.altKey && e.key === 'ArrowRight') { go(T.state.idx + 1); e.preventDefault(); }
      if (e.altKey && e.key === 'ArrowLeft') { go(T.state.idx - 1); e.preventDefault(); }
    };
    window.addEventListener('keydown', T.onKey);

    setSplit(T.state.split, true);
  }

  function setSplit(i, quiet) {
    i = Math.max(0, Math.min(SPLITS.length - 1, i));
    T.state.split = i;
    T.el.content.style.setProperty('--split', SPLITS[i] + '%');
    const ctl = T.el.$('#splitctl');
    requestAnimationFrame(() => {
      const d = T.el.$('#divider').getBoundingClientRect(), c = T.el.content.getBoundingClientRect();
      ctl.style.left = (d.left - c.left + d.width / 2) + 'px';
    });
    T.el.$('#split-l').disabled = i === 0;
    T.el.$('#split-r').disabled = i === SPLITS.length - 1;
    if (!quiet) save();
  }

  function setZoom(i) {
    i = Math.max(0, Math.min(ZOOMS.length - 1, i));
    T.state.zoom = i;
    T.el.content.querySelectorAll('.pane-inner').forEach(p => { p.style.zoom = ZOOMS[i]; });
    T.el.$('#zout').disabled = i === 0;
    T.el.$('#zin').disabled = i === ZOOMS.length - 1;
    save();
  }

  // Build and cache the two panes for an item so highlights, eliminated
  // choices, and drag placements stay put while moving between questions.
  function page(idx) {
    if (T.pages[idx]) return T.pages[idx];
    const item = T.cl.items[idx];
    const left = h('div', { class: 'pane-inner' });
    left.append(h('p', { class: 'dir-label' }, 'Directions'));
    left.append(h('p', { class: 'dir-text', 'data-read': '1' }, T.cl.directions));
    (item.stimulus || []).forEach((sid, k) => {
      if (k > 0) left.append(h('div', { class: 'stim-sep' }));
      (T.cl.stimuli[sid] || []).forEach(b => left.append(block(b)));
    });
    const right = h('div', { class: 'pane-inner' });
    right.append(ITEMS.render(item, {
      state: T.state, base: T.base, accom: T.state.accom,
      mode: () => T.mode,
      onChange: () => { save(); paintNav(); }
    }));
    right.querySelectorAll('img').forEach(im => im.setAttribute('draggable', 'false'));
    return (T.pages[idx] = { left, right, single: !(item.stimulus || []).length && item.fullWidth });
  }

  // Table cells are HTML strings or {html, th, rowspan, colspan, align, style}.
  // rowStyles: {rowIndex: css} styles a whole row (e.g. a heavier rule).
  function tableEl(b) {
    const t = h('table', { class: 'stim-table' + (b.compact ? ' compact' : '') });
    if (b.caption) t.append(h('caption', { class: 'fig-cap' }, b.caption));
    const esc2 = v => String(v).replace(/"/g, '&quot;');
    const rows = b.rows.map((r, i) => {
      const cells = r.map((c, j) => {
        const o = (c && typeof c === 'object') ? c : { html: c == null ? '' : c };
        const head = o.th != null ? o.th : ((i === 0 && b.header !== false) || (j === 0 && b.rowHeaders));
        const tag = head ? 'th' : 'td';
        const st = [o.align ? `text-align:${o.align}` : '', o.valign ? `vertical-align:${o.valign}` : '', o.style || ''].filter(Boolean).join(';');
        return `<${tag}${o.rowspan ? ` rowspan="${o.rowspan}"` : ''}${o.colspan ? ` colspan="${o.colspan}"` : ''}${st ? ` style="${esc2(st)}"` : ''}>${o.html}</${tag}>`;
      }).join('');
      const rs = b.rowStyles && b.rowStyles[i];
      return `<tr${rs ? ` style="${esc2(rs)}"` : ''}>${cells}</tr>`;
    }).join('');
    t.insertAdjacentHTML('beforeend', rows);
    return t;
  }
  function figureEl(b) {
    const f = h('figure', { class: 'fig' });
    const cap = b.caption ? h('div', { class: 'fig-cap', 'data-read': '1' }, b.caption) : null;
    if (cap && !b.captionBelow) f.append(cap);
    f.append(h('img', { src: T.base + b.src, alt: b.alt || '', style: b.width ? `width:${b.width}px` : null, draggable: 'false' }));
    if (cap && b.captionBelow) { cap.classList.add('below'); f.append(cap); }
    return f;
  }
  function block(b) {
    switch (b.type) {
      case 'title': return h('p', { class: 'stim-title', 'data-read': '1' }, b.text);
      case 'subtitle': return h('p', { class: 'stim-sub', 'data-read': '1' }, b.text);
      case 'p': return h('p', { class: 'stim-p', 'data-read': '1' }, b.html);
      case 'list': { const u = h(b.ordered ? 'ol' : 'ul', { class: 'stim-list', 'data-read': '1' }); b.items.forEach(t => u.append(h('li', {}, t))); return u; }
      case 'table': return tableEl(b);
      case 'figure': return figureEl(b);
      case 'figures': {
        // side-by-side figures, as printed in the booklet; wraps on narrow panes
        const row = h('div', { class: 'fig-row' });
        if (b.caption) row.append(h('div', { class: 'fig-cap fig-row-cap', 'data-read': '1' }, b.caption));
        b.items.forEach(x => row.append(figureEl(x)));
        return row;
      }
      case 'html': return h('div', { 'data-read': '1' }, b.html);
      default: return h('div');
    }
  }

  function go(idx) {
    const n = T.cl.items.length;
    if (idx < 0 || idx >= n) return;
    closeTransient();
    T.state.idx = idx;
    const p = page(idx);
    const { left, right, content } = T.el;
    left.replaceChildren(p.left);
    right.replaceChildren(p.right);
    content.classList.toggle('single', !!p.single);
    left.scrollTop = 0; right.scrollTop = 0;
    setZoom(T.state.zoom);
    paintNav();
    if (T.open.note) { toggleTool('note'); toggleTool('note'); }
    save();
  }

  function paintNav() {
    const $ = T.el.$, i = T.state.idx, n = T.cl.items.length, item = T.cl.items[i];
    $('#qtitle').textContent = 'Question ' + item.n;
    $('#prev').disabled = i === 0;
    $('#next').disabled = i === n - 1;
    $('#review').textContent = i === n - 1 ? 'Review & Submit' : 'Review';
    const bm = !!T.state.bookmarks[item.n];
    const bb = T.el.shell.querySelector('[data-tool="bookmark"]');
    bb.classList.toggle('active', bm); bb.setAttribute('aria-pressed', bm);
    bb.firstElementChild.outerHTML = bm ? ICON.bookmarkFilled : ICON.bookmark;
  }

  function closeTransient() {
    if (T.open.color) { T.open.color.remove(); T.open.color = null; setActive('color', false); }
  }
  function setActive(tool, on) {
    const b = T.el.shell.querySelector(`[data-tool="${tool}"]`);
    if (b) { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }
  }

  function toggleTool(tool) {
    const item = T.cl.items[T.state.idx];
    const o = T.open;
    switch (tool) {
      case 'bookmark':
        if (T.state.bookmarks[item.n]) delete T.state.bookmarks[item.n]; else T.state.bookmarks[item.n] = true;
        paintNav(); save(); return;
      case 'highlighter':
      case 'eliminator': {
        const other = tool === 'highlighter' ? 'eliminator' : 'highlighter';
        T.mode = T.mode === tool ? null : tool;
        setActive(tool, T.mode === tool); setActive(other, false);
        T.el.content.classList.toggle('tool-highlighter', T.mode === 'highlighter');
        T.el.content.classList.toggle('tool-eliminator', T.mode === 'eliminator');
        if (T.mode === 'highlighter') TOOLS.highlightSelection(T.el.content);
        return;
      }
      case 'color':
        if (o.color) { o.color.remove(); o.color = null; setActive('color', false); return; }
        o.color = TOOLS.colorPanel(T.state.scheme, id => { T.state.scheme = id; T.el.content.dataset.scheme = id; save(); }, () => toggleTool('color'));
        setActive('color', true); return;
      case 'note':
        if (o.note) { o.note.remove(); o.note = null; setActive('note', false); return; }
        o.note = TOOLS.notePanel(item.n, T.state.notes[item.n], html => { if (html) T.state.notes[item.n] = html; else delete T.state.notes[item.n]; save(); }, () => toggleTool('note'));
        setActive('note', true); return;
      case 'calculator':
        if (o.calculator) { o.calculator.remove(); o.calculator = null; setActive(tool, false); return; }
        o.calculator = TOOLS.calculator(() => toggleTool('calculator'), T.cl.grade === 5 ? 'basic' : 'scientific');
        setActive(tool, true); return;
      case 'ruler':
      case 'protractor':
        if (o[tool]) { o[tool].remove(); o[tool] = null; setActive(tool, false); return; }
        o[tool] = TOOLS.measureTool(tool, () => toggleTool(tool));
        setActive(tool, true); return;
      case 'linereader':
        if (o.linereader) { o.linereader.remove(); o.linereader = null; setActive(tool, false); return; }
        o.linereader = TOOLS.lineReader(T.el.content, () => toggleTool('linereader'));
        setActive(tool, true); return;
      case 'tts':
        if (o.tts) { o.tts.remove(); o.tts = null; setActive(tool, false); return; }
        o.tts = TOOLS.ttsBar(() => readable(T.el.right), () => readable(T.el.left), () => toggleTool('tts'));
        setActive(tool, true); return;
    }
  }
  function readable(root) {
    const parts = [...root.querySelectorAll('[data-read], .choice')].filter(n => !n.parentElement.closest('[data-read]'));
    return parts.map(n => n.classList.contains('choice') ? 'Choice ' + n.dataset.letter + '. ' + n.querySelector('.choice-body').innerText : n.innerText).join('. ');
  }

  // ---------- directions ----------
  function directions(first) {
    const extra = toolsFor();
    const tb = (ico, label) => `<div class="ico">${ico}<span>${label}</span></div>`;
    const slides = [
      `<h2>${T.name}</h2><p>These directions will help you learn about how to take your test.</p>`,
      `<h2>Information area</h2><h3>Online/Offline Indicator</h3>
       <div class="row"><div class="ico">${ICON.check}</div><div>The checkmark means you are working online.</div></div>
       <div class="row"><div class="ico">${ICON.offline}</div><div>The X means you are offline. Your answers are still saved on this Chromebook.</div></div>
       <h3>Directions and Pause/Sign out</h3>
       <div class="row"><div class="ico"><span>Directions</span></div><div>Opens these directions again at any time during your test.</div></div>
       <div class="row"><div class="ico"><span>II/ Sign out</span></div><div>Pauses and signs out of your test without submitting it. You can come back and pick up where you left off.</div></div>`,
      `<h2>Navigation area</h2><h3>Review screen</h3>
       <div class="row"><div class="ico"><span>Review</span></div><div>Shows your progress and lets you jump to any question. This is also where you submit your test when you are finished.</div></div>
       <h3>Navigation buttons</h3>
       <div class="row">${tb(ICON.right, 'next')}<div>Moves you forward one question.</div></div>
       <div class="row">${tb(ICON.left, 'previous')}<div>Moves you back one question.</div></div>`,
      `<h2>Split screen controls</h2><p>Many questions are split into two sides. The information you need is on the left and the question is on the right.</p>
       <div class="row">${tb(ICON.left, '')}<div>Moves the dividing line to the left.</div></div>
       <div class="row">${tb(ICON.right, '')}<div>Moves the dividing line to the right.</div></div>
       <div class="row">${tb(ICON.reset, '')}<div>Moves the dividing line back to where it started.</div></div>`,
      `<h2>Test tools</h2>
       <div class="row">${tb(ICON.plus, 'zoom')}<div>Zoom in and zoom out change the size of the test. The reset button returns to the original size.</div></div>
       <div class="row">${tb(ICON.bookmark, 'bookmark')}<div>Marks a question you want to come back to. Bookmarked questions show on the review screen.</div></div>
       <div class="row">${tb(ICON.note, 'note')}<div>Opens a place to type a note to yourself. Questions with notes show on the review screen.</div></div>`,
      `<h2>Test tools</h2>
       <div class="row">${tb(ICON.color, 'color choices')}<div>Changes the background color, or switches to white text on black.</div></div>
       <div class="row">${tb(ICON.highlighter, 'highlighter')}<div>Turn it on, then select words to highlight them. Press a highlight with the highlighter on to clear it.</div></div>
       <div class="row">${tb(ICON.eliminator, 'answer eliminator')}<div>Turn it on, then press an answer choice to cross it out. Press it again to bring it back.</div></div>
       <div class="row">${tb(ICON.linereader, 'line-reader')}<div>Covers the rest of the screen so you can focus on one part at a time. Drag it to move it. Drag the yellow tabs to make it taller or shorter.</div></div>`,
      extra.length ? `<h2>Test tools</h2>
       ${extra.includes('calculator') ? `<div class="row">${tb(ICON.calculator, 'calculator')}<div>Opens a ${T.cl.grade === 5 ? 'four-function' : 'scientific'} calculator. Drag the top bar to move it.</div></div>` : ''}
       ${extra.includes('ruler') ? `<div class="row">${tb(ICON.ruler, 'ruler')}<div>Opens a ruler in centimeters and inches. Drag to move it. Use the round button to turn it.</div></div>` : ''}
       ${extra.includes('protractor') ? `<div class="row">${tb(ICON.protractor, 'protractor')}<div>Opens a protractor for measuring angles. Drag to move it. Use the round button to turn it.</div></div>` : ''}
       <p><b>End Directions</b></p>` : `<h2>End Directions</h2>`
    ];
    let i = 0;
    const body = h('div', { class: 'dir-slide' });
    const nav = h('div', { class: 'modal-nav' });
    const prev = h('button', { type: 'button', 'aria-label': 'Previous page' }, ICON.left);
    const next = h('button', { type: 'button', 'aria-label': 'Next page' }, ICON.right);
    nav.append(prev, next);
    const wrap = h('div'); wrap.append(body, nav);
    const md = modal(wrap, { onClose: () => { if (first) waitToStart(); }, width: 560 });
    const paint = () => { body.innerHTML = slides[i]; prev.disabled = i === 0; };
    prev.addEventListener('click', () => { if (i > 0) { i--; paint(); } });
    next.addEventListener('click', () => {
      if (i < slides.length - 1) { i++; paint(); }
      else { md.close(); if (first) waitToStart(); }
    });
    paint();
  }

  function waitToStart() {
    const body = h('div', { style: 'text-align:center' });
    body.innerHTML = `<h2>Wait to start</h2><div class="wait-ico">${ICON.check}</div><p>Wait until your teacher tells you to start the test.</p>
      <div class="btn-row"><button type="button" id="w-exit">Exit</button><button type="button" id="w-start">Start test</button></div>`;
    const md = modal(body, { closable: false, width: 380 });
    body.querySelector('#w-exit').addEventListener('click', () => { md.close(); location.hash = '#/'; });
    body.querySelector('#w-start').addEventListener('click', () => { md.close(); go(0); });
  }

  // ---------- review ----------
  function review() {
    let filter = 'unanswered';
    const items = T.cl.items;
    const answered = it => ITEMS.isAnswered(it, T.state.answers[it.n]);
    const body = h('div', { class: 'review' });
    const md = modal(body, { width: 720 });
    const paint = () => {
      const counts = {
        unanswered: items.filter(it => !answered(it)).length,
        answered: items.filter(answered).length,
        bookmarked: items.filter(it => T.state.bookmarks[it.n]).length,
        notes: items.filter(it => T.state.notes[it.n]).length
      };
      const match = it => filter === 'unanswered' ? !answered(it) : filter === 'answered' ? answered(it) : filter === 'bookmarked' ? T.state.bookmarks[it.n] : T.state.notes[it.n];
      body.innerHTML = `<h1>Review</h1><p>Be sure you have answered all of the questions. Click on a question number to go back to it.</p>
        <button type="button" class="submit" id="rv-submit">Submit test</button>
        <h2>Test questions</h2>
        <div class="review-tabs" role="group" aria-label="Filter questions">
          <button type="button" data-f="unanswered" aria-pressed="${filter === 'unanswered'}">Unanswered (${counts.unanswered})</button>
          <button type="button" data-f="answered" aria-pressed="${filter === 'answered'}">Answered (${counts.answered})</button>
          <button type="button" data-f="bookmarked" aria-pressed="${filter === 'bookmarked'}">${ICON.bookmarkFilled}Bookmarked (${counts.bookmarked})</button>
          <button type="button" data-f="notes" aria-pressed="${filter === 'notes'}">${ICON.note}Notes (${counts.notes})</button>
        </div>
        <div class="review-grid"></div>`;
      const grid = body.querySelector('.review-grid');
      items.forEach((it, i) => {
        const b = h('button', { type: 'button', class: match(it) ? 'match' : '', 'aria-label': `Question ${it.n}, ${answered(it) ? 'answered' : 'unanswered'}${T.state.bookmarks[it.n] ? ', bookmarked' : ''}` }, `<span>${it.n}</span>`);
        if (T.state.bookmarks[it.n]) b.insertAdjacentHTML('beforeend', `<span class="flag">${ICON.bookmarkFilled}</span>`);
        b.addEventListener('click', () => { md.close(); go(i); });
        grid.append(b);
      });
      body.querySelectorAll('.review-tabs button').forEach(b => b.addEventListener('click', () => { filter = b.dataset.f; paint(); }));
      body.querySelector('#rv-submit').addEventListener('click', () => { md.close(); confirmSubmit(counts.unanswered); });
    };
    paint();
  }

  function confirmSubmit(unans) {
    const body = h('div', { style: 'text-align:center' });
    body.innerHTML = `<h2>Submit test?</h2>
      <p>${unans ? `You have <b>${unans}</b> unanswered question${unans > 1 ? 's' : ''}. ` : ''}After you submit, you cannot change your answers.</p>
      <div class="btn-row"><button type="button" id="s-no">Go back</button><button type="button" id="s-yes">Submit</button></div>`;
    const md = modal(body, { width: 440 });
    body.querySelector('#s-no').addEventListener('click', () => md.close());
    body.querySelector('#s-yes').addEventListener('click', () => {
      md.close();
      T.state.submitted = true;
      T.state.submittedAt = new Date().toISOString();
      save();
      location.hash = '#/results/' + T.id;
    });
  }

  function signOut() {
    const body = h('div', { style: 'text-align:center' });
    body.innerHTML = `<h2>Pause test?</h2><p>Your answers are saved on this Chromebook. You can come back and finish later.</p>
      <div class="btn-row"><button type="button" id="p-no">Keep working</button><button type="button" id="p-yes">Pause and sign out</button></div>`;
    const md = modal(body, { width: 420 });
    body.querySelector('#p-no').addEventListener('click', () => md.close());
    body.querySelector('#p-yes').addEventListener('click', () => { md.close(); save(); location.hash = '#/'; });
  }

  // ---------- results ----------
  // The results page has one job first: get the student to copy their results
  // into the Canvas quiz. Score and the copy steps sit at the top; skill areas
  // and a look back at each question follow. Written answers are scored by the
  // teacher in Canvas, not by the student. The copied text carries a teacher
  // section built from the per-question "teacher" notes in cluster.json.
  // Everything is computed in this browser; nothing is sent.
  async function showResults(id) {
    let cl;
    try { cl = await loadJSON(`clusters/${id}/cluster.json`); } catch (e) { location.hash = '#/'; return; }
    const st = store.get('state:' + id);
    if (!st || !st.submitted) { location.hash = '#/test/' + id; return; }
    document.title = 'Results: ' + cl.title;
    const showKey = cl.showKeyAfterSubmit !== false;
    const res = cl.items.map(it => ({ it, r: st.answers[it.n], s: ITEMS.score(it, st.answers[it.n]) }));
    const itemPts = it => it.points || 1;
    // Anything the computer cannot fully check (a written answer, or a typed
    // table answer the key does not list) goes to the teacher.
    const hasWritten = it => it.type === 'multi' ? it.parts.some(hasWritten) : (it.type === 'cr' || it.scoring === 'self' || it.key == null);
    const forTeacher = x => x.s === 'self';
    // Points earned, or null while the teacher still has to score it.
    const earned = x => x.s === 'correct' ? itemPts(x.it) : forTeacher(x) ? null : 0;
    const teacherItems = res.filter(forTeacher);
    const totalPts = cl.items.reduce((a, it) => a + itemPts(it), 0);
    const gotPts = res.reduce((a, x) => a + (earned(x) || 0), 0);
    const teacherPts = teacherItems.reduce((a, x) => a + itemPts(x.it), 0);
    const plain = html => { const d = h('div'); d.innerHTML = String(html || ''); d.querySelectorAll('p, div, br, li, td').forEach(n => n.after(' ')); return d.textContent.replace(/\s+/g, ' ').trim(); };
    const qRange = `questions ${cl.items[0].n} to ${cl.items[cl.items.length - 1].n}`;

    // Skill-area groups (NYSED evidence statements from the Educator Guide).
    const evidence = (window.PE_FEEDBACK && PE_FEEDBACK[cl.grade <= 5 ? 5 : 8]) || [];
    const groups = [];
    res.forEach(x => {
      const ev = evidence.find(e => e.pes.includes(x.it.pe));
      const key = ev ? ev.text : 'other:' + x.it.pe;
      let g = groups.find(y => y.key === key);
      if (!g) { g = { key, ev, pes: [], items: [] }; groups.push(g); }
      if (!g.pes.includes(x.it.pe)) g.pes.push(x.it.pe);
      g.items.push(x);
    });

    // ----- what the student pastes into Canvas: a scorecard for SpeedGrader -----
    // Teachers read 20 or more of these at a time, so it is built for a glance:
    // score, one chip per question (color plus a check or cross, so it still reads
    // if Canvas drops the color), then one row per miss with a short reason from
    // the item's teacher.tags / teacher.tag. Written answers show the student's
    // words, what full credit needs, and a "Likely 0" flag when the answer is
    // missing every keyword of a required group (teacher.flag). The flag never
    // awards credit. Two versions are copied: formatted HTML and plain text.
    const tN = it => it.teacher || {};
    const writtenText = (it, r) => {
      if (!r) return '';
      if (it.type === 'multi') return it.parts.map((p, i) => writtenText(p, r.parts && r.parts[i])).filter(Boolean).join(' ');
      return it.type === 'cr' ? String(r.text || '').trim() : '';
    };
    const likelyZero = x => {
      const f = tN(x.it).flag, txt = writtenText(x.it, x.r).toLowerCase();
      if (!f || !f.groups) return null;
      return f.groups.some(g => !g.some(w => txt.includes(w))) ? f.say : null;
    };
    const reasonFor = x => {
      const n = tN(x.it);
      if (x.s === 'blank') return 'Left blank';
      if (x.it.type === 'mc') return (n.tags && n.tags[x.r]) || `Chose ${x.r}, correct is ${x.it.key}`;
      return n.tag || 'Incorrect';
    };
    const setLabel = cl.source === 'ktufsd'
      ? `${cl.title} (Grade ${cl.grade}, KTUFSD practice questions)`
      : `${cl.title} (${cl.year}, Grade ${cl.grade})`;
    const autoMax = totalPts - teacherPts;
    const enterLine = teacherItems.length
      ? `Enter in Canvas: ${gotPts}, plus up to ${teacherPts} for ${teacherItems.map(x => 'Q' + x.it.n).join(', ')}`
      : `Enter in Canvas: ${gotPts}`;
    const missRows = res.filter(x => x.s === 'incorrect' || (x.s === 'blank' && earned(x) === 0));
    const okNums = res.filter(x => x.s === 'correct').map(x => 'Q' + x.it.n);

    const buildPlain = () => {
      const L = [];
      L.push(`SCORE ${gotPts}/${autoMax}${teacherItems.length ? ` + ${teacherPts} to grade` : ''}  ${setLabel}`);
      L.push(enterLine);
      missRows.forEach(x => L.push(`${x.s === 'blank' ? '-' : 'X'}  Q${x.it.n}${x.it.type === 'mc' && x.s !== 'blank' ? ` (${x.r})` : ''}  ${reasonFor(x)}`));
      teacherItems.forEach(x => {
        L.push(`?  Q${x.it.n}  "${writtenText(x.it, x.r) || ITEMS.describe(x.it, x.r)}"`);
        if (tN(x.it).needs) L.push(`        Full credit needs: ${tN(x.it).needs}`);
        const z = likelyZero(x); if (z) L.push(`        Likely 0: ${z}`);
      });
      if (okNums.length) L.push(`OK ${okNums.join(', ')}`);
      return L.join('\n');
    };

    const CHIP = {
      correct: ['#1f7a3a', '#e6f4ea', '#9fd1ae', '✓'],
      incorrect: ['#b3261e', '#fdecea', '#f0a9a3', '✗'],
      self: ['#8a5a00', '#fff4d6', '#e9c97a', '?'],
      blank: ['#5f6b73', '#eef1f3', '#c9d0d4', '–']
    };
    const buildHTML = () => {
      const chips = res.map(x => {
        const [fg, bg, bd, mark] = CHIP[x.s] || CHIP.blank;
        return `<span style="display:inline-block;font-weight:bold;font-size:12px;padding:1px 7px;margin:0 3px 3px 0;border-radius:10px;border:1px solid ${bd};background:${bg};color:${fg}">${x.it.n} ${mark}</span>`;
      }).join('');
      const td = 'padding:4px 8px;border-top:1px solid #e3e6e8;vertical-align:top';
      const rows = missRows.map(x => `<tr><td style="${td};white-space:nowrap;width:1%"><b>Q${x.it.n}</b>${x.it.type === 'mc' && x.s !== 'blank' ? ` <span style="color:#6b7780">(${esc(x.r)})</span>` : ''}</td><td style="${td}">${esc(reasonFor(x))}</td></tr>`)
        .concat(teacherItems.map(x => {
          const z = likelyZero(x), n = tN(x.it);
          return `<tr><td style="${td};white-space:nowrap;width:1%"><b>Q${x.it.n}</b> <span style="color:#8a5a00">to grade</span></td><td style="${td}"><i>"${esc(writtenText(x.it, x.r) || ITEMS.describe(x.it, x.r))}"</i>`
            + (n.needs ? `<br><span style="color:#5f6b73">Full credit needs: ${esc(n.needs)}</span>` : '')
            + (z ? `<br><b style="color:#b3261e">Likely 0: ${esc(z)}</b>` : '') + '</td></tr>';
        })).join('');
      return `<div style="border:1px solid #cfd6db;padding:8px 10px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.4;max-width:640px">`
        + `<div><span style="display:inline-block;background:#394b58;color:#ffffff;font-weight:bold;font-size:20px;padding:2px 10px;border-radius:4px;margin:0 8px 4px 0">${gotPts}/${autoMax}${teacherItems.length ? ` <span style="font-size:12px">+${teacherPts} to grade</span>` : ''}</span>${chips}</div>`
        + `<div style="font-size:12px;color:#5f6b73;margin:2px 0 4px">${esc(setLabel)} &middot; ${esc(enterLine)}</div>`
        + (rows ? `<table style="border-collapse:collapse;width:100%">${rows}</table>` : `<div style="color:#1f7a3a;font-weight:bold">All correct</div>`)
        + `</div>`;
    };

    app.innerHTML = '';
    const page = h('div', { class: 'results' });
    const wrap = h('div', { class: 'wrap' });
    page.append(wrap);
    app.append(page);

    // ----- top card: score, then the two turn-in steps -----
    const card = h('section', { class: 'score-card turnin' });
    const scoreLine = !showKey
      ? `<p class="score-sub">You answered ${res.filter(x => x.s !== 'blank').length} of ${cl.items.length} questions.</p>`
      : teacherItems.length
        ? `<p class="score-big">${gotPts} / ${totalPts - teacherPts} points</p>
           <p class="score-sub">Your teacher will score your written answer${teacherItems.length === 1 ? '' : 's'} (${teacherPts} more point${teacherPts === 1 ? '' : 's'}).</p>`
        : `<p class="score-big">${gotPts} / ${totalPts} points</p>`;
    card.innerHTML = `<h2>You finished ${esc(cl.title)}</h2>
      ${cl.source === 'ktufsd' ? '<p class="authored-strip in-card" role="note">KTUFSD practice questions</p>' : ''}
      ${scoreLine}
      <div class="turnin-box">
        <h3>Turn in your results</h3>
        <ol class="turnin-steps">
          <li><span>Press the yellow button.</span>
            <button type="button" class="btn-copy" id="r-copy">Copy my results</button>
            <span class="send-status" role="status" id="r-copy-msg"></span></li>
          <li><span>Go back to your <b>Canvas quiz</b> tab. Click in the answer box and paste (<kbd>Ctrl</kbd> + <kbd>V</kbd>). Then submit the quiz.</span></li>
        </ol>
        <details class="turnin-text">
          <summary>See what you are turning in</summary>
          <div class="send-preview" aria-label="Your results"></div>
        </details>
      </div>`;
    wrap.append(card);
    const prev = card.querySelector('.send-preview'), msg = card.querySelector('#r-copy-msg'), det = card.querySelector('details');
    prev.innerHTML = buildHTML();
    const COPIED = 'Copied! Now go back to your Canvas quiz and paste.';
    card.querySelector('#r-copy').addEventListener('click', async () => {
      const html = buildHTML(), plain = buildPlain();
      prev.innerHTML = html;
      try {
        // Formatted and plain together: Canvas keeps the scorecard, and anything
        // that strips formatting still gets the readable plain version.
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' })
        })]);
        msg.textContent = COPIED;
      } catch (e) {
        try { await navigator.clipboard.writeText(plain); msg.textContent = COPIED; return; } catch (e2) { }
        det.open = true;
        const range = document.createRange(); range.selectNodeContents(prev);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        const ok = document.execCommand && document.execCommand('copy');
        msg.textContent = ok ? COPIED : 'Your results below are selected. Press Ctrl + C to copy them.';
      }
    });

    if (!showKey) {
      wrap.append(h('p', { class: 'res-foot' }, 'Your teacher will go over the answers with you.'));
    }

    // ----- how you did, by skill area -----
    let siteIndex = [];
    try { siteIndex = (await loadJSON('clusters/index.json')).clusters || []; } catch (e) { }
    const jump = n => { const t = document.getElementById('res-q' + n); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    if (showKey) {
      const topics = h('section', { class: 'score-card topics' });
      topics.innerHTML = `<h2>How you did</h2>
        <p class="topic-lead">Each row is one skill the state test checks.</p>`;
      groups.forEach(g => {
        const pts = g.items.map(earned), pending = pts.some(p => p == null);
        const got = pts.reduce((a, p) => a + (p || 0), 0), max = g.items.reduce((a, x) => a + itemPts(x.it), 0);
        const state = pending ? ['blank', 'Teacher will score'] : got === max ? ['ok', 'You got it'] : got === 0 ? ['no', 'Needs another look'] : ['self', 'Partly there'];
        const row = h('div', { class: 'topic' });
        row.innerHTML = `<div class="topic-head"><span class="topic-dom">${g.ev ? esc(g.ev.domain) : 'Other skills'}</span><span class="res-tag ${state[0]}">${state[1]}</span></div>
          <div class="topic-text">${g.ev ? esc(g.ev.text) : 'Questions on ' + esc(g.pes.join(', '))}</div>
          <div class="topic-meta">Question${g.items.length === 1 ? '' : 's'} <span class="qlinks"></span></div>`;
        const ql = row.querySelector('.qlinks');
        g.items.forEach((x, i) => {
          const b = h('button', { type: 'button', class: 'link-btn' }, String(x.it.n));
          b.addEventListener('click', () => jump(x.it.n));
          ql.append(b); if (i < g.items.length - 1) ql.append(', ');
        });
        if (!pending && got < max) {
          const tab = siteIndex.some(c => c.id === id && onTab(c, store.get('grade'))) ? store.get('grade') : cl.grade;
          const more = siteIndex.filter(c => c.id !== id && onTab(c, tab) && (c.pes || []).some(p => g.pes.includes(p))).slice(0, 3);
          if (more.length) {
            const next = h('div', { class: 'topic-next' }, '<b>More practice on this skill:</b> ');
            more.forEach((c, i) => {
              const b = h('button', { type: 'button', class: 'link-btn' }, `${c.title} (${c.year || 'KTUFSD'})`);
              b.addEventListener('click', () => { location.hash = '#/test/' + c.id; });
              next.append(b); if (i < more.length - 1) next.append(', ');
            });
            row.append(next);
          }
        }
        topics.append(row);
      });
      wrap.append(topics);
      wrap.append(h('h2', { class: 'res-heading' }, 'Look back at each question'));
    }

    // ----- each question -----
    const TAG = { correct: ['ok', 'Correct'], incorrect: ['no', 'Incorrect'], self: ['blank', 'Teacher will score'], blank: ['blank', 'Not answered'] };
    if (showKey) res.forEach(({ it, r, s }) => {
      const el = h('article', { class: 'res-item', id: 'res-q' + it.n });
      const tag = TAG[s];
      const stemTxt = h('div'); stemTxt.innerHTML = it.stem;
      stemTxt.querySelectorAll('table, img, figure, svg').forEach(n => n.remove());
      stemTxt.querySelectorAll('p, div, br, li').forEach(n => n.after(' '));
      el.innerHTML = `<header><h3>Question ${it.n}</h3><span class="res-tag ${tag[0]}">${tag[1]}</span></header>
        <div class="res-stem">${stemTxt.textContent.replace(/\s+/g, ' ').trim()}</div>`;
      if (it.type === 'cr') el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Your answer:</b></div><div class="res-student"></div>`);
      else el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Your answer:</b> <span class="ya"></span></div>`);
      el.querySelector('.res-student, .ya').textContent = ITEMS.describe(it, r);
      const k = ITEMS.describeKey(it);
      if (k && it.scoring !== 'self') el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Correct answer:</b> ${k}</div>`);
      if (it.rubric) el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>What a full answer needs:</b></div><ul class="res-rubric">${it.rubric.map(x => `<li>${x}</li>`).join('')}</ul>`);
      if (it.exemplar) el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Example answer:</b> ${it.exemplar}</div>`);
      if (it.exemplarImage) el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Example answer:</b><br><img src="clusters/${id}/${it.exemplarImage}" alt="Example correct response" style="max-width:100%;border:1px solid #ccc;margin-top:6px"></div>`);
      if (it.explanation) el.insertAdjacentHTML('beforeend', `<div class="res-row"><b>Why:</b> ${it.explanation}</div>`);
      wrap.append(el);
    });

    // ----- bottom: leave or retry, kept away from the turn-in steps -----
    const foot = h('div', { class: 'res-actions' });
    foot.innerHTML = `<button type="button" class="btn-plain" id="r-home">Back to the list</button>
      <button type="button" class="btn-plain" id="r-again">Try these questions again</button>`;
    foot.querySelector('#r-home').addEventListener('click', () => { location.hash = '#/'; });
    foot.querySelector('#r-again').addEventListener('click', () => { if (confirm('Did you already turn in your results? Trying again clears your answers.')) { store.del('state:' + id); location.hash = '#/test/' + id; } });
    wrap.append(foot);
  }
})();
