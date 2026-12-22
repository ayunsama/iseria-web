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
 await p.goto('https://test.local/index.html#preset-review');await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:7000});
await p.waitForSelector('#builtin-review[open] pre',{timeout:4000})
assert.equal(await p.locator('.pm-row').count(),43)
assert(!(await p.innerText('#builtin-review pre')).includes('猫神'))
p.once('dialog',d=>d.accept('新条目'))
await p.click('.pm [data-add]')
await p.fill('.pm textarea','独立自建')
await p.click('.pm [data-first]')
assert((await p.innerText('#builtin-review pre')).startsWith('独立自建'))
await p.locator('.pm-row button').first().dragTo(p.locator('.pm-row button').nth(2))
assert((await p.locator('.pm-row button').nth(2).innerText()).includes('新条目'))
await p.click('.pm [data-last]')
assert((await p.innerText('#builtin-review pre')).endsWith('独立自建'))
p.once('dialog',d=>d.accept())
await p.click('.pm [data-del]')
await p.fill('.pm textarea','【伊瑟利亚 Web 叙事核心协议】测试标记 <maintext><选项栏>')
await p.click('.pm [data-expand]')
assert(!await p.isVisible('.pm-list'))
await p.click('.pm [data-expand]')
assert(await p.isVisible('.pm-list'))
await p.click('.pm [data-down]')
await p.click('.pm button[type=submit]')
await p.waitForFunction(()=>ST.store.state.settings.presetProfile?.modules?.order?.[1]==='web-core-protocol')
await p.reload()
await p.waitForSelector('#builtin-review pre')
const source=await p.innerText('#builtin-review pre')
assert(source.startsWith('【语言与篇幅】')&&source.includes('测试标记'))
await p.click('#modal-close')
const result=await p.evaluate(async source=>{
let st=ST.store;VELLUM.closeCreationGate();st.state.settings.api.apiKey='test'
const r={};const old=ST.assemblePrompt
ST.assemblePrompt=o=>{r.preset=o.preset.name;r.order=o.preset.settings.prompts?.length;return old(o)}
ST.sendStream=async(_,a)=>{let t=a.messages.map(x=>x.content).join('\n');r.extra=t.includes('测试标记')&&!t.includes('猫神')&&t.includes('【本回合硬性格式锚点】');r.size=t.length;r.legacy=t.includes('七步完整展开');r.format=t.includes('伊瑟利亚 Web 叙事核心协议');r.count=t.split('伊瑟利亚 Web 叙事核心协议').length-1;throw Error('test')}
await st.sendGameMessage("出发");
const x=st.activePreset(),g=ST.PRESET_PROFILE.singles.find(g=>g.key==="view")
r.switches=ST.webPreset(x,st.state.settings).settings.prompts[0].content===source
r.swap=g.items.every(it=>{
 const prompt=ST.webPreset(x,{presetProfile:{singles:{view:it.id}}}).settings.prompts[0].content
 return g.items.every(choice=>{
  const rule=x.settings.prompts.find(p=>p.identifier===choice.id)?.content.trim()
  return rule && prompt.includes(rule)===(it===choice)
 })
})
const custom={settings:{prompts:[]}};r.kept=ST.webPreset(custom,{})===custom
const parser=new ST.StreamTagParser(ST.mergeTags([]),ST.DEFAULT_OPAQUE_TAGS)
const events=[]
let live={maintext:'',sum:'',raw:''}
for(const ch of '<game><maintext>抵达</maintext><options><option>查看</option><option>离开</option></options><summary>城门</summary><UpdateVariable><JSONPatch>[]</JSONPatch></UpdateVariable></game>'){
 const batch=parser.feed(ch)
 events.push(...batch)
 live=ST.applyStreamEvents(live,batch)
 if(live.sum.includes('<'))throw Error('tag leak')
}
const turn=ST.aggregateEvents(events.concat(parser.finish()))
r.turn=live.raw===''&&live.sum==='城门'&&turn.maintext==='抵达'&&turn.sum==='城门'&&turn.options.join()==='查看,离开'&&turn.unknown.UpdateVariable==='<JSONPatch>[]</JSONPatch>'
return r
},source)
console.log(result);assert(result.turn&&result.extra&&result.switches)
assert(result.count===1&&!result.legacy&&result.swap&&result.kept)
}finally{await b.close()}})()
