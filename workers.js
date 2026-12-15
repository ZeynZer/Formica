import {queen,point,distance,tuple,round,clamp} from './path.js'

// Workers share the player's terrain. Each run has a finite length so that
// unattended colonies can't grow an unbounded save.
export const shift=24
export const limit=s=>Math.min(3,Math.floor(s.pop/5))
export function prepare(s){
 s.crew??=1
 s.workers??=[]
 s.workerLength??=0
 s.jobs??=0
 s.crew=clamp(s.crew,0,limit(s))
 while(s.workers.length<s.crew){
  const i=s.workers.length,heading=[1.43,-1.85,.67][i]
  s.workers.push({...queen,heading,angle:heading,remaining:shift,wait:2+i*3,marks:[],stride:0})
 }
}
export function dispatch(s){
 for(let w of s.workers.slice(0,s.crew)){
  if(w.remaining>0)continue
  w.heading+=w.heading>0?-.92:.92
  w.remaining=shift
  w.stride=0
  s.jobs++
 }
}
export function tickCrew(s,dt,carve){
 for(let i=0;i<s.crew;i++){
  const w=s.workers[i]
  if(w.wait>0){w.wait-=dt;continue}
  if(w.remaining<=0)continue
  const d=Math.min(w.remaining,dt*(.59+.04*s.tool))
  const f=shift-w.remaining
  w.angle=w.heading+.64*Math.sin(f*.23+i)+.22*Math.sin(f*.59+i*2)
  const slope=-.105+.085*Math.cos(f*.31+i)
  const next=point(w.x-d*Math.sin(w.angle),w.y+d*slope,w.z-d*Math.cos(w.angle))
  // Leave the player, surface, farms and brood untouched.
  const closing=(p,r)=>distance(next,p)<r&&distance(next,p)<distance(w,p)
  if(closing(s,2.6)||s.sites.some(p=>p.type!=='tunnel'&&closing(p,3.15))){
   w.wait=.8
   w.heading+=i===1?-.61:.61
   continue
  }
  Object.assign(w,next)
  w.remaining=Math.max(0,w.remaining-d);w.stride+=d
  if(w.stride<.32&&w.remaining>0)continue
  w.stride=0
  let stroke=[...tuple(w),1.66]
  let volume=carve(...stroke)
  if(volume<=0)continue
  w.marks.push(s.strokes.length)
  s.strokes.push(stroke)
  s.volume+=volume
  s.workerLength+=Math.min(.4,volume/9)
 }
}
export function crewStatus(s){
 const done=s.workers.slice(0,s.crew).filter(w=>w.remaining<=0).length
 return {done,active:s.crew-done,length:round(s.workerLength)}
}
