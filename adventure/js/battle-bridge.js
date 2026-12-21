/* ============================================================
   伊瑟利亚大陆 Web 端 — 原卡「战斗轮」1:1 宿主桥接层
   将 yiseliya-check/src/战斗轮 的全部 SillyTavern 宿主接口
   透明桥接到 window.ST.store / ST.sendStream / window.APP
   ============================================================ */
(function () {
  "use strict";

  var STATIC_AVATAR_MAP = {
    "赛菲": "assets/companions/sephi.webp",
    "洛伦兹": "assets/companions/lorenz.webp",
    "米拉": "assets/companions/mira.webp",
    "皮平": "assets/companions/pipin.webp",
    "阿奎娅": "assets/companions/aquia.webp",
    "达芙妮": "assets/companions/daffny.webp",
    "杜拉": "assets/companions/dulla.webp",
    "维娅拉": "assets/companions/viara.webp",
    "莉莉丝": "assets/heroes/lilith.webp",
    "雷恩": "assets/heroes/rain.webp",
    "索菲亚": "assets/heroes/sophia.webp",
    "伊莉丝": "assets/heroes/iris.webp",
    "艾莉卡": "assets/heroes/erika.webp",
    "伊莉雅": "assets/heroes/ilya.webp",
    "柯莉": "assets/heroes/kori.webp",
    "莱耶夫": "assets/heroes/lyef.webp",
    "阿斯莫德": "assets/heroes/asmode.webp",
    "莉莉娅": "assets/heroes/lilia.webp",
    "夏提拉": "assets/heroes/shatila.webp",
    "索里昂": "assets/heroes/solion.webp",
    "梅贝尔": "assets/heroes/mabel.webp",
    "爱丽丝": "assets/heroes/alice.webp",
    "魔王·奥姆尼斯": "assets/demon/phase1.webp",
    "奥姆尼斯": "assets/demon/phase1.webp",
    "深渊斥候": "assets/battle/enemies/humanoid.webp",
    "魔潮魔狼": "assets/battle/enemies/beast.webp",
    "灰烬骷髅": "assets/battle/enemies/undead.webp"
  };

  function withAvatarMap(vars) {
    var out = Object.assign({}, vars || {});
    var map = Object.assign({}, STATIC_AVATAR_MAP, out.$avatarMap || {});
    if (window.ISERIA && Array.isArray(window.ISERIA.HEROES)) {
      window.ISERIA.HEROES.forEach(function (h) {
        if (h && h.name && h.img && !map[h.name]) map[h.name] = h.img;
      });
    }
    var pcName = out.主角 && out.主角.基础信息 && out.主角.基础信息.姓名;
    if (pcName && !map[pcName]) map[pcName] = "assets/npc/lance.webp";
    out.$avatarMap = map;
    return out;
  }

  /**
   * 离线演武兜底推演（当用户尚未配置 API Key 时启用）：
   * 严格按原卡 BATTLE_RULES 输出格式返回，完整走通战斗轮的掷骰、calc 宏、扣血、先攻推进与胜利收口！
   */
  function simulateOfflineBattleReply(userInput) {
    var store = window.ST && window.ST.store;
    var chat = store && store.activeChat();
    var vars = (chat && chat.variables) || {};
    var snap = (vars.$flags && vars.$flags.战斗快照) || {};
    var enemiesObj = snap.enemies || {};
    var aliveEnemies = Object.keys(enemiesObj).filter(function (k) {
      var e = enemiesObj[k];
      return e && (Number(e.hp && e.hp[0]) || 0) > 0;
    });
    var target = aliveEnemies[0] || "敌方目标";
    var enemyData = enemiesObj[target] || { hp: [40, 40], def: 12 };
    var pcName = "主角";
    var pcSnap = snap.friendlies?.主角 || snap.friendlies?.[pcName] || {};
    var stat = vars.主角?.基础状态 || {};
    function amount(k,i) {
      return Number(pcSnap[k.toLowerCase()]?.[i] ?? pcSnap.基础状态?.[k]?.[i?'最大':'当前'] ?? stat[k]?.[i?'最大':'当前'] ?? 0);
    }
    var pcHp=amount('HP',0), pcHpMax=amount('HP',1);
    var text = String(userInput || "").trim();
    var isHeroGuard = /【羁绊援护】/.test(text);
    var isHeroRes = /【英灵残响】/.test(text);
    var isHeroUlt = /【英灵奥义】/.test(text);
    var spVars = vars.英灵 || {};
    var bondLv = Math.min(4, Math.floor((Number(spVars.羁绊值 != null ? spVars.羁绊值 : spVars.契约度) || 0) / 25));
    var isHeal = isHeroGuard || /药水|药剂|治疗|防御|格挡|闪避|观察/.test(text);
    var isSkill = isHeroUlt || isHeroRes || /使用【|奥义|战技|斩|火球|圣光/.test(text);
    var lines = [];
    lines.push("<output>");
    lines.push("【第 " + (Number(snap.round) || 1) + " 轮 · " + pcName + " 的回合（本地演武推演）】");
    const named=text.match(/使用【([^】]+)】/);
    if(named && !isHeroGuard && !isHeroRes && !isHeroUlt) {
      const matches=window.EncounterView.skills(vars.主角).filter(x=>x.name===named[1]);
      const ability=matches[0];
      const fee=ability?.cost.match(/^(SP|MP)\s*(\d+)$/);
      if(matches.length!==1 || ability.passive || !fee || !Number.isSafeInteger(+fee[2]))
        throw Error('本地演武仅支持明确单一 SP 或 MP 费用的主动技。此招请交由战斗主持人裁定。');
      const k=fee[1], before=amount(k,0), cost=+fee[2];
      if(!Number.isFinite(before)||before<cost)throw Error(k+' 不足，未施放。');
      lines.push('状态变更：主角 '+k+' '+before+' -> '+(before-cost)+'/'+amount(k,1));
      lines.push('本地演武仅模拟基础攻防，不自动执行自定义特效。');
      isHeal=/治疗|治愈|回复/.test(ability.name);
    }
    if (isHeal) {
      var healAmt = isHeroGuard ? (16 + bondLv * 8) : 18;
      var nextHp = Math.min(pcHpMax, pcHp + healAmt);
      lines.push(isHeroGuard
        ? ("英灵「" + (spVars.名称 || "同行英灵") + "」回应羁绊展开护佑（档位加成 +" + (bondLv * 8) + "），为你挡下余波并抚平伤势。")
        : ("你稳住呼吸执行动作「" + text + "」，周身防势收紧，伤势有所缓和。"));
      lines.push("状态变更：" + pcName + " HP " + pcHp + " -> " + nextHp);
    } else {
      var dmg = isHeroUlt
        ? (34 + bondLv * 10 + Math.floor(Math.random() * 14))
        : (isHeroRes
          ? (20 + bondLv * 5 + Math.floor(Math.random() * 12))
          : (isSkill ? (16 + Math.floor(Math.random() * 14)) : (10 + Math.floor(Math.random() * 10))));

      var curEnemyHp = Number(enemyData.hp && enemyData.hp[0]) || 40;
      var nextEnemyHp = Math.max(0, curEnemyHp - dmg);
      lines.push(isHeroUlt
        ? ("英灵「" + (spVars.名称 || "同行英灵") + "」解放全盛残响奥义，金色星辉贯穿 " + target + "！")
        : (isHeroRes
          ? ("你与英灵「" + (spVars.名称 || "同行英灵") + "」残响共鸣，招式附带羁绊增幅直取 " + target + "！")
          : ("你果断施展「" + (text || "挥剑斩击") + "」，直取 " + target + " 要害！")));
      lines.push("本地演武：模拟命中 · 防御 " + (Number(enemyData.def) || 12) + "  ->  命中！");
      lines.push("模拟伤害：造成 " + dmg + " 点伤害");
      lines.push("状态变更：" + target + " HP " + curEnemyHp + " -> " + nextEnemyHp);
      if (nextEnemyHp > 0) {
        var eDmg = 4 + Math.floor(Math.random() * 7);
        var nextPcHp = pcHp > 0 ? Math.max(1, pcHp - eDmg) : 0;
        lines.push("");
        lines.push("【" + target + " 的回合】");
        lines.push(target + " 趁隙反扑，凶猛的攻势划过你的防线！");
        lines.push("模拟反击：擦伤命中，造成 " + eDmg + " 点伤害");
        lines.push("状态变更：" + pcName + " HP " + pcHp + " -> " + nextPcHp);
      } else {
        lines.push("");
        lines.push(target + " 发出最后一声低嚎，轰然倒地失去战斗能力！");
      }
    }
    lines.push("（提示：当前为未配置 API Key 的本地演武推演；在左侧「设置」填入 API Key 后将自动切换为真实 LLM 静默推演）");
    lines.push("</output>");
    return Promise.resolve(lines.join("\n"));
  }

  window.ISERIA_BATTLE_BRIDGE = {
    getAllVariables: function () {
      var store = window.ST && window.ST.store;
      var chat = store && store.activeChat();
      var vars = (chat && chat.variables) || (window.ST && window.ST.initialStatData ? window.ST.initialStatData() : {});
      return { stat_data: withAvatarMap(vars) };
    },

    getMvuData: function (opt) {
      var store = window.ST && window.ST.store;
      var chat = store && store.activeChat();
      if (!chat) return { stat_data: withAvatarMap({}) };
      var mid = opt && opt.message_id;
      var msgs = chat.messages || [];
      if (typeof mid === "number" && mid >= 0 && mid < msgs.length - 1 && msgs[mid] && msgs[mid].variablesAfter) {
        /* 仅当该历史楼层已非当前进行中战斗时读历史快照；否则一律读最新实时变量 */
        var activeSnap = chat.variables && chat.variables.$flags && chat.variables.$flags.战斗快照;
        if (!activeSnap || activeSnap._msgId !== mid) {
          return { stat_data: withAvatarMap(msgs[mid].variablesAfter) };
        }
      }
      return { stat_data: withAvatarMap(chat.variables || {}) };
    },

    updateVariablesWith: function (fn) {
      var store = window.ST && window.ST.store;
      if (!store || typeof store.mutateVariablesSilent !== "function") return;
      return store.mutateVariablesSilent(fn);
    },

    generateRaw: async function (opts) {
      var ST = window.ST;
      var store = ST && ST.store;
      var settings = store && store.state && store.state.settings;
      var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());
      if (!hasApi) {
        return simulateOfflineBattleReply(opts && opts.user_input);
      }
      var messages = [];
      if (opts && Array.isArray(opts.ordered_prompts)) {
        opts.ordered_prompts.forEach(function (m) {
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
        sampling: typeof store.samplingParams === "function" ? store.samplingParams(settings) : undefined,
        onChunk: function (delta) { collected += delta; }
      });
      return collected;
    },

    getLastMessageId: function () {
      var store = window.ST && window.ST.store;
      var chat = store && store.activeChat();
      return chat && Array.isArray(chat.messages) ? Math.max(0, chat.messages.length - 1) : 0;
    },

    getChatMessages: function (range) {
      var store = window.ST && window.ST.store;
      var chat = store && store.activeChat();
      var msgs = (chat && chat.messages) || [];
      var m = String(range || "").match(/^(\d+)-(\d+)$/);
      var from = m ? Number(m[1]) : 0;
      var to = m ? Number(m[2]) : msgs.length - 1;
      return msgs.slice(from, to + 1).map(function (item) {
        return { role: item.role, message: item.content };
      });
    },

    getWorldbook: async function () {
      var store = window.ST && window.ST.store;
      var books = (store && store.state && store.state.lorebooks) || [];
      var entries = [];
      books.forEach(function (b) {
        (b.entries || []).forEach(function (e) {
          entries.push({
            name: e.comment || e.name || "",
            content: e.content || ""
          });
        });
      });
      return entries;
    },

    injectPrompts: function (list) {
      var store = window.ST && window.ST.store;
      if (!store || typeof store.queueOnceSystemPrompt !== "function") return;
      (list || []).forEach(function (item) {
        if (item && item.content) {
          store.queueOnceSystemPrompt(item.id, item.content, item.role || "system");
        }
      });
    },

    eventOn: function (_ev, cb) {
      var store = window.ST && window.ST.store;
      if (!store || typeof store.onVariablesSilent !== "function") return function () {};
      return store.onVariablesSilent(cb);
    },

    toast: function (type, msg, title) {
      if (window.VELLUM && typeof window.VELLUM.toast === "function") {
        window.VELLUM.toast(title || "战斗轮", msg, type === "error" ? "danger" : type);
      } else if (window.APP && typeof window.APP.toast === "function") {
        window.APP.toast({ type: type === "error" ? "danger" : type, title: title || "战斗轮", msg: msg });
      }
    }
  };
})();
