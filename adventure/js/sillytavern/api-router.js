/* ============================================================
   SillyTavern Web — 主/次 API 路由 + SSE 流式读取
   对照 tavernlike@3.0.0 api-router.ts / useApiRouter.ts
   ============================================================ */
(function (ST) {
  "use strict";

  // One endpoint definition for story, connection checks and supporting agents.
  ST.modelEndpoint = function (api, secondary) {
    const target = secondary && api.secondary;
    const baseUrl = target?.baseUrl || api.baseUrl || "";
    const shared = !target || baseUrl.replace(/\/+$/, "") === (api.baseUrl || "").replace(/\/+$/, "");
    return {
      provider: shared ? api.provider || "openai" : "openai",
      baseUrl, model:target?.model || api.model,
      apiKey:target?.apiKey || (shared ? api.apiKey : "") || ""
    };
  };

  ST.modelRequest = function (ep, body) {
    const provider = ep.provider, model = ep.model || "";
    const endpoint = new URL(ep.baseUrl || "/", globalThis.location?.href);
    const base = endpoint.pathname.replace(/\/+$/, "").replace(/\/(chat\/completions|messages|models)$/,"");
    const headers = {"Content-Type":"application/json"};
    if (provider !== "gemini" && provider !== "anthropic") {
      endpoint.pathname = (base || "/v1") + "/chat/completions";
      headers.Authorization = "Bearer " + (ep.apiKey || "");
      return {url:endpoint.href,headers,body:JSON.stringify({...body,model})};
    }
    const gemini = provider === "gemini", system=[], rows=[], calls = new Map();
    const textPart = text => gemini ? {text} : {type:"text",text};
    for (const msg of body.messages || []) {
      const content = String(msg.content ?? "");
      if (msg.role === "system" || msg.role === "developer") { if(content)system.push(content); continue; }
      const role = msg.role === "assistant" ? (gemini ? "model" : "assistant") : "user";
      const parts = [];
      if (msg.role === "tool") {
        const fn = calls.get(msg.tool_call_id);
        parts.push(gemini ? {functionResponse:{id:fn.geminiId,name:fn.name,response:{result:content}}}
          : {type:"tool_result",tool_use_id:msg.tool_call_id,content});
      } else if (content) parts.push(textPart(content));
      for (const call of msg.tool_calls || []) {
        const fn=call.function;
        let args={};
        try { const parsed=JSON.parse(fn.arguments || "{}"); if(parsed && typeof parsed==="object" && !Array.isArray(parsed)) args=parsed; } catch (_) { /* malformed tool JSON is reported to the tool loop */ }
        calls.set(call.id,{...fn,geminiId:call.geminiId});
        parts.push(gemini ? {functionCall:{id:call.geminiId,name:fn.name,args},thoughtSignature:call.thoughtSignature}
          : {type:"tool_use",id:call.id,name:fn.name,input:args});
      }
      if (!parts.length) continue;
      if (rows.at(-1)?.role===role) rows.at(-1).parts.push(...parts);
      else rows.push({role,parts});
    }
    if (!rows.length || rows[0].role!=="user") rows.unshift({role:"user",parts:[textPart("请按上述规则继续。")]});
    const defs = body.tools?.map(t=>t.function);
    let payload;
    if (gemini) {
      const method = body.stream ? "streamGenerateContent" : "generateContent";
      endpoint.pathname = (base || "/v1beta")+"/models/"+encodeURIComponent(model.replace(/^models\//,""))+":"+method;
      if (body.stream) endpoint.searchParams.set("alt","sse");
      headers["x-goog-api-key"] = ep.apiKey;
      payload = {contents:rows,generationConfig:{temperature:body.temperature,topP:body.top_p,maxOutputTokens:body.max_tokens}};
      if (system.length) payload.systemInstruction = {parts:[{text:system.join("\n\n")}]};
      if (defs?.length) payload.tools = [{functionDeclarations:defs.map(d=>({
        name:d.name,description:d.description,parametersJsonSchema:d.parameters
      }))}];
    } else {
      endpoint.pathname = (base || "/v1")+"/messages";
      headers["x-api-key"]=ep.apiKey;
      headers["anthropic-version"]="2023-06-01";
      headers["anthropic-dangerous-direct-browser-access"]="true";
      payload={model,messages:rows.map(r=>({role:r.role,content:r.parts})),
        max_tokens:body.max_tokens || 8192,stream:!!body.stream,
        temperature:body.temperature == null ? undefined : Math.min(1, Math.max(0, body.temperature))};
      if(system.length) payload.system=system.join("\n\n");
      if(defs?.length) payload.tools=defs.map(d=>({name:d.name,description:d.description,input_schema:d.parameters}));
    }
    return {url:endpoint.href,headers,body:JSON.stringify(payload)};
  };

  function decodeReply(json, provider) {
    if (json.error) throw Error(json.error.message || "接口返回错误");
    if (provider !== "gemini" && provider !== "anthropic") {
      const reason=json.choices?.[0]?.finish_reason;
      if (reason==="length") throw Error("模型回复达到长度上限，请调整输出长度后重试");
      if (reason==="content_filter") throw Error("接口已过滤本次回复");
      return json;
    }
    const candidate=json.candidates?.[0];
    const stop=candidate?.finishReason || json.stop_reason || json.delta?.stop_reason;
    if (stop==="MAX_TOKENS" || stop==="max_tokens") throw Error("模型输出超长，请调整篇幅后重试");
    if (json.promptFeedback?.blockReason || (stop && !["STOP","end_turn","stop_sequence","tool_use"].includes(stop)))
      throw Error("模型提前结束："+(json.promptFeedback?.blockReason || stop));
    const parts=candidate?.content?.parts || json.content || [json.content_block || json.delta || {}];
    const calls=[];
    let content="";
    for (const part of parts) {
      if (!part.thought && !part.type?.includes("thinking") && part.text) content+=part.text;
      if (part.functionCall) {
        const fn=part.functionCall;
        calls.push({id:fn.id || ST.uuid(),geminiId:fn.id,type:"function",thoughtSignature:part.thoughtSignature,
          function:{name:fn.name,arguments:JSON.stringify(fn.args || {})}});
      }
      if (part.type==="tool_use") calls.push({index:json.index,id:part.id,type:"function",
        function:{name:part.name,arguments:json.type==="content_block_start"?"":JSON.stringify(part.input || {})}});
      if (part.type==="input_json_delta") calls.push({index:json.index,function:{arguments:part.partial_json}});
    }
    return {choices:[{message:{role:"assistant",content,tool_calls:calls}}]};
  }

  ST.requestModelMessage = async function(ep,body,timeout=60000) {
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),timeout);
    try {
      const {url,...request}=ST.modelRequest(ep,{...body,stream:false});
      const response=await fetch(url,{...request,method:"POST",signal:ctrl.signal});
      if(!response.ok) throw Error("HTTP "+response.status+" · "+(await response.text()).slice(0,200));
      const msg=decodeReply(await response.json(),ep.provider).choices?.[0]?.message;
      if(!msg) throw Error("模型响应结构异常");
      return msg;
    } finally { clearTimeout(timer); }
  };

  ST.requestAuxiliary = async function(api,body,model) {
    const useSecondary = api.secondary?.enabled;
    for (const secondary of useSecondary ? [true,false] : [false]) {
      const ep=ST.modelEndpoint(api,secondary);
      if(model && secondary)ep.model=model;
      if(!ep.apiKey && secondary)continue;
      if(!ep.apiKey || !ep.baseUrl)throw Error("未配置模型接口");
      try { return await ST.requestModelMessage(ep,body,api.timeout||60000); }
      catch(e) { if(!secondary)throw e; }
    }
  };

  ST.createApiRouter = function (settings, deps) {
    deps = deps || {};
    var fetchImpl = deps.fetch || window.fetch.bind(window);
    var useSecondary = !!(settings.secondary?.enabled && ST.modelEndpoint(settings,true).apiKey);

    function targetFor(task) {
      if (!useSecondary) return "primary";
      return task === "story" ? "primary" : "secondary";
    }
    function endpointFor(target) {
      return ST.modelEndpoint(settings,target === "secondary");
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
          const {url,...request}=ST.modelRequest(ep,body);
          var res = await fetchImpl(url, {...request,method:"POST",signal:ctrl.signal});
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
    function result(targetUsed,response) {
      const provider = endpointFor(targetUsed).provider;
      return {targetUsed,response,provider};
    }
    async function call(task, payload, signal, onRetry) {
      var target = targetFor(task);
      if (target === "secondary") {
        try {
          var res = await callOnce("secondary", payload, signal, onRetry);
          if (!res.ok) {
            res.body?.cancel?.().catch(()=>{});
            throw new Error("secondary HTTP " + res.status);
          }
          return result("secondary",res);
        } catch (e) {
          if (signal && signal.aborted) throw e;
          var r2 = await callOnce("primary", payload, signal, onRetry);
          return result("primary",r2);
        }
      }
      var r = await callOnce("primary", payload, signal, onRetry);
      return result("primary",r);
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
        onTools:(parts,provider)=>parts.forEach((part,i)=>{
          // Gemini 分帧发出完整调用。OpenAI、Claude 则按索引拼接同一调用的参数片段。
          const k=provider==="gemini" ? part.id : part.index??i;
          if(!calls.has(k)) calls.set(k,{id:'',type:'function',function:{name:'',arguments:''}});
          const call=calls.get(k);
          if(part.id) call.id=part.id;
          if(part.geminiId) call.geminiId=part.geminiId;
          if(part.thoughtSignature)call.thoughtSignature=part.thoughtSignature;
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
    function accept(raw) {
      const json=decodeReply(raw,callRes.provider);
      var choice = (json.choices || [])[0] || {};
      const toolCalls=(choice.delta || choice.message)?.tool_calls;
      if(toolCalls?.length && args.onTools) args.onTools(toolCalls,callRes.provider);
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
      if (str[0] === "{" || (isJson && !str.startsWith("data:"))) { isJson = true; jsonBody += line + "\n"; return false; }
      if (!/^data:/.test(str)) return false;
      var data = str.slice(5).trim();
      if (data === "[DONE]") return true;
      if (data) {
        const parsed=JSON.parse(data);
        accept(parsed);
        if (callRes.provider==="anthropic" && parsed.type==="message_stop") return true;
      }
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
