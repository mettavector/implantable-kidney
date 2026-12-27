import { resistance } from './model.mjs'
import { returnPressure } from './pressure.mjs'
// One idealized arterial pressure cycle starting as the aortic valve opens.
// Positions, slopes and valve timing are teaching assumptions, not measurements.
// The small dip and rebound mark the end of ejection. Everything uses one clock.
export const peak = .148,
  closure = .33,
  mitralOpen = .415,
  contraction = .936,
  defaultBpm = 72
const points = [
  [0, 0, 0],
  [peak, 1, 0],
  [.268, .665, -3.6],
  [closure, .405, 0],
  [.375, .475, 0],
  [.55, .22, -1],
  [.78, .067, -.43],
  [1, 0, -.18],
]
// Cubic Hermite segment area = H(y0+y1)/2 + H²(s0-s1)/12.
// Set a single interior ordinate so the full area equals exactly 1/3.
// This keeps the pressure average equal to the cuff model's resting estimate.
const area = points.slice(1).reduce((sum, [x, y, s], i) => {
  const [x0, y0, s0] = points[i],
    h = x - x0
  return sum + (h * (y0 + y)) / 2 + (h * h * (s0 - s)) / 12
}, 0)
points[5][1] += ((1 / 3 - area) * 2) / (points[6][0] - points[4][0])
const segments = []
let total = 0
for (let i = 1; i < points.length; i++) {
  const [start, y0, s0] = points[i - 1],
    [end, y1, s1] = points[i],
    h = end - start
  const d = y0,
    c = h * s0,
    b = 3 * (y1 - y0) - 2 * c - h * s1,
    a = 2 * (y0 - y1) + c + h * s1
  segments.push({ start, end, h, a, b, c, d, prior: total })
  total += h * (a / 4 + b / 3 + c / 2 + d)
}
const find = (t) => segments.find((g) => t <= g.end) || segments.at(-1)
export function wave(t) {
  if (t <= 0 || t >= 1) return 0
  const g = find(t),
    u = (t - g.start) / g.h
  return ((g.a * u + g.b) * u + g.c) * u + g.d
}
export function integral(t) {
  const n = Math.floor(t),
    r = t - n,
    g = find(r),
    u = (r - g.start) / g.h
  return n * total + g.prior + g.h * u * (g.d + u * (g.c / 2 + u * (g.b / 3 + (u * g.a) / 4)))
}
export function profile(settings, cuff = null, bpm = defaultBpm) {
  const rate = Number.isFinite(bpm) ? Math.max(50, Math.min(100, Math.round(bpm))) : defaultBpm
  const drop = settings.pressure
  // In direct mode use a scaled baseline swing and label it as a pressure difference.
  const span = cuff ? cuff.sys - cuff.dia : (drop * 45) / 80
  const gain = drop > 0 ? span / drop : 0,
    low = drop - span / 3,
    high = low + span
  return {
    bpm: rate,
    period: 60 / rate,
    cuff: !!cuff,
    span,
    gain,
    low,
    high,
    mean: drop,
    minFlow: low / resistance,
    maxFlow: high / resistance,
    beatVolume: settings.flow / rate,
    offset: cuff ? returnPressure : 0,
  }
}
export function readBeat(p, phase) {
  const t = Math.min(1, Math.max(0, phase)),
    v = wave(t),
    drop = p.low + p.span * v
  const ejecting = t < closure,
    refilling = t >= mitralOpen && t < contraction
  return {
    phase: t,
    pressure: p.offset + drop,
    drop,
    flow: drop / resistance,
    v,
    aortic: ejecting,
    mitral: refilling,
    systole: ejecting || t >= contraction,
    state: ejecting
      ? 'Ejecting'
      : t < mitralOpen
        ? 'Relaxing'
        : refilling
          ? 'Filling'
          : 'Contracting',
  }
}
export function transport(p, from, to) {
  if (!p.mean) return 0
  const beats = to - from
  return p.period * (beats + p.gain * (integral(to) - integral(from) - beats / 3))
}
export function advance(p, phase, dt) {
  if (dt === 0 || !p.mean) return { phase, displacement: 0 }
  const next = phase + dt / p.period
  return { phase: next - Math.floor(next), displacement: transport(p, phase, next) }
}
