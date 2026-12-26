import { getPosts, site as loadSite } from '../lib/content';

// The newest 20 published posts, for feed readers and for the newsletter service that emails subscribers.
// getPosts() already leaves out drafts and posts dated in the future.
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export async function GET() {
  const base = 'https://vivekruhela.github.io';
  const site = loadSite();
  const posts = site.beta ? [] : (await getPosts()).slice(0, 20);
  const items = posts.map((p) => {
    const url = `${base}/blog/${p.id}/`;
    // 05:00 UTC is midnight in New York (winter time), so the time shown is never ahead of the build that publishes the post
    const day = new Date(`${p.data.date.toISOString().slice(0, 10)}T05:00:00Z`);
    return `  <item>
    <title>${esc(p.data.title)}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    <pubDate>${day.toUTCString()}</pubDate>
    <description>${esc(p.data.summary)}</description>
${p.data.tags.map((t) => `    <category>${esc(t)}</category>\n`).join('')}  </item>`;
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(`${site.name} · Notebook`)}</title>
  <link>${base}/blog/</link>
  <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />
  <description>Papers explained, methods and new ideas in computational genomics.</description>
  <language>en</language>
${items.join('\n')}
</channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
}
