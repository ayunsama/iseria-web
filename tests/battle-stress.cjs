// Run actual initiative/AI/skills and report generation. Only DOM, art, sound and wall time are stubbed.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(__dirname+'/../adventure/'+name,'utf8')
const demo=read('legends-vs-omnis.html'),impact=read('impact.html')
const source=impact.slice(impact.indexOf('<script>')+8,impact.indexOf("if(cfg){document.querySelector('header small')"))
const node={style:{setProperty(){}},close(){this.open=false},showModal(){this.open=true}}
const cfg={},sandbox={console,window:{frameElement:{config:cfg}},document:{getElementById:()=>node,body:node,addEventListener(){}},parent:{},Image:class{},matchMedia:()=>({matches:true}),BattleScene:{close(){},voice(){},init(){}},BattleHUD:{ring:()=>false},setTimeout:fn=>queueMicrotask(fn),assert}
const context=vm.createContext(sandbox)
const exec=code=>vm.runInContext(code,context)
exec(read('js/encounter-view.js'))
exec(demo.slice(demo.indexOf('const PHASES'),demo.indexOf('let awakened'))+'\n'+demo.slice(demo.indexOf('function createFreshTeam'),demo.indexOf('function renderStrip')))
exec(read('js/legend-affixes.js'))
sandbox.LegendAffixes=sandbox.window.LegendAffixes
for(const key of ['battle-affixes','battle-sigils','battle-omnis','battle-tactics','battle-rules','field-party'])exec(read('js/'+key+'.js'))
cfg.skills=[]
exec(source)
exec(`
let seed=7
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
weapon=gear=0
cut=splash=summary=()=>{}
let movesSeen=0
paint=fx=fxBatch=()=>{
 fieldParty.update();Tactics.refresh()
 if(!living(target))target=enemies()[0]??2
 for(const u of units){
   if(u.absent)continue
   assert.ok(Number.isSafeInteger(u.h)&&u.h>=0&&u.h<=u.max&&!(u.dead&&u.h),u.n+' hp '+u.h)
   for(const k of ['mp','sp','faith'])if(u[k]!=null)assert.ok(Number.isSafeInteger(u[k])&&u[k]>=0&&u[k]<=u[k+'Max'],u.n+' '+k+' '+u[k])
   if(isFoe(u.id)&&living(u.id))assert.ok(u.order.targets.every(i=>isAlly(i)&&living(i)))
 }
 assert.equal(new Set(queue).size,queue.length)
 assert.ok(round<120,'stalled turn')
 if(!busy&&phase==='fight'){
   movesSeen++
   if(Tactics.state.hope>=50&&!Tactics.empowered())return Tactics.spend()
   if(Math.random()<.13&&hero.switched!==round&&!hero.bound&&!(hero.fright>=round))return Tactics.toggle(1)
   if(Math.random()<.15){action=3;act();return}
   const opts=customList().filter(o=>!o.reason&&!learned[o.id-100].passive)
   if(opts.length&&Math.random()<.85){
     dlg.open=true;cast(opts[Math.floor(Math.random()*opts.length)].id)
   }else{action=0;aim=Math.random()<.3?1:0;act()}
 }
}
function simulate(i){
 const group=createFreshTeam(),phaseNum=i%3+1,p=PHASES[phaseNum],e=window.EncounterView
 const party=group.allies.slice(i%7===0?3:0).map(a=>[a.name,a.actor,e.skills(a.actor,true),''])
 const foes=[{...p,name:p.enemyName,boss:true,hp:['',phaseHP(phaseNum),phaseHP(phaseNum)]}]
 if(i%5===0)for(let k=0;k<5;k++)foes.push({name:'杂兵'+k,hp:['',35,35],def:13,atk:'2d6+2',elite:k===0})
 Object.assign(cfg,{party,mate:party[0],hero:group.erika,phaseNum,foes,scene:p.scene})
 learned.splice(0,learned.length,...e.skills(group.erika))
 report=null;start()
}`)
;(async()=>{
 const results={}
 for(let i=0;i<480;i++){
   exec('challenge='+(i>=240)+';simulate('+(i%240)+')')
   await new Promise(r=>setImmediate(r))
   const r=exec('report')
   assert.ok(r&&['victory','defeat'].includes(r.result),'no outcome '+i)
   assert.equal(r.party.length,cfg.party.length)
   const key=(i>=240?'challenge ':'base ')+'P'+cfg.phaseNum+' '+r.result
   results[key]=(results[key]||0)+1
 }
 console.log({runs:480,actions:exec('movesSeen'),results})
})()
