# Salish Sea Research Atlas · Validation report

> This audit records the scientific baseline and earlier summary release. Read the [provider-backed candidate validation](CANDIDATE.md) for the current architecture, scope and tests.

**24 December 2026 · [Live summary release](https://salish-sea-research-atlas.vercel.app) · Detailed research assets remain private**

The winter ranking result survived the reproducibility checks. The hotspot count depends on the testing method, the spatial graph and the correction family. Use this project to demonstrate spatial reasoning, reproducible analysis and query measurement. It cannot establish habitat preference or drive conservation decisions.

[Run the Atlas](../README.md) · [Release inventory and browser results](RELEASE.json) · [Raw SQL measurements](../src/trials.json) · [Aggregate test matrix](../src/results.json)

## Evidence and scope

| Work | What ran | Outcome |
| --- | --- | --- |
| Preservation | Enumerate and hash each original file, compare relative paths and SHA-256 before and after processing | 97/97 unchanged, 252,130,913 bytes. All additions live outside the academic directory. |
| Prior independent audit | Replay submitted Python in a fresh CPython 3.13.2 environment with copied inputs and no prior result files | 15 CSVs, verification JSON and six PNG figures matched byte for byte. Only platform and elapsed time differed in the summary. |
| Original figure review | Render submitted and regenerated figure PDFs at 300 dpi with Poppler | All six matched as RGB pixels. The PDF files differed in bytes. The eight-page paper was inspected, without a TeX rebuild. |
| Prior database audit | Import into a temporary local PostgreSQL 18.6 and PostGIS 3.6.2 cluster, run original SQL 01–06 and benchmark the query from 07 | Seven SQL relations matched, including 2,225 rank rows, 12 comparisons and 3,434 directed edges. The optional legacy Python database writer was outside this run. |
| Atlas implementation | Rebuild counts and spatial graphs from source, compute normal and exact inference, check the submitted simulation and the earlier audit | 4,450 existing cell-period-graph rows passed. The new graph adds 2,225 rows with normal and exact tests. |
| Presentation | Recount from the private export and compare with the typed controls, independent audit and query plans | 120 available high/low threshold checks, 12 rank comparisons, all seasonal shares and 40 timed SQL executions passed. |
| Standalone application | Clean npm installation in an isolated copy, production build, comparison against the working build and interactive tests | All 11 static files matched byte for byte on the same host. No hosted services participated. |

The academic source is Ayush Kamath's ACM-format graduate course report *Seasonal Southern Resident Orca Sightings and Spatial Hotspots*. The byline establishes the named author. It cannot establish every contributor, publication status or permissions. The subsequent audit, code, tests, research extensions and documentation are AI-assisted portfolio work. The masthead is AI-generated artwork. These checks are computational validation. They do not constitute peer review.

## Scientific findings

### What is counted?

The [NOAA Fisheries catalogue](https://www.fisheries.noaa.gov/inport/item/72522) describes sighting days. Its [field dictionary](https://www.fisheries.noaa.gov/inport/item/72545) describes unique sightings. The audit matched all 445 features and their properties and geometry arrays against the public service on the check date. The complete export matched the source file digest.

The builder checks each populated monthly field against the number of possible dates for that calendar month in 1999–2022. Four values exceed those bounds in two quadrats. For all 445 quadrats the TOTAL field equals the sum of the **pooled** monthly fields. Totals remain unchanged and the derivative uses **reported counts**. There is no support for inferring the exact counting mechanism from these totals.

Of 5,340 monthly fields, 2,655 are null. All 38 zero-total cells have 12 nulls. Only 44 cells contain positive observations in every month and those account for 55.73% of the reported sum. P5 treats null as zero for arithmetic. The Atlas retains the number of populated fields, hatches entirely null cells in the counts view and flags the calendar exceptions in local inspection. A null supplies no evidence of biological absence.

[NOAA's discussion of observation effort](https://www.fisheries.noaa.gov/west-coast/endangered-species-conservation/esa-section-7-consultation-tools-marine-mammals-west) and the source lineage describe uneven reporting opportunities. Repaired cells span approximately 3.91–68.76 km². Surveyed water area, effort, detection probability and event-level deduplication are unknown. The pooled monthly structure precludes annual trends and individual movement estimates.

### Ranking and influence

The winter and pooled top 89 share 53 cells. The union has 125, giving Jaccard similarity 0.424. With ascending ID for ties, winter shares 16, 53 and 74 at k = 45, 89 and 112. Every other season shares more at each cutoff. Ten winter candidates tie for the final two slots at k = 89, giving 36–38 winter-only cells over admissible ties.

The pooled comparator contains the season under test. In the earlier audit, using the other three seasons instead reduced summer similarity from 0.604 to 0.391 at k = 89. Winter still had the least overlap with the submitted tie rule. In a separate influence check, excluding both date-conflict cells lowered summer's share from 56.93% to 54.99%. The winter intersection stayed at 53 while exact winter queen highs went from 8 to 13. The primary results retain both cells.

### Spatial topology and rendering

1. Sort by unique quadrat ID. Repair the four invalid geometries in WGS84, project with longitude first to EPSG:32610, and require valid, nonempty Polygon or MultiPolygon output.
2. Query a Shapely STRtree for intersecting pairs. Consider each unordered pair once, then emit both directions. Queen uses boundary contact with disjoint interiors. Rook additionally requires shared boundary length strictly greater than 0.01 m. The focal cell enters Gi\* exactly once, including for isolated cells.
3. Compare full directed edge sets and row counts against the original exports. Queen has 1,083 unordered pairs, 2,166 directed edges and 3 isolated cells. Rook has 634 pairs, 1,268 directed edges and 6 isolated cells. Shapely and PostGIS both use GEOS, which limits implementation independence.
4. Preserve P5's graph. Add a separate intersection graph with 123 interior-overlap pairs involving 148 cells, giving 1,206 pairs and no isolates. Pairwise overlap areas sum to 0.4803554 m². These are very small slivers with potentially large effects on discrete adjacency. The outlines mark affected cells. The slivers themselves are too small to see at map scale.
5. Simplify only the display copy at 22 m with per-feature topology preservation. Convert to geographic coordinates and serialize to a local equirectangular display. The map uses one SVG path per quadrat and even-odd subpaths for all exterior and interior rings. It retains 1,157 holes across 128 cells and 1,610 rings in total. Each cell has its own fill, so an overlap between distinct cells cannot cancel both fills. The upper cell can obscure the lower one. Both remain available in the table.

The original figure code drew exteriors only. This affects display, while the statistics used full geometry. Independent per-feature simplification and coordinate rounding can still move shared edges. The map is a visual guide. All graph and area checks use unsimplified projected geometry. The audit also found that testing touches on repaired longitude/latitude coordinates yielded 0 winter queen exact highs, compared with 8 after projection. A provider-approved coverage model is still needed.

### Exact inference and sensitivity

Write *n* for 445, *m* for the number of cells including the focal one, *T* for the period total, *s* for the observed local sum and *S* for the population standard deviation. The self-inclusive binary-weight [Getis–Ord statistic](https://doi.org/10.1111/j.1538-4632.1995.tb00912.x) is

```text
z = (s − mT/n) / (S √[m(n − m)/(n − 1)])
```

P5 used a two-sided normal approximation and a separate seeded simulation. Its 99,999 unconditional relabelings moved whole five-period vectors including the focal value. The Monte Carlo p value uses (exceedances + 1) / 100,000 with seed 20261207. The earlier clean replay reproduced the submitted simulation. This implementation validates those saved probabilities, draw count and seed and recomputes the adjustment. No P5 simulation exists for the new overlap graph.

In the extension, every size-*m* subset of the labeled cells is equally likely for that marginal neighborhood. Repeated numeric values retain their distinct labels. [The exact algorithm](../research/science.py) updates integer subset counts in descending subset size. It sums counts at all totals *t* satisfying |nt − mT| ≥ |ns − mT| and divides by C(n,m). The packing width can hold the largest possible coefficient. Total probability mass and the finite-population second moment are checked at every size. Exact results use rational arithmetic through adjustment and are converted to numbers for the viewer. This computes marginal tails. It does not supply a joint distribution for simultaneous tests.

Each method receives a [Benjamini–Hochberg adjustment](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) within each period and graph. The viewer uses positive z and unrounded adjusted p ≤ α to identify high cells. These are counts of cells, which may be spatially connected.

| Period, α = 0.05 | P5 queen normal | P5 queen simulation | Extension queen exact | Extension rook exact | Extension including overlaps, exact |
| --- | ---: | ---: | ---: | ---: | ---: |
| All seasons | 11 | 3 | 3 | 0 | 7 |
| Winter | 31 | 7 | 8 | 0 | 13 |
| Spring | 9 | 2 | 2 | 0 | 5 |
| Summer | 13 | 4 | 4 | 0 | 7 |
| Fall | 11 | 3 | 3 | 0 | 7 |

Only one of 4,450 P5 high-cell decisions changes between simulation and exact inference at α = 0.05. The winter queen boundary case passes the threshold under exact inference. A separate enumeration in the private audit confirms the exact tail. The original simulation remains an accurate account of its seeded run.

**Model risk.** Exact winter queen counts are 0, 8 and 13 at α = 0.01, 0.05 and 0.10. Overlapping neighborhoods create dependent tests. Separate families leave selection across settings uncorrected. Across the ten original families, pooling all tests into one BH family per method reduced exact high decisions from 20 to 10. The audit's within-family [Benjamini–Yekutieli sensitivity check](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html) retained 3 exact highs across the ten families, none in winter. Exact computation cannot repair invalid exchangeability arising from uneven effort, areas and disconnected spatial structure.

## Database evidence

The query counts unordered projected polygons with touching boundaries. The explicit bounding-box filter admits candidates before the exact [ST_Touches](https://postgis.net/docs/ST_Touches.html) predicate. The benchmark changes the plan for the same query.

```sql
SELECT count(*) FROM bench_quadrats a
JOIN bench_quadrats b
  ON a.quad < b.quad
 AND a.geom_32610 && b.geom_32610
WHERE ST_Touches(a.geom_32610, b.geom_32610);
```

| Recorded series | Plain median ms | Indexed median ms | Plain / indexed | Timed runs per arm |
| --- | ---: | ---: | ---: | ---: |
| P4 · 11 Nov 2026 UTC | 638.375 | 156.534 | 4.08× | 5 |
| Independent repeat · fixed order | 225.544 | 65.880 | 3.42× | 5 |
| Independent repeat · alternating order | 222.693 | 60.277 | 3.69× | 10 |

[Individual measurements](../src/trials.json) come from the execution time field in [EXPLAIN ANALYZE](https://www.postgresql.org/docs/18/using-explain.html). [Evidence checks](../tools/evidence.mjs) compare them with the raw plans and the audit's recorded medians. The earlier audit ran the database experiments. The application validation rechecked the saved plans without timing another SQL session.

- In the historical 12 plans and 33 fresh plans, the join emitted 1,083 unordered pairs from 445 outer rows. The inner node was a sequential scan or an index scan as labeled. The final aggregate returns one row.
- Fixed-order experiments measured the unindexed block first, then created a GiST index and refreshed statistics. One warm-up per arm was excluded. The fresh run used PostgreSQL 18.6, PostGIS 3.6.2, Windows 11 and a new isolated cluster. Local buffer hits went from 269,327 to 8,716 per measured execution in the fresh fixed-order experiment.
- The ten alternating pairs reused the warmed indexed table and added a warmed unindexed copy, with one additional warm-up. The two copies competed for buffers. This is a robustness check where both order and memory conditions changed.
- Absolute times differ across experiments. Workload, operating system, hardware, cache and planner state limit comparisons. Import, index creation, rook boundary processing, Gi\*, transfer, browser rendering and scaling are excluded. The observed ratios refer solely to this join.

For a private recheck, the preserved historical plans are under `Orca_P5_Submission/provenance/database_outputs/`. The separate audit captured `audit/evidence/postgis.json` and `audit/evidence/fresh_plans.json`. Audit plan positions 0–5 and 6–11 are fixed-order blocks, 12 is the extra warm-up, and 13–32 are the alternating trials. A new experiment should receive a separate dated evidence directory.

## Engineering validation

The production application is a static Vite build. A React/TypeScript model joins controls to precomputed summaries and optional local study bytes. D3 controls zoom, thresholds and scales. The drawing group is memoized to avoid rerendering 445 cells while translating or scaling the map. Automatic theme persistence stores only the appearance choice. Web fonts, illustration and relief are local. Methods, Benchmarks and Research share a lazy chunk.

| Check | Recorded result |
| --- | --- |
| Environment | Windows x64, Node 24.13.0, npm 11.6.2, CPython 3.13.2. npm lock and [pinned science packages](../research/requirements.txt). |
| [Node tests](../tests/unit.test.mjs) | 6 passed, covering exhaustive example inference, threshold signs and precision, ranks, method separation, measured ratios and file rejection. |
| [Python tests](../tests/test_science.py) | 8 passed, covering corners, edges, slivers, gaps, holes, islands, invalid shapes, repeated labels, all subset sizes in a six-cell example, multiplicity, degenerate inputs and calendar checks. |
| [Browser tests](../tools/browser.mjs) | Chrome 159.0.8154.113, Firefox 162.0.1 and Playwright WebKit 27.2 passed. Checked at 320, 390, 768, 1024 and 1440 CSS pixels. Touch emulation in Chrome and WebKit at 390 × 844. |
| Accessibility | 27 axe scans across three engines, zero reported violations under the selected WCAG A and AA rule tags. The isolated static build also passed 18 scans. Checked keyboard skip and dialog dismissal. WebKit explicitly focuses the skip link before activation. |
| Real map | Each engine found 445 paths and 1,610 rings. Each passed 256 point-in-fill probes, one true interior and one point inside the largest hole in each of 128 affected quadrats. Checked the 148 overlap outlines, winter classifications, rank shifts and the boundary case in the table. |
| Synthetic map regression | Each engine checked an empty hole and simultaneous coverage by two distinct SVG polygons. Separate Python fixtures verify geometric predicates. |
| Data isolation | Static server returned 404 for both private resources. The viewer rejected an unrecognized file, opened the verified local layer and cleared it on reload. The private server returned a valid PDF signature. No unexpected external requests or writes were detected in the main browser test page. |
| [Release inventory](RELEASE.json) | 11 files, 1,240,028 raw bytes. Entry JS 105,708 gzip bytes. All JS 110,853 gzip bytes. No source maps. The first light view skipped the secondary page chunk, dark terrain and private files. |

The full local browser run recorded DOMContentLoaded at 369 ms in Chrome, 321 ms in Firefox and 97 ms in WebKit. These single loopback observations include the test harness. They do not measure visual completeness, real network performance or Core Web Vitals. Gzip figures are local compression estimates. The inventory records build hashes and both test runs.

**Coverage limits.** Automated scans cannot establish WCAG conformance. Physical phones, branded Safari, screen readers, high-contrast modes, and zoomed text still warrant manual checks. The ring test samples one hole per affected cell, with a full ring-count check. The CI workflow has been prepared and the commands exercised locally. No hosted workflow ran. Python versions are pinned without platform wheel hashes. The exact export is digest-pinned, so a changed library, ring order or serialization can cause the viewer to reject an otherwise similar rebuild. Investigate the difference before accepting another hash.

## Release decision

**The [summary site](https://salish-sea-research-atlas.vercel.app) is live on Vercel Hobby.** The [publication review](PUBLICATION.md) records the scope and rights basis. The academic submission, audit and private exports stay separate. No Git push or external correspondence occurred.

### Production verification

The Vercel dry run and upload contained 11 reviewed static assets plus one configuration file. Production deployment `dpl_A8RFAe3pZRidAXapZ6mdnzNtQmDR` completed on 24 December 2026. An unauthenticated client checked the production alias. All 11 static responses matched the SHA-256 inventory, including notices and fonts. The response security headers matched the configuration. Fingerprinted assets carried immutable cache directives. Each of 15 tested private, source or diagnostic URLs returned 404, including the research export and PDF. Production smoke tests passed in Chrome, Firefox and WebKit at desktop and mobile widths, including the winter count, paper dialog, research notes, benchmark results and dark mode. The 27 automated accessibility scans were performed on the local builds. The owner-authorized public surface covers only analytical findings and the application assets.

| Asset | Basis and disposition |
| --- | --- |
| Source compilation and study geometry | The [NOAA ArcGIS item](https://noaa.maps.arcgis.com/home/item.html?id=8f779d13d31449adb963837511bd5b95) was publicly accessible. The item's license and credit fields and the layer's copyright field were empty when checked. The InPort warranty statement does not provide an affirmative redistribution grant for The Whale Museum's compilation. [NOAA's policy](https://www.fisheries.noaa.gov/national/about-us/website-policies-and-disclaimers) distinguishes external works. The GeoJSON, row-level exports, polygon boundaries and detailed screenshots stay private. |
| Analytical narrative and aggregate findings | The site uses the project's seasonal shares, rank intersections, counts of test decisions and measured SQL timings. There is no raw research table or substitute location layer. See the [asset decision](PUBLICATION.md) before expanding scope. |
| Paper and figures | The submitted PDF contains derived maps. The public interface supplies a citation and local access explanation. Public PDF and image distribution require confirmation of course, author and embedded-material permissions. |
| Geographic backdrop | NOAA NCEI, 2022, [ETOPO 2022 15 Arc-Second Global Relief Model](https://doi.org/10.25921/fd45-gt74), accessed 24 December 2026. [CC0 terms](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022). Terrain shading and labels provide geographic context only. [Model documentation](https://doi.org/10.5194/essd-17-1835-2025). |
| Fonts, runtime code and art | The build extracts runtime licenses, including Source Serif 4 and DM Sans, into `dist/notices.txt`. Retain the AI illustration disclosure. No general license for the academic bundle is assumed. |

### Hosting configuration

Only the `salish-atlas/` project is a candidate source root. [vercel.json](../vercel.json) specifies Vite, `npm ci --ignore-scripts`, `npm run build` and output `dist/`. Hash navigation needs no server routes. The policy limits resources and connections to the same origin, blocks framing and gives fingerprinted assets long-lived cache headers. [.vercelignore](../.vercelignore) limits build inputs. [The release checker](../tools/check-release.mjs) pins four public assets, validates generated notices and filenames, scans for common data signatures and caps raw bytes at 1,300,000 and gzip JS at 180,000. These checks supplement manual review.

The private review server binds to IPv4 loopback, validates the Host header, permits GET only, avoids caching and verifies both private file digests. Any process with access to the same local machine may be able to request these resources. Use a trusted machine, stop it after review and never tunnel it. The static deployment needs no secrets, functions or database. Confirm that the intended use fits [Vercel Hobby](https://vercel.com/docs/plans/hobby) and its [fair-use guidelines](https://vercel.com/docs/limits/fair-use-guidelines). [Vite hosting reference](https://vercel.com/docs/frameworks/frontend/vite).

### Priorities before broader use

1. **Before distributing additional assets**, secure the owner's approval and record permission boundaries by asset. Confirm course rules, collaborators and historical tool use. Keep every private sibling and private screenshot out of any upload. No blanket release license has been added.
2. **Before interpreting the counts biologically**, resolve the calendar exceptions, null semantics, reporting effort, species identification rules and authoritative grid precision with the provider. Preserve the current input as a separate version.
3. **Before making confirmatory claims**, prespecify a graph, null, family, threshold and tie rule. Collect effort and detection data to justify exchangeability or a restricted model. Quantify sensitivity to cell area and coverage choices.
4. **Before calling the interface production-validated**, run hosted CI after approval, test screen readers and real devices, and collect field performance. For scaling claims, benchmark index build costs and larger representative workloads under controlled cache conditions.
