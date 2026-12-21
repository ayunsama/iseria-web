// node tools/import-battle-vfx.cjs fire_burst path/to/render.mov [sheet|webp|webm]
// Accept a black background clip or numbered PNG frames, exported at 24fps.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const [id,input,format='sheet']=process.argv.slice(2)
const base=path.resolve(__dirname,'../adventure/assets/battle/vfx')
const file=path.join(base,'manifest.json'),manifest=JSON.parse(fs.readFileSync(file,'utf8'))
if(!Object.hasOwn(manifest,id)||!input||!['sheet','webp','webm'].includes(format))throw Error('Expected a manifest slot, video / PNG pattern, and sheet, webp or webm')
const {width:w,height:h,ms}=manifest[id]
const dest=id+'-custom.'+(format==='webm'?'webm':'webp')
const filters=['scale='+w+':'+h+':force_original_aspect_ratio=decrease','pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=black','setsar=1','tpad=stop_mode=clone:stop_duration=2','trim=duration='+ms/1000]
const codec=format==='webm'?['-c:v','libvpx-vp9','-crf','25','-b:v','0','-pix_fmt','yuv420p']:['-c:v','libwebp','-quality','86']
if(format==='sheet')filters.push('fps=16000/'+ms,'tile=4x4')
else filters.push('fps=24')
const out=path.join(base,dest)
const args=['-hide_banner','-loglevel','error','-n',...(/%0?\d*d/.test(input)?['-framerate','24']:[]),'-i',path.resolve(input),'-an','-vf',filters.join(','),...codec,...(format==='sheet'?['-frames:v','1']:format==='webp'?['-loop','1']:[]),out]
execFileSync('ffmpeg',args,{stdio:'inherit'})
if(!fs.statSync(out).size)throw Error('Empty render')
manifest[id]={src:dest,format,width:w,height:h,ms,...(format==='sheet'?{cols:4,rows:4,frames:16}:{})}
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n')
console.log('Imported',dest)
