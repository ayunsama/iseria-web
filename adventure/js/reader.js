(() => {
 'use strict'
 const $=id=>document.getElementById(id)
 const pane=document.querySelector('.story-pane')
 const modes=['沉浸','手卷','专注']
 let mode=0,size=18,chat,world,remember=new Map(),hits=new Map()
 try{mode=Number(localStorage.iseriaReader)||0;size=Number(localStorage.iseriaText)||18}catch{}
 const roles=[
 ['老药剂|药师','apothecary_old'],['炼金','alchemist_f'],['面包','baker'],['强盗|盗匪','bandit_m'],['吟游|诗人','bard'],['酒保','barkeep_old'],['乞丐','beggar'],['主教','bishop_normal bishop_fat'],['黑市','blackmarket'],['屠夫','butcher'],['管家','butler'],['队长','captain'],['书记|文员','clerk'],['马车|车夫','coachman'],['工匠|铁匠','craftsman'],['弩手','crossbowman'],['矮人','dwarf_m'],['精灵','elf_f'],['农夫','farmer'],['渔夫','fisherman'],['花商|卖花','florist_girl'],['戟兵','halberdier'],['重甲','heavy_knight'],['猎人','hunter hunter_f'],['旅店|老板娘','innkeeper'],['审判官','inquisitor'],['骑士','knight_m knight_f'],['民兵','levy_militia'],['老法师','mage_old'],['法师|术士','mage_m'],['女仆','maid'],['大婶','market_auntie'],['佣兵','mercenary mercenary_m'],['矿工','miner'],['少爷|年轻贵族|贵族青年','noble noble_fop'],['贵族|伯爵|侯爵|公爵','noble_m noble_thin'],['修女','nun'],['老妇|婆婆','old_woman'],['兽人','orc_m'],['小贩','peddler'],['商人|商贩|商贾','merchant merchant_fat'],['神父|神官','priest'],['前台|接待','receptionist'],['学者','scholar'],['守卫|卫兵|士兵','soldier'],['男孩','street_boy'],['酒馆女','tavern_maid'],['盗贼','thief'],['老人|村长','villager_old'],['侍者|伙计','waiter'],['洗衣','washer_girl'],['刺客','assassin_f'],['弓手','archer_soldier'],['冒险者','adventurer adventurer_m']
 ]
 const extra=['女海盗|女船长','水手|海员','制图师','领航员|航海士','女矮人|矮人.*女','男精灵|精灵.*男','女兽人|兽人.*女','男猫|猫.*男','猫耳|猫人','狼人|狼族','女海妖|海妖.*女','海妖','女龙裔|龙裔.*女','龙裔','游侠','医师|治疗师','女铁匠|铁匠.*女','厨师','女卫兵|女守卫|守卫.*女','男花商']
 roles.unshift(...extra.map((pattern,i)=>[pattern,'extra'+i]))
 const pairedRoles=[
   [/制图师|绘图师|地图师/,'cartographer_m','extra2'],
   [/领航员|航海士|领航师/,'extra3','navigator_f'],
   [/水手|海员/,'extra1','sailor_f'],
   [/花商|卖花|花贩/,'extra19','florist_girl']
 ]
 const scenes=['酒馆|酒吧','旅店|旅馆|客栈','卧房|客房|卧室','药店|药铺','铁匠|锻造','武器店','书店','面包店','裁缝','杂货','小巷|街巷','市场|市集','贫民','广场','城门','石桥|吊桥','屋顶','村庄|村落|村$','风车','草地|草原','森林|林地|林$','白桦','沼泽','湖','瀑布','雪山|山口','沙漠','竹林','峡谷','松林','牢房|监狱','地牢','晶洞','山洞|洞穴','蓄水池','遗迹|废墟','墓穴|陵墓','地下神殿','矿井|矿洞','火山|熔岩','王座|王宫','花园','舞厅','议事厅','书房','宅邸','大教堂','教堂','神社|神庙','学院','炼金室','图书馆','营地|篝火','军营','城墙','战场','荒村','海滩|海岸','港|码头','甲板|船上']
 const hash=s=>Array.from(s).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0)
 const key=()=> 'iseria.faces.'+chat.id
 function log(label,value){
   if(hits.size>=100&&!hits.has(label))hits.delete(hits.keys().next().value)
   hits.set(label,value)
 }
 function avatar(name,base){
   if(!chat||base&&!base.includes('/svg/'))return base
   const actor=chat.variables?.同伴?.[name]||chat.variables?.主要NPC?.[name]||{}
   const info=actor.基础信息||actor
   const hint=[name,info.职业,info.身份,info.种族,info.性别,actor.职业].join(' ')
   const pair=pairedRoles.find(([rule])=>rule.test(hint))
   const row=roles.find(([rule])=>new RegExp(rule).test(hint))
   let pool=(row?.[1]||'adventurer adventurer_m scholar clerk merchant mercenary').split(' ')
   const sex=String(info.性别||actor.性别||'').trim()
   const gender=/^(女|female$|f$)/i.test(sex)?'女':/^(男|male$|m$)/i.test(sex)?'男':hint.match(/[男女]/)?.[0]
   const female=gender==='女'
   if(pair){
     const [,male,woman]=pair
     pool=gender?[female?woman:male]:[male,woman]
   }
   let id=remember.get(name)
   if(!id||((pair||row)&&!pool.includes(id))){
     if(female&&pool.some(x=>x.endsWith('_f')))pool=pool.filter(x=>x.endsWith('_f'))
     if(!pair&&!row&&female)pool=['adventurer','hunter_f','receptionist']
     id=pool[hash(chat.id+name)%pool.length]
     if(remember.has(name)||remember.size<500){remember.set(name,id);try{localStorage.setItem(key(),JSON.stringify([...remember]))}catch{}}
   }
   log('人物 · '+name,id)
   return 'assets/roles/'+id+'.jpg'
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
     try{for(const [n,id] of JSON.parse(localStorage.getItem('iseria.faces.'+active.id)||'[]'))if(/^[a-z0-9_]+$/.test(id))remember.set(n,id)}catch{}
   }
   chat=active
   world=displayWorld||chat?.variables?.世界||{}
   const src=scene(world)
   if(pane.dataset.scene!==src){
     pane.dataset.scene=src
     $('landscape').src=src
   }
   const indoor=/(酒馆|酒吧|旅店|旅馆|客栈|卧房|客房|卧室|店|铺|室|厅|书房|教堂|地牢|洞|图书馆|王宫|公会|宅邸|矿井|墓穴)/.test(world.当前地点||world.当前位置)
   pane.dataset.weather=indoor?'':/雪/.test(world.天气)?'snow':/雨|雷/.test(world.天气)?'rain':''
   pane.dataset.hour=/夜|凌晨/.test(world.时间)?'night':/黄昏|傍晚|日落/.test(world.时间)?'dusk':''
   $('placeLine').textContent=[world.当前地点||world.当前位置||'未定区域',world.时间,world.天气,world.sceneMood].filter(Boolean).join('　·　')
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
