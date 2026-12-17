/* ============================================================
   伊瑟利亚大陆 · Agent 2：后台世界演化与 NPC 自主行动代理（World Tick Agent）
   ------------------------------------------------------------
   职责：
   - 在每 N 回合或日期推进后，静默在后台调用副 API（不阻塞玩家阅读）；
   - 读取当前日期、地点、世界紧张度、同伴/主要 NPC 与近两轮正文；
   - 自主推演 1~2 条远方势力动态/世界新闻 + 1~2 条 NPC 幕后自主行动 + 1 条暗线伏笔；
   - 记录至 chat.worldTicks，并通过 ISERIA_PROMPT_INJECTORS 以极简远景摘要注入下轮上下文。
   ============================================================ */
window.ST = window.ST || {};
(function (ST) {
  "use strict";

  var WORLD_TICK_SYSTEM = [
    "你是《伊瑟利亚大陆》的「后台世界演化代理（World Tick Agent）」。",
    "你的任务：基于当前日期、世界紧张度、主角所在地点与在场/远方人物，静默推演大陆其他角落正在发生的合理演变，让世界像真实生态一样自主运转。",
    "严格约束：",
    "1. 只输出一个合法 JSON 对象，禁止任何解释、Markdown 代码块或多余文字：",
    "{",
    '  "date": "当前圣光历日期",',
    '  "worldNews": [{ "region": "势力或地区名", "headline": "15字内标题", "detail": "一句话远景动态（≤45字）" }],',
    '  "npcMoves": [{ "name": "主要NPC或同伴名", "location": "所在处", "action": "幕后自主行动与意图（≤45字）" }],',
    '  "foreshadow": "一条可自然汇入后续剧情的远景暗线征兆（≤50字）"',
    "}",
    "2. 远景动态不得强行改写主角当前场景的既定事实，仅作为世界背景暗涌与未来契机。",
    "3. 若当前地点位于小世界，伊瑟利亚大陆动态必须明确标注为「远景/异界遥闻」。",
    "4. worldNews 1~2 条，npcMoves 1~2 条，简洁克制，严禁古风腔与现代梗。"
  ].join("\n");

  function buildDigestForPrompt(chat) {
    var ticks = (chat && Array.isArray(chat.worldTicks)) ? chat.worldTicks : [];
    if (!ticks.length) return "";
    var latest = ticks[ticks.length - 1];
    if (!latest) return "";
    var lines = ["【世界演化远景与暗线（World Tick Agent 幕后推演 · 仅作远景传闻或后续契机，勿强行打断当前场景）】"];
    (latest.worldNews || []).forEach(function (n) {
      if (n && n.headline) lines.push("- [" + (n.region || "大陆") + "] " + n.headline + "：" + (n.detail || ""));
    });
    (latest.npcMoves || []).forEach(function (m) {
      if (m && m.name) lines.push("- 幕后动向·" + m.name + "(" + (m.location || "未知") + ")：" + (m.action || ""));
    });
    if (latest.foreshadow) lines.push("- 暗线征兆：" + latest.foreshadow);
    return lines.join("\n").slice(0, 480);
  }

  function parseTickJson(raw) {
    var s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    var m = s.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      var obj = JSON.parse(m[0]);
      if (!obj || typeof obj !== "object") return null;
      return {
        date: String(obj.date || ""),
        worldNews: Array.isArray(obj.worldNews) ? obj.worldNews.slice(0, 2) : [],
        npcMoves: Array.isArray(obj.npcMoves) ? obj.npcMoves.slice(0, 2) : [],
        foreshadow: String(obj.foreshadow || ""),
        createdAt: Date.now()
      };
    } catch (e) {
      return null;
    }
  }

  var tickBusy = false;

  async function runWorldTick(chat, apiSettings, force) {
    if (tickBusy) return { ok: false, reason: "世界演化代理正在推演中" };
    if (!chat) return { ok: false, reason: "暂无活跃旅途" };
    if (!apiSettings || (!apiSettings.apiKey && !(apiSettings.secondary && apiSettings.secondary.enabled && apiSettings.secondary.apiKey))) {
      return { ok: false, reason: "尚未配置主/副 API 密钥" };
    }

    tickBusy = true;
    try {
      var vars = chat.variables || {};
      var wd = vars.世界 || {};
      var flags = vars.$flags || {};
      var ten = flags.紧张度 || { 当前值: 35, 等级: "暗流期" };
      var npcs = Object.keys(vars.主要NPC || {}).slice(0, 8).map(function (k) {
        var v = vars.主要NPC[k] || {};
        return k + "(" + (v.地点 || v.位置 || v.状态 || "未知") + ")";
      });
      var allies = Object.keys(vars.同伴 || {}).slice(0, 6);
      var recentMsgs = (chat.messages || []).slice(-4).map(function (m) {
        var txt = String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").slice(0, 260);
        return (m.role === "user" ? "旅人：" : "叙事：") + txt;
      }).join("\n");
      var prevTicks = (chat.worldTicks || []).slice(-2).map(function (t) {
        return (t.worldNews || []).map(function (n) { return n.headline; }).join(" / ");
      }).filter(Boolean).join("；");

      var userPrompt = [
        "当前日期：" + (wd.日期 || "圣光历1497年"),
        "当前地点：" + (wd.当前地点 || wd.当前位置 || "未定区域"),
        "世界紧张度：" + (ten.当前值 != null ? ten.当前值 : 35) + "/100（" + (ten.等级 || "暗流期") + "）",
        "同伴：" + (allies.length ? allies.join("、") : "无"),
        "主要NPC：" + (npcs.length ? npcs.join("、") : "暂无"),
        prevTicks ? ("近期已播报新闻（勿重复）：" + prevTicks) : "",
        "最近剧情摘录：\n" + (recentMsgs || "（刚开启旅途）")
      ].filter(Boolean).join("\n");

      var router = ST.createApiRouter(apiSettings);
      var raw = "", used = "secondary";
      await ST.sendStream(router, {
        task: "world_tick",
        messages: [
          { role: "system", content: WORLD_TICK_SYSTEM },
          { role: "user", content: userPrompt }
        ],
        sampling: { temperature: 0.65, max_tokens: 900 },
        onTarget: function (t) { used = t; },
        onChunk: function (d) { raw += d; }
      });

      var parsed = parseTickJson(raw);
      if (!parsed) return { ok: false, reason: "世界演化返回格式无法解析" };

      parsed.turn = (chat.messages || []).filter(function (m) { return m.role === "assistant"; }).length;
      parsed.apiUsed = used;
      if (!parsed.date) parsed.date = wd.日期 || "";

      if (typeof ST.pushAgentLog === "function") {
        var hl = (parsed.worldNews || []).map(function (n) { return n.headline; }).join(" / ");
        ST.pushAgentLog("worldTick", (force ? "[手动] " : "[自动] ") + (hl || parsed.foreshadow || "完成一次世界推演") + " (" + used + ")", parsed.turn);
      }
      return { ok: true, tick: parsed };
    } catch (e) {
      return { ok: false, reason: String((e && e.message) || e) };
    } finally {
      tickBusy = false;
    }
  }

  /* 将最新一条世界演化远景自动注入到下一回合提示词 */
  window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
  window.ISERIA_PROMPT_INJECTORS.push(function (chat) {
    var st = ST.store;
    var ag = st && st.state && st.state.settings && st.state.settings.agent;
    if (!ag || !ag.worldTickEnabled) return "";
    return buildDigestForPrompt(chat);
  });

  ST.worldTickAgent = {
    run: runWorldTick,
    buildDigest: buildDigestForPrompt,
    isBusy: function () { return tickBusy; }
  };
})(window.ST);
