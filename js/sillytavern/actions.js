(function(ST){
  // 这里只作可用性预检，结算仍交给回合事务。
  ST.battleChoices=function(v){
    const hero=v?.主角||{},stats=hero.基础状态||{},assets=hero.资产与能力||{};
    const result=[];
    for(const [key,type] of [['角色技能','技能'],['魔法栏','魔法'],['神术栏','神术']]){
      for(const [name,data] of Object.entries(assets[key]||{})){
        if(!name||data?.被动===true||data?.类型==='被动')continue;
        const info=data||{},costs=[];
        if(type==='神术')costs.push(['信仰之池',ST.spellCost(info,info.等级||1)]);
        else for(const k of ['MP','SP']){
          const direct=info['消耗'+k]??info[k+'消耗'];
          const val=direct??(type==='魔法'&&k==='MP'&&Number.isFinite(info.消耗)?info.消耗:null);
          const parsed=String(info.消耗||'').match(new RegExp('(?:^|[ ,，+])'+k+'\\s*[:：]?\\s*(\\d+)(?![.\\d%％])','i'));
          const n=Number(val??parsed?.[1]);
          if(Number.isSafeInteger(n)&&n>0) costs.push([k,n]);
        }
        const blocked=costs.some(([k,n])=>Number.isFinite(stats[k]?.当前)&&stats[k].当前<n);
        result.push({name,type,blocked,cost:costs.map(([k,n])=>(k==='信仰之池'?'信仰':k)+n).join(' + ')||'—'});
      }
    }
    return result;
  };
})(window.ST);
