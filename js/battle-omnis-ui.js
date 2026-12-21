// Read the same state for encounters, rehearsals and the final report.
const OmnisUI=(()=>{
 const labels=['权能','法则','奥义']
 const artKeys=[[],['mirror','balance','masks'],['core','tax','tide'],['bones','zero','grave']]
 const descriptions=[
  [],
  [
   ['拟态领域','直接受击按实际损血返还 35%。复写过的技艺再用时，伤害减免 20%，反伤升至 50%。反伤还会经过受击者的减伤和护盾。','每种新技艺会在魔王行动时录入。槽满后新样本挤掉最早的一个。复刻招式追加 2d6 暗能。'],
   ['等价倒影','双方连续两轮用同一招打同一目标，第二次失效，反噬 50% 威力。换招或换目标。','魔王准备复写时，可花附赠动作做感知 DC20 检定，识破后打断这次复写。'],
   ['万象归流·终焉拟态','集满 3 个样本且已有攻击样本，预警一轮。消耗全部样本及 250 MP，每场一次。','复制最高威力攻击，对全队造成 1.5 倍基础伤害，命中 +4，另加 3d6 暗能。来源技能封锁 2 轮。']
  ],[
   ['渊术领域','每轮回复 40 HP、80 MP，上轮承受法伤则回复 160 MP。法伤 +30%。每轮一次瞬发连锁，穿透护盾。首次击破后下轮重启至 50% HP。','同学派与等级段的法术，首击减免 60%，此后免疫。一轮命中 3 次魔法可压制下轮标记。实伤达到 200 时本轮禁用连锁与重启。'],
   ['魔律征税','施法消耗翻倍，标记者再翻倍。基础消耗至少 10 MP 的魔法另收等额共鸣税，纯武技免税。','施法有 30% 概率失败，仍扣除费用。标记者成功施法时，术核回响 15 MP，下轮对该施法者再加 20% 抗性。'],
   ['渊潮湮灭·万象归无','展开渊潮回响，消耗 300 MP。全队承受 10d8 精神伤害。感知 DC26 失败时封锁最高耗魔法术 3 轮，无可封锁法术则本场 MP 上限 −5。','之后 3 轮，领域内敌方法伤额外 ×1.5。注意穿盾连锁。']
  ],[
   ['残渣的绝望','霸体免控。每轮恢复生命上限的 5%，全队受到 2d6 暗蚀并随机获得两轮减益。近战反伤 20%，最低 2d6，直接扣血。','藤蔓每轮选两人做敏捷 DC22 检定，每人被缠使本体减伤 5%。场上阵亡触发吞噬，回复死者生命上限的 25%，最低 50。队友阵亡后下轮化作傀儡，持续两轮。'],
   ['终末零点','禁止脱离。每轮刷新护盾与持续恢复减半。生命低于 30% 时，感知检定 +4，暴击伤害再乘 1.25。','战术中可让莉莉丝展开魔女王座，阻断 4 轮回复。伊利亚集火时可追加施法，击杀残影前留意吞噬。'],
   ['终焉万骸归葬','生命降至 10% 触发狂暴，历代魔王命中 +4、伤害 +2d8。下一轮起若本体仍在血线内，发动归葬。','敏捷 DC26 失败，承受生命上限 25% 真伤并失去 2 次行动。成功仍承受 8d12 暗蚀。之后吞噬翻倍。']
  ]]
 const short=n=>n.split('·')[0]
 function summaries(){
   const s=Omnis.state,p=s.p,b=s.b,r=s.ready
   const ult=s.used?'已释放':r?(p===3&&b.h*10>b.max?'等待 ≤10%':r<=round?'即将释放':'第 '+r+' 轮释放'):['','样本 '+s.samples.length+' / 3','蓄势中','生命 ≤10%'][p]
   return [[],['反伤 35 / 50%',s.block?'已识破':'同招反噬 50%',ult],
    [s.reboot?'等待重启':s.revived?'已重启':s.overload?'过载':s.boost>=round?'渊潮 ×1.5':'术核 '+b.mp+' MP',s.mark==null?'标记中断':'标记 · '+short(units[s.mark].n),ult],
    [Omnis.active(2)?'禁疗中':'降临 '+s.waves+' / 3 波','禁逃 · 缠绕 '+Omnis.rootCount(),ult]][p]
 }
 function circle(a){
   if(a!==Omnis.boss||!a.h)return ''
   const s=Omnis.state
   const type=s.p===1?'mirror':s.p===2?'arcane':'ash'
   const color=s.ready?'#ff9360':s.p===1?'#eec689':s.p===2?'#76dcff':'#f87979'
   const expanded=s.p===2&&s.boost>=round
   const rune=['','M0 -90 -6 -82 0 -71 6 -82Z','M0 -91 -8 -78 8 -78Z M0 -88V-66','M-8 -82 -3 -77 0 -93 3 -77 8 -82 0 -67Z'][s.p]
   const runes=Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+')" d="'+rune+'"/>').join('')
   return '<svg aria-hidden="true" class="om-floor '+type+(expanded?' expanded':'')+'" style="color:'+color+'" viewBox="-100 -100 200 200" fill="none" stroke="currentColor">'+
    '<circle r="96" stroke-width="1.5"/><circle r="92" stroke-dasharray="1.2 2.82" stroke-width="4"/><circle r="72"/><circle r="67" stroke-width="1.5"/>'+
    '<path d="M0 -69 60 34H-60Z M0 69 -60 -34H60Z M-48 -48H48V48H-48Z" opacity=".85"/><circle r="34"/>'+runes+'</svg>'
 }
 function rail(count){
   const s=Omnis.state
   if(!s)return ''
   const detail=descriptions[s.p],notes=summaries()
   const last=s.trace.findLast(e=>!['豁免','绝望','法则'].includes(e.kind))
   return '<aside class="om-rail om-p'+s.p+(count>1?' compact':'')+'">'+labels.map((label,i)=>
    '<button class="om-seal '+(i===2&&s.ready?'armed':'')+'" onclick="OmnisUI.open('+i+')" title="'+detail[i][0]+' · 点击查看机制">'+glyph(artKeys[s.p][i])+
    '<span><b>'+label+'<em> · '+detail[i][0]+'</em></b><small>'+notes[i]+'</small></span></button>').join('')+
    '</aside>'+(last&&count===1?'<button class="om-recent" onclick="OmnisUI.open(3)"><small>机制记录　/　R'+last.round+'　›</small><b>'+last.kind+'</b><span>'+last.message+'</span></button>':'')
 }
 function tags(a){
   if(!Omnis.state||!a.h)return ''
   const s=Omnis.state
   return [a.id===s.mark?'渊术标记':'',a.bound?'缠绕':'',a.buried?'归葬 ×'+a.buried:'',a.confused?'混乱':'',a.fright>=round?'恐惧':'',a.split===round?'裂解':'',a.disrupt===round?'法则重构':'',a.rend?'破甲 ×'+a.rend:'',a.exhausted?'魔力枯竭':'',...['缓慢','削弱','易伤','失准'].map((n,i)=>Omnis.curse(a,i)?n+'×'+Omnis.curse(a,i):'')].filter(Boolean).join(' · ')
 }
 function counters(){
   const s=Omnis.state,p=s.p,b=s.b
   if(p===1)return ['魔力 '+b.mp+' / 500','待复写 · '+(s.pending.map(k=>k.name).join('、')||'无'),'样本 · '+(s.samples.map(k=>k.name).join('、')||'空'),'最高威力 · '+(s.highest?.name||'暂无')]
   if(p===2)return ['累计法伤 '+s.arc+' / 200','法术命中 '+s.hits+' / 3',s.revived?'重启已耗尽':s.reboot?'等待重启':s.overload?'已过载':'重启可用',s.boost>=round?'渊潮 ×1.5 至 R'+s.boost:'魔力 '+b.mp+' / 1200','免疫 · '+([...s.warded].join('、')||'无')]
   return ['残渣护甲 '+Omnis.rootCount()*5+'%','吞噬 ×'+(s.devour?2:1),'每轮再生 '+(Omnis.active(2)?'已阻断':Math.ceil(b.max*.05)),'血线 '+(100*b.h/b.max).toFixed(1)+'%',s.terminal?'狂暴':'未狂暴']
 }
 function timeline(){
   const s=Omnis.state
   if(s.p!==3)return ''
   return '<div class="om-waves">'+['加尔巴罗斯','奥斯维尔','伊莉丝','亚斯塔禄'].map((n,i)=>{
     const u=units.find(a=>a.shade===i+1)
     return '<div class="'+(u?.h?'live':'')+'">'+'<img class="om-portrait" alt="" src="'+Omnis.portrait(i+1)+'">' +'<strong>'+[75,50,25,25][i]+'% · '+n+'</strong><small>'+['霸体 · 叠加破甲','穿盾射线 · 魔耗翻倍','混乱 · 灵魂汲取','免疫魔法 · 每轮召两兽'][i]+'</small><b>'+(u?u.h?u.h+' / '+u.max+' HP':'已退场':'待降临')+'</b></div>'
   }).join('')+'</div>'
 }
 function options(){
   const s=Omnis.state
   if(!s||phase!=='fight')return ''
   const buttons=[]
   const button=(cmd,label)=>'<button class="gold" onclick="Omnis.'+cmd+'()" '+(!Tactics.actable()||!bonus?'disabled':'')+'>'+label+' · 附赠</button>'
   if(s.p===1&&s.b.order?.mv.echo&&!s.b.order.mv.ultimate&&!s.block)buttons.push(button('interrupt','识破复写 DC20'))
   if(hero.bound)buttons.push(button('resist','挣脱藤蔓 DC22'))
   if(Tactics.actable())buttons.push('<button onclick="tactics()">战术与传奇领域 ›</button>')
   return '<div class="row wrap">'+buttons.join('')+'</div>'
 }
 function content(i){
   const s=Omnis.state,d=descriptions[s.p][i],notes=summaries()
   const top='<div class="om-tabs">'+[...labels,'触发记录'].map((key,j)=>'<button onclick="OmnisUI.open('+j+')" aria-pressed="'+(i===j)+'">'+key+'</button>').join('')+'</div>'
   const trace=s.trace.slice().reverse().map(e=>'<div><small>R'+e.round+'</small><b>'+e.kind+'</b><span>'+e.message+'</span></div>')
   if(i===3)return top+'<div class="om-trace">'+trace.join('')+'</div>'
   return top+'<section class="om-sheet">'+glyph(artKeys[s.p][i])+'<div><small>'+notes[i]+'</small><h3>'+d[0]+'</h3></div><p>'+d[1]+'</p><p>'+d[2]+'</p></section>'+
    '<div class="om-counts">'+['开场 '+s.b.startMax+' HP','当前 '+s.b.h+' / '+s.b.max+' HP',...counters()].map(t=>'<span>'+t+'</span>').join('')+'</div>'+timeline()+options()+
    '<div class="om-trace">'+trace.slice(0,4).join('')+'</div>'
 }
 function open(i){
   if(!Omnis.state)return
   modal('奥姆尼斯 · '+Omnis.titles[Omnis.phase],'<div id="om-detail" data-tab="'+i+'">'+content(i)+'</div>')
   dlg.scrollTop=0
 }
 function refresh(){
   const detail=$('om-detail')
   if(dlg.open&&detail&&Omnis.state)detail.innerHTML=content(+detail.dataset.tab)
   const lane=document.querySelector('.enemy-lane.om-lane')
   if(!lane)return
   if(lane.scrollWidth>lane.clientWidth){
     const selected=$('u'+target)
     if(selected)lane.scrollLeft=selected.offsetLeft+(selected.offsetWidth-lane.clientWidth)/2
     lane.addEventListener('scroll',BattleHUD.redraw,{passive:true})
   }
 }
 function fields(){
   const s=Omnis.state
   if(!s)return ''
   const cards=Omnis.domains.map((name,i)=>{
     const a=Omnis.owner(i)
     if(!a)return ''
     const f=s.fields[i],status=!a.h?'无法行动':f?Omnis.active(i)?i===0?'生效中':'至 R'+f.end:'已用尽':bonus?'展开':'附赠已用'
     return '<button class="om-domain" onclick="Omnis.activate('+i+')" '+(busy||!a.h||!bonus||f||a.confused||a.buried?'disabled':'')+'>'+glyph(['frost','hex','thorn'][i])+'<b>'+name+'</b><em>'+status+'</em><small>'+['每轮 4d6 冰伤，压制火焰','5 轮追加 2d8，魔耗减半，结束后枯竭','4 轮禁疗，每轮 2d12 暗蚀，施术者禁移'][i]+'</small></button>'
   }).join('')
   const statuses=livingAllies().map(id=>units[id]).filter(a=>tags(a)).map(a=>'<span>'+short(a.n)+' · '+tags(a)+'</span>').join('')
   return (cards?'<div class="fp-sec-h">传奇领域 <small>每项限一次 · 消耗附赠动作</small></div><div class="om-domains">'+cards+'</div>':'')+'<div class="om-counts">'+statuses+'</div>'
 }
 const link=()=>Omnis.state?'<button onclick="OmnisUI.open(3)">魔王机制 · '+Omnis.state.trace.length+' 条</button>':''
 return {circle,rail,open,link,tags,fields,refresh}
})()
