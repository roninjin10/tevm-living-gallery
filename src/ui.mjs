import { art, collections } from './art.mjs'
import { owners, venues, stepName, LIMIT } from './model.mjs'
import { icon } from './icons.mjs'
export const $ = (s) => document.querySelector(s)
export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const pad = (n) => String(n).padStart(2, '0')
const prints = new Map()
export function img(state, cl = '') {
  const key = JSON.stringify(state)
  if (!prints.has(key)) {
    if (prints.size >= 80) prints.clear()
    const { alt, svg } = art(state)
    prints.set(
      key,
      `<img alt="${esc(alt)}" width="1200" height="800" src="data:image/svg+xml;base64,${btoa(svg)}">`,
    )
  }
  return prints.get(key).replace('<img ', `<img class="${cl}" `)
}
export const btn = (cmd, label, name = '', cl = '', extra = '') =>
  `<button type="button" class="${cl}" data-do="${cmd}" ${extra}>${name ? icon(name) : ''}${label}</button>`
export const round = (cmd, label, name, cl = '', extra = '') =>
  btn(cmd, '', name, 'round ' + cl, `aria-label="${label}" title="${label}" ${extra}`)
export const file = () =>
  '<label class="file">Choose gallery JSON<input id="file" type="file" accept=".json,application/json"></label>'
export async function readFile(f) {
  if (!f || f.size > LIMIT) throw Error('Choose a file up to 64 KiB.')
  return f.text()
}
export function save(name, string, type = 'application/json') {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([string], { type }))
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export const desc = (t) => `<p class="muted">${t}</p>`
export const tag = (t) => `<span class="tag">${t}</span>`
export const fields = (entries) =>
  `<dl>${entries.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
export function traits(s) {
  return fields([
    ['Seed', s.seed],
    ['Age', 'Year ' + s.age],
    ['Owner', owners[s.owner]],
    ['Venue', venues[s.venue]],
    ['Light units', s.light],
    ['Drift', s.drift],
    ['Loans', s.loans],
    ['Transfers', s.transfers],
  ])
}
export function evidence(w, p, trail) {
  const { state: s, proof } = trail.at(-1)
  return `<article class="proof">${tag('Work ' + w.id + ' / Path ' + (p + 1) + ' • ' + collections[s.series])}
 ${img(s)}<h3>${esc(w.title)}</h3>${desc(art(s).alt)}${traits(s)}
 <details><summary>Drawing fingerprint · Keccak-256</summary><code>${proof}</code>
 ${desc('Covers the work number, all path inputs, final traits and exact SVG. Anyone can make a new file and fingerprint. This checks reproducibility only.')}</details>
 <h4>Tevm receipts · ${trail.length}</h4>
 ${trail
   .map(
     (
       { state, gas, block, hash, from, status },
       j,
     ) => `<details><summary>${pad(j + 1)} · ${stepName(w.paths[p][j])} <small>${status}</small></summary>
 ${img(state, 'inset')}${fields([
   ['Block', block],
   ['Gas used', gas],
   ['From', from],
   ['Input (after ID)', JSON.stringify(w.paths[p][j])],
   ['Transaction', hash],
 ])}
 ${tag('Contract history at step ' + (j + 1))}<code>${JSON.stringify(state)}</code></details>`,
   )
   .join('')}
 </article>`
}
export const rules = `<details><summary>Simulation rules &amp; inputs</summary>
 <p>Each path runs from planting in its own local Tevm client at 0x…aa01. A receipt records each mined write. Traits come from contract reads. Each block number is local to one path.</p>
 <p>Inputs are action, value, actor and (at planting) collection index. Actions 0–3 plant, lend or return, add whole years and transfer. Accounts 0–3 are ${owners.join(', ')} at 0x…1100–1103. Only the current owner can edit. Loans keep ownership. A transfer keeps the venue.</p>
 <p>You set elapsed time. One simulated year adds 1, 3, 5 or 7 light units at ${venues.join(', ')} respectively. Drift starts at seed mod 997. Each edit sets it to (31 × old drift + 11 × action + 17 × value + 23 × new venue + 13 × new owner) mod 997.</p>
 <p>The room, lighting, titles and interpretation of traits as art are local design choices. The contract stores numerical traits and history. All accounts, institutions and dates are simulated.</p></details>`
