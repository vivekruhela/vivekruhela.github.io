// Loads the giscus comment box when the reader gets near it, and keeps its colours in step with the site's
// light/dark switch (nav.js sets data-theme on <html>).
const box = document.querySelector('.talk .giscus');
const ORIGIN = 'https://giscus.app';

function theme() {
  const t = document.documentElement.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  return dark ? 'transparent_dark' : 'light';
}

function load() {
  const s = document.createElement('script');
  s.src = `${ORIGIN}/client.js`;
  s.async = true;
  s.crossOrigin = 'anonymous';
  Object.assign(s.dataset, {
    repo: box.dataset.repo,
    repoId: box.dataset.repoId,
    category: box.dataset.category,
    categoryId: box.dataset.categoryId,
    mapping: 'pathname',  // one discussion per page address, so editing a title never loses its comments
    strict: '1',          // exact matching: series posts have similar addresses
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    theme: theme(),
    lang: 'en',
  });
  document.head.appendChild(s);
}

function sync() {
  const frame = document.querySelector('iframe.giscus-frame');
  if (frame) frame.contentWindow.postMessage({ giscus: { setConfig: { theme: theme() } } }, ORIGIN);
}

if (box) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '600px 0px' });
    io.observe(box);
  } else load();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
}
