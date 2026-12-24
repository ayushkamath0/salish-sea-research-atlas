// Private QA. Fail if presentation summaries drift from their keyed inputs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { csvParse, median } from 'd3'
import { shared, shares, expected, graphs, periods } from '../src/study.ts'
const read = (p) => JSON.parse(readFileSync(p))
const run = read('../audit/evidence/postgis.json')
const plans = read('../audit/evidence/fresh_plans.json')
const recorded = read('src/trials.json')
const summary = read('src/results.json')
const bytes = readFileSync('../atlas-private/research.atlas')
assert.equal(createHash('sha256').update(bytes).digest('hex'), expected)
const { cells, overlap } = JSON.parse(bytes)
assert.deepEqual(summary, read('../atlas-private/summary.json'))
// Independent audit used its own standard-library implementation and SQL edges.
const independent = read('../audit/evidence/independent.json')
const topology = read('../audit/evidence/topology.json')
const spatial = read('../atlas-private/checks.json')
assert.equal(spatial.dataHash, expected)
assert.equal(spatial.holes, topology.repaired_rings.holes)
assert.equal(spatial.overlap_m2, topology.overlap_area_m2.total)
assert.equal(overlap.length, topology.overlap_pairs)
assert.equal(new Set(overlap.flat()).size, topology.overlap_incident_cells)
assert.equal(spatial.calendar_conflicts, independent.violations.length)
assert.deepEqual(
  new Set(cells.filter((c) => c.calendarConflict).map((c) => c.id)),
  new Set(independent.violations.map(([id]) => id)),
)
const key = (s) => (s === 0 ? 'total' : periods[s].toLowerCase())
const auditRows = csvParse(readFileSync('../audit/evidence/inference.csv', 'utf8'))
const auditFamilies = auditRows.filter((r) => +r.n === cells.length)
assert.equal(auditFamilies.length, 10)
assert.equal(new Set(auditFamilies.map((r) => r.season + r.graph)).size, 10)
for (const row of auditFamilies) {
  const s = periods.findIndex((_, i) => key(i) === row.season)
  const g = graphs.findIndex((name) => name.toLowerCase() === row.graph)
  const [normal, mc, exact] = summary[s][g]
  assert.deepEqual([normal[1], mc[1]], [+row.analytic, +row.mc])
  assert.deepEqual(exact, [+row.exact_01, +row.exact, +row.exact_10])
}
assert.equal(Object.keys(topology.sensitivity).length, periods.length)
for (const [season, test] of Object.entries(topology.sensitivity)) {
  const s = periods.findIndex((_, i) => key(i) === season.toLowerCase())
  const [normal, , exact] = summary[s][2]
  assert.deepEqual([normal[1], exact[1]], [test.intersects.normal, test.intersects.exact])
}
const cases = csvParse(readFileSync('../audit/evidence/case_checks.csv', 'utf8'))
assert.equal(cases.length, 3)
assert.deepEqual(
  spatial.sim_diff,
  cases
    .filter((row) => row.mc_high !== row.exact_high)
    .map((row) => [+row.quad, periods.find((p) => p.toLowerCase() === row.season), row.graph]),
)
for (const row of cases) {
  const s = periods.findIndex((_, i) => key(i) === row.season)
  const g = graphs.findIndex((name) => name.toLowerCase() === row.graph)
  const [, , sim, exact] = cells.find((c) => c.id === +row.quad).stats[s * 3 + g]
  assert(Math.abs(sim - Number(row.mc_bh)) < 1e-12)
  assert(Math.abs(exact - Number(row.exact_bh)) < 1e-12)
}
let checks = 0
for (const [s, families] of summary.entries()) {
  const total = cells.reduce((sum, c) => sum + c.counts[s], 0)
  assert.equal(total, independent.totals[key(s)])
  assert.equal(cells.filter((c) => !c.present[s]).length, independent.seasonal_all_null[key(s)])
  assert.equal(
    +((total / cells.reduce((sum, c) => sum + c.counts[0], 0)) * 100).toFixed(2),
    shares[s],
  )
  if (s > 0)
    assert.deepEqual(
      [45, 89, 112].map((k) => cells.filter((c) => c.rank[0] <= k && c.rank[s] <= k).length),
      shared[s],
    )
  for (const [g, methods] of families.entries())
    for (const [m, n] of methods.entries()) {
      const rows = cells.map((c) => c.stats[s * 3 + g])
      if (n === null) {
        assert.equal(g, 2)
        assert.equal(m, 1)
        assert(rows.every((v) => v[m + 1] === null))
        continue
      }
      for (const [j, a] of [0.01, 0.05, 0.1].entries()) {
        assert.equal(rows.filter((v) => v[0] > 0 && v[m + 1] <= a).length, n[j])
        assert.equal(rows.filter((v) => v[0] < 0 && v[m + 1] <= a).length, 0)
        checks++
      }
    }
}
assert.equal(checks, 120)
const old = '../Orca_P5_Submission/provenance/database_outputs/'
for (const [i, key] of ['historical', 'fresh', 'counterbalanced'].entries()) {
  for (const [mode, series] of [
    ['unindexed', 'plain'],
    ['indexed', 'gist'],
  ]) {
    const samples = recorded[i][series]
    const raw =
      i === 0
        ? Array.from({ length: 6 }, (_, j) => read(old + 'plan_' + mode + '_' + j + '.json'))
        : i === 1
          ? plans.slice(mode === 'indexed' ? 6 : 0, mode === 'indexed' ? 12 : 6)
          : plans
              .slice(13)
              .filter(
                (p) => JSON.stringify(p).includes('bench_quadrats_gix') === (mode === 'indexed'),
              )
    for (const p of raw) {
      const join = p.Plan.Plans[0]
      assert.equal(join['Actual Rows'], 1083)
      assert.equal(join.Plans[0]['Actual Rows'], 445)
      assert.equal(join.Plans[1]['Node Type'], mode === 'indexed' ? 'Index Scan' : 'Seq Scan')
    }
    assert.deepEqual(
      samples,
      raw.slice(i === 2 ? 0 : 1).map((p) => p['Execution Time']),
    )
    assert.deepEqual(run[key][mode].ms, samples)
    assert.equal(median(samples), run[key][mode].median_ms)
  }
}
const manifest = csvParse(
  readFileSync('../audit/original_manifest.csv', 'utf8').replace(/^\uFEFF/, ''),
)
assert.equal(manifest.length, 97)
for (const row of manifest)
  assert.equal(
    createHash('sha256')
      .update(readFileSync('../Orca_P5_Submission/' + row.Path))
      .digest('hex'),
    row.SHA256,
  )
console.log(
  'Verified 120 threshold results, 12 rank comparisons, seasonal shares, 40 timed executions and 97 input hashes.',
)
