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
await p.evaluate(async()=>{
 VELLUM.closeCreationGate();VELLUM.closeDrawer()
 const st=ST.store,c=st.activeChat(),v=ST.initialStatData()
 Object.assign(v.世界,{当前地点:'河畔酒馆',天气:'小雨',时间:'黄昏'})
 Object.assign(v.主角.基础信息,{姓名:'洛恩',性别:'男'})
 v.主角.基础状态.总等级=7
 v.主角.基础状态.HP={当前:36,最大:52}
 v.主角.资产与能力.物品栏={}
 v.同伴={'黛芙妮':{好感度:29}}
 const after=structuredClone(v)
 after.主角.资产与能力.物品栏={'旧港钥匙':{数量:1}}
 after.同伴.黛芙妮.好感度=32
 after.主角.基础状态.HP.当前=40
 after.主角.任务={'雾中来信':{目标:'寻找钟楼守夜人',状态:'进行中'}}
 const body='木门在你身后合上。有人用手遮住了桌上的蜡烛，门缝里透进来的灯光，恰好落在一把铜钥匙上。\n\n<黛芙妮|低声>你看钥匙上的刻痕。和钟楼的锁眼一样，对不对？</黛芙妮>\n\n钥匙还带着体温。楼上传来一声轻响，接着有水滴落在你的肩头。'
 c.name='洛恩 · 雾港来信'
 c.variables=after;c.messages=[{id:'a',role:'user',content:'接过钥匙，仔细查看。',variablesAfter:v},{id:'b',role:'assistant',content:body,parsed:{maintext:body,options:['问起钥匙的来历','上楼查看','前往钟楼']},variablesAfter:after}]
 ST.noteRequestSize(c.id,[{content:'a'.repeat(19602)}])
 await ST.saveChat(c);st.openModal('test')
})
await p.waitForSelector('.turn-receipt')
assert.equal(await p.locator('[data-turn-tab]').count(),4)
assert(!await p.locator('[data-dir-edit]').first().isVisible())
for(const width of [1366,390]){
 await p.setViewportSize({width,height:850})
 await p.waitForTimeout(450)
 await p.screenshot({path:'/tmp/journey'+width+'.jpg'})
 await p.click('#story-more summary');await p.screenshot({path:'/tmp/menu'+width+'.jpg'});await p.click('#toggle-edit')
 assert(await p.locator('[data-dir-edit]').first().isVisible())
 await p.click('#story-more summary');await p.click('#toggle-edit')
 await p.click('#story-saves')
 if(width===1366)await p.click('#save-slot')
 await p.waitForSelector('[data-sw-chat]')
 assert((await p.locator('.journey-slot').first().innerText()).includes('河畔酒馆'))
 await p.screenshot({path:'/tmp/slots'+width+'.jpg'})
 await p.click('[data-stab=preset]')
 await p.locator('#st-preset-form details').filter({hasText:'附加提示词'}).locator('summary').first().click()
 const file=p.getByLabel('读取小猫之神预设')
 await file.setInputFiles(process.env.MEOW_FILE||{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({prompts:[{name:'召唤术',content:'|小猫之神|测试'}]}))})
 await p.waitForFunction(()=>document.querySelector('[name=extraPrompt]').value.includes('|小猫之神|'),null,{timeout:3000})
 await p.click('#st-preset-form button[type=submit]')
 await p.waitForFunction(()=>ST.store.state.settings.presetProfile?.extraPrompt?.includes('|小猫之神|'),null,{timeout:3000})
 await p.selectOption('[name=single_mode]',{label:'防抢话'})
 assert((await p.locator('#preset-info').innerText()).includes('冲突'))
 await p.screenshot({path:'/tmp/pref'+width+'.jpg'})
 await p.click('#restore-preset')
 await p.waitForFunction(()=>document.querySelector('[name=single_mode]').selectedIndex===0&&!ST.store.state.settings.presetProfile?.extraPrompt)
 await p.click('#modal-close')
 console.log('layout',width,await p.evaluate(()=>document.body.scrollWidth))
}
await p.click('[data-turn-tab=ability]')
await p.waitForSelector('#cp-body [data-sbtab=ability].btn-wax')
await p.evaluate(()=>VELLUM.closeDrawer())
await p.evaluate(()=>{
 const s=ST.store.state.streamState
 s.isStreaming=true;s.maintext='第一段。\n'.repeat(170);ST.store.openModal('step')
})
await p.waitForSelector('#live-floor')
await p.evaluate(()=>document.getElementById('story-scroll').scrollTop=270)
await p.waitForSelector('#story-latest')
const top=await p.evaluate(()=>document.getElementById('story-scroll').scrollTop)
await p.evaluate(()=>{ST.store.state.streamState.maintext+='追加'.repeat(350);ST.store.openModal('step')})
await p.waitForTimeout(150)
assert(Math.abs(await p.evaluate(()=>document.getElementById('story-scroll').scrollTop)-top)<2)
await p.screenshot({path:'/tmp/reading-paused.jpg'})
await p.click('#story-latest')
assert(await p.evaluate(()=>{const s=document.getElementById('story-scroll');return s.scrollHeight-s.clientHeight-s.scrollTop<2}))
await p.evaluate(()=>{ST.store.state.streamState.isStreaming=false;ST.store.openModal('done')})
await p.click('#story-saves')
await p.click('[data-sw-chat]')
await p.waitForSelector('#modal-mask',{state:'hidden'})
assert(await p.evaluate(()=>ST.store.activeChat().name.startsWith('手动')))
assert(await p.evaluate(()=>{
 const change=ST.journeyUI.settlement;
 const c=ST.store.activeChat(),before=c.messages[0].variablesAfter,after=c.messages[1].variablesAfter;
 return !change(before,before)&&!change(null,after)&&change(before,after).includes("旧港钥匙")&&change(after,before).includes("-3");
}))
assert.deepEqual(errors,[])
console.log('PASS journey UI')
}finally{await b.close()}})()
