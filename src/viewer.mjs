import * as T from 'three'
import { advance, transport, readBeat, peak } from './heartbeat.mjs'
import { V, TAU, color, group, solid } from './anatomy.mjs'
import { organs } from './organs.mjs'
import { softwareView } from './soft.mjs'
import { tracers } from './tracers.mjs'
import { buildDevice } from './device.mjs'
const clamp = (t, l = 0, h = 1) => Math.max(l, Math.min(t, h))
const lerp = (a, b, t) => a + (b - a) * t
const mix = (a, b, t) => a.clone().lerp(b, t)
const UP = V(0, 0, 1)
function labSeed() {
  let seed = 5279
  return () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
}
export function buildViewer(container, initial, announce, pick, fail, onBeat) {
  const canvas = container.querySelector('canvas'),
    screen = container.querySelector('.pins')
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, .038, 112)
  let renderer
  try {
    const options = {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    }
    const soft = new URLSearchParams(location.search).has('flat')
    let context = null
    if (!soft)
      try {
        context = canvas.getContext('webgl2', options)
      } catch {}
    renderer = context ? new T.WebGLRenderer({ canvas, context, ...options }) : softwareView(canvas)
    canvas.dataset.renderer = context ? 'WebGL2' : 'Canvas2D'
  } catch (e) {
    fail()
    return
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
  renderer.setClearColor(0x000000, 0)
  const sky = new T.HemisphereLight(0xfff7ec, 0x80b4c7, 1.66)
  scene.add(sky)
  for (let [col, int, pos] of [
    [0xffead6, 2.06, [-4, 6, 7]],
    [0xbdeaff, 1.12, [5, 1, 2]],
    [0xffad83, 1.50, [5, 3, -5]],
    [0x91dcff, 1.28, [-2, -5, -4]],
  ]) {
    let l = new T.DirectionalLight(col, int)
    l.position.set(...pos)
    scene.add(l)
  }
  const rng = labSeed(),
    routes = []
  function addRoute(parent, c, key, tint, r, n, style) {
    const mat = color(tint, .30, .08, {
      emissive: tint,
      emissiveIntensity: style === 'ring' ? .23 : .39,
    })
    let geo =
      style === 'ring'
        ? new T.TorusGeometry(r, .014, 6, 20)
        : style === 'waste'
          ? new T.OctahedronGeometry(r, 0)
          : new T.SphereGeometry(r, 12, 9)
    if (style === 'rbc') geo.scale(.84, .62, .39)
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.frustumCulled = false
    parent.add(mesh)
    routes.push({ mesh, c, key, n, style, phase: rng(), len: c.getLength() })
  }
  const O = organs(scene, rng, addRoute),
    D = buildDevice(O.device, rng, addRoute)
  const waste = tracers(scene, O, D)
  const particle = new T.Object3D()
  let settings = initial,
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const lowMotion = !playing
  let beatPhase = peak,
    playback = 1
  function updateFlow(seconds, jump) {
    const pulse = settings.pulse
    const step =
      jump == null
        ? advance(pulse, beatPhase, seconds * playback)
        : { phase: jump, displacement: transport(pulse, beatPhase, jump) }
    beatPhase = step.phase
    const dt = step.displacement
    onBeat(readBeat(pulse, beatPhase), playing)
    waste.update(dt, settings, currentView, Math.cos(ref.yaw) * Math.cos(ref.pitch) > .055)
    const flowRatios = {
      flow: settings.speed,
      venous: settings.venous / 400,
      filtered: settings.filtered / 10,
      reclaimed: settings.returned / 9,
      out: settings.toBladder,
    }
    for (let r of routes) {
      const hidden = r.style !== 'ring' && !D.core.visible
      const amount = flowRatios[r.key]
      r.mesh.visible = amount > 0 || r.style === 'rbc'
      if (!r.mesh.visible) continue
      const speed =
        (r.style === 'ring' ? .395 : .687) *
        (r.key === 'flow' || r.key === 'venous' ? amount : clamp(Math.sqrt(amount), .13, 2.55))
      r.phase += (dt * speed) / r.len
      r.phase -= Math.floor(r.phase)
      if (hidden) continue
      for (let j = 0; j < r.n; j++) {
        const p = (r.phase + j / r.n) % 1
        r.c.getPointAt(p, particle.position)
        particle.quaternion.setFromUnitVectors(UP, r.c.getTangentAt(p))
        if (r.style === 'rbc') particle.rotateX(.8 * Math.sin(p * 10 + j))
        if (r.style === 'waste') particle.rotateZ(p * 7 + j)
        particle.updateMatrix()
        r.mesh.setMatrixAt(j, particle.matrix)
      }
      r.mesh.instanceMatrix.needsUpdate = true
    }
  }
  let yaw = 0,
    pitch = .012,
    width = 0,
    height = 0,
    currentView = 'body',
    pins = [],
    hot = true,
    raf,
    last = 0,
    inView = true
  const local = (x, y, z) => O.device.localToWorld(V(x, y, z))
  scene.updateMatrixWorld(true)
  const views = {
    body: [V(0, -.08, .09), 13.22, 10.9],
    implant: [local(.065, .015, .04), 2.71, 3.66],
    filter: [local(-.507, -.205, .19), 1.23, 1.47],
    cells: [local(.495, -.203, .18), 1.23, 1.46],
    kidney: [V(2.81, 2.60, 0), 5.18, 4.25],
    bladder: [V(-.005, -4.34, .05), 3.73, 4.22],
  }
  const pinSet = {
    body: [
      ['kidney', 'Kidney', V(3.68, 3.58, .20), 'right'],
      ['vessels', 'Blood vessels', V(.245, .38, .02), 'right'],
      ['implant', 'Implant', local(-.78, .01, .57), 'left'],
      ['bladder', 'Bladder', V(.715, -4.49, .24), 'right'],
      ['outlet', 'Drain to bladder', V(-1.145, -3.07, .765), 'left'],
    ],
    implant: [
      ['filter', 'Silicon filter', local(-.88, -.39, .31), 'bottom'],
      ['cells', 'Kidney cells', local(.85, -.39, .32), 'bottom'],
      ['inlet', 'Blood in', local(1.43, .57, .09), 'port'],
      ['vein', 'Blood return', local(1.43, .10, .1), 'port'],
      ['outlet', 'Drain to bladder', local(1.43, -.56, .085), 'port'],
    ],
    kidney: [
      ['cortex', 'Cortex', V(3.46, 4.075, .185), 'left'],
      ['medulla', 'Medulla', V(3.65, 2.79, .17), 'right'],
      ['pelvis', 'Renal pelvis', V(2.54, 2.41, .26), 'left'],
      ['ureter', 'Ureter', V(1.777, 1.526, .15), 'right'],
    ],
    bladder: [
      ['outlet', 'From device', V(-.775, -3.863, .38), 'left'],
      ['drain', 'Bladder', V(.633, -4.60, .12), 'right'],
    ],
    filter: [['silicon', 'Membrane', local(-.902, -.277, .245), 'left']],
    cells: [['tubules', 'Tubule cells', local(.942, -.244, .287), 'right']],
  }
  let ref = { target: views.body[0], dist: 23, yaw, pitch },
    animation = null
  const baseline = 0.5 / Math.tan((17 * Math.PI) / 180)
  const distance = (k) => Math.max(views[k][1], views[k][2] / camera.aspect) * baseline
  function preset(k) {
    return {
      target: views[k][0],
      dist: distance(k),
      yaw: k === 'implant' ? -.09 : k === 'kidney' ? -.075 : 0,
      pitch: k === 'implant' ? .095 : k === 'body' ? .012 : .024,
    }
  }
  function moveTo(k, instant = false) {
    if (!Object.hasOwn(views, k)) return
    const end = preset(k),
      from = { target: ref.target.clone(), dist: ref.dist, yaw: ref.yaw, pitch: ref.pitch }
    if (from.yaw > Math.PI || from.yaw < -Math.PI)
      from.yaw = Math.atan2(Math.sin(from.yaw), Math.cos(from.yaw))
    currentView = k
    setPins(k)
    announce(k)
    if (instant || lowMotion) {
      animation = null
      ref = end
    } else animation = { t0: performance.now(), time: 625, from, end }
    hot = true
    request()
  }
  function makePin([id, label, pos, side], i) {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = 'pin ' + side + (id === 'implant' ? ' hero-pin' : '')
    el.setAttribute('aria-label', label)
    el.innerHTML =
      '<span class="number">' + (i + 1) + '</span><span class="tag">' + label + '</span>'
    if (side === 'port') {
      el.classList.add('port-label', id)
      el.innerHTML = '<span>' + label + '</span>'
    }
    el.addEventListener('click', (e) => {
      e.stopPropagation()
      if (Object.hasOwn(views, id)) {
        moveTo(id)
      } else {
        pick(id)
      }
      for (let pin of pins) pin.el.classList.toggle('selected', pin.id === id)
    })
    screen.append(el)
    return { el, pos, id, side }
  }
  function setPins(v) {
    screen.replaceChildren()
    pins = pinSet[v].map(makePin)
  }
  function positionPins() {
    const hide = animation !== null || Math.cos(ref.yaw) < -.15
    let boxes = []
    for (let p of pins) {
      if (p.side === 'port') {
        const pp = p.pos.clone().project(camera),
          el = p.el,
          px = (pp.x + 1) * width * .5,
          py = (1 - pp.y) * height * .5
        el.hidden =
          hide || pp.z > 1 || pp.z < 0 || px < 0 || px > width + 6 || py < 0 || py > height
        if (!el.hidden) {
          const w = el.offsetWidth,
            h = el.offsetHeight
          let x = clamp(px + 12, 4, width - w - 5),
            y = py - h * .5
          const gap = clamp((.115 * height * baseline) / ref.dist, 7, 27)
          if (p.id === 'outlet') y = py + gap + (width < 530 ? 36 : 5)
          if (p.id === 'inlet') y = py - h - gap - 2
          if (p.id === 'vein' && width >= 530) y = py + gap + 2
          y = clamp(y, 1, height - h - 1)
          const clear = (a, b) =>
            b >= 1 &&
            b + h < height &&
            boxes.every(
              (r) => a + w + 4 <= r[0] || a >= r[2] + 4 || b + h + 4 <= r[1] || b >= r[3] + 4,
            )
          if (!clear(x, y)) {
            const step = p.id === 'inlet' ? -1 : 1
            for (let jump = 4; jump < height; jump += 4) {
              if (clear(x, y + step * jump)) {
                y += step * jump
                break
              }
              if (jump > 48 && clear(x, y - step * jump)) {
                y -= step * jump
                break
              }
            }
          }
          boxes.push([x, y, x + w, y + h])
          el.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
        }
        continue
      }
      let pp = p.pos.clone().project(camera)
      let x = (pp.x + 1) * width * .5,
        y = (1 - pp.y) * height * .5
      let e = p.el
      e.hidden =
        hide || pp.z > 1 || pp.z < 0 || x < 15 || x > width - 15 || y < 18 || y > height - 19
      if (e.hidden) continue
      e.style.transform = 'translate3d(' + Math.round(x - 15) + 'px,' + Math.round(y - 15) + 'px,0)'
      let side = p.side
      if (side === 'left' && x < 127) side = 'right'
      if (side === 'right' && width - x < 124) side = 'left'
      if (width < 445 && currentView === 'body' && p.id === 'implant') side = 'top'
      if (width < 390 && currentView === 'body' && p.id === 'kidney') side = 'left'
      if (width < 505 && currentView === 'body' && p.id === 'outlet') side = 'left'
      if (width < 550 && currentView === 'filter' && p.id === 'silicon') side = 'top'
      if (width < 550 && currentView === 'cells' && p.id === 'tubules') side = 'top'
      const w = p.el.children[1].offsetWidth
      const rect = (d) =>
        d === 'left'
          ? [x - w - 21, y - 14, x - 20, y + 14]
          : d === 'right'
            ? [x + 20, y - 14, x + 20 + w, y + 14]
            : [
                x - w / 2,
                y + (d === 'bottom' ? 26 : -54),
                x + w / 2,
                y + (d === 'bottom' ? 54 : -26),
              ]
      let chosen = null
      for (const dir of [side, 'right', 'left', 'bottom', 'top']) {
        const box = rect(dir)
        if (
          box[0] < 3 ||
          box[2] > width - 3 ||
          box[1] < 1 ||
          box[3] > height - 1 ||
          boxes.some(
            (b) => box[0] < b[2] + 2 && box[2] > b[0] - 2 && box[1] < b[3] + 2 && box[3] > b[1] - 2,
          )
        )
          continue
        chosen = dir
        boxes.push(box)
        break
      }
      e.classList.remove('right', 'left', 'top', 'bottom', 'bare')
      e.classList.add(chosen || 'bare')
      boxes.push([x - 16, y - 16, x + 16, y + 16])
    }
  }
  function applyCamera(now) {
    if (animation) {
      let a = animation,
        p = clamp((now - a.t0) / a.time),
        v = p < .5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3
      let ratio = a.end.dist / a.from.dist
      let shift = Math.abs(ratio - 1) < .005 ? v : (Math.pow(ratio, v) - 1) / (ratio - 1)
      ref = {
        target: mix(a.from.target, a.end.target, shift),
        dist: a.from.dist * ratio ** v,
        yaw: lerp(a.from.yaw, a.end.yaw, v),
        pitch: lerp(a.from.pitch, a.end.pitch, v),
      }
      if (p >= 1) {
        ref = a.end
        animation = null
      }
    }
    const { target, dist, yaw: theta, pitch: phi } = ref
    const u = V(Math.sin(theta) * Math.cos(phi), Math.sin(phi), Math.cos(theta) * Math.cos(phi))
    camera.position.copy(target).addScaledVector(u, dist)
    camera.lookAt(target)
    camera.updateMatrixWorld(true)
    const uncover = clamp(
      ((distance('body') - dist) / (distance('body') - distance('implant'))) * 2.65 - 1.53,
    )
    const active = target.distanceTo(views.implant[0]) < 2.6
    const cut = active ? uncover : 0
    D.lid.visible = cut < .988
    D.lid.position.set(-cut * 1.32, cut * .81, cut * .84)
    D.lid.scale.setScalar(Math.max(.002, 1 - cut))
    D.core.visible = cut > .02
    O.body.visible = !(active && cut > .985)
    O.grafts.visible = O.body.visible
    D.ports.visible = !O.body.visible
    positionPins()
  }
  const mouse = new T.Vector2(),
    caster = new T.Raycaster()
  function hit(e) {
    const r = canvas.getBoundingClientRect()
    mouse.x = ((e.clientX - r.left) / width) * 2 - 1
    mouse.y = 1 - ((e.clientY - r.top) / height) * 2
    caster.setFromCamera(mouse, camera)
    const targets = [
      ['implant', O.device],
      ['kidney', O.right],
      ['kidney', O.left],
      ['bladder', O.bladder],
    ]
    if (currentView === 'implant' || currentView === 'filter' || currentView === 'cells') {
      let p = new T.Vector3()
      if (caster.ray.intersectPlane(new T.Plane(V(0, 0, 1), -1.23), p)) {
        p = O.device.worldToLocal(p)
        if (p.y <= .13 && p.y > -.75 && Math.abs(p.x) < 1.1) moveTo(p.x < 0 ? 'filter' : 'cells')
        else pick('inlet')
      }
      return
    }
    for (let [key, obj] of targets)
      if (caster.intersectObject(obj, true).length) {
        moveTo(key)
        return
      }
  }
  const pointers = new Map()
  let previous = null,
    travel = 0,
    pinch = null
  function cancel() {
    if (animation) {
      ref = { ...animation.end, yaw: ref.yaw, pitch: ref.pitch }
      animation = null
    }
    hot = true
    request()
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = container
    if (w < 2 || h < 2) return
    if (width === w && height === h) return
    width = w
    height = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (animation) {
      ref = preset(currentView)
      animation = null
    } else ref.dist = distance(currentView)
    hot = true
    request()
  }
  const obs = new ResizeObserver(resize)
  obs.observe(container)
  function manual(q) {
    const min = distance('filter') * .51,
      max = distance('body') * 1.13
    if (currentView === 'body' && q < 0) {
      moveTo('implant')
      return
    }
    if (currentView === 'implant' && q > 0 && ref.dist >= distance('implant') * .95) {
      moveTo('body')
      return
    }
    if (
      ['kidney', 'bladder'].includes(currentView) &&
      q > 0 &&
      ref.dist >= distance(currentView) * .97
    ) {
      moveTo('body')
      return
    }
    if (
      ['filter', 'cells'].includes(currentView) &&
      q > 0 &&
      ref.dist >= distance(currentView) * .97
    ) {
      moveTo('implant')
      return
    }
    if (currentView === 'implant' && ref.dist < distance('implant') * .76 && q < 0) {
      moveTo(mouse.x > 0 ? 'cells' : 'filter')
      return
    }
    const cap = distance(currentView) * (currentView === 'body' ? 1.09 : 1.05)
    ref.dist = clamp(ref.dist * Math.exp(q), min, Math.min(max, cap))
    cancel()
  }
  let lock = 0
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY || e.shiftKey) return
      let q = e.ctrlKey ? e.deltaY : -e.deltaY
      if (
        ((currentView === 'body' && q > 0) ||
          (['filter', 'cells'].includes(currentView) &&
            q < 0 &&
            ref.dist <= distance('filter') * .52)) &&
        performance.now() > lock &&
        !animation &&
        !e.ctrlKey
      )
        return
      e.preventDefault()
      if (performance.now() < lock || animation) return
      mouse.x = ((e.clientX - canvas.getBoundingClientRect().left) / width) * 2 - 1
      manual(Math.sign(q) * clamp(Math.abs(q) * .0025, .14, .46))
      lock = performance.now() + (animation ? 670 : 85)
    },
    { passive: false },
  )
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    previous = [e.clientX, e.clientY]
    travel = 0
    pinch = null
    canvas.classList.add('moving')
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (pointers.size > 1) {
      const [a, b] = [...pointers.values()],
        l = Math.hypot(a[0] - b[0], a[1] - b[1])
      travel = 500
      if (pinch && l > 0 && !animation && Math.abs(Math.log(pinch / l)) > .025) {
        manual(Math.log(pinch / l))
        pinch = l
      }
      if (!pinch && l > 0) pinch = l
      previous = null
      return
    }
    if (previous) {
      const dx = e.clientX - previous[0],
        dy = e.clientY - previous[1]
      travel += Math.abs(dx) + Math.abs(dy)
      if (travel > 4) {
        ref.yaw -= dx * .009
        ref.pitch = clamp(ref.pitch + dy * .008, -1.36, 1.36)
        cancel()
      }
    }
    previous = [e.clientX, e.clientY]
  })
  for (const key of ['pointercancel', 'pointerup', 'lostpointercapture'])
    canvas.addEventListener(key, (e) => {
      if (!pointers.has(e.pointerId)) return
      if (key === 'pointerup' && travel < 5 && pointers.size === 1) hit(e)
      pointers.delete(e.pointerId)
      if (pointers.size === 0) {
        canvas.classList.remove('moving')
        previous = null
      }
    })
  canvas.addEventListener('keydown', (e) => {
    let k = e.key
    if (
      ![
        'ArrowRight',
        'ArrowLeft',
        'ArrowUp',
        'ArrowDown',
        '+',
        '=',
        '-',
        'Escape',
        'Home',
      ].includes(k)
    )
      return
    e.preventDefault()
    if (k === 'Escape' || k === 'Home') moveTo('body')
    else if (k === '+' || k === '=' || k === '-') manual(k === '-' ? .39 : -.39)
    else {
      ref.yaw += k === 'ArrowRight' ? .19 : k === 'ArrowLeft' ? -.19 : 0
      ref.pitch = clamp(
        ref.pitch + (k === 'ArrowUp' ? .13 : k === 'ArrowDown' ? -.13 : 0),
        -1.36,
        1.36,
      )
      cancel()
    }
  })
  function request() {
    if (!raf && inView && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function frame(t) {
    raf = 0
    if (!inView || document.hidden) return
    if (t - last < (renderer.software ? 1000 / 20 : animation ? 12 : 1000 / 31) && !hot) {
      request()
      return
    }
    let dt = last ? Math.max(0, (t - last) * .001) : 0
    last = t
    if (hot || animation) applyCamera(t)
    if (playing || hot || animation) updateFlow(playing ? dt : 0)
    renderer.render(scene, camera)
    hot = false
    if ((playing && settings.flow > 0) || animation) request()
  }
  document.addEventListener('visibilitychange', () => {
    last = 0
    if (!document.hidden) {
      hot = true
      request()
    }
  })
  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting
    last = 0
    if (inView) {
      hot = true
      request()
    }
  }).observe(container.closest('.workbench') || container)
  resize()
  moveTo('body', true)
  updateFlow(0)
  if (renderer.software && width && height) {
    applyCamera(0)
    renderer.render(scene, camera)
  }
  return {
    go: moveTo,
    set: (s) => {
      if (!settings.flow && s.flow > 0) last = 0
      settings = s
      updateFlow(0)
      hot = true
      request()
    },
    pause: (v) => {
      playing = !v
      last = 0
      updateFlow(0)
      hot = true
      request()
    },
    seek: (t) => {
      last = 0
      updateFlow(0, clamp(t))
      hot = true
      request()
    },
    playRate: (s) => {
      playback = s
      last = 0
      hot = true
      request()
    },
    isPlaying: () => playing,
    recenter: () => moveTo(currentView),
    zoom: (dir) => manual(dir * .37),
    rotate: (q) => {
      ref.yaw += q
      cancel()
    },
  }
}
