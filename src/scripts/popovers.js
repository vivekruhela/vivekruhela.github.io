// Popovers for glossary terms (a.gl) and citation numbers (a.cref) in a blog post.
// The links are made at build time by src/lib/rehype-popovers.mjs and work without this script:
// a term opens the glossary page, a number jumps to the reference.
//   Mouse:    hover to show; the popover stays while the pointer is on it, so its links can be clicked.
//   Touch:    first tap shows, a second tap on the same link follows it, a tap elsewhere closes.
//   Keyboard: Tab to a term or number to show (screen readers read it as the link's description);
//             Enter follows the link; Escape closes.
const triggers = document.querySelectorAll('.prose a.gl, .prose a.cref');
if (triggers.length) {
  let glossary = {};
  try { glossary = JSON.parse(document.getElementById('gl-data')?.textContent || '{}'); } catch {}

  const pop = document.createElement('div');
  pop.id = 'pop';
  pop.className = 'pop';
  pop.setAttribute('role', 'tooltip');
  pop.hidden = true;
  document.body.append(pop);

  let current = null, showT = 0, hideT = 0, pointer = 'mouse';

  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const outLink = (href, text) => {
    const a = make('a', '', text);
    a.href = href;
    a.tabIndex = -1; // keyboard users reach the same place through the term itself
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };

  function fill(t) {
    pop.replaceChildren();
    if (t.dataset.gl) {
      const g = glossary[t.dataset.gl];
      if (!g) return false;
      pop.append(make('div', 'pop-k', 'Glossary'), make('b', 'pop-h', g.term));
      pop.append(make('p', g.quoted ? 'pop-q' : '', g.quoted ? `“${g.def}”` : g.def));
      const src = make('div', 'pop-src', g.quoted ? 'Definition from ' : 'Adapted from ');
      src.append(outLink(g.source.url, g.source.name), ' · ', outLink(t.href, 'All terms'));
      pop.append(src);
    } else {
      const li = document.getElementById(`ref-${t.dataset.ref}`);
      if (!li) return false;
      const body = make('div', 'pop-ref');
      body.append(...[...li.cloneNode(true).childNodes]);
      body.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; a.target = '_blank'; a.rel = 'noopener'; });
      pop.append(make('div', 'pop-k', `Reference ${t.dataset.ref}`), body);
    }
    return true;
  }

  function place(t) {
    const r = t.getClientRects()[0] ?? t.getBoundingClientRect(); // first line, if the term wraps
    const w = Math.min(380, innerWidth - 24);
    pop.style.width = `${w}px`;
    pop.style.left = `${Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12))}px`;
    const h = pop.offsetHeight;
    const above = r.bottom + 10 + h > innerHeight - 12 && r.top - 10 - h > 12;
    pop.style.top = `${above ? r.top - 10 - h : r.bottom + 10}px`;
  }

  function show(t) {
    clearTimeout(hideT);
    if (current === t) return;
    if (current) hide();
    if (!fill(t)) return;
    current = t;
    pop.hidden = false;
    place(t);
    t.setAttribute('aria-describedby', 'pop');
  }
  function hide() {
    clearTimeout(showT);
    pop.hidden = true;
    current?.removeAttribute('aria-describedby');
    current = null;
  }
  const hideSoon = () => { clearTimeout(hideT); hideT = setTimeout(hide, 200); };

  addEventListener('pointerdown', (e) => {
    pointer = e.pointerType;
    if (current && !pop.contains(e.target) && !current.contains(e.target)) hide();
  }, true);

  for (const t of triggers) {
    t.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(showT);
      showT = setTimeout(() => show(t), 120);
    });
    t.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(showT);
      if (current === t) hideSoon();
    });
    t.addEventListener('focus', () => { if (pointer !== 'touch') show(t); });
    t.addEventListener('blur', () => { if (current === t) hideSoon(); });
    t.addEventListener('click', (e) => {
      if (pointer === 'touch' && current !== t) { e.preventDefault(); show(t); return; }
      hide();
    });
  }

  pop.addEventListener('pointerenter', () => clearTimeout(hideT));
  pop.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hideSoon(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) hide(); });
  let raf = 0;
  const follow = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => current && place(current)); };
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
}
