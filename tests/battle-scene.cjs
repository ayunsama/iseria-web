const run=require('./battle-audit.cjs'),assert=require('node:assert/strict')
const manifest=require('../adventure/assets/battle/vfx/manifest.json')
run(async(p,load)=>{
 const f=await load()
 assert.equal(Object.keys(manifest).length,12)
 await f.waitForFunction(()=>!!window.BattleFX)
 await f.evaluate(()=>{rate=1})
 for(const [key,item] of Object.entries(manifest)){
   const visible=await f.evaluate(async({key,item})=>{
     await BattleScene.overlay(key,$('u2'),{name:key,atoms:[]})
     const el=document.querySelector('.vfx-film')
     if(!el||el.tagName!=='CANVAS')return false
     await new Promise(r=>setTimeout(r,Math.round(item.ms*.38)))
     const data=el.getContext('2d').getImageData(0,0,item.width,item.height).data
     return data.some((n,i)=>i%4!==3&&n>100)
   },{key,item})
   assert.ok(visible,key)
   await f.waitForFunction(()=>!document.querySelector('.vfx-film'))
   console.log('PASS',key)
 }
 await f.evaluate(async()=>{
   const u=$('u2')
   await BattleScene.overlay('missing',u,{name:'霜',type:'魔法',atoms:[]})
 })
 await f.waitForSelector('main canvas')
 await f.waitForFunction(()=>!document.querySelector('main canvas'))
 await f.click('#sound')
 await f.waitForFunction(()=>$('sound').getAttribute('aria-pressed')==='true')
 await f.waitForFunction(()=>$('battle-track').dataset.track==='omens'&&!!parent.__iseriaBattleSound.bank)
 // The story encounter has no external phase tabs. Exercise both triggers.
 await f.evaluate(()=>{round=2;BattleScene.score()})
 await f.waitForFunction(()=>$('battle-track').dataset.track==='colossus')
 await f.evaluate(()=>{for(const id of enemies())units[id].h=20;BattleScene.score()})
 await f.waitForFunction(()=>$('battle-track').dataset.track==='descent')
 await f.evaluate(()=>{for(const id of enemies())units[id].h=units[id].max;round=1;BattleScene.score()})
 assert.equal(await f.locator('#battle-track').getAttribute('data-track'),'descent')
 console.log('PASS story round and low-HP music changes')
 await f.evaluate(()=>{for(const key of ['clock','heart','break_shatter','shield_hex','slash_cross'])BattleScene.voice(key)})
 await f.click('#sound')
 assert.equal(await f.locator('#sound').textContent(),'声音 关')
 assert.equal(await f.locator('#sound').getAttribute('aria-pressed'),'false')
 const mark=await f.evaluate(()=>{
   const b=units[2]
   b.poise=1;Tactics.impact(hero,b,{name:'重斩',crit:true});paint()
   return [document.querySelector('.battle-mark.break')?.textContent,document.querySelector('.battle-slice.assist strong')?.textContent]
 })
 assert.deepEqual(mark,['BREAK','连携追击 +1'])
 await f.waitForFunction(()=>!document.querySelector('.battle-slice,.battle-mark,.vfx-film'))
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await f.evaluate(async()=>{
   await BattleScene.overlay('fire_burst',$('u2'),{name:'火'})
   return document.querySelectorAll('.vfx-film').length
 }),0)
 console.log('PASS load, cleanup, fallback, audio switch, reduced motion')
})
