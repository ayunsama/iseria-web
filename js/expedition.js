// Pure projections of one save. No timers, storage, network or RNG.
(function (root) {
  'use strict';
  const key = (...fields) => JSON.stringify(fields);
  const era = v => v?.终焉纪元IF线 || v?.世界?.终焉纪元IF线 ? '终焉' :
    v?.前传DLC || v?.世界?.前传开启 ? '前传' : '正史';
  function people(v) {
    const byId = new Map();
    for (const [group, list] of [['同伴',v.同伴],['主要NPC',v.主要NPC],['家族',v.家族?.成员],
      ['旧同伴',v.主角?.同伴],['召唤物',v.召唤物],['契约兽',v.契约兽]]) {
      for (const [name,p] of Object.entries(list || {})) {
        if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
        const id = root.ST.people?.id(p) ?? String(p.人物ID ?? p.id ?? p.ID ?? '').trim();
        const ref = id ? key('id',id) : key('local',group,name);
        const actor = byId.get(ref) || {id, name:p.姓名 || p.名字 || name, sources:[], values:{}};
        actor.sources.push(group);
        for (const field of ['好感度','关系','存亡']) {
          if (p[field] != null && !Object.hasOwn(actor.values,field)) actor.values[field]=p[field];
        }
        byId.set(ref,actor);
      }
    }
    return byId;
  }
  function faction(name) {
    const hits = (root.IseriaJournal?.flags || []).filter(f =>
      [f.id,f.name,...(f.alias || [])].includes(name) || (f.kind===1 && f.name===String(name).replace(/(?:王国|帝国|合众城邦|邦联|汗国)$/,"")));
    return hits.length===1 ? hits[0].id : null;
  }
  function inspect(chat) {
    const v=chat?.variables || {}, timeline=era(v), roster=[...people(v).values()];
    const events=new Map(), warnings=new Set(), ids=new Set();
    const scope=key(chat?.id ?? null,timeline);
    let prev;
    function add(source,type,subject,before,after) {
      const id=key(scope,source,type,subject);
      if(events.has(id)) return;
      events.set(id,{id,source,type,subject,before,after});
    }
    for(const [i,m] of (chat?.messages || []).entries()) {
      const next=m?.variablesAfter;
      if(!next || era(next)!==timeline) {prev=null;continue}
      const source=m.id!=null ? '消息/'+m.id : '旧楼层/'+(i+1);
      if(ids.has(source)){warnings.add('重复快照 '+source);continue}
      ids.add(source);
      const actors=people(next);
      if(prev){
        for(const [ref,a] of actors){
          const old=prev.actors.get(ref);
          if(!a.id || !old)continue;
          for(const [field,to] of Object.entries(a.values)){
            const from=old.values[field];
            if(from!=null && from!==to)add(source,field,a.name+' #'+a.id,from,to);
          }
        }
        if(timeline==='正史'){
          const control=x=>x?.$flags?.世界状态?.势力控制 || {};
          for(const [site,to] of Object.entries(control(next))){
            const from=control(prev.next)[site];
            if(from!=null && from!==to)add(source,'控制权',site,from,to);
          }
        }
      }
      prev={next,actors};
    }
    for(const a of roster){
      if(!a.id) warnings.add(a.name+' · '+a.sources.join('/')+' 缺人物 ID，仅在本页显示');
    }
    const names=new Map();
    for(const a of roster)names.set(a.name,(names.get(a.name)||0)+1);
    for(const [name,count] of names)if(count>1)warnings.add(name+' · 同名 '+count+' 人，按 ID 分列');
    const sites=timeline==='正史'?Object.entries(v.$flags?.世界状态?.势力控制 || {}).map(([site,owner])=>({site,owner,id:faction(owner)})):[];
    const logs=new Set();
    for(const entry of chat?.ledgers?.world || []){
      const id=key(scope,entry.eventId??entry.id??[entry.turn,entry.date,entry.loc,entry.changes]);
      if(logs.has(id))warnings.add('疑似重复世界账 · 第 '+entry.turn+' 回合');
      logs.add(id);
    }
    return {scope,timeline,roster,sites,events:[...events.values()].reverse(),warnings:[...warnings]};
  }
  function encounter(message) {
    if(message?.role!=='assistant')return null;
    const raw=String(message.content || '');
    const clean=(root.ST.stripThoughts ? root.ST.stripThoughts(raw) : raw)
      .replace(/```[\s\S]*?(?:```|$)/g,'').replace(/<(pp|think|thinking|sum|UpdateVariable)>[\s\S]*?<\/\1>/gi,'');
    const head=clean.match(/(?:^|\n|<maintext>)[ \t]*(?:#{1,4}[ \t]*)?(?:⚔️?[ \t]*战斗轮|【战斗开始】|⚔️?[ \t]*战斗开始)/);
    if(!head || /战斗结束\s*结果/.test(clean.slice(head.index)))return null;
    const body=clean.slice(head.index);
    const panels=[...body.matchAll(/<enemy_data>([\s\S]*?)<\/enemy_data>/gi)];
    if(!panels.length && !/敌人[:：]\s*\[?[^\]\n]+?\]?\s*HP\s*\[?\d+\s*[\/|]\s*\d+/i.test(body) && message.apiUsed!=='battle-trigger')return null;
    return {body:body.trimStart(),enemies:panels.map(m=>m[1].match(/\[名称\s*\|\s*([^\]]+)/)?.[1] || '未标名')};
  }
  root.Expedition={inspect,encounter,era,faction};
})(window);
