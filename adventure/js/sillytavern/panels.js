/* ============================================================
   世界书面板 → DOM 卡片
   ------------------------------------------------------------
   世界书 193 / 204 / 190 / 191 / 197 / 208 这些协议要求模型输出
   <enemy_data> / <检定结算> / <生产结算> / <游戏数据面板> 等块级面板。
   原卡的渲染全靠预设里 13 条 markdownOnly 正则注入整页 HTML+CSS，
   那套在 web 端会破主题、破移动端、破前缀缓存，所以这里用组件重做：
   解析 → 结构化 → 用本站的设计语言渲染。

   两种文本格式都要吃得下：
     ① 方括号行式（193）：[键|值|值]        —— 敌人 / NPC / 召唤物 / 契约兽 / 集群
     ② 竖线行式（204/190/197/191）：| 键: 值 | 键: 值 |
     ③ 缩进 YAML（208）：武器: /   名称: xxx /   词条: /     - 效果
   ============================================================ */
(function (ST) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var ICON_PATHS = {
    "i-flame": '<path d="M12 2.5c.8 3 3.4 4.4 4.6 6.6a6.2 6.2 0 1 1-11 3.4c0-1.6.7-3 1.6-4.1.3 1 .9 1.8 1.7 2.2.3-2.6-.2-5.3 3.1-8.1z"/>',
    "i-crown": '<path d="M3 18h18l-1.6-8-4.2 3.2L12 6.5 8.8 13.2 4.6 10z"/><path d="M6 21h12"/>',
    "i-skull": '<path d="M12 2.5c-4.1 0-7 2.9-7 7 0 2.5 1.1 4 2.2 5 .6.6.8 1 .8 1.8V18h8v-1.7c0-.8.2-1.2.8-1.8 1.1-1 2.2-2.5 2.2-5 0-4.1-2.9-7-7-7z"/><path d="M9.3 10.3h.01M14.7 10.3h.01M10.5 21.5v-3M13.5 21.5v-3"/>',
    "i-shield": '<path d="M12 22s8-4 8-10V5.2L12 2 4 5.2V12c0 6 8 10 8 10z"/>',
    "i-crest": '<path d="M12 2l8 3.2v6c0 5.4-3.5 9-8 10.8C7.5 20.2 4 16.6 4 11.2v-6z"/><path d="M12 7l1.2 2.9 3.1.3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3.1-.3z"/>',
    "i-wand": '<path d="M14.5 4.5l5 5"/><path d="M3.5 20.5l9-9 3 3-9 9z"/><path d="M6.5 3v2.6M5.2 4.3h2.6"/>',
    "i-heart": '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1l1.7 1.7L12 21.5l7.1-7.1 1.7-1.7a5 5 0 0 0 0-7.1z"/>',
    "i-grid": '<rect x="3" y="3" width="7.2" height="7.2" rx="1.4"/><rect x="13.8" y="3" width="7.2" height="7.2" rx="1.4"/><rect x="3" y="13.8" width="7.2" height="7.2" rx="1.4"/><rect x="13.8" y="13.8" width="7.2" height="7.2" rx="1.4"/>',
    "i-branch": '<circle cx="6" cy="5" r="2.4"/><circle cx="6" cy="19" r="2.4"/><circle cx="18" cy="12" r="2.4"/><path d="M6 7.4v9.2M8.2 6.2c4 .6 7.2 2.2 8 5.3"/>',
    "i-quill": '<path d="M4 20c6-1 9-4 11-9"/><path d="M15 11C17 6 20 4 21 3c-3 .5-7 1.5-9.5 5.5M15 11l-3.5-3.5"/>',
    "i-map": '<path d="M2 6l6.5-3L15 6l6.5-3v15L15 21l-6.5-3L2 21zM8.5 3v15M15 6v15"/>',
    "i-scroll": '<path d="M7 3h11a2 2 0 0 1 2 2v13a2 2 0 0 0 2-2V5M6 3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11M8.5 8h6M8.5 11.5h6M8.5 15h4"/>',
    "i-scale": '<path d="M12 3v18M5 7h14M7 7l-3 6h6zM17 7l-3 6h6zM8 21h8"/>'
  };
  function icon(id, cls) {
    var path = ICON_PATHS[id] || ICON_PATHS["i-crest"];
    return '<svg class="ico ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }
  function clampPct(a, b) {
    var n = Number(a), d = Number(b);
    if (!isFinite(n) || !isFinite(d) || d <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((n / d) * 100)));
  }

  /* ============================================================
     ① 方括号行式：[键|值|值]  另含 {小标题} 与裸文本行
     返回 { rows:[{key, vals[]}], groups:[{at, title}], texts:[{at, text}] }
     ============================================================ */
  function parseBracket(text) {
    var rows = [], groups = [], texts = [];
    String(text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      /* [键|值|值] 或 [键] —— 后者当小标题 */
      if (/^(?:\[[^\[\]]+\]\s*)+$/.test(line)) {
        var bm, bre = /\[([^\[\]]+)\]/g;
        while ((bm = bre.exec(line))) {
          var parts = bm[1].split(/[|｜]/);
          var key = String(parts[0] || "").trim();
          var vals = parts.slice(1).map(function (x) { return String(x).trim(); });
          if (!vals.length) { groups.push({ at: rows.length, title: key }); }
          else { rows.push({ key: key, vals: vals }); }
        }
        return;
      }
      /* {小标题} */
      var g = /^\{(.+)\}$/.exec(line);
      if (g) { groups.push({ at: rows.length, title: g[1].trim() }); return; }
      texts.push({ at: rows.length, text: line });
    });
    return { rows: rows, groups: groups, texts: texts };
  }

  /* ============================================================
     ② 竖线行式：| 键: 值 | 键: 值 |
     ============================================================ */
  function parsePipe(text) {
    var rows = [], groups = [], texts = [];
    String(text || "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      var g = /^\{(.+)\}$/.exec(line);
      if (g) { groups.push({ at: rows.length, title: g[1].trim() }); return; }
      if (line.charAt(0) === "|") {
        var seg = line.split("|").map(function (x) { return x.trim(); }).filter(Boolean);
        seg.forEach(function (s) {
          var kv = /^([^:：]{1,30})[:：]\s*([\s\S]*)$/.exec(s);
          if (kv) rows.push({ key: kv[1].trim(), vals: [kv[2].trim()] });
          else texts.push({ at: rows.length, text: s });
        });
        return;
      }
      if (/^(?:\[[^\[\]]+\]\s*)+$/.test(line)) {
        var bm, bre = /\[([^\[\]]+)\]/g;
        while ((bm = bre.exec(line))) {
          var parts = bm[1].split(/[|｜]/);
          var key = String(parts[0] || "").trim();
          var vals = parts.slice(1).map(function (x) { return String(x).trim(); });
          if (!vals.length) { groups.push({ at: rows.length, title: key }); }
          else { rows.push({ key: key, vals: vals }); }
        }
        return;
      }
      texts.push({ at: rows.length, text: line });
    });
    return { rows: rows, groups: groups, texts: texts };
  }

  function pick(parsed, keys) {
    for (var i = 0; i < keys.length; i++) {
      for (var j = 0; j < parsed.rows.length; j++) {
        if (parsed.rows[j].key === keys[i]) return parsed.rows[j];
      }
    }
    return null;
  }
  function valOf(parsed, keys) {
    var r = pick(parsed, keys);
    return r ? r.vals.filter(Boolean).join(" · ") : "";
  }

  /* ============================================================
     ③ 缩进 YAML（208 的 <game_data>）
     ============================================================ */
  function parseYaml(text) {
    var root = { children: [] };
    var stack = [{ indent: -1, node: root }];
    String(text || "").split(/\r?\n/).forEach(function (raw) {
      if (!raw.trim()) return;
      /* 208 模板前后的说明行（** - 物品·技能…）不是数据 */
      if (/^\s*\*\*/.test(raw) || /^={2,}/.test(raw.trim())) return;
      var indent = raw.match(/^(\s*)/)[1].replace(/\t/g, "  ").length;
      var line = raw.trim();
      var node;
      var li = /^[-•]\s*(.*)$/.exec(line);
      if (li) {
        node = { key: li[1].trim(), value: "", children: [], item: true };
      } else {
        var kv = /^([^:：]{1,40})[:：]\s*(.*)$/.exec(line);
        if (kv) node = { key: kv[1].trim(), value: kv[2].trim(), children: [] };
        else node = { key: line, value: "", children: [] };
      }
      while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
      stack[stack.length - 1].node.children.push(node);
      if (!node.value) stack.push({ indent: indent, node: node });
    });
    return root.children;
  }

  /* 组内渲染：列表项单独成行；纯键值排进两列小网格 */
  function renderYamlList(nodes) {
    if (!nodes || !nodes.length) return "";
    return nodes.map(function (n) {
      if (n.item) return '<div class="gp-item">' + esc(n.key) + "</div>";
      if (n.children && n.children.length) {
        /* 组里套组（基础属性 → 攻击力 / 重量）：标题 + 缩进 */
        return '<div class="gp-sub"><div class="gp-sub-h">' + esc(n.key) + "</div>" +
          renderYamlList(n.children) + "</div>";
      }
      return '<div class="gp-kv"><span>' + esc(n.key) + "</span><b>" + esc(n.value || "—") + "</b></div>";
    }).join("");
  }

  /* 顶层：简单字段进网格，带子项的字段各自成块 */
  function renderYamlRoot(nodes) {
    if (!nodes || !nodes.length) return "";
    var simple = [], blocks = [];
    nodes.forEach(function (n) { (n.children && n.children.length) ? blocks.push(n) : simple.push(n); });
    var html = "";
    if (simple.length) {
      html += '<div class="gp-kvgrid">' + simple.map(function (n) {
        return '<div class="gp-kv"><span>' + esc(n.key) + "</span><b>" + esc(n.value || "—") + "</b></div>";
      }).join("") + "</div>";
    }
    html += blocks.map(function (b) {
      return '<div class="gp-dblk"><div class="gp-dh">' + esc(b.key) + "</div>" +
        renderYamlList(b.children) + "</div>";
    }).join("");
    return html;
  }

  /* ============================================================
     单位卡（敌人 / NPC / 召唤物 / 契约兽 / 集群 / 友军）
     ============================================================ */
  var UNIT_META = {
    enemy_data: { cls: "gp-foe", icon: "i-skull", label: "敌情", titleKeys: ["名称"] },
    cluster_data: { cls: "gp-foe", icon: "i-skull", label: "集群", titleKeys: ["名称"] },
    ally_data: { cls: "gp-ally", icon: "i-shield", label: "友军", titleKeys: ["名称", "姓名"] },
    npc_data: { cls: "gp-npc", icon: "i-crest", label: "人物", titleKeys: ["姓名", "名称"] },
    summon_data: { cls: "gp-ally", icon: "i-wand", label: "召唤物", titleKeys: ["名称"] },
    contract_data: { cls: "gp-ally", icon: "i-heart", label: "契约兽", titleKeys: ["名称"] }
  };
  /* 头部徽章：这些键不进正文表格 */
  var BADGE_KEYS = ["等阶", "等级", "个体等阶", "个体等级", "种类", "种族", "性别", "年龄", "数量", "剩余数量", "体型", "元素属性", "职业", "身份"];
  /* 资源条：这些键画百分比 */
  // 缺失数值不能当作 0。支持 [HP|12|50] 和 [HP|12/50]。
  function resourcePair(values) {
    var parts = String(values[0] || "").split(/[/／]/);
    function numeric(raw) {
      var token = String(raw == null ? "" : raw).trim().replace(/[,，]/g, "");
      if (!/^-?\d+(?:\.\d+)?(?:\s*(?:HP|MP|SP|点))?$/i.test(token)) return null;
      var n = parseFloat(token);
      return Number.isFinite(n) ? n : null;
    }
    var current = numeric(parts[0]);
    var max = numeric(parts.length > 1 ? parts[1] : values[1]);
    if (!(max > 0)) max = null;
    if (current !== null) current = Math.max(0, max ? Math.min(max, current) : current);
    return {current:current, max:max};
  }

  var BAR_KEYS = ["HP", "MP", "SP", "平均生命值"];
  /* 多值字段用列表展示更清楚 */
  var LIST_KEYS = ["攻击", "集群攻击", "能力", "机制", "奥义", "权能", "战利品", "战术", "属性", "词条", "特殊机制", "情境效果"];

  function renderUnit(tag, raw) {
    var meta = UNIT_META[tag] || UNIT_META.npc_data;
    var p = parseBracket(raw);
    if (!p.rows.length) return "";
    var used = {};
    var title = valOf(p, meta.titleKeys) || meta.label;
    /* 标题那一行不再重复显示 */
    (pick(p, meta.titleKeys) || {}) && (used[pick(p, meta.titleKeys).key] = 1);

    var badges = [];
    BADGE_KEYS.forEach(function (k) {
      var r = pick(p, [k]);
      if (!r) return;
      used[k] = 1;
      var text = k === "等级" || k === "个体等级" ? "Lv." + r.vals.join("") : r.vals.join(" · ");
      /* 种族名常常是条目名的一部分（霜血九头蛇 / 渊冰深井…霜血九头蛇），别重复 */
      if (badges.length >= 4 || text === title || (text && title.indexOf(text) >= 0)) return;
      badges.push(text);
    });

    var bars = "";
    BAR_KEYS.forEach(function (k) {
      var r = pick(p, [k]);
      if (!r) return;
      used[k] = 1;
      var pair = resourcePair(r.vals);
      var cur = pair.current, max = pair.max;
      if (cur === null) { cur = r.vals.join("/") || "未知"; max = null; }
      var barKind = /HP|生命/.test(k) ? (meta.cls === "gp-foe" ? " is-foe-hp" : " is-hp") : (/MP/.test(k) ? " is-mp" : (/SP/.test(k) ? " is-sp" : ""));
      if (max == null) { bars += '<div class="gp-vit"><span>' + esc(k) + "</span><b>" + esc(cur) + "</b></div>"; return; }
      var pct = clampPct(cur, max);
      bars += '<div class="gp-vit' + barKind + '"><span>' + esc(k) + "</span>" +
        '<div class="gp-bar' + (pct <= 30 ? " is-low" : "") + '"><i style="width:' + pct + '%"></i><b>' + esc(cur) + " / " + esc(max) + "</b></div></div>";
    });

    /* 好感度独立进度条 */
    var affRow = pick(p, ["好感度", "好感", "关系值"]);
    var affHtml = "";
    if (affRow) {
      var affRaw = affRow.vals.join(" ").trim();
      var affNum = affRaw.match(/(\d+)/);
      var attRow = pick(p, ["态度", "关系"]);
      if (affNum) {
        used[affRow.key] = 1;
        var av = Math.max(0, Math.min(100, Number(affNum[1])));
        affHtml = '<div class="gp-affinity">' +
          '<span>好感</span><div class="gp-aff-bar"><i style="width:' + av + '%"></i></div><b>' + av + "/100</b>" +
          (attRow ? '<em>' + esc(attRow.vals.join(" · ")) + "</em>" : "") +
        "</div>";
        if (attRow) used[attRow.key] = 1;
      }
    }

    var stats = "", attrsHtml = "", attacks = "", traits = "", loreItems = "", loot = "";
    p.rows.forEach(function (r) {
      if (used[r.key]) return;
      if (/^(叙事指导|备注)$/.test(r.key)) return;
      var txt = r.vals.filter(Boolean).join(" · ");
      if (r.key === "属性") {
        var pairs = r.vals.length > 1 ? r.vals : txt.split(/[|｜/]/);
        var chips = pairs.map(function (seg) {
          var sm = String(seg).trim().match(/^([^\d+\-\s]+)\s*([+\-]?\d+)$/);
          if (sm) return '<div class="gp-attr-cell"><small>' + esc(sm[1]) + "</small><b>" + esc(sm[2]) + "</b></div>";
          return '<div class="gp-attr-cell"><b>' + esc(seg.trim()) + "</b></div>";
        }).join("");
        attrsHtml += '<div class="gp-attr6">' + chips + "</div>";
      } else if (/^(攻击|集群攻击)$/.test(r.key)) {
        attacks += '<div class="gp-strike"><em>' + esc(r.key) + "</em><span>" + esc(txt || "—") + "</span></div>";
      } else if (/战利品/.test(r.key)) {
        loot += '<div class="gp-loot"><em>' + esc(r.key) + "</em><span>" + esc(txt || "—") + "</span></div>";
      } else if (/^(外貌|性格|背景|功能|势力|所属势力|当前位置|位置|所在|状态|装备|随身物品|武器|防具|目标|台词|口头禅|弱点|禁忌|人生阶段|出生年份)$/.test(r.key)) {
        loreItems += '<div class="gp-lore-item"><em>' + esc(r.key) + "</em><p>" + esc(txt || "—") + "</p></div>";
      } else if (LIST_KEYS.indexOf(r.key) >= 0 || r.vals.length >= 3 || txt.length > 16) {
        traits += '<div class="gp-trait"><em>' + esc(r.key) + "</em><span>" + esc(txt || "—") + "</span></div>";
      } else {
        stats += '<div class="gp-stat-tile"><small>' + esc(r.key) + "</small><b>" + esc(txt || "—") + "</b></div>";
      }
    });
    if (pick(p, meta.titleKeys)) used[pick(p, meta.titleKeys).key] = 1;

    var subMeta = [];
    ["所属势力", "当前位置"].forEach(function (k) {
      var r = pick(p, [k]);
      if (r && r.vals.length) subMeta.push(r.vals.join(" · "));
    });

    var V = window.ISERIA_VISUALS;
    var headArt = "";
    if (tag === "enemy_data" || tag === "cluster_data") {
      var eImg = V ? V.resolveEnemyImage(title) : "";
      headArt = eImg
        ? '<div class="gp-unit-art is-foe"><img src="' + esc(eImg) + '" alt="' + esc(title) + '" /></div>'
        : '<div class="gp-unit-art is-foe is-mono">' + icon(meta.icon, "gp-ico-lg") + "</div>";
    } else if (/^(ally_data|npc_data)$/.test(tag)) {
      var pImg = V ? V.resolvePersonAvatar(title, tag) : "";
      headArt = pImg
        ? '<div class="gp-unit-art is-person"><img src="' + esc(pImg) + '" alt="' + esc(title) + '" /></div>'
        : '<div class="gp-unit-art is-person is-mono">' + esc(title.slice(0, 1) || "✦") + "</div>";
    } else {
      headArt = '<div class="gp-unit-art is-mono">' + icon(meta.icon, "gp-ico-lg") + "</div>";
    }

    return '<section class="gp gp-unit ' + meta.cls + '">' +
      '<header class="gp-unit-head">' + headArt +
        '<div class="gp-unit-id">' +
          '<div class="gp-unit-top"><h4 class="gp-title">' + esc(title) + '</h4><span class="gp-kind">' + meta.label + "</span></div>" +
          (badges.length ? '<div class="gp-badges">' + badges.map(function (b) { return '<span class="gp-b">' + esc(b) + "</span>"; }).join("") + "</div>" : "") +
        "</div>" +
      "</header>" +
      '<div class="gp-unit-body">' +
        (bars ? '<div class="gp-vitals">' + bars + "</div>" : "") +
        affHtml +
        (stats ? '<div class="gp-stat-grid">' + stats + "</div>" : "") +
        attrsHtml +
        (attacks ? '<div class="gp-section-stack">' + attacks + "</div>" : "") +
        (traits ? '<div class="gp-section-stack">' + traits + "</div>" : "") +
        (loreItems ? '<div class="gp-lore-grid">' + loreItems + "</div>" : "") +
        (loot ? '<div class="gp-section-stack">' + loot + "</div>" : "") +
      "</div>" +
    "</section>";
  }

  function buildCheckHtml(opts) {
    var who = String(opts.who || "").trim();
    var item = String(opts.item || "").trim();
    var dc = String(opts.dc == null ? "" : opts.dc).trim();
    var roll = String(opts.roll || "").trim();
    var result = String(opts.result || "").trim();
    var effect = String(opts.effect || "").trim();
    // 结算器已在公式末尾写入 DC 和结果，避免与徽章重复（需在提取总值前剥离后缀）。
    if (result) roll = roll.replace(/\s*(?:vs\s*DC\s*\d+\s*)?→\s*【([^】]+)】\s*$/i,
      (suffix, verdict) => verdict.trim() === result.trim() ? "" : suffix);
    var die = opts.die != null && opts.die !== "" ? String(opts.die) : (roll.match(/d20\s*[(（](\d+)[)）]/i)?.[1] || "");
    var score = opts.score != null && opts.score !== "" ? String(opts.score) : (roll.match(/=\s*(-?\d+)\s*$/)?.[1] || "");

    if (!result && score !== "" && dc !== "" && Number.isFinite(Number(score)) && Number.isFinite(Number(dc))) {
      var dNum = Number(die);
      if (die !== "" && dNum === 20) result = "大成功";
      else if (die !== "" && dNum === 1) result = "大失败";
      else result = Number(score) >= Number(dc) ? "成功" : "失败";
    }

    var ok = /(?:成功|通过)/.test(result) && !/(?:失败|未通过)/.test(result);
    var nat = /大成功/.test(result) ? " is-crit" : (/大失败/.test(result) ? " is-fumble" : "");
    var tone = /(?:失败|未通过)/.test(result) ? " is-fail" : (ok ? " is-ok" : "");
    var rollHtml = esc(roll).replace(/=\s*([-\d]+)\s*$/, '=<b>$1</b>');
    return '<section class="gp gp-check'+tone+nat+'">'+
      '<header><span class="roll-gem">'+(die||'✦')+'</span>'+
      '<div><small>'+esc(who?who+' · 检定':'检定')+'</small><b>'+esc(item||"命运检定")+'</b></div>'+
      '<div class="roll-score">'+(score!==''?'<strong>'+esc(score)+'</strong>':'')+(dc?'<span>DC '+esc(dc)+'</span>':'')+'</div>'+
      (result?'<b class="roll-seal">'+esc(result)+'</b>':'')+'</header>'+
      (effect?'<p class="gp-check-note">'+esc(effect)+'</p>':'')+
      (roll?(score!==''?'<details><summary>掷骰明细</summary>'+rollHtml+'</details>':'<div>'+rollHtml+'</div>'):'')+
      '</section>';
  }

  /* ============================================================
     行内简写检定：[检定·安抚卡斯格 | 魅力 19 + 0 / DC 10] 等自动转检定卡
     ============================================================ */
  ST.renderInlineCheck = function (rawInner) {
    var src = String(rawInner || "").trim().replace(/^[\[【]\s*/, "").replace(/\s*[\]】]$/, "").trim();
    if (!src) return "";
    if (!/(?:DC\s*[:：=]?\s*\d+|难度\s*[:：=]?\s*\d+|d20|\d+\s*[+\-－]\s*\d+)/i.test(src)) return "";

    var segs = src.split(/\s*[|｜]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!segs.length) return "";

    var who = "", title = "", attr = "", dc = "", result = "", effect = "", rollSeg = "";
    var head = segs[0];
    var hm = head.match(/^([\u4e00-\u9fa5]{0,4})检定(?:\s*[·•・:：\-—]\s*(.*))?$/);
    if (hm) {
      var prefix = (hm[1] || "").trim();
      if (prefix && !/^(?:属性|技能|豁免|对抗|命运|正常|检定)$/.test(prefix)) attr = prefix;
      var restHead = (hm[2] || "").trim();
      if (segs.length === 1 && restHead) {
        // 无竖线时尝试按冒号或空白拆分项目与掷骰表达式
        var splitM = restHead.match(/^([^:：]+?)[:：]\s*(.+)$/);
        if (splitM) { title = splitM[1].trim(); segs.push(splitM[2].trim()); }
        else { segs.push(restHead); }
      } else {
        title = restHead;
      }
    } else {
      title = head;
    }

    var tailSegs = segs.slice(1);
    for (var i = 0; i < tailSegs.length; i++) {
      var seg = tailSegs[i];
      if (!seg) continue;
      if (/^(?:大成功|大失败|成功|失败|通过|未通过|极难成功|困难成功)$/.test(seg)) {
        result = seg;
        continue;
      }
      if (!rollSeg && /(?:DC\s*[:：=]?\s*\d+|难度\s*[:：=]?\s*\d+|d20|\d+\s*[+\-－]\s*\d+)/i.test(seg)) {
        rollSeg = seg;
        continue;
      }
      if (!title && !rollSeg) {
        title = seg;
      } else if (!who && !rollSeg && seg.length <= 12) {
        who = title;
        title = seg;
      } else if (!effect) {
        effect = seg;
      } else {
        effect += " · " + seg;
      }
    }

    if (!rollSeg) return "";

    // 从 rollSeg 中抽取尾部判定词（如 → 成功 / · 失败 / 【成功】）
    var work = rollSeg;
    var tailVerdict = work.match(/(?:\s*(?:→|->|=>|[·•・])\s*|\s+)【?(大成功|大失败|极难成功|困难成功|成功|失败|通过|未通过)】?\s*$/);
    if (tailVerdict) {
      if (!result) result = tailVerdict[1];
      work = work.slice(0, tailVerdict.index).trim();
    }

    // 抽取 DC
    var dcMatch = work.match(/(?:(?:\/|／|vs\.?|VS\.?)\s*)?(?:难度\s*)?DC\s*[:：=]?\s*(\d+)/i) ||
                  work.match(/(?:\/|／|vs\.?)\s*难度\s*[:：=]?\s*(\d+)/i);
    if (dcMatch) {
      dc = dcMatch[1];
      work = (work.slice(0, dcMatch.index) + " " + work.slice(dcMatch.index + dcMatch[0].length)).trim();
    }

    // 抽取前置属性/技能名（如 魅力 / 感知(察觉)）
    var expr = work.replace(/^[\/／\s]+|[\/／\s]+$/g, "");
    var attrMatch = expr.match(/^([\u4e00-\u9fa5A-Za-z]+(?:[（(][^）)\s]+[）)])?)\s+(?=(?:d20|\d|🎲))/i);
    if (attrMatch && !/^d\d+$/i.test(attrMatch[1])) {
      if (!attr) attr = attrMatch[1].trim();
      expr = expr.slice(attrMatch[0].length).trim();
    }

    // 解析骰面、修正项与总值
    var die = "", score = "", detail = "";
    var explicitEq = expr.match(/=\s*(-?\d+)\s*$/);
    if (explicitEq) score = explicitEq[1];

    var d20m = expr.match(/d20\s*[（(]\s*(\d+)\s*[）)]/i);
    if (d20m) {
      die = d20m[1];
    } else {
      var leadM = expr.match(/^(?:🎲\s*)?(\d+)/);
      if (leadM) {
        var n0 = Number(leadM[1]);
        if (n0 >= 1 && n0 <= 20 && (/[+\-－]/.test(expr) || !explicitEq)) die = String(n0);
      }
    }

    if (score === "") {
      var calcSrc = expr.replace(/d20\s*[（(]\s*(\d+)\s*[）)]/i, "$1").replace(/－/g, "-").replace(/＋/g, "+");
      var numTokens = calcSrc.match(/^[+-]?\d+|([+-])\s*(\d+)/g);
      if (numTokens && numTokens.length) {
        var sum = 0;
        for (var k = 0; k < numTokens.length; k++) {
          sum += Number(numTokens[k].replace(/\s+/g, ""));
        }
        if (Number.isFinite(sum)) score = String(sum);
      }
    }

    if (die && score !== "" && !/d20/i.test(expr)) {
      var modPart = expr.replace(/^(?:🎲\s*)?\d+\s*/, "").replace(/=\s*-?\d+\s*$/, "").trim();
      detail = (attr ? attr + " " : "") + "d20(" + die + ")" + (modPart ? " " + modPart : "") + " = " + score;
    } else {
      detail = (attr ? attr + " " : "") + expr + (score !== "" && !/=/.test(expr) ? " = " + score : "");
    }

    var itemLabel = title;
    if (attr && title && title.indexOf(attr) < 0) itemLabel = attr + " · " + title;
    else if (!title && attr) itemLabel = attr + "检定";

    return buildCheckHtml({
      who: who,
      item: itemLabel || "命运检定",
      dc: dc,
      roll: detail.trim(),
      result: result,
      effect: effect,
      die: die,
      score: score
    });
  };

  /* ============================================================
     检定结算：解析成一条检定带
     ============================================================ */
  function renderCheck(raw) {
    var p = parsePipe(raw);
    var who = valOf(p, ["角色"]);
    var item = valOf(p, ["检定项目"]);
    var dc = valOf(p, ["难度DC", "DC"]);
    var roll = valOf(p, ["掷骰"]);
    var result = valOf(p, ["判定结果", "结果"]);
    var effect = valOf(p, ["效果", "追加"]);
    if (!item && !roll && !dc) {
      var fallback = ST.renderInlineCheck(raw);
      if (fallback) return fallback;
    }
    return buildCheckHtml({
      who: who,
      item: item,
      dc: dc,
      roll: roll,
      result: result,
      effect: effect
    });
  }

  /* ============================================================
     生产 / 锻造 / 炼金 / 工艺卡（铁匠工坊蓝图布局）
     ============================================================ */
  function craftRarityClass(v) {
    if (/唯一|神话/.test(v)) return "is-myth";
    if (/传说/.test(v)) return "is-legend";
    if (/史诗/.test(v)) return "is-epic";
    if (/稀有/.test(v)) return "is-rare";
    if (/精良/.test(v)) return "is-fine";
    return "is-common";
  }
  function renderCraft(raw) {
    var p = parsePipe(raw);
    var title = valOf(p, ["目标", "目标成品", "成品"]) || "生产";
    var verdict = valOf(p, ["判定结果", "结果"]);
    var quality = valOf(p, ["品质"]);
    var cType = valOf(p, ["类型", "生产类型", "品类"]) || "制造";
    var maker = valOf(p, ["制作者"]);
    var shop = valOf(p, ["工坊", "工具/工坊"]);
    var costTime = valOf(p, ["耗时", "预计耗时"]);
    var qty = valOf(p, ["产量"]);
    var stepsRaw = valOf(p, ["工序"]);
    var checkRaw = valOf(p, ["检定"]);
    var productRaw = valOf(p, ["成品"]);
    var attrRaw = valOf(p, ["属性"]);
    var matRaw = valOf(p, ["材料", "材料清单"]);
    var vCls = /大成功/.test(verdict) ? " is-crit" : (/大失败/.test(verdict) ? " is-fumble" : (/失败/.test(verdict) ? " is-fail" : (/成功/.test(verdict) ? " is-ok" : "")));

    var specs = [];
    if (maker) specs.push(["制作者", maker]);
    if (shop) specs.push(["工坊", shop]);
    if (costTime) specs.push(["耗时", costTime]);
    if (qty) specs.push(["产量", "×" + qty]);

    var stepsHtml = "";
    if (stepsRaw) {
      var parts = stepsRaw.split(/\s*(?:→|->|>|·)\s*/).filter(Boolean);
      stepsHtml = '<div class="gp-craft-steps">' + parts.map(function (st, idx) {
        return '<span class="gp-step">' + esc(st) + "</span>" + (idx < parts.length - 1 ? '<i class="gp-step-arr">›</i>' : "");
      }).join("") + "</div>";
    }

    var usedKeys = /^(目标|目标成品|成品|制作者|判定结果|结果|品质|类型|生产类型|品类|工坊|工具\/工坊|耗时|预计耗时|产量|工序|检定|属性|材料|材料清单)$/;
    var extra = "";
    p.rows.forEach(function (r) {
      if (usedKeys.test(r.key)) return;
      extra += '<div class="gp-trait"><em>' + esc(r.key) + "</em><span>" + esc(r.vals.filter(Boolean).join(" · ") || "—") + "</span></div>";
    });

    return '<section class="gp gp-craft' + vCls + '">' +
      '<header class="gp-craft-banner">' +
        '<div class="gp-craft-ico">' + icon("i-flame", "gp-ico-lg") + "</div>" +
        '<div class="gp-craft-main">' +
          '<small>' + esc(cType) + "成果</small>" +
          '<div class="gp-craft-title-row"><h4 class="gp-title">' + esc(title) + "</h4>" +
          (quality ? '<span class="gp-rarity ' + craftRarityClass(quality) + '">' + esc(quality) + "</span>" : "") + "</div>" +
        "</div>" +
        (verdict ? '<b class="gp-verdict' + vCls + '">' + esc(verdict) + "</b>" : "") +
      "</header>" +
      '<div class="gp-craft-body">' +
        (specs.length ? '<div class="gp-stat-grid">' + specs.map(function (s) {
          return '<div class="gp-stat-tile"><small>' + esc(s[0]) + "</small><b>" + esc(s[1]) + "</b></div>";
        }).join("") + "</div>" : "") +
        stepsHtml +
        (checkRaw ? '<div class="gp-craft-check"><em>检定</em><span>' + esc(checkRaw) + "</span></div>" : "") +
        (matRaw ? '<div class="gp-trait"><em>材料</em><span>' + esc(matRaw) + "</span></div>" : "") +
        ((productRaw || attrRaw) ? '<div class="gp-craft-output"><b>✦ ' + esc(productRaw || title) + "</b>" + (attrRaw ? "<span>" + esc(attrRaw) + "</span>" : "") + "</div>" : "") +
        extra +
      "</div>" +
    "</section>";
  }

  /* ============================================================
     战争结算：双阵营对峙 VS 布局（非扁平表格）
     ============================================================ */
  function formatDeltaText(rawText) {
    return esc(rawText).replace(/(\d[\d,]*)\s*(?:-&gt;|->|→)\s*(\d[\d,]*)/g, function (_m, a, b) {
      var na = Number(String(a).replace(/,/g, "")), nb = Number(String(b).replace(/,/g, ""));
      var cls = nb > na ? "is-up" : (nb < na ? "is-down" : "is-flat");
      return '<span class="gp-delta ' + cls + '">' + a + " → " + b + "</span>";
    });
  }
  function parseDeltaPair(rawText) {
    var m = String(rawText || "").match(/(\d[\d,]*)\s*(?:->|→)\s*(\d[\d,]*)/);
    if (!m) {
      var single = String(rawText || "").match(/(\d[\d,]*)/);
      return single ? { before: Number(single[1].replace(/,/g, "")), after: Number(single[1].replace(/,/g, "")), hasDelta: false } : null;
    }
    return { before: Number(m[1].replace(/,/g, "")), after: Number(m[2].replace(/,/g, "")), hasDelta: true };
  }
  function grainBadgeClass(v) {
    if (/告急/.test(v)) return "is-danger";
    if (/紧缺/.test(v)) return "is-warn";
    if (/充裕|充足/.test(v)) return "is-ok";
    return "";
  }
  function warSideHtml(sideCls, roleLabel, name, troopsRaw, moraleRaw) {
    var tp = parseDeltaPair(troopsRaw);
    var mp = parseDeltaPair(moraleRaw);
    var tMax = tp ? Math.max(tp.before, tp.after, 1) : 100;
    var tPct = tp ? clampPct(tp.after, tMax) : 0;
    var tDiff = tp && tp.hasDelta ? (tp.after - tp.before) : 0;
    var mPct = mp ? clampPct(mp.after, 100) : 0;
    var mDiff = mp && mp.hasDelta ? (mp.after - mp.before) : 0;
    return '<div class="gp-war-side ' + sideCls + '">' +
      '<div class="gp-war-role">' + roleLabel + "</div>" +
      '<div class="gp-war-name">' + esc(name || "未知势力") + "</div>" +
      (tp ? (
        '<div class="gp-war-hero-num">' +
          '<strong>' + tp.after + "</strong>" +
          (tp.hasDelta ? '<span class="gp-war-diff ' + (tDiff >= 0 ? "is-up" : "is-down") + '">' + (tDiff > 0 ? "+" : "") + tDiff + "</span>" : "") +
          '<small>兵力 · 原 ' + tp.before + "</small>" +
        "</div>" +
        '<div class="gp-war-bar"><i style="width:' + tPct + '%"></i></div>'
      ) : "") +
      (mp ? (
        '<div class="gp-war-morale">' +
          '<span>士气 ' + mp.after + "</span>" +
          (mp.hasDelta ? '<b class="' + (mDiff >= 0 ? "is-up" : "is-down") + '">' + (mDiff > 0 ? "+" : "") + mDiff + "</b>" : "") +
          '<div class="gp-war-bar is-morale"><i style="width:' + mPct + '%"></i></div>' +
        "</div>"
      ) : "") +
    "</div>";
  }
  function renderWar(raw) {
    var p = parsePipe(raw);
    var war = valOf(p, ["战争"]) || "战报";
    var att = valOf(p, ["攻方"]), def = valOf(p, ["守方"]);
    var sit = valOf(p, ["态势"]);
    var attTroop = valOf(p, ["攻方兵力"]), defTroop = valOf(p, ["守方兵力"]);
    var attMorale = valOf(p, ["攻方士气"]), defMorale = valOf(p, ["守方士气"]);
    var grain = valOf(p, ["粮草"]);
    var front = valOf(p, ["战线推进", "战线"]);
    var keyEv = valOf(p, ["关键事件", "战况"]);
    var sitTag = /攻方占优/.test(sit) ? "攻方占优" : (/守方占优/.test(sit) ? "守方占优" : (/胶着/.test(sit) ? "战局胶着" : "战报"));

    var used = /^(战争|态势|攻方|守方|攻方兵力|守方兵力|攻方士气|守方士气|粮草|战线推进|战线|关键事件|战况)$/;
    var extras = "";
    p.rows.forEach(function (r) {
      if (used.test(r.key)) return;
      extras += '<div class="gp-stat-tile"><small>' + esc(r.key) + "</small><b>" + formatDeltaText(r.vals.filter(Boolean).join(" · ") || "—") + "</b></div>";
    });

    return '<section class="gp gp-war">' +
      '<header class="gp-war-banner">' +
        '<div class="gp-war-title-wrap">' + icon("i-crown", "gp-ico") + '<h4 class="gp-title">' + esc(war) + "</h4></div>" +
        '<div class="gp-war-pills">' +
          '<span class="gp-war-sit">' + sitTag + "</span>" +
          (grain ? '<span class="gp-war-tag ' + grainBadgeClass(grain) + '">粮草 · ' + esc(grain) + "</span>" : "") +
        "</div>" +
      "</header>" +
      '<div class="gp-war-clash">' +
        warSideHtml("is-att", "攻方", att, attTroop, attMorale) +
        '<div class="gp-war-mid">' +
          '<span class="gp-war-vs">VS</span>' +
          (front ? '<div class="gp-war-front"><small>战线</small>' + formatDeltaText(front) + "</div>" : "") +
        "</div>" +
        warSideHtml("is-def", "守方", def, defTroop, defMorale) +
      "</div>" +
      (sit || keyEv ? (
        '<footer class="gp-war-dispatch">' +
          (sit ? '<p class="gp-war-sit-txt">' + esc(sit) + "</p>" : "") +
          (keyEv ? '<div class="gp-war-ev"><em>关键战报</em>' + esc(keyEv) + "</div>" : "") +
        "</footer>"
      ) : "") +
      (extras ? '<div class="gp-stat-grid" style="margin:0 12px 12px">' + extras + "</div>" : "") +
    "</section>";
  }

  /* ============================================================
     命运双骰：希望骰 / 绝望骰（参照原卡 fate_dice.html 暗金角斗场）
     ============================================================ */
  ST.renderFateDice = function (hopeVal, fearVal, verdictText) {
    var h = Number(hopeVal), f = Number(fearVal);
    var hOk = h >= 14, fOk = f >= 14;
    var hCrit = h >= 20, fCrit = f >= 20;
    var v = String(verdictText || "").trim();
    if (!v) {
      if ((hOk && fOk && Math.abs(h - f) <= 2) || (hCrit && fCrit)) v = "双轨交锋·惨胜";
      else if (hOk && h > f) v = hCrit ? "希望胜出·奇迹" : "希望胜出";
      else if (fOk && f > h) v = fCrit ? "绝望胜出·灾变" : "绝望胜出";
      else v = "双骰失衡·意外偏折";
    }
    var tone = /惨胜|交锋/.test(v) ? "is-clash" : (/希望/.test(v) ? "is-hope" : (/绝望/.test(v) ? "is-fear" : "is-skew"));
    var hWin = tone === "is-hope" || tone === "is-clash";
    var fWin = tone === "is-fear" || tone === "is-clash";
    var hPct = Math.max(4, Math.min(100, Math.round((h / 24) * 100)));
    var fPct = Math.max(4, Math.min(100, Math.round((f / 24) * 100)));
    return '<section class="gp gp-fate ' + tone + '" aria-label="命运双骰">' +
      '<div class="fate-sigil" aria-hidden="true"></div>' +
      '<div class="fate-split" aria-hidden="true"></div>' +
      '<header class="gp-fate-head">' +
        '<span class="fate-kicker">' + icon("i-scale", "gp-ico") + '命运双骰 · 2d12</span>' +
        '<b class="gp-fate-seal">' + esc(v) + "</b>" +
      "</header>" +
      '<div class="gp-fate-grid">' +
        '<div class="gp-fate-side is-hope' + (hWin ? " is-win" : " is-lose") + (hCrit ? " is-crit" : "") + '">' +
          '<span class="fate-die">' + (Number.isFinite(h) ? h : "?") + "</span>" +
          '<div class="fate-meta"><small>希望骰 2d12</small><div class="fate-bar"><i style="width:' + hPct + '%"></i><em style="left:58.3%"></em></div></div>' +
        "</div>" +
        '<span class="gp-fate-vs">⚔</span>' +
        '<div class="gp-fate-side is-fear' + (fWin ? " is-win" : " is-lose") + (fCrit ? " is-crit" : "") + '">' +
          '<div class="fate-meta"><small>绝望骰 2d12</small><div class="fate-bar"><i style="width:' + fPct + '%"></i><em style="left:58.3%"></em></div></div>' +
          '<span class="fate-die">' + (Number.isFinite(f) ? f : "?") + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="gp-fate-foot">基准线 ≥ 14 · 临界线 ≥ 20</div>' +
    "</section>";
  };

  /* ============================================================
     死亡 / 回溯 / 档案清算：结果卡
     ============================================================ */
  function renderFatal(tag, raw) {
    var p = parsePipe(raw);
    var label = tag === "回溯结算" ? "法则干涉 · 回溯" : (tag === "档案清算" ? "命轨清算" : "命轨终结");
    var title = valOf(p, ["触发者", "个体", "死因"]) || label;
    var rows = "";
    p.rows.forEach(function (r) {
      var txt = r.vals.filter(Boolean).join(" · ");
      if (r.key === "个体" || r.key === "触发者") return;
      rows += '<div class="gp-row"><span>' + esc(r.key) + "</span><b>" + esc(txt || "—") + "</b></div>";
    });
    p.texts.forEach(function (t) {
      rows += '<p class="gp-lead">' + esc(t.text) + "</p>";
    });
    return '<section class="gp gp-fatal"><header class="gp-head">' + icon("i-skull", "gp-ico") +
      '<h4 class="gp-title">' + esc(title) + '</h4><span class="gp-kind">' + label + "</span></header>" +
      (rows ? '<div class="gp-grid">' + rows + "</div>" : "") + "</section>";
  }

  /* ============================================================
     游戏数据面板 / game_data：物品·技能·任务卡
     用户明确要求「在冒险正文里给玩家看」，所以保留展示。
     ============================================================ */
  function renderQuestCard(node) {
    var kids = (node.children || []).slice();
    function getVal(re) {
      var hit = kids.find(function (c) { return re.test(c.key); });
      return hit ? (hit.value || "") : "";
    }
    function getKids(re) {
      var hit = kids.find(function (c) { return re.test(c.key); });
      return (hit && hit.children) ? hit.children : [];
    }
    var title = getVal(/^(名称|任务名)$/) || "委托任务";
    var rank = getVal(/^等级$/) || "D";
    var cat = getVal(/^类别$/);
    var issuer = getVal(/^发布方$/);
    var status = getVal(/^当前状态$|^状态$/) || "进行中";
    var code = getVal(/^编号$/);
    var deadline = getVal(/^期限$/);
    var note = getVal(/^备注$/);
    var rewards = getKids(/^报酬$/);
    var goals = getKids(/^目标$/);
    var sCls = /已完成|完成/.test(status) ? "is-done" : (/失败/.test(status) ? "is-fail" : "is-active");
    var rCls = /^[SA]$/.test(rank) ? "is-high" : (/^[BC]$/.test(rank) ? "is-mid" : "is-low");

    return '<section class="gp gp-quest ' + sCls + '">' +
      '<header class="gp-quest-head">' +
        '<div class="gp-quest-seal ' + rCls + '">' + esc(rank) + "</div>" +
        '<div class="gp-quest-id">' +
          '<div class="gp-quest-kicker">' + esc([cat || "委托", issuer, code].filter(Boolean).join(" · ")) + "</div>" +
          '<h4 class="gp-title">' + esc(title) + "</h4>" +
          (deadline ? '<small class="gp-quest-due">期限：' + esc(deadline) + "</small>" : "") +
        "</div>" +
        '<span class="gp-quest-status ' + sCls + '">' + esc(status) + "</span>" +
      "</header>" +
      '<div class="gp-quest-body">' +
        (goals.length ? (
          '<ul class="gp-quest-goals">' + goals.map(function (g) {
            var txt = String(g.key || g.value || "").trim();
            var done = /^\[完成\]/.test(txt);
            var locked = /^\[未解锁\]/.test(txt);
            var clean = txt.replace(/^\[(完成|未解锁)\]\s*/, "");
            return '<li class="' + (done ? "is-done" : (locked ? "is-locked" : "is-open")) + '">' +
              '<i>' + (done ? "✓" : (locked ? "◈" : "◆")) + "</i><span>" + esc(clean) + "</span></li>";
          }).join("") + "</ul>"
        ) : "") +
        (rewards.length ? (
          '<div class="gp-quest-rewards"><em>报酬</em>' + rewards.map(function (rw) {
            return '<span class="gp-rew-chip"><small>' + esc(rw.key) + "</small><b>" + esc(rw.value || "—") + "</b></span>";
          }).join("") + "</div>"
        ) : "") +
        (note ? '<p class="gp-quest-note">' + esc(note) + "</p>" : "") +
      "</div>" +
    "</section>";
  }

  function renderGameData(raw) {
    /* 208 的模板是 <游戏数据面板> 包着若干个 <game_data>；这里统一剥掉外层标签，
       让一次输出里的武器 / 防具 / 技能 / 任务各自成卡。 */
    var tree = parseYaml(String(raw || "").replace(/<\/?game_data[^>]*>/g, "\n"));
    if (!tree.length) return "";
    /* 顶层通常只有一个节点（武器/防具/技能/任务…），也可能并列多个 */
    var cards = tree.map(function (node) {
      var kind = node.key;
      if (/^任务/.test(kind)) return renderQuestCard(node);
      var kids = (node.children || []).slice();
      var titleNode = kids.filter(function (c) { return /^(名称|任务名)$/.test(c.key); })[0];
      var title = (titleNode && titleNode.value) || kind;
      var badgeKeys = ["品阶", "等级", "品质", "类型", "类别", "状态"];
      var badges = [], usedKey = { "名称": 1, "任务名": 1 };
      kids.forEach(function (c) {
        if (badgeKeys.indexOf(c.key) >= 0 && c.value) { badges.push(c.value); usedKey[c.key] = 1; }
      });
      var body = kids.filter(function (c) { return !usedKey[c.key]; });
      return '<section class="gp gp-data"><header class="gp-head">' + icon("i-grid", "gp-ico") +
        '<h4 class="gp-title">' + esc(title) + '</h4><span class="gp-kind">' + esc(kind) + "</span>" +
        (badges.length ? '<div class="gp-badges">' + badges.slice(0, 4).map(function (b) {
          return '<span class="gp-b">' + esc(b) + "</span>";
        }).join("") + "</div>" : "") +
        "</header>" + renderYamlRoot(body) + "</section>";
    }).join("");
    return '<div class="gp-data-wrap">' + cards + "</div>";
  }

  /* ============================================================
     折叠卡（小剧场 / 平行世界）
     ============================================================ */
  function renderFold(tag, raw) {
    var isDream = tag === "dream_parallel_event";
    var label = isDream ? "平行世界 · 另一条命轨" : "小剧场";
    var body = String(raw || "").trim();
    if (!body) return "";
    return '<details class="gp gp-fold' + (isDream ? " gp-dream" : "") + '">' +
      "<summary>" + icon(isDream ? "i-branch" : "i-quill", "gp-ico") + "<span>" + label + "</span>" +
      '<em class="gp-fold-peek">' + esc(body.replace(/\s+/g, " ").slice(0, 42)) + "…</em></summary>" +
      '<div class="gp-fold-body">' + esc(body).replace(/\n/g, "<br>") + "</div></details>";
  }

  /* ============================================================
     对外：单块 / 整组
     ============================================================ */
  ST.renderPanelBlock = function (tag, raw) {
    /* 空块（模型只写了标签没写内容）不生成空卡片 */
    if (!raw || !String(raw).trim()) return "";
    try {
      if (tag === "战斗结算") return '<details class="gp gp-fold" open><summary>战斗结算</summary><div class="gp-fold-body">' +
        esc(raw.trim()).replace(/\n/g, "<br>") + "</div></details>";
      const titles={"世界动态·纪元轨迹":"纪元轨迹",奥义:"奥义觉醒",奥义演出:"奥义 · 终极演出",权能:"权能觉醒",法则:"法则制定",章节:"章节",location_card:"地点档案"};
      if(Object.hasOwn(titles,tag)){
        const text=esc(ST.stripThoughts(raw).trim()).replace(/\n/g,"<br>");
        const extraCls=tag==="奥义演出"?" gp-ult":"";
        return '<section class="gp gp-game'+extraCls+'"><header class="gp-head">'+icon(tag==='location_card'?'i-map':(tag==='奥义演出'?'i-flame':'i-scroll'),'gp-ico')+
          '<h4 class="gp-title">'+titles[tag]+'</h4></header><div class="gp-fold-body">'+text+'</div></section>';
      }
      if (UNIT_META[tag]) return renderUnit(tag, raw);
      if (tag === "检定结算") return renderCheck(raw);
      if (tag === "生产结算") return renderCraft(raw);
      if (tag === "战争结算") return renderWar(raw);
      if (tag === "命运双骰") {
        var hm = raw.match(/希望[骰\s]*2?d12\s*[=＝:：]\s*(\d+)/i);
        var fm = raw.match(/绝望[骰\s]*2?d12\s*[=＝:：]\s*(\d+)/i);
        var vm = raw.match(/【([^】]+)】/);
        return ST.renderFateDice(hm ? hm[1] : NaN, fm ? fm[1] : NaN, vm ? vm[1] : "");
      }
      if (tag === "死亡结算" || tag === "回溯结算" || tag === "档案清算") return renderFatal(tag, raw);
      if (tag === "游戏数据面板" || tag === "game_data") return renderGameData(raw);
      if (tag === "小剧场" || tag === "dream_parallel_event") return renderFold(tag, raw);
      return "";
    } catch (e) {
      /* 渲染失败绝不能把整段正文带崩：降级成可折叠原文 */
      return '<details class="gp gp-fold gp-broken"><summary>面板解析失败（' + esc(tag) + "）</summary>" +
        '<div class="gp-fold-body">' + esc(raw) + "</div></details>";
    }
  };

  /** 按出现顺序渲染整组面板 */
  ST.renderPanels = function (parsed) {
    if (!parsed || !parsed.panels) return "";
    var order = parsed.panelOrder || Object.keys(parsed.panels);
    var cursor = {};
    var out = [];
    order.forEach(function (tag) {
      var list = parsed.panels[tag] || [];
      var i = cursor[tag] || 0;
      if (i >= list.length) return;
      cursor[tag] = i + 1;
      var html = ST.renderPanelBlock(tag, list[i]);
      if (html) out.push(html);
    });
    return out.join("");
  };

  /* 供测试与其他模块使用 */
  /* ---- 从 <战斗结算> 原文里读敌人名 ----------------------------------------
     只读、不编造：读不到就返回空串，由界面退回「战斗中」空态。
     坑：卡里的模板写的是 `{攻击结算}` 这种占位符，模型会原样抄下来，
     照抄会让先攻顺序里出现一个叫「{攻击结算}」的单位。 */
  function isPlaceholderName(s) {
    if (!s) return true;
    if (/^[{[（(][^}\])）]*[}\])）]$/.test(s)) return true;
    return /^(攻击结算|战斗结算|升级提示|战斗日志|结算|战况)$/.test(s);
  }

  ST.combatEnemyName = function (text) {
    var lines = String(text || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) return "";
    var name = String(lines[0] || "")
      .replace(/^(遭遇战|战斗|战况总览|战况|交战|战斗回合)\s*[·:：]?\s*/, "").trim();
    if (!isPlaceholderName(name)) return name;
    for (var i = 1; i < lines.length && i < 6; i++) {
      var cand = lines[i];
      if (isPlaceholderName(cand)) continue;
      if (/[|｜]/.test(cand)) continue;        /* 键值行不是名字 */
      if (cand.length > 18) continue;
      return cand.replace(/^(敌情|敌人|对手|遭遇)\s*[·:：]?\s*/, "").trim();
    }
    return "";
  };

  /* ---- 从 <战斗结算> 里读先攻判定 ------------------------------------------
     卡内模板：`先攻判定：旅人 1d20+3 = 16 ｜ 魔狼 1d20+2 = 9 → 旅人先攻`
     也吃 `先攻判定：旅人 16 ｜ 魔狼 9` 这种没写表达式的。
     读不到任何一项就返回 [] —— 界面据此显示「按出场顺序」，绝不替模型排座次。 */
  ST.parseInitiative = function (text) {
    var lines = String(text || "").split(/\r?\n/);
    var line = "";
    /* 优先含分隔符的那行（真正的判定行），否则退回第一条提到先攻的行 */
    for (var i = 0; i < lines.length; i++) {
      if (/先攻/.test(lines[i]) && /[｜|]/.test(lines[i])) { line = lines[i]; break; }
    }
    if (!line) for (var j = 0; j < lines.length; j++) { if (/先攻/.test(lines[j])) { line = lines[j]; break; } }
    if (!line) return [];
    var seg = line.replace(/^[^:：]*[:：]\s*/, "");          /* 去掉「先攻判定：」前缀 */
    seg = seg.replace(/[→\-—>＞]+\s*[^｜|]{0,14}先攻\s*$/, ""); /* 去掉「→ 旅人先攻」尾巴 */
    var parts = seg.split(/[｜|]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var out = [];
    parts.forEach(function (p, idx) {
      var name = "", expr = "", value = null;
      var m = /^(.+?)\s*[=＝]\s*(-?\d+)\s*$/.exec(p);
      if (m) {
        var left = m[1].trim();
        var dm = /(\d*d\d+(?:\s*[+\-]\s*\d+)?)\s*$/.exec(left);
        if (dm) { expr = dm[1].replace(/\s+/g, ""); name = left.slice(0, dm.index).trim(); }
        else name = left;
        value = Number(m[2]);
      } else {
        var m2 = /^(.+?)\s+(-?\d+)\s*$/.exec(p);
        if (!m2) return;
        name = m2[1].trim();
        value = Number(m2[2]);
      }
      if (!name || !isFinite(value) || isPlaceholderName(name)) return;
      out.push({ name: name, expr: expr, value: value, order: idx });
    });
    /* 值大的先动；同值保持原文顺序（并列由模型自己交代，界面不擅自改判） */
    out.sort(function (a, b) { return (b.value - a.value) || (a.order - b.order); });
    return out;
  };

  /* ---- 从 <enemy_data> 结构化块里读敌情 --------------------------------------
     比从 <战斗结算> 正文里抠名字可靠：名称、HP、等阶、防御、先攻都是显式字段。
     读不到的字段留空/null，界面照旧显示「以战斗结算文本为准」，不代填。 */
  ST.enemyFromData = function (raw) {
    var out = { name: "", hp: null, hpMax: null, tier: "", level: "", def: "", init: "", att: "", count: "", form: "" };
    if (!raw) return out;
    var parsed = parseBracket(raw);
    var row = function (k) {
      var hit = null;
      (parsed.rows || []).forEach(function (r) { if (!hit && r.key === k) hit = r; });
      return hit;
    };
    var nameRow = row("名称");
    if (nameRow && nameRow.vals.length && !isPlaceholderName(nameRow.vals[0])) out.name = nameRow.vals[0];
    var hpRow = row("HP");
    if (hpRow) {
      var pair = resourcePair(hpRow.vals);
      out.hp = pair.current;
      out.hpMax = pair.max;
      out.hpReported = true;
    }
    var t = row("等阶"); if (t && t.vals.length) out.tier = t.vals[0];
    var lv = row("等级"); if (lv && lv.vals.length) out.level = lv.vals[0];
    var df = row("防御值") || row("防御");
    if (df && df.vals.length) out.def = df.vals.filter(Boolean).join(" ");
    var ini = row("先攻修正") || row("先攻");
    if (ini && ini.vals.length) out.init = ini.vals.filter(Boolean).join(" ");
    var at = row("攻击");
    if (at && at.vals.length) out.att = at.vals.filter(Boolean).join(" ");
    var cnt = row("数量") || row("剩余数量");
    if (cnt && cnt.vals.length) out.count = cnt.vals[0];
    var fm = row("形态");
    if (fm && fm.vals.length) out.form = fm.vals[0];
    return out;
  };

  // 只读取当前连续战斗楼层，按时间正序回放；不重复执行变量或骰子结算。
  ST.combatFrames = function (messages) {
    var frames = [];
    for (var i = messages.length - 1; i >= 0; i--) {
      var m = messages[i];
      if (m.role !== "assistant") continue;
      var p = m.parsed || {}, tags = p.unknown || {}, panels = p.panels || {};
      const inline=[];
      ST.replaceStoryPanels(p.maintext||'',(tag,raw)=>{if(tag==='enemy_data')inline.push(raw);return '';});
      var enemies = [...(panels.enemy_data||[]),...inline];
      if(!enemies.length && tags.enemy_data) enemies=[tags.enemy_data];
      var text = String(tags["战斗结算"] || "").trim();
      if (!text && !enemies.length) break;
      frames.push({text:text, enemies:enemies.map(ST.enemyFromData)});
    }
    return frames.reverse();
  };

  ST.PANELS = {
    parseBracket: parseBracket,
    parsePipe: parsePipe,
    parseYaml: parseYaml,
    renderBlock: function (t, r) { return ST.renderPanelBlock(t, r); },
    renderYamlRoot: renderYamlRoot
  };
})(window.ST);
