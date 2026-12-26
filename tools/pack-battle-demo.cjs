// Standalone Four Legends build. No file:// fetch, local server or player database needed.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../adventure')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const data=f=>fs.readFileSync(path.join(root,f)).toString('base64')
const urls={}
function store(file){
 const type={webp:'image/webp',png:'image/png',svg:'image/svg+xml',webm:'video/webm',mp3:'audio/mpeg',js:'text/javascript'}[file.split('.').pop()]
 urls[file]=[type,data(file)]
 return file
}
const prefix='assets/battle/vfx/',manifest=JSON.parse(read(prefix+'manifest.json'))
for(const item of Object.values(manifest))store(prefix+item.src)
store('js/battle-fx.js')
for(const file of fs.readdirSync(path.join(root,'assets/battle/audio'))){
 if(file.endsWith('.mp3'))store('assets/battle/audio/'+file)
}
let frame=read('impact.html')
 .replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,file)=>'<style>'+read(file)+'</style>')
 .replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
 .replace(/fetch\(base\+'manifest.json'\).*?\r?\n/,'manifest=parent.embeddedManifest\n')
 .replace('const url=base+entry.src','const url=parent.media[base+entry.src]')
 .replace("script.src='js/battle-fx.js?v=1'","script.src=parent.media['js/battle-fx.js']")
let html=read('legends-vs-omnis.html')
 .replace('<script src="js/visual-assets.js"></script>','')
 .replace(/<script src="js\/encounter-view.js[^"]*"><\/script>/,()=>'<script>'+read('js/encounter-view.js')+'</script>')
 .replace(/frame.src = "impact.html[^;]+;/,'frame.srcdoc=window.embeddedFrame;')
 .replace(/src="(assets\/[^"]+)"/g,'data-local="$1"')
const pictures=/assets\/[a-zA-Z0-9/._-]+\.(webp|svg|png)/g
for(const name of [...html.matchAll(pictures),...frame.matchAll(pictures)])store(name[0])
html=html.replace(/"(assets\/[a-zA-Z0-9/._-]+\.webp)"/g,(m,file,pos,src)=>src.slice(pos-11,pos)==='data-local='?m:'window.media['+m+']')
const setup='window.media={};for(const [file,[type,b64]] of Object.entries('+JSON.stringify(urls)+')){const bytes=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));window.media[file]=URL.createObjectURL(new Blob([bytes],{type}))}\n'+
 'document.querySelectorAll("[data-local]").forEach(img=>img.src=media[img.dataset.local]);\n'+
 'window.embeddedManifest='+JSON.stringify(manifest)+';\n'+
 'window.embeddedFrame='+JSON.stringify(frame).replace(/</g,'\\u003c')+'.replace('+pictures.toString()+',file=>window.media[file]);'
html=html.replace('<script>',()=>'<script>'+setup+'</script>\n<script>')
const out=path.resolve(process.argv[2]||'iseria-battle.html')
fs.writeFileSync(out,html)
console.log(out,Object.keys(urls).length,'embedded files',fs.statSync(out).size,'bytes')
