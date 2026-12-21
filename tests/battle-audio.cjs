// Inspect actual samples at the last connection to the browser's speaker output.
// Tap only this game's Web Audio graph. No microphone, desktop recording or audio permissions.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const demo=pathToFileURL(path.resolve(process.argv[2]||'iseria-battle.html')).href
function observe(){
 Math.random=()=>.55
 if(window!==top)return
 let peak=0,rms=0,meter,buf
 window.readMix=()=>{
   const result={peak:+peak.toFixed(4),rms:+rms.toFixed(4)}
   peak=rms=0
   return result
 }
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...ports){
   const result=connect.call(this,dest,...ports)
   if(dest===this.context.destination){
     meter=this.context.createAnalyser()
     meter.fftSize=4096
     buf=new Float32Array(meter.fftSize)
     connect.call(this,meter)
   }
   return result
 }
 setInterval(()=>{
   if(!meter)return
   meter.getFloatTimeDomainData(buf)
   let power=0
   for(const v of buf){power+=v*v;peak=Math.max(peak,Math.abs(v))}
   rms=Math.max(rms,Math.sqrt(power/buf.length))
 },20)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--autoplay-policy=document-user-activation-required','--disable-gpu']})
 try{
   const p=await browser.newPage({viewport:{width:1280,height:850}}),errors=[]
   p.setDefaultTimeout(10000)
   p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
   await p.context().setOffline(true)
   // Isolate impacts from music so a sustained score can never pass a failed effect.
   await p.addInitScript(()=>{if(window===top)try{localStorage.setItem('iseria.battle.sound.score','0')}catch{}})
   await p.addInitScript(observe)
   await p.goto(demo)
   const ready=async()=>{
     const f=await p.locator('#battle-frame').elementHandle().then(h=>h.contentFrame())
     await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy)
     return f
   }
   const read=()=>p.evaluate(()=>readMix())
   async function measure(label,fn,expectSound=true){
     await read()
     await fn()
     await p.waitForTimeout(375)
     const {peak,rms}=await read()
     console.log(label,{peak,rms})
     if(expectSound)assert.ok(peak>.04&&peak<1&&rms>.008,label)
     else assert.equal(peak,0,label)
   }
   const status=async(text)=>f.waitForFunction(t=>$('sound').textContent===t,text)
   let f=await ready()
   await status('开启声音')
   assert.equal(await p.evaluate(()=>__iseriaBattleSound.context),null)
   await measure('first gesture',async()=>{
     await f.getByRole('button',{name:'攻击',exact:true}).click()
     await p.waitForFunction(()=>!!__iseriaBattleSound.bank)
   })
   await status('声音 开')
   await p.waitForTimeout(350)
   await measure('normal strike',()=>f.getByRole('button',{name:'确认普攻'}).click())
   await p.evaluate(()=>{window.firstCtx=__iseriaBattleSound.context})
   await p.click('[data-phase="2"]')
   f=await ready()
   await status('声音 开')
   assert.ok(await p.evaluate(()=>firstCtx===__iseriaBattleSound.context))
   await f.getByRole('button',{name:'技能',exact:true}).click()
   await f.locator('.folio').filter({hasText:'斩舰极光'}).click()
   await p.waitForTimeout(600)
   await measure('ultimate',()=>f.getByRole('button',{name:'确认施放'}).click())
   await f.click('#sound')
   await status('声音 关')
   await p.waitForTimeout(240)
   await measure('mute during combat',()=>f.evaluate(()=>BattleScene.voice('clock')),false)
   await p.click('#btn-heal')
   f=await ready()
   await status('声音 关')
   await measure('muted reset',()=>f.click('#fast'),false)
   await p.reload()
   f=await ready()
   await status('声音 关')
   assert.equal(await p.evaluate(()=>__iseriaBattleSound.context),null)
   await measure('manual re-enable',()=>f.click('#sound'))
   await status('声音 开')
   await p.waitForTimeout(380)
   await measure('miss',()=>f.evaluate(()=>BattleScene.hit(1,[{id:2,hit:false,txt:'闪避',info:{move:'普攻'}}],{name:'普攻'})))
   for(const name of ['shield_hex','break_shatter','fire_burst','ice_shatter','lightning_strike','poison_mire','void_abyss','heart','clock']){
     await measure(name,()=>f.evaluate(k=>BattleScene.voice(k),name))
     await p.waitForTimeout(name==='void_abyss'?1450:1200)
   }
   await f.click('#sound')
   await p.waitForTimeout(280)
   await measure('muted clock tail',()=>f.click('#fast'),false)
   await f.click('#sound')
   await p.evaluate(async()=>{
     const ctx=__iseriaBattleSound.context
     await ctx.suspend()
     ctx.resume=()=>Promise.reject(new Error('test suspension'))
   })
   await status('开启声音')
   await f.click('#sound')
   await status('重试声音')
   await p.evaluate(()=>{delete __iseriaBattleSound.context.resume})
   await measure('retry',()=>f.click('#sound'))
   await status('声音 开')
   await p.reload()
   f=await ready()
   await status('开启声音')
   await measure('keyboard',()=>p.keyboard.press('a'))
   await status('声音 开')
   await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage')}})})
   await p.reload()
   f=await ready()
   await measure('outer gesture',()=>p.click('#btn-awake'))
   await status('声音 开')
   await f.click('#sound')
   await p.click('[data-phase="3"]')
   f=await ready()
   await status('声音 关')
   assert.deepEqual(errors,[])
   console.log('PASS offline output, recovery, phase reuse, mute, reload and denied storage')
 }finally{await browser.close()}
})()
