/* ==========================================================================
   Iseria Location Roster & Split-Party Coupling Engine (v2)
   Connects world-map.js / local-map.js / prompt-assembler.js with:
     1. Live player & companion positions (precise down to City · Building!)
     2. Live saved 主要NPC positions & affinity
     3. Worldbook 角色/* initial NPC distribution with building-level anchors
     4. Prompt injection helper so the narrative LLM knows where everyone is
   ========================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Cached city list sorted by descending name length */
  var _cityList = null;
  function getCityList() {
    if (_cityList) return _cityList;
    var M = window.ISERIA_MAP;
    if (!M || !M.REGIONS) return [];
    var arr = [];
    Object.keys(M.REGIONS).forEach(function (rid) {
      var pts = (M.REGIONS[rid] && M.REGIONS[rid].pts) || [];
      pts.forEach(function (pt) { arr.push({ rid: rid, name: pt.n, pt: pt }); });
    });
    arr.sort(function (a, b) { return b.name.length - a.name.length; });
    _cityList = arr;
    return arr;
  }

  var LANDMARK_ALIAS = [
    ["教皇领·圣都", "albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    ["圣都", "albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    ["大圣堂", "albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    ["狮心王宫", "albion", "坎特伯里", "狮心王宫"],
    ["王都", "albion", "坎特伯里", ""],
    ["林登镇", "albion", "林登", ""],
    ["铁冠宫", "empire", "艾森格拉德", "铁冠宫"],
    ["帝都", "empire", "艾森格拉德", ""],
    ["时钟塔", "kallantia", "阿尔卡纳", "时钟塔"],
    ["潮汐岛", "nereitin", "莫尔纳斯", ""],
    ["星辉王廷", "silvantir", "艾尔希安", "星冠殿"],
    ["星冠殿", "silvantir", "艾尔希安", "星冠殿"],
    ["大汗牙帐", "urgat", "乌尔加特牙帐", "大汗牙帐（三十六骨柱）"]
  ];

  var FACTION_CAPITALS = [
    ["阿尔比恩", "albion", "坎特伯里"],
    ["圣光神教会", "albion", "坎特伯里"],
    ["奥尔德南", "empire", "艾森格拉德"],
    ["卡兰蒂亚", "kallantia", "梅萨利亚"],
    ["冒险者公会", "kallantia", "梅萨利亚"],
    ["时钟塔", "kallantia", "阿尔卡纳"],
    ["多尔海姆", "dornheim", "铁心城"],
    ["乌尔加特", "urgat", "乌尔加特牙帐"],
    ["希尔凡蒂尔", "silvantir", "艾尔希安"],
    ["艾瑟尔", "aether", "瑟拉艾洛"],
    ["涅瑞廷", "nereitin", "莫尔纳斯"],
    ["尼弗海姆", "niflheim", "霜牙城"],
    ["莫尔加纳", "morgana", "铁锚营"],
    ["拂晓余烬", "morgana", "铁锚营"]
  ];

  /* Canonical initial building-level anchors for major worldbook NPCs */
  var NPC_BUILDING_HINTS = {
    // 坎特伯里
    "本尼迪克图斯十三世": ["albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    "庇护十二世": ["albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    "伊莲娜·索菲亚": ["albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    "加雷斯·兰斯洛特": ["albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    "安塞姆": ["albion", "坎特伯里", "圣光大教堂（教皇领·圣都）"],
    "爱德华七世": ["albion", "坎特伯里", "狮心王宫"],
    "亨利·阿尔比恩": ["albion", "坎特伯里", "狮心王宫"],
    "兰斯·加兰德": ["albion", "坎特伯里", "狮心王宫"],
    "奥古斯特四世": ["albion", "坎特伯里", "狮心王宫"],
    "爱丽丝·阿尔比恩": ["albion", "坎特伯里", "白银十字医院"],
    "伊丽莎白·阿尔比恩": ["albion", "坎特伯里", "黄金秤集市"],
    "理查德·阿尔比恩": ["albion", "坎特伯里", "圣殿演武场"],
    "尤瑟": ["albion", "坎特伯里", "圣殿演武场"],
    "老塞顿": ["albion", "坎特伯里", "王都冒险者公会"],
    "艾琳": ["albion", "坎特伯里", "旧钟旅店"],
    "亚瑟·格洛斯特": ["albion", "格洛斯特", "城主堡"],
    // 艾森格拉德 & 帝国
    "弗里德里希三世": ["empire", "艾森格拉德", "铁冠宫"],
    "维克托·冯·施泰因贝克": ["empire", "艾森格拉德", "上城季风结界区"],
    "尤里乌斯·范·施泰因": ["empire", "艾森格拉德", "中央魔动列车总站"],
    "克劳斯·里希特": ["empire", "艾森格拉德", "下城排烟工坊区"],
    "伊尔莎": ["empire", "瓦尔海姆", "研究院核心区"],
    "海因茨·冯·格伦茨": ["empire", "格伦茨堡", "前线指挥总堡"],
    // 卡兰蒂亚 & 阿尔卡纳
    "马可·奥里安尼": ["kallantia", "梅萨利亚", "上城商会宅邸区"],
    "黛芙妮": ["kallantia", "梅萨利亚", "下城港区市场"],
    "赫克托·巴尔德": ["kallantia", "梅萨利亚", "冒险者公会总部"],
    "洛伦兹": ["kallantia", "阿尔卡纳", "时钟塔"],
    "奥古斯都·塞拉斯": ["kallantia", "阿尔卡纳", "时钟塔"],
    "白烬·第柒序列": ["kallantia", "阿尔卡纳", "星象观测塔"],
    "维森特·卡兰德": ["kallantia", "阿尔卡纳", "魔导鉴定阁"],
    "加尔·戈德布雷克": ["kallantia", "阿尔卡纳", "学派联络馆"],
    // 多尔海姆
    "巴尔杜尔": ["dornheim", "铁心城", "大议会厅（炉火之上）"],
    "巴尔丁·格朗姆": ["dornheim", "大锻炉", "大锻炉"],
    // 乌尔加特
    "阿图尔·戈尔卡": ["urgat", "乌尔加特牙帐", "大汗牙帐（三十六骨柱）"],
    "格罗姆血舌": ["urgat", "乌尔加特牙帐", "六大氏族首领牙帐"],
    "巴尔坎·巴尔格": ["urgat", "铁角城", "铁额巴尔坎族长厅"],
    // 希尔凡蒂尔
    "塞西莉亚·法恩迪尔": ["silvantir", "艾尔希安", "星冠殿"],
    "迦兰·瑟拉维尔": ["silvantir", "艾尔希安", "五司办公区"],
    // 艾瑟尔
    "泽菲洛斯·瑟拉艾洛": ["aether", "瑟拉艾洛", "天空议事厅"],
    "莉瑟尔·瑟拉维安/第二十三任艾希拉": ["aether", "瑟拉艾洛", "风核殿（承天之座）"],
    // 涅瑞廷
    "涅瑞雅·穆尔纳": ["nereitin", "莫尔纳斯", "城邦使节驿站"],
    "阿奎娅·穆尔纳": ["nereitin", "珊瑚市", "发光珊瑚街"],
    // 尼弗海姆
    "瓦尔特·弗拉克拉": ["niflheim", "霜牙城", "七霜座议事厅"],
    "瓦伦·弗拉克拉": ["niflheim", "寒铁镇", "寒铁矿工炉"]
  };

  function matchBuildingInCity(regionId, cityName, text) {
    var t = String(text || "").trim();
    if (!t || !window.ISERIA_LOCAL_MAP || !window.ISERIA_MAP) return "";
    var reg = window.ISERIA_MAP.REGIONS[regionId];
    var pt = reg && Array.isArray(reg.pts) ? reg.pts.find(function (p) { return p.n === cityName; }) : null;
    if (!pt) return "";
    var bldgs = window.ISERIA_LOCAL_MAP.buildBuildings(regionId, pt) || [];
    var hit = bldgs.find(function (b) { return t.indexOf(b.n) >= 0; });
    if (hit) return hit.n;
    // Also match shortened name before parentheses e.g. 圣光大教堂 -> 圣光大教堂（教皇领·圣都）
    hit = bldgs.find(function (b) {
      var short = b.n.replace(/（.*）/, "").trim();
      return short.length >= 2 && t.indexOf(short) >= 0;
    });
    return hit ? hit.n : "";
  }

  function matchCityAndBuilding(text) {
    var t = String(text || "").trim();
    if (!t) return null;
    var list = getCityList();
    var cityHit = null;
    for (var i = 0; i < list.length; i++) {
      if (t.indexOf(list[i].name) >= 0) {
        cityHit = { rid: list[i].rid, name: list[i].name, building: "", exact: true };
        break;
      }
    }
    if (!cityHit) {
      for (var j = 0; j < LANDMARK_ALIAS.length; j++) {
        if (t.indexOf(LANDMARK_ALIAS[j][0]) >= 0) {
          cityHit = { rid: LANDMARK_ALIAS[j][1], name: LANDMARK_ALIAS[j][2], building: LANDMARK_ALIAS[j][3] || "", exact: true };
          break;
        }
      }
    }
    if (cityHit && !cityHit.building) {
      cityHit.building = matchBuildingInCity(cityHit.rid, cityHit.name, t);
    }
    return cityHit;
  }

  function avatarFor(name) {
    var raw = String(name || "").trim();
    var fn = window.ISERIA_VISUALS && window.ISERIA_VISUALS.resolvePersonAvatar;
    if (typeof fn !== "function") return "";
    var cleaned = raw.replace(/（.*）/, "").trim();
    var parts = cleaned.split(/[·\s/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var tries = [raw, cleaned].concat(parts);
    for (var i = 0; i < tries.length; i++) {
      var url = fn(tries[i]);
      if (url) return url;
    }
    return "";
  }

  function avatarHtml(name, cls) {
    var src = avatarFor(name);
    var ch = String(name || "?").trim().charAt(0) || "?";
    if (!src) return '<span class="' + cls + '">' + esc(ch) + '</span>';
    return '<span class="' + cls + '"><img src="' + esc(src) + '" alt="" onerror="this.parentNode.textContent=' + JSON.stringify(ch).replace(/"/g, "&quot;") + '"></span>';
  }

  function getActiveVars() {
    try {
      var st = window.ST && window.ST.store;
      var chat = st && typeof st.activeChat === "function" ? st.activeChat() : null;
      return (chat && chat.variables) || null;
    } catch (e) {
      return null;
    }
  }

  function actorLocOf(obj) {
    if (!obj || typeof obj !== "object") return "";
    return String(obj["当前地点"] || obj["位置"] || obj["所在"] || obj["所在位置"] || obj["驻地"] || obj.location || "").trim();
  }

  function formatPlace(cityObj, fallback) {
    if (!cityObj) return String(fallback || "未知地点");
    return cityObj.building ? (cityObj.name + " · " + cityObj.building) : cityObj.name;
  }

  /* Extract player, companions (supporting split party!), and known 主要NPC with City · Building precision */
  function getPartyPresence(vars) {
    var v = vars || getActiveVars() || {};
    var w = v["世界"] || {};
    var pc = v["主角"] || {};
    // 若最新楼层 scene 已更新地点，优先使用最新地点保持与顶栏/场景头同源
    var freshSceneLoc = "";
    try {
      var st = window.ST && window.ST.store;
      var ch = st && typeof st.activeChat === "function" ? st.activeChat() : null;
      var msgs = (ch && ch.messages) || [];
      for (var mi = msgs.length - 1; mi >= 0; mi--) {
        var sc = msgs[mi] && msgs[mi].parsed && msgs[mi].parsed.scene;
        if (sc && (sc.loc || sc.location)) { freshSceneLoc = String(sc.loc || sc.location).trim(); break; }
      }
    } catch (_) {}
    var pcLocRaw = String(freshSceneLoc || w["当前地点"] || w["当前位置"] || pc["当前地点"] || pc["位置"] || "").trim();
    var pcMatch = matchCityAndBuilding(pcLocRaw);

    var out = {
      playerLocRaw: pcLocRaw,
      playerCity: pcMatch,
      playerName: String(pc["姓名"] || "主角"),
      companions: [],
      knownNpcs: [],
      byCity: {}
    };

    function addToCity(cityKey, bucket, item) {
      if (!out.byCity[cityKey]) out.byCity[cityKey] = { player: false, playerBuilding: "", companions: [], knownNpcs: [] };
      if (bucket === "player") {
        out.byCity[cityKey].player = true;
        out.byCity[cityKey].playerBuilding = pcMatch ? pcMatch.building : "";
      } else {
        out.byCity[cityKey][bucket].push(item);
      }
    }

    if (pcMatch) addToCity(pcMatch.rid + ":" + pcMatch.name, "player", null);

    var comps = v["同伴"] || {};
    if (comps && typeof comps === "object" && !Array.isArray(comps)) {
      Object.keys(comps).forEach(function (k) {
        var c = comps[k];
        if (!c || typeof c !== "object") return;
        var nm = String(c["姓名"] || k);
        var rawLoc = actorLocOf(c);
        var stateTxt = String(c["状态"] || "");
        var isExplicitSplit = /分队|留守|驻留/.test(stateTxt);
        var m = rawLoc ? matchCityAndBuilding(rawLoc) : null;
        var split = false;
        var target = null;
        if (!isExplicitSplit && /随队|同行/.test(stateTxt) && pcMatch) {
          target = { rid: pcMatch.rid, name: pcMatch.name, building: pcMatch.building };
        } else if (m) {
          target = m;
          split = !pcMatch || (m.rid + ":" + m.name) !== (pcMatch.rid + ":" + pcMatch.name);
        } else if (pcMatch) {
          target = { rid: pcMatch.rid, name: pcMatch.name, building: pcMatch.building };
        }
        var entry = {
          name: nm,
          shortName: nm.replace(/（.*）/, "").trim(),
          role: String(c["身份"] || c["职业"] || "同伴"),
          state: String(c["状态"] || (split ? "分队驻留" : "随队同行")),
          desc: String(c["背景"] || c["性格"] || c["外貌"] || "").slice(0, 260),
          affinity: c["好感度"] != null ? c["好感度"] : (c["好感"] != null ? c["好感"] : ""),
          split: split,
          city: target,
          building: target ? (target.building || "") : "",
          locRaw: rawLoc || pcLocRaw
        };
        out.companions.push(entry);
        if (target) addToCity(target.rid + ":" + target.name, "companions", entry);
      });
    }

    var npcs = v["主要NPC"] || {};
    if (npcs && typeof npcs === "object" && !Array.isArray(npcs)) {
      Object.keys(npcs).forEach(function (k) {
        var n = npcs[k];
        if (!n || typeof n !== "object") return;
        var nm = String(n["姓名"] || k);
        var rawLoc = actorLocOf(n);
        var m = rawLoc ? matchCityAndBuilding(rawLoc) : null;
        if (!m && NPC_BUILDING_HINTS[nm]) {
          var h = NPC_BUILDING_HINTS[nm];
          m = { rid: h[0], name: h[1], building: h[2] || "" };
        }
        var entry = {
          name: nm,
          shortName: nm.replace(/（.*）/, "").trim(),
          role: String(n["身份"] || n["职业"] || "已邂逅人物"),
          affinity: n["好感度"] != null ? n["好感度"] : (n["好感"] != null ? n["好感"] : ""),
          attitude: String(n["态度"] || n["关系"] || ""),
          desc: [n["背景"], n["性格"], n["外貌"]].filter(Boolean).join(" ").slice(0, 320),
          city: m,
          building: m ? (m.building || "") : "",
          locRaw: rawLoc
        };
        out.knownNpcs.push(entry);
        if (m) addToCity(m.rid + ":" + m.name, "knownNpcs", entry);
      });
    }
    return out;
  }

  /* Parse & cache worldbook 角色/* entries indexed by city & building with rich bios */
  var _wbCache = { sig: "", map: {} };
  function getWorldbookIndex() {
    var st = window.ST && window.ST.store;
    var books = (st && st.state && st.state.lorebooks) || [];
    var book = books.find(function (b) { return b && b.description === "ayunsama/iseria-card@de9e3f3"; }) || books[0];
    if (!book || !Array.isArray(book.entries)) return {};
    var v = getActiveVars() || {};
    var pre = !!(v["前传DLC"] || (v["世界"] && v["世界"]["前传开启"]));
    var sig = (book.updatedAt || 0) + ":" + book.entries.length + ":" + (pre ? "pre" : "main");
    if (_wbCache.sig === sig) return _wbCache.map;

    var map = {};
    book.entries.forEach(function (e) {
      if (!e || e.disable) return;
      var cm = String(e.comment || "");
      if (!/^角色\//.test(cm)) return;
      if (!pre && /前传/.test(cm)) return;
      var clean = String(e.content || "").replace(/<%[\s\S]*?%>/g, "").trim();
      var name = cm.replace(/^角色\//, "").replace(/^前传·/, "").trim();
      var faction = (clean.match(/所属势力[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var role = (clean.match(/身份[:：][ \t]*([^\n\r]+)/) || [])[1] || (clean.match(/称号[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var race = (clean.match(/种族[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var lv = (clean.match(/等级[:：][ \t]*(\d+)/) || [])[1] || "";
      var mark = (clean.match(/特殊标记[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var base = (clean.match(/底色[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var tone = (clean.match(/主色调[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var look = (clean.match(/外貌[:：][ \t]*([^\n\r]+)/) || [])[1] || "";
      var bg = ((clean.match(/(?:背景|生平|备注)[:：][ \t]*(?:\n[ \t]*-[ \t]*)?([^\n\r]+)/) || [])[1] || "").replace(/^-[ \t]*/, "");

      // 精炼 NPC 简介（控制在约 90–120 字，便于在建筑卡片内一眼扫完）
      function trimSentence(s, maxLen) {
        var t = String(s || "").replace(/\s+/g, " ").trim();
        if (!t) return "";
        if (t.length <= maxLen) return t;
        var cut = t.slice(0, maxLen);
        var p = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("；"), cut.lastIndexOf("，"));
        return (p >= Math.floor(maxLen * 0.55) ? cut.slice(0, p + 1) : cut + "…");
      }
      var lead = base.trim() || bg.trim() || tone.trim() || look.trim() || mark.trim();
      var shortParts = [];
      if (lead) shortParts.push(trimSentence(lead, 86));
      if (look.trim() && lead !== look.trim() && shortParts.join("").length < 64) {
        shortParts.push(trimSentence(look.trim(), 40));
      }
      var fullDesc = shortParts.join(" ").slice(0, 125);

      var hint = NPC_BUILDING_HINTS[name] || NPC_BUILDING_HINTS[name.replace(/（.*）/, "").trim()] || null;
      var hit = null;
      var approx = false;
      if (hint) {
        hit = { rid: hint[0], name: hint[1], building: hint[2] || "" };
      } else {
        var headerSlice = [name, faction, role, mark, clean.slice(0, 500)].join(" ");
        hit = matchCityAndBuilding(headerSlice);
        if (!hit) {
          var facHit = FACTION_CAPITALS.find(function (row) { return faction.indexOf(row[0]) >= 0; });
          if (facHit) {
            hit = { rid: facHit[1], name: facHit[2], building: "" };
            approx = true;
          }
        }
      }
      if (!hit) return;
      var key = hit.rid + ":" + hit.name;
      if (!map[key]) map[key] = [];
      map[key].push({
        name: name,
        shortName: name.replace(/（.*）/, "").trim(),
        role: role.trim().slice(0, 48) || faction.trim().slice(0, 34) || "原典人物",
        race: race.trim().slice(0, 12),
        lv: lv,
        faction: faction.trim().slice(0, 36),
        building: hit.building || "",
        desc: fullDesc,
        approx: approx,
        source: "worldbook"
      });
    });

    Object.keys(map).forEach(function (k) {
      map[k].sort(function (a, b) {
        var ab = (a.building ? 0 : 1) - (b.building ? 0 : 1);
        if (ab !== 0) return ab;
        return (a.approx ? 1 : 0) - (b.approx ? 1 : 0);
      });
    });
    _wbCache = { sig: sig, map: map };
    return map;
  }

  function getCityRoster(regionId, cityName) {
    var key = regionId + ":" + cityName;
    var pres = getPartyPresence();
    var here = pres.byCity[key] || { player: false, playerBuilding: "", companions: [], knownNpcs: [] };
    var wb = getWorldbookIndex()[key] || [];
    var taken = new Set();
    here.companions.forEach(function (c) { taken.add(c.name.replace(/（.*）/, "").trim()); });
    here.knownNpcs.forEach(function (n) { taken.add(n.name.replace(/（.*）/, "").trim()); });
    var loreNpcs = wb.filter(function (w) {
      return !taken.has(w.shortName) && !taken.has(w.name.split("·")[0]);
    });
    return {
      presence: pres,
      isPlayerHere: here.player,
      playerBuilding: here.playerBuilding,
      playerName: pres.playerName,
      companions: here.companions,
      knownNpcs: here.knownNpcs,
      loreNpcs: loreNpcs,
      total: (here.player ? 1 : 0) + here.companions.length + here.knownNpcs.length + loreNpcs.length
    };
  }

  /* Format compact exact location table injected into every narrative LLM prompt */
  function formatForPrompt(vars) {
    var pres = getPartyPresence(vars);
    var lines = [];
    if (pres.playerCity || pres.playerLocRaw) {
      lines.push("- 主角（" + pres.playerName + "）：" + formatPlace(pres.playerCity, pres.playerLocRaw));
    }
    pres.companions.forEach(function (c) {
      lines.push("- " + c.name + "（" + (c.split ? "分队驻留" : "随队同行") + "）：" + formatPlace(c.city, c.locRaw));
    });
    pres.knownNpcs.forEach(function (n) {
      if (n.city || n.locRaw) {
        lines.push("- " + n.name + "（主要NPC" + (n.affinity !== "" ? "·好感" + n.affinity : "") + "）：" + formatPlace(n.city, n.locRaw));
      }
    });
    if (!lines.length) return "";
    return "【队伍与重要人物当前位置】\n" + lines.join("\n") +
      "\n（同步规则：若同伴或主要NPC发生分队、会合或移动，请同步更新其「当前地点」字段并精确到「城市 · 建筑名」；处于其他城市/地点的角色不得无故凭空出现在当前场景。）";
  }

  function renderCityIntroHtml(pt, statusText) {
    var desc = String((pt && pt.d) || "").trim();
    if (!desc && !statusText) return "";
    return '<div class="lr-city-intro">' +
      '<span class="lr-city-intro-tag">风土简介</span>' +
      '<div class="lr-city-intro-body">' +
        (statusText ? '<strong>[' + esc(statusText) + ']</strong> ' : "") +
        esc(desc || "暂无风土记载。") +
      '</div>' +
    '</div>';
  }

  /* Render & bind interactive clickable occupants inside a selected 2nd-level building */
  function mountBuildingOccupants(container, regionId, cityName, buildingName) {
    if (!container || !buildingName) return;
    var data = getCityRoster(regionId, cityName);
    var shortB = buildingName.replace(/（.*）/, "").trim();
    function hitB(b) {
      if (!b) return false;
      return b === buildingName || b.replace(/（.*）/, "").trim() === shortB;
    }
    var list = [];
    if (data.isPlayerHere && hitB(data.playerBuilding)) {
      list.push({ name: data.playerName, shortName: data.playerName, badge: "主角", cls: "is-player", kind: "player", role: "当前所在", desc: "" });
    }
    data.companions.forEach(function (c) {
      if (hitB(c.building)) list.push(Object.assign({ kind: "comp", badge: c.split ? "分队" : "随队", cls: c.split ? "is-split" : "is-follow" }, c));
    });
    data.knownNpcs.forEach(function (n) {
      if (hitB(n.building)) list.push(Object.assign({ kind: "known", badge: n.affinity !== "" ? ("好感 " + n.affinity) : "已邂逅", cls: "is-known" }, n));
    });
    data.loreNpcs.forEach(function (w) {
      if (hitB(w.building)) list.push(Object.assign({ kind: "lore", badge: "常驻", cls: "" }, w));
    });
    if (!list.length) { container.innerHTML = ""; return; }

    var selected = null;
    function draw() {
      var cardHtml = "";
      if (selected !== null && list[selected] && list[selected].kind !== "player") {
        var sp = list[selected];
        var tags = [];
        if (sp.kind === "comp") tags.push(sp.split ? "分队驻留" : "随队同行");
        if (sp.race) tags.push(sp.race);
        if (sp.lv) tags.push("Lv." + sp.lv);
        if (sp.affinity !== "" && sp.affinity != null) tags.push("好感 " + sp.affinity);
        cardHtml =
          '<div class="lr-card" style="margin-top:8px;">' +
            avatarHtml(sp.shortName || sp.name, "lr-card-av") +
            '<div class="lr-card-body">' +
              '<div class="lr-card-head">' +
                '<span class="lr-card-name">' + esc(sp.name) + '</span>' +
                tags.map(function (t) { return '<span class="lr-badge">' + esc(t) + '</span>'; }).join("") +
              '</div>' +
              (sp.role ? '<div class="lr-card-role">' + esc(sp.role) + '</div>' : "") +
              '<p class="lr-card-desc">' + esc(sp.desc || "暂无详细设定记载。") + '</p>' +
            '</div>' +
          '</div>';
      }
      container.innerHTML =
        '<div class="lr-bldg-occ">' +
          '<span class="lr-group-tag">此建筑内人物：</span>' +
          list.map(function (it, idx) {
            if (it.kind === "player") {
              return '<span class="lr-occ-chip is-player">' +
                avatarHtml(it.name, "lr-chip-av") +
                '<span>' + esc(it.name) + '</span>' +
                '<span class="lr-badge is-player">主角</span>' +
              '</span>';
            }
            return '<button type="button" class="lr-occ-chip ' + it.cls + (selected === idx ? " is-sel" : "") + '" data-lr-occ-i="' + idx + '" title="点击查看简介">' +
              avatarHtml(it.shortName || it.name, "lr-chip-av") +
              '<span>' + esc(it.shortName || it.name) + '</span>' +
              '<span class="lr-badge ' + it.cls + '">' + esc(it.badge) + '</span>' +
            '</button>';
          }).join("") +
        '</div>' +
        cardHtml;
      container.querySelectorAll("[data-lr-occ-i]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = Number(btn.getAttribute("data-lr-occ-i"));
          selected = selected === i ? null : i;
          draw();
        });
      });
    }
    draw();
  }

  function renderPartyTrackerHtml() {
    var pres = getPartyPresence();
    var items = [];
    if (pres.playerCity) {
      items.push({
        cls: "is-player",
        label: pres.playerName + " · " + formatPlace(pres.playerCity),
        name: pres.playerName,
        city: pres.playerCity
      });
    }
    pres.companions.forEach(function (c) {
      if (!c.city) return;
      items.push({
        cls: c.split ? "is-split" : "",
        label: c.name + " · " + formatPlace(c.city) + (c.split ? "（分队）" : "（随队）"),
        name: c.name,
        city: c.city
      });
    });
    if (!items.length) return "";
    return '<div class="lr-tracker" aria-label="队伍位置总览">' +
      '<span class="lr-tracker-label">⚑ 队伍分布：</span>' +
      items.map(function (it) {
        return '<button type="button" class="lr-jump-chip ' + it.cls + '" data-lr-jump-reg="' + esc(it.city.rid) + '" data-lr-jump-city="' + esc(it.city.name) + '">' +
          avatarHtml(it.name, "lr-chip-av") +
          '<span>' + esc(it.label) + '</span>' +
        '</button>';
      }).join("") +
    '</div>';
  }

  function bindPartyTracker(host, onJumpCity) {
    if (!host || typeof onJumpCity !== "function") return;
    host.querySelectorAll("[data-lr-jump-city]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        onJumpCity(btn.getAttribute("data-lr-jump-reg"), btn.getAttribute("data-lr-jump-city"));
      });
    });
  }

  function pinBadgesHtml(regionId, cityName) {
    var key = regionId + ":" + cityName;
    var pres = getPartyPresence();
    var here = pres.byCity[key];
    var wbCount = (getWorldbookIndex()[key] || []).length;
    var dots = [];
    if (here && here.player) dots.push('<i class="lr-pin-dot is-player" title="主角在此"></i>');
    if (here && here.companions.some(function (c) { return c.split; })) dots.push('<i class="lr-pin-dot is-split" title="有分队同伴驻留"></i>');
    else if (here && here.companions.length) dots.push('<i class="lr-pin-dot is-npc" title="有随队同伴"></i>');
    if (here && here.knownNpcs.length) dots.push('<i class="lr-pin-dot is-npc" title="有已邂逅NPC"></i>');
    else if (!dots.length && wbCount > 0) dots.push('<i class="lr-pin-dot is-npc" title="原典常驻 ' + wbCount + ' 人" style="opacity:0.65;"></i>');
    return dots.length ? '<span class="lr-pin-dots">' + dots.join("") + '</span>' : "";
  }

  /* Mount interactive read-only NPC & Companion roster strip (no visit button) */
  function mountRoster(container, regionId, cityName) {
    if (!container) return;
    var data = getCityRoster(regionId, cityName);
    var selected = null;

    var allPeople = [];
    data.companions.forEach(function (c) { allPeople.push(Object.assign({ kind: "comp" }, c)); });
    data.knownNpcs.forEach(function (n) { allPeople.push(Object.assign({ kind: "known" }, n)); });
    data.loreNpcs.forEach(function (w) { allPeople.push(Object.assign({ kind: "lore" }, w)); });

    function draw() {
      if (!data.isPlayerHere && !allPeople.length) {
        container.innerHTML =
          '<div class="lr-box">' +
            '<div class="lr-box-head"><span class="lr-box-title">此地人物（同伴 &amp; NPC 分布）</span><span class="lr-box-sub">暂无登记在场的同伴或常驻 NPC</span></div>' +
          '</div>';
        return;
      }

      var groups = "";
      if (data.isPlayerHere || data.companions.length) {
        groups += '<div class="lr-group"><span class="lr-group-tag">队伍：</span>';
        if (data.isPlayerHere) {
          groups += '<span class="lr-person is-player" title="' + esc(cityName + (data.playerBuilding ? " · " + data.playerBuilding : "")) + '">' +
            avatarHtml(data.playerName, "lr-av") +
            '<span>' + esc(data.playerName) + '</span>' +
            '<span class="lr-badge is-player">主角</span>' +
          '</span>';
        }
        data.companions.forEach(function (c) {
          var idx = allPeople.findIndex(function (x) { return x.kind === "comp" && x.name === c.name; });
          var isSel = selected === idx;
          groups += '<button type="button" class="lr-person ' + (c.split ? "is-split" : "") + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '" title="' + esc(cityName + (c.building ? " · " + c.building : "")) + '">' +
            avatarHtml(c.name, "lr-av") +
            '<span>' + esc(c.name) + '</span>' +
            '<span class="lr-badge ' + (c.split ? "is-split" : "is-follow") + '">' + (c.split ? "分队" : "随队") + '</span>' +
          '</button>';
        });
        groups += '</div>';
      }

      if (data.knownNpcs.length) {
        groups += '<div class="lr-group"><span class="lr-group-tag">已邂逅：</span>';
        data.knownNpcs.forEach(function (n) {
          var idx = allPeople.findIndex(function (x) { return x.kind === "known" && x.name === n.name; });
          var isSel = selected === idx;
          groups += '<button type="button" class="lr-person is-known' + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '" title="' + esc(cityName + (n.building ? " · " + n.building : "")) + '">' +
            avatarHtml(n.name, "lr-av") +
            '<span>' + esc(n.name) + '</span>' +
            (n.affinity !== "" ? '<span class="lr-badge is-known">好感 ' + esc(n.affinity) + '</span>' : '') +
          '</button>';
        });
        groups += '</div>';
      }

      if (data.loreNpcs.length) {
        groups += '<div class="lr-group"><span class="lr-group-tag">原典常驻：</span>';
        data.loreNpcs.slice(0, 16).forEach(function (w) {
          var idx = allPeople.findIndex(function (x) { return x.kind === "lore" && x.name === w.name; });
          var isSel = selected === idx;
          var locTag = w.building ? w.building.replace(/（.*）/, "").trim() : (w.approx ? "势力" : "驻留");
          groups += '<button type="button" class="lr-person' + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '" title="' + esc(cityName + (w.building ? " · " + w.building : "")) + '">' +
            avatarHtml(w.shortName, "lr-av") +
            '<span>' + esc(w.shortName) + '</span>' +
            '<span class="lr-badge">' + esc(locTag.slice(0, 8)) + '</span>' +
          '</button>';
        });
        if (data.loreNpcs.length > 16) {
          groups += '<span class="lr-box-sub">…另 ' + (data.loreNpcs.length - 16) + ' 位</span>';
        }
        groups += '</div>';
      }

      var cardHtml = "";
      if (selected !== null && allPeople[selected]) {
        var sp = allPeople[selected];
        var tags = [];
        if (sp.kind === "comp") tags.push(sp.split ? "分队驻留" : "随队同行");
        if (sp.race) tags.push(sp.race);
        if (sp.lv) tags.push("Lv." + sp.lv);
        if (sp.affinity !== "" && sp.affinity != null) tags.push("好感 " + sp.affinity);
        var placeLine = cityName + (sp.building ? (" · " + sp.building) : "");
        cardHtml =
          '<div class="lr-card">' +
            avatarHtml(sp.shortName || sp.name, "lr-card-av") +
            '<div class="lr-card-body">' +
              '<div class="lr-card-head">' +
                '<span class="lr-card-name">' + esc(sp.name) + '</span>' +
                tags.map(function (t) { return '<span class="lr-badge">' + esc(t) + '</span>'; }).join("") +
                '<span class="lr-loc-pill">驻于：' + esc(placeLine) + '</span>' +
              '</div>' +
              (sp.role ? '<div class="lr-card-role">' + esc(sp.role) + '</div>' : "") +
              '<p class="lr-card-desc">' + esc(sp.desc || "暂无详细设定记载。") + '</p>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="lr-box">' +
          '<div class="lr-box-head">' +
            '<span class="lr-box-title">此地人物（同伴 &amp; NPC 分布）</span>' +
            '<span class="lr-box-sub">点击头像查看详细设定与具体所在建筑 · 共 ' + data.total + ' 人</span>' +
          '</div>' +
          groups +
          cardHtml +
        '</div>';

      container.querySelectorAll("[data-lr-pi]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = Number(btn.getAttribute("data-lr-pi"));
          selected = selected === i ? null : i;
          draw();
        });
      });
    }

    draw();
  }

  window.ISERIA_ROSTER = {
    getPartyPresence: getPartyPresence,
    getCityRoster: getCityRoster,
    formatForPrompt: formatForPrompt,
    renderCityIntroHtml: renderCityIntroHtml,
    mountBuildingOccupants: mountBuildingOccupants,
    renderPartyTrackerHtml: renderPartyTrackerHtml,
    bindPartyTracker: bindPartyTracker,
    pinBadgesHtml: pinBadgesHtml,
    mountRoster: mountRoster
  };
})();
