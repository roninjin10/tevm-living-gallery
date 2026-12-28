import './guide.mjs'
import { art, collections, readings } from './art.mjs'
import {
  venues,
  owners,
  KEY,
  empty,
  sample,
  piece,
  validate,
  parse,
  record,
  stepName,
  current,
  count,
} from './model.mjs'
import { run, cancel } from './run.mjs'
import { icon, logo } from './icons.mjs'
import { furnish } from './room.mjs'
import {
  $,
  esc,
  pad,
  img,
  btn,
  round,
  desc,
  tag,
  traits,
  file,
  readFile,
  save,
  evidence,
  rules,
} from './ui.mjs'

const root = $('#root'),
  dialog = $('dialog')
let g = sample(),
  rows = __SAMPLE__,
  screen = 'gallery',
  tour = false,
  zoom = false,
  busy = false
let draft,
  chosen,
  selected,
  formState,
  raw,
  locked = false,
  notice
const lights = ['Daylight', 'Golden hour', 'After dark']
const index = (id) => g.works.findIndex((w) => w.id === id)
const find = (id) => g.works[index(id)]
const work = () => find(g.focus)
const trail = (w = work(), p = w.active) => rows[index(w.id)][p]
const state = (w) => trail(w).at(-1).state
const buttons = (...items) => '<div class="actions">' + items.join('') + '</div>'
const plant = () => btn('plant', 'Plant seed', 'sprout', 'dark')
const cancelButton = () => btn('close', 'Cancel')
const footer = (cmd, text, mode = 'dark') => buttons(cancelButton(), btn(cmd, text, '', mode))
const bulk = () => `${g.works.length} / 12 works · ${count(g)} / 72 steps`
const menuButton = () => round('menu', 'Gallery menu', 'dots')
function header() {
  return `<header><button class="brand" data-do="gallery">${logo}Living Gallery</button>
 <nav aria-label="Main">${[
   ['gallery', 'Gallery'],
   ['collection', 'Collection'],
   ['wall', 'Wall planner'],
 ]
   .map(([id, name]) => btn(id, name, id, '', screen === id ? 'aria-current="page"' : ''))
   .join('')}</nav>
 <section>${plant()}${menuButton()}</section></header>`
}
function stage() {
  const w = work()
  if (!w)
    return `<main class="blank"><div>${logo}<h1>A wall of your own</h1>${desc(g.works.length ? 'Pick works from your collection to hang here.' : 'Plant a numbered seed or start with six curated prints.')}
 ${buttons(g.works.length ? btn('wall', 'Choose works', 'wall', 'dark') : plant(), btn('sample', 'Load sample', 'collection'))}</div></main>`
  const s = state(w),
    pos = g.wall.indexOf(w.id),
    number = pad(pos + 1) + ' / ' + pad(g.wall.length)
  const label = `<button class="plaque" data-do="details" aria-label="View details for ${esc(w.title)}">
 <span class="caption">${collections[s.series]}</span><strong>${esc(w.title)}</strong><span class="note">Seed ${s.seed} <i></i> Year ${s.age}</span>
 <span class="link">View details ${icon('up', 14)}</span></button>`
  const controls = `<div class="dock" role="group" aria-label="Edit current work">${btn('rewind', 'Rewind', 'rewind')}${btn('lend', s.venue ? 'On loan' : 'Lend', 'lend')}${btn('time', 'Advance time', 'advance')}</div>`
  const guide = `<section class="guide">${tag('Quiet tour  /  ' + number)}<h2>${esc(w.title)}</h2><p>${readings[s.series]} ${s.age ? 'At year ' + s.age + ', this work has absorbed ' + s.light + ' units of light.' : 'This is its planting year.'}</p>
 ${buttons(btn('exit', 'End tour'), btn(pos === g.wall.length - 1 ? 'exit' : 'next', pos === g.wall.length - 1 ? 'Finish' : 'Next work', 'arrow', 'dark'))}</section>`
  return `<main class="stage ${tour ? 'tour' : ''} ${zoom ? 'zoom' : ''}" aria-label="Exhibition">
 <div class="wall"><div class="spots"></div></div><div class="floor"></div>
 <div class="room-tools">${tour || zoom ? btn('exit', 'Back to gallery', 'left') : btn('tour', 'Guided tour', 'play', 'guide-btn')}
 <div>${round('light', 'Lighting · ' + lights[g.lighting], 'light')}${zoom ? '' : round('zoom', 'Focus view', 'expand')}</div></div>
 <div class="display">
 <button data-do="zoom" class="frame" aria-label="${zoom ? 'Close' : 'Open'} focus view of ${esc(w.title)}"><span>${img(s)}</span></button>
 ${!tour && !zoom ? label : ''}</div>
 ${g.wall.length > 1 ? round('prev', 'Previous artwork', 'left', 'step prev') + round('next', 'Next artwork', 'right', 'step next') : ''}
 ${tour ? guide : zoom ? '' : controls}
 <span class="sr" aria-live="polite">${esc(w.title)}, ${number}. ${art(s).alt}</span></main>
 ${
   zoom || tour
     ? ''
     : `<footer><div class="counter"><b>On the wall</b><span>${number}</span></div>
 <div class="rail" aria-label="Works on the wall">${g.wall.map((id) => btn('pick:' + id, img(state(find(id))), '', 'thumb', `aria-label="Show ${esc(find(id).title)}" ${id === w.id ? 'aria-current="true"' : ''}`)).join('')}</div>
 ${btn('history', 'Provenance', 'branch', 'history', 'aria-label="Provenance"')}</footer>`
 }`
}
function render(focus) {
  document.body.className = 'light' + g.lighting
  const active = focus || document.activeElement?.dataset.do
  root.innerHTML =
    (tour || zoom ? '' : header()) +
    (screen === 'gallery' ? stage() : screen === 'collection' ? collection() : planner())
  root.querySelector('.thumb[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  if (active) root.querySelector(`[data-do="${active}"]`)?.focus({ preventScroll: true })
}
function toast(text) {
  clearTimeout(notice)
  $('#toast').textContent = text
  notice = setTimeout(() => ($('#toast').textContent = ''), 3400)
}
let previewing = false,
  serial = 0
function resetPreview() {
  serial++
  if (previewing) {
    cancel()
    previewing = false
  }
  if ($('#preview')) $('#preview').innerHTML = ''
  for (const b of document.querySelectorAll('#plant .dark,#plant [data-do="preview"]')) b.disabled = false
}
async function preview() {
  const form = $('#plant')
  if (!form.elements.seed.reportValidity() || previewing) return
  const study = piece(1, 'Preview', [
    [0, Number(form.elements.seed.value), 0, Number(form.elements.series.value)],
  ])
  const data = { gallery: { ...empty(), works: [study], wall: [1], focus: 1 } }
  const box = $('#preview'),
    ticket = ++serial
  box.innerHTML = '<p>Reading a temporary print in Tevm…</p>'
  for (const b of document.querySelectorAll('#plant .dark,#plant [data-do="preview"]')) b.disabled = true
  previewing = true
  try {
    const result = await run(data)
    const s = result[0][0][0].state
    if (ticket === serial)
      box.innerHTML = img(s) + desc('Temporary print · Seed ' + s.seed + ' · Roll the dice to try another.')
  } catch (e) {
    if (ticket === serial) box.innerHTML = desc(esc(e.message))
  } finally {
    if (ticket === serial) {
      previewing = false
      for (const b of document.querySelectorAll('#plant .dark,#plant [data-do="preview"]')) b.disabled = false
      if (box.isConnected) form.lastElementChild.scrollIntoView({ block: 'nearest' })
    }
  }
}
function compare(w) {
  const points = w.paths.flatMap((path, p) =>
    path.map((a, i) => {
      const s = trail(w, p)[i].state
      return { p, i, s, name: `Path ${p + 1} · ${pad(i + 1)} · ${stepName(a)}` }
    }),
  )
  const a = w.paths.length > 1 ? points.findLastIndex((t) => t.p !== w.active) : 0
  const b = points.findLastIndex((t) => t.p === w.active)
  const choose = (side, idx) =>
    `<label>${side}<select id="${side.toLowerCase()}">${points.map(({ name }, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`
  modal(
    'Compare prints',
    `<div class="pair">${choose('Left', a)}${choose('Right', b)}</div>
 <div id="split" style="--cut:50%"><div></div><input id="reveal" type="range" aria-label="Reveal left drawing" min="0" max="100" value="50"></div>
 ${desc('Drag across the print or focus it and use the arrow keys.')}
 <div class="pair" id="difference" aria-live="polite"></div>${buttons(btn('paths:' + w.id, 'Back to paths', 'left'))}`,
    'wide',
  )
  const update = () => {
    const left = points[Number($('#left').value)].s,
      right = points[Number($('#right').value)].s
    $('#split div').innerHTML = img(right) + img(left)
    $('#difference').innerHTML = [left, right]
      .map(
        (s) =>
          `<section><b>Year ${s.age} · ${venues[s.venue]}</b>${desc(owners[s.owner] + '<br>' + s.light + ' light · ' + s.drift + ' drift')}</section>`,
      )
      .join('')
  }
  $('#left').onchange = $('#right').onchange = update
  update()
}
function close() {
  if (previewing) resetPreview()
  if (busy) {
    cancel()
    return
  }
  dialog.close()
  dialog.innerHTML = ''
}
function modal(title, body, cl = '') {
  dialog.className = cl
  dialog.innerHTML = `<div class="top"><h2 id="modal-title">${esc(title)}</h2>${round('close', 'Close', 'close')}</div><div class="content">${body}<div role="alert" id="error"></div></div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  dialog.querySelector('button')?.focus({ preventScroll: true })
}
function fail(e) {
  if (dialog.open && $('#error')) $('#error').textContent = e.message
  else modal('Couldn’t complete that', desc(esc(e.message)) + btn('close', 'Go back'))
}
function persist(next, newRows = rows, force = false) {
  validate(next)
  const data = JSON.stringify(record(next, newRows))
  try {
    if (locked && !force) throw Error('Original save protected')
    if (localStorage.getItem(KEY) !== raw) {
      locked = true
      throw Error('Another tab has changed this gallery')
    }
    if (raw && raw.length <= 65536 && raw !== data) localStorage.setItem(KEY + '.backup', raw)
    localStorage.setItem(KEY, data)
    raw = data
    locked = false
  } catch (e) {
    locked = true
    toast('Session only · ' + e.message + '. Export before reloading.')
  }
  g = next
  rows = newRows
}
function patch(fn) {
  const next = structuredClone(g)
  fn(next)
  persist(next)
}
function navigate(to = 'gallery', focus) {
  if (dialog.open) close()
  tour = false
  zoom = false
  screen = to
  if (to === 'wall') {
    draft = [...g.wall]
    chosen = draft[0]
  }
  render(focus)
  window.scrollTo(0, 0)
}
function move(id) {
  patch((next) => {
    next.focus = id
  })
  render()
}
function loading(total) {
  busy = true
  modal(
    'Replaying in Tevm',
    `<progress value="0" max="${Math.max(1, total)}"></progress><p id="progress">Preparing the local contract…</p>${buttons(btn('close', 'Cancel replay'))}`,
  )
}
function progress(n) {
  $('progress').value = n
  $('#progress').textContent = `Read ${n} of ${$('progress').max} steps`
}
async function apply(next, message, proofs, fresh = false) {
  validate(next)
  loading(count(next))
  try {
    const result = await run({ gallery: next, proofs }, progress, fresh)
    busy = false
    persist(next, result)
    navigate()
    if (!locked) toast(message)
  } catch (e) {
    busy = false
    close()
    if (e.message === 'Replay cancelled') return toast('Cancelled · Gallery unchanged')
    throw e
  }
}
function recovery(msg) {
  locked = true
  modal(
    'Recover your gallery',
    desc(esc(msg)) +
      desc(
        'The original save is protected. Export it before resetting. You can inspect the sample in this tab without saving changes.',
      ) +
      buttons(
        btn('raw', 'Download original', 'download', '', raw ? '' : 'disabled'),
        btn('backup', 'Try backup', 'reset'),
        btn('import', 'Import'),
        btn('reset', 'Reset storage'),
        btn('close', 'Use sample for now'),
      ),
  )
}
async function boot() {
  furnish()
  try {
    raw = localStorage.getItem(KEY)
    if (raw == null) {
      render()
      return
    }
    const data = parse(raw)
    loading(count(data.gallery))
    const result = await run(data, progress, true)
    busy = false
    g = data.gallery
    rows = result
    if (data.legacy) {
      persist(g, rows)
      toast('Gallery upgraded · Previous data kept as backup')
    }
    close()
    render()
  } catch (e) {
    busy = false
    render()
    recovery(e.message)
  }
}
function collection() {
  return `<main class="page"><section class="page-head"><div>${tag(bulk())}<h1>Collection</h1></div>
 ${buttons(btn('import', 'Import', 'upload'), btn('export', 'Export', 'download'), btn('wall', 'Plan wall', 'wall', 'dark'))}</section>
 <div class="grid">${g.works
   .map(
     (w) => `<article>
 ${btn('see:' + w.id, img(state(w)), '', 'tile', `aria-label="Inspect ${esc(w.title)}"`)}
 <div class="line"><span>${tag(collections[state(w).series])}<h3>${esc(w.title)}</h3></span>${round('edit:' + w.id, 'Edit ' + esc(w.title), 'edit')}</div>
 ${desc('Year ' + state(w).age + ' · ' + venues[state(w).venue] + ' · ' + w.paths.length + ' path' + (w.paths.length > 1 ? 's' : ''))}
 ${buttons(btn('hang:' + w.id, g.wall.includes(w.id) ? 'View on wall' : 'Add to wall', 'gallery'), btn('see:' + w.id, 'Details', 'up'))}</article>`,
   )
   .join('')}</div>
 ${g.works.length ? '' : `<h2>Start a collection</h2>${buttons(plant(), btn('sample', 'Load sample'))}`}</main>`
}
function planner() {
  const unused = g.works.filter((w) => !draft.includes(w.id))
  const pos = draft.indexOf(chosen)
  return `<main class="page"><section class="page-head"><div>${tag('Wall planner / ' + draft.length + ' hung')}<h1>Plan your wall</h1></div>
 ${buttons(btn('gallery', 'Cancel'), btn('commit-wall', 'Save wall', 'check', 'dark'))}</section>
 ${desc('Select a print, then move it or take it down. Drag to reorder. The tour follows this order from left to right.')}
 <div class="plan">${draft.map((id, i) => btn('choose:' + id, `<span>${img(state(find(id)))}${pad(i + 1)} · ${esc(find(id).title)}</span>`, '', 'slot', `aria-pressed="${chosen === id}" draggable="true" data-slot="${id}"`)).join('') || 'Your wall is empty. Add a print below.'}</div>
 ${chosen ? buttons(btn('earlier', 'Move left', 'left', '', pos === 0 ? 'disabled' : ''), btn('later', 'Move right', 'right', '', pos === draft.length - 1 ? 'disabled' : ''), btn('unhang', 'Take down', 'close')) : ''}
 <h2>In storage</h2>${unused.length ? `<div class="storage">${unused.map((w) => btn('add:' + w.id, img(state(w)) + esc(w.title), 'add')).join('')}</div>` : desc(g.works.length ? 'All works are on the wall.' : 'Plant a seed to get started.')}
 </main>`
}
function reorder(a, b) {
  if (a < 0 || b < 0 || b >= draft.length) return
  const [id] = draft.splice(a, 1)
  chosen = id
  draft.splice(b, 0, id)
  render('choose:' + id)
}
function plantForm() {
  if (g.works.length >= 12 || count(g) >= 72)
    return modal(
      'Gallery full',
      desc('Export the gallery, then remove a work or path to make space.') +
        btn('collection', 'Manage collection'),
    )
  const n = Math.max(0, ...g.works.map((w) => w.id)) + 1
  modal(
    'Plant a seed',
    desc('A seed sets the starting geometry. Lend it and advance time to change the print.') +
      `<form id="plant"><fieldset><legend>Collection</legend><div class="choices">${collections
        .map((name, i) => {
          const example = __SAMPLE__[i][0][0].state
          return `<label><input type="radio" name="series" value="${i}" ${i ? '' : 'checked'}>${img(example)}<span>${name}</span></label>`
        })
        .join('')}</div></fieldset>
 <label>Title<input name="title" maxlength="40" required value="Study ${pad(n)}"></label>
 <label>Seed · 1 to 999999<span class="input-row"><input type="number" name="seed" value="${1 + Math.floor(Math.random() * 999999)}" required min="1" max="999999">${round('random', 'Random seed', 'dice')}</span></label>
 ${desc('Starts at Home Studio in year 0, owned by Studio A. Saved in this browser.')}
 <div id="preview" aria-live="polite"></div>
 ${buttons(cancelButton(), btn('preview', 'Preview', 'gallery'), '<button class="dark">' + icon('sprout') + 'Plant seed</button>')}</form>`,
  )
}
function details(w = work()) {
  selected = w.id
  const s = state(w)
  modal(
    w.title,
    `${tag(collections[s.series] + ' / Path ' + (w.active + 1))}
 ${img(s)}${desc(art(s).alt)}${traits(s)}
 ${buttons(btn('history:' + w.id, 'Provenance', 'branch'), btn('paths:' + w.id, 'Paths', 'rewind'), btn('edit:' + w.id, 'Edit', 'edit'))}
 ${w.id === g.focus && screen === 'gallery' ? buttons(btn('lend', 'Lend or return', 'lend'), btn('time', 'Advance time', 'advance'), btn('transfer', 'Transfer', 'transfer')) : buttons(btn('hang:' + w.id, 'Show on wall', 'gallery', 'dark'))}
 ${rules}
 ${buttons(btn('svg:' + w.id, 'Save SVG', 'download'), btn('card:' + w.id, 'Print wall card', 'print'))}`,
  )
}
function edit(w) {
  selected = w.id
  modal(
    'Edit work',
    `<form id="rename"><label>Title<input name="title" value="${esc(w.title)}" maxlength="40" required></label>
 ${buttons(cancelButton(), '<button class="dark">Save title</button>')}</form>` +
      btn('remove', 'Remove work', 'trash', 'danger'),
  )
}
function action(type) {
  const w = work(),
    s = state(w)
  if (current(w).length >= 32 || count(g) >= 72)
    return modal(
      'History full',
      desc(
        'Paths have up to 32 steps. Each gallery has up to 72 across all paths. Export a copy before removing any history.',
      ) + btn('paths:' + w.id, 'Manage paths'),
    )
  const clock = type === 'time',
    loan = type === 'lend',
    list = loan ? venues : owners,
    idx = loan ? s.venue : s.owner
  const max = Math.min(25, 200 - s.age)
  if (clock && !max)
    return modal(
      'Year 200 reached',
      desc('Rewind to a younger state to explore a different path.') + btn('rewind', 'Rewind', 'rewind'),
    )
  modal(
    clock ? 'Advance time' : loan ? 'Exhibition loan' : 'Transfer ownership',
    `<div class="strip">${img(s)}<div><h3>${esc(w.title)}</h3>${desc('Year ' + s.age + ' · ' + venues[s.venue])}${tag('Owned by ' + owners[s.owner])}</div></div>
 <form id="act" data-action="${type}">
 ${
   clock
     ? `<label>Simulated years · 1–${max}<input type="number" min="1" max="${max}" name="value" required value="${Math.min(10, max)}"></label>
 <div class="actions">${[1, 5, 10, 25]
   .filter((n) => n <= max)
   .map((n) => btn('years:' + n, '+' + n))
   .join('')}</div>
 <p id="forecast"></p>${desc('One step changes only this work. Duration and step count both shape the print.')}`
     : `<fieldset><legend>${loan ? 'Choose the next venue' : 'Choose a new owner'}</legend>${list.map((name, i) => (i === idx ? '' : `<label class="option"><input required type="radio" name="value" value="${i}" ${i === (idx ? 0 : 1) ? 'checked' : ''}><b>${name}</b><span>${loan ? (i ? 1 + 2 * i + ' light / year' : 'Return · 1 / year') : '0x…110' + i}</span></label>`)).join('')}</fieldset>
 ${loan ? desc('Ownership stays with ' + owners[s.owner] + '. Advance time to collect light at the new venue.') : desc('The new owner controls later edits. The venue stays the same.')}
 ${!loan ? `<label>Acting as<select name="actor">${owners.map((a, i) => `<option value="${i}" ${idx === i ? 'selected' : ''}>${a}</option>`).join('')}</select></label>` : ''}`
 }
 ${buttons(cancelButton(), '<button class="dark">' + (clock ? 'Advance time' : loan ? 'Confirm venue' : 'Transfer work') + '</button>')}</form>`,
  )
  if (clock) forecast()
}
function forecast() {
  const s = state(),
    n = Number($('#act').elements.value.value)
  $('#forecast').textContent =
    n > 0 && Number.isInteger(n) && n <= 25 && s.age + n <= 200
      ? `Projected year ${s.age + n} · ${s.light} + ${n * (1 + s.venue * 2)} light units`
      : 'Choose a whole number in range.'
}
function paths(w = work(), step = current(w).length - 1) {
  selected = w.id
  const history = trail(w),
    s = history[step].state
  formState = step
  modal(
    'Rewind & branch',
    `<div class="forkhead"><div>${tag('Path ' + (w.active + 1) + ' / ' + w.paths.length)}<h3>${esc(w.title)}</h3></div>
 ${btn('history:' + w.id, 'Receipts', 'branch')}</div>
 <div class="fork">
 <div>${img(s)}${desc('Year ' + s.age + ' · ' + venues[s.venue] + ' · ' + owners[s.owner])}</div>
 <div class="time-list">${current(w)
   .map((a, i) =>
     btn('step:' + i, `<small>${pad(i + 1)}</small>${stepName(a)}`, '', '', `aria-pressed="${step === i}"`),
   )
   .join('')}</div>
 </div>
 ${desc(history.length === 1 ? 'This path is at planting. Lend the work or advance time to build a history.' : 'Choose a step, then branch to keep both histories. Future changes apply only to the new path.')}
 ${history.length > 1 ? buttons(btn('branch', 'Branch from step ' + (step + 1), 'branch', 'dark', w.paths.length >= 4 ? 'disabled' : '')) : ''}
 ${w.paths.length >= 4 ? desc('Four paths saved. Remove an inactive path to make room.') : ''}
 <div class="line"><h4>Compare paths</h4>${w.paths.length > 1 || history.length > 1 ? btn('compare', 'Compare prints', 'transfer') : ''}</div>
 <div class="compare">${w.paths
   .map((p, i) => {
     const t = trail(w, i).at(-1).state
     return `<section>${img(t)}<b>Path ${i + 1} · Year ${t.age}</b>${desc(owners[t.owner] + ' · ' + venues[t.venue] + '<br>' + t.light + ' light · ' + t.drift + ' drift')}
 ${w.active === i ? tag('Current') : buttons(btn('switch:' + i, 'Switch'), round('drop:' + i, 'Remove path ' + (i + 1), 'trash'))}</section>`
   })
   .join('')}</div>`,
    'wide',
  )
  dialog.querySelector('.time-list [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
}
function history(w = work()) {
  modal(
    'Provenance',
    evidence(w, w.active, trail(w)) +
      rules +
      buttons(btn('paths:' + w.id, 'Compare paths', 'branch'), btn('export', 'Export', 'download')),
  )
}
function menu() {
  modal(
    'Gallery menu',
    `${tag(locked ? 'Session only · save protected' : 'Saved locally · ' + bulk())}
 <div class="list">
 ${btn('help', 'How it works', 'book')}
 ${btn('export', 'Export gallery', 'download')}
 ${btn('import', 'Import gallery', 'upload')}
 <a class="button" href="viewer.html" target="_blank" rel="noopener">${icon('branch')}Provenance viewer ${icon('up', 15)}</a>
 ${btn('print', 'Print wall cards', 'print', '', g.wall.length ? '' : 'disabled')}
 ${btn('sample', 'Load sample', 'collection')}
 ${btn('backup', 'Restore previous save', 'rewind')}
 ${btn('reset', 'Reset gallery', 'reset', 'danger')}
 </div>`,
  )
}
function fileDialog() {
  modal(
    'Export gallery',
    desc(
      'Save all works, paths, drawing fingerprints and your wall plan. Keep the JSON with the offline viewer to replay it without the gallery server.',
    ) +
      `<div class="list">${btn('json', 'Download JSON', 'download')}
 <a class="button" download="Living-Gallery-Viewer.html" href="viewer.html">${icon('branch')}Download offline viewer</a>
 ${work() ? btn('svg:' + work().id, 'Save current artwork as SVG', 'gallery') : ''}</div>`,
  )
}
function printCards(works) {
  $('#print').innerHTML = works
    .map((w) => {
      const s = state(w)
      return `<article>${logo} ${tag('Living Gallery / ' + pad(w.id))}<div class="line"><div><h2>${esc(w.title)}</h2>${collections[s.series]} · Year ${s.age}<br>Generative SVG · Seed ${s.seed}</div>${img(s)}</div>
 <p>${esc(art(s).alt)}</p>
 <div class="foot">${owners[s.owner]} / ${venues[s.venue]} · Path ${w.active + 1} · ${s.light} light · ${s.drift} drift</div></article>`
    })
    .join('')
  close()
  Promise.all([...document.querySelectorAll('#print img')].map((i) => i.decode()))
    .then(() => window.print())
    .catch(fail)
}
function ask(title, text, cmd, label) {
  modal(title, desc(text) + footer(cmd, label, 'dark'))
}
function changeWall(next) {
  next.focus = next.wall.includes(next.focus) ? next.focus : (next.wall[0] ?? 0)
}
function importPrompt(data) {
  formState = data
  const { gallery } = data
  ask(
    'Replace this gallery?',
    `${gallery.works.length} works · ${count(gallery)} steps. ${data.proofs ? 'Saved fingerprints will be compared.' : 'This file has no drawing fingerprints. Only contract replay is available.'} This replaces the current gallery after replay.${locked ? ' The protected original will stay in storage. Export this session manually.' : ''}`,
    'apply-import',
    'Replay & replace',
  )
}
async function command(cmd, arg) {
  const n = Number(arg),
    w = work()
  if (busy && cmd !== 'close') return
  switch (cmd) {
    case 'close':
      return close()
    case 'menu':
      return menu()
    case 'help':
      return modal(
        'How it works',
        `<h3>Follow a seed for a decade</h3><ol><li>Plant a seed. Pick a collection, title and number.</li><li>Lend it to the Glasshouse. Advance time by ten years.</li><li>Rewind to planting. Branch, choose Sun Court and repeat. Compare the paths in Rewind.</li></ol>
 ${desc('Select the wall label to transfer ownership, print a card or save a drawing. Open Provenance to inspect contract history.')}
 ${desc('Use ← and → to browse, Esc to exit focus or tour. This quiet tour waits for you. This browser stores one gallery per origin. Use a separate browser profile for another visitor.')}
 ${rules}${buttons(plant(), btn('sample', 'Load sample'))}`,
      )
    case 'gallery':
    case 'collection':
    case 'wall':
      return navigate(cmd, cmd)
    case 'light':
      patch((x) => (x.lighting = (x.lighting + 1) % 3))
      render()
      return toast(lights[g.lighting])
    case 'pick':
      return move(n)
    case 'next':
    case 'prev':
      return move(g.wall[(g.wall.indexOf(w.id) + (cmd === 'prev' ? -1 : 1) + g.wall.length) % g.wall.length])
    case 'zoom':
      zoom = !zoom
      tour = false
      return render(zoom ? 'exit' : 'zoom')
    case 'tour':
      tour = true
      zoom = false
      if (w.id !== g.wall[0]) patch((x) => (x.focus = x.wall[0]))
      render('exit')
      return
    case 'exit':
      zoom = tour = false
      return render('tour')
    case 'details':
      return details()
    case 'see':
      return details(find(n))
    case 'edit':
      return edit(find(n))
    case 'remove':
      return ask(
        'Remove this work?',
        'All its paths will leave the collection. Export a copy first if you want to keep it.',
        'erase',
        'Remove work',
      )
    case 'erase': {
      const x = structuredClone(g),
        r = rows.slice()
      x.works.splice(index(selected), 1)
      r.splice(index(selected), 1)
      x.wall = x.wall.filter((id) => id !== selected)
      changeWall(x)
      persist(x, r)
      return navigate(screen)
    }
    case 'hang':
      patch((x) => {
        if (!x.wall.includes(n)) x.wall.push(n)
        x.focus = n
      })
      return navigate()
    case 'choose':
      chosen = n
      return render()
    case 'earlier':
    case 'later':
      return reorder(draft.indexOf(chosen), draft.indexOf(chosen) + (cmd === 'earlier' ? -1 : 1))
    case 'unhang':
      draft = draft.filter((id) => id !== chosen)
      chosen = draft[0]
      return render()
    case 'add':
      draft.push(n)
      chosen = n
      return render('choose:' + n)
    case 'commit-wall':
      patch((x) => {
        x.wall = draft
        changeWall(x)
      })
      navigate()
      return toast('Wall saved')
    case 'preview':
      return preview()
    case 'random': {
      const again = !!$('#preview img')
      resetPreview()
      $('#plant').elements.seed.value = Math.floor(Math.random() * 999999) + 1
      if (again) return preview()
      return
    }
    case 'plant':
      return plantForm()
    case 'lend':
    case 'time':
    case 'transfer':
      return action(cmd)
    case 'years':
      $('#act').elements.value.value = n
      return forecast()
    case 'history':
      return history(find(n) || w)
    case 'rewind':
      return paths()
    case 'paths':
      return paths(find(n))
    case 'compare':
      return compare(find(selected))
    case 'step':
      return paths(find(selected), n)
    case 'branch': {
      const x = structuredClone(g),
        target = x.works[index(selected)]
      target.paths.push(current(target).slice(0, formState + 1))
      target.active = target.paths.length - 1
      if (!x.wall.includes(selected)) x.wall.push(selected)
      x.focus = selected
      return apply(x, 'Path ' + (target.active + 1) + ' created · Original preserved')
    }
    case 'switch':
      patch((x) => (x.works[index(selected)].active = n))
      close()
      render()
      return toast('Now on path ' + (n + 1))
    case 'drop':
      return ask(
        'Remove path ' + (n + 1) + '?',
        'This removes that branch and all its steps.',
        'drop-confirm:' + n,
        'Remove path',
      )
    case 'drop-confirm': {
      const x = structuredClone(g),
        r = structuredClone(rows),
        i = index(selected),
        target = x.works[i]
      target.paths.splice(n, 1)
      r[i].splice(n, 1)
      if (target.active > n) target.active--
      persist(x, r)
      render()
      return paths(find(selected))
    }
    case 'print':
      return printCards(g.wall.map(find))
    case 'card':
      return printCards([find(n)])
    case 'export':
      return fileDialog()
    case 'svg':
      return save('print-' + n + '.svg', art(state(find(n))).svg, 'image/svg+xml')
    case 'json':
      return save('living-gallery.json', JSON.stringify(record(g, rows), null, 2))
    case 'import':
      return modal(
        'Import gallery',
        desc(
          'Select a local JSON file up to 64 KiB. Review it before replacing this gallery. Up to 12 works, 4 paths each and 72 total steps.',
        ) + file(),
      )
    case 'apply-import':
      return apply(formState.gallery, 'Imported · Replay complete', formState.proofs, true)
    case 'raw':
      return save('recovery.json', raw)
    case 'backup': {
      const b = localStorage.getItem(KEY + '.backup')
      if (!b) throw Error('No previous save in this browser. Import an exported JSON file to recover.')
      return importPrompt(parse(b))
    }
    case 'sample':
      return ask(
        'Load the sample?',
        'Replace this gallery with six works. Export first to keep a permanent copy.',
        'load',
        'Load sample',
      )
    case 'load':
      persist(sample(), __SAMPLE__)
      return navigate()
    case 'reset':
      return ask(
        'Reset this browser?',
        'Clear the gallery and its backup from local storage. Export first if you want to keep your work.',
        'clear',
        'Reset gallery',
      )
    case 'clear': {
      if (localStorage.getItem(KEY) !== raw)
        throw Error('Gallery changed in another tab. Reload before resetting.')
      localStorage.removeItem(KEY + '.backup')
      localStorage.removeItem(KEY)
      raw = null
      persist(empty(), [], true)
      return navigate()
    }
  }
}
async function submit(form) {
  const data = new FormData(form),
    next = structuredClone(g)
  const get = (k) => Number(data.get(k))
  if (form.id === 'rename') {
    next.works[index(selected)].title = data.get('title').trim()
    persist(next)
    close()
    return render()
  }
  if (form.id === 'plant') {
    let id = 1
    while (find(id)) id++
    next.works.push(piece(id, data.get('title').trim(), [[0, get('seed'), 0, get('series')]]))
    next.focus = id
    next.wall.push(id)
    return apply(next, 'Seed planted · Try a loan, then advance time')
  }
  const t = form.dataset.action
  const op = { lend: 1, time: 2, transfer: 3 }[t]
  const s = state()
  current(next.works[index(g.focus)]).push([op, get('value'), op === 3 ? get('actor') : s.owner])
  return apply(
    next,
    op === 1
      ? 'Venue changed · Advance time to collect light'
      : op === 2
        ? 'Year ' + (s.age + get('value')) + ' · New traits recorded'
        : 'Ownership transferred',
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (b && !b.disabled) command(...b.dataset.do.split(':')).catch(fail)
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (!busy && !previewing) submit(e.target).catch(fail)
})
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
dialog.addEventListener('input', (e) => {
  if (e.target.matches('#plant [name=seed],#plant [name=series]')) resetPreview()
  if (e.target.type === 'number' && $('#forecast')) forecast()
  if (e.target.id === 'reveal') $('#split').style.setProperty('--cut', e.target.value + '%')
})
dialog.addEventListener('change', async (e) => {
  if (e.target.id !== 'file') return
  try {
    const text = await readFile(e.target.files[0])
    if (e.target.isConnected) importPrompt(parse(text))
  } catch (e) {
    fail(e)
  }
})
document.addEventListener('keydown', (e) => {
  if (dialog.open || screen !== 'gallery' || !g.wall.length || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape' && (tour || zoom)) command('exit')
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    command(e.key === 'ArrowLeft' ? 'prev' : 'next')
  }
})
root.addEventListener('dragstart', (e) => {
  const b = e.target.closest('[data-slot]')
  if (b) e.dataTransfer.setData('text/plain', b.dataset.slot)
})
root.addEventListener('dragover', (e) => {
  if (e.target.closest('[data-slot]')) e.preventDefault()
})
root.addEventListener('drop', (e) => {
  const b = e.target.closest('[data-slot]')
  if (!b) return
  e.preventDefault()
  reorder(draft.indexOf(Number(e.dataTransfer.getData('text/plain'))), draft.indexOf(Number(b.dataset.slot)))
})
boot()
