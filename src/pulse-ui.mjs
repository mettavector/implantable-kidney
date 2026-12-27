import { peak, closure, defaultBpm, readBeat, wave, mitralOpen, contraction } from './heartbeat.mjs'
import { num } from './pressure.mjs'
const $ = (id) => document.getElementById(id)
const text = (id, s) => {
  const e = $(id)
  if (e && e.textContent !== String(s)) e.textContent = s
}
const attr = (el, a, n) => {
  if (el) el.setAttribute(a, n)
}
export function lineFor(x, y) {
  const times = [...Array.from({ length: 127 }, (_, i) => i / 126), peak, closure, .375].sort(
    (a, b) => a - b,
  )
  return times
    .map((t, i) => (i ? 'L' : 'M') + x(t).toFixed(2) + ' ' + y(wave(t)).toFixed(2))
    .join(' ')
}
export function pulsePanel({ pause, seek, changeRate, changeSpeed }) {
  const panel = document.createElement('section')
  panel.id = 'beat'
  panel.setAttribute('aria-label', 'One heartbeat of modeled implant flow')
  panel.innerHTML = `
 <div class="beatHead">
 <div class="pulseTitle"><svg id="heartIcon" viewBox="0 0 26 24" width="18" height="17" aria-hidden="true"><path fill="currentColor" d="M13 23C11 20 1 14 1 7A6.2 6.2 0 0 1 13 5A6.2 6.2 0 0 1 25 7C25 14 15 20 13 23Z"/></svg>
 <span id="beatRate">72 bpm</span><span class="phaseWord" id="phaseWord">Systole</span></div>
 <div class="beatButtons"><button id="slowBeat" type="button" aria-pressed="false">¼ speed</button></div></div>
 <div class="beatBody">
 <div class="pulsePlot">
 <svg viewBox="0 0 320 66" preserveAspectRatio="none" role="img" aria-label="Modeled blood flow over one heartbeat. The dashed line marks the mean.">
 <defs><linearGradient id="pulseShade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a9f0d4" stop-opacity=".34"/><stop offset="1" stop-color="#a9f0d4" stop-opacity=".015"/></linearGradient></defs>
 <path id="beatArea" fill="url(#pulseShade)"/><path id="beatAvg" fill="none" stroke="#b4ddd0" stroke-opacity=".55" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
 <path id="beatCurve" stroke="#8cdabb" fill="none" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/>
 </svg>
 <div class="beatCursor" id="beatCursor"><i id="beatPoint"></i></div>
 <input id="scrub" min="0" max="1000" type="range" value="148" aria-label="Scrub one heartbeat. Moving this slider pauses the flow.">
 </div>
 <div class="beatValues" aria-live="off"><span class="flowNowLabel">Implant flow</span><div class="nowLine"><b id="instantFlow"></b> mL/min</div><div id="instantBP"></div></div>
 </div>
 <div class="beatFoot"><div class="endpoints"><button type="button" id="jumpHigh">Peak <b id="atPeak"></b></button><button type="button" id="jumpLow">Low <b id="atLow"></b></button></div>
 <span id="aorticLabel"></span></div>`
  const tools = document.querySelector('.tools')
  const dock = document.createElement('div')
  dock.className = 'beatDock'
  dock.innerHTML =
    '<button type="button" id="toggleBeat" aria-expanded="false" aria-controls="beat pressureTuning rateArea"><span class="dockName">Heartbeat</span><svg class="dockArrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4L6 8L10 4" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
  tools.prepend(dock)
  tools.after(panel)
  const toggle = $('toggleBeat')
  toggle.prepend($('heartIcon'))
  dock.append($('pause'))
  const tune = $('tunePressure'),
    panelSettings = $('pressureTuning')
  function showControls(open) {
    panelSettings.hidden = !open
    tune.setAttribute('aria-expanded', open)
  }
  tune.onclick = () => showControls(panelSettings.hidden)
  const pref =
    'nephron-pulse-disclosure-v1' +
    (new URLSearchParams(location.search).has('inspect') ? '-test' : '')
  function disclose(open, save = false) {
    panel.hidden = !open
    showControls(open)
    if (!open && $('howBeat')) $('howBeat').open = false
    toggle.setAttribute('aria-expanded', open)
    toggle.setAttribute('aria-label', open ? 'Hide heartbeat details' : 'Show heartbeat details')
    const label = open ? 'Collapse heartbeat' : 'Expand heartbeat'
    toggle.setAttribute('title', label)
    if (save)
      try {
        localStorage.setItem(pref, open ? 'open' : 'closed')
      } catch {}
  }
  let startedOpen = false
  try {
    startedOpen = localStorage.getItem(pref) === 'open'
  } catch {}
  disclose(startedOpen)
  toggle.onclick = () => disclose(panel.hidden, true)
  document.querySelector('.flowout').insertAdjacentHTML(
    'beforebegin',
    `
 <div class="rateArea" id="rateArea">
 <label class="row" for="bpm"><span>Heart rate</span><output id="obpm" for="bpm">72 bpm</output></label>
 <input id="bpm" min="50" max="100" step="1" type="range" value="72" aria-describedby="perBeat">
 <div class="beatCalc"><span>Through implant per beat</span><b id="perBeat"></b></div>
 <details id="howBeat"><summary>How do the heart valves work?</summary>
 <p>The left ventricle squeezes during systole. The mitral valve shuts and the aortic valve opens once pressure inside the ventricle exceeds pressure in the aorta.</p>
 <figure class="valveDiagram">
 <svg viewBox="0 0 300 126" role="img" aria-label="Schematic with blood entering the left ventricle through the mitral valve and leaving through the aortic valve. The gates open at different times.">
 <path d="M6 60H294" fill="none" stroke="#b45548" stroke-width="36" stroke-linecap="round"/><path d="M5 60H295" fill="none" stroke="#f8ded1" stroke-width="28"/>
 <path id="leftChamber" stroke="#b45548" stroke-width="9" fill="#f8ded1" stroke-linejoin="round" stroke-linecap="round"/>
 <path id="fillArrow" d="M14 60H107M96 51L108 60L96 69" stroke="#9e4035" fill="none" stroke-linecap="round" stroke-width="3"/>
 <path id="pumpArrow" d="M183 60H279M268 51L280 60L268 69" stroke="#9e4035" fill="none" stroke-linecap="round" stroke-width="3"/>
 <g fill="none" stroke="#295c58" stroke-linecap="round" stroke-width="4.5"><path id="mitralGate"/><path id="aorticGate"/></g>
 <g font-size="13" fill="#244f47" text-anchor="middle"><text x="51" y="17">Mitral</text><text x="246" y="17">Aortic</text><text x="51" y="101" id="mitralState"></text><text x="246" y="101" id="aorticState"></text><text x="150" y="121">Left ventricle</text></g>
 </svg><figcaption id="valveStage"></figcaption></figure>
 <p>During diastole the aortic valve closes. The arteries recoil, so blood keeps moving through the implant. As the ventricle relaxes the mitral valve opens to let it refill. Both valves briefly close between phases.</p>
 <p>Peak and Low pause the model. The lowest arterial pressure occurs just before the aortic valve opens again. Drag across the curve to follow one beat. The volume per beat is the blood passing through this one branch. A cuff reading alone cannot tell us the total volume pumped by the heart.</p>
 <p>Here, changing heart rate keeps the same pressure limits and stretches or shortens a cycle. A real heart can change its output as well. The timing and wave shape are illustrative.</p>
 <p><a href="https://www.ncbi.nlm.nih.gov/books/NBK459327/" target="_blank" rel="noopener">The cardiac cycle</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5809289/" target="_blank" rel="noopener">Pulsatile implant study</a></p>
 </details></div>`,
  )
  let slow = false,
    p,
    playing = false,
    latest,
    cacheState = '',
    baseY = 58,
    amp = 1
  const rate = $('bpm'),
    scrub = $('scrub')
  function select(t) {
    pause(true)
    seek(t)
  }
  rate.oninput = (e) => {
    e.stopPropagation()
    changeRate(rate.valueAsNumber)
  }
  scrub.oninput = () => select(scrub.valueAsNumber / 1000)
  scrub.onpointerdown = () => pause(true)
  $('jumpHigh').onclick = () => select(peak)
  $('jumpLow').onclick = () => select(1)
  function setSpeed(v) {
    slow = v
    $('slowBeat').setAttribute('aria-pressed', v)
    changeSpeed(v ? .25 : 1)
  }
  $('slowBeat').onclick = () => {
    setSpeed(!slow)
    if (!playing) pause(false)
  }
  function setup(profile) {
    p = profile
    rate.value = p.bpm
    rate.style.setProperty('--pct', (p.bpm - 50) * 2 + '%')
    text('obpm', p.bpm + ' bpm')
    text('beatRate', p.bpm + ' bpm')
    text('perBeat', p.beatVolume.toFixed(2) + ' mL')
    text('atPeak', num(p.maxFlow))
    text('atLow', num(p.minFlow))
    for (let [id, name, val] of [
      ['jumpHigh', 'peak', p.maxFlow],
      ['jumpLow', 'lowest', p.minFlow],
    ]) {
      attr($(id), 'aria-label', 'Pause at ' + name + ' flow, ' + num(val) + ' mL per minute')
    }
    for (let el of [scrub, $('jumpHigh'), $('jumpLow'), $('slowBeat')]) el.disabled = p.mean === 0
    // Keep a common axis over ordinary examples. Extend it for extreme settings.
    const floor = Math.max(0, Math.min(210, p.minFlow - 45)),
      ceiling = Math.max(625, p.maxFlow + 25)
    baseY = 59 - (52 * (p.minFlow - floor)) / (ceiling - floor)
    amp = (52 * (p.maxFlow - p.minFlow)) / (ceiling - floor)
    const curve = lineFor(
      (t) => 6 + 308 * t,
      (v) => baseY - v * amp,
    )
    attr($('beatCurve'), 'd', curve)
    attr($('beatArea'), 'd', curve + ' L314 65 H6 Z')
    attr($('beatAvg'), 'd', 'M6 ' + (baseY - amp / 3) + ' H314')
    attr(
      $('beat'),
      'aria-label',
      'One beat. Flow ranges from ' +
        num(p.minFlow) +
        ' to ' +
        num(p.maxFlow) +
        ' milliliters per minute. Use Peak and Low to pause.',
    )
    if (latest) draw(readBeat(p, latest.phase), playing)
  }
  const gate = (x, open) =>
    open ? 'M' + x + ' 45l14 4M' + x + ' 75l14 -4' : 'M' + x + ' 45l6 15l-6 15'
  function valves(f) {
    const t = f.phase
    const progress = f.aortic
      ? 1 - t / closure
      : f.mitral
        ? (t - mitralOpen) / (contraction - mitralOpen)
        : t >= contraction
          ? 1
          : 0
    const amount = .5 - .5 * Math.cos(Math.PI * progress)
    const height = 22 + amount * 22
    attr(
      $('leftChamber'),
      'd',
      'M89 42 C108 ' +
        (60 - height - 5) +
        ' 192 ' +
        (60 - height - 5) +
        ' 211 42 M211 78 C192 ' +
        (60 + height + 5) +
        ' 108 ' +
        (60 + height + 5) +
        ' 89 78',
    )
    if (cacheState === f.state) return
    attr($('mitralGate'), 'd', gate(51, f.mitral))
    attr($('aorticGate'), 'd', gate(246, f.aortic))
    attr($('pumpArrow'), 'opacity', f.aortic ? 1 : 0)
    attr($('fillArrow'), 'opacity', f.mitral ? 1 : 0)
    text('mitralState', f.mitral ? 'Open' : 'Closed')
    text('aorticState', f.aortic ? 'Open' : 'Closed')
    text(
      'valveStage',
      {
        Ejecting: 'Blood leaves the ventricle through the aortic valve.',
        Filling: 'Blood enters through the mitral valve.',
        Relaxing: 'Both valves are closed as pressure falls.',
        Contracting: 'Both valves are closed as the ventricle starts to squeeze.',
      }[f.state],
    )
    cacheState = f.state
  }
  function draw(f, play) {
    if (!p) return
    latest = f
    playing = play
    const t = f.phase,
      v = f.v
    const phase =
        !play && t === 1
          ? 'Diastolic low'
          : !play && t === peak
            ? 'Systolic peak'
            : f.systole
              ? 'Systole'
              : 'Diastole',
      idle = !p.mean
    text('phaseWord', idle ? 'No flow' : phase)
    for (const [id, at] of [
      ['jumpHigh', peak],
      ['jumpLow', 1],
    ]) {
      const button = $(id),
        selected = String(!idle && !play && t === at)
      if (button.getAttribute('aria-pressed') !== selected) attr(button, 'aria-pressed', selected)
    }
    text(
      'aorticLabel',
      idle ? 'Zero pressure drop' : f.aortic ? 'Aortic valve open' : 'Aortic valve closed',
    )
    text(
      'instantBP',
      (p.cuff ? '' : 'Δ ') + (playing ? Math.round(f.pressure) : num(f.pressure)) + ' mmHg',
    )
    text('instantFlow', playing ? Math.round(f.flow) : num(f.flow))
    $('beatCursor').style.left = (6 + 308 * t) / 3.2 + '%'
    $('beatPoint').style.top = (baseY - amp * v) / .66 + '%'
    $('heartIcon').style.transform = 'scale(' + (idle ? 1 : .86 + .20 * v) + ')'
    if (p.cuff) {
      attr($('pressureCursor'), 'cx', 4 + 116 * t)
      attr($('pressureCursor'), 'cy', 54 - (f.pressure - 40) * .38)
    }
    scrub.value = Math.round(t * 1000)
    if (!playing || idle) {
      attr(
        scrub,
        'aria-valuetext',
        phase + ', ' + num(f.pressure) + ' mmHg, ' + num(f.flow) + ' milliliters per minute',
      )
    } else if (scrub.hasAttribute('aria-valuetext')) scrub.removeAttribute('aria-valuetext')
    if ($('howBeat').open && (!panelSettings.hidden || !p.cuff)) valves(f)
  }
  $('howBeat').ontoggle = () => {
    if (latest && $('howBeat').open) {
      cacheState = ''
      valves(latest)
    }
  }
  return {
    draw,
    setup,
    reset() {
      setSpeed(false)
      changeRate(defaultBpm)
    },
  }
}
