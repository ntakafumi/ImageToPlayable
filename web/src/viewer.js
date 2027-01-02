import * as T from 'three'
import {dispose} from './io'
import {icon} from './icons'
const $=id=>document.getElementById(id),frame=$('stage'),angles=[...$('angles').children],moves=[...$('moves').children]
export function viewer(){
let m=null,mode=1,phase=0,playing=true,spin=false,angle=0,pitch=.03,zoom=1,drag=null,travel=new T.Vector3(),direction=0,keys=new Set(),drive=false
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,60)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
const el=renderer.domElement;el.tabIndex=0;el.setAttribute('aria-label','3D プレビュー / 3D preview');frame.prepend(el)
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
scene.add(new T.HemisphereLight(0xffffff,0xe9ebe4,2.1))
const sun=new T.DirectionalLight(0xfff8ed,1.7);sun.position.set(3,6,5);scene.add(sun)
const grid=new T.GridHelper(7.2,24,0x9db4a8,0xa8beb1)
grid.material.transparent=true;grid.material.opacity=.23;scene.add(grid)
const shade=document.createElement('canvas');shade.width=shade.height=128
const pen=shade.getContext('2d'),g=pen.createRadialGradient(64,64,0,64,64,64)
g.addColorStop(0,'#15383789');g.addColorStop(.42,'#183a384b');g.addColorStop(1,'#283e3500');pen.fillStyle=g;pen.fillRect(0,0,128,128)
const shadow=new T.Mesh(new T.PlaneGeometry(1.36,.86),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,side:T.DoubleSide}))
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.009;scene.add(shadow)
let W=1,H=1,dirty=true
new ResizeObserver(()=>{W=Math.max(1,frame.clientWidth);H=Math.max(1,frame.clientHeight);renderer.setSize(W,H,false);dirty=true}).observe(frame)
const active=(buttons,i)=>buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
const pressed=(id,value)=>$(id).setAttribute('aria-pressed',String(value))
function select(n,run=true){
 mode=n;phase=0;playing=n>0&&run
 if(m){m.mixer.stopAllAction();if(n)m.mixer.clipAction(m.actions[n-1]).reset().play()}
 active(moves,mode);$('toggle').disabled=!mode;sync()
}
function sync(){$('toggle').innerHTML=icon(playing?'pause':'play');dirty=true}
function setAngle(i){
 spin=false;pressed('spin',false);angle=[0,Math.PI/4,-Math.PI/2,Math.PI,Math.PI/2][i];pitch=.065;direction=0;drive=false;keys.clear();active(angles,i);dirty=true
}
const focus=()=>el.focus({preventScroll:true})
angles.forEach((b,i)=>b.onclick=()=>{setAngle(i);focus()})
moves.forEach((b,i)=>b.onclick=()=>{drive=false;direction=0;keys.clear();select(i);focus()})
$('toggle').onclick=()=>{drive=false;playing=!playing;sync();focus()}

$('spin').onclick=()=>{spin=!spin;pressed('spin',spin);active(angles,-1)}
$('fit').onclick=()=>{zoom=1;travel.set(0,0,0);setAngle(0);focus()}
el.onpointerdown=e=>{drag=e;el.setPointerCapture(e.pointerId);focus()}
el.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.pointerId)return
 angle-=(e.clientX-drag.clientX)*.012;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.009,-.51,.75)
 drag=e;spin=false;pressed('spin',false);active(angles,-1);dirty=true
}
el.onlostpointercapture=()=>drag=null
el.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.64,2.25);dirty=true}
const allowed=['KeyA','KeyS','KeyD','KeyW','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
el.onkeydown=e=>{
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
   const key=/^(?:Digit|Numpad)([0-9])$/.exec(e.code)
   if(key||e.code==='KeyR'){
     e.preventDefault()
     if(!e.repeat){drive=false;keys.clear();select(!key?0:+key[1]?4+Number(key[1]):1)}
     return
   }
 }
 if(!allowed.includes(e.code)||e.ctrlKey||e.metaKey||e.altKey)return
 e.preventDefault();if(e.repeat)return
 keys.add(e.code);drive=true
 if(e.code==='Space')select(4)
}
el.onkeyup=e=>keys.delete(e.code)
el.onblur=()=>{keys.clear();if(drive){drive=false;select(1)}}
function steer(dt){
 const has=(a,b)=>+(keys.has(a)||keys.has(b)),sx=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),sz=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')
 const run=has('ShiftLeft','ShiftRight'),next=sx||sz?run?3:2:1
 if(mode!==4&&mode!==next)select(next)
 if(next===1)return
 direction=angle+Math.atan2(sx,-sz);active(angles,-1)
 const v=dt*(run?2.5:1)
 travel.x+=Math.sin(direction)*v;travel.z+=Math.cos(direction)*v
}
let last=0
function draw(now){
 if(!m||document.hidden||(!dirty&&!drive&&!spin&&!playing))return
 const dt=Math.min(.08,(now-last)*.001);last=now
 const duration=()=>m.actions[mode-1]?.duration||1
 if(playing&&mode){phase+=dt/duration();if(phase>=1){phase%=1;if(drive&&mode===4)select(1)}}
 if(drive)steer(dt)
 if(spin)angle+=dt*.66
 const t=phase*duration()
 const y=mode===4?Math.max(0,6.2*t-8*t*t)*2/1.7:0
 const target=1.01+y*.91
 const size=Math.max(1.12*H/Math.max(1,H-(W<650?160:120)),(.58*m.width+.13)*H/W)*(mode===4?1.08:1)/zoom
 camera.top=size;camera.bottom=-size;camera.left=-size*W/H;camera.right=-camera.left;camera.updateProjectionMatrix()
 camera.position.set(7*Math.sin(angle)*Math.cos(pitch),target+7*Math.sin(pitch),7*Math.cos(angle)*Math.cos(pitch));camera.lookAt(0,target,0)
 shadow.scale.setScalar(1/(1+y*.48));shadow.material.opacity=1-y*.39
 grid.visible=pitch>.10||drive
 grid.position.set(-travel.x%.3,-.018,-travel.z%.3)
 m.object.position.y=y;m.object.rotation.y=direction
 if(mode)m.mixer.setTime(t)
 renderer.render(scene,camera)
 dirty=false
}
renderer.setAnimationLoop(draw)
setAngle(0);select(1)
return (next,keep)=>{
 if(m){m.mixer.stopAllAction();scene.remove(m.object);dispose(m.object)}
 m=next;keys.clear();drive=false
 if(!m){renderer.clear();return}
 scene.add(m.object)
 if(keep){const pos=phase;select(mode,playing);phase=pos}
 else{zoom=1;travel.set(0,0,0);setAngle(0);select(2)}
}
}
