(function(root){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const text=x=>{if(x==null)return '';if(typeof x!=='object')return String(x);if(Array.isArray(x))return x.map(text).filter(Boolean).join('、');return Object.entries(x).filter(([k,v])=>k&&!k.startsWith('_')&&v!=null&&v!=='').map(([k,v])=>k+'：'+text(v)).join(' · ');};
const themes=[[/教堂|圣堂|神殿/,'chapel'],[/雪|冰川|冻土/,'snow'],[/沼泽|湿地/,'mire'],[/森林|密林|林地/,'forest'],[/遗迹|废墟|地下城|地牢/,'ruins'],[/城|镇|街道|酒馆|村庄/,'city'],[/平原|草原|荒野/,'plains']];
function scene(body,w={}){
 const env=body.match(/环境\s*[:：]\s*\[?([^\]\n]*?)(?:\]|\s*轮次|\n|$)/)?.[1]?.trim();
 const place=w.当前地点||w.当前位置||'';
 const id=[env,place,w.当前位置].filter(Boolean).map(x=>themes.find(([re])=>re.test(x))?.[1]).find(Boolean);
 return {name:env||place||'遭遇战',path:id?'assets/battle/'+id+'.webp':place&&root.ISERIA_VISUALS?.resolveScene(place)||'assets/battle/plains.webp',
 dark:/夜|凌晨/.test(w.时间||''),weather:w.天气||''};
}
const icons=[[/复活|复苏/,25],[/盾|屏障/,26],[/治疗|治愈|回复/,27],[/火|焰/,16],[/冰|霜/,17],[/雷|电/,18],[/风/,19],[/毒/,20],[/双斩|交叉/,21],[/弓|箭/,22],[/锤/,23],[/圣光|神术/,24],[/诅咒/,28],[/缠绕|藤/,29],[/兽魂|狼/,30],[/暗影|黑洞/,31],[/斩|剑/,12]];
function skills(actor,companion=false){
 const a=actor?.资产与能力||{},rows=[],seen=new Set();
 for(const [key,kind] of [['角色技能','技能'],['魔法栏','魔法'],['神术栏','神术'],['奥义','奥义'],['权能','权能'],['规则','规则'],['技能','技能']]){
 const raw=key==='技能'?actor?.技能:a[key];
 for(const [k,v] of Object.entries(raw||{})){
 if(v==null||k.startsWith('_'))continue;
 const obj=typeof v==='object'?v:{},name=Array.isArray(raw)?obj.名称||obj.name||(typeof v==='string'?v:''):k;
 if(typeof name!=='string'||!name.trim()||name.startsWith('$')||a._删除技艺?.[name]||obj.已习得===false||obj.已学会===false)continue;
 if(seen.has(name))continue;
 seen.add(name);
 const desc=[obj.描述,obj.效果,obj.特殊效果,obj.说明,typeof v==='string'&&name!==v?v:null].filter(x=>x!=null).map(text);
 const type=String(obj.类型||kind), passive=!!obj.被动||/被动/.test(type)||/^\s*[【\[]被动/.test(name)||/^\s*[【\[]被动/.test(desc.join(''));
 const fees=[],costs=[];
 const primary=kind==='神术'||type==='神术'?'信仰':kind==='魔法'||type==='魔法'?'MP':'SP';
 for(const [stat,key] of [['SP','sp'],['MP','mp'],['信仰','faith']]){
 const n=(stat==='信仰'?obj.消耗信仰之池:undefined)??obj['消耗'+stat]??obj[stat+'消耗']??(primary===stat?obj.消耗:undefined);
 if(n==null)continue;
 const amount=typeof n==='string'&&/^\d+$/.test(n)?Number(n):n;
 fees.push([key,amount]);costs.push(stat+' '+text(n));
 }
 const friendly=companion&&['友方单体','队友','ally'].includes(obj.目标??obj.target)&&obj.effects?.length===1&&(obj.effects[0]?.type??obj.effects[0]?.effectType)==='heal';
 const invalid=(passive&&fees.length>0)||(['战技','魔法','神术'].includes(type)&&!passive&&fees.length>0&&!costs.some(x=>x.startsWith(primary+' ')))||
 (!friendly&&obj.目标!=null&&!['自身','敌方单体','单体敌人','单体','self','enemy'].includes(obj.目标))||
 (!friendly&&obj.target!=null&&!['self','enemy'].includes(obj.target))||obj.条件!=null||obj.冷却>0;
 for(const f of ['目标','范围','持续','冷却','伤害','条件'])if(obj[f]!=null)desc.push(f+' '+text(obj[f]));
 const icon=icons.find(([re])=>re.test(name+' '+type))?.[1]??15;
 rows.push({fees,invalid,target:obj.目标??obj.target,vfx:obj.vfx,trigger:obj.trigger,condition:obj.condition,atoms:obj.effects,name,type,icon,passive,source:obj.来源||'未标注来源',cost:costs.join(' + ')||(passive?'常驻':'消耗未注明'),effect:[...new Set(desc)].join(' · ')||'效果未记录'});
 }
 }
 return rows;
}
function sheet(actor,canUse=false){
 return skills(actor).map((s,i)=>'<div class="evskill"><img alt="" src="assets/battle/glyph/r'+s.icon+'.webp"><div><b>'+esc(s.name)+'</b> · '+esc(s.type)+' · '+esc(s.cost)+'<br>'+esc(s.effect)+'<br><small>'+esc(s.source)+' · '+(s.passive?'被动，仅供查阅':'战斗主持人判定')+'</small></div>'+(canUse&&!s.passive?'<button type="button" data-tech="'+i+'">填入</button>':'')+'</div>').join('');
}
function mount(host,chat,body){
 const v=chat.variables||{}, w=v.世界||{},bg=scene(body,w);
 const shell=document.createElement('section');
 shell.className='evstage';
 const caption=[w.当前地点,w.时间,bg.weather].filter(Boolean).join(' · ');
 shell.innerHTML='<div class="evbg"><img alt="" src="'+esc(bg.path)+'" style="filter:brightness('+(bg.dark?'.65':'1')+')"><div><small>'+esc(caption)+'</small><br><b>'+esc(bg.name)+'</b></div><button type="button">同伴与 NPC</button></div><div class="ev-hero-slot"></div><details><summary>战斗技艺 · '+skills(v.主角).length+'</summary><div class="evgrid">'+(sheet(v.主角,true)||'尚无已记录的技能')+'</div><small role="status"></small></details>';
 host.before(shell);
 const heroSlot=shell.querySelector('.ev-hero-slot');
 const renderEcho=()=>{
  const ui=root.HERO_HALL_UI,h=ui?.getActiveHero?.();
  if(!heroSlot||!ui||!h){if(heroSlot)heroSlot.innerHTML='';return}
  heroSlot.innerHTML='<div class="ev-hero-echo"><div class="ev-hero-echo-av"><img alt="" src="'+esc(h.img)+'"></div>'+
   '<div class="ev-hero-echo-meta"><b>'+esc(h.name)+' · '+esc(h.tier.label)+'档</b><small>羁绊 '+h.bond+'/100 · 残响 '+h.resonance+'/100</small></div>'+
   '<div class="ev-hero-echo-btns">'+
   '<button type="button" class="hfp-btn" data-echo="resonate"'+(h.resonance<20?' disabled':'')+'>共鸣(-20)</button>'+
   '<button type="button" class="hfp-btn" data-echo="guard"'+((h.bond<25||h.resonance<30)?' disabled':'')+'>援护(-30)</button>'+
   '<button type="button" class="hfp-btn" data-echo="ultimate"'+((h.bond<60||h.resonance<60)?' disabled':'')+'>奥义(-60)</button>'+
   '<button type="button" class="hfp-btn" data-echo-tip="1">指导</button></div></div>';
 };
 renderEcho();
 shell.addEventListener('click',e=>{
  const eb=e.target.closest('[data-echo]');
  if(eb){root.HERO_HALL_UI?.triggerCombatEcho(eb.dataset.echo);renderEcho();return}
  if(e.target.closest('[data-echo-tip]')){root.HERO_HALL_UI?.openPopup();return}
 });
 shell.querySelector('button').onclick=()=>root.STATUS_SIDEBAR.showAllies();
 shell.addEventListener('click',e=>{
 const btn=e.target.closest('[data-tech]');if(!btn)return;
 const a=skills(v.主角)[Number(btn.dataset.tech)],input=host.querySelector('.input-area textarea'),status=shell.querySelector('[role=status]');
 if(!a||a.passive||root.ST.store.activeChat()!==chat||!input||input.disabled){status.textContent='当前回合无法输入。';return}
 const draft='使用【'+a.name+'】（'+a.type+'，'+a.cost+'）：'+a.effect;
 const next=[input.value.trim(),draft].filter(Boolean).join('，');
 if(next.length>500){status.textContent='指令超过 500 字，请手动精简。';return}
 input.value=next;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();status.textContent='已填入，请确认目标和费用后发送。';
 });
}
function result(chat,report){
 const id='battle:'+JSON.stringify([chat.id,chat.messages.at(-1)?.id??chat.messages.length]);
 const summary={eventId:id,结果:report.结果,轮次:report.轮次,关键事件:report.关键事件,参战方:report.参战方,摘要:String(report.摘要||'').slice(0,1100)};
 return {id,role:'system',content:'以下为已结算战报数据。仅续写后果，勿重复扣血、扣资源或改判。仅按原规则处理未结算奖励。\n'+JSON.stringify(summary)};
}
root.EncounterView={skills,scene,sheet,mount,result};
})(window);

window.ISERIA_BATTLE={
 isBattleMessage:body=>!!body,
 mount(host){
 const st=ST.store,ch=st.activeChat(),floor=ch.messages.at(-1),v=ch.variables;
 const body=Expedition.encounter(floor).body,scene=EncounterView.scene(body,v.世界);
 const foes=Array.from(body.matchAll(/\[名称\|([^\]]+)\]([\s\S]*?)(?=\[名称\||<\/enemy_data>|$)/g),m=>({
 boss:/\[(?:等阶|种类|类型)\|\s*(?:BOSS|首领|领主|魔王)\s*\]/i.test(m[2]),name:m[1].trim(),hp:m[2].match(/\[HP\|(\d+)[\/|](\d+)/),def:+m[2].match(/防御值?\|(\d+)/)?.[1]||10}));
 if(!foes.length)for(const m of body.matchAll(/敌人[:：]\s*\[?([^\]|\n]+?)\]?\s*HP\s*\[?(\d+)[\/|](\d+)\]?\s*防御值?\s*\[?(\d+)/g))foes.push({name:m[1].trim(),hp:[0,m[2],m[3]],def:+m[4]});
 const frame=document.createElement('iframe'),bar=document.createElement('div'),tag=document.createElement('span'),btn=document.createElement('button');
 bar.className='battle-bar';
 tag.className='battle-bar-tag';tag.textContent='⚔ 遭遇战 · '+(scene.name||'即时战场');
 btn.type='button';btn.className='battle-ally-btn';btn.textContent='同伴与 NPC';btn.onclick=()=>STATUS_SIDEBAR.showAllies();
 bar.append(tag,btn);
 frame.className='evstage';frame.style='display:block;border:0;width:100%;height:clamp(620px,74vh,740px)';
 frame.title='伊瑟利亚 · 战斗 2.4.1';
 const validHP=a=>{const h=a?.基础状态?.HP;return Number.isSafeInteger(h?.当前)&&Number.isSafeInteger(h?.最大)&&h.当前>0&&h.当前<=h.最大};
 if(!validHP(v.主角)){host.textContent="主角 HP 数据无效或已倒地。";return {updateContext(){},unmount(){}}}
 const heroAvatar=(window.STATUS_SIDEBAR?.resolveHeroPortrait?.(v))||'';
 const party=Object.entries(v.同伴||{}).filter(([k,a])=>!k.startsWith('_')&&a?.在队!==false&&!a?.离队&&a?.状态!=='离队'&&validHP(a)).map(([k,a])=>{
  const av=(window.STATUS_SIDEBAR?.resolveActorPortrait?.(k,a,v))||(window.ISERIA_VISUALS?.resolvePersonAvatar?.(k))||'';
  return [k,a,EncounterView.skills(a,true),av];
 });
 const mate=party[0];
 if(!foes.length||foes.length>2||foes.some(f=>!f.hp||+f.hp[1]<=0||+f.hp[1]>+f.hp[2]||!Number.isSafeInteger(+f.hp[2])||!Number.isSafeInteger(f.def))){
 host.textContent='当前战场支持 1–2 名敌人，请检查敌人名称和 HP 数据。';return {updateContext(){},unmount(){}}
 }
 frame.config={scene,foes,mate,party,hero:v.主角,heroAvatar,skills:EncounterView.skills(v.主角),commit(r){
 // World ticks replace the chat wrapper without changing the live encounter.
 const live=st.activeChat();
 if(!r?.settled||r.scope!=='story'||!frame.isConnected||live?.id!==ch.id||live?.variables!==v||live.messages.at(-1)!==floor||floor.battleReport)return;
 const assets=v.主角.资产与能力;
 for(const [slot,name] of Object.entries(r.changes||{})){
 const item=assets?.物品栏?.[name];
 if(!item||!(item.数量>0)||(item.装备位==='防具'?'躯干':item.装备位)!==slot)continue;
 const bar=assets.装备栏??={};
 if(slot==='躯干')delete bar.防具;
 bar[slot]={物品名:name,品阶:item.品阶||'普通',面板效果:item.面板效果||{}};
 }
 for(const [actor,p] of [[v.主角,r.participants[1]],...r.party.map(u=>[party[u.index]?.[1],u])]){
 const a=actor?.基础状态;if(!a)continue;
 for(const [key,n] of Object.entries({HP:p.hpAfter,SP:p.spAfter,MP:p.mpAfter,[a.信仰之池!=null?'信仰之池':'信仰']:p.faithAfter}))
 if(Number.isFinite(n)&&typeof a[key]?.当前==='number')a[key].当前=n;
 }
 (v.$flags??={}).战斗结果={结果:r.result==='victory'?'胜利':r.result==='escaped'?'撤退':r.result==='defeat'?'战败':'投降',轮次:r.rounds,关键事件:r.keyEvents.slice(-12).map(x=>String(x).slice(0,160)),摘要:r.log.slice(-8).join('\n'),主手:r.weapon,参战方:[...r.participants.filter(p=>p.id!==0&&!p.absent),...r.party]};
 st.queueOnceSystemPrompt('combat_end_'+floor.id,'战斗结束');
 }};
 frame.src='impact.html?v=34';host.append(bar,frame);
 return {updateContext(){},unmount(){frame.remove()}};
 }};
