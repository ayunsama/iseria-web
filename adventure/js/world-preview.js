// Only caller-provided public facts. Recompute from scratch on every inspection.
(function(root) {
  'use strict';
  function replay(input, enabled={relations:true,diplomacy:true,war:true}) {
    const actors=new Map(input.people.map(x=>[x.id,x]));
    const states=new Map(input.states.map(x=>[x.id,x]));
    const edges=new Map(), seen=new Set(), wars=new Map(), reports=new Map(), log=[];
    const pair=(a,b)=>JSON.stringify([a,b].sort());
    const cmp=(a,b)=>a.day-b.day || (a.id<b.id?-1:a.id>b.id?1:0);
    const facts=input.events.filter(e=>e.public===true && e.source && e.id && Number.isInteger(e.day) && e.day<=input.day).sort(cmp);
    for(const e of facts){
      if(seen.has(e.id))continue;
      seen.add(e.id);
      const note=reason=>log.push({day:e.day,id:e.id,source:e.source,reason});
      if(e.kind==='rescue' && enabled.relations){
        const p=actors.get(e.messenger), helper=actors.get(e.helper);
        if(!p?.alive || !helper?.alive || p.id===helper.id)continue;
        const direction=JSON.stringify([p.id,helper.id]);
        edges.set(direction,Math.min(100,(edges.get(direction)??0)+20));
        reports.set(e.id,{from:p.state,to:helper.state,messenger:p.id});
        note(p.name+' 亲历救援，对 '+helper.name+' 的信任提高。消息尚未送达。');
        continue;
      }
      const a=states.get(e.from), b=states.get(e.to);
      if(!a || !b || a===b || !a.contacts.includes(b.id) || !b.contacts.includes(a.id))continue;
      const k=pair(a.id,b.id);
      if(e.kind==='report' && enabled.diplomacy){
        const r=reports.get(e.cause);
        if(!r || r.from!==a.id || r.to!==b.id || !actors.get(r.messenger)?.alive)continue;
        reports.delete(e.cause);
        if(a.escort && b.escort && !wars.has(k)) note(a.name+' 与 '+b.name+' 同意护送使者。');
        else note('使者报告已收到，双方未达成护送协议。');
      }
      if(e.kind==='attack' && enabled.diplomacy && enabled.war && !wars.has(k)){
        if(!e.verified || !e.border || !(a.supply>0 && a.force>b.force) || (e.day < (a.truceUntil??0)) || (e.day < (b.truceUntil??0))){
          note('仅调查袭击，证据、休战或军需条件不允许动员。');continue;
        }
        wars.set(k,{day:e.day,front:e.border,attacker:a.id,supply:a.supply});
        note(a.name+' 因边境袭击动员，尚可调停。');
      }
      const war=wars.get(k);
      if(!war || !enabled.war)continue;
      if(e.kind==='peace' && a.peace && b.peace && enabled.diplomacy){
        wars.delete(k);note('双方接受停火，取消后续进攻。');continue;
      }
      if(e.kind==='cut' && e.border===war.front){war.supply=0;note('补给中断。')}
      if(e.kind==='week' && e.day>=war.day+7 && e.from===war.attacker){
        war.day=e.day;
        if(war.supply>0){war.supply--;note(war.front+' 出现巡逻队，消耗一份补给。')}
        else note(war.front+' 暂停推进，可接取护粮任务。');
      }
    }
    return {log,edges:[...edges],wars:[...wars]};
  }
  function example(day,enabled){
    const common={escort:true,peace:true,supply:2};
    const states=[{...common,id:'albion',name:'阿尔比恩',contacts:['empire'],force:8},
      {...common,id:'empire',name:'奥尔德南',contacts:['albion'],force:6}];
    const people=[{name:'使者',id:'m',alive:true,state:'albion'},{name:'旅人',id:'p',alive:true,state:'empire'}];
    const events=['rescue','report','attack','week','cut','week','peace','week'].map((kind,i)=>({
      id:'demo-'+i,source:'边境推演',public:true,day:[1,2,3,10,11,17,18,25][i],kind,
      helper:'p',messenger:'m',cause:'demo-0',from:'albion',to:'empire',border:'边境',verified:true
    }));
    return {day,states,people,events};
  }
  root.WorldPreview={replay,example};
})(window);
