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
const icons=[[/复活|复苏|不屈/,25],[/盾|屏障|护佑|壁垒/,26],[/治疗|治愈|回复|愈合|圣光祷/,27],[/火|焰|熔|焚/,16],[/冰|霜|寒|冻/,17],[/雷|电|霆/,18],[/风|岚|飓/,19],[/毒|酸|蚀/,20],[/双斩|交叉|连斩/,21],[/弓|箭|射/,22],[/锤|震|重击/,23],[/圣光|神术|奥义|真理/,24],[/诅咒|湮灭|死/,28],[/缠绕|藤|棘/,29],[/兽魂|狼|龙/,30],[/暗影|黑洞|渊/,31],[/斩|剑|刃|枪/,12]];

function parseDiceSpec(str){
 const m=String(str||'').match(/(\d{1,2})\s*[dD]\s*(\d{1,3})(?:\s*[+＋]\s*(\d{1,3}))?/);
 if(!m)return null;
 const n=Math.max(1,Math.min(12,+m[1])),sides=Math.max(2,Math.min(100,+m[2])),flat=Math.min(200,+(m[3]||0));
 return {dice:[n,sides,flat],avg:Math.max(4,Math.round(n*(sides+1)/2+flat))};
}

function synthesizeAtoms(name,type,passive,descText,obj){
 const full=(name+' '+type+' '+descText+' '+text(obj.伤害)+' '+text(obj.范围)).trim();
 const atoms=[];
 const diceInfo=parseDiceSpec(obj.伤害)||parseDiceSpec(full);
 const numAfter=(re,def)=>{const m=full.match(re);return m?Math.max(1,Math.min(999,+m[1])):def;};
 if(passive){
  if(/复活|不屈|归零.*恢复|免死/.test(full))atoms.push({type:'revive',value:1,value2:Math.min(100,numAfter(/(\d{1,3})\s*%/,50))});
  if(/减伤|减免.*伤害|伤害减免|抗性/.test(full))atoms.push({type:'dmg_reduce',value:Math.min(75,numAfter(/(\d{1,2})\s*%/,20))});
  if(/反伤|反弹/.test(full))atoms.push({type:'reflect',value:Math.min(50,numAfter(/(\d{1,2})\s*%/,15))});
  if(/护盾|屏障/.test(full))atoms.push({type:'shield_regen',value:Math.min(120,numAfter(/(\d{1,3})\s*(?:点)?(?:护盾|屏障)/,14))});
  if(/再生|自愈|每轮.*(?:回复|恢复)/.test(full))atoms.push({type:'self_regen',value:Math.min(120,numAfter(/(\d{1,3})\s*(?:点)?(?:HP|生命)/i,10))});
  if(/吸血|汲取/.test(full))atoms.push({type:'lifesteal',value:Math.min(60,numAfter(/(\d{1,2})\s*%/,20))});
  if(/领域.*真伤|暗蚀|光环.*伤害/.test(full))atoms.push({type:'true_dmg_aura',value:Math.min(80,numAfter(/(\d{1,2})\s*(?:点)?(?:真伤|伤害)/,8))});
  if(!atoms.length&&/增伤|伤害提升|额外\+|力量|暴击|穿透|攻击/.test(full))atoms.push({type:'stat_amp',value:Math.min(60,numAfter(/(\d{1,2})\s*%/,18))});
  return {atoms,dice:null,aoe:false};
 }
 const isAoE=/全体|群体|全敌|所有敌|范围|横扫|广域|锥形|AOE/i.test(full)||/全体|群体|范围/.test(String(obj.目标||obj.范围||''));
 const isHeal=/治疗|治愈|回复|恢复|愈合|圣疗|祷言|回血|包扎|止血|急救|疗伤/.test(full)&&!/造成.*伤害/.test(full);
 if(isHeal){
  const hv=diceInfo?diceInfo.avg:numAfter(/(?:恢复|回复|治疗|愈合)\D{0,6}(\d{1,3})/,22);
  atoms.push({type:'heal',value:Math.max(8,Math.min(500,hv))});
  if(/持续|每轮|回春/.test(full))atoms.push({type:'regen',value:Math.max(4,Math.round(hv/3)),turns:3});
  return {atoms,dice:diceInfo?.dice||null,aoe:isAoE};
 }
 const dmgVal=diceInfo?diceInfo.avg:numAfter(/(?:造成|伤害)\D{0,6}(\d{1,3})/,/奥义|权能|极境|绝技/.test(type+name)?52:20);
 atoms.push({type:'damage',value:Math.max(6,Math.min(600,dmgVal))});
 if(/灼烧|燃烧|烈焰|火焰|熔岩/.test(full))atoms.push({type:'burn',value:Math.max(4,Math.round(dmgVal*0.25)),turns:2});
 if(/中毒|剧毒|酸蚀|毒/.test(full))atoms.push({type:'poison',value:Math.max(4,Math.round(dmgVal*0.25)),turns:3});
 if(/流血|撕裂|断钢|割裂/.test(full))atoms.push({type:'bleed',value:Math.max(4,Math.round(dmgVal*0.25)),turns:2});
 if(/吸血|汲取|生命偷取/.test(full))atoms.push({type:'lifesteal',value:Math.min(60,numAfter(/(\d{1,2})\s*%/,30))});
 if(/斩杀|处决/.test(full))atoms.push({type:'execute',value:Math.min(40,numAfter(/(\d{1,2})\s*%/,20))});
 return {atoms,dice:diceInfo?.dice||null,aoe:isAoE};
}

function skills(actor,companion=false){
 const a=actor?.资产与能力||{},rows=[],seen=new Set();
 for(const [key,kind] of [['角色技能','技能'],['魔法栏','魔法'],['神术栏','神术'],['奥义','奥义'],['权能','权能'],['规则','规则'],['法则','规则'],['技能','技能']]){
 const raw=key==='技能'?actor?.技能:a[key];
 for(const [k,v] of Object.entries(raw||{})){
 if(v==null||k.startsWith('_'))continue;
 const obj=typeof v==='object'?v:{},name=Array.isArray(raw)?obj.名称||obj.name||(typeof v==='string'?v:''):k;
 if(typeof name!=='string'||!name.trim()||name.startsWith('$')||a._删除技艺?.[name]||obj.已习得===false||obj.已学会===false)continue;
 if(seen.has(name))continue;
 seen.add(name);
 const desc=[obj.描述,obj.效果,obj.特殊效果,obj.说明,typeof v==='string'&&name!==v?v:null].filter(x=>x!=null).map(text);
 const stand=/^勇者权能[·・：:]?不屈$/.test(name);
 const type=obj.类型==='法则'?'规则':String(obj.类型||kind), passive=stand||!!obj.被动||/被动/.test(type)||/^\s*[【\[]被动/.test(name)||/^\s*[【\[]被动/.test(desc.join(''));
 const fees=[],costs=[];let malformed=false;
 const primary=kind==='神术'||type==='神术'?'信仰':kind==='魔法'||type==='魔法'?'MP':'SP';
 for(const [stat,statKey] of [['SP','sp'],['MP','mp'],['信仰','faith']]){
 const n=(stat==='信仰'?obj.消耗信仰之池:undefined)??obj['消耗'+stat]??obj[stat+'消耗']??(primary===stat?obj.消耗:undefined);
 if(n==null)continue;
 const input=typeof n==='string'?n.trim():n;
 const amount=typeof input==='string'&&/^\d+$/.test(input)?Number(input):input;
 if(Number.isSafeInteger(amount)&&amount>=0){fees.push([statKey,amount]);costs.push(stat+' '+amount);}else malformed=true;
 }
 let atoms=Array.isArray(obj.effects)&&obj.effects.length?obj.effects.map(e=>({...e,type:e?.type??e?.effectType})):null;
 let dice=Array.isArray(obj.dice)?obj.dice:parseDiceSpec(obj.伤害)?.dice||null;
 let aoe=!!obj.aoe||/全体|群体|全敌|所有敌|范围|横扫/.test(String(obj.目标||obj.范围||'')+' '+desc.join(' '));
 let synthesized=false;
 if(!stand&&!atoms&&obj.effects==null){
  const syn=synthesizeAtoms(name,type,passive,desc.join(' '),obj);
  if(syn.atoms.length){atoms=syn.atoms;dice=dice||syn.dice;aoe=aoe||syn.aoe;synthesized=true;}
 }
 const isUltimate=!!obj.isUltimate||['奥义','权能','规则','极境'].includes(type)||['奥义','权能','规则'].includes(kind);
 const cooldown=Number.isInteger(obj.冷却)&&obj.冷却>0?obj.冷却:(isUltimate&&!passive?3:0);
 const invalid=malformed||passive&&fees.some(([,n])=>n>0)||
   obj.effects!=null&&(!Array.isArray(obj.effects)||!obj.effects.length)||
   !!dice&&(![2,3].includes(dice.length)||!dice.every(Number.isSafeInteger)||dice[0]<1||dice[0]>12||dice[1]<2||dice[1]>100||(dice[2]??0)<0||(dice[2]??0)>999);
 const missingCost=!invalid&&!passive&&!fees.length&&!synthesized&&!isUltimate;
 for(const f of ['目标','范围','持续','冷却','伤害','条件'])if(obj[f]!=null)desc.push(f+' '+text(obj[f]));
 // The named authority prevents a lethal hit. Ordinary resurrection keeps its percentage.
 if(stand&&!invalid){
   atoms=(atoms||[]).filter(e=>e?.type!=='revive'&&e?.type!=='last_stand')
   atoms.push({type:'last_stand',value:1})
   desc.splice(0,desc.length,'致命伤害时保留 1 HP，每场一次')
 }
 const icon=icons.find(([re])=>re.test(name+' '+type))?.[1]??15;
 rows.push({
  fees,invalid,missingCost,interrupt:obj.打断===true||obj.interrupt===true,target:obj.目标??obj.target,vfx:obj.vfx,trigger:obj.trigger,condition:obj.condition,
  atoms:atoms||[],dice,aoe,cooldown,isUltimate,synthesized,
  name,type,icon,school:text(obj.学派||obj.school||''),band:text(obj.等级段||obj.band||''),passive,source:obj.来源||'角色档案',
  cost:costs.join(' + ')||(passive?'常驻':isUltimate?'每战/冷却':'无消耗'),
  effect:[...new Set(desc)].join(' · ')||'已自动解析基础数值'
 });
 }
 }
 return rows;
}
function sheet(actor,canUse=false){
 return skills(actor).map((s,i)=>'<div class="evskill"><img alt="" src="'+(typeof BattleSigils!=="undefined"?BattleSigils.url(BattleSigils.pick(s)):"assets/battle/glyph/r"+s.icon+".webp")+'"><div><b>'+esc(s.name)+'</b> · '+esc(s.type)+' · '+esc(s.cost)+'<br>'+esc(s.effect)+'<br><small>'+esc(s.source)+' · '+(s.passive?'被动生效':'战斗可施放')+'</small></div>'+(canUse&&!s.passive?'<button type="button" data-tech="'+i+'">填入</button>':'')+'</div>').join('');
}

let activeBattleFrame=null;
function dispatchHeroEcho(kind){
 const ui=root.HERO_HALL_UI,h=ui?.getActiveHero?.();
 if(!ui||!h)return;
 return ui.triggerCombatEcho(kind);
}
function liveFrame(){
 return activeBattleFrame?.isConnected?activeBattleFrame.contentWindow:null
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
   '<div class="ev-hero-echo-meta"><b>'+esc(h.name)+' · '+esc(h.tier.label)+'档</b><small>羁绊 '+h.bond+'/100 · 残响 '+h.resonance+'/100 · 直连战场生效</small></div>'+
   '<div class="ev-hero-echo-btns">'+
   '<button type="button" class="hfp-btn" data-echo="resonate"'+(h.resonance<20?' disabled':'')+'>共鸣(-20)</button>'+
   '<button type="button" class="hfp-btn" data-echo="guard"'+(h.bond<25||h.resonance<30?' disabled':'')+'>援护(-30)</button>'+
   '<button type="button" class="hfp-btn" data-echo="ultimate"'+(h.bond<60||h.resonance<60?' disabled':'')+'>奥义(-60)</button>'+
   '<button type="button" class="hfp-btn" data-echo-tip="1">指导</button></div></div>';
 };
 renderEcho();
 shell.addEventListener('click',e=>{
  const eb=e.target.closest('[data-echo]');
  if(eb){Promise.resolve(dispatchHeroEcho(eb.dataset.echo)).then(renderEcho);return}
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
 if(report.魔王机制){
   const {phase,power,law,ultimate,released,revived,waves}=report.魔王机制
   summary.魔王机制={phase,power,law,ultimate,released,revived,waves}
   if(report.结果==='胜利')summary.阶段结算=['','魔王一阶段·结束，进入二阶段·万象术核','魔王二阶段·结束，进入三阶段·绝望相·终焉决战','魔王三阶段·终焉破灭——第五代魔王·奥姆尼斯，彻底陨落'][phase]
 }
 return {id,role:'system',content:'以下为已结算战报数据。仅续写后果，勿重复扣血、扣资源或改判。仅按原规则处理未结算奖励。\n'+JSON.stringify(summary)};
}

function parseEnemyBlock(name,block){
 const hp=block.match(/\[HP\|(\d+)\s*[\/|]\s*(\d+)/);
 const def=+block.match(/防御值?\|(\d+)/)?.[1]||10;
 const atkMatch=block.match(/\[(?:攻击力?|伤害|武器)\|\s*([^\]]+)\]/);
 const hitMatch=block.match(/\[命中\|[+＋]?(\d+)\]/);
 const boss=/\[(?:等阶|种类|类型)\|\s*(?:BOSS|首领|领主|魔王|传说|神话)\s*\]/i.test(block)||/BOSS|首领|领主|魔王/i.test(name);
 const atkDice=parseDiceSpec(atkMatch?.[1]||block);
 return {
  kind:block.match(/\[(?:种族|种类|类型)\|([^\]]+)\]/)?.[1],
  phaseTag:block.match(/\[(?:阶段|形态)\|([^\]]+)\]/)?.[1],boss,elite:/精英/.test(name+block),weakness:block.match(/\[弱点\|([^\]]+)\]/)?.[1],
  name:name.trim(),
  hp,
  def,
  atk:atkDice?(atkDice.dice[0]+'d'+atkDice.dice[1]+(atkDice.dice[2]?'+'+atkDice.dice[2]:'')):undefined,
  hit:hitMatch?+hitMatch[1]:undefined
 };
}

function extractConsumables(hero){
 const bag=hero?.资产与能力?.物品栏||{},list=[];
 for(const [name,raw] of Object.entries(bag)){
  if(!raw||name.startsWith('$')||name.startsWith('_'))continue;
  const qty=typeof raw==='number'?raw:(raw.数量??0);
  if(!Number.isSafeInteger(qty)||qty<=0)continue;
  const desc=typeof raw==='object'?[raw.效果,raw.描述,raw.说明,text(raw.面板效果)].filter(Boolean).join(' · '):'';
  const kind=typeof raw==='object'?String(raw.类型||raw.类别||''):'';
  const str=name+' '+kind+' '+desc;
  if(!/药|剂|露|圣水|卷轴|干粮|食物|恢复|回复|治疗|疗伤/.test(str))continue;
  if(raw.装备位&&!/消耗|药|剂/.test(kind+name))continue;
  const panel=raw.面板效果||{}
  const stats=[panel.HP??panel.恢复HP,panel.MP??panel.恢复MP,panel.SP??panel.恢复SP,panel.信仰??panel.信仰之池]
  const [hp,mp,sp,faith]=stats.some(n=>n!=null)?stats.map(n=>Number(n??0)):[
    /MP|魔力|蓝|SP|体力|信仰/.test(str)&&!/HP|生命|疗伤|治疗|红药/.test(str)?0:28,
    /MP|魔力|星露|蓝药|法力/.test(str)?18:0,/SP|体力|星露|精力|干粮/.test(str)?12:0,/圣水|信仰/.test(str)?10:0
  ]
  if(![hp,mp,sp,faith].every(n=>Number.isSafeInteger(n)&&n>=0))continue;
 list.push({name,qty,hp,mp,sp,faith,desc:desc||('恢复'+[hp?' HP '+hp:'',mp?' MP '+mp:'',sp?' SP '+sp:'',faith?' 信仰 '+faith:''].filter(Boolean).join(' / '))});
 }
 return list;
}

function echoLedger(){return liveFrame()?activeBattleFrame.config?.ledger:null}
root.EncounterView={liveFrame,echoLedger,parseEnemyBlock,skills,scene,sheet,mount,result,extractConsumables,_setFrame(f){activeBattleFrame=f;}};
})(window);

window.ISERIA_BATTLE={
 isBattleMessage:body=>/战斗轮|战斗开始|<enemy_data>/i.test(body||''),
 mount(host){
 const st=ST.store,ch=st.activeChat(),floor=ch.messages.at(-1),v=ch.variables;
 const body=Expedition.encounter(floor)?.body||'',scene=EncounterView.scene(body,v.世界);
 const blocks=Array.from(body.matchAll(/<enemy_data[^>]*>([\s\S]*?)<\/enemy_data\s*>/gi),m=>m[1])
 const data=(blocks.length?blocks.join('\n'):body).replaceAll('｜','|').replaceAll('／','/').replace(/\[\s*([^|\]\n]+?)\s*\|\s*/g,'[$1|')
 let foes=Array.from(data.matchAll(/\[名称\|([^\]]+)\]([\s\S]*?)(?=\[名称\||$)/g),m=>EncounterView.parseEnemyBlock(m[1],m[2]));
 if(!foes.length)for(const m of body.matchAll(/敌人[:：]\s*\[?([^\]|\n]+?)\]?\s*HP\s*\[?(\d+)\s*[\/|]\s*(\d+)\]?\s*防御值?\s*\[?(\d+)/g))foes.push({name:m[1].trim(),hp:[0,m[2],m[3]],def:+m[4]});
 foes=foes.filter(f=>f.name&&f.hp&&+f.hp[1]>0&&+f.hp[1]<=+f.hp[2]&&Number.isSafeInteger(+f.hp[2])&&Number.isSafeInteger(f.def)).slice(0,6);
 const frame=document.createElement('iframe'),bar=document.createElement('div'),tag=document.createElement('span'),btn=document.createElement('button');
 bar.className='battle-bar';
 tag.className='battle-bar-tag';tag.textContent='⚔ 遭遇战 · '+(scene.name||'即时战场')+(foes.length>1?'（'+foes.length+' 名敌人）':'');
 btn.type='button';btn.className='battle-ally-btn';btn.textContent='同伴与 NPC';btn.onclick=()=>STATUS_SIDEBAR.showAllies();
 bar.append(tag,btn);
 frame.className='evstage';frame.style='display:block;border:0;width:100%;height:clamp(620px,74vh,760px)';
 frame.title='伊瑟利亚 · 战斗 3.0';
 const validHP=a=>{const h=a?.基础状态?.HP;return Number.isSafeInteger(h?.当前)&&Number.isSafeInteger(h?.最大)&&h.当前>0&&h.当前<=h.最大};
 if(!validHP(v.主角)){host.textContent="主角 HP 数据无效或已倒地。";return {mounted:false,updateContext(){},unmount(){}}}
 const heroAvatar=(window.STATUS_SIDEBAR?.resolveHeroPortrait?.(v))||'';
 const party=Object.entries(v.同伴||{}).filter(([k,a])=>!k.startsWith('_')&&a?.在队!==false&&!a?.离队&&a?.状态!=='离队'&&validHP(a)).map(([k,a])=>{
  const av=(window.STATUS_SIDEBAR?.resolveActorPortrait?.(k,a,v))||(window.ISERIA_VISUALS?.resolvePersonAvatar?.(k))||'';
  return [k,a,EncounterView.skills(a,true),av];
 });
 const mate=party[0];
 const echo=window.HERO_HALL_UI?.getActiveHero?.()
 const ledger=echo?.isActive?{name:echo.name,spent:0,gain:0}:null
 if(ledger){
   const label=document.createElement('span')
   bar.append(label)
   ledger.render=()=>{
     const hero=window.HERO_HALL_UI.getActiveHero()
     label.textContent=ledger.name+' · 残响 '+(hero?.resonance??0)
     for(const b of bar.querySelectorAll('[data-echo]')){
       const spec=window.HERO_HALL_UI.ECHO_COSTS[b.dataset.echo]
       b.disabled=!hero||hero.name!==ledger.name||hero.resonance<spec.cost||hero.bond<spec.minBond
     }
   }
   for(const [kind,title] of [['resonate','共鸣 −20'],['guard','援护 −30'],['ultimate','英灵奥义 −60']]){
     const btn=document.createElement('button')
     btn.type='button';btn.className='battle-ally-btn';btn.textContent=title;btn.dataset.echo=kind
     btn.onclick=()=>window.HERO_HALL_UI.triggerCombatEcho(kind)
     bar.append(btn)
   }
   bar.style.flexWrap='wrap'
   ledger.render()
 }
 if(!foes.length){
 host.textContent='未解析到有效敌人数据，请检查敌人名称、HP 与防御值。';return {mounted:false,updateContext(){},unmount(){}}
 }
 const king=foes.find(f=>/奥姆尼斯/.test(f.name)&&!/渊神|IF|前传/.test(f.name))
 let phaseNum
 if(king){
   const raw=king.name+' '+(king.phaseTag||'')
   phaseNum=/绝望相|[三3]阶段|^3$| 3$/.test(raw)?3:/术核|[二2]阶段| 2$/.test(raw)?2:/拟态|[一1]阶段| 1$/.test(raw)?1:
     [1,2,3].includes(Number(v.敌人?.魔王奥姆尼斯?.阶段))?Number(v.敌人.魔王奥姆尼斯.阶段):+king.hp[2]===2500?3:+king.hp[2]===480?2:1
   king.omnis=phaseNum;king.boss=true
 }
 let submitted=false
 frame.config={
  scene,phaseNum,foes,mate,party,hero:v.主角,heroAvatar,ledger,
  skills:EncounterView.skills(v.主角),
  consumables:EncounterView.extractConsumables(v.主角),
  async commit(r){
  const live=st.activeChat();
  const liveFloor=live?.messages?.at(-1);
  if(submitted||!r?.settled||r.scope!=='story'||!frame.isConnected||live?.id!==ch.id||liveFloor?.id!==floor.id||liveFloor.battleReport)return;
  submitted=true
  try {
  const lv=structuredClone(live.variables||v);
  if(ledger?.spent){
   const sp=lv.英灵??={}
   const roster=sp.英灵殿??={}
   const rec=roster[ledger.name]??={}
   const current=sp.名称===ledger.name
   const bond=Math.min(100,Number((current?sp.羁绊值??sp.契约度:rec.羁绊)??echo.bond)+ledger.gain)
   const balance=Math.max(0,Number((current?sp.残响之力:rec.残响之力)??echo.resonance)-ledger.spent)
   rec.羁绊=bond;rec.残响之力=balance
   if(current){sp.残响之力=balance;sp.羁绊值=sp.契约度=bond}
  }
  const assets=lv.主角?.资产与能力;
  for(const [slot,name] of Object.entries(r.changes||{})){
   const item=assets?.物品栏?.[name];
   if(!item||!(item.数量>0)||(item.装备位==='防具'?'躯干':item.装备位)!==slot)continue;
   const barEq=assets.装备栏??={};
   if(slot==='躯干')delete barEq.防具;
   barEq[slot]={...(item.传奇词条?{传奇词条:item.传奇词条,附加词条:item.附加词条}:{}),物品名:name,品阶:item.品阶||'普通',面板效果:item.面板效果||{}};
  }
  for(const [itemName,usedQty] of Object.entries(r.itemsConsumed||{})){
   const item=assets?.物品栏?.[itemName];
   if(!item||!(usedQty>0))continue;
   if(typeof item==='number')assets.物品栏[itemName]=Math.max(0,item-usedQty);
   else if(typeof item.数量==='number')item.数量=Math.max(0,item.数量-usedQty);
  }
  const heroPart=r.participants.find(p=>p.id===1);
  const updates=[[lv.主角,heroPart]];
  for(const u of (r.party||[])){
   const pEntry=party[u.index];
   const liveAlly=pEntry&&lv.同伴?.[pEntry[0]];
   if(liveAlly)updates.push([liveAlly,u]);
  }
  for(const [actor,p] of updates){
   const a=actor?.基础状态;if(!a||!p)continue;
   for(const [key,n] of Object.entries({HP:p.hpAfter,SP:p.spAfter,MP:p.mpAfter,[a.信仰之池!=null?'信仰之池':'信仰']:p.faithAfter}))
    if(Number.isFinite(n)&&typeof a[key]?.当前==='number')a[key].当前=Math.max(0,Math.min(a[key].最大??n,n));
  }
  (lv.$flags??={}).战斗结果={结果:r.result==='victory'?'胜利':r.result==='escaped'?'撤退':r.result==='defeat'?'战败':'投降',轮次:r.rounds,关键事件:r.keyEvents.slice(-12).map(x=>String(x).slice(0,160)),摘要:r.log.slice(-8).join('\n'),主手:r.weapon,参战方:[...r.participants.filter(p=>!p.absent)]};
  if(r.omnis){
   lv.$flags.战斗结果.魔王机制=r.omnis
   if(r.result==='victory'){
     const king=(lv.敌人??={}).魔王奥姆尼斯??={}
     king.阶段=Math.min(3,r.omnis.phase+1)
     king.形态=['','万象拟态','万象术核','绝望相'][king.阶段]
     king.已被击败=r.omnis.phase===3
   }
  }
  if(!await st.commitBattle(live,lv)) throw Error("战报尚未写入");
  if(ledger)ledger.spent=ledger.gain=0
  return true;
  } catch(err) {
    submitted=false;
    st.showToast("战斗结算未保存，已保留战果。请稍后再点「返回正文」重试。","danger");
    return false;
  }
  }
 };
 frame.src='impact.html?v=44';host.append(bar,frame);
 try{window.EncounterView&&typeof window.EncounterView==='object'&&(window.EncounterView._setFrame?.(frame));}catch{}
 return {mounted:true,updateContext(){},unmount(){if(window.EncounterView.liveFrame()===frame.contentWindow)window.EncounterView._setFrame(null);frame.remove()}};
 }
};
