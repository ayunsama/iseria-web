(function(ST){
  const nations=[
    ['卡兰蒂亚合众城邦','卡兰蒂亚','合众城邦','梅萨利亚港'],
    ['奥尔德南帝国','奥尔德南','帝国'],
    ['乌尔加特汗国','乌尔加特','汗国'],
    ['艾瑟尔邦联','艾瑟尔','邦联'],
    ['希尔凡蒂尔','希尔凡','精灵'],
    ['多尔海姆','多尔'],
    ['涅瑞廷','涅瑞','海妖'],
    ['尼弗海姆','尼弗','极北'],
    ['阿尔比恩王国','阿尔比恩','阿尔比昂','坎特伯里']
  ];
  const alternate=v=>v?.世界?.前传开启||v?.前传DLC||v?.世界?.终焉纪元IF线||v?.终焉纪元IF线;
  ST.siteStatus=(vars,name)=>{
    if(alternate(vars)) return '';
    const state=vars?.$flags?.世界状态;
    if(state?.据点存续?.[name]===false) return '已毁灭';
    const owner=state?.势力控制?.[name];
    return typeof owner==='string' && owner ? '现由'+owner+'控制' : '';
  };
  ST.localContext=(v,book,render,known)=>{
    if(alternate(v)) return [];
    const w=v?.世界 || {}, map=window.ISERIA_MAP;
    const location=[w.当前位置,w.当前地点].filter(Boolean).join(' ');
    if(!location) return [];
    const place=Object.keys(map?.INDEX||{}).filter(k=>location.includes(k)).sort((a,b)=>b.length-a.length)[0];
    const region=map?.REGIONS[map?.INDEX[place]?.region]?.name||'';
    const candidates=nations.flatMap(([name,...aliases])=>[name,...aliases].map(alias=>({name,alias}))).sort((a,b)=>b.alias.length-a.alias.length);
    const country=candidates.find(x=>location.includes(x.alias)&&x.alias.length>=3)||
      candidates.find(x=>region.includes(x.alias))||candidates.find(x=>location.includes(x.alias));
    const out=[];
    const sites=v.$flags?.世界状态;
    for(const name of new Set([...Object.keys(sites?.势力控制||{}),...Object.keys(sites?.据点存续||{})])){
      if(location.includes(name)) out.push('【当前据点】'+name+' · '+ST.siteStatus(v,name));
    }
    if(!country) return out;
    const name=country.name;
    const titles=['势力/'+(name==='乌尔加特汗国'?'乌尔加特':name)+'/历史脉络'];
    if(name==='艾瑟尔邦联') titles.push('势力/艾瑟尔邦联/扩展内容');
    if(name!=='阿尔比恩王国') titles.push('地点/'+name);
    else if(/[东西南北]境/.test(location)) titles.push('地点/'+name+'/'+location.match(/[东西南北]境/)[0]);
    for(const title of titles){
      const entry=book.entries.find(e=>e.comment===title);
      if(!entry) continue;
      const content=render(entry).trim();
      if(content && !known.includes(content) && !out.includes(content)) out.push(content);
    }
    return out;
  };
})(window.ST);
