const assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),path=require('node:path')
const run=require('./battle-audit.cjs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH})
 const root=path.resolve(__dirname,'../adventure')
 let bag
 try{
  const p=await b.newPage({viewport:{width:1280,height:850}});p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',d=>d.accept())
  await p.route('**/*',r=>{
    const u=new URL(r.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
    return u.host==='test.local'&&file.startsWith(root+path.sep)&&require('fs').existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await p.goto('https://test.local/index.html')
  const f=p.frameLocator('#creation-iframe')
  await f.locator('#iz-workbench').waitFor()
  await f.locator('#cc-name').fill('试铸旅人')
  await f.locator('.izwb-step').nth(4).click()
  await f.locator('#legendary-equip-panel .section-header').click()
  const panel=f.locator('#legendary-equip-panel')
  const shot=async (loc,name)=>{if(process.env.FORGE_SHOTS)await loc.screenshot({path:path.join(process.env.FORGE_SHOTS,name+'.png')})}
  await f.locator('.lf-theme').first().click()
  await shot(panel,'forge-workshop')
  await p.setViewportSize({width:390,height:850})
  await shot(panel,'forge-phone')
  for(const i of [0,1,2,5])await f.locator('.lf-toggle').nth(i).click()
  await f.locator('#leg-slots .lf-pick').nth(5).click()
  await shot(f.locator('.lf-picker'),'forge-phone-picker')
  await f.locator('.lf-picker [aria-label="血契"]').click()
  await p.setViewportSize({width:1280,height:850})
  await f.locator('#leg-slots .lf-pick').nth(5).click()
  await shot(f.locator('.lf-picker'),'forge-picker')
  await f.locator('.lf-picker [aria-label="血契"]').click()
  await f.locator('.lf-tools summary').first().click()
  await f.locator('#leg-direction').fill('晨曦')
  await f.locator('#leg-create').click({trial:true})
  const result=await f.locator('body').evaluate(async body=>{
    const w=body.ownerDocument.defaultView,el=id=>w.document.getElementById(id)
    const calls=[],answers=[]
    w.generateRaw=async o=>{calls.push(o.user_input);return answers.shift()}
    const items=['断钢','银铠','月坠','鸢盾','羽冠','星戒'].map(name=>({name,desc:'黎明前打造的遗物。',affix:name==='银铠'?'不灭':'非法词条',effect:{伤害:999}}))
    el('cc-legendary-gear').value='名称：旧王印'
    el('leg-direction').value='晨曦'

    answers.push('[{"name":"影戒","desc":"每轮叠层+50%"}]','{"items":[{"name":"影戒","desc":"黑金的旧戒。"}]}')
    await w.generateLegendaryWithAI()
    const one=w.LegendForge.snapshot()
    w.LegendForge.restore(one)
    const ring={}
    w.LegendForge.write(ring)
    if(ring.影戒?.装备位!=='戒指'||ring.影戒.传奇词条!=='血契'||!calls[0].includes('斩击爆发')||calls.length!==2)throw Error('slot or retry')
    for(let i=0;i<5;i++)body.querySelectorAll('.lf-toggle')[i].click()
    answers.push('[{"name":"残缺"}]','\x60\x60\x60json\n'+JSON.stringify(items).slice(0,-1)+',]\n\x60\x60\x60')
    await w.generateLegendaryWithAI()
    const cards=body.querySelectorAll('.forge-card').length
    answers.push('{"名称":"新刃","描述":"白铜剑柄。"}')
    await w.generateLegendaryWithAI(0)
    body.querySelector('.forge-card .lf-pick').click()
    body.querySelector('.lf-picker[open] [aria-label="饮血"]').click()
    const snapshot=w.LegendForge.snapshot()
    el('leg-clear').click()
    w.LegendForge.restore(snapshot)
    answers.push('[]','[{"name":"错","desc":"叠层+50%"}]')
    await w.generateLegendaryWithAI()
    return {cards,retained:w.LegendForge.snapshot().pieces.map(p=>p.name),calls:calls.length,clean:!calls.at(-1).includes('新刃')&&!calls.at(-1).includes('旧王印'),manual:el('cc-legendary-gear').value}
  })
  console.log(result,errors)
  assert.deepEqual(result,{cards:6,retained:['新刃','银铠','月坠','鸢盾','羽冠','星戒'],calls:7,clean:true,manual:'名称：旧王印'})
  await shot(f.locator('#leg-result'),'forge-results')
  await f.locator('.forge-card button').first().click({trial:true})
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:850})
    if(width===390){
      await f.locator('.lf-tools summary').first().click()
      await shot(f.locator('#leg-slots'),'forge-mobile')
      assert.ok(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1))
    }
    await f.locator('.forge-card button').last().click({trial:true})
    assert.ok(await f.locator('.forge-card').evaluateAll(cards=>cards.every(card=>{
      const art=card.querySelector('.career-art'),btn=card.querySelector('button')
      return art.getBoundingClientRect().bottom<=card.querySelector('small').getBoundingClientRect().top+1&&btn.scrollWidth<=btn.clientWidth+1
    })))
    assert.ok(await f.locator('#leg-result').evaluate(node=>node.scrollWidth<=node.clientWidth+1))
  }
  await f.locator('.izwb-submit').click()
  await p.waitForFunction(()=>ST.store.activeChat()?.contract)
  await p.reload()
  await p.waitForFunction(()=>window.ST?.store?.state.initialized)
  bag=await p.evaluate(()=>ST.store.activeChat().variables.主角.资产与能力.物品栏)
  console.log(Object.keys(bag),errors)
  assert.ok(bag.旧王印&&bag.新刃.面板效果.攻击力&&bag.银铠.面板效果.防御值)
  assert.equal(bag.银铠.传奇词条,'不灭')
  assert.equal(bag.新刃.传奇词条,'饮血')
  assert.ok(bag.新刃.附加词条.饮血)
  assert.ok(!JSON.stringify(bag).includes('非法词条'))
  assert.ok(!JSON.stringify(bag).includes('999'))
  assert.deepEqual(errors,[])
 }finally{await b.close()}
 await run(async(p,load)=>{
   const frame=await load()
   const outcome=await frame.evaluate(items=>{
     cfg.hero.资产与能力.物品栏=items
     fieldParty.init()
     const initial=hero.def
     fieldParty.gearMenu()
     const choices=document.querySelectorAll('.fp-opt').length
     document.querySelector('.fp-opt').click()
     bonus=true;fieldParty.gearMenu()
     document.querySelectorAll('.fp-opt')[1].click()
     hero.h=10
     BattleRules.strikeFoe(hero,units[2],2,'饮血测试')
     if(hero.h!==12||!Relics.has(hero,'不灭'))throw Error('equipment failed')
     return [choices,weapons[0][0],fieldParty.roll(),hero.def-initial]
   },bag)
   console.log(outcome)
   assert.equal(outcome[0],6)
   assert.equal(outcome[1],'新刃')
   assert.ok(outcome[2]&&outcome[3]===bag.银铠.面板效果.防御值)
 })
})()
