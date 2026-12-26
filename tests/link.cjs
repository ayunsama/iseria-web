const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850}}),dir=path.resolve(__dirname,'../adventure');
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
 });
 await p.addInitScript(()=>{Math.random=()=>0.55})
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:7000});
 await p.evaluate(async()=>{
 VELLUM.closeCreationGate();VELLUM.closeDrawer();
 const st=ST.store;let v=ST.initialStatData();
 v.主角.init=20;v.世界.当前地点='白桦林';v.主角.基础状态.SP={当前:9,最大:12};v.主角.基础状态.HP={当前:30,最大:40};const acquired={'霜刃回响':{来源:'剧情 · 守桥人',vfx:{element:'ice',form:'slash',environment:'snow',color:'#84FAFF',intensity:4},effects:[{type:'damage',value:20},{type:'lifesteal',value:20}],消耗SP:3},绝境之怒:{类型:'被动',trigger:'on_hp_change',condition:{hp_percent_below:30},effects:[{effectType:'stat_amp',value:50},{type:'lifesteal',value:25}]}};
 const ops=Object.entries(acquired).map(([name,value])=>({op:'insert',path:'/主角/资产与能力/角色技能/'+name,value}))
 const previous={variables:v,messages:[{role:'user',content:'向守桥人学习'}]}
 const text='你学会了霜刃回响和绝境之怒。'
 v=ST.settleTurn(previous,previous,{content:text,parsed:{maintext:text,unknown:{UpdateVariable:'<JSONPatch>'+JSON.stringify(ops)+'</JSONPatch>'}}},[]).finalChat.variables
 if(v.主角.资产与能力.角色技能.霜刃回响?.vfx?.element!=='ice')throw Error('skill patch lost vfx '+JSON.stringify(v.主角.资产与能力.角色技能).slice(0,300))
 v.同伴.艾琳={人物ID:'a1',基础状态:{HP:{当前:15,最大:20}},技能:['星芒']};
 const msg='白桦林深处传来了脚步声。\n⚔️战斗轮 环境:[森林] 轮次:1 突袭:[无] 先攻:[主角,魔狼]\n敌人: [魔狼] HP [12/12] 防御[10]\n<enemy_data>\n[名称|魔狼]\n[HP|12/12]\n[防御值|10]\n</enemy_data>';
 const ch=st.activeChat();if(!ch)throw Error('missing chat');
 ch.variables=v;ch.messages=[{id:'intro',role:'assistant',content:'进入森林',variablesAfter:structuredClone(v)},{id:'f1',role:'assistant',content:msg,variablesAfter:structuredClone(v)}];st.openModal('linkTest');
 });
 await p.waitForSelector('iframe.evstage');
 const f=await p.locator('iframe.evstage').elementHandle().then(h=>h.contentFrame());
 await f.waitForURL(/impact\.html/);console.log(p.frames().map(x=>x.url()))
 await f.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&phase==='fight',null,{timeout:6000,polling:100})
 await p.waitForTimeout(750);await p.screenshot({path:"/tmp/field.jpg"})
 await f.getByRole("button",{name:/技能/}).first().click({timeout:2000})
 await p.screenshot({path:'/tmp/new.jpg'})
 assert.match(await f.locator("dialog#dlg[open]").innerText(),/未触发/);assert.deepEqual(await f.evaluate(()=>{const old=hero.h;try{hero.h=10;return [customList()[1].reason,strike(hero,100,20,cfg.skills)]}finally{hero.h=old}}),["生效中",{damage:30,heal:7}])
 await f.locator('.folio').first().click({timeout:2500})
 await f.getByRole('button',{name:/确认施放/}).click({timeout:2500})
 await f.waitForFunction(()=>document.querySelector('main>div>canvas'),null,{timeout:2000})
 assert.equal(await f.evaluate(()=>BattleFX.resolve(learned[0]).form),'slash')
 // Simulate a full device. The player must be able to retry without paying twice.
 await p.evaluate(()=>{window.save=ST.saveChat;ST.saveChat=async()=>{throw Error('quota')}})
 await f.getByText(/返回正文/).click({timeout:5000})
 await p.waitForFunction(()=>ST.store.state.toast?.message.includes('战斗结算未保存'))
 assert.deepStrictEqual(await p.evaluate(()=>{
  ST.saveChat=window.save
  const c=ST.store.activeChat()
  return [c.variables.主角.基础状态.SP.当前,!!c.messages.at(-1).battleReport,c.oncePrompts?.length||0]
 }),[9,false,0])
 await f.getByText(/返回正文/).click({timeout:5000})
 await p.waitForTimeout(650);
 const result=await p.evaluate(async()=>{
 const st=ST.store,c=st.activeChat();
 const report=c.messages.at(-1).battleReport;
 const data=[report?.结果,c.variables.主角.基础状态.SP.当前,c.oncePrompts?.length];
 st.queueOnceSystemPrompt('combat_end_again','战斗结束');
 data.push(c.oncePrompts.length);
 if(!await st.branchFromMessage('f1','战后分支'))throw Error('branch failed')
 const calls=[]
 st.state.settings.api.apiKey='offline-fixture'
 ST.sendStream=async (router,req)=>{
   calls.push(req.messages.filter(m=>m.content.includes('以下为已结算战报数据')).map(m=>m.content))
   req.onChunk('<maintext>狼倒下了，你走出白桦林。</maintext>')
 }
 const next=await st.sendGameMessage('检查战场')
 const after=st.activeChat().oncePrompts.length
 const retry=await st.regenerateLast()
 const follow=await st.sendGameMessage('继续前行')
 window.trace={next,after,retry,follow,counts:calls.map(a=>a.length),used:calls[0]?.[0]?.includes('霜刃回响')}
 await st.rollbackTo('intro');
 return [...data,st.activeChat().oncePrompts.length,st.activeChat().variables.主角.基础状态.SP.当前]});
 console.log(result);assert.deepEqual(result,['胜利',6,1,1,0,9])
 const trace=await p.evaluate(()=>window.trace)
 console.log(trace)
 assert.deepEqual(trace,{next:true,after:0,retry:true,follow:true,counts:[1,1,0],used:true})
 await p.setViewportSize({width:390,height:844})
 const encounter=async (hp,enemyHP=12)=>{
   await p.evaluate(({hp,enemyHP})=>{
     const st=ST.store,c=st.activeChat(),v=c.variables
     v.同伴={离队者:{在队:false,基础状态:{HP:{当前:10,最大:10}}}}
     const h=v.主角;h.init=20
     Object.assign(h.基础状态,{HP:{当前:hp,最大:100},MP:{当前:4,最大:4},信仰之池:{当前:2,最大:6}})
     const hit={type:'damage',value:1}
     h.资产与能力.角色技能={
       死斗:{类型:'规则'},静默圣域:{类型:'规则'},月冕回溯:{类型:'权能'},千星坠落:{类型:'奥义'},
       毒刃:{类型:'战技',消耗SP:2,消耗MP:4,消耗信仰:2,effects:[{effectType:'poison',value:20,turns:2},{type:'bleed',value:1,turns:1}]},
       未知:{effects:[hit]},非法:{消耗SP:0,effects:'{'},欠费:{类型:'神术',消耗信仰:3,effects:[hit]},
       斩杀:{消耗SP:0,effects:[hit,{type:'execute',value:50}]},
       守护:{类型:'被动',effects:[{type:'revive',value:1,value2:30}]}
     }
     if(hp===1)delete h.资产与能力.角色技能.守护
     const content='夜幕降临。\n⚔️战斗轮 环境:[森林] 轮次:1 突袭:[无] 先攻:[主角,魔狼]\n<enemy_data>\n[名称|魔狼]\n[HP|'+enemyHP+'/24]\n[防御值|10]\n[名称|灰狼]\n[HP|12/24]\n[防御值|10]\n</enemy_data>'
     c.messages.push({id:ST.uuid(),role:'assistant',content,variablesAfter:structuredClone(v)})
     st.openModal('linkTest')
   },{hp,enemyHP})
   await p.waitForSelector('iframe.evstage')
   const f=await p.locator('iframe.evstage').elementHandle().then(h=>h.contentFrame())
   await f.waitForURL(/impact\.html/)
   await ready(f)
   await f.evaluate(()=>{rate=8})
   return f
 }
 const ready=f=>f.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&phase==='fight',null,{timeout:10000,polling:100})
 const settle=async(f,outcome)=>{
   await f.getByText(/返回正文/).click({timeout:10000})
   await p.waitForFunction(result=>ST.store.activeChat().messages.at(-1).battleReport?.结果===result,outcome)
 }
 const g=await encounter(100)
 assert.deepEqual(await g.evaluate(()=>[ally.absent,enemies().length,...customList().slice(5,8).map(o=>o.reason)]),[true,2,'消耗未注明','效果未适配','资源不足'])
 const presets=require('../Iseria-Atoms.json').presets
 assert.deepEqual(await g.evaluate(items=>items.map(x=>BattleFX.resolve({name:x.名称,type:x.类型,vfx:x.vfx,atoms:[]})),presets),presets.map(x=>x.vfx))
 assert.equal(await g.evaluate(()=>BattleFX.resolve({name:'霜',type:'魔法',atoms:[],vfx:{color:'url(bad)'}}).element),'ice')
 await g.getByRole('button',{name:'极境'}).click()
 await g.getByRole('button',{name:/死斗/}).evaluate(btn=>{btn.click();btn.click()})
 await ready(g)
 assert.equal(await g.evaluate(()=>law()),3)
 await p.locator('iframe.evstage').screenshot({path:'/tmp/mobile.png'})
 await g.evaluate(()=>{arcMenu();invoke(2)})
 await ready(g)
 assert.equal(await g.evaluate(()=>law()),2)
 await g.evaluate(()=>{arcMenu();invoke(1)})
 await ready(g)
 assert.deepEqual(await g.evaluate(()=>{
   hero.h=1;attack(2,1,'测试',100,1,8,3)
   const first=hero.h
   hero.h=1;attack(2,1,'测试',100,1,8,3)
   return [first,hero.h,ally.absent,ally.h,law()]
 }),[50,30,true,0,-1])
 await g.evaluate(()=>{skills();cast(108)})
 await ready(g)
 assert.equal(await g.evaluate(()=>enemies().length),1)
 await g.evaluate(()=>{skills();cast(104);cast(104)})
 await settle(g,'胜利')
 assert.deepEqual(await p.evaluate(()=>{const b=ST.store.activeChat().variables.主角.基础状态;return [b.SP.当前,b.MP.当前,b.信仰之池.当前]}),[7,0,0])
 const h=await encounter(100)
 await h.evaluate(()=>{arcMenu();invoke(0)})
 await settle(h,'胜利')
 await p.emulateMedia({reducedMotion:'reduce'})
 const escape=await encounter(100)
 assert.equal(await escape.evaluate(()=>typeof window.BattleFX),'undefined')
 await escape.evaluate(()=>{choose(4);act()})
 await settle(escape,'撤退')
 const loss=await encounter(1)
 await loss.evaluate(()=>{choose(0);act()})
 await settle(loss,'战败')
 await p.waitForTimeout(400)
 await p.reload()
 await p.waitForFunction(()=>window.ST?.store?.state.initialized)
 assert.deepEqual(await p.evaluate(()=>{
   const c=ST.store.activeChat()
   return [c.messages.at(-1)?.battleReport?.结果,c.variables.主角.基础状态.HP.当前,document.querySelectorAll('iframe.evstage').length]
 }),['战败',0,0])
 console.log('PASS second battle, rules, rewind, revive, execute, poison, escape, defeat')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})();
