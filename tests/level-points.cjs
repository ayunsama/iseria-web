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
p.setDefaultTimeout(10000)
const cases=await p.evaluate(()=>{
 const c=ST.store.activeChat(),v=ST.initialStatData()
 v.主角.基础状态.职业信息={战士:{等级:1,技能点:0}}
 v.主角.基础属性.未分配点数=2
 const op=(path,value)=>({op:'replace',path,value})
 const gain=op('/主角/基础状态/经验值/基础获取',200)
 function turn(vars,...ops){
   const chat={...c,variables:ST.clone(vars)}
   const UpdateVariable='<JSONPatch>'+JSON.stringify(ops)+'</JSONPatch>'
   const {finalChat,ruled}=ST.settleTurn(chat,chat,{content:'test',parsed:{maintext:'test',unknown:{UpdateVariable}}},[])
   const a=finalChat.variables.主角
   return {vars:finalChat.variables,stats:[a.基础状态.总等级,a.基础属性.未分配点数,a.基础状态.待分配职业等级,a.基础属性.力量],rewards:ruled.rewards}
 }
 const first=turn(v,gain,op('/主角/基础属性',{力量:10}))
 const stale=turn(first.vars,op('/主角/基础属性/未分配点数',0),op('/主角/基础状态/待分配职业等级',0))
 const spend=turn(stale.vars,op('/主角/基础属性/力量',12))
 const over=turn(spend.vars,op('/主角/基础属性/未分配点数',99),op('/主角/基础属性/力量',14))
 const high=ST.clone(v)
 high.主角.基础状态.总等级=3
 high.主角.基础状态.职业信息.战士.等级=3
 const key=turn(high,{...gain,value:9999})
 v.同伴={甲:ST.clone(v.主角)}
 const ally=turn(v,op("/同伴/甲/基础属性/未分配点数",0),op('/同伴/甲/基础状态/经验值/基础获取',200))
 const partial=ST.clone(v)
 partial.主角.基础状态.经验值.当前=150
 const finish=turn(partial,op('/主角/基础状态/经验值',{基础获取:50}))
 return [finish.stats,ally.vars.同伴.甲.基础属性.未分配点数,first.stats,stale.stats,spend.stats,over.stats,key.stats,ally.stats,ally.rewards]
})
assert.deepStrictEqual(cases,[[2,3,1,10],3,[2,3,1,10],[2,3,1,10],[2,1,1,12],[2,1,1,12],[4,4,1,10],[1,2,0,10],[{label:'同伴·甲',count:1,level:2,points:1}]])
const simulate=async mode=>p.evaluate(async mode=>{ VELLUM.closeCreationGate();VELLUM.closeDrawer()
 const st=ST.store,c=st.activeChat(),v=ST.initialStatData(),a=v.主角
 a.基础属性.未分配点数=2
 a.基础状态.职业信息={战士:{等级:1,技能点:0}}
 a.基础状态.HP={当前:30,最大:30}
 c.variables=v
 st.state.settings.api.apiKey='test'
 st.state.settings.api.varUpdateMode='offload'
 st.state.settings.api.secondary={...st.state.settings.api.secondary,enabled:true,apiKey:'test'}
 const exp={op:'replace',path:'/主角/基础状态/经验值/基础获取',value:200}
 let calls=[]
 ST.sendStream=async(r,args)=>{
   calls.push(args.task)
   args.onChunk(args.task==='variables'?JSON.stringify([...(mode==='main'?[]:[exp]),{op:'replace',path:'/主角/基础状态/总等级',value:15},{op:'replace',path:'/世界/天气',value:'晴'}]):'<maintext>试炼完成，你获得了200点基础经验。</maintext>'+(mode==='secondary'?'':'<UpdateVariable><JSONPatch>'+JSON.stringify([exp])+'</JSONPatch></UpdateVariable>'))
   return {}
 }
 const sent=await st.sendGameMessage('完成试炼')
 const now=st.activeChat().variables
 return [sent,calls,now.主角.基础状态.总等级,now.主角.基础属性.未分配点数,now.主角.基础状态.待分配职业等级,now.世界.天气,now.主角.基础状态.经验值.当前]
},mode)
for(const mode of ['main','both','secondary']){
 assert.deepStrictEqual(await simulate(mode),[true,['story','variables'],2,3,1,'晴',0])
}
await p.reload()
await p.waitForFunction(()=>window.ST?.store?.state.initialized)
await p.evaluate(()=>{VELLUM.closeCreationGate();VELLUM.closeDrawer()})
await p.locator('.bm-btn[data-pane=status]').click()
assert.deepStrictEqual(errors,[])
await p.locator('.sf-grow').click()
await p.locator('[data-attr-op=inc][data-attr=力量]').click()
await p.waitForFunction(()=>ST.store.activeChat().variables.主角.基础属性.未分配点数===2)
await p.locator('[data-sf-job=战士]').click()
await p.waitForFunction(()=>ST.store.activeChat().variables.主角.基础状态.待分配职业等级===0)
await p.reload()
await p.waitForFunction(()=>window.ST?.store?.state.initialized)
const read=()=>p.evaluate(()=>{const a=ST.store.activeChat().variables.主角,s=a.基础状态;return [a.基础属性.力量,a.基础属性.未分配点数,s.总等级,s.待分配职业等级,s.职业信息.战士,s.HP]})
const [strength,balance,level,pending,job,hp]=await read()
assert.deepStrictEqual([strength,balance,level,pending,job.等级,job.技能点,hp.最大],[11,2,2,0,2,4,36])
await p.goto('https://test.local/orig/creation-hall.html')
assert.deepStrictEqual(await p.evaluate(()=>{
 applySaveToHomeForm({基础状态:{总等级:5},基础属性:{力量:9}})
 return ['cc-max-points','cc-points'].map(id=>document.getElementById(id).innerText)
}),['24','23'])
assert.deepStrictEqual(errors,[])
console.log('PASS level points')
}finally{await b.close()}})()
