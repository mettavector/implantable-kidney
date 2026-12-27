// The landing scene shares the device and the kidney cutaway with the 3D lab.
// Only scroll position moves this scene. The lab has its own independent clock.
import * as T from 'three'
import { group, solid, tube, kidney, color, V, TAU } from './anatomy.mjs'
import { batch, organs } from './organs.mjs'
import { buildDevice } from './device.mjs'
import { softwareView } from './soft.mjs'
const clamp = (t) => Math.max(0, Math.min(1, t))
function smooth(a, b, t) {
  let u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
function seed() {
  let z = 61505
  return () => (z = Math.imul(z, 16807) >>> 0) / 4294967296
}
function cylinder(o, m, x, y, z, r1, r2, len, axis = 'y', n = 48) {
  const part = solid(o, new T.CylinderGeometry(r1, r2, len, n), m, x, y, z)
  if (axis === 'x') part.rotation.z = -Math.PI / 2
  if (axis === 'z') part.rotation.x = Math.PI / 2
  return part
}
function fixture(o, m, x, y, z, r, diameter) {
  const part = solid(o, new T.TorusGeometry(r, diameter, 10, 64), m, x, y, z)
  part.rotation.y = Math.PI / 2
  return part
}
// An original studio reflection map. Light panels are reflected across the bevels.
function lightbox() {
  const w = 256,
    h = 128,
    pixels = new Uint8Array(w * h * 4)
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      const light = (a, b, s, t) => Math.exp(-Math.pow((u - a) / s, 6) - Math.pow((v - b) / t, 6))
      const neutral =
        .07 +
        .92 * light(.21, .6, .13, .058) +
        .72 * light(.80, .42, .021, .26) +
        .78 * light(.69, .73, .19, .09)
      const mint = .89 * light(.95, .5, .035, .24) + .5 * light(.41, .32, .12, .065)
      const warm = .90 * light(.55, .62, .025, .17)
      for (let c of [
        neutral + .6 * mint + warm,
        neutral + mint + .94 * warm,
        neutral + mint + .83 * warm,
      ])
        pixels[k++] = clamp(c) * 255
      pixels[k++] = 255
    }
  const map = new T.DataTexture(pixels, w, h)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}
function housing(scene) {
  const shell = group(scene),
    d = buildDevice(shell, seed(), () => {})
  d.ports.visible = false
  // Show the port bores and the metal retaining rings in the close-up.
  const metal = color(0xc6d2d6, .19, .89),
    pale = color(0xe7fffa, .26, .54),
    gasket = color(0x182b2f, .43, .28)
  for (let [y, r, tint] of [
    [.57, .105, 0xf2776b],
    [.10, .123, 0x589fe9],
    [-.56, .074, 0xf8bf6c],
  ]) {
    const sleeve = color(tint, .31, .22)
    cylinder(d.base, sleeve, 1.476, y, 0, r, r, .1, 'x')
    fixture(d.base, metal, 1.521, y, 0, r * .91, .014)
    fixture(d.base, sleeve, 1.481, y, 0, r * 1.04, .01)
    cylinder(d.base, gasket, 1.527, y, 0, r * .76, r * .76, .004, 'x')
  }
  for (let sx of [-1, 1])
    for (let sy of [-1, 1]) {
      const x = sx * 1.076,
        y = sy * .74
      const ring = solid(d.lid, new T.TorusGeometry(.046, .004, 8, 28), pale, x, y, .486)
      ring.rotation.z = sx * .37
      const slot = solid(d.lid, new T.BoxGeometry(.056, .009, .002), gasket, x, y, .487)
      slot.rotation.z = sy * .63
    }
  d.lid.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    if (!m.metalness) return
    if (m.color.getHex() === 0x2d595f) {
      m.color.setHex(0x173c3f)
      m.metalness = .44
      m.roughness = .22
    }
    if (m.color.getHex() === 0xc5d5d8) {
      m.roughness = .21
      m.metalness = .76
    }
  })
  batch(d.lid)
  batch(d.base)
  batch(d.core)
  return { shell, ...d }
}
function organ(scene) {
  const root = group(scene),
    part = group(root, [.25, 0, 0])
  kidney(part, true, seed())
  const red = color(0xd84e47, .38),
    blue = color(0x3d86bf, .39),
    gold = color(0xf1c888, .4)
  for (let [m, pts, r] of [
    [
      red,
      [
        [-2.02, .47, -.31],
        [-1.53, .38, -.17],
        [-1.03, .23, .062],
        [-.77, .13, .167],
        [-.46, .04, .263],
      ],
      [.151, .13, .074],
    ],
    [
      blue,
      [
        [-1.96, -.112, -.166],
        [-1.38, -.08, .097],
        [-.8, -.014, .257],
        [-.47, .004, .245],
      ],
      [.18, .136, .082],
    ],
    [
      gold,
      [
        [-.42, -.18, .179],
        [-.766, -.37, .116],
        [-1.04, -.92, .044],
        [-1.07, -1.75, -.045],
        [-1.04, -2.18, -.145],
      ],
      [.2, .124, .095],
    ],
  ])
    tube(part, pts, r, m, 48, 16)
  batch(part)
  return root
}
function dialyzer(scene, software) {
  const root = group(scene),
    drum = group(root)
  const soft = color(0xd8e8e9, .36, .17),
    edge = color(0xb6ccce, .27, .38),
    dark = color(0x21444c, .42, .31)
  const inCap = color(0xd5514c, .32, .17),
    outCap = color(0x3a80b6, .3, .23)
  const fibers = [0xffedce, 0xf0ceac, 0xffe9d3, 0xf5dbc7].map((h) => color(h, .5))
  // Cutaway bundle of hollow fibers, with a separate port at each end for fluid.
  cylinder(drum, fibers[2], 0, 0, 0, .389, .389, 2.56)
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TAU
    cylinder(
      drum,
      fibers[i % 4],
      .394 * Math.cos(a),
      0,
      .394 * Math.sin(a),
      .012,
      .012,
      2.57,
      'y',
      6,
    )
  }
  if (!software) {
    const glass = color(0xbedfef, .14, .15, {
      transparent: true,
      opacity: .18,
      depthWrite: false,
    })
    cylinder(drum, glass, 0, 0, 0, .458, .458, 2.58)
  }
  for (let s of [1, -1]) {
    const cap = s === 1 ? inCap : outCap
    for (const [y, r, h, m] of [
      [1.24, .47, .076, edge],
      [1.295, .49, .044, dark],
      [1.39, .49, .17, soft],
      [1.5, .487, .078, cap],
      [1.542, .485, .015, edge],
      [1.731, .154, .108, soft],
      [1.79, .18, .055, cap],
      [1.867, .12, .101, edge],
    ]) {
      cylinder(drum, m, 0, y * s, 0, r, r, h)
    }
    cylinder(drum, cap, 0, 1.61 * s, 0, s === 1 ? .15 : .483, s === 1 ? .483 : .15, .14)
    for (let j = 0; j < 52; j++) {
      const a = (TAU * j) / 52
      cylinder(
        drum,
        soft,
        .49 * Math.cos(a),
        s * 1.39,
        .49 * Math.sin(a),
        .01,
        .01,
        .14,
        'y',
        6,
      )
    }
    for (let [x, r, l, m] of [
      [.538, .133, .25, soft],
      [.691, .095, .15, edge],
      [.747, .12, .04, soft],
      [.804, .099, .08, dark],
    ]) {
      cylinder(drum, m, x, s * 1.006, 0, r, r, l, 'x')
    }
    if (!software) {
      tube(
        drum,
        [
          [0, s * 1.88, 0],
          [.025 * s, s * 2.12, .02],
          [.24 * s, s * 2.32, -.02],
          [.851 * s, s * 2.43, -.37],
          [1.4 * s, s * 2.12, -.86],
          [1.18 * s, s * .96, -1.09],
          [.71 * s, -s * .43, -.89],
        ],
        [.052, .049, .047],
        cap,
        56,
        14,
      )
    }
  }
  batch(drum)
  return root
}
// A pelvic transplant has its own vessels and ureter. Leave the two native
// kidneys in position. Both use the same closed view so the graft stands out.
function transplant(scene) {
  const g = group(scene),
    random = seed()
  const { right, left, grafts, body } = organs(g, random, () => {})
  grafts.visible = false
  body.remove(right)
  const native = group(body)
  native.position.copy(right.position)
  native.rotation.copy(right.rotation)
  kidney(native, false, random)
  for (const hub of [left, native])
    hub.traverse((o) => {
      if (o.isMesh) o.material.color.setHex(0x956966)
    })
  const donor = group(body, [-2.97, -2.05, .98])
  donor.scale.set(-.92, .92, .92)
  donor.rotation.z = .18
  kidney(donor, true, random)
  batch(donor)
  const artery = color(0xee554a, .34),
    vein = color(0x589de2, .32),
    ureter = color(0xf4c875, .44)
  tube(
    body,
    [
      [-.7, -1.71, -.28],
      [-1.03, -1.55, .45],
      [-1.61, -1.71, 1.12],
      [-2.57, -1.83, 1.22],
    ],
    [.121, .105, .081],
    artery,
    30,
    14,
  )
  tube(
    body,
    [
      [-.956, -2.112, .024],
      [-1.27, -2.07, .67],
      [-1.92, -2.024, 1.26],
      [-2.59, -2.025, 1.28],
    ],
    [.15, .129, .095],
    vein,
    30,
    14,
  )
  tube(
    body,
    [
      [-2.64, -2.26, 1.13],
      [-2.25, -2.42, 1.15],
      [-1.89, -3.08, .95],
      [-.98, -3.72, .58],
      [-.54, -4.12, .18],
    ],
    [.155, .086, .075, .076],
    ureter,
    32,
    14,
  )
  return g
}
function marks(root, points) {
  const ns = 'http://www.w3.org/2000/svg'
  const element = (name, values) => {
    const item = document.createElementNS(ns, name)
    for (const key in values) item.setAttribute(key, values[key])
    root.appendChild(item)
    return item
  }
  const items = points.map(([position, label, accent]) => {
    const path = element('path', {})
    const pin = element('circle', { r: 4.2, fill: accent, stroke: '#102627', 'stroke-width': 1.6 })
    const text = element('text', {})
    text.textContent = label
    return { path, pin, text, position: V(...position) }
  })
  return (camera, object, opacity, width, height, parts) => {
    root.style.opacity = opacity.toFixed(3)
    if (!opacity) return
    items.forEach(({ path, pin, text, position }, i) => {
      const v = position.clone().applyMatrix4(object.matrixWorld).project(camera)
      const x = ((1 + v.x) * width) / 2,
        y = ((1 - v.y) * height) / 2
      const right = i === 1
      const endX = parts ? width * (right ? .73 : .26) : width * .959
      const endY = parts
        ? height * .914
        : height * (root.id === 'graftMarks' ? [.283, .661, .828][i] : .31 + .161 * i)
      const base = parts ? endY - 21 : endY
      const stop = endX - text.getComputedTextLength() - 9
      pin.setAttribute('cx', x)
      pin.setAttribute('cy', y)
      path.setAttribute(
        'd',
        parts
          ? 'M' + x + ' ' + y + ' L' + x + ' ' + (base - 12) + ' L' + endX + ' ' + base
          : 'M' +
              x +
              ' ' +
              y +
              ' L' +
              (x + (stop - x) * .7) +
              ' ' +
              endY +
              ' L' +
              stop +
              ' ' +
              endY,
      )
      text.setAttribute('x', endX)
      text.setAttribute('y', parts ? endY : endY + 5)
      text.setAttribute('text-anchor', parts ? 'middle' : 'end')
    })
  }
}
export function prepareStudio(canvas) {
  let renderer,
    gl = null
  if (!new URLSearchParams(location.search).has('flat'))
    gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    : softwareView(canvas)
  canvas.dataset.renderer = gl ? 'WebGL2' : 'Canvas2D'
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, .04, 45)
  const source = gl ? lightbox() : null
  if (source) {
    scene.environment = source
    scene.environmentIntensity = .88
  }
  scene.add(new T.HemisphereLight(0xfffbf5, 0x8ebfc9, 1.205))
  for (const [xyz, h, power] of [
    [[-3, 6, 6], 0xfff6ec, 2.35],
    [[5, -3, 1], 0x9be2ed, 1.7],
    [[2, 5, -4], 0xe0fbff, 3.85],
    [[-5, -1, 0], 0x93d1c0, .85],
  ]) {
    let lamp = new T.DirectionalLight(h, power)
    lamp.position.set(...xyz)
    scene.add(lamp)
  }
  let device = housing(scene),
    natural,
    filter,
    transplanted
  const svg = canvas.nextElementSibling
  const ports = marks(svg.querySelector('#portMarks'), [
    [[1.525, .57, .02], 'Blood in', '#ff9990'],
    [[1.53, .1, .018], 'Blood return', '#86c5ff'],
    [[1.52, -.56, .012], 'To bladder', '#ffd589'],
  ])
  const parts = marks(svg.querySelector('#partMarks'), [
    [[-.526, -.28, .25], 'Silicon filter', '#a3dcff'],
    [[.526, -.28, .27], 'Living cells', '#a4ecc3'],
  ])
  const grafts = marks(svg.querySelector('#graftMarks'), [
    [[2.88, 2.7, .93], 'Original kidney', '#e0b8ac'],
    [[-3.22, -2.39, 1.36], 'Donor kidney', '#b9ffe4'],
    [[.26, -4.63, .24], 'Bladder', '#ffe5b6'],
  ])
  let w = 0,
    h = 0
  function draw(p) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (width < 2 || height < 2) return
    if (w !== width || h !== height) {
      w = width
      h = height
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1, Math.sqrt(1780000 / (w * h))))
      renderer.setSize(w, h, false)
      // Software fallback normally sets the pixel buffer directly.
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    camera.position.set(p * .069, 0, 7.42)
    camera.lookAt(0, 0, 0)
    const span = 2 * Math.tan((31 * Math.PI) / 360) * camera.position.z
    const compact = matchMedia('(max-width:800px)').matches
    const heightLimit = compact ? 1 : .87
    const size = span * Math.min(heightLimit, camera.aspect)
    const slide = (center) => smooth(.08, .987, Math.abs(p - center))
    const organMove = slide(1),
      dialMove = slide(2)
    if (organMove < 1 && !natural) natural = organ(scene)
    if (dialMove < 1 && !filter) filter = dialyzer(scene, !gl)
    if (natural) {
      natural.visible = organMove < 1
      natural.position.set(0, Math.sign(p - 1) * span * 1.02 * organMove, 0)
      natural.rotation.set(.06, -.29 + (p - 1) * 1.12, .119 - (p - 1) * .56)
      natural.scale.setScalar(Math.min(size * .229, span * heightLimit * .19))
    }
    if (filter) {
      filter.visible = dialMove < 1
      filter.position.set(0, Math.sign(p - 2) * span * 1.02 * dialMove, 0)
      filter.rotation.set(-.15, -.54 + (p - 2) * 1.2, -.45 + .53 * (p - 2))
      filter.scale.setScalar(Math.min(size * .236, span * heightLimit * .177))
    }
    const graftMove = slide(3)
    if (graftMove < 1 && !transplanted) transplanted = transplant(scene)
    if (transplanted) {
      transplanted.visible = graftMove < 1
      transplanted.rotation.set(-.025, (p - 3) * .59, -.014)
      transplanted.scale.setScalar(Math.min(size * .069, span * heightLimit * .068))
      transplanted.position.set(
        -span * camera.aspect * .105,
        Math.sign(p - 3) * span * graftMove,
        0,
      )
    }
    const first = p < 1.5
    const outside = slide(first ? 0 : 4) * (p > 4 ? 0 : 1)
    const opening = smooth(4.015, 4.96, p)
    const face = smooth(3.96, 4.86, p)
    const deviceSize = first ? .292 : .246 + face * .052
    device.shell.visible = outside < 1
    device.shell.rotation.set(
      first ? -.545 + p * .37 : -.22 + face * .29,
      first ? -.588 - p * 1.25 : -.81 - (4 - Math.min(p, 4)) * .97 + face * .81,
      first ? .29 - p * .58 : .025 + Math.sin(face * Math.PI) * .19,
      'YXZ',
    )
    device.shell.position.set(
      first ? -.01 * size : (-.134 + .111 * face) * size,
      (first ? .99 : -.99) * span * outside + (first ? 0 : -.047 * size * face),
      0,
    )
    device.shell.scale.setScalar(size * deviceSize)
    device.core.visible = opening > .001
    device.lid.visible = opening < 1
    device.lid.position.set(.49 * opening, opening * (2.92 + (span / size) * 1.48), .9 * opening)
    device.lid.rotation.x = -opening * .38
    device.lid.rotation.z = opening * .14
    renderer.render(scene, camera)
    const pinOpacity = smooth(3.84, 3.995, p) * (1 - smooth(4.01, 4.22, p))
    ports(camera, device.shell, pinOpacity, w, h, false)
    parts(camera, device.shell, smooth(4.74, 4.97, p), w, h, true)
    if (transplanted)
      grafts(camera, transplanted, 1 - smooth(.04, .22, Math.abs(p - 3)), w, h, false)
  }
  return draw
}
