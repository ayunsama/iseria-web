const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850}}),dir=path.resolve(process.cwd(),'adventure');
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
 });
 await p.addInitScript(()=>{Math.random=()=>0.55})
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:20000});
p.setDefaultTimeout(15000)
p.on("dialog",d=>d.accept())
const race=p.frameLocator('#creation-iframe').locator('#cc-race')
await race.waitFor({state:'attached'})
await p.waitForFunction(()=>document.querySelector('#creation-iframe')?.contentDocument?.getElementById('cc-race')?.value,null,{timeout:6500})
assert.equal(await race.inputValue(),'人类')
const count=await p.evaluate(async()=>{
 VELLUM.closeCreationGate(); VELLUM.closeDrawer()
 const st=ST.store,c=st.activeChat()
 console.log(st.state.lorebooks[0].name)
 c.variables.主角.基础信息.种族='未知种族'
 const body='风声拂过。\n<检定结算>\n|角色: 无名者|检定项目: 感知(察觉)|难度DC: 12|\n|掷骰: d20(7) + 感知修正(-1) + 普通位阶(+0) = 6 vs DC12 → 【失败】|判定结果: 失败|效果: 尝试听清磨坊内部及土路远方的动静。|\n</检定结算>\n风声掠过断墙的缺口。'
 c.messages=[{id:'b',role:'assistant',content:body,parsed:{maintext:body}}];st.openModal('test')
 return (await getWorldbook('伊瑟利亚')).filter(e=>e.name.startsWith('英灵/')).length
})
console.log('heroes',count)
assert(count>0)
for(const width of [1280,390]){
 await p.setViewportSize({width,height:820})
 const card=p.locator('.gp-check')
 await card.waitFor()
 assert.equal((await card.innerText()).match(/失败/g)?.length,1)
 assert(await card.evaluate(c=>c.querySelector('.roll-gem').textContent==='7'&&c.querySelector('.roll-score strong').textContent==='6'&&c.scrollWidth<=c.clientWidth))
 await card.screenshot({path:'/tmp/check'+width+'.png'})
}
await p.evaluate(()=>VELLUM.openPane('status',true))
await p.waitForSelector('.faith-shrine-card .fs-bg')
assert((await p.locator('.faith-shrine-card').first().innerText()).includes('血脉未明'))
assert(await p.locator('.sb-trait img').evaluateAll(imgs=>imgs.length===2&&imgs.every(i=>i.naturalWidth)))
await p.click('[data-sbtab=divine]')
await p.waitForSelector('.sb-faith')
assert((await p.locator('.sb-faith').innerText()).includes('尚未开启'))
await p.evaluate(()=>{
 const pc=ST.store.activeChat().variables.主角
 pc.基础信息.信仰='圣光神·索利昂'
 pc.基础状态.信仰之池={当前:6,最大:16}
 pc.资产与能力.神术栏={'治愈之光':{等级:1,消耗信仰:4},'圣光壁障':{等级:2}}
})
for(const width of [390,1280]){
 await p.setViewportSize({width,height:850})
 await p.click('[data-sbtab=status]')
 await p.waitForTimeout(350)
 await p.locator('.sb-trait').first().locator('..').screenshot({path:'/tmp/traits'+width+'.png'})
 await p.click('[data-sbtab=divine]')
 const pane=p.locator('.sb-faith')
 if(width===390){
   await pane.locator('button[data-prayer*="净化"]').click()
   assert((await p.inputValue('#story-input')).includes('净化'))
   await p.fill('#story-input','')
   await p.evaluate(()=>VELLUM.openPane('status',true))
   await p.click('[data-sbtab=divine]')
   await p.locator('button[data-prayer*="静心祈祷"]').click()
   assert((await p.inputValue('#story-input')).includes('祈祷'))
   await p.fill('#story-input','')
   await p.evaluate(()=>VELLUM.openPane('status',true))
   await p.click('[data-sbtab=divine]')
 }else await pane.screenshot({path:'/tmp/faith'+width+'.png'})
 assert((await pane.innerText()).includes('净化'))
 assert.equal(await pane.locator('button:disabled').count(),1)
 assert(await pane.evaluate(n=>n.scrollWidth<=n.clientWidth))
}
await p.click('button[data-prayer*="治愈之光"]')
assert((await p.inputValue('#story-input')).includes('治愈之光'))
assert.equal(await p.evaluate(()=>ST.store.activeChat().variables.主角.基础状态.信仰之池.当前),6)
await p.evaluate(()=>{VELLUM.closeDrawer();VELLUM.openPane('hero',true)})
await p.waitForSelector('.hero-card',{timeout:5500})
console.log('cards',await p.locator('.hero-card').count())
assert.deepEqual(errors,[])
}finally{await b.close()}})()
