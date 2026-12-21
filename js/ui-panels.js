/* ============================================================
   伊瑟利亚大陆 · Vellum 左翼工作台、设置弹层与角色创建向导
   100% 从零编写的纯羊皮纸 UI，直连 window.ST.store 与 window.ISERIA
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var SUB_MAP = {
    world: [
      { id: "codex", label: "大陆图鉴" },
      { id: "map", label: "K2 羊皮纸舆图" },
      { id: "news", label: "世界见闻 · 平行时空" },
      { id: "mainline", label: "纪元主线" }
    ],
    tree: [
      { id: "skills", label: "职业技能树 · 升级" },
      { id: "owned", label: "已习得 · 技能融合" },
      { id: "divine", label: "诸神信仰与神术" }
    ],
    people: [
      { id: "companions", label: "同伴栏" },
      { id: "relmap", label: "关系连线图" },
      { id: "heroes", label: "英灵功能 (殿/私聊/圆桌/逸闻)" },
      { id: "family", label: "家族 · 产业 · 领地" }
    ],
    dossier: [
      { id: "profile", label: "旅人档案" },
      { id: "bag", label: "行囊与装备" },
      { id: "advanced", label: "超凡（资质/加护/权能/奥义）" },
      { id: "track", label: "追踪账本" }
    ],
    director: [
      { id: "chat", label: "对话指令台" },
      { id: "prose", label: "正文修订" },
      { id: "stats", label: "数值与时空" },
      { id: "bag", label: "行囊管理" },
      { id: "planner", label: "剧情规划大师" },
      { id: "summary", label: "总结助手" },
      { id: "json", label: "变量总表" }
    ]
  };

  var uiState = {
    wing: "world",
    sub: { world: "codex", tree: "skills", people: "companions", dossier: "profile", director: "chat" },
    codexCat: "种族",
    profKey: "",
    mapRegion: "",
    mapPin: "",
    settingsTab: "api"
  };

  /* ---------------- Toast 与 通用弹层 ---------------- */
  function toast(title, msg, type, timeout) {
    var root = document.getElementById("toast-root");
    if (!root) return;
    var el = document.createElement("div");
    el.className = "toast-item" + (type ? " is-" + type : "");
    el.innerHTML = "<strong>" + esc(title || "提示") + "</strong><span>" + esc(msg || "") + "</span>";
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, timeout || 3600);
  }

  function openModal(title, bodyHtml, footHtml) {
    var mask = document.getElementById("modal-mask");
    var tEl = document.getElementById("modal-title");
    var bEl = document.getElementById("modal-body");
    var fEl = document.getElementById("modal-foot");
    if (!mask) return null;
    tEl.textContent = title || "";
    bEl.innerHTML = bodyHtml || "";
    if (footHtml) { fEl.innerHTML = footHtml; fEl.hidden = false; }
    else { fEl.innerHTML = ""; fEl.hidden = true; }
    mask.hidden = false;
    return { body: bEl, foot: fEl };
  }
  function closeModal() {
    var mask = document.getElementById("modal-mask");
    if (mask) mask.hidden = true;
  }

  /* ---------------- 顶栏状态同步 ---------------- */
  function syncTopbar() {
    var store = window.ST && window.ST.store;
    var chat = store && store.activeChat();
    var vars = (chat && chat.variables) || {};
    var wd = vars.世界 || {};
    var pc = vars.主角 || {}, bi = pc.基础信息 || {}, bs = pc.基础状态 || {}, ac = pc.资产与能力 || {};
    var tenObj = (vars.$flags && vars.$flags.紧张度) || { 当前值: 35, 等级: "暗流期" };

    var locEl = document.getElementById("tb-loc");
    if (locEl) locEl.innerHTML = "📍 <b>" + esc(wd.当前地点 || wd.当前位置 || "阿尔比恩 · 边境") + "</b>";
    var dateEl = document.getElementById("tb-date");
    if (dateEl) dateEl.innerHTML = "⏳ <b>" + esc([wd.日期 || "圣光历 1497", wd.时间 || ""].filter(Boolean).join(" · ")) + "</b>";
    var tenEl = document.getElementById("tb-tension");
    if (tenEl) tenEl.innerHTML = "🔥 " + esc(tenObj.等级 || "暗流期") + " <b>" + esc(tenObj.当前值 != null ? tenObj.当前值 : 35) + "</b>";

    var hpStr = (bs.HP && bs.HP.最大) ? (bs.HP.当前 + "/" + bs.HP.最大) : "—";
    var vitEl = document.getElementById("tb-vitals");
    if (vitEl) vitEl.innerHTML = esc(bi.姓名 || "未命名旅人") + " · <b>HP " + esc(hpStr) + "</b> · <b>" + esc(ac.货币 || "0金盾") + "</b>";

    var demo = !store || store.isDemo();
    var dot = document.getElementById("tb-api-dot");
    var lbl = document.getElementById("tb-api-label");
    if (dot) dot.classList.toggle("is-live", !demo);
    if (lbl) lbl.textContent = demo ? "配置接口" : "模型已连接";
  }

  /* ---------------- 左翼各子视图渲染 ---------------- */
  function renderCodex(body) {
    var codex = (window.ISERIA && window.ISERIA.CODEX) || {};
    var cats = Object.keys(codex);
    if (!cats.length) { body.innerHTML = '<div class="empty-box">暂无图鉴数据。</div>'; return; }
    if (cats.indexOf(uiState.codexCat) < 0) uiState.codexCat = cats[0];
    var list = codex[uiState.codexCat] || [];

    body.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' +
        cats.map(function (c) {
          return '<button class="btn btn-sm ' + (c === uiState.codexCat ? "btn-wax" : "") + '" data-ccat="' + esc(c) + '" type="button">' + esc(c) + ' <span style="opacity:0.75;">' + (codex[c] || []).length + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="grid-3">' +
        list.map(function (it) {
          return '<div class="card" style="margin:0;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">' +
              '<strong style="font-family:var(--serif);font-size:15px;">' + esc(it.name) + '</strong>' +
              '<span class="tag">' + esc(uiState.codexCat) + '</span>' +
            '</div>' +
            '<p style="font-size:12.5px;color:var(--ink-2);line-height:1.6;">' + esc(it.desc || "") + '</p>' +
          '</div>';
        }).join("") +
      '</div>';

    body.querySelectorAll("[data-ccat]").forEach(function (b) {
      b.addEventListener("click", function () { uiState.codexCat = b.getAttribute("data-ccat"); renderWing(); });
    });
  }

  function renderMap(body) {
    var M = window.ISERIA && window.ISERIA.MAPS;
    if (!M || !M.REGIONS) { body.innerHTML = '<div class="empty-box">暂无舆图数据。</div>'; return; }
    var regKeys = Object.keys(M.REGIONS);
    var curReg = uiState.mapRegion ? M.REGIONS[uiState.mapRegion] : null;
    var imgSrc = "assets/maps/" + (curReg ? curReg.img : (M.WORLD_IMG || "world")) + ".webp";
    var pts = curReg ? (curReg.pts || []) : (M.WORLD || []);
    var selPt = pts.find(function (p) { return p.n === uiState.mapPin; }) || pts[0] || null;

    body.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:11px;">' +
        '<button class="btn btn-sm ' + (!curReg ? "btn-wax" : "") + '" data-mreg="" type="button">伊瑟利亚全境</button>' +
        regKeys.map(function (k) {
          return '<button class="btn btn-sm ' + (uiState.mapRegion === k ? "btn-wax" : "") + '" data-mreg="' + esc(k) + '" type="button">' + esc(M.REGIONS[k].name) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="map-stage">' +
        '<img src="' + esc(imgSrc) + '" alt="K2 羊皮纸舆图" />' +
        pts.map(function (p) {
          return '<button class="map-pin ' + (selPt && selPt.n === p.n ? "is-active" : "") + '" style="left:' + p.x + '%;top:' + p.y + '%;" data-mpin="' + esc(p.n) + '" type="button">' + esc(p.n) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">' + esc(selPt ? selPt.n : (curReg ? curReg.name : "伊瑟利亚全境")) + '</span>' +
          '<span class="tag is-wax">' + esc(curReg ? curReg.meta : "K2 写实羊皮纸舆图") + '</span></div>' +
        '<p style="font-family:var(--serif);font-size:13.5px;color:var(--ink-1);line-height:1.75;">' + esc((selPt && selPt.d) || (curReg && curReg.desc) || "点击地图上的地标或上方势力书签，钻取各域详图与地标典志。") + '</p>' +
      '</div>';

    body.querySelectorAll("[data-mreg]").forEach(function (b) {
      b.addEventListener("click", function () { uiState.mapRegion = b.getAttribute("data-mreg"); uiState.mapPin = ""; renderWing(); });
    });
    body.querySelectorAll("[data-mpin]").forEach(function (b) {
      b.addEventListener("click", function () {
        var name = b.getAttribute("data-mpin");
        if (!curReg) {
          var hitKey = regKeys.find(function (k) { return M.REGIONS[k].name === name || name.includes(M.REGIONS[k].name.slice(0, 2)); });
          if (hitKey) { uiState.mapRegion = hitKey; uiState.mapPin = ""; renderWing(); return; }
        }
        uiState.mapPin = name;
        renderWing();
      });
    });
  }

  function renderMainline(body, vars) {
    var ml = vars.主线 || {};
    var tasks = (vars.主角 && vars.主角.任务) || {};
    var tNames = Object.keys(tasks).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var doneList = Array.isArray(ml.已完成) ? ml.已完成 : [];

    body.innerHTML =
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">当前主线阶段</span><span class="tag is-wax">纪元轨迹</span></div>' +
        '<div style="font-family:var(--serif);font-size:16px;font-weight:700;color:var(--wax);margin-bottom:5px;">' + esc(ml.阶段 || "旅途初启 · 自由探索") + '</div>' +
        '<p style="font-size:13px;color:var(--ink-1);">' + esc(ml.目标 || "随着你在右侧正文流中的抉择与历险，主线阶段目标将由世界因果自然确立。") + '</p>' +
        (doneList.length ? '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;">' + doneList.map(function (x) { return '<span class="tag is-forest">✓ ' + esc(String(x)) + '</span>'; }).join("") + '</div>' : '') +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">当前任务清单</span><span class="tag">' + tNames.length + ' 项</span></div>' +
        (!tNames.length
          ? '<div class="empty-box">暂无登记中的任务。</div>'
          : '<div class="grid-2">' + tNames.map(function (nm) {
              var q = tasks[nm] || {};
              return '<div class="card" style="margin:0;padding:11px 13px;background:var(--paper-1);">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px;"><strong>' + esc(nm) + '</strong><span class="tag is-wax">' + esc(q.状态 || "进行中") + '</span></div>' +
                '<div style="font-size:12px;color:var(--ink-2);">' + esc(q.描述 || q.目标 || q.内容 || "") + '</div></div>';
            }).join("") + '</div>') +
      '</div>';
  }

  function renderSkillTree(body, vars) {
    var PROFS = (window.ISERIA && window.ISERIA.PROFESSIONS) || {};
    var keys = Object.keys(PROFS);
    if (!keys.length) { body.innerHTML = '<div class="empty-box">暂无职业技能树数据。</div>'; return; }
    if (!uiState.profKey || !PROFS[uiState.profKey]) uiState.profKey = keys[0];
    var cur = PROFS[uiState.profKey];
    var owned = (vars.主角 && vars.主角.资产与能力 && vars.主角.资产与能力.角色技能) || {};
    var freeAttr = Number((vars.主角 && vars.主角.基础属性 && vars.主角.基础属性.未分配点数) || 0);
    var freeJob = Number((vars.主角 && vars.主角.基础状态 && vars.主角.基础状态.待分配职业等级) || 0);

    body.innerHTML =
      ((freeAttr > 0 || freeJob > 0)
        ? '<div class="card" style="background:#fffaf0;border-color:var(--wax);">' +
            '<div class="card-head"><span class="card-title" style="color:var(--wax);">✦ 升级分配中心</span>' +
            '<span class="tag is-wax">待分配属性 ' + freeAttr + ' 点 · 待分配职业等级 ' + freeJob + ' 级</span></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (freeAttr > 0 ? ["力量", "敏捷", "体质", "智力", "感知", "魅力"].map(function (ak) { return '<button class="btn btn-sm" data-upattr="' + ak + '" type="button">' + ak + ' +1</button>'; }).join("") : "") +
              (freeJob > 0 ? '<button class="btn btn-sm btn-wax" data-upjob="' + esc(uiState.profKey) + '" type="button">提升「' + esc(uiState.profKey) + '」+1级</button>' : "") +
            '</div></div>'
        : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:13px;">' +
        keys.map(function (k) {
          return '<button class="btn btn-sm ' + (k === uiState.profKey ? "btn-wax" : "") + '" data-prof="' + esc(k) + '" type="button">' + esc(k) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="card" style="padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<div><strong style="font-family:var(--serif);font-size:16px;color:var(--wax);">' + esc(uiState.profKey) + '</strong> <span class="tag">' + esc(cur.tree || "") + '</span></div>' +
        '<div style="font-size:12px;color:var(--ink-2);">核心属性：<b>' + esc(cur.key || "—") + '</b> · 消耗：<b>' + esc(cur.res || "—") + '</b> · 生命骰：<b>' + esc(cur.dice || "—") + '</b> · 点击节点直接习得</div>' +
      '</div>' +
      (cur.tiers || []).map(function (tier) {
        return '<div class="tree-tier">' +
          '<div class="tree-tier-head"><span>' + esc(tier.level) + ' 阶 · 枝干</span><span class="tag">' + esc(tier.label || "") + '</span></div>' +
          '<div class="grid-2">' +
            (tier.nodes || []).map(function (nd) {
              var name = nd.name || nd.n || "";
              var desc = nd.desc || nd.d || "";
              var isOwned = !!owned[name];
              return '<button class="tree-node ' + (isOwned ? "is-owned" : "") + '" data-learnskill="' + esc(name) + '" data-learndesc="' + esc(desc) + '" type="button">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(name) + '</strong>' +
                (isOwned ? '<span class="tag is-forest">已习得</span>' : '<span class="tag">' + esc(nd.cost != null ? nd.cost + "点 · 点击习得" : "点击习得") + '</span>') + '</div>' +
                '<p>' + esc(desc) + '</p></button>';
            }).join("") +
          '</div></div>';
      }).join("");

    body.querySelectorAll("[data-prof]").forEach(function (b) {
      b.addEventListener("click", function () { uiState.profKey = b.getAttribute("data-prof"); renderWing(); });
    });
    body.querySelectorAll("[data-learnskill]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var nm = b.getAttribute("data-learnskill"), ds = b.getAttribute("data-learndesc");
        var st = window.ST && window.ST.store, ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || window.ST.initialStatData());
        next.主角 = next.主角 || {}; next.主角.资产与能力 = next.主角.资产与能力 || {}; next.主角.资产与能力.角色技能 = next.主角.资产与能力.角色技能 || {};
        if (next.主角.资产与能力.角色技能[nm]) { toast("已掌握", "你已经习得了「" + nm + "」。", "info"); return; }
        next.主角.资产与能力.角色技能[nm] = { 等级: 1, 来源: uiState.profKey, 描述: ds };
        await st.setChatVariables(next, ch);
        toast("技艺习得", "已掌握「" + nm + "」并同步至战斗轮力量清单！", "success");
      });
    });
    body.querySelectorAll("[data-upattr]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var ak = b.getAttribute("data-upattr"), st = window.ST && window.ST.store, ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || {});
        if (!next.主角 || !next.主角.基础属性 || (Number(next.主角.基础属性.未分配点数) || 0) <= 0) return;
        next.主角.基础属性[ak] = (Number(next.主角.基础属性[ak]) || 10) + 1;
        next.主角.基础属性.未分配点数 -= 1;
        await st.setChatVariables(next, ch);
        toast("属性提升", ak + " +1。", "success");
      });
    });
    body.querySelectorAll("[data-upjob]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var jk = b.getAttribute("data-upjob"), st = window.ST && window.ST.store, ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || {});
        if (!next.主角 || !next.主角.基础状态 || (Number(next.主角.基础状态.待分配职业等级) || 0) <= 0) return;
        next.主角.基础状态.职业信息 = next.主角.基础状态.职业信息 || {};
        var curJ = next.主角.基础状态.职业信息[jk] || (next.主角.基础状态.职业信息[jk] = { 等级: 0 });
        curJ.等级 = (Number(curJ.等级) || 0) + 1;
        next.主角.基础状态.待分配职业等级 -= 1;
        await st.setChatVariables(next, ch);
        toast("职业晋升", jk + " 升至 Lv." + curJ.等级 + "。", "success");
      });
    });
  }

  function renderOwnedSkills(body, vars) {
    var ac = (vars.主角 && vars.主角.资产与能力) || {};
    var groups = [
      { title: "角色技能 / 武技", map: ac.角色技能 || {} },
      { title: "魔法栏", map: ac.魔法栏 || {} },
      { title: "神术栏", map: ac.神术栏 || {} }
    ];
    var skillNames = Object.keys(ac.角色技能 || {}).filter(function (k) { return k && k.charAt(0) !== "_"; });
    body.innerHTML = groups.map(function (g) {
      var names = Object.keys(g.map).filter(function (k) { return k && k.charAt(0) !== "_"; });
      return '<div class="card"><div class="card-head"><span class="card-title">' + g.title + '</span><span class="tag">' + names.length + ' 项</span></div>' +
        (!names.length
          ? '<div class="empty-box" style="padding:14px;">尚未习得此类别技艺。</div>'
          : '<div class="grid-2">' + names.map(function (nm) {
              var sk = g.map[nm];
              var desc = typeof sk === "string" ? sk : (sk && (sk.描述 || sk.说明 || "")) || "";
              var lv = (sk && sk.等级) ? ("Lv." + sk.等级) : "";
              return '<div class="tree-node is-owned"><div style="display:flex;justify-content:space-between;"><strong>' + esc(nm) + '</strong><span class="tag">' + esc(lv) + '</span></div><p>' + esc(desc) + '</p></div>';
            }).join("") + '</div>') +
      '</div>';
    }).join("") +
    '<div class="card"><div class="card-head"><span class="card-title">🧩 技能融合工坊（原卡 1:1 移植）</span><span class="tag is-wax">两技融新招</span></div>' +
      (skillNames.length < 2
        ? '<div class="empty-box" style="padding:13px;">习得至少 2 项角色技能后，可在此将两项基础技融合推演为全新进阶战技！</div>'
        : '<form id="skill-fuse-form" class="grid-3" style="align-items:end;">' +
            '<div class="field"><label>技能一</label><select name="s1">' + skillNames.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>技能二</label><select name="s2">' + skillNames.map(function (s, i) { return '<option' + (i === 1 ? " selected" : "") + '>' + esc(s) + '</option>'; }).join("") + '</select></div>' +
            '<button class="btn btn-wax" type="submit">✦ 融合推演新技能</button>' +
          '</form>') +
    '</div>';

    var fuseForm = body.querySelector("#skill-fuse-form");
    if (fuseForm) {
      fuseForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var fd = new FormData(fuseForm), s1 = String(fd.get("s1")), s2 = String(fd.get("s2"));
        if (s1 === s2) { toast("请选择两项不同技能", "同一技能无法自我融合。", "info"); return; }
        var st = window.ST && window.ST.store, ch = st && st.activeChat();
        if (!ch) return;
        var settings = st.state.settings || {};
        var hasApi = !!(settings.api && String(settings.api.apiKey || "").trim());
        var newName = s1.slice(0, 2) + s2.slice(-2) + "·合击", newDesc = "由「" + s1 + "」与「" + s2 + "」融会贯通而成的进阶战技。";
        if (hasApi) {
          try {
            var router = window.ST.createApiRouter(settings.api), raw = "";
            await window.ST.sendStream(router, {
              task: "story",
              messages: [{ role: "user", content: "将西幻 RPG 技能「" + s1 + "」与「" + s2 + "」融合为一项全新中级技能，仅返回 JSON：{ \"name\": \"4~8字新技能名\", \"desc\": \"50字以内实用战斗效果与消耗\" }" }],
              onChunk: function (d) { raw += d; }
            });
            var m = raw.match(/\{[\s\S]*\}/);
            if (m) { var obj = JSON.parse(m[0]); if (obj.name) { newName = obj.name; newDesc = obj.desc || newDesc; } }
          } catch (err) {}
        }
        var next = window.ST.clone(ch.variables || {});
        next.主角.资产与能力.角色技能[newName] = { 等级: 2, 来源: "技能融合(" + s1 + "+" + s2 + ")", 描述: newDesc };
        await st.setChatVariables(next, ch);
        toast("技能融合成功", "领悟新战技「" + newName + "」！", "success");
      });
    }
  }

  function renderDivine(body, vars) {
    var gods = (window.ISERIA && window.ISERIA.GODS) || [];
    var faith = (vars.主角 && vars.主角.基础信息 && vars.主角.基础信息.信仰) || "未誓约";
    var fp = (vars.主角 && vars.主角.基础状态 && vars.主角.基础状态.信仰之池) || { 当前: 0, 最大: 0 };
    body.innerHTML =
      '<div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
        '<div><div style="font-size:11.5px;color:var(--ink-3);">当前信仰誓约</div><strong style="font-family:var(--serif);font-size:17px;color:var(--wax);">' + esc(faith) + '</strong></div>' +
        '<div><span class="tag is-navy">信仰之池：' + (fp.当前 || 0) + ' / ' + (fp.最大 || 0) + '</span></div>' +
      '</div>' +
      '<div class="grid-auto">' +
        gods.map(function (g) {
          var img = "assets/gods/" + g.id + ".webp";
          return '<div class="portrait-card" data-god="' + esc(g.id) + '">' +
            '<div class="p-img"><img src="' + esc(img) + '" alt="' + esc(g.name) + '" loading="lazy" /><span class="p-badge">' + esc(g.domain || "") + '</span></div>' +
            '<div class="p-body"><div class="p-name">' + esc(g.name) + '</div><div class="p-sub">' + esc(g.followers || "") + '</div></div>' +
          '</div>';
        }).join("") +
      '</div>';

    body.querySelectorAll("[data-god]").forEach(function (c) {
      c.addEventListener("click", function () {
        var g = gods.find(function (x) { return x.id === c.getAttribute("data-god"); });
        if (!g) return;
        openModal(g.name, '<div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;">' +
          '<img src="assets/gods/' + esc(g.id) + '.webp" style="width:150px;height:150px;border-radius:10px;object-fit:cover;border:2px solid var(--bronze);" />' +
          '<div style="flex:1;min-width:220px;"><p style="margin-bottom:8px;"><span class="tag is-wax">' + esc(g.domain) + '</span> <span class="tag">' + esc(g.followers || "") + '</span></p>' +
          '<p style="font-family:var(--serif);font-size:14.5px;line-height:1.8;">' + esc(g.desc || "") + '</p></div></div>');
      });
    });
  }

  function renderCompanions(body, vars) {
    var groups = [
      { title: "同行同伴", obj: vars.同伴 || {} },
      { title: "契约兽与召唤物", obj: Object.assign({}, vars.契约兽 || {}, vars.召唤物 || {}) },
      { title: "结识的主要 NPC", obj: vars.主要NPC || {} }
    ];
    body.innerHTML = groups.map(function (g) {
      var names = Object.keys(g.obj).filter(function (k) { return k && k.charAt(0) !== "_" && k.charAt(0) !== "$"; });
      return '<div class="card"><div class="card-head"><span class="card-title">' + g.title + '</span><span class="tag">' + names.length + ' 位</span></div>' +
        (!names.length
          ? '<div class="empty-box" style="padding:14px;">旅途中尚未结识或记录此栏人物。</div>'
          : '<div class="grid-2">' + names.map(function (nm) {
              var u = g.obj[nm] || {};
              var hp = u.基础状态 && u.基础状态.HP ? (u.基础状态.HP.当前 + "/" + u.基础状态.HP.最大) : "";
              return '<div class="card" style="margin:0;padding:11px 13px;background:var(--paper-1);">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px;"><strong style="font-family:var(--serif);font-size:15px;">' + esc(u.姓名 || nm) + '</strong><span class="tag is-wax">' + esc(u.身份 || u.关系 || "同行者") + '</span></div>' +
                '<div style="font-size:12px;color:var(--ink-2);">' + esc([u.状态, hp ? ("HP " + hp) : "", u.好感度 != null ? ("好感 " + u.好感度) : ""].filter(Boolean).join(" · ")) + '</div>' +
                (u.备注 || u.描述 ? '<div style="font-size:12px;color:var(--ink-2);margin-top:4px;">' + esc(String(u.备注 || u.描述).slice(0, 90)) + '</div>' : '') +
              '</div>';
            }).join("") + '</div>') +
      '</div>';
    }).join("");
  }

  function renderHeroes(body, vars) {
    var heroes = (window.ISERIA && window.ISERIA.HEROES) || [];
    var curHero = (vars.英灵 && vars.英灵.名称) || "";
    var AWAKEN_IDS = { erika: 1, ilya: 1, kori: 1, lilith: 1 };

    body.innerHTML =
      (curHero ? '<div class="card" style="padding:10px 14px;display:flex;justify-content:space-between;"><span>当前缔结英灵：<strong style="color:var(--wax);font-family:var(--serif);">' + esc(curHero) + '</strong></span><span class="tag is-wax">残响 ' + esc((vars.英灵 && vars.英灵.残响之力) || 0) + ' / 100</span></div>' : '') +
      '<div class="grid-auto">' +
        heroes.map(function (h) {
          return '<div class="portrait-card" data-hid="' + esc(h.id) + '">' +
            '<div class="p-img"><img src="' + esc(h.img) + '" alt="' + esc(h.name) + '" loading="lazy" />' +
            '<span class="p-badge">' + esc(h.epithet || h.role || "英灵") + '</span></div>' +
            '<div class="p-body"><div class="p-name">' + esc(h.name) + '</div><div class="p-sub">' + esc(h.title || "") + '</div></div>' +
          '</div>';
        }).join("") +
      '</div>';

    body.querySelectorAll("[data-hid]").forEach(function (c) {
      c.addEventListener("click", function () {
        var h = heroes.find(function (x) { return x.id === c.getAttribute("data-hid"); });
        if (!h) return;
        var hasAw = !!AWAKEN_IDS[h.id];
        var aw = false;
        var m = openModal(h.name + " · " + (h.title || ""),
          '<div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap;">' +
            '<img id="m-hero-img" src="' + esc(h.img) + '" style="width:170px;height:170px;border-radius:10px;object-fit:cover;object-position:top;border:2px solid var(--bronze);" />' +
            '<div style="flex:1;min-width:220px;">' +
              '<div style="margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;"><span class="tag is-wax">' + esc(h.epithet || "") + '</span><span class="tag">' + esc(h.role || "") + '</span></div>' +
              '<p style="font-family:var(--serif);font-size:14px;line-height:1.8;margin-bottom:10px;">' + esc(h.desc || "") + '</p>' +
              (Array.isArray(h.skills) ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">' + h.skills.map(function (sk) { return '<span class="tag is-navy">' + esc(sk) + '</span>'; }).join("") + '</div>' : '') +
              (hasAw ? '<button class="btn btn-sm btn-wax" id="m-hero-aw" type="button">切换觉醒立绘</button>' : '') +
            '</div></div>');
        if (m && hasAw) {
          var awBtn = m.body.querySelector("#m-hero-aw");
          awBtn.addEventListener("click", function () {
            aw = !aw;
            m.body.querySelector("#m-hero-img").src = aw ? ("assets/heroes/awaken/" + h.id + ".webp") : h.img;
            awBtn.textContent = aw ? "切回常驻立绘" : "切换觉醒立绘";
          });
        }
      });
    });
  }

  function renderFamily(body, vars) {
    var fam = vars.家族 || {};
    var members = (fam.成员 && typeof fam.成员 === "object") ? fam.成员 : {};
    var mNames = Object.keys(members).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var inds = (vars.产业 && typeof vars.产业 === "object") ? vars.产业 : {};
    var iNames = Object.keys(inds).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var trt = (vars.领地 && typeof vars.领地 === "object") ? vars.领地 : {};
    var tKeys = Object.keys(trt).filter(function (k) { return k && k.charAt(0) !== "_"; });

    body.innerHTML =
      '<div class="grid-4" style="margin-bottom:14px;">' +
        '<div class="card" style="margin:0;padding:11px 13px;"><div style="font-size:11px;color:var(--ink-3);">家族名号</div><strong style="font-family:var(--serif);font-size:17px;color:var(--wax);">' + esc(fam.名称 || fam.家族名 || "尚未立族") + '</strong></div>' +
        '<div class="card" style="margin:0;padding:11px 13px;"><div style="font-size:11px;color:var(--ink-3);">家族成员</div><strong style="font-family:var(--serif);font-size:17px;">' + mNames.length + ' 人</strong></div>' +
        '<div class="card" style="margin:0;padding:11px 13px;"><div style="font-size:11px;color:var(--ink-3);">家族公账</div><strong style="font-family:var(--serif);font-size:17px;">' + esc(fam.公账 || fam.家族资产 || "—") + '</strong></div>' +
        '<div class="card" style="margin:0;padding:11px 13px;"><div style="font-size:11px;color:var(--ink-3);">产业 / 领地</div><strong style="font-family:var(--serif);font-size:17px;">' + iNames.length + ' 产 · ' + tKeys.length + ' 域</strong></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><span class="card-title">家族谱系与子辈培养</span><button class="btn btn-sm" id="fam-go-dir" type="button">在导演室编辑</button></div>' +
        (!mNames.length
          ? '<div class="empty-box" style="padding:14px;">尚未登记家族成员。可在剧情中立族结亲，或在「世界意识 · 导演室」直接录入家族成员。</div>'
          : '<div class="grid-2">' + mNames.map(function (nm) {
              var m = members[nm] || {};
              var plan = m.培养计划 && typeof m.培养计划 === "object" ? m.培养计划 : null;
              return '<div class="card" style="margin:0;padding:11px 13px;background:var(--paper-1);">' +
                '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong style="font-family:var(--serif);">' + esc(nm) + '</strong><span class="tag is-wax">' + esc([m.称谓, m.世代].filter(Boolean).join(" · ") || "族人") + '</span></div>' +
                '<div style="font-size:12px;color:var(--ink-2);">' + esc([m.种族, m.性别, m.存亡 || "在世", m.等阶, m.所在地].filter(Boolean).join(" · ")) + '</div>' +
                (plan ? '<div style="font-size:12px;color:var(--wax);margin-top:4px;">培养方向：' + esc(plan.方向 || plan.期望职业 || "自由成长") + '（进度 ' + (Number(plan.成长进度) || 0) + '/100）</div>' : '') +
              '</div>';
            }).join("") + '</div>') +
      '</div>' +
      '<div class="card"><div class="card-head"><span class="card-title">名下产业与领地封邑</span></div>' +
        (!iNames.length && !tKeys.length
          ? '<div class="empty-box" style="padding:14px;">尚未拥有名下产业或封邑领地。</div>'
          : '<div class="grid-2">' +
              iNames.map(function (nm) {
                var ind = inds[nm] || {};
                return '<div class="card" style="margin:0;padding:11px 13px;background:var(--paper-1);"><strong>' + esc(nm) + '</strong> <span class="tag">产业</span><div style="font-size:12px;color:var(--ink-2);margin-top:3px;">所在：' + esc(ind.所在地 || "—") + ' · 收益：' + esc(String(ind.每期收益 || ind.收益 || "—")) + '</div></div>';
              }).join("") +
              tKeys.map(function (k) {
                var v = trt[k];
                return '<div class="card" style="margin:0;padding:11px 13px;background:var(--paper-1);"><strong>' + esc(k) + '</strong> <span class="tag is-forest">领地</span><div style="font-size:12px;color:var(--ink-2);margin-top:3px;">' + esc(typeof v === "object" ? JSON.stringify(v) : String(v)) + '</div></div>';
              }).join("") +
            '</div>') +
      '</div>';

    var goDir = body.querySelector("#fam-go-dir");
    if (goDir) goDir.addEventListener("click", function () { openWing("director", "json"); });
  }

  function renderProfile(body, vars) {
    var pc = vars.主角 || {}, bi = pc.基础信息 || {}, bs = pc.基础状态 || {}, ba = pc.基础属性 || {}, ac = pc.资产与能力 || {};
    var hp = bs.HP || { 当前: 0, 最大: 0 }, mp = bs.MP || { 当前: 0, 最大: 0 }, sp = bs.SP || { 当前: 0, 最大: 0 };
    var pct = function (a, b) { return b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0; };
    var attrKeys = (window.ISERIA && window.ISERIA.ATTR_KEYS) || ["力量", "敏捷", "体质", "智力", "感知", "魅力"];
    var jobs = bs.职业信息 && typeof bs.职业信息 === "object" ? Object.keys(bs.职业信息).map(function (k) { return k + " Lv." + ((bs.职业信息[k] && bs.职业信息[k].等级) || 1); }).join(" / ") : "尚未转职";

    body.innerHTML =
      '<div class="card">' +
        '<div style="display:flex;gap:15px;align-items:center;margin-bottom:14px;flex-wrap:wrap;">' +
          '<img src="assets/npc/lance.webp" alt="旅人" style="width:84px;height:84px;border-radius:10px;object-fit:cover;border:2px solid var(--bronze);" />' +
          '<div style="flex:1;min-width:200px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><strong style="font-family:var(--serif);font-size:20px;">' + esc(bi.姓名 || "未命名旅人") + '</strong><span class="tag is-wax">' + esc(pc.等阶 || "凡人") + '</span><span class="tag">Lv.' + esc(bs.总等级 || 1) + '</span></div>' +
            '<div style="font-size:12.5px;color:var(--ink-2);margin-top:4px;">' + esc([bi.种族 || "人类", bi.性别 || "", bi.年龄 ? (bi.年龄 + "岁") : "", jobs].filter(Boolean).join(" · ")) + '</div>' +
            '<div style="font-size:12px;color:var(--ink-3);margin-top:3px;">货币：' + esc(ac.货币 || "0金盾") + ' · 信仰：' + esc(bi.信仰 || "未誓约") + '</div>' +
          '</div>' +
          '<button class="btn btn-sm" id="prof-go-dir" type="button">导演室直改</button>' +
        '</div>' +
        '<div class="bar-row"><div class="bar-row-top"><span>生命 HP</span><b>' + (hp.当前 || 0) + ' / ' + (hp.最大 || 0) + '</b></div><div class="bar-track"><div class="bar-fill bar-hp" style="width:' + pct(hp.当前, hp.最大) + '%"></div></div></div>' +
        '<div class="bar-row"><div class="bar-row-top"><span>魔力 MP</span><b>' + (mp.当前 || 0) + ' / ' + (mp.最大 || 0) + '</b></div><div class="bar-track"><div class="bar-fill bar-mp" style="width:' + pct(mp.当前, mp.最大) + '%"></div></div></div>' +
        '<div class="bar-row"><div class="bar-row-top"><span>体力 SP</span><b>' + (sp.当前 || 0) + ' / ' + (sp.最大 || 0) + '</b></div><div class="bar-track"><div class="bar-fill bar-sp" style="width:' + pct(sp.当前, sp.最大) + '%"></div></div></div>' +
        '<div class="grid-6" style="margin-top:14px;">' +
          attrKeys.map(function (k) {
            var val = Number(ba[k]) || 10;
            var mod = Math.floor((val - 10) / 2);
            return '<div style="text-align:center;padding:9px 4px;border-radius:8px;background:var(--paper-1);border:1px solid var(--line);">' +
              '<div style="font-size:11px;color:var(--ink-3);">' + k + '</div>' +
              '<div style="font-family:var(--serif);font-size:20px;font-weight:700;">' + val + '</div>' +
              '<div style="font-size:11px;color:var(--forest);font-weight:700;">' + (mod >= 0 ? "+" + mod : mod) + '</div></div>';
          }).join("") +
        '</div>' +
      '</div>';

    body.querySelector("#prof-go-dir").addEventListener("click", function () { openWing("director", "stats"); });
  }

  function renderBag(body, vars) {
    var ac = (vars.主角 && vars.主角.资产与能力) || {};
    var eq = ac.装备栏 || {};
    var inv = ac.物品栏 || {};
    var eqSlots = Object.keys(eq).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var invNames = Object.keys(inv).filter(function (k) { return k && k.charAt(0) !== "_"; });

    body.innerHTML =
      '<div class="card"><div class="card-head"><span class="card-title">当前穿戴装备</span><button class="btn btn-sm" id="bag-go-dir" type="button">去导演室增删装备</button></div>' +
        (!eqSlots.length
          ? '<div class="empty-box" style="padding:14px;">尚未穿戴装备。</div>'
          : '<div class="grid-3">' + eqSlots.map(function (sl) {
              var e = eq[sl];
              var nm = typeof e === "string" ? e : (e && (e.物品名 || e.name)) || "";
              return '<div class="tree-node is-owned"><div style="font-size:11px;color:var(--wax);">' + esc(sl) + '</div><strong>' + esc(nm) + '</strong></div>';
            }).join("") + '</div>') +
      '</div>' +
      '<div class="card"><div class="card-head"><span class="card-title">随身行囊</span><span class="tag">' + invNames.length + ' 种 · ' + esc(ac.货币 || "0金盾") + '</span></div>' +
        (!invNames.length
          ? '<div class="empty-box" style="padding:14px;">行囊空空如也。</div>'
          : '<div class="grid-2">' + invNames.map(function (nm) {
              var it = inv[nm] || {};
              var cnt = typeof it === "object" ? (Number(it.数量) || 1) : 1;
              return '<div class="card" style="margin:0;padding:10px 12px;background:var(--paper-1);">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(nm) + '</strong><span class="tag is-wax">×' + cnt + '</span></div>' +
                '<div style="font-size:12px;color:var(--ink-2);margin-top:3px;">' + esc((it && (it.其它说明 || it.描述)) || "") + '</div></div>';
            }).join("") + '</div>') +
      '</div>';

    body.querySelector("#bag-go-dir").addEventListener("click", function () { openWing("director", "bag"); });
  }

  /* ---------------- 左翼主调度 ---------------- */
  function renderWing() {
    syncTopbar();
    var tabs = document.querySelectorAll("#wing-tabs .wing-tab");
    tabs.forEach(function (t) { t.classList.toggle("is-active", t.getAttribute("data-wing") === uiState.wing); });

    var subs = SUB_MAP[uiState.wing] || [];
    var curSub = uiState.sub[uiState.wing] || (subs[0] && subs[0].id);
    var subbar = document.getElementById("wing-subbar");
    subbar.innerHTML = subs.map(function (s) {
      return '<button class="sub-pill ' + (s.id === curSub ? "is-active" : "") + '" data-sub="' + esc(s.id) + '" type="button">' + esc(s.label) + '</button>';
    }).join("");
    subbar.querySelectorAll("[data-sub]").forEach(function (b) {
      b.addEventListener("click", function () { uiState.sub[uiState.wing] = b.getAttribute("data-sub"); renderWing(); });
    });

    var body = document.getElementById("wing-body");
    var store = window.ST && window.ST.store;
    var chat = store && store.activeChat();
    var vars = (chat && chat.variables) || (window.ST && window.ST.initialStatData ? window.ST.initialStatData() : {});

    if (uiState.wing === "director") {
      if (curSub === "planner" && window.CHRONICLE_TOOLS) { window.CHRONICLE_TOOLS.renderPlanner(body); return; }
      if (curSub === "summary" && window.CHRONICLE_TOOLS) { window.CHRONICLE_TOOLS.renderSummary(body); return; }
      if (window.DIRECTOR_ROOM) { window.DIRECTOR_ROOM.render(body, curSub); return; }
    }
    if (uiState.wing === "world") {
      if (curSub === "codex") renderCodex(body);
      else if (curSub === "map") renderMap(body);
      else if (curSub === "news" && window.STATUS_SYSTEMS) window.STATUS_SYSTEMS.renderWorldNews(body, vars);
      else renderMainline(body, vars);
    } else if (uiState.wing === "tree") {
      if (curSub === "skills") renderSkillTree(body, vars);
      else if (curSub === "owned") renderOwnedSkills(body, vars);
      else renderDivine(body, vars);
    } else if (uiState.wing === "people") {
      if (curSub === "companions") renderCompanions(body, vars);
      else if (curSub === "relmap" && window.STATUS_SYSTEMS) window.STATUS_SYSTEMS.renderRelationMap(body, vars);
      else if (curSub === "heroes" && window.HERO_SPIRIT) window.HERO_SPIRIT.render(body);
      else if (curSub === "heroes") renderHeroes(body, vars);
      else if (window.STATUS_SYSTEMS) window.STATUS_SYSTEMS.renderFamilyEmpire(body, vars);
      else renderFamily(body, vars);
    } else if (uiState.wing === "dossier") {
      if (curSub === "profile") renderProfile(body, vars);
      else if (curSub === "bag") renderBag(body, vars);
      else if (curSub === "advanced" && window.STATUS_SYSTEMS) window.STATUS_SYSTEMS.renderAdvanced(body, vars);
      else if (curSub === "track" && window.STATUS_SYSTEMS) window.STATUS_SYSTEMS.renderTrackLedger(body, vars);
      else renderBag(body, vars);
    }
  }

  function openWing(wing, sub) {
    uiState.wing = wing;
    if (sub) uiState.sub[wing] = sub;
    document.body.classList.add("mob-left");
    renderWing();
  }

  /* ---------------- 弹层 1：设置与接口（彻底告别 inline 乱麻与叙述者） ---------------- */
  function openSettingsModal() {
    var store = window.ST && window.ST.store;
    if (!store) return;
    var s = store.state.settings || {};
    var api = s.api || {};
    var books = store.state.lorebooks || [];
    var activeBookIds = new Set(s.activeLorebookIds || []);
    var chats = store.state.chats || [];
    var activeChatId = store.state.activeChatId;
    var P = window.ST && window.ST.PRESET_PROFILE;
    var nv = P ? P.narrativeOf(s) : null;

    var tabBar =
      '<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm ' + (uiState.settingsTab === "api" ? "btn-wax" : "") + '" data-stab="api" type="button">模型接口</button>' +
        '<button class="btn btn-sm ' + (uiState.settingsTab === "preset" ? "btn-wax" : "") + '" data-stab="preset" type="button">预设规则策展</button>' +
        '<button class="btn btn-sm ' + (uiState.settingsTab === "books" ? "btn-wax" : "") + '" data-stab="books" type="button">世界书 (' + activeBookIds.size + '/' + books.length + ')</button>' +
        '<button class="btn btn-sm ' + (uiState.settingsTab === "saves" ? "btn-wax" : "") + '" data-stab="saves" type="button">旅途存档 (' + chats.length + ')</button>' +
      '</div>';

    var content = "";
    if (uiState.settingsTab === "api") {
      content =
        '<form id="set-api-form" class="card">' +
          '<div class="card-head"><span class="card-title">OpenAI 兼容接口配置</span><span class="tag is-wax">本地加密存储</span></div>' +
          '<div class="grid-2" style="margin-bottom:12px;">' +
            '<div class="field"><label>API Base URL</label><input name="baseUrl" value="' + esc(api.baseUrl || "https://api.openai.com/v1") + '" placeholder="https://.../v1" /></div>' +
            '<div class="field"><label>模型名称（Model）</label><input name="model" value="' + esc(api.model || "") + '" placeholder="如：gemini-2.5-pro / gpt-4o" /></div>' +
            '<div class="field" style="grid-column:1/-1;"><label>API Key</label><input type="password" name="apiKey" value="' + esc(api.apiKey || "") + '" placeholder="sk-..." /></div>' +
            '<div class="field"><label>玩家称呼</label><input name="userName" value="' + esc(s.userName || "旅人") + '" /></div>' +
            '<div class="field"><label>思考过程显示</label><select name="thinkingDisplay"><option value="fold"' + (s.thinkingDisplay === "fold" ? " selected" : "") + '>默认折叠</option><option value="inline"' + (s.thinkingDisplay === "inline" ? " selected" : "") + '>展开显示</option><option value="hide"' + (s.thinkingDisplay === "hide" ? " selected" : "") + '>隐藏</option></select></div>' +
          '</div>' +
          '<div style="text-align:right;"><button class="btn btn-wax" type="submit">保存接口配置</button></div>' +
        '</form>';
    } else if (uiState.settingsTab === "preset" && P && nv) {
      content =
        '<div class="card"><div class="card-head"><span class="card-title">叙事预设策展（无叙述者干扰 · 关闭项零注入）</span><span class="tag is-wax">约 ' + esc(window.ST.presetCharCount ? window.ST.presetCharCount(s) : "—") + ' 字/回合</span></div>' +
          '<div class="grid-2" style="margin-bottom:14px;">' +
            P.singles.map(function (g) {
              return '<div class="field"><label>' + esc(g.label) + '</label><select data-psingle="' + esc(g.key) + '">' +
                g.items.map(function (it) {
                  return '<option value="' + esc(it.id) + '"' + (nv.style[g.key] === it.id ? " selected" : "") + '>' + esc(it.name) + '（' + it.chars + '字）</option>';
                }).join("") + '</select></div>';
            }).join("") +
          '</div>' +
          P.toggles.map(function (g) {
            return '<div style="margin-bottom:12px;"><div style="font-family:var(--serif);font-weight:700;color:var(--wax);margin-bottom:6px;">' + esc(g.label) + '</div>' +
              '<div class="grid-2">' +
                g.items.map(function (it) {
                  var on = it.locked ? true : nv.toggles[it.id] !== false;
                  return '<label class="bag-edit-row" style="margin:0;cursor:pointer;"><span><strong style="font-size:12.5px;">' + esc(it.name) + '</strong> <small style="color:var(--ink-3);">' + it.chars + '字</small></span>' +
                    '<input type="checkbox" data-ptoggle="' + esc(it.id) + '" ' + (on ? "checked" : "") + (it.locked ? " disabled" : "") + ' /></label>';
                }).join("") +
              '</div></div>';
          }).join("") +
        '</div>';
    } else if (uiState.settingsTab === "books") {
      content =
        '<div class="card"><div class="card-head"><span class="card-title">世界书启用控制</span></div>' +
          books.map(function (b) {
            var on = activeBookIds.has(b.id);
            return '<div class="bag-edit-row"><div><strong>' + esc(b.name) + '</strong> <span class="tag">' + ((b.entries && b.entries.length) || 0) + ' 条</span></div>' +
              '<button class="btn btn-sm ' + (on ? "btn-wax" : "") + '" data-bktog="' + esc(b.id) + '" type="button">' + (on ? "已启用" : "已停用") + '</button></div>';
          }).join("") +
        '</div>';
    } else {
      content =
        '<div class="card"><div class="card-head"><span class="card-title">旅途存档管理</span><button class="btn btn-sm btn-wax" id="set-new-chat" type="button">+ 新建旅途存档</button></div>' +
          chats.map(function (c) {
            var isCur = c.id === activeChatId;
            return '<div class="bag-edit-row"><div><strong>' + esc(c.name || "未命名旅途") + '</strong> <span class="tag">' + ((c.messages && c.messages.length) || 0) + ' 楼</span></div>' +
              '<div style="display:flex;gap:6px;">' +
                (isCur ? '<span class="tag is-forest">当前存档</span>' : '<button class="btn btn-sm" data-csel="' + esc(c.id) + '" type="button">切换</button>') +
                (chats.length > 1 ? '<button class="btn btn-sm" data-cdel="' + esc(c.id) + '" type="button" style="color:var(--wax);">删</button>' : '') +
              '</div></div>';
          }).join("") +
        '</div>';
    }

    var m = openModal("系统设置 · 接口与预设", tabBar + content);
    if (!m) return;
    m.body.querySelectorAll("[data-stab]").forEach(function (b) {
      b.addEventListener("click", function () { uiState.settingsTab = b.getAttribute("data-stab"); openSettingsModal(); });
    });
    var apiForm = m.body.querySelector("#set-api-form");
    if (apiForm) {
      apiForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var fd = new FormData(apiForm);
        await store.updateSettings(function (cur) {
          return {
            userName: String(fd.get("userName") || "旅人").trim(),
            thinkingDisplay: String(fd.get("thinkingDisplay") || "fold"),
            api: Object.assign({}, cur.api || {}, {
              baseUrl: String(fd.get("baseUrl") || "").trim(),
              model: String(fd.get("model") || "").trim(),
              apiKey: String(fd.get("apiKey") || "").trim()
            })
          };
        });
        toast("设置已保存", "模型接口配置已更新。", "success");
        syncTopbar();
        closeModal();
      });
    }
    m.body.querySelectorAll("[data-psingle]").forEach(function (sel) {
      sel.addEventListener("change", async function () {
        var k = sel.getAttribute("data-psingle"), v = sel.value;
        await store.updateSettings(function (cur) {
          var nextNv = window.ST.clone(P.narrativeOf(cur));
          nextNv.style[k] = v;
          return { narrative: nextNv };
        });
        openSettingsModal();
      });
    });
    m.body.querySelectorAll("[data-ptoggle]").forEach(function (chk) {
      chk.addEventListener("change", async function () {
        var id = chk.getAttribute("data-ptoggle"), on = chk.checked;
        await store.updateSettings(function (cur) {
          var nextNv = window.ST.clone(P.narrativeOf(cur));
          nextNv.toggles[id] = on;
          return { narrative: nextNv };
        });
        openSettingsModal();
      });
    });
    m.body.querySelectorAll("[data-bktog]").forEach(function (b) {
      b.addEventListener("click", async function () { await store.toggleLorebook(b.getAttribute("data-bktog")); openSettingsModal(); });
    });
    var newChatBtn = m.body.querySelector("#set-new-chat");
    if (newChatBtn) newChatBtn.addEventListener("click", async function () { await store.createChat("新旅途 · " + new Date().toLocaleTimeString()); openSettingsModal(); });
    m.body.querySelectorAll("[data-csel]").forEach(function (b) {
      b.addEventListener("click", async function () { await store.selectChat(b.getAttribute("data-csel")); closeModal(); });
    });
    m.body.querySelectorAll("[data-cdel]").forEach(function (b) {
      b.addEventListener("click", async function () { await store.removeChat(b.getAttribute("data-cdel")); openSettingsModal(); });
    });
  }

  /* ---------------- 弹层 2：纯羊皮纸角色创建向导（彻底重写，零黑块零白字隐身） ---------------- */
  function openCreationHall() {
    var D = window.ISERIA || {};
    var H = D.HALL || {};
    var races = (H.races || []).map(function (r) { return typeof r === "string" ? r : r.name; });
    var classes = Object.keys(D.PROFESSIONS || { 战士: 1, 元素法师: 1, 神官: 1, 魔剑士: 1 });
    var homelands = (H.homelands || []).map(function (h) { return typeof h === "string" ? h : h.name; });
    var attrs = D.ATTR_KEYS || ["力量", "敏捷", "体质", "智力", "感知", "魅力"];

    var html =
      '<form id="vellum-create-form">' +
        '<div class="card"><div class="card-head"><span class="card-title">一 · 身份与出身</span><span class="tag is-wax">落笔即写入当前存档</span></div>' +
          '<div class="grid-3">' +
            '<div class="field"><label>旅人姓名</label><input name="name" value="莱恩哈特" required /></div>' +
            '<div class="field"><label>性别</label><select name="gender"><option>男</option><option>女</option><option>不限</option></select></div>' +
            '<div class="field"><label>年龄</label><input type="number" name="age" value="18" min="3" max="500" /></div>' +
            '<div class="field"><label>种族</label><select name="race">' + (races.length ? races : ["人类", "精灵", "矮人", "兽人", "龙裔"]).map(function (r) { return '<option>' + esc(r) + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>初始职业</label><select name="job">' + classes.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>初始等级</label><input type="number" name="level" value="1" min="1" max="20" /></div>' +
            '<div class="field" style="grid-column:1/-1;"><label>出生地</label><select name="origin">' + (homelands.length ? homelands : ["阿尔比恩王国", "奥尔德南帝国", "卡兰蒂亚城邦", "希尔凡蒂尔"]).map(function (h) { return '<option>' + esc(h) + '</option>'; }).join("") + '</select></div>' +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><span class="card-title">二 · 六维基础属性</span><span class="tag">标准初始 10 点，可自由调配</span></div>' +
          '<div class="grid-6">' +
            attrs.map(function (k) { return '<div class="field"><label>' + k + '</label><input type="number" name="a_' + k + '" value="10" min="3" max="20" /></div>'; }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><span class="card-title">三 · 背景与简述</span></div>' +
          '<div class="field"><textarea name="bg" rows="3" placeholder="简述你的身世、性格或此行目的……"></textarea></div>' +
        '</div>' +
      '</form>';

    var m = openModal("执笔你的旅人 · 角色创建", html,
      '<button class="btn" id="hc-cancel" type="button">取消</button><button class="btn btn-wax" id="hc-submit" type="button">踏上旅途</button>');
    if (!m) return;
    m.foot.querySelector("#hc-cancel").addEventListener("click", closeModal);
    m.foot.querySelector("#hc-submit").addEventListener("click", async function () {
      var form = m.body.querySelector("#vellum-create-form");
      var fd = new FormData(form);
      var store = window.ST && window.ST.store;
      var chat = store && store.activeChat();
      if (!chat) return;
      var next = window.ST.clone(chat.variables || window.ST.initialStatData());
      next.主角 = next.主角 || {};
      next.主角.基础信息 = Object.assign({}, next.主角.基础信息 || {}, {
        姓名: String(fd.get("name") || "旅人").trim(),
        性别: String(fd.get("gender") || "男"),
        年龄: Number(fd.get("age")) || 18,
        种族: String(fd.get("race") || "人类"),
        背景: String(fd.get("bg") || "").trim()
      });
      var lv = Math.max(1, Number(fd.get("level")) || 1);
      var job = String(fd.get("job") || "战士");
      var con = Number(fd.get("a_体质")) || 10;
      var intv = Number(fd.get("a_智力")) || 10;
      var hpMax = 30 + lv * 10 + Math.max(0, con - 10) * 4;
      var mpMax = 20 + lv * 5 + Math.max(0, intv - 10) * 3;
      var spMax = 30 + lv * 6;
      next.主角.基础属性 = next.主角.基础属性 || {};
      attrs.forEach(function (k) { next.主角.基础属性[k] = Number(fd.get("a_" + k)) || 10; });
      next.主角.基础状态 = Object.assign({}, next.主角.基础状态 || {}, {
        总等级: lv,
        HP: { 当前: hpMax, 最大: hpMax },
        MP: { 当前: mpMax, 最大: mpMax },
        SP: { 当前: spMax, 最大: spMax },
        职业信息: {}
      });
      next.主角.基础状态.职业信息[job] = { 等级: lv };
      next.主角.等阶 = (D.tierOfLevel && D.tierOfLevel(lv)) || "黑铁初阶";
      next.世界 = Object.assign({}, next.世界 || {}, { 当前位置: String(fd.get("origin") || "阿尔比恩王国") });
      await store.setChatVariables(next, chat);
      toast("角色已落笔", next.主角.基础信息.姓名 + "（" + job + " Lv." + lv + "）已写入档案。", "success");
      closeModal();
      openWing("dossier", "profile");
    });
  }

  /* ---------------- 初始化绑定 ---------------- */
  function bindShell() {
    document.querySelectorAll("#wing-tabs .wing-tab").forEach(function (btn) {
      btn.addEventListener("click", function () { openWing(btn.getAttribute("data-wing")); });
    });
    var closeBtn = document.getElementById("modal-close");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    var mask = document.getElementById("modal-mask");
    if (mask) mask.addEventListener("click", function (e) { if (e.target === mask) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

    var setBtn = document.getElementById("btn-open-settings");
    if (setBtn) setBtn.addEventListener("click", openSettingsModal);
    var hallBtn = document.getElementById("btn-open-hall");
    if (hallBtn) hallBtn.addEventListener("click", function () {
      if (window.CREATION_HALL) window.CREATION_HALL.open();
      else openCreationHall();
    });
    var musicBtn = document.getElementById("btn-open-music");
    if (musicBtn) musicBtn.addEventListener("click", function () {
      if (window.CHRONICLE_TOOLS) window.CHRONICLE_TOOLS.openMusicBox();
    });
    var mobBtn = document.getElementById("btn-mob-toggle");
    if (mobBtn) mobBtn.addEventListener("click", function () { document.body.classList.toggle("mob-left"); });
  }

  window.VELLUM = {
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    openWing: openWing,
    openSettings: openSettingsModal,
    openCreationHall: openCreationHall,
    renderWing: renderWing,
    syncTopbar: syncTopbar,
    initPanels: function () {
      bindShell();
      renderWing();
    }
  };
})();
