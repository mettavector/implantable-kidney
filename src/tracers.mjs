import * as T from 'three'
import { curve } from './anatomy.mjs'
export const N = 400
export function portions(share) {
  const removed = Math.round(share * 4)
  return { removed, retained: N - removed }
}
export function crosses(id, amount) {
  // Even spacing at 2.5%, with a nested subset as filtration drops.
  const lane = id % 40,
    slot = Math.floor(id / 40)
  return [0, 6, 2, 8, 4, 1, 7, 3, 9, 5][slot] + 10 * ((lane * 19 + 20) % 40) < amount
}
function samplePath(a) {
  const path = curve(a)
  return path.getSpacedPoints(260)
}
export function tracers(scene, O, D) {
  const { bIn, bOut, down } = D.plumbing
  const join = [-.565, .105, .187]
  // All visible paths start and end inside the housing, including the drain.
  const inlet = samplePath([[1.13, .57, .125], ...bIn.slice(2, -1), join])
  const venous = samplePath([join, bIn.at(-1), ...bOut.slice(1, -2), [1.13, .10, .111]])
  const across = [
    join,
    [-.565, -.025, .28],
    [-.565, -.262, .303],
    [-.565, -.437, .256],
    [-.521, -.538, .19],
    [-.215, -.54, .165],
    ...down.slice(2, -2),
    [1.13, -.56, .10],
  ]
  const transfer = samplePath(across.slice(0, 5)),
    drain = samplePath(across.slice(4))
  const device = transfer.concat(drain.slice(1))
  const a = new T.Object3D()
  const kernel = new T.OctahedronGeometry(1, 0)
  const fill = new T.MeshBasicMaterial({
    color: 0xffdd65,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const outline = new T.MeshBasicMaterial({
    color: 0x663614,
    toneMapped: false,
    transparent: true,
    opacity: .63,
    depthWrite: false,
    depthTest: false,
  })
  const outer = new T.InstancedMesh(kernel, outline, N),
    inner = new T.InstancedMesh(kernel, fill, N)
  for (const [i, m] of [outer, inner].entries()) {
    m.renderOrder = 14 + i
    m.frustumCulled = false
    scene.add(m)
    m.userData.tracer = true
  }
  const traceMesh = new T.Mesh(
    new T.TubeGeometry(curve(across), 98, .009, 7, false),
    new T.MeshBasicMaterial({
      color: 0xffd35a,
      opacity: .83,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  )
  traceMesh.renderOrder = 12
  O.device.add(traceMesh)
  const flecks = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({
      color: 0xfff2a3,
      toneMapped: false,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
    80,
  )
  flecks.renderOrder = 13
  flecks.frustumCulled = false
  scene.add(flecks)
  let head = 82
  function update(dt, s, current, front = true) {
    const zoom = D.ports.visible && front
    const { removed } = portions(s.flow === 0 ? 0 : s.share)
    const stepRate = 18 * s.speed
    // Each cycle contains exactly four hundred equal portions. A uniform incoming stream
    // divides once. Portion IDs that do not cross keep travelling in the venous channel.
    head += dt * stepRate
    head -= Math.floor(head / N) * N
    const fork = 52,
      filteredDuration = 114,
      returnDuration = 28
    const pulse = zoom && removed > 0
    traceMesh.visible = pulse
    flecks.visible = pulse
    let n = 0,
      nTail = 0
    for (let i = 0; i < Math.ceil(fork + filteredDuration); i++) {
      const id = (Math.floor(head) - i + N) % N
      const el = (head % 1) + i - fork,
        extracted = el >= 0 && crosses(id, removed)
      if (!zoom || s.flow === 0 || el >= (extracted ? filteredDuration : returnDuration)) continue
      const ar = el < 0 ? inlet : extracted ? device : venous
      const f =
        el < 0
          ? 1 + el / fork
          : !extracted
            ? el / returnDuration
            : el <= 62
              ? (.5 * el) / 62
              : .5 + (.5 * (el - 62)) / (filteredDuration - 62)
      const j = f * (ar.length - 1),
        k = Math.floor(j)
      a.position.copy(ar[k]).lerp(ar[k + 1] || ar[k], j - k)
      if (!extracted)
        a.position.y += .037 * Math.sin(id * 2.072) * Math.min(1, Math.abs(el) * .27)
      a.position.add(O.device.position)
      const r = extracted ? .046 : .0148
      const zoomed = zoom && ['filter', 'cells'].includes(current)
      a.scale.setScalar(r * (zoomed ? .84 : 1))
      a.rotation.set(.17, .18, Math.PI / 4)
      a.updateMatrix()
      inner.setMatrixAt(n, a.matrix)
      a.scale.multiplyScalar(1.38)
      a.updateMatrix()
      outer.setMatrixAt(n, a.matrix)
      n++
      if (extracted && pulse) {
        for (let z = 1; z <= 7; z++) {
          const tail = Math.max(0, f - .008 * z) * (ar.length - 1),
            k = Math.floor(tail)
          a.position
            .copy(ar[k])
            .lerp(ar[k + 1] || ar[k], tail - k)
            .add(O.device.position)
          a.scale.setScalar(.017 * (1 - z / 9))
          a.updateMatrix()
          flecks.setMatrixAt(nTail++, a.matrix)
        }
      }
    }
    for (const m of [outer, inner]) {
      m.count = n
      m.instanceMatrix.needsUpdate = true
      m.visible = zoom && n > 0
    }
    flecks.count = nTail
    flecks.instanceMatrix.needsUpdate = true
    return n
  }
  return { update, inner, outer }
}
