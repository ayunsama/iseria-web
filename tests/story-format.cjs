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
 await p.goto('https://test.local/index.html');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:7000});
const text=`<scene location="阿尔比恩王国 · 南部乡野荒道" time="清晨" mood="冷冽而紧绷">泥泞的车辙里还结着一层薄霜。</scene>

清晨的风从东南的丘陵掠过，卷起枯黄的草屑和湿冷的雾气。石碑上刻着**往北，林登镇，十二里**。

<车夫|压低嗓音>别往桥上走。昨晚过去的三辆车，一辆都没回来。</车夫>

车夫勒住缰绳。他的袖口渗出一小片暗红。车厢后面有人在敲木板，三声急，两声缓。

---

**你可以立即采取以下行动：**
1. **立刻跳上马车**：随车夫前往林登镇。
2. **向西钻进小路**：沿着灌木丛绕过石桥。
3. **快速盘问再决定**：问他车厢里藏着谁。
4. **自行描述其他行动**。`
await p.evaluate(async text=>{
 VELLUM.closeCreationGate();VELLUM.closeDrawer()
 const st=ST.store
 st.state.settings.api.apiKey='test'
 ST.sendStream=async(_,args)=>args.onChunk('<maintext>'+text+'</maintext>')
 if(!await st.sendGameMessage('观察四周'))throw Error("turn failed")
},text)
await p.waitForSelector('.opt-btn',{timeout:5000})
const inspect=async()=>p.evaluate(()=>[document.querySelector('#placeLine').textContent,document.querySelector('#landscape').getAttribute('src'),document.querySelectorAll('.opt-btn').length,document.querySelector('#story-scroll').innerText])
for(const width of [1366,390]){
 await p.setViewportSize({width,height:850});await p.waitForTimeout(400)
 const [loc,url,n,body]=await inspect()
 console.log(width,loc,url,n,body.slice(0,95))
 await p.screenshot({path:'/tmp/prose'+width+'.jpg'})
 assert(loc.includes('荒道'));assert(!body.includes('<scene')&&!body.includes('**')&&!body.includes('行动：'));assert.equal(n,4)
 await p.locator('.opt-btn').last().click();assert(await p.locator('#story-input').evaluate(e=>document.activeElement===e))
}
await p.evaluate(text=>{
 const c=ST.store.activeChat();c.messages.at(-1).parsed={maintext:text,options:[]};ST.store.openModal('legacy')
},text)
await p.waitForTimeout(200)
assert.equal((await inspect())[2],4)
assert(await p.evaluate(()=>{
 const r=ST.storyFormat('书单\n1. 春\n2. 秋');return !r.options.length&&r.text.includes('春')&&ST.storyFormat('正文<选项栏>甲\n乙</选项栏>',['A','B']).options[0]==='A'
}))
assert.deepEqual(errors,[])
}finally{await b.close()}})()
