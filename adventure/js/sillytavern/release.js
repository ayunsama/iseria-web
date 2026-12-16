// 正式卡资源只在导入时解析，旅途内永远使用独立副本。
(function(ST){
  const original = window.ISERIA.OPENINGS.slice();
  ST.installOpenings = rows => {
    if (!Array.isArray(rows) || rows.length!==9 ||
        !rows.every(r=>r.text && r.initial?.世界?.日期 && r.initial?.主角?.基础状态?.HP)) throw Error('开场数据不完整');
    const list = rows.map((row,i)=>{
      const meta = original[i===6 ? 7 : i];
      const content = {...meta,...row,id:'op'+(i+1),no:i+1,badge:'3.9 · '+(i+1),options:[],
        inventory:Object.keys(row.initial.主角.资产与能力.物品栏 || {}),art:meta.id};
      if (i===7) Object.assign(content,{name:'圣剑召唤 · 最后的防线',desc:'圣光历1510年，莫尔加纳海峡。大陆联军在绝境长城防线举行召唤仪式。',art:'op4'});
      return content;
    });
    // 旧版手工选项、行囊和翼民剧情保留为单独入口。
    window.ISERIA.OPENINGS = list.concat(original.map(o=>({...o,id:'legacy-'+o.id,art:o.id,badge:'经典 Web · '+o.no,legacy:true})));
  };
  ST.releaseStart = (opening,name)=>{
    const init=ST.clone(opening.initial);
    const v=ST.deepMerge(ST.initialStatData(),init);
    const info=v.主角.基础信息;
    if (!info.姓名 || info.姓名==='{{user}}') info.姓名=name;
    return ST.people.normalize(v);
  };
  ST.installPreset51=async function(state,update){
    const title='伊瑟利亚专属预设 5.1';
    if (state.presets.some(p=>p.builtinVersion==='5.1'||p.name===title)) return;
    const response=await fetch('data/preset51.json');
    if (!response.ok) throw Error('5.1 资源不可用');
    const raw=await response.json();
    if (raw.prompts?.length!==102 || !raw.prompt_order?.length) throw Error('5.1 预设不完整');
    const active=state.presets.find(p=>p.id===state.settings.activePresetId);
    let activate=!active && !state.presets.some(p=>p.name?.includes('专属预设'));
    if (active?.name==='伊瑟利亚专属预设 4.7') {
      const old=await fetch('data/iseria-preset.json');
      activate=old.ok && JSON.stringify(active.settings)===JSON.stringify(await old.json());
    }
    const next={...ST.importPreset(raw),id:ST.uuid(),name:title,builtinVersion:'5.1',createdAt:Date.now(),updatedAt:Date.now()};
    await ST.savePreset(next);
    state.presets=state.presets.concat(next);
    if (activate) await update({activePresetId:next.id});
  };
})(window.ST);
