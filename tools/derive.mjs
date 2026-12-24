// Private inputs. Emit only derived graphs by sorted position and adjusted probabilities
// in order of absolute integer deviations. No cell IDs, counts, raw fields or geometry.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { csvParse } from 'd3'
import { expected } from '../src/study.ts'
const hash = (x) => createHash('sha256').update(x).digest('hex')
const archive = '../Orca_P5_Submission/'
const raw = readFileSync(archive + 'data/orca_quadrats.geojson')
assert.equal(hash(raw), '002e19b330d7d7aced419e47df77806274f97aa87ca340e2e1fc1ea54bac7159')
const data = readFileSync('../atlas-private/research.atlas')
assert.equal(hash(data), expected)
const { cells, overlap } = JSON.parse(data)
const index = new Map(cells.map((c, i) => [c.id, i]))
const fields = 'Quad JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC TOTAL'.split(' ')
const source = JSON.parse(raw).features.sort((a, b) => a.properties.Quad - b.properties.Quad)
const fingerprint = hash(
  JSON.stringify(
    source.map(({ properties: p, geometry: g }, i) => {
      assert.equal(p.Quad, cells[i].id)
      return [fields.map((k) => p[k]), g.type, g.coordinates]
    }),
  ),
)
const graphs = Array.from({ length: 3 }, () => cells.map((_, i) => [i]))
const edges = [[], [], []]
function pair(g, i, j) {
  if (i >= j) return
  edges[g].push(i, j)
  for (const t of g === 0 ? [0, 2] : [g]) {
    graphs[t][i].push(j)
    graphs[t][j].push(i)
  }
}
for (const r of csvParse(
  readFileSync(archive + 'results/neighbor_pairs.csv', 'utf8').replace(/^\uFEFF/, ''),
))
  pair(r.neighborhood === 'queen' ? 0 : 1, index.get(+r.quad), index.get(+r.neighbor_quad))
for (const [a, b] of overlap) pair(2, index.get(Math.min(a, b)), index.get(Math.max(a, b)))
assert.deepEqual(
  edges.map((x) => x.length),
  [2166, 1268, 246],
)
const tails = Array.from({ length: 15 }, (_, i) => {
  const s = Math.floor(i / 3),
    graph = graphs[i % 3],
    values = cells.map((c) => c.counts[s])
  const total = values.reduce((a, b) => a + b, 0)
  const order = graph
    .map((row, k) => {
      assert.equal(row.length, cells[k].degree[i % 3] + 1)
      return { k, d: Math.abs(445 * row.reduce((a, b) => a + values[b], 0) - total * row.length) }
    })
    .sort((a, b) => b.d - a.d || a.k - b.k)
  return [1, 2, 3].map((m) => {
    if (m === 2 && i % 3 === 2) return null
    const runs = []
    for (const { k } of order) {
      const v = cells[k].stats[i][m]
      if (v === runs.at(-1)) runs[runs.length - 2]++
      else runs.push(1, v)
    }
    return runs
  })
})
const out = JSON.stringify({ fingerprint, edges, tails }) + '\n'
console.log('Source fingerprint', fingerprint, 'Derived bytes', out.length, 'SHA256', hash(out))
if (process.argv.includes('--write')) writeFileSync('public/inference.json', out)
else assert.equal(readFileSync('public/inference.json', 'utf8'), out)
