// The demo replaces its iframe between chapters. Keep the device and decoded
// Foley bank on the host, but give each battle its own cancellable music cues.
const BattleAudio=(()=>{
 const el=id=>document.getElementById(id)
 const button=el('sound'),panel=el('battle-mix'),label=el('battle-track')
 const host=window.frameElement?.config?window.parent:window
 const demo=host!==window&&window.frameElement.id==='battle-frame'
 const Audio=host.AudioContext||host.webkitAudioContext
 const key='iseria.battle.sound'
 const state=host.__iseriaBattleSound??={context:null}
 // Start near each cue's entrance. Short chapters should still reach the brass and choir.
 const tracks=[
   ['omens','序幕 · Omens',0],
   ['colossus','交锋 · Blackmoor Colossus',8.2],
   ['descent','绝望相 · Dark Descent',14.9],
   ['last-stand','决死 · Boss Battle #2',0]
 ]
 // Seconds into foley.mp3, then clip length. The silent gaps guard against
 // codec priming. Cycle variations independently of the game's random rolls.
 const bank={
   slash_steel:[[0.1,0.92],[1.10501,0.92],[2.11002,0.92]],
   slash_cross:[[3.11503,1.08],[4.28005,1.08],[5.44506,1.08]],
   miss:[[6.61007,0.46],[7.15508,0.46],[7.70009,0.46]],
   impact_heavy:[[8.2451,1.12],[9.45011,1.12],[10.65512,1.12]],
   shield_hex:[[11.86014,0.92],[12.86515,0.92],[13.87016,0.92]],
   counter:[[14.87517,0.92]],
   break_shatter:[[15.88018,1.6]],
   ultimate_slash:[[17.56519,1.8]],
   ice_shatter:[[19.4502,1.04]],
   fire_burst:[[20.57522,1.45]],
   lightning_strike:[[22.11023,1.2]],
   void_abyss:[[23.39524,1.72]],
   poison_mire:[[25.20025,1.1]],
   holy_pillar:[[26.38526,1.22]],
   chime:[[27.69027,0.59]],
   turn:[[28.36528,0.55]],
   heart:[[29.00029,0.62]],
   clock:[[29.70531,1.74]]
 }
 function read(suffix,fallback){
   try{return host.localStorage.getItem(key+suffix)??fallback}catch{return fallback}
 }
 function remember(suffix,value){
   try{host.localStorage.setItem(key+suffix,value)}catch{/* use in-tab mix when storage is blocked */}
 }
 function volume(name,value){
   const n=Number(read('.'+name,value))
   return n>=0&&n<=100?n:value
 }
 state.enabled??=read('','on')!=='off'
 state.score??=volume('score',65)
 state.fx??=volume('fx',82)
 let ctx=state.context,graph,beat,timeout,connected=false,danger=false,failed=false,pending=false
 let sequence=0,level=0,song,loading=0,resumeAt=0,musicError=false,fxError=false,bankLoad
 const variation=Object.create(null)
 const active=()=>connected&&state.enabled&&ctx?.state==='running'&&!document.hidden
 function display(){
   const on=active()&&!!graph
   button.textContent=!Audio?'无音频':!state.enabled?'声音 关':on?'声音 开':failed?'重试声音':'开启声音'
   button.title=!Audio?'当前浏览器不支持 Web Audio':on?'同时关闭音乐与音效':failed?'音频启动失败，请点击重试':'开启战斗音乐与音效'
   button.disabled=!Audio
   button.setAttribute('aria-pressed',String(on))
   const status=!state.enabled?'声音已关闭':!on?'等待启声':!state.score?'音乐已静音':musicError?'配乐加载失败，点击重试':!level?'等待战斗开始':song?tracks[song.level-1][1]:'正在载入配乐…'
   label.textContent=status+(fxError?' · 音效加载失败':'')
   label.disabled=!(fxError||musicError)
   label.dataset.track=song?tracks[song.level-1][0]:''
   label.dataset.error=String(musicError||fxError)
   el('mixer').title=song?tracks[song.level-1][1]+' · 调节音量':'音乐与音效'
 }
 function makeGraph(){
   const mix=ctx.createDynamicsCompressor(),master=ctx.createGain()
   mix.threshold.value=-10;mix.knee.value=7;mix.ratio.value=10
   mix.attack.value=.002;mix.release.value=.15
   master.gain.value=.84
   mix.connect(master).connect(ctx.destination)
   const fx=ctx.createGain(),music=ctx.createGain(),duck=ctx.createGain()
   fx.gain.value=state.fx/100;music.gain.value=state.score/100
   fx.connect(mix)
   duck.connect(music).connect(mix)
   const room=ctx.createBiquadFilter()
   room.type='lowpass';room.frequency.value=3300
   fx.connect(room)
   for(const [time,amount] of [[.048,.12],[.097,.075],[.174,.05]]){
     const delay=ctx.createDelay(),wet=ctx.createGain()
     delay.delayTime.value=time;wet.gain.value=amount
     room.connect(delay).connect(wet).connect(mix)
   }
   return {mix,master,fx,music,duck}
 }
 async function decode(name,device){
   const path='assets/battle/audio/'+name+'.mp3'
   const response=await fetch(host.media?.[path]||path)
   if(!response.ok)throw Error(path+' '+response.status)
   return device.decodeAudioData(await response.arrayBuffer())
 }
 function preload(){
   if(state.bank||bankLoad||!state.fx)return bankLoad
   bankLoad=decode('foley',ctx).then(buffer=>{
     state.bank=buffer;fxError=false;display()
   }).catch(error=>{
     fxError=true;display();console.warn('战斗音效加载失败',error)
   }).finally(()=>{bankLoad=null})
   return bankLoad
 }
 function fadeOut(seconds,savePosition=false){
   if(!song)return
   const {source,start,fade}=song,t=ctx.currentTime
   resumeAt=savePosition?(t-start)%source.buffer.duration:0
   song=null
   const current=fade.gain.value
   fade.gain.cancelScheduledValues(t)
   fade.gain.setValueAtTime(current,t)
   fade.gain.linearRampToValueAtTime(0,t+seconds)
   source.stop(t+seconds+.02)
 }
 async function cueMusic(){
   if(!active()||!graph||!state.score||!level||song?.level===level||loading===level||musicError)return
   const wanted=level,owner=graph,request=++sequence
   loading=wanted
   try{
     const buffer=await decode(tracks[wanted-1][0],ctx)
     if(!active()||graph!==owner||wanted!==level||request!==sequence||!state.score)return
     const source=ctx.createBufferSource(),fade=ctx.createGain(),t=ctx.currentTime
     source.buffer=buffer;source.loop=true
     source.connect(fade).connect(graph.duck)
     fadeOut(1.2)
     const at=(resumeAt||tracks[wanted-1][2])%buffer.duration
     resumeAt=0
     fade.gain.setValueAtTime(0,t)
     fade.gain.linearRampToValueAtTime(1,t+(wanted===4 ? .55 : 1.25))
     source.start(t,at)
     song={level:wanted,source,fade,start:t-at}
   }catch(error){
     if(graph===owner&&wanted===level&&request===sequence){
       musicError=true;console.warn('战斗配乐加载失败',error)
     }
   }finally{
     if(graph===owner&&loading===wanted&&request===sequence)loading=0
     display()
   }
 }
 function advance(next){
   if(next<=level)return
   level=next;resumeAt=0;musicError=false
   cueMusic();display()
 }
 function end(){
   pressure(false)
   sequence++;level=loading=resumeAt=0
   fadeOut(.88);display()
   if(panel.open)panel.close()
 }
 function disconnect(handoff=false){
   loading=0
   if(graph){
     graph.fx.disconnect()
     if(handoff&&song&&active()){
       // The device lives on the parent. Its scheduled release can finish
       // even after removal of the outgoing frame.
       state.tail?.disconnect()
       state.tail=graph.master
       fadeOut(1.3)
     }else{
       fadeOut(0,true)
       graph.master.disconnect()
       state.tail?.disconnect()
       state.tail=null
     }
     graph=null
   }
   clearInterval(beat);beat=null
 }
 function failure(error){
   pending=false;failed=true;clearTimeout(timeout)
   disconnect();display()
   console.warn('战斗声音暂不可用',error)
 }
 function pressure(value){
   danger=value
   if(!danger||!active()||!graph||!state.fx){clearInterval(beat);beat=null}
   else if(!beat){beat=setInterval(()=>play('heart'),1250);play('heart')}
 }
 function sync(){
   if(!active()){disconnect();display();return}
   if(!graph){
     try{graph=makeGraph()}catch(error){failure(error);return}
   }
   const preview=pending
   pending=failed=false;clearTimeout(timeout)
   preload();cueMusic();display()
   if(preview)play('chime')
   pressure(danger)
 }
 function unlock(){
   if(!connected||!state.enabled||!Audio||document.hidden||(active()&&graph))return
   pending=true
   try{
     if(!ctx||ctx.state==='closed'){
       ctx?.removeEventListener('statechange',sync)
       ctx=state.context=new Audio({latencyHint:'interactive'})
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
   state.enabled=!(active()&&graph)
   remember('',state.enabled?'on':'off')
   if(state.enabled){musicError=fxError=false;unlock()}
   else{pending=failed=false;clearTimeout(timeout);sync()}
 })
 for(const name of ['score','fx']){
   const slider=el('mix-'+name),out=slider.nextElementSibling
   slider.value=state[name];out.value=slider.value+'%'
   slider.addEventListener('input',()=>{
     state[name]=Number(slider.value);out.value=slider.value+'%'
     remember('.'+name,slider.value)
     if(graph){
       const gain=name==='score'?graph.music.gain:graph.fx.gain
       gain.setTargetAtTime(state[name]/100,ctx.currentTime,.012)
       if(name==='score'){
         if(!state.score){sequence++;loading=0;fadeOut(.07,true)}
         else{musicError=false;cueMusic()}
       }else{preload();pressure(danger)}
     }
     display()
   })
   if(name==='fx')slider.addEventListener('change',()=>play('slash_steel'))
 }
 el('mixer').addEventListener('click',()=>{display();panel.showModal()})
 label.addEventListener('click',()=>{
   if(!active())return
   if(musicError){musicError=false;cueMusic()}
   if(fxError){fxError=false;preload()}
   display()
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
   disconnect(demo)
   connected=pending=false;clearTimeout(timeout)
   ctx?.removeEventListener('statechange',sync)
   if(demo)for(const type of ['click','keydown'])host.document.removeEventListener(type,gesture,true)
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)listen()})
 listen()
 async function play(type){
   if(!active()||!graph||!state.fx||fxError)return
   const owner=graph,began=ctx.currentTime
   if(!state.bank)await preload()
   if(!state.bank||!active()||owner!==graph||!state.fx||ctx.currentTime-began>.55)return
   try{
     const options=bank[type]||bank.impact_heavy
     const idx=variation[type]||0
     variation[type]=(idx+1)%options.length
     const [offset,duration]=options[idx]
     const node=ctx.createBufferSource(),t=ctx.currentTime
     node.buffer=state.bank
     node.connect(graph.fx);node.start(t,offset,duration)
     if(['break_shatter','impact_heavy','ultimate_slash','counter','slash_cross'].includes(type)){
       const duck=graph.duck.gain
       duck.cancelScheduledValues(t)
       duck.setTargetAtTime(type==='ultimate_slash' ? .36 : .59,t,.018)
       duck.setTargetAtTime(1,t+.19,.15)
     }
   }catch(error){fxError=true;display();console.warn('战斗音效播放失败',error)}
 }
 return {play,pressure,advance,end}
})()
