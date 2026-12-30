// Check the silhouette only. This cannot classify hidden joints, orientation
// or clothing. Profiles are exempt because arms overlap in side views.
export function checkA(w,h,rgba,view){
 const mid=w*.5
 const rows=Array.from({length:h},(_,y)=>{
  const r=[]
  let start=-1
  for(let x=0;x<=w;x++){
   if(x<w&&rgba[4*(w*y+x)+3]>120){if(start<0)start=x}
   else if(start>=0){
    if(x-start>=h*.011)r.push({l:start,r:x,c:(start+x)/2,b:x-start})
    start=-1
   }
  }
  return r
 })
 const fail=part=>{throw Error(view+'_'+part)}
 // Look for a continuous left sleeve, central torso and right sleeve.
 let track=[],arms=false,gaps=0
 for(let y=Math.round(.16*h);y<h*.74;y++){
  const row=rows[y],body=row.find(p=>p.l<mid&&p.r>mid&&p.b>=.051*h)
  const free=p=>p.b<=.24*h&&p.b>=.013*h
  const l=body&&row.find(p=>p.r<body.l&&free(p))
  const r=body&&row.find(p=>p.l>body.r&&free(p))
  if(!l||!r){if(++gaps>=3)track=[];continue}
  if(track.length){
   const last=track.at(-1)
   if(Math.max(Math.abs(l.c-last.l),Math.abs(r.c-last.r))>h*.052)track=[]
  }
  gaps=0
  track.push({y,l:l.c,r:r.c,left:body.l-l.r,right:r.l-body.r})
  if(track.length<.075*h)continue
  const first=track[Math.floor(track.length*.13)],end=track[Math.floor(track.length*.88)]
  const dy=end.y-first.y,dl=first.l-end.l,dr=end.r-first.r
  if(Math.min(dl,dr)>=Math.max(dy*.23,.015*h)&&Math.max(dl,dr)<dy*2.65&&
     Math.min(end.left,end.right)>=.022*h){arms=true;break}
 }
 if(!arms)fail('arms')
 // The inner leg contours must enclose a persistent clear gap.
 let length=0
 for(let y=Math.floor(h*.65);y<h*.97;y++){
  const row=rows[y].filter(p=>p.b>=.019*h)
  const apart=row.some((r,i)=>i>0&&row[i-1].c<mid&&r.c>mid&&
    r.l-row[i-1].r>=.012*h&&row[i-1].c>mid-.255*h&&r.c<mid+.255*h)
  length=apart?length+1:0
  if(length>=.07*h)return
 }
 fail('legs')
}
