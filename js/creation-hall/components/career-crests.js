(() => {
  // All engraved motifs share a 100-unit dial. Local coordinates put the hub at (0,0).
  const gold='#e3b967', ivory='#fff1bc', ink='#131f2e', jade='#7be1cb', ruby='#ff8663';
  const path=(d,fill='none',stroke=gold,width=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const ring=(r,fill='none',stroke=gold,width=2)=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const at=(svg,x=0,y=0,angle=0,scale=1)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+svg+'</g>';
  const radial=(count,svg)=>Array.from({length:count},(_,i)=>at(svg,0,0,i*360/count)).join('');
  const mirror=svg=>svg+'<g transform="scale(-1 1)">'+svg+'</g>';
  const star=path('M0-32L7-7L24 0L7 7L0 32L-7 7L-24 0L-7-7Z',ivory)+path('M0-23V0L-16 0ZM0 23V0H16Z',gold,gold,1);
  const jewel=path('M0-9L6 0L0 9L-6 0Z',jade,ivory,1.5);
  const sword=path('M-5 13V-25L0-39L5-25V13Z',ivory)+path('M0-32V13L5 10V-24Z',gold,gold,1)+path('M-3 15H3V32H-3Z',ink)+path('M-18 8L0 13L18 8L15 15L0 19L-15 15Z',gold,ivory,1.4)+at(jewel,0,14,0,.68)+at(ring(3,gold),0,34);
  const shield=path('M0-32Q12-23 28-23L25 5Q22 23 0 36Q-22 23-25 5L-28-23Q-12-23 0-32Z',ink,ivory,3)+path('M0-24L20-17L18 5Q15 18 0 28Q-15 18-18 5L-20-17Z')+path('M0-24L20-17L18 5Q15 18 0 28Z','#85532e',gold,1);
  const bow=at(path('M-28-27Q12-32 26 0Q12 32-28 27L-6 24Q10 17 19 0Q10-17-6-24Z',gold,ivory)+path('M-28-27L-23 0L-28 27', 'none',ivory,1.3)+path('M-36 0H36M-33-5L-25 0L-33 5M-26-5L-18 0L-26 5')+path('M37 0L24-5L27 0L24 5Z',ivory),0,0,-43);
  const axe=path('M-3-34H3V34H-3Z',gold)+mirror(path('M2-22Q22-15 27-32Q38-14 27 3Q18-10 2-7Z',ivory)+path('M24-26Q33-15 24-3'))+at(jewel,0,-15);
  const flame=path('M-8-37Q15-26 11-6Q20-10 19-21Q42 16 9 31Q-26 41-27 6Q-28-4-14-18Q-17-4-10-2Q2-18-8-37Z',ruby,ivory)+path('M0 31Q-20 24-6 6L-4 13Q6 5 5-8Q23 21 0 31Z',ivory);
  const leaf=path('M0 0Q-20-20 0-37Q20-20 0 0Z',ink,ivory)+path('M0 0V-29M0-12L7-20M0-17L-6-23');
  const wings=mirror(path('M4 8Q14-19 38-23Q34-11 21-7L34-10Q29 2 15 3L26 3Q19 15 6 15Z',gold,ivory,1.6));
  const sun=radial(12,path('M-3-18L0-32L3-18Z',gold,ivory,1))+ring(15,ink,ivory)+ring(10,gold)+at(star,0,0,0,.35);
  const eye=path('M-34 0Q0-34 34 0Q0 34-34 0Z',ink,ivory)+ring(13,gold)+path('M0-12Q10 0 0 12Q-10 0 0-12Z',ink,ink);
  const skull=path('M-14 11C-39 0-27-30 0-30S39 0 14 11L12 25H-12Z',ivory)+mirror(path('M-20-8L-5-2Q-17 12-20-8Z',ink,ink)+path('M-5 16V24','none',ink))+path('M0 3L3 11H-3Z',ink,ink);
  const cog=radial(10,path('M-4-24V-33H4V-24Z',gold))+ring(26,ink,ivory,3)+ring(19)+radial(6,path('M0-19V-9','none',gold,4))+ring(8,ink);
  const horns=mirror(path('M-7-6C-22-29-39-12-32 1S-14 1-22-5Q-18 8-28-2C-34-14-14-18-14 2Z',gold,ivory,1.7));
  const ram=horns+path('M-16-7Q0-19 16-7L9 17L0 25L-9 17Z',ink,ivory)+mirror(path('M-12 0L-5 5L-11 5Z',gold))+at(jewel,0,-6,0,.54);
  const crystal=path('M0-34L18-12L12 13L0 33L-12 13L-18-12Z','#236879',ivory)+path('M0-34L7-10L0 33L-7-10ZM-18-12L-7-10H7L18-12M-12 13L0 6L12 13','none',jade);
  const wand=path('M-2 36L-4-9H4L2 36Z',gold)+path('M-17-24L0-5L17-24L12-5L0 3L-12-5Z',ivory)+at(jewel,0,-21,0,1.45);
  const marks={
    无职业:ring(26)+radial(8,path('M0-29V-34'))+at(star,0,0,30)+ring(4,ink),
    战士:at(sword,0,0,43)+at(sword,0,0,-43),
    骑士:shield+at(star,0,0,0,.53),
    猎人:bow,
    斥候:path('M-27-28Q-14 19 31 16Q2 32-20 7Z',ivory)+at(sword,4,0,39,.94),
    狂战士:at(axe,0,0,36)+at(axe,0,0,-36),
    元素法师:flame+at(star,26,-19,0,.35),
    符文师:ring(31)+path('M0 34V-34L19-16L-16 14M-20-18L17 17M-16-22L-20-18L-24-14','none',ivory,4),
    塑能师:radial(6,path('M-5-23L0-37L5-23L0-15Z',gold))+ring(15,ink)+at(star,0,0,0,.58),
    死灵法师:radial(4,at(path('M-4-34L0-30L4-34M0-30V-10','none',gold,4),0,0,45))+skull,
    召唤师:ring(33)+radial(3,path('M0-32L28 16H-28Z'))+radial(3,at(ring(4,jade),0,-31))+at(eye,0,0,0,.52),
    圣光法师:wings+wand,
    邪术师:path('M-23-28A35 35 0 1 0 23-28Q0 33-23-28Z',gold)+at(eye,0,-6,0,.82),
    德鲁伊:radial(5,leaf)+ring(7,jade),
    精灵术士:mirror(at(leaf,0,12,-54))+wand,
    魔兽使:mirror(at(ring(7,ivory),-10,-22)+at(ring(6,gold),-26,-9))+path('M0-7C-11-7-31 19-21 26Q-13 30 0 24Q14 30 21 26C31 19 11-7 0-7Z',ivory)+at(jewel,0,10),
    神官:at(sun,0,-13,0,.78)+path('M-32 1Q-12 0 0 11Q12 0 32 1V24Q12 23 0 33Q-12 23-32 24ZM0 11V33',ink,ivory,3),
    圣殿骑士:wings+at(shield,0,3,0,.82)+path('M0-13V19M-10-4H10','none',ivory,5),
    魔剑士:at(crystal,0,0,-35)+at(sword,0,0,34)+at(star,-23,-20,0,.33),
    药剂师:path('M-11-32H11V-25H7V-9A23 23 0 1 1-7-9V-25H-11ZM-7-25H7',ink,ivory)+path('M-18 8Q-7 0 0 7T18 7A18 18 0 0 1-18 8Z',jade,jade)+at(ring(4,jade),18,-17)+at(ring(2,jade),26,-27),
    魔导技师:cog+at(jewel),
    驭械术士:at(cog,0,9,0,.72)+path('M-26-28L26-21M-26-28L-18 10M26-21L18 10M0-24V-8')+at(eye,0,8,0,.63),
    祭司:at(sun,0,-10,0,.95)+path('M0 7V35M-13 10V24M13 10V24','none',ivory,4),
    战团武士:mirror(at(path('M0 37V-18M-7-16L0-38L7-16L0-10Z',ivory,ivory,3),0,0,38))+at(shield,0,4,0,.63),
    狂战团武士:axe+at(skull,0,4,0,.69),
    荒径猎手:bow+at(leaf,-10,15,116,.69)+at(jewel,18,20),
    魔王:horns+path('M-23-15L-9-3L0-32L9-3L23-15L16 15H-16Z',ink,ivory)+at(eye,0,5,0,.57),
    不死人:flame+at(skull,0,12,0,.75),
    连撞卫士:ram,绒毛骑士:shield+at(ram,0,0,0,.62),
    寻草射手:bow+at(leaf,-8,-9,-40,.68),咩语神官:horns+wand,
    炎术士:at(sun,0,0,0,1.18)+at(flame,0,0,0,.78),
    炎祖祭司:wand+at(flame,0,-17,0,.63),
    炎脉武士:flame+at(sword,0,0,43),
    铁冠卫:shield+path('M-16-8L-7 1L0-14L7 1L16-8L11 9H-11Z',ivory)
  };
  const compass=marks.无职业;
  const book=marks.神官;
  const crown=path('M-32-20L-14-6L0-30L14-6L32-20L23 16H-23ZM-22 23H22',ink,ivory,3)+jewel;
  const hour=path('M-24-31H24M-24 31H24M-20-27Q-19-10 0 0Q20 10 20 27H-20Q-20 10 0 0Q20-10 20-27Z',ink,ivory)+path('M-12-18H12L0-5ZM-14 23L0 12L14 23Z',gold);
  const heart=path('M0 30C-66-12-14-43 0-16C14-43 66-12 0 30Z',ruby,ivory);
  const moon=path('M10-34A35 35 0 1 0 32 15A30 30 0 0 1 10-34Z',gold,ivory);
  const tower=path('M-26 27V-8L-31-15V-29H-20V-19H-6V-29H6V-19H20V-29H31V-15L26-8V27H9V13A9 9 0 0 0-9 13V27ZM-26-8H26',ink,ivory);
  const quill=path('M-30 34L22-24M-18 16Q-17-29 31-34L24-9L14-6L21-4Q5 16-18 16Z',ink,ivory)+path('M-18 16L20-22M-9 6V-9M0-4L10-6M-26 32H26');
  const gem=ring(26)+at(crystal,0,0,0,.69);
  const coin=ring(30,ink,ivory,3)+ring(24)+at(star,0,0,0,.6);
  const bolt=path('M12-36L-27 5H-6L-14 35L26-8H6Z',gold,ivory);
  const bag=path('M-11-18V-27Q0-39 11-27V-18M-24 25V-15Q0-26 24-15V25Z M-24-12Q0 13 24-12',ink,ivory)+jewel;
  const extra={
    bianGe:crown+at(sword,0,0,0,.72),xinLu:compass,shengNv:wings+at(sun,0,-5,0,.64),
    jiaoTu:flame+at(tower,0,15,0,.66),xiJing:radial(5,path('M0-37Q36-6 0 0Q17-12 0-37Z',gold,ivory))+jewel,custom:hour+at(quill,17,7,0,.64),
    pqWest:marks.战士+at(sun,0,-18,0,.52),pqSouth:tower+at(flame,0,-23,0,.48),
    pqVendetta:at(sword,0,0,135)+at(heart,0,0,0,.52),pqDemon:horns+flame,
    apDespair:sun+at(ring(20,ink, ruby),4,-2),apSpark:flame+at(star,0,14,0,.4),apRise:flame+at(sword,0,0,-30),
    prequel:marks.战士+at(shield,0,4,0,.68),apocalypse:moon+at(eye,7,-7,0,.72),
    meimei:ram,dayan:flame+at(crown,0,8,0,.78),underground:mirror(at(crystal,16,5,24,.69))+crystal,
    无:at(leaf,0,18,0,1.3),死亡回溯:hour+at(skull,0,-16,0,.33),
    贤者命格:book,魔女命格:moon+at(star,13,-12,0,.54),勇者命格:wings+sword,神龙命格:horns+crystal,
    剑术的恩赐:at(sword,0,0,36)+at(star,-18,-17,0,.38),魔力亲和的恩赐:wings+crystal,命运的硬币:coin,探求者之眼:marks.召唤师,
    剑术的回响:sword,弓术的回响:bow,魔力的回响:gem,信仰的回响:sun,生命的回响:heart,幸运的回响:radial(4,at(heart,0,-15,180,.56))+jewel,
    铁壁的神授:shield+at(tower,0,0,0,.47),元素的神授:marks.塑能师,森林的神授:marks.德鲁伊,命运的神授:hour+at(star,21,1,0,.45),生命的神授:wings+at(heart,0,6,0,.68),
    渡鸦的神授:path('M-34 29L-20-5Q-10-37 14-24L35-9L13-8Q20 25-19 20Z',ink,ivory)+at(ring(3,jade),5,-16)+path('M-22 13L-5-6L-9 5L4 0Q-6 15-22 13Z',gold),
    狂战命格:axe+at(heart,0,8,0,.56),圣女命格:wings+at(star),神射命格:bow+at(eye,-6,-8,0,.41),
    weapon:at(sword,0,0,40),armor:shield,accessory:gem,consumable:marks.药剂师,misc:bag,legendary:crown,craft:quill,
    当前职业:compass,荒灵祭司:marks.祭司,血祭狂战士:marks.狂战团武士,
    coin,wand,bow,axe,book,flame,heart,bag,bolt,shield,sword,quill,crystal,ring:coin,gear:cog
  };
  window.izDrawInsignia({path,at,mirror,ring,radial,gold,ivory,ink,jade,ruby,extra,marks,star,leaf,wings,sun,eye,skull,cog,horns,ram,crystal,shield,sword,bow,axe,flame,wand,heart,moon,tower,quill,coin,bolt,bag,book,crown,hour,jewel});
  const palettes=['#81502b','#225969','#804047','#45386b','#35604d'];
  const ticks=radial(32,path('M0-42V-44','none',gold,1));
  const trim=ring(45,'none',gold,.6)+ticks+ring(39,'none',gold,.65)+radial(4,at(jewel,0,-43,0,.55));
  window.careerCrest = (name,tone) => {
    const tile=document.createElement('div');
    tile.className='career-art';
    const i=Object.keys(marks).indexOf(name);
    const colors=['#485260','#8b3d2e','#394979','#287062','#483569','#995026','#30536a'];
    const family=i<=0?0:i<6?1:i<13?2:i<16?3:i<18?5:i<22?6:i<26?3:i<28?4:i<32?6:1;
    tile.style.setProperty('--enamel',tone==null?colors[family]:palettes[tone%5]);
    tile.innerHTML='<svg aria-hidden="true" viewBox="-58 -58 116 116" stroke-linejoin="round" stroke-linecap="round">'+
      '<g opacity=".72">'+trim+'</g><g class="etched">'+(marks[name]||extra[name]||star)+'</g></svg>';
    return tile;
  };
})();
