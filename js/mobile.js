// Move existing controls so the same event handlers work after rotation.
(()=>{
  const menu=document.getElementById('gate-more')
  const actions=menu.parentElement
  const compact=matchMedia('(max-width:1024px)')
  const extra=['gate-new','gate-browse','gate-quick-test'].map(id=>document.getElementById(id))
  const input=document.getElementById('story-input'),placeholder=input.placeholder
  function arrange(){
    menu.open=false
    menu.hidden=!compact.matches
    input.placeholder=compact.matches?'写下行动或对话…':placeholder
    if(compact.matches)menu.querySelector('div').append(...extra)
    else{
      actions.insertBefore(extra[0],document.getElementById('gate-saves'))
      for(const btn of extra.slice(1))actions.insertBefore(btn,document.getElementById('btn-enter-iseria'))
    }
  }
  arrange()
  compact.addEventListener('change',arrange)
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false
  })
  document.addEventListener('keydown',e=>{
    if(menu.open&&e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}
  })
  window.addEventListener('blur',()=>{menu.open=false})
  // iOS changes the visual viewport while the layout viewport keeps its old height.
  const view=window.visualViewport
  function resize(){
    const h=view&&view.scale===1&&compact.matches?view.height:0
    document.documentElement.style.setProperty('--phone-height',h?h+'px':'100dvh')
    document.body.classList.toggle('typing-story',!!h&&document.activeElement===input&&h<500)
  }
  view?.addEventListener('resize',resize)
  document.addEventListener('focusin',resize)
  document.addEventListener('focusout',()=>requestAnimationFrame(resize))
  resize()
})()
