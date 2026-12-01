# Vivek Ruhela · academic site

A single-page site that reads like a genome browser: career as a chromosome, work as a Manhattan plot,
thinking as a pipeline, ambitions as open hypotheses, and ⌘K search over all of it.
Built with [Astro](https://astro.build). No database, no CMS: every word lives in a Markdown or YAML file.

## Updating the site

You can do all of this in the GitHub web editor (press `.` on the repo page). Every commit to `main` redeploys.

| To change… | Edit |
|---|---|
| Headline, intro, contact, links, the "how I think" pipeline and principles | `src/data/site.yaml` |
| Ambitions / open hypotheses | `src/data/ambitions.yaml` |
| A career chapter (a band on the chromosome) | `src/content/journey/*.md` |
| A patent, paper, preprint, abstract, talk or software release (a point on the plot) | `src/content/work/*.md` |
| A notebook (blog) post | `src/content/blog/*.md` (copy `_template.md`) |
| A tool card | `src/content/tools/*.md` |
| CV PDF | replace `public/files/Vivek_Ruhela_CV.pdf` |
| Private beta on/off | `beta:` in `src/data/site.yaml` |

### Add a paper or talk

Create `src/content/work/2026-11-02-short-name.md`:

```markdown
---
title: "Your paper title"
kind: journal        # patent | journal | preprint | abstract | talk | tool
date: 2026-11-02
venue: "Nature Genetics"
link: "https://doi.org/..."   # optional
impact_factor: 9.4            # optional, journals only
if_year: 2025                 # optional, JCR year of that impact factor
featured: true                # optional, shows it as a large Spotlight card
---

One or two plain-language sentences. This shows when someone taps the point.
```

The plot, the full list and search pick it up automatically. Journal articles sit above the
"genome-wide significance" line.

Impact factors size the journal points on the plot, appear as badges, and feed the highlights strip
(highest and cumulative impact factor). The current values are approximate; check them against JCR.

### Add a patent

```markdown
---
title: "Method for ..."
kind: patent
date: 2027-01-10
venue: "Indian Patent Office"   # or USPTO, WIPO
status: "Filed"                 # Filed | Published | Granted
number: "202711000123"          # optional
link: "https://..."             # optional
featured: true
---

One sentence on what it protects and why it matters.
```

Patents sit at the top of the plot as diamonds, get their own count in the highlights strip, and
`featured: true` puts them in the Spotlight.

### Write a notebook post

Copy `src/content/blog/_template.md` to something like `2026-11-02-my-idea.md`. Pick a `type`
(`paper` for a paper explained, `method`, `idea` or `note`), write in Markdown, and set `draft: false`.
Set `paper:` to a work file name (without `.md`) to link the post to that paper. Images go next to the
post file. The three newest posts show on the home page, and all of them at `/blog/`.

**Series.** Add `series: finemap` and `part: "1.2"` to a post's frontmatter. The post then gets a
"post 4 of 20" line under its title and previous/next cards at the end. The order and the short
labels ("Post 1.2, genotype QC") live in `src/data/series.yaml`. Unpublished parts are skipped, so
there are no broken links; the next planned one shows as "Coming next" until it is out.

**Citations.** Write `[@3]`, `[@1,4]` or `[@2-5]` in the text. Each number becomes a superscript link
to item 3 of the post's `## References` list (a plain numbered list), and hovering, tapping or
tabbing to it shows the reference. A number with no matching reference stops the build.

**Glossary.** In series posts (or with `glossary: true`), the first mention of each term in
`src/data/glossary.yaml` gets a dotted underline and a hover/tap definition with its source; all
terms are listed at `/blog/glossary/`. Add terms to the YAML file (its header explains the format).
Turn it off for one post with `glossary: false`.

### Add a career chapter

```markdown
---
title: "Assistant Professor"
label: "Lab PI"          # short text under the chromosome band
from: 2027
# to: 2030             # leave out while ongoing
where: "Your university"
tags: ["Alzheimer's", "Multi-omics"]
---

What you built there and what it taught you.
```

`pivot: true` on one chapter draws the chromosome's centromere at its start (currently the PhD).

## Reach-out form

The Contact section posts to a Google Form, so it's free and needs no server. Google emails the visitor a copy and notifies you.

1. Create a Google Form with two required questions: **Name** (short answer) and **Question** (paragraph).
2. Settings → Responses: *Collect email addresses* = **Responder input**, *Send responders a copy of their response* = **Always**.
3. Responses tab → ⋮ → **Get email notifications for new responses**.
4. ⋮ → **Get pre-filled link**, type sample answers, copy the link. It looks like
   `https://docs.google.com/forms/d/e/FORM_ID/viewform?entry.111=Name&entry.222=Question`.
5. In `src/data/site.yaml` set `contact.form_id: FORM_ID`, `name_entry: entry.111`, `question_entry: entry.222`.

While `form_id` is empty the section shows a button that opens `contact.fallback` instead.

## View counts

Every notebook post shows how many times it has been opened ("· 1,234 views" next to the reading time,
and under the date on `/blog/`). The numbers come from GoatCounter, which already counts visits to every
page, so there is no server or database to run, and old visits count too.

One-time setup: sign in at https://vivekruhela.goatcounter.com → **Settings** → tick
**Allow adding visitor counts on your website** → Save. Until that is ticked, the counters stay hidden.

- GoatCounter caches these totals for up to 4 hours, so a new visit can take a while to show.
- The counts are fetched when the site is built and written into the HTML, so visitors whose ad blocker or
  browser blocks goatcounter.com still see them. The deploy workflow rebuilds every 6 hours to keep them fresh;
  in browsers that allow it, the page also refreshes the number live.
- A post GoatCounter has no visits for yet shows "1 view" (the visit being made right now).
- `goatcounter:` in `src/data/site.yaml` holds the site code. Empty it to turn off counting and the counters.

## Run locally (optional)

```bash
npm install
npm run dev      # http://localhost:4321
```

## Hosting

Live at **https://vivekruhela.github.io**, on GitHub Pages (free). Every push to `master` runs
`.github/workflows/deploy.yml`, which builds this site and publishes it.

- **Previous site:** the old Jekyll (AcademicPages) site is kept on the `academicpages-archive` branch and
  rebuilt into **/archive/** on every deploy. Old links such as `/publication/...` or `/talks/...` forward
  there automatically, old top-level pages (`/publications/`, `/cv/`, …) forward to the matching section
  here, and every PDF under `/files/` keeps its address.
- **Private previews:** `worker/` and `wrangler.jsonc` let the same code run on Cloudflare Workers behind a
  password (`BETA_PASSWORD` secret), if you ever want a private preview again.

## Google Search

The site publishes `/sitemap.xml`, a `robots.txt` that points to it, a canonical address on every page and
structured data (schema.org `Person` on the home page, `BlogPosting` on posts). The `/archive/` copy of the old
site is marked `noindex` at build time so it does not compete with the new pages.

To verify ownership in [Google Search Console](https://search.google.com/search-console), add a **URL prefix**
property for `https://vivekruhela.github.io/`, choose **HTML tag**, and paste the `content="..."` value into
`google_site_verification` in `src/data/site.yaml`. The text Google shows under your name comes from
`seo_description` in the same file.
