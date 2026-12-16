(function (ST) {
  const groups = ['同伴','契约兽','召唤物'];
  const valid = x => x && typeof x === 'object' && !Array.isArray(x);
  const id = x => String(x?.人物ID ?? x?.id ?? x?.ID ?? '').trim();
  const dead = x => x.alive === false || /已故|死亡|去世|阵亡/.test([x.状态,x.存亡].join(' '));
  // 旧档在主角下保存队伍。仅迁移工作副本，保留原始历史快照。
  function normalize(source) {
    const v = ST.clone(source);
    if (!valid(v.主角)) return v;
    for (const group of groups) {
      const old = v.主角[group];
      if (!valid(old)) continue;
      const root = v[group] ||= {};
      if (!valid(root)) continue;
      for (const [name,actor] of Object.entries(old)) {
        if (!valid(actor) || ['__proto__','constructor','prototype'].includes(name)) continue;
        let key = name;
        if (Object.hasOwn(root,key) && id(actor) && id(root[key]) && id(actor)!==id(root[key])) {
          key = name+'#'+id(actor);
          actor.姓名 ||= name;
        }
        root[key] = {...actor,...root[key]};
      }
      delete v.主角[group];
    }
    for (const group of groups) for (const actor of Object.values(v[group]||{})) {
      if (!valid(actor)) continue;
      for (const k of ['HP','MP','SP']) {
        if (!valid(actor[k]) || !Number.isFinite(actor[k].当前)) continue;
        const st = actor.基础状态 ||= {};
        if (!valid(st)) continue;
        if (!st[k] || (!st[k].最大 && actor[k].最大>0)) st[k] = actor[k];
        if (valid(st[k]) && Number.isFinite(st[k].当前)) delete actor[k];
      }
    }
    return v;
  }
  // 明确 ID 优先。旧档只补齐无歧义、无身份冲突的人物资料，敌人不参与关联。
  function reconcile(v, before) {
    const rows = [];
    for (const box of ['同伴','主要NPC','家族']) {
      const entries = x => box==='家族' ? x?.家族?.成员 : x?.[box];
      for (const [key,x] of Object.entries(entries(v)||{})) {
        if (valid(x)) rows.push({box,x,name:x.姓名||key,prior:entries(before)?.[key]});
      }
    }
    const seen = new Set();
    for (const row of rows) {
      if (seen.has(row)) continue;
      const links = rows.filter(r => id(row.x) ? id(r.x)===id(row.x) : !id(r.x) && r.name===row.name);
      if (links.length<2 || new Set(links.map(r=>r.box)).size!==links.length) continue;
      if (!id(row.x) && ['身份','种族','性别'].some(k=>new Set(links.map(r=>r.x[k]).filter(Boolean)).size>1)) continue;
      links.forEach(r=>seen.add(r));
      for (const field of ['好感度','关系','身份','存亡']) {
        const known = links.filter(r=>r.x[field]!=null && r.x[field]!=='' && typeof r.x[field]!=='object');
        const changed = known.filter(r=>r.prior && r.x[field]!==r.prior[field]);
        const values = new Set((changed.length ? changed : known).map(r=>r.x[field]));
        if (values.size!==1) continue;
        for (const r of links) {
          if (r.x[field]==null || r.x[field]==='' || (changed.length && id(row.x) && field==='好感度')) r.x[field]=[...values][0];
        }
      }
    }
    return v;
  }
  function names(key,x){
    const other=x.别名??x.基础信息?.别名;
    const aliases=Array.isArray(other)?other:typeof other==='string'?other.split(/[、,，/]/):[];
    return [...new Set([key,x.姓名,x.基础信息?.姓名,id(x),...aliases].filter(Boolean).map(n=>String(n).trim()))];
  }
  function identify(v,prior){
    const rows=[];
    for(const box of [...groups,'主要NPC','敌人','家族']){
      const get=s=>box==='家族'?s?.家族?.成员:s?.[box];
      for(const [key,x] of Object.entries(get(v)||{})){
        if(!valid(x)) continue;
        const prev=get(prior)?.[key];
        if(!id(x)&&id(prev)) x.人物ID=id(prev);
        rows.push({box,key,x,name:x.姓名||x.基础信息?.姓名||key});
      }
    }
    const bucket=new Map();
    for(const r of rows){
      const namespace=['同伴','家族','主要NPC'].includes(r.box)?'人物':r.box;
      const key=JSON.stringify([namespace,r.name]);
      if(!bucket.has(key))bucket.set(key,[]);
      bucket.get(key).push(r);
    }
    for(const entries of bucket.values()){
      const known=new Set(entries.map(r=>id(r.x)).filter(Boolean));
      const conflict=known.size>1||new Set(entries.map(r=>r.box)).size!==entries.length||
        ['身份','种族','性别'].some(k=>new Set(entries.map(r=>r.x[k]||r.x.基础信息?.[k]).filter(Boolean)).size>1);
      // 同名无佐证时保留独立身份。新档生成的 ID 随回合快照持久化。
      const shared=!conflict && entries.length>1 && ['身份','出生年月日'].some(k=>entries.every(r=>r.x[k]&&r.x[k]===entries[0].x[k]));
      const common=shared?([...known][0]||ST.uuid()):null;
      for(const {x} of entries) if(!id(x)) x.人物ID=common||ST.uuid();
    }
    return v;
  }
  ST.people = {normalize,reconcile,dead,names,identify};
})(window.ST);
