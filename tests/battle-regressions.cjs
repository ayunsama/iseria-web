const run=require('./battle-audit.cjs'),assert=require('node:assert/strict')
run(async(p,load)=>{
 const results={}
 const check=async(frame,fn)=>Object.assign(results,await frame.evaluate(fn))
 const encounter=await load()
 await check(p,()=>{
   const desc='生命归零时恢复50%生命'
   return {standFromSave:[desc,{类型:'权能',描述:desc}].every(value=>{
     const [s]=EncounterView.skills({资产与能力:{权能:{'勇者权能·不屈':value}}})
     return s.passive&&!s.invalid&&s.atoms.length===1&&s.atoms[0].type==='last_stand'
   })}
 })
 await check(encounter,()=>{
   const a=ally,b=units[2]
   const k={name:'回春',type:'神术',target:'友方单体',fees:[],atoms:[{type:'regen',turns:2,value:10}]}
   a.skills=[k];a.strategy='优先治疗';hero.h=0
   const care=fieldParty.plan(a)
   hero.h=60
   const noFalseHeal=!(care.s===k&&care.u===hero)
   const w=protection({last_stand:1,reflect:50})
   ward=w;hero.h=3
   const hp=b.h
   BattleRules.receive(hero,10,b)
   const reflection=hero.h===1&&hp-b.h===1
   hero.h=60
   const u=units[3]
   u.h=0;u.dead=true
   b.h=1;b.weak=0
   const cd={name:'测试',type:'战技',fees:[],atoms:[{type:'damage',value:1}]}
   const down=activeCompanions()[1]
   down.h=0;down.dead=false
   a.h=a.max
   const revive={...k,name:'急救',atoms:[{type:'heal',value:15}]}
   a.skills=[k,revive]
   const pick=fieldParty.plan(a)
   const preferRescue=pick.s===revive&&pick.u===down
   a.skills=[cd];a.buried=2;a.strategy='均衡';Tactics.state.assist=0
   Tactics.assist(hero,b)
   const buriedCantAssist=b.h===1
   return {noFalseHeal,preferRescue,reflection,buriedCantAssist}
 })
 await p.goto('https://test.local/legends-vs-omnis.html')
 const drill=async name=>{
   await p.click('#btn-drill')
   await p.locator('#banner-btns').getByText(name,{exact:true}).click()
   const f=await p.locator('iframe').elementHandle().then(h=>h.contentFrame())
   await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy)
   await f.evaluate(()=>{battleSeed=null})
   return f
 }
 await check(await drill('渊术领域'),()=>{
   const a=units[Omnis.state.mark],b=Omnis.boss
   const k={name:'雷雨',type:'魔法',school:'雷',band:'高',fees:[['mp',12]],cost:'MP 12',atoms:[{type:'damage',value:20}]}
   BattleRules.skill(a,k,b)
   const netPrice=lastImpact.includes('MP 60')
   const dot={...k,name:'霜蚀',school:'霜',atoms:[{type:'poison',turns:2,value:20}]}
   BattleRules.skill(a,dot,b)
   const firstDot=Omnis.immune(dot)&&b.dots?.poison?.value===8
   b.dots={}
   BattleRules.skill(a,dot,b)
   const noReapply=!b.dots.poison
   const noGhost=Omnis.state.hits===3
   const enemy=unit(units.length,'杂兵',80,10,1,'foe')
   Object.assign(enemy,{moveIdx:0});units.push(enemy)
   a.skills=[k];a.strategy='集火';target=enemy.id
   const otherFoe=fieldParty.plan(a).s===k
   b.h=1;harm(b,100,'击破',hero)
   const pending=Omnis.pending
   nextRound()
   const reboot=pending&&b.h===Math.ceil(b.max/2)&&!Omnis.pending
   return {netPrice,firstDot,noReapply,noGhost,otherFoe,reboot}
 })
 await check(await drill('25% · 双王'),()=>{
   const b=Omnis.boss
   const u=units.find(x=>x.shade===1)
   u.dots={poison:{value:10,turns:2}}
   harm(b,60,'召唤',hero,false,{ranged:true})
   const gate=units.find(x=>x.shade===4)
   const hp=gate.h
   Tactics.impact(hero,u,{name:'深渊具象',skill:true})
   const crystal=gate.h===hp
   const noEscape=!legal(4)
   const normal=units.find(x=>x.shade===3)
   const split=normal.h===normal.max-20
   return {crystal,noEscape,split}
 })
 console.table(results)
 assert.deepEqual(Object.keys(results).filter(k=>!results[k]),[])
})
