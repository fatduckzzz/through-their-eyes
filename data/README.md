# Chart audit data

Open data behind the "Charts" chapter. Charts are from Our World in Data (CC BY 4.0); each row links to its source.

- `chart-audit-sample.csv`: **120 charts drawn at random** from the 4180 charts in the Our World in Data sitemap (seed 20261127, drawn 2026-11-28). This is the **second audit**. The checker's thresholds were frozen on 18 November 2026 and the preprocessing on 2026-11-27, before this sample was drawn; the audit was run once.
- `chart-audit-first-sample.csv`: the **first audit**: 120 charts drawn at random on 2026-11-18 (seed 20261119, 4292 charts in the frame), analysed on images reduced to 480 px: 51 of 120 had at least one flagged pair. Checks afterwards showed that at 480 px the colour extraction missed the colours of thin lines and counted the publisher's logo as a chart colour, so we fixed the preprocessing and drew a fresh sample. The first audit is kept for transparency (first-pass flags only); its charts are not in the second.
- `chart-audit-trial-set.csv`: 30 hand-picked charts used to try the checker (6 per chart kind), now analysed like the second audit. **Not a sample.** Three of them appear up close in the story.

## Two levels: flagged and confirmed
The checker first **flags** pairs of colours that become nearly the same under a simulation of colour vision deficiency. Some flags are not real clashes: a pair may keep a visible shade difference, or one of the "colours" may not be part of the chart (an edge blend, a speck, a header band). So every flagged pair was then checked on the chart's own pixels, with two independent simulations of dichromacy (Brettel et al. as used by the checker, and the Machado et al. 2009 matrices) and a test of whether both colours fill real areas of the chart. The rules were written down before any pair was checked (`chart_audit/v4_plan_b/protocol_v4_clash_check.md` in the open repository) and not changed afterwards. Each flagged pair lands in one tier:

- **confirmed**: both colours are real chart colours, they are clearly different in typical vision, and under both simulations they become near-identical (CIEDE2000 under 10 and lightness difference under 10) for the type of colour vision listed;
- **borderline**: real colours, but only one simulation (or a slightly larger difference) says they merge;
- **obvious shade step**: real colours, but a visible light-to-dark step remains under both simulations: not a clash;
- **not a chart colour**: one of the two colours is an antialiasing blend, a tiny speck or a header or footer band.

Columns. First pass: `flagged_any`, `protan`, `deutan`, `tritan` are 1 when the checker flags at least one pair for that type; `pairs_flagged` counts flagged pairs; `colours_found` counts category colours the checker found. Strict check: `confirmed_any`, `confirmed_protan`, `confirmed_deutan`, `confirmed_tritan` are 1 when at least one pair is **confirmed** (for that type); `pairs_confirmed`, `pairs_borderline`, `pairs_obvious_shade_step`, `pairs_not_chart_colour` count the pairs in each tier (they add up to `pairs_flagged`).

## Limits (please keep these with any figure you quote)
1. Neither the checker nor the strict check has been validated against people with colour vision deficiency. A confirmed pair is a clash in a simulation, not proof that a reader fails.
2. The strict-check rules were fixed in advance but applied to charts we had already audited; there is no held-out set. The two-simulation rule is conservative, so the confirmed share is a lower bound on charts with a real clash.
3. One publisher, one house style. This is not "all charts".
4. The checker reads pixels. Sequential map scales and dense charts may be over-flagged, so results are given by chart kind.
5. The colour extraction is automated and imperfect: in a check of 30 of the 120 charts it found every colour a reader needs in 21; it still misses very small legend classes, overlapping lines and some sequential classes.
6. Whether a direct label or another second cue rescues a confirmed pair is **not** measured.

Overall (second audit): the checker flagged 54 of 120 charts (45%, 95% interval 36–54%); 26 of 120 (22%, 15–30%) have at least one **confirmed** pair; 37 of 120 (31%) have a confirmed or borderline pair. Of 221 flagged pairs: 65 confirmed, 56 borderline, 70 obvious shade step, 30 not a chart colour.
