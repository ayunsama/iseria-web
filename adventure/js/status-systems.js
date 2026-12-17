/* ============================================================
   伊瑟利亚大陆 · 1:1 移植原卡 3.9 状态栏深度系统
   涵盖：家族四代谱系与子辈培养(含famGrowthChance公式与成年仪式) /
   产业跨期一键补结算 / 领地7板块+4时代24科技+8种族建筑 /
   SVG 角色关系连线图 / 超凡栏 / 追踪账本与一键校准货币 / 世界见闻
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function getStore() { return window.ST && window.ST.store; }
  function toast(t, m, ty) { if (window.VELLUM) window.VELLUM.toast(t, m, ty); }

  /* 原卡时间月数解析：'圣光历YYYY年M月' => Y*12 + (M-1) */
  function famParseMonths(dateStr) {
    var m = String(dateStr || "").match(/(\d{3,4})\s*年\s*(\d{1,2})\s*月/);
    if (!m) return null;
    return Number(m[1]) * 12 + (Number(m[2]) - 1);
  }
  function formatMonthStamp(totalMonths) {
    var y = Math.floor(totalMonths / 12);
    var mo = (totalMonths % 12) + 1;
    return "圣光历" + y + "年" + mo + "月";
  }

  /* 原卡月成长率精确公式 famGrowthChance */
  var APT_SCORE = { 低劣: 30, 平庸: 45, 普通: 55, 优秀: 70, 卓越: 85, 天才: 100 };
  var DIR_ATTR = { 武技: "力量", 综合: "力量", 信仰: "感知", 学识: "智力", 商业: "魅力", 技艺: "敏捷" };
  var CIRCUIT_EXP = { 无回路: 0, 低劣: 10, 普通: 20, 优良: 35, 稀有: 55, 完美: 80 };
  function famGrowthChance(member) {
    var plan = (member && member.培养计划) || {};
    var dir = plan.方向 || "";
    if (!dir) return 0;
    var grade = (member.资质 && (member.资质.等级 || member.资质)) || "平庸";
    var apt = APT_SCORE[grade] || 45;
    var f = 1.0;
    if (dir === "魔法") {
      var cir = (member.魔力回路 && member.魔力回路.品阶) || "无回路";
      f = cir !== "无回路" ? 1.1 : 0.8;
    } else if (DIR_ATTR[dir]) {
      var attrVal = Number((member.基础属性 && member.基础属性[DIR_ATTR[dir]]) || 10);
      if (attrVal >= 13) f = 1.1;
    }
    var age = Number(member.年龄 != null ? member.年龄 : 10);
    var ageMul = age < 3 ? 0.4 : age < 6 ? 0.7 : (age >= 13 && age < 17 ? 1.25 : 1.0);
    return Math.max(5, Math.min(90, Math.round(apt * f * ageMul * 0.25)));
  }

  /* 领地 4 时代 × 6 科技树（原卡规范） */
  var TRT_ERAS = [
    { name: "原始", techs: ["石器打磨", "基础农耕", "原始冶铜", "木栅寨墙", "兽骨药草", "部落历法"] },
    { name: "封建", techs: ["重犁轮作", "高炉炼铁", "石砌城堡", "行会商路", "魔导基础工坊", "常备骑士团"] },
    { name: "工业化", techs: ["蒸汽魔动炉", "钢铁轨网", "魔导火炮", "标准铸币局", "学院体系", "远洋铁甲舰"] },
    { name: "信息", techs: ["星辉传讯塔", "魔网算力阵", "浮空城核心", "全境防御穹顶", "跨界传送门", "法则解析院"] }
  ];
  var TRT_BUILDINGS = [
    { name: "民居区", costGold: 120, res: { 木材: 20 }, bonus: "人口上限 +200 / 级", desc: "扩建领民居住坊市，稳步吸引流民落户。" },
    { name: "良田农庄", costGold: 100, res: { 木材: 15 }, bonus: "粮食产出 +40 / 级", desc: "开垦肥沃农田，保障军民粮草储备。" },
    { name: "伐木与矿场", costGold: 140, res: { 木材: 10 }, bonus: "木材/铁矿 +25 / 级", desc: "组织采伐与矿脉开采，支撑一切营建。" },
    { name: "兵营与靶场", costGold: 180, res: { 木材: 20, 铁: 15 }, bonus: "驻军战力 +15% / 级", desc: "整训领地武装，稳固边防与治安。" },
    { name: "集市商行", costGold: 200, res: { 木材: 25, 布匹: 10 }, bonus: "财政税收 +150铜盾 / 级", desc: "设立税关与商队驿站，繁荣领地经济。" },
    { name: "魔导工坊", costGold: 260, res: { 铁: 15, 魔法矿石: 10 }, bonus: "科技点 +1 / 装备锻造", desc: "研习魔导工艺，锻造精良军械。" }
  ];
  var TRT_RES_KEYS = ["木材", "粮食", "铁", "铜", "魔法矿石", "布匹", "牲畜"];

  /* ---------------- 1. 家族四代谱系、子辈培养、产业补结算 & 领地建设 ---------------- */
  var famTab = "family"; // family | industry | territory
  var selTerritory = "";

  function openMemberModal(name, member, container) {
    if (!window.VELLUM) return;
    var plan = member.培养计划 || { 方向: "", 期望职业: "", 成长进度: 0, 说明: "" };
    var ba = member.基础属性 || { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10, 未分配点数: 0 };
    var freePts = Number(ba.未分配点数) || 0;
    var chance = famGrowthChance(member);
    var cir = (member.魔力回路 && member.魔力回路.品阶) || "无回路";
    var age = Number(member.年龄 != null ? member.年龄 : 0);
    var canAdult = !member.已入队 && (member.世代 === "子辈" || /儿|女/.test(member.称谓 || "")) && age >= 18;

    var html =
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">' + esc(name) + ' · ' + esc(member.称谓 || "族人") + '</span>' +
        '<span class="tag is-wax">' + esc([member.世代, member.存亡 || "在世", member.等阶].filter(Boolean).join(" · ")) + '</span></div>' +
        '<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px;">' +
          '种族：' + esc(member.种族 || "人类") + ' · 性别：' + esc(member.性别 || "—") + ' · 年龄：' + (age || "未知") +
          ' · 资质：<b>' + esc((member.资质 && (member.资质.等级 || member.资质)) || "平庸") + '</b> · 魔力回路：<b>' + esc(cir) + '</b>（月经验 +' + (CIRCUIT_EXP[cir] || 0) + '）' +
        '</div>' +
        '<div class="grid-6" style="margin-bottom:10px;">' +
          ["力量", "敏捷", "体质", "智力", "感知", "魅力"].map(function (k) {
            return '<div style="text-align:center;padding:7px 4px;border-radius:7px;background:var(--paper-1);border:1px solid var(--line);">' +
              '<div style="font-size:11px;color:var(--ink-3);">' + k + '</div>' +
              '<div style="font-family:var(--serif);font-size:18px;font-weight:700;">' + (Number(ba[k]) || 10) + '</div>' +
              (freePts > 0 ? '<button class="micro-btn" data-fam-addpt="' + k + '" type="button" style="margin-top:3px;">+1</button>' : '') +
            '</div>';
          }).join("") +
        '</div>' +
        (freePts > 0 ? '<div style="font-size:12px;color:var(--forest);margin-bottom:8px;">✦ 可自由分配属性点：<b>' + freePts + ' 点</b></div>' : '') +
      '</div>' +
      '<form id="fam-plan-form" class="card">' +
        '<div class="card-head"><span class="card-title">子辈培养计划（原卡月成长公式）</span>' +
          '<span class="tag is-forest">月成长率 ' + chance + '% · 进度 ' + (Number(plan.成长进度) || 0) + '/100</span></div>' +
        '<div class="grid-2" style="margin-bottom:10px;">' +
          '<div class="field"><label>培养方向（8选1）</label><select name="dir">' +
            ["", "武技", "魔法", "信仰", "学识", "商业", "技艺", "综合"].map(function (d) {
              return '<option value="' + d + '"' + (plan.方向 === d ? " selected" : "") + '>' + (d || "自由成长（无定向）") + '</option>';
            }).join("") +
          '</select></div>' +
          '<div class="field"><label>期望职业</label><input name="job" value="' + esc(plan.期望职业 || "") + '" placeholder="如：骑士 / 元素法师" /></div>' +
          '<div class="field" style="grid-column:1/-1;"><label>培养说明</label><input name="note" value="' + esc(plan.说明 || "") + '" placeholder="师承、教导方式或寄语" /></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          (canAdult ? '<button class="btn btn-dark" id="fam-adult-btn" type="button">🎓 成年仪式（转为正式同伴）</button>' : '<span style="font-size:11.5px;color:var(--ink-3);">满 18 岁子辈可执行成年仪式入队并继承全部属性技能</span>') +
          '<button class="btn btn-wax" type="submit">保存培养计划</button>' +
        '</div>' +
      '</form>';

    var m = window.VELLUM.openModal("家族成员档案 · " + name, html);
    if (!m) return;

    m.body.querySelectorAll("[data-fam-addpt]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var k = b.getAttribute("data-fam-addpt");
        var st = getStore(), ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || {});
        var target = next.家族 && next.家族.成员 && next.家族.成员[name];
        if (!target) return;
        target.基础属性 = target.基础属性 || { 力量: 10, 敏捷: 10, 体质: 10, 智力: 10, 感知: 10, 魅力: 10, 未分配点数: 0 };
        if ((Number(target.基础属性.未分配点数) || 0) <= 0) return;
        target.基础属性[k] = (Number(target.基础属性[k]) || 10) + 1;
        target.基础属性.未分配点数 -= 1;
        await st.setChatVariables(next, ch);
        openMemberModal(name, target, container);
      });
    });

    m.body.querySelector("#fam-plan-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var newDir = String(fd.get("dir") || "");
      var st = getStore(), ch = st && st.activeChat();
      if (!ch) return;
      var next = window.ST.clone(ch.variables || {});
      var target = next.家族 && next.家族.成员 && next.家族.成员[name];
      if (!target) return;
      var oldDir = (target.培养计划 && target.培养计划.方向) || "";
      target.培养计划 = Object.assign({}, target.培养计划 || {}, {
        方向: newDir,
        期望职业: String(fd.get("job") || "").trim(),
        每期投入: 0,
        说明: String(fd.get("note") || "").trim(),
        上次结算: oldDir !== newDir ? "" : ((target.培养计划 && target.培养计划.上次结算) || ""),
        成长进度: oldDir !== newDir ? 0 : (Number(target.培养计划 && target.培养计划.成长进度) || 0)
      });
      await st.setChatVariables(next, ch);
      toast("培养计划已保存", name + " 的培养方向已设为「" + (newDir || "自由成长") + "」。", "success");
      window.VELLUM.closeModal();
      renderFamilyEmpire(container, next);
    });

    var adultBtn = m.body.querySelector("#fam-adult-btn");
    if (adultBtn) {
      adultBtn.addEventListener("click", async function () {
        var st = getStore(), ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || {});
        var target = next.家族 && next.家族.成员 && next.家族.成员[name];
        if (!target) return;
        target.已入队 = true;
        next.同伴 = next.同伴 || {};
        next.同伴[name] = {
          姓名: name,
          身份: "家族子辈 · " + ((target.培养计划 && target.培养计划.期望职业) || "冒险者"),
          状态: "同行",
          好感度: Number(target.好感度 != null ? target.好感度 : 85),
          等阶: target.等阶 || "黑铁初阶",
          基础属性: window.ST.clone(target.基础属性 || {}),
          基础状态: { HP: { 当前: 75, 最大: 75 }, MP: { 当前: 40, 最大: 40 }, SP: { 当前: 55, 最大: 55 } },
          技能: window.ST.clone(target.技能 || {}),
          物品栏: window.ST.clone(target.物品栏 || {}),
          备注: "经成年仪式入队的家族成员。" + (target.描述 || "")
        };
        await st.setChatVariables(next, ch);
        toast("成年仪式完成", name + " 已作为正式同伴入队并完整继承属性与技能！", "success");
        window.VELLUM.closeModal();
        renderFamilyEmpire(container, next);
      });
    }
  }

  /** 原卡产业跨期补结算算法 */
  async function settleAllIndustries(container) {
    var st = getStore(), ch = st && st.activeChat();
    if (!ch) return;
    var next = window.ST.clone(ch.variables || window.ST.initialStatData());
    var curDate = (next.世界 && next.世界.日期) || "圣光历1497年1月";
    var curMonth = famParseMonths(curDate);
    if (curMonth == null) {
      toast("日期格式无法识别", "当前日期「" + curDate + "」缺少『YYYY年M月』，请先在导演室校准日期。", "info");
      return;
    }
    var inds = next.产业 || {};
    var names = Object.keys(inds).filter(function (k) { return k && k.charAt(0) !== "_"; });
    if (!names.length) { toast("暂无产业", "尚未登记任何名下产业。", "info"); return; }

    var totalCopper = 0;
    var settledLogs = [];
    names.forEach(function (nm) {
      var ind = inds[nm];
      if (!ind || typeof ind !== "object") return;
      var period = ind.结算周期 === "每季度" ? 3 : 1;
      var lastM = famParseMonths(ind.上次结算);
      if (lastM == null) {
        ind.上次结算 = formatMonthStamp(curMonth);
        return;
      }
      var periods = Math.floor((curMonth - lastM) / period);
      if (periods <= 0) return;
      ind.上次结算 = formatMonthStamp(lastM + periods * period);
      if (ind.状态 === "停业" || ind.状态 === "升级中") {
        settledLogs.push(nm + "（" + ind.状态 + "，仅推进结算锚点）");
        return;
      }
      var gain = (Number(ind.每期收益) || 0) * periods;
      totalCopper += gain;
      settledLogs.push(nm + " ×" + periods + "期 = " + (gain >= 0 ? "+" : "") + gain + "铜盾");
    });

    if (!settledLogs.length) {
      toast("无需补结算", "所有产业均已结算至最新周期（当前：" + curDate + "）。", "info");
      return;
    }

    // 写回货币并登记到世界.追踪记录
    next.主角 = next.主角 || {};
    next.主角.资产与能力 = next.主角.资产与能力 || {};
    var curGold = parseInt(String(next.主角.资产与能力.货币 || "0").match(/-?\d+/) || "0", 10) || 0;
    var deltaGold = Math.round(totalCopper / 100);
    next.主角.资产与能力.货币 = Math.max(0, curGold + deltaGold) + "金盾" + (totalCopper % 100 ? (" " + Math.abs(totalCopper % 100) + "铜盾") : "");
    next.世界 = next.世界 || {};
    next.世界.追踪记录 = next.世界.追踪记录 || {};
    var recId = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14) + "-" + Math.floor(Math.random() * 900 + 100);
    next.世界.追踪记录[recId] = {
      时间: curDate,
      类型: totalCopper >= 0 ? "金盾入账" : "金盾支出",
      金额: totalCopper,
      物品: "",
      数量: 0,
      余额: Math.max(0, curGold * 100 + totalCopper),
      说明: "产业周期补结算：" + settledLogs.join("；")
    };

    await st.setChatVariables(next, ch);
    toast("产业补结算完成", settledLogs.join(" · "), "success");
    renderFamilyEmpire(container, next);
  }

  function renderFamilyEmpire(container, vars) {
    var fam = vars.家族 || {};
    var members = (fam.成员 && typeof fam.成员 === "object") ? fam.成员 : {};
    var mNames = Object.keys(members).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var inds = (vars.产业 && typeof vars.产业 === "object") ? vars.产业 : {};
    var iNames = Object.keys(inds).filter(function (k) { return k && k.charAt(0) !== "_"; });
    var trts = (vars.领地 && typeof vars.领地 === "object") ? vars.领地 : {};
    var tNames = Object.keys(trts).filter(function (k) { return k && k.charAt(0) !== "_"; });

    var nav =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:13px;">' +
        '<button class="btn btn-sm ' + (famTab === "family" ? "btn-wax" : "") + '" data-ftab="family" type="button">家族谱系与培养 (' + mNames.length + ')</button>' +
        '<button class="btn btn-sm ' + (famTab === "industry" ? "btn-wax" : "") + '" data-ftab="industry" type="button">产业经营与补结算 (' + iNames.length + ')</button>' +
        '<button class="btn btn-sm ' + (famTab === "territory" ? "btn-wax" : "") + '" data-ftab="territory" type="button">领地建设与科技 (' + tNames.length + ')</button>' +
      '</div>';

    var body = "";
    if (famTab === "family") {
      var gens = ["祖辈", "父母辈", "同辈", "子辈", "亲戚及其他"];
      var buckets = { 祖辈: [], 父母辈: [], 同辈: [], 子辈: [], 亲戚及其他: [] };
      mNames.forEach(function (nm) {
        var m = members[nm] || {};
        var g = gens.indexOf(m.世代) >= 0 ? m.世代 : (/祖/.test(m.称谓 || "") ? "祖辈" : /父|母/.test(m.称谓 || "") ? "父母辈" : /儿|女/.test(m.称谓 || "") ? "子辈" : /兄|姐|弟|妹|配偶/.test(m.称谓 || "") ? "同辈" : "亲戚及其他");
        buckets[g].push({ name: nm, m: m });
      });

      body =
        '<div class="grid-3" style="margin-bottom:13px;">' +
          '<div class="card" style="margin:0;padding:10px 13px;"><div style="font-size:11px;color:var(--ink-3);">家族名号</div><strong style="font-family:var(--serif);font-size:16px;color:var(--wax);">' + esc(fam.名称 || fam.家族名 || "尚未立族") + '</strong></div>' +
          '<div class="card" style="margin:0;padding:10px 13px;"><div style="font-size:11px;color:var(--ink-3);">在册族人</div><strong style="font-family:var(--serif);font-size:16px;">' + mNames.length + ' 人</strong></div>' +
          '<div class="card" style="margin:0;padding:10px 13px;"><div style="font-size:11px;color:var(--ink-3);">家族公账</div><strong style="font-family:var(--serif);font-size:16px;">' + esc(fam.公账 || fam.家族资产 || "—") + '</strong></div>' +
        '</div>' +
        (!mNames.length
          ? '<div class="empty-box">尚未登记家族成员。可在剧情立族结亲，或在「✦ 世界意识 · 导演室」直接录入成员。</div>'
          : gens.filter(function (g) { return buckets[g].length > 0; }).map(function (g) {
              return '<div class="card"><div class="card-head"><span class="card-title">' + g + '</span><span class="tag">' + buckets[g].length + ' 位</span></div>' +
                '<div class="grid-2">' +
                  buckets[g].map(function (x) {
                    var m = x.m;
                    var ch = famGrowthChance(m);
                    return '<button class="tree-node" data-fmem="' + esc(x.name) + '" type="button">' +
                      '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(x.name) + '</strong><span class="tag is-wax">' + esc(m.称谓 || g) + '</span></div>' +
                      '<div style="font-size:11.5px;color:var(--ink-2);margin-top:3px;">' + esc([m.存亡 || "在世", m.等阶, m.所在地, m.好感度 != null ? ("好感 " + m.好感度) : ""].filter(Boolean).join(" · ")) + '</div>' +
                      (m.培养计划 && m.培养计划.方向 ? '<div style="font-size:11px;color:var(--forest);margin-top:3px;">培养：' + esc(m.培养计划.方向) + '（月成长率 ' + ch + '% · 点击配置）</div>' : '<div style="font-size:11px;color:var(--ink-3);margin-top:3px;">点击查看详情 / 配置培养计划</div>') +
                    '</button>';
                  }).join("") +
                '</div></div>';
            }).join(""));
    } else if (famTab === "industry") {
      body =
        '<div class="card"><div class="card-head"><span class="card-title">名下产业经营（铜盾周期核算）</span>' +
          '<button class="btn btn-sm btn-wax" id="ind-settle-btn" type="button">💰 立即补结算全部收益</button></div>' +
          (!iNames.length
            ? '<div class="empty-box" style="padding:16px;">尚未购置产业。支持房产、田地、商铺、工坊、矿场、股权、船运等类型。</div>'
            : '<div class="grid-2">' +
                iNames.map(function (nm) {
                  var ind = inds[nm] || {};
                  return '<div class="card" style="margin:0;padding:12px 13px;background:var(--paper-1);">' +
                    '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong style="font-family:var(--serif);font-size:15px;">' + esc(nm) + '</strong><span class="tag ' + (ind.状态 === "运营中" ? "is-forest" : "is-wax") + '">' + esc(ind.状态 || "运营中") + '</span></div>' +
                    '<div style="font-size:12px;color:var(--ink-2);">' + esc([ind.类型 || "商铺", ind.位置 || ind.所在地 || "—", ind.结算周期 || "每月"].join(" · ")) + '</div>' +
                    '<div style="font-size:12.5px;margin-top:4px;">每期收益：<b style="color:var(--wax);">' + esc(String(ind.每期收益 != null ? ind.每期收益 + " 铜盾" : "—")) + '</b> · 上次结算：' + esc(ind.上次结算 || "待首期") + '</div>' +
                    (ind.描述 ? '<div style="font-size:11.5px;color:var(--ink-2);margin-top:4px;">' + esc(ind.描述) + '</div>' : '') +
                  '</div>';
                }).join("") +
              '</div>') +
        '</div>';
    } else {
      if (!selTerritory || !trts[selTerritory]) selTerritory = tNames[0] || "";
      var curT = selTerritory ? trts[selTerritory] : null;
      if (!curT) {
        body =
          '<div class="card"><div class="card-head"><span class="card-title">领地与封邑建设（7 板块 · 4 时代科技 · 8 种族建筑）</span></div>' +
            '<div class="empty-box" style="margin-bottom:12px;">尚未受封或开辟领地。可在剧情获封，或点击下方直接建立初始开拓领地体验完整领地系统。</div>' +
            '<div style="text-align:center;"><button class="btn btn-wax" id="trt-init-btn" type="button">✦ 建立初始男爵领（开拓据点）</button></div>' +
          '</div>';
      } else {
        var eco = curT.经济 || {};
        var resMap = (curT.资源 && curT.资源.储备) || {};
        var tech = curT.科技 || { 当前时代: "封建", 科技点: 2, 时代进度: {} };
        var built = (curT.建筑 && curT.建筑.已建造) || {};
        var curEra = TRT_ERAS.find(function (e) { return e.name === tech.当前时代; }) || TRT_ERAS[1];
        var litMap = (tech.时代进度 && tech.时代进度[curEra.name] && tech.时代进度[curEra.name].已点亮) || {};

        body =
          '<div class="card">' +
            '<div class="card-head">' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + tNames.map(function (tn) { return '<button class="btn btn-sm ' + (tn === selTerritory ? "btn-wax" : "") + '" data-tsel="' + esc(tn) + '" type="button">' + esc(tn) + '</button>'; }).join("") + '</div>' +
              '<span class="tag is-wax">' + esc([curT.规模等级 || "城镇", (curT.建筑 && curT.建筑.种族) || "人类", tech.当前时代 + "时代"].join(" · ")) + '</span>' +
            '</div>' +
            '<div class="grid-4" style="margin-bottom:12px;">' +
              '<div class="tree-node"><div style="font-size:11px;color:var(--ink-3);">总人口 / 满意度</div><strong>' + esc((curT.人口 && curT.人口.总人口) || 0) + ' · ' + esc((curT.人口 && curT.人口.满意度) || 70) + '%</strong></div>' +
              '<div class="tree-node"><div style="font-size:11px;color:var(--ink-3);">总兵力 / 士气</div><strong>' + esc((curT.军队 && curT.军队.总兵力) || 0) + ' · ' + esc((curT.军队 && curT.军队.士气) || 75) + '%</strong></div>' +
              '<div class="tree-node"><div style="font-size:11px;color:var(--ink-3);">领地国库</div><strong style="color:var(--wax);">' + esc(eco.国库 != null ? eco.国库 : 0) + ' 铜盾</strong></div>' +
              '<div class="tree-node"><div style="font-size:11px;color:var(--ink-3);">可用科技点</div><strong style="color:var(--navy);">' + esc(tech.科技点 != null ? tech.科技点 : 0) + ' 点</strong></div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              TRT_RES_KEYS.map(function (rk) { return '<span class="tag">' + rk + '：<b>' + (Number(resMap[rk]) || 0) + '</b></span>'; }).join("") +
            '</div>' +
          '</div>' +
          '<div class="card"><div class="card-head"><span class="card-title">建筑营建与升级（自动扣减国库与资源）</span><span class="tag">' + Object.keys(built).length + ' 座已建</span></div>' +
            '<div class="grid-2">' +
              TRT_BUILDINGS.map(function (b) {
                var curB = built[b.name];
                var curLv = curB ? (Number(curB.等级) || 1) : 0;
                var nextLv = curLv + 1;
                var needGold = b.costGold * nextLv;
                var needResStr = Object.keys(b.res).map(function (rk) { return rk + (b.res[rk] * nextLv); }).join(" ");
                return '<div class="tree-node ' + (curLv > 0 ? "is-owned" : "") + '">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong>' + esc(b.name) + (curLv > 0 ? " Lv." + curLv : "") + '</strong>' +
                    '<button class="micro-btn" data-tbuild="' + esc(b.name) + '" type="button">' + (curLv > 0 ? "升级" : "建造") + '</button></div>' +
                  '<div style="font-size:11px;color:var(--forest);margin-top:2px;">' + esc(b.bonus) + '</div>' +
                  '<div style="font-size:11px;color:var(--ink-3);margin-top:2px;">消耗：' + needGold + '铜盾 ' + esc(needResStr) + '</div></div>';
              }).join("") +
            '</div></div>' +
          '<div class="card"><div class="card-head"><span class="card-title">领地科技树 · ' + esc(curEra.name) + '时代（6 项）</span><span class="tag is-navy">点亮耗 1 科技点</span></div>' +
            '<div class="grid-3">' +
              curEra.techs.map(function (tk) {
                var on = !!litMap[tk];
                return '<button class="tree-node ' + (on ? "is-owned" : "") + '" data-ttech="' + esc(tk) + '" type="button" ' + (on ? "disabled" : "") + '>' +
                  '<strong>' + (on ? "✓ " : "◇ ") + esc(tk) + '</strong><p>' + (on ? "已研发掌握" : "点击耗 1 科技点研发") + '</p></button>';
              }).join("") +
            '</div></div>';
      }
    }

    container.innerHTML = nav + body;

    container.querySelectorAll("[data-ftab]").forEach(function (b) {
      b.addEventListener("click", function () { famTab = b.getAttribute("data-ftab"); renderFamilyEmpire(container, vars); });
    });
    container.querySelectorAll("[data-fmem]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nm = b.getAttribute("data-fmem");
        openMemberModal(nm, members[nm] || {}, container);
      });
    });
    var setBtn = container.querySelector("#ind-settle-btn");
    if (setBtn) setBtn.addEventListener("click", function () { settleAllIndustries(container); });

    var initTrt = container.querySelector("#trt-init-btn");
    if (initTrt) {
      initTrt.addEventListener("click", async function () {
        var st = getStore(), ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || window.ST.initialStatData());
        next.领地 = next.领地 || {};
        next.领地["晨霜男爵领"] = {
          规模等级: "村庄",
          人口: { 总人口: 360, 满意度: 75, 增长趋势: "稳步上升" },
          军队: { 总兵力: 35, 士气: 80, 指挥官: "领地护卫长" },
          经济: { 国库: 800, 财政收入: 120, 财政支出: 60 },
          资源: { 储备: { 木材: 120, 粮食: 150, 铁: 60, 铜: 40, 魔法矿石: 20, 布匹: 50, 牲畜: 30 } },
          建筑: { 种族: "人类", 已建造: {} },
          科技: { 当前时代: "封建", 初始时代: "封建", 科技点: 3, 时代进度: { 封建: { 已点亮: {} } } }
        };
        selTerritory = "晨霜男爵领";
        await st.setChatVariables(next, ch);
        toast("领地已立", "「晨霜男爵领」已登记并载入国库与 7 项基础物资。", "success");
        renderFamilyEmpire(container, next);
      });
    }

    container.querySelectorAll("[data-tsel]").forEach(function (b) {
      b.addEventListener("click", function () { selTerritory = b.getAttribute("data-tsel"); renderFamilyEmpire(container, vars); });
    });
    container.querySelectorAll("[data-tbuild]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var bName = b.getAttribute("data-tbuild");
        var def = TRT_BUILDINGS.find(function (x) { return x.name === bName; });
        var st = getStore(), ch = st && st.activeChat();
        if (!def || !ch) return;
        var next = window.ST.clone(ch.variables || {});
        var t = next.领地 && next.领地[selTerritory];
        if (!t) return;
        t.建筑 = t.建筑 || { 种族: "人类", 已建造: {} };
        t.建筑.已建造 = t.建筑.已建造 || {};
        t.经济 = t.经济 || { 国库: 0 };
        t.资源 = t.资源 || { 储备: {} };
        t.资源.储备 = t.资源.储备 || {};
        var curLv = (t.建筑.已建造[bName] && Number(t.建筑.已建造[bName].等级)) || 0;
        var nextLv = curLv + 1;
        var needGold = def.costGold * nextLv;
        if ((Number(t.经济.国库) || 0) < needGold) { toast("国库不足", "需要 " + needGold + " 铜盾。", "info"); return; }
        for (var rk in def.res) {
          if ((Number(t.资源.储备[rk]) || 0) < def.res[rk] * nextLv) {
            toast("物资不足", "需要 " + rk + " ×" + (def.res[rk] * nextLv) + "。", "info"); return;
          }
        }
        t.经济.国库 -= needGold;
        for (var rk2 in def.res) t.资源.储备[rk2] -= def.res[rk2] * nextLv;
        t.建筑.已建造[bName] = { 等级: nextLv, 描述: def.desc, 加成: { 效果: def.bonus }, 建造日期: (next.世界 && next.世界.日期) || "" };
        await st.setChatVariables(next, ch);
        toast("营建落成", bName + " 已升至 Lv." + nextLv + "。", "success");
        renderFamilyEmpire(container, next);
      });
    });
    container.querySelectorAll("[data-ttech]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var tk = b.getAttribute("data-ttech");
        var st = getStore(), ch = st && st.activeChat();
        if (!ch) return;
        var next = window.ST.clone(ch.variables || {});
        var t = next.领地 && next.领地[selTerritory];
        if (!t || !t.科技 || (Number(t.科技.科技点) || 0) <= 0) { toast("科技点不足", "当前可用科技点为 0。", "info"); return; }
        var eraName = t.科技.当前时代 || "封建";
        t.科技.时代进度 = t.科技.时代进度 || {};
        t.科技.时代进度[eraName] = t.科技.时代进度[eraName] || { 已点亮: {} };
        t.科技.时代进度[eraName].已点亮[tk] = true;
        t.科技.科技点 -= 1;
        await st.setChatVariables(next, ch);
        toast("科技点亮", "已掌握「" + tk + "」。", "success");
        renderFamilyEmpire(container, next);
      });
    });
  }

  /* ---------------- 2. 原卡 SVG 角色关系连线图（renderRelationMap） ---------------- */
  function classifyRelation(npc) {
    var rel = String((npc && npc.关系分类) || "").replace("萍水相逢", "初识");
    var valid = ["家人", "盟友", "熟识", "初识", "陌生人", "仇敌"];
    if (valid.indexOf(rel) >= 0) return rel;
    var aff = Math.max(-100, Math.min(100, Number(npc && npc.好感度 != null ? npc.好感度 : 0)));
    if (aff < 0) return "仇敌";
    if (aff < 10) return "陌生人";
    if (aff < 30) return "熟识";
    if (aff < 80) return "盟友";
    return "家人";
  }
  var REL_COLOR = { 家人: "#b9382e", 盟友: "#2b6b4d", 熟识: "#2a5482", 初识: "#8d682e", 陌生人: "#7d6d5a", 仇敌: "#4a1b1b" };

  function renderRelationMap(container, vars) {
    var pcName = (vars.主角 && vars.主角.基础信息 && vars.主角.基础信息.姓名) || "主角";
    var npcs = (vars.主要NPC && typeof vars.主要NPC === "object") ? vars.主要NPC : {};
    var names = Object.keys(npcs).filter(function (k) { return k && k.charAt(0) !== "_"; });

    if (!names.length) {
      container.innerHTML = '<div class="card"><div class="card-head"><span class="card-title">角色关系连线图（主要 NPC）</span></div>' +
        '<div class="empty-box">旅途中尚未登记主要 NPC。结识关键人物后，此处将按「家人/盟友/熟识/初识/陌生人/仇敌」六档自动绘制放射状关系图谱。</div></div>';
      return;
    }

    var W = 620, H = 340, cx = W / 2, cy = H / 2, R = 122;
    var nodes = names.slice(0, 12).map(function (nm, i) {
      var ang = (Math.PI * 2 * i) / Math.min(names.length, 12) - Math.PI / 2;
      var cls = classifyRelation(npcs[nm]);
      return { name: nm, npc: npcs[nm], cls: cls, color: REL_COLOR[cls] || "#8d682e", x: cx + Math.cos(ang) * R, y: cy + Math.sin(ang) * R };
    });

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;background:var(--paper-1);border:1px solid var(--line);border-radius:9px;">' +
      nodes.map(function (n) {
        return '<line x1="' + cx + '" y1="' + cy + '" x2="' + n.x.toFixed(1) + '" y2="' + n.y.toFixed(1) + '" stroke="' + n.color + '" stroke-width="2" stroke-dasharray="4 3" opacity="0.7" />' +
          '<text x="' + ((cx + n.x) / 2).toFixed(1) + '" y="' + ((cy + n.y) / 2 - 4).toFixed(1) + '" text-anchor="middle" font-size="10" fill="' + n.color + '">' + esc(n.cls) + '</text>';
      }).join("") +
      '<circle cx="' + cx + '" cy="' + cy + '" r="30" fill="#9b2c23" stroke="#e4c27a" stroke-width="2.5" />' +
      '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff8ec">' + esc(pcName.slice(0, 4)) + '</text>' +
      nodes.map(function (n) {
        return '<g class="rel-node" data-rnpc="' + esc(n.name) + '" style="cursor:pointer;">' +
          '<circle cx="' + n.x.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" r="23" fill="#fcf8ef" stroke="' + n.color + '" stroke-width="2.2" />' +
          '<text x="' + n.x.toFixed(1) + '" y="' + (n.y + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#241a11">' + esc(n.name.slice(0, 4)) + '</text></g>';
      }).join("") +
    '</svg>';

    container.innerHTML =
      '<div class="card"><div class="card-head"><span class="card-title">角色关系连线图（点击人物查详档）</span><span class="tag">' + names.length + ' 位 NPC</span></div>' +
        svg +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px;font-size:11.5px;">' +
          Object.keys(REL_COLOR).map(function (k) { return '<span style="color:' + REL_COLOR[k] + ';font-weight:700;">● ' + k + '</span>'; }).join("") +
        '</div>' +
      '</div>';

    container.querySelectorAll("[data-rnpc]").forEach(function (g) {
      g.addEventListener("click", function () {
        var nm = g.getAttribute("data-rnpc"), u = npcs[nm] || {};
        if (window.VELLUM) {
          window.VELLUM.openModal(nm + " · " + classifyRelation(u),
            '<div class="card"><div style="margin-bottom:8px;"><span class="tag is-wax">好感度 ' + esc(u.好感度 != null ? u.好感度 : 0) + '</span> <span class="tag">' + esc(u.身份 || "人物") + '</span> <span class="tag">' + esc(u.当前位置 || "未知地点") + '</span></div>' +
            '<p style="font-family:var(--serif);line-height:1.8;">' + esc(u.关系描述 || u.描述 || u.备注 || "暂无更多传记记录。") + '</p></div>');
        }
      });
    });
  }

  /* ---------------- 3. 超凡栏（资质/加护/权能/奥义） & 追踪账本（货币一键校准） ---------------- */
  function renderAdvanced(container, vars) {
    var pc = vars.主角 || {}, bi = pc.基础信息 || {}, ac = pc.资产与能力 || {};
    var apt = (bi.资质 && typeof bi.资质 === "object") ? bi.资质 : { 等级: String(bi.资质 || "平庸"), 描述: "" };
    var cir = (bi.魔力回路 && typeof bi.魔力回路 === "object") ? bi.魔力回路 : { 品阶: String(bi.魔力回路 || "无回路"), 描述: "" };
    var renderMapSection = function (title, map) {
      var ks = Object.keys(map || {}).filter(function (k) { return k && k.charAt(0) !== "_"; });
      return '<div class="card"><div class="card-head"><span class="card-title">' + title + '</span><span class="tag">' + ks.length + ' 项</span></div>' +
        (!ks.length ? '<div class="empty-box" style="padding:13px;">尚未觉醒或获得此超凡之力。</div>'
          : '<div class="grid-2">' + ks.map(function (k) {
              var v = map[k];
              var desc = typeof v === "string" ? v : (v && (v.描述 || v.说明)) || "";
              var extra = (v && v.等级) ? ("Lv." + v.等级) : ((v && (v.消耗SP || v.消耗MP)) ? ("SP " + (v.消耗SP || 0) + " / MP " + (v.消耗MP || 0)) : "");
              return '<div class="tree-node is-owned"><div style="display:flex;justify-content:space-between;"><strong>' + esc(k) + '</strong><span class="tag is-wax">' + esc(extra) + '</span></div><p>' + esc(desc) + '</p></div>';
            }).join("") + '</div>') + '</div>';
    };

    container.innerHTML =
      '<div class="grid-2" style="margin-bottom:13px;">' +
        '<div class="card" style="margin:0;"><div style="font-size:11.5px;color:var(--ink-3);">先天资质</div><strong style="font-family:var(--serif);font-size:19px;color:var(--wax);">' + esc(apt.等级 || "平庸") + '</strong><p style="font-size:12px;color:var(--ink-2);margin-top:4px;">' + esc(apt.描述 || "决定修炼速度与成长上限。") + '</p></div>' +
        '<div class="card" style="margin:0;"><div style="font-size:11.5px;color:var(--ink-3);">魔力回路</div><strong style="font-family:var(--serif);font-size:19px;color:var(--navy);">' + esc(cir.品阶 || "无回路") + '</strong><p style="font-size:12px;color:var(--ink-2);margin-top:4px;">' + esc(cir.描述 || "决定魔力亲和与施法威能。") + '</p></div>' +
      '</div>' +
      renderMapSection("神明与宿命 · 加护", ac.加护) +
      renderMapSection("法则权能", ac.权能) +
      renderMapSection("必杀奥义", ac.奥义);
  }

  function renderTrackLedger(container, vars) {
    var recs = (vars.世界 && vars.世界.追踪记录 && typeof vars.世界.追踪记录 === "object") ? vars.世界.追踪记录 : {};
    var ids = Object.keys(recs).sort().reverse();
    var showAll = !!(vars.$flags && vars.$flags.追踪记录全量);
    var shown = showAll ? ids : ids.slice(0, 10);

    container.innerHTML =
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">财务与物品追踪账本（共 ' + ids.length + ' 条）</span>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="btn btn-sm" id="trk-toggle-all" type="button">' + (showAll ? "仅看近 10 条" : "展开全量") + '</button>' +
            '<button class="btn btn-sm btn-wax" id="trk-fix-money" type="button">💰 货币一键校准</button>' +
          '</div></div>' +
        (!shown.length
          ? '<div class="empty-box">尚无财务与物品变动流水。消费、收获、产业结算后将自动登记于此。</div>'
          : shown.map(function (id) {
              var r = recs[id] || {};
              return '<div class="bag-edit-row"><div><strong style="font-size:13px;">' + esc(r.类型 || "变动") + (r.物品 ? (" · " + esc(r.物品) + " ×" + (r.数量 || 1)) : "") + '</strong>' +
                '<div style="font-size:11.5px;color:var(--ink-2);">' + esc([r.时间, r.说明].filter(Boolean).join(" · ")) + '</div></div>' +
                '<div style="text-align:right;font-size:12px;">' + (r.金额 ? ('<b style="color:' + (r.金额 >= 0 ? "var(--forest)" : "var(--wax)") + ';">' + (r.金额 > 0 ? "+" : "") + r.金额 + '</b>') : '') +
                (r.余额 >= 0 ? '<div style="font-size:11px;color:var(--ink-3);">余额 ' + r.余额 + '铜</div>' : '') + '</div></div>';
            }).join("")) +
      '</div>';

    container.querySelector("#trk-toggle-all").addEventListener("click", async function () {
      var st = getStore(), ch = st && st.activeChat();
      if (!ch) return;
      var next = window.ST.clone(ch.variables || {});
      next.$flags = next.$flags || {};
      next.$flags.追踪记录全量 = !showAll;
      await st.setChatVariables(next, ch);
    });
    container.querySelector("#trk-fix-money").addEventListener("click", async function () {
      var lastValid = ids.map(function (id) { return recs[id]; }).find(function (r) { return r && Number(r.余额) >= 0; });
      if (!lastValid) { toast("无可校准余额", "追踪记录中没有带有效余额的条目。", "info"); return; }
      var st = getStore(), ch = st && st.activeChat();
      if (!ch) return;
      var next = window.ST.clone(ch.variables || {});
      var bal = Number(lastValid.余额);
      var g = Math.floor(bal / 100), c = bal % 100;
      next.主角 = next.主角 || {}; next.主角.资产与能力 = next.主角.资产与能力 || {};
      next.主角.资产与能力.货币 = g + "金盾" + (c ? (" " + c + "铜盾") : "");
      await st.setChatVariables(next, ch);
      toast("货币已校准", "已按最新账本余额同步为 " + next.主角.资产与能力.货币 + "。", "success");
    });
  }

  /* ---------------- 4. 世界见闻与平行时空动态 ---------------- */
  function renderWorldNews(container, vars) {
    var know = (vars.世界 && vars.世界.世界见闻 && typeof vars.世界.世界见闻 === "object") ? vars.世界.世界见闻 : {};
    var ks = Object.keys(know).filter(function (k) { return k && k.charAt(0) !== "_"; });
    container.innerHTML =
      '<div class="card"><div class="card-head"><span class="card-title">世界见闻 · 诸国局势与平行时空动态</span><span class="tag">' + ks.length + ' 卷</span></div>' +
        (!ks.length
          ? '<div class="empty-box">当前尚无动态见闻记录。随着大陆时局演进、诸国交锋与故人动向变化，见闻将自动汇聚于此。</div>'
          : ks.map(function (k) {
              var val = know[k];
              var text = typeof val === "string" ? val : JSON.stringify(val, null, 2);
              return '<div class="card" style="background:var(--paper-1);padding:11px 13px;"><strong style="font-family:var(--serif);color:var(--wax);">' + esc(k) + '</strong>' +
                '<pre style="margin-top:5px;white-space:pre-wrap;font-family:var(--serif);font-size:13px;color:var(--ink-1);">' + esc(text) + '</pre></div>';
            }).join("")) +
      '</div>';
  }

  window.STATUS_SYSTEMS = {
    renderFamilyEmpire: renderFamilyEmpire,
    renderRelationMap: renderRelationMap,
    renderAdvanced: renderAdvanced,
    renderTrackLedger: renderTrackLedger,
    renderWorldNews: renderWorldNews
  };
})();
