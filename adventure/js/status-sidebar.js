/* ============================================================
   伊瑟利亚大陆 · 原生适配右侧栏的完整 3.9 状态栏（status-sidebar.js）
   100% 保留原版 3.9 状态栏核心 10 个页签与互动能力：
   - 修改模式（原地修改生命/属性/货币/好感/物品/任务/家族/产业）
   - 全量变量树弹窗查看/编辑与写回
   - 10 大页签：状态 / 能力 / 任务 / 见闻 / 同伴 / 超凡 / 成长 / 追踪 / 家族 / 产业
   专为右侧 35%~47% 窄宽羊皮纸卷面重排布局，无嵌套 iframe 框与冗余留白，无现代 Emoji。
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var TABS = [
    { k: "status",    l: "状态", ico: "assets/codex/svg/nav/02-helm.svg" },
    { k: "ability",   l: "能力", ico: "assets/codex/svg/nav/03-bag.svg" },
    { k: "divine", l: "神术", ico: "assets/codex/svg/nav/07-sun.svg" },
    { k: "quest",     l: "任务", ico: "assets/codex/svg/nav/09-scroll.svg" },
    { k: "news",      l: "见闻", ico: "assets/codex/svg/nav/36-orb.svg" },
    { k: "ally",      l: "同伴", ico: "assets/codex/svg/nav/05-person.svg" },
    { k: "transcend", l: "超凡", ico: "assets/codex/svg/nav/06-wing.svg" },
    { k: "growth",    l: "成长", ico: "assets/codex/svg/nav/22-hammer.svg" },
    { k: "ledger",    l: "追踪", ico: "assets/codex/svg/nav/16-book.svg" },
    { k: "family",    l: "家族", ico: "assets/codex/svg/nav/18-house.svg" },
    { k: "industry",  l: "产业", ico: "assets/codex/svg/nav/17-hammer.svg" }
  ];

  var sbState = {
    tab: "status",
    editMode: false,
    bagSearch: "",
    lastMount: null
  };

  function getStore() { return window.ST && window.ST.store; }
  function toast(t, m, tp) {
    if (window.VELLUM && window.VELLUM.toast) window.VELLUM.toast(t, m, tp);
  }

  function cleanKeys(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
    return Object.keys(obj).filter(function (k) { return k && k.charAt(0) !== "_" && k.charAt(0) !== "$"; });
  }

  function ensureTree(v) {
    v = v || {};
    v.世界 = v.世界 || {};
    v.世界.世界见闻 = v.世界.世界见闻 || { 世界概况: "", 动态新闻: {} };
    v.世界.四传奇羁绊 = v.世界.四传奇羁绊 || {};
    v.世界.四传奇觉醒 = v.世界.四传奇觉醒 || {};
    v.世界.追踪记录 = v.世界.追踪记录 || {};
    v.主角 = v.主角 || {};
    v.主角.基础信息 = v.主角.基础信息 || {};
    v.主角.基础属性 = v.主角.基础属性 || { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10, 未分配点数: 0 };
    v.主角.基础状态 = v.主角.基础状态 || {};
    v.主角.基础状态.HP = v.主角.基础状态.HP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.MP = v.主角.基础状态.MP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.SP = v.主角.基础状态.SP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.信仰之池 = v.主角.基础状态.信仰之池 || { 当前: 0, 最大: 0 };
    v.主角.基础状态.经验值 = v.主角.基础状态.经验值 || { 当前: 0, 升级所需: 200 };
    v.主角.基础状态.自身状态 = v.主角.基础状态.自身状态 || {};
    v.主角.基础状态.职业信息 = v.主角.基础状态.职业信息 || {};
    v.主角.资产与能力 = v.主角.资产与能力 || {};
    v.主角.资产与能力.装备栏 = v.主角.资产与能力.装备栏 || {};
    v.主角.资产与能力.物品栏 = v.主角.资产与能力.物品栏 || {};
    v.主角.资产与能力.角色技能 = v.主角.资产与能力.角色技能 || {};
    v.主角.资产与能力.魔法栏 = v.主角.资产与能力.魔法栏 || {};
    v.主角.资产与能力.神术栏 = v.主角.资产与能力.神术栏 || {};
    v.主角.资产与能力.加护 = v.主角.资产与能力.加护 || {};
    v.主角.资产与能力.权能 = v.主角.资产与能力.权能 || {};
    v.主角.资产与能力.奥义 = v.主角.资产与能力.奥义 || {};
    v.主角.任务 = v.主角.任务 || {};
    v.英灵 = v.英灵 || { 名称: "", 残响之力: 0, 状态: "沉睡" };
    v.家族 = v.家族 || { 谱系说明: "", 公账: 0, 成员: {} };
    v.产业 = v.产业 || {};
    v.同伴 = v.同伴 || {};
    v.主要NPC = v.主要NPC || {};
    v.$flags = v.$flags || {};
    v.$flags.紧张度 = v.$flags.紧张度 || { 当前值: 35, 等级: "暗流期" };
    return v;
  }

  async function mutateVars(mutator, okMsg) {
    var store = getStore();
    if (!store) return;
    var chat = store.activeChat();
    if (!chat) return;
    var next = ensureTree(window.ST.clone(chat.variables || window.ST.initialStatData()));
    mutator(next);
    await store.setChatVariables(next, chat);
    if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
    if (window.VELLUM && window.VELLUM.syncHeader) window.VELLUM.syncHeader();
    if (okMsg) toast("状态栏已同步", okMsg, "success");
    if (sbState.lastMount && document.body.contains(sbState.lastMount)) {
      render(sbState.lastMount);
    }
  }

  function openRawVarsModal() {
    var store = getStore();
    var chat = store && store.activeChat();
    if (!chat || !window.VELLUM) return;
    var vars = ensureTree(window.ST.clone(chat.variables || {}));
    var html =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-size:12px;color:var(--ink-2);">完整 MVU 变量树（stat_data）—— 校验格式后可直接写回当前旅途</span>' +
        '<button class="btn btn-sm btn-wax" id="sb-raw-save" type="button">校验并写回</button>' +
      '</div>' +
      '<textarea id="sb-raw-json" rows="20" style="width:100%;font-family:var(--mono);font-size:11.5px;line-height:1.5;padding:10px;border-radius:8px;border:1px solid var(--line-strong);background:#fffdf8;">' +
        esc(JSON.stringify(vars, null, 2)) +
      '</textarea>';
    var m = window.VELLUM.openModal("全量变量树检视与编辑", html);
    if (!m) return;
    m.body.querySelector("#sb-raw-save").addEventListener("click", async function () {
      try {
        var parsed = JSON.parse(m.body.querySelector("#sb-raw-json").value);
        await store.setChatVariables(parsed, chat);
        if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
        if (window.VELLUM.syncHeader) window.VELLUM.syncHeader();
        window.VELLUM.closeModal();
        toast("变量树已更新", "整棵存档状态已同步。", "success");
        if (sbState.lastMount && document.body.contains(sbState.lastMount)) render(sbState.lastMount);
      } catch (e) {
        toast("JSON 解析失败", e.message, "danger");
      }
    });
  }

  const axes=['力量','敏捷','体质','智力','感知','魅力'];
  const tips=['搬动重物、破门和攀爬','闪避、潜行和保持平衡','耐力、抗毒和抵御寒冷','辨识魔法、推理和回忆知识','察觉异常和辨认踪迹','说服、交涉和威吓'];
  const fmt=n=>n>0?'+'+n:String(n);
  const number=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
  const progress=(a,b)=>Math.min(100,Math.max(0,b>0?a/b*100:0));
  const icons={
    hp:'M12 21C9 18 2 13 2 7.8A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 2.8C22 13 15 18 12 21Z',
    mp:'M12 1C10 6 4 10 4 14a8 8 0 0 0 16 0C20 10 14 6 12 1ZM8 13q0 5 5 6-7 1-5-6Z',
    sp:'M1 21q3-5 6-6C4 8 15 5 22 2c-1 12-3 17-13 15l8-10C9 15 6 14 1 21Z',
    fp:'M12 0l2 7 6-3-3 6 7 2-7 2 3 6-6-3-2 7-2-7-6 3 3-6-7-2 7-2-3-6 6 3ZM12 8l-3 4 3 4 3-4Z',
    def:'M12 1L3 4v7q1 7 9 12 8-5 9-12V4ZM12 4v15q6-4 6-9V6Z',
    down:'M4 8l8 8 8-8-2-2-6 6-6-6Z',
    check:'M2 12l7 7 13-14-2-2L9 15l-5-5Z'
  };
  function glyph(key){
    return `<svg class="sf-symbol" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${icons[key]}"/></svg>`;
  }
  function gauges(pc,pool){
    const b=pc.基础状态,items=[['hp','生命',b.HP],['mp','魔力',b.MP],['sp','体力',b.SP]];
    if(pool.最大>0)items.push(['fp','信仰之池',pool]);
    const rows=items.map(([key,label,p])=>{
      const cur=number(p.当前),max=number(p.最大),pct=progress(cur,max);
      return `<div class="sf-gauge ${key} ${max<=0?'off':''}">
        <div>${glyph(key)}<b>${label}</b>${key==='hp'&&max>0&&pct<=30?'<strong>危急</strong>':''}
        <span><em>${cur}</em> / ${max}</span></div>
        <i><i style="width:${pct}%"></i></i>
        ${sbState.editMode?`<div class="sf-tweak">${['dec','inc','full'].map((op,i)=>`<button class="micro-btn" type="button" data-pool-op="${op}" data-pool="${key}">${['−5','+5','回满'][i]}</button>`).join('')}</div>`:''}
      </div>`;
    }).join('');
    const conditions=b.自身状态,keys=cleanKeys(conditions);
    const list=keys.map(k=>{
      const d=conditions[k],desc=d&&typeof d==='object'?(d.效果||d.说明||JSON.stringify(d)):d;
      return `<div><b>${esc(k)}</b>${desc?' · '+esc(desc):''}${sbState.editMode?`<button type="button" class="micro-btn" data-del-cond="${esc(k)}">移除</button>`:''}</div>`;
    }).join('');
    const edit=sbState.editMode?'<button type="button" class="micro-btn" id="sb-add-cond">添加状态</button>':'';
    return `<section aria-label="资源与状态" class="sf-vitals"><div class="sf-pools count${items.length}">${rows}</div>
      ${list?`<div class="sf-effects">${list}${edit}</div>`:edit}</section>`;
  }

  function attributes(pc){
    const attrs=pc.基础属性,free=number(attrs.未分配点数);
    const values=axes.map(k=>number(attrs[k],10));
    const peak=values.indexOf(Math.max(...values));
    const scale=Math.max(20,...values);
    const point=(i,r)=>[104+Math.sin(i*Math.PI/3)*r,86-Math.cos(i*Math.PI/3)*r].map(n=>+n.toFixed(2));
    const polygon=arr=>arr.map((r,i)=>point(i,r).join(',')).join(' ');
    const pts=values.map(v=>Math.max(0,v/scale)*59);
    const chart=`<svg viewBox="0 0 208 172" id="sf-graph" class="sf-radar" aria-hidden="true">
      <g fill="none" stroke="#a387544d">
       ${[1,.75,.5,.25].map((r,i)=>`<polygon fill="${i%2?'#c5984010':'#fff9ee42'}" points="${polygon(axes.map(()=>59*r))}"/>`).join('')}
       ${axes.map((_,i)=>`<path d="M104 86 L${point(i,59).join(' ')}"/>`).join('')}
      </g>
      <polygon points="${polygon(pts)}" fill="#3573613b" stroke="#286653" stroke-width="1.8"/>
      ${axes.map((k,i)=>{
        const [x,y]=point(i,pts[i]),[tx,ty]=point(i,i%3?86:74);
        return `<g data-axis="${i}"><circle cx="${x}" cy="${y}" r="3.3" fill="#2a6150" stroke="#fff8e6" stroke-width="1.2"/><text x="${tx}" y="${ty+5}" text-anchor="middle">${k}</text></g>`;
      }).join('')}</svg>`;
    const buttons=axes.map((name,i)=>{
      const mod=window.ST.RULES.abilityMod(values[i]);
      return `<button type="button" data-stat="${i}" aria-pressed="${i===peak}" aria-label="${name} ${values[i]}，基础修正 ${fmt(mod)}"><span>${name}</span><b>${values[i]}</b><small>${fmt(mod)}</small></button>`;
    }).join('');
    const stable=!cleanKeys(pc.基础状态.自身状态).length;
    return `<section class="sf-attributes"><div class="sf-heading"><h3>六维属性</h3>
      ${stable?`<span class="sf-fine">${glyph('check')}无异常</span>`:''}
      <button type="button" class="sf-graph-btn" aria-expanded="false" aria-controls="sf-graph">雷达图${glyph('down')}</button><button class="sf-grow" type="button" data-sf-go="growth">${free>0&&!sbState.editMode?'分配 '+free+' 点':'查看成长'} <span>›</span></button></div>
      <div class="sf-stats">${chart}<div class="sf-stats-side"><div class="sf-rows">${buttons}</div>
      <p aria-live="polite" class="sf-guide"></p></div></div></section>`;
  }

  function profile(pc,avatar){
    const bi=pc.基础信息,bs=pc.基础状态,ac=pc.资产与能力,exp=bs.经验值;
    const jobs=cleanKeys(bs.职业信息);
    const lv=bs.总等级??bs.等级??bs.职业信息[jobs[0]]?.等级??1;
    const title=jobs.join(' / ')||bi.职业||'暂无职业';
    const details=[bi.种族==='未知种族'?'血脉未明':bi.种族,bi.性别,bi.年龄?bi.年龄+'岁':'',bi.等阶||pc.等阶||'普通','公会 '+(bs.冒险者等级||'F')+' 级'].filter(Boolean);
    const cur=number(exp.当前),max=number(exp.升级所需,200);
    return `<header class="sf-hero">
      <div class="sf-avatar"><img alt="" src="${esc(avatar)}"><b>Lv. ${esc(lv)}</b></div>
      <div class="sf-name"><h2>${esc(bi.姓名||'未命名旅人')} <small>${esc(title)}</small></h2>
      <p>${esc(details.join(' · '))}</p>
      <div class="sf-armor"><span>${glyph('def')} 防御 <b>${esc(pc.防御值??bs.防御值??10)}</b></span>
      <span><img alt="" src="assets/codex/svg/resources/01-coin.svg">${esc(ac.货币??0)}${sbState.editMode?'<button class="micro-btn" id="sb-gold-plus" type="button">+10</button>':''}</span></div></div>
      <details class="sf-tools"><summary aria-label="角色工具" title="角色工具"><svg width="22" height="8" viewBox="0 0 22 8" fill="currentColor" aria-hidden="true"><circle cx="3" cy="4" r="2"/><circle cx="11" cy="4" r="2"/><circle cx="19" cy="4" r="2"/></svg></summary><div class="sf-popup"><button type="button" id="sb-toggle-edit">${sbState.editMode?'退出修改':'修改模式'}</button><button type="button" id="sb-open-raw">全量变量树</button></div></details>
      <button type="button" class="sf-exp" data-sf-go="growth" title="查看成长"><span>历练</span><i><i style="width:${progress(cur,max)}%"></i></i><b>${cur} / ${max}</b></button>
    </header>`;
  }
  function navigation(){
    const keys=['status','ability','divine','quest','ally'];
    const other=TABS.filter(t=>!keys.includes(t.k));
    const active=other.find(t=>t.k===sbState.tab);
    const item=t=>`<button class="sf-tab ${t.k===sbState.tab?'btn-wax':''}" type="button" data-sbtab="${t.k}" aria-pressed="${t.k===sbState.tab}"><img src="${esc(t.ico)}" alt="">${t.l}</button>`;
    return `<nav class="sf-nav" aria-label="旅人档案">${keys.map(k=>item(TABS.find(t=>t.k===k))).join('')}<details class="sf-more ${active?'sf-selected':''}"><summary>${active?active.l:'更多'}${glyph('down')}</summary><div class="sf-popup">${other.map(item).join('')}</div></details></nav>`;
  }
  function equipSlotBadge(name, slotOrCat, rank) {
    var V = window.ISERIA_VISUALS;
    var ico = V ? V.resolveGearOrItemIcon(name, slotOrCat) : "assets/codex/svg/gear/01-sword.svg";
    var frm = V ? V.resolveRarityFrame(rank || "普通") : "assets/codex/svg/rarity/tier-1.svg";
    return (
      '<span class="codex-icon-slot" title="' + esc(rank || "普通") + '">' +
        '<img class="slot-ico" src="' + esc(ico) + '" alt="" />' +
        '<img class="slot-frame" src="' + esc(frm) + '" alt="" />' +
      '</span>'
    );
  }

  function renderSkillListCard(title, obj, emptyText) {
    const keys = cleanKeys(obj), V = window.ISERIA_VISUALS;
    const rows = keys.map(name => {
      const val=obj[name], icon=V ? V.resolveSkillIcon(name) : "assets/codex/svg/skills/sun-orb.svg";
      const fields=typeof val==="object" && val!==null ? Object.entries(val).filter(([k])=>!k.startsWith("_")) : [["描述",val]];
      const words=v=>esc(typeof v==="object"?JSON.stringify(v):v);
      const meta=[], description=[];
      for(const [key,v] of fields){
        if(key==="描述" || key==="说明") description.push('<p>'+words(v)+'</p>');
        else if(key==="等级") meta.push('<span>Lv. '+words(v)+'</span>');
        else if(key==="类型") meta.push('<span>'+words(v)+'</span>');
        else if(/^消耗(SP|MP|HP|信仰|信仰之池)$/.test(key)) meta.push('<span class="sf-cost">消耗 '+words(v)+' '+esc(key.slice(2))+'</span>');
        else description.push('<p><b>'+esc(key)+'：</b>'+words(v)+'</p>');
      }
      return '<div class="sf-art-row"><img src="'+esc(icon)+'" alt=""><div><div class="sf-art-title"><strong>'+esc(name)+'</strong>'+meta.join("")+'</div>'+description.join("")+'</div></div>';
    });
    return '<div class="card sf-read sf-skill-list" tabindex="-1"><div class="card-head"><span class="card-title">'+esc(title)+'</span><span class="tag">'+keys.length+'</span></div>'+
      (rows.join("")||'<p class="sf-empty">'+esc(emptyText||"暂无记录")+'</p>')+'</div>';
  }

  function barRow(label, cur, max, color, key) {
    var c = Number(cur) || 0, m = Number(max) || 0;
    var pct = m > 0 ? Math.max(0, Math.min(100, Math.round((c / m) * 100))) : 0;
    return (
      '<div style="display:flex;flex-direction:column;gap:3px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
          '<b style="color:var(--ink-1);">' + esc(label) + '</b>' +
          '<div style="display:flex;align-items:center;gap:5px;">' +
            (sbState.editMode && key
              ? '<button class="micro-btn" data-pool-op="dec" data-pool="' + key + '" type="button">-5</button>' +
                '<button class="micro-btn" data-pool-op="inc" data-pool="' + key + '" type="button">+5</button>' +
                '<button class="micro-btn" data-pool-op="full" data-pool="' + key + '" type="button">满</button>'
              : '') +
            '<span style="font-family:var(--mono);color:var(--ink-0);">' + c + ' / ' + m + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="height:6px;border-radius:99px;background:var(--vellum-2);border:1px solid var(--line);overflow:hidden;">' +
          '<div style="height:100%;width:' + pct + '%;background:' + color + ';transition:width 0.25s;"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderKVCard(title, obj, emptyText) {
    var keys = cleanKeys(obj);
    return (
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + keys.length + '</span></div>' +
        (!keys.length
          ? '<div style="font-size:12px;color:var(--ink-3);">' + esc(emptyText || "暂无记录") + '</div>'
          : '<div style="display:flex;flex-direction:column;gap:6px;">' +
              keys.map(function (k) {
                var val = obj[k];
                var body = typeof val === "object" && val !== null
                  ? Object.keys(val).filter(function (sk) { return sk.charAt(0) !== "_"; }).map(function (sk) {
                      return '<span style="margin-right:8px;"><b>' + esc(sk) + '：</b>' + esc(typeof val[sk] === "object" ? JSON.stringify(val[sk]) : val[sk]) + '</span>';
                    }).join("")
                  : esc(val);
                return '<div style="padding:7px 10px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;">' +
                  '<div style="font-weight:700;color:var(--wax);margin-bottom:2px;">' + esc(k) + '</div>' +
                  '<div style="color:var(--ink-1);line-height:1.6;">' + body + '</div>' +
                '</div>';
              }).join("") +
            '</div>') +
      '</div>'
    );
  }

  function illustratedTrait(plate,label,title,description){
    return '<article class="sb-trait"><img alt="" src="assets/codex/plates/lore'+plate+'.webp"><div><small>'+label+'</small><b>'+esc(title)+'</b><p>'+esc(description)+'</p></div></article>';
  }

  // 只读世界书中的术式库字面量，不执行模板，也不把图鉴条目写进已习得列表。
  function schoolOf(faith){
    const state=getStore().state, ids=new Set(state.settings.activeLorebookIds||[]);
    for(const book of state.lorebooks||[]){
      if(!ids.has(book.id))continue;
      const entry=book.entries.find(e=>!e.disable && e.enabled!==false && (e.comment||e.name||"").includes("信仰神术控制器"));
      const literal=entry?.content?.match(/_faLib\s*=\s*("(?:[^"\\]|\\.)*")/);
      if(!literal)continue;
      let text;
      try{text=JSON.parse(literal[1])}catch{continue}
      for(const part of text.split(/\n(?=【)/)){
        const god=part.match(/^【([^】]+)】/)?.[1];
        if(!god || !(god===faith || god.split("·").at(-1)===faith))continue;
        return [...part.matchAll(/^    ([^:\n：]+)[:：]\s*(.+)$/gm)].map(m=>[m[1].trim(),m[2].split("；上限")[0]]);
      }
    }
    return [];
  }

  function renderDivine(pc){
    const pool=window.ST.faithPool(pc),faith=String(pc.基础信息.信仰||"无信仰").trim();
    const known=pc.资产与能力.神术栏,names=cleanKeys(known);
    const school=schoolOf(faith),more=school.filter(([name])=>!names.includes(name));
    const cast=(title,action,disabled=false)=>'<button type="button" class="btn btn-sm" data-prayer="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+title+'</button>';
    const spell=(name,desc,control)=>'<article><div><b>'+esc(name)+'</b><p>'+esc(desc)+'</p></div>'+control+'</article>';
    const hint=!pool.最大?'信仰池尚未开启。神术系职业可通过授职获得信仰池。':'祈祷恢复 1d4 + 感知修正，短休恢复三成，长休回满。';
    return '<section class="sb-faith"><header><small>神术与信仰之池</small><h3>'+esc(faith)+'</h3>'+
      '<div>信仰之池 <b>'+pool.当前+' / '+pool.最大+'</b></div><progress value="'+pool.当前+'" max="'+(pool.最大||1)+'"></progress></header>'+
      '<article><div><b>静心祈祷</b><p>'+hint+'</p></div>'+
      (pool.最大?cast(pool.当前>=pool.最大?'已满':'祈祷','我停下来静心祈祷，请求恢复信仰之池。',pool.当前>=pool.最大):cast('问询','我向附近的神职人员打听神术授职与信仰之池的开启条件。'))+'</article>'+
      '<h4>已掌握的神术 · '+names.length+'</h4>'+
      (names.map(name=>{
        const s=known[name]||{},cost=window.ST.spellCost(s,s.等级||1),passive=s.被动===true||s.类型==="被动";
        return spell(name+(passive?' · 被动':' · 信仰 '+cost),s.描述||s.效果||(typeof s==='string'?s:'')||school.find(x=>x[0]===name)?.[1]||'暂无术式描述',
          passive?'':cast(pool.当前<cost?'信仰不足':'施术','我尝试施展神术「'+name+'」，目标是',pool.当前<cost));
      }).join("")||'<p>尚未掌握神术。可向神殿导师求教。</p>')+
      (more.length?'<h4>本神系可研习 · '+more.length+'</h4>'+more.map(([n,d])=>spell(n,d,cast("求教","我想向"+faith+"的神官请教神术「"+n+"」的研习条件。"))).join(""):'')+
      '<p>点击操作会填入行动栏。补充目标并发送后，由剧情回合结算。</p></section>';
  }

  function renderTabBody(vars) {
    var pc = vars.主角, bi = pc.基础信息, bs = pc.基础状态, ac = pc.资产与能力, wd = vars.世界;

    if (sbState.tab === "status") {
      var circuit = bi.魔力回路 || {};
      var qual = bi.资质 || {};
      var vis = window.ISERIA_VISUALS;
      var faith = vis ? vis.resolveFaith(bi.信仰 || "") : null;
      var raceName = bi.种族 && bi.种族 !== "未知种族" ? bi.种族 : "";
      var raceVis = raceName && vis ? vis.resolveRaceVisual(raceName) : null;
      var raceBadge = (raceVis && raceVis.crest) || (vis ? vis.resolveBadge(bi.种族 || bi.所属势力 || "") : "");
      return (
        attributes(pc) +
        '<div class="sf-origin"><div class="sf-heading"><h3>血脉与天赋</h3></div></div>' +
        '<div class="grid-2 sf-plates">' +
          '<div class="faith-shrine-card" style="min-height:132px;">' +
            '<img class="fs-bg" src="' + esc(raceVis?.portrait || "assets/scenes/云中秘境.webp") + '" alt="" />'  +
            '<div class="fs-grad"></div>' +
            '<div class="fs-body">' +
              (raceBadge ? '<img class="fs-crest" src="' + esc(raceBadge) + '" alt="" />' : '') +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:10px;color:rgba(251,246,234,0.82);letter-spacing:0.06em;">种族与血脉</div>' +
                '<div style="font-family:var(--serif);font-size:15px;font-weight:700;color:#fbf6ea;">' + esc(raceName || "血脉未明") + '</div>' +
                '<div style="font-size:11px;color:rgba(251,246,234,0.85);line-height:1.45;">' + esc(raceName ? bi.种族修正 || "暂无种族修正记录" : "此存档未记录种族") + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="faith-shrine-card" style="min-height:132px;">' +
            (faith ? '<img class="fs-bg" src="' + esc(faith.portrait) + '" alt="' + esc(faith.name) + '" />' : '<img class="fs-bg" src="assets/scenes/圣光之初.webp" style="opacity:0.45;filter:grayscale(0.35);" alt="" />') +
            '<div class="fs-grad"></div>' +
            '<div class="fs-body">' +
              (faith ? '<img class="fs-crest" src="' + esc(faith.crest) + '" alt="" />' : '<img class="fs-crest" src="assets/codex/svg/nav/07-sun.svg" style="opacity:0.65;" alt="" />') +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:10px;color:rgba(251,246,234,0.82);letter-spacing:0.06em;">神明信仰圣龛</div>' +
                '<div style="font-family:var(--serif);font-size:15px;font-weight:700;color:#fff0c4;">' + esc(bi.信仰 || "无神明信仰") + '</div>' +
                '<div style="font-size:11px;color:rgba(251,246,234,0.85);line-height:1.45;">' + esc(bi.信仰简述 || (bi.信仰 ? "与所敬神明保有灵性感应。" : "未向任何神座献上誓约。")) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          illustratedTrait(0,"魔力回路",typeof circuit==="string"?circuit:circuit.品阶||"无回路",circuit.描述||"尚未测定魔力回路。") +
          illustratedTrait(2,"天赋资质",typeof qual==="string"?qual:qual.等级||"平庸",qual.描述||("经验获取效率 "+(qual.经验获取效率??100)+"%")) +
        '</div>'
      );
    }

    if (sbState.tab === "divine") return renderDivine(pc);
    if (sbState.tab === "ability") {
      var slots = (window.ISERIA && window.ISERIA.EQUIP_SLOTS) || ["主手", "副手", "头部", "颈部", "躯干", "手部", "足部", "腰部", "戒指"];
      var eqs = ac.装备栏 || {};
      var inv = ac.物品栏 || {};
      var bagKeys = cleanKeys(inv).filter(function (nm) {
        if (!sbState.bagSearch.trim()) return true;
        return nm.toLowerCase().indexOf(sbState.bagSearch.trim().toLowerCase()) >= 0;
      });
      return (
        '<div class="card sf-read sf-equipment">' +
          '<div class="card-head"><span class="card-title">九槽装备栏</span><span class="tag">' + cleanKeys(eqs).length + ' 已着装</span><button type="button" class="sf-to-skills">技能 '+glyph('down')+'</button></div>' +
          '<div class="sf-equipment-grid">' +
            slots.map(function (sl) {
              var it = eqs[sl];
              var nm = typeof it === "object" && it ? (it.物品名 || it.名称 || "") : (it || "");
              var rnk = (typeof it === "object" && it && it.品阶) || (nm ? "优良" : "粗制");
              return '<div class="sf-slot' + (nm ? '' : ' sf-vacant') + '">' +
                equipSlotBadge(nm || sl, sl, rnk) +
                '<div class="sf-slot-text"><span>'+esc(sl)+'</span><b>'+esc(nm || '空')+'</b></div>' +
                (nm ? '<button class="micro-btn" aria-label="卸下'+esc(nm)+'" data-unequip="' + esc(sl) + '" type="button">卸下</button>' : '') +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card sf-read sf-items">' +
          '<div class="card-head"><span class="card-title">行囊物品 (' + cleanKeys(inv).length + ')</span>' +
            '<div class="sf-bag-tools">' +
              '<input id="sb-bag-q" value="' + esc(sbState.bagSearch) + '" aria-label="搜索物品" placeholder="搜物品…" style="padding:3px 7px;border:1px solid var(--line-strong);border-radius:5px;background:#fffdf8;font-size:14px;width:122px;min-height:38px;" />' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-add-item-btn" type="button">+ 发放</button>' : '') +
            '</div>' +
          '</div>' +
          (!bagKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">行囊为空。</div>'
            : bagKeys.map(function (nm) {
                var it = inv[nm] || {};
                var qty = typeof it === "object" ? (Number(it.数量) || 1) : 1;
                var slot = (it && it.装备位 && it.装备位 !== "无") ? it.装备位 : "";
                return '<div class="bag-edit-row">' +
                  equipSlotBadge(nm, (it && (it.装备位 || it.物品大类)) || nm, (it && it.品阶) || "普通") +
                  '<div style="min-width:0;flex:1;"><strong>' + esc(nm) + '</strong> <span class="tag">' + esc((it && it.品阶) || "普通") + '</span> ×' + qty +
                    '<div class="sf-item-note">' + esc((it && (it.其它说明 || it.描述)) || "") + '</div>' +
                  '</div>' +
                  '<div class="sf-item-buttons">' +
                    (slot ? '<button class="micro-btn" data-equip-nm="' + esc(nm) + '" type="button">装备</button>' : '') +
                    (sbState.editMode ? '<button class="micro-btn" data-bag-op="inc" data-bag-nm="' + esc(nm) + '" type="button">+</button><button class="micro-btn" data-bag-op="dec" data-bag-nm="' + esc(nm) + '" type="button">-</button><button class="micro-btn" data-bag-op="del" data-bag-nm="' + esc(nm) + '" type="button" style="color:var(--wax);">删</button>' : '') +
                  '</div>' +
                '</div>';
              }).join("")) +
        '</div>' +
        renderSkillListCard("角色技艺与技能", ac.角色技能, "尚未习得专属技艺。") +
        renderSkillListCard("魔法术式栏", ac.魔法栏, "尚未刻印魔法术式。") +
        renderSkillListCard("神术祈祷栏", ac.神术栏, "尚未掌握神术。")
      );
    }

    if (sbState.tab === "quest") {
      var qMap = pc.任务 || {};
      var qKeys = cleanKeys(qMap);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">旅途委托与主线任务</span>' +
            (sbState.editMode ? '<button class="micro-btn" id="sb-add-quest" type="button">+ 新任务</button>' : '<span class="tag">' + qKeys.length + '</span>') +
          '</div>' +
          (!qKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">当前暂无在案任务，随剧情触发后将自动记录于此。</div>'
            : qKeys.map(function (k) {
                var q = qMap[k] || {};
                var stTxt = q.状态 || "进行中";
                return '<div style="padding:9px 11px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:8px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                    '<strong style="font-family:var(--serif);font-size:13.5px;">' + esc(k) + '</strong>' +
                    '<div style="display:flex;gap:4px;">' +
                      '<span class="tag is-wax">' + esc(stTxt) + '</span>' +
                      (sbState.editMode ? '<button class="micro-btn" data-q-toggle="' + esc(k) + '" type="button">切状态</button><button class="micro-btn" data-q-del="' + esc(k) + '" type="button">删</button>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div style="font-size:12px;color:var(--ink-1);line-height:1.6;">' + esc(q.目标 || q.说明 || q.描述 || JSON.stringify(q)) + '</div>' +
                  (q.奖励 ? '<div style="font-size:11.5px;color:var(--bronze);margin-top:3px;">奖励：' + esc(q.奖励) + '</div>' : '') +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    if (sbState.tab === "news") {
      var ten = (vars.$flags && vars.$flags.紧张度) || { 当前值: 35, 等级: "暗流期" };
      var bonds = wd.四传奇羁绊 || {};
      var newsMap = (wd.世界见闻 && wd.世界见闻.动态新闻) || {};
      var feed = (window.ISERIA && window.ISERIA.FEED) || [];
      var visNews = window.ISERIA_VISUALS;
      var wIco = visNews ? visNews.resolveWeatherIcon(wd.时间, wd.天气) : "assets/codex/svg/weather/02-sun.svg";
      var regIco = visNews ? visNews.resolveRegionFlag(wd.当前位置 || wd.当前地点) : "assets/codex/svg/regions/world.svg";
      return (
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="' + esc(wIco) + '" style="width:20px;height:20px;" />当前时空与气象</span>' +
            '<span class="tag is-wax" style="display:inline-flex;align-items:center;gap:4px;"><img src="assets/codex/svg/resources/24-fire.svg" style="width:13px;height:13px;" />' + esc(ten.等级 || "暗流期") + ' · ' + esc(ten.当前值 != null ? ten.当前值 : 35) + '</span>' +
          '</div>' +
          '<div class="grid-2" style="font-size:12.5px;color:var(--ink-1);">' +
            '<div><b>圣光历日期：</b>' + esc(wd.日期 || "未记录") + '</div>' +
            '<div><b>时辰与天象：</b>' + esc((wd.时间 || "白天") + " · " + (wd.天气 || "晴")) + '</div>' +
            '<div style="grid-column:1/3;display:flex;align-items:center;gap:6px;">' + (regIco ? '<img src="' + esc(regIco) + '" style="width:18px;height:18px;" />' : '') + '<b>所在境域：</b>' + esc((wd.当前位置 || "") + (wd.当前地点 ? (" — " + wd.当前地点) : "") || "未定区域") + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">四传奇羁绊</span></div>' +
          '<div class="grid-2">' +
            Object.keys(bonds).map(function (k) {
              return '<div style="padding:6px 9px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;font-size:12.5px;">' +
                '<span>' + esc(k) + '</span><b>' + esc(bonds[k] || 0) + '</b>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        (cleanKeys(newsMap).length ? renderKVCard("局内世界动态", newsMap, "") : "") +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">大陆传闻简报</span></div>' +
          feed.map(function (f) {
            return '<div style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:12px;">' +
              '<span class="tag" style="margin-right:6px;">' + esc(f.time) + '</span>' + f.text +
            '</div>';
          }).join("") +
        '</div>'
      );
    }

    if (sbState.tab === "ally") {
      var renderPeopleGroup = function (title, map, isCompanion) {
        var ks = cleanKeys(map);
        return (
          '<div class="card sf-read sf-people">' +
            '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + ks.length + '</span></div>' +
            (!ks.length
              ? '<div class="sf-empty">当前暂无在案' + esc(title) + '。</div>'
              : ks.map(function (nm) {
                  var p = map[nm] || {};
                  var hp = p.基础状态?.HP ?? p.HP, details=window.EncounterView.sheet(p);
                  var fav = p.好感度 != null ? p.好感度 : "—";
                  var favNum = typeof p.好感度 === "number" ? Math.max(0, Math.min(100, p.好感度)) : 0;
                  var av = window.ISERIA_VISUALS ? window.ISERIA_VISUALS.resolvePersonAvatar(nm) : "";
                  return '<div class="sf-person">' +
                    (av
                      ? '<img src="' + esc(av) + '" alt="' + esc(nm) + '" class="sf-portrait" />'
                      : '<div class="sf-portrait">' + esc(nm.slice(0, 1)) + '</div>') +
                    '<div style="flex:1;min-width:0;">' +
                      '<div class="sf-person-head">' +
                        '<div class="sf-person-name"><strong>' + esc(nm) + '</strong> ' +
                          (p.职业 && typeof p.职业==='string' ? '<span class="sf-role">'+esc(p.职业)+'</span>' : '') +
                          (p.等阶 ? '<span class="tag">' + esc(p.等阶) + '</span>' : '') +
                          (p.关系分类 ? ' <span class="tag">' + esc(p.关系分类) + '</span>' : '') +
                        '</div>' +
                        '<div class="sf-liking">' +
                          '<span class="tag is-wax">好感 ' + esc(fav) + '</span>' +
                          (sbState.editMode
                            ? '<button class="micro-btn" data-fav-op="inc" data-fav-g="' + (isCompanion ? "同伴" : "主要NPC") + '" data-fav-n="' + esc(nm) + '" type="button">+5</button>' +
                              '<button class="micro-btn" data-fav-op="dec" data-fav-g="' + (isCompanion ? "同伴" : "主要NPC") + '" data-fav-n="' + esc(nm) + '" type="button">-5</button>'
                            : '') +
                        '</div>' +
                      '</div>' +
                      (typeof p.好感度 === "number" ? '<div style="height:6px;border-radius:99px;background:rgba(145,108,52,0.14);overflow:hidden;margin-bottom:5px;"><i style="display:block;height:100%;width:' + favNum + '%;background:linear-gradient(90deg,#c58a3c,#962920);"></i></div>' : '') +
                      '<div class="sf-person-notes">' +
                        (p.当前位置 || p.位置 ? ('<b>位置：</b>' + esc(p.当前位置 || p.位置) + '　') : '') +
                        (hp != null ? ('<b>HP </b>' + esc(hp.当前 != null ? (hp.当前 + "/" + hp.最大) : hp) + '　') : '') +
                        (details ? '<details><summary>人物技艺'+glyph('down')+'</summary>'+details+'</details>' : '') +
                        (p.心里话 ? ('<div style="margin-top:3px;font-style:italic;color:var(--ink-1);">「' + esc(p.心里话) + '」</div>') : '') +
                      '</div>' +
                    '</div>' +
                  '</div>';
                }).join("")) +
          '</div>'
        );
      };
      return renderPeopleGroup("同行同伴", vars.同伴, true) + renderPeopleGroup("主要人物志", vars.主要NPC, false);
    }

    if (sbState.tab === "transcend") {
      var sp = vars.英灵 || {};
      var fp = bs.信仰之池 || { 当前: 0, 最大: 0 };
      var visTr = window.ISERIA_VISUALS;
      var spAvatar = visTr ? (visTr.resolveHeroAwaken(sp.名称 || "") || visTr.resolveHeroAvatar(sp.名称 || "")) : "";
      var faithTr = visTr ? visTr.resolveFaith(bi.信仰 || "") : null;
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="assets/codex/svg/resources/16-wing.svg" style="width:18px;height:18px;" />英灵共鸣契约</span><span class="tag is-wax">' + esc(sp.状态 || "沉睡") + '</span></div>' +
          '<div style="display:flex;gap:11px;align-items:center;">' +
            (spAvatar ? '<img src="' + esc(spAvatar) + '" style="width:56px;height:56px;border-radius:10px;object-fit:cover;border:1.5px solid var(--bronze);flex-shrink:0;" />' : '') +
            '<div style="font-size:12.5px;color:var(--ink-1);display:flex;flex-direction:column;gap:5px;min-width:0;">' +
              '<div><b>契主英灵：</b>' + esc(sp.名称 || "尚未缔结英灵契约") + '</div>' +
              '<div><b>残响之力：</b>' + esc(sp.残响之力 || 0) + ' / 100　<b>羁绊：</b>' + esc(sp.羁绊值 || 0) + '</div>' +
              (sp.英灵技 && sp.英灵技.名称 ? '<div><b>英灵奥义：</b>' + esc(sp.英灵技.名称) + '（冷却 ' + esc(sp.英灵技.冷却 || 0) + '）</div>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="' + esc(faithTr ? faithTr.crest : "assets/codex/svg/resources/15-cross.svg") + '" style="width:18px;height:18px;" />信仰之池</span></div>' +
          barRow("神术信仰蓄积", fp.当前, fp.最大, "linear-gradient(90deg, #d7aa55, #962920)", "fp") +
        '</div>' +
        renderKVCard("本源加护", ac.加护, "尚未获得本源加护。") +
        renderKVCard("权能", ac.权能, "未持有权能。") +
        renderSkillListCard("个人奥义", ac.奥义, "尚未觉醒奥义。")
      );
    }

    if (sbState.tab === "growth") {
      var exp = bs.经验值 || { 当前: 0, 升级所需: 200 };
      var freePts = Number(pc.基础属性.未分配点数) || 0;
      var attrKeys = ["力量", "敏捷", "体质", "智力", "感知", "魅力"];
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">等级与修为成长</span><span class="tag is-wax">Lv.' + esc(bs.总等级 || 1) + ' · ' + esc(bi.等阶 || pc.等阶 || "普通") + '</span></div>' +
          barRow("升级经验 (EXP)", exp.当前, exp.升级所需 || 200, "linear-gradient(90deg, #8e692e, #b5362b)", null) +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);margin-top:8px;">' +
            '<span>待分配职业等级：<b>' + esc(bs.待分配职业等级 || 0) + '</b></span>' +
            '<span>自由属性点：<b>' + freePts + '</b></span>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">六维属性加点</span>' +
            (sbState.editMode ? '<span class="tag is-wax">修改模式：直接加减</span>' : (freePts > 0 ? '<span class="tag is-wax">有可用点数 +' + freePts + '</span>' : '<span class="tag">只读</span>')) +
          '</div>' +
          '<div class="grid-3 sf-add">' +
            attrKeys.map(function (ak) {
              var val = Number(pc.基础属性[ak]) || 10;
              var canPlus = val < 27 && (sbState.editMode || freePts > 0);
              return '<div style="padding:8px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">' +
                '<div><div style="font-size:11px;color:var(--ink-3);">' + ak + '</div><b style="font-family:var(--serif);font-size:15px;">' + val + '</b></div>' +
                '<div style="display:flex;gap:3px;">' +
                  (sbState.editMode ? '<button class="micro-btn" aria-label="减少' + ak + '" data-attr-op="dec" data-attr="' + ak + '" type="button">-</button>' : '') +
                  (canPlus ? '<button class="micro-btn" aria-label="增加' + ak + '" data-attr-op="inc" data-attr="' + ak + '" type="button">+</button>' : '') +
                '</div>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>'
      );
    }

    if (sbState.tab === "ledger") {
      var recMap = wd.追踪记录 || {};
      var recKeys = cleanKeys(recMap).slice().reverse();
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">经济与事件追踪流水</span><span class="tag">' + recKeys.length + ' 笔</span></div>' +
          (!recKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">暂无收支或道具变更流水记录。</div>'
            : '<div style="display:flex;flex-direction:column;gap:6px;">' +
                recKeys.slice(0, 40).map(function (k) {
                  var r = recMap[k] || {};
                  return '<div style="padding:7px 9px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;">' +
                    '<div style="display:flex;justify-content:space-between;"><b>' + esc(r.类型 || k) + '</b><span style="color:var(--ink-3);font-size:11px;">' + esc(r.时间 || "") + '</span></div>' +
                    '<div style="color:var(--ink-1);">' + esc(r.说明 || JSON.stringify(r)) + '</div>' +
                  '</div>';
                }).join("") +
              '</div>') +
        '</div>'
      );
    }

    if (sbState.tab === "family") {
      var fam = vars.家族 || { 谱系说明: "", 公账: 0, 成员: {} };
      var mems = fam.成员 || {};
      var mKeys = cleanKeys(mems);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">家族谱系与公账</span>' +
            '<div style="display:flex;gap:5px;align-items:center;">' +
              '<span class="tag is-wax">公账 ' + esc(fam.公账 || 0) + ' 金盾</span>' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-fam-fund" type="button">+50 公账</button><button class="micro-btn" id="sb-fam-add" type="button">+ 成员</button>' : '') +
            '</div>' +
          '</div>' +
          '<div style="font-size:12.5px;color:var(--ink-2);line-height:1.65;">' + esc(fam.谱系说明 || "尚未建立或录谱家族世系。") + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">家族成员与培养</span><span class="tag">' + mKeys.length + ' 人</span></div>' +
          (!mKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">暂无在录家族成员。</div>'
            : mKeys.map(function (nm) {
                var m = mems[nm] || {};
                return '<div style="padding:8px 10px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:7px;font-size:12px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<strong>' + esc(nm) + ' · ' + esc(m.关系 || "族亲") + '</strong>' +
                    '<span class="tag">' + esc(m.存亡 || "健在") + '</span>' +
                  '</div>' +
                  '<div style="color:var(--ink-2);margin-top:3px;">' +
                    (m.职业或特长 ? ('特长：' + esc(m.职业或特长) + '　') : '') +
                    (m.培养方向 ? ('培养：' + esc(m.培养方向) + '　') : '') +
                    (m.好感度 != null ? ('亲厚：' + esc(m.好感度)) : '') +
                  '</div>' +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    if (sbState.tab === "industry") {
      var ind = vars.产业 || {};
      var iKeys = cleanKeys(ind);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">名下产业与商铺经营</span>' +
            '<div style="display:flex;gap:5px;">' +
              '<button class="btn btn-sm" id="sb-settle-industry" type="button">✦ 结算周期收益</button>' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-add-ind" type="button">+ 新建产业</button>' : '') +
            '</div>' +
          '</div>' +
          (!iKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">名下尚无登记产业，置办商铺或工坊后可在此管理并结算日营收。</div>'
            : iKeys.map(function (nm) {
                var p = ind[nm] || {};
                return '<div style="padding:9px 11px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:8px;font-size:12px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<strong>' + esc(nm) + '</strong>' +
                    '<span class="tag is-wax">' + esc(p.状态 || "营业中") + '</span>' +
                  '</div>' +
                  '<div style="color:var(--ink-2);margin-top:4px;">' +
                    '地点：' + esc(p.地点 || "未知") + '　日收益：' + esc(p.日收益 || p.收益 || 0) + ' 金盾' +
                  '</div>' +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    return "";
  }

  function render(container) {
    sbState.lastMount = container;
    var store = getStore();
    if (!store) return;
    var chat = store.activeChat();
    var vars = ensureTree(window.ST.clone((chat && chat.variables) || window.ST.initialStatData()));
    var pc = vars.主角, bi = pc.基础信息;
    var faithView = window.ST.faithPool(pc);
    const avatar=window.ISERIA_VISUALS?.resolvePersonAvatar(bi.姓名||"")||"assets/npc/lance.png";
    const onStatus=sbState.tab==="status";
    const wasTab=container.querySelector(".sf-tab.btn-wax")?.dataset.sbtab;
    container.innerHTML='<div class="sb-wrap sf-wrap">'+profile(pc,avatar)+navigation()+
      (sbState.editMode?'<button type="button" class="sf-editing">正在修改角色 · 点击退出</button>':'')+
      (onStatus||sbState.editMode?gauges(pc,faithView):'')+
      '<div class="sf-body">'+renderTabBody(vars)+'</div></div>';
    if(wasTab!==sbState.tab)container.scrollTop=0;

    const menus=[...container.querySelectorAll(".sf-tools,.sf-more")];
    const view=container.querySelector('.sf-wrap');
    view.addEventListener('click',e=>menus.forEach(m=>{if(!m.contains(e.target))m.open=false}));
    view.addEventListener('focusout',e=>{
      if(e.relatedTarget)menus.forEach(m=>{if(!m.contains(e.relatedTarget))m.open=false});
    });
    view.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      const m=menus.find(d=>d.open);
      if(m){e.stopPropagation();m.open=false;m.querySelector('summary').focus()}
    });
    container.querySelectorAll('[data-sbtab],[data-sf-go]').forEach(btn=>btn.onclick=()=>{
      sbState.tab=btn.dataset.sbtab||btn.dataset.sfGo;
      render(container);
      container.scrollTop=0;
      const active=container.querySelector('.sf-tab.btn-wax');
      (active.closest('details')?.querySelector('summary')||active).focus({preventScroll:true});
    });
    function select(i){
      const name=axes[i],value=number(pc.基础属性[name],10);
      const mod=window.ST.RULES.abilityMod(value);
      container.querySelectorAll('[data-stat]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stat===i)));
      container.querySelectorAll('[data-axis]').forEach(g=>g.classList.toggle('picked',+g.dataset.axis===i));
      container.querySelector('.sf-guide').textContent=name+'基础修正 '+fmt(mod)+' · '+tips[i];
    }
    if(onStatus){
      const graph=view.querySelector(".sf-graph-btn");
      graph.onclick=()=>{graph.setAttribute("aria-expanded",String(view.querySelector(".sf-attributes").classList.toggle("expanded")))};
      select(+container.querySelector('[data-stat][aria-pressed=true]').dataset.stat);
      container.querySelectorAll('[data-stat],[data-axis]').forEach(b=>b.onclick=()=>select(+(b.dataset.stat??b.dataset.axis)));
    }
    const exit=container.querySelector('.sf-editing');
    if(exit)exit.onclick=()=>container.querySelector('#sb-toggle-edit').click();
    container.querySelectorAll("[data-prayer]").forEach(btn=>btn.onclick=()=>{
      const input=document.getElementById("story-input");
      if(!input||input.disabled||store.state.isSending)return window.VELLUM.toast("请稍候","当前回合尚未结束","warn");
      input.value=(input.value.trim()?input.value.trim()+"　":"")+btn.dataset.prayer;
      input.dispatchEvent(new Event("input",{bubbles:true}));
      window.VELLUM.closeDrawer();
      input.focus();
      input.setSelectionRange(input.value.length,input.value.length);
    });
    var editBtn = container.querySelector("#sb-toggle-edit");
    if (editBtn) editBtn.addEventListener("click", function () {
      sbState.editMode = !sbState.editMode;
      render(container);
    });
    var rawBtn = container.querySelector("#sb-open-raw");
    if (rawBtn) rawBtn.addEventListener("click", openRawVarsModal);

    var goldPlus = container.querySelector("#sb-gold-plus");
    if (goldPlus) goldPlus.addEventListener("click", function () {
      mutateVars(function (v) {
        var cur = v.主角.资产与能力.货币;
        var n = typeof cur === "number" ? cur : (parseInt(String(cur || "0").match(/-?\d+/) || "0", 10) || 0);
        v.主角.资产与能力.货币 = typeof cur === "string" ? ((n + 10) + "金盾") : (n + 10);
      }, "货币 +10");
    });

    container.querySelectorAll("[data-pool-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-pool-op"), pool = b.getAttribute("data-pool");
        var map = { hp: "HP", mp: "MP", sp: "SP", fp: "信仰之池" };
        var k = map[pool];
        if (!k) return;
        mutateVars(function (v) {
          var p = v.主角.基础状态[k];
          if (!p) return;
          if (op === "full") p.当前 = p.最大 || 0;
          else if (op === "inc") p.当前 = Math.min(p.最大 || 9999, (Number(p.当前) || 0) + 5);
          else if (op === "dec") p.当前 = Math.max(0, (Number(p.当前) || 0) - 5);
        });
      });
    });

    container.querySelectorAll("[data-attr-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-attr-op"), attr = b.getAttribute("data-attr");
        mutateVars(function (v) {
          var ba = v.主角.基础属性;
          if (op === "inc") {
            if (number(ba[attr],10)>=27 || (!sbState.editMode && number(ba.未分配点数)<1)) return;
            if (!sbState.editMode) ba.未分配点数 -= 1;
            ba[attr] = Math.min(27, (Number(ba[attr]) || 10) + 1);
          } else if (op === "dec" && sbState.editMode) {
            ba[attr] = Math.max(1, (Number(ba[attr]) || 10) - 1);
          }
        });
      });
    });

    container.querySelectorAll("[data-del-cond]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-del-cond");
        mutateVars(function (v) { delete v.主角.基础状态.自身状态[k]; }, "已移除状态：" + k);
      });
    });

    var addCond = container.querySelector("#sb-add-cond");
    if (addCond) addCond.addEventListener("click", function () {
      var nm = window.prompt("输入要添加的状态名称（如：轻伤 / 士气高昂）：");
      if (nm && nm.trim()) mutateVars(function (v) { v.主角.基础状态.自身状态[nm.trim()] = { 说明: "手动添加" }; }, "已添加状态");
    });

    const toSkills=view.querySelector(".sf-to-skills");
    if(toSkills) toSkills.onclick=()=>{
      const skill=view.querySelector(".sf-skill-list");
      if(!skill)return;
      skill.focus({preventScroll:true});
      container.scrollTop+=skill.getBoundingClientRect().top-container.getBoundingClientRect().top-view.querySelector(".sf-nav").offsetHeight-10;
    };
    var qBag = container.querySelector("#sb-bag-q");
    if (qBag) qBag.addEventListener("input", function () { const start=qBag.selectionStart;
      sbState.bagSearch=qBag.value;render(container);
      const next=container.querySelector("#sb-bag-q");
      next.focus({preventScroll:true});next.setSelectionRange(start,start); });

    container.querySelectorAll("[data-unequip]").forEach(function (b) {
      b.addEventListener("click", function () {
        var sl = b.getAttribute("data-unequip");
        mutateVars(function (v) { delete v.主角.资产与能力.装备栏[sl]; }, "已卸下[" + sl + "]");
      });
    });
    container.querySelectorAll("[data-equip-nm]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nm = b.getAttribute("data-equip-nm");
        mutateVars(function (v) {
          var it = v.主角.资产与能力.物品栏[nm];
          var sl = (it && it.装备位 && it.装备位 !== "无") ? it.装备位 : "主手";
          v.主角.资产与能力.装备栏[sl] = { 物品名: nm, 品阶: (it && it.品阶) || "普通", 面板效果: (it && it.面板效果) || {} };
        }, "已装备「" + nm + "」");
      });
    });
    container.querySelectorAll("[data-bag-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-bag-op"), nm = b.getAttribute("data-bag-nm");
        mutateVars(function (v) {
          var map = v.主角.资产与能力.物品栏;
          if (op === "del") delete map[nm];
          else if (op === "inc" && map[nm]) map[nm].数量 = (Number(map[nm].数量) || 1) + 1;
          else if (op === "dec" && map[nm]) {
            var q = (Number(map[nm].数量) || 1) - 1;
            if (q <= 0) delete map[nm]; else map[nm].数量 = q;
          }
        });
      });
    });

    var addItemBtn = container.querySelector("#sb-add-item-btn");
    if (addItemBtn) addItemBtn.addEventListener("click", function () {
      var nm = window.prompt("输入发放的物品名称：");
      if (nm && nm.trim()) mutateVars(function (v) {
        v.主角.资产与能力.物品栏[nm.trim()] = { 物品大类: "一般物品", 品阶: "普通", 装备位: "无", 数量: 1, 其它说明: "状态栏发放" };
      }, "已发放「" + nm.trim() + "」");
    });

    container.querySelectorAll("[data-q-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-q-toggle");
        mutateVars(function (v) {
          var q = v.主角.任务[k];
          if (q) q.状态 = q.状态 === "已完成" ? "进行中" : "已完成";
        });
      });
    });
    container.querySelectorAll("[data-q-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-q-del");
        mutateVars(function (v) { delete v.主角.任务[k]; }, "已删除任务");
      });
    });
    var addQ = container.querySelector("#sb-add-quest");
    if (addQ) addQ.addEventListener("click", function () {
      var t = window.prompt("输入任务标题：");
      if (t && t.trim()) mutateVars(function (v) { v.主角.任务[t.trim()] = { 状态: "进行中", 目标: "待补充目标" }; });
    });

    container.querySelectorAll("[data-fav-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-fav-op"), g = b.getAttribute("data-fav-g"), nm = b.getAttribute("data-fav-n");
        mutateVars(function (v) {
          var p = v[g] && v[g][nm];
          if (!p) return;
          p.好感度 = (Number(p.好感度) || 0) + (op === "inc" ? 5 : -5);
        });
      });
    });

    var famFund = container.querySelector("#sb-fam-fund");
    if (famFund) famFund.addEventListener("click", function () {
      mutateVars(function (v) { v.家族.公账 = (Number(v.家族.公账) || 0) + 50; }, "家族公账 +50 金盾");
    });
    var famAdd = container.querySelector("#sb-fam-add");
    if (famAdd) famAdd.addEventListener("click", function () {
      var nm = window.prompt("输入家族成员姓名：");
      if (nm && nm.trim()) mutateVars(function (v) { v.家族.成员[nm.trim()] = { 关系: "族亲", 存亡: "健在", 好感度: 50 }; });
    });

    var settleInd = container.querySelector("#sb-settle-industry");
    if (settleInd) settleInd.addEventListener("click", function () {
      mutateVars(function (v) {
        var ind = v.产业 || {};
        var gain = 0;
        cleanKeys(ind).forEach(function (k) {
          if (ind[k] && ind[k].状态 !== "停业") gain += Number(ind[k].日收益 || ind[k].收益 || 0) || 0;
        });
        if (gain > 0) {
          var cur = v.主角.资产与能力.货币;
          var n = typeof cur === "number" ? cur : (parseInt(String(cur || "0").match(/-?\d+/) || "0", 10) || 0);
          v.主角.资产与能力.货币 = typeof cur === "string" ? ((n + gain) + "金盾") : (n + gain);
          v.世界.追踪记录["ind_" + Date.now()] = { 时间: v.世界.日期 || "", 类型: "产业结算", 说明: "结算名下产业收益 +" + gain + " 金盾" };
        }
      }, "已完成产业收益结算");
    });
    var addInd = container.querySelector("#sb-add-ind");
    if (addInd) addInd.addEventListener("click", function () {
      var nm = window.prompt("输入新建产业名称（如：铁匠铺）：");
      if (nm && nm.trim()) mutateVars(function (v) { v.产业[nm.trim()] = { 地点: v.世界.当前地点 || "城镇", 日收益: 15, 状态: "营业中" }; });
    });
  }

  window.STATUS_SIDEBAR = {
    render: render,
    showAllies: function () { sbState.tab="ally"; window.VELLUM.openPane("status",true); },
    refreshIfVisible: function () {
      if (sbState.lastMount && document.body.contains(sbState.lastMount)) {
        render(sbState.lastMount);
      }
    }
  };
})();
