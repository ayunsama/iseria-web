/* ==========================================================================
   Iseria Location Roster & Split-Party Coupling Engine
   Connects world-map.js / local-map.js with:
     1. Live player & companion positions (supports split parties!)
     2. Live saved 主要NPC positions & affinity
     3. Worldbook 角色/* NPC distribution (cached & parsed from lorebooks)
   ========================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Cached city list sorted by descending name length for accurate substring matching */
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
    ["教皇领·圣都", "albion", "坎特伯里"],
    ["圣都", "albion", "坎特伯里"],
    ["王都", "albion", "坎特伯里"],
    ["狮心王宫", "albion", "坎特伯里"],
    ["林登镇", "albion", "林登"],
    ["帝都", "empire", "艾森格拉德"],
    ["铁冠宫", "empire", "艾森格拉德"],
    ["时钟塔", "kallantia", "阿尔卡纳"],
    ["潮汐岛", "nereitin", "莫尔纳斯"],
    ["星辉王廷", "silvantir", "艾尔希安"],
    ["星冠殿", "silvantir", "艾尔希安"],
    ["大汗牙帐", "urgat", "乌尔加特牙帐"]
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

  function matchCityFromText(text) {
    var t = String(text || "").trim();
    if (!t) return null;
    var list = getCityList();
    for (var i = 0; i < list.length; i++) {
      if (t.indexOf(list[i].name) >= 0) return { rid: list[i].rid, name: list[i].name, exact: true };
    }
    for (var j = 0; j < LANDMARK_ALIAS.length; j++) {
      if (t.indexOf(LANDMARK_ALIAS[j][0]) >= 0) {
        return { rid: LANDMARK_ALIAS[j][1], name: LANDMARK_ALIAS[j][2], exact: true };
      }
    }
    return null;
  }

  function avatarFor(name) {
    var raw = String(name || "").trim();
    var short = raw.replace(/（.*）/, "").split(/[·\s]/)[0].trim();
    var fn = window.ISERIA_VISUALS && window.ISERIA_VISUALS.resolvePersonAvatar;
    if (typeof fn === "function") {
      return fn(raw) || fn(short) || "";
    }
    return "";
  }

  function avatarHtml(name, cls) {
    var src = avatarFor(name);
    var ch = String(name || "?").trim().charAt(0) || "?";
    return '<span class="' + cls + '">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : esc(ch)) + '</span>';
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

  /* Extract player, companions (supporting split party!), and known 主要NPC locations */
  function getPartyPresence(vars) {
    var v = vars || getActiveVars() || {};
    var w = v["世界"] || {};
    var pc = v["主角"] || {};
    var pcLocRaw = String(w["当前地点"] || w["当前位置"] || pc["当前地点"] || pc["位置"] || "").trim();
    var pcMatch = matchCityFromText(pcLocRaw);

    var out = {
      playerLocRaw: pcLocRaw,
      playerCity: pcMatch,
      playerName: String(pc["姓名"] || "主角"),
      companions: [],
      knownNpcs: [],
      byCity: {}
    };

    function addToCity(cityKey, bucket, item) {
      if (!out.byCity[cityKey]) out.byCity[cityKey] = { player: false, companions: [], knownNpcs: [] };
      if (bucket === "player") out.byCity[cityKey].player = true;
      else out.byCity[cityKey][bucket].push(item);
    }

    if (pcMatch) addToCity(pcMatch.rid + ":" + pcMatch.name, "player", null);

    var comps = v["同伴"] || {};
    if (comps && typeof comps === "object" && !Array.isArray(comps)) {
      Object.keys(comps).forEach(function (k) {
        var c = comps[k];
        if (!c || typeof c !== "object") return;
        var nm = String(c["姓名"] || k);
        var rawLoc = actorLocOf(c);
        var m = rawLoc ? matchCityFromText(rawLoc) : null;
        var split = false;
        var target = null;
        if (m) {
          target = m;
          split = !pcMatch || (m.rid + ":" + m.name) !== (pcMatch.rid + ":" + pcMatch.name);
        } else if (pcMatch) {
          target = pcMatch;
        }
        var entry = {
          name: nm,
          role: String(c["身份"] || c["职业"] || "同伴"),
          state: String(c["状态"] || (split ? "分队驻留" : "随队同行")),
          affinity: c["好感度"] != null ? c["好感度"] : (c["好感"] != null ? c["好感"] : ""),
          split: split,
          city: target,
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
        var m = rawLoc ? matchCityFromText(rawLoc) : null;
        var entry = {
          name: nm,
          role: String(n["身份"] || n["职业"] || "已邂逅人物"),
          affinity: n["好感度"] != null ? n["好感度"] : (n["好感"] != null ? n["好感"] : ""),
          attitude: String(n["态度"] || n["关系"] || ""),
          desc: String(n["背景"] || n["外貌"] || n["性格"] || "").slice(0, 120),
          city: m,
          locRaw: rawLoc
        };
        out.knownNpcs.push(entry);
        if (m) addToCity(m.rid + ":" + m.name, "knownNpcs", entry);
      });
    }
    return out;
  }

  /* Parse & cache worldbook 角色/* entries indexed by city */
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
      var faction = (clean.match(/所属势力[:：]\s*([^\n\r]+)/) || [])[1] || "";
      var role = (clean.match(/身份[:：]\s*([^\n\r]+)/) || [])[1] || (clean.match(/称号[:：]\s*([^\n\r]+)/) || [])[1] || "";
      var race = (clean.match(/种族[:：]\s*([^\n\r]+)/) || [])[1] || "";
      var lv = (clean.match(/等级[:：]\s*(\d+)/) || [])[1] || "";
      var desc = (clean.match(/(?:底色|外貌|性格|备注)[:：]\s*([^\n\r]+)/) || [])[1] || "";
      var headerSlice = [name, faction, role, (clean.match(/特殊标记[:：]\s*([^\n\r]+)/) || [])[1] || "", clean.slice(0, 500)].join(" ");

      var hit = matchCityFromText(headerSlice);
      var approx = false;
      if (!hit) {
        var facHit = FACTION_CAPITALS.find(function (row) { return faction.indexOf(row[0]) >= 0; });
        if (facHit) {
          hit = { rid: facHit[1], name: facHit[2] };
          approx = true;
        }
      }
      if (!hit) return;
      var key = hit.rid + ":" + hit.name;
      if (!map[key]) map[key] = [];
      map[key].push({
        name: name,
        shortName: name.replace(/（.*）/, "").trim(),
        role: role.trim().slice(0, 38) || faction.trim().slice(0, 28) || "原典人物",
        race: race.trim().slice(0, 12),
        lv: lv,
        faction: faction.trim().slice(0, 32),
        desc: desc.trim().slice(0, 140),
        approx: approx,
        source: "worldbook"
      });
    });

    /* Sort exact-location NPCs ahead of faction-capital NPCs */
    Object.keys(map).forEach(function (k) {
      map[k].sort(function (a, b) { return (a.approx ? 1 : 0) - (b.approx ? 1 : 0); });
    });
    _wbCache = { sig: sig, map: map };
    return map;
  }

  function getCityRoster(regionId, cityName) {
    var key = regionId + ":" + cityName;
    var pres = getPartyPresence();
    var here = pres.byCity[key] || { player: false, companions: [], knownNpcs: [] };
    var wb = getWorldbookIndex()[key] || [];
    /* Deduplicate worldbook NPCs already listed in knownNpcs or companions */
    var taken = new Set();
    here.companions.forEach(function (c) { taken.add(c.name.replace(/（.*）/, "").trim()); });
    here.knownNpcs.forEach(function (n) { taken.add(n.name.replace(/（.*）/, "").trim()); });
    var loreNpcs = wb.filter(function (w) {
      return !taken.has(w.shortName) && !taken.has(w.name.split("·")[0]);
    });
    return {
      presence: pres,
      isPlayerHere: here.player,
      playerName: pres.playerName,
      companions: here.companions,
      knownNpcs: here.knownNpcs,
      loreNpcs: loreNpcs,
      total: (here.player ? 1 : 0) + here.companions.length + here.knownNpcs.length + loreNpcs.length
    };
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

  function renderPartyTrackerHtml(opts) {
    var pres = getPartyPresence();
    var items = [];
    if (pres.playerCity) {
      items.push({
        cls: "is-player",
        label: pres.playerName + " · " + pres.playerCity.name,
        tag: "我",
        name: pres.playerName,
        city: pres.playerCity
      });
    }
    pres.companions.forEach(function (c) {
      if (!c.city) return;
      items.push({
        cls: c.split ? "is-split" : "",
        label: c.name + " · " + c.city.name + (c.split ? "（分队）" : "（随队）"),
        tag: c.split ? "分" : "随",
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

  /* Mount interactive NPC & Companion roster strip into a container */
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
            '<div class="lr-box-head"><span class="lr-box-title">此地人物</span><span class="lr-box-sub">暂无登记在场的同伴或常驻 NPC</span></div>' +
          '</div>';
        return;
      }

      var groups = "";
      if (data.isPlayerHere || data.companions.length) {
        groups += '<div class="lr-group"><span class="lr-group-tag">队伍：</span>';
        if (data.isPlayerHere) {
          groups += '<span class="lr-person is-player" title="当前所在">' +
            avatarHtml(data.playerName, "lr-av") +
            '<span>' + esc(data.playerName) + '</span>' +
            '<span class="lr-badge is-player">主角</span>' +
          '</span>';
        }
        data.companions.forEach(function (c) {
          var idx = allPeople.findIndex(function (x) { return x.kind === "comp" && x.name === c.name; });
          var isSel = selected === idx;
          groups += '<button type="button" class="lr-person ' + (c.split ? "is-split" : "") + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '">' +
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
          groups += '<button type="button" class="lr-person is-known' + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '">' +
            avatarHtml(n.name, "lr-av") +
            '<span>' + esc(n.name) + '</span>' +
            (n.affinity !== "" ? '<span class="lr-badge is-known">好感 ' + esc(n.affinity) + '</span>' : '') +
          '</button>';
        });
        groups += '</div>';
      }

      if (data.loreNpcs.length) {
        groups += '<div class="lr-group"><span class="lr-group-tag">原典常驻：</span>';
        data.loreNpcs.slice(0, 14).forEach(function (w) {
          var idx = allPeople.findIndex(function (x) { return x.kind === "lore" && x.name === w.name; });
          var isSel = selected === idx;
          groups += '<button type="button" class="lr-person' + (isSel ? " is-sel" : "") + '" data-lr-pi="' + idx + '">' +
            avatarHtml(w.shortName, "lr-av") +
            '<span>' + esc(w.shortName) + '</span>' +
            (w.approx ? '<span class="lr-badge">势力</span>' : '<span class="lr-badge">驻留</span>') +
          '</button>';
        });
        if (data.loreNpcs.length > 14) {
          groups += '<span class="lr-box-sub">…另 ' + (data.loreNpcs.length - 14) + ' 位</span>';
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
        if (sp.approx) tags.push("所属势力关联");
        cardHtml =
          '<div class="lr-card">' +
            avatarHtml(sp.shortName || sp.name, "lr-card-av") +
            '<div class="lr-card-body">' +
              '<div class="lr-card-head">' +
                '<span class="lr-card-name">' + esc(sp.name) + '</span>' +
                tags.map(function (t) { return '<span class="lr-badge">' + esc(t) + '</span>'; }).join("") +
              '</div>' +
              '<p class="lr-card-desc">' + esc(sp.role || "") + (sp.desc ? " — " + esc(sp.desc) : "") + '</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px;">' +
                '<button class="btn btn-sm btn-wax" type="button" id="lr-visit-npc">拜访「' + esc(sp.shortName || sp.name) + '」（写入行动）</button>' +
                '<button class="btn btn-sm" type="button" id="lr-close-card">收起</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="lr-box">' +
          '<div class="lr-box-head">' +
            '<span class="lr-box-title">此地人物（同伴 &amp; NPC 分布）</span>' +
            '<span class="lr-box-sub">点击头像查看简介或写入拜访行动 · 共 ' + data.total + ' 人</span>' +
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
      var closeBtn = container.querySelector("#lr-close-card");
      if (closeBtn) closeBtn.addEventListener("click", function () { selected = null; draw(); });
      var visitBtn = container.querySelector("#lr-visit-npc");
      if (visitBtn && selected !== null && allPeople[selected]) {
        visitBtn.addEventListener("click", function () {
          var targetName = allPeople[selected].shortName || allPeople[selected].name;
          var action = "前往「" + cityName + "」拜访 " + targetName;
          var input = document.getElementById("story-input");
          if (input) {
            input.value = action;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
          }
          if (window.VELLUM && window.VELLUM.toast) {
            window.VELLUM.toast("已写入拜访行动", action, "success");
          }
        });
      }
    }

    draw();
  }

  window.ISERIA_ROSTER = {
    getPartyPresence: getPartyPresence,
    getCityRoster: getCityRoster,
    renderCityIntroHtml: renderCityIntroHtml,
    renderPartyTrackerHtml: renderPartyTrackerHtml,
    bindPartyTracker: bindPartyTracker,
    pinBadgesHtml: pinBadgesHtml,
    mountRoster: mountRoster
  };
})();
