import assert from 'node:assert/strict'
import * as T from 'three'
import { buildDevice } from '../src/device.mjs'
import { tracers } from '../src/tracers.mjs'
import { simulate } from '../src/model.mjs'
const scene = new T.Scene(),
  O = { device: new T.Group() }
O.device.position.set(-2.97, -2.17, 1)
scene.add(O.device)
const D = buildDevice(
  O.device,
  () => 0.5,
  () => {},
)
const f = tracers(scene, O, D)
const pos = new T.Vector3(),
  mat = new T.Matrix4()
let examined = 0
for (const share of [0, 0.25, 0.5, 2.5, 5]) {
  let down = 0,
    vein = 0,
    feed = 0,
    noCross = 0
  for (let k = 0; k < 400; k++) {
    const n = f.update(1 / 18, simulate({ share }), 'implant')
    let near = false
    for (let i = 0; i < n; i++) {
      f.outer.getMatrixAt(i, mat)
      pos.setFromMatrixPosition(mat).sub(O.device.position)
      const r = mat.getMaxScaleOnAxis()
      assert(Math.abs(pos.x) + r < 1.26 && Math.abs(pos.y) + r < 0.9 && Math.abs(pos.z) + r < 0.43)
      examined++
      if (pos.y < 0) down++
      if (pos.y < 0 && pos.y > -0.5) near = true
      if (pos.x > 0.55 && pos.y < 0.18 && pos.y > 0) vein++
      if (pos.x > 0.55 && pos.y > 0.4) feed++
    }
    if (!near) noCross++
  }
  assert(vein > 0 && feed > 0)
  if (share === 0) assert.equal(down, 0)
  else assert(down > 0)
  if (share === 2.5) assert.equal(noCross, 0)
}
assert.equal(f.update(0.05, simulate({ pressure: 0 }), 'implant'), 0)
assert.equal(f.update(0.05, simulate(), 'implant', false), 0)
D.ports.visible = false
for (const view of ['body', 'kidney', 'bladder']) assert.equal(f.update(0.05, simulate(), view), 0)
console.log(
  'Verified ' +
    examined +
    ' particle positions. No exterior waste, no capture at zero, continuous baseline crossing.',
)
