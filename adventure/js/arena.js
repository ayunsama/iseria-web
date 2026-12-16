(function () {
  const button = document.getElementById('open-arena');
  button.onclick = () => {
    const chat = ST.store.activeChat();
    const modal = document.createElement('dialog');
    modal.style.cssText = 'padding:0;border:0;max-width:none;max-height:none;width:100vw;height:100dvh;background:#0d0a0f;color:#efe5cf';
    modal.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:0 16px;height:48px;font-size:13px;background:linear-gradient(180deg,#1c1620,#120e15);border-bottom:1px solid rgba(217,176,92,0.34);color:#f4d68c;letter-spacing:0.04em"><span>演武台 · 满状态模拟（不消耗旅途资源）</span><button class="btn btn-ghost btn-sm" type="button">退出演武</button></div><iframe sandbox="allow-scripts" title="演武台" style="display:block;border:none;width:100%;height:calc(100% - 48px);background:#0d0a0f"></iframe>';
    const frame = modal.querySelector('iframe');
    const label = modal.querySelector('span');
    const timer = setTimeout(() => label.textContent = '加载超时，请退出后重试', 15000);
    function receive(e) {
      if (e.source !== frame.contentWindow) return;
      if (e.data === 'arena-close') modal.close();
      if (e.data === 'arena-mounted') clearTimeout(timer);
      if (e.data !== 'arena-ready') return;
      const v = ST.people.reconcile(ST.people.normalize(chat?.variables || {}));
      const variables = {};
      for (const key of ['主角','同伴','召唤物','契约兽']) {
        const actor = v[key] || {};
        if (key !== '主角') variables[key] = actor;
        else variables[key] = Object.fromEntries(['基础信息','基础属性','基础状态','资产与能力','防御值','等阶','姓名','加护','法则'].map(k=>[k,actor[k]]));
      }
      frame.contentWindow.postMessage({type:'journey', variables}, '*');
    }
    modal.querySelector('button').onclick = () => modal.close();
    modal.onclose = () => {
      clearTimeout(timer);
      window.removeEventListener('message',receive);
      modal.remove();
      button.focus();
    };
    window.addEventListener('message',receive);
    frame.src = 'arena/index.html';
    document.body.append(modal);
    modal.showModal();
  };
})();
