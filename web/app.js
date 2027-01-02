import {viewer} from './src/viewer'
import {create,dispose} from './src/io'
import './src/icons'
const $=id=>document.getElementById(id)
const all=selector=>[...document.querySelectorAll(selector)]
const texts=new Map(all('[data-en]').map(e=>[e,e.textContent]))
const pressed=(el,flag)=>el.setAttribute('aria-pressed',String(flag))
let language='ja'
try{if(localStorage.getItem('image2playable.lang')==='en')language='en'}catch{}
const t=(jp,en)=>language==='en'?en:jp
const errors={
 image:['PNG・JPG・WebPの画像を選んでください。','Choose a PNG, JPG or WebP image.'],
 dimensions:['頭から足先まで入った40メガピクセル以内の画像を選んでください。','Choose a full-body image no larger than 40 megapixels.'],
 front_arms:['正面の両腕を斜め下に開き、腕と胴の間に隙間を作ってください。','Front view — angle both arms down and outward, leaving a gap between each arm and the body.'],
 back_arms:['背面も両腕を斜め下に開き、腕と胴の間に隙間を作ってください。','Back view — angle both arms down and outward with clear gaps under both arms.'],
 front_legs:['正面で左右の脚が重なっています。両脚を少し開き、靴まで描いてください。','Front view — keep the legs slightly apart and show both feet.'],
 back_legs:['背面で両脚を少し開き、脚の間に隙間を作ってください。','Back view — leave a visible gap between the legs.'],
 pose:['正面の手足を分けられません。腕を斜め下に開いたAポーズで、脇と脚の間に余白を残してください。','Make the front view an A-pose with arms angled down and out, and gaps under each arm and between the legs.'],
 layout:['四面図は2×2の画像1枚にまとめてください。上段は正面・右向き、下段は背面・左向きです。中央に白か透明の余白を残してください。','Use one 2 × 2 sheet. Put the front and right-facing views on top, then the back and left-facing views below. Leave the center gutters clear.'],
 useFour:['四面図のようです。選択した画像を四面図として開けます。','This looks like a 2 × 2 sheet. You can open it as four views.'],
 background:['全身の周囲に白か透明の余白を残してください。','Leave white or transparent space around the character.'],
 portrait:['頭から足先まで収まる縦長の全身画を使ってください。','Use a portrait drawing showing the full character from head to toe.'],
 invalid:['変換できませんでした。背景と手足の隙間を確認してください。','Conversion failed. Check the background and the gaps around the limbs.'],
 many:['四面図も1枚の画像にまとめます。ファイルは1つずつ選んでください。','Choose one file at a time. Combine all four views into one image.']
}
const defaults=kind=>({kind,method:'volume',sides:true,depth:kind==='front'?100:90})
const configs={front:defaults('front'),sheet:defaults('sheet')}
const saved={front:null,sheet:null}
let kind='front',busy=false,draw=null,active=null,failedFile=null,issue='',previewOK=true
const sheet=()=>kind==='sheet'
const typeName=()=>sheet()?t('四面図から','Four views'):t('1枚絵から','Single image')
const choose=()=>{if(!busy)$(sheet()?'sheet':'file').click()}
const hasModel=()=>active?.kind===kind
function render(){
 document.documentElement.lang=language
 for(const [el,jp] of texts)el.textContent=t(jp,el.dataset.en)
 for(const el of all('[data-label]')){
  const label=t(...el.dataset.label.split(' / '))
  el.title=label;el.setAttribute('aria-label',label)
 }
 pressed($('ja'),language==='ja');pressed($('en'),language==='en')
 pressed($('single'),!sheet());pressed($('four'),sheet())
 $('cta').textContent=sheet()?t('四面図を選ぶ','Choose a four-view sheet'):t('イラストを選ぶ','Choose an illustration')
 $('dropLabel').textContent=$('cta').textContent
 $('layout').hidden=!sheet()
 $('requirement').textContent=sheet()?t('4方向を2×2の画像1枚に','One sheet in a 2 × 2 grid'):t('正面の全身画を1枚','One front-facing, full-body drawing')
 $('hint').textContent=sheet()?t('正面と背面はAポーズ。背景は白か透明にし、各方向の間に余白を残します。','Use an A-pose for front and back. Separate the views with clear margins on white or transparent.'):t('両腕を斜め下に開いたAポーズ。脇と脚の間に隙間を作り、背景は白か透明にしてください。','Use an A-pose with arms angled down and out and a gap between the legs. Use a white or transparent background.')
 const ready=hasModel()
 $('entry').hidden=ready;$('result').hidden=!ready
 document.body.classList.toggle('ready',ready)
 $('busy').hidden=!busy
 for(const el of all('.lock'))el.disabled=busy
 if(!busy&&ready)$('save').href=active.url
 else $('save').removeAttribute('href')
 $('save').setAttribute('aria-disabled',String(!ready||busy))
 $('modeName').textContent=typeName()
 $('stage').classList.toggle('unsupported',!previewOK)
 $('noPreview').hidden=previewOK
 if(ready){
  $('filename').textContent=active.file.name
  $('weight').textContent=active.mb+' MB · '+t('13動作入り','13 animations')
  $('save').download=active.name
  const q=Object.values(active.quality),avg=k=>{const v=q.flatMap(o=>o[k]);return (100*v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)}
  $('quality').textContent=t('輪郭一致率','Shape IoU')+' '+avg('before')+' → '+avg('after')+'%'
 }
}
for(const code of ['ja','en'])$(code).onclick=()=>{
 language=code
 try{localStorage.setItem('image2playable.lang',code)}catch{}
 render()
}
function error(code,file=null){
 issue=code;failedFile=file
 $('reason').textContent=t(...(errors[code]||errors.invalid))
 $('previous').hidden=!hasModel()
 $('retry').textContent=code==='useFour'?t('四面図として開く','Open as four views'):t('選び直す','Choose again')
 $('problem').showModal()
}
function clearModel(){
 if(active){URL.revokeObjectURL(active.url);draw?.(null);active=null}
}
function changeKind(next,restore=true){
 if(busy||next===kind)return
 clearModel();kind=next;render()
 if(restore&&saved[kind])generate(saved[kind])
}
async function generate(file,settings=configs[kind],keep=false){
 if(busy||!file)return
 busy=true;render()
 try{
  await new Promise(resolve=>setTimeout(resolve,45))
  const m=await create(file,settings)
  const url=URL.createObjectURL(new Blob([m.bytes],{type:'model/gltf-binary'}))
  if(active)URL.revokeObjectURL(active.url)
  const suffix=sheet()?(settings.sides?'_FourViews':'_FrontBack'):settings.method==='volume'?'_Volume':'_Classic'
  const name=file.name.replace(/\.[^.]*$/,'').replace(/_Four$/i,'')+suffix+'.glb'
  active={kind,file,url,name,quality:m.meta.quality,mb:(m.bytes.byteLength/1e6).toFixed(2)}
  configs[kind]=settings;saved[kind]=file
  render()
  try{
   draw??=viewer()
   draw(m,keep)
  }catch(e){
   previewOK=false;dispose(m.object);console.warn('Preview unavailable',e.message)
  }
 }catch(e){error(e.message,file)}
 finally{busy=false;render()}
}
$('single').onclick=()=>changeKind('front')
$('four').onclick=()=>changeKind('sheet')
$('choose').onclick=$('another').onclick=choose
for(const id of ['file','sheet'])$(id).onchange=e=>{
 const file=e.target.files?.[0];e.target.value=''
 if(!file||busy)return
 changeKind(id==='sheet'?'sheet':'front',false)
 generate(file)
}
$('retry').onclick=()=>{
 $('problem').close()
 if(issue==='useFour'&&failedFile){changeKind('sheet',false);generate(failedFile)}
 else choose()
}
$('problem').addEventListener('close',()=>{failedFile=null})
document.ondragover=e=>{e.preventDefault();if(!busy&&!document.querySelector('dialog[open]')&&e.dataTransfer.types.includes('Files'))$('drop').hidden=false}
document.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
document.ondrop=e=>{
 e.preventDefault();$('drop').hidden=true
 if(busy||document.querySelector('dialog[open]'))return
 const f=e.dataTransfer.files
 if(f.length>1)error('many')
 else generate(f[0])
}
for(const close of all('[data-close]'))close.onclick=()=>close.closest('dialog').close()
$('info').onclick=()=>$('guide').showModal()
function fillForm(s){
 $('frontOptions').hidden=sheet();$('sheetOptions').hidden=!sheet()
 $('method').value=s.method;$('sides').value=s.sides?'all':'pair'
 const volume=!sheet()&&s.method==='volume'
 Object.assign($('depth'),{min:volume?65:20,max:volume?140:130,value:s.depth})
 $('amount').textContent=$('depth').value+'%'
 $('description').textContent=sheet()?t('側面が不自然に伸びる場合は、正面と背面のみで試せます。','If the sides look stretched, try using only the front and back.'):t('部位ごとに頭・胴・手足の厚みを推定します。従来方式は全体の輪郭に厚みをつけます。','The recommended method fits the head, torso and limbs individually. Classic adds depth to the overall silhouette.')
 $('apply').textContent=hasModel()?t('再生成する','Regenerate'):t('適用する','Apply')
}
$('settings').onclick=()=>{fillForm(configs[kind]);$('options').showModal()}
$('method').onchange=()=>{
 const method=$('method').value,prior=configs.front
 fillForm({...prior,method,depth:prior.method===method?prior.depth:method==='volume'?100:90})
}
$('depth').oninput=()=>$('amount').textContent=$('depth').value+'%'
$('reset').onclick=()=>fillForm(defaults(kind))
$('apply').onclick=()=>{

 const s={kind,method:$('method').value,sides:$('sides').value==='all',depth:+$('depth').value}
 $('options').close()
 if(hasModel())generate(active.file,s,true)
 else configs[kind]=s
}
render()
