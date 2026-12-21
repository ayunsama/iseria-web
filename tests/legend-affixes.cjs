const run=require('./battle-audit.cjs')
const assert=require('node:assert/strict')
run(async(p,load)=>{
 const f=await load()
 const results=await f.evaluate(()=>{
   const r={},a=hero,b=units[2],c=ally
   function gear(...keys){
     return Object.fromEntries(keys.map(k=>{
       const slot=Object.keys(LegendAffixes).find(s=>Object.hasOwn(LegendAffixes[s],k))
       if(!slot)throw Error(k)
       return [slot,{品阶:'传说',传奇词条:k,物品名:'试验'+k}]
     }))
   }
   const put=(...keys)=>Relics.equip(a,gear(...keys))
   const init=a.mod
   cfg.hero.资产与能力.装备栏=gear('迅捷')
   fieldParty.init()
   r.迅捷=a.mod===init+3
   const strike=(n=1,flags={})=>BattleRules.strikeFoe(a,b,n,'测试',0,false,undefined,flags)
   const take=(n,m)=>BattleRules.receive(a,n,b,true,null,m)
   put('饮血');a.h=20;strike();r.饮血=a.h===22
   put('处刑');b.h=24;r.处刑=strike()>1
   put('破甲','鹰眼');r.破甲=Relics.hit(a,false)===2;r.鹰眼=Relics.hit(a,true)===5
   put('洞察');r.洞察=Relics.hit(a,false)===1
   b.kind='亡灵';put('圣裁');r.圣裁=strike()>1
   put('霜寒');strike();strike();r.霜寒=b.chilled&&Relics.chill(b)===1&&Relics.chill(b)===0
   b.h=b.max;put('破晓');r.破晓=strike()===5&&strike()===1
   put('铁壁');r.铁壁=take(4)===2&&take(1)===1
   put('逆境');a.h=20;r.逆境=ac(a)===a.def+3
   put('荆棘');const hp=b.h;take(1);take(1,{ranged:true});r.荆棘=b.h===hp-3
   put('拒死');r.拒死=take(8)===3
   a.h=20;a.mp=1;a.sp=1;a.faith=1;a.faithMax=10
   put('常青','魔力回流','战意');fieldParty.onRoundStart()
   r.常青=a.h===23;r.魔力回流=a.mp===3;r.战意=a.sp===3
   put('祷告');Relics.endRound(a);r.祷告=a.faith===3
   put('晨露');c.h=1;Relics.endRound(a);r.晨露=c.h===4
   const heal={name:'治疗',type:'神术',fees:[],atoms:[{type:'heal',value:2}]}
   put('治愈之光');BattleRules.skill(a,heal,b,c);r.治愈之光=c.h===9
   put('坚心');BattleRules.skill(a,heal,b,a);r.坚心=a.h===29
   put('回响');strike(1,{skill:true});put();put('回响');strike(1,{skill:true});r.回响=a.mp===5
   put('格挡');Tactics.guard(a);r.格挡=ac(a)===a.def+7
   put('反攻');r.反攻=strike(1,{counter:true})===6
   put('喘息');Tactics.guard(a);r.喘息=a.h===33
   put('蓄势');Tactics.guard(a);r.蓄势=a.sp===6
   put('御魔');r.御魔=take(6,{aoe:2})===3&&take(6,{aoe:1})===6
   put('护卫');r.护卫=take(6)===2&&take(6)===6
   put('专注');r.专注=strike(1,{skill:true})===3
   put('猎首');r.猎首=strike(1,{crit:true})===6
   put('识破');b.weak=1;r.识破=strike()===5;b.weak=0
   put('狂热');r.狂热=strike()===5
   for(const [key,dot] of [['毒牙','poison'],['烬火','burn'],['血契','bleed']]){
     put(key);b.dots={[dot]:{turns:1,value:1}};r[key]=strike()===5
   }
   put('追猎');b.h=1;const old=a.h;strike();r.追猎=a.h===old+5
   put('不灭');a.h=3;take(5);put();put('不灭')
   r.不灭=a.h===1&&a.relicStand&&take(1)===1&&!a.h
   Relics.equip(c,gear('不灭'));c.ward=protection({last_stand:1})
   BattleRules.receive(c,10,null);BattleRules.receive(c,1,null)
   r.shared=!c.h&&!c.relicStand
   Relics.equip(a,{戒指:gear('饮血').主手})
   r.invalid=!a.relics.size
   return {r,expected:Object.values(LegendAffixes).flatMap(pool=>Object.keys(pool))}
 })
 const {r,expected}=results
 console.table(r)
 assert.equal(expected.length,36)
 assert.deepEqual([...expected,'shared','invalid'].filter(k=>!r[k]),[])
})
