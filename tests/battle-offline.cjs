const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('url')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu']})
 try{
   const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[]
   p.setDefaultTimeout(6500)
   p.on('pageerror',e=>{console.log(e.message.slice(0,160));errors.push(e.message.slice(0,120))})
   p.on('requestfailed',r=>errors.push(r.url().slice(0,95)))
   await p.context().setOffline(true)
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||'iseria-battle.html')).href)
   const ready=async()=>{
     const f=await p.locator('#battle-frame').elementHandle().then(h=>h.contentFrame())
     await f.waitForFunction(()=>typeof phase!=='undefined'&&!busy&&phase==='fight')
     await f.waitForFunction(()=>Array.from(document.images).every(img=>img.naturalWidth>0))
     return f
   }
   const checkOpening=async(f,expected)=>{
     const [opening,current,stacks]=await f.evaluate(()=>[units[2].startMax,units[2].max,units[2].strips||0])
     assert.equal(opening,expected)
     for(let i=0;i<stacks;i++)expected-=Math.floor(expected/5)
     assert.equal(current,expected)
   }
   const f=await ready()
   await f.getByRole('button',{name:'战术',exact:true}).click()
   await f.locator('.dlg-close').click()
   await f.getByRole('button',{name:'装备',exact:true}).click()
   await f.waitForFunction(()=>Array.from(document.images).every(img=>img.naturalWidth>0))
   await f.locator('.dlg-close').click()
   await f.getByRole('button',{name:'攻击',exact:true}).click()
   await f.getByRole('button',{name:'确认普攻'}).click()
   await f.waitForSelector('.vfx-film',{state:'attached'})
   await p.click('#btn-challenge')
   const g=await ready()
   await checkOpening(g,1350)
   await p.click('[data-phase="3"]')
   const h=await ready()
   await checkOpening(h,3000)
   await p.waitForTimeout(140)
   if(process.env.BATTLE_SHOTS){
     await p.screenshot({path:process.env.BATTLE_SHOTS+'-preview.png'})
     await p.setViewportSize({width:390,height:844})
     await p.waitForTimeout(350)
     assert.ok(await h.evaluate(()=>document.getElementById('title').getBoundingClientRect().right<=document.querySelector('header nav').getBoundingClientRect().left))
     assert.ok(await h.evaluate(()=>document.querySelector('.figure').getBoundingClientRect().height>120))
     await p.screenshot({path:process.env.BATTLE_SHOTS+'-mobile.png'})
   }
   assert.deepEqual(errors,[])
   console.log('PASS offline file, images, tactics, gear, attack VFX, hard mode and third phase')
 }finally{await b.close()}
})()
