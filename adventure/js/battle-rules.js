// Shared by ordinary attacks, skills, boss volleys, reflected damage and field effects.
// Damage is reduced before HP is clamped. Reflections never reflect each other.
const BattleRules=(()=>{
 function recover(u,amount,raise=false){
   if(u.side==='foe'&&Omnis.active(2))return 0
   if(u.dead||(!raise&&!u.h)||!Number.isFinite(amount)||amount<=0)return 0
   const old=u.h
   u.h=Math.min(u.max,old+amount)
   if(!old&&u.h){if(cfg)Tactics.gain(15);u.saves=u.fails=0;chronicle(u.n+' 重新站起')}
   return u.h-old
 }
 function receive(u,raw,source,allowReflect=true,bypass,move){
   if(!u.h||!(raw>0))return 0
   const w=u===hero?ward:u.ward
   if(bypass!=='true')raw=Math.round(raw*(1+.15*Omnis.curse(u,2)))
   if(bypass!=='true')raw=Relics.mitigate(u,raw,move)
   const {damage,absorbed,reflected}=w&&bypass!=='true'?w.receive(u,raw,bypass==='shield'):{damage:raw}
   if(absorbed)log(u.n+' 护盾吸收 '+absorbed)
   const innate=w?.hold(u,damage)
   const relic=!innate&&!u.stood&&damage>=u.h&&Relics.has(u,'不灭')
   if(relic){u.stood=u.h;u.relicStand=true}
   const held=innate||relic
   const lost=held?u.h-1:Math.min(u.h,damage)
   if(held){
     chronicle(u.n+(relic?' · 不灭':' · 勇者权能·不屈')+' · 抵挡致命伤害，保留 1 HP')
     if(cfg)Tactics.state.cues.push({event:'stand',id:u.id,before:u.h,relic})
   }
   u.h-=lost
   if(!u.h){
     if(u===hero&&rewind){
       rewind=false;u.h=Math.ceil(u.max/2);u.weak=u.fails=u.saves=0;u.stun=false
       chronicle('月冕回溯 · HP '+u.h)
     }else if(w?.rescue(u)){
       chronicle(u.n+' 触发复活 · HP '+u.h)
       if(cfg)Tactics.state.cues.push({event:'stand',id:u.id,revived:u.h})
     }
     else{
       if(damage-lost>=u.max)u.dead=true
       if(cfg)Tactics.gain(0,20)
       chronicle(u.n+(u.dead?' 阵亡':' 倒地'))
     }
   }
   if(allowReflect&&reflected&&source?.h)harm(source,reflected,'反伤')
   if(allowReflect&&lost&&source?.h&&source.side==='foe'&&Relics.has(u,'荆棘')&&
      !(move?.aoe>1||move?.ranged||Omnis.magic(move)||/远程|射击|弓|法术|投掷/.test(move?.name||'')))harm(source,3,'荆棘')
   return lost
 }
 function damage(u,amount,label,attacker,pierce=false,k,flags){
   if(!u.h||!(amount>0)||!Number.isFinite(amount))return 0
   const factor=Omnis.incoming(attacker,u,k)
   if(!factor)return 0
   if(flags&&!pierce)amount+=Relics.bonus(attacker,u,flags)
   amount*=factor
   const reduce=pierce?0:Math.min(75,Math.max(0,u.dmgReduce||0))
   const lost=Math.min(u.h,Math.max(1,Math.round(amount*(1-reduce/100))))
   u.h-=lost
   if(!u.h)u.dead=true
   chronicle(label+' · '+u.n+' −'+lost+' HP'+(reduce?'（减伤）':'')+(!u.h?' · 击败':''))
   Omnis.damaged(attacker,u,lost,k)
   if(lost&&u.reflect>0&&attacker?.h){
     const ref=receive(attacker,Math.max(1,Math.floor(lost*u.reflect/100)),null,false)
     chronicle(u.n+' 概念反伤 → '+attacker.n+' −'+ref+' HP')
   }
   return lost
 }
 function strikeFoe(a,b,value,label,leech=0,execute=false,k,flags={}){
   const list=a===hero?learned:a.skills||[]
   const power=1-.15*Omnis.curse(a,1)
   const raw=strike(a,Infinity,Math.round((value+(value&&Omnis.active(1)?die(8)+die(8):0))*power),list,leech).damage
   const lost=harm(b,execute?b.h:Math.round(raw*Tactics.vulnerable(b)),label,a,execute,k,flags)
   if(lost)Relics.after(a,b,flags)
   const gain=recover(a,strike(a,lost,lost,list,leech).heal)
   if(gain)chronicle(a.n+' 吸血回复 '+gain)
   return lost
 }
 const hostile=s=>s.atoms.some(e=>['damage','burn','poison','bleed'].includes(e.type))
 function skill(a,s,victim,patient=a,timed=false){
   const atoms=s.atoms,sum=type=>atoms.filter(e=>e.type===type).reduce((n,e)=>n+e.value,0)
   const foes=hostile(s)?(s.aoe?enemies().map(i=>units[i]):[victim]):[]
   const entries=[],name=clean(s.name)
   if(!Omnis.cast(a,s)||Omnis.record(a,s,foes.length?foes.map(f=>f.id):[patient.id]))return
   const paid=Omnis.fees(a,s).map(([key,n])=>(key==='faith'?'信仰':key.toUpperCase())+' '+n).join(' + ')||s.cost
   const resonance=Tactics.radiance(a,s)
   let totalLost=0,totalHeal=0,anyCrit=false
   for(const foe of foes){
     if(!foe?.h)continue
     const before=foe.h,execute=foe.h*100<=foe.max*Math.max(0,...atoms.filter(e=>e.type==='execute').map(e=>e.value))
     const crit=foe.shade!==1&&sum('damage')>0&&Tactics.crit(die(20))
     anyCrit||=crit
     let raw=Math.round(sum('damage')*(crit?1.5:1))
     if(raw&&s.dice){
       const [n,sides,flat=0]=s.dice
       raw=Array.from({length:n*(crit?2:1)},()=>die(sides)).reduce((a,b)=>a+b,flat)
     }
     if(crit&&Omnis.locked&&a.h*10<a.max*3)raw=Math.ceil(raw*1.25)
     const immune=Omnis.magic(s)&&(foe.shade===4||foe.omnis===2&&Omnis.immune(s))
     // A pure DoT never goes through damage(). Resolve its school once on application.
     const dotScale=!raw&&!execute?Omnis.incoming(a,foe,s):1
     const lost=strikeFoe(a,foe,Math.round(raw*Tactics.melee(a,s)*(timed?1.25:1)),a.n+' · '+name+(execute?'（斩杀）':crit?'（暴击）':''),sum('lifesteal'),execute,s,{skill:true,crit})
     totalLost+=lost
     if(lost)Tactics.impact(a,foe,{name,crit,skill:true,interrupt:s.interrupt,resonance,timed})
     if(!immune&&dotScale)for(const e of atoms)if(!(e.type==='burn'&&Omnis.active(0))&&['burn','poison','bleed'].includes(e.type)&&foe.h){
       ;(foe.dots??={})[e.type]={value:Math.max(1,Math.round(e.value*dotScale)),turns:e.turns}
       chronicle(foe.n+' · '+ongoing[e.type]+' '+e.turns+' 轮')
     }
     entries.push({id:foe.id,txt:immune?'免疫':(crit?'暴击 ':'')+'−'+lost,hit:lost>0,info:{before,crit,move:name}})
   }
   if(sum('heal')||sum('regen')){
     const group=s.aoe?allies().map(id=>units[id]):[patient]
     for(const t of group){
       if(t.dead)continue
       const heal=sum('heal')
       const gain=recover(t,heal?heal+(Relics.has(a,'治愈之光')?3:0)+(Relics.has(t,'坚心')?4:0):0,!foes.length)
       totalHeal+=gain
       for(const e of atoms)if(e.type==='regen'&&t.h){
         ;(t.dots??={}).regen={value:e.value,turns:e.turns}
         chronicle(t.n+' · 回春 '+e.turns+' 轮')
       }
       entries.push({id:t.id,txt:gain?'+'+gain:'回春',hit:false})
     }
   }
   if(resonance&&!foes.length)Tactics.assist(a,units[target])
   if(cfg)fieldParty.update()
   feedback=null
   notice=lastImpact=a.n+' · '+name+(anyCrit?'（暴击）':'')+(paid?' · '+clean(paid):'')+(totalLost?' 共造成 −'+totalLost+' HP':'')+(totalHeal?' 回复 +'+totalHeal:'')
   chronicle(notice)
   fxBatch(a.id,entries,s)
 }
 function volley(u,mv,targets,scale,protector){
   let total=0
   const entries=[],hits=[]
   const chill=!mv.auto&&targets.length?Relics.chill(u):0
   const [n,sides,flat=0]=mv.dice||u.atkDice||[2,8,4+u.stage*2]
   for(const id of targets){
     const t=units[id],before=t.h,r=die(20),crit=!mv.auto&&r===20
     const dc=ac(t),plus=(mv.hit??u.hit??6)-chill,hit=!!mv.auto||crit||(r!==1&&r+plus>=dc)
     const dice=hit?Array.from({length:n*(crit?2:1)},()=>die(sides)):[]
     let amount=hit?Math.max(1,Math.floor(dice.reduce((a,b)=>a+b,flat)*scale*(duel?1.5:1))):0
     if(hit)amount=Omnis.modify(u,mv,t,amount)
     const parry=!!t.parry,cover=protector===id
     if((mv.aoe||1)===1&&t.row==='rear')amount=Math.round(amount*.8)
     if(parry&&!t.trueHit)amount=Math.round(amount*.4)
     if(round<=until&&!t.trueHit)amount=Math.min(4,amount)
     if(hit&&mv.breaks)t.weak=2
     const lost=receive(t,amount,u,true,t.trueHit?'true':mv.bypass?'shield':null,mv)
     t.trueHit=false
     if(hit)Omnis.after(u,mv,t,lost)
     total+=lost
     if(lost&&mv.ultimate)Tactics.gain(0,3)
     if(parry||cover){t.parry=false;Tactics.counter(t,u)}
     const txt=hit?(crit?'暴击 ':'')+'−'+lost:'闪避'
     hits.push(t.n+' '+txt)
     entries.push({id,txt,hit,info:{before,crit,move:mv.name}})
     historyLog.push({round,actor:u.n,target:t.n,name:mv.name,roll:r,modifier:plus,dc,hit,dice,dmg:lost,crit,hpAfter:t.h})
   }
   Omnis.bonusMove(u)
   const gain=recover(u,Math.floor(total*(u.lifesteal||0)/100))
   if(gain)log(u.n+' 汲取生命 +'+gain)
   feedback=null
   notice=lastImpact=u.n+' · '+mv.name+' → '+hits.join(' / ')
   chronicle(notice)
   fxBatch(u.id,entries,{name:mv.name,type:mv.ultimate?'奥义':'魔法',atoms:[{type:'damage'}]})
 }
 return {recover,receive,damage,strikeFoe,hostile,skill,volley}
})()
