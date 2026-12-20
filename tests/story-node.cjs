const assert = require('node:assert/strict');
const opening = require('../adventure/data/openings39.json')[0].text;
const msg = {id:'m', role:'assistant', content:opening, parsed:{maintextHtml:'错误缓存'}};
const chat = {id:'c',messages:[msg],variables:{hp:12}};
let repaint, last, updates = 0;
const scroll = {
  appendChild(node){last=node.innerHTML},
  querySelector(){return null},
  querySelectorAll(){return []}
};
global.document = {
  createElement(){return {}},
  getElementById(id){return id==='story-scroll'?scroll:null}
};
global.window = {
  ST:{store:{state:{}, activeChat:()=>chat, subscribe(fn){repaint=fn}, loadAll:async()=>{}}},
  ST_HOST_BRIDGE:{eventEmit(type){if(type==='VARIABLE_UPDATE_ENDED') updates++}}
};
require('../adventure/js/story-format.js');
require('../adventure/js/ui-story.js');
repaint();
assert.equal((last.match(/class="story-thought"/g)||[]).length,3);
assert.match(last,/内心话">这个世界的阶级和种族偏见/);
assert.doesNotMatch(last,/错误缓存|>pp<|>game_data</);
msg.content='前<pp>一\n二</pp><玛莎 | 温柔>你好</玛莎>后@@DLG_0@@';
repaint();
assert.match(last,/一<br>二<\/p><div class="dlg-row"/);
assert.match(last,/玛莎<small>温柔/);
assert.match(last,/后@@DLG_0@@/);
msg.content=msg.content.replace('你好','再见');
chat.variables.hp=11;
repaint();
assert.match(last,/再见/);
assert.equal(updates,2);
assert.match(window.APP.renderOpeningHTML('<pp><b>原文</b></pp>'),/&lt;b&gt;/);
console.log('PASS story rendering, old cache, equal-length edits and state updates');
