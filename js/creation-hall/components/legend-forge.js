// Keep flavour separate from executable stats. Recompute panels at contract time.
window.LegendForge=(()=>{
  const el=id=>document.getElementById(id)
  const slots=['主手','躯干','颈部','副手','头部','戒指']
  const types=['武器','防具','饰品','防具','防具','饰品']
  const symbols=['weapon','armor','accessory','shield','legendary','ring']
  const themes=[
    ['斩击爆发','sword','单体斩击，锋锐重刃'],['元素掌控','flame','法杖与元素魔力'],
    ['守护壁垒','shield','重盾重甲，守护同伴'],['灵动刺杀','bow','匕首双刃，迅捷机动'],
    ['神术圣印','sun','圣光法器，净化治愈'],['命格共鸣','crystal','呼应命格的灵魂武装']
  ]
  const drawings=[
    'M14 32 32 7 40 5 39 14 17 35M10 27l11 11M14 34l-7 7M5 39l4 4M20 28l14-16',
    'M6 12 16 5Q24 21 32 5L42 12 36 23 38 38 24 43 10 38 12 23ZM15 8Q24 28 33 8M12 23 24 29 36 23M24 29v12M12 34l12 4 12-4',
    'M5 6Q6 21 24 25 42 21 43 6M12 6Q13 16 24 21 35 16 36 6M24 21 34 31 24 44 14 31ZM18 31h12M24 25v15',
    'M24 4Q32 10 41 10L39 26Q36 36 24 44 12 36 9 26L7 10Q16 10 24 4ZM24 10 35 15 33 27 24 37 15 27 13 15ZM24 10v27',
    'M6 22Q7 4 24 6 41 4 42 22L37 39 28 43 31 28 36 23 27 26 24 39 21 26 12 23 17 28 20 43 11 39ZM7 19 24 23 41 19M24 7v15',
    'M14 19a14 14 0 1 0 20 0M18 22a9 9 0 1 0 12 0M9 12l7-7h16l7 7-15 13ZM9 12h30M16 5l8 20 8-20'
  ]
  function icon(d){
    return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
  }
  document.querySelectorAll('.lf-anvil').forEach(n=>n.innerHTML=icon('M3 19H44Q41 27 30 28V34L38 38V42H10V38L18 34V28Q7 27 3 19ZM14 19V15H34V19M24 10V3M14 11 9 6M34 11 39 6M14 38H34'))
  let chosen=[0,1,2],locks={},theme=-1
  function preset(name,desc){
    if(busy)return
    const n=themes.findIndex(t=>t[0]===name)
    theme=theme===n?-1:n
    if(n<0&&desc)el('leg-direction').value=desc
    drawPlan()
  }
  function button(className,label,fn){
    const b=document.createElement('button')
    b.type='button';b.className=className;b.disabled=busy
    b.setAttribute('aria-label',label);b.onclick=fn
    return b
  }
  const sigils=[
    ['heart','axe','sword','sun','frost','flame'],
    ['armor','heart','shield','clover','seed','skull'],
    ['crystal','book','sun','flower','orb','heart'],
    ['shield','sword','heart','bolt','wand','armor'],
    ['wind','bow','mask','book','axe','crystal'],
    ['bolt','wolf','bow','snake','flame','heart']
  ]
  function picker(i,piece,anchor){
    if(busy)return
    const d=izSeal.dialog(slots[i]+' · 传奇词条')
    d.classList.add('lf-picker')
    const body=d.querySelector('article')
    const pool=LegendAffixes[slots[i]]
    const options=Object.entries(pool)
    if(!piece)options.unshift(['','由 AI 按角色与风格选择'])
    for(const [j,[key,desc]] of options.entries()){
      const b=button('lf-option',key||'自动匹配',()=>{
        if(key)locks[i]=key
        else delete locks[i]
        if(piece)piece.affix=key
        else if(!chosen.includes(i))chosen.push(i)
        d.close()
        render()
        const target=piece?el('leg-result'):el('leg-slots')
        target.querySelector('[data-pick="'+i+'"]')?.focus({preventScroll:true})
      })
      b.setAttribute('aria-pressed',String((piece?.affix||locks[i]||'')===key))
      b.append(careerCrest(key?sigils[i][Object.keys(pool).indexOf(key)]:'quill',j%5))
      const text=document.createElement('span'),title=document.createElement('b')
      title.textContent=key||'自动匹配'
      text.append(title,desc);b.append(text);body.append(b)
    }
    izSeal.action(d,'返回',()=>anchor.focus())
    d.showModal()
  }
  function pickButton(i,piece){
    const key=piece?.affix||locks[i]
    const b=button('lf-pick',slots[i]+'词条 · '+(key||'自动匹配'),()=>picker(i,piece,b))
    b.dataset.pick=i
    b.textContent='✦ '+(key||'选择词条')+'  ›'
    b.setAttribute('aria-haspopup','dialog')
    if(key)b.title=LegendAffixes[slots[i]][key]
    return b
  }
  function drawPlan(){
    const presets=el('leg-presets'),grid=el('leg-slots')
    presets.replaceChildren();grid.replaceChildren()
    themes.forEach(([name,symbol,desc],i)=>{
      const b=button('lf-theme',name,()=>{preset(name);presets.children[i].focus({preventScroll:true})})
      b.setAttribute('aria-pressed',String(theme===i));b.title=desc
      b.append(careerCrest(symbol,[2,3,1,4,0,3][i]),name)
      presets.append(b)
    })
    el('leg-theme').textContent=themes[theme]?.[2]||'随角色而定'
    el('leg-total').textContent='已选 '+chosen.length+' / 6'
    slots.forEach((slot,i)=>{
      const active=chosen.includes(i)
      const card=document.createElement('div')
      card.className='lf-slot'+(active?' lit':'')
      const b=button('lf-toggle',slot,()=>{
        if(active)chosen=chosen.filter(k=>k!==i)
        else chosen.push(i)
        drawPlan();grid.children[i].firstChild.focus({preventScroll:true})
      })
      b.setAttribute('aria-pressed',String(active))
      b.innerHTML=icon(drawings[i])+'<strong>'+slot+'</strong><small>'+stats(i).replace('攻击力 ','攻 ').replace('防御值','防御')+'</small>'
      card.append(b,pickButton(i));grid.append(card)
    })
    el('leg-create').lastElementChild.textContent=busy?'铸造中…':chosen.length?(pieces.length?'替换成品 · ':'开始铸造 · ')+chosen.length+' 件':'请点亮装备部位'
    el('leg-create').disabled=busy||!chosen.length
  }
  let pieces=[],busy=false,version=0
  function panel(i){
    const level=Number(el('cc-level').value)||1
    const tier=1+[5,10,15].filter(l=>level>=l).length
    const age=Number(el('cc-age').value)
    const job=age>0&&age<16?'':el('cc-class').value
    if(i===0){
      const heavy=/战士|骑士|狂战|剑士/.test(job)
      return {攻击力:(heavy?'1d10':'1d8')+'+'+(tier+1),命中:Math.min(4,tier+(heavy?0:1))}
    }
    return {防御值:i===1?tier+1:i===3?Math.min(3,tier+1):tier>=3?2:1}
  }
  function stats(i){
    return Object.entries(panel(i)).map(([k,v])=>k+(typeof v==='number'?'+':' ')+v).join(' · ')
  }
  function status(msg,error=false){
    const box=el('leg-generate-status')
    box.style.display='block'
    box.style.color=error?'#982e20':'#375532'
    box.textContent=msg
  }
  function validate(rows,indices,retained=[]){
    if(!Array.isArray(rows)||rows.length!==indices.length)throw Error('需要恰好 '+indices.length+' 件装备')
    const seen=new Set(retained.map(p=>p.name))
    return rows.map((row,n)=>{
      const index=indices[n]
      const name=row?.name??row?.名称,desc=row?.desc??row?.描述
      if(typeof name!=='string'||typeof desc!=='string'||!name.trim()||!desc.trim()||
         name.trim().length>24||desc.trim().length>90||/[<>◆\x00-\x1f]/.test(name+desc)||
         /[%％]|[+＋−-]\s*\d|\d+\s*d\d|叠层|冷却|每回合|每轮|触发|蓄力|暴击率|套装效果|伤害增加|获得.{0,5}层/i.test(name+desc))
        throw Error('第 '+(n+1)+' 件需要简短名称与纯外观来历，不能包含机制或数值')
      const key=name.trim()
      if(key in Object.prototype||key==='prototype'||seen.has(key))throw Error('装备名称重复或无效')
      seen.add(key)
      const pool=LegendAffixes[slots[index]],keys=Object.keys(pool)
      const choice=row.affix??row.词条
      const affix=typeof choice==='string'&&Object.hasOwn(pool,choice)?choice:keys[[...key].reduce((sum,c)=>sum+c.codePointAt(0),0)%keys.length]
      return {index,name:key,desc:desc.trim(),affix}
    })
  }
  function parse(raw,count){
    const clean=String(raw).replace(/<think>[\s\S]*?<\/think>/gi,'').trim()
    let rows
    try{
      rows=window.extractJsonArray(clean,true)
      if(!rows&&count===1)rows=[window.extractJsonArray(clean,false)]
    }catch{throw Error('未收到完整 JSON 数组')}
    return rows
  }
  function render(){
    drawPlan()
    const list=el('leg-result')
    list.replaceChildren()
    for(const piece of pieces){
      const {index:i,name,desc,affix}=piece
      const card=document.createElement('article')
      card.className='forge-card'
      if(window.careerCrest)card.append(window.careerCrest(symbols[i],i%5))
      for(const [tag,text] of [['small','传说  ·  '+slots[i]],['strong',name],['b',stats(i)],['p',desc]]){
        const node=document.createElement(tag)
        node.textContent=text
        card.append(node)
      }
      const hint=document.createElement('span')
      hint.textContent=LegendAffixes[slots[i]][affix]
      card.append(pickButton(i,piece),hint)
      const btn=document.createElement('button')
      btn.type='button';btn.className='lf-recast';btn.textContent='单件重铸'
      btn.setAttribute('aria-label','重铸'+name)
      btn.onclick=()=>window.generateLegendaryWithAI(i)
      card.append(btn);list.append(card)
    }
    el('leg-clear').hidden=!pieces.length
    el('leg-results-title').hidden=!pieces.length
    for(const button of document.querySelectorAll('#leg-result button,#leg-clear'))button.disabled=busy
  }
  async function generate(context,one){
    if(busy)return
    const indices=Number.isInteger(one)?[one]:slots.map((_,i)=>i).filter(i=>chosen.includes(i))
    if(!indices.length)return
    if(themes[theme])context+='\n铸造风格：'+themes[theme][0]+' · '+themes[theme][2]
    const request=++version
    busy=true
    try{
      render()
      const retained=pieces.filter(p=>Number.isInteger(one)&&p.index!==one)
      const prompt=context+'\n只为这些装备按顺序拟名并写外观与来历：'+indices.map(i=>slots[i]+'（'+types[i]+(locks[i]?'，指定词条：'+locks[i]:'，可选词条：'+Object.keys(LegendAffixes[slots[i]]).join('/'))+'）').join('、')+
        '\n仅返回 JSON 数组，长度必须为 '+indices.length+'。每件仅含 name（1至24字）、desc（1至90字）和 affix（按人设从对应部位选一个词条原名）三个字符串。'+
        '不要数值、效果、触发条件、套装机制、代码围栏或解释。风格统一，名称不重复。'+
        (retained.length?'\n其他装备名称已占用：'+retained.map(p=>p.name).join('、'):'')+
        '\n示例格式 [{"name":"誓约之锋","desc":"青铜剑格上留着王都守卫的旧印。","affix":"'+(locks[indices[0]]||Object.keys(LegendAffixes[slots[indices[0]]])[0])+'"}]'
      let hint=''
      for(let attempt=0;attempt<2;attempt++){
        status(attempt?'格式不符，正在重新请求一次…':'正在铸造传奇装备…')
        const raw=await window.generateRaw({ordered_prompts:['user_input'],user_input:prompt+hint,should_silence:true})
        if(request!==version)return
        try{
          const rows=parse(raw,indices.length)
          const next=validate(rows,indices,retained)
          for(const p of next)if(locks[p.index])p.affix=locks[p.index]
          pieces=Number.isInteger(one)?pieces.map(p=>p.index===one?next[0]:p):next
          status('已铸成 '+pieces.length+' 件，签约后放入行囊，可在战斗中穿戴。')
          return
        }catch(e){
          if(attempt)throw e
          hint='\n请修正格式：'+e.message
        }
      }
    }catch(e){if(request===version)status('铸造失败，原装备已保留。'+e.message,true)}
    finally{busy=false;render()}
  }
  function text(){
    return [...pieces.map(({index:i,name,desc,affix})=>'◆ '+types[i]+'·'+name+'\n  装备位：'+slots[i]+'\n  效果：'+stats(i)+'\n  传奇词条：'+affix+' · '+LegendAffixes[slots[i]][affix]+'\n  描述：'+desc),el('cc-legendary-gear').value.trim()].filter(Boolean).join('\n')
  }
  function write(bag){
    for(const {index:i,name,desc,affix} of pieces){
      let key=name
      for(let n=2;Object.hasOwn(bag,key);n++)key=name.slice(0,19)+'·'+n
      bag[key]={物品大类:types[i],品阶:'传说',装备位:slots[i],面板效果:panel(i),传奇词条:affix,附加词条:{[affix]:LegendAffixes[slots[i]][affix]},数量:1,其它说明:desc}
    }
  }
  function restore(data){
    version++
    pieces=[]
    el('leg-direction').value=data?.direction||''
    const first=Number.isInteger(data?.first)&&slots[data.first]?data.first:0
    chosen=Array.isArray(data?.chosen)?slots.map((_,i)=>i).filter(i=>data.chosen.includes(i)):
      [first,...slots.map((_,i)=>i).filter(i=>i!==first)].slice(0,Math.max(1,Number(data?.count)||3))
    locks={}
    slots.forEach((slot,i)=>{
      const key=data?.locks?.[i]
      if(typeof key==='string'&&Object.hasOwn(LegendAffixes[slot],key))locks[i]=key
    })
    theme=Number.isInteger(data?.theme)&&themes[data.theme]?data.theme:-1
    el('leg-generate-status').style.display='none'
    if(Array.isArray(data?.pieces)&&data.pieces.length<=6){
      try{
        const indices=data.pieces.map(p=>p?.index)
        if(new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||!slots[i]))throw Error('装备部位无效')
        pieces=validate(data.pieces,indices)
      }
      catch(e){status('装备草稿格式无效。'+e.message,true)}
    }
    render()
  }
  el('leg-clear').onclick=()=>{pieces=[];render();status('已移除本次铸造的装备。')}
  document.addEventListener('iz-step',e=>{if(e.detail===4)render()})
  for(const id of ['cc-level','cc-class','cc-age'])el(id).addEventListener('change',render)
  render()
  return {preset,generate,write,text,restore,render,get busy(){return busy},
    snapshot:()=>({chosen:[...chosen],locks:{...locks},theme,direction:el('leg-direction').value,pieces:pieces.map(p=>({...p}))})}
})()
