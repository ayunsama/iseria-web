/* ============================================================
   伊瑟利亚大陆 · 1:1 完整 7 步角色创建大厅（纯羊皮纸工艺）
   完整移植原卡首页创建器：起源开场白 / 种族与魔力回路 / 职业等级与六维加点 /
   多选加护体系 / 374 件装备点数系统 + 传奇装备 AI 定制 / 英灵与同伴 / DLC 开关
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var STEPS = [
    { id: 1, title: "起源开场" },
    { id: 2, title: "身份回路" },
    { id: 3, title: "职业六维" },
    { id: 4, title: "加护命格" },
    { id: 5, title: "装备点数" },
    { id: 6, title: "英灵同伴" },
    { id: 7, title: "扩展启程" }
  ];

  function createDraft() {
    var D = window.ISERIA || {};
    var H = D.HALL || {};
    var races = H.races || [];
    var homelands = H.homelands || [];
    var profKeys = Object.keys(D.PROFESSIONS || { 战士: 1 });
    return {
      step: 1,
      openingIdx: -1, // -1 = 自定义开局；>=0 = 指定开场白
      name: "莱恩哈特",
      gender: "男",
      age: 18,
      race: races[0] ? (races[0].name || races[0]) : "人类",
      origin: homelands[0] ? (homelands[0].name || homelands[0]) : "阿尔比恩王国",
      aptitude: "优秀",
      circuit: "普通",
      faith: "未誓约",
      backstory: "",
      jobs: { [profKeys[0] || "战士"]: 1 },
      attrs: { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10 },
      blessings: [],
      eqJob: "全部",
      eqCat: "全部",
      eqQuery: "",
      pickedEquips: [], // [{ id, name, cost, rank, slot, cat, stats, desc }]
      customLegends: [], // AI 定制传奇装备
      legendPrompt: "",
      legendBusy: false,
      heroId: "",
      companionNames: [],
      dlcs: { sheep: false, yan: false, ifend: false }
    };
  }

  var draft = createDraft();

  function totalLevel() {
    return Math.max(1, Object.values(draft.jobs).reduce(function (s, n) { return s + (Number(n) || 0); }, 0));
  }
  function totalEquipBudget() {
    var per = (window.ISERIA && window.ISERIA.HALL && window.ISERIA.HALL.equipPointsPerLevel) || 5;
    return totalLevel() * per;
  }
  function usedEquipBudget() {
    return draft.pickedEquips.reduce(function (s, x) { return s + (Number(x.cost) || 1); }, 0);
  }
  function totalAttrBudget() {
    return 66 + Math.floor((totalLevel() - 1) / 2);
  }
  function usedAttrPoints() {
    return Object.values(draft.attrs).reduce(function (s, n) { return s + (Number(n) || 0); }, 0);
  }

  function randomizeDraft() {
    var D = window.ISERIA || {};
    var H = D.HALL || {};
    var pick = function (arr) { return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; };
    var names = ["莱恩哈特", "艾尔文", "塞巴斯蒂安", "卡莲", "芙蕾雅", "罗兰", "伊莎贝拉", "克劳德", "阿斯特拉"];
    draft.name = pick(names) || "旅人";
    draft.gender = pick(["男", "女"]) || "男";
    draft.age = 16 + Math.floor(Math.random() * 12);
    var r = pick(H.races || []);
    if (r) draft.race = r.name || r;
    var hm = pick(H.homelands || []);
    if (hm) draft.origin = hm.name || hm;
    draft.aptitude = pick(["普通", "优秀", "卓越", "天才"]) || "优秀";
    draft.circuit = pick(["普通", "优良", "稀有", "完美"]) || "优良";
    var profs = Object.keys(D.PROFESSIONS || { 战士: 1 });
    var j1 = pick(profs) || "战士";
    draft.jobs = {};
    draft.jobs[j1] = 1 + Math.floor(Math.random() * 3);
    draft.attrs = { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10 };
    var rem = Math.max(0, totalAttrBudget() - usedAttrPoints());
    var ks = Object.keys(draft.attrs);
    while (rem-- > 0) draft.attrs[pick(ks)]++;
    var bls = H.blessings || [];
    var b1 = pick(bls);
    draft.blessings = b1 ? [b1.name || b1] : [];
    var h1 = pick(D.HEROES || []);
    draft.heroId = h1 ? h1.id : "";
  }

  async function generateLegendEquip(mountBody) {
    var store = window.ST && window.ST.store;
    var settings = store && store.state && store.state.settings;
    var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());
    var note = draft.legendPrompt.trim() || ("适合" + Object.keys(draft.jobs).join("/") + "的专属传奇装备");

    if (!hasApi) {
      draft.customLegends.push({
        name: "星辉旧誓 · " + (draft.name || "旅人") + "之刃",
        rank: "传说",
        slot: "主手",
        desc: "（离线生成示例）" + note + "。剑脊流淌淡金微光，首次命中附加星辉灼痕。"
      });
      if (window.VELLUM) window.VELLUM.toast("传奇装备已生成", "未填 API Key，已生成离线示例装备（配置 Key 后由 AI 专属定制）。", "info");
      renderHallBody(mountBody);
      return;
    }

    draft.legendBusy = true;
    renderHallBody(mountBody);
    try {
      var router = window.ST.createApiRouter(settings.api);
      var prompt = "你是《伊瑟利亚大陆》装备铸造师。请为角色（姓名:" + draft.name + "，种族:" + draft.race + "，职业:" + Object.keys(draft.jobs).join("/") +
        "，需求:" + note + "）定制一件传奇装备，仅返回合法 JSON：{ \"name\": \"装备名\", \"rank\": \"传说\", \"slot\": \"主手/胸甲/饰品\", \"desc\": \"不超过70字的西幻质感描述与机制\" }";
      var raw = "";
      await window.ST.sendStream(router, {
        task: "story",
        messages: [{ role: "user", content: prompt }],
        onChunk: function (d) { raw += d; }
      });
      var m = raw.match(/\{[\s\S]*\}/);
      var obj = m ? JSON.parse(m[0]) : null;
      if (obj && obj.name) {
        draft.customLegends.push({ name: obj.name, rank: obj.rank || "传说", slot: obj.slot || "主手", desc: obj.desc || "" });
        if (window.VELLUM) window.VELLUM.toast("传奇装备铸成", obj.name, "success");
      }
    } catch (e) {
      if (window.VELLUM) window.VELLUM.toast("定制失败", String((e && e.message) || e), "danger");
    } finally {
      draft.legendBusy = false;
      renderHallBody(mountBody);
    }
  }

  async function commitCharacter() {
    var D = window.ISERIA || {};
    var store = window.ST && window.ST.store;
    if (!store) return;
    var chat = store.activeChat();
    if (!chat) return;

    // 若选定了官方开场白，先启动该开场白再覆盖我们的自定义旅人面板与行囊
    if (draft.openingIdx >= 0 && D.OPENINGS && D.OPENINGS[draft.openingIdx]) {
      await store.startWithOpening(D.OPENINGS[draft.openingIdx]);
      chat = store.activeChat();
    }

    var next = window.ST.clone((chat && chat.variables) || window.ST.initialStatData());
    var lv = totalLevel();
    var con = Number(draft.attrs.体质) || 10;
    var intv = Number(draft.attrs.智力) || 10;
    var wis = Number(draft.attrs.感知) || 10;
    var hpMax = 35 + lv * 12 + Math.max(0, con - 10) * 5;
    var mpMax = 20 + lv * 6 + Math.max(0, intv - 10) * 4;
    var spMax = 30 + lv * 7;
    var fpMax = draft.faith && draft.faith !== "未誓约" ? (20 + lv * 4 + Math.max(0, wis - 10) * 3) : 0;

    next.主角 = next.主角 || {};
    next.主角.基础信息 = Object.assign({}, next.主角.基础信息 || {}, {
      姓名: draft.name.trim() || "旅人",
      性别: draft.gender,
      年龄: Number(draft.age) || 18,
      种族: draft.race,
      信仰: draft.faith,
      背景: draft.backstory.trim(),
      资质: { 等级: draft.aptitude, 描述: "开局禀赋", 经验获取效率: ({ 低劣: 70, 平庸: 85, 普通: 100, 优秀: 115, 卓越: 130, 天才: 150 }[draft.aptitude] || 100) },
      魔力回路: { 品阶: draft.circuit, 描述: "开局觉醒回路" }
    });
    next.主角.等阶 = (D.tierOfLevel && D.tierOfLevel(lv)) || "黑铁初阶";
    next.主角.基础属性 = Object.assign({}, draft.attrs, { 未分配点数: Math.max(0, totalAttrBudget() - usedAttrPoints()) });

    var jobMap = {};
    Object.keys(draft.jobs).forEach(function (k) {
      if (draft.jobs[k] > 0) jobMap[k] = { 等级: draft.jobs[k] };
    });
    next.主角.基础状态 = Object.assign({}, next.主角.基础状态 || {}, {
      总等级: lv,
      冒险者等级: lv >= 12 ? "A" : lv >= 8 ? "B" : lv >= 5 ? "C" : lv >= 3 ? "D" : "F",
      HP: { 当前: hpMax, 最大: hpMax },
      MP: { 当前: mpMax, 最大: mpMax },
      SP: { 当前: spMax, 最大: spMax },
      信仰之池: { 当前: fpMax, 最大: fpMax },
      职业信息: jobMap
    });

    next.主角.资产与能力 = next.主角.资产与能力 || {};
    var blessObj = {};
    draft.blessings.forEach(function (b) { blessObj[b] = { 等级: 1, 描述: "开局所获加护" }; });
    next.主角.资产与能力.加护 = blessObj;

    var inv = Object.assign({}, next.主角.资产与能力.物品栏 || {});
    var equipBar = Object.assign({}, next.主角.资产与能力.装备栏 || {});
    draft.pickedEquips.concat(draft.customLegends).forEach(function (eq) {
      inv[eq.name] = {
        物品大类: eq.cat || "装备",
        品阶: eq.rank || "优良",
        装备位: eq.slot || "无",
        面板效果: eq.stats || {},
        附加词条: {},
        特别机制: "",
        数量: 1,
        其它说明: eq.desc || ""
      };
      if (eq.slot && eq.slot !== "无" && !equipBar[eq.slot]) {
        equipBar[eq.slot] = { 物品名: eq.name, 品阶: eq.rank || "优良", 面板效果: eq.stats || {} };
      }
    });
    next.主角.资产与能力.物品栏 = inv;
    next.主角.资产与能力.装备栏 = equipBar;

    if (draft.heroId && Array.isArray(D.HEROES)) {
      var h = D.HEROES.find(function (x) { return x.id === draft.heroId; });
      if (h) {
        next.英灵 = Object.assign({}, next.英灵 || {}, {
          名称: h.name,
          残响之力: 30,
          状态: "苏醒",
          契约度: 20,
          英灵殿: Object.assign({}, (next.英灵 && next.英灵.英灵殿) || {}, { [h.name]: { 羁绊: 20, 状态: "苏醒" } })
        });
      }
    }

    if (draft.companionNames.length && Array.isArray(D.COMPANIONS)) {
      next.同伴 = Object.assign({}, next.同伴 || {});
      draft.companionNames.forEach(function (cn) {
        var c = D.COMPANIONS.find(function (x) { return x.name === cn; });
        if (c) {
          next.同伴[c.name] = {
            姓名: c.name,
            身份: c.title || c.role || "同伴",
            状态: "同行",
            好感度: 50,
            基础状态: { HP: { 当前: 60, 最大: 60 }, MP: { 当前: 30, 最大: 30 } },
            备注: c.desc || ""
          };
        }
      });
    }

    next.世界 = Object.assign({}, next.世界 || {}, { 当前位置: draft.origin, 当前地点: draft.origin });
    next.$flags = Object.assign({}, next.$flags || {}, { dlc: Object.assign({}, draft.dlcs) });

    await store.setChatVariables(next, store.activeChat());
    if (window.VELLUM) {
      window.VELLUM.toast("旅人已成书", draft.name + "（Lv." + lv + " · " + Object.keys(jobMap).join("/") + "）正式踏入伊瑟利亚！", "success");
      window.VELLUM.closeModal();
      window.VELLUM.openWing("dossier", "profile");
    }
  }

  function renderHallBody(body) {
    var D = window.ISERIA || {};
    var H = D.HALL || {};
    var stepNav =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;padding:8px;border-radius:9px;background:var(--paper-3);border:1px solid var(--line);">' +
        STEPS.map(function (st) {
          return '<button class="btn btn-sm ' + (st.id === draft.step ? "btn-wax" : "") + '" data-hstep="' + st.id + '" type="button">' + st.id + '. ' + st.title + '</button>';
        }).join("") +
      '</div>';

    var pane = "";
    if (draft.step === 1) {
      var ops = D.OPENINGS || [];
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">选择开局剧本（或保留纯自定义开局）</span>' +
          '<button class="btn btn-sm ' + (draft.openingIdx === -1 ? "btn-wax" : "") + '" data-hop="-1" type="button">纯自定义开局</button></div>' +
          '<div class="opening-grid">' +
            ops.map(function (op, i) {
              var on = draft.openingIdx === i;
              return '<button class="opening-card" data-hop="' + i + '" type="button" style="border:' + (on ? "2px solid var(--wax)" : "1px solid var(--line)") + ';">' +
                '<img src="assets/openings/op' + ((i % 9) + 1) + '.webp" alt="' + esc(op.name) + '" />' +
                '<div class="opening-card-body"><strong>' + (on ? "✦ " : "") + esc(op.name) + '</strong><p>' + esc(String(op.desc || "").slice(0, 56)) + '</p></div></button>';
            }).join("") +
          '</div></div>';
    } else if (draft.step === 2) {
      var races = (H.races || []).map(function (x) { return typeof x === "string" ? { name: x, desc: "" } : x; });
      var homelands = (H.homelands || []).map(function (x) { return typeof x === "string" ? x : x.name; });
      var gods = (D.GODS || []).map(function (g) { return g.name; });
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">基础身份、资质与魔力回路</span></div>' +
          '<div class="grid-3" style="margin-bottom:12px;">' +
            '<div class="field"><label>姓名</label><input id="ch-name" value="' + esc(draft.name) + '" /></div>' +
            '<div class="field"><label>性别</label><select id="ch-gender">' + ["男", "女", "不限"].map(function (g) { return '<option' + (draft.gender === g ? " selected" : "") + '>' + g + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>年龄</label><input type="number" id="ch-age" value="' + draft.age + '" min="3" max="500" /></div>' +
            '<div class="field"><label>出生地</label><select id="ch-origin">' + (homelands.length ? homelands : ["阿尔比恩王国", "奥尔德南帝国", "卡兰蒂亚城邦"]).map(function (hm) { return '<option' + (draft.origin === hm ? " selected" : "") + '>' + esc(hm) + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>先天资质</label><select id="ch-apt">' + ["低劣", "平庸", "普通", "优秀", "卓越", "天才"].map(function (a) { return '<option' + (draft.aptitude === a ? " selected" : "") + '>' + a + '</option>'; }).join("") + '</select></div>' +
            '<div class="field"><label>魔力回路品阶</label><select id="ch-cir">' + ["无回路", "低劣", "普通", "优良", "稀有", "完美"].map(function (c) { return '<option' + (draft.circuit === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></div>' +
            '<div class="field" style="grid-column:1/-1;"><label>信仰誓约</label><select id="ch-faith"><option value="未誓约">未誓约（自由行者）</option>' + gods.map(function (g) { return '<option' + (draft.faith === g ? " selected" : "") + '>' + esc(g) + '</option>'; }).join("") + '</select></div>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:700;color:var(--ink-1);margin-bottom:6px;">选择种族</div>' +
          '<div class="grid-3">' +
            (races.length ? races : [{ name: "人类", desc: "均衡适应" }]).map(function (r) {
              var on = draft.race === r.name;
              return '<button class="tree-node ' + (on ? "is-owned" : "") + '" data-hrace="' + esc(r.name) + '" type="button"><strong>' + esc(r.name) + '</strong><p>' + esc(String(r.desc || "").slice(0, 44)) + '</p></button>';
            }).join("") +
          '</div>' +
        '</div>';
    } else if (draft.step === 3) {
      var profs = Object.keys(D.PROFESSIONS || { 战士: 1 });
      var attrLeft = totalAttrBudget() - usedAttrPoints();
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">职业等级分配（可多职业兼修）</span><span class="tag is-wax">总等级 Lv.' + totalLevel() + ' · 装备点数 ' + totalEquipBudget() + ' 点</span></div>' +
          '<div class="grid-2">' +
            profs.map(function (p) {
              var lv = Number(draft.jobs[p]) || 0;
              return '<div class="bag-edit-row" style="margin:0;"><div><strong>' + esc(p) + '</strong><div style="font-size:11px;color:var(--ink-2);">' + esc((D.PROFESSIONS[p] && D.PROFESSIONS[p].tree) || "") + '</div></div>' +
                '<div style="display:flex;gap:5px;align-items:center;">' +
                  '<button class="btn btn-sm" data-jmod="' + esc(p) + '" data-jd="-1" type="button">-</button>' +
                  '<b style="min-width:34px;text-align:center;">Lv.' + lv + '</b>' +
                  '<button class="btn btn-sm" data-jmod="' + esc(p) + '" data-jd="1" type="button">+</button>' +
                '</div></div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><span class="card-title">六维基础属性分配</span><span class="tag ' + (attrLeft >= 0 ? "is-forest" : "is-wax") + '">剩余可分配：' + attrLeft + ' 点</span></div>' +
          '<div class="grid-3">' +
            Object.keys(draft.attrs).map(function (k) {
              var v = draft.attrs[k];
              var mod = Math.floor((v - 10) / 2);
              return '<div class="bag-edit-row" style="margin:0;"><div><strong>' + k + '</strong> <small style="color:var(--forest);">(' + (mod >= 0 ? "+" + mod : mod) + ')</small></div>' +
                '<div style="display:flex;gap:5px;align-items:center;">' +
                  '<button class="btn btn-sm" data-amod="' + k + '" data-ad="-1" type="button">-</button>' +
                  '<b style="min-width:24px;text-align:center;">' + v + '</b>' +
                  '<button class="btn btn-sm" data-amod="' + k + '" data-ad="1" type="button">+</button>' +
                '</div></div>';
            }).join("") +
          '</div>' +
        '</div>';
    } else if (draft.step === 4) {
      var allBless = [].concat(H.blessings || [], H.blessingDestinies || [], H.blessingOrigin || []);
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">加护与命格（可多选）</span><span class="tag is-wax">已选 ' + draft.blessings.length + ' 项</span></div>' +
          '<div class="grid-2">' +
            allBless.slice(0, 30).map(function (b) {
              var nm = typeof b === "string" ? b : (b.name || b.title || "");
              var desc = typeof b === "string" ? "" : (b.desc || b.effect || "");
              var on = draft.blessings.indexOf(nm) >= 0;
              return '<button class="tree-node ' + (on ? "is-owned" : "") + '" data-hbl="' + esc(nm) + '" type="button">' +
                '<div style="display:flex;justify-content:space-between;"><strong>' + (on ? "✓ " : "") + esc(nm) + '</strong></div>' +
                '<p>' + esc(String(desc).slice(0, 66)) + '</p></button>';
            }).join("") +
          '</div></div>';
    } else if (draft.step === 5) {
      var budget = totalEquipBudget();
      var used = usedEquipBudget();
      var left = budget - used;
      var dbAll = [];
      if (D.EQUIP_DB) {
        Object.keys(D.EQUIP_DB).forEach(function (cat) {
          (D.EQUIP_DB[cat] || []).forEach(function (it) { dbAll.push(Object.assign({ _cat: cat }, it)); });
        });
      }
      var jobs = ["全部"].concat((D.EQUIP_JOBS || []).map(function (j) { return typeof j === "string" ? j : (j.name || j.id); }).filter(Boolean));
      var cats = ["全部"].concat(Object.keys(D.EQUIP_DB || {}));
      var kw = draft.eqQuery.trim().toLowerCase();
      var filtered = dbAll.filter(function (it) {
        if (draft.eqCat !== "全部" && it._cat !== draft.eqCat) return false;
        if (draft.eqJob !== "全部" && it.job && it.job !== "通用" && String(it.job).indexOf(draft.eqJob) < 0) return false;
        if (kw && !String(it.name || "").toLowerCase().includes(kw) && !String(it.desc || "").toLowerCase().includes(kw)) return false;
        return true;
      }).slice(0, 24);

      pane =
        '<div class="card"><div class="card-head"><span class="card-title">行囊 · 374 件原版装备点数系统</span>' +
          '<span class="tag is-wax">预算 ' + budget + ' 点（Lv.' + totalLevel() + '×5） · 已用 ' + used + ' · 剩余 ' + left + '</span></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
            cats.map(function (c) { return '<button class="btn btn-sm ' + (draft.eqCat === c ? "btn-wax" : "") + '" data-eqcat="' + esc(c) + '" type="button">' + esc(c) + '</button>'; }).join("") +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap;">' +
            '<input id="ch-eq-q" value="' + esc(draft.eqQuery) + '" placeholder="按装备名称或属性关键词搜索…" style="flex:1;min-width:180px;padding:6px 10px;border:1px solid var(--line-strong);border-radius:6px;background:#fffdf8;" />' +
            '<select id="ch-eq-job" style="padding:6px 9px;border:1px solid var(--line-strong);border-radius:6px;background:#fffdf8;">' +
              jobs.slice(0, 22).map(function (j) { return '<option' + (draft.eqJob === j ? " selected" : "") + '>' + esc(j) + '</option>'; }).join("") +
            '</select>' +
            '<button class="btn btn-sm" id="ch-eq-clear" type="button">清空已选 (' + draft.pickedEquips.length + ')</button>' +
          '</div>' +
          '<div class="grid-3">' +
            filtered.map(function (eq) {
              var cost = Number(eq.cost) || 1;
              var picked = draft.pickedEquips.some(function (x) { return x.id === eq.id; });
              var cant = !picked && cost > left;
              return '<button class="tree-node ' + (picked ? "is-owned" : "") + '" data-eqpick="' + esc(eq.id) + '" type="button" ' + (cant ? "disabled style='opacity:0.48;'" : "") + '>' +
                '<div style="display:flex;justify-content:space-between;gap:4px;"><strong>' + (picked ? "✓ " : "") + esc(eq.name) + '</strong><span class="tag is-wax">' + cost + '点</span></div>' +
                '<div style="font-size:11px;color:var(--ink-3);">' + esc([eq.rank, eq.slot, eq.job].filter(Boolean).join(" · ")) + '</div>' +
                '<p>' + esc(String(eq.desc || "").slice(0, 52)) + '</p></button>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><span class="card-title">✦ 传奇装备 · AI 专属定制（不占装备点数）</span><span class="tag">' + draft.customLegends.length + ' 件</span></div>' +
          '<div class="input-row" style="margin-bottom:8px;">' +
            '<input id="ch-leg-inp" value="' + esc(draft.legendPrompt) + '" placeholder="描述你想要的专属传奇武器/护符外观与特性……" />' +
            '<button class="btn btn-dark" id="ch-leg-go" type="button" ' + (draft.legendBusy ? "disabled" : "") + '>' + (draft.legendBusy ? "铸造中…" : "AI 铸造") + '</button>' +
          '</div>' +
          draft.customLegends.map(function (l) {
            return '<div class="bag-edit-row"><div><strong>' + esc(l.name) + '</strong> <span class="tag is-wax">' + esc(l.rank + " · " + l.slot) + '</span><div style="font-size:12px;color:var(--ink-2);">' + esc(l.desc) + '</div></div></div>';
          }).join("") +
        '</div>';
    } else if (draft.step === 6) {
      var heroes = D.HEROES || [];
      var comps = D.COMPANIONS || [];
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">开局缔结英灵（单选，可留空待剧情邂逅）</span><button class="btn btn-sm" data-hhero="" type="button">不选英灵</button></div>' +
          '<div class="grid-4">' +
            heroes.map(function (h) {
              var on = draft.heroId === h.id;
              return '<div class="portrait-card" data-hhero="' + esc(h.id) + '" style="border:' + (on ? "2px solid var(--wax)" : "1px solid var(--line)") + ';">' +
                '<div class="p-img"><img src="' + esc(h.img) + '" alt="' + esc(h.name) + '" loading="lazy" /><span class="p-badge">' + (on ? "✦ 已缔结" : esc(h.title || "")) + '</span></div>' +
                '<div class="p-body"><div class="p-name">' + esc(h.name) + '</div></div></div>';
            }).join("") +
          '</div></div>' +
        '<div class="card"><div class="card-head"><span class="card-title">初始同行同伴（可多选）</span><span class="tag">已选 ' + draft.companionNames.length + ' 位</span></div>' +
          '<div class="grid-3">' +
            comps.map(function (c) {
              var on = draft.companionNames.indexOf(c.name) >= 0;
              return '<button class="tree-node ' + (on ? "is-owned" : "") + '" data-hcomp="' + esc(c.name) + '" type="button"><strong>' + (on ? "✓ " : "") + esc(c.name) + '</strong><p>' + esc(c.title || c.role || "") + '</p></button>';
            }).join("") +
          '</div></div>';
    } else {
      pane =
        '<div class="card"><div class="card-head"><span class="card-title">角色背景、扩展 DLC 与最终确认</span></div>' +
          '<div class="field" style="margin-bottom:12px;"><label>个人身世与性格手记</label><textarea id="ch-bg" rows="3" placeholder="写下你的过往、羁绊或此行目标……">' + esc(draft.backstory) + '</textarea></div>' +
          '<div class="grid-3" style="margin-bottom:12px;">' +
            '<label class="bag-edit-row" style="margin:0;cursor:pointer;"><span><b>绵羊村 DLC</b><div style="font-size:11px;color:var(--ink-2);">日常田园支线</div></span><input type="checkbox" data-hdlc="sheep" ' + (draft.dlcs.sheep ? "checked" : "") + ' /></label>' +
            '<label class="bag-edit-row" style="margin:0;cursor:pointer;"><span><b>东境炎国 DLC</b><div style="font-size:11px;color:var(--ink-2);">东方古国风貌</div></span><input type="checkbox" data-hdlc="yan" ' + (draft.dlcs.yan ? "checked" : "") + ' /></label>' +
            '<label class="bag-edit-row" style="margin:0;cursor:pointer;"><span><b>终焉纪元 IF 线</b><div style="font-size:11px;color:var(--ink-2);">魔潮末日分支</div></span><input type="checkbox" data-hdlc="ifend" ' + (draft.dlcs.ifend ? "checked" : "") + ' /></label>' +
          '</div>' +
          '<div style="padding:12px 14px;border-radius:8px;background:var(--paper-1);border:1px solid var(--line);font-family:var(--serif);font-size:13.5px;">' +
            '<b>旅人总览：</b>' + esc(draft.name) + ' · ' + esc(draft.race) + ' · ' + esc(draft.origin) + ' · 总等级 Lv.' + totalLevel() +
            '（' + esc(Object.keys(draft.jobs).map(function (k) { return k + " Lv." + draft.jobs[k]; }).join(" / ")) + '）· 加护 ' + draft.blessings.length + ' 项 · 装备 ' + (draft.pickedEquips.length + draft.customLegends.length) + ' 件。' +
          '</div>' +
        '</div>';
    }

    body.innerHTML = stepNav + pane;

    // 绑定所有步骤交互
    body.querySelectorAll("[data-hstep]").forEach(function (b) {
      b.addEventListener("click", function () { draft.step = Number(b.getAttribute("data-hstep")); renderHallBody(body); });
    });
    body.querySelectorAll("[data-hop]").forEach(function (b) {
      b.addEventListener("click", function () { draft.openingIdx = Number(b.getAttribute("data-hop")); renderHallBody(body); });
    });
    var bindInput = function (id, fn) { var el = body.querySelector("#" + id); if (el) el.addEventListener("input", function () { fn(el.value); }); };
    var bindChange = function (id, fn) { var el = body.querySelector("#" + id); if (el) el.addEventListener("change", function () { fn(el.value); }); };
    bindInput("ch-name", function (v) { draft.name = v; });
    bindChange("ch-gender", function (v) { draft.gender = v; });
    bindInput("ch-age", function (v) { draft.age = Number(v) || 18; });
    bindChange("ch-origin", function (v) { draft.origin = v; });
    bindChange("ch-apt", function (v) { draft.aptitude = v; });
    bindChange("ch-cir", function (v) { draft.circuit = v; });
    bindChange("ch-faith", function (v) { draft.faith = v; });
    bindInput("ch-bg", function (v) { draft.backstory = v; });
    bindInput("ch-leg-inp", function (v) { draft.legendPrompt = v; });

    body.querySelectorAll("[data-hrace]").forEach(function (b) {
      b.addEventListener("click", function () { draft.race = b.getAttribute("data-hrace"); renderHallBody(body); });
    });
    body.querySelectorAll("[data-jmod]").forEach(function (b) {
      b.addEventListener("click", function () {
        var j = b.getAttribute("data-jmod"), d = Number(b.getAttribute("data-jd"));
        var nextLv = Math.max(0, Math.min(20, (Number(draft.jobs[j]) || 0) + d));
        if (nextLv === 0) delete draft.jobs[j]; else draft.jobs[j] = nextLv;
        if (!Object.keys(draft.jobs).length) draft.jobs[j] = 1;
        renderHallBody(body);
      });
    });
    body.querySelectorAll("[data-amod]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-amod"), d = Number(b.getAttribute("data-ad"));
        var nv = Math.max(3, Math.min(20, (Number(draft.attrs[k]) || 10) + d));
        if (d > 0 && usedAttrPoints() >= totalAttrBudget()) return;
        draft.attrs[k] = nv;
        renderHallBody(body);
      });
    });
    body.querySelectorAll("[data-hbl]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nm = b.getAttribute("data-hbl");
        var i = draft.blessings.indexOf(nm);
        if (i >= 0) draft.blessings.splice(i, 1); else draft.blessings.push(nm);
        renderHallBody(body);
      });
    });
    body.querySelectorAll("[data-eqcat]").forEach(function (b) {
      b.addEventListener("click", function () { draft.eqCat = b.getAttribute("data-eqcat"); renderHallBody(body); });
    });
    var eqQ = body.querySelector("#ch-eq-q");
    if (eqQ) eqQ.addEventListener("input", function () { draft.eqQuery = eqQ.value; renderHallBody(body); });
    var eqJ = body.querySelector("#ch-eq-job");
    if (eqJ) eqJ.addEventListener("change", function () { draft.eqJob = eqJ.value; renderHallBody(body); });
    var eqClr = body.querySelector("#ch-eq-clear");
    if (eqClr) eqClr.addEventListener("click", function () { draft.pickedEquips = []; renderHallBody(body); });
    body.querySelectorAll("[data-eqpick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-eqpick");
        var idx = draft.pickedEquips.findIndex(function (x) { return x.id === id; });
        if (idx >= 0) draft.pickedEquips.splice(idx, 1);
        else {
          var eq = window.ISERIA && window.ISERIA.equipById(id);
          if (eq) draft.pickedEquips.push({ id: eq.id, name: eq.name, cost: Number(eq.cost) || 1, rank: eq.rank, slot: eq.slot, cat: eq._cat, stats: eq.stats, desc: eq.desc });
        }
        renderHallBody(body);
      });
    });
    var legBtn = body.querySelector("#ch-leg-go");
    if (legBtn) legBtn.addEventListener("click", function () { generateLegendEquip(body); });
    body.querySelectorAll("[data-hhero]").forEach(function (b) {
      b.addEventListener("click", function () { draft.heroId = b.getAttribute("data-hhero"); renderHallBody(body); });
    });
    body.querySelectorAll("[data-hcomp]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cn = b.getAttribute("data-hcomp");
        var idx = draft.companionNames.indexOf(cn);
        if (idx >= 0) draft.companionNames.splice(idx, 1); else draft.companionNames.push(cn);
        renderHallBody(body);
      });
    });
    body.querySelectorAll("[data-hdlc]").forEach(function (c) {
      c.addEventListener("change", function () { draft.dlcs[c.getAttribute("data-hdlc")] = c.checked; });
    });
  }

  window.CREATION_HALL = {
    open: function () {
      if (!window.VELLUM) return;
      var m = window.VELLUM.openModal(
        "执笔你的旅人 · 1:1 完整角色创建大厅",
        '<div id="ch-root"></div>',
        '<button class="btn" id="ch-rand" type="button">✦ 随机命运</button>' +
        '<button class="btn" id="ch-prev" type="button">上一步</button>' +
        '<button class="btn" id="ch-next" type="button">下一步</button>' +
        '<button class="btn btn-wax" id="ch-go" type="button">落笔踏上旅途</button>'
      );
      if (!m) return;
      var root = m.body.querySelector("#ch-root");
      renderHallBody(root);
      m.foot.querySelector("#ch-rand").addEventListener("click", function () { randomizeDraft(); renderHallBody(root); });
      m.foot.querySelector("#ch-prev").addEventListener("click", function () { if (draft.step > 1) { draft.step--; renderHallBody(root); } });
      m.foot.querySelector("#ch-next").addEventListener("click", function () { if (draft.step < 7) { draft.step++; renderHallBody(root); } });
      m.foot.querySelector("#ch-go").addEventListener("click", commitCharacter);
    }
  };
})();
