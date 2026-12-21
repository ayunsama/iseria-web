// Presentation has no authority over battle timers or settlement.
const BattleScene=(()=>{
 const base='assets/battle/vfx/'
 let manifest={},beat,latest=0
 const cache=new Map()
 function init(){
   if(quiet.matches)return
   fetch(base+'manifest.json').then(r=>r.ok?r.json():{}).then(m=>{manifest=m||{}}).catch(()=>{})
 }
 function slot(s,critical){
   if(s.slot&&Object.hasOwn(manifest,s.slot))return s.slot
   const n=s.name||''
   if(s.isUltimate||s.type==='奥义')return 'ultimate_slash'
   if(/盾|格挡|防御|固守|援护|护阵/.test(n))return 'shield_hex'
   if(/冰|霜|极寒|零度|热震/.test(n))return 'ice_shatter'
   if(/毒|酸液|荆棘/.test(n))return 'poison_mire'
   if(/暗|渊|湮灭|虚空|术核|坍缩/.test(n))return 'void_abyss'
   if(/火|炎|焰|熔岩/.test(n)||s.atoms?.some(a=>a.type==='burn'))return 'fire_burst'
   if(/雷|电|脉冲/.test(n))return 'lightning_strike'
   if(/治愈|号令|圣|回春|共鸣/.test(n)||s.atoms?.some(a=>a.type==='heal'))return 'holy_pillar'
   if(/斩|断钢|双刃|连击/.test(n)||critical)return 'slash_cross'
   if(/震|重击|锤|打击|横扫/.test(n))return 'impact_heavy'
   return 'slash_steel'
 }
 function picture(url){
   if(cache.has(url))return cache.get(url)
   const img=new Image()
   img.src=url
   const promise=img.decode().then(()=>img)
   cache.set(url,promise)
   if(cache.size>4)cache.delete(cache.keys().next().value)
   return promise
 }
 async function overlay(key,to,skill,from){
   if(quiet.matches||!to||rate>8)return
   const root=$('view'),field=$('field'),id=session
   const entry=manifest[key]
   const fallback=()=>{
     if(field?.isConnected&&session===id&&to.isConnected&&window.BattleFX){
       try{BattleFX.play({atoms:[],...skill},from||to,to,sceneTexture,rate)}catch{}
     }
   }
   if(!entry||skill.vfx||!/^[-a-z_0-9]+\.(png|webp|webm)$/i.test(entry.src))return fallback()
   const url=base+entry.src,ms=Math.max(125,entry.ms/rate)
   const full=key==='ultimate_slash'||key==='break_shatter'
   const area=root.getBoundingClientRect(),dest=(full?field:to.querySelector('.figure')||to).getBoundingClientRect()
   const width=full?area.width:Math.min(area.width,Math.max(170,dest.height*1.65))
   const style='position:absolute;pointer-events:none;mix-blend-mode:screen;z-index:12;transform:translate(-50%,-50%);width:'+width+'px;height:'+Math.min(area.height,width*entry.height/entry.width)+'px;object-fit:contain;top:'+(dest.top-area.top+dest.height*.5)+'px;left:'+(dest.left-area.left+dest.width*.5)+'px;'
   let layer
   try{
     if(entry.format==='sheet'){
       const img=await picture(url)
       if(!field?.isConnected||session!==id||!to.isConnected)return
       if(img.width!==entry.width*entry.cols||img.height!==entry.height*entry.rows)throw Error('sheet dimensions')
       layer=document.createElement('canvas')
       layer.width=entry.width;layer.height=entry.height
       const ctx=layer.getContext('2d'),start=performance.now()
       let previous=-1
       const draw=now=>{
         const i=Math.floor((now-start)*entry.frames/ms)
         if(!layer.isConnected||!field.isConnected||i>=entry.frames){layer.remove();return}
         if(i!==previous){
           const {width:w,height:h,cols}=entry
           ctx.clearRect(0,0,w,h)
           ctx.drawImage(img,i%cols*w,Math.floor(i/cols)*h,w,h,0,0,w,h)
           previous=i
         }
         requestAnimationFrame(draw)
       }
       requestAnimationFrame(draw)
     }else{
       const video=entry.format==='webm'
       layer=document.createElement(video?'video':'img')
       if(video){layer.muted=true;layer.playsInline=true;layer.autoplay=true;layer.playbackRate=Math.min(4,rate)}
       layer.onerror=()=>{layer.remove();fallback()}
       layer.src=url
     }
     layer.className='vfx-film';layer.setAttribute('aria-hidden','true')
     layer.style.cssText=style;root.append(layer)
     layer.animate([{opacity:.75},{opacity:1,offset:.2},{opacity:0}],ms)
     setTimeout(()=>layer.remove(),ms+90)
   }catch{layer?.remove();fallback()}
 }
 function voice(type){
   if(!sound||!window.AudioContext||document.hidden)return
   try{
     const ctx=audio??=new AudioContext()
     if(ctx.state==='suspended')ctx.resume().catch(()=>{})
     const now=ctx.currentTime
     function note(hz,end,duration,vol,kind='sine',after=0){
       const t=now+after,node=ctx.createOscillator(),g=ctx.createGain()
       node.type=kind;node.frequency.setValueAtTime(hz,t);node.frequency.exponentialRampToValueAtTime(end,t+duration)
       g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
       node.connect(g).connect(ctx.destination);node.start(t);node.stop(t+duration+.01)
     }
     function air(freq,end,duration,vol){
       const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
       const v=buf.getChannelData(0)
       // Noise has its own deterministic sequence. Playing sound never consumes combat dice.
       for(let i=0,seed=71;i<v.length;i++){seed=seed*16807%2147483647;v[i]=seed/1073741824-1}
       const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
       n.buffer=buf;filter.type='bandpass';filter.Q.value=.7
       filter.frequency.setValueAtTime(freq,now);filter.frequency.exponentialRampToValueAtTime(end,now+duration)
       g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(.0001,now+duration)
       n.connect(filter).connect(g).connect(ctx.destination);n.start()
     }
     if(type==='heart'){note(82,40,.26,.095);note(65,39,.25,.06,'sine',.19);return}
     if(type==='clock'){for(const m of [1,1.51,2.02,2.73,4.19])note(103*m,102*m,2.3/m,.075/m);return}
     if(type==='break_shatter'){
       air(6200,800,.6,.33);note(155,34,.6,.15)
       for(let i=0;i<9;i++)note(740+i*315,690+i*296,.32,.025,'sine',i*.021)
     }else if(type==='shield_hex'||type==='counter'){
       for(const hz of [635,1066,1850])note(hz,hz*.97,.58,.038)
       air(4200,1300,.12,.2)
     }else if(type==='holy_pillar'||type==='chime'){
       for(const [i,hz] of [392,588,784].entries())note(hz,hz,.48,.033,'sine',i*.045)
     }else if(type==='slash_steel'||type==='slash_cross'){
       air(1300,6000,.16,.22);note(690,120,.13,.035,'triangle');note(152,47,.28,.1,'sine',.065)
     }else{note(156,34,.52,.15);air(1300,120,.52,.34)}
   }catch{}
 }
 function pressure(){
   const danger=phase==='fight'&&$('view').classList.contains('danger')
   if(!sound||!danger){clearInterval(beat);beat=null}
   else if(!beat){voice('heart');beat=setInterval(()=>voice('heart'),1250)}
 }
 function freeze(to,duration){
   if(quiet.matches||!to||rate>8)return
   latest=performance.now()
   const field=$('field'),x=to.classList.contains('member')?-1:1
   if(!field)return
   const image=to.querySelector('.figure img')||to.querySelector('img')
   const paused=field.getAnimations({subtree:true}).filter(a=>a.playState==='running')
   paused.forEach(a=>a.pause())
   setTimeout(()=>paused.forEach(a=>{if(a.playState==='paused')a.play()}),duration)
   field.animate([{filter:'brightness(1.38)'},{filter:'brightness(1)'}],duration+65)
   field.animate([{translate:'0'},{translate:8*x+'px -4px'},{translate:-5*x+'px 2px'},{translate:'0'}],{delay:duration,duration:170})
   image?.animate([{filter:'brightness(2.4) drop-shadow(-15px 0 3px #ffbd6388)'},{filter:'brightness(1)'}],{delay:duration,duration:230})
 }
 function cutin(u,label,mode){
   if(!u||!label||quiet.matches||rate>8)return
   const previous=document.querySelector('.battle-slice')
   if(previous){
     if(previous.classList.contains('assist')&&mode!=='assist')return
     previous.remove()
   }
   const box=document.createElement('div'),img=new Image(),name=document.createElement('strong'),sub=document.createElement('small')
   box.className='battle-slice '+mode;img.src=art[u.id]||art['face'+u.id];name.textContent=label;sub.textContent=u.n
   box.append(img,sub,name)
   $('field')?.append(box)
   const ms=900/Math.min(2,rate)
   box.animate([{transform:'translateX(-110%)'},{transform:'translateX(0)',offset:.22},{transform:'translateX(1%)',offset:.78},{transform:'translateX(110%)'}],ms)
   setTimeout(()=>box.remove(),ms)
 }
 function cue({event,id,label}){
   const u=units[id],el=$('u'+id)
   if(event==='clock'){voice('clock');return}
   if(event==='break'){
     voice('break_shatter');overlay('break_shatter',el,{name:label})
     freeze(el,120)
   }
   if(event==='counter')voice(event)
   if(event==='phase'||event==='assist'||event==='ultimate')cutin(u,label,event)
   if(event==='ultimate')overlay('ultimate_slash',el,{name:label})
   if(quiet.matches||!el||rate>8)return
   if(event==='break'||event==='combo'||event==='counter'){
     document.querySelector('.battle-mark.'+event)?.remove()
     const tag=document.createElement('div')
     tag.className='battle-mark '+event
     tag.textContent=label
     $('field')?.append(tag)
     setTimeout(()=>tag.remove(),840/Math.min(2,rate))
   }
 }
 function hit(id,entries,s){
   const source=$('u'+id),crit=entries.some(e=>e.info?.crit)
   const key=slot(s,crit),ultimate=key==='ultimate_slash'
   if(ultimate)cutin(units[id],clean(s.name),'ultimate')
   const targets=entries.filter(e=>e.hit||!e.info)
   if(!targets.length)return
   for(const [k,e] of targets.entries()){
     const to=$('u'+e.id)
     if(!to)continue
     if(k===0||!ultimate&&!s.vfx&&k<4)overlay(key,to,s,source)
     const old=e.info?.before,unit=units[e.id]
     if(!quiet.matches&&old>unit.h){
       const track=to.querySelector('.foe-hp .bar,.resgrid .track')
       if(track){
         const ghost=document.createElement('span')
         ghost.className='hp-trail'
         track.prepend(ghost)
         const width=n=>100*n/unit.max+'%'
         ghost.animate([{width:width(old)},{width:width(old),offset:.45},{width:width(unit.h)}],{duration:850/Math.min(2,rate),fill:'both'})
         setTimeout(()=>ghost.remove(),900/Math.min(2,rate))
       }
     }
     if(k===0&&(crit||ultimate)&&performance.now()-latest>150){latest=performance.now();freeze(to,ultimate?100:70)}
   }
   voice(key)
 }
 function close(){
   clearInterval(beat);beat=null
   document.querySelectorAll('.vfx-film,.battle-mark,.battle-slice').forEach(e=>e.remove())
 }
 window.addEventListener('pagehide',close)
 return {init,cue,hit,voice,pressure,close,overlay,slot}
})()
