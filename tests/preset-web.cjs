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
const result=await p.evaluate(async()=>{
let st=ST.store;VELLUM.closeCreationGate();st.state.settings.api.apiKey='test'
const r={};const old=ST.assemblePrompt
ST.assemblePrompt=o=>{r.preset=o.preset.name;r.order=o.preset.settings.prompts?.length;return old(o)}
ST.sendStream=async(_,a)=>{let t=a.messages.map(x=>x.content).join('\n');r.size=t.length;r.legacy=t.includes('七步完整展开');r.format=t.includes('伊瑟利亚 Web 叙事核心协议');r.count=t.split('伊瑟利亚 Web 叙事核心协议').length-1;throw Error('test')}
await st.sendGameMessage("出发");
const x=st.activePreset(),g=ST.PRESET_PROFILE.singles.find(g=>g.key==="view")
r.swap=g.items.every(it=>{
 const prompt=ST.webPreset(x,{presetProfile:{singles:{view:it.id}}}).settings.prompts[0].content
 return g.items.every(choice=>{
  const rule=x.settings.prompts.find(p=>p.identifier===choice.id)?.content.trim()
  return rule && prompt.includes(rule)===(it===choice)
 })
})
const custom={settings:{prompts:[]}};r.kept=ST.webPreset(custom,{})===custom
return r
})
console.log(result)
assert(result.count===1&&!result.legacy&&result.swap&&result.kept)
}finally{await b.close()}})()
