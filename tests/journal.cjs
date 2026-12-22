const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||__dirname+'/../adventure'),original=process.argv[3]||root+'/js';
global.window=global;global.document={addEventListener(){}};global.ST={};
for(const f of ['visual-assets','region','people','world-map','expedition','world-preview','journal']){
const file=f==='journal'?root+'/js/journal.js':original+'/'+(!process.argv[3]&&['region','people'].includes(f)?'sillytavern/':'')+f+'.js';
vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file})
}
const J=IseriaJournal,V=ISERIA_VISUALS;
assert.equal(J.gods.length,30);
for(const g of J.gods){
 assert.equal(V.resolveFaith(g.name)?.id,g.id,g.name);
 assert.equal(V.resolveCodexVisual('神明',g.name).gallery.length,1,g.name);
 assert(fs.existsSync(root+'/'+V.resolveGodImage(g.name).split('?')[0]))
}
assert.equal(V.resolveFaith('希索拉'),null);
assert.equal(V.resolveFaith('丰收与四季之神 · 奥雷利亚').id,'aurelia');
assert.equal(V.resolveFaithGallery('冰祖 · 图腾诸神 · 乌尔坎古神').length,9);
assert.equal(V.resolveFaithGallery('星晷 · 奥术 · 界碑契约 · 齿轮先知').length,4);
assert.equal(V.resolveFaith('涅柔斯').id,'nereus');
for(const f of J.flags){
 const file=V.resolveCrest(f.name);assert.equal(file,'assets/banners/'+f.id+'.webp',f.name);assert(fs.existsSync(root+'/'+file))
}
for(const r of ISERIA_MAP.WORLD)assert.equal(V.resolveRegionFlag(r.name),'assets/banners/'+r.id+'.webp');
const g=J.gods[0],v={世界:{日期:'圣光历1497年',神明池:{}},同伴:{甲:{人物ID:'a'}},主要NPC:{甲:{人物ID:'b'}},家族:{成员:{甲:{人物ID:'a'}}},$flags:{世界状态:{势力控制:{城:'甲'}}}};
assert.equal(J.level(g,v)[0],'强神 · 5000 纪元基准');
for(const n of [0,499,500,2999,3000]){v.世界.神明池[g.name]=n;assert.equal(J.level(g,v)[0].split(' ')[0],n<500?'弱神':n<3000?'常神':'强神')}
const chat={variables:v,messages:[{variablesAfter:structuredClone(v)}]};
v.$flags.世界状态.势力控制.城='乙';chat.messages.push({variablesAfter:v});const before=JSON.stringify(chat);
assert.equal(J.snapshot(chat).people.length,2);assert.equal(J.history(chat).length,1);assert.equal(JSON.stringify(chat),before);
chat.messages.pop();assert.equal(J.history(chat).length,0);v.前传DLC=true;assert.equal(J.snapshot(chat).sites.length,0);
assert.equal(J.snapshot(null).logs.length,0);assert.equal(J.level(g,{世界:{日期:'1800'}})[0].slice(0,2),'弱神');
console.log('PASS 30 gods, 21 flags, 11 map IDs, tiers, ambiguous names, snapshots and alternate timeline');
const nav=Array.from({length:11},(_,i)=>({dataset:{ij:String(i)},classList:{toggle(){}},click(){this.onclick()}}));
const search={value:''},result={value:'18'},output={querySelectorAll(){return []},querySelector(){return result}};
const container={querySelectorAll(){return nav},querySelector(s){return s==='.ij-search-input'?search:s==='#ij-list'?output:{style:{}}}};
const host={querySelectorAll(){return []},querySelector(s){return s==='#ij'?container:null}};
global.Image=class{decode(){return Promise.resolve()}};
ST.store={activeChat:()=>chat};
const source=fs.readFileSync(root+'/js/app-shell.js','utf8'),start=source.indexOf('function renderAtlas(host)'),end=source.indexOf('/* ---------------- 设置模态窗',start);
assert(start>=0&&end>start);
const shellState={atlasTab:'map',atlasRegion:'world'};
const render=new Function('shellState','getStore','esc',source.slice(start,end)+';return renderAtlas;')(shellState,()=>ST.store,String);
render(host);assert(host.innerHTML.includes('assets/banners/albion.webp'));
shellState.atlasTab='journal';render(host);
assert(output.innerHTML.includes('solion.webp'));
v.世界.世界见闻={动态新闻:{和约:{内容:'两国停战'}}};
v.世界.当前地点='蔷薇镇';v.前传DLC=false;
for(const el of nav){el.click();assert(output.innerHTML);if(el===nav[10])assert(result.textContent.includes('活跃战线'));if(el===nav[9])assert(output.innerHTML.includes('只读'));if(el===nav[7])assert(output.innerHTML.includes('停战'));if(el===nav[8])assert(output.innerHTML.includes('石桥镇'))}
shellState.atlasTab='map';shellState.atlasRegion='albion';render(host);assert(host.innerHTML.includes('蔷薇镇'));
console.log('PASS atlas render and 11 journal views with simulated DOM');
