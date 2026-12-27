// Original schematic for the research panel and the teaching materials.
// Draw all four views from the same paths so the reader never has to reorient.
const cells = [[48,108,-24],[106,137,23],[181,104,10],[252,134,-26],[328,107,19],[389,131,-4],[468,105,-28],[545,135,20],[608,108,16]]
const specks = [[26,136],[90,104],[137,112],[211,136],[297,115],[347,142],[440,115],[503,130],[577,110]]
const shift = (x, t) => ((x + 20 + t + 680) % 680) - 20
const fixed = n => Number(n.toFixed(1))
const blood = (x,y,a) => `<g transform="translate(${fixed(x)} ${y}) rotate(${a})">
 <ellipse rx="17" ry="10" fill="url(#kidRed)" stroke="#ffb7a3" stroke-width="1.4"/>
 <ellipse rx="8" ry="4.3" fill="#a93637" stroke="#fe9584" stroke-width=".9"/></g>`
const solute = (x,y) => `<path d="M ${fixed(x)} ${fixed(y-5.3)}l5.3 5.3-5.3 5.3-5.3-5.3Z" fill="#ffda7e" stroke="#ffefa9" stroke-width="1"/>`
const drop = (x,y) => `<circle cx="${fixed(x)}" cy="${fixed(y)}" r="5.9" fill="#184d56" stroke="#8fe7ff" stroke-width="3.4"/>`
const light = (match,topic) => topic==='prototype'||topic===match
function arrow(x,y,d,ink) {
 return `<path d="M-7 -8L2 0L-7 8" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" transform="translate(${x} ${y}) rotate(${d})"/>`
}
function restingFluid(){
 return [[153,154],[154,226],[154,264],[236,282],[391,282],[514,282],[468,247],[468,177],[468,143]].map(p=>drop(...p)).join('')+
 [[195,174],[195,245],[293,282],[443,282],[550,282],[599,282]].map(p=>solute(...p)).join('')
}
// t is an illustration clock. The symbols represent paths, never concentrations.
const follow = (fn,points,t) => {
 const n=points.length-1
 const u=Math.min(1,Math.max(0,t))*n
 const i=Math.min(n-1,Math.floor(u)),f=u-i
 const p=points[i],q=points[i+1]
 return fn(p[0]*(1-f)+q[0]*f,p[1]*(1-f)+q[1]*f)
}
function movingFluid(t){
 const wave = t%4
 const water=[[-15,119],[66,119],[154,119],[154,205],[154,282],[231,282],[310,282],[389,282],[468,282],[468,202],[468,119],[559,119],[657,119]]
 const outlet=[...water.slice(0,9),[531,282],[592,282],[631,282],[660,282]]
 const waste=[[-15,119],[85,119],[195,119],[195,205],[195,282],[273,282],[350,282],[428,282],[503,282],[581,282],[660,282]]
 let s=''
 for(let i=0;i<4;i++){
   s+=follow(drop,i===0?outlet:water,((wave+i)%4)/4)
   s+=follow(solute,waste,((wave+i+.48)%4)/4)
 }
 return s
}
export function cutaway(topic='prototype',time=null,options={}){
 const mark=topic==='prototype',channel=light('routes',topic),filter=light('membrane',topic),recovery=light('survival',topic)
 const label=options.label||'Blood cells stay in a channel above the filter. Some water and waste cross it. Kidney cells return some water to blood. The rest drains to the bladder.'
 const show=time!==null
 const dx=show?time*170:0
 const accent=filter?'#9ce2fc':'#bed4d9',mint=recovery?'#a1facf':'#a9c6bc'
 return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="368" viewBox="0 0 640 368" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}" font-family="Arial, sans-serif" font-size="23" font-weight="500">
 <defs>
  <linearGradient id="kidRed" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffab87"/><stop offset=".6" stop-color="#e06157"/><stop offset="1" stop-color="#be4d47"/></linearGradient>
  <linearGradient id="kidCh" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#7e3c39"/><stop offset=".46" stop-color="#613f47"/><stop offset="1" stop-color="#264e73"/></linearGradient>
  <linearGradient id="kidCe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6acbaa"/><stop offset="1" stop-color="#2e917d"/></linearGradient>
  <linearGradient id="kidUd" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#175563"/><stop offset=".59" stop-color="#194b4c"/><stop offset="1" stop-color="#685633"/></linearGradient>
  <clipPath id="fluidFrame"><rect x="17" y="79" width="606" height="223"/></clipPath>
  <clipPath id="cutFlow"><rect x="16" y="80" width="608" height="81" rx="10"/></clipPath>
 </defs>
 <rect x="69" y="54" width="495" height="264" rx="51" fill="#0d3436" stroke="${mark?'#99cbbd':'#427071'}" stroke-width="2.5"/>
 <rect x="79" y="64" width="475" height="244" rx="42" fill="none" stroke="#8dc3ac" stroke-opacity=".28"/>
 <g opacity="${channel?1:.65}">
  <rect x="16" y="85" width="608" height="70" rx="9" fill="url(#kidCh)" stroke="${channel?'#ffa593':'#af9e94'}" stroke-width="2"/>
  <g clip-path="url(#cutFlow)">${cells.map(([x,y,a])=>blood(shift(x,dx),y,a)).join('')}${specks.map(([x,y])=>solute(shift(x,dx),y)).join('')}</g>
  </g>
 <g fill="none" stroke-width="1.7">
   <path d="M31 73V47H98" stroke="#ffa092"/><path d="M609 73V47H540" stroke="#a6cfff"/>
 </g>
 <text x="28" y="36" fill="#ffc0ac">Blood in</text>
 <text x="612" y="36" text-anchor="end" fill="#afd7ff">Blood return</text>
 <path d="M154 158V265Q154 282 171 282H623" stroke="url(#kidUd)" stroke-width="36" fill="none" stroke-linejoin="round"/>
 <path d="M195 153V282M468 282V155" fill="none" stroke="#22606b" stroke-width="23"/>
 <path d="M136 155V265Q136 300 170 300H622M212 154V264H449V155M487 155V264H622" fill="none" stroke="#7faea8" stroke-width="1.6"/>
 <g opacity="${filter?1:.47}">
 <rect x="88" y="164" width="170" height="46" rx="11" stroke="#9deaff" fill="#235269" stroke-width="2"/>
 ${Array.from({length:13},(_,i)=>`<rect x="${96+i*12.1}" y="170" width="9" height="34" rx="4" fill="#a8d9e5" stroke="#e1f5ff" stroke-width="1"/>`).join('')}
 </g>
 <g opacity="${recovery?1:.49}">
 ${Array.from({length:6},(_,i)=>`<g transform="translate(${391+i*25},163)"><path d="M0 4Q10 -2 23 4V37Q11 50 0 37Z" fill="url(#kidCe)" stroke="#9de7c7" stroke-width="1.7"/><ellipse cx="11.5" cy="22" rx="6" ry="8" fill="#196756" stroke="#8be0bb"/></g>`).join('')}
 </g>
 <g stroke-width="2" fill="none">
 <path d="M102 212V238H65V324" stroke="${accent}"/><path d="M412 214V242H365V325" stroke="${mint}"/>
 <path d="M599 308V325" stroke="#ffdc97"/>
 </g>
 <text x="41" y="351" fill="${accent}" font-weight="${filter?700:500}">Silicon filter</text>
 <text x="353" y="351" fill="${mint}" font-weight="${recovery?700:500}" text-anchor="middle">Living cells</text>
 <text x="621" y="351" text-anchor="end" fill="#ffdb94">To bladder</text>
 <g clip-path="url(#fluidFrame)">${show?movingFluid(time):restingFluid()}</g>
 ${arrow(222,231,90,'#bbecff')}${arrow(328,282,0,'#c0e9ec')}${arrow(494,222,-90,'#b7ffdf')}${arrow(616,282,0,'#ffde88')}
 ${topic==='routes'?'<path d="M138 69H518M507 60L518 69L507 78" fill="none" stroke="#ffc4b6" stroke-width="3"/>':''}
 ${topic==='membrane'?'<rect x="80" y="157" width="186" height="61" rx="14" stroke="#c0f6ff" stroke-width="3" fill="none"/>':''}
 ${topic==='survival'?'<rect x="382" y="155" width="166" height="60" rx="14" stroke="#bcffce" stroke-width="3" fill="none"/>':''}
 </svg>`
}
