import {rampPath,asPoint,queen,clamp,distance} from './path.js'
import {crewStatus} from './workers.js'

const colors={
 rock:'#d0b181',trail:'#e9cf9d',hidden:'#59c6bc',team:'#ff9156',me:'#72efff',
 nest:'#ffd16a',site:'#b0dc71'
}
const depth=p=>Math.max(0,-p.y).toFixed(1).replace('.',',')+' cm'
const $=q=>document.querySelector(q)

export function atlas(s,caves,kinds,go,exit,crew){
 const panel=$('#panel'),article=$('article')
 panel.classList.add('atlas')
 const workers=s.workers.slice(0,s.crew)
 const jobs=crewStatus(s)
 article.innerHTML=`
 <section id="chart">
 <canvas aria-label="Réseau des galeries explorées"></canvas>
 <div id="viewTabs">${['Relief','Dessus','Profil'].map((m,i)=>'<button data-view="'+i+'">'+m+'</button>').join('')}</div>
 <div id="mapZoom">
  <button aria-label="Agrandir la carte">+</button>
  <button aria-label="Réduire la carte">−</button>
  <button aria-label="Tourner la carte"><svg viewBox="0 0 24 24"><path d="M5 8a8 8 0 1 1-1 6M5 3v6h6"/></svg></button>
  <button aria-label="Tout afficher"><svg viewBox="0 0 24 24"><path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/></svg></button>
 </div>
 <div id="legend">${[['trail','Galeries'],['team','Chantiers'],['hidden','Naturelles'],['site','Cultures']].map(([k,t])=>'<span style="--ink:'+colors[k]+'">'+t+'</span>').join('')}</div>
 </section>
 <div id="mapFoot">
 <div><b id="where"></b><small id="metric"></small></div>
 <button id="locate">Ma position</button><button id="manage">Équipe · ${jobs.active}</button>
 <button id="go"></button>
 </div>`
 const canvas=$('#chart canvas'),ctx=canvas.getContext('2d')
 const points=[],targets=[],labels=[]
 let view=0,rotation=-.39,panX=0,panY=0,zoom=1,w,h,scale,cx,cy,selection=null
 function add(p,k,r=1.6,nav=true){
  let entry={p,k,r}
  points.push(entry)
  if(nav)targets.push(entry)
  return entry
 }
 function pin(p,k,name,r=1.7){
  const entry=add(p,k,r)
  entry.name=name;labels.push(entry);return entry
 }
 for(let p of rampPath())add(p,'trail',1.8)
 const excavated=new Set(s.workers.flatMap(w=>w.marks))
 for(let i=0;i<s.strokes.length;i++){
  const a=s.strokes[i]
  add(asPoint(a),excavated.has(i)?'team':'trail',a[3],a.length===4)
 }
 for(let i of s.found)for(let p of caves[i].path)add(p,'hidden',p.r)
 for(let p of s.sites)pin(p,'site',kinds[p.type])
 for(let [i,m] of workers.entries())pin(m,'team','Ouvrière '+(i+1))
 const gate=pin(rampPath()[0],'trail','Entrée',1.93)
 const nest=pin(queen,'nest','Reine',4.6)
 const me=pin(s,'me','Vous',.74)
 function project(p){
  let a=view===1?0:rotation,t=view===0?.81:view===1?Math.PI/2:0
  let z=p.z*Math.cos(a)-p.x*Math.sin(a)
  return [p.x*Math.cos(a)+p.z*Math.sin(a),z*Math.sin(t)-p.y*Math.cos(t),z*Math.cos(t)+p.y*Math.sin(t)]
 }
 function screen(p){
  const [x,y]=project(p)
  return [w/2+panX+(x-cx)*scale,h/2+panY+8+(y-cy)*scale]
 }
 function circle(x,y,r,ink){
  ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 function line(x,y,a,b,ink,width=1){
  ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function label(x,y,name,ink){
  ctx.font='12px Nunito, sans-serif'
  const width=ctx.measureText(name).width+18
  let left=clamp(x-width*.5,5,w-width-5)
  ctx.beginPath();ctx.roundRect(left,y-11,width,22,10)
  ctx.fillStyle='#0a191bfa';ctx.fill();ctx.strokeStyle=ink+'8a';ctx.lineWidth=1;ctx.stroke()
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.fillText(name,left+width/2,y+4)
 }
 function symbol(t){
  const {x,y,k}=t,ink=colors[k]
  if(k==='me'){
   let [ax,ay]=screen({x:s.x-Math.sin(s.yaw),z:s.z-Math.cos(s.yaw),y:s.y})
   const a=Math.atan2(ay-y,ax-x)
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   const g=ctx.createRadialGradient(0,0,1,0,0,65)
   g.addColorStop(0,'#63edff96');g.addColorStop(1,'#63edff00')
   ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,65,-.48,.48);ctx.fillStyle=g;ctx.fill()
   circle(0,0,22,'#60eeff33');circle(0,0,14,ink);circle(0,0,12,'#053041')
   ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,-6.5);ctx.lineTo(-3,0);ctx.lineTo(-6,6.5);ctx.closePath()
   ctx.fillStyle='#e2ffff';ctx.fill();ctx.restore()
  }else if(t===nest){
   circle(x,y,15,'#35230e');circle(x,y,13,ink)
   ctx.fillStyle='#392109';ctx.beginPath()
   for(let [i,j] of [[-8,-4],[-4,-1],[0,-7],[4,-1],[8,-4],[6,5],[-6,5]])ctx.lineTo(x+i,y+j)
   ctx.fill()
  }else{
   circle(x,y,10,'#0b1718');circle(x,y,8,ink);circle(x,y,3,'#201e18')
  }
 }
 function paint(){
  const pixel=Math.min(2,window.devicePixelRatio||1)
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  canvas.width=w*pixel;canvas.height=h*pixel;ctx.scale(pixel,pixel)
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
  for(let t of points){
   let [x,y,d]=project(t.p)
   minX=Math.min(minX,x-t.r);maxX=Math.max(maxX,x+t.r)
   minY=Math.min(minY,y-t.r);maxY=Math.max(maxY,y+t.r)
   t.d=d
  }
  cx=(minX+maxX)/2;cy=(minY+maxY)/2
  scale=Math.max(.001,Math.min((w-85)/(maxX-minX),(h-110)/(maxY-minY)))*zoom
  for(let t of points)[t.x,t.y]=screen(t.p)
  points.sort((a,b)=>a.d-b.d)
  let g=ctx.createRadialGradient(w*.47,h*.43,0,w/2,h/2,w*.78)
  g.addColorStop(0,'#223634');g.addColorStop(1,'#071113')
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  const interval=scale*Math.pow(2,Math.round(Math.log2(42/scale)))
  for(let x=(w/2+panX)%interval;x<w;x+=interval)line(x,0,x,h,'#c4f7ed0b')
  for(let y=(h/2+panY)%interval;y<h;y+=interval)line(0,y,w,y,'#c4f7ed0b')
  // Project the brush radii with a shaded bevel. Works for shafts and
  // cavities as well as paths without drawing false links between strokes.
  for(let pass=0;pass<6;pass++){
   for(let t of points){
    const r=clamp(scale*t.r*.8,3,Math.max(w,h)*.42),ink=colors[t.k]
    if(t.x< -r-8||t.y< -r-8||t.x>w+r+8||t.y>h+r+8)continue
    if(pass===0)circle(t.x,t.y+4,r+5,'#081213')
    if(pass===1)circle(t.x,t.y,r+2,'#76654b')
    if(pass===2)circle(t.x,t.y,r,'#392c21')
    if(pass===3)circle(t.x,t.y-r*.08,r*.86,t.k==='hidden'?'#21524b':t.k==='team'?'#913f20':'#775437')
    if(pass===4)circle(t.x,t.y-r*.16,r*.69,ink)
    if(pass===5)circle(t.x,t.y-r*.31,r*.29,t.k==='hidden'?'#9cfbe5':t.k==='team'?'#ffd19d':'#fff0c8')
   }
  }
  for(const t of labels)if(t!==me)symbol(t)
  symbol(me)
  const placed=[]
  for(let t of [me,nest,gate,...labels.filter(t=>t!==me&&t!==nest&&t!==gate)]){
   if(t.x<0||t.x>w||t.y<0||t.y>h)continue
   const name=t===me?'Vous':t.name
   const width=ctx.measureText(name).width+23
   for(let [dx,dy] of [[0,-33],[0,33],[55,-26],[-55,-26],[44,34]]){
    const x=t.x+dx,y=t.y+dy
    if(y<52||y>h-44||x<15||x>w-26||placed.some(p=>Math.abs(p.y-y)<26&&Math.abs(p.x-x)<(width+p.width)*.5))continue
    if(labels.some(p=>Math.abs(p.y-y)<22&&Math.abs(p.x-x)<width/2+6))continue
    line(t.x+dx*.44,t.y+dy*.44,x,y,colors[t.k]+'ca')
    label(x,y,name,colors[t.k]);placed.push({x,y,width});break
   }
  }
  if(selection){
   const {x,y}=selection
   ctx.beginPath();ctx.arc(x,y,19,0,2*Math.PI);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
  }
  ctx.textAlign='center';ctx.font='11px Nunito';ctx.fillStyle='#f9e3af'
  if(view!==2){
   ctx.save();ctx.translate(27,39);ctx.rotate(view===1?0:rotation);ctx.fillText('N',0,-14)
   ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-5,7);ctx.lineTo(0,4);ctx.lineTo(5,7);ctx.fill();ctx.restore()
  }
  let unit=Math.pow(2,Math.round(Math.log2(47/scale)))
  let x=w-40,y=h-45,d=unit*scale/2
  line(x-d,y,x+d,y,'#f9e3af');line(x-d,y-3,x-d,y+3,'#f9e3af');line(x+d,y-3,x+d,y+3,'#f9e3af')
  ctx.fillText(unit+' cm',x,y-6)
  $('#where').textContent=selection?(selection.name||'Galerie')+' · '+depth(selection.p):'Profondeur · '+depth(s)
  $('#metric').textContent=selection?distance(s,selection.p).toFixed(1).replace('.',',')+' cm à vol d’oiseau':Math.floor(s.dug+s.workerLength)+' cm creusés · '+s.found.length+' découverte'+(s.found.length>1?'s':'')
  $('#go').textContent=selection?'Rejoindre':s.under?'Sortir':'Voir la reine'
  for(let b of article.querySelectorAll('[data-view]'))b.classList.toggle('selected',+b.dataset.view===view)
 }
 function fit(){zoom=1;panX=panY=0;selection=null;paint()}
 function magnify(ratio,x=w/2,y=h/2){
  let factor=clamp(zoom*ratio,.55,10)/zoom
  panX=(panX+w/2-x)*factor+x-w/2;panY=(panY+h/2+8-y)*factor+y-h/2-8
  zoom*=factor;paint()
 }
 article.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=+b.dataset.view;fit()})
 const tools=$('#mapZoom').children
 tools[0].onclick=()=>magnify(1.35);tools[1].onclick=()=>magnify(1/1.35)
 tools[2].onclick=()=>{if(view===1)view=0;rotation+=Math.PI/4;fit()}
 tools[3].onclick=fit
 $('#locate').onclick=()=>{selection=null;zoom=Math.max(zoom,1.7);paint();panX+=w/2-me.x;panY+=h/2-me.y;paint()}
 $('#manage').onclick=()=>{resize.disconnect();crew()}
 $('#go').onclick=()=>{panel.close();if(selection)go({...selection.p});else if(s.under)exit();else go(queen)}
 const fingers=new Map()
 let drag=false
 const gap=()=>{let [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);drag=fingers.size>1}
 canvas.onpointermove=e=>{
  let p=fingers.get(e.pointerId);if(!p)return
  const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY
  if(!drag&&Math.hypot(dx,dy)<5)return
  drag=true
  let d=fingers.size===2?gap():0;fingers.set(e.pointerId,e)
  if(d)magnify(gap()/d)
  else {panX+=dx;panY+=dy;paint()}
 }
 canvas.onpointercancel=e=>fingers.delete(e.pointerId)
 canvas.onpointerup=e=>{
  fingers.delete(e.pointerId)
  if(drag)return
  const score=t=>Math.hypot(t.x-e.offsetX,t.y-e.offsetY)
  const best=targets.filter(t=>t!==me).reduce((a,b)=>score(a)<score(b)?a:b)
  selection=score(best)<Math.max(26,best.r*scale)?best:null
  paint()
 }
 canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0017),e.offsetX,e.offsetY)}
 const resize=new ResizeObserver(paint)
 resize.observe(canvas);paint()
 panel.addEventListener('close',()=>{resize.disconnect();panel.classList.remove('atlas')},{once:true})
}
