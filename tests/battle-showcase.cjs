const run=require('./battle-audit.cjs'), assert=require('node:assert/strict')
run(async(p)=>{
 const failures=[]
 p.on('response',r=>{if(!r.ok())failures.push(r.url())})
 p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')failures.push(r.url())})
 await p.goto('https://test.local/legends-vs-omnis.html')
 for(const num of [1,2,3]){
   if(num>1)await p.click('[data-phase="'+num+'"]')
   const f=await p.locator('#battle-frame').elementHandle().then(h=>h.contentFrame())
   await f.waitForFunction(()=>typeof phase!=='undefined'&&phase==='fight'&&!busy)
   const snapshot=async(width,height)=>{
     await p.setViewportSize({width,height})
     await p.waitForTimeout(230)
     if(process.env.BATTLE_SHOTS)await p.screenshot({path:process.env.BATTLE_SHOTS+'-'+num+'-'+width+'.jpg',quality:89})
   }
   if(num===1||process.env.BATTLE_SHOTS){await snapshot(390,844);await snapshot(1280,850)}
   const result=await f.evaluate(async()=>{
     rate=250
     const startHP=units[2].max,initial=allies().length
     const until=performance.now()+18000
     let actions=0
     while(phase==='fight'&&performance.now()<until&&round<50){
       if(!busy){
         const o=customList().filter(o=>!o.reason&&learned[o.id-100].atoms.some(e=>e.type==='damage')).sort((a,b)=>Number(learned[b.id-100].isUltimate)-Number(learned[a.id-100].isUltimate))[0]
         if(o){skills();cast(o.id)}else{choose(0);act()}
         actions++
       }
       if(units.some(u=>!Number.isFinite(u.h)||u.h<0||u.h>u.max||u.h>0&&u.dead||[u.mp,u.sp,u.faith].some(n=>n!=null&&(!Number.isSafeInteger(n)||n<0))))throw Error('Invalid unit')
       await new Promise(r=>setTimeout(r,10))
     }
     return {startHP,initial,actions,round,result:report?.result,hp:units[2].h,events:events.filter(e=>/破韧|打断|反击|灾潮|连携|裂创|热震|渊毒/.test(e)).length}
   })
   console.log(num,result)
   assert.equal(result.initial,4)
   assert.ok(['victory','defeat'].includes(result.result))
   assert.ok(result.actions>0)
   await f.getByText('返回正文',{exact:false}).click()
   await p.waitForSelector('#phase-banner.is-show')
 }
 assert.deepEqual([...new Set(failures)],[])
})
