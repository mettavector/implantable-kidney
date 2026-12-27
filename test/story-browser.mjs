// Browser regression page, separate from the application and from Pages.
import { compose } from '../build.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

async function inspectStory() {
  const q = (s) => document.querySelector(s),
    qa = (s) => Array.from(document.querySelectorAll(s)),
    raf = () => new Promise(requestAnimationFrame)
  const errors = []
  const check = (b, msg) => {
    if (!b) errors.push(msg)
  }
  const jump = async (el, fraction = 0) => {
    const p =
      el.getBoundingClientRect().top +
      scrollY -
      (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)
    scrollTo({ top: p + fraction * el.offsetHeight, behavior: 'instant' })
    await raf()
    await raf()
    await raf()
  }
  const fullWidth = document.documentElement.clientWidth,
    labels = []
  const menu = q('.tourNav')
  const fixed = (place) => {
    const rect = menu.getBoundingClientRect()
    check(Math.abs(rect.top) < 0.5 && rect.bottom > 44, 'header moved ' + place)
    const links = qa('.tourNav a')
      .map((a) => a.getBoundingClientRect())
      .filter((b) => b.width)
    check(
      links.length >= 3 &&
        links.every(
          (b, i) =>
            b.left >= 0 &&
            b.right <= fullWidth + 0.1 &&
            b.top >= 0 &&
            b.bottom <= rect.bottom + 0.1 &&
            (!i || b.left > links[i - 1].right),
        ),
      'header links ' + place,
    )
    for (const a of qa('.tourNav a')) {
      const box = a.getBoundingClientRect()
      if (box.width && box.height)
        check(
          a.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)),
          'occluded nav ' + a.hash + ' ' + place,
        )
    }
    const button = q('.tourBar .labLink')
    const b = button.getBoundingClientRect()
    check(
      button.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)),
      'blocked header ' + place,
    )
    return rect.bottom
  }
  check(
    qa('.tourBar').length === 1 &&
      qa('.brand').length === 1 &&
      !q('#lab .mast') &&
      !document.body.innerText.includes('3D laboratory'),
    'duplicate lab header',
  )
  check(
    qa('#reset').length === 1 &&
      q('.labpanel #reset') &&
      q('.tourNav a[href="#studies"]').clientWidth > 0,
    'header actions',
  )
  fixed('top')
  check(document.documentElement.scrollWidth === fullWidth, 'scroll width')
  check(qa('h1').length === 1, 'first heading')
  const anchors = qa('a[href^="#"]')
  check(
    anchors.length > 6 && anchors.every((a) => document.getElementById(a.hash.slice(1))),
    'internal links',
  )
  check(
    qa('#journey a[href^=https]').every((a) => a.rel.includes('noreferrer')),
    'referrer',
  )
  check(qa('#journey .chapter').length === 7 && qa('.chapterRail a').length === 7, 'seven steps')
  const panels = []
  for (const el of qa('.chapter')) {
    await jump(el)
    const id = el.id
    const boxes = [...el.querySelectorAll('p,h1,h2,a')].map((n) => n.getBoundingClientRect())
    const c = q('#product'),
      fig = c.getBoundingClientRect(),
      area = el.querySelector('.chapterText').getBoundingClientRect()
    const overlap = fig.left < area.right && fig.bottom > area.top && fig.top < area.bottom
    const showing = fig.height > 0
    check(showing, 'hidden model ' + id)
    const expected = showing && q('.chapterRail a[aria-current]')?.hash.slice(1)
    if (showing) {
      check(expected === id, 'wrong art ' + id + ' ' + expected)
      check(!overlap, 'model covers ' + id)
      check(c.dataset.renderer && q('.stillFallback').hidden, 'missing canvas ' + id)
    }
    const activeMarks = { design: 'portMarks', inside: 'partMarks', transplant: 'graftMarks' }[id]
    const visibleMarks = qa('svg.tourLeaders>g').filter((g) => +getComputedStyle(g).opacity > 0)
    check(
      visibleMarks.length === (activeMarks ? 1 : 0) &&
        visibleMarks.every((g) => g.id === activeMarks),
      'stray labels ' + id,
    )
    check(
      boxes.every((b) => b.left >= -0.1 && b.right <= fullWidth + 0.1),
      'outside ' + id,
    )
    check(area.top > menu.getBoundingClientRect().bottom - 0.1, 'menu collision ' + id)
    check(menu.scrollWidth === menu.clientWidth, 'nav overflow')
    fixed(id)
    check(el.scrollWidth === el.clientWidth, 'chapter width ' + id)
    panels.push([id, Math.round(area.top), Math.round(area.bottom), Math.round(fig.bottom)])
    if (showing && ['design', 'inside', 'transplant'].includes(id)) {
      const group = q(
        id === 'transplant' ? '#graftMarks' : id === 'design' ? '#portMarks' : '#partMarks',
      )
      check(+group.style.opacity > 0.99, 'label hidden ' + id)
      const coords = [...group.querySelectorAll('text')].map((n) => n.getBoundingClientRect())
      check(
        coords.every(
          (b) =>
            b.left >= fig.left - 0.1 &&
            b.right < fig.right + 0.1 &&
            b.top >= fig.top &&
            b.bottom < fig.bottom + 0.1,
        ),
        'outside labels ' + id,
      )
      const min = coords.reduce(
        (min, b, i) =>
          i
            ? Math.min(min, Math.max(b.left - coords[i - 1].right, b.top - coords[i - 1].bottom))
            : min,
        1000,
      )
      check(min > 0, 'overlap labels ' + id)
      labels.push(Math.round(min))
    }
  }
  // A first visit should make sense without opening extra details.
  const viewText = (selector) => q(selector).innerText.replace(/\s+/g, ' ')
  check(
    [
      'Healthy kidneys',
      'Chronic kidney disease (CKD)',
      'three months',
      'never reach kidney failure',
    ].every((s) => viewText('#kidney-disease').includes(s)),
    'missing CKD basics',
  )
  check(
    [
      'kidney failure',
      'Hemodialysis',
      'Peritoneal dialysis',
      'Kidney transplant',
      'Conservative kidney care',
    ].every((s) => viewText('#care-options').includes(s)),
    'missing choices',
  )
  check(
    [
      'day and night',
      'donor kidney',
      'living kidney cells',
      'isn’t available',
      'anti-rejection',
    ].every((s) => viewText('#design').includes(s)),
    'research status',
  )
  const care = q('#care-options'),
    actions = qa('.careList button'),
    art = q('.careArt'),
    prompt = q('.quickCheck')
  check(
    actions.length === 4 && qa('.careList span').every((el) => el.offsetHeight > 0),
    'four descriptions',
  )
  const at = (elem) => elem.getBoundingClientRect()
  const tap = async (el, label) => {
    const screenTop = Math.max(
      at(menu).bottom,
      parseFloat(getComputedStyle(care).scrollMarginTop) || 0,
    )
    const point = (screenTop + innerHeight) * 0.5
    scrollTo({ top: scrollY + at(el).top + at(el).height * 0.5 - point, behavior: 'instant' })
    await raf()
    await raf()
    const b = at(el),
      hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    check(b.top > screenTop && b.bottom < innerHeight && el.contains(hit), 'hit ' + label)
    if (el.contains(hit)) hit.click()
    await raf()
    await raf()
  }
  await tap(q('.impactNote summary'), 'prevalence')
  check(q('.impactNote').open && q('.impactNote a').offsetHeight, 'expanded context')
  q('.impactNote summary').click()
  await raf()
  await raf()
  await jump(care)
  for (const button of actions) {
    const name = button.parentNode.dataset.care
    await tap(button, name)
    const chosen = qa('.careList [aria-pressed=true]'),
      visibleGroups = qa('[data-picture][visibility=visible]')
    check(
      chosen.length === 1 &&
        chosen[0] === button &&
        visibleGroups.length === 1 &&
        visibleGroups[0].dataset.picture === name,
      'select ' + name,
    )
    const title = button.querySelector('strong').textContent,
      caption = at(q('.careCaption')),
      figure = at(q('.careArt svg'))
    check(
      !art.hidden && Number(art.style.opacity) > 0.99 && q('#product').style.opacity === '0',
      'pinned ' + name,
    )
    check(
      q('.careCaption b').textContent === title && viewText('.srCare').includes(title),
      'accessible caption ' + name,
    )
    check(
      caption.top >= at(menu).bottom - 1 &&
        figure.top >= at(menu).bottom - 1 &&
        caption.bottom <= innerHeight + 1 &&
        figure.bottom <= innerHeight + 1,
      'figure height ' + name,
    )
    check(
      caption.left >= 0 &&
        caption.right <= fullWidth + 0.1 &&
        figure.left >= 0 &&
        figure.right <= fullWidth + 0.1,
      'figure width ' + name,
    )
    check(caption.bottom <= at(art).bottom + 1 && figure.top >= at(art).top - 1, 'art fit ' + name)
    check(
      figure.height > 52 &&
        figure.width > 80 &&
        q('.careCaption').scrollWidth <= q('.careCaption').clientWidth + 1,
      'diagram readable ' + name,
    )
    check(
      caption.top >= figure.bottom - 0.5 || caption.left >= figure.right - 0.5,
      'caption collision ' + name,
    )
  }
  actions[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  check(
    actions[0].matches('[aria-pressed=true]') && document.activeElement === actions[0],
    'keyboard wrap',
  )
  await jump(q('#inside'))
  await tap(prompt.querySelector('summary'), 'review')
  check(prompt.open, 'open review')
  const answerButtons = qa('.answers button')
  for (const [step, right] of [1, 0, 1].entries()) {
    check(viewText('.question small').includes('Question ' + (step + 1)), 'review number')
    await tap(answerButtons[1 - right], 'try ' + step)
    check(
      viewText('.question [role=status]').includes('another look') &&
        answerButtons[1 - right].dataset.result === 'try',
      'hint ' + step,
    )
    await tap(answerButtons[right], 'answer ' + step)
    check(
      viewText('.question [role=status]').includes('right') &&
        answerButtons[right].dataset.result === 'right',
      'answer ' + step,
    )
    await tap(q('.nextIdea'), 'next ' + step)
  }
  check(!prompt.open && q('.question small').textContent.includes('Question 1'), 'review reset')
  await raf()
  await raf()
  const work = q('#lab')
  const clickNav = async (selector) => {
    q(selector).click()
    await raf()
    await raf()
    await raf()
  }
  await clickNav('.tourNav .labLink')
  const bar = fixed('lab')
  check(Math.abs(work.getBoundingClientRect().top - bar) < 1, 'skip link')
  check(q('.labTitle').getBoundingClientRect().top >= bar + 12, 'covered lab title')
  // Probe the full button hit areas while the lab owns the sticky region.
  // Changing views can reflow a callout. Measure the interval again each time.
  const rect = (el) => el.getBoundingClientRect(),
    bench = q('.workbench'),
    view = q('.view'),
    buttons = qa('.switch [data-view]')
  const wide = matchMedia('(min-width: 861px)').matches
  const labCheck = {
    layout: wide ? 'two-column' : 'stacked',
    buttons: 0,
    probes: 0,
    headers: 0,
    states: [],
    release: 0,
    lowClearance: Infinity,
  }
  const clear = (el, where) => {
    const b = rect(el)
    const hit = (dx, dy) =>
      el.contains(document.elementFromPoint(b.left + b.width * dx, b.top + b.height * dy))
    const ok =
      b.width > 2 &&
      b.height > 2 &&
      b.left >= -0.05 &&
      b.right <= fullWidth + 0.05 &&
      b.top >= bar - 0.1 &&
      b.bottom <= innerHeight + 0.05 &&
      hit(0.5, 0.5) &&
      hit(0.18, 0.5) &&
      hit(0.82, 0.5) &&
      hit(0.5, 0.23) &&
      hit(0.5, 0.77)
    check(ok, 'blocked ' + where)
    return ok
  }
  const press = (el, where) => {
    if (!clear(el, where)) return false
    const r = rect(el)
    document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).click()
    return true
  }
  const goTo = async (y) => {
    scrollTo({ top: y, behavior: 'instant' })
    await raf()
    await raf()
  }
  const activate = async (selector) => {
    const el = q(selector)
    await goTo(rect(el).top + scrollY - (innerHeight + bar - rect(el).height) / 2)
    press(el, selector)
    await raf()
  }
  const stickyDistance = () => Math.max(0, rect(bench).height - rect(view).height)
  const pinStart = () => scrollY + rect(bench).top - bar - 8
  check(wide === (getComputedStyle(view).position === 'sticky'), 'layout breakpoint')
  check(
    buttons.map((el) => el.dataset.view).join(' ') === 'body kidney implant filter cells',
    'view set',
  )
  await activate('#reset')
  // Test both saved heartbeat states, including when pressure alone is hidden.
  for (const [beat, pressure] of [
    [false, false],
    [false, true],
    [true, true],
    [true, false],
  ]) {
    const status = Number(beat) + '/' + Number(pressure)
    if (q('#beat').hidden === beat) await activate('#toggleBeat')
    if (q('#pressureTuning').hidden === pressure) await activate('#tunePressure')
    check(
      q('#beat').hidden === !beat &&
        q('#toggleBeat').getAttribute('aria-expanded') === String(beat),
      'beat ' + status,
    )
    check(
      q('#pressureTuning').hidden === !pressure &&
        q('#tunePressure').getAttribute('aria-expanded') === String(pressure) &&
        q('#rateArea').getClientRects().length > 0 === pressure,
      'tuning ' + status,
    )
    const distances = [],
      titles = new Set()
    if (wide) {
      await goTo(pinStart() - 70)
      check(
        Math.abs(rect(view).top - rect(bench).top) < 1.3 && rect(view).top > bar + 60,
        'premature pin ' + status,
      )
    }
    for (const button of buttons) {
      const name = button.dataset.view
      await goTo(pinStart())
      if (press(button, name + ' ' + status)) labCheck.buttons++
      await raf()
      check(
        button.getAttribute('aria-pressed') === 'true' &&
          qa('.switch [aria-pressed=true]').length === 1,
        'selection ' + name,
      )
      titles.add(q('#calltitle').textContent)
      check(
        rect(button).left >= rect(view).left && rect(button).right <= rect(view).right,
        'active view clipped ' + name,
      )
      const d = wide ? stickyDistance() : 0
      distances.push(Math.round(d))
      for (const f of wide && d > 1 ? [0, 0.5, 1] : [0]) {
        const where = status + ' ' + name + ' ' + f
        await goTo(pinStart() + f * d)
        fixed(where)
        const delta = rect(view).top - bar
        check(Math.abs(delta - 8) <= 1.2, 'view shift ' + where + ' ' + delta.toFixed(1))
        const row = rect(q('.switch'))
        check(row.top >= bar && row.bottom <= innerHeight, 'switch bounds ' + where)
        for (const other of buttons) {
          const b = rect(other)
          labCheck.lowClearance = Math.min(labCheck.lowClearance, b.top - bar)
          clear(other, other.dataset.view + ' at ' + where)
          labCheck.probes++
        }
      }
      if (wide) {
        // Once released, the model and controls scroll away together.
        await goTo(pinStart() + d + 88)
        check(
          Math.abs(rect(view).bottom - rect(bench).bottom) < 1.5 && rect(view).top < bar - 60,
          'model did not release ' + status + ' ' + name,
        )
        fixed('released ' + status)
        labCheck.release++
      }
    }
    check(titles.size === buttons.length, 'same lesson ' + status)
    if (beat && pressure) {
      await activate('#howBeat summary')
      check(q('#howBeat').open, 'valve explanation open')
      await goTo(pinStart() + (wide ? stickyDistance() * 0.5 : 0))
      check(Math.abs(rect(view).top - bar - 8) < 1.3, 'expanded valve explanation')
      for (const b of buttons) clear(b, 'valves ' + b.dataset.view)
      await activate('#howBeat summary')
      check(!q('#howBeat').open, 'valve explanation closed')
    }
    labCheck.states.push([status, Math.min(...distances), Math.max(...distances)])
  }
  if (!q('#beat').hidden) await activate('#toggleBeat')
  if (q('#pressureTuning').hidden) await activate('#tunePressure')
  // Change multiple inputs and verify one Reset restores the body and flow.
  await activate('[data-try=low]')
  await activate('[data-pair=familiar]')
  const rate = q('#bpm')
  rate.value = 94
  rate.dispatchEvent(new Event('input', { bubbles: true }))
  await raf()
  check(
    q('#share').valueAsNumber === 0.5 &&
      rate.valueAsNumber === 94 &&
      q('#sys').valueAsNumber === 120,
    'input path',
  )
  await activate('#reset')
  check(
    q('[data-view=body]').getAttribute('aria-pressed') === 'true' &&
      q('#share').valueAsNumber === 2.5 &&
      q('#recover').valueAsNumber === 90 &&
      q('#sys').valueAsNumber === 115 &&
      q('#dia').valueAsNumber === 70 &&
      rate.valueAsNumber === 72,
    'reset did not restore lab',
  )
  if (!q('#pressureTuning').hidden) await activate('#tunePressure')
  labCheck.lowClearance = +labCheck.lowClearance.toFixed(2)
  await jump(q('#reset'))
  const reset = q('#reset').getBoundingClientRect()
  check(
    reset.top >= bar - 1 && reset.bottom < innerHeight && reset.right <= fullWidth,
    'reset off screen',
  )
  q('[data-try=low]').click()
  q('#reset').click()
  check(q('[data-try=base]').getAttribute('aria-pressed') === 'true', 'reset simulation')
  check(q('#anatomy').dataset.renderer && q('#anatomy').clientHeight > 160, 'no lab')
  const cases = []
  for (const name of ['base', 'low', 'dry', 'base']) {
    q('[data-try=' + name + ']').click()
    await raf()
    const path = q('#trace .main'),
      end = path.getPointAtLength(path.getTotalLength()),
      dot = q('#trace circle')
    check(qa('#trace svg').length === 1 && qa('#trace text').length === 4, 'svg count')
    check(
      Math.hypot(+dot.getAttribute('cy') - end.y, +dot.getAttribute('cx') - end.x) < 0.01,
      'endpoint ' + name,
    )
    check(
      q('#trace svg').getAttribute('aria-label').includes(q('#waste').textContent.split('×')[0]),
      'summary ' + name,
    )
    cases.push(q('#waste').textContent)
  }
  check(cases[0] === cases[3] && cases[1] !== cases[0], 'chart input')
  check(
    q('#seriesRoute path').getTotalLength() > q('#parallelRoute path').getTotalLength(),
    'tracer',
  )
  await clickNav('.tourNav a[href="#studies"]')
  check(
    q('.studyHead').getBoundingClientRect().top >= fixed('research') &&
      q('.studyHead').getBoundingClientRect().top < innerHeight,
    'covered research',
  )
  scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  await raf()
  fixed('bottom')
  for (const a of qa('.tourNav a')) {
    const box = rect(a)
    if (box.width && box.height) labCheck.headers++
  }
  // A tall viewport can show the bottom of the lab above Research.
  // The released model must stay in its own column and clear the content below it.
  check(
    rect(view).bottom <= rect(bench).bottom + 1.3 &&
      rect(bench).bottom <= rect(q('#studies')).top + 0.1,
    'model overlaps research',
  )
  check(rect(q('#studies')).bottom <= rect(q('footer')).top + 0.1, 'research overlaps footer')
  clear(q('footer a'), 'footer link')
  await clickNav('.tourNav .labLink')
  check(
    Math.abs(rect(work).top - bar) < 1.3 && clear(buttons[0], 'return to lab'),
    'return from footer',
  )
  await goTo(document.documentElement.scrollHeight)
  fixed('footer again')
  check(q('footer').getBoundingClientRect().bottom <= innerHeight + 1, 'end of page')
  await clickNav('.tourNav .brand')
  check(scrollY < 1, 'back to introduction')
  return {
    labCheck,
    errors,
    view: [innerWidth, innerHeight],
    panels,
    labels,
    cases,
    render: q('#product').dataset.renderer,
  }
}

// An opened test document should never overwrite the reader's own lab state.
function isolateTestPreferences() {
  for (const storage of ['localStorage', 'sessionStorage']) {
    const entries = new Map()
    Object.defineProperty(window, storage, {
      configurable: true,
      value: {
        getItem(key) {
          return entries.get(String(key)) ?? null
        },
        setItem(key, value) {
          entries.set(String(key), String(value))
        },
        removeItem(key) {
          entries.delete(String(key))
        },
      },
    })
  }
}
function simulateReducedMotion() {
  const match = window.matchMedia.bind(window)
  const reduce = match('(min-width: 0px)')
  window.matchMedia = (query) => (query.includes('prefers-reduced-motion') ? reduce : match(query))
}
const { html, hash } = await compose()
const reduced = process.argv.includes('--reduced')
const before =
  '<script>(' +
  isolateTestPreferences.toString() +
  ')()</script><style>html{scroll-behavior:auto!important}</style>' +
  (reduced ? '<script>(' + simulateReducedMotion.toString() + ')()</script>' : '')
const after =
  '<script>(' +
  inspectStory.toString() +
  ')().then(result=>{' +
  'if(result.errors.length)throw Error(JSON.stringify(result.errors));' +
  (reduced
    ? 'if(!document.querySelector("#pause").getAttribute("aria-label").startsWith("Resume"))throw Error("animation auto-started");'
    : '') +
  'console.log("STORY_OK",result.view,result.render)})</script>'
const checks = html
  .replace('</head>', () => before + '</head>')
  .replace('</body>', () => after + '</body>')
assert(checks.includes('STORY_OK') && !html.includes('STORY_OK'))
fs.mkdirSync('checks', { recursive: true })
const path = 'checks/story-' + (reduced ? 'reduced' : 'standard') + '.html'
fs.writeFileSync(path, checks)
console.log('Test page ready', hash, path)
