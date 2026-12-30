// Image2Playable — section model. All image coordinates are in units of the cropped height.
// No learned weights, remote APIs, filename tests or character-specific coordinates.
import * as T from 'three'
import {silhouette} from '../source'
const {clamp,lerp,smoothstep:S}=T.MathUtils, sq=x=>x*x,root=x=>Math.sqrt(Math.max(0,x))
const mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)
const med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const shade=(c,v)=>c.map(x=>clamp(x*v,0,255))
const canvas=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})

const sides=[-1,1]
function analyse(original){
 const {width:w,height:h,data:d}=original, aspect=w/h
 const ix=(x,y)=>4*(clamp(Math.round(x*h+w/2-.5),0,w-1)+w*clamp(Math.round(y*h-.5),0,h-1))
 const opaque=(x,y)=>Math.abs(x)<aspect/2 && y>=0 && y<1 && d[ix(x,y)+3]>119
 const rgb=(x,y)=>{const i=ix(x,y);return [d[i],d[i+1],d[i+2]]}
 // Median inside a brush suppresses stray outlines and highlights.
 function brush(x,y,r=.012){
  const a=[]
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   let u=x+r*i/3,v=y+r*j/3
   if(opaque(u,v)) a.push(rgb(u,v))
  }
  return a.length?[0,1,2].map(k=>med(a.map(c=>c[k]))):[32,32,36]
 }
 const N=500, rows=[]
 for(let i=0;i<N;i++){
  let row=[],a=null
  for(let u=0;u<=w;u++){
   const x=(u-w/2)/h
   if(u<w && d[4*(Math.floor((i+.5)*h/N)*w+u)+3]>119){a??=x}
   else if(a!==null){if(x-a>.0022)row.push({l:a,r:x,c:(x+a)/2,b:x-a}); a=null}
  }rows.push(row)
 }
 const row=y=>rows[clamp(Math.floor(y*N),0,N-1)]
 const paired=r=>!r.some(a=>a.l<-.005&&a.r>.005)&&r.some(a=>a.c<-.012&&a.r<=.027&&a.c>-.193&&a.b>.018)&&r.some(a=>a.c>.012&&a.l>=-.027&&a.c<.193&&a.b>.018)
 let split=.72
 for(let j=456;j>240;j--){if(!paired(rows[j])&&!paired(rows[j-1])&&!paired(rows[j-2])){split=(j+1)/N;break}}
 split=clamp(split,.52,.855)
 const main=y=>row(y).filter(a=>a.l<.025&&a.r>-.025).sort((a,b)=>b.b-a.b)[0]
 let pit
 const isolated=(i,s)=>{let a=main(i/N);return a&&rows[i]?.find(b=>s*(b.c-a.c)>.075&&b!==a&&b.b>.021&&b.b<.24)}
 for(let i=112;i<Math.min(split*N-14,300);i++){
  if(sides.every(s=>[0,4,9,15,22].every(k=>isolated(i+k,s)))){pit=i/N;break}
 }
 if(!pit||pit>=split-.035) throw Error("pose")
 const body=med(Array.from({length:17},(_,i)=>main(pit+.005+i*.003)?.b).filter(Boolean))
 if(!(body>.045))throw Error("pose")
 let neck=pit*.64,min=Infinity
 // Narrow region before the shoulder line. Ignore holes between head ornaments.
 for(let i=Math.floor(N*Math.max(.086,pit*.36));i<N*(pit-.042);i++){
  const a=rows[i]
  if(!a.length||!main(i/N))continue
  let width=mean(rows.slice(i-2,i+3).map(r=>r.length?r.at(-1).r-r[0].l:1))
  if(width<min){min=width;neck=i/N}
 }
 const shoulders=neck+(pit-neck)*.39
 const arms=sides.map(s=>{
  const arr=[]
  for(let i=Math.round(pit*N);i<N*Math.min(.84,split+.08);i++){
   const a=i/N<split?isolated(i,s):rows[i].find(b=>s*b.c>body*.59&&b.b>.012&&b.b<.24)
   if((!a||arr.length&&Math.abs(arr.at(-1).x-a.c)>.05)&&arr.length>5)break
   if(a)arr.push({x:a.c,y:i/N,b:a.b})
  }
  if(arr.length<10)throw Error("pose")
  const start=arr[Math.floor(.14*arr.length)],end=arr[Math.floor(.83*arr.length)]
  const gradient=clamp(s*(end.x-start.x)/Math.max(.01,end.y-start.y),0,2.3)
  const x=s*clamp(s*start.x-gradient*(start.y-shoulders),body*.305,body*.575)
  const near=arr[Math.floor(arr.length*.42)]
  const R=clamp(near.b/2/Math.hypot(1,gradient),.014,body*.38)
  let last=arr.at(-1), far={x:end.x,y:end.y},L=0
  for(const a of arr)for(const dx of [-.5,.5]){
   let u=a.x+a.b*dx,dist=Math.hypot(u-x,a.y-shoulders)
   if(dist>L){far={x:u,y:a.y};L=dist}
  }
  const dx=(far.x-x)/L,dy=(far.y-shoulders)/L
  return {s,x,y:shoulders,dx,dy,L,R,bottom:last.y}
 })
 const legAt=(s,y)=>row(y).filter(a=>s*a.c>.002&&a.b>.009).sort((a,b)=>Math.abs(a.c)-Math.abs(b.c))[0]
 const legs=sides.map(s=>{
  const sample=Array.from({length:30},(_,i)=>legAt(s,lerp(split,.94,.05+.9*i/30))).filter(Boolean)
  if(sample.length<15) throw Error("pose")
  return {s,width:med(sample.map(a=>a.b)),reach:med(sample.map(a=>s*a.c+a.b/2)),mid:med(sample.map(a=>a.c))}
 })
 // A protrusion beside one leg is carried from the pelvis, independent of the knee.
 const over=(leg,y)=>y>arms[leg.s>0?1:0].bottom+.012&&row(y).some(a=>leg.s*a.c+a.b/2>leg.reach+Math.max(.035,.36*leg.width))
 for(const leg of legs){
  const ys=Array.from({length:Math.round((.935-split)*N)+1},(_,i)=>split+i/N).filter(y=>over(leg,y))
  // Only a protrusion starting above the knee can be a hip accessory.
  // A widening at ankle height stays attached to the shin and shoe.
  leg.extension=ys[0]<lerp(split,1,.52)&&ys.length>12&&ys.length<(1-split)*N*.68?[ys[0]-.05,ys.at(-1)+.028]:null
 }
 const hip=split-Math.min(.049,(split-pit)*.17)
 return {w,h,d,aspect,opaque,brush,rgb,row,neck,pit,hip,split,body,main,arms,legs,legAt}
}

export function volume(bitmap,depth=1){
 const {original}=silhouette(bitmap,'front'), p=analyse(original)
 const {w,h,d,aspect,opaque,brush,rgb,row,neck,pit,hip,split,body,main,arms,legs,legAt}=p
 const tex=canvas(2*w,h),ctx=tex.getContext('2d'),pixels=ctx.createImageData(w,h)
 // Extend pigment to either side of the actual mask. Never use transparent RGB on a rim.
 pixels.data.set(d)
 const data=pixels.data
 for(let pass=0;pass<2;pass++){
  const stride=pass?w:1,count=pass?w:h,len=pass?h:w
  for(let a=0;a<count;a++)for(const dir of sides){
   let prev=-1
   for(let j=0;j<len;j++){
    let i=4*((pass?a:a*w)+stride*(dir<0?len-1-j:j))
    if(data[i+3]>=128)prev=i
    else if(prev>=0&&Math.abs(i-prev)<4*stride*h*.042){data.copyWithin(i,prev,prev+3);data[i+3]=200}
   }
  }
 }
 for(let i=3;i<data.length;i+=4)data[i]=255
 ctx.putImageData(pixels,0,0)
 // A neutral white patch hosts coloured surfaces. Back colours are baked into vertices.
 ctx.fillStyle='#ffffff';ctx.fillRect(w,0,w,h)
 const positions=[],colors=[],uv=[],indices=[],joints=[],weights=[],bones=[],record=[]
 const V=T.Vector3
 function bone(name,parent,x,y){
  const b=new T.Bone();b.name=name;b.position.set(2*x,2*(1-y),0)
  if(parent>=0){b.position.sub(bones[parent].getWorldPosition(new V()));bones[parent].add(b)}
  return bones.push(b)-1
 }
 const pelvis=bone('Hips',-1,0,hip),chest=bone('Chest',pelvis,0,lerp(hip,neck,.46))
 const knee=lerp(hip,.946,.508)
 for(let i=0;i<2;i++){
  const a=arms[i],l=legs[i],name=l.s<0?'Right':'Left',thigh=bone(name+'Thigh',pelvis,l.mid*.84,hip)
  bone(name+'Shin',thigh,legAt(l.s,knee)?.c||l.mid,knee)
  const upper=bone(name+'Arm',chest,a.x,a.y)
  bone(name+'Forearm',upper,a.x+a.dx*a.L*.47,a.y+a.dy*a.L*.47)
 }
 const wc=y=>[[0,S(y,pit,hip)],[1,1-S(y,pit,hip)]]
 function add(x,y,z,tx,ty,light,color,skin){
  const id=positions.length/3
  positions.push(2*x,2*(1-y),2*z*depth)
  uv.push(color? .75:clamp(.25+tx/(2*aspect),.0007,.4993),1-clamp(ty,.001,.999))
  const c=color?new T.Color().setRGB(...color.map(t=>clamp(t/255,0,1)),T.SRGBColorSpace):new T.Color(1,1,1)
  colors.push(...c.multiplyScalar(clamp(light,.16,1)).toArray())
  for(let i=0;i<4;i++){joints.push(skin[i]?.[1]>0?skin[i][0]:0);weights.push(skin[i]?.[1]||0)}
  return id
 }
 function quad(a,b,c,d,flip=false){
  if(flip)indices.push(a,c,b,c,a,d)
  else indices.push(a,b,c,c,d,a)
 }
 // Stacked elliptical cross-sections perpendicular to the local limb axis.
 // Split the rear seam so face, buttons and labels stay on the front surface.
 function rings(label,n,k,section){
  const offset=indices.length
  let last
  const ends=[]
  for(let j=0;j<=n;j++){
   const s=section(j/n),pair=[]
   for(let side=0;side<2;side++){
    const line=[]
    for(let i=0;i<=k;i++){
     const a=(i/k-.5)*Math.PI,u=Math.sin(a),v=(side?-1:1)*Math.cos(a)
     const [x,y,z,tx,ty,col,skin,lum]=s(u,v,side)
     const id=add(x,y,z,tx,ty,lum,col,skin)
     line.push(id)
     if(i&&last)quad(last[side][i-1],line[i-1],id,last[side][i],!!side)
    }
    pair.push(line)
   }
   if(!j||j===n)ends.push(pair)
   last=pair
  }
  for(const [j,[f,b]] of ends.entries()){
   const cap=i=>{
      const id=positions.length/3
      positions.push(...positions.slice(i*3,i*3+3));uv.push(.75,.5)
      const c=(label.includes('shoe') && j) ? .19 : .042
      colors.push(c,c,c);joints.push(...joints.slice(i*4,i*4+4));weights.push(...weights.slice(i*4,i*4+4));return id
    }
    let front=f.map(cap),rear=b.map(cap)
    for(let i=0;i<k;i++)quad(front[i],front[i+1],rear[i+1],rear[i],j===1)
  }
  record.push({label,triangles:(indices.length-offset)/3})
 }
 // Rounded torso, including the outer garment. Retain its own volume at the hip.
 const hem=split-.008,collar=neck-.019
 const widths=[]
 for(let i=0;i<=70;i++){
  const y=lerp(collar,hem,i/70),a=main(y)
  let rad=clamp((a?.b||body)/2,.22*body,.72*body)
  if(y<pit)rad=lerp(body*(.295+.245*S(y,collar,arms[0].y+.002)),body*.5,S(y,arms[0].y,pit))
  const bottom=S(y,hip-.008,hem)
  if(y>hip)rad=Math.min(rad,body*.632)
  widths.push(rad*(1-.18*bottom))
 }
 const torsoColor=brush(body*.34,lerp(pit,hip,.43),body*.065)
 rings('Torso & coat',70,28,t=>{
  let y=lerp(collar,hem,t),r=mean(widths.slice(Math.max(0,Math.round(t*70)-1),Math.round(t*70)+2))
  const b=brush(-r*.67,y,.009),b2=brush(r*.67,y,.009)
  const pigment=mix(torsoColor,mix(b,b2,.5),.22)
  return (u,v,back)=>{
   const edge=S(Math.abs(u),.86,1), seam=Math.abs(u)<.035?.65:1
   const z=r*(.77+.065*Math.cos(3*Math.PI*t))*v*(1-.28*S(t,.91,1))
   const collarLine=t-.045*(1-u*u)
   const fold=1-.152*Math.cos(u*12+t*4)*S(t,.51,.8)+.14*Math.cos(13*t-2*u)*S(Math.abs(u),.38,.71)
   const band=collarLine<.16?1.34:collarLine<.19?.57:1
   const top=1-.43*(1-S(t,.14,.31)), bottom=1-.35*S(t,.925,.96)
   let col=back?shade(mix(torsoColor,pigment,.38),band*seam*top*bottom*fold*1.2):null
   return [u*r,y,z,u*r,y,col,wc(y),(.81+.19*Math.abs(v))*(1-.21*edge)]
  }
 })
 // Measure the free sleeve from the sketch, and reconstruct the shoulder above the armpit.
 arms.forEach(({s,x,y,dx,dy,L,R},i)=>{
  const sections=[]
  for(let j=0;j<=63;j++){
   const t=j/63,X=x+dx*t*L,Y=y+dy*t*L
   const runs=[]
   let start=null
   for(let a=-95;a<=96;a++){
    const b=a*R/52,visible=a<96&&opaque(X+dy*b,Y-dx*b)
    if(visible)start??=b
    else if(start!==null){runs.push([start,b]);start=null}
   }
   let [l,r]=runs.sort((a,b)=>Math.abs(a[0]+a[1])-Math.abs(b[0]+b[1]))[0]||[-.12*R,.12*R]
   const join=S(t,.18,.37)
   l=lerp(-R,clamp(l,-1.36*R,.5*R),join);r=lerp(R,clamp(r,-.5*R,1.36*R),join)
   sections.push([(r+l)/2,Math.max((r-l)/2,.04*R)])
  }
  const upper=4+i*4, fore=upper+1
  rings(i?'Left sleeve':'Right sleeve',72,18,t=>{
   const a=t*(1+R/L*.94)-R/L*.94,j=Math.max(0,Math.round(63*a))
   const nb=sections.slice(Math.max(0,j-1),j+2),offset=mean(nb.map(r=>r[0])),rad=mean(nb.map(r=>r[1]))*root(1-sq(Math.min(a*L/R,0)))
   const X=x+dx*a*L+dy*offset,Y=y+dy*a*L-dx*offset
   const base=brush(X-dx*L*Math.max(0,a-.93),Y-dy*L*Math.max(0,a-.93),.45*R),block=S(a,.385,.555),tw=S(a,-.145,.16)
   const skin=[[1,1-tw],[upper,tw*(1-block)],[fore,tw*block]]
   return (u,v,back)=>{
    let xx=X+u*rad*dy,yy=Y-u*rad*dx
    return [xx,yy,rad*v*.99,xx-dx*L*Math.max(0,a-.976),yy-dy*L*Math.max(0,a-.976),back?shade(base,1.05-.15*Math.sin(a*19+u*2)):null,skin,.65+.35*Math.abs(v)]
   }
  })
 })
 // Legs have distinct surfaces and weights, even at the crotch. Feet project forward.
 legs.forEach((l,i)=>{
  const s=l.s,thigh=2+i*4,shin=thigh+1
  const legstart=hip-.01
  let end=.999
  while(end>.9&&!legAt(s,end))end-=.002;end-=.006
  const list=[]
  for(let j=0;j<=90;j++){
   let y=lerp(legstart,end,j/90),b=legAt(s,y)
   let inner=b?s*b.c-b.b/2:.007,outer=b?s*b.c+b.b/2:l.reach
   if(y<split){inner=-.002;outer=l.reach}
   else if(l.extension&&y>l.extension[0]&&y<l.extension[1])outer=Math.min(outer,l.reach*1.025)
   let r=clamp((outer-inner)/2,.003,l.width*(.72+.26*S(y,.82,.91))),x=s*(outer+inner)/2
   list.push({x,r})
  }
  rings(i?'Left leg & shoe':'Right leg & shoe',90,20,t=>{
   const y=lerp(legstart,end,t),j=Math.round(90*t),nb=list.slice(Math.max(0,j-1),j+2)
   const r=mean(nb.map(q=>q.r)),x=mean(nb.map(q=>q.x)),fade=S(t,0,.095)
   const shoe=S(t,.77,.945),rad=Math.min(.08,r*(1-.28*(1-fade)))
   let c=brush(x+r*s*.48,y,.008)
   if(t>.71&&t<.94)c=brush(x+r*s*.7,y,.005)
   if(t>.7&&t<.94&&mean(c)>105&&mean(brush(x,y-.026))<80)c=brush(x,y-.026)
   if(t>=.931)c=brush(x+r*s*.27,end-.01,.006)
   const k=S(y,knee-.042,knee+.046),skin=[[pelvis,1-fade],[thigh,fade*(1-k)],[shin,fade*k]]
   return (u,v,back)=>{
    const z=v*rad*(1.025+.26*shoe)+.031*shoe*(1+v)*(.9+.1*u*s)*(.75+.25*S(t,.8,.94))
    return [x+u*r,y,z,x+u*r,y,back?shade(c,1.07+.11*Math.cos(u*5+t*3)-.24*(Math.abs(u)<.04)):null,skin,(.69+.31*Math.abs(v))*(1-.2*S(t,.955,1))]
   }
  })
 })
 // Head and trailing accessories use closed silhouette surfaces. A local distance
 // field rounds protrusions, while an ellipsoid gives the cranium a full profile.
 function relief(label,X0,Y0,X1,Y1,res,test,make){
  const start=indices.length,dx=1/res,nx=Math.ceil((X1-X0)*res),ny=Math.ceil((Y1-Y0)*res),stride=nx+1
  const set=new Uint8Array(nx*ny),dist=new Float32Array(stride*(ny+1))
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)set[j*nx+i]=test(X0+(i+.5)*dx,Y0+(j+.5)*dx)?1:0
  for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){
   const a=j*nx+i,b=j*stride+i
   if(set[a]&&set[a-1]&&set[a-nx]&&set[a-nx-1])dist[b]=1+Math.min(dist[b-1],dist[b-stride])
  }
  for(let j=dist.length-stride-1;j>=0;j--)dist[j]=Math.min(dist[j],dist[j+1]+1,dist[j+stride]+1)
  const ids=new Int32Array(dist.length).fill(-1)
  const startPoint=positions.length/3
  const pts=[],rim=[]
  function point(i,j){
   const q=j*stride+i
   if(ids[q]>=0)return ids[q]
   const x=X0+i*dx,y=Y0+j*dx
   const [z,r,col,skin,v]=make(x,y,dist[q]*dx)
   const id=add(x,y,z+r,x,y,v,null,skin)
   add(x,y,z-r,x,y,v,col,skin)
   ids[q]=id;pts.push(q)
   return id
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(set[j*nx+i]){
   const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j)
   quad(a,b,c,d);quad(a+1,b+1,c+1,d+1,true)
   const around=[a,b,c,d,a]
   ;[i&&set[j*nx+i-1],set[(j+1)*nx+i],i<nx-1&&set[j*nx+i+1],set[(j-1)*nx+i]].forEach((hit,k)=>{
    if(!hit){
       let u=around[k],v=around[k+1]
       // UVs on opposite sides live in different halves of the atlas.
       // Close the centre seam with its own rear-coloured indices after smoothing.
       rim.push(u,v)
     }
   })
  }
  const adj=pts.map(q=>[q+stride,q-stride,q%stride?q-1:-1,q%stride<nx?q+1:-1].map(x=>ids[x]).filter(x=>x>=0))
  for(let iter=0;iter<5;iter++){
   const prev=positions.slice(startPoint*3)
   pts.forEach((q,ii)=>{
    const id=ids[q],a=adj[ii]
    if(!a.length)return
    for(let axis=0;axis<6;axis++){
     if(axis%3===2&&!dist[q])continue
     let m=0
     for(let n of a)m+=prev[3*(n-startPoint)+axis]
     const k=3*id+axis;positions[k]=lerp(positions[k],m/a.length,.62)
    }
   })
  }
  const cache=new Map()
  function coloured(i){
   if(cache.has(i))return cache.get(i)
   const next=positions.length/3
   positions.push(...positions.slice(i*3,i*3+3))
   colors.push(...colors.slice(i*3+3,i*3+6))
   uv.push(.75,.5);joints.push(...joints.slice(i*4,i*4+4));weights.push(...weights.slice(i*4,i*4+4))
   cache.set(i,next);return next
  }
  for(let i=0;i<rim.length;i+=2){let u=rim[i],v=rim[i+1];quad(coloured(v),coloured(u),u+1,v+1)}
  if(indices.length>start)record.push({label,triangles:(indices.length-start)/3})
 }
 const headWidth=med(Array.from({length:12},(_,i)=>row(neck*(.32+i*.043))).filter(a=>a.length).map(a=>a.at(-1).r-a[0].l))||neck
 const hr=headWidth/2,cr=Math.min(hr*.935,neck*.54),hy=neck*.565
 const upper=brush(0,neck*.33,hr*.14)
 const edgeColor=mix(brush(-hr*.72,neck*.47,.12*hr),brush(hr*.72,neck*.47,.12*hr),.5)
 const hair=mix(upper,edgeColor,.48)
 const resolution=clamp(Math.round(85/neck),242,485)
 relief('Head & silhouette',-aspect/2,0,aspect/2,neck+.001,resolution,(x,y)=>y<neck&&opaque(x,y),(x,y,distance)=>{
  const u=x/hr,t=y/neck
  const ball=root(1-sq(x/(hr*.986))-sq((y-hy)/(.444*neck)))
  const dome=cr*.84*ball
  const ridge=cr*.435*root(1-Math.exp(-distance/(cr*.32)))
  const blend=root(Math.min(1,distance/(.086*hr)))
  const muzzle=.116*cr*Math.exp(-sq(u/.32)-sq((t-.783)/.13))
  const radius=Math.pow(dome**4+ridge**4,.25)*blend +.00038+muzzle*blend
  const center=.038*cr*ball+.18*cr*S(.44-t,.015,.27)*S(Math.abs(u),.35,.78)
  // Broad highlights and a scalloped shadow band model the hidden crown.
  const line=t+.075*u*u+.016*Math.sin(13*u+4*t)
  const comb=line+.03*Math.sin(u*12+t*2+.5)+.025*Math.cos(18*u)
  const tint=.70+.3*ball+.18*(1-S(comb,.3,.32))-.15*S(comb,.72,.74)+.1*Math.cos(u*4+t*6)+.07*Math.sin(u*10+t*4)
    +.15*S(comb,.22,.23)*(1-S(comb,.265,.28))-.28*S(line,.81,.93)
  const rear=shade(mix(hair,edgeColor,S(t,.44,.9)*.45),tint)
  return [center,radius,rear,[[1,1]],.62+.38*S(distance,.0001,.083*hr)]
 })
 for(const l of legs)if(l.extension){
  const [a,b]=l.extension,s=l.s
  const anchor=clamp((a+b)/2+.017,a,b),base=.88*l.reach
  const end=s>0?[base-.064,aspect/2]:[-aspect/2,-base+.064]
  relief('Pelvis accessory',end[0],a,end[1],b,285,(x,y)=>{
   const u=x*s
   return (u>l.reach-.004&&opaque(x,y)&&y<b-.023&&((y>=split&&row(y).some(q=>q.c*s+q.b*.5>l.reach+.014))||row(y).some(q=>q.c*s>l.reach+.036&&q.l-.001<=x&&q.r+.001>=x)))||
     (u<=l.reach+.009&&u>base-.06&&Math.abs(y-anchor+(base-u)*.53)<.024)
  },(x,y,distance)=>{
   const u=s*x,c=brush(x,y,.006),z=-.086-.112*S(u,base,aspect*.5)
   return [z,.046*root(1-Math.exp(-distance/.019))+.0004,c,[[0,1]],.61+.39*S(distance,0,.012)]
  })
 }
 const g=new T.BufferGeometry()
 for(const [name,array,n] of [['position',positions,3],['uv',uv,2],['color',colors,3],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setIndex(indices);g.computeVertexNormals()
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.SkinnedMesh(g,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}))
 mesh.name='Volume'
 mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones))
 mesh.userData={parts:record,depth,motionCredit:'Taka tuned game-motion reference by Takafumi Nakanishi. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ — retargeted joints and floor height for Image2Playable Volume.',limits:'Single view. Profile and back are inferred.'}
 return {mesh,profile:{neck,pit,hip,split,body,arms,legs,headWidth,record}}
}
