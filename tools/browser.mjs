import { chromium, firefox, webkit } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { serve } from './review.mjs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const review = process.argv.includes('--local')
const capture = process.argv.includes('--capture')
const engines = { chromium, firefox, webkit }
const errors = [],
  report = []
const publicServer = await serve(false)
const privateServer = review ? await serve(true) : null
const origin = (server) => 'http://127.0.0.1:' + server.address().port
async function browserTest(id, engine) {
  const browser = await engine.launch({
    headless: true,
    ...(id === 'chromium' && process.platform === 'win32' ? { channel: 'chrome' } : {}),
  })
  const entry = { engine: id, version: browser.version(), axe: [], viewports: [], private: false }
  report.push(entry)
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(9000)
    page.on('pageerror', (e) => errors.push([id, e.message]))
    page.on('request', (request) => {
      if (!request.url().startsWith('http://127.0.0.1:') || request.method() !== 'GET')
        errors.push([id, 'unexpected request', request.url()])
    })
    const click = async (label) =>
      ['Normal', 'Exact', 'Permutation'].includes(label)
        ? page.locator('.infer').filter({ hasText: label }).click()
        : page.getByRole('button', { name: label, exact: true }).click()
    const summary = (p) => page.locator(p)
    const select = async (name, i) => page.getByLabel(name, { exact: true }).selectOption(String(i))
    const check = async (name) => {
      const issues = await page.evaluate(async () => {
        const results = await window.axe.run({
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          },
        })
        return results.violations.map((v) => ({
          rule: v.id,
          nodes: v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary]),
        }))
      })
      entry.axe.push([name, issues.length])
      if (issues.length) errors.push([id, name, issues])
    }
    const shot = async (name, priv = false, fullPage = false) => {
      if (!capture || id !== 'chromium') return
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(300)
      const dir = priv ? '../atlas-private/screens' : 'docs/screens'
      mkdirSync(dir, { recursive: true })
      await page.screenshot({ path: dir + '/' + name + '.png', fullPage })
    }
    const fits = async (w, h) => {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForTimeout(170)
      const layout = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        width: window.innerWidth,
      }))
      assert(layout.content <= layout.width + 1, JSON.stringify(layout))
      entry.viewports.push(w)
    }
    await page.addInitScript({ content: axe })
    // The static suite exercises reduced-data mode without contacting the provider.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    )
    await page.goto(origin(publicServer))
    await page.waitForSelector('.geo')
    if (!entry.initial) {
      await page.waitForFunction(() =>
        performance.getEntriesByType('resource').some((x) => x.name.endsWith('/relief.webp')),
      )
      await page.evaluate(() => document.fonts.ready)
      entry.initial = await page.evaluate(() => ({
        resources: performance.getEntriesByType('resource').map((x) => new URL(x.name).pathname),
        domContentLoadedMs: Math.round(
          performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
        ),
      }))
      assert(!entry.initial.resources.some((path) => /private|Pages-|dusk\.webp/.test(path)))
    }

    assert.equal(await page.locator('.cells path').count(), 0)
    for (const url of ['/private/research.atlas', '/private/paper.pdf']) {
      assert.equal((await page.request.get(origin(publicServer) + url)).status(), 404)
    }
    await shot('explorer', false, true)
    if (id === 'webkit') await page.locator('.skip').focus()
    else await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content')
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content')
    await page.mouse.move(1, 1)
    await check('explorer')
    assert.equal(await page.getByRole('button', { name: /citation|paper|pdf/i }).count(), 0)
    await click('Open local study')
    await page.locator('input[type=file]').setInputFiles({
      name: 'wrong.atlas',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('{}'),
    })
    await page.getByRole('alert').waitFor()
    await page.keyboard.press('Escape')
    await click('Winter')
    await select('Study summary', 1)
    assert.match(await summary('.sensitivity').innerText(), /8 of 445/)
    await click('Normal')
    assert.match(await summary('.sensitivity').innerText(), /31 of 445/)
    await click('Permutation')
    assert.match(await summary('.sensitivity').innerText(), /7 of 445/)
    await click('Include overlaps')
    assert(await page.getByRole('button', { name: /^Permutation/ }).isDisabled())
    assert.match(await summary('.sensitivity').innerText(), /13 of 445/)
    await click('Rook')
    await click('0.10')
    assert.match(await summary('.sensitivity').innerText(), /8 of 445/)
    await click('Queen')
    await click('0.05')
    await select('Zoom to region', 2)
    await click('Zoom in')
    await click('Reset map')
    await click('Expand map')
    await page.keyboard.press('Escape')
    assert.equal(await summary('.expanded').count(), 0)
    await click('Switch to dark mode')
    await check('sensitivity dark')
    await shot('inference-dark')
    await select('Study summary', 2)
    await click('Top 45')
    assert.match(await summary('.analysis').innerText(), /0.216/)
    for (const w of [320, 390, 768, 1024, 1440]) await fits(w, w === 390 ? 844 : 960)
    await page.reload()
    await page.getByRole('button', { name: 'Switch to light mode' }).waitFor()
    await click('Switch to light mode')

    for (const name of ['Methods', 'Benchmarks', 'Research']) {
      await page.getByRole('link', { name, exact: true }).click()
      await page.waitForSelector('.article h1')
      if (name === 'Methods') {
        await click('Cell 2, value 1')
        await page.getByText(/Every cell is included/).waitFor()
        await click('Rook')
        await page.getByText(/assignments are at least/).waitFor()
      } else if (name === 'Benchmarks') {
        await page.getByText(/4.08×/).waitFor()
        await click('Audit repeat')
        await page.getByText(/3.42×/).waitFor()
        await click('Alternating order')
        await page.getByText(/3.69×/).waitFor()
      }
      await check(name)
      await shot(name.toLowerCase())
      await fits(390, 844)
      await fits(1440, 1000)
    }
    await page.getByRole('link', { name: 'Explorer', exact: true }).click()
    await fits(390, 844)
    await check('mobile')
    await shot('mobile', false, true)
    if (review) {
      await summary('input[type=file]').setInputFiles('../atlas-private/research.atlas')
      await page.waitForSelector('.cells path')
      assert.equal(await summary('.cells path').count(), 445)
      await page.reload()
      await page.waitForSelector('.geo')
      assert.equal(await summary('.cells path').count(), 0)
    }

    if (privateServer) {
      await page.goto(origin(privateServer))
      await page.waitForSelector('.cells path')
      assert.equal(await summary('.cells path').count(), 445)
      await shot('mobile', true, true)
      const geometry = await summary('.cells').evaluate((el) => {
        const shapes = Array.from(el.children)
        const rings = shapes.reduce((s, p) => s + p.getAttribute('d').split('Z').length - 1, 0)
        const winding = getComputedStyle(el).fillRule
        return { rings, winding }
      })
      assert.equal(geometry.rings, 1610)
      assert.equal(geometry.winding, 'evenodd')
      await fits(1440, 1000)
      await shot('atlas', true, true)
      await check('quadrat layer')
      const ringSamples = JSON.parse(readFileSync('../atlas-private/render-checks.json'))
      const verified = await page.evaluate(
        (samples) =>
          samples.every(({ id, x, y, inside }) => {
            const cell = document.querySelector('.cells path[data-id="' + id + '"]')
            return cell.isPointInFill(new DOMPoint(x, y)) === inside
          }),
        ringSamples,
      )
      assert(verified, 'real polygon fill mismatch')
      entry.polygonProbes = ringSamples.length
      await click('Winter')
      await select('Map layer', 1)
      assert.equal(await summary('.cells path[fill="#d23c1d"]').count(), 8)
      await click('Permutation')
      assert.equal(await summary('.cells path[fill="#d23c1d"]').count(), 7)
      await click('Include overlaps')
      assert.equal(await summary('.cells path[fill="#d23c1d"]').count(), 13)
      await page.getByLabel('Outline cells with overlaps').check()
      assert.equal(await summary('.cells path[stroke="#ac2375"]').count(), 148)
      await click('Queen')
      await page.getByLabel('Outline cells with overlaps').uncheck()
      await select('Zoom to region', 4)
      await click('Switch to dark mode')
      await page.mouse.move(1, 1)
      await shot('winter', true, true)
      await check('winter dark')
      await click('Table')
      const { cells } = JSON.parse(readFileSync('../atlas-private/research.atlas'))
      const changes = cells.filter(({ stats }) => {
        const [z, , simulation, exact] = stats[3]
        return z > 0 && simulation > 0.05 && exact <= 0.05
      })
      assert.equal(changes.length, 1)
      const boundary = changes[0]
      const q = boundary.stats[3][3].toFixed(5)
      const search = page.getByLabel('Find a quadrat')
      const flag = cells.find((cell) => cell.calendarConflict)
      await search.fill(String(flag.id))
      await click(String(flag.id))
      await page
        .locator('.inspect')
        .getByText(/Calendar check flagged/)
        .waitFor()
      await search.fill(String(boundary.id))
      await click(String(boundary.id))
      await page
        .locator('.inspect')
        .getByText('adjusted p = ' + q)
        .waitFor()
      await page.getByRole('cell', { name: q, exact: true }).waitFor()
      await check('table')
      await fits(390, 844)
      await click('Map')
      await select('Map layer', 2)
      assert.equal(await summary('.cells path[fill="#007c77"]').count(), 36)
      assert.equal(
        (await page.request.get(origin(privateServer) + '/private/paper.pdf')).status(),
        404,
      )
      entry.private = true
    }
    // Synthetic fixture with an outer shell, a hole and an overlapping second cell.
    const rendered = await page.evaluate(() => {
      const root = document.querySelector('.geo')
      const ns = 'http://www.w3.org/2000/svg'
      const fixture = document.createElementNS(ns, 'g')
      fixture.setAttribute('fill-rule', 'evenodd')
      root.append(fixture)
      function add(d) {
        const path = document.createElementNS(ns, 'path')
        path.setAttribute('d', d)
        fixture.append(path)
        return path
      }
      const first = add('M0 0H90V90H0Z M25 25H50V50H25Z')
      const second = add('M60 30H100V70H60Z')
      return [
        first.isPointInFill(new DOMPoint(30, 30)),
        first.isPointInFill(new DOMPoint(70, 45)),
        second.isPointInFill(new DOMPoint(70, 45)),
      ]
    })
    assert.deepEqual(rendered, [false, true, true])
    entry.rendered = true
    if (id !== 'firefox') {
      const mobile = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      })
      await mobile.addInitScript(() =>
        Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
      )
      await mobile.goto(origin(privateServer ?? publicServer))
      await mobile.getByRole('button', { name: 'Summer', exact: true }).tap()
      await mobile.getByText('A strong summer signal', { exact: true }).waitFor()
      await mobile.getByLabel('Zoom in', { exact: true }).tap()
      await mobile.getByLabel('Reset map', { exact: true }).tap()
      assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      entry.touch = true
      await mobile.close()
    }
    console.log('Passed interactions:', id)
  } finally {
    await browser.close()
  }
}
try {
  for (const [id, engine] of Object.entries(engines)) {
    if (process.argv.includes('--quick') && id !== 'chromium') continue
    try {
      await browserTest(id, engine)
    } catch (e) {
      errors.push([id, String(e.stack).slice(0, 1000)])
    }
  }
} finally {
  publicServer.close()
  privateServer?.close()
}
mkdirSync('test-results', { recursive: true })
writeFileSync('test-results/browser.json', JSON.stringify({ report, errors }, null, 2))
if (errors.length) {
  console.error(JSON.stringify(errors).slice(0, 4600))
  process.exitCode = 1
} else
  console.log(
    'All browser and accessibility checks passed.',
    report.map((b) => [b.engine, b.version, b.axe.length]),
  )
