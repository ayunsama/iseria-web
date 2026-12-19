(() => {
  const select = document.querySelector('#cc-class');
  const board = document.createElement('section');
  board.id='iz-job-artboard';
  board.innerHTML='<div class="career-tools"><input type="search" placeholder="搜索职业或定位" aria-label="搜索职业"><select aria-label="职业系别"></select></div><div class="career-grid"></div>';
  const [search,filter] = board.querySelectorAll('input,select');
  const grid = board.lastChild;
  const modal = document.createElement('dialog');
  modal.id='iz-job-detail';
  modal.setAttribute('aria-labelledby','career-name');
  document.body.append(modal);
  const art=window.careerCrest;
  const available=o=>o.value && !o.hidden && o.style.display!=='none' &&
    o.parentElement.style.display!=='none' && (!o.matches('.apocalypse-class') || document.querySelector('#enable-apocalypse-dlc').checked);
  function preview(o,target,picker){
    const secondary=target!==select;
    const base=[...select.options].find(item=>item.value===o.value)||o;
    const info=window.izCareerInfo(o.value);
    const {growth,requirement,skills}=info;
    modal.innerHTML='<header><div><h2 id="career-name"></h2><p></p><strong></strong><p class="career-warning"></p></div><button aria-label="关闭">×</button></header><section></section><footer><button>返回图鉴</button><button>确认主修</button></footer>';
    modal.firstChild.prepend(art(o.value));
    const q=s=>modal.querySelector(s);
    q('h2').textContent=o.value;
    q('p').textContent=base.textContent.trim().replace(o.value,'').trim();
    q('strong').textContent=[(growth.HP||base.dataset.hp)&&'HP '+(growth.HP||'d'+base.dataset.hp),growth.SP && 'SP '+growth.SP,growth.MP && 'MP '+growth.MP, '技能点 '+(growth.sp??base.dataset.sp??0)].filter(Boolean).join('  ·  ');
    q('.career-warning').textContent=o.disabled?'当前身份不可选':requirement.failDetails;
    const list=q('section');
    if(!skills.length)list.textContent='该职业没有预设技能。';
    skills.forEach((skill,i)=>list.append(window.izFolio.skillRow(skill,i)));
    const metrics=q('strong');
    const parts=metrics.textContent.split('  ·  ');
    metrics.replaceChildren(...parts.map(text=>{
      const value=document.createElement('span');
      value.textContent=text;
      return value;
    }));
    q('header button').onclick=q('footer button').onclick=()=>modal.close();
    const confirm=q('footer button:last-child');
    if(secondary){
      confirm.textContent='确认兼职 '+target.id.slice(-1);
      q('footer button').textContent='返回兼职图鉴';
    }
    confirm.disabled=o.disabled||(!secondary&&!requirement.meets)||target.disabled;
    confirm.onclick=()=>{
      modal.close();
      if(!target.contains(o)||!available(o)||o.disabled||target.disabled)return;
      picker?.close();
      o.selected=true;
      target.dispatchEvent(new Event('change',{bubbles:true}));
      render();
    };
    modal.showModal();
    list.scrollTop=0;
  }
  function card(o,target,picker){
      const b=document.createElement('button');
      b.type='button';
      b.className='iz-job-art-card';
      b.setAttribute('aria-pressed',String(o.selected));
      b.setAttribute('aria-haspopup','dialog');
      const label=document.createElement('strong');
      label.textContent=o.value;
      b.append(art(o.value),label);
      b.onclick=()=>preview(o,target,picker);
      return b;
  }
  const syncSlots=window.mountSecondaryCareers({available,card});
  function render(){
    const options=[...select.options].filter(available);
    const group=o=>o.parentElement.label?.split(' ')[0]||'通用';
    const current=filter.value;
    filter.replaceChildren(new Option('全部系别',''),...[...new Set(options.map(group))].map(x=>new Option(x,x)));
    filter.value=[...filter.options].some(o=>o.value===current)?current:'';
    grid.replaceChildren();
    for(const o of options){
      if(filter.value && group(o)!==filter.value || !o.textContent.includes(search.value.trim()))continue;
      grid.append(card(o,select));
    }
    if(!grid.childElementCount)grid.textContent='没有匹配的职业';
    const avatar=document.querySelector('.izwb-avatar');
    if(avatar)avatar.replaceChildren(select.value?art(select.value):'✦');
    syncSlots();
  }
  search.oninput=filter.onchange=render;
  select.addEventListener('change',render);
  document.addEventListener('iz-step',render);
  new MutationObserver(render).observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','style','hidden']});
  select.before(board);
  select.hidden=true;
  render();
})();
