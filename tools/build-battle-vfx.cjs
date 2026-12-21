// Offline render, no art or network dependencies. Run from repository root.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path')
const slots=[
 ['slash_steel','b8ddff',550],['slash_cross','ff7753',650],
 ['impact_heavy','ffae57',550],['fire_burst','ff5112',750],
 ['ice_shatter','65d8ff',800],['lightning_strike','71a7ff',700],
 ['holy_pillar','ffce66',850],['void_abyss','a572ff',850],
 ['poison_mire','87dc5b',750],['shield_hex','41ebce',700],
 ['break_shatter','ffad40',650,768,512],['ultimate_slash','ffc96c',1200,1280,720]
]
async function main(){
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--disable-gpu']})
 const dir=path.resolve(__dirname,'../adventure/assets/battle/vfx')
 fs.mkdirSync(dir,{recursive:true})
 const manifest={}
 try{
   const p=await browser.newPage()
   for(const [name,color,ms,width=512,height=512] of slots){
     const src=await p.evaluate(render,{name,color,width,height})
     const data=Buffer.from(src.split(',')[1],'base64')
     fs.writeFileSync(path.join(dir,name+'.webp'),data)
     manifest[name]={src:name+'.webp',format:'sheet',cols:4,rows:4,frames:16,width,height,ms}
     console.log(name,data.length)
   }
   fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
 }finally{await browser.close()}
}
function render({name,color,width:w,height:h}){
 const canvas=document.createElement('canvas')
 canvas.width=w*4;canvas.height=h*4
 const c=canvas.getContext('2d',{alpha:false}),tau=2*Math.PI,col='#'+color
 const rand=k=>{const v=Math.sin(k*158.438+3)*47813;return v-Math.floor(v)}
 function glow(x,y,r,alpha=1,light=col){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'#fffbec');g.addColorStop(.1,light);g.addColorStop(.35,light+'60');g.addColorStop(1,light+'00')
   c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 function path(pts,ink,b=1,fill=false){
   c.beginPath();c.moveTo(...pts[0])
   for(const p of pts.slice(1))c.lineTo(...p)
   c.strokeStyle=c.fillStyle=ink;c.lineWidth=b
   if(fill)c.fill();else c.stroke()
 }
 function loop(x,y,r,ink,b=1,squash=1){
   c.beginPath();c.ellipse(x,y,r,r*squash,0,0,tau)
   c.strokeStyle=ink;c.lineWidth=b;c.stroke()
 }
 function shard(x,y,a,d,b,ink){
   c.save();c.translate(x,y);c.rotate(a)
   path([[0,0],[d*.23,-b],[d,0],[d*.3,b]],ink+'82',1,true)
   path([[0,0],[d*.23,-b],[d,0],[d*.32,b*.2]],ink,1,true)
   path([[0,0],[d*.23,-b],[d,0]],'#fffbe4',1.35)
   c.restore()
 }
 function cut(t,angle,wide){
   if(t<=0||t>=1)return
   c.save();c.rotate(angle);c.globalAlpha*=Math.sin(t*Math.PI)**.6
   const end=Math.min(1,t*2.9),start=Math.max(0,(t-.32)*1.36)
   for(const b of [1,6,19,48]){
     const points=[]
     for(let j=0;j<=36;j++){
       const f=start+(end-start)*j/36
       points.push([(f-.5)*wide,wide*(f-.5)**2*.23-18])
     }
     path(points,b===1?'#ffffff':b===6?col:col+(b===19?'55':'18'),b)
   }
   for(let i=0;i<7;i++){
     c.beginPath();c.moveTo(-wide*.47,16+i*6)
     c.quadraticCurveTo(-15,-72+i*4,wide*.46,12-i*2)
     c.strokeStyle=col+'72';c.lineWidth=.7;c.stroke()
   }
   glow((end-.5)*wide,wide*(end-.5)**2*.23-18,50)
   c.restore()
 }
 for(let j=0;j<16;j++){
   c.save()
   c.translate(w*(j%4),h*Math.floor(j/4));c.beginPath();c.rect(0,0,w,h);c.clip()
   c.translate(w/2,h/2);c.scale(h/512,h/512)
   c.globalCompositeOperation='lighter'
   const t=(j+.35)/16,q=1-(1-t)**3
   c.globalAlpha=Math.min(1,t*8)*(1-t**2)
   const radius=180*q
   if(name.startsWith('slash')||name==='ultimate_slash'){
     cut(t,-.69,name==='ultimate_slash'?790:462)
     if(name==='slash_cross')cut((t-.19)*1.25,.77,458)
     if(name==='ultimate_slash'){
       cut((t-.08)*1.1,-.16,926)
       glow(0,0,230,.6)
       for(let k=0;k<12;k++)cut(t,-.17+k*.012,810-k*22)
     }
   }
   if(name==='fire_burst'||name==='poison_mire'){
     const fire=name==='fire_burst'
     for(let k=0;k<84;k++){
       const a=k*2.4,r=(40+rand(k)*153)*q,x=Math.cos(a)*r,y=Math.sin(a)*r*.69+30-95*t
       const size=8+rand(k+12)*38
       glow(x,y,size*1.6,.44)
       if(fire){
         const sway=Math.sin(k+t*11)*18
         c.beginPath();c.moveTo(x-size*.43,y+8)
         c.bezierCurveTo(x+sway,y-5,x-11,y-size,x+sway,y-2*size)
         c.quadraticCurveTo(x+sway+size*.4,y-size*.2,x+size*.32,y+4)
         c.fillStyle=k%4?'#ff42032e':'#ff970952';c.fill()
       }else{
         loop(x,y,size*.36,col+'c0',1.8);glow(x-size*.15,y-size*.2,6)
       }
     }
   }
   if(name==='lightning_strike'){
     for(let k=0;k<6;k++){
       const pts=[]
       for(let i=0;i<25;i++){
         const y=i*12-255,x=(rand(i+Math.floor(j/3)*100)-.5)*36+Math.sin(y*.04)*13+(k?y*(rand(k)-.5)*1.2:0)
         pts.push([x,y])
         if(k===0)glow(x,y,54,.52)
       }
       path(pts,col+'45',k?5:18);path(pts,col,k?1:5);path(pts,'white',k?.5:2)
     }
   }
   if(name==='holy_pillar'||name==='shield_hex'||name==='void_abyss'){
     const holy=name==='holy_pillar',abyss=name==='void_abyss'
     c.save();if(holy){c.translate(0,108);c.scale(1,.33)}
     c.rotate(t*(abyss?3:1))
     for(let k=0;k<5;k++)loop(0,0,radius*(.82+k*.04),col,k===4?3:.85)
     for(let i=0;i<60;i++){
       c.rotate(tau/60)
       path([[0,radius*.84],[0,radius*(i%5?.88:.98)]],col,2)
       if(!abyss&&i%10===0){
         path([[0,radius*.8],[radius*.69,-radius*.4],[-radius*.69,-radius*.4],[0,radius*.8]],col,1)
         glow(0,radius*.8,22)
       }
       if(abyss){
         c.beginPath();c.moveTo(radius,0);c.quadraticCurveTo(radius*.3,radius,radius*.12,0)
         c.strokeStyle=i%3?col+'3a':col+'82';c.lineWidth=1+rand(i)*4;c.stroke()
       }
     }
     c.restore()
     if(holy)for(let i=0;i<48;i++){
       const x=(rand(i)-.5)*radius*1.65
       path([[x,112],[x,-250]],col+'58',rand(i+99)*7);glow(x,104,60,.35)
     }
     if(abyss){c.save();c.globalCompositeOperation='source-over';c.beginPath();c.arc(0,0,radius*.42,0,tau);c.fillStyle='#000';c.fill();c.restore();loop(0,0,radius*.42,'#e0ccff',4)}
   }
   if(['ice_shatter','break_shatter','impact_heavy'].includes(name)){
     const ice=name==='ice_shatter',heavy=name==='impact_heavy'
     for(let i=0;i<4;i++)loop(0,heavy?70:0,radius*(.91+.04*i),col+'ab',i?1:4,heavy?.37:1)
     for(let k=0;k<(ice?18:48);k++){
       const a=ice?-Math.PI/2+(rand(k)-.5)*1.86:k*2.4
       const r=(ice?20:125)*q*(.35+rand(k+35))
       shard(Math.cos(a)*r,Math.sin(a)*r+(ice?115:0),a+t*.14,(ice?110:12)*(.56+rand(k+5))*q+(ice?60:50)*q,3+rand(k+27)*(ice?24:10),col)
       if(name==='break_shatter'&&k%4===0){
         const pts=[[0,0]]
         for(let i=1;i<7;i++)pts.push([Math.cos(a)*i*58*q+rand(i+k)*15,Math.sin(a)*i*42*q+rand(i)*19])
         path(pts,'#ff5b3588',2)
       }
     }
   }
   if(name!=='void_abyss')glow(0,0,140,1-t)
   for(let k=0;k<148;k++){
     const a=k*2.39,r=rand(k+13)*247*q,x=Math.cos(a)*r,y=Math.sin(a)*r+45*t*t
     path([[x,y],[x+Math.cos(a)*rand(k)*19,y+Math.sin(a)*rand(k)*19]],k%3?col:'#fff6cf',rand(k)*2)
     if(k%3===0)glow(x,y,9,.65)
   }
   c.restore()
 }
 return canvas.toDataURL('image/webp',.86)
}
main().catch(e=>{console.error(e);process.exitCode=1})
