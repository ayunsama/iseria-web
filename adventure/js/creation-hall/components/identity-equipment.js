(() => {
  const {button,picker,info}=window.izSeal;
  const panel=document.querySelector('#content5');
  const summary=document.createElement('div');
  summary.id='seal-budget';
  summary.innerHTML='<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="38" stroke="#4c5561"/><circle cx="45" cy="45" r="38" pathLength="100" stroke="#eac37c" transform="rotate(-90 45 45)"/><text x="45" y="52" text-anchor="middle"></text></svg><div aria-live="polite"><b></b><p></p><small>等级 × 5 · 清空或换职业重置</small></div>';
  panel.prepend(summary);
  const tabs=[...panel.querySelectorAll('[id^="eq-tab-"]')];
  const row=document.querySelector('#job-tab-row');
  tabs[0].parentElement.classList.add('seal-tabs');
  tabs.forEach((tab,i)=>{
    const key=tab.id.slice(7);
    const name=tab.textContent.replace(/^[^一-龥]+/,'').trim();
    tab.textContent=name;
    tab.prepend(window.careerCrest(key==='custom'?'craft':key,[2,1,3,4,0,0,1][i]));
  });
  function symbol(item,category){
    const name=(item.sub||'')+item.name;
    for(const [pattern,key] of [
      [/布衣|长袍|皮衣|轻衣|斗篷/,'tunic'],[/盔|帽|头冠/,'helm'],[/鳞|锁子/,'scales'],[/药剂|药水/,'vial'],[/草|种子/,'seed'],[/粮|面包/,'grain'],[/绳|链/,'chain'],[/灯|火把/,'lamp'],[/钥匙/,'key'],[/地图|卷轴/,'scroll'],[/锻|铁砧/,'anvil'],[/戒|指环/,'band'],
      [/弓|弩/,'bow'],[/斧|锤/,'axe'],[/杖|法器/,'wand'],[/书|典|卷/,'book'],
      [/匕|短剑/,'斥候'],[/剑|刀/,'sword'],[/盾/,'shield'],[/长枪|矛/,'战团武士'],
      [/机械|机魂|构装/,'gear'],[/药|剂/,'consumable'],[/晶|宝石/,'crystal'],[/戒|指环/,'ring']
    ])if(pattern.test(name))return key;
    return category;
  }
  window.izShop={
    budget(max,spent){
      const left=Math.max(0,max-spent);
      summary.querySelector('circle+circle').setAttribute('stroke-dasharray',(max?100*left/max:0)+' 100');
      summary.querySelector('text').textContent=left;
      summary.querySelector('b').textContent='剩余 '+left+' 点';
      summary.querySelector('p').textContent='已花费 '+spent+'　/　总计 '+max;
    },
    jobs(list,selected){
      const current=list.find(j=>j.id===selected)||list[0];
      const b=button(current.name+'　·　切换职业',current.name,undefined,()=>{
        const {d,grid}=picker('浏览职业装备');
        for(const job of list){
          const opt=button(job.name,job.name,undefined,()=>{d.close();window.switchEquipJob(job.id)});
          opt.setAttribute('aria-pressed',String(job.id===selected));
          grid.append(opt);
        }
        d.showModal();
      },'secondary-trigger');
      row.replaceChildren(b);
    },
    category(key){
      tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.id==='eq-tab-'+key)));
    },
    items(container,items,category){
      if(!items.length)return;
      const list=container.firstElementChild;
      list.className='seal-items';
      [...list.children].forEach((el,i)=>{
        const item=items[i];
        const title=el.firstElementChild;
        const foot=el.lastElementChild;
        const key=symbol(item,category);
        const tone=category==='legendary'?0:({普通:1,精良:4,稀有:3})[item.rank]??2;
        const stats=Object.entries(item.stats||{}).filter(([,v])=>v!=null&&v!=='');
        const powers=[...Object.entries(item.affixes?.词条效果||{}),...Object.entries(item.affixes?.特殊机制||{})];
        const sections=[['装备说明',item.desc||item.brief,'book',0],
          ['装备属性',stats.map(([k,v])=>k+'  '+v).join('\n'),'shield',1],
          ...powers.map(([k,v])=>[k,String(v),'crystal',3]),['来历',item.lore,'quill',0]];
        const rank=document.createElement('small');
        rank.textContent=Array.from(title.children,n=>n.textContent.replace(/[\[\]]/g,'')).join(' · ')||item.rank;
        const b=button(item.name,key,tone,()=>{
          const buy=foot.querySelector('button');
          window.izSeal.page(item.name,key,tone,rank.textContent,sections,buy?'购买 · '+item.cost+' 点':'点数不足',()=>buy?.click()).disabled=!buy;
        },'seal-product');
        b.append(rank);
        const tags=document.createElement('span');
        tags.className='atlas-tags';
        for(const [k,v] of stats){
          const tag=document.createElement('span');
          tag.textContent=k+' '+(k==='防御值'&&Number(v)>0?'+':'')+v;
          tags.append(tag);
        }
        b.append(tags);
        for(const text of [item.brief||item.desc,...powers.map(([k,v])=>k+' · '+v)]){
          if(text)b.append(window.izFolio.rich(text));
        }
        el.replaceChildren(b,foot);
      });
    }
  };
  window.izInitShop();
})();
