// Quick section navigation for long posts. Built from the post's own ## and ### headings,
// so posts need no extra markup. Nothing shows until the reader has scrolled past the top.
//   Wide screens: a slim "chromosome" on the right edge. One band per section, sized by the
//     section's length; bands you have read are stained, the current band fills as you read.
//     Hover a band to see its title, click to jump. The small ring under it lists every section.
//   Phones and tablets: one small pill at the bottom with the current section. Tap it for a
//     sheet that lists every section (and its subsections), with "Back to top".
//   Keyboard (any screen): [ and ] go to the previous and next section, \ opens the list.
// Jumps are ordinary #links, so the browser's Back button returns to where you were.
const prose = document.querySelector('.article .prose');
const heads = prose
  ? [...prose.querySelectorAll('h2[id]')].filter((h) => !/^(contents|table-of-contents)$/.test(h.id))
  : [];

if (heads.length >= 3) {
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const label = (h) => h.textContent.replace(/\s+/g, ' ').trim();
  const NAV = 96; // sticky top bar plus a little air

  // Each section: its h2, the h3s inside it, and where it starts and ends on the page.
  const secs = heads.map((h, i) => {
    const subs = [];
    for (let e = h.nextElementSibling; e && e !== heads[i + 1]; e = e.nextElementSibling) {
      if (e.tagName === 'H3' && e.id) subs.push(e);
    }
    return { h, subs, title: label(h), top: 0, end: 0 };
  });

  /* ---------- the chromosome rail ---------- */
  const rail = make('nav', 'chr');
  rail.setAttribute('aria-label', 'Sections of this post');
  const bands = secs.map((s, i) => {
    const a = make('a', 'chr-b');
    a.href = '#' + s.h.id;
    a.setAttribute('aria-label', `${i + 1}. ${s.title}`);
    a.append(make('i', 'chr-f'), make('span', 'chr-t', s.title));
    rail.append(a);
    return a;
  });

  const more = make('button', 'chr-more');
  more.type = 'button';
  more.setAttribute('aria-label', 'List all sections');
  more.append(make('span', 'chr-t', 'All sections  \\'));
  rail.append(more);

  /* ---------- the pill and its sheet ---------- */
  const pill = make('button', 'secpill');
  pill.type = 'button';
  pill.setAttribute('aria-haspopup', 'dialog');
  pill.setAttribute('aria-expanded', 'false');
  pill.setAttribute('aria-controls', 'secsheet');
  const pNum = make('span', 'sp-n'), pTxt = make('span', 'sp-t'), pBar = make('i', 'sp-bar');
  pill.append(pNum, pTxt, make('span', 'sp-c', '▴'), pBar);

  const sheet = make('div', 'secsheet');
  sheet.id = 'secsheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Jump to a section');
  sheet.hidden = true;
  const head = make('div', 'ss-h');
  head.append(make('span', 'ss-k', 'Jump to'));
  const top = make('a', 'ss-top', '↑ Back to top');
  top.href = '#';
  head.append(top);
  const list = make('ol', 'ss-l');
  const items = secs.map((s, i) => {
    const li = make('li');
    const a = make('a', 'ss-a');
    a.href = '#' + s.h.id;
    a.append(make('span', 'ss-n', String(i + 1)), make('span', '', s.title));
    li.append(a);
    if (s.subs.length) {
      const ul = make('ul', 'ss-sub');
      s.subs.forEach((h3) => {
        const sa = make('a', '', label(h3));
        sa.href = '#' + h3.id;
        const sl = make('li');
        sl.append(sa);
        ul.append(sl);
      });
      li.append(ul);
    }
    list.append(li);
    return li;
  });
  const foot = make('div', 'ss-f');
  foot.innerHTML = '<kbd>[</kbd> <kbd>]</kbd> previous / next section · <kbd>\\</kbd> this list';
  sheet.append(head, list, foot);
  const scrim = make('div', 'ss-bg');
  scrim.hidden = true;

  document.body.append(rail, pill, scrim, sheet);

  /* ---------- geometry ---------- */
  const pageY = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    const proseEnd = pageY(prose) + prose.offsetHeight;
    secs.forEach((s, i) => {
      s.top = pageY(s.h);
      s.end = i + 1 < secs.length ? pageY(secs[i + 1].h) : proseEnd;
    });
    // Band heights follow section lengths, with a floor so short sections stay clickable.
    const total = secs.reduce((t, s) => t + (s.end - s.top), 0) || 1;
    secs.forEach((s, i) => { bands[i].style.flexGrow = String(Math.max(0.025, (s.end - s.top) / total)); });
    update();
  }

  let cur = -2;
  function update() {
    const y = scrollY + NAV + 1;
    let i = -1;
    for (let k = 0; k < secs.length; k++) if (secs[k].top <= y) i = k;
    const s = secs[i];
    const frac = s ? Math.min(1, Math.max(0, (y - s.top) / Math.max(1, s.end - s.top - innerHeight / 2))) : 0;
    const past = scrollY > secs[0].top - innerHeight * 0.9;
    document.documentElement.classList.toggle('sec-on', past);
    if (i !== cur) {
      cur = i;
      bands.forEach((b, k) => {
        b.classList.toggle('read', k < i);
        b.classList.toggle('on', k === i);
        if (k === i) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
      });
      items.forEach((li, k) => li.classList.toggle('on', k === i));
      pNum.textContent = s ? `${i + 1}/${secs.length}` : `0/${secs.length}`;
      pTxt.textContent = s ? s.title : 'Sections';
    }
    if (s) {
      bands[i].style.setProperty('--p', frac.toFixed(3));
      pBar.style.transform = `scaleX(${frac.toFixed(3)})`;
    }
  }

  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(prose); // figures load late
  measure();

  /* ---------- open / close the sheet ---------- */
  let lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    sheet.hidden = scrim.hidden = false;
    pill.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('sec-open');
    const on = items[cur] || items[0];
    on.scrollIntoView({ block: 'center' });
    (on.querySelector('a') || top).focus({ preventScroll: true });
  }
  function close(restore = true) {
    if (sheet.hidden) return;
    sheet.hidden = scrim.hidden = true;
    pill.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('sec-open');
    if (restore && lastFocus) lastFocus.focus({ preventScroll: true });
  }
  pill.addEventListener('click', () => (sheet.hidden ? open() : close()));
  more.addEventListener('click', () => (sheet.hidden ? open() : close()));
  scrim.addEventListener('click', () => close());
  sheet.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a === top) { e.preventDefault(); close(false); scrollTo({ top: 0 }); history.pushState(null, '', location.pathname + location.search); return; }
    close(false);
  });

  /* ---------- keyboard ---------- */
  const go = (i) => {
    const s = secs[Math.max(0, Math.min(secs.length - 1, i))];
    if (location.hash !== '#' + s.h.id) history.pushState(null, '', '#' + s.h.id);
    s.h.scrollIntoView();
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.getElementById('palBg')?.hidden === false) return; // search palette is open
    if (e.key === 'Escape' && !sheet.hidden) { close(); return; }
    if (e.key === '\\') { e.preventDefault(); sheet.hidden ? open() : close(); return; }
    if (e.key === ']') { e.preventDefault(); close(false); go(cur + 1); return; }
    if (e.key === '[') {
      e.preventDefault(); close(false);
      // If we're well into a section, [ returns to its start first, like a music player.
      const s = secs[cur];
      go(s && scrollY + NAV - s.top > 120 ? cur : cur - 1);
    }
  });
}
