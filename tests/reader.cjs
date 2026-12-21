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
await p.evaluate(()=>{
 VELLUM.closeCreationGate();VELLUM.closeDrawer()
 const st=ST.store,c=st.activeChat(),v=ST.initialStatData()
 Object.assign(v.世界,{当前地点:'河畔酒馆',天气:'小雨',时间:'黄昏'})
 const text='雨点敲在铜皮屋檐上。你推开河畔酒馆沉重的木门，潮湿的斗篷还在滴水，炉火的暖意已扑面而来。\n\n<吟游诗人|低声>你也听见了？林子里今天敲了十三下钟。</吟游诗人>\n\n他停下手中的琴，把一张泛黄的地图推到你面前。墨迹最深的地方，正是你们刚刚离开的祈祷林。\n\n<黛芙妮>等一下。这条小路，昨天明明还没有。</黛芙妮>'
 c.variables=v;c.messages=[{role:'assistant',content:text,id:'story',parsed:{maintext:text,options:['查看地图','向诗人打听钟声','与黛芙妮商量']},variablesAfter:structuredClone(v)}]
 st.openModal('readerTest')
})
await p.waitForSelector('.dlg-av')
for(let width of [1366,390]){
 await p.setViewportSize({width,height:844})
 await p.waitForTimeout(400)
 await p.screenshot({path:'/tmp/read'+width+'.jpg'})
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.querySelector("#landscape").src.endsWith("/0.webp")&&new URL(document.querySelector(".dlg-av").src).pathname.endsWith("/bard.jpg")&&[...document.querySelectorAll("#landscape,.dlg-av")].every(i=>i.naturalWidth>0)))
 console.log(await p.evaluate(()=>[document.body.scrollWidth,...[...document.querySelectorAll('#landscape,.dlg-av')].map(e=>[e.src.slice(-30),e.naturalWidth])]))
 for(let name of ['手卷','专注','沉浸']){
 await p.click('#reading',{timeout:2500})
 await p.getByRole('button',{name,exact:true}).click({timeout:2500})
 await p.waitForTimeout(300);await p.screenshot({path:"/tmp/"+name+width+".jpg"})
 }
}
const faces=await p.evaluate(()=>{
 const chat=ST.store.activeChat(),v=chat.variables
 v.主要NPC={}
 const out=[]
 for(const 职业 of ['制图师','领航员','水手','花商']){
   for(const 性别 of ['男','女']){
     v.主要NPC.测试人物={基础信息:{职业,性别}}
     out.push(new URL(IseriaReader.avatar('测试人物',''),location.href).pathname.split('/').pop())
   }
 }
 return out
})
assert(['extra1.jpg','fisherman.jpg'].includes(faces[4]),'male sailor pool')
assert.deepStrictEqual(faces,['cartographer_m.jpg','extra2.jpg','extra3.jpg','navigator_f.jpg',faces[4],'sailor_f.jpg','extra19.jpg','florist_girl.jpg'])
for(const f of faces)assert(fs.existsSync(path.join(dir,'assets/roles',f)))
assert.deepEqual(errors,[])
}finally{await b.close()}})()
