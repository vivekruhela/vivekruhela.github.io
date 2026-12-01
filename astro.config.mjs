import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypePopovers from './src/lib/rehype-popovers.mjs';

export default defineConfig({
  site: 'https://vivekruhela.github.io',
  // $inline$ and $$display$$ math in Markdown posts; [@n] citations and glossary terms (see src/lib/rehype-popovers.mjs)
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex, rehypePopovers] },
});
