import { replay } from './replay.mjs'
const cache = new Map()
self.onmessage = async ({ data: { gallery, proofs, fresh } }) => {
  try {
    if (fresh) cache.clear()
    const rows = await replay(gallery, proofs, cache, (value) => self.postMessage({ value }))
    self.postMessage({ rows })
  } catch (e) {
    self.postMessage({ error: e.message?.slice(0, 600) || 'Tevm replay failed' })
  }
}
