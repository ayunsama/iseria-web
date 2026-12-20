/* ==========================================================================
   Iseria 2nd-Level Local Location & Building Cartography Engine
   Generates deterministic interactive parchment maps with labeled buildings
   for every location (125+) inside ISERIA_MAP.REGIONS
   ========================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Deterministic FNV-1a hash + mulberry32 PRNG */
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Nation/Biome Cartography Palettes */
  var PALETTES = {
    empire:    { paper: "#e7d8be", paper2: "#d8c39f", road: "#b99c72", wall: "#52463f", roof: "#7c453a", water: "#5c8194", accent: "#8a4b3a", tree: "#5f7a52", rail: true },
    albion:    { paper: "#efe1c3", paper2: "#dfcca4", road: "#c7aa79", wall: "#685a47", roof: "#8d6338", water: "#55829c", accent: "#b8892a", tree: "#557a49" },
    kallantia: { paper: "#ede2c9", paper2: "#dcd0b2", road: "#c9b288", wall: "#5c6469", roof: "#3b6c80", water: "#3f7d96", accent: "#2a6a7a", tree: "#5a8255", coastal: true },
    dornheim:  { paper: "#dfd1bc", paper2: "#c8b59a", road: "#998268", wall: "#3c3633", roof: "#8b5224", water: "#4f6d78", accent: "#a06020", tree: "#5c6b5a", cavern: true },
    urgat:     { paper: "#ecdbb6", paper2: "#d9c290", road: "#ba9962", wall: "#73583b", roof: "#9c6d37", water: "#5a858c", accent: "#9a7a3a", tree: "#6f7d48", nomadic: true },
    silvantir: { paper: "#e2e6cf", paper2: "#ced6b6", road: "#a8aa82", wall: "#486144", roof: "#3a7a4a", water: "#4c888f", accent: "#3a7a4a", tree: "#3b6e42", forest: true },
    aether:    { paper: "#e6edf0", paper2: "#cddbe3", road: "#a7bec9", wall: "#4e6d7d", roof: "#437e96", water: "#8cb9cf", accent: "#4a8aa0", tree: "#568a80", floating: true },
    nereitin:  { paper: "#d9e4ea", paper2: "#bfd1dc", road: "#8aaab9", wall: "#2e4e6e", roof: "#2a548a", water: "#2a5c8a", accent: "#2a4a8a", tree: "#38757a", coastal: true },
    niflheim:  { paper: "#e5ecf0", paper2: "#cddae2", road: "#9eb3c2", wall: "#475c6e", roof: "#4d7894", water: "#4e7c9e", accent: "#5a8aa8", tree: "#4c6c78", frost: true },
    morgana:   { paper: "#dfd0d5", paper2: "#cbb3bc", road: "#947480", wall: "#452938", roof: "#6e314d", water: "#4d2c42", accent: "#7a3a5a", tree: "#523a48", rift: true },
    ulkan:     { paper: "#ebd7bd", paper2: "#d6ba96", road: "#b89062", wall: "#664935", roof: "#9c4f31", water: "#3c7c85", accent: "#a05a3a", tree: "#4c783f", forest: true }
  };

  /* Hand-curated Building Rosters for Iconic Locations */
  var CURATED = {
    "艾森格拉德": [
      { n: "铁冠宫", k: "皇权中枢", d: "帝国皇帝理政与接见使节的钢铁巍峨宫城，穹顶刻满双头鹰徽。" },
      { n: "中央魔动列车总站", k: "交通枢纽", d: "通往帝国各重镇的蒸汽魔动列车起点，终日回荡汽笛与检票钟声。" },
      { n: "帝国枢密议事厅", k: "政务", d: "财政、军务与魔导工业大臣汇集的议事大楼。" },
      { n: "钢铁钟楼广场", k: "地标", d: "市民与商旅集结的中心广场，四周林立报馆与纪念碑。" },
      { n: "军工总铸坊", k: "工坊", d: "昼夜不熄的精钢兵器与符文炮管锻造厂区。" },
      { n: "红狮商会总栈", k: "商业", d: "帝国最大商团的货仓与交易大厅，可采购军械与稀缺矿锭。" },
      { n: "冒险者公会总部", k: "公会", d: "高阶帝国讨伐委托与边境情报汇集之地。" },
      { n: "旧战场遗门", k: "秘境入口", d: "铁冠宫地基深处半掩的古铁门，通往秘境「帝国铁血」。" }
    ],
    "坎特伯里": [
      { n: "圣光大教堂", k: "神殿", d: "圣光神教会总坛，白色尖塔直入云霄，可接受治愈与净化祈祷。" },
      { n: "狮心王宫", k: "王廷", d: "阿尔比恩王室居所与骑士授勋厅，锦旗迎风猎猎。" },
      { n: "枢机审判庭", k: "戒严", d: "宗教裁判所与卷宗密库所在，对外来施法者戒备森严。" },
      { n: "王都冒险者公会", k: "公会", d: "登记冒险者阶位、悬赏委托与魔物讨伐战报的石砌大厅。" },
      { n: "白银十字医院", k: "疗养", d: "神官与药剂师共同主持的救济院，出售常规解毒与疗伤药。" },
      { n: "黄金秤集市", k: "商业", d: "贯穿东城的喧嚣长街，汇集织物、马具、草药与书卷摊位。" },
      { n: "旧钟旅店", k: "宿歇", d: "旅人偏爱的石木旅馆，壁炉边常能打听到王都秘闻。" },
      { n: "圣殿演武场", k: "军事", d: "圣殿骑士日常操练与比武的开阔校场。" }
    ],
    "梅萨利亚": [
      { n: "主港大灯塔", k: "地标", d: "指引南部商船入港的巨型魔晶灯塔，夜航可见十里。" },
      { n: "万国商会大厅", k: "商业", d: "卡兰蒂亚自由城邦的经济心脏，拍卖、汇兑与船运契约中心。" },
      { n: "冒险者公会总盟", k: "公会", d: "跨国通缉令与大陆委托调度总部，情报网络最广。" },
      { n: "潮汐深水泊位", k: "港口", d: "停泊远洋帆船与走私快艇的石砌长码头。" },
      { n: "时钟塔联络阁", k: "学院", d: "魔导学者驻留的观星高塔，受理卷轴鉴定与魔力回路检测。" },
      { n: "海风锻造坊", k: "工坊", d: "专为航海者与佣兵打造的兵刃甲胄修缮铺。" },
      { n: "盐雾黑市巷", k: "暗市", d: "藏于栈桥暗渠后的地下市集，可购入违禁品与古物。" },
      { n: "锚链酒馆", k: "宿歇", d: "水手与斥候聚集的嘈杂酒馆，最易雇到向导或打探航线。" }
    ],
    "铁心城": [
      { n: "祖传大锻炉", k: "工坊", d: "终年由地脉与龙火维系的核心巨炉，矮人神器诞生地。" },
      { n: "石冠议会厅", k: "王廷", d: "矮人氏族长老与锻造宗师表决矿权与军务的岩窟大厅。" },
      { n: "深层秘银竖井", k: "矿脉", d: "通往地下数千米的主矿电梯井口，戒备森严。" },
      { n: "符文武器库", k: "军械", d: "陈列矮人精钢重锤、链甲与攻城弩的石室武库。" },
      { n: "麦芽酒窖街", k: "商业", d: "飘荡黑麦烈酒香气的地下廊街，矮人豪饮谈笑之所。" },
      { n: "地脉熔晶工坊", k: "工坊", d: "镶嵌魔晶与附魔铭文的精密工艺作坊。" },
      { n: "北门断崖哨卡", k: "城防", d: "俯瞰雪山栈道的要塞关口，常驻铁盾卫队。" }
    ],
    "林登镇": [
      { n: "断木酒馆", k: "宿歇", d: "乡野商旅必经的木石旅店，热汤麦酒与当地八卦一应俱全。" },
      { n: "镇务议事所", k: "政务", d: "镇长办公与张贴税务、治安布告的小楼。" },
      { n: "乡村白石礼拜堂", k: "神殿", d: "供奉圣光神的小型教堂，提供基础祈祷与止血急救。" },
      { n: "公会联络驿站", k: "公会", d: "发布清剿盗匪、草药采集与护送商队委托的木牌墙。" },
      { n: "铁匠棚", k: "工坊", d: "修补农具与锻造常规铁剑的乡间小炉。" },
      { n: "老药剂铺", k: "医疗", d: "飘着草药苦香的铺子，可收购野生草药并购置药水。" },
      { n: "谷仓广场", k: "市集", d: "每周集日最热闹的空地，堆满麦袋、干酪与马车。" }
    ],
    "艾尔希安": [
      { n: "星辉之树圣庭", k: "地标", d: "精灵千年王廷的核心巨树，枝叶间凝结永恒星露。" },
      { n: "月咏议政花厅", k: "王廷", d: "精灵长老与星界祭司商议国事与结界维护之所。" },
      { n: "苍穹弓箭校场", k: "军事", d: "长耳游侠演练风灵箭术的悬空木台。" },
      { n: "翠叶药典阁", k: "医疗", d: "收藏古老草木配方的树屋典藏馆。" },
      { n: "林语匠坊", k: "工坊", d: "以轻灵月木与星丝编织长弓、法袍的精巧工坊。" },
      { n: "结界瞭望哨", k: "城防", d: "守卫森林入口的隐蔽树冠哨台。" },
      { n: "星露客舍", k: "宿歇", d: "罕见对外来友人开放的安静林间居所。" }
    ],
    "霜牙城": [
      { n: "龙息巨炉", k: "核心", d: "维系整座极北王都温暖的巨型熔炉，常年燃烧苍蓝龙焰。" },
      { n: "霜鳞王座厅", k: "王廷", d: "龙裔之王理政与接见寒霜领主的冰晶大殿。" },
      { n: "冰锋军械所", k: "工坊", d: "锻造抗寒精钢与龙骨武器的铸坊。" },
      { n: "极光祭坛", k: "神殿", d: "观测极光与献祭祈福的露天石环。" },
      { n: "寒港雪橇驿", k: "交通", d: "冰原商队与信使集散的补给站。" },
      { n: "温热泉浴馆", k: "宿歇", d: "地热暖泉引流的旅人休息处，能快速驱散严寒疲惫。" },
      { n: "冰墙北哨", k: "城防", d: "监视极北荒原魔兽动向的高耸岗楼。" }
    ]
  };

  CURATED["林登"] = CURATED["林登镇"];

  /* Optional raster base-map registry (register generated hand-drawn map images here to avoid 404 probes)
     Example:
       "albion:坎特伯里": { src: "assets/maps/local/albion_01.webp", pins: [[380,148], ...] }
  */
  var LOCAL_BG_MANIFEST = {};

  /* Type-based fallback building templates */
  var TYPE_BUILDINGS = {
    cap: [
      ["王庭中枢", "王廷", "政令与仪典汇聚的最高权力中心。"],
      ["大教堂 / 圣坛", "神殿", "提供高阶祈祷、祝福与净化仪式。"],
      ["冒险者公会分部", "公会", "发布重要委托与搜集全国情报。"],
      ["中央集市", "商业", "商旅云集的主干商街，物资品类齐全。"],
      ["王城铸坊", "工坊", "可锻造与附魔高阶兵刃甲胄。"],
      ["旅人驿馆", "宿歇", "供休息恢复体力的石木大旅店。"],
      ["城门卫哨", "城防", "盘查出入人员与战时布防要地。"]
    ],
    city: [
      ["执政厅", "政务", "城市治安、税赋与告示管理处。"],
      ["商会交易行", "商业", "大宗物资交易、估价与契约签署点。"],
      ["冒险者公会", "公会", "挂出地区悬赏、采集与护卫任务。"],
      ["精钢工坊", "工坊", "提供装备修缮、锻造与材料加工。"],
      ["药剂与诊舍", "医疗", "出售疗伤药水并提供简易治疗。"],
      ["中心广场", "地标", "市民集会与消息流转的热闹空地。"],
      ["橡木旅店", "宿歇", "安全的过夜休整与打听传闻之所。"]
    ],
    town: [
      ["乡间酒馆", "宿歇", "饮酒歇脚、听取当地消息的暖心酒馆。"],
      ["镇务木屋", "政务", "处理邻里纠纷与张贴公告的小屋。"],
      ["小礼拜堂", "神殿", "当地居民祷告与寻求急救的安宁圣所。"],
      ["铁匠铺", "工坊", "修理武器与补充基础铁具的炉棚。"],
      ["杂货摊市", "商业", "出售干粮、火把、绳索等旅行补给。"],
      ["草药铺", "医疗", "收购山野草药并调配基础药剂。"],
      ["镇口哨亭", "城防", "通往官道的出入口与简易岗哨。"]
    ],
    fort: [
      ["主堡指挥厅", "军事", "守军统帅推演防线与下达军令的石室。"],
      ["兵营宿舍", "军事", "轮值卫兵驻扎与休整区域。"],
      ["城墙箭楼", "城防", "俯瞰敌方动向与远程警戒的制高点。"],
      ["军械铸坊", "工坊", "修补甲胄、补充箭矢与攻防器械。"],
      ["战备粮仓", "后勤", "储存咸肉、麦饼与饮水的重要库房。"],
      ["伤兵救护棚", "医疗", "战地神官与医师救治伤员之处。"]
    ],
    port: [
      ["主码头泊位", "港口", "远洋商船与客船停靠装卸的石砌栈桥。"],
      ["航标灯塔", "地标", "照亮航道与礁石群的高耸灯楼。"],
      ["船坞修造厂", "工坊", "修补船体、桐油与帆具的忙乱工场。"],
      ["港务商会", "商业", "买卖海产、香料与航海图谱之处。"],
      ["暗巷黑市", "暗市", "入夜后悄然开张的地下交易点。"],
      ["水手酒馆", "宿歇", "充斥朗姆酒与航海传闻的热闹酒馆。"]
    ],
    ruin: [
      ["残破门廊", "入口", "镌刻风化铭文的旧时代石拱入口。"],
      ["塌陷中庭", "探索", "碎石遍地，隐约可见古墙浮雕与暗道。"],
      ["尘封石室", "密室", "可能藏有遗留文献、器物或古旧机关。"],
      ["断柱祭坛", "遗迹", "仍残留微弱魔力波动的石质基座。"],
      ["瞭望残塔", "高点", "勉强可攀登俯瞰周边地形的危塔。"],
      ["野外营火点", "休整", "前人留下的避风石角，适合临时扎营。"]
    ],
    dung: [
      ["迷宫裂口", "入口", "阴冷气流涌出的主要下行通道。"],
      ["第一层前厅", "探索", "通向数条分岔回廊的集结石厅。"],
      ["机关长廊", "危险", "墙缝与地砖暗藏陷阱或魔纹触发器。"],
      ["魔物巢穴", "战斗", "留有爪痕与骸骨的盘踞区域。"],
      ["古代宝库", "秘宝", "被封印或守卫看管的高价值密室。"],
      ["回退安全角", "休整", "可短暂熄火隐藏、清点战利品的凹窟。"]
    ],
    secr: [
      ["结界门扉", "入口", "须以特定条件或共鸣方可开启的秘境入口。"],
      ["灵脉核心", "地标", "魔力或神性最为浓郁的试炼中心。"],
      ["回响石碑", "典籍", "记录古代誓言或考核提示的铭碑。"],
      ["试炼回廊", "探索", "考验意志、智慧或实力的幻景路段。"],
      ["赐福圣泉", "奇观", "可能恢复状态或激发潜能的神秘水源。"],
      ["归返法阵", "出口", "完成试炼后送回现实地表的传送阵。"]
    ],
    camp: [
      ["首领大帐", "议事", "营地主事者召见来客与决断战和之所。"],
      ["中央篝火", "集会", "入夜后成员聚餐、歌唱与交换消息之处。"],
      ["兽皮市棚", "商业", "以物易物交换毛皮、肉干与药草。"],
      ["修械棚", "工坊", "打磨骨矛、铁刃与修补鞍具。"],
      ["牧场 / 坐骑栏", "后勤", "拴系战马、驼兽或巡逻坐骑的围栏。"],
      ["外围岗哨", "警戒", "监视周边地平线动静的木架哨塔。"]
    ],
    temple: [
      ["主殿圣堂", "神殿", "供奉神像、举行盛大仪典的核心大殿。"],
      ["静修祷室", "祈祷", "可进行静心祈祷与冥想恢复之处。"],
      ["圣水泉池", "奇观", "用于祝福、净化与驱邪的神圣水域。"],
      ["典籍藏经阁", "学院", "存放神学手稿与古史卷轴的回廊。"],
      ["济世药庐", "医疗", "向朝圣者与伤患施药的院落。"],
      ["朝圣客舍", "宿歇", "接待远道信徒与旅人的朴素居所。"]
    ],
    mine: [
      ["主矿井口", "矿脉", "配有绞盘与轨道升降机的深井入口。"],
      ["初选矿场", "工坊", "敲碎原石、分拣矿砂与魔晶的堆场。"],
      ["熔炼高炉", "工坊", "将矿石炼为粗锭的炽热炉区。"],
      ["矿工营棚", "宿歇", "满是煤灰的工棚与简易食铺。"],
      ["仓储库房", "后勤", "存放工具、火油与成品矿箱的锁库。"],
      ["监工哨亭", "城防", "核查矿车进出与防备塌方/窃贼。"]
    ],
    spec: [
      ["核心地标", "奇观", "此地最具代表性的异象或核心建筑。"],
      ["观测石台", "探索", "可远眺环境与解读异常规则之处。"],
      ["旧时残廊", "遗迹", "散落蛛丝马迹与往昔故事的通道。"],
      ["补给停靠角", "休整", "商队或探险者临时整备的小据点。"],
      ["警戒外环", "警戒", "进入核心区前的过渡缓冲地带。"],
      ["秘辛角落", "探索", "留意细节或许能发现隐藏线索。"]
    ]
  };

  /* Extract real landmark names mentioned in location description */
  var LANDMARK_RE = /「([^」]{2,10})」|([\u4e00-\u9fa5]{2,8}(?:宫|总站|研究院|大教堂|神殿|学院|公会|灯塔|锻炉|广场|港口|码头|要塞|关隘|圣树|王庭|牙帐|黑市|遗迹|秘境|酒馆|旅店|矿井|塔|堡))/g;

  function buildBuildings(regionId, pt) {
    if (CURATED[pt.n]) {
      return CURATED[pt.n].map(function (b, idx) {
        return { id: idx + 1, n: b.n, k: b.k, d: b.d };
      });
    }
    var list = [];
    var seen = new Set();
    var desc = String(pt.d || "");
    var m;
    LANDMARK_RE.lastIndex = 0;
    while ((m = LANDMARK_RE.exec(desc)) !== null && list.length < 3) {
      var nm = (m[1] || m[2] || "").trim();
      if (!nm || nm === pt.n || nm.length < 2 || nm.length > 9 || seen.has(nm)) continue;
      if (/^(这里|所在|位于|附近|通往|拥有|也是|坐落)/.test(nm)) continue;
      seen.add(nm);
      list.push({ id: list.length + 1, n: nm, k: "地标", d: "据风土志记载：「" + pt.n + "」的标志性场所——" + desc.slice(0, 68) });
    }
    var fallback = TYPE_BUILDINGS[pt.t] || TYPE_BUILDINGS.town;
    for (var i = 0; i < fallback.length && list.length < 7; i++) {
      var row = fallback[i];
      if (seen.has(row[0])) continue;
      seen.add(row[0]);
      list.push({ id: list.length + 1, n: row[0], k: row[1], d: "「" + pt.n + "」内的" + row[0] + "：" + row[2] });
    }
    return list;
  }

  /* Well-spaced SVG coordinates inside 760x430 viewBox (avoiding label overlap) */
  var SLOTS = [
    [380, 148], // center-north landmark
    [220, 118],
    [545, 118],
    [168, 224],
    [594, 224],
    [380, 260],
    [255, 326],
    [508, 326]
  ];

  function renderLocalSvg(regionId, pt, buildings, selIdx) {
    var pal = PALETTES[regionId] || PALETTES.albion;
    var rng = makeRng(hashSeed(regionId + ":" + pt.n));
    var W = 760, H = 430;
    var bgEntry = LOCAL_BG_MANIFEST[regionId + ":" + pt.n] || LOCAL_BG_MANIFEST[pt.n] || null;
    var isTowny = /^(cap|city|town|fort|port|temple)$/.test(pt.t);

    /* Decorative contour lines */
    var contours = "";
    for (var c = 0; c < 4; c++) {
      var rx = 140 + c * 92 + rng() * 20;
      var ry = 82 + c * 54 + rng() * 14;
      contours += '<ellipse cx="380" cy="215" rx="' + rx.toFixed(0) + '" ry="' + ry.toFixed(0) +
        '" fill="none" stroke="' + pal.wall + '" stroke-opacity="0.11" stroke-width="1" stroke-dasharray="6 5"/>';
    }

    /* Special biome features */
    var biome = "";
    if (pal.coastal || pt.t === "port") {
      biome += '<path d="M0,335 Q190,310 380,350 T760,330 L760,430 L0,430 Z" fill="' + pal.water + '" fill-opacity="0.46"/>' +
        '<path d="M0,348 Q190,324 380,362 T760,342" fill="none" stroke="#fff8e8" stroke-opacity="0.4" stroke-width="1.4"/>' +
        '<rect x="332" y="328" width="14" height="58" fill="#8b6640" stroke="#4a331d" stroke-width="1"/>' +
        '<rect x="415" y="336" width="14" height="54" fill="#8b6640" stroke="#4a331d" stroke-width="1"/>';
    } else if (pal.floating) {
      biome += '<ellipse cx="380" cy="215" rx="330" ry="165" fill="none" stroke="#fff" stroke-opacity="0.65" stroke-width="8" stroke-dasharray="18 8"/>';
    } else if (pal.rift) {
      biome += '<path d="M60,390 L210,300 L290,320 L420,200 L540,240 L710,70" fill="none" stroke="#4f1c35" stroke-opacity="0.48" stroke-width="5"/>' +
        '<path d="M60,390 L210,300 L290,320 L420,200 L540,240 L710,70" fill="none" stroke="#d97aa5" stroke-opacity="0.32" stroke-width="1.5"/>';
    } else if (pal.cavern) {
      biome += '<ellipse cx="380" cy="215" rx="305" ry="162" fill="none" stroke="#362c24" stroke-opacity="0.32" stroke-width="12"/>';
    } else if (pal.rail) {
      biome += '<path d="M0,215 L760,215" stroke="#4a3f38" stroke-width="4" stroke-opacity="0.45"/>' +
        '<path d="M0,215 L760,215" stroke="#efe2c8" stroke-width="1.2" stroke-dasharray="5 7"/>';
    } else {
      biome += '<path d="M0,365 Q180,295 360,340 T760,290" fill="none" stroke="' + pal.water + '" stroke-opacity="0.38" stroke-width="18" stroke-linecap="round"/>';
    }

    /* Outer wall ring for settlements/forts */
    var walls = "";
    if (isTowny) {
      walls = '<polygon points="102,92 658,92 692,215 654,344 108,344 72,215" fill="' + pal.paper +
        '" fill-opacity="0.35" stroke="' + pal.wall + '" stroke-opacity="0.58" stroke-width="4"/>' +
        '<polygon points="102,92 658,92 692,215 654,344 108,344 72,215" fill="none" stroke="' + pal.paper2 +
        '" stroke-width="1.2" stroke-dasharray="10 6"/>';
    }

    /* Scatter tiny decorative trees or rocks */
    var flora = "";
    for (var t = 0; t < 20; t++) {
      var fx = 36 + rng() * 688;
      var fy = 36 + rng() * 358;
      if (fx > 140 && fx < 620 && fy > 98 && fy < 336) continue;
      if (pal.forest || !isTowny) {
        flora += '<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + (6 + rng() * 6).toFixed(1) +
          '" fill="' + pal.tree + '" fill-opacity="0.36" stroke="' + pal.wall + '" stroke-opacity="0.22" stroke-width="0.8"/>';
      } else {
        flora += '<rect x="' + fx.toFixed(0) + '" y="' + fy.toFixed(0) + '" width="8" height="6" rx="1" fill="' +
          pal.roof + '" fill-opacity="0.28"/>';
      }
    }

    /* Place buildings & connecting roads */
    var customPins = (bgEntry && Array.isArray(bgEntry.pins)) ? bgEntry.pins : null;
    var placed = buildings.map(function (b, i) {
      if (customPins && customPins[i]) {
        return { b: b, x: customPins[i][0], y: customPins[i][1], i: i };
      }
      var slot = SLOTS[i % SLOTS.length];
      var jx = Math.round((rng() - 0.5) * 18);
      var jy = Math.round((rng() - 0.5) * 12);
      return { b: b, x: slot[0] + jx, y: slot[1] + jy, i: i };
    });

    var roads = "";
    if (placed.length > 1) {
      var hub = placed[0];
      placed.forEach(function (p, i) {
        if (i === 0) return;
        roads += '<line x1="' + hub.x + '" y1="' + hub.y + '" x2="' + p.x + '" y2="' + p.y +
          '" stroke="' + pal.road + '" stroke-width="4.5" stroke-opacity="0.58" stroke-linecap="round"/>';
        roads += '<line x1="' + hub.x + '" y1="' + hub.y + '" x2="' + p.x + '" y2="' + p.y +
          '" stroke="#fff6e0" stroke-width="1" stroke-dasharray="4 5" stroke-opacity="0.5"/>';
      });
    }

    /* Building footprints + labeled pins */
    var pins = placed.map(function (p) {
      var sel = p.i === selIdx;
      var bw = p.i === 0 ? 34 : 26;
      var bh = p.i === 0 ? 22 : 17;
      var lw = Math.max(54, p.b.n.length * 12.2 + 16);
      var lx = Math.max(lw / 2 + 8, Math.min(W - lw / 2 - 8, p.x));
      var ly = p.y + 29;
      return '<g class="lm-bldg-group' + (sel ? " is-sel" : "") + '" data-lm-bi="' + p.i + '" tabindex="0" role="button" aria-label="' + esc(p.b.n) + '">' +
        /* Roof footprint (only on vector fallback; raster base maps already depict buildings) */
        (bgEntry ? "" : (
          '<rect x="' + (p.x - bw / 2) + '" y="' + (p.y - bh / 2) + '" width="' + bw + '" height="' + bh +
            '" rx="3" fill="' + pal.roof + '" fill-opacity="0.72" stroke="#2c1f14" stroke-width="1.3"/>' +
          '<line x1="' + (p.x - bw / 2 + 2) + '" y1="' + p.y + '" x2="' + (p.x + bw / 2 - 2) + '" y2="' + p.y +
            '" stroke="#f8e6bd" stroke-opacity="0.45" stroke-width="1"/>'
        )) +
        /* Highlight halo + numbered dot */
        '<circle class="lm-pin-ring" cx="' + p.x + '" cy="' + p.y + '" r="15" fill="' + pal.accent + '" fill-opacity="0.22" opacity="' + (sel ? "1" : "0") + '"/>' +
        '<circle class="lm-pin-dot" cx="' + p.x + '" cy="' + p.y + '" r="10.5" fill="' + (sel ? "#962920" : "#2e2319") + '" stroke="#f5d58b" stroke-width="1.8"/>' +
        '<text x="' + p.x + '" y="' + p.y + '" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#fff7e2">' + (p.i + 1) + '</text>' +
        /* Crisp pill label */
        '<rect class="lm-label-bg" x="' + (lx - lw / 2) + '" y="' + (ly - 10) + '" width="' + lw + '" height="20" rx="10"/>' +
        '<text class="lm-label-txt" x="' + lx + '" y="' + ly + '">' + esc(p.b.n) + '</text>' +
      '</g>';
    }).join("");

    /* Compass Rose (top-right) */
    var compass = '<g transform="translate(702,52)" opacity="0.78">' +
      '<circle r="22" fill="' + pal.paper + '" fill-opacity="0.65" stroke="' + pal.wall + '" stroke-width="1.2"/>' +
      '<polygon points="0,-18 4,-4 0,0 -4,-4" fill="#962920"/>' +
      '<polygon points="0,18 4,4 0,0 -4,4" fill="' + pal.wall + '"/>' +
      '<polygon points="18,0 4,4 0,0 4,-4" fill="' + pal.wall + '"/>' +
      '<polygon points="-18,0 -4,4 0,0 -4,-4" fill="' + pal.wall + '"/>' +
      '<text y="-25" text-anchor="middle" font-size="9" font-weight="700" fill="' + pal.wall + '">北</text>' +
    '</g>';

    return '<svg class="lm-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(pt.n) + ' 建筑平面图">' +
      (bgEntry ? (
        '<image href="' + esc(bgEntry.src) + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid slice"/>' +
        pins
      ) : (
        '<defs>' +
          '<radialGradient id="lmBg" cx="50%" cy="45%" r="68%">' +
            '<stop offset="0%" stop-color="' + pal.paper + '"/>' +
            '<stop offset="100%" stop-color="' + pal.paper2 + '"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<rect width="' + W + '" height="' + H + '" fill="url(#lmBg)"/>' +
        contours + biome + walls + flora + roads + pins + compass
      )) +
    '</svg>';
  }

  function render(host, regionId, pt, opts) {
    opts = opts || {};
    var M = window.ISERIA_MAP || {};
    var regions = M.REGIONS || {};
    var worldList = M.WORLD || [];
    var types = M.TYPE || {};
    var curReg = regions[regionId] || {};
    var curWorld = worldList.find(function (w) { return w.id === regionId; }) || { name: regionId };
    var buildings = buildBuildings(regionId, pt);
    var selIdx = (typeof opts.selectedIdx === "number" && buildings[opts.selectedIdx]) ? opts.selectedIdx : 0;

    function paint() {
      var sel = buildings[selIdx];
      var siblings = Array.isArray(curReg.pts) ? curReg.pts : [];
      host.innerHTML =
        '<div class="lm-wrap">' +
          '<nav class="lm-crumb" aria-label="舆图路径">' +
            '<button type="button" data-lm-back="world">世界舆图</button>' +
            '<span class="lm-crumb-sep">›</span>' +
            '<button type="button" data-lm-back="region">' + esc(curWorld.name) + '</button>' +
            '<span class="lm-crumb-sep">›</span>' +
            '<span class="lm-cur">' + esc(pt.n) + '（建筑图）</span>' +
          '</nav>' +
          '<div class="lm-canvas">' +
            renderLocalSvg(regionId, pt, buildings, selIdx) +
            '<div class="lm-badge-overlay">' + esc((types[pt.t] && types[pt.t].name) || "地点") + ' · ' + buildings.length + ' 处建筑标注</div>' +
          '</div>' +
          '<section class="lm-detail">' +
            '<div class="lm-detail-head">' +
              '<span class="lm-detail-title">' + (selIdx + 1) + '. ' + esc(sel.n) + '</span>' +
              '<span class="lm-kind-pill">' + esc(sel.k) + '</span>' +
            '</div>' +
            '<p class="lm-detail-desc">' + esc(sel.d) + '</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<button class="btn btn-sm btn-wax" type="button" id="lm-go-bldg">前往此建筑（写入行动）</button>' +
              '<button class="btn btn-sm" type="button" data-lm-back="region">← 返回' + esc(curWorld.name) + '地图</button>' +
            '</div>' +
          '</section>' +
          '<div class="lm-dir">' +
            buildings.map(function (b, i) {
              return '<button class="lm-dir-btn' + (i === selIdx ? " is-sel" : "") + '" type="button" data-lm-bi="' + i + '">' +
                '<span class="lm-dir-num">' + (i + 1) + '</span>' +
                '<span class="lm-dir-meta"><b>' + esc(b.n) + '</b><small>' + esc(b.k) + '</small></span>' +
              '</button>';
            }).join("") +
          '</div>' +
          (siblings.length > 1 ? (
            '<div class="lm-sib-row" aria-label="同国地点快速切换">' +
              siblings.map(function (s, idx) {
                return '<button class="lm-sib' + (s.n === pt.n ? " is-cur" : "") + '" type="button" data-lm-sib="' + idx + '">' + esc(s.n) + '</button>';
              }).join("") +
            '</div>'
          ) : "") +
        '</div>';

      host.querySelectorAll("[data-lm-bi]").forEach(function (el) {
        el.onclick = function () {
          selIdx = Number(el.getAttribute("data-lm-bi"));
          paint();
        };
      });
      host.querySelectorAll("[data-lm-back]").forEach(function (el) {
        el.onclick = function () {
          if (opts.onBack) opts.onBack(el.getAttribute("data-lm-back"));
        };
      });
      host.querySelectorAll("[data-lm-sib]").forEach(function (el) {
        el.onclick = function () {
          var nextPt = siblings[Number(el.getAttribute("data-lm-sib"))];
          if (nextPt && opts.onSelectPoint) opts.onSelectPoint(nextPt);
        };
      });
      var goBtn = host.querySelector("#lm-go-bldg");
      if (goBtn) {
        goBtn.onclick = function () {
          var action = "前往「" + pt.n + " · " + sel.n + "」";
          var input = document.getElementById("story-input");
          if (input) {
            input.value = action;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
          }
          if (window.VELLUM && window.VELLUM.toast) {
            window.VELLUM.toast("已设定目的地", action + "（已写入行动栏）", "success");
          }
        };
      }
    }

    paint();
  }

  window.ISERIA_LOCAL_MAP = {
    buildBuildings: buildBuildings,
    render: render,
    LOCAL_BG_MANIFEST: LOCAL_BG_MANIFEST
  };
})();
