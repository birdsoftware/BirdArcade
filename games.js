const games=[
 ['VoltRun','Racing','Race through four worlds. Use arrows to ride and Space for a light wall.'],
 ['Orbit Break','Action','Move with ← → or drag. Catch gold stars and weave through the asteroid field. Three hits end your flight.'],
 ['Hex Bloom','Puzzle','Light all 19 cells. Tap a hex to flip it and its neighbors. Try to solve each board in as few moves as possible.'],
 ['Deep Drift','Action','Hold Space or press the screen to rise. Release to dive. Thread the submarine through the coral gates.']
]
const $=id=>document.getElementById(id),modal=$('modal'),board=$('board'),ctx=board.getContext('2d'),q=$('query'),TAU=Math.PI*2
let local={}
function read(k,d){try{return JSON.parse(localStorage.getItem('bird-'+k))??d}catch{return local[k]??d}}
function write(k,v){local[k]=v;try{localStorage.setItem('bird-'+k,JSON.stringify(v))}catch{}}
let saved=read('saved',[]),recent=read('recent',[]),page=0,filter='All',limit=20,playing=-1,frame=0
function heart(i){let yes=saved.includes(i);return '<button class="save '+(yes?'saved':'')+'" aria-label="'+(yes?'Remove from':'Add to')+' favorites: '+games[i][0]+'" aria-pressed="'+yes+'" onclick="favorite('+i+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z"/></svg></button>'}
function favorite(i){saved=saved.includes(i)?saved.filter(x=>x!==i):[i,...saved];write('saved',saved);render()}
function tab(i){page=i;filter='All';limit=20;q.value='';render()}
function render(){
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===page))
 $('hero').hidden=!!(page||q.value||filter!=='All')
 $('spot').innerHTML=heart(0)
 $('chips').innerHTML=['All',...new Set(games.map(x=>x[1]))].map(g=>'<button class="'+(g===filter?'on':'')+'">'+g+'</button>').join('')
 let list=(page===1?saved:page===2?recent:games.map((_,i)=>i)).filter(i=>games[i]&&(filter==='All'||games[i][1]===filter)&&games[i].slice(0,2).join(' ').toLowerCase().includes(q.value.trim().toLowerCase()))
 $('title').textContent=q.value?'Search results':['Game room','Favorites','Recently played'][page]
 $('grid').innerHTML=list.slice(0,limit).map(i=>'<article class="tile"><button class="open" onclick="launch('+i+')"><div class="art">'+cover(i)+'</div><div class="meta">'+games[i][0]+'<span class="arrow">↗</span></div><div class="sub">'+games[i][1]+' &nbsp; / &nbsp; 1 player</div></button>'+heart(i)+'</article>').join('')||'<div class="empty">'+(filter!=='All'||q.value?'No matches. Try another title or genre.':page===1?'Tap a heart to save a game here.':'Your recently played games will appear here.')+'</div>'
 if(list.length>limit)$('grid').insertAdjacentHTML('beforeend','<button class="play" onclick="limit+=20;render()">Show more</button>')
}
$('hero').insertAdjacentHTML('afterbegin',cover(0,true))
$('chips').onclick=e=>{if(e.target.tagName==='BUTTON'){filter=e.target.textContent;limit=20;render()}}
q.oninput=()=>{limit=20;render()}
function about(){$('gameBox').hidden=true;$('nameGame').textContent='Brian Bird';$('guide').textContent='Welcome to BirdArcade, my collection of original games. Pick a cabinet and play for free. Favorites, scores and recent plays stay in this browser.';modal.showModal()}
function launch(i){
 recent=[i,...recent.filter(n=>n!==i)].slice(0,100);write('recent',recent);render()
 if(!i){location.href='VoltRun.html';return}
 playing=i;$('gameBox').hidden=false;$('nameGame').textContent=games[i][0];$('guide').textContent=games[i][2];modal.showModal();start()
}
let held={},tap=false,dead=false,score,life,best,unit,vy,time,last,spawn,things,tiles,round,moves
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
function report(){let n=playing===2?round-1:score;if(n>best){best=n;write('best'+playing,best)}$('status').textContent=playing===2?'Board '+round+'   /   Moves '+moves+'   /   Best streak '+best:'Score '+score+'   /   Best '+best+(playing===1?'   /   Hull '+'♥'.repeat(life):'')}
function flip(m){for(let a of tiles)if(Math.hypot(m.x-a.x,m.y-a.y)<65)a.on=!a.on}
function puzzle(){
 tiles=[];moves=0
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(Math.abs(a+b)<=2)tiles.push({x:250+(a+b/2)*62,y:180+b*54,on:true})
 for(let i=0;i<Math.min(14,2+round);i++)flip(tiles[(i*7+round*5)%19])
 if(tiles.every(a=>a.on))flip(tiles[9])
 drawPuzzle()
}
function drawPuzzle(){
 ctx.fillStyle='#092733';ctx.fillRect(0,0,500,360)
 for(let a of tiles){ctx.fillStyle=a.on?'#b7ff62':'#235461';ctx.beginPath();for(let j=0;j<6;j++)ctx.lineTo(a.x+33*Math.sin(j*TAU/6),a.y+33*Math.cos(j*TAU/6));ctx.fill();circle(a.x,a.y,6,a.on?'#289c61':'#122733')}
 report()
}
function start(){
 cancelAnimationFrame(frame);held={};tap=dead=false;life=3;time=score=vy=0;round=1;unit=playing===1?250:180;things=[];spawn=.25;best=read('best'+playing,0);board.focus()
 if(playing===2){puzzle();return}
 last=performance.now();frame=requestAnimationFrame(loop)
}
function loop(now){
 let dt=Math.min(.04,(now-last)/1000);last=now;time+=dt;spawn-=dt
 ctx.fillStyle=playing===1?'#170e34':'#053555';ctx.fillRect(0,0,500,360)
 for(let i=0;i<64;i++)circle((i*137+500-(time*26)%500)%500,(i*i*43+time*31)%360,1+i%2,'#9cecff6a')
 if(playing===1){
 unit=Math.max(17,Math.min(483,unit+((held.ArrowRight?1:0)-(held.ArrowLeft?1:0))*dt*340))
 if(spawn<=0){things.push({x:25+Math.random()*450,y:-22,gold:Math.random()<.42});spawn=Math.max(.17,.52-time*.006)}
 for(let o of things){o.y+=dt*Math.min(370,138+time*5);circle(o.x,o.y,15,o.gold?'#ffca43':'#c26991');circle(o.x-4,o.y-4,6,o.gold?'#fff3aa':'#773457');if(Math.hypot(o.x-unit,o.y-315)<26){o.y=420;if(o.gold)score+=10;else if(--life<=0){dead=true;break}}}
 things=things.filter(o=>o.y<391)
 ctx.fillStyle='#72fff6';ctx.beginPath();ctx.moveTo(unit,294);ctx.lineTo(unit-20,334);ctx.lineTo(unit,325);ctx.lineTo(unit+20,334);ctx.fill();circle(unit,318,6,'#233568')
 }else{
 vy=Math.max(-225,Math.min(225,vy+dt*((tap||held.Space||held.ArrowUp)?-560:440)));unit+=vy*dt
 if(unit<14||unit>346)dead=true
 if(spawn<=0){things.push({x:530,y:96+Math.random()*166});spawn=Math.max(1.25,2.15-time*.018)}
 for(let o of things){o.x-=dt*Math.min(250,140+time*2);ctx.fillStyle='#17b6a4';ctx.fillRect(o.x,0,42,o.y-71);ctx.fillRect(o.x,o.y+71,42,360);if(o.x<130&&o.x>48&&Math.abs(unit-o.y)>56)dead=true;if(o.x<48&&!o.done){score++;o.done=true}}
 things=things.filter(o=>o.x>-48)
 ctx.fillStyle='#ff914e';ctx.fillRect(81,unit-10,17,20);circle(110,unit,16,'#ffd561');circle(115,unit-2,8,'#05739c')
 }
 report()
 if(dead){ctx.fillStyle='#050817cc';ctx.fillRect(0,0,500,360);ctx.textAlign='center';ctx.font='bold 32px monospace';ctx.fillStyle='#fff';ctx.fillText('GAME OVER',250,184);return}
 frame=requestAnimationFrame(loop)
}
function pointer(e){let r=board.getBoundingClientRect(),x=(e.clientX-r.left)*500/r.width,y=(e.clientY-r.top)*360/r.height;if(playing===1)unit=Math.max(17,Math.min(483,x));if(playing===2){let m=tiles.find(o=>Math.hypot(x-o.x,y-o.y)<31);if(m){flip(m);moves++;if(tiles.every(a=>a.on)){round++;puzzle()}else drawPuzzle()}}}
board.onpointerdown=e=>{board.setPointerCapture(e.pointerId);tap=true;pointer(e)}
board.onpointermove=e=>{if(tap&&playing===1)pointer(e)}
board.onpointerup=board.onpointercancel=()=>tap=false
window.onkeydown=e=>{if(playing<0){if(e.key==='/'&&e.target!==q&&!modal.open){e.preventDefault();q.focus()}return}if(['Space','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)&&e.target===board){e.preventDefault();held[e.code]=true}}
window.onkeyup=e=>held[e.code]=false
window.onblur=()=>{tap=false;held={}}
$('again').onclick=start
modal.onclose=()=>{cancelAnimationFrame(frame);playing=-1}
render()

