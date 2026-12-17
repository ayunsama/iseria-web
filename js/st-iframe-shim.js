/* ============================================================
   同源 iframe 沙箱宿主垫片（注入原版 3.9 状态栏 & 首页创角器）
   将 iframe 内所有 SillyTavern / Mvu / TavernHelper / toastr / eventOn
   调用透明代理至主窗口 window.parent.ST_HOST_BRIDGE
   ============================================================ */
(function () {
  "use strict";
  var B = window.parent && window.parent.ST_HOST_BRIDGE;
  if (!B) {
    console.warn("[st-iframe-shim] 未检测到主窗口 ST_HOST_BRIDGE，降级为空实现");
    return;
  }

  function optIframe(o) {
    return Object.assign({}, o || {}, { _iframe: true });
  }

  window.getAllVariables = function () { return B.getAllVariables({ _iframe: true }); };
  window.getVariables = function (o) { return B.getVariables(optIframe(o)); };
  window.replaceVariables = function (v, o) { return B.replaceVariables(v, optIframe(o)); };
  window.updateVariablesWith = function (fn, o) { return B.updateVariablesWith(fn, optIframe(o)); };
  window.getLastMessageId = function () { return B.getLastMessageId(); };
  window.getChatMessages = function (r, o) { return B.getChatMessages(r, o); };
  window.setChatMessages = function (u, o) { return B.setChatMessages(u, o); };
  window.generateRaw = function (o) { return B.generateRaw(o); };
  window.getWorldbook = function (n) { return B.getWorldbook(n); };
  window.getWorldbookNames = function () { return B.getWorldbookNames(); };
  window.getCharWorldbookNames = function () { return B.getCharWorldbookNames(); };
  window.injectPrompts = function (l, o) { return B.injectPrompts(l, o); };
  window.uninjectPrompts = function (ids) { return B.uninjectPrompts(ids); };
  window.triggerSlash = function (c) { return B.triggerSlash(c); };
  window.eventOn = function (e, cb) { return B.eventOn(e, cb); };
  window.eventOnce = function (e, cb) { return B.eventOnce(e, cb); };
  window.eventEmit = function () { return B.eventEmit.apply(B, arguments); };
  window.eventRemoveListener = function (e, cb) { return B.eventRemoveListener(e, cb); };
  window.getCurrentMessageId = function () { return B.getLastMessageId(); };

  window.Mvu = {
    events: {
      VARIABLE_UPDATE_ENDED: "VARIABLE_UPDATE_ENDED",
      SINGLE_VARIABLE_UPDATED: "SINGLE_VARIABLE_UPDATED"
    },
    getMvuData: function (o) { return B.getMvuData(optIframe(o)); },
    setMvuVariable: function (d, p, v) { return B.setMvuVariable(d, p, v); },
    replaceMvuData: function (d, o) { return B.replaceVariables(d, optIframe(o)); }
  };

  window.toastr = {
    success: function (m, t) { B.toast("success", m, t); },
    error: function (m, t) { B.toast("error", m, t); },
    info: function (m, t) { B.toast("info", m, t); },
    warning: function (m, t) { B.toast("warn", m, t); }
  };

  window.TavernHelper = {
    getAllVariables: window.getAllVariables,
    getVariables: window.getVariables,
    replaceVariables: window.replaceVariables,
    updateVariablesWith: window.updateVariablesWith,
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
