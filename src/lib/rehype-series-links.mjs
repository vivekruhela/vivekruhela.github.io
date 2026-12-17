// Rehype plugin: links to posts in a series that turn on by themselves once the post is out.
//
// In a post's Markdown, link to a part of a series as  [1.3](series:finemap/1.3).
// - If that part is published (a post with `series: finemap`, `part: "1.3"`, no `draft: true`
//   and a date that has been reached),
//   the link points at it: /blog/<that post>/.
// - If it is not published yet, or it is the page you are on, the link becomes plain text.
// - A part that is not listed in src/data/series.yaml stops the build, so typos are caught.
//
// The deploy workflow builds from a fresh checkout, so the links are always current on the live site.
// Locally, Astro keeps rendered posts in .astro/ and node_modules/.astro/ and only re-renders a post
// when its own file changes: delete those two folders to see a newly published part linked.
//
// Used by the list under "Where we are going" in post 0. The map above that list reads the same
// information from /series.json (src/pages/series.json.ts).
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { isOut } from './publish-date.mjs';

const BLOG = 'src/content/blog';

// { finemap: { "1.2": "2026-12-05-finemap-1-2-genotype-qc", ... } }, read fresh on every build.
function publishedParts() {
  const out = {};
  for (const f of fs.readdirSync(BLOG)) {
    if (!f.endsWith('.md') || f.startsWith('_')) continue;
    const m = fs.readFileSync(path.join(BLOG, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const d = m ? yaml.load(m[1]) ?? {} : {};
    if (!isOut(d.date, d.draft) || !d.series || d.part == null) continue;
    (out[d.series] ??= {})[String(d.part)] = f.replace(/\.md$/, '').toLowerCase();
  }
  return out;
}

function walk(node, fn) {
  const kids = node.children ?? [];
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (k.type === 'element') {
      const replaced = fn(k, node, i);
      if (replaced) { i += replaced - 1; continue; }
      walk(k, fn);
    }
  }
}

export default function rehypeSeriesLinks() {
  return (tree, file) => {
    let series, published;
    const here = path.basename(file.path ?? '', '.md').toLowerCase();
    walk(tree, (n, parent, i) => {
      const href = n.tagName === 'a' && String(n.properties?.href ?? '');
      if (!href || !href.startsWith('series:')) return 0;
      series ??= yaml.load(fs.readFileSync('src/data/series.yaml', 'utf8'));
      published ??= publishedParts();
      const [key, part] = href.slice('series:'.length).split('/');
      if (!series[key]?.parts?.some((p) => p.id === part))
        throw new Error(`${file.path}: link ${href} names a part that is not in src/data/series.yaml`);
      const id = published[key]?.[part];
      if (id && id !== here) {
        n.properties.href = `/blog/${id}/`;
        return 0;
      }
      parent.children.splice(i, 1, ...n.children); // not out yet (or this page): keep just the text
      return n.children.length;
    });
  };
}
