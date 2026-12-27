// Keep the two small plots self-contained when the page is opened offline.
export function svgNode(parent, tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value))
  parent.append(element)
  return element
}
export function wasteTrace(container, model) {
  const width = container.clientWidth
  if (!width) return
  const plot = svgNode(document.createDocumentFragment(), 'svg', {
    width: '100%',
    height: 100,
    viewBox: '0 0 ' + width + ' 100',
    role: 'img',
    'aria-label':
      'Concentration changes from 1 to ' +
      model.waste.toFixed(3) +
      ' times baseline over 24 hours.',
  })
  const left = 6,
    right = width - 7,
    ink = '#187662'
  const x = (t) => left + (t / 24) * (right - left)
  const bottom = Math.min(.5, model.waste - .02)
  const y = (value) => 77 - ((value - bottom) * 70) / (1.44 - bottom)
  // Sample the model every 15 minutes. No fitting or extrapolation.
  const points = Array.from({ length: 97 }, (_, i) => {
    const t = i / 4
    return x(t).toFixed(3) + ' ' + y(model.level(t)).toFixed(3)
  })
  const line = 'M' + points.join('L')
  svgNode(plot, 'path', { class: 'area', d: line + 'V77H' + left + 'Z', fill: ink, opacity: .09 })
  for (const v of [1, bottom])
    svgNode(plot, 'line', {
      x1: left,
      x2: right,
      y1: y(v),
      y2: y(v),
      stroke: '#bdd1c7',
      'stroke-dasharray': v === 1 ? '4 4' : 'none',
    })
  svgNode(plot, 'path', { class: 'main', d: line, fill: 'none', stroke: ink, 'stroke-width': 2.5 })
  svgNode(plot, 'circle', { cx: right, cy: y(model.waste), r: 4.2, fill: ink })
  for (const [label, hour, baseline, anchor] of [
    ['Start ×1', 0, y(1) - 10, 'start'],
    ['0 h', 0, 95, 'start'],
    ['12 h', 12, 95, 'middle'],
    ['24 h', 24, 95, 'end'],
  ]) {
    svgNode(plot, 'text', {
      x: x(hour),
      y: baseline,
      'text-anchor': anchor,
      fill: '#537469',
    }).textContent = label
  }
  container.replaceChildren(plot)
}
