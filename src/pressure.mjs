// Unweighted descriptive sample in Table 1, https://pmc.ncbi.nlm.nih.gov/articles/PMC7803033/
export const reference = {
  sys: {
    name: 'Systolic',
    hint: 'heart squeezes',
    mean: 125.4,
    sd: 19.3,
    start: 115,
    min: 80,
    max: 170,
  },
  dia: {
    name: 'Diastolic',
    hint: 'between beats',
    mean: 71.6,
    sd: 12.5,
    start: 70,
    min: 40,
    max: 105,
  },
}
export const returnPressure = 5 // Hypothetical model assumption, in mmHg.
export const steps = [-2, -1, 0, 1, 2]
export const num = (n) => Number(n.toFixed(1))
export const atSD = (key, z) => num(reference[key].mean + z * reference[key].sd)
export const zScore = (key, n) => (n - reference[key].mean) / reference[key].sd
export function reading(sys, dia) {
  if (!Number.isFinite(sys) || !Number.isFinite(dia) || sys <= dia || dia <= 0) return null
  const mean = (sys + 2 * dia) / 3,
    drop = mean - returnPressure
  const high =
    sys >= 140 || dia >= 90
      ? 'Stage 2 range'
      : sys >= 130 || dia >= 80
        ? 'Stage 1 range'
        : sys >= 120
          ? 'Elevated range'
          : 'Normal range'
  const low = sys < 90 || dia < 60
  // Values are illustrative, within the bounded teaching controls only.
  return {
    sys,
    dia,
    mean,
    drop,
    category: low ? (high === 'Normal range' ? 'Low example' : 'Mixed high and low values') : high,
  }
}
export function allowed(key, v, sys, dia) {
  const r = reference[key]
  return (
    !!r && Number.isFinite(v) && v >= r.min && v <= r.max && (key === 'sys' ? v > dia : v < sys)
  )
}
