// Build a local test page from the actual app. No test code goes into publication.
import fs from 'node:fs'
import { compose } from '../build.mjs'
import assert from 'node:assert/strict'
// Observe the coordinates handed to the renderer by the actual app. A moving
// waste tracer or label alone must not be enough to pass a blood cell test.
function checkBeatFrames({ q, txt, ok, input, tick }) {
  const c = q('anatomy'),
    gpu = c.dataset.renderer === 'WebGL2'
  const context = c.getContext(gpu ? 'webgl2' : '2d')
  const method = gpu ? 'bufferSubData' : 'ellipse',
    paint = context[method]
  const descriptor = Object.getOwnPropertyDescriptor(context, method)
  const attr = (id, k) => q(id).getAttribute(k)
  let cells = []
  context[method] = function (...args) {
    if (gpu) {
      // device.mjs sends 14 inlet cells, one 4x4 instance matrix per cell.
      const values = args[2]
      if (
        args[0] === context.ARRAY_BUFFER &&
        values instanceof Float32Array &&
        values.length === 14 * 16
      ) {
        for (let i = 12; i < values.length; i += 16)
          cells.push(values[i], values[i + 1], values[i + 2])
      }
    } else if (args[4] === 0.62) cells.push(args[0], args[1]) // red cell ellipses in soft.mjs
    return paint.apply(this, args)
  }
  function draw(seconds) {
    cells = []
    tick(seconds)
    ok(cells.length > 0, 'did not observe the blood cells being drawn')
    const positions = cells.join()
    const geometry = JSON.stringify([
      positions,
      attr('pressureCursor', 'cx'),
      attr('pressureCursor', 'cy'),
      q('beatCursor').style.left,
      q('beatPoint').style.top,
      q('heartIcon').style.transform,
      ...['leftChamber', 'aorticGate', 'mitralGate'].map((id) => attr(id, 'd')),
      txt('aorticState'),
      txt('mitralState'),
      attr('pumpArrow', 'opacity'),
      attr('fillArrow', 'opacity'),
    ])
    return { positions, geometry, cells }
  }
  // Track typical motion in the rendered coordinates, independent of the
  // canvas size. The median drops cells that wrap to the inlet or leave view.
  function travel(left, right) {
    const n = gpu ? 3 : 2,
      distances = []
    for (let j = 0; j < left.length; j += n) {
      let distance = Infinity
      for (let k = 0; k < right.length; k += n) {
        const dx = right[k] - left[j],
          dy = right[k + 1] - left[j + 1],
          dz = gpu ? right[k + 2] - left[j + 2] : 0
        distance = Math.min(distance, Math.hypot(dx, dy, dz))
      }
      distances.push(distance)
    }
    return distances.sort((a, b) => a - b)[Math.floor(distances.length / 2)]
  }
  try {
    for (const steps of [16, 64]) {
      q('jumpHigh').click()
      tick(0.1)
      q(steps === 16 ? 'pause' : 'slowBeat').click()
      let previous, fast, slow
      for (let i = 0; i <= steps; i++) {
        const frame = draw(1 / 16),
          phase = (0.148 + i / steps) % 1
        const pressure = 40 + (54 - Number(attr('pressureCursor', 'cy'))) / 0.38
        const aortic = phase < 0.33,
          mitral = phase >= 0.415 && phase < 0.936
        const where = ' at frame ' + i + '/' + steps
        ok(
          Math.abs(Number(attr('pressureCursor', 'cx')) - (4 + 116 * phase)) < 1e-5 &&
            Math.abs(parseFloat(q('beatCursor').style.left) - (6 + 308 * phase) / 3.2) < 0.001,
          'cursor drift' + where,
        )
        ok(Math.abs(Number(txt('instantFlow')) - (pressure - 5) * 5) < 0.501, 'flow drift' + where)
        const scale = Number(q('heartIcon').style.transform.slice(6, -1))
        ok(Math.abs(scale - (0.86 + (0.2 * (pressure - 80)) / 40)) < 0.00001, 'heart drift' + where)
        ok(
          txt('aorticState') === (aortic ? 'Open' : 'Closed') &&
            txt('mitralState') === (mitral ? 'Open' : 'Closed') &&
            attr('pumpArrow', 'opacity') === String(+aortic) &&
            attr('fillArrow', 'opacity') === String(+mitral),
          'valve drift' + where,
        )
        ok(previous?.positions !== frame.positions, 'cells stalled' + where)
        if (i === 1) fast = travel(previous.cells, frame.cells)
        if (i === (steps * 3) / 4 + 1) slow = travel(previous.cells, frame.cells)
        previous = frame
        // Test Pause during ejection, relaxation, filling and contraction.
        if ([0, 4, 8, 13].includes((i * 16) / steps)) {
          q('pause').click()
          ok(draw(0.1).geometry === frame.geometry, 'jump on pause' + where)
          tick(0.51)
          input('bpm', 60) // Force a fresh render with the same settings.
          ok(draw(0.37).geometry === frame.geometry, 'motion during pause' + where)
          q('pause').click()
          ok(draw(0.22).geometry === frame.geometry, 'jump on resume' + where)
        }
      }
      ok(
        Number.isFinite(fast) && slow > 0 && fast > slow * 1.15,
        'cell speed at peak and low ' + steps + ' ' + fast + ' ' + slow,
      )
      console.log('CELL_SPEED_OK', steps, c.width, c.height, Number((fast / slow).toFixed(2)))
    }
  } finally {
    if (descriptor) Object.defineProperty(context, method, descriptor)
    else delete context[method]
  }
  q('slowBeat').click()
  q('jumpHigh').click()
  tick(0.1)
}
const output = 'production'
const run = await compose()
const base = run.html
const clock = `<script>
{const orig=window.requestAnimationFrame, cancel=window.cancelAnimationFrame
 window.clockOff=()=>{window.requestAnimationFrame=orig;window.cancelAnimationFrame=cancel}
 let time=performance.now()+4000,pending=new Map(),id=1
 window.requestAnimationFrame=fn=>{pending.set(id,fn);return id++}
 window.cancelAnimationFrame=i=>pending.delete(i)
 window.tick=s=>{time+=s*1000;const copy=[...pending.values()];pending.clear();for(const cb of copy)cb(time)}
}
</script>`
const checks = `<script>
try{(()=>{
 const q=id=>document.getElementById(id),txt=id=>q(id).textContent
 const ok=(condition,msg)=>{if(!condition)throw Error(msg)}
 const input=(id,val)=>{q(id).value=val;q(id).dispatchEvent(new Event('input',{bubbles:true}))}
 const view=name=>document.querySelector('[data-view='+name+']').click()
 const sample=()=>{
  const c=q('anatomy'),cx=c.getContext('2d')
  if(!cx)return 'GPU'
  const data=cx.getImageData(0,0,c.width,c.height).data
  let total=0
  for(let k=0;k<data.length;k+=4)total=(Math.imul(total,31)+data[k]+data[k+1]*7+data[k+2]*53)|0
  return total
 }
 const inside=()=>{
  const cl=document.documentElement.clientWidth
  const bad=['beat','scene','aorticLabel','slowBeat','scrub','jumpLow','instantBP','bpm','beatRate','pause','howBeat','beatCursor','beatPoint'].filter(id=>{let b=q(id).getBoundingClientRect();return b.left<-.1||b.right>cl+.1})
  ok(!bad.length,'outside page '+bad.join(' '))
  ok(document.documentElement.scrollWidth<=cl,'horizontal overflow')
 }
 const snap=()=>[txt('instantFlow'),txt('instantBP'),txt('aorticLabel'),q('pressureCursor').getAttribute('cx'),q('beatPoint').style.top,sample()]
 q('cuff-mode').click();view('implant');window.tick(1)
 const compact=()=>[q('heartIcon').style.transform,sample(),q('scrub').value]
 const hidden=k=>q(k).getClientRects().length===0
 ok(q('toggleBeat').getAttribute('aria-expanded')==='false'&&hidden('beat')&&hidden('phaseWord')&&hidden('pressureCursor')&&!hidden('heartIcon')&&!hidden('pause'),'default compact display')
 ok(hidden('sys')&&hidden('dia')&&hidden('bpm'),'detailed controls visible while collapsed')
 q('tunePressure').click()
 ok(!hidden('sys')&&!hidden('dia')&&!hidden('bpm')&&hidden('beat'),'independent pressure controls')
 ok(!q('pressure-study')&&!document.querySelector('a[href="#pressure-study"]'),'orphaned pressure section')
 const guide=q('howBP')
 ok(!guide.open&&!hidden('howBP')&&guide.querySelectorAll('a[href^="https://"]').length===3,'pressure help')
 guide.querySelector('summary').click()
 ok(guide.open&&guide.innerText.includes('fixed resistance')&&document.querySelector('#ref-caption a').href.includes('PMC7803033'),'pressure references')
 guide.open=false
 for(const a of document.querySelectorAll('a[href^="#"]'))ok(q(a.hash.slice(1)),'missing local link')
 if(q('studies')){
  ok(q('studies').previousElementSibling.matches('details.method')&&q('studies').nextElementSibling.id==='help'&&document.querySelectorAll('[data-study]').length===4,'research section order')
  for(const k of ['membrane','survival','prototype','routes']){
   document.querySelector('[data-study='+k+']').click()
   ok(!q(k).hidden&&q(k).querySelector('a[href^="https://"]'),'study panel '+k)
  }
  q('landmark').click()
  ok(txt('fastResult')==='Exited'&&txt('slowResult')==='In channel','study replay')
 }
 q('tunePressure').click()
 window.tick(.01)
 const mark1=compact();window.tick(.16);const mark2=compact()
 ok(mark1[0]!==mark2[0]&&(mark1[1]==='GPU'||mark1[1]!==mark2[1])&&mark1[2]!==mark2[2],'collapsed pulse and flow failed')
 q('pause').click();window.tick(.1);const frozen=compact();window.tick(.14);window.tick(.33)
 ok(JSON.stringify(frozen)===JSON.stringify(compact()),'heart or flow continued during pause')
 q('toggleBeat').click();window.tick(.11)
 ok(!hidden('beat')&&!hidden('phaseWord')&&!hidden('sys')&&!hidden('bpm')&&q('toggleBeat').getAttribute('aria-expanded')==='true','expand pulse')
 ok(frozen[0]===compact()[0]&&frozen[2]===compact()[2],'opening unpaused')
 q('toggleBeat').click();window.tick(.15)
 ok(hidden('beat')&&hidden('phaseWord')&&frozen[0]===compact()[0]&&frozen[2]===compact()[2],'closing unpaused')
 q('pause').click();window.tick(.1);window.tick(.14)
 ok(frozen[0]!==compact()[0]&&frozen[2]!==compact()[2],'resume compact')
 q('toggleBeat').click()
 q('howBeat').open=true
 document.querySelector('[data-pair=familiar]').click()
 q('jumpHigh').click();window.tick(.12)
 const high=snap();inside()
 ok(high[0]==='575'&&high[1]==='120 mmHg'&&txt('aorticState')==='Open'&&txt('mitralState')==='Closed','peak '+JSON.stringify(high))
 ok(txt('flow')==='441.7 mL/min'&&txt('perBeat')==='6.13 mL','mean and amount')
 ok(q('scrub').value==='148','peak phase')
 window.tick(.4);ok(JSON.stringify(snap())===JSON.stringify(high),'movement when paused')
 q('jumpLow').click();window.tick(.13);const low=snap();inside()
 ok(low[0]==='375'&&low[1]==='80 mmHg'&&txt('aorticState')==='Closed','low '+JSON.stringify(low))
 ok(txt('phaseWord')==='Diastolic low','wrong phase name')
 ok(low[3]!==high[3]&&low[4]!==high[4]&&(low[5]==='GPU'||low[5]!==high[5]),'motion did not follow seek')
 input('scrub',625);window.tick(.1);inside()
 ok(txt('aorticState')==='Closed'&&txt('mitralState')==='Open'&&Number(txt('instantFlow'))>375,'filling')
 input('scrub',365);window.tick(.1)
 ok(txt('aorticState')==='Closed'&&txt('mitralState')==='Closed','valves should both be shut')
 input('bpm',60);q('jumpHigh').click();window.tick(.1)
 ok(txt('perBeat')==='7.36 mL'&&txt('flow')==='441.7 mL/min','rate should only change volume and timing here')
 ;(${checkBeatFrames.toString()})({q,txt,ok,input,tick:window.tick})
 const openTrace=q('trace').querySelector('svg')
 if(openTrace){
  const curve=openTrace.querySelector('path.main'),dot=openTrace.querySelector('circle')
  const end=curve.getPointAtLength(curve.getTotalLength())
  ok(Math.hypot(+dot.getAttribute('cx')-end.x,+dot.getAttribute('cy')-end.y)<.02,'trace endpoint')
 }
 const oldLiters=txt('liters')
 q('pause').click();window.tick(.1);window.tick(.2)
 const regular=snap();const p1=Number(q('scrub').value)
 ok(p1===348,'full speed '+p1)
 q('jumpHigh').click();window.tick(.1);q('slowBeat').click();window.tick(.1);window.tick(.2)
 const p2=Number(q('scrub').value);ok(p2===198,'quarter speed '+p2)
 ok(regular[5]==='GPU'||sample()!==regular[5],'particle displacement did not slow')
 ok(txt('liters')===oldLiters,'mean filtration changed')
 q('slowBeat').click();window.tick(.1);q('drop-mode').click();input('pressure',0);window.tick(.1)
 ok(txt('instantFlow')==='0'&&txt('perBeat')==='0.00 mL'&&q('split').classList.contains('still'),'zero flow')
 const stopped=compact();window.tick(.4);ok(JSON.stringify(stopped)===JSON.stringify(compact()),'heart pumped at zero')
 input('pressure',80);q('jumpHigh').click();window.tick(.1);ok(txt('instantFlow')==='550','direct peak')
 q('cuff-mode').click();document.querySelector('[data-pair=baseline]').click();input('bpm',72)
 q('jumpHigh').click();window.tick(.1)
 ok(txt('instantFlow')==='550'&&txt('flow')==='400 mL/min','restored')
 const height=document.documentElement.clientHeight
 const inspectCaption=(expected,colors)=>{
  const body=q('callbody'),marks=[...body.querySelectorAll('u')]
  ok(body.textContent===expected&&body.querySelectorAll('.routeLine').length===1,'one complete caption')
  ok(marks.map(t=>t.className).join(' ')===colors&&marks.every(t=>getComputedStyle(t).textDecorationLine==='underline'),'lost a color or underline')
  ok(body.scrollWidth<=body.clientWidth+1&&body.getBoundingClientRect().right<=document.documentElement.clientWidth+1,'caption overflow')
 }
 for(const [key,sentence,colors] of [['filter','Water, salts and small waste molecules can cross the silicon membrane, while blood cells and most large proteins stay in the blood channel.','water salts waste blood blood'],['cells','In this model, living kidney cells return water and salts to the blood while filtered waste and the remaining water drain into the bladder.','water salts waste water']]){
  view(key);window.tick(1);inspectCaption(sentence,colors)
  const part=document.querySelector('#scene .pin');ok(part&&!part.hidden,'detail pin')
  part.click();window.tick(.1);inspectCaption(sentence,colors)
 }
 view('implant');window.tick(1)
 inside()
 q('toggleBeat').click();window.tick(.14);inside()
 ok(hidden('beat')&&hidden('aorticLabel')&&!hidden('heartIcon')&&hidden('sys')&&hidden('dia')&&hidden('bpm'),'reclose')
 const row=q('toggleBeat').getBoundingClientRect(),right=document.querySelector('.toolsBtns').getBoundingClientRect()
 ok(q('pause').getBoundingClientRect().right<right.x && row.x>0 && right.right<=document.documentElement.clientWidth,'dock needs room')
 console.log('BEAT_OK',document.documentElement.clientWidth,q('anatomy').dataset.renderer,high[0],low[0],p1,p2)
})()}finally{window.clockOff()}
</script>`
const html = base
  .replaceAll('100svh', '890px')
  .replaceAll('47svh', '419px')
  .replaceAll('54svh', '480px')
  .replace('</head>', () => clock + '</head>')
  .replace('</body>', () => checks + '</body>')
assert(html.includes('BEAT_OK'))
fs.mkdirSync('checks', { recursive: true })
fs.writeFileSync('checks/beat-' + output + '.html', html)
console.log(output + ' checks ready', run.hash)
