// Published parts of each blog series, for the interactive series maps (e.g. /finemap/00/series-map.html):
// { "finemap": { "1.2": { "url": "/blog/2026-12-05-finemap-1-2-genotype-qc/", "date": "2026-12-05" }, ... } }
// Rebuilt with the site, so a map fills in a post's circle as soon as the post is published.
import { getPosts } from '../lib/content';

export async function GET() {
  const out: Record<string, Record<string, { url: string; date: string }>> = {};
  for (const p of await getPosts()) {
    const { series, part, date } = p.data;
    if (!series || !part) continue;
    (out[series] ??= {})[part] = { url: `/blog/${p.id}/`, date: date.toISOString().slice(0, 10) };
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
