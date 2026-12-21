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

  /* Hand-curated Canon Building Rosters for Iconic Locations (aligned with card39.json) */
  var CURATED = {
    "艾森格拉德": [
      { n: "铁冠宫", k: "皇权中枢", d: "铁灰色要塞宫城，帝国皇帝理政与接见使节的中枢，穹顶刻满双头鹰徽。" },
      { n: "中央魔动列车总站", k: "交通枢纽", d: "位于城北，钢铁轨道向全帝国辐射，日夜吞吐黑黄魔力废气与汽笛钟声。" },
      { n: "上城季风结界区", k: "政务", d: "建于风向高地，配大型季风结界，空气洁净街道宽阔，汇聚枢密大臣与贵族。" },
      { n: "钢铁钟楼广场", k: "地标", d: "市民与商旅集结的中心广场，四周林立报馆与纪念碑。" },
      { n: "下城排烟工坊区", k: "工坊", d: "被排烟管环绕的低洼区，终日不见阳光，挤着大量工厂与低级工人。" },
      { n: "红狮商会总栈", k: "商业", d: "帝国最大商团的货仓与交易大厅，可采购军械与稀缺矿锭。" },
      { n: "冒险者公会总部", k: "公会", d: "高阶帝国讨伐委托与边境情报汇集之地。" },
      { n: "旧战场遗门", k: "秘境入口", d: "铁冠宫地基深处半掩的古铁门，通往秘境「帝国铁血」。" }
    ],
    "瓦尔海姆": [
      { n: "研究院核心区", k: "学院", d: "设立强净化法阵的魔导研发中枢，掌控标准魔导铳与符文零件图纸。" },
      { n: "晶化铸造流水线", k: "工坊", d: "昼夜轰鸣的暴兵级兵工厂，批量铸造强化铠甲与制式魔导武器。" },
      { n: "灰渣区（工人窟）", k: "街区", d: "笼罩在灰蓝晶矿粉尘中的外围棚户区，高致死率晶化肺的温床。" },
      { n: "中央魔动货站", k: "交通枢纽", d: "连接帝都与前线的重载货运枢纽，矿车与军列往来不绝。" },
      { n: "净化法阵塔", k: "地标", d: "高耸于核心区边缘的滤尘法塔，仅保护内圈空气相对洁净。" },
      { n: "工务监察所", k: "戒严", d: "帝国军工官员与宪兵驻地，严防零件走私与工人罢工。" },
      { n: "矿粉集散场", k: "商业", d: "堆满未精炼灰蓝晶矿与煤渣的货运场，烟尘终年蔽日。" }
    ],
    "格伦茨堡": [
      { n: "三重魔导炮城墙", k: "城防", d: "层叠加固的三重巨墙，部署阵列式魔导炮，帝国东线第一道防线。" },
      { n: "魔动轨道东线终点", k: "交通枢纽", d: "帝国东线铁路终点站，每天倾卸海量标准化兵器与前线补给。" },
      { n: "前线指挥总堡", k: "军事", d: "东部要塞群的军令中枢，沙盘与传令兵昼夜运转。" },
      { n: "标准化军械库", k: "军械", d: "封存制式魔导铳、炮弹与魔力电池的地下石库。" },
      { n: "伤兵收容营", k: "疗养", d: "常年爆满的战地救护站，充斥硝烟与草药混合的气息。" },
      { n: "后勤补给场", k: "商业", d: "军商与随军货栈聚集区，粮秣与铁件堆叠如山。" }
    ],
    "克洛恩港": [
      { n: "高纯魔矿泵站", k: "核心", d: "将新大陆（乌尔坎）掠夺的高纯度魔法矿石泵入帝国工业的首要泵站。" },
      { n: "远征舰队泊位", k: "港口", d: "停泊帝国铁甲远征舰队的深水军港，戒备森严。" },
      { n: "北岸海军船坞", k: "工坊", d: "修造装甲运兵船与蒸汽炮舰的大型干船坞。" },
      { n: "海防重炮台", k: "城防", d: "扼守港湾入海口的混凝土符文炮台阵地。" },
      { n: "帝国税关厅", k: "政务", d: "核验殖民矿船与外邦商船货单的港务大楼。" },
      { n: "港区水手酒馆", k: "宿歇", d: "水手与押运兵聚集之处，可打听新大陆航线与走私风声。" }
    ],
    "坎特伯里": [
      { n: "圣光大教堂（教皇领·圣都）", k: "圣都", d: "被独立内墙环抱的教会世俗领地「城中之国」，圣光神教会总坛与教皇居所所在。主大陆最高的大圣堂尖塔直入云霄，城中任何角落皆可见其轮廓；内设绝对警戒符文与信仰之池，由精锐圣殿骑士团日夜把守，阿尔比恩王国士兵未经许可不得入内。朝圣者仅可于外庭祈祷接受基础治愈与净化。" },
      { n: "狮心王宫", k: "王廷", d: "坐落于坎特伯里山顶高地的阿尔比恩王室居所与骑士授勋厅。高耸的石砌塔楼上王室锦旗迎风猎猎，贵族宅邸沿山坡层层铺开；禁卫军团日夜驻防内庭，是王室执政、接待各国使节与诸王储派系暗中博弈的权力中枢。" },
      { n: "枢机审判庭", k: "戒严", d: "教皇领北侧高墙封闭的宗教裁判所与禁忌卷宗密库所在，对外来施法者与异端学说戒备森严，审讯与档案调阅皆须枢机大主教签发许可。" },
      { n: "王都冒险者公会", k: "公会", d: "登记冒险者阶位、悬赏委托与魔物讨伐战报的石砌大厅。" },
      { n: "白银十字医院", k: "疗养", d: "神官与药剂师共同主持的救济院，出售常规解毒与疗伤药。" },
      { n: "黄金秤集市", k: "商业", d: "贯穿东城的喧嚣长街，汇集织物、马具、草药与书卷摊位，中央立有金色天平雕像。" },
      { n: "旧钟旅店", k: "宿歇", d: "旅人偏爱的石木旅馆，壁炉边常能打听到王都秘闻。" },
      { n: "圣殿演武场", k: "军事", d: "圣殿骑士日常操练与比武的开阔校场。" }
    ],
    "梅萨利亚": [
      { n: "主港大灯塔", k: "地标", d: "指引商船入港的巨型魔晶灯塔，主大陆第一大港日均停泊商船超三百艘。" },
      { n: "上城商会宅邸区", k: "政务", d: "商业议会与豪商家族宅邸林立的高地街区，掌控贸易与拍卖契约。" },
      { n: "冒险者公会总部", k: "公会", d: "跨国通缉令与大陆委托调度总部，情报网络遍及全大陆。" },
      { n: "下城港区市场", k: "港口", d: "紧邻长码头的喧嚣市集，装卸远洋帆船与各地奇货。" },
      { n: "万国汇兑大厅", k: "商业", d: "卡兰蒂亚自由城邦的金融与契约心脏。" },
      { n: "海风锻造坊", k: "工坊", d: "专为航海者与佣兵打造的兵刃甲胄修缮铺。" },
      { n: "盐雾黑市巷", k: "暗市", d: "藏于栈桥暗渠后的地下市集，可购入违禁品与古物。" },
      { n: "锚链酒馆", k: "宿歇", d: "水手与斥候聚集的嘈杂酒馆，最易雇到向导或打探航线。" }
    ],
    "阿尔卡纳": [
      { n: "时钟塔", k: "核心", d: "魔导学者最高圣地，全城围绕巨塔建造，法律上独立自治。" },
      { n: "星象观测塔", k: "学院", d: "监测星界魔潮与历法推演的高耸尖塔。" },
      { n: "外城自治街区", k: "商业", d: "对公众开放的外环城区，书店、药材铺与学者居所鳞次栉比。" },
      { n: "魔导鉴定阁", k: "工坊", d: "受理卷轴鉴定、魔具检测与法阵修复的权威机构。" },
      { n: "卷轴交易集市", k: "市集", d: "合法流通中低阶法术卷轴与炼金素材的露天长街。" },
      { n: "学派联络馆", k: "宿歇", d: "接待各城邦求学者与委托冒险者的石砌驿馆。" }
    ],
    "铁心城": [
      { n: "大锻炉", k: "核心", d: "跨上中两层、高超六十米的永燃巨炉，全族最大公共锻造设施与多恩信仰象征。" },
      { n: "大议会厅（炉火之上）", k: "王廷", d: "设于大锻炉正上方——在炉火之上议事，确保决策永不冷却。" },
      { n: "符文光石穹顶", k: "地标", d: "溶洞顶部镶嵌数千枚符文光石，模拟天空恒定照明。" },
      { n: "中层工坊区", k: "工坊", d: "矮人铁匠、符文铭刻师与精密机关作坊的同心圆核心带。" },
      { n: "上层居住区", k: "街区", d: "沿溶洞上层外围分布的石窟民居与麦芽酒窖街，按矮人体型修建。" },
      { n: "齿轮电梯主井", k: "交通", d: "蒸汽管道与重型齿轮电梯连接上中下三层与深层矿脉。" },
      { n: "秘银守备库", k: "军械", d: "重甲卫队把守的精钢重锤、符文链甲与矿锭库房。" }
    ],
    "林登": [
      { n: "断木酒馆", k: "宿歇", d: "乡野商旅必经的木石旅店，热汤麦酒与当地八卦一应俱全。" },
      { n: "镇务议事所", k: "政务", d: "镇长办公与张贴税务、治安布告的小楼。" },
      { n: "乡村白石礼拜堂", k: "神殿", d: "供奉圣光神的小型教堂，提供基础祈祷与止血急救。" },
      { n: "公会联络驿站", k: "公会", d: "发布清剿盗匪、草药采集与护送商队委托的木牌墙。" },
      { n: "铁匠棚", k: "工坊", d: "修补农具与锻造常规铁剑的乡间小炉。" },
      { n: "老药剂铺", k: "医疗", d: "飘着草药苦香的铺子，可收购野生草药并购置药水。" },
      { n: "谷仓广场", k: "市集", d: "每周集日最热闹的空地，堆满麦袋、干酪与马车。" }
    ],
    "艾尔希安": [
      { n: "星冠殿", k: "王廷", d: "星辉之树最高处的精灵王宫，女王居所与摄政院议事厅所在。" },
      { n: "五司办公区", k: "政务", d: "树干中层的活体木质回廊，处理精灵国政、法典与祭仪事务。" },
      { n: "悬桥回廊", k: "地标", d: "缠绕巨树枝干的空中通道，全城依赖星辉之树银白柔光照明。" },
      { n: "林间平民市集", k: "市集", d: "树干底层的柔和集市，交换星露药草、月木长弓与织物。" },
      { n: "祈祷林通道", k: "神殿", d: "通向东侧千年银杉圆形祭坛的幽静树径。" },
      { n: "星辉书库侧廊", k: "学院", d: "通往西侧法诺尔司直辖古籍书库的悬空木廊。" },
      { n: "渊蚀根冠封印门", k: "秘境入口", d: "星辉之树基部地下的迷宫入口，由希尔安司严密守卫。" }
    ],
    "霜牙城": [
      { n: "龙息炉", k: "核心", d: "城中心由历代龙王以龙息点燃维持的永燃巨炉，为全城提供温暖。" },
      { n: "七霜座议事厅", k: "王廷", d: "环绕龙息炉而建的议事大厅，低矮厚重、抗风而无城墙。" },
      { n: "龙王石殿", k: "地标", d: "以冰川岩石与寒铁加固的石殿，最高仅三层以抵御极北狂风。" },
      { n: "猎团外环营地", k: "军事", d: "环绕城外的冰原猎团驻扎地，风雪停歇时出发巡猎。" },
      { n: "抗风工匠区", k: "工坊", d: "低矮厚实的寒铁与龙骨武器作坊，炉火终年不息。" },
      { n: "地下暖通网", k: "交通", d: "连接各主要建筑的地下石道，暴风雪期间全城照常运转。" },
      { n: "寒港补给站", k: "商业", d: "接待南缘寒铁镇雪橇商队与信使的物资集散处。" }
    ],
    "瑟拉艾洛": [
      { n: "天空议事厅", k: "王廷", d: "主岛最高点的无顶圆形石厅，翼民在此直面天空议事，可随时展翼离席。" },
      { n: "风核殿（承天之座）", k: "核心", d: "议事厅正下方的全封闭白石密殿，邦联最高机密与艾希拉所在，三重门禁严守。" },
      { n: "信使中心", k: "交通", d: "内环东侧的 24 小时跨国信使中枢，向主大陆各国飞递密封信函。" },
      { n: "公民居住区", k: "街区", d: "无遮挡的低层白石建筑群，每户标配面向天空的起降平台。" },
      { n: "内环商业街", k: "商业", d: "约四十间铺子，售高空植物制品、风元素饰品、星象历法与花蜜酒。" },
      { n: "落羽亭（外族居留区）", k: "宿歇", d: "外环北段地面种族限定区内的酒馆，是打探邦联传闻的非正式情报点。" },
      { n: "东北军港", k: "军事", d: "岛缘突出部的翼民巡防与空战整备台。" },
      { n: "岛底奴隶营区", k: "暗区", d: "岛体下方半洞穴空间内的逼仄营房，外族鲜有机会踏足。" }
    ],
    "乌尔加特牙帐": [
      { n: "大汗牙帐（三十六骨柱）", k: "王廷", d: "三十六根巨兽骨柱支撑的巨型主帐，直径约五十步，汗国政军最高中枢。" },
      { n: "六大氏族首领牙帐", k: "政务", d: "环绕主帐的第一环营帐，血月会议表决大事时启用。" },
      { n: "大汗护卫营", k: "军事", d: "第二环直属精锐亲卫营地，非兽人未经大汗许可不得入内。" },
      { n: "萨满与歌骨者帐", k: "神殿", d: "举行祭祝、解读骨卜与传唱汗国史诗的圣帐区。" },
      { n: "工匠与奴隶环", k: "工坊", d: "第三环集中铁匠、皮匠与战俘营地、牲畜围栏。" },
      { n: "外围骑兵巡逻圈", k: "城防", d: "半径十里的游骑警戒带，随时应对突发敌情。" },
      { n: "北向血碑林", k: "地标", d: "牙帐正北方的数百块黑石碑，刻满牙印记录汗国活历史。" }
    ],
    "风牙镇": [
      { n: "露天战马拍卖广场", k: "市集", d: "镇中心开阔广场，每月初一举行盛大的草原战马拍卖。" },
      { n: "红狮商会永久商馆", k: "商业", d: "帝国红狮商会驻汗国商馆，为数不多的固定石木建筑。" },
      { n: "万路商会商馆", k: "商业", d: "城邦商团设立的永久货栈，大量收购战马与皮货。" },
      { n: "软骨屋客栈街", k: "宿歇", d: "专为外族商旅建造的石木屋群，也是汗国唯一允许外族长住处。" },
      { n: "镇北奴隶市场", k: "暗市", d: "每逢战事规模暴增的交易场，充斥悲叹与喧哗。" },
      { n: "冒险者公会分站", k: "公会", d: "发布护卫商队与清剿草寇委托的小型站点。" }
    ],
    "鹰巢镇": [
      { n: "千里台", k: "地标", d: "三百尺断崖最高处的远程瞭望台，晴朗时可目视四十里。" },
      { n: "崖顶指挥部与烽火台", k: "军事", d: "鹰巢哨网总部，帝国方向第一道预警中枢。" },
      { n: "崖壁洞穴居住区", k: "街区", d: "依断崖开凿的立体民居，鹰族凭翼膜滑翔往来。" },
      { n: "崖底牲畜场", k: "商业", d: "位于峭壁之下的补给圈栏与地面接货场。" },
      { n: "预警烽火驿站", k: "城防", d: "备齐干柴与信号旗帜的传讯节点。" },
      { n: "断崖风道台", k: "交通", d: "鹰族巡逻队乘上升气流起降的石台。" }
    ],
    "铁角城": [
      { n: "铁额巴尔坎族长厅", k: "王廷", d: "牛族领地权力核心，巴尔坎族长在此号令重步兵。" },
      { n: "三丈巨石夯土城墙", k: "城防", d: "汗国唯一真正的固定城墙，高三丈厚一丈半，可硬抗普通攻城器械。" },
      { n: "汗国铁匠铺群", k: "工坊", d: "汗国规模最大的打铁作坊，由牛族工匠与猪族辅助工日夜锻造。" },
      { n: "重步兵演武场", k: "军事", d: "贯彻牛族「跑不赢就守住」信条的盾阵训练校场。" },
      { n: "粮草军械库", k: "军械", d: "囤积守城兵器与干粮的厚墙石仓。" },
      { n: "南门守望塔", k: "地标", d: "俯瞰南部丘陵商路的厚重石塔。" }
    ],
    "莫尔纳斯": [
      { n: "陆地种族干燥高台", k: "商业", d: "全岛唯一高出海面三丈的干燥区，集中商馆、使节驿站与城邦旅馆。" },
      { n: "珊瑚石运河街", k: "街区", d: "半浸水中的珊瑚石与贝壳混凝建筑群，街道即运河，行游并行。" },
      { n: "城邦使节驿站", k: "政务", d: "各国外交使者（几乎仅限城邦）等候海妖代行者接见之处。" },
      { n: "凝水法阵台", k: "核心", d: "海妖以水系法术凝结淡水的设施，维系岛上非水生居民饮水。" },
      { n: "浅海潮汐栈桥", k: "港口", d: "供近海帆船停靠与卸货的珊瑚石码头。" },
      { n: "发光海面巡逻哨", k: "城防", d: "夜间伴随发光浮游生物警戒海域的海妖前哨。" }
    ],
    "格洛斯特": [
      { n: "格洛斯特公爵堡", k: "王廷", d: "西境公爵亚瑟·格洛斯特盘踞的厚重山堡，掌控通往帝国的陆路隘口，实质拥有完整军政实权。" },
      { n: "西境军团校场", k: "军事", d: "公爵私兵常年操练的重甲步骑演武场，兵员规模已堪比王室直属军。" },
      { n: "铁矿冶炼总坊", k: "工坊", d: "依托西境山岭粗铁矿建设的锻坊群，日夜打造重盾与长矛。" },
      { n: "雨雾隘口驿站", k: "交通", d: "连通铁关堡与东境官道的石砌驿站，秋冬季泥泞路段常备军骡。" },
      { n: "公爵军需粮库", k: "后勤", d: "囤积从东境购入的麦谷与干肉的防潮石仓。" },
      { n: "灰隼酒馆", k: "宿歇", d: "佣兵与边境斥候聚集处，流传着帝国动向与抗税风闻。" },
      { n: "西境药疗舍", k: "医疗", d: "专治军伤与湿寒痹症的石屋诊所。" }
    ],
    "白崖修道院群": [
      { n: "白崖大圣堂", k: "圣殿", d: "矗立在东海岸白色悬崖上的圣光神学院总殿，海风中回荡唱诗班圣歌。" },
      { n: "神官修习回廊", k: "学院", d: "培养王国各地圣光神职者与驱邪师的静谧石廊。" },
      { n: "断崖忏悔台", k: "地标", d: "俯瞰涛声汹涌海面的露天石台，新晋修士在此立下终身誓言。" },
      { n: "白垩藏经密室", k: "典籍", d: "封存历代圣女祷文与古史卷轴的潮冷石室。" },
      { n: "朝圣者济世庐", k: "医疗", d: "向远道信徒与伤患免费施放基础治愈与止血药膏。" },
      { n: "地下圣堂入口", k: "秘境入口", d: "大圣堂基部通往秘境「圣女的终祷」的封印铁门。" }
    ],
    "索尔兹伯里": [
      { n: "索尔兹伯里侯爵府", k: "王廷", d: "南境实际主导者（伊丽莎白·阿尔比恩爵位所在）的临海白石府邸。" },
      { n: "南境海贸公所", k: "商业", d: "协调卡兰蒂亚商船往来与关税契约的繁华大厅。" },
      { n: "白鸽造船坊", k: "工坊", d: "修造轻型商船与沿岸巡防快艇的木构船坞。" },
      { n: "海风广场集市", k: "市集", d: "汇集织布、海盐、葡萄酒与南方香料的宽阔街市。" },
      { n: "冒险者南境分站", k: "公会", d: "发布海岸护航、走私查缉与丘陵魔物委托。" },
      { n: "金帆旅馆", k: "宿歇", d: "商人与水手云集的暖亮旅舍。" }
    ],
    "铃兰镇": [
      { n: "煤水冷却塔", k: "地标", d: "拆毁旧田园广场后矗立的巨型冷却塔，魔动列车中途必须在此加水补矿。" },
      { n: "魔动铁轨检修棚", k: "工坊", d: "昼夜火花四溅的机车检修站，工头与押运兵常在此交接。" },
      { n: "暗巷零件黑市", k: "暗市", d: "私下倒手从瓦尔海姆工厂偷运出来的制式魔导零件。" },
      { n: "矿渣堆放场", k: "荒地", d: "堆积着冒微弱蓝烟的劣质废矿渣，气味刺鼻。" },
      { n: "铁道廉价酒馆", k: "宿歇", d: "供铁路工人与押运卒子消遣的喧哗木屋。" },
      { n: "帝国信号哨塔", k: "城防", d: "控制列车放行信号旗与蒸汽警哨的高架铁塔。" }
    ],
    "黑松镇": [
      { n: "北路矿石转运栈", k: "后勤", d: "原商会仓库被帝国军方接管扩建，囤积运往国内的矮人原矿。" },
      { n: "重装步兵驻营", k: "军事", d: "常驻全副武装的帝国重步兵大队，用以物理威慑矮人矿石配额。" },
      { n: "雪山隘口检查卡", k: "城防", d: "扼守翻越北部雪山、通往多尔海姆铁门镇的唯一石卡。" },
      { n: "黑松伐木作坊", k: "工坊", d: "加工加固矿车与雪橇所需的坚硬黑松原木。" },
      { n: "雪松驿栈", k: "宿歇", d: "矮人脚夫与帝国商旅歇脚取暖的壁炉旅店。" },
      { n: "北境军医帐", k: "医疗", d: "备有抗冻药膏与骨折夹板的军用救护所。" }
    ],
    "布伦纳": [
      { n: "国营巨型农庄主仓", k: "后勤", d: "《均地法》废除后强行兼并建立的粮食总仓，供应帝国大半军粮。" },
      { n: "符文农机维修棚", k: "工坊", d: "保养低阶符文半自动播种与收割机械的金属棚屋。" },
      { n: "农监军官署", k: "政务", d: "入驻农庄实施军事化管理的下级军官办公楼。" },
      { n: "麦浪集散货场", k: "商业", d: "每日装运麻袋粮车驶向帝都铁路的繁忙广场。" },
      { n: "农工大通铺营房", k: "宿歇", d: "失地平民轮休居住的简陋长排木房。" },
      { n: "风磨磨坊群", k: "地标", d: "矗立于西部平坦麦原上的高耸风车群。" }
    ],
    "枯井村": [
      { n: "封禁地质发掘井", k: "入口", d: "村外拉起铁丝与警示牌的深井发掘点，地底隐约传出低频震动。" },
      { n: "废弃农舍残垣", k: "遗迹", d: "村民迁离后坍塌的石木院落，墙缝渗出异常潮气。" },
      { n: "帝国勘探临时营", k: "军事", d: "灰蓝制服的测绘官与护卫驻扎地，严禁无关人员靠近。" },
      { n: "裂纹石砌枯井", k: "地标", d: "村名由来的干涸古井，井壁刻着难以辨认的旧纪元刻痕。" },
      { n: "样本暂存铁棚", k: "后勤", d: "堆放封蜡岩芯样本箱与防尘仪器的加锁库房。" },
      { n: "荒野哨望木架", k: "警戒", d: "监视四周荒原动向的简易高台。" }
    ],
    "圣辉陵窟": [
      { n: "王室封印墓门", k: "入口", d: "位于坎特伯里地下的巨大白石墓门，铭刻历代圣徒祝词。" },
      { n: "圣光前厅长廊", k: "探索", d: "两侧排列石棺与未熄圣灯，空气凝重肃穆。" },
      { n: "王冠碎碑室", k: "典籍", d: "记载阿尔比恩早期诸王隐秘事迹的残碑密室。" },
      { n: "试炼圣泉池", k: "奇观", d: "仍保留微弱净化之力的地下浅泉，可驱散阴冷侵蚀。" },
      { n: "亡骸守卫大厅", k: "战斗", d: "被失控圣光魔力唤醒的古代守墓甲胄巡行之处。" },
      { n: "秘藏圣物室", k: "秘宝", d: "尘封历代教会圣器与王室礼器的深层穹顶库。" }
    ],
    "钢核地脉": [
      { n: "坍塌机井竖口", k: "入口", d: "沉于瓦尔海姆地下的巨大铁制竖井，不断涌出温热机油味气流。" },
      { n: "失控齿轮大厅", k: "危险", d: "仍在自主运转的巨型铜铁齿轮阵列，踏错一步即被绞入。" },
      { n: "古魔导控制室", k: "探索", d: "布满泛蓝水晶面板与残破线路板的先民遗址中枢。" },
      { n: "自动守卫车间", k: "战斗", d: "无休止组装巡逻构装体的古老流水线区域。" },
      { n: "晶能冷却池", k: "奇观", d: "散发淡青光晕的地下散热深池，水温常年沸热。" },
      { n: "核心钢核反应殿", k: "秘宝", d: "迷宫最深处的能源核心，封存稀有高纯魔导零件。" }
    ],
    "大锻炉": [
      { n: "永燃主熔炉", k: "核心", d: "初代锻造长点燃至今从未熄灭的六十米巨炉，多恩矮人信仰核心。" },
      { n: "公共锻造环台", k: "工坊", d: "任何矮人皆可排队使用的高温铁砧环带，锤声震耳欲聋。" },
      { n: "炉火大议会廊", k: "王廷", d: "悬于炉焰正上方的议政石廊，象征决策如铁火般炽烈不冷。" },
      { n: "宗师评定石坛", k: "地标", d: "检验传奇兵器与符文护甲成色的神圣试炼台。" },
      { n: "地脉导热闸", k: "后勤", d: "调控岩浆与地热涌入量的厚重青铜闸门。" },
      { n: "黑麦烈酒饮廊", k: "宿歇", d: "出炉铁匠擦汗痛饮麦芽烈酒的喧嚣岩廊。" }
    ],
    "铁锚营": [
      { n: "公会铁锚总帐", k: "议事", d: "深入莫尔加纳边缘的冒险者前线营地核心，由小队领袖统筹防务。" },
      { n: "魔潮监测木塔", k: "警戒", d: "悬挂测魔水晶铃铛的高塔，风色一变便敲响撤离警钟。" },
      { n: "战地炼金补给棚", k: "医疗", d: "储备大量净蚀药剂、绷带与驱雾火油的帐篷。" },
      { n: "裂隙情报布告墙", k: "公会", d: "钉满灾兽出没记录、失踪小队编号与紧急搜救委托。" },
      { n: "修甲打铁野炉", k: "工坊", d: "随时修补被酸蚀魔兽咬裂的甲胄与兵刃。" },
      { n: "铁锚篝火营圈", k: "宿歇", d: "每夜点燃防潮火堆，冒险者们交流保命经验之处。" }
    ],
    "希索拉坎": [
      { n: "大蛇母神坛广场", k: "神殿", d: "蜥蜴种部族朝拜大蛇母的巨型阶梯石坛，缠满藤蔓与青铜蛇纹。" },
      { n: "部落联盟议政殿", k: "王廷", d: "各雨林部族酋长与大祭司协商对外抗衡殖民者的石柱大殿。" },
      { n: "羽蛇战士演武台", k: "军事", d: "操练黑曜石长矛与丛林伏击术的湿热石坪。" },
      { n: "雨林草药祭庐", k: "医疗", d: "精通蛇毒血清与沼泽瘴气治疗的祭司工坊。" },
      { n: "碧河木筏码头", k: "港口", d: "连通乌尔坎各支流水道的宽阔木筏停泊滩。" },
      { n: "黑曜与羽饰市集", k: "商业", d: "交换宝石、兽骨饰品与黑曜石兵刃的热闹摊街。" }
    ],
    "珊瑚市": [
      { n: "礁顶贸易区（潜水钟泊位）", k: "商业", d: "水下约三百米，城邦商人乘潜水钟至此交易深海珍珠与珊瑚雕。" },
      { n: "发光珊瑚街", k: "地标", d: "由发光珊瑚与生物冷光照亮的蓝绿色海底集市。" },
      { n: "浅海海妖居住壁", k: "街区", d: "沿巨型珊瑚礁侧壁向下延伸的浅海平民生活区。" },
      { n: "声呐警戒线", k: "城防", d: "分隔鱼人劳动区与贸易区的警戒界线，越界者即被击杀。" },
      { n: "鱼人劳动区（礁底）", k: "暗区", d: "约六百米深处承担采矿、搬运与清洁重劳役的底层区。" },
      { n: "珍珠与海妖丝坊", k: "工坊", d: "精制珊瑚雕、海妖丝绸与深海奇珍的作坊。" }
    ]
  };

  CURATED["林登镇"] = CURATED["林登"];

  /* Registered hand-drawn 3:2 (1536x1024 -> 760x507) raster base maps (zero 404 probes) */
  var LOCAL_BG_MANIFEST = {
    "empire:艾森格拉德": {
      src: "assets/maps/local/empire_01.webp",
      pins: [[416,98],[138,108],[636,126],[154,224],[630,250],[392,316],[136,374],[630,392]]
    },
    "empire:瓦尔海姆": {
      src: "assets/maps/local/empire_02.webp",
      pins: [[420,114],[624,260],[162,226],[626,146],[156,100],[418,294],[182,356]]
    },
    "empire:钢核地脉": { src: "assets/maps/local/empire_03.webp" },
    "empire:黑松镇": { src: "assets/maps/local/empire_04.webp" },
    "empire:铃兰镇": { src: "assets/maps/local/empire_05.webp" },
    "empire:布伦纳": { src: "assets/maps/local/empire_06.webp" },
    "empire:格伦茨堡": { src: "assets/maps/local/empire_07.webp" },
    "empire:枯井村": { src: "assets/maps/local/empire_08.webp" },
    "empire:克洛恩港": { src: "assets/maps/local/empire_09.webp" },
    "empire:帝国铁血": { src: "assets/maps/local/empire_10.webp" },
    "albion:坎特伯里": {
      src: "assets/maps/local/albion_01.webp",
      pins: [[416,114],[146,98],[638,122],[168,214],[600,232],[396,332],[148,372],[636,368]]
    },
    "albion:圣辉陵窟": { src: "assets/maps/local/albion_02.webp" },
    "albion:艾文顿": { src: "assets/maps/local/albion_03.webp" },
    "albion:韦克斯福德": { src: "assets/maps/local/albion_04.webp" },
    "albion:白崖修道院群": { src: "assets/maps/local/albion_05.webp" },
    "albion:圣女的终祷": { src: "assets/maps/local/albion_06.webp" },
    "albion:铁关堡": { src: "assets/maps/local/albion_07.webp" },
    "albion:格洛斯特": { src: "assets/maps/local/albion_08.webp" },
    "albion:灰石镇": { src: "assets/maps/local/albion_09.webp" },
    "albion:切尔滕纳姆": { src: "assets/maps/local/albion_10.webp" },
    "albion:林登": {
      src: "assets/maps/local/albion_11.webp",
      pins: [[364,286],[138,204],[554,42],[338,148],[632,128],[128,372],[684,378]]
    },
    "albion:索尔兹伯里": { src: "assets/maps/local/albion_12.webp" },
    "albion:布莱顿": { src: "assets/maps/local/albion_13.webp" },
    "albion:哈沃德": { src: "assets/maps/local/albion_14.webp" },
    "albion:灰沼镇": { src: "assets/maps/local/albion_15.webp" },
    "albion:黑石堡": { src: "assets/maps/local/albion_16.webp" },
    "albion:蔷薇镇": { src: "assets/maps/local/albion_17.webp" },
    "albion:石桥镇": { src: "assets/maps/local/albion_18.webp" },
    "albion:灰鸥港": { src: "assets/maps/local/albion_19.webp" },
    "albion:雾谷村": { src: "assets/maps/local/albion_20.webp" },
    "kallantia:梅萨利亚": {
      src: "assets/maps/local/kallantia_01.webp",
      pins: [[408,128],[166,98],[612,86],[166,224],[642,228],[380,328],[134,398],[616,386]]
    },
    "kallantia:该死的命运": { src: "assets/maps/local/kallantia_02.webp" },
    "kallantia:诺瓦港": { src: "assets/maps/local/kallantia_03.webp" },
    "kallantia:费里亚": { src: "assets/maps/local/kallantia_04.webp" },
    "kallantia:翡翠港": { src: "assets/maps/local/kallantia_05.webp" },
    "kallantia:阿尔卡纳": { src: "assets/maps/local/kallantia_06.webp" },
    "kallantia:奥里安": { src: "assets/maps/local/kallantia_07.webp" },
    "kallantia:月牙镇": { src: "assets/maps/local/kallantia_08.webp" },
    "kallantia:拉庞": { src: "assets/maps/local/kallantia_09.webp" },
    "kallantia:沉钟回廊": { src: "assets/maps/local/kallantia_10.webp" },
    "kallantia:科莫": { src: "assets/maps/local/kallantia_11.webp" },
    "kallantia:南海岬灯塔": { src: "assets/maps/local/kallantia_12.webp" },
    "dornheim:铁心城": {
      src: "assets/maps/local/dornheim_01.webp",
      pins: [[392,118],[142,92],[392,318],[134,212],[612,240],[622,98],[138,392]]
    },
    "dornheim:大锻炉": { src: "assets/maps/local/dornheim_02.webp" },
    "dornheim:铁门镇": { src: "assets/maps/local/dornheim_03.webp" },
    "dornheim:铁门关": { src: "assets/maps/local/dornheim_04.webp" },
    "dornheim:碎石镇": { src: "assets/maps/local/dornheim_05.webp" },
    "dornheim:石心关": { src: "assets/maps/local/dornheim_06.webp" },
    "dornheim:霜脊关": { src: "assets/maps/local/dornheim_07.webp" },
    "dornheim:酿造谷": { src: "assets/maps/local/dornheim_08.webp" },
    "dornheim:秘银深脉": { src: "assets/maps/local/dornheim_09.webp" },
    "urgat:乌尔加特牙帐": {
      src: "assets/maps/local/urgat_01.webp",
      pins: [[388,116],[628,118],[392,328],[132,106],[614,244],[110,398],[156,244]]
    },
    "urgat:血碑林": { src: "assets/maps/local/urgat_02.webp" },
    "urgat:独眼丘": { src: "assets/maps/local/urgat_03.webp" },
    "urgat:鹰巢镇": { src: "assets/maps/local/urgat_04.webp" },
    "urgat:风牙镇": { src: "assets/maps/local/urgat_05.webp" },
    "urgat:铁角城": { src: "assets/maps/local/urgat_06.webp" },
    "urgat:狼牙关": { src: "assets/maps/local/urgat_07.webp" },
    "silvantir:艾尔希安": {
      src: "assets/maps/local/silvantir_01.webp",
      pins: [[392,108],[618,126],[388,328],[622,268],[148,106],[144,248],[388,222]]
    },
    "silvantir:界碑之环": { src: "assets/maps/local/silvantir_02.webp" },
    "silvantir:祈祷林": { src: "assets/maps/local/silvantir_03.webp" },
    "silvantir:星辉书库": { src: "assets/maps/local/silvantir_04.webp" },
    "silvantir:渊蚀根冠": { src: "assets/maps/local/silvantir_05.webp" },
    "silvantir:银叶湖畔": { src: "assets/maps/local/silvantir_06.webp" },
    "silvantir:银叶古殿": { src: "assets/maps/local/silvantir_07.webp" },
    "silvantir:织梦台地": { src: "assets/maps/local/silvantir_08.webp" },
    "silvantir:歌溪聚落": { src: "assets/maps/local/silvantir_09.webp" },
    "silvantir:药师谷": { src: "assets/maps/local/silvantir_10.webp" },
    "silvantir:深根聚落": { src: "assets/maps/local/silvantir_11.webp" },
    "silvantir:星坠平原": { src: "assets/maps/local/silvantir_12.webp" },
    "silvantir:灰腐林": { src: "assets/maps/local/silvantir_13.webp" },
    "silvantir:翠笼谷": { src: "assets/maps/local/silvantir_14.webp" },
    "silvantir:晨露台地": { src: "assets/maps/local/silvantir_15.webp" },
    "aether:瑟拉艾洛": { src: "assets/maps/local/aether_01.webp" },
    "aether:天空议事厅": { src: "assets/maps/local/aether_02.webp" },
    "aether:风核殿": { src: "assets/maps/local/aether_03.webp" },
    "aether:星风岛": { src: "assets/maps/local/aether_04.webp" },
    "aether:采晶岛": { src: "assets/maps/local/aether_05.webp" },
    "aether:晨哀台": { src: "assets/maps/local/aether_06.webp" },
    "aether:风港台地": { src: "assets/maps/local/aether_07.webp" },
    "aether:风骸迷窟": { src: "assets/maps/local/aether_08.webp" },
    "nereitin:莫尔纳斯": { src: "assets/maps/local/nereitin_01.webp" },
    "nereitin:浅潮镇": { src: "assets/maps/local/nereitin_02.webp" },
    "nereitin:珊瑚市": { src: "assets/maps/local/nereitin_03.webp" },
    "nereitin:铁潮堡": { src: "assets/maps/local/nereitin_04.webp" },
    "nereitin:深渊议厅": { src: "assets/maps/local/nereitin_05.webp" },
    "nereitin:涅柔斯之眼": { src: "assets/maps/local/nereitin_06.webp" },
    "niflheim:霜牙城": {
      src: "assets/maps/local/niflheim_01.webp",
      pins: [[388,116],[156,248],[154,102],[636,276],[624,122],[386,336],[110,366]]
    },
    "niflheim:龙息炉": { src: "assets/maps/local/niflheim_02.webp" },
    "niflheim:寒铁镇": { src: "assets/maps/local/niflheim_03.webp" },
    "niflheim:猎火镇": { src: "assets/maps/local/niflheim_04.webp" },
    "niflheim:极光村": { src: "assets/maps/local/niflheim_05.webp" },
    "niflheim:冰桥村": { src: "assets/maps/local/niflheim_06.webp" },
    "niflheim:祖灵冰原": { src: "assets/maps/local/niflheim_07.webp" },
    "niflheim:科里维坦孤峰": { src: "assets/maps/local/niflheim_08.webp" },
    "niflheim:渊冰深井": { src: "assets/maps/local/niflheim_09.webp" },
    "morgana:魔王巢穴": { src: "assets/maps/local/morgana_01.webp" },
    "morgana:远古战争的终结": { src: "assets/maps/local/morgana_02.webp" },
    "morgana:铁锚营": {
      src: "assets/maps/local/morgana_03.webp",
      pins: [[380,128],[384,382],[616,134],[600,248],[156,240],[154,122]]
    },
    "morgana:海风补给点": { src: "assets/maps/local/morgana_04.webp" },
    "morgana:城邦观测哨": { src: "assets/maps/local/morgana_05.webp" },
    "morgana:帝国第七站": { src: "assets/maps/local/morgana_06.webp" },
    "morgana:裂隙之门": { src: "assets/maps/local/morgana_07.webp" },
    "morgana:裂痕之战": { src: "assets/maps/local/morgana_08.webp" },
    "morgana:雾穴": { src: "assets/maps/local/morgana_09.webp" },
    "morgana:朽龙巢": { src: "assets/maps/local/morgana_10.webp" },
    "morgana:雾嚎地": { src: "assets/maps/local/morgana_11.webp" },
    "morgana:蚀甲墟": { src: "assets/maps/local/morgana_12.webp" },
    "ulkan:希索拉坎": { src: "assets/maps/local/ulkan_01.webp" },
    "ulkan:赤岩城·烈日王座": { src: "assets/maps/local/ulkan_02.webp" },
    "ulkan:库库尔坎": { src: "assets/maps/local/ulkan_03.webp" },
    "ulkan:克洛索坎": { src: "assets/maps/local/ulkan_04.webp" },
    "ulkan:伊特兹坎": { src: "assets/maps/local/ulkan_05.webp" },
    "ulkan:希索拉之巢": { src: "assets/maps/local/ulkan_06.webp" },
    "ulkan:泥心城": { src: "assets/maps/local/ulkan_07.webp" },
    "ulkan:恩达卡之牙": { src: "assets/maps/local/ulkan_08.webp" },
    "ulkan:奥姆巴拉之握": { src: "assets/maps/local/ulkan_09.webp" },
    "ulkan:血铸": { src: "assets/maps/local/ulkan_10.webp" },
    "ulkan:新梅萨利亚": { src: "assets/maps/local/ulkan_11.webp" },
    "ulkan:帝国堡": { src: "assets/maps/local/ulkan_12.webp" },
    "ulkan:蓝光谷": { src: "assets/maps/local/ulkan_13.webp" },
    "ulkan:潮汐村": { src: "assets/maps/local/ulkan_14.webp" },
    "ulkan:烈矛族营": { src: "assets/maps/local/ulkan_15.webp" },
    "ulkan:沉木城": { src: "assets/maps/local/ulkan_16.webp" },
    "ulkan:无光倒影井": { src: "assets/maps/local/ulkan_17.webp" }
  };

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

  /* Nation-specific architectural/cultural flavors so settlements across 11 nations feel genuinely distinct */
  var NATION_FLAVOR = {
    empire:    { inn: "蒸汽工旅馆", hall: "帝国税卡署", shrine: "军神铁祷堂", smith: "魔导修配坊", market: "矿械交易街", doc: "工伤诊务所", gate: "铁闸检查哨" },
    albion:    { inn: "麦芽橡木酒馆", hall: "领主执政厅", shrine: "白石圣光堂", smith: "铁蹄锻造棚", market: "长街农贸市", doc: "白十字药舍", gate: "石桥卫兵哨" },
    kallantia: { inn: "海风帆影酒馆", hall: "自由港议事所", shrine: "诸神航海祠", smith: "船具铜工坊", market: "香料贝壳市", doc: "海草疗养馆", gate: "税关钟楼门" },
    dornheim:  { inn: "岩窟黑麦酒窖", hall: "氏族长老厅", shrine: "炉心祖灵龛", smith: "符文熔铸室", market: "矿锭称重街", doc: "石膏正骨堂", gate: "重闸岩洞门" },
    urgat:     { inn: "炙肉奶酒大棚", hall: "百夫长议事帐", shrine: "骨卜萨满帐", smith: "马鞍打铁篷", market: "皮毛换物场", doc: "草药巫医帐", gate: "木栅游骑哨" },
    silvantir: { inn: "银叶露台茶舍", hall: "林务议政树厅", shrine: "星露古树坛", smith: "月木编织坊", market: "林产置换廊", doc: "翠叶草木庐", gate: "藤蔓隐蔽哨" },
    aether:    { inn: "云帆歇翼客栈", hall: "浮岛自治议阁", shrine: "苍穹风祭坛", smith: "风晶琢磨坊", market: "高空珍品台", doc: "风息调养舍", gate: "升空风道哨" },
    nereitin:  { inn: "潮汐干台客舍", hall: "珊瑚代议石厅", shrine: "海渊潮音龛", smith: "贝壳甲胄坊", market: "珍珠称重台", doc: "凝水疗愈室", gate: "声呐警戒桩" },
    niflheim:  { inn: "暖石泉雾客栈", hall: "猎团总议冰屋", shrine: "极光祖灵石环", smith: "寒铁打磨炉", market: "皮裘雪橇市", doc: "驱寒药浴棚", gate: "冰岩抗风哨" },
    morgana:   { inn: "防雾避风营棚", hall: "前哨指挥帐", shrine: "镇魂守夜火盆", smith: "净蚀修甲炉", market: "遗物收售摊", doc: "驱瘴急救帐", gate: "测魔警铃哨" },
    ulkan:     { inn: "河湾高脚客棚", hall: "据点理事木屋", shrine: "青苔石雕祭坛", smith: "黑曜与铁工坊", market: "殖民易货滩", doc: "解瘴草药庐", gate: "竹木瞭望台" }
  };

  /* Deterministic micro-feature hooks matched directly from pt.d keywords */
  var DESC_HOOKS = [
    [/粮仓|麦|农|果园|牧/, ["谷物烘干大仓", "后勤", "储存本镇及周边田野收获的主粮与干草。"]],
    [/葡萄酒|酒|麦芽|酿/, ["石砌酿造酒窖", "工坊", "弥漫浓烈酒香，产出本地闻名的醇酒与烈酿。"]],
    [/矿|铁矿|秘银|银矿|晶矿|煤炭|石材/, ["采矿选冶堆场", "工坊", "分拣原矿、粗石与矿车配件的嘈杂作业区。"]],
    [/港|码头|船|海|渔/, ["临水货栈栈桥", "港口", "日夜吞吐渔获、航海补给与商船货箱的木石泊位。"]],
    [/药|草|医|疗|泉|温泉/, ["地热与药浴坊", "医疗", "借助当地草药或暖泉调理伤势与寒毒。"]],
    [/雾|沼|瘴|湿/, ["驱雾灯油铺", "商业", "专售防潮火油、防水斗篷与引路铜铃。"]],
    [/桥|河|峡|渡/, ["过河税卡石桥", "交通", "扼守水陆通道的古老石桥与往来稽查岗亭。"]],
    [/雪|冰|冻|极北/, ["雪橇补给棚", "交通", "维护冰原雪橇、购买厚皮裘与火石的驿站。"]],
    [/林|木|树|花|蔷薇/, ["特色物产苗圃", "商业", "培植或收购本地标志性的花木、香料与珍稀草植。"]],
    [/古|遗迹|废墟|残|墓/, ["风化碑铭残廊", "探索", "留存着旧纪元浮雕与模糊刻字的遗迹廊道。"]],
    [/军|要塞|战|炮|关隘/, ["战备军械棚", "军事", "囤积箭矢、修补重盾与轮换守军换岗的石棚。"]],
    [/商|市集|集市|黑市|贸/, ["行商验货大坪", "商业", "往来驼队与马车歇脚交易、核验货单的中心空地。"]]
  ];

  function buildBuildings(regionId, pt) {
    if (CURATED[pt.n]) {
      return CURATED[pt.n].map(function (b, idx) {
        return { id: idx + 1, n: b.n, k: b.k, d: b.d };
      });
    }
    var list = [];
    var seen = new Set();
    var desc = String(pt.d || "");
    var shortCity = pt.n.replace(/·.*$/, "").slice(0, 4);
    var m;
    LANDMARK_RE.lastIndex = 0;
    while ((m = LANDMARK_RE.exec(desc)) !== null && list.length < 3) {
      var nm = (m[1] || m[2] || "").trim();
      if (!nm || nm === pt.n || nm.length < 2 || nm.length > 9 || seen.has(nm)) continue;
      if (/^(这里|所在|位于|附近|通往|拥有|也是|坐落)/.test(nm)) continue;
      seen.add(nm);
      list.push({ id: list.length + 1, n: nm, k: "地标", d: "据风土志记载，「" + pt.n + "」最具辨识度的核心场所——" + desc.slice(0, 74) });
    }

    // Add 1-2 unique landmarks derived from the city's actual description
    for (var h = 0; h < DESC_HOOKS.length && list.length < 4; h++) {
      if (DESC_HOOKS[h][0].test(desc + pt.n)) {
        var hook = DESC_HOOKS[h][1];
        var hName = (hook[0].length <= 6 && !hook[0].startsWith(shortCity)) ? (shortCity + hook[0]) : hook[0];
        if (!seen.has(hName)) {
          seen.add(hName);
          list.push({ id: list.length + 1, n: hName, k: hook[1], d: "「" + pt.n + "」特色场所：" + hook[2] + (desc ? "（风土：" + desc.slice(0, 36) + "）" : "") });
        }
      }
    }

    // Pull nation-flavored templates for towns/cities/ports, or type templates for dungeons/ruins
    var nf = NATION_FLAVOR[regionId] || NATION_FLAVOR.albion;
    var basePool;
    if (pt.t === "town" || pt.t === "city" || pt.t === "cap") {
      basePool = [
        [nf.inn, "宿歇", "旅人与当地人歇脚、打听风声的去处。"],
        [nf.hall, "政务", "管理本地治安、文书与公告的核心建筑。"],
        [nf.shrine, "神殿", "当地信徒祷告、接受简易祝福与疗愈之所。"],
        [nf.smith, "工坊", "修缮装备、打磨器物与定制当地特色工具。"],
        [nf.market, "商业", "交易干粮、本地特产与旅行补给的热闹街区。"],
        [nf.doc, "医疗", "收购山野材料、调配常用药剂与急救敷料。"],
        [nf.gate, "城防", "出入「" + pt.n + "」的关卡与守卫换岗处。"]
      ];
    } else {
      basePool = TYPE_BUILDINGS[pt.t] || TYPE_BUILDINGS.town;
    }

    // Ensure concise, readable city-prefixed uniqueness across all sibling settlements
    var rng = makeRng(hashSeed(regionId + ":" + pt.n + ":bldgs"));
    var offset = Math.floor(rng() * basePool.length);
    var prefixIdx = offset % 3;
    for (var i = 0; i < basePool.length && list.length < 6; i++) {
      var row = basePool[(i + offset) % basePool.length];
      var bName = row[0];
      if (i === prefixIdx && bName.indexOf(shortCity) < 0 && bName.length <= 6 && !/^(主殿|核心)/.test(bName)) {
        bName = shortCity + bName;
      }
      if (seen.has(bName)) continue;
      seen.add(bName);
      list.push({ id: list.length + 1, n: bName, k: row[1], d: "「" + pt.n + "」的" + row[0] + "：" + row[2] });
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

  var SLOTS_3_2 = [
    [388, 118], // center-north
    [164, 118], // northwest
    [612, 128], // northeast
    [156, 250], // west
    [608, 252], // east
    [384, 332], // center-south
    [162, 392], // southwest
    [608, 388]  // southeast
  ];

  function renderLocalSvg(regionId, pt, buildings, selIdx) {
    var pal = PALETTES[regionId] || PALETTES.albion;
    var rng = makeRng(hashSeed(regionId + ":" + pt.n));
    var bgEntry = LOCAL_BG_MANIFEST[regionId + ":" + pt.n] || LOCAL_BG_MANIFEST[pt.n] || null;
    var W = 760, H = bgEntry ? 507 : 430;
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
    var baseSlots = bgEntry ? SLOTS_3_2 : SLOTS;
    var placed = buildings.map(function (b, i) {
      if (customPins && customPins[i]) {
        return { b: b, x: customPins[i][0], y: customPins[i][1], i: i };
      }
      var slot = baseSlots[i % baseSlots.length];
      var jx = bgEntry ? 0 : Math.round((rng() - 0.5) * 18);
      var jy = bgEntry ? 0 : Math.round((rng() - 0.5) * 12);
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
      var ly = Math.min(H - 18, p.y + (bgEntry ? 26 : 29));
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
        '<image href="' + esc(bgEntry.src) + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid meet"/>' +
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
      var statusText = (window.ST && window.ST.siteStatus) ? window.ST.siteStatus(window.ST.store?.activeChat?.()?.variables, pt.n) : "";
      var introHtml = (window.ISERIA_ROSTER && window.ISERIA_ROSTER.renderCityIntroHtml)
        ? window.ISERIA_ROSTER.renderCityIntroHtml(pt, statusText)
        : "";
      host.innerHTML =
        '<div class="lm-wrap">' +
          '<nav class="lm-crumb" aria-label="舆图路径">' +
            '<button type="button" data-lm-back="world">世界舆图</button>' +
            '<span class="lm-crumb-sep">›</span>' +
            '<button type="button" data-lm-back="region">' + esc(curWorld.name) + '</button>' +
            '<span class="lm-crumb-sep">›</span>' +
            '<span class="lm-cur">' + esc(pt.n) + '（建筑图）</span>' +
          '</nav>' +
          introHtml +
          '<div class="lm-canvas">' +
            renderLocalSvg(regionId, pt, buildings, selIdx) +
            '<div class="lm-badge-overlay">' + esc((types[pt.t] && types[pt.t].name) || "地点") + ' · ' + buildings.length + ' 处建筑标注' + (LOCAL_BG_MANIFEST[regionId + ":" + pt.n] || LOCAL_BG_MANIFEST[pt.n] ? ' · 手绘舆图' : '') + '</div>' +
          '</div>' +
          '<section class="lm-detail">' +
            '<div class="lm-detail-head">' +
              '<span class="lm-detail-title">' + (selIdx + 1) + '. ' + esc(sel.n) + '</span>' +
              '<span class="lm-kind-pill">' + esc(sel.k) + '</span>' +
            '</div>' +
            '<p class="lm-detail-desc">' + esc(sel.d) + '</p>' +
            '<div id="lm-bldg-occ-slot"></div>' +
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

      var occSlot = host.querySelector("#lm-bldg-occ-slot");
      if (occSlot && window.ISERIA_ROSTER && window.ISERIA_ROSTER.mountBuildingOccupants) {
        window.ISERIA_ROSTER.mountBuildingOccupants(occSlot, regionId, pt.n, sel.n);
      }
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
