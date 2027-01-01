// Orthographic geometry fitting in bind pose. +Z faces the viewer, +Y is up.
// Do not alter UVs, vertex order, joints, weights or topology.
import {silhouette} from '../source'
const H=224,W=448,C=W/2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function mask(){return new Uint8Array(W*H)}
function reference(image,flip,scale){
 const {W:w,pixels}=silhouette(image),m=mask()
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=Math.floor(w/2+(flip?-1:1)*(x+.5-C)/scale)
  if(u>=0&&u<w&&pixels[(y*w+u)*4+3]>120)m[y*W+x]=1
 }
 return m
}
// Scan convert triangles at pixel centres, including overlaps only once.
export function project(p,idx,axis){
 const m=mask()
 for(let k=0;k<idx.length;k+=3){
  let a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2],t
  if(p[a+1]<p[b+1]){t=a;a=b;b=t}
  if(p[b+1]<p[c+1]){t=b;b=c;c=t}
  if(p[a+1]<p[b+1]){t=a;a=b;b=t}
  const top=H*(1-p[a+1]/2),mid=H*(1-p[b+1]/2),bot=H*(1-p[c+1]/2)
  const x=C+p[a+axis]*H/2,z=C+p[b+axis]*H/2,v=C+p[c+axis]*H/2
  for(let y=Math.max(0,Math.ceil(top-.5));y<Math.min(H,bot-.5);y++){
   const j=y+.5,l=x+(v-x)*(j-top)/(bot-top),r=j<mid?x+(z-x)*(j-top)/(mid-top):z+(v-z)*(j-mid)/(bot-mid)
   for(let i=Math.max(0,Math.ceil(Math.min(l,r)-.5));i<Math.min(W,Math.max(l,r)-.5);i++)m[y*W+i]=1
  }
 }
 return m
}
function iou(a,b){
 let common=0,total=0
 for(let i=0;i<a.length;i++){common+=a[i]&b[i];total+=a[i]|b[i]}
 return common/Math.max(1,total)
}
function edges(m,y){
 let a=0,b=W-1
 while(a<W&&!m[y*W+a])a++
 while(b>=0&&!m[y*W+b])b--
 return [a-C,b+1-C]
}
function step(p,origin,axis,m,refs,arm){
 // Fit a monotone affine cross section. Filter corrections vertically so
 // isolated hat tassels and fine details cannot move an entire limb abruptly.
 const f=axis===0,lim=f?3:10,rows=[]
 for(let y=0;y<H;y++){
  const [a,b]=edges(m,y);let l=0,r=0
  for(const ref of refs){
   const [u,v]=edges(ref,y)
   if(b-a<6||v-u<6)continue
   l+=clamp(u-a,-lim,lim)/refs.length;r+=clamp(v-b,-lim,lim)/refs.length
  }
  const slope=clamp((r-l)/Math.max(6,b-a),-.13,f?.10:.32)
  rows.push([slope,(l+r-slope*(a+b))/2])
 }
 const smooth=rows.map((_,y)=>{
  let s=0,t=0,n=0
  for(let k=-5;k<=5;k++){const a=rows[clamp(y+k,0,H-1)],w=6-Math.abs(k);s+=w*a[0];t+=w*a[1];n+=w}
  return [s/n,t/n]
 })
 for(let i=0;i<p.length;i+=3){
  const y=clamp(H*(1-p[i+1]/2)-.5,0,H-1),j=Math.floor(y),a=smooth[j],b=smooth[Math.min(j+1,H-1)]
  const x=p[i+axis],d=(a[0]+(b[0]-a[0])*(y-j))*x+(a[1]+(b[1]-a[1])*(y-j))*2/H
  const cap=f?.052:.12+Math.abs(origin[i+axis])*.94
  p[i+axis]=origin[i+axis]+clamp(x+.76*d*(f?1:1-.93*arm[i/3])-origin[i+axis],-cap,cap)
 }
}
export function refine(mesh,images,sides,depth){
 const g=mesh.geometry,p=g.attributes.position.array,idx=g.index.array,origin=p.slice(),quality={}
 const arm=new Float32Array(p.length/3)
 if(sides)for(let i=0;i<arm.length;i++){
  for(let j=4*i;j<4*i+4;j++)if([4,5,8,9].includes(g.attributes.skinIndex.array[j]))arm[i]+=g.attributes.skinWeight.array[j]
 }
 const groups=[[0,images.length===1?[0]:[0,2]]]
 if(sides)groups.push([2,[1,3]])
 for(const [axis,ids] of groups){
  const refs=ids.map(i=>reference(images[i],i===2||i===3,axis===2?depth/.9:1))
  let m=project(p,idx,axis),scores=refs.map(r=>iou(m,r)),before=scores.slice(),rounds=0
  for(;rounds<6 && !(axis===0 && sides && before[0]>.95);rounds++){
   const backup=p.slice()
   step(p,origin,axis,m,refs,arm)
   const next=project(p,idx,axis),values=refs.map(r=>iou(next,r))
   const gain=values.reduce((a,v,i)=>a+v-scores[i],0)/refs.length
   if(!(gain>.0001)||values.some((v,i)=>v<scores[i]-.0005)){p.set(backup);break}
   scores=values;m=next
  }
  quality[axis?'profiles':'face']={before,after:scores,rounds}
 }
 g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 mesh.userData.quality=quality
}
