// A telegraph belongs to an enemy's next action, even when initiative wraps.
// Rendering reads these orders. Only spending an action or invalidation changes them.
const Tactics=(()=>{
 let state,baseOrder
 const cap=n=>Math.max(0,Math.min(100,n))
 const gain=(hope,despair=0)=>{state.hope=cap(state.hope+hope);state.despair=cap(state.despair+despair)}
 const empowered=()=>!!cfg&&state.overload===round
 const crit=r=>r>= (empowered()?16:20)
 const elite=u=>!!(u.stage||u.elite)
 const broken=u=>!!u.brokenUntil&&round<=u.brokenUntil
 const actable=()=>cfg&&phase==='fight'&&!busy&&queue[idx]===1&&living(1)
 const emit=(event,u,label)=>{state.cues.push({event,id:u.id,label})}
 function start(){
   baseOrder=queue.slice()
   state={hope:0,despair:0,overload:0,doom:0,max:0,cues:[],cover:null,assist:0,pressure:1}
   for(const id of allies()){
     const a=units[id]
     a.row=/伊利亚|伊莉雅|贤者|莉莉丝|法师|医师|牧师/.test(a.n)?'rear':'front'
   }
   for(const id of enemies()){
     const u=units[id]
     if(!elite(u))continue
     u.poise=u.poiseMax=u.stage?[0,6,9,12][cfg.phaseNum||1]:4
     if(u.stage)state.max=state.doom=cfg.phaseNum===3?3:4
   }
   Omnis.begin()
   refresh()
 }
 function join(id){baseOrder.push(id)}
 function weighted(pool){
   const weight=id=>units[id].row==='rear'?.35:1
   let ticket=battleRandom()*pool.reduce((s,id)=>s+weight(id),0)
   return pool.find(id=>(ticket-=weight(id))<0)??pool.at(-1)
 }
 function moveFor(u,when){
   if(u.stun)return {name:'眩晕',skip:true}
   const special=Omnis.order(u,when)
   if(special)return special
   if(u.charging||u.weakenedUlt){
     const ult=u.moves?.find(m=>m.ultimate)||{name:'蓄力重击',dice:u.atkDice||[3,10,8],aoe:2,ultimate:true}
     return {...ult,name:ult.name+(u.weakenedUlt?' · 削弱':''),scale:u.weakenedUlt?.55:1}
   }
   if(u.stage&&when>=u.next)return {name:'蓄力奥义',charge:true}
   const normals=u.moves?.filter(m=>!m.ultimate)||[]
   return normals[u.moveIdx%normals.length]||{name:u.stage?'强袭':'攻击',dice:u.atkDice||[1,8,u.stage?2*u.stage:Math.max(2,Math.floor((u.def-10)/2))],aoe:1}
 }
 function refresh(){
   if(!cfg)return
   for(const id of enemies()){
     const u=units[id],when=u.acted===round?round+1:round
     const mv=moveFor(u,when),prev=u.order
     const pool=livingAllies()
     const n=mv.skip||mv.charge||mv.rift?0:Math.min(pool.length,mv.aoe||1)
     if(prev&&prev.when===when&&prev.mv.name===mv.name&&prev.targets.length===n&&prev.targets.every(living))continue
     const targets=[]
     while(targets.length<n){
       const k=n===1?weighted(pool):pool[Math.floor(battleRandom()*pool.length)]
       targets.push(k);pool.splice(pool.indexOf(k),1)
     }
     u.order={when,mv,targets}
   }
 }
 function threat(u){
   const {mv,targets,when}=u.order
   const prefix=when>round?'下轮 · ':''
   if(mv.rift)return prefix+'兽潮裂隙 · 召唤'
   if(mv.concept)return prefix+'概念湮灭 · 感知 DC26'
   if(mv.skip)return prefix+'眩晕 · 跳过'
   if(mv.charge)return prefix+'✦ 蓄力 · 1 轮'
   const [n,s,f=0]=mv.dice||u.atkDice||[2,8,4+u.stage*2]
   if(mv.echo?.heal&&!mv.ultimate)return prefix+mv.name+' · 自愈'
   if(mv.ultimate&&u.omnis===3)return prefix+'终焉万骸归葬 · 敏捷 DC26'
   const projected=v=>Math.max(1,Math.min(round<=until?4:Infinity,Math.floor((v+f)*(mv.scale||1)*(duel?1.5:1))))
   const risk=mv.ultimate?'✦ ':mv.aoe>1?'✷ ':'⚔ '
   const aim=targets.length>1?'× '+targets.length+' 人':'→ '+(units[targets[0]]?.n.split('·')[0]||'—')
   return prefix+risk+clean(mv.name)+' · '+(projected(n)+(mv.echo?mv.ultimate?3:2:0)+(mv.rage?2:0))+'–'+(projected(n*s)+(mv.echo?mv.ultimate?18:12:0)+(mv.rage?16:0))+' '+aim+(u.charging?' · 打断还需 '+Math.max(0,u.limit-u.startHP+u.h):'')
 }
 function threatInfo(u){
   const {mv,targets,when}=u.order
   const next=when>round
   if(mv.rift)return {next,kind:'special',name:'兽潮裂隙',dmg:'',avgDmg:0,targetIds:[],target:'召唤援军',interruptNeed:0}
   if(mv.concept)return {next,kind:'ult',name:'概念湮灭',dmg:'感知 DC26',avgDmg:0,targetIds:livingAllies(),target:'全队判定',interruptNeed:0}
   if(mv.skip)return {next,kind:'stun',name:'眩晕 · 跳过',dmg:'',avgDmg:0,targetIds:[],target:'',interruptNeed:0}
   if(mv.charge)return {next,kind:'charge',name:'蓄力奥义',dmg:'1 轮后释放',avgDmg:0,targetIds:[],target:'',interruptNeed:0}
   if(mv.echo?.heal&&!mv.ultimate)return {next,kind:'heal',name:clean(mv.name),dmg:'自愈',avgDmg:0,targetIds:[],target:'',interruptNeed:0}
   if(mv.ultimate&&u.omnis===3)return {next,kind:'ult',name:'终焉万骸归葬',dmg:'敏捷 DC26',avgDmg:0,targetIds:livingAllies(),target:'全队判定',interruptNeed:0}
   const [n,s,f=0]=mv.dice||u.atkDice||[2,8,4+u.stage*2]
   const projected=v=>Math.max(1,Math.min(round<=until?4:Infinity,Math.floor((v+f)*(mv.scale||1)*(duel?1.5:1))))
   const minD=projected(n)+(mv.echo?mv.ultimate?3:2:0)+(mv.rage?2:0)
   const maxD=projected(n*s)+(mv.echo?mv.ultimate?18:12:0)+(mv.rage?16:0)
   const avgDmg=Math.round((minD+maxD)/2)
   const kind=mv.ultimate?'ult':mv.aoe>1?'aoe':'attack'
   const targetLabel=targets.length>1?'×'+targets.length+' 人':'▸ '+(units[targets[0]]?.n.split('·')[0]||'—')
   const interruptNeed=u.charging?Math.max(0,u.limit-u.startHP+u.h):0
   return {next,kind,name:clean(mv.name),dmg:minD+'–'+maxD,avgDmg,targetIds:targets.slice(),target:targetLabel,interruptNeed}
 }
 function incomingDmg(id){
   let total=0
   for(const i of enemies()){
     const u=units[i]
     if(!u?.order||!u.order.targets.includes(id))continue
     total+=threatInfo(u).avgDmg||0
   }
   return total
 }
 function targetOf(id){
   return enemies().some(i=>units[i].order?.targets.includes(id))
 }
 function toggle(id){
   if(!actable()||!living(id)||!isAlly(id))return
   const a=units[id]
   if((Omnis.active(2)&&Omnis.owner(2)===a)||a.bound||a.fright>=round||a.switched===round||state.cover?.by===id)return
   a.row=a.row==='front'?'rear':'front';a.switched=round
   chronicle(a.n+' 转至'+(a.row==='rear'?'后卫':'前锋')+' · 已锁定目标不变')
   paint()
   if(dlg.open)tactics()
 }
 function cover(by,to){
   if(!actable()||!bonus||by===to||!living(by)||!living(to)||!isAlly(by)||!isAlly(to)||units[by].row!=='front'||!targetOf(to))return
   bonus=false;state.cover={by,to}
   chronicle(units[by].n+' 准备援护 '+units[to].n)
   dlg.close();paint()
 }
 function guard(a){
   Relics.guard(a)
   a.guard=true
   if(targetOf(a.id))a.parry=true
 }
 function counter(a,u){
   if(!a.h||!u.h)return
   const timed=!!a.timedGuard;a.timedGuard=false
   const power=Math.round(Math.max(5,(a.hitBonus||6)+Math.floor(a.def/3))*(timed?1.25:1))
   const amount=BattleRules.strikeFoe(a,u,power,a.n+' 反击斩',0,false,undefined,{counter:true})
   if(amount)impact(a,u,{name:'反击斩',counter:true,timed})
   gain(15);emit('counter',a,'反击斩')
 }
 function resolve(u){
   refresh()
   const {mv,targets}=u.order
   u.acted=round;u.order=null
   if(mv.skip){u.stun=false;chronicle(u.n+' 眩晕 · 失去行动');return fx(u.id,u.id,'眩晕',false)}
   if(mv.charge){
     u.charging=true;u.startHP=u.h;chronicle(u.n+' 蓄力 · 下次行动前造成 '+u.limit+' 伤害可打断')
     return fx(u.id,u.id,'蓄力奥义',false)
   }
   if(Omnis.special(u,mv,targets)){paint();return}
   if(mv.ultimate){
     if(!u.weakenedUlt)gain(0,15)
     u.weakenedUlt=u.charging=false;u.next=round+3
   }else u.moveIdx++
   const single=(mv.aoe||1)===1
   let protector=null
   if(single&&state.cover&&targets[0]===state.cover.to&&living(state.cover.by)){
     protector=state.cover.by;state.cover=null
     chronicle(units[protector].n+' 援护 '+units[targets[0]].n)
   }
   BattleRules.volley(u,mv,protector==null?targets:[protector],mv.scale||1,protector)
 }
 function delay(u){
   const pos=queue.indexOf(u.id)
   if(pos>idx){queue.splice(pos,1);queue.push(u.id)}
   else u.delayed=true
 }
 function rewindClock(){
   if(state.max)state.doom=Math.min(state.max,state.doom+1)
 }
 function interrupt(u,force=false){
   if(!u.charging||(!force&&u.startHP-u.h<u.limit))return
   u.charging=false;u.next=round+3
   if(u.immuneStun&&!force){
     u.weakenedUlt=true;chronicle(u.n+' 霸体 · 奥义削弱')
   }else{
     u.weakenedUlt=false
     if(!u.immuneStun)u.stun=true
     harm(u,Math.max(3,Math.ceil(u.max*.03)),'破韧打断 · 咏唱反噬',null,true)
     chronicle(u.n+' 蓄力中断');gain(10);rewindClock()
   }
 }
 function shatter(u,value){
   if(!elite(u)||!u.h||broken(u))return false
   u.poise=Math.max(0,Math.round((u.poise-value)*10)/10)
   if(u.poise>0)return false
   u.brokenUntil=round+1
   if(u.omnis!==3&&u.shade!==1){delay(u);interrupt(u,true)}
   if(!u.immuneStun)u.stun=true
   chronicle(u.n+' 破韧 · 至第 '+u.brokenUntil+' 轮，防御 −6，伤害 ×1.5')
   gain(20);rewindClock();emit('break',u,'BREAK')
   return true
 }
 function combo(a,u,name){
   const dots=u.dots||{}
   let label='',extra=0
   if(dots.bleed&&/重斩|破甲|断钢|斩舰|重击/.test(name)){
     delete dots.bleed;label='裂创处决';extra=2
     harm(u,Math.ceil((u.max-u.h)*.12),label,null,true)
   }else if(dots.burn&&/冰|霜|寒|零度/.test(name)){
     const {turns,value}=dots.burn
     delete dots.burn;label='热震碎甲';u.thermalUntil=round+1
     harm(u,turns*value,label,null,true)
   }else if(dots.poison&&/暗影|湮灭|深渊|虚空/.test(name)){
     const {turns,value}=dots.poison
     delete dots.poison;label='渊毒腐爆'
     let dealt=0
     for(const id of enemies()){
       if(units[id].shade===4){chronicle('绝对晶壁 · 免疫渊毒腐爆');continue}
       dealt+=harm(units[id],value*turns,label,null,true)
     }
     const pool=livingAllies()
     for(const id of pool)BattleRules.recover(units[id],Math.ceil(dealt/pool.length))
   }
   if(label){gain(12);emit('combo',a,label);chronicle(a.n+' · '+label)}
   return {label,extra}
 }
 function radiance(a,s){
   if(!cfg||!(s.isUltimate||/圣光|神圣|奥义/.test(s.name)))return false
   const source=livingAllies().map(i=>units[i]).find(t=>t.dots?.regen||(t===hero?ward:t.ward)?.shield)
   if(!source||state.radiance===round)return false
   state.radiance=round
   for(const id of livingAllies())for(const key of ['mp','sp']){
     const t=units[id],max=t[key+'Max']
     if(t[key]!=null&&max)t[key]=Math.min(max,t[key]+Math.ceil(max*.15))
   }
   gain(12);chronicle('辉耀共鸣 · 全队恢复 15% MP / SP');emit('combo',a,'辉耀共鸣')
   return true
 }
 function assist(a,u){
   if(a!==hero||!hero.h||!u?.h||state.assist===round)return
   const mate=activeCompanions().find(m=>m.h&&!m.stun&&!m.buried&&!m.confused&&m.strategy!=='固守')
   if(!mate)return
   state.assist=round
   const value=die(8)+(mate.hitBonus||5)
   BattleRules.strikeFoe(mate,u,value,mate.n+' 连携追击')
   shatter(u,1);emit('assist',mate,'连携追击 +1')
 }
 function impact(a,u,hit){
   if(!cfg)return
   if(!u.h){if(hit.crit&&!hit.counter)assist(a,units[enemies()[0]]);return}
   const {label,extra}=combo(a,u,hit.name)
   const weakness=u.weakness&&hit.name.includes(u.weakness)
   const power=hit.counter?1.3:(hit.head||weakness||label?3:hit.skill?2:1)
   const broke=shatter(u,power+extra+(hit.timed?1:0))
   if(u.h&&u.charging&&(hit.head&&hit.crit||hit.interrupt||/打断|沉默|断咏/.test(hit.name)))interrupt(u,true)
   if(!hit.counter&&(hit.crit||broke||label||hit.resonance))assist(a,u.h?u:units[enemies()[0]])
 }
 function phaseChange(u){
   if(!cfg.phaseNum&&!broken(u)){
     const max=u.stage===2?9:12
     u.poise+=max-u.poiseMax;u.poiseMax=max
   }
   rewindClock();emit('phase',u,'压迫阶 '+u.stage)
 }
 function spend(index=-1){
   if(!actable()||state.hope<50||empowered())return
   const s=learned[index]
   if(index!==-1&&(!s||!hero.cds[s.name]))return
   if(s)delete hero.cds[s.name]
   gain(-50);state.overload=round
   chronicle('命格超载 · 本轮必中，16–20 暴击'+(s?' · 重置 '+clean(s.name):''))
   dlg.close();paint()
 }
 function onRound(){
   baseOrder=baseOrder.filter(id=>!units[id].shade||living(id))
   const delayBy=id=>Number(!!units[id].delayed)+Omnis.curse(units[id],0)
   queue=baseOrder.slice().sort((a,b)=>delayBy(a)-delayBy(b))
   for(const u of units){
     u.delayed=false
     if(u.brokenUntil&&round>u.brokenUntil){
       u.brokenUntil=0
       if(u.stage&&!cfg.phaseNum)u.poiseMax=[0,6,9,12][u.stage]
       u.poise=u.poiseMax
     }
     if(u.h&&u.row==='rear'&&u.mp!=null)u.mp=Math.min(u.mpMax,u.mp+Math.ceil(u.mpMax*.05))
   }
   gain(0,5)
   const boss=enemies().map(id=>units[id]).find(u=>u.stage)
   if(!boss)state.doom=state.max=0
   if(boss){state.doom--;emit('clock',boss,'')}
   if((boss&&!state.doom)||state.despair>=100){
     const source=boss||units[enemies()[0]]
     if(!source)return
     const name='终焉灾潮'
     const factor=state.despair>=100?.25:.16
     for(const i of livingAllies())BattleRules.receive(units[i],Math.ceil(units[i].max*factor),source,false)
     if(state.despair>=100)state.despair=0
     if(boss)state.doom=state.max
     chronicle(name+' · 全队受到最大生命 '+Math.round(factor*100)+'% 的冲击')
     emit('ultimate',source,name)
   }
   refresh()
 }
 const melee=(a,s)=>a.row&&(!s||['战技','技能'].includes(s.type))&&!/箭|弓|射击|飞刀|投掷|远程/.test(s?.name||'')?(a.row==='rear'?.5:1.15):1
 const vulnerable=u=>broken(u)?1.5:1
 const protectionLoss=u=>(broken(u)?6:0)+(u.thermalUntil>=round?4:0)
 return {start,join,refresh,threat,threatInfo,incomingDmg,targetOf,actable,guard,cover,toggle,resolve,counter,impact,interrupt,phaseChange,radiance,assist,onRound,spend,empowered,crit,melee,vulnerable,broken,protectionLoss,gain,get state(){return state}}
})()
