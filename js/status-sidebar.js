/* ============================================================
   伊瑟利亚大陆 · 原生适配右侧栏的完整 3.9 状态栏（status-sidebar.js）
   100% 保留原版 3.9 状态栏核心 10 个页签与互动能力：
   - 修改模式（原地修改生命/属性/货币/好感/物品/任务/家族/产业）
   - 全量变量树弹窗查看/编辑与写回
   - 10 大页签：状态 / 能力 / 任务 / 见闻 / 同伴 / 超凡 / 成长 / 追踪 / 家族 / 产业
   专为右侧 35%~47% 窄宽羊皮纸卷面重排布局，无嵌套 iframe 框与冗余留白，无现代 Emoji。
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** 将任意嵌套变量对象/数组格式化为干净可读的中文文本，杜绝 JSON 花括号与 {{user}} 占位符裸露 */
  function readableText(val, userName) {
    var uname = userName || "旅人";
    if (val == null) return "";
    if (typeof val === "string") return val.replace(/\{\{user\}\}/g, uname);
    if (typeof val === "number" || typeof val === "boolean") return String(val);
    if (Array.isArray(val)) return val.map(function (x) { return readableText(x, uname); }).filter(Boolean).join("、");
    if (typeof val === "object") {
      if (val.当前 != null && (val.最大 != null || val.升级所需 != null)) {
        return val.当前 + "/" + (val.最大 != null ? val.最大 : val.升级所需);
      }
      var ks = Object.keys(val).filter(function (k) { return k && k.charAt(0) !== "_" && val[k] != null && val[k] !== ""; });
      if (ks.length === 1 && /^(描述|说明|内容|效果|目标)$/.test(ks[0])) return readableText(val[ks[0]], uname);
      return ks.map(function (k) {
        var v = readableText(val[k], uname);
        return v ? (k + "：" + v) : "";
      }).filter(Boolean).join(" · ");
    }
    return "";
  }

  var TABS = [
    { k: "status",    l: "状态", ico: "assets/codex/svg/nav/02-helm.svg" },
    { k: "ability",   l: "能力", ico: "assets/codex/svg/nav/03-bag.svg" },
    { k: "divine", l: "神术", ico: "assets/codex/svg/nav/07-sun.svg" },
    { k: "quest",     l: "任务", ico: "assets/codex/svg/nav/09-scroll.svg" },
    { k: "news",      l: "见闻", ico: "assets/codex/svg/nav/36-orb.svg" },
    { k: "ally",      l: "同伴", ico: "assets/codex/svg/nav/05-person.svg" },
    { k: "transcend", l: "超凡", ico: "assets/codex/svg/nav/06-wing.svg" },
    { k: "growth",    l: "成长", ico: "assets/codex/svg/nav/22-hammer.svg" },
    { k: "ledger",    l: "追踪", ico: "assets/codex/svg/nav/16-book.svg" },
    { k: "family",    l: "家族", ico: "assets/codex/svg/nav/18-house.svg" },
    { k: "industry",  l: "产业", ico: "assets/codex/svg/nav/17-hammer.svg" }
  ];

  var sbState = {
    tab: "status",
    editMode: false,
    bagSearch: "",
    expandedPeople: {},
    expandedItems: {},
    lastMount: null
  };

  /* 308px 统一钢笔水彩肖像库（供主角与同伴选头像 / 智能默认匹配） */
  var AVATAR_CATALOG = [
    // 异种族（29 张）
    { id: "elf_f",       l: "精灵 · 女",   cat: "race", tags: "精灵 女 法师 弓手" },
    { id: "extra5",      l: "精灵 · 男",   cat: "race", tags: "精灵 男 游侠 法师" },
    { id: "dwarf_m",     l: "矮人 · 男",   cat: "race", tags: "矮人 男 战士 铁匠" },
    { id: "extra4",      l: "矮人 · 女",   cat: "race", tags: "矮人 女 战士 铁匠" },
    { id: "orc_m",       l: "兽人 · 男",   cat: "race", tags: "兽人 男 战士 狂战" },
    { id: "extra6",      l: "兽人 · 女",   cat: "race", tags: "兽人 女 战士 猎人" },
    { id: "wolf_f",      l: "狼族 · 女",   cat: "race", tags: "狼族 狼人 兽人 女 猎人" },
    { id: "extra9",      l: "狼族 · 男",   cat: "race", tags: "狼族 狼人 兽人 男 战士" },
    { id: "extra8",      l: "猫人 · 女",   cat: "race", tags: "猫人 猫耳 兽人 女 斥候" },
    { id: "extra7",      l: "猫人 · 男",   cat: "race", tags: "猫人 猫耳 兽人 男 斥候" },
    { id: "lizard_f",    l: "蜥蜴种 · 女", cat: "race", tags: "蜥蜴 女 祭司 猎人" },
    { id: "lizard_m",    l: "蜥蜴种 · 男", cat: "race", tags: "蜥蜴 男 战士 猎人" },
    { id: "bloodline_f", l: "血族 · 女",   cat: "race", tags: "血族 吸血鬼 女 贵族 术士" },
    { id: "bloodline_m", l: "血族 · 男",   cat: "race", tags: "血族 吸血鬼 男 贵族 法师" },
    { id: "winged_f",    l: "翼民 · 女",   cat: "race", tags: "翼民 翼族 女 骑士 圣职" },
    { id: "winged_m",    l: "翼民 · 男",   cat: "race", tags: "翼民 翼族 男 骑士 斥候" },
    { id: "extra10",     l: "海妖 · 女",   cat: "race", tags: "海妖 女 吟游 法师" },
    { id: "extra11",     l: "海妖 · 男",   cat: "race", tags: "海妖 男 航海 战士" },
    { id: "extra12",     l: "龙裔 · 女",   cat: "race", tags: "龙裔 女 骑士 战士" },
    { id: "extra13",     l: "龙裔 · 男",   cat: "race", tags: "龙裔 男 骑士 战士" },
    { id: "halfling_f",  l: "半身人 · 女", cat: "race", tags: "半身人 侏儒 女 盗贼 商人" },
    { id: "halfling_m",  l: "半身人 · 男", cat: "race", tags: "半身人 侏儒 男 斥候 吟游" },
    { id: "demon_f",     l: "魔族 · 女",   cat: "race", tags: "魔族 恶魔 魅魔 女 术士" },
    { id: "demon_m",     l: "魔族 · 男",   cat: "race", tags: "魔族 恶魔 男 战士 术士" },
    { id: "automaton_n", l: "械灵 · 中性", cat: "race", tags: "械灵 构装体 中性 魔导" },
    { id: "automaton_f", l: "械灵 · 女",   cat: "race", tags: "械灵 构装体 女 魔导" },
    { id: "automaton_m", l: "械灵 · 男",   cat: "race", tags: "械灵 构装体 男 守护" },
    { id: "golden_f",    l: "黄金妖精",    cat: "race", tags: "黄金妖精 妖精 女 施法" },
    { id: "elder_f",     l: "先民 · 遗孤", cat: "race", tags: "先民 女 学者 魔导" },
    { id: "mixblood_m",  l: "混血种 · 男", cat: "race", tags: "混血 半精灵 男 游侠" },
    { id: "goblin_m",    l: "地精 · 男",   cat: "race", tags: "地精 哥布林 男 斥候 工匠" },
    { id: "bear_m",      l: "熊族 · 男",   cat: "race", tags: "熊族 兽人 男 战士" },
    { id: "bull_m",      l: "牛头人 · 男", cat: "race", tags: "牛族 牛头人 兽人 男 重甲" },
    { id: "boar_m",      l: "野猪人 · 男", cat: "race", tags: "猪族 野猪人 兽人 男 狂战" },
    { id: "eagle_m",     l: "鹰人 · 男",   cat: "race", tags: "鹰族 兽人 男 弓手 斥候" },
    { id: "rat_m",       l: "鼠人 · 男",   cat: "race", tags: "鼠族 鼠人 兽人 男 盗贼" },
    { id: "snake_f",     l: "蛇人 · 女",   cat: "race", tags: "蛇族 蛇人 娜迦 女 术士" },
    { id: "fishman_m",   l: "鱼人 · 男",   cat: "race", tags: "鱼人 男 水手 猎手" },
    { id: "mycelium_m",  l: "根网体 · 男", cat: "race", tags: "菌人 根网体 蘑菇人 男" },
    { id: "mycelium_n",  l: "根网体 · 中性", cat: "race", tags: "菌人 根网体 蘑菇人 中性" },
    // 冒险与战斗
    { id: "adventurer",    l: "冒险者 · 女", cat: "combat", tags: "人类 女 冒险者 游侠" },
    { id: "adventurer_m",  l: "冒险者 · 男", cat: "combat", tags: "人类 男 冒险者 游侠" },
    { id: "knight_f",      l: "骑士 · 女",   cat: "combat", tags: "人类 女 骑士 圣殿骑士" },
    { id: "knight_m",      l: "骑士 · 男",   cat: "combat", tags: "人类 男 骑士 圣殿骑士" },
    { id: "heavy_knight",  l: "重甲骑士",    cat: "combat", tags: "人类 男 重甲 骑士 战士" },
    { id: "mercenary",     l: "佣兵 · 女",   cat: "combat", tags: "人类 女 佣兵 战士" },
    { id: "mercenary_m",   l: "佣兵 · 男",   cat: "combat", tags: "人类 男 佣兵 战士" },
    { id: "extra14",       l: "荒径游侠",    cat: "combat", tags: "人类 男 游侠 猎人 斥候" },
    { id: "hunter_f",      l: "猎手 · 女",   cat: "combat", tags: "人类 女 猎人 弓手 斥候" },
    { id: "hunter",        l: "猎手 · 男",   cat: "combat", tags: "人类 男 猎人 弓手" },
    { id: "assassin_f",    l: "影刃刺客",    cat: "combat", tags: "人类 女 刺客 盗贼 斥候" },
    { id: "thief",         l: "潜行斥候",    cat: "combat", tags: "人类 男 盗贼 斥候" },
    { id: "archer_soldier",l: "长弓射手",    cat: "combat", tags: "人类 男 弓手 射手" },
    { id: "extra0",        l: "女船长",      cat: "combat", tags: "人类 女 船长 海盗 航海" },
    { id: "extra18",       l: "女卫兵",      cat: "combat", tags: "人类 女 守卫 士兵 战士" },
    { id: "captain",       l: "守备队长",    cat: "combat", tags: "人类 男 队长 战士 骑士" },
    // 施法与神职
    { id: "mage_m",        l: "奥术法师",    cat: "magic", tags: "人类 男 法师 术士 塑能师" },
    { id: "mage_old",      l: "大魔导师",    cat: "magic", tags: "人类 男 老法师 贤者 学者" },
    { id: "alchemist_f",   l: "炼金术士 · 女", cat: "magic", tags: "人类 女 炼金 药剂师 法师" },
    { id: "apothecary_old",l: "老药剂师",    cat: "magic", tags: "人类 男 药剂师 医师" },
    { id: "extra15",       l: "疗愈医师",    cat: "magic", tags: "人类 女 医师 治疗师 牧师" },
    { id: "priest",        l: "圣光神官",    cat: "magic", tags: "人类 男 神官 牧师 祭司" },
    { id: "nun",           l: "修女",        cat: "magic", tags: "人类 女 修女 牧师 神官" },
    { id: "inquisitor",    l: "异端审判官",  cat: "magic", tags: "人类 男 审判官 圣殿骑士" },
    { id: "scholar",       l: "学院学者",    cat: "magic", tags: "人类 男 学者 书记 法师" },
    { id: "bard",          l: "吟游诗人",    cat: "magic", tags: "人类 男 吟游 诗人" },
    // 贵族、航海与市井
    { id: "noble",         l: "贵族青年",    cat: "civil", tags: "人类 男 贵族 少爷" },
    { id: "noble_m",       l: "领主贵族",    cat: "civil", tags: "人类 男 贵族 伯爵" },
    { id: "navigator_f",   l: "女领航员",    cat: "civil", tags: "人类 女 领航员 航海 水手" },
    { id: "cartographer_m",l: "制图师",      cat: "civil", tags: "人类 男 制图师 学者" },
    { id: "sailor_f",      l: "女水手",      cat: "civil", tags: "人类 女 水手 航海" },
    { id: "extra1",        l: "远洋水手",    cat: "civil", tags: "人类 男 水手 船员" },
    { id: "craftsman",     l: "铁匠工匠",    cat: "civil", tags: "人类 男 铁匠 工匠 魔导技师" },
    { id: "extra16",       l: "女铁匠",      cat: "civil", tags: "人类 女 铁匠 工匠" },
    { id: "merchant",      l: "行商旅贾",    cat: "civil", tags: "人类 男 商人" },
    { id: "receptionist",  l: "公会接待员",  cat: "civil", tags: "人类 女 前台 接待" },
    { id: "maid",          l: "宅邸女仆",    cat: "civil", tags: "人类 女 女仆" },
    { id: "florist_girl",  l: "卖花少女",    cat: "civil", tags: "人类 女 花商 少女" },
    { id: "extra17",       l: "旅店厨师",    cat: "civil", tags: "人类 男 厨师" },
    { id: "street_boy",    l: "街头少年",    cat: "civil", tags: "人类 男 少年" }
  ];

  var EMBLEM_PALETTES = [
    { name: "古铜深翠", bg1: "#1c3c33", bg2: "#0f231e", ring: "#dfc080", ink: "#fdf1cf" },
    { name: "蜡封绯红", bg1: "#6e211c", bg2: "#3b110e", ring: "#e6c37a", ink: "#fff4d9" },
    { name: "星辉湛蓝", bg1: "#1d3252", bg2: "#0f1c31", ring: "#d4ba7d", ink: "#f2ecdc" },
    { name: "秘银紫夜", bg1: "#3b2449", bg2: "#1d1126", ring: "#d8be86", ink: "#f7ecff" },
    { name: "鎏金羊皮", bg1: "#e6d4ad", bg2: "#cbb280", ring: "#7d5827", ink: "#3d2612" }
  ];

  function roleFaceUrl(id) { return "assets/roles/" + id + ".jpg?v=3"; }

  function smartAvatarCandidates(info, name) {
    var bi = info || {};
    var race = String(bi.种族 || "");
    var sex = String(bi.性别 || "");
    var job = String(bi.职业 || "");
    var isF = /女|female|^f$/i.test(sex);
    var isM = /男|male|^m$/i.test(sex);
    var isN = /不明|无|中性/i.test(sex);
    var hits = [];
    // 1) 异种族优先精准匹配
    var raceRules = [
      [/精灵/, isM ? ["extra5", "elf_f"] : ["elf_f", "extra5"]],
      [/矮人/, isF ? ["extra4", "dwarf_m"] : ["dwarf_m", "extra4"]],
      [/狼/, isF ? ["wolf_f", "extra9"] : ["extra9", "wolf_f"]],
      [/猫/, isM ? ["extra7", "extra8"] : ["extra8", "extra7"]],
      [/熊/, ["bear_m"]],
      [/牛/, ["bull_m"]],
      [/猪/, ["boar_m"]],
      [/鹰/, ["eagle_m"]],
      [/鼠/, ["rat_m"]],
      [/蛇|娜迦/, ["snake_f"]],
      [/兽人/, isF ? ["extra6", "wolf_f", "orc_m"] : ["orc_m", "extra9", "bear_m"]],
      [/蜥蜴/, isF ? ["lizard_f", "lizard_m"] : ["lizard_m", "lizard_f"]],
      [/血族|吸血鬼/, isF ? ["bloodline_f", "bloodline_m"] : ["bloodline_m", "bloodline_f"]],
      [/翼民|翼族/, isF ? ["winged_f", "winged_m"] : ["winged_m", "winged_f"]],
      [/海妖/, isM ? ["extra11", "extra10"] : ["extra10", "extra11"]],
      [/龙裔/, isF ? ["extra12", "extra13"] : ["extra13", "extra12"]],
      [/半身人|侏儒/, isF ? ["halfling_f", "halfling_m"] : ["halfling_m", "halfling_f"]],
      [/魔族|恶魔|魅魔/, isF ? ["demon_f", "demon_m"] : ["demon_m", "demon_f"]],
      [/械灵|构装/, isN ? ["automaton_n", "automaton_f", "automaton_m"] : (isF ? ["automaton_f", "automaton_n"] : ["automaton_m", "automaton_n"])],
      [/黄金妖精|妖精/, ["golden_f"]],
      [/先民/, ["elder_f"]],
      [/混血|半精灵/, ["mixblood_m", "elf_f"]],
      [/地精|哥布林/, ["goblin_m"]],
      [/鱼人/, ["fishman_m"]],
      [/菌人|根网体|蘑菇/, isN ? ["mycelium_n", "mycelium_m"] : ["mycelium_m", "mycelium_n"]]
    ];
    for (var i = 0; i < raceRules.length; i++) {
      if (raceRules[i][0].test(race)) { hits = hits.concat(raceRules[i][1]); break; }
    }
    // 2) 职业补充匹配
    var jobRules = [
      [/骑士|圣殿/, isF ? ["knight_f", "heavy_knight"] : ["knight_m", "heavy_knight"]],
      [/游侠|猎|斥候|弓/, isF ? ["hunter_f", "adventurer", "assassin_f"] : ["extra14", "hunter", "archer_soldier", "adventurer_m"]],
      [/刺客|盗贼/, isF ? ["assassin_f", "hunter_f"] : ["thief", "extra14"]],
      [/法师|术士|魔导|塑能|死灵|元素/, isF ? ["alchemist_f", "elf_f", "scholar"] : ["mage_m", "mage_old", "scholar"]],
      [/神官|牧师|修女|祭司|圣光|治愈|医/, isF ? ["nun", "extra15"] : ["priest", "inquisitor", "apothecary_old"]],
      [/炼金|药剂/, isF ? ["alchemist_f", "extra15"] : ["apothecary_old", "scholar"]],
      [/铁匠|工匠|锻造/, isF ? ["extra16", "craftsman"] : ["craftsman", "dwarf_m"]],
      [/吟游|诗人/, ["bard", "noble"]],
      [/水手|海盗|航海|领航/, isF ? ["extra0", "navigator_f", "sailor_f"] : ["extra1", "cartographer_m"]],
      [/战士|佣兵|狂战|武士/, isF ? ["mercenary", "extra18", "knight_f"] : ["mercenary_m", "captain", "heavy_knight"]],
      [/贵族|领主/, ["noble", "noble_m"]]
    ];
    for (var j = 0; j < jobRules.length; j++) {
      if (jobRules[j][0].test(job)) { hits = hits.concat(jobRules[j][1]); break; }
    }
    // 3) 性别通用兜底
    hits = hits.concat(isF
      ? ["adventurer", "knight_f", "hunter_f", "alchemist_f", "mercenary", "navigator_f"]
      : ["adventurer_m", "extra14", "knight_m", "mage_m", "mercenary_m", "noble"]);
    // 去重
    var uniq = [], seen = {};
    hits.forEach(function (id) { if (!seen[id]) { seen[id] = true; uniq.push(id); } });
    return uniq;
  }

  function resolveHeroPortrait(vars) {
    var pc = vars.主角 || {}, bi = pc.基础信息 || {}, bs = pc.基础状态 || {};
    if (bi.头像 && String(bi.头像).trim()) return String(bi.头像).trim();
    var nm = String(bi.姓名 || "").trim();
    if (nm && vars.$avatarMap && vars.$avatarMap[nm]) return String(vars.$avatarMap[nm]);
    var jobs = cleanKeys(bs.职业信息);
    var hint = { 种族: bi.种族, 性别: bi.性别, 职业: jobs.join(" ") || bi.职业 || "" };
    var cands = smartAvatarCandidates(hint, nm);
    return roleFaceUrl(cands[0] || "adventurer_m");
  }

  function resolveActorPortrait(nm, actor, vars) {
    var info = (actor && actor.基础信息) || actor || {};
    if (actor && actor.头像) return String(actor.头像);
    if (info.头像) return String(info.头像);
    if (nm && vars && vars.$avatarMap && vars.$avatarMap[nm]) return String(vars.$avatarMap[nm]);
    var known = window.ISERIA_VISUALS ? window.ISERIA_VISUALS.resolvePersonAvatar(nm) : "";
    if (known) return known;
    var cands = smartAvatarCandidates(info, nm);
    return roleFaceUrl(cands[0] || "adventurer");
  }

  function generateEmblemAvatar(name, subtitle, paletteIdx) {
    var pal = EMBLEM_PALETTES[(Number(paletteIdx) || 0) % EMBLEM_PALETTES.length];
    var cv = document.createElement("canvas");
    cv.width = 256; cv.height = 256;
    var ctx = cv.getContext("2d");
    var g = ctx.createRadialGradient(104, 86, 18, 128, 128, 148);
    g.addColorStop(0, pal.bg1);
    g.addColorStop(1, pal.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // 淡淡星芒放射纹
    ctx.save();
    ctx.translate(128, 128);
    ctx.strokeStyle = pal.ring;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    for (var i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 118); ctx.stroke();
    }
    ctx.restore();
    // 双层烫金圆环与菱形星点
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    [[128, 16], [128, 240], [16, 128], [240, 128]].forEach(function (pt) {
      ctx.fillStyle = pal.ring;
      ctx.beginPath();
      ctx.moveTo(pt[0], pt[1] - 6); ctx.lineTo(pt[0] + 6, pt[1]);
      ctx.lineTo(pt[0], pt[1] + 6); ctx.lineTo(pt[0] - 6, pt[1]);
      ctx.closePath(); ctx.fill();
    });
    // 首字大徽记
    var ch = String(name || "旅").trim().charAt(0) || "旅";
    ctx.fillStyle = pal.ink;
    ctx.font = '700 98px "Noto Serif SC", "Songti SC", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch, 128, subtitle ? 116 : 130);
    if (subtitle) {
      ctx.globalAlpha = 0.82;
      ctx.font = '600 22px "Noto Sans SC", sans-serif';
      ctx.fillText(String(subtitle).slice(0, 6), 128, 184);
    }
    return cv.toDataURL("image/jpeg", 0.9);
  }

  function openAvatarPickerModal(targetKind, targetName) {
    var store = getStore();
    var chat = store && store.activeChat();
    if (!chat || !window.VELLUM) return;
    var vars = ensureTree(window.ST.clone(chat.variables || {}));
    var isHero = targetKind === "hero";
    var actor = isHero ? vars.主角 : ((vars[targetKind] && vars[targetKind][targetName]) || {});
    var info = isHero
      ? Object.assign({}, vars.主角.基础信息, { 职业: cleanKeys(vars.主角.基础状态.职业信息).join(" / ") || vars.主角.基础信息.职业 || "" })
      : Object.assign({}, actor.基础信息 || actor);
    var dispName = isHero ? (vars.主角.基础信息.姓名 || "未命名旅人") : targetName;
    var curUrl = isHero ? resolveHeroPortrait(vars) : resolveActorPortrait(targetName, actor, vars);
    var cands = smartAvatarCandidates(info, dispName);
    var candIdx = 0;
    var palIdx = 0;
    var cat = "all";
    var query = "";

    var html =
      '<div class="av-picker">' +
        '<div class="av-picker-top">' +
          '<div class="av-preview"><img id="av-prev-img" src="' + esc(curUrl) + '" alt="' + esc(dispName) + '" /></div>' +
          '<div class="av-preview-meta">' +
            '<strong>' + esc(dispName) + '</strong>' +
            '<p>' + esc([info.种族 || "血脉未明", info.性别 || "", info.职业 || ""].filter(Boolean).join(" · ") || "选择肖像、生成纹章或上传图片") + '</p>' +
            '<div class="av-quick-btns">' +
              '<button type="button" class="btn btn-sm btn-wax" id="av-btn-smart">✦ 智能匹配默认头像</button>' +
              '<button type="button" class="btn btn-sm" id="av-btn-emblem">✦ 生成纹章头像</button>' +
              '<label class="btn btn-sm av-upload-lbl">↑ 上传本地图片<input type="file" id="av-file-inp" accept="image/*" hidden /></label>' +
              '<button type="button" class="btn btn-sm" id="av-btn-apply">应用当前预览</button>' +
              '<button type="button" class="btn btn-sm" id="av-btn-reset">恢复自动</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="av-filter-bar">' +
          '<div class="av-cats">' +
            [['all','全部'],['race','异种族'],['combat','冒险战斗'],['magic','施法神职'],['civil','贵族市井']].map(function (c) {
              return '<button type="button" class="micro-btn' + (c[0] === 'all' ? ' is-on' : '') + '" data-avcat="' + c[0] + '">' + c[1] + '</button>';
            }).join('') +
          '</div>' +
          '<input type="search" id="av-search" placeholder="搜索种族或职业（如 精灵 / 血族 / 骑士）…" />' +
        '</div>' +
        '<div class="av-grid" id="av-grid"></div>' +
      '</div>';

    var m = window.VELLUM.openModal("头像工坊 · " + dispName, html);
    if (!m) return;
    var prevImg = m.body.querySelector("#av-prev-img");
    var grid = m.body.querySelector("#av-grid");
    var selectedUrl = curUrl;

    async function saveAvatar(url, msg) {
      await mutateVars(function (v) {
        v.$avatarMap = v.$avatarMap || {};
        if (isHero) {
          if (url) v.主角.基础信息.头像 = url;
          else delete v.主角.基础信息.头像;
          var hName = String(v.主角.基础信息.姓名 || "").trim();
          if (hName) {
            if (url) v.$avatarMap[hName] = url;
            else delete v.$avatarMap[hName];
          }
        } else if (v[targetKind] && v[targetKind][targetName]) {
          if (url) v[targetKind][targetName].头像 = url;
          else delete v[targetKind][targetName].头像;
          if (url) v.$avatarMap[targetName] = url;
          else delete v.$avatarMap[targetName];
        }
      }, msg || "头像已更新");
      window.VELLUM.closeModal();
    }

    function drawGrid() {
      var kw = query.trim().toLowerCase();
      var list = AVATAR_CATALOG.filter(function (item) {
        if (cat !== "all" && item.cat !== cat) return false;
        if (!kw) return true;
        return (item.l + " " + item.tags + " " + item.id).toLowerCase().indexOf(kw) >= 0;
      });
      grid.innerHTML = !list.length
        ? '<div class="sf-empty" style="grid-column:1/-1;text-align:center;padding:24px;">未找到匹配的肖像。</div>'
        : list.map(function (item) {
            var url = roleFaceUrl(item.id);
            var on = selectedUrl === url;
            return '<button type="button" class="av-tile' + (on ? ' is-picked' : '') + '" data-avurl="' + esc(url) + '">' +
              '<img src="' + esc(url) + '" alt="' + esc(item.l) + '" loading="lazy" />' +
              '<span>' + esc(item.l) + '</span>' +
            '</button>';
          }).join("");
      grid.querySelectorAll("[data-avurl]").forEach(function (b) {
        b.onclick = function () {
          selectedUrl = b.getAttribute("data-avurl");
          prevImg.src = selectedUrl;
          saveAvatar(selectedUrl, dispName + " 的头像已更换");
        };
      });
    }

    drawGrid();

    m.body.querySelectorAll("[data-avcat]").forEach(function (b) {
      b.onclick = function () {
        cat = b.getAttribute("data-avcat");
        m.body.querySelectorAll("[data-avcat]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
        drawGrid();
      };
    });
    var sInp = m.body.querySelector("#av-search");
    if (sInp) sInp.oninput = function () { query = sInp.value; drawGrid(); };

    m.body.querySelector("#av-btn-smart").onclick = function () {
      var id = cands[candIdx % cands.length] || "adventurer_m";
      candIdx++;
      selectedUrl = roleFaceUrl(id);
      prevImg.src = selectedUrl;
      drawGrid();
    };

    m.body.querySelector("#av-btn-emblem").onclick = function () {
      selectedUrl = generateEmblemAvatar(dispName, info.种族 || info.职业 || "", palIdx++);
      prevImg.src = selectedUrl;
      drawGrid();
    };

    m.body.querySelector("#av-file-inp").onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var cv = document.createElement("canvas");
          cv.width = 256; cv.height = 256;
          var ctx = cv.getContext("2d");
          var s = Math.min(img.width, img.height);
          var sx = (img.width - s) / 2, sy = (img.height - s) / 2;
          ctx.drawImage(img, sx, sy, s, s, 0, 0, 256, 256);
          selectedUrl = cv.toDataURL("image/jpeg", 0.88);
          prevImg.src = selectedUrl;
          saveAvatar(selectedUrl, "已上传并保存自定义头像");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };

    m.body.querySelector("#av-btn-apply").onclick = function () {
      saveAvatar(selectedUrl, dispName + " 的头像已应用");
    };
    m.body.querySelector("#av-btn-reset").onclick = function () {
      saveAvatar("", "已恢复自动匹配头像");
    };
  }

  function getStore() { return window.ST && window.ST.store; }
  function toast(t, m, tp) {
    if (window.VELLUM && window.VELLUM.toast) window.VELLUM.toast(t, m, tp);
  }

  function cleanKeys(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
    return Object.keys(obj).filter(function (k) { return k && k.charAt(0) !== "_" && k.charAt(0) !== "$"; });
  }

  function ensureTree(v) {
    v = v || {};
    v.世界 = v.世界 || {};
    v.世界.世界见闻 = v.世界.世界见闻 || { 世界概况: "", 动态新闻: {} };
    v.世界.四传奇羁绊 = v.世界.四传奇羁绊 || {};
    v.世界.四传奇觉醒 = v.世界.四传奇觉醒 || {};
    v.世界.追踪记录 = v.世界.追踪记录 || {};
    v.主角 = v.主角 || {};
    v.主角.基础信息 = v.主角.基础信息 || {};
    v.主角.基础属性 = v.主角.基础属性 || { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10, 未分配点数: 0 };
    v.主角.基础状态 = v.主角.基础状态 || {};
    v.主角.基础状态.HP = v.主角.基础状态.HP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.MP = v.主角.基础状态.MP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.SP = v.主角.基础状态.SP || { 当前: 0, 最大: 0 };
    v.主角.基础状态.信仰之池 = v.主角.基础状态.信仰之池 || { 当前: 0, 最大: 0 };
    v.主角.基础状态.经验值 = v.主角.基础状态.经验值 || { 当前: 0, 升级所需: 200 };
    v.主角.基础状态.自身状态 = v.主角.基础状态.自身状态 || {};
    v.主角.基础状态.职业信息 = v.主角.基础状态.职业信息 || {};
    v.主角.资产与能力 = v.主角.资产与能力 || {};
    v.主角.资产与能力.装备栏 = v.主角.资产与能力.装备栏 || {};
    v.主角.资产与能力.物品栏 = v.主角.资产与能力.物品栏 || {};
    v.主角.资产与能力.角色技能 = v.主角.资产与能力.角色技能 || {};
    v.主角.资产与能力.魔法栏 = v.主角.资产与能力.魔法栏 || {};
    v.主角.资产与能力.神术栏 = v.主角.资产与能力.神术栏 || {};
    v.主角.资产与能力.加护 = v.主角.资产与能力.加护 || {};
    v.主角.资产与能力.权能 = v.主角.资产与能力.权能 || {};
    v.主角.资产与能力.奥义 = v.主角.资产与能力.奥义 || {};
    v.主角.任务 = v.主角.任务 || {};
    v.英灵 = v.英灵 || { 名称: "", 残响之力: 0, 状态: "沉睡" };
    v.家族 = v.家族 || { 谱系说明: "", 公账: 0, 成员: {} };
    v.产业 = v.产业 || {};
    v.同伴 = v.同伴 || {};
    v.主要NPC = v.主要NPC || {};
    v.$flags = v.$flags || {};
    v.$flags.紧张度 = v.$flags.紧张度 || { 当前值: 35, 等级: "暗流期" };
    return v;
  }

  async function mutateVars(mutator, okMsg) {
    var store = getStore();
    if (!store) return;
    var chat = store.activeChat();
    if (!chat) return;
    var next = ensureTree(window.ST.clone(chat.variables || window.ST.initialStatData()));
    if (mutator(next) === false) return;
    if (!await store.setChatVariables(next, chat)) return;
    if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
    if (window.VELLUM && window.VELLUM.syncHeader) window.VELLUM.syncHeader();
    if (okMsg) toast("状态栏已同步", okMsg, "success");
    if (sbState.lastMount && document.body.contains(sbState.lastMount)) {
      render(sbState.lastMount);
    }
  }

  function openRawVarsModal() {
    var store = getStore();
    var chat = store && store.activeChat();
    if (!chat || !window.VELLUM) return;
    var vars = ensureTree(window.ST.clone(chat.variables || {}));
    var html =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-size:12px;color:var(--ink-2);">完整 MVU 变量树（stat_data）—— 校验格式后可直接写回当前旅途</span>' +
        '<button class="btn btn-sm btn-wax" id="sb-raw-save" type="button">校验并写回</button>' +
      '</div>' +
      '<textarea id="sb-raw-json" rows="20" style="width:100%;font-family:var(--mono);font-size:11.5px;line-height:1.5;padding:10px;border-radius:8px;border:1px solid var(--line-strong);background:#fffdf8;">' +
        esc(JSON.stringify(vars, null, 2)) +
      '</textarea>';
    var m = window.VELLUM.openModal("全量变量树检视与编辑", html);
    if (!m) return;
    m.body.querySelector("#sb-raw-save").addEventListener("click", async function () {
      try {
        var parsed = JSON.parse(m.body.querySelector("#sb-raw-json").value);
        window.ST.validateManualVariables(parsed);
        if (!await store.setChatVariables(parsed, chat)) return;
        if (window.ST_HOST_BRIDGE) window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED");
        if (window.VELLUM.syncHeader) window.VELLUM.syncHeader();
        window.VELLUM.closeModal();
        toast("变量树已更新", "整棵存档状态已同步。", "success");
        if (sbState.lastMount && document.body.contains(sbState.lastMount)) render(sbState.lastMount);
      } catch (e) {
        toast("变量未保存", e.message, "danger");
      }
    });
  }

  const axes=['力量','敏捷','体质','智力','感知','魅力'];
  const tips=['搬动重物、破门和攀爬','闪避、潜行和保持平衡','耐力、抗毒和抵御寒冷','辨识魔法、推理和回忆知识','察觉异常和辨认踪迹','说服、交涉和威吓'];
  const fmt=n=>n>0?'+'+n:String(n);
  const number=(n,d=0)=>Number.isFinite(Number(n))?Number(n):d;
  const progress=(a,b)=>Math.min(100,Math.max(0,b>0?a/b*100:0));
  const icons={
    hp:'M12 21C9 18 2 13 2 7.8A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 2.8C22 13 15 18 12 21Z',
    mp:'M12 1C10 6 4 10 4 14a8 8 0 0 0 16 0C20 10 14 6 12 1ZM8 13q0 5 5 6-7 1-5-6Z',
    sp:'M1 21q3-5 6-6C4 8 15 5 22 2c-1 12-3 17-13 15l8-10C9 15 6 14 1 21Z',
    fp:'M12 0l2 7 6-3-3 6 7 2-7 2 3 6-6-3-2 7-2-7-6 3 3-6-7-2 7-2-3-6 6 3ZM12 8l-3 4 3 4 3-4Z',
    def:'M12 1L3 4v7q1 7 9 12 8-5 9-12V4ZM12 4v15q6-4 6-9V6Z',
    down:'M4 8l8 8 8-8-2-2-6 6-6-6Z',
    check:'M2 12l7 7 13-14-2-2L9 15l-5-5Z'
  };
  function glyph(key){
    return `<svg class="sf-symbol" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${icons[key]}"/></svg>`;
  }
  function gauges(pc,pool){
    const b=pc.基础状态,items=[['hp','生命',b.HP],['mp','魔力',b.MP],['sp','体力',b.SP]];
    if(pool.最大>0)items.push(['fp','信仰之池',pool]);
    const rows=items.map(([key,label,p])=>{
      const cur=number(p.当前),max=number(p.最大),pct=progress(cur,max);
      return `<div class="sf-gauge ${key} ${max<=0?'off':''}">
        <div>${glyph(key)}<b>${label}</b>${key==='hp'&&max>0&&pct<=30?'<strong>危急</strong>':''}
        <span><em>${cur}</em> / ${max}</span></div>
        <i><i style="width:${pct}%"></i></i>
        ${sbState.editMode?`<div class="sf-tweak">${['dec','inc','full'].map((op,i)=>`<button class="micro-btn" type="button" data-pool-op="${op}" data-pool="${key}">${['−5','+5','回满'][i]}</button>`).join('')}</div>`:''}
      </div>`;
    }).join('');
    const conditions=b.自身状态,keys=cleanKeys(conditions);
    const uname=(pc.基础信息&&pc.基础信息.姓名)||"旅人";
    const list=keys.map(k=>{
      const d=conditions[k];
      let desc="";
      if(d&&typeof d==='object'){
        const main=d.描述||d.效果||d.说明||d.内容||"";
        const extras=Object.keys(d).filter(sk=>sk&&sk.charAt(0)!=="_"&&!/^(描述|效果|说明|内容)$/.test(sk)&&d[sk]!=null&&d[sk]!=="")
          .map(sk=>sk+"："+readableText(d[sk],uname));
        desc=[main?readableText(main,uname):"",extras.join(" · ")].filter(Boolean).join("（")+(main&&extras.length?"）":"");
        if(!desc)desc=readableText(d,uname);
      }else{
        desc=readableText(d,uname);
      }
      return `<div><b>${esc(k)}</b>${desc?' · '+esc(desc):''}${sbState.editMode?`<button type="button" class="micro-btn" data-del-cond="${esc(k)}">移除</button>`:''}</div>`;
    }).join('');
    const edit=sbState.editMode?'<button type="button" class="micro-btn" id="sb-add-cond">添加状态</button>':'';
    return `<section aria-label="资源与状态" class="sf-vitals"><div class="sf-pools count${items.length}">${rows}</div>
      ${list?`<div class="sf-effects">${list}${edit}</div>`:edit}</section>`;
  }

  function attributes(pc){
    const attrs=pc.基础属性,free=number(attrs.未分配点数);
    const values=axes.map(k=>number(attrs[k],10));
    const peak=values.indexOf(Math.max(...values));
    const scale=Math.max(20,...values);
    const point=(i,r)=>[104+Math.sin(i*Math.PI/3)*r,86-Math.cos(i*Math.PI/3)*r].map(n=>+n.toFixed(2));
    const polygon=arr=>arr.map((r,i)=>point(i,r).join(',')).join(' ');
    const pts=values.map(v=>Math.max(0,v/scale)*59);
    const chart=`<svg viewBox="0 0 208 172" id="sf-graph" class="sf-radar" aria-hidden="true">
      <g fill="none" stroke="#a387544d">
       ${[1,.75,.5,.25].map((r,i)=>`<polygon fill="${i%2?'#c5984010':'#fff9ee42'}" points="${polygon(axes.map(()=>59*r))}"/>`).join('')}
       ${axes.map((_,i)=>`<path d="M104 86 L${point(i,59).join(' ')}"/>`).join('')}
      </g>
      <polygon points="${polygon(pts)}" fill="#3573613b" stroke="#286653" stroke-width="1.8"/>
      ${axes.map((k,i)=>{
        const [x,y]=point(i,pts[i]),[tx,ty]=point(i,i%3?86:74);
        return `<g data-axis="${i}"><circle cx="${x}" cy="${y}" r="3.3" fill="#2a6150" stroke="#fff8e6" stroke-width="1.2"/><text x="${tx}" y="${ty+5}" text-anchor="middle">${k}</text></g>`;
      }).join('')}</svg>`;
    const buttons=axes.map((name,i)=>{
      const mod=window.ST.RULES.abilityMod(values[i]);
      return `<button type="button" data-stat="${i}" aria-pressed="${i===peak}" aria-label="${name} ${values[i]}，基础修正 ${fmt(mod)}"><span>${name}</span><b>${values[i]}</b><small>${fmt(mod)}</small></button>`;
    }).join('');
    const stable=!cleanKeys(pc.基础状态.自身状态).length;
    return `<section class="sf-attributes"><div class="sf-heading"><h3>六维属性</h3>
      ${stable?`<span class="sf-fine">${glyph('check')}无异常</span>`:''}
      <button type="button" class="sf-graph-btn" aria-expanded="false" aria-controls="sf-graph">雷达图${glyph('down')}</button><button class="sf-grow" type="button" data-sf-go="growth">${free>0&&!sbState.editMode?'分配 '+free+' 点':'查看成长'} <span>›</span></button></div>
      <div class="sf-stats">${chart}<div class="sf-stats-side"><div class="sf-rows">${buttons}</div>
      <p aria-live="polite" class="sf-guide"></p></div></div></section>`;
  }

  function openRenameHeroModal() {
    var store = getStore();
    var chat = store && store.activeChat();
    if (!chat || !window.VELLUM) return;
    var vars = ensureTree(window.ST.clone(chat.variables || {}));
    var oldName = String(vars.主角.基础信息.姓名 || "").trim();
    var html =
      '<form class="sf-rename-form" id="sf-rename-form">' +
        '<p class="sf-rename-desc">修改后将同步更新状态栏、顶部铭牌、后续叙事中的主角称呼与头像绑定。</p>' +
        '<label class="sf-rename-lbl" for="sf-rename-input">新角色名</label>' +
        '<input id="sf-rename-input" class="sf-rename-input" type="text" maxlength="24" value="' + esc(oldName) + '" placeholder="请输入新的角色名字…" autocomplete="off" />' +
        '<div class="sf-rename-actions">' +
          '<button type="button" class="btn btn-sm" id="sf-rename-cancel">取消</button>' +
          '<button type="submit" class="btn btn-sm btn-wax">保存新名字</button>' +
        '</div>' +
      '</form>';
    var m = window.VELLUM.openModal("修改角色名字", html);
    if (!m || !m.body) return;
    var input = m.body.querySelector("#sf-rename-input");
    var form = m.body.querySelector("#sf-rename-form");
    var cancel = m.body.querySelector("#sf-rename-cancel");
    if (input) {
      setTimeout(function () { input.focus(); input.select(); }, 40);
    }
    if (cancel) cancel.addEventListener("click", function () { window.VELLUM.closeModal(); });
    if (form) form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var nextName = String(input ? input.value : "").trim();
      if (!nextName) {
        toast("名字不能为空", "请输入至少 1 个字符的角色名。", "warn");
        if (input) input.focus();
        return;
      }
      if (nextName === oldName) {
        window.VELLUM.closeModal();
        return;
      }
      await mutateVars(function (v) {
        v.主角.基础信息.姓名 = nextName;
        if (v.$avatarMap && oldName && v.$avatarMap[oldName] && !v.$avatarMap[nextName]) {
          v.$avatarMap[nextName] = v.$avatarMap[oldName];
        }
      }, "已更名为「" + nextName + "」");
      window.VELLUM.closeModal();
    });
  }

  function rarityInfo(rankText) {
    var V = window.ISERIA_VISUALS;
    if (V && typeof V.resolveRarityMeta === "function") return V.resolveRarityMeta(rankText);
    var r = String(rankText || "普通").trim();
    if (/唯一|太古/.test(r)) return { tier: 7, label: r || "唯一", cls: "r-tier-7", glyph: "✧" };
    if (/神话/.test(r)) return { tier: 6, label: r || "神话", cls: "r-tier-6", glyph: "❖" };
    if (/传说|传奇/.test(r)) return { tier: 5, label: r || "传说", cls: "r-tier-5", glyph: "✦" };
    if (/史诗/.test(r)) return { tier: 4, label: r || "史诗", cls: "r-tier-4", glyph: "◆" };
    if (/稀有|精良/.test(r)) return { tier: 3, label: r || "稀有", cls: "r-tier-3", glyph: "◇" };
    if (/优良|上等/.test(r)) return { tier: 2, label: r || "优良", cls: "r-tier-2", glyph: "·" };
    if (/粗制|破旧/.test(r)) return { tier: 0, label: r || "粗制", cls: "r-tier-0", glyph: "" };
    return { tier: 1, label: r || "普通", cls: "r-tier-1", glyph: "" };
  }

  function profile(pc,avatar){
    const bi=pc.基础信息,bs=pc.基础状态,ac=pc.资产与能力,exp=bs.经验值;
    const jobs=cleanKeys(bs.职业信息);
    const lv=bs.总等级??bs.等级??bs.职业信息[jobs[0]]?.等级??1;
    const title=jobs.join(' / ')||bi.职业||'暂无职业';
    const details=[bi.种族==='未知种族'?'血脉未明':bi.种族,bi.性别,bi.年龄?bi.年龄+'岁':'',bi.等阶||pc.等阶||'普通','公会 '+(bs.冒险者等级||'F')+' 级'].filter(Boolean);
    const cur=number(exp.当前),max=number(exp.升级所需,200);
    return `<header class="sf-hero">
      <button type="button" class="sf-avatar sf-avatar-btn" id="sb-pick-avatar" title="点击更换主角头像或生成默认头像" aria-label="更换主角头像"><img alt="" src="${esc(avatar)}"><span class="sf-av-hint">换头像</span><b>Lv. ${esc(lv)}</b></button>
      <div class="sf-name"><h2><span>${esc(bi.姓名||'未命名旅人')}</span><button type="button" class="sf-rename-btn${sbState.editMode?' is-edit':''}" id="sb-rename-btn" title="修改角色名字" aria-label="修改角色名字">✎${sbState.editMode?' 改名':''}</button> <small>${esc(title)}</small></h2>
      <p>${esc(details.join(' · '))}</p>
      <div class="sf-armor"><span>${glyph('def')} 防御 <b>${esc(pc.防御值??bs.防御值??10)}</b></span>
      <span><img alt="" src="assets/codex/svg/resources/01-coin.svg">${esc(ac.货币??0)}${sbState.editMode?'<button class="micro-btn" id="sb-gold-plus" type="button">+10</button>':''}</span></div></div>
      <details class="sf-tools"><summary aria-label="角色工具" title="角色工具"><svg width="22" height="8" viewBox="0 0 22 8" fill="currentColor" aria-hidden="true"><circle cx="3" cy="4" r="2"/><circle cx="11" cy="4" r="2"/><circle cx="19" cy="4" r="2"/></svg></summary><div class="sf-popup"><button type="button" id="sb-open-rename">修改角色名</button><button type="button" id="sb-open-avatar">更换主角头像</button><button type="button" id="sb-toggle-edit">${sbState.editMode?'退出修改':'修改模式'}</button><button type="button" id="sb-open-raw">全量变量树</button></div></details>
      <button type="button" class="sf-exp" data-sf-go="growth" title="查看成长"><span>历练</span><i><i style="width:${progress(cur,max)}%"></i></i><b>${cur} / ${max}</b></button>
    </header>`;
  }
  function navigation(){
    const keys=['status','ability','divine','quest','ally'];
    const other=TABS.filter(t=>!keys.includes(t.k));
    const active=other.find(t=>t.k===sbState.tab);
    const item=t=>`<button class="sf-tab ${t.k===sbState.tab?'btn-wax':''}" type="button" data-sbtab="${t.k}" aria-pressed="${t.k===sbState.tab}"><img src="${esc(t.ico)}" alt="">${t.l}</button>`;
    return `<nav class="sf-nav" aria-label="旅人档案">${keys.map(k=>item(TABS.find(t=>t.k===k))).join('')}<details class="sf-more ${active?'sf-selected':''}"><summary>${active?active.l:'更多'}${glyph('down')}</summary><div class="sf-popup">${other.map(item).join('')}</div></details></nav>`;
  }
  function equipSlotBadge(name, slotOrCat, rank) {
    var V = window.ISERIA_VISUALS;
    var rm = rarityInfo(rank || "普通");
    var ico = V ? V.resolveGearOrItemIcon(name, slotOrCat) : "assets/codex/svg/gear/01-sword.svg";
    var frm = V ? V.resolveRarityFrame(rank || "普通") : ("assets/codex/svg/rarity/tier-" + rm.tier + ".svg");
    var isRaster = /\.(?:webp|png|jpe?g)(?:\?|$)/i.test(ico);
    return (
      '<span class="codex-icon-slot ' + rm.cls + (isRaster ? ' is-art' : '') + '" title="' + esc(rm.label) + '">' +
        '<img class="slot-ico" src="' + esc(ico) + '" alt="" />' +
        '<img class="slot-frame" src="' + esc(frm) + '" alt="" />' +
      '</span>'
    );
  }

  function renderSkillListCard(title, obj, emptyText) {
    const keys = cleanKeys(obj), V = window.ISERIA_VISUALS;
    const rows = keys.map(name => {
      const val=obj[name], icon=V ? V.resolveSkillIcon(name) : "assets/codex/svg/skills/sun-orb.svg";
      const fields=typeof val==="object" && val!==null ? Object.entries(val).filter(([k])=>!k.startsWith("_")) : [["描述",val]];
      const words=v=>esc(readableText(v));
      const meta=[], description=[];
      for(const [key,v] of fields){
        if(key==="描述" || key==="说明") description.push('<p>'+words(v)+'</p>');
        else if(key==="等级") meta.push('<span>Lv. '+words(v)+'</span>');
        else if(key==="类型") meta.push('<span>'+words(v)+'</span>');
        else if(/^消耗(SP|MP|HP|信仰|信仰之池)$/.test(key)) meta.push('<span class="sf-cost">消耗 '+words(v)+' '+esc(key.slice(2))+'</span>');
        else description.push('<p><b>'+esc(key)+'：</b>'+words(v)+'</p>');
      }
      return '<div class="sf-art-row"><img src="'+esc(icon)+'" alt=""><div><div class="sf-art-title"><strong>'+esc(name)+'</strong>'+meta.join("")+'</div>'+description.join("")+'</div></div>';
    });
    return '<div class="card sf-read sf-skill-list" tabindex="-1"><div class="card-head"><span class="card-title">'+esc(title)+'</span><span class="tag">'+keys.length+'</span></div>'+
      (rows.join("")||'<p class="sf-empty">'+esc(emptyText||"暂无记录")+'</p>')+'</div>';
  }

  function barRow(label, cur, max, color, key) {
    var c = Number(cur) || 0, m = Number(max) || 0;
    var pct = m > 0 ? Math.max(0, Math.min(100, Math.round((c / m) * 100))) : 0;
    return (
      '<div style="display:flex;flex-direction:column;gap:3px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
          '<b style="color:var(--ink-1);">' + esc(label) + '</b>' +
          '<div style="display:flex;align-items:center;gap:5px;">' +
            (sbState.editMode && key
              ? '<button class="micro-btn" data-pool-op="dec" data-pool="' + key + '" type="button">-5</button>' +
                '<button class="micro-btn" data-pool-op="inc" data-pool="' + key + '" type="button">+5</button>' +
                '<button class="micro-btn" data-pool-op="full" data-pool="' + key + '" type="button">满</button>'
              : '') +
            '<span style="font-family:var(--mono);color:var(--ink-0);">' + c + ' / ' + m + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="height:6px;border-radius:99px;background:var(--vellum-2);border:1px solid var(--line);overflow:hidden;">' +
          '<div style="height:100%;width:' + pct + '%;background:' + color + ';transition:width 0.25s;"></div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderKVCard(title, obj, emptyText) {
    var keys = cleanKeys(obj);
    return (
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + keys.length + '</span></div>' +
        (!keys.length
          ? '<div style="font-size:12px;color:var(--ink-3);">' + esc(emptyText || "暂无记录") + '</div>'
          : '<div style="display:flex;flex-direction:column;gap:6px;">' +
              keys.map(function (k) {
                var val = obj[k];
                var body = typeof val === "object" && val !== null
                  ? Object.keys(val).filter(function (sk) { return sk.charAt(0) !== "_"; }).map(function (sk) {
                      return '<span style="margin-right:8px;"><b>' + esc(sk) + '：</b>' + esc(readableText(val[sk])) + '</span>';
                    }).join("")
                  : esc(val);
                return '<div style="padding:7px 10px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;">' +
                  '<div style="font-weight:700;color:var(--wax);margin-bottom:2px;">' + esc(k) + '</div>' +
                  '<div style="color:var(--ink-1);line-height:1.6;">' + body + '</div>' +
                '</div>';
              }).join("") +
            '</div>') +
      '</div>'
    );
  }

  function illustratedTrait(plate,label,title,description){
    return '<article class="sb-trait"><img alt="" src="assets/codex/plates/lore'+plate+'.webp"><div><small>'+label+'</small><b>'+esc(title)+'</b><p>'+esc(description)+'</p></div></article>';
  }

  // 只读世界书中的术式库字面量，不执行模板，也不把图鉴条目写进已习得列表。
  function schoolOf(faith){
    const state=getStore().state, ids=new Set(state.settings.activeLorebookIds||[]);
    for(const book of state.lorebooks||[]){
      if(!ids.has(book.id))continue;
      const entry=book.entries.find(e=>!e.disable && e.enabled!==false && (e.comment||e.name||"").includes("信仰神术控制器"));
      const literal=entry?.content?.match(/_faLib\s*=\s*("(?:[^"\\]|\\.)*")/);
      if(!literal)continue;
      let text;
      try{text=JSON.parse(literal[1])}catch{continue}
      for(const part of text.split(/\n(?=【)/)){
        const god=part.match(/^【([^】]+)】/)?.[1];
        if(!god || !(god===faith || god.split("·").at(-1)===faith))continue;
        return [...part.matchAll(/^    ([^:\n：]+)[:：]\s*(.+)$/gm)].map(m=>[m[1].trim(),m[2].split("；上限")[0]]);
      }
    }
    return [];
  }

  function renderDivine(pc){
    const pool=window.ST.faithPool(pc),faith=String(pc.基础信息.信仰||"无信仰").trim();
    const known=pc.资产与能力.神术栏,names=cleanKeys(known);
    const school=schoolOf(faith),more=school.filter(([name])=>!names.includes(name));
    const cast=(title,action,disabled=false)=>'<button type="button" class="btn btn-sm" data-prayer="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+title+'</button>';
    const spell=(name,desc,control)=>'<article><div><b>'+esc(name)+'</b><p>'+esc(desc)+'</p></div>'+control+'</article>';
    const hint=!pool.最大?'信仰池尚未开启。神术系职业可通过授职获得信仰池。':'祈祷恢复 1d4 + 感知修正，短休恢复三成，长休回满。';
    return '<section class="sb-faith"><header><small>神术与信仰之池</small><h3>'+esc(faith)+'</h3>'+
      '<div>信仰之池 <b>'+pool.当前+' / '+pool.最大+'</b></div><progress value="'+pool.当前+'" max="'+(pool.最大||1)+'"></progress></header>'+
      '<article><div><b>静心祈祷</b><p>'+hint+'</p></div>'+
      (pool.最大?cast(pool.当前>=pool.最大?'已满':'祈祷','我停下来静心祈祷，请求恢复信仰之池。',pool.当前>=pool.最大):cast('问询','我向附近的神职人员打听神术授职与信仰之池的开启条件。'))+'</article>'+
      '<h4>已掌握的神术 · '+names.length+'</h4>'+
      (names.map(name=>{
        const s=known[name]||{},cost=window.ST.spellCost(s,s.等级||1),passive=s.被动===true||s.类型==="被动";
        return spell(name+(passive?' · 被动':' · 信仰 '+cost),s.描述||s.效果||(typeof s==='string'?s:'')||school.find(x=>x[0]===name)?.[1]||'暂无术式描述',
          passive?'':cast(pool.当前<cost?'信仰不足':'施术','我尝试施展神术「'+name+'」，目标是',pool.当前<cost));
      }).join("")||'<p>尚未掌握神术。可向神殿导师求教。</p>')+
      (more.length?'<h4>本神系可研习 · '+more.length+'</h4>'+more.map(([n,d])=>spell(n,d,cast("求教","我想向"+faith+"的神官请教神术「"+n+"」的研习条件。"))).join(""):'')+
      '<p>点击操作会填入行动栏。补充目标并发送后，由剧情回合结算。</p></section>';
  }

  function renderTabBody(vars) {
    var pc = vars.主角, bi = pc.基础信息, bs = pc.基础状态, ac = pc.资产与能力, wd = vars.世界;

    if (sbState.tab === "status") {
      var circuit = bi.魔力回路 || {};
      var qual = bi.资质 || {};
      var vis = window.ISERIA_VISUALS;
      var faith = vis ? vis.resolveFaith(bi.信仰 || "") : null;
      var raceName = bi.种族 && bi.种族 !== "未知种族" ? bi.种族 : "";
      var raceVis = raceName && vis ? vis.resolveRaceVisual(raceName) : null;
      var raceBadge = (raceVis && raceVis.crest) || (vis ? vis.resolveBadge(bi.种族 || bi.所属势力 || "") : "");
      return (
        attributes(pc) +
        '<div class="sf-origin"><div class="sf-heading"><h3>血脉与天赋</h3></div></div>' +
        '<div class="grid-2 sf-plates">' +
          '<div class="faith-shrine-card" style="min-height:132px;">' +
            '<img class="fs-bg" src="' + esc(raceVis?.portrait || "assets/scenes/云中秘境.webp") + '" alt="" />'  +
            '<div class="fs-grad"></div>' +
            '<div class="fs-body">' +
              (raceBadge ? '<img class="fs-crest" src="' + esc(raceBadge) + '" alt="" />' : '') +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:10px;color:rgba(251,246,234,0.82);letter-spacing:0.06em;">种族与血脉</div>' +
                '<div style="font-family:var(--serif);font-size:15px;font-weight:700;color:#fbf6ea;">' + esc(raceName || "血脉未明") + '</div>' +
                '<div style="font-size:11px;color:rgba(251,246,234,0.85);line-height:1.45;">' + esc(raceName ? bi.种族修正 || "暂无种族修正记录" : "此存档未记录种族") + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="faith-shrine-card" style="min-height:132px;">' +
            (faith ? '<img class="fs-bg" src="' + esc(faith.portrait) + '" alt="' + esc(faith.name) + '" />' : '<img class="fs-bg" src="assets/scenes/圣光之初.webp" style="opacity:0.45;filter:grayscale(0.35);" alt="" />') +
            '<div class="fs-grad"></div>' +
            '<div class="fs-body">' +
              (faith ? '<img class="fs-crest" src="' + esc(faith.crest) + '" alt="" />' : '<img class="fs-crest" src="assets/codex/svg/nav/07-sun.svg" style="opacity:0.65;" alt="" />') +
              '<div style="min-width:0;flex:1;">' +
                '<div style="font-size:10px;color:rgba(251,246,234,0.82);letter-spacing:0.06em;">神明信仰圣龛</div>' +
                '<div style="font-family:var(--serif);font-size:15px;font-weight:700;color:#fff0c4;">' + esc(bi.信仰 || "无神明信仰") + '</div>' +
                '<div style="font-size:11px;color:rgba(251,246,234,0.85);line-height:1.45;">' + esc(bi.信仰简述 || (bi.信仰 ? "与所敬神明保有灵性感应。" : "未向任何神座献上誓约。")) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          illustratedTrait(0,"魔力回路",typeof circuit==="string"?circuit:circuit.品阶||"无回路",circuit.描述||"尚未测定魔力回路。") +
          illustratedTrait(2,"天赋资质",typeof qual==="string"?qual:qual.等级||"平庸",qual.描述||("经验获取效率 "+(qual.经验获取效率??100)+"%")) +
        '</div>'
      );
    }

    if (sbState.tab === "divine") return renderDivine(pc);
    if (sbState.tab === "ability") {
      var slots = (window.ISERIA && window.ISERIA.EQUIP_SLOTS) || ["主手", "副手", "头部", "颈部", "躯干", "手部", "足部", "腰部", "戒指"];
      var eqs = ac.装备栏 || {};
      var inv = ac.物品栏 || {};
  function collectAffixEntries(raw) {
    var out = [];
    if (!raw) return out;
    if (typeof raw === "string") {
      if (raw.trim()) out.push(["词条", raw.trim()]);
      return out;
    }
    if (Array.isArray(raw)) {
      raw.forEach(function (x, i) {
        if (x && typeof x === "object") {
          collectAffixEntries(x).forEach(function (pair) { out.push(pair); });
        } else if (x != null && String(x).trim()) {
          out.push(["词条 " + (i + 1), String(x).trim()]);
        }
      });
      return out;
    }
    if (typeof raw === "object") {
      Object.keys(raw).forEach(function (k) {
        if (!k || k.charAt(0) === "_") return;
        var v = raw[k];
        if (v == null || v === "") return;
        if (typeof v === "object" && !Array.isArray(v)) {
          // 嵌套如 { 词条效果: { 锈蚀: "..." } } 直接展平
          var inner = collectAffixEntries(v);
          if (inner.length) inner.forEach(function (pair) { out.push(pair); });
        } else {
          out.push([k, readableText(v)]);
        }
      });
    }
    return out;
  }

  function mergeItemRecord(primary, fallback) {
    var a = (primary && typeof primary === "object") ? primary : {};
    var b = (fallback && typeof fallback === "object") ? fallback : {};
    var out = Object.assign({}, b, a);
    if ((!a.面板效果 || !Object.keys(a.面板效果).length) && b.面板效果) out.面板效果 = b.面板效果;
    if ((!a.附加词条 || !Object.keys(a.附加词条).length) && b.附加词条) out.附加词条 = b.附加词条;
    if (!a.其它说明 && !a.描述 && (b.其它说明 || b.描述)) {
      if (b.其它说明) out.其它说明 = b.其它说明;
      if (b.描述) out.描述 = b.描述;
    }
    return out;
  }

  function itemPreviewChips(it) {
    var chips = [];
    var cat = it && it.物品大类 ? String(it.物品大类).trim() : "";
    var slot = it && it.装备位 && it.装备位 !== "无" ? String(it.装备位).trim() : "";
    if (cat && cat !== "一般物品") chips.push({ label: cat, cls: "is-meta" });
    if (slot) chips.push({ label: slot, cls: "is-slot" });
    var stats = (it && it.面板效果 && typeof it.面板效果 === "object") ? it.面板效果 : null;
    if (stats) {
      Object.keys(stats).forEach(function (k) {
        if (!k || k.charAt(0) === "_") return;
        var val = readableText(stats[k]);
        if (!val) return;
        if (val.length <= 12 && chips.length < 4) {
          chips.push({ label: k.replace(/值$/, "") + " " + val, cls: "is-stat" });
        }
      });
    }
    var affixes = collectAffixEntries(it && it.附加词条);
    if (affixes.length) {
      chips.push({ label: affixes.length + " 词条", cls: "is-affix" });
    }
    return chips;
  }

  function renderItemDossier(it, fallbackSlot) {
    var obj = (it && typeof it === "object") ? it : {};
    var cat = obj.物品大类 ? String(obj.物品大类).trim() : "";
    var slot = obj.装备位 && obj.装备位 !== "无" ? String(obj.装备位).trim() : (fallbackSlot || "");
    var statObj = (obj.面板效果 && typeof obj.面板效果 === "object" && !Array.isArray(obj.面板效果)) ? obj.面板效果 : null;
    var shortStats = [], longEffects = [];
    if (statObj) {
      Object.keys(statObj).forEach(function (k) {
        if (!k || k.charAt(0) === "_") return;
        var v = readableText(statObj[k]);
        if (!v) return;
        if (v.length <= 16 && !/[。；\n]/.test(v)) shortStats.push([k, v]);
        else longEffects.push([k, v]);
      });
    } else if (obj.面板效果 != null && String(obj.面板效果).trim()) {
      longEffects.push(["面板效果", readableText(obj.面板效果)]);
    }

    var affixes = collectAffixEntries(obj.附加词条);
    var used = /^(物品名|名称|物品大类|品阶|装备位|面板效果|附加词条|数量|其它说明|描述|说明|_.*)$/;
    var extras = [];
    Object.keys(obj).forEach(function (k) {
      if (used.test(k)) return;
      var v = readableText(obj[k]);
      if (v) extras.push([k, v]);
    });
    var lore = String(obj.其它说明 || obj.描述 || obj.说明 || "").trim();

    var parts = [];
    // 顶部属性标识条
    var metaTags = [];
    if (cat) metaTags.push('<span><small>类别</small>' + esc(cat) + '</span>');
    if (slot) metaTags.push('<span><small>部位</small>' + esc(slot) + '</span>');
    if (obj.数量 != null && Number(obj.数量) > 0) metaTags.push('<span><small>数量</small>×' + esc(obj.数量) + '</span>');
    if (metaTags.length) parts.push('<div class="sf-id-meta">' + metaTags.join("") + '</div>');

    // ① 数值面板（短数值 2 列网格）
    if (shortStats.length || longEffects.length) {
      var statBody = "";
      if (shortStats.length) {
        statBody += '<div class="sf-id-stat-grid">' + shortStats.map(function (pair) {
          return '<div class="sf-id-stat"><em>' + esc(pair[0]) + '</em><b>' + esc(pair[1]) + '</b></div>';
        }).join("") + '</div>';
      }
      if (longEffects.length) {
        statBody += '<div class="sf-id-effect-list">' + longEffects.map(function (pair) {
          return '<div class="sf-id-effect"><strong>' + esc(pair[0]) + '</strong><p>' + esc(pair[1]) + '</p></div>';
        }).join("") + '</div>';
      }
      parts.push('<div class="sf-id-sec"><div class="sf-id-h">◆ 面板数值与效果</div>' + statBody + '</div>');
    }

    // ② 附加词条与特殊机制
    if (affixes.length) {
      parts.push(
        '<div class="sf-id-sec"><div class="sf-id-h">✦ 附加词条与特殊机制</div>' +
          '<div class="sf-id-affix-list">' + affixes.map(function (pair) {
            return '<div class="sf-id-affix"><strong>' + esc(pair[0]) + '</strong><p>' + esc(pair[1]) + '</p></div>';
          }).join("") + '</div>' +
        '</div>'
      );
    }

    // ③ 其他额外属性
    if (extras.length) {
      parts.push(
        '<div class="sf-id-sec"><div class="sf-id-h">◇ 额外信息</div>' +
          '<div class="sf-id-stat-grid">' + extras.map(function (pair) {
            return '<div class="sf-id-stat"><em>' + esc(pair[0]) + '</em><b>' + esc(pair[1]) + '</b></div>';
          }).join("") + '</div>' +
        '</div>'
      );
    }

    // ④ 器物志 / 描述与来历
    if (lore) {
      parts.push('<div class="sf-id-lore">' + esc(lore) + '</div>');
    }

    if (!parts.length) {
      parts.push('<div class="sf-id-lore">暂无详细数值记录。</div>');
    }
    return '<div class="sf-item-dossier">' + parts.join("") + '</div>';
  }

      var bagKeys = cleanKeys(inv).filter(function (nm) {
        if (!sbState.bagSearch.trim()) return true;
        return nm.toLowerCase().indexOf(sbState.bagSearch.trim().toLowerCase()) >= 0;
      }).sort(function (a, b) {
        var ta = rarityInfo((inv[a] && inv[a].品阶) || "普通").tier;
        var tb = rarityInfo((inv[b] && inv[b].品阶) || "普通").tier;
        return tb - ta;
      });
      return (
        '<div class="card sf-read sf-equipment">' +
          '<div class="card-head"><span class="card-title">九槽装备栏</span><span class="tag">' + cleanKeys(eqs).length + ' 已着装</span><button type="button" class="sf-to-skills">技能 '+glyph('down')+'</button></div>' +
          '<div class="sf-equipment-grid">' +
            slots.map(function (sl) {
              var rawIt = eqs[sl];
              var nm = typeof rawIt === "object" && rawIt ? (rawIt.物品名 || rawIt.名称 || "") : (rawIt || "");
              var merged = nm ? mergeItemRecord(rawIt, inv[nm]) : {};
              var rnk = (merged && merged.品阶) || (nm ? "普通" : "粗制");
              var rm = rarityInfo(rnk);
              var eqKey = "eq:" + sl;
              var isOpen = !!(nm && sbState.expandedItems[eqKey]);
              var eqChips = nm ? itemPreviewChips(merged).filter(function (c) { return c.cls === "is-stat" || c.cls === "is-affix"; }).slice(0, 2) : [];
              return '<div class="sf-slot ' + (nm ? rm.cls + ' is-clickable' + (isOpen ? ' is-open' : '') : 'sf-vacant') + '"' + (nm ? ' data-item-toggle="' + esc(eqKey) + '" role="button" tabindex="0" aria-expanded="' + (isOpen ? 'true' : 'false') + '"' : '') + '>' +
                '<div class="sf-slot-main">' +
                  equipSlotBadge(nm || sl, sl, rnk) +
                  '<div class="sf-slot-text"><span>' + esc(sl) + (nm && rm.tier >= 2 ? ' <i class="sf-rank-pill ' + rm.cls + '">' + (rm.glyph ? rm.glyph + ' ' : '') + esc(rm.label) + '</i>' : '') + '</span><b>' + esc(nm || '空') + '</b>' +
                    (eqChips.length ? '<div class="sf-slot-chips">' + eqChips.map(function (c) { return '<span class="sf-mini-chip ' + c.cls + '">' + esc(c.label) + '</span>'; }).join("") + '</div>' : '') +
                  '</div>' +
                  (nm ? '<div class="sf-slot-actions"><span class="sf-item-caret">' + (isOpen ? '收起' : '详情') + glyph('down') + '</span><button class="micro-btn" aria-label="卸下' + esc(nm) + '" data-unequip="' + esc(sl) + '" type="button">卸下</button></div>' : '') +
                '</div>' +
                (isOpen ? renderItemDossier(merged, sl) : '') +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card sf-read sf-items">' +
          '<div class="card-head"><span class="card-title">行囊物品 (' + cleanKeys(inv).length + ')</span>' +
            '<div class="sf-bag-tools">' +
              '<input id="sb-bag-q" value="' + esc(sbState.bagSearch) + '" aria-label="搜索物品" placeholder="搜物品…" style="padding:3px 7px;border:1px solid var(--line-strong);border-radius:5px;background:#fffdf8;font-size:14px;width:122px;min-height:38px;" />' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-add-item-btn" type="button">+ 发放</button>' : '') +
            '</div>' +
          '</div>' +
          (!bagKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">行囊为空。</div>'
            : bagKeys.map(function (nm) {
                var it = inv[nm] || {};
                var qty = typeof it === "object" ? (Number(it.数量) || 1) : 1;
                var slot = (it && it.装备位 && it.装备位 !== "无") ? it.装备位 : "";
                var rnk = (it && it.品阶) || "普通";
                var rm = rarityInfo(rnk);
                var bagKey = "bag:" + nm;
                var isOpen = !!sbState.expandedItems[bagKey];
                var chips = itemPreviewChips(it);
                var shortDesc = String((it && (it.其它说明 || it.描述)) || "").trim();
                return '<div class="bag-edit-row ' + rm.cls + ' is-clickable' + (isOpen ? ' is-open' : '') + '">' +
                  '<div class="sf-item-summary" data-item-toggle="' + esc(bagKey) + '" role="button" tabindex="0" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
                    equipSlotBadge(nm, (it && (it.装备位 || it.物品大类)) || nm, rnk) +
                    '<div class="sf-item-body">' +
                      '<div class="sf-item-head"><strong class="sf-item-name">' + esc(nm) + '</strong><span class="sf-rank-pill ' + rm.cls + '">' + (rm.glyph ? rm.glyph + ' ' : '') + esc(rm.label) + '</span><span class="sf-item-qty">×' + qty + '</span></div>' +
                      (chips.length ? '<div class="sf-chip-row">' + chips.map(function (c) { return '<span class="sf-mini-chip ' + c.cls + '">' + esc(c.label) + '</span>'; }).join("") + '</div>' : '') +
                      (!isOpen && shortDesc ? '<div class="sf-item-note is-clamp">' + esc(shortDesc) + '</div>' : '') +
                    '</div>' +
                    '<div class="sf-item-side">' +
                      '<span class="sf-item-caret">' + (isOpen ? '收起' : '数值') + glyph('down') + '</span>' +
                      '<div class="sf-item-buttons">' +
                        (slot ? '<button class="micro-btn" data-equip-nm="' + esc(nm) + '" type="button">装备</button>' : '') +
                        (sbState.editMode ? '<button class="micro-btn" data-bag-op="inc" data-bag-nm="' + esc(nm) + '" type="button">+</button><button class="micro-btn" data-bag-op="dec" data-bag-nm="' + esc(nm) + '" type="button">-</button><button class="micro-btn" data-bag-op="del" data-bag-nm="' + esc(nm) + '" type="button" style="color:var(--wax);">删</button>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  (isOpen ? renderItemDossier(it, slot) : '') +
                '</div>';
              }).join("")) +
        '</div>' +
        renderSkillListCard("角色技艺与技能", ac.角色技能, "尚未习得专属技艺。") +
        renderSkillListCard("魔法术式栏", ac.魔法栏, "尚未刻印魔法术式。") +
        renderSkillListCard("神术祈祷栏", ac.神术栏, "尚未掌握神术。")
      );
    }

    if (sbState.tab === "quest") {
      var qMap = pc.任务 || {};
      var qKeys = cleanKeys(qMap);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">旅途委托与主线任务</span>' +
            (sbState.editMode ? '<button class="micro-btn" id="sb-add-quest" type="button">+ 新任务</button>' : '<span class="tag">' + qKeys.length + '</span>') +
          '</div>' +
          (!qKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">当前暂无在案任务，随剧情触发后将自动记录于此。</div>'
            : qKeys.map(function (k) {
                var q = qMap[k] || {};
                var uname = (bi && bi.姓名) || "旅人";
                var stTxt = (typeof q === "object" && q.状态) ? q.状态 : "进行中";
                var metaBadges = typeof q === "object"
                  ? [
                      q.等级 ? ("等阶：" + readableText(q.等级, uname)) : "",
                      q.类型 ? ("类型：" + readableText(q.类型, uname)) : "",
                      q.来源 ? ("来源：" + readableText(q.来源, uname)) : "",
                      q.期限 ? ("期限：" + readableText(q.期限, uname)) : ""
                    ].filter(Boolean)
                  : [];
                var qBody = typeof q === "object"
                  ? readableText(q.内容 || q.目标 || q.说明 || q.描述 || (function () {
                      var rest = {};
                      Object.keys(q).forEach(function (rk) {
                        if (rk.charAt(0) !== "_" && !/^(等级|类型|来源|期限|预估报酬|奖励|报酬|状态)$/.test(rk)) rest[rk] = q[rk];
                      });
                      return rest;
                    })(), uname)
                  : readableText(q, uname);
                var qReward = typeof q === "object" ? readableText(q.预估报酬 || q.奖励 || q.报酬 || "", uname) : "";
                return '<div style="padding:9px 11px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:8px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                    '<strong style="font-family:var(--serif);font-size:13.5px;">' + esc(k) + '</strong>' +
                    '<div style="display:flex;gap:4px;">' +
                      '<span class="tag is-wax">' + esc(stTxt) + '</span>' +
                      (sbState.editMode ? '<button class="micro-btn" data-q-toggle="' + esc(k) + '" type="button">切状态</button><button class="micro-btn" data-q-del="' + esc(k) + '" type="button">删</button>' : '') +
                    '</div>' +
                  '</div>' +
                  (metaBadges.length
                    ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:5px;">' +
                        metaBadges.map(function (mb) { return '<span class="tag" style="font-size:11px;padding:1px 7px;">' + esc(mb) + '</span>'; }).join("") +
                      '</div>'
                    : '') +
                  (qBody ? '<div style="font-size:12.5px;color:var(--ink-1);line-height:1.65;">' + esc(qBody) + '</div>' : '') +
                  (qReward ? '<div style="font-size:11.5px;color:var(--bronze);margin-top:5px;padding-top:4px;border-top:1px dashed var(--line);"><b>预估报酬：</b>' + esc(qReward) + '</div>' : '') +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    if (sbState.tab === "news") {
      var ten = (vars.$flags && vars.$flags.紧张度) || { 当前值: 35, 等级: "暗流期" };
      var bonds = wd.四传奇羁绊 || {};
      var newsMap = (wd.世界见闻 && wd.世界见闻.动态新闻) || {};
      var feed = (window.ISERIA && window.ISERIA.FEED) || [];
      var visNews = window.ISERIA_VISUALS;
      var wIco = visNews ? visNews.resolveWeatherIcon(wd.时间, wd.天气) : "assets/codex/svg/weather/02-sun.svg";
      var regIco = visNews ? visNews.resolveRegionFlag(wd.当前位置 || wd.当前地点) : "assets/codex/svg/regions/world.svg";
      return (
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="' + esc(wIco) + '" style="width:20px;height:20px;" />当前时空与气象</span>' +
            '<span class="tag is-wax" style="display:inline-flex;align-items:center;gap:4px;"><img src="assets/codex/svg/resources/24-fire.svg" style="width:13px;height:13px;" />' + esc(ten.等级 || "暗流期") + ' · ' + esc(ten.当前值 != null ? ten.当前值 : 35) + '</span>' +
          '</div>' +
          '<div class="grid-2" style="font-size:12.5px;color:var(--ink-1);">' +
            '<div><b>圣光历日期：</b>' + esc(wd.日期 || "未记录") + '</div>' +
            '<div><b>时辰与天象：</b>' + esc((wd.时间 || "白天") + " · " + (wd.天气 || "晴")) + '</div>' +
            '<div style="grid-column:1/3;display:flex;align-items:center;gap:6px;">' + (regIco ? '<img src="' + esc(regIco) + '" style="width:18px;height:18px;" />' : '') + '<b>所在境域：</b>' + esc((wd.当前位置 || "") + (wd.当前地点 ? (" — " + wd.当前地点) : "") || "未定区域") + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">四传奇羁绊</span></div>' +
          '<div class="grid-2">' +
            Object.keys(bonds).map(function (k) {
              return '<div style="padding:6px 9px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;font-size:12.5px;">' +
                '<span>' + esc(k) + '</span><b>' + esc(bonds[k] || 0) + '</b>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        (cleanKeys(newsMap).length ? renderKVCard("局内世界动态", newsMap, "") : "") +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">大陆传闻简报</span></div>' +
          feed.map(function (f) {
            return '<div style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:12px;">' +
              '<span class="tag" style="margin-right:6px;">' + esc(f.time) + '</span>' + f.text +
            '</div>';
          }).join("") +
        '</div>'
      );
    }

    if (sbState.tab === "ally") {
      var heroDisplayName = String((bi && bi.姓名) || "旅人").trim() || "旅人";
      var formatVal = function (val) {
        if (val == null) return "";
        if (typeof val === "string") return val.replace(/\{\{\s*user\s*\}\}/gi, heroDisplayName);
        if (typeof val === "number" || typeof val === "boolean") return String(val);
        if (Array.isArray(val)) return val.map(formatVal).filter(Boolean).join("、");
        if (typeof val === "object") {
          if (val.当前 != null && (val.最大 != null || val.升级所需 != null)) return val.当前 + "/" + (val.最大 != null ? val.最大 : val.升级所需);
          return cleanKeys(val).map(function (k) {
            var sub = val[k];
            if (sub && typeof sub === "object") return k + "（" + formatVal(sub) + "）";
            return k + "：" + sub;
          }).join(" · ");
        }
        return "";
      };

      var inferTier = function (explicitTier, lv) {
        if (explicitTier && String(explicitTier).trim()) return String(explicitTier).trim();
        var n = Number(lv) || 1;
        if (n >= 20) return "传说";
        if (n >= 15) return "史诗";
        if (n >= 10) return "精英";
        if (n >= 5) return "超凡";
        return "普通";
      };

      var parsePool = function (raw, fallbackMax) {
        if (raw == null) return null;
        if (typeof raw === "object") {
          var cur = number(raw.当前, 0);
          var max = raw.最大 != null ? number(raw.最大, cur) : (raw.升级所需 != null ? number(raw.升级所需, fallbackMax || 100) : (fallbackMax || cur));
          return { cur: cur, max: max };
        }
        if (typeof raw === "string" && raw.indexOf("/") > 0) {
          var sp = raw.split("/");
          return { cur: number(sp[0], 0), max: number(sp[1], fallbackMax || 100) };
        }
        if (typeof raw === "number") return { cur: raw, max: fallbackMax || raw };
        return null;
      };

      var renderPersonDossier = function (nm, p, isCompanion) {
        var grp = isCompanion ? "同伴" : "主要NPC";
        var pInfo = (p.基础信息 && typeof p.基础信息 === "object") ? p.基础信息 : p;
        var pState = (p.基础状态 && typeof p.基础状态 === "object") ? p.基础状态 : p;
        var pAssets = (p.资产与能力 && typeof p.资产与能力 === "object") ? p.资产与能力 : p;
        var pAttrs = (p.基础属性 && typeof p.基础属性 === "object") ? p.基础属性 : ((p.属性 && typeof p.属性 === "object") ? p.属性 : {});

        var totalLv = number(pState.总等级 != null ? pState.总等级 : (pState.等级 != null ? pState.等级 : p.等级), 1);
        var tierTxt = inferTier(pInfo.等阶 || p.等阶, totalLv);
        var jobInfoObj = (pState.职业信息 && typeof pState.职业信息 === "object") ? pState.职业信息 : ((p.职业信息 && typeof p.职业信息 === "object") ? p.职业信息 : {});
        var jobKeys = cleanKeys(jobInfoObj);
        var jobText = jobKeys.length
          ? jobKeys.map(function (jk) {
              var jv = jobInfoObj[jk];
              return jk + (jv && jv.等级 ? (" Lv." + jv.等级) : "");
            }).join(" / ")
          : (typeof (pInfo.职业 || p.职业) === "string" ? (pInfo.职业 || p.职业) : "");

        // 1. 身份与位置标签（对齐原卡同伴头）
        var chips = [
          pInfo.种族 || p.种族 ? ["种族", pInfo.种族 || p.种族] : null,
          pInfo.性别 || p.性别 ? ["性别", pInfo.性别 || p.性别] : null,
          pInfo.年龄 || p.年龄 ? ["年龄", String(pInfo.年龄 || p.年龄).replace(/岁$/, "") + "岁"] : null,
          ["等阶", tierTxt],
          ["等级", "Lv." + totalLv],
          jobText ? ["职业", jobText] : null,
          pInfo.身份 || p.身份 ? ["身份", pInfo.身份 || p.身份] : null,
          pInfo.所属势力 || p.所属势力 || p.势力 ? ["势力", pInfo.所属势力 || p.所属势力 || p.势力] : null,
          p.关系 || p.关系分类 ? ["关系", p.关系 || p.关系分类] : null,
          p.态度 ? ["态度", p.态度] : null,
          p.状态 ? ["状态", p.状态] : null,
          p.当前位置 || p.当前地点 || p.位置 ? ["所在", p.当前位置 || p.当前地点 || p.位置] : null,
          p.出生年月日 || pInfo.出生年月日 ? ["生辰", p.出生年月日 || pInfo.出生年月日] : null
        ].filter(Boolean);

        // 2. 生命 · 魔力 · 体力 · 经验值（1:1 复刻原卡 4 大状态条，始终展示 EXP）
        var hpPool = parsePool(pState.HP != null ? pState.HP : p.HP, 0) || { cur: 0, max: 0 };
        var mpPool = parsePool(pState.MP != null ? pState.MP : p.MP, 0) || { cur: 0, max: 0 };
        var spPool = parsePool(pState.SP != null ? pState.SP : p.SP, 0) || { cur: 0, max: 0 };
        var expRaw = pState.经验值 != null ? pState.经验值 : (pState.经验 != null ? pState.经验 : (p.经验值 != null ? p.经验值 : p.EXP));
        var expPool = parsePool(expRaw, 100) || { cur: 0, max: 100 };
        var fpPool = parsePool(pState.信仰之池 != null ? pState.信仰之池 : p.信仰之池, 0);

        var bars = isCompanion
          ? [
              ["HP", "hp", hpPool],
              ["MP", "mp", mpPool],
              ["SP", "sp", spPool],
              ["EXP", "exp", expPool]
            ].concat(fpPool && (fpPool.max > 0 || fpPool.cur > 0) ? [["信仰", "fp", fpPool]] : [])
          : [
              ["HP", "hp", hpPool],
              ["MP", "mp", mpPool],
              ["SP", "sp", spPool],
              expRaw != null ? ["EXP", "exp", expPool] : null
            ].filter(function (x) { return x && (x[2].max > 0 || x[2].cur > 0 || x[0] === "EXP"); });

        var defVal = pState.防御值 ?? p.防御值 ?? p.防御 ?? (isCompanion ? 10 : null);
        var combatMeta = [
          defVal != null ? ("防御 " + defVal) : "",
          (pState.先攻修正 ?? p.先攻修正 ?? p.先攻) != null ? ("先攻 " + (pState.先攻修正 ?? p.先攻修正 ?? p.先攻)) : "",
          (pState.移速 ?? p.移速 ?? p.移动速度) ? ("移速 " + (pState.移速 ?? p.移速 ?? p.移动速度)) : ""
        ].filter(Boolean);

        // 3. 六维基础属性 + 未分配点数 + 锁定属性（1:1 复刻原卡）
        var attrLocked = p._属性锁定 === true || p._全锁定 === true;
        var freePts = number(pAttrs.未分配点数, 0);
        var freeJobLv = number(pState.待分配职业等级, 0);
        var hasAnyAttr = isCompanion || axes.some(function (ax) { return pAttrs[ax] != null; });
        var attrHtml = "";
        if (hasAnyAttr) {
          var attrCells = axes.map(function (ax) {
            var val = number(pAttrs[ax], 10);
            var mod = window.ST && window.ST.RULES ? window.ST.RULES.abilityMod(val) : Math.floor((val - 10) / 2);
            var canPlus = isCompanion && (sbState.editMode || freePts > 0) && val < 27;
            return '<div class="sf-pd-attr"><span>' + ax + '</span><b>' + val + '</b><small>' + fmt(mod) + '</small>' +
              (canPlus ? '<button type="button" class="sf-pd-plus" data-comp-attr-inc="' + esc(ax) + '" data-comp-n="' + esc(nm) + '" title="' + ax + ' +1">+</button>' : '') +
            '</div>';
          });
          attrHtml =
            '<div class="sf-pd-sec">' +
              '<div class="sf-pd-h"><span>基础属性</span>' +
                (isCompanion
                  ? '<button type="button" class="sf-pd-lock-btn' + (attrLocked ? ' is-locked' : '') + '" data-comp-attr-lock="' + esc(nm) + '" title="锁定后禁止 AI 随意修改属性">' + (attrLocked ? '已锁属性' : '锁定属性') + '</button>'
                  : '') +
              '</div>' +
              '<div class="sf-pd-attrs">' + attrCells.join("") + '</div>' +
              (isCompanion
                ? '<div class="sf-pd-level-row"><span>未分配属性点：<b>' + freePts + '</b></span><span>待分配职业等级：<b>' + freeJobLv + '</b></span></div>'
                : '') +
            '</div>';
        }

        // 3.5 自身状态（异常/增益状态）
        var rawSelfStatuses = (pState.自身状态 && typeof pState.自身状态 === "object") ? pState.自身状态 : {};
        var selfStatusKeys = cleanKeys(rawSelfStatuses);
        var statusHtml = selfStatusKeys.length
          ? '<div class="sf-pd-sec"><div class="sf-pd-h">自身状态</div>' +
              selfStatusKeys.map(function (sk) {
                var sv = rawSelfStatuses[sk];
                var desc = (sv && typeof sv === "object") ? (sv.描述 || sv.效果 || formatVal(sv)) : String(sv || "");
                return '<div class="sf-pd-kv is-warn"><em>' + esc(sk) + '</em><span>' + esc(desc) + '</span></div>';
              }).join("") +
            '</div>'
          : "";

        // 4. 职业信息（原卡独立区块：职业 + Lv + 技能点）
        var jobHtml = jobKeys.length
          ? '<div class="sf-pd-sec"><div class="sf-pd-h">职业信息</div><div class="sf-pd-jobs">' +
              jobKeys.map(function (jk) {
                var jv = jobInfoObj[jk] || {};
                return '<div class="sf-pd-job"><strong>' + esc(jk) + '</strong><span>Lv.' + esc(jv.等级 || 1) + '</span><small>技能点 ' + esc(jv.技能点 || 0) + '</small></div>';
              }).join("") +
            '</div></div>'
          : "";

        // 5. 技能 / 魔法 / 神术 / 权能 / 奥义 / 攻击手段
        var evSheet = window.EncounterView && typeof window.EncounterView.sheet === "function" ? window.EncounterView.sheet(p) : "";
        var abilityBlocks = [];
        var renderSkillMap = function (label, obj, accentCls) {
          if (!obj) return;
          if (typeof obj === "string") {
            if (obj.trim()) abilityBlocks.push('<div class="sf-pd-kv ' + (accentCls || '') + '"><em>' + label + '</em><span>' + esc(obj) + '</span></div>');
            return;
          }
          if (Array.isArray(obj)) {
            obj.forEach(function (item) {
              var txt = formatVal(item);
              if (txt) abilityBlocks.push('<div class="sf-pd-kv ' + (accentCls || '') + '"><em>' + label + '</em><span>' + esc(txt) + '</span></div>');
            });
            return;
          }
          cleanKeys(obj).forEach(function (sk) {
            var sv = obj[sk];
            var desc = (sv && typeof sv === "object")
              ? [sv.消耗SP ? ("SP " + sv.消耗SP) : "", sv.消耗MP ? ("MP " + sv.消耗MP) : "", sv.消耗信仰 ? ("信仰 " + sv.消耗信仰) : "", sv.描述 || sv.效果 || ""].filter(Boolean).join(" · ")
              : String(sv || "");
            abilityBlocks.push('<div class="sf-pd-skill ' + (accentCls || '') + '"><div><strong>' + esc(sk) + '</strong><small>' + esc(label) + '</small></div>' + (desc ? '<p>' + esc(desc) + '</p>' : '') + '</div>');
          });
        };
        if (!evSheet) {
          renderSkillMap("技能", p.技能, "");
          renderSkillMap("技能", pAssets.角色技能, "");
          renderSkillMap("魔法", pAssets.魔法栏 || p.魔法栏, "is-mp");
          renderSkillMap("神术", pAssets.神术栏 || p.神术栏, "is-fp");
        }
        renderSkillMap("权能", p.权能 || pAssets.权能, "is-gold");
        renderSkillMap("奥义", p.奥义 || pAssets.奥义, "is-wax");
        renderSkillMap("加护", p.加护 || pAssets.加护, "is-gold");
        if (p.攻击) renderSkillMap("攻击", p.攻击, "");
        if (p.能力) renderSkillMap("能力", p.能力, "");
        var skillHtml = (evSheet || abilityBlocks.length)
          ? '<div class="sf-pd-sec"><div class="sf-pd-h">技艺 · 技能 · 权能奥义</div>' + (evSheet || "") + abilityBlocks.join("") + '</div>'
          : "";

        // 6. 装备栏（1:1 复刻原卡 5 槽位，支持卸下）
        var compEquip = (p.装备栏 && typeof p.装备栏 === "object") ? p.装备栏 : ((pAssets.装备栏 && typeof pAssets.装备栏 === "object") ? pAssets.装备栏 : {});
        var slotNames = ["头部", "颈部", "躯干", "腿部", "双手"];
        ["主手", "副手"].forEach(function (extraSl) {
          if (compEquip[extraSl] && compEquip[extraSl].物品名) slotNames.push(extraSl);
        });
        var hasEquipObj = isCompanion || cleanKeys(compEquip).length > 0;
        var equipHtml = "";
        if (hasEquipObj) {
          equipHtml =
            '<div class="sf-pd-sec"><div class="sf-pd-h">装备栏</div><div class="sf-pd-equips">' +
              slotNames.map(function (sl) {
                var it = compEquip[sl];
                var hasIt = it && typeof it === "object" && !!it.物品名;
                var fx = hasIt && it.面板效果 && typeof it.面板效果 === "object" ? formatVal(it.面板效果) : "";
                return '<div class="sf-pd-slot' + (hasIt ? ' is-filled' : '') + '">' +
                  '<span class="sf-pd-sl-name">' + esc(sl) + '</span>' +
                  (hasIt
                    ? '<span class="sf-pd-sl-item"><b class="sf-pd-rk">[' + esc(it.品阶 || "普通") + ']</b> ' + esc(it.物品名) + (fx ? ' <small>(' + esc(fx) + ')</small>' : '') + '</span>' +
                      (isCompanion ? '<button type="button" class="sf-pd-mini-btn is-wax" data-comp-unequip="' + esc(sl) + '" data-comp-n="' + esc(nm) + '">卸下</button>' : '')
                    : '<span class="sf-pd-sl-empty">— 空 —</span>') +
                '</div>';
              }).join("") +
            '</div>' +
            (p.装备 ? '<div class="sf-pd-kv" style="margin-top:4px;"><em>随身持装</em><span>' + esc(formatVal(p.装备)) + '</span></div>' : '') +
            '</div>';
        } else if (p.装备) {
          equipHtml = '<div class="sf-pd-sec"><div class="sf-pd-h">持装</div><div class="sf-pd-kv"><em>装备</em><span>' + esc(formatVal(p.装备)) + '</span></div></div>';
        }

        // 7. 同伴物品栏（1:1 复刻原卡背包，支持穿戴与锁定防删）
        var compBag = (p.物品栏 && typeof p.物品栏 === "object") ? p.物品栏 : ((pAssets.物品栏 && typeof pAssets.物品栏 === "object") ? pAssets.物品栏 : {});
        var bagKeys = cleanKeys(compBag);
        var lockedItems = (p._锁定物品 && typeof p._锁定物品 === "object") ? p._锁定物品 : {};
        var bagHtml = (isCompanion || bagKeys.length)
          ? '<div class="sf-pd-sec"><div class="sf-pd-h"><span>物品栏</span><small>' + bagKeys.length + ' 项</small></div>' +
              (!bagKeys.length
                ? '<div class="sf-empty" style="font-size:12.5px;">暂无随身物品。</div>'
                : '<div class="sf-pd-bag">' + bagKeys.map(function (inm) {
                    var iv = compBag[inm] || {};
                    var qty = iv.数量 != null ? iv.数量 : 1;
                    var rk = iv.品阶 || "普通";
                    var slot = iv.装备位 && iv.装备位 !== "无" ? iv.装备位 : "";
                    var desc = iv.其它说明 || iv.描述 || (iv.面板效果 ? formatVal(iv.面板效果) : "");
                    var isLocked = !!lockedItems[inm] || p._全锁定 === true;
                    return '<div class="sf-pd-bag-row">' +
                      '<div class="sf-pd-bag-main"><b>[' + esc(rk) + '] ' + esc(inm) + '</b> <small>×' + esc(qty) + '</small>' +
                        (isLocked ? ' <span class="sf-pd-lock-tag">已锁</span>' : '') +
                        (desc ? '<p>' + esc(desc) + '</p>' : '') +
                      '</div>' +
                      (isCompanion
                        ? '<div class="sf-pd-bag-acts">' +
                            (slot ? '<button type="button" class="sf-pd-mini-btn" data-comp-equip="' + esc(inm) + '" data-comp-n="' + esc(nm) + '">装备</button>' : '') +
                            '<button type="button" class="sf-pd-mini-btn' + (isLocked ? ' is-locked' : '') + '" data-comp-item-lock="' + esc(inm) + '" data-comp-n="' + esc(nm) + '">' + (isLocked ? '解锁' : '锁定') + '</button>' +
                          '</div>'
                        : '') +
                    '</div>';
                  }).join("") + '</div>') +
            '</div>'
          : "";

        // 8. 角色简介（外貌 / 性格 / 背景故事 / 羁绊 / 记忆，彻底过滤内部元数据如 人物ID）
        var narrativeFields = ["外貌", "性格", "背景故事", "背景", "简介", "描述", "说明", "羁绊", "目标", "秘密", "记忆", "备注"];
        var seenKeys = new Set([
          "头像", "姓名", "名字", "人物ID", "id", "ID", "uid", "在队", "离队",
          "_全锁定", "_属性锁定", "_锁定物品",
          "基础信息", "基础状态", "基础属性", "属性", "资产与能力",
          "种族", "性别", "年龄", "出生年月日", "等级", "总等级", "等阶",
          "职业", "职业信息", "身份", "所属势力", "势力", "关系", "关系分类", "态度", "状态",
          "当前位置", "当前地点", "位置", "好感度",
          "HP", "MP", "SP", "EXP", "经验值", "经验", "信仰之池",
          "防御值", "防御", "先攻修正", "先攻", "移速", "移动速度",
          "攻击", "能力", "技能", "角色技能", "魔法栏", "神术栏", "权能", "奥义", "加护",
          "装备栏", "装备", "物品栏", "心里话"
        ]);
        var bioRows = [];
        narrativeFields.forEach(function (fk) {
          seenKeys.add(fk);
          var val = p[fk] != null ? p[fk] : (pInfo !== p ? pInfo[fk] : null);
          if (val != null && String(formatVal(val)).trim()) {
            bioRows.push('<div class="sf-pd-bio"><em>' + esc(fk) + '</em><p>' + esc(formatVal(val)) + '</p></div>');
          }
        });
        cleanKeys(p).forEach(function (rk) {
          if (seenKeys.has(rk) || /^_/.test(rk)) return;
          var txt = formatVal(p[rk]);
          if (txt && txt.trim()) bioRows.push('<div class="sf-pd-kv"><em>' + esc(rk) + '</em><span>' + esc(txt) + '</span></div>');
        });
        var bioHtml = bioRows.length ? '<div class="sf-pd-sec"><div class="sf-pd-h">角色简介</div>' + bioRows.join("") + '</div>' : "";

        // 9. 心里话（原卡底部引言样式）
        var thoughtVal = p.心里话 != null ? p.心里话 : (pInfo !== p ? pInfo.心里话 : null);
        var thoughtHtml = (thoughtVal != null && String(formatVal(thoughtVal)).trim())
          ? '<div class="sf-pd-bio is-quote"><em>心里话</em><p>「' + esc(formatVal(thoughtVal)) + '」</p></div>'
          : "";

        return (
          '<div class="sf-person-dossier">' +
            (chips.length ? '<div class="sf-pd-chips">' + chips.map(function (c) { return '<span><small>' + esc(c[0]) + '</small>' + esc(c[1]) + '</span>'; }).join("") + '</div>' : '') +
            (bars.length || combatMeta.length
              ? '<div class="sf-pd-sec"><div class="sf-pd-h"><span>生命 · 魔力 · 体力 · 经验值</span>' + (combatMeta.length ? '<small>' + esc(combatMeta.join(" · ")) + '</small>' : '') + '</div>' +
                  (bars.length ? '<div class="sf-pd-bars">' + bars.map(function (b) {
                    var pct = progress(b[2].cur, b[2].max);
                    return '<div class="sf-pd-bar ' + b[1] + '"><div><b>' + b[0] + '</b><span>' + b[2].cur + ' / ' + b[2].max + '</span></div><i><i style="width:' + pct + '%"></i></i></div>';
                  }).join("") + '</div>' : '') +
                '</div>'
              : '') +
            attrHtml +
            statusHtml +
            jobHtml +
            skillHtml +
            equipHtml +
            bagHtml +
            bioHtml +
            thoughtHtml +
            '<div class="sf-pd-foot">' +
              '<button type="button" class="micro-btn" data-person-av="' + esc(nm) + '" data-person-g="' + grp + '">更换头像</button>' +
              (isCompanion
                ? '<button type="button" class="micro-btn' + (p._全锁定 ? ' is-locked' : '') + '" data-comp-full-lock="' + esc(nm) + '" title="一键锁定：属性与物品栏只读，防止 AI 误删修改">' + (p._全锁定 ? '解除全锁' : '一键全锁') + '</button>'
                : '') +
              (sbState.editMode
                ? '<button type="button" class="micro-btn" data-fav-op="inc" data-fav-g="' + grp + '" data-fav-n="' + esc(nm) + '">好感 +5</button>' +
                  '<button type="button" class="micro-btn" data-fav-op="dec" data-fav-g="' + grp + '" data-fav-n="' + esc(nm) + '">好感 -5</button>' +
                  '<button type="button" class="micro-btn" data-person-heal="' + esc(nm) + '" data-person-g="' + grp + '">生命回满</button>'
                : '') +
            '</div>' +
          '</div>'
        );
      };

      var renderPeopleGroup = function (title, map, isCompanion) {
        var ks = cleanKeys(map);
        var grp = isCompanion ? "同伴" : "主要NPC";
        return (
          '<div class="card sf-read sf-people">' +
            '<div class="card-head"><span class="card-title">' + esc(title) + '</span><span class="tag">' + ks.length + '</span></div>' +
            (!ks.length
              ? '<div class="sf-empty">当前暂无在案' + esc(title) + '。</div>'
              : ks.map(function (nm) {
                  var p = map[nm] || {};
                  var key = grp + ":" + nm;
                  var open = !!sbState.expandedPeople[key];
                  var pState = (p.基础状态 && typeof p.基础状态 === "object") ? p.基础状态 : p;
                  var hp = parsePool(pState.HP != null ? pState.HP : p.HP, 0);
                  var mp = parsePool(pState.MP != null ? pState.MP : p.MP, 0);
                  var sp = parsePool(pState.SP != null ? pState.SP : p.SP, 0);
                  var exp = parsePool(pState.经验值 != null ? pState.经验值 : p.经验值, 100);
                  var totalLv = number(pState.总等级 != null ? pState.总等级 : (pState.等级 != null ? pState.等级 : p.等级), 1);
                  var tierTxt = isCompanion ? inferTier(p.等阶, totalLv) : (p.等阶 || "");
                  var fav = p.好感度 != null ? p.好感度 : "—";
                  var favNum = typeof p.好感度 === "number" ? Math.max(0, Math.min(100, p.好感度)) : 0;
                  var av = resolveActorPortrait(nm, p, vars);
                  var roleTxt = (p.基础信息 && p.基础信息.职业) || (typeof p.职业 === "string" ? p.职业 : "");
                  return '<div class="sf-person is-clickable' + (open ? ' is-open' : '') + '">' +
                    '<div class="sf-person-summary" role="button" tabindex="0" aria-expanded="' + open + '" data-person-toggle="' + esc(key) + '">' +
                      (av
                        ? '<img src="' + esc(av) + '" alt="' + esc(nm) + '" class="sf-portrait" />'
                        : '<div class="sf-portrait">' + esc(nm.slice(0, 1)) + '</div>') +
                      '<div style="flex:1;min-width:0;">' +
                        '<div class="sf-person-head">' +
                          '<div class="sf-person-name"><strong>' + esc(nm) + '</strong> ' +
                            (roleTxt ? '<span class="sf-role">' + esc(roleTxt) + '</span>' : '') +
                            (isCompanion ? '<span class="tag">Lv.' + totalLv + ' · ' + esc(tierTxt) + '</span>' : (tierTxt ? '<span class="tag">' + esc(tierTxt) + '</span>' : '')) +
                            (p._全锁定 ? '<span class="sf-pd-lock-tag">全锁</span>' : (p._属性锁定 ? '<span class="sf-pd-lock-tag">属性锁</span>' : '')) +
                            (p.关系分类 ? ' <span class="tag">' + esc(p.关系分类) + '</span>' : '') +
                          '</div>' +
                          '<div class="sf-liking">' +
                            '<span class="tag is-wax">好感 ' + esc(fav) + '</span>' +
                            '<span class="sf-person-caret" aria-hidden="true">' + (open ? '收起' : '详情') + glyph('down') + '</span>' +
                          '</div>' +
                        '</div>' +
                        (typeof p.好感度 === "number" ? '<div style="height:6px;border-radius:99px;background:rgba(145,108,52,0.14);overflow:hidden;margin-bottom:5px;"><i style="display:block;height:100%;width:' + favNum + '%;background:linear-gradient(90deg,#c58a3c,#962920);"></i></div>' : '') +
                        '<div class="sf-person-notes">' +
                          (hp ? ('<span class="sf-mini-stat is-hp">HP ' + hp.cur + '/' + hp.max + '</span>') : '') +
                          (mp && (mp.max > 0 || mp.cur > 0) ? ('<span class="sf-mini-stat is-mp">MP ' + mp.cur + '/' + mp.max + '</span>') : '') +
                          (sp && (sp.max > 0 || sp.cur > 0) ? ('<span class="sf-mini-stat is-sp">SP ' + sp.cur + '/' + sp.max + '</span>') : '') +
                          (isCompanion ? ('<span class="sf-mini-stat is-exp">EXP ' + (exp ? (exp.cur + '/' + exp.max) : '0/100') + '</span>') : '') +
                          (p.当前位置 || p.当前地点 || p.位置 ? ('<div class="sf-mini-loc">所在：' + esc(p.当前位置 || p.当前地点 || p.位置) + '</div>') : '') +
                          (!open && p.心里话 ? ('<div style="margin-top:3px;font-style:italic;color:var(--ink-1);">「' + esc(formatVal(p.心里话)) + '」</div>') : '') +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                    (open ? renderPersonDossier(nm, p, isCompanion) : '') +
                  '</div>';
                }).join("")) +
          '</div>'
        );
      };
      return renderPeopleGroup("同行同伴", vars.同伴, true) + renderPeopleGroup("主要人物志", vars.主要NPC, false);
    }

    if (sbState.tab === "transcend") {
      var sp = vars.英灵 || {};
      var fp = bs.信仰之池 || { 当前: 0, 最大: 0 };
      var visTr = window.ISERIA_VISUALS;
      var spAvatar = visTr ? (visTr.resolveHeroAwaken(sp.名称 || "") || visTr.resolveHeroAvatar(sp.名称 || "")) : "";
      var faithTr = visTr ? visTr.resolveFaith(bi.信仰 || "") : null;
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="assets/codex/svg/resources/16-wing.svg" style="width:18px;height:18px;" />英灵共鸣契约</span><span class="tag is-wax">' + esc(sp.状态 || "沉睡") + '</span></div>' +
          '<div style="display:flex;gap:11px;align-items:center;">' +
            (spAvatar ? '<img src="' + esc(spAvatar) + '" style="width:56px;height:56px;border-radius:10px;object-fit:cover;border:1.5px solid var(--bronze);flex-shrink:0;" />' : '') +
            '<div style="font-size:12.5px;color:var(--ink-1);display:flex;flex-direction:column;gap:5px;min-width:0;">' +
              '<div><b>契主英灵：</b>' + esc(sp.名称 || "尚未缔结英灵契约") + '</div>' +
              '<div><b>残响之力：</b>' + esc(sp.残响之力 || 0) + ' / 100　<b>羁绊：</b>' + esc(sp.羁绊值 || 0) + '</div>' +
              (sp.英灵技 && sp.英灵技.名称 ? '<div><b>英灵奥义：</b>' + esc(sp.英灵技.名称) + '（冷却 ' + esc(sp.英灵技.冷却 || 0) + '）</div>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title" style="display:flex;align-items:center;gap:6px;"><img src="' + esc(faithTr ? faithTr.crest : "assets/codex/svg/resources/15-cross.svg") + '" style="width:18px;height:18px;" />信仰之池</span></div>' +
          barRow("神术信仰蓄积", fp.当前, fp.最大, "linear-gradient(90deg, #d7aa55, #962920)", "fp") +
        '</div>' +
        renderKVCard("本源加护", ac.加护, "尚未获得本源加护。") +
        renderKVCard("权能", ac.权能, "未持有权能。") +
        renderSkillListCard("个人奥义", ac.奥义, "尚未觉醒奥义。")
      );
    }

    if (sbState.tab === "growth") {
      var exp = bs.经验值 || { 当前: 0, 升级所需: 200 };
      var jobs = cleanKeys(bs.职业信息).filter(name => bs.职业信息[name] && typeof bs.职业信息[name] === "object");
      var freePts = Number(pc.基础属性.未分配点数) || 0;
      var attrKeys = ["力量", "敏捷", "体质", "智力", "感知", "魅力"];
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">等级与修为成长</span><span class="tag is-wax">Lv.' + esc(bs.总等级 || 1) + ' · ' + esc(bi.等阶 || pc.等阶 || "普通") + '</span></div>' +
          barRow("升级经验 (EXP)", exp.当前, exp.升级所需 || 200, "linear-gradient(90deg, #8e692e, #b5362b)", null) +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);margin-top:8px;">' +
            '<span>待分配职业等级：<b>' + esc(bs.待分配职业等级 || 0) + '</b></span>' +
            '<span>自由属性点：<b>' + freePts + '</b></span>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">六维属性加点</span>' +
            (sbState.editMode ? '<span class="tag is-wax">修改模式：直接加减</span>' : (freePts > 0 ? '<span class="tag is-wax">有可用点数 +' + freePts + '</span>' : '<span class="tag">只读</span>')) +
          '</div>' +
          '<div class="grid-3 sf-add">' +
            attrKeys.map(function (ak) {
              var val = Number(pc.基础属性[ak]) || 10;
              var canPlus = val < 27 && (sbState.editMode || freePts > 0);
              return '<div style="padding:8px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;">' +
                '<div><div style="font-size:11px;color:var(--ink-3);">' + ak + '</div><b style="font-family:var(--serif);font-size:15px;">' + val + '</b></div>' +
                '<div style="display:flex;gap:3px;">' +
                  (sbState.editMode ? '<button class="micro-btn" aria-label="减少' + ak + '" data-attr-op="dec" data-attr="' + ak + '" type="button">-</button>' : '') +
                  (canPlus ? '<button class="micro-btn" aria-label="增加' + ak + '" data-attr-op="inc" data-attr="' + ak + '" type="button">+</button>' : '') +
                '</div>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">职业成长</span><span class="tag">可分配 ' + esc(bs.待分配职业等级 || 0) + '</span></div>' +
          (jobs.length ? jobs.map(function (name) {
            var job = bs.职业信息[name];
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)">' +
              '<span><b>' + esc(name) + ' · Lv.' + esc(job.等级 || 0) + '</b>　技能点 ' + esc(job.技能点 || 0) + '</span>' +
              (bs.待分配职业等级 >= 1 ? '<button type="button" class="micro-btn" style="width:auto;min-height:40px;padding:0 12px" data-sf-job="' + esc(name) + '">提升 1 级</button>' : '') +
            '</div>';
          }).join("") : '尚无可分配的职业') +
        '</div>'
      );
    }

    if (sbState.tab === "ledger") {
      var recMap = wd.追踪记录 || {};
      var recKeys = cleanKeys(recMap).slice().reverse();
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">经济与事件追踪流水</span><span class="tag">' + recKeys.length + ' 笔</span></div>' +
          (!recKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">暂无收支或道具变更流水记录。</div>'
            : '<div style="display:flex;flex-direction:column;gap:6px;">' +
                recKeys.slice(0, 40).map(function (k) {
                  var r = recMap[k] || {};
                  return '<div style="padding:7px 9px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;">' +
                    '<div style="display:flex;justify-content:space-between;"><b>' + esc(r.类型 || k) + '</b><span style="color:var(--ink-3);font-size:11px;">' + esc(r.时间 || "") + '</span></div>' +
                    '<div style="color:var(--ink-1);">' + esc(readableText(r.说明 || r.内容 || r.描述 || r, (bi && bi.姓名) || "旅人")) + '</div>' +
                  '</div>';
                }).join("") +
              '</div>') +
        '</div>'
      );
    }

    if (sbState.tab === "family") {
      var fam = vars.家族 || { 谱系说明: "", 公账: 0, 成员: {} };
      var mems = fam.成员 || {};
      var mKeys = cleanKeys(mems);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">家族谱系与公账</span>' +
            '<div style="display:flex;gap:5px;align-items:center;">' +
              '<span class="tag is-wax">公账 ' + esc(fam.公账 || 0) + ' 金盾</span>' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-fam-fund" type="button">+50 公账</button><button class="micro-btn" id="sb-fam-add" type="button">+ 成员</button>' : '') +
            '</div>' +
          '</div>' +
          '<div style="font-size:12.5px;color:var(--ink-2);line-height:1.65;">' + esc(fam.谱系说明 || "尚未建立或录谱家族世系。") + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">家族成员与培养</span><span class="tag">' + mKeys.length + ' 人</span></div>' +
          (!mKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">暂无在录家族成员。</div>'
            : mKeys.map(function (nm) {
                var m = mems[nm] || {};
                return '<div style="padding:8px 10px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:7px;font-size:12px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<strong>' + esc(nm) + ' · ' + esc(m.关系 || "族亲") + '</strong>' +
                    '<span class="tag">' + esc(m.存亡 || "健在") + '</span>' +
                  '</div>' +
                  '<div style="color:var(--ink-2);margin-top:3px;">' +
                    (m.职业或特长 ? ('特长：' + esc(m.职业或特长) + '　') : '') +
                    (m.培养方向 ? ('培养：' + esc(m.培养方向) + '　') : '') +
                    (m.好感度 != null ? ('亲厚：' + esc(m.好感度)) : '') +
                  '</div>' +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    if (sbState.tab === "industry") {
      var ind = vars.产业 || {};
      var iKeys = cleanKeys(ind);
      return (
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">名下产业与商铺经营</span>' +
            '<div style="display:flex;gap:5px;">' +
              '<button class="btn btn-sm" id="sb-settle-industry" type="button">✦ 结算周期收益</button>' +
              (sbState.editMode ? '<button class="micro-btn" id="sb-add-ind" type="button">+ 新建产业</button>' : '') +
            '</div>' +
          '</div>' +
          (!iKeys.length
            ? '<div style="font-size:12px;color:var(--ink-3);">名下尚无登记产业，置办商铺或工坊后可在此管理并结算日营收。</div>'
            : iKeys.map(function (nm) {
                var p = ind[nm] || {};
                return '<div style="padding:9px 11px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);margin-bottom:8px;font-size:12px;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<strong>' + esc(nm) + '</strong>' +
                    '<span class="tag is-wax">' + esc(p.状态 || "营业中") + '</span>' +
                  '</div>' +
                  '<div style="color:var(--ink-2);margin-top:4px;">' +
                    '地点：' + esc(p.地点 || "未知") + '　日收益：' + esc(p.日收益 || p.收益 || 0) + ' 金盾' +
                  '</div>' +
                '</div>';
              }).join("")) +
        '</div>'
      );
    }

    return "";
  }

  function render(container) {
    sbState.lastMount = container;
    var store = getStore();
    if (!store) return;
    var chat = store.activeChat();
    var vars = ensureTree(window.ST.clone((chat && chat.variables) || window.ST.initialStatData()));
    var pc = vars.主角, bi = pc.基础信息;
    var faithView = window.ST.faithPool(pc);
    const avatar=resolveHeroPortrait(vars);
    const onStatus=sbState.tab==="status";
    const wasTab=container.querySelector(".sf-tab.btn-wax")?.dataset.sbtab;
    container.innerHTML='<div class="sb-wrap sf-wrap">'+profile(pc,avatar)+navigation()+
      (sbState.editMode?'<button type="button" class="sf-editing">正在修改角色 · 点击退出</button>':'')+
      (onStatus||sbState.editMode?gauges(pc,faithView):'')+
      '<div class="sf-body">'+renderTabBody(vars)+'</div></div>';
    if(wasTab!==sbState.tab)container.scrollTop=0;

    const menus=[...container.querySelectorAll(".sf-tools,.sf-more")];
    const view=container.querySelector('.sf-wrap');
    view.addEventListener('click',e=>menus.forEach(m=>{if(!m.contains(e.target))m.open=false}));
    view.addEventListener('focusout',e=>{
      if(e.relatedTarget)menus.forEach(m=>{if(!m.contains(e.relatedTarget))m.open=false});
    });
    view.addEventListener('keydown',e=>{
      if(e.key!=='Escape')return;
      const m=menus.find(d=>d.open);
      if(m){e.stopPropagation();m.open=false;m.querySelector('summary').focus()}
    });
    container.querySelectorAll('[data-sbtab],[data-sf-go]').forEach(btn=>btn.onclick=()=>{
      sbState.tab=btn.dataset.sbtab||btn.dataset.sfGo;
      render(container);
      container.scrollTop=0;
      const active=container.querySelector('.sf-tab.btn-wax');
      (active.closest('details')?.querySelector('summary')||active).focus({preventScroll:true});
    });
    function select(i){
      const name=axes[i],value=number(pc.基础属性[name],10);
      const mod=window.ST.RULES.abilityMod(value);
      container.querySelectorAll('[data-stat]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stat===i)));
      container.querySelectorAll('[data-axis]').forEach(g=>g.classList.toggle('picked',+g.dataset.axis===i));
      container.querySelector('.sf-guide').textContent=name+'基础修正 '+fmt(mod)+' · '+tips[i];
    }
    if(onStatus){
      const graph=view.querySelector(".sf-graph-btn");
      graph.onclick=()=>{graph.setAttribute("aria-expanded",String(view.querySelector(".sf-attributes").classList.toggle("expanded")))};
      select(+container.querySelector('[data-stat][aria-pressed=true]').dataset.stat);
      container.querySelectorAll('[data-stat],[data-axis]').forEach(b=>b.onclick=()=>select(+(b.dataset.stat??b.dataset.axis)));
    }
    const exit=container.querySelector('.sf-editing');
    if(exit)exit.onclick=()=>container.querySelector('#sb-toggle-edit').click();
    container.querySelectorAll("[data-prayer]").forEach(btn=>btn.onclick=()=>{
      const input=document.getElementById("story-input");
      if(!input||input.disabled||store.state.isSending)return window.VELLUM.toast("请稍候","当前回合尚未结束","warn");
      input.value=(input.value.trim()?input.value.trim()+"　":"")+btn.dataset.prayer;
      input.dispatchEvent(new Event("input",{bubbles:true}));
      window.VELLUM.closeDrawer();
      input.focus();
      input.setSelectionRange(input.value.length,input.value.length);
    });
    var renameBtn = container.querySelector("#sb-rename-btn");
    if (renameBtn) renameBtn.addEventListener("click", openRenameHeroModal);
    var openRenameMenu = container.querySelector("#sb-open-rename");
    if (openRenameMenu) openRenameMenu.addEventListener("click", openRenameHeroModal);
    var pickAvBtn = container.querySelector("#sb-pick-avatar");
    if (pickAvBtn) pickAvBtn.addEventListener("click", function () { openAvatarPickerModal("hero"); });
    var openAvMenu = container.querySelector("#sb-open-avatar");
    if (openAvMenu) openAvMenu.addEventListener("click", function () { openAvatarPickerModal("hero"); });
    var editBtn = container.querySelector("#sb-toggle-edit");
    if (editBtn) editBtn.addEventListener("click", function () {
      sbState.editMode = !sbState.editMode;
      render(container);
    });
    var rawBtn = container.querySelector("#sb-open-raw");
    if (rawBtn) rawBtn.addEventListener("click", openRawVarsModal);

    var goldPlus = container.querySelector("#sb-gold-plus");
    if (goldPlus) goldPlus.addEventListener("click", function () {
      mutateVars(function (v) {
        var cur = v.主角.资产与能力.货币;
        var n = typeof cur === "number" ? cur : (parseInt(String(cur || "0").match(/-?\d+/) || "0", 10) || 0);
        v.主角.资产与能力.货币 = typeof cur === "string" ? ((n + 10) + "金盾") : (n + 10);
      }, "货币 +10");
    });

    container.querySelectorAll("[data-pool-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-pool-op"), pool = b.getAttribute("data-pool");
        var map = { hp: "HP", mp: "MP", sp: "SP", fp: "信仰之池" };
        var k = map[pool];
        if (!k) return;
        mutateVars(function (v) {
          var p = v.主角.基础状态[k];
          if (!p) return;
          if (op === "full") p.当前 = p.最大 || 0;
          else if (op === "inc") p.当前 = Math.min(p.最大 || 9999, (Number(p.当前) || 0) + 5);
          else if (op === "dec") p.当前 = Math.max(0, (Number(p.当前) || 0) - 5);
        });
      });
    });

    container.querySelectorAll("[data-sf-job]").forEach(function (button) {
      button.addEventListener("click", function () {
        var name = button.dataset.sfJob;
        mutateVars(function (v) {
          var next = window.ST.spendJobPoint(v, name);
          if (!next) return false;
          v.主角 = next.主角;
        }, name + " 提升 1 级");
      });
    });

    container.querySelectorAll("[data-attr-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-attr-op"), attr = b.getAttribute("data-attr");
        mutateVars(function (v) {
          var ba = v.主角.基础属性;
          if (op === "inc") {
            if (number(ba[attr],10)>=27 || (!sbState.editMode && number(ba.未分配点数)<1)) return;
            if (!sbState.editMode) ba.未分配点数 -= 1;
            ba[attr] = Math.min(27, (Number(ba[attr]) || 10) + 1);
          } else if (op === "dec" && sbState.editMode) {
            ba[attr] = Math.max(1, (Number(ba[attr]) || 10) - 1);
          }
        });
      });
    });

    container.querySelectorAll("[data-del-cond]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-del-cond");
        mutateVars(function (v) { delete v.主角.基础状态.自身状态[k]; }, "已移除状态：" + k);
      });
    });

    var addCond = container.querySelector("#sb-add-cond");
    if (addCond) addCond.addEventListener("click", function () {
      var nm = window.prompt("输入要添加的状态名称（如：轻伤 / 士气高昂）：");
      if (nm && nm.trim()) mutateVars(function (v) { v.主角.基础状态.自身状态[nm.trim()] = { 说明: "手动添加" }; }, "已添加状态");
    });

    const toSkills=view.querySelector(".sf-to-skills");
    if(toSkills) toSkills.onclick=()=>{
      const skill=view.querySelector(".sf-skill-list");
      if(!skill)return;
      skill.focus({preventScroll:true});
      container.scrollTop+=skill.getBoundingClientRect().top-container.getBoundingClientRect().top-view.querySelector(".sf-nav").offsetHeight-10;
    };
    var qBag = container.querySelector("#sb-bag-q");
    if (qBag) qBag.addEventListener("input", function () { const start=qBag.selectionStart;
      sbState.bagSearch=qBag.value;render(container);
      const next=container.querySelector("#sb-bag-q");
      next.focus({preventScroll:true});next.setSelectionRange(start,start); });

    container.querySelectorAll("[data-item-toggle]").forEach(function (el) {
      function toggle(e) {
        if (e.target && e.target.closest("button")) return;
        var k = el.getAttribute("data-item-toggle");
        if (!k) return;
        sbState.expandedItems[k] = !sbState.expandedItems[k];
        render(container);
      }
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle(e);
        }
      });
    });

    container.querySelectorAll("[data-unequip]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var sl = b.getAttribute("data-unequip");
        delete sbState.expandedItems["eq:" + sl];
        mutateVars(function (v) { delete v.主角.资产与能力.装备栏[sl]; }, "已卸下[" + sl + "]");
      });
    });
    container.querySelectorAll("[data-equip-nm]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var nm = b.getAttribute("data-equip-nm");
        mutateVars(function (v) {
          var it = v.主角.资产与能力.物品栏[nm];
          var sl = (it && it.装备位 && it.装备位 !== "无") ? it.装备位 : "主手";
          v.主角.资产与能力.装备栏[sl] = Object.assign({}, (it && typeof it === "object") ? window.ST.clone(it) : {}, {
            物品名: nm,
            品阶: (it && it.品阶) || "普通",
            面板效果: (it && it.面板效果) || {}
          });
        }, "已装备「" + nm + "」");
      });
    });
    container.querySelectorAll("[data-bag-op]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var op = b.getAttribute("data-bag-op"), nm = b.getAttribute("data-bag-nm");
        mutateVars(function (v) {
          var map = v.主角.资产与能力.物品栏;
          if (op === "del") delete map[nm];
          else if (op === "inc" && map[nm]) map[nm].数量 = (Number(map[nm].数量) || 1) + 1;
          else if (op === "dec" && map[nm]) {
            var q = (Number(map[nm].数量) || 1) - 1;
            if (q <= 0) delete map[nm]; else map[nm].数量 = q;
          }
        });
      });
    });

    var addItemBtn = container.querySelector("#sb-add-item-btn");
    if (addItemBtn) addItemBtn.addEventListener("click", function () {
      var nm = window.prompt("输入发放的物品名称：");
      if (nm && nm.trim()) mutateVars(function (v) {
        v.主角.资产与能力.物品栏[nm.trim()] = { 物品大类: "一般物品", 品阶: "普通", 装备位: "无", 数量: 1, 其它说明: "状态栏发放" };
      }, "已发放「" + nm.trim() + "」");
    });

    container.querySelectorAll("[data-q-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-q-toggle");
        mutateVars(function (v) {
          var q = v.主角.任务[k];
          if (q) q.状态 = q.状态 === "已完成" ? "进行中" : "已完成";
        });
      });
    });
    container.querySelectorAll("[data-q-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-q-del");
        mutateVars(function (v) { delete v.主角.任务[k]; }, "已删除任务");
      });
    });
    var addQ = container.querySelector("#sb-add-quest");
    if (addQ) addQ.addEventListener("click", function () {
      var t = window.prompt("输入任务标题：");
      if (t && t.trim()) mutateVars(function (v) { v.主角.任务[t.trim()] = { 状态: "进行中", 目标: "待补充目标" }; });
    });

    container.querySelectorAll("[data-person-toggle]").forEach(function (el) {
      var toggle = function () {
        var k = el.getAttribute("data-person-toggle");
        sbState.expandedPeople[k] = !sbState.expandedPeople[k];
        render(container);
      };
      el.addEventListener("click", toggle);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    container.querySelectorAll("[data-person-av]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        openAvatarPickerModal(b.getAttribute("data-person-g"), b.getAttribute("data-person-av"));
      });
    });

    container.querySelectorAll("[data-person-heal]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var g = b.getAttribute("data-person-g"), nm = b.getAttribute("data-person-heal");
        mutateVars(function (v) {
          var p = v[g] && v[g][nm];
          if (!p) return;
          var hp = (p.基础状态 && p.基础状态.HP) || p.HP;
          if (hp && typeof hp === "object" && hp.最大 != null) hp.当前 = hp.最大;
        }, nm + " 生命已回满");
      });
    });

    container.querySelectorAll("[data-fav-op]").forEach(function (b) {
      b.addEventListener("click", function () {
        var op = b.getAttribute("data-fav-op"), g = b.getAttribute("data-fav-g"), nm = b.getAttribute("data-fav-n");
        mutateVars(function (v) {
          var p = v[g] && v[g][nm];
          if (!p) return;
          p.好感度 = (Number(p.好感度) || 0) + (op === "inc" ? 5 : -5);
        });
      });
    });

    // 同伴档案交互：一键全锁 / 锁定属性 / 属性加点 / 装备与卸下 / 物品锁定（1:1 复刻原卡）
    container.querySelectorAll("[data-comp-full-lock]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var nm = b.getAttribute("data-comp-full-lock");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p) return;
          p._全锁定 = !p._全锁定;
          if (p._全锁定) p._属性锁定 = true;
        }, "已切换「" + nm + "」全锁定状态");
      });
    });
    container.querySelectorAll("[data-comp-attr-lock]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var nm = b.getAttribute("data-comp-attr-lock");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p) return;
          p._属性锁定 = !p._属性锁定;
          if (!p._属性锁定) p._全锁定 = false;
        }, "已切换「" + nm + "」属性锁定");
      });
    });
    container.querySelectorAll("[data-comp-attr-inc]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var ax = b.getAttribute("data-comp-attr-inc"), nm = b.getAttribute("data-comp-n");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p) return;
          p.基础属性 = p.基础属性 || {};
          var cur = Number(p.基础属性[ax]) || 10;
          var free = Number(p.基础属性.未分配点数) || 0;
          if (cur >= 27 || (!sbState.editMode && free <= 0)) return;
          p.基础属性[ax] = cur + 1;
          if (!sbState.editMode && free > 0) p.基础属性.未分配点数 = free - 1;
        }, nm + " " + ax + " +1");
      });
    });
    container.querySelectorAll("[data-comp-unequip]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var sl = b.getAttribute("data-comp-unequip"), nm = b.getAttribute("data-comp-n");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p) return;
          var eq = p.装备栏 || (p.资产与能力 && p.资产与能力.装备栏);
          if (!eq || !eq[sl] || !eq[sl].物品名) return;
          var item = eq[sl];
          p.物品栏 = p.物品栏 || {};
          var existed = p.物品栏[item.物品名];
          p.物品栏[item.物品名] = existed
            ? Object.assign({}, existed, { 数量: (Number(existed.数量) || 1) + 1 })
            : { 品阶: item.品阶 || "普通", 装备位: sl, 数量: 1, 面板效果: item.面板效果 || {}, ...(item.传奇词条 ? {传奇词条:item.传奇词条,附加词条:item.附加词条} : {}) };
          delete eq[sl];
        }, nm + " 已卸下[" + sl + "]");
      });
    });
    container.querySelectorAll("[data-comp-equip]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var inm = b.getAttribute("data-comp-equip"), nm = b.getAttribute("data-comp-n");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p || !p.物品栏 || !p.物品栏[inm]) return;
          var it = p.物品栏[inm];
          var sl = it.装备位 && it.装备位 !== "无" ? it.装备位 : "双手";
          p.装备栏 = p.装备栏 || {};
          if (p.装备栏[sl] && p.装备栏[sl].物品名) {
            var old = p.装备栏[sl];
            p.物品栏[old.物品名] = { 品阶: old.品阶 || "普通", 装备位: sl, 数量: 1, 面板效果: old.面板效果 || {}, ...(old.传奇词条 ? {传奇词条:old.传奇词条,附加词条:old.附加词条} : {}) };
          }
          p.装备栏[sl] = { 物品名: inm, 品阶: it.品阶 || "普通", 面板效果: it.面板效果 || {}, ...(it.传奇词条 ? {传奇词条:it.传奇词条,附加词条:it.附加词条} : {}) };
          var q = (Number(it.数量) || 1) - 1;
          if (q <= 0) delete p.物品栏[inm]; else it.数量 = q;
        }, nm + " 已装备「" + inm + "」");
      });
    });
    container.querySelectorAll("[data-comp-item-lock]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var inm = b.getAttribute("data-comp-item-lock"), nm = b.getAttribute("data-comp-n");
        mutateVars(function (v) {
          var p = v.同伴 && v.同伴[nm];
          if (!p) return;
          p._锁定物品 = p._锁定物品 || {};
          if (p._锁定物品[inm]) delete p._锁定物品[inm];
          else p._锁定物品[inm] = true;
        });
      });
    });

    var famFund = container.querySelector("#sb-fam-fund");
    if (famFund) famFund.addEventListener("click", function () {
      mutateVars(function (v) { v.家族.公账 = (Number(v.家族.公账) || 0) + 50; }, "家族公账 +50 金盾");
    });
    var famAdd = container.querySelector("#sb-fam-add");
    if (famAdd) famAdd.addEventListener("click", function () {
      var nm = window.prompt("输入家族成员姓名：");
      if (nm && nm.trim()) mutateVars(function (v) { v.家族.成员[nm.trim()] = { 关系: "族亲", 存亡: "健在", 好感度: 50 }; });
    });

    var settleInd = container.querySelector("#sb-settle-industry");
    if (settleInd) settleInd.addEventListener("click", function () {
      mutateVars(function (v) {
        var ind = v.产业 || {};
        var gain = 0;
        cleanKeys(ind).forEach(function (k) {
          if (ind[k] && ind[k].状态 !== "停业") gain += Number(ind[k].日收益 || ind[k].收益 || 0) || 0;
        });
        if (gain > 0) {
          var cur = v.主角.资产与能力.货币;
          var n = typeof cur === "number" ? cur : (parseInt(String(cur || "0").match(/-?\d+/) || "0", 10) || 0);
          v.主角.资产与能力.货币 = typeof cur === "string" ? ((n + gain) + "金盾") : (n + gain);
          v.世界.追踪记录["ind_" + Date.now()] = { 时间: v.世界.日期 || "", 类型: "产业结算", 说明: "结算名下产业收益 +" + gain + " 金盾" };
        }
      }, "已完成产业收益结算");
    });
    var addInd = container.querySelector("#sb-add-ind");
    if (addInd) addInd.addEventListener("click", function () {
      var nm = window.prompt("输入新建产业名称（如：铁匠铺）：");
      if (nm && nm.trim()) mutateVars(function (v) { v.产业[nm.trim()] = { 地点: v.世界.当前地点 || "城镇", 日收益: 15, 状态: "营业中" }; });
    });
  }

  window.STATUS_SIDEBAR = {
    render: render,
    resolveHeroPortrait: resolveHeroPortrait,
    resolveActorPortrait: resolveActorPortrait,
    showAllies: function () { sbState.tab="ally"; window.VELLUM.openPane("status",true); },
    refreshIfVisible: function () {
      if (sbState.lastMount && document.body.contains(sbState.lastMount)) {
        render(sbState.lastMount);
      }
    }
  };
})();
