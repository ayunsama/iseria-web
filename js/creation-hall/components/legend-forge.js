// Keep flavour separate from executable stats. Recompute panels at contract time.
window.LegendForge=(()=>{
  const el=id=>document.getElementById(id)
  const slots=['主手','躯干','颈部','副手','头部','戒指']
  const types=['武器','防具','饰品','防具','防具','饰品']
  const symbols=['weapon','armor','accessory','shield','legendary','ring']
  slots.forEach((slot,i)=>el('leg-slot').add(new Option(slot,String(i))))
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
      const select=document.createElement('select'),hint=document.createElement('span')
      select.setAttribute('aria-label',name+'的传奇词条')
      const pool=LegendAffixes[slots[i]]
      for(const key of Object.keys(pool))select.add(new Option('✦ '+key,key))
      select.value=affix;select.disabled=busy;hint.textContent=pool[affix]
      select.onchange=()=>{piece.affix=select.value;hint.textContent=pool[piece.affix]}
      card.append(select,hint)
      const btn=document.createElement('button')
      btn.type='button';btn.className='jrpg-btn-sm';btn.textContent='单件重铸'
      btn.setAttribute('aria-label','重铸'+name)
      btn.onclick=()=>window.generateLegendaryWithAI(i)
      card.append(btn);list.append(card)
    }
    el('leg-clear').hidden=!pieces.length
    for(const button of document.querySelectorAll('#leg-result button,#leg-create,#leg-clear'))button.disabled=busy
  }
  async function generate(context,count,one){
    if(busy)return
    const first=Number(el('leg-slot').value)
    const order=[first,...slots.map((_,i)=>i).filter(i=>i!==first)]
    const indices=Number.isInteger(one)?[one]:order.slice(0,count)
    const request=++version
    busy=true
    try{
      render()
      const retained=pieces.filter(p=>Number.isInteger(one)&&p.index!==one)
      const prompt=context+'\n只为这些装备按顺序拟名并写外观与来历：'+indices.map(i=>slots[i]+'（'+types[i]+'，可选词条：'+Object.keys(LegendAffixes[slots[i]]).join('/')+'）').join('、')+
        '\n仅返回 JSON 数组，长度必须为 '+indices.length+'。每件仅含 name（1至24字）、desc（1至90字）和 affix（按人设从对应部位选一个词条原名）三个字符串。'+
        '不要数值、效果、触发条件、套装机制、代码围栏或解释。风格统一，名称不重复。'+
        (retained.length?'\n其他装备名称已占用：'+retained.map(p=>p.name).join('、'):'')+
        '\n示例格式 [{"name":"誓约之锋","desc":"青铜剑格上留着王都守卫的旧印。","affix":"'+Object.keys(LegendAffixes[slots[indices[0]]])[0]+'"}]'
      let hint=''
      for(let attempt=0;attempt<2;attempt++){
        status(attempt?'格式不符，正在重新请求一次…':'正在铸造传奇装备…')
        const raw=await window.generateRaw({ordered_prompts:['user_input'],user_input:prompt+hint,should_silence:true})
        if(request!==version)return
        try{
          const rows=parse(raw,indices.length)
          const next=validate(rows,indices,retained)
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
    el('leg-slot').value=String(slots[data?.first]?Number(data.first):0)
    el('leg-count').value=String(Math.min(6,Math.max(1,Number(data?.count)||3)))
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
  return {generate,write,text,restore,render,get busy(){return busy},
    snapshot:()=>({first:Number(el('leg-slot').value),direction:el('leg-direction').value,count:el('leg-count').value,pieces:pieces.map(p=>({...p}))})}
})()
