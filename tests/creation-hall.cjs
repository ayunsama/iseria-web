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
const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(4000);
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
await f.locator('#open-btn-9').click();
await f.getByRole('button',{name:'应用开场'}).click();
await f.locator('#cc-name').fill('验收旅人');
if(width===1280){
 const before=prompts;
 await f.locator('.izwb-submit').click();
 check('single submit', prompts===before+1);
 await f.locator('#jrpg-result-box').waitFor();
 await f.locator('#home-confirm-popup button').first().click();
}
await p.locator('#btn-enter-iseria').click();
await p.locator('#creation-gate').waitFor({state:'hidden'});
const verify=async label=>{
 const result=await p.evaluate(()=>{
   const chat=ST.store.activeChat(),msg=chat.messages[0];
   return {name:chat.variables?.主角?.基础信息?.姓名,snapshot:msg?.variablesAfter?.主角?.基础信息?.姓名,
     opening:msg?.content===ISERIA.OPENINGS[8].text,entered:document.querySelector('#creation-gate').hidden};
 });
 check(label,result.entered&&result.opening&&result.name==='验收旅人'&&result.snapshot===result.name,result);
};
await verify('created');
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized);
await verify('restored');
check('runtime errors',errors.length===0,errors.slice(0,2));
await p.close();
}
if(fails)process.exitCode=1;
}finally{await browser.close()}
})();
