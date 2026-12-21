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
 return {init,gearMenu,equip,reserves,swap,plan,move,update,intent,boss,finish,roll:()=>dice(eq?.主手)}
})()
