import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  expand,
  verify,
  summarize,
  draw,
  retryTime,
  query,
  sha256,
  inferenceHash,
  months,
} from '../src/provider.ts'
test('pinned research extension has only graphs and adjusted probability runs', async () => {
  const f = readFileSync('public/inference.json')
  assert.equal(await sha256(f), inferenceHash)
  const r = JSON.parse(f)
  assert.deepEqual(Object.keys(r), ['fingerprint', 'edges', 'tails'])
  assert.deepEqual(
    r.edges.map((e) => e.length),
    [2166, 1268, 246],
  )
  assert.equal(r.tails.length, 15)
  for (const [i, group] of r.tails.entries())
    for (const [m, runs] of group.entries()) {
      assert.equal(!runs, i % 3 === 2 && m === 1)
      assert.equal(expand(runs, 445).length, 445)
    }
  assert.throws(() => expand([3, 0.04], 2))
  assert.throws(() => expand([1, -0.5], 1))
})
test('source contract and cache-safe request use only required fields', () => {
  const u = new URL(query)
  assert.equal(u.hostname, 'services2.arcgis.com')
  assert.equal(u.searchParams.get('outFields'), ['Quad', ...months, 'TOTAL'].join(','))
  assert.equal(u.searchParams.get('outSR'), '4326')
  assert.equal(u.searchParams.get('token'), null)
})
test('truncation, ArcGIS errors, schema changes, duplicates and drift fail closed', async () => {
  const a = {
    properties: { Quad: 1, ...Object.fromEntries(months.map((k) => [k, null])), TOTAL: 0 },
    geometry: { type: 'Polygon', coordinates: [] },
  }
  for (const data of [
    { error: {} },
    { features: [] },
    { features: [a], properties: { exceededTransferLimit: true } },
    { features: [a], exceededTransferLimit: true },
    { features: [{ ...a, properties: { Quad: 1 } }] },
    { features: [a] },
  ])
    await assert.rejects(verify(data, 'bad', 1), /changed/)
  await assert.rejects(verify({ features: [a, a] }, 'bad', 2), /changed/)
})
test('wire input falls back to canonical verification and rejects altered values', async () => {
  const encode = (obj) => new TextEncoder().encode(JSON.stringify(obj, null, 2)).buffer
  const fields = { Quad: 1, ...Object.fromEntries(months.map((k) => [k, null])), TOTAL: 0 }
  const attributes = Object.values(fields)
  const expected = await sha256(
    new TextEncoder().encode(JSON.stringify([[attributes, 'Polygon', []]])).buffer,
  )
  const layer = {
    features: [{ geometry: { coordinates: [], type: 'Polygon' }, properties: fields }],
  }
  assert.deepEqual(await verify(encode(layer), expected, 1), layer.features)
  fields.TOTAL = 1
  await assert.rejects(verify(encode(layer), expected, 1), /changed/)
  await assert.rejects(verify(encode({ error: { code: 429 } }), expected), /busy/)
  await assert.rejects(verify(new Uint8Array([255]).buffer, expected))
})
test('winter wrap, partial coverage and calendar conflicts', () => {
  const m = [1, 2, null, 5, 6, null, null, 800, null, null, null, 9]
  const v = summarize(m)
  assert.deepEqual(v.counts, [823, 12, 11, 800, 0])
  assert.deepEqual(v.present, [6, 3, 2, 1, 0])
  assert(v.calendarConflict)
  assert.throws(() => summarize(m.slice(1)))
  assert.throws(() => summarize([-1, ...m.slice(1)]))
})
test('multipolygon rendering keeps holes and rejects unclosed geometry', () => {
  const p = [
    [-123, 48],
    [-123.01, 48],
    [-123.01, 48.01],
    [-123, 48],
  ]
  const ring = (k) => p.map(([x, y]) => [x + k, y])
  assert.equal(
    draw({ type: 'MultiPolygon', coordinates: [[p, ring(0.001)], [ring(0.05)]] }).split('Z')
      .length - 1,
    3,
  )
  assert.throws(() => draw({ type: 'Polygon', coordinates: [p.slice(1)] }))
})
test('rate-limit handling never retries automatically and honors Retry-After', () => {
  assert.equal(retryTime('60', 0), 60000)
  assert.equal(retryTime('Thu, 01 Jan 1970 00:00:15 GMT', 0), 15000)
  assert.equal(retryTime(null, 0), 30000)
})
