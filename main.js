import {bindStick} from './controls.js'
import {cutaway} from './slice.js'
import {atlas} from './atlas.js'
import {prepare,limit,tickCrew,dispatch,crewStatus} from './workers.js'
import {tracker,zoomMin,zoomMax} from './camera.js'
import * as T from 'three'
import {scene,cam,gl,outside,inside,group,V,mat,ball,shade,ground,leaf,leaves,glow,dust,PI,hypot,sin,cos,abs} from './world.js'
import {ant} from './ant.js'
import {lamp,torch,ambient,initNest,animateNest,earth,carve,hidden,reveal,furnish} from './nest.js'
import {viewRange,sun,skyLight,rim,sky,rays,wind} from './world.js'
import {point,home,queen,distance,asPoint,tuple,round,clamp,upgrade,route,rampPath,LIP} from './path.js'
import {post} from './post.js'
const $=s=>document.querySelector(s),txt=(id,value)=>$(id).textContent=value
const dataKey='formica-1'
let S={width:1.85,skin:'classic',teams:0,zoom:1,tool:0,gather:0,autoHarvest:false,fast:false,haptic:true,sensitivity:1,time:0,cycle:true,x:0,z:0,under:false,rooms:{'0,0':'hall'},food:24,dew:8,pop:5,harvest:{},sound:true,quality:'Auto',yaw:0,angle:-.43}
try{Object.assign(S,JSON.parse(localStorage.getItem(dataKey)))}catch{}
upgrade(S);prepare(S);initNest(S)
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
hero.root.scale.setScalar(.68)
hero.skin(S.skin)
const kinds={tunnel:'Galerie',hall:'Chambre de la reine',nursery:'Nurserie',farm:'Champignonnière',well:'Réserve de nectar'}
let tunnels,nursery,farm,well,capacity,level,goal,hint
function update(){
 const list=S.sites.map(o=>o.type),count=k=>list.filter(t=>t===k).length
 tunnels=Math.floor((S.dug+S.workerLength)/4);nursery=count('nursery');farm=count('farm');well=count('well');capacity=8+12*nursery
 let points=S.pop+3*tunnels+4*(farm+well+nursery)
 level=1+Math.floor(points/15)
 txt('#level','Niv. '+level);$('#xp').style.width=(points%15)/.15+'%'
 for(let k of ['food','dew','pop'])txt('#'+k,S[k])
 ;[goal,hint]=S.dug<1?['Premier tunnel','Maintenez la pelle et glissez']:!nursery?['La nouvelle génération','Construire une nurserie']:S.pop<10?['Renforts','Recruter des fourmis  '+S.pop+'/10']:!farm?['Cultiver sous terre','Créer une champignonnière']:!well?['Réserves du nid','Créer une réserve de nectar']:['Empire souterrain','Creuser · '+Math.floor(S.dug)+' cm']
 txt('#goal',goal);txt('#hint',hint)
 save()
}
const follow=tracker()
const portal=point(0,0,LIP)
let auto=null,digging=false,run=false,tilt=S.tilt||0,elapsed=0,production=0,orbit=0
let leg=0,aimPitch=0,nextSound=0,lastBrush=null,fall=0,newSoil=false,vertical=0
const dist=p=>distance(S,p.y===undefined?{...p,y:0}:p)
const onRamp=()=>!S.under&&S.z<=LIP
const position=()=>S.sites.findIndex(p=>dist(p)<2.65)
const freeSite=()=>S.under&&S.y< -2.4&&dist(queen)>3.8&&position()<0&&fall===0
function walk(points,label,action){
 if(!points.length){say('Aucun trajet libre depuis ici');return}
 clearTimeout(timer);$('#toast').style.opacity=0
 auto={points,label,action};leg=0;orbit=0
}
function halt(){
 releaseShovel()
 auto=null;digging=false;newSoil=false;save()
}
function zone(){
 S.under=S.y<-.65||S.z<-5.1||hypot(S.x,S.z)>8
}
function surface(){
 const exits=[home,point(0,0,-3.15),point(4,0,1),point(-4,0,1),point(0,0,4)]
 let dest=exits.find(p=>earth.air(p.x,-.32,p.z)<0)||home
 travel(dest,()=>say('Clairière · Récoltez avec la main'),'Retour à la clairière')
}
function travel(p,action,label='En chemin'){
 halt()
 walk(route(S,earth,p,hidden),label,action)
}
function gather(){
 if(S.under||onRamp()){surface();return}
 let targets=resources.filter(it=>it.p.visible).sort((a,b)=>dist(a)-dist(b))
 if(!targets.length)return say('Les ressources se régénèrent…')
 let target=targets[0]
 if(dist(target)>1.38){travel(point(target.x,0,target.z),gather,'Récolte');return}
 let n=(target.dew?3:6)+Math.min(8,Math.floor(level/2))+S.gather
 S[target.dew?'dew':'food']+=n;S.harvest[resources.indexOf(target)]=Date.now()+32000
 target.p.visible=false;tone();tone(860,.26,1180,.1)
 say('+'+n+(target.dew?' nectar':' feuilles'));update()
}
function setPitch(value){
 // Accumulate small movements even within the level snap zone at high FPS.
 aimPitch=clamp(value,-90,85)
 S.slope=abs(aimPitch)<3?0:aimPitch
 const degrees=Math.round(S.slope)
 $('#slope').value=degrees
 $('#incline').style.setProperty('--pitch',-degrees+'deg')
 txt('#incline',degrees===0?'À plat':(degrees>0?'+':'')+degrees+'°')
}
function dig(){
 if(panel.open)return
 if(auto||digging){halt();return}
 if(fall>.1)return
 digging=true;lastBrush=null
 setPitch(S.under?(S.slope??0):-49)
}
function faceAngle(target,current,k){
 return current+Math.atan2(sin(target-current),cos(target-current))*Math.min(1,k)
}
function work(dt,x,z,l){
 if(keys.arrowup||keys.arrowdown)setPitch(aimPitch+(keys.arrowup?1:-1)*dt*62)
 // Read the left stick in the camera frame after the right stick turns it.
 let heading=l>.12?Math.atan2(-x,-z):S.yaw
 S.angle=faceAngle(heading,S.angle,dt*(l>.12?21:14))
 // A manual turn must keep moving even while the body catches up.
 if(l<=.12&&cos(S.angle-heading)<.9)return 0
 let pitch=S.slope*PI/180
 let speed=(2.65+.46*S.tool+Math.min(level-1,15)*.042)*(l>.12?Math.max(.32,l):1)
 let step=dt*speed
 let a=S.x-step*sin(heading)*cos(pitch),b=S.z-step*cos(heading)*cos(pitch),y=S.y+step*sin(pitch)
 const open=hypot(a,b)<7.8&&b>-4.7
 // Beyond the playable clearing keep a roof over the underground network.
 if(!open)y=Math.min(S.y>=-4.1?S.y-step*.58:-4.1,y)
 if(open&&y>ground(a,b)&&pitch>0){
  halt();say('Nouvelle sortie dans la clairière');return 0
 }
 const next=point(a,y,b)
 if(!lastBrush||distance(next,lastBrush)>.125){
  const stroke=[...tuple(next),S.width]
  let volume=carve(...stroke)
  newSoil=volume>0
  if(volume>0||earth.air(a,y+.5,b)<.49){
   S.strokes.push(stroke)
   S.volume+=volume;S.dug+=Math.min(.4,volume/9)
  }
  lastBrush=next
  if(newSoil&&elapsed>nextSound){tone(126+Math.random()*36,.14,30);nextSound=elapsed+.16}
 }
 S.x=a;S.z=b;S.y=y
 if(earth.floor(a,y+.5,b,1.66)===null&&pitch<=0){
  halt();breakthrough()
 }
 return speed*.34
}
const panel=$('#panel'),article=$('article'),icon=id=>'<svg><use href="#'+id+'"/></svg>'
function view(title,description){
 panel.classList.remove('atlas')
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
 let id=position(),type=S.sites[id]?.type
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
 const jobs=crewStatus(S)
 row('<b>Terrassières</b> · '+jobs.active+' au travail<br>Chaque ouvrière peut creuser 24 cm par mission depuis la chambre de la reine. Elles travaillent en plus de la récolte.')
 article.insertAdjacentHTML('beforeend','<div class="dispatch"><button id="fewer" aria-label="Retirer une terrassière">−</button><span>'+S.crew+' / '+limit(S)+' affectées</span><button id="more" aria-label="Ajouter une terrassière">+</button></div>')
 $('#fewer').disabled=!S.crew;$('#more').disabled=S.crew>=limit(S)
 function assign(n){S.crew+=n;prepare(S);save();colony('roles')}
 $('#fewer').onclick=()=>assign(-1)
 $('#more').onclick=()=>assign(1)
 if(jobs.done)option('Prolonger les galeries terminées','+24 cm',()=>{dispatch(S);save();colony('roles')})
 if(S.crew)option('Voir les chantiers sur la carte',jobs.length+' cm',map)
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
 if(S.under&&(type==='tunnel'||freeSite())){
 row('<b>Aménager cette galerie</b>')
 for(let [k,d,a,b] of [['nursery','+12 places',8,3],['farm','+3 feuilles / 20 s',10,3],['well','+2 nectar / 20 s',7,4]]){
 option(kinds[k]+'<small>'+d+'</small>',cost(a,b),()=>pay(a,b,()=>{let site={x:S.x,y:S.y,z:S.z,type:k}
 if(id>=0)S.sites[id]=site;else S.sites.push(site)
 furnish(site)}))
 }
 }else{
 row((S.under?(type?kinds[type]:dist(queen)<3.8?'Chambre de la reine':'Sous terre'):'En surface')+'<br>'+Math.floor(S.dug+S.workerLength)+' cm creusés · '+(nursery+farm+well)+' aménagements')
 if(S.under&&!type)row('Pour bâtir, cherchez du sol libre à plus de 2,4 cm de profondeur, à distance de la reine et des cultures.')
 }
 option('Creuser librement','→',()=>{panel.close();dig()})
 option('Chambre de la reine','→',()=>{panel.close();travel(queen)})
 if(S.under||onRamp())option('Retour à la surface','↗',()=>{panel.close();surface()})
 row('Production / 20 s　'+cost(a,b))
}
function income(){
 return [farm*3+Math.floor(S.pop/5)-S.teams,well*2+Math.floor(S.pop/10)+S.teams]
}
function map(){
 view('Carte du nid','')
 atlas(S,hidden,kinds,travel,surface,()=>colony('roles'))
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
 article.insertAdjacentHTML('beforeend','<p><b>Comment jouer</b><br>Déplacez le joystick ou utilisez ZQSD, WASD ou les flèches. Faites glisser le décor pour tourner la caméra.</p><p>'+icon('run')+' Course · Maj　'+icon('hand')+' Récolte · E</p><p>'+icon('shovel')+' Creuser · Espace. Touchez la terre pour la retirer par petites touches ou maintenez le doigt pour creuser sur place. Maintenez la pelle pour avancer en creusant. Glissez à gauche ou à droite pour tourner. Poussez la pelle vers le haut pour regarder et creuser vers le haut, vers le bas pour descendre. Ramenez le pouce au centre pour garder la pente ou touchez À plat pour creuser à l’horizontale. Relâchez pour arrêter. Un appui bref lance le creusement automatique. Touchez Pause pour vous arrêter. Faites glisser la pente vers le bas ou le haut. Au clavier, utilisez F pour la largeur et les flèches haut et bas pour la pente. Le bouton du nid guide la fourmi vers la surface. Pincez ou utilisez − et + pour régler le zoom. Touchez deux fois le décor pour recentrer. La carte montre vos tunnels, les chantiers orange et les cavités découvertes. Touchez un passage pour le rejoindre. Touchez Colonie pour bâtir et recruter.</p><p><b>Installer le jeu</b><br>Dans le menu du navigateur ou le menu Partager sur iPhone, choisissez « Sur l’écran d’accueil » ou « Installer ».</p>')
 panel.scrollTop=savedScroll
}
$('#restore').onclick=()=>document.body.classList.remove('photo')
$('#build').onclick=colony
$('#prefs').onclick=settings;$('#plan').onclick=map
for(let b of ['#stock','#colony','#mission'])$(b).onclick=colony
$('#target').onclick=()=>travel(queen,()=>say('Visez puis touchez la pelle'),'Vers la reine')
let shovelPress=null
const shovel=$('#dig')
function releaseShovel(){
 if(!shovelPress)return
 resetShovelContact()
 shovelPress=null
 shovel.classList.remove('steering')
 shovel.style.removeProperty('--dx')
 shovel.style.removeProperty('--dy')
}
function startShovel(e,time){
 if(shovelPress||panel.open)return false
 if(auto){halt();return false}
 const started=!digging
 if(started)dig()
 if(!digging)return false
 // Anchor at the thumb, even when the press starts near the button edge.
 shovelPress={time,started,x:e.clientX,y:e.clientY,
  radius:shovel.offsetWidth*.42,dx:0,dy:0,moved:false}
 shovel.classList.add('steering')
}
function moveShovel(e){
 const p=shovelPress
 const x=e.clientX-p.x,y=e.clientY-p.y,d=hypot(x,y)
 // Ignore resting thumb jitter. Ease into turns and cap the rate beyond the rim.
 const amount=clamp((d-6)/(p.radius-6))
 if(amount>0)p.moved=true
 const speed=amount*(.4+.6*amount)/Math.max(d,1)
 p.dx=x*speed;p.dy=y*speed
 const travel=amount*65/Math.max(d,1)
 shovel.style.setProperty('--dx',x*travel+'%')
 shovel.style.setProperty('--dy',y*travel+'%')
}
function steerShovel(dt){
 if(!shovelPress)return
 const {dx,dy}=shovelPress
 S.yaw-=dx*2.35*dt*S.sensitivity
 // Screen Y increases downwards. Ignore thumb drift on horizontal turns.
 const rise=Math.max(0,abs(dy)-.08)/.92
 if(rise)setPitch(aimPitch-Math.sign(dy)*rise*100*dt*S.sensitivity)
}
const resetShovelContact=bindStick(shovel,startShovel,moveShovel,(time,cancelled)=>{
 const p=shovelPress
 if(!cancelled&&p.started&&!p.moved&&time-p.time<380)releaseShovel()
 else halt()
})
shovel.onclick=e=>{if(e.detail===0&&!e.pointerType)dig()}
$('#slope').oninput=e=>setPitch(+e.target.value)
$('#flat').onclick=()=>setPitch(0)
function widthLabel(){
 txt('#width',S.width===1.85?'Normal':S.width>2?'Large':'Fin')
}
$('#width').onclick=()=>{S.width=S.width===1.85?2.65:S.width>2?1.39:1.85;lastBrush=null;widthLabel()}
widthLabel()
$('#collect').onclick=()=>{halt();gather()}
$('#sprint').onclick=()=>{run=!run;$('#sprint').classList.toggle('on',run);say(run?'Course activée':'Marche')}
let jx=0,jz=0,keys={}
const joy=$('#joy'),knob=$('#stick')
function reset(){
 if(shovelPress)halt()
 cancelTap();fingers.clear();keys={};resetJoyContact();centerStick()
}
function centerStick(){
 jx=jz=0;knob.style.transform='none'
}
function stick(e){
 const b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,k=b.width*.3,l=Math.max(k,hypot(x,z))
 jx=x/l;jz=z/l;knob.style.transform='translate('+jx*k+'px,'+jz*k+'px)'
}
const resetJoyContact=bindStick(joy,stick,stick,centerStick)
let dragged=false,touchOrigin,pendingTap,biteAt=-5,bite,holdTime
const fingers=new Map()
function recenter(){tilt=S.tilt=0;S.yaw=S.angle;save()}
function pinch(){
 let [a,b]=fingers.values();return hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
function hitSoil(e){
 const ray=V(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.4).unproject(cam).sub(cam.position).normalize()
 let inAir=false
 const cosine=-ray.clone().transformDirection(cam.matrixWorldInverse).z
 for(let d=cam.near/cosine;d<viewRange.value+6;d+=.065){
  const p=cam.position.clone().addScaledVector(ray,d)
  if(earth.air(p.x,p.y,p.z)>0){inAir=true;continue}
  if(!inAir)continue
  if(dist(p)>5.6)return null
  return p
 }
}
function biteSoil(e){
 if(panel.open||auto||digging||document.body.classList.contains('photo'))return false
 let p=hitSoil(e)
 if(!p){say('Rapprochez-vous de la terre');return false}
 let r=.86+S.tool*.065
 let stroke=[round(p.x),round(p.y-r),round(p.z),r,r]
 let volume=carve(...stroke)
 if(!volume)return false
 S.strokes.push(stroke);S.volume+=volume;S.dug+=volume/9
 biteAt=elapsed;bite=p
 if(hypot(p.x-S.x,p.z-S.z)>.4)S.angle=Math.atan2(S.x-p.x,S.z-p.z)
 tone(158,.16,39)
 if(S.haptic)navigator.vibrate?.(12)
 return true
}
function cancelTap(){
 clearTimeout(pendingTap);clearTimeout(holdTime);pendingTap=null
}
gl.domElement.onpointerdown=e=>{
 fingers.set(e.pointerId,e);dragged=fingers.size>1;gl.domElement.setPointerCapture(e.pointerId)
 touchOrigin=e
 if(dragged){cancelTap();return}
 holdTime=setTimeout(function repeat(){
  if(!fingers.has(e.pointerId)||fingers.size!==1||dragged&&touchOrigin!==e)return
  dragged=true
  if(biteSoil(e))holdTime=setTimeout(repeat,255-S.tool*22)
 },340)
}
gl.domElement.onpointermove=e=>{
 let before=fingers.get(e.pointerId)
 if(!before)return
 orbit=elapsed+4
 let scale=fingers.size===2?pinch():0
 fingers.set(e.pointerId,e)
 if(scale){zoom(scale/Math.max(1,pinch()));return}
 let x=e.clientX-before.clientX,y=e.clientY-before.clientY
 if(hypot(e.clientX-touchOrigin.clientX,e.clientY-touchOrigin.clientY)>5){
  dragged=true;cancelTap()
 }
 S.yaw-=x*.006*S.sensitivity
 if(digging)setPitch(aimPitch-y*.0046*180/PI*S.sensitivity)
 else S.tilt=tilt=clamp(tilt+y*.0046*S.sensitivity,-.44,.95)
}
gl.domElement.onpointercancel=()=>{dragged=true;cancelTap()}
gl.domElement.onlostpointercapture=e=>{
 clearTimeout(holdTime)
 fingers.delete(e.pointerId)
 if(!dragged&&!fingers.size){
  if(pendingTap){cancelTap();recenter()}
  else{
   let origin=touchOrigin
   pendingTap=setTimeout(()=>{pendingTap=null;biteSoil(origin)},245)
  }
 }
}
function zoom(f){S.zoom=clamp(S.zoom*f,zoomMin,zoomMax)}
gl.domElement.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0015))}
$('#zoomIn').onclick=()=>zoom(.8)
$('#zoomOut').onclick=()=>zoom(1.25)
$('#center').onclick=recenter
window.onkeydown=e=>{
 let k=e.key.toLowerCase();if(panel.open)return
 keys[k]=true
 if(k===' '){e.preventDefault();if(!e.repeat)dig()}
 if(!e.repeat&&k==='e')$('#collect').click()
 if(!e.repeat&&k==='m')map()
 if(k==='r')recenter()
 if(k==='-'||k==='_')zoom(1.15)
 if(k==='+'||k==='=')zoom(1/1.15)
 if(!e.repeat&&k==='f')$('#width').click()
 if(k==='escape'){halt();document.body.classList.remove('photo')}
}
window.onkeyup=e=>keys[e.key.toLowerCase()]=false
window.onblur=()=>{reset();save()}
document.onvisibilitychange=()=>{if(document.hidden){save();reset()}}
// The last thin crust crumbles when the ant breaks through to an air pocket.
// Leave a body-sized opening for the climb back out.
function breakthrough(){
 let stroke=[round(S.x),round(S.y-1.36),round(S.z),1.46,1.42]
 if(carve(...stroke)>0)S.strokes.push(stroke)
 fall=.25
}
function stepPlayer(dt){
 steerShovel(dt)
 let dx=jx+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.q||keys.a||keys.arrowleft))
 let dz=jz+Number(!!(keys.s||!digging&&keys.arrowdown))-Number(!!(keys.w||keys.z||!digging&&keys.arrowup))
 let x=dx*cos(S.yaw)+dz*sin(S.yaw),z=dz*cos(S.yaw)-dx*sin(S.yaw)
 let l=hypot(x,z)
 if(l>.12&&auto)halt()
 if(digging)return work(dt,x,z,Math.min(l,1))
 if(auto){
  const p=auto.points[leg],d=dist(p)
  if(d<.09){
   if(++leg>=auto.points.length){let f=auto.action;auto=null;f?.();save()}
   return 0
  }
  x=(p.x-S.x)/d;z=(p.z-S.z)/d
  let f=Math.min(d,(S.fast||run?5.8:3.35)*dt)
  if(hypot(x,z)>.1){
   S.angle=faceAngle(Math.atan2(-x,-z),S.angle,dt*10)
   if(elapsed>orbit)S.yaw=faceAngle(S.angle,S.yaw,dt*5)
  }
  S.x+=x*f;S.z+=z*f;S.y+=(p.y-S.y)*f/d;fall=0
  return S.fast||run?1.56:1
 }
 let speed=run||keys.shift?5.6:3.5
 if(l>.095){
  S.angle=faceAngle(Math.atan2(-x,-z),S.angle,dt*11)
  const f=Math.min(.29,speed*dt/Math.max(1,l))
  function tryStep(a,b){
   if(S.y>-.6&&hypot(a,b)>7.8&&b>LIP)return false
   if(earth.air(a,S.y+.81,b)<.19||earth.air(a,S.y+.49,b)<.022)return false
   S.x=a;S.z=b;return true
  }
  if(!tryStep(S.x+x*f,S.z+z*f)){
   if(!tryStep(S.x+x*f,S.z))tryStep(S.x,S.z+z*f)
  }
 }
 const floor=earth.floor(S.x,S.y+.54,S.z,2.1)
 if(floor===null||floor<S.y-.58||fall>.01&&floor<S.y-.02){
  if(!fall&&floor===null)breakthrough()
  fall=Math.min(9,fall+dt*13)
  S.y=Math.max(floor??-Infinity,S.y-fall*dt)
 }else{
  S.y+=clamp(floor-S.y,-dt*6,dt*7);fall=0
 }
 return l>.095?Math.min(l,1)*speed/3.35:0
}
function move(dt){
 const old=S.y
 const speed=stepPlayer(dt)
 zone()
 vertical+=((S.y-old)/Math.max(.001,dt)-vertical)*Math.min(1,dt*10)
 if(S.under){
  let last=S.steps.at(-1)
  if(!last||dist(asPoint(last))>.78){
   if(!S.steps.slice(-40).some(v=>dist(asPoint(v))<.5))S.steps.push(tuple(S))
  }
  for(const cave of hidden){
   if(S.found.includes(cave.i)||dist(cave.path[18])>15)continue
   if(!cave.path.some(p=>dist(p)<p.r*.87))continue
   S.found.push(cave.i);reveal(cave.i);S.dew+=6
   halt();update();say('Galerie naturelle découverte · +6 nectar')
   tone(650);tone(880,.3,1150,.16)
   if(S.haptic)navigator.vibrate?.(40)
  }
 }
 return speed
}
const marker=$('#target'),hand=$('#collect')
const miners=Array.from({length:3},()=>ant(scene,true))
const bits=group(scene),grain=new T.IcosahedronGeometry(1,0),clay=mat(0xb2793d)
for(let i=0;i<26;i++)ball(bits,clay,0,0,0,.03+i%5*.016,.04,.055,grain)
function frame(dt){
 elapsed+=dt;production+=dt
 if(production>=20){
 production=0;let [food,dew]=income();S.food+=food;S.dew+=dew;update()
 }
 tickCrew(S,dt,carve)
 let speed=move(dt)
 let y=S.y
 lighting(dt,y)
 hero.root.rotation.order='YXZ'
 hero.root.rotation.x=digging?S.slope*PI/180:clamp(Math.atan2(vertical,Math.max(1.7,speed*3.1)),-1.23,1.23)
 hero.root.position.set(S.x,y,S.z);hero.root.rotation.y=S.angle
 hero.animate(elapsed,speed,digging||elapsed-biteAt<.33,dt)
 bits.visible=digging&&newSoil||elapsed-biteAt<.48
 if(!digging&&bits.visible){
 bits.position.copy(bite);bits.rotation.set(0,0,0)
 let t=elapsed-biteAt
 bits.children.forEach((g,i)=>{
  g.position.set(sin(i*22)*t*(2+i%3),t*(2+i%5)-t*t*14,cos(i*22)*t*(2+i%3))
  g.rotation.x=t*(i+4)
 })
 }else if(digging){
 bits.position.copy(hero.root.position);bits.rotation.copy(hero.root.rotation)
 bits.children.forEach((g,i)=>{
 let f=(elapsed*1.72+i*.314)%1
 g.position.set(sin(i*26)*f*.91,.06+f*(1-f)*(.9+i%3),-.84+f*(.7+i%3))
 g.rotation.x=elapsed*(i+4)
 })
 }
 dust.position.set(S.x+.38*sin(elapsed*.3),y+.28*sin(elapsed*.41),S.z)
 npc.forEach((n,i)=>{
 let t=elapsed*.54+i*1.6,x,z,a
 if(S.under){
 x=2.4*sin(t);z=-16+2.35*cos(t);a=t-PI/2
 }else{
 x=(i%2?-1:1)*(1.43+.4*cos(t)+i*.13);z=sin(t)*3.4-.63;a=Math.atan2(.4*sin(t)*(i%2?-1:1),-3.4*cos(t))
 }
 n.root.visible=(!S.under||dist(queen)<7)&&earth.air(x,S.under?-6.65:ground(x,z)-.23,z)<0&&!onRamp()&&!digging&&i<Math.min(S.under?3:6,Math.ceil(S.pop/4))&&hypot(x-S.x,z-S.z)>1.1
 n.root.position.set(x,S.under?-6.06:ground(x,z),z);n.root.rotation.y=a;n.root.scale.setScalar(.44);n.animate(elapsed,1,false,dt)
 })
 miners.forEach((miner,i)=>{
  const w=S.workers[i]
  miner.root.visible=i<S.crew&&dist(w)<15&&dist(w)>.7
  if(!miner.root.visible)return
  const y=earth.floor(w.x,w.y+.67,w.z,2)??w.y
  miner.root.scale.setScalar(.51)
  miner.root.position.set(w.x,y,w.z)
  miner.root.rotation.y=w.angle
  const active=w.remaining>0&&w.wait<=0
  miner.animate(elapsed+i,active?.62:0,active,dt)
 })
 let close=false
 for(let [i,item] of resources.entries()){
 item.p.visible=!(S.harvest[i]>Date.now())&&earth.air(item.x,ground(item.x,item.z)-.24,item.z)<0;if(item.p.visible&&dist(item)<1.38)close=true
 }
 hand.classList.toggle('on',!S.under&&!onRamp()&&close)
 hand.setAttribute('aria-label',S.under||onRamp()?'Sortir':'Récolter')
 hand.querySelector('use').setAttribute('href',S.under||onRamp()?'#nest':'#hand')
 viewRange.value=follow(cam,S,earth,dt,vertical,digging,tilt,auto)
 $('#zoomOut').disabled=S.zoom>=zoomMax
 $('#zoomIn').disabled=S.zoom<=zoomMin
 let pos=V(0,1.04,LIP).project(cam)
 marker.style.display=S.under||pos.z>=1||abs(pos.x)>.91||pos.y>.68||digging||auto||onRamp()?'none':'flex'
 marker.style.left=(pos.x+1)*50+'%';marker.style.top='max('+(1-pos.y)*50+'%, calc(var(--top) + '+(innerHeight<520?123:152)+'px))'
 txt('#target b',Math.max(1,Math.round(dist(portal)))+' cm')
 $('#build').hidden=!freeSite()||!!auto||digging||fall>0
 $('#digtools').hidden=!digging
 $('#depth').hidden=!digging&&!S.under
 txt('#depth',Math.max(0,-S.y).toFixed(1).replace('.',',')+' cm')
 $('#task').hidden=!auto
 if(auto)txt('#task span',auto.label)
 let label=shovelPress?'Diriger':digging?'Pause':auto?'Arrêter':'Creuser'
 if($('#dig span').textContent!==label){
 txt('#dig span',label)
 $('#dig use').setAttribute('href',shovelPress||(!digging&&!auto)?'#shovel':'#stop')
 }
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
 tune(dt);while(dt>.05){frame(.05);dt-=.05}
 frame(dt);cutaway(earth,S);if(elapsed-lastSave>1.8){update();lastSave=elapsed};post(S.quality,software,viewRange.value)
 }
 requestAnimationFrame(loop)
}
zone();update();resize()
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
 let mix=clamp(-y/3.1)
 let surfaceVisible=y>-4.5
 outside.visible=surfaceVisible
 inside.visible=true
 sun.intensity=(1-mix)*(.26+4.12*day)
 sun.color.set(0x859dff).lerp(goldSky,clamp(day*2.45)).lerp(white,day*.38)
 sun.position.set(5.5,4.6+3.25*day,-7.8)
 skyLight.intensity=(1-mix)*(.47+.52*day)
 skyLight.color.set(0x7d99ff).lerp(white,day)
 rim.intensity=(1-mix)*(.88+.56*day)
 rim.color.set(0x9ec9ff).lerp(goldSky,day)
 sky.material.color.set(0x344267).lerp(white,day)
 rays.visible=day>.3
 rays.position.x=.33*sin(elapsed*.21)
 wind.value=elapsed
 fog.color.copy(night).lerp(goldSky,day).lerp(soilFog,mix)
 fog.density=.028+.04*mix
 ambient.intensity=.49*mix
 torch.intensity=5.1*mix;lamp.intensity=9.4*mix
 torch.color.set(0xffc28d);lamp.color.set(0xffd9a4)
 torch.position.set(S.x,y+1.74,S.z)
 lamp.position.set(S.x-2*sin(S.yaw),y+2.42,S.z-2*cos(S.yaw))
 animateNest(elapsed,S,mix)
}
