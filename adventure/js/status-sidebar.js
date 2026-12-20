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

  function renderRadarSvg(attrs) {
    var keys = ["力量", "敏捷", "体质", "智力", "感知", "魅力"];
    var cx = 92, cy = 84, maxR = 54;
    var vals = keys.map(function (k) {
      var n = Number(attrs && attrs[k]);
      return isNaN(n) ? 10 : Math.max(4, Math.min(26, n));
    });
    function pt(i, r) {
      var ang = (-90 + i * 60) * Math.PI / 180;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }
    var rings = [0.35, 0.68, 1].map(function (f) {
      var ps = keys.map(function (_, i) { var p = pt(i, maxR * f); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      return '<polygon points="' + ps + '" fill="none" stroke="rgba(145,108,52,0.22)" stroke-width="1" />';
    }).join("");
    var axes = keys.map(function (_, i) {
      var p = pt(i, maxR);
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="rgba(145,108,52,0.18)" stroke-width="1" />';
    }).join("");
    var polyPts = vals.map(function (v, i) {
      var r = maxR * Math.min(1, v / 22);
      var p = pt(i, r);
      return p[0].toFixed(1) + "," + p[1].toFixed(1);
    }).join(" ");
    var dots = vals.map(function (v, i) {
      var r = maxR * Math.min(1, v / 22);
      var p = pt(i, r);
      var lp = pt(i, maxR + 15);
      return (
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#962920" stroke="#fffaf0" stroke-width="1" />' +
        '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="9.5" fill="#483726" font-weight="700">' + keys[i] + ' ' + v + '</text>'
      );
    }).join("");
    return (
      '<svg viewBox="0 0 184 168" style="width:168px;max-width:100%;height:154px;display:block;margin:0 auto;">' +
        rings + axes +
        '<polygon points="' + polyPts + '" fill="rgba(153,115,54,0.24)" stroke="#997336" stroke-width="1.8" />' +
        dots +
      '</svg>'
    );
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
    var keys = cleanKeys(obj);
    var V = window.ISERIA_VISUALS;
    return (
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + keys.length + '</span></div>' +
        (!keys.length
          ? '<div style="font-size:12px;color:var(--ink-3);">' + esc(emptyText || "暂无记录") + '</div>'
          : '<div style="display:flex;flex-direction:column;gap:6px;">' +
              keys.map(function (k) {
                var val = obj[k];
                var ico = V ? V.resolveSkillIcon(k) : "assets/codex/svg/skills/sun-orb.svg";
                var body = typeof val === "object" && val !== null
                  ? Object.keys(val).filter(function (sk) { return sk.charAt(0) !== "_"; }).map(function (sk) {
                      return '<span style="margin-right:8px;"><b>' + esc(sk) + '：</b>' + esc(typeof val[sk] === "object" ? JSON.stringify(val[sk]) : val[sk]) + '</span>';
                    }).join("")
                  : esc(val);
                return '<div style="padding:7px 10px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;display:flex;gap:9px;align-items:flex-start;">' +
                  '<img src="' + esc(ico) + '" alt="" style="width:26px;height:26px;object-fit:contain;flex-shrink:0;margin-top:1px;" />' +
                  '<div style="min-width:0;flex:1;"><div style="font-weight:700;color:var(--wax);margin-bottom:2px;">' + esc(k) + '</div>' +
                  '<div style="color:var(--ink-1);line-height:1.6;">' + body + '</div></div>' +
                '</div>';
              }).join("") +
            '</div>') +
      '</div>'
    );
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
      var condKeys = cleanKeys(bs.自身状态);
      var circuit = bi.魔力回路 || {};
      var qual = bi.资质 || {};
      var vis = window.ISERIA_VISUALS;
      var faith = vis ? vis.resolveFaith(bi.信仰 || "") : null;
      var raceName = bi.种族 && bi.种族 !== "未知种族" ? bi.种族 : "";
      var raceVis = raceName && vis ? vis.resolveRaceVisual(raceName) : null;
      var raceBadge = (raceVis && raceVis.crest) || (vis ? vis.resolveBadge(bi.种族 || bi.所属势力 || "") : "");
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">能力雷达与自身状态</span>' +
            (sbState.editMode ? '<button class="micro-btn" id="sb-add-cond" type="button">+ 添状态</button>' : '<span class="tag">' + condKeys.length + ' 项状态</span>') +
          '</div>' +
          '<div style="display:grid;grid-template-columns:168px 1fr;gap:10px;align-items:center;">' +
            '<div style="background:var(--vellum-0);border:1px solid var(--line);border-radius:9px;padding:4px;">' + renderRadarSvg(pc.基础属性) + '</div>' +
            '<div>' +
              (!condKeys.length
                ? '<div style="font-size:12px;color:var(--ink-3);line-height:1.6;">当前身心平稳，无额外状态词条。</div>'
                : '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                    condKeys.map(function (k) {
                      var d = bs.自身状态[k];
                      var desc = typeof d === "object" ? (d.效果 || d.说明 || JSON.stringify(d)) : d;
                      var aIco = vis ? vis.resolveAilmentIcon(k) : "";
                      return '<div class="tag is-wax" title="' + esc(desc) + '" style="display:inline-flex;align-items:center;gap:4px;">' +
                        (aIco ? '<img src="' + esc(aIco) + '" style="width:14px;height:14px;object-fit:contain;" />' : '') +
                        esc(k) + (desc ? (" · " + esc(String(desc).slice(0, 16))) : "") +
                        (sbState.editMode ? ' <button data-del-cond="' + esc(k) + '" type="button" style="border:none;background:none;color:inherit;margin-left:3px;">×</button>' : '') +
                      '</div>';
                    }).join("") +
                  '</div>') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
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
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">九槽装备栏</span><span class="tag">' + cleanKeys(eqs).length + ' 已着装</span></div>' +
          '<div class="grid-2">' +
            slots.map(function (sl) {
              var it = eqs[sl];
              var nm = typeof it === "object" && it ? (it.物品名 || it.名称 || "") : (it || "");
              var rnk = (typeof it === "object" && it && it.品阶) || (nm ? "优良" : "粗制");
              return '<div style="padding:6px 9px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;">' +
                '<div style="display:flex;align-items:center;gap:7px;min-width:0;">' +
                  equipSlotBadge(nm || sl, sl, rnk) +
                  '<div style="min-width:0;"><span style="color:var(--ink-3);font-size:11px;">[' + esc(sl) + ']</span> <b style="color:' + (nm ? "var(--ink-0)" : "var(--ink-3)") + ';">' + esc(nm || "空") + '</b></div>' +
                '</div>' +
                (nm ? '<button class="micro-btn" data-unequip="' + esc(sl) + '" type="button">卸下</button>' : '') +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">行囊物品 (' + cleanKeys(inv).length + ')</span>' +
            '<div style="display:flex;gap:5px;">' +
              '<input id="sb-bag-q" value="' + esc(sbState.bagSearch) + '" placeholder="搜物品…" style="padding:3px 7px;border:1px solid var(--line-strong);border-radius:5px;background:#fffdf8;font-size:11.5px;width:110px;" />' +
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
                    '<div style="font-size:11.5px;color:var(--ink-2);">' + esc((it && (it.其它说明 || it.描述)) || "") + '</div>' +
                  '</div>' +
                  '<div style="display:flex;gap:4px;flex-shrink:0;">' +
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
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + ks.length + '</span></div>' +
            (!ks.length
              ? '<div style="font-size:12px;color:var(--ink-3);">当前暂无在案' + esc(title) + '。</div>'
              : ks.map(function (nm) {
                  var p = map[nm] || {};
                  var hp = p.基础状态?.HP ?? p.HP, details=window.EncounterView.sheet(p);
                  var fav = p.好感度 != null ? p.好感度 : "—";
                  var favNum = typeof p.好感度 === "number" ? Math.max(0, Math.min(100, p.好感度)) : 0;
                  var av = window.ISERIA_VISUALS ? window.ISERIA_VISUALS.resolvePersonAvatar(nm) : "";
                  return '<div style="padding:9px 11px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:8px;display:flex;gap:10px;align-items:flex-start;">' +
                    (av
                      ? '<img src="' + esc(av) + '" alt="' + esc(nm) + '" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:1.5px solid var(--bronze);flex-shrink:0;" />'
                      : '<div style="width:40px;height:40px;border-radius:50%;background:var(--vellum-2);border:1.5px solid var(--line-strong);display:grid;place-items:center;font-family:var(--serif);font-weight:700;color:var(--wax);flex-shrink:0;">' + esc(nm.slice(0, 1)) + '</div>') +
                    '<div style="flex:1;min-width:0;">' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                        '<div><strong style="font-family:var(--serif);font-size:14px;">' + esc(nm) + '</strong> ' +
                          (p.等阶 ? '<span class="tag">' + esc(p.等阶) + '</span>' : '') +
                          (p.关系分类 ? ' <span class="tag">' + esc(p.关系分类) + '</span>' : '') +
                        '</div>' +
                        '<div style="display:flex;align-items:center;gap:5px;">' +
                          '<span class="tag is-wax">好感 ' + esc(fav) + '</span>' +
                          (sbState.editMode
                            ? '<button class="micro-btn" data-fav-op="inc" data-fav-g="' + (isCompanion ? "同伴" : "主要NPC") + '" data-fav-n="' + esc(nm) + '" type="button">+5</button>' +
                              '<button class="micro-btn" data-fav-op="dec" data-fav-g="' + (isCompanion ? "同伴" : "主要NPC") + '" data-fav-n="' + esc(nm) + '" type="button">-5</button>'
                            : '') +
                        '</div>' +
                      '</div>' +
                      (typeof p.好感度 === "number" ? '<div style="height:4px;border-radius:99px;background:rgba(145,108,52,0.14);overflow:hidden;margin-bottom:5px;"><i style="display:block;height:100%;width:' + favNum + '%;background:linear-gradient(90deg,#c58a3c,#962920);"></i></div>' : '') +
                      '<div style="font-size:12px;color:var(--ink-2);line-height:1.6;">' +
                        (p.当前位置 || p.位置 ? ('<b>位置：</b>' + esc(p.当前位置 || p.位置) + '　') : '') +
                        (hp != null ? ('<b>HP：</b>' + esc(hp.当前 != null ? (hp.当前 + "/" + hp.最大) : hp) + '　') : '') +
                        (details ? '<details><summary>人物技艺</summary>'+details+'</details>' : '') +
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
          '<div class="card-head"><span class="card-title">等级与修为成长</span><span class="tag is-wax">Lv.' + esc(bs.总等级 || 1) + ' · ' + esc(pc.等阶 || "普通") + '</span></div>' +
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
          '<div class="grid-3">' +
            attrKeys.map(function (ak) {
              var val = Number(pc.基础属性[ak]) || 10;
              var canPlus = sbState.editMode || freePts > 0;
              return '<div style="padding:8px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">' +
                '<div><div style="font-size:11px;color:var(--ink-3);">' + ak + '</div><b style="font-family:var(--serif);font-size:15px;">' + val + '</b></div>' +
                '<div style="display:flex;gap:3px;">' +
                  (sbState.editMode ? '<button class="micro-btn" data-attr-op="dec" data-attr="' + ak + '" type="button">-</button>' : '') +
                  (canPlus ? '<button class="micro-btn" data-attr-op="inc" data-attr="' + ak + '" type="button">+</button>' : '') +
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
    var pc = vars.主角, bi = pc.基础信息, bs = pc.基础状态, ac = pc.资产与能力;
    var faithView = window.ST.faithPool(pc);
    var jobs = cleanKeys(bs.职业信息);
    var exp = bs.经验值 || { 当前: 0, 升级所需: 200 };
    var vis = window.ISERIA_VISUALS;
    var pcAvatar = (vis && vis.resolvePersonAvatar(bi.姓名 || "")) || "assets/npc/lance.png";
    var jobBadge = vis && jobs.length ? vis.resolveBadge(jobs[0]) : "";

    container.innerHTML =
      '<div class="sb-wrap" style="padding:12px 14px 20px;display:flex;flex-direction:column;gap:10px;">' +
        /* 顶栏控制与人物概览卡（含主角头像与职业徽章） */
        '<div class="card" style="margin:0;padding:12px 14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:9px;flex-wrap:wrap;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<div style="position:relative;flex-shrink:0;">' +
                '<img src="' + esc(pcAvatar) + '" alt="' + esc(bi.姓名 || "旅人") + '" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid var(--bronze);background:var(--vellum-0);" />' +
                (jobBadge ? '<img src="' + esc(jobBadge) + '" title="' + esc(jobs[0]) + '" style="position:absolute;right:-4px;bottom:-3px;width:20px;height:20px;border-radius:50%;object-fit:cover;background:var(--vellum-1);border:1.5px solid var(--bronze);" />' : '') +
              '</div>' +
              '<div>' +
                '<div style="font-family:var(--serif);font-size:16.5px;font-weight:700;color:var(--ink-0);">' + esc(bi.姓名 || "未命名旅人") + '</div>' +
                '<div style="font-size:11.5px;color:var(--ink-2);">' +
                  esc((bi.性别 || "性别未定") + " · " + (bi.年龄 ? bi.年龄 + "岁" : "年岁未定") + " · " + (pc.等阶 || "普通") + " · 公会 " + (bs.冒险者等级 || "F") + "级") +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm ' + (sbState.editMode ? "btn-wax" : "") + '" id="sb-toggle-edit" type="button">' + (sbState.editMode ? "✓ 修改中" : "修改模式") + '</button>' +
              '<button class="btn btn-sm" id="sb-open-raw" type="button">全量变量树</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 9px;border-radius:6px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:9px;font-size:12px;">' +
            '<span>防御值 <b>' + esc(pc.防御值 != null ? pc.防御值 : 10) + '</b>　|　职业：<b>' + esc(jobs.length ? jobs.join(" / ") : "暂无职业") + '</b></span>' +
            '<span style="display:inline-flex;align-items:center;gap:4px;"><img src="assets/codex/svg/resources/01-coin.svg" style="width:15px;height:15px;" /><b style="color:var(--wax);">' + esc(ac.货币 != null ? ac.货币 : "0金盾") + '</b>' +
              (sbState.editMode ? ' <button class="micro-btn" id="sb-gold-plus" type="button">+10</button>' : '') +
            '</span>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:7px;">' +
            barRow("生命 HP", bs.HP.当前, bs.HP.最大, "linear-gradient(90deg, #b5362b, #d45b4f)", "hp") +
            barRow("魔力 MP", bs.MP.当前, bs.MP.最大, "linear-gradient(90deg, #3c6f9c, #5c92c4)", "mp") +
            (faithView.最大?barRow("信仰之池",faithView.当前,faithView.最大,"linear-gradient(90deg,#af7626,#edcc76)","fp"):"") +
            barRow("体力 SP", bs.SP.当前, bs.SP.最大, "linear-gradient(90deg, #4b8252, #6fa876)", "sp") +
            barRow("历练 EXP", exp.当前, exp.升级所需 || 200, "linear-gradient(90deg, #997336, #c79a48)", null) +
          '</div>' +
        '</div>' +

        /* 11 大原生适配页签条（附 Codex 高定功能图标） */
        '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
          TABS.map(function (t) {
            return '<button class="btn btn-sm ' + (sbState.tab === t.k ? "btn-wax" : "") + '" data-sbtab="' + t.k + '" type="button" style="padding:4px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;">' +
              '<img src="' + esc(t.ico) + '" style="width:15px;height:15px;object-fit:contain;" alt="" />' +
              '<span>' + esc(t.l) + '</span>' +
            '</button>';
          }).join("") +
        '</div>' +

        /* 当前页签主体 */
        '<div>' + renderTabBody(vars) + '</div>' +
      '</div>';

    /* 事件绑定 */
    container.querySelectorAll("[data-sbtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        sbState.tab = b.getAttribute("data-sbtab");
        render(container);
      });
    });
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
            if (!sbState.editMode && (Number(ba.未分配点数) || 0) > 0) ba.未分配点数 -= 1;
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

    var qBag = container.querySelector("#sb-bag-q");
    if (qBag) qBag.addEventListener("input", function () { sbState.bagSearch = qBag.value; render(container); });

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
