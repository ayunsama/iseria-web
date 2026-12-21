// Story-only battle state. Inventory and reserve snapshots remain local until settlement.
const fieldParty=(()=>{
 const slots=['主手','副手','头部','颈部','躯干','手部','足部','腰部','戒指']
 const slotOf=s=>s==='防具'?'躯干':s
 const dice=item=>{
   const m=/^(\d{1,2})d(\d{1,3})(?:\+(\d{1,2}))?$/i.exec(item?.面板效果?.攻击力)
   return m&&+m[1]>0&&+m[1]<=12&&+m[2]>=2&&+m[2]<=100?[+m[1],+m[2],+(m[3]||0)]:null
 }
 const armor=item=>{
   const n=Number(item?.面板效果?.防御值)
   return Number.isInteger(n)&&n>=0&&n<=50?n:0
 }
 const defense=(actor,eq)=>{
   const n=actor.防御值
   return (Number.isInteger(n)&&n>0?n:10)+slots.reduce((sum,k)=>sum+armor(eq[k]),0)
 }
 const equipped=actor=>{
   const eq={...actor.资产与能力?.装备栏}
   eq.躯干??=eq.防具
   delete eq.防具
   return eq
 }
 let eq,options,changes,roster
 function refresh(){
   hero.def=defense(cfg.hero,eq)
   weapons[0][0]=dice(eq.主手)?clean(eq.主手.物品名):'基础攻击'
 }
 function init(){
   eq=equipped(cfg.hero);changes={};options=[]
   for(const [name,item] of Object.entries(cfg.hero.资产与能力?.物品栏||{})){
     const slot=slotOf(item?.装备位)
     if(!slots.includes(slot)||!(item.数量>0)||(!armor(item)&&!(slot==='主手'&&dice(item))))continue
     options.push({name,slot,item:{物品名:name,面板效果:item.面板效果,品阶:item.品阶||'普通'}})
   }
   refresh()
   roster=cfg.party.map(([name,actor,skills,avatar],i)=>{
     const b=actor.基础状态
     let u
     if(i===0){
       u=ally
       u.n=clean(name);u.absent=false;u.dead=false
     }else{
       const id=units.length
       u=unit(id,clean(name),b.HP.当前,defense(actor,equipped(actor)),2)
       units.push(u)
     }
     u.h=u.before=b.HP.当前;u.max=b.HP.最大;u.def=defense(actor,equipped(actor));u.avatar=avatar||''
     if(u.avatar)art[u.id]=art['face'+u.id]=u.avatar
     u.skills=skills.map(s=>({...s,atoms:Array.isArray(s.atoms)?s.atoms.map(e=>({...e,type:e?.type??e?.effectType})):[]}));u.index=i;u.joined=true;u.weapon=dice(equipped(actor).主手);u.strategy=strategy
     for(const [k,key] of [['SP','sp'],['MP','mp'],[b.信仰之池?'信仰之池':'信仰','faith']]){
       const r=b[k]
       u[key]=Number.isSafeInteger(r?.当前)&&r.当前>=0&&r.当前<=(r.最大??r.当前)?r.当前:undefined
       u[key+'Max']=r?.最大??u[key]??0
     }
     return u
   })
   const parseDice=str=>{
     const m=/^(\d{1,2})d(\d{1,3})(?:\+(\d{1,2}))?$/i.exec(String(str||'').trim())
     return m&&+m[1]>0&&+m[1]<=12&&+m[2]>=2&&+m[2]<=100?[+m[1],+m[2],+(m[3]||0)]:null
   }
   for(const [i,f] of cfg.foes.entries()){
     let u=units[i+2]
     if(!u||u.absent)continue
     u.hit=Number.isFinite(f.hit)?f.hit:Math.max(6,Math.floor((u.def-10)*0.8)+5)
     u.atkDice=parseDice(f.atk)||null
     u.moves=Array.isArray(f.moves)?f.moves:null
     u.regen=Number(f.regen)||0
     u.auraDmg=Number(f.auraDmg)||0
     u.dmgReduce=Number(f.dmgReduce)||0
     u.lifesteal=Number(f.lifesteal)||0
     u.reflect=Number(f.reflect)||0
     u.immuneStun=!!f.immuneStun
     u.moveIdx=0
     if(f.boss){
       u.stage=1;u.next=3;u.limit=Number(f.breakLimit)||Math.max(1,Math.ceil(u.max*.25))
     }
   }
 }
 const slotIconMap={
   '主手':'assets/codex/svg/gear/01-sword.svg',
   '副手':'assets/codex/svg/gear/31-shield.svg',
   '头部':'assets/codex/svg/gear/35-helm.svg',
   '颈部':'assets/codex/svg/gear/49-chain.svg',
   '躯干':'assets/codex/svg/gear/39-cloth.svg',
   '手部':'assets/codex/svg/gear/39-cloth.svg',
   '足部':'assets/codex/svg/gear/44-boot.svg',
   '腰部':'assets/codex/svg/gear/46-bag.svg',
   '戒指':'assets/codex/svg/gear/47-ring.svg'
 }
 const tierOf=rank=>{
   const r=String(rank||'普通')
   if(/唯一|太古/.test(r))return {t:7,c:'#f2ce7c',bg:'#1b2232',lbl:r}
   if(/神话/.test(r))return {t:6,c:'#f0755c',bg:'#31181c',lbl:r}
   if(/传说|传奇/.test(r))return {t:5,c:'#f0bc52',bg:'#2c2214',lbl:r}
   if(/史诗/.test(r))return {t:4,c:'#bc84f0',bg:'#251933',lbl:r}
   if(/稀有|精良/.test(r))return {t:3,c:'#70acee',bg:'#15263a',lbl:r}
   if(/优良|上等/.test(r))return {t:2,c:'#7bc48a',bg:'#162922',lbl:r}
   if(/粗制|破旧/.test(r))return {t:0,c:'#8e8a80',bg:'#181c22',lbl:r}
   return {t:1,c:'#b8a98a',bg:'#172130',lbl:r}
 }
 function ensureStyle(){
   if(document.getElementById('fp-gear-style'))return
   const st=document.createElement('style')
   st.id='fp-gear-style'
   st.textContent=`
.fp-bar{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}
.fp-kpi{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:6px;background:#0c1522;border:1px solid #9d875955;font:12px/1.3 system-ui;color:#cbd5dc}
.fp-kpi b{color:#ffdf94;font:700 14px Georgia,serif}
.fp-kpi.is-off b{color:#9ca8b0}
.fp-kpi.is-ready b{color:#88dfd3}
.fp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 14px}
.fp-slot{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:7px;background:var(--fp-bg,#121c2a);border:1px solid #9d875938;border-left:3px solid var(--fp-c,#6c7680);min-width:0;text-align:left}
.fp-slot.is-empty{background:#0c141f;border:1px dashed #6b768045;opacity:.62}
.fp-slot.is-filled{box-shadow:inset 0 1px 0 rgba(255,244,210,.06)}
.fp-slot img{width:30px;height:30px;flex:none;object-fit:contain;padding:3px;border-radius:6px;background:#09101a;border:1px solid var(--fp-c,#58626b)}
.fp-slot-body{flex:1;min-width:0}
.fp-slot-top{display:flex;align-items:center;justify-content:space-between;gap:4px;font:11px/1.2 system-ui;color:#a9b4bd}
.fp-rank{font:700 10px/1.3 system-ui;padding:0 5px;border-radius:99px;border:1px solid var(--fp-c);color:var(--fp-c);white-space:nowrap}
.fp-slot-name{display:block;font:600 13px/1.35 Georgia,serif;color:#f5ebd4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.fp-slot.is-empty .fp-slot-name{color:#7c8791;font-weight:400;font-family:system-ui;font-size:12px}
.fp-slot-stat{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.fp-pill{display:inline-flex;padding:0 5px;border-radius:4px;font:600 10.5px/1.45 system-ui;background:#20344b;color:#9cd4ff;border:1px solid #4d78a655}
.fp-pill.is-atk{background:#3a2220;color:#ffb4a2;border-color:#c9685855}
.fp-pill.is-note{background:#1b222c;color:#9ba6b0;border-color:#68748044}
.fp-sec-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 7px;padding-bottom:4px;border-bottom:1px solid #9d875944;font:600 12.5px/1.3 system-ui;color:#ebcc89;letter-spacing:.05em}
.fp-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
button.fp-opt{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:7px;background:var(--fp-bg,#162334);border:1px solid #9d875955;border-left:3px solid var(--fp-c,#b8a98a);text-align:left;min-width:0}
button.fp-opt img{width:28px;height:28px;flex:none;object-fit:contain;padding:3px;border-radius:5px;background:#09101a;border:1px solid var(--fp-c)}
button.fp-opt span{flex:1;min-width:0}
button.fp-opt strong{display:block;font:600 13px/1.3 Georgia,serif;color:#f5ebd4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
button.fp-opt small{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;font:11px/1.3 system-ui;color:#b8c3cc}
.fp-note{margin-top:11px;padding:7px 10px;border-radius:6px;background:#0b131e;border:1px solid #9d875933;font:12px/1.55 system-ui;color:#9fb0bc}
.fp-empty{padding:12px;text-align:center;border-radius:6px;border:1px dashed #6b768055;font:12px/1.5 system-ui;color:#8fa0ac}
@media(max-width:600px){.fp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-opts{grid-template-columns:1fr}}
`
   document.head.appendChild(st)
 }
 function itemChips(item){
   const out=[]
   if(dice(item))out.push('<i class="fp-pill is-atk">攻击 '+clean(item.面板效果.攻击力)+'</i>')
   if(armor(item))out.push('<i class="fp-pill">防御 +'+armor(item)+'</i>')
   return out.join('')
 }
 function stats(item){
   return [dice(item)?item.面板效果.攻击力:'',armor(item)?'防御 +'+armor(item):''].filter(Boolean).join(' · ')||'仅展示'
 }
 function gearMenu(){
   if(busy||phase!=='fight')return
   if(!eq)eq={}
   if(!options)options=[]
   ensureStyle()
   const mainName=eq.主手?.物品名?clean(eq.主手.物品名):'基础攻击'
   const bar='<div class="fp-bar">'+
     '<span class="fp-kpi">防御值 <b>'+hero.def+'</b></span>'+
     '<span class="fp-kpi">主手 <b>'+mainName+'</b></span>'+
     '<span class="fp-kpi '+(bonus?'is-ready':'is-off')+'">附赠动作 <b>'+(bonus?'可用':'已消耗')+'</b></span>'+
   '</div>'
   const rows=slots.map(k=>{
     const it=eq[k]
     const nm=it?.物品名?clean(it.物品名):''
     if(!nm){
       return '<div class="fp-slot is-empty"><img src="'+slotIconMap[k]+'" alt=""><div class="fp-slot-body"><div class="fp-slot-top"><span>'+k+'</span></div><b class="fp-slot-name">未装备</b></div></div>'
     }
     const meta=tierOf(it.品阶)
     const chips=itemChips(it)||'<i class="fp-pill is-note">无战斗加成</i>'
     return '<div class="fp-slot is-filled" style="--fp-c:'+meta.c+';--fp-bg:'+meta.bg+'">'+
       '<img src="'+slotIconMap[k]+'" alt="">'+
       '<div class="fp-slot-body">'+
         '<div class="fp-slot-top"><span>'+k+'</span><i class="fp-rank">'+clean(meta.lbl)+'</i></div>'+
         '<b class="fp-slot-name" title="'+nm+'">'+nm+'</b>'+
         '<div class="fp-slot-stat">'+chips+'</div>'+
       '</div>'+
     '</div>'
   }).join('')
   const buttons=options.map(({slot,name,item},i)=>{
     const meta=tierOf(item.品阶)
     const equippedNow=eq[slot]?.物品名===name
     const disabled=!bonus||equippedNow
     return '<button class="fp-opt" style="--fp-c:'+meta.c+';--fp-bg:'+meta.bg+'" '+(disabled?'disabled':'')+' onclick="fieldParty.equip('+i+')">'+
       '<img src="'+slotIconMap[slot]+'" alt="">'+
       '<span><strong>'+clean(name)+'</strong><small><i class="fp-rank">'+clean(meta.lbl)+'</i><span>'+slot+'</span>'+itemChips(item)+(equippedNow?'<em>· 已着装</em>':'')+'</small></span>'+
     '</button>'
   }).join('')
   modal('装备 · 防御 '+hero.def,
     bar+
     '<div class="fp-grid">'+rows+'</div>'+
     '<div class="fp-sec-h"><span>可替换装备</span><small>'+(options.length?options.length+' 件可用':'无')+'</small></div>'+
     (buttons?'<div class="fp-opts">'+buttons+'</div>':'<div class="fp-empty">当前行囊没有带攻击骰或防御值的可替换装备</div>')+
     '<div class="fp-note">换装消耗本轮附赠动作，战斗结算时保存回存档；战斗内仅结算主手伤害骰与防御值，特殊词条暂不结算。</div>'
   )
 }
 function equip(i){
   const o=options[i]
   if(!o||!dlg.open||busy||!bonus||phase!=='fight'||eq[o.slot]?.物品名===o.name)return
   eq[o.slot]=o.item;changes[o.slot]=o.name;bonus=false;refresh()
   chronicle(hero.n+' 换装 · '+clean(o.name));dlg.close();paint()
 }
 function setStrategy(idx, strat){
   if(idx===-1){
     strategy=strat
     roster.forEach(u=>{u.strategy=strat})
     log('全队战术 · '+strat)
   }else{
     const u=roster[idx]
     if(!u)return
     u.strategy=strat
     if(u===ally)strategy=strat
     log(u.n+' · 战术切换为「'+strat+'」')
   }
   paint();tactics()
 }
 function squadPanel(){
   const allStrats=[
     ['均衡',11,'自动兼顾输出与低血量救援'],
     ['优先治疗',27,'队友受伤时优先施放治疗术'],
     ['集火',21,'全力输出当前锁定的敌方目标'],
     ['固守',26,'进入防御姿态，防御 +4']
   ]
   const squadCards=roster.map((u,i)=>{
     const st=u.strategy||strategy
     const actLabel=u.dead?'已阵亡':!u.h?'倒地濒危':plan(u).label
     const hpPct=u.max?Math.round(u.h/u.max*100):0
     const pills=allStrats.map(([name])=>
       '<button type="button" class="fp-pill'+(st===name?' is-on':'')+'" onclick="fieldParty.setStrategy('+i+',\''+name+'\')">'+(name==='优先治疗'?'治疗':name)+'</button>'
     ).join('')
     return '<div class="fp-mate-card'+(u.h<=0?' is-down':'')+'">'+
       '<div class="fp-mate-head">'+
         '<img src="'+(art['face'+u.id]||u.avatar||'')+'" alt="">'+
         '<div class="fp-mate-info">'+
           '<div class="fp-mate-top"><b>'+clean(u.n)+'</b><span class="fp-mate-def">防 '+ac(u)+'</span></div>'+
           '<div class="fp-mate-bars">'+
             '<span class="fp-b">HP <b>'+u.h+'/'+u.max+'</b><i style="width:'+hpPct+'%;--bc:#e87461"></i></span>'+
             (u.mp!=null?'<span class="fp-b">MP <b>'+u.mp+'/'+u.mpMax+'</b><i style="width:'+Math.round(u.mp/(u.mpMax||1)*100)+'%;--bc:#66cafa"></i></span>':'')+
             (u.sp!=null?'<span class="fp-b">SP <b>'+u.sp+'/'+u.spMax+'</b><i style="width:'+Math.round(u.sp/(u.spMax||1)*100)+'%;--bc:#73deb0"></i></span>':'')+
           '</div>'+
           '<div class="fp-mate-plan">下轮预计：<em>'+clean(actLabel)+'</em></div>'+
         '</div>'+
       '</div>'+
       '<div class="fp-mate-pills">'+pills+'</div>'+
     '</div>'
   }).join('')
   const globalCards=allStrats.map(([name,icon,note])=>
     '<button type="button" class="fp-gorder'+(strategy===name?' is-on':'')+'" onclick="fieldParty.setStrategy(-1,\''+name+'\')">'+
       glyph(icon)+'<span><b>全队 · '+name+'</b><small>'+note+'</small></span>'+
     '</button>'
   ).join('')
   return '<div class="fp-sec-h"><span>全队统一号令</span><small>不消耗回合 · 即时生效</small></div>'+
     '<div class="fp-gorders">'+globalCards+'</div>'+
     '<div class="fp-sec-h" style="margin-top:14px"><span>在场同伴独立指令</span><small>共 '+roster.length+' 名同伴同场参战</small></div>'+
     '<div class="fp-mates">'+squadCards+'</div>'
 }
 function reserves(){
   return squadPanel()
 }
 function swap(i){
   const u=roster[i]
   if(!u)return
   chronicle(u.n+' 已在战场队列中')
   dlg.close();paint()
 }
 const canShare=s=>['友方单体','队友','ally'].includes(s.target)
 function plan(actor){
   const me=actor||ally
   const st=me.strategy||strategy
   const friendlyList=[hero,...roster].filter(u=>!u.absent&&u.h>0&&u.h<u.max).sort((a,b)=>a.h/a.max-b.h/b.max)
   const patient=friendlyList[0]
   const usable=(me.skills||[]).filter(s=>!s.passive&&s.fees.length&&s.fees.every(([k,n])=>Number.isSafeInteger(n)&&n>=0&&me[k]>=n)&&validAtoms(s)&&s.atoms.length>=1)
   const heal=usable.find(s=>s.atoms.some(e=>e.type==='heal')&&(canShare(s)?patient:me.h<me.max))
   const recipient=heal&&canShare(heal)?patient:me
   const dmg=usable.find(s=>s.atoms.some(e=>e.type==='damage'))
   if(st==='固守'&&hero.h)return {guard:true,label:'防御'}
   if(st!=='集火'&&recipient&&(st==='优先治疗'||recipient.h*2<recipient.max)){
     if(heal)return {s:heal,u:recipient,label:clean(heal.name)+' → '+recipient.n}
   }
   const tid=st==='集火'&&living(target)?target:(enemies().sort((a,b)=>units[a].h-units[b].h)[0]??target)
   const u=units[tid]
   if(!u)return {guard:true,label:'待命'}
   return {s:dmg,u,label:(dmg?clean(dmg.name):'普攻')+' → '+u.n}
 }
 function move(actor){
   const me=actor||ally
   const {guard,s,u,label}=plan(me)
   if(guard){me.guard=true;log(me.n+' · 固守');return fx(me.id,me.id,'固守',false)}
   if(!s)return attack(me.id,u.id,'普攻',6,...(me.weapon||[1,6,2]))
   for(const [k,n] of s.fees)me[k]-=n
   const before=u.h
   const healAtom=s.atoms.find(e=>e.type==='heal')
   const dmgAtom=s.atoms.find(e=>e.type==='damage')
   if(healAtom&&isAlly(u.id)){
     u.h=Math.min(u.max,u.h+healAtom.value)
     chronicle(me.n+' · '+label+' +'+(u.h-before))
     return fx(me.id,u.id,'+'+(u.h-before),false)
   }
   let totalDmg=dmgAtom?dmgAtom.value:0
   if(totalDmg>0)harm(u,totalDmg,me.n+' · '+clean(s.name),me)
   for(const e of s.atoms){
     if(['burn','poison','bleed'].includes(e.type)&&u.h>0){
       u.dots=u.dots||{};u.dots[e.type]={v:e.value,t:e.turns}
     }else if(e.type==='lifesteal'&&totalDmg>0){
       const gain=Math.min(me.max-me.h,Math.floor(totalDmg*e.value/100))
       if(gain>0){me.h+=gain;log(me.n+' 汲取生命 +'+gain)}
     }
   }
   fx(me.id,u.id,'−'+Math.abs(before-u.h),true,{before,move:clean(s.name)})
 }
 function update(){
   for(const i of enemies()){
     const u=units[i]
     if(!u.stage)continue
     const stage=u.h*4<=u.max?3:u.h*2<=u.max?2:1
     if(stage>u.stage){u.stage=stage;chronicle(u.n+' 狂化 · 进入第 '+stage+' 压迫阶')}
     if(u.charging&&u.startHP-u.h>=u.limit){
       u.charging=false
       if(u.immuneStun){
         u.weakenedUlt=true;u.next=round+3
         chronicle(u.n+' 蓄力受阻（霸体免控 · 奥义威力削弱）')
       }else{
         u.stun=true;u.next=round+4
         chronicle(u.n+' 破韧 · 蓄力中断并陷入眩晕')
       }
     }
   }
 }
 function onRoundStart(){
   for(const i of enemies()){
     const u=units[i]
     if(!u||u.absent||!u.h)continue
     if(u.regen>0&&u.h<u.max){
       const gain=Math.min(u.max-u.h,u.regen)
       u.h+=gain
       chronicle(u.n+' 再生 · 恢复 '+gain+' HP')
     }
     if(u.auraDmg>0){
       const pool=livingAllies()
       for(const tid of pool){
         const t=units[tid]
         let dmg=u.auraDmg
         if(t===hero){const r=ward.receive(t,dmg);dmg=r.damage}
         t.h=Math.max(0,t.h-dmg)
         if(!t.h&&t===hero&&ward.rescue(t))chronicle(t.n+' 触发不屈复活 · HP '+t.h)
       }
       chronicle(u.n+' 领域暗蚀 · 全队受到 '+u.auraDmg+' 点真实伤害')
     }
   }
 }
 function intent(u){
   if(u.charging)return (u.immuneStun?'削弱奥义需 ':'打断蓄力需 ')+Math.max(0,u.limit-u.startHP+u.h)+' 伤害'
   if(round>=u.next)return '即将蓄力奥义'
   if(u.moves&&u.moves.length){
     const mv=u.moves[u.moveIdx%u.moves.length]
     return mv.name+(mv.aoe>1?' · 群体':'')
   }
   return '强力攻击'
 }
 function pickTargets(aoe){
   const pool=livingAllies().slice()
   for(let k=pool.length-1;k>0;k--){const r=Math.floor(Math.random()*(k+1));[pool[k],pool[r]]=[pool[r],pool[k]]}
   return pool.slice(0,Math.max(1,Math.min(aoe||1,pool.length)))
 }
 function bossMove(u,mv,scale=1){
   const targets=pickTargets(mv.aoe||1)
   const plus=mv.auto?99:(mv.hit??u.hit??(8+u.stage*2))
   const [n,sides,flat]=mv.dice||u.atkDice||[2,8,4+u.stage*2]
   if(targets.length===1){
     const tid=targets[0],before=units[tid].h
     attack(u.id,tid,mv.name,plus,n,sides,flat,scale,0,!!mv.breaks)
     const dealt=Math.max(0,before-units[tid].h)
     if(dealt>0&&u.lifesteal>0&&u.h>0){
       const heal=Math.min(u.max-u.h,Math.floor(dealt*u.lifesteal/100))
       if(heal>0){u.h+=heal;log(u.n+' 汲取生命 +'+heal)}
     }
     return
   }
   let totalDealt=0,hitsLog=[]
   for(const tid of targets){
     const b=units[tid],r=die(20),dc=ac(b),hit=mv.auto||r===20||r!==1&&r+plus>=dc,crit=!mv.auto&&r===20
     let dmg=0,before=b.h
     if(hit){
       const rolls=Array.from({length:n*(crit?2:1)},()=>die(sides))
       dmg=Math.max(1,Math.floor((rolls.reduce((x,y)=>x+y,0)+flat)*scale))
       if(round<=until&&dmg>4)dmg=4
       if(b===hero){
         const hitInfo=ward.receive(b,dmg);dmg=hitInfo.damage
         if(hitInfo.reflected)harm(u,hitInfo.reflected,'反伤')
       }
       b.h=Math.max(0,b.h-dmg)
       if(mv.breaks)b.weak=2
       if(b===hero&&!b.h&&rewind){rewind=false;b.h=Math.ceil(b.max/2);chronicle('月冕回溯 · HP '+b.h)}
       else if(b===hero&&ward.rescue(b)){chronicle(b.n+' 勇者权能·不屈复活 · HP '+b.h)}
       else if(!b.h)events.push(b.n+'倒地')
       totalDealt+=Math.max(0,before-b.h)
       hitsLog.push(b.n+' −'+dmg)
     }else hitsLog.push(b.n+' 闪避')
   }
   if(totalDealt>0&&u.lifesteal>0&&u.h>0){
     const heal=Math.min(u.max-u.h,Math.floor(totalDealt*u.lifesteal/100))
     if(heal>0){u.h+=heal;log(u.n+' 渊术吸血 +'+heal)}
   }
   const summary=u.n+' 施放【'+mv.name+'】→ '+hitsLog.join(' / ')
   notice=lastImpact=summary
   feedback={actor:u.n,move:mv.name,target:'全队',crit:false,hit:totalDealt>0,dmg:totalDealt,icon:23,state:''}
   chronicle(summary)
   fx(u.id,targets[0],totalDealt?'群体 −'+totalDealt:'未命中',totalDealt>0,{before:units[targets[0]].h,move:mv.name})
 }
 function boss(u){
   if(u.weakenedUlt){
     u.weakenedUlt=false
     const ult=(u.moves||[]).find(m=>m.ultimate)||{name:'受阻奥义',dice:[4,8,8],aoe:4,auto:true}
     return bossMove(u,{...ult,name:ult.name+'（削弱）'},0.55)
   }
   if(!u.charging&&round>=u.next){
     u.charging=true;u.startHP=u.h
     chronicle(u.n+' 开始蓄力！下次行动前造成 '+u.limit+' 伤害可'+(u.immuneStun?'削弱奥义威力':'破韧打断'))
     return fx(u.id,u.id,'蓄力奥义',false)
   }
   if(u.charging){
     u.charging=false;u.next=round+3
     const ult=(u.moves||[]).find(m=>m.ultimate)||{name:'蓄力重击',dice:u.atkDice||[3,10,8],aoe:2,auto:false}
     return bossMove(u,ult,1)
   }
   const normals=(u.moves||[]).filter(m=>!m.ultimate)
   if(normals.length){
     const mv=normals[u.moveIdx%normals.length]
     u.moveIdx++
     return bossMove(u,mv,1)
   }
   const pool=livingAllies()
   const tgt=pool.length?pool[Math.floor(Math.random()*pool.length)]:1
   const [n,sides,flat]=u.atkDice||[1,8,2*u.stage]
   attack(u.id,tgt,'强袭',u.hit??(6+u.stage*2),n,sides,flat)
 }
 function finish(r){
   r.weapon=weapons[0][0];r.offhand=clean(eq.副手?.物品名);r.changes=changes
   r.party=roster.filter(u=>u.joined).map(u=>({index:u.index,name:u.n,hpBefore:u.before,hpAfter:u.h,mpAfter:u.mp,spAfter:u.sp,faithAfter:u.faith}))
   r.companion=roster.map(u=>u.n).join('、')||null
 }
 return {init,gearMenu,equip,reserves,squadPanel,setStrategy,swap,plan,move,update,onRoundStart,intent,boss,finish,roll:()=>dice(eq?.主手)}
})()
