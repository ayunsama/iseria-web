// 结算只处理当前回合副本。写盘、通知与可选的异步书记官由 store 负责。
(function(ST){
  function normalizePath(path){
    if(typeof path!=='string')return path;
    return path.replace(/^\/主角\/(?=同伴(?:\/|$)|召唤物(?:\/|$)|契约兽(?:\/|$))/,'/')
      .replace(/^(\/(?:同伴|召唤物|契约兽)\/[^/]+)\/(HP|MP|SP)(?=\/|$)/,'$1/基础状态/$2');
  }
  function restIntent(parsed){
    const text=String(parsed.maintextRolled||parsed.maintext||'').replace(/<(战斗结算|NPC思维链|战斗思维链|option)>[\s\S]*?<\/\1>/g,'');
    if(/(?:没有|未能|无法|不能|打算|计划|拒绝|不曾|准备)(?:进行)?(?:长休|短休|祈祷|休息)/.test(text))return '';
    if(/长休|休息一夜|睡到天亮|过了一夜|营地过夜|扎营过夜|一夜无话/.test(text))return '长休';
    if(/短休|小憩|短暂休息|歇息片刻|休息片刻|喘口气/.test(text))return '短休';
    if(/祈祷|祷告/.test(text))return '祈祷';
    return '';
  }
  function validate(v){
    for(const field of [v?.世界,v?.主角,v?.主角?.基础状态,v?.主角?.资产与能力]){
      if(!field||typeof field!=='object'||Array.isArray(field))throw Error('回合数据结构异常，已保留原存档');
    }
    for(const k of ['HP','MP','SP','信仰之池']){
      const bar=v.主角.基础状态[k];
      if(bar==null)continue;
      if(typeof bar!=='object'||Array.isArray(bar)||[bar.当前,bar.最大].some(x=>x!=null&&!Number.isFinite(Number(x))))throw Error(k+' 资源栏异常');
    }
  }
  ST.validateManualVariables=function(v){
    validate(v);
    if (!v.主角.基础属性 || typeof v.主角.基础属性!=="object" || Array.isArray(v.主角.基础属性))
      throw Error("请保留主角基础属性对象");
  };
  ST.settleTurn=function(chat,withUser,fin,chapterList){
    const prior=ST.people.normalize(withUser.variables);
    const parsed=fin.parsed;
    let next=ST.applyVarsPatch(prior,parsed.varsCommands);
    const raw=parsed.unknown?.UpdateVariable;
    let rejected=[];
    if(raw){
      const ops=ST.parseUpdateVariable(raw).ops.map(op=>({...op,path:normalizePath(op.path),from:normalizePath(op.from)}));
      const patch=ST.applyJsonPatch(next,ops);
      next=patch.root;
      rejected=patch.rejected;
    }
    next=ST.people.normalize(next);
    validate(next);
    if(fin.round?.next)ST.mergeRound(prior,fin.round.next,next);
    if(fin.round)ST.applyRoundReport(prior,next,fin.round.text);
    const rest=next.世界.恢复||{};
    if(!rest.类型){
      const intent=restIntent(parsed);
      if(intent)next.世界.恢复={...rest,类型:intent};
    }
    // 同一休息事件只由规则引擎恢复。次数和跨日锚点来自回合前快照。
    const counter=next.世界.恢复;
    if(counter && typeof counter==='object'){
      for(const k of ['短休次数','长休次数','祈祷次数','计日'])counter[k]=prior.世界?.恢复?.[k]??(k==='计日'?'':0);
      const pool=next.主角.基础状态.信仰之池,previous=prior.主角.基础状态.信仰之池;
      if(counter.类型&&pool&&previous&&pool.当前>previous.当前)pool.当前=previous.当前;
    }
    if(prior.$workshop)next.$workshop=ST.clone(prior.$workshop);
    else delete next.$workshop;
    ST.people.identify(next,prior);
    ST.people.reconcile(next,prior);
    if (ST.chapters?.settle) ST.chapters.settle(chat.variables,next,chapterList);
    const ruled=ST.runTurnRules(prior,next,withUser.messages.length);
    validate(ruled.vars);
    const message={id:ST.uuid(),role:'assistant',content:fin.content,timestamp:Date.now(),parsed,
      variablesAfter:ST.clone(ruled.vars),apiUsed:'primary'};
    const finalChat={...withUser,messages:withUser.messages.concat(message),variables:ruled.vars,updatedAt:Date.now(),
      ledgers:ST.turnLedger(withUser.ledgers,prior,ruled.vars)};
    return {finalChat,ruled,rejected};
  };
})(window.ST);
