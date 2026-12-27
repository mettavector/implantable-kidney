import { strict as assert } from 'node:assert'
import { simulate, options } from '../src/model.mjs'
import { N, portions, crosses } from '../src/tracers.mjs'
const near = (a, b, tol = 1e-10) => assert.ok(Math.abs(a - b) < tol, a + ' ≠ ' + b)
const ids = Array.from({ length: N }, (_, i) => i)
let prev = [],
  cnt = 0
for (let j = 0; j <= 20; j++) {
  const r = portions(j / 4),
    out = ids.filter((i) => crosses(i, r.removed))
  assert.equal(out.length, j)
  assert.ok(prev.every((x) => out.includes(x)))
  prev = out
  assert.equal(r.removed + r.retained, N)
  for (let flow = 0; flow <= 600; flow += 25) {
    const share = j / 4
    const res = simulate({ pressure: flow / 5, share })
    let c = 1
    near(res.speed, flow / 400)
    near(res.flow, flow)
    near(res.pressure, flow * 0.2)
    // Independent midpoint integration in one-minute increments, at fixed volume.
    for (let min = 0; min < 1440; min++) {
      const d = (10 - (c * flow * share) / 100) / 40000
      c += (10 - ((c + d / 2) * flow * share) / 100) / 40000
    }
    near(c, res.waste, 1e-7)
    for (let recover = 0; recover <= 98; recover++) {
      let v = simulate({ flow, share, recover })
      near(v.venous + v.toBladder, flow)
      near(v.toBladder + v.returned, v.filtered)
      near(v.liters, (v.toBladder * 1440) / 1000)
      near(v.waste, res.waste)
      near(v.level(0), 1)
      assert.ok(v.liters >= 0 && v.waste > 0)
      cnt++
    }
  }
}
near(simulate().waste, 1)
near(simulate().liters, 1.44)
near(simulate({ share: 0 }).waste, 1.36)
near(simulate({ share: 0 }).liters, 0)
near(simulate({ recover: 65 }).liters, 5.04)
near(simulate({ share: 0.5 }).filtered, 2)
console.log(cnt + ' water balances, 525 tracer integrals, 21 split sets passed')
