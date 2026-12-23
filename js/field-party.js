// Story-only battle state: multi-ally, multi-enemy, passives, consumables, and Boss AI.
const fieldParty=(()=>{
 const slots=['主手','副手','头部','颈部','躯干','手部','足部','腰部','戒指']
 const slotOf=s=>s==='防具'?'躯干':s
 const parseDice=str=>{
   const m=/(\d{1,2})\s*[dD]\s*(\d{1,3})(?:\s*[+＋]\s*(\d{1,3}))?/.exec(String(str||'').trim())
   return m&&+m[1]>0&&+m[1]<=12&&+m[2]>=2&&+m[2]<=100?[+m[1],+m[2],+(m[3]||0)]:null
 }
 const dice=item=>parseDice(item?.面板效果?.攻击力)
 const armor=item=>{
   const n=Number(item?.面板效果?.防御值)
   return Number.isInteger(n)&&n>=0&&n<=50?n:0
 }
 const defense=(actor,eq)=>{
   const n=actor?.防御值
   return (Number.isInteger(n)&&n>0?n:10)+slots.reduce((sum,k)=>sum+armor(eq[k]),0)
 }
 const equipped=actor=>{
   const eq={...actor?.资产与能力?.装备栏}
   eq.躯干??=eq.防具
   delete eq.防具
   return eq
 }
 const attrVal=(actor,key)=>{
   const a=actor?.基础属性||actor?.属性||actor?.attrs||actor?.基础状态?.属性||{}
   const raw=a[key]
   const n=typeof raw==='object'?Number(raw?.当前??raw?.基础??raw?.值):Number(raw)
   return Number.isFinite(n)&&n>0?n:12
 }
 const levelOf=actor=>{
   const b=actor?.基础状态||{}
   const lv=Number(b.总等级??actor?.lv??actor?.等级)
   return Number.isFinite(lv)&&lv>0?lv:Math.max(1,Math.round(((b.HP?.最大||30)/20)))
 }
 const initModOf=actor=>{
   if(Number.isFinite(actor?.init))return actor.init
   return Math.max(-2,Math.min(12,Math.floor((attrVal(actor,'敏捷')-10)/2)))
 }
 const hitBonusOf=(actor,eq)=>{
   if(Number.isFinite(actor?.命中))return actor.命中
   const wHit=Number(eq?.主手?.面板效果?.命中)
   const str=attrVal(actor,'力量'),agi=attrVal(actor,'敏捷'),intel=attrVal(actor,'智力')
   const best=Math.max(str,agi,intel)
   const lv=levelOf(actor)
   const base=Math.floor((best-10)/2)+Math.floor(lv/2)+4
   return Math.max(5,Math.min(24,base+(Number.isFinite(wHit)?wHit:0)))
 }
 const buildUnitWard=skills=>{
   const stats={}
   for(const s of (skills||[])){
     if(!s.passive||!validAtoms(s))continue
     for(const e of s.atoms){
       if(['stat_amp','lifesteal'].includes(e.type))continue
       if(e.type==='revive'){
         if(!stats.revive||e.value2>stats.revivePct){stats.revive=e.value;stats.revivePct=e.value2}
       }else if(e.type==='dmg_cap_pct')stats[e.type]=Math.min(stats[e.type]||100,e.value)
       else stats[e.type]=(stats[e.type]||0)+e.value
     }
   }
   const w=protection(stats);w.refresh()
   return {stats,ward:w}
 }

 let eq,options,changes,roster,consumables,consumedMap

 function refresh(){
   Relics.equip(hero,eq)
   hero.def=defense(cfg.hero,eq)
   hero.hitBonus=hitBonusOf(cfg.hero,eq)
   weapons[0][0]=dice(eq.主手)?clean(eq.主手.物品名):'基础攻击'
   weapons[0][1]=hero.hitBonus
 }

 function init(){
   eq=equipped(cfg.hero);changes={};options=[];consumedMap=Object.create(null)
   consumables=(cfg.consumables||[]).map(c=>({...c}))
   for(const [name,item] of Object.entries(cfg.hero.资产与能力?.物品栏||{})){
     const slot=slotOf(item?.装备位)
     if(!slots.includes(slot)||!(item.数量>0)||(!armor(item)&&!(slot==='主手'&&dice(item))))continue
     options.push({name,slot,item:{传奇词条:item.传奇词条,物品名:name,面板效果:item.面板效果,品阶:item.品阶||'普通'}})
   }
   Relics.equip(hero,eq)
   hero.mod=initModOf(cfg.hero)+(Relics.has(hero,'迅捷')?3:0)
   hero.init=hero.r+hero.mod
   hero.cds=Object.create(null)
   refresh()

   // Init all allies simultaneously
   roster=(cfg.party||[]).map(([name,actor,skills,avatar],i)=>{
     const b=actor.基础状态,aEq=equipped(actor),mod=initModOf(actor)+(aEq.头部?.品阶==='传说'&&aEq.头部.传奇词条==='迅捷'?3:0)
     let u
     if(i===0){
       u=ally
       u.n=clean(name);u.absent=false;u.dead=false;u.side='ally';u.mod=mod;u.init=u.r+mod
     }else{
       const id=units.length
       u=unit(id,clean(name),b.HP.当前,defense(actor,aEq),mod,'ally')
       units.push(u)
     }
     Relics.equip(u,aEq)
     u.h=u.before=b.HP.当前;u.max=b.HP.最大;u.def=defense(actor,aEq);u.avatar=avatar||''
     art[u.id]=art['face'+u.id]=u.avatar||art.face0
     u.skills=(skills||[]).map(s=>({...s,atoms:Array.isArray(s.atoms)?s.atoms.map(e=>({...e,type:e?.type??e?.effectType})):[]}))
     u.index=i;u.joined=true;u.weapon=dice(aEq.主手);u.weaponName=clean(aEq.主手?.物品名);u.hitBonus=hitBonusOf(actor,aEq)
     u.strategy=strategy;u.cds=Object.create(null);u.skillCursor=0
     const pw=buildUnitWard(u.skills)
     u.passiveStats=pw.stats;u.ward=pw.ward
     for(const [k,key] of [['SP','sp'],['MP','mp'],[b.信仰之池?'信仰之池':'信仰','faith']]){
       const r=b[k]
       u[key]=Number.isSafeInteger(r?.当前)&&r.当前>=0&&r.当前<=(r.最大??r.当前)?r.当前:undefined
       u[key+'Max']=r?.最大??u[key]??0
     }
     return u
   })

   // Init all enemies (supports 1..6+)
   for(const [i,f] of (cfg.foes||[]).entries()){
     let u
     if(i<2){
       u=units[i+2]
       u.side='foe'
     }else{
       const id=units.length
       u=unit(id,clean(f.name),+f.hp[1],f.def,1,'foe')
       u.max=+f.hp[2];u.before=u.h
       const img=parent.ISERIA_VISUALS?.resolveEnemyImage(u.n)
       art[id]=art['face'+id]=img||art.face2
       units.push(u)
     }
     if(!u||u.absent)continue
     u.hit=Number.isFinite(f.hit)?f.hit:Math.max(6,Math.floor((u.def-10)*0.8)+5)
     u.kind=f.kind
     u.atkDice=parseDice(f.atk)||null
     u.moves=Array.isArray(f.moves)?f.moves:null
     u.regen=Number(f.regen)||0
     u.auraDmg=Number(f.auraDmg)||0
     u.dmgReduce=Number(f.dmgReduce)||0
     u.lifesteal=Number(f.lifesteal)||0
     u.reflect=Number(f.reflect)||0
     u.elite=!!f.elite;u.weakness=clean(f.weakness);u.immuneStun=!!f.immuneStun
     u.moveIdx=0
     u.omnis=f.omnis||(/奥姆尼斯/.test(u.n)&&!/渊神|IF|前传/.test(u.n)?cfg.phaseNum:0)
     if(f.boss){
       u.stage=1;u.next=3;u.limit=Number(f.breakLimit)||Math.max(1,Math.ceil(u.max*.25))
     }
   }
   Omnis.init()
 }

 const slotIconMap={
   '主手':'assets/codex/svg/gear/01-sword.svg','副手':'assets/codex/svg/gear/31-shield.svg',
   '头部':'assets/codex/svg/gear/35-helm.svg','颈部':'assets/codex/svg/gear/49-chain.svg',
   '躯干':'assets/codex/svg/gear/39-cloth.svg','手部':'assets/codex/svg/gear/39-cloth.svg',
   '足部':'assets/codex/svg/gear/44-boot.svg','腰部':'assets/codex/svg/gear/46-bag.svg',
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
.fp-slot-name{display:block;margin-top:2px;font:700 13px/1.25 Georgia,serif;color:#f5ebd6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fp-slot.is-empty .fp-slot-name{font-weight:400;color:#73808c}
.fp-slot-stat{margin-top:3px;display:flex;flex-wrap:wrap;gap:4px;font:11px/1.2 system-ui;color:#9cc2db}
.fp-chip{padding:1px 5px;border-radius:4px;background:#09101a;border:1px solid #8cb8d833;color:#d6e7f4}
.fp-chip.is-atk{border-color:#e8a25855;color:#ffd093}
.fp-chip.is-def{border-color:#6bc09255;color:#9ae6bc}
.fp-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}
.fp-opt{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:7px;background:var(--fp-bg,#142030);border:1px solid var(--fp-c,#7d8996);text-align:left;min-width:0}
.fp-opt img{width:28px;height:28px;flex:none;object-fit:contain;padding:2px;border-radius:5px;background:#09101a;border:1px solid var(--fp-c,#7d8996)}
.fp-opt span{flex:1;min-width:0}
.fp-opt strong{display:block;font:700 13px/1.25 Georgia,serif;color:#f7eed9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fp-opt small{display:flex;flex-wrap:wrap;gap:5px;margin-top:3px;font:11px/1.2 system-ui;color:#b2c0cc}
.fp-note{margin-top:12px;padding-top:10px;border-top:1px solid #9d875933;font:12px/1.55 system-ui;color:#9aa8b3}
.fp-empty{padding:12px;border-radius:6px;background:#0b131e;border:1px dashed #9d875944;font:12.5px/1.5 system-ui;color:#93a1ad;text-align:center}
@media(max-width:640px){.fp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fp-opts{grid-template-columns:1fr}}`
   document.head.append(st)
 }
 function itemChips(item){
   const out=[]
   if(item?.面板效果?.攻击力)out.push('<span class="fp-chip is-atk">攻 '+clean(item.面板效果.攻击力)+'</span>')
   if(armor(item))out.push('<span class="fp-chip is-def">防 +'+armor(item)+'</span>')
   const key=item?.传奇词条
   const pool=Object.values(LegendAffixes).find(pool=>typeof key==='string'&&Object.hasOwn(pool,key))
   if(pool)out.push('<span class="fp-chip" title="'+pool[key]+'">✦ '+key+'</span>')
   return out.join('')
 }
 let _selItem=0,_hoverGear=-1,_selSlot='主手'
 function gearPreviewHtml(){
   const curDef=defense(cfg.hero,eq)
   const curHit=hitBonusOf(cfg.hero,eq)
   const curAtk=clean(eq.主手?.面板效果?.攻击力||'1d8+4')
   const cand=_hoverGear>=0?options[_hoverGear]:null
   const nextEq=cand?{...eq,[cand.slot]:cand.item}:eq
   const nextDef=defense(cfg.hero,nextEq)
   const nextHit=hitBonusOf(cfg.hero,nextEq)
   const nextAtk=clean(nextEq.主手?.面板效果?.攻击力||'1d8+4')
   const diffRow=(lbl,oldV,newV)=>{
     const d=newV-oldV
     const cls=d>0?'is-up':d<0?'is-down':''
     return '<div class="rm-diff-row"><span>'+lbl+'</span><em>'+oldV+'</em><i>→</i><b class="'+cls+'">'+newV+(d?' ('+(d>0?'+':'')+d+')':'')+'</b></div>'
   }
   const showItem=cand?cand.item:eq[_selSlot]
   const affixKey=showItem?.传奇词条
   const affixPool=Object.values(LegendAffixes).find(p=>typeof affixKey==='string'&&Object.hasOwn(p,affixKey))
   const effText=affixPool?'✦ '+affixKey+'：'+affixPool[affixKey]:showItem?.物品名?(itemChips(showItem)?'已附带面板数值加成':'常驻装备，无额外词条'):'当前槽位为空，悬停右侧备选装备预览属性变化'
   return '<div class="rm-effect-hero">'+
       '<small>'+(cand?'换装预览 · '+clean(cand.name):'当前着装 · '+_selSlot)+'</small>'+
       '<strong>'+clean(showItem?.物品名||'空槽位')+'</strong>'+
       '<p>'+effText+'</p>'+
     '</div>'+
     '<div class="rm-equip-hero">'+
       '<img src="'+(art.face1||'')+'" alt="">'+
       '<div><h3>'+clean(hero.n)+'</h3><small>悬停右侧备选装备预览绿升红降 Diff</small></div>'+
     '</div>'+
     '<div class="rm-diff-table">'+
       diffRow('防御值',curDef,nextDef)+
       diffRow('主手命中',curHit,nextHit)+
       '<div class="rm-diff-row"><span>主手骰面</span><em>'+curAtk+'</em><i>→</i><b class="'+(nextAtk!==curAtk?'is-gold':'')+'">'+nextAtk+'</b></div>'+
     '</div>'+
     '<div class="dlg-actions"><button type="button" onclick="dlg.close()">返回战场</button></div>'
 }
 function hoverGear(idx,slot){
   if(slot)_selSlot=slot
   _hoverGear=idx
   const box=$('fp-gear-insp')
   if(box)box.innerHTML=gearPreviewHtml()
 }
 function gearMenu(){
   if(busy||phase!=='fight')return
   ensureStyle()
   _hoverGear=-1
   const rows=slots.map(k=>{
     const it=eq[k],filled=!!(it&&it.物品名)
     const meta=tierOf(filled?it.品阶:'普通')
     const nm=filled?clean(it.物品名):'空槽'
     return '<button type="button" class="rm-slot-row'+(k===_selSlot?' is-sel':'')+(filled?'':' is-empty')+'" onmouseenter="fieldParty.hoverGear(-1,\''+k+'\')" onclick="fieldParty.hoverGear(-1,\''+k+'\')">'+
       '<span class="rm-slot-k">'+k+'</span>'+
       '<img src="'+slotIconMap[k]+'" alt="">'+
       '<b class="rm-slot-v" style="color:'+(filled?meta.c:'#7c8894')+'">'+nm+'</b>'+
       '<span class="rm-slot-s">'+(filled?(armor(it)?'防 +'+armor(it):it.面板效果?.攻击力?clean(it.面板效果.攻击力):''):'')+'</span>'+
     '</button>'
   }).join('')
   const buttons=options.map(({slot,name,item},i)=>{
     const meta=tierOf(item.品阶)
     const equippedNow=eq[slot]?.物品名===name
     const disabled=!bonus||equippedNow
     return '<button type="button" class="fp-opt rm-gear-cand" '+(disabled?'disabled':'')+' onmouseenter="fieldParty.hoverGear('+i+',\''+slot+'\')" onmouseleave="fieldParty.hoverGear(-1,\''+slot+'\')" onclick="fieldParty.equip('+i+')">'+
       '<img src="'+slotIconMap[slot]+'" alt="">'+
       '<span class="rm-row-main"><strong style="color:'+meta.c+'">'+clean(name)+'</strong><small>'+slot+(equippedNow?' · 已着装':'')+'</small></span>'+
       '<span class="rm-gear-stat">'+(item.面板效果?.攻击力?clean(item.面板效果.攻击力):'')+(armor(item)?' 防+'+armor(item):'')+'</span>'+
     '</button>'
   }).join('')
   modal('武装切换 · '+(bonus?'附赠动作可用':'本轮附赠已用'),
     '<div class="rm-md">'+
       '<div class="rm-pane rm-pane-left" id="fp-gear-insp">'+gearPreviewHtml()+'</div>'+
       '<div class="rm-pane rm-pane-right">'+
         '<div class="fp-sec-h"><span>当前装备槽位</span><small>悬停查看词条</small></div>'+
         '<div class="rm-slot-list">'+rows+'</div>'+
         '<div class="fp-sec-h" style="margin-top:8px"><span>可替换装备</span><small>'+(options.length?options.length+' 件可用 · 点击换装':'无')+'</small></div>'+
         (buttons?'<div class="rm-tray-list">'+buttons+'</div>':'<div class="fp-empty">当前行囊没有可替换装备</div>')+
       '</div>'+
     '</div>'
   )
 }
 function equip(i){
   const o=options[i]
   if(!o||!dlg.open||busy||!bonus||phase!=='fight'||eq[o.slot]?.物品名===o.name)return
   eq[o.slot]=o.item;changes[o.slot]=o.name;bonus=false;refresh()
   chronicle(hero.n+' 换装 · '+clean(o.name));dlg.close();paint()
 }
 const useful=c=>[['hp','h','max'],['mp','mp','mpMax'],['sp','sp','spMax'],['faith','faith','faithMax']].some(([key,v,m])=>c[key]>0&&hero[v]!=null&&hero[v]<hero[m])
 function itemInspectorHtml(idx){
   const c=consumables[idx]
   if(!c)return '<div class="dlg-empty"><b>行囊暂无可用战斗补给</b>在旅途中购买疗伤药、星露或圣水后即可在此随时饮用。</div>'
   const out=c.qty<=0,full=!useful(c)
   const reason=out?'已用尽':!bonus?'本轮附赠已用':full?'状态已满':''
   const icon=c.mp>0&&!c.hp?6:c.faith>0&&!c.hp?27:5
   const effParts=[]
   if(c.hp>0)effParts.push('+'+c.hp+' HP')
   if(c.mp>0)effParts.push('+'+c.mp+' MP')
   if(c.sp>0)effParts.push('+'+c.sp+' SP')
   if(c.faith>0)effParts.push('+'+c.faith+' 信仰')
   const barRow=(lbl,cur,max,gain,cls)=>{
     if(!max)return ''
     const pct=Math.max(0,Math.min(100,cur/max*100))
     const realGain=gain>0?Math.min(max-cur,gain):0
     const gPct=realGain/max*100
     return '<div class="rm-prev-bar is-'+cls+'"><div class="rm-res-top"><span>'+lbl+'</span><b>'+cur+'/'+max+(realGain>0?' <em class="delta-heal">+'+realGain+'</em>':'')+'</b></div><div class="rm-res-trk"><i style="width:'+pct+'%"></i>'+(gPct>0?'<span class="ghost-heal" style="left:'+pct+'%;width:'+gPct+'%"></span>':'')+'</div></div>'
   }
   return '<div class="rm-effect-hero">'+
       '<small>即时效果 · 饮用预演</small>'+
       '<strong>'+(effParts.join(' · ')||clean(c.desc))+'</strong>'+
       '<p>'+clean(c.desc)+'</p>'+
     '</div>'+
     '<div class="rm-insp-head">'+glyph(icon)+
       '<div class="rm-insp-meta"><h3>'+clean(c.name)+'</h3><div class="sk-tags"><span class="sk-tag">持有 × '+c.qty+'</span><span class="sk-tag">附赠动作</span></div></div>'+
     '</div>'+
     '<div class="rm-item-preview-card">'+
       '<img src="'+(art.face1||'')+'" alt="">'+
       '<div class="rm-item-preview-bars">'+
         '<b>'+clean(hero.n)+' · 预备回复进度条</b>'+
         barRow('HP',hero.h,hero.max,c.hp||0,'hp')+
         (hero.mp!=null&&hero.mpMax?barRow('MP',hero.mp,hero.mpMax,c.mp||0,'mp'):'')+
         (hero.sp!=null&&hero.spMax?barRow('SP',hero.sp,hero.spMax,c.sp||0,'sp'):'')+
         (hero.faith!=null&&hero.faithMax?barRow('信仰',hero.faith,hero.faithMax,c.faith||0,'faith'):'')+
       '</div>'+
     '</div>'+
     '<div class="dlg-actions"><button type="button" onclick="dlg.close()">返回战场</button><button type="button" class="gold" '+(reason?'disabled':'')+' onclick="fieldParty.useConsumable('+idx+')">'+(reason||'立即使用 ›')+'</button></div>'
 }
 function previewItem(idx){
   _selItem=idx
   const box=$('fp-item-insp');if(box)box.innerHTML=itemInspectorHtml(idx)
   dlg.querySelectorAll('.tray .folio').forEach((el,k)=>el.classList.toggle('is-sel',k===idx))
 }
 function itemMenu(){
   if(busy||phase!=='fight')return
   const defIdx=consumables.findIndex(c=>c.qty>0&&useful(c))
   _selItem=defIdx>=0?defIdx:0
   const tiles=consumables.map((c,i)=>{
     const out=c.qty<=0,full=!useful(c)
     const reason=out?'已用尽':!bonus?'附赠已用':full?'已满':''
     const icon=c.mp>0&&!c.hp?6:c.faith>0&&!c.hp?27:5
     return '<button type="button" class="folio rm-skill-row'+(i===_selItem?' is-sel':'')+(reason?' is-dim':'')+'" onmouseenter="fieldParty.previewItem('+i+')" onclick="fieldParty.previewItem('+i+')">'+
       glyph(icon)+
       '<span class="rm-row-main"><b class="rm-row-title">'+clean(c.name)+'</b></span>'+
       '<strong class="rm-item-cnt">: '+c.qty+'</strong>'+
     '</button>'
   }).join('')
   modal('随身背包 · '+(bonus?'附赠动作可用':'本轮附赠已用'),
     '<div class="rm-md">'+
       '<div class="rm-pane rm-pane-left" id="fp-item-insp">'+itemInspectorHtml(_selItem)+'</div>'+
       '<div class="rm-pane rm-pane-right">'+
         '<div class="fp-sec-h"><span>随身补给清单</span><small>悬停左侧即刻预演血条涨落</small></div>'+
         '<div class="tray rm-tray-list">'+(tiles||'<div class="dlg-empty"><b>行囊空空如也</b>暂无可用消耗品。</div>')+'</div>'+
       '</div>'+
     '</div>'
   )
 }
 function useConsumable(i){
   const c=consumables[i]
   if(!c||!useful(c)||c.qty<=0||!bonus||busy||phase!=='fight')return
   c.qty--;consumedMap[c.name]=(consumedMap[c.name]||0)+1;bonus=false
   const gains=[]
   if(c.hp>0){const old=hero.h;hero.h=Math.min(hero.max,hero.h+c.hp);if(hero.h>old)gains.push('HP +'+(hero.h-old))}
   if(c.mp>0&&hero.mp!=null){const old=hero.mp;hero.mp=Math.min(hero.mpMax||hero.mp,hero.mp+c.mp);if(hero.mp>old)gains.push('MP +'+(hero.mp-old))}
   if(c.sp>0&&hero.sp!=null){const old=hero.sp;hero.sp=Math.min(hero.spMax||hero.sp,hero.sp+c.sp);if(hero.sp>old)gains.push('SP +'+(hero.sp-old))}
   if(c.faith>0&&hero.faith!=null){const old=hero.faith;hero.faith=Math.min(hero.faithMax||hero.faith,hero.faith+c.faith);if(hero.faith>old)gains.push('信仰 +'+(hero.faith-old))}
   const msg=hero.n+' 使用【'+clean(c.name)+'】· '+(gains.join(' / ')||'已生效')
   chronicle(msg);dlg.close();fx(1,1,gains[0]||'回复',false)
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
           '<div class="fp-mate-top"><b>'+clean(u.n)+'</b><span class="fp-mate-def">防 '+ac(u)+' · 命中 +'+(u.hitBonus??7)+'</span></div>'+
           '<div class="fp-mate-bars">'+
             '<span class="fp-b">HP <b>'+u.h+'/'+u.max+'</b><i style="width:'+hpPct+'%;--bc:#e87461"></i></span>'+
             (u.mp!=null?'<span class="fp-b">MP <b>'+u.mp+'/'+u.mpMax+'</b><i style="width:'+Math.round(u.mp/(u.mpMax||1)*100)+'%;--bc:#66cafa"></i></span>':'')+
             (u.sp!=null?'<span class="fp-b">SP <b>'+u.sp+'/'+u.spMax+'</b><i style="width:'+Math.round(u.sp/(u.spMax||1)*100)+'%;--bc:#73deb0"></i></span>':'')+
           '</div>'+
           '<div class="fp-mate-plan">下轮预计：<em>'+clean(actLabel)+'</em></div>'+
         '</div>'+
       '</div>'+
       '<div class="om-skills">'+u.skills.filter(k=>!Omnis.domains.includes(k.name)).map(k=>{
         const info=Omnis.lock(u,k)||((u.cds[k.name]||0)>0?'冷却 '+u.cds[k.name]:k.passive?'被动':Omnis.fees(u,k).map(([key,n])=>key.toUpperCase()+' '+n).join(' '))
         return '<span class="om-skill" title="'+clean(Omnis.warning(u,k)||k.effect)+'">'+glyph(BattleSigils.pick(k))+'<span>'+clean(k.name)+' <small>'+clean(info)+'</small></span></span>'
       }).join('')+'</div>'+
       (Omnis.hasSeal(u)?'<small>集火时可追加两次攻击魔法</small>':'')+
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
 function reserves(){return squadPanel()}
 function swap(i){const u=roster[i];if(!u)return;chronicle(u.n+' 已在战场队列中');dlg.close();paint()}

 const canShare=s=>['友方单体','队友','ally','友方全体','全队'].includes(s.target)||s.aoe
 function plan(actor){
   const me=actor||ally
   const st=me.strategy||strategy
   const friendlyList=[hero,...roster].filter(u=>!u.absent&&!u.dead&&u.h<u.max).sort((a,b)=>a.h/a.max-b.h/b.max)
   const usable=(me.skills||[]).filter(s=>!s.passive&&validAtoms(s)&&!(me.cds?.[s.name]>0)&&!Omnis.lock(me,s)&&Omnis.fees(me,s).every(([k,n])=>Number.isSafeInteger(n)&&n>=0&&me[k]>=n))
   // Regeneration needs a living target. Prefer a direct rescue for a downed ally.
   let heal,recipient
   for(const candidate of friendlyList){
     heal=usable.find(k=>!BattleRules.hostile(k)&&(canShare(k)||candidate===me)&&
       k.atoms.some(e=>e.type==='heal'||(candidate.h>0&&e.type==='regen')))
     if(heal){recipient=candidate;break}
   }
   if(st==='固守'&&hero.h)return {guard:true,label:'防御'}
   if(st!=='集火'&&recipient&&(st==='优先治疗'||recipient.h*2<recipient.max)){
     if(heal)return {s:heal,u:recipient,label:clean(heal.name)+' → '+(heal.aoe?'全队':recipient.n)}
   }
   const tid=st==='集火'&&living(target)?target:Omnis.locked?Omnis.boss.id:(enemies().sort((a,b)=>units[a].h-units[b].h)[0]??target)
   const u=units[tid]
   if(!u)return {guard:true,label:'待命'}
   const dmgList=usable.filter(k=>BattleRules.hostile(k)&&!(Omnis.magic(k)&&
     (u.shade===4||u===Omnis.boss&&Omnis.phase===2&&Omnis.immune(k))))
   const dmg=dmgList.length?dmgList[(me.skillCursor||0)%dmgList.length]:null
   return {s:dmg,u,label:(dmg?clean(dmg.name)+(dmg.aoe&&enemies().length>1?'（群体）':''):'普攻')+' → '+(dmg?.aoe&&enemies().length>1?'全体敌人':u.n)}
 }

 function move(actor){
   const me=actor||ally
   const {guard,s,u,label}=plan(me)
   if(guard){Tactics.guard(me);log(me.n+' · 固守');return fx(me.id,me.id,'固守',false)}
   if(!s)return attack(me.id,u.id,'普攻',me.hitBonus??7,...(me.weapon||[1,6,2]))
   for(const [k,n] of Omnis.fees(me,s))me[k]-=n
   if(s.cooldown>0)(me.cds??={})[s.name]=s.cooldown
   me.skillCursor=((me.skillCursor||0)+1)
   BattleRules.skill(me,s,u,isAlly(u.id)?u:me)
   if(!Omnis.hasSeal(me)||me.strategy!=='集火'||!Omnis.magic(s))return
   for(let i=0;i<2&&me.h&&enemies().length;i++){
     const next=plan(me)
     if(!next.s||!Omnis.magic(next.s)||!BattleRules.hostile(next.s))break
     const k=next.s
     for(const [key,n] of Omnis.fees(me,k))me[key]-=n
     if(k.cooldown>0)me.cds[k.name]=k.cooldown
     chronicle('真理刻印 · 追加施法 '+(i+1))
     BattleRules.skill(me,k,next.u)
   }
 }
 function update(){
   Omnis.update()
   for(const i of enemies()){
     const u=units[i]
     if(!u.stage||u.omnis)continue
     const stage=u.h*4<=u.max?3:u.h*2<=u.max?2:1
     if(stage>u.stage){u.stage=stage;Tactics.phaseChange(u);chronicle(u.n+' 狂化 · 进入第 '+stage+' 压迫阶')}
     Tactics.interrupt(u)
   }
 }

 function onRoundStart(){
   // Tick cooldowns & companion passives
   for(const id of allies()){
     const u=units[id]
     if(!u||u.absent)continue
     Relics.endRound(u)
     if(u.cds)for(const k of Object.keys(u.cds)){if(--u.cds[k]<=0)delete u.cds[k]}
     if(u!==hero&&u.h>0){
       if(u.ward)u.ward.refresh(Omnis.locked ? .5 : 1)
       if(u.passiveStats?.self_regen>0){
         const old=u.h;u.h=Math.min(u.max,u.h+Math.ceil(u.passiveStats.self_regen/(Omnis.locked?2:1)))
         if(u.h>old)log(u.n+' 自愈 +'+(u.h-old)+' HP')
       }
       if(u.passiveStats?.true_dmg_aura>0){
         for(const fid of enemies())harm(units[fid],u.passiveStats.true_dmg_aura,u.n+' 领域真伤',null,true)
       }
     }
   }
   // Enemy regen & domain aura damage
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
         BattleRules.receive(t,u.auraDmg*Tactics.state.pressure,u,false)
       }
       chronicle(u.n+' 领域暗蚀 · 全队受到 '+u.auraDmg*Tactics.state.pressure+' 点基础伤害')
     }
   }
 }

 function finish(r){
   if(Omnis.state)r.omnis=Omnis.report()
   r.weapon=weapons[0][0];r.offhand=clean(eq.副手?.物品名);r.changes=changes;r.itemsConsumed=consumedMap
   r.party=roster.filter(u=>u.joined).map(u=>({index:u.index,name:u.n,hpBefore:u.before,hpAfter:u.h,mpAfter:u.mp,spAfter:u.sp,faithAfter:u.faith}))
   r.companion=roster.map(u=>u.n).join('、')||null
 }

 return {init,gearMenu,hoverGear,equip,itemMenu,previewItem,useConsumable,reserves,squadPanel,setStrategy,swap,plan,move,update,onRoundStart,finish,roll:()=>dice(eq?.主手)}
})()
