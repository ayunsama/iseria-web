const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'../adventure')
async function run(test){
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu']})
 const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[]
 try{
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{
   const url=new URL(r.request().url()),file=path.resolve(dir,'.'+decodeURIComponent(url.pathname))
   if(url.host!=='test.local'||!file.startsWith(dir+path.sep))return r.abort()
   if(url.pathname==='/fixture')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><script src="js/encounter-view.js"></script><div id="root"></div>'})
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort()
 })
 await p.addInitScript(()=>{Math.random=()=>.55})
 const load=async()=>{
 await p.goto('https://test.local/fixture')
 await p.evaluate(()=>{
 const stats=()=>({基础状态:{HP:{当前:60,最大:100},MP:{当前:10,最大:10},SP:{当前:12,最大:20}}})
 const v={主角:{...stats(),init:40,资产与能力:{物品栏:{蓝药:{数量:2,面板效果:{MP:12}}},角色技能:{
   血刃:{类型:'战技',消耗SP:1,effects:[{type:'damage',value:50},{type:'lifesteal',value:100}]},
   群体回春:{类型:'神术',目标:'友方全体',消耗SP:2,effects:[{type:'heal',value:2},{type:'regen',value:4,turns:2}]}
 }}},同伴:{甲:stats(),乙:stats()}}
 const ch=window.ch={id:'a',variables:v,messages:[{id:'battle',role:'assistant'}]}
 window.ST={store:{activeChat:()=>ch,commitBattle:(_,next)=>{ch.variables=next;ch.count=(ch.count||0)+1;ch.messages[0].battleReport=next.$flags.战斗结果;return true}}}
 window.Expedition={encounter:()=>({body:'⚔️战斗轮\n<enemy_data>\n'+['首领','乙怪','丙怪','丁怪','戊怪','己怪'].map(n=>'[名称|'+n+']\n[HP|100/100]\n[防御值|10]').join('\n')+'\n</enemy_data>'})}
 ISERIA_BATTLE.mount(root)
 })
 const f=await p.locator('iframe').elementHandle().then(h=>h.contentFrame())
 await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy,null,{timeout:5000})
 return f
 }
 await test(p,load)
 assert.deepEqual(errors,[])
 }finally{if(errors.length)console.log(errors);await b.close()}
}
module.exports=run
if(require.main===module)run(async(p,load)=>{
 const f=await load()
 const checks=await f.evaluate(()=>{
 const checks={}
 choose(0)
 const ids=new Set()
 for(let k=0;k<6;k++){ids.add(target);Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('切换目标')).click()}
 checks.cycle=ids.size===6
 fieldParty.itemMenu()
 fieldParty.useConsumable(0)
 checks.fullPotion=bonus
 dlg.close();bonus=true
 const boss=units[2]
 boss.dmgReduce=50
 hero.h=5;target=2
 skills();cast(100)
 checks.actualDrain=hero.h===5+(100-boss.h)
 checks.damageReduced=boss.h<100&&boss.h>=60
 boss.h=10;boss.dead=false
 attack(1,2,'重击',100,1,4,35)
 checks.overkill=boss.h===0
 hero.h=60;rewind=true;boss.reflect=100;boss.h=100;boss.dead=false;boss.dmgReduce=0
 harm(boss,80,'测试',hero)
 checks.reflectRewind=hero.h===50&&!rewind
 hero.h=60;hero.dead=false;hero.guard=false;boss.reflect=0
 busy=false;skills();cast(101)
 checks.teamRegen=livingAllies().every(id=>units[id].dots?.regen?.turns===2)
 finish('escaped');back();back()
 return checks
 })
 Object.assign(checks,await p.evaluate(()=>{
 const a=ch.variables.$flags.战斗结果.参战方
 const bad=EncounterView.skills({技能:{坏数据:{消耗MP:'未知',effects:[{type:'damage',value:99}]}}})[0]
 return {uniqueReport:a.length===9,oneCommit:ch.count===1,invalidCost:bad.invalid===true}
 }))
 await p.goto('https://test.local/legends-vs-omnis.html')
 const frame=p.frames()[1]
 await frame.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight')
 await frame.evaluate(()=>{hero.h=123})
 await p.click('#btn-awake')
 checks.noArtReset=!frame.isDetached()&&await frame.evaluate(()=>hero.h===123)
 console.table(checks)
 assert.deepEqual(Object.keys(checks).filter(k=>!checks[k]),[])
})
