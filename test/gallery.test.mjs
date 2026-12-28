import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openGallery } from '../src/engine.mjs'
import { sample, empty, parse, validate, record, largest, count } from '../src/model.mjs'
import { replay } from '../src/replay.mjs'
import { art } from '../src/art.mjs'
const fixture = readFileSync('fixtures/v1.json', 'utf8')
test('independent works, owners and VM instances', async () => {
  const g = await openGallery()
  await g.write(1, [0, 37, 0, 0])
  const b = await g.write(2, [0, 37, 0, 0])
  await g.write(1, [1, 1, 0])
  const t = await g.write(1, [2, 10, 0])
  // (37*31+11+17+23) % 997 = 201. (201*31+22+170+23) % 997 = 464
  assert.deepEqual(t.state, {
    seed: 37,
    series: 0,
    owner: 0,
    venue: 1,
    age: 10,
    light: 30,
    drift: 464,
    loans: 1,
    transfers: 0,
    steps: 3,
  })
  const transfer = await g.write(1, [3, 2, 0])
  assert.equal(transfer.state.owner, 2)
  assert.equal(transfer.state.transfers, 1)
  assert.equal(transfer.state.venue, 1)
  const bad = await g.write(1, [3, 3, 0])
  assert.equal(bad.receipt.status, 'reverted')
  assert.deepEqual(bad.state, transfer.state)
  assert.equal(art(bad.state).svg, art(transfer.state).svg)
  assert.equal((await g.write(1, [1, 0, 2])).state.venue, 0)
  assert.deepEqual(await g.read(2), b.state)
  assert.equal((await (await openGallery()).read(1)).steps, 0)
})
test('migration, branching and exact SVG round trip with an independent replay', async () => {
  const { gallery, legacy } = parse(fixture)
  assert.ok(legacy)
  const w = gallery.works[0]
  w.paths.push([
    [0, 37, 0, 0],
    [1, 2, 0],
    [2, 10, 0],
  ])
  const a = await replay(gallery)
  const packet = record(gallery, a)
  const { gallery: g, proofs } = parse(JSON.stringify(packet))
  const b = await replay(g, proofs)
  assert.deepEqual(b, a)
  const drawings = (rows) => rows.flat().map((t) => art(t.at(-1).state).svg)
  assert.deepEqual(drawings(a), drawings(b))
  assert.notEqual(...drawings(a))
  g.works[0].paths[0][1][1] = 3
  await assert.rejects(replay(g, proofs), /mismatch/)
  g.works[0].paths[0][1][2] = 3
  await assert.rejects(replay(g), /reverted/)
})
test('canonical sample covers all collections', async () => {
  const rows = await replay(sample())
  const expected = [
    '0xf38e6ab8cd2ee9fe165a8e841eaf55a4efebf175bff0b2f1b05a3c741c9b7abe',
    '0x5e34bf860a1bf0a6db56c076d4553b96938bc7a070ebaee535f0c75171c6cf3b',
    '0x25c135e9353572c99ccf7ab73f1f71614182a47f5e3308f410e44298104353c6',
  ]
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r[0].at(-1).proof),
    expected,
  )
  for (const row of rows) {
    const { alt, svg } = art(row[0].at(-1).state)
    assert.match(alt, /seed \d+, year \d+/)
    assert.ok(svg.includes('<title>' + alt + '</title>'))
    assert.doesNotMatch(svg, /script|foreignObject|href/i)
  }
})
test('strict import boundaries and empty galleries', async () => {
  assert.deepEqual(await replay(empty()), [])
  assert.equal(count(validate(largest())), 72)
  for (const raw of [
    '',
    '{}',
    'x'.repeat(65537),
    '🟢'.repeat(17000),
    '{"version":9}',
    fixture.replace('archive', '<img>'),
  ])
    assert.throws(() => parse(raw))
  for (const change of [
    (g) => g.wall.push(1),
    (g) => (g.focus = 42),
    (g) => (g.version = 9),
    (g) => (g.works[1].id = 1),
    (g) => (g.works[0].title = ''),
    (g) => (g.works[0].paths[0][0][1] = 1.5),
    (g) => g.works[0].paths[0].push([3, 7, 0]),
    (g) => (g.works[1].active = 2),
    (g) => (g.works[0].extra = 0),
    (g) => g.works[0].paths[0].push([2, 1, 0]),
  ]) {
    const g = largest()
    change(g)
    assert.throws(() => validate(g))
  }
})
test('age and duplicate planting limits produce real reverts with no new history', async () => {
  const g = await openGallery()
  const start = await g.write(9, [0, 999999, 0, 2])
  assert.equal(start.receipt.logs.length, 1)
  for (const input of [
    [0, 2, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [2, 26, 0],
    [3, 0, 0],
  ]) {
    const result = await g.write(9, input)
    assert.equal(result.receipt.status, 'reverted')
    assert.equal(result.receipt.logs.length, 0)
    assert.deepEqual(result.state, start.state)
  }
  await g.write(9, [1, 3, 0])
  for (let i = 0; i < 8; i++) await g.write(9, [2, 25, 0])
  const y200 = await g.read(9)
  assert.equal(y200.age, 200)
  assert.equal(y200.light, 1400)
  assert.equal((await g.write(9, [2, 1, 0])).receipt.status, 'reverted')
  assert.deepEqual(await g.read(9), y200)
  assert.equal((await g.read(9, 11)).steps, 0)
})
