/* ============================================================
   SillyTavern Web — 世界书匹配引擎
   对照 tavernlike@3.0.0 templates/react/sillytavern/lorebook-engine.ts
   ============================================================ */
(function (ST) {
  "use strict";

  // Web 端已有专属前端渲染/变量管线/即时交互战场，统一跳过并自动清理原 SillyTavern 遗留协议与空壳边界，确保新老存档立即生效
  var WEB_LEGACY_SKIP = {
    "[NPC模板]": 1,
    "[主线任务管理器]": 1,
    "[主线推进协议]": 1,
    "[战斗回合协议]": 1,
    "[战斗轮交互协议]": 1,
    "[图片CG]": 1,
    "[地点卡片控制器]": 1,
    "[config_override]": 1,
    "[变量列表]": 1,
    "[mvu_update]变量更新规则": 1,
    "[mvu_update]变量输出格式": 1,
    "[mvu_update]变量输出格式强调": 1,
    "[mvu_update]变量输出自检": 1,
    "[initvar]初始化变量勿开": 1
  };
  ST.isWebLegacyEntry = function (entry) {
    var c = String((entry && entry.comment) || "").trim();
    return !!(WEB_LEGACY_SKIP[c] || /^\[边界\]/.test(c));
  };

  function LorebookEngine(lorebook) { this.lorebook = lorebook; }

  LorebookEngine.prototype.scan = function (text, additionalContext, isRecursivePass) {
    var self = this;
    var cs = this.lorebook.caseSensitive;
    var normText = cs ? text : String(text || "").toLowerCase();
    var normCtx = additionalContext ? (cs ? additionalContext : String(additionalContext).toLowerCase()) : normText;
    var matched = [];

    (this.lorebook.entries || []).forEach(function (entry) {
      if (entry.disable) return; // 世界书条目被禁用（ST 语义）
      if (ST.isWebLegacyEntry(entry)) return;
      if (isRecursivePass && entry.excludeRecursion) return; // 递归扫描中跳过 excludeRecursion 条目
      if (entry.constant) {
        matched.push({ entry: entry, score: -9999, matchedKeywords: ["constant"] });
        return;
      }
      if (Math.random() * 100 >= (entry.probability == null ? 100 : entry.probability)) return;
      if (self._checkEntryMatch(entry, normText, normCtx)) {
        matched.push({
          entry: entry,
          score: entry.order == null ? 100 : entry.order,
          matchedKeywords: (entry.keys || []).filter(function (k) { return self._contains(normText, self._norm(k)); })
        });
      }
    });
    return matched.sort(function (a, b) { return a.score - b.score; });
  };

  LorebookEngine.prototype.recursiveScan = function (initialText, maxDepth, additionalContext) {
    if (maxDepth == null) maxDepth = 3;
    if (!this.lorebook.recursiveScanning || maxDepth <= 0) return this.scan(initialText, additionalContext, false);
    var seen = {};
    var all = [];
    var currentText = initialText;
    var depth = 0;
    while (depth < maxDepth) {
      var newMatches = this.scan(currentText, additionalContext, depth > 0);
      var hasNew = false;
      for (var i = 0; i < newMatches.length; i++) {
        var m = newMatches[i];
        var key = m.entry.id != null ? m.entry.id : (m.entry.uid != null ? m.entry.uid : m.entry.comment);
        if (!seen[key]) {
          seen[key] = 1;
          all.push(m);
          if (!m.entry.preventRecursion && m.entry.content) {
            currentText += " " + m.entry.content;
          }
          hasNew = true;
        }
      }
      if (!hasNew) break;
      depth++;
    }
    return all.sort(function (a, b) { return a.score - b.score; });
  };

  LorebookEngine.prototype._checkEntryMatch = function (entry, text, context) {
    var self = this;
    var keys = entry.keys || [];
    var secondary = entry.secondaryKeys || [];
    if (!keys.length) return false;

    var primary = keys.map(function (k) { return self._contains(text, self._norm(k)); });
    var allPrimary = primary.every(Boolean);
    var anyPrimary = primary.some(Boolean);
    var logic = entry.selectiveLogic || "and_any";

    var primaryOk;
    switch (logic) {
      case "not_all": primaryOk = !allPrimary; break;
      case "not_any": primaryOk = !anyPrimary; break;
      case "and_all":
      case "and_any":
      default: primaryOk = anyPrimary;
    }
    if (!primaryOk) return false;
    if (!entry.selective || !secondary.length) return primaryOk;

    var sec = secondary.map(function (k) { return self._contains(context, self._norm(k)); });
    var allSec = sec.every(Boolean);
    var anySec = sec.some(Boolean);
    switch (logic) {
      case "and_all":
      case "not_all": return allSec;
      case "and_any":
      case "not_any":
      default: return anySec;
    }
  };

  LorebookEngine.prototype._norm = function (k) { return this.lorebook.caseSensitive ? k : String(k).toLowerCase(); };

  LorebookEngine.prototype._contains = function (text, keyword) {
    if (this.lorebook.matchWholeWords) {
      var re = new RegExp("\\b" + keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      return re.test(text);
    }
    return String(text || "").indexOf(keyword) >= 0;
  };

  ST.LorebookEngine = LorebookEngine;
  ST.createLorebookEngine = function (lb) { return new LorebookEngine(lb); };
})(window.ST);
