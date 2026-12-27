import { prepareCare, prepareReview } from './care.mjs'
import { prepareStudio } from './studio.mjs'

export function startStory() {
  const tour = document.getElementById('journey')
  if (!tour) return
  const canvas = tour.querySelector('#product'),
    stage = tour.querySelector('.tourStage')
  const texts = [...tour.querySelectorAll('.chapter')]
  const rail = [...tour.querySelectorAll('.chapterRail a')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const shadow = stage.querySelector('.castShadow')
  const showCare = prepareCare(tour)
  prepareReview(tour)
  // The care comparison sits between the kidney and dialyzer scenes.
  const shots = [0, 1, 1.5, 2, 3, 4, 5]
  const colors = [
    [123, 219, 199],
    [211, 142, 110],
    [144, 219, 197],
    [118, 180, 214],
    [206, 142, 112],
    [123, 219, 199],
    [123, 219, 199],
  ]
  const choices = tour.querySelector('.careList')
  let firstChoice, lastChoice
  let scheduled = 0,
    visible,
    centers = [],
    oldIndex = -1,
    draw,
    last = -1,
    inside = true,
    failed = false
  const clamp = (t) => Math.max(0, Math.min(1, t))
  function measure() {
    // Section starts are also the anchor destinations, even with large text.
    const clearance = parseFloat(getComputedStyle(texts[0]).scrollMarginTop) || 0
    centers = texts.map((el) => el.getBoundingClientRect().top + scrollY - clearance)
    visible = innerHeight - clearance
    // A button can be in view before its chapter reaches the top.
    // Pin the corresponding diagram until every choice has scrolled past.
    const rect = choices.getBoundingClientRect()
    firstChoice = rect.top + scrollY - innerHeight
    lastChoice =
      rect.bottom + scrollY - Math.max(clearance, document.querySelector('.tourBar').offsetHeight)
    last = -1
    invalidate()
  }
  function update() {
    scheduled = 0
    if (!inside || document.hidden || !stage.offsetHeight) return
    const top = scrollY
    let i = 0
    while (i < centers.length - 2 && top >= centers[i + 1]) i++
    const range = centers[i + 1] - centers[i]
    const entering = texts[i + 1].id === 'care-options'
    const leaving = texts[i].id === 'care-options'
    const end = entering
      ? Math.max(centers[i] + 1, Math.min(centers[i + 1], firstChoice))
      : centers[i + 1]
    const span = leaving
      ? Math.max(1, Math.min(range, end - lastChoice, Math.max(100, visible * .47)))
      : Math.min(end - centers[i], Math.max(180, visible * (entering ? .46 : 1)))
    const u = clamp((top - (end - span)) / span)
    const step = i + Number(u >= .5)
    if (step !== oldIndex) {
      rail.forEach((node, j) => {
        if (j === step) node.setAttribute('aria-current', 'step')
        else node.removeAttribute('aria-current')
      })
      oldIndex = step
    }
    const phase = reduced.matches ? step : i + u
    if (last === phase) return
    last = phase
    stage.style.setProperty(
      '--hue',
      colors[i].map((v, k) => Math.round(v + (colors[i + 1][k] - v) * (phase - i))).join(','),
    )
    const fade = clamp(1 - Math.abs(phase - 2) * 1.9)
    const focus = fade * fade * (3 - 2 * fade)
    showCare(focus)
    shadow.style.opacity = String((1 - focus) * (.86 - .7 * Math.sin((phase % 1) * Math.PI)))
    if (failed) return
    try {
      draw ??= prepareStudio(canvas)
      if (focus < 1) draw(shots[i] + (shots[i + 1] - shots[i]) * (phase - i))
    } catch (err) {
      failed = true
      canvas.hidden = true
      stage.querySelector('svg.tourLeaders').style.display = 'none'
      stage.querySelector('.stillFallback').hidden = false
      console.error('Unable to draw the introduction', err)
    }
  }
  function invalidate() {
    if (!scheduled) scheduled = requestAnimationFrame(update)
  }
  const observe = new ResizeObserver(measure)
  for (const block of [...texts, stage, choices]) observe.observe(block)
  new IntersectionObserver((entries) => {
    inside = entries[0].isIntersecting
    if (inside) invalidate()
  }).observe(tour)
  addEventListener('scroll', invalidate, { passive: true })
  addEventListener('pageshow', measure)
  addEventListener('resize', measure, { passive: true })
  reduced.addEventListener('change', measure)
  document.addEventListener('visibilitychange', invalidate)
  tour.querySelector('.seeInside').addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    document.querySelector('[data-view=implant]').click()
  })
  measure()
}
