// 正式卡与 Web 内置预设资源加载与平滑迁移（用户自定义导入的预设与存档永远保留）。
(function (ST) {
  "use strict";

  var original = window.ISERIA.OPENINGS.slice();
  ST.installOpenings = function (rows) {
    if (!Array.isArray(rows) || rows.length !== 9 ||
        !rows.every(function (r) { return r.text && r.initial && r.initial.世界 && r.initial.世界.日期 && r.initial.主角 && r.initial.主角.基础状态 && r.initial.主角.基础状态.HP; })) {
      throw new Error("开场数据不完整");
    }
    var list = rows.map(function (row, i) {
      var meta = original[i === 6 ? 7 : i];
      var content = Object.assign({}, meta, row, {
        id: "op" + (i + 1),
        no: i + 1,
        badge: "3.9 · " + (i + 1),
        options: [],
        inventory: Object.keys((row.initial.主角.资产与能力 && row.initial.主角.资产与能力.物品栏) || {}),
        art: meta.id
      });
      if (i === 7) {
        Object.assign(content, {
          name: "圣剑召唤 · 最后的防线",
          desc: "圣光历1510年，莫尔加纳海峡。大陆联军在绝境长城防线举行召唤仪式。",
          art: "op7"
        });
      }
      return content;
    });
    // 旧版手工选项、行囊和翼民剧情保留为单独入口。
    window.ISERIA.OPENINGS = list.concat(original.map(function (o) {
      return Object.assign({}, o, { id: "legacy-" + o.id, art: o.id, badge: "经典 Web · " + o.no, legacy: true });
    }));
  };

  ST.releaseStart = function (opening, name) {
    var init = ST.clone(opening.initial);
    var v = ST.deepMerge(ST.initialStatData(), init);
    var info = v.主角.基础信息;
    if (!info.姓名 || info.姓名 === "{{user}}") info.姓名 = name;
    return ST.people.normalize(v);
  };

  var LEGACY_BUILTIN_NAMES = {
    "伊瑟利亚 Web 专属预设 5.2": true,
    "伊瑟利亚专属预设 4.7": true,
    "伊瑟利亚专属预设 5.1": true,
    "伊瑟利亚专属预设": true
  };

  function isLegacyBuiltinPreset(p) {
    if (!p) return false;
    if (p.builtinVersion === "5.5" || p.builtinVersion === "5.4" || p.builtinVersion === "5.3" || p.builtinVersion === "5.2" || p.builtinVersion === "5.1" || p.builtinVersion === "4.7") return true;
    return !!LEGACY_BUILTIN_NAMES[String(p.name || "").trim()];
  }

  /** 安装最新 Web 专精预设（v5.6），并将旧内置预设（4.7 / 5.1 / 5.2 / 5.3）平滑升级替换，同时完整保留用户自定义外部预设 */
  ST.installPresetWeb = async function (state, update) {
    var targetVer = ST.BUILTIN_PRESET_VERSION || "5.6";
    var title = "伊瑟利亚 Web 专属预设 " + targetVer;
    var existing = state.presets.find(function (p) { return p.builtinVersion === targetVer; });
    var legacies = state.presets.filter(function (p) { return p !== existing && isLegacyBuiltinPreset(p); });

    if (!existing) {
      var response = await fetch("data/preset-web.json?v=" + encodeURIComponent(targetVer));
      if (!response.ok) throw new Error("Web 预设 " + targetVer + " 资源不可用");
      var raw = await response.json();
      if (raw.builtinVersion !== targetVer || !Array.isArray(raw.prompts) || raw.prompts.length < 30 || !raw.prompt_order || !raw.prompt_order.length) {
        throw new Error("Web 预设 " + targetVer + " 结构不完整");
      }
      existing = Object.assign({}, ST.importPreset(raw), {
        id: ST.uuid(),
        name: title,
        builtinVersion: targetVer,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      await ST.savePreset(existing);
      state.presets = state.presets.concat([existing]);
    }

    var activeId = state.settings && state.settings.activePresetId;
    var active = state.presets.find(function (p) { return p.id === activeId; });
    var shouldActivate = !active || isLegacyBuiltinPreset(active);

    // 清理已被取代的旧版内置预设（4.7 / 5.1 / 5.2 / 5.3），绝不触碰用户导入的自定义预设
    if (legacies.length) {
      for (var i = 0; i < legacies.length; i++) {
        try {
          if (typeof ST.deletePreset === "function") await ST.deletePreset(legacies[i].id);
        } catch (err) {
          console.warn("清理旧内置预设失败", err);
        }
      }
      var legacyIds = new Set(legacies.map(function (p) { return p.id; }));
      state.presets = state.presets.filter(function (p) { return !legacyIds.has(p.id); });
    }

    if (shouldActivate && activeId !== existing.id) {
      await update({ activePresetId: existing.id });
    }
  };

  // 兼容旧调用名
  ST.installPreset51 = ST.installPresetWeb;
})(window.ST);
