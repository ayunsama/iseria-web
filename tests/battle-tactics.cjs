const assert=require('node:assert/strict'),run=require('./battle-audit.cjs')
run(async(p,load)=>{
 const f=await load()
 const checks=await f.evaluate(()=>{
   const checks={},s=Tactics.state,b=units[2],a=units[0],m=activeCompanions()[1]
   const locked=b.order.targets[0],t=units[locked],cover=locked===0?hero:a
   for(let k=0;k<5;k++)paint()
   checks.stable=locked===b.order.targets[0]
   const old=t.h,h=cover.h
   Tactics.cover(cover.id,locked)
   Tactics.resolve(b)
   checks.cover=!bonus&&t.h===old&&cover.h<h&&b.h<100
   checks.counter=Math.abs(b.poise-4.7)<.01
   checks.rear=Tactics.melee({row:'rear'})===.5
   bonus=true;Tactics.toggle(1)
   checks.row=hero.row==='rear'
   const enemy=units[3]
   enemy.order.targets=[1];Tactics.guard(hero)
   const hp=hero.h
   Tactics.resolve(enemy)
   checks.parry=hero.h===hp-2&&enemy.h<enemy.max
   b.charging=true;b.startHP=b.h;b.poise=1;b.next=1
   Tactics.impact(hero,b,{name:'破甲斩',head:true,crit:true})
   checks.broken=Tactics.broken(b)&&b.stun&&b.poise===0&&!b.charging&&b.def-ac(b)===6&&queue.at(-1)===2
   checks.assist=events.filter(e=>e.includes('连携追击')).length===1
   const before=b.h
   BattleRules.strikeFoe(hero,b,10,'测试')
   checks.vulnerable=before-b.h===15
   b.dots={burn:{value:5,turns:2}}
   Tactics.impact(a,b,{name:'冰川'})
   checks.thermal=!b.dots.burn&&b.def-ac(b)===10
   b.dots.bleed={value:2,turns:2}
   Tactics.impact(a,b,{name:'重斩'})
   checks.bleed=!b.dots.bleed&&events.some(x=>x.includes('裂创处决'))
   b.dots.poison={value:3,turns:2}
   const prev=enemy.h,health=m.h
   Tactics.impact(a,b,{name:'湮灭'})
   checks.poison=enemy.h===prev-6&&m.h>health
   hero.dots={regen:{value:1,turns:1}}
   const sp=hero.sp
   checks.light=Tactics.radiance(hero,{name:'圣光'})&&hero.sp===sp+3
   hero.cds[learned[0].name]=3;s.hope=50
   Tactics.spend(0)
   checks.gambit=preview().chance===100&&Tactics.crit(16)&&!Tactics.crit(15)&&!hero.cds[learned[0].name]&&s.hope===0
   s.doom=1
   const h0=m.h
   round++;Tactics.onRound()
   checks.doom=s.doom===s.max&&m.h<h0&&!Tactics.empowered()&&Tactics.broken(b)
   round++;Tactics.onRound()
   checks.restored=!Tactics.broken(b)&&b.poise===b.poiseMax
   s.despair=100;round++;Tactics.onRound()
   checks.despair=s.despair===0
   return checks
 })
 console.table(checks)
 assert.deepEqual(Object.keys(checks).filter(k=>!checks[k]),[])
 await p.setViewportSize({width:390,height:844})
 await f.evaluate(()=>{paint();BattleHUD.toggle()})
 // Drive the real input handlers at precise edges of the 200 ms window.
 // Wall-clock sleeps are unreliable when several browser suites run at once.
 const hits=await f.evaluate(async()=>{
   const values=[]
   let time=0
   const now=performance.now
   try{
     performance.now=()=>time
     for(const delta of [459,460,550,660,661]){
       const pending=BattleHUD.ring('测试')
       time+=delta
       if(delta===550)document.activeElement.click()
       else window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',cancelable:true}))
       values.push(await pending)
     }
   }finally{performance.now=now}
   return values
 })
 assert.deepEqual(hits,[false,true,true,true,false])
 assert.equal(await f.evaluate(()=>BattleHUD.ring('超时')),false)
 const layout=await f.evaluate(()=>({
   overflow:document.documentElement.scrollWidth>innerWidth+2,
   cards:[...document.querySelectorAll('.foe-card')].every(el=>el.offsetWidth>0&&el.offsetHeight>0),
   lines:document.querySelectorAll('#threat-lines path').length
 }))
 console.log(layout)
 assert.ok(!layout.overflow&&layout.cards&&layout.lines>0)
})
