import { keccak256, stringToHex } from 'viem'
import { openGallery } from './engine.mjs'
import { validate, signature, stepName, record } from './model.mjs'
import { art } from './art.mjs'

// Reuse only complete, immutable matching histories. No live VM is shared.
export async function replay(gallery, expected, cache = new Map(), progress = () => {}) {
  validate(gallery)
  const rows = [],
    next = new Map()
  let done = 0
  for (const w of gallery.works) {
    const row = []
    for (const path of w.paths) {
      const key = signature(w.id, path)
      let trail = cache.get(key)
      if (!trail) {
        const g = await openGallery()
        trail = []
        for (const input of path) {
          const { state, receipt } = await g.write(w.id, input)
          const { transactionHash: hash, blockNumber, gasUsed, status, from } = receipt
          if (status !== 'success')
            throw Error(
              `Work ${w.id}, step ${trail.length + 1} (${stepName(input)}) reverted. Check the owner, venue and 200-year limit. No gallery changes were saved. Receipt ${hash}`,
            )
          const history = await g.read(w.id, state.steps)
          if (JSON.stringify(history) !== JSON.stringify(state))
            throw Error('History and current traits disagree')
          trail.push({ state, hash, from, status, block: String(blockNumber), gas: String(gasUsed) })
          progress(++done)
        }
        const last = trail.at(-1)
        last.proof = keccak256(stringToHex(JSON.stringify([w.id, path, last.state, art(last.state).svg])))
      } else progress((done += path.length))
      row.push(trail)
      next.set(key, trail)
    }
    rows.push(row)
  }
  if (expected && JSON.stringify(record(gallery, rows).proofs) !== JSON.stringify(expected))
    throw Error('Fingerprint mismatch. The replay differs from the saved path or drawing.')
  cache.clear()
  for (const [k, v] of next) cache.set(k, v)
  return rows
}
