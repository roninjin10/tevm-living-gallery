import { chromium } from 'playwright'
import { serve } from './serve.mjs'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { pathToFileURL } from 'node:url'
import { largest, KEY, parse, record } from '../src/model.mjs'
import { replay } from '../src/replay.mjs'
import { art } from '../src/art.mjs'
const { server, url } = await serve()
const browser = await chromium.launch()
const errors = []
const stamp = () => Math.round(performance.now())
const fixture = fs.readFileSync('fixtures/v1.json', 'utf8')
const jsonFile = (text) => ({ name: 'gallery.json', mimeType: 'application/json', buffer: Buffer.from(text) })
const illustrate = async (p, name) => {
  if (!process.argv.includes('--illustrate')) return
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((x) => x.decode()))
  })
  await p.locator('dialog').screenshot({ path: 'docs/' + name + '.png' })
}
const trace = (p) => {
  p.setDefaultTimeout(16000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('request', (r) => {
    if (!r.url().startsWith(url) && !r.url().match(/^(file|data|blob):/))
      errors.push('External request ' + r.url())
  })
}
const idle = async (p) => {
  await p.locator('dialog').waitFor({ state: 'hidden', timeout: 65000 })
  await p.locator('.stage, .blank, .page').first().waitFor()
}
const click = (p, cmd) => p.locator(`[data-do="${cmd}"]:visible`).last().click()
const local = (p) => p.evaluate((key) => localStorage.getItem(key), KEY)
const picture = (p) => p.locator('.frame img').getAttribute('src')
const act = async (p, cmd) => {
  await click(p, cmd)
  await p.locator('#act button[type="submit"],#act button.dark').last().click()
  await idle(p)
}
async function visual(p) {
  // Downsample the actual rendered print in Chromium. Retain RGB means for
  // regression comparison. No dependency on the host's system text fonts.
  const pixels = await p.locator('.thumb img').evaluateAll(async (nodes) => {
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 32
    const c = canvas.getContext('2d')
    const results = []
    for (const img of nodes) {
      await img.decode()
      c.drawImage(img, 0, 0, 48, 32)
      results.push([...c.getImageData(0, 0, 48, 32).data].filter((_, i) => i % 4 !== 3))
    }
    return results
  })
  const file = 'fixtures/pixels.json'
  if (process.argv.includes('--capture')) fs.writeFileSync(file, JSON.stringify(pixels))
  const expected = JSON.parse(fs.readFileSync(file))
  assert.equal(expected.length, 6)
  assert.equal(pixels.length, 6)
  const differences = pixels.map(
    (v, j) => v.reduce((sum, x, i) => sum + Math.abs(x - expected[j][i]), 0) / v.length,
  )
  console.log('Mean channel errors', differences)
  assert.ok(differences.every((n) => n < 1))
}
async function journey(width, height) {
  const phone = width < 600
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: 'reduce',
    isMobile: phone,
    hasTouch: phone,
    acceptDownloads: true,
  })
  const p = await ctx.newPage()
  trace(p)
  try {
    const start = stamp()
    await p.goto(url)
    await p.locator('.frame img').evaluate((el) => el.decode())
    console.log(width, 'cold page + first art decode ms', stamp() - start)
    assert.equal(await local(p), null)
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth))
    if (!phone) await visual(p)
    const sample = await picture(p)
    await p.keyboard.press('ArrowRight')
    assert.notEqual(await picture(p), sample)
    await click(p, 'tour')
    await click(p, 'next')
    await p.keyboard.press('Escape')
    await click(p, 'zoom')
    await p.keyboard.press('Escape')
    await click(p, 'plant')
    await click(p, 'close')
    assert.equal(JSON.parse(await local(p)).gallery.works.length, 6)
    if (phone) await p.locator('header [data-do="plant"]').tap()
    else await click(p, 'plant')
    await p.fill('[name="title"]', 'Through the Glass')
    await p.fill('[name="seed"]', '37')
    await click(p, 'preview')
    const preview = await p.locator('#preview img').getAttribute('src')
    if (!phone) await illustrate(p, 'preview')
    await p.click('#plant .dark')
    await idle(p)
    assert.equal(await picture(p), preview)
    await act(p, 'lend')
    await act(p, 'time')
    assert.match(await p.locator('.plaque').innerText(), /Year 10/)
    const year = await picture(p)
    await click(p, 'rewind')
    await click(p, 'step:0')
    await click(p, 'branch')
    await idle(p)
    await click(p, 'lend')
    await p.locator('#act input[value="2"]').check()
    await p.click('#act .dark')
    await idle(p)
    await act(p, 'time')
    const alt = await picture(p)
    assert.notEqual(year, alt)
    await click(p, 'rewind')
    await click(p, 'compare')
    assert.equal(await p.locator('#split img').first().getAttribute('src'), alt)
    assert.equal(await p.locator('#split img').last().getAttribute('src'), year)
    assert.equal(await p.locator('#difference b').count(), 2)
    assert.match(await p.locator('#difference').innerText(), /30 light/)
    assert.match(await p.locator('#difference').innerText(), /50 light/)
    await p.locator('#reveal').press('ArrowRight')
    assert.equal(await p.inputValue('#reveal'), '51')
    assert.ok(await p.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth))
    if (!phone) await illustrate(p, 'compare')
    await click(p, 'close')
    if (phone) {
      await p.reload()
      await idle(p)
      assert.equal(await picture(p), alt)
      console.log('Phone branch survived reload')
      return
    }
    await click(p, 'details')
    await click(p, 'transfer')
    await p.selectOption('[name=actor]', '2')
    await p.click('#act .dark')
    await p.getByText(/reverted/).waitFor()
    await click(p, 'close')
    assert.equal(await picture(p), alt)
    await click(p, 'details')
    await click(p, 'transfer')
    await p.click('#act .dark')
    await idle(p)
    const owned = await picture(p)
    assert.notEqual(owned, alt)
    await click(p, 'rewind')
    await click(p, 'switch:0')
    assert.equal(await picture(p), year)
    await click(p, 'rewind')
    await click(p, 'switch:1')
    assert.equal(await picture(p), owned)
    await click(p, 'wall')
    await click(p, 'unhang')
    await click(p, 'gallery')
    assert.equal(JSON.parse(await local(p)).gallery.wall.length, 7)
    await click(p, 'wall')
    await click(p, 'later')
    await click(p, 'commit-wall')
    assert.equal(JSON.parse(await local(p)).gallery.wall[0], 2)
    await click(p, 'collection')
    await click(p, 'edit:7')
    await p.fill('[name=title]', 'Through the Glass II')
    await p.click('#rename .dark')
    await p.getByText('Through the Glass II').waitFor()
    await click(p, 'hang:7')
    await click(p, 'menu')
    await click(p, 'export')
    const download = p.waitForEvent('download')
    await click(p, 'json')
    const raw = fs.readFileSync(await (await download).path(), 'utf8')
    const { gallery, proofs } = parse(raw)
    assert.equal(gallery.works[6].paths.length, 2)
    assert.equal(gallery.works[6].title, 'Through the Glass II')
    const reads = await replay(gallery, proofs)
    const svg = art(reads.at(-1)[1].at(-1).state).svg
    assert.equal('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'), owned)
    await click(p, 'close')
    await click(p, 'menu')
    await click(p, 'reset')
    await click(p, 'clear')
    await p.locator('.blank').waitFor()
    await click(p, 'menu')
    await click(p, 'import')
    await p.setInputFiles('#file', jsonFile('{'))
    await p.getByText(/Unreadable/).waitFor()
    await p.setInputFiles('#file', jsonFile(raw))
    await click(p, 'apply-import')
    await idle(p)
    assert.equal(await picture(p), owned)
    await p.reload()
    await idle(p)
    assert.equal(await picture(p), owned)
    const viewer = await ctx.newPage()
    trace(viewer)
    await viewer.goto(pathToFileURL('dist/viewer.html').href)
    await viewer.setInputFiles('#file', jsonFile(raw))
    await viewer.getByText(/fingerprints match/).waitFor({ timeout: 60000 })
    await viewer.selectOption('select', { index: 7 })
    assert.equal(await viewer.locator('.proof > img').getAttribute('src'), owned)
    const tampered = JSON.parse(raw)
    tampered.gallery.works[0].paths[0][0][1]++
    await viewer.setInputFiles('#file', jsonFile(JSON.stringify(tampered)))
    await viewer.getByText(/Fingerprint mismatch/).waitFor()
    await viewer.close()
    await click(p, 'menu')
    await click(p, 'print')
    await p.emulateMedia({ media: 'print' })
    assert.equal(await p.locator('#print article').count(), 7)
    const pdf = await p.pdf({ format: 'A4' })
    assert.ok(pdf.length > 20000)
    console.log(
      'Full branch, rejected and accepted transfer, planner, JSON, file viewer, tamper rejection and print PDF bytes',
      pdf.length,
    )
  } catch (e) {
    console.log((await p.locator('body').innerText()).slice(-1400))
    throw e
  } finally {
    await ctx.close()
  }
}
async function responsive() {
  const p = await browser.newPage()
  trace(p)
  await p.goto(url)
  for (const [width, height] of [
    [320, 640],
    [375, 667],
    [430, 932],
    [768, 1024],
    [941, 768],
    [1120, 720],
    [1280, 720],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    const metrics = await p.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
      const overlap = (a, b) => a.right > b.left && a.left < b.right && a.top < b.bottom && a.bottom > b.top
      const label = rect('.plaque')
      return {
        overflow: document.body.scrollWidth > innerWidth,
        labelClash: ['.frame', '.dock', '.next'].some((s) => overlap(label, rect(s))),
        titleClipped:
          document.querySelector('.plaque strong').scrollHeight >
          document.querySelector('.plaque strong').clientHeight + 1,
      }
    })
    assert.deepEqual(
      metrics,
      { overflow: false, labelClash: false, titleClipped: false },
      'Layout at ' + width + ' ' + JSON.stringify(metrics),
    )
  }
  await p.close()
  console.log('Eight responsive layout checks passed')
}
async function recovery() {
  const p = await browser.newPage()
  trace(p)
  await p.goto(url)
  assert.equal(await local(p), null)
  const seed = async (raw) => {
    await p.evaluate(([key, text]) => localStorage.setItem(key, text), [KEY, raw])
    await p.reload()
  }
  await seed(fixture)
  await idle(p)
  assert.equal(parse(await local(p)).gallery.version, 2)
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + '.backup'), KEY), fixture)
  assert.match(await p.locator('.plaque').innerText(), /Year 10/)
  await seed('{broken')
  await p.getByText('Recover your gallery').waitFor()
  await click(p, 'close')
  await click(p, 'light')
  assert.equal(await local(p), '{broken')
  const raw = JSON.stringify(largest())
  await seed(raw)
  await click(p, 'close')
  await p.getByText('Recover your gallery').waitFor()
  assert.equal(await local(p), raw)
  const start = stamp()
  await p.reload()
  await idle(p)
  console.log('Maximum 12 works 72 writes, reload + replay ms', stamp() - start)
  assert.equal(await p.locator('.thumb').count(), 12)
  await p.close()
}
try {
  console.log(process.version, process.platform, process.arch, browser.version())
  await journey(1440, 900)
  await journey(390, 844)
  await responsive()
  await recovery()
  assert.deepEqual(errors, [])
  console.log('Browser journeys passed')
} finally {
  await browser.close()
  server.close()
}
