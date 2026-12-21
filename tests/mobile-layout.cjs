const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),dir=path.resolve(process.cwd(),'adventure');
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
 });
 await p.addInitScript(()=>{Math.random=()=>0.55})
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:20000});
p.setDefaultTimeout(6000)
const f=p.frameLocator('#creation-iframe')
await f.locator('#iz-workbench').waitFor()
const fr=await p.locator('#creation-iframe').elementHandle().then(e=>e.contentFrame())
const sizes=[[320,640],[360,740],[390,844],[430,932],[844,390],[768,1024],[1280,850]]
async function resize(width,height){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
async function shot(id){
 if(process.env.MOBILE_SHOTS){
   await p.waitForTimeout(200)
   await p.screenshot({path:path.join(process.env.MOBILE_SHOTS,'mobile-'+id+'.png')})
 }
}
for(const [width,height] of sizes){
 await resize(width,height)
 const small=width<=1024
 assert.equal(await p.locator('#gate-more').isVisible(),small)
 if(small){
   await p.locator('#gate-more summary').tap()
   await p.locator('#gate-quick-test').click({trial:true})
   await p.locator('#gate-more summary').tap()
 }
 await p.locator('#gate-api').tap()
 await p.locator('#st-api-form').waitFor()
 assert(await p.locator('#modal-body').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
 await p.locator('#modal-close').tap()
 if(small){
   for(let i=0;i<8;i++){
     await f.locator('.izwb-step').nth(i).tap()
     assert(await fr.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
     assert(await fr.evaluate(()=>document.querySelector('.izwb-active-panel').scrollWidth<=document.querySelector('.izwb-active-panel').clientWidth+2),'panel '+i+' at '+width)
     if(i===2){
       if(width===390)await shot('jobs')
       await f.locator('.iz-job-art-card').nth(1).tap()
       await f.locator('#iz-job-detail [aria-label="关闭"]').tap()
       await fr.evaluate(()=>scrollTo(0,700))
       assert(await fr.evaluate(()=>document.querySelector('.izwb-rail').getBoundingClientRect().top>=-1))
     }
   }
   await f.locator('.izwb-step').first().tap()
   if(width===390)await shot('creation')
 }
 console.log('creation',width)
}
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
for(const [width,height] of sizes){
 await resize(width,height)
 if(width<=1024){
   await p.locator('#hero-float-fab').waitFor()
   const measurements=await p.evaluate(()=>{
     const box=id=>document.getElementById(id).getBoundingClientRect()
     const send=box('story-send'),fab=box('hero-float-fab')
     return [Math.round(box('story-scroll').height),send.right<=fab.left,document.documentElement.scrollWidth<=innerWidth+1,document.elementFromPoint(send.right-5,send.top+16)?.id]
   })
   console.log('story',width,measurements)
   assert(measurements[0]>=150&&measurements[1]&&measurements[2]&&measurements[3]==='story-send')
   if(width===390||width===844)await shot('story-'+width)
   if(width===844){
     await p.locator('#story-input').tap()
     assert(await p.locator('#story-send').isVisible())
     assert(await p.locator('#story-options').isHidden())
     await p.locator('#story-input').blur()
     await p.locator('#story-options').waitFor()
   }
   await p.locator('#hero-float-fab').tap()
   await p.locator('#hero-float-popup').waitFor()
   await p.locator('#hfp-min').tap()
   await p.locator('.bm-btn').nth(1).tap()
   await p.locator('#btn-cp-close').tap()
 }else assert(await p.locator('body > #hero-float-fab').count())
}
assert.deepStrictEqual(errors,[])
}finally{await b.close()}
})()
