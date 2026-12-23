const BattleHUD=(()=>{
 const icon=(path)=>'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">'+path+'</svg>'
 const fate=icon('<path d="M12 1l9 6v10l-9 6-9-6V7zm0 0L6 15h12Zm-9 6 3 8-3 2m18-10-3 8 3 2m-15-2 6 8 6-8"/>')
 const clock=icon('<circle cx="12" cy="12" r="10"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M12 7v5l4 3"/><circle cx="12" cy="12" r="1"/>')
 const front=icon('<path d="M12 2 3 6v6q0 5 9 10 9-5 9-10V6Zm0 4v12m-5-8h10"/>')
 const rear=icon('<path d="m3 21 18-18m-8 0h8v8M5 19 4 11m1 8 8 1M4 3q14 2 17 17Z"/>')
 let timing=false,raf=0
 try{timing=localStorage.getItem('iseria.ring')==='1'}catch{}
 function meter(){
   const s=Tactics.state,roll=Tactics.empowered()
   const track=(n,name)=>'<span class="fate-track"><span>'+name+' <b>'+n+'</b></span><i><em style="width:'+n+'%"></em></i></span>'
   return '<div class="fate-rail">'+track(s.hope,'希望')+
    '<button class="gambit" onclick="BattleHUD.gambit()" '+(busy||roll||s.hope<50?'disabled':'')+' title="花费 50 希望值，本轮全队必中，16–20 暴击，并可重置一项冷却">'+fate+(roll?'超载中':'希望骰')+'</button>'+
    track(s.despair,'绝望')+
    (s.max?'<span class="doom '+(s.doom===1?'urgent':'')+'" title="倒计时归零触发终焉灾潮">'+clock+'灾潮 <b>'+s.doom+'</b> 轮</span>':'')+
    '<button class="timing" aria-pressed="'+timing+'" onclick="BattleHUD.toggle()" '+(busy?'disabled':'')+'>看破 '+(timing?'开':'关')+'</button></div>'
 }
 function toggle(){
   if(!Tactics.actable())return
   timing=!timing
   try{localStorage.setItem('iseria.ring',timing?'1':'0')}catch{}
   paint()
 }
 function gambit(){
   if(!Tactics.actable())return
   const list=learned.map((s,i)=>hero.cds?.[s.name]>0?'<button onclick="Tactics.spend('+i+')">'+clean(s.name)+' · 剩 '+hero.cds[s.name]+' 轮</button>':'').join('')
   modal('希望骰 · 命格超载','<p>消耗 50 希望，不占行动。本轮全队必中，16–20 暴击。可立即重置一项主角技能的冷却。</p><div class="row wrap">'+list+'<button class="gold" onclick="Tactics.spend()">只开启超载</button></div>')
 }
 function ring(label){
   if(!cfg||!timing||auto||quiet.matches)return Promise.resolve(false)
   return new Promise(resolve=>{
     const el=document.createElement('button')
     el.className='timing-ring'
     el.innerHTML='<i></i><b>'+label+'</b><small>空格 / 点击</small>'
     document.body.append(el)
     el.focus({preventScroll:true})
     const start=performance.now()
     function end(input){
       const elapsed=performance.now()-start
       clearTimeout(timer);el.remove()
       window.removeEventListener('keydown',press,true)
       window.removeEventListener('pagehide',cancel)
       resolve(input&&elapsed>=460&&elapsed<=660)
     }
     const press=e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();e.stopPropagation();end(true)}}
     const cancel=()=>end(false)
     el.onclick=()=>end(true)
     const timer=setTimeout(cancel,700)
     window.addEventListener('keydown',press,true)
     window.addEventListener('pagehide',cancel)
   })
 }
 function stance(a){
   const f=a.row==='front',locked=a.fright>=round||a.bound||Omnis.active(2)&&Omnis.owner(2)===a||a.switched===round||Tactics.state.cover?.by===a.id
   return '<button class="stance '+(f?'front':'rear')+'" title="'+(f?'吸引仇恨，近战 +15%，可援护':'被点名权重 −65%，单体减伤 20%，近战减半，每轮恢复 5% MP')+'" '+(busy||!a.h||locked?'disabled':'')+' onclick="Tactics.toggle('+a.id+')">'+(f?front:rear)+(a.bound?'缠绕':a.fright>=round?'恐惧':Omnis.state?.mark===a.id?'标记':f?'前锋':'后卫')+'</button>'
 }
 function rows(){
   const live=livingAllies().map(i=>units[i])
   const targets=live.filter(t=>enemies().some(i=>{
     const o=units[i].order
     return o?.targets[0]===t.id&&(o.mv.aoe||1)===1
   }))
   return '<div class="fp-sec-h">阵位与援护 <small>'+(bonus?'附赠可用':'附赠已用')+'</small></div><div class="formation">'+live.map(a=>{
     const covers=a.row==='front'?targets.filter(t=>t!==a).map(t=>'<button '+(!bonus?'disabled':'')+' onclick="Tactics.cover('+a.id+','+t.id+')">援护 '+t.n+'</button>').join(''):''
     return '<div>'+stance(a)+'<b>'+a.n+'</b>'+covers+'</div>'
   }).join('')+'</div><p class="fp-note">每人每轮可换阵一次，影响之后的点名。前锋可消耗一次附赠动作，替队友承受下次锁定的单体攻击并反击。防御可反制已锁定的攻击。</p>'
 }
 function renderTell(a){
   if(!a.h)return '<span class="tell is-dead">已击败</span>'
   const info=Tactics.threatInfo(a)
   const cls='tell is-'+info.kind+(a.charging||a.order?.mv.ultimate?' casting':'')
   const kindTag=info.kind==='ult'?'<span class="tell-kind is-ult">奥义</span>':info.kind==='aoe'?'<span class="tell-kind is-aoe">群攻</span>':info.kind==='charge'?'<span class="tell-kind is-charge">蓄力</span>':info.kind==='special'?'<span class="tell-kind is-special">异变</span>':''
   const lead=info.next?'<span class="tell-lead">下轮</span>':''
   const ids=info.targetIds||[]
   const liveAll=livingAllies().length
   let tgtHtml=''
   if(ids.length&&liveAll>1&&ids.length>=liveAll){
     tgtHtml='<span class="tell-all">全体 '+ids.length+' 人</span>'
   }else if(ids.length){
     tgtHtml='<span class="tell-avatars">'+ids.map(id=>{
       const u=units[id],src=art['face'+id]||u?.avatar||''
       const nm=u?u.n.split('·')[0]:''
       return src?'<img class="tell-ava" src="'+src+'" alt="'+nm+'" title="锁定 '+nm+'">':'<span class="tell-tgt">▸ '+nm+'</span>'
     }).join('')+'</span>'
   }else if(info.target){
     tgtHtml='<span class="tell-tgt">'+info.target+'</span>'
   }
   const meta=(info.dmg||tgtHtml||info.interruptNeed)?'<span class="tell-meta">'+(info.dmg?'<em class="tell-dmg">'+info.dmg+'</em>':'')+tgtHtml+(info.interruptNeed?'<span class="tell-brk">破蓄 '+info.interruptNeed+'</span>':'')+'</span>':''
   return '<span class="'+cls+'">'+lead+kindTag+'<b class="tell-name">'+info.name+'</b>'+meta+'</span>'
 }
 function enemy(a){
   const selected=a.id===target,br=Tactics.broken(a)
   const hint=a.h?Tactics.threat(a):'已击败'
   const poise=a.poiseMax?'<span class="poise '+(br?'is-broken':'')+'"><i style="--segments:'+a.poiseMax+';--value:'+a.poise/a.poiseMax*100+'%"></i><b>'+(br?'破防 ×1.5 · '+(a.brokenUntil-round+1)+' 轮':'韧性 '+a.poise+'/'+a.poiseMax)+'</b></span>':''
   return '<button class="foe-card '+(!a.h?'fallen':selected?'chosen':'')+'" id="u'+a.id+'" title="'+a.n+' · '+hint+'" onclick="focusUnit('+a.id+')" aria-pressed="'+selected+'">'+
   renderTell(a)+
   '<span class="figure">'+OmnisUI.circle(a)+pic(a.id)+'</span><span class="foe-stats">'+
   '<span class="foe-title">'+(selected?'◆ ':'')+a.n+'</span>'+
   '<span class="foe-hp">'+bar(a.h,a.max,'#de6958')+'<b>'+a.h+' / '+a.max+'</b></span>'+poise+
   BattleStatus.strip(a)+'</span></button>'
 }
 function lane(list){
   const n=list.length
   return OmnisUI.rail(n)+'<div class="enemy-lane'+(Omnis.state?' om-lane':'')+'" data-size="'+n+'" style="--count:'+n+'">'+list.map(enemy).join('')+'</div>'
 }
 function lines(){
   const svg=$('threat-lines')
   if(!svg||busy)return
   const rect=view.getBoundingClientRect()
   const list=document.querySelector('.party-list')?.getBoundingClientRect()
   const paths=[]
   for(const i of enemies()){
     const u=units[i],from=$('u'+i)?.querySelector('.foe-stats')?.getBoundingClientRect()
     if(!from||from.right<rect.left||from.left>rect.right)continue
     for(const id of u.order.targets){
       const to=$('u'+id)?.getBoundingClientRect()
       if(!to||to.bottom<=list.top||to.top>=list.bottom)continue
       const x=from.left+from.width/2-rect.left,y=from.bottom-rect.top
       const X=to.left+to.width*.48-rect.left,Y=Math.max(to.top,list.top)-rect.top
       const top=list.top-rect.top
       let path='M'+x+' '+y
       if(Y>top+25){
         const rail=(to.left+to.width/2<list.left+list.width/2?to.right+2:to.left-2)-rect.left
         path+=' Q'+x+' '+(top-9)+' '+rail+' '+(top-5)+' L'+rail+' '+(Y-3)+' L'+X+' '+Y
       }else{
         path+=' C'+x+' '+(y+12)+' '+X+' '+(Y-14)+' '+X+' '+Y
       }
       paths.push('<path d="'+path+'"/><circle cx="'+X+'" cy="'+Y+'" r="3"/>')
     }
   }
   svg.innerHTML=paths.join('')
 }
 function refresh(){
   if(!cfg||phase!=='fight')return
   const s=Tactics.state
   view.classList.add('tactical')
   view.classList.toggle('danger',hero.h*100<hero.max*35||s.doom===1)
   view.classList.toggle('final-phase',cfg.phaseNum===3)
   view.insertAdjacentHTML('beforeend','<svg id="threat-lines" aria-hidden="true"></svg>')
   document.querySelector('.party-list')?.addEventListener('scroll',redraw,{passive:true})
   redraw()
   const current=document.querySelector('.order img.active')
   if(current)current.parentElement.scrollLeft=current.offsetLeft-current.parentElement.clientWidth/2
   OmnisUI.refresh()
   BattleScene.pressure()
   for(const cue of s.cues.splice(0))cue.event==='stand'?BattleStatus.trigger(cue):BattleScene.cue(cue)
   BattleStatus.refresh()
 }
 function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(lines)}
 window.addEventListener('resize',redraw)
 return {redraw,meter,toggle,ring,gambit,stance,rows,lane,refresh}
})()
