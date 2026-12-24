# Salish Sea Research Atlas

**Where does the winter distribution of reported Southern Resident orca sightings differ from the year-round pattern?** And how much does a hotspot map change when we change the definition of a neighbor or the statistical test?

In the Salish Sea, **36 of the 89 highest-ranked winter quadrats fall outside the year-round top 89**. The size of the hotspot pattern depends on the statistical test. With the same queen neighbors and a 0.05 adjusted threshold, the winter count changes from **31** with a normal approximation to **7** with permutation testing and **8** with exact random labeling.

This React and D3 atlas explores 445 geographic cells, called *quadrats*, using monthly reports pooled across 1999–2022. The Whale Museum compiled the sightings and NOAA Fisheries distributes the layer. The project connects a Python spatial analysis, a PostGIS query benchmark and a browser-based reconstruction of the study.

[Publication checklist](docs/PREFLIGHT.md) · [Candidate validation](docs/CANDIDATE.md) · [Build hashes and browser logs](docs/CANDIDATE.json) · [Provider terms](docs/RUNTIME-REVIEW.md) · [Scientific audit](docs/VALIDATION.md) · [Per-run SQL timings](src/trials.json) · [Résumé options](docs/RESUME.md)

**[Open the live Atlas](https://salish-sea-research-atlas.vercel.app)** · [Run locally](#try-the-interactive-study)

The Explorer draws NOAA records directly in the browser. The screenshot shows the data-saving view.

**Engineering highlights** · A web worker verifies the source before joining statistical results. The alternating-order PostGIS repeat returned the same 1,083 touching pairs and reduced median join time from 222.693 to 60.277 ms with GiST (**3.69×**). Browser checks compare every rendered polygon part and interior ring against a reference point.

![The Atlas in light mode with the Salish Sea relief map and four seasonal shares](docs/screens/explorer.png)

## Try the interactive study

Use Node 24.13.0 and npm 11.6.2 from this directory. On Windows, use `npm.cmd` if script execution is restricted.

```sh
npm ci --ignore-scripts
npm run build
npm run candidate
```

After starting the local server, open `http://127.0.0.1:4176`. The Explorer requests about 4.4 MB directly from NOAA via Esri on the first visit to the map. Select **Load map** on data-saving or very slow connections. No API key, hosted database, map tile service or paid subscription is required.

1. Select **Compare rankings** from the opening view to see the winter shift. Compare the top 45, 89 and 112. See how many cells the lists share and how tied values affect the boundary.
2. Choose **Winter**, **Hotspots**, **Queen** and **0.05**. Switch among Normal, Permutation and Exact. Then compare Rook and Include overlaps. An unavailable simulation is explicitly disabled.
3. In **Methods**, select a middle cell with queen adjacency. All six cells enter the sum, so its variance is zero. Switch to rook to see the calculation and all 720 assignments in this **synthetic teaching example**.
4. In **Benchmarks**, compare the historical and repeat timings. Expand the raw measurements. **Research** explains the study's scope, limitations and source records.

The map checks the source version before drawing any study cells. Click a quadrat or use **Table** for counts, reporting coverage, ranks and adjusted probabilities. Zoom, change season or vary the inference controls without additional provider requests.

**If the service is unavailable**, terrain and verified summaries remain usable. The map explains the failure and offers a retry. There are no simulated sightings. For authorized offline review, **Open local study** accepts the digest-checked `research.atlas` in memory.

[Dark sensitivity view](docs/screens/inference-dark.png) · [Mobile layout](docs/screens/mobile.png) · [Findings and limitations](docs/screens/research.png)

## What changed across seasons?

| Period | Share of reported counts | Shared with overall top 89 | Season only |
| --- | ---: | ---: | ---: |
| Winter · Dec–Feb | 7.43% | 53 | 36 |
| Spring · Mar–May | 11.75% | 63 | 26 |
| Summer · Jun–Aug | 56.93% | 67 | 22 |
| Fall · Sep–Nov | 23.89% | 73 | 16 |

P5 ranks by descending count and ascending cell ID. Ten candidates tie for the last two winter slots. Other tie choices give 36–38 winter-only cells. Winter has the fewest cells in common with the pooled ranking at all three cutoffs. The pooled baseline includes each season, which favors high-volume seasons.

**What was measured?** The source description and field dictionary differ on the counting unit. Four monthly entries exceed the possible number of calendar dates. The Atlas uses *reported counts*. Nearly half the monthly fields are null. P5 counts them as zero when summing, while the detailed view preserves reporting completeness. Observation effort is unavailable. These summaries cannot establish abundance, habitat preference, yearly change or conservation priorities.

### Why the choice of test matters

P5 used self-inclusive Getis–Ord Gi\* with binary neighborhoods. For each period, graph and method, 445 two-sided tests receive a separate Benjamini–Hochberg adjustment. A high cell has a positive statistic and an adjusted probability at or below the selected threshold.

The **AI-assisted extension** computes exact probabilities under the same random-labeling model. It also tests a separate graph that includes 123 overlapping polygon pairs. At 0.05 the winter exact count changes from 8 with queen touches to 13 with overlaps included, and to 0 under rook adjacency. Exact calculation removes simulation error. Exchangeable labeling and the choice of graph remain scientific assumptions.

![An interactive six-cell lesson shows the neighborhood sum, expected value, scale and exact tail](docs/screens/methods.png)

## How much did the spatial index help?

Median database execution time for a single projected polygon self-join with a bounding-box filter and `ST_Touches`. Both plans returned 1,083 unordered pairs. Speedup is the ratio of the unindexed and indexed medians.

| Experiment | Timed runs per plan | Sequential | GiST | Ratio |
| --- | ---: | ---: | ---: | ---: |
| Archived P4 | 5 | 638.375 ms | 156.534 ms | 4.08× |
| Audit repeat, same order | 5 | 225.544 ms | 65.880 ms | 3.42× |
| Audit repeat, alternating order | 10 | 222.693 ms | 60.277 ms | 3.69× |

The benchmark excludes index construction, imports, rook adjacency, statistical analysis and rendering. Cache state and machine load matter. [Verification and query scope](docs/VALIDATION.md#database-evidence) cover the 40 timed observations and five warm-ups.

![Alternating query timings with individual executions and median bars](docs/screens/benchmarks.png)

## How the Atlas works

| Component | Responsibility |
| --- | --- |
| [Private builder](research/build.py) and [scientific functions](research/science.py) | Validate source hashes and totals, repair geometry, project to UTM 10N, build STRtree graphs, compute exact subset tails and serialize a separate display layer. |
| [Provider worker](src/provider.worker.ts) and [reconstruction](src/provider.ts) | Check all requested attributes and coordinates, reconstruct ranks and Gi* scores and apply precomputed adjusted probabilities. [Derived file contract](docs/CANDIDATE.md#what-the-build-contains) |
| [Typed study model](src/study.ts) and [results](src/results.json) | Separate P5 and extended tests, verify local imports and classify cells before display rounding. |
| [Map](src/Map.tsx) and [explorer](src/Explore.tsx) | React, TypeScript, D3 zoom and scales, memoized SVG cells, even-odd polygon fills, offline relief, tabular inspection and light/dark settings. |
| [Research sections](src/Pages.tsx) | Lazy-loaded lesson, benchmark traces, methodology and provenance. |
| [Build checks](tools/check-release.mjs) | Vite static output, locked notices, approved asset hashes, size budgets and leakage checks. |
| [CI](.github/workflows/validate.yml) | Type-check, build, synthetic science tests, Node checks, Playwright and axe. No credentials or deployment step. |

### Reproduce the checks

```sh
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:browser
# Optional integration run against the actual service
npm run test:live
# Optional offline, timeout and live retry test with npm run candidate running separately
node tools/recovery.mjs
```

Windows runs the installed Chrome channel plus Playwright Firefox and WebKit. Linux uses Playwright Chromium, Firefox and WebKit. On Linux, add `--with-deps` to the install command if system libraries are missing. Use `node tools/browser.mjs --capture` to refresh the data-saving screenshots. The default CI suite intercepts provider failures and does not require external data. For work on the interface, use `npm run dev`.

The Python tests run on constructed fixtures without the academic dataset. In an isolated Python 3.13.2 environment, run

```sh
python -m pip install --only-binary=:all: -r research/requirements.txt
python -B -m unittest discover -s tests -v
```

### Rebuild the authorized research layer

This step needs the preserved submission and its separate audit. Keep all four directories as siblings. Only `salish-atlas/` is a candidate application root.

```text
workspace/
  salish-atlas/          application and documentation
  Orca_P5_Submission/    original academic files, read only
  audit/                 manifest, independent numerical checks and plan evidence
  atlas-private/         local environment, exports, geometry probes and private captures
```

From `salish-atlas/`, after the static build, use the following PowerShell commands. Skip environment creation and installation when reusing the prepared private environment.

```powershell
py -3.13 -m venv --copies ..\atlas-private\env
$python = '..\atlas-private\env\Scripts\python.exe'
& $python -m pip install --only-binary=:all: -r research/requirements.txt
& $python -B research/build.py
node --experimental-strip-types tools/evidence.mjs
node --experimental-strip-types tools/derive.mjs
node --experimental-strip-types tools/provider-check.mjs
node tools/browser.mjs --local --capture
node tools/provider-browser.mjs --live --local --capture
npm.cmd run review
```

The builder verifies all 97 academic files before and after computation. It reads the submitted simulation and rechecks its adjustment. The separate audit replay regenerated the draws. For a fresh historical replay or database benchmark, follow `audit/REPRODUCE.md` on a separate working copy. Saved timings describe a specific run. A fresh run requires separate evidence.

The terrain WebPs are included. To regenerate them, place the [NOAA ETOPO 2022 N60 W135 surface tile](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_N60W135_surface.tif) at `../atlas-private/relief.tif` and run `python research/relief.py` with the pinned environment. It checks the input digest. Review any changed digest, geometry, precision or encoding before updating a pinned artifact.

## Attribution and release status

**Academic work.** Ayush Kamath conducted the original graduate research on seasonal sighting patterns and spatial hotspots. The P5 analysis incorporates the earlier P4 database work.

**Subsequent work.** The independent computational checks, exact and overlap analyses, software and documentation are AI-assisted portfolio work using Codex. The masthead is an AI-generated illustration. The academic submission and its text, maps and results remain separate.

**Data.** [NOAA Fisheries InPort 72522](https://www.fisheries.noaa.gov/inport/item/72522) attributes the study layer to The Whale Museum. See the [field dictionary](https://www.fisheries.noaa.gov/inport/item/72545) and [source item](https://noaa.maps.arcgis.com/home/item.html?id=8f779d13d31449adb963837511bd5b95). [Distribution scope](docs/PREFLIGHT.md) distinguishes attributed browser access from separately hosting the compilation or detailed captures. Public files include inspectable derived graph edges and adjusted probabilities. They can be joined to matching provider records. The relief uses [NOAA NCEI ETOPO 2022](https://doi.org/10.25921/fd45-gt74) under [CC0](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022). It is unsuitable for navigation. Runtime package and font notices are generated in `dist/notices.txt`.

**Hosting** · The [Vercel configuration](vercel.json) builds a static `dist/`. Both [usage reviews](docs/PREFLIGHT.md#final-assessment-of-the-two-licensing-questions) passed for this free academic portfolio based on published terms. The original dataset and detailed screenshots stay outside the application root.
