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
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,180))});
await p.route('**/*',r=>{
 const u=new URL(r.request().url());
 if(local && u.protocol==='file:') return r.continue();
 const f=path.resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
 if (u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
});
await p.goto(local?require('url').pathToFileURL(dir).href:'https://test.local/');await p.waitForFunction(()=>window.ST?.store?.state.initialized);
const assets=await p.evaluate(()=>ST.store.state.assets);check('载入世界书和预设',assets.worldbookEntries===369&&assets.preset,assets);
const reliability=await p.evaluate(async()=>{
 const s=ST.store,initial=s.activeChat(),save=ST.saveChat,settings=ST.saveSettings;
 const results=[];
 let release;
 const gate=new Promise(r=>release=r);
 ST.saveChat=async()=>gate;
 const first=s.createChat('写入中');
 const second=s.createChat('重复');
 release();const ids=await Promise.all([first,second]);
 results.push(ids.filter(Boolean).length===1);
 ST.saveChat=save;
 for(const id of ids.filter(Boolean))await s.removeChat(id);
 s.selectChat(initial.id);
 const before=s.state.settings;
 ST.saveSettings=async()=>{};
 await Promise.all([s.updateSettings({probeOne:1}),s.updateSettings({probeTwo:2})]);
 results.push(s.state.settings.probeOne===1&&s.state.settings.probeTwo===2);
 ST.saveSettings=async()=>{throw Error('disk')};
 try{await s.updateSettings({probeOne:3})}catch{}
 ST.saveSettings=async()=>{};
 await s.updateSettings({probeTwo:4});
 results.push(s.state.settings.probeOne===1&&s.state.settings.probeTwo===4);
 s.state.settings=before;ST.saveSettings=settings;
 const backup=await ST.exportAllData();
 for(const change of [x=>x.chats[0].messages=[{id:'a',role:'user'},{id:'a',role:'assistant'}],x=>x.chats[0].variables.主角=[],x=>x.settings=[],x=>x.chats[0].messages=[{id:'m',role:'user',variablesAfter:4}]]){
  const b=ST.clone(backup);change(b);let rejected=false;
  try{await ST.importAllData(b)}catch{rejected=true}
  results.push(rejected);
  if(!rejected)await ST.importAllData(backup);
 }
 for(const reason of ['length','content_filter','stop']){
  let rejected=false;
  const body='data: '+JSON.stringify({choices:[{delta:{content:'回复'},finish_reason:reason}]})+'\n\ndata: [DONE]\n\n';
  try{await ST.sendStream({call:async()=>({response:new Response(body)})},{onChunk(){}})}catch{rejected=true}
  results.push(rejected===(reason!=='stop'));
 }
 return results;
});
['新建旅途写盘防连点','并发设置保留两次变更','设置写入失败后队列恢复','重复楼层标识拒绝导入','角色数组拒绝导入','空设置表拒绝覆盖','损坏楼层快照拒绝导入','长度截断拒绝提交','过滤截断拒绝提交','正常结束可提交'].forEach((name,i)=>check(name,reliability[i]));
const locks=await p.evaluate(async()=>{
 const s=ST.store,active=s.activeChat(),del=ST.deleteChat;
 let unlock;const gate=new Promise(r=>unlock=r);
 const restoring=s.restoreData(async()=>{await gate;throw Error('模拟下载失败')}).catch(()=>false);
 const denied=!await s.createChat('恢复中禁止创建')&&!await s.setChatVariables(active.variables)&&s.activeChat()===active;
 unlock();await restoring;
 ST.deleteChat=async()=>{throw Error('删除失败')};
 const kept=!await s.removeChat(active.id)&&s.activeChat()===active;
 ST.deleteChat=del;
 const temp=await s.createChat('写入恢复');
 await s.removeChat(temp);s.selectChat(active.id);
 const hung=()=>new Response(new ReadableStream({start(){}}),{status:503});
 const http=async(timeout,signal)=>{
  try{await ST.sendStream({timeout,call:async()=>({response:hung()})},{signal,onChunk(){}})}catch(e){return e.message}
 };
 const ctrl=new AbortController(),wait=http(5000,ctrl.signal);
 setTimeout(()=>ctrl.abort(),10);
 const abort=await Promise.race([wait,new Promise(r=>setTimeout(()=>r('超时'),500))]);
 return [denied,kept,!!temp,abort==='已停止',(await http(25)).includes('503')];
});
['恢复期间禁止建档和覆盖','删除失败保留旅途','异常后写锁释放','HTTP错误正文支持停止','HTTP错误正文超时'].forEach((name,i)=>check(name,locks[i]));
const txn=await p.evaluate(()=>{
 const v=ST.initialStatData(),h=v.主角.基础状态;
 h.信仰之池={当前:2,最大:20};
 const settle=(state,text,ops=[])=>{
  const c={variables:state,messages:[{role:'user',content:'旅行'}]};
  return ST.settleTurn(c,c,{content:text,parsed:{maintext:text,unknown:{UpdateVariable:'<JSONPatch>'+JSON.stringify(ops)+'</JSONPatch>'}}},[]).finalChat.variables;
 };
 const first=settle(v,'短休',[{op:'replace',path:'/世界/恢复/类型',value:'短休'},{op:'delta',path:'/主角/基础状态/信仰之池/当前',value:6}]);
 const second=settle(first,'歇息片刻'),third=settle(second,'短休',[{op:'replace',path:'/世界/恢复/短休次数',value:0}]);
 const power=x=>x.主角.基础状态.信仰之池.当前;
 let refused=false;try{settle(v,'故障',[{op:'replace',path:'/主角/基础状态/HP',value:'异常'}])}catch{refused=true}
 return [power(first)===8&&first.世界.恢复.短休次数===1,power(second)===14&&power(third)===14,power(settle(v,'无法短休'))===2,refused&&power(v)===2];
});
['休息、申报与资源补丁只结算一次','短休次数不可重复重置','未休息不恢复','异常资源拒绝整回合'].forEach((label,i)=>check(label,txn[i]));
const features=await p.evaluate(()=>{
 const result={},v=ST.initialStatData(),a=v.主角.资产与能力;
 a.角色技能={一:{},二:{},三:{},四:{消耗SP:4},被动:{被动:true}};
 a.魔法栏={冰:{消耗MP:3}};a.神术栏={光:{等级:2}};
 v.主角.基础状态.MP.当前=3;
 const choices=ST.battleChoices(v);
 result.cost=choices.find(x=>x.name==='四').blocked&&!choices.find(x=>x.name==='冰').blocked&&choices.find(x=>x.name==='光').cost==='信仰8'&&choices.length===6;
 const tags=['章节','location_card','世界动态·纪元轨迹','法则','权能','奥义'];
 const body=tags.map(k=>'<'+k+'>正文</'+k+'>').join('');
 const raw='<content>第一段</content>'+body+'<content continued>第二段<enemy_data>[名称|甲狼]</enemy_data><enemy_data>[名称|乙狼]</enemy_data></content>';
 const text=ST.resolveRound(v,raw,ST.roundDice(),[]).text;
 const parser=new ST.StreamTagParser(ST.DEFAULT_TAGS,ST.DEFAULT_OPAQUE_TAGS,ST.DEFAULT_CONTAINER_TAGS);
 const events=[];
 for(const ch of text)events.push(...parser.feed(ch));
 const parsed=ST.aggregateEvents(events.concat(parser.finish()));
 result.both=parsed.maintext.startsWith('第一段')&&parsed.maintext.includes('第二段');
 result.multi=ST.combatFrames([{role:'assistant',parsed}])[0].enemies.map(e=>e.name).join(',')==='甲狼,乙狼';
 for(const tag of tags)result[tag]=parsed.maintext.includes('<'+tag+'>')&&ST.renderPanelBlock(tag,'正文').includes('正文');
 result.hide=ST.stripThoughts('开头<Memory>旧档</Memory><initvar>旧变量</initvar><首页><StatusPlaceHolderImpl/>结尾')==='开头结尾';
 result.scene=APP.renderOpeningHTML('<scene location="山谷" time="清晨" weather="雨"/>').includes('山谷 · 清晨 · 雨');
 return result;
});
for(const [k,v] of Object.entries(features))check('原卡面板与行动 '+k,v);
await p.evaluate(()=>TAVERN.openLorebooks());
await p.click('#lb-mod');
const upload=(name,x)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(x))});
await p.setInputFiles('#mod-files',[upload('manifest.json',{名称:'测试行囊',类型:'物品'}),upload('items.json',[{物品名:'旅行凭证',数量:2}])]);
await p.click('[data-toggle="0"]');
await p.waitForFunction(()=>ST.store.state.settings.workshop?.[0]?.enabled);
const mods=await p.evaluate(async()=>{
 APP.closeModal();
 const s=ST.store,out={},get=()=>s.activeChat(),bag=()=>get().variables.主角.资产与能力.物品栏;
 await s.createChat('模组测试');await s.startWithOpening('op2');
 out.loaded=bag().旅行凭证?.数量===2&&get().variables.$workshop.已安装MOD[0].名称==='测试行囊';
 await s.updateSettings({workshop:[]});out.kept=bag().旅行凭证?.数量===2;
 await s.createChat('停用');await s.startWithOpening('op2');out.off=!bag().旅行凭证;
 const base=ST.initialStatData(),mod=(type,row)=>({name:type,type,enabled:true,index:0,rows:[row]});
 const dlc=mod('DLC',{世界覆盖:{天气:'雪'},变量更新规则补充:'测试规则'});
 const spirit=mod('英灵',{名称:'守夜人',初始残响之力:8});
 const opening=mod('开局',{开局名:'北地',初始地点:'雪原',初始任务:['启程'],初始属性:{力量:13}});
 const v=ST.workshop.apply(base,[dlc,spirit,opening],true);
 out.custom=v.主角.任务.启程.状态==='进行中'&&v.世界.当前位置==='雪原'&&v.主角.基础属性.力量===13;
 out.dlc=v.世界.天气==='雪'&&v.$workshop.规则.includes('测试规则');
 out.spirit=v.英灵.残响之力===8&&v.英灵.名称==='守夜人';
 try{ST.workshop.apply(base,[dlc,dlc]);}catch(e){out.conflict=base.世界.天气!=='雪';}
 const send=ST.sendStream,api=ST.clone(s.state.settings.api),agent=s.state.settings.agent;
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 await s.createChat('账本分支');
 let i=0;
 ST.sendStream=async(r,a)=>{i++;a.onChunk('<maintext>抵达新站</maintext><UpdateVariable><JSONPatch>[{"op":"replace","path":"/世界/当前位置","value":"站'+i+'"}]</JSONPatch></UpdateVariable>');return {}};
 for(let k=0;k<5;k++)await s.sendGameMessage('继续走');
 const source=(await ST.getChats()).find(c=>c.id===get().id);
 const fourth=source.messages[6];
 out.delta=!!fourth.ledgerBase&&ST.readLedgerFrame(source.messages,fourth).world.at(-1).loc==='站3';
 await s.branchFromMessage(fourth.id);out.branch=get().ledgers.turn===3&&get().variables.世界.当前位置==='站3';
 await s.selectChat(source.id);await s.deleteMessage(fourth.ledgerBase);
 out.remove=get().messages.find(m=>m.id===fourth.id).ledgersBefore.turn===3;
 await s.rollbackTo(fourth.id);
 out.rollback=get().ledgers.world.at(-1).loc==='站3'&&get().ledgers.turn===3;
 ST.sendStream=send;s.state.settings.api=api;s.state.settings.agent=agent;
 await s.createChat('继续检查');return out;
});
for(const [k,label] of Object.entries({loaded:'导入工坊物品',kept:'停用不破坏存档',off:'停用后新档隔离',custom:'开局模组',dlc:'DLC 世界覆盖',spirit:'英灵初始值',conflict:'模组冲突回滚',delta:'落库增量恢复',branch:'增量分支',remove:'删除基点保留账本',rollback:'压缩账本回档'}))check(label,mods[k]);
const release=await p.evaluate(async()=>{
 const s=ST.store,out={},list=ISERIA.OPENINGS.filter(o=>!o.legacy);
 out.preset=s.activePreset()?.settings.prompts?.length===102;
 out.classic=ISERIA.OPENINGS.some(o=>o.id==='legacy-op7'&&o.name==='翼民骑士');
 const custom={id:'old',name:'伊瑟利亚专属预设 4.7',settings:{prompts:[]}};
 const previous=ST.savePreset;let activated=false;
 try{
   ST.savePreset=async()=>{};
   await ST.installPreset51({presets:[custom],settings:{activePresetId:'old'}},async()=>activated=true);
   out.protect=!activated;
 }finally{ST.savePreset=previous}
 out.starts=[];
 for(const o of list){
  await s.createChat(o.name);await s.startWithOpening(o.id);
  const c=s.activeChat(),v=c.variables;
  out.starts.push(v.世界.日期===o.initial.世界.日期&&v.世界.当前位置===o.initial.世界.当前位置&&
   Object.keys(v.同伴).length===Object.keys(o.initial.同伴).length&&
   Object.keys(v.主角.资产与能力.物品栏).length===Object.keys(o.initial.主角.资产与能力.物品栏).length&&
   c.messages[0].content===o.text&&JSON.stringify(v)===JSON.stringify(c.messages[0].variablesAfter));
 }
 const v=ST.initialStatData();v.世界.当前位置='艾森格拉德';
 v.$flags={世界状态:{势力控制:{艾森格拉德:'联军'},据点存续:{瓦尔海姆:false}}};
 const book=s.state.lorebooks.find(b=>b.description?.includes('de9e3f3'));
 const context=ST.localContext(v,book,e=>e.comment,'');
 out.local=context.includes('势力/奥尔德南帝国/历史脉络')&&context.some(t=>t.includes('联军'));
 out.era=!ST.localContext({...v,前传DLC:true},book,e=>e.comment,'').length;
 await s.setChatVariables(v);APP.switchView('map');
 document.querySelector('#map-side [data-r="empire"]')?.click();
 out.map=document.querySelector('#map-side').textContent.includes('现由联军控制')&&document.querySelector('#map-side').textContent.includes('已毁灭');
 document.querySelector('#map-side [data-pt="艾森格拉德"]')?.click();
 const input=document.querySelector('#tv-input');input.value='准备补给';
 document.querySelector('#map-travel')?.click();
 out.travel=input.value==='准备补给，前往「艾森格拉德」'&&s.activeChat().variables.世界.当前位置==='艾森格拉德';input.value='';
 const clone=ST.clone(s.activeChat());clone.variables.主角.基础状态.HP.当前=-2;
 out.health=ST.inspectJourney(clone).findings.some(x=>x.includes('HP'))&&s.activeChat().variables.主角.基础状态.HP.当前===0;
 out.thread=ST.mergeScreenplay({伏笔:['线索']},{伏笔:['线索 ','线索']},2).伏笔.length===1;
 await s.createChat('回归');APP.switchView('tavern');
 return out;
});
for(const [k,label] of Object.entries({preset:'5.1 预设',classic:'旧开场保留',protect:'用户预设保护',local:'势力与控制注入',era:'前传不串线',map:'据点地图',travel:'旅行保留草稿',health:'旅途体检只读',thread:'伏笔去重'}))check(label,release[k],release[k]);
for(let i=0;i<9;i++)check('正式卡开局'+(i+1),release.starts[i]);
const card=await p.evaluate(async()=>{
 const s=ST.store,out={},book=s.state.lorebooks[0];
 const legacy=await (await fetch('data/iseria-worldbook.json')).json();
 const old=ST.importLorebook(legacy),copy=ST.importLorebook(legacy);
 out.migrate=ST.sameBuiltinBook(old,copy);copy.entries[0].content+='个人设定';out.custom=!ST.sameBuiltinBook(old,copy);
 const v=ST.initialStatData();v.主角.基础信息.姓名='云';
 v.主角.基础状态.职业信息={战士:{等级:1},云术师:{等级:1}};
 const news={'城门失守':{方向:'加剧',影响度:'大',后果:{类型:'据点易手',目标:'王城',新值:'北军'}}};
 v.世界.世界见闻={动态新闻:news};
 ST.applyCardRules(v,1);ST.applyCardRules(v,1);
 out.tension=v.$flags.紧张度.当前值===49&&v.$flags.紧张度大事记.length===1;
 out.jobs=Object.values(v.主角.基础状态.职业信息).every(j=>j.职业特性?.length>=2);
 news.城门失守.是否过期='是';ST.applyCardRules(v,2);
 out.sticky=v.$flags.紧张度.当前值===35&&v.$flags.世界状态.势力控制.王城==='北军';
 out.roster=APP.D.HEROES.length===17;
 const pre=ST.initialStatData();pre.世界.前传开启=true;pre.世界.日期='圣光历880年1月1日';
 pre.英灵={名称:'梅贝尔',残响之力:91,状态:'苏醒'};ST.applyCardRules(pre,1);
 const scoped=ST.cardBookForTurn(book,pre);
 out.pre=!pre.$flags.世界状态&&scoped.entries.some(e=>e.comment.startsWith('角色/前传'))&&!ST.cardBookForTurn(book,v).entries.some(e=>e.comment.startsWith('角色/前传'));
 const ctx=()=>ST.assemblePrompt({preset:{settings:{}},userInput:'拔剑攻击',history:[],lorebooks:[scoped],extraVariables:pre,agentMode:true}).systemPrompt;
 const prompt=ctx();
 out.era=prompt.includes('前传历史剧本')&&prompt.includes('混沌箱庭');
 out.intent=prompt.includes('战斗协议')&&prompt.includes('NPC角色/敌人输出规则');
 pre.英灵.残响之力=90;out.echo=prompt.includes('残响满溢显化')&&!ctx().includes('残响满溢显化');
 out.templates=book.entries.filter(e=>!e.disable).every(e=>!ST.EJS.apply(e.content,v,'render').error);
 const bs=v.主角.基础状态;bs.HP={当前:40,最大:40};bs.MP={当前:8,最大:8};
 const pool=ST.roundDice();pool.d20[0]=1;
 const miss=ST.resolveRound(v,'<thinking>@cost(主角,MP=5)</thinking><maintext>@roll(灰狼,力量,10) @dmg(灰狼,主角,5)</maintext>',pool,[]);
 out.miss=miss.text.includes('大失败')&&miss.next.主角.基础状态.HP.当前===40&&miss.next.主角.基础状态.MP.当前===8;
 const api=ST.clone(s.state.settings.api),agent=s.state.settings.agent,send=ST.sendStream;
 await s.createChat('卡片适配');await s.setChatVariables(v);
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 ST.sendStream=async(r,a)=>{
  out.pool=a.messages.some(m=>m.content.includes('回合骰值表·后台'));
  a.onChunk('<content>前文<enemy_data>[名称|灰狼]</enemy_data>中段<战斗结算>@cost(主角, MP=2) @dmg(灰狼,主角,5)</战斗结算>后文</content>');
  a.onChunk('<检定结算>敏捷</检定结算><maintext>最后一段</maintext><UpdateVariable><JSONPatch>[{"op":"delta","path":"/主角/基础状态/MP/当前","value":-2}]</JSONPatch></UpdateVariable>');return {};
 };
 await s.sendGameMessage('战斗');TAVERN.paint();
 const stats=s.activeChat().variables.主角.基础状态;
 out.cost=stats.HP.当前===35&&stats.MP.当前===6;
 const node=document.querySelector('#tv-maintext');
 out.inline=/前文.*灰狼.*中段.*战斗结算.*后文.*最后一段/s.test(node.textContent)&&node.querySelectorAll('.gp').length===3&&!node.textContent.includes('@cost');
 await s.regenerateLast();out.retry=s.activeChat().variables.主角.基础状态.HP.当前===35;
 const oldParty=ST.clone(v);
 oldParty.主角.同伴={夜莺:{人物ID:'n',HP:{当前:20,最大:20},好感度:3}};
 oldParty.家族.成员={夜莺:{人物ID:'n',好感度:3}};
 await s.createChat('旧档人物回合');await s.setChatVariables(oldParty);
 ST.sendStream=async(r,a)=>{
   a.onChunk('<content>交战<战斗结算>状态变更: 夜莺 HP 20 -> 12</战斗结算></content><UpdateVariable><JSONPatch>[{"op":"delta","path":"/主角/同伴/夜莺/HP/当前","value":-3},{"op":"delta","path":"/家族/成员/夜莺/好感度","value":2}]</JSONPatch></UpdateVariable>');return {};
 };
 const npc=()=>s.activeChat().variables.同伴.夜莺;
 await s.sendGameMessage('交战');
 out.npc=npc()?.基础状态?.HP?.当前===17&&npc()?.好感度===5&&!s.activeChat().variables.主角.同伴;
 await s.regenerateLast();
 out.npcRetry=npc()?.基础状态?.HP?.当前===17&&npc()?.好感度===5;
 await s.rollbackTo(s.activeChat().messages.find(m=>m.role==='user').id);
 out.npcBack=s.activeChat().variables.主角.同伴?.夜莺?.HP?.当前===20&&s.activeChat().variables.家族.成员.夜莺.好感度===3;
 ST.sendStream=send;s.state.settings.api=api;s.state.settings.agent=agent;await s.createChat('重置卡片测试');
 return out;
});
for(const [key,label] of Object.entries({npc:"旧档队友补丁与家族联动",npcRetry:"队友重生成",npcBack:"回档恢复原始旧结构",migrate:'匹配旧版内置书',custom:'保留个人世界书',tension:'新闻只结算一次',jobs:'职业特性初始化',sticky:'新闻过期保留据点归属',roster:'十七位英灵',pre:'前传隔离',era:'前传时钟与混沌英灵',intent:'首轮战斗补齐协议',echo:'残响觉醒阈值',templates:'启用的模板均可渲染',miss:'未命中不扣血且忽略思考区',pool:'共享骰池',cost:'脚本与补丁只扣一次',inline:'跨段战报原位显示',retry:'战斗重生成不重复扣血'}))check(label,card[key]===true);
const growth=await p.evaluate(async()=>{
 const s=ST.store,get=()=>s.activeChat(),v=ST.initialStatData(),a=v.主角;
 a.基础信息.姓名='回归旅人';a.基础状态.总等级=2;
 a.基础状态.职业信息={战士:{等级:1,技能点:99}};a.基础状态.待分配职业等级=1;
 a.基础属性.未分配点数=1;a.基础属性.力量=10;
 v.世界.恢复={类型:'短休'};v.代号='001';v.标记=false;v.空值=null;
 await s.setChatVariables(v);
 const click=q=>{const e=document.querySelector(q);if(!e) throw Error(q);e.click()};
 const settle=()=>new Promise(resolve=>setTimeout(resolve,120));
 async function persist(selector){
  const prev=get();click(selector);
  for(let i=0;i<100 && get()===prev;i++)await new Promise(r=>setTimeout(r,20));
 }
 TAVERN.openVariables();await persist('#var-save');
 const typed=get().variables.代号==='001'&&get().variables.标记===false&&get().variables.空值===null;
 APP.switchView('skills');APP.renderSkills();
 const tiers=APP.D.PROFESSIONS.战士.tiers, node=tiers[0].nodes[0];
 click('#skill-tree .skill-node');await persist('#skill-learn');
 const saved=(await ST.getChats()).find(c=>c.id===get().id).variables.主角;
 const skill=!!saved.资产与能力.角色技能[node.name]&&saved.基础状态.职业信息.战士.技能点===99-Number(node.cost);
 const oldPoints=get().variables.主角.基础状态.职业信息.战士.技能点;
 [...document.querySelectorAll('#skill-tree .skill-node')].at(-1).click();
 document.querySelector('#skill-learn')?.click();await settle();APP.closeModal();
 const gate=get().variables.主角.基础状态.职业信息.战士.技能点===oldPoints;
 APP.switchView('character');APP.renderCharacter();
 click('#btn-job-levelup');await settle();
 const bs=get().variables.主角.基础状态;
 const level=bs.待分配职业等级===0&&bs.职业信息.战士.等级===2;
 const rest=get().variables.世界.恢复.类型==='短休';
 const before=JSON.stringify(get()),save=ST.saveChat;
 ST.saveChat=async()=>{throw Error('模拟存储失败')};
 click('#btn-char-allocate');click('[data-attr="力量"]');await settle();
 ST.saveChat=save;APP.closeModal();
 const rollback=JSON.stringify(get())===before&&APP.D.HERO_PC.freePoints===1;
 const expected=get(),edit=ST.clone(expected.variables);edit.代号='新';
 await s.setChatVariables(edit);await s.setChatVariables(expected.variables,expected);
 const stale=get().variables.代号==='新';
 s.state.isSending=true;await s.setChatVariables(v);s.state.isSending=false;
 const busy=get().variables.代号==='新';
 await s.createChat('隔离后续用例');APP.switchView('tavern');
 return {typed,skill,gate,rest,level,rollback,stale,busy};
});
for(const [key,label] of Object.entries({typed:'变量保留类型和前导零',skill:'技能与扣点同时落库',gate:'职业等级门槛',rest:'手动升级不提前休息',level:'职业升一级仅扣一点',rollback:'存储失败不消耗属性点',stale:'过期面板不覆盖新数据',busy:'生成期间不写入角色修改'}))check(label,growth[key]);

const combat = await p.evaluate(async()=>{
  const s=ST.store, result={}, active=()=>s.activeChat();
  const savedAPI=ST.clone(s.state.settings.api), savedAgent=s.state.settings.agent;
  const send=ST.sendStream;
  const parse=hp=>ST.enemyFromData('[名称|灰狼]\n[HP|'+hp+']');
  result.missing=parse('未知|50').hp===null;
  result.slash=parse('12/50').hp===12&&parse('12/50').hpMax===50;
  result.bounds=parse('-5|50').hp===0&&parse('80|50').hp===50;
  let vars=ST.initialStatData(), pc=vars.主角;
  pc.基础信息.姓名='云';pc.基础状态.HP={当前:30,最大:30};
  pc.资产与能力.角色技能={'试炼术':{等级:1}};
  await s.setChatVariables(vars);
  Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});
  s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
  let reply='';
  ST.sendStream=async(router,a)=>{a.onChunk(reply);return {}};
  const turn=async(text,retry=false)=>{
    reply='<maintext>剧情</maintext>'+text;
    if(retry)await s.regenerateLast();else await s.sendGameMessage('继续');
    TAVERN.paint();
  };
  const battle=(hp,damage)=>'<战斗结算>遭遇战：灰狼\n先攻：灰狼=14 | 云=12</战斗结算><enemy_data>[名称|灰狼]\n[HP|'+hp+'|50]</enemy_data><enemy_data>[名称|白狼]\n[HP|7|10]</enemy_data><UpdateVariable><JSONPatch>[{"op":"delta","path":"/主角/基础状态/HP/当前","value":'+damage+'}]</JSONPatch></UpdateVariable>';
  const lines=()=>document.querySelectorAll('#battle-log .settle').length;
  const hp=()=>active().variables.主角.基础状态.HP.当前;
  const label=()=>document.querySelector('.enemy-hp-lbl')?.textContent||'';
  const round=()=>document.querySelector('#combat-order .order-round')?.textContent||'';
  await turn(battle(45,-6));
  result.damage=hp()===24&&APP.D.HERO_PC.vitals.hp[0]===24;
  result.multi=document.querySelector('#combat-order').textContent.includes('白狼');
  const first=active().messages.at(-1).id;
  await turn(battle(33,-3));await turn(battle(25,-2),true);
  result.reroll=lines()===2&&round().includes('2')&&hp()===22&&label().includes('25 / 50');
  await s.rollbackTo(first);TAVERN.paint();
  result.rewind=lines()===1&&round().includes('1')&&label().includes('45 / 50')&&hp()===24;
  const input=document.querySelector('#tv-input');
  input.value='先观察';document.querySelector('#act-0').click();
  result.action=input.value.includes('试炼术')&&input.value.includes('先观察')&&hp()===24&&document.querySelectorAll('#battle-log .dmg').length===0;
  input.value='';APP.switchView('combat');document.querySelector('#btn-combat-end').click();
  document.querySelector('#confirm-ok')?.click();
  result.end=input.value.includes('结束战斗')&&hp()===24;input.value='';
  await turn(battle(0,-40));result.zero=hp()===0&&!!active().variables.主角.基础状态.自身状态.昏迷&&label().includes('0 / 50');
  await turn('<UpdateVariable><JSONPatch>[{"op":"delta","path":"/主角/基础状态/HP/当前","value":5}]</JSONPatch></UpdateVariable>');
  result.recover=hp()===5&&!active().variables.主角.基础状态.自身状态.昏迷;
  result.clear=!lines()&&!label();
  await turn('<enemy_data>[名称|奥姆尼斯]\n[HP|87|150]</enemy_data><战斗结算>魔王 阶段二</战斗结算>');
  result.boss=label().includes('87 / 150');
  const id=active().id;
  await s.createChat('空白');TAVERN.paint();s.selectChat(id);TAVERN.paint();
  result.resume=label().includes('87 / 150')&&lines()===1&&round().includes('1');
  const actor=ST.initialStatData().主角;
  actor.基础状态.HP={当前:'7',最大:-1};ST.RULES.clampVitals(actor,[]);
  result.invalid=actor.基础状态.HP.最大===0&&actor.基础状态.HP.当前===0;
  s.state.settings.api=savedAPI;s.state.settings.agent=savedAgent;ST.sendStream=send;
  await s.createChat('后续检查');APP.switchView('tavern');
  return result;
});
for(const [key,name] of Object.entries({missing:'未知血量不判零',slash:'斜线血量',bounds:'敌方血量边界',damage:'真实回合扣血',multi:'多名敌方登场',reroll:'重生成替换战报',rewind:'战斗回档',action:'技能保留草稿不虚报伤害',end:'结束请求不虚发奖励',zero:'零血与昏迷',recover:'治疗恢复',clear:'普通剧情清除战场',boss:'魔王实际血量',resume:'切换旅途恢复战场',invalid:'负上限归零'}))check(name,combat[key]);

const extra=await p.evaluate(async()=>{
 const s=ST.store,click=q=>document.querySelector(q).click();
 APP.switchView('combat');click('#btn-demon-preview');
 click('.phase-pip[data-phase="2"]');
 const preview=document.querySelector('#act-0').disabled;
 click('#btn-combat-end');
 const exit=!!document.querySelector('#btn-demon-preview')&&!document.querySelector('#confirm-ok');
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});
 s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 let reply='<战斗结算>魔王 阶段一</战斗结算><战斗结算>风暴将至</战斗结算>';
 ST.sendStream=async(router,a)=>{a.onChunk(reply);return {}};
 const sent=await s.sendGameMessage('观察');TAVERN.paint();
 const log=document.querySelector('#battle-log').textContent;
 const missing=!!document.querySelector('.enemy-hp-lbl')?.textContent.includes('未提供');
 const blocked=!!document.querySelector('.phase-pip')?.disabled;
 reply='<maintext>继续</maintext><战斗结算>敌人：虚影</战斗结算><enemy_data>[名称｜虚影]\n[HP｜5／25]</enemy_data>';
 await s.sendGameMessage('再观察');TAVERN.paint();
 const changed=document.querySelector('.enemy-hp-lbl')?.textContent.includes('5 / 25');
 APP.saveNow();
 return {preview,exit,combined:sent&&log.includes('魔王')&&log.includes('风暴将至'),missing,blocked,changed};
});
for(const [k,label] of Object.entries({preview:'预览禁用实战行动',exit:'退出预览不结算',combined:'纯战报多段合并',missing:'魔王未知血量不显示预设满血',blocked:'实战阶段不能被预览改写',changed:'全角敌情与转场'}))check(label,extra[k]);
await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
check('刷新不追加战报并恢复轮次',await p.evaluate(()=>document.querySelectorAll('#battle-log .settle').length===2&&document.querySelector('#combat-order .order-round')?.textContent.includes('2')&&document.querySelector('.enemy-hp-lbl')?.textContent.includes('5 / 25')));
await p.evaluate(async()=>{await ST.store.createChat('后续检查');APP.switchView('tavern')});

const divine=await p.evaluate(async()=>{
 const s=ST.store, pc=()=>s.activeChat().variables.主角, out={};
 const v=ST.initialStatData(), a=v.主角, b=a.基础状态;
 a.基础信息.姓名='旅人';a.基础信息.信仰='索利昂';
 b.职业信息={神官:{等级:1,技能点:3}};b.总等级=2;b.待分配职业等级=1;
 b.信仰之池={当前:15,最大:20};b.MP={当前:12,最大:20};a.基础属性.感知=20;
 v.英灵={名称:'雷恩',契约度:73,残响之力:8,状态:'缔结'};
 a.资产与能力.神术栏={疗愈:{等级:1,消耗:7},祝福:{消耗信仰:'3~4'},祈愿:{消耗MP:6}};
 a.资产与能力.奥义={星辉:{描述:'星光照耀',消耗MP:14},月光:'照亮道路'};
 const set=async value=>{await s.setChatVariables(value);TAVERN.paint()};
 await set(v);
 const click=q=>document.querySelector(q)?.click(),wait=()=>new Promise(r=>setTimeout(r,150));
 out.bond=APP.D.HERO_PC.spiritBond===73;
 out.card=document.querySelector('#hero-rain .hero-bond-chip').textContent.includes('73');
 const catalog=JSON.stringify(APP.D.HEROES);
 click('#hero-rain');click('#hero-resonate');await wait();
 const spirit=s.activeChat().variables.英灵;
 out.saved=spirit.契约度===77&&spirit.残响之力===14;
 out.immutable=JSON.stringify(APP.D.HEROES)===catalog;
 click('#hero-iris');out.unbound=!document.querySelector('#hero-resonate')||document.querySelector('#hero-resonate').disabled;APP.closeModal();
 const spells=APP.D.HERO_PC.divines;
 out.cost=spells.疗愈.消耗===7&&spells.祝福.消耗===4&&spells.祈愿.消耗===6;
 click('[data-spell="疗愈"]');await wait();
 out.cast=pc().基础状态.信仰之池.当前===8&&pc().基础状态.MP.当前===12;
 const grown=ST.spendJobPoint(v,'神官').主角.基础状态;
 out.growth=grown.信仰之池.最大===grown.MP.最大&&grown.信仰之池.当前===15;
 const custom=ST.clone(v);custom.主角.基础状态.信仰之池.最大=33;
 out.custom=ST.spendJobPoint(custom,'神官').主角.基础状态.信仰之池.最大===33;
 out.bad=!ST.faithSpend(ST.clone(v),-2)&&!ST.faithSpend(ST.clone(v),'未知');
 const arts=document.querySelector('#skill-arts-list').textContent;
 out.arts=arts.includes('星光照耀')&&arts.includes('照亮道路')&&arts.includes('传说一击')&&!arts.includes('[object Object]');
 APP.showCombatTag('战斗：试炼','[名称|试炼]\n[HP|5|5]');
 const input=document.querySelector('#tv-input');input.value='';
 const choose=()=>document.querySelector('#action-bar button:last-child').click();
 choose();out.low=!!document.querySelector('[data-ult-choice="0"]:disabled')&&!input.value;
 click('[data-ult-choice="1"]');out.choose=input.value.includes('月光')&&pc().基础状态.MP.当前===12;
 input.value='';APP.closeModal();
 const none=ST.clone(v);none.英灵={名称:'无'};none.主角.资产与能力.奥义={};await set(none);
 out.clear=!APP.pickUlt()&&!APP.D.HERO_PC.spiritBond&&!APP.D.HERO_PC.resonance;
 await s.createChat('重置');APP.switchView('tavern');return out
});
for(const [k,n] of Object.entries({bond:'契约度回读',card:'图鉴跟随存档',saved:'共鸣写入当前角色',immutable:'图鉴模板不被修改',unbound:'未契约不共鸣',cost:'神术消耗兼容',cast:'施术仅扣信仰',growth:'神官升级同步池上限',custom:'自定义池上限保留',bad:'拒绝无效消耗',arts:'自身与英灵奥义共存',low:'不足时阻止奥义',choose:'选择第二奥义不预扣',clear:'解契清除残响'}))check(n,divine[k]);

const hall=await p.evaluate(async()=>{
 const s=ST.store;
 APP.switchView('settings');
 document.querySelector('#dlc-ifend').click();
 document.querySelector('#dlc-prequel').click();
 document.querySelector('#dlc-underground').click();
 Object.assign(APP.S.hall,{name:'晓光',cls:'cleric',clsCustom:'',faith:'索利昂',hero:'rain',starterPicks:['旧职业遗留'],totalLevel:1,jobLevel:1,race:''});
 APP.openHall();
 const pick=document.querySelector('[data-kind="pick-skill"][data-id="治愈之光"]');
 if(!pick)return {};
 pick.click();document.querySelector('#btn-hall-start').click();
 await new Promise(r=>setTimeout(r,350));
 const v=s.activeChat().variables,ac=v.主角.资产与能力;
 return {spell:!!ac.神术栏.治愈之光&&!ac.角色技能.治愈之光,stale:!ac.角色技能.旧职业遗留,points:v.主角.基础状态.职业信息.神官?.技能点===3,hero:v.英灵.契约度===62};
});
for(const [key,label] of Object.entries({spell:'创建神术正确归栏',stale:'转职丢弃旧候选',points:'创建扣点一致',hero:'初始契约度入库'}))check(label,hall[key]);
await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
check('前传创建与刷新后纪元互斥',await p.evaluate(()=>{const v=ST.store.activeChat().variables;return v.世界.前传开启&&!v.终焉纪元IF线&&v.世界.日期==='圣光历880年1月1日'}));
check('地下国度随旅途保留',await p.evaluate(()=>{const s=ST.store;return ST.cardBookForTurn(s.state.lorebooks[0],s.activeChat().variables).entries.some(e=>e.comment==='[DLC]地下国度/总纲'&&!e.disable)}));
check('刷新后保留契约与神术',await p.evaluate(()=>APP.D.HERO_PC.spiritBond===62&&!!APP.D.HERO_PC.divines.治愈之光));
await p.evaluate(async()=>{await ST.store.createChat('后续检查');APP.switchView('tavern')});

const econ=await p.evaluate(async()=>{
 const date=m=>'圣光历1497年'+m+'月', out={}, s=ST.store;
 function seed(){
  const v=ST.initialStatData();
  v.主角.基础信息.姓名='云';v.主角.资产与能力.货币=100;
  v.世界.日期=date(1);v.世界.追踪记录={F1:{类型:'原流水',金额:1}};
  v.家族={公账:0,成员:{}};
  v.产业={农庄:{上次结算:date(1),每期收益:11,结算周期:'每季度'}};
  return v;
 }
 function advance(v,m){
  const next=ST.clone(v);next.世界.日期=date(m);
  return ST.runTurnRules(v,next).vars;
 }
 const purse=v=>v.主角.资产与能力.货币, sum=v=>purse(v)+v.家族.公账;
 let v=advance(seed(),5);
 out.history=v.世界.追踪记录.F1?.类型==='原流水';
 out.anchor=v.产业.农庄.上次结算===date(4);
 v=advance(v,7);out.quarter=sum(v)===122;
 out.same=sum(advance(v,7))===sum(v);
 out.invalid=sum(advance(seed(),13))===100;
 v=seed();v.产业.农庄.结算周期='每月';v.产业.农庄.每期收益=2;
 const fast=advance(v,6), slow=[2,3,4,5,6].reduce(advance,v);
 out.split=fast.家族.公账===slow.家族.公账&&purse(fast)===purse(slow);
 const plan=x=>x.家族.成员.小云.培养计划;
 v=seed();v.产业={};v.家族.公账=5;
 v.家族.成员.小云={世代:'子辈',培养计划:{每期投入:10,成长进度:0,上次结算:date(1)}};
 const trained=advance(v,2);
 out.fund=trained.家族.公账===0&&purse(trained)===95;
 out.training=Object.values(trained.世界.追踪记录).some(f=>f.类型==='家族培养'&&f.金额===-10);
 const mixed=seed();mixed.主角.资产与能力.货币=0;mixed.家族.成员=ST.clone(v.家族.成员);
 const jump=advance(mixed,5),step=[2,3,4,5].reduce(advance,mixed);
 out.order=sum(jump)===0&&purse(jump)===purse(step)&&sum(jump)===sum(step)&&plan(jump).成长进度===plan(step).成长进度;
 plan(v).每期投入=-10;
 v.世界.日期=date(2);out.negative=ST.settleFamily(v,[]).paid===0;
 const forged=ST.clone(trained);plan(forged).成长进度=97;plan(forged).上次结算=date(12);
 out.managed=plan(ST.runTurnRules(trained,forged).vars).成长进度===plan(trained).成长进度;
 const ui=seed();ui.家族.公账=4;await s.setChatVariables(ui);TAVERN.paint();APP.renderCharacter();
 const open=document.querySelector('[data-fund-add]');out.visible=!!open;
 if(open){
  open.click();document.querySelector('#fund-amt').value='35';document.querySelector('#fund-ok').click();
  await new Promise(r=>setTimeout(r,150));
  const current=s.activeChat().variables;
  out.transfer=sum(current)===104&&purse(current)===65&&current.家族.公账===39;
  out.flow=Object.values(current.世界.追踪记录).at(-1).金额===-35;
 }
 await s.createChat('跨季度重试');
 const priorSend=ST.sendStream, priorApi=ST.clone(s.state.settings.api), priorAgent=s.state.settings.agent;
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 await s.setChatVariables(seed());
 ST.sendStream=async(router,a)=>{a.onChunk('<maintext>春去夏来。</maintext><UpdateVariable><JSONPatch>[{"op":"replace","path":"/世界/日期","value":"圣光历1497年4月1日"}]</JSONPatch></UpdateVariable>');return {}};
 await s.sendGameMessage('时光推进');const balance=()=>sum(s.activeChat().variables);const first=balance();await s.regenerateLast();
 out.retry=first===111&&balance()===111;
 const user=s.activeChat().messages.find(m=>m.role==='user');if(user)await s.rollbackTo(user.id);
 out.back=user&&balance()===100&&s.activeChat().variables.产业.农庄.上次结算===date(1);
 ST.sendStream=priorSend;s.state.settings.api=priorApi;s.state.settings.agent=priorAgent;
 await s.createChat('经济检查结束');APP.switchView('tavern');return out;
});
for(const [key,label] of Object.entries({order:'跳月时按月先入账再培养',retry:'跨季度重生成只入账一次',back:'回退恢复余额和周期',history:'旧流水不被覆盖',anchor:'季度保留余月',quarter:'跨季补算',same:'同月不重复',invalid:'忽略非法月份',split:'逐月与跨月分账一致',fund:'培养优先公账',training:'培养支出有流水',negative:'负投入不产生负支付',managed:'保护培养进度',visible:'无成员也能查看公账',transfer:'转账守恒',flow:'转账流水方向正确'}))check(label,econ[key]);

const chapters=await p.evaluate(async()=>{
 const s=ST.store, c=ST.chapters, all=c.catalog(c.activeBook()), out={};
 const vars=()=>s.activeChat().variables,tasks=()=>vars().主角.任务;
 const [zero,one,two]=all.map(e=>e.key);
 out.count=all.length===23&&all.every((x,i)=>x.index===i&&x.title!==x.key);
 const v=ST.initialStatData();v.主角.基础信息.姓名='秋';v.主角.任务.采药={状态:'进行中'};
 c.ensure(v,all);out.free=!v.主角.任务[zero]&&!c.prompt(v,all);
 for(const mode of ['前传开启','终焉纪元IF线']){
   const alt=ST.clone(v);alt.世界[mode]=true;alt.世界.历史任务开启=true;c.ensure(alt,all);
   out[mode]=!alt.主角.任务[zero]&&!c.prompt(alt,all);
 }
 let journey=ST.clone(v);journey.世界.历史任务开启=true;c.ensure(journey,all);
 out.sequence=true;
 for(const chapter of all){
   const draft=ST.clone(journey);
   if(!draft.主角.任务[chapter.key]||c.state(journey,all).current?.key!==chapter.key){out.sequence=false;break;}
   draft.主角.任务[chapter.key].状态='已完成';
   draft.主角.任务['当前主线·第二十三章']={状态:'进行中'};
   c.settle(journey,draft,all);journey=draft;
 }
 out.sequence=out.sequence&&c.state(journey,all).done.length===23&&!journey.主角.任务['当前主线·第二十三章'];
 const legacy=ST.clone(v);legacy.主角.任务[one]={状态:'已完成'};c.ensure(legacy,all);
 out.legacy=legacy.主角.任务[two]?.内容===all[2].title&&!legacy.主角.任务[zero];
 await s.createChat('章节检查');await s.setChatVariables(v);TAVERN.paint();
 APP.switchView('settings');document.getElementById('set-mainline').click();
 await new Promise(r=>setTimeout(r,150));
 out.start=tasks()[zero]?.状态==='进行中'&&!!tasks().采药;
 const prev=ST.sendStream,api=ST.clone(s.state.settings.api),agent=s.state.settings.agent;
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock'});s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 let prompt='';
 ST.sendStream=async(r,a)=>{
   prompt=a.messages.map(m=>m.content).join('\n');
   const ops=[{op:'replace',path:'/主角/任务/'+zero+'/状态',value:'已完成'},{op:'insert',path:'/主角/任务/'+two,value:{状态:'已完成'}}];
   a.onChunk('<maintext>试炼完成。</maintext><UpdateVariable><JSONPatch>'+JSON.stringify(ops)+'</JSONPatch></UpdateVariable>');return {};
 };
 await s.sendGameMessage('完成试炼');
 out.prompt=prompt.includes(all[0].title)&&!prompt.includes(all[1].title);
 out.step=tasks()[zero]?.状态==='已完成'&&tasks()[one]?.内容===all[1].title&&!tasks()[two]&&!!tasks().采药;
 APP.switchView('mainline');out.view=document.querySelector('#chapter-track').textContent.includes(all[1].title);
 await s.regenerateLast();out.retry=tasks()[one]?.状态==='进行中'&&!tasks()[two];
 const paused=ST.clone(vars());paused.世界.历史任务开启=false;
 const changed=ST.clone(paused);changed.主角.任务={};c.settle(paused,changed,all);
 out.pause=!c.prompt(changed,all)&&changed.主角.任务[one]?.状态==='进行中';
 const last=ST.clone(v);last.主角.任务[all.at(-1).key]={状态:'已完成'};c.ensure(last,all);
 out.end=c.state(last,all).finished&&!c.state(last,all).current&&!last.主角.任务[zero];
 await s.rollbackTo(s.activeChat().messages.find(m=>m.role==='user').id);
 out.back=tasks()[zero]?.状态==='进行中'&&!tasks()[one];
 ST.sendStream=prev;s.state.settings.api=api;s.state.settings.agent=agent;
 await s.createChat('章节检查结束');APP.switchView('tavern');return out;
});
for(const [key,label] of Object.entries({sequence:'全程逐章推进且禁止虚构续章',legacy:'旧档断章自动续接',count:'23章目录',free:'自由模式无章节',前传开启:'前传隔离正传任务',终焉纪元IF线:'终焉隔离正传任务',start:'设置开启序章',prompt:'只注入当前章节',step:'单回合防跳章并保留支线',view:'主线页同步下一章',retry:'重生成不越章',pause:'暂停保留记录',end:'终章不循环',back:'回档恢复当前章'}))check(label,chapters[key]===true);
const journeyBefore=await p.evaluate(async()=>{
 const s=ST.store,v=ST.initialStatData();
 v.主角.基础信息.姓名='演武检查';
 v.主角.基础状态.HP={当前:13,最大:42};
 v.主角.基础状态.信仰之池={当前:3,最大:4};
 v.主角.资产与能力.神术栏={圣击:{等级:1,消耗信仰:4,描述:'伤害2d6'}};
 v.主角.资产与能力.装备栏={头部:{名称:'旧帽',面板效果:{敏捷:2}}};
 v.主角.同伴={旅人:{HP:{当前:5,最大:12},人物ID:'x'},无数据:{}};
 v.同伴={旅人:{人物ID:'x',身份:'学者'}};
 v.家族.成员={旅人:{人物ID:'x',好感度:0}};
 await s.createChat('演武检查');await s.setChatVariables(v);TAVERN.paint();APP.switchView('party');
 return JSON.stringify(s.activeChat().variables);
});
check('旧档与根队伍统一、保留好感零',(await p.innerText('#party-body')).includes('好感 0'));
await p.evaluate(()=>APP.switchView('combat'));
await p.click('#open-arena');
const arena=p.frameLocator('iframe[title="演武台"]');
await arena.locator('#arx-backdrop.open').waitFor();
const frame=p.frames().find(f=>f.url().endsWith('/arena/index.html'));
const info=await frame.evaluate(()=>{
 const api=window.__ISERIA_PVE_ENGINE__, db=api.DB.roster;
 const a=document.querySelector('#arx-list-a').innerText||document.querySelector('#arx-list-a').textContent;
 const boss=db.find(b=>b.phases?.length);
 const hero=api.importUnitsFromStatData({主角:{基础状态:{HP:{最大:42},信仰之池:{最大:4}},资产与能力:{装备栏:{头部:{名称:'帽',面板效果:{敏捷:2}}},神术栏:{圣击:{等级:1,消耗信仰:4,描述:'伤害2d6'}}}}})[0];
 const r=api.simulateSingleBattle([{...hero,uid:'a'}],[{...boss,uid:'b'}],{seed:42,recordLog:true});
 return {a,count:db.length,boss:boss?.name,faith:hero.attacks[0].cost,agi:api.buildUnitSnapshot(hero).attrs.敏捷,events:r.events.length,mp:r.teamA[0].mp};
});
check('演武台当前队伍与缺血量过滤',info.a.includes('演武检查')&&info.a.includes('旅人')&&!info.a.includes('无数据'),info);
check('全量图鉴与阶段首领',info.count===191&&!!info.boss,info);
check('神术消耗、零魔力和装备不重复',info.faith.faith===4&&info.agi===10&&info.mp===0,info);
check('指定种子单场结算',info.events>0);
const roundExtra=await p.evaluate(()=>{
 const v=ST.initialStatData(),bs=v.主角.基础状态;
 bs.HP={当前:32,最大:42};bs.MP={当前:9,最大:10};bs.SP={当前:9,最大:10};
 bs.自身状态={护体:'剩余2轮',嘲讽:{描述:'剩余1轮'}};
 const block=s=>'<战斗结算>'+s+'</战斗结算>';
 const next=ST.clone(v);
 next.主角.基础状态.MP.当前=7;
 ST.applyRoundReport(v,next,block('状态变更: 主角 HP 32 -> 30 | 状态变更: 主角 HP 30 -> 26')+block('资源剩余: 主角 SP 6/10 | MP 5/10')+block('状态变更: 主角 HP 32 -> 10')+'<thinking>'+block('状态变更: 主角 HP 26 -> 1')+'</thinking>');
 const a=next.主角.基础状态;
 const round=ST.resolveRound(v,block('行动执行')+block('攻击结算'),ST.roundDice(),[]);
 const st=round.next?.主角.基础状态.自身状态;
 const old=ST.clone(v);
 old.主角.同伴={甲:{id:'01',关系:'友人'}};old.同伴={甲:{id:'02',关系:'对手',好感度:4}};
 old.家族.成员={甲:{id:'02',好感度:4}};old.敌人={甲:{id:'03',好感度:1}};
 const n=ST.people.normalize(old);
 n.家族.成员.甲.好感度=0;ST.people.reconcile(n,old);
 return [a.HP.当前===26,a.MP.当前===7&&a.SP.当前===6,st?.护体==='剩余1轮'&&!st.嘲讽,
 !ST.resolveRound(v,block('战况总览'),ST.roundDice(),[]).next,
 n.同伴['甲#01']?.关系==='友人'&&n.同伴.甲.关系==='对手'&&old.主角.同伴.甲.id==='01',
 n.同伴.甲.好感度===0&&n.敌人.甲.好感度===1];
});
['连续行动、过期血量和思考块','补丁优先与剩余资源','多段行动状态只衰减一次','总览不衰减','同名不同ID与原快照隔离','好感跨家族同步且敌人隔离'].forEach((label,i)=>check(label,roundExtra[i]));
const links=await p.evaluate(()=>{
 const date=m=>'圣光历1497年'+m+'月';
 const base=ST.initialStatData();
 base.世界.日期=date(1);base.主角.资产与能力.货币=100;
 base.家族={公账:0,成员:{小云:{人物ID:'u',世代:'子辈',好感度:3,关系:'友人',培养计划:{成长进度:20,每期投入:10,上次结算:date(1)}}}};
 base.同伴={云:{人物ID:'u',好感度:3,关系:'友人'}};
 base.主要NPC={旅人:{人物ID:'u',别名:['夜莺'],好感度:3,关系:'友人'}};
 const a=ST.clone(base),m=a.家族.成员;
 m.云儿=m.小云;delete m.小云;m.云儿.好感度=0;m.云儿.关系='挚友';m.云儿.培养计划.成长进度=99;
 ST.people.reconcile(a,base);ST.runTurnRules(base,a,2);
 const bad=ST.clone(base);bad.同伴.云.好感度=4;bad.主要NPC.旅人.好感度=8;
 let conflict=false;try{ST.people.reconcile(bad,base)}catch(e){conflict=e.message.includes('冲突')}
 const advance=(v,i,news)=>{const t=ST.clone(v);t.世界.日期=date(i);t.世界.世界见闻.动态新闻=news;return ST.runTurnRules(v,t,i).vars};
 const death={讣告:{后果:{类型:'人物死亡',目标:'夜莺'}}};
 const d=advance(base,2,death);
 const amb=ST.clone(base);amb.主要NPC.他人={人物ID:'b',别名:'夜莺'};
 const keep=advance(amb,2,death);
 const late=advance(base,4,death);
 const wrong=advance(base,2,{误报:{后果:{类型:'人物死亡',目标:'夜莺',人物ID:'missing'}}});
 const dup=ST.clone(base);dup.家族.成员.副本=ST.clone(dup.家族.成员.小云);
 let blocked=false;try{advance(dup,2,{})}catch(e){blocked=e.message.includes('身份重复')}
 const added=ST.clone(base);added.产业={新店:{上次结算:date(1),每期收益:50}};added.世界.日期=date(4);
 ST.runTurnRules(base,added,4);
 const f=ST.clone(base);f.家族.成员={};f.产业={农庄:{上次结算:date(1),每期收益:20}};
 const news=(i,j)=>({后果:{类型:'产业停工',目标:'农庄',开始月:date(i),结束月:date(j)}});
 const n={洪涝:news(2,3),暴雨:news(3,4),旧闻:{...news(5,6),是否过期:'是'},无效:news(7,5)};
 const fast=advance(f,6,n),slow=advance(advance(f,2,n),6,{});
 const sum=v=>v.主角.资产与能力.货币+v.家族.公账;
 const records=v=>Object.values(v.世界.追踪记录).filter(x=>x.类型==='产业停工');
 const quarter=ST.clone(f);quarter.产业.农庄.结算周期='每季度';
 const cost=ST.clone(f);cost.产业.农庄.每期收益=-10;
 return [sum(late)===80,!wrong.同伴.云.存亡&&!wrong.$flags.世界状态.人物命运.夜莺,blocked,sum(added)===70,
 a.同伴.云.好感度===0&&a.主要NPC.旅人.关系==='挚友',m.云儿.培养计划.成长进度===20,conflict,
 d.同伴.云.存亡==='已故'&&d.家族.成员.小云.存亡==='已故'&&d.主角.资产与能力.货币===100,
 !keep.同伴.云.存亡&&!keep.主要NPC.他人.存亡,sum(fast)===140&&records(fast).length===3,
 sum(slow)===140&&fast.家族.公账===slow.家族.公账,records(advance(fast,6,n)).length===3,
 sum(advance(quarter,7,n))===120,sum(advance(cost,3,n))===80, !f.产业.农庄.停工记录&&sum(f)===100];
});
['讣告不抹去往月开支','无效人物ID拒绝判死','重复子辈拒绝扣款','新增产业不追溯收益','改名同步关系及零好感','改名保留培养进度','冲突好感中止提交','唯一别名死亡暂停培养','歧义讣告隔离','停工区间合并及到期恢复','清理新闻后快进一致','重复月份不重复停工','按季度到期判定','停工不免除支出','结算前快照不变'].forEach((name,i)=>check(name,links[i]));
const timing=await p.evaluate(()=>{
 const v=ST.initialStatData(), b=v.主角.基础状态;
 b.SP={当前:9,最大:10};b.MP={当前:7,最大:10};
 b.自身状态={护盾:'剩余1轮',祝福:{描述:'剩余3轮'},诅咒:'剩余2轮'};
 v.敌人={甲:{id:'a',基础状态:{HP:{当前:12},自身状态:{冰冻:'剩余1轮',灼烧:'剩余2轮'}}}};
 const next=ST.resolveRound(v,'<战斗结算>行动执行</战斗结算>',ST.roundDice(),[]).next;
 const t=ST.clone(v), st=t.主角.基础状态.自身状态;
 st.护盾='剩余4轮';st.祝福.描述='剩余5轮';delete st.诅咒;
 ST.mergeRound(v,next,t);
 const e=t.敌人.甲.基础状态.自身状态;
 const removed=ST.clone(v);delete removed.敌人.甲;ST.mergeRound(v,next,removed);
 const swapped=ST.clone(v);swapped.敌人.甲.id='b';ST.mergeRound(v,next,swapped);
 ST.applyRoundReport(v,t,'<战斗结算>| 资源剩余: [主角] SP [5/10] | MP [2/10] |</战斗结算>');
 const bars=t.主角.基础状态;
 const bad=ST.clone(v);
 ST.applyRoundReport(v,bad,'<战斗结算>资源剩余: 主角 SP [6/5] | MP [2/10</战斗结算>');
 return [t.敌人.甲.基础状态.HP.当前===12&&!('最大' in t.敌人.甲.基础状态.HP),st.护盾==='剩余4轮'&&st.祝福.描述==='剩余5轮',!st.诅咒,!e.冰冻&&e.灼烧==='剩余1轮',
 !removed.敌人.甲,!!swapped.敌人.甲.基础状态.自身状态.冰冻,bars.SP.当前===5&&bars.MP.当前===2,
 bad.主角.基础状态.SP.当前===9&&bad.主角.基础状态.MP.当前===7];
});
['敌方未知上限不清零','刷新状态保留新时长','驱散不回填','敌方状态倒计时','离场敌人不复活','同名换人不继承倒计时','原卡括号资源','拒绝损坏资源行'].forEach((label,i)=>check(label,timing[i]));
if(width===390) await arena.locator('[data-mobnav="roster"]').click();
await arena.locator('[data-add^="B:"]').first().click();
if(width===390) await arena.locator('[data-mobnav="stage"]').click();
await arena.locator('#arx-run-instant').click();
check('瞬时战报',await arena.locator('#arx-log-pane').innerText().then(t=>t.length>20));
const phase=await frame.evaluate(()=>{
 const api=window.__ISERIA_PVE_ENGINE__;
 const boss=api.DB.roster.find(x=>x.phases?.length===2);
 const r=api.simulateSingleBattle([{...boss,uid:'a',init:1000}],[{...boss,uid:'b',hp:1,def:1}],{seed:42,recordLog:true});
 return r.events.some(e=>e.type==='phase_shift');
});
check('首领实际转阶段',phase);
await frame.evaluate(()=>document.querySelector('#arx-mc-runs').value='100');
await arena.locator('#arx-run-mc').click();
check('百场压测',await arena.locator('#arx-stage-round').evaluate(el=>el.textContent.includes('100 场')));
await arena.locator('#arx-run-live').click();
await p.waitForTimeout(550);
check('碰撞回放',await arena.locator('#arx-log-pane').evaluate(el=>el.children.length>0));
await p.click('dialog > div > button');
check('退出不写旅途',journeyBefore===await p.evaluate(()=>JSON.stringify(ST.store.activeChat().variables)));
await p.evaluate(async()=>{
 const s=ST.store,v=ST.initialStatData();
 v.主角.基础信息.姓名='第二旅途';v.主角.基础状态.HP={当前:11,最大:24};
 await s.createChat('重开演武');await s.setChatVariables(v);APP.switchView('combat');
});
await p.click('#open-arena');
await arena.locator('#arx-backdrop.open').waitFor();
const fresh=await arena.locator('#arx-list-a').textContent();
check('切旅途重开不残留队友',fresh.includes('第二旅途')&&!fresh.includes('旅人'));
await p.click('dialog > div > button');
const nav=await p.evaluate(()=>{
 let results=[]; for(const b of document.querySelectorAll('.rail-btn[data-view]')){b.click();results.push([b.dataset.view,document.querySelector('.view.is-active')?.dataset.view]);}
 APP.switchView('tavern');return results.filter(([a,b])=>a!==b)
});
check('导航',!nav.length,nav);
await p.fill('#tv-input','看看周围');await p.press('#tv-input','Enter');
check('未配置接口保留输入',await p.inputValue('#tv-input')==='看看周围');
let wire=await p.evaluate(async()=>{
 const results=[];
 for(const body of ['data: {"choices":[{"delta":{"content":"甲"}}]}\r\n\r\ndata: [DONE]\r\n\r\n','data:{"choices":[{"delta":{"content":"甲"}}]}\n\n','data: {"choices":[{"delta":{"content":"甲"}}]}',JSON.stringify({choices:[{message:{content:'甲'}}]})]){
  let out='';
  await ST.sendStream({call:async()=>({response:new Response(body,{headers:{'content-type':body[0]==='{'?'application/json':'text/event-stream'}})})},{onChunk:t=>out+=t});
  results.push(out);
 }
 return results
});
check('流式换行、紧凑格式、尾帧、普通 JSON',wire.every(x=>x==='甲'),wire);
const toolReport=await p.evaluate(async()=>{
 const v=ST.initialStatData(),out={},history=[{role:'assistant',content:'约定<UpdateVariable>旧</UpdateVariable>'},...Array.from({length:3},()=>({role:'assistant',content:'现在<UpdateVariable>新</UpdateVariable>'}))];
 v.主角.资产与能力.货币=23;
 v.世界.当前位置='艾森格拉德';
 const tools=ST.storyTools(v,history), names=tools.tools.map(t=>t.function.name);
 const funds=JSON.parse(await tools.execute(names[0],{mode:'verify_funds',copper_cost:25}));
 out.read=funds.can_afford===false&&funds.currency.deficit===2&&v.主角.资产与能力.货币===23;
 out.archive=JSON.parse(await tools.execute(names[1],{category:'history',query:'约定'})).hits.length===1;
 out.route=JSON.parse(await tools.execute(names[2],{destination:'瓦尔海姆'})).ok;
 out.history=ST.promptHistory(history)[0].content==='约定'&&ST.promptHistory(history)[1].content.includes('新')&&history[0].content.includes('旧');
 let value='',n=0;
 const sse=chunks=>new Response(chunks.map(delta=>'data: '+JSON.stringify({choices:[{delta}]})+'\n\n').join('')+'data: [DONE]\n\n');
 await ST.sendStream({call:async(task,payload)=>{
  if(n++===0) return {response:sse([{content:'中间草稿',tool_calls:[{id:'r',index:0,function:{name:names[0],arguments:'{"mode":"verify_'}}]},{tool_calls:[{index:0,function:{arguments:'funds","copper_cost":25}'}}]}])};
  const last=payload.messages.at(-1);out.result=last.role==='tool'&&last.tool_call_id==='r'&&!JSON.parse(last.content).can_afford;
  return {response:sse([{content:'结论'}])};
 }},{tools,messages:[],onChunk:s=>value+=s});
 out.clean=value==='结论'&&n===2;
 value='';
 await ST.sendStream({call:async(t,b)=>({response:b.tools?new Response('unsupported tools',{status:400}):sse([{content:'兼容'}])})},{tools,messages:[],onChunk:t=>value+=t});
 out.fallback=value==='兼容';
 v.同伴={甲:{别名:['阿甲'],基础状态:{HP:{最大:20,当前:20}}},乙:{姓名:'甲',基础状态:{HP:{最大:18,当前:18}}}};
 ST.people.identify(v);
 let next=ST.clone(v);
 ST.applyRoundReport(v,next,'<战斗结算>状态变更: 甲 HP 20 -> 4</战斗结算>');
 out.conflict=next.同伴.甲.基础状态.HP.当前===20&&next.同伴.乙.人物ID!==next.同伴.甲.人物ID;
 ST.applyRoundReport(v,next,'<战斗结算>状态变更: 阿甲 HP 20 -> 4</战斗结算>');
 out.alias=next.同伴.甲.基础状态.HP.当前===4;
 delete next.同伴.甲.人物ID;ST.people.identify(next,v);out.stable=next.同伴.甲.人物ID===v.同伴.甲.人物ID;
 return out;
});
for(const [key,label] of Object.entries({read:'只读验资',archive:'历史档案查询',route:'原卡路线工具',history:'最近三楼变量',result:'分片工具参数拼接',clean:'中间草稿不进正文',fallback:'接口不支持工具时回退',conflict:'同名角色不误扣',alias:'明确别名识别',stable:'身份连续性'}))check(label,toolReport[key]);
const r=await p.evaluate(async()=>{
 const s=ST.store;const get=()=>s.activeChat();const out={};
 await s.startWithOpening('op1');
 const v=ST.clone(get().variables);v.主角.基础信息.姓名='洛恩';v.主角.资产与能力.物品栏={'苹果':{数量:1,品阶:'普通',物品大类:'一般物品'}};v.主角.资产与能力.货币=100;
 await s.setChatVariables(v);out.name=APP.D.HERO_PC.name;
 const empty=ST.clone(v);empty.主角.资产与能力.物品栏={};await s.setChatVariables(empty);out.inv=Object.keys(APP.D.HERO_PC.inventory);
 s.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
 Object.assign(s.state.settings.api,{apiKey:'mock',model:'mock',baseUrl:'https://test.invalid'});
 let mode='ok',calls=0;
 ST.sendStream=async(router,a)=>{
   calls++;if(mode==='fail')throw Error('测试失败');
   if(mode==='cancel'){a.onChunk('<maintext>未完成');s.abortStream();return {}}
   if(mode==='empty')return {};
   a.onChunk('<maintext>完成一次交易。</maintext><UpdateVariable><JSONPatch>[{"op":"delta","path":"/主角/资产与能力/货币","value":10}]</JSONPatch></UpdateVariable>');return {}
 };
 const curr=()=>get().variables.主角.资产与能力.货币;
 const realSave=ST.saveChat,baseline=JSON.stringify(get());let writes=0;
 ST.saveChat=async()=>{throw Error('模拟回合写入失败')};
 await s.sendGameMessage('交易');out.atomic=JSON.stringify(get())===baseline;
 ST.saveChat=async c=>{writes++;return realSave(c)};
 await s.sendGameMessage('交易');ST.saveChat=realSave;
 out.single=writes===1&&get().ledgers.turn===1;
 out.cash=curr();out.first=get().messages.length;out.toast=s.state.toast?.message;
 await s.regenerateLast();out.after=curr();out.reroll=get().messages.length;
 let snap=JSON.stringify(get());
 mode='fail';await s.regenerateLast();out.safe=JSON.stringify(get())===snap;
 snap=JSON.stringify(get());mode='cancel';await s.sendGameMessage('停止');out.stop=JSON.stringify(get())===snap&&!s.state.isSending;
 snap=JSON.stringify(get());mode='empty';await s.sendGameMessage('空');out.empty=JSON.stringify(get())===snap&&!s.state.isSending;
 calls=0;mode='ok';await Promise.all([s.sendGameMessage('同一条'),s.sendGameMessage('同一条')]);out.calls=calls;
 const user=get().messages.find(m=>m.role==='user');await s.rollbackTo(user.id);out.rollback=curr();
 const previous=get().id;await s.createChat('第二局');out.reset=[APP.S.started,APP.D.HERO_PC.name,Object.keys(APP.D.HERO_PC.inventory).length];out.id=get().id;
 s.selectChat(previous);await Promise.resolve();out.back=APP.D.HERO_PC.name;out.previous=previous;
 s.selectChat(out.id);await Promise.resolve();return out
});
check('变量姓名同步',r.name==='洛恩',r.name);check('移除最后一件物品',!r.inv.length,r.inv);
check('回合写入失败无副作用',r.atomic);check('账本与回合单次保存',r.single);
check('正常生成',r.cash===110&&r.first===3,[r.cash,r.first,r.toast]);check('重生成不重复结算',r.after===110&&r.reroll===3,r.after);
check('重生成失败不丢档',r.safe);check('停止不提交半截回复',r.stop);check('拒绝空回复',r.empty);check('防重复发送',r.calls===1,r.calls);
check('用户楼层回退',r.rollback===100,r.rollback);check('新会话空白',!r.reset[0]&&!r.reset[1]&&!r.reset[2],r.reset);
check('切回原角色',r.back==='洛恩',r.back);
await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
check('刷新保留所选会话',await p.evaluate(()=>ST.store.activeChat().id)===r.id);
check('历史可回到其他会话',await p.evaluate(()=>{TAVERN.openHistory();return !!document.querySelector('[data-chat-select]')}));
if(await p.locator('[data-chat-select]').count()){
 await p.selectOption('[data-chat-select]',r.previous);
 check('通过历史切回角色',await p.evaluate(()=>APP.D.HERO_PC.name)==='洛恩');
 const branches=await p.evaluate(async()=>{
  const s=ST.store; const chat=s.activeChat(), before=JSON.stringify(chat);
  await s.regenerateLast();
  const safe=JSON.stringify(s.activeChat())===before;
  await s.branchFromMessage(chat.messages.at(-1).id);
  const b=s.activeChat();
  const val=b.variables.主角.资产与能力.货币;
  b.variables.主角.资产与能力.货币+=1;
  s.selectChat(chat.id);
  return [safe,b.id!==chat.id,val,JSON.stringify(s.activeChat())===before]
 });
 check('无接口重生成保留记录',branches[0]);check('分支回到指定楼层且独立',branches[1]&&branches[2]===100&&branches[3],branches);
 await p.evaluate(async()=>{
  let v=ST.clone(ST.store.activeChat().variables);
  v.主角.资产与能力.物品栏={'测试帽':{物品大类:'防具',装备位:'头部',数量:1,品阶:'普通'}};
  v.主角.资产与能力.装备栏={};
  await ST.store.setChatVariables(v);APP.switchView("inventory")
 });
 const clickDom=async selector=>p.locator(selector).first().evaluate(b=>b.click());
 check('新物品不自动穿戴',await p.evaluate(()=>!APP.D.HERO_PC.equipped.头部));
 await clickDom('#item-grid .item-card');await clickDom('#item-use');
 await p.waitForFunction(()=>ST.store.activeChat().variables.主角.资产与能力.装备栏.头部?.物品名==='测试帽');
 await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
 check('穿戴刷新后保留',await p.evaluate(()=>APP.D.HERO_PC.equipped.头部)==='测试帽');
 await p.evaluate(()=>APP.switchView('inventory'));
 await clickDom('#item-grid .item-card');await clickDom('#item-unequip');
 await p.waitForFunction(()=>!ST.store.activeChat().variables.主角.资产与能力.装备栏.头部);
 await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
 check('卸下刷新后不复穿',await p.evaluate(()=>!APP.D.HERO_PC.equipped.头部));
 const stream=await p.evaluate(async()=>{
  const ctrl=new AbortController();let cancelled=false,aborted=false;
  const router=ST.createApiRouter({timeout:1500},{fetch:async()=>new Response(new ReadableStream({cancel(){cancelled=true}}))});
  const start=performance.now();
  const result=ST.sendStream(router,{signal:ctrl.signal,onChunk:()=>{}}).catch(()=>aborted=true);
  setTimeout(()=>ctrl.abort(),30);await result;
  let dur=performance.now()-start;
  let data='',encoder=new TextEncoder();
  const payload=encoder.encode('data: {"choices":[{"delta":{"content":"红"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"茶"}}]}\n\ndata: [DONE]\n\n');
  await ST.sendStream({call:async()=>({response:new Response(new ReadableStream({start(c){for(let b of payload)c.enqueue(Uint8Array.of(b));c.close()}}))})},{onChunk:t=>data+=t});
  return [aborted,cancelled,dur,data]
 });
 check('停止能打断无响应的读取',stream[0]&&stream[1]&&stream[2]<1200,stream);
 check('跨字节中文流',stream[3]==='红茶');
 await p.evaluate(()=>{APP.switchView('tavern');Object.assign(ST.store.state.settings.api,{apiKey:'mock'});ST.store.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false}; ST.sendStream=async()=>{throw Error('模拟断线')}});
 await p.fill('#tv-input','探索');await p.press('#tv-input','Enter');await p.waitForFunction(()=>!ST.store.state.isSending);
 check('接口失败恢复草稿',await p.inputValue('#tv-input')==='探索');
 const oldChat=await p.evaluate(()=>ST.store.activeChat().id);
 await p.evaluate(()=>{ST.store.state.settings.api.apiKey='';APP.openHall()});
 await p.fill('#hall-name','澄月');await clickDom('#btn-hall-start');
 await p.waitForFunction(()=>document.querySelector('#tv-retry-opening'));
 check('创建新角色不覆盖原旅途',await p.evaluate(id=>ST.store.activeChat().id!==id && ST.store.state.chats.some(c=>c.id===id&&c.messages.length>0)&&ST.store.activeChat().variables.主角.基础信息.姓名==='澄月',oldChat));
 await p.reload();await p.waitForFunction(()=>ST.store.state.initialized);
 await p.evaluate(()=>{
  ST.store.state.settings.api.apiKey='mock';
  ST.store.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false};
  ST.sendStream=async(router,a)=>{a.onChunk('<maintext>澄月启程。</maintext>');return {}}
 });
 await clickDom('#tv-retry-opening');
 await p.waitForFunction(()=>ST.store.activeChat().openingSent);
 check('未配置接口的自建角色可补开场',await p.evaluate(()=>ST.store.activeChat().messages.length===2&&APP.D.HERO_PC.name==='澄月'));
 const cancelled=await p.evaluate(async()=>{
  const s=ST.store, oldAgent=ST.createAgent;
  const before=JSON.stringify(s.activeChat());
  s.state.settings.agent={enabled:true,review:true,reviewEveryTurns:1,compaction:'off',memory:'off',ledgerEnabled:false};
  let stage='';
  ST.createAgent=()=>({prepareWorldInfo:async()=>({entries:[],headText:'',tailText:''}),reviewOutput:async()=>{stage='review';setTimeout(s.abortStream,10);await new Promise(r=>setTimeout(r,750));return {ok:true}}});
  const start=performance.now();await s.sendGameMessage('去集市');
  ST.createAgent=oldAgent; s.state.settings.agent.enabled=false;
  return [stage,performance.now()-start,before===JSON.stringify(s.activeChat()),!s.state.isSending]
 });
 check('审查中停止不入库并及时解锁',cancelled[0]==='review'&&cancelled[1]<650&&cancelled[2]&&cancelled[3],cancelled);
 const exported=await p.evaluate(async()=>{
  window.testBackup=await ST.exportAllData(); ST.importJsonFile=async()=>window.testBackup;
  const v=ST.clone(ST.store.activeChat().variables);v.主角.基础信息.姓名="临时";await ST.store.setChatVariables(v);
  TAVERN.openSettings();document.getElementById("set-import").click();await Promise.resolve();
  return [!!document.getElementById("tv-confirm-ok"),APP.D.HERO_PC.name]
 });
 check('导入前确认且尚未覆盖',exported[0]&&exported[1]==='临时',exported);
 await clickDom('#tv-confirm-ok');await p.waitForFunction(()=>APP.D.HERO_PC.name==='澄月');
 check('导出再导入恢复角色',await p.evaluate(()=>ST.store.activeChat().variables.主角.基础信息.姓名)==='澄月');
 await p.evaluate(()=>{ST.store.state.settings.api.apiKey='mock';ST.store.state.settings.agent={enabled:false,compaction:'off',memory:'off',ledgerEnabled:false}});
 const backupChecks=await p.evaluate(async()=>{
  const id=ST.store.activeChat().id;
  await ST.saveMemories([{id:"example",chatId:id,text:"约定"}]);
  const original=await ST.exportAllData();
  const bad=ST.clone(original);
  bad.chats=[];bad.presets=[];bad.memories=[{id:'broken',value:()=>true}];
  let rejected=false;
  try { await ST.importAllData(bad) } catch {rejected=true}
  const intact=rejected&&(await ST.getChats()).some(c=>c.id===id)&&(await ST.getPresets()).length===original.presets.length;
  await ST.importAllData(original);
  const invalid=ST.clone(original);invalid.chats.push(invalid.chats[0]);
  let duplicate=false;
  try {await ST.importAllData(invalid)} catch {duplicate=true}
  const damaged=ST.clone(original);
  damaged.chats[0].messages.push({id:'lost',role:'user',ledgerBase:'absent',ledgerDelta:{turn:10}});
  let broken=false;
  try {await ST.importAllData(damaged)} catch {broken=true}
  const payload=await ST.cloudBuildPayload();
  const filled=payload.data.chats?.some(c=>c.id===id);
  const memory=payload.data.memories?.[0]?.text==='约定';
  const legacy=ST.clone(original);delete legacy.memories;
  await ST.importAllData(legacy);
  const clean=!(await ST.getMemory("example"));
  const query={select(){return this},eq(){return this},order(){return this},limit(){return this},async maybeSingle(){return {data:{payload}}}};
  const init=ST.initCloud,session=ST.cloudGetSession;
  ST.initCloud=()=>({database:{from:()=>query}});ST.cloudGetSession=async()=>({});
  await ST.saveSettings({api:{model:'本机模型'},theme:'dark'});
  await ST.cloudDownloadSave('模拟存档');
  const restored=(await ST.getSettings()).api?.model==='本机模型'&&!!await ST.getMemory("example");
  payload.data={};let empty=false;
  try{await ST.cloudDownloadSave('模拟空档')}catch{empty=true}
  const getUser=ST.cloudGetUser;
  ST.cloudGetUser=async()=>({name:'回归'});
  let race=false,stale=false,updated=false,guard=false;
  const table={select(){return this},eq(k,v){if(k==='updated_at'&&v==='v2')guard=true;return this},
    update(){updated=true;return this},async maybeSingle(){return {data:updated?null:{id:'s',updated_at:'v2'}}}};
  ST.initCloud=()=>({database:{from:()=>table}});
  try{await ST.cloudUploadSave('main','v1')}catch(e){stale=!updated&&e.message.includes('版本已变化')}
  try{await ST.cloudUploadSave('main','v2')}catch(e){race=guard&&e.message.includes('其他设备')}
  ST.cloudGetUser=getUser;
  ST.initCloud=init;ST.cloudGetSession=session;
  return {race,stale,broken,intact,duplicate,filled,memory,clean,restored,empty};
 });
 for(const [k,label] of Object.entries({race:'并发上传冲突',stale:'已知旧版本阻止覆盖',broken:'拒绝断链账本备份',intact:'事务中途失败保留原库',duplicate:'拒绝重复主键',filled:'模拟云快照包含会话',memory:'导出含长期记忆',clean:'旧备份不串入其他记忆',restored:'模拟恢复保留本机模型并还原记忆',empty:'空云快照禁止恢复'}))check(label,backupChecks[k]);
 const mp=await p.evaluate(async()=>{
  MP.__demo();const s=MP.state;s.members=s.members.filter(m=>m.role!=='ai');
  let cleared=0,uploaded=0,fail=false;
  ST.initCloud=()=>({database:{rpc:async()=>({data:{room:s.room,members:s.members}}),from:table=>({update:row=>({eq:async()=>{
   if(fail)throw Error('模拟房间状态更新失败');
   if(table==='mp_members'&&row.action===null)cleared++;return {}
  }})})}});
  ST.cloudUploadSave=async()=>{uploaded++};
  ST.sendStream=async()=>{throw Error('模拟失败')};
  await MP.advance().catch(()=>{});
  const safe=!s.busy&&s.room.phase==='acting'&&s.room.turn_no===4&&!cleared&&!uploaded;
  fail=true; await MP.advance().catch(()=>{});const release=!s.busy;
  fail=false;ST.sendStream=async(router,a)=>{a.onChunk('<maintext>出发。</maintext>');return {}};
  await Promise.allSettled([MP.advance(),MP.advance()]);
  return [safe,release,s.room.turn_no,cleared,uploaded]
 });
 check('模拟联机失败保留行动',mp[0],mp);check('模拟房间写入失败解除忙碌',mp[1]);
 check('联机推进防连点且成功后仅清一次',mp[2]===5&&mp[3]===1&&mp[4]===1,mp);
}
const refreshChecks=await p.evaluate(async()=>{
 const init=ST.initCloud, s=ST.store;
 MP.__demo();const r=MP.state;r.versionSeen=-1;const room={...r.room,version:12},members=[{mine:true,role:'player',id:'p'}];
 const alt=s.state.chats.find(c=>c.id!==s.activeChat().id),current=s.activeChat();
 let calls=0;
 const old={...ST.clone(alt),updatedAt:alt.updatedAt-1,name:'过时快照'};
 ST.initCloud=()=>({database:{rpc:async()=>({data:{room,members}}),from:()=>({select(){return this},eq(){return this},async maybeSingle(){
  calls++;return calls===1?{error:{message:'断线'}}:{data:{version:12,state:{chat:old}}};
 }})}});
 await MP.refresh(true);const pending=r.versionSeen!==12;
 await MP.refresh(true);await MP.refresh(true);
 const guard=s.activeChat()===current&&s.state.chats.includes(alt)&&(await ST.getChats()).find(c=>c.id===alt.id)?.name===alt.name;
 let send;
 ST.initCloud=()=>({database:{rpc:()=>new Promise(done=>send=done)}});
 const delayed=MP.refresh(true);r.room=null;send({data:{room,members}});await delayed;
 ST.initCloud=init;
 return [pending&&calls===2&&r.versionSeen===12,guard,!r.room];
});
['拉取失败下次轮询重试','联机旧快照不覆盖非活动存档','离房后迟到响应不复活房间'].forEach((name,i)=>check(name,refreshChecks[i]));
check('浏览器无异常',!errors.length,errors);
await p.close();
}
}finally{await browser.close()}
console.log('FAILED',fails);process.exitCode=fails?1:0;
})().catch(e=>{console.error(e);process.exitCode=1})
