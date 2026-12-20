window.bindContract=function(frame){
  frame.addEventListener('load',()=>{
    const w=frame.contentWindow,d=w.document,$=id=>d.getElementById(id);
    d.addEventListener('click',e=>{
      if(!e.target.closest('.izwb-submit,.jrpg-submit,.jrpg-commit-btn'))return;
      e.preventDefault();e.stopImmediatePropagation();
      document.getElementById('btn-enter-iseria').click();
    },true);
    const race=$('cc-race');
    if(race && !race.value){
      race.value='人类';
      race.dispatchEvent(new w.Event('change',{bubbles:true}));
    }
    const body=$('cjc-body'),style=$('cjc-style');
    if(!body||!style)return;
    const css=d.createElement('style');
    css.textContent=`
    #cjc-body{padding:16px;background:#fbf4df;border:1px solid #c4a270;border-radius:10px}
    #cjc-body .jrpg-grid-2{display:block}
    #cjc-body input,#cjc-body textarea{width:100%;box-sizing:border-box;padding:12px}
    #cjc-body label span,#cjc-style,#cjc-generate+span{display:none!important}
    #cjc-body .paths,#cjc-tree{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
    #cjc-body .paths button,#cjc-tree article{border:1px solid #c6a46b;background:#fffaf0;border-radius:8px;text-align:left;padding:10px;color:#513824;line-height:1.6;font:14px serif}
    #cjc-body .paths button[aria-pressed=true]{background:#214841;color:#ffe3a1;box-shadow:inset 0 0 0 3px #214841,inset 0 0 0 4px #bb985b}
    #cjc-body small{display:block;font:12px/1.7 sans-serif;margin-top:5px}
    #cjc-generate,#equip-career{background:#753827!important;color:#ffefc7!important;border-radius:6px;border:1px solid #bc9457;padding:10px!important;cursor:pointer}
    @media(max-width:450px){#cjc-tree{grid-template-columns:1fr}}`;
    d.head.append(css);
    const paths=d.createElement('div');paths.className='paths';style.after(paths);
    for(const [i,o] of [...style.options].entries()){
      const b=d.createElement('button');b.type='button';b.textContent=['◈ 均衡','⚔ 近战','✧ 奥术','☀ 祈祷'][i]+' · '+o.value;
      const detail=d.createElement('small');detail.textContent=o.textContent.split('(').pop().replace(')','');b.append(detail);
      b.onclick=()=>{style.value=o.value;style.dispatchEvent(new w.Event('change',{bubbles:true}))};paths.append(b);
    }
    function mark(){[...paths.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===style.selectedIndex))}
    style.addEventListener('change',mark);mark();
    $('cjc-generate').textContent='铸造职业 · 生成 1–20 级技能';
    const tree=d.createElement('div');tree.id='cjc-tree';body.append(tree);
    const equip=d.createElement('button');equip.id='equip-career';equip.type='button';equip.hidden=true;body.append(equip);
    new w.MutationObserver(()=>{
      const status=$('cjc-status'),name=$('cjc-job-name').value.trim();
      if(!status.textContent.includes('已生成'))return;
      const skills=w.generatedVariantSkills?.[name]?.skills||window.ST.store.activeChat()?.variables?.$customSkillTrees?.[name]?.定制技能树?.skills;
      if(!skills?.length)return;
      status.textContent.includes('$custom')&&(status.textContent='已生成 '+skills.length+' 项技能 · 可选作主修或兼职');
      tree.replaceChildren();
      for(const sk of [...skills].sort((a,b)=>a.lvl-b.lvl)){
        const card=d.createElement('article');card.textContent='Lv.'+sk.lvl+'　'+sk.n;
        const desc=d.createElement('small');desc.textContent=sk.d;card.append(desc);tree.append(card);
      }
      equip.hidden=false;equip.textContent='设为主修 · '+name;
      equip.onclick=()=>{const c=$('cc-class');c.value=name;c.dispatchEvent(new w.Event('change',{bubbles:true}));equip.textContent='当前主修 · '+c.value};
    }).observe($('cjc-status'),{childList:true});
  },{once:true});
};
