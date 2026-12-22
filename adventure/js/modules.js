(function(ST){
  ST.bindModuleEditor=function(form,preset,settings,readProfile,preview){
    const draft=form.moduleDraft=Object.assign({text:{},enabled:{},custom:[]},ST.clone(settings.presetProfile?.modules||{}));
    const root=document.createElement("section");
    root.className="pm";
    root.innerHTML=`
      <header><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M16 2 2 10l14 8 14-8zM2 16l14 8 14-8M2 22l14 8 14-8"/><path fill="currentColor" d="m16 7 4 3-4 3-4-3z"/></svg><div><b>提示词编排</b><span></span></div><button type="button" data-add>＋ 新建</button><button type="submit">保存预设</button></header>
      <div class="pm-grid">
        <div><div class="pm-find"><input type="search" placeholder="搜索名称或内容" aria-label="搜索提示词"><label><input type="checkbox"> 已启用</label></div>
        <div class="pm-list"></div></div>
        <div class="pm-edit">
          <div class="pm-title"><div><strong></strong><small></small></div><button type="button" data-expand aria-pressed="false">展开编辑</button></div>
          <textarea aria-label="编辑提示词" spellcheck="false"></textarea>
          <div class="pm-actions"><button type="button" data-first>置顶</button><button type="button" data-up>↑ 上移</button><button type="button" data-down>↓ 下移</button><button type="button" data-last>置底</button><button type="button" data-reset>还原本条</button><button type="button" data-del>删除</button></div>
        </div>
      </div>
      <details id="builtin-review" open><summary>实时预览<output></output></summary><pre></pre></details>
      <details><summary>回合末尾 · 引擎固定提醒</summary><pre></pre></details>
      <small>预览不含世界书、历史和本轮输入。单选组内启用新条目会关闭旧条目。保存后下轮生效。</small>`;
    const info=form.querySelector("#preset-info");
    info.before(root);
    const $=s=>root.querySelector(s),list=$(".pm-list"),area=$("textarea"),search=$("input"),only=$("label input");
    $("details:last-of-type pre").textContent=ST.turnClosingText();
    let rows=[],id,dirty=false,focusId,dragId;
    const current=()=>rows.find(r=>r.id===id);
    const change=()=>{dirty=true;preview()};
    const title=r=>r.group==="自定义"?r.name:r.name.replace(/^[^a-zA-Z0-9一-龥]+/u,"").replace(/（常驻.*?）/g,"");
    $("[data-expand]").onclick=e=>{
      const open=root.classList.toggle("wide");
      e.currentTarget.textContent=open?"返回列表":"展开编辑";
      e.currentTarget.setAttribute("aria-pressed",String(open));
    };
    search.onkeydown=e=>{if(e.key==="Enter")e.preventDefault()};
    function select(row){
      id=row.id;
      $("strong").textContent=title(row);
      area.value=row.text;
      $("[data-del]").hidden=!id.startsWith("local-");
      render();
    }
    function render(){
      const row=current(),i=rows.indexOf(row);
      root.classList.toggle("dirty",dirty);
      $("header span").textContent=rows.filter(r=>r.enabled).length+" / "+rows.length+" 启用"+(dirty?" · 未保存":"");
      $(".pm-edit small").textContent=row.group+" · "+(row.enabled?"启用":"停用")+" · "+row.text.length+" 字符";
      $("[data-first]").disabled=$("[data-up]").disabled=i===0;
      $("[data-last]").disabled=$("[data-down]").disabled=i===rows.length-1;
      const q=search.value.trim().toLowerCase(),top=list.scrollTop;
      list.replaceChildren();
      rows.forEach((r,n)=>{
        if((only.checked&&!r.enabled)||!(r.group+r.name+r.text).toLowerCase().includes(q))return;
        const line=document.createElement("div");
        line.className="pm-row"+(id===r.id?" chosen":"");
        const check=document.createElement("input"),btn=document.createElement("button");
        check.type="checkbox";check.checked=r.enabled;check.setAttribute("aria-label","启用 "+r.name);
        check.oninput=e=>{
          e.stopPropagation();
          if(r.kind==="fixed")draft.enabled[r.id]=check.checked;
          else if(r.kind.startsWith("single_"))form.elements[r.kind].value=check.checked?r.id:"off";
          else form.elements[r.kind].checked=check.checked;
          focusId=r.id;
          change();
        };
        btn.type="button";
        btn.setAttribute("aria-pressed",String(id===r.id));
        const index=document.createElement("i"),name=document.createElement("span");
        index.textContent=String(n+1).padStart(2,"0");
        name.textContent=title(r)+(r.text!==r.original?" •":"");
        btn.append(index,name);
        btn.title=r.name+" · 拖动排序";btn.onclick=()=>{select(r);if(!matchMedia("(pointer: coarse)").matches)area.focus({preventScroll:true})};
        btn.draggable=true;
        btn.ondragstart=e=>{
          dragId=r.id;
          e.dataTransfer.setData("text/plain",r.name);
          e.dataTransfer.effectAllowed="move";
        };
        btn.ondragend=()=>{dragId=null};
        line.ondragover=e=>{
          if(!dragId)return;
          e.preventDefault();
          line.classList.add("target");
        };
        line.ondragleave=()=>line.classList.remove("target");
        line.ondrop=e=>{
          if(!dragId)return;
          e.preventDefault();
          const from=rows.findIndex(item=>item.id===dragId);
          dragId=null;
          select(rows[from]);
          move(n-from);
        };
        line.append(check,btn);list.append(line);
        if(focusId===r.id)check.focus({preventScroll:true});
      });
      focusId=null;
      if(!list.childElementCount)list.textContent="没有匹配条目";
      list.scrollTop=top;
    }
    function move(step){
      const order=rows.map(r=>r.id),i=order.indexOf(id);
      order.splice(i,1);order.splice(i+step,0,id);
      draft.order=order;change();
      $(".chosen")?.scrollIntoView({block:"nearest"});
    }
    $("[data-first]").onclick=()=>move(-rows.indexOf(current()));
    $("[data-last]").onclick=()=>move(rows.length-1-rows.indexOf(current()));
    $("[data-up]").onclick=()=>move(-1);
    $("[data-down]").onclick=()=>move(1);
    $("[data-reset]").onclick=()=>{delete draft.text[id];area.value=current().original;change()};
    $("[data-add]").onclick=()=>{
      const name=prompt("新提示词名称")?.trim();
      if(!name)return;
      id="local-"+ST.uuid();
      draft.custom.push({id,name});area.value="";search.value="";only.checked=false;
      change();select(current());list.scrollTop=list.scrollHeight;area.focus();
    };
    $("[data-del]").onclick=()=>{
      if(!confirm("从草稿移除这条自建提示词？"))return;
      draft.custom=draft.custom.filter(r=>r.id!==id);
      delete draft.text[id];delete draft.enabled[id];
      draft.order=rows.map(r=>r.id).filter(k=>k!==id);
      id=null;change();
    };
    search.oninput=only.oninput=()=>{list.scrollTop=0};
    area.oninput=()=>{draft.text[id]=area.value};
    form.addEventListener("input",e=>{if(e.target!==search&&e.target!==only)dirty=true});
    return text=>{
      rows=ST.promptModules(preset,{...settings,presetProfile:readProfile()});
      if(!current())select(rows[0]);else render();
      $("output").textContent=text.length.toLocaleString()+" 字符";
      $("#builtin-review pre").textContent=text||"没有启用的提示词";
    };
  };
})(window.ST);
