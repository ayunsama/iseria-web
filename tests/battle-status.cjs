const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu']})
 try{
   const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[]
   p.setDefaultTimeout(8000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.context().setOffline(true)
   await p.goto(pathToFileURL(path.resolve(process.argv[2])).href)
   const shot=async n=>{if(process.env.BATTLE_SHOTS)await p.screenshot({path:process.env.BATTLE_SHOTS+'-'+n+'.png'})}
   const drill=async name=>{
     await p.click('#btn-drill')
     await p.locator('#banner-btns').getByText(name,{exact:true}).click()
     const f=await p.locator('iframe').elementHandle().then(h=>h.contentFrame())
     await f.waitForFunction(()=>typeof phase!=='undefined'&&!busy&&phase==='fight')
     return f
   }
   let f=await drill('不屈 · 濒死')
   assert.equal(await f.evaluate(()=>hero.h===3&&ward.standReady),true)
   await f.getByRole('button',{name:'技能',exact:true}).click()
   await f.locator('.folio').filter({hasText:'战神之怒'}).click()
   await f.locator('.dlg-actions .gold').click()
   await f.waitForSelector('.bs-awaken')
   await p.waitForTimeout(330)
   await shot('stand')
   assert.ok(await f.evaluate(()=>hero.h===1&&!hero.dead&&!ward.standReady&&document.querySelector('#u1 .track i').offsetWidth>=3))
   f=await drill('不屈 · 濒死')
   const checks=await f.evaluate(()=>{
     hero.dots={bleed:{value:20,turns:2}}
     ticks();paint()
     const held=hero.h===1&&!hero.dead&&!ward.standReady
     ticks()
     return [held,hero.h,events.filter(v=>v.includes('抵挡致命')).length]
   })
   assert.deepEqual(checks,[true,0,1])
   assert.equal(await f.evaluate(()=>{
     hero.dead=false;hero.h=20;ward=protection({revive:1,revivePct:30})
     BattleRules.receive(hero,30,null,false,'true');paint()
     return hero.h===94&&document.querySelector('.bs-awaken:last-child')?.textContent.includes('94 HP')
   }),true)
   f=await drill('25% · 双王')
   await f.evaluate(()=>{rate=70;skills();cast(101)})
   await f.waitForFunction(()=>round>=2&&!busy)
   await f.waitForFunction(()=>[...document.querySelectorAll('.figure img')].every(x=>x.complete&&x.naturalWidth>0))
   assert.equal(await f.evaluate(()=>new Set([...document.querySelectorAll('.figure img')].map(x=>x.src)).size),5)
   await p.waitForTimeout(200)
   await shot('kings')
   await f.locator('#u2 .bs-strip').click()
   assert.match(await f.locator('#bs-panel').innerText(),/流血/)
   await shot('statuses')
   await f.locator('.dlg-close').click()
   for(const width of [1280,960,390,360]){
     await p.setViewportSize({width,height:844})
     await p.waitForTimeout(150)
     const fits=await f.evaluate(()=>{
       const party=document.querySelector('.party-list')
       return [party.scrollHeight<=party.clientHeight+1,[...document.querySelectorAll('.bs-strip')].every(s=>s.scrollWidth<=s.clientWidth+1)]
     })
     console.log(width,fits)
     assert.deepEqual(fits,[true,true])
   }
   await p.setViewportSize({width:390,height:844})
   await p.waitForTimeout(250)
   await shot('kings-mobile')
   await f.locator('#u1 .bs-strip').click()
   assert.match(await f.locator('#bs-panel').innerText(),/防御/)
   await f.locator('.dlg-close').click()
   const layout=await f.evaluate(()=>[...document.querySelectorAll('.member')].map(x=>[x.id,x.clientHeight,x.scrollHeight,x.querySelector('.bs-strip').clientWidth]))
   console.log(layout)
   assert.ok(layout.every(([,h,sh,w])=>h+1>=sh&&w>0))
   assert.deepEqual(errors,[])
   console.log('PASS lethal reflection, 1 HP visible, DOT holds once, 4 new king images, player and enemy cards, mobile')
 }finally{await b.close()}
})()
