// Draws ```mermaid blocks in posts as diagrams. Astro leaves those blocks unhighlighted
// (markdown.syntaxHighlight.excludeLangs in astro.config.mjs), so they arrive as
// <pre><code class="language-mermaid">. The library loads only on pages that have one,
// and diagrams redraw in the site's colours when the light/dark theme changes.
const blocks = [...document.querySelectorAll('.prose pre > code.language-mermaid')];

if (blocks.length) {
  const figures = blocks.map((code) => {
    const fig = document.createElement('div');
    fig.className = 'mermaid-figure';
    fig.dataset.source = code.textContent;
    fig.setAttribute('role', 'img');
    fig.setAttribute('aria-label', 'Flowchart');
    code.parentElement.replaceWith(fig);
    return fig;
  });

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  let mermaid;
  let run = 0;

  const draw = async () => {
    mermaid ??= (await import('mermaid')).default;
    const id = ++run;
    const surface = css('--surface'), fg = css('--fg'), line = css('--line'), accent = css('--accent');
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: css('--display'),
      flowchart: { htmlLabels: true, curve: 'basis' },
      themeVariables: {
        background: 'transparent',
        primaryColor: surface,
        primaryTextColor: fg,
        primaryBorderColor: accent,
        lineColor: css('--muted'),
        secondaryColor: surface,
        tertiaryColor: surface,
        clusterBkg: surface,
        clusterBorder: line,
        edgeLabelBackground: surface,
        fontSize: '15px',
      },
    });
    for (const [i, fig] of figures.entries()) {
      try {
        const { svg } = await mermaid.render(`mmd-${id}-${i}`, fig.dataset.source);
        if (id !== run) return; // a newer theme change started another pass
        fig.innerHTML = svg;
      } catch (err) {
        // Keep the source visible rather than a blank box if a diagram has a syntax error.
        const pre = document.createElement('pre');
        pre.textContent = fig.dataset.source;
        fig.replaceChildren(pre);
        console.warn('Mermaid diagram failed to render', err);
      }
    }
  };

  draw();
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
}
