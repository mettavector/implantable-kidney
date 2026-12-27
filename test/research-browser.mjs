// Build a self-contained test document for the draft. Navigation, outbound
// downloads and clipboard writes are intercepted. Nothing leaves the browser.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resources} from '../src/resources.mjs'
const [width,height,mode='online'] = process.argv.slice(2)
const files=resources.map(f=>{
 const b=readFileSync(f.href)
 return [f.name,b.length,createHash('sha256').update(b).digest('hex')]
})
async function run(mode,files) {
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 let tests=0
 const b=e=>e.getBoundingClientRect()
 const eq=(value,label)=>{tests++;if(!value)throw Error(label)}
 const select=k=>q('[data-study="'+k+'"]')
 const one=()=>q('[data-study][aria-pressed=true]')
 const narrow=()=>document.documentElement.scrollWidth-innerWidth
 const bar=()=>b(q('.tourBar')).bottom
 const point=(el,where)=>{
   const box=b(el)
   eq(box.left>=-1&&box.right<=innerWidth+1&&box.width>=10,where+' width '+box.width)
   eq(box.top>=bar()-.5&&box.top<innerHeight,where+' top '+box.top+' under '+bar())
   const middle=document.elementFromPoint(box.left+box.width*.5,Math.min(box.bottom-1,box.top+box.height*.5))
   eq(middle===el||el.contains(middle),where+' covered by '+middle?.className)
 }
 const hit=(el,where)=>{el.scrollIntoView({block:'center',behavior:'instant'});point(el,where)}
 const states={routes:'implant',membrane:'filter',survival:'cells',prototype:'implant'}
 eq(all('[data-study]').length===4&&one().dataset.study==='routes','first question')
 eq(all('#help details[open],#studies details[open]').length===0,'details initially closed')
 if(mode==='offline') eq(b($('studies')).top>=bar()&&b($('studies')).top<bar()+30,'starts in research')
 eq(new Set(all('[id]').map(x=>x.id)).size===all('[id]').length,'unique ids')
 eq(all('a[href^="#"]').every(a=>$(a.getAttribute('href').slice(1))),'no orphaned links')
 const sources=new Set(),prompts=new Set(),cards=new Set()
 $('reset').click()
 q('[data-try="low"]').click()
 if($('pause').ariaLabel?.startsWith('Pause'))$('pause').click()
 const paused=$('pause').getAttribute('aria-label')
 const balance=$('liters').textContent+' '+$('fil').textContent
 for (const [key,view] of Object.entries(states)){
   const button=select(key)
   hit(button,'topic '+key)
   button.click()
   eq(one()===button&&all('[data-study][aria-pressed=true]').length===1,'selection '+key)
   eq(!$('experiment').open,'details close '+key)
   eq(!$(key).hidden&&all('.paper:not([hidden])').length===1,'paper current '+key)
   eq($('paperLink').href===$(key).querySelector('.cite a').href,'citation '+key+' '+$('paperLink').href)
   eq($('paperLink').href.startsWith('https:')&&$('paperLink').rel.includes('noopener'),'external source')
   sources.add($('paperLink').href)
   prompts.add($('discussion').textContent)
   cards.add($('starter').textContent)
   eq(narrow()<=1,'article overflow '+key+' '+narrow())
   const summary=q('#experiment summary')
   hit(summary,'open evidence')
   summary.click()
   eq($('experiment').open&&b($(key)).height>80,'evidence open '+key)
   eq(narrow()<=1,'paper overflow '+key+' '+narrow())
   const extra=$(key).querySelector('summary')
   hit(extra,'study limit')
   extra.click()
   eq(extra.parentNode.open,'limitation visible')
   hit($('researchModel'),'model')
   $('researchModel').click()
   const v=q('.switch [aria-pressed=true]')
   eq(v?.dataset.view===view&&document.activeElement===v,'focus reaches model '+key)
   point(v,'view')
   eq(key!=='routes'||$('calltitle').textContent.startsWith('Blood takes'),'blood route')
   eq(!$('askPart').hidden&&$('askPart').textContent.includes('Back to'),'return cue '+key)
   hit($('askPart'),'return link '+key)
   $('askPart').click()
   eq(document.activeElement===button&&one()===button,'return focus '+key)
   eq($('experiment').open&&extra.parentNode.open,'evidence kept '+key)
   eq($('pause').getAttribute('aria-label')===paused&&q('[data-try=low]').getAttribute('aria-pressed')==='true','settings')
   eq(balance===$('liters').textContent+' '+$('fil').textContent,'balance unchanged')
   eq(b($('researchTitle')).top>=bar()-.5,'title covered')
   hit(q('.helpShortcut'),'help')
   q('.helpShortcut').click()
   eq(document.activeElement===$('helpTitle')&&b($('helpTitle')).top>=bar()-.5,'help jump')
 }
 eq([sources,prompts,cards].every(z=>z.size===4),'contextual copy')
 for(const [key,part] of [['membrane','filter'],['prototype','implant'],['survival','cells']]){
   q('[data-view='+part+']').click()
   $('askPart').click()
   eq(one()===select(key),'contextual question '+part)
 }
 q('[data-view=body]').click()
 eq($('askPart').hidden,'no extra prompt on body')
 q('#roadmap summary').click()
 eq($('roadmap').open&&narrow()<=1,'overview')
 for(const button of all('[data-explore]')){
   hit(button,'roadmap')
   button.click()
   eq($('experiment').open&&one().dataset.study===button.dataset.explore,'map leads to experiment')
   point(q('#experiment summary'),'map jump')
 }
 for(const d of all('.helps>details')){
   hit(d.firstElementChild,'role')
   d.firstElementChild.click()
   eq(d.open&&narrow()<=1,'opened '+d.id+' '+narrow())
 }
 eq(all('#support a').length===3&&all('#support a').every(a=>a.href.startsWith('https://pharm.ucsf.edu/kidney/')),'official links')
 $('teaching').open=false
 $('kitShortcut').click()
 eq($('teaching').open&&document.activeElement===q('#teaching summary'),'footer direct entry')
 point(q('#teaching summary'),'teaching')
 const media=all('#materialList a')
 eq(media.length===4,'file count')
 for(const file of media){
   hit(file,'file '+file.download)
   eq(b(file).height>=44,'download touch size')
 }
 let msg=''
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{msg=text}}})
 $('copyIntro').click()
 await Promise.resolve()
 eq(msg===$('starter').textContent&&msg.includes('https://mettavector.github.io/implantable-kidney/#studies')&&!msg.includes('file:'),'copy public URL only')
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined})
 $('copyIntro').click()
 eq(!$('manualCopy').hidden&&$('manualCopy').value===msg,'copy fallback')
 eq(narrow()<=1,'manual copy overflow')
 const capture=[]
 const originalURL=URL.createObjectURL.bind(URL)
 URL.createObjectURL=blob=>{capture.push(blob);return originalURL(blob)}
 $('materialList').addEventListener('click',e=>e.preventDefault())
 for (const [i,file] of media.entries()){
   const [name,bytes,sha]=files[i]
   const n=capture.length
   eq(file.download===name,'file name')
   file.firstElementChild.click()
   if(mode==='offline'){
      eq(capture.length===n+1&&file.href.startsWith('blob:'),'offline blob '+name)
      const blob=capture.at(-1)
      eq(blob.size===bytes,'offline bytes '+name)
      if(crypto.subtle){
        const data=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
        eq([...new Uint8Array(data)].map(i=>i.toString(16).padStart(2,'0')).join('')===sha,'digest '+name)
      }
      file.click()
      eq(capture.length===n+1,'reuse cached local file')
   }else eq(file.getAttribute('href')==='assets/'+name,'production link')
 }
 console.log('RESEARCH_OK',innerWidth,innerHeight,mode,tests,capture.length,crypto.subtle?'sha':'bytes')
}
const html=readFileSync(mode==='offline'?'out/Nephron-preview.html':'index.html','utf8')
const check='<script>addEventListener("load",()=>('+run.toString()+')('+JSON.stringify(mode)+','+JSON.stringify(files)+').catch(e=>console.log("FAIL",e.message)))</script>'
const test=html.replace('</body>',()=>check+'</body>')
const page='<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0!important;padding:0!important}iframe{display:block;border:0;width:'+width+'px;height:'+height+'px}</style><iframe></iframe><script>const bytes=Uint8Array.from(atob("'+Buffer.from(test).toString('base64')+'"),c=>c.charCodeAt(0));document.querySelector("iframe").src=URL.createObjectURL(new Blob([bytes],{type:"text/html"}))</script></html>'
writeFileSync('checks/research-'+width+'x'+height+'-'+mode+'.html',page)
