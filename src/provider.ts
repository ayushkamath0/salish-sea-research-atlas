import type { Cell, Study } from './study.ts'
export const endpoint =
  'https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer/0/query'
export const months = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')
const fields = ['Quad', ...months, 'TOTAL']
export const query =
  endpoint +
  '?' +
  new URLSearchParams({
    where: '1=1',
    outFields: fields.join(','),
    outSR: '4326',
    returnGeometry: 'true',
    f: 'geojson',
  })
export const inferenceHash = '50365778abc9475232a42732474db21b0cc9811cd0700cb155fd25d39fa9f792'
const maxima = [744, 678, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744]
export type Stage =
  | 'idle'
  | 'loading'
  | 'checking'
  | 'drawing'
  | 'ready'
  | 'offline'
  | 'changed'
  | 'busy'
  | 'timeout'
  | 'failed'
export type Progress = { stage: Stage; bytes?: number; retryAt?: number }
type XY = [number, number]
type Geometry =
  { type: 'Polygon'; coordinates: XY[][] } | { type: 'MultiPolygon'; coordinates: XY[][][] }
type Feature = { properties: Record<string, number | null> & { Quad: number }; geometry: Geometry }
type ResponseBody = {
  features: Feature[]
  error?: unknown
  exceededTransferLimit?: boolean
  properties?: { exceededTransferLimit?: boolean }
}
type Reference = { fingerprint: string; edges: number[][]; tails: (number[] | null)[][] }
export function requireMatch(ok: unknown): asserts ok {
  if (!ok) throw Error('changed')
}
export async function sha256(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}
export function summarize(v: (number | null)[]) {
  requireMatch(v.length === 12 && v.every((x) => x === null || (Number.isSafeInteger(x) && x >= 0)))
  const groups = [v, [v[11], v[0], v[1]], v.slice(2, 5), v.slice(5, 8), v.slice(8, 11)]
  return {
    counts: groups.map((g) => g.reduce<number>((a, x) => a + (x ?? 0), 0)),
    present: groups.map((g) => g.filter((x) => x !== null).length),
    calendarConflict: v.some((x, i) => x !== null && x > maxima[i]),
  }
}
// Pair the complete, decoded response with the reduced canonical study fingerprint.
// The pinned body was independently compared with the archive across all 445 rows.
// Different serialization (including order) always takes the canonical validation path.
const responseHash = '46857f500937d7899f8d80db4754ddfa5c26e618676895431a966fd0523760b6'
const studyFingerprint = '48d5843fe14a7e31ddf7bb24d63c777b083b2d176155b1a81800977d8b8065df'
export const observedBytes = 11_732_555
type Input = ResponseBody | ArrayBuffer
export async function verify(input: Input, expected: string, n = 445) {
  const data: ResponseBody =
    input instanceof ArrayBuffer
      ? JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(input))
      : input
  if ((data?.error as { code?: number })?.code === 429) throw Error('busy')
  requireMatch(
    data &&
      !data.error &&
      !data.exceededTransferLimit &&
      !data.properties?.exceededTransferLimit &&
      Array.isArray(data.features) &&
      data.features.length === n,
  )
  const features = data.features
  requireMatch(
    features.every(
      (f) =>
        Number.isSafeInteger(f?.properties?.Quad) &&
        f.geometry &&
        ['Polygon', 'MultiPolygon'].includes(f.geometry.type) &&
        Array.isArray(f.geometry.coordinates) &&
        fields.every((k) => Object.hasOwn(f.properties, k)),
    ),
  )
  features.sort((a, b) => a.properties.Quad - b.properties.Quad)
  requireMatch(new Set(features.map((f) => f.properties.Quad)).size === n)
  if (
    input instanceof ArrayBuffer &&
    input.byteLength === observedBytes &&
    expected === studyFingerprint &&
    (await sha256(input)) === responseHash
  )
    return features
  const canonical = features.map(({ properties: p, geometry: g }) => [
    fields.map((k) => p[k]),
    g.type,
    g.coordinates,
  ])
  requireMatch(
    (await sha256(new TextEncoder().encode(JSON.stringify(canonical)).buffer)) === expected,
  )
  return features
}

// Display only. Iterative Douglas–Peucker, at most ~4 m at the reference latitude.
// Keep small islands and holes intact. Graphs never depend on these paths.
function ringPath(coords: XY[]) {
  const n = coords.length
  requireMatch(n >= 4 && coords[0][0] === coords[n - 1][0] && coords[0][1] === coords[n - 1][1])
  const x = new Float64Array(n),
    y = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const [lon, lat] = coords[i]
    requireMatch(lon >= -129 && lon <= -120 && lat >= 45 && lat <= 51)
    x[i] = (lon + 123) * 665
    y[i] = (48.3 - lat) * 1000
  }
  const keep = new Uint8Array(n)
  keep[0] = 1
  let size = 1
  const stack = n > 80 ? [0, n - 1] : []
  while (stack.length) {
    const b = stack.pop()!,
      a = stack.pop()!
    const dx = x[b] - x[a],
      dy = y[b] - y[a],
      len = dx * dx + dy * dy
    let far = -1,
      limit = 0.035 ** 2
    for (let i = a + 1; i < b; i++) {
      const ux = x[i] - x[a],
        uy = y[i] - y[a]
      const t = len ? Math.min(1, Math.max(0, (ux * dx + uy * dy) / len)) : 0
      const d = (ux - t * dx) ** 2 + (uy - t * dy) ** 2
      if (d > limit) {
        far = i
        limit = d
      }
    }
    if (far !== -1) {
      keep[far] = 1
      size++
      stack.push(a, far, far, b)
    }
  }
  const points = []
  for (let i = 0; i < n - 1; i++)
    if (size < 8 || keep[i]) points.push(x[i].toFixed(4) + ',' + y[i].toFixed(4))
  requireMatch(points.length >= 3)
  return 'M' + points.join(' ') + 'Z'
}
export function draw(g: Geometry) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  return polys.map((poly) => poly.map(ringPath).join('')).join('')
}

export function expand(runs: number[] | null, n: number) {
  if (runs === null) return Array<null>(n).fill(null)
  const out: number[] = []
  for (let k = 0; k < runs.length; k += 2) {
    const count = runs[k],
      q = runs[k + 1]
    requireMatch(
      Number.isInteger(count) &&
        count >= 1 &&
        out.length + count <= n &&
        Number.isFinite(q) &&
        q >= 0 &&
        q <= 1,
    )
    for (let j = 0; j < count; j++) out.push(q)
  }
  requireMatch(out.length === n)
  return out
}
export async function reconstruct(
  data: Input,
  ref: Reference,
  progress: () => void,
): Promise<Study> {
  const features = await verify(data, ref.fingerprint)
  progress()
  const n = features.length
  const cells = features.map<Cell>(({ properties: p, geometry }) => {
    const totals = summarize(months.map((k) => p[k]))
    requireMatch(totals.counts[0] === p.TOTAL)
    return { id: p.Quad, d: draw(geometry), ...totals, rank: [], degree: [], stats: [] }
  })
  const overlap: Study['overlap'] = []
  const graphs = Array.from({ length: 3 }, () => cells.map((_, i) => [i]))
  ref.edges.forEach((edges, g) => {
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i],
        b = edges[i + 1]
      requireMatch(a >= 0 && a < b && b < n)
      for (const t of g === 0 ? [0, 2] : [g]) {
        graphs[t][a].push(b)
        graphs[t][b].push(a)
      }
      if (g === 2) overlap.push([cells[a].id, cells[b].id])
    }
  })
  cells.forEach((c, i) => {
    c.degree = graphs.map((graph) => graph[i].length - 1)
  })
  for (let s = 0; s < 5; s++) {
    const values = cells.map((c) => c.counts[s])
    const total = values.reduce((a, b) => a + b, 0)
    const variance = (n * values.reduce((a, b) => a + b * b, 0) - total * total) / (n * n)
    requireMatch(variance > 0)
    ;[...cells]
      .sort((a, b) => b.counts[s] - a.counts[s] || a.id - b.id)
      .forEach((c, i) => c.rank.push(i + 1))
    graphs.forEach((graph, g) => {
      const family = ref.tails[3 * s + g]
      const tails = family.map((r) => expand(r, n))
      // Integer deviations sort identically to the private builder, even when labels tie.
      const order = graph
        .map((row, i) => {
          const m = row.length,
            d = n * row.reduce((a, k) => a + values[k], 0) - m * total
          const z = d / n / Math.sqrt((variance * m * (n - m)) / (n - 1))
          return { i, d: Math.abs(d), z }
        })
        .sort((a, b) => b.d - a.d || a.i - b.i)
      order.forEach(({ i, z }, rank) =>
        cells[i].stats.push([z, tails[0][rank]!, tails[1][rank], tails[2][rank]!]),
      )
    })
  }
  return { cells, overlap }
}
export function retryTime(header: string | null, now = Date.now()) {
  const secs = header?.trim()
  const target = secs && /^\d+$/.test(secs) ? now + Number(secs) * 1000 : Date.parse(secs || '')
  return Math.max(now + 1000, Number.isFinite(target) ? target : now + 30000)
}
