const {chromium}=require('playwright-core'), fs=require('fs'), path=require('path');
const local=process.argv[2]?.endsWith('.html');
const dir=path.resolve(process.argv[2]||'adventure');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
let fails=0;
function check(label,pass,value){if(!pass)fails++;console.log(pass?'PASS':'FAIL',label,JSON.stringify(value??'' ).slice(0,145))}
try{
for(const width of [390]){
console.log('Width',width)
const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(20000);
let errors=[];
p.on('pageerror',e=>errors.push(e.stack.slice(0,200)))
await p.route('**/*',r=>{
 const u=new URL(r.request().url());
 if(local && u.protocol==='file:') return r.continue();
 const f=path.resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
 if (u.host!=='test.local'||!f.startsWith(dir+path.sep)||!fs.existsSync(f))return r.abort();
 return r.fulfill({path:f});
});
await p.goto(local?require('url').pathToFileURL(dir).href:'https://test.local/');await p.waitForFunction(()=>window.ST?.store?.state.initialized);
await p.click('#gate-api')
const result=await p.evaluate(async()=>{
 const f=document.querySelector('#st-api-form'),a=f.elements,requests=[]
 window.fetch=async(u,o)=>{requests.push([String(u),o.headers.Authorization]);return new Response(JSON.stringify({data:[{id:"beta"},{id:"alpha"},{id:"alpha"}]}))}
 for(const [model,url,key] of [[a.model,a.baseUrl,a.apiKey],[a.secModel,a.secBaseUrl,a.secApiKey]]){
   url.value="https://example.org/v1/";key.value=model.name
   const [row,status,panel]=model.nextSibling.children
   const btn=row.querySelector('[data-act="fetch"]')
   await btn.onclick()
   const [input,list]=panel.children
   if(list.options.length!==2)throw Error(status.textContent)
   input.value="bet";input.oninput();list.selectedIndex=0;list.onchange()
   if(model.value!=="beta"||list.options.length!==1)throw Error("selection")
   window.saved=model.value
 }
 window.fetch=async()=>new Response("",{status:401})
 await a.model.nextSibling.querySelector('[data-act="fetch"]').onclick()
 return [requests,a.model.value,a.model.nextSibling.textContent.includes("鉴权失败")]
})
check("main and secondary",JSON.stringify(result)===JSON.stringify([[["https://example.org/v1/models","Bearer model"],["https://example.org/v1/models","Bearer secModel"]],"beta",true]),result)
check("runtime",!errors.length,errors)
}
if(fails)process.exitCode=1
}finally{await browser.close()}
})();
