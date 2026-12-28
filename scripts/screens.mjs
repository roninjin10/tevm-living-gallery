import { chromium } from 'playwright'
import { serve } from './serve.mjs'
const { url, server } = await serve()
const browser = await chromium.launch()
try {
  const p = await browser.newPage()
  p.on('pageerror', (e) => console.error(e))
  for (const [width, height, file] of [
    [1440, 900, 'gallery'],
    [390, 844, 'phone'],
    [1024, 768, 'tablet'],
  ]) {
    await p.setViewportSize({ width, height })
    await p.goto(url)
    await p.waitForTimeout(900)
    await p.screenshot({ path: 'docs/' + file + '.png' })
    console.log(file, await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]))
  }
} finally {
  await browser.close()
  server.close()
}
