export const periods = ['All seasons', 'Winter', 'Spring', 'Summer', 'Fall']
export const months = ['Jan – Dec', 'Dec – Feb', 'Mar – May', 'Jun – Aug', 'Sep – Nov']
export const shares = [100, 7.43, 11.75, 56.93, 23.89]
export const shared = [
  [0, 0, 0],
  [16, 53, 74],
  [37, 63, 83],
  [35, 67, 83],
  [35, 73, 100],
]
export const methods = ['Normal', 'Permutation', 'Exact']
export const graphs = ['Queen', 'Rook', 'Include overlaps']
export const thresholds = [0.01, 0.05, 0.1]
export const cutoffs = [45, 89, 112]
export const layers = ['Reported counts', 'Hotspots', 'Rank shifts']
export type Cell = {
  id: number
  calendarConflict: boolean
  d: string
  counts: number[]
  present: number[]
  rank: number[]
  degree: number[]
  stats: [number, number, number | null, number][]
}
export type Study = { cells: Cell[]; overlap: [number, number][] }
export type Options = {
  period: number
  layer: number
  graph: number
  method: number
  alpha: number
  k: number
}
export const initial: Options = { period: 0, layer: 0, graph: 0, method: 2, alpha: 1, k: 1 }
export const localReview =
  !!documentSafe() &&
  location.hostname === '127.0.0.1' &&
  !!document.querySelector('meta[name="private-review"]')
function documentSafe() {
  return typeof document !== 'undefined'
}
export const expected = 'acaabc9572a11f116718e6895503f7a050d2bf456ad58b0691c6f1b3cc592d34'
export async function loadAtlas(raw: ArrayBuffer): Promise<Study> {
  if (raw.byteLength > 8000000)
    throw new Error('Choose the verified research.atlas file (under 8 MB).')
  const digest = await crypto.subtle.digest('SHA-256', raw)
  if (
    Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('') !== expected
  )
    throw new Error('Unrecognized file. Use the verified research.atlas export for this release.')
  return JSON.parse(new TextDecoder().decode(raw))
}
export function metric(c: Cell, o: Options) {
  const [z, ...p] = c.stats[o.period * 3 + o.graph]
  const q = p[o.method]
  return {
    z,
    q,
    high: q !== null && q <= thresholds[o.alpha] && z > 0,
    low: q !== null && q <= thresholds[o.alpha] && z < 0,
  }
}
export function rankClass(c: Cell, o: Options) {
  const k = cutoffs[o.k],
    base = c.rank[0] <= k,
    target = c.rank[o.period] <= k
  return base ? (target ? 3 : 2) : target ? 1 : 0
}
export function probability(q: number | null) {
  if (q === null) return 'Unavailable'
  return q < 0.0001 ? q.toExponential(2) : q.toFixed(5)
}
export function mass(data: number[], selected: number[]) {
  const n = data.length,
    m = selected.length
  if (
    !m ||
    m >= n ||
    new Set(selected).size !== m ||
    selected.some((i) => !Number.isInteger(i) || i < 0 || i >= n)
  )
    throw new Error('Undefined neighborhood')
  const mean = data.reduce((s, v) => s + v, 0) / n
  const variance = data.reduce((s, v) => s + (v - mean) ** 2, 0) / n
  if (!variance) throw new Error('Constant series')
  const sum = selected.reduce((s, i) => s + data[i], 0)
  const sd = Math.sqrt((variance * m * (n - m)) / (n - 1))
  return { sum, expected: m * mean, z: (sum - m * mean) / sd, sd }
}
export function example(values: number[], selected: number[]) {
  if (values.length !== 6) throw new Error('Six labels required')
  const info = mass(values, selected)
  const total = values.reduce((a, b) => a + b, 0)
  const deviation = (s: number) => Math.abs(6 * s - selected.length * total)
  let extreme = 0,
    draws = 0
  function enumerate(a: number[], at: number) {
    if (at === 6) {
      draws++
      if (deviation(selected.reduce((s, i) => s + a[i], 0)) >= deviation(info.sum)) extreme++
      return
    }
    for (let i = at; i < a.length; i++) {
      ;[a[at], a[i]] = [a[i], a[at]]
      enumerate(a, at + 1)
      ;[a[at], a[i]] = [a[i], a[at]]
    }
  }
  enumerate([...values], 0)
  return { ...info, extreme, draws, p: extreme / draws }
}
