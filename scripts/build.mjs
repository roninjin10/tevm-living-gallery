import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { bundle } from './bundle.mjs'
import { replay } from '../src/replay.mjs'
import { sample } from '../src/model.mjs'
execFileSync(process.execPath, ['scripts/compile.mjs', '--check'], { stdio: 'inherit' })
fs.rmSync('dist', { force: true, recursive: true })
fs.cpSync('public', 'dist', { recursive: true })
const font = 'node_modules/@fontsource-variable/dm-sans/'
fs.copyFileSync(font + 'files/dm-sans-latin-wght-normal.woff2', 'dist/dm.woff2')
fs.copyFileSync(font + 'LICENSE', 'dist/font-license.txt')
const rows = await replay(sample())
await bundle('src/worker.mjs', 'dist/worker.js')
await bundle('src/app.mjs', 'dist/app.js', { __SAMPLE__: JSON.stringify(rows) })
console.log('Built gallery and worker using', rows.length, 'replayed prints')
await bundle('src/viewer.mjs', 'dist/inspector.js')
const worker = fs.readFileSync('dist/worker.js', 'utf8')
const code = fs.readFileSync('dist/inspector.js', 'utf8')
const css = fs.readFileSync('public/style.css', 'utf8').replace(/@font-face{[^}]*}/, '')
const body =
  'const embeddedWorker=URL.createObjectURL(new Blob([' +
  JSON.stringify(worker) +
  '],{type:"text/javascript"}));\n' +
  code
fs.writeFileSync(
  'dist/viewer.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Living Gallery · Provenance</title><link rel="icon" href="data:,"><style>' +
    css +
    '.page{max-width:800px}.page h1{margin:28px 0}#report{margin:20px 0}</style><body><script>' +
    body.replaceAll(/<\/script/gi, '<\\/script') +
    '</script></body></html>',
)
fs.unlinkSync('dist/inspector.js')
