const paths = {
  gallery: 'M3 4h18v16H3z M6 16l5-5 3 3 2-2 2 2 M16 8h.1',
  collection: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  wall: 'M2 6h5v12H2z M10 3h5v18h-5z M18 6h4v12h-4z',
  sprout: 'M12 21v-6C12 8 15 4 22 4Q22 13 12 13 M12 17Q3 17 2 8Q12 8 12 17',
  dots: 'M5 12h.1M12 12h.1M19 12h.1',
  play: 'M6 4l13 8-13 8Z',
  expand: 'M8 4H4v4M16 4h4v4M4 16v4h4M16 20h4v-4',
  light:
    'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  rewind: 'M3 4v6h6 M3.5 10a9 9 0 1 1 1.5 8M12 8v5l3 2',
  lend: 'M2 9h20L12 3 2 9M5 12v6M10 12v6M14 12v6M19 12v6M2 21h20',
  advance: 'M19.6 7A9 9 0 1 0 21 14M15 7h5V2 M12 7v5l3 2',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  up: 'M6 18 18 6 M6 6h12v12',
  close: 'M6 6l12 12M6 18 18 6',
  add: 'M5 12h14M12 5v14',
  branch:
    'M6 13V7 M9 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M9 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6 16C6 11 18 16 18 8',
  download: 'M12 3v12 M6 9l6 6 6-6 M4 15v5h16v-5',
  upload: 'M12 15V3 M6 9l6-6 6 6 M4 15v5h16v-5',
  transfer: 'M3 8h17l-4-4M21 16H4l4 4',
  check: 'M4 12l5 5L20 6',
  print: 'M6 8V3h12v5M6 18H3V9h18v9h-3M6 14h12v7H6z',
  dice: 'M4 3h16l1 1v16l-1 1H4l-1-1V4z M8 8h.1 M16 8h.1 M12 12h.1 M8 16h.1M16 16h.1',
  reset: 'M3 4v6h6 M3.5 10a9 9 0 1 1 1.5 8',
  edit: 'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',
  trash: 'M4 6h16 M9 3h6M6 6l1 15h10l1-15M10 10v7M14 10v7',
  book: 'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5M12 7v.3',
  save: 'M5 3h11l5 5v13H3V3h2z M8 3v6h8V3M8 21v-7h8v7',
}
export const icon = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${name === 'dots' ? 3.4 : 1.7}"><path d="${paths[name]}"/></svg>`
export const logo = `<svg aria-hidden="true" viewBox="0 0 40 40" width="37" height="37" fill="none" stroke="currentColor" stroke-width="1.45">${Array.from({ length: 12 }, (_, i) => '<ellipse rx="5.8" ry="12" cx="20" cy="13" transform="rotate(' + i * 30 + ' 20 20)"/>').join('')}</svg>`
