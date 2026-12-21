// Keep the audio device on the same-origin host. Each battle owns only its mix,
// so replacing the phase iframe neither locks playback again nor leaks old hits.
const BattleAudio=(()=>{
 const button=document.getElementById('sound')
 const host=window.frameElement?.config?window.parent:window
 const key='iseria.battle.sound'
 const state=host.__iseriaBattleSound??={context:null}
 if(state.enabled===undefined){
   state.enabled=true
   try{state.enabled=host.localStorage.getItem(key)!=='off'}catch{/* file: may deny storage. Use host memory. */}
 }
 const Audio=host.AudioContext||host.webkitAudioContext
 const demo=host!==window&&window.frameElement.id==='battle-frame'
 let ctx=state.context,input,output,noise,beat,timeout
 let connected=false,danger=false,failed=false,pending=false
 const active=()=>connected&&state.enabled&&ctx?.state==='running'&&!document.hidden
 function display(){
   const on=active()&&!!output
   button.textContent=!Audio?'无音频':!state.enabled?'音效 关':on?'音效 开':failed?'重试音效':'开启音效'
   button.title=!Audio?'当前浏览器不支持 Web Audio':on?'关闭战斗音效':failed?'音频启动失败，请点击重试':state.enabled?'首次操作自动启用战斗音效':'开启战斗音效并试听'
   button.disabled=!Audio
   button.setAttribute('aria-pressed',String(on))
 }
 function disconnect(){
   if(output){output.disconnect();input=output=null}
   clearInterval(beat);beat=null
 }
 function failure(error){
   pending=false;failed=true;clearTimeout(timeout)
   disconnect();display()
   console.warn('战斗音效暂不可用',error)
 }
 function pressure(value){
   danger=value
   if(!danger||!active()||!output){clearInterval(beat);beat=null}
   else if(!beat){beat=setInterval(()=>play('heart'),1250);play('heart')}
 }
 function sync(){
   if(!active()){
     disconnect();display();return
   }
   if(!output){
     try{
       const mix=ctx.createDynamicsCompressor()
       mix.threshold.value=-13;mix.knee.value=9;mix.ratio.value=12
       mix.attack.value=.002;mix.release.value=.14
       const master=ctx.createGain()
       master.gain.value=.85
       mix.connect(master).connect(ctx.destination)
       const bus=ctx.createGain()
       bus.connect(mix)
       // Short, filtered early reflections give metal and spell tails some depth.
       const room=ctx.createBiquadFilter()
       room.type='lowpass';room.frequency.value=3450
       bus.connect(room)
       for(const [time,level] of [[.041,.16],[.087,.115],[.163,.065]]){
         const delay=ctx.createDelay(),wet=ctx.createGain()
         delay.delayTime.value=time;wet.gain.value=level
         room.connect(delay).connect(wet).connect(mix)
       }
       input=bus;output=master
     }catch(error){failure(error);return}
   }
   const preview=pending
   pending=failed=false;clearTimeout(timeout)
   display()
   if(preview)play('chime')
   pressure(danger)
 }
 function unlock(){
   if(!connected||!state.enabled||!Audio||document.hidden||(active()&&output))return
   pending=true
   try{
     if(!ctx||ctx.state==='closed'){
       ctx?.removeEventListener('statechange',sync)
       ctx=state.context=new Audio({latencyHint:'interactive'})
       noise=null
       ctx.addEventListener('statechange',sync)
     }
     if(ctx.state==='running')return sync()
     clearTimeout(timeout)
     timeout=setTimeout(()=>{if(pending)failure('浏览器未开始播放')},1500)
     ctx.resume().then(sync,error=>{if(pending)failure(error)})
   }catch(error){failure(error)}
 }
 function gesture(e){
   if(!e.isTrusted||e.target===button||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
   if(e.type==='keydown'&&['Tab','Shift','Escape'].includes(e.key))return
   unlock()
 }
 button.addEventListener('click',()=>{
   state.enabled=!(active()&&output)
   try{host.localStorage.setItem(key,state.enabled?'on':'off')}catch{/* keep the choice for this tab */}
   if(state.enabled)unlock()
   else{pending=failed=false;clearTimeout(timeout);sync()}
 })
 function listen(){
   connected=true
   ctx?.addEventListener('statechange',sync)
   for(const type of ['click','keydown']){
     document.addEventListener(type,gesture,true)
     if(demo)host.document.addEventListener(type,gesture,true)
   }
   sync()
 }
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{
   connected=pending=false;clearTimeout(timeout);disconnect()
   ctx?.removeEventListener('statechange',sync)
   if(demo)for(const type of ['click','keydown'])host.document.removeEventListener(type,gesture,true)
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)listen()})
 listen()

 function play(type){
   if(!active()||!output)return
   try{
     const now=ctx.currentTime
     function note(hz,end,duration,vol,kind='sine',after=0){
       const t=now+after,node=ctx.createOscillator(),g=ctx.createGain()
       node.type=kind
       node.frequency.setValueAtTime(hz,t);node.frequency.exponentialRampToValueAtTime(end,t+duration)
       g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.009)
       g.gain.exponentialRampToValueAtTime(.0001,t+duration)
       node.connect(g).connect(input);node.start(t);node.stop(t+duration+.01)
     }
     function air(freq,end,duration,vol,after=0,attack=.007){
       if(!noise){
         // Local noise must never consume a combat die.
         noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
         const samples=noise.getChannelData(0)
         for(let i=0,seed=71;i<samples.length;i++){seed=seed*16807%2147483647;samples[i]=seed/1073741824-1}
       }
       const t=now+after,n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
       n.buffer=noise;filter.type='bandpass';filter.Q.value=.7
       filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration)
       g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack)
       g.gain.exponentialRampToValueAtTime(vol*.14,t+duration*.58)
       g.gain.exponentialRampToValueAtTime(.0001,t+duration)
       n.connect(filter).connect(g).connect(input);n.start(t,0,duration)
     }
     switch(type){
       case 'heart':
         note(104,45,.32,.16);note(84,44,.29,.115,'sine',.19);note(215,106,.18,.05)
         break
       case 'clock':
         for(const m of [1,2,2.39,3.02,4.16,5.47,6.8])note(132*m,132*m,3.7/Math.sqrt(m),.135/Math.sqrt(m))
         note(266,265,2.9,.074,'sine',.026);air(1950,410,.15,.33)
         break
       case 'break_shatter':
         air(6200,800,.65,.41);note(168,34,.64,.26)
         for(const [i,hz] of [2110,3720,1270,4112,1870,2434,1078,3518,2672].entries()){
           note(hz,hz*.94,.36,.078-i*.006,'sine',i*i*.005)
           air(hz,900,.13,.18,i*i*.005)
         }
         break
       case 'shield_hex':case 'counter':
         for(const hz of [635,1066,1850])note(hz,hz*.97,.64,.097)
         air(4200,1300,.19,.36);note(240,116,.26,.14,'triangle')
         break
       case 'holy_pillar':case 'chime':
         for(const [i,hz] of [392,588,784].entries())note(hz,hz,type==='chime' ? .54 : 1.2,.125,'sine',i*.065)
         break
       case 'miss':
         air(620,4200,.35,.49,0,.095);air(2200,350,.26,.32,.068,.066)
         break
       case 'slash_steel':case 'slash_cross':
         air(710,5600,.23,.42,0,.052);air(4800,910,.17,.34,.067)
         note(198,58,.41,.22,'sine',.065)
         for(const hz of [1190,1672,2895])note(hz,hz*.983,.53,.068,'sine',.073)
         if(type==='slash_cross')air(4600,760,.31,.43,.106)
         break
       case 'fire_burst':
         air(670,2800,.76,.65);air(2800,330,.6,.37,.09);note(240,46,.65,.24,'triangle')
         break
       case 'ice_shatter':
         air(5200,1150,.43,.31)
         for(const [i,hz] of [880,1320,2210,1750].entries())note(hz,hz*1.03,.72,.08,'sine',i*.035)
         break
       case 'lightning_strike':
         for(const t of [0,.055,.14])air(5600,450,.19,.59,t)
         note(510,60,.51,.16,'sawtooth',.09)
         break
       case 'poison_mire':
         for(const [i,hz] of [350,272,435,225].entries())note(hz,hz*1.67,.23,.138,'sine',i*.072)
         break
       case 'void_abyss':
         note(390,46,.92,.18,'triangle');note(281,55,1.1,.16);air(2500,260,.9,.27)
         break
       case 'ultimate_slash':
         air(480,5800,.39,.5,0,.13);note(95,178,.4,.13,'triangle')
         air(5600,280,.85,.5,.15);note(215,39,.95,.29,'sine',.15)
         air(1750,120,.69,.38,.24);note(98,36,.88,.22,'sine',.24)
         for(const hz of [392,587,784,1174,1529])note(hz,hz*.997,1.34,.078,'sine',.155)
         break
       default:
         note(165,39,.59,.26);note(460,109,.3,.14,'triangle');air(1600,150,.6,.53)
     }
   }catch(error){failure(error)}
 }
 return {play,pressure}
})()
