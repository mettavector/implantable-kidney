import { lineFor } from './pulse-ui.mjs'
import { peak as highPhase } from './heartbeat.mjs'
import {
  reference,
  steps,
  num,
  atSD,
  zScore,
  reading,
  returnPressure,
  allowed,
} from './pressure.mjs'
const $ = (id) => document.getElementById(id)
const examples = { baseline: [115, 70], elevated: [120, 78], familiar: [120, 80] }
const zLabel = (n) => (n === 0 ? 'Mean' : (n < 0 ? '−' : '+') + Math.abs(n) + ' SD')
const signed = (x) =>
  Math.abs(x) < .005 ? 'At mean' : (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2) + ' SD'
function slider(key) {
  const r = reference[key]
  const stops = steps
    .map(
      (n) =>
        '<button type="button" data-bind="' +
        key +
        '" data-z="' +
        n +
        '" aria-label="' +
        r.name +
        ' ' +
        zLabel(n) +
        ', ' +
        atSD(key, n) +
        ' mmHg"><span>' +
        zLabel(n) +
        '</span><b>' +
        atSD(key, n) +
        '</b></button>',
    )
    .join('')
  return (
    '<div class="statRange"><label for="' +
    key +
    '" class="row"><span>' +
    r.name +
    ' <small>· ' +
    r.hint +
    '</small></span><output id="o' +
    key +
    '" for="' +
    key +
    '"></output></label><input id="' +
    key +
    '" type="range" min="' +
    r.min +
    '" max="' +
    r.max +
    '" step="0.1" aria-describedby="ref-caption"><div class="sdSteps" role="group" aria-label="' +
    r.name +
    ' sample reference">' +
    stops +
    '</div></div>'
  )
}
export function makeCuff(onChange, initial) {
  let sys = reference.sys.start,
    dia = reference.dia.start
  // Cuff examples stay in this tab's memory. Never persist entered readings.
  let active = initial
  $('pressure-group').insertAdjacentHTML(
    'beforebegin',
    `
 <div class="pMode" role="group" aria-label="Choose a way to set pressure">
 <button id="cuff-mode" type="button" aria-controls="cuff">Cuff example</button>
 <button id="drop-mode" type="button" aria-controls="pressure-group">Pressure drop</button></div>
 <div id="cuff">
 <div class="bphead"><div><div class="bpvalue"><span id="pair">115/70</span> mmHg</div><div id="category" aria-live="polite">Normal range</div></div>
 <svg viewBox="0 0 124 58" width="124" height="58" role="img" aria-label="Illustration of arterial pressure rising and falling over a heartbeat"><path id="waveFill" fill="#e6f3ee"/><path id="wave" fill="none" stroke-width="2" stroke="#287766" stroke-linecap="round"/><path id="avgline" fill="none" stroke-dasharray="3 3" stroke="#618e84"/><circle id="peak" r="3" fill="#176e59"/><circle id="trough" r="3" fill="#176e59"/><circle id="pressureCursor" r="4" fill="#e16a48" stroke="#fff" stroke-width="1.4"/></svg></div>
 <div class="pairs" role="group" aria-label="Adult example readings in mmHg">${Object.entries(
   examples,
 )
   .map(([k, v]) => '<button data-pair="' + k + '">' + v.join('/') + '</button>')
   .join('')}</div>
 <button type="button" id="tunePressure" aria-expanded="false" aria-controls="pressureTuning rateArea"><span>Pressure &amp; heart rate</span><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4L6 8L10 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>
 <div id="pressureTuning" hidden>
 ${slider('sys')}${slider('dia')}
 <p id="ref-caption">Each SD is one standard deviation from the mean in a <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7803033/" target="_blank" rel="noopener">survey of 4,730 U.S. adults</a>.</p>
 <div id="math" class="bpCalc"></div>
 <details id="howBP"><summary>How does blood pressure affect implant flow?</summary>
 <p>In 120/80, the top number is the pressure as the heart squeezes. The bottom number is the pressure between beats. Raise either number and watch the mean flow increase.</p>
 <p>The model uses <a href="https://www.ncbi.nlm.nih.gov/books/NBK538226/" target="_blank" rel="noopener">estimated mean arterial pressure</a> at the inlet and assumes 5 mmHg at the outlet. A larger pressure difference drives more blood through a channel with fixed resistance. A cuff alone cannot tell us the pressures at a real implant.</p>
 <p>The SD buttons show how much survey readings varied. The survey mean describes the group. To see how <a href="https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings" target="_blank" rel="noopener">U.S. adult categories</a> work, compare 120/78 and 120/80. <a href="https://www.nhlbi.nih.gov/health/low-blood-pressure" target="_blank" rel="noopener">Low readings</a> also need context. One reading cannot establish a diagnosis.</p></details></div>
 </div>`,
  )
  function draw() {
    const v = reading(sys, dia)
    $('cuff').hidden = !active
    $('pressure-group').hidden = active
    $('cuff-mode').setAttribute('aria-pressed', active)
    $('drop-mode').setAttribute('aria-pressed', !active)
    if (!active) return
    $('category').textContent = v.category
    $('pair').textContent = sys + '/' + dia
    for (let k of ['sys', 'dia']) {
      const val = v[k],
        r = reference[k],
        el = $(k)
      el.value = val
      el.style.setProperty('--pct', (100 * (val - r.min)) / (r.max - r.min) + '%')
      $('o' + k).textContent = signed(zScore(k, val))
      el.setAttribute('aria-valuetext', val + ' mmHg, ' + $('o' + k).textContent)
      for (const btn of document.querySelectorAll('[data-bind="' + k + '"]')) {
        let x = atSD(k, Number(btn.dataset.z))
        btn.setAttribute('aria-pressed', x === val)
        btn.disabled = !allowed(k, x, sys, dia)
      }
    }
    for (const b of document.querySelectorAll('[data-pair]'))
      b.setAttribute('aria-pressed', examples[b.dataset.pair].join('/') === sys + '/' + dia)
    const y = (x) => num(54 - (x - 40) * .38)
    const upper = y(sys),
      lower = y(dia),
      middle = y(v.mean),
      a = lower - upper
    const d = lineFor(
      (t) => 4 + 116 * t,
      (w) => lower - w * a,
    )
    $('wave').setAttribute('d', d)
    $('waveFill').setAttribute('d', d + ' V57 H4 Z')
    $('avgline').setAttribute('d', 'M1 ' + middle + ' H123')
    for (const [id, x, py] of [
      ['peak', 4 + 116 * highPhase, upper],
      ['trough', 120, lower],
    ]) {
      $(id).setAttribute('cx', x)
      $(id).setAttribute('cy', py)
    }
    $('math').innerHTML =
      '<b>' +
      num(v.mean) +
      '</b> mean − ' +
      returnPressure +
      ' assumed outlet ≈ <b>' +
      num(v.drop) +
      ' mmHg</b> drop'
  }
  function change() {
    draw()
    onChange()
  }
  for (let k of ['sys', 'dia']) {
    $(k).oninput = (e) => {
      e.stopPropagation()
      const val = $(k).valueAsNumber
      if (k === 'sys') sys = num(Math.max(val, dia + .1))
      else dia = num(Math.min(val, sys - .1))
      change()
    }
  }
  for (const btn of document.querySelectorAll('[data-bind]'))
    btn.onclick = () => {
      const k = btn.dataset.bind,
        val = atSD(k, Number(btn.dataset.z))
      if (!allowed(k, val, sys, dia)) return
      if (k === 'sys') sys = val
      else dia = val
      change()
    }
  for (const b of document.querySelectorAll('[data-pair]'))
    b.onclick = () => {
      ;[sys, dia] = examples[b.dataset.pair]
      change()
    }
  $('drop-mode').onclick = () => {
    if (active) {
      active = false
      change()
    }
  }
  $('cuff-mode').onclick = () => {
    if (!active) {
      active = true
      change()
    }
  }
  draw()
  return {
    get value() {
      return active ? reading(sys, dia) : null
    },
    get active() {
      return active
    },
    reset(takeCuff = active) {
      active = takeCuff
      ;[sys, dia] = examples.baseline
      draw()
    },
  }
}
