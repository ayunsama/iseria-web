(() => {
  // Small landscape plates, drawn in a 200 by 112 view box.
  const paper='#fff1c6',gold='#d99b45';
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const path=(d,fill='none',stroke='currentColor',width=1.5)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const circle=(x,y,r,fill='none',stroke='currentColor',width=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const place=(x,y,content,scale=1,deg=0)=>'<g transform="translate('+x+' '+y+') rotate('+deg+') scale('+scale+')">'+content+'</g>';
  const radial=(n,part)=>repeat(n,i=>place(0,0,part,1,360*i/n));
  const star=path('M0-9L2-2L7 0L2 2L0 9L-2 2L-7 0L-2-2Z',paper,gold,1);
  const sun=circle(0,0,13,paper,gold)+radial(16,path('M0-16V-22','none',gold));
  const pine=path('M0-54L-10-28L-5-30L-15-12L-7-15L-19 0H19L7-15L15-12L5-30L10-28Z','currentColor')+path('M0-39V0M-8-9L0-5L8-9','none',paper,.8);
  const tower=path('M-9 0V-39H9V0Z',paper)+path('M-12-39L0-66L12-39Z','currentColor')+path('M0-66V-75L14-72L0-69Z',gold)+path('M-3-33V-24M3-33V-24M-3-18V-12M3-18V-12','none','currentColor',3);
  const castle=place(-15,0,tower,.72)+place(16,0,tower,.6)+place(0,0,tower)+path('M-25 0V-13H25V0Z',paper);
  const blade=path('M-4 0L-3 50L0 62L4 50V0Z',paper)+path('M0 0V56M-3-1V-21H3V-1M-18 5L-16-2L0-5L16-2L18 5L0 1Z',gold)+circle(0,-23,4,gold)+circle(0,-2,3,'#a54630');

  const flag=path('M0 0V-62M0-60Q18-70 37-52L25-51L32-36Q15-49 0-39Z','#a54630')+path('M4-53L22-47M10-57V-46','none',paper);
  const arch=path('M-40 0V-46A40 40 0 0 1 40-46V0H27V-46A27 27 0 0 0-27-46V0Z',paper)+repeat(9,i=>place(0,-46,path('M0-28V-40'),1,-90+22.5*i))+repeat(4,i=>path('M-40 '+(-10-i*11)+'h13M27 '+(-10-i*11)+'h13'))+place(0,-80,star);
  const scenes=[
    // A cradle under the morning window.
    path('M48 86V37Q100-20 152 37V86M50 42H151M100 11V52M69 23V72M131 23V72','none',undefined,3)+place(100,40,sun,.8)+
    path('M60 61Q76 28 93 61H142Q133 89 104 88H79Z',paper)+path('M60 61H142M77 64Q86 76 84 87M90 62V86M99 62V87M108 62V87M117 62V84M126 62V80M77 87L73 95M122 86L126 95M59 88Q99 109 141 88','none',undefined,2.6)+place(101,73,star),
    // A crystal vessel between two broken gears.
    place(64,60,radial(12,path('M-4-22V-30H4V-22Z','currentColor'))+circle(0,0,22,paper)+circle(0,0,16)+radial(6,path('M0-16V-5','none',undefined,4)))+
    place(137,69,radial(10,path('M-4-19V-26H4V-19Z',gold))+circle(0,0,20,paper)+circle(0,0,13))+
    path('M76 89V35L100 13L124 35V89Z','currentColor')+path('M84 79V39L100 24L116 39V79Z','#9cd2bb',paper)+path('M100 31L111 50L100 73L89 50ZM89 50H111M100 31V73')+path('M66 94L72 83H128L134 94Z',gold)+place(101,17,star),
    place(101,82,castle,.53)+place(100,97,arch)+path('M73 92L55 110M127 92L145 110M63 102H137M69 96H131')+place(127,36,star,.8),
    place(32,94,flag,1,-9)+place(167,94,flag,.82,17)+place(100,47,sun,1.55)+place(100,41,blade,1.05,12)+path('M58 103L80 89L108 86L127 98L139 106Z','currentColor')+path('M78 94L104 90L96 97','none',paper),
    place(100,55,circle(0,0,43,paper)+circle(0,0,38)+circle(0,0,29,'none',gold,3)+radial(12,path('M0-9V-31')+circle(0,-34,2.7,gold))+circle(0,0,18,'currentColor')+radial(8,path('M0-11L4 0L0 11L-4 0Z',gold,paper,.7))+circle(0,0,5,paper))+path('M24 90Q65 113 172 19M25 25Q91 89 171 93','none',gold,2),
    place(100,42,sun,1.52)+[-1,1].map(s=>'<g transform="translate(100 58) scale('+s+' 1)">'+path('M12 9Q37-33 79-33Q69-13 47-9L67-11Q55 6 37 7L50 9Q37 23 14 21Z',paper)+path('M18 12Q46-16 67-26M24 14L52-3M27 16L39 12')+'</g>').join('')+path('M69 49L88 64L100 43L112 64L131 49L121 85H79Z',gold)+path('M79 77H121M79 82H121')+place(100,66,star),
    path('M120 0L85 37L103 44L67 82L89 79L71 112L131 65L110 63L144 22L120 28Z','currentColor',gold)+place(100,54,circle(0,-20,17,gold)+circle(0,-20,11,'currentColor',paper)+path('M-4-3V41H13V33H5V29H13V21H4V-3Z',gold,paper)+place(0,-20,star),1,-34)+place(54,38,star)+place(145,80,star),
    path('M67 18H133M67 93H133M74 20V91M126 20V91','none',undefined,4)+path('M79 22H121Q121 40 102 55Q121 71 121 89H79Q79 71 98 55Q79 40 79 22Z',paper)+path('M84 34H116L100 54ZM81 87L100 74L119 87Z',gold,gold)+place(98,43,blade,1.08,39),
    place(137,70,castle,.86)+path('M26 98V66Q103 56 174 69V98H153V89A16 16 0 0 0 121 89V98H113V91A21 21 0 0 0 71 91V98H62V89A14 14 0 0 0 34 89V98Z',paper)+path('M26 73Q100 63 174 76M36 103H65M70 98H93M98 105H126M130 99H167')+place(54,45,sun,.75)
  ];
  window.izPlate=i=>{
    const [ink,sky,hills]=[['#734625','#f2ceb0','#bd8652'],['#375955','#b6d6c8','#55807e'],['#4b4962','#cabfd4','#83799a'],['#723829','#edb28d','#ad5e41'],['#474564','#b6c7d5','#696385'],['#855222','#f4d595','#b38d4f'],['#31595f','#98c5c0','#568780'],['#594253','#dcc0ad','#966876'],['#36564b','#c4d6b4','#729171']][i];
    const el=document.createElement('span');
    el.className='story-plate';
    el.innerHTML='<svg aria-hidden="true" viewBox="0 0 200 112" stroke-linejoin="round" stroke-linecap="round" color="'+ink+'">'+
      '<rect width="200" height="112" fill="'+sky+'"/>'+circle(99,68,60,'#fff3cf88','none')+
      '<g opacity=".47">'+repeat(16,n=>path('M'+(n*19%160)+' '+(n*13%54+7)+'h'+(13+n%4*6),'none',paper,1))+
      path('M0 68L28 38L50 61L78 27L129 73L166 34L200 66V112H0Z',hills,'none')+
      path('M0 58L45 81L62 66L111 90L151 61L200 88V112H0Z',ink,'none')+'</g>'+
      path('M0 81Q41 76 76 99Q162 69 200 84V112H0Z',hills,'none')+
      scenes[i]+[0,1].map(s=>'<g transform="translate('+(s*200)+' 0) scale('+(1-2*s)+' 1)">'+place(6,104,pine,.8+s*.35)+place(21,106,pine,.6)+place(34,109,pine,.36)+path('M0 105L47 102L83 112H0Z',ink,ink)+repeat(9,n=>path('M'+(n*4)+' 104l8-3','none',paper,.8))+'</g>').join('')+
      '<rect x="4" y="4" width="192" height="104" fill="none" stroke="'+paper+'"/></svg>';
    return el;
  };
})();
