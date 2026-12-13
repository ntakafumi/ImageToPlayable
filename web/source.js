import taka from './taka-motion.json'
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'

const element = id => document.getElementById(id)
const canvas = (width,height) => Object.assign(document.createElement('canvas'),{width,height})
function silhouette(image) {
  const scale=Math.min(1,1536/Math.max(image.width,image.height))
  const w=Math.round(image.width*scale), h=Math.round(image.height*scale)
  const ctx=canvas(w,h).getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,w,h)
  const frame=ctx.getImageData(0,0,w,h), rgba=frame.data
  const queue=new Int32Array(w*h), visited=new Uint8Array(w*h)
  let count=0
  function visit(i) {
    if(visited[i]) return
    visited[i]=1
    const k=4*i
    if(rgba[k+3]<96 || Math.min(rgba[k],rgba[k+1],rgba[k+2])>242){
      rgba[k+3]=0
      queue[count++]=i
    }
  }
  for(let i=0;i<w*h;i++) if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1) visit(i)
  for(let j=0;j<count;j++) {
    const i=queue[j]
    if(i%w) visit(i-1)
    if(i%w<w-1) visit(i+1)
    if(i>=w) visit(i-w)
    if(i<w*(h-1)) visit(i+w)
  }
  let left=w,right=0,top=h,bottom=0
  for(let i=0;i<w*h;i++) if(rgba[4*i+3]>127) {
    const x=i%w,y=Math.floor(i/w)
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(bottom-top<32||right-left<12||count<.02*w*h) throw Error('background')
  ctx.putImageData(frame,0,0)
  const width=right-left+1,height=bottom-top+1
  const H=224,W=Math.round(H*width/height)
  if(W<30||W>360) throw Error('portrait')
  const grid=canvas(W,H).getContext('2d')
  grid.drawImage(ctx.canvas,left,top,width,height,0,0,W,H)
  const pixels=grid.getImageData(0,0,W,H).data
  const atlas=canvas(width*2,height), paint=atlas.getContext('2d')
  paint.drawImage(ctx.canvas,left,top,width,height,0,0,width,height)
  // Fill the back from the outer regions of each row, with no mirrored face.
  for(let y=0;y<H;y++){
    let x=0
    while(x<W){
      const visible=x=>x<W && pixels[4*(y*W+x)+3]>120
      while(x<W&&!visible(x)) x++
      const start=x
      while(visible(x)) x++
      if(start===x) break
      const rgb=[0,1,2].map(c=>Math.round([.12,.88].reduce((sum,t)=>
        sum+pixels[4*(y*W+start+Math.floor((x-start)*t))+c],0)/2))
      paint.fillStyle='rgb('+rgb.join(',')+')'
      paint.fillRect(width+start*width/W-1,y*height/H,(x-start)*width/W+2,height/H+1)
    }
  }
  // Extend opaque texels into the narrow border sampled by the rounded rim.
  const original=paint.getImageData(0,0,width,height)
  const border=paint.getImageData(0,0,width*2,height)
  const data=border.data
  for(let y=0;y<height;y++) for(let half=0;half<2;half++){
    for(const step of [1,-1]){
      let last=-1
      for(let j=0;j<width;j++){
        const k=4*((2*y+half)*width+(step===1?j:width-j-1))
        if(data[k+3]>120) last=k
        else if(last>=0 && Math.abs(k-last)<80) data.copyWithin(k,last,last+4)
      }
    }
  }
  paint.putImageData(border,0,0)
  const rear=canvas(width,height).getContext('2d')
  rear.filter='blur('+Math.max(2,height/85)+'px)'
  rear.drawImage(atlas,width,0,width,height,0,0,width,height)
  const soft=rear.getImageData(0,0,width,height)
  for(let i=3;i<soft.data.length;i+=4) soft.data[i]=255
  paint.putImageData(soft,width,0)
  return {W,H,pixels,atlas,original}
}

// Map only the back half of the head from a right-facing profile.
// The front texture remains the only source for eyes and glasses.
function profileHead(profile,atlas,W,H,pixels){
  const side=silhouette(profile)
  const w=atlas.width/2,h=atlas.height
  const ctx=atlas.getContext('2d')
  const source=side.atlas.getContext('2d').getImageData(0,0,side.atlas.width/2,side.atlas.height)
  const rear=ctx.getImageData(w,0,w,h)
  const span=(a,width,y)=>{
    let first=0,last=width-1
    while(first<last && a[(y*width+first)*4+3]<128) first++
    while(last>first && a[(y*width+last)*4+3]<128) last--
    return [first,last]
  }
  // Estimate the neck at the minimum width between the head and shoulders.
  let neck=H*.25, best=Infinity
  for(let y=Math.floor(H*.17);y<H*.39;y++){
    const [left,right]=span(pixels,W,y)
    if(right-left<best){best=right-left;neck=y}
  }
  const depths=new Float32Array(H+1)
  for(let y=0;y<h*neck/H;y++){
    const row=Math.floor(y*H/h)
    const [a,b]=span(pixels,W,row)
    const [c,d]=span(side.pixels,side.W,row)
    const mix=1-T.MathUtils.smoothstep(row,neck-9,neck)
    depths[row]=mix*(d-c)/H
    if(b<=a||d<=c) continue
    const sy=Math.min(source.height-1,Math.floor(y*source.height/h))
    for(let x=0;x<w;x++){
      const t=Math.min(1,Math.abs(2*(x*W/w-a)/(b-a)-1))
      const u=.05+.47*(1-Math.sqrt(1-t*t))
      const sx=Math.floor((c+u*(d-c))*source.width/side.W)
      const k=4*(sy*source.width+sx),j=4*(y*w+x)
      if(source.data[k+3]<120) continue
      for(let channel=0;channel<3;channel++) rear.data[j+channel]+=(source.data[k+channel]-rear.data[j+channel])*mix
    }
  }
  ctx.putImageData(rear,w,0)
  return depths.map((_,i)=>{
    let sum=0
    for(let offset=-6;offset<=6;offset++) sum+=(depths[i+offset]||0)*(7-Math.abs(offset))
    return sum/49
  })
}

// Use dedicated UV charts for the two profiles. Normalize the occupied
// interval per scanline so white margins never become part of the surface.
function profileChart(bitmap){
  const {original}=silhouette(bitmap)
  const {width,height,data}=original
  const chart=canvas(Math.max(width,256),height)
  const ctx=chart.getContext('2d')
  const image=ctx.createImageData(chart.width,height)
  // Track the load-bearing silhouette upwards from the feet. A detached
  // accessory must not stretch the intervening background over the leg.
  let track=null
  const inset=Math.max(1,Math.round(height/300))
  for(let y=height-1;y>=0;y--){
    const opaque=x=>data[(y*width+x)*4+3]>128
    const runs=[]
    for(let x=0;x<width;){
      if(!opaque(x)){x++;continue}
      const a=x
      while(x<width && opaque(x)) x++
      if(x-a>inset*2) runs.push([a,x-1])
    }
    if(!runs.length){
      if(y+1<height) image.data.copyWithin(y*chart.width*4,(y+1)*chart.width*4,(y+2)*chart.width*4)
      continue
    }
    let first=runs[0][0],last=runs.at(-1)[1]
    if(y>height*.59){
      const score=([a,b])=>b-a+(track?3*Math.max(0,Math.min(b,track[1])-Math.max(a,track[0])):0)
      ;[first,last]=runs.reduce((best,r)=>score(r)>score(best)?r:best)
      if(track){
        // Limit abrupt lateral expansion when an accessory joins the leg.
        const rate=Math.max(1,height*.003)
        const a=Math.max(first,track[0]-rate),b=Math.min(last,track[1]+rate)
        if(b-a>inset*3 && b-a>(last-first)*.3){first=Math.ceil(a);last=Math.floor(b)}
      }
      track=[first,last]
    }
    const valid=new Int32Array(width)
    let count=0
    for(const [a,b] of runs){
      for(let x=Math.max(first,a)+inset;x<=Math.min(last,b)-inset;x++){
        // Reject the thin fringe at oblique as well as vertical boundaries.
        if(y>inset && y<height-inset && (data[((y-inset)*width+x)*4+3]<128 ||
            data[((y+inset)*width+x)*4+3]<128)) continue
        valid[count++]=x
      }
    }
    if(!count){
      const span=track&&y>height*.59?track:runs[0]
      valid[count++]=Math.round((span[0]+span[1])/2)
    }
    let cursor=0
    for(let x=0;x<chart.width;x++){
      const source=first+(last-first)*x/(chart.width-1)
      while(cursor+1<count && valid[cursor]+valid[cursor+1]<2*source) cursor++
      const input=4*(y*width+valid[cursor])
      const output=4*(y*chart.width+x)
      image.data.set(data.subarray(input,input+3),output)
      image.data[output+3]=255
    }
  }
  ctx.putImageData(image,0,0)
  return chart
}

function projectProfiles(atlas,sides,positions,uv,indices,joints,weights,H){
  const width=atlas.width/2
  const combined=canvas(4*width,atlas.height)
  const paint=combined.getContext('2d')
  paint.drawImage(atlas,0,0)
  sides.forEach((side,i)=>paint.drawImage(side,(2+i)*width,0,width,atlas.height))
  const rows=Array.from({length:H+1},()=>({left:Infinity,right:-Infinity,depth:0}))
  const rowFor=id=>rows[T.MathUtils.clamp(Math.round((1-uv[id*2+1])*H),0,H)]
  for(let id=0;id<positions.length/3;id++){
    const row=rowFor(id)
    const x=positions[id*3]
    row.left=Math.min(row.left,x)
    row.right=Math.max(row.right,x)
    row.depth=Math.max(row.depth,Math.abs(positions[id*3+2]))
    uv[id*2]*=.5
  }
  // Split only the UV seam. Copies share positions and skinning with
  // the front/back vertices, including when a joint moves.
  const copies=[new Map(),new Map()]
  function projected(id,side){
    const cache=copies[side]
    if(cache.has(id)) return cache.get(id)
    const next=positions.length/3
    const row=rowFor(id)
    const z=positions[3*id+2]
    const depth=Math.max(.025,row.depth)
    const u=.5+(side===0?1:-1)*(z>0?.35:.48)*z/depth
    positions.push(...positions.slice(id*3,id*3+3))
    joints.push(...joints.slice(id*4,id*4+4))
    weights.push(...weights.slice(id*4,id*4+4))
    uv.push((2+side+u)/4,uv[id*2+1])
    cache.set(id,next)
    return next
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let k=0;k<indices.length;k+=3){
    const id=indices[k]
    a.fromArray(positions,3*id)
    b.fromArray(positions,3*indices[k+1])
    c.fromArray(positions,3*indices[k+2])
    const x=(a.x+b.x+c.x)/3
    const z=(a.z+b.z+c.z)/3
    // The profile shows the two claw tips superimposed. Preserve the
    // individual front and back surfaces on the distal forearm instead.
    let forearm=0
    for(let k=0;k<4;k++){
      const joint=joints[id*4+k]
      if(joint===5||joint===9) forearm+=weights[id*4+k]
    }
    if(forearm>.94) continue
    const row=rowFor(id)
    const fraction=(x-row.left)/Math.max(.001,row.right-row.left)
    const side=fraction<.5?0:1
    const normal=b.sub(a).cross(c.sub(a)).normalize()
    const facing=side===0?-normal.x:normal.x
    // Outer surfaces only: arms can hide the torso in a profile drawing.
    const edge=Math.min(fraction,1-fraction)
    if(edge>(z>0?.085:.18) || facing<.32) continue
    if(Math.abs(z)>(z>0?.74:.88)*row.depth && facing<.85) continue
    for(let j=k;j<k+3;j++) indices[j]=projected(indices[j],side)
  }
  return combined
}

// Find the detached portion of either arm below the armpit. A connected
// component keeps forked fingertips together even when they reach the knees.
function traceArms(cells,W,H){
  const mask=new Uint8Array(cells.length)
  const arms=[]
  for(const sign of [-1,1]){
    for(let cut=Math.round(.32*H);cut<=.61*H;cut+=2){
      const visited=new Uint8Array(cells.length)
      let found=false
      for(let x=0;x<W && !found;x++){
        const seed=cut*W+x
        if(!cells[seed] || visited[seed] || sign*(x-W/2)<.12*H) continue
        const queue=[seed]
        visited[seed]=1
        let bottom=cut,inner=W,outer=0
        for(let cursor=0;cursor<queue.length;cursor++){
          const id=queue[cursor],col=id%W,row=Math.floor(id/W)
          const reach=sign*(col-W/2)
          bottom=Math.max(bottom,row)
          inner=Math.min(inner,reach)
          outer=Math.max(outer,reach)
          for(const neighbor of [col?id-1:-1,col<W-1?id+1:-1,row>cut?id-W:-1,id+W]){
            if(cells[neighbor]&&!visited[neighbor]){
              visited[neighbor]=1
              queue.push(neighbor)
            }
          }
        }
        if(bottom>.83*H || inner<.06*H || bottom<.45*H || bottom-cut<.07*H || outer<.18*H) continue
        for(const id of queue) mask[id]=1
        arms.push({sign,cut,bottom})
        found=true
      }
      if(found) break
    }
  }
  return {mask,arms}
}

function character(image,profile,back,sides){
  const {W,H,pixels,atlas}=silhouette(image)
  const depths=profile?profileHead(profile,atlas,W,H,pixels):null
  const paint=atlas.getContext('2d')
  const w=atlas.width/2,h=atlas.height
  if(back){
    const rear=silhouette(back)
    // Preserve the back view while conforming each row to the front silhouette.
    const src=rear.original
    // UV resampling can magnify a single antialiased background pixel.
    // Propagate colours from fully covered texels into the narrow inner
    // boundary without modifying alpha or any enclosed white details.
    const pad=Math.max(2,Math.round(src.height/230))
    const inside=new Uint8Array(src.width*src.height)
    const border=[]
    for(let y=pad;y<src.height-pad;y++) for(let x=pad;x<src.width-pad;x++){
      const i=y*src.width+x
      if(src.data[4*i+3]<128) continue
      let solid=true
      for(let d=1;d<=pad&&solid;d++){
        for(const step of [1,-1,src.width,-src.width]){
          if(src.data[4*(i+d*step)+3]<128){solid=false;break}
        }
      }
      if(solid) inside[i]=1
      else border.push(i)
    }
    // Fill a concave corner from the nearest intact part of this same
    // component, even where there is no direct horizontal neighbour.
    for(let layer=0;layer<pad*2;layer++){
      const next=[]
      for(const i of border){
        if(inside[i]) continue
        for(const j of [i-1,i+1,i-src.width,i+src.width]){
          if(!inside[j]) continue
          src.data.copyWithin(4*i,4*j,4*j+3)
          next.push(i)
          break
        }
      }
      if(!next.length) break
      for(const i of next) inside[i]=1
    }
    const dst=paint.getImageData(w,0,w,h)
    function spans(data,width,row){
      const result=[]
      const opaque=x=>data[(row*width+x)*4+3]>128
      let x=0
      while(x<width){
        while(x<width&&!opaque(x)) x++
        const start=x
        while(x<width&&opaque(x)) x++
        if(x-start>width*.012) result.push([start,x-1])
      }
      return result
    }
    for(let y=0;y<h;y++){
      const row=Math.floor(y*H/h)
      const frontRuns=spans(pixels,W,row)
      if(!frontRuns.length) continue
      let sy=Math.floor(y*src.height/h)
      let backRuns=spans(src.data,src.width,sy)
      // Search nearby rows when a sleeve or a boot ends at a different height.
      for(let dy=1;dy<src.height*.03 && backRuns.length!==frontRuns.length;dy++){
        for(const candidate of [sy-dy,sy+dy]){
          if(candidate<0||candidate>=src.height) continue
          const runs=spans(src.data,src.width,candidate)
          if(runs.length===frontRuns.length){sy=candidate;backRuns=runs;break}
        }
      }
      if(!backRuns.length) continue
      frontRuns.forEach(([a,b],idx)=>{
        const [c,d]=backRuns[backRuns.length-1-Math.floor((idx+.5)*backRuns.length/frontRuns.length)]
        for(let x=Math.floor(a*w/W);x<Math.ceil((b+1)*w/W);x++){
          const t=T.MathUtils.clamp((x*W/w-a)/(b+1-a),0,1)
          const k=4*(sy*src.width+Math.round(d-(d-c)*t))
          dst.data.set(src.data.subarray(k,k+4),4*(y*w+x))
        }
      })
    }
    paint.putImageData(dst,w,0)
  }
  // Give the front and back a common rim color sampled inside the ink contour.
  const colors=paint.getImageData(0,0,2*w,h)
  const rgba=colors.data
  for(let y=0;y<h;y++){
    const row=Math.floor(y*H/h)
    let x=0
    const filled=u=>u<w && pixels[4*(row*W+Math.floor(u*W/w))+3]>120
    while(x<w){
      while(x<w&&!filled(x)) x++
      const start=x
      while(filled(x)) x++
      if(x-start<3) continue
      const band=Math.max(1,Math.min(.22*(x-start),h*.023))
      for(const dir of [-1,1]){
        const edge=dir===1?start:x-1
        const tint=[0,0,0]
        let count=0
        for(let dy=-3;dy<=3;dy++) for(let u=.55;u<=1.25;u+=.14){
          const sy=T.MathUtils.clamp(y+dy,0,h-1)
          const sx=edge+dir*Math.round(u*band)
          for(const j of [sx,sx+w]){
            const k=4*(2*w*sy+j)
            if(rgba[k+3]<128) continue
            for(let c=0;c<3;c++) tint[c]+=rgba[k+c]
            count++
          }
        }
        if(!count) continue
        for(let step=-2;step<=band;step++){
          const sx=edge+dir*step
          if(sx<0||sx>=w) continue
          const t=T.MathUtils.smoothstep(step,band*.25,band)
          for(const j of [sx,sx+w]){
            const k=4*(2*w*y+j)
            for(let c=0;c<3;c++) rgba[k+c]=t*rgba[k+c]+(1-t)*tint[c]/count
            rgba[k+3]=255
          }
        }
      }
    }
  }
  paint.putImageData(colors,0,0)
  const positions=[],uv=[],indices=[],joints=[],weights=[]
  const bones=[]
  function bone(name,parent,x,y) {
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,0)
    if(parent>=0) {
      b.position.sub(bones[parent].getWorldPosition(new T.Vector3()))
      bones[parent].add(b)
    }
    return bones.push(b)-1
  }
  const hip=bone('Hips',-1,0,.82)
  const chest=bone('Chest',hip,0,1.13)
  for(const side of [-1,1]){
    const prefix=side<0?'Right':'Left'
    const thigh=bone(prefix+'Thigh',hip,.14*side,.82)
    bone(prefix+'Shin',thigh,.16*side,.43)
    const upper=bone(prefix+'Arm',chest,.26*side,1.32)
    bone(prefix+'Forearm',upper,.43*side,1.04)
  }
  const cells=new Uint8Array(W*H)
  const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&cells[y*W+x]
  for(let i=0;i<cells.length;i++) cells[i]=pixels[4*i+3]>120?1:0
  const {mask:armMask,arms}=traceArms(cells,W,H)
  const stride=W+1
  const dist=new Float32Array(stride*(H+1))
  for(let y=1;y<H;y++) for(let x=1;x<W;x++){
    if(inside(x,y)&&inside(x-1,y)&&inside(x,y-1)&&inside(x-1,y-1)){
      const i=y*stride+x
      dist[i]=1+Math.min(dist[i-1],dist[i-stride])
    }
  }
  for(let i=dist.length-stride-1;i>0;i--) if(dist[i]) dist[i]=Math.min(dist[i],1+dist[i+1],1+dist[i+stride])
  const cache=new Map(),copies=[]
  function vertex(x,y,sign){
    const i=y*stride+x,key=sign*(i+1)
    if(cache.has(key)) return cache.get(key)
    const X=2*(x-W/2)/H,Y=2*(1-y/H)
    const branch=arms.find(a=>a.sign*X>0)
    const onArm=branch && [x,x-1].some(col=>col>=0&&col<W&&
      (armMask[y*W+col]||armMask[(y-1)*W+col]))
    const along=onArm?T.MathUtils.smoothstep(y,branch.cut,branch.cut+.055*H):0
    const hand=onArm?T.MathUtils.smoothstep(y,branch.bottom-.18*H,branch.bottom-.12*H):0
    const armTaper=onArm?T.MathUtils.smoothstep(y,branch.cut,branch.cut+.07*H):0
    // Round the distal arm using its own local width. Cap the radius
    // on narrow fingers while keeping a full palm during the swing.
    const base=.28*Math.sqrt(1-Math.exp(-dist[i]/24))
    const palm=Math.min(base*.79,Math.sqrt(dist[i])*.041)
    const radius=T.MathUtils.lerp(base*(1-.27*armTaper),palm,hand*along)
    const z=.001+radius+(sign<0 && depths ? Math.max(0,depths[y]-.16)*.55*Math.sqrt(Math.min(1,dist[i]/21)):0)
    const id=positions.length/3
    positions.push(X,Y,sign*z*Number(element("depth").value)/100)
    uv.push((Math.max(.5,Math.min(W-.5,x))/W+(sign<0?1:0))/2,1-y/H)
    const smooth=T.MathUtils.smoothstep
    const estimatedArm=(1-smooth(Y,1.25,1.45))*smooth(Math.abs(X),.19+.34*(1.3-Y),.35+.34*(1.3-Y))*smooth(Y,.5,.74)
    // A detached accessory below the armpit cannot follow the elbow.
    const exclude=branch&&!onArm?smooth(y,branch.cut,branch.cut+.06*H):0
    const arm=Math.max(estimatedArm*(1-exclude),along)
    const leg=(1-arm)*(1-smooth(Y,.68,.94))
    const torso=smooth(Y,.85,1.15)
    const influence=[[hip,(1-arm-leg)*(1-torso)],[chest,(1-arm-leg)*torso]]
    const left=smooth(X,-.06,.06)
    for(const [side,share] of [[2,1-left],[6,left]]){
      const knee=1-smooth(Y,.32,.55),elbow=Math.max(1-smooth(Y,.94,1.13),hand*along)
      influence.push([side,share*leg*(1-knee)],[side+1,share*leg*knee],
                     [side+2,share*arm*(1-elbow)],[side+3,share*arm*elbow])
    }
    const selected=influence.sort((a,b)=>b[1]-a[1]).slice(0,4)
    const total=selected.reduce((sum,pair)=>sum+pair[1],0)
    for(const [joint,value] of selected){
      joints.push(joint)
      weights.push(value/total)
    }
    cache.set(key,id)
    return id
  }
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(inside(x,y)){
    const corners=[[x,y],[x,y+1],[x+1,y+1],[x+1,y]]
    const front=corners.map(p=>vertex(...p,1)),back=corners.map(p=>vertex(...p,-1))
    indices.push(front[0],front[1],front[2],front[0],front[2],front[3],
                 back[2],back[1],back[0],back[3],back[2],back[0])
    const neighbors=[inside(x-1,y),inside(x,y+1),inside(x+1,y),inside(x,y-1)]
    neighbors.forEach((filled,k)=>{
      if(filled) return
      const n=(k+1)%4
      // Duplicate the rim so no triangle interpolates across the texture atlas.
      const a=front[k],b=front[n]
      const rim=[back[k],back[n]].map((v,j)=>{
        const id=positions.length/3,src=j?b:a
        copies.push([id,v])
        positions.push(...positions.slice(3*v,3*v+3))
        uv.push(...uv.slice(2*src,2*src+2))
        joints.push(...joints.slice(4*v,4*v+4))
        weights.push(...weights.slice(4*v,4*v+4))
        return id
      })
      indices.push(b,a,rim[0],b,rim[0],rim[1])
    })
  }
  // Smooth the grid outline on each surface. Mirrored rim vertices follow it.
  const vertexKeys=new Map([...cache].map(([key,id])=>[id,key]))
  const neighbors=new Map()
  for(const [key,index] of cache){
    const i=Math.abs(key),sign=Math.sign(key)
    const x=(i-1)%stride
    const adjacent=[x>0?i-1:0,x<W?i+1:0,i-stride,i+stride].filter(n=>n>0).map(n=>cache.get(sign*n)).filter(n=>n!==undefined)
    neighbors.set(index,adjacent)
  }
  // Spread the shoulder transition along connected surface edges only.
  // Interpolating across the empty armpit would bind the arm to the torso.
  const blend=[]
  for(const [id,adjacent] of neighbors){
    const x=positions[id*3],y=positions[id*3+1]
    const arm=arms.find(a=>a.sign*x>0)
    if(!arm || Math.abs(x)<.14) continue
    const row=(1-y/2)*H
    if(row<arm.cut-.11*H || row>Math.min(arm.bottom-.14*H,arm.cut+.11*H)) continue
    blend.push([id,adjacent])
  }
  const influence=new Float32Array(positions.length/3*bones.length)
  for(const [id] of neighbors){
    for(let k=4*id;k<4*id+4;k++) influence[id*bones.length+joints[k]]=weights[k]
  }
  for(let pass=0;pass<55;pass++){
    for(const [id,adjacent] of blend){
      for(let joint=0;joint<bones.length;joint++){
        let value=0
        for(const other of adjacent) value+=influence[other*bones.length+joint]
        influence[id*bones.length+joint]=value/adjacent.length
      }
    }
  }
  for(const [id] of blend){
    const offset=id*bones.length
    const order=bones.map((_,j)=>j).sort((a,b)=>influence[offset+b]-influence[offset+a]).slice(0,4)
    const sum=order.reduce((s,j)=>s+influence[offset+j],0)
    for(const [k,j] of order.entries()){
      joints[id*4+k]=j
      weights[id*4+k]=influence[offset+j]/sum
    }
  }
  for(let pass=0;pass<4;pass++){
    const original=positions.slice()
    for(const [index,adjacent] of neighbors){
      for(let axis=0;axis<3;axis++){
        if(axis===2 && !dist[Math.abs(vertexKeys.get(index))-1]) continue
        const mean=adjacent.reduce((sum,n)=>sum+original[n*3+axis],0)/adjacent.length
        positions[index*3+axis]=.4*original[index*3+axis]+.6*mean
      }
    }
  }
  for(const [copy,src] of copies){
    for(let k=0;k<4;k++){
      joints[4*copy+k]=joints[4*src+k]
      weights[4*copy+k]=weights[4*src+k]
    }
    for(let axis=0;axis<3;axis++) positions[3*copy+axis]=positions[3*src+axis]
  }
  const painted=sides?projectProfiles(atlas,sides,positions,uv,indices,joints,weights,H):atlas
  const texture=new T.CanvasTexture(painted)
  texture.colorSpace=T.SRGBColorSpace
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial({map:texture,alphaTest:.25,side:T.DoubleSide}))
  mesh.add(bones[0])
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  return mesh
}

// The source contains parent-relative swings from Taka's rest pose.
function clips(mesh){
  const bones=mesh.skeleton.bones
  const point=new T.Vector3()
  const positions=mesh.geometry.attributes.position
  const soles=[]
  for(let i=0;i<positions.count;i++){
    if(positions.getY(i)<.12) soles.push(i)
  }
  const rest=bones.map(b=>b.quaternion.clone())
  mesh.userData.jumpSource=taka.source+' / Jump_preview'
  mesh.userData.motionSource=taka.source
  const actions=[]
  for(const [name,{duration,frames}] of Object.entries(taka.motions)){
    const jump=name==='Jump_preview'
    const times=frames.map((_,i)=>duration*i/(frames.length-1))
    const rotations=bones.map(()=>[])
    const heights=[]
    for(let i=0;i<frames.length;i++){
      const remaining=frames.length-1-i
      for(let j=1;j<bones.length;j++){
        const q=bones[j].quaternion.fromArray(frames[i][j-1]).normalize()
        if(jump){
          const blend=T.MathUtils.smoothstep(Math.min(i,remaining),0,4)
          q.slerp(rest[j],1-blend)
        }else{
          const first=new T.Quaternion().fromArray(frames[0][j-1]).normalize()
          q.slerp(first,1-T.MathUtils.smoothstep(remaining,0,3))
        }
        rotations[j].push(...q.toArray())
      }
      // The city supplies the ballistic trajectory. For ground clips, use
      // the actual skinned soles to compensate for leg length differences.
      if(!jump){
        mesh.updateMatrixWorld(true)
        let low=Infinity
        for(const id of soles) low=Math.min(low,mesh.getVertexPosition(id,point).y)
        heights.push(T.MathUtils.clamp(-low,-.18,.18))
      }
    }
    const tracks=bones.slice(1).map((bone,j)=>
      new T.QuaternionKeyframeTrack(bone.name+'.quaternion',times,rotations[j+1]))
    if(!jump){
      const root=[]
      for(const height of heights) root.push(0,bones[0].position.y+height,0)
      tracks.push(new T.VectorKeyframeTrack('Hips.position',times,root))
    }
    actions.push(new T.AnimationClip(name,duration,tracks))
  }
  bones.forEach((bone,j)=>bone.quaternion.copy(rest[j]))
  mesh.updateMatrixWorld(true)
  return actions
}

const stage=element('stage'), status=element('status'), save=element('save')
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.01,100)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
stage.prepend(renderer.domElement)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.target.set(0,1.14,0)
orbit.enablePan=false
orbit.minDistance=1.2
orbit.maxDistance=10
const grid=new T.GridHelper(20,40,0x739b92,0xb3cdc4)
scene.add(grid,new T.HemisphereLight(0xffffff,0xaaaaaa,2))
const moves=[...element('moves').children],angles=[...element('angles').children]
let model,mixer,animations,mode=0,angle=0
function view(n){
  angle=n
  const theta=[0,Math.PI/4,Math.PI/2,Math.PI][n]
  const radius=Math.max(5.6,3.65/camera.aspect)
  const heading=theta+(model?.rotation.y||0)
  camera.position.set(orbit.target.x+radius*Math.sin(heading),1.42+followHeight,orbit.target.z+radius*Math.cos(heading))
  orbit.update()
  angles.forEach((b,i)=>b.classList.toggle('active',i===n))
}
new ResizeObserver(()=>{
  camera.aspect=stage.clientWidth/stage.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(stage.clientWidth,stage.clientHeight)
  view(angle)
}).observe(stage)
let jumpAction=null,ground=0,followHeight=0,cityJump=false
function lift(height){
  model.position.y=ground+height
  const follow=height*.7
  camera.position.y+=follow-followHeight
  orbit.target.y+=follow-followHeight
  followHeight=follow
}
function play(n){
  mode=n
  moves.forEach((b,i)=>b.classList.toggle('active',i===n))
  if(!mixer) return
  mixer.stopAllAction()
  lift(0)
  const action=mixer.clipAction(animations[n]).reset()
  jumpAction=n===3?action:null
  if(jumpAction){
    action.setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true
  }
  action.play()
}
const keys=new Set(), controls=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','Space'])
const surface=renderer.domElement
surface.tabIndex=0
surface.setAttribute('aria-label','試走 / Playtest')
const focusStage=()=>surface.focus({preventScroll:true})
surface.addEventListener('pointerdown',focusStage)
let driving=false
const direction=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3()
const held=(a,b)=>Number(keys.has(a)||keys.has(b))
function steer(dt){
  const x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const z=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
  const run=held('ShiftLeft','ShiftRight')
  const next=x||z?(run?2:1):0
  if(!jumpAction && mode!==next) play(next)
  if(!next) return
  camera.getWorldDirection(forward)
  forward.y=0
  forward.normalize()
  right.crossVectors(forward,camera.up)
  direction.copy(forward).multiplyScalar(z).addScaledVector(right,x).normalize()
  model.rotation.y=Math.atan2(direction.x,direction.z)
  direction.multiplyScalar(dt*(run?2.5:1))
  model.position.add(direction)
  camera.position.add(direction)
  orbit.target.add(direction)
  grid.position.x=Math.round(orbit.target.x/.5)*.5
  grid.position.z=Math.round(orbit.target.z/.5)*.5
  angles.forEach(b=>b.classList.remove('active'))
}
function stopDriving(){
  keys.clear()
  if(driving && !jumpAction && mode) play(0)
}
window.addEventListener('keydown',e=>{
  if(!model||!controls.has(e.code)||e.altKey||e.ctrlKey||e.metaKey||
     e.target.closest?.('input,select,textarea,[contenteditable],summary,button,a')) return
  if(e.code.startsWith('Shift')){keys.add(e.code);return}
  e.preventDefault()
  if(e.repeat) return
  keys.add(e.code)
  driving=true
  if(e.code==='Space'&&!jumpAction) play(3)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',stopDriving)
document.addEventListener('visibilitychange',()=>{if(document.hidden) stopDriving()})
moves.forEach((b,i)=>b.onclick=()=>{driving=false;keys.clear();play(i);focusStage()})
angles.forEach((b,i)=>b.onclick=()=>{view(i);focusStage()})
const clock=new T.Clock()
renderer.setAnimationLoop(()=>{
  const dt=Math.min(.08,clock.getDelta())
  mixer?.update(dt)
  if(jumpAction){
    if(cityJump){
      const t=jumpAction.time
      lift(Math.max(0,6.2*t-8*t*t)*2/1.7)
    }
    if(!jumpAction.isRunning()) play(0)
  }
  if(driving) steer(dt)
  else if(mixer && (mode===1||mode===2)) {
    const center=orbit.target.z
    grid.position.z=center+(grid.position.z-center-dt*(mode===1?1:2.5))%.5
  }
  renderer.render(scene,camera)
})
function release(object){
  object?.traverse(o=>{
    o.geometry?.dispose()
    o.material?.map?.dispose()
    o.material?.dispose()
    o.skeleton?.dispose()
  })
}
let current=null
const depth=element('depth')
depth.oninput=()=>element('amount').textContent=depth.value+'%'
element('sides').onchange=()=>{if(current?.sheet) load(current.file,true)}
depth.onchange=()=>{if(current) load(current.file,current.sheet)}
element('sheet').onchange=e=>{if(e.target.files.length) load(e.target.files[0],true)}
async function load(file,sheet=false){
  const input=element('file')
  depth.disabled=element("sheet").disabled=input.disabled=element('model').disabled=true
  show('loading')
  let bitmap,mesh,profile,back,sides
  try {
    let data
    if(file.name.toLowerCase().endsWith('.glb')){
      data=await file.arrayBuffer()
    } else {
      bitmap=await createImageBitmap(file)
      if(sheet){
        const w=Math.floor(bitmap.width/2),h=Math.floor(bitmap.height/2)
        back=await createImageBitmap(bitmap,0,h,w,h)
        if(element('sides').checked){
          sides=[]
          for(const y of [0,h]){
            const side=await createImageBitmap(bitmap,w,y,w,h)
            sides.push(profileChart(side))
            side.close()
          }
        }
        const front=await createImageBitmap(bitmap,0,0,w,h)
        bitmap.close()
        bitmap=front
      }else if(element('profile').files.length){
        profile=await createImageBitmap(element('profile').files[0])
      }
      mesh=character(bitmap,profile,back,sides)
      const group=new T.Scene()
      group.add(mesh)
      data=await new GLTFExporter().parseAsync(group,{binary:true,animations:clips(mesh)})
    }
    const manager=new T.LoadingManager()
    manager.setURLModifier(url=>{
      if(!/^(blob:|data:)/.test(url)) throw Error('external')
      return url
    })
    const parsed=await new GLTFLoader(manager).parseAsync(data,'')
    const ordered=['idle','walk','run','jump'].map(name=>parsed.animations.find(clip=>clip.name.toLowerCase().startsWith(name)))
    if(ordered.some(clip=>!clip)) throw Error('clips')
    const bounds=new T.Box3().setFromObject(parsed.scene,true)
    const scale=2/(bounds.max.y-bounds.min.y)
    const center=bounds.getCenter(new T.Vector3())
    const frame=new T.Group()
    frame.add(parsed.scene)
    frame.scale.setScalar(scale)
    frame.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale)
    if(!parsed.scene.getObjectByProperty('isSkinnedMesh',true)) throw Error('invalid')
    if(model) {
      scene.remove(model)
      release(model)
      URL.revokeObjectURL(save.href)
    }
    current=mesh?{file,sheet}:null
    keys.clear()
    driving=false
    followHeight=0
    orbit.target.set(0,1.14,0)
    grid.position.set(0,0,0)
    model=frame
    ground=frame.position.y
    cityJump=parsed.scene.getObjectByProperty('isSkinnedMesh',true).userData.jumpSource===taka.source+' / Jump_preview'
    scene.add(model)
    mixer=new T.AnimationMixer(model)
    animations=ordered
    play(0)
    view(0)
    focusStage()
    save.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
    save.hidden=false
    show('ready',' · '+(data.byteLength/1e6).toFixed(1)+' MB')
  } catch(error){
    show(Object.hasOwn(messages,error.message)?error.message:'failed','',Boolean(model))
  } finally {
    release(mesh)
    bitmap?.close()
    profile?.close()
    back?.close()
    element('sheet').value=''
    element('sheet').disabled=false
    depth.disabled=!current&&Boolean(model)
    input.value=''
    element('model').value=''
    input.disabled=element('model').disabled=false
  }
}
element('model').onchange=e=>{if(e.target.files.length) load(e.target.files[0])}
element('file').onchange=e=>{if(e.target.files.length) load(e.target.files[0])}
const messages={
  "background": [
    "透明または白背景の全身画を選んでください。",
    "Choose a full-body image with a transparent or white background."
  ],
  "portrait": [
    "縦長の全身画を使ってください。",
    "Use a portrait-format full-body image."
  ],
  "external": [
    "外部参照のあるGLBです。",
    "Choose a self-contained GLB without external files."
  ],
  "clips": [
    "Idle・Walk・Run・Jump を含むGLBを選んでください。",
    "Choose a GLB with Idle, Walk, Run and Jump clips."
  ],
  "invalid": [
    "GLBを検証できませんでした。",
    "Could not validate the GLB."
  ],
  "failed": [
    "読み込めませんでした。画像またはGLBを確認してください。",
    "Could not load this file. Check your image or GLB."
  ],
  "previous": [
    "（表示・保存は前のモデル）",
    " The previous model is still shown and available for download."
  ],
  "loading": [
    "処理中…",
    "Processing…"
  ],
  "initial": [
    "画像を選ぶと試走が始まります。",
    "Choose an image to start."
  ],
  "ready": [
    "4動作を収録",
    "4 motions ready"
  ]
}
const language=element('language')
const labels=[...document.querySelectorAll('[data-en]')]
for(const label of labels) label.dataset.ja=label.textContent
let state='initial',detail='',previous=false
function refresh(){
  const lang=language.value
  document.documentElement.lang=lang
  for(const label of labels) label.textContent=label.dataset[lang]
  const translate=key=>messages[key][lang==='en'?1:0]
  status.textContent=translate(state)+detail+(previous?translate('previous'):'')
}
function show(key,suffix='',keep=false){
  state=key
  detail=suffix
  previous=keep
  refresh()
}
try{language.value=localStorage.getItem('hakoniwa.lab.lang')==='en'?'en':'ja'}catch{}
language.onchange=()=>{
  try{localStorage.setItem('hakoniwa.lab.lang',language.value)}catch{}
  refresh()
}
refresh()

