import test from 'node:test'
import assert from 'node:assert/strict'
import { openGallery } from '../src/engine.mjs'

test('a decade on loan, rewound to planting and replayed at a different gallery', async () => {
  const g = await openGallery()
  const seed = [0, 37, 0]
  const planted = await g.write(1, seed)
  assert.equal(planted.receipt.status, 'success')
  const loan = await g.write(1, [1, 1, 0])
  assert.equal(loan.state.venue, 1)
  const yearTen = await g.write(1, [2, 10, 0])
  assert.equal(yearTen.state.age, 10)
  assert.equal(yearTen.state.light, 30)
  const alt = await openGallery()
  await alt.write(1, seed)
  await alt.write(1, [1, 2, 0])
  const alternate = await alt.write(1, [2, 10, 0])
  assert.equal(alternate.state.age, 10)
  assert.equal(alternate.state.light, 50)
  assert.deepEqual(await g.read(1), yearTen.state)
})

test('eth_call is transient. A stranger gets a reverted receipt and cannot change the piece', async () => {
  const g = await openGallery()
  const { state } = await g.write(1, [0, 11, 0, 2])
  await g.simulate(1, [2, 10, 0])
  assert.deepEqual(await g.read(1), state)
  const failed = await g.write(1, [3, 2, 1])
  assert.equal(failed.receipt.status, 'reverted')
  assert.deepEqual(failed.state, state)
  assert.deepEqual(await g.read(1, 1), state)
})
