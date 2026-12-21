/* ============================================================
   SillyTavern Web — 主/次 API 路由 + SSE 流式读取
   对照 tavernlike@3.0.0 api-router.ts / useApiRouter.ts
   ============================================================ */
(function (ST) {
  "use strict";

  ST.createApiRouter = function (settings, deps) {
    deps = deps || {};
    var fetchImpl = deps.fetch || window.fetch.bind(window);
    var useSecondary = !!(settings.secondary && settings.secondary.enabled);

    function targetFor(task) {
      if (!useSecondary) return "primary";
      return task === "story" ? "primary" : "secondary";
    }
    function endpointFor(target) {
      if (target === "secondary" && settings.secondary) {
        return { baseUrl: settings.secondary.baseUrl, apiKey: settings.secondary.apiKey, model: settings.secondary.model };
      }
      return { baseUrl: settings.baseUrl, apiKey: settings.apiKey, model: settings.model };
    }
    function waitWithAbort(ms, signal) {
      return new Promise(function (resolve, reject) {
        if (signal && signal.aborted) return reject(new Error("已停止"));
        var t = setTimeout(function () {
          if (signal) signal.removeEventListener("abort", onAbort);
          resolve();
        }, ms);
        function onAbort() {
          clearTimeout(t);
          reject(new Error("已停止"));
        }
        if (signal) signal.addEventListener("abort", onAbort, { once: true });
      });
    }
    function isRetryableStatus(st) {
      return st === 429 || st === 502 || st === 503 || st === 504;
    }
    async function callOnce(target, body, signal, onRetry) {
      var ep = endpointFor(target);
      var maxRetries = 2;
      var lastErr = null;
      for (var attempt = 0; attempt <= maxRetries; attempt++) {
        if (signal && signal.aborted) throw new Error("已停止");
        var ctrl = new AbortController();
        function cancel() { ctrl.abort(); }
        if (signal) {
          if (signal.aborted) cancel();
          else signal.addEventListener("abort", cancel, { once: true });
        }
        var timer = setTimeout(function () { ctrl.abort(); }, settings.timeout || 60000);
        try {
          var res = await fetchImpl(String(ep.baseUrl || "").replace(/\/$/, "") + "/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + (ep.apiKey || "") },
            body: JSON.stringify(Object.assign({}, body, { model: ep.model })),
            signal: ctrl.signal
          });
          if (!isRetryableStatus(res.status) || attempt >= maxRetries) {
            return res;
          }
          var ra = parseFloat(res.headers && res.headers.get && res.headers.get("retry-after"));
          var waitMs = (isFinite(ra) && ra > 0) ? Math.min(6000, Math.max(800, ra * 1000)) : (1500 * Math.pow(2, attempt));
          try { res.body && res.body.cancel && res.body.cancel(); } catch (_) {}
          if (typeof onRetry === "function") {
            try { onRetry({ attempt: attempt + 1, maxRetries: maxRetries, status: res.status, waitMs: waitMs, target: target }); } catch (_) {}
          }
          await waitWithAbort(waitMs, signal);
        } catch (err) {
          lastErr = err;
          if (signal && signal.aborted) throw err;
          if (attempt >= maxRetries) throw err;
          var netWait = 1500 * Math.pow(2, attempt);
          if (typeof onRetry === "function") {
            try { onRetry({ attempt: attempt + 1, maxRetries: maxRetries, status: "网络波动", waitMs: netWait, target: target }); } catch (_) {}
          }
          await waitWithAbort(netWait, signal);
        } finally {
          clearTimeout(timer);
          if (signal) signal.removeEventListener("abort", cancel);
        }
      }
      throw lastErr || new Error("接口请求失败");
    }
    async function call(task, payload, signal, onRetry) {
      var target = targetFor(task);
      if (target === "secondary") {
        try {
          var res = await callOnce("secondary", payload, signal, onRetry);
          if (!res.ok) throw new Error("secondary HTTP " + res.status);
          return { targetUsed: "secondary", response: res };
        } catch (e) {
          if (signal && signal.aborted) throw e;
          var r2 = await callOnce("primary", payload, signal, onRetry);
          return { targetUsed: "primary", response: r2 };
        }
      }
      var r = await callOnce("primary", payload, signal, onRetry);
      return { targetUsed: "primary", response: r };
    }
    return { targetFor: targetFor, call: call, timeout: settings.timeout || 60000 };
  };

  /** SSE 流式：逐 delta 回调 onChunk */
  ST.sendStream = async function(router,args) {
    if (!args.tools) return streamOnce(router,args);
    // 启用工具时先收齐该次响应，工具请求的中间文本不得进入游戏正文或变量结算。
    const messages=args.messages.slice();
    for(let round=0;round<=3;round++){
      const calls=new Map();
      let text='';
      const res=await streamOnce(router,{...args,messages,definitions:round<3?args.tools.tools:null,
        onChunk:delta=>text+=delta,
        onTools:parts=>parts.forEach((part,i)=>{
          const k=part.index??i;
          if(!calls.has(k)) calls.set(k,{id:'',type:'function',function:{name:'',arguments:''}});
          const call=calls.get(k);
          if(part.id) call.id=part.id;
          call.function.name+=part.function?.name||'';
          call.function.arguments+=part.function?.arguments||'';
        })
      });
      if(args.signal?.aborted) throw Error('已停止');
      if(!calls.size){if(text) args.onChunk(text);return res;}
      if(round===3 || calls.size>8) throw Error('本回合工具请求超限');
      messages.push({role:'assistant',content:text||null,tool_calls:[...calls.values()]});
      for(const call of calls.values()){
        if(!call.id) throw Error('工具请求缺少标识');
        let content;
        try {
          content=await args.tools.execute(call.function.name,JSON.parse(call.function.arguments||'{}'));
          if(content.length>16000) content='{"error":"请缩小查询范围"}';
        } catch(e){content='{"error":"工具参数无法解析"}';}
        messages.push({role:'tool',tool_call_id:call.id,content});
      }
    }
  };
  async function streamOnce(router, args) {
    var task = args.task, messages = args.messages, onChunk = args.onChunk, onTarget = args.onTarget, signal = args.signal;
    /* 采样参数（temperature / top_p / presence_penalty / max_tokens）由「叙事偏好」给出，
       卡里是 1.01 / 0.5 / 60000，网页默认按端点能接受的值发。 */
    var payload = Object.assign({}, args.sampling || {}, { messages: messages, stream: true });
    if(args.definitions) payload.tools=args.definitions;
    var callRes = await router.call(task, payload, signal, args.onRetry);
    if (onTarget) onTarget(callRes.targetUsed);
    var response = callRes.response;
    if (!response.ok) {
      var errText = "";
      // HTTP 错误正文也可能挂起，只读取有限的诊断信息，遵守取消和超时。
      const reader=response.body?.getReader();
      if(reader){
        const decoder=new TextDecoder();
        const cancel=()=>reader.cancel().catch(()=>{});
        const timer=setTimeout(cancel,router.timeout||60000);
        signal?.addEventListener("abort",cancel,{once:true});
        try {
          while(errText.length<300 && !signal?.aborted){
            const part=await reader.read();
            if(part.done)break;
            errText+=decoder.decode(part.value.subarray(0,1200),{stream:true});
          }
          errText=errText.slice(0,300);
        }catch(e){ /* 保留 HTTP 状态 */ }
        finally {clearTimeout(timer);signal?.removeEventListener("abort",cancel);cancel();}
      }
      if(signal?.aborted)throw Error("已停止");
      if(args.definitions && [400,422].includes(response.status) && /tools?|function.call/i.test(errText))
        return streamOnce(router,{...args,definitions:null});
      throw new Error("HTTP " + response.status + (errText ? " · " + errText : ""));
    }
    var full = "";
    function accept(json) {
      if (json.error) throw new Error(json.error.message || "接口返回错误");
      var choice = (json.choices || [])[0] || {};
      if (choice.finish_reason==="length") throw Error("模型回复达到长度上限，请调整输出长度后重试");
      if (choice.finish_reason==="content_filter") throw Error("接口已过滤本次回复");
      const toolCalls=(choice.delta || choice.message)?.tool_calls;
      if(toolCalls?.length && args.onTools) args.onTools(toolCalls);
      var delta = (choice.delta || choice.message || {}).content || choice.text;
      if (typeof delta === "string" && delta) { full += delta; onChunk(delta); }
    }
    if (!response.body) {
      accept(await response.json());
      return { full: full };
    }
    var reader = response.body.getReader();
    var decoder = new TextDecoder();
    var buf = "", jsonBody = "", timedOut = false;
    var isJson = /application\/(?:[\w.+-]+\+)?json\b/i.test(response.headers && response.headers.get("content-type") || "");
    function cancel() { reader.cancel().catch(function () {}); }
    function consume(line) {
      var str = line.trim();
      if (!str || str[0] === ":") return false;
      if (str[0] === "{" || isJson) { isJson = true; jsonBody += line + "\n"; return false; }
      if (!/^data:/.test(str)) return false;
      var data = str.slice(5).trim();
      if (data === "[DONE]") return true;
      if (data) accept(JSON.parse(data));
      return false;
    }
    if (signal) signal.addEventListener("abort", cancel, { once: true });
    try {
      for (;;) {
        if (signal && signal.aborted) throw new Error("已停止");
        var timer = setTimeout(function () { timedOut = true; cancel(); }, router.timeout || 60000);
        var step;
        try { step = await reader.read(); } finally { clearTimeout(timer); }
        if (timedOut) throw new Error("等待接口数据超时");
        if (signal && signal.aborted) throw new Error("已停止");
        buf += step.done ? decoder.decode() : decoder.decode(step.value, {stream:true});
        var lines = buf.split(/\r\n|\n|\r/);
        buf = step.done ? "" : lines.pop();
        for (var i=0; i<lines.length; i++) {
          if (consume(lines[i])) return {full:full};
        }
        if (step.done) break;
      }
      if (jsonBody) accept(JSON.parse(jsonBody));
      return { full: full };
    } finally {
      if (signal) signal.removeEventListener("abort", cancel);
      cancel();
    }
  };
})(window.ST);
