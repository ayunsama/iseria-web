/* ============================================================
   伊瑟利亚大陆 · Vellum 右翼纯净正文流 & 原位 1:1 战斗轮引擎
   彻底移除旧 tavern-ui.js 12键后台工具栏、叙述者与假演武按钮
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var sceneBannerCollapsed = false;

  /* 角色名 → 本地高清立绘（优先 ComfyUI 实时绘像缓存，再回落统一视觉资产调度中心） */
  function findAvatar(name, ctx) {
    var n = String(name || "").trim();
    if (!n) return "";
    if (window.IseriaComfyStudio && typeof window.IseriaComfyStudio.isEnabled === "function" && window.IseriaComfyStudio.isEnabled()) {
      var stChat = window.ST && window.ST.store && window.ST.store.activeChat && window.ST.store.activeChat();
      var comfyAv = window.IseriaComfyStudio.resolvePortraitOverride((stChat && stChat.id) || "global", n);
      if (comfyAv) return comfyAv;
    }
    if (window.ISERIA_VISUALS && typeof window.ISERIA_VISUALS.resolvePersonAvatar === "function") {
      var u = window.ISERIA_VISUALS.resolvePersonAvatar(n);
      if (u && !u.includes("/svg/")) return u;
    }
    var D = window.ISERIA || {};
    var pools = [D.HEROES || [], D.COMPANIONS || [], D.NPCS || []];
    for (var i = 0; i < pools.length; i++) {
      for (var j = 0; j < pools[i].length; j++) {
        var it = pools[i][j];
        if (!it || !it.name) continue;
        if (it.name === n || n.indexOf(it.name) >= 0 || it.name.indexOf(n) >= 0) {
          if (it.img) return it.img;
        }
      }
    }
    return window.IseriaReader?.avatar(n, u, ctx) || u || "";
  }

  /** 将正文文本渲染为优雅羊皮纸段落 + 招式徽章 + 角色对话气泡（兼容开场白与普通楼层） */
  function inlineProse(value){
    return esc(value)
      .replace(/\[(武技|神术|魔法)[·•・]([^\]]{1,36})\]/g, function (_m, kind, rest) {
        var cls = kind === "武技" ? "is-martial" : (kind === "神术" ? "is-divine" : "is-magic");
        if (kind === "魔法") {
          if (/元素[·•・]火/.test(rest)) cls += " is-fire";
          else if (/元素[·•・](?:冰|水)/.test(rest)) cls += " is-frost";
          else if (/元素[·•・]雷/.test(rest)) cls += " is-thunder";
          else if (/元素[·•・]风/.test(rest)) cls += " is-wind";
          else if (/暗能|死灵|深渊/.test(rest)) cls += " is-dark";
        }
        var parts = rest.split(/[·•・]/).filter(Boolean);
        var skillName = parts.length ? parts[parts.length - 1] : rest;
        var prefix = parts.length > 1 ? kind + "·" + parts.slice(0, -1).join("·") : kind;
        return '<span class="skill-badge ' + cls + '"><em>' + prefix + '·</em><b>' + skillName + '</b></span>';
      })
      .replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>")
      .replace(/\n/g,"<br>");
  }
  function renderProseHTML(rawText, userName) {
    var ST = window.ST;
    var text = String(rawText || "");
    text = text.replace(/\{\{user\}\}/g, function () { return userName || "旅人"; });
    if (ST && ST.stripThoughts) text = ST.stripThoughts(text);

    // 剥离世界书内嵌面板为占位符
    // 用输入中不可能出现的分隔符，避免正文里的 @@DLG_0@@ 等字样被二次替换。
    text = text.replace(/\0/g, "");
    var blocks = [];
    function block(html) {
      blocks.push(html);
      return "\0" + (blocks.length - 1) + "\0";
    }
    if (ST && ST.replaceStoryPanels && ST.renderPanelBlock) {
      text = ST.replaceStoryPanels(text, function (tag, body) {
        return block(ST.renderPanelBlock(tag, body));
      });
    }

    // 渲染 Web 预设 5.2 命运双骰（希望骰 / 绝望骰 2d12）单行提示，兼容纯真随机省略裁决词
    if (ST && ST.renderFateDice) {
      text = text.replace(/^[ \t]*(?:>\s*)?(?:⚖️?\s*)?(?:\*\*)?命运双骰(?:\*\*)?[｜|]\s*希望骰?\s*`?2d12\s*[=＝]\s*(\d+)`?\s*[·•,，]\s*绝望骰?\s*`?2d12\s*[=＝]\s*(\d+)`?(?:\s*(?:→|->)\s*(?:\*\*)?【?([^】\*\n]+)】?(?:\*\*)?)?[ \t]*$/gm, function (_m, h, f, v) {
        return block(ST.renderFateDice(h, f, v));
      });
    }

    // 渲染行内简写检定：[检定·安抚卡斯格 | 魅力 19 + 0 / DC 10] 等自动渲染为检定卡
    if (ST && ST.renderInlineCheck) {
      text = text.replace(/^[ \t]*(?:>\s*)?(?:\*\*)?(?:🎲\s*)?[\[【]\s*((?:[\u4e00-\u9fa5]{0,4}检定)[^\]】\n]*?(?:[|｜]|DC\s*[:：=]?\s*\d+|d20)[^\]】\n]*)[\]】](?:\*\*)?[ \t]*$/gm, function (m, inner) {
        var html = ST.renderInlineCheck(inner);
        return html ? block(html) : m;
      });
    }

    // 剥离外语标签
    text = text.replace(/<语\s*\|\s*([^>|：\n]+)>([\s\S]*?)<\/语>/g, function (_m, lang, body) {
      return "「" + String(body || "").trim() + "」(" + String(lang || "").trim() + ")";
    });

    // 解析 <英灵低语 | 英灵名>...</英灵低语> 与 <残响共鸣 | 英灵名>...</残响共鸣>
    text = text.replace(/<(?:英灵低语|残响共鸣)\s*\|\s*([^>\n]{1,32})>([\s\S]*?)<\/(?:英灵低语|残响共鸣)>/g, function (_m, hName, msgBody) {
      var who = String(hName || "").trim();
      var av = findAvatar(who);
      return block(
        '<div class="hero-whisper-card" data-hero-whisper="' + esc(who) + '" title="点击唤起「' + esc(who) + '」英灵私聊">' +
          (av
            ? '<img class="hw-av" src="' + esc(av) + '" alt="' + esc(who) + '" />'
            : '<div class="hw-av-mono">' + esc(who.slice(0, 1) || "✦") + '</div>') +
          '<div class="hw-body">' +
            '<div class="hw-hd"><strong>✦ 英灵共鸣 · ' + esc(who) + '</strong><span>点击私聊追问 →</span></div>' +
            '<p>' + esc(String(msgBody || "").trim()).replace(/\n/g, "<br>") + '</p>' +
          '</div>' +
        '</div>'
      );
    });

    // 预设 4.7 / 5.1 的内心话与开局数据均不是说话人。
    text = text.replace(/<(pp|game_data)\s*>([\s\S]*?)<\/\1\s*>/gi, function (_, tag, body) {
      var value = inlineProse(body.trim());
      if (!value) return "";
      if (tag.toLowerCase() === "pp") {
        return block('<p class="story-thought" aria-label="内心话">' + value.replace(/\n/g, "<br>") + '</p>');
      }
      return block('<details class="think-fold"><summary>开局数据</summary><pre>' + value + '</pre></details>');
    });

    // 剥离 <角色|情绪>台词</角色> 对话气泡
    text = text.replace(/<([^<>|/\n]{1,16}?)(?:\s*\|\s*([^<>\n]{1,20}))?>([\s\S]*?)<\/\1\s*>/g, function (m, who, mood, speech, offset, fullSrc) {
      if (/^(?:pp|game_data|maintext|thinking|think|思维链|sum|vars|option|选项栏|UpdateVariable|enemy_data|ally_data|npc_data|战斗结算|检定结算|小剧场|英灵低语|残响共鸣)$/i.test(who.trim())) {
        return m;
      }
      var beforeSegs = String(fullSrc || "").slice(Math.max(0, offset - 320), offset).split(/<\/[^>\n]+>/);
      var nearBefore = (beforeSegs[beforeSegs.length - 1] || "").trim();
      var av = findAvatar(who.trim(), { before: nearBefore, speech: String(speech || "").trim(), mood: String(mood || "").trim() });
      var isSvgIcon = av && /\.svg(?:\?|$)/i.test(av);
      var comfyOn = !!(window.IseriaComfyStudio && window.IseriaComfyStudio.isEnabled && window.IseriaComfyStudio.isEnabled());
      var avInner = av
        ? '<img class="dlg-av' + (isSvgIcon ? ' is-relic' : '') + '" src="' + esc(av) + '" alt="' + esc(who.trim()) + '"' + (isSvgIcon ? ' style="object-fit:contain;padding:6px;background:radial-gradient(circle,#2f445c,#141d28);border-color:#d8b363;"' : '') + ' />'
        : '<div class="dlg-av-mono">' + esc(who.trim().slice(0, 1)) + '</div>';
      var avHtml = comfyOn
        ? '<span class="dlg-av-wrap">' + avInner + '<button type="button" class="comfy-av-btn" data-comfy-portrait="' + esc(who.trim()) + '" data-comfy-mood="' + esc(String(mood || "").trim()) + '" data-comfy-speech="' + esc(String(speech || "").trim().slice(0, 140)) + '" title="使用本地 ComfyUI 为「' + esc(who.trim()) + '」实时绘像">✦</button></span>'
        : avInner;
      return block(
        '<div class="dlg-row">' + avHtml +
          '<div style="flex:1;min-width:0;"><div class="dlg-who">' + esc(who.trim()) +
          (mood ? '<small>' + esc(mood.trim()) + '</small>' : '') +
          '</div><div class="dlg-body">' + inlineProse(String(speech || "").trim()) + '</div></div></div>'
      );
    });

    // 块级节点始终和段落并列，包括没有空行的连续对白；同时优雅渲染偶发 Markdown 标题、分隔线与列表，杜绝 ### / --- / * 裸露
    return text.split(/\0(\d+)\0/g).map(function (part, index) {
      if (index % 2) return blocks[Number(part)];
      return part.split(/\n{2,}/).map(function (para) {
        var trimmed = para.trim();
        if (!trimmed) return "";
        if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) return '<hr class="prose-hr" />';
        var hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (hMatch) return '<h4 class="prose-h">' + inlineProse(hMatch[2].trim()) + '</h4>';
        var lines = trimmed.split("\n");
        var isList = lines.length >= 1 && lines.every(function (ln) { return /^[ \t]*[*\-•]\s+/.test(ln.trim()); });
        if (isList) {
          return '<ul class="prose-list">' + lines.map(function (ln) {
            return '<li>' + inlineProse(ln.trim().replace(/^[*\-•]\s+/, "")) + '</li>';
          }).join("") + '</ul>';
        }
        // 处理段内混排的单独分隔线或标题行
        var hasSub = lines.some(function (ln) {
          var t = ln.trim();
          return /^(?:---+|\*\*\*+)$/.test(t) || /^#{1,4}\s+/.test(t) || /^[*\-•]\s+/.test(t);
        });
        if (hasSub) {
          var out = [], buf = [], liBuf = [];
          function flushBuf() { if (buf.length) { out.push("<p>" + inlineProse(buf.join("\n")) + "</p>"); buf = []; } }
          function flushLi() { if (liBuf.length) { out.push('<ul class="prose-list">' + liBuf.join("") + '</ul>'); liBuf = []; } }
          lines.forEach(function (ln) {
            var t = ln.trim();
            if (!t) { flushBuf(); flushLi(); return; }
            if (/^(?:---+|\*\*\*+)$/.test(t)) { flushBuf(); flushLi(); out.push('<hr class="prose-hr" />'); return; }
            var hm = t.match(/^#{1,4}\s+(.+)$/);
            if (hm) { flushBuf(); flushLi(); out.push('<h4 class="prose-h">' + inlineProse(hm[1].trim()) + '</h4>'); return; }
            if (/^[*\-•]\s+/.test(t)) { flushBuf(); liBuf.push('<li>' + inlineProse(t.replace(/^[*\-•]\s+/, "")) + '</li>'); return; }
            flushLi();
            buf.push(t);
          });
          flushBuf(); flushLi();
          return out.join("");
        }
        return "<p>" + inlineProse(trimmed) + "</p>";
      }).join("");
    }).join("");
  }

  /* 兼容 store.js / battle-bridge.js 对 window.APP 的轻量调用桥 */
  window.APP = {
    esc: esc,
    renderOpeningHTML: renderProseHTML,
    toast: function (opt) {
      if (!window.VELLUM) return;
      if (typeof opt === "string") window.VELLUM.toast("提示", opt, "info");
      else window.VELLUM.toast(opt.title || "提示", opt.msg || "", opt.type || "info", opt.timeout);
    },
    applyGameVariables: function () {
      if (window.VELLUM) window.VELLUM.syncHeader();
      if (window.STATUS_SIDEBAR) window.STATUS_SIDEBAR.refreshIfVisible();
      if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
    },
    enterChat: function () {},
    restoreCombat: function () {}
  };

  /* 原位战斗轮稳态挂载句柄（避免流式/重绘时闪烁或丢失进度） */
  var activeBattle = null; // { key, handle, hostEl }
  var lastRenderedFingerprint = "";

  function unmountBattle() {
    if (activeBattle && activeBattle.handle) {
      try { activeBattle.handle.unmount(); } catch (e) {}
    }
    activeBattle = null;
  }

  function renderOpeningsInto(container, closeAfterPick) {
    var D = window.ISERIA || {};
    var list = D.OPENINGS || [];
    var store = window.ST && window.ST.store;
    container.innerHTML =
      '<div class="card" style="margin-bottom:12px;">' +
        '<div class="card-head"><span class="card-title">选择命运的起点 · 开场白</span><span class="tag is-wax">' + list.length + ' 幕可选</span></div>' +
        '<p style="font-size:12.5px;color:var(--ink-2);margin-bottom:12px;">任选一幕即可落笔启程；也可随时点左侧「新旅途」按原卡 8 页完整创角，或打开「导演室」向世界意识直接下达指令。</p>' +
        '<div class="opening-grid">' +
          list.map(function (op, idx) {
            var img = "assets/openings/op" + ((idx % 9) + 1) + ".webp";
            return '<button class="opening-card" data-opidx="' + idx + '" type="button">' +
              '<img src="' + img + '" alt="' + esc(op.name) + '" loading="lazy" />' +
              '<div class="opening-card-body"><strong>' + esc(op.name) + '</strong><p>' + esc(String(op.desc || "").slice(0, 62)) + '</p></div>' +
            '</button>';
          }).join("") +
        '</div>' +
      '</div>';

    container.querySelectorAll("[data-opidx]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var op = list[Number(btn.getAttribute("data-opidx"))];
        if (!op || !store) return;
        unmountBattle();
        lastRenderedFingerprint = "";
        await store.startWithOpening(op.id);
        if (closeAfterPick && window.VELLUM) window.VELLUM.closeModal();
      });
    });
  }

  function openOpeningsModal() {
    if (!window.VELLUM) return;
    var m = window.VELLUM.openModal("切换开场白 · 命运起点", '<div id="m-op-host"></div>');
    if (m) renderOpeningsInto(m.body.querySelector("#m-op-host"), true);
  }

  function openHistoryModal() {
    var store = window.ST && window.ST.store;
    var chat = store && store.activeChat();
    var msgs = (chat && chat.messages) || [];
    if (!window.VELLUM) return;
    var html = !msgs.length
      ? '<div class="empty-box">尚无历史楼层。</div>'
      : msgs.map(function (m, idx) {
          var txt = String((m.parsed && m.parsed.maintext) || m.content || "").replace(/\s+/g, " ").trim();
          return '<div class="bag-edit-row" style="align-items:flex-start;flex-wrap:wrap;">' +
            '<div style="flex:1;min-width:min(220px,100%);overflow-wrap:anywhere"><strong>第 ' + (idx + 1) + ' 楼 · ' + (m.role === "user" ? "旅人" : "叙事") + '</strong>' +
            '<div style="font-size:12px;color:var(--ink-2);margin-top:3px;">' + esc(txt.slice(0, 120)) + (txt.length > 120 ? "…" : "") + '</div></div>' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm" data-hedit="' + idx + '" type="button">导演室改写</button>' +
              '<button class="btn btn-sm" data-hbranch="' + idx + '" type="button">另存分支</button>' +
              '<button class="btn btn-sm" data-hback="' + idx + '" type="button">回档至此</button>' +
            '</div></div>';
        }).join("");
    var m = window.VELLUM.openModal("历史楼层管理（共 " + msgs.length + " 楼）", html);
    if (!m) return;
    m.body.querySelectorAll("[data-hedit]").forEach(function (b) {
      b.addEventListener("click", function () {
        window.VELLUM.closeModal();
        if (window.DIRECTOR_ROOM) window.DIRECTOR_ROOM.askToEditFloor(Number(b.getAttribute("data-hedit")));
      });
    });
    m.body.querySelectorAll("[data-hbranch]").forEach(function (b) {
      b.onclick = async function () {
        const row = msgs[Number(b.dataset.hbranch)];
        if (store.activeChat() !== chat || !row?.id)
          return window.VELLUM.toast("无法另存", "请重新打开历史记录，确认楼层有效。", "warn");
        if (await store.branchFromMessage(row.id)) window.VELLUM.closeModal();
      };
    });
    m.body.querySelectorAll("[data-hback]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var idx = Number(b.getAttribute("data-hback"));
        if (!msgs[idx]?.id) return window.VELLUM.toast("无法回档", "旧楼层缺少消息标识。", "warn");
        if (!confirm("回到第 " + (idx+1) + " 楼的存档快照？后续进度和未记录在快照中的修改将丢失。可取消后选择「另存分支」。")) return;
        if (!await store.rollbackTo(msgs[idx].id,chat)) return;
        ST.journeyUI?.latest();
        window.VELLUM.closeModal();
        window.VELLUM.toast("已回档", "已回退至第 " + (idx + 1) + " 楼。", "info");
      });
    });
  }

  /* ---------------- 核心右翼正文流渲染 ---------------- */
  function paintStory() {
    var ST = window.ST;
    var store = ST && ST.store;
    if (!store) return;
    var s = store.state;
    var chat = store.activeChat();
    var msgs = (chat && chat.messages) || [];
    var streaming = !!(s.streamState && s.streamState.isStreaming);
    var userName = (s.settings && s.settings.userName) || "旅人";
    var thinkMode = (s.settings && s.settings.thinkingDisplay) || "fold";

    // 卷首顶栏状态同步
    if (window.VELLUM) window.VELLUM.syncHeader();

    var metaEl = document.getElementById("story-floor-meta");
    if (metaEl) metaEl.textContent = msgs.length ? ("共 " + msgs.length + " 楼" + (streaming ? " · 正在落笔…" : "")) : "待选开场白";
    var stopBtn = document.getElementById("btn-story-stop");
    if (stopBtn) stopBtn.hidden = !s.isSending;
    var regenBtn = document.getElementById("btn-story-regen");
    if (regenBtn) regenBtn.disabled = !!s.isSending;

    // 四步回合生成进度条（检索世界书 → 叙事生成 → 变量结算 → 存档）
    var stageEl = document.getElementById("turn-stage-bar");
    if (stageEl) {
      var stg = s.isSending ? s.turnStage : null;
      if (!stg) {
        stageEl.hidden = true;
        stageEl.innerHTML = "";
      } else {
        var steps = [
          { n: 1, t: "世界书" },
          { n: 2, t: "叙事生成" },
          { n: 3, t: "变量结算" },
          { n: 4, t: "存档" }
        ];
        stageEl.hidden = false;
        stageEl.className = "turn-stage-bar" + (stg.retrying ? " is-retrying" : "");
        stageEl.innerHTML =
          '<div class="ts-steps">' +
            steps.map(function (it) {
              var cls = it.n < stg.step ? "is-done" : (it.n === stg.step ? "is-now" : "");
              return '<span class="ts-step ' + cls + '"><i>' + (it.n < stg.step ? "✓" : it.n) + '</i>' + it.t + '</span>';
            }).join('<span class="ts-sep">›</span>') +
          '</div>' +
          '<div class="ts-detail">' + esc(stg.detail || stg.label || "") + '</div>';
      }
    }

    var scrollEl = document.getElementById("story-scroll");
    var optEl = document.getElementById("story-options");
    if (!scrollEl) return;

    // 情况 1：空存档 → 引导进入全屏首页原卡创角大厅
    if (!streaming && msgs.length === 0) {
      unmountBattle();
      if (lastRenderedFingerprint !== "OPENINGS:" + (chat ? chat.id : "")) {
        lastRenderedFingerprint = "OPENINGS:" + (chat ? chat.id : "");
        scrollEl.innerHTML =
          '<div class="empty-box" style="margin:auto;max-width:460px;">' +
            '<p style="font-size:16px;color:var(--ink-0);font-weight:700;margin-bottom:8px;">尚未开启旅途</p>' +
            '<p style="font-size:13px;margin-bottom:14px;">请先在首页「原卡创角大厅」完成角色创建并选择命运起点。</p>' +
            '<button class="btn btn-wax" id="btn-reopen-creation" type="button">✦ 进入原卡创角大厅</button>' +
          '</div>';
        var btn = scrollEl.querySelector("#btn-reopen-creation");
        if (btn) btn.addEventListener("click", function () {
          if (window.VELLUM && window.VELLUM.openCreationGate) window.VELLUM.openCreationGate();
        });
      }
      if (optEl) { optEl.innerHTML = ""; optEl.hidden = true; }
      return;
    }

    // 找最后一条助手楼层与最近窗口（展示最后 6 楼完整正文流）
    var winStart = Math.max(0, msgs.length - 6);
    var visibleMsgs = msgs.slice(winStart);
    var lastMsg = msgs[msgs.length - 1];
    var lastIsAssistant = lastMsg && lastMsg.role === "assistant";
    var latestRaw = streaming
      ? String(s.streamState.raw || s.streamState.maintext || "")
      : String((lastIsAssistant ? lastMsg.content : "") || "");
    var encounter = !lastMsg?.battleReport && !streaming && window.Expedition && window.Expedition.encounter(lastMsg);
    var hasBattleNow = !!(encounter && window.ISERIA_BATTLE && window.ISERIA_BATTLE.isBattleMessage(encounter.body));
    var battleKey = (chat ? chat.id : "") + "|" + (streaming ? "streaming" : (lastMsg ? lastMsg.id : "")) + (hasBattleNow ? latestRaw : "");

    // 若当前楼层原位战斗轮已挂载且指纹未变，仅平滑更新上下文，不破坏战斗 DOM
    if (hasBattleNow && activeBattle && activeBattle.key === battleKey) {
      activeBattle.handle.updateContext({
        message_id: Math.max(0, msgs.length - 1),
        message: latestRaw,
        during_streaming: streaming
      });
      if (optEl) { optEl.innerHTML = ""; optEl.hidden = true; }
      return;
    }

    // 等长改写、切换思考显示及场景变化也要刷新。流式帧不序列化历史。
    var world = (chat && chat.variables) || {};
    var comfyEnabled = !!(window.IseriaComfyStudio && window.IseriaComfyStudio.isEnabled && window.IseriaComfyStudio.isEnabled());
    var fp = streaming ? "streaming" : JSON.stringify([
      chat && chat.id, msgs.length, userName, thinkMode, sceneBannerCollapsed, comfyEnabled,
      world.世界, world.$flags && world.$flags.紧张度,
      visibleMsgs.map(function (m) {
        var p = m.parsed || {};
        return [m.id, m.role, m.content, m.battleReport, p.maintextRolled, p.maintext, p.scene, p.thinking, p.sum, p.options];
      })
    ]);
    // 若正在流式输出，在底部追加实时流式卡片
    function updateStream(stCard) {
      stCard.className = "floor-card";
      var stThink = s.streamState.thinking || "";
      var stBody = ST.storyFormat(s.streamState.maintext,[],"",true).text;
      stCard.innerHTML =
        '<div class="floor-meta"><span>正在落笔……</span></div>' +
        (stThink && thinkMode !== "hide" ? '<details class="think-fold"><summary>思考中…</summary><pre>' + esc(stThink) + '</pre></details>' : '') +
        '<div class="story-prose"><p>' + inlineProse(stBody.replace(/<\/?pp\s*>/gi, "")) + '<span class="stream-caret"></span></p></div>';

    }

    if (fp === lastRenderedFingerprint && !streaming) return;
    const mark=ST.journeyUI?.anchor(chat?.id);
    const live=document.getElementById("live-floor");
    if(streaming && live && lastRenderedFingerprint==="streaming" && live.dataset.storyFloor===String(msgs.length)){
      updateStream(live);
      window.IseriaReader?.sync(chat,ST.displayWorld(chat,s.streamState.maintext));
      ST.journeyUI?.restore(mark);
      return;
    }
    lastRenderedFingerprint = fp;

    if (!hasBattleNow) unmountBattle();
    scrollEl.innerHTML = "";

    // 卷首动态风物场景横幅（附地区旗标与天气时辰小徽标）
    var vNow = (chat && chat.variables) || {};
    var wd = ST.displayWorld(chat,streaming?s.streamState.maintext:"");
    let fallbackOptions=[];

    var locFull = (wd.当前位置 ? (wd.当前位置 + " · ") : "") + (wd.当前地点 || "未知境域");
    var V = window.ISERIA_VISUALS;
    var sceneImg = window.IseriaReader?.sync(chat,wd) || (V ? V.resolveScene(locFull) : "assets/maps/world.webp");
    var regFlag = V ? V.resolveRegionFlag(locFull) : "";
    var wIcon = V ? V.resolveWeatherIcon(wd.时间, wd.天气) : "assets/codex/svg/weather/02-sun.svg";
    var tenNow = (vNow.$flags && vNow.$flags.紧张度) || { 当前值: 35, 等级: "暗流期" };
    var bannerEl = document.createElement("div");
    bannerEl.className = "scene-banner" + (sceneBannerCollapsed ? " is-collapsed" : "");
    const tone = /夜|凌晨|深更/.test(wd.时间||'') ? 'brightness(.76) saturate(.86) hue-rotate(12deg)' : /黄昏|傍晚|日落/.test(wd.时间||'') ? 'sepia(.28) saturate(1.2)' : '';
    const sky = /雨|雷/.test(wd.天气||'') ? 'brightness(.82) saturate(.76)' : /雪|雾/.test(wd.天气||'') ? 'contrast(.8) brightness(1.13)' : '';
    const scenery = [tone,sky].filter(Boolean).join(' ');
    bannerEl.innerHTML =
      (!sceneBannerCollapsed ? '<img class="sb-bg" ' + (scenery ? 'style="filter:'+scenery+'"' : '') + ' src="' + esc(sceneImg) + '" alt="' + esc(locFull) + '" />' : '') +
      '<div class="sb-overlay"></div>' +
      '<div class="sb-bar">' +
        '<div class="sb-meta" style="display:flex;flex-direction:row;align-items:center;gap:10px;">' +
          (regFlag ? '<img src="' + esc(regFlag) + '" alt="" style="width:28px;height:28px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 1px 4px rgba(0,0,0,0.45));" />' : '') +
          '<div style="display:flex;flex-direction:column;min-width:0;">' +
            '<strong class="sb-loc">' + esc(locFull) + '</strong>' +
            '<span class="sb-sub" style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
              '<img src="' + esc(wIcon) + '" style="width:14px;height:14px;object-fit:contain;" alt="" />' +
              esc((wd.日期 || "圣光历 1497") + " · " + (wd.时间 || "白昼") + " · " + (wd.天气 || "晴")) +
              ' · <img src="assets/codex/svg/resources/24-fire.svg" style="width:13px;height:13px;object-fit:contain;" alt="" />' +
              esc((tenNow.等级 || "暗流期") + " (" + (tenNow.当前值 != null ? tenNow.当前值 : 35) + ")") +
            '</span>' +
          '</div>' +
        '</div>' +
        '<div class="comfy-scene-bar">' +
          (comfyEnabled ? '<button class="comfy-chip" id="btn-comfy-scene-banner" type="button" title="调用本地 ComfyUI 根据当前地点与剧情实时生成场景图">✦ 实时绘景</button>' : '') +
          '<button class="sb-toggle" id="btn-toggle-scene-banner" type="button">' + (sceneBannerCollapsed ? "展开画幅" : "收起画幅") + '</button>' +
        '</div>' +
      '</div>';
    scrollEl.appendChild(bannerEl);

    // 渲染可见历史 + 最新楼层
    visibleMsgs.forEach(function (m, offset) {
      var floorIdx = winStart + offset;
      var isLatest = !streaming && (floorIdx === msgs.length - 1);
      var card = document.createElement("div");

      card.setAttribute?.("data-story-floor",floorIdx);
      const receipt=m.role==="assistant"&&ST.journeyUI?ST.journeyUI.settlement(msgs[floorIdx-1]?.variablesAfter,m.variablesAfter):"";
      if (m.role === "user") {
        card.className = "floor-card is-user";
        card.innerHTML =
          '<div class="floor-meta"><span>第 ' + (floorIdx + 1) + ' 楼 · 旅人行动</span>' +
          '<div class="floor-meta-actions"><button class="micro-btn" data-dir-edit="' + floorIdx + '" type="button">导演室改写</button></div></div>' +
          '<div class="story-prose"><p>' + esc(m.content || "") + '</p></div>';
        scrollEl.appendChild(card);
        return;
      }

      var mRaw = String(m.content || "");
      // 提取已清洗的正文（剥离 <scene>/<thinking>/<maintext>/<UpdateVariable> 等原始协议标签），防止战前/战后前导正文裸露标签
      var cleanBattleSrc = (m.parsed && (m.parsed.maintextRolled || m.parsed.maintext)) || mRaw;
      function extractBattlePrelude(src) {
        var s = String(src || "");
        var pos = s.search(/(?:^|\n)[ \t]*(?:#{1,4}[ \t]*)?(?:⚔️?[ \t]*战斗轮|【战斗开始】|⚔️?[ \t]*战斗开始)/);
        var pre = pos > 0 ? s.slice(0, pos) : (pos === 0 ? "" : s);
        return pre
          .replace(/<(?:scene|thinking|think|pp|sum|UpdateVariable|options)[^>]*>[\s\S]*?<\/(?:scene|thinking|think|pp|sum|UpdateVariable|options)>/gi, "")
          .replace(/<\/?maintext[^>]*>/gi, "")
          .trim();
      }
      if(m.battleReport){
        const report=m.battleReport;
        card.className="floor-card";
        const pre=extractBattlePrelude(cleanBattleSrc);
        card.innerHTML=(pre ? '<div class="story-prose">' + renderProseHTML(pre,userName) + '</div>' : '')+'<details class="think-fold"><summary>战报 · '+esc(report.结果)+' · '+esc(report.轮次)+' 轮</summary><pre>'+esc(report.摘要)+'</pre></details>'+receipt;
        scrollEl.appendChild(card);return;
      }
      var mIsBattle = isLatest && hasBattleNow;
      card.className = "floor-card" + (mIsBattle ? " has-battle" : (isLatest ? "" : " is-history"));

      if (mIsBattle) {
        var pre = extractBattlePrelude(cleanBattleSrc);
        if (pre) {
          var preEl = document.createElement("div");
          preEl.className = "battle-prelude story-prose";
          preEl.innerHTML = renderProseHTML(pre, userName);
          card.appendChild(preEl);
        }
        // 在即时战场上方同步展示战前敌情侦察面板（<enemy_data> 卡片），避免开战即吞掉怪物面板数值
        if (window.ST && window.ST.renderPanelBlock) {
          var enemyBlocks = [];
          mRaw.replace(/<enemy_data[^>]*>([\s\S]*?)<\/enemy_data\s*>/gi, function (_em, body) {
            var html = window.ST.renderPanelBlock("enemy_data", body);
            if (html) enemyBlocks.push(html);
            return "";
          });
          if (enemyBlocks.length) {
            var scoutWrap = document.createElement("details");
            scoutWrap.className = "think-fold battle-enemy-scout";
            scoutWrap.open = true;
            scoutWrap.innerHTML = '<summary>⚔ 战前敌情面板（' + enemyBlocks.length + '）</summary><div class="story-prose" style="padding-top:6px;">' + enemyBlocks.join("") + '</div>';
            card.appendChild(scoutWrap);
          }
        }
        var bHost = document.createElement("div");
        bHost.className = "battle-host";
        card.appendChild(bHost);
        scrollEl.appendChild(card);
        unmountBattle();
        var handle = window.ISERIA_BATTLE.mount(bHost, {
          message_id: floorIdx,
          message: mRaw,
          during_streaming: false
        });
        if (handle && handle.mounted !== false) {
          activeBattle = { key: battleKey, handle: handle, hostEl: bHost };
          return;
        }
        bHost.remove();
        card.innerHTML = "";
        activeBattle = null;
        hasBattleNow = false;
        mIsBattle = false;
      }

      var thinkTxt = (m.parsed && m.parsed.thinking) || "";
      var bodyTxt = (m.parsed && (m.parsed.maintextRolled || m.parsed.maintext)) || mRaw;
      const view=ST.storyFormat(bodyTxt,m.parsed?.options);
      if(isLatest)fallbackOptions=view.options;
      var bodyHtml = renderProseHTML(view.text, userName);
      var thinkHtml = (thinkTxt && thinkMode !== "hide")
        ? '<details class="think-fold"' + (thinkMode === "inline" ? " open" : "") + '><summary>思考过程</summary><pre>' + esc(thinkTxt) + '</pre></details>'
        : "";
      var sumTxt = (m.parsed && m.parsed.sum) || "";
      var sumHtml = sumTxt ? '<div style="margin-top:10px;padding:7px 11px;border-radius:6px;background:rgba(141,104,46,0.1);border-left:3px solid var(--bronze);font-size:12px;color:var(--ink-1);"><b>本回合小结：</b>' + esc(sumTxt) + '</div>' : "";

      card.innerHTML =
        '<div class="floor-meta"><span>第 ' + (floorIdx + 1) + ' 楼 · 叙事正文</span>' +
          '<div class="floor-meta-actions"><button class="micro-btn" data-dir-edit="' + floorIdx + '" type="button">✦ 导演室改写</button></div></div>' +
        thinkHtml +
        '<div class="story-prose">' + bodyHtml + '</div>' +
        sumHtml + receipt;
      scrollEl.appendChild(card);
    });

    if(streaming){
      const live=document.createElement("div");
      live.id="live-floor";
      live.setAttribute("data-story-floor",msgs.length);
      updateStream(live);
      scrollEl.appendChild(live);
    }
    var toggleBannerBtn = scrollEl.querySelector("#btn-toggle-scene-banner");
    if (toggleBannerBtn) {
      toggleBannerBtn.addEventListener("click", function () {
        sceneBannerCollapsed = !sceneBannerCollapsed;
        lastRenderedFingerprint = "";
        paintStory();
      });
    }
    var comfyBannerBtn = scrollEl.querySelector("#btn-comfy-scene-banner");
    if (comfyBannerBtn) {
      comfyBannerBtn.addEventListener("click", function () {
        if (window.IseriaComfyStudio) window.IseriaComfyStudio.triggerSceneWorkbench();
      });
    }
    scrollEl.querySelectorAll("[data-comfy-portrait]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (!window.IseriaComfyStudio) return;
        window.IseriaComfyStudio.triggerPortraitWorkbench(
          btn.getAttribute("data-comfy-portrait"),
          btn.getAttribute("data-comfy-mood") || "",
          btn.getAttribute("data-comfy-speech") || ""
        );
      });
    });

    scrollEl.querySelectorAll("[data-hero-whisper]").forEach(function (cardEl) {
      cardEl.addEventListener("click", function () {
        var hName = cardEl.getAttribute("data-hero-whisper");
        if (window.VELLUM && window.VELLUM.openPane) window.VELLUM.openPane("hero", true);
        setTimeout(function () {
          if (window.ISERIA_HERO_ENGINE && typeof window.ISERIA_HERO_ENGINE.openByName === "function") {
            window.ISERIA_HERO_ENGINE.openByName(hName);
          }
        }, 80);
      });
    });

    scrollEl.querySelectorAll("[data-dir-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.DIRECTOR_ROOM) window.DIRECTOR_ROOM.askToEditFloor(Number(btn.getAttribute("data-dir-edit")));
      });
    });

    // 底部选项（有选项展示，无选项直接隐藏零占位！）
    var opts = !streaming && lastIsAssistant && !hasBattleNow ? fallbackOptions : [];
    function customAction(s){return /^(?:自行描述|自定义|自由输入|自行输入|其他行动|其它行动)/.test(s)}
    if (optEl) {
      if (!opts.length) {
        optEl.innerHTML = "";
        optEl.hidden = true;
      } else {
        optEl.hidden = false;
        optEl.innerHTML = opts.map(function (txt, idx) {
          var clean = String(txt || "").replace(/^\s*[（(]?\s*[0-9一二三四五六七八九十]{1,2}\s*[）).、,:：]\s*/, "").trim();
          const split=clean.match(/^(.{2,18}?)[：:](.+)$/);
          const label=split?'<b>'+esc(split[1])+'</b><small>'+esc(split[2])+'</small>':esc(clean);
          return '<button class="opt-btn" data-opti="' + idx + '" type="button"><span class="opt-num">' + (idx + 1) + '</span><span>' + label + '</span></button>';
        }).join("");
        optEl.querySelectorAll("[data-opti]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (store.state.isSending) return;
            var picked = opts[Number(btn.getAttribute("data-opti"))];
            if(customAction(picked)){document.getElementById("story-input").focus();return}
            if (picked) {ST.journeyUI?.latest();store.sendGameMessage(picked);}
          });
        });
      }
    }

    if (hasBattleNow) scrollEl.querySelector(".evstage")?.scrollIntoView({block:"start"}); else if(ST.journeyUI) ST.journeyUI.restore(mark); else scrollEl.scrollTop = scrollEl.scrollHeight;
  }

  /* ---------------- 启动引导 ---------------- */
  function bindStoryControls() {
    var store = window.ST && window.ST.store;
    if (!store) return;

    var opBtn = document.getElementById("btn-story-openings");
    if (opBtn) opBtn.addEventListener("click", openOpeningsModal);
    var histBtn = document.getElementById("btn-story-history");
    if (histBtn) histBtn.addEventListener("click", openHistoryModal);
    var regenBtn = document.getElementById("btn-story-regen");
    if (regenBtn) regenBtn.addEventListener("click", function () {
      if (activeBattle && !confirm("重新生成会离开当前战斗并丢失本场操作。仍要继续吗？")) return;
      store.regenerateLast();
    });
    var stopBtn = document.getElementById("btn-story-stop");
    if (stopBtn) stopBtn.addEventListener("click", function () { store.abortStream(); });

    var form = document.getElementById("story-form");
    var inp = document.getElementById("story-input");
    if (form && inp) {
      // Unsent text belongs to its journey. Keep it in this tab only.
      const drafts = new Map(), unsent = new Map();
      const recovery = document.createElement("button");
      recovery.type="button";
      recovery.className="btn btn-sm";
      recovery.id="recover-action";
      recovery.hidden=true;
      recovery.textContent="恢复上次未发出的行动";
      form.before(recovery);
      recovery.onclick=()=>{
        const failed=unsent.get(owner);
        if (!failed) return;
        const other=inp.value;
        inp.value=failed;
        if (other) {
          unsent.set(owner,other);
          recovery.textContent="切换到另一份草稿";
        } else {
          unsent.delete(owner);
          recovery.hidden=true;
        }
        inp.focus();
      };
      let owner = store.activeChat()?.id;
      store.subscribe(function () {
        const id=store.activeChat()?.id;
        if (owner === id) return;
        if (owner && inp.value) drafts.set(owner,inp.value);
        else drafts.delete(owner);
        for (const cache of [drafts,unsent]) {
          for (const old of cache.keys()) if (!store.state.chats.some(c=>c.id===old)) cache.delete(old);
        }
        recovery.hidden=!unsent.has(id);
        recovery.textContent="恢复上次未发出的行动";
        owner=id;
        inp.value=drafts.get(id)||"";
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var text = inp.value.trim();
        if (!text) return;
        if (store.state.isSending) {
          window.VELLUM.toast("正在生成", "请等待本回合完成或点击停止。", "info");
          return;
        }
        if (store.isDemo()) {
          window.VELLUM.toast("尚未配置模型接口", "请在「更多」的模型接口或「设置」中填写 API Key。", "info");
          return;
        }
        if (activeBattle && !confirm("当前战斗还未结算，直接推进剧情会离开战斗并丢失本场操作。仍要继续吗？")) return;
        ST.journeyUI?.latest();
        const id=owner, original=inp.value;
        inp.value = "";
        store.sendGameMessage(text).then(function (ok) {
          if (ok) return;
          if (owner !== id) drafts.set(id, original);
          else if (!inp.value) inp.value=original;
          else if (inp.value!==original) {
            unsent.set(id,original);
            recovery.textContent="恢复上次未发出的行动";
            recovery.hidden=false;
          }
        });
      });
    }
  }

  async function boot() {
    if (window.VELLUM) window.VELLUM.initShell();
    bindStoryControls();
    var store = window.ST && window.ST.store;
    if (!store) return;
    var lastVarsStamp = "";
    var lastMsgCount = -1;
    store.subscribe(function () {
      paintStory();
      var chat = store.activeChat();
      var stamp = chat ? (chat.id + "|" + chat.updatedAt + "|" + JSON.stringify(chat.variables || {})) : "";
      if (stamp !== lastVarsStamp) {
        lastVarsStamp = stamp;
        if (window.STATUS_SIDEBAR) window.STATUS_SIDEBAR.refreshIfVisible();
        if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
      }
      var mc = chat && chat.messages ? chat.messages.length : 0;
      if (mc !== lastMsgCount) {
        lastMsgCount = mc;
        if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("MESSAGE_RECEIVED");
      }
    });
    if (window.IseriaComfyStudio && typeof window.IseriaComfyStudio.subscribe === "function") {
      window.IseriaComfyStudio.subscribe(function () {
        lastRenderedFingerprint = "";
        paintStory();
      });
    }
    await store.loadAll();
    if (window.ISERIA_ORIG && typeof window.ISERIA_ORIG.prewarmHeroSpirit === "function") {
      window.ISERIA_ORIG.prewarmHeroSpirit();
    }
    paintStory();
    if (window.VELLUM) {
      window.VELLUM.syncHeader();
      var initChat = store.activeChat();
      var forceCreation = /[?&]creation=1\b/.test(location.search);
      if (forceCreation || !initChat || !initChat.messages || initChat.messages.length === 0) {
        window.VELLUM.openCreationGate();
      }
      if (location.hash === "#preset-review") {
        window.VELLUM.openSettings("preset");
        const panel = document.getElementById("builtin-review");
        if (panel) panel.open = true;
      }
    }
    if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
