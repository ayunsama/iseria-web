// Replay actual button actions in the offline build. No edits to health, rolls,
// initiative, cooldowns, teams or conditions. Only shorten animation delays.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu']})
 try{
   const p=await browser.newPage({viewport:{width:1280,height:850}})
   const errors=[]
   p.setDefaultTimeout(7000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.context().setOffline(true)
   await p.goto(pathToFileURL(path.resolve(process.argv[2])).href)
   async function rehearse(name,actions){
     await p.click('#btn-drill')
     await p.locator('#banner-btns').getByText(name,{exact:true}).click()
     const f=await p.locator('iframe').elementHandle().then(h=>h.contentFrame())
     await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy)
     await f.evaluate(()=>{rate=90})
     const turn=async move=>{
       if(move==='防御'){
         await f.getByRole('button',{name:'防御',exact:true}).click()
         await f.getByRole('button',{name:'确认防御',exact:true}).click()
       }else{
         await f.getByRole('button',{name:'技能',exact:true}).click()
         await f.locator('.folio').filter({hasText:move}).click()
         await f.locator('.dlg-actions .gold').click()
       }
       await f.waitForFunction(()=>phase==='result'||!busy)
     }
     for(const move of actions){
       await turn(move)
       if(await f.evaluate(()=>phase==='result'||Omnis.state.used))break
     }
     const r=await f.evaluate(()=>Omnis.report())
     console.log(name,r.released,r.events.filter(e=>['召唤','奥义','领域重启','复写','等价倒影'].includes(e.kind)))
     return r
   }
   const moves=['战神之怒','帝国剑术','战意汲取','防御','防御','防御']
   const one=await rehearse('反伤与复写',moves)
   assert.ok(one.released)
   const two=await rehearse('渊术领域',['防御','防御','防御','防御'])
   assert.ok(two.released)
   const three=await rehearse('10% · 归葬',['防御','防御','防御'])
   assert.ok(three.released&&three.waves===3)
   const replay=await rehearse('反伤与复写',moves)
   assert.deepEqual(replay.events,one.events)
   assert.deepEqual(errors,[])
   console.log('PASS real offline actions, all three ultimate releases and exact trace replay')
 }finally{await browser.close()}
})()
