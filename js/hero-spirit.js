/* ============================================================
   伊瑟利亚大陆 · 1:1 移植原卡「英灵功能」
   完整还原 src/英灵功能/ 四大模块：
   1. 英灵殿总览（17 位全图鉴 + 4 张觉醒立绘 + 缔结契约）
   2. 英灵/同伴私聊 HeroChat（世界书人设 + 主线近10楼感知 + 8表情气泡 + 50条自动压缩）
   3. 圆桌会议 Roundtable（2~4 位英灵/同伴多段接话群聊）
   4. 逸闻图鉴 AnecdoteGallery（8 槽回忆碎片 + 羁绊分级7角度 + 解锁羁绊+2 每日上限+6）
   并注册主线共鸣注入钩子 window.ISERIA_PROMPT_INJECTORS
   ============================================================ */
(function () {
  "use strict";

  var LS_KEY = "iseria.heroSpirit.v1";
  var AWAKEN_IDS = { erika: 1, ilya: 1, kori: 1, lilith: 1 };
  var MAX_ANECDOTES = 8;
  var SUMMARY_THRESHOLD = 50;
  var KEEP_RECENT = 20;
  var ANECDOTE_ANGLES = [
    { name: "日常小事", tier: 0 },
    { name: "心爱之物", tier: 0 },
    { name: "难忘经历", tier: 0 },
    { name: "故人", tier: 1 },
    { name: "遗憾", tier: 1 },
    { name: "小秘密", tier: 2 },
    { name: "执念之源", tier: 2 }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function loadPersist() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { chats: {}, summaries: {}, anecdotes: {}, roundtable: { participants: [], messages: [] } };
  }
  var PDATA = loadPersist();
  function savePersist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(PDATA)); } catch (e) {}
  }

  var state = {
    tab: "gallery", // gallery | chat | roundtable | anecdotes
    chatKey: "",    // 英灵 shortName 或 "同伴:名"
    anecdoteHero: "",
    busy: false
  };

  function toast(t, m, ty) { if (window.VELLUM) window.VELLUM.toast(t, m, ty); }
  function getStore() { return window.ST && window.ST.store; }
  function getVars() {
    var st = getStore();
    var ch = st && st.activeChat();
    return (ch && ch.variables) || {};
  }

  /** 读取世界书中的英灵条目内容 */
  function readSpiritLore(heroName) {
    var st = getStore();
    var books = (st && st.state && st.state.lorebooks) || [];
    var clean = String(heroName || "").replace(/（[^）]*）|\([^)]*\)/g, "").trim();
    for (var i = 0; i < books.length; i++) {
      var entries = books[i].entries || [];
      for (var j = 0; j < entries.length; j++) {
        var nm = String(entries[j].comment || entries[j].name || "");
        if (nm.indexOf("英灵") >= 0 && nm.indexOf(clean) >= 0) {
          return String(entries[j].content || "").slice(0, 2600);
        }
      }
    }
    var h = (window.ISERIA && window.ISERIA.HEROES || []).find(function (x) { return x.name === clean; });
    return h ? ("称号：" + h.title + "；命格：" + h.epithet + "；简介：" + h.desc + "；标志技：" + (h.skills || []).join("、")) : "";
  }

  /** 读取最近 10 条脱敏主线剧情供英灵/圆桌感知外界 */
  function getSanitizedMainContext() {
    var st = getStore();
    var ch = st && st.activeChat();
    var msgs = (ch && ch.messages) || [];
    return msgs.slice(-10).map(function (m) {
      var raw = String((m.parsed && m.parsed.maintext) || m.content || "");
      raw = raw.replace(/<(Memory|thinking|think|思维链|UpdateVariable)>[\s\S]*?<\/\1>/gi, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/\{\{[^}]+\}\}/g, "")
        .replace(/\s+/g, " ").trim().slice(0, 260);
      return "[" + (m.role === "user" ? "冒险者" : "主线") + "] " + raw;
    }).filter(Boolean).join("\n");
  }

  function getBondOf(heroName) {
    var vars = getVars();
    var sp = vars.英灵 || {};
    var hall = sp.英灵殿 || {};
    if (hall[heroName] && hall[heroName].羁绊 != null) return Number(hall[heroName].羁绊) || 0;
    if (sp.名称 === heroName && sp.契约度 != null) return Number(sp.契约度) || 0;
    return 15;
  }

  function isSpiritSleeping(heroName) {
    var vars = getVars();
    var sp = vars.英灵 || {};
    if (sp.名称 === heroName && sp.状态 === "沉睡") return true;
    var hall = sp.英灵殿 || {};
    return !!(hall[heroName] && hall[heroName].状态 === "沉睡");
  }

  /** 注册主线 Prompt 自动注入：英灵共鸣状态 + 私聊概要 + 已解锁逸闻标题 */
  window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
  window.ISERIA_PROMPT_INJECTORS.push(function (chat) {
    var vars = (chat && chat.variables) || {};
    var sp = vars.英灵 || {};
    var blocks = [];
    if (sp.名称) {
      blocks.push("【英灵共鸣状态】契约英灵：" + sp.名称 + " | 状态：" + (sp.状态 || "苏醒") +
        " | 残响之力：" + (sp.残响之力 || 0) + "/100 | 羁绊：" + getBondOf(sp.名称) + "/100");
    }
    var sumLines = [];
    Object.keys(PDATA.summaries || {}).forEach(function (k) {
      if (PDATA.summaries[k]) sumLines.push("- " + k + "互动概要：" + PDATA.summaries[k]);
    });
    Object.keys(PDATA.anecdotes || {}).forEach(function (k) {
      var list = (PDATA.anecdotes[k] && PDATA.anecdotes[k].list) || [];
      if (list.length) {
        sumLines.push("- 已听过的「" + k + "」回忆碎片：" + list.map(function (a) { return "『" + a.title + "』"; }).join("、"));
      }
    });
    if (sumLines.length) {
      blocks.push("【英灵/同伴互动概要】（后台私聊与逸闻记录，供主线自然呼应，严禁生硬复述）\n" + sumLines.join("\n"));
    }
    return blocks.join("\n\n");
  });

  async function callLLM(messages) {
    var st = getStore();
    var settings = st && st.state && st.state.settings;
    if (!settings || !settings.api || !String(settings.api.apiKey || "").trim()) {
      return null;
    }
    var router = window.ST.createApiRouter(settings.api);
    var out = "";
    await window.ST.sendStream(router, {
      task: "story",
      messages: messages,
      onChunk: function (d) { out += d; }
    });
    return out.trim();
  }

  /* ---------------- 1. 私聊发送与超 50 条自动压缩 ---------------- */
  async function sendPrivateChat(key, text, mountEl) {
    var q = String(text || "").trim();
    if (!q || state.busy) return;
    var isComp = key.indexOf("同伴:") === 0;
    var dispName = isComp ? key.slice(3) : key;
    if (!isComp && isSpiritSleeping(dispName)) {
      toast("英灵沉睡中", dispName + " 正在沉睡恢复残响，暂时无法对话。", "info");
      return;
    }

    PDATA.chats[key] = PDATA.chats[key] || [];
    PDATA.chats[key].push({ role: "user", content: q, timestamp: Date.now() });
    savePersist();
    state.busy = true;
    render(mountEl);

    try {
      var vars = getVars();
      var sys = "";
      if (!isComp) {
        var lore = readSpiritLore(dispName);
        var bond = getBondOf(dispName);
        var anec = ((PDATA.anecdotes[dispName] && PDATA.anecdotes[dispName].list) || []).map(function (a) { return a.title; }).join("、");
        sys = "你是《伊瑟利亚大陆》的英灵「" + dispName + "」。\n" + lore +
          "\n\n【私聊规则】完全以第一人称口语自然对话，每次回复不超过 200 字，不写长段旁白。" +
          "\n当前与冒险者羁绊：" + bond + "/100。" + (anec ? "已讲过的回忆：" + anec + "。" : "") +
          "\n请严格用 <" + dispName + "|表情>台词</" + dispName + "> 格式输出（表情 8 选 1：平静/开心/惊讶/生气/难过/害羞/疲惫/调皮）。";
      } else {
        var comp = (vars.同伴 && vars.同伴[dispName]) || (vars.主要NPC && vars.主要NPC[dispName]) || {};
        var aff = Number(comp.好感度 != null ? comp.好感度 : 50);
        var affLabel = aff < 30 ? "冷淡戒备" : aff < 70 ? "友善信赖" : "亲密无间";
        sys = "你是《伊瑟利亚大陆》的同伴「" + dispName + "」。身份：" + (comp.身份 || "同行者") +
          "；当前好感：" + aff + "（" + affLabel + "）；状态：" + (comp.状态 || "正常") +
          (comp.心里话 ? "；心里话：" + comp.心里话 : "") +
          (comp.备注 ? "；背景：" + comp.备注 : "") +
          "\n请以第一人称自然对话，200字以内，严格使用 <" + dispName + "|表情>台词</" + dispName + "> 格式（表情：平静/开心/惊讶/生气/难过/害羞/疲惫/调皮）。";
      }

      var mainCtx = getSanitizedMainContext();
      var hist = PDATA.chats[key].slice(-14, -1).map(function (m) {
        return (m.role === "user" ? "冒险者：" : dispName + "：") + m.content;
      }).join("\n");
      var msgs = [{ role: "system", content: sys }];
      if (mainCtx) msgs.push({ role: "system", content: "【外界近期主线动向】\n" + mainCtx });
      if (PDATA.summaries[key]) msgs.push({ role: "system", content: "【过往私聊概要】\n" + PDATA.summaries[key] });
      if (hist) msgs.push({ role: "system", content: "【近期私聊记录】\n" + hist });
      msgs.push({ role: "user", content: q });

      var raw = await callLLM(msgs);
      if (raw == null) {
        raw = "<" + dispName + "|平静>「" + q + "」吗……（当前未填 API Key，为离线演示回复；配置接口后即可由真实模型按世界书人设与你深度畅谈。）</" + dispName + ">";
      }
      var m = raw.match(/<([^>|]+)\|([^>]+)>([\s\S]*?)<\/\1>/);
      var replyContent = m ? m[3].trim() : raw;
      var mood = m ? m[2].trim() : "平静";
      PDATA.chats[key].push({ role: "assistant", content: replyContent, mood: mood, timestamp: Date.now() });

      // 超 50 条自动压缩旧记录为 <=200 字要点概要
      if (PDATA.chats[key].length > SUMMARY_THRESHOLD) {
        var older = PDATA.chats[key].slice(0, PDATA.chats[key].length - KEEP_RECENT);
        var kept = PDATA.chats[key].slice(-KEEP_RECENT);
        var sumRaw = await callLLM([
          { role: "system", content: "请将以下旧概要与对话压缩为不超过 200 字的要点式中文互动概要，保留约定、情绪变化与关键秘密。" },
          { role: "user", content: "旧概要：" + (PDATA.summaries[key] || "无") + "\n对话：\n" + older.map(function (x) { return x.role + ":" + x.content; }).join("\n") }
        ]);
        if (sumRaw) PDATA.summaries[key] = sumRaw.slice(0, 240);
        PDATA.chats[key] = kept;
      }
      savePersist();
    } catch (e) {
      toast("私聊失败", String((e && e.message) || e), "danger");
    } finally {
      state.busy = false;
      render(mountEl);
    }
  }

  /* ---------------- 2. 圆桌会议发言 ---------------- */
  async function sendRoundtable(topic, mountEl) {
    var q = String(topic || "").trim();
    var parts = PDATA.roundtable.participants || [];
    if (!q || state.busy) return;
    if (parts.length < 2) {
      toast("人数不足", "圆桌会议至少需要勾选 2 位英灵或同伴（最多 4 位）。", "info");
      return;
    }
    PDATA.roundtable.messages.push({ role: "user", text: q, timestamp: Date.now() });
    savePersist();
    state.busy = true;
    render(mountEl);

    try {
      var personaBlocks = parts.map(function (p) {
        return "### " + p.name + "\n" + (p.isComp ? ("同伴身份：" + (p.desc || "同行者")) : readSpiritLore(p.name));
      }).join("\n\n");
      var sys = "以下是参与伊瑟利亚圆桌会议的 2~4 位角色：\n" + personaBlocks +
        "\n\n【圆桌规则】\n1. 每次输出 2~5 段发言，每段严格用 <角色全名|态度>发言</角色全名> 包裹；" +
        "\n2. 角色间自然互相接话、调侃、反驳，体现性格与时代差异；" +
        "\n3. 绝不替冒险者发言或描写动作；每段 1~3 句，总回复不超过 350 字；标签外不输出任何叙述文字。";
      var mainCtx = getSanitizedMainContext();
      var rtHist = PDATA.roundtable.messages.slice(-8, -1).map(function (m) {
        if (m.role === "user") return "冒险者：" + m.text;
        return (m.turns || []).map(function (t) { return t.name + "：" + t.text; }).join("\n");
      }).join("\n");

      var msgs = [{ role: "system", content: sys }];
      if (mainCtx) msgs.push({ role: "system", content: "【近期主线参考】\n" + mainCtx });
      if (rtHist) msgs.push({ role: "system", content: "【圆桌前文】\n" + rtHist });
      msgs.push({ role: "user", content: q });

      var raw = await callLLM(msgs);
      if (raw == null) {
        raw = parts.map(function (p, i) {
          return "<" + p.name + "|" + (i === 0 ? "思索" : "调侃") + ">关于「" + q + "」，" +
            (i === 0 ? "依我所见此事不宜操之过急。（未填 API Key 离线预览）" : "你总是这么谨慎，先听听冒险者自己怎么盘算吧。") + "</" + p.name + ">";
        }).join("\n");
      }
      var turns = [];
      var re = /<([^>|]+)\|([^>]*)>([\s\S]*?)<\/\1>/g;
      var m;
      while ((m = re.exec(raw)) !== null) {
        turns.push({ name: m[1].trim(), mood: m[2].trim() || "平静", text: m[3].trim() });
      }
      if (!turns.length) turns.push({ name: "圆桌", mood: "群议", text: raw });
      PDATA.roundtable.messages.push({ role: "round", turns: turns, timestamp: Date.now() });
      if (PDATA.roundtable.messages.length > 80) {
        PDATA.roundtable.messages = PDATA.roundtable.messages.slice(-40);
      }
      savePersist();
    } catch (e) {
      toast("圆桌发言失败", String((e && e.message) || e), "danger");
    } finally {
      state.busy = false;
      render(mountEl);
    }
  }

  /* ---------------- 3. 触发解锁逸闻碎片（+2 羁绊，每日上限 +6） ---------------- */
  async function unlockAnecdote(heroName, mountEl) {
    if (state.busy) return;
    if (isSpiritSleeping(heroName)) {
      toast("英灵沉睡中", heroName + " 正在沉睡，苏醒后才能倾听其往昔回忆。", "info");
      return;
    }
    var rec = PDATA.anecdotes[heroName] || (PDATA.anecdotes[heroName] = { list: [], bondDate: todayKey(), bondToday: 0 });
    if (rec.list.length >= MAX_ANECDOTES) {
      toast("已全部收录", heroName + " 的 8 枚回忆碎片已尽数集齐。", "info");
      return;
    }
    var bond = getBondOf(heroName);
    var tier = bond >= 70 ? 2 : bond >= 30 ? 1 : 0;
    var pool = ANECDOTE_ANGLES.filter(function (a) { return a.tier <= tier; });
    var picked = pool[Math.floor(Math.random() * pool.length)] || ANECDOTE_ANGLES[0];

    state.busy = true;
    render(mountEl);
    try {
      var lore = readSpiritLore(heroName);
      var existed = rec.list.map(function (x) { return x.title; }).join("、") || "无";
      var raw = await callLLM([
        {
          role: "system",
          content: "你是英灵「" + heroName + "」。资料：\n" + lore +
            "\n请以第一人称写一段关于「" + picked.name + "」的往昔回忆碎片。" +
            "\n格式要求：第一行单独输出『标题』（8字以内），随后空一行写 150~260 字画面感叙述；禁用任何尖括号对话标签；不得重复已有标题：" + existed
        },
        { role: "user", content: "给我讲一段你过往的回忆吧。" }
      ]);
      if (raw == null) {
        raw = "『" + picked.name + " · 残影』\n那还是许多年前一个落着微霜的黄昏，炉火在石砌营地里噼啪作响。（未配置 API Key 的离线预览碎片；填入 Key 后将按世界书生成专属往昔逸闻。）";
      }
      var m = raw.match(/^[『【]([^』】]+)[』】]\s*([\s\S]*)$/);
      var title = m ? m[1].trim() : (picked.name + "的残响");
      var text = m ? m[2].trim() : raw;
      rec.list.push({ title: title, text: text, angle: picked.name, timestamp: Date.now() });

      // 羁绊联动：每次 +2，每日上限 +6
      var td = todayKey();
      if (rec.bondDate !== td) { rec.bondDate = td; rec.bondToday = 0; }
      var bondAdded = 0;
      if (rec.bondToday < 6) {
        bondAdded = Math.min(2, 6 - rec.bondToday);
        rec.bondToday += bondAdded;
        var st = getStore();
        if (st && st.mutateVariablesSilent) {
          st.mutateVariablesSilent(function (wrap) {
            var v = wrap.stat_data;
            v.英灵 = v.英灵 || {};
            v.英灵.英灵殿 = v.英灵.英灵殿 || {};
            var slot = v.英灵.英灵殿[heroName] || (v.英灵.英灵殿[heroName] = { 羁绊: bond, 状态: "苏醒" });
            slot.羁绊 = Math.min(100, (Number(slot.羁绊) || 0) + bondAdded);
            if (v.英灵.名称 === heroName) v.英灵.契约度 = slot.羁绊;
            return wrap;
          });
        }
      }
      savePersist();
      toast("解锁回忆碎片", "『" + title + "』" + (bondAdded ? " · 羁绊 +" + bondAdded : "（今日羁绊加成已达上限）"), "success");
    } catch (e) {
      toast("回忆生成失败", String((e && e.message) || e), "danger");
    } finally {
      state.busy = false;
      render(mountEl);
    }
  }

  /* ---------------- 统一视图渲染 ---------------- */
  function render(container) {
    var D = window.ISERIA || {};
    var heroes = D.HEROES || [];
    var vars = getVars();
    var curContract = (vars.英灵 && vars.英灵.名称) || "";
    var compNames = Object.keys(vars.同伴 || {}).filter(function (k) { return k && k.charAt(0) !== "_"; });
    if (!state.chatKey && heroes.length) state.chatKey = curContract || heroes[0].name;
    if (!state.anecdoteHero && heroes.length) state.anecdoteHero = curContract || heroes[0].name;

    var tabs =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:13px;">' +
        '<button class="btn btn-sm ' + (state.tab === "gallery" ? "btn-wax" : "") + '" data-hstab="gallery" type="button">英灵殿总览 (17)</button>' +
        '<button class="btn btn-sm ' + (state.tab === "chat" ? "btn-wax" : "") + '" data-hstab="chat" type="button">英灵 / 同伴私聊</button>' +
        '<button class="btn btn-sm ' + (state.tab === "roundtable" ? "btn-wax" : "") + '" data-hstab="roundtable" type="button">英灵圆桌会议</button>' +
        '<button class="btn btn-sm ' + (state.tab === "anecdotes" ? "btn-wax" : "") + '" data-hstab="anecdotes" type="button">逸闻回忆碎片</button>' +
      '</div>';

    var body = "";
    if (state.tab === "gallery") {
      body =
        (curContract
          ? '<div class="card" style="padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
              '<span>当前契约英灵：<strong style="font-family:var(--serif);font-size:16px;color:var(--wax);">' + esc(curContract) + '</strong></span>' +
              '<div style="display:flex;gap:6px;"><span class="tag is-wax">残响 ' + esc((vars.英灵 && vars.英灵.残响之力) || 0) + '/100</span><span class="tag is-forest">羁绊 ' + getBondOf(curContract) + '/100</span></div></div>'
          : '') +
        '<div class="grid-auto">' +
          heroes.map(function (h) {
            var isMine = curContract === h.name;
            return '<div class="portrait-card" data-hpick="' + esc(h.id) + '" style="border:' + (isMine ? "2px solid var(--wax)" : "1px solid var(--line)") + ';">' +
              '<div class="p-img"><img src="' + esc(h.img) + '" alt="' + esc(h.name) + '" loading="lazy" />' +
              '<span class="p-badge">' + (isMine ? "✦ 契约中" : esc(h.epithet || h.role || "英灵")) + '</span></div>' +
              '<div class="p-body"><div class="p-name">' + esc(h.name) + '</div><div class="p-sub">' + esc(h.title || "") + ' · 羁绊 ' + getBondOf(h.name) + '</div></div>' +
            '</div>';
          }).join("") +
        '</div>';
    } else if (state.tab === "chat") {
      var list = PDATA.chats[state.chatKey] || [];
      var targetList = heroes.map(function (h) { return { key: h.name, label: "英灵 · " + h.name }; })
        .concat(compNames.map(function (c) { return { key: "同伴:" + c, label: "同伴 · " + c }; }));
      body =
        '<div class="card">' +
          '<div class="card-head">' +
            '<select id="hs-chat-who" style="padding:5px 10px;border:1px solid var(--line-strong);border-radius:6px;background:#fffdf8;font-family:var(--serif);font-weight:700;">' +
              targetList.map(function (t) { return '<option value="' + esc(t.key) + '"' + (t.key === state.chatKey ? " selected" : "") + '>' + esc(t.label) + '</option>'; }).join("") +
            '</select>' +
            '<div style="display:flex;gap:6px;align-items:center;"><span class="tag">' + list.length + ' 条记录</span><button class="btn btn-sm" id="hs-chat-clear" type="button">清空记录</button></div>' +
          '</div>' +
          (PDATA.summaries[state.chatKey] ? '<div style="padding:8px 11px;border-radius:7px;background:var(--paper-3);font-size:12px;color:var(--ink-1);margin-bottom:10px;"><b>过往压缩概要：</b>' + esc(PDATA.summaries[state.chatKey]) + '</div>' : '') +
          '<div class="dir-chat-log" id="hs-chat-log" style="max-height:340px;">' +
            (!list.length
              ? '<div class="empty-box" style="padding:18px;">向「' + esc(state.chatKey.replace(/^同伴:/, "")) + '」说第一句话吧，私聊独立于主线且自动沉淀共鸣概要。</div>'
              : list.map(function (m) {
                  return '<div class="dir-msg ' + (m.role === "user" ? "is-user" : "is-world") + '">' +
                    (m.role === "assistant" ? '<div style="font-size:11px;color:var(--wax);font-weight:700;margin-bottom:2px;">' + esc(state.chatKey.replace(/^同伴:/, "")) + (m.mood ? " · " + esc(m.mood) : "") + '</div>' : '') +
                    esc(m.content).replace(/\n/g, "<br>") + '</div>';
                }).join("")) +
          '</div>' +
          '<form class="input-row" id="hs-chat-form">' +
            '<input id="hs-chat-inp" placeholder="与 ' + esc(state.chatKey.replace(/^同伴:/, "")) + ' 轻声交谈……" ' + (state.busy ? "disabled" : "") + ' />' +
            '<button class="btn btn-wax" type="submit" ' + (state.busy ? "disabled" : "") + '>' + (state.busy ? "回应中…" : "发送") + '</button>' +
          '</form>' +
        '</div>';
    } else if (state.tab === "roundtable") {
      var parts = PDATA.roundtable.participants || [];
      var pKeys = new Set(parts.map(function (p) { return p.key; }));
      var candidates = heroes.map(function (h) { return { key: "h:" + h.name, name: h.name, isComp: false }; })
        .concat(compNames.map(function (c) { return { key: "c:" + c, name: c, isComp: true, desc: (vars.同伴[c] && vars.同伴[c].身份) || "" }; }));
      var rtMsgs = PDATA.roundtable.messages || [];

      body =
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">选择入席成员（2~4 位英灵 / 同伴）</span><span class="tag is-wax">已入席 ' + parts.length + ' / 4</span></div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px;">' +
            candidates.map(function (c) {
              var on = pKeys.has(c.key);
              return '<button class="btn btn-sm ' + (on ? "btn-wax" : "") + '" data-rtpick="' + esc(c.key) + '" type="button">' + (on ? "✓ " : "") + esc(c.name) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="dir-chat-log" id="hs-rt-log" style="max-height:310px;">' +
            (!rtMsgs.length
              ? '<div class="empty-box" style="padding:18px;">勾选 2~4 位成员后抛出一个议题，诸英灵将在圆桌旁展开多轮群聊交锋。</div>'
              : rtMsgs.map(function (m) {
                  if (m.role === "user") return '<div class="dir-msg is-user"><b>冒险者：</b>' + esc(m.text) + '</div>';
                  return (m.turns || []).map(function (t) {
                    return '<div class="dir-msg is-world"><div style="font-size:11.5px;color:var(--wax);font-weight:700;margin-bottom:2px;">' + esc(t.name) + ' · ' + esc(t.mood) + '</div>' + esc(t.text) + '</div>';
                  }).join("");
                }).join("")) +
          '</div>' +
          '<form class="input-row" id="hs-rt-form">' +
            '<input id="hs-rt-inp" placeholder="向圆桌抛出议题（如：关于奥尔德南西境调兵，诸位怎么看？）……" ' + (state.busy ? "disabled" : "") + ' />' +
            '<button class="btn btn-wax" type="submit" ' + (state.busy ? "disabled" : "") + '>' + (state.busy ? "热议中…" : "开议") + '</button>' +
          '</form>' +
        '</div>';
    } else {
      var curH = state.anecdoteHero;
      var bond = getBondOf(curH);
      var tier = bond >= 70 ? "全角度解锁（含秘密与执念）" : bond >= 30 ? "进阶解锁（含故人与遗憾）" : "初阶解锁（日常/心爱/经历）";
      var rec = PDATA.anecdotes[curH] || { list: [] };
      var unlocked = rec.list || [];
      var lockedCount = Math.max(0, MAX_ANECDOTES - unlocked.length);

      body =
        '<div class="card">' +
          '<div class="card-head">' +
            '<select id="hs-anec-who" style="padding:5px 10px;border:1px solid var(--line-strong);border-radius:6px;background:#fffdf8;font-family:var(--serif);font-weight:700;">' +
              heroes.map(function (h) { return '<option value="' + esc(h.name) + '"' + (h.name === curH ? " selected" : "") + '>' + esc(h.name) + '（' + (((PDATA.anecdotes[h.name] && PDATA.anecdotes[h.name].list) || []).length) + '/8）</option>'; }).join("") +
            '</select>' +
            '<button class="btn btn-sm btn-wax" id="hs-anec-gen" type="button" ' + (state.busy ? "disabled" : "") + '>' + (state.busy ? "回溯记忆中…" : "✦ 倾听新回忆 (+2羁绊)") + '</button>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--ink-2);margin-bottom:12px;">当前羁绊 <b>' + bond + '/100</b> · ' + tier + ' · 已收录标题自动注入主线供伏笔回收。</div>' +
          '<div class="grid-2">' +
            unlocked.map(function (a, i) {
              return '<div class="card" style="margin:0;padding:12px 13px;background:var(--paper-1);cursor:pointer;" data-anec-view="' + i + '">' +
                '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px;"><strong style="font-family:var(--serif);color:var(--wax);">『' + esc(a.title) + '』</strong><span class="tag">' + esc(a.angle) + '</span></div>' +
                '<p style="font-size:12px;color:var(--ink-2);line-height:1.6;">' + esc(a.text.slice(0, 72)) + (a.text.length > 72 ? "…" : "") + '</p></div>';
            }).join("") +
            Array.from({ length: lockedCount }).map(function (_, i) {
              return '<div class="empty-box" style="padding:20px 10px;">🔒 未解锁回忆碎片 #' + (unlocked.length + i + 1) + '</div>';
            }).join("") +
          '</div>' +
        '</div>';
    }

    container.innerHTML = tabs + body;

    container.querySelectorAll("[data-hstab]").forEach(function (b) {
      b.addEventListener("click", function () { state.tab = b.getAttribute("data-hstab"); render(container); });
    });

    // 英灵殿卡片详情（觉醒立绘 + 缔结契约 + 直达私聊）
    container.querySelectorAll("[data-hpick]").forEach(function (card) {
      card.addEventListener("click", function () {
        var h = heroes.find(function (x) { return x.id === card.getAttribute("data-hpick"); });
        if (!h || !window.VELLUM) return;
        var hasAw = !!AWAKEN_IDS[h.id], aw = false;
        var m = window.VELLUM.openModal(h.name + " · " + (h.title || ""),
          '<div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap;">' +
            '<img id="hs-det-img" src="' + esc(h.img) + '" style="width:170px;height:170px;border-radius:10px;object-fit:cover;object-position:top;border:2px solid var(--bronze);" />' +
            '<div style="flex:1;min-width:220px;">' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><span class="tag is-wax">' + esc(h.epithet || "") + '</span><span class="tag">羁绊 ' + getBondOf(h.name) + '/100</span></div>' +
              '<p style="font-family:var(--serif);font-size:14px;line-height:1.8;margin-bottom:10px;">' + esc(h.desc || "") + '</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                '<button class="btn btn-sm btn-wax" id="hs-det-bind" type="button">设为当前契约英灵</button>' +
                '<button class="btn btn-sm" id="hs-det-chat" type="button">进入私聊</button>' +
                (hasAw ? '<button class="btn btn-sm" id="hs-det-aw" type="button">切换觉醒立绘</button>' : '') +
              '</div></div></div>');
        if (!m) return;
        m.body.querySelector("#hs-det-bind").addEventListener("click", async function () {
          var st = getStore();
          if (st && st.mutateVariablesSilent) {
            st.mutateVariablesSilent(function (wrap) {
              wrap.stat_data.英灵 = Object.assign({}, wrap.stat_data.英灵 || {}, { 名称: h.name, 状态: "苏醒", 残响之力: Number((wrap.stat_data.英灵 && wrap.stat_data.英灵.残响之力) || 25) });
              return wrap;
            });
          }
          toast("契约已立", "已与「" + h.name + "」缔结残响契约。", "success");
          window.VELLUM.closeModal();
          render(container);
        });
        m.body.querySelector("#hs-det-chat").addEventListener("click", function () {
          window.VELLUM.closeModal();
          state.chatKey = h.name;
          state.tab = "chat";
          render(container);
        });
        var awBtn = m.body.querySelector("#hs-det-aw");
        if (awBtn) awBtn.addEventListener("click", function () {
          aw = !aw;
          m.body.querySelector("#hs-det-img").src = aw ? ("assets/heroes/awaken/" + h.id + ".webp") : h.img;
          awBtn.textContent = aw ? "切回常驻立绘" : "切换觉醒立绘";
        });
      });
    });

    // 私聊交互
    var whoSel = container.querySelector("#hs-chat-who");
    if (whoSel) whoSel.addEventListener("change", function () { state.chatKey = whoSel.value; render(container); });
    var clrBtn = container.querySelector("#hs-chat-clear");
    if (clrBtn) clrBtn.addEventListener("click", function () { delete PDATA.chats[state.chatKey]; delete PDATA.summaries[state.chatKey]; savePersist(); render(container); });
    var chatForm = container.querySelector("#hs-chat-form");
    if (chatForm) chatForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = container.querySelector("#hs-chat-inp");
      if (inp && inp.value.trim()) sendPrivateChat(state.chatKey, inp.value.trim(), container);
    });
    var chatLog = container.querySelector("#hs-chat-log");
    if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;

    // 圆桌交互
    container.querySelectorAll("[data-rtpick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-rtpick");
        var list = PDATA.roundtable.participants || [];
        var idx = list.findIndex(function (x) { return x.key === k; });
        if (idx >= 0) list.splice(idx, 1);
        else if (list.length < 4) {
          var isC = k.indexOf("c:") === 0;
          list.push({ key: k, name: k.slice(2), isComp: isC });
        } else {
          toast("席位已满", "圆桌最多容纳 4 位成员。", "info");
        }
        PDATA.roundtable.participants = list;
        savePersist();
        render(container);
      });
    });
    var rtForm = container.querySelector("#hs-rt-form");
    if (rtForm) rtForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = container.querySelector("#hs-rt-inp");
      if (inp && inp.value.trim()) sendRoundtable(inp.value.trim(), container);
    });
    var rtLog = container.querySelector("#hs-rt-log");
    if (rtLog) rtLog.scrollTop = rtLog.scrollHeight;

    // 逸闻交互
    var anecSel = container.querySelector("#hs-anec-who");
    if (anecSel) anecSel.addEventListener("change", function () { state.anecdoteHero = anecSel.value; render(container); });
    var anecGen = container.querySelector("#hs-anec-gen");
    if (anecGen) anecGen.addEventListener("click", function () { unlockAnecdote(state.anecdoteHero, container); });
    container.querySelectorAll("[data-anec-view]").forEach(function (card) {
      card.addEventListener("click", function () {
        var list = (PDATA.anecdotes[state.anecdoteHero] && PDATA.anecdotes[state.anecdoteHero].list) || [];
        var a = list[Number(card.getAttribute("data-anec-view"))];
        if (a && window.VELLUM) {
          window.VELLUM.openModal("『" + a.title + "』· " + state.anecdoteHero,
            '<div style="margin-bottom:8px;"><span class="tag is-wax">' + esc(a.angle) + '</span></div>' +
            '<p style="font-family:var(--serif);font-size:15px;line-height:1.95;white-space:pre-wrap;">' + esc(a.text) + '</p>');
        }
      });
    });
  }

  window.HERO_SPIRIT = { render: render };
})();
