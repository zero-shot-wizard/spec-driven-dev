/* Shared navigation and presenter support for the session decks.
   Include at the end of each deck:  <script src="deck-nav.js" data-part="1"></script>

   Audience window (the one you share):
   - shows only the slides. Speaker notes, timers and fallback commands are hidden.
   - → on the last slide opens the next part; ← on the first slide opens the previous part.
   - a part switcher appears only when the mouse is at the top-left corner.
   Presenter window: press P in any deck (or use the agenda page) to open presenter.html.
   It shows notes, timers, the fallback command and what's next, and can drive the slides.
   The two windows talk through localStorage, so they must be opened the same way
   (both from http://localhost:…, or both by double-clicking the files). */
(function () {
  const PARTS = [
    { n: 1, file: '01-Setting-the-Stage.html', short: 'Stage', title: 'Setting the stage', min: 19 },
    { n: 2, file: '02-Setup.html', short: 'Setup', title: 'Setup', min: 2 },
    { n: 3, file: '03-Live-Demo.html', short: 'Demo', title: 'Live demo', min: 20 },
    { n: 4, file: '04-Tools-MCP-Safety.html', short: 'Tools', title: 'Tools, MCP and safety', min: 8 },
    { n: 5, file: '05-Practice.html', short: 'Practice', title: 'Practice task', min: 4 },
    { n: 6, file: '06-QA-Close.html', short: 'Q&A', title: 'Q&A and close', min: 4 }
  ];
  const me = +(document.currentScript && document.currentScript.dataset.part) || 0;
  const idx = PARTS.findIndex(p => p.n === me);
  const part = PARTS[idx];
  const prev = idx > 0 ? PARTS[idx - 1] : null;
  const next = idx >= 0 && idx < PARTS.length - 1 ? PARTS[idx + 1] : null;
  const nextHref = next ? next.file + '#1' : 'index.html';

  /* ---------- audience view: hide everything presenter-only ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #notes,#notesBtn,#help,#timer,.steptimer,.ptimer{display:none!important}
  #partnav{position:fixed;top:8px;left:10px;z-index:60;display:flex;gap:4px;align-items:center;padding:4px;border-radius:12px;
    background:#0b1324f2;border:1px solid #2a3b61;font:600 12px "Segoe UI",system-ui,sans-serif;opacity:0;transition:opacity .2s}
  #partnav:hover{opacity:1}
  #partnav a{padding:5px 10px;border-radius:8px;color:#9fb0cc;text-decoration:none;white-space:nowrap}
  #partnav a:hover{background:#16233f;color:#eef3fb}
  #partnav a.on{background:rgba(45,212,191,.16);color:#2dd4bf}
  #partnav i{font-style:normal;opacity:.7;margin-right:4px}
  :fullscreen #partnav{display:none}`;
  document.head.appendChild(css);

  const bar = document.createElement('nav');
  bar.id = 'partnav';
  bar.innerHTML = `<a href="index.html" title="Agenda">🏠</a>` + PARTS.map(p =>
    `<a href="${p.file}#1" class="${p.n === me ? 'on' : ''}" title="${p.title} · ${p.min} min"><i>${p.n}</i>${p.short}</a>`).join('') +
    `<a href="#" id="openPresenter" title="Presenter view (P)">🎤</a>`;
  document.body.appendChild(bar);

  /* ---------- slide position ---------- */
  const slides = () => [...document.querySelectorAll('#stage .slide')];
  const total = () => slides().length;
  const current = () => { const h = parseInt(location.hash.slice(1), 10); return isNaN(h) ? 1 : Math.min(Math.max(h, 1), total()); };
  const atEnd = () => current() >= total();
  const atStart = () => current() <= 1;

  function openPresenter() {
    window.open('presenter.html', 'sdd-presenter', 'width=1180,height=780');
  }
  document.getElementById('openPresenter').onclick = e => { e.preventDefault(); openPresenter(); };

  // Capture phase on document runs before each deck's own keydown handler on window,
  // so we see the slide number before the deck moves.
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopPropagation(); openPresenter(); }
    else if (e.key.toLowerCase() === 'n') { e.stopPropagation(); }   // notes live in the presenter view now
    else if (['ArrowRight', 'PageDown', ' '].includes(e.key) && atEnd()) {
      e.preventDefault(); e.stopPropagation(); location.href = nextHref;
    } else if (['ArrowLeft', 'PageUp'].includes(e.key) && atStart() && prev) {
      e.preventDefault(); e.stopPropagation(); location.href = prev.file + '#999';
    }
  }, true);

  /* ---------- state for the presenter window ---------- */
  const clean = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  const kickerOf = s => { const k = s && s.querySelector('.kicker'); if (!k) return ''; const n = k.querySelector('.num');
    return n ? `${clean(n)} · ${clean(k).slice(clean(n).length).trim()}` : clean(k); };
  const titleOf = s => s ? (clean(s.querySelector('h1,h2')) || kickerOf(s)) : '';
  function timerState() {
    const t = document.querySelector('#stepTimer,#pTimer');
    if (!t || t.style.display === 'none') return null;
    return {
      label: clean(t.firstElementChild), time: clean(t.querySelector('b')),
      jump: clean(t.querySelector('.jump')).replace(/^→\s*/, ''),
      level: t.classList.contains('over') ? 'over' : t.classList.contains('late') ? 'late' : ''
    };
  }
  let last = '';
  function publish() {
    const all = slides(), i = current() - 1, s = all[i], n = all[i + 1];
    const notes = s && s.querySelector('.notes-src');
    const state = {
      part: me, partTitle: part ? part.title : '', file: part ? part.file : '',
      slide: i + 1, total: all.length,
      kicker: kickerOf(s), title: titleOf(s),
      next: n ? titleOf(n) : (next ? `Part ${next.n} · ${next.title}` : 'Back to the agenda'),
      nextIsPart: !n,
      notes: notes ? notes.innerHTML : '',
      timer: timerState()
    };
    const str = JSON.stringify(state);
    if (str !== last) { last = str; try { localStorage.setItem('sdd-state', JSON.stringify({ ...state, at: Date.now() })); } catch (e) { } }
  }
  setInterval(publish, 400); publish();

  /* ---------- commands from the presenter window ---------- */
  function key(k) { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  addEventListener('storage', e => {
    if (e.key !== 'sdd-cmd' || !e.newValue) return;
    let c; try { c = JSON.parse(e.newValue); } catch (err) { return; }
    if (c.cmd === 'next') key('ArrowRight');
    else if (c.cmd === 'prev') key('ArrowLeft');
    else if (c.cmd === 'timer') key('r');
    else if (c.cmd === 'goto' && c.file) location.href = c.file + '#1';
  });
})();
