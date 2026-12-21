// State belongs to the combatant. Swapping equipment never resets round limits.
const Relics=(()=>{
 const has=(a,key)=>!!a?.relics?.has(key)
 function equip(a,eq){
   a.relics=new Set()
   for(const [slot,pool] of Object.entries(LegendAffixes)){
     const item=eq[slot],key=item?.传奇词条
     if(item?.品阶==='传说'&&typeof key==='string'&&Object.hasOwn(pool,key))a.relics.add(key)
   }
 }
 function note(a,key,value){chronicle(a.n+' · '+key+' · '+value)}
 function restore(a,key,stat,n){
   if(!a.h||a.dead||!has(a,key))return
   const gain=stat==='HP'?BattleRules.recover(a,n):Math.max(0,Math.min(n,a[stat+'Max']-a[stat]))
   if(!gain)return
   if(stat!=='HP')a[stat]+=gain
   note(a,key,(stat==='faith'?'信仰':stat.toUpperCase())+' +'+gain)
 }
 function endRound(a){
   if(!a.h||a.dead||!a.relics?.size)return
   restore(a,'常青','HP',3)
   restore(a,'魔力回流','mp',2)
   restore(a,'祷告','faith',2)
   restore(a,'战意','sp',2)
   if(has(a,'晨露')){
     const t=livingAllies().map(id=>units[id]).filter(t=>!t.dead&&t.h<t.max).sort((x,y)=>x.h/x.max-y.h/y.max)[0]
     if(t)note(a,'晨露',t.n+' HP +'+BattleRules.recover(t,3))
   }
 }
 function guard(a){restore(a,'喘息','HP',4);restore(a,'蓄势','sp',3)}
 const defense=a=>(has(a,'逆境')&&a.h*2<a.max?3:0)+(a.guard&&has(a,'格挡')?3:0)
 const hit=(a,head)=>(has(a,'破甲')?2:0)+(has(a,'洞察')?1:0)+(head&&has(a,'鹰眼')?3:0)
 function chill(a){
   if(!a.chilled)return 0
   a.chilled=false;note(a,'霜寒','攻击检定 −1');return 1
 }
 function mitigate(a,n,move){
   if(!a.relics?.size||n<=1)return n
   for(const [key,value] of [['铁壁',2],['拒死',a.h*4<a.max?5:0],['御魔',move?.aoe>1?3:0],['护卫',a.relicGuard!==round?4:0]]){
     if(!has(a,key)||!value||n<=1)continue
     if(key==='护卫')a.relicGuard=round
     const cut=Math.min(n-1,value)
     n-=cut;note(a,key,'伤害 −'+cut)
   }
   return n
 }
 function bonus(a,b,flags){
   if(!a?.relics?.size)return 0
   let total=0
   function add(key,amount){if(has(a,key)){total+=amount;note(a,key,'伤害 +'+amount)}}
   if(b.h*4<b.max&&has(a,'处刑'))add('处刑',die(6))
   if(has(a,'圣裁')&&/亡灵|死灵|骷髅|幽魂|僵尸|丧尸|巫妖|不死族|怨灵|尸鬼|undead/i.test(b.n+' '+(b.kind||'')))add('圣裁',die(8))
   if(b.h===b.max)add('破晓',4)
   if(flags.counter)add('反攻',5)
   if(flags.skill)add('专注',2)
   if(flags.crit)add('猎首',5)
   if(b.weak||b.stun)add('识破',4)
   if(a.h*2<a.max)add('狂热',4)
   if(b.dots?.poison)add('毒牙',4)
   if(b.dots?.burn)add('烬火',4)
   if(b.dots?.bleed)add('血契',4)
   return total
 }
 function after(a,b,flags){
   if(!a?.relics?.size)return
   if(b.h&&has(a,'霜寒')&&!b.chilled){b.chilled=true;note(a,'霜寒',b.n+' 下次攻击检定 −1')}
   if(!a.h)return
   restore(a,'饮血','HP',2)
   if(!b.h)restore(a,'追猎','HP',5)
   if(flags.skill&&has(a,'回响')&&a.relicEcho!==round){
     a.relicEcho=round;restore(a,'回响','mp',2)
   }
 }
 return {has,equip,endRound,guard,defense,hit,chill,mitigate,bonus,after}
})()
