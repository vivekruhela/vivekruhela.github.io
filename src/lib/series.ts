// Previous/next links for posts that belong to a series (see src/data/series.yaml).
import yaml from 'js-yaml';
import fs from 'node:fs';
import { getPosts } from './content';

type Part = { id: string; short: string };
type Series = { title: string; map?: string; parts: Part[] };

export const allSeries = () => yaml.load(fs.readFileSync('src/data/series.yaml', 'utf8')) as Record<string, Series>;

export const partLabel = (p: Part) => `Post ${p.id}, ${p.short}`;

export async function seriesNav(post: { id: string; data: { series?: string; part?: string } }) {
  const { series: key, part } = post.data;
  if (!key) return null;
  const s = allSeries()[key];
  if (!s) throw new Error(`${post.id}: series "${key}" is not in src/data/series.yaml`);
  const i = s.parts.findIndex((p) => p.id === part);
  if (i < 0) throw new Error(`${post.id}: part "${part}" is not listed under "${key}" in src/data/series.yaml`);

  // Only published posts can be linked; anything else is skipped over.
  const published = new Map<string, string>();
  for (const p of await getPosts()) if (p.data.series === key && p.data.part) published.set(p.data.part, p.id);
  const link = (p: Part) => ({ id: p.id, label: partLabel(p), href: `/blog/${published.get(p.id)}/` });

  const prev = s.parts.slice(0, i).reverse().find((p) => published.has(p.id));
  const next = s.parts.slice(i + 1).find((p) => published.has(p.id));
  const upcoming = !next ? s.parts[i + 1] : undefined; // the next post in the plan, not out yet

  return {
    title: s.title,
    map: s.map,
    position: i + 1,
    total: s.parts.length,
    prev: prev && link(prev),
    next: next && link(next),
    upcoming: upcoming && partLabel(upcoming),
  };
}
