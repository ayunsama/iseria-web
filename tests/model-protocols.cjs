// Exercise provider-specific transport with synthetic responses only.
const assert=require("node:assert/strict")
global.window=global
global.location={href:"https://local.test/"}
global.ST={uuid:()=>crypto.randomUUID()}
require("../adventure/js/sillytavern/api-router.js")
;(async()=>{
 for(const provider of ["openai","anthropic","gemini"]){
  const gem=provider==="gemini",claude=provider==="anthropic"
  const settings={provider,baseUrl:"https://mock.test/",model:"demo",apiKey:"primary",secondary:{enabled:true,model:'side'}}
  const path=gem?"/v1beta/models/demo:streamGenerateContent":claude?"/v1/messages":"/v1/chat/completions"
  const requests=[],executed=[]
  const transport=async(url,opts)=>{
   const req=JSON.parse(opts.body),u=new URL(url)
   requests.push(req)
   assert.equal(u.pathname,path)
   assert.equal(opts.headers[gem?"x-goog-api-key":claude?"x-api-key":"Authorization"],gem||claude?"primary":"Bearer primary")
   assert.equal(gem?u.searchParams.get('alt'):req.stream,gem?"sse":true)
   const tool={name:"find",args:{id:3}}
   const first=requests.length===1
   const toolEvents=gem?[{candidates:[{content:{parts:[{functionCall:tool,thoughtSignature:'signature'}]}}]}]:claude?[
    {type:"content_block_start",index:1,content_block:{type:"tool_use",id:"t",name:"find",input:{}}},
    {type:"content_block_delta",index:1,delta:{type:"input_json_delta",partial_json:'{"id":'}},
    {type:"content_block_delta",index:1,delta:{type:"input_json_delta",partial_json:'3}'}}
   ]:[{choices:[{delta:{tool_calls:[{id:"t",function:{name:"find",arguments:'{"id":3}'}}]}}]}]
   const story=gem?[{candidates:[{content:{parts:[{thought:true,text:'draft'},{text:'抵达'}]},finishReason:'STOP'}]}]:
    claude?[{type:'content_block_delta',delta:{type:'text_delta',text:'抵达'}},{type:'message_stop'}]:[{choices:[{delta:{content:'抵达'}}]}]
   return new Response((first?toolEvents:story).map(e=>'data: '+JSON.stringify(e)+'\n\n').join('')+'data: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}})
  }
  const messages=[{role:'system',content:'规则'},{role:'user',content:'出发'}]
  let body=''
  await ST.sendStream(ST.createApiRouter(settings,{fetch:transport}),{task:'story',messages,
   tools:{tools:[{type:"function",function:{name:"find",parameters:{type:"object"}}}],async execute(name,args){executed.push([name,args.id]);return '地名'}},
   onChunk:s=>body+=s})
  assert.deepEqual(executed,[["find",3]])
  assert.equal(body,"抵达")
  assert.match(JSON.stringify(requests[1]),/地名/)
  assert.match(JSON.stringify(requests[1]),/规则/)
  if(gem)assert.match(JSON.stringify(requests[1]),/signature/)
  global.fetch=async(url,opts)=>{
   assert.equal(new URL(url).pathname,gem?"/v1beta/models/side:generateContent":path)
   const req=JSON.parse(opts.body)
   if(!gem)assert.equal(req.model,'side')
   return Response.json(gem?{candidates:[{content:{parts:[{text:"已完成"}]}}]}:claude?{content:[{type:"text",text:"已完成"}]}:{choices:[{message:{content:"已完成"}}]})
  }
  assert.equal((await ST.requestAuxiliary(settings,{messages})).content,'已完成')
  assert.equal(ST.modelEndpoint({...settings,secondary:{baseUrl:'https://separate.test'}},true).apiKey,'')
  console.log("PASS",provider)
 }
 assert.equal(ST.modelRequest({baseUrl:"https://mock.test/v1/chat/completions"},{}).url,"https://mock.test/v1/chat/completions")
})()
