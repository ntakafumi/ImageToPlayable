import {character,clips,profileChart} from '../source'
import {refine} from './fit'
import {volume} from './volume'
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'

const credit='Taka tuned game-motion reference by Takafumi Nakanishi. Adapted for Image2Playable with sampled local rotations, loop blending, joint fitting and ground correction. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'
export function dispose(object){
 const resources=new Set()
 object?.traverse(o=>{
  if(o.geometry)resources.add(o.geometry)
  if(o.skeleton)resources.add(o.skeleton)
  for(const m of [].concat(o.material||[])){
   resources.add(m)
   for(const t of Object.values(m))if(t?.isTexture)resources.add(t)
  }
 })
 for(const r of resources){r.dispose();if(r.isTexture)r.image?.close?.()}
}
function preview(scene,animations,bytes){
 try{
  const actions=['idle','walk','run','jump','wave','bow','cheer','clap','sit','dance','pose','point','stretch'].map(n=>animations.find(c=>c.name.toLowerCase().startsWith(n)))
  if(actions.some(c=>!c||c.duration<=0)||!scene.getObjectByProperty('isSkinnedMesh',true))throw Error('clips')
  let tri=0
  scene.traverse(o=>{if(o.isMesh)tri+=(o.geometry.index||o.geometry.attributes.position).count/3})
  const box=new T.Box3().setFromObject(scene,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
  if(!Number.isFinite(size.y)||size.y<.0001)throw Error('clips')
  const object=new T.Group(),base=new T.Group()
  object.add(base);base.add(scene)
  const k=2/size.y
  base.scale.setScalar(k);base.position.set(-k*center.x,-k*box.min.y,-k*center.z)
  return {object,actions,tri,mixer:new T.AnimationMixer(scene),bytes,width:k*Math.max(size.x,size.z),meta:scene.getObjectByProperty('isSkinnedMesh',true).userData}
 }catch(e){throw e}
}
async function decode(f){
 if(!f||!/\.(png|jpe?g|webp)$/i.test(f.name)&&!/^image\/(jpeg|png|webp)$/i.test(f.type))throw Error('image')
 let b
 try{b=await createImageBitmap(f)}catch{
  const url=URL.createObjectURL(f)
  try{b=new Image();b.src=url;await b.decode()}catch{throw Error('image')}finally{URL.revokeObjectURL(url)}
 }
 if(b.width*b.height>40000000||b.width<32||b.height<64){b.close?.();throw Error('dimensions')}
 return b
}
// Blank gutters prevent the same drawing being mistaken for multiple views.
function checkLayout(bitmap,four){
 const c=document.createElement('canvas');c.width=c.height=192
 const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0,192,192)
 const d=ctx.getImageData(0,0,192,192).data
 let xcross=0,ycross=0,cells=[0,0,0,0]
 for(let y=0;y<192;y++)for(let x=0;x<192;x++){
  const i=4*(y*192+x)
  if(d[i+3]<96||Math.min(d[i],d[i+1],d[i+2])>242)continue
  if(x===95||x===96)xcross++
  if(y===95||y===96)ycross++
  cells[2*(y>=96)+(x>=96)]++
 }
 const full=cells.every(n=>n>125)
 if(four&&(!full||xcross>54||ycross>54))throw Error('layout')
 if(!four&&full&&xcross<4&&ycross<4)throw Error('useFour')
}
async function sheet(b,settings){
 const w=Math.floor(b.width/2),h=Math.floor(b.height/2)
 const cells=[]
 try{
  for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){
   const cell=document.createElement('canvas')
   cell.width=w;cell.height=h
   cell.getContext('2d').drawImage(b,x,y,w,h,0,0,w,h)
   cells.push(cell)
  }
  const [front,right,back,left]=cells
  const charts=settings.sides?[profileChart(right),profileChart(left)]:null
  const mesh=character(front,null,back,charts,settings.depth/100)
  refine(mesh,cells,settings.sides,settings.depth/100)
  mesh.name='FourViews'
  mesh.userData={...mesh.userData,views:charts?['front','facing right','back','facing left']:['front','back'],depth:settings.depth/100}
  return mesh
 }catch(err){if(['portrait','background'].includes(err.message))throw Error('layout');throw err}finally{for(const c of cells)c.width=c.height=0}
}
export async function create(file,settings){
 const bitmap=await decode(file)
 let mesh
 try{
  const four=settings.kind==='sheet'
  checkLayout(bitmap,four)
  if(four)mesh=await sheet(bitmap,settings)
  else if(settings.method==='volume'){
   mesh=volume(bitmap,settings.depth/100).mesh
  }else{
   mesh=character(bitmap,null,null,null,settings.depth/100)
   mesh.name='Classic'
  }

  if(!four)refine(mesh,[bitmap],false,1)
  mesh.userData.motionCredit=credit
  const group=new T.Scene();group.add(mesh)
  const exporter=new GLTFExporter()
  exporter.register(w=>({name:'MotionCredit',afterParse(){w.json.asset.extras={motion_credit:credit}}}))
  const animations=clips(mesh)
  const bytes=await exporter.parseAsync(group,{binary:true,animations})
  // Render the source mesh directly. No data URL downloads or GLB refetch.
  const result=preview(group,animations,bytes)
  mesh=null
  return result
 }finally{bitmap.close?.();dispose(mesh)}
}
