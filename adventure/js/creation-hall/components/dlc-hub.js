(() => {
  function mount(){
    const root=document.querySelector('#content8');
    if(!root||document.querySelector('#iz-dlc-hub'))return;
    const hub=document.createElement('div');
    hub.id='iz-dlc-hub';
    const packs=[['prequel','前传时代',0],['apocalypse','终焉纪元',3],['meimei','咩咩大陆',4],['dayan','大炎龙朝',2],['underground','地下国度',1]];
    const groups=new Map();
    const refreshers=packs.map(([key,name,tone])=>{
      const cb=document.getElementById('enable-'+key+'-dlc');
      const panel=document.getElementById(key+'-dlc-panel');
      const group=panel.closest('.dlc-group-box');
      const major=group.classList.contains('major-dlc-box');
      const kind=major?'独立世界线':'区域与玩法';
      if(!groups.has(group)){
        const section=document.createElement('section');
        const title=document.createElement('h3');
        title.textContent=kind+(major?'  ·  互斥':'  ·  可叠加');
        const grid=document.createElement('div');
        grid.className='atlas-packs';
        section.append(title,grid);
        hub.append(section);
        groups.set(group,grid);
        group.hidden=true;
      }
      const b=window.izSeal.button(name,key,tone,()=>{
        const intro=panel.firstElementChild.lastElementChild.textContent.trim();
        const note=cb.parentElement.querySelector('span').textContent.trim();
        const sections=[['世界概览',intro,'book',0],['解锁内容',note,'unlock',1]];
        if(major)sections.push(['世界线切换',group.querySelector('.dlc-group-sub').textContent+'。前传与终焉互斥。','custom',2,'folio-cost']);
        let heading='扩展设定';
        for(const line of window.izPackPreview(key).slice(1)){
          if(line.includes('详细设定已同步'))continue;
          const parts=line.match(/^(.{1,30}?)：(.*)$/);
          if(parts&&!parts[2]){heading=parts[1];continue}
          const title=parts?.[1]||heading;
          const icon=[
            [/位置|地理/,'region'],[/入口/,'arch'],[/国体|制度|法则/,'kingdom'],[/种族/,'split'],
            [/阶级/,'scales'],[/选官/,'scroll'],[/宗教|信仰/,'信仰的回响'],[/职业/,'profession'],
            [/阵营|势力/,'clans'],[/局势|现状/,'events'],[/时间|分歧|演变/,'history'],
            [/统治/,'legendary'],[/威胁|战争/,'sword'],[/体系|奴役/,'chain'],[/特色/,'flower']
          ].find(([pattern])=>pattern.test(title))?.[1]||['quill','lamp','helm','tower','scroll'][sections.length%5];
          sections.push([title,parts?.[2]||line,icon,tone]);
        }
        window.izSeal.page(name,key,tone,kind+' · '+(cb.checked?'已启用':'未启用'),sections,cb.checked?'关闭扩展':'启用扩展',()=>cb.click()).disabled=cb.disabled;
      });
      const status=document.createElement('small');
      b.append(status);
      groups.get(group).append(b);
      return ()=>{
        b.setAttribute('aria-pressed',String(cb.checked));
        status.textContent=cb.checked?'已启用':cb.disabled?'暂不可用':'未启用';
      };
    });
    root.prepend(hub);
    const refresh=()=>refreshers.forEach(fn=>fn());
    for(const event of ['change','iz-step','iz-dlc-sync'])document.addEventListener(event,refresh);
    refresh();
  }
  window.IseriaDlcHub={mount};
})();
