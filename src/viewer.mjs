import { parse, count } from './model.mjs'
import { run, cancel } from './run.mjs'
import { logo } from './icons.mjs'
import { $, file, btn, readFile, evidence, rules, tag, desc, esc } from './ui.mjs'
document.body.innerHTML = `<main class="page"><div class="brand">${logo} Living Gallery</div>
<h1>Provenance viewer</h1>
${desc('Open a gallery JSON file up to 64 KiB. This standalone viewer replays every path in a fresh local Tevm client. It does not read or write the gallery in your browser.')}
${file()}<div id="report" role="status"></div>${rules}<div id="paths"></div></main>`
$('#file').onchange = async (e) => {
  const input = e.target
  const report = $('#report')
  if (!input.files[0]) return
  input.disabled = true
  $('#paths').replaceChildren()
  try {
    const data = parse(await readFile(input.files[0]))
    const g = data.gallery
    report.innerHTML = `<progress max="${Math.max(1, count(g))}" value="0"></progress>${btn('cancel', 'Cancel')}`
    $('button').onclick = cancel
    const rows = await run(data, (n) => ($('progress').value = n), true)
    report.textContent = `${g.works.length} works · ${count(g)} successful writes. ${data.proofs ? 'All saved fingerprints match.' : 'No fingerprints in file. Replay only.'}`
    const paths = g.works.flatMap((w, i) => w.paths.map((_, p) => ({ w, p, result: rows[i][p] })))
    if (paths.length) {
      $('#paths').innerHTML =
        `<label>Inspect a path<select>${paths.map(({ w, p }, i) => `<option value="${i}">${esc(w.title)} · Path ${p + 1}${p === w.active ? ' (current)' : ''}</option>`).join('')}</select></label><section></section>`
      const inspect = () => {
        const { w, p, result } = paths[Number($('select').value)]
        $('section').innerHTML = evidence(w, p, result)
      }
      $('select').onchange = inspect
      inspect()
    }
  } catch (e) {
    report.textContent = e.message
  } finally {
    input.value = ''
    input.disabled = false
  }
}
