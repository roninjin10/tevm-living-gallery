// Canonical, font-free prints. All placement uses bounded integers.
// Each pass through a generator consumes the same sequence for a given state.
export const collections = ['Tidal Studies', 'Chromatic Forms', 'Night Garden']
export const readings = [
  'Start at the pale horizon and follow one fine thread into the dark foreground. Each stay changes the slope of the water. Light moves the sun across the sky.',
  'Look for the openings where the ground shows through. Each new owner or exhibition rearranges the blocks. Light shifts the balance of curved and solid forms.',
  'Trace the petals from the central eye out to their tips. As light accumulates, petals multiply. A journey changes the angle of the entire flower.',
]
const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const stroke = (color, width = 1) => `stroke="${color}" stroke-width="${width}"`
const group = (transform, inside) => `<g transform="${transform}">${inside}</g>`
function random(seed) {
  let n = seed | 0
  return (max) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return (n >>> 8) % max
  }
}
function tide(w, r, p) {
  const palettes = [
    [
      'bone, vermilion and Prussian blue',
      '#f6ebd2',
      '#f54b22',
      '#c19755',
      '#c0d3cc',
      '#83b4ba',
      '#33849b',
      '#0f5679',
      '#113b61',
      '#092945',
      '#081c34',
    ],
    [
      'pale peach, apricot and mulberry',
      '#ffe3c1',
      '#ff9b28',
      '#d37a3a',
      '#fbc092',
      '#f08d69',
      '#de5747',
      '#a33151',
      '#642950',
      '#472549',
      '#201931',
    ],
    [
      'linen, ochre and pine green',
      '#f3ead7',
      '#eda426',
      '#ac9059',
      '#c6cfa0',
      '#92b491',
      '#4c9083',
      '#20625a',
      '#0b4840',
      '#0b3333',
      '#081f25',
    ],
  ]
  const [names, bg, sun, gold, ...ocean] = palettes[p]
  const x = 384 + ((w.seed * 7 + 80 + w.light * 21 + w.drift) % 446),
    y = 228 + r(62)
  const radius = 109 + (w.light % 41) + r(18)
  let s = rect(0, 0, 1200, 800, bg)
  s += repeat(4, (i) => circle(x, y, radius + 28 + i * 18, 'none', stroke(gold, 1) + ' opacity=".64"'))
  s += circle(x, y, radius, sun)
  s += repeat(31, (i) =>
    rect(x - radius + 12 + r(54), y + 21 + r(radius - 12), r(radius + 50), r(4) + 1, bg, 'opacity=".26"'),
  )
  s += repeat(14, (i) => rect(r(1200), 100 + r(254), 40 + r(256), 1, gold, 'opacity=".64"'))
  // Smooth a sequence of evenly spaced contour elevations into cubic sections.
  function spline(points) {
    return (
      'M0 ' +
      points[0] +
      points
        .slice(1)
        .map((v, i) => {
          const a = points[i],
            u = Math.round((v - (points[i - 1] ?? a)) / 6),
            t = Math.round(((points[i + 2] ?? v) - a) / 6)
          return 'c80 ' + u + ' 160 ' + (v - a - t) + ' 240 ' + (v - a)
        })
        .join('')
    )
  }
  const bounds = [
    [395, 374, 405, 351, 300, 376],
    [322, 389, 460, 407, 358, 299],
    [435, 345, 435, 498, 395, 417],
    [344, 470, 549, 451, 361, 290],
    [605, 541, 439, 487, 580, 486],
    [465, 534, 662, 603, 493, 407],
    [685, 595, 650, 715, 595, 544],
    [685, 770, 791, 767, 755, 738],
  ]
  const heights = bounds.map((row) => row.map((h) => h + r(101) - 50))
  if (r(2)) heights.forEach((b) => b.reverse())
  ocean.forEach((ink, j) => {
    const top = heights[j],
      next = heights[j + 1]
    const ridge = spline(top)
    s += path(ridge + 'V850H0Z', ink)
    const under = top.map((v, i) => Math.max(v + 40, next[i] + 62 + r(80)))
    const count = 26 + r(16)
    s +=
      `<g fill="none" stroke="${j < 2 ? '#fffbea' : bg}">` +
      repeat(count, (i) => {
        const line = top.map(
          (v, k) => v + Math.round(((under[k] - v) * i * (i + count)) / (2 * count * count)),
        )
        return `<path d="${spline(line)}" stroke-width="${i === 0 ? 3 : 1 + r(3)}" opacity=".${i === 0 ? 98 : 25 + r(64)}"/>`
      }) +
      '</g>'
    if (j === 2 || j === 4 || j === 5) s += path(ridge, 'none', stroke(gold, 3))
  })
  return [
    s,
    `A sun of radius ${radius} at (${x}, ${y}) rises behind seven ridges of fine parallel waves in ${names}. The nearest ridge starts at height ${800 - heights[6][0]} from the base.`,
  ]
}
function forms(w, r, p) {
  const [names, bg, ...inks] = [
    ['terracotta, marigold and charcoal', '#f6dfb3', '#f4491c', '#e19824', '#191b19', '#b02b22', '#fff1d2'],
    ['lilac, black and tangerine', '#caafff', '#fc6d2b', '#f5e8ce', '#25203d', '#785ac7', '#fff2d9'],
    ['ultramarine, olive and lemon', '#efe7d3', '#213df4', '#7b972d', '#171c21', '#ffd321', '#fbaf9b'],
  ][p]
  const columns = 6,
    size = 180
  const pattern = (i) => {
    const c = inks[(i + r(5)) % 5],
      d = inks[(inks.indexOf(c) + 1 + r(4)) % 5]
    const stripes = repeat(11, (j) => rect(j * 16, 0, 8, 180, d))
    return group(
      'rotate(' + 90 * r(4) + ' 90 90)',
      [
        rect(0, 0, 180, 180, c) + circle(90, 90, 90, d),
        rect(0, 0, 180, 180, d) + path('M180 180A180 180 0 0 0 0 0V180Z', c),
        rect(0, 0, 180, 180, c) +
          path('M180 180A180 180 0 0 0 0 0V180Z', d) +
          path('M90 180A90 90 0 0 0 0 90V180Z', c),
        rect(0, 0, 180, 180, c) + stripes,
        path('M0 180V90A90 90 0 0 1 180 90V180Z', c),
        circle(90, 90, 90, c) + circle(90, 90, 42, bg),
        path('M0 0V180H180Z', c) + path('M0 0H180V180Z', d),
        rect(0, 0, 180, 180, c),
      ][(w.light + r(8)) % 8],
    )
  }
  const accent = 270 + r(3) * 180
  const s =
    rect(0, 0, 1200, 800, bg) +
    repeat(24, (i) =>
      group(
        'translate(' + (60 + (i % columns) * size) + ' ' + (40 + Math.floor(i / columns) * size) + ')',
        pattern(i),
      ),
    ) +
    circle(accent, 400, 170, inks[2]) +
    repeat(12, (i) => circle(accent, 400, 15 + i * 13, 'none', stroke(bg, 3)))
  return [
    s,
    `Six columns and four rows of blocks, arches and stripes in ${names}. Twelve concentric rings sit on a dark disc centred at (${accent}, 400).`,
  ]
}
function garden(w, r, p) {
  const [names, bg, petal, vein, edge, heart] = [
    ['jade, pale mint and gold', '#072f32', '#116158', '#b7f7cb', '#90cd9f', '#ffb949'],
    ['indigo, periwinkle and blush', '#1a1545', '#523295', '#cff4ff', '#b69efe', '#ff988d'],
    ['plum, coral and peach', '#320f22', '#9b2440', '#ffe694', '#ff937a', '#ffd495'],
  ][p]
  const n = 10 + (w.light % 7) + r(6),
    angle = r(90)
  const leaf = (i, size) => {
    const y = -(size + r(45)),
      a = 55 + r(50)
    return group(
      'rotate(' + Math.round((i * 360) / n) + ')',
      path(`M0 0Q${a} ${y + 46} 0 ${y}Q-${a} ${y + 46} 0 0`, petal, stroke(vein, 2)) +
        repeat(14, (j) =>
          path(`M0 0Q${Math.floor(((j - 7) * a) / 7)} ${y + 46} 0 ${y}`, 'none', stroke(edge, 2)),
        ) +
        circle(0, y - 14, 6, heart),
    )
  }
  const s =
    rect(0, 0, 1200, 800, bg) +
    repeat(290, () => circle(r(1200), r(800), 1 + r(3), edge, 'opacity=".65"')) +
    group(
      `translate(600 400) rotate(${angle})`,
      repeat(9, (i) => circle(0, 0, 240 + i * 28, 'none', stroke(edge, 1))) +
        repeat(n, (i) => leaf(i, 327)) +
        group(
          'rotate(' + Math.round(180 / n) + ')',
          repeat(n, (i) => leaf(i, 164)),
        ) +
        circle(0, 0, 60, bg, stroke(heart, 7)) +
        circle(0, 0, 40, heart),
    )
  return [
    s,
    `A radial bloom in ${names} on a starry dark field. Two tiers of ${n} pointed petals with fine curved veins surround a round eye, turned ${angle} degrees.`,
  ]
}
export function art(w) {
  const r = random(
    w.seed * 991 +
      w.drift * 373 +
      w.light * 71 +
      w.age +
      w.owner * 313 +
      w.loans * 31 +
      w.transfers * 17 +
      w.steps,
  )
  const [body, desc] = [tide, forms, garden][w.series](w, r, (w.seed + w.transfers + w.venue) % 3)
  const alt = `${collections[w.series]}, seed ${w.seed}, year ${w.age}. ${desc}${''}`
  // Fixed speckle tile, part of the print at all sizes.
  const flecks = repeat(92, () => circle(r(80), r(80), r(2) ? 1 : 2, r(2) ? '#fff' : '#221610'))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800" role="img"><title>${alt}</title><defs><pattern id="grain" width="80" height="80" patternUnits="userSpaceOnUse">${flecks}</pattern></defs>${body}<rect width="1200" height="800" fill="url(#grain)" opacity=".084"/></svg>`
  return { svg, alt }
}
