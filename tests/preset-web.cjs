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
assert((await p.innerText('#builtin-review pre')).includes('【猫神接续本轮】'))
await p.click('#modal-close')
const source=process.env.MEOW_FILE?JSON.parse(fs.readFileSync(process.env.MEOW_FILE,'utf8')):{prompts:[{name:'召唤术',content:'|小猫之神|测试'}]}
const result=await p.evaluate(async source=>{
let st=ST.store;VELLUM.closeCreationGate();st.state.settings.api.apiKey='test'
const extra=ST.catPrompt(source,"")
if(extra.includes("soliumbra_reply")||!extra.includes("|小猫之神|"))throw Error("import")
if(source.prompts.length>1)for(const style of ['正常','更舒缓','色色！']){
 if(ST.catPrompt(source,style).length<=extra.length)throw Error(style)
}

const r={};const old=ST.assemblePrompt
ST.assemblePrompt=o=>{r.preset=o.preset.name;r.order=o.preset.settings.prompts?.length;return old(o)}
ST.sendStream=async(_,a)=>{let t=a.messages.map(x=>x.content).join('\n');r.extra=!t.includes(extra)&&t.startsWith('【小猫之神')&&t.includes('【创作自由与后果】')&&t.split('【猫神接续本轮】').length===2&&t.includes('<options>');r.size=t.length;r.legacy=t.includes('七步完整展开');r.format=t.includes('伊瑟利亚 Web 叙事核心协议');r.count=t.split('伊瑟利亚 Web 叙事核心协议').length-1;throw Error('test')}
await st.sendGameMessage("出发");
const x=st.activePreset(),g=ST.PRESET_PROFILE.singles.find(g=>g.key==="view")
const off=ST.webPreset(x,{presetProfile:{toggles:{'cat-host':false,'cat-turn':false},singles:{intimacy:'cat-direct'},extraPrompt:extra}})
const body=off.settings.prompts[0].content
r.switches=!off.turnReminder&&!body.includes('【小猫之神')&&body.includes(extra)&&body.includes('坦率写出欲望')&&!body.includes('承接次日')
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
