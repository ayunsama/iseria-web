(() => {
 'use strict'
 const $=id=>document.getElementById(id)
 const pane=document.querySelector('.story-pane')
 const modes=['沉浸','手卷','专注']
 let mode=0,size=18,chat,world,remember=new Map(),hits=new Map()
 try{mode=Number(localStorage.iseriaReader)||0;size=Number(localStorage.iseriaText)||18}catch{}
 const roles=[
 ['老药剂|药师|草药师|药草师','apothecary_old'],['炼金|炼金术士','alchemist_f'],['面包|烘焙','baker'],['强盗|盗匪|山贼|劫匪','bandit_m'],['吟游|诗人','bard'],['酒保|调酒','barkeep_old'],['乞丐|流浪汉','beggar'],['主教|大主教','bishop_normal bishop_fat'],['黑市|走私','blackmarket'],['屠夫','butcher'],['管家|执事','butler'],['队长|军官|指挥官','captain'],['书记|文员|书记官','clerk'],['马车|车夫|驭手','coachman'],['工匠|铁匠|锻造师','craftsman'],['弩手|劲弩','crossbowman'],['矮人','dwarf_m'],['精灵','elf_f'],['农夫|农人|村妇','farmer'],['渔夫|渔民|船夫','fisherman'],['花商|卖花','florist_girl'],['戟兵|长枪兵','halberdier'],['重甲|铁卫|禁卫','heavy_knight'],['猎人|猎手','hunter hunter_f'],['旅店|老板娘|掌柜','innkeeper'],['审判官|异端审判','inquisitor'],['骑士|圣骑士','knight_m knight_f'],['民兵|乡勇','levy_militia'],['老法师|大法师','mage_old'],['法师|术士|魔导士|女巫|魔女','mage_m'],['女仆|侍女','maid'],['大婶|大娘|婆子|妇人','market_auntie'],['佣兵|雇佣兵','mercenary mercenary_m'],['矿工','miner'],['少爷|年轻贵族|贵族青年|公子','noble noble_fop'],['贵族|伯爵|侯爵|公爵|男爵|子爵','noble_m noble_thin'],['修女|圣女','nun'],['老妇|婆婆|老太','old_woman'],['兽人','orc_m'],['小贩|货郎','peddler'],['商人|商贩|商贾|行商','merchant merchant_fat'],['神父|神官|牧师|修士|修道士','priest'],['前台|接待|公会接待','receptionist'],['学者|教授|研究员','scholar'],['守卫|卫兵|士兵|宪兵|哨兵','soldier'],['男孩|少年|报童','street_boy'],['酒馆女|女招待','tavern_maid'],['盗贼|窃贼|扒手','thief'],['老人|村长|老者','villager_old'],['侍者|伙计|学徒','waiter'],['洗衣','washer_girl'],['刺客|暗杀者|影刃','assassin_f'],['弓手|弓箭手|射手','archer_soldier'],['冒险者','adventurer adventurer_m']
 ]
 const extra=['女海盗|女船长','水手|海员|船员|水兵|舰员|大副|二副|三副|舵手|水手长|水手伙计','制图师','领航员|航海士','女矮人|矮人.*女','男精灵|精灵.*男','女兽人|兽人.*女','男猫|猫.*男','猫耳|猫人|猫娘|猫族','狼人|狼族','女海妖|海妖.*女','海妖','女龙裔|龙裔.*女','龙裔|龙人|龙族','游侠|斥候','医师|治疗师|药医','女铁匠|铁匠.*女','厨师|厨娘','女卫兵|女守卫|守卫.*女','男花商']
 roles.unshift(...extra.map((pattern,i)=>[pattern,'extra'+i]))
 const racePortraits=[
   [/蜥蜴(?:人|族|裔|兽)?|蜥裔|蜥族/,'lizard',/鳞片|竖瞳|骨刃长矛|尾巴扫过/,{m:['lizard_m'],f:['lizard_f'],all:['lizard_m','lizard_f']}],
   [/鱼人|蛙人|两栖人/,'fishman',/鳃裂|脚蹼|鱼鳍/,{all:['fishman_m']}],
   [/哥布林|地精/,'goblin',/尖耳矮小|绿皮/,{all:['goblin_m']}],
   [/半身人|霍比特|侏儒/,'halfling',null,{m:['halfling_m'],f:['halfling_f'],all:['halfling_m','halfling_f']}],
   [/菌人|蘑菇人|孢子人|根网体/,'mycelium',/菌盖|孢子/,{m:['mycelium_m'],all:['mycelium_m','mycelium_n']}],
   [/蛇人|蛇族|蛇裔|娜迦/,'snake',/蛇尾|蛇瞳/,{all:['snake_f']}],
   [/狼族|狼裔|狼人|狼耳/,'wolf',null,{m:['extra9'],f:['wolf_f'],all:['extra9','wolf_f']}],
   [/熊族|熊裔|熊人/,'bear',null,{all:['bear_m']}],
   [/野猪人|猪族|猪裔/,'boar',null,{all:['boar_m']}],
   [/牛头人|牛族|牛裔/,'bull',null,{all:['bull_m']}],
   [/鹰人|鹰族|鹰裔/,'eagle',null,{all:['eagle_m']}],
   [/鼠人|鼠族|鼠裔/,'rat',null,{all:['rat_m']}],
   [/羊人|羊族|咩咩/,'sheep',null,null],
   [/翼民|翼族/,'winged',/背后羽翼|双翼收拢/,{m:['winged_m'],f:['winged_f'],all:['winged_m','winged_f']}],
   [/构装体|发条人|魔导偶|械灵/,'automaton',/齿轮关节|发条驱动/,{m:['automaton_m'],f:['automaton_f'],all:['automaton_n','automaton_m','automaton_f']}],
   [/魔族|恶魔|魅魔/,'demon',/恶魔之角|硫磺气息/,{m:['demon_m'],f:['demon_f'],all:['demon_m','demon_f']}],
   [/血族|吸血鬼|真祖/,'bloodline',/苍白皮肤|獠牙|绯红瞳/,{m:['bloodline_m'],f:['bloodline_f'],all:['bloodline_m','bloodline_f']}],
   [/混血(?:种|儿)?|半精灵|半兽人/,'mixblood',null,{all:['mixblood_m']}],
   [/先民/,'elder',null,{all:['elder_f']}],
   [/黄金妖精/,'golden',null,{all:['golden_f']}],
   [/炎裔|火元素人/,'flame',null,null]
 ]
 const speechRoles=[
   [/二副|大副|三副|把艇|救生艇|小艇|缆绳|桅杆|甲板|抛锚|起锚|船舱|划桨|礁石|舵轮|船舷/,'extra1','sailor_f']
 ]
 const fallbackMale=['levy_militia','coachman','peddler','miner','villager_old','merchant_fat','baker','innkeeper','merchant','waiter']
 const fallbackFemale=['market_auntie','washer_girl','old_woman','tavern_maid','farmer','sailor_f']
 const pairedRoles=[
   [/制图师|绘图师|地图师/,'cartographer_m','extra2'],
   [/领航员|航海士|领航师/,'extra3','navigator_f'],
   [/水手|海员|船员|水兵|舰员|大副|二副|三副|舵手|水手长/,'extra1','sailor_f'],
   [/花商|卖花|花贩/,'extra19','florist_girl']
 ]
 const scenes=['酒馆|酒吧','旅店|旅馆|客栈','卧房|客房|卧室','药店|药铺','铁匠|锻造','武器店','书店','面包店','裁缝','杂货','小巷|街巷','市场|市集','贫民','广场','城门','石桥|吊桥','屋顶','村庄|村落|村$','风车','草地|草原','森林|林地|林$','白桦','沼泽','湖','瀑布','雪山|山口','沙漠','竹林','峡谷','松林','牢房|监狱','地牢','晶洞','山洞|洞穴','蓄水池','遗迹|废墟','墓穴|陵墓','地下神殿','矿井|矿洞','火山|熔岩','王座|王宫','花园','舞厅','议事厅','书房','宅邸','大教堂','教堂','神社|神庙','学院','炼金室','图书馆','营地|篝火','军营','城墙','战场','荒村','海滩|海岸','港|码头','甲板|船上']
 const hash=s=>Array.from(s).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0)
 const key=()=> 'iseria.faces.'+chat.id
 function log(label,value){
   if(hits.size>=100&&!hits.has(label))hits.delete(hits.keys().next().value)
   hits.set(label,value)
 }
 function faceUrl(id){
   return id.startsWith('codex:')
     ?'assets/codex/portraits/'+id.slice(6)+'.webp'
     :'assets/roles/'+id+'.jpg?v=3'
 }
 function avatar(name,base,ctx){
   const rawSpeaker=String(name||'').trim()
   if(chat&&rawSpeaker&&window.IseriaComfyStudio?.isEnabled?.()){
     const comfyFace=window.IseriaComfyStudio.resolvePortraitOverride(chat.id,rawSpeaker)
     if(comfyFace)return comfyFace
   }
   if(!chat||base&&!base.includes('/svg/'))return base
   // 非人形/器物/低语/系统/无名声源：严禁回落到面包师/商贩等路人头像
   if(/门钥|界钥|秘钥|圣钥|钥匙/.test(rawSpeaker))return 'assets/codex/svg/items/37-key.svg'
   if(/圆盘|罗盘|星盘|水晶|宝珠|核心|主控|系统|虚空|星穹/.test(rawSpeaker))return 'assets/codex/svg/gear/52-orb.svg'
   if(/圣剑|古剑|魔剑|断剑|神兵|器灵/.test(rawSpeaker))return 'assets/codex/svg/gear/05-sword.svg'
   if(/石碑|碑文|信笺|日记|手记|卷轴|书页|告示|残页|羊皮/.test(rawSpeaker))return 'assets/codex/svg/nav/09-scroll.svg'
   if(/^(?:低语|回声|残响|耳语|幻音|声音|怪声|意志|旁白|深渊|迷雾|门扉|黑影|未知|[？?]+)$/.test(rawSpeaker)||/[·•・](?:低语|回声|残响|耳语|幻音|声音|意志)$/.test(rawSpeaker))return 'assets/codex/svg/nav/07-sun.svg'
   const actor=chat.variables?.同伴?.[name]||chat.variables?.主要NPC?.[name]||{}
   const info=actor.基础信息||actor
   const before=String(ctx?.before||'')
   const speech=String(ctx?.speech||'')
   const baseHint=[name,info.职业,info.身份,info.种族,info.性别,actor.职业].join(' ')
   const sex=String(info.性别||actor.性别||'').trim()
   const gender=/^(女|female$|f$)/i.test(sex)?'女':/^(男|male$|m$)/i.test(sex)?'男':(baseHint+before.slice(-80)).match(/[男女]|少女|妇人|女子|老妇|汉子|大叔|青年|少年/)?.[0]
   const female=gender&&/^(?:女|少女|妇人|女子|老妇)$/.test(gender)
   const explicitMale=gender&&/^(?:男|汉子|大叔|青年|少年)$/.test(gender)

   // 1) 优先从角色档案 + 紧邻上文推断种族（如蜥蜴族/鱼人/哥布林等），直接走 codex/portraits 立绘
   const raceHit=racePortraits.find(([re,,bodyRe])=>{
     if(re.test(baseHint))return true
     if(before&&(re.test(before)||(bodyRe&&bodyRe.test(before))))return true
     return false
   })
   // 2) 职业/身份匹配：档案字段 > 紧邻上文 > 台词中的强职业线索（避免台词提到他人身份误伤）
   const matchSource=(text)=>{
     if(!text)return null
     const p=pairedRoles.find(([rule])=>rule.test(text))
     const r=roles.find(([rule])=>new RegExp(rule).test(text))
     return (p||r)?{pair:p,row:r}:null
   }
   const resolved=matchSource(baseHint)
     ||(!raceHit&&before?matchSource(before):null)
     ||(!raceHit&&speech?(()=>{
       const sp=speechRoles.find(([re])=>re.test(speech))
       return sp?{pair:[sp[0],sp[1],sp[2]],row:null}:null
     })():null)

   let pool=null
   let matchedSpecific=false
   if(raceHit){
     // 龙裔/海妖/兽人若档案已明确且有专属 roles 图，优先专属图；否则优先 308px 钢笔水彩异种族头像，无专属时回退 codex 立绘
     if(resolved&&/龙裔|海妖|矮人|精灵|兽人/.test(baseHint)){
       pool=resolved.row[1].split(' ')
     }else if(raceHit[3]){
       const rm=raceHit[3]
       if(female&&rm.f)pool=rm.f
       else if(explicitMale&&rm.m)pool=rm.m
       else pool=rm.all
     }else{
       pool=['codex:'+raceHit[1]]
     }
     matchedSpecific=true
   }else if(resolved){
     matchedSpecific=true
     if(resolved.pair){
       const [,male,woman]=resolved.pair
       pool=(female||explicitMale)?[female?woman:male]:[male]
       if(male==='extra1'&&!female)pool=['extra1','fisherman']
     }else{
       pool=resolved.row[1].split(' ')
       if(female&&pool.some(x=>x.endsWith('_f')))pool=pool.filter(x=>x.endsWith('_f'))
     }
   }else{
     pool=female?fallbackFemale:fallbackMale
   }

   let id=remember.get(name)
   // 若命中新规则，或历史记忆停留在不贴合的冒险者/佣兵通用池，刷新到贴合的平民/职业头像
   const staleGeneric=!matchedSpecific&&['adventurer','adventurer_m','mercenary','mercenary_m','scholar','clerk'].includes(id)
   if(!id||staleGeneric||(matchedSpecific&&!pool.includes(id))||(!matchedSpecific&&!pool.includes(id))){
     id=pool[hash(chat.id+name)%pool.length]
     if(remember.has(name)||remember.size<500){remember.set(name,id);try{localStorage.setItem(key(),JSON.stringify([...remember]))}catch{}}
   }
   log('人物 · '+name,id)
   return faceUrl(id)
 }
 function scene(w){
   const loc=String(w.当前地点||w.当前位置||'')
   const V=window.ISERIA_VISUALS
   const base=V.resolveScene(loc)
   if(base.includes('/codex/plates/'))return base;
   if(base.includes('/scenes/')&&loc.includes(base.split('/').pop().replace('.webp',''))){log('场景 · '+loc,base.split('/').pop());return base}
   if(/荒道|乡道|驿道|官道|石板路|郊外/.test(loc)){log("场景 · "+loc,"19.webp");return "assets/places/19.webp"}
   let i=[21,27,29,56,53,...scenes.keys()].find(k=>new RegExp(scenes[k]).test(loc))
   let src=i!=null?'assets/places/'+i+'.webp':V.resolveScene([w.当前位置,w.当前地点].filter(Boolean).join(' · '))
   if(src.endsWith('冒险者公会.webp')&&!/公会|协会/.test(loc))src='assets/maps/world.webp'
   log('场景 · '+(loc||'未定区域'),src.split('/').pop())
   return src
 }
 function sync(active,displayWorld){
   if(chat?.id!==active?.id){
     hits.clear();remember=new Map()
     try{for(const [n,id] of JSON.parse(localStorage.getItem('iseria.faces.'+active.id)||'[]'))if(/^(?:codex:)?[a-z0-9_]+$/.test(id))remember.set(n,id)}catch{}
   }
   chat=active
   world=displayWorld||chat?.variables?.世界||{}
   const locFull=(world.当前位置?(world.当前位置+' · '):'')+(world.当前地点||'未知境域')
   const comfyScene=chat&&window.IseriaComfyStudio?.resolveSceneOverride?.(chat.id,locFull)
   const src=comfyScene||scene(world)
   if(chat&&!comfyScene&&window.IseriaComfyStudio?.maybeAutoGenerateScene){
     window.IseriaComfyStudio.maybeAutoGenerateScene(chat,world,locFull)
   }
   if(pane.dataset.scene!==src){
     pane.dataset.scene=src
     $('landscape').src=src
   }
   const indoor=/(酒馆|酒吧|旅店|旅馆|客栈|卧房|客房|卧室|店|铺|室|厅|书房|教堂|地牢|洞|图书馆|王宫|公会|宅邸|矿井|墓穴)/.test(world.当前地点||world.当前位置)
   pane.dataset.weather=indoor?'':/雪/.test(world.天气)?'snow':/雨|雷/.test(world.天气)?'rain':''
   pane.dataset.hour=/夜|凌晨/.test(world.时间)?'night':/黄昏|傍晚|日落/.test(world.时间)?'dusk':''
   const placeText=[world.当前地点||world.当前位置||'未定区域',world.时间,world.天气,world.sceneMood].filter(Boolean).join('　·　')
   const pl=$('placeLine')
   pl.textContent=placeText
   if(window.IseriaComfyStudio?.isEnabled?.()){
     const bar=document.createElement('span')
     bar.className='comfy-scene-bar'
     const btn=document.createElement('button')
     btn.type='button'
     btn.className='comfy-chip'
     btn.textContent=comfyScene?'✦ 重绘场景':'✦ ComfyUI 绘景'
     btn.title='调用本地 ComfyUI 根据当前地点与剧情实时生成场景图'
     btn.onclick=()=>window.IseriaComfyStudio.triggerSceneWorkbench()
     bar.appendChild(btn)
     pl.appendChild(bar)
   }
   return src
 }
 function apply(){
   mode=modes[mode]?mode:0;size=Math.min(26,Math.max(15,size))
   pane.dataset.reader=['scene','scroll','focus'][mode]
   pane.style.setProperty('--reading-size',size+'px')
   $('reading').textContent=modes[mode]+' ▾'
   $('fontLevel').textContent=size+' px'
   for(const [i,b] of [...$('layouts').children].entries())b.setAttribute('aria-pressed',i===mode)
   try{localStorage.iseriaReader=mode;localStorage.iseriaText=size}catch{}
 }
 pane.insertAdjacentHTML('afterbegin','<img id="landscape" alt=""><div id="mist"></div>')
 $('landscape').onerror=function(){if(!this.src.endsWith('/world.webp'))this.src='assets/maps/world.webp'}
 $('story-scroll').addEventListener('error',e=>{
   if(e.target.matches('img.dlg-av')){e.target.replaceWith(Object.assign(document.createElement('span'),{className:'dlg-av-mono',textContent:e.target.alt.slice(0,1)}))}
 },true)
 $('reading').onclick=()=>{
   $('matches').textContent=[...hits].map(([name,file])=>name+' → '+file).join('\n')||'暂无记录'
   $('readDialog').showModal()
 }
 $('layouts').onclick=e=>{if(e.target.tagName==='BUTTON'){mode=modes.indexOf(e.target.textContent);apply();$('readDialog').close()}}
 $('smaller').onclick=()=>{size--;apply()}
 $('larger').onclick=()=>{size++;apply()}
 apply()
 window.IseriaReader={avatar,sync}
})()
