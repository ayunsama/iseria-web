// Deterministic Chrome checks for the actual combat iframe and story bridge.
const run=require('./battle-audit.cjs'),assert=require('node:assert/strict')
run(async(p)=>{
 const shots=process.env.BATTLE_SHOTS
 const shot=async name=>{if(shots){await p.waitForTimeout(250);await p.screenshot({path:shots+'-'+name+'.png'})}}
 const ready=async()=>{
   const f=await p.locator('iframe').elementHandle().then(h=>h.contentFrame())
   await f.waitForFunction(()=>typeof phase!=='undefined'&&!busy&&phase==='fight',null,{timeout:8000})
   return f
 }
 const drill=async name=>{
   await p.click('#btn-drill')
   await p.locator('#banner-btns').getByText(name,{exact:true}).click()
   const f=await ready()
   assert.equal(await f.evaluate(()=>queue[0]),1)
   return f
 }
 await p.goto('https://test.local/legends-vs-omnis.html')
 let f=await drill('反伤与复写')
 await f.getByRole('button',{name:'技能',exact:true}).click()
 await f.waitForFunction(()=>[...document.querySelectorAll('.tray img')].every(e=>e.naturalWidth>0))
 assert.equal(await f.evaluate(()=>new Set([...document.querySelectorAll('.tray img')].map(i=>i.src)).size),8)
 assert.equal(await f.evaluate(async()=>{await Promise.all(BattleSigils.keys.map(key=>{const im=new Image;im.src=BattleSigils.url(key);return im.decode()}));return BattleSigils.keys.length}),44)
 await shot('skills')
 await f.locator('.dlg-close').click()
 const one=await f.evaluate(()=>{
   const b=Omnis.boss,s=Omnis.state,old=hero.h,k=learned[0]
   harm(b,100,'试剑',hero,false,k)
   const ref=old-hero.h
   BattleRules.skill(hero,k,b)
   Tactics.resolve(b)
   const copied=s.copied.has(k.name),pre=b.h,h=hero.h
   harm(b,50,'试剑',hero,false,k)
   const resist=pre-b.h===40&&h-hero.h===14
   round++;const hp=b.h
   BattleRules.skill(hero,k,b)
   const back=hp===b.h&&s.trace.at(-1).kind==='等价倒影'
   Omnis.record(hero,learned[1],[2]);Omnis.record(hero,learned[2],[2])
   Tactics.resolve(b)
   const warned=s.ready===round+1&&!s.used
   round++;Tactics.resolve(b)
   return {ref,copied,resist,back,warned,ult:s.used&&b.mp===250&&s.samples.length===0,seal:!!Omnis.lock(hero,learned[2])}
 })
 console.log('I',one)
 assert.deepEqual(one,{ref:25,copied:true,resist:true,back:true,warned:true,ult:true,seal:true})
 f=await drill('渊术领域')
 await shot('arcane')
 await f.locator('.om-seal').first().click()
 await shot('domain')
 await f.locator('.dlg-close').click()
 const two=await f.evaluate(()=>{
   const b=Omnis.boss,s=Omnis.state
   const a=units[s.mark],k={name:'雷枪',school:'雷',band:'高阶',type:'魔法',fees:[['mp',12]]}
   const fee=Omnis.fees(a,k)[0][1]
   const first=harm(b,100,k.name,a,false,k),second=harm(b,100,'落雷',a,false,{...k,name:'落雷'})
   Tactics.resolve(b)
   const chain=s.chain===round
   nextRound();Tactics.resolve(b)
   const warning=s.ready===3
   nextRound();Tactics.resolve(b)
   const ult=s.used&&s.boost===round+3
   nextRound()
   const chainAt=s.chain
   harm(b,600,'冰',a,false,{...k,school:'冰'})
   Tactics.resolve(b)
   const over=s.overload&&s.chain===chainAt
   harm(b,999,'剑',hero)
   return {fee,first,second,chain,warning,ult,over,noReboot:!s.reboot&&!b.h}
 })
 console.log('II',two)
 assert.deepEqual(two,{fee:60,first:40,second:0,chain:true,warning:true,ult:true,over:true,noReboot:true})
 f=await drill('击破与重启')
 await f.evaluate(()=>{rate=100;skills();cast(100)})
 await f.waitForFunction(()=>!busy&&round===2,null,{timeout:4500})
 assert.deepEqual(await f.evaluate(()=>[phase,Omnis.boss.h,Omnis.state.revived]),['fight',240,true])
 assert.equal(await f.evaluate(()=>{harm(Omnis.boss,999,'二次击破',hero);return Omnis.pending}),false)
 f=await drill('25% · 双王')
 await f.evaluate(()=>{rate=120;skills();cast(100)})
 await f.waitForFunction(()=>round===2&&!busy,null,{timeout:5000})
 await f.evaluate(()=>{rate=1})
 assert.equal(await f.locator('.foe-card').count(),5)
 await shot('summons')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(200)
 assert.ok(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('.om-lane').scrollWidth>innerWidth))
 await f.locator('.om-seal').first().click()
 await shot('summons-mobile')
 await f.locator('.dlg-close').click()
 await f.getByRole('button',{name:'战术',exact:true}).click()
 await f.locator('.om-domain').last().click()
 assert.equal(await f.evaluate(()=>Omnis.active(2)&&!BattleRules.recover(Omnis.boss,50)&&!bonus),true)
 await p.setViewportSize({width:1280,height:850})
 f=await drill('75% · 霸王')
 const three=await f.evaluate(()=>{
   battleSeed=null
   const b=Omnis.boss,s=Omnis.state
   const armor=1-Omnis.rootCount()*.05
   harm(b,Math.round((b.h-80)/armor),'跨线',hero,false,{ranged:true})
   const four=units.filter(u=>u.shade).map(u=>u.max)
   BattleRules.recover(b,1000);Omnis.update();harm(b,Math.round(1000/armor),'再过线',hero)
   const once=units.filter(u=>u.shade).length===4
   nextRound()
   const queued=units.filter(u=>u.shade).every(a=>queue.includes(a.id)&&a.order)
   Tactics.resolve(units.find(u=>u.shade===4))
   const beasts=units.filter(u=>u.shade===5).length
   Tactics.resolve(b)
   const ult=s.used&&s.devour&&hero.buried===2
   const pre=b.h
   harm(units.find(u=>u.shade===1),999,'击破残影',hero)
   const swallowed=b.h-pre
   ally.h=0;ally.dead=true;Omnis.update();nextRound()
   const puppet=units.some(u=>u.shade===6&&u.max===Math.ceil(ally.max/2))
   harm(b,9999,'终结',hero)
   return {four,once,queued,beasts,ult,swallowed,puppet,cleared:!enemies().length}
 })
 console.log('III',three)
 assert.deepEqual(three,{four:[520,380,280,340],once:true,queued:true,beasts:2,ult:true,swallowed:260,puppet:true,cleared:true})
 // Host integration. Never touch the player's save or credentials.
 await p.goto('https://test.local/fixture')
 await p.evaluate(()=>{
   const v={主角:{init:40,基础状态:{HP:{当前:313,最大:313}}},敌人:{魔王奥姆尼斯:{阶段:2}}}
   window.ch={id:'fixture',variables:v,messages:[{id:'battle',role:'assistant'}]}
   window.ST={store:{activeChat:()=>ch,commitBattle:(_,next)=>{ch.variables=next;ch.commits=(ch.commits||0)+1;return true}}}
   window.Expedition={encounter:()=>({body:'⚔ 战斗轮\n<enemy_data>\n[名称|魔王·奥姆尼斯]\n[HP|480/480]\n[防御值|20]\n</enemy_data>'})}
   ISERIA_BATTLE.mount(root)
 })
 f=await ready()
 assert.equal(await f.locator('.om-seal').count(),3)
 await f.evaluate(()=>{
   const b=Omnis.boss
   harm(b,999,'试剑',hero);nextRound()
   harm(b,999,'终结',hero);finish('victory');back();back()
 })
 assert.deepEqual(await p.evaluate(()=>[ch.commits,ch.variables.敌人.魔王奥姆尼斯.阶段,ch.variables.$flags.战斗结果.魔王机制.revived]),[1,3,true])
 console.log('PASS 44 SVGs, all three ultimates, reflections, warding, fees, reboot, summoning, actual initiative, mobile, domain order and story writeback')
})
