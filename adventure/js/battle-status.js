// Single source for the battle plates and their expanded, touch-friendly view.
const BattleStatus=(()=>{
 function entries(a){
   const rows=[],w=a===hero?ward:a.ward
   const add=(icon,label,v,desc,tone='harm',duration='')=>rows.push({icon,label,v,desc,tone,duration})
   add('plate','防御',ac(a),'基础 '+a.def+' · 已计入防御姿态、装备与减益','armor')
   if(!a.h){add('skull',a.dead?'阵亡':'倒地','','已失去行动能力');return rows}
   if(w?.shield)add('ward','护盾',w.shield,'可抵消的剩余伤害','ward')
   const relic=a.relicStand||(!a.stood&&!w?.standReady&&Relics.has(a,'不灭'))
   const stand=relic?'不灭':'不屈',ready=!a.stood&&(w?.standReady||relic)
   if(ready||a.stood)add('phoenix',stand,ready?stand:'已用',ready?'下一次致命伤害保留 1 HP':'本场已触发，保留过 1 HP',ready?'gold':'spent')
   if(a.chilled)add('plate','霜寒','−1','下次攻击检定 −1')
   for(const [key,e] of Object.entries(a.dots||{})){
     const icon={burn:'fire',bleed:'drain',poison:'venom',regen:'leaf'}[key]
     if(!icon)continue
     const heal=key==='regen',n=e.value??e.v
     const actual=heal&&Omnis.locked?Math.ceil(n/2):n
     add(icon,ongoing[key],actual,'每轮'+(heal?'恢复':'失去')+' '+actual+' HP',heal?'good':key==='poison'?'toxic':'harm',(e.turns??e.t)+'轮')
   }
   if(a.rend)add('steel','破甲','−'+2*a.rend,'防御降低，已叠 '+a.rend+' 层')
   if(a.weak)add('hammer','破防','−3','防御降低','harm',a.weak+'轮')
   if(a.thermalUntil>=round)add('frost','热震','−4','防御降低','harm',a.thermalUntil-round+1+'轮')
   if(Tactics.broken(a))add('steel','破韧','×1.5','防御 −6，承伤增加 50%','harm',a.brokenUntil-round+1+'轮')
   if(a.stun)add('storm','眩晕','','跳过下次行动')
   if(a.strips)add('strip','剥离','×'+a.strips,'开场 '+a.startMax+' HP，当前上限 '+a.max)
   if(a.weakness)add('eye','弱点',clean(a.weakness),'命中弱点加快破韧')
   if(a.bound)add('chain','缠绕','','禁换阵与位移，力量 DC22 可挣脱')
   if(a.confused)add('moon','混乱',a.confused,'剩余跳过行动次数')
   if(a.buried)add('grave','归葬',a.buried,'剩余跳过行动次数')
   if(a.fright>=round)add('skull','恐惧','','无法换阵','harm',a.fright-round+1+'轮')
   if(a.split===round)add('strip','裂解','×2','本轮施法魔耗翻倍')
   if(a.disrupt===round)add('tax','重构','50%','本轮施法失败概率')
   if(a.exhausted)add('moon','枯竭','','无法施法')
   if(Omnis.state?.mark===a.id)add('core','标记','×2','本轮施法魔耗额外翻倍','hex')
   for(const [name,until] of a.sealed||[])if(until>=round)add('chain','封锁','',clean(name)+' 无法使用','hex',until-round+1+'轮')
   ;['缓慢','削弱','易伤','失准'].forEach((label,i)=>{
     const active=a.curses?.filter(d=>d.id===i&&d.expires>=round)
     if(active?.length)add(['zero','bones','blades','eye'][i],label,'×'+active.length,['行动次序推后','每层输出 −15%','每层承伤 +15%','每层普攻命中 −2'][i]+' · 各层剩余 '+active.map(d=>d.expires-round+1).join(' / ')+' 轮','hex')
   })
   for(const skill of a===hero?learned:a.skills||[]){
     if(!skill.passive||!skill.condition||!validAtoms(skill)||!enabled(skill,a))continue
     const amp=skill.atoms.find(e=>e.type==='stat_amp')
     if(amp)add(BattleSigils.pick(skill),clean(skill.name),'+'+amp.value+'%','生命低于 '+skill.condition.hp_percent_below+'% 时伤害提高','good')
   }
   if(a.guard)add('ward','防守','+4','防御提高至下次行动','ward')
   if(a.immuneStun)add('scales','霸体','','免疫眩晕','gold')
   if(a===Omnis.boss&&Omnis.phase===3&&Omnis.rootCount())add('bones','残甲',5*Omnis.rootCount()+'%','每名被缠绕的对手提供 5% 减伤','ward')
   if(a.order?.mv.rage)add('wrath','狂暴','','命中 +4，伤害 +2d8','gold')
   return rows
 }
 const tile=({tone,icon,label,v,duration})=>'<span class="bs-badge '+tone+'">'+glyph(icon)+'<span class="bs-label">'+(label===v?'':label)+'</span><strong>'+v+'</strong>'+(duration?'<sup>'+duration+'</sup>':'')+'</span>'
 function strip(a){
   const rows=entries(a)
   const title=rows.map(r=>[r.label,r.v,r.duration].filter(v=>v!=='').join(' ')).join(' · ')
   return '<span class="bs-strip" data-unit="'+a.id+'" tabindex="0" role="button" aria-label="'+a.n+' 状态详情" title="'+title+'" onclick="event.stopPropagation();BattleStatus.open('+a.id+')" onkeydown="if(event.key===&quot;Enter&quot;||event.key===&quot; &quot;){event.preventDefault();event.stopPropagation();BattleStatus.open('+a.id+')}">'+rows.map(tile).join('')+'<span class="bs-more" hidden></span></span>'
 }
 function info(a){
   return '<div class="bs-health"><span style="width:'+100*a.h/a.max+'%"></span><b>'+a.h+' / '+a.max+' HP</b></div><div class="bs-grid">'+entries(a).map(row=>'<div>'+tile(row)+'<span>'+row.desc+'</span></div>').join('')+'</div>'
 }
 function open(id){
   const a=units[id]
   if(!a)return
   modal(a.n+' · 状态','<div id="bs-panel" data-unit="'+id+'">'+info(a)+'</div>'+(isFoe(id)&&a.h&&!busy?'<button class="gold" onclick="dlg.close();focusUnit('+id+')">锁定目标</button>':''))
 }
 let raf=0
 function layout(){
   const strips=Array.from(document.querySelectorAll('.tactical .bs-strip'))
   for(const el of strips)for(const chip of el.children)chip.hidden=chip.classList.contains('bs-more')
   const fit=strips.map(el=>{
     const chips=Array.from(el.children).slice(0,-1),limit=el.clientWidth
     const widths=chips.map(c=>c.offsetWidth+3)
     let room=limit+3,show=0
     if(widths.reduce((a,b)=>a+b,0)>room)room-=29
     while(show<chips.length&&room>=widths[show])room-=widths[show++]
     return {chips,show:Math.max(1,show)}
   })
   fit.forEach(({chips,show},i)=>{
     if(show>=chips.length)return
     for(const chip of chips.slice(show))chip.hidden=true
     const more=strips[i].lastElementChild
     more.textContent='+'+(chips.length-show);more.hidden=false
   })
 }
 function refresh(){
   const panel=$('bs-panel')
   if(dlg.open&&panel)panel.innerHTML=info(units[panel.dataset.unit])
   cancelAnimationFrame(raf);raf=requestAnimationFrame(layout)
 }
 function trigger({id,before,revived,relic}){
   const a=units[id],el=$('u'+id)
   if(!a||!el)return
   const node=document.createElement('div')
   node.className='bs-awaken'
   const title=revived?'复 苏':relic?'不 灭':'不 屈'
   const line=revived?'重新站起　0 → <strong>'+revived+' HP</strong>':'抵挡致命伤害　'+before+' → <strong>1 HP</strong>'
   node.setAttribute('role','status')
   node.innerHTML='<img class="bs-face" alt="" src="'+art[id]+'"><div><small>'+a.n+'　/　'+(relic?'传奇装备':'权能发动')+'</small><b>'+title+'</b><span>'+line+'</span></div>'+glyph('phoenix')
   // Attach outside the battle frame's frequently rebuilt view.
   document.body.append(node)
   if(!revived)el.classList.add('bs-lit')
   BattleScene.voice('holy_pillar')
   if(!quiet.matches){
     BattleScene.overlay('holy_pillar',el,{name:revived?'复苏':relic?'不灭':'勇者权能·不屈'})
     if(!revived)el.querySelector('.resgrid .track i')?.animate([{width:100*before/a.max+'%'},{width:'3px',background:'#fff6ac',offset:.38},{width:'3px',background:'#ffb338'}],{duration:1000})
   }
   setTimeout(()=>node.remove(),1800)
 }
 window.addEventListener('resize',refresh)
 return {strip,open,refresh,trigger}
})()
