// Each option has a complete text summary even when JavaScript is unavailable.
const captions = [
  [
    'hemo',
    'Hemodialysis',
    'Waste crosses the walls of tiny tubes in the filter. Blood returns to the body.',
  ],
  [
    'peritoneal',
    'Peritoneal dialysis',
    'A tube lets fresh fluid in, then drains used fluid. Blood stays inside the body.',
  ],
  [
    'donor',
    'Kidney transplant',
    'The new kidney sends urine to the bladder. The original kidneys usually stay in place.',
  ],
  [
    'support',
    'Conservative kidney care',
    'A team can help with nausea, poor appetite and the emotional strain of kidney failure.',
  ],
]

export function prepareCare(tour) {
  const image = tour.querySelector('.careArt')
  const options = [...tour.querySelectorAll('[data-care]')]
  const announce = tour.querySelector('.srCare')
  const buttons = options.map((option) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.append(...option.childNodes)
    option.append(button)
    return button
  })
  function show(key) {
    const [, title, description] = captions.find((c) => c[0] === key)
    options.forEach((option, i) =>
      buttons[i].setAttribute('aria-pressed', String(option.dataset.care === key)),
    )
    image
      .querySelectorAll('[data-picture]')
      .forEach((g) =>
        g.setAttribute('visibility', g.dataset.picture === key ? 'visible' : 'hidden'),
      )
    image.querySelector('.careCaption b').textContent = title
    image.querySelector('.careCaption span').textContent = description
    announce.textContent = title + '. ' + description
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => show(options[i].dataset.care))
    button.addEventListener('keydown', (event) => {
      const movement = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
      if (!movement || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      const next = buttons[(i + movement + buttons.length) % buttons.length]
      next.focus()
      next.click()
    })
  })
  show('hemo')
  tour.querySelector('.carePrompt').hidden = false
  const scene = tour.querySelectorAll('#product,.castShadow,.tourLeaders,.stillFallback')
  return (fraction) => {
    image.hidden = fraction === 0
    image.style.opacity = String(fraction)
    for (const item of scene) {
      if (item.classList.contains('castShadow')) continue
      item.style.opacity = String(1 - fraction)
    }
  }
}

const questions = [
  [
    'Does everyone with CKD eventually need dialysis?',
    ['Yes', 'No'],
    1,
    'Many people with CKD never reach kidney failure. Treatment can slow the damage.',
  ],
  [
    'Which type of dialysis uses the lining of the belly?',
    ['Peritoneal dialysis', 'Hemodialysis'],
    0,
    'Peritoneal dialysis uses fluid in the belly to collect waste. Hemodialysis filters blood outside the body.',
  ],
  [
    'Can someone choose this implant as a treatment today?',
    ['Yes', 'No'],
    1,
    'It’s still experimental. Researchers hope to filter blood day and night without a whole donor kidney. We don’t yet know if the implant will safely do this in people.',
  ],
]
export function prepareReview(tour) {
  const panel = tour.querySelector('.quickCheck'),
    box = panel.querySelector('.question')
  const prompt = box.querySelector('h3'),
    number = box.querySelector('small')
  const feedback = box.querySelector('[role=status]'),
    next = box.querySelector('.nextIdea')
  const answers = [...box.querySelectorAll('.answers button')]
  let index = 0
  function ask() {
    const [text, options] = questions[index]
    number.textContent = 'Question ' + (index + 1) + ' of ' + questions.length
    prompt.textContent = text
    feedback.textContent = ''
    next.hidden = true
    answers.forEach((answer, i) => {
      answer.textContent = options[i]
      answer.removeAttribute('data-result')
    })
  }
  answers.forEach((answer, i) =>
    answer.addEventListener('click', () => {
      const [, , correct, reason] = questions[index]
      answers.forEach((a) => a.removeAttribute('data-result'))
      answer.dataset.result = i === correct ? 'right' : 'try'
      feedback.textContent = (i === correct ? 'That’s right. ' : 'Take another look. ') + reason
      next.hidden = false
      if (feedback.getBoundingClientRect().bottom > innerHeight)
        answer.scrollIntoView({ block: 'start', behavior: 'instant' })
    }),
  )
  next.addEventListener('click', () => {
    if (++index === questions.length) {
      index = 0
      ask()
      panel.open = false
      panel.querySelector('summary').focus()
    } else {
      ask()
      prompt.focus()
    }
    next.textContent = index === questions.length - 1 ? 'Finish review' : 'Next question'
  })
  panel.addEventListener('toggle', () => {
    if (panel.open && box.getBoundingClientRect().bottom > innerHeight)
      panel.querySelector('summary').scrollIntoView({ block: 'start', behavior: 'instant' })
  })
  ask()
  panel.hidden = false
}
