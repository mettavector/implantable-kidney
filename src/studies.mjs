// The paths are diagrams. Only the mean transit times come from the simulation.
import { mountResearch } from './research.mjs'
import { svgNode } from './svg.mjs'
const $ = (id) => document.getElementById(id)
const ink = '#186a5d'
function route(parallel) {
  const svg = $(parallel ? 'parallelRoute' : 'seriesRoute')
  svg.setAttribute('viewBox', '0 0 320 146')
  const rails = svgNode(svg, 'g', {
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    fill: 'none',
  })
  const line = (d, w, c) => svgNode(rails, 'path', { d, stroke: c, 'stroke-width': w })
  let d = ''
  if (parallel) {
    for (let i = 0; i < 20; i++) line('M48 ' + (16 + 6 * i) + ' H272', 3, '#b7d6ca')
    line('M48 16 V130 M272 16 V130', 6, '#acd1c1')
    d = 'M17 73 H38 Q48 73 48 63 V57 Q48 46 60 46 H260 Q272 46 272 57 V63 Q272 73 282 73 H303'
  } else {
    d = 'M17 16 H42'
    for (let i = 0; i < 20; i++) {
      d += i % 2 ? ' H42' : ' H278'
      if (i < 19) d += ' a3 3 0 0 ' + (i % 2 ? 0 : 1) + ' 0 6'
    }
    d += ' H17'
  }
  const pipe = line(d, parallel ? 5 : 3, '#a9cabf'),
    total = pipe.getTotalLength()
  const traveled = line(d, parallel ? 5 : 3, ink)
  traveled.setAttribute('stroke-dasharray', total)
  const mark = svgNode(svg, 'g', { 'aria-hidden': true })
  svgNode(mark, 'circle', { r: 8, fill: '#fff' })
  svgNode(mark, 'circle', { r: 5.8, fill: '#d26442' })
  const duration = parallel ? 1.4 : 7.3,
    state = $(parallel ? 'fastResult' : 'slowResult')
  return (time) => {
    const done = time >= duration,
      f = Math.min(time / duration, 1),
      pt = pipe.getPointAtLength(f * total)
    traveled.setAttribute('stroke-dashoffset', (1 - f) * total)
    mark.setAttribute('transform', 'translate(' + pt.x + ',' + pt.y + ')')
    state.textContent = done ? 'Exited' : time === 0 ? 'At inlet' : 'In channel'
    state.classList.toggle('exited', done)
  }
}
export function studies(go) {
  const place = $('studies')
  place.innerHTML = `
 <section id="routes" class="paper">
 <div><h3>How long does one platelet spend inside?</h3>
 <p>In a 2018 simulation, blood could split among 20 parallel channels or follow all 20 in sequence. The orange dot follows a platelet, a tiny part of blood that helps it clot.</p>
 <p id="clockText" aria-live="polite">At 1.4 seconds the parallel route is complete. The other platelet still has 5.9 seconds to travel.</p>
 <div class="clockRow"><button id="race">Play from start</button><output id="secondLabel" for="seconds">1.4 s</output></div>
 <input id="seconds" type="range" min="0" max="7.3" value="1.4" step=".1" aria-label="Elapsed time in seconds">
 <div class="raceTicks"><span>0 s</span><button id="landmark">1.4 s</button><span>7.3 s</span></div>
 </div>
 <div class="paths">
 <figure><figcaption><b>Parallel</b><span id="fastResult">Exited</span></figcaption><svg id="parallelRoute" role="img" aria-label="The platelet takes one of twenty channels. Mean exit time 1.4 seconds."></svg><div>Mean transit <strong>1.4 s</strong></div></figure>
 <figure><figcaption><b>Serpentine</b><span id="slowResult">In channel</span></figcaption><svg id="seriesRoute" role="img" aria-label="The platelet traverses all twenty connected channels. Mean exit time 7.3 seconds."></svg><div>Mean transit <strong>7.3 s</strong></div></figure>
 <p class="fine">The moving dots illustrate reported averages at a constant pace. Real platelet paths vary.</p></div>
 <details class="studyLimit"><summary>Does faster mean safer?</summary><p>Transit time alone can’t answer that. The study also estimated how much shear stress platelets experienced over time. The means were 2.8 and 10.4 Pa·s using the linear model. Channel dimensions and simulated flows differed between designs. The simulation omitted filtration through the walls, and it cannot establish clotting risk in people.</p></details>
 <div class="cite"><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5809289/" target="_blank" rel="noopener">2018 · Journal of Biomechanics · Figures 6 and 7</a></div></section>
 <section class="paper" id="membrane" hidden>
 <div><h3>What got through the filter?</h3>
 <p>A pilot study tested early silicon filters in six dogs. The researchers compared the concentration of albumin in filtered fluid with the concentration in blood plasma.</p>
 <p>A higher ratio means the filter held back less albumin. The researchers saw tiny cracks in the membranes in the longer tests.</p></div>
 <div class="studyChart protein"><h4>Albumin in filtered fluid compared with plasma</h4>
 <div class="measure"><div class="row"><b>3–4 days</b><span>about 0.2–0.3</span></div><div class="ratio"><i style="left:20%;width:10%"></i></div></div>
 <div class="measure"><div class="row"><b>5 and 8 days</b><span>about 0.5–0.7</span></div><div class="ratio"><i style="left:50%;width:20%"></i></div></div>
 <div class="scale"><span>0 · None crosses</span><span>1 · Equal concentrations</span></div>
 <p class="fine">The bands show approximate concentration ratios. They can’t tell us how much protein an animal lost in total.</p></div>
 <details class="studyLimit"><summary>Do filters always crack after five days?</summary><p>No such threshold was established. The team tested different filters for different lengths of time in a small study without a control group. These findings describe that early design.</p></details>
 <div class="cite"><a href="https://pubmed.ncbi.nlm.nih.gov/26978710/" target="_blank" rel="noopener noreferrer">2016 · First implantation of silicon filters</a></div></section>
 <section class="paper" id="survival" hidden>
 <div><h3>Did the implanted kidney cells survive?</h3>
 <p>Researchers placed human kidney tubule cells in small bioreactors inside pigs. They used a stain to count living cells after three or seven days.</p>
 <p>The groups used different inserts. We can compare the groups, but we can’t follow an individual sample from day three to day seven.</p></div>
 <div class="studyChart"><h4>Living cells, as a share of cells counted</h4>
 ${[
   [3, 95.6, 1.7, 6, 3],
   [7, 90.3, 4.5, 3, 2],
 ]
   .map(
     ([day, avg, sd, n, pigs]) =>
       `<div class="measure"><div class="row"><b>Day ${day}</b><span>${avg}% ± ${sd} pp</span></div><div class="bar"><div style="width:${avg}%"></div><i style="left:${avg - sd}%;width:${2 * sd}%"></i></div><small>${n} inserts from ${pigs} pigs</small></div>`,
   )
   .join('')}
 <p class="fine">Each bar spans 0–100%. The line shows one standard deviation on either side of the mean, in percentage points (pp).</p></div>
 <details class="studyLimit"><summary>Did they reclaim 90.3% of the water?</summary><p>That number counts living cells. To find out how much fluid they reclaimed, you would need to measure fluid volume on both sides. Choose Whole device and open the experiment to see what the team reported in a separate experiment.</p></details>
 <div class="cite"><a href="https://www.nature.com/articles/s41467-023-39888-2#Fig6" target="_blank" rel="noopener">2023 · Nature Communications · Figure 6</a></div></section>
 <section class="paper" id="prototype" hidden>
 <div><h3>Where did the filtered water go?</h3>
 <p>In a small prototype implanted in a pig for 72 hours, a silicon filter worked alongside a chamber of living kidney cells. The team reported that the cells returned more than 90% of filtered volume to the blood.</p>
 <p>That fraction describes filtered fluid. It says nothing about the percentage of waste removed from the whole bloodstream.</p></div>
 <div class="studyChart volume"><h4>Of every 100 parts of filtered fluid</h4>
 <svg viewBox="0 0 310 116" role="img" aria-label="Over 90 parts returned to blood, with the remainder going to the bladder. Schematic.">
 <path d="M12 58H74" stroke="#8fb8ae" stroke-width="31"/><path d="M70 57C120 57 105 25 169 25H277" fill="none" stroke="#388573" stroke-width="28"/><path d="M70 72C120 72 112 94 169 94H277" fill="none" stroke="#ba842a" stroke-width="3"/>
 <path d="M275 5L305 25L275 45Z" fill="#388573"/><path d="M275 87L299 94L275 101Z" fill="#ba842a"/>
 <text x="215" y="30" fill="#fff" font-size="15" font-weight="600" text-anchor="middle">Over 90</text><text x="212" y="60" text-anchor="middle" font-size="14" fill="#175e51">Back to blood</text><text x="212" y="85" text-anchor="middle" font-size="14" fill="#84561a">Rest to bladder</text></svg><p class="fine">Schematic of the reported result. The flow lab above uses 90% as a round teaching example.</p></div>
 <details class="studyLimit"><summary>What would a longer study need to show?</summary><p>Whether flow stays open, the cells keep working and enough waste leaves the body over time. A short animal experiment cannot establish long-term safety or effectiveness in people.</p></details>
 <div class="cite"><a target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13134794/#F2">Combined prototype · Figure 2</a> · <a target="_blank" rel="noopener" href="https://pharm.ucsf.edu/kidney/device/faq">UCSF project FAQ</a></div></section>`
  const parallel = route(true),
    series = route(false)
  const btn = $('race'),
    slider = $('seconds'),
    out = $('secondLabel')
  let value = 1.4,
    raf = 0,
    t0 = 0,
    running = false
  function draw(t) {
    value = Math.min(7.3, Math.max(0, t))
    parallel(value)
    series(value)
    out.textContent = value.toFixed(1) + ' s'
    slider.value = value
    slider.style.setProperty('--pct', (value / 7.3) * 100 + '%')
    slider.setAttribute('aria-valuetext', value.toFixed(1) + ' seconds')
    const label =
      value >= 7.3
        ? 'Both platelets have left. The two mean transit times differ by 5.9 seconds.'
        : value >= 1.4
          ? 'The parallel route is complete. The other platelet still has ' +
            (7.3 - value).toFixed(1) +
            ' seconds to travel.'
          : value === 0
            ? 'Both platelets start at the inlet.'
            : 'Both platelets are still inside their channels.'
    if (!running || value >= 7.3) $('clockText').textContent = label
  }
  function stop() {
    running = false
    cancelAnimationFrame(raf)
    raf = 0
    draw(value)
    btn.textContent = value >= 7.3 ? 'Replay' : value === 0 ? 'Play' : 'Resume'
  }
  function tick(now) {
    const elapsed = (now - t0) / 1000
    if (elapsed >= 7.3) {
      value = 7.3
      stop()
      return
    }
    draw(elapsed)
    raf = requestAnimationFrame(tick)
  }
  function start() {
    if (value >= 7.3 || btn.textContent === 'Play from start') value = 0
    running = true
    btn.textContent = 'Pause'
    t0 = performance.now() - value * 1000
    $('clockText').textContent = 'Follow the orange dots. Compare which channel empties first.'
    raf = requestAnimationFrame(tick)
  }
  btn.onclick = () => (running ? stop() : start())
  slider.oninput = () => {
    value = slider.valueAsNumber
    stop()
  }
  $('landmark').onclick = () => {
    value = 1.4
    stop()
  }
  draw(value)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stop()
  })
  return mountResearch(place, go, () => { if (running) stop() })
}
