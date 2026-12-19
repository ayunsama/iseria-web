// Iseria-Atoms presets and drawing primitives. Battle state stays in impact.html.
window.BattleFX=(()=>{
'use strict'
const fields={
 element:['元素',{lightning:'雷霆',fire:'烈火',void:'虚空',ice:'冰霜',holy:'圣光',blood:'鲜血',nature:'自然',star:'星辰'}],
 form:['形态',{slash:'斩击',meteor:'陨落',vortex:'黑洞',beam:'贯穿',nova:'爆发',domain:'领域'}],
 environment:['环境',{none:'原景',storm:'雷暴',snow:'飞雪',embers:'余烬',eclipse:'日蚀',mist:'薄雾'}],
 casting:['法阵',{none:'关闭',runic_circle:'符文环',clock:'时钟阵',hex:'六芒星'}],
 impact:['命中',{none:'关闭',electric_burst:'电弧',shards:'碎片',wave:'震波',pillar:'光柱'}],
 camera:['镜头',{none:'固定',zoom:'推进',heavy_shake:'强震',pull:'拉远'}],
 aura:['领域',{none:'关闭',rim:'边界',chains:'锁链',stars:'星轨'}]}
const colors=['#80ccff','#ff7735','#c28bff','#84faff','#ffdc82','#ff384d','#66ffae','#929aff']
const recipes=[
 ['奥义','天雷断界',0,0,1,1,1,2,0],
 ['奥义','千星坠落',1,1,3,0,3,2,0],
 ['权能','虚空吞噬',2,2,4,2,2,1,3],
 ['规则','死斗',5,5,3,1,3,0,2],
 ['神术','晨曦裁决',4,3,5,3,4,3,0],
 ['魔法','霜雪葬歌',3,4,2,3,2,1,1]]
const keys=Object.keys(fields), choices=k=>Object.keys(fields[k][1])
function preset(i){const [类型,名称,...ids]=recipes[i];return {名称,类型,vfx:{...Object.fromEntries(keys.map((k,j)=>[k,choices(k)[ids[j]]])),color:colors[ids[0]],intensity:4}}}
function normalize(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('需要技能对象或 vfx 对象')
 const name=input.名称||'',kind=input.类型||'',str=name+kind
 const match=/死斗|规则/.test(str)?3:/虚空|吞噬|黑洞/.test(str)?2:/火|陨|焚/.test(str)?1:/冰|雪|霜/.test(str)?5:/圣|神术/.test(str)?4:0
 const d=preset(match),v=input.vfx??input
 if(typeof v!=='object'||Array.isArray(v))throw Error('vfx 格式错误')
 if(input.vfx===null)throw Error('vfx 不能为空');if(!input.vfx&&!name&&!keys.some(k=>k in v))throw Error('缺少名称或特效参数')
 if(typeof name!=='string'||typeof kind!=='string')throw Error('名称和类型必须是文本')
 d.名称=(name||d.名称).slice(0,16);d.类型=(kind||d.类型).slice(0,6)
 if(/剑|刀|斩/.test(name))d.vfx.form='slash'
 for(const k of keys)if(k in v){if(!choices(k).includes(v[k]))throw Error('不支持的参数 '+k);d.vfx[k]=v[k]}
 d.vfx.color=v.color??colors[choices('element').indexOf(d.vfx.element)]
 if(!/^#[0-9a-f]{6}$/i.test(d.vfx.color))throw Error('颜色应为 #RRGGBB')
 d.vfx.intensity=v.intensity??4
 if(!Number.isInteger(d.vfx.intensity)||d.vfx.intensity<1||d.vfx.intensity>5)throw Error('强度范围 1–5')
 return d
}

function resolve(skill){
 const name=skill.name,type=skill.type
 if(skill.vfx && typeof skill.vfx==='object'&&!Array.isArray(skill.vfx)&&
 Object.keys(skill.vfx).every(k=>[...keys,'color','intensity'].includes(k))&&
 (skill.vfx.color===undefined||typeof skill.vfx.color==='string')){
 try{return normalize({名称:name,类型:type,vfx:skill.vfx}).vfx}catch{}
 }
 if(/死斗|虚空|黑洞|雷|火|陨|焚|冰|雪|霜|圣|剑|刀|斩/.test(name)||type==='神术')
 return normalize({名称:name,类型:type}).vfx
 if(skill.atoms.some(e=>e.type==='burn'))return preset(1).vfx
 if(skill.atoms.some(e=>['regen','heal'].includes(e.type)))return preset(4).vfx
 return {...preset(0).vfx,environment:'none',camera:'none',impact:'wave',intensity:2}
}
function lens(C,buf,x,y){
 const gl=C.getContext('webgl',{alpha:true})
let post
if(gl){
 const p=gl.createProgram()
 function compile(t,src){let s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
 compile(gl.VERTEX_SHADER,'attribute vec2 v;varying vec2 uv;void main(){gl_Position=vec4(v,0.,1.);uv=vec2(v.x,-v.y)*.5+.5;}')
 compile(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform sampler2D scene;uniform float hole,time,pulse;
 void main(){
 vec2 scale=vec2(1.778,1.),q=(uv-vec2(${(x/1280).toFixed(6)},${(y/720).toFixed(6)}))*scale;float r=length(q),h=hole*.133;
 float theta=hole*.23/(.035+7.*r*r);float c=cos(theta),s=sin(theta);
 vec2 offset=(mat2(c,s,-s,c)*q-q)*hole-q*h*h/(r*r+.012);
 offset+=normalize(q+.00001)*.018*sin(49.*r-time*16.)*pulse*exp(-3.*r);
 vec2 b=uv+offset/scale;
 vec3 col=texture2D(scene,b).rgb;col.r=texture2D(scene,b+offset*.032).r;col.b=texture2D(scene,b-offset*.035).b;
 if(h>.001){
 float d=length(q)-h;float ang=atan(q.y,q.x);
 float ring=exp(-abs(d)*110.)+0.36*exp(-abs(d)*20.);
 vec2 w=mat2(.96,-.28,.28,.96)*q;
 float disk=length(w*vec2(1.,5.));float arc=atan(w.y*5.,w.x);
 float gas=.65+.23*sin(arc*6.+disk*130.-time*12.)+.12*sin(270.*disk+arc*9.-time*6.);
 col+=vec3(.71,.27,1.)*ring*hole+vec3(.45,.61,1.)*exp(-abs(d)*300.);
 col*=smoothstep(-.007,.001,d);
 col+=vec3(1.,.56,.88)*gas*exp(-abs(disk-h*1.65)*12.)*smoothstep(h*.93,h*1.2,disk)*hole*(w.y>0.?1.8:.46);
 }
 gl_FragColor=vec4(col*(1.-.54*dot(uv-.5,uv-.5)),1.);
 }`)
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error("link");gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const v=gl.getAttribLocation(p,'v');gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 post=(t,h,pulse)=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,buf);for(let [k,x] of Object.entries({hole:h,time:t,pulse}))gl.uniform1f(gl.getUniformLocation(p,k),x);gl.drawArrays(gl.TRIANGLES,0,3)}
}

 return post
}
function play(skill,from,to,scene,rate){
 const vfx=resolve(skill), ink=vfx.color
 const root=document.getElementById('view'), rect=root.getBoundingClientRect()
 const canvas=()=>Object.assign(document.createElement('canvas'),{width:1280,height:720})
 const c=canvas(),a=c.getContext('2d')
 if(!a)return
 const pos=el=>{
 const r=el.getBoundingClientRect()
 return [(r.left-rect.left+r.width/2)*1280/rect.width,(r.top-rect.top+r.height/2)*720/rect.height]
 }
 const [sx,sy]=pos(from),[X,Y]=pos(to)
 const layer=document.createElement('div')
 layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:50'
 const attach=can=>{can.style.cssText='position:absolute;inset:0;width:100%;height:100%';layer.append(can)}
 let post,warp,t=0
 if(vfx.form==='vortex'&&scene?.naturalWidth){
 warp=canvas()
 try{
 const buf=canvas(),ctx=buf.getContext('2d')
 ctx.scale(1280/rect.width,720/rect.height)
 const z=Math.max(rect.width/scene.width,rect.height/scene.height)
 ctx.drawImage(scene,(rect.width-scene.width*z)/2,(rect.height-scene.height*z)/2,scene.width*z,scene.height*z)
 for(const img of root.querySelectorAll('.unit>img,.member>img')){
 if(!img.naturalWidth)continue
 const r=img.getBoundingClientRect()
 ctx.drawImage(img,r.left-rect.left,r.top-rect.top,r.width,r.height)
 }
 post=lens(warp,buf,X,Y)
 if(post)attach(warp)
 }catch{post=null}
 }
 attach(c)
const clamp=x=>Math.max(0,Math.min(1,x)),win=(x,l,r,f=.5)=>clamp((x-l)/f)*clamp((r-x)/f),rnd=i=>Math.sin(i*423.52+3)*.5+.5,pi=Math.PI
function line(x,y,u,v,color,w){a.strokeStyle=color;a.lineWidth=w;a.beginPath();a.moveTo(x,y);a.lineTo(u,v);a.stroke()}
function glow(x,y,r,color,p=1){if(r<=0)return;let g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'white');g.addColorStop(.12,color);g.addColorStop(1,color+'00');a.save();a.globalAlpha*=clamp(p);a.fillStyle=g;a.fillRect(x-r,y-r,r*2,r*2);a.restore()}
function ring(x,y,r,c,p){a.save();a.globalAlpha*=clamp(p);a.strokeStyle=c;a.lineWidth=4;a.beginPath();a.ellipse(x,y,r,r*.22,0,0,pi*2);a.stroke();a.restore()}
function sparks(x,y,q,c,n=80){
 if(q<0||q>1.4)return
 a.save();a.globalAlpha*=clamp(1-q/1.4)
 for(let j=0;j<n;j++){let dx=(rnd(j+9)-.5)*840,dy=-rnd(j*8)*630,X=x+q*dx,Y=y+q*dy+410*q*q;line(X,Y,X-dx*.026,Y-(dy+820*q)*.026,c,1+j%3)}
 a.restore()
}
function bolt(x,y,X,Y,seed,w){
 let px=x,py=y
 for(let k=1;k<=21;k++){
 let q=k/21,b=Math.sin(pi*q)*w*9,u=x+(X-x)*q+(rnd(seed+k)-.5)*b,v=y+(Y-y)*q+(rnd(seed-k)-.5)*b
 line(px,py,u,v,'#347bff48',w*6);line(px,py,u,v,ink,w*2);line(px,py,u,v,'#e9fbff',w*.62)
 if(w>4&&k%5===2)bolt(u,v,u+240*(rnd(k+seed)-.5),v+105,seed+k,1.7)
 px=u;py=v
 }
}
function effects(dt){
 const e=vfx.environment,L=vfx.intensity
 a.save();a.globalAlpha=.8
 if(e==='storm')for(let j=0;j<3;j++)bolt(240+j*440,0,150+j*470,120+60*Math.sin(t*3+j),Math.floor(t*9)+j,1.6)
 if(e==='eclipse'){glow(640,100,185,ink);a.globalCompositeOperation='source-over';a.fillStyle='#03010b';a.beginPath();a.arc(640,100,71,0,7);a.fill()}
 if(e==='mist')for(let j=0;j<9;j++)glow(140*j+70*Math.sin(t+j),610,230,ink,.16)
 if(e==='snow'||e==='embers')for(let j=0;j<45*L;j++){
 const x=(j*173+110*Math.sin(t+j)+1300)%1280,y=(rnd(j)*720+t*(60+j%90))%720
 glow(x,e==='snow'?y:720-y,2+j%5,e==='snow'?'#aeefff':ink)
 }
 a.restore()
 if(vfx.casting!=='none'){
 a.save();a.translate(sx,sy);a.rotate(t*.8);a.globalAlpha=win(t,0,2.95,.72)
 for(let r of [145,157,203]){a.beginPath();a.arc(0,0,r,0,7);a.strokeStyle=ink;a.lineWidth=2;a.stroke()}
 for(let j=0;j<48;j++){a.rotate(pi/24);line(0,160,0,j%4?170:198,ink,2)
 if(j%8===0&&vfx.casting==='hex')line(0,145,125,-72,ink,3)
 if(j%4===0&&vfx.casting==='runic_circle'){a.fillStyle=ink;a.font='21px serif';a.fillText('✧◇✦'[j/4%3],-10,194)}}
 if(vfx.casting==='clock'){line(0,0,0,-135,ink,6);line(0,0,85,44,ink,5)}
 a.restore()}
 const q=clamp((t-1.35)/1.1)
 if(vfx.form==='beam'){a.save();a.globalAlpha=win(t,1.35,3.65,.7);for(let w of [110,60,19,7]){a.globalAlpha=win(t,1.35,3.65,.7)*Math.min(1,12/w);line(sx,sy,sx+(X-sx)*q,sy+(Y-sy)*q,w===7?'white':ink,w)}a.restore()}
 if(['nova','domain'].includes(vfx.form)){for(let j=0;j<7;j++){let f=(t*.43+j/7)%1;ring(X,Y,680*f,ink,1-f)}glow(X,Y,420,ink,win(t,1.4,3.65,1))}
 if(dt>=0&&dt<1.6){
 const k=vfx.impact
 if(k==='shards')sparks(X,Y,dt,ink,L*33)
 if(k==='wave')for(let j=0;j<3;j++)ring(X,Y,dt*460+j*40,ink,1-dt*.7)
 if(k==='electric_burst'&&dt<.73)for(let j=0;j<L;j++)bolt(X,Y,400+j*206,600,j+Math.floor(t*14),4)
 if(k==='pillar')glow(X,Y,340,ink,1-dt*.8)
 if(k==='pillar'){a.save();a.globalAlpha=1-clamp(dt);line(X,0,X,Y,ink,61);line(X,0,X,Y,'white',13);a.restore()}
 }
}
function edge(){
 if(vfx.aura==='none')return
 a.save();a.globalCompositeOperation='lighter';a.strokeStyle=ink;a.shadowColor=ink;a.shadowBlur=44;a.lineWidth=9;a.globalAlpha=.75+.2*Math.sin(4*t);a.strokeRect(1,1,1278,718);a.shadowBlur=0
 if(vfx.aura==='chains')for(let side of [1,-1])for(let j=0;j<39;j++){a.beginPath();a.ellipse(17+j*33,360+side*(329-62*Math.sin(j*pi/38)),23,7+j%2*5,side*.25*Math.cos(j*pi/38),0,pi*2);a.lineWidth=3;a.stroke()}
 if(vfx.aura==='stars')for(let j=0;j<80;j++)glow(640+600*Math.cos(j+t),360+325*Math.sin(j+t),7,ink)
 a.restore()
}

 root.append(layer)
 const start=performance.now(),ms=1650/rate
 let raf,zoom
 function stop(){
 clearTimeout(timer);cancelAnimationFrame(raf);layer.remove();zoom?.cancel()
 warp?.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
 window.removeEventListener('pagehide',stop)
 }
 const timer=setTimeout(stop,ms+200)
 window.addEventListener('pagehide',stop)
 function draw(now){
 if(!layer.isConnected||now-start>=ms)return stop()
 t=4*clamp((now-start)/ms)
 const f=win(t,0,4,.6),q=clamp((t-1)/1.1)
 layer.style.opacity=f
 a.clearRect(0,0,1280,720);a.globalCompositeOperation='lighter'
 effects(t-2);edge()
 if(vfx.form==='slash'){
 for(const w of [52,18,5]){a.globalAlpha=win(t,1,3,.45)*Math.min(1,8/w);line(X-210,Y+185,X-210+420*q,Y+185-370*q,w===5?'white':ink,w)}
 a.globalAlpha=1
 }
 if(vfx.form==='meteor')for(let j=0;j<vfx.intensity*3;j++){
 const progress=clamp((t-.25-rnd(j))/.98),x=X+(rnd(j+3)-.5)*150+300*(1-progress),y=Y*progress
 line(x,y,x+78,y-130,ink,5);glow(x,y,38,ink)
 }
 if(vfx.form==='vortex'){
 if(post){post(t,f,win(t,2,3));warp.style.opacity=f}
 else{glow(X,Y,230*f,ink);a.save();a.globalCompositeOperation='source-over';a.fillStyle='#080519';a.beginPath();a.arc(X,Y,92*f,0,2*pi);a.fill();a.restore();ring(X,Y,158*f,ink,1)}
 }
 raf=requestAnimationFrame(frame)
 }
 function frame(now){try{draw(now)}catch(error){console.warn(error);stop()}}
 const transform={zoom:'scale(1.045)',pull:'scale(.97)',heavy_shake:'translate(3px,-3px)'}[vfx.camera]
 if(transform)zoom=root.animate([{transform:'none'},{transform},{transform:'none'}],{duration:ms})
 raf=requestAnimationFrame(frame)
}
return {play,resolve}
})()
