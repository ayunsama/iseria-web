/* ============================================================
   伊瑟利亚大陆 · 1:1 移植「剧情规划大师 + 总结助手 + 古典音乐盒」
   1. 剧情规划大师：三档节奏 + 1~100命运骰 + 波尔蒂36原型双抽 + 起承转合底稿 + 节拍校准 + NPC动向
   2. 总结助手：指针分批增量 <Memory>（主线/支线/未解决问题）+ 百楼历史大总结 + 主线自动前置注入
   3. 古典音乐盒：直链 / 本地音频(<=8MB) / 网易云 Meting 双镜像解析 + 场景/战斗双通道自动切歌
   ============================================================ */
(function () {
  "use strict";

  var LS_PLAN = "iseria.plotPlanner.v1";
  var LS_SUM = "iseria.summaryHelper.v1";
  var LS_BGM = "iseria.musicBox.v1";

  var POLTI_36 = [
    "祈求庇护", "营救行动", "复仇雪恨", "家族夙怨", "逃亡追捕", "突降灾祸",
    "沦为猎物", "揭竿反叛", "孤注一掷", "劫掠绑架", "破解谜团", "夺取信物",
    "手足相争", "情敌暗战", "背信弃义", "疯狂执念", "致命疏忽", "无心之罪",
    "误伤故人", "为道牺牲", "为亲舍身", "孤勇赴死", "权责两难", "悬殊对抗",
    "禁忌盟约", "越界之爱", "发现秘密", "受阻之途", "宿敌共行", "野心膨胀",
    "逆神之战", "误解猜忌", "冤案平反", "失而复得", "重逢旧友", "痛失所爱"
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function loadJSON(k, def) {
    try { var r = localStorage.getItem(k); if (r) return JSON.parse(r); } catch (e) {}
    return def;
  }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function getStore() { return window.ST && window.ST.store; }
  function toast(t, m, ty) { if (window.VELLUM) window.VELLUM.toast(t, m, ty); }

  var planData = loadJSON(LS_PLAN, {
    pace: "balanced",
    fateRoll: 52,
    archetypes: ["破解谜团", "悬殊对抗"],
    draft: "",
    advance: "",
    beat: null,
    npcPlan: "",
    injectEnabled: true
  });

  var sumData = loadJSON(LS_SUM, {
    pointer: 0,
    batchSize: 20,
    blocks: [],
    bigSummaries: [],
    unresolved: [],
    injectEnabled: true
  });

  var bgmData = loadJSON(LS_BGM, {
    tracks: [],      // [{ id, title, source: 'url'|'file'|'netease', url, neteaseId }]
    rules: [],       // [{ name, keywords, trackTitle }]
    autoSwitch: true,
    volume: 0.45,
    currentId: ""
  });

  var busy = false;
  var audioEl = null;
  var isPlaying = false;
  var lastSwitchAt = 0;

  async function callLLM(messages) {
    var st = getStore();
    var settings = st && st.state && st.state.settings;
    if (!settings || !settings.api || !String(settings.api.apiKey || "").trim()) return null;
    var router = window.ST.createApiRouter(settings.api);
    var out = "";
    await window.ST.sendStream(router, {
      task: "story",
      messages: messages,
      onChunk: function (d) { out += d; }
    });
    return out.trim();
  }

  /* ---------------- 主线 Prompt 自动注入钩子（剧情规划 + 总结助手） ---------------- */
  window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
  window.ISERIA_PROMPT_INJECTORS.push(function () {
    var out = [];
    if (sumData.injectEnabled && (sumData.bigSummaries.length || sumData.blocks.length || sumData.unresolved.length)) {
      var parts = [];
      if (sumData.bigSummaries.length) parts.push("【历史总纲】\n" + sumData.bigSummaries[sumData.bigSummaries.length - 1].text);
      if (sumData.blocks.length) {
        parts.push("【近期进展】\n" + sumData.blocks.slice(-3).map(function (b) { return "[第" + b.from + "~" + b.to + "楼] " + b.text; }).join("\n"));
      }
      if (sumData.unresolved.length) parts.push("【未解决问题与伏笔】\n" + sumData.unresolved.map(function (u) { return "- " + u; }).join("\n"));
      out.push("【伊瑟利亚总结】（防遗忘记忆注入，严禁在正文中直接提及此块）\n" + parts.join("\n\n"));
    }
    if (planData.injectEnabled && (planData.draft || planData.advance)) {
      var pTxt = "【剧情规划大师】（仅供导演与世界暗线参考，严禁剧透或强迫主角选择）\n";
      if (planData.draft) pTxt += planData.draft.slice(0, 520) + "\n";
      if (planData.advance) pTxt += "近期世界动向指向：" + planData.advance;
      out.push(pTxt.trim());
    }
    return out.join("\n\n");
  });

  /* ---------------- 1. 剧情规划大师 ---------------- */
  function rollFateAndArchetypes() {
    planData.fateRoll = 1 + Math.floor(Math.random() * 100);
    var a1 = POLTI_36[Math.floor(Math.random() * POLTI_36.length)];
    var a2 = POLTI_36[Math.floor(Math.random() * POLTI_36.length)];
    while (a2 === a1) a2 = POLTI_36[Math.floor(Math.random() * POLTI_36.length)];
    planData.archetypes = [a1, a2];
    saveJSON(LS_PLAN, planData);
  }

  async function runPlanAction(kind, container) {
    if (busy) return;
    busy = true;
    renderPlanner(container);
    var st = getStore(), ch = st && st.activeChat();
    var msgs = (ch && ch.messages) || [];
    var vars = (ch && ch.variables) || {};
    var recent = msgs.slice(-8).map(function (m, i) {
      return "[" + (m.role === "user" ? "旅人" : "正文") + "] " + String((m.parsed && m.parsed.maintext) || m.content || "").slice(0, 280);
    }).join("\n");

    try {
      if (kind === "draft") {
        rollFateAndArchetypes();
        var fateDesc = planData.fateRoll <= 30 ? "下坠/危机" : planData.fateRoll <= 70 ? "平稳暗流" : "机遇/转机";
        var paceDesc = planData.pace === "daily" ? "日常微光向" : planData.pace === "conflict" ? "强冲突戏剧张力" : "中规中矩王道平衡";
        var raw = await callLLM([
          {
            role: "system",
            content: "你是《伊瑟利亚大陆》剧情规划大师。请根据近期剧情、节奏(" + paceDesc + ")、命运骰(" + planData.fateRoll + "·" + fateDesc +
              ")与波尔蒂原型(" + planData.archetypes.join(" + ") + ")，生成 600~900 字的【可能性底稿】。" +
              "\n硬禁令：不预设主角选择与收获，主体必须为世界/NPC/势力，禁止模糊套话。" +
              "\n格式：# 剧情底稿：{点题}，下分 ## 起 / ## 承 / ## 转 / ## 合（每幕含「- 舞台：」与「- 可能发生：」）。"
          },
          { role: "user", content: "当前地点：" + ((vars.世界 && vars.世界.当前地点) || "未知") + "\n未解决伏笔：" + (sumData.unresolved.join("；") || "无") + "\n近期剧情：\n" + (recent || "刚启程") }
        ]);
        planData.draft = raw || ("# 剧情底稿：" + planData.archetypes.join("与") + "（离线模板）\n## 起\n- 舞台：当前所在区域\n- 可能发生：外部势力异动浮出水面（配置 API Key 后可基于实时剧情生成完整起承转合底稿）。");
        toast("可能性底稿已生成", "命运骰 " + planData.fateRoll + " · 原型：" + planData.archetypes.join(" + "), "success");
      } else if (kind === "advance") {
        var rawAdv = await callLLM([
          { role: "system", content: "基于现有伏笔与大纲，输出一行不超过 50 字的下一幕世界主动推进指向（格式：谁·做什么·导致什么），不替主角做决定。" },
          { role: "user", content: "底稿：" + planData.draft.slice(0, 500) + "\n伏笔：" + sumData.unresolved.join("；") + "\n近期：\n" + recent }
        ]);
        planData.advance = (rawAdv || "边境巡逻队在驿道南口设卡盘查，商队头领暗中藏匿封魔木匣，引来旅馆众人的警觉。").slice(0, 60);
        toast("主动推进已更新", planData.advance, "success");
      } else if (kind === "beat") {
        var rawBeat = await callLLM([
          { role: "system", content: "检测当前剧情节拍，仅返回纯 JSON：{ \"stage\": \"起/承/转/合\", \"sequence\": 1, \"currentGoal\": \"当前阶段核心目标\", \"nextMove\": \"下一步动向\", \"activeConflicts\": [\"冲突1\"] }" },
          { role: "user", content: "底稿：" + planData.draft.slice(0, 500) + "\n近期：\n" + recent }
        ]);
        var parsed = null;
        if (rawBeat) {
          var m = rawBeat.match(/\{[\s\S]*\}/);
          if (m) try { parsed = JSON.parse(m[0]); } catch (e) {}
        }
        planData.beat = parsed || { stage: "起", sequence: 1, currentGoal: "确立初始伏笔与在场势力张力", nextMove: "推动第一轮外部事件触发", activeConflicts: ["暗流初起"] };
        if (st && st.mutateVariablesSilent) {
          st.mutateVariablesSilent(function (wrap) {
            wrap.stat_data.$flags = wrap.stat_data.$flags || {};
            wrap.stat_data.$flags.剧情节拍 = {
              阶段: planData.beat.stage,
              序列: planData.beat.sequence,
              当前目标: planData.beat.currentGoal,
              下一步: planData.beat.nextMove,
              进行中冲突: planData.beat.activeConflicts || [],
              更新时间: new Date().toLocaleTimeString()
            };
            return wrap;
          });
        }
        toast("节拍已校准", "当前阶段：" + planData.beat.stage + " · 序列 " + planData.beat.sequence, "success");
      } else if (kind === "npc") {
        var npcs = Object.assign({}, vars.同伴 || {}, vars.主要NPC || {});
        var names = Object.keys(npcs).filter(function (k) { return k && k.charAt(0) !== "_"; });
        var rawNpc = await callLLM([
          { role: "system", content: "逐人推演在场 NPC/同伴的内心想法与下一步行动，严格按 <NPC:名>\\n想法:...\\n行为:...\\n可能行动:...\\n</NPC> 格式输出。" },
          { role: "user", content: "人物列表：" + (names.join("、") || "在场旅馆人物") + "\n近期剧情：\n" + recent }
        ]);
        planData.npcPlan = rawNpc || "<NPC:在场关键人物>\n想法: 观望局势与旅人动向。\n行为: 表面保持克制，暗中留意商队与官军风声。\n可能行动: 若旅人主动搭话则试探其立场。\n</NPC>";
        toast("NPC 动向推演完成", "已更新在场角色心理与动向。", "success");
      }
      saveJSON(LS_PLAN, planData);
    } catch (e) {
      toast("规划推演失败", String((e && e.message) || e), "danger");
    } finally {
      busy = false;
      renderPlanner(container);
    }
  }

  function renderPlanner(container) {
    var fateLabel = planData.fateRoll <= 30 ? "下坠/危机" : planData.fateRoll <= 70 ? "平稳暗流" : "机遇/转机";
    container.innerHTML =
      '<div class="director-banner"><div><h2>🧭 剧情规划大师（原卡 1:1 移植）</h2><p>三档节奏 · 命运骰 1~100 · 波尔蒂 36 原型双抽 · 节拍指针写入 $flags.剧情节拍</p></div>' +
        '<label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;"><input type="checkbox" id="pl-inj" ' + (planData.injectEnabled ? "checked" : "") + ' /> 自动注入主线</label></div>' +
      '<div class="card">' +
        '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px;">' +
          '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            '<span style="font-size:12px;font-weight:700;">节奏：</span>' +
            [["daily", "日常向"], ["balanced", "中规中矩"], ["conflict", "强冲突"]].map(function (x) {
              return '<button class="btn btn-sm ' + (planData.pace === x[0] ? "btn-wax" : "") + '" data-pace="' + x[0] + '" type="button">' + x[1] + '</button>';
            }).join("") +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<span class="tag is-wax">命运骰 ' + planData.fateRoll + '（' + fateLabel + '）</span>' +
            '<span class="tag is-navy">' + esc((planData.archetypes || []).join(" + ")) + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm btn-wax" data-pact="draft" type="button" ' + (busy ? "disabled" : "") + '>✦ 生成起承转合底稿</button>' +
          '<button class="btn btn-sm" data-pact="advance" type="button" ' + (busy ? "disabled" : "") + '>单行主动推进</button>' +
          '<button class="btn btn-sm" data-pact="beat" type="button" ' + (busy ? "disabled" : "") + '>校准剧情节拍</button>' +
          '<button class="btn btn-sm" data-pact="npc" type="button" ' + (busy ? "disabled" : "") + '>NPC 动向推演</button>' +
        '</div>' +
      '</div>' +
      (planData.beat ? '<div class="card" style="padding:11px 14px;"><span class="tag is-wax">当前节拍：' + esc(planData.beat.stage) + ' · 序列 ' + esc(planData.beat.sequence) + '</span> <b style="margin-left:6px;">' + esc(planData.beat.currentGoal) + '</b><div style="font-size:12px;color:var(--ink-2);margin-top:4px;">下一步：' + esc(planData.beat.nextMove) + '</div></div>' : '') +
      (planData.advance ? '<div class="card" style="padding:10px 14px;background:#fffaf0;"><strong style="color:var(--wax);font-size:12.5px;">最新世界主动推进：</strong>' + esc(planData.advance) + '</div>' : '') +
      '<div class="card"><div class="card-head"><span class="card-title">可能性底稿（可手改并实时保存）</span><button class="btn btn-sm" id="pl-save-draft" type="button">保存底稿</button></div>' +
        '<textarea id="pl-draft-txt" rows="9" style="width:100%;padding:9px;border:1px solid var(--line-strong);border-radius:7px;background:#fffdf8;font-family:var(--serif);line-height:1.75;">' + esc(planData.draft) + '</textarea></div>' +
      (planData.npcPlan ? '<div class="card"><div class="card-head"><span class="card-title">在场 NPC 动向推演</span></div><pre style="white-space:pre-wrap;font-family:var(--serif);font-size:13px;line-height:1.7;">' + esc(planData.npcPlan) + '</pre></div>' : '');

    container.querySelector("#pl-inj").addEventListener("change", function (e) { planData.injectEnabled = e.target.checked; saveJSON(LS_PLAN, planData); });
    container.querySelectorAll("[data-pace]").forEach(function (b) { b.addEventListener("click", function () { planData.pace = b.getAttribute("data-pace"); saveJSON(LS_PLAN, planData); renderPlanner(container); }); });
    container.querySelectorAll("[data-pact]").forEach(function (b) { b.addEventListener("click", function () { runPlanAction(b.getAttribute("data-pact"), container); }); });
    container.querySelector("#pl-save-draft").addEventListener("click", function () {
      planData.draft = container.querySelector("#pl-draft-txt").value;
      saveJSON(LS_PLAN, planData);
      toast("底稿已保存", "下一回合将自动注入压缩版大纲。", "success");
    });
  }

  /* ---------------- 2. 总结助手（双轨增量 + 历史大总结） ---------------- */
  async function runSummaryBatch(isBig, container) {
    if (busy) return;
    var st = getStore(), ch = st && st.activeChat();
    var msgs = (ch && ch.messages) || [];
    if (!isBig && msgs.length <= sumData.pointer) {
      toast("已是最新", "当前所有楼层（共 " + msgs.length + " 楼）均已纳入总结指针。", "info");
      return;
    }
    busy = true;
    renderSummary(container);
    try {
      if (!isBig) {
        var fromIdx = sumData.pointer;
        var toIdx = Math.min(msgs.length, fromIdx + (Number(sumData.batchSize) || 20));
        var slice = msgs.slice(fromIdx, toIdx).map(function (m, i) {
          return "[第" + (fromIdx + i + 1) + "楼·" + (m.role === "user" ? "旅人" : "正文") + "] " +
            String((m.parsed && m.parsed.maintext) || m.content || "").slice(0, 420);
        }).join("\n");
        var raw = await callLLM([
          {
            role: "system",
            content: "你是《伊瑟利亚大陆》客观记录总结助手。严禁心理揣测与空泛概括，严格按因果闭环与时空聚合输出：\n" +
              "<Memory>\n【主线总结】\nYYYY年MM月DD日 [地点] 关键事件\n【支线总结：人物名】\n...\n【未解决问题】\n- 待解伏笔1\n</Memory>"
          },
          { role: "user", content: slice }
        ]);
        var body = raw || ("<Memory>\n【主线总结】\n第 " + (fromIdx + 1) + "~" + toIdx + " 楼旅途记录（未填 API Key 离线占位）。\n【未解决问题】\n- 边境暗流与后续主线伏笔\n</Memory>");
        var clean = body.replace(/<\/?Memory>/gi, "").trim();
        sumData.blocks.push({ from: fromIdx + 1, to: toIdx, text: clean, at: Date.now() });
        sumData.pointer = toIdx;
        // 提取【未解决问题】去重合并
        var um = clean.match(/【未解决问题】([\s\S]*?)(?=【|$)/);
        if (um) {
          um[1].split(/\r?\n/).forEach(function (ln) {
            var item = ln.replace(/^[-*•\d.)、\s]+/, "").trim();
            if (item && sumData.unresolved.indexOf(item) < 0) sumData.unresolved.push(item);
          });
        }
        toast("增量总结完成", "已总结第 " + (fromIdx + 1) + "~" + toIdx + " 楼并推进指针。", "success");
      } else {
        if (!sumData.blocks.length) { toast("无需合并", "当前尚无待合并的增量总结块。", "info"); busy = false; renderSummary(container); return; }
        var mergedInput = (sumData.bigSummaries.length ? ("既有总纲：\n" + sumData.bigSummaries[sumData.bigSummaries.length - 1].text + "\n\n") : "") +
          sumData.blocks.map(function (b) { return "[第" + b.from + "~" + b.to + "楼]\n" + b.text; }).join("\n\n");
        var rawBig = await callLLM([
          { role: "system", content: "将以下所有增量总结压缩合并为一份精炼编年总纲（保留全员因果、获得的重要物品/盟约与未解悬念，≤600字）。" },
          { role: "user", content: mergedInput }
        ]);
        sumData.bigSummaries.push({ text: rawBig || ("合并总纲（覆盖至第 " + sumData.pointer + " 楼）：" + mergedInput.slice(0, 320)), to: sumData.pointer, at: Date.now() });
        sumData.blocks = [];
        toast("历史总纲已合成", "增量块已归档压缩，大幅节省后续上下文 Token！", "success");
      }
      saveJSON(LS_SUM, sumData);
    } catch (e) {
      toast("总结失败", String((e && e.message) || e), "danger");
    } finally {
      busy = false;
      renderSummary(container);
    }
  }

  function renderSummary(container) {
    var st = getStore(), ch = st && st.activeChat();
    var total = (ch && ch.messages && ch.messages.length) || 0;
    container.innerHTML =
      '<div class="director-banner"><div><h2>📜 总结助手 · 长期防遗忘记忆（原卡 1:1 移植）</h2><p>已总结指针：第 ' + sumData.pointer + ' / ' + total + ' 楼 · 增量块 ' + sumData.blocks.length + ' 卷 · 总纲 ' + sumData.bigSummaries.length + ' 篇</p></div>' +
        '<label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;"><input type="checkbox" id="sm-inj" ' + (sumData.injectEnabled ? "checked" : "") + ' /> 前置注入主线</label></div>' +
      '<div class="card" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<button class="btn btn-sm btn-wax" id="sm-run-batch" type="button" ' + (busy ? "disabled" : "") + '>✦ 增量总结下一批（≤20楼）</button>' +
        '<button class="btn btn-sm btn-dark" id="sm-run-big" type="button" ' + (busy ? "disabled" : "") + '>合成历史大总结总纲</button>' +
        '<button class="btn btn-sm" id="sm-reset-ptr" type="button">重置指针归零</button>' +
      '</div>' +
      (sumData.unresolved.length
        ? '<div class="card"><div class="card-head"><span class="card-title">待回收伏笔与未解决问题</span><span class="tag is-wax">' + sumData.unresolved.length + ' 项</span></div>' +
            sumData.unresolved.map(function (u, i) {
              return '<div class="bag-edit-row"><span>• ' + esc(u) + '</span><button class="micro-btn" data-sm-delu="' + i + '" type="button">标记已解决</button></div>';
            }).join("") + '</div>'
        : '') +
      (sumData.bigSummaries.length
        ? '<div class="card"><div class="card-head"><span class="card-title">最新历史大总结总纲</span><span class="tag is-forest">至第 ' + sumData.bigSummaries[sumData.bigSummaries.length - 1].to + ' 楼</span></div>' +
            '<pre style="white-space:pre-wrap;font-family:var(--serif);font-size:13.5px;line-height:1.8;">' + esc(sumData.bigSummaries[sumData.bigSummaries.length - 1].text) + '</pre></div>'
        : '') +
      '<div class="card"><div class="card-head"><span class="card-title">增量总结卷宗</span></div>' +
        (!sumData.blocks.length
          ? '<div class="empty-box" style="padding:14px;">尚无增量卷宗。点击上方「增量总结下一批」即可生成 &lt;Memory&gt; 客观总结。</div>'
          : sumData.blocks.slice().reverse().map(function (b) {
              return '<div class="card" style="background:var(--paper-1);padding:11px 13px;"><div style="font-size:11.5px;color:var(--wax);font-weight:700;margin-bottom:4px;">第 ' + b.from + ' ~ ' + b.to + ' 楼</div>' +
                '<pre style="white-space:pre-wrap;font-family:var(--serif);font-size:13px;line-height:1.75;">' + esc(b.text) + '</pre></div>';
            }).join("")) +
      '</div>';

    container.querySelector("#sm-inj").addEventListener("change", function (e) { sumData.injectEnabled = e.target.checked; saveJSON(LS_SUM, sumData); });
    container.querySelector("#sm-run-batch").addEventListener("click", function () { runSummaryBatch(false, container); });
    container.querySelector("#sm-run-big").addEventListener("click", function () { runSummaryBatch(true, container); });
    container.querySelector("#sm-reset-ptr").addEventListener("click", function () { sumData.pointer = 0; saveJSON(LS_SUM, sumData); renderSummary(container); toast("已重置", "总结指针已归零。", "info"); });
    container.querySelectorAll("[data-sm-delu]").forEach(function (b) {
      b.addEventListener("click", function () { sumData.unresolved.splice(Number(b.getAttribute("data-sm-delu")), 1); saveJSON(LS_SUM, sumData); renderSummary(container); });
    });
  }

  /* ---------------- 3. 古典音乐盒（直链 / 本地音频 / 网易云双镜像 / 双通道自动切歌） ---------------- */
  function ensureAudio() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.loop = true;
      audioEl.volume = bgmData.volume != null ? bgmData.volume : 0.45;
      audioEl.addEventListener("play", function () { isPlaying = true; syncMusicButton(); });
      audioEl.addEventListener("pause", function () { isPlaying = false; syncMusicButton(); });
    }
    return audioEl;
  }

  async function resolveNeteaseUrl(songId) {
    var mirrors = [
      "https://api.i-meto.com/meting/api?server=netease&type=song&id=" + songId,
      "https://meting.qjqq.cn/api?server=netease&type=song&id=" + songId
    ];
    for (var i = 0; i < mirrors.length; i++) {
      try {
        var r = await fetch(mirrors[i]);
        if (!r.ok) continue;
        var arr = await r.json();
        var item = Array.isArray(arr) ? arr[0] : arr;
        if (item && item.url) return { url: item.url, title: item.name || ("网易云 #" + songId) };
      } catch (e) {}
    }
    return null;
  }

  async function playTrackById(id) {
    var t = bgmData.tracks.find(function (x) { return x.id === id; });
    if (!t) return;
    var a = ensureAudio();
    var src = t.url;
    if (t.source === "netease" && t.neteaseId && !src) {
      var res = await resolveNeteaseUrl(t.neteaseId);
      if (res && res.url) src = res.url;
    }
    if (!src) { toast("无法播放", "未解析到有效音频地址。", "danger"); return; }
    bgmData.currentId = t.id;
    saveJSON(LS_BGM, bgmData);
    a.src = src;
    try { await a.play(); } catch (e) { toast("浏览器拦截自动播放", "请点击音乐盒内的播放按钮手动开启声音。", "info"); }
    syncMusicButton();
  }

  function checkAutoSwitch(chat) {
    if (!bgmData.autoSwitch || !bgmData.rules.length || !bgmData.tracks.length || !chat) return;
    if (Date.now() - lastSwitchAt < 5000) return;
    var vars = chat.variables || {};
    var wd = vars.世界 || {};
    var haystack = [wd.当前位置, wd.当前地点, wd.时间, wd.天气].filter(Boolean).join(" ") + " " +
      (chat.messages || []).slice(-6).map(function (m) { return String(m.content || "").slice(0, 300); }).join(" ");
    for (var i = 0; i < bgmData.rules.length; i++) {
      var rule = bgmData.rules[i];
      var kws = String(rule.keywords || "").split(/[,，、\s]+/).filter(Boolean);
      if (kws.some(function (k) { return haystack.indexOf(k) >= 0; })) {
        var target = bgmData.tracks.find(function (t) { return t.title === rule.trackTitle; });
        if (target && target.id !== bgmData.currentId) {
          lastSwitchAt = Date.now();
          playTrackById(target.id);
        }
        break;
      }
    }
  }

  function syncMusicButton() {
    var btn = document.getElementById("btn-open-music");
    if (!btn) return;
    var cur = bgmData.tracks.find(function (x) { return x.id === bgmData.currentId; });
    btn.textContent = isPlaying && cur ? ("♪ " + cur.title.slice(0, 8)) : "♪ 音乐盒";
  }

  function openMusicBoxModal() {
    if (!window.VELLUM) return;
    var cur = bgmData.tracks.find(function (x) { return x.id === bgmData.currentId; });
    var html =
      '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '<div><strong style="font-family:var(--serif);font-size:15px;">当前曲目：' + esc(cur ? cur.title : "未播放") + '</strong>' +
          '<div style="font-size:12px;color:var(--ink-2);">支持音频直链、本地文件（≤8MB）及网易云单曲链接双镜像自动解析</div></div>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<input id="bgm-vol" type="range" min="0" max="1" step="0.05" value="' + (bgmData.volume != null ? bgmData.volume : 0.45) + '" style="width:90px;" />' +
          '<button class="btn btn-sm btn-wax" id="bgm-toggle-play" type="button">' + (isPlaying ? "暂停" : "播放") + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><span class="card-title">添加曲目（直链 / 网易云 / 本地音频）</span></div>' +
        '<form id="bgm-add-form" class="grid-3" style="align-items:end;margin-bottom:10px;">' +
          '<div class="field"><label>曲名（留空自动取名）</label><input name="title" placeholder="如：酒馆炉火" /></div>' +
          '<div class="field" style="grid-column:2/4;"><label>音频直链 或 网易云单曲链接</label><input name="url" placeholder="https://music.163.com/#/song?id=... 或 .mp3/.ogg 直链" /></div>' +
          '<div class="field"><label>或上传本地音频 (≤8MB)</label><input type="file" id="bgm-file" accept="audio/*" /></div>' +
          '<div style="grid-column:2/4;text-align:right;"><button class="btn btn-wax" type="submit">+ 加入曲库</button></div>' +
        '</form>' +
        (!bgmData.tracks.length ? '<div class="empty-box" style="padding:12px;">曲库为空，添加你的第一首西幻 BGM 吧。</div>'
          : bgmData.tracks.map(function (t) {
              return '<div class="bag-edit-row"><div><strong>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.source) + '</span></div>' +
                '<div style="display:flex;gap:6px;"><button class="btn btn-sm ' + (t.id === bgmData.currentId ? "btn-wax" : "") + '" data-bgmp="' + esc(t.id) + '" type="button">播放</button>' +
                '<button class="btn btn-sm" data-bgmd="' + esc(t.id) + '" type="button" style="color:var(--wax);">删</button></div></div>';
            }).join("")) +
      '</div>' +
      '<div class="card"><div class="card-head"><span class="card-title">场景 / 战斗自动切歌规则</span>' +
        '<label style="font-size:12px;display:flex;align-items:center;gap:5px;"><input type="checkbox" id="bgm-auto" ' + (bgmData.autoSwitch ? "checked" : "") + ' /> 启用双通道自动切歌</label></div>' +
        '<form id="bgm-rule-form" class="grid-3" style="align-items:end;margin-bottom:10px;">' +
          '<div class="field"><label>场景/战斗关键词（逗号分隔）</label><input name="kw" required placeholder="战斗轮,交锋,魔潮" /></div>' +
          '<div class="field"><label>匹配后切换曲目</label><select name="track">' + (bgmData.tracks.length ? bgmData.tracks.map(function (t) { return '<option>' + esc(t.title) + '</option>'; }).join("") : '<option value="">请先添加曲目</option>') + '</select></div>' +
          '<button class="btn btn-sm btn-wax" type="submit">+ 添加规则</button>' +
        '</form>' +
        bgmData.rules.map(function (r, idx) {
          return '<div class="bag-edit-row"><span>关键词：<b>' + esc(r.keywords) + '</b> → 播放 <b>' + esc(r.trackTitle) + '</b></span>' +
            '<button class="micro-btn" data-bgmrdel="' + idx + '" type="button">删</button></div>';
        }).join("") +
      '</div>';

    var m = window.VELLUM.openModal("♪ 古典音乐盒（原卡 1:1 移植）", html);
    if (!m) return;
    m.body.querySelector("#bgm-vol").addEventListener("input", function (e) {
      bgmData.volume = Number(e.target.value);
      if (audioEl) audioEl.volume = bgmData.volume;
      saveJSON(LS_BGM, bgmData);
    });
    m.body.querySelector("#bgm-toggle-play").addEventListener("click", function () {
      var a = ensureAudio();
      if (isPlaying) a.pause();
      else if (bgmData.currentId) playTrackById(bgmData.currentId);
      else if (bgmData.tracks[0]) playTrackById(bgmData.tracks[0].id);
      openMusicBoxModal();
    });
    m.body.querySelector("#bgm-file").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) { toast("文件过大", "本地音频请控制在 8MB 以内。", "danger"); return; }
      var fr = new FileReader();
      fr.onload = function () {
        bgmData.tracks.push({ id: "t_" + Date.now(), title: file.name.replace(/\.[^.]+$/, ""), source: "file", url: fr.result });
        saveJSON(LS_BGM, bgmData);
        toast("已导入本地音频", file.name, "success");
        openMusicBoxModal();
      };
      fr.readAsDataURL(file);
    });
    m.body.querySelector("#bgm-add-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var title = String(fd.get("title") || "").trim();
      var rawUrl = String(fd.get("url") || "").trim();
      if (!rawUrl) return;
      var nm = rawUrl.match(/music\.163\.com\/(?:#\/)?song\?id=(\d+)/);
      if (nm) {
        var resolved = await resolveNeteaseUrl(nm[1]);
        bgmData.tracks.push({ id: "t_" + Date.now(), title: title || (resolved && resolved.title) || ("网易云 #" + nm[1]), source: "netease", neteaseId: nm[1], url: (resolved && resolved.url) || "" });
        toast("已添加网易云曲目", resolved ? ("解析成功：" + resolved.title) : "已记录单曲 ID，播放时自动尝试镜像解析。", "success");
      } else {
        bgmData.tracks.push({ id: "t_" + Date.now(), title: title || "自定义 BGM", source: "url", url: rawUrl });
        toast("已加入曲库", title || "自定义 BGM", "success");
      }
      saveJSON(LS_BGM, bgmData);
      openMusicBoxModal();
    });
    m.body.querySelectorAll("[data-bgmp]").forEach(function (b) { b.addEventListener("click", function () { playTrackById(b.getAttribute("data-bgmp")); openMusicBoxModal(); }); });
    m.body.querySelectorAll("[data-bgmd]").forEach(function (b) { b.addEventListener("click", function () { bgmData.tracks = bgmData.tracks.filter(function (x) { return x.id !== b.getAttribute("data-bgmd"); }); saveJSON(LS_BGM, bgmData); openMusicBoxModal(); }); });
    m.body.querySelector("#bgm-auto").addEventListener("change", function (e) { bgmData.autoSwitch = e.target.checked; saveJSON(LS_BGM, bgmData); });
    m.body.querySelector("#bgm-rule-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var kw = String(fd.get("kw") || "").trim(), tr = String(fd.get("track") || "").trim();
      if (!kw || !tr) return;
      bgmData.rules.push({ keywords: kw, trackTitle: tr });
      saveJSON(LS_BGM, bgmData);
      openMusicBoxModal();
    });
    m.body.querySelectorAll("[data-bgmrdel]").forEach(function (b) { b.addEventListener("click", function () { bgmData.rules.splice(Number(b.getAttribute("data-bgmrdel")), 1); saveJSON(LS_BGM, bgmData); openMusicBoxModal(); }); });
  }

  window.CHRONICLE_TOOLS = {
    renderPlanner: renderPlanner,
    renderSummary: renderSummary,
    openMusicBox: openMusicBoxModal,
    checkAutoSwitch: checkAutoSwitch,
    syncMusicButton: syncMusicButton
  };
})();
