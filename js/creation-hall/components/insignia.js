/* 以职业纹章的中心为原点，外圈由 career-crests 统一绘制。 */
window.izDrawInsignia=({path:p,at:a,mirror:m,ring:r,radial:wheel,gold:g,ivory:w,ink:k,jade:j,ruby:red,extra:e,marks,star,leaf,wings,sun,eye,skull,cog,horns,ram,crystal,shield,sword,bow,axe,flame,wand,heart,moon,tower,quill,coin,bolt,bag,book,crown,hour,jewel})=>{
  const cut=d=>p(d,k,w,2.5), line=(d,c=g,n=3)=>p(d,'none',c,n);
  const gilt=d=>p(d,g,w,1.6), dot=(x,y,size=3,c=j)=>a(r(size,c,w,1),x,y);
  const small=(shape,x=0,y=0,s=.48,angle=0)=>a(shape,x,y,angle,s);
  const waves=m(line('M0 21Q9 13 18 21T32 21M0 30Q9 22 18 30T26 30',j));
  const mountain=cut('M-36 22L-12-24L0-6L11-32L36 22Z')+gilt('M-23-3L-12-24L-4-10L-13-13ZM0-6L11-32L23-6L12-13Z');
  const pine=cut('M0-35L18-10H10L25 9H14L30 26H-30L-14 9H-25L-10-10H-18Z')+line('M0-16V34M-11 2L0 10L11 2M-15 15L0 24L15 15',j);
  const ear=m(gilt('M0 15Q-33 9-31-24Q-10-15 0 15Z')+line('M-26-16L-5 10',k,2));
  const elf=ear+small(leaf,0,11,1.2)+small(jewel,0,17,1.3);
  const anvil=cut('M-34-14H32V-1H19Q4 8 24 23V28H-19V23Q-3 13-13 2Q-31-1-34-14Z')+line('M-25-7H31M-10 21H13')+small(star,2,-24,.35);
  const tusks=m(gilt('M-2 22Q-35 19-30-22Q-17 4-5 3Z'))+line('M-15-19L0-8L15-19M-13-7L0 4L13-7',red,5);
  const tail=cut('M-26-28Q-2-28 0-7Q5-27 31-34Q31-10 10-4Q18 12 3 25Q-12 37-28 19Q5 23-8-3Q-26-7-26-28Z')+line('M-19-21L0-3L23-25M0-3Q13 18-9 24',j);
  const dragon=cut('M-34-26L-7-18L6-35L4-19L26-28L16-10L31 9L19 19L4 11L-5 13L7 32L-28 21L-17 13L-30 7L-16-3Z')+gilt('M-11-10L13-6L5 1Z')+dot(5,-5,2,k)+line('M15 8L23 10M-19 15L-3 23');
  const clover=wheel(4,small(heart,0,-15,.48))+dot(0,0,5);
  const goblin=ear+cut('M-20-10L0-23L20-10L13 17L0 30L-13 17Z')+m(gilt('M-16-5L-4 0L-9 5Z'))+line('M-7 13H7M0 0L-4 8H2',j,2);
  const bat=m(cut('M0-6L-9-19L-10-7Q-31-26-37-18Q-21-9-28 9Q-12 1-6 15L0 8'))+p('M0 7Q-18 32 0 33Q18 32 0 7Z',red,w);
  const scale=cut('M-12-10Q0-19 12-10Q13 4 0 13Q-13 4-12-10Z')+line('M-7-6L0 4L7-6',j);
  const scales=small(scale,0,-20,1)+m(small(scale,15,-4,1))+small(scale,0,13,1.25);
  const fish=cut('M-35 0Q-12-33 17-7L32-18V18L17 7Q-12 33-35 0Z')+line('M-14-13Q-5 0-14 13M-1-9L5 0L-1 9',j)+dot(-22,-2);
  const orb=wheel(3,'<ellipse rx="12" ry="34" stroke="'+w+'" stroke-width="2.5" fill="none"/>')+r(7,j)+dot(0,-33);
  const mask=cut('M-25-24L0-17L25-24L20 11L0 33L-20 11Z')+m(gilt('M-19-10L-5-4L-9 4L-18 0Z'))+line('M0-17V10M-7 16H7');
  const split=pathHalf();
  function pathHalf(){return p('M0-31A31 31 0 0 1 0 31C-31 20 31-20 0-31Z',j,w)+r(31,'none',w)+dot(0,-16,5,k)+dot(0,16,5,g)}
  const wolf=cut('M-29-30L-9-19H9L29-30L23-6L30 7L15 15L6 30H-6L-15 15L-30 7L-23-6Z')+m(gilt('M-21-8L-5-2L-10 5Z'))+gilt('M-7 16H7L0 24Z')+small(jewel,0,-10,.8);
  const paw=m(dot(12,-20,7,g)+dot(27,-5,6,g))+p('M0-6C11-6 33 26 13 24L0 21L-13 24C-33 26-11-6 0-6Z',g,w);
  const snake=line('M-21 26C32 37 30 4 0 3C-32 2-28-24 2-23',w,8)+line('M-21 26C32 37 30 4 0 3C-32 2-28-24 2-23',g,4)+cut('M0-24L11-34L28-24L11-14Z')+dot(12,-24);
  const wind=line('M-29-9H12C34-9 24-34 11-23M-35 1H26Q38 1 32-10M-20 12H10C29 12 19 35 5 25',w,4)+dot(-27,12);
  const frost=wheel(6,line('M0 0V-33M-8-25L0-17L8-25',j,3))+r(8,k,w)+jewel;
  const trident=line('M0 33V-30M-21-18V-4Q0 19 21-4V-18',w,4)+m(gilt('M-26-10L-24-29L-14-15Z'))+small(jewel,0,-24,1.25);
  const grain=m([0,1,2,3].map(i=>a(gilt('M0 0Q-16 0-15-15Q0-13 0 0Z'),0,17-i*10)).join(''))+line('M0 32V-20')+small(leaf,0,-14,.6);
  const flower=wheel(6,small(leaf,0,0,.93))+r(10,g,w)+dot(0,0,5);
  const anchor=line('M0-13V29M-16-9H16M-30 6Q0 48 30 6',w,5)+m(gilt('M-34-3L-32 15L-17 6Z'))+a(r(8,k,w,3),0,-23);
  const boat=cut('M-33 8H34L21 21H-20Z')+gilt('M-3-31V3H-29Q-8-12-3-31ZM3-26L28 2H3Z')+waves;
  const arch=cut('M-33 27V-14L0-32L33-14V27H17V6A17 17 0 0 0-17 6V27Z')+line('M-30-10H30M-26-6V20M26-6V20')+dot(0,-19);
  const bridge=cut('M-35 14V-8Q0-21 35-8V14H23Q0-20-23 14Z')+waves+line('M-28-22V-6M28-22V-6M0-25V-12');
  const tent=cut('M-34 23L0-24L34 23Z')+gilt('M-13 23L0-5L13 23Z')+line('M0-22V-35L15-30L0-27');
  const scalesOfLaw=line('M0-26V26M-17 27H17M-24-14H24',w)+m(line('M-20-14L-32 8H-8Z')+gilt('M-32 8Q-20 24-8 8Z'))+jewel;
  const lighthouse=cut('M-15 24L-9-16H9L15 24ZM-15-16L0-32L15-16Z')+line('M-12 9L11 1M-9-3L10-10',red,5)+m(line('M17-11L34-17M17-6L34-2'))+waves;
  const key=a(r(13,k,w,4),0,-16)+line('M0-3V32M0 17H14V26H8',w,5)+small(jewel,0,-16,.9);
  const lamp=cut('M-22-14L0-28L22-14L15 20H-15ZM-20 25H20')+line('M-22-14H22M-12-14L-8 19M12-14L8 19')+small(flame,0,4,.36);
  const chain=m(a('<rect x="-11" y="-19" width="22" height="38" rx="11" fill="none" stroke="'+w+'" stroke-width="5"/>',15,-8,37))+small(bolt,0,6,.86);
  const scroll=cut('M-24-26H18Q29-26 27-13H17V22Q17 30 8 30H-21Q-31 30-30 18H-22Z')+line('M-22 18H8Q6 29 15 27M17-25V-12M-13-11H10M-13-2H10M-13 7H2');
  const mushroom=p('M-34 3Q-26-35 0-30Q26-35 34 3Q0 14-34 3Z',red,w)+cut('M-7 6H7L14 27Q0 35-14 27Z')+dot(-15,-7,5,w)+dot(6,-16,7,w)+dot(21,-5,3,w);
  const seed=line('M0 32Q-7 7 12-19',w)+a(leaf,2,0,38,.98)+a(leaf,-1,12,-54,1)+line('M-21 31Q0 22 21 31');
  const gate=arch+small(star,0,9,.5);
  const herd=m(small(pine,17,4,.66))+small(pine,0,0,.97);
  const vial=cut('M-9-31H9V-7L27 18Q32 30 19 30H-19Q-32 30-27 18L-9-7Z')+p('M-12 5H12L23 23H-23Z',j,j)+line('M-14-30H14',g,5)+dot(3,-4);
  const tunic=cut('M-11-28Q0-11 11-28L32-17L25 1L17-3L20 28H-20L-17-3L-25 1L-32-17Z')+line('M-18 11H18M-18 17H18M-8-19L6-6M8-19L-6-6')+dot(0,14,4);
  const band='<ellipse rx="20" ry="23" cy="8" stroke="'+w+'" fill="none" stroke-width="5"/>'+small(crystal,0,-18,.55);
  const helm=cut('M-25 15V-7Q-25-30 0-30Q25-30 25-7V15L8 30V5L22-4L4 0V30H-4V0L-22-4L-8 5V30Z')+line('M0-30V-6M-17-13L0-8L17-13');
  Object.assign(e,{elf,anvil,tusks,tail,dragon,clover,goblin,bat,scales,fish,orb,mask,split,wolf,paw,snake,wind,frost,trident,grain,flower,anchor,boat,arch,bridge,tent,scalesOfLaw,lighthouse,key,lamp,chain,scroll,mushroom,seed,gate,herd,vial,tunic,band,helm,mountain,pine,moon,sun,eye,skull,hour,tower,ram,ear,star,jewel,waves});
  const halo=(shape,sign)=>small(shape,0,6,.82)+small(sign,0,-24,.36);
  const pair=(left,right)=>small(left,-13,5,.67,-18)+small(right,13,-4,.67,18);
  const badge=(base,sign)=>small(base,-3,-5,.86)+a(r(15,k,g,2),17,17)+small(sign,17,17,.36);
  const human=small(shield,0,3,.9)+small(sun,0,-1,.49);
  const races={人类:human,精灵:elf,矮人:anvil,兽人:tusks,翼民:wings+small(quill,0,8,.71),海妖:tail,龙裔:dragon,半身人:clover,地精:goblin,血族:bat,蜥蜴种:scales,鱼人:fish,先民:orb,魔族:horns+small(mask,0,6,.8),械灵:cog+small(eye,0,0,.62),混血种:split,炎脉龙裔:badge(dragon,flame),咩咩羊:halo(ram,flower)};
  const faith={无信仰:seed,圣光神:sun+small(sword,0,0,.91),战争之主:marks.战士+small(helm,0,6,.65),海潮母神:trident+waves,
    星辉之树:halo(herd,star),炉心父神:halo(anvil,flame),苍狼大父:moon+small(wolf,6,4,.78),风灵:wind,深渊之潮:small(eye,0,-8,.95)+waves,
    冰祖:frost,大蛇母:snake,沼牙:small(tusks,0,-5,.94)+waves,大地父:mountain+small(leaf,0,22,.65),赤日猎主:small(sun,-6,-7,.75)+bow,
    灶火小神:lamp,洞穴之母:arch+small(crystal,0,10,.54),暗月:moon+small(bat,10,-6,.57),泡沫王:small(crown,0,-15,.62)+dot(-15,11,10)+dot(9,20,12)+dot(22,0,6),
    奥术之环:r(30)+wheel(3,small(jewel,0,-30,1))+small(orb,0,0,.62),齿轮先知:cog+small(hour,0,0,.68),无面之主:mask,
    巨狼灵:wolf,铁角灵:horns+small(helm,0,8,.75),巨熊灵:paw,裂风灵:wings+small(bolt,0,5,.76),暗鳞灵:badge(scales,moon),泥牙灵:badge(tusks,paw),
    炎祖:small(flame,-8,0,.92)+small(dragon,7,3,.8),丰收与四季之神:grain,城垣与工匠之神:badge(tower,anvil),界碑与契约之神:scalesOfLaw,星晷与航路之神:halo(boat,star)};
  const opening=[seed+small(star,-16,-21,.36),cog+small(crystal,0,0,.66),gate,helm+small(sword,0,-3,.82,39),wheel(5,small(jewel,0,-25,1.45))+r(15)+small(star,0,0,.47),wings+small(crown,0,3,.73),a(key,0,0,41),hour+small(sword,0,0,.98,-38),bridge+small(sun,0,-19,.52)];
  const stories=[opening[0],badge(hour,orb),chain,small(skull,0,-6,.83)+waves,coin+small(bolt,0,0,1),helm,anchor+small(chain,0,0,.72),badge(tent,sword),a(crown,0,3,35)+small(jewel,-20,23,.85),wind+small(star,-13,18,.43),wings+small(shield,0,4,.74),badge(goblin,seed),halo(book,sun),badge(cog,jewel),pair(moon,wand),badge(scroll,crown),opening[2],mushroom,opening[1],horns+small(eye,0,9,.74),badge(ram,crown),badge(ram,bag),badge(dragon,heart),opening[4],opening[5],opening[6],opening[7],
    halo(skull,crown),badge(axe,chain),badge(book,chain),badge(sun,chain),badge(bow,chain),badge(sword,chain),badge(skull,cog),badge(helm,sun),badge(helm,crown),badge(anvil,tower),badge(boat,sword),badge(book,leaf),badge(bag,shield)];
  const regions=[
    [cog,[crown,cog,tower,anchor,grain,flower,pine]],
    [crown,[tower,shield,coin,book,mountain,flower,moon,bridge,fish,orb]],
    [coin,[boat,wand,scalesOfLaw,lighthouse,quill,bag,mask]],
    [anvil,[arch,mountain,tower,flame,vial]],
    [tusks,[wind,tent,wings,ram,paw,fish,snake,wolf]],
    [tail,[trident,flower,boat,fish]],
    [dragon,[anvil,flame,star,tower,frost]],
    [wings,[boat,wind,coin,sun,arch]],
    [leaf,[seed,herd,skull,crown,leaf]],
    [skull,[anchor,tent,mask]],
    [sun,[boat,tower,fish,snake,crown,herd]],
    [flame,[arch,book,snake,gate,leaf,vial,frost,wind]],
    [eye,[crown,cog,tower,anchor,book,shield,boat,grain,anvil,vial,wings,dragon,tail,skull]],
    [sword,[crown,tower,grain,bridge,lighthouse]],
    [boat,[anchor,boat,lighthouse,tower,tent]],
    [gate,[star,seed,wind,frost,mountain,flame,scales,cog]]
  ];
  const locations=new Map();
  // Bind the original geography before DLC filters can change option indices.
  const zones=['奥尔德南','阿尔比恩','卡兰蒂亚','多尔海姆','乌尔加特','涅瑞廷','尼弗海姆','艾瑟尔','希尔凡','莫尔加纳','乌尔坎','终焉纪元·火种','终焉纪元·教廷','西境诸王国','南境自由港','附属小世界'];
  document.querySelectorAll('#cc-location optgroup').forEach(group=>{
    const i=zones.findIndex(z=>group.label.startsWith(z));
    if(i<0)return;
    const [seal,landmarks]=regions[i];
    Array.from(group.children).forEach((o,n)=>{
      if(!landmarks[n])return;
      const key='place-'+i+'-'+n;
      e[key]=badge(landmarks[n],seal);
      locations.set(group.label+'|'+o.value,key);
    });
  });
  const bios=new Map();
  const names='从零转生 时钟塔叛逃研究员 异端审判庭逃犯 莫尔加纳唯一生还者 商会破产合伙人 帝国退役老兵 深海叛逃奴隶 远征军逃兵 被流放的落魄贵族 失忆的流浪者 异界勇者 转生为哥布林 神官见习 高等机灵 魔女学徒 继承爵位 异世界穿越 偶遇传说蘑菇人 先民苏醒 魔族深渊民 白云头冠 软草甸 大炎龙朝 群穿 世界眷顾之子 裂隙门钥 最后的勇者 魔王· 狂战士· 元素法师· 神官· 猎人· 战士· 不死人· 圣殿西征 艾森铁冠 瓦尔七塔 自由港私掠 西境旧神 南境抗税'.split(' ');
  names.forEach((name,i)=>{e['bio-'+i]=stories[i];bios.set(name,'bio-'+i)});
  opening.forEach((svg,i)=>e['opening-'+i]=svg);
  for(const [name,svg] of Object.entries({...races,...faith}))e['origin-'+name]=svg;
  Object.assign(e,{'origin-男':a(r(18,k,w,3),-6,6)+line('M7-7L27-27M9-27H27V-9',w,4),'origin-女':a(r(18,k,w,3),0,-10)+line('M0 8V33M-12 21H12',w,4),'origin-不明':moon+small(jewel,9,-7,1.3),
    探求者之眼:eye+small(star,0,0,.44),元素的神授:wheel(4,small(crystal,0,-21,.45))+jewel,森林的神授:herd+small(star,0,-4,.38),
    弓术的回响:bow+small(moon,-12,-9,.48),贤者命格:halo(book,orb),ring:band,
    lore:scroll,unlock:key,kingdom:scalesOfLaw,clans:pair(helm,shield),profession:pair(axe,sword),region:mountain,
    history:hour,events:lamp,crafting:anvil,story:small(book,0,8,.9)+small(quill,9,-10,.78),horizon:small(sun,0,-9,.7)+waves});
  window.izOriginIcon=(key,o,text,fallback)=>{
    if(!o)return fallback;
    if(key==='location')return locations.get(o.parentElement.label+'|'+o.value)||fallback;
    if(key==='identity-preset')return bios.get(names.find(n=>text.startsWith(n)))||fallback;
    if(key==='hybrid'){
      const parents=text.split(/[×+]/).map(t=>Object.keys(races).find(name=>t.includes(name)));
      if(parents.length===2&&parents.every(Boolean)){
        const id='hybrid-'+parents.join('-');
        e[id]??=pair(...parents.map(n=>races[n]));
        return id;
      }
    }
    const id='origin-'+text.split(/[ ·（(/]/)[0];
    return e[id]?id:fallback;
  };
};
