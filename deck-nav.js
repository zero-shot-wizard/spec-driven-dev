/* Shared navigation for the session decks.
   Include at the end of each deck:  <script src="deck-nav.js" data-part="1"></script>
   - Adds a part switcher (top-left) linking every part and the agenda.
   - → on the last slide opens the next part; ← on the first slide opens the previous part.
   - Shows a "Next part" chip on the last slide. */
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
  const built = PARTS.filter(p => p.file);
  const idx = built.findIndex(p => p.n === me);
  const prev = idx > 0 ? built[idx - 1] : null;
  const next = idx >= 0 && idx < built.length - 1 ? built[idx + 1] : null;

  const css = document.createElement('style');
  css.textContent = `
  #partnav{position:fixed;top:10px;left:12px;z-index:60;display:flex;gap:4px;align-items:center;padding:4px;border-radius:12px;
    background:#0b1324e6;border:1px solid #2a3b61;font:600 12px "Segoe UI",system-ui,sans-serif;opacity:.35;transition:opacity .2s}
  #partnav:hover{opacity:1}
  #partnav a,#partnav span{padding:5px 10px;border-radius:8px;color:#9fb0cc;text-decoration:none;white-space:nowrap}
  #partnav a:hover{background:#16233f;color:#eef3fb}
  #partnav a.on{background:rgba(45,212,191,.16);color:#2dd4bf}
  #partnav span{color:#4a5b7c;cursor:default}
  #partnav i{font-style:normal;opacity:.7;margin-right:4px}
  #nextpart{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(20px);z-index:60;padding:10px 18px;border-radius:12px;
    background:#14b8a6;color:#04201c;font:700 14px "Segoe UI",system-ui,sans-serif;text-decoration:none;opacity:0;pointer-events:none;
    transition:all .3s;box-shadow:0 10px 30px rgba(0,0,0,.4)}
  #nextpart.show{opacity:1;pointer-events:auto;transform:translateX(-50%)}
  :fullscreen #partnav{display:none}`;
  document.head.appendChild(css);

  const bar = document.createElement('nav');
  bar.id = 'partnav';
  bar.innerHTML = `<a href="index.html" title="Agenda">🏠</a>` + PARTS.map(p =>
    p.file
      ? `<a href="${p.file}#1" class="${p.n === me ? 'on' : ''}" title="${p.title} · ${p.min} min"><i>${p.n}</i>${p.short}</a>`
      : `<span title="${p.title} · not built yet"><i>${p.n}</i>${p.short}</span>`).join('');
  document.body.appendChild(bar);

  const chip = document.createElement('a');
  chip.id = 'nextpart';
  chip.href = next ? next.file + '#1' : 'index.html';
  chip.textContent = next ? `Next: Part ${next.n} · ${next.title} →` : 'Back to the agenda →';
  document.body.appendChild(chip);

  const total = () => document.querySelectorAll('#stage .slide').length;
  const current = () => { const h = parseInt(location.hash.slice(1), 10); return isNaN(h) ? 1 : h; };
  const atEnd = () => current() >= total();
  const atStart = () => current() <= 1;

  setInterval(() => chip.classList.toggle('show', atEnd()), 300);

  // Capture phase on document runs before each deck's own keydown handler on window,
  // so we see the slide number before the deck moves.
  document.addEventListener('keydown', e => {
    if (['ArrowRight', 'PageDown', ' '].includes(e.key) && atEnd()) {
      e.preventDefault(); e.stopPropagation(); location.href = chip.href;
    } else if (['ArrowLeft', 'PageUp'].includes(e.key) && atStart() && prev) {
      e.preventDefault(); e.stopPropagation(); location.href = prev.file + '#999';
    }
  }, true);
})();
