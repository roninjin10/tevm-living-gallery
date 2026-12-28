export const venues = ['Home Studio', 'Glasshouse', 'Sun Court', 'High Desert']
export const owners = ['Studio A', 'Linden Trust', 'Opal Museum', 'Atlas Library']
export const KEY = 'living.gallery'
export const LIMIT = 65536
export const empty = () => ({ version: 2, works: [], wall: [], focus: 0, lighting: 0 })
export const piece = (id, title, steps) => ({ id, title, paths: [steps], active: 0 })
export const sample = () => ({
  ...empty(),
  works: [
    piece(1, 'Tidal Memory', [
      [0, 2718, 0, 0],
      [2, 3, 0],
    ]),
    piece(2, 'Signal House', [[0, 4191, 0, 1]]),
    piece(3, 'Vesper Bloom', [
      [0, 390, 0, 2],
      [1, 1, 0],
      [2, 10, 0],
    ]),
    piece(4, 'Apricot Dusk', [[0, 3445, 0, 0]]),
    piece(5, 'Soft Interval', [
      [0, 508, 0, 1],
      [2, 8, 0],
    ]),
    piece(6, 'Nocturne', [[0, 3389, 0, 2]]),
  ],
  wall: [1, 2, 3, 4, 5, 6],
  focus: 1,
})
export const largest = () => ({
  ...empty(),
  works: Array.from({ length: 12 }, (_, i) =>
    piece(i + 1, 'Study ' + (i + 1), [[0, i + 1, 0, i % 3], ...[1, 2, 3, 4, 5].map((y) => [2, y, 0])]),
  ),
  wall: Array.from({ length: 12 }, (_, i) => i + 1),
  focus: 1,
})
export const stepName = ([op, n, , series]) =>
  [
    'Planted seed ' + n,
    n ? 'Lent to ' + venues[n] : 'Returned home',
    'Advanced ' + n + ' year' + (n === 1 ? '' : 's'),
    'Transferred to ' + owners[n],
  ][op]
export const current = (w) => w.paths[w.active]
export const signature = (id, path) => JSON.stringify([id, path])
export const count = (g) => g.works.reduce((sum, w) => sum + w.paths.reduce((s, p) => s + p.length, 0), 0)
const valid = (ok, reason = 'Invalid gallery data') => {
  if (!ok) throw Error(reason)
}
const shape = (o, keys) =>
  valid(
    o &&
      typeof o === 'object' &&
      !Array.isArray(o) &&
      Object.keys(o).sort().join('|') === keys.split(' ').sort().join('|'),
    'Unexpected fields in gallery',
  )
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
export function validate(g) {
  shape(g, 'version works wall focus lighting')
  valid(g.version === 2, 'Unsupported gallery version')
  valid(Array.isArray(g.works) && g.works.length <= 12, 'Limit of 12 works per gallery')
  const ids = new Set()
  for (const w of g.works) {
    shape(w, 'id title paths active')
    valid(integer(w.id, 1, 999999) && !ids.has(w.id), 'Each work needs a unique number')
    ids.add(w.id)
    valid(
      typeof w.title === 'string' &&
        /^[\p{L}\p{N} .,’'–&()_-]{1,40}$/u.test(w.title) &&
        w.title.trim().length > 0,
      'Use 1–40 letters, numbers or simple punctuation for the title',
    )
    valid(
      Array.isArray(w.paths) && integer(w.paths.length, 1, 4) && integer(w.active, 0, w.paths.length - 1),
      'Choose up to 4 paths per work',
    )
    for (const path of w.paths) {
      valid(Array.isArray(path) && integer(path.length, 1, 32), 'A path needs 1–32 steps')
      for (const [i, a] of path.entries()) {
        valid(
          Array.isArray(a) && a.length === (i ? 3 : 4) && integer(a[2], 0, 3),
          'Invalid action or account',
        )
        if (!i)
          valid(
            a[0] === 0 &&
              a[2] === 0 &&
              integer(a[1], 1, 999999) &&
              integer(a[3], 0, 2) &&
              JSON.stringify(a) === JSON.stringify(w.paths[0][0]),
            'Paths must start with the same seed between 1 and 999999',
          )
        else
          valid(
            integer(a[0], 1, 3) && (a[0] === 2 ? integer(a[1], 1, 25) : integer(a[1], 0, 3)),
            'Invalid action input',
          )
      }
    }
  }
  valid(count(g) <= 72, 'Archive full at 72 steps. Export a copy and remove a path or work first.')
  valid(
    Array.isArray(g.wall) &&
      g.wall.length <= 12 &&
      g.wall.every((id) => ids.has(id)) &&
      new Set(g.wall).size === g.wall.length,
    'Unknown or duplicate work on wall',
  )
  valid(g.wall.length ? g.wall.includes(g.focus) : g.focus === 0, 'Invalid focus')
  valid(integer(g.lighting, 0, 2), 'Unknown lighting')
  return g
}
export function parse(raw) {
  valid(
    typeof raw === 'string' && raw.length <= LIMIT && new TextEncoder().encode(raw).length <= LIMIT,
    'File exceeds 64 KiB',
  )
  let g
  try {
    g = JSON.parse(raw)
  } catch {
    throw Error('Unreadable JSON. Choose a Living Gallery file.')
  }
  if (g?.version === 1) {
    shape(g, 'version works')
    valid(Array.isArray(g.works) && g.works.length <= 12, 'Invalid legacy list')
    const works = g.works.map((w, i) => {
      shape(w, 'title actions')
      return piece(i + 1, w.title, w.actions)
    })
    return {
      gallery: validate({ ...empty(), works, wall: works.map((w) => w.id), focus: works[0]?.id ?? 0 }),
      legacy: true,
    }
  }
  if (g?.format === 'LG2') {
    shape(g, 'format gallery proofs')
    validate(g.gallery)
    valid(
      Array.isArray(g.proofs) &&
        g.proofs.length === g.gallery.works.length &&
        g.proofs.every(
          (row, i) =>
            Array.isArray(row) &&
            row.length === g.gallery.works[i].paths.length &&
            row.every((s) => typeof s === 'string' && /^0x[a-f0-9]{64}$/.test(s)),
        ),
      'Missing path fingerprints',
    )
    return g
  }
  return { gallery: validate(g) }
}
export function record(gallery, rows) {
  return { format: 'LG2', gallery, proofs: rows.map((row) => row.map((path) => path.at(-1).proof)) }
}
