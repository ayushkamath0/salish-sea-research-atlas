import { useEffect, useState, useRef } from 'react'
import {
  ChartNoAxesColumn,
  Sun,
  Snowflake,
  Sprout,
  Leaf,
  CalendarDays,
  Table2,
  Map as MapIcon,
  ArrowRight,
  Info,
  X,
  CircleCheck,
  Database,
  ArrowUpRight,
} from 'lucide-react'
import { scaleLinear } from 'd3'
import { loading, type Connection } from './connection'
import { AtlasMap } from './Map'
import {
  metric,
  probability,
  rankClass,
  periods,
  months,
  methods,
  graphs,
  cutoffs,
  shares,
  shared,
  initial,
  layers,
  type Options,
  type Study,
  type Cell,
} from './study'
import results from './results.json'
const icons = [CalendarDays, Snowflake, Sprout, Sun, Leaf]
const width = scaleLinear([0, 60], [0, 100])
const layerNotes = [
  'Select a quadrat to inspect its reported counts, coverage and seasonal rank.',
  'A high cell has positive Gi* and passes the selected adjusted threshold. Tests include the focal cell, even on islands.',
  'Seasonal and overall ranks break ties by ascending quadrat ID. Focusing the map never changes the eligible set.',
]
export function Choices({
  title,
  names,
  value,
  set,
  disabled = -1,
}: {
  title: string
  names: (string | number)[]
  value: number
  set: (n: number) => void
  disabled?: number
}) {
  return (
    <div className="choices" role="group" aria-label={title}>
      {names.map((n, i) => (
        <button key={n} aria-pressed={i === value} disabled={i === disabled} onClick={() => set(i)}>
          {n}
        </button>
      ))}
    </div>
  )
}
function Bars({ o, change }: { o: Options; change: (v: Partial<Options>) => void }) {
  return (
    <section className="card distribution">
      <div className="caption">
        <ChartNoAxesColumn size={18} />
        Seasonal distribution
      </div>
      <h2>Share of reported counts</h2>
      <div className="barlist">
        {periods.slice(1).map((a, j) => {
          const i = j + 1,
            Icon = icons[i]
          return (
            <button
              className={'bar b' + i}
              key={a}
              aria-pressed={o.period === i}
              onClick={() => change({ period: i })}
            >
              <Icon size={17} />
              <span>{a}</span>
              <i>
                <i style={{ width: width(shares[i]) + '%' }} />
              </i>
              <strong>{shares[i].toFixed(2)}%</strong>
            </button>
          )
        })}
      </div>
      <div className="muted foot">
        <Info size={15} />
        <span>
          Observation effort is unknown. These shares describe reports, not whale abundance.
        </span>
      </div>
    </section>
  )
}
function Ranking({ o, change }: { o: Options; change: (v: Partial<Options>) => void }) {
  const p = o.period || 1,
    k = cutoffs[o.k],
    n = shared[p][o.k],
    u = 2 * k - n
  return (
    <section className="card analysis">
      <div className="caption">Rank comparison · P5</div>
      <h2>{periods[p]} vs. overall</h2>
      <Choices
        title="Top k"
        names={cutoffs.map((v) => 'Top ' + v)}
        value={o.k}
        set={(k) => change({ k })}
      />
      <div className="stack">
        {[k - n, n, k - n].map((v, i) => (
          <span key={i} style={{ width: (100 * v) / u + '%' }} />
        ))}
      </div>
      <div className="splittext">
        {['Season only', 'In both', 'Overall only'].map((t, i) => (
          <span key={i}>
            {t}
            <strong>{[k - n, n, k - n][i]}</strong>
          </span>
        ))}
      </div>
      <p aria-live="polite">
        The lists share {n} of {u} distinct quadrats. Their Jaccard similarity is{' '}
        <strong>{(n / u).toFixed(3)}</strong>.
      </p>
      {p === 1 && o.k === 1 && (
        <p className="fine">
          The last two slots have ten tied candidates. Different tie choices give 36–38 winter-only
          cells.
        </p>
      )}
    </section>
  )
}
function Hotspots({ o, change }: { o: Options; change: (v: Partial<Options>) => void }) {
  const n = results[o.period][o.graph]
  return (
    <section className="card sensitivity">
      <div className="caption">Gi* sensitivity</div>
      <h2>Significant high cells</h2>
      <div className="param">Adjacency</div>
      <Choices
        names={graphs}
        title="Adjacency"
        value={o.graph}
        set={(graph) => change({ graph, method: graph === 2 && o.method === 1 ? 2 : o.method })}
      />
      <div className="param">Adjusted threshold</div>
      <Choices
        names={['0.01', '0.05', '0.10']}
        title="Adjusted threshold"
        value={o.alpha}
        set={(alpha) => change({ alpha })}
      />
      <div className="param">Inference method</div>
      {methods.map((m, i) => {
        const v = n[i]?.[o.alpha]
        return (
          <button
            key={m}
            className="infer"
            disabled={v === undefined}
            aria-pressed={o.method === i}
            onClick={() => change({ method: i })}
          >
            <span>{m}</span>
            <i>
              <b style={{ width: ((v ?? 0) / 41) * 100 + '%' }} />
            </i>
            <strong>{v ?? '—'}</strong>
          </button>
        )
      })}
      <p className="fine" aria-live="polite">
        <strong>{n[o.method]?.[o.alpha]} of 445</strong> cells pass.{' '}
        {o.graph === 2
          ? 'AI-assisted overlap check. The original 99,999-draw run did not test this graph.'
          : o.method === 2
            ? 'Exact labeling is an AI-assisted extension. Normal and permutation results reproduce P5.'
            : o.method === 1
              ? 'P5 permuted all labels 99,999 times, with seed 20261207.'
              : 'P5 used two-sided standard normal probabilities.'}{' '}
        Each method uses separate Benjamini–Hochberg adjustment.
      </p>
      <a href="#methods" className="textbtn">
        How the tests differ <ArrowRight size={15} />
      </a>
    </section>
  )
}
function Inspect({
  cell: c,
  o,
  close,
  overlap,
}: {
  cell: Cell
  o: Options
  close: () => void
  overlap: number[]
}) {
  const s = o.period,
    m = metric(c, o)
  return (
    <section className="card inspect" aria-live="polite">
      <button className="close" aria-label="Clear quadrat" onClick={close}>
        <X size={17} />
      </button>
      <div className="caption">Selected quadrat</div>
      <h2>Quadrat {c.id}</h2>
      <div className="facts">
        <span>
          {periods[s]} count
          <strong>{c.present[s] ? c.counts[s].toLocaleString() : 'All null'}</strong>
        </span>
        <span>
          Period rank<strong>{c.rank[s]} / 445</strong>
        </span>
      </div>
      <p className="fine">
        {c.present[s]} of {s ? 3 : 12} monthly fields populated.{' '}
        {c.present[s] < (s ? 3 : 12) ? 'P5 used zero for missing fields in sums.' : ''}
      </p>
      <p className="fine">
        {graphs[o.graph]} · {c.degree[o.graph]} neighbors
        {c.degree[o.graph] === 0 ? ' (self only)' : ''} · z = {m.z.toFixed(3)}
        <br />
        {methods[o.method]} adjusted p = {probability(m.q)}
      </p>
      {overlap.length > 0 && (
        <p className="fine">Interior overlap with {overlap.join(', ')}. P5 excludes these edges.</p>
      )}
      {c.calendarConflict && (
        <p className="fine">
          Calendar check flagged a monthly value above the number of possible dates.
        </p>
      )}
    </section>
  )
}
function Table({ data, o, pick }: { data: Study; o: Options; pick: (c: Cell) => void }) {
  const [query, setQuery] = useState(''),
    [sort, setSort] = useState('rank')
  const rows = data.cells
    .filter((c) => String(c.id).includes(query.trim()))
    .sort((a, b) =>
      sort === 'id'
        ? a.id - b.id
        : sort === 'q'
          ? (metric(a, o).q ?? 1) - (metric(b, o).q ?? 1)
          : a.rank[o.period] - b.rank[o.period],
    )
  return (
    <section className="card table">
      <div className="tabcontrol">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a quadrat"
          inputMode="numeric"
          aria-label="Find a quadrat"
        />
        <select aria-label="Order by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rank">Sort by rank</option>
          <option value="id">Sort by ID</option>
          <option value="q">Sort by adjusted p</option>
        </select>
      </div>
      <div className="scroll" tabIndex={0} role="region" aria-label="Quadrat results">
        <table>
          <caption>
            {periods[o.period]} · {graphs[o.graph]} · {methods[o.method]} · {rows.length} rows
          </caption>
          <thead>
            <tr>
              {[
                'ID',
                'Count',
                'Rank',
                'Fields',
                'z',
                'Adj. p',
                o.layer === 2 ? 'Membership' : 'High',
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const m = metric(c, o)
              return (
                <tr key={c.id}>
                  <td>
                    <button className="textbtn" onClick={() => pick(c)}>
                      {c.id}
                    </button>
                  </td>
                  <td>{c.present[o.period] ? c.counts[o.period] : 'Null'}</td>
                  <td>{c.rank[o.period]}</td>
                  <td>
                    {c.present[o.period]}/{o.period ? 3 : 12}
                  </td>
                  <td>{m.z.toFixed(2)}</td>
                  <td>{probability(m.q)}</td>
                  <td>
                    {o.layer === 2
                      ? ['Neither', 'Season', 'Overall', 'Both'][rankClass(c, o)]
                      : m.high
                        ? 'Yes'
                        : 'No'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
const stories = [
  [
    'Winter shifts the map',
    '36 of the 89 highest-ranked winter quadrats fall outside the year-round top 89. See where those rankings change.',
  ],
  [
    'Winter shifts the ranking',
    'Winter accounts for 7.43% of reports. Its top 89 quadrats share just 53 places with the year-round top 89.',
  ],
  [
    'Spring rankings diverge',
    'At the top-89 cutoff, spring and overall selections have 63 quadrats in common. That leaves 26 unique to spring.',
  ],
  [
    'A strong summer signal',
    'Summer accounts for over half of reported counts. The source includes additional summer monitoring, so reporting effort matters.',
  ],
  [
    'Fall tracks the overall ranking',
    'Fall shares 73 of its top 89 quadrats with the pooled selection, more than any other season at this cutoff.',
  ],
]
export function Explore({
  connection,
  study,
  dark,
  openFile,
}: {
  connection: Connection
  study: Study | null
  dark: boolean
  openFile: () => void
}) {
  const [o, setO] = useState(initial),
    [chosen, pick] = useState<Cell>(),
    [table, setTable] = useState(false)
  const detail = useRef<HTMLDivElement>(null)
  const change = (v: Partial<Options>) =>
    setO((prev) => {
      const next = { ...prev, ...v }
      if (next.layer === 2 && !next.period) {
        if (v.period === 0) next.layer = 0
        else next.period = 1
      }
      return next
    })
  useEffect(() => {
    if (chosen && innerWidth < 960) detail.current?.scrollIntoView({ block: 'nearest' })
  }, [chosen])
  const s = o.period
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="eyebrow">
            <span />
            Spatial ecology <b>·</b> 1999–2022
          </div>
          <h1>Southern Resident Orcas</h1>
          <p>Where do winter sighting reports differ from the year-round pattern?</p>
        </div>
      </section>
      <div className="wrap explorer">
        <div className="controls">
          <div className="seasons" role="group" aria-label="Season">
            {periods.map((season, i) => {
              const Icon = icons[i]
              return (
                <button key={i} aria-pressed={s === i} onClick={() => change({ period: i })}>
                  <Icon size={17} />
                  <span>{season}</span>
                </button>
              )
            })}
          </div>
          <div className="source">
            {study ? (
              <>
                <CircleCheck size={15} />
                {connection.local ? 'Local study' : 'NOAA'} · 445 quadrats
              </>
            ) : loading(connection.stage) ? (
              <span>Preparing map…</span>
            ) : (
              <button className="textbtn" onClick={openFile}>
                <Database size={16} />
                Open local study
              </button>
            )}
          </div>
          {study && (
            <div className="switch">
              <button aria-pressed={!table} onClick={() => setTable(false)}>
                <MapIcon />
                Map
              </button>
              <button aria-pressed={table} onClick={() => setTable(true)}>
                <Table2 />
                Table
              </button>
            </div>
          )}
        </div>
        <div className="workspace">
          <div className="left">
            {study && table ? (
              <>
                <Choices
                  title="Table layer"
                  names={layers}
                  value={o.layer}
                  set={(layer) => change({ layer })}
                />
                <Table data={study} o={o} pick={pick} />
              </>
            ) : (
              <AtlasMap
                connection={connection}
                study={study}
                o={o}
                change={change}
                selectCell={pick}
                chosen={chosen}
                dark={dark}
              />
            )}
            <div className="mapnote">
              <span>{s ? months[s] : 'All months'} · 1999–2022</span>
              <span>
                {study
                  ? layerNotes[o.layer]
                  : connection.local
                    ? 'Loading the verified local study.'
                    : loading(connection.stage)
                      ? 'Loading records from NOAA via Esri. Explore the study summaries while you wait.'
                      : 'Terrain only. Controls show verified study summaries.'}
              </span>
            </div>
          </div>
          <div className="sidebar" ref={detail}>
            {chosen && study && (
              <Inspect
                cell={chosen}
                o={o}
                close={() => pick(undefined)}
                overlap={study.overlap
                  .filter((v) => v.includes(chosen.id))
                  .flat()
                  .filter((i) => i !== chosen.id)}
              />
            )}
            {o.layer === 0 ? (
              <>
                <Bars o={o} change={change} />
                <section className="card finding">
                  <div className="caption">
                    <span className="dot" />
                    Research finding
                  </div>
                  <h2>{stories[s][0]}</h2>
                  <p>{stories[s][1]}</p>
                  <button className="textbtn" onClick={() => change({ layer: 2, period: s || 1 })}>
                    Compare rankings <ArrowRight size={16} />
                  </button>
                </section>
              </>
            ) : o.layer === 1 ? (
              <Hotspots o={o} change={change} />
            ) : (
              <>
                <Ranking o={o} change={change} />
                <Bars o={o} change={change} />
              </>
            )}
            {o.layer !== 1 && (
              <button
                className="card action"
                onClick={() => {
                  change({ layer: 1 })
                  if (innerWidth < 960) detail.current?.scrollIntoView({ block: 'start' })
                }}
              >
                Explore hotspot sensitivity <ArrowUpRight size={18} />
              </button>
            )}
          </div>
        </div>
        <section className="bottom">
          <div>
            <div className="caption">Reading the atlas</div>
            <h2>What does a count mean?</h2>
          </div>
          <div>
            <p>
              Each quadrat is a geographic cell with twelve calendar-month totals pooled over 24
              years. Four values exceed the number of possible dates. We use “reported counts”
              because the unit remains unresolved.
            </p>
            <a className="textbtn" href="#research">
              Read the study limitations <ArrowRight size={15} />
            </a>
          </div>
        </section>
      </div>
    </>
  )
}
