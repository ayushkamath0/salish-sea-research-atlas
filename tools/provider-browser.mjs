import { chromium, firefox, webkit } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { serve } from './review.mjs'
const local = process.argv.includes('--local'),
  live = process.argv.includes('--live')
const capture = local && process.argv.includes('--capture')
const server = await serve(false)
const base = 'http://127.0.0.1:' + server.address().port
const service =
  'https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer/0/query'
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const report = []
const errors = []
async function run(name, engine) {
  const browser = await engine.launch(
    name === 'chromium' && process.platform === 'win32' ? { channel: 'chrome' } : {},
  )
  const row = { name, version: browser.version(), axe: [], widths: [], live }
  report.push(row)
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(15000)
    await page.addInitScript({ content: axe })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log(name, msg.text().slice(0, 220))
    })
    const select = (label, i) => page.getByLabel(label, { exact: true }).selectOption(String(i))
    const click = (n) => page.getByRole('button', { name: n, exact: true }).click()
    const scan = async (state) => {
      const issues = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: 'tag',
              values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
            },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
      )
      if (issues.length) errors.push([name, state, issues])
      row.axe.push([state, issues.length])
    }
    const shot = async (key) => {
      if (!capture || name !== 'chromium') return
      mkdirSync('../atlas-private/screens', { recursive: true })
      await page.mouse.move(1, 1)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(220)
      await page.screenshot({
        path: '../atlas-private/screens/provider-' + key + '.png',
        fullPage: true,
      })
    }
    const fits = async (width, height) => {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(180)
      const failures = await page.evaluate(() => {
        const bad = []
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('width')
        const rect = (sel) => document.querySelector(sel)?.getBoundingClientRect()
        const overlap = (a, b) =>
          a &&
          b &&
          a.width &&
          b.width &&
          a.left < b.right &&
          a.right > b.left &&
          a.top < b.bottom &&
          a.bottom > b.top
        for (const [a, b] of [
          ['.legend', '.mapcredit'],
          ['.map-left', '.tools'],
          ['.scale', '.legend'],
          ['.scale', '.mapcredit'],
        ])
          if (overlap(rect(a), rect(b))) bad.push(a + ' vs ' + b)
        return bad
      })
      if (failures.length) errors.push([name, width, failures])
      row.widths.push(width)
    }
    if (!live) {
      // Intercept network failure cases at the browser boundary. No production test flags.
      let calls = 0
      await page.context().route(service + '**', async (route) => {
        calls++
        const headers = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'Retry-After',
          'Retry-After': '1',
        }
        if (calls === 1) {
          await new Promise((done) => setTimeout(done, 1100))
          return route.fulfill({ status: 503, headers, body: '' })
        }
        if (calls === 2)
          return route.fulfill({ headers, json: { features: [], exceededTransferLimit: true } })
        return route.fulfill({ status: 502, headers, body: '' })
      })
      await page.goto(base, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('[data-state=loading]')
      await page.waitForSelector('[data-state=busy]')
      await scan('throttled')
      await click('Winter')
      await click('Retry')
      await page.waitForSelector('[data-state=changed]')
      await scan('changed')
      await click('Retry')
      await page.waitForSelector('[data-state=failed]')
      await fits(320, 720)
      await scan('failed mobile')
      await click('Explore hotspot sensitivity')
      assert.match(await page.locator('.sensitivity').innerText(), /8 of 445/)
      assert.equal(await page.locator('.cells path').count(), 0)
      assert.equal(calls, 3)
      row.requests = calls
      return
    }
    const requests = []
    page.context().on('request', (r) => {
      if (r.url().startsWith(service + '?')) requests.push(r.url())
      else if (!r.url().startsWith(base + '/')) errors.push('Unexpected external request')
    })
    await page.addInitScript(() => {
      window.stageTimes = {}
      new MutationObserver(() => {
        const stage = document.querySelector('.connection')?.dataset.state
        if (stage) window.stageTimes[stage] ??= Math.round(performance.now())
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-state'],
      })
    })
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.geo')
    await page.waitForFunction(
      () =>
        document.querySelector('.cells path') ||
        document.querySelector(
          '[data-state=failed],[data-state=changed],[data-state=busy],[data-state=timeout]',
        ),
      null,
      { timeout: 65000 },
    )
    if (!(await page.locator('.cells path').count()))
      throw Error(await page.locator('.connection').innerText())
    row.stageMs = await page.evaluate(() => window.stageTimes)
    row.readyMs = Math.round(await page.evaluate(() => performance.now()))
    assert.equal(await page.locator('.cells path').count(), 445)
    assert.equal(
      await page
        .locator('.cells')
        .evaluate(
          (el) =>
            el.querySelectorAll('path').length === 445 &&
            getComputedStyle(el).fillRule === 'evenodd',
        ),
      true,
    )
    assert.equal(
      await page
        .locator('.cells')
        .evaluate((el) =>
          Array.from(el.children).reduce(
            (n, p) => n + p.getAttribute('d').split('Z').length - 1,
            0,
          ),
        ),
      1610,
    )
    if (local) {
      const probes = JSON.parse(readFileSync('../atlas-private/provider-probes.json'))
      const missed = await page.evaluate((probes) => {
        const paths = new Map(
          Array.from(document.querySelectorAll('.cells path')).map((p) => [+p.dataset.id, p]),
        )
        return probes
          .filter((p) => paths.get(p.id).isPointInFill(new DOMPoint(p.x, p.y)) !== p.inside)
          .map((p) => p.id)
      }, probes)
      if (missed.length) errors.push([name, 'missed', missed.slice(0, 12), missed.length])
      row.probes = probes.length
      row.missed = missed.length
    }
    await shot('atlas')
    await scan('provider')
    const point = await page.evaluate(() => {
      const box = document.querySelector('.cells').getBoundingClientRect()
      for (let y = box.top + 10; y < box.bottom; y += 12)
        for (let x = box.left + 10; x < box.right; x += 12) {
          if (document.elementFromPoint(x, y)?.matches('.cells path')) return { x, y }
        }
    })
    assert(point)
    await page.mouse.click(point.x, point.y)
    await page.locator('.inspect').waitFor()
    await click('Clear quadrat')
    await click('Winter')
    await select('Map layer', 1)
    const count = async (n) =>
      assert.equal(await page.locator('.cells path[fill="#d23c1d"]').count(), n)
    await count(8)
    for (const [method, n] of [
      ['Normal', 31],
      ['Permutation', 7],
    ]) {
      await page.locator('.infer').filter({ hasText: method }).click()
      await count(n)
    }
    await click('Include overlaps')
    await count(13)
    await page.getByLabel('Outline cells with overlaps').check()
    assert.equal(await page.locator('.cells path[stroke="#ac2375"]').count(), 148)
    await page.getByLabel('Outline cells with overlaps').uncheck()
    await click('Rook')
    await count(0)
    await click('0.10')
    await count(8)
    await click('Queen')
    await click('0.05')
    await select('Zoom to region', 4)
    await click('Switch to dark mode')
    await shot('winter')
    await scan('winter dark')
    await click('Expand map')
    assert(await page.getByText('Powered by Esri').isVisible())
    await page.keyboard.press('Escape')
    await click('Table')
    await page.locator('tbody button').first().click()
    await page.locator('.inspect').waitFor()
    await scan('table')
    await click('Clear quadrat')
    await click('Map')
    await select('Map layer', 2)
    assert.equal(await page.locator('.cells path[fill="#007c77"]').count(), 36)
    await shot('ranks')
    await select('Map layer', 0)
    await click('Switch to light mode')
    await click('All seasons')
    for (const w of [1440, 1024, 960, 768, 570, 390, 360, 320]) {
      await fits(w, w < 760 ? 844 : 950)
      if (w === 320) await scan('mobile 320')
      if (w === 390) {
        await shot('mobile')
        await scan('mobile')
      }
    }
    await click('Summer')
    await click('Zoom in')
    await click('Reset map')
    await page.getByRole('link', { name: 'Methods', exact: true }).click()
    await page.waitForSelector('.article h1')
    await page.getByRole('link', { name: 'Explorer', exact: true }).click()
    assert.equal(await page.locator('.cells path').count(), 445)
    row.requests = requests.length
    assert.equal(requests.length, 1)
  } finally {
    await browser.close()
  }
}
try {
  for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
    if (process.argv.includes('--quick') && name !== 'chromium') continue
    try {
      await run(name, engine)
      console.log(name, report.at(-1))
    } catch (e) {
      errors.push([name, e.message.slice(0, 450)])
      console.log(name, e.stack.slice(0, 500))
    }
  }
} finally {
  server.close()
}
mkdirSync('test-results', { recursive: true })
writeFileSync(
  'test-results/' + (live ? 'provider' : 'failures') + '.json',
  JSON.stringify({ report, errors }, null, 2),
)
if (errors.length) {
  console.error(JSON.stringify(errors).slice(0, 2500))
  process.exitCode = 1
}
