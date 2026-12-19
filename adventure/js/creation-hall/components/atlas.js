(() => {
  const {button,page,dialog,action}=window.izSeal;
  const {hero,entry,rich}=window.izFolio;
  const art=window.careerCrest;
  const byId=id=>document.getElementById(id);
  const syncs=[];
  const sync=()=>syncs.forEach(fn=>fn());
  const fields=[
    ['gender','性别','heart'],['race','种族血脉','shield'],['hybrid','混血组合','crystal'],
    ['identity-preset','身份背景','quill'],['faith','灵魂信仰','信仰的回响'],['location','降临地点','xinLu']
  ];
  function motif(text,fallback){
    const match=[[/龙|炎|火/,'flame'],[/法|魔导|术士/,'wand'],[/林|精灵|森/,'德鲁伊'],[/矮人|锻|矿/,'axe'],
      [/兽|狼|狩/,'猎人'],[/海|港|岛|船/,'xinLu'],[/圣|光|翼/,'信仰的回响'],[/战|兵|骑士/,'sword'],
      [/商|金|赌/,'coin'],[/神|祭/,'祭司'],[/帝|王|贵/,'legendary'],[/遗迹|先民|机/,'gear'],[/暗|影|夜/,'邪术师']];
    return match.find(([re])=>re.test(text))?.[1]||fallback;
  }
  const available=o=>o&&!o.matches(':disabled')&&!o.closest('[hidden]:not(select)')&&
    o.style.display!=='none'&&o.parentElement.style.display!=='none'&&
    !(o.parentElement.id.startsWith('apocalypse-')&&!byId('enable-apocalypse-dlc').checked);
  const label=o=>o.textContent.trim().replace(/^[^一-龥A-Za-z0-9]+/,'').replace(/\s*--$/,'');
  for(const [key,title,icon] of fields){
    const select=byId('cc-'+key);
    const trigger=button(title,icon,1,open,'atlas-slot');
    select.before(trigger);
    select.classList.add('atlas-source');
    const locked=()=>select.disabled||select.classList.contains("jrpg-locked-select");
    function refresh(){
      const o=select.selectedOptions[0];
      const text=available(o)?label(o):'选择'+title;
      trigger.disabled=locked();
      if(trigger.lastChild.textContent!==text){
        trigger.firstChild.replaceWith(art(window.izOriginIcon(key,o,text,motif(text,icon)),1));
        trigger.lastChild.textContent=text;
      }
    }
    syncs.push(refresh);
    new MutationObserver(refresh).observe(select,{attributes:true,childList:true,subtree:true,attributeFilter:['disabled','selected','style','hidden','class']});
    function open(){
      const d=dialog(title);
      const body=hero(d,icon,1,'旅人档案');
      const search=document.createElement('input');
      search.type='search';
      search.placeholder='搜索'+title+'或分组';
      search.className='atlas-search';
      const grid=document.createElement('div');
      grid.className='atlas-choices';
      function filter(){
        grid.replaceChildren();
        let last='';
        for(const o of select.options){
          if(!available(o))continue;
          const text=label(o);
          const group=o.parentElement.label||'';
          if(!(text+group).toLowerCase().includes(search.value.trim().toLowerCase()))continue;
          if(group&&group!==last){
            const h=document.createElement('h3');
            h.textContent=group;
            grid.append(h);
          }
          last=group;
          const parts=text.split(/\s+—\s+|\s+[(（]/);
          const b=button(parts[0],window.izOriginIcon(key,o,text,motif(text,icon)),o.index%5,()=>{
            if(locked()||!available(o)||!select.contains(o))return;
            d.close();
            select.selectedIndex=o.index;
            for(const type of ['input','change'])select.dispatchEvent(new Event(type,{bubbles:true}));
            sync();
          },'atlas-choice');
          const desc=key==='identity-preset'&&o.value&&!o.value.startsWith('__')?o.value:parts.slice(1).join(' · ').replace(/[)）]$/,'');
          if(desc)b.append(rich(desc));
          b.setAttribute('aria-pressed',String(o.selected));
          grid.append(b);
        }
        if(!grid.childElementCount)grid.append(entry('未找到匹配项','请换一个关键词。','book'));
      }
      search.oninput=filter;
      if(select.options.length>6)body.append(search);
      body.append(grid);
      filter();
      action(d,'返回',()=>{});
      d.showModal();
      search.focus();
    }
  }
  ['change','iz-step','iz-dlc-sync','DOMContentLoaded'].forEach(type=>document.addEventListener(type,sync));
  sync();
  byId('iz-era-brief').parentElement.hidden=true;
  document.querySelectorAll('#content1 .jrpg-opening-btn').forEach((b,i)=>{
    const key='opening-'+i;
    const apply=b.onclick;
    b.querySelector('.open-icon').replaceWith(window.izPlate(i));
    b.onclick=()=>{
      const name=b.querySelector('.open-name').textContent;
      const confirm=page(name,key,i%5,'命运的起点 · 0'+(i+1),[['开场故事',b.querySelector('.open-desc').textContent,'book',0]],'应用开场',()=>{
        apply.call(b);
        sync();
      });
      confirm.closest('dialog').querySelector('article').prepend(window.izPlate(i));
    };
  });
  document.querySelectorAll('#content2 .jrpg-attr-name').forEach((el,i)=>{
    el.prepend(art(['tusks','wind','heart','orb','探求者之眼','flower'][i],i%5));
  });
  for(const id of ['circuit','talent']){
    const icons=id==='circuit'?['chain','bolt','crystal','wand','元素的神授','frost']:['seed','grain','scroll','lamp','orb','legendary'];
    const selector=byId(id+'-selector');
    if(!selector.querySelector('.selected'))selector.querySelector('input:checked')?.closest('label').classList.add('selected');
    selector.querySelectorAll('label').forEach((el,i)=>{
      const desc=el.querySelector('.circuit-desc');
      const name=el.querySelector('input').nextSibling;
      const heading=document.createElement('b');
      heading.textContent=name.textContent.replace(/^[^一-龥]+/,'').trim();
      name.replaceWith(heading);
      el.prepend(art(icons[i],[1,0,4,1,3,2][i]));
      desc.replaceChildren(rich(desc.textContent));
      el.tabIndex=0;
      el.onkeydown=e=>{if(e.target===el&&['Enter',' '].includes(e.key)){e.preventDefault();el.click()}};
    });
  }
  // Move the live controls together so preset locks and change listeners stay intact.
  const profile=byId('cc-name').closest('.jrpg-grid-3');
  const lineage=byId('cc-race').closest('.jrpg-grid-2');
  profile.classList.add('atlas-profile');
  lineage.classList.add('atlas-lineage');
  const title=document.createElement('h3');
  title.textContent='旅人档案';
  const growth=byId('cc-age-grow').closest('label');
  growth.classList.add('atlas-growth');
  profile.prepend(title);
  profile.append(byId('cc-level').parentElement,growth,byId('cc-apprentice-note'));
  for(const [id,symbol,tone] of [['name','quill',0],['age','hour',3],['level','legendary',4]]){
    const input=byId('cc-'+id);
    input.parentElement.querySelector('label').htmlFor=input.id;
    const field=document.createElement('div');
    field.className='atlas-inscribed';
    input.before(field);
    field.append(art(symbol,tone),input);
  }
  const gender=byId('cc-gender').parentElement;
  gender.querySelector('label').htmlFor='atlas-gender';
  gender.querySelector('button').id='atlas-gender';
  const ai=byId('npc-ai-prompt');
  const form=ai.parentElement;
  const add=document.querySelector('button[onclick="addCustomNpc()"]');
  const head=add.parentElement;
  const choices=document.createElement('div');
  choices.className='atlas-paths';
  byId('npc-grid').previousElementSibling.before(head.parentElement);
  head.before(choices);
  window.izStyleCompanions=container=>{
    for(const box of container.querySelectorAll('.jrpg-custom-companion-box')){
      box.querySelectorAll('summary').forEach((summary,i)=>{
        summary.textContent=summary.textContent.replace(/^[^一-龥]+/,'');
        summary.prepend(art(['book','sword','bag'][i],i+1));
      });
      const rank=box.querySelector('select');
      if(!rank)continue;
      const slot=button(rank.value,'legendary',rank.selectedIndex,()=>{
        const d=dialog('伙伴等阶');
        const body=hero(d,'legendary',0,'同行者档案');
        const grid=document.createElement('div');
        grid.className='atlas-choices';
        for(const o of rank.options){
          const b=button(o.textContent,['shield','crystal','sword','flame','legendary'][o.index],o.index,()=>{
            d.close();
            rank.value=o.value;
            slot.lastChild.textContent=o.textContent;
            slot.firstChild.replaceWith(art('legendary',o.index));
            rank.dispatchEvent(new Event('change',{bubbles:true}));
          },'atlas-choice');
          b.setAttribute('aria-pressed',String(o.selected));
          grid.append(b);
        }
        body.append(grid);
        action(d,'返回',()=>{});
        d.showModal();
      },'atlas-slot');
      rank.classList.add('atlas-source');
      rank.before(slot);
    }
  };
  window.izStyleCompanions(byId('custom-npc-container'));
  head.hidden=true;
  form.classList.add('atlas-ai');
  form.hidden=true;
  form.firstElementChild.textContent='伙伴构想';
  const manual=button('自定义伙伴','quill',0,()=>{
    add.click();
    const box=byId('custom-npc-container').lastElementChild;
    box?.querySelector('input')?.focus();
  },'atlas-slot');
  const generate=button('AI 生成伙伴','wand',3,()=>{
    form.hidden=!form.hidden;
    generate.setAttribute('aria-expanded',String(!form.hidden));
    if(!form.hidden)ai.focus();
  },'atlas-slot');
  generate.setAttribute('aria-expanded','false');
  choices.append(manual,generate);
  byId('custom-npc-empty').textContent='尚未创建伙伴';
  document.querySelectorAll('#npc-grid .jrpg-npc-detail-toggle button').forEach(b=>{
    const card=b.closest('.jrpg-npc-card');
    const zone=card.querySelector('.jrpg-npc-detail-zone');
    const show=b.onclick;
    if(!zone||!show)return;
    b.textContent='查看档案';
    b.onclick=()=>{
      show.call(b);
      const d=dialog(card.querySelector('.jrpg-npc-name').textContent);
      const body=hero(d,'shield',1,'同行者档案');
      body.append(entry('人物小传',card.querySelector('.jrpg-npc-desc').textContent,'quill',0));
      const data=zone.cloneNode(true);
      data.removeAttribute('id');
      data.className='atlas-record';
      data.style.display='block';
      zone.style.display='none';
      body.append(data);
      action(d,'返回',()=>{});
      const cb=card.querySelector('input[type=checkbox]');
      if(cb)action(d,cb.checked?'移出队伍':'招募伙伴',()=>cb.click()).disabled=cb.disabled;
      d.showModal();
    };
  });
})();
