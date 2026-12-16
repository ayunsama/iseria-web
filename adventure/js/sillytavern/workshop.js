(function(ST){
  const files={物品:'items.json',DLC:'dlc.json',英灵:'spirits.json',开局:'scenarios.json'};
  const plain=x=>!!x && typeof x==='object' && !Array.isArray(x);
  function requireName(x){
    if(typeof x!=='string'||!x.trim()||['__proto__','prototype','constructor'].includes(x.trim())) throw Error('名称无效');
    return x.trim();
  }
  function read(s){
    return JSON.parse(s,(k,v)=>{
      if(['__proto__','prototype','constructor'].includes(k)) throw Error('数据键不合法');
      return v;
    });
  }
  async function parse(filesIn){
    const filesByName=new Map(Array.from(filesIn,f=>[f.name,f]));
    async function get(name){
      const f=filesByName.get(name);
      if(!f || f.size>2000000) throw Error('请选择 '+name+'（最大 2 MB）');
      return read(await f.text());
    }
    const meta=await get('manifest.json'),type=meta.类型;
    if(!Object.hasOwn(files,type)) throw Error('当前支持物品、DLC、英灵、开局');
    const data=await get(files[type]), rows=Array.isArray(data)?data:[data];
    if(!rows.length||!rows.every(plain)) throw Error('数据格式错误');
    const keys={物品:'物品名',英灵:'名称',开局:'开局名'};
    if(type==='DLC'&&(rows.length!==1||!plain(rows[0].世界覆盖??{}))) throw Error('世界覆盖须为对象');
    if(type!=='DLC') for(const x of rows) requireName(x[keys[type]]);
    return {name:requireName(meta.名称),version:String(meta.版本||'1.0'),type,rows,enabled:false,index:0};
  }
  // 启停只影响新旅途。进入存档的是已解析的数据及版本，不挂接外部运行时。
  function apply(initial,mods=[],custom=false){
    const active=mods.filter(x=>x.enabled&&(custom||x.type!=='开局'));
    if(!active.length) return initial;
    const v=ST.clone(initial),a=v.主角,bag=a.资产与能力.物品栏;
    const used=new Set(), installed=[],rules=[];
    function claim(k){
      if(used.has(k)) throw Error('模组重复修改 '+k);
      used.add(k);
    }
    function add(item){
      const name=requireName(item.物品名);
      if(Object.hasOwn(bag,name)) throw Error('背包已有同名物品 '+name);
      const qty=Number(item.数量??item.交易与物理属性?.数量??1);
      if(!Number.isSafeInteger(qty)||qty<1) throw Error('物品数量无效');
      bag[name]={...item,数量:qty,面板效果:item.面板效果||item.基础属性||{},附加词条:item.附加词条||item.词条与机制?.词条效果||{}};
    }
    for(const m of active){
      const x=m.rows[m.index];
      installed.push({名称:m.name,版本:m.version,类型:m.type});
      if(m.type==='物品') m.rows.forEach(add);
      if(m.type==='DLC'){
        for(const key of Object.keys(x.世界覆盖||{})) claim('世界/'+key);
        v.世界=ST.deepMerge(v.世界,x.世界覆盖||{});
        if(x.变量更新规则补充) rules.push(String(x.变量更新规则补充));
      }
      if(m.type==='英灵'){
        claim('英灵');
        if(!['','无','未契约'].includes(v.英灵?.名称||'')) throw Error('已有英灵契约，请禁用冲突模组');
        const power=Number(x.初始残响之力??0);
        if(!Number.isFinite(power)||power<0||power>100)throw Error('英灵残响无效');
        v.英灵={名称:requireName(x.名称),状态:x.初始状态||'沉睡',残响之力:power,描述:x.描述||''};
      }
      if(m.type==='开局'){
        claim('开局');
        if(x.初始地点){
          for(const field of ['当前地点','当前位置']){claim('世界/'+field);v.世界[field]=String(x.初始地点);}
        }
        for(const n of x.初始物品||[]) add({物品名:n});
        for(const n of x.初始任务||[]) a.任务[requireName(n)]={状态:'进行中'};
        for(const [k,val] of Object.entries(x.初始属性||{})){
          if(!['力量','体质','敏捷','智力','感知','魅力'].includes(k)||!Number.isFinite(val)) throw Error('初始属性无效');
          a.基础属性[k]=val;
        }
        const jobs=x.初始职业||[];
        if(jobs.length&&!jobs.includes(Object.keys(a.基础状态.职业信息)[0])) throw Error('请在创建大厅选择开局职业 '+jobs.join('、'));
        rules.push(x.开局名+' · '+(x.描述||''));
      }
    }
    v.$workshop={已安装MOD:installed,规则:rules};
    return v;
  }
  ST.workshop={parse,apply};
})(window.ST);
