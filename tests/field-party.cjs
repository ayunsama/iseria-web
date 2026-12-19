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
 Object.assign(v.主角.基础状态,{HP:{当前:25,最大:100}})
 Object.assign(v.主角.资产与能力,{
  装备栏:{防具:{物品名:'黑铁甲',面板效果:{防御值:'6'}}},
  物品栏:{长剑:{数量:1,装备位:'主手',面板效果:{攻击力:'2d6+1'}}}
 })
 const mate=(name,type,value)=>({基础状态:{HP:{当前:60,最大:60},MP:{当前:8,最大:8}},技能:{[name]:{类型:'魔法',目标:type==='heal'?'友方单体':'单体敌人',消耗MP:2,effects:[{effectType:type,value}]}}})
 v.同伴={医师:mate('治愈','heal',20),法师:mate('火弹','damage',19)}
 const ch=st.activeChat(),content='⚔️战斗轮 环境:[遗迹] 轮次:1\n<enemy_data>\n[名称|朽龙]\n[种类|首领]\n[HP|100/100]\n[防御值|10]\n</enemy_data>'
 ch.variables=v;ch.messages=[{id:'before',role:'assistant',content:'出发',variablesAfter:structuredClone(v)},{id:'boss',role:'assistant',content,variablesAfter:structuredClone(v)}]
 st.openModal('linkTest')
 })
 await p.waitForSelector('iframe.evstage')
 const f=p.frames()[1],ready=()=>f.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&phase==='fight',null,{timeout:7000})
 await ready()
 await f.evaluate(()=>{rate=10})
 const click=name=>f.getByRole('button',{name}).first().click({timeout:3000})
 await click('装备');await click(/长剑/)
 assert.deepEqual(await f.evaluate(()=>[hero.def,preview().n,preview().sides,preview().plus,bonus]),[16,2,6,1,false])
 const attack=async()=>{await f.evaluate(()=>{choose(0);act()});await ready()}
 await attack()
 assert.deepEqual(await f.evaluate(()=>[hero.h,ally.mp,units[2].h]),[38,6,91])
 await click('战术');await click(/法师/)
 assert.deepEqual(await p.evaluate(async()=>{
   const st=ST.store
   st.state.settings.api.apiKey='offline-fixture'
   ST.sendStream=async(_,req)=>{if(req.task==='world_tick')req.onChunk(JSON.stringify({worldNews:[{headline:'北境停战'}],npcMoves:[{name:'巡林人',action:'守桥'}]}))}
   const result=await st.runWorldTickNow(),digest=ST.worldTickAgent.buildDigest(st.activeChat())
   return [result.ok,digest.includes('北境停战'),digest.includes('守桥')]
 }),[true,true,true])
 await attack()
 assert.deepEqual(await f.evaluate(()=>[ally.mp,units[2].h,units[2].charging]),[6,63,true])
 await attack()
 assert.deepEqual(await f.evaluate(()=>[units[2].stage,units[2].charging,events.some(x=>x.includes('破韧'))]),[2,false,true])
 await attack()
 assert.equal(await f.evaluate(()=>units[2].stage),3)
 await f.evaluate(()=>{choose(0);act()})
 await click(/返回正文/)
 await p.waitForFunction(()=>ST.store.activeChat().messages.at(-1).battleReport)
 assert.deepEqual(await p.evaluate(async()=>{
 const st=ST.store,c=st.activeChat(),v=c.variables
 const values=[v.主角.资产与能力.装备栏.主手.物品名,v.同伴.医师.基础状态.MP.当前,v.同伴.法师.基础状态.MP.当前,v.$flags.战斗结果.结果]
 await st.rollbackTo('before')
 const prev=st.activeChat().variables
 return [...values,!!prev.主角.资产与能力.装备栏.主手,prev.同伴.医师.基础状态.MP.当前]
 }),['长剑',6,2,'胜利',false,8])
 assert.deepEqual(errors,[])
 console.log('PASS equipment, reserve, healing, phase transition, interrupt, rollback')
 }finally{await b.close()}
})()
