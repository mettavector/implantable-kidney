import assert from 'node:assert/strict'
import {
  profile,
  wave,
  peak,
  closure,
  mitralOpen,
  contraction,
  transport,
  advance,
  readBeat,
  integral,
} from '../src/heartbeat.mjs'
import { simulate } from '../src/model.mjs'
import { reading } from '../src/pressure.mjs'
const near = (x, y, eps = 1e-9) => assert.ok(Math.abs(x - y) < eps, `${x} not close to ${y}`)
const steps = 24000
// Verify by independent numerical quadrature, including pressure drops not on slider steps.
let sum = 0,
  hi = 0,
  low = 1
for (let i = 0; i < steps; i++) {
  const phase = (i + 0.5) / steps,
    f = wave(phase)
  assert.ok(f >= 0 && f <= 1)
  sum += f / steps
  hi = Math.max(f, hi)
  low = Math.min(f, low)
}
near(sum, 1 / 3, 1e-8)
near(integral(1), sum, 1e-8)
near(hi, 1, 1e-6)
near(low, 0, 1e-5)
const cuff = reading(120, 80),
  base = simulate({}, 24, cuff),
  q = profile(base, cuff)
near(readBeat(q, peak).flow, 575)
near(readBeat(q, 1).flow, 375)
near(q.beatVolume, 6.134259259259259)
near(q.bpm, 72)
assert.ok(readBeat(q, peak).aortic && !readBeat(q, peak).mitral)
assert.ok(readBeat(q, 0.65).mitral && !readBeat(q, 0.65).aortic)
for (const f of [closure, contraction]) assert(!readBeat(q, f).aortic && !readBeat(q, f).mitral)
for (let i = 0; i < 10000; i++) {
  const b = readBeat(q, i / 10000)
  assert(!(b.mitral && b.aortic))
  assert(b.flow > 0)
}
const cases = [
  [115, 70],
  [120, 80],
  [120, 78],
  [170, 105],
  [80, 40],
  [86.8, 70],
  [98.8, 98.7],
  [144.7, 71.6],
  [126, 88],
  [115, 96.6],
]
let tested = 0,
  frames = 0
for (const [top, bottom] of cases) {
  const c = reading(top, bottom),
    s = simulate({}, 24, c)
  for (let bpm = 50; bpm <= 100; bpm++) {
    const p = profile(s, c, bpm)
    near(readBeat(p, peak).pressure, top)
    near(readBeat(p, 1).pressure, bottom)
    near(p.maxFlow, 5 * (top - 5))
    near(p.minFlow, 5 * (bottom - 5))
    near(p.beatVolume * bpm, s.flow)
    near(transport(p, 0, 1), 60 / bpm)
    near(transport(p, 1, -1), -120 / bpm)
    const dt = 1e-6
    for (const f of [0.04, peak, 0.305, 0.58, 0.82, 0.998])
      near((transport(p, f, f + dt) * s.flow) / (dt * p.period), readBeat(p, f).flow, 0.01)
    // Actual elapsed times cross multiple frame and heartbeat boundaries.
    for (const n of [12, 24, 31, 60, 90]) {
      let ph = 0.137,
        total = 0
      for (let j = 0; j < n; j++) {
        const part = advance(p, ph, p.period / n)
        ph = part.phase
        total += part.displacement
        assert(part.displacement > 0)
        frames++
      }
      near(ph, 0.137)
      near(total, p.period)
      near((total * s.flow) / 60, p.beatVolume)
      near((total * s.filtered) / 60, s.filtered / bpm)
    }
    tested++
  }
}
for (let delta = 0; delta <= 120; delta += 5) {
  const s = simulate({ pressure: delta }),
    p = profile(s)
  near(readBeat(p, peak).flow, delta * 5 * 1.375)
  near(readBeat(p, 1).flow, delta * 5 * 0.8125)
  const rest = advance(p, 0.33, 0)
  assert.equal(rest.displacement, 0)
  near(rest.phase, 0.33)
  if (delta === 0) {
    assert.equal(advance(p, 0.33, 3).displacement, 0)
    assert.equal(p.maxFlow, 0)
  } else near(transport(p, -0.5, 11.5), 12 * p.period)
}
const a = profile(simulate()),
  b = profile(simulate({ pressure: 40 }))
for (let i = 0; i <= 1000; i++) near(readBeat(a, i / 1000).flow, 2 * readBeat(b, i / 1000).flow)
console.log(
  'Verified ' +
    tested +
    ' pressure and rate combinations over ' +
    frames +
    ' frames, ' +
    steps +
    ' waveform samples, 25 direct pressure settings and valve timing.',
)
