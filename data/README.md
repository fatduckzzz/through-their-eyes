# Chart audit data

Open data behind the "Charts" chapter. Charts are from Our World in Data (CC BY 4.0); each row links to its source.

- `chart-audit-sample.csv`: **120 charts drawn at random** from the 4180 charts in the Our World in Data sitemap (seed 20261127, drawn 2026-11-28). This is the **second audit**. The checker's thresholds were frozen on 18 November 2026 and the preprocessing on 2026-11-27, before this sample was drawn; the audit was run once.
- `chart-audit-first-sample.csv`: the **first audit**: 120 charts drawn at random on 2026-11-18 (seed 20261119, 4292 charts in the frame), analysed on images reduced to 480 px: 51 of 120 had at least one flagged pair. Checks afterwards showed that at 480 px the colour extraction missed the colours of thin lines and counted the publisher's logo as a chart colour, so we fixed the preprocessing and drew a fresh sample. The first audit is kept for transparency; its charts are not in the second.
- `chart-audit-trial-set.csv`: 30 hand-picked charts used to try the checker (6 per chart kind), now analysed like the second audit. **Not a sample.** Three of them appear up close in the story.

Columns: `flagged_any`, `protan`, `deutan`, `tritan` are 1 when the checker flags at least one pair of colours that collapse for that type of colour vision; `pairs_flagged` counts flagged pairs; `colours_found` counts category colours the checker found.

## Limits (please keep these with any figure you quote)
1. The checker has **not** been validated against people with colour vision deficiency. A flag is not proof that a reader fails.
2. One publisher, one house style. This is not "all charts".
3. The checker reads pixels. Sequential map scales and dense charts may be over-flagged, so results are given by chart kind.
4. The colour extraction is automated and imperfect: in a check of 30 of the 120 charts it found every colour a reader needs in 21; it still misses very small legend classes, overlapping lines and some sequential classes.
5. Whether a direct label or another second cue rescues a flagged pair is **not** measured.

Overall (second audit): 54 of 120 charts (45%, 95% interval 36–54%) have at least one flagged pair; 29 of 120 (24%) have a pair that becomes nearly identical (simulated colour difference under 13) for some type.
