const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850}}),dir=path.resolve(__dirname,'../adventure');
 p.on('pageerror',e=>console.error(e.stack));
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
 });
 await p.addInitScript(()=>{Math.random=()=>0.55})
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:7000});
 await p.evaluate(async()=>{
 VELLUM.closeCreationGate();VELLUM.closeDrawer();
 const st=ST.store,v=ST.initialStatData();
 v.世界.当前地点='白桦林';v.主角.基础状态.SP={当前:9,最大:12};v.主角.基础状态.HP={当前:30,最大:40};v.主角.资产与能力.角色技能={'霜刃回响':{来源:'剧情 · 守桥人',effects:[{type:'damage',value:20},{type:'lifesteal',value:20}],消耗SP:3},绝境之怒:{类型:'被动',trigger:'on_hp_change',condition:{hp_percent_below:30},effects:[{effectType:'stat_amp',value:50},{type:'lifesteal',value:25}]}};
 v.同伴.艾琳={人物ID:'a1',基础状态:{HP:{当前:15,最大:20}},技能:['星芒']};
 const msg='白桦林深处传来了脚步声。\n⚔️战斗轮 环境:[森林] 轮次:1 突袭:[无] 先攻:[主角,魔狼]\n敌人: [魔狼] HP [12/12] 防御[10]\n<enemy_data>\n[名称|魔狼]\n[HP|12/12]\n[防御值|10]\n</enemy_data>';
 const ch=st.activeChat();if(!ch)throw Error('missing chat');
 ch.variables=v;ch.messages=[{id:'intro',role:'assistant',content:'进入森林',variablesAfter:structuredClone(v)},{id:'f1',role:'assistant',content:msg,variablesAfter:structuredClone(v)}];st.openModal('linkTest');
 });
 await p.waitForTimeout(500);
 const f=p.frames()[1];console.log(p.frames().map(x=>x.url()))
 await f.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&phase==='fight',null,{timeout:4000})
 await p.waitForTimeout(750);await p.screenshot({path:"/tmp/field.jpg"})
 await f.getByRole("button",{name:/技能/}).first().click({timeout:2000})
 await p.screenshot({path:'/tmp/new.jpg'})
 assert.match(await f.locator("dialog").innerText(),/未触发/);assert.deepEqual(await f.evaluate(()=>{const old=hero.h;try{hero.h=10;return [customList()[1].reason,strike(hero,100,20,cfg.skills)]}finally{hero.h=old}}),["生效中",{damage:30,heal:7}])
 await f.locator('.folio').first().click({timeout:2500})
 await f.getByText('确认施放').click({timeout:2500})
 await f.getByText(/返回正文/).click({timeout:5000})
 await p.waitForTimeout(650);
 const result=await p.evaluate(async()=>{
 const st=ST.store,c=st.activeChat();
 const report=c.messages.at(-1).battleReport;
 const data=[report?.结果,c.variables.主角.基础状态.SP.当前,c.oncePrompts?.length];
 st.queueOnceSystemPrompt('combat_end_again','战斗结束');
 data.push(c.oncePrompts.length);await st.rollbackTo('intro');
 return [...data,st.activeChat().oncePrompts.length,st.activeChat().variables.主角.基础状态.SP.当前]});
 console.log(result);assert.deepEqual(result,['胜利',6,1,1,0,9])
 }finally{await b.close()}
})();
