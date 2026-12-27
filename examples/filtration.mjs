// No browser or npm dependencies needed. All inputs are teaching examples.
import { simulate } from '../src/model.mjs'

const pressure = 80 // Mean pressure drop along the model channel, in mmHg
const recover = 90 // Percent of filtered water returned to the blood
for (const share of [2.5, 0.5, 0]) {
  const { flow, filtered, returned, toBladder } = simulate({ pressure, share, recover })
  console.log(
    'Share ' +
      share +
      '%  |  flow ' +
      flow +
      '  |  filtered ' +
      filtered.toFixed(1) +
      '  |  returned ' +
      returned.toFixed(1) +
      '  |  to bladder ' +
      toBladder.toFixed(1) +
      ' mL/min',
  )
}
