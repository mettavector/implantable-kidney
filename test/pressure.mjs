import assert from 'node:assert/strict'
import { reference, steps, atSD, reading, allowed, zScore } from '../src/pressure.mjs'
import { simulate } from '../src/model.mjs'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)
const labels = [
  [115, 70, 'Normal range'],
  [119.9, 79.9, 'Normal range'],
  [120, 79, 'Elevated range'],
  [120, 80, 'Stage 1 range'],
  [130, 77, 'Stage 1 range'],
  [116, 90, 'Stage 2 range'],
  [140, 80, 'Stage 2 range'],
  [89, 63, 'Low example'],
  [126, 59, 'Mixed high and low values'],
]
for (const [s, d, l] of labels) assert.equal(reading(s, d).category, l)
assert.equal(reading(70, 70), null)
assert.equal(reading(60, 70), null)
assert.deepEqual(
  steps.map((n) => atSD('sys', n)),
  [86.8, 106.1, 125.4, 144.7, 164],
)
assert.deepEqual(
  steps.map((n) => atSD('dia', n)),
  [46.6, 59.1, 71.6, 84.1, 96.6],
)
for (const k of Object.keys(reference)) for (const z of steps) near(zScore(k, atSD(k, z)), z)
let count = 0
for (let s = 80; s <= 170; s++) {
  let last = 0
  for (let d = 40; d <= 105; d++) {
    assert.equal(allowed('sys', s, s, d), s > d)
    assert.equal(allowed('dia', d, s, d), s > d)
    if (s <= d) continue
    const cuff = reading(s, d),
      m = simulate({}, 24, cuff)
    near(cuff.mean, d + (s - d) / 3)
    near(m.pressure, cuff.mean - 5)
    near(m.flow, 5 * (cuff.mean - 5))
    near(m.flow, m.venous + m.toBladder)
    near(m.speed, m.flow / 400)
    near(m.filtered, m.flow / 40)
    assert(m.flow > last)
    last = m.flow
    count++
  }
}
near(simulate({}, 24, reading(115, 70)).flow, 400)
near(simulate({}, 24, reading(120, 80)).flow, 441 + 2 / 3)
console.log(count + ' ordered cuff pairs, 9 boundary examples and all 10 SD references passed')
