// 在 Node 中运行正式模块。模拟 1000 次规则结算、撤销与重放，不调用远程服务。
const assert=require('node:assert/strict');
const path=require('node:path');
global.window=global;
for(const name of ['types','vars-merger','variables','ledger','people','journey','card-rules','rules-engine','card-round','chapters','turn']){
  require(path.resolve(__dirname,'../adventure/js/sillytavern',name+'.js'));
}
const base=ST.initialStatData();
base.主角.基础状态.HP={当前:48,最大:48};
base.同伴.小满={HP:{当前:10,最大:10},身份:'同行者'};
const chat={variables:ST.people.identify(ST.people.normalize(base)),messages:[],ledgers:null};
const id=chat.variables.同伴.小满.人物ID;
const checkpoint=()=>JSON.parse(JSON.stringify({variables:chat.variables,ledgers:chat.ledgers}));
function settle(before,i){
  const merge={世界:{当前位置:'第'+i+'站'},主角:{资产与能力:{物品栏:{签条:{数量:i}}},任务:{巡游:{状态:i%2?'进行中':'已完成'}}}};
  const parsed={varsCommands:{merge},maintext:'继续旅行',unknown:{UpdateVariable:'<JSONPatch>[{"op":"delta","path":"/主角/资产与能力/货币","value":2}]</JSONPatch>'}};
  const user={...before,messages:chat.messages.concat({role:'user',content:'继续走'})};
  const {finalChat}=ST.settleTurn(before,user,{parsed,content:parsed.maintext},[]);
  const current=finalChat.variables,ledger=finalChat.ledgers;
  assert.deepEqual(finalChat.messages.at(-1).variablesAfter,current);
  ledger.screenplay=ST.mergeScreenplay(ledger.screenplay,{伏笔:['旧约','第'+i+'站']},i);
  return {variables:current,ledgers:ledger};
}
let retries=0;
for(let i=1;i<=1000;i++){
  const saved=checkpoint(),next=settle(saved,i);
  if(i%20===0){assert.deepEqual(settle(checkpoint(),i),next);retries++;}
  Object.assign(chat,next);
  chat.messages.push({id:'u'+i,role:'user',variablesAfter:saved.variables,...ST.ledgerFrame(chat.messages,saved.ledgers)},
    {id:'a'+i,role:'assistant',variablesAfter:ST.clone(next.variables)});
  assert.equal(chat.ledgers.turn,i);
  assert.equal(chat.variables.同伴.小满.人物ID,id);
  assert.equal(chat.variables.主角.资产与能力.货币,2*i);
}
const restored=JSON.parse(JSON.stringify(chat));
assert.deepEqual(ST.inspectJourney(restored).findings,[]);
assert.equal(restored.ledgers.world.length,200);
assert.equal(restored.ledgers.items.length,400);
assert.equal(restored.ledgers.screenplay.伏笔.length,12);
const old=restored.messages[998];
assert.equal(ST.readLedgerFrame(restored.messages,old).turn,499);
for(let i=1;i<1000;i++){
 const msg=restored.messages[i*2],ledgers=ST.readLedgerFrame(restored.messages,msg);
 assert.equal(ledgers.turn,i);
 assert.equal(ledgers.items.length,Math.min(400,i));
 assert.equal(ledgers.world.at(-1).turn,i);
 assert.equal(ledgers.items.at(-1).now,i);
}
assert.equal(old.variablesAfter.主角.资产与能力.货币,998);
console.log(JSON.stringify({turns:1000,retries,floors:restored.messages.length,bytes:Buffer.byteLength(JSON.stringify(chat)),world:chat.ledgers.world.length,items:chat.ledgers.items.length}));
