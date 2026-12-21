// 奥姆尼斯 · 3.9 世界书。没有命中身份的遭遇保持通用 AI。
// 数值、规则和伤害均在战斗帧中处理，宿主只提供敌人和起始状态。
const Omnis=(()=>{
 const titles=['','万象拟态','万象术核','绝望相']
 const powers=['','拟态领域','渊术领域','残渣的绝望']
 const laws=['','等价倒影','魔律征税','终末零点']
 const ults=['','万象归流·终焉拟态','渊潮湮灭·万象归无','终焉万骸归葬']
 const move=(name,dice,hit,aoe=1,extra={})=>({name,dice,hit,aoe,...extra})
 const normals=[[],
  [move('拟态武装打击',[3,10,10],15),move('创生刃雨',[6,8,10],18,2,{mp:10}),move('拟态术式投射',[4,10,10],18)],
  [move('渊术·湮灭射线',[8,10,0],20,1,{mp:4,ray:true}),move('渊术·万象裂解',[6,12,0],20,1,{mp:5,split:true}),move('渊术·灾厄之潮',[10,10,0],20,99,{auto:true,tide:true,mp:8})],
  [move('触须横扫',[8,12,20],20,2,{sweep:true}),move('酸液喷吐',[8,12,20],20,2,{acid:true}),move('遗民哀嚎',[8,8,0],20,99,{auto:true,fear:true})]]
 const shades=[
  ['霸王·加尔巴罗斯',520,27,move('霸王巨刃',[4,10,12],18,1,{armor:true}),'assets/battle/bestiary/king-galbaros.webp'],
  ['理之主·奥斯维尔',380,22,move('法则射线',[6,8,8],16,1,{bypass:true}),'assets/battle/bestiary/king-osvir.webp'],
  ['残壳·伊莉丝',280,19,move('灵魂尖啸',[4,8,6],14,2,{scream:true}),'assets/battle/bestiary/king-ilyss.webp'],
  ['万兽之门·亚斯塔禄',340,21,{name:'兽潮裂隙',rift:true},'assets/battle/bestiary/king-astaroth.webp'],
  ['裂隙魔兽',66,16,move('裂齿撕咬',[2,8,5],12),'assets/battle/bestiary/steel-wolf.webp']
 ]
 let s=null,b=null,p=0
 const alive=()=>!!b?.h
 const sum=(n,d)=>Array.from({length:n},()=>die(d)).reduce((x,y)=>x+y,0)
 const magic=k=>['魔法','神术'].includes(k?.type)||k?.fees?.some(([key,n])=>key==='mp'&&n>0)
 const skills=a=>a===hero?learned:a.skills||[]
 const caster=a=>skills(a).some(k=>!k.passive&&magic(k))
 const school=k=>k.school||(/冰|寒|霜/.test(k.name)?'冰霜':/火|炎|焰/.test(k.name)?'火焰':/雷|电/.test(k.name)?'雷霆':/湮灭|暗|深渊|死亡/.test(k.name)?'暗蚀':k.name)
 const family=k=>clean(school(k)+'·'+(k.band||Math.floor((k.fees?.find(([t])=>t==='mp')?.[1]||0)/10)))
 const hasShade=i=>p===3&&units.some(u=>u.shade===i&&u.h)
 function event(kind,message){
   s.trace.push({round,kind,message})
   chronicle('【'+kind+'】'+message)
 }
 function init(){
   s=b=null;p=0
   const actor=units.find(u=>[1,2,3].includes(u.omnis))
   if(!actor)return
   b=actor;p=b.omnis
   s={p,b,fields:{},trace:[],samples:[],seen:new Set(),pending:[],copied:new Set(),highest:null,repeat:new Map(),
     warded:new Set(),hits:0,arc:0,mark:null,overload:false,reboot:false,revived:false,
     waves:0,roots:0,terminal:false,devour:false,fallen:new Set(),puppets:[],used:false,ready:0,boost:0}
   Object.assign(b,{stage:1,next:Infinity,mod:[0,5,10,0][p],moves:normals[p],mp:[0,500,1200,0][p],
     def:[0,26,20,22][p],immuneStun:p===3,regen:0,auraDmg:0,reflect:0,dmgReduce:0,lifesteal:0})
   b.init=b.r+b.mod;b.mpMax=b.mp;b.startMax=b.max
   art[b.id]=art['face'+b.id]=['','assets/battle/bestiary/omnis-1.webp','assets/battle/bestiary/omnis-2.webp','assets/battle/bestiary/omnis-3.webp'][p]
   if(cfg.drill){hero.init=100;strategy='固守';for(const a of activeCompanions())a.strategy=strategy}
 }
 function begin(){
   if(!s)return
   Tactics.state.cues.push({event:'phase',id:b.id,label:'权能 · '+powers[p]})
   if(cfg.drill)event('演练',cfg.drill.name+' · 固定骰序 '+cfg.drill.seed)
   event('权能',powers[p]+' 展开 · '+titles[p])
   event('法则',laws[p]+' 生效')
   if(p===2)mark()
   if(p===3){thresholds();afflict()}
 }
 function check(a,key,dc){
   const actor=a===hero?cfg.hero:cfg.party?.[a.index]?.[1]
   const v=actor?.基础属性?.[key]??actor?.属性?.[key]??12
   const mod=Math.floor(((Number(v?.当前??v)||12)-10)/2)+Math.ceil((actor?.基础状态?.总等级||10)/4)+1
   const r=die(20),bonus=mod+(p===3&&key==='感知'&&a.h<a.max*.3?4:0)
   const pass=r===20||r!==1&&r+bonus>=dc
   event('豁免',a.n+' · '+key+' '+r+' + '+bonus+' / DC '+dc+' · '+(pass?'成功':'失败'))
   return pass
 }
 function prepare(name){
   if(s.ready||s.used)return
   s.ready=round+1
   event('奥义',name+' · 第 '+s.ready+' 轮释放')
   Tactics.state.cues.push({event:'phase',id:b.id,label:'预兆 · '+name})
 }
 function copySamples(){
   if(!s.pending.length)return
   for(const k of s.pending){
     s.samples.push(k)
     if(s.samples.length>3)event('样本挤出',s.samples.shift().name+' · 复写槽替换')
     s.copied.add(k.name)
   }
   event('复写',s.pending.map(k=>k.name).join('、')+' · 样本 '+s.samples.length+'/3')
   s.pending=[]
   if(s.samples.length===3&&s.highest)prepare(ults[1])
 }
 function repeated(a,ids,name){
   if(p!==1||!alive())return false
   const key=name+'@'+ids.slice().sort((x,y)=>x-y).join(','),prev=s.repeat.get(a.id)
   s.repeat.set(a.id,{round,key})
   return prev?.round===round-1&&prev.key===key
 }
 function backlash(a,amount){
   const n=Math.max(1,Math.round(amount/2))
   const lost=a===b?harm(a,n,laws[1],null,true):BattleRules.receive(a,n,null,false)
   event('等价倒影',a.n+' 重复出招失效 · 反噬 −'+lost+' HP')
   fx(a.id,a.id,'倒影 −'+lost,false)
 }
 function record(a,k,ids){
   if(p!==1||!alive())return false
   const atom=t=>k.atoms?.find(e=>e.type===t)?.value||0
   const power=k.dice&&atom('damage')?Math.round(k.dice[0]*(k.dice[1]+1)/2+(k.dice[2]||0)):atom('damage')||atom('heal')||atom('burn')||atom('poison')||atom('bleed')||atom('regen')
   const name=clean(k.name)
   if(repeated(a,ids,name)){backlash(a,power);return true}
   if(!s.seen.has(name)){
     const sample={name,source:a.id,hit:a.hitBonus||15,power,atoms:k.atoms||[],aoe:!!k.aoe,dice:k.dice,heal:!BattleRules.hostile(k)}
     s.pending.push(sample);s.seen.add(name)
     if(!sample.heal&&power>(s.highest?.power||0))s.highest=sample
     event('采样',name+' · 将于魔王行动时复写')
   }
   return false
 }
 const domains=['永冻领域·神龙降临','万象真理·贤者领域','深渊领域·魔女王座']
 function owner(i){return activeCompanions().find(a=>skills(a).some(k=>k.name===domains[i]))}
 function active(i){return !!(s?.fields[i]?.end>=round&&living(s.fields[i].id))}
 function activate(i){
   const a=owner(i)
   if(!s||!a?.h||!Tactics.actable()||!bonus||s.fields[i]||!alive()||a.buried||a.confused)return
   bonus=false
   s.fields[i]={end:i===0?Infinity:round+(i===1?4:3),id:a.id}
   event('传奇权能',a.n+' · '+domains[i]+' 展开')
   Tactics.state.cues.push({event:'phase',id:a.id,label:domains[i]})
   dlg.close();paint()
 }
 function fieldPulse(){
   for(let i=0;i<3;i++){
     const field=s.fields[i]
     if(!field)continue
     if(field.end===round-1){
       event('领域结束',domains[i])
       if(i===1){units[field.id].exhausted=true;event('魔力枯竭',units[field.id].n+' 无法施法')}
     }
     if(!active(i))continue
     const a=units[field.id]
     if(hasShade(2)&&!check(a,'体质',18)){field.end=round-1;event('法则反制',domains[i]+' 中断');continue}
     if(i===1)continue
     let dealt=0
     for(const id of enemies()){
       const k=skills(a).find(k=>k.name===domains[i])
       dealt+=harm(units[id],i===0?sum(4,6):sum(2,12),domains[i],a,false,{...k,type:'魔法'})
     }
     if(i===2)BattleRules.recover(a,10*units.filter(u=>!u.absent&&u.dead).length)
     event('领域伤害',domains[i]+' · 共 −'+dealt+' HP')
   }
 }
 function interrupt(){
   if(!Tactics.actable()||!bonus||p!==1||!b.order?.mv.echo||b.order.mv.ultimate||s.block)return
   bonus=false
   if(check(hero,'感知',20)){s.block=b.order.when;event('识破','复刻动作被识破 · 下一次复写中断')}
   else event('识破','未能打断复写')
   dlg.close();paint()
 }
 function resist(){
   if(!Tactics.actable()||!bonus||!hero.bound)return
   bonus=false
   if(check(hero,'力量',22)){hero.bound=false;event('挣脱',hero.n+' 摆脱藤蔓')}
   dlg.close();paint()
 }
 function mark(){
   const pool=livingAllies().map(i=>units[i]).filter(caster)
   s.mark=pool.length?pool[(round-1)%pool.length].id:null
   if(s.mark!=null)event('渊术标记',units[s.mark].n+' · 本轮施法再翻倍')
 }
 function fees(a,k){
   if(!s||!alive()||!magic(k))return k.fees||[]
   const multiplier=(p===2||hasShade(2)?2:1)*(a.id===s.mark?2:1)*(a.split===round?2:1)
   const free=hasSeal(a)
   return (k.fees||[]).map(([key,n])=>[key,key==='mp'?Math.ceil((n*(multiplier-Number(free))+(p===2&&n>=10?n:0))/(active(1)?2:1)):n])
 }
 function hasSeal(a){return !!s&&skills(a).some(k=>k.name==='贤者命格·真理刻印')}
 function lock(a,k){
   if(!s)return ''
   if(domains.includes(k.name))return '请在战术中展开'
   if(a.exhausted&&magic(k))return '魔力枯竭'
   if(active(0)&&/烈焰|火球|火焰|火柱/.test(k.name))return '永冻领域'
   const until=a.sealed?.get(k.name)
   if(until>=round)return '封锁 · '+(until-round+1)+' 轮'
   if(a.bound&&/位移|冲锋|瞬移/.test(k.name))return '缠绕中'
   return ''
 }
 function seal(a,name,turns){
   ;(a.sealed??=new Map()).set(name,round+turns)
   event('封锁',a.n+' · '+name+' '+turns+' 轮')
 }
 function cast(a,k){
   if(!s||!alive())return true
   const cleanse=()=>{if(/净化|圣光/.test(k.name)&&s.puppets.length){s.puppets=[];event('净化','阻止残骸化')}}
   if(!magic(k)){cleanse();return true}
   const cost=fees(a,k).find(([key])=>key==='mp')?.[1]||0
   if(p===2)event('魔律征税',a.n+' · '+clean(k.name)+' 实付 '+cost+' MP（含领域、标记及适用税额）')
   const chance=a.disrupt===round?50:p===2?30:0
   if(chance&&die(100)<=chance){
     if(p===2)b.mp=Math.min(b.mpMax,b.mp+15)
     event('施法失败',a.n+' · '+clean(k.name)+' 已扣费'+(p===2?' · 术核回响 15 MP':''))
     fx(a.id,a.id,'施法失败',false);return false
   }
   cleanse()
   if(p===2&&a.id===s.mark){
     b.mp=Math.min(b.mpMax,b.mp+15);a.analyzed=round+1
     event('渊术回响','解析标记者 · 下轮对其魔法抗性 +20%')
   }
   return true
 }
 function incoming(a,u,k){
   if(!s||!alive())return 1
   if(u.shade===4&&magic(k)){event('绝对晶壁','亚斯塔禄免疫魔法');return 0}
   if(u!==b)return 1
   if(p===1&&s.copied.has(k?.name))return .8
   if(p===2&&magic(k)){
     const key=family(k)
     s.hits++
     if(s.warded.has(key)){event('万象解析',key+' 已免疫');return 0}
     s.warded.add(key)
     event('万象解析',key+' 首击减免 60% · 后续免疫')
     return a?.analyzed===round ? .2 : .4
   }
   return p===3?1-rootCount()*.05:1
 }
 function damaged(a,u,lost,k){
   if(!s||!lost)return
   if(p===2&&u===b&&magic(k)){
     s.arc+=lost
     if(!s.overload&&s.arc>=200){s.overload=true;event('潮汐过载','本轮禁用连锁与领域重启')}
   }
   if(u.h&&k?.name==='湮灭法则·万物剥离'&&(u.strips||0)<3){
     u.startMax??=u.max;u.strips=(u.strips||0)+1
     u.max=Math.max(1,u.max-Math.floor(u.max/5));u.h=Math.min(u.h,u.max)
     event('万物剥离',u.n+' 生命上限降至 '+u.max+' · '+u.strips+'/3')
   }
   if(u===b&&a?.h){
     const melee=!magic(k)&&!k?.ranged&&!/远程|弓|射击|飞刀|投掷/.test(k?.name||'')
     const rate=p===1?(s.copied.has(k?.name)?50:35):p===3&&melee?20:0
     if(rate){
       const n=Math.max(p===3?sum(2,6):1,Math.floor(lost*rate/100))
       const ref=BattleRules.receive(a,n,null,false,p===3?'true':'normal')
       Tactics.state.cues.push({event:'reflect',id:a.id,label:'反伤 −'+ref})
       event(p===1?'拟态领域':'概念侵蚀',lost+' × '+rate+'% 反伤 → '+a.n+' −'+ref+' HP')
     }
   }
   update()
 }
 function rootCount(){return p===3?Math.min(5,livingAllies().filter(id=>units[id].bound).length):0}
 function setRoot(a){if(!check(a,'敏捷',22))a.bound=true}
 function afflict(){
   const pool=livingAllies().map(i=>units[i])
   const tags=['缓慢','削弱','易伤','失准']
   for(const a of pool){
     const id=die(4)-1
     a.curses=(a.curses||[]).filter(d=>d.expires>=round)
     a.curses.push({id,expires:round+1})
     event('绝望',a.n+' · '+tags[id]+' 2 轮')
     if(a.bound&&check(a,'力量',22))a.bound=false
   }
   for(let i=0;i<2&&pool.length;i++)setRoot(pool.splice(die(pool.length)-1,1)[0])
   if(rootCount())event('万骸碑林','缠绕 '+rootCount()+' 人 · 残渣护甲 '+rootCount()*5+'%')
 }
 function curse(a,id){return a.curses?.filter(d=>d.id===id&&d.expires>=round).length||0}
 function spawn(kind,original){
   const [name,hp,def,attack,image]=original?['残骸·'+original.n,Math.ceil(original.max/2),original.def,move('傀儡打击',original.weapon||[2,8,5],original.hitBonus||8),art[original.id]]:shades[kind-1]
   const u=unit(units.length,name,hp,def,0,'foe')
   Object.assign(u,{shade:kind,moves:[attack],moveIdx:0,hit:attack.hit,immuneStun:kind===1,before:hp,joinedAt:round,acted:round})
   if(kind===5&&die(100)<=30){u.moves=[{...attack,armor:true,name:'破甲撕咬'}]}
   if(original){u.expires=round+1;u.acted=0}
   units.push(u);art[u.id]=art['face'+u.id]=image
   Tactics.join(u.id)
   if(kind<=4)Tactics.state.cues.push({event:'summon',id:u.id,label:'降临 · '+name})
   event(original?'残骸化':'召唤',u.n+' · '+hp+' HP · '+(original?'本轮行动':'下轮行动'))
 }
 function thresholds(){
   while(alive()&&s.waves<3&&b.h*4<=b.max*(3-s.waves)){
     spawn(++s.waves)
     if(s.waves===3)spawn(4)
   }
   if(b.h*10<=b.max&&!s.terminal){
     s.terminal=true;event('终焉阶段','历代魔王狂暴 · 命中 +4，伤害 +2d8');prepare(ults[3])
   }
 }
 function update(){
   if(!s)return
   if(!alive()){
     if(p===2&&!s.overload&&!s.revived&&!s.reboot){
       s.reboot=true
       event('领域重启','术核破碎 · 下一轮重启至 50% HP，暂不结算')
     }
     if(p===3)for(const u of units)if(u.shade&&u.h){u.h=0;u.dead=true;event('消散',u.n+' 随本体消散')}
     return
   }
   if(p!==3)return
   thresholds()
   for(const u of units){
     if(!u.dead||u.absent||s.fallen.has(u.id)||u.expired)continue
     s.fallen.add(u.id)
     const n=BattleRules.recover(b,Math.max(50,Math.floor(u.max*.25))*(s.devour?2:1))
     event('吞噬补给',u.n+' 阵亡 · 本体 +'+n+' HP')
     if(isAlly(u.id))s.puppets.push({a:u,when:round+1})
   }
 }
 function restart(){
   if(!s?.reboot)return
   s.revived=true;s.reboot=false;b.dead=false;b.h=Math.ceil(b.max/2);b.stun=false
   b.order=null;b.dots={};b.brokenUntil=0;b.poise=b.poiseMax;b.charging=false
   Tactics.state.cues.push({event:'phase',id:b.id,label:'领域重启 · 50% HP'})
   event('领域重启','术核重生 · '+b.h+'/'+b.max+' HP · 本场已用尽')
 }
 function onRound(){
   if(!s)return
   update()
   const reboot=s.reboot
   if(reboot)restart()
   if(!alive())return
   if(p===2){
     const mp=s.arc?160:80
     b.mp=Math.min(b.mpMax,b.mp+mp)
     const n=reboot?0:BattleRules.recover(b,40)
     event('魔力潮汐','回复 '+mp+' MP（上限 1200） · 领域 +'+n+' HP')
     if(s.hits>=3){s.mark=null;event('解析过载','本轮无法标记')}else mark()
     s.arc=s.hits=0;s.overload=false
   }
   fieldPulse()
   if(!alive())return
   if(p===3){
     for(const u of units)if(u.h&&u.expires<round){u.h=0;u.dead=u.expired=true;event('消散',u.n+' 时限已满')}
     for(const {a,when} of s.puppets)if(when===round)spawn(6,a)
     s.puppets=[]
     const n=BattleRules.recover(b,Math.ceil(b.max*.05))
     event('残渣的绝望','本体 +'+n+' HP · 全队承受 2d6 暗蚀'+(active(2)?' · 王座禁疗':''))
     for(const id of livingAllies()){
       const a=units[id]
       const lost=BattleRules.receive(a,sum(2,6),b,false)
       log(a.n+' 暗蚀 −'+lost)
     }
     afflict()
   }
 }
 function order(u,when){
   if(u.shade){
     const m=u.moves[0],rage=(u.shade<=4&&s.terminal)||(u.shade===1&&u.h*2<=u.max)
     return rage&&!m.rift?{...m,hit:m.hit+4,rage:true,name:m.name+' · 狂暴'}:m
   }
   if(!s||u!==b)return null
   if(!s.used&&s.ready&&when>=s.ready&&(p!==3||b.h*10<=b.max)&&b.mp>=[0,250,300,0][p]){
     const k=s.highest
     return move(ults[p],p===1?k.dice||[0,1,k.power]:p===2?[10,8,0]:[8,12,0],p===1?k.hit+4:20,99,
       {ultimate:true,auto:p!==1,echo:k,mp:[0,250,300,0][p],scale:p===1?1.5:1})
   }
   if(p===2&&s.used&&u.moveIdx%4===3&&b.mp>=60)return move('概念湮灭',[10,8,0],20,1,{auto:true,concept:true,mp:60,scale:1.3*(s.boost>=when?1.5:1)})
   if(p===1&&s.samples.length){
     const k=s.samples.at(-1)
     return move('复写·'+k.name,k.dice||[0,1,k.power],k.hit,k.aoe?99:1,{echo:k})
   }
   const mv=normals[p][(p===2&&s.used?u.moveIdx%4:u.moveIdx)%normals[p].length]
   return {...mv,scale:p===2?1.3*(s.boost>=when?1.5:1):1}
 }
 function special(u,mv,targets){
   if(u.shade===4){
     const cap=2
     for(let j=0;j<cap;j++)spawn(5)
     event('兽潮裂隙','增援 2 只')
     return true
   }
   if(u!==b)return false
   if(p===1){
     copySamples()
     if(s.block&&s.block<=round){
       s.block=0
       if(mv.echo&&!mv.ultimate){event('打断','复写失败 · '+mv.name);return true}
     }
     if(mv.echo&&!mv.ultimate&&repeated(u,targets,mv.name)){
       backlash(b,mv.echo.power);return true
     }
   }
   if(p===2&&round>=2&&!s.used&&b.mp>=300)prepare(ults[p])
   if(mv.mp)b.mp=Math.max(0,b.mp-mv.mp)
   if(mv.ultimate){
     s.used=true;s.ready=0
     Tactics.state.cues.push({event:'phase',id:b.id,label:'奥义 · '+mv.name})
     event('奥义',mv.name+' · 本场已释放')
     if(p===1){
       s.samples=[]
       seal(units[mv.echo.source],mv.echo.name,2)
     }else if(p===2){
       s.boost=round+3
       event('渊潮回响','领域扩张 · 接下来 3 轮魔法伤害 ×1.5')
     }else{
       s.devour=true
       event('暴食','吞噬补给翻倍')
     }
   }else if(mv.echo&&mv.echo.heal){
     const gain=BattleRules.recover(b,mv.echo.power)
     event('复写',mv.echo.name+' · 本体 +'+gain+' HP')
     fx(b.id,b.id,'+'+gain,false);return true
   }
   return false
 }
 function modify(u,mv,t,amount){
   if(!s)return amount
   if(mv.rage)amount+=sum(2,8)
   if(u.shade===5&&mv.armor&&/科里维坦/.test(t.n))amount*=2
   if(u!==b)return amount
   if(mv.echo)amount+=sum(mv.ultimate?3:2,6)
   if(mv.tide&&check(t,'敏捷',24))amount=Math.ceil(amount/2)
   if((mv.ultimate||mv.concept)&&p===2&&!check(t,'感知',26)){
     const spell=strongest(t)
     if(spell)seal(t,spell.name,3)
     else if(t.mpMax){t.mpMax=Math.max(0,t.mpMax-5);t.mp=Math.min(t.mp,t.mpMax);event('法则侵蚀',t.n+' · 本场 MP 上限 −5')}
     if(mv.concept)return 0
   }
   if(mv.ultimate&&p===3&&!check(t,'敏捷',26)){
     t.buried=2;t.trueHit=true
     event('归葬',t.n+' 被拖入地下 · 失去 2 次行动')
     return Math.ceil(t.max*.25)
   }
   return amount
 }
 function strongest(a){
   return skills(a).filter(k=>magic(k)&&!k.passive).sort((x,y)=>cost(y)-cost(x))[0]
 }
 const cost=k=>k.fees?.find(([t])=>t==='mp')?.[1]||0
 function after(u,mv,t,lost){
   if(!s||!alive())return
   if(mv.armor){t.rend=Math.min(3,(t.rend||0)+1);event('破甲',t.n+' · 防御 −'+t.rend*2)}
   if(mv.scream&&!check(t,'感知',21)){t.confused=1;event('灵魂尖啸',t.n+' 混乱 1 次行动')}
   if(u!==b)return
   if(mv.echo&&!mv.ultimate){
     for(const e of mv.echo.atoms){
       if(['burn','bleed','poison'].includes(e.type)&&t.h)(t.dots??={})[e.type]={value:e.value,turns:e.turns}
       if(e.type==='lifesteal')BattleRules.recover(b,Math.floor(lost*e.value/100))
     }
   }
   if(p===2){
     if(mv.tide)s.leech=round
     BattleRules.recover(b,5+(mv.tide?Math.floor(lost*.2):0))
     if(mv.ray&&strongest(t))seal(t,strongest(t).name,1)
     if(mv.split&&!check(t,'体质',24)){t.split=round+1;event('万象裂解',t.n+' 下轮施法消耗翻倍')}
   }
   if(mv.sweep&&!check(t,'力量',22)){t.bound=true;event('触须横扫',t.n+' 击倒 · 无法换阵')}
   if(mv.acid){
     t.rend=Math.min(3,(t.rend||0)+1)
     const wear=Math.ceil(t.max*.02)
     t.max=Math.max(1,t.max-wear);t.h=Math.min(t.h,t.max)
     event('酸蚀',t.n+' · 防御 −2，本场 HP 上限 −'+wear)
   }
   if(mv.fear&&!check(t,'感知',24)){t.fright=round+1;event('恐惧',t.n+' 无法换阵')}
 }
 function bonusMove(u){
   if(!alive()||!u.h)return
   const pool=livingAllies().map(id=>units[id])
   if(!pool.length)return
   if(u===b&&p===2&&!s.overload&&s.chain!==round){
     s.chain=round
     const t=pool.find(a=>a.id===s.mark)||pool[0]
     const n=BattleRules.receive(t,Math.round((sum(3,8)+39)*1.3*(s.boost>=round?1.5:1)),b,false,'shield')
     BattleRules.recover(b,5+(s.leech===round?Math.floor(n*.2):0))
     event('瞬发连锁',t.n+' · 穿盾 −'+n+' HP')
     Tactics.state.cues.push({event:'chain',id:t.id,label:'连锁 −'+n})
   }
   if(u.shade===2){
     const t=pool.find(caster)
     if(t){t.disrupt=round+1;event('法则重构',t.n+' 下轮施法 50% 失败')}
   }
   if(u.shade===3){
     const t=pool.find(a=>a.mp)
     if(t){t.mp=Math.max(0,t.mp-10);BattleRules.recover(u,20);event('灵魂汲取',t.n+' 魔力流失 · 残壳回复')}
   }
 }
 function skip(a){
   if(!s||!a.h)return false
   if(a.buried||a.confused){
     if(a.buried)a.buried--;else a.confused--
     event('失去行动',a.n+' · 归葬或混乱');return true
   }
   return false
 }
 function warning(a,k){
   if(!alive()||k.passive)return ''
   const prev=s.repeat.get(a.id)
   if(p===1&&prev?.round===round-1&&prev.key===clean(k.name)+'@'+(BattleRules.hostile(k)?k.aoe?enemies().join(','):target:a.id))return '等价倒影 · 此招失效并反噬 50%'
   if(p===1&&s.copied.has(k.name))return '已复写 · 抗性 20% / 反伤 50%'
   if(p===2&&magic(k))return (s.warded.has(family(k))?'已解析 · 免疫':'首击减免 60%')+' · 施法失败 30%'
   if(p===3&&units[target]?.shade===4&&magic(k))return '绝对晶壁 · 免疫魔法'
   return ''
 }
 function report(){
   if(!s)return null
   return {drill:cfg.drill||undefined,phase:p,power:powers[p],law:laws[p],ultimate:ults[p],released:s.used,revived:s.revived,waves:s.waves,events:s.trace.slice()}
 }
 return {portrait:i=>shades[i-1][4],domains,active,owner,activate,hasSeal,interrupt,resist,immune:k=>s?.warded.has(family(k)),init,begin,update,onRound,restart,order,special,modify,after,bonusMove,incoming,damaged,magic,fees,cast,record,lock,skip,
  repeated,backlash,curse,rootCount,warning,report,check,titles,powers,laws,ults,
  get state(){return s},get phase(){return p},get boss(){return b},
  get locked(){return p===3&&alive()},get pending(){return !!s?.reboot}}
})()
