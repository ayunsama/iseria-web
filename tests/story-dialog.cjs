const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../adventure');
const opening=require('../adventure/data/openings39.json')[0].text;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  try {
    for (const width of [390,1280]) {
      const p=await browser.newPage({viewport:{width,height:850}});
      await p.route('**/*',r=>{
        const u=new URL(r.request().url());
        const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
        return u.host==='test.local' && f.startsWith(root+path.sep) && fs.existsSync(f)
          ? r.fulfill({path:f}) : r.abort();
      });
      await p.goto('https://test.local/index.html');
      await p.waitForFunction(()=>window.ST?.store?.state.initialized,null,{timeout:8000});
      const result=await p.evaluate(async text=>{
        const div=document.createElement('div');
        div.innerHTML=APP.renderOpeningHTML(text);
        const thoughts=[...div.querySelectorAll('.story-thought')].map(x=>x.textContent);
        div.innerHTML=APP.renderOpeningHTML('前<pp>一\n二</pp><玛莎 | 温柔>你好</玛莎>后@@DLG_0@@');
        const layout=[...div.children].map(x=>x.className||x.tagName);
        const store=ST.store;
        const msg={role:'assistant',id:'a',content:'<pp>旧</pp>',parsed:{maintextHtml:'错误缓存'}};
        store.activeChat=()=>({id:'test',messages:[msg],variables:{}});
        store.openModal('test');
        await Promise.resolve();
        const read=()=>document.querySelector('#story-scroll .story-thought')?.textContent;
        const old=read();
        msg.content='<pp>新</pp>';
        store.closeModal('test');
        await Promise.resolve();
        return [thoughts,layout,div.textContent,old,read()];
      },opening);
      console.log(width,result);
      assert.equal(result[0].length,3);
      assert.match(result[0][2],/阶级和种族偏见/);
      assert.deepEqual(result[1],['P','story-thought','dlg-row','P']);
      assert.match(result[2],/玛莎温柔你好后@@DLG_0@@/);
      assert.deepEqual(result.slice(3),['旧','新']);
      await p.close();
    }
  } finally {await browser.close()}
})();
