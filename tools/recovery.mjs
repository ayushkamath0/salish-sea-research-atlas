import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch(process.platform === 'win32' ? { channel: 'chrome' } : {})
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  // Run with the public candidate preview on port 4176, never the private review.
  const base = 'http://127.0.0.1:4176/'
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  )
  let count = 0
  await page.context().route('https://services2.arcgis.com/**', async (route) => {
    count++
    if (count === 1) return
    await route.continue()
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const state = (stage) => page.locator('[data-state=' + stage + ']').waitFor({ timeout: 65000 })
  await page.goto(base)
  await state('idle')
  await page.context().setOffline(true)
  await button('Load map').tap()
  await state('offline')
  assert.equal(count, 0)
  await page.context().setOffline(false)
  const t = Date.now()
  await button('Retry').tap()
  await state('loading')
  await state('timeout')
  const timeoutMs = Date.now() - t
  assert.equal(count, 1)
  assert.equal(await page.locator('.cells path').count(), 0)
  await button('Retry').tap()
  await page.waitForSelector('.cells path', { timeout: 65000 })
  await button('Winter').tap()
  await page.getByLabel('Map layer', { exact: true }).selectOption('1')
  assert.equal(await page.locator('.cells path[fill="#d23c1d"]').count(), 8)
  assert.equal(await page.locator('.cells path').count(), 445)
  assert.equal(count, 2)
  const result = {
    browser: b.version(),
    width: 390,
    touch: true,
    offlineRequests: 0,
    stalledRequests: 1,
    timeoutMs,
    manualRetryRequests: 1,
    recoveredQuadrats: 445,
    winterQueenExact: 8,
  }
  console.log(result)
  mkdirSync('test-results', { recursive: true })
  writeFileSync('test-results/recovery.json', JSON.stringify(result, null, 2))
} finally {
  await b.close()
}
