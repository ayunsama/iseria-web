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
 await f.waitForURL(/impact\.html/)
 await f.waitForFunction(()=>window.echoReady?.(),null,{polling:100})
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
 await p.waitForSelector('iframe.evstage',{state:'detached'})
 const storyEcho=await p.evaluate(async()=>{
   const st=ST.store,input=document.querySelector('#story-input')
   const snapshot=()=>[st.activeChat().variables.英灵.残响之力,input.value.length,input.readOnly]
   input.value='走'.repeat(500)
   const full=await HERO_HALL_UI.triggerCombatEcho('resonate'),before=snapshot()
   input.value='出发'
   const save=ST.saveChat
   ST.saveChat=async()=>{throw Error('模拟磁盘写满')}
   const failed=await HERO_HALL_UI.triggerCombatEcho('resonate'),after=snapshot()
   ST.saveChat=save
   const results=await Promise.all([HERO_HALL_UI.triggerCombatEcho('resonate'),HERO_HALL_UI.triggerCombatEcho('resonate')])
   const spent=st.activeChat().variables.英灵.残响之力
   const body=input.value
   await HERO_HALL_UI.chargeResonance(15)
   const stored=(await ST.getChats()).find(c=>c.id===st.activeChat().id)
   return [full,before,failed,after,results,spent,body.startsWith('出发，使用【英灵残响】'),stored.variables.英灵.残响之力]
 })
 assert.deepEqual(storyEcho,[false,[100,500,false],false,[100,2,false],[true,false],80,true,95])
 const switched=await p.evaluate(async()=>{
  const st=ST.store,ui=HERO_HALL_UI,[a,b]=ISERIA.HEROES
  const vars=ST.clone(st.activeChat().variables)
  vars.英灵={名称:a.name,残响之力:0,契约度:91,状态:'沉眠',英灵技:{名称:'雷霆',冷却:2}}
  await st.setChatVariables(vars)
  await ui.contractHero(a.name)
  await ui.contractHero(b.name)
  const changed=st.activeChat().variables.英灵.名称===b.name
  await ui.contractHero(a.name)
  const sp=(await ST.getChats()).find(c=>c.id===st.activeChat().id).variables.英灵
  return [changed,sp.名称===a.name,sp.羁绊值,sp.契约度,sp.残响之力,sp.状态,sp.英灵技.冷却]
 })
 assert.deepEqual(switched,[true,true,91,91,0,'沉眠',2])
 console.log('PASS echo, item, late commit, rollback, full-width data, rejected drafts and failed echo saves')
})
