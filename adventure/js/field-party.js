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
     const u=i?{...ally,n:clean(name)}:ally,b=actor.基础状态
     u.h=u.before=b.HP.当前;u.max=b.HP.最大;u.def=defense(actor,equipped(actor));u.avatar=avatar||''
     u.skills=skills.map(s=>({...s,atoms:Array.isArray(s.atoms)?s.atoms.map(e=>({...e,type:e?.type??e?.effectType})):[]}));u.index=i;u.joined=!i;u.weapon=dice(equipped(actor).主手)
     for(const [k,key] of [['SP','sp'],['MP','mp'],[b.信仰之池?'信仰之池':'信仰','faith']]){
       const r=b[k]
       u[key]=Number.isSafeInteger(r?.当前)&&r.当前>=0&&r.当前<=(r.最大??r.当前)?r.当前:undefined
       u[key+'Max']=r?.最大??u[key]??0
     }
     return u
   })
   for(const [i,f] of cfg.foes.entries())if(f.boss){
     let u=units[i+2];u.stage=1;u.next=2;u.limit=Math.max(1,Math.ceil(u.max*.15))
   }
 }
 function stats(item){
   return [dice(item)?item.面板效果.攻击力:'',armor(item)?'防御 +'+armor(item):''].filter(Boolean).join(' · ')||'仅展示'
 }
 function gearMenu(){
   if(busy||phase!=='fight')return
   const rows=slots.map(k=>'<div class="row spread"><b>'+k+'　'+clean(eq[k]?.物品名||'—')+'</b><small>'+(eq[k]?stats(eq[k]):'')+'</small></div>').join('')
   const buttons=options.map(({slot,name,item},i)=>'<button '+(!bonus||eq[slot]?.物品名===name?'disabled':'')+' onclick="fieldParty.equip('+i+')">'+slot+' · '+clean(name)+'　'+stats(item)+'</button>').join('')
   modal('装备 · 防御 '+hero.def,rows+'<p>换装消耗本轮附赠动作，结算时保存。仅计算主手伤害骰与防御值，特殊词条暂不结算。</p><div class="row wrap">'+(buttons||'没有可替换的面板装备')+'</div>')
 }
 function equip(i){
   const o=options[i]
   if(!o||!dlg.open||busy||!bonus||phase!=='fight'||eq[o.slot]?.物品名===o.name)return
   eq[o.slot]=o.item;changes[o.slot]=o.name;bonus=false;refresh()
   chronicle(hero.n+' 换装 · '+clean(o.name));dlg.close();paint()
 }
 function reserves(){
   return '<p>轮换消耗附赠动作，替补沿用同伴行动位。</p>'+roster.map((u,i)=>'<button '+(!bonus||u===ally||!u.h?'disabled':'')+' onclick="fieldParty.swap('+i+')">'+u.n+' '+u.h+'/'+u.max+' HP</button>').join(' ')
 }
 function swap(i){
   const u=roster[i]
   if(!dlg.open||!bonus||busy||phase!=='fight'||!u?.h||u===ally)return
   bonus=false;ally.guard=false;ally=units[0]=u;u.joined=true
   if(u.avatar)art[0]=art.face0=u.avatar
   chronicle(u.n+' 替补上场');dlg.close();paint()
 }
 const canShare=s=>['友方单体','队友','ally'].includes(s.target)
 function plan(){
   const patient=[hero,ally].filter(u=>u.h>0&&u.h<u.max).sort((a,b)=>a.h/a.max-b.h/b.max)[0]
   const usable=ally.skills.filter(s=>!s.passive&&s.fees.length&&s.fees.every(([k,n])=>Number.isSafeInteger(n)&&n>=0&&ally[k]>=n)&&validAtoms(s)&&s.atoms.length===1)
   const heal=usable.find(s=>s.atoms[0].type==='heal'&&(canShare(s)?patient:ally.h<ally.max))
   const recipient=heal&&canShare(heal)?patient:ally
   const dmg=usable.find(s=>s.atoms[0].type==='damage')
   if(strategy==='固守'&&hero.h)return {guard:true,label:'防御'}
   if(strategy!=='集火'&&recipient&&(strategy==='优先治疗'||recipient.h*2<recipient.max)){
     if(heal)return {s:heal,u:recipient,label:clean(heal.name)+' → '+recipient.n}
   }
   const u=units[mateTarget()]
   return {s:dmg,u,label:(dmg?clean(dmg.name):'普攻')+' → '+u.n}
 }
 function move(){
   const {guard,s,u,label}=plan()
   if(guard){ally.guard=true;log(ally.n+' · 固守');return fx(0,0,'固守',false)}
   if(!s)return attack(0,u.id,'普攻',5,...(ally.weapon||[1,6,2]))
   for(const [k,n] of s.fees)ally[k]-=n
   const value=s.atoms[0].value,before=u.h
   if(u.id<2){u.h=Math.min(u.max,u.h+value);chronicle(ally.n+' · '+label+' +'+(u.h-before))}
   else harm(u,value,ally.n+' · '+clean(s.name))
   fx(0,u.id,(u.id<2?'+':'−')+Math.abs(before-u.h),u.id>1,u.id<2?null:{before,move:clean(s.name)})
 }
 function update(){
   for(const i of enemies()){
     const u=units[i]
     if(!u.stage)continue
     const stage=u.h*4<=u.max?3:u.h*2<=u.max?2:1
     if(stage>u.stage){u.stage=stage;u.next=Math.min(round,u.next);chronicle(u.n+' 进入第 '+stage+' 阶段')}
     if(u.charging&&u.startHP-u.h>=u.limit){
       u.charging=false;u.stun=true;u.next=round+2;chronicle(u.n+' 破韧 · 蓄力中断')
     }
   }
 }
 function intent(u){
   if(u.charging)return '打断还需 '+(u.limit-u.startHP+u.h)+' 伤害'
   return round>=u.next?'准备蓄力':'普通攻击'
 }
 function boss(u){
   if(!u.charging&&round>=u.next){
     u.charging=true;u.startHP=u.h;chronicle(u.n+' 蓄力 · 下次行动前造成 '+u.limit+' 伤害可打断');return fx(u.id,u.id,'蓄力',false)
   }
   const heavy=u.charging
   if(heavy){u.charging=false;u.next=round+(u.stage===3?1:2)}
   attack(u.id,living(1)?1:0,heavy?'蓄力重击':'压制',4+u.stage,heavy?2:1,8,2*u.stage)
 }
 function finish(r){
   r.weapon=weapons[0][0];r.offhand=clean(eq.副手?.物品名);r.changes=changes
   r.party=roster.filter(u=>u.joined).map(u=>({index:u.index,name:u.n,hpBefore:u.before,hpAfter:u.h,mpAfter:u.mp,spAfter:u.sp,faithAfter:u.faith}))
   r.companion=ally.absent?null:ally.n
 }
 return {init,gearMenu,equip,reserves,swap,plan,move,update,intent,boss,finish,roll:()=>dice(eq.主手)}
})()
