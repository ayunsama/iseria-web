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
p.on('console',m=>{if(/ReferenceError|同步.*失败|世界书.*失败/.test(m.text())) errors.push(m.text().slice(0,160))});
p.on('pageerror',e=>errors.push(e.stack.slice(0,200)))
await p.route('**/*',r=>{
 const u=new URL(r.request().url());
 if(local && u.protocol==='file:') return r.continue();
 const f=path.resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
 if (u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
});
await p.goto(local?require('url').pathToFileURL(dir).href:'https://test.local/');await p.waitForFunction(()=>window.ST?.store?.state.initialized);
const assets=await p.evaluate(()=>ST.store.state.assets);check('载入世界书和预设',assets.worldbookEntries===Object.keys(require("../adventure/data/card39.json").entries).length&&assets.preset,assets);

let prompts=0; p.on('dialog',async d=>{prompts++;await d.accept()});
const f=p.frameLocator('#creation-iframe');
await f.locator('#iz-workbench').waitFor();
await f.locator('#open-btn-9').click();
await f.getByRole('button',{name:'应用开场'}).click();
await p.waitForFunction(()=>ST.store.activeChat()?.messages.length===1)
check('original opening',await p.evaluate(()=>ST.store.activeChat().messages[0].content===ISERIA.OPENINGS[8].text))
await p.click('#story-new')
await f.locator('#iz-workbench').waitFor()
await f.locator('#cc-name').fill('验收旅人');
await f.locator('#iz-open-dlc').click();
await f.getByRole('button',{name:/^大炎龙朝/}).click();
await f.getByRole('button',{name:'启用扩展'}).click();
await f.locator('#enable-dayan-dlc:checked').waitFor({state:'attached'});
await p.evaluate(()=>{ST.store.state.settings.api.apiKey='test';ST.sendStream=async(_,a)=>a.onChunk('<maintext>清晨。</maintext>')})
await p.locator('#btn-enter-iseria').click();
await p.locator('#creation-gate').waitFor({state:'hidden'});
const verify=async label=>{
 const result=await p.evaluate(()=>{
   const chat=ST.store.activeChat(),msg=chat.messages[0];
   const book=ST.store.state.lorebooks[0];
   const entries=ST.cardBookForTurn(book,chat.variables).entries;
   return {yan:chat.variables.世界.扩展?.yan,active:entries.some(e=>e.comment.startsWith('[DLC]大炎王朝')&&!e.disable),
     name:chat.variables?.主角?.基础信息?.姓名,snapshot:msg?.variablesAfter?.主角?.基础信息?.姓名,
     opening:chat.messages[1]?.parsed.maintext==='清晨。',entered:document.querySelector('#creation-gate').hidden};
 });
 check(label,result.yan&&result.active&&result.entered&&result.opening&&result.name==='验收旅人'&&result.snapshot===result.name,result);
};
await verify('created');
await p.reload();await p.waitForFunction(()=>window.ST?.store?.state.initialized);
await verify('restored');
await p.evaluate(()=>VELLUM.openPane('atlas',true));
await p.locator('.map-stage>img').evaluate(img=>img.decode());
const layout=await p.evaluate(()=>{
 const rects=Array.from(document.querySelectorAll('.map-pin[data-reg]'),b=>b.getBoundingClientRect());
 const stage=document.querySelector('.map-stage').getBoundingClientRect();
 const overlaps=rects.filter((a,i)=>rects.slice(i+1).some(b=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom));
 return [stage.width,rects.length,overlaps.length,rects.filter(a=>a.left<stage.left||a.right>stage.right||a.top<stage.top||a.bottom>stage.bottom).length];
});
check('atlas',layout[1]===11&&layout[2]===0&&layout[3]===0,layout);
await p.locator('[data-atab=codex]').click();
const banners=new Set();
for(const cat of ['迷宫','秘境','体系']){
 await p.locator('[data-ccat="'+cat+'"]').click();
 const urls=await p.locator('[data-codex-i] img[src*="codex/plates/"]').evaluateAll(async imgs=>{
   await Promise.all(imgs.map(img=>img.decode()));
   return imgs.map(img=>img.src);
 });
 urls.forEach(url=>banners.add(url));
}
check('20 distinct codex plates',banners.size===20,banners.size);
await p.evaluate(()=>VELLUM.openPane('director',true));
const tabs=await p.locator('[data-dc-mode]').evaluateAll(nodes=>nodes.map(n=>n.dataset.dcMode));
check('director tabs',tabs.join(',')==='narrative,decree',tabs);
await p.locator('[data-dc-mode=decree]').click();
await p.locator('#dc-toggle-adv').click();
check('advanced editor',await p.locator('#dc-toggle-adv').innerText()==='收起直改');
await p.locator('[data-dc-mode=narrative]').click();
await p.locator('#nd-director-note').waitFor({state:'attached'});
check('runtime errors',errors.length===0,errors.slice(0,2));
await p.close();
}
if(fails)process.exitCode=1;
}finally{await browser.close()}
})();
