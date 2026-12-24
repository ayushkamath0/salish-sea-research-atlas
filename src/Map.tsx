import { ConnectionPanel, Credits, type Connection } from './connection'
import { useEffect, useRef, useState, useMemo, memo } from 'react'
import {
  zoom,
  zoomIdentity,
  select,
  scaleThreshold,
  type ZoomBehavior,
  type ZoomTransform,
} from 'd3'
import {
  Plus,
  Minus,
  LocateFixed,
  Maximize,
  Minimize,
  Layers,
  ChevronDown,
  MapPin,
  Eye,
  EyeOff,
} from 'lucide-react'
import {
  metric,
  probability,
  rankClass,
  layers,
  periods,
  type Cell,
  type Study,
  type Options,
} from './study'

export const counts = ['#bce3d4', '#67c9ae', '#20a798', '#087480', '#164868', '#1b2447']
const countScale = scaleThreshold<number, string>().domain([5, 20, 100, 500, 1500]).range(counts)
const ranking = ['#b2c5c3', '#007c77', '#ca572d', '#303f64']
const high = '#d23c1d'
function color(c: Cell, o: Options) {
  if (o.layer === 1) {
    const m = metric(c, o)
    return m.high ? high : m.low ? '#294ccc' : '#8faeae'
  }
  if (o.layer === 2) return ranking[rankClass(c, o)]
  return c.present[o.period] ? countScale(c.counts[o.period]) : 'url(#missing)'
}
const labels: [string, number, number, string, number?][] = [
  ['Vancouver', -123.12, 49.28, 'city'],
  ['Victoria', -123.365, 48.427, 'left'],
  ['Seattle', -122.33, 47.61, 'city'],
  ['Bellingham', -122.48, 48.75, 'city'],
  ['Tacoma', -122.44, 47.25, 'city'],
  ['Nanaimo', -123.94, 49.165, 'left'],
  ['Port Angeles', -123.43, 48.115, 'small', 1.38],
  ['Olympia', -122.9, 47.04, 'city', 1.35],
  ['Friday Harbor', -123.015, 48.535, 'small', 1.8],
  ['Everett', -122.2, 47.98, 'small', 1.35],
  ['VANCOUVER ISLAND', -124.48, 48.94, 'land'],
  ['WASHINGTON', -121.55, 48.16, 'land'],
  ['BRITISH COLUMBIA', -121.8, 49.3, 'land', 1.2],
  ['Strait of Juan de Fuca', -124.33, 48.305, 'sea'],
  ['Strait of Georgia', -123.72, 49.28, 'strait', 1.7],
  ['Puget Sound', -122.72, 47.73, 'puget', 1.85],
  ['San Juan Islands', -123.04, 48.68, 'sea', 2.4],
]
const points = [
  ['Full extent', -123.26, 48.3, 1],
  ['Strait of Georgia', -123.45, 49.13, 2.45],
  ['San Juan Islands', -123.04, 48.55, 3.5],
  ['Juan de Fuca', -123.77, 48.28, 2.5],
  ['Puget Sound', -122.57, 47.6, 2.45],
] as const
function xy(lon: number, lat: number) {
  return [(lon + 123) * 665, (48.3 - lat) * 1000]
}
const Cells = memo(function Cells({
  study,
  o,
  visible,
  over,
}: {
  study: Study
  o: Options
  visible: boolean
  over: boolean
}) {
  const affected = new Set(study.overlap.flat())
  return (
    <g className="cells" visibility={visible ? 'visible' : 'hidden'} fillRule="evenodd">
      {study.cells.map((c) => (
        <path
          key={c.id}
          data-id={c.id}
          d={c.d}
          fill={color(c, o)}
          stroke={over && affected.has(c.id) ? '#ac2375' : '#ffffff'}
          strokeWidth={over && affected.has(c.id) ? 1.6 : 0.48}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  )
})
export function AtlasMap({
  study,
  o,
  change,
  selectCell,
  chosen,
  dark,
  connection,
}: {
  study: Study | null
  o: Options
  change: (a: Partial<Options>) => void
  selectCell: (c?: Cell) => void
  chosen?: Cell
  dark: boolean
  connection: Connection
}) {
  const svg = useRef<SVGSVGElement>(null),
    frame = useRef<HTMLDivElement>(null)
  const behavior = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [size, setSize] = useState([800, 570]),
    [t, setT] = useState<ZoomTransform>(zoomIdentity)
  const [expand, setExpand] = useState(false),
    [visible, setVisible] = useState(true),
    [over, setOver] = useState(false)
  const [spot, setSpot] = useState<{ c: Cell; x: number; y: number }>()
  const [region, setRegion] = useState(0)
  const [w, h] = size
  const byID = useMemo(() => new Map(study?.cells.map((c) => [c.id, c])), [study])
  const u = Math.max(Math.min(h / 2850, w / 1800), w / 4270, h / 5140)
  const cx = Math.max(w / 2 + 176 * u, w - 1995 * u),
    cy = h / 2 - 38 * u
  const transform = (x: number, y: number, k: number) =>
    zoomIdentity.translate(w / 2 - (cx + x * u) * k, h / 2 - (cy + y * u) * k).scale(k)
  function go(i: number) {
    const [, lng, lat, k] = points[i]
    const [x, y] = xy(lng, lat)
    setRegion(i)
    if (svg.current && behavior.current)
      select(svg.current).call(
        behavior.current.transform,
        i === 0 ? zoomIdentity : transform(x, y, k),
      )
  }
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      if (e.contentRect.width) setSize([e.contentRect.width, e.contentRect.height])
    })
    ro.observe(svg.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const el = select(svg.current!)
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 15])
      .translateExtent([
        [Math.min(cx - 3990 * u, 0), Math.min(cy - 2700 * u, 0)],
        [Math.max(w, cx + 1995 * u), Math.max(h, cy + 3300 * u)],
      ])
      .filter((e) => e.type !== 'wheel' || e.ctrlKey || e.metaKey || expand)
      .clickDistance(5)
      .on('zoom', (e) => {
        setT(e.transform)
        setSpot(undefined)
        if (e.sourceEvent) setRegion(-1)
      })
    behavior.current = z
    el.call(z).call(z.transform, zoomIdentity)
    setRegion(0)
    return () => {
      el.on('.zoom', null)
    }
  }, [w, h, expand, cx, cy, u])
  useEffect(() => {
    if (!expand) return
    const hidden = Array.from(
      document.querySelectorAll<HTMLElement>(
        'header,footer,.hero,.controls,.sidebar,.bottom,.mapnote',
      ),
    )
    hidden.forEach((e) => (e.inert = true))
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpand(false)
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handle)
    return () => {
      hidden.forEach((e) => (e.inert = false))
      document.body.style.overflow = ''
      document.removeEventListener('keydown', handle)
    }
  }, [expand])
  function scale(by: number) {
    if (behavior.current) select(svg.current!).call(behavior.current.scaleBy, by)
    setRegion(-1)
  }
  function point(e: React.MouseEvent) {
    return byID.get(Number((e.target as Element).getAttribute('data-id')))
  }
  const s = u * t.k,
    km = s > 4 ? 1 : s > 1.6 ? 2 : s > 0.9 ? 5 : s > 0.36 ? 10 : 20
  const sc = (km * s) / 0.1112
  const dataShown = study && visible
  return (
    <div className={'cartography' + (expand ? ' expanded' : '')} ref={frame}>
      <svg
        className="geo"
        aria-label="Interactive relief map of the Salish Sea. Use the region selector and zoom buttons, or the data table for individual quadrats."
        role="img"
        ref={svg}
        onMouseMove={(e) => {
          if (!dataShown) return
          const c = point(e),
            b = e.currentTarget.getBoundingClientRect()
          setSpot(c ? { c, x: e.clientX - b.x, y: e.clientY - b.y } : undefined)
        }}
        onMouseLeave={() => setSpot(undefined)}
        onClick={(e) => {
          if (dataShown) selectCell(point(e))
        }}
      >
        <defs>
          <pattern
            id="missing"
            patternUnits="userSpaceOnUse"
            width="22"
            height="22"
            patternTransform="rotate(35)"
          >
            <rect width="22" height="22" fill="#dce5e6" />
            <path d="M0 0V22" stroke="#83989e" strokeWidth="7" />
          </pattern>
        </defs>
        <g transform={t.toString() + ' translate(' + cx + ',' + cy + ') scale(' + u + ')'}>
          <image
            href={dark ? '/dusk.webp' : '/relief.webp'}
            x="-3990"
            y="-2700"
            width="5985"
            height="6000"
            preserveAspectRatio="none"
          />
          <g className="graticule">
            {[-5, -4, -3, -2, -1, 0, 1, 2].map((n) => (
              <path key={n} d={'M' + 665 * n + ' -2700v6000'} vectorEffect="non-scaling-stroke" />
            ))}
            {[-2, -1, 0, 1, 2, 3].map((n) => (
              <path
                key={n}
                d={'M-3990 ' + (300 + n * 1000) + 'h5985'}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          {study && <Cells study={study} o={o} visible={visible} over={over && o.layer === 1} />}
          {dataShown &&
            [chosen, spot?.c].map(
              (c, i) =>
                c && (
                  <path
                    key={i}
                    d={c.d}
                    fill="none"
                    pointerEvents="none"
                    stroke={i ? 'white' : '#eb8519'}
                    strokeWidth="2.6"
                    vectorEffect="non-scaling-stroke"
                  />
                ),
            )}
        </g>
        <g pointerEvents="none">
          {labels.map(([name, lng, lat, type, min]) => {
            const [x, y] = xy(lng, lat),
              px = t.x + t.k * cx + x * s,
              py = t.y + t.k * cy + y * s
            const city = ['city', 'small', 'left'].includes(type),
              left = type === 'left',
              rotation =
                type === 'land' && name.startsWith('VAN')
                  ? 24
                  : type === 'puget'
                    ? -76
                    : type === 'strait'
                      ? 32
                      : type === 'sea'
                        ? -7
                        : 0
            if (
              (py < 68 && px < (w <= 570 ? 256 : 387)) ||
              (w < 520 && name === 'Bellingham' && px > w - 115) ||
              t.k < (min || 1) ||
              px < 8 ||
              px > w - 8 ||
              py < 16 ||
              py > h - 15 ||
              (!city && w < 500 && t.k < 1.5)
            )
              return null
            return (
              <g
                key={name}
                className={'place ' + type}
                transform={'translate(' + px + ',' + py + ') rotate(' + rotation + ')'}
              >
                {city && <circle r="3.6" />}
                <text
                  x={city ? (left ? -7 : 7) : 0}
                  y={4}
                  textAnchor={city ? (left ? 'end' : 'start') : 'middle'}
                >
                  {name}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="map-left">
        <label className="picker float">
          <Layers size={17} />
          <select
            aria-label={study ? 'Map layer' : 'Study summary'}
            value={o.layer}
            onChange={(e) => {
              change({ layer: +e.target.value })
              setVisible(true)
            }}
          >
            {(study ? layers : ['Seasonal share', 'Hotspot tests', 'Rank shifts']).map((a, i) => (
              <option key={a} value={i}>
                {a}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <label className="picker float region">
          <MapPin size={15} />
          <select aria-label="Zoom to region" value={region} onChange={(e) => go(+e.target.value)}>
            <option value="-1" disabled>
              Custom view
            </option>
            {points.map(([name], i) => (
              <option value={i} key={i}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="tools">
        <button
          className="float"
          aria-label={expand ? 'Close expanded map' : 'Expand map'}
          onClick={() => setExpand(!expand)}
        >
          {expand ? <Minimize /> : <Maximize />}
        </button>
        <div className="float">
          <button aria-label="Zoom in" disabled={t.k >= 15} onClick={() => scale(1.55)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" disabled={t.k <= 1} onClick={() => scale(0.645)}>
            <Minus />
          </button>
        </div>
        <button className="float" aria-label="Reset map" onClick={() => go(0)}>
          <LocateFixed />
        </button>
        {study && (
          <button
            className="float"
            aria-label="Show research overlay"
            aria-pressed={visible}
            onClick={() => {
              setVisible(!visible)
              setSpot(undefined)
            }}
          >
            {visible ? <Eye /> : <EyeOff />}
          </button>
        )}
      </div>
      {spot && dataShown && (
        <div
          className="float tooltip"
          style={{
            left: Math.max(5, Math.min(spot.x + 14, w - 189)),
            top: Math.max(8, spot.y - 85),
          }}
        >
          <strong>Quadrat {spot.c.id}</strong>
          <br />
          {periods[o.period]} ·{' '}
          {o.layer === 1
            ? 'q ' + probability(metric(spot.c, o).q)
            : spot.c.present[o.period]
              ? spot.c.counts[o.period].toLocaleString() + ' reported'
              : 'All months null'}
          <br />
          Click to inspect
        </div>
      )}
      {dataShown ? (
        <div className="legend float">
          {o.layer === 0 ? (
            <>
              <strong>Reported counts</strong>
              <div className="ramp">
                {counts.map((v, i) => (
                  <span key={v}>
                    <i style={{ background: v }} />
                    {['1', '5', '20', '100', '500', '1,500+'][i]}
                  </span>
                ))}
              </div>
              <small>
                <b className="hatch" />
                All months null
              </small>
            </>
          ) : o.layer === 1 ? (
            <>
              <strong>Adjusted Gi* classification</strong>
              <span>
                <b style={{ background: high }} />
                High cell
              </span>
              <span>
                <b style={{ background: '#8faeae' }} />
                No high signal
              </span>
            </>
          ) : (
            <>
              <strong>Top {[45, 89, 112][o.k]} membership</strong>
              {['Neither', 'Season only', 'Overall only', 'Shared'].map((v, i) => (
                <span key={v}>
                  <b style={{ background: ranking[i] }} />
                  {v}
                </span>
              ))}
            </>
          )}
          {o.layer === 1 && (
            <label className="mini">
              <input type="checkbox" checked={over} onChange={(e) => setOver(e.target.checked)} />
              Outline cells with overlaps
            </label>
          )}
        </div>
      ) : !study ? (
        <ConnectionPanel state={connection} />
      ) : null}
      <div className="scale">
        <i style={{ width: sc }} />
        {km} km
      </div>
      <Credits />
    </div>
  )
}
