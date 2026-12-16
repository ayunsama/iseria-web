(function(ST){
  const limits={world:200,items:400,plot:200};
  ST.turnLedger=function(previous,before,after){
    const turn=(Number(previous?.turn)||0)+1;
    const next={characters:{},...previous,turn};
    const extract={world:ST.extractWorldLedger,items:ST.extractItemLedger,plot:ST.extractPlotLedger};
    for(const [key,max] of Object.entries(limits)){
      const rows=previous?.[key]??[];
      if (!Array.isArray(rows)) throw Error('账本格式异常，请先检查存档 '+key);
      next[key]=rows.concat(extract[key](before,after,turn)).slice(-max);
    }
    return next;
  };
  ST.inspectJourney=function(chat){
    const findings=[], ids=new Set(), v=chat.variables||{};
    const rows=chat.messages||[];
    let missing=0;
    for(const m of rows){
      if(!m.id || ids.has(m.id)) findings.push('楼层标识缺失或重复');
      ids.add(m.id);
      if(!m.variablesAfter && m.role==='assistant') missing++;
    }
    if(missing) findings.push(missing+' 个助手楼层缺少快照');
    for(const [key,limit] of Object.entries(limits)){
      const list=chat.ledgers?.[key]??[];
      if(!Array.isArray(list)) findings.push(key+' 账本格式异常');
      else if(list.length>limit || list.some(r=>r?.turn>chat.ledgers?.turn)) findings.push(key+' 账本超限或含未来回合');
    }
    for(const [name,actor] of [['主角',v.主角],...Object.entries(v.同伴||{})]){
      for(const k of ['HP','MP','SP','信仰之池']){
        const bar=actor?.基础状态?.[k]??actor?.[k];
        if(!bar || typeof bar!=='object') continue;
        if(!Number.isFinite(bar.当前)||!Number.isFinite(bar.最大)||bar.当前<0||bar.当前>bar.最大) findings.push(name+' '+k+' 数值异常');
      }
    }
    const unresolved=new Set();
    for(const x of ['伏笔','待回收']) for(const clue of Array.isArray(chat.ledgers?.screenplay?.[x])?chat.ledgers.screenplay[x]:[]) unresolved.add(String(clue).trim());
    return {findings:[...new Set(findings)],floors:rows.length,clues:unresolved.size};
  };
})(window.ST);

// 酒馆正则「只发送最近3楼的变量」仅作用于发送上下文。
window.ST.promptHistory = function(messages){
  return messages.map((m,i)=>{
    if(m.role!=='assistant') return m;
    let content=String(m.content||'').replace(/<(thinking|think|思维链|initvar|Memory|Analysis)>[\s\S]*?<\/\1>|<StatusPlaceHolderImpl\s*\/?>|<首页>|<!--[^]*?-->/gi,'');
    if(i<messages.length-3) content=content.replace(/<(UpdateVariable|vars|JSONPatch)>[\s\S]*?<\/\1>/gi,'');
    return {...m,content};
  }).filter(m=>m.content?.trim());
};

// 每 25 回合保留一个完整流水基点。中间楼层仅保存相对该基点的增量，
// 人物与编剧账保持独立，允许异步更新。缺失基点时拒绝回档。
(function(ST){
  const limits={world:200,items:400,plot:200};
  ST.ledgerFrame=function(messages,ledger){
    if(!ledger || !(ledger.turn%25)) return {ledgersBefore:ST.clone(ledger||null)};
    for(let i=messages.length-1;i>=0;i--){
      const base=messages[i];
      if(base.role!=='user'||!base.ledgersBefore) continue;
      const prior=base.ledgersBefore;
      if(!base.id || ledger.turn<=prior.turn || ledger.turn-prior.turn>=25) break;
      const delta={...ledger};
      for(const [k,max] of Object.entries(limits)){
        if(!Array.isArray(ledger[k])||!Array.isArray(prior[k])) return {ledgersBefore:ST.clone(ledger)};
        delta[k]=ledger[k].filter(r=>r.turn>prior.turn);
        if(JSON.stringify(prior[k].concat(delta[k]).slice(-max))!==JSON.stringify(ledger[k]))
          return {ledgersBefore:ST.clone(ledger)};
      }
      return {ledgerBase:base.id,ledgerDelta:ST.clone(delta)};
    }
    return {ledgersBefore:ST.clone(ledger)};
  };
  ST.readLedgerFrame=function(messages,msg){
    if(!msg.ledgerBase) return msg.ledgersBefore;
    const prior=messages.find(m=>m.id===msg.ledgerBase)?.ledgersBefore;
    if(!prior || !msg.ledgerDelta) return undefined;
    const full={...msg.ledgerDelta};
    for(const [k,max] of Object.entries(limits)){
      if(!Array.isArray(prior[k])||!Array.isArray(full[k])) return undefined;
      full[k]=prior[k].concat(full[k]).slice(-max);
    }
    return full;
  };
})(window.ST);
