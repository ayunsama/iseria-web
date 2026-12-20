/* Web presentation adapter. Never overwrite a message's original content or game variables. */
(function(ST){
  "use strict";
  const sceneTag=/<scene\b([^>]{0,512})>/i;
  function readScene(raw){
    const attrs=String(raw||"").match(sceneTag)?.[1];
    if(!attrs)return null;
    const result={};
    for(const [,name,value] of attrs.matchAll(/\b(location|time|mood|weather)\s*=\s*["'“]([^"'”<>\n]{1,90})["'”]/gi)){
      result[name.toLowerCase()]=value.trim();
    }
    return result.location?result:null;
  }
  function action(line){
    return line.replace(/^\s*(?:[-*•]\s+|[（(]?\d{1,2}[）).、．]\s*)/,"").replace(/\*\*/g,"").trim();
  }
  function format(body,options=[],raw="",live=false){
    let text=String(body||"").replace(/\r\n?/g,"\n");
    const scene=readScene(text)||readScene(raw);
    text=text.replace(/<(?:章节)>([^<]{1,80})<\/章节>/g,"**$1**\n\n")
      .replace(/\{([^{}\n]{1,20})\}<([^<>|/\n]{1,20})(\|[^<>\n]{0,30})?>([\s\S]*?)<\/\2>/g,(_,who,tag,mood,line)=>/[<>|/]/.test(who)?line:"<"+who+(mood||"")+">"+line+"</"+who+">");
    text=text.replace(/<\/?(?:maintext|content)\s*>/gi,"")
      .replace(/<scene\b[^>]{0,512}>([\s\S]*?)<\/scene\s*>/gi,(tag,caption,offset,src)=>{
        const line=caption.trim();
        return src.slice(offset+tag.length).trimStart().startsWith(line)?"":line+"\n\n";
      }).replace(/<\/?scene\b[^>]*>/gi,"");
    const choices=[];
    text=text.replace(/<(选项栏|options?)>([\s\S]*?)<\/\1>/gi,(_,tag,lines)=>{
      choices.push(...lines.split("\n").map(action).filter(Boolean));return "";
    });
    const heading=/^(?:[ \t]*-{3,}[ \t]*\n+)?[ \t]*(?:#{1,4}\s*)?(?:\*\*)?【?(?:你(?:现在|接下来)?可以(?:立即)?采取(?:以下|的)?行动|你可以选择|可选行动|行动选项|接下来的行动|你会怎么做|选项栏|行动选择|可采取的行动)[：:？?】\s*]*$/m.exec(text);
    if(heading){
      const rest=text.slice(heading.index+heading[0].length).trim();
      const lines=rest.split(/\n+/).map(s=>s.trim()).filter(Boolean);
      const valid=lines.length>=2 && lines.length<=8 && lines.every(s=>/^(?:[-*•]\s+|(?:\*\*)?[（(]?\d{1,2}[）).、．])/.test(s));
      if(valid||live){
        text=text.slice(0,heading.index);
        if(valid)choices.push(...lines.map(action));
      }
    }
    if(live)text=text.replace(/<(?:选项栏|options?)>[\s\S]*$/i,"").replace(/<[^>]*$/,"");
    const canonical=Array.isArray(options)?options.map(x=>action(String(x))).filter(Boolean):[];
    return {text:text.trim(),scene,options:[...new Set(canonical.length?canonical:choices)]};
  }
  ST.storyFormat=format;
  ST.readScene=readScene;
  ST.displayWorld=function(chat,stream){
    const world={...chat?.variables?.世界};
    const msgs=chat?.messages||[];
    let scene=readScene(stream);
    for(let i=msgs.length-1;!scene&&i>=Math.max(0,msgs.length-20);i--){
      const m=msgs[i];
      if(m.role!=="assistant")continue;
      scene=m.parsed?.scene||readScene(m.parsed?.maintext)||readScene(m.content);
      if(!scene && !/^(某处未知|未知境域|未定区域|未知地点|未知)?$/.test(world.当前地点||world.当前位置||""))break;
    }
    if(scene){
      world.当前地点=scene.location;
      if(scene.time)world.时间=scene.time;
      if(scene.weather)world.天气=scene.weather;
      world.sceneMood=scene.mood;
    }
    return world;
  };
})(window.ST);
