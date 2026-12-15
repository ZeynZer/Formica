// Signed samples, in world units. Adjacent blocks share a one-cell halo.
// The surface net owns each grid edge once, including at a block boundary.
const N=12, U=N+1, B=N+2, H=.4, L=N*H
const ptr=(x,y,z)=>x+2048*(y+2048*z)
const stride=[1,B,B*B], step=[1,U,U*U]
const corner=[0,1,B,B+1,B*B,B*B+1,B*B+B,B*B+B+1]
const edge=[]
for(let i=0;i<8;i++)for(let d=0;d<3;d++)if(!(i&(1<<d)))edge.push([i,i+(1<<d),d])
const offsets=new Int32Array(U**3),v=new Float32Array(8)
export class Earth {
 constructor(ground){
  this.ground=ground;this.dirty=new Set();this.blocks=new Map()
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)for(let k=-1;k<=0;k++)this.block(i,k,j)
 }
 block(a,b,c){
  const key=ptr(a,b,c)
  let m=this.blocks.get(key)
  if(m)return m
  let data=new Float32Array(B**3)
  m={a,b,c,data}
  this.blocks.set(key,m);this.dirty.add(m)
  if(b<-1)data.fill(-1)
  else for(let z=0;z<B;z++)for(let x=0;x<B;x++){
   let floor=this.ground((a*N+x-1)*H,(c*N+z-1)*H)
   for(let y=0;y<B;y++)data[x+y*B+z*B*B]=Math.max(-1,(b*N+y-1)*H-floor)
  }
  return m
 }
 // Subtract a rounded brush. Only changed blocks are sent back to the GPU.
 carve(x,y,z,r=1.85,h=1.75){
  let added=0,rx=Math.ceil((r+.56)/H),ry=Math.ceil((h+.56)/H)
  let ix=Math.round(x/H),iy=Math.round((y+h)/H),iz=Math.round(z/H)
  for(let a=Math.floor((ix-rx-1)/N);a<=Math.floor((ix+rx+1)/N);a++)
  for(let b=Math.floor((iy-ry-1)/N);b<=Math.floor((iy+ry+1)/N);b++)
  for(let c=Math.floor((iz-rx-1)/N);c<=Math.floor((iz+rx+1)/N);c++){
   let m=this.block(a,b,c),p=m.data,changed=false
   let x0=a*N-1,y0=b*N-1,z0=c*N-1
   const x1=Math.max(0,ix-rx-x0),x2=Math.min(B-1,ix+rx-x0)
   for(let k=Math.max(0,iz-rx-z0);k<=Math.min(B-1,iz+rx-z0);k++){
    let dz=((k+z0)*H-z)/r
    for(let j=Math.max(0,iy-ry-y0);j<=Math.min(B-1,iy+ry-y0);j++){
     let dy=((j+y0)*H-y-h)/h,d=dy*dy+dz*dz
     if(d>1.82)continue
     for(let i=x1;i<=x2;i++){
      let dx=((i+x0)*H-x)/r,q=dx*dx+d
      if(q>1.82)continue
      let f=(1-Math.sqrt(q))*Math.min(h,r)
      let n=i+j*B+k*B*B
      if(f>p[n]+.00001){
       if(p[n]<=0&&f>0&&i>0&&j>0&&k>0&&i<=N&&j<=N&&k<=N)added++
       p[n]=f;changed=true
      }
     }
    }
   }
   if(changed)this.dirty.add(m)
  }
  return added*H**3
 }
 air(x,y,z){
  const a=Math.floor(x/L),b=Math.floor(y/L),c=Math.floor(z/L)
  let m=this.blocks.get(ptr(a,b,c))
  if(!m)return y-this.ground(x,z)
  let u=x/H-a*N+1,v=y/H-b*N+1,w=z/H-c*N+1
  let i=Math.min(N,Math.floor(u)),j=Math.min(N,Math.floor(v)),k=Math.min(N,Math.floor(w))
  u-=i;v-=j;w-=k
  let n=i+B*j+B*B*k,p=m.data,t=n+B*B
  return (1-w)*((1-v)*(p[n]*(1-u)+p[n+1]*u)+v*(p[n+B]*(1-u)+p[n+B+1]*u))+
  w*((1-v)*(p[t]*(1-u)+p[t+1]*u)+v*(p[t+B]*(1-u)+p[t+B+1]*u))
 }
 floor(x,y,z,reach=2){
  let prev=this.air(x,y,z)
  if(prev<0)return null
  for(let i=.18;i<reach+.18;i+=.18){
   let next=this.air(x,y-i,z)
   if(next<=0)return y-i+.18*(-next)/(prev-next||1)
   prev=next
  }
  return null
 }
}
export function net(m){
 let {a,b,c,data}=m,pos=[],norm=[],idx=[]
 for(let z=0;z<U;z++)for(let y=0;y<U;y++)for(let x=0;x<U;x++){
  let n=x+y*B+z*B*B,sign=data[n]>0
  if((data[n+1]>0)===sign&&(data[n+B]>0)===sign&&(data[n+B+1]>0)===sign&&
    (data[n+B*B]>0)===sign&&(data[n+B*B+1]>0)===sign&&
    (data[n+B*B+B]>0)===sign&&(data[n+B*B+B+1]>0)===sign)continue
  for(let i=0;i<8;i++)v[i]=data[n+corner[i]]
  let u=0,l=0,w=0,count=0
  for(let k=0;k<12;k++){
   let [i,j,d]=edge[k]
   if((v[i]>0)===(v[j]>0))continue
   let t=v[i]/(v[i]-v[j])
   u+=d===0?t:i&1;l+=d===1?t:(i>>1)&1;w+=d===2?t:i>>2;count++
  }
  let id=x+y*U+z*U*U,p=offsets[id]=pos.length/3
  pos.push((a*N+x-1+u/count)*H,(b*N+y-1+l/count)*H,(c*N+z-1+w/count)*H)
  let gx=v[1]+v[3]+v[5]+v[7]-v[0]-v[2]-v[4]-v[6]
  let gy=v[2]+v[3]+v[6]+v[7]-v[0]-v[1]-v[4]-v[5]
  let gz=v[4]+v[5]+v[6]+v[7]-v[0]-v[1]-v[2]-v[3]
  let len=Math.sqrt(gx*gx+gy*gy+gz*gz)||1
  norm.push(gx/len,gy/len,gz/len)
  if(!x||!y||!z)continue
  for(let d=0;d<3;d++){
   if((data[n+stride[d]]>0)===sign)continue
   let s=step[(d+1)%3],t=step[(d+2)%3]
   let q=offsets[id-s],r=offsets[id-s-t],j=offsets[id-t]
   if(sign)idx.push(p,j,r,p,r,q)
   else idx.push(p,q,r,p,r,j)
  }
 }
 return {pos,norm,idx}
}
