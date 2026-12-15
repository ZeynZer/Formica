import * as T from 'three'
import {scene,cam,gl,outside,inside,group,V,mat,ball,shade,ground,leaf,leaves,glow,dust,PI,hypot,sin,cos,abs} from './world.js'
import {ant} from './ant.js'
import {lamp,torch,size,cell,key,directions,rebuild} from './nest.js'
const $=s=>document.querySelector(s),txt=(id,value)=>$(id).textContent=value
const dataKey='formica-1'
let S={x:0,z:0,under:false,rooms:{'0,0':'hall'},food:24,dew:8,pop:5,harvest:{},sound:true,quality:'Auto',yaw:0,angle:-.43}
try{Object.assign(S,JSON.parse(localStorage.getItem(dataKey)))}catch{}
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
const kinds={tunnel:'Galerie',hall:'Entrée',nursery:'Nurserie',farm:'Champignonnière',well:'Réserve de nectar'}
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
const portal={x:0,z:-4.38}
let auto=null,digging=0,finish,run=false,tilt=0,elapsed=0,production=0
function zone(){
 inside.visible=S.under;outside.visible=!S.under
 scene.fog=S.under?new T.FogExp2(0x1f0e07,.091):new T.FogExp2(0xfde794,.034)
 if(S.under)rebuild(S)
 $('#dig span').textContent=!S.under&&tunnels?'Entrer':'Creuser'
 $('#target use').setAttribute('href',S.under?'#shovel':'#nest')
 auto=null;tilt=0;update()
}
function surface(){
 S.x=0;S.z=-2.5;S.under=false;S.yaw=0;S.angle=PI;zone();say('Retour dans la clairière')
}
const dist=p=>hypot(S.x-p.x,S.z-p.z)
function gather(){
 if(S.under){surface();return}
 let targets=resources.filter(it=>it.p.visible).sort((a,b)=>dist(a)-dist(b))
 if(!targets.length)return say('Les ressources se régénèrent…')
 let target=targets[0]
 if(dist(target)>1.38){auto={...target,action:gather};say('En route vers la récolte');return}
 let n=(target.dew?3:6)+Math.min(8,Math.floor(level/2))
 S[target.dew?'dew':'food']+=n;S.harvest[resources.indexOf(target)]=Date.now()+32000
 target.p.visible=false;tone();tone(860,.26,1180,.1)
 say('+'+n+(target.dew?' nectar':' feuilles'));update()
}
function nextCell(){
 const x=cell(S.x),z=cell(S.z),i=Math.round(-S.yaw/(PI/2))
 for(let a of [0,1,3,2]){
 let [dx,dz]=directions[((i+a)%4+4)%4],id=[x+dx,z+dz].join(',')
 if(!S.rooms[id])return {id,dx,dz,x:(x+.45*dx)*size,z:(z+.45*dz)*size}
 }
}
function dig(){
 if(digging||$('#panel').open)return
 if(!S.under){
 if(dist(portal)>1.2){auto={...portal,action:dig};return}
 S.under=true;S.x=0;S.z=0;S.angle=S.yaw=0;zone()
 if(tunnels){say('Bienvenue dans la fourmilière');return}
 }
 let dest=nextCell()
 if(!dest)return say('Toutes les parois sont ouvertes ici. Avancez dans une autre galerie.')
 if(S.food<3)return say('Il faut 3 feuilles. Touchez la main pour sortir.')
 if(dist(dest)>1.38){
 S.yaw=Math.atan2(-dest.dx,-dest.dz)
 auto={...dest,action:dig};return
 }
 S.yaw=S.angle=Math.atan2(-dest.dx,-dest.dz)
 digging=Math.max(.5,1.2-.04*(level-1));auto=null
 for(let i=0;i<digging*5;i++)tone(158,.16,39,.2*i)
 finish=()=>{
 S.food-=3;S.rooms[dest.id]='tunnel'
 S.x=cell(S.x)*size+dest.dx*size;S.z=cell(S.z)*size+dest.dz*size
 zone();say('Galerie creusée · Touchez Colonie pour bâtir');tone()
 }
}
const panel=$('#panel'),article=$('article'),icon=id=>'<svg><use href="#'+id+'"/></svg>'
function view(title,description){
 if(digging)return false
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
function colony(){
 let id=key(S.x,S.z),type=S.rooms[id]
 if(!view('Colonie · Niveau '+level,'<p>'+cost(S.food,S.dew)+'　'+icon('ant')+' '+S.pop+' / '+capacity+'　·　'+tunnels+' galerie'+(tunnels===1?'':'s')+'</p><p><b>'+goal+'</b><br>'+hint+'</p>'))return
 function pay(a,b,cb){
 if(S.food<a||S.dew<b){article.querySelector('p').innerHTML='Ressources insuffisantes. Récoltez en surface.';return}
 S.food-=a;S.dew-=b;cb();tone();update();colony()
 }
 option('Recruter une ouvrière',cost(4,2),()=>{
 if(S.pop>=capacity){article.querySelector('p').textContent='Construisez une nurserie pour accueillir plus de fourmis.';return}
 pay(4,2,()=>S.pop++)
 })
 if(S.under&&type==='tunnel'){
 article.insertAdjacentHTML('beforeend','<p>Aménager cette galerie</p>')
 for(let [k,d,a,b] of [['nursery','+12 places',8,3],['farm','+3 feuilles / 20 s',10,3],['well','+2 nectar / 20 s',7,4]]){
 option(kinds[k]+'<small>'+d+'</small>',cost(a,b),()=>pay(a,b,()=>{S.rooms[id]=k;rebuild(S)}))
 }
 }else{
 article.insertAdjacentHTML('beforeend','<p>'+(S.under?'Salle · '+kinds[type]:'En surface')+'<br>Pour bâtir, ouvrez ce menu dans une galerie vide.</p>')
 }
 article.insertAdjacentHTML('beforeend','<p>Bonus de récolte · +'+Math.min(8,Math.floor(level/2))+' par ressource<br>Production toutes les 20 secondes de jeu<br>'+cost(farm*3+Math.floor(S.pop/5),well*2+Math.floor(S.pop/10))+'</p>')
 option(!S.under&&tunnels?'Entrer au nid':'Creuser une galerie',!S.under&&tunnels?'→':icon('leaf')+' 3',()=>{panel.close();dig()})
 if(S.under)option('Retour à la surface','↗',()=>{panel.close();surface()})
}
function map(){
 if(!view('Carte du nid','<p>'+tunnels+' galeries · '+(nursery+farm+well)+' salles aménagées</p><canvas width="670" height="408"></canvas><p>Or · Entrée　 Vert · Salle　 Blanc · Galerie<br>Le point orange indique votre position sous terre.</p>'))return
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
 if(S.under){ctx.fillStyle='#ef601d';ctx.beginPath();ctx.arc(cell(S.x)*s,cell(S.z)*s,.17*s,0,PI*2);ctx.fill()}
 if(S.under)option('Retour à la surface','↗',()=>{panel.close();surface()})
 else option('Rejoindre le nid','→',()=>{panel.close();dig()})
 option('Gérer la colonie','→',colony)
}
function settings(){
 if(!view('Réglages','<p>FORMICA · Sauvegarde automatique sur cet appareil.</p>'))return
 option('Effets sonores',S.sound?'Activés':'Désactivés',()=>{S.sound=!S.sound;save();settings()})
 option('Qualité graphique',S.quality,()=>{S.quality=({Auto:'Éco','Éco':'Haute',Haute:'Auto'})[S.quality];save();resize();settings()})
 if(document.fullscreenEnabled)option('Plein écran',document.fullscreenElement?'Quitter':'Activer',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
 article.insertAdjacentHTML('beforeend','<p><b>Comment jouer</b><br>Déplacez le joystick ou utilisez ZQSD, WASD ou les flèches. Faites glisser le décor pour tourner la caméra.</p><p>'+icon('run')+' Course · Maj　'+icon('hand')+' Récolte · E</p><p>'+icon('shovel')+' Creuser · Espace. Visez une paroi et touchez la pelle. La main vous ramène à la surface. Touchez Colonie pour bâtir et recruter.</p><p><b>Installer le jeu</b><br>Dans le menu du navigateur ou le menu Partager sur iPhone, choisissez « Sur l’écran d’accueil » ou « Installer ».</p>')
}
$('#prefs').onclick=settings;$('#plan').onclick=map
for(let b of ['#stock','#colony','#mission'])$(b).onclick=colony
$('#target').onclick=$('#dig').onclick=dig
$('#collect').onclick=()=>{if(!digging){auto=null;gather()}}
$('#sprint').onclick=()=>{run=!run;$('#sprint').classList.toggle('on',run);say(run?'Course activée':'Marche')}
let jx=0,jz=0,keys={},joy=$('#joy'),pad,look
function reset(){keys={};pad=null;look=null;jx=jz=0;$('#stick').style.transform='none'}
function stick(e){
 if(e.pointerId!==pad)return
 let b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,k=b.width*.3,l=Math.max(k,hypot(x,z))
 jx=x/l;jz=z/l;$('#stick').style.transform='translate('+jx*k+'px,'+jz*k+'px)'
}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);pad=e.pointerId;stick(e)}
joy.onpointermove=stick
joy.onlostpointercapture=()=>{pad=null;jx=jz=0;$('#stick').style.transform='none'}
gl.domElement.onpointerdown=e=>{look=e;gl.domElement.setPointerCapture(e.pointerId)}
gl.domElement.onpointermove=e=>{
 if(look?.pointerId!==e.pointerId||digging)return
 S.yaw-=(e.clientX-look.clientX)*.006;tilt=T.MathUtils.clamp(tilt+(e.clientY-look.clientY)*.003,-.17,.54);look=e
}
gl.domElement.onlostpointercapture=()=>look=null
window.onkeydown=e=>{
 let k=e.key.toLowerCase();if(panel.open)return
 keys[k]=true
 if(k===' '){e.preventDefault();if(!e.repeat)dig()}
 if(!e.repeat&&k==='e')$('#collect').click()
 if(!e.repeat&&k==='m')map()
}
window.onkeyup=e=>keys[e.key.toLowerCase()]=false
window.onblur=()=>{reset();save()}
document.onvisibilitychange=()=>{if(document.hidden){save();reset()}}
function valid(x,z,margin=.74){
 if(!S.under)return hypot(x,z)<7.7&&z>-4.65
 for(let a of [-margin,margin])for(let b of [-margin,margin])if(!S.rooms[key(x+a,z+b)])return false
 return true
}
function move(dt){
 if(digging){digging-=dt;if(digging<=0){digging=0;finish()};return 0}
 let dx=jx+Number(!!(keys.d||keys.arrowright))-Number(!!(keys.q||keys.a||keys.arrowleft))
 let dz=jz+Number(!!(keys.s||keys.arrowdown))-Number(!!(keys.w||keys.z||keys.arrowup))
 let x=dx*cos(S.yaw)+dz*sin(S.yaw),z=dz*cos(S.yaw)-dx*sin(S.yaw)
 if(hypot(x,z)>.08)auto=null
 if(auto){
 let d=dist(auto)
 if(d<1.07){let f=auto.action;auto=null;f();return 0}
 x=(auto.x-S.x)/d;z=(auto.z-S.z)/d
 }
 let l=hypot(x,z)
 if(l<.08)return 0
 let f=(run||keys.shift?5.8:3.35)*dt/Math.max(1,l)
 let angle=Math.atan2(-x,-z)-S.angle
 S.angle+=Math.atan2(sin(angle),cos(angle))*Math.min(1,dt*11)
 let id=key(S.x,S.z),before=S.x
 if(valid(S.x+x*f,S.z))S.x+=x*f
 if(valid(S.x,S.z+z*f))S.z+=z*f
 else if(before===S.x&&auto){auto=null;say('Passage bloqué')}
 if(S.under&&id!==key(S.x,S.z)){rebuild(S);say(kinds[S.rooms[key(S.x,S.z)]])}
 return Math.min(l,1)*(run||keys.shift?1.56:1)
}
const marker=$('#target'),hand=$('#collect')
const bits=group(inside),grain=new T.IcosahedronGeometry(1,0),clay=mat(0xb2793d)
for(let i=0;i<26;i++)ball(bits,clay,0,0,0,.03+i%5*.016,.04,.055,grain)
function frame(dt){
 elapsed+=dt;production+=dt
 if(production>=20){
 production=0;S.food+=farm*3+Math.floor(S.pop/5);S.dew+=well*2+Math.floor(S.pop/10);update()
 }
 let speed=move(dt)
 let y=S.under?0:ground(S.x,S.z)
 hero.root.position.set(S.x,y,S.z);hero.root.rotation.y=S.angle
 hero.animate(elapsed,speed,digging>0,dt)
 bits.visible=digging>0
 if(digging){
 bits.position.copy(hero.root.position);bits.rotation.y=S.angle
 bits.children.forEach((g,i)=>{
 let f=(elapsed*2+i*.314)%1
 g.position.set(sin(i*26)*f*1.1,.12+f*(1-f)*(2+i%4),-1.11+f*(.65+i%3))
 g.rotation.x=elapsed*(i+4)
 })
 }
 dust.position.set(S.x+.38*sin(elapsed*.3),.28*sin(elapsed*.41),S.z)
 npc.forEach((n,i)=>{
 let t=elapsed*.54+i*1.6,x,z,a
 if(S.under){
 x=cell(S.x)*size+2.35*sin(t);z=cell(S.z)*size+2.35*cos(t);a=t-PI/2
 }else{
 x=(i%2?-1:1)*(1.43+.4*cos(t)+i*.13);z=sin(t)*3.4-.63;a=Math.atan2(.4*sin(t)*(i%2?-1:1),-3.4*cos(t))
 }
 n.root.visible=i<Math.min(S.under?3:6,Math.ceil(S.pop/4))&&hypot(x-S.x,z-S.z)>1.1
 n.root.position.set(x,S.under?.013:ground(x,z),z);n.root.rotation.y=a;n.root.scale.setScalar(.44);n.animate(elapsed,1,false,dt)
 })
 let close=false
 for(let [i,item] of resources.entries()){
 item.p.visible=!(S.harvest[i]>Date.now());if(item.p.visible&&dist(item)<1.38)close=true
 }
 hand.classList.toggle('on',!S.under&&close)
 hand.setAttribute('aria-label',S.under?'Sortir':'Récolter')
 hand.querySelector('use').setAttribute('href',S.under?'#nest':'#hand')
 let portrait=cam.aspect<.86
 let distance=portrait?6.25:4.55
 let pitch=(portrait?.218:.268)+tilt
 let h=.48+distance*Math.tan(pitch+(portrait?.106:.12))
 if(S.under){
 distance=3.85
 for(let d=.55;d<=3.9;d+=.16)if(!valid(S.x+sin(S.yaw)*d,S.z+cos(S.yaw)*d,.4)){distance=d-.18;break}
 h=Math.min(3.43,1.3+distance*(.26+tilt))
 pitch=Math.atan2(h-.45,distance)-.1
 torch.position.set(S.x,1.93,S.z);lamp.position.set(S.x-2.45*sin(S.yaw),2.65,S.z-2.45*cos(S.yaw))
 }else{
 for(let d=.45;d<distance;d+=.18){
 let x=S.x+sin(S.yaw)*d,z=S.z+cos(S.yaw)*d
 if(abs(x)<3.45&&z<-4.42){
 distance=d;h=Math.max(1.38,h*d/4.55);pitch=Math.atan2(h-.45,d)-.12;break
 }
 }
 }
 cam.position.set(S.x+sin(S.yaw)*distance,y+h,S.z+cos(S.yaw)*distance)
 cam.rotation.set(-pitch,S.yaw,0,'YXZ');cam.updateMatrixWorld()
 let target=S.under?nextCell():portal
 let pos=target&&V(target.x,S.under?1.35:1.04,target.z).project(cam)
 marker.hidden=false
 marker.style.display=!pos||pos.z>=1||abs(pos.x)>.91||pos.y>.68||digging||auto?'none':'flex'
 if(pos){
 marker.style.left=(pos.x+1)*50+'%';marker.style.top='max('+(1-pos.y)*50+'%, calc(var(--top) + '+(innerHeight<520?123:152)+'px))'
 txt('#target b',Math.max(1,Math.round(dist(target)))+' cm')
 }
}
const context=gl.getContext(),info=context.getExtension('WEBGL_debug_renderer_info')
const software=info&&/swiftshader|llvmpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
function resize(){
 let eco=S.quality==='Éco',high=S.quality==='Haute'
 gl.setPixelRatio(Math.min(high?2:eco?1:1.6,devicePixelRatio,Math.sqrt((high?2500000:eco?430000:software?720000:1400000)/(innerWidth*innerHeight))))
 gl.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.86?59:54;cam.updateProjectionMatrix()
 gl.shadowMap.autoUpdate=high||(!software&&!eco)
 gl.shadowMap.needsUpdate=true
}
window.onresize=resize
let last=0
function loop(now){
 let dt=Math.min(.25,(now-last)/1000);last=now
 if(!panel.open&&!document.hidden){
 while(dt>.08){frame(.08);dt-=.08}
 frame(dt);gl.render(scene,cam)
 }
 requestAnimationFrame(loop)
}
zone();resize()
T.DefaultLoadingManager.onLoad=()=>{
 $('#load')?.remove()
 requestAnimationFrame(loop)
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>say('Mode hors ligne indisponible'))
