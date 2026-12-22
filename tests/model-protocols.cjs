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
  if(claude){
   const temp=value=>JSON.parse(ST.modelRequest(settings,{temperature:value}).body).temperature
   assert.equal(temp(1.01),1)
   assert.equal(temp(0),0)
   assert.equal(temp(undefined),undefined)
  }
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
 // malformed native tool arguments must be downgraded instead of crashing the next request.
 for(const provider of ['anthropic','gemini']){
   const malformed=ST.modelRequest({provider,baseUrl:'https://mock.test/',model:'m',apiKey:'k'},{
     messages:[{role:'assistant',content:null,tool_calls:[{id:'bad',function:{name:'find',arguments:'{"broken":'}}]},{role:'tool',tool_call_id:'bad',content:'参数无法解析'}]
   })
   assert.doesNotThrow(()=>JSON.parse(malformed.body))
 }
 // auxiliary fallback restores the primary model name.
 const fallback={provider:'openai',baseUrl:'https://primary.test/v1',model:'primary-model',apiKey:'p',
   secondary:{enabled:true,baseUrl:'https://secondary.test/v1',model:'secondary-model',apiKey:'s'}}
 let seen=[]
 const auxFetch=async(url,opts)=>{seen.push([url,JSON.parse(opts.body).model]);if(seen.length===1)return new Response('down',{status:503});return Response.json({choices:[{message:{content:'ok'}}]})}
 global.fetch=auxFetch
 assert.equal((await ST.requestAuxiliary(fallback,{messages:[]},'override')).content,'ok')
 assert.deepEqual(seen,[['https://secondary.test/v1/chat/completions','override'],['https://primary.test/v1/chat/completions','primary-model']])
 console.log('PASS malformed native tool JSON and auxiliary model fallback')
 // Gemini may send complete, parallel function calls in separate SSE events.
 const gem={provider:"gemini",baseUrl:"https://mock.test/",model:"demo",apiKey:"key"}
 const actions=[],payloads=[]
 const transport=async(_,opts)=>{
  payloads.push(JSON.parse(opts.body))
  const parts=payloads.length===1?[1,2].map(i=>({functionCall:{id:'c'+i,name:'find',args:{i}}})):[{text:'done'}]
  const data=parts.map(part=>'data: '+JSON.stringify({candidates:[{content:{parts:[part]}}]})+'\n\n')
  return new Response(data.join('')+'data: [DONE]\n\n')
 }
 await ST.sendStream(ST.createApiRouter(gem,{fetch:transport}),{
  task:'story',messages:[{role:'user',content:'问路'}],onChunk(){},
  tools:{tools:[],async execute(name,args){actions.push([name,args.i]);return '街道'+args.i}}
 })
 assert.deepEqual(actions,[['find',1],['find',2]])
 const [calls,results]=payloads[1].contents.slice(-2)
 assert.deepEqual(calls.parts.map(x=>x.functionCall.id),['c1','c2'])
 assert.deepEqual(results.parts.map(x=>x.functionResponse.id),['c1','c2'])
 console.log('PASS separate Gemini tool events')
 for(const finish_reason of ['length','content_filter']){
  global.fetch=async()=>Response.json({choices:[{finish_reason,message:{content:'半截的摘要'}}]})
  await assert.rejects(ST.requestModelMessage({...gem,provider:'openai'},{messages:[]}),/长度上限|过滤/)
 }
 console.log('PASS incomplete auxiliary replies rejected')
 assert.equal(ST.modelRequest({baseUrl:"https://mock.test/v1/chat/completions"},{}).url,"https://mock.test/v1/chat/completions")
})()
