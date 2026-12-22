const {chromium}=require('playwright-core'), fs=require('fs'), path=require('path');
const local=process.argv[2]?.endsWith('.html');
const dir=path.resolve(process.argv[2]||'adventure');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
let fails=0;
function check(label,pass,value){if(!pass)fails++;console.log(pass?'PASS':'FAIL',label,JSON.stringify(value??'' ).slice(0,145))}
try{
for(const width of [390,1280]){
console.log('Width',width)
const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(20000);
let errors=[];
p.on('pageerror',e=>errors.push(e.stack.slice(0,200)))
await p.route('**/*',r=>{
 const u=new URL(r.request().url());
 if(local && u.protocol==='file:') return r.continue();
 const f=path.resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
 if (u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
});
await p.goto(local?require('url').pathToFileURL(dir).href:'https://test.local/');await p.waitForFunction(()=>window.ST?.store?.state.initialized);
const open=async()=>p.click('#gate-api')
await open()
for(const [field,value] of Object.entries({model:'test-model',baseUrl:'https://example.org/v1',apiKey:'dummy-key',secBaseUrl:'https://other.example.org/v1',secModel:'other',secApiKey:'dummy-other',temperature:'0'}))await p.fill('[name="'+field+'"]',value)
await p.click('#st-api-form [type=submit]')
await p.waitForFunction(()=>document.querySelector('#api-status').textContent.includes('回读确认'))
await p.fill('[name=model]','')
await p.fill('[name=baseUrl]','gemini-4-hydrogen')
await p.click('#st-api-form [type=submit]')
check('invalid address blocked',await p.evaluate(()=>document.querySelector('[name=model]').value==='gemini-4-hydrogen'&&document.querySelector('#api-status').dataset.error==='true'))
await p.click('#restore-api')
const verify=async label=>{
const v=await p.evaluate(async()=>{let a=(await ST.getSettings()).api,f=document.querySelector('#st-api-form').elements;return [a.model===f.model.value&&a.model==='test-model',a.apiKey==='dummy-key'&&f.apiKey.value===a.apiKey,a.baseUrl==='https://example.org/v1'&&f.baseUrl.value===a.baseUrl,a.secondary?.model==='other'&&f.secApiKey.value==='dummy-other',a.temperature===0]})
check(label,v.every(Boolean),v)}
await p.click('#modal-close');await open();await verify('reopen')
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized);await open();await verify('reload')
await p.goto('about:blank');await p.goto('https://test.local/');await p.waitForFunction(()=>window.ST?.store?.state.initialized);await open();await verify('return')
await p.click('#modal-close')
const old=await p.evaluate(()=>ST.store.activeChat().id)
p.on('dialog',d=>d.accept())
if(await p.isVisible('#gate-more'))await p.click('#gate-more summary')
await p.click('#gate-new')
await p.waitForFunction(id=>ST.store.activeChat().id!==id,old)
await p.waitForSelector('#creation-iframe')
check('keep old',await p.evaluate(id=>ST.store.state.chats.some(c=>c.id===id)&&ST.store.state.settings.api.model==='test-model',old))
await p.evaluate(()=>VELLUM.closeCreationGate())
await p.click('#story-new')
await p.waitForSelector('#creation-iframe')
// 使用当前网页保存入口，核对刷新后的真实请求体和副接口继承策略。
await p.evaluate(()=>{VELLUM.closeCreationGate();VELLUM.openSettings('api')})
await p.fill('[name=secBaseUrl]','')
await p.fill('[name=secApiKey]','')
await p.check('[name=secEnabled]')
await p.click('#st-api-form [type=submit]')
await p.waitForFunction(()=>document.querySelector('#api-status').textContent.includes('回读确认'))
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized)
await p.evaluate(()=>{VELLUM.closeCreationGate();VELLUM.openSettings('api')})
check('empty secondary URL stays linked',await p.inputValue('[name=secBaseUrl]')==='')
await p.fill('[name=baseUrl]','https://new.example.org/v1')
await p.selectOption('[name=varUpdateMode]','offload')
await p.click('#st-api-form [type=submit]')
await p.waitForFunction(()=>document.querySelector('#api-status').textContent.includes('回读确认'))
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized)
const result=await p.evaluate(async()=>{
 const s=ST.store,requests=[]
 VELLUM.closeCreationGate();VELLUM.closeDrawer()
 s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false}
 const original=window.fetch
 try {
  window.fetch=async(url,opts)=>{
   const body=JSON.parse(opts.body)
   requests.push([url,body.model,body.temperature])
   const content=body.model==='other'?'[]':'<maintext>沿河岸继续前行。</maintext>'
   return Response.json({choices:[{message:{content},finish_reason:'stop'}]})
  }
  const ok=await s.sendGameMessage('看向远方')
  return {ok,requests}
 }finally{window.fetch=original}
})
check('story respects zero temperature',result.ok&&result.requests[0]?.[2]===0,result)
check('both models follow changed address',result.requests.map(r=>r[1]).join(',')==='test-model,other'&&result.requests.every(r=>r[0]==='https://new.example.org/v1/chat/completions'),result)
check('runtime',!errors.length,errors)
await p.close()
}
if(fails)process.exitCode=1
}finally{await browser.close()}
})();
