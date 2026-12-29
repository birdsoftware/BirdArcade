const fs = require('node:fs')
fs.mkdirSync('dist',{recursive:true})
for(const file of ['index.html','games.js','arcade.css','art.js'])fs.copyFileSync(file,'dist/'+file)
const data=Buffer.concat([0,1,2,3].map(i=>fs.readFileSync('voltrun-'+i+'.part')))
if(data.length!==66595504)throw Error('Incomplete VoltRun data')
let page=data.toString()
function patch(from,to){
 if(!page.includes(from))throw Error('Missing anchor '+from)
 page=page.replace(from,()=>to)
}
const layout=`
@media (any-pointer:coarse),(max-width:700px){
 body{overscroll-behavior:none;-webkit-touch-callout:none;-webkit-user-select:none;--edge:max(14px,env(safe-area-inset-bottom));--pad:clamp(60px,17vmin,90px);--wide:clamp(116px,34vmin,196px)}
 button{touch-action:none;-webkit-tap-highlight-color:transparent}
 header{left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top))}
 #pause{height:44px;width:44px;border-radius:50%}
 #keys,footer #touch{display:none}
 footer{bottom:var(--edge);left:0;right:0;justify-content:center;pointer-events:none;z-index:3}
 footer>div:first-child{font-size:10px;text-shadow:0 1px 4px #000}
 #speed{font-size:22px}
 body.riding footer #touch{display:contents}
 #steerPad,#pedals{bottom:var(--edge);position:fixed;pointer-events:auto;display:flex;align-items:center;touch-action:none}
 #steerPad{left:max(13px,env(safe-area-inset-left));height:var(--pad);width:var(--wide);background:#071633ca;border:1px solid #66faff9e;border-radius:60px;box-shadow:inset 0 0 14px #1499da4a;justify-content:space-between;color:#7ef6ff;font:900 30px Arial;padding:0 10px}
 #steerPad * ,#pedals *{pointer-events:none}
 #knob{position:absolute;left:50%;top:50%;height:75%;aspect-ratio:1;transform:translate(-50%,-50%);border:2px solid #c5ffff;border-radius:50%;background:radial-gradient(circle at 40% 25%,#bbffff,#24ceec 50%,#185288 83%);box-shadow:0 0 14px #00dfff85}
 #pedals{right:max(13px,env(safe-area-inset-right));gap:7px;height:var(--pad)}
 #pedals button{border:2px solid;border-radius:50%;width:var(--pad);height:var(--pad);padding:0;background:#062332dc;color:#64fff2;font:bold 11px Arial;display:grid;align-content:center;justify-items:center;gap:3px}
 #pedals #brakePad{color:#ff8eac;background:#310c20d9;width:calc(var(--pad)*.84);height:calc(var(--pad)*.84);font-size:10px}
 #pedals svg{width:24px;height:17px;stroke:currentColor;fill:none;stroke-width:3}
 #pedals #gasPad.down{background:#60fff3;color:#022530;box-shadow:0 0 18px #32ffff99}
 #pedals #brakePad.down{background:#ff688e;color:#280619;box-shadow:0 0 18px #ff418888}
 #wall,#music{bottom:calc(var(--edge) + var(--pad) + 12px)!important;min-height:44px;border-radius:26px;padding:9px 13px!important;font-size:11px!important}
 #wall{right:max(14px,env(safe-area-inset-right))!important}
 #music{left:max(14px,env(safe-area-inset-left))!important}
 #menu{z-index:4;top:18%;padding:12px 8px}
 #note{line-height:1.5;letter-spacing:.5px;max-width:490px;margin:12px auto}
 #go,#alternate,#chipStart{font-size:13px;padding:13px 16px!important;margin:4px}
 #menu:not([hidden])~footer{display:none}
}
@media (max-width:520px){
 #hud{gap:8px}small{font-size:8px;letter-spacing:.5px}
 #steerPad{width:32vw}#pedals{gap:5px}
 #menu{top:22%}#menu button{display:block;min-width:194px;margin:9px auto}
 footer>div:first-child{display:grid;text-align:center;transform:translateX(-7px)}
 #speed{font-size:17px}
}
@media (max-height:510px) and (orientation:landscape){
 #menu{top:19%;padding:4px 0}h1{font-size:36px}#note{margin:6px auto}
 #music{font-size:10px!important}
 body:not(.riding) #music{bottom:10px!important}
}
`
patch('initial-scale=1,user-scalable=no','initial-scale=1,viewport-fit=cover,user-scalable=no')
patch('</style>',layout+'</style>')
patch(page.slice(page.indexOf('<div id="touch">'),page.indexOf('</footer>')),`<div id="touch">
<div id="steerPad" role="group" aria-label="Slide to steer"><span>‹</span><i id="knob"></i><span>›</span></div>
<div id="pedals" role="group" aria-label="Speed controls">
<button id="brakePad"><svg viewBox="0 0 28 18"><path d="M4 4L14 13 24 4"/></svg>BRAKE</button>
<button id="gasPad"><svg viewBox="0 0 28 18"><path d="M4 10L14 2 24 10M4 17L14 9 24 17"/></svg>GAS</button>
</div></div>`)
function phoneInput(){
 const stick=$('steerPad'),throttle=$('gasPad'),stop=$('brakePad'),pedals=$('pedals'),knob=$('knob')
 const active=new Map(),phone=matchMedia('(any-pointer:coarse),(max-width:700px)')
 const note=$('note'),original=note.textContent
 function instructions(){if(phone.matches)$('music').textContent=$('music').textContent.split(' ·')[0];if(state==='ready')note.textContent=phone.matches?'Slide left or right to steer. Hold GAS to accelerate. Tap WALL after passing a rival.':original}
 instructions()
 function sync(){
  let steer=0,gas=false,brake=false
  for(let pad of active.values()){
   if(pad.steer)steer=pad.value
   else if(pad.value===1)gas=true
   else if(pad.value===-1)brake=true
  }
  if(steer!==touchAxis){
   if(steer>.36&&touchAxis<=.36)grabTurn('d')
   if(steer<-.36&&touchAxis>=-.36)grabTurn('a')
   touchAxis=steer
   knob.style.left=50+steer*28+'%'
  }
  touchGas=gas&&!brake;touchBrake=brake
  throttle.classList.toggle('down',touchGas);stop.classList.toggle('down',brake)
 }
 function clear(){active.clear();keys={};sync()}
 function finish(e){if(active.delete(e.pointerId))sync()}
 function move(e){
  const pad=active.get(e.pointerId)
  if(!pad)return
  if(state!=='play'||wipe||e.buttons===0){finish(e);return}
  const r=(pad.steer?stick:pedals).getBoundingClientRect()
  const dx=(e.clientX-r.left)/r.width,dy=(e.clientY-r.top)/r.height
  if(dy<-.48||dy>1.48||dx<-.32||dx>1.32)pad.value=0
  else if(pad.steer){
   const f=dx-.5
   pad.value=Math.sign(f)*Math.min(1,Math.max(0,(Math.abs(f)-.075)/.255))
  }else pad.value=dx<(stop.getBoundingClientRect().right-r.left+3)/r.width?-1:1
  sync()
 }
 for(let zone of [stick,pedals]){
  zone.oncontextmenu=e=>e.preventDefault()
  zone.onpointerdown=e=>{
   if(state!=='play'||wipe||e.button!==0)return
   e.preventDefault()
   if(zone===stick)for(let [id,p] of active)if(p.steer)active.delete(id)
   active.set(e.pointerId,{steer:zone===stick,value:0})
   try{zone.setPointerCapture(e.pointerId)}catch{}
   move(e)
  }
  zone.addEventListener('lostpointercapture',finish)
 }
 window.addEventListener('pointermove',move,true)
 for(let name of ['pointerup','pointercancel'])window.addEventListener(name,finish,true)
 function lastTouch(e){if(!e.touches.length&&active.size){active.clear();sync()}}
 for(let name of ['touchend','touchcancel'])window.addEventListener(name,lastTouch,{capture:true,passive:true})
 for(let name of ['blur','pagehide','orientationchange','resize'])window.addEventListener(name,clear)
 document.addEventListener('visibilitychange',()=>{clear();if(document.hidden&&state==='play')pause()})
 phone.addEventListener?.('change',()=>{clear();instructions()})
 return {clear,phone}
}
patch("document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true;grabTurn(b.dataset.k)};b.onlostpointercapture=()=>keys[b.dataset.k]=false})",
 'const controls49=('+phoneInput.toString()+')()')
patch('let W,H,F,Y,X,state=', 'let touchAxis=0,touchGas=false,touchBrake=false;let W,H,F,Y,X,state=')
patch('let dir=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft))','let dir=touchAxis||(Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft)))')
page=page.replaceAll('keys.s||keys.arrowdown','touchBrake||keys.s||keys.arrowdown').replaceAll('keys.w||keys.arrowup','touchGas||keys.w||keys.arrowup')
patch('function menu(s){','function menu(s){controls49.clear();')
patch('function fallStart(side){','function fallStart(side){controls49.clear();')
patch('function start(){if(!graphicsReady)return;', 'function start(){if(!graphicsReady)return;if(state!=="play")controls49.clear();')
patch("function toggleTrack(){musicOn=!musicOn;$('music').textContent=musicOn?'♫ ON · M':'♫ OFF · M';playScore()}","function toggleTrack(){musicOn=!musicOn;$('music').textContent=(musicOn?'♫ ON':'♫ OFF')+(controls49.phone.matches?'':' · M');playScore()}")
patch("'SPACE  /  WALL'", "(controls49.phone.matches?'⚡ WALL':'SPACE  /  WALL')")
patch('last=now;if(state==="story")',`last=now;let ride49=state==="play"&&!wipe;if(!ride49&&document.body.classList.contains("riding"))controls49.clear();document.body.classList.toggle("riding",ride49);if(state==="story")`)
fs.writeFileSync('dist/VoltRun.html',page)

