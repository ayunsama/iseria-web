/* ============================================================
   伊瑟利亚大陆 · 统一视觉资产调度中心 v2 (visual-assets.js)
   完整汇聚两座美术宝库：
   1. Iseria-Codex 568 项全量资产（SVG 纹章/装备/技能/天气/骰子/品质框 + 种族大立绘 + 世界绘卷）
   2. 仓库原本高清资产（16 张神明立绘 gods/ + 17 张英灵头像 & 4 张觉醒立绘 + 78 地点风物 + 敌怪图）
   ============================================================ */
(function () {
  "use strict";

  var CODEX = "assets/codex";

  var SCENE_FILES = [
    "乌尔加特", "乌尔坎", "云中秘境", "先民遗迹", "克洛恩港", "冒险者公会", "凯坦",
    "圣光之初", "圣女的终祷", "圣辉陵窟", "坎特伯里", "埃雷松", "外缘·潮息带", "大锻炉",
    "奥里安", "寒铁镇", "布伦纳", "希索拉之巢", "帝国堡", "帝国铁血", "库图拉神殿·独眼丘",
    "拉庞", "新梅萨利亚", "无光倒影井", "星辉书库", "星辉王廷·艾尔希安", "星风岛", "朽龙巢",
    "格伦茨堡", "格洛斯特", "梅萨利亚", "沉木城", "沉钟回廊", "泥心城", "深层·黯渊",
    "深渊王庭", "渊冰深井", "渊蚀根冠", "潮汐岛·莫尔纳斯", "烬渊", "猎火镇", "珊瑚市",
    "瓦尔海姆", "白崖修道院", "白崖城", "祈祷林", "祖灵冰原", "神龙陨落", "绿华之庭",
    "艾森格拉德", "艾瑟尔", "莫尔加纳", "蓝光谷", "蚀骨域", "裂痕之战", "裂隙之门",
    "该死的命运", "诺瓦港", "费里亚", "赤岩城", "钢核地脉", "铁心城", "铁锚营", "铁门镇",
    "银叶古殿", "阿尔卡纳", "阿尔比恩·东境", "阿尔比恩·北境", "阿尔比恩·南境", "阿尔比恩·西境",
    "霜牙城", "霜穹", "风港镇", "风牙镇", "风骸迷窟", "魔王巢穴", "鳞荒", "鹰巢镇"
  ];

  var SCENE_ALIASES = [
    [/塔伦|西境|乡间|木屋/, "阿尔比恩·西境"],
    [/东境|伯爵|边境村/, "阿尔比恩·东境"],
    [/北境|冻林/, "阿尔比恩·北境"],
    [/南境/, "阿尔比恩·南境"],
    [/坎特伯里|王都|大圣堂|圣都/, "坎特伯里"],
    [/白崖修道/, "白崖修道院"],
    [/白崖/, "白崖城"],
    [/艾森格拉德|帝都|铁冠/, "艾森格拉德"],
    [/梅萨利亚|自由港|议会/, "梅萨利亚"],
    [/克洛恩/, "克洛恩港"],
    [/诺瓦/, "诺瓦港"],
    [/新梅萨利亚/, "新梅萨利亚"],
    [/莫尔纳斯|潮汐岛/, "潮汐岛·莫尔纳斯"],
    [/乌尔加特|大草原|牙帐/, "乌尔加特"],
    [/铁心城|多尔海姆/, "铁心城"],
    [/大锻炉/, "大锻炉"],
    [/霜牙城|尼弗海姆/, "霜牙城"],
    [/祖灵/, "祖灵冰原"],
    [/希尔凡蒂尔|王廷|艾尔希安/, "星辉王廷·艾尔希安"],
    [/星辉书库/, "星辉书库"],
    [/绿华/, "绿华之庭"],
    [/艾瑟尔|瑟拉艾洛|浮岛/, "艾瑟尔"],
    [/银叶/, "银叶古殿"],
    [/渊蚀|根冠/, "渊蚀根冠"],
    [/风骸|暮羽/, "风骸迷窟"],
    [/渊冰|蓝冰/, "渊冰深井"],
    [/圣辉陵窟|墓阶/, "圣辉陵窟"],
    [/钢核/, "钢核地脉"],
    [/沉钟/, "沉钟回廊"],
    [/无光倒影/, "无光倒影井"],
    [/潮息带/, "外缘·潮息带"],
    [/蚀骨/, "蚀骨域"],
    [/黯渊/, "深层·黯渊"],
    [/铁锚/, "铁锚营"],
    [/莫尔加纳/, "莫尔加纳"],
    [/乌尔坎|希索拉坎/, "乌尔坎"],
    [/冒险者公会|公会/, "冒险者公会"],
    [/遗迹|先民/, "先民遗迹"],
    [/圣光之初/, "圣光之初"],
    [/终祷/, "圣女的终祷"],
    [/帝国铁血/, "帝国铁血"],
    [/神龙陨落/, "神龙陨落"],
    [/裂痕之战/, "裂痕之战"],
    [/该死的命运/, "该死的命运"],
    [/魔王/, "魔王巢穴"],
    [/朽龙/, "朽龙巢"]
  ];

  var HERO_MAP = {
    "alice": "assets/heroes/alice.webp", "爱丽丝": "assets/heroes/alice.webp",
    "asmode": "assets/heroes/asmode.webp", "阿斯莫德": "assets/heroes/asmode.webp", "阿丝茉德": "assets/heroes/asmode.webp",
    "chatgpt": "assets/heroes/chatgpt.webp", "gpt": "assets/heroes/chatgpt.webp",
    "claude": "assets/heroes/claude.webp",
    "erika": "assets/heroes/erika.webp", "艾莉卡": "assets/heroes/erika.webp",
    "gemini": "assets/heroes/gemini.webp",
    "ilya": "assets/heroes/ilya.webp", "伊利亚": "assets/heroes/ilya.webp", "伊莉雅": "assets/heroes/ilya.webp",
    "iris": "assets/heroes/iris.webp", "伊莉丝": "assets/heroes/iris.webp",
    "kori": "assets/heroes/kori.webp", "柯莉": "assets/heroes/kori.webp", "科里维坦": "assets/heroes/kori.webp",
    "lilia": "assets/heroes/lilia.webp", "莉莉娅": "assets/heroes/lilia.webp",
    "lilith": "assets/heroes/lilith.webp", "莉莉丝": "assets/heroes/lilith.webp",
    "lyef": "assets/heroes/lyef.webp", "莉耶芙": "assets/heroes/lyef.webp", "莱耶夫": "assets/heroes/lyef.webp",
    "mabel": "assets/heroes/mabel.webp", "梅贝尔": "assets/heroes/mabel.webp",
    "rain": "assets/heroes/rain.webp", "雷恩": "assets/heroes/rain.webp",
    "shatila": "assets/heroes/shatila.webp", "莎提拉": "assets/heroes/shatila.webp", "夏提拉": "assets/heroes/shatila.webp",
    "solion": "assets/heroes/solion.webp", "索利昂": "assets/heroes/solion.webp", "索里昂": "assets/heroes/solion.webp",
    "sophia": "assets/heroes/sophia.webp", "索菲亚": "assets/heroes/sophia.webp"
  };

  var HERO_AWAKEN_MAP = {
    "艾莉卡": "assets/heroes/awaken/erika.webp",
    "伊利亚": "assets/heroes/awaken/ilya.webp",
    "伊莉雅": "assets/heroes/awaken/ilya.webp",
    "科里维坦": "assets/heroes/awaken/kori.webp",
    "柯莉": "assets/heroes/awaken/kori.webp",
    "莉莉丝": "assets/heroes/awaken/lilith.webp"
  };

  var COMPANION_MAP = {
    "阿莉娅": "assets/companions/alia_noktia.webp", "艾莉娅": "assets/companions/alia_noktia.webp",
    "艾莉亚·诺克提亚": "assets/companions/alia_noktia.webp",
    "阿奎娅": "assets/companions/aquia.webp",
    "达芙妮": "assets/companions/daffny.webp",
    "黛芙妮": "assets/companions/daffny.webp",
    "杜拉": "assets/companions/dulla.webp", "嘟拉": "assets/companions/dulla.webp",
    "莉莉丝·诺恩": "assets/companions/lilith.webp",
    "洛伦兹": "assets/companions/lorenz.webp", "浩伦兹": "assets/companions/lorenz.webp",
    "米拉": "assets/companions/mira.webp",
    "皮平": "assets/companions/pipin.webp",
    "赛菲": "assets/companions/sephi.webp", "瑟菲": "assets/companions/sephi.webp",
    "维娅拉": "assets/companions/viara.webp", "薇娅拉": "assets/companions/viara.webp"
  };

  var CDN_AV = "assets/npc/cdn/";
  var NPC_MAP = {
    "alia": "assets/npc/alia.webp", "阿莉娅": "assets/npc/alia.webp",
    "伊拉": CDN_AV + "ira.webp", "ira": CDN_AV + "ira.webp",
    "艾莉亚": "assets/npc/elia_wood.webp", "艾莉亚·伍德": "assets/npc/elia_wood.webp",
    "alice": "assets/npc/alice.webp", "爱丽丝·阿尔比恩": "assets/npc/alice.webp",
    "亚瑟": "assets/npc/arthur.webp",
    "亚瑟·伍德": "assets/npc/arthur_wood.webp",
    "巴尔德": "assets/npc/balde.webp",
    "千早": "assets/npc/chihaya.webp",
    "遥": "assets/npc/haruka.webp",
    "加雷斯": CDN_AV + "gareth.webp",
    "莱恩": "assets/npc/lance.webp", "莱恩哈特": "assets/npc/lance.webp", "兰斯": "assets/npc/lance.webp",
    "莉娜": "assets/npc/lina.webp",
    "玛莎": "assets/npc/martha.webp",
    "铃": "assets/npc/suzu.webp",
    "结衣": "assets/npc/yui.webp",
    "庇护十二世": "assets/npc/pius_xii.webp",
    "安塞姆": "assets/npc/anselm.webp",
    "奥古斯特四世": "assets/npc/augustus_iv.webp",
    "尤瑟": "assets/npc/uther.webp",
    "老塞顿": "assets/npc/old_seton.webp",
    "维克托·冯·施泰因贝克": "assets/npc/viktor_steinbeck.webp",
    "维克托": "assets/npc/viktor_steinbeck.webp",
    "尤里乌斯·范·施泰因": "assets/npc/julius_stein.webp",
    "尤里乌斯": "assets/npc/julius_stein.webp",
    "伊尔莎": "assets/npc/ilsa.webp",
    "海因茨·冯·格伦茨": "assets/npc/heinz_grenz.webp",
    "海因茨": "assets/npc/heinz_grenz.webp",
    "白烬·第柒序列": "assets/npc/white_ember_07.webp",
    "白烬": "assets/npc/white_ember_07.webp",
    "维森特·卡兰德": "assets/npc/vincent_kaland.webp",
    "维森特": "assets/npc/vincent_kaland.webp",
    "加尔·戈德布雷克": "assets/npc/gar_goldbreak.webp",
    "巴尔杜尔": "assets/npc/baldur.webp",
    "格罗姆血舌": "assets/npc/grom_bloodtongue.webp",
    "巴尔坎·巴尔格": "assets/npc/balkan_barg.webp",
    "巴尔坎": "assets/npc/balkan_barg.webp",
    "迦兰·瑟拉维尔": "assets/npc/galan_seravel.webp",
    "迦兰": "assets/npc/galan_seravel.webp",
    "莉瑟尔·瑟拉维安": "assets/npc/lisel_seravian.webp",
    "莉瑟尔": "assets/npc/lisel_seravian.webp",
    "第二十三任艾希拉": "assets/npc/lisel_seravian.webp",
    "伊莲希尔·法恩迪尔": "assets/npc/elensil_fandil.webp",
    "伊莲希尔": "assets/npc/elensil_fandil.webp",
    "艾莉诺拉·法恩诺尔": "assets/npc/elinora_fannor.webp",
    "艾莉诺拉": "assets/npc/elinora_fannor.webp",
    "塞拉维安·艾尔希尔": "assets/npc/selavian_elhil.webp",
    "塞拉维安": "assets/npc/selavian_elhil.webp",
    "瓦尔希安·艾恩塔尔": "assets/npc/valshian_eintal.webp",
    "瓦尔希安": "assets/npc/valshian_eintal.webp",
    "无名者": "assets/npc/nameless_elf.webp",
    "希露": "assets/npc/shiru_037.webp",
    "阿珂拉": "assets/npc/akela_012.webp",
    "法尔卡·多尔坎": "assets/npc/farka_dorkan.webp",
    "法尔卡": "assets/npc/farka_dorkan.webp",
    "布约恩·库尔曼": "assets/npc/bjorn_kullman.webp",
    "布约恩": "assets/npc/bjorn_kullman.webp",
    "纳吉尼·希索尔": "assets/npc/nagini_shisor.webp",
    "纳吉尼": "assets/npc/nagini_shisor.webp",
    "迦楼·赛尔维": "assets/npc/garuda_selvi.webp",
    "迦楼": "assets/npc/garuda_selvi.webp",
    "布兰姆·斯通阿克斯": "assets/npc/bram_stoneaxe.webp",
    "布兰姆": "assets/npc/bram_stoneaxe.webp",
    "托林·巴拉库兹": "assets/npc/thorin_barakuz.webp",
    "托林": "assets/npc/thorin_barakuz.webp",
    "加尔·洛文": "assets/npc/gar_loven.webp",
    "加百列": "assets/npc/gabriel.webp",
    "孔苏埃洛·奥里安": "assets/npc/consuelo_orian.webp",
    "孔苏埃洛": "assets/npc/consuelo_orian.webp",
    "维奥莱特·奥里安尼": "assets/npc/violet_oriani.webp",
    "维奥莱特": "assets/npc/violet_oriani.webp",
    "贝妮塔·奥里安": "assets/npc/benita_orian.webp",
    "贝妮塔": "assets/npc/benita_orian.webp",
    "莎拉·弗拉克拉": "assets/npc/sarah_flakla.webp",
    "莎拉": "assets/npc/sarah_flakla.webp",
    "盲眼艾德": "assets/npc/blind_ed.webp",
    "兹托克·阿茨兰": "assets/npc/ztoque_atzlan.webp",
    "兹托克": "assets/npc/ztoque_atzlan.webp",
    "内扎特尔": "assets/npc/nezatl.webp",
    "希佐阿·科察尔": "assets/npc/shizoa_quetzal.webp",
    "希佐阿": "assets/npc/shizoa_quetzal.webp",
    "希索拉尼": "assets/npc/shisorani.webp",
    "因蒂坎": "assets/npc/intikan.webp",
    "恩巴拉·马尔库": "assets/npc/enbara_malku.webp",
    "恩巴拉": "assets/npc/enbara_malku.webp",
    "蒂卡娅": "assets/npc/tikaya.webp",
    "阿普·帕查尔": "assets/npc/apu_pachal.webp",
    "阿普": "assets/npc/apu_pachal.webp",
    "菜月昴": "assets/npc/subaru_natsuki.webp",
    "鲁迪乌斯": "assets/npc/rudeus_greyrat.webp"
  };

  /* 远端官方头像仓 ayunsama/iseria-avatars (jsDelivr CDN, 补齐本地未收录的主线/前传 NPC 立绘) */
  var AVATAR_CDN_MAP = {
    "亨利": CDN_AV + "henry.webp",
    "伊丽莎白": CDN_AV + "elizabeth.webp",
    "爱德华": CDN_AV + "edward.webp",
    "理查德": CDN_AV + "richard.webp",
    "加雷斯": CDN_AV + "gareth.webp",
    "本尼迪克图斯": CDN_AV + "benedictus.webp",
    "奥古斯都": CDN_AV + "augustus.webp",
    "艾琳": CDN_AV + "erin.webp",
    "伊莲娜": CDN_AV + "elena.webp",
    "伊莲娜·索菲亚": CDN_AV + "elena.webp",
    "弗里德里希": CDN_AV + "friedrich.webp",
    "克劳斯": CDN_AV + "klaus.webp",
    "马可": CDN_AV + "marco.webp",
    "赫克托": CDN_AV + "hector.webp",
    "赫克托·巴尔德": CDN_AV + "hector.webp",
    "巴尔丁": CDN_AV + "baldin.webp",
    "卡帕比尔德": CDN_AV + "copper.webp",
    "阿图尔": CDN_AV + "artur.webp",
    "塞西莉亚": CDN_AV + "cecilia.webp",
    "塞兰迪尔": CDN_AV + "selandil.webp",
    "泽菲洛斯": CDN_AV + "zephyros.webp",
    "涅瑞雅": CDN_AV + "nereya.webp",
    "瓦尔特": CDN_AV + "walter.webp",
    "瓦伦": CDN_AV + "valen.webp",
    "海雷丁": CDN_AV + "hayreddin.webp",
    "艾伦": CDN_AV + "allen.webp",
    "恩雅": CDN_AV + "enya.webp",
    "卡拉克": CDN_AV + "kalak.webp",
    "杜根": CDN_AV + "dugen.webp",
    "莉莉安": CDN_AV + "lilian.webp",
    "莱恩·希尔斯卡": CDN_AV + "laien.webp",
    "露易丝": CDN_AV + "louise.webp",
    "塞拉娜": CDN_AV + "selena.webp",
    "柊悠真": CDN_AV + "yuzuma.webp",
    "悠真": CDN_AV + "yuzuma.webp",
    "芬恩": CDN_AV + "finn.webp",
    "伊拉": CDN_AV + "ira.webp",
    "西尔维娅": CDN_AV + "sylvia.webp",
    "卡拉": CDN_AV + "kara.webp",
    "阿德里安": CDN_AV + "pq_adrian.webp",
    "克拉拉": CDN_AV + "pq_clara.webp",
    "克拉拉·索菲亚": CDN_AV + "pq_clara.webp",
    "伊芙": CDN_AV + "pq_eve.webp",
    "莱昂哈特": CDN_AV + "pq_leonhard.webp",
    "瓦尔德拉": CDN_AV + "pq_valdra.webp"
  };

  /* 仓库 16 张神明高清立绘 + Codex 16 枚鎏金圣徽 */
  var GOD_SPECS = [
    { id: "solion",    label: "圣光神 · 索利昂",     keys: ["索利昂", "索里昂", "圣光神"] },
    { id: "bargas",    label: "战争之主 · 巴尔迦斯", keys: ["巴尔迦斯", "战争之主"] },
    { id: "noctia",    label: "暗月 · 诺克提亚",     keys: ["诺克提亚", "暗月"] },
    { id: "mariel",    label: "海潮母神 · 玛瑞尔",   keys: ["玛瑞尔", "海潮母神"] },
    { id: "ellovian",  label: "星辉之树 · 艾尔洛维安", keys: ["艾尔洛维安", "星辉之树"] },
    { id: "dorn",      label: "炉心父神 · 多恩",     keys: ["多恩", "炉心父神"] },
    { id: "vespera",   label: "奥术之环 · 薇丝珀拉", keys: ["薇丝珀拉", "奥术"] },
    { id: "mercher",   label: "齿轮先知 · 墨彻尔",   keys: ["墨彻尔", "齿轮先知"] },
    { id: "korivitan", label: "冰祖 · 科里维坦",     keys: ["冰祖", "科里维坦"] },
    { id: "ombara",    label: "大地父 · 奥姆巴拉",   keys: ["奥姆巴拉", "大地父", "四季", "奥雷利亚", "丰收"] },
    { id: "melchius",  label: "无面之主 · 梅尔克修斯", keys: ["梅尔克修斯", "无面之主"] },
    { id: "kutura",    label: "苍狼大父 · 库图拉",   keys: ["库图拉", "苍狼", "图腾"] },
    { id: "ndaka",     label: "赤日猎主 · 恩达卡",   keys: ["恩达卡", "赤日", "乌尔坎古神", "希索拉"] },
    { id: "bobi",      label: "灶火小神 · 波比",     keys: ["波比", "灶火"] },
    { id: "grich",     label: "洞穴之母 · 格莉奇",   keys: ["格莉奇", "洞穴之母", "希尔菲德", "风灵"] },
    { id: "burup",     label: "泡沫王 · 布鲁普",     keys: ["布鲁普", "泡沫王", "涅柔斯", "深渊之潮"] }
  ];

  var RACE_SPECS = [
    { id: "human",     label: "人类",     keys: ["人类"], habitat: "human" },
    { id: "elf",       label: "精灵",     keys: ["精灵"], habitat: "elf" },
    { id: "dwarf",     label: "矮人",     keys: ["矮人"], habitat: "dwarf" },
    { id: "beast",     portraitId: "wolf", label: "兽人",     keys: ["兽人"], habitat: "beast", subs: [
      { id: "wolf", label: "狼族" }, { id: "bear", label: "熊族" }, { id: "bull", label: "牛族" },
      { id: "eagle", label: "鹰族" }, { id: "snake", label: "蛇族" }, { id: "boar", label: "猪族" }
    ]},
    { id: "winged",    label: "翼民",     keys: ["翼民"], habitat: "winged" },
    { id: "siren",     label: "海妖",     keys: ["海妖"], habitat: "siren" },
    { id: "dragonkin", label: "龙裔",     keys: ["龙裔"], habitat: "dragonkin", subs: [
      { id: "dragonkin", label: "冰脉龙裔" }, { id: "dragon", label: "远古真龙" }, { id: "drakes", label: "野生龙类" }
    ]},
    { id: "halfling",  label: "半身人",   keys: ["半身人"], habitat: "halfling" },
    { id: "lizard",    label: "蜥蜴种",   keys: ["蜥蜴"], habitat: "lizard" },
    { id: "mixblood",  label: "混血种",   keys: ["混血"], habitat: "mixblood" },
    { id: "bloodline", label: "血族",     keys: ["血族"], habitat: "bloodline" },
    { id: "goblin",    label: "地精",     keys: ["地精"], habitat: "goblin" },
    { id: "rat",       label: "鼠人",     keys: ["鼠人"], habitat: "rat", crestId: "goblin" },
    { id: "fishman",   label: "鱼人",     keys: ["鱼人"], habitat: "fishman" },
    { id: "elder",     label: "先民",     keys: ["先民"], habitat: "elder" },
    { id: "automaton", label: "械灵",     keys: ["械灵"], habitat: "automaton", crestId: "artificer" },
    { id: "mycelium",  label: "根网体",   keys: ["根网体"], habitat: "mycelium", crestId: "druid" },
    { id: "golden",    label: "黄金妖精", keys: ["黄金妖精"], habitat: "golden" },
    { id: "demon",     label: "魔族",     keys: ["魔族"], habitat: "demon" }
  ];

  var CREST_MAP = [
    ["圣殿骑士", "paladin"], ["魔剑士", "spellblade"], ["元素法师", "elemage"], ["圣光法师", "holymage"],
    ["精灵术士", "elfwarlock"], ["狂战团武士", "berserker2"], ["战团武士", "samurai"], ["荒径猎手", "wildhunter"],
    ["魔导技师", "artificer"], ["死灵法师", "necro"], ["召唤师", "summoner"], ["邪术师", "warlock"],
    ["狂战士", "berserk"], ["魔兽使", "beasttamer"], ["药剂师", "alchemist"], ["符文师", "runist"],
    ["塑能师", "evoker"], ["德鲁伊", "druid"], ["战士", "warrior"], ["骑士", "knight"],
    ["猎人", "hunter"], ["斥候", "scout"], ["盗贼", "scout"], ["神官", "cleric"], ["牧师", "cleric"], ["祭司", "shaman"],
    ["冒险者公会", "guild"], ["公会", "guild"],
    ["人类", "human"], ["精灵", "elf"], ["矮人", "dwarf"], ["兽人", "beast"], ["翼民", "winged"],
    ["海妖", "siren"], ["龙裔", "dragonkin"], ["半身人", "halfling"], ["地精", "goblin"],
    ["血族", "bloodline"], ["蜥蜴", "lizard"], ["鱼人", "fishman"], ["先民", "elder"], ["魔族", "demon"], ["混血", "mixblood"]
  ];

  var NATION_SCENE_MAP = [
    ["阿尔比恩", "albion"], ["奥尔德南", "empire"], ["帝国", "empire"],
    ["卡兰蒂亚", "kallantia"], ["乌尔加特", "urgat"], ["尼弗海姆", "niflheim"],
    ["多尔海姆", "dornheim"], ["希尔凡蒂尔", "silvantir"], ["艾瑟尔", "aether"],
    ["涅瑞廷", "nereitin"], ["乌尔坎", "xisola"], ["希索拉", "xisola"], ["西境", "west"]
  ];

  var ORDER_SCENE_MAP = [
    ["冒险者公会", "guild"], ["圣光神教会", "light"], ["城邦诸神殿", "temples"],
    ["帝国军神殿", "war"], ["旧日终焉", "end"], ["时钟塔", "clocktower"],
    ["机械教团", "machine"], ["跨国商会", "trade"], ["红狮商盟", "trade"],
    ["魔女会", "witches"], ["魔王", "demon"]
  ];

  var MAP_PAIRS = [
    ["阿尔比恩", "albion"], ["奥尔德南", "empire"], ["卡兰蒂亚", "kallantia"],
    ["艾瑟尔", "aether"], ["希尔凡蒂尔", "silvantir"], ["尼弗海姆", "niflheim"],
    ["涅瑞廷", "nereitin"], ["乌尔加特", "urgat"], ["多尔海姆", "dornheim"],
    ["莫尔加纳", "morgana"], ["乌尔坎", "ulkan"]
  ];

  var GEAR_KEYWORDS = [
    [/双手剑|巨剑|大剑/, "gear/02-sword"], [/匕首|短剑/, "gear/03-sword"], [/弯刀/, "gear/04-sword"],
    [/圣剑/, "gear/05-sword"], [/细剑|刺剑/, "gear/06-sword"], [/霜刃|冰剑/, "gear/07-sword"],
    [/炎刃|火剑/, "gear/08-sword"], [/毒刃/, "gear/09-sword"], [/雷剑/, "gear/10-sword"],
    [/双斧/, "gear/12-axe"], [/战斧|斧/, "gear/11-axe"],
    [/锻锤/, "gear/14-hammer"], [/战锤|锤/, "gear/13-hammer"],
    [/长枪|骑枪|矛/, "gear/15-arrow"], [/三叉戟/, "gear/17-staff"],
    [/弩/, "gear/21-bow"], [/附魔弓/, "gear/20-bow"], [/猎弓|弓/, "gear/18-bow"], [/箭/, "gear/22-arrow"],
    [/圣杖/, "gear/26-staff"], [/雷杖/, "gear/27-staff"], [/晶杖/, "gear/28-staff"], [/法杖|手杖|杖/, "gear/25-staff"],
    [/死灵书/, "gear/30-book"], [/术书|法典|魔导书|书/, "gear/29-book"],
    [/塔盾/, "gear/32-shield"], [/圣盾/, "gear/33-shield"], [/木盾/, "gear/34-shield"], [/盾|副手/, "gear/31-shield"],
    [/王冠|星冠|皇冠/, "gear/36-crown"], [/面具|兜帽/, "gear/37-mask"], [/头盔|盔|头部/, "gear/35-helm"],
    [/法袍|长袍/, "gear/41-cloth"], [/锁甲/, "gear/40-cloth"], [/披风/, "gear/43-cloth"], [/甲|衣|躯干|旅装/, "gear/39-cloth"],
    [/靴|足部/, "gear/44-boot"], [/腰包|腰带|腰部/, "gear/46-bag"],
    [/护符|符/, "gear/48-crystal"], [/项链|吊坠|颈部/, "gear/49-chain"], [/指环|戒指/, "gear/47-ring"],
    [/圣物|十字/, "gear/51-cross"], [/宝珠|水晶球/, "gear/52-orb"], [/战旗|旗/, "gear/54-flag"],
    [/铁镐|镐/, "gear/59-hammer"], [/提灯|灯/, "gear/60-bell"]
  ];

  var ITEM_KEYWORDS = [
    [/魔力药|蓝药/, "items/02-bottle"], [/解毒/, "items/03-bottle"], [/耐力/, "items/04-bottle"],
    [/隐形/, "items/05-bottle"], [/狂暴/, "items/06-bottle"], [/圣水/, "items/07-bottle"],
    [/复活|复生/, "items/08-bottle"], [/抗寒/, "items/09-bottle"], [/防火/, "items/10-bottle"],
    [/精神/, "items/11-bottle"], [/药|膏|剂|水瓶/, "items/01-bottle"],
    [/毒草/, "items/16-leaf"], [/红花/, "items/14-leaf"], [/草|花|叶|藤/, "items/13-leaf"],
    [/木|枝/, "items/18-tree"], [/兽皮|皮/, "items/21-cloth"], [/兽牙|牙/, "items/22-wolf"],
    [/羽毛|羽/, "items/23-wing"], [/龙鳞|鳞/, "items/24-shield"], [/蛛丝|丝/, "items/25-chain"],
    [/金矿|铁矿|晶矿|矿|煤|宝石|晶|石/, "items/29-crystal"], [/魔尘|粉/, "items/31-bag"],
    [/传送卷/, "items/35-scroll"], [/卷轴|契约|图纸|信/, "items/33-scroll"],
    [/门钥|界钥|秘钥|圣钥|钥匙|钥/, "items/37-key"], [/宝箱|箱/, "items/38-chest"], [/修理|工具/, "items/39-hammer"],
    [/圆盘|罗盘|星盘|魔核|核心/, "gear/52-orb"],
    [/面包|干粮|麦饼/, "items/41-bread"], [/鱼/, "items/42-fish"], [/酒|蜜/, "items/47-bottle"]
  ];

  var BOSS_LIST = [
    { keys: ["朽龙"],               label: "朽龙（莫尔加纳黯渊灾兽）",   img: "assets/beasts/xiu_long.jpg" },
    { keys: ["蚀甲"],               label: "蚀甲（蚀骨域重甲灾兽）",     img: "assets/beasts/shi_jia.jpg" },
    { keys: ["雾嚎"],               label: "雾嚎（深界无形雾灵）",       img: "assets/beasts/wu_hao.jpg" },
    { keys: ["渊泥", "吞噬者"],     label: "渊泥吞噬者（南沼巨怪）",     img: "assets/beasts/yuan_ni_tun_shi.jpg" },
    { keys: ["源血", "古树"],       label: "源血古树（密林脉动畸树）",   img: "assets/beasts/yuan_xue_gu_shu.jpg" },
    { keys: ["赤岩", "天星"],       label: "赤岩天星（高原硅基灾兽）",   img: "assets/beasts/chi_yan_tian_xing.jpg" },
    { keys: ["羽蛇", "震地"],       label: "震地羽蛇（希索拉蛇母使）",   img: "assets/beasts/zhen_di_yu_she.jpg" },
    { keys: ["阿兹", "泰拉"],       label: "阿兹 · 泰拉（火山太古霸主）", img: "assets/beasts/a_zi_tai_la.jpg" },
    { keys: ["霜血", "九头", "渊冰"], label: "霜血九头蛇",              img: "assets/beasts/shuang_xue_jiu_tou.jpg" },
    { keys: ["无光倒影", "倒影"],   label: "无光倒影之影",               img: "assets/beasts/wu_guang_dao_ying.jpg" },
    { keys: ["沉钟", "回廊"],       label: "沉钟之灵",                   img: "assets/beasts/chen_zhong_zhi_ling.jpg" },
    { keys: ["圣辉", "陵窟", "首领圣徒"], label: "圣辉陵窟守墓圣徒",     img: "assets/beasts/shou_ling_sheng_tu.jpg" },
    { keys: ["渊蚀", "根冠", "原始母体"], label: "渊蚀原始母体",         img: "assets/beasts/yuan_shi_mu_ti.jpg" },
    { keys: ["银叶", "档案"],       label: "古殿档案主管",               img: "assets/beasts/dang_an_zhu_guan.jpg" },
    { keys: ["钢核", "军神核", "电钟"], label: "钢核守卫核心",           img: "assets/beasts/jun_shen_core.jpg" },
    { keys: ["电钟枢"],             label: "电钟枢",                     img: "assets/beasts/dian_zhong_shu.jpg" },
    { keys: ["风骸", "断裂脉动"],   label: "断裂脉动风核",               img: "assets/beasts/duan_lie_mai_dong.jpg" },
    { keys: ["重力聚合"],           label: "重力聚合体",                 img: "assets/beasts/zhong_li_ju_he.jpg" },
    { keys: ["混沌", "目影"],       label: "迷宫目影",                   img: "assets/beasts/mu_ying.jpg" }
  ];

  function norm(s) {
    return String(s || "").trim().toLowerCase().replace(/[·・\s\-_.()（）]/g, "");
  }

  const plates = {
    maze:['混沌迷宫','圣辉陵窟','钢核地脉','沉钟回廊','银叶古殿','风骸迷窟','渊冰深井','无光倒影井'],
    realm:['圣光之初|远古战争的终结','圣女的终祷','帝国铁血','神龙陨落','裂痕之战','该死的命运'],
    lore:['魔法与魔力回路|魔法（七大学派）','神术与信仰之池','本源加护与神选','冒险者等阶与公会体系','大陆货币与商路物价','交通、驿站与通用语']
  };
  function plateFor(name){
    for(const [group,keys] of Object.entries(plates)){
      const i=keys.findIndex(key=>key.split('|').some(part=>name.includes(part)));
      if(i>=0)return 'assets/codex/plates/'+group+i+'.webp';
    }
    return '';
  }
  function resolveScene(locationText) {
    var txt = String(locationText || "").trim();
    if (!txt) return "assets/maps/world.webp";
    const plate=plateFor(txt);
    if(plate)return plate;
    for (var i = 0; i < SCENE_FILES.length; i++) {
      if (txt.indexOf(SCENE_FILES[i]) >= 0) return "assets/scenes/" + SCENE_FILES[i] + ".webp";
    }
    for (var j = 0; j < SCENE_ALIASES.length; j++) {
      if (SCENE_ALIASES[j][0].test(txt)) return "assets/scenes/" + SCENE_ALIASES[j][1] + ".webp";
    }
    for (var n = 0; n < NATION_SCENE_MAP.length; n++) {
      if (txt.indexOf(NATION_SCENE_MAP[n][0]) >= 0) return CODEX + "/scenes/nation/" + NATION_SCENE_MAP[n][1] + ".webp";
    }
    return "assets/scenes/冒险者公会.webp";
  }

  function resolveHeroAvatar(name) {
    var raw = String(name || "").trim();
    if (!raw) return "";
    var low = norm(raw);
    var keys = Object.keys(HERO_MAP);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (low === norm(k) || low.indexOf(norm(k)) >= 0 || norm(k).indexOf(low) >= 0) return HERO_MAP[k];
    }
    return "";
  }

  function resolveHeroAwaken(name) {
    var raw = String(name || "").trim();
    var ks = Object.keys(HERO_AWAKEN_MAP);
    for (var i = 0; i < ks.length; i++) {
      if (raw.indexOf(ks[i]) >= 0) return HERO_AWAKEN_MAP[ks[i]];
    }
    return "";
  }

  function resolvePersonAvatar(name, roleHint) {
    var raw = String(name || "").trim();
    if (raw) {
      var low = norm(raw);
      var maps = [HERO_MAP, COMPANION_MAP, NPC_MAP, AVATAR_CDN_MAP];
      // 第一轮：全名精确匹配优先（避免如「兰斯」子串误命中「加雷斯·兰斯洛特」）
      for (var me = 0; me < maps.length; me++) {
        var ke = Object.keys(maps[me]);
        for (var ie = 0; ie < ke.length; ie++) {
          if (low === norm(ke[ie])) return maps[me][ke[ie]];
        }
      }
      // 第二轮：子串回退匹配（按更具体的表优先：同伴/剧情NPC/主线CDN > 通用英灵简称，且最长键优先）
      var subMaps = [COMPANION_MAP, NPC_MAP, AVATAR_CDN_MAP, HERO_MAP];
      var bestLen = 0, bestVal = "";
      for (var m = 0; m < subMaps.length; m++) {
        var ks = Object.keys(subMaps[m]);
        for (var i = 0; i < ks.length; i++) {
          var nk = norm(ks[i]);
          if ((low.indexOf(nk) >= 0 || (low.length >= 2 && nk.indexOf(low) >= 0)) && nk.length > bestLen) {
            bestLen = nk.length;
            bestVal = subMaps[m][ks[i]];
          }
        }
      }
      if (bestVal) return bestVal;
      if (/奥姆尼斯|魔王/.test(raw)) return "assets/demon/phase1.webp";
    }
    var hint = String(roleHint || raw || "");
    if (/精灵/.test(hint)) return CODEX + "/svg/avatars/elf.svg";
    if (/矮人/.test(hint)) return CODEX + "/svg/avatars/dwarf.svg";
    if (/兽人|狼|熊|牛|鹰/.test(hint)) return CODEX + "/svg/avatars/beast.svg";
    if (/海妖/.test(hint)) return CODEX + "/svg/avatars/siren.svg";
    if (/翼民/.test(hint)) return CODEX + "/svg/avatars/winged.svg";
    if (/龙裔/.test(hint)) return CODEX + "/svg/avatars/dragonkin.svg";
    if (/商/.test(hint)) return CODEX + "/svg/avatars/role-1.svg";
    if (/卫|兵|骑/.test(hint)) return CODEX + "/svg/avatars/role-2.svg";
    if (/学者|法师|魔法|施法|术士|炼金/.test(hint)) return CODEX + "/svg/avatars/role-3.svg";
    if (/祭|神官|修女|牧/.test(hint)) return CODEX + "/svg/avatars/role-4.svg";
    if (/匠/.test(hint)) return CODEX + "/svg/avatars/role-6.svg";
    return "";
  }

  function resolveFaith(godName) {
    var raw = String(godName || "").trim();
    if (!raw || /无神|暂无|未信/.test(raw)) return null;
    for (var i = 0; i < GOD_SPECS.length; i++) {
      var g = GOD_SPECS[i];
      for (var j = 0; j < g.keys.length; j++) {
        if (raw.indexOf(g.keys[j]) >= 0) {
          return {
            id: g.id,
            name: g.label,
            portrait: "assets/gods/" + g.id + ".webp",
            crest: CODEX + "/svg/faith/" + g.id + ".svg"
          };
        }
      }
    }
    return null;
  }

  function resolveFaithGallery(text) {
    var raw = String(text || "");
    var list = [];
    var seen = {};
    GOD_SPECS.forEach(function (g) {
      if (seen[g.id]) return;
      for (var j = 0; j < g.keys.length; j++) {
        if (raw.indexOf(g.keys[j]) >= 0) {
          seen[g.id] = true;
          list.push({
            id: g.id,
            name: g.label,
            portrait: "assets/gods/" + g.id + ".webp",
            crest: CODEX + "/svg/faith/" + g.id + ".svg"
          });
          break;
        }
      }
    });
    return list;
  }

  function resolveGodImage(name) {
    var f = resolveFaith(name);
    return f ? f.portrait : "";
  }

  var ORG_FLAGS = [["冒险者公会", "guild"], ["圣光神教会", "church"], ["时钟塔", "clocktower"], ["机械教团", "machine"], ["魔女会", "witches"], ["跨国商会", "trade"], ["城邦诸神殿", "temple"], ["旧日终焉", "end"], ["帝国军神殿", "war"]];
  function resolveCrest(text) {
    for (var pair of ORG_FLAGS) {
      if (String(text || "").includes(pair[0])) return CODEX + "/svg/regions/" + pair[1] + ".svg";
    }
    var raw = String(text || "").trim();
    if (!raw) return "";
    for (var i = 0; i < CREST_MAP.length; i++) {
      if (raw.indexOf(CREST_MAP[i][0]) >= 0) {
        return CODEX + "/svg/crests/" + CREST_MAP[i][1] + ".svg";
      }
    }
    var rg = resolveRegionFlag(raw);
    if (rg) return rg;
    return "";
  }

  function resolveBadge(text) {
    var c = resolveCrest(text);
    if (c) return c;
    var raw = String(text || "");
    if (/圣光神教会|教会/.test(raw)) return "assets/badges/church.png";
    if (/时钟塔/.test(raw)) return "assets/badges/clocktower.png";
    if (/魔女会/.test(raw)) return "assets/badges/witches.png";
    return "";
  }

  function resolveRegionFlag(text) {
    var raw = String(text || "").trim();
    if (!raw) return "";
    for (var i = 0; i < MAP_PAIRS.length; i++) {
      if (raw.indexOf(MAP_PAIRS[i][0]) >= 0) {
        return CODEX + "/svg/regions/" + MAP_PAIRS[i][1] + ".svg";
      }
    }
    if (/全境|世界|伊瑟利亚/.test(raw)) return CODEX + "/svg/regions/world.svg";
    return "";
  }

  function resolveMapImage(text) {
    var raw = String(text || "").trim();
    if (!raw) return "assets/maps/world.webp";
    for (var i = 0; i < MAP_PAIRS.length; i++) {
      if (raw.indexOf(MAP_PAIRS[i][0]) >= 0) return "assets/maps/" + MAP_PAIRS[i][1] + ".webp";
    }
    return "";
  }

  var CUSTOM_ITEM_ART = {};

  function resolveGearOrItemIcon(name, slotOrCat) {
    var rawName = String(name || "").trim();
    if (rawName && CUSTOM_ITEM_ART[rawName]) return CUSTOM_ITEM_ART[rawName];
    var text = rawName + " " + String(slotOrCat || "");
    for (var i = 0; i < GEAR_KEYWORDS.length; i++) {
      if (GEAR_KEYWORDS[i][0].test(text)) return CODEX + "/svg/" + GEAR_KEYWORDS[i][1] + ".svg";
    }
    for (var j = 0; j < ITEM_KEYWORDS.length; j++) {
      if (ITEM_KEYWORDS[j][0].test(text)) return CODEX + "/svg/" + ITEM_KEYWORDS[j][1] + ".svg";
    }
    if (/武器|主手|副手|剑|枪/.test(text)) return CODEX + "/svg/gear/01-sword.svg";
    if (/防具|躯干|头|手部|足|腰/.test(text)) return CODEX + "/svg/gear/39-cloth.svg";
    if (/饰品|戒|颈/.test(text)) return CODEX + "/svg/gear/47-ring.svg";
    return CODEX + "/svg/items/31-bag.svg";
  }

  function resolveRarityMeta(rankText) {
    var r = String(rankText || "普通").trim();
    if (/唯一|太古/.test(r)) return { tier: 7, label: r || "唯一", cls: "r-tier-7", glyph: "✧" };
    if (/神话/.test(r)) return { tier: 6, label: r || "神话", cls: "r-tier-6", glyph: "❖" };
    if (/传说|传奇/.test(r)) return { tier: 5, label: r || "传说", cls: "r-tier-5", glyph: "✦" };
    if (/史诗/.test(r)) return { tier: 4, label: r || "史诗", cls: "r-tier-4", glyph: "◆" };
    if (/稀有|精良/.test(r)) return { tier: 3, label: r || "稀有", cls: "r-tier-3", glyph: "◇" };
    if (/优良|上等/.test(r)) return { tier: 2, label: r || "优良", cls: "r-tier-2", glyph: "·" };
    if (/粗制|破旧/.test(r)) return { tier: 0, label: r || "粗制", cls: "r-tier-0", glyph: "" };
    return { tier: 1, label: r || "普通", cls: "r-tier-1", glyph: "" };
  }

  function resolveRarityFrame(rankText) {
    var meta = resolveRarityMeta(rankText);
    return CODEX + "/svg/rarity/tier-" + meta.tier + ".svg";
  }

  function resolveSkillIcon(name) {
    var s = String(name || "");
    var elem = "wind";
    if (/火|炎|焰|焚|烈|赤/.test(s)) elem = "fire";
    else if (/冰|霜|雪|寒|冻/.test(s)) elem = "ice";
    else if (/雷|电|霆|闪/.test(s)) elem = "bolt";
    else if (/风|疾|翼|空/.test(s)) elem = "wind";
    else if (/木|林|藤|草|愈|生|星辉/.test(s)) elem = "leaf";
    else if (/圣|光|日|辉|祈|神|赎/.test(s)) elem = "sun";
    else if (/暗|夜|月|影|幻/.test(s)) elem = "moon";
    else if (/死|骨|亡|血|咒|冥/.test(s)) elem = "skull";
    var form = "orb";
    if (/斩|剑|刃|击|突|劈/.test(s)) form = "sword";
    else if (/盾|壁|护|甲|防/.test(s)) form = "shield";
    else if (/矢|箭|射|刺/.test(s)) form = "arrow";
    else if (/法阵|领域|结界/.test(s)) form = "crown";
    else if (/杖|印/.test(s)) form = "staff";
    else if (/书|典|咒|咏/.test(s)) form = "book";
    else if (/爆|破|裂|鸣/.test(s)) form = "star";
    return CODEX + "/svg/skills/" + elem + "-" + form + ".svg";
  }

  function resolveWeatherIcon(timeText, weatherText) {
    var w = String(weatherText || "");
    var t = String(timeText || "");
    if (/暴雪/.test(w)) return CODEX + "/svg/weather/12-ice.svg";
    if (/雪/.test(w)) return CODEX + "/svg/weather/11-cloud.svg";
    if (/雷/.test(w)) return CODEX + "/svg/weather/10-cloud.svg";
    if (/大雨|暴雨/.test(w)) return CODEX + "/svg/weather/09-drop.svg";
    if (/雨/.test(w)) return CODEX + "/svg/weather/08-cloud.svg";
    if (/风|飓/.test(w)) return CODEX + "/svg/weather/14-wind.svg";
    if (/雾|霾/.test(w)) return CODEX + "/svg/weather/15-wind.svg";
    if (/阴/.test(w)) return CODEX + "/svg/weather/07-cloud.svg";
    if (/多云/.test(w)) return CODEX + "/svg/weather/06-sun.svg";
    if (/星|流星/.test(w)) return CODEX + "/svg/weather/20-star.svg";
    if (/夜|暮|深夜|午夜/.test(t)) return CODEX + "/svg/weather/04-moon.svg";
    if (/黄昏|傍晚/.test(t)) return CODEX + "/svg/weather/03-sun.svg";
    if (/黎明|拂晓|清晨/.test(t)) return CODEX + "/svg/weather/01-sun.svg";
    return CODEX + "/svg/weather/02-sun.svg";
  }

  function resolveAilmentIcon(name) {
    var s = String(name || "");
    if (/毒/.test(s)) return CODEX + "/svg/ailments/01-skull.svg";
    if (/烧|灼|火/.test(s)) return CODEX + "/svg/ailments/02-fire.svg";
    if (/冻|寒|冰/.test(s)) return CODEX + "/svg/ailments/03-ice.svg";
    if (/血|伤|裂/.test(s)) return CODEX + "/svg/ailments/04-drop.svg";
    if (/晕|眩/.test(s)) return CODEX + "/svg/ailments/05-star.svg";
    if (/眠|睡/.test(s)) return CODEX + "/svg/ailments/06-moon.svg";
    if (/束|缚|锁|咒/.test(s)) return CODEX + "/svg/ailments/07-chain.svg";
    if (/盲|瞎/.test(s)) return CODEX + "/svg/ailments/08-eye.svg";
    if (/增|强|加护|祝福|护/.test(s)) return CODEX + "/svg/status/shield-up.svg";
    return CODEX + "/svg/status/heart-up.svg";
  }

  function resolveRollIcon(resultText) {
    var r = String(resultText || "");
    if (/大成功/.test(r)) return CODEX + "/svg/rolls/01-dice.svg";
    if (/大失败/.test(r)) return CODEX + "/svg/rolls/05-dice.svg";
    if (/失败/.test(r)) return CODEX + "/svg/rolls/04-dice.svg";
    if (/部分/.test(r)) return CODEX + "/svg/rolls/03-dice.svg";
    if (/成功/.test(r)) return CODEX + "/svg/rolls/02-dice.svg";
    return CODEX + "/svg/checks/d20.svg";
  }

  function resolveBossEntry(name) {
    var s = String(name || "");
    for (var i = 0; i < BOSS_LIST.length; i++) {
      var b = BOSS_LIST[i];
      for (var j = 0; j < b.keys.length; j++) {
        if (s.indexOf(b.keys[j]) >= 0) return b;
      }
    }
    return null;
  }

  function resolveMazeGuardians(mazeName) {
    var n = String(mazeName || "");
    var list = [];
    if (/钢核/.test(n)) list.push({ label: "军神核心", img: "assets/beasts/jun_shen_core.jpg" }, { label: "电钟枢", img: "assets/beasts/dian_zhong_shu.jpg" });
    else if (/风骸/.test(n)) list.push({ label: "断裂脉动", img: "assets/beasts/duan_lie_mai_dong.jpg" }, { label: "重力聚合体", img: "assets/beasts/zhong_li_ju_he.jpg" });
    else if (/银叶/.test(n) && !/渊蚀/.test(n)) list.push({ label: "古殿档案主管", img: "assets/beasts/dang_an_zhu_guan.jpg" });
    else if (/渊蚀/.test(n) && !/银叶/.test(n)) list.push({ label: "渊蚀原始母体", img: "assets/beasts/yuan_shi_mu_ti.jpg" });
    else if (/银叶|渊蚀/.test(n)) list.push({ label: "渊蚀原始母体", img: "assets/beasts/yuan_shi_mu_ti.jpg" }, { label: "古殿档案主管", img: "assets/beasts/dang_an_zhu_guan.jpg" });
    else if (/圣辉/.test(n)) list.push({ label: "首领圣徒", img: "assets/beasts/shou_ling_sheng_tu.jpg" });
    else if (/沉钟/.test(n)) list.push({ label: "沉钟之灵", img: "assets/beasts/chen_zhong_zhi_ling.jpg" });
    else if (/渊冰/.test(n)) list.push({ label: "霜血九头蛇", img: "assets/beasts/shuang_xue_jiu_tou.jpg" });
    else if (/倒影/.test(n)) list.push({ label: "无光倒影", img: "assets/beasts/wu_guang_dao_ying.jpg" });
    else if (/混沌/.test(n)) list.push({ label: "迷宫目影", img: "assets/beasts/mu_ying.jpg" });
    return list;
  }

  var BESTIARY_BASE = "assets/battle/bestiary/";
  var BESTIARY_INDEX = {"哥布林":"goblin.webp","史莱姆":"slime.webp","亡灵":"wraith.webp","骷髅":"skeleton.webp","阿兹·泰拉":"az-terra.webp","熔炉残神·失控古偶":"furnace-idol.webp","朽龙":"rot-dragon.webp","渊泥吞噬者":"mire-devourer.webp","震地羽蛇":"feathered-serpent.webp","赤岩天星":"red-meteor.webp","蚀甲":"acid-carapace.webp","霜陨暴君":"frost-tyrant.webp","雾嚎":"mist-howl.webp","源血古树":"blood-tree.webp","苍白绞刑架":"pale-gallows.webp","沉渊巨齿":"abyssal-fang.webp","苍穹雷喙·风暴古鹫":"storm-vulture.webp","奥姆尼斯·万象拟态":"omnis-1.webp","奥姆尼斯·万象术核":"omnis-2.webp","奥姆尼斯·绝望相":"omnis-3.webp","巴尔丁·格朗姆":"baldin.webp","阿图尔·戈尔卡":"artur.webp","塞兰迪尔·艾尔西尔":"selandil.webp","涅瑞雅·穆尔纳":"nereia.webp","加雷斯·兰斯洛特":"gareth.webp","兰斯·加兰德":"lance.webp","尤里乌斯·范·施泰因":"julius.webp","尤瑟":"uther.webp","奥古斯都·塞拉斯":"augustus.webp","海雷丁·范·德·瓦尔":"hayreddin.webp","赫克托·巴尔德":"hector.webp","内扎特尔":"nezatel.webp","希索拉尼":"hisolani.webp","巴尔坎·巴尔格":"balkan.webp","迦兰·瑟拉维尔":"jalan.webp","法尔卡·多尔坎":"falka.webp","山贼":"bandit.webp","双匕盗贼":"rogue.webp","偷猎者":"poacher.webp","重斧佣兵":"axeman.webp","强盗弩手":"brigand.webp","海盗":"pirate.webp","刺客":"assassin.webp","打手":"thug.webp","邪教徒":"cultist.webp","民兵":"militia.webp","城卫兵":"guard.webp","剑士":"swordsman.webp","帝国重骑士":"knight.webp","长弓手":"longbowman.webp","战斗法师":"battlemage.webp","战斗牧师":"priest.webp","瘟疫医生":"plague-doctor.webp","死灵法师":"necromancer.webp","毒牙蛇":"viper.webp","角兔":"horned-hare.webp","绞藤":"strangler.webp","刃鳍鱼":"razorfin.webp","铁甲虫":"iron-beetle.webp","铁毛狼":"steel-wolf.webp","岩皮蜥":"rock-lizard.webp","低语影":"whisper.webp","风刃鹰":"wind-eagle.webp","火鬃狮":"flame-lion.webp","雷喙鸟":"thunderbird.webp","食人花":"man-eater.webp","酸液蜈蚣":"centipede.webp","巡逻傀儡":"sentry.webp","影豹":"panther.webp","暴风翼蛇":"storm-serpent.webp","潮兽":"tide-beast.webp","地底蠕虫":"earthworm.webp","熔岩蜥":"lava-lizard.webp","双头巨狼":"twin-wolf.webp","岩鹫":"rock-vulture.webp","冰原巨象":"mammoth.webp","巨树精":"treant.webp","深海蛟":"sea-dragon.webp","守卫巨像":"colossus.webp","幼龙":"hatchling.webp","凤凰":"phoenix.webp","阿尔比恩王国步兵":"albion-footman.webp","奥尔德南帝国火枪手":"empire-gunner.webp","卡兰蒂亚码头工":"port-worker.webp","乌尔加特狼族弓手":"steppe-wolf.webp","尼弗海姆龙裔卫士":"frost-guard.webp","多尔海姆铁匠":"forge-smith.webp","希尔凡蒂尔巡林者":"elf-ranger.webp","艾瑟尔翼民信使":"sky-courier.webp","涅瑞廷礁卫":"reef-guard.webp","莫尔加纳魔族卫兵":"demon-guard.webp","乌尔坎蜥蜴战士":"jungle-warrior.webp","西境麦农":"west-farmer.webp","莱昂哈特·冯·韦斯特":"pre-leonhardt-base.webp","伊芙·卡斯特尔":"pre-eve-base.webp","阿德里安·莫里斯":"pre-adrian-base.webp","瓦尔德拉":"pre-valdra-base.webp","残壳·伊莉丝":"pre-iris.webp","克拉拉·索菲亚":"pre-clara.webp","加洛·戈尔卡":"if-gallo.webp","查理曼·阿尔比恩":"if-charlemagne.webp","莉莉安·艾尔西尔":"if-lillian.webp","雷诺·弗拉克拉":"if-reno.webp","艾蕾亚·索菲亚":"if-elea.webp","埃德蒙·瓦尔顿":"pre-edmund.webp","艾莉卡·冯·艾森":"legend-erika-base.webp","伊利亚·艾尔诺尔":"legend-ilya-base.webp","科里维坦·库尔德":"legend-kori-base.webp","莉莉丝·诺恩":"legend-lilith-base.webp","凯尔":"if-kael.webp","希尔薇娅·艾恩诺尔":"if-sylvia.webp","卡拉":"if-kara.webp","菲恩":"if-finn.webp","艾莉卡·冯·艾森（觉醒）":"legend-erika.webp","科里维坦·库尔德（觉醒）":"legend-kori.webp","伊利亚·艾尔诺尔（觉醒）":"legend-ilya.webp","莉莉丝·诺恩（觉醒）":"legend-lilith.webp","莱昂哈特·冯·韦斯特（觉醒）":"pre-leonhardt.webp","伊芙·卡斯特尔（觉醒）":"pre-eve.webp","阿德里安·莫里斯（觉醒）":"pre-adrian.webp","瓦尔德拉（觉醒）":"pre-valdra.webp"};
  var BESTIARY_ALIASES = {"尤里斯·范·施泰因":"尤里乌斯·范·施泰因","尤瑟（无称号）":"尤瑟","强盗":"山贼","盗贼":"双匕盗贼","佣兵":"重斧佣兵","弩手":"强盗弩手","守卫":"城卫兵","弓箭手":"长弓手","骷髅兵":"骷髅","幽魂":"亡灵","阿尔比恩步兵":"阿尔比恩王国步兵","奥尔德南火枪手":"奥尔德南帝国火枪手","卡兰蒂亚港工":"卡兰蒂亚码头工","乌尔加特弓手":"乌尔加特狼族弓手","尼弗海姆卫兵":"尼弗海姆龙裔卫士","多尔海姆矮人铁匠":"多尔海姆铁匠","希尔凡蒂尔精灵巡林者":"希尔凡蒂尔巡林者","艾瑟尔信使":"艾瑟尔翼民信使","涅瑞廷礁卫兵":"涅瑞廷礁卫","莫尔加纳卫兵":"莫尔加纳魔族卫兵","乌尔坎蜥蜴人战士":"乌尔坎蜥蜴战士","布伦纳麦农":"西境麦农","前传·莱昂哈特·冯·韦斯特":"莱昂哈特·冯·韦斯特","前传·莱昂哈特":"莱昂哈特·冯·韦斯特","前传·伊芙·卡斯特尔":"伊芙·卡斯特尔","前传·伊芙":"伊芙·卡斯特尔","前传·阿德里安·莫里斯":"阿德里安·莫里斯","前传·阿德里安":"阿德里安·莫里斯","前传·瓦尔德拉":"瓦尔德拉","前传·残壳·伊莉丝":"残壳·伊莉丝","前传·伊莉丝":"残壳·伊莉丝","前传·克拉拉·索菲亚":"克拉拉·索菲亚","前传·克拉拉":"克拉拉·索菲亚","终焉纪元·加洛·戈尔卡":"加洛·戈尔卡","终焉纪元·加洛":"加洛·戈尔卡","IF·加洛·戈尔卡":"加洛·戈尔卡","终焉纪元·查理曼·阿尔比恩":"查理曼·阿尔比恩","终焉纪元·查理曼":"查理曼·阿尔比恩","IF·查理曼·阿尔比恩":"查理曼·阿尔比恩","终焉纪元·莉莉安·艾尔西尔":"莉莉安·艾尔西尔","终焉纪元·莉莉安":"莉莉安·艾尔西尔","IF·莉莉安·艾尔西尔":"莉莉安·艾尔西尔","终焉纪元·雷诺·弗拉克拉":"雷诺·弗拉克拉","终焉纪元·雷诺":"雷诺·弗拉克拉","IF·雷诺·弗拉克拉":"雷诺·弗拉克拉","终焉纪元·艾蕾亚·索菲亚":"艾蕾亚·索菲亚","终焉纪元·艾蕾亚":"艾蕾亚·索菲亚","IF·艾蕾亚·索菲亚":"艾蕾亚·索菲亚","前传·埃德蒙·瓦尔顿":"埃德蒙·瓦尔顿","前传·埃德蒙":"埃德蒙·瓦尔顿","正史·艾莉卡":"艾莉卡·冯·艾森","正史·艾莉卡·冯·艾森":"艾莉卡·冯·艾森","艾莉卡":"艾莉卡·冯·艾森","正史·伊利亚":"伊利亚·艾尔诺尔","正史·伊利亚·艾尔诺尔":"伊利亚·艾尔诺尔","伊利亚":"伊利亚·艾尔诺尔","正史·科里维坦":"科里维坦·库尔德","正史·科里维坦·库尔德":"科里维坦·库尔德","科里维坦":"科里维坦·库尔德","正史·莉莉丝":"莉莉丝·诺恩","正史·莉莉丝·诺恩":"莉莉丝·诺恩","莉莉丝":"莉莉丝·诺恩","IF·加洛":"加洛·戈尔卡","IF·查理曼":"查理曼·阿尔比恩","IF·莉莉安":"莉莉安·艾尔西尔","IF·雷诺":"雷诺·弗拉克拉","IF·凯尔":"凯尔","终焉纪元·凯尔":"凯尔","IF·希尔薇娅":"希尔薇娅·艾恩诺尔","IF·希尔薇娅·艾恩诺尔":"希尔薇娅·艾恩诺尔","终焉纪元·希尔薇娅":"希尔薇娅·艾恩诺尔","终焉纪元·希尔薇娅·艾恩诺尔":"希尔薇娅·艾恩诺尔","IF·卡拉":"卡拉","终焉纪元·卡拉":"卡拉","IF·菲恩":"菲恩","终焉纪元·菲恩":"菲恩","IF·艾蕾亚":"艾蕾亚·索菲亚","艾莉卡·冯·艾森（觉醒前）":"艾莉卡·冯·艾森","艾莉卡·冯·艾森（觉醒后）":"艾莉卡·冯·艾森（觉醒）","艾莉卡（觉醒前）":"艾莉卡·冯·艾森","艾莉卡（觉醒后）":"艾莉卡·冯·艾森（觉醒）","艾莉卡（觉醒）":"艾莉卡·冯·艾森（觉醒）","正史·艾莉卡（觉醒前）":"艾莉卡·冯·艾森","正史·艾莉卡（觉醒后）":"艾莉卡·冯·艾森（觉醒）","正史·艾莉卡（觉醒）":"艾莉卡·冯·艾森（觉醒）","正史·艾莉卡·冯·艾森（觉醒前）":"艾莉卡·冯·艾森","正史·艾莉卡·冯·艾森（觉醒后）":"艾莉卡·冯·艾森（觉醒）","正史·艾莉卡·冯·艾森（觉醒）":"艾莉卡·冯·艾森（觉醒）","科里维坦·库尔德（觉醒前）":"科里维坦·库尔德","科里维坦·库尔德（觉醒后）":"科里维坦·库尔德（觉醒）","科里维坦（觉醒前）":"科里维坦·库尔德","科里维坦（觉醒后）":"科里维坦·库尔德（觉醒）","科里维坦（觉醒）":"科里维坦·库尔德（觉醒）","正史·科里维坦（觉醒前）":"科里维坦·库尔德","正史·科里维坦（觉醒后）":"科里维坦·库尔德（觉醒）","正史·科里维坦（觉醒）":"科里维坦·库尔德（觉醒）","正史·科里维坦·库尔德（觉醒前）":"科里维坦·库尔德","正史·科里维坦·库尔德（觉醒后）":"科里维坦·库尔德（觉醒）","正史·科里维坦·库尔德（觉醒）":"科里维坦·库尔德（觉醒）","伊利亚·艾尔诺尔（觉醒前）":"伊利亚·艾尔诺尔","伊利亚·艾尔诺尔（觉醒后）":"伊利亚·艾尔诺尔（觉醒）","伊利亚（觉醒前）":"伊利亚·艾尔诺尔","伊利亚（觉醒后）":"伊利亚·艾尔诺尔（觉醒）","伊利亚（觉醒）":"伊利亚·艾尔诺尔（觉醒）","正史·伊利亚（觉醒前）":"伊利亚·艾尔诺尔","正史·伊利亚（觉醒后）":"伊利亚·艾尔诺尔（觉醒）","正史·伊利亚（觉醒）":"伊利亚·艾尔诺尔（觉醒）","正史·伊利亚·艾尔诺尔（觉醒前）":"伊利亚·艾尔诺尔","正史·伊利亚·艾尔诺尔（觉醒后）":"伊利亚·艾尔诺尔（觉醒）","正史·伊利亚·艾尔诺尔（觉醒）":"伊利亚·艾尔诺尔（觉醒）","莉莉丝·诺恩（觉醒前）":"莉莉丝·诺恩","莉莉丝·诺恩（觉醒后）":"莉莉丝·诺恩（觉醒）","莉莉丝（觉醒前）":"莉莉丝·诺恩","莉莉丝（觉醒后）":"莉莉丝·诺恩（觉醒）","莉莉丝（觉醒）":"莉莉丝·诺恩（觉醒）","正史·莉莉丝（觉醒前）":"莉莉丝·诺恩","正史·莉莉丝（觉醒后）":"莉莉丝·诺恩（觉醒）","正史·莉莉丝（觉醒）":"莉莉丝·诺恩（觉醒）","正史·莉莉丝·诺恩（觉醒前）":"莉莉丝·诺恩","正史·莉莉丝·诺恩（觉醒后）":"莉莉丝·诺恩（觉醒）","正史·莉莉丝·诺恩（觉醒）":"莉莉丝·诺恩（觉醒）","莱昂哈特·冯·韦斯特（觉醒前）":"莱昂哈特·冯·韦斯特","莱昂哈特·冯·韦斯特（觉醒后）":"莱昂哈特·冯·韦斯特（觉醒）","莱昂哈特（觉醒前）":"莱昂哈特·冯·韦斯特","莱昂哈特（觉醒后）":"莱昂哈特·冯·韦斯特（觉醒）","莱昂哈特（觉醒）":"莱昂哈特·冯·韦斯特（觉醒）","前传·莱昂哈特（觉醒前）":"莱昂哈特·冯·韦斯特","前传·莱昂哈特（觉醒后）":"莱昂哈特·冯·韦斯特（觉醒）","前传·莱昂哈特（觉醒）":"莱昂哈特·冯·韦斯特（觉醒）","前传·莱昂哈特·冯·韦斯特（觉醒前）":"莱昂哈特·冯·韦斯特","前传·莱昂哈特·冯·韦斯特（觉醒后）":"莱昂哈特·冯·韦斯特（觉醒）","前传·莱昂哈特·冯·韦斯特（觉醒）":"莱昂哈特·冯·韦斯特（觉醒）","伊芙·卡斯特尔（觉醒前）":"伊芙·卡斯特尔","伊芙·卡斯特尔（觉醒后）":"伊芙·卡斯特尔（觉醒）","伊芙（觉醒前）":"伊芙·卡斯特尔","伊芙（觉醒后）":"伊芙·卡斯特尔（觉醒）","伊芙（觉醒）":"伊芙·卡斯特尔（觉醒）","前传·伊芙（觉醒前）":"伊芙·卡斯特尔","前传·伊芙（觉醒后）":"伊芙·卡斯特尔（觉醒）","前传·伊芙（觉醒）":"伊芙·卡斯特尔（觉醒）","前传·伊芙·卡斯特尔（觉醒前）":"伊芙·卡斯特尔","前传·伊芙·卡斯特尔（觉醒后）":"伊芙·卡斯特尔（觉醒）","前传·伊芙·卡斯特尔（觉醒）":"伊芙·卡斯特尔（觉醒）","阿德里安·莫里斯（觉醒前）":"阿德里安·莫里斯","阿德里安·莫里斯（觉醒后）":"阿德里安·莫里斯（觉醒）","阿德里安（觉醒前）":"阿德里安·莫里斯","阿德里安（觉醒后）":"阿德里安·莫里斯（觉醒）","阿德里安（觉醒）":"阿德里安·莫里斯（觉醒）","前传·阿德里安（觉醒前）":"阿德里安·莫里斯","前传·阿德里安（觉醒后）":"阿德里安·莫里斯（觉醒）","前传·阿德里安（觉醒）":"阿德里安·莫里斯（觉醒）","前传·阿德里安·莫里斯（觉醒前）":"阿德里安·莫里斯","前传·阿德里安·莫里斯（觉醒后）":"阿德里安·莫里斯（觉醒）","前传·阿德里安·莫里斯（觉醒）":"阿德里安·莫里斯（觉醒）","瓦尔德拉（觉醒前）":"瓦尔德拉","瓦尔德拉（觉醒后）":"瓦尔德拉（觉醒）","前传·瓦尔德拉（觉醒前）":"瓦尔德拉","前传·瓦尔德拉（觉醒后）":"瓦尔德拉（觉醒）","前传·瓦尔德拉（觉醒）":"瓦尔德拉（觉醒）"};
  var BESTIARY_KEYS = Object.keys(BESTIARY_INDEX).concat(Object.keys(BESTIARY_ALIASES)).sort(function (a, b) { return b.length - a.length; });
  var BESTIARY_FALLBACK_RULES = [
    [/([火熔炎赤]|岩浆).*蜥|蜥.*([火熔炎赤]|岩浆)/, "lava-lizard.webp"],
    [/蜥蜴人|蜥蜴战士|蜥蜴种|丛林蜥/, "jungle-warrior.webp"],
    [/蜥/, "rock-lizard.webp"],
    [/哥布林|地精/, "goblin.webp"],
    [/史莱姆|软泥|粘液/, "slime.webp"],
    [/双头.*狼/, "twin-wolf.webp"],
    [/铁.*狼|钢.*狼/, "steel-wolf.webp"],
    [/狼/, "steppe-wolf.webp"],
    [/羽蛇/, "feathered-serpent.webp"],
    [/翼蛇|风.*蛇/, "storm-serpent.webp"],
    [/蛇|蟒|蝰/, "viper.webp"],
    [/兔/, "horned-hare.webp"],
    [/鹰|隼/, "wind-eagle.webp"],
    [/鹫|秃鹫/, "rock-vulture.webp"],
    [/雷鸟|雷喙/, "thunderbird.webp"],
    [/狮/, "flame-lion.webp"],
    [/豹|虎/, "panther.webp"],
    [/象|猛犸/, "mammoth.webp"],
    [/甲虫|甲壳|圣甲/, "iron-beetle.webp"],
    [/蜈蚣|毒虫/, "centipede.webp"],
    [/蠕虫|沙虫|蚯蚓/, "earthworm.webp"],
    [/树精|树人|古树/, "treant.webp"],
    [/食人花|魔花|妖花/, "man-eater.webp"],
    [/藤|蔓/, "strangler.webp"],
    [/鱼|鲨/, "razorfin.webp"],
    [/蛟|海龙/, "sea-dragon.webp"],
    [/幼龙|亚龙|雏龙/, "hatchling.webp"],
    [/凤凰|不死鸟|火鸟/, "phoenix.webp"],
    [/朽龙|骨龙|腐龙|巨龙|恶龙/, "rot-dragon.webp"],
    [/骷髅|骸骨|白骨/, "skeleton.webp"],
    [/死灵法|亡灵法|巫妖/, "necromancer.webp"],
    [/亡灵|幽灵|幽魂|怨灵|鬼魂/, "wraith.webp"],
    [/暗影|影魔|低语/, "whisper.webp"],
    [/巨像|泰坦/, "colossus.webp"],
    [/傀儡|魔像|铁卫|发条/, "sentry.webp"],
    [/海盗|水手/, "pirate.webp"],
    [/刺客|暗杀|杀手/, "assassin.webp"],
    [/盗贼|窃贼|毛贼/, "rogue.webp"],
    [/偷猎|猎手/, "poacher.webp"],
    [/弩手/, "brigand.webp"],
    [/山贼|强盗|匪|劫匪|马贼/, "bandit.webp"],
    [/邪教|异端|教徒/, "cultist.webp"],
    [/瘟疫|疫医/, "plague-doctor.webp"],
    [/牧师|祭司|神官/, "priest.webp"],
    [/法师|术士|魔导/, "battlemage.webp"],
    [/骑士|骑兵/, "knight.webp"],
    [/弓手|弓箭|射手|游侠/, "longbowman.webp"],
    [/佣兵|斧/, "axeman.webp"],
    [/剑士|剑客/, "swordsman.webp"],
    [/卫兵|守卫|士兵|步兵/, "guard.webp"],
    [/民兵|农夫/, "militia.webp"],
    [/打手|流氓|混混|暴徒/, "thug.webp"]
  ];

  function lookupBestiaryExact(name) {
    if (!name) return "";
    var canon = BESTIARY_ALIASES[name] || name;
    return BESTIARY_INDEX[canon] ? (BESTIARY_BASE + BESTIARY_INDEX[canon]) : "";
  }

  function resolveBestiaryImage(nameOrType) {
    var raw = String(nameOrType || "").trim();
    if (!raw) return "";
    var hit = lookupBestiaryExact(raw);
    if (hit) return hit;
    var cleaned = raw.replace(/[（(][^）)]*[）)]/g, "").replace(/[【\[\]】]/g, "").replace(/[×xX*]\s*\d+$/g, "").replace(/\s*Lv\.?\s*\d+/gi, "").trim();
    hit = lookupBestiaryExact(cleaned);
    if (hit) return hit;
    for (var i = 0; i < BESTIARY_KEYS.length; i++) {
      var k = BESTIARY_KEYS[i];
      if (k.length < 2) continue;
      if (raw.indexOf(k) >= 0 || (cleaned && cleaned.indexOf(k) >= 0)) {
        hit = lookupBestiaryExact(k);
        if (hit) return hit;
      }
    }
    for (var j = 0; j < BESTIARY_FALLBACK_RULES.length; j++) {
      if (BESTIARY_FALLBACK_RULES[j][0].test(raw)) return BESTIARY_BASE + BESTIARY_FALLBACK_RULES[j][1];
    }
    return "";
  }

  function resolveEnemyImage(nameOrType) {
    var s = String(nameOrType || "");
    if (/加尔巴罗斯/.test(s)) return "assets/battle/bestiary/king-galbaros.webp";
    if (/奥斯维尔/.test(s)) return "assets/battle/bestiary/king-osvir.webp";
    if (/残壳.*伊莉丝|第三代魔王.*伊莉丝/.test(s)) return "assets/battle/bestiary/king-ilyss.webp";
    if (/亚斯塔禄/.test(s)) return "assets/battle/bestiary/king-astaroth.webp";
    var bestiaryHit = resolveBestiaryImage(s);
    if (bestiaryHit) return bestiaryHit;
    var boss = resolveBossEntry(s);
    if (boss) return boss.img;
    if (/魔王|奥姆尼斯/.test(s)) return "assets/demon/phase1.webp";
    if (/死|骷髅|尸|幽|鬼/.test(s)) return "assets/battle/enemies/undead.webp";
    if (/构装|机械|铁卫|发条|傀儡/.test(s)) return "assets/battle/enemies/construct.webp";
    if (/群|蜂|鼠|鱼|地精/.test(s)) return "assets/battle/enemies/swarm.webp";
    if (/兽|狼|熊|蛇|龙|蜥/.test(s)) return "assets/battle/enemies/beast.webp";
    if (/BOSS|领主|灾兽|首领/.test(s)) return "assets/battle/enemies/boss.webp";
    return "assets/battle/enemies/humanoid.webp";
  }

  function resolveRaceVisual(name) {
    var raw = String(name || "");
    for (var i = 0; i < RACE_SPECS.length; i++) {
      var r = RACE_SPECS[i];
      for (var j = 0; j < r.keys.length; j++) {
        if (raw.indexOf(r.keys[j]) >= 0) {
          var extras = (r.subs || []).map(function (s) {
            return { label: s.label, portrait: CODEX + "/portraits/" + s.id + ".webp" };
          });
          return {
            id: r.id,
            portrait: CODEX + "/portraits/" + (r.portraitId || r.id) + ".webp",
            habitat: CODEX + "/scenes/race/" + r.habitat + ".webp",
            crest: CODEX + "/svg/crests/" + (r.crestId || r.id) + ".svg",
            extraPortraits: extras
          };
        }
      }
    }
    return null;
  }

  function resolveCodexVisual(cat, name) {
    var n = String(name || "");
    if (cat === "势力") {
      var natScene = "";
      for (var i = 0; i < NATION_SCENE_MAP.length; i++) {
        if (n.indexOf(NATION_SCENE_MAP[i][0]) >= 0) { natScene = CODEX + "/scenes/nation/" + NATION_SCENE_MAP[i][1] + ".webp"; break; }
      }
      var landScene = /莫尔加纳/.test(n) ? (CODEX + "/scenes/land/morgana.webp") : (/乌尔坎/.test(n) ? (CODEX + "/scenes/land/ulkan.webp") : "");
      return {
        banner: landScene || natScene || resolveMapImage(n) || resolveScene(n),
        mapThumb: resolveMapImage(n),
        badge: resolveRegionFlag(n) || resolveBadge(n)
      };
    }
    if (cat === "种族") {
      var rv = resolveRaceVisual(n);
      if (rv) {
        return {
          banner: rv.portrait,
          habitat: rv.habitat,
          badge: rv.crest,
          extraPortraits: rv.extraPortraits
        };
      }
    }
    if (cat === "神明") {
      var gal = resolveFaithGallery(n);
      var lead = gal[0] || null;
      return {
        banner: lead ? lead.portrait : "assets/scenes/圣光之初.webp",
        avatar: lead ? lead.portrait : "",
        badge: lead ? lead.crest : (CODEX + "/svg/faith/solion.svg"),
        gallery: gal
      };
    }
    if (cat === "组织") {
      var ordScene = "";
      for (var j = 0; j < ORDER_SCENE_MAP.length; j++) {
        if (n.indexOf(ORDER_SCENE_MAP[j][0]) >= 0) { ordScene = CODEX + "/scenes/order/" + ORDER_SCENE_MAP[j][1] + ".webp"; break; }
      }
      return {
        banner: ordScene || resolveScene(n),
        badge: resolveBadge(n) || (CODEX + "/svg/crests/guild.svg")
      };
    }
    if (cat === "英灵") {
      return {
        banner: resolveHeroAwaken(n) || resolveHeroAvatar(n) || "assets/scenes/星辉书库.webp",
        avatar: resolveHeroAvatar(n),
        badge: CODEX + "/svg/nav/06-wing.svg"
      };
    }
    if (cat === "迷宫" || cat === "秘境") {
      return {
        banner: resolveScene(n),
        badge: CODEX + "/svg/nav/" + (cat === "迷宫" ? "08-map.svg" : "09-scroll.svg"),
        guardians: cat === "迷宫" ? resolveMazeGuardians(n) : []
      };
    }
    if (cat === "魔物BOSS") {
      var bossHit = resolveBossEntry(n);
      var bossArt = bossHit ? bossHit.img : resolveEnemyImage(n + " BOSS");
      var bossScene = /朽龙/.test(n) ? "assets/scenes/朽龙巢.webp" : (/蚀甲|雾嚎/.test(n) ? "assets/scenes/蚀骨域.webp" : "assets/scenes/乌尔坎.webp");
      return {
        banner: bossArt,
        fullPortrait: bossArt,
        sceneThumb: bossScene,
        badge: CODEX + "/svg/nav/11-sword.svg"
      };
    }
    if (cat === "体系") {
      const plate=plateFor(n);
      if(plate)return {banner:plate,badge:CODEX+"/svg/nav/09-scroll.svg"};
      if (/魔法/.test(n)) return { banner: "assets/scenes/阿尔卡纳.webp", badge: CODEX + "/svg/skills/vespera-book.svg".replace("vespera-book","moon-book") };
      if (/神术/.test(n)) return { banner: "assets/scenes/白崖修道院.webp", badge: CODEX + "/svg/nav/07-sun.svg" };
      if (/加护|神选/.test(n)) return { banner: "assets/scenes/圣光之初.webp", badge: CODEX + "/svg/resources/18-crown.svg" };
      if (/货币/.test(n)) return { banner: "assets/scenes/梅萨利亚.webp", badge: CODEX + "/svg/resources/01-coin.svg" };
      if (/冒险者/.test(n)) return { banner: "assets/scenes/冒险者公会.webp", badge: CODEX + "/svg/crests/guild.svg" };
      return { banner: CODEX + "/scenes/land/iseria.webp", badge: CODEX + "/svg/nav/08-map.svg" };
    }
    return { banner: CODEX + "/scenes/land/iseria.webp" };
  }

  window.ISERIA_VISUALS = {
    CODEX_BASE: CODEX,
    resolveScene: resolveScene,
    resolveHeroAvatar: resolveHeroAvatar,
    resolveHeroAwaken: resolveHeroAwaken,
    resolvePersonAvatar: resolvePersonAvatar,
    resolveFaith: resolveFaith,
    resolveFaithGallery: resolveFaithGallery,
    resolveGodImage: resolveGodImage,
    resolveCrest: resolveCrest,
    resolveBadge: resolveBadge,
    resolveRegionFlag: resolveRegionFlag,
    resolveMapImage: resolveMapImage,
    resolveGearOrItemIcon: resolveGearOrItemIcon,
    resolveRarityFrame: resolveRarityFrame,
    resolveRarityMeta: resolveRarityMeta,
    CUSTOM_ITEM_ART: CUSTOM_ITEM_ART,
    resolveSkillIcon: resolveSkillIcon,
    resolveWeatherIcon: resolveWeatherIcon,
    resolveAilmentIcon: resolveAilmentIcon,
    resolveRollIcon: resolveRollIcon,
    resolveEnemyImage: resolveEnemyImage,
    resolveRaceVisual: resolveRaceVisual,
    resolveCodexVisual: resolveCodexVisual,
    DEMON_PHASES: ["assets/demon/phase1.webp", "assets/demon/phase2.png", "assets/demon/phase3.png"],
    NAV: {
      director:  CODEX + "/svg/nav/09-scroll.svg",
      status:    CODEX + "/svg/nav/02-helm.svg",
      hero:      CODEX + "/svg/nav/06-wing.svg",
      atlas:     CODEX + "/svg/nav/08-map.svg",
      summary:   CODEX + "/svg/nav/15-orb.svg",
      music:     CODEX + "/svg/nav/39-music.svg",
      newJourney:CODEX + "/svg/nav/01-compass.svg",
      settings:  CODEX + "/svg/nav/12-gear.svg"
    }
  };
})();
