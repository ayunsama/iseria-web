const assert=require('node:assert/strict'),run=require('./battle-audit.cjs')
run(async(p)=>{
 await p.goto('https://test.local/index.html')
 await p.waitForFunction(()=>window.ST?.store?.state.initialized)
 await p.evaluate(()=>{
   VELLUM.closeCreationGate();VELLUM.closeDrawer()
   const st=ST.store,v=ST.initialStatData(),ch=st.activeChat()
   const selected=ISERIA.HEROES[0]
   v.英灵={名称:selected.name,残响之力:100,羁绊值:80,英灵殿:{}}
   v.主角.init=35
   v.主角.基础状态.HP={当前:30,最大:100}
   v.同伴={}
   v.主角.资产与能力.物品栏={圣水:{数量:2,面板效果:{恢复HP:15}}}
   const content='⚔️战斗轮 环境:[遗迹] 轮次:1\n<enemy_data>\n[名称｜魔狼]\n[HP｜42／42]\n[防御值|10]\n</enemy_data>'
   ch.variables=v;ch.messages=[{id:'before',role:'assistant',content:'出发',variablesAfter:structuredClone(v)},{id:'live',role:'assistant',content,variablesAfter:structuredClone(v)}]
   st.openModal('linkTest')
 })
 await p.waitForSelector('iframe.evstage')
 const f=await p.locator('iframe.evstage').elementHandle().then(h=>h.contentFrame())
 await f.waitForFunction(()=>window.echoReady?.())
 const activate=kind=>p.evaluate(kind=>HERO_HALL_UI.triggerCombatEcho(kind),kind)
 await f.evaluate(()=>fieldParty.itemMenu())
 assert.equal(await activate('resonate'),false)
 await f.evaluate(()=>fieldParty.useConsumable(0))
 assert.equal(await activate('resonate'),true)
 assert.equal(await f.evaluate(()=>hero.h),60)
 assert.deepEqual(await p.evaluate(()=>[HERO_HALL_UI.getActiveHero().resonance,ST.store.activeChat().variables.英灵.残响之力]),[80,100])
 await p.locator('.battle-bar [data-echo="ultimate"]').click()
 await f.waitForFunction(()=>phase==='result')
 assert.equal(await activate('resonate'),false)
 await f.getByText(/返回正文/).click()
 await p.waitForFunction(()=>ST.store.activeChat().messages.at(-1)?.battleReport)
 const result=await p.evaluate(async()=>{
   const st=ST.store,c=st.activeChat()
   function data(){const v=st.activeChat().variables;return [v.英灵.残响之力,v.英灵.羁绊值,v.主角.资产与能力.物品栏.圣水.数量,v.主角.基础状态.HP.当前,!!v.英灵.战斗增益]}
   const after=data()
   await st.rollbackTo('before')
   return [after,data()]
 })
 assert.deepEqual(result,[[20,87,1,60,false],[100,80,2,30,false]])
 console.log('PASS echo, item, late commit, rollback, full-width data')
})
