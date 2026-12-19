(() => {
  const art=window.careerCrest;
  function button(label,icon,tone,fn,style='seal-card'){
    const el=document.createElement('button');
    el.type='button';
    el.className=style;
    const title=document.createElement('b');
    title.textContent=label;
    el.append(art(icon,tone),title);
    el.onclick=fn;
    return el;
  }
  function dialog(title){
    const d=document.createElement('dialog');
    d.className='seal-dialog';
    d.setAttribute('aria-label',title);
    d.innerHTML='<header><h2></h2><button type="button" aria-label="关闭">×</button></header><article></article><footer></footer>';
    d.querySelector('h2').textContent=title;
    d.querySelector('button').onclick=()=>d.close();
    d.addEventListener('close',()=>d.remove(),{once:true});
    document.body.append(d);
    return d;
  }
  function action(d,label,fn){
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent=label;
    btn.onclick=()=>{d.close();fn()};
    d.lastChild.append(btn);
    return btn;
  }
  function page(label,icon,tone,group,sections,choose,fn){
    const d=dialog(label);
    const body=window.izFolio.hero(d,icon,tone,group);
    sections.forEach(([title,text,key,color,style])=>{
      if(text)body.append(window.izFolio.entry(title,text,key||icon,color??tone,style));
    });
    action(d,'返回',()=>{});
    const confirm=action(d,choose,fn);
    d.showModal();
    return confirm;
  }
  function info(label,icon,tone,text,choose,fn){
    return page(label,icon,tone,'档案',[['详情',text]],choose,fn);
  }
  function picker(label){
    const d=dialog(label);
    const grid=d.querySelector('article');
    grid.className='seal-grid';
    return {d,grid};
  }
  window.izSeal={button,page,info,action,picker,dialog};
  document.querySelectorAll('.scenario-card,.dlc-sc-card').forEach((el,i)=>{
    const key=el.dataset.sc||el.dataset.pqSc||el.dataset.apSc;
    const name=el.querySelector('.sc-name').textContent.replace(/^[^一-龥]+/,'');
    const meta=el.querySelector('.sc-meta');
    const line=el.querySelector('.sc-line');
    const tone=[0,1,4,2,3,0,0,1,2,3,3,2,0][i];
    const apply=el.onclick;
    el.onclick=null;
    el.removeAttribute('onclick');
    const b=button(name.split(' · ')[0],key,tone,()=>{
      const sc=window.izStoryPreview(key);
      const period=key==='custom'?'圣光历 '+sc.year+' 年 · 自由时间线':meta.firstChild.textContent.trim();
      const sections=[['剧本引子',line.textContent,'story',0],['时局梗概',sc?.intro,'book',1],
        ['往事',sc?.past,'history',0],['后续脉络',sc?.future,'horizon',3]];
      const confirm=page(name,key,tone,period,sections,'应用剧本',()=>apply.call(el));
      if(sc?.tension!=null){
        const meter=document.createElement('meter');
        meter.max=100;
        meter.value=sc.tension;
        meter.setAttribute('aria-label','紧张度');
        const head=confirm.closest('dialog').querySelector('.folio-heading');
        head.append('紧张度 '+sc.tension,meter);
      }
    });
    const tag=document.createElement('small');
    tag.textContent=meta.firstChild.textContent.trim();
    b.append(tag);
    el.classList.add('seal-story');
    el.append(b);
    const sync=()=>b.setAttribute('aria-pressed',String(el.classList.contains('sc-active')));
    new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:['class']});
    sync();
  });
})();
