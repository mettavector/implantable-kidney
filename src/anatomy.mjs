import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const V = (x, y, z = 0) => new T.Vector3(x, y, z)
const TAU = Math.PI * 2
const color = (c, r = .44, m = 0, s = {}) =>
  new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...s })
const solid = (o, g, m, x = 0, y = 0, z = 0) => {
  const a = new T.Mesh(g, m)
  a.position.set(x, y, z)
  o.add(a)
  return a
}
const group = (o, pos = [0, 0, 0]) => {
  let a = new T.Group()
  o.add(a)
  a.position.set(...pos)
  return a
}
const ellipse = (o, x, y, z, w, h, d, m) => {
  let b = solid(o, new T.SphereGeometry(1, 32, 20), m, x, y, z)
  b.scale.set(w, h, d)
  return b
}
function curve(pts) {
  return new T.CatmullRomCurve3(
    pts.map((v) => V(...v)),
    false,
    'centripetal',
  )
}
function tube(o, points, r, m, n = 44, s = 12) {
  let c = points.isCurve || points instanceof T.CatmullRomCurve3 ? points : curve(points)
  const g = new T.TubeGeometry(c, n, Array.isArray(r) ? 1 : r, s, false)
  if (Array.isArray(r)) {
    const a = g.attributes.position,
      normal = g.attributes.normal,
      v = new T.Vector3()
    for (let i = 0; i <= n; i++) {
      const f = (i / n) * (r.length - 1),
        k = Math.floor(f),
        dist = r[k] + ((r[k + 1] ?? r[k]) - r[k]) * (f - k)
      const p = c.getPointAt(i / n)
      for (let j = 0; j <= s; j++) {
        let id = i * (s + 1) + j
        v.fromBufferAttribute(normal, id).multiplyScalar(dist).add(p)
        a.setXYZ(id, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
  }
  const mesh = solid(o, g, m)
  mesh.userData.curve = c
  return mesh
}
function mapSphere(parent, mat, half, fn) {
  const geom = new T.SphereGeometry(1, 72, 54, half ? Math.PI : 0, half ? Math.PI : TAU)
  let a = geom.attributes.position
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...fn(a.getX(i), a.getY(i), a.getZ(i)))
  geom.computeVertexNormals()
  return solid(parent, geom, mat)
}
function noiseTexture(seed, organ) {
  let c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d'),
    pixels = ctx.createImageData(512, 256),
    ar = pixels.data
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 512; i++) {
      const k = (j * 512 + i) * 4
      let d =
        (seed() - .5) * 20 +
        Math.cos((5 * j) / 256 + Math.sin(i * .04)) * 6 +
        3 * Math.sin(i * .16 + Math.sin(j * .31))
      ar[k] = 226 + d
      ar[k + 1] = 216 + d
      ar[k + 2] = 211 + d
      ar[k + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  for (let i = 0; i < 100; i++) {
    const x = seed() * 512,
      y = seed() * 256
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + 3, y - 4, x + 5, y - 1, x + 8, y - 9)
    ctx.strokeStyle = organ ? 'rgba(102,30,26,.13)' : 'rgba(189,67,62,.26)'
    ctx.lineWidth = .55
    ctx.stroke()
  }
  const m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  return m
}
function flatShape(o, coords, mat, z, thickness = .018) {
  const shape = new T.Shape(coords.map((p) => new T.Vector2(p[0], p[1])))
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSize: .012,
    bevelThickness: .008,
    bevelSegments: 2,
    curveSegments: 2,
  })
  return solid(o, geo, mat, 0, 0, z)
}
function tissue(parent, points, width, mat, z = .035) {
  let shape = new T.Shape()
  shape.moveTo(points[0][0], points[0][1])
  for (let i = 1; i < points.length; i += 3)
    shape.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2])
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelThickness: .019,
    bevelSize: .022,
    curveSegments: 10,
  })
  return solid(parent, g, mat, 0, 0, z)
}
function kidneyMap(x, y, z) {
  return [
    1.29 * x + .775 * Math.exp((-y * y) / .073) * Math.max(0, -x) ** 3 + .115 * y * y - .04 * y,
    2.075 * y,
    .97 * z * (1 - .13 * y),
  ]
}
function kidney(parent, cut, rng) {
  const tex = noiseTexture(rng, true)
  const flesh = color(0xc76251, .32, 0, { map: tex, bumpMap: tex, bumpScale: .025 })
  const edge = color(0x934338, .5),
    cortex = color(0xe5997a, .55, 0, { map: tex, bumpMap: tex, bumpScale: .018 })
  const cream = color(0xffdfb4, .44),
    papilla = color(0xf1bb90, .42)
  const med = color(0xb35046, .47),
    mid = color(0xcb6860, .47)
  const red = color(0xe85344, .34),
    blue = color(0x458ac1, .37)
  mapSphere(parent, flesh, cut, kidneyMap)
  if (!cut) {
    return
  }
  const boundary = Array.from({ length: 144 }, (_, i) =>
    kidneyMap(Math.cos((i * TAU) / 144), Math.sin((i * TAU) / 144), 0),
  )
  flatShape(parent, boundary, edge, -.014)
  flatShape(
    parent,
    boundary.map(([x, y]) => [x * .949, y * .966]),
    cortex,
    .007,
  )
  let sinus = tissue(
    parent,
    [
      [-.66, .44],
      [-.23, .75],
      [-.46, 1.26],
      [-.10, 1.29],
      [.22, 1.34],
      [.53, .57],
      [.56, .16],
      [.59, -.55],
      [.24, -1.2],
      [-.21, -1.2],
      [-.51, -1.21],
      [-.20, -.49],
      [-.62, -.38],
      [-.41, -.17],
      [-.43, .11],
      [-.66, .44],
    ],
    .018,
    papilla,
    .019,
  )
  const baseAngles = [2.12, 1.57, 1.01, .46, -.09, -.66, -1.23, -1.79, -2.27]
  const hub = [-.27, 0]
  const radial = (a, s = 1) => {
    let [x, y] = kidneyMap(Math.cos(a), Math.sin(a), 0)
    return [hub[0] + (x - hub[0]) * s, hub[1] + (y - hub[1]) * s]
  }
  const edgeRibs = [],
    edgeLight = [],
    cortStrokes = []
  for (let [i, a] of baseAngles.entries()) {
    const [x, y] = radial(a, .805 + rng() * .035)
    const tip = radial(a, .31 + rng() * .08),
      b1 = radial(a + .208, .778),
      b2 = radial(a - .206, .785)
    const f1 = radial(a + .22, .695),
      f2 = radial(a - .208, .68),
      m = radial(a, .87)
    tissue(
      parent,
      [
        tip,
        [tip[0] - .015, tip[1] + .015],
        f1,
        b1,
        [(b1[0] + m[0]) * .5, (b1[1] + m[1]) * .5],
        [(b2[0] + m[0]) * .5, (b2[1] + m[1]) * .5],
        b2,
        f2,
        [tip[0] - .01, tip[1] - .01],
        tip,
      ],
      .026,
      i % 3 ? med : mid,
      .048,
    )
    for (let j = -10; j <= 10; j++) {
      let [tx, ty] = radial(a + j * .0175, .76 + rng() * .036),
        u = .08 + rng() * .21
      let arr = rng() < .64 ? edgeRibs : edgeLight
      arr.push(tip[0] + u * (tx - tip[0]), tip[1] + u * (ty - tip[1]), .095, tx, ty, .095)
    }
    const [ex, ey] = tip
    tube(
      parent,
      [
        [-.48, -.17, .15],
        [-.19, ey * .49, .161],
        [ex, ey, .139],
      ],
      [.094, .053, .067],
      cream,
      15,
      9,
    )
    if (i + 1 < baseAngles.length) {
      let angle = (a + baseAngles[i + 1]) / 2
      for (let shift of [-.022, .026]) {
        let p2 = radial(angle + shift, .58),
          p3 = radial(angle + shift, .842)
        let mat = shift < 0 ? red : blue
        tube(
          parent,
          [
            [-.48, .006, .222],
            [-.18, ey * .33, .20],
            [...p2, .123],
            [...p3, .113],
          ],
          [.038, .023, .013],
          mat,
          19,
          7,
        )
        for (let j of [-1, 1]) {
          let pa = radial(angle + shift + .106 * j, .857),
            pb = radial(angle + shift + .22 * j, .854)
          tube(
            parent,
            [
              [...p3, .113],
              [...pa, .094],
              [...pb, .081],
            ],
            [.014, .006],
            mat,
            10,
            6,
          )
          for (let k = 1; k <= 4; k++) {
            let ax = angle + shift + j * k * .047
            tube(
              parent,
              [
                [...radial(ax, .853), .094],
                [...radial(ax + .008 * j, .905 + rng() * .036), .067],
              ],
              [.006, .0025],
              mat,
              3,
              4,
            )
          }
        }
      }
    }
  }
  for (let i = 0; i < 930; i++) {
    const ang = rng() * TAU
    let from = radial(ang, .858 + rng() * .055),
      to = radial(ang + .009 * (rng() - .5), .935 + rng() * .022)
    cortStrokes.push(...from, .053, ...to, .053)
  }
  for (const [ar, tint, opacity] of [
    [edgeRibs, 0xfaac8b, .47],
    [edgeLight, 0x752630, .35],
    [cortStrokes, 0x8d3b38, .27],
  ]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(ar, 3))
    parent.add(
      new T.LineSegments(geo, new T.LineBasicMaterial({ color: tint, transparent: true, opacity })),
    )
  }
  ellipse(parent, -.335, -.18, .184, .265, .315, .082, cream)
}
export {
  V,
  TAU,
  color,
  solid,
  group,
  ellipse,
  curve,
  tube,
  mapSphere,
  flatShape,
  tissue,
  kidney,
  noiseTexture,
  RoundedBoxGeometry,
}
