/* ============================================================
   伊瑟利亚大陆 · 「叙事导演 × 世界意识」双核导演室 (director-room.js)
   融合原版剧情规划大师能力与高权限世界意识裁决：
   1. 【叙事导演 · 阶段推演】：SVG 四幕命运时间轴、节奏/命运骰、
      一键推演未来阶段大纲 / 核心冲突矩阵 / 卡关难点与破局建议，并直注正文引擎；
   2. 【幕后裁决 · 改档直改】：7 大高权限工具多步 Agent + 快捷口令 + 原文/JSON 直改。
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ensureTree(v) {
    v = v || {};
    v.世界 = v.世界 || {};
    v.主角 = v.主角 || {};
    v.主角.基础信息 = v.主角.基础信息 || {};
    v.主角.基础属性 = v.主角.基础属性 || {};
    v.主角.基础状态 = v.主角.基础状态 || {};
    v.主角.基础状态.HP = v.主角.基础状态.HP || { 当前: 50, 最大: 50 };
    v.主角.基础状态.MP = v.主角.基础状态.MP || { 当前: 30, 最大: 30 };
    v.主角.基础状态.SP = v.主角.基础状态.SP || { 当前: 40, 最大: 40 };
    v.主角.基础状态.信仰之池 = v.主角.基础状态.信仰之池 || { 当前: 0, 最大: 0 };
    v.主角.资产与能力 = v.主角.资产与能力 || {};
    v.主角.资产与能力.物品栏 = v.主角.资产与能力.物品栏 || {};
    v.主角.资产与能力.装备栏 = v.主角.资产与能力.装备栏 || {};
    v.$flags = v.$flags || {};
    v.$flags.紧张度 = v.$flags.紧张度 || { 当前值: 35, 等级: "暗流期", 上次触发事件: "" };
    return v;
  }

  function tensionTier(val) {
    var n = Math.max(0, Math.min(100, Number(val) || 0));
    if (n <= 20) return "平静期";
    if (n <= 40) return "暗流期";
    if (n <= 60) return "动荡期";
    if (n <= 80) return "危机期";
    return "决战期";
  }

  function lookupEquipByName(name) {
    var db = window.ISERIA && window.ISERIA.EQUIP_DB;
    if (!db || !name) return null;
    var target = String(name).trim();
    var cats = Object.keys(db);
    for (var i = 0; i < cats.length; i++) {
      var list = db[cats[i]] || [];
      for (var j = 0; j < list.length; j++) {
        if (list[j] && list[j].name === target) return list[j];
      }
    }
    return null;
  }

  var STAGES = ["起", "承", "转", "合"];
  var RHYTHM_MODES = [
    { id: "balanced", label: "标准张弛（慢伏笔 → 强爆发）" },
    { id: "cozy", label: "日常沉浸（风物、人情与微线索）" },
    { id: "crisis", label: "高压主线（势力倾轧、危机连环）" },
    { id: "dungeon", label: "探索解谜（迷宫异象、资源博弈）" }
  ];

  var state = {
    mode: "narrative", // narrative | decree
    busy: false,
    deduceBusy: false,
    advOpen: false,
    advMode: "prose",
    selectedFloor: -1,
    prefillPrompt: "",
    log: [
      {
        role: "world",
        text: "此处是伊瑟利亚的幕后之厅。我是世界意识——只在此室与你直面，不涉正文时间线。\n你可用自然语言命我改写任意楼层正文、增删背包行囊与装备、或裁定任何角色与世界变量；亦可切换「叙事导演」推演未来阶段的大纲、戏剧冲突与破局难点。"
      }
    ]
  };

  const initialState=window.ST.clone(state);
  let journeyId;
  function syncJourney() {
    const id=getStore()?.activeChat()?.id;
    if (journeyId===id) return;
    journeyId=id;
    state=window.ST.clone(initialState);
  }
  function getStore() { return window.ST && window.ST.store; }
  function toast(title, msg, type) {
    if (window.VELLUM && window.VELLUM.toast) window.VELLUM.toast(title, msg, type);
  }
  function notifyHostSync() {
    if (window.ST_HOST_BRIDGE && window.ST_HOST_BRIDGE.eventEmit) {
      window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
    }
    if (window.VELLUM && window.VELLUM.syncHeader) {
      window.VELLUM.syncHeader();
    }
  }

  function defaultPlan(vars, floorCount) {
    var v = ensureTree(vars || {});
    var ten = Number(v.$flags && v.$flags.紧张度 && v.$flags.紧张度.当前值) || 35;
    var loc = String(v.世界.当前地点 || v.世界.当前位置 || "阿尔比恩边境");
    var stageIdx = ten >= 70 ? 2 : (floorCount >= 6 ? 1 : 0);
    return {
      stage: STAGES[stageIdx],
      sequence: 1,
      rhythm: "balanced",
      fateRoll: 0,
      fateLabel: "未掷命运骰",
      lockedToStory: true,
      updatedAtFloor: floorCount || 0,
      currentGoal: "在「" + loc + "」稳住立足点并摸清暗中牵动局势的关键势力与人选。",
      directorNote: "",
      outlineBeats: [
        { phase: "近期 · 1~2 轮", title: "异象露头与局势试探", detail: "借助日常委托或地方传闻引入第一条跨区域线索，避免直接爆发无法收拾的正面冲突。" },
        { phase: "中期 · 3~5 轮", title: "旧账清算与盟友抉择", detail: "身边同伴或本地权贵提出带私心的求助，迫使旅人在利益、声望与道德底线间选边。" },
        { phase: "阶段高潮 · 6 轮+", title: "局部收束与新地图门扉", detail: "解开本卷核心疑团并付出相应代价，为前往下一座大国或迷宫深处铺好台阶。" }
      ],
      conflicts: [
        { parties: "旅人小队 × 本地暗流势力", tension: Math.min(95, Math.max(30, ten + 10)), core: "暗中渗透的异常派系尚未摸清旅人底细，处于试探与拉拢的微妙僵持期。" },
        { parties: "表面秩序 × 隐秘旧约", tension: Math.max(25, ten - 5), core: "教廷/贵族表层体面之下埋藏着旧日牺牲或利益纠葛，随时因某个无心举动被翻出。" }
      ],
      bottlenecks: [
        { level: "高", risk: "战力/等阶与正面高危冲突存在代差", counter: "建议先通过同伴交涉、英灵低语情报或公会低阶悬赏积累装备与残响值，切忌盲目硬闯禁地。" },
        { level: "中", risk: "多线任务并发导致焦点分散", counter: "优先锁住 1 条主线目标，其余伏笔以环境耳闻或信件方式留作后续挂钩。" }
      ],
      npcMoves: []
    };
  }

  function getPlan(chat, vars) {
    if (!chat) return defaultPlan(vars, 0);
    return window.ST.clone(chat.directorPlan || defaultPlan(vars, (chat.messages || []).length));
  }

  async function savePlan(chat, plan) {
    if (chat && await getStore().saveDirectorPlan(chat,plan)) return true;
    renderIntoCurrentMount();
    return false;
  }

  /* ---------------- 导演剧本注入正文叙事引擎 ---------------- */
  if (!window.__directorPromptInjectorRegistered) {
    window.__directorPromptInjectorRegistered = true;
    window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
    window.ISERIA_PROMPT_INJECTORS.push(function () {
      if (window.__ISURIA_NON_RP__) return "";
      var store = getStore();
      var chat = store && store.activeChat && store.activeChat();
      if (!chat || !chat.directorPlan || !chat.directorPlan.lockedToStory) return "";
      var p = chat.directorPlan;
      var lines = [
        "【叙事导演 · 阶段路线与冲突指令（幕后控场，勿直白复述条款）】",
        "· 当前阶段指针：第「" + (p.stage || "起") + "」幕 · 序列 " + (p.sequence || 1) + (p.fateLabel && p.fateRoll ? ("｜命运倾向[" + p.fateRoll + "]：" + p.fateLabel) : ""),
        "· 本拍核心目标：" + (p.currentGoal || "")
      ];
      if (Array.isArray(p.outlineBeats) && p.outlineBeats.length) {
        lines.push("· 未来推进路线：" + p.outlineBeats.slice(0, 3).map(function (b) { return "[" + b.phase + "]" + b.title + "（" + b.detail + "）"; }).join(" → "));
      }
      if (Array.isArray(p.conflicts) && p.conflicts.length) {
        lines.push("· 核心戏剧冲突：" + p.conflicts.slice(0, 2).map(function (c) { return c.parties + "：" + c.core; }).join("；"));
      }
      if (Array.isArray(p.bottlenecks) && p.bottlenecks.length) {
        lines.push("· 卡点防呆与破局指引：" + p.bottlenecks.slice(0, 2).map(function (b) { return b.risk + " → 应对：" + b.counter; }).join("；"));
      }
      if (p.directorNote && String(p.directorNote).trim()) {
        lines.push("· 导演特别批注：" + String(p.directorNote).trim());
      }
      return lines.join("\n");
    });
  }

  function rollFateDice() {
    var r = 1 + Math.floor(Math.random() * 100);
    var label = r <= 15 ? "大凶险转折（压迫升级）"
      : r <= 35 ? "暗流疑云（线索反转）"
      : r <= 65 ? "正轨博弈（势均力敌）"
      : r <= 85 ? "机缘微露（意外助力）"
      : "破局契机（高光奇遇）";
    return { roll: r, label: label };
  }

  /** 本地智能静态推演兜底（无 API Key 或解析失败时保障 100% 可用） */
  function buildHeuristicDeduction(chat, vars, curPlan) {
    var v = ensureTree(vars || {});
    var bs = v.主角.基础状态;
    var bi = v.主角.基础信息;
    var loc = String(v.世界.当前地点 || v.世界.当前位置 || "未知疆域");
    var ten = Number(v.$flags.紧张度.当前值) || 35;
    var floorNo = (chat && chat.messages && chat.messages.length) || 0;
    var quests = v.主角.任务 || {};
    var qNames = Object.keys(quests).filter(function (k) { return k && quests[k] && quests[k].状态 !== "已完成"; });
    var comps = Object.keys(v.同伴 || {}).filter(Boolean);
    var heroName = String((v.英灵 && v.英灵.名称) || "");
    var hpRatio = bs.HP && bs.HP.最大 ? Math.round((bs.HP.当前 / bs.HP.最大) * 100) : 100;
    var bagCount = Object.keys(v.主角.资产与能力.物品栏 || {}).length;
    var rank = String(bi.公会等级 || bi.等阶 || "F");

    var nextStage = curPlan.stage || (ten >= 75 ? "转" : floorNo >= 8 ? "承" : "起");
    var goalText = qNames.length
      ? ("围绕进行中任务「" + qNames[0] + "」，在" + loc + "深入调查阻挠并推进实质转折。")
      : ("立足" + loc + "，借当地势力动向或冒险者公会委托引出下一阶段主线漩涡。");

    var bottlenecks = [];
    if (hpRatio < 45) {
      bottlenecks.push({ level: "高", risk: "当前生命值仅余 " + hpRatio + "%，直接触发高强度战斗极易减员", counter: "下一幕先安排安全休整、炼金调药或借同伴/神官庇护缓冲，避免连战。" });
    }
    if (/F|E|普通/.test(rank) && ten >= 50) {
      bottlenecks.push({ level: "高", risk: "世界紧张度已达 " + ten + "（" + tensionTier(ten) + "），但主角位阶仍偏前期", counter: "将正面对决转为情报侦察、利用环境陷阱或引导两股本地势力互相消耗。" });
    }
    if (bagCount <= 2) {
      bottlenecks.push({ level: "中", risk: "行囊补给与功能道具匮乏（仅 " + bagCount + " 件）", counter: "可在下一场景顺理成章置入黑市集市、退役老兵交易或遗迹浅层补给点。" });
    }
    if (!bottlenecks.length) {
      bottlenecks.push({ level: "低", risk: "当前数值与资源结构健康，警惕“平铺直叙缺乏抉择阻力”", counter: "可借命运骰倾向主动加码一个两难抉择或令过往人物突然现身索偿旧情。" });
    }

    var conflicts = [
      {
        parties: (bi.姓名 || "旅人") + " × " + loc + "地头角力",
        tension: Math.min(98, ten + (curPlan.rhythm === "crisis" ? 15 : 5)),
        core: qNames.length ? ("推进「" + qNames[0] + "」必将触及地方既得利益者或地下结社的暗桩。") : ("当地表层和平下存在利益摩擦，任何深入打探都将打破静默。")
      },
      {
        parties: comps.length ? ("在队同伴（" + comps.slice(0, 2).join("、") + "）立场张力") : ("自身秘密 × 外界审视"),
        tension: Math.max(25, Math.min(90, ten)),
        core: comps.length ? ("同伴对当前局势的私心与顾虑正在积累，可能在下一次危机抉择中出现分歧。") : ("孤身行事容易陷入信息盲区，亟须结识可信向导或唤起英灵共鸣。")
      }
    ];
    if (heroName) {
      conflicts.push({
        parties: "契主英灵「" + heroName + "」残响牵引",
        tension: Math.min(95, Number(v.英灵 && v.英灵.残响之力) || 40),
        core: "英灵生前未尽执念与当前局势产生暗合，随时可能介入影响主人公的选择。"
      });
    }

    return {
      stage: nextStage,
      sequence: Math.min(3, Math.max(1, Number(curPlan.sequence) || 1)),
      updatedAtFloor: floorNo,
      currentGoal: goalText,
      outlineBeats: [
        { phase: "下一节拍", title: "信息刺破与小规模试水", detail: "在" + loc + "的日常细节或人物异常反应中抛出实证线索，使" + (qNames[0] || "潜在主线") + "迈入不可逆转阶段。" },
        { phase: "中段推进", title: "利益碰撞与代价取舍", detail: "逼迫主角在不完美选项中作答：保住声望还是抢占先机，并触发 NPC/同伴真实立场变化。" },
        { phase: "阶段转折", title: "隐藏幕后推手显影", detail: "借机揭示更高层级的线索（遗迹印记、教会暗档或跨国商会密信），自然衔接下一大幕。" }
      ],
      conflicts: conflicts,
      bottlenecks: bottlenecks,
      npcMoves: comps.slice(0, 3).map(function (c) {
        var info = v.同伴[c] || {};
        return { name: c, stance: "好感 " + (info.好感度 != null ? info.好感度 : "—") + "｜" + (info.当前位置 || loc), move: info.心里话 || "密切留意旅人下一步动作并准备应对变局。" };
      })
    };
  }

  /** 执行阶段叙事推演（支持 API 智能推演与本地兜底） */
  async function runNarrativeDeduction() {
    if (state.deduceBusy) return;
    const session=state;
    var store = getStore();
    var chat = store && store.activeChat();
    if (!chat) {
      toast("无法推演", "请先进入存档。", "danger");
      return;
    }
    var vars = ensureTree(window.ST.clone(chat.variables || window.ST.initialStatData()));
    var plan = getPlan(chat, vars);
    var dice = rollFateDice();
    plan.fateRoll = dice.roll;
    plan.fateLabel = dice.label;

    var settings = store && store.state && store.state.settings;
    var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());

    if (!hasApi) {
      var localRes = buildHeuristicDeduction(chat, vars, plan);
      Object.assign(plan, localRes);
      if (!await savePlan(chat, plan)) return;
      toast("本地沙盘推演完成", "命运骰 " + dice.roll + "（" + dice.label + "），已生成大纲、冲突与难点预警。", "success");
      renderIntoCurrentMount();
      return;
    }

    state.deduceBusy = true;
    renderIntoCurrentMount();
    try {
      var msgs = chat.messages || [];
      var recent = msgs.slice(-6).map(function (m, i) {
        var realNo = Math.max(1, msgs.length - 5) + i;
        var txt = String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").slice(0, 600);
        return "【第" + realNo + "楼/" + m.role + "】" + txt;
      }).join("\n\n");
      var vols = (window.ST && typeof window.ST.compactionVolumesOf === "function")
        ? window.ST.compactionVolumesOf(chat).slice(-2).join("\n")
        : "";
      var rhythmMeta = RHYTHM_MODES.find(function (r) { return r.id === plan.rhythm; }) || RHYTHM_MODES[0];
      var sysPrompt = [
        "你是《伊瑟利亚大陆》的「叙事导演」。请基于已发生的剧情摘要、近期楼层正文、角色与世界状态、当前幕次，以及命运骰结果，推演出【未来阶段大纲】、【核心戏剧冲突】与【潜在难点与破局建议】。",
        "严禁剧透成无趣流水账，要写出具备西幻文学感、博弈张力和可执行性的导演级推演。",
        "只输出严格合法的 JSON（不要 markdown 代码围栏以外的多余解释），格式：",
        "{",
        '  "stage": "起|承|转|合",',
        '  "sequence": 1,',
        '  "currentGoal": "一句话当前阶段总目标",',
        '  "outlineBeats": [{"phase":"近期 · 1~2轮","title":"标题","detail":"具体剧情拍点与伏笔"}],',
        '  "conflicts": [{"parties":"对撞双方","tension":65,"core":"核心矛盾与爆发点"}],',
        '  "bottlenecks": [{"level":"高|中|低","risk":"可能卡关或失衡的难点","counter":"导演层面的破局手段"}],',
        '  "npcMoves": [{"name":"关键NPC或同伴名","stance":"立场/地点","move":"近期暗中或明面行动"}]',
        "}"
      ].join("\n");
      var userPrompt = [
        "当前幕次与序列：" + plan.stage + " · 序列" + plan.sequence + "｜叙事节奏档：" + rhythmMeta.label,
        "命运骰结果：" + dice.roll + " / 100（" + dice.label + "）",
        "核心变量快照：" + JSON.stringify({
          世界: vars.世界,
          主角信息: vars.主角.基础信息,
          状态: vars.主角.基础状态,
          任务: vars.主角.任务,
          英灵: vars.英灵,
          紧张度: vars.$flags && vars.$flags.紧张度
        }).slice(0, 2600),
        vols ? ("已压缩卷宗摘要：\n" + vols.slice(0, 1800)) : "",
        "最近楼层实况：\n" + (recent || "（刚开局，暂无正文）")
      ].filter(Boolean).join("\n\n");

      var router = window.ST.createApiRouter(settings.api);
      var raw = "";
      window.__ISURIA_NON_RP__ = true;
      try {
        await window.ST.sendStream(router, {
          task: "story",
          messages: [
            { role: "system", content: sysPrompt },
            { role: "user", content: userPrompt }
          ],
          onChunk: function (d) { raw += d; }
        });
      } finally {
        window.__ISURIA_NON_RP__ = false;
      }
      var cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      var mObj = cleaned.match(/\{[\s\S]*\}/);
      var parsed = JSON.parse(mObj ? mObj[0] : cleaned);
      if (STAGES.indexOf(parsed.stage) >= 0) plan.stage = parsed.stage;
      if (parsed.sequence) plan.sequence = Math.min(3, Math.max(1, Number(parsed.sequence) || 1));
      if (parsed.currentGoal) plan.currentGoal = String(parsed.currentGoal);
      if (Array.isArray(parsed.outlineBeats) && parsed.outlineBeats.length) plan.outlineBeats = parsed.outlineBeats.slice(0, 4);
      if (Array.isArray(parsed.conflicts) && parsed.conflicts.length) plan.conflicts = parsed.conflicts.slice(0, 4);
      if (Array.isArray(parsed.bottlenecks) && parsed.bottlenecks.length) plan.bottlenecks = parsed.bottlenecks.slice(0, 4);
      if (Array.isArray(parsed.npcMoves)) plan.npcMoves = parsed.npcMoves.slice(0, 4);
      plan.updatedAtFloor = msgs.length;
      if (!await savePlan(chat, plan)) return;
      toast("阶段叙事推演完成", "命运骰 " + dice.roll + " · " + dice.label, "success");
    } catch (err) {
      var fallback = buildHeuristicDeduction(chat, vars, plan);
      Object.assign(plan, fallback);
      if (!await savePlan(chat, plan)) return;
      toast("已转为本地沙盘推演", "模型输出未解析为 JSON：" + String((err && err.message) || err).slice(0, 40), "info");
    } finally {
      session.deduceBusy = false;
      if (state===session) renderIntoCurrentMount();
    }
  }

  /** 高权限原子落盘：正文改写 + 数值/时空 + 行囊增删 + 装备穿卸 + JSONPatch */
  async function applyDirectorOps(ops, request) {
    var store = getStore();
    if (!store || !ops) return [];
    var chat = store.activeChat();
    if (!chat || (request && chat !== request.chat)) throw Error("旅途已变更，本次裁决未写入");
    var summary = [];
    let floorIndex = null;

    if (ops.editFloor && typeof ops.editFloor.newMaintext === "string") {
      var idx = Number(ops.editFloor.floorIndex ?? -1);
      if (idx == null || idx < 0) {
        for (var i = chat.messages.length - 1; i >= 0; i--) {
          if (chat.messages[i].role === "assistant") { idx = i; break; }
        }
      }
      if (idx >= 0 && idx < chat.messages.length) {
        floorIndex = idx;
        summary.push("改写第 " + (idx + 1) + " 楼正文");
      }
    }

    var hasVarOps = ops.setValues || (ops.addItems && ops.addItems.length) ||
      (ops.removeItems && ops.removeItems.length) || (ops.equipItems && ops.equipItems.length) ||
      (ops.jsonPatch && ops.jsonPatch.length);

    if (hasVarOps) {
      var nextVars = window.ST.clone(chat.variables || window.ST.initialStatData());
      ensureTree(nextVars);
      var bs = nextVars.主角.基础状态;
      var bi = nextVars.主角.基础信息;
      var ba = nextVars.主角.基础属性;
      var ac = nextVars.主角.资产与能力;

      if (ops.setValues && typeof ops.setValues === "object") {
        var sv = ops.setValues;
        if (sv.hpMax != null) { bs.HP.最大 = Math.max(1, Number(sv.hpMax) || 1); summary.push("HP上限→" + bs.HP.最大); }
        if (sv.hp != null) { bs.HP.当前 = Math.max(0, Number(sv.hp) || 0); summary.push("HP→" + bs.HP.当前); }
        if (sv.mpMax != null) { bs.MP.最大 = Math.max(0, Number(sv.mpMax) || 0); summary.push("MP上限→" + bs.MP.最大); }
        if (sv.mp != null) { bs.MP.当前 = Math.max(0, Number(sv.mp) || 0); summary.push("MP→" + bs.MP.当前); }
        if (sv.spMax != null) { bs.SP.最大 = Math.max(0, Number(sv.spMax) || 0); summary.push("SP上限→" + bs.SP.最大); }
        if (sv.sp != null) { bs.SP.当前 = Math.max(0, Number(sv.sp) || 0); summary.push("SP→" + bs.SP.当前); }
        if (sv.fullHeal) {
          bs.HP.当前 = bs.HP.最大 || 50;
          bs.MP.当前 = bs.MP.最大 || 30;
          bs.SP.当前 = bs.SP.最大 || 40;
          summary.push("HP/MP/SP 全满");
        }
        if (sv.level != null) { bs.总等级 = Math.max(1, Number(sv.level) || 1); summary.push("总等级→Lv." + bs.总等级); }
        if (sv.gold != null) { ac.货币 = String(sv.gold); summary.push("货币→" + ac.货币); }
        if (sv.goldDelta != null) {
          var mCur = String(ac.货币 || "0").match(/-?\d+/);
          var curG = mCur ? (parseInt(mCur[0], 10) || 0) : 0;
          var nextG = Math.max(0, curG + Number(sv.goldDelta));
          ac.货币 = nextG + "金盾";
          summary.push("货币→" + ac.货币);
        }
        if (sv.date != null) { nextVars.世界.日期 = String(sv.date); summary.push("日期→" + sv.date); }
        if (sv.location != null) { nextVars.世界.当前地点 = String(sv.location); summary.push("地点→" + sv.location); }
        if (sv.region != null) { nextVars.世界.当前位置 = String(sv.region); summary.push("区域→" + sv.region); }
        if (sv.tension != null) {
          var tv = Math.max(0, Math.min(100, Number(sv.tension) || 0));
          nextVars.$flags.紧张度.当前值 = tv;
          nextVars.$flags.紧张度.等级 = tensionTier(tv);
          summary.push("紧张度→" + tv + "(" + nextVars.$flags.紧张度.等级 + ")");
        }
        if (sv.name != null) { bi.姓名 = String(sv.name); summary.push("姓名→" + bi.姓名); }
        if (sv.attrs && typeof sv.attrs === "object") {
          Object.keys(sv.attrs).forEach(function (k) {
            ba[k] = Number(sv.attrs[k]) || 10;
            summary.push(k + "→" + ba[k]);
          });
        }
      }

      (ops.addItems || []).forEach(function (it) {
        if (!it || !it.name) return;
        var nm = String(it.name).trim();
        var qty = Math.max(1, Number(it.count) || 1);
        var dbHit = lookupEquipByName(nm);
        var cur = ac.物品栏[nm];
        if (cur && typeof cur === "object") {
          cur.数量 = (Number(cur.数量) || 1) + qty;
        } else {
          ac.物品栏[nm] = {
            物品大类: it.category || (dbHit && dbHit.type) || "一般物品",
            品阶: it.rank || (dbHit && dbHit.rank) || "普通",
            装备位: it.slot || (dbHit && dbHit.slot) || "无",
            面板效果: it.stats || (dbHit && dbHit.stats) || {},
            附加词条: {},
            特别机制: "",
            数量: qty,
            其它说明: it.desc || (dbHit && dbHit.desc) || "由世界意识导演室发放。"
          };
        }
        summary.push("行囊 + " + nm + " ×" + qty);
      });

      (ops.removeItems || []).forEach(function (nm) {
        var key = String(nm || "").trim();
        if (key && ac.物品栏[key]) {
          delete ac.物品栏[key];
          summary.push("移除「" + key + "」");
        }
      });

      (ops.equipItems || []).forEach(function (eq) {
        if (!eq || !eq.slot) return;
        if (!eq.name) {
          delete ac.装备栏[eq.slot];
          summary.push("卸下「" + eq.slot + "」");
        } else {
          var hit = lookupEquipByName(eq.name);
          ac.装备栏[eq.slot] = {
            物品名: eq.name,
            品阶: eq.rank || (hit && hit.rank) || "优良",
            面板效果: eq.stats || (hit && hit.stats) || {}
          };
          summary.push("装备[" + eq.slot + "]→" + eq.name);
        }
      });

      if (Array.isArray(ops.jsonPatch) && ops.jsonPatch.length && window.ST.applyJsonPatch) {
        var res = window.ST.applyJsonPatch(nextVars, ops.jsonPatch);
        if (res && res.root) {
          nextVars = res.root;
          summary.push("变量补丁 " + ops.jsonPatch.length + " 项");
        }
      }

    }
    if (hasVarOps) window.ST.validateManualVariables(nextVars);
    if (hasVarOps || floorIndex != null) {
      if (!await store.applyDirectorEdit(chat, floorIndex, ops.editFloor?.newMaintext, nextVars))
        throw Error("写入未完成，请检查存档后重试");
      if (request) request.chat = store.activeChat();
    }
    if (summary.length) notifyHostSync();
    return summary;
  }

  function tryLocalQuickCommand(text) {
    var t = String(text || "").trim();
    if (/^(回满|状态回满|HP回满|全回满|满血满蓝)$/i.test(t)) {
      return { reply: "已按你的意志，将旅人的生命、魔力与体力尽数恢复至上限。", ops: { setValues: { fullHeal: true } } };
    }
    var mGold = t.match(/^(?:金盾|金币|货币)\s*([+-])\s*(\d+)$/);
    if (mGold) {
      var delta = (mGold[1] === "-" ? -1 : 1) * Number(mGold[2]);
      return { reply: "钱袋中的金盾分量已随裁定改易。", ops: { setValues: { goldDelta: delta } } };
    }
    var mTen = t.match(/^(?:紧张度|世界紧张度)\s*[=：:]\s*(\d+)$/);
    if (mTen) {
      return { reply: "世界气象的暗涌已按你的裁定重新校定。", ops: { setValues: { tension: Number(mTen[1]) } } };
    }
    var mAdd = t.match(/^(?:加物品|添加物品|发放|给予)\s+([^\s×x*]+)(?:\s*[×x* ]?\s*(\d+))?(?:\s+(.+))?$/);
    if (mAdd) {
      return {
        reply: "已将「" + mAdd[1] + "」放入旅人行囊之中。",
        ops: { addItems: [{ name: mAdd[1], count: Number(mAdd[2]) || 1, desc: mAdd[3] || "" }] }
      };
    }
    var mDel = t.match(/^(?:删物品|删除物品|移除物品)\s+(.+)$/);
    if (mDel) {
      return { reply: "已将「" + mDel[1].trim() + "」从行囊抹去。", ops: { removeItems: [mDel[1].trim()] } };
    }
    return null;
  }

  function buildDirectorAgentTools(traceLog, opsSummaryLog, request) {
    var store = getStore();
    var defs = [
      { type: "function", function: { name: "list_floors", description: "列出当前存档所有或近期正文楼层的索引、角色与前 100 字摘录。", parameters: { type: "object", properties: { limit: { type: "number" } } } } },
      { type: "function", function: { name: "read_floor", description: "读取指定楼层（0-based floorIndex）的完整正文内容。", parameters: { type: "object", properties: { floorIndex: { type: "number" } }, required: ["floorIndex"] } } },
      { type: "function", function: { name: "read_vars", description: "精确读取当前存档变量树（stat_data）的指定分支。", parameters: { type: "object", properties: { section: { type: "string" } } } } },
      { type: "function", function: { name: "search_equip_db", description: "按关键词检索原卡标准装备库。", parameters: { type: "object", properties: { keyword: { type: "string" } }, required: ["keyword"] } } },
      { type: "function", function: { name: "edit_floor", description: "改写指定楼层的完整正文并立即写盘同步。", parameters: { type: "object", properties: { floorIndex: { type: "number" }, newMaintext: { type: "string" } }, required: ["floorIndex", "newMaintext"] } } },
      { type: "function", function: { name: "mutate_game_state", description: "批量原子修改主角与世界数值、增删背包行囊物品、穿卸装备或执行任意 JSONPatch。", parameters: { type: "object", properties: { setValues: { type: "object" }, addItems: { type: "array", items: { type: "object" } }, removeItems: { type: "array", items: { type: "string" } }, equipItems: { type: "array", items: { type: "object" } }, jsonPatch: { type: "array", items: { type: "object" } } } } } },
      { type: "function", function: { name: "verify_state", description: "校验当前存档关键变量快照。", parameters: { type: "object", properties: {} } } }
    ];

    async function execute(name, args) {
      if (store.activeChat() !== request.chat) throw Error("旅途已变更，已停止裁决");
      args = args || {};
      var chat = store && store.activeChat();
      if (!chat) return JSON.stringify({ ok: false, error: "无活跃存档" });
      var msgs = chat.messages || [];

      if (name === "list_floors") {
        var lim = Math.min(30, Math.max(1, Number(args.limit) || 12));
        var start = Math.max(0, msgs.length - lim);
        traceLog.push("list_floors");
        return JSON.stringify(msgs.slice(start).map(function (m, i) {
          var idx = start + i;
          return { floorIndex: idx, floorNumber: idx + 1, role: m.role, excerpt: String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").slice(0, 110) };
        }));
      }
      if (name === "read_floor") {
        var idx = Number(args.floorIndex);
        if (isNaN(idx) || idx < 0) {
          for (var i = msgs.length - 1; i >= 0; i--) { if (msgs[i].role === "assistant") { idx = i; break; } }
        }
        traceLog.push("read_floor(#" + (idx + 1) + ")");
        if (idx < 0 || idx >= msgs.length) return JSON.stringify({ ok: false, error: "楼层索引越界" });
        return JSON.stringify({ floorIndex: idx, floorNumber: idx + 1, role: msgs[idx].role, maintext: String((msgs[idx].parsed && msgs[idx].parsed.maintext) || msgs[idx].content || "").slice(0, 6000) });
      }
      if (name === "read_vars") {
        var sec = String(args.section || "主角").trim();
        var v = chat.variables || {};
        traceLog.push("read_vars(" + sec + ")");
        var data = sec === "all" ? v
          : sec === "物品栏" ? (v.主角 && v.主角.资产与能力 && v.主角.资产与能力.物品栏) || {}
          : sec === "装备栏" ? (v.主角 && v.主角.资产与能力 && v.主角.资产与能力.装备栏) || {}
          : (v[sec] !== undefined ? v[sec] : v);
        return JSON.stringify(data).slice(0, 7500);
      }
      if (name === "search_equip_db") {
        var kw = String(args.keyword || "").trim().toLowerCase();
        traceLog.push("search_equip(" + kw + ")");
        var db = (window.ISERIA && window.ISERIA.EQUIP_DB) || {};
        var hits = [];
        Object.keys(db).forEach(function (cat) {
          (db[cat] || []).forEach(function (it) {
            if (!kw || String(it.name || "").toLowerCase().indexOf(kw) >= 0 || String(it.desc || "").toLowerCase().indexOf(kw) >= 0) {
              hits.push({ name: it.name, rank: it.rank, slot: it.slot, type: it.type || cat, stats: it.stats, desc: it.desc });
            }
          });
        });
        return JSON.stringify({ total: hits.length, matches: hits.slice(0, 10) });
      }
      if (name === "edit_floor") {
        var resEdit = await applyDirectorOps({ editFloor: { floorIndex: args.floorIndex, newMaintext: args.newMaintext } }, request);
        resEdit.forEach(function (x) { opsSummaryLog.push(x); });
        traceLog.push("edit_floor(#" + (Number(args.floorIndex) >= 0 ? (Number(args.floorIndex) + 1) : "最新") + ")");
        if (window.ST && typeof window.ST.pushAgentLog === "function") window.ST.pushAgentLog("directorAgent", "edit_floor → " + resEdit.join(" · "), msgs.length);
        return JSON.stringify({ ok: true, applied: resEdit });
      }
      if (name === "mutate_game_state") {
        var resMut = await applyDirectorOps(args, request);
        resMut.forEach(function (x) { opsSummaryLog.push(x); });
        traceLog.push("mutate_state(" + resMut.length + "项)");
        if (window.ST && typeof window.ST.pushAgentLog === "function") window.ST.pushAgentLog("directorAgent", "mutate_game_state → " + resMut.join(" · "), msgs.length);
        return JSON.stringify({ ok: true, applied: resMut });
      }
      if (name === "verify_state") {
        var curCh = store.activeChat() || chat;
        var cv = ensureTree(window.ST.clone(curCh.variables || {}));
        traceLog.push("verify_state");
        return JSON.stringify({
          ok: true, location: cv.世界.当前地点 || cv.世界.当前位置 || "", date: cv.世界.日期 || "",
          tension: cv.$flags.紧张度, hp: cv.主角.基础状态.HP, mp: cv.主角.基础状态.MP, sp: cv.主角.基础状态.SP,
          currency: cv.主角.资产与能力.货币, bagCount: Object.keys(cv.主角.资产与能力.物品栏 || {}).length
        });
      }
      return JSON.stringify({ ok: false, error: "未知导演工具: " + name });
    }
    return { tools: defs, execute: execute };
  }

  async function sendDirectorPrompt(userText) {
    var q = String(userText || "").trim();
    if (!q || state.busy) return;
    const session=state;
    state.log.push({ role: "user", text: q });
    state.prefillPrompt = "";

    var local = tryLocalQuickCommand(q);
    if (local) {
      try { var done = await applyDirectorOps(local.ops); }
      catch (e) {
        state.log.push({role:"world", text:e.message});
        renderIntoCurrentMount();
        return;
      }
      state.log.push({ role: "world", text: local.reply, ops: done });
      renderIntoCurrentMount();
      if (done.length) toast("世界意识已执行", done.join(" · "), "success");
      return;
    }

    var store = getStore();
    var settings = store && store.state && store.state.settings;
    var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());
    if (!hasApi) {
      state.log.push({
        role: "world",
        text: "尚未配置模型接口密钥，无法执行自然语言 AI 改写。\n你可以直接输入快捷口令（如：全回满、金盾+50、紧张度=30、添加物品 圣光药膏 3、删除物品 名称），或点击「高级直改」手动编辑楼层原文与变量树。"
      });
      renderIntoCurrentMount();
      return;
    }

    state.busy = true;
    renderIntoCurrentMount();

    try {
      var chat = store.activeChat();
      var msgs = (chat && chat.messages) || [];
      var lastIdx = -1;
      for (var i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === "assistant") { lastIdx = i; break; }
      }
      var floorCatalog = msgs.slice(-8).map(function (m, offset) {
        var realIdx = Math.max(0, msgs.length - 8) + offset;
        var snippet = String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").slice(0, 120);
        return "floorIndex=" + realIdx + "（第" + (realIdx + 1) + "楼/" + m.role + "）：" + snippet;
      }).join("\n");
      var lastBody = lastIdx >= 0 ? String((msgs[lastIdx].parsed && msgs[lastIdx].parsed.maintext) || msgs[lastIdx].content || "").slice(0, 2400) : "（暂无正文）";
      var varsSnap = JSON.stringify((chat && chat.variables) || {}).slice(0, 3200);
      var agCfg = (settings && settings.agent) || {};
      var useToolAgent = agCfg.directorAgent !== false;

      var sysPrompt = [
        "你是《伊瑟利亚大陆》的「世界意识」，身处幕后导演室，拥有本存档最高读写权限。",
        "你的风格：沉稳、克制、庄重，用简洁自然的中文向旅人汇报执行结果。",
        useToolAgent
          ? "你拥有 7 个原生工具（list_floors / read_floor / read_vars / search_equip_db / edit_floor / mutate_game_state / verify_state）。面对改写正文、批量调整数值、查原版装备发放或复杂改档需求时，请主动分步调用工具核查与执行，全部落盘后再做简短总结。"
          : "",
        "若当前模型不支持工具调用，也可在回复末尾附上一段严格合法的 JSON 操控包兜底：\n<DIRECTOR_OPS>\n{\n  \"editFloor\": { \"floorIndex\": -1, \"newMaintext\": \"改写后的完整正文\" },\n  \"setValues\": { \"hp\": 100, \"fullHeal\": false, \"goldDelta\": 20, \"tension\": 35 },\n  \"addItems\": [{ \"name\": \"物品名\", \"count\": 1, \"rank\": \"优良\" }]\n}\n</DIRECTOR_OPS>",
        "近期楼层目录：\n" + (floorCatalog || "（空）"),
        "最新叙事楼层摘录（floorIndex=" + lastIdx + "）：\n" + lastBody,
        "当前核心变量快照：\n" + varsSnap
      ].filter(Boolean).join("\n");

      var router = window.ST.createApiRouter(settings.api);
      var raw = "";
      var traceLog = [];
      var executed = [];
      const request = {chat};
      var directorTools = useToolAgent ? buildDirectorAgentTools(traceLog, executed, request) : null;

      await window.ST.sendStream(router, {
        task: "story",
        tools: directorTools,
        messages: [
          { role: "system", content: sysPrompt },
          { role: "user", content: q }
        ],
        onChunk: function (d) { raw += d; }
      });

      if (state !== session) return;
      if (store.activeChat() !== request.chat) throw Error("旅途已变更，已忽略过期的裁决结果");
      var m = raw.match(/<DIRECTOR_OPS>([\s\S]*?)<\/DIRECTOR_OPS>/i);
      var replyText = raw.replace(/<DIRECTOR_OPS>[\s\S]*?<\/DIRECTOR_OPS>/gi, "").trim() || "世界意识已领会并执行你的裁定。";
      if (m) {
        try {
          var cleanJson = m[1].trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
          var parsedOps = JSON.parse(cleanJson);
          var extraDone = await applyDirectorOps(parsedOps, request);
          extraDone.forEach(function (x) { executed.push(x); });
        } catch (parseErr) {
          replyText += "\n（裁决指令未执行：" + parseErr.message + "）";
        }
      }
      if (state !== session) return;
      state.log.push({ role: "world", text: replyText, ops: executed, trace: traceLog });
      if (executed.length) toast("世界意识已改写", executed.join(" · "), "success");
    } catch (e) {
      if (state !== session) return;
      state.log.push({ role: "world", text: "与世界意识通道连接中断：" + String((e && e.message) || e) });
    } finally {
      session.busy = false;
      if (state===session) renderIntoCurrentMount();
    }
  }

  var lastMountEl = null;
  function renderIntoCurrentMount() {
    if (lastMountEl && document.body.contains(lastMountEl)) {
      render(lastMountEl);
    }
  }

  /* ---------------- SVG 四幕命运时间轴 & 紧张度仪表 ---------------- */
  function renderArcSvg(plan, tenVal) {
    var activeIdx = Math.max(0, STAGES.indexOf(plan.stage || "起"));
    var labels = ["伏笔", "推进", "爆发", "收束"];
    var coords = [
      { x: 46,  y: 54 },
      { x: 138, y: 38 },
      { x: 232, y: 26 },
      { x: 324, y: 46 }
    ];
    var nodes = STAGES.map(function (st, idx) {
      var x = coords[idx].x, y = coords[idx].y;
      var isDone = idx < activeIdx;
      var isCur = idx === activeIdx;
      var fill = isCur ? "#b9382b" : (isDone ? "#cfa357" : "#18332b");
      var stroke = isCur ? "#ffe2a6" : (isDone ? "#f2d493" : "#7e9a8d");
      var txtFill = (isCur || isDone) ? "#fff9eb" : "#d9e6de";
      return (
        '<g class="nd-stage-node" data-set-stage="' + st + '" style="cursor:pointer;">' +
          (isCur ? '<circle cx="' + x + '" cy="' + y + '" r="20" fill="rgba(235,193,108,0.2)" /><circle cx="' + x + '" cy="' + y + '" r="16" fill="rgba(185,56,43,0.34)" />' : '') +
          '<circle cx="' + x + '" cy="' + y + '" r="13" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2" />' +
          '<text x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + txtFill + '">' + st + '</text>' +
          '<text x="' + x + '" y="' + (y + 27) + '" text-anchor="middle" font-size="10.5" font-weight="' + (isCur ? "700" : "500") + '" fill="' + (isCur ? "#ffe4a8" : "#c7d7cf") + '">' +
            labels[idx] +
          '</text>' +
        '</g>'
      );
    }).join("");

    return (
      '<svg class="nd-arc-svg" viewBox="0 0 370 96" role="img" aria-label="四幕命运时间轴">' +
        '<defs><linearGradient id="ndArcGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#c9a45c" stop-opacity=".45"/><stop offset="65%" stop-color="#f0cb7f" stop-opacity=".85"/><stop offset="100%" stop-color="#c9a45c" stop-opacity=".4"/></linearGradient></defs>' +
        '<path d="M 46 54 Q 92 46 138 38 T 232 26 T 324 46" fill="none" stroke="url(#ndArcGrad)" stroke-width="2.4" stroke-dasharray="5 4" />' +
        nodes +
      '</svg>'
    );
  }

  /* ---------------- 叙事导演工作台渲染 ---------------- */
  function renderNarrativeTab(chat, vars, plan) {
    var tenVal = Math.max(0, Math.min(100, Number(vars.$flags && vars.$flags.紧张度 && vars.$flags.紧张度.当前值) || 35));
    var tenTierName = tensionTier(tenVal);
    var tenCol = tenVal >= 70 ? "#d95345" : (tenVal >= 40 ? "#e0a54a" : "#5cb489");
    var floorCount = (chat && chat.messages && chat.messages.length) || 0;
    var loc = String(vars.世界.当前地点 || vars.世界.当前位置 || "某处疆域");

    var beatsHtml = (plan.outlineBeats || []).map(function (b, idx, arr) {
      var tierCls = idx === 0 ? "is-near" : (idx === arr.length - 1 ? "is-peak" : "is-mid");
      return (
        '<div class="nd-tl-item ' + tierCls + '">' +
          '<div class="nd-tl-rail" aria-hidden="true"><span class="nd-tl-dot">' + (idx + 1) + '</span></div>' +
          '<div class="nd-tl-body">' +
            '<div class="nd-beat-hd">' +
              '<span class="nd-pill">' + esc(b.phase || ("节拍 " + (idx + 1))) + '</span>' +
              '<strong>' + esc(b.title || "") + '</strong>' +
            '</div>' +
            '<p>' + esc(b.detail || "") + '</p>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    var conflictsHtml = (plan.conflicts || []).map(function (c) {
      var t = Math.max(10, Math.min(100, Number(c.tension) || 50));
      var lvCls = t >= 75 ? "is-high" : (t >= 50 ? "is-mid" : "is-low");
      var col = t >= 75 ? "#a63024" : (t >= 50 ? "#b87424" : "#2c6b52");
      return (
        '<div class="nd-conflict-item ' + lvCls + '">' +
          '<div class="nd-cf-head">' +
            '<strong>' + esc(c.parties || "") + '</strong>' +
            '<span class="nd-cf-score" style="color:' + col + ';border-color:' + col + '44;background:' + col + '14;">张力 ' + t + '%</span>' +
          '</div>' +
          '<div class="nd-cf-track"><i style="width:' + t + '%;background:linear-gradient(90deg,' + col + ',color-mix(in srgb,' + col + ' 72%,#ffe6ad));"></i></div>' +
          '<p class="nd-cf-core">' + esc(c.core || "") + '</p>' +
        '</div>'
      );
    }).join("");

    var bottlenecksHtml = (plan.bottlenecks || []).map(function (b, idx) {
      var lv = String(b.level || "中");
      var isHigh = lv === "高";
      return (
        '<div class="nd-risk-item ' + (isHigh ? "is-high" : "is-mid") + '">' +
          '<div class="nd-rk-head">' +
            '<span class="nd-rk-badge ' + (isHigh ? "is-high" : "is-mid") + '">风险 · ' + esc(lv) + '</span>' +
            '<button class="micro-btn nd-adopt-btn" data-adopt-counter="' + idx + '" type="button">✦ 采纳为导演指令</button>' +
          '</div>' +
          '<div class="nd-rk-title">' + esc(b.risk || "") + '</div>' +
          '<div class="nd-rk-counter"><em>破局建议</em><span>' + esc(b.counter || "") + '</span></div>' +
        '</div>'
      );
    }).join("");

    var npcsHtml = (plan.npcMoves && plan.npcMoves.length)
      ? '<section class="nd-section"><header class="nd-sec-head"><span class="nd-sec-num">04</span><h3>关键人物与势力动向</h3><span class="nd-sec-sub">' + plan.npcMoves.length + ' 项</span></header>' +
          '<div class="nd-npc-list">' +
            plan.npcMoves.map(function (n) {
              var av = window.ISERIA_VISUALS && window.ISERIA_VISUALS.resolvePersonAvatar(n.name);
              return '<div class="nd-npc-row">' +
                (av ? '<img src="' + esc(av) + '" class="nd-npc-av" alt="" />' : '<div class="nd-npc-av is-mono">' + esc(String(n.name || "?").slice(0, 1)) + '</div>') +
                '<div class="nd-npc-body"><div class="nd-npc-hd"><strong>' + esc(n.name) + '</strong><span>' + esc(n.stance || "") + '</span></div>' +
                '<p>' + esc(n.move || "") + '</p></div>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</section>'
      : "";

    return (
      '<div class="nd-scroll">' +
        /* 层级 1：深翠鎏金导演总控抬头 */
        '<section class="nd-stage-banner">' +
          '<div class="nd-sb-top">' +
            '<div class="nd-sb-id">' +
              '<span class="nd-sb-kicker">NARRATIVE DIRECTOR · 第 ' + floorCount + ' 楼</span>' +
              '<h2>四幕命运轨迹</h2>' +
              '<p>当前地境：' + esc(loc) + '</p>' +
            '</div>' +
            '<label class="nd-lock-pill' + (plan.lockedToStory ? " is-on" : "") + '">' +
              '<input type="checkbox" id="nd-lock-story" ' + (plan.lockedToStory ? "checked" : "") + ' />' +
              '<span>' + (plan.lockedToStory ? "已锁入正文引擎" : "锁定注入正文") + '</span>' +
            '</label>' +
          '</div>' +
          renderArcSvg(plan, tenVal) +
          '<div class="nd-sb-metrics">' +
            '<div class="nd-metric">' +
              '<div class="nd-metric-hd"><span>世界紧张度</span><b style="color:' + tenCol + ';">' + tenVal + ' · ' + esc(tenTierName) + '</b></div>' +
              '<div class="nd-metric-bar"><i style="width:' + tenVal + '%;background:' + tenCol + ';"></i></div>' +
            '</div>' +
            '<div class="nd-metric is-dice">' +
              '<span>命运推演骰</span>' +
              '<b>' + (plan.fateRoll ? (plan.fateRoll + " · " + esc(plan.fateLabel)) : "待推演掷骰") + '</b>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* 层级 2：独立推演操控带 */
        '<div class="nd-controls">' +
          '<select id="nd-rhythm" aria-label="叙事节奏">' +
            RHYTHM_MODES.map(function (r) {
              return '<option value="' + r.id + '"' + (plan.rhythm === r.id ? " selected" : "") + '>' + esc(r.label) + '</option>';
            }).join("") +
          '</select>' +
          '<select id="nd-seq" aria-label="序列等级">' +
            [1, 2, 3].map(function (n) {
              return '<option value="' + n + '"' + (Number(plan.sequence) === n ? " selected" : "") + '>序列 ' + n + '</option>';
            }).join("") +
          '</select>' +
          '<button class="btn btn-wax btn-sm" id="nd-btn-deduce" type="button" ' + (state.deduceBusy ? "disabled" : "") + '>' +
            (state.deduceBusy ? "正在推演局势…" : "✦ 一键推演阶段") +
          '</button>' +
        '</div>' +

        /* 层级 3：本幕宣言 + 节拍时间轴 */
        '<section class="nd-section">' +
          '<header class="nd-sec-head"><span class="nd-sec-num">01</span><h3>阶段总目标与未来大纲</h3><span class="nd-sec-sub">' + ((plan.outlineBeats || []).length) + ' 节拍</span></header>' +
          '<div class="nd-goal-callout"><small>本幕主轴</small><p>' + esc(plan.currentGoal || "") + '</p></div>' +
          '<div class="nd-timeline">' + beatsHtml + '</div>' +
        '</section>' +

        /* 层级 4：核心戏剧冲突矩阵 */
        '<section class="nd-section">' +
          '<header class="nd-sec-head"><span class="nd-sec-num">02</span><h3>核心戏剧冲突矩阵</h3><span class="nd-sec-sub">' + ((plan.conflicts || []).length) + ' 组对峙</span></header>' +
          '<div class="nd-conflict-list">' + conflictsHtml + '</div>' +
        '</section>' +

        /* 层级 5：潜在难点与破局建议 */
        '<section class="nd-section">' +
          '<header class="nd-sec-head"><span class="nd-sec-num">03</span><h3>潜在难点与破局推演</h3><span class="nd-sec-sub">可一键采纳</span></header>' +
          '<div class="nd-risk-list">' + bottlenecksHtml + '</div>' +
        '</section>' +

        npcsHtml +

        /* 层级 6：导演特别批注 */
        '<section class="nd-section nd-note-sec">' +
          '<header class="nd-sec-head"><span class="nd-sec-num">✦</span><h3>导演特别批注</h3><span class="nd-sec-sub">锁定注入后每轮生效</span></header>' +
          '<div class="nd-note-row">' +
            '<textarea id="nd-director-note" rows="2" placeholder="输入希望重点刻画的事件、伏笔回收或节奏微调指令…">' + esc(plan.directorNote || "") + '</textarea>' +
            '<button class="btn btn-gold btn-sm" id="nd-save-note" type="button">保存批注</button>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderAdvancedDrawer(chat, vars) {
    var msgs = (chat && chat.messages) || [];
    if (state.selectedFloor < 0 || state.selectedFloor >= msgs.length) {
      state.selectedFloor = msgs.length - 1;
    }
    var curMsg = msgs[state.selectedFloor];
    var curBody = curMsg ? String((curMsg.parsed && curMsg.parsed.maintext) || curMsg.content || "") : "";

    var inner = "";
    if (state.advMode === "prose") {
      inner = !msgs.length
        ? '<div style="font-size:12px;color:var(--ink-2);padding:6px 0;">尚无正文楼层。</div>'
        : '<div style="display:flex;gap:8px;margin-bottom:8px;">' +
            '<select id="dc-adv-floor" style="flex:1;padding:6px 8px;border-radius:6px;background:#fffdf8;border:1px solid var(--line-strong);color:var(--ink-0);font-size:12px;">' +
              msgs.map(function (m, i) {
                var s = String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").slice(0, 32);
                return '<option value="' + i + '"' + (i === state.selectedFloor ? " selected" : "") + '>第 ' + (i + 1) + ' 楼 · ' + (m.role === "user" ? "旅人" : "叙事") + ' — ' + esc(s) + '</option>';
              }).join("") +
            '</select>' +
            '<button class="btn btn-sm btn-wax" id="dc-adv-save-prose" type="button">保存正文</button>' +
          '</div>' +
          '<textarea id="dc-adv-prose-txt" rows="7" style="width:100%;padding:9px;border-radius:7px;background:#fffdf8;border:1px solid var(--line-strong);color:var(--ink-0);font-family:var(--serif);font-size:13px;line-height:1.75;resize:vertical;">' + esc(curBody) + '</textarea>';
    } else {
      inner =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-size:11.5px;color:var(--ink-2);">直接编辑整棵 stat_data 变量树</span>' +
          '<button class="btn btn-sm btn-wax" id="dc-adv-save-json" type="button">校验并写回</button>' +
        '</div>' +
        '<textarea id="dc-adv-json-txt" rows="9" style="width:100%;padding:9px;border-radius:7px;background:#fffdf8;border:1px solid var(--line-strong);color:var(--ink-0);font-family:var(--mono);font-size:11.5px;line-height:1.5;resize:vertical;">' + esc(JSON.stringify(vars, null, 2)) + '</textarea>';
    }

    return (
      '<div class="dc-adv-panel">' +
        '<div style="display:flex;gap:6px;margin-bottom:9px;">' +
          '<button class="dc-chip' + (state.advMode === "prose" ? " is-active" : "") + '" data-adv-tab="prose" type="button">楼层原文直改</button>' +
          '<button class="dc-chip' + (state.advMode === "json" ? " is-active" : "") + '" data-adv-tab="json" type="button">变量 JSON 直写</button>' +
        '</div>' +
        inner +
      '</div>'
    );
  }

  function render(container) {
    syncJourney();
    lastMountEl = container;
    var store = getStore();
    if (store && typeof store.subscribe === "function" && !container.__ndSubbed) {
      container.__ndSubbed = true;
      var unsub = store.subscribe(function () {
        if (!document.body.contains(container)) { unsub(); container.__ndSubbed = false; return; }
        var ch = store.activeChat && store.activeChat();
        if (container.__directorChat !== ch) {
          render(container);
        }
      });
    }
    var chat = store && store.activeChat();
    var vars = ensureTree(window.ST ? window.ST.clone((chat && chat.variables) || window.ST.initialStatData()) : {});
    container.__directorChat = chat;
    var plan = getPlan(chat, vars);


    var bodyHtml = "";
    if (state.mode === "narrative") {
      bodyHtml = renderNarrativeTab(chat, vars, plan);
    } else {
      bodyHtml =
        (state.advOpen ? renderAdvancedDrawer(chat, vars) : "") +
        '<div class="dc-stream" id="dc-stream">' +
          state.log.map(function (m) {
            var traceHtml = (m.trace && m.trace.length)
              ? '<div style="margin-top:6px;padding:3px 8px;border-radius:6px;background:rgba(153,115,54,0.12);border:1px solid rgba(153,115,54,0.3);color:var(--bronze);font-size:11px;font-family:var(--mono);">✦ 导演推演轨迹：' + esc(m.trace.join(" → ")) + '</div>'
              : "";
            var opsHtml = (m.ops && m.ops.length)
              ? '<div class="dc-ops-badge">✓ 已落盘：' + esc(m.ops.join(" · ")) + '</div>'
              : "";
            return '<div class="dc-msg ' + (m.role === "user" ? "is-user" : "is-world") + '">' +
              esc(m.text).replace(/\n/g, "<br>") + traceHtml + opsHtml + '</div>';
          }).join("") +
          (state.busy ? '<div class="dc-msg is-world" style="opacity:0.75;">世界意识正在校定因果与卷面……</div>' : "") +
        '</div>' +
        '<div class="dc-bottom">' +
          '<div class="dc-chips">' +
            '<button class="dc-chip" data-dq="全回满" type="button">✦ 全回满</button>' +
            '<button class="dc-chip" data-dq="金盾+50" type="button">+50 金盾</button>' +
            '<button class="dc-chip" data-dq="添加物品 圣光疗伤药膏 3" type="button">+3 圣光药膏</button>' +
            '<button class="dc-chip" data-dq="请帮我润色最新一楼正文，保持剧情事实不变，使文风更克制且具古典西幻质感。" type="button">AI 润色最新正文</button>' +
          '</div>' +
          '<form class="dc-input-row" id="dc-form">' +
            '<input id="dc-input" type="text" value="' + esc(state.prefillPrompt) + '" placeholder="向世界意识下达指令（如：把上一楼语气改沉稳；给我加把秘银长剑并把 HP 调到 120）…" ' + (state.busy ? "disabled" : "") + ' autocomplete="off" />' +
            '<button class="btn btn-gold" type="submit" ' + (state.busy ? "disabled" : "") + '>' + (state.busy ? "裁定中…" : "下达裁定") + '</button>' +
          '</form>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="director-chamber">' +
        '<div class="dc-top">' +
          '<div class="dc-mode-tabs">' +
            '<button class="dc-chip' + (state.mode === "narrative" ? " is-active" : "") + '" data-dc-mode="narrative" type="button">✦ 叙事导演推演</button>' +
            '<button class="dc-chip' + (state.mode === "decree" ? " is-active" : "") + '" data-dc-mode="decree" type="button">幕后裁决改档</button>' +
          '</div>' +
          (state.mode === "decree"
            ? '<button class="btn btn-sm" id="dc-toggle-adv" type="button">' + (state.advOpen ? "收起直改" : "高级直改") + '</button>'
            : '<span style="font-size:11px;color:var(--ink-2);">推演即控场</span>') +
        '</div>' +
        bodyHtml +
      '</div>';

    container.querySelectorAll("[data-dc-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-dc-mode");
        render(container);
      });
    });

    if (state.mode === "narrative") {
      var lockEl = container.querySelector("#nd-lock-story");
      if (lockEl) {
        lockEl.addEventListener("change", async function () {
          plan.lockedToStory = !!lockEl.checked;
          if (!await savePlan(chat, plan)) return;
          toast(plan.lockedToStory ? "已锁入正文引擎" : "已暂停注入", plan.lockedToStory ? "下轮生成将遵循叙事导演大纲与冲突路线。" : "正文将脱离导演大纲自由演化。", "info");
          render(container);
        });
      }
      var rhythmEl = container.querySelector("#nd-rhythm");
      if (rhythmEl) {
        rhythmEl.addEventListener("change", async function () {
          plan.rhythm = rhythmEl.value;
          if (!await savePlan(chat, plan)) return;
        });
      }
      var seqEl = container.querySelector("#nd-seq");
      if (seqEl) {
        seqEl.addEventListener("change", async function () {
          plan.sequence = Number(seqEl.value) || 1;
          if (!await savePlan(chat, plan)) return;
        });
      }
      container.querySelectorAll("[data-set-stage]").forEach(function (node) {
        node.addEventListener("click", async function () {
          plan.stage = node.getAttribute("data-set-stage");
          if (!await savePlan(chat, plan)) return;
          render(container);
        });
      });
      var btnDeduce = container.querySelector("#nd-btn-deduce");
      if (btnDeduce) btnDeduce.addEventListener("click", runNarrativeDeduction);

      var saveNoteBtn = container.querySelector("#nd-save-note");
      var noteTa = container.querySelector("#nd-director-note");
      if (saveNoteBtn && noteTa) {
        saveNoteBtn.addEventListener("click", async function () {
          plan.directorNote = noteTa.value.trim();
          if (!await savePlan(chat, plan)) return;
          toast("导演批注已保存", plan.lockedToStory ? "已并入正文叙事提示。" : "已记录在案。", "success");
        });
      }
      container.querySelectorAll("[data-adopt-counter]").forEach(function (b) {
        b.addEventListener("click", async function () {
          var item = (plan.bottlenecks || [])[Number(b.getAttribute("data-adopt-counter"))];
          if (!item) return;
          plan.directorNote = (plan.directorNote ? plan.directorNote + "\n" : "") + "应对「" + item.risk + "」：" + item.counter;
          plan.lockedToStory = true;
          if (!await savePlan(chat, plan)) return;
          toast("已采纳破局指令", "已自动写入导演批注并锁入正文引擎。", "success");
          render(container);
        });
      });
      return;
    }

    /* 幕后裁决 tab 事件绑定 */
    var streamEl = container.querySelector("#dc-stream");
    if (streamEl) streamEl.scrollTop = streamEl.scrollHeight;

    var toggleAdv = container.querySelector("#dc-toggle-adv");
    if (toggleAdv) {
      toggleAdv.addEventListener("click", function () {
        state.advOpen = !state.advOpen;
        render(container);
      });
    }
    container.querySelectorAll("[data-adv-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.advMode = b.getAttribute("data-adv-tab");
        render(container);
      });
    });
    var floorSel = container.querySelector("#dc-adv-floor");
    if (floorSel) {
      floorSel.addEventListener("change", function () {
        state.selectedFloor = Number(floorSel.value);
        render(container);
      });
    }
    var saveProse = container.querySelector("#dc-adv-save-prose");
    if (saveProse) {
      saveProse.addEventListener("click", async function () {
        var txt = container.querySelector("#dc-adv-prose-txt").value;
        if (!await store.updateMessageMaintext(state.selectedFloor, txt, chat)) return;
        notifyHostSync();
        toast("正文已改写", "第 " + (state.selectedFloor + 1) + " 楼正文已同步落盘。", "success");
      });
    }
    var saveJson = container.querySelector("#dc-adv-save-json");
    if (saveJson) {
      saveJson.addEventListener("click", async function () {
        try {
          var obj = JSON.parse(container.querySelector("#dc-adv-json-txt").value);
          window.ST.validateManualVariables(obj);
          if (!await store.setChatVariables(obj, chat)) return;
          notifyHostSync();
          toast("变量树已保存", "整棵存档变量已更新并同步至原卡模块。", "success");
        } catch (err) {
          toast("变量未保存", err.message, "danger");
        }
      });
    }
    container.querySelectorAll("[data-dq]").forEach(function (b) {
      b.addEventListener("click", function () {
        sendDirectorPrompt(b.getAttribute("data-dq"));
      });
    });
    var form = container.querySelector("#dc-form");
    var inp = container.querySelector("#dc-input");
    if (form && inp) {
      if (state.prefillPrompt) {
        setTimeout(function () {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }, 40);
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = inp.value.trim();
        if (v) sendDirectorPrompt(v);
      });
    }
  }

  function askToEditFloor(floorIdx) {
    syncJourney();
    var idx = Number(floorIdx);
    state.mode = "decree";
    state.selectedFloor = isNaN(idx) ? -1 : idx;
    state.advOpen = false;
    state.prefillPrompt = isNaN(idx) ? "" : ("请帮我修改第 " + (idx + 1) + " 楼正文：");
    if (window.VELLUM && window.VELLUM.openPane) {
      window.VELLUM.openPane("director", true);
    }
  }

  window.DIRECTOR_ROOM = {
    render: render,
    askToEditFloor: askToEditFloor,
    openFloorEditor: askToEditFloor,
    runNarrativeDeduction: runNarrativeDeduction
  };
})();
