// A perspective parquet floor. Two alternating families of boards, five
// widths long. Streaks and joints follow the long axis of each board.
let floor, grain
export function furnish() {
  if (floor) return
  let n = 2731
  const rand = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216
  function texture(w, h, paint) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d'),
      data = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.data.set(paint(x, y), 4 * (x + y * w))
    ctx.putImageData(data, 0, 0)
    return 'url(' + c.toDataURL() + ')'
  }
  grain = texture(180, 180, () => [0, 0, 0, rand() * 21])
  floor = texture(1700, 270, (x, y) => {
    const z = (y + 315) / 585
    const u = (x - 850) / (128 * z),
      v = 11 / z
    const a = u + v + 30,
      b = v - u + 30,
      i = Math.floor(a),
      j = Math.floor(b)
    const horizontal = (i - j + 200) % 10 < 5
    const t = horizontal ? b : a,
      l = horizontal ? a : b
    const k = horizontal ? j * 81 + Math.floor((i - j) / 10) : i * 67 + Math.floor((j - i - 1) / 10)
    const seam = t % 1
    const line = k * 11.11 + t * 195 + 3 * Math.sin(l * 2 + k) + Math.sin(l * 7 + t * 14)
    const shade =
      15 * Math.sin(k * 43) +
      6 * Math.sin(line) +
      4 * Math.sin(line * 3) +
      rand() * 19 -
      9 +
      (horizontal ? 3 : -6) -
      (seam < 0.013 ? 45 : seam < 0.025 ? -20 : 0)
    return [182 + shade, 149 + shade, 113 + shade, 255]
  })
  document.body.style.setProperty('--parquet', floor)
  document.body.style.setProperty('--plaster', grain)
}
