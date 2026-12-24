# Salish Sea Research Atlas · Résumé options

**Project heading**
Salish Sea Research Atlas | Graduate spatial analysis and AI-assisted research software extension

Pick the line most relevant to the role. The graduate report credits Ayush Kamath. The portfolio implementation and independent computational checks are AI-assisted extensions. Use an action verb only for work you personally performed or directed and can explain. Keep the disclosure with the project when combining phases.

## Data engineering

- Benchmarked a PostGIS polygon self-join on 445 spatial units. A GiST index reduced median execution time from 638.4 to 156.5 ms across five timed runs per plan, with the same 1,083 touching pairs.

**Evidence** · [P4 timings and two independent repeats](../src/trials.json). The alternating-order repeat measured 3.69×. The ratio applies to the join alone.

## Data analytics

- Compared seasonal and pooled rankings for 445 Salish Sea quadrats across three cutoffs. Identified 36 winter-only cells in the top 89 and documented the effect of tied counts and uneven observation effort.

**Evidence** · [Ranking checks](VALIDATION.md#ranking-and-influence). The 36 is a ranking difference. It does not imply exclusive winter use.

## GIS

- Compared queen and rook adjacency across 3,434 directed links and used an AI-assisted topology audit to identify 123 overlapping polygon pairs. Including overlaps changed the winter exact high-cell count from 8 to 13.

**Evidence** · [Projected geometry and rendering](VALIDATION.md#spatial-topology-and-rendering). Both counts use a 0.05 within-family adjusted threshold. The overlap graph is a sensitivity analysis.

## Research software

- Directed an AI-assisted React, TypeScript and D3 research explorer with a version-checked NOAA ArcGIS layer, reproducible Python analysis, 21 automated unit tests and browser regression checks in Chrome, Firefox and WebKit.

**Evidence** · [Engineering validation](CANDIDATE.md) and [browser log](CANDIDATE.json). Automated accessibility scans cover selected views. The [summary site](https://salish-sea-research-atlas.vercel.app) is live. Hosted CI is pending.

## Scientific computing

- Compared 99,999 random relabelings with an AI-assisted exact subset calculation for 4,450 spatial tests. Isolated one winter decision that crossed the adjusted 0.05 threshold when simulation error was removed.

**Evidence** · [Exact marginal inference](VALIDATION.md#exact-inference-and-sensitivity). The subset algorithm counts multiplicities with integer dynamic programming. Exactness applies to the assumed random-labeling model.

## Interview context

Use the original report title and identify it as an ACM-format graduate course submission. Lead with the seasonal question, then distinguish the original normal and simulation results from the subsequent exact test. Explain the direct NOAA connection, separate statistical outputs and why the archived dataset and paper remain private. Avoid claims of ACM publication, population change, habitat selection, regulatory impact, full WCAG conformance or a fourfold gain across the entire pipeline.
