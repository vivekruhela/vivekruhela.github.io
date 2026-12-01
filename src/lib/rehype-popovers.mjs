// Rehype plugin for blog posts. Two jobs, both done at build time so the page works without JS:
//
// 1. Citations. Write [@3], [@1,4] or [@2-5] in a post's text. Each number becomes a small
//    superscript link to item 3 of the post's "References" list (which gets ids ref-1, ref-2…).
//    On the page, hovering, tapping or tabbing to the number shows that reference in a popover
//    (src/scripts/popovers.js). A number with no matching reference stops the build.
//
// 2. Glossary. In series posts (or any post with `glossary: true`), the first mention of each
//    term in src/data/glossary.yaml becomes a link to /blog/glossary/#term, and the definitions
//    of the terms used are embedded in the page for the popover. See glossary.yaml for the rules.
import fs from 'node:fs';
import yaml from 'js-yaml';

const SKIP_TAGS = new Set(['a', 'code', 'pre', 'kbd', 'samp', 'sup', 'sub', 'script', 'style', 'iframe',
  'svg', 'math', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img']);
// Sections the glossary leaves alone: the table of contents, the post's own definitions, references.
const SKIP_SECTIONS = /^(contents|concepts in this post|references)$/i;
const CITE = /\[@(\d+(?:\s*[-–]\s*\d+)?(?:\s*,\s*\d+(?:\s*[-–]\s*\d+)?)*)\]/g;

const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const txt = (value) => ({ type: 'text', value });
const toText = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(toText).join(''));
const isSkipped = (n) =>
  n.type === 'element' &&
  (SKIP_TAGS.has(n.tagName) || [].concat(n.properties?.className ?? []).some((c) => String(c).startsWith('katex')));

// Call fn(textNode, parent, index) for every text node outside skipped elements.
// fn returns how many nodes it put in place of the text node, so we can step over them.
function eachText(node, fn) {
  const kids = node.children ?? [];
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (k.type === 'text') i += fn(k, node, i) - 1;
    else if (k.type === 'element' && !isSkipped(k)) eachText(k, fn);
  }
}

function citations(tree, file) {
  // Find the "References" heading and give each item of the list after it an id.
  const known = new Set();
  const kids = tree.children;
  const h = kids.findIndex((n) => n.type === 'element' && n.tagName === 'h2' && /^references$/i.test(toText(n).trim()));
  if (h >= 0) {
    const ol = kids.slice(h + 1).find((n) => n.type === 'element');
    if (ol?.tagName === 'ol') {
      let n = Number(ol.properties?.start ?? 1);
      for (const li of ol.children.filter((c) => c.type === 'element' && c.tagName === 'li')) {
        li.properties = { ...li.properties, id: `ref-${n}` };
        known.add(n++);
      }
    }
  }

  const link = (n) => {
    if (!known.has(n)) throw new Error(`${file.path}: citation [@${n}] has no item ${n} in the References list`);
    return el('a', { href: `#ref-${n}`, className: ['cref'], dataRef: String(n) }, [txt(String(n))]);
  };

  eachText(tree, (node, parent, i) => {
    if (!node.value.includes('[@')) return 1;
    const out = [];
    let last = 0;
    for (const m of node.value.matchAll(CITE)) {
      if (m.index > last) out.push(txt(node.value.slice(last, m.index)));
      const inner = [];
      m[1].split(',').forEach((part, j) => {
        if (j) inner.push(txt(','));
        const [a, b] = part.split(/[-–]/).map((x) => Number(x.trim()));
        inner.push(link(a));
        if (b) {
          for (let k = a + 1; k < b; k++) link(k); // check the numbers in between exist too
          inner.push(txt('–'), link(b));
        }
      });
      out.push(el('sup', { className: ['cite'] }, inner));
      last = m.index + m[0].length;
    }
    if (!out.length) return 1;
    if (last < node.value.length) out.push(txt(node.value.slice(last)));
    parent.children.splice(i, 1, ...out);
    return out.length;
  });
}

let GLOSSARY;
const loadGlossary = () => {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (yaml.load(fs.readFileSync('src/data/glossary.yaml', 'utf8')) ?? []).map((g) => ({
    ...g,
    res: g.match.map(
      (m) => new RegExp(`(?<![\\p{L}\\p{N}_-])${esc(m)}(?:e?s)?(?![\\p{L}\\p{N}_-])`, /\p{Lu}/u.test(m) ? 'gu' : 'giu'),
    ),
  }));
};

function glossary(tree) {
  GLOSSARY ??= loadGlossary();
  const used = new Map();

  const mark = (node, parent, i) => {
    const s = node.value;
    const out = [];
    let pos = 0;
    for (;;) {
      // Earliest match of any term not used yet; on a tie, the longest phrase.
      let best = null;
      for (const g of GLOSSARY) {
        if (used.has(g.id)) continue;
        for (const re of g.res) {
          re.lastIndex = pos;
          const m = re.exec(s);
          if (m && (!best || m.index < best.index || (m.index === best.index && m[0].length > best.len)))
            best = { g, index: m.index, len: m[0].length };
        }
      }
      if (!best) break;
      if (best.index > pos) out.push(txt(s.slice(pos, best.index)));
      out.push(el('a', { href: `/blog/glossary/#${best.g.id}`, className: ['gl'], dataGl: best.g.id },
        [txt(s.slice(best.index, best.index + best.len))]));
      used.set(best.g.id, best.g);
      pos = best.index + best.len;
    }
    if (!out.length) return 1;
    if (pos < s.length) out.push(txt(s.slice(pos)));
    parent.children.splice(i, 1, ...out);
    return out.length;
  };

  let skip = false;
  for (const n of tree.children) {
    if (n.type !== 'element') continue;
    if (n.tagName === 'h2') skip = SKIP_SECTIONS.test(toText(n).trim());
    if (!skip && !isSkipped(n)) eachText(n, mark);
  }
  if (!used.size) return;

  const data = Object.fromEntries(
    [...used.values()].map(({ id, term, def, quoted, source }) => [id, { term, def, quoted, source }]),
  );
  tree.children.push(
    el('script', { type: 'application/json', id: 'gl-data' }, [txt(JSON.stringify(data).replace(/</g, '\\u003c'))]),
  );
}

export default function rehypePopovers() {
  return (tree, file) => {
    citations(tree, file);
    const fm = file.data?.astro?.frontmatter ?? {};
    if (fm.glossary === true || (fm.series && fm.glossary !== false)) glossary(tree);
  };
}

// For the glossary page.
export const glossaryEntries = () => yaml.load(fs.readFileSync('src/data/glossary.yaml', 'utf8')) ?? [];
