(() => {
  const {dialog,action}=window.izSeal;
  const make=(tag,cls,text)=>{
    const e=document.createElement(tag);
    e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  const art=window.careerCrest;
  const motifs=[
    [/安全屋/,'gate'],[/临终|死者生前/,'eye'],[/毒|炼药|药剂|调配/,'vial'],[/寒|霜|冰/,'frost'],
    [/旋风|疾|迅|移速/,'wind'],[/野兽|动物|驯/,'paw'],[/召唤|秘法|奥术/,'orb'],[/暗影|潜行|隐匿/,'mask'],
    [/诅咒|束缚|禁锢/,'chain'],[/死亡|亡灵|骸骨/,'skull'],[/锻造|修理/,'anvil'],[/海潮|潮汐/,'trident'],
    [/藤|草|萌芽/,'seed'],[/鲜血|吸血/,'bat'],[/再生|复苏/,'flower'],[/格挡/,'helm'],[/龙/,'dragon'],

    [/安全屋|传送|空间|位移/,'xinLu'],[/看到|探查|察觉|感知|视野/,'探求者之眼'],
    [/回溯|时间|持续/,'custom'],[/盾|甲|格挡|防御|坚韧|韧性/,'armor'],
    [/治疗|恢复|生命|HP|再生/,'heart'],[/火|燃|炎/,'flame'],[/冰|霜|水/,'crystal'],
    [/箭|弓|射/,'bow'],[/剑|斩|武器|攻击|伤害/,'weapon'],[/魔|施法|术式|MP/,'wand'],
    [/光|神|信仰/,'信仰的回响'],[/药|毒|调配|炼金/,'consumable'],[/雷|迅|速度|敏捷/,'bolt'],
    [/幸运|骰|命运/,'coin'],[/暗|影|潜行/,'邪术师'],[/自然|森林|野/,'德鲁伊']
  ];
  const glyph=(text,i=0)=>motifs.find(([re])=>re.test(text))?.[1]||['lamp','scroll','gear','clover','gate','scalesOfLaw','moon','hour','trident','bolt','orb','paw'][i%12];
  function rich(text){
    const p=make('div','folio-copy');
    String(text).split(/((?:每日|每轮|每场战斗|每次|每回合|[+−-])?\d+(?:[.d:]\d+)*(?:%|次|小时|轮|尺|点|秒|分钟|回合)?|[HMS]P|不可叠加|免疫|减半|翻倍)/g)
      .forEach((part,i)=>p.append(i%2?make('mark','',part):part));
    return p;
  }
  function hero(d,key,tone,kicker){
    d.classList.add('folio');
    const h=d.querySelector('header');
    const head=make('div','folio-heading');
    head.append(make('small','',kicker),h.querySelector('h2'),make('span','folio-rule'));
    h.prepend(art(key,tone),head);
    return d.querySelector('article');
  }
  function entry(title,body,key,tone=1,style=''){
    const e=make('section','folio-entry '+style);
    const content=make('div','');
    content.append(make('b','',title),rich(body));
    e.append(art(key,tone),content);
    return e;
  }
  function effects(root,text){
    const [benefits,...penalty]=text.replace(/^效果[：:]/,'').split('代价：');
    const parts=benefits.split(/；|。(?=.{3,})/).map(v=>v.trim()).filter(Boolean);
    parts.forEach((v,i)=>{
      const named=v.match(/^([^：]{2,16})：(.+)$/);
      const title=named?.[1]||(/安全屋/.test(v)?'安全屋 · 传送':/死者生前/.test(v)?'临终视野':parts.length===1?'加护效果':'效果 '+String(i+1).padStart(2,'0'));
      root.append(entry(title,named?.[2]||v,glyph(v,i),i%2?3:1));
    });
    if(penalty.length)root.append(entry('代价',penalty.join('代价：'),'apDespair',2,'folio-cost'));
  }
  function blessing(name,key,tone,group,desc,choose){
    const d=dialog(name);
    effects(hero(d,key,tone,group),desc);
    action(d,'返回',()=>{});
    const confirm=action(d,'选择加护',choose);
    d.showModal();
    return confirm;
  }
  function skillRow(skill,i){
    const row=make('details','folio-node');
    const title=make('summary','');
    const type=skill.d?.match(/^[【\[]([^】\]]{1,10})[】\]]/)?.[1];
    const caption=make('div','folio-node-title');
    caption.append(make('small','','Lv.'+(skill.lvl||1)+(type?'　·　'+type:'')),make('b','',skill.n));
    title.append(art(glyph(skill.n,i),i%5),caption);
    if(skill.c!=null)title.append(make('span','folio-price',skill.c+' SP'));
    row.append(title,rich(skill.d||''));
    row.open=i===0;
    return row;
  }
  function skills(tree){
    tree.querySelectorAll('.jrpg-skill-item').forEach((row,i)=>{
      const cb=row.querySelector('input');
      const desc=row.querySelector('.jrpg-skill-desc');
      const title=desc.previousElementSibling;
      const name=title.firstChild.textContent.trim();
      const icon=glyph(name,i);
      const more=make('button','folio-skill');
      more.type='button';
      more.append(art(icon,i%5),title,make('span','folio-arrow','›'));
      more.onclick=()=>{
        const d=dialog(name);
        const a=hero(d,icon,i%5,'技能树　/　'+(cb.disabled?'尚未解锁':cb.checked?'已学习':'可选技能'));
        a.append(entry('技能效果',desc.textContent,glyph(desc.textContent,i+1),i%5));
        const meta=[...title.querySelectorAll('span')].map(n=>n.textContent).join('　');
        a.append(entry('学习条件',meta,'key',0));
        action(d,'返回',()=>{});
        action(d,cb.disabled?'未解锁':cb.checked?'取消学习':'学习技能',()=>cb.click()).disabled=cb.disabled;
        d.showModal();
      };
      cb.setAttribute('aria-label',name);
      row.replaceChildren(cb,more);
    });
  }
  function traits(root){
    root.querySelectorAll('.jrpg-trait-card,.jrpg-trait-pool-item').forEach((row,i)=>{
      const label=row.querySelector('.jrpg-trait-name,strong');
      if(!label)return;
      const name=label.textContent.replace(/^✦\s*/,'');
      const level=Number(row.querySelector('.jrpg-trait-lvl')?.textContent.match(/\d+/)?.[0]||0);
      const icon=glyph(name,i);
      const pool=row.classList.contains('jrpg-trait-pool-item');
      const body=pool?row.children[1]:row.querySelector('.jrpg-trait-desc');
      const next=row.querySelector('.jrpg-trait-next');
      const levels=row.querySelector('.jrpg-trait-pool-levels');
      const badge=make('button','folio-trait');
      badge.type='button';
      const title=make('div','');
      const track=make('div','folio-track');
      for(let k=0;k<5;k++)track.append(make('i',k<level?'lit':''));
      title.append(make('b','',name),track);
      badge.append(art(icon,i%5),title,make('span','folio-price',level?'Lv.'+level:'未拥有'),make('span','folio-arrow','›'));
      badge.onclick=()=>{
        const d=dialog(name);
        const a=hero(d,icon,i%5,(pool?'职业特性池':'已持有特性')+'　/　'+(level?'Lv.'+level+' · 5 阶':'未拥有'));
        a.append(entry(pool?'特性说明':'当前效果',body.textContent,icon,i%5));
        if(next)a.append(entry('成长预览',next.textContent.replace(/^▸\s*/,''),'bolt',0));
        if(levels)[...levels.children].forEach((line,k)=>{
          const e=make('div','folio-rank'+(k+1===level?' current':''));
          e.append(make('b','','Lv.'+(k+1)),rich(line.textContent.replace(/^Lv\.\d+：/,'')));
          a.append(e);
        });
        action(d,'返回',()=>{});
        const primary=row.querySelector('button[onclick*="upgradeJobTrait"],button[onclick*="unlockTraitFromPool"]');
        if(primary)action(d,primary.textContent,()=>primary.click()).disabled=primary.disabled;
        d.showModal();
      };
      row.prepend(badge);
      label.hidden=true;
      if(levels)levels.hidden=true;
      if(next)next.hidden=true;
      if(pool)body.hidden=true;
      else body.replaceChildren(rich(body.textContent));
    });
  }
  const original=document.getElementById('blessing-detail');
  const selected=make('div','folio-selected');
  original.after(selected);
  const refresh=()=>{
    selected.replaceChildren();
    effects(selected,original.textContent);
    original.hidden=true;
  };
  new MutationObserver(refresh).observe(original,{childList:true,subtree:true,characterData:true});
  refresh();
  window.izFolio={hero,entry,rich,effects,blessing,skillRow,skills,traits};
})();
