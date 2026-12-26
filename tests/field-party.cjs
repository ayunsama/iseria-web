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
 v.主角.init=25;Object.assign(v.主角.基础状态,{HP:{当前:25,最大:100}})
 Object.assign(v.主角.资产与能力,{
  装备栏:{防具:{物品名:'黑铁甲',面板效果:{防御值:'6'}}},
  物品栏:{长剑:{数量:1,装备位:'主手',面板效果:{攻击力:'2d6+1'}}}
 })
 const mate=(name,type,value)=>({基础状态:{HP:{当前:60,最大:60},MP:{当前:8,最大:8}},技能:{[name]:{类型:'魔法',目标:type==='heal'?'友方单体':'单体敌人',消耗MP:2,effects:[{effectType:type,value}]}}})
 v.同伴={医师:mate('治愈','heal',20),法师:mate('火弹','damage',19)}
 const ch=st.activeChat(),content='⚔️战斗轮 环境:[遗迹] 轮次:1\n<enemy_data>\n[名称|朽龙]\n[种类|首领]\n[HP|172/172]\n[防御值|10]\n</enemy_data>'
 ch.variables=v;ch.messages=[{id:'before',role:'assistant',content:'出发',variablesAfter:structuredClone(v)},{id:'boss',role:'assistant',content,variablesAfter:structuredClone(v)}]
 st.openModal('linkTest')
 })
 await p.waitForSelector('iframe.evstage')
 const f=await p.locator('iframe.evstage').elementHandle().then(h=>h.contentFrame())
 await f.waitForURL(/impact\.html/)
 const ready=()=>f.waitForFunction(()=>typeof busy!=='undefined'&&!busy&&phase==='fight',null,{timeout:7000,polling:100})
 await ready()
 await f.evaluate(()=>{rate=10})
 const click=name=>f.getByRole('button',{name}).first().click({timeout:3000})
 await click('装备');await click(/长剑/)
 assert.deepEqual(await f.evaluate(()=>[hero.def,preview().n,preview().sides,preview().plus,bonus]),[16,2,6,1,false])
 const attack=async()=>{await f.evaluate(()=>{choose(0);act()});await f.waitForFunction(()=>phase==='result'||!busy,null,{timeout:5000})}
 await attack()
 assert.deepEqual(await f.evaluate(()=>[activeCompanions().length,ally.mp,activeCompanions()[1].mp,hero.h>25,units[2].h<160]),[2,7,7,true,true])
 await click('战术')
 await f.locator('.fp-mate-card').nth(1).getByText('集火').click()
 assert.deepEqual(await f.evaluate(()=>activeCompanions().map(u=>u.strategy)),['均衡','集火'])
 await f.evaluate(()=>dlg.close())
 assert.deepEqual(await p.evaluate(async()=>{
   const st=ST.store
   st.state.settings.api.apiKey='offline-fixture'
   ST.sendStream=async(_,req)=>{if(req.task==='world_tick')req.onChunk(JSON.stringify({worldNews:[{headline:'北境停战'}],npcMoves:[{name:'巡林人',action:'守桥'}]}))}
   const result=await st.runWorldTickNow(),digest=ST.worldTickAgent.buildDigest(st.activeChat())
   return [result.ok,digest.includes('北境停战'),digest.includes('守桥')]
 }),[true,true,true])
 await f.evaluate(()=>{units[2].limit=12})
 const seen=new Set(),mpBefore=await f.evaluate(()=>activeCompanions().map(u=>u.mp))
 for(let i=0;i<18;i++){
   await attack()
   const a=await f.evaluate(()=>[phase,units[2].stage,units[2].charging,events.some(x=>/破韧|蓄力中断/.test(x))])
   seen.add(a[1]);if(a[2])seen.add('charge');if(a[3])seen.add('break')
   if(a[0]==='result')break
 }
 assert.ok(seen.has(2)&&seen.has(3)&&seen.has('break'),JSON.stringify([...seen]))
 const mp=await f.evaluate(()=>activeCompanions().map(u=>u.mp))
 assert.ok(mp[0]>=0&&mp[0]<=8&&mp[1]<mpBefore[1],JSON.stringify(mp))
 await click(/返回正文/)
 await p.waitForFunction(()=>ST.store.activeChat().messages.at(-1).battleReport)
 assert.deepEqual(await p.evaluate(async()=>{
 const st=ST.store,c=st.activeChat(),v=c.variables
 const values=[v.主角.资产与能力.装备栏.主手.物品名,v.同伴.医师.基础状态.MP.当前,v.同伴.法师.基础状态.MP.当前,v.$flags.战斗结果.结果]
 await st.rollbackTo('before')
 const prev=st.activeChat().variables
 return [...values,!!prev.主角.资产与能力.装备栏.主手,prev.同伴.医师.基础状态.MP.当前]
 }),['长剑',...mp,'胜利',false,8])
 assert.deepEqual(errors,[])
 console.log('PASS equipment, concurrent companions, healing, phase transition, interrupt, rollback')
 }finally{await b.close()}
})()
