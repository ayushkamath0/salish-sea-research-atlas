// Private verification against all original inputs. Never writes the supplied data.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { reconstruct, sha256, inferenceHash } from '../src/provider.ts'
const raw = JSON.parse(readFileSync('../Orca_P5_Submission/data/orca_quadrats.geojson'))
const ref = JSON.parse(readFileSync('../atlas-private/research.atlas'))
const bytes = readFileSync('public/inference.json')
assert.equal(await sha256(bytes), inferenceHash)
const results = JSON.parse(bytes)
raw.features.reverse()
const output = await reconstruct(raw, results, () => {})
const edges = (study) =>
  study.overlap.map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join(',')).sort()
assert.deepEqual(edges(output), edges(ref))
let worst = 0,
  positions = 0,
  vertices = 0,
  decisions = 0
for (const [i, cell] of output.cells.entries()) {
  const { d, stats, ...row } = cell
  const { d: oldPath, stats: old, ...before } = ref.cells[i]
  assert.deepEqual(row, before)
  assert.equal(d.split('Z').length, oldPath.split('Z').length)
  assert(!d.includes('NaN'))
  vertices += d.split(',').length - 1
  for (const [j, [z, ...q]] of stats.entries()) {
    const error = Math.abs(z - old[j][0])
    worst = Math.max(worst, error)
    assert(error < 1e-12)
    assert.deepEqual(q, old[j].slice(1))
    positions++
    decisions += q.filter((p) => p !== null).length * 3
  }
}
raw.features[0].geometry.coordinates[0][0] = [0, 0]
await assert.rejects(
  reconstruct(raw, results, () => {}),
  /changed/,
)
console.log({ positions, decisions, worst, vertices, providerRows: output.cells.length })
