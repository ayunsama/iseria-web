const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850}}),dir=path.resolve(process.cwd(),'adventure');
 const errors=[];p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
 if(u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
 });
 await p.addInitScript(()=>{Math.random=()=>0.55})
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:20000});
p.setDefaultTimeout(8000)
let accept=true
p.on('dialog',d=>accept?d.accept():d.dismiss())
const reload=async()=>{await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized)}
const memory=()=>p.evaluate(()=>{const c=ST.store.activeChat();return [c.id,c.messages.length,c.variables.世界.当前地点,c.directorPlan?.directorNote]})
const original=await p.evaluate(async()=>{
 const s=ST.store,c=s.activeChat()
 if(!await s.startWithOpening(null,c.variables,"我的契约"))throw Error("contract")
 VELLUM.openCreationGate()
 return c.id
})
await p.click('#pending-quick-test')
await p.waitForSelector('#creation-gate',{state:'hidden'})
const [trial]=await memory()
assert.notEqual(original,trial)
await reload()
assert.ok(await p.evaluate(id=>ST.store.state.chats.find(c=>c.id===id)?.contract?.profile==='我的契约',original))
await p.evaluate(()=>{VELLUM.openPane('status',true);VELLUM.openPane('director',true)})
await p.fill('#nd-director-note','雨将至')
await p.click('#nd-save-note')
await p.waitForFunction(()=>ST.store.activeChat().directorPlan?.directorNote==="雨将至")
await reload()
assert.equal((await memory())[3],'雨将至')
await p.evaluate(async()=>{
 const st=ST.store
 VELLUM.openPane('status',true);VELLUM.openPane('director',true)
 const v=structuredClone(st.activeChat().variables)
 v.世界.当前地点="冬堡"
 await st.setChatVariables(v)
})
await p.click('[data-dc-mode=decree]')
await p.fill('#dc-input','请裁定明日天气')
await p.evaluate(()=>{
 ST.store.state.settings.api.apiKey='mock'
 ST.sendStream=async(_,a)=>{await new Promise(res=>window.release=res);a.onChunk('<DIRECTOR_OPS>{"setValues":{"level":15}}</DIRECTOR_OPS>')}
})
await p.locator('#dc-input').press('Enter')
await p.waitForFunction(()=>window.release)
await p.fill('#story-input','留在原旅途')
await p.evaluate(id=>{ST.store.selectChat(id);release()},original)
await p.waitForFunction(()=>!document.querySelector('#dc-input')?.disabled)
assert.equal(await p.inputValue('#story-input'),'')
assert.equal(await p.evaluate(()=>ST.store.activeChat().variables.主角.基础状态.总等级),1)
await p.evaluate(id=>{ST.store.selectChat(id);VELLUM.openPane('status',true)},trial)
assert.equal(await p.inputValue('#story-input'),'留在原旅途')
await p.evaluate(async()=>{
 const st=ST.store
 ST.sendStream=async(_,a)=>a.onChunk('<maintext>第二章的钟声。</maintext>')
 if(!await st.sendGameMessage("赶路"))throw Error("turn")
})
assert.equal(await p.locator('.sf-grow').count(),1)
await p.evaluate(()=>VELLUM.closeDrawer())
const history=async()=>{await p.click('#story-more summary');await p.click('#btn-story-history')}
await p.setViewportSize({width:390,height:844})
await history()
assert.ok(await p.locator('#modal-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
accept=false
await p.click('[data-hback="0"]')
assert.equal((await memory())[1],3)
accept=true
await p.click('[data-hbranch="0"]')
await p.waitForFunction(id=>ST.store.activeChat().id!==id,trial)
assert.equal((await memory())[1],1)
await p.evaluate(id=>{ST.store.selectChat(id);window.save=ST.saveChat;ST.saveChat=async()=>{throw Error("disk full")}},trial)
await history()
await p.click('[data-hback="0"]')
assert.equal((await memory())[1],3)
assert.ok(await p.isVisible('#modal-body'))
await p.evaluate(()=>{ST.saveChat=window.save})
await p.click('[data-hback="0"]')
await p.waitForSelector('#modal-mask',{state:'hidden'})
await reload()
assert.deepStrictEqual((await memory()).slice(0,3),[trial,1,"林登镇 · 断木酒馆"])
// The player moves on while secondary requests are in flight.
const race=await p.evaluate(async id=>{
 const st=ST.store
 let finishTick,finishSummary
 ST.worldTickAgent.run=()=>new Promise(resolve=>finishTick=resolve)
 const waitTick=st.runWorldTickNow()
 st.selectChat(id)
 finishTick({ok:true,tick:{turn:1}})
 const tick=await waitTick
 const cross=st.activeChat().worldTicks?.length||0
 ST.createCompactor=()=>({decide:()=>({compact:true,toIndexExclusive:1}),
   compact:()=>new Promise(resolve=>finishSummary=resolve),mergePlan:()=>null})
 const waitSummary=st.runCompactionNow()
 const now=st.activeChat(),v=structuredClone(now.variables)
 v.主角.基础属性.力量=17
 await st.setChatVariables(v,now)
 finishSummary({ok:true,volume:{index:1,fromTurn:1,toTurn:1,summary:'旧记录'}})
 const summary=await waitSummary
 return [tick.ok,cross,summary.ok,st.activeChat().variables.主角.基础属性.力量]
},original)
assert.deepStrictEqual(race,[false,0,false,17])
await reload()
assert.equal(await p.evaluate(()=>ST.store.activeChat().variables.主角.基础属性.力量),17)
// A provider can ignore AbortSignal. Do not wait for it or accept its late output.
await p.evaluate(()=>{
 ST.store.state.settings.api.apiKey='mock'
 ST.sendStream=async(_,a)=>{await new Promise(r=>window.releaseStory=r);a.onChunk('<maintext>过期的回复</maintext>')}
})
await p.click('#btn-enter-iseria')
await p.waitForFunction(()=>!!window.releaseStory)
await p.click('#cg-stop')
await p.waitForFunction(()=>!ST.store.state.isSending,null,{timeout:1500})
assert.equal((await memory())[1],0)
await p.evaluate(()=>{ST.sendStream=async(_,a)=>a.onChunk('<maintext>本次回复</maintext>')})
await p.click('#btn-enter-iseria')
await p.waitForSelector('#creation-gate',{state:'hidden'})
await p.evaluate(async()=>{
 releaseStory()
 await window.setChatMessages([{message_id:1,message:"更新后的正文",is_hidden:true}])
})
await reload()
assert.deepStrictEqual(await p.evaluate(()=>{const m=ST.store.activeChat().messages;return [m.length,m[1].content,m[1].is_hidden]}),[2,"更新后的正文",true])
await p.evaluate(()=>{
 ST.store.state.settings.api.apiKey='mock'
 window.sendReal=ST.sendStream
 ST.sendStream=async()=>{await new Promise(resolve=>window.failStory=resolve);throw Error('offline')}
})
await p.fill('#story-input','第一份行动')
await p.click('#story-send')
await p.waitForFunction(()=>window.failStory)
await p.fill('#story-input','下一回合草稿')
await p.evaluate(()=>window.failStory())
await p.click('#recover-action')
assert.equal(await p.inputValue('#story-input'),'第一份行动')
await p.click('#recover-action')
assert.equal(await p.inputValue('#story-input'),'下一回合草稿')
const protocols=await p.evaluate(async()=>{
 VELLUM.closeCreationGate()
 const st=ST.store
 ST.sendStream=window.sendReal
 const cases=[]
 for(const provider of ['anthropic','gemini','openai']){
 await st.createChat('协议测试')
 st.state.settings.agent={enabled:false,ledgerEnabled:false}
 st.state.settings.api={provider,baseUrl:'https://mock.test/',apiKey:'mock',model:'main',varUpdateMode:'offload',secondary:{enabled:true,model:'side'}}
 const calls=[]
 window.fetch=async(url,opts)=>{
   const body=JSON.parse(opts.body)
   const side=body.model==='side'||url.includes('side:')
   calls.push([url,side])
   const text=side?JSON.stringify([{op:'replace',path:'/主角/基础状态/经验值/基础获取',value:200}]):'<maintext>你获得200经验值。</maintext>'
   const data=provider==='openai'?{choices:[{delta:{content:text}}]}:provider==='gemini'?{candidates:[{content:{parts:[{text}]},finishReason:'STOP'}]}:{type:'content_block_delta',delta:{type:'text_delta',text}}
   return new Response('data: '+JSON.stringify(data)+'\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}})
 }
 const ok=await st.sendGameMessage('完成试炼')
 const c=st.activeChat()
 cases.push([provider,ok,c.messages.length,c.variables.主角.基础状态.总等级,calls,st.state.toast.message])
 }
 return cases
})
for(const [provider,ok,count,level,calls] of protocols){
 assert.deepEqual([ok,count,level,calls.map(c=>c[1])],[true,2,2,[false,true]],provider)
}
assert.deepStrictEqual(errors,[])
console.log('PASS trial, director, pane, drafts, branch and rollback')
}finally{await b.close()}})()
