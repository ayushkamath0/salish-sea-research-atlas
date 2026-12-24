import { sourceItem, serviceTerms } from './connection'
import { useState } from 'react'
import { median, scaleLinear } from 'd3'
import { Choices } from './Explore'
import { example } from './study'
import trials from './trials.json'
const grid = [0, 1, 4, 2, 3, 20]
function Methods() {
  const [kind, setKind] = useState(0),
    [focus, select] = useState(0)
  const brush = grid
    .map((_, i) => i)
    .filter((i) => {
      const dx = Math.abs((i % 3) - (focus % 3)),
        dy = Math.abs(Math.floor(i / 3) - Math.floor(focus / 3))
      return kind ? dx + dy <= 1 : Math.max(dx, dy) <= 1
    })
  const all = brush.length === 6
  const result = all ? null : example(grid, brush)
  return (
    <>
      <div className="eyebrow">
        <span />
        Methods · Interactive lesson
      </div>
      <h1>What makes a hotspot?</h1>
      <p className="lead">
        Gi* compares a local sum with what we would expect if counts were reassigned across the map.
        Both the neighborhood and the reference distribution matter.
      </p>
      <section className="pair lesson">
        <div className="card">
          <div className="caption">Synthetic teaching grid · Six cells</div>
          <h2>Choose a focal cell</h2>
          <Choices
            title="Teaching grid adjacency"
            names={['Queen', 'Rook']}
            value={kind}
            set={setKind}
          />
          <div className="grid">
            {grid.map((n, i) => (
              <button
                key={i}
                aria-label={'Cell ' + (i + 1) + ', value ' + n}
                aria-pressed={focus === i}
                className={brush.includes(i) ? 'neighbor' : ''}
                onClick={() => select(i)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="fine">
            Dark teal marks the focal cell. Pale teal marks{' '}
            {kind ? 'edge neighbors' : 'edge and corner neighbors'}. These invented values
            illustrate the method.
          </div>
        </div>
        <div className="card" aria-live="polite">
          <div className="caption">Local statistic · binary weights</div>
          <h2>{brush.length} cells including the focal cell</h2>
          {result ? (
            <>
              <p>
                The selected sum is <strong>{result.sum}</strong>. Its expected sum is{' '}
                {result.expected.toFixed(2)}, with a standard deviation of {result.sd.toFixed(2)}.
              </p>
              <div className="formula">
                z = ({result.sum} − {result.expected.toFixed(2)}) / {result.sd.toFixed(2)} ={' '}
                {result.z.toFixed(3)}
              </div>
              <h3>Try all 720 assignments</h3>
              <p>
                {result.extreme} assignments are at least as far from the mean as this one, in
                either direction. The unadjusted exact p is <strong>{result.p.toFixed(4)}</strong>.
              </p>
            </>
          ) : (
            <p>
              Every cell is included. Permuting the values cannot change their total, so the
              denominator is zero and Gi* is undefined. Try a corner or rook adjacency.
            </p>
          )}
        </div>
      </section>
      <div className="reading">
        <h2>From a local sum to a decision</h2>
        <p>
          With n quadrats, m selected cells and population standard deviation S, the local standard
          deviation under random labeling is S √[m(n − m)/(n − 1)]. A cell without neighbors
          contributes only its own value.
        </p>
        <h3>Original study · P5</h3>
        <p>
          <strong>Normal.</strong> Compare the standardized deviation with a two-sided normal tail.
          Sparse neighborhoods and highly skewed counts can make that approximation unreliable.
        </p>
        <p>
          <strong>Permutation.</strong> Randomly move whole five-period vectors, including the focal
          value, 99,999 times. Count absolute deviations at least as large as observed. Add one to
          the exceedances and divide by 100,000. The seed is 20261207.
        </p>
        <h3>AI-assisted research extension</h3>
        <p>
          <strong>Exact.</strong> Each m-subset of labeled values is equally likely. Dynamic
          programming counts subsets at every possible sum, retaining duplicate labels. Sum the
          inclusive tails and divide by the number of subsets. This removes Monte Carlo uncertainty
          while keeping the exchangeability assumption.
        </p>
        <p>
          <strong>Coverage.</strong> P5 used exact touches after geometry repair and projection to
          UTM zone 10N. Rook contact also requires more than 1 cm of shared boundary. A separate
          sensitivity graph adds 123 pairs with overlapping interiors. Their combined overlap is
          under 0.5 m². This perturbation is not a claim about the true grid.
        </p>
        <h3>Why adjust the probabilities?</h3>
        <p>
          Testing many cells creates many chances for a small p. Within each period, graph and
          method, sort the 445 p values. Multiply each by 445 divided by its rank, then take the
          running minimum from the largest rank back, capped at one. High cells have a positive z
          and pass this Benjamini–Hochberg threshold. The correction does not cover all exploratory
          comparisons or guarantee independence.
        </p>
      </div>
    </>
  )
}
function Benchmark() {
  const [i, set] = useState(0)
  const r = trials[i],
    meds = [median(r.plain)!, median(r.gist)!]
  const x = scaleLinear([0, 750], [0, 100])
  return (
    <>
      <div className="eyebrow">
        <span />
        Engineering · PostgreSQL 18.6 / PostGIS 3.6.2
      </div>
      <h1>One join, two query plans</h1>
      <p className="lead">
        How much does a spatial index change the cost of finding all touching pairs among 445
        polygons?
      </p>
      <section className="card bench">
        <Choices title="Benchmark series" names={trials.map((t) => t.name)} value={i} set={set} />
        <h2 aria-live="polite">
          {(meds[0] / meds[1]).toFixed(2)}× speedup for the adjacency query
        </h2>
        <p>Median execution time in milliseconds · {r.gist.length} measurements per plan</p>
        <div className="plot">
          {[r.plain, r.gist].map((samples, j) => (
            <div key={j}>
              <div className="measure">
                <strong>{j ? 'GiST index scan' : 'Sequential scan'}</strong>
                <strong>{meds[j].toFixed(3)} ms</strong>
              </div>
              <div className="track" aria-hidden="true">
                <div style={{ width: x(meds[j]) + '%' }} />
                {samples.map((v, k) => (
                  <i key={k} title={v + ' ms'} style={{ left: x(v) + '%', top: 5 + (k % 3) * 7 }} />
                ))}
              </div>
            </div>
          ))}
          <div className="ticks">
            {x
              .ticks(5)
              .filter((v) => v <= 750)
              .concat(750)
              .map((n) => (
                <span key={n} style={{ left: x(n) + '%' }}>
                  {n}
                </span>
              ))}
          </div>
        </div>
        <p className="fine">
          Bars show medians. Dots show individual executions. Every join emitted 1,083 distinct
          unordered pairs.
        </p>
        <details>
          <summary>View raw timings</summary>
          <table>
            <thead>
              <tr>
                <th>Run</th>
                <th>Plain · ms</th>
                <th>GiST · ms</th>
              </tr>
            </thead>
            <tbody>
              {r.plain.map((t, k) => (
                <tr key={k}>
                  <td>{k + 1}</td>
                  <td>{t.toFixed(3)}</td>
                  <td>{r.gist[k].toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
      <div className="reading">
        <h2>What changed?</h2>
        <p>
          The inner scan originally visited 445 rows for every outer row. GiST looks up bounding-box
          candidates before the exact touch test. Both plans used the same query on projected
          geometry.
        </p>
        <pre>{`SELECT count(*) FROM bench_quadrats a
JOIN bench_quadrats b
  ON a.quad < b.quad
 AND a.geom_32610 && b.geom_32610
WHERE ST_Touches(a.geom_32610, b.geom_32610);`}</pre>
        <p>
          P4 saved the original plans. The AI-assisted audit repeated that fixed order on a fresh
          temporary cluster, excluding one warm-up per arm. The alternating experiment reversed the
          first arm of each successive pair using two copies that competed for local buffers.
        </p>
        <p>
          These EXPLAIN ANALYZE timings exclude index creation, import, the rest of the analysis and
          browser rendering. Cache state and hardware affect the result.
        </p>
      </div>
    </>
  )
}
function Research() {
  return (
    <>
      <div className="eyebrow">
        <span />
        Research notes · Ayush Kamath
      </div>
      <h1>The winter ranking shifts</h1>
      <p className="lead">
        Overall counts favor high-volume seasons. Which places would a pooled ranking overlook?
      </p>
      <section className="pair">
        <div className="card">
          <div className="caption">Original graduate study · P5</div>
          <h2>36 winter-only quadrats</h2>
          <p>
            Winter and the overall top 89 share 53 cells. Winter has the least overlap with the
            pooled selection at 45, 89 and 112. Summer accounts for 56.93% of reported counts.
          </p>
          <p>
            With queen adjacency at adjusted 0.05, winter has 31 high cells under the normal
            approximation and seven under random labeling.
          </p>
        </div>
        <div className="card">
          <div className="caption">AI-assisted extension · Codex</div>
          <h2>One decision changes</h2>
          <p>
            Exact random labeling gives eight winter high cells. One additional cell passes the
            adjusted 0.05 threshold. Including interior overlaps raises the exact count to 13.
          </p>
          <p>
            Tie choices allow 36–38 winter-only cells. Winter still has the least overlap across the
            three cutoffs.
          </p>
        </div>
      </section>
      <article className="reading">
        <h2>What the observations can support</h2>
        <p>
          NOAA Fisheries distributes monthly quadrat aggregates attributed to The Whale Museum. The
          dataset description refers to sighting days. The field dictionary describes sightings.
          Four monthly values exceed the number of possible dates, so this atlas uses “reported
          counts.”
        </p>
        <p>
          Of 5,340 monthly fields, 2,655 are null. All 38 zero-total cells have twelve nulls. P5
          treated nulls as zero in sums. A null does not establish absence. Only 44 quadrats have
          every field populated, and they account for over half the sum.
        </p>
        <p>
          Observation effort varies and is unknown. The geographic units differ in area. Relabeling
          assumes exchangeable cells. Neither the rankings nor the high-cell counts establish
          abundance, ecological preference, trends, individual movements or management priorities.
        </p>
        <h2>Research and reproducibility</h2>
        <p>
          Ayush Kamath conducted the original graduate study. The computational audit, exact tests
          and overlap analysis are subsequent AI-assisted work. The masthead is an AI-generated
          illustration.
        </p>
        <p>
          All 97 submitted files retained their hashes. An isolated Python rebuild reproduced 15
          CSVs and six PNG figures byte for byte. Independent PostGIS checks matched all 3,434
          directed pairs. The Benchmarks page includes the query and individual execution times.
        </p>
        <h2>Sources and access</h2>
        <p>
          This atlas presents independently computed summaries. The Whale Museum supplied the
          sightings compilation. NOAA credits The Whale Museum, NMFS Protected Resources Division
          and NMFS Central Puget Sound. NOAA Fisheries, West Coast Regional Office, distributes this
          layer via Esri ArcGIS Online. NOAA provides the data without warranty. See the source
          record for limitations. This project has no agency endorsement.
        </p>
        <p>
          On the Explorer, your browser requests the historical boundaries and monthly totals
          directly from NOAA’s public feature service on Esri ArcGIS Online. Esri receives your
          network request. The Atlas checks the response against the original study before joining
          the results. The seasonal ranks, Gi* overlays and sensitivity comparisons are project
          analyses. Use the map for research only. It is unsuitable for navigation.
        </p>
        <p>
          The service provides aggregated reports rather than real-time whale positions. The project
          does not host the original dataset or raw observations. Courtesy of the National Oceanic
          and Atmospheric Administration.
        </p>
        <ul>
          <li>
            <a href={sourceItem}>NOAA feature layer</a> ·{' '}
            <a href={serviceTerms}>Esri service terms</a> ·{' '}
            <a href="https://whalemuseum.org/pages/the-whale-hotline-sightings-network">
              The Whale Museum
            </a>
          </li>
          <li>
            <a href="https://www.fisheries.noaa.gov/inport/item/72522">
              NOAA Fisheries · TWM 1999–2022
            </a>{' '}
            and <a href="https://www.fisheries.noaa.gov/inport/item/72545">field dictionary</a>
          </li>
          <li>
            <a href="https://doi.org/10.25921/fd45-gt74">NOAA NCEI · ETOPO 2022 · CC0</a> (accessed
            24 December 2026) and{' '}
            <a href="https://doi.org/10.5194/essd-17-1835-2025">model documentation</a>
          </li>
          <li>
            <a href="https://doi.org/10.1111/j.1538-4632.1995.tb00912.x">Ord and Getis · 1995</a>{' '}
            and{' '}
            <a href="https://doi.org/10.1111/j.2517-6161.1995.tb02031.x">
              Benjamini and Hochberg · 1995
            </a>
          </li>
          <li>
            <a href="/notices.txt">Software and font licenses</a>
          </li>
        </ul>
      </article>
    </>
  )
}
export default function Pages({ view }: { view: string }) {
  return (
    <div className="wrap article">
      {view === 'methods' ? <Methods /> : view === 'benchmarks' ? <Benchmark /> : <Research />}
    </div>
  )
}
