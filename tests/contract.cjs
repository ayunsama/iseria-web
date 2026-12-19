const {chromium}=require('playwright-core'), fs=require('fs'), path=require('path');
const local=process.argv[2]?.endsWith('.html');
const dir=path.resolve(process.argv[2]||'adventure');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
let fails=0;
function check(label,pass,value){if(!pass)fails++;console.log(pass?'PASS':'FAIL',label,JSON.stringify(value??'' ).slice(0,145))}
try{
for(const width of [1280,390]){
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
const assets=await p.evaluate(()=>ST.store.state.assets);check('载入世界书和预设',assets.worldbookEntries===369&&assets.preset,assets);

let prompts=0; p.on('dialog',async d=>{prompts++;await d.accept()});
const f=p.frameLocator('#creation-iframe');
await f.locator('#iz-workbench').waitFor();
if(width===1280){
 await f.locator('#open-btn-9').click();
 await f.getByRole('button',{name:'应用开场'}).click();
}
await f.locator('#cc-name').fill('验收旅人');
if(width===390){
 const skills=await f.locator("body").evaluate(async el=>{const w=el.ownerDocument.defaultView,d=w.document;w.generateRaw=async()=>JSON.stringify([{n:"落雷",lvl:1,d:"测试技能"}]);d.getElementById("cjc-job-name").value="雷术师";d.getElementById("cjc-desc").value="呼唤雷电";await w.generateCustomJobTree();await new Promise(r=>setTimeout(r,100));d.getElementById("equip-career").click();return [d.getElementById("cjc-tree").textContent,d.getElementById("cc-class").value,d.getElementById("cjc-status").textContent]});check("skill cards",skills[0].includes("落雷")&&skills[1]==="雷术师",skills)
}
if(width===390)await p.evaluate(()=>{ST.store.state.settings.api.apiKey="test";window.tried=0;ST.sendStream=async()=>{tried++;throw Error("offline")}})
await f.locator('.izwb-submit').click();
if(width===390){
 await p.waitForFunction(()=>window.tried&&!ST.store.state.isSending)
 check('single direct request',await p.evaluate(()=>tried===1&&document.querySelector('#creation-iframe').contentDocument.querySelector('#jrpg-result-box').style.display!=='block'))
}
await p.waitForTimeout(400);
console.log(errors.slice(0,2),await p.evaluate(()=>[document.querySelector('#cg-status').textContent,ST.store.activeChat().name,!!ST.store.activeChat().contract]))
check('saved contract',await p.evaluate(()=>!!ST.store.activeChat().contract && !ST.store.activeChat().messages.length))
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized)
await p.evaluate(()=>{ST.store.state.settings.api.apiKey='test';window.calls=[];ST.sendStream=async(r,args)=>{calls.push(JSON.stringify(args.messages));args.onChunk('<maintext>钟声从城门传来。</maintext>')}})
await p.click('#btn-enter-iseria')
await p.waitForTimeout(600)
console.log(await p.evaluate(()=>[calls.length,document.querySelector('#cg-status').textContent,ST.store.activeChat().messages.length,ST.store.activeChat().contract?.scene?.slice(0,20)]))
check('model',await p.evaluate(()=>calls.length===1&&calls[0].includes('验收旅人')&&ST.store.activeChat().messages.length===2))
check('scene',await p.evaluate(x=>ST.store.activeChat().contract?.scene===(x===1280?ISERIA.OPENINGS[8].text:''),width))
await p.click('#story-saves')
await p.click('#save-slot')
await p.waitForFunction(()=>ST.store.state.chats.length===2)
check('manual save',await p.evaluate(()=>ST.store.state.chats.some(c=>c.name.startsWith('手动'))))
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized)
check('restored',await p.evaluate(()=>ST.store.activeChat().messages.length===2&&ST.store.state.chats.length===2))
check('runtime',!errors.length,errors)
await p.close()
}
if(fails)process.exitCode=1
}finally{await browser.close()}
})();
