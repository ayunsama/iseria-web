const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--disable-gpu']})
 try{
 const p=await b.newPage()
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<main id=view style="position:relative;width:900px;height:500px"><div id=u1 style="width:180px;height:100px"></div><div id=u2 style="margin:80px 500px;width:200px;height:220px"></div></main>')
 await p.addScriptTag({path:'adventure/js/battle-fx.js'})
 for(const skill of require(process.cwd()+'/Iseria-Atoms.json').presets){
 const r=await p.evaluate(async x=>{
 const scene=new Image();scene.src=document.createElement('canvas').toDataURL();await scene.decode()
 BattleFX.play({name:x.名称,type:x.类型,vfx:x.vfx,atoms:[]},u1,u2,scene,1)
 await new Promise(r=>setTimeout(r,430))
 const c=document.querySelector('main canvas:last-child')
 const visible=c?.getContext('2d').getImageData(0,0,1280,720).data.some(v=>v)
 await new Promise(r=>setTimeout(r,1550))
 return [visible,document.querySelectorAll('main canvas').length]
 },skill)
 assert.deepEqual(r,[true,0],skill.名称);console.log('PASS',skill.名称)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
