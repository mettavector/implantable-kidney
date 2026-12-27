import { cutaway } from './cutaway.mjs'
import { topics, site, repo, ucsf } from './topics.mjs'
import { resources } from './resources.mjs'

const $ = id => document.getElementById(id)
const parts = {implant:'prototype', outlet:'prototype', bladder:'prototype', drain:'prototype', inlet:'routes', vein:'routes', filter:'membrane', silicon:'membrane', cells:'survival', tubules:'survival'}
const arrow = '<span aria-hidden="true">→</span>'
const lead = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} <span aria-hidden="true">↗</span></a>`
const moveTo = (where,focus=where) => {
  focus.focus({preventScroll:true})
  where.scrollIntoView({block:'start',behavior:'instant'})
}
function renderHelp() {
  $('help').innerHTML = `
  <div class="helpIntro"><h2 id="helpTitle" tabindex="-1">How can I help?</h2>
  <p>Start with a question you’d like to explain to someone else.</p>
  <p id="discussion"></p></div>
  <div class="helps">
   <details id="conversation">
    <summary>Start a conversation</summary>
    <div><p>Try this introduction with a friend or a community group.</p>
    <blockquote id="starter"></blockquote>
    <button id="copyIntro" type="button" class="plainAction">Copy text and link</button><span role="status" id="copyState"></span>
    <textarea hidden readonly id="manualCopy" aria-label="Select and copy this text" rows="6"></textarea></div>
   </details>
   <details id="teaching">
    <summary>Teach or give a talk</summary>
    <div><p>Explain the idea in three minutes. Each resource works on its own and includes the current limits of the research.</p>
     <div id="materialList"></div>
     <details class="creditHelp"><summary>How to credit this work</summary>
      <p>Original Nephron materials use the ${lead(repo+'/blob/main/LICENSE','MIT license')}. Keep the included license notice. Where you can, we’d appreciate this credit.</p>
      <p>Adapted from ${lead(repo,'Nephron')}, an independent explainer inspired by the research of ${lead(ucsf,'The Kidney Project at UCSF')}.</p>
      <p>These materials are independent of UCSF. The source papers and their figures have their own terms.</p>
     </details>
    </div>
   </details>
   <details id="improve">
    <summary>Check the science or improve the model</summary>
    <div><p id="checkIdea"></p><div class="destinations" id="checkLinks"></div>
    <p>For a change to Nephron, note the view, what you saw and what you expected. Link the evidence for a correction. Keep personal and medical details out of public reports.</p>
    <div class="destinations">${lead(repo+'#reuse-the-model','Reuse the code')}</div></div>
   </details>
   <details id="support">
    <summary>Volunteer or support the research</summary>
    <div><p>The Kidney Project lists ways to help on its UCSF website. You can follow updates, express interest in volunteering or organize a fundraiser.</p>
    <div class="destinations">${lead(ucsf+'/stay-informed','Follow updates')}${lead(ucsf+'/team/work-with-us','Volunteer information')}${lead(ucsf+'/support-us','Fundraising and giving')}</div>
    <p class="minor">Volunteer interest is separate from clinical trial enrollment. Nephron collects no applications or donations.</p></div>
   </details>
  </div>
  <div class="endNote"><p>Nephron is an independent educational project. The implant is still in development and unavailable as a treatment. ${lead(ucsf+'/device/faq','Read UCSF’s FAQ')}</p><a href="#studies">Back to research ↑</a></div>`

  const list = $('materialList')
  for (const file of resources) {
    const a = document.createElement('a')
    a.download = file.name
    a.className = 'material'
    a.href = file.href
    a.setAttribute('aria-label','Download ' + file.label + ', ' + file.meta)
    a.innerHTML = `<span>${file.label}</span><small>${file.meta}</small><span aria-hidden="true">↓</span>`
    list.append(a)
  }
  // The portable preview includes its downloads. Decode each resource
  // only when requested, even when someone opens a direct teaching link.
  function materialize(a) {
    if(a){
      const data = document.getElementById('asset-'+a.download)
      if (!data) return
      const content = atob(data.textContent.trim())
      const bytes = Uint8Array.from(content,c=>c.charCodeAt(0))
      a.href = URL.createObjectURL(new Blob([bytes],{type:data.dataset.type}))
      data.remove()
    }
  }
  // Prepare a local link before the default click or a context-menu save.
  for(const type of ['focusin','pointerdown','contextmenu','click']){
    list.addEventListener(type,e=>materialize(e.target.closest('a[download]')))
  }
  $('copyIntro').onclick = async () => {
    const text = $('starter').textContent
    try {
      await navigator.clipboard.writeText(text)
      if (text === $('starter').textContent) $('copyState').textContent='Copied'
    } catch {
      const box = $('manualCopy')
      box.hidden=false
      box.value=$('starter').textContent
      box.focus()
      box.select()
      $('copyState').textContent='Select Copy on your device.'
    }
  }
  $('kitShortcut').onclick = e => {
    e.preventDefault()
    $('teaching').open=true
    const summary=$('teaching').querySelector('summary')
    moveTo(summary)
  }
}
function helpFor(topic,key){
  const publicUrl=location.origin+location.pathname===site?site+'#research-'+key:site+'#studies'
  $('discussion').textContent=topic.prompt
  $('starter').textContent=topic.share+' This implant is still experimental. Explore it in Nephron. '+publicUrl
  $('checkIdea').textContent=topic.task
  $('checkLinks').innerHTML=lead(topic.source,'Check the paper')+lead(repo+'/blob/main/src/'+topic.file,'Inspect '+topic.file)
  $('copyState').textContent=''
  $('manualCopy').hidden=true
}

export function mountResearch(place, go, stop){
  const papers=[...place.querySelectorAll('.paper')]
  place.innerHTML=`
  <div class="studyHead"><h2 id="researchTitle">What have researchers tested?</h2>
    <a class="helpShortcut" href="#help">How can I help? <span aria-hidden="true">↓</span></a></div>
  <div class="researchNav" role="group" aria-label="Choose a part of the implant">
  ${Object.entries(topics).map(([key,t])=>`<button data-study="${key}" aria-controls="questionPanel" type="button">${t.part}</button>`).join('')}
  </div>
  <div id="questionPanel">
   <div class="researchFocus">
    <div class="researchGraphic"><div id="researchArt"></div>
      <div class="keyGuide"><span><i></i>Blood cell</span><span><i></i>Water</span><span><i></i>Waste</span></div>
    </div>
    <div class="questionCopy">
     <div aria-live="polite" aria-atomic="true"><h3 id="researchQuestion"></h3>
     <p id="finding"></p><p id="openQuestion"><strong>What’s still open</strong> <span></span></p></div>
     <div class="modelTools"><button type="button" class="plainAction" id="researchModel"></button><a id="paperLink" target="_blank" rel="noopener noreferrer"></a></div>
    </div>
   </div>
   <details id="experiment">
     <summary><span id="experimentName"></span><small id="studyType"></small></summary>
     <div id="testPapers"></div>
     <p id="nextQuestion"><strong>What would help answer this?</strong> <span></span></p>
   </details>
   <details id="roadmap">
    <summary>What would it take to use this in people?</summary>
    <div class="steps">
      <div><h3>Build at a larger scale</h3><p>Small prototypes can test an idea. A larger filter would need to pass enough fluid without losing essential proteins. Enough living cells would have to return water and salts reliably.</p><button type="button" data-explore="membrane">Explore the filter ${arrow}</button></div>
      <div><h3>Test the parts together</h3><p>Longer animal studies would help show whether blood keeps flowing, the cells stay protected and the device removes enough waste. A problem in either part can affect the whole system.</p><button type="button" data-explore="prototype">See the 72-hour test ${arrow}</button></div>
      <div><h3>Learn from human studies</h3><p>Testing in people requires regulatory permission. Researchers would still need to establish safety, benefits and risks for people living with kidney failure.</p>${lead(ucsf+'/device/faq','Check project status')}</div>
    </div>
    <div class="mapSources"><span>These questions can overlap. The implant is still experimental.</span><span>${lead(topics.prototype.source.replace("#F2","#F3"),"Published roadmap")}</span></div>
   </details>
  </div>`
  $('testPapers').append(...papers)
  renderHelp()
  const buttons = [...place.querySelectorAll('[data-study]')]
  const cue = $('askPart')
  const experiment=$('experiment')
  let key, currentPart, returning
  function choose(which) {
    if (which === key) return
    const t=topics[which]
    if (!t) return
    stop()
    key=which
    experiment.open=false
    buttons.forEach(b=>{
      const active=b.dataset.study===key
      b.setAttribute('aria-pressed',String(active))
      $(b.dataset.study).hidden=!active
    })
    $('researchQuestion').textContent=t.question
    $('finding').textContent=t.evidence
    $('openQuestion').lastElementChild.textContent=t.unknown
    $('researchModel').innerHTML=t.action+' '+arrow
    $('paperLink').href=t.source
    $('paperLink').innerHTML='Read the source <span aria-hidden="true">↗</span>'
    $('experimentName').textContent=t.read
    $('studyType').textContent=t.kind
    $('researchArt').innerHTML=cutaway(key)
    $('nextQuestion').lastElementChild.textContent=t.next
    helpFor(t,key)
  }
  const focusTopic = () => moveTo(place,buttons.find(b=>b.dataset.study===key))
  for (const link of place.querySelectorAll('[data-explore]')){
    link.onclick=()=>{
      choose(link.dataset.explore)
      experiment.open=true
      moveTo(experiment.querySelector('summary'))
    }
  }
  const cueFor = part => {
    currentPart=parts[part]
    const preserved=returning && topics[returning].view===part
    if (!preserved) returning=undefined
    const target=returning||currentPart
    cue.hidden=!target
    cue.textContent=target ? (preserved?'Back to the research question ↓':topics[target].cue+' ↓') : ''
  }
  for (const b of buttons) b.onclick=()=>choose(b.dataset.study)
  cue.onclick=e=>{
    e.preventDefault()
    choose(returning||currentPart)
    focusTopic()
  }
  $('researchModel').onclick=()=>{
    const view=topics[key].view
    go(view,key)
    returning=key
    cueFor(view)
    moveTo(document.querySelector('.workbench'),document.querySelector('.switch [data-view="'+view+'"]'))
  }
  experiment.addEventListener('toggle',()=>{
    if(!experiment.open) stop()
  })
  place.querySelector('.helpShortcut').onclick=e=>{e.preventDefault();moveTo($('help'),$('helpTitle'))}
  function openRequested() {
    const target=location.hash.slice(1)
    if(['teaching','conversation','improve','support'].includes(target)){
      $(target).open=true
      requestAnimationFrame(()=>moveTo($(target).querySelector('summary')))
    }
    if (target.startsWith('research-') && Object.hasOwn(topics,target.slice(9))){
      choose(target.slice(9))
      requestAnimationFrame(focusTopic)
    }
  }
  // Leave the user's reading position alone unless an expanded row has
  // opened below the fold. Move only that summary into easy reach.
  for (const row of [experiment,$('roadmap'),...document.querySelectorAll('.helps>details')]) {
    const summary=row.querySelector('summary')
    summary.addEventListener('click',()=>{
      if (row.open||summary.getBoundingClientRect().bottom<innerHeight*.65) return
      requestAnimationFrame(()=>{
        if(row.open)summary.scrollIntoView({block:'start',behavior:'instant'})
      })
    })
  }
  addEventListener('hashchange',openRequested)
  choose('routes')
  openRequested()
  return {cueFor}
}
