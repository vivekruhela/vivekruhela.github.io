import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypePopovers from './src/lib/rehype-popovers.mjs';
import rehypeSeriesLinks from './src/lib/rehype-series-links.mjs';

export default defineConfig({
  site: 'https://vivekruhela.github.io',
  // $inline$ and $$display$$ math in Markdown posts; [@n] citations and glossary terms (see src/lib/rehype-popovers.mjs);
  // [1.3](series:finemap/1.3) links that switch on once that post is published (see src/lib/rehype-series-links.mjs)
  markdown: {
    // ```mermaid blocks stay plain so src/scripts/mermaid.js can draw them as diagrams
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'mermaid'] },
    remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex, rehypeSeriesLinks, rehypePopovers] },
});
