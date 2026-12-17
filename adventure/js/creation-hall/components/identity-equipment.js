(function(){
 const $=s=>document.querySelector(s);
 function groupFields(){}\n function equipHeader(){const c=document.querySelector('#content5');if(!c||document.querySelector('#iz-equip-summary'))return;const x=document.createElement('div');x.id='iz-equip-summary';x.innerHTML='<div><small>装备预算</small><b id="iz-eq-total">5</b></div><div><small>已使用</small><b id="iz-eq-used">0</b></div><div><small>剩余点数</small><b id="iz-eq-left">5</b></div><span>等级 × 5 点，预算不足时无法购买。</span>';c.insertBefore(x,c.firstChild);const sync=()=>{const t=+($('#disp-eq-points')?.textContent||5),u=+($('#disp-spent-points')?.textContent||0);$('#iz-eq-total').textContent=t;$('#iz-eq-used').textContent=u;$('#iz-eq-left').textContent=Math.max(0,t-u)};sync(); c.addEventListener('click',()=>setTimeout(sync,0)); c.addEventListener('change',()=>setTimeout(sync,0));}
 window.addEventListener('load',()=>setTimeout(()=>{groupFields();equipHeader()},1300));
})();


