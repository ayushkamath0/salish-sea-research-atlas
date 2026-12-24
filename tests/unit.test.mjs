import test from 'node:test'
import assert from 'node:assert/strict'
import {
  example,
  mass,
  metric,
  rankClass,
  initial,
  shared,
  shares,
  loadAtlas,
} from '../src/study.ts'
import results from '../src/results.json' with { type: 'json' }
import trials from '../src/trials.json' with { type: 'json' }
import { median } from 'd3'
test('inclusive six-cell exact tail counts labeled permutations', () => {
  const r = example([0, 0, 1, 2, 3, 20], [5])
  assert.equal(r.draws, 720)
  assert.equal(r.extreme, 120)
  assert.equal(r.p, 1 / 6)
  assert.throws(() => mass([1, 2, 3], [0, 1, 2]))
  assert.throws(() => mass([1, 1, 1], [1]))
})
test('no threshold rounding and require positive sign', () => {
  const c = { stats: [[5, 0.05, 0.050000001, 0.04999998]] }
  assert.equal(metric(c, initial).high, true)
  assert.equal(metric(c, { ...initial, method: 0 }).high, true)
  assert.equal(metric(c, { ...initial, method: 1 }).high, false)
  c.stats[0][0] = -3
  assert.equal(metric(c, initial).low, true)
})
test('membership at the cutoff and seasonal denominator', () => {
  assert.equal(rankClass({ rank: [90, 89] }, { ...initial, period: 1 }), 1)
  assert.equal(rankClass({ rank: [89, 89] }, { ...initial, period: 1 }), 3)
  assert.equal(shared[1][1] / (178 - shared[1][1]), 0.424)
  assert.ok(Math.abs(shares.slice(1).reduce((a, b) => a + b) - 100) < 0.02)
})
test('recorded and extended results are separate', () => {
  assert.deepEqual(
    results[1][0].map((t) => t[1]),
    [31, 7, 8],
  )
  assert.equal(results[1][2][1], null)
  assert.equal(results[1][2][2][1], 13)
  for (const family of results.flat(2))
    if (family) assert.ok(family[0] <= family[1] && family[1] <= family[2])
})
test('benchmark reproduces the ratios of medians', () => {
  assert.deepEqual(
    trials.map((r) => (median(r.plain) / median(r.gist)).toFixed(2)),
    ['4.08', '3.42', '3.69'],
  )
})
test('arbitrary JSON cannot enter the study view', async () => {
  await assert.rejects(loadAtlas(new Uint8Array([1, 2, 3]).buffer), /Unrecognized/)
})
