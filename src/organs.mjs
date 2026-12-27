import * as T from 'three'
import {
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
} from './anatomy.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function batch(container) {
  const parts = new Map()
  container.updateWorldMatrix(true, true)
  const inv = container.matrixWorld.clone().invert()
  container.traverse((obj) => {
    if (!obj.isMesh || obj.material.transparent || Array.isArray(obj.material) || obj.userData.live)
      return
    let bin = parts.get(obj.material)
    if (!bin) parts.set(obj.material, (bin = []))
    bin.push(obj)
  })
  for (let [mat, bin] of parts)
    if (bin.length > 1) {
      const gs = bin.map((o) => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
        return g
      })
      const merged = mergeGeometries(gs, false)
      if (merged) {
        solid(container, merged, mat)
        for (let o of bin) o.removeFromParent()
      }
      for (let g of gs) g.dispose()
    }
}
export function organs(scene, rng, addRoute) {
  const body = group(scene),
    left = group(body, [-2.85, 2.22, -.02]),
    right = group(body, [2.85, 2.71, 0])
  left.scale.x = -1
  left.rotation.z = -.166
  left.rotation.y = .28
  right.rotation.z = .14
  right.rotation.y = -.08
  kidney(left, false, rng)
  kidney(right, true, rng)
  batch(right)
  const vessel = group(body)
  const art = color(0xe9514e, .35),
    vein = color(0x408cd9, .31),
    collect = color(0xeec185, .48),
    sinew = color(0xdb836e, .39)
  const trunkA = [
    [.28, 5.8, -.39],
    [.3, 4, -.42],
    [.25, 2.5, -.46],
    [.22, .75, -.36],
    [.17, -.65, -.32],
  ]
  const trunkV = [
    [-.34, 5.8, -.012],
    [-.35, 3.2, -.1],
    [-.35, 1.68, -.097],
    [-.31, .36, -.075],
    [-.26, -.72, -.053],
  ]
  tube(vessel, trunkA, [.245, .214, .19], art, 54, 18)
  tube(vessel, trunkV, [.296, .274, .233], vein, 54, 18)
  for (let [x, y, z, r, m] of [
    [.28, 5.795, -.39, .238, 0x892126],
    [-.34, 5.795, -.012, .282, 0x123e74],
  ])
    ellipse(body, x, y, z, r, .032, r, color(m))
  for (let s of [-1, 1]) {
    let k = s > 0 ? 2.71 : 2.22
    let end = s > 0 ? .11 : -.14
    tube(
      vessel,
      [
        [.26, 2.97, -.437],
        [s * .86, k + .23, -.36],
        [s * 1.42, k + .185, -.094],
        [s * 2.13, k + .12, .216],
        [s * 2.51, k + .075, .255],
      ],
      [.132, .116, .098, .056],
      art,
      47,
      14,
    )
    tube(
      vessel,
      [
        [-.35, 2.46, -.036],
        [s * .92, k - .025, .092],
        [s * 1.58, k - .113, .255],
        [s * 2.13, k - .036, .314],
        [s * 2.48, k + .006, .27],
      ],
      [.167, .144, .111, .057],
      vein,
      46,
      15,
    )
    tube(
      vessel,
      [
        [s * 2.54, k - .248, end],
        [s * 2.137, k - .362, .05],
        [s * 1.828, k - .79, .045],
        [s * 1.75, .48, .07],
        [s * 1.66, -.86, .012],
        [s * 1.54, -2.6, .056],
        [s * 1.21, -3.61, .124],
        [s * .758, -4.24, .045],
      ],
      [.202, .105, .079, .076, .086],
      collect,
      72,
    )
    const a =
      s < 0
        ? [
            [.17, -.65, -.32],
            [-.29, -1.12, -.31],
            [-.7, -1.71, -.28],
            [-1.19, -2.95, -.31],
            [-1.47, -3.16, -.47],
          ]
        : [
            [.17, -.65, -.32],
            [.72, -1.16, -.26],
            [1.03, -1.85, -.2],
            [1.28, -2.72, -.31],
            [1.56, -3.07, -.54],
          ]
    const v =
      s < 0
        ? [
            [-.26, -.72, -.053],
            [-.618, -1.275, .002],
            [-.956, -2.112, .024],
            [-1.42, -2.815, -.064],
            [-1.81, -3.031, -.293],
          ]
        : [
            [-.26, -.72, -.053],
            [.15, -1.08, -.06],
            [.63, -1.78, .008],
            [.94, -2.682, -.022],
            [1.075, -3.19, -.202],
          ]
    tube(vessel, a, [.168, .154, .129], art)
    tube(vessel, v, [.207, .18, .156], vein)
  }
  ellipse(vessel, .17, -.65, -.32, .193, .192, .19, art)
  ellipse(vessel, -.26, -.72, -.053, .231, .23, .225, vein)
  const bladder = group(body, [0, -4.47, .105])
  let tex = noiseTexture(rng, false)
  let wall = color(0xec9780, .38, 0, { map: tex, bumpMap: tex, bumpScale: .035 })
  const bShape = (x, y, z) => [x * 1.16 * (1 + .24 * y), y * .995, z * .87 * (1 + .23 * y)]
  mapSphere(bladder, wall, true, bShape)
  const border = Array.from({ length: 94 }, (_, i) =>
    bShape(Math.cos((TAU * i) / 94), Math.sin((TAU * i) / 94), 0),
  )
  flatShape(bladder, border, sinew, -.01)
  flatShape(
    bladder,
    border.map(([x, y]) => [x * .89, y * .875]),
    color(0xffc6a1),
    .012,
  )
  flatShape(
    bladder,
    border.map(([x, y]) => [x * .79, y * .77]),
    color(0xc86f5f),
    .034,
  )
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * TAU,
      end = rng() * .31 + .32,
      pts = []
    for (let i = 0; i < 7; i++) {
      const p = a + Math.sin(i * 2.34 + j) * .035,
        sh = bShape(Math.cos(p), Math.sin(p), 0),
        r = .82 - ((.82 - end) * i) / 6
      pts.push([sh[0] * r, sh[1] * r, .071])
    }
    tube(bladder, pts, [.028, .011], wall, 13, 6)
  }
  for (let s of [-1, 1]) {
    tube(
      bladder,
      [
        [s * .78, .24, .011],
        [s * .63, .04, .093],
        [s * .53, -.13, .133],
      ],
      [.089, .064],
      collect,
      12,
      8,
    )
    ellipse(bladder, s * .53, -.135, .128, .045, .048, .019, color(0x905848))
  }
  tube(
    bladder,
    [
      [0, -.69, .068],
      [0, -.98, .012],
      [0, -1.23, .013],
      [0, -1.575, .029],
    ],
    [.194, .142, .126],
    wall,
  )
  batch(bladder)
  batch(vessel)
  const device = group(scene, [-2.97, -2.17, 1.0])
  const A = [
    [-.7, -1.71, -.28],
    [-.78, -1.59, .27],
    [-1.04, -1.523, .89],
    [-1.288, -1.6, 1],
    [-1.52, -1.6, 1],
  ]
  const B = [
    [-1.52, -2.07, 1],
    [-1.231, -2.07, 1],
    [-1.035, -2.056, .86],
    [-.934, -2.048, .483],
    [-.956, -2.112, .024],
  ]
  const U = [
    [-1.52, -2.73, 1],
    [-1.277, -2.729, 1],
    [-1.085, -2.885, .942],
    [-1.028, -3.478, .75],
    [-.738, -3.879, .31],
    [-.51, -4.05, .203],
  ]
  const grafts = group(scene)
  const ports = [
    [A, art, .107, 'flow', 0xffcab5],
    [B, vein, .123, 'venous', 0xbdeeff],
    [U, color(0xffbd52), .078, 'out', 0xfff1b0],
  ]
  for (let [points, mat, r, key, tint] of ports) {
    const m = tube(grafts, points, r, mat, 32, 14)
    addRoute(grafts, m.userData.curve, key, tint, r + .007, 3, 'ring')
  }
  return { body, device, grafts, right, left, bladder, plumbing: {} }
}
