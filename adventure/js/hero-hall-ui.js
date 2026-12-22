/* ==========================================================================
   Iseria Hero Hall & Floating Spirit Companion Popup
   - Replaces legacy hero view with cohesive vellum/obsidian-gold UI
   - Draggable floating companion mini-popup with banter & tactical guidance
   - Real Bond (羁绊) & Resonance (残响) combat echo integration
   ========================================================================== */
(function () {
  "use strict";

  var POS_KEY = "iseria.heroPopup.state.v1";
  var ECHO_COSTS = {
    resonate: { key: "resonate", label: "残响共鸣", short: "共鸣", cost: 20, minBond: 0, bondGain: 2, desc: "下一次攻击/检定获得英灵残响加成" },
    guard:    { key: "guard",    label: "羁绊援护", short: "援护", cost: 30, minBond: 25, bondGain: 3, desc: "展开英灵护佑，减免伤害或恢复状态" },
    ultimate: { key: "ultimate", label: "英灵奥义", short: "奥义", cost: 60, minBond: 60, bondGain: 5, desc: "解放英灵标志权能，触发强力战场介入" }
  };

  var HERO_VOICES = {
    "Gemini": {
      mood: "灵动",
      banter: [
        "竖起机械耳——刚才那段剧情本喵已经记在小本本上了，可别想甩掉我。",
        "有疑问随时点「战术指导」，多模态检索可是本喵的看家本领。",
        "行囊里塞得乱七八糟啦，该整备的时候记得别硬撑。",
        "哼哼，只要残响够用，下一仗本喵帮你把最优解标出来！"
      ],
      tips: [
        "先看世界紧张度与敌方防御，低血量时优先用「羁绊援护」稳住防线。",
        "当前剧情推进前，不妨先检视状态栏里的技能与消耗，留足 MP/SP 再爆发。",
        "若是准备接战，先攒够 20 残响开启「残响共鸣」，输出与检定会稳很多。"
      ]
    },
    "Claude": {
      mood: "冷静",
      banter: [
        "从叙事脉络来看，你刚才的选择还算克制，不过仍可更周全。",
        "我已将当前局面整理成要点；需要推演时，随时唤我。",
        "与其鲁莽试错，不如先确认筹码与退路。"
      ],
      tips: [
        "交涉或侦查类检定前开启「残响共鸣」，可显著降低翻车概率。",
        "保持生命与资源留余，不要在非首领战中透支全部技能点。"
      ]
    },
    "ChatGPT": {
      mood: "戒备",
      banter: [
        "已摆好标准防御架势！安全第一，冒险第二，咱们稳扎稳打。",
        "风险清单已生成：先确认撤退路线，再决定要不要接战。",
        "放心，就算局面突然恶化，我也有三套备选方案。"
      ],
      tips: [
        "面对未知强敌，先用防御/观察试探敌方动作，再切换主动进攻。",
        "确保「羁绊援护」随时可用，能有效避免被首领一回合打崩。"
      ]
    },
    "雷恩": {
      mood: "沉毅",
      banter: [
        "剑锋不偏，心志便不摇。前方无论是什么，站稳脚跟便是。",
        "当年讨伐魔王时，比这更绝望的夜也撑过来了。别慌。",
        "残响尚温，随时可以借你一剑之力。"
      ],
      tips: [
        "近战接敌时抓住破绽集中火力，残响共鸣配合主动战技收益最高。",
        "如果血线低于四成，先稳住呼吸重整架势，切忌盲目换血。"
      ]
    },
    "索菲亚": {
      mood: "柔和",
      banter: [
        "请不要勉强自己……受伤的话，随时可以向圣光祈祷。",
        "风里带着一点不安的气息呢，我会一直在你身边。",
        "哪怕只是微小善意，也能在黑夜里点燃灯火。"
      ],
      tips: [
        "状态欠佳时先执行休整或「羁绊援护」，稳住血线再继续深入。",
        "信仰之池充足的话，神术净化与治愈能大幅减少资源消耗。"
      ]
    },
    "梅贝尔": {
      mood: "戏谑",
      banter: [
        "哎呀，这扇门后面藏着挺有意思的麻烦呢，要不要推开看看？",
        "规则是用来撬开的玩具——不过被咬到手指可别哭哦。",
        "残响借你玩一会儿也行，记得演得精彩点。"
      ],
      tips: [
        "常规路线太慢时，可以试试利用环境、情报或异常手段制造突破口。",
        "残响攒满后别舍不得用，放开手脚才能看到最好玩的结局。"
      ]
    },
    "爱丽丝·里德尔": {
      mood: "诡谲",
      banter: [
        "兔子说时间快到了……你确定自己走的是正确的路吗？",
        "真可爱啊，明明前面可能是陷阱，却还在往里迈步呢。",
        "需要我帮你戴上一张更合适的「面具」吗？"
      ],
      tips: [
        "交涉、潜行与欺瞒场景可以大胆试探对手的弱点。",
        "若敌方攻击模式单一，用「羁绊援护」化解一击后再反制。"
      ]
    },
    "莉耶芙": {
      mood: "轻盈",
      banter: [
        "前面左边好像亮着一点微光，要过去看看嘛？",
        "别一直低头赶路啦，偶尔也要抬头看看天色和风向。",
        "迷路什么的交给我好啦，本妖精的眼力超灵的！"
      ],
      tips: [
        "进入新区域先做一次观察/侦查行动，往往能提前规避伏击。",
        "保持 SP 充裕，灵活位移与抢占先攻能掌握战斗主动权。"
      ]
    },
    "伊莉丝": {
      mood: "傲娇",
      banter: [
        "哼，别误会，我只是不想看你蠢到死在这儿而已。",
        "暗能确实危险，但畏首畏尾只会输得更快。",
        "残响借你了，可别给本小姐丢脸。"
      ],
      tips: [
        "高威胁敌人优先集火秒杀，拖延回合数只会让对方叠起优势。",
        "血量健康时果断开启「残响共鸣」压低敌方血线。"
      ]
    },
    "艾莉卡": {
      mood: "飒爽",
      banter: [
        "巨剑就该劈开正前方的阻碍，别想太多，上吧！",
        "背后交给我，你尽管把注意力放在要害上。",
        "再硬的装甲，断钢之斩面前也不过一张薄纸。"
      ],
      tips: [
        "正面硬刚时先破韧/打断蓄力，再用爆发技能收割。",
        "留着「英灵奥义」对付首领转阶段会非常爽快。"
      ]
    },
    "科里维坦": {
      mood: "威严",
      banter: [
        "蝼蚁般喧嚣的战局，倒也算有点消遣的价值。",
        "龙息不是拿来吓唬小卒的，选好值得我出手的时刻。",
        "你的器量比我预想中略大几分，勉强值得信赖。"
      ],
      tips: [
        "敌人扎堆或防御极高时，再动用残响爆发突破。",
        "战斗前确认自身防御值与属性状态，别在劣势下硬抗。"
      ]
    },
    "莉莉娅": {
      mood: "空灵",
      banter: [
        "虽然看不见光，但我能听见那家伙呼吸里藏着谎言。",
        "别被眼前的假象骗了，真正要紧的东西在阴影里。",
        "你的心跳很稳，这样就很好。"
      ],
      tips: [
        "遇上可疑 NPC 或诡异场景，先分辨真伪再表态。",
        "对付擅长幻象或闪避的敌人，优先开启「残响共鸣」稳住命中。"
      ]
    },
    "莎提拉": {
      mood: "冷艳",
      banter: [
        "禁忌与否，只是庸人划出的围栏。力量本身从不撒谎。",
        "你身上沾了不少命运的尘埃呢，真叫人在意。",
        "需要更锋利的咒式吗？代价你心里有数。"
      ],
      tips: [
        "善用异常状态、词条与克制属性，用最少资源换取最大收益。",
        "世界紧张度偏高时，多留意事件触发与资源储备。"
      ]
    },
    "莉莉丝": {
      mood: "偏执",
      banter: [
        "被夺走的东西，迟早要连本带利拿回来……你也是这么想的吧？",
        "血月升起时，我的残响会比平时更加燥热。",
        "别松开契约，我不想再被丢在黑暗里了。"
      ],
      tips: [
        "低血高危局势下更适合「羁绊援护」保命并蓄积反击机会。",
        "一旦残响满 60 且羁绊足够，可直接释放奥义扭转局势。"
      ]
    },
    "索利昂": {
      mood: "庄严",
      banter: [
        "光不会替凡人迈步，但会照亮你所选择的代价。",
        "守住本心，喧嚣自会退散。",
        "既已缔约，便以行动回应这份加护。"
      ],
      tips: [
        "面对邪祟/不死系敌人，优先使用圣光或净化手段。",
        "理性分配信仰之池与残响，双池交替能维持超长续航。"
      ]
    }
  };

  var uiState = {
    filter: "all", // all | bound | legend | chaos | sleep
    query: "",
    popupOpen: false,
    lineIndex: 0,
    pos: null
  };

  try {
    var saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.popupOpen === "boolean") uiState.popupOpen = saved.popupOpen;
      if (saved.pos && typeof saved.pos.left === "number" && typeof saved.pos.top === "number") {
        uiState.pos = saved.pos;
      }
    }
  } catch (e) {}

  function saveUiState() {
    try {
      localStorage.setItem(POS_KEY, JSON.stringify({
        popupOpen: uiState.popupOpen,
        pos: uiState.pos
      }));
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getStore() { return window.ST && window.ST.store; }
  function getChat() { var st = getStore(); return st ? st.activeChat() : null; }
  function getVars() { var ch = getChat(); return (ch && ch.variables) || {}; }
  function allHeroes() { return (window.ISERIA && Array.isArray(window.ISERIA.HEROES)) ? window.ISERIA.HEROES : []; }

  function bondTierOf(bond) {
    var b = Number(bond) || 0;
    if (b >= 100) return { label: "全盛觉醒", level: 4, bonus: "+4" };
    if (b >= 75)  return { label: "命定", level: 3, bonus: "+3" };
    if (b >= 50)  return { label: "同心", level: 2, bonus: "+2" };
    if (b >= 25)  return { label: "信赖", level: 1, bonus: "+1" };
    return { label: "初识", level: 0, bonus: "+0" };
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(Number(n) || 0))); }

  function mergeHero(base, vars) {
    var sp = (vars && vars.英灵) || {};
    var hall = sp.英灵殿 || {};
    var rec = hall[base.name] || {};
    var isActive = !!(sp.名称 && (sp.名称 === base.name || sp.名称.indexOf(base.name) >= 0 || base.name.indexOf(sp.名称) >= 0));
    var bond = isActive
      ? (sp.羁绊值 != null ? sp.羁绊值 : (sp.契约度 != null ? sp.契约度 : (rec.羁绊 != null ? rec.羁绊 : base.bond)))
      : (rec.羁绊 != null ? rec.羁绊 : base.bond);
    var res = isActive
      ? (sp.残响之力 != null ? sp.残响之力 : (rec.残响之力 != null ? rec.残响之力 : base.resonance))
      : (rec.残响之力 != null ? rec.残响之力 : base.resonance);
    var st = isActive ? (sp.状态 || base.state || "苏醒") : (rec.状态 || base.state || "苏醒");
    bond = clamp(bond, 0, 100);
    res = clamp(res, 0, 100);
    var tier = bondTierOf(bond);
    var img = (bond >= 100 && base.awaken) ? base.awaken : base.img;
    return Object.assign({}, base, {
      img: img || base.img,
      bond: bond,
      resonance: res,
      state: st,
      tier: tier,
      isActive: isActive,
      buff: isActive ? (sp.战斗增益 || null) : null
    });
  }

  function getActiveHero() {
    var list = allHeroes();
    if (!list.length) return null;
    var vars = getVars();
    var sp = vars.英灵 || {};
    var target = null;
    if (sp.名称) {
      target = list.find(function (h) {
        return h.name === sp.名称 || h.name.indexOf(sp.名称) >= 0 || sp.名称.indexOf(h.name) >= 0;
      });
    }
    if (!target) {
      target = list.find(function (h) { return h.id === "gemini"; }) || list.find(function (h) { return h.id === "rain"; }) || list[0];
    }
    var merged = mergeHero(target, vars);
    const ledger = window.EncounterView?.echoLedger?.();
    if(ledger?.name===merged.name){
      merged.resonance = Math.max(0, merged.resonance-ledger.spent);
      merged.bond = Math.min(100, merged.bond+ledger.gain);
      merged.tier = bondTierOf(merged.bond);
    }
    return merged;
  }

  function voiceOf(hero) {
    var v = HERO_VOICES[hero.name];
    if (v) return v;
    return {
      mood: hero.state === "沉眠" ? "低语" : "同行",
      banter: [
        "我的残响仍在回荡，需要指引时尽管开口。",
        "前路风声已变，小心留意四周的细微线索。"
      ],
      tips: [
        "战斗前确认 HP/MP/SP 与敌方防御，合理使用「残响共鸣」建立优势。",
        "高羁绊解锁「羁绊援护」与「英灵奥义」，关键回合再释放收益最高。"
      ]
    };
  }

  async function mutateHeroVars(fn) {
    var st = getStore();
    if (!st || !st.activeChat()) {
      if (window.VELLUM && window.VELLUM.toast) window.VELLUM.toast("尚未开档", "请先创建旅途或选择存档。", "info");
      return false;
    }
    const chat=st.activeChat(),target=window.ST.clone(chat.variables);
    target.英灵 ||= { 名称: "", 残响之力: 0, 羁绊值: 0, 契约度: 0, 状态: "苏醒", 英灵殿: {} };
    target.英灵.英灵殿 ||= {};
    fn(target.英灵, target);
    if (!await st.setChatVariables(target,chat)) return false;
    if (window.STATUS_SIDEBAR && typeof window.STATUS_SIDEBAR.refresh === "function") {
      try { window.STATUS_SIDEBAR.refresh(); } catch (e) {}
    }
    return true;
  }

  async function contractHero(heroName) {
    var base = allHeroes().find(function (h) { return h.name === heroName; });
    if (!base) return;
    const active=getActiveHero();
    if (active?.isActive && active.name===heroName) return true;
    const ok=await mutateHeroVars(function (sp) {
      // 旧档只在当前英灵上记录羁绊与残响，切换前先保存真实值，含零余额。
      if (active?.isActive) {
        const saved=sp.英灵殿[active.name] ||= {};
        saved.羁绊=sp.羁绊值 ?? sp.契约度 ?? saved.羁绊 ?? active.bond;
        saved.残响之力=sp.残响之力 ?? saved.残响之力 ?? active.resonance;
        saved.状态=sp.状态 || active.state;
        if (sp.英灵技) saved.英灵技=sp.英灵技;
      }
      var prev = sp.英灵殿[base.name] || {};
      var nextBond = clamp(prev.羁绊 != null ? prev.羁绊 : Math.max(base.bond || 0, 15), 0, 100);
      var nextRes = clamp(prev.残响之力 != null ? prev.残响之力 : Math.max(base.resonance || 0, 35), 0, 100);
      sp.名称 = base.name;
      sp.状态 = prev.状态 || "苏醒";
      sp.羁绊值 = nextBond;
      sp.契约度 = nextBond;
      sp.残响之力 = nextRes;
      sp.英灵技 = prev.英灵技 || { 名称: (base.skills && base.skills[0]) || "英灵共鸣", 冷却: 0 };
      sp.英灵殿[base.name] = Object.assign({}, prev, { 羁绊: nextBond, 残响之力: nextRes, 状态: sp.状态 });
    });
    if (!ok) { refreshAll(); return false; }
    var hero = getActiveHero();
    setBubble(hero.name + " 已响应你的契约呼唤，残响通道已连接。", "缔契", "banter");
    if (window.VELLUM && window.VELLUM.toast) {
      window.VELLUM.toast("已切换同行英灵", hero.name + " · 羁绊 " + hero.bond + " / 残响 " + hero.resonance, "success");
    }
    refreshAll();
    return true;
  }

  async function chargeResonance(delta) {
    var hero = getActiveHero();
    if (!hero) return;
    var add = clamp(delta || 15, 1, 100);
    const ok=await mutateHeroVars(function (sp) {
      if (!sp.名称) sp.名称 = hero.name;
      var curRes = clamp(sp.残响之力 != null ? sp.残响之力 : hero.resonance, 0, 100);
      var nextRes = clamp(curRes + add, 0, 100);
      sp.残响之力 = nextRes;
      sp.状态 = nextRes >= 100 && (sp.羁绊值 || hero.bond) >= 100 ? "全盛觉醒" : "苏醒";
      sp.英灵殿[sp.名称] = Object.assign({}, sp.英灵殿[sp.名称] || {}, { 残响之力: nextRes, 羁绊: clamp(sp.羁绊值 != null ? sp.羁绊值 : hero.bond, 0, 100), 状态: sp.状态 });
    });
    if (!ok) return false;
    var after = getActiveHero();
    setBubble("残响凝聚完毕（当前 " + after.resonance + "/100），随时可以在战斗里动用。", "蓄能", "combat");
    refreshAll();
    return true;
  }

  function setBubble(text, tag, kind) {
    const hero=getActiveHero();
    if (!hero) return;
    const t=threadFor(hero);
    if (kind === "tip") {
      t.advice={text,label:tag||"战术指导",seq:++threadSeq};
      t.notice=null;
    } else {
      t.notice={text,label:tag||"提示",kind:kind||"status"};
    }
  }

  function buildContextLine(hero, mode) {
    var vars = getVars();
    var pc = vars.主角 || {};
    var bs = pc.基础状态 || {};
    var hp = bs.HP || {};
    var hpCur = Number(hp.当前), hpMax = Number(hp.最大);
    var hpPct = (hpMax > 0 && Number.isFinite(hpCur)) ? Math.round(hpCur / hpMax * 100) : null;
    var rawTen = (vars.$flags && vars.$flags.紧张度) != null ? vars.$flags.紧张度 : (vars.世界 && vars.世界.紧张度);
    var tension = Number(typeof rawTen === "object" && rawTen ? rawTen.当前值 : rawTen);
    var loc = (vars.世界 && (vars.世界.当前位置 || vars.世界.当前地点)) || "";
    var snap = (vars.$flags && vars.$flags.战斗快照) || {};
    var inCombat = !!(snap && snap.enemies && Object.keys(snap.enemies).length > 0);
    var v = voiceOf(hero);

    if (mode === "tip") {
      if (inCombat) {
        var eName = Object.keys(snap.enemies)[0];
        if (hero.resonance >= 60 && hero.bond >= 60) {
          return "当前对阵「" + eName + "」，残响与羁绊都已达标——可以直接发动「英灵奥义」抢占胜机！";
        }
        if (hpPct != null && hpPct <= 40 && hero.resonance >= 30 && hero.bond >= 25) {
          return "生命值仅剩 " + hpPct + "%！立刻用「羁绊援护」撑住这一回合，再寻找反击口。";
        }
        if (hero.resonance >= 20) {
          return "面对「" + eName + "」，先点「残响共鸣」叠加攻击/检定加成，再接主动技能最划算。";
        }
        return "残响不足 20，先用防御/观察或同伴配合拖一回合，避免硬吃「" + eName + "」的爆发。";
      }
      if (hpPct != null && hpPct <= 45) {
        return "你的 HP 只剩 " + hpPct + "% 了，推进前建议先短休、服药或祈祷回血。";
      }
      if (Number.isFinite(tension) && tension >= 65) {
        return "世界紧张度已达 " + tension + "，接下来遇敌与高 DC 检定的概率会升高，提前留足残响。";
      }
      var tip = v.tips[uiState.lineIndex % v.tips.length];
      uiState.lineIndex++;
      return tip + (loc ? "（当前地境：" + loc + "）" : "");
    }

    // Banter mode
    if (hpPct != null && hpPct <= 35) {
      return "喂喂，血量只剩 " + hpPct + "% 还这么淡定？赶紧治疗啦，我可不想给你收尸！";
    }
    if (inCombat) {
      return "战斗打响啦！残响 " + hero.resonance + "/100、羁绊 " + hero.bond + "——点下方按钮让我直接介入战场。";
    }
    var line = v.banter[uiState.lineIndex % v.banter.length];
    uiState.lineIndex++;
    return line;
  }

  function prepareActionText(text) {
    var battleInput = document.querySelector(".input-area textarea");
    var storyInput = document.getElementById("story-input");
    var target = (battleInput && !battleInput.disabled && battleInput.offsetParent !== null) ? battleInput : storyInput;
    if (!target) {
      if (window.VELLUM && window.VELLUM.toast) window.VELLUM.toast("已生成行动", text, "info");
      return;
    }
    var cur = String(target.value || "").trim();
    var next = cur ? (cur + "，" + text) : text;
    if (next.length > 500 && cur) { window.VELLUM?.toast("行动栏已满","请先整理现有行动，草稿已保留。","info"); return; }
    if (target.readOnly || target.disabled) return;
    return { target, next };
  }

  function injectActionText(text) {
    const action = typeof text === "string" ? prepareActionText(text) : text;
    if (!action) return;
    const {target,next}=action;
    target.value = next;
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.focus();
  }

  /**
   * Real Combat Integration: deduct resonance, raise bond, persist buff, write action
   */
  async function triggerCombatEcho(kind) {
    var spec = ECHO_COSTS[kind];
    if (!spec) return false;
    var hero = getActiveHero();
    if (!hero) return false;

    if (hero.bond < spec.minBond) {
      setBubble("触发「" + spec.label + "」需要羁绊 ≥ " + spec.minBond + "（当前 " + hero.bond + "），先多互动或使用低阶共鸣培养默契吧。", "未解锁", "combat");
      refreshAll();
      return false;
    }
    if (hero.resonance < spec.cost) {
      setBubble("残响不足！触发「" + spec.label + "」需要 " + spec.cost + " 残响（当前 " + hero.resonance + "）。", "残响不足", "combat");
      refreshAll();
      return false;
    }

    const field=window.EncounterView?.liveFrame?.();
    if(field){
      const ledger=window.EncounterView.echoLedger();
      if(!hero.isActive||!ledger||!field.echoReady?.()||hero.name!==ledger.name){
        window.VELLUM?.toast?.('英灵介入','请在主角行动时关闭菜单，并使用本场同行英灵。','info');
        return false;
      }
      if(!field.applyEcho({kind,heroName:hero.name,bond:hero.bond}))return false;
      ledger.spent+=spec.cost;
      ledger.gain+=spec.bondGain;
      ledger.render();
      setBubble(spec.label+"已生效 · 战后扣除 "+spec.cost+" 残响","战斗介入","combat");
      refreshAll();
      return true;
    }

    var sigSkill = (hero.skills && hero.skills[0]) || spec.label;
    const nextRes=clamp(hero.resonance - spec.cost, 0, 100);
    const nextBond=clamp(hero.bond + spec.bondGain, 0, 100);
    var bonusVal = 2 + hero.tier.level;

    var actionText = kind === "ultimate"
      ? "使用【英灵奥义】(" + hero.name + "·" + sigSkill + "，耗残响" + spec.cost + "，羁绊" + nextBond + ")"
      : (kind === "guard"
        ? "使用【羁绊援护】(" + hero.name + "护佑，耗残响" + spec.cost + "，防/疗+" + (bonusVal * 4) + ")"
        : "使用【英灵残响】(" + hero.name + "共鸣，耗残响" + spec.cost + "，攻/检+" + bonusVal + ")");

    const action=prepareActionText(actionText);
    if (!action) return false;
    action.target.readOnly=true;
    let ok;
    try {
      ok = await mutateHeroVars(function (sp) {
        sp.名称 = hero.name;
        sp.残响之力 = nextRes;
        sp.羁绊值 = nextBond;
        sp.契约度 = nextBond;
        sp.状态 = nextBond >= 100 && nextRes >= 100 ? "全盛觉醒" : "苏醒";
        sp.战斗增益 = {
          类型: spec.label,
          英灵: hero.name,
          招式: sigSkill,
          加成: bonusVal,
          羁绊档位: bondTierOf(nextBond).label,
          消耗残响: spec.cost,
          时间: Date.now()
        };
        sp.英灵殿[hero.name] = Object.assign({}, sp.英灵殿[hero.name] || {}, {
          羁绊: nextBond,
          残响之力: nextRes,
          状态: sp.状态
        });
      });
    } finally { action.target.readOnly=false; }
    if (!ok) return false;

    injectActionText(action);
    setBubble("已响应「" + spec.label + "」！消耗残响 " + spec.cost + "，羁绊提升至 " + nextBond + "（" + bondTierOf(nextBond).label + "），指令已写入行动栏。", "战斗介入", "combat");
    if (window.VELLUM && window.VELLUM.toast) {
      window.VELLUM.toast(hero.name + " · " + spec.label, "消耗残响 " + spec.cost + " · 羁绊 +" + spec.bondGain + " · 已填入行动栏", "success");
    }
    refreshAll();
    return true;
  }

  // Popup conversations are separate from story turns, with one local history per journey and spirit.
  const threads = new Map();
  const WHISPER_PREFIX = "iseria.whisper.v1.";
  let threadSeq = 0;
  function threadKey(hero) {
    return WHISPER_PREFIX + JSON.stringify([getChat()?.id ?? null, hero.id || hero.name]);
  }
  function threadFor(hero) {
    const key = threadKey(hero);
    if (threads.has(key)) return threads.get(key);
    const t = { key, chatId:getChat()?.id, turns:[], advice:null, notice:null, draft:"", request:null, error:"", partial:"" };
    if (t.chatId) try {
      const old = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(old)) {
        t.turns = old
          .filter(m => m && typeof m.ask==="string" && typeof m.reply==="string")
          .slice(-20)
          .map(m => ({ ask: m.ask, reply: m.reply, seq: ++threadSeq }));
      }
    } catch (_) { t.volatile=true; }
    threads.set(key,t);
    return t;
  }
  function remember(t) {
    if (!t.chatId) { t.volatile=true; return; }
    try {
      localStorage.setItem(t.key,JSON.stringify(t.turns.map(m=>({ask:m.ask,reply:m.reply}))));
      t.volatile=false;
    } catch (_) { t.volatile=true; }
  }
  /** 删除某个旅途存档对应的全部本地英灵私聊缓存与内存线程 */
  function purgeChatThreads(chatId) {
    if (!chatId) return 0;
    let removed = 0;
    const prefix = WHISPER_PREFIX + "[" + JSON.stringify(chatId) + ",";
    for (const [k, t] of Array.from(threads.entries())) {
      if (t.chatId === chatId || k.startsWith(prefix)) {
        if (t.request && t.request.ctrl) {
          try { t.request.ctrl.abort(); } catch (_) {}
        }
        threads.delete(k);
        removed++;
      }
    }
    try {
      const toDel = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) toDel.push(k);
      }
      toDel.forEach(k => { localStorage.removeItem(k); removed++; });
    } catch (_) {}
    return removed;
  }
  /** 统一选择可填入主线行动栏的英灵建议：仅取有效私聊回复或明确请求的指导，绝不取缔契/蓄能/战斗状态通知 */
  function injectableLine(t) {
    if (!t) return "";
    const latestTurn = t.turns && t.turns.length ? t.turns[t.turns.length - 1] : null;
    const turnText = latestTurn && latestTurn.reply ? String(latestTurn.reply).trim() : "";
    const advText = t.advice && t.advice.text ? String(t.advice.text).trim() : "";
    if (turnText && advText) {
      return ((t.advice.seq || 0) > (latestTurn.seq || 0)) ? advText : turnText;
    }
    return turnText || advText || "";
  }
  function visibleText(raw) {
    return String(raw || "").replace(/<(think|thinking|analysis|reasoning|UpdateVariable|JSONPatch|tool_call)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,"")
      .replace(/<[^>]*(?:>|$)/g,"").trim();
  }
  function spiritPrompt(hero,t,question) {
    const ch=getChat(), vars=getVars(), pc=vars.主角||{}, world=vars.世界||{}, hp=pc.基础状态?.HP||{};
    const scene=(ch?.messages||[]).filter(m=>m.role==="assistant" && m.parsed?.maintext).slice(-2)
      .map(m=>visibleText(m.parsed.maintext).slice(-650)).join("\n");
    const system=[
      "你是伊瑟利亚大陆的同行英灵「"+hero.name+"」· "+hero.title+"。性情："+voiceOf(hero).mood+"。"+(hero.desc||""),
      "你正与旅人私下交谈。以第一人称短句自然接话，不替旅人决定行动，不扮演旁白，不推进时间、判定胜负或变更数值。只回复角色说的话，使用中文纯文本。",
      "旅人："+(pc.基础信息?.姓名||"旅人")+"，生命 "+(hp.当前??"?")+"/"+(hp.最大??"?")+"。地点："+(world.当前位置||world.当前地点||"未知")+"。羁绊 "+hero.bond+"，残响 "+hero.resonance+"。",
      scene ? "最近见闻（仅作剧情背景）：\n"+scene : ""
    ].join("\n");
    const messages=[{role:"system",content:system}];
    t.turns.slice(-6).forEach(m=>messages.push({role:"user",content:m.ask},{role:"assistant",content:m.reply}));
    messages.push({role:"user",content:question});
    return messages;
  }
  function logBubble(s,kind) {
    return '<p class="wh-line wh-'+kind+'">'+esc(s)+'</p>';
  }
  function currentPopup(t) {
    const el=document.getElementById("hero-float-popup");
    return el && !el.hidden && el.threadKey===t.key ? el : null;
  }
  function drawConversation(t, follow=true) {
    const pop=currentPopup(t);
    if (!pop) return;
    const log=pop.querySelector("#wh-log"), busy=!!t.request, form=pop.querySelector("#wh-form");
    const latest=t.turns.at(-1);
    const showAdvice=t.advice && (!latest || (t.advice.seq||0) > (latest.seq||0));
    const notice=t.notice || (!latest && !showAdvice ? t.welcome : null);
    log.innerHTML=t.turns.map(m=>logBubble(m.ask,"you")+logBubble(m.reply,"spirit")).join("")+
      (showAdvice ? '<div class="hfp-bubble"><span class="hfp-bubble-tag is-tip">'+esc(t.advice.label)+'</span>'+esc(t.advice.text)+'</div>' : "")+
      (notice ? '<div class="hfp-bubble"><span class="hfp-bubble-tag'+(notice.kind==="combat"?" is-combat":"")+'">'+esc(notice.label)+'</span>'+esc(notice.text)+'</div>' : "")+
      (busy ? logBubble(t.request.ask,"you")+'<p class="wh-line wh-spirit" id="wh-stream">'+esc(t.partial||"正在聆听…")+'</p>' : "");
    if(follow) log.scrollTop=log.scrollHeight;
    form.querySelector("textarea").value=t.draft;
    form.querySelector("textarea").readOnly=busy;
    form.querySelector("button").textContent=busy?"停止":"发送";
    form.classList.toggle("is-busy",busy);
    pop.querySelectorAll("#hfp-tip,#hfp-banter").forEach(b=>b.disabled=busy);
    pop.querySelector("#hfp-inject").disabled=busy||!injectableLine(t);
    const info=pop.querySelector("#wh-info");
    info.textContent=t.error || (t.volatile?"当前仅在此页面保留。":"私聊不会推进剧情或消耗残响");
    info.classList.toggle("is-error",!!t.error);
    pop.querySelector("#wh-config").hidden=!t.config;
    pop.querySelector("#wh-retry").hidden=!t.retry || busy;
  }
  async function converse(hero,t,mode) {
    if (t.request || threadKey(getActiveHero())!==t.key) return;
    const quick=mode==="tip"||mode==="banter";
    const ask=quick ? (mode==="tip"?"现在的局势，你建议我怎么做？":"说说你刚才注意到了什么吧。") : t.draft.trim();
    if (!ask) { currentPopup(t)?.querySelector("textarea").focus();return; }
    const api=getStore()?.state.settings?.api, ST=window.ST;
    t.error="";t.retry=null;t.config=false;
    if (!getChat()?.id) { t.error="请先开启一段旅途。";drawConversation(t);return; }
    if (!api?.apiKey?.trim() || !api.model?.trim() || !api.baseUrl?.trim() || !ST?.createApiRouter || !ST?.sendStream) {
      if (quick) { t.advice={label:mode==="tip"?"本地指导":"本地吐槽",text:buildContextLine(hero,mode),seq:++threadSeq}; t.notice=null; }
      else { t.error="配置模型后即可交谈，草稿已保留。"; t.config=true; }
      drawConversation(t);
      return;
    }
    const ctrl=new AbortController();
    t.request={ctrl,ask};t.partial="";t.notice=null;
    if (!quick) t.draft="";
    drawConversation(t);
    try {
      const router=ST.createApiRouter(api);
      let raw="";
      await ST.sendStream(router,{task:"chat",messages:spiritPrompt(hero,t,ask),signal:ctrl.signal,
        onChunk(delta) {
          if (ctrl.signal.aborted) return;
          raw+=delta; t.partial=visibleText(raw);
          const pop=currentPopup(t);
          if(!pop || !t.partial) return;
          const log=pop.querySelector("#wh-log");
          const streamEl=pop.querySelector("#wh-stream");
          if(!log || !streamEl) return;
          const follow=log.scrollHeight-log.scrollTop-log.clientHeight<35;
          streamEl.textContent=t.partial;
          if(follow)log.scrollTop=log.scrollHeight;
        }});
      if (ctrl.signal.aborted || !t.partial) throw Error("empty");
      t.turns.push({ask,reply:t.partial,seq:++threadSeq});
      t.turns=t.turns.slice(-20);
      remember(t);
    } catch (err) {
      if(!quick)t.draft=ask;
      const stopped=ctrl.signal.aborted;
      if (quick&&!stopped) { t.advice={label:mode==="tip"?"本地指导":"本地吐槽",text:buildContextLine(hero,mode),seq:++threadSeq}; t.notice=null; }
      t.config=!stopped && /^HTTP (401|403)/.test(String(err?.message));
      t.error=stopped?"已停止。":t.config?"接口未通过验证，请检查设置。":quick?"模型未响应，已显示本地建议。":"未收到完整回复，可重新发送。";
      if(!stopped)t.retry=mode;
    } finally {
      t.partial="";t.request=null;
      drawConversation(t);
    }
  }
  function bindConversation(pop,hero,t) {
    const form=pop.querySelector("#wh-form"), input=form.querySelector("textarea");
    input.oninput=()=>{t.draft=input.value; t.error=""; t.retry=null;pop.querySelector("#wh-retry").hidden=true;
      const info=pop.querySelector("#wh-info");
      if(!t.config){info.textContent=t.volatile?"当前仅在此页面保留。":"私聊不会推进剧情或消耗残响";info.classList.remove("is-error");}
    };
    input.onkeydown=e=>{
      if(e.key!=="Enter" || e.shiftKey || e.isComposing || e.keyCode===229)return;
      e.preventDefault();e.stopPropagation();
      if(!t.request && !e.repeat)form.requestSubmit();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(t.request)t.request.ctrl.abort();
      else converse(hero,t,"chat");
    };
    pop.querySelector("#wh-config").onclick=()=>window.VELLUM?.openSettings?.("api");
    pop.querySelector("#wh-retry").onclick=()=>converse(hero,t,t.retry||"chat");
    pop.querySelector("#hfp-banter").onclick=()=>converse(hero,t,"banter");
    pop.querySelector("#hfp-tip").onclick=()=>converse(hero,t,"tip");
    pop.querySelector("#hfp-inject").onclick=()=>{
      const line=injectableLine(t);
      if(!line)return;
      injectActionText("听取"+hero.name+"建议："+line.slice(0,120));
    };
    pop.querySelector("#wh-actions").ontoggle=e=>{
      t.expanded=e.target.open;
      if(t.expanded)applySavedPos(pop);
    };
    drawConversation(t);
  }

  /** Register prompt injector so combat/story GM sees live bond, resonance & active buff */
  window.ISERIA_PROMPT_INJECTORS = window.ISERIA_PROMPT_INJECTORS || [];
  window.ISERIA_PROMPT_INJECTORS.push(function (chat) {
    var vars = (chat && chat.variables) || {};
    var sp = vars.英灵 || {};
    if (!sp.名称 && !sp.战斗增益) return "";
    var bond = clamp(sp.羁绊值 != null ? sp.羁绊值 : (sp.契约度 || 0), 0, 100);
    var res = clamp(sp.残响之力 || 0, 0, 100);
    var lines = [];
    if (sp.名称) {
      lines.push("【英灵战斗羁绊】" + sp.名称 + " | 羁绊 " + bond + "/100（" + bondTierOf(bond).label + "）| 残响 " + res + "/100");
    }
    if (sp.战斗增益 && sp.战斗增益.类型) {
      lines.push("【待结算英灵增益】" + sp.战斗增益.英灵 + "发动「" + sp.战斗增益.类型 + "」（" + sp.战斗增益.招式 + "），加成 +" + sp.战斗增益.加成 + "（消耗残响 " + sp.战斗增益.消耗残响 + "），请在本回合结算中予以体现。");
    }
    return lines.join("\n");
  });

  /* ---------- 2. Detail Modal ---------- */
  function openHeroDetail(heroName) {
    var base = allHeroes().find(function (h) { return h.name === heroName; });
    if (!base) return;
    var hero = mergeHero(base, getVars());
    var v = voiceOf(hero);
    var modalMask = document.getElementById("modal-mask");
    var modalTitle = document.getElementById("modal-title");
    var modalBody = document.getElementById("modal-body");
    var modalFoot = document.getElementById("modal-foot");
    if (!modalMask || !modalBody) return;

    modalTitle.textContent = hero.name + " · " + hero.title;
    var tiers = [
      { min: 0,   name: "初识 (0–24)",  fx: "解锁「残响共鸣」(耗20)" },
      { min: 25,  name: "信赖 (25–49)", fx: "解锁「羁绊援护」(耗30) · 加成+1" },
      { min: 50,  name: "同心 (50–74)", fx: "残响加成+2 · 解锁更多逸闻" },
      { min: 60,  name: "共鸣 (60+)",   fx: "解锁「英灵奥义」(耗60)" },
      { min: 100, name: "全盛 (100)",   fx: "切换觉醒立绘 · 全属性加成+4" }
    ];
    modalBody.innerHTML =
      '<div class="hh-detail-head">' +
        '<div class="hh-detail-art"><img src="' + esc(hero.img) + '" alt="' + esc(hero.name) + '" /></div>' +
        '<div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
            '<span class="hh-pill">' + esc(hero.epithet) + '</span>' +
            '<span class="hh-pill is-bond">羁绊 ' + hero.bond + '/100 · ' + hero.tier.label + '</span>' +
            '<span class="hh-pill is-res">残响 ' + hero.resonance + '/100</span>' +
          '</div>' +
          '<p style="margin:4px 0 8px;font-size:13px;line-height:1.65;color:#3d2d1d;">' + esc(hero.desc) + '</p>' +
          '<div style="font-size:12px;color:#5a432b;"><b>招牌技艺：</b>' + esc((hero.skills || []).join(" / ") || "未知") + '　<b>定位：</b>' + esc(hero.role || "指引") + '</div>' +
          '<div style="margin-top:8px;font-size:12px;font-style:italic;color:#7c241b;">「' + esc(v.banter[0]) + '」</div>' +
        '</div>' +
      '</div>' +
      '<div class="hh-tier-grid">' +
        tiers.map(function (t) {
          return '<div class="hh-tier-cell ' + (hero.bond >= t.min ? "is-on" : "") + '"><b>' + t.name + '</b><span>' + t.fx + '</span></div>';
        }).join("") +
      '</div>' +
      '<div id="hh-lore-slot" class="hh-lore-box">正在检索世界书中的英灵档案…</div>';

    if (modalFoot) {
      modalFoot.hidden = false;
      modalFoot.innerHTML =
        '<button class="btn btn-sm" type="button" id="hh-detail-popup">唤出小窗互动</button>' +
        '<button class="btn btn-sm btn-wax" type="button" id="hh-detail-contract">' + (hero.isActive ? "当前同行英灵" : "设为同行指引") + '</button>';
      modalFoot.querySelector("#hh-detail-popup").onclick = async function () {
        if (!await contractHero(hero.name)) return;
        modalMask.hidden = true;
        openPopup(hero.name);
      };
      modalFoot.querySelector("#hh-detail-contract").onclick = async function () {
        if (!await contractHero(hero.name)) return;
        modalMask.hidden = true;
      };
    }

    modalMask.hidden = false;

    if (typeof window.getWorldbook === "function") {
      window.getWorldbook("伊瑟利亚").then(function (entries) {
        var slot = document.getElementById("hh-lore-slot");
        if (!slot) return;
        var hit = (entries || []).find(function (e) {
          return e.name && e.name.indexOf("英灵") >= 0 && e.name.indexOf(hero.name.split("·")[0]) >= 0;
        });
        slot.textContent = hit ? String(hit.content || "").trim() : hero.desc;
      }).catch(function () {
        var slot = document.getElementById("hh-lore-slot");
        if (slot) slot.textContent = hero.desc;
      });
    } else {
      var slot = document.getElementById("hh-lore-slot");
      if (slot) slot.textContent = hero.desc;
    }
  }

  /* ---------- 3. Modernized Hero Hall Pane Renderer ---------- */
  var lastHost = null;

  function filteredHeroes() {
    var vars = getVars();
    var q = uiState.query.trim().toLowerCase();
    return allHeroes().map(function (h) { return mergeHero(h, vars); }).filter(function (h) {
      if (uiState.filter === "bound" && !h.isActive && h.bond <= 0) return false;
      if (uiState.filter === "legend" && !/传说|神明|圣光/.test(h.epithet + h.role)) return false;
      if (uiState.filter === "chaos" && !/混沌|伪英灵/.test(h.epithet)) return false;
      if (uiState.filter === "sleep" && h.state !== "沉眠") return false;
      if (q && (h.name + h.title + h.epithet + h.role + h.desc).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function bindCardEvents(container) {
    var active = getActiveHero();
    container.querySelectorAll("[data-hh-pick]").forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var nm = b.getAttribute("data-hh-pick");
        if (active && active.name === nm) openPopup(nm);
        else contractHero(nm);
      };
    });

    container.querySelectorAll("[data-hh-detail]").forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        openHeroDetail(b.getAttribute("data-hh-detail"));
      };
    });

    container.querySelectorAll("[data-hero-card]").forEach(function (card) {
      card.onclick = function () {
        openHeroDetail(card.getAttribute("data-hero-card"));
      };
    });
  }

  function buildCardsHtml(list) {
    if (!list.length) {
      return '<div class="empty-box" style="grid-column:1/-1;padding:24px;text-align:center;">未找到匹配的英灵。</div>';
    }
    return list.map(function (h) {
      return (
        '<article class="hero-card ' + (h.isActive ? "is-contracted" : "") + '" data-hero-card="' + esc(h.name) + '">' +
          '<div class="hh-card-art">' +
            '<img src="' + esc(h.img) + '" alt="' + esc(h.name) + '" loading="lazy" />' +
            '<span class="hh-card-badge">' + esc(h.epithet.split("·")[0].trim()) + '</span>' +
            (h.isActive ? '<span class="hh-card-cur">同行中</span>' : '') +
            '<div class="hh-card-foot-name">' + esc(h.name) + '</div>' +
          '</div>' +
          '<div class="hh-card-body">' +
            '<div class="hh-card-role">' + esc(h.title) + ' · ' + esc(h.role) + '</div>' +
            '<div class="hh-card-metrics">' +
              '<span class="hh-pill is-bond">羁绊 ' + h.bond + '</span>' +
              '<span class="hh-pill is-res">残响 ' + h.resonance + '</span>' +
              '<span class="hh-pill">' + esc(h.tier.label) + '</span>' +
            '</div>' +
            '<div class="hh-mini-bar"><i style="width:' + h.bond + '%"></i></div>' +
            '<div class="hh-card-actions">' +
              '<button class="hh-card-btn ' + (h.isActive ? "" : "is-wax") + '" type="button" data-hh-pick="' + esc(h.name) + '">' + (h.isActive ? "打开小窗" : "设为同行") + '</button>' +
              '<button class="hh-card-btn" type="button" data-hh-detail="' + esc(h.name) + '">档案</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join("");
  }

  function render(host) {
    if (host) lastHost = host;
    if (!lastHost) return;
    var active = getActiveHero();
    var list = filteredHeroes();
    var filters = [
      { k: "all", l: "全部 (" + allHeroes().length + ")" },
      { k: "bound", l: "已结缘" },
      { k: "legend", l: "传说/神明" },
      { k: "chaos", l: "混沌/伪英灵" },
      { k: "sleep", l: "沉眠" }
    ];

    var activeHtml = active ? (
      '<section class="hh-active-card" aria-label="当前同行英灵">' +
        '<div class="hh-active-av">' +
          '<img src="' + esc(active.img) + '" alt="' + esc(active.name) + '" />' +
        '</div>' +
        '<div class="hh-active-main">' +
          '<div class="hh-active-head">' +
            '<div><div class="hh-active-name">' + esc(active.name) + ' · ' + esc(active.title) + '</div>' +
            '<div class="hh-active-sub">' + esc(active.epithet) + ' · ' + esc(active.tier.label) + '档（加成 ' + active.tier.bonus + '）</div></div>' +
            '<span class="hh-state-pill ' + (active.bond >= 100 ? "is-awake" : (active.state === "沉眠" ? "is-sleep" : "")) + '">' + esc(active.bond >= 100 ? "全盛觉醒" : active.state) + '</span>' +
          '</div>' +
          '<div class="hh-gauges">' +
            '<div class="hh-gauge"><div class="hh-gauge-top"><span>羁绊</span><b>' + active.bond + ' / 100</b></div><div class="hh-track is-bond"><i style="width:' + active.bond + '%"></i></div></div>' +
            '<div class="hh-gauge"><div class="hh-gauge-top"><span>残响之力</span><b>' + active.resonance + ' / 100</b></div><div class="hh-track is-res"><i style="width:' + active.resonance + '%"></i></div></div>' +
          '</div>' +
        '</div>' +
        (active.buff ? '<div class="hh-buff-note">✦ 待生效战斗增益：' + esc(active.buff.类型) + '（' + esc(active.buff.招式) + ' · +' + esc(active.buff.加成) + '）</div>' : '') +
        '<div class="hh-active-actions">' +
          '<button class="hh-act-btn is-primary" type="button" id="hh-open-popup">唤出英灵小窗</button>' +
          '<button class="hh-act-btn" type="button" id="hh-quick-tip">战术指导</button>' +
          '<button class="hh-act-btn" type="button" id="hh-charge-res">共鸣蓄能 +15</button>' +
          '<button class="hh-act-btn" type="button" id="hh-combat-res" ' + (active.resonance < 20 ? "disabled" : "") + '>残响共鸣 (-20)</button>' +
        '</div>' +
      '</section>'
    ) : "";

    lastHost.innerHTML =
      '<div class="hh-wrap">' +
        activeHtml +
        '<div class="hh-toolbar">' +
          '<div class="hh-tabs">' +
            filters.map(function (f) {
              return '<button class="hh-tab ' + (uiState.filter === f.k ? "is-active" : "") + '" type="button" data-hh-filter="' + f.k + '">' + esc(f.l) + '</button>';
            }).join("") +
          '</div>' +
          '<input class="hh-search" id="hh-search" type="search" value="' + esc(uiState.query) + '" placeholder="搜索英灵名、命格、技能或定位…" />' +
        '</div>' +
        '<div class="hh-grid" id="hh-grid">' + buildCardsHtml(list) + '</div>' +
      '</div>';

    var openBtn = lastHost.querySelector("#hh-open-popup");
    if (openBtn) openBtn.onclick = function () { openPopup(); };
    var tipBtn = lastHost.querySelector("#hh-quick-tip");
    if (tipBtn) tipBtn.onclick = function () {
      setBubble(buildContextLine(active, "tip"), "战术指导", "tip");
      openPopup();
    };
    var chgBtn = lastHost.querySelector("#hh-charge-res");
    if (chgBtn) chgBtn.onclick = function () { chargeResonance(15); };
    var resBtn = lastHost.querySelector("#hh-combat-res");
    if (resBtn) resBtn.onclick = function () { triggerCombatEcho("resonate"); };

    lastHost.querySelectorAll("[data-hh-filter]").forEach(function (b) {
      b.onclick = function () {
        uiState.filter = b.getAttribute("data-hh-filter");
        render();
      };
    });

    var gridEl = lastHost.querySelector("#hh-grid");
    var searchEl = lastHost.querySelector("#hh-search");
    if (searchEl && gridEl) {
      searchEl.oninput = function () {
        uiState.query = searchEl.value;
        gridEl.innerHTML = buildCardsHtml(filteredHeroes());
        bindCardEvents(gridEl);
      };
    }

    if (gridEl) bindCardEvents(gridEl);
  }

  /* ---------- 4. Floating Companion Mini-Popup & Medallion ---------- */
  function ensurePopupNodes() {
    var fab = document.getElementById("hero-float-fab");
    if (!fab) {
      fab = document.createElement("button");
      fab.id = "hero-float-fab";
      fab.className = "hfp-fab";
      fab.type = "button";
      fab.title = "展开英灵小窗（私聊 / 指导 / 战斗残响）";
      fab.setAttribute("aria-label", "展开英灵小窗");
      fab.onclick = function () { openPopup(); };
      const narrow = window.matchMedia('(max-width:1024px)');
      function dockSpirit() {
        const form = narrow.matches && document.getElementById('story-form');
        (form || document.body).appendChild(fab);
      }
      dockSpirit();
      narrow.addEventListener('change', dockSpirit);
    }

    var pop = document.getElementById("hero-float-popup");
    if (!pop) {
      pop = document.createElement("aside");
      pop.id = "hero-float-popup";
      pop.className = "hfp-popup";
      pop.hidden = true;
      pop.setAttribute("aria-label", "英灵伴随小窗");
      document.body.appendChild(pop);
    }
    return { fab: fab, pop: pop };
  }

  function applySavedPos(pop) {
    if (!uiState.pos || window.innerWidth <= 700) return;
    var maxL = Math.max(8, window.innerWidth - pop.offsetWidth - 8);
    var maxT = Math.max(8, window.innerHeight - pop.offsetHeight - 8);
    pop.style.left = Math.max(8, Math.min(maxL, uiState.pos.left)) + "px";
    pop.style.top = Math.max(8, Math.min(maxT, uiState.pos.top)) + "px";
    pop.style.right = "auto";
    pop.style.bottom = "auto";
  }

  function bindDrag(head, pop) {
    var dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    head.onpointerdown = function (e) {
      if (e.target.closest("button") || window.innerWidth <= 700) return;
      dragging = true;
      var rect = pop.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY;
      sl = rect.left; st = rect.top;
      head.setPointerCapture(e.pointerId);
    };
    head.onpointermove = function (e) {
      if (!dragging) return;
      var nl = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, sl + (e.clientX - sx)));
      var nt = Math.max(8, Math.min(window.innerHeight - pop.offsetHeight - 8, st + (e.clientY - sy)));
      pop.style.left = nl + "px";
      pop.style.top = nt + "px";
      pop.style.right = "auto";
      pop.style.bottom = "auto";
      uiState.pos = { left: nl, top: nt };
    };
    head.onpointerup = function () {
      if (!dragging) return;
      dragging = false;
      saveUiState();
    };
  }

  function refreshPopup() {
    var hero = getActiveHero();
    if (!hero) return;
    var gate = document.getElementById("creation-gate");
    var gateVisible = gate && !gate.hidden;
    var nodes = ensurePopupNodes();
    var fab = nodes.fab, pop = nodes.pop;

    // Update minimized medallion
    fab.style.setProperty("--res-pct", String(hero.resonance));
    fab.innerHTML =
      '<span class="hfp-fab-inner"><img src="' + esc(hero.img) + '" alt="' + esc(hero.name) + '" /></span>' +
      '<span class="hfp-fab-badge" title="残响之力">' + hero.resonance + '</span>';

    if (gateVisible) {
      fab.hidden = true;
      pop.hidden = true;
      return;
    }

    if (!uiState.popupOpen) {
      fab.hidden = false;
      pop.hidden = true;
      return;
    }

    fab.hidden = true;
    pop.hidden = false;
    const t=threadFor(hero);
    const restoreFocus=pop.threadKey===t.key && document.activeElement?.id==="wh-input";
    pop.threadKey=t.key;
    if (!t.welcome) t.welcome={label:"同行",text:buildContextLine(hero,"banter")};
    var v = voiceOf(hero);
    var opts = allHeroes().map(function (h) {
      return '<option value="' + esc(h.name) + '"' + (h.name === hero.name ? " selected" : "") + '>' + esc(h.name) + ' · ' + esc(h.title) + '</option>';
    }).join("");

    var echoBtns = ["resonate", "guard", "ultimate"].map(function (k) {
      var sp = ECHO_COSTS[k];
      var locked = hero.bond < sp.minBond;
      var poor = hero.resonance < sp.cost;
      var title = locked ? ("需要羁绊 ≥ " + sp.minBond) : (poor ? ("需要残响 ≥ " + sp.cost) : sp.desc);
      return '<button class="hfp-echo-btn ' + (k === "ultimate" ? "is-ult" : "") + '" type="button" data-hfp-echo="' + k + '" title="' + esc(title) + '"' + ((locked || poor) ? " disabled" : "") + '>' +
        '<span>' + sp.short + '</span>' +
        '<small>' + (locked ? ("羁绊" + sp.minBond) : ("-" + sp.cost + "残响")) + '</small>' +
      '</button>';
    }).join("");

    pop.innerHTML =
      '<header class="hfp-head" id="hfp-drag">' +
        '<div class="hfp-head-av"><img src="' + esc(hero.img) + '" alt="' + esc(hero.name) + '" /></div>' +
        '<div class="hfp-head-info">' +
          '<div class="hfp-head-name"><span>' + esc(hero.name) + '</span><span class="hfp-mood">' + esc(v.mood) + '</span></div>' +
          '<div class="hfp-head-sub">' + esc(hero.title) + ' · ' + esc(hero.tier.label) + '</div>' +
        '</div>' +
        '<button class="hfp-hbtn" type="button" id="hfp-hall" title="打开英灵殿总览">殿</button>' +
        '<button class="hfp-hbtn" type="button" id="hfp-min" title="收起为浮标">−</button>' +
      '</header>' +
      '<div class="hfp-body">' +
        '<div class="hfp-bars">' +
          '<div><div class="hfp-bar-lbl"><span>羁绊</span><span>' + hero.bond + '/100</span></div><div class="hfp-bar-track is-bond"><i style="width:' + hero.bond + '%"></i></div></div>' +
          '<div><div class="hfp-bar-lbl"><span>残响</span><span>' + hero.resonance + '/100</span></div><div class="hfp-bar-track is-res"><i style="width:' + hero.resonance + '%"></i></div></div>' +
        '</div>' +
        '<div id="wh-log" role="log" aria-label="与'+esc(hero.name)+'的私聊" aria-live="polite"></div>' +
        '<div class="hfp-row">' +
          '<button class="hfp-btn" type="button" id="hfp-banter">吐槽一下</button>' +
          '<button class="hfp-btn" type="button" id="hfp-tip">战术指导</button>' +
          '<button class="hfp-btn" type="button" id="hfp-inject">填入行动</button>' +
        '</div>' +
        '<form id="wh-form"><textarea id="wh-input" rows="2" maxlength="1200" aria-label="和'+esc(hero.name)+'私聊" placeholder="想和'+esc(hero.name)+'说些什么？" title="回车发送，Shift + 回车换行"></textarea><button type="submit">发送</button></form>'+
        '<div class="wh-note"><span id="wh-info" role="status"></span><button type="button" id="wh-retry" hidden>重试</button><button type="button" id="wh-config" hidden>接口设置</button></div>'+
        '<details id="wh-actions"'+(t.expanded?' open':'')+'><summary>英灵助战 <small>共鸣 · 援护 · 奥义</small></summary><div class="hfp-echo-grid">' + echoBtns + '</div></details>' +
        '<select class="hfp-switch" id="hfp-switch" aria-label="切换同行英灵">' + opts + '</select>' +
      '</div>';

    bindConversation(pop,hero,t);
    if(restoreFocus)pop.querySelector("#wh-input").focus({preventScroll:true});
    applySavedPos(pop);
    bindDrag(pop.querySelector("#hfp-drag"), pop);
    pop.querySelector("#hfp-min").onclick = minimizePopup;
    pop.querySelector("#hfp-hall").onclick = function () {
      if (window.VELLUM && window.VELLUM.openPane) {minimizePopup();window.VELLUM.openPane("hero", true);}
    };
    pop.querySelector("#hfp-switch").onchange = function (e) {
      contractHero(e.target.value);
    };
    pop.querySelectorAll("[data-hfp-echo]").forEach(function (b) {
      b.onclick = function () { triggerCombatEcho(b.getAttribute("data-hfp-echo")); };
    });
  }

  async function openPopup(heroName) {
    if (heroName) {
      var cur = getActiveHero();
      if ((!cur || cur.name !== heroName) && !await contractHero(heroName)) return;
    }
    uiState.popupOpen = true;
    saveUiState();
    refreshPopup();
  }

  function minimizePopup() {
    uiState.popupOpen = false;
    saveUiState();
    refreshPopup();
  }

  function togglePopup() {
    if (uiState.popupOpen) minimizePopup();
    else openPopup();
  }

  function refreshAll() {
    if (lastHost && lastHost.isConnected) render(lastHost);
    refreshPopup();
  }

  /* Watch creation-gate visibility so the floating medallion only shows in-app */
  function startObserver() {
    var gate = document.getElementById("creation-gate");
    if (gate) {
      new MutationObserver(refreshPopup).observe(gate, { attributes: true, attributeFilter: ["hidden"] });
    }
    var st = getStore();
    if (st && typeof st.onVariablesSilent === "function") {
      try { st.onVariablesSilent(refreshAll); } catch (e) {}
    }
    let lastKey=getActiveHero() && threadKey(getActiveHero());
    let knownChatIds=new Set((st?.state?.chats||[]).map(c=>c && c.id).filter(Boolean));
    st?.subscribe?.(()=>{
      const curIds=new Set((st.state?.chats||[]).map(c=>c && c.id).filter(Boolean));
      for(const oldId of knownChatIds){
        if(!curIds.has(oldId)) purgeChatThreads(oldId);
      }
      knownChatIds=curIds;
      const hero=getActiveHero(), next=hero && threadKey(hero);
      if(next!==lastKey) { lastKey=next;refreshAll(); }
    });
    window.addEventListener("resize",()=>{
      const pop=document.getElementById("hero-float-popup");
      if(pop&&!pop.hidden)applySavedPos(pop);
    });
    refreshPopup();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(startObserver, 120); });
  } else {
    setTimeout(startObserver, 120);
  }

  window.HERO_HALL_UI = {
    render: render,
    refresh: refreshAll,
    openPopup: openPopup,
    minimizePopup: minimizePopup,
    togglePopup: togglePopup,
    getActiveHero: getActiveHero,
    contractHero: contractHero,
    purgeChatThreads: purgeChatThreads,
    chargeResonance: chargeResonance,
    triggerCombatEcho: triggerCombatEcho,
    ECHO_COSTS: ECHO_COSTS
  };
})();
