import { startStory } from './story.mjs'
import { profile, defaultBpm, peak } from './heartbeat.mjs'
import { pulsePanel } from './pulse-ui.mjs'
import { studies } from './studies.mjs'
import { makeCuff } from './pressure-ui.mjs'
import { num } from './pressure.mjs'
import { buildViewer } from './viewer.mjs'
import { simulate, options } from './model.mjs'
import { wasteTrace } from './svg.mjs'
const $ = (i) => document.getElementById(i)
const key =
  'nephron-lab-settings-1' + (new URLSearchParams(location.search).has('inspect') ? '-test' : '')
let old = {},
  prior = 'body'
try {
  old = JSON.parse(localStorage.getItem(key)) || {}
  prior = sessionStorage.getItem('labView') || 'body'
} catch {}
let s = simulate(old),
  view,
  showing = 'body',
  next = 'implant'
const filterKey =
  '<span class="routeLine"><u class="water">Water</u>, <u class="salts">salts</u> and <u class="waste">small waste molecules</u> can cross the silicon membrane, while <u class="blood">blood cells</u> and most <u class="blood">large proteins</u> stay in the blood channel.</span>'
const cellKey =
  '<span class="routeLine">In this model, living kidney cells return <u class="water">water</u> and <u class="salts">salts</u> to the blood while <u class="waste">filtered waste</u> and the <u class="water">remaining water</u> drain into the bladder.</span>'
const lessons = {
  body: [
    'Where does the implant connect?',
    'A pelvic artery supplies blood. A vein carries it back. A separate tube takes leftover fluid to the bladder.',
    'implant',
    'Open implant',
  ],
  vessels: [
    'Who provides the pumping power?',
    'The left ventricle pushes blood into the arteries. Their elastic walls recoil between beats, so the implant still receives blood when the aortic valve shuts.',
    'implant',
    'Trace the blood',
  ],
  kidney: [
    'What does a kidney do in two steps?',
    'Tiny filters separate fluid from blood. Tubules reclaim much of the water and useful substances. The implant borrows this division of work.',
    'implant',
    'Compare implant',
  ],
  cortex: [
    'Cortex · the outer layer',
    'The cortex contains the tiny clusters of blood vessels where filtration begins. Compare them with the implant’s silicon membrane.',
    'filter',
    'Compare filter',
  ],
  medulla: [
    'Medulla · the inner pyramids',
    'Long tubules and collecting ducts pass through these pyramids and help concentrate urine. The implant reproduces only part of this work.',
    'cells',
    'Compare cells',
  ],
  pelvis: [
    'Renal pelvis · a funnel',
    'The pale branches collect urine from the pyramids and join the tube to the bladder. The implant has its own separate outlet.',
    'bladder',
    'See bladder',
  ],
  ureter: [
    'Ureter · a route for urine',
    'Each natural kidney drains through its own ureter. The implant concept adds a separate tube to carry fluid into the bladder.',
    'bladder',
    'See bladder',
  ],
  bladder: [
    'Three paths to one bladder',
    'The two native ureters connect from above. The amber tube is an extra outlet from the implant. The model counts only its output.',
    'implant',
    'Open implant',
  ],
  drain: [
    'Where does the fluid go?',
    'The bladder stores urine. It is separate from the filter and from the cells that return water to the blood.',
    'implant',
    'Open implant',
  ],
  outlet: [
    'Drain to bladder',
    'The amber tube carries leftover fluid and the dissolved waste that crossed the filter. It empties into the bladder.',
    'bladder',
    'Follow drain',
  ],
  vein: [
    'Blood return to the vein',
    'The blue tube takes blood back into circulation. Gold specks disappear at the edge of the case. That waste continues circulating in the blood.',
    'body',
    'See connection',
  ],
  implant: [
    'Two jobs inside one case',
    'Inside the case, gold specks show waste. Watch some turn down through the filter. The rest continue toward the blue return line.',
    'filter',
    'Inspect filter',
  ],
  inlet: [
    'Blood takes a different path from fluid',
    'Each squeeze sends a pulse into the blood channel. Arteries keep blood moving between beats. Use Peak and Low to compare the two speeds.',
    'filter',
    'Inspect filter',
  ],
  filter: ['What can cross the silicon membrane?', filterKey, 'cells', 'See recovery'],
  silicon: ['What passes through the membrane?', filterKey, 'cells', 'Next stage'],
  cells: ['Why add living cells?', cellKey, 'body', 'Back to body'],
  tubules: ['What do the tubule cells send back?', cellKey, 'body', 'Back to body'],
}
function note(k) {
  const l = lessons[k]
  if (!l) return
  $('calltitle').textContent = l[0]
  if (l[1] === filterKey || l[1] === cellKey) $('callbody').innerHTML = l[1]
  else $('callbody').textContent = l[1]
  research.cueFor(k)
  next = l[2]
  $('next').textContent = l[3]
  if (k === 'outlet' && showing === 'bladder') {
    next = 'implant'
    $('next').textContent = 'Open implant'
  }
}
function announce(k) {
  showing = k
  note(k)
  document
    .querySelectorAll('[data-view]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === k))
  $('hint').textContent =
    k === 'body'
      ? 'Drag to rotate · Scroll in to explore'
      : k === 'implant'
        ? 'Select the filter or cells'
        : 'Drag to rotate · Use − to step out'
  try {
    sessionStorage.setItem('labView', k)
  } catch {}
}
function fallback() {
  $('anatomy').hidden = true
  $('fallback').hidden = false
  $('fallback').innerHTML =
    '<p style="padding:24px">3D graphics are unavailable here. Select a view to explore how the parts work.</p>'
}
function go(k) {
  if (view) view.go(k)
  else announce(k)
}
function setPaused(v) {
  view?.pause(v)
  $('pause').setAttribute(
    'aria-label',
    v ? 'Resume heartbeat and flow' : 'Pause heartbeat and flow',
  )
  $('pause').innerHTML =
    '<svg viewBox="0 0 18 18">' +
    (v
      ? '<path d="M5 3L15 9L5 15Z" fill="currentColor"/>'
      : '<path d="M6 4V14M12 4V14" stroke-width="3.2"/>') +
    '</svg>'
}
function trace() {
  wasteTrace($('trace'), s)
}
const presets = { base: {}, low: { share: .5 }, dry: { recover: 65 } }
const mechanisms = {
  pressure: 'Mean inlet minus outlet pressure, with the baseline pulse shape',
  share: 'Pressure across the filter, surface area and permeability',
  recover: 'Salt and water transport by living kidney cells',
}
for (let [i, [a, b, c]] of Object.entries(options)) {
  $('sliders').insertAdjacentHTML(
    'beforeend',
    '<label class="row" for="' +
      i +
      '"><span>' +
      {
        pressure: 'Mean pressure drop',
        share: 'Share filtered per pass',
        recover: 'Water reclaimed',
      }[i] +
      '</span><output for="' +
      i +
      '" id="o' +
      i +
      '"></output></label><span class="mechanism" id="why' +
      i +
      '">' +
      mechanisms[i] +
      '</span><input type="range" aria-describedby="why' +
      i +
      '" min="' +
      a +
      '" max="' +
      b +
      '" step="' +
      c +
      '" id="' +
      i +
      '">',
  )
  if (i === 'pressure')
    $('sliders').insertAdjacentHTML(
      'beforeend',
      '<div class="flowout"><span>Mean flow <b id="flow"></b></span><span>Mean speed <b id="speed"></b></span></div>',
    )
}
const pg = document.createElement('div')
pg.id = 'pressure-group'
const nodes = [$('opressure').parentElement, $('whypressure'), $('pressure')]
nodes[0].before(pg)
pg.append(...nodes)
let rawDrop = s.pressure
const cuff = makeCuff(
  () => render({ ...s, pressure: rawDrop }),
  old.mode ? old.mode === 'cuff' : s.pressure === 80,
)
let heartRate = defaultBpm
const heartbeat = pulsePanel({
  pause: setPaused,
  seek: (t) => view?.seek(t),
  changeRate: (r) => {
    heartRate = r
    render(s)
  },
  changeSpeed: (r) => view?.playRate(r),
})
function render(t) {
  s = simulate(t, 24, cuff.value)
  s.pulse = profile(s, cuff.value, heartRate)
  heartbeat.setup(s.pulse)
  view?.set(s)
  if (!cuff.active) rawDrop = s.pressure
  const save = { mode: cuff.active ? 'cuff' : 'drop' }
  for (let [k, [min, max]] of Object.entries(options)) {
    const display = k === 'pressure' ? rawDrop : s[k]
    save[k] = display
    $(k).value = display
    $('o' + k).textContent = display + (k === 'pressure' ? ' mmHg' : '%')
    $(k).setAttribute('aria-valuetext', $('o' + k).textContent)
    $(k).style.setProperty('--pct', ((display - min) * 100) / (max - min) + '%')
  }
  document.querySelectorAll('[data-try]').forEach((b) => {
    let ex = simulate(presets[b.dataset.try])
    b.setAttribute(
      'aria-pressed',
      heartRate === defaultBpm &&
        Object.keys(options).every((k) => s[k] === ex[k]) &&
        (!cuff.active || (cuff.value.sys === 115 && cuff.value.dia === 70)),
    )
  })
  $('flow').textContent = num(s.flow) + ' mL/min'
  $('speed').textContent = +s.speed.toFixed(3) + '×'
  $('split').classList.toggle('still', s.flow === 0)
  $('captured').textContent = s.share + '%'
  $('retained').textContent = 100 - s.share + '%'
  $('split').setAttribute(
    'aria-label',
    s.share * 4 +
      ' of 400 waste portions cross the filter per pass. ' +
      (400 - s.share * 4) +
      ' stay in the blood.',
  )
  if (s.flow === 0)
    $('split').setAttribute(
      'aria-label',
      'No blood flow or filtration at zero pressure difference.',
    )
  $('fil').textContent = +s.filtered.toFixed(3)
  $('liters').textContent = s.liters.toFixed(2)
  $('waste').textContent = s.waste.toFixed(3) + '× start'
  $('balanceNote').textContent =
    s.filtered === 0
      ? 'No fluid crosses the filter in this example.'
      : 'Each minute, the cells return ' + +s.returned.toFixed(3) + ' mL of water to the blood.'
  trace()
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {}
}
$('sliders').oninput = (e) => render({ ...s, [e.target.id]: e.target.valueAsNumber })
for (let b of document.querySelectorAll('[data-view]')) b.onclick = () => go(b.dataset.view)
for (let b of document.querySelectorAll('[data-try]'))
  b.onclick = () => {
    cuff.reset()
    heartRate = defaultBpm
    rawDrop = 80
    render(presets[b.dataset.try])
  }
$('reset').onclick = () => {
  cuff.reset(true)
  rawDrop = 80
  heartRate = defaultBpm
  render({})
  heartbeat.reset()
  view?.seek(peak)
  go('body')
}
$('next').onclick = () => go(next)
$('center').onclick = () => view?.recenter()
$('pause').onclick = () => setPaused(view?.isPlaying())
$('closer').onclick = () => view?.zoom(-1)
$('out').onclick = () => view?.zoom(1)
const research = studies((part, question) => {
  go(part)
  if (question === 'routes') note('inlet')
})
startStory()
new ResizeObserver(trace).observe($('trace'))
render(s)
try {
  view = buildViewer($('scene'), s, announce, note, fallback, heartbeat.draw)
  if (view) {
    if (Object.hasOwn(lessons, prior)) view.go(prior, true)
    setPaused(!view.isPlaying())
  }
} catch (e) {
  console.error(e)
  fallback()
}
