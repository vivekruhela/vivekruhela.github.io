---
title: "Statistical fine-mapping, post 2.1: your first association test, every variant at once"
date: 2026-12-19
type: method
series: finemap
part: "2.1"
summary: "How a genome-wide association study works, from one regression on one variant to millions of them: linear and logistic regression, why we adjust for principal components, the 5e-8 threshold, and how to read a Manhattan plot, a QQ plot and the inflation factor lambda. Then we check our hits against the answer key, in 443 people and in 10,000."
tags: ["GWAS", "association", "Manhattan plot", "QQ plot", "statistical genetics", "tutorial"]
draft: false
---

[![Code](https://img.shields.io/badge/code-GitHub-181717?logo=github)](https://github.com/vivekruhela/statistical-genetics/tree/main/posts/2.1-first-gwas)
[![Languages](https://img.shields.io/badge/code-R%20%2B%20Python-2f6f9f)](https://github.com/vivekruhela/statistical-genetics)
[![License](https://img.shields.io/badge/license-MIT-blue)](https://github.com/vivekruhela/statistical-genetics/blob/main/LICENSE)

## Contents

- [Ten thousand coin tosses](#ten-thousand-coin-tosses)
- [One variant, one test](#one-variant-one-test)
- [Why the PCs are in the model](#why-the-pcs-are-in-the-model)
- [Every variant at once](#every-variant-at-once)
- [Why 5 × 10⁻⁸](#why-5--10-8)
- [Reading a Manhattan plot](#reading-a-manhattan-plot)
- [QQ plots and lambda](#qq-plots-and-lambda)
- [Checking against the answer key](#checking-against-the-answer-key)
- [What a hit doesn't tell you](#what-a-hit-doesnt-tell-you)
- [Pitfalls](#pitfalls)
- [A short checklist](#a-short-checklist)
- [Try it yourself](#try-it-yourself)
- [Concepts in this post](#concepts-in-this-post)
- [References](#references)

## Ten thousand coin tosses

Give ten thousand people a coin each and ask them to toss it twenty times. Most will get somewhere
around ten heads. But a handful will get sixteen or seventeen, and if you only met one of them you'd
swear the coin was bent. Nothing is wrong with their coins. You just looked at ten thousand of them,
and with that many, a few will look strange by chance.

A genome-wide association study (GWAS) [@1,2] is that experiment with millions of coins. For every common
variant in the genome we ask one small question: do people who carry more copies of this allele
have a higher trait, or more of the disease? Each question is a simple regression. The hard part
isn't any single test. It's that we run millions of them, and some will look convincing by luck
alone. Most of this post is about telling those apart from the real ones.

We'll do it in three steps. First one variant, by hand, so that every number a GWAS reports has a
meaning. Then every variant at once, with PLINK 2 [@3], and how to read the two plots every GWAS
paper shows. Last, because our cohort is simulated and we know the truth, we'll check what the scan
found against what was planted, in our 443 people and in a cohort of 10,000.

## One variant, one test

Start with one variant. In our cohort, the strong trait locus L05 has one causal variant that
explains about 8% of the trait's variance; we'll cheat and take it straight from the answer key.

Each person has 0, 1 or 2 copies of its ALT allele. That count is the **additive coding**: we
assume each copy shifts the trait by the same amount. Then we fit a straight line:

$$\text{trait} = \beta_0 + \beta \times \text{ALT copies} + \text{sex} + \text{age} + \text{PC}_1 + \dots + \text{PC}_{10} + \varepsilon$$

$\beta$ (the **effect size**) is how much the trait goes up per copy, its **standard error** says how
sure we are of it, $t = \beta / \text{SE}$ is the test statistic, and the **p-value** is how often a
$t$ that big would turn up if the variant did nothing.

<iframe src="/finemap/2.1/one-variant.html" title="The trait by genotype at the L05 variant, with the fitted line, and the share of cases by genotype at the L08 variant" width="100%" height="480" style="border:0;" loading="lazy"></iframe>

On the left, each dot is a person, spread sideways a little so they don't pile up. The diamonds are
the average trait for each genotype: 47.7 with no copies (213 people), 52.0 with one (197) and 57.2
with two (33). The dashed line
is the fit. For this variant:

| Model | $\beta$ (trait units per copy) | SE | $p$ | True $\beta$ |
|---|---|---|---|---|
| sex, age | 4.20 | 0.69 | 2.3 × 10⁻⁹ | 4.38 |
| sex, age, 10 PCs | 4.51 | 0.69 | 1.6 × 10⁻¹⁰ | 4.38 |

The estimate lands close to the true effect the simulation planted: 4.51 against 4.38, well inside
one standard error. With an SE of 0.69, anything from about 3.2 to 5.9 would have been just as
unsurprising. That's how precisely 443 people can pin down even a variant that explains 8% of the
variance.

**A disease is the same idea with a different line.** For a yes/no outcome we can't fit a straight
line through zeros and ones, so we fit **logistic regression**: the same right-hand side, but it
predicts the log odds of being a case. Now $\beta$ is a log odds ratio, and $e^\beta$ is the
**odds ratio** per copy. On the right of the figure is our disease locus, L08 (146 of our 443 people are
cases). Among people with no copies of the ALT allele, 45% are cases; with one copy, 26%; with two,
14%. Here the ALT allele protects. Fitted with sex, age and 10 PCs, the odds ratio is 0.44 per copy
($p$ = 9.5 × 10⁻⁶): each copy cuts the odds of the disease by more than half.

The planted effect at L08 is on a different scale: the simulation adds it to an unseen "liability",
and people above a threshold get the disease. A liability effect and an odds ratio measure the
same thing in different units, so we don't compare the two numbers directly here; the answer key
below checks whether the scan finds the locus at all.

## Why the PCs are in the model

Post 1.3 showed what happens without them. Our cohort mixes five populations, and anything that
differs between them, in the trait or in allele frequencies, can make a variant look associated
when it isn't. The first ten principal components describe each person's ancestry, and putting
them in the model compares people of similar ancestry with each other [@4]. Sex and age are there for the
ordinary reason: they affect the trait, and taking them out leaves less noise.

For this one strong variant the PCs barely move $\beta$: from 4.20 to 4.51, less than half a
standard error (the table above). Their
job shows up across the whole genome, as we'll see in the QQ plot.

## Every variant at once

A GWAS is that regression repeated for every variant. You could write it as a loop, and for
learning that's exactly what you should do once:

```r
for (j in seq_len(nrow(genotypes))) {
  fit <- lm(trait ~ genotypes[j, ] + covariates)
  results[j, ] <- summary(fit)$coefficients[2, ]
}
```

In practice everyone uses a program built for it. PLINK 2 does the same regression, written to run
across millions of variants in minutes:

```bash
plink2 --pfile cohort --keep people.txt --maf 0.05 \
  --pheno pheno_covar.tsv --pheno-name trait_q \
  --covar pheno_covar.tsv --covar-name male age PC1-PC10 --covar-variance-standardize \
  --glm hide-covar omit-ref --out trait
```

`--maf 0.05` keeps variants whose minor allele is at least 5% (rarer ones are too few for 443
people). `hide-covar` reports only the variant's row, not the covariates'. `omit-ref` makes PLINK
test the ALT allele: by default it tests the *minor* allele, which flips from variant to variant
and makes signs hard to compare with other studies.

To make sure PLINK does nothing magic, step 2 repeats the test by hand on the whole of L05's
chromosome, two ways: one `lm()` per variant for the 200 variants around L05, and the same formula
in matrix form for all 133,307 of them at once.

| Method | Variants | Largest difference in $\beta$ | Largest difference in $-\log_{10} p$ |
|---|---|---|---|
| one `lm()` per variant | 200 | 4.9 × 10⁻⁶ | 1.7 × 10⁻⁶ |
| matrix form | 133,307 | 5.0 × 10⁻⁶ | 2.1 × 10⁻⁶ |

They agree with PLINK to the digits it prints: PLINK writes six significant figures, so a difference
in the sixth digit is rounding. In R, the 200 `lm()` fits took 0.1 seconds. That sounds quick, but at
that pace the whole chromosome would take about a minute and all 5.7 million variants tens of
minutes; the matrix form did the whole chromosome in 2 seconds. That gap is why nobody runs a GWAS as
a loop.

For the disease, `--glm` fits logistic regression, with one extra option: `firth-fallback`. When a
variant is rare among the cases, ordinary logistic regression can fail to converge or give absurd
estimates; Firth's penalised version [@8] stays sensible, and PLINK switches to it only where it's
needed.

## Why 5 × 10⁻⁸

Our scan tests 5,735,552 common variants. At the usual $p < 0.05$, about 5% of
them would pass by chance: that's about 287,000 false hits, the ten thousand coins all
over again.

The fix is to ask for much stronger evidence. If you made $N$ independent tests and wanted only a
5% chance of *any* false hit, you'd use $0.05 / N$ (the Bonferroni correction). Neighbouring variants
are correlated, though, because of linkage disequilibrium, so the genome holds fewer independent
tests than variants. Estimates for European genomes come to about one million independent common
variants [@6], and $0.05 / 10^6 = 5 \times 10^{-8}$. That's the **genome-wide significance**
threshold, $-\log_{10} p \approx 7.3$, and it has become the standard. Many papers also mark
**suggestive** hits at $10^{-5}$: not evidence, but worth a second look.

## Reading a Manhattan plot

<iframe src="/finemap/2.1/manhattan.html" title="Manhattan plots of the trait and the disease, our 443 people with sex, age and 10 PCs" width="100%" height="620" style="border:0;" loading="lazy"></iframe>

Each dot is one variant: its position along the genome on the x-axis, chromosome after
chromosome, and $-\log_{10} p$ on the y-axis, so stronger evidence sits higher. The dotted line is
$5 \times 10^{-8}$, the dashed one $10^{-5}$. The variants in our teaching loci are orange.

A real signal looks like a **tower**, not a single dot. A causal variant drags its neighbours up
with it, because they're in linkage disequilibrium with it and so carry part of its signal. A lone
dot with no neighbours is more often a genotyping error than biology. The tower's height tells you
how strong the evidence is; its width tells you how far LD stretches there, which is exactly the
problem post 2.2 takes on: which variant in the tower is the cause?

In the trait scan, 12 variants cross $5 \times 10^{-8}$, all in one tower on chromosome 19: L05,
topped by the planted causal variant itself ($p = 1.6 \times 10^{-10}$). Counting suggestive
hits too, 145 variants pass $10^{-5}$ in 15 places: besides L05, one is L02, another teaching
locus, and 13 are places where nothing was planted. With millions of tests, a dozen chance towers at $10^{-5}$ is about what to expect. In the
disease scan nothing crosses the line. Its strongest signal is at L08, our disease locus, at
$p = 2.2 \times 10^{-6}$: suggestive, and no more.

## QQ plots and lambda

A Manhattan plot shows where the strong signals are. A **QQ plot** asks a different question: does
the scan as a whole behave the way it should?

<iframe src="/finemap/2.1/qq.html" title="QQ plots of three scans: the trait without PCs, the trait with 10 PCs, and the disease with 10 PCs" width="100%" height="470" style="border:0;" loading="lazy"></iframe>

Sort the scan's p-values, and plot each one against where it would fall if no variant did
anything (a perfectly uniform spread). Under the null, the points sit on the diagonal. A few real
signals lift the top right corner off it and leave the rest on the line. A scan that rises off the
line early, all along its length, is inflated: something other than a few causal variants is
pushing many variants up.

The usual single number is the **genomic inflation factor** $\lambda$ [@5]: the median test
statistic divided by the median expected under the null. With our three scans:

| Scan | $\lambda$ | Genome-wide hits | Loci | Suggestive loci |
|---|---|---|---|---|
| trait, sex and age only | 2.60 | 158 | 38 | 814 |
| trait, sex, age, 10 PCs | 1.02 | 12 | 1 | 15 |
| disease, sex, age, 10 PCs | 1.02 | 0 | 0 | 10 |

Without the PCs, $\lambda$ is 2.60, and 158 variants in 38 places cross the genome-wide line. Only 7
of them are at a teaching locus (L05). The rest come from ancestry, 96 of them on chromosome 2 alone. This
is post 1.3's warning in numbers: our trait differs between the five populations, so any variant
whose frequency differs between them looks associated. With 10 PCs in the model, $\lambda$ falls to
1.02 and one locus remains.

Post 1.3 promised to explain why $\lambda$ can sit a little above 1 honestly. A trait shaped by
thousands of small variants (most real traits) lifts many variants a little, each tagging some
causal variant nearby, and in a big study that raises the median even with no confounding at all
[@9]. LD score regression [@10] was built to tell this kind of inflation from confounding. Our
simulated trait has only a handful of causal loci, so here $\lambda$ comes out at 1.02 once the
PCs are in.

## Checking against the answer key

This is where a simulation earns its keep. The data have ten teaching loci; L10 stays hidden for
the capstone, so we check the other nine. For each, step 3 asks: did a scan reach
$5 \times 10^{-8}$ anywhere in the locus, and is its top variant the one that was planted?

We do it twice. Once with our own scan of 443 people, and once with the 10,000-person European GWAS
cohort that comes with the data, as summary statistics at the loci (adjusted for age and sex).

<iframe src="/finemap/2.1/loci.html" title="The nine teaching loci side by side: the trait in 443 people and in 10,000, and the disease in 10,000" width="100%" height="780" style="border:0;" loading="lazy"></iframe>

| Locus | What was planted | Found in 443 | Found in 10,000 | Top variant is the causal one (10,000) |
|---|---|---|---|---|
| L01 | a trait variant acting through methylation and expression | no | yes | no (ranks 5th) |
| L02 | two expression variants; the trait follows expression | suggestive | yes | no (ranks 11th) |
| L03 | a trait variant in moderate LD with an expression variant | no | yes | no (ranks 4th) |
| L04 | one variant acting on expression and on the trait | no | yes | no (ranks 14th) |
| L05 | a strong trait variant (8% of variance) | yes | yes | yes |
| L06 | an expression variant with no trait effect | nothing, rightly | nothing, rightly | n/a |
| L07 | two trait variants | no | yes | yes |
| L08 | a disease variant | suggestive | yes | yes |
| L09 | a variant common in Yoruba genomes, rare in European ones | no | yes | yes |

In 443 people only L05 clears the line; L02 and L08 reach suggestive, and the other five planted
signals are lost in the noise. With 10,000 people all eight are found. Just as important, nothing
crosses the line where nothing was planted: not at L06, which changes expression but not the trait,
and not for the disease at any locus but L08.

The difference is **power**. For one variant, the expected $\chi^2$ statistic is roughly
$N \times r^2$, the sample size times the share of variance it explains. L05 explains 8%: in 443
people that's a $\chi^2$ around 38 ($p \approx 5 \times 10^{-10}$), enough to clear the line
(ours came out at $6.56^2 \approx 43$). A variant that
explains 1% gives about 4.5 in 443 people ($p \approx 0.03$, invisible) and about 100 in 10,000
(overwhelming). Most variants behind real traits explain far less than 1%, which is why GWAS went
from thousands of people to hundreds of thousands [@11].

## What a hit doesn't tell you

**The top variant usually isn't the cause.** In the tower of a real hit, the causal variant and its
LD neighbours all carry the signal, and noise decides which one comes out on top. In the 10,000-person
cohort, the planted causal variant is the top variant at four of the eight loci (L05, L07, L08 and
L09). At the other four it ranks 4th, 5th, 11th and 14th, within 1.4 units of $-\log_{10} p$ of the
leader. Even our small disease scan shows it: its top variant at L08 is a neighbour, not the planted
one. Working out which variant is causal is
fine-mapping, the subject of post 2.2.

**The effect size is too big.** A hit that only just clears the threshold got there partly because
noise pushed it up. Select variants by their p-value and you select the ones whose estimate is
inflated: the **winner's curse** [@7]. A replication in new people usually finds a smaller effect.
Our one hit, L05, is too strong to show it much: 4.51 in 443 people against a planted 4.38, and 4.28
in 10,000. The curse bites hardest on hits that only just clear the line, and with 443 people we
have none of those.

**A hit is an association, not a mechanism.** It says that somewhere in this stretch of DNA there's
something that matters. Which gene, in which tissue, in which direction: that's the rest of this
series.

## Pitfalls

- **Rare variants and logistic regression.** With few carriers among the cases, the ordinary fit
  breaks; use Firth's correction (`firth-fallback`) or a saddle-point test.
- **Relatives.** Post 1.3 removed close relatives. Large studies keep them and use a mixed model such
  as REGENIE [@12] or SAIGE [@13], which also copes with unbalanced case-control ratios.
- **Mixing ancestries.** PCs fix most of the confounding, but allele frequencies and LD differ
  between ancestries, so many studies analyse each one separately and combine them by meta-analysis.
- **Which allele is the effect allele?** A $\beta$ means nothing without knowing which allele it's
  per copy of. Always report it, and check it before comparing studies.
- **Genome build.** Positions differ between GRCh37 and GRCh38. Mixing them makes variants vanish or
  land in the wrong place. Our data are GRCh38.

## A short checklist

1. **Code genotypes additively** (0, 1, 2 copies of a named allele), and say which allele.
2. **Adjust for sex, age and PCs**, and pick linear or logistic regression to match the outcome.
3. **Filter by allele frequency** to what your sample size can test.
4. **Use $5 \times 10^{-8}$** for genome-wide significance; treat $10^{-5}$ as suggestive only.
5. **Check the QQ plot and $\lambda$** before believing any hit.
6. **Look at the tower**, not just the dot: a lone variant with no LD neighbours is suspicious.
7. **Expect the top variant to be a neighbour of the cause**, and the effect size to shrink on
   replication.

## Try it yourself

The whole post runs on the playground from post 0, after post 1.3:

```bash
conda activate statgen-r
bash posts/2.1-first-gwas/run_all.sh data results/post-2.1 results/post-1.3               # R
TRACK=python bash posts/2.1-first-gwas/run_all.sh data results/post-2.1 results/post-1.3  # Python
```

and `bash posts/2.1-first-gwas/check.sh data` runs both and checks that R and Python give the same
numbers.

The by-hand test for a whole chromosome is a few lines of linear algebra. Project the covariates out
of the trait and of every variant, then one regression slope per variant:

```python
import numpy as np

def gwas(G, y, X):
    """G: variants x people (ALT copies), y: trait, X: people x covariates with an intercept."""
    q, _ = np.linalg.qr(X)
    y_r = y - q @ (q.T @ y)                      # trait with covariates projected out
    G_r = G - (G @ q) @ q.T                      # each variant likewise
    gg = (G_r ** 2).sum(1)
    beta = G_r @ y_r / gg
    df = len(y) - X.shape[1] - 1
    se = np.sqrt(((y_r ** 2).sum() - beta ** 2 * gg) / df / gg)
    return beta, se, beta / se                   # compare with a t distribution on df
```

A few things to try:

1. Run the trait scan with 1, 2 and 5 PCs instead of 10. Where does $\lambda$ settle?
2. Lower `--maf` to 0.01. What happens to the QQ plot, and to the disease scan?
3. Use the 10,000-person summary statistics to work out how many people L09 would need to cross
   $5 \times 10^{-8}$ (hint: $\chi^2 \approx N r^2$).

<details>
<summary><strong>For the curious</strong>: the formulas</summary>

**Least squares.** With $X$ the covariates (including an intercept) and $g$ the genotype, the
estimate is $\hat\beta = \frac{g_r^\top y_r}{g_r^\top g_r}$, where $g_r$ and $y_r$ are $g$ and $y$
with $X$ projected out (the Frisch–Waugh–Lovell theorem). Its variance is $\hat\sigma^2 / g_r^\top g_r$,
with $\hat\sigma^2$ the residual variance on $n - q - 1$ degrees of freedom.

**Logistic regression** has no closed form. Newton's method repeats
$\beta \leftarrow \beta + (X^\top W X)^{-1} X^\top (y - \mu)$, with $\mu$ the fitted probabilities
and $W = \mathrm{diag}(\mu(1-\mu))$, until it stops moving; the standard errors come from
$(X^\top W X)^{-1}$ at the end.

**Lambda.** $\lambda = \mathrm{median}(\chi^2_j) / 0.455$, where $\chi^2_j$ is each variant's
statistic converted to one degree of freedom and 0.455 is the median of a $\chi^2_1$.

**Power.** For a variant explaining a share $r^2$ of the variance, the expected test statistic is
about $1 + N r^2 / (1 - r^2)$, the non-centrality of a $\chi^2_1$.

</details>

## Concepts in this post

- **Additive coding:** a genotype as 0, 1 or 2 copies of one allele, each copy with the same effect.
- **Effect size ($\beta$):** the change in the trait per copy; for a disease, the log odds ratio.
- **Odds ratio:** how much one copy multiplies the odds of the disease.
- **Multiple testing:** running so many tests that some pass by chance.
- **Genome-wide significance:** $p < 5 \times 10^{-8}$, about 0.05 divided by a million independent tests.
- **Manhattan plot:** $-\log_{10} p$ of every variant along the genome.
- **QQ plot:** observed against expected p-values, to check a scan as a whole.
- **Genomic inflation factor ($\lambda$):** the scan's median test statistic over the null median.
- **Power:** the chance of detecting a real effect; grows with sample size times variance explained.
- **Winner's curse:** effect sizes of hits are overestimated because they were selected for being large.

## References

1. Uffelmann E et al. Genome-wide association studies. *Nature Reviews Methods Primers* 1, 59
   (2021). [doi:10.1038/s43586-021-00056-9](https://doi.org/10.1038/s43586-021-00056-9)
2. Marees AT et al. A tutorial on conducting genome-wide association studies: quality control and
   statistical analysis. *International Journal of Methods in Psychiatric Research* 27, e1608
   (2018). [doi:10.1002/mpr.1608](https://doi.org/10.1002/mpr.1608)
3. Chang CC et al. Second-generation PLINK: rising to the challenge of larger and richer datasets.
   *GigaScience* 4, 7 (2015). [doi:10.1186/s13742-015-0047-8](https://doi.org/10.1186/s13742-015-0047-8)
4. Price AL et al. Principal components analysis corrects for stratification in genome-wide
   association studies. *Nature Genetics* 38, 904–909 (2006).
   [doi:10.1038/ng1847](https://doi.org/10.1038/ng1847)
5. Devlin B, Roeder K. Genomic control for association studies. *Biometrics* 55, 997–1004 (1999).
   [doi:10.1111/j.0006-341X.1999.00997.x](https://doi.org/10.1111/j.0006-341X.1999.00997.x)
6. Pe'er I, Yelensky R, Altshuler D, Daly MJ. Estimation of the multiple testing burden for
   genomewide association studies of nearly all common variants. *Genetic Epidemiology* 32, 381–385
   (2008). [doi:10.1002/gepi.20303](https://doi.org/10.1002/gepi.20303)
7. Zöllner S, Pritchard JK. Overcoming the winner's curse: estimating penetrance parameters from
   case-control data. *American Journal of Human Genetics* 80, 605–615 (2007).
   [doi:10.1086/512821](https://doi.org/10.1086/512821)
8. Firth D. Bias reduction of maximum likelihood estimates. *Biometrika* 80, 27–38 (1993).
   [doi:10.1093/biomet/80.1.27](https://doi.org/10.1093/biomet/80.1.27)
9. Yang J et al. Genomic inflation factors under polygenic inheritance. *European Journal of Human
   Genetics* 19, 807–812 (2011). [doi:10.1038/ejhg.2011.39](https://doi.org/10.1038/ejhg.2011.39)
10. Bulik-Sullivan BK et al. LD Score regression distinguishes confounding from polygenicity in
    genome-wide association studies. *Nature Genetics* 47, 291–295 (2015).
    [doi:10.1038/ng.3211](https://doi.org/10.1038/ng.3211)
11. Visscher PM et al. 10 years of GWAS discovery: biology, function, and translation. *American
    Journal of Human Genetics* 101, 5–22 (2017).
    [doi:10.1016/j.ajhg.2017.06.005](https://doi.org/10.1016/j.ajhg.2017.06.005)
12. Mbatchou J et al. Computationally efficient whole-genome regression for quantitative and binary
    traits. *Nature Genetics* 53, 1097–1103 (2021).
    [doi:10.1038/s41588-021-00870-7](https://doi.org/10.1038/s41588-021-00870-7)
13. Zhou W et al. Efficiently controlling for case-control imbalance and sample relatedness in
    large-scale genetic association studies. *Nature Genetics* 50, 1335–1341 (2018).
    [doi:10.1038/s41588-018-0184-y](https://doi.org/10.1038/s41588-018-0184-y)
14. Koenig Z et al. A harmonized public resource of deeply sequenced diverse human genomes.
    *Genome Research* 34, 796–809 (2024). [doi:10.1101/gr.278378.123](https://doi.org/10.1101/gr.278378.123)

*Every figure was made for this post with the code in `posts/2.1-first-gwas/`. The genotypes are
from the HGDP + 1000 Genomes panel [@14]; the traits and the 10,000-person cohort were simulated by
the data build.*
