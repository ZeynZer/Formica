import * as T from 'three'
import {scene,cam,gl,outside,inside,group,V,mat,ball,shade,ground,leaf,leaves,glow,dust,PI,hypot,sin,cos,abs} from './world.js'
import {ant} from './ant.js'
import {lamp,torch,ambient,rebuild,animateNest,excavate} from './nest.js'
import {sun,skyLight,rim,sky,rays,wind} from './world.js'
import {key,cell,center,directions,END,LIP,HALL,DEPTH,depth,clamp,migrate,next,route,valid} from './path.js'
import {post} from './post.js'
const $=s=>document.querySelector(s),txt=(id,value)=>$(id).textContent=value
const dataKey='formica-1'
let S={skin:'classic',teams:0,zoom:1,tool:0,gather:0,autoHarvest:false,fast:false,haptic:true,sensitivity:1,time:0,cycle:true,x:0,z:0,under:false,rooms:{'0,0':'hall'},food:24,dew:8,pop:5,harvest:{},sound:true,quality:'Auto',yaw:0,angle:-.43}
try{Object.assign(S,JSON.parse(localStorage.getItem(dataKey)))}catch{}
migrate(S)
function save(){try{localStorage.setItem(dataKey,JSON.stringify(S))}catch{say('Sauvegarde locale indisponible')}}
let timer
function say(s){txt('#toast',s);$('#toast').style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>$('#toast').style.opacity=0,2600)}
let audio
document.addEventListener('pointerdown',()=>{if(S.sound&&window.AudioContext){audio??=new AudioContext();audio.resume()}},{passive:true})
function tone(freq=570,time=.2,end=870,delay=0){
 if(!S.sound||!audio)return
 let t=audio.currentTime+delay,g=audio.createGain(),o=audio.createOscillator()
 o.connect(g);g.connect(audio.destination);o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+time)
 g.gain.setValueAtTime(.047,t);g.gain.exponentialRampToValueAtTime(.0001,t+time)
 o.start(t);o.stop(t+time)
}
const hero=ant(scene),npc=Array.from({length:6},()=>ant(scene,true)),resources=[]
for(let [x,z,dew] of [[1.82,-1.45,1],[-1.42,-2.36,0],[-3.4,1,1],[3.75,1,0],[1,4,0],[4.3,4,1],[-2.8,5,1],[-5,-2,0],[4.9,-4,1],[-5,3,0],[.5,6.4,1],[6,-1,0]]){
 let p=group(outside);p.position.set(x,ground(x,z)+.036,z)
 shade(p,0,.03,0,1.3)
 if(dew){
 let m=mat(0xffa509,{metalness:.28,roughness:.13,emissive:0xbe4602})
 ball(p,m,0,.22,0,.244,.25,.244)
 ball(p,m,.16,.122,.18,.13)
 glow(p,0,.26,0,1.2,0xffa808,.42)
 }else{
 for(let i=0;i<3;i++)leaf(p,0,0,0,1+2*i,.62,.218,.2,.17,leaves[2])
 glow(p,0,.34,0,1.1,0xbdff35,.32)
 }
 glow(p,0,.49,0,.12,0xfffdd9,1)
 resources.push({p,x,z,dew})
}
hero.skin(S.skin)
const kinds={tunnel:'Galerie',hall:'Chambre de la reine',nursery:'Nurserie',farm:'Champignonnière',well:'Réserve de nectar'}
let tunnels,nursery,farm,well,capacity,level,goal,hint
function update(){
 const list=Object.values(S.rooms),count=k=>list.filter(t=>t===k).length
 tunnels=list.length-1;nursery=count('nursery');farm=count('farm');well=count('well');capacity=8+12*nursery
 let points=S.pop+3*tunnels+4*(farm+well+nursery)
 level=1+Math.floor(points/15)
 txt('#level','Niv. '+level);$('#xp').style.width=(points%15)/.15+'%'
 for(let k of ['food','dew','pop'])txt('#'+k,S[k])
 ;[goal,hint]=!tunnels?['Première galerie','Creuser une galerie  0/1']:!nursery?['La nouvelle génération','Construire une nurserie']:S.pop<10?['Renforts','Recruter des fourmis  '+S.pop+'/10']:!farm?['Cultiver sous terre','Créer une champignonnière']:!well?['Réserves du nid','Créer une réserve de nectar']:['Empire souterrain','Étendre le nid  '+tunnels+'/'+(Math.floor(tunnels/10)*10+10)]
 txt('#goal',goal);txt('#hint',hint)
 save()
}
const portal={x:0,z:LIP}
let auto=null,digging=false,run=false,tilt=S.tilt||0,elapsed=0,production=0,orbit=0
let track='',leg=0
const dist=p=>hypot(S.x-p.x,S.z-p.z)
const onRamp=()=>!S.under&&S.z<=LIP
const position=()=>S.under?(key(S.x,S.z)===S.cut?.id?S.cut.from:key(S.x,S.z)):null
const workPoint=c=>({x:c.x+c.dx*(5*c.progress-1.28),z:c.z+c.dz*(5*c.progress-1.28)})
function walk(points,label,action){
 clearTimeout(timer);$('#toast').style.opacity=0
 if(!points.length)return
 auto={points,label,action};leg=0;orbit=0
}
function halt(){
 auto=null;digging=false;save()
}
function zone(){
 if(S.under||onRamp())rebuild(S)
 $('#target use').setAttribute('href',S.under?'#shovel':'#nest')
 update()
}
function surface(){
 let path=S.under?route(S.rooms,position(),'0,0'):[]
 if(S.under&&path.length===0)return
 if(S.under||S.z<END+.35)path.push({x:0,z:END+.6})
 path.push({x:0,z:LIP+.4},{x:0,z:-2.2})
 walk(path,'Retour à la clairière',()=>say('Clairière · Récoltez avec la main'))
}
function travel(id,action,label='En chemin'){
 let path=route(S.rooms,position()||'0,0',id)
 if(!path.length)return say('Cette salle est inaccessible')
 if(!S.under){
 if(S.z>LIP)path.unshift({x:0,z:LIP+.55},{x:0,z:END-.3})
 else path.unshift({x:0,z:END-.3})
 }
 walk(path,label,action)
}
function gather(){
 if(S.under||onRamp()){surface();return}
 let targets=resources.filter(it=>it.p.visible).sort((a,b)=>dist(a)-dist(b))
 if(!targets.length)return say('Les ressources se régénèrent…')
 let target=targets[0]
 if(dist(target)>1.38){walk([target],'Récolte',gather);return}
 let n=(target.dew?3:6)+Math.min(8,Math.floor(level/2))+S.gather
 S[target.dew?'dew':'food']+=n;S.harvest[resources.indexOf(target)]=Date.now()+32000
 target.p.visible=false;tone();tone(860,.26,1180,.1)
 say('+'+n+(target.dew?' nectar':' feuilles'));update()
}
function startCut(dest){
 if(!S.cut&&S.food<3)return say('Il faut 3 feuilles pour creuser')
 if(!S.cut){S.food-=3;S.cut={...dest,progress:0};rebuild(S);update()}
 digging=true;orbit=0;save()
}
function dig(){
 if(panel.open)return
 if(auto||digging){halt();say(S.cut?'Creusement en pause':'Trajet interrompu');return}
 if(!S.under){
 travel('0,0',()=>{
 if(!tunnels||S.cut)dig()
 else say('Chambre de la reine')
 },'Descente au nid');return
 }
 let c=S.cut||next(S)
 if(!c)return say('Choisissez une galerie en bordure sur la carte')
 if(!S.cut&&S.food<3)return say('Il faut 3 feuilles. Touchez le nid pour sortir.')
 if(c.from!==position())return travel(c.from,dig,'Retour au chantier')
 let target=workPoint({...c,progress:c.progress||0})
 if(dist(target)>.15){
 let path=[]
 const mid=center(c.from)
 if(Math.max(abs(mid.x-S.x),abs(mid.z-S.z))>3.1)path.push(mid)
 walk([...path,target],'Vers la paroi',()=>startCut(c))
 }else startCut(c)
}
function faceAngle(target,current,k){
 return current+Math.atan2(sin(target-current),cos(target-current))*Math.min(1,k)
}
function work(dt){
 let c=S.cut,heading=Math.atan2(-c.dx,-c.dz)
 S.angle=faceAngle(heading,S.angle,dt*13)
 if(elapsed>orbit)S.yaw=faceAngle(heading,S.yaw,dt*5)
 if(cos(S.angle-heading)<.94)return 0
 let prev=c.progress
 c.progress=clamp(prev+dt*(1+.25*S.tool+.033*Math.min(level-1,18))/3.65)
 if(Math.floor(c.progress*16)!==Math.floor(prev*16)){
 tone(128+Math.random()*40,.14,30);save()
 }
 let t=workPoint(c),f=Math.min(1,2.95*dt/(dist(t)||1))
 S.x+=(t.x-S.x)*f;S.z+=(t.z-S.z)*f
 excavate(c)
 if(c.progress>=1&&dist(t)<.06){
 S.rooms[c.id]='tunnel';S.cut=null;digging=false;zone()
 tone(600);tone(880,.3,1150,.14);say('Galerie ouverte · Touchez Colonie pour bâtir')
 if(S.haptic)navigator.vibrate?.(35)
 }
 return .46
}
const panel=$('#panel'),article=$('article'),icon=id=>'<svg><use href="#'+id+'"/></svg>'
function view(title,description){
 if(digging)halt()
 auto=null;reset();txt('h2',title);article.innerHTML=description
 if(!panel.open)panel.showModal()
 panel.scrollTop=0;return true
}
function option(label,detail,cb){
 let btn=document.createElement('button');btn.innerHTML='<div>'+label+'</div><span>'+detail+'</span>'
 btn.onclick=cb;article.append(btn)
}
$('#close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()}
const cost=(a,b)=>a+' '+icon('leaf')+' · '+b+' '+icon('drop')
function colony(tab='nest'){
 if(typeof tab!=='string')tab='nest'
 let id=position(),type=S.rooms[id]
 if(!view('Colonie · Niveau '+level,`
 <div class="summary">${cost(S.food,S.dew)}　${icon('ant')} ${S.pop} / ${capacity}</div>
 <div class="tabs">${[['nest','Colonie'],['roles','Équipe'],['skills','Évolution']].map(([key,title])=>'<button data-tab="'+key+'" class="'+(key===tab?'active':'')+'">'+title+'</button>').join('')}</div>
 <div id="notice"></div>`))return
 article.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>colony(button.dataset.tab))
 function warn(message){txt('#notice',message);panel.scrollTop=0}
 function pay(a,b,cb){
 if(S.food<a||S.dew<b)return warn('Il manque '+[S.food<a?(a-S.food)+' feuilles':'',S.dew<b?(b-S.dew)+' nectar':''].filter(Boolean).join(' et ')+'.')
 S.food-=a;S.dew-=b;cb();tone();update();colony(tab)
 }
 function recruit(){
 if(S.pop>=capacity)return warn('Construisez une nurserie pour accueillir plus de fourmis.')
 pay(4,2,()=>S.pop++)
 }
 const row=(text)=>article.insertAdjacentHTML('beforeend','<p>'+text+'</p>')
 if(tab==='skills'){
 row('<b>Améliorations permanentes</b><br>Bonus de récolte actuel · +'+(S.gather+Math.min(8,Math.floor(level/2)))+' par ressource')
 if(S.tool<4)option('Mandibules · '+S.tool+' / 4<small>+25 % de la vitesse de base</small>',cost(6+4*S.tool,2+S.tool),()=>pay(6+4*S.tool,2+S.tool,()=>S.tool++))
 else row('Mandibules au maximum')
 if(S.gather<4)option('Récolte · '+S.gather+' / 4<small>+1 par collecte</small>',cost(5+3*S.gather,3+S.gather),()=>pay(5+3*S.gather,3+S.gather,()=>S.gather++))
 else row('Récolte au maximum')
 row('<b>Carapace</b>')
 for(let [k,name] of [['classic','Châtaigne'],['copper','Cuivre'],['onyx','Obsidienne']]){
 option('<i class="swatch '+k+'"></i>'+name,k===S.skin?'Choisie':'Choisir',()=>{S.skin=k;hero.skin(k);save();colony(tab)})
 }
 return
 }
 const [a,b]=income()
 if(tab==='roles'){
 row('<b>Répartition des ouvrières</b><br>Chaque groupe de cinq récolte une ressource toutes les 20 secondes.')
 option('Recruter une ouvrière',cost(4,2),recruit)
 const teams=Math.floor(S.pop/5)
 row('Équipes de récolte')
 option('Feuilles · '+(teams-S.teams),'＋',()=>{if(S.teams>0){S.teams--;update();colony(tab)}else warn('Toutes les équipes récoltent déjà des feuilles.')})
 option('Nectar · '+S.teams,'＋',()=>{if(S.teams<teams){S.teams++;update();colony(tab)}else warn('Toutes les équipes récoltent déjà du nectar.')})
 row('<b>Production totale · '+cost(a,b)+'</b><br>Bâtiments et équipes, toutes les 20 secondes de jeu. Bonus de 1 nectar par tranche de 10 ouvrières.')
 return
 }
 row('<b>'+goal+'</b><br>'+hint)
 option('Recruter une ouvrière',cost(4,2),recruit)
 if(S.under&&type==='tunnel'){
 row('<b>Aménager cette galerie</b>')
 for(let [k,d,a,b] of [['nursery','+12 places',8,3],['farm','+3 feuilles / 20 s',10,3],['well','+2 nectar / 20 s',7,4]]){
 option(kinds[k]+'<small>'+d+'</small>',cost(a,b),()=>pay(a,b,()=>{S.rooms[id]=k;rebuild(S)}))
 }
 }else{
 row((S.under?'Salle · '+kinds[type]:'En surface')+'<br>'+tunnels+' galeries · '+(nursery+farm+well)+' salles aménagées')
 let free=Object.keys(S.rooms).find(k=>S.rooms[k]==='tunnel')
 if(free)option('Rejoindre une galerie libre','→',()=>{panel.close();travel(free,colony,'Vers la galerie')})
 }
 option(S.cut?'Reprendre le chantier':!S.under&&tunnels?'Entrer au nid':'Creuser une galerie',S.cut||!S.under&&tunnels?'→':icon('leaf')+' 3',()=>{panel.close();dig()})
 if(S.under||onRamp())option('Retour à la surface','↗',()=>{panel.close();surface()})
 row('Production / 20 s　'+cost(a,b))
}
function income(){
 return [farm*3+Math.floor(S.pop/5)-S.teams,well*2+Math.floor(S.pop/10)+S.teams]
}
function map(){
 if(!view('Carte du nid','<p>'+tunnels+' galeries · '+(nursery+farm+well)+' salles aménagées</p><canvas width="670" height="408"></canvas><p>Or · Entrée　 Vert · Salle　 Blanc · Galerie<br>Touchez une salle pour vous y rendre à pied. Le point orange indique votre position.</p>'))return
 let ctx=$('article canvas').getContext('2d')
 ctx.fillStyle='#100f0a';ctx.fillRect(0,0,670,408)
 let a=Object.keys(S.rooms).map(k=>k.split(',').map(Number))
 let xs=a.map(v=>v[0]),zs=a.map(v=>v[1]),minX=Math.min(...xs),minZ=Math.min(...zs),w=Math.max(...xs)-minX,h=Math.max(...zs)-minZ
 let s=Math.min(74,640/(w+1),380/(h+1))
 ctx.translate(335-(minX+w/2)*s,204-(minZ+h/2)*s)
 for(let [x,z] of a){
 for(let [dx,dz] of directions)if(S.rooms[[x+dx,z+dz]]){
 ctx.fillStyle='#725c37';ctx.fillRect((x-.1)*s,(z-.1)*s,s*(dx+.2),s*(dz+.2))
 }}
 for(let [x,z] of a){
 let t=S.rooms[[x,z]]
 ctx.fillStyle=t==='hall'?'#ffcd68':t==='tunnel'?'#fff5da':'#96cd4c'
 ctx.beginPath();ctx.arc(x*s,z*s,.32*s,0,2*PI);ctx.fill()
 }
 let canvas=$('article canvas')
 canvas.style.cursor='pointer'
 canvas.onclick=e=>{
 let rect=canvas.getBoundingClientRect()
 let x=Math.round(((e.clientX-rect.x)*670/rect.width-335)/s+minX+w/2)
 let z=Math.round(((e.clientY-rect.y)*408/rect.height-204)/s+minZ+h/2)
 let id=[x,z].join(',')
 if(!S.rooms[id])return
 panel.close();travel(id,()=>say(kinds[S.rooms[id]]),'Vers la salle')
 }
 if(S.under){ctx.fillStyle='#ef601d';ctx.beginPath();ctx.arc(cell(S.x)*s,cell(S.z-HALL)*s,.17*s,0,PI*2);ctx.fill()}
 if(S.under||onRamp())option('Retour à la surface','↗',()=>{panel.close();surface()})
 else option('Rejoindre le nid','→',()=>{panel.close();travel('0,0')})
 option('Gérer la colonie','→',colony)
}
function settings(){
 let savedScroll=panel.open&&$('h2').textContent==='Réglages'?panel.scrollTop:0
 if(!view('Réglages','<p>FORMICA · Sauvegarde automatique sur cet appareil.</p>'))return
 option('Mode photo','Masquer les commandes',()=>{panel.close();document.body.classList.add('photo')})
 option('Récolte au passage',S.autoHarvest?'Activée':'Désactivée',()=>{S.autoHarvest=!S.autoHarvest;save();settings()})
 option('Course sur les trajets',S.fast?'Activée':'Désactivée',()=>{S.fast=!S.fast;save();settings()})
 option('Lumière',S.cycle?'Cycle du jour':'Matin fixe',()=>{S.cycle=!S.cycle;save();settings()})
 option('Sensibilité caméra',Math.round(S.sensitivity*100)+' %',()=>{S.sensitivity=S.sensitivity>=1.5?.5:S.sensitivity+.25;save();settings()})
 option('Recentrer la caméra','↺',()=>{panel.close();recenter()})
 if(navigator.vibrate)option('Vibrations',S.haptic?'Activées':'Désactivées',()=>{S.haptic=!S.haptic;save();settings()})
 option('Effets sonores',S.sound?'Activés':'Désactivés',()=>{S.sound=!S.sound;save();settings()})
 option('Qualité graphique',S.quality,()=>{S.quality=({Auto:'Éco','Éco':'Haute',Haute:'Auto'})[S.quality];save();resize();settings()})
 if(document.fullscreenEnabled)option('Plein écran',document.fullscreenElement?'Quitter':'Activer',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
 article.insertAdjacentHTML('beforeend','<p><b>Comment jouer</b><br>Déplacez le joystick ou utilisez ZQSD, WASD ou les flèches. Faites glisser le décor pour tourner la caméra.</p><p>'+icon('run')+' Course · Maj　'+icon('hand')+' Récolte · E</p><p>'+icon('shovel')+' Creuser · Espace. Visez une paroi et touchez la pelle. Un autre appui met en pause. Le bouton du nid guide la fourmi vers la surface. Pincez pour zoomer, touchez deux fois le décor pour recentrer. Touchez Colonie pour bâtir et recruter.</p><p><b>Installer le jeu</b><br>Dans le menu du navigateur ou le menu Partager sur iPhone, choisissez « Sur l’écran d’accueil » ou « Installer ».</p>')
 panel.scrollTop=savedScroll
}
$('#restore').onclick=()=>document.body.classList.remove('photo')
$('#build').onclick=colony
$('#prefs').onclick=settings;$('#plan').onclick=map
for(let b of ['#stock','#colony','#mission'])$(b).onclick=colony
$('#target').onclick=$('#dig').onclick=dig
$('#collect').onclick=()=>{halt();gather()}
$('#sprint').onclick=()=>{run=!run;$('#sprint').classList.toggle('on',run);say(run?'Course activée':'Marche')}
let jx=0,jz=0,keys={},joy=$('#joy'),pad,look
function reset(){fingers.clear();keys={};pad=null;look=null;jx=jz=0;$('#stick').style.transform='none'}
function stick(e){
 if(e.pointerId!==pad)return
 let b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,k=b.width*.3,l=Math.max(k,hypot(x,z))
 jx=x/l;jz=z/l;$('#stick').style.transform='translate('+jx*k+'px,'+jz*k+'px)'
}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);pad=e.pointerId;stick(e)}
joy.onpointermove=stick
joy.onlostpointercapture=()=>{pad=null;jx=jz=0;$('#stick').style.transform='none'}
const fingers=new Map()
let lastTap=-1,dragged=false
function recenter(){tilt=S.tilt=0;S.yaw=S.angle;S.zoom=1;save()}
function pinch(){
 let [a,b]=fingers.values();return hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
gl.domElement.onpointerdown=e=>{
 fingers.set(e.pointerId,e);dragged=fingers.size>1;gl.domElement.setPointerCapture(e.pointerId)
}
gl.domElement.onpointermove=e=>{
 let before=fingers.get(e.pointerId)
 if(!before)return
 orbit=elapsed+4
 let scale=fingers.size===2?pinch():0
 fingers.set(e.pointerId,e)
 if(scale){S.zoom=clamp(S.zoom*scale/Math.max(1,pinch()),.65,1.52);return}
 let x=e.clientX-before.clientX,y=e.clientY-before.clientY
 if(Math.abs(x)+Math.abs(y)>1)dragged=true
 S.yaw-=x*.006*S.sensitivity
 S.tilt=tilt=clamp(tilt+y*.0046*S.sensitivity,-.44,.95)
}
gl.domElement.onlostpointercapture=e=>{
 fingers.delete(e.pointerId)
 if(!dragged&&!fingers.size){
 if(elapsed-lastTap<.34)recenter()
 lastTap=elapsed
 }
}
gl.domElement.onwheel=e=>{S.zoom=clamp(S.zoom*Math.exp(e.deltaY*.001),.65,1.52)}
window.onkeydown=e=>{
 let k=e.key.toLowerCase();if(panel.open)return
 keys[k]=true
 if(k===' '){e.preventDefault();if(!e.repeat)dig()}
 if(!e.repeat&&k==='e')$('#collect').click()
 if(!e.repeat&&k==='m')map()
 if(k==='r')recenter()
 if(k==='escape'){halt();document.body.classList.remove('photo')}
}
window.onkeyup=e=>keys[e.key.toLowerCase()]=false
window.onblur=()=>{reset();save()}
document.onvisibilitychange=()=>{if(document.hidden){save();reset()}}
function move(dt){
 let dx=jx+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.q||keys.a||keys.arrowleft))
 let dz=jz+Number(!!(keys.s||keys.arrowdown))-Number(!!(keys.w||keys.z||keys.arrowup))
 let x=dx*cos(S.yaw)+dz*sin(S.yaw),z=dz*cos(S.yaw)-dx*sin(S.yaw)
 if(hypot(x,z)>.12&&(auto||digging))halt()
 if(digging)return work(dt)
 let d=Infinity
 if(auto){
 let p=auto.points[leg];d=dist(p)
 if(d<.105){
 if(++leg>=auto.points.length){let f=auto.action;auto=null;f?.();save()}
 return 0
 }
 x=(p.x-S.x)/d;z=(p.z-S.z)/d
 if(elapsed>orbit)S.yaw=faceAngle(Math.atan2(-x,-z),S.yaw,dt*5)
 }
 let l=hypot(x,z)
 if(l<.095)return 0
 let speed=(run||keys.shift||auto&&S.fast?5.8:3.35)
 let f=Math.min(d,speed*dt/Math.max(1,l))
 S.angle=faceAngle(Math.atan2(-x,-z),S.angle,dt*11)
 let id=position(),before=S.x,old=S.z
 if(valid(S,S.x+x*f,S.z))S.x+=x*f
 if(valid(S,S.x,S.z+z*f))S.z+=z*f
 if(before===S.x&&S.z===old&&auto){halt();say('Passage bloqué')}
 if(abs(S.x)<1.3&&(old>END)!==(S.z>END)){
 S.under=S.z<=END;zone()
 }
 if(S.under&&id!==position()){
 rebuild(S);if(!auto)say(kinds[S.rooms[position()]])
 }
 return Math.min(l,1)*speed/3.35
}
const marker=$('#target'),hand=$('#collect')
const bits=group(inside),grain=new T.IcosahedronGeometry(1,0),clay=mat(0xb2793d)
for(let i=0;i<26;i++)ball(bits,clay,0,0,0,.03+i%5*.016,.04,.055,grain)
function frame(dt){
 elapsed+=dt;production+=dt
 if(production>=20){
 production=0;let [food,dew]=income();S.food+=food;S.dew+=dew;update()
 }
 let speed=move(dt)
 let y=S.under?-DEPTH:onRamp()?depth(S.z):ground(S.x,S.z)*clamp((S.z-LIP)*2)
 lighting(dt,y)
 hero.root.rotation.order='YXZ'
 hero.root.rotation.x=onRamp()?(depth(S.z-.3)-depth(S.z+.3))*cos(S.angle)*1.24:0
 hero.root.position.set(S.x,y,S.z);hero.root.rotation.y=S.angle
 hero.animate(elapsed,speed,digging,dt)
 bits.visible=digging>0
 if(digging){
 bits.position.copy(hero.root.position);bits.rotation.y=S.angle
 bits.children.forEach((g,i)=>{
 let f=(elapsed*1.72+i*.314)%1
 g.position.set(sin(i*26)*f*1.25,.04+f*(1-f)*(1.2+i%3),-1.04+f*(.95+i%3))
 g.rotation.x=elapsed*(i+4)
 })
 }
 dust.position.set(S.x+.38*sin(elapsed*.3),y+.28*sin(elapsed*.41),S.z)
 npc.forEach((n,i)=>{
 let t=elapsed*.54+i*1.6,x,z,a
 if(S.under){
 x=cell(S.x)*8+2.35*sin(t);z=HALL+cell(S.z-HALL)*8+2.35*cos(t);a=t-PI/2
 }else{
 x=(i%2?-1:1)*(1.43+.4*cos(t)+i*.13);z=sin(t)*3.4-.63;a=Math.atan2(.4*sin(t)*(i%2?-1:1),-3.4*cos(t))
 }
 n.root.visible=!onRamp()&&!digging&&i<Math.min(S.under?3:6,Math.ceil(S.pop/4))&&hypot(x-S.x,z-S.z)>1.1
 n.root.position.set(x,S.under?.013-DEPTH:ground(x,z),z);n.root.rotation.y=a;n.root.scale.setScalar(.44);n.animate(elapsed,1,false,dt)
 })
 let close=false
 for(let [i,item] of resources.entries()){
 item.p.visible=!(S.harvest[i]>Date.now());if(item.p.visible&&dist(item)<1.38)close=true
 }
 hand.classList.toggle('on',!S.under&&!onRamp()&&close)
 hand.setAttribute('aria-label',S.under||onRamp()?'Sortir':'Récolter')
 hand.querySelector('use').setAttribute('href',S.under||onRamp()?'#nest':'#hand')
 const portrait=cam.aspect<.86
 let desired=(S.under?(portrait?5:4.15):(portrait?6.25:4.7))*S.zoom
 let pitch=clamp((portrait?.33:.39)+tilt,-.08,1.32)
 const inHall=position()==='0,0'
 const passage=onRamp()||inHall||!S.under&&abs(S.x)<2.1
 const neck=passage?clamp((LIP+2-S.z)/2.45)*clamp((S.z-END+3.4)/3.2):0
 desired+=neck*(Math.min(3.13,desired)-desired)
 let distance=desired*cos(pitch),sx=sin(S.yaw),sz=cos(S.yaw)
 let h=y+.48+desired*sin(pitch),cap=Infinity
 // Sweep from the ant to the camera. The roof and ramp constrain the orbit.
 for(let d=.12;d<distance+.12;d+=.12){
 let x=S.x+sx*d,z=S.z+sz*d
 if(S.under&&!(inHall&&abs(x)<1.34&&z>END)){
 if(!valid(S,x,z,.39)){distance=Math.max(.16,d-.14);break}
 cap=Math.min(cap,-DEPTH+3.26)
 }else if(z<LIP){
 if(abs(x)>1.42||(!S.under&&S.z>LIP&&abs(S.x)>1.6)){distance=Math.max(.16,d-.16);break}
 if(z>END)cap=Math.min(cap,depth(z)+1.62+clamp((LIP-z)*.9)*.95)
 }
 }
 let cz=S.z+sz*distance,cx=S.x+sx*distance
 let rampCam=(!S.under||position()==='0,0')&&cz<LIP&&cz>END&&abs(cx)<1.6
 let base=rampCam?depth(cz):S.under?-DEPTH:depth(cz)
 if(neck||rampCam)h+=(base+clamp(1.05+desired*sin(pitch)*.46,.65,1.62)-h)*Math.max(neck,rampCam?1:0)
 h=Math.min(cap,Math.max(h,y+.32+Math.max(0,2.4-distance)*.81))
 if(rampCam||onRamp())h=Math.max(base+.33,Math.min(h,base+1.68))
 if(onRamp()||rampCam){
 // Keep the entire view segment above the convex edge of the descent.
 for(let i=1;i<=12;i++){
 let t=i/12,groundY=depth(S.z+sz*distance*t)
 h=Math.max(h,y+.45+(groundY+.24-y-.45)/t)
 }
 }
 let look=Math.atan2(h-y-.45,distance)-.105
 cam.position.set(cx,h,cz)
 cam.rotation.set(-look,S.yaw,0,'YXZ');cam.updateMatrixWorld()
 let target=S.under?(S.cut||next(S)):portal
 let pos=target&&V(target.x,S.under?1.35-DEPTH:1.04,target.z).project(cam)
 marker.style.display=!pos||pos.z>=1||abs(pos.x)>.91||pos.y>.68||digging||auto||onRamp()||S.cut&&S.under&&S.cut.from!==position()?'none':'flex'
 if(pos){
 marker.style.left=(pos.x+1)*50+'%';marker.style.top='max('+(1-pos.y)*50+'%, calc(var(--top) + '+(innerHeight<520?123:152)+'px))'
 txt('#target b',Math.max(1,Math.round(dist(target)))+' cm')
 }
 const empty=S.under&&S.rooms[position()]==='tunnel'
 $('#build').hidden=!empty||!!auto||digging
 $('#task').classList.toggle('work',digging)
 const message=digging?'Creusement · '+Math.floor(S.cut.progress*100)+' %':auto?.label
 if(message!==track||$('#dig').dataset.mode!==String(S.under)+onRamp()+!!S.cut){
 $('#dig').dataset.mode=String(S.under)+onRamp()+!!S.cut
 track=message
 $('#task').hidden=!message
 txt('#task span',message||'')
 txt('#dig span',digging?'Pause':auto?'Arrêter':!S.under&&tunnels?'Entrer':S.cut?'Reprendre':'Creuser')
 $('#dig use').setAttribute('href',digging||auto?'#stop':'#shovel')
 }
 if(message)$('#task i').style.width=(digging?S.cut.progress*100:100)+'%'
 if(S.autoHarvest&&close&&!S.under&&!onRamp()&&!auto&&!digging)gather()
}
const context=gl.getContext(),info=context.getExtension('WEBGL_debug_renderer_info')
const software=info&&/swiftshader|llvmpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
let scale=1
function resize(){
 let eco=S.quality==='Éco',high=S.quality==='Haute'
 gl.setPixelRatio((eco||high?1:scale)*Math.min(high?2:eco?1:1.6,devicePixelRatio,Math.sqrt((high?2500000:eco?430000:software?720000:1400000)/(innerWidth*innerHeight))))
 gl.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.86?59:54;cam.updateProjectionMatrix()
 gl.shadowMap.autoUpdate=high||(!software&&!eco)
 gl.shadowMap.needsUpdate=true
}
window.onresize=resize
let last=0,lastSave=0,frames=0,total=0
function tune(dt){
 if(S.quality!=='Auto'||software||dt<=0||dt>.3)return
 total+=dt
 if(++frames<80)return
 let fps=frames/total,prior=scale
 if(fps<26)scale=Math.max(.56,scale-.12)
 else if(fps>48)scale=Math.min(1,scale+.06)
 if(prior!==scale)resize()
 frames=0;total=0
}
function loop(now){
 let dt=Math.min(.25,(now-last)/1000);last=now
 if(!panel.open&&!document.hidden){
 tune(dt);while(dt>.08){frame(.08);dt-=.08}
 frame(dt);if(elapsed-lastSave>3){save();lastSave=elapsed};post(S.quality,software,cam.position.distanceTo(hero.root.position))
 }
 requestAnimationFrame(loop)
}
zone();rebuild(S);resize()
T.DefaultLoadingManager.onLoad=()=>{
 $('#load')?.remove()
 requestAnimationFrame(loop)
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>say('Mode hors ligne indisponible'))
const fog=new T.FogExp2(0xfde794,.034)
scene.fog=fog
const white=new T.Color(0xffffff)
const goldSky=new T.Color(0xffebaa),soilFog=new T.Color(0x28140c),night=new T.Color(0x303957)
scene.background=soilFog
function lighting(dt,y){
 if(S.cycle)S.time=(S.time+dt)%300
 let day=S.cycle?.5+.5*cos(S.time*PI/150):1
 let mix=clamp(-y/3.8)
 if(S.under)mix=1
 let surfaceVisible=!S.under||hypot(S.x,S.z-HALL)<6
 outside.visible=surfaceVisible
 inside.visible=S.under||S.z<-2.9
 sun.intensity=(1-mix)*(.14+3.68*day)
 skyLight.intensity=(1-mix)*(.45+.58*day)
 rim.intensity=(1-mix)*(1.02+.55*day)
 rim.color.set(0x9ec9ff).lerp(goldSky,day)
 sky.material.color.set(0x344267).lerp(white,day)
 rays.visible=day>.3
 rays.position.x=.33*sin(elapsed*.21)
 wind.value=elapsed
 fog.color.copy(night).lerp(goldSky,day).lerp(soilFog,mix)
 fog.density=.034+.064*mix
 ambient.intensity=.52*mix
 torch.intensity=8*mix;lamp.intensity=15*mix
 torch.position.set(S.x,y+1.63,S.z)
 lamp.position.set(S.x-2.2*sin(S.yaw),y+1.95,S.z-2.2*cos(S.yaw))
 animateNest(elapsed,S.x,S.z,mix)
}
