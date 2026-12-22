/* Read-only projections of saved turns, independent of game settlement. */
(function(ST){
  "use strict";
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const entries=o=>Object.keys(o||{}).filter(k=>!k.startsWith("$")&&!k.startsWith("_"));
  const union=(a,b)=>new Set([...entries(a),...entries(b)]);
  const scalar=x=>typeof x==="string"||Number.isFinite(x);
  const num=x=>typeof x==="number"?x:typeof x==="string"&&x.trim()?Number(x):NaN;
  const signed=x=>(x>0?"+":"")+Number(x.toFixed(2));
  function changes(prev,next){
    if(!prev?.主角||!next?.主角)return [];
    const a=prev.主角,b=next.主角,rows=[];
    const add=(tab,key,value)=>rows.push({tab,key,value});
    function diff(tab,key,x,y){
      if(!scalar(x)||!scalar(y)||String(x)===String(y))return;
      const delta=num(y)-num(x);
      if(!Number.isFinite(delta))add(tab,key,x+" → "+y);
      else if(delta)add(tab,key,signed(delta));
    }
    const from=a.资产与能力||{},to=b.资产与能力||{};
    for(const k of union(from.物品栏,to.物品栏)){
      const qty=x=>x==null?0:typeof x==="object"?x.数量??1:x;
      diff("ability",k,qty(from.物品栏?.[k]),qty(to.物品栏?.[k]));
    }
    for(const k of union(from.装备栏,to.装备栏)){
      const name=i=>typeof i==="string"?i:i?.物品名||i?.名称;
      const old=name(from.装备栏?.[k]),now=name(to.装备栏?.[k]);
      if(old!==now)add("ability",k,now?"装备 "+now:"卸下 "+old);
    }
    diff("growth","属性购点",a.基础属性?.未分配点数??0,b.基础属性?.未分配点数??0);
    diff("growth","待分配职业等级",a.基础状态?.待分配职业等级??0,b.基础状态?.待分配职业等级??0);
    for(const k of ["HP","MP","SP","信仰之池","经验值","总等级"]){
      const val=p=>p.基础状态?.[k]?.当前??p.基础状态?.[k];
      diff(k==="经验值"||k==="总等级"?"growth":k==="信仰之池"?"divine":"status",k,val(a),val(b));
    }
    diff("status","货币",from.货币,to.货币);
    for(const k of union(a.任务,b.任务)){
      const before=a.任务?.[k],after=b.任务?.[k];
      if(!before||!after)add("quest",k,after?"新任务":"移出任务栏");
      else if(before.状态!==after.状态)add("quest",k,after.状态||"已更新");
      else if(before.目标!==after.目标&&scalar(after.目标))add("quest",k,after.目标);
      else diff("quest",k+" · 进度",before.进度,after.进度);
    }
    for(const k of ["阶段","目标"])if(next.主线?.[k]&&scalar(next.主线[k])&&prev.主线?.[k]!==next.主线[k])add("quest","主线"+k,next.主线[k]);
    const people=v=>["同伴","主要NPC"].flatMap(g=>entries(v[g]).map(n=>[n,v[g][n]]));
    const prior=new Map(people(prev).map(([n,p])=>[p?.人物ID||n,p]));
    for(const [n,p] of people(next)){
      const old=prior.get(p?.人物ID||n);
      diff("ally",n+" · 好感",old?.好感度,p?.好感度);
    }
    return rows;
  }
  function settlement(prev,next){
    const rows=changes(prev,next);
    if(!rows.length)return "";
    const line=r=>'<button type="button" data-turn-tab="'+r.tab+'"><span>'+esc(r.key)+'</span><b>'+esc(r.value)+'</b></button>';
    return '<section class="turn-receipt" aria-label="本回合变化"><h4>本回合变化</h4>'+rows.slice(0,5).map(line).join("")+
      (rows.length>5?'<details><summary>另有 '+(rows.length-5)+' 项</summary>'+rows.slice(5).map(line).join("")+'</details>':"")+'</section>';
  }
  function saveCard(c,current,allowDelete){
    const v=c.variables||{},pc=v.主角||{},bi=pc.基础信息||{},bs=pc.基础状态||{};
    const name=bi.姓名||c.userName||"旅人",place=ST.displayWorld(c);
    const portrait=window.ISERIA_VISUALS?.resolvePersonAvatar(name);
    const avatar=portrait&&!portrait.includes("/svg/")?portrait:(bi.性别==="女"?"assets/roles/adventurer.jpg":"assets/roles/adventurer_m.jpg");
    const messages=c.messages||[],last=messages.findLast(m=>m.role==="assistant");
    const raw=last?.battleReport?.摘要||last?.parsed?.sum||last?.parsed?.maintext||last?.content||"";
    const summary=ST.storyFormat(ST.stripThoughts?ST.stripThoughts(raw):raw).text
      .replace(/<(UpdateVariable|vars|enemy_data|game_data|Analysis)>[\s\S]*?<\/\1>/gi,"")
      .replace(/<[^>]*>|\*\*/g,"").replace(/\s+/g," ").trim();
    const info=[name,"Lv."+(bs.总等级??1),entries(bs.职业信息)[0],place.当前地点||place.当前位置||"未定区域"].filter(Boolean);
    const stamp=new Date(c.updatedAt||c.createdAt||Date.now()).toLocaleString("zh-CN",{hour12:false});
    return '<article class="journey-slot '+(current?'is-current':'')+'"><img alt="" loading="lazy" src="'+esc(avatar)+'"><div><h4>'+esc(c.name||name)+(current?' <span class="tag">当前</span>':'')+'</h4><strong>'+esc(info.join(" · "))+'</strong>'+
      '<p>'+esc(summary?summary.slice(0,110)+(summary.length>110?"…":""):c.contract?"已签约，等待生成第一幕":"尚未完成创角")+'</p><small>'+messages.length+' 楼　'+esc(stamp)+'</small></div>'+
      (current?'':'<div class="slot-buttons"><button class="btn btn-sm" data-sw-chat="'+esc(c.id)+'">读档</button>'+
      (allowDelete?'<button class="btn btn-sm" data-del-chat="'+esc(c.id)+'">删除</button>':'')+'</div>')+'</article>';
  }

  // A turn can move the six-floor window. Anchor to the visible floor, not document height.
  const scroll=$("story-scroll"),jump=$("story-latest"),menu=$("story-more");
  let paused=false,chatId=null,expectedTop=-1;
  const distance=()=>scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop;
  function hold(value){paused=value;jump.hidden=!value}
  function latest(){hold(false);scroll.scrollTop=scroll.scrollHeight;expectedTop=scroll.scrollTop}
  scroll.addEventListener("scroll",()=>{
    if(scroll.scrollTop===expectedTop)return;
    expectedTop=-1;
    hold(distance()>30);
  },{passive:true});
  jump.onclick=latest;
  // Keep the latest visible through column reflow, but never displace a reader browsing older text.
  if(window.ResizeObserver)new ResizeObserver(()=>{
    if(!paused && !$("story-scroll").querySelector(".evstage"))latest();
  }).observe(scroll);
  function anchor(id){
    if(id!==chatId){chatId=id;hold(false);$("toggle-edit").textContent="改写正文";$("story-pane").classList.remove("editing");$("toggle-edit").setAttribute("aria-pressed","false")}
    if(!paused)return null;
    const edge=scroll.getBoundingClientRect().top;
    const el=[...scroll.querySelectorAll("[data-story-floor]")].find(n=>n.getBoundingClientRect().bottom>edge);
    return {live:el?.id==="live-floor",top:scroll.scrollTop,floor:el?.dataset.storyFloor,offset:el?el.getBoundingClientRect().top-edge:0};
  }
  function restore(mark){
    if(!mark)return latest();
    const el=mark.live ? scroll.querySelector("#live-floor")||scroll.querySelector("[data-story-floor]:last-child") :
      mark.floor===undefined?null:scroll.querySelector('[data-story-floor="'+mark.floor+'"]');
    scroll.scrollTop=el?scroll.scrollTop+el.getBoundingClientRect().top-scroll.getBoundingClientRect().top-mark.offset:mark.top;
    expectedTop=scroll.scrollTop;
    hold(distance()>30);
  }
  scroll.addEventListener("click",e=>{
    const tab=e.target.closest("[data-turn-tab]")?.dataset.turnTab;
    if(!tab)return;
    window.VELLUM.openPane("status",true);
    document.querySelector('#cp-body [data-sbtab="'+tab+'"]')?.click();
  });
  $("toggle-edit").onclick=function(){
    const on=$("story-pane").classList.toggle("editing");
    this.setAttribute("aria-pressed",String(on));
    this.textContent=on?"退出改写模式":"改写正文";
  };
  document.addEventListener("click",e=>{
    if(!menu.contains(e.target)||e.target.closest("button"))menu.open=false;
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus()}
  });
  ST.journeyUI={settlement,saveCard,anchor,restore,latest};
})(window.ST);

(function(ST){
  const recent=new Map();
  ST.noteRequestSize=(id,messages)=>{
    if(!id)return;
    recent.set(id,messages.reduce((n,m)=>n+String(m.content??"").length,0));
    if(recent.size>100)recent.delete(recent.keys().next().value);
  };
  function activeText(preset){
    const config=preset?.settings||{},prompts=config.prompts||[];
    let order=config.prompt_order||[];
    if(order[0]?.order)order=[...order].sort((a,b)=>b.order.length-a.order.length)[0].order;
    const active=new Set(order.filter(o=>o.enabled!==false).map(o=>o.identifier));
    return prompts.filter(p=>!order.length||active.has(p.identifier)).map(p=>p.content||"").join("\n");
  }
  // 附件只提取指定提示文本，不加载扩展、工具或脚本。
  ST.catPrompt=function(data,style){
    const rows=data?.prompts;
    if(!Array.isArray(rows))throw Error("缺少 prompts 列表");
    const summon=rows.find(x=>x?.name?.includes("召唤术"))?.content;
    if(typeof summon!=="string"||!summon.includes("|小猫之神|"))throw Error("未找到小猫之神召唤术");
    const intro=summon.split(/\r?\n---/)[0].replace(/决定了喵[：:][^\n]*/g,"");
    const flavor=rows.find(x=>x?.name?.includes("nsfw风格|"+style))?.content;
    if(style&&!flavor)throw Error("缺少所选风格");
    return [intro,style?flavor.split(/\r?\n/).slice(1).join("\n"):"","以伊瑟利亚世界观主持游戏，正文保持角色口吻，遵循下方 Web 回合格式。"].filter(Boolean).join("\n");
  };

  ST.bindPresetReview=function(form,store,readProfile,refresh){
    const info=form.querySelector("#preset-info"),reset=form.querySelector("#restore-preset");
    const settings=store.state.settings,preset=store.activePreset(),builtin=ST.isBuiltinPreset ? ST.isBuiltinPreset(preset) : (preset?.builtinVersion==="5.5"||preset?.builtinVersion==="5.3"||preset?.builtinVersion==="5.2"||preset?.builtinVersion==="5.1");
    let review;
    if(builtin){
      const box=document.createElement("details");
      box.className="card";
      box.innerHTML='<summary>附加提示词 · 可选导入原版召唤术</summary>'+
        '<p>已内置改写版小猫之神。无需导入即可使用。若要额外叠加原文，先选风格，再读取 Meowssiah JSON。仅提取召唤术和所选文风，替换下方草稿。保存后文本会随剧情请求发送给模型。清空并保存即可停用。</p>'+
        '<select aria-label="导入风格"><option value="">仅召唤术</option><option>正常</option><option>更舒缓</option><option>色色！</option></select>'+
        '<input type="file" accept=".json" aria-label="读取小猫之神预设" style="max-width:100%">'+
        '<textarea name="extraPrompt" aria-label="附加提示词" rows="8" style="width:100%;box-sizing:border-box"></textarea><small role="status"></small>';
      review=document.createElement("details");
      review.id="builtin-review";
      review.className="card";
      review.innerHTML='<summary>小猫之神 × 伊瑟利亚 · 审查内置提示词</summary><p>随下方偏好实时更新，保存后生效。此处不含世界书、存档和玩家输入。</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.7;max-height:45vh;overflow:auto"></pre>';
      info.after(review,box);
      const area=box.querySelector("textarea"),status=box.querySelector("small");
      area.value=settings.presetProfile?.extraPrompt||"";
      box.querySelector("input").onchange=async e=>{
        const file=e.target.files[0];
        if(!file)return;
        e.target.value="";
        try{
          area.value=ST.catPrompt(JSON.parse(await file.text()),box.querySelector("select").value);
          status.textContent="已读取，核对后保存生效。";
          preview();
        }catch(err){status.textContent="读取失败，请检查预设文件和风格。"}
      };
    }
    function preview(){
      const profile=readProfile(),config={...settings,presetProfile:profile};
      const compiled=ST.webPreset(preset,config);
      const text=[activeText(compiled),builtin && compiled.turnReminder].filter(Boolean).join("\n");
      if(review)review.querySelector("pre").textContent="〔固定前缀〕\n"+activeText(compiled)+(compiled.turnReminder?"\n\n〔历史之后 · 回合提醒〕\n"+compiled.turnReminder:"");
      const notes=[];
      if(!builtin){
        notes.push("自定义预设只检查启用条目，显示宏展开前长度。");
        const lines=text.split("\n").map(s=>s.trim()).filter(s=>s.length>30);
        if(new Set(lines).size!==lines.length)notes.push("存在重复的长指令，请核对预设条目。");
        if(/第一人称/.test(text)&&/第三人称/.test(text))notes.push("同时出现第一、第三人称要求，请核对视角。");
      }
      if(/<content>/i.test(text))notes.push("检测到旧版 content 正文标签，网页优先识别 maintext。");
      if(!/<maintext>/i.test(text))notes.push("缺少 maintext 正文标记，可能无法流式显示。");
      if(!/<(?:选项栏|option)>/i.test(text))notes.push("没有找到行动栏格式，选项可能混入正文。");
      const prefs=ST.PRESET_PROFILE.narrativeOf(config);
      if(Number(prefs.output.minChars)>Number(prefs.output.maxChars))notes.push("最小篇幅超过最大篇幅。");
      if(builtin){
        const groups=ST.PRESET_PROFILE.singles;
        const choice=k=>groups.find(g=>g.key===k).items.find(i=>i.id===prefs.style[k])?.name;
        if(choice("mode")==="防抢话"&&prefs.toggles["8b522075-b167-496e-8aae-8801245b5f59"])notes.push("防抢话与主角内心独白可能冲突。建议关闭主角内心独白。");
        if(choice("view")==="第一人称"&&/第三人称/.test(text))notes.push("所选文风包含第三人称要求，与第一人称视角冲突。");
      }
      const last=recent.get(store.state.activeChatId);
      info.querySelector("strong").textContent="预设文本 "+text.length.toLocaleString()+" 字符";
      info.querySelector("span").textContent=last!=null?"本旅途上次正文请求 "+last.toLocaleString()+" 字符，含历史与世界书":"本页尚未发送这份存档的正文请求";
      info.querySelector("p").textContent=notes.join(" ")||"未发现正文格式、篇幅或角色控制冲突。";
      info.classList.toggle("has-warning",!!notes.length);
    }
    form.addEventListener("change",preview);
    form.addEventListener("input",preview);
    preview();
    reset.onclick=async()=>{
      const defaults=ST.PRESET_PROFILE.narrativeOf({});
      const builtinPreset=store.state.presets.find(p=>ST.isBuiltinPreset ? ST.isBuiltinPreset(p) : (p.builtinVersion==="5.5"||p.builtinVersion==="5.3"||p.builtinVersion==="5.2"||p.builtinVersion==="5.1"));
      if(!builtinPreset)return window.VELLUM.toast("没有内置预设","请检查 Web 预设 5.5 资源是否完整","warn");
      if(!confirm("恢复内置 Web 预设 5.5 的默认叙事偏好？自定义预设原件、接口和存档均会保留。"))return;
      reset.disabled=true;
      try{
        await store.updateSettings({activePresetId:builtinPreset.id,presetProfile:{singles:defaults.style,toggles:defaults.toggles,output:defaults.output},
          narrative:{...settings.narrative,output:defaults.output}});
        refresh();
      }catch{reset.disabled=false;window.VELLUM.toast("恢复失败","请检查本机存储","warn")}
    };
  };
})(window.ST);
