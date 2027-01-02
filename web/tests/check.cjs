const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path')
const validator=require('gltf-validator')
async function check(browser,front,sheet){
  const {checkA}=await import('../src/pose.js')
  const mask=(arms,legs=true)=>{
    const rgba=new Uint8Array(224*224*4)
    const line=(y,l,r)=>{for(let i=Math.round(l); i<=Math.round(r);i++) rgba[4*(224*y+i)+3]=255}
    for(let y=52;y<=132;y++)line(y,94,130)
    for(let y=55;y<=117;y++){
      if(arms==='T'&&y<=64)line(y,28,196)
      if(arms==='A'||arms==='down'){
        const d=arms==='A'?0.65*(y-55):12
        line(y,89-d,99-d);line(y,125+d,135+d)
      }
    }
    for(let y=133;y<221;y++){line(y,92,legs?108:132);line(y,116,132)}
    return rgba
  }
  checkA(224,224,mask('A'),'front')
  for(const arms of ['T','down','none'])assert.throws(()=>checkA(224,224,mask(arms),'front'),/front_arms/)
  assert.throws(()=>checkA(224,224,mask('A',false),'back'),/back_legs/)
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:960,height:640}})
  const errors=[],requests=[]
  try{
    page.on('pageerror',err=>errors.push(err.message))
    page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())})
    await page.addInitScript(()=>{
      window.blocked=0
      window.fetch=()=>{window.blocked++;throw new Error('unexpected fetch')}
    })
    const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8')
    await page.setContent('<iframe width="900" height="600" sandbox="allow-scripts allow-downloads"></iframe>')
    await page.locator('iframe').evaluate((frame,src)=>frame.srcdoc=src,html)
    const f=page.frames()[1]
    const click=sel=>f.locator(sel).click()
    await f.waitForSelector('#ja')
    await click('#four');await click('#en')
    assert.equal(await f.locator('html').getAttribute('lang'),'en')
    assert.equal(await f.locator('#cta').textContent(),'Choose a four-view sheet')
    assert.equal(await f.locator('dialog[open]').count(),0)
    await click('#settings')
    assert.equal(await f.locator('#settingsTitle').textContent(),'Settings')
    assert(await f.locator('#sides').isVisible())
    await f.selectOption('#sides','pair')
    await f.locator('#depth').fill('110')
    await click('#apply')
    await click('#settings')
    assert.equal(await f.locator('#depth').inputValue(),'110')
    await click('#reset');await click('#apply')
    await click('#ja')
    assert.equal(await f.locator('#cta').textContent(),'四面図を選ぶ')
    const convert=async(id,file)=>{
      await f.setInputFiles(id,path.resolve(file))
      await f.waitForFunction(()=>!document.querySelector('#problem').open ?
        document.querySelector('#busy').hidden&&!!document.querySelector('#save[href]'):true,null,{timeout:90000})
      assert.equal(await f.locator('#problem[open]').count(),0,await f.locator('#reason').textContent())
      await click('#stage canvas')
      for(const key of '1234567890'){
        await page.keyboard.press(key)
        assert((await f.locator('#moves [aria-pressed=true]').innerText()).startsWith(key))
      }
      const wait=page.waitForEvent('download')
      await click('#save')
      const dl=await wait
      const buf=fs.readFileSync(await dl.path())
      const report=await validator.validateBytes(new Uint8Array(buf))
      assert.equal(report.issues.numErrors,0)
      assert.equal(report.issues.numWarnings,0)
      const gltf=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
      assert.equal(gltf.animations.length,13)
      assert(gltf.skins?.length>0)
      console.log(dl.suggestedFilename(),buf.length,'bytes')
    }
    if(sheet)await convert('#sheet',sheet)
    await click('#single')
    await click('#settings')
    assert.equal(await f.locator('#settingsTitle').textContent(),'設定')
    assert(await f.locator('#method').isVisible())
    await click('#apply')
    await click('#en')
    if(front)await convert('#file',front)
    assert.equal(await f.evaluate(()=>window.blocked),0)
    assert.deepEqual(requests,[])
    assert.deepEqual(errors,[])
    console.log('Passed geometry, language, settings and sandbox checks.')
  }finally{await page.close()}
}
module.exports=check
if(require.main===module)(async()=>{
  const browser=await require('playwright').chromium.launch({headless:true})
  try{await check(browser,...process.argv.slice(2))}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
