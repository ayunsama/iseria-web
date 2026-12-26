/* ============================================================
   伊瑟利亚大陆 · 首页全屏原卡创角大厅 + 65/35 全明亮羊皮纸外壳
   - 新旅途全屏进入 1:1 原卡创角大厅（角落留「跳过创角（仅测试用）」）
   - 游玩页：左 68px 浅羊皮书签 + 65% 正文手卷 + 35% 常驻功能卷
   - 右侧默认常驻「世界意识 · 导演室」，点击左书签原地切换状态栏/英灵/舆图/规划/总结/音乐盒
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var PANE_META = {
    director: { title: "世界意识 · 叙事导演室", sub: "阶段推演规划 · 幕后高权限裁决", defaultWide: false, custom: "director" },
    status:   { title: "冒险者状态栏", sub: "11 大系统全功能适配右侧卷", defaultWide: false, custom: "status" },
    hero:     { title: "英灵殿", sub: "17柱英灵 / 伴随小窗 / 羁绊残响", defaultWide: false, custom: "hero" },
    atlas:    { title: "世界地图与大陆图鉴", sub: "伊瑟利亚全境交互地图 · 3.9 完整图鉴详录", defaultWide: true, custom: "atlas" },
    arena:    { title: "破损古卷 · 演武堂", sub: "191 实体蒙特卡洛战力模拟器 · 旅途满状态同步", defaultWide: true, custom: "arena" },
    summary:  { title: "自动结构化摘要", sub: "编年史压缩 · 卷/章/纪元 + L3 记忆", defaultWide: false, custom: "summary" },
    music:    { title: "古典音乐盒", sub: "场景自动切歌 / 歌单", defaultWide: false, vue: "music" }
  };

  var shellState = {
    activePane: "director",
    paneVisible: true,
    paneWide: false,
    activeUnmount: null,
    creationOpen: false,
    pendingOpeningSwipe: 0,
    atlasTab: "map",
    atlasRegion: "world",
    atlasSelectedPt: null,
    atlasLocalPt: null,
    codexCat: "种族",
    codexQuery: "",
    codexSelected: null,
    settingsTab: "api",
    loreQuery: "",
    loreCat: "全部",
    loreFilter: "all",
    loreOpenUid: null
  };

  function getStore() { return window.ST && window.ST.store; }

  /* ---------------- 明亮羊皮纸 Toast ---------------- */
  function toast(title, msg, type, timeout) {
    var root = document.getElementById("toast-root");
    if (!root) return;
    var item = document.createElement("div");
    item.className = "toast-item" + (type === "success" ? " is-success" : (type === "danger" ? " is-danger" : ""));
    item.innerHTML = "<strong>" + esc(title || "提示") + "</strong><span>" + esc(msg || "") + "</span>";
    root.appendChild(item);
    var ms = Number(timeout) || 3400;
    setTimeout(function () {
      item.style.opacity = "0";
      item.style.transition = "opacity 0.25s";
      setTimeout(function () { if (item.parentNode) item.parentNode.removeChild(item); }, 260);
    }, ms);
  }

  /* ---------------- 明亮羊皮纸模态窗 ---------------- */
  function openModal(title, bodyHtml, footHtml) {
    var mask = document.getElementById("modal-mask");
    var titleEl = document.getElementById("modal-title");
    var bodyEl = document.getElementById("modal-body");
    var footEl = document.getElementById("modal-foot");
    if (!mask || !bodyEl) return null;
    if (titleEl) titleEl.textContent = title || "";
    bodyEl.innerHTML = bodyHtml || "";
    if (footEl) {
      if (footHtml) { footEl.innerHTML = footHtml; footEl.hidden = false; }
      else { footEl.innerHTML = ""; footEl.hidden = true; }
    }
    mask.hidden = false;
    return { mask: mask, body: bodyEl, foot: footEl };
  }

  function closeModal() {
    var mask = document.getElementById("modal-mask");
    if (mask) mask.hidden = true;
  }

  /* ---------------- 全屏首页：1:1 原卡创角大厅门禁 ---------------- */
  function isCreationGateOpen() {
    return !!shellState.creationOpen;
  }

  function setPendingOpening(swipeId) {
    var n = Number(swipeId) || 0;
    shellState.pendingOpeningSwipe = n;
    var ops = (window.ISERIA && window.ISERIA.OPENINGS) || [];
    var op = n > 0 ? (ops[n - 1]) : null;
    var badge = document.getElementById("cg-opening-badge");
    if (badge) {
      badge.textContent = op ? ("已选开场白：「" + op.name + "」") : "自由定制开局";
    }
    if (op) {
      toast("已选定命运起点", "开场白「" + op.name + "」已就绪，完成后点右上角【签订契约】即可启程。", "info", 3200);
    }
  }

  async function jumpToOpening(swipeId) {
    var store = getStore();
    if (!store) return false;
    if (shellState.entering || (store.state && store.state.isSending)) {
      toast("正在生成", "请等待当前生成完成后再切换开场白。", "warn");
      return false;
    }
    var n = Number(swipeId) || 0;
    var ops = (window.ISERIA && window.ISERIA.OPENINGS) || [];
    var op = n > 0 ? ops[n - 1] : null;
    if (!op || !store.startWithOpening) {
      toast("开场白未就绪", "未找到第 " + n + " 幕原版开场白数据，请稍后重试。", "warn");
      return false;
    }
    shellState.entering = true;
    try {
      var chat = store.activeChat();
      // 若当前旅途已有历史消息或已签约，自动新建独立旅途，避免覆盖旧进度
      if (!chat || (chat.messages && chat.messages.length > 0) || chat.contract) {
        if (typeof store.createChat !== "function" || !await store.createChat("伊瑟利亚 · " + op.name)) {
          toast("新开旅途失败", "未能创建新旅途存档，请检查本地存储。", "warn");
          return false;
        }
      }
      // 不传 creation / contract：完整由 openings39.json 对应开场白的 text 与 initial 变量树覆盖
      var ok = await store.startWithOpening(op.id);
      if (!ok) {
        toast("开局失败", "未能写入开场白「" + op.name + "」与初始变量。", "warn");
        return false;
      }
      shellState.pendingOpeningSwipe = n;
      closeCreationGate();
      syncHeader();
      if (window.STATUS_SIDEBAR && typeof window.STATUS_SIDEBAR.refreshIfVisible === "function") {
        try { window.STATUS_SIDEBAR.refreshIfVisible(); } catch (_) {}
      }
      if (window.ST_HOST_BRIDGE && typeof window.ST_HOST_BRIDGE.eventEmit === "function") {
        try { window.ST_HOST_BRIDGE.eventEmit("VARIABLE_UPDATE_ENDED"); } catch (_) {}
      }
      toast("已开启新旅途", "已跳转至原版开场白「" + op.name + "」，并由原版初始变量覆盖。", "success", 3600);
      return true;
    } catch (e) {
      console.error("[jumpToOpening]", e);
      toast("开局异常", String((e && e.message) || e), "error");
      return false;
    } finally {
      shellState.entering = false;
    }
  }

  function openCreationGate() {
    var gate = document.getElementById("creation-gate");
    var body = document.getElementById("cg-body");
    if (!gate || !body) return;
    shellState.creationOpen = true;
    shellState.pendingOpeningSwipe = 0;
    var badge = document.getElementById("cg-opening-badge");
    if (badge) badge.textContent = "自由开局 · 可选剧本";
    document.getElementById("cg-status").hidden=true;
    var pending=getStore().activeChat()?.contract;
    document.getElementById("btn-enter-iseria").textContent=pending?"继续开局":"签订契约";
    if(pending){
      body.innerHTML='<div class="card" style="margin:8vh auto;max-width:460px;padding:24px;text-align:center;"><h2>'+esc(getStore().activeChat().name)+'</h2><p style="margin:10px 0 16px;color:var(--ink-2);">契约已保存。继续生成第一幕，或从存档开启其他旅途。</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;"><button class="btn btn-sm btn-wax" type="button" id="pending-quick-test">跳过选角 · 测试开局</button><button class="btn btn-sm" type="button" id="pending-browse">仅浏览手卷</button></div></div>';
      var pq = body.querySelector("#pending-quick-test");
      if (pq) pq.onclick = quickTestStart;
      var pb = body.querySelector("#pending-browse");
      if (pb) pb.onclick = closeCreationGate;
    }else body.innerHTML = '<iframe class="cg-iframe" id="creation-iframe" src="orig/creation-hall.html?v=59" title="伊瑟利亚 3.9 原卡创角大厅"></iframe>';
    if(!pending) window.bindContract(body.querySelector("iframe"));
    gate.hidden = false;
  }

  function closeCreationGate() {
    if (drawerLayout.matches) setPaneVisible(false);
    var gate = document.getElementById("creation-gate");
    var body = document.getElementById("cg-body");
    shellState.creationOpen = false;
    if (gate) gate.hidden = true;
    if (body) body.innerHTML = "";
  }

  async function finishCreationAndEnter(isSkip) {
    var store = getStore();
    if (!store) { closeCreationGate(); return; }
    var chat = store.activeChat();

    if (shellState.entering) return;
    shellState.entering = true;
    var status=document.getElementById("cg-status");
    var enter=document.getElementById("btn-enter-iseria");
    function report(t){status.hidden=false;status.textContent=t}
    enter.disabled=true;
    try {
      if(!chat || chat.messages.length){report("请从存档开启新旅途，原进度已保留。");return}
      var win=document.getElementById("creation-iframe")?.contentWindow;
      if(win){
        if(win.document.readyState==="loading" || !win.submitCC){
          report("正在加载创角工作台，请稍后再签约。");return
        }
        if(win.submitCC(true)!==true){report("请补全角色信息后再签约。");return}
        var current=store.activeChat();
        if(current.id!==chat.id)return;
        var op=window.ISERIA.OPENINGS[shellState.pendingOpeningSwipe-1];
        var profile=win.document.getElementById("jrpg-result-text").value;
        if(!profile || !await store.startWithOpening(op?.id,current.variables,profile)){
          report("未能保存契约，请检查本地存储后重试。");return
        }
      }
      if(!store.activeChat()?.contract)return;
      if(!store.state.settings.api?.apiKey?.trim()){
        report("请配置模型，保存设置后再次签约即可开始。");
        openSettingsModal("api");return
      }
      report(window.ST.getBackendKind()==="memory"?"临时模式 · 刷新将丢失进度，正在生成第一幕…":"契约已保存 · 正在生成第一幕…");
      let stopped=false;
      const stop=document.createElement("button");
      stop.className="btn btn-sm";
      stop.type="button";
      stop.id="cg-stop";
      stop.textContent="停止生成";
      stop.onclick=()=>{
        stopped=store.abortStream();
        stop.disabled=true;
        stop.textContent=stopped?"正在停止…":"正在保存…";
      };
      status.append(" ",stop);
      if(!await store.sendGameMessage("依照我的契约，开始第一幕。",{kind:"opening"})){
        report(stopped?"已停止，契约已保存。点击「继续开局」即可重试。":"开局未完成，契约已保留。请检查模型设置，重试无需重新创角。");
        if(stopped){ enter.textContent="继续开局"; openCreationGate(); }
        return
      }
      stop.remove();
      closeCreationGate();syncHeader();
      window.ST_HOST_BRIDGE?.eventEmit("VARIABLE_UPDATE_ENDED");
    }catch(e){report("开局失败，请检查角色资料与本地存储后重试。");console.error(e)}
    finally{shellState.entering=false;enter.disabled=false}
  }

  /* ---------------- 精简单行书眉顶栏同步 ---------------- */
  function syncHeader() {
    var store = getStore();
    if (!store) return;
    var chat = store.activeChat();
    var vars = (chat && chat.variables) || {};
    var wd = window.ST.displayWorld(chat,store.state.streamState?.maintext);
    var pc = vars.主角 || {};
    var bi = pc.基础信息 || {};
    var bs = pc.基础状态 || {};
    var flags = vars.$flags || {};
    var ten = flags.紧张度 || { 当前值: 35, 等级: "暗流期" };

    var locEl = document.getElementById("tb-loc");
    if (locEl) locEl.innerHTML = "地境 · <b>" + esc(wd.当前地点 || wd.当前位置 || "未定区域") + "</b>";

    var dateEl = document.getElementById("tb-date");
    if (dateEl) dateEl.innerHTML = "纪年 · <b>" + esc(wd.日期 || "圣光历 1497") + "</b>";

    var tenEl = document.getElementById("tb-tension");
    if (tenEl) {
      var tv = Number(ten.当前值);
      if (isNaN(tv)) tv = 35;
      tenEl.innerHTML = esc(ten.等级 || "暗流期") + " <b>" + tv + "</b>";
    }

    var vitEl = document.getElementById("tb-vitals");
    if (vitEl) {
      var nm = bi.姓名 || "旅人";
      var hp = bs.HP && (bs.HP.最大 || bs.HP.当前) ? ((bs.HP.当前 || 0) + "/" + (bs.HP.最大 || 0)) : "—";
      vitEl.innerHTML = esc(nm) + " · <b>HP " + esc(hp) + "</b>";
    }

    var apiBtn = document.getElementById("btn-api-pill");
    if (apiBtn) {
      var settings = store.state && store.state.settings;
      var hasApi = !!(settings && settings.api && String(settings.api.apiKey || "").trim());
      apiBtn.classList.toggle("is-online", hasApi);
      apiBtn.classList.toggle("is-offline", !hasApi);
      apiBtn.innerHTML = hasApi
        ? ('<span class="api-dot is-online" aria-hidden="true"></span>' + esc(settings.api.model || "已连接口"))
        : '<span class="api-dot is-offline" aria-hidden="true"></span>未连接口';
    }
  }

  /* ---------------- 右侧 35% 常驻多功能卷（原地切换原卡模块） ---------------- */
  function cleanupPaneMount() {
    if (typeof shellState.activeUnmount === "function") {
      try { shellState.activeUnmount(); } catch (e) {}
    }
    shellState.activeUnmount = null;
  }

  function setRailActive(key) {
    document.querySelectorAll("#bookmark-rail .bm-btn[data-pane]").forEach(function (b) {
      b.classList.toggle("is-active", shellState.paneVisible && b.getAttribute("data-pane") === key);
    });
  }

  function applyPaneLayout() {
    var pane = document.getElementById("companion-pane");
    var wideBtn = document.getElementById("btn-cp-wide");
    if (!pane) return;
    pane.hidden = !shellState.paneVisible;
    pane.classList.toggle("is-wide", !!shellState.paneWide);
    if (wideBtn) wideBtn.textContent = shellState.paneWide ? "⇤" : "⇔";
    setRailActive(shellState.activePane);
  }

  const drawerLayout=matchMedia("(max-width:768px), (max-width:1024px) and (max-height:510px)");
  function setPaneVisible(visible) {
    shellState.paneVisible = !!visible;
    applyPaneLayout();
  }

  function openPane(key, forceOpen) {
    var meta = PANE_META[key];
    if (!meta) return;
    var body = document.getElementById("cp-body");
    var titleEl = document.getElementById("cp-title");
    var subEl = document.getElementById("cp-sub");
    if (!body) return;

    // 再次点击当前已展开的书签 → 折叠右栏进入全屏阅读（除非明确 forceOpen）
    if (!forceOpen && shellState.paneVisible && shellState.activePane === key && body.childNodes.length > 0) {
      setPaneVisible(false);
      return;
    }

    cleanupPaneMount();
    shellState.activePane = key;
    shellState.paneVisible = true;
    shellState.paneWide = !!meta.defaultWide;
    applyPaneLayout();

    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.sub || "";
    body.innerHTML = "";
    body.className = "cp-body";

    if (meta.iframe) {
      body.classList.add("is-flush");
      var ifr = document.createElement("iframe");
      ifr.className = "orig-iframe";
      ifr.src = meta.iframe + "?v=6";
      ifr.setAttribute("title", meta.title);
      body.appendChild(ifr);
      return;
    }

    if (meta.vue) {
      var host = document.createElement("div");
      host.className = "orig-vue-host";
      body.appendChild(host);
      if (window.ISERIA_ORIG_MODULES && typeof window.ISERIA_ORIG_MODULES.mount === "function") {
        var handle = window.ISERIA_ORIG_MODULES.mount(meta.vue, host);
        if (handle && typeof handle.unmount === "function") shellState.activeUnmount = handle.unmount;
      } else {
        host.innerHTML = '<div class="empty-box">原卡 Vue 模块尚未就绪，请强刷页面重试。</div>';
      }
      return;
    }

    // The previous pane can still receive a store notification or finish a request.
    // Give each mount its own DOM lifetime so it cannot repaint its successor.
    if (meta.custom === "director" || meta.custom === "status") {
      const mount = document.createElement("div");
      mount.style.display = "contents";
      body.appendChild(mount);
      if (meta.custom === "director") body.classList.add("is-flush");
      body = mount;
    }
    if (meta.custom === "director") {
      if (window.DIRECTOR_ROOM && window.DIRECTOR_ROOM.render) {
        window.DIRECTOR_ROOM.render(body);
      }
      return;
    }

    if (meta.custom === "status") {
      if (window.STATUS_SIDEBAR && window.STATUS_SIDEBAR.render) {
        window.STATUS_SIDEBAR.render(body);
      } else {
        body.innerHTML = '<div class="empty-box">状态栏模块未就绪。</div>';
      }
      return;
    }

    if (meta.custom === "hero") {
      var heroHost = document.createElement("div");
      heroHost.className = "orig-vue-host";
      body.appendChild(heroHost);
      if (window.HERO_HALL_UI && window.HERO_HALL_UI.render) {
        window.HERO_HALL_UI.render(heroHost);
      } else {
        heroHost.innerHTML = '<div class="empty-box">英灵殿模块尚未就绪，请强刷页面重试。</div>';
      }
      return;
    }

    if (meta.custom === "atlas") {
      var atlasHost = document.createElement("div");
      atlasHost.className = "orig-vue-host";
      body.appendChild(atlasHost);
      renderAtlas(atlasHost);
      return;
    }

    if (meta.custom === "arena") {
      body.classList.add("is-flush");
      renderArenaPane(body);
      return;
    }

    if (meta.custom === "summary") {
      var sumHost = document.createElement("div");
      sumHost.className = "orig-vue-host";
      body.appendChild(sumHost);
      renderStructuredSummary(sumHost);
    }
  }

  /* ---------------- 破损古卷演武堂（1:1 完整源码嵌入 + 全屏展开 + 实时旅途同步） ---------------- */
  function buildArenaJourneyPayload() {
    var store = getStore();
    var chat = store && store.activeChat && store.activeChat();
    var rawVars = (chat && chat.variables) || {};
    var v = (window.ST && window.ST.people && window.ST.people.reconcile && window.ST.people.normalize)
      ? window.ST.people.reconcile(window.ST.people.normalize(rawVars))
      : rawVars;
    var variables = {};
    ["主角", "同伴", "召唤物", "契约兽"].forEach(function (key) {
      var actor = v[key] || {};
      if (key !== "主角") {
        variables[key] = actor;
      } else {
        var pc = {};
        ["基础信息", "基础属性", "基础状态", "资产与能力", "防御值", "等阶", "姓名", "加护", "法则", "职业", "技能", "魔法", "神术", "装备", "奥义", "权能"].forEach(function (k) {
          if (actor[k] !== undefined) pc[k] = actor[k];
        });
        variables[key] = pc;
      }
    });
    return variables;
  }

  function openArenaFullscreenModal() {
    var modal = document.createElement("dialog");
    modal.className = "arena-fs-dialog";
    modal.innerHTML =
      '<div class="arena-fs-head">' +
        '<span>⚔ 破损古卷演武堂 · 全屏完整三栏模式（不消耗旅途资源）</span>' +
        '<div class="arena-fs-acts">' +
          '<button class="btn btn-sm" id="arena-fs-sync" type="button">↻ 同步旅途存档</button>' +
          '<button class="btn btn-sm btn-wax" id="arena-fs-close" type="button">退出演武</button>' +
        '</div>' +
      '</div>' +
      '<iframe class="arena-fs-iframe" sandbox="allow-scripts" title="破损古卷演武堂（全屏）"></iframe>';

    var frame = modal.querySelector("iframe");
    var syncBtn = modal.querySelector("#arena-fs-sync");
    var closeBtn = modal.querySelector("#arena-fs-close");
    var statusSpan = modal.querySelector(".arena-fs-head > span");
    var ready = false;
    var timer = setTimeout(function () {
      if (!ready && statusSpan) statusSpan.textContent = "演武堂加载超时，请退出后重试";
    }, 15000);

    function onMsg(e) {
      if (e.source !== frame.contentWindow) return;
      if (e.data === "arena-close") { modal.close(); return; }
      if (e.data === "arena-mounted") { ready = true; clearTimeout(timer); return; }
      if (e.data === "arena-ready") {
        frame.contentWindow.postMessage({ type: "journey", variables: buildArenaJourneyPayload(), embedded: false }, "*");
      }
    }

    if (syncBtn) {
      syncBtn.addEventListener("click", function () {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage({ type: "journey-sync", variables: buildArenaJourneyPayload() }, "*");
          toast("演武堂已同步", "已将当前旅途的主角与同伴档案同步至全屏演武堂。", "success", 2400);
        }
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", function () { modal.close(); });
    modal.addEventListener("close", function () {
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
      modal.remove();
    });

    window.addEventListener("message", onMsg);
    frame.src = "arena/index.html?v=3";
    document.body.appendChild(modal);
    modal.showModal();
  }

  function renderArenaPane(body) {
    body.innerHTML =
      '<div class="arena-pane-wrap">' +
        '<div class="arena-host-bar">' +
          '<span class="arena-host-note" id="arena-host-note">⚔ 满状态模拟演武（不消耗旅途资源 · 含 191 实体与蒙特卡洛战力司）</span>' +
          '<div class="arena-host-acts">' +
            '<button class="btn btn-sm" id="btn-arena-sync" type="button" title="重新从当前旅途存档同步主角/同伴/装备/技能">↻ 同步旅途</button>' +
            '<button class="btn btn-sm btn-gold" id="btn-arena-fs" type="button" title="以全屏完整三栏展开演武古卷">⛶ 全屏演武</button>' +
          '</div>' +
        '</div>' +
        '<iframe class="arena-iframe" id="arena-embed-frame" sandbox="allow-scripts" title="破损古卷演武堂"></iframe>' +
      '</div>';

    var frame = body.querySelector("#arena-embed-frame");
    var noteEl = body.querySelector("#arena-host-note");
    var syncBtn = body.querySelector("#btn-arena-sync");
    var fsBtn = body.querySelector("#btn-arena-fs");
    var mounted = false;

    var timer = setTimeout(function () {
      if (!mounted && noteEl) noteEl.textContent = "演武堂脚本加载较慢，请稍候或点击右侧「全屏演武」重试。";
    }, 15000);

    function onMsg(e) {
      if (!frame || e.source !== frame.contentWindow) return;
      if (e.data === "arena-mounted") {
        mounted = true;
        clearTimeout(timer);
        if (noteEl) noteEl.textContent = "⚔ 演武堂已就绪（满状态模拟，不消耗旅途资源）";
        return;
      }
      if (e.data === "arena-close") {
        setPaneVisible(false);
        return;
      }
      if (e.data === "arena-ready") {
        frame.contentWindow.postMessage({ type: "journey", variables: buildArenaJourneyPayload(), embedded: true }, "*");
      }
    }

    window.addEventListener("message", onMsg);
    if (syncBtn) {
      syncBtn.addEventListener("click", function () {
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage({ type: "journey-sync", variables: buildArenaJourneyPayload() }, "*");
          toast("演武堂已同步", "已从当前旅途刷新主角装备、技能与同行同伴。", "success", 2400);
        }
      });
    }
    if (fsBtn) {
      fsBtn.addEventListener("click", openArenaFullscreenModal);
    }

    frame.src = "arena/index.html?embedded=1&v=3";
    shellState.activeUnmount = function () {
      clearTimeout(timer);
      window.removeEventListener("message", onMsg);
    };
  }

  /* ---------------- 自动结构化摘要上下文（整合原总结助手 + 三层编年史压缩） ---------------- */
  var summaryBusy = false;
  function renderStructuredSummary(host) {
    var ST = window.ST;
    var store = getStore();
    if (!store || !ST || !host) return;
    var s = store.state;
    var chat = store.activeChat();
    var settings = s.settings || {};
    var ag = Object.assign({}, ST.AGENT_DEFAULTS || {}, settings.agent || {});
    var compEnabled = ag.compaction !== "off";
    var everyTurns = Number(ag.compactionEveryTurns) || 20;
    var keepTurns = Number(ag.compactionKeepTurns) || 8;
    var lv = ST.levelsOf ? ST.levelsOf(chat && chat.compaction) : { vols: [], chapters: [], epochs: [] };
    var stats = ST.compactionStats ? ST.compactionStats(chat) : { vols: 0, chapters: 0, epochs: 0, coveredCount: 0 };
    var dec = ST.decideCompaction
      ? ST.decideCompaction((chat && chat.messages) || [], chat && chat.compaction, { enabled: compEnabled, everyTurns: everyTurns, keepRecentTurns: keepTurns })
      : { pendingTurns: 0, totalTurns: 0 };
    var secApi = settings.api && settings.api.secondary;
    var apiTag = (secApi && secApi.enabled && secApi.apiKey) ? ("副 API：" + (secApi.model || "已启用")) : "主 API（建议在设置中开启副 API）";

    function renderItemCard(item, badgeLabel) {
      var tl = Array.isArray(item.timeline) ? item.timeline : [];
      var chs = Array.isArray(item.characters) ? item.characters : [];
      var ths = Array.isArray(item.threads) ? item.threads : [];
      var locs = Array.isArray(item.locations) ? item.locations : [];
      return (
        '<details class="card" style="padding:11px 13px;margin-bottom:9px;" open>' +
          '<summary style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;list-style:none;">' +
            '<div><span class="tag is-wax">' + esc(badgeLabel + " " + item.index) + '</span> ' +
              '<strong style="font-family:var(--serif);font-size:13.5px;margin-left:5px;">第 ' + esc(item.fromTurn) + '–' + esc(item.toTurn) + ' 回合</strong>' +
              (item.dateRange ? '<span style="font-size:11.5px;color:var(--ink-3);margin-left:6px;">' + esc(item.dateRange) + '</span>' : '') +
            '</div>' +
            '<span style="font-size:11px;color:var(--ink-3);">展开/折叠 ▾</span>' +
          '</summary>' +
          '<div style="margin-top:9px;padding-top:9px;border-top:1px dashed var(--line);display:flex;flex-direction:column;gap:8px;font-size:12.5px;">' +
            (item.summary ? '<p style="font-family:var(--serif);color:var(--ink-0);line-height:1.75;">' + esc(item.summary) + '</p>' : '') +
            (locs.length ? '<div><b style="color:var(--ink-2);">途经地点：</b>' + locs.map(function (l) { return '<span class="tag" style="margin-right:4px;">' + esc(l) + '</span>'; }).join("") + '</div>' : '') +
            (tl.length ? '<div><b style="color:var(--ink-2);">关键时间线：</b><ul style="margin:4px 0 0 18px;color:var(--ink-1);line-height:1.65;">' +
              tl.map(function (t) { return '<li>' + (t.date ? '<b>[' + esc(t.date) + ']</b> ' : '') + esc(t.event || t) + '</li>'; }).join("") +
            '</ul></div>' : '') +
            (chs.length ? '<div><b style="color:var(--ink-2);">人物变化：</b><div style="margin-top:4px;display:flex;flex-direction:column;gap:4px;">' +
              chs.map(function (c) { return '<div style="padding:4px 8px;border-radius:6px;background:var(--vellum-0);border:1px solid var(--line);"><b>' + esc(c.name || "") + '：</b>' + esc(c.change || "") + '</div>'; }).join("") +
            '</div></div>' : '') +
            (ths.length ? '<div><b style="color:var(--wax);">未了伏笔与承诺：</b><ul style="margin:4px 0 0 18px;color:var(--ink-1);line-height:1.65;">' +
              ths.map(function (th) { return '<li>' + esc(th) + '</li>'; }).join("") +
            '</ul></div>' : '') +
            (item.snapshot ? '<div style="font-size:11.5px;color:var(--ink-3);padding:5px 8px;border-radius:6px;background:var(--vellum-2);"><b>变量状态快照（零幻觉）：</b>' + esc(item.snapshot) + '</div>' : '') +
          '</div>' +
        '</details>'
      );
    }

    var allCards = []
      .concat(lv.epochs.map(function (x) { return renderItemCard(x, "纪元"); }))
      .concat(lv.chapters.map(function (x) { return renderItemCard(x, "编年章"); }))
      .concat(lv.vols.slice().reverse().map(function (x) { return renderItemCard(x, "编年卷"); }));

    host.innerHTML =
      '<div class="card">' +
        '<div class="card-head"><span class="card-title">自动结构化摘要上下文</span><span class="tag">' + esc(apiTag) + '</span></div>' +
        '<p style="font-size:12px;color:var(--ink-2);line-height:1.6;margin-bottom:10px;">将早期剧情自动压缩为严格 JSON 编年史（时间线 / 人物变化 / 未了伏笔 / 变量快照），以缓存友好前缀注入下轮上下文；原文永不删除，并同步入库 L3 长期记忆。</p>' +
        '<div class="grid-3" style="margin-bottom:11px;">' +
          '<div style="padding:8px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);text-align:center;"><div style="font-family:var(--serif);font-size:17px;font-weight:700;color:var(--wax);">' + stats.vols + ' / ' + stats.chapters + ' / ' + stats.epochs + '</div><div style="font-size:11px;color:var(--ink-3);">卷 / 章 / 纪元</div></div>' +
          '<div style="padding:8px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);text-align:center;"><div style="font-family:var(--serif);font-size:17px;font-weight:700;color:var(--ink-0);">' + stats.coveredCount + ' 楼</div><div style="font-size:11px;color:var(--ink-3);">已压缩覆盖</div></div>' +
          '<div style="padding:8px;border-radius:8px;background:var(--vellum-0);border:1px solid var(--line);text-align:center;"><div style="font-family:var(--serif);font-size:17px;font-weight:700;color:var(--bronze);">' + dec.pendingTurns + ' / ' + everyTurns + '</div><div style="font-size:11px;color:var(--ink-3);">待压回合 / 阈值</div></div>' +
        '</div>' +
        '<form id="sum-cfg-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">' +
          '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;color:var(--ink-0);cursor:pointer;">' +
            '<input type="checkbox" name="autoComp"' + (compEnabled ? " checked" : "") + ' />' +
            '<span>启用自动结构化摘要（随回合数自动压缩旧上下文并注入）</span>' +
          '</label>' +
          '<div class="grid-2">' +
            '<div class="field"><label>每积累多少回合自动压 1 卷</label><input type="number" name="everyTurns" min="4" max="60" value="' + everyTurns + '" /></div>' +
            '<div class="field"><label>始终保留最近多少回合原文</label><input type="number" name="keepTurns" min="2" max="20" value="' + keepTurns + '" /></div>' +
          '</div>' +
        '</form>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;">' +
          '<button class="btn btn-wax" id="btn-run-comp-now" type="button" ' + (summaryBusy ? "disabled" : "") + '>' + (summaryBusy ? "✦ 正在提炼结构化摘要…" : "✦ 立即提炼结构化摘要") + '</button>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="btn btn-sm" id="btn-open-sec-api" type="button">配置副 API</button>' +
            (allCards.length ? '<button class="btn btn-sm" id="btn-reset-comp" type="button" style="color:var(--wax);">清空重来</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      (allCards.length ? allCards.join("") : '<div class="empty-box">尚无编年史摘要卷。<br>开启自动摘要后达到设定回合会自动生成，或点击上方「✦ 立即提炼结构化摘要」。</div>');

    var cfgForm = host.querySelector("#sum-cfg-form");
    if (cfgForm) {
      cfgForm.addEventListener("change", async function () {
        var fd = new FormData(cfgForm);
        var nextAg = Object.assign({}, settings.agent || {}, {
          compaction: fd.get("autoComp") ? "on" : "off",
          compactionEveryTurns: Math.max(4, Number(fd.get("everyTurns")) || 20),
          compactionKeepTurns: Math.max(2, Number(fd.get("keepTurns")) || 8)
        });
        await store.updateSettings({ agent: nextAg });
        toast("摘要策略已保存", "自动结构化摘要配置已生效。", "success");
        renderStructuredSummary(host);
      });
    }

    var runBtn = host.querySelector("#btn-run-comp-now");
    if (runBtn) {
      runBtn.addEventListener("click", async function () {
        if (summaryBusy) return;
        summaryBusy = true;
        renderStructuredSummary(host);
        try {
          var res = await store.runCompactionNow(2);
          if (res && res.ok) toast("结构化摘要已生成", "编年卷 " + res.volume.index + " 已写盘并自动注入下轮上下文。", "success");
          else toast("暂未生成摘要", (res && res.reason) || "请确认已配置模型接口且有足够未压缩回合。", "info");
        } catch (err) {
          toast("摘要生成失败", String((err && err.message) || err), "danger");
        } finally {
          summaryBusy = false;
          renderStructuredSummary(host);
        }
      });
    }

    var secBtn = host.querySelector("#btn-open-sec-api");
    if (secBtn) secBtn.addEventListener("click", function () { openSettingsModal("api"); });

    var resetBtn = host.querySelector("#btn-reset-comp");
    if (resetBtn) {
      resetBtn.addEventListener("click", async function () {
        if (!await store.resetCompaction()) return;
        toast("已清空摘要卷", "所有原始对话楼层均完整保留，可随时重新提炼。", "info");
        renderStructuredSummary(host);
      });
    }
  }

  /* ---------------- 世界地图 & 3.9 完整可展开大陆图鉴志 ---------------- */
  var CODEX_CATS = ["种族", "势力", "组织", "神明", "迷宫", "秘境", "体系", "魔物BOSS", "英灵"];

  function cleanLoreText(raw) {
    return String(raw || "")
      .replace(/<%[\s\S]*?%>/g, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function extractIntro(cleanText, fallback) {
    if (fallback && String(fallback).trim()) return String(fallback).trim();
    var lines = String(cleanText || "").split(/\n+/).map(function (l) { return l.trim(); })
      .filter(function (l) { return l && !/^#{1,6}\s/.test(l) && !/^[-*=>|]/.test(l) && !/^【[^】]+】$/.test(l); });
    var first = (lines[0] || cleanText || "").replace(/\*\*|__|`/g, "").trim();
    return first.length > 78 ? (first.slice(0, 78) + "…") : (first || "点击展开阅读 3.9 原典完整详录。");
  }

  function formatLoreHtml(raw) {
    var txt = cleanLoreText(raw);
    if (!txt) return '<p style="color:var(--ink-3);">（暂无正文记录）</p>';
    return txt.split(/\n{2,}/).map(function (block) {
      var b = block.trim();
      if (!b) return "";
      var h = b.match(/^(#{1,4})\s+(.+)$/);
      if (h) {
        return '<h4 style="font-family:var(--serif);font-size:14.5px;color:var(--wax);margin:14px 0 6px;padding-bottom:3px;border-bottom:1px dashed var(--line);">' + esc(h[2]) + '</h4>';
      }
      var lines = b.split(/\n/);
      var allList = lines.length > 1 && lines.every(function (l) { return /^[-*•·]\s+/.test(l.trim()); });
      if (allList) {
        return '<ul style="margin:6px 0 10px 18px;line-height:1.8;color:var(--ink-1);">' +
          lines.map(function (l) {
            var item = esc(l.trim().replace(/^[-*•·]\s+/, "")).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
            return "<li>" + item + "</li>";
          }).join("") +
        "</ul>";
      }
      var html = esc(b)
        .replace(/\*\*([^*]+)\*\*/g, '<b style="color:var(--ink-0);">$1</b>')
        .replace(/\n/g, "<br>");
      return '<p style="font-family:var(--serif);font-size:14px;line-height:1.9;color:var(--ink-1);margin:0 0 10px;text-align:justify;">' + html + "</p>";
    }).join("");
  }

  /** 优先使用经古典编年史文风润色后的 window.ISERIA_CODEX；严禁照搬后台跑团规则原文 */
  function buildCodexCatalog() {
    var lore = window.ISERIA_CODEX || {};
    var catalog = {};
    CODEX_CATS.forEach(function (cat) {
      var src = Array.isArray(lore[cat]) ? lore[cat] : [];
      catalog[cat] = src.map(function (item) {
        var secs = Array.isArray(item.sections) ? item.sections : [];
        var fullText = secs.map(function (s) {
          return (s.title ? ("#### " + s.title + "\n\n") : "") + String(s.body || "");
        }).join("\n\n");
        var totalLen = secs.reduce(function (acc, s) { return acc + String(s.body || "").length; }, 0);
        return {
          cat: cat,
          name: item.name,
          tag: item.tag || "",
          intro: item.intro || "",
          sections: secs,
          content: fullText,
          charCount: totalLen
        };
      });
    });
    return catalog;
  }

  function renderAtlas(host) {
    var M = window.ISERIA_MAP || {};
    var worldList = M.WORLD || [];
    var regions = M.REGIONS || {};
    var types = M.TYPE || {};

    var headHtml =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:11px;flex-wrap:wrap;">' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap">' +
          '<button class="btn btn-sm ' + (shellState.atlasTab === "map" ? "btn-wax" : "") + '" data-atab="map" type="button">✦ 世界地图</button>' +
          '<button class="btn btn-sm ' + (shellState.atlasTab === "codex" ? "btn-wax" : "") + '" data-atab="codex" type="button">◈ 大陆图鉴志</button>' +
          '<button type="button" class="btn btn-sm ' + (shellState.atlasTab === "journal" ? "btn-wax" : "") + '" data-atab="journal">✦ 旅者手卷</button>' +
        '</div>' +
        (shellState.atlasTab === "map"
          ? (shellState.atlasRegion !== "world"
              ? '<button class="btn btn-sm" id="atlas-back-world" type="button">← 返回世界地图</button>'
              : '<span class="tag">点击势力可钻取局部地图</span>')
          : (shellState.atlasTab==="journal" ? '<span class="tag">旅者手卷 · 典籍与存档</span>' : shellState.codexSelected
              ? '<button class="btn btn-sm" id="codex-back-list" type="button">← 返回图鉴目录</button>'
              : '<span class="tag">学者编年手记 · 点击词条阅览详录</span>')) +
      '</div>';

    if (shellState.atlasTab === "journal") {
      host.innerHTML = headHtml + '<section id="ij"></section>';
      window.IseriaJournal.mount(host,function(id){
        shellState.atlasRegion=id;shellState.atlasTab="map";shellState.atlasSelectedPt=null;renderAtlas(host);
      });
    } else if (shellState.atlasTab === "map") {
      var isWorld = shellState.atlasRegion === "world";
      var curReg = !isWorld ? regions[shellState.atlasRegion] : null;
      var curWorldMeta = !isWorld ? worldList.filter(function (w) { return w.id === shellState.atlasRegion; })[0] : null;

      /* 2nd-level interactive location/building map */
      if (!isWorld && shellState.atlasLocalPt && window.ISERIA_LOCAL_MAP) {
        host.innerHTML = headHtml + '<div id="atlas-local-slot"></div>';
        var backTop = host.querySelector("#atlas-back-world");
        if (backTop) backTop.addEventListener("click", function () {
          shellState.atlasRegion = "world";
          shellState.atlasSelectedPt = null;
          shellState.atlasLocalPt = null;
          renderAtlas(host);
        });
        window.ISERIA_LOCAL_MAP.render(host.querySelector("#atlas-local-slot"), shellState.atlasRegion, shellState.atlasLocalPt, {
          onBack: function (level) {
            if (level === "world") {
              shellState.atlasRegion = "world";
              shellState.atlasSelectedPt = null;
            }
            shellState.atlasLocalPt = null;
            renderAtlas(host);
          },
          onSelectPoint: function (nextPt) {
            shellState.atlasSelectedPt = nextPt;
            shellState.atlasLocalPt = nextPt;
            renderAtlas(host);
          }
        });
        host.querySelectorAll("[data-atab]").forEach(function (b) {
          b.addEventListener("click", function () {
            shellState.atlasTab = b.getAttribute("data-atab");
            shellState.codexSelected = null;
            renderAtlas(host);
          });
        });
        return;
      }

      var imgSrc = isWorld ? "assets/maps/world.webp" : ("assets/maps/" + shellState.atlasRegion + ".webp");

      var pinsHtml = "";
      if (isWorld) {
        // Label positions only. Region polygons retain their original coordinates.
        const anchors = {niflheim:[55,10],dornheim:[48,24],urgat:[26,39],aether:[54,39],
          silvantir:[78,33],empire:[34,56],albion:[63,55],kallantia:[43,77],
          nereitin:[75,69],morgana:[85,86],ulkan:[10,60]};
        pinsHtml = worldList.map(function (w) {
          const pos=anchors[w.id]||w.label;
          return '<button class="map-pin" title="' + esc(w.name) + '" aria-label="' + esc(w.name) + '" data-reg="' + esc(w.id) + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%;" type="button">' + '<img class="atlas-pin-flag" alt="" src="assets/banners/' + esc(w.id) + '.webp?v=52"><span>' + esc(w.name) + '</span></button>';
        }).join("");
      } else if (curReg && Array.isArray(curReg.pts)) {
        pinsHtml = curReg.pts.map(function (p, i) {
          var active = shellState.atlasSelectedPt && shellState.atlasSelectedPt.n === p.n;
          var badges = (window.ISERIA_ROSTER && window.ISERIA_ROSTER.pinBadgesHtml)
            ? window.ISERIA_ROSTER.pinBadgesHtml(shellState.atlasRegion, p.n)
            : "";
          return '<button class="map-pin' + (active ? " is-active" : "") + '" data-pti="' + i + '" style="left:' + p.x + '%;top:' + p.y + '%;" type="button">' + esc([p.n,window.ST.siteStatus(getStore()?.activeChat()?.variables,p.n)].filter(Boolean).join(' · ')) + badges + '</button>';
        }).join("");
      }

      var detailHtml = "";
      if (isWorld) {
        detailHtml =
          '<div class="grid-2">' +
            worldList.map(function (w) {
              return '<button class="card atlas-country" data-reg="' + esc(w.id) + '" type="button" style="text-align:left;margin:0;cursor:pointer;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
                  '<strong style="font-family:var(--serif);font-size:14px;">' + '<img class="atlas-card-flag" alt="" src="assets/banners/' + esc(w.id) + '.webp?v=52"><span>' + esc(w.name) + '</span></strong>' +
                  '<span class="tag">' + esc(w.cap) + '</span>' +
                '</div>' +
                '<div style="font-size:11.5px;color:var(--wax);margin-bottom:3px;">' + esc(w.sub) + '</div>' +
                '<div style="font-size:12px;color:var(--ink-2);line-height:1.5;">' + esc(w.desc) + '</div>' +
              '</button>';
            }).join("") +
          '</div>';
      } else {
        var pt = shellState.atlasSelectedPt || (curReg && curReg.pts && curReg.pts[0]) || null;
        detailHtml =
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">' + esc((curWorldMeta && curWorldMeta.name) || shellState.atlasRegion) + (pt ? (" · " + esc(pt.n)) : "") + '</span>' +
              (pt && types[pt.t] ? '<span class="tag is-wax">' + esc(types[pt.t].name) + '</span>' : '') +
            '</div>' +
            '<p style="font-family:var(--serif);font-size:13.5px;color:var(--ink-1);line-height:1.8;">' +
              esc((pt && pt.d) || (curWorldMeta && curWorldMeta.desc) || "点击地图上的地标名牌查看风貌。") +
            '</p>' +
            (pt ? (
              '<div class="atlas-enter-local">' +
                '<button class="btn btn-sm btn-wax" id="atlas-enter-local" type="button">✦ 进入「' + esc(pt.n) + '」建筑平面图</button>' +
                '<span class="tag">含建筑标注与建筑内人物 · 双击地标也可进入</span>' +
              '</div>'
            ) : '') +
          '</div>';
      }

      var trackerHtml = (window.ISERIA_ROSTER && window.ISERIA_ROSTER.renderPartyTrackerHtml)
        ? window.ISERIA_ROSTER.renderPartyTrackerHtml()
        : "";

      host.innerHTML = headHtml +
        trackerHtml +
        '<div class="map-stage"><img src="' + esc(imgSrc) + '" alt="伊瑟利亚世界地图" />' + pinsHtml + '</div>' +
        detailHtml;

      if (window.ISERIA_ROSTER && window.ISERIA_ROSTER.bindPartyTracker) {
        window.ISERIA_ROSTER.bindPartyTracker(host, function (regId, cityName) {
          var reg = regions[regId];
          var targetPt = reg && Array.isArray(reg.pts) ? reg.pts.find(function (x) { return x.n === cityName; }) : null;
          if (!targetPt) return;
          shellState.atlasRegion = regId;
          shellState.atlasSelectedPt = targetPt;
          shellState.atlasLocalPt = targetPt;
          renderAtlas(host);
        });
      }

      host.querySelectorAll("[data-reg]").forEach(function (b) {
        b.addEventListener("click", function () {
          shellState.atlasRegion = b.getAttribute("data-reg");
          shellState.atlasSelectedPt = null;
          shellState.atlasLocalPt = null;
          renderAtlas(host);
        });
      });
      var backBtn = host.querySelector("#atlas-back-world");
      if (backBtn) backBtn.addEventListener("click", function () {
        shellState.atlasRegion = "world";
        shellState.atlasSelectedPt = null;
        shellState.atlasLocalPt = null;
        renderAtlas(host);
      });
      var enterLocalBtn = host.querySelector("#atlas-enter-local");
      if (enterLocalBtn) enterLocalBtn.addEventListener("click", function () {
        var curPt = shellState.atlasSelectedPt || (curReg && curReg.pts && curReg.pts[0]) || null;
        if (curPt) {
          shellState.atlasLocalPt = curPt;
          renderAtlas(host);
        }
      });
      host.querySelectorAll("[data-pti]").forEach(function (b) {
        b.addEventListener("click", function () {
          var idx = Number(b.getAttribute("data-pti"));
          if (curReg && curReg.pts && curReg.pts[idx]) {
            shellState.atlasSelectedPt = curReg.pts[idx];
            renderAtlas(host);
          }
        });
        b.addEventListener("dblclick", function () {
          var idx = Number(b.getAttribute("data-pti"));
          if (curReg && curReg.pts && curReg.pts[idx]) {
            shellState.atlasSelectedPt = curReg.pts[idx];
            shellState.atlasLocalPt = curReg.pts[idx];
            renderAtlas(host);
          }
        });
      });
    } else {
      var catalog = buildCodexCatalog();
      var cats = CODEX_CATS.filter(function (c) { return (catalog[c] || []).length > 0; });
      if (!catalog[shellState.codexCat] || !catalog[shellState.codexCat].length) shellState.codexCat = cats[0] || "种族";

      // 详情视图：点开卡片后展示经叙事润色后的典籍详录 + 神明圣像/种族立绘/栖息地画廊
      if (shellState.codexSelected) {
        var sel = shellState.codexSelected;
        var secs = sel.sections || [];
        var visDetail = window.ISERIA_VISUALS ? window.ISERIA_VISUALS.resolveCodexVisual(sel.cat, sel.name) : {};
        var galleryHtml = "";
        if (sel.cat === "神明" && visDetail.gallery && visDetail.gallery.length) {
          galleryHtml =
            '<div style="font-family:var(--serif);font-size:13px;font-weight:700;color:var(--wax);margin-bottom:8px;">✦ 殿堂神像与鎏金圣徽</div>' +
            '<div class="codex-gallery-strip">' +
              visDetail.gallery.map(function (g) {
                return '<div class="codex-gal-item">' +
                  '<div class="gal-img-wrap" style="height:176px;">' +
                    '<img class="gal-art" src="' + esc(g.portrait) + '" alt="' + esc(g.name) + '" />' +
                    '<img class="gal-crest" src="' + esc(g.crest) + '" alt="" />' +
                  '</div>' +
                  '<div class="gal-cap">' + esc(g.name) + '</div>' +
                '</div>';
              }).join("") +
            '</div>';
        } else if (sel.cat === "魔物BOSS" && visDetail.fullPortrait) {
          galleryHtml =
            '<div style="font-family:var(--serif);font-size:13px;font-weight:700;color:var(--wax);margin-bottom:8px;">✦ 灾兽原典观测立绘</div>' +
            '<div style="display:grid;grid-template-columns:minmax(220px,1.2fr) 1fr;gap:10px;margin-bottom:16px;">' +
              '<div style="border-radius:10px;overflow:hidden;border:2px solid var(--bronze);background:#1b140e;position:relative;">' +
                '<img src="' + esc(visDetail.fullPortrait) + '" alt="' + esc(sel.name) + '" style="width:100%;max-height:290px;object-fit:contain;display:block;margin:0 auto;" />' +
              '</div>' +
              (visDetail.sceneThumb ? '<div style="border-radius:10px;overflow:hidden;border:1px solid var(--line-strong);background:#1b140e;display:flex;flex-direction:column;"><img src="' + esc(visDetail.sceneThumb) + '" alt="出没地域" style="width:100%;flex:1;object-fit:cover;" /><div style="padding:6px 10px;font-size:11.5px;font-weight:700;color:var(--ink-0);background:var(--vellum-2);text-align:center;">出没地域风貌</div></div>' : '') +
            '</div>';
        } else if (sel.cat === "迷宫" && visDetail.guardians && visDetail.guardians.length) {
          galleryHtml =
            '<div style="font-family:var(--serif);font-size:13px;font-weight:700;color:var(--wax);margin-bottom:8px;">✦ 迷宫深层镇守异兽档案</div>' +
            '<div class="codex-gallery-strip">' +
              visDetail.guardians.map(function (gu) {
                return '<div class="codex-gal-item">' +
                  '<div class="gal-img-wrap" style="height:152px;"><img class="gal-art" src="' + esc(gu.img) + '" alt="' + esc(gu.label) + '" /></div>' +
                  '<div class="gal-cap">' + esc(gu.label) + '</div>' +
                '</div>';
              }).join("") +
            '</div>';
        } else if (sel.cat === "种族") {
          var raceCards = [];
          if (visDetail.extraPortraits && visDetail.extraPortraits.length) {
            visDetail.extraPortraits.forEach(function (ep) {
              raceCards.push('<div class="codex-gal-item"><div class="gal-img-wrap"><img class="gal-art" src="' + esc(ep.portrait) + '" alt="' + esc(ep.label) + '" /></div><div class="gal-cap">' + esc(ep.label) + '</div></div>');
            });
          } else if (visDetail.banner) {
            raceCards.push('<div class="codex-gal-item"><div class="gal-img-wrap"><img class="gal-art" src="' + esc(visDetail.banner) + '" alt="' + esc(sel.name) + '" />' + (visDetail.badge ? '<img class="gal-crest" src="' + esc(visDetail.badge) + '" alt="" />' : '') + '</div><div class="gal-cap">族群形象</div></div>');
          }
          if (visDetail.habitat) {
            raceCards.push('<div class="codex-gal-item"><div class="gal-img-wrap"><img class="gal-art" src="' + esc(visDetail.habitat) + '" alt="栖息地" /></div><div class="gal-cap">族群栖息风貌</div></div>');
          }
          if (raceCards.length) {
            galleryHtml =
              '<div style="font-family:var(--serif);font-size:13px;font-weight:700;color:var(--wax);margin-bottom:8px;">✦ 族群造像与栖息风貌</div>' +
              '<div class="codex-gallery-strip">' + raceCards.join("") + '</div>';
          }
        } else if (sel.cat === "势力" && visDetail.mapThumb && visDetail.mapThumb !== visDetail.banner) {
          galleryHtml =
            '<div style="margin-bottom:14px;border-radius:9px;overflow:hidden;border:1px solid var(--line-strong);">' +
              '<img src="' + esc(visDetail.mapThumb) + '" alt="' + esc(sel.name) + ' 舆图" style="width:100%;max-height:200px;object-fit:cover;" />' +
            '</div>';
        }
        host.innerHTML = headHtml +
          '<article class="card" style="padding:0;overflow:hidden;">' +
            (visDetail.banner
              ? '<div style="position:relative;height:186px;overflow:hidden;border-bottom:1.5px solid var(--line-strong);background:#231912;">' +
                  '<img src="' + esc(visDetail.banner) + '" alt="' + esc(sel.name) + '" style="width:100%;height:100%;object-fit:cover;object-position:center ' + ((sel.cat === "神明" || sel.cat === "种族" || sel.cat === "英灵" || sel.cat === "魔物BOSS") ? "22%" : "50%") + ';filter:sepia(0.06) contrast(1.03);" />' +
                  '<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(25,18,12,0.06), rgba(25,18,12,0.74));"></div>' +
                  '<div style="position:absolute;left:18px;right:18px;bottom:12px;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;">' +
                    '<div style="display:flex;align-items:center;gap:10px;">' +
                      (visDetail.avatar && sel.cat !== "神明" ? '<img src="' + esc(visDetail.avatar) + '" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #fbf6ea;box-shadow:0 3px 10px rgba(0,0,0,0.4);" />' : (visDetail.badge ? '<img src="' + esc(visDetail.badge) + '" style="width:40px;height:40px;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.7));" />' : '')) +
                      '<div>' +
                        '<div style="display:flex;gap:5px;margin-bottom:3px;"><span class="tag is-wax" style="background:#962920;color:#fff;">' + esc(sel.cat) + '</span>' + (sel.tag ? '<span class="tag" style="background:rgba(251,246,234,0.9);color:var(--ink-0);">' + esc(sel.tag) + '</span>' : '') + '</div>' +
                        '<h3 style="font-family:var(--serif);font-size:20px;color:#fbf6ea;text-shadow:0 2px 6px rgba(0,0,0,0.65);margin:0;">' + esc(sel.name) + '</h3>' +
                      '</div>' +
                    '</div>' +
                    '<span class="tag" style="background:rgba(251,246,234,0.92);">手记 · ' + esc(sel.charCount || 0) + ' 字</span>' +
                  '</div>' +
                '</div>'
              : '') +
            '<div style="padding:18px 22px;">' +
              (!visDetail.banner ? ('<div class="card-head" style="margin-bottom:14px;"><div><span class="tag is-wax">' + esc(sel.cat) + '</span> ' + (sel.tag ? '<span class="tag">' + esc(sel.tag) + '</span> ' : '') + '<h3 style="font-family:var(--serif);font-size:19px;color:var(--ink-0);margin-top:7px;">' + esc(sel.name) + '</h3></div><span class="tag">手记 · ' + esc(sel.charCount || 0) + ' 字</span></div>') : '') +
              galleryHtml +
              '<blockquote style="margin:0 0 14px;padding:10px 14px;border-left:3px solid var(--bronze);background:var(--vellum-0);font-family:var(--serif);font-size:14px;line-height:1.8;color:var(--ink-1);border-radius:0 7px 7px 0;">' +
                esc(sel.intro) +
              '</blockquote>' +
              '<div class="codex-detail-body">' +
                secs.map(function (sec) {
                  return (sec.title
                    ? '<h4 style="font-family:var(--serif);font-size:15px;color:var(--wax);margin:14px 0 7px;padding-bottom:4px;border-bottom:1px dashed var(--line);">✦ ' + esc(sec.title) + '</h4>'
                    : '') +
                    formatLoreHtml(sec.body);
                }).join("") +
              '</div>' +
            '</div>' +
          '</article>';

        var backListBtn = host.querySelector("#codex-back-list");
        if (backListBtn) backListBtn.addEventListener("click", function () {
          shellState.codexSelected = null;
          renderAtlas(host);
        });
      } else {
        // 目录视图：分类切换 + 搜索 + 典籍导语卡片（点击进入详录）
        var kw = shellState.codexQuery.trim().toLowerCase();
        var entries = kw
          ? cats.reduce(function (acc, c) {
              return acc.concat((catalog[c] || []).filter(function (it) {
                return (it.name + " " + it.tag + " " + it.intro + " " + it.content).toLowerCase().indexOf(kw) >= 0;
              }));
            }, [])
          : (catalog[shellState.codexCat] || []);

        host.innerHTML = headHtml +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
              cats.map(function (c) {
                return '<button class="btn btn-sm ' + (!kw && c === shellState.codexCat ? "btn-wax" : "") + '" data-ccat="' + esc(c) + '" type="button">' + esc(c) + ' (' + (catalog[c] || []).length + ')</button>';
              }).join("") +
            '</div>' +
            '<input id="codex-search-inp" value="' + esc(shellState.codexQuery) + '" placeholder="检索大陆风物或词条…" style="padding:5px 10px;border:1px solid var(--line-strong);border-radius:7px;background:#fffdf8;font-size:12px;min-width:170px;" />' +
          '</div>' +
          (!entries.length
            ? '<div class="empty-box">未找到匹配的典籍词条。</div>'
            : '<div class="grid-2">' +
                entries.map(function (it, idx) {
                  var cv = window.ISERIA_VISUALS ? window.ISERIA_VISUALS.resolveCodexVisual(it.cat, it.name) : {};
                  var isPortraitCat = (it.cat === "神明" || it.cat === "种族" || it.cat === "英灵" || it.cat === "魔物BOSS");
                  var cardH = isPortraitCat ? "162px" : "96px";
                  var objPos = isPortraitCat ? "center 20%" : "center 50%";
                  var multiGods = (it.cat === "神明" && cv.gallery && cv.gallery.length > 1) ? cv.gallery.slice(0, 3) : null;
                  var heroVisualHtml = "";
                  if (multiGods) {
                    heroVisualHtml =
                      '<div style="position:relative;height:' + cardH + ';width:100%;overflow:hidden;border-bottom:1px solid var(--line);background:#231912;display:grid;grid-template-columns:repeat(' + multiGods.length + ', 1fr);gap:1px;">' +
                        multiGods.map(function (mg) {
                          return '<div style="position:relative;height:100%;overflow:hidden;">' +
                            '<img src="' + esc(mg.portrait) + '" alt="' + esc(mg.name) + '" style="width:100%;height:100%;object-fit:cover;object-position:center 20%;" />' +
                            '<img src="' + esc(mg.crest) + '" alt="" style="position:absolute;left:5px;bottom:5px;width:22px;height:22px;object-fit:contain;filter:drop-shadow(0 1px 4px rgba(0,0,0,0.75));" />' +
                          '</div>';
                        }).join("") +
                        '<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(25,18,12,0.03) 40%, rgba(25,18,12,0.62) 100%);pointer-events:none;"></div>' +
                        '<span class="tag" style="position:absolute;right:8px;bottom:8px;background:rgba(251,246,234,0.94);color:var(--ink-0);">' + esc(it.tag || it.cat) + '</span>' +
                      '</div>';
                  } else if (cv.banner) {
                    heroVisualHtml =
                      '<div style="position:relative;height:' + cardH + ';width:100%;overflow:hidden;border-bottom:1px solid var(--line);background:#231912;">' +
                        '<img src="' + esc(cv.banner) + '" alt="' + esc(it.name) + '" style="width:100%;height:100%;object-fit:cover;object-position:' + objPos + ';filter:sepia(0.05);" />' +
                        '<div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(25,18,12,0.04) 35%, rgba(25,18,12,0.65) 100%);"></div>' +
                        (cv.avatar && it.cat !== "神明" ? '<img src="' + esc(cv.avatar) + '" style="position:absolute;left:10px;bottom:8px;width:36px;height:36px;border-radius:50%;object-fit:cover;border:1.5px solid #fbf6ea;" />' : (cv.badge ? '<img src="' + esc(cv.badge) + '" style="position:absolute;left:10px;bottom:8px;width:28px;height:28px;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.75));" />' : '')) +
                        '<span class="tag" style="position:absolute;right:8px;bottom:8px;background:rgba(251,246,234,0.94);color:var(--ink-0);">' + esc(it.tag || it.cat) + '</span>' +
                      '</div>';
                  }
                  return '<button class="card" data-codex-i="' + idx + '" type="button" style="text-align:left;margin:0;padding:0;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;transition:all 0.14s;">' +
                    heroVisualHtml +
                    '<div style="padding:10px 13px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:8px;width:100%;">' +
                      '<div>' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                          '<strong style="font-family:var(--serif);font-size:14.5px;color:var(--ink-0);">' + esc(it.name) + '</strong>' +
                          (!cv.banner ? '<span class="tag">' + esc(it.tag || it.cat) + '</span>' : '') +
                        '</div>' +
                        '<p style="font-family:var(--serif);font-size:12.5px;color:var(--ink-2);line-height:1.62;">' + esc(it.intro) + '</p>' +
                      '</div>' +
                      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--ink-3);padding-top:6px;border-top:1px dashed var(--line);">' +
                        '<span>手记详录 · ' + esc(it.charCount) + ' 字</span>' +
                        '<span style="color:var(--wax);font-weight:600;">展卷细读 →</span>' +
                      '</div>' +
                    '</div>' +
                  '</button>';
                }).join("") +
              '</div>');

        var sInp = host.querySelector("#codex-search-inp");
        if (sInp) sInp.addEventListener("input", function () { shellState.codexQuery = sInp.value; renderAtlas(host); });

        host.querySelectorAll("[data-ccat]").forEach(function (b) {
          b.addEventListener("click", function () {
            shellState.codexQuery = "";
            shellState.codexCat = b.getAttribute("data-ccat");
            renderAtlas(host);
          });
        });

        host.querySelectorAll("[data-codex-i]").forEach(function (b) {
          b.addEventListener("click", function () {
            var it = entries[Number(b.getAttribute("data-codex-i"))];
            if (it) {
              shellState.codexSelected = it;
              renderAtlas(host);
            }
          });
        });
      }
    }

    host.querySelectorAll("[data-atab]").forEach(function (b) {
      b.addEventListener("click", function () {
        shellState.atlasTab = b.getAttribute("data-atab");
        shellState.codexSelected = null;
        renderAtlas(host);
      });
    });
  }

  /* ---------------- 设置模态窗（接口 / 预设 / 世界书 / 存档） ---------------- */
  function openSettingsModal(initialTab) {
    if (initialTab) shellState.settingsTab = initialTab;
    var m = openModal("设置与典籍配置", '<div id="settings-host"></div>');
    if (m) renderSettingsContent(m.body.querySelector("#settings-host"));
  }

  function attachModelList(form, secondary) {
    const fields = form.elements;
    const model = secondary ? fields.secModel : fields.model;
    const url = secondary ? fields.secBaseUrl : fields.baseUrl;
    const key = secondary ? fields.secApiKey : fields.apiKey;
    const box = document.createElement("div");
    box.style.cssText = "display:grid;gap:6px;min-width:0;margin-top:5px";
    box.innerHTML =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<button class="btn btn-sm" type="button" data-act="fetch">拉取模型</button>' +
        '<button class="btn btn-sm" type="button" data-act="test">测试连通</button>' +
      '</div>' +
      '<small role="status" aria-live="polite" style="line-height:1.45;"></small>' +
      '<div hidden><input type="search" placeholder="搜索模型名称" style="width:100%">' +
      '<select size="5" aria-label="可用模型" style="display:block;width:100%;height:auto;margin-top:5px"></select></div>';
    model.after(box);
    const btnRow = box.children[0];
    const button = btnRow.querySelector('[data-act="fetch"]');
    const testBtn = btnRow.querySelector('[data-act="test"]');
    const status = box.children[1];
    const panel = box.children[2];
    const [filter,list] = panel.children;
    let request, models = [];
    function resolveTarget() {
      const raw = url.value.trim() || fields.baseUrl.value.trim();
      const shared = raw.replace(/\/+$/,"") === fields.baseUrl.value.trim().replace(/\/+$/,"");
      const provider = shared ? fields.provider.value : "openai";
      const secret = key.value.trim() || (shared ? fields.apiKey.value.trim() : "");
      return { provider, raw, secret };
    }
    function parseBaseUrl(raw) {
      const endpoint = new URL(raw);
      if(!/^https?:$/.test(endpoint.protocol)||endpoint.username||endpoint.password||endpoint.search||endpoint.hash) throw Error("bad_url");
      return endpoint;
    }
    function reset() {
      request?.abort();
      request = null;
      panel.hidden = true;
      status.style.color = "";
      status.textContent = filter.value = "";
      button.disabled = false;
      button.textContent = "拉取模型";
      testBtn.disabled = false;
      testBtn.textContent = "测试连通";
    }
    for (const el of [url,key,secondary ? fields.baseUrl : fields.provider]) el.addEventListener("input",reset);
    filter.onkeydown = e => { if(e.key==="Enter") e.preventDefault(); };
    filter.oninput = () => {
      const q = filter.value.trim().toLowerCase();
      const matches = models.filter(id=>id.toLowerCase().includes(q));
      list.replaceChildren(...matches.map(id=>new Option(id,id)));
      list.selectedIndex = matches.indexOf(model.value);
      status.style.color = "";
      status.textContent = matches.length ? "找到 "+matches.length+" 个模型 · 点选填入" : "没有匹配项";
    };
    list.onchange = () => {
      if(!list.value)return;
      model.value = list.value;
      model.dispatchEvent(new Event("input",{bubbles:true}));
      panel.hidden = true;
      status.style.color = "";
      status.textContent = "已填入，保存配置后生效";
      button.textContent = "重新拉取";
    };
    button.onclick = async () => {
      reset();
      const { provider, raw, secret } = resolveTarget();
      let endpoint;
      try {
        endpoint = parseBaseUrl(raw);
      } catch {
        status.style.color = "var(--wax)";
        status.textContent = "请填写完整的 Base URL，例如 https://example.com/v1";
        return;
      }
      let basePath = endpoint.pathname.replace(/\/+$/,"").replace(/\/(chat\/completions|messages|models)$/,"");
      const candidatePaths = [];
      if(!basePath) {
        if(provider==="gemini") candidatePaths.push("/v1beta/models");
        else if(provider==="anthropic") candidatePaths.push("/v1/models");
        else candidatePaths.push("/v1/models", "/models");
      } else {
        candidatePaths.push(basePath + "/models");
        if(provider==="openai" && !/\/v\d+$/i.test(basePath)) candidatePaths.push(basePath + "/v1/models");
      }
      const headers = {Accept:"application/json"};
      if(provider==="anthropic"){
        headers["anthropic-version"]="2023-06-01";
        headers["anthropic-dangerous-direct-browser-access"]="true";
        if(secret)headers["x-api-key"]=secret;
      }else if(provider==="gemini"){
        if(secret)headers["x-goog-api-key"]=secret;
      }else if(secret)headers.Authorization="Bearer "+secret;
      const ctrl = request = new AbortController();
      const timer = setTimeout(()=>ctrl.abort(),15000);
      button.disabled=true;
      button.textContent="正在拉取…";
      try {
        const ids = new Set();
        let lastErr = null;
        for (let ci = 0; ci < candidatePaths.length; ci++) {
          const ep = new URL(endpoint.href);
          ep.pathname = candidatePaths[ci];
          ep.search = "";
          let more;
          try {
            do {
              const res = await fetch(ep,{headers,signal:ctrl.signal,redirect:"follow",credentials:"omit",cache:"no-store"});
              if(!res.ok)throw Error(String(res.status));
              const json = await res.json();
              const rows = Array.isArray(json)?json:json.data||json.models;
              if(!Array.isArray(rows))throw Error("format");
              const before = ids.size;
              for(const row of rows){
                if(provider==="gemini" && Array.isArray(row?.supportedGenerationMethods)&&!row.supportedGenerationMethods.includes("generateContent"))continue;
                let id = typeof row==="string"?row:row?.id||row?.name;
                if(typeof id!=="string"||!id.trim())continue;
                ids.add(provider==="gemini"?id.replace(/^models\//,""):id.trim());
              }
              more = provider==="gemini"?json.nextPageToken:provider==="anthropic"&&json.has_more&&json.last_id;
              if(more)ep.searchParams.set(provider==="gemini"?"pageToken":"after_id",more);
              if(ids.size===before && provider!=="gemini")break;
            }while(more);
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            if (err.message !== "404" || ci === candidatePaths.length - 1) throw err;
          }
        }
        if(lastErr) throw lastErr;
        if(request!==ctrl)return;
        models = [...ids].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
        if(!models.length){status.textContent="没有可用模型，可手动填写";return}
        panel.hidden=false;
        filter.oninput();
        filter.focus();
      } catch(e) {
        if(request!==ctrl)return;
        status.style.color = "var(--wax)";
        const isNetOrCors = e && (e.name === "TypeError" || /failed to fetch|networkerror|load failed/i.test(String(e.message || "")));
        status.textContent = ctrl.signal.aborted ? "拉取超时，请重试" :
          /^(401|403)$/.test(e.message) ? "鉴权失败（HTTP " + e.message + "），请检查该接口的 Key 和权限" :
          e.message==="404" ? "找不到模型列表（HTTP 404），请检查地址是否含 /v1，或手动填模型名后点「测试连通」" :
          e.message==="429" ? "请求过于频繁（HTTP 429），请稍后再试" :
          e.message==="format" ? "接口返回的模型列表格式非标准，请手动填写模型名并点「测试连通」" :
          isNetOrCors ? "浏览器跨域（CORS）被该中转站拦截或网络不可达：酒馆走本地后端不受限，纯网页版需接口支持浏览器直连（CORS）。可手动填模型名点「测试连通」确认，或更换支持 CORS 的接口。" :
          "拉取失败（" + String(e.message || "未知错误") + "），可手动填写模型名并点「测试连通」。";
      } finally {
        clearTimeout(timer);
        if(request===ctrl){button.disabled=false;button.textContent="重新拉取"}
      }
    };
    testBtn.onclick = async () => {
      reset();
      const { provider, raw, secret } = resolveTarget();
      const modelId = model.value.trim();
      let endpoint;
      try {
        endpoint = parseBaseUrl(raw);
      } catch {
        status.style.color = "var(--wax)";
        status.textContent = "请先填写完整的 Base URL";
        return;
      }
      if(!secret){
        status.style.color = "var(--wax)";
        status.textContent = "请先填写 API Key";
        return;
      }
      if(!modelId){
        status.style.color = "var(--wax)";
        status.textContent = "请先填写或拉取模型名称，再测试连通";
        return;
      }
      const ctrl = request = new AbortController();
      const timer = setTimeout(()=>ctrl.abort(),15000);
      testBtn.disabled = true;
      testBtn.textContent = "测试中…";
      try {
        const {url:reqUrl,...requestOptions}=ST.modelRequest(
          {provider,baseUrl:endpoint.href,apiKey:secret,model:modelId},
          {messages:[{role:"user",content:"hi"}],max_tokens:4,stream:false});
        const res = await fetch(reqUrl, {...requestOptions,method:"POST",signal:ctrl.signal,credentials:"omit",cache:"no-store"});
        if(request!==ctrl)return;
        if(res.ok){
          status.style.color = "var(--forest, #2f6b48)";
          status.textContent = "连通成功（HTTP " + res.status + "）· 该接口支持网页直连，保存后即可生效。";
        } else {
          let detail = "";
          try { detail = (await res.text()).replace(/\s+/g, " ").trim().slice(0, 90); } catch {}
          status.style.color = "var(--wax)";
          status.textContent = "连通失败（HTTP " + res.status + "）" + (detail ? "：" + detail : "");
        }
      } catch (e) {
        if(request!==ctrl)return;
        status.style.color = "var(--wax)";
        const isNetOrCors = e && (e.name === "TypeError" || /failed to fetch|networkerror|load failed/i.test(String(e.message || "")));
        status.textContent = ctrl.signal.aborted ? "连通测试超时（15 秒），请检查网络或中转站状态" :
          isNetOrCors ? "被浏览器跨域（CORS）拦截或无法连接：该中转站未对网页放行 CORS（酒馆因走本地服务端转发才可用）。建议更换支持浏览器直连的接口。" :
          "连通失败：" + String(e.message || "未知错误");
      } finally {
        clearTimeout(timer);
        if(request===ctrl){testBtn.disabled=false;testBtn.textContent="测试连通"}
      }
    };
  }
  function renderSettingsContent(host) {
    var ST = window.ST;
    var store = getStore();
    if (!store || !host) return;
    var s = store.state;
    var settings = s.settings || {};
    var api = settings.api || {};

    var tabsHtml =
      '<div style="display:flex;gap:7px;margin-bottom:14px;flex-wrap:wrap;">' +
        [
          { k: "api", l: "主/副 API 接口" },
          { k: "agent", l: "Agent 模式" },
          { k: "comfy", l: "ComfyUI 画坊" },
          { k: "preset", l: "提示词管理" },
          { k: "lore", l: "世界书 (" + ((s.lorebooks[0] && s.lorebooks[0].entries && s.lorebooks[0].entries.length) || 0) + ")" },
          { k: "saves", l: "旅途存档 (" + (s.chats || []).length + ")" }
        ].map(function (t) {
          return '<button class="btn btn-sm ' + (shellState.settingsTab === t.k ? "btn-wax" : "") + '" data-stab="' + t.k + '" type="button">' + t.l + '</button>';
        }).join("") +
      '</div>';

    if (shellState.settingsTab === "api") {
      var sec = api.secondary || {};
      var varMode = api.varUpdateMode || "assist";
      host.innerHTML = tabsHtml +
        '<form id="st-api-form" autocomplete="off">' +
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">主 API · 叙事正文生成</span><span class="tag">仅存于本机浏览器</span></div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>接口协议</label><select name="provider">' +
                '<option value="openai"' + (api.provider === "openai" || !api.provider ? " selected" : "") + '>OpenAI 兼容（反代 / DeepSeek / OpenRouter / Gemini 兼容）</option>' +
                '<option value="anthropic"' + (api.provider === "anthropic" ? " selected" : "") + '>Anthropic Claude 原生</option>' +
                '<option value="gemini"' + (api.provider === "gemini" ? " selected" : "") + '>Google Gemini 原生</option>' +
              '</select></div>' +
              '<div class="field"><label>主模型名称</label><input name="model" value="' + esc(api.model || "") + '" placeholder="如：gemini-2.5-pro / claude-sonnet-4-5" /></div>' +
              '<div class="field" style="grid-column:1/3;"><label>Base URL（主接口地址）</label><input inputmode="url" autocomplete="off" name="baseUrl" value="' + esc(api.baseUrl || "") + '" placeholder="https://api.openai.com/v1" /></div>' +
              '<div class="field" style="grid-column:1/3;"><label>主 API Key</label><input type="password" data-1p-ignore data-lpignore="true" name="apiKey" value="' + esc(api.apiKey || "") + '" placeholder="sk-..." autocomplete="new-password" /></div>' +
              '<div class="field"><label>温度（Claude 原生最高 1）</label><input type="number" step="0.01" min="0" max="2" name="temperature" value="' + esc(api.temperature != null ? api.temperature : 0.9) + '" /></div>' +
              '<div class="field"><label>思维链显示方式</label><select name="thinkingDisplay">' +
                '<option value="fold"' + ((settings.thinkingDisplay || "fold") === "fold" ? " selected" : "") + '>默认折叠</option>' +
                '<option value="inline"' + (settings.thinkingDisplay === "inline" ? " selected" : "") + '>展开显示</option>' +
                '<option value="hide"' + (settings.thinkingDisplay === "hide" ? " selected" : "") + '>隐藏</option>' +
              '</select></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">副 API · 变量更新 / 自动结构化摘要 / Agent</span><span class="tag is-wax">推荐用 Flash / 轻量快模型</span></div>' +
            '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--ink-0);margin-bottom:10px;cursor:pointer;">' +
              '<input type="checkbox" name="secEnabled"' + (sec.enabled ? " checked" : "") + ' />' +
              '<span>启用独立副 API（失败时自动安全降级回主 API）</span>' +
            '</label>' +
            '<div class="grid-2">' +
              '<div class="field" style="grid-column:1/3;"><label>变量更新副 API 策略</label><select name="varUpdateMode">' +
                '<option value="assist"' + (varMode === "assist" ? " selected" : "") + '>补漏校对（推荐：主模型漏写或坏格式时，由副 API 自动提取补全 JSONPatch）</option>' +
                '<option value="offload"' + (varMode === "offload" ? " selected" : "") + '>全权副 API 托管（每回合正文后强制交由副 API 结算变量，解放主叙事模型）</option>' +
                '<option value="off"' + (varMode === "off" ? " selected" : "") + '>关闭（仅由主模型自行输出变量更新）</option>' +
              '</select></div>' +
              '<div class="field" style="grid-column:1/3;"><label>副 API 地址（同址沿用主协议，异址使用 OpenAI 兼容协议）</label><input autocomplete="off" name="secBaseUrl" value="' + esc(sec.baseUrl || "") + '" placeholder="https://api.openai.com/v1（留空则沿用主地址）" /></div>' +
              '<div class="field"><label>副 API Key</label><input type="password" data-1p-ignore data-lpignore="true" name="secApiKey" value="' + esc(sec.apiKey || "") + '" placeholder="sk-..." autocomplete="new-password" /></div>' +
              '<div class="field"><label>副 API 模型名称</label><input name="secModel" value="' + esc(sec.model || "") + '" placeholder="如：gemini-2.5-flash / deepseek-chat" /></div>' +
            '</div>' +
            '<div class="save-actions"><span id="api-status" role="status" aria-live="polite"></span>' +
              '<button class="btn btn-sm" type="button" id="restore-api">恢复已保存配置</button>' +
              '<button class="btn btn-wax" type="submit">保存主 / 副接口配置</button>' +
            '</div>' +
          '</div>' +
        '</form>';

      for(const secondary of [false,true]) attachModelList(host.querySelector("#st-api-form"),secondary);
      const form=host.querySelector("#st-api-form"), fields=form.elements;
      const status=form.querySelector("#api-status"), submit=form.querySelector("[type=submit]");
      const temporary=ST.getBackendKind()!=="indexeddb";
      function report(text,error=false){
        status.dataset.error=String(error||temporary);
        status.textContent=(temporary?"浏览器存储不可用，刷新会丢失配置。":"")+text;
      }
      function validUrl(value){
        try{
          const u=new URL(value);
          return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&!u.hash&&!u.search;
        }catch{return false}
      }
      function invalid(input,message){
        report(message,true);
        input.focus();
        input.setCustomValidity(message);
        input.reportValidity();
        input.setCustomValidity("");
      }
      report(api.model&&validUrl(api.baseUrl)?"已载入："+api.model:"填写接口地址和模型名后保存。");
      form.addEventListener("input",e=>{if(e.target.name)report("有未保存的更改")});
      form.querySelector("#restore-api").onclick=()=>renderSettingsContent(host);
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        if(submit.disabled)return;
        var fd = new FormData(e.target);
        var mainUrl = String(fd.get("baseUrl") || "").trim();
        var secUrl = String(fd.get("secBaseUrl") || "").trim();
        if(!validUrl(mainUrl)){
          if(!fields.model.value.trim() && /^[a-z0-9._:/-]+$/i.test(mainUrl) && !mainUrl.includes("://")){
            fields.model.value=mainUrl;
            fields.baseUrl.value=validUrl(api.baseUrl)?api.baseUrl:"";
            return invalid(fields.baseUrl,"已将疑似模型名移至主模型栏。请核对接口地址后再保存。");
          }
          return invalid(fields.baseUrl,"主接口请填写完整地址，例如 https://example.com/v1");
        }
        if(!fields.model.value.trim())return invalid(fields.model,"请填写或拉取主模型名称");
        if(fields.secEnabled.checked){
          if(secUrl && !validUrl(secUrl))return invalid(fields.secBaseUrl,"请填写完整副接口地址，或留空沿用主地址");
          if(!fields.secModel.value.trim())return invalid(fields.secModel,"请填写副模型名称");
        }
        var nextApi = Object.assign({}, api, {
          provider: String(fd.get("provider") || "openai"),
          model: String(fd.get("model") || "").trim(),
          baseUrl: mainUrl,
          apiKey: String(fd.get("apiKey") || "").trim(),
          temperature: fields.temperature.value==="" ? 0.9 : Number(fd.get("temperature")),
          varUpdateMode: String(fd.get("varUpdateMode") || "assist"),
          secondary: {
            enabled: !!fd.get("secEnabled"),
            baseUrl: secUrl,
            apiKey: String(fd.get("secApiKey") || "").trim(),
            model: String(fd.get("secModel") || "").trim()
          }
        });
        submit.disabled=true;
        report("正在保存…");
        try{
          await store.updateSettings({api:nextApi,thinkingDisplay:String(fd.get("thinkingDisplay")||"fold")});
          const saved=(await ST.getSettings())?.api;
          if(!saved || JSON.stringify(saved)!==JSON.stringify(nextApi))throw Error("verify");
          syncHeader();
          report((temporary?"仅本次有效：":"已保存并回读确认：")+saved.model);
          fields.baseUrl.value=saved.baseUrl;
          fields.model.value=saved.model;
        }catch{
          report("保存未确认，请检查浏览器存储权限或可用空间，当前输入已保留。",true);
        }finally{submit.disabled=false}
      });
    } else if (shellState.settingsTab === "agent") {
      var agCfg = Object.assign({}, (ST && ST.AGENT_DEFAULTS) || {}, settings.agent || {});
      var chat = store.activeChat();
      var ticks = (chat && Array.isArray(chat.worldTicks)) ? chat.worldTicks.slice().reverse() : [];
      var logs = (ST && typeof ST.agentLog === "function") ? ST.agentLog(30).slice().reverse() : [];
      host.innerHTML = tabsHtml +
        '<form id="st-agent-form">' +
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">伊瑟利亚 Agent 模式全套（检索 · 审查 · 导演 · 演化 · 裁判）</span><span class="tag ' + (agCfg.enabled ? "is-wax" : "") + '">' + (agCfg.enabled ? "已开启" : "按需开关") + '</span></div>' +
            '<div style="display:flex;flex-direction:column;gap:9px;margin-bottom:12px;">' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;"><input type="checkbox" name="enabled"' + (agCfg.enabled ? " checked" : "") + ' /><span>基础 Agent · 副 API 按需检索 ' + ((s.lorebooks[0] && s.lorebooks[0].entries && s.lorebooks[0].entries.length) || 341) + ' 条世界书（保前缀 KV 缓存、显著省 Token）</span></label>' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;cursor:pointer;"><input type="checkbox" name="review"' + (agCfg.review !== false ? " checked" : "") + ' /><span>规则质检 Agent · 输出后审查战斗/判定/逻辑漏洞</span></label>' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;cursor:pointer;"><input type="checkbox" name="reviewRetry"' + (agCfg.reviewRetry !== false ? " checked" : "") + ' /><span>审查不通过时末尾追加修正指令自动重生成（复用前缀缓存）</span></label>' +
              '<hr style="border:none;border-top:1px dashed var(--line);margin:2px 0;" />' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--wax);cursor:pointer;"><input type="checkbox" name="directorAgent"' + (agCfg.directorAgent !== false ? " checked" : "") + ' /><span>Agent ① · 导演室多步 Tool-Calling（7 大高权限查证/装备检索/改楼/改档工具，不兼容端点自动降级）</span></label>' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--wax);cursor:pointer;"><input type="checkbox" name="worldTickEnabled"' + (agCfg.worldTickEnabled ? " checked" : "") + ' /><span>Agent ② · 后台世界演化 / NPC 自主行动循环（副 API 静默推演远方势力动态与暗线，零阻塞阅读）</span></label>' +
              '<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:var(--wax);cursor:pointer;"><input type="checkbox" name="refereeTools"' + (agCfg.refereeTools !== false ? " checked" : "") + ' /><span>Agent ③ · 判定与交易严格裁判工具（真随机 d20 大判定 + 验资买/卖/锻造确定性扣款入包 + 产业核算）</span></label>' +
            '</div>' +
            '<div class="grid-3">' +
              '<div class="field"><label>检索/审查间隔（每 N 轮）</label><input type="number" name="searchEveryTurns" min="1" max="10" value="' + esc(agCfg.searchEveryTurns || 3) + '" /></div>' +
              '<div class="field"><label>世界演化间隔（每 N 轮）</label><input type="number" name="worldTickEveryTurns" min="1" max="12" value="' + esc(agCfg.worldTickEveryTurns || 3) + '" /></div>' +
              '<div class="field"><label>世界书注入字符预算</label><input type="number" name="injectBudget" min="3000" max="30000" step="1000" value="' + esc(agCfg.injectBudget || 12000) + '" /></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm" id="btn-run-world-tick" type="button">✦ 立即推演一次世界演化 (Agent ②)</button>' +
              '<button class="btn btn-wax" type="submit">保存 Agent 全部配置</button>' +
            '</div>' +
          '</div>' +
        '</form>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">Agent ② · 大陆后台世界演化日志</span><span class="tag">' + ticks.length + ' 次推演</span></div>' +
          (!ticks.length
            ? '<div style="font-size:12px;color:var(--ink-3);padding:6px 0;">尚无世界演化记录。开启 Agent ② 后每数回合或跨日自动静默推演，也可点上方按钮立即测试。</div>'
            : '<div style="max-height:180px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">' +
                ticks.map(function (t) {
                  return '<div style="padding:8px 10px;border-radius:7px;background:var(--vellum-0);border:1px solid var(--line);font-size:12px;">' +
                    '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><b>第 ' + esc(t.turn || 0) + ' 轮 · ' + esc(t.date || "") + '</b><span class="tag">' + esc(t.apiUsed || "secondary") + '</span></div>' +
                    (t.worldNews || []).map(function (n) { return '<div>✦ <b>[' + esc(n.region || "大陆") + '] ' + esc(n.headline) + '：</b>' + esc(n.detail) + '</div>'; }).join("") +
                    (t.npcMoves || []).map(function (m) { return '<div style="color:var(--ink-2);">◈ <b>' + esc(m.name) + '</b>（' + esc(m.location || "远方") + '）：' + esc(m.action) + '</div>'; }).join("") +
                    (t.foreshadow ? '<div style="color:var(--wax);margin-top:3px;">✦ 暗线征兆：' + esc(t.foreshadow) + '</div>' : '') +
                  '</div>';
                }).join("") +
              '</div>') +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><span class="card-title">全链路 Agent 决策轨迹日志</span><span class="tag">' + logs.length + ' 条</span></div>' +
          (!logs.length
            ? '<div style="font-size:12px;color:var(--ink-3);padding:6px 0;">尚无执行轨迹。触发检索、导演室工具、世界演化或裁判交易后将实时记录于此。</div>'
            : '<div style="max-height:180px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;font-size:11.5px;font-family:var(--mono);">' +
                logs.map(function (l) {
                  return '<div style="padding:5px 8px;border-radius:6px;background:var(--vellum-0);border:1px solid var(--line);"><b>[' + esc(l.kind) + ' · R' + esc(l.turn) + ']</b> ' + esc(l.text) + '</div>';
                }).join("") +
              '</div>') +
        '</div>';

      var tickBtn = host.querySelector("#btn-run-world-tick");
      if (tickBtn) {
        tickBtn.addEventListener("click", async function () {
          tickBtn.disabled = true;
          tickBtn.textContent = "✦ 正在推演世界动态…";
          try {
            var res = await store.runWorldTickNow();
            if (res && res.ok) toast("世界演化已更新", "远方势力动态与暗线已静默写入存档。", "success");
            else toast("未能推演", (res && res.reason) || "请先配置主或副 API Key。", "info");
          } finally {
            if (tickBtn.isConnected) renderSettingsContent(host);
          }
        });
      }

      host.querySelector("#st-agent-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        var fd = new FormData(e.target);
        var freq = Math.max(1, Number(fd.get("searchEveryTurns")) || 3);
        var nextAg = Object.assign({}, settings.agent || {}, {
          enabled: !!fd.get("enabled"),
          review: !!fd.get("review"),
          reviewRetry: !!fd.get("reviewRetry"),
          directorAgent: !!fd.get("directorAgent"),
          worldTickEnabled: !!fd.get("worldTickEnabled"),
          worldTickEveryTurns: Math.max(1, Number(fd.get("worldTickEveryTurns")) || 3),
          refereeTools: !!fd.get("refereeTools"),
          storyTools: !!fd.get("refereeTools"),
          searchEveryTurns: freq,
          reviewEveryTurns: freq,
          injectBudget: Math.max(3000, Number(fd.get("injectBudget")) || 12000)
        });
        await store.updateSettings({ agent: nextAg });
        toast("Agent 模式配置已保存", "Agent ①②③ 与检索/审查配置已即时生效。", "success");
        renderSettingsContent(host);
      });
    } else if (shellState.settingsTab === "preset") {
      var prof = (ST && ST.PRESET_PROFILE) || { singles: [], toggles: [] };
      var curProfile = Object.assign({}, settings.presetProfile || {});
      var curNar = prof.narrativeOf(settings);
      var curSingles = curNar.style;
      var curToggles = curNar.toggles;
      var curOut = curNar.output || { language: "简体中文", dialogue: "60%", minChars: 800, maxChars: 2200 };
      var currentPreset=store.activePreset?.()||s.presets.find(p=>p.id===settings.activePresetId);
      var presetLabel = currentPreset?.name || "自定义预设";
      var lenPresets = [
        { k: "brief", label: "精炼（500–1200 字）", min: 500, max: 1200 },
        { k: "std", label: "标准（800–2200 字）", min: 800, max: 2200 },
        { k: "rich", label: "详尽（1500–3200 字）", min: 1500, max: 3200 },
        { k: "epic", label: "史诗（2200–4500 字）", min: 2200, max: 4500 }
      ];
      var dlgOptions = [
        { v: "30%", l: "30% · 偏环境与动作描写" },
        { v: "50%", l: "50% · 描写与对白均衡" },
        { v: "60%", l: "60% · 偏角色对话互动（默认）" },
        { v: "75%", l: "75% · 高密度对话推进" }
      ];

      host.innerHTML = tabsHtml +
        '<form id="st-preset-form">' +
          '<div id="preset-info" aria-live="polite"><strong></strong><span></span><p></p></div>' +
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">正文字数与对白篇幅</span><span class="tag">即时写入提示词</span></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
              lenPresets.map(function (lp) {
                var active = Number(curOut.minChars) === lp.min && Number(curOut.maxChars) === lp.max;
                return '<button type="button" class="btn btn-sm' + (active ? " btn-wax" : "") + '" data-len-min="' + lp.min + '" data-len-max="' + lp.max + '">' + esc(lp.label) + '</button>';
              }).join("") +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field"><label>正文最少字数</label><input type="number" name="outMinChars" min="200" max="8000" step="100" value="' + esc(curOut.minChars || 800) + '" /></div>' +
              '<div class="field"><label>正文最多字数</label><input type="number" name="outMaxChars" min="300" max="12000" step="100" value="' + esc(curOut.maxChars || 2200) + '" /></div>' +
              '<div class="field" style="grid-column:1/3;"><label>对白占比参考</label><select name="outDialogue">' +
                dlgOptions.map(function (op) {
                  return '<option value="' + esc(op.v) + '"' + (curOut.dialogue === op.v ? " selected" : "") + '>' + esc(op.l) + '</option>';
                }).join("") +
              '</select></div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><span class="card-title">叙事偏好与预设策展</span><span class="tag">' + esc(presetLabel) + '</span></div>' +
            '<div class="grid-2">' +
              (prof.singles || []).map(function (grp) {
                var picked = curSingles[grp.key] || (grp.items[0] && grp.items[0].id);
                return '<div class="field"><label>' + esc(grp.label) + ' <span style="font-weight:400;color:var(--ink-3);">· ' + esc(grp.desc || "") + '</span></label>' +
                  '<select name="single_' + esc(grp.key) + '"><option value="off">停用此组</option>' +
                    (grp.items || []).map(function (it) {
                      return '<option value="' + esc(it.id) + '"' + (it.id === picked ? " selected" : "") + '>' + esc(it.name) + '</option>';
                    }).join("") +
                  '</select></div>';
              }).join("") +
            '</div>' +
          '</div>' +
          (prof.toggles || []).map(function (grp) {
            return '<div class="card"><div class="card-head"><span class="card-title">' + esc(grp.label) + '</span></div>' +
              '<div class="grid-2">' +
                (grp.items || []).map(function (it) {
                  var checked = curToggles[it.id] !== undefined ? !!curToggles[it.id] : !!it.on;
                  return '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ink-1);cursor:' + (it.locked ? "not-allowed" : "pointer") + ';">' +
                    '<input type="checkbox" name="tog_' + esc(it.id) + '"' + (checked ? " checked" : "") + (it.locked ? " disabled" : "") + ' />' +
                    '<span>' + esc(it.name) + '</span>' +
                  '</label>';
                }).join("") +
              '</div></div>';
          }).join("") +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;"><button class="btn btn-sm" type="button" id="restore-preset">恢复默认预设</button><button class="btn btn-wax" type="submit">保存预设</button></div>' +
        '</form>';

      const presetForm=host.querySelector("#st-preset-form");
      function syncLenPills(){
        const mn = Number(presetForm.elements.outMinChars.value);
        const mx = Number(presetForm.elements.outMaxChars.value);
        presetForm.querySelectorAll("[data-len-min]").forEach(btn => {
          btn.classList.toggle("btn-wax", Number(btn.dataset.lenMin) === mn && Number(btn.dataset.lenMax) === mx);
        });
      }
      presetForm.querySelectorAll("[data-len-min]").forEach(btn => {
        btn.addEventListener("click", () => {
          presetForm.elements.outMinChars.value = btn.dataset.lenMin;
          presetForm.elements.outMaxChars.value = btn.dataset.lenMax;
          syncLenPills();
          presetForm.dispatchEvent(new Event("change", { bubbles: true }));
        });
      });
      presetForm.elements.outMinChars.addEventListener("input", syncLenPills);
      presetForm.elements.outMaxChars.addEventListener("input", syncLenPills);
      function readProfile(){
        var fd = new FormData(presetForm);
        var nextSingles = {};
        (prof.singles || []).forEach(function (grp) {
          nextSingles[grp.key] = String(fd.get("single_" + grp.key) || (grp.items[0] && grp.items[0].id));
        });
        var nextToggles = {};
        (prof.toggles || []).forEach(function (grp) {
          (grp.items || []).forEach(function (it) {
            nextToggles[it.id] = it.locked ? true : !!fd.get("tog_" + it.id);
          });
        });
        var minChars = Math.max(200, Math.min(8000, Number(fd.get("outMinChars")) || 800));
        var maxChars = Math.max(300, Math.min(12000, Number(fd.get("outMaxChars")) || 2200));
        var nextOutput = Object.assign({}, curOut, {
          minChars: minChars,
          maxChars: maxChars,
          dialogue: String(fd.get("outDialogue") || curOut.dialogue || "60%")
        });
        return {...curProfile,modules:presetForm.moduleDraft || curProfile.modules,singles:nextSingles,toggles:nextToggles,output:nextOutput};
      }
      ST.bindPresetReview(presetForm,store,readProfile,()=>renderSettingsContent(host));
      presetForm.addEventListener("submit",async function(e){
        e.preventDefault();
        var nextProf = readProfile();
        if (nextProf.output.minChars > nextProf.output.maxChars) {
          toast("字数范围无效", "正文最少字数不能大于最多字数，请调整后再保存。", "warn");
          return;
        }
        var nextNar = Object.assign({}, settings.narrative || {}, { output: nextProf.output });
        await store.updateSettings({presetProfile:nextProf,narrative:nextNar});
        toast("预设策展已更新", "正文字数（" + nextProf.output.minChars + "–" + nextProf.output.maxChars + " 字）与叙事偏好将在下一回合生效。", "success");
        renderSettingsContent(host);
      });
    } else if (shellState.settingsTab === "lore") {
      var book = s.lorebooks && s.lorebooks[0];
      var entries = (book && book.entries) || [];
      function loreCatOf(e) {
        var c = String(e.comment || e.name || "").trim();
        if (c.indexOf("/") >= 0) return c.split("/")[0].trim() || "其他";
        if (c.indexOf("·") >= 0) return c.split("·")[0].trim() || "其他";
        return "其他";
      }
      function loreKeysOf(e) {
        var raw = e.keys != null ? e.keys : e.key;
        if (Array.isArray(raw)) return raw;
        if (typeof raw === "string" && raw.trim()) return raw.split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean);
        return [];
      }
      var catCounts = {};
      var totalEnabled = 0;
      var totalConst = 0;
      entries.forEach(function (e) {
        var cat = loreCatOf(e);
        catCounts[cat] = (catCounts[cat] || 0) + 1;
        if (!e.disable) totalEnabled++;
        if (e.constant) totalConst++;
      });
      var catNames = Object.keys(catCounts).sort(function (a, b) {
        if (a === "其他") return 1;
        if (b === "其他") return -1;
        return catCounts[b] - catCounts[a];
      });
      if (shellState.loreCat !== "全部" && !catCounts[shellState.loreCat]) {
        shellState.loreCat = "全部";
      }

      var statusPills = [
        { k: "all", l: "全部 (" + entries.length + ")" },
        { k: "on", l: "已启用 (" + totalEnabled + ")" },
        { k: "off", l: "已关闭 (" + (entries.length - totalEnabled) + ")" },
        { k: "const", l: "常驻 (" + totalConst + ")" }
      ];

      host.innerHTML = tabsHtml +
        '<div class="card lore-card">' +
          '<div class="card-head" style="flex-wrap:wrap;gap:8px;">' +
            '<span class="card-title">' + esc((book && book.name) || "伊瑟利亚世界书") + ' <small id="st-lore-count" class="lore-count"></small></span>' +
            '<div class="lore-controls">' +
              '<select id="st-lore-cat" class="lore-select" aria-label="按分类筛选">' +
                '<option value="全部"' + (shellState.loreCat === "全部" ? " selected" : "") + '>全部分类 (' + entries.length + ')</option>' +
                catNames.map(function (cn) {
                  return '<option value="' + esc(cn) + '"' + (shellState.loreCat === cn ? " selected" : "") + '>' + esc(cn) + ' (' + catCounts[cn] + ')</option>';
                }).join("") +
              '</select>' +
              '<input id="st-lore-q" class="lore-search" value="' + esc(shellState.loreQuery) + '" placeholder="搜条目名、关键词或正文…" />' +
            '</div>' +
          '</div>' +
          '<div class="lore-pills" role="tablist" aria-label="状态筛选">' +
            statusPills.map(function (p) {
              return '<button type="button" class="lore-pill' + (shellState.loreFilter === p.k ? " is-on" : "") + '" data-lore-filter="' + p.k + '">' + esc(p.l) + '</button>';
            }).join("") +
          '</div>' +
          '<div id="st-lore-list" class="lore-list"></div>' +
        '</div>';

      var listEl = host.querySelector("#st-lore-list");
      var countEl = host.querySelector("#st-lore-count");

      function paintLoreList() {
        var kw = shellState.loreQuery.trim().toLowerCase();
        var cat = shellState.loreCat;
        var flt = shellState.loreFilter;
        var shown = entries.filter(function (e) {
          var on = !e.disable;
          if (flt === "on" && !on) return false;
          if (flt === "off" && on) return false;
          if (flt === "const" && !e.constant) return false;
          if (cat !== "全部" && loreCatOf(e) !== cat) return false;
          if (!kw) return true;
          var ks = loreKeysOf(e).join(" ").toLowerCase();
          var nm = String(e.comment || e.name || "").toLowerCase();
          var body = String(e.content || "").toLowerCase();
          return nm.indexOf(kw) >= 0 || ks.indexOf(kw) >= 0 || body.indexOf(kw) >= 0;
        });
        if (countEl) countEl.textContent = "显示 " + shown.length + " / " + entries.length + " 条";
        if (!listEl) return;
        if (!shown.length) {
          listEl.innerHTML = '<div class="lore-empty">没有匹配的世界书条目，试试清空关键词或切换分类。</div>';
          return;
        }
        listEl.innerHTML = shown.map(function (e) {
          var on = !e.disable;
          var uid = String(e.uid != null ? e.uid : (e.id != null ? e.id : e.comment));
          var open = shellState.loreOpenUid === uid;
          var ks = loreKeysOf(e);
          var catLabel = loreCatOf(e);
          var bodyTxt = String(e.content || "").trim();
          return '<div class="lore-item' + (open ? " is-open" : "") + (on ? "" : " is-off") + '">' +
            '<div class="lore-row" data-lore-toggle="' + esc(uid) + '">' +
              '<div class="lore-main">' +
                '<div class="lore-title-line">' +
                  '<span class="lore-caret" aria-hidden="true">' + (open ? "▾" : "▸") + '</span>' +
                  '<strong class="lore-title">' + esc(e.comment || e.name || ("条目 #" + uid)) + '</strong>' +
                  '<span class="lore-tag">' + esc(catLabel) + '</span>' +
                  (e.constant ? '<span class="lore-tag is-const">常驻</span>' : "") +
                '</div>' +
                '<div class="lore-keys">' + esc(ks.length ? ks.slice(0, 6).join(" / ") + (ks.length > 6 ? " …" : "") : "无触发关键词") + '</div>' +
              '</div>' +
              '<button class="btn btn-sm ' + (on ? "btn-wax" : "") + '" data-lore-uid="' + esc(uid) + '" type="button">' + (on ? "启用" : "已关") + '</button>' +
            '</div>' +
            (open ? (
              '<div class="lore-body">' +
                (ks.length ? '<div class="lore-body-meta"><b>关键词：</b>' + esc(ks.join(" / ")) + (bodyTxt ? ' · <b>字数：</b>' + bodyTxt.length : "") + '</div>' : "") +
                '<pre class="lore-pre">' + esc(bodyTxt || "（该条目暂无正文内容）") + '</pre>' +
              '</div>'
            ) : "") +
          '</div>';
        }).join("");

        listEl.querySelectorAll("[data-lore-toggle]").forEach(function (row) {
          row.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest("[data-lore-uid]")) return;
            var uid = row.getAttribute("data-lore-toggle");
            shellState.loreOpenUid = shellState.loreOpenUid === uid ? null : uid;
            var st = listEl.scrollTop;
            paintLoreList();
            listEl.scrollTop = st;
          });
        });
        listEl.querySelectorAll("[data-lore-uid]").forEach(function (btn) {
          btn.addEventListener("click", async function (ev) {
            ev.stopPropagation();
            if (!book) return;
            var uid = btn.getAttribute("data-lore-uid");
            var nextBook = ST.clone(book);
            nextBook.entries.forEach(function (e) {
              var eUid = String(e.uid != null ? e.uid : (e.id != null ? e.id : e.comment));
              if (eUid === String(uid)) e.disable = !e.disable;
            });
            await ST.saveLorebook(nextBook);
            store.state.lorebooks = store.state.lorebooks.map(function (b) { return b.id === nextBook.id ? nextBook : b; });
            book = nextBook;
            entries = nextBook.entries || [];
            var st = listEl.scrollTop;
            renderSettingsContent(host);
            var nextList = host.querySelector("#st-lore-list");
            if (nextList) nextList.scrollTop = st;
          });
        });
      }

      paintLoreList();

      var qEl = host.querySelector("#st-lore-q");
      if (qEl) qEl.addEventListener("input", function () {
        shellState.loreQuery = qEl.value;
        paintLoreList();
      });
      var catEl = host.querySelector("#st-lore-cat");
      if (catEl) catEl.addEventListener("change", function () {
        shellState.loreCat = catEl.value;
        paintLoreList();
      });
      host.querySelectorAll("[data-lore-filter]").forEach(function (pill) {
        pill.addEventListener("click", function () {
          shellState.loreFilter = pill.getAttribute("data-lore-filter");
          host.querySelectorAll("[data-lore-filter]").forEach(function (x) {
            x.classList.toggle("is-on", x === pill);
          });
          paintLoreList();
        });
      });
    } else if (shellState.settingsTab === "saves") {
      var chats = (s.chats || []).slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
      host.innerHTML = tabsHtml +
        '<div class="card">' +
          '<div class="card-head" style="flex-wrap:wrap"><span class="card-title">' + (ST.getBackendKind()==="memory"?"临时模式 · 刷新将丢失进度，请导出":"本机存档 · 签约及每回合自动保存") + '</span>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm btn-wax" id="st-new-chat" type="button">＋ 新开档 · 创角中心</button>' +
              '<button class="btn btn-sm" id="save-slot">另存进度</button><button class="btn btn-sm" id="st-export-chat" type="button">导出当前 JSON</button>' +
            '</div>' +
          '</div>' +
          '<div class="journey-slots">'+chats.map(c=>ST.journeyUI.saveCard(c,c.id===s.activeChatId,chats.length>1)).join("")+'</div></div>';

      host.querySelector("#save-slot").onclick=async function(){
        this.disabled=true;
        try{if(await store.saveSlot())renderSettingsContent(host);else toast("暂不能另存","请先签约或等待生成结束","warn")}
        catch(e){toast("另存失败","请检查本机存储","warn")}finally{this.disabled=false}
      };
      var newBtn = host.querySelector("#st-new-chat");
      if (newBtn) newBtn.addEventListener("click", async function () {
        closeModal();
        await startNewJourney();
      });
      var expBtn = host.querySelector("#st-export-chat");
      if (expBtn) expBtn.addEventListener("click", function () {
        var ch = store.activeChat();
        if (!ch) return;
        var blob = new Blob([JSON.stringify(ch, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "iseria-save-" + Date.now() + ".json";
        a.click();
      });
      host.querySelectorAll("[data-sw-chat]").forEach(function (b) {
        b.addEventListener("click", function () {
          store.selectChat(b.getAttribute("data-sw-chat"));
          if(store.activeChat()?.id!==b.getAttribute("data-sw-chat"))return;
          closeModal();
          var cur = store.activeChat();
          if (cur && (!cur.messages || cur.messages.length === 0)) openCreationGate();
          else closeCreationGate();
          toast("已切换旅途", "手卷与原卡模块已同步。", "info");
        });
      });
      host.querySelectorAll("[data-del-chat]").forEach(function (b) {
        b.addEventListener("click", async function () {
          var delFn = store.removeChat || store.deleteChat;
          if (delFn && confirm("确定删除这份存档？此操作无法撤销。")) await delFn(b.getAttribute("data-del-chat"));
          renderSettingsContent(host);
        });
      });
    } else if (shellState.settingsTab === "comfy") {
      if (window.IseriaComfyStudio && typeof window.IseriaComfyStudio.renderSettingsTab === "function") {
        window.IseriaComfyStudio.renderSettingsTab(host, tabsHtml, {
          toast: toast,
          rerender: function () { renderSettingsContent(host); }
        });
      } else {
        host.innerHTML = tabsHtml + '<div class="empty-box">ComfyUI 画坊模块尚未加载，请刷新页面重试。</div>';
      }
    }

    host.querySelectorAll("[data-stab]").forEach(function (b) {
      b.addEventListener("click", function () {
        shellState.settingsTab = b.getAttribute("data-stab");
        renderSettingsContent(host);
      });
    });
  }

  async function startNewJourney() {
    var store = getStore();
    if (!store) return;
    if(shellState.entering || store.state.isSending){toast("正在生成","请等待生成完成或先停止。","warn");return}
    if(!confirm("新开独立存档，返回创角中心？已保存的旅途和接口设置都会保留。未签约的表单修改不会保留。"))return;
    if(!await store.createChat("伊瑟利亚 · 新旅途"))return;
    openCreationGate();
  }

  /* ---------------- 跳过选角 · 测试开局模板 ---------------- */
  async function quickTestStart() {
    var st = getStore();
    if (!st) { closeCreationGate(); return; }
    var ch = st.activeChat();
    if (shellState.entering || st.state.isSending) {
      toast("正在生成", "请等待生成结束后再开启测试旅途", "warn"); return;
    }
    var demoOpening = [
      "清晨的薄雾笼罩着阿尔比恩王国南部的林登镇。木石酒馆的门帘被推开，湿冷的风裹着麦芽酒与草药的香气扑面而来。",
      "<npc_data>\n[姓名|黛芙妮]\n[种族|人类]\n[性别|女]\n[年龄|18岁]\n[等级|3]\n[等阶|普通]\n[职业|乡间药剂师 / 见习炼金师]\n[所属势力|无固定（暂驻林登镇）]\n[HP|34/34]\n[MP|24/24]\n[防御值|11]\n[先攻修正|+2]\n[移速|30尺]\n[好感度|50]\n[态度|友善但拘谨]\n[属性|力量8|敏捷13|体质12|智力18|感知17|魅力12]\n[攻击|炼金投掷瓶|远程/魔法|+5|1d6火焰/麻痹]\n[能力|调药·治疗药水: MP2，恢复2d4+3 HP]\n[能力|调药·解毒剂: MP2，解除普通毒素]\n[能力|草药直觉(被动): 野外辨识药用植物感知检定优势]\n[外貌|亚麻色长发以旧发带束起，洗得发白的碎花围裙，指尖留有淡绿色草药渍。]\n[性格|谨慎细腻、说话轻声，对药理极度专注，心软却坚持以药方解决问题。]\n[背景|出身王国乡间药剂师世家，携母亲的旧药箱与故乡配方羊皮纸外出历练。]\n[装备|旧木药箱、草药种子袋、故乡药方羊皮纸]\n</npc_data>",
      "<game_data>\n任务:\n  名称: 查明北境哨塔失联真相\n  等级: B\n  类别: 探索\n  发布方: 阿尔比恩冒险者公会\n  当前状态: 进行中\n  编号: G-1497-0342\n  期限: 圣光历1497年3月前\n  报酬:\n    金钱: 25金盾\n    经验值: 320\n    额外: 骑士团通行令\n  目标:\n    - [完成] 在林登镇酒馆与黛芙妮会合\n    - 赶赴北境哨塔排查异常\n    - [未解锁] 追踪黑雾撤离路线\n</game_data>",
      "<检定结算>\n|角色: 测试旅人|检定项目: 感知(察觉)|难度DC: 12|\n|掷骰: d20(16) + 感知修正(+2) = 18 vs DC12 → 【成功】|判定结果: 成功|效果: 你注意到酒馆角落的斥候披风下沾着不属于本地的暗灰矿尘。|\n</检定结算>",
      "> ⚖️ **命运双骰**｜希望骰 `2d12 = 18` · 绝望骰 `2d12 = 11` → **【希望胜出】**"
    ].join("\n\n");


    var apply = function (wrapper) {
      var v = (wrapper && wrapper.stat_data) ? wrapper.stat_data : wrapper;
      v.世界 = Object.assign({}, v.世界 || {}, {
        当前区域: "阿尔比恩王国",
        当前位置: "林登镇 · 断木酒馆",
        日期: "圣光历1497年1月12日",
        时间: "清晨",
        天气: "微雾",
        当前地点: "林登镇 · 断木酒馆"
      });
      if (v.世界 && "紧张度" in v.世界) delete v.世界.紧张度;
      v.$flags = Object.assign({}, v.$flags || {}, { 紧张度: { 当前值: 42, 等级: "动荡期", 上次触发事件: "" } });
      v.主角 = Object.assign({}, v.主角 || {}, {
        防御值: 14,
        基础信息: { 姓名: "测试旅人", 种族: "人类", 性别: "男", 年龄: 20, 职业: "游侠", 等阶: "黑铁", 信仰: "圣光神·索利昂" },
        基础属性: { 力量: 14, 敏捷: 16, 体质: 14, 智力: 12, 感知: 14, 魅力: 12, 未分配点数: 2 },
        基础状态: {
          等级: 3, 总等级: 3, 防御值: 14,
          职业信息: { "游侠": { 等级: 3, 描述: "擅长追踪、弓箭与近战游斗的边境斥候。" } },
          HP: { 当前: 58, 最大: 58 },
          MP: { 当前: 24, 最大: 24 },
          SP: { 当前: 32, 最大: 32 },
          信仰之池: { 当前: 12, 最大: 16 },
          经验值: { 当前: 180, 升级所需: 400 }
        },
        资产与能力: {
          货币: "15金盾",
          角色技能: {
            "迅捷斩击": { 等级: 2, 类型: "战技", 消耗SP: 4, 描述: "快速突刺造成额外 1d6 伤害" },
            "草药急救": { 等级: 1, 类型: "主动", 消耗SP: 2, 描述: "恢复自身或同伴 2d4+2 HP" }
          },
          装备栏: {
            主手: { 物品名: "精钢长剑", 品阶: "精良" },
            躯干: { 物品名: "旅人皮甲", 品阶: "普通" }
          },
          物品栏: {
            "治疗药水": { 数量: 2, 品阶: "普通" },
            "精钢长剑": { 数量: 1, 品阶: "精良", 装备位: "主手" }
          }
        }
      });
      v.英灵 = {
        名称: "雷恩",
        状态: "苏醒",
        羁绊值: 62,
        契约度: 62,
        残响之力: 55,
        英灵技: { 名称: "传说一击", 冷却: 0 },
        英灵殿: { "雷恩": { 羁绊: 62, 残响之力: 55, 状态: "苏醒" } }
      };
      v.同伴 = {
        "皮平": {
          姓名: "皮平", 种族: "半身人", 性别: "男", 年龄: 22, 出生年月日: "圣光历1475年4月11日",
          职业: "斥候", 等阶: "普通", 身份: "随行向导", 所属势力: "阿尔比恩冒险者公会",
          好感度: 58, 状态: "随队同行", 当前位置: "林登镇 · 断木酒馆", 防御值: 13, 移速: "25尺", 先攻修正: "+3",
          基础状态: {
            总等级: 2,
            待分配职业等级: 0,
            HP: { 当前: 42, 最大: 42 }, MP: { 当前: 12, 最大: 12 }, SP: { 当前: 34, 最大: 34 },
            经验值: { 当前: 145, 升级所需: 200 },
            职业信息: { "斥候": { 等级: 2, 技能点: 1 } }
          },
          基础属性: { 力量: 10, 敏捷: 16, 体质: 12, 智力: 13, 感知: 15, 魅力: 13, 未分配点数: 1 },
          外貌: "棕色卷发、笑起来带点雀斑的半身人青年，背着一口黑铁行军锅与皮质箭袋。",
          性格: "机警风趣、厨艺意外不错，嘴上爱打趣却从不在危难时抛下同伴。",
          背景故事: "出身阿尔比恩西境商队斥候，熟悉边境林道、暗桩联络与酒馆传闻，因北境异象与你结伴同行。",
          心里话: "这间酒馆的麦酒掺了水，不过角落那位斥候袖口的矿尘倒是货真价实。",
          技能: {
            "鹰眼侦察": { 消耗SP: 2, 描述: "野外察觉与陷阱搜寻检定获得优势，能从痕迹辨明来者方向。" },
            "速射牵制": { 消耗SP: 4, 描述: "短弓疾射压制目标脚步，降低其下轮先攻与闪避空间。" }
          },
          装备栏: {
            躯干: { 物品名: "轻便皮甲", 品阶: "普通", 面板效果: { 防御值: 2 } },
            双手: { 物品名: "短弓与精钢匕首", 品阶: "普通", 面板效果: { 攻击力: "1d6+3" } }
          },
          物品栏: {
            "开锁工具组": { 品阶: "普通", 数量: 1, 装备位: "无", 其它说明: "解锁门锁与解除基础机关" },
            "黑铁行军锅": { 品阶: "普通", 数量: 1, 装备位: "无", 其它说明: "露营烹制热汤，短休额外抚慰士气" }
          }
        },
        "米拉": {
          姓名: "米拉", 种族: "人类", 性别: "女", 年龄: 18, 出生年月日: "圣光历1479年9月3日",
          职业: "牧师", 等阶: "普通", 身份: "留守联络", 所属势力: "圣光教廷 · 外庭见习修院",
          好感度: 64, 状态: "分队驻留", 当前位置: "坎特伯里 · 圣光大教堂（教皇领·圣都）", 防御值: 11, 移速: "30尺", 先攻修正: "+1",
          基础状态: {
            总等级: 2,
            待分配职业等级: 0,
            HP: { 当前: 36, 最大: 36 }, MP: { 当前: 32, 最大: 32 }, SP: { 当前: 18, 最大: 18 },
            信仰之池: { 当前: 14, 最大: 16 },
            经验值: { 当前: 110, 升级所需: 200 },
            职业信息: { "牧师": { 等级: 2, 技能点: 0 } }
          },
          基础属性: { 力量: 9, 敏捷: 12, 体质: 12, 智力: 14, 感知: 16, 魅力: 15, 未分配点数: 0 },
          外貌: "浅灰长发编着细辫，披着补丁齐整的旧灰袍，身旁常漂浮着一缕温和的淡青灵火。",
          性格: "温和细心、记性极佳，习惯把草药配比与教廷风向工整誊抄在随身手札里。",
          背景故事: "圣都外庭见习牧师，目前留守圣光大教堂抄录药典，同时替你留意教廷高层动向与北境急报。",
          心里话: "等手头这卷药典誊完，我就立刻带齐圣油和草药去与你们汇合。",
          技能: {
            "微光愈合": { 消耗信仰: 4, 描述: "引导圣光抚平同伴轻中度创口，恢复 1d8+3 点 HP。" },
            "安魂祷言": { 消耗MP: 5, 描述: "驱散恐惧与微弱暗影侵蚀，稳固队友心神。" }
          },
          装备栏: {
            躯干: { 物品名: "修院麻布长袍", 品阶: "普通", 面板效果: { 防御值: 1 } },
            双手: { 物品名: "白蜡木圣徽杖", 品阶: "普通", 面板效果: { 治疗加成: "+2" } }
          },
          物品栏: {
            "手抄药典草稿": { 品阶: "普通", 数量: 1, 装备位: "无", 其它说明: "记录着北境常见毒雾与解毒配比" },
            "圣油小瓶": { 品阶: "优良", 数量: 2, 装备位: "无", 其它说明: "可涂抹刃口克制亡灵与深渊造物" }
          }
        }
      };
      v.主要NPC = {
        "黛芙妮": { 姓名: "黛芙妮", 身份: "乡间药剂师 / 见习炼金师", 好感度: 50, 态度: "友善", 当前地点: "林登镇 · 老药剂铺", 背景: "出身王国乡间药剂师世家，携母亲的旧药箱暂驻林登镇老药剂铺采集与调配草药。" }
      };
      return wrapper;
    };

    const sample = apply(window.ST.initialStatData());
    const opening = {
      role: "assistant",
      content: demoOpening,
      parsed: {
        maintext: demoOpening,
        options: [
          "向黛芙妮打听北境哨塔的药材订单",
          "走近角落斥候，询问暗灰矿尘的来历",
          "打开世界地图查看林登镇建筑分布"
        ]
      }
    };
    if (!await st.startTrial(sample, opening, ch)) return;
    closeCreationGate();
    if (window.HERO_HALL_UI && window.HERO_HALL_UI.refresh) window.HERO_HALL_UI.refresh();
    if (window.STATUS_SIDEBAR && window.STATUS_SIDEBAR.refresh) window.STATUS_SIDEBAR.refresh();

    if (window.STORY_UI && window.STORY_UI.render) window.STORY_UI.render();
    toast("已载入测试模板", "测试旅人（Lv.3 游侠）· 雷恩同行（羁绊62 / 残响55）· 含示例 NPC、任务与检定卡！", "success", 4200);
  }

  /* ---------------- 初始化外壳与事件绑定 ---------------- */
  var inited = false;
  function initShell() {
    if (inited) return;
    inited = true;

    // 首页创角大厅按钮
    ["gate-saves","story-saves"].forEach(id=>document.getElementById(id).onclick=()=>openSettingsModal("saves"));
    document.getElementById("gate-api").onclick=()=>openSettingsModal("api");
    var browseBtn = document.getElementById("gate-browse");
    if (browseBtn) browseBtn.onclick = function () {
      closeCreationGate();
      toast("已进入浏览模式", "无需接口即可查看世界地图、图鉴、英灵殿与音乐盒；随时点左侧「创角中心」签约启程。", "info", 3600);
    };
    var quickTestBtn = document.getElementById("gate-quick-test");
    if (quickTestBtn) quickTestBtn.onclick = quickTestStart;
    var enterBtn = document.getElementById("btn-enter-iseria");
    if (enterBtn) enterBtn.addEventListener("click", function () { finishCreationAndEnter(false); });
    var skipBtn = document.getElementById("btn-skip-creation");
    if (skipBtn) skipBtn.addEventListener("click", function () { finishCreationAndEnter(true); });

    // 左侧书签栏：切换右侧常驻功能卷
    document.querySelectorAll("#bookmark-rail .bm-btn[data-pane]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openPane(btn.getAttribute("data-pane"), false);
      });
    });

    // 新旅途（回到全屏原卡创角大厅）
    for(const id of ["gate-new","story-new"]) document.getElementById(id).onclick=startNewJourney;
    var newJourneyBtn = document.getElementById("btn-new-journey");
    if (newJourneyBtn) newJourneyBtn.addEventListener("click", startNewJourney);

    // 右侧常驻栏的展宽 / 收起 / 顶栏开关
    var wideBtn = document.getElementById("btn-cp-wide");
    if (wideBtn) wideBtn.addEventListener("click", function () {
      shellState.paneWide = !shellState.paneWide;
      applyPaneLayout();
    });
    var closeBtn = document.getElementById("btn-cp-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { setPaneVisible(false); });
    var toggleBtn = document.getElementById("btn-toggle-companion");
    if (toggleBtn) toggleBtn.addEventListener("click", function () {
      if (shellState.paneVisible) setPaneVisible(false);
      else openPane(shellState.activePane || "director", true);
    });

    // 设置模态窗
    var setBtn = document.getElementById("btn-open-settings");
    if (setBtn) setBtn.addEventListener("click", function () { openSettingsModal("api"); });
    var apiPill = document.getElementById("btn-api-pill");
    if (apiPill) apiPill.addEventListener("click", function () { openSettingsModal("api"); });

    var modalClose = document.getElementById("modal-close");
    var modalMask = document.getElementById("modal-mask");
    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modalMask) {
      modalMask.addEventListener("click", function (e) {
        if (e.target === modalMask) closeModal();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modalMask && !modalMask.hidden) closeModal();
    });

    // 启动默认直接在右侧 35% 挂载「世界意识 · 导演室」
    if (drawerLayout.matches) setPaneVisible(false);
    else openPane("director", true);
    drawerLayout.addEventListener("change", event=>{
      if (event.matches) setPaneVisible(false);
    });
    const store=getStore();
    let activeId=store.activeChat()?.id;
    store.subscribe(()=>{
      const id=store.activeChat()?.id;
      if(activeId===id)return;
      const previous=activeId;
      activeId=id;
      if(!previous)return;
      // Static map, summary and arena views take a snapshot at mount time.
      if (["atlas","summary","arena"].includes(shellState.activePane)) {
        if (shellState.paneVisible) openPane(shellState.activePane,true);
        else cleanupPaneMount();
      }
    });
  }

  window.VELLUM = {
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    openPane: openPane,
    openDrawer: function (k) { openPane(k, true); },
    closeDrawer: function () { setPaneVisible(false); },
    openCreationGate: openCreationGate,
    closeCreationGate: closeCreationGate,
    isCreationGateOpen: isCreationGateOpen,
    setPendingOpening: setPendingOpening,
    jumpToOpening: jumpToOpening,
    openSettings: openSettingsModal,
    syncHeader: syncHeader,
    initShell: initShell,
    initPanels: initShell,
    syncTopbar: syncHeader,
    renderWing: function () {}
  };
})();
