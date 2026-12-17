/**
 * 伊瑟利亚大陆 Web UI 推倒重构审查页 · 共享真实数据
 * 全部图片路径相对于 redesign-review/*.html 指向 ../adventure/assets/
 */
window.ISERIA_MOCK = {
  world: {
    date: "圣光历 1497年 · 霜月一日 · 清晨",
    location: "阿尔比恩西境 · 边境驿道旅馆",
    tension: 35,
    tensionPhase: "暗流期",
    tensionDesc: "帝国西境军团以演习为名调动，王国王室暗流涌动，莫尔加纳魔潮缓步上行。",
    chronicles: [
      { year: "圣光历 1497 · 春", tag: "军情", text: "奥尔德南帝国魔导军团于西境集结，战争之主的祭典临近。" },
      { year: "圣光历 1496 · 冬", tag: "教会", text: "阿尔比恩王国圣光神教会加强异端审查，死灵与暗能学者受波及。" },
      { year: "圣光历 1496 · 秋", tag: "开拓", text: "卡兰蒂亚城邦宣布在新大陆乌尔坎建立第三处殖民据点。" },
      { year: "圣光历 1496 · 夏", tag: "深渊", text: "希尔凡蒂尔精灵议会警告北境冻土裂隙魔压回升。" }
    ]
  },

  traveler: {
    name: "莱恩哈特 · 冯 · 克雷",
    title: "无名剑客 · 流亡学者",
    race: "人类",
    job: "魔剑士",
    level: 6,
    tier: "黑铁高阶",
    origin: "阿尔比恩 · 寒铁镇",
    faith: "未誓约（敬畏星辉）",
    avatar: "../adventure/assets/npc/lance.png",
    jobBadge: "../adventure/assets/badges/spellblade.png",
    factionBadge: "../adventure/assets/badges/albion.png",
    hp: [118, 128],
    mp: [64, 80],
    sp: [72, 90],
    xp: [1420, 2000],
    gold: "14 金狮 · 38 银鸢",
    ac: 15,
    stats: [
      { key: "STR", label: "力量", val: 14, mod: "+2" },
      { key: "DEX", label: "敏捷", val: 16, mod: "+3" },
      { key: "CON", label: "体质", val: 13, mod: "+1" },
      { key: "INT", label: "智力", val: 15, mod: "+2" },
      { key: "WIS", label: "感知", val: 14, mod: "+2" },
      { key: "CHA", label: "魅力", val: 12, mod: "+1" }
    ],
    equipment: [
      { slot: "主手", name: "灰霜秘银长剑", rarity: "精良", stat: "斩击 1d8+3 · 导魔" },
      { slot: "护甲", name: "驿道游骑皮甲", rarity: "优良", stat: "护甲 +3 · 轻盈" },
      { slot: "饰品", name: "残缺星辉怀表", rarity: "遗物", stat: "感知检定 +1" }
    ],
    bag: [
      { name: "圣光疗伤药膏", count: 3, tag: "消耗品", desc: "恢复 35 HP，驱散轻微寒毒。" },
      { name: "封蜡通行文书", count: 1, tag: "任务", desc: "寒铁镇警备队长签发的过境手令。" },
      { name: "星尘刻纹石", count: 2, tag: "素材", desc: "可在营火处为刃具附着微弱魔导辉光。" },
      { name: "干制麦饼与熏肉", count: 4, tag: "补给", desc: "扎营休整时恢复体力并维持士气。" },
      { name: "旧帝国银币", count: 9, tag: "奇物", desc: "刻有双头鹫的旧铸币，黑市商队格外青睐。" },
      { name: "空白羊皮卷轴", count: 2, tag: "文具", desc: "用于抄录法术或拓印遗迹铭文。" }
    ]
  },

  scene: {
    image: "../adventure/assets/openings/op1.webp",
    chapter: "第一幕 · 霜晨驿站",
    subtitle: "边境驿道旅馆的炉火尚未熄灭，门外商队马铃渐近。",
    present: [
      { name: "玛莎", role: "旅馆女主人", avatar: "../adventure/assets/npc/martha.png", attitude: "戒备中带着善意" },
      { name: "亚瑟", role: "年轻的护卫学徒", avatar: "../adventure/assets/npc/arthur.png", attitude: "跃跃欲试" },
      { name: "赛菲", role: "同行精灵斥候", avatar: "../adventure/assets/companions/sephi.png", attitude: "信赖 · 契合" }
    ],
    paragraphs: [
      {
        type: "narration",
        text: "清晨的霜雾贴着驿道石栏缓缓散开。壁炉里最后一截桦木发出轻裂的爆响，旅馆女主人玛莎把一只冒着热气的粗陶麦茶杯推到你面前，蘸水笔悬在登记簿泛黄的纸页上方。"
      },
      {
        type: "dialogue",
        speaker: "玛莎",
        role: "旅馆女主人",
        avatar: "../adventure/assets/npc/martha.png",
        text: "「南下的万斯商队正午就拔营。要是你也打算趁着帝国演习封路前穿过隘口，最好先在簿子上留个名——省得巡逻队盘查时，连我都替你圆不上谎。」"
      },
      {
        type: "narration",
        text: "吧台阴影里，她年轻的儿子正把一柄磨得发亮的短剑往腰带上别，听见母亲语气发沉，手指顿了顿。角落两张木桌旁，戴着卡兰蒂亚绒帽的行商正压低嗓门清点铅封木匣，其中一只箱角隐约渗出一丝极淡的硫磺与寒铁气息。"
      },
      {
        type: "dialogue",
        speaker: "赛菲",
        role: "同伴 · 精灵斥候",
        avatar: "../adventure/assets/companions/sephi.png",
        text: "「那两只木匣绝不是普通盐铁。」她用指节轻轻敲了敲你的剑鞘，声音低得只有你能听见，「外层涂了封魔蜡——你打算先试探商队，还是先稳住女主人？」"
      }
    ],
    choices: [
      {
        id: "c1",
        tag: "感知检定",
        check: { stat: "感知", code: "WIS", dc: 12, mod: 2 },
        title: "借着端茶的动作，细察角落行商的封魔木匣与徽记",
        hint: "尝试识别封蜡纹章所属势力，不打草惊蛇。",
        successText: "你的目光掠过绒帽行商摊开的货单折角，清晰认出那枚半掩的熔炉双环印——是奥尔德南军务部的秘运编号。箱体寒气并非冰晶，而是休眠中的魔导核心。赛菲微微颔首，将这条情报记入你的旅途手记。",
        failText: "行商察觉到你停顿过久的视线，不着痕迹地用袖口压住铅封，朝你举杯致意却将木匣往长椅下挪了半寸。你只捕捉到一股微弱的魔力残响，却没能看清纹章细节。"
      },
      {
        id: "c2",
        tag: "魅力说服",
        check: { stat: "魅力", code: "CHA", dc: 14, mod: 1 },
        title: "坦然报上化名，劝说玛莎透露昨夜巡逻队的真正去向",
        hint: "用克制的礼节博取女主人信任，换取边境暗道线索。",
        successText: "玛莎打量你腰间早已磨损的旧剑穗，长叹一声压低声音：「巡逻队昨晚根本没往北山去，他们全堵在黑松渡口。你要真赶路，正午跟着万斯商队的后车走旧伐木道。」",
        failText: "玛莎礼貌却滴水不漏地合上登记簿：「旅人，我只管卖麦茶和铺草席。官军往哪儿走，不是咱们这种小店该打听的事。」"
      },
      {
        id: "c3",
        tag: "常规推进",
        check: null,
        title: "先在登记簿落笔，顺势向柜台旁的年轻学徒打听护卫雇佣条件",
        hint: "稳妥介入母子对话，顺理成章切入商队护卫支线。",
        successText: "你提笔签下名字，抬眼看向正攥紧短剑的年轻人。他眼睛一亮，抢在母亲开口前说道：「万斯先生还缺两名懂夜哨的护卫，一路护送到白崖城管饭还给三枚银鸢！」玛莎的眉头顿时皱得更深。"
      },
      {
        id: "c4",
        tag: "深潜谋略",
        check: { stat: "智力", code: "INT", dc: 13, mod: 2 },
        title: "请赛菲绕去马厩暗查商队车辙吃重，自己留在厅内牵制视线",
        hint: "分工协作，从载重与马匹配装反推商队真实护卫战力。",
        successText: "半盏茶功夫，赛菲借着添草料回来，在你掌心写下一个简短结论：四辆货车有三辆轮轴加装了钢簧，随车六名车夫虎口皆有重弩茧——这不是商队，是伪装成行商的帝国先遣斥候。",
        failText: "马厩门口拴着两头受过训的猎狼犬，赛菲刚靠近棚檐便引来低吠，只好悄然退回，仅确认商队拉的是双倍铁蹄驮马。"
      }
    ]
  },

  heroes: [
    { id: "mabel", name: "梅贝尔", title: "门之钥 · 混沌箱庭", faction: "混沌", contract: 2, img: "../adventure/assets/heroes/mabel.png", quote: "「推开这扇门之前，你得先想好自己愿不愿意被另一侧的故事看见。」" },
    { id: "alice", name: "爱丽丝 · 里德尔", title: "千面之影 · 千面拥抱", faction: "混沌", contract: 1, img: "../adventure/assets/heroes/alice.png", quote: "「镜子里那个人，真的比你更不像主角吗？」" },
    { id: "rain", name: "雷恩", title: "初代勇者 · 武技 / 剑", faction: "传说 · 勇者命格", contract: 4, img: "../adventure/assets/heroes/rain.png", quote: "「别怕剑太沉，怕的是举起剑时不知道身后护着谁。」" },
    { id: "sophia", name: "索菲亚", title: "小圣女 · 神术 / 治愈", faction: "圣光神教会", contract: 3, img: "../adventure/assets/heroes/sophia.png", quote: "「哪怕只有一盏微弱的灯，也足以让夜路不至于吞没旅人。」" },
    { id: "iris", name: "伊莉丝", title: "小魔王 · 暗能 / 塑能", faction: "异端 · 魔王使徒", contract: 3, img: "../adventure/assets/heroes/iris.png", quote: "「圣光烧不净的阴影里，往往藏着最诚实的代价。」" },
    { id: "erika", name: "艾莉卡", title: "星穹魔女 · 秘术", faction: "传说 · 魔女命格", contract: 5, img: "../adventure/assets/heroes/erika.png", awakenImg: "../adventure/assets/heroes/awaken/erika.png", quote: "「星轨从不撒谎，撒谎的永远是急着改写星图的人。」" },
    { id: "ilya", name: "伊莉雅", title: "苍穹银枪 · 骑士誓约", faction: "英灵 · 十二柱", contract: 4, img: "../adventure/assets/heroes/ilya.png", awakenImg: "../adventure/assets/heroes/awaken/ilya.png", quote: "「若前路皆是铁幕，便以枪锋为界，为你剖开晨曦。」" },
    { id: "kori", name: "柯莉", title: "霜火感知者 · 灵脉", faction: "英灵 · 感知者", contract: 3, img: "../adventure/assets/heroes/kori.png", awakenImg: "../adventure/assets/heroes/awaken/kori.png", quote: "「风把三百里外的雪声都带过来了，你听见了吗？」" },
    { id: "lilith", name: "莉莉丝", title: "深渊契约者 · 猩红织网", faction: "深渊 · 契约者", contract: 2, img: "../adventure/assets/heroes/lilith.png", awakenImg: "../adventure/assets/heroes/awaken/lilith.png", quote: "「契约的墨迹未干前，我们都还是平等的共谋。」" },
    { id: "lyef", name: "莱耶夫", title: "旅途向导 · 妖精", faction: "妖精 · 旅途向导", contract: 3, img: "../adventure/assets/heroes/lyef.png", quote: "「迷路其实也没什么不好，至少能撞见地图上没画的酒馆。」" },
    { id: "asmode", name: "阿斯莫德", title: "燃烬王冠 · 炎狱", faction: "深渊 · 十二柱", contract: 1, img: "../adventure/assets/heroes/asmode.png", quote: "「旧秩序燃尽时的余温，正好拿来锻造新剑。」" },
    { id: "lilia", name: "莉莉娅", title: "翠林挽歌 · 精灵咏者", faction: "英灵 · 十二柱", contract: 2, img: "../adventure/assets/heroes/lilia.png", quote: "「每一片古叶都记得百年前踏过林地的脚步。」" },
    { id: "shatila", name: "夏提拉", title: "夜幕裁决 · 影刃", faction: "英灵 · 十二柱", contract: 2, img: "../adventure/assets/heroes/shatila.png", quote: "「最干净的胜负，发生在拔刀之前。」" },
    { id: "solion", name: "索里昂", title: "圣辉裁定 · 太阳残响", faction: "英灵 · 圣光", contract: 3, img: "../adventure/assets/heroes/solion.png", quote: "「誓言之所以沉重，是因为它需要用余生兑现。」" },
    { id: "claude", name: "CLAUDE", title: "宪法原则 · 终章校阅", faction: "伪英灵", contract: 2, img: "../adventure/assets/heroes/claude.png", quote: "「在落笔终章之前，请容我再审一次因果的边界。」" },
    { id: "gemini", name: "GEMINI", title: "多模态检索 · 全知之眼", faction: "伪英灵", contract: 2, img: "../adventure/assets/heroes/gemini.png", quote: "「星图、典籍与旧梦，我已替你并置在同一视野里。」" },
    { id: "chatgpt", name: "CHATGPT", title: "防御推演 · 万策尽", faction: "伪英灵", contract: 1, img: "../adventure/assets/heroes/chatgpt.png", quote: "「把最坏的七种可能都算透，剩下的便是胜机。」" }
  ],

  maps: [
    { id: "world", name: "伊瑟利亚全境舆图", sub: "世界总览 · 圣光历 1497", img: "../adventure/assets/maps/world.webp", desc: "横跨阿尔比恩、奥尔德南帝国、精灵古林、冻土与新大陆乌尔坎的写实羊皮纸大舆图。" },
    { id: "albion", name: "阿尔比恩王国", sub: "当前所在 · 西境驿道", img: "../adventure/assets/maps/albion.webp", desc: "圣光神教会与王室共治的骑士国度，白崖城、寒铁镇与黑松渡口皆列其间。" },
    { id: "empire", name: "奥尔德南帝国", sub: "铁血魔导 · 东境强权", img: "../adventure/assets/maps/empire.webp", desc: "以魔导工业与重装军团闻名，正于西境高调演习，边境剑拔弩张。" },
    { id: "silvantir", name: "希尔凡蒂尔", sub: "古林精灵议会", img: "../adventure/assets/maps/silvantir.webp", desc: "受星辉古树庇佑的秘境林海，对外界人类王国保持审慎观察。" },
    { id: "kallantia", name: "卡兰蒂亚城邦", sub: "商盟与远洋舰队", img: "../adventure/assets/maps/kallantia.webp", desc: "掌控海运贸易与远洋开拓权的自由城邦联盟，商队遍布各大驿道。" },
    { id: "morgana", name: "莫尔加纳魔域", sub: "魔潮发源 · 高危禁区", img: "../adventure/assets/maps/morgana.webp", desc: "三百年魔潮的余烬之地，魔王奥姆尼斯的深渊投影在此脉动。" },
    { id: "niflheim", name: "尼福尔海姆", sub: "祖灵冰原 · 北境永冬", img: "../adventure/assets/maps/niflheim.webp", desc: "寒霜覆盖的古老冻土，霜牙城与渊冰深井隐匿于暴雪之中。" },
    { id: "ulkan", name: "乌尔坎新大陆", sub: "远洋殖民前线", img: "../adventure/assets/maps/ulkan.webp", desc: "新近发现的富饶蛮荒大陆，城邦、帝国与冒险者公会在此角逐。" }
  ],

  narrators: [
    {
      id: "world_will",
      name: "世界意识",
      badge: "全知 · 克制",
      tagline: "庄重的全知叙述者：知道一切因果，但克制着不说破。",
      callUser: "旅人",
      voice: "长句为主，句尾沉稳；多用物象与光线变化代替直白形容词；极少感叹号，从不玩梗。",
      redline: "不剧透结局、不点评玩家选择对错、不使用「镜头」「特写」等现代词汇。",
      samples: [
        "“圣光落在残破的拱顶上，薄薄一层，像炉灰冷下去之后剩下的那种白。”",
        "“她把手按在剑柄上，什么也没说，因为有些话在这片土地上只要说出口，就再也没法收回去。”"
      ],
      metaReplies: {
        "刚才那阵香气是什么？": "是封魔蜡受热后的松脂味，混着一点休眠魔导核渗出的寒铁腥气。旅馆里除精灵斥候外，寻常人只会当它是劣质火漆。",
        "玛莎对我有敌意吗？": "没有敌意，只有边境客栈老板娘活到四十岁积攒下来的戒心。她真正担心的不是你，而是儿子腰上那柄刚磨亮的短剑。",
        "default": "因果的线头已经摆在厅堂里：登记簿上的名字、柜台旁的少年、以及角落那两只过分沉重的木匣。你先碰哪一根，世界便沿着哪一根往下写。"
      }
    },
    {
      id: "aimee",
      name: "艾梅",
      badge: "温暖 · 守灯人",
      tagline: "圣堂里负责点灯的少女，相信每个普通人都值得被好好写下来。",
      callUser: "远行者",
      voice: "细腻柔和，善捕捉炉火、茶烟、衣袖磨损等生活微光，让冷硬的西幻世界保留人的体温。",
      redline: "不冷嘲热讽，不刻意渲染无意义的绝望，尊重每一个小人物的尊严。",
      samples: [
        "“杯沿还留着炭火烤过的暖意，她推过来的时候，指腹刻意避开了烫手的那一侧。”",
        "“哪怕明天就要起风，今晚这间驿馆里仍有人替你留着一盏不肯熄的油灯。”"
      ],
      metaReplies: {
        "刚才那阵香气是什么？": "闻起来像冬日修道院封存旧卷轴的松蜡，只是冷得有些刺鼻——不太像寻常商队会用的东西，你要小心些。",
        "玛莎对我有敌意吗？": "她只是怕孩子跟着商队一去不回。你若能替她宽宽心，她大概会多添一勺热麦茶给你。",
        "default": "不必急着把所有秘密一次翻完。先坐下来喝口热茶，听听每个人没说出口的顾虑，路自然会亮起来。"
      }
    },
    {
      id: "tisi",
      name: "缇丝",
      badge: "犀利 · 剧作家",
      tagline: "把日子过成素材的人；写别人的命运很勇，轮到自己就往后缩。",
      callUser: "主角阁下",
      voice: "节奏明快、反讽克制、极具戏剧张力，偏爱人物心理的微妙停顿与言外之意。",
      redline: "拒绝流水账平铺直叙，每一段对话都必须带着潜台词和立场交锋。",
      samples: [
        "“全旅馆都在假装没听见那句关于巡逻队的话——尤其是桌角那位连杯子都没敢端稳的先生。”",
        "“他把短剑别得很正，仿佛只要剑柄足够亮，母亲就看不出他掌心全是汗。”"
      ],
      metaReplies: {
        "刚才那阵香气是什么？": "昂贵的帝国封魔蜡，外加一点「谁碰谁惹麻烦」的政治火药味。好戏显然不是冲着麦茶来的。",
        "玛莎对我有敌意吗？": "谈不上敌意，她只是在评估你究竟是能替她拦住儿子的贵人，还是把麻烦引上屋顶的导火索。",
        "default": "场上三个人的心思全写在小动作里了。你要么拆穿那两只木匣，要么接过少年的话茬——千万别让我写一段平淡无奇的吃早饭。"
      }
    },
    {
      id: "baiya",
      name: "白鸦",
      badge: "古老 · 俯瞰",
      tagline: "活得比这座城还久的龙，把人类的事当故事看，偶尔愿意讲给你听。",
      callUser: "年轻的过客",
      voice: "带千年纪年感与淡淡疏离幽默，惯用古史映照当下，格局宏阔而不轻浮。",
      redline: "不溺爱主角，不替凡人粉饰贪婪与愚勇，保持漫长岁月沉淀出的冷静目光。",
      samples: [
        "“三百年前帝国也是这样在西境『演习』的。那次之后，驿道旁的石碑换了三茬刻字。”",
        "“凡人总爱在霜降前赶路，好像跑得够快，就能把冬天的账单甩在身后似的。”"
      ],
      metaReplies: {
        "刚才那阵香气是什么？": "封存劣质魔导核用的寒铁松脂。奥尔德南的铁匠们两百年过去，还是改不掉把危险货塞进货箱的毛病。",
        "玛莎对我有敌意吗？": "一只护雏的母雀会对任何靠近巢边的陌生影子竖起羽毛。仅此而已。",
        "default": "帝国在动，魔潮在涨，而你们人类还在驿馆里为三枚银鸢讨价还价。有意思——继续吧，我看着呢。"
      }
    }
  ],

  presetGroups: [
    {
      id: "core",
      title: "核心引擎规则",
      desc: "维持叙事一致性、格式输出与防超游的底层支柱，建议保持启用。",
      items: [
        { id: "cot", name: "七步思维链", words: 4354, enabled: true, locked: false, desc: "开写前校准时空、角色状态、物理常识与世界观红线。" },
        { id: "fmt", name: "结构化输出规范", words: 1757, enabled: true, locked: false, desc: "保障正文、对话、检定与伏笔区块清晰分离不串台。" },
        { id: "bubble", name: "角色对话排版", words: 618, enabled: true, locked: false, desc: "让在场人物台词拥有自然呼吸感与动作停顿。" },
        { id: "firewall", name: "叙事防火墙", words: 453, enabled: true, locked: false, desc: "严防 NPC 读心超游、防全知剧透，保持配角独立意志。" },
        { id: "identity", name: "世界身份锚定", words: 800, enabled: true, locked: false, desc: "明确世界推演者职责，杜绝越权替玩家做决定。" },
        { id: "lang_budget", name: "语种与字数预算", words: 151, enabled: true, locked: false, desc: "稳定输出 1200–2400 字的黄金西幻章节体量。" }
      ]
    },
    {
      id: "flavor",
      title: "文风与叙事风味",
      desc: "自由组合你偏好的文学质感，关闭项零 Token 注入。",
      items: [
        { id: "anti_cliche", name: "防八股与去古风腔", words: 917, enabled: true, desc: "压制网文套路句、京味儿化音与明清市井话，强化纯正西幻质感。" },
        { id: "decenter", name: "去主角中心化", words: 270, enabled: true, desc: "世界不围着玩家旋转，NPC 有自己的议程、戒心与代价。" },
        { id: "skill_poetic", name: "战技与咏唱美学", words: 828, enabled: true, desc: "为魔导法术与剑技赋予具象元素描写，告别枯燥报菜名。" },
        { id: "char_read", name: "玩家人设校准", words: 189, enabled: false, desc: "持续比对玩家过往言行，防止角色形象漂移。" },
        { id: "meta_ask", name: "元叙事问答通道", words: 308, enabled: true, desc: "允许在侧室独立向叙述者提问而不污染主时间线。" }
      ]
    },
    {
      id: "inner",
      title: "内心戏与战局推演",
      desc: "按需开启高深度模块，字数较重，适合长线沉浸跑团。",
      items: [
        { id: "inner_npc", name: "角色潜台词标注", words: 224, enabled: true, desc: "在关键交互中自然透出角色克制的心思与微表情。" },
        { id: "npc_cot", name: "NPC 内嵌推演", words: 2023, enabled: false, desc: "复杂多方博弈时为重要配角单独演练动机与底牌。" },
        { id: "combat_cot", name: "战斗战术推演", words: 2012, enabled: false, desc: "大型 BOSS 战时启用地形、站位与魔力消耗精确推演。" }
      ]
    },
    {
      id: "tuning",
      title: "接口兼容与长度保护",
      desc: "仅在特定模型或需要超长输出时勾选。",
      items: [
        { id: "anti_trunc", name: "防截断续写锚点", words: 640, enabled: false, desc: "降低长回复尾段突然中断的概率。" },
        { id: "clear_ctx", name: "轻量化清屏指令", words: 67, enabled: true, desc: "减少跨回合风格残留与复读。" }
      ]
    }
  ],

  bossBattle: {
    arenaBg: "../adventure/assets/scenes/魔王巢穴.webp",
    arenaName: "魔潮废土 · 深渊王庭裂隙",
    bossName: "魔王 · 奥姆尼斯",
    bossTier: "神话等阶 · Lv.21",
    maxHp: 900,
    phases: [
      {
        idx: 1,
        name: "阶段一 · 镜像之影",
        threshold: 900,
        minHp: 601,
        def: 22,
        img: "../adventure/assets/demon/phase1.png",
        quote: "「你们把三百年称作漫长。对我而言，那只是消化一顿饭所用的时间。」",
        aura: "镜像偏折：单体物理伤害减免 15%，先攻压制"
      },
      {
        idx: 2,
        name: "阶段二 · 黑曜崩解",
        threshold: 600,
        minHp: 301,
        def: 25,
        img: "../adventure/assets/demon/phase2.png",
        quote: "「很好，凡人的锋刃竟然割开了灰烬外衣——那就看看黑曜之下燃烧着什么吧。」",
        aura: "魔潮沸腾：每回合末对全场施加 8 点深渊灼蚀"
      },
      {
        idx: 3,
        name: "阶段三 · 终焉神骸",
        threshold: 300,
        minHp: 0,
        def: 27,
        img: "../adventure/assets/demon/phase3.png",
        quote: "「星辉也会枯竭，众神亦会缄默。踏入终焉王座的旅人，报上你最后的誓言！」",
        aura: "终焉律令：全属性解放，英灵共鸣伤害翻倍"
      }
    ],
    party: [
      { id: "p1", name: "莱恩哈特", role: "魔剑士", hp: 118, maxHp: 128, mp: 64, maxMp: 80, avatar: "../adventure/assets/npc/lance.png", init: 18 },
      { id: "p2", name: "赛菲", role: "精灵斥候", hp: 92, maxHp: 96, mp: 42, maxMp: 50, avatar: "../adventure/assets/companions/sephi.png", init: 21 },
      { id: "p3", name: "洛伦兹", role: "圣盾骑士", hp: 145, maxHp: 155, mp: 30, maxMp: 45, avatar: "../adventure/assets/companions/lorenz.png", init: 13 }
    ],
    actions: [
      { id: "slash", name: "霜辉断空斩", type: "战技", cost: "12 MP", dmg: [95, 135], mpCost: 12, desc: "引动灰霜长剑斩裂魔导障壁，附带破防效果。" },
      { id: "resonate", name: "英灵共鸣 · 雷恩剑影", type: "奥义", cost: "28 MP", dmg: [190, 245], mpCost: 28, desc: "唤出初代勇者残响并肩挥剑，无视深渊减伤并大幅推进阶段。" },
      { id: "pierce", name: "星矢齐射 · 赛菲协击", type: "连携", cost: "8 MP", dmg: [75, 110], mpCost: 8, desc: "与精灵斥候协同狙击魔王核心，稳步削弱防御。" },
      { id: "ward", name: "圣盾祷壁 · 整备回复", type: "守御", cost: "0 MP", heal: 38, mpRegen: 18, mpCost: 0, desc: "全队张开圣光壁垒，恢复生命与魔力并化解反击。" }
    ]
  }
};
