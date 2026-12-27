// Illustrative mean hydraulic resistance in mmHg per (mL/min). No patient data.
export const resistance = .20,
  baseFlow = 400
// Slider bounds are [minimum, maximum, step, default].
export const options = {
  pressure: [0, 120, 5, 80],
  share: [0, 5, 0.25, 2.5],
  recover: [0, 98, 1, 90],
}
export function clampValue(key, value) {
  const [lo, hi, step, reset] = options[key]
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(hi, Math.max(lo, Math.round(value / step) * step))
    : reset
}
/**
 * Solve the simplified fluid balance and an illustrative waste curve.
 * All rates below are in mL/min. The model uses a fixed hydraulic resistance.
 *
 * @param {{pressure?: number, share?: number, recover?: number, flow?: number}} settings
 *   pressure is the mean drop along the blood channel (mmHg). If omitted,
 *   flow can set this drop indirectly. share and recover are percentages.
 * @param {number} hours Elapsed hours at the same settings.
 * @param {{drop: number} | null} cuff Optional pressure.reading() result.
 *   A positive drop here takes precedence over the direct pressure setting.
 * @returns A snapshot and level(t), the relative waste concentration at hour t.
 *   liters is the net daily drain volume and is independent of elapsed hours.
 */
export function simulate(settings = {}, hours = 24, cuff = null) {
  const pressure =
    cuff && Number.isFinite(cuff.drop) && cuff.drop > 0
      ? cuff.drop
      : clampValue(
          'pressure',
          settings.pressure ?? (settings.flow == null ? undefined : settings.flow * resistance),
        )
  const share = clampValue('share', settings.share),
    recover = clampValue('recover', settings.recover)
  const flow = pressure / resistance,
    speed = flow / baseFlow
  const filtered = (flow * share) / 100,
    returned = (filtered * recover) / 100,
    toBladder = filtered - returned
  // Fixed 40 L compartment with replacement water. Ten arbitrary units of
  // waste enter each minute. The zero-filtration case has a linear solution.
  const level = (t) =>
    filtered === 0
      ? 1 + (10 * t * 60) / 40000
      : 1 + (10 / filtered - 1) * -Math.expm1((-filtered * t * 60) / 40000)
  const waste = level(hours)
  return {
    pressure,
    flow,
    speed,
    share,
    recover,
    filtered,
    returned,
    toBladder,
    venous: flow - toBladder,
    liters: toBladder * 1.44,
    load: 10,
    waste,
    level,
  }
}
