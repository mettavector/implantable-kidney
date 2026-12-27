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
  RoundedBoxGeometry,
} from './anatomy.mjs'
import { batch } from './organs.mjs'
const block = (o, m, x, y, z, w, h, d, r = .025) =>
  solid(o, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z)
const axial = (o, x, y, z, r, len, m, align = 'x') => {
  const mesh = solid(o, new T.CylinderGeometry(r, r, len, 30), m, x, y, z)
  if (align === 'x') mesh.rotation.z = Math.PI / 2
  if (align === 'z') mesh.rotation.x = Math.PI / 2
  return mesh
}
export function buildDevice(o, rng, addRoute) {
  const titanium = color(0xb3c6cd, .33, .54),
    pearl = color(0xe2eeec, .34, .23),
    dark = color(0x204048, .49, .26),
    teal = color(0x78c9be, .45, .22),
    ink = color(0x284e57, .42, .16)
  const body = group(o),
    core = group(o),
    lid = group(o)
  const alum = color(0x638992, .36, .55),
    seal = color(0x112f3d, .51, .04)
  block(body, titanium, 0, 0, -.22, 2.56, 1.90, .46, .17)
  block(body, seal, 0, 0, -.014, 2.547, 1.888, .122, .057)
  block(body, pearl, 0, 0, .02, 2.529, 1.872, .103, .05)
  block(body, dark, -.014, 0, .078, 2.379, 1.70, .07, .034)
  for (let x of [-1.15, 1.15])
    for (let y of [-.818, .818]) {
      axial(body, x, y, .133, .053, .064, titanium, 'z')
      block(body, ink, x, y, .166, .061, .013, .004, .001).rotation.z = .78
    }
  const blood = color(0xc94543, .35),
    vein = color(0x367ac3, .34),
    eff = color(0xdda139, .36)
  for (let [y, m, r] of [
    [.57, blood, .105],
    [.10, vein, .123],
    [-.56, eff, .074],
  ]) {
    axial(body, 1.278, y, .0, r + .035, .221, alum)
    axial(body, 1.365, y, .0, r + .018, .095, m)
    for (let x of [1.309, 1.342, 1.414]) axial(body, x, y, .0, r + .026, .019, pearl)
    axial(body, 1.436, y, 0, r, .056, m)
  }
  batch(body)
  // Transparent plumbing is schematic. The upper U bend brings blood back past both stages.
  const bIn = [
    [1.46, .57, 0],
    [1.23, .57, .004],
    [1.06, .57, .17],
    [.84, .57, .187],
    [-.784, .57, .187],
    [-.952, .513, .187],
    [-1.011, .341, .187],
    [-.945, .162, .187],
    [-.82, .105, .187],
    [.014, .105, .187],
  ]
  const bOut = [
    [.014, .105, .187],
    [.81, .105, .187],
    [1.028, .105, .179],
    [1.209, .102, .014],
    [1.46, .10, 0],
  ]
  const down = [
    [-.854, -.515, .159],
    [-.604, -.54, .165],
    [.79, -.54, .165],
    [1.05, -.54, .163],
    [1.238, -.56, .02],
    [1.46, -.56, 0],
  ]
  for (let [p, tint, r, k, count, particle] of [
    [bIn, 0xe95854, .092, 'flow', 14, 0xffaf90],
    [bOut, 0x4a8fcd, .092, 'venous', 7, 0xffb7a7],
    [down, 0xeab451, .063, 'out', 6, 0x8ce8ea],
  ]) {
    const c = curve(p)
    tube(
      core,
      c,
      r,
      color(tint, .37, .07, { transparent: true, opacity: .49, depthWrite: false }),
    )
    addRoute(core, c, k, particle, r * .56, count, k === 'out' ? 'water' : 'rbc')
  }
  const metallic = color(0x9cdbde, .29, .38)
  const lip = color(0x4aa6b5, .32, .22)
  const cellMat = color(0x7ccca8, .42, .01),
    nucleus = color(0x236759, .39)
  for (let side of [-1, 1]) {
    const x = side * .526
    block(core, ink, x, -.283, .12, .896, .414, .071, .026)
    for (let y of [-.44, -.089]) block(core, alum, x, y, .167, .91, .043, .12, .02)
    for (let sx of [-.445, .445])
      block(core, alum, x + sx, -.265, .167, .026, .368, .10, .012)
    for (let j = 0; j < 10; j++) {
      const cx = x - .362 + j * .0805
      if (side < 0) {
        for (let row = 0; row < 3; row++) {
          const cy = -.152 - row * .108
          block(core, row === 1 ? lip : metallic, cx, cy, .215, .053, .101, .036, .012)
          block(core, dark, cx, cy, .232, .012, .07, .014, .004)
        }
      } else {
        for (let row = 0; row < 3; row++) {
          const cy = -.154 - row * .105
          const zz = .212 + (rng() - .5) * .01
          ellipse(core, cx, cy, zz, .044, .059, .049, cellMat)
          ellipse(core, cx + .006, cy - .005, zz + .038, .018, .022, .014, nucleus)
        }
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -.8075 + i * .161
    let q = curve([
      [x, .097, .213],
      [x, -.017, .287],
      [x, -.265, .29],
      [x, -.47, .267],
      [x + .105, -.539, .202],
    ])
    addRoute(core, q, 'filtered', 0x93f6fc, .024, 2, 'water')
    let y = .232 + i * .201
    let c = curve([
      [y - .024, -.535, .167],
      [y, -.435, .276],
      [y, -.25, .303],
      [y, -.025, .276],
      [y + .07, .104, .205],
    ])
    addRoute(core, c, 'reclaimed', 0xb0ffe2, .023, 2, 'water')
  }
  const ports = group(o)
  for (let [y, m, r, key, tint] of [
    [.57, blood, .105, 'flow', 0xffb69b],
    [.10, vein, .123, 'venous', 0xabeaff],
    [-.56, eff, .074, 'out', 0xffea9d],
  ]) {
    let pts =
      key === 'flow'
        ? [
            [4, y, 0],
            [1.435, y, 0],
          ]
        : [
            [1.435, y, 0],
            [4, y, 0],
          ]
    let ext = tube(ports, pts, r, m, 10, 15)
    addRoute(ports, ext.userData.curve, key, tint, r + .006, 5, 'ring')
  }
  batch(ports)
  const top = color(0xc5d5d8, .31, .46),
    gloss = color(0x2d595f, .26, .28)
  block(lid, top, 0, 0, .319, 2.557, 1.90, .276, .129)
  block(lid, pearl, 0, 0, .451, 2.361, 1.704, .035, .017)
  block(lid, gloss, -.002, .054, .483, 1.962, 1.233, .063, .03)
  for (let i = 0; i < 9; i++)
    block(lid, metallic, -.814 + i * .089, .065, .519, .047, .813, .029, .012)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 6; j++)
      axial(lid, .203 + i * .137, -.287 + j * .132, .52, .052, .024, teal, 'z')
  for (let i of [-1, 1])
    block(lid, i === 1 ? teal : lip, i * .53, -.697, .491, .654, .043, .039, .019)
  for (let s of [-1, 1])
    for (let j of [-1, 1]) axial(lid, s * 1.076, j * .74, .474, .047, .027, alum, 'z')
  batch(lid)
  return { lid, core, ports, base: body, plumbing: { bIn, bOut, down } }
}
