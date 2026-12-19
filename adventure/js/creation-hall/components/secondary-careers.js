(() => {
  const dialog=document.createElement('dialog');
  dialog.id='iz-secondary';
  dialog.setAttribute('aria-labelledby','secondary-title');
  dialog.innerHTML='<header><h2 id="secondary-title"></h2><button type="button" aria-label="关闭兼职图鉴">×</button></header><input type="search" aria-label="搜索兼职" placeholder="搜索职业或属性"><section class="career-grid"></section><footer><button type="button">清空兼职</button><button type="button">取消</button></footer>';
  document.body.append(dialog);
  const search=dialog.querySelector('input');
  const grid=dialog.querySelector('section');
  const clear=dialog.querySelector('footer button');
  dialog.querySelector('header button').onclick=dialog.querySelector('footer button:last-child').onclick=()=>dialog.close();

  window.mountSecondaryCareers=({available,card})=>{
    const slots=[1,2].map(index=>{
      const control=document.getElementById('cc-subclass'+index);
      const trigger=document.createElement('button');
      trigger.type='button';
      trigger.className='secondary-trigger';
      trigger.setAttribute('aria-haspopup','dialog');
      control.before(trigger);
      control.hidden=true;
      function draw(){
        const name=control.value;
        trigger.disabled=control.disabled;
        trigger.setAttribute('aria-label','兼职 '+index+' '+(name||'选择职业'));
        trigger.innerHTML='<strong></strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" fill="none" stroke-width="2"/></svg>';
        trigger.firstChild.textContent=name||'选择兼职';
        if(name)trigger.prepend(window.careerCrest(name));
        else trigger.insertAdjacentHTML('afterbegin','<svg class="socket" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#e9c888"><circle cx="32" cy="32" r="26" stroke-dasharray="2 3"/><path d="M32 9 55 32 32 55 9 32Z"/><path d="M32 22V42M22 32H42" stroke-width="2"/></svg>');
      }
      trigger.onclick=()=>{
        dialog.querySelector('h2').textContent='兼职 '+index;
        search.value='';
        const filter=()=>{
          grid.replaceChildren();
          for(const o of control.options){
            if(!available(o)||!o.textContent.includes(search.value.trim()))continue;
            grid.append(card(o,control,dialog));
          }
          if(!grid.childElementCount)grid.textContent='没有匹配的职业';
          grid.scrollTop=0;
        };
        search.oninput=filter;
        clear.disabled=!control.value;
        clear.onclick=()=>{
          dialog.close();
          control.value='';
          control.dispatchEvent(new Event('change',{bubbles:true}));
        };
        filter();
        dialog.showModal();
      };
      return {control,draw};
    });
    function sync(){
      slots.forEach(slot=>slot.draw());
      const main=document.querySelector('#cc-class').value;
      const summary=document.querySelector('#izwb-selection');
      if(summary)summary.textContent=[main?'主修 · '+main:'尚未选择主修',...slots.map(({control},i)=>control.value?'兼职 '+(i+1)+' · '+control.value:'')].filter(Boolean).join('  /  ');
    }
    const observer=new MutationObserver(sync);
    slots.forEach(({control})=>observer.observe(control,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','style']}));
    document.addEventListener('change',sync);
    sync();
    return sync;
  };
})();
