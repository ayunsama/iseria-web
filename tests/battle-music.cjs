// Play the actual bundled game with the Foley slider at zero. Inspect the
// Web Audio graph before the OS mixer, without recording the desktop.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const file=pathToFileURL(path.resolve(process.argv[2]||'iseria-battle.html')).href
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu','--autoplay-policy=document-user-activation-required']})
 try{
   const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[]
   p.setDefaultTimeout(9500)
   p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
   p.on('requestfailed',r=>errors.push(r.url().slice(0,110)))
   await p.context().setOffline(true)
   await p.addInitScript(()=>{
     Math.random=()=>.55
     if(window!==top)return
     let meter
     const connect=AudioNode.prototype.connect
     AudioNode.prototype.connect=function(target,...ports){
       if(target===this.context.destination){
         meter??=this.context.createAnalyser()
         meter.fftSize=8192
         connect.call(this,meter)
       }
       return connect.call(this,target,...ports)
     }
     window.power=()=>{
       const v=new Float32Array(meter.fftSize)
       meter.getFloatTimeDomainData(v)
       return Math.sqrt(v.reduce((a,n)=>a+n*n,0)/v.length)
     }
     window.starts=[]
     const start=AudioBufferSourceNode.prototype.start
     AudioBufferSourceNode.prototype.start=function(...args){
       if(this.loop)starts.push([this.buffer.duration,...args])
       return start.apply(this,args)
     }
   })
   await p.goto(file)
   let f
   async function ready(){
     f=await p.locator('#battle-frame').elementHandle().then(h=>h.contentFrame())
     await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy)
   }
   async function track(id){
     await f.waitForFunction(t=>$('battle-track').dataset.track===t,id)
     await p.waitForTimeout(1450)
     const rms=await p.evaluate(async()=>{
       let max=0
       for(let i=0;i<8;i++){max=Math.max(max,power());await new Promise(r=>setTimeout(r,45))}
       return max
     })
     console.log(id,'RMS',rms.toFixed(4))
     assert.ok(rms>.001&&rms<.5)
   }
   const set=(key,n)=>f.locator('#mix-'+key).evaluate((s,n)=>{s.value=n;s.dispatchEvent(new Event('input'))},n)
   await ready()
   await f.click('#mixer')
   await set('fx',0)
   await track('omens')
   assert.ok(await f.evaluate(()=>$('battle-mix').open))
   await f.locator('#battle-mix summary').click()
   assert.equal(await f.locator('#battle-mix a').count(),9)
   await p.setViewportSize({width:390,height:844})
   await p.waitForTimeout(300)
   assert.ok(await f.evaluate(()=>$('battle-mix').scrollWidth<=$('battle-mix').clientWidth+1))
   if(process.env.BATTLE_SHOTS)await p.screenshot({path:process.env.BATTLE_SHOTS+'-mixer.png'})
   await p.setViewportSize({width:1280,height:850})
   await set('score',0)
   await p.waitForTimeout(420)
   assert.equal(await p.evaluate(()=>power()),0)
   await set('score',48)
   await track('omens')
   assert.ok(await p.evaluate(()=>starts.at(-1)[2]>1))
   await f.locator('#battle-mix form button').click()
   for(const [phase,name] of [[2,'colossus'],[3,'descent']]){
     await p.click('[data-phase="'+phase+'"]')
     await ready()
     assert.equal(await f.locator('#mix-fx').inputValue(),'0')
     assert.equal(await f.locator('#mix-score').inputValue(),'48')
     await track(name)
   }
   await f.evaluate(()=>{units[2].h=Math.floor(units[2].max*.35);paint()})
   await track('last-stand')
   await f.evaluate(()=>{units[2].h=units[2].max;paint();paint()})
   assert.equal(await f.locator('#battle-track').getAttribute('data-track'),'last-stand')
   assert.deepEqual(await p.evaluate(()=>starts.slice(2).map(v=>v[2])),[8.2,14.9,0])
   await f.click('#sound')
   await p.waitForTimeout(450)
   assert.equal(await p.evaluate(()=>power()),0)
   await f.click('#sound')
   await track('last-stand')
   await f.evaluate(()=>finish('escaped'))
   await p.waitForTimeout(1350)
   assert.equal(await p.evaluate(()=>power()),0)
   assert.deepEqual(errors,[])
   console.log('PASS four looping tracks, independent sliders, resume, chapter changes, 35% climax, no restart on heal, master mute, settlement')
 }finally{await b.close()}
})()
