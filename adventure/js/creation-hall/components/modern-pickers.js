(() => {
  const {button,info,picker,action}=window.izSeal;
  const select=document.querySelector('#cc-blessing-type');
  const box=document.createElement('section');
  box.id='iz-blessing-picker';
  box.innerHTML='<div class="career-tools"><input type="search" placeholder="搜索加护或效果" aria-label="搜索加护"><select aria-label="命格与加护分组"></select></div><div class="seal-grid"></div>';
  const [search,filter]=box.querySelectorAll('input,select');
  const group=o=>(o.parentElement.label||'通用').split(/[（(]/)[0].trim();
  const tone=o=>/残缺|唯一/.test(group(o))?2:/命格/.test(group(o))?3:/神授/.test(group(o))?0:/回响/.test(group(o))?1:4;
  const visible=o=>!o.disabled&&!o.parentElement.disabled&&o.parentElement.style.display!=='none'&&o.style.display!=='none';
  function make(control,o,desc,parent){
    const name=o.textContent.trim().split(/[（(]/)[0].trim();
    const key=o.value==='无'?'无':name;
    const b=button(name,key,tone(o),()=>{
      window.izFolio.blessing(name,key,tone(o),group(o),desc,()=>{
        if(!visible(o)||!control.contains(o)||control.disabled)return;
        parent?.close();
        o.selected=true;
        control.dispatchEvent(new Event('change',{bubbles:true}));
      }).disabled=control.disabled;
    });
    b.setAttribute('aria-pressed',String(o.selected));
    return b;
  }
  function render(){
    const opts=[...select.options].filter(visible);
    const prev=filter.value;
    const groups=[...new Set(opts.map(group))];
    filter.replaceChildren(new Option('全部加护',''),...groups.map(g=>new Option(g,g)));
    if(groups.includes(prev))filter.value=prev;
    const grid=box.lastChild;
    grid.replaceChildren();
    for(const o of opts){
      if(filter.value&&group(o)!==filter.value)continue;
      const desc=o.dataset.desc||o.textContent;
      if((o.textContent+desc).includes(search.value.trim()))grid.append(make(select,o,desc));
    }
    if(!grid.childElementCount)grid.textContent='没有匹配的加护';
  }
  window.izExtraBless=(control,data)=>{
    const slot=button('选择额外加护','gem',3,()=>{
      const {d,grid}=picker('额外加护');
      for(const o of control.options){
        if(!o.value||!visible(o))continue;
        grid.append(make(control,o,data.find(b=>b.id===o.value)?.desc||o.textContent,d));
      }
      action(d,'清空选择',()=>{control.value='';control.dispatchEvent(new Event('change',{bubbles:true}))});
      d.showModal();
    },'secondary-trigger');
    function sync(){
      const o=control.selectedOptions[0];
      slot.firstChild.replaceWith(window.careerCrest(o?.value?o.textContent:'accessory',o?tone(o):3));
      slot.lastChild.textContent=o?.value?o.textContent:'选择额外加护';
    }
    control.before(slot);
    control.hidden=true;
    control.addEventListener('change',sync);
    sync();
  };
  select.before(box);
  select.hidden=true;
  search.oninput=filter.onchange=render;
  select.addEventListener('change',render);
  document.addEventListener('iz-step',e=>{if(e.detail===3)render()});
  new MutationObserver(render).observe(select,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','style','selected']});
  render();
})();
