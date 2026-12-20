/* ============================================================
   伊瑟利亚大陆 Web 端 — 统一 SillyTavern / TavernHelper 宿主桥接层
   为以下全部 1:1 搬运的原卡源码提供完整兼容运行时：
   - 3.9 原版状态栏 (649KB HTML iframe)
   - 原版首页创角器 (755KB HTML iframe)
   - 原版五大 Vue 3 源码 (战斗轮 / 英灵功能 / 剧情规划大师 / 总结助手 / 音乐盒)
   ============================================================ */
(function () {
  "use strict";

  var SCOPE_PREFIX = "iseria.stScope.v1.";
  var listeners = {};
  var persistentPrompts = {}; // id -> { id, role, content }

  var STATIC_AVATAR_MAP = {
    "赛菲": "assets/companions/sephi.png",
    "洛伦兹": "assets/companions/lorenz.png",
    "米拉": "assets/companions/mira.png",
    "皮平": "assets/companions/pipin.png",
    "阿奎娅": "assets/companions/aquia.png",
    "达芙妮": "assets/companions/daffny.png",
    "杜拉": "assets/companions/dulla.png",
    "维娅拉": "assets/companions/viara.png",
    "莉莉丝": "assets/heroes/lilith.png",
    "雷恩": "assets/heroes/rain.png",
    "索菲亚": "assets/heroes/sophia.png",
    "伊莉丝": "assets/heroes/iris.png",
    "艾莉卡": "assets/heroes/erika.png",
    "伊莉雅": "assets/heroes/ilya.png",
    "柯莉": "assets/heroes/kori.png",
    "莱耶夫": "assets/heroes/lyef.png",
    "阿斯莫德": "assets/heroes/asmode.png",
    "莉莉娅": "assets/heroes/lilia.png",
    "夏提拉": "assets/heroes/shatila.png",
    "索里昂": "assets/heroes/solion.png",
    "梅贝尔": "assets/heroes/mabel.png",
    "爱丽丝": "assets/heroes/alice.png",
    "魔王·奥姆尼斯": "assets/demon/phase1.png",
    "奥姆尼斯": "assets/demon/phase1.png",
    "玛莎": "assets/npc/martha.png",
    "亚瑟": "assets/npc/arthur.png",
    "莱恩": "assets/npc/lance.png"
  };

  function getStore() { return window.ST && window.ST.store; }

  function clone(v) {
    if (window.ST && window.ST.clone) return window.ST.clone(v);
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
  }

  function withAvatarMap(vars, forIframe) {
    var out = Object.assign({}, vars || {});
    var prefix = forIframe ? "../" : "";
    var map = Object.assign({}, out.$avatarMap || {});
    Object.keys(STATIC_AVATAR_MAP).forEach(function (k) {
      if (!map[k]) map[k] = prefix + STATIC_AVATAR_MAP[k];
    });
    if (window.ISERIA && Array.isArray(window.ISERIA.HEROES)) {
      window.ISERIA.HEROES.forEach(function (h) {
        if (h && h.name && h.img && !map[h.name]) map[h.name] = prefix + h.img;
      });
    }
    var pcName = out.主角 && out.主角.基础信息 && out.主角.基础信息.姓名;
    if (pcName && !map[pcName]) map[pcName] = prefix + "assets/npc/lance.png";
    out.$avatarMap = map;
    return out;
  }

  function readScope(scope) {
    try {
      var raw = localStorage.getItem(SCOPE_PREFIX + scope);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  }
  function writeScope(scope, obj) {
    try { localStorage.setItem(SCOPE_PREFIX + scope, JSON.stringify(obj || {})); } catch (e) {}
  }

  function isExternalScope(opt) {
    var t = opt && opt.type;
    return t === "script" || t === "character" || t === "global" || t === "preset" || t === "extension";
  }

  function emit(ev) {
    var args = Array.prototype.slice.call(arguments, 1);
    var set = listeners[ev];
    if (!set) return;
    set.forEach(function (cb) {
      try { cb.apply(null, args); } catch (e) { console.warn("[ST_BRIDGE event]", ev, e); }
    });
  }

  function on(ev, cb) {
    if (!ev || typeof cb !== "function") {
      var noop = function () {};
      noop.stop = noop;
      return noop;
    }
    if (!listeners[ev]) listeners[ev] = new Set();
    listeners[ev].add(cb);
    var off = function () { if (listeners[ev]) listeners[ev].delete(cb); };
    off.stop = off;
    return off;
  }

  function once(ev, cb) {
    var off = on(ev, function () {
      off();
      cb.apply(null, arguments);
    });
    return off;
  }

  function setByPath(obj, pathStr, val) {
    var ks = String(pathStr || "").split(".").filter(Boolean);
    if (!ks.length) return obj;
    var cur = obj;
    for (var i = 0; i < ks.length - 1; i++) {
      if (cur[ks[i]] == null || typeof cur[ks[i]] !== "object") cur[ks[i]] = {};
      cur = cur[ks[i]];
    }
    cur[ks[ks.length - 1]] = val;
    return obj;
  }

  /* 持久 Prompt 注入自动汇入 store.js 的 ISERIA_PROMPT_INJECTORS */
  window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
  window.ISERIA_PROMPT_INJECTORS.push(function () {
    var list = Object.values(persistentPrompts);
    return list.map(function (p) { return p && p.content ? String(p.content) : ""; }).filter(Boolean).join("\n\n");
  });

  function showToast(type, msg, title) {
    var mapped = type === "error" ? "danger" : (type || "info");
    if (window.VELLUM && typeof window.VELLUM.toast === "function") {
      window.VELLUM.toast(title || "伊瑟利亚", String(msg || ""), mapped);
    }
  }

  var bridge = {
    getAllVariables: function (opt) {
      var st = getStore();
      var ch = st && st.activeChat();
      var vars = (ch && ch.variables) || (window.ST && window.ST.initialStatData ? window.ST.initialStatData() : {});
      var merged = Object.assign(
        {},
        readScope("global"),
        readScope("character"),
        readScope("script"),
        { stat_data: withAvatarMap(vars, !!(opt && opt._iframe)) }
      );
      return merged;
    },

    getVariables: function (opt) {
      if (isExternalScope(opt)) {
        var scopeName = opt.type === "script" && opt.script_id ? ("script_" + opt.script_id) : opt.type;
        return clone(readScope(scopeName));
      }
      var st = getStore();
      var ch = st && st.activeChat();
      var vars = (ch && ch.variables) || (window.ST && window.ST.initialStatData ? window.ST.initialStatData() : {});
      return { stat_data: withAvatarMap(vars, !!(opt && opt._iframe)) };
    },

    replaceVariables: function (varsObj, opt) {
      if (isExternalScope(opt)) {
        var scopeName = opt.type === "script" && opt.script_id ? ("script_" + opt.script_id) : opt.type;
        writeScope(scopeName, varsObj || {});
        return varsObj;
      }
      var st = getStore();
      if (!st || !st.mutateVariablesSilent) return varsObj;
      var nextStat = (varsObj && varsObj.stat_data) ? varsObj.stat_data : varsObj;
      if (nextStat && typeof nextStat === "object") {
        var clean = clone(nextStat);
        delete clean.$avatarMap;
        st.mutateVariablesSilent(function () { return { stat_data: clean }; });
        emit("VARIABLE_UPDATE_ENDED", { stat_data: clean });
      }
      return varsObj;
    },

    updateVariablesWith: function (fn, opt) {
      if (typeof fn !== "function") return;
      if (isExternalScope(opt)) {
        var scopeName = opt.type === "script" && opt.script_id ? ("script_" + opt.script_id) : opt.type;
        var cur = clone(readScope(scopeName));
        var res = fn(cur);
        var fin = res !== undefined ? res : cur;
        writeScope(scopeName, fin);
        return fin;
      }
      var st = getStore();
      if (!st || !st.mutateVariablesSilent) return;
      var out = st.mutateVariablesSilent(function (wrap) {
        wrap.stat_data = withAvatarMap(wrap.stat_data, !!(opt && opt._iframe));
        var r = fn(wrap);
        var finalWrap = (r && r.stat_data) ? r : wrap;
        if (finalWrap.stat_data) delete finalWrap.stat_data.$avatarMap;
        return finalWrap;
      });
      emit("VARIABLE_UPDATE_ENDED", { stat_data: out });
      return { stat_data: out };
    },

    insertOrAssignVariables: function (patchObj, opt) {
      if (!patchObj || typeof patchObj !== "object") return;
      return bridge.updateVariablesWith(function (cur) {
        if (!cur || typeof cur !== "object") cur = {};
        if (isExternalScope(opt)) {
          return Object.assign(cur, clone(patchObj));
        }
        cur.stat_data = Object.assign(cur.stat_data || {}, clone(patchObj));
        return cur;
      }, opt);
    },

    getMvuData: function (opt) {
      var st = getStore();
      var ch = st && st.activeChat();
      if (!ch) return { stat_data: withAvatarMap({}, !!(opt && opt._iframe)) };
      var mid = opt && opt.message_id;
      var msgs = ch.messages || [];
      if (typeof mid === "number" && mid >= 0 && mid < msgs.length - 1 && msgs[mid] && msgs[mid].variablesAfter) {
        var activeSnap = ch.variables && ch.variables.$flags && ch.variables.$flags.战斗快照;
        if (!activeSnap || activeSnap._msgId !== mid) {
          return { stat_data: withAvatarMap(msgs[mid].variablesAfter, !!(opt && opt._iframe)) };
        }
      }
      return { stat_data: withAvatarMap(ch.variables || {}, !!(opt && opt._iframe)) };
    },

    setMvuVariable: function (mvuData, pathStr, val) {
      if (mvuData && mvuData.stat_data) setByPath(mvuData.stat_data, pathStr, val);
      bridge.updateVariablesWith(function (wrap) {
        setByPath(wrap.stat_data, pathStr, val);
        return wrap;
      });
      return true;
    },

    getLastMessageId: function () {
      var st = getStore();
      var ch = st && st.activeChat();
      return ch && Array.isArray(ch.messages) ? Math.max(0, ch.messages.length - 1) : 0;
    },

    getChatMessages: function (range, opts) {
      var st = getStore();
      var ch = st && st.activeChat();
      var msgs = (ch && ch.messages) || [];
      var from = 0, to = msgs.length - 1;
      if (typeof range === "number") { from = to = range; }
      else if (typeof range === "string") {
        var m = range.match(/^(\d+)(?:-(\d+))?$/);
        if (m) { from = Number(m[1]); to = m[2] != null ? Number(m[2]) : from; }
      }
      var list = [];
      for (var i = Math.max(0, from); i <= Math.min(msgs.length - 1, to); i++) {
        var it = msgs[i];
        if (!it) continue;
        if (opts && opts.hide_state === "unhidden" && it.is_hidden) continue;
        if (opts && opts.role && opts.role !== "all" && it.role !== opts.role) continue;
        list.push({
          message_id: i,
          role: it.role,
          name: it.role === "user" ? ((st.state.settings && st.state.settings.userName) || "旅人") : "伊瑟利亚",
          message: String(it.content || ""),
          is_hidden: !!it.is_hidden,
          swipe_id: 0
        });
      }
      return list;
    },

    setChatMessages: async function (updates) {
      var st = getStore();
      var ch = st && st.activeChat();
      if (!st || !ch || !Array.isArray(updates)) return;

      for (var i = 0; i < updates.length; i++) {
        var u = updates[i];
        if (!u) continue;
        // 首页创角器选择开场白时会触发 { message_id: 0, swipe_id: N }
        // 若当前处于全屏创角大厅，仅记录所选开场白而不中途打断捏人流程！
        if (u.message_id === 0 && u.swipe_id != null && Number(u.swipe_id) > 0) {
          var swipeNum = Number(u.swipe_id);
          if (window.VELLUM && typeof window.VELLUM.isCreationGateOpen === "function" && window.VELLUM.isCreationGateOpen()) {
            if (typeof window.VELLUM.setPendingOpening === "function") {
              window.VELLUM.setPendingOpening(swipeNum);
            }
            continue;
          }
          var ops = (window.ISERIA && window.ISERIA.OPENINGS) || [];
          var op = ops[swipeNum - 1] || ops[0];
          if (op && st.startWithOpening) {
            var keepVars = clone(ch.variables || {});
            await st.startWithOpening(op.id);
            var afterCh = st.activeChat();
            if (afterCh && keepVars && keepVars.主角 && keepVars.主角.基础信息 && keepVars.主角.基础信息.姓名) {
              var merged = Object.assign({}, afterCh.variables || {}, {
                主角: Object.assign({}, (afterCh.variables && afterCh.variables.主角) || {}, keepVars.主角),
                英灵: keepVars.英灵 || (afterCh.variables && afterCh.variables.英灵),
                同伴: Object.assign({}, (afterCh.variables && afterCh.variables.同伴) || {}, keepVars.同伴 || {})
              });
              await st.setChatVariables(merged, afterCh);
            }
            showToast("success", "已切换开场白：「" + op.name + "」", "启程");
          }
          continue;
        }
        var idx = Number(u.message_id);
        if (!isNaN(idx) && idx >= 0 && idx < ch.messages.length) {
          if (typeof u.message === "string" && st.updateMessageMaintext) {
            await st.updateMessageMaintext(idx, u.message);
          }
          if (typeof u.is_hidden === "boolean") {
            ch.messages[idx].is_hidden = u.is_hidden;
            await window.ST.saveChat(ch);
          }
        }
      }
      emit("MESSAGE_UPDATED");
    },

    generateRaw: async function (opts) {
      var ST = window.ST;
      var st = getStore();
      var settings = st && st.state && st.state.settings;
      var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());
      if (!hasApi) {
        if (window.ISERIA_BATTLE_BRIDGE && opts && opts.ordered_prompts &&
            opts.ordered_prompts.some(function (p) { return String(p.content || "").indexOf("战斗主持人") >= 0; })) {
          return window.ISERIA_BATTLE_BRIDGE.generateRaw(opts);
        }
        throw new Error("尚未配置 API Key，请先点击顶栏「设置与接口」填写密钥。");
      }
      var messages = [];
      if (opts && Array.isArray(opts.ordered_prompts)) {
        opts.ordered_prompts.forEach(function (m) {
          if (typeof m === "string") return;
          if (m && m.content) messages.push({ role: m.role || "system", content: String(m.content) });
        });
      }
      if (opts && opts.user_input) {
        messages.push({ role: "user", content: String(opts.user_input) });
      }
      var router = ST.createApiRouter(settings.api);
      var collected = "";
      await ST.sendStream(router, {
        task: "story",
        messages: messages,
        sampling: typeof st.samplingParams === "function" ? st.samplingParams(settings) : undefined,
        onChunk: function (delta) { collected += delta; }
      });
      return collected;
    },

    getWorldbook: async function (name) {
      var st = getStore();
      var books = (st && st.state && st.state.lorebooks) || [];
      // 原卡英灵殿先查 3.4 再查无版本名，网页以启用中的实际世界书为准。
      if (name === "伊瑟利亚3.4" || name === "伊瑟利亚") {
        var ids = new Set(st?.state?.settings?.activeLorebookIds || []);
        books = books.filter(b => ids.has(b.id));
        var current = books.find(b => (b.entries || []).some(e => /^英灵\//.test(e.comment || e.name || "")));
        if (current) { books = [current]; name = null; }
      }
      var entries = [];
      books.forEach(function (b) {
        (b.entries || []).forEach(function (e, idx) {
          if (name && (b.name || "伊瑟利亚") !== name) return;
          entries.push({
            uid: e.uid != null ? e.uid : idx,
            name: e.comment || e.name || "",
            comment: e.comment || e.name || "",
            content: e.content || "",
            enabled: !e.disable && e.enabled !== false,
            keys: e.keys || []
          });
        });
      });
      return entries;
    },

    getWorldbookNames: function () {
      var st = getStore();
      var books = (st && st.state && st.state.lorebooks) || [];
      return books.map(function (b) { return b.name || "伊瑟利亚"; });
    },

    getCharWorldbookNames: function () {
      var names = bridge.getWorldbookNames();
      return { primary: names[0] || "伊瑟利亚", additional: names.slice(1) };
    },

    injectPrompts: function (list, opts) {
      var st = getStore();
      (list || []).forEach(function (item) {
        if (!item || !item.content) return;
        if (opts && opts.once) {
          if (st && st.queueOnceSystemPrompt) st.queueOnceSystemPrompt(item.id, item.content, item.role || "system");
        } else {
          var key = item.id || ("inj_" + Object.keys(persistentPrompts).length);
          persistentPrompts[key] = { id: key, role: item.role || "system", content: String(item.content) };
        }
      });
    },

    uninjectPrompts: function (ids) {
      (ids || []).forEach(function (id) { delete persistentPrompts[id]; });
    },

    triggerSlash: async function (cmd) {
      var s = String(cmd || "").trim();
      var mSend = s.match(/^\/send\s+([\s\S]+)$/i);
      if (mSend) {
        var st = getStore();
        if (st && st.sendGameMessage) return st.sendGameMessage(mSend[1].trim());
      }
      showToast("info", "已收到指令：" + s.slice(0, 60), "系统");
    },

    eventOn: on,
    eventOnce: once,
    eventEmit: emit,
    eventRemoveListener: function (ev, cb) { if (listeners[ev]) listeners[ev].delete(cb); },
    toast: showToast
  };

  /* 监听原卡状态栏发出的「产业结算_手动处理」事件 */
  on("产业结算_手动处理", function () {
    showToast("info", "产业周期补结算信号已接收，正在按当前圣光历日期核对。", "产业结算");
  });

  /* 同时暴露为主宿主桥与战斗轮桥（统一真源） */
  window.ST_HOST_BRIDGE = bridge;
  if (!window.ISERIA_BATTLE_BRIDGE) window.ISERIA_BATTLE_BRIDGE = bridge;

  /* 同步给主窗口原生全局（供直接挂载在主窗口的五大原版 Vue 源码透明调用） */
  window.getAllVariables = function () { return bridge.getAllVariables(); };
  window.getVariables = function (opt) { return bridge.getVariables(opt); };
  window.replaceVariables = function (v, opt) { return bridge.replaceVariables(v, opt); };
  window.updateVariablesWith = function (fn, opt) { return bridge.updateVariablesWith(fn, opt); };
  window.insertOrAssignVariables = function (p, opt) { return bridge.insertOrAssignVariables(p, opt); };
  window.tavern_events = {
    MESSAGE_RECEIVED: "MESSAGE_RECEIVED",
    MESSAGE_SENT: "MESSAGE_SENT",
    MESSAGE_UPDATED: "MESSAGE_UPDATED",
    MESSAGE_DELETED: "MESSAGE_DELETED",
    MESSAGE_SWIPED: "MESSAGE_SWIPED",
    CHAT_CHANGED: "CHAT_CHANGED",
    CHAT_COMPLETION_PROMPT_READY: "CHAT_COMPLETION_PROMPT_READY",
    GENERATION_STARTED: "GENERATION_STARTED",
    GENERATION_ENDED: "GENERATION_ENDED"
  };
  window.SillyTavern = {
    getCurrentChatId: function () {
      var st = getStore();
      return (st && st.state && st.state.activeChatId) || "default_chat";
    },
    getContext: function () {
      var st = getStore();
      var ch = st && st.activeChat();
      return {
        chatId: (st && st.state && st.state.activeChatId) || "default_chat",
        chat: (ch && ch.messages) || [],
        name1: (st && st.state && st.state.settings && st.state.settings.userName) || "旅人",
        name2: "伊瑟利亚"
      };
    }
  };
  window.getLastMessageId = function () { return bridge.getLastMessageId(); };
  window.getChatMessages = function (r, o) { return bridge.getChatMessages(r, o); };
  window.setChatMessages = function (u, o) { return bridge.setChatMessages(u, o); };
  window.generateRaw = function (o) { return bridge.generateRaw(o); };
  window.getWorldbook = function (n) { return bridge.getWorldbook(n); };
  window.getWorldbookNames = function () { return bridge.getWorldbookNames(); };
  window.getCharWorldbookNames = function () { return bridge.getCharWorldbookNames(); };
  window.injectPrompts = function (l, o) { return bridge.injectPrompts(l, o); };
  window.uninjectPrompts = function (ids) { return bridge.uninjectPrompts(ids); };
  window.triggerSlash = function (c) { return bridge.triggerSlash(c); };
  window.eventOn = function (e, cb) { return bridge.eventOn(e, cb); };
  window.eventOnce = function (e, cb) { return bridge.eventOnce(e, cb); };
  window.eventEmit = function () { return bridge.eventEmit.apply(bridge, arguments); };
  window.eventRemoveListener = function (e, cb) { return bridge.eventRemoveListener(e, cb); };
  window.Mvu = {
    events: {
      VARIABLE_UPDATE_ENDED: "VARIABLE_UPDATE_ENDED",
      SINGLE_VARIABLE_UPDATED: "SINGLE_VARIABLE_UPDATED"
    },
    getMvuData: function (o) { return bridge.getMvuData(o); },
    setMvuVariable: function (d, p, v) { return bridge.setMvuVariable(d, p, v); },
    replaceMvuData: function (d, o) { return bridge.replaceVariables(d, o); }
  };
  window.toastr = {
    success: function (m, t) { bridge.toast("success", m, t); },
    error: function (m, t) { bridge.toast("error", m, t); },
    info: function (m, t) { bridge.toast("info", m, t); },
    warning: function (m, t) { bridge.toast("warn", m, t); }
  };
  window.TavernHelper = {
    getAllVariables: window.getAllVariables,
    getVariables: window.getVariables,
    replaceVariables: window.replaceVariables,
    updateVariablesWith: window.updateVariablesWith,
    insertOrAssignVariables: window.insertOrAssignVariables,
    getLastMessageId: window.getLastMessageId,
    getChatMessages: window.getChatMessages,
    setChatMessages: window.setChatMessages,
    generateRaw: window.generateRaw,
    getWorldbook: window.getWorldbook,
    getWorldbookNames: window.getWorldbookNames,
    getCharWorldbookNames: window.getCharWorldbookNames,
    injectPrompts: window.injectPrompts,
    uninjectPrompts: window.uninjectPrompts,
    triggerSlash: window.triggerSlash,
    eventOn: window.eventOn,
    eventOnce: window.eventOnce,
    eventEmit: window.eventEmit
  };
})();
