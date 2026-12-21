(()=>{
'use strict';
const gods=[{"name": "圣光神·索利昂", "form": "四翼人形，面容笼罩在柔和圣光中，身披银金镶边轻铠，仍具威严", "forms": {"弱神": "微弱悬浮的金色光核与半透明羽翼虚影，面容轮廓在黯淡圣光中勉强可辨", "常神": "四翼人形，面容笼罩在柔和圣光中，身披银金镶边轻铠，仍具威严", "强神": "七翼人形，面容被纯白光辉遮蔽不可直视，身披黄金锁甲，背后展开的第七翼远大于其余六翼"}, "race": "人类（主大陆）", "base": {"880": 3600, "1497": 5000, "1800": 180}, "pre": false, "id": "solion", "keys": ["圣光神", "索利昂", "索里昂"], "old": true}, {"name": "战争之主·巴尔迦斯", "form": "身披鲜血战甲的独眼战士，手握断剑，断剑处燃烧着暗红色火焰", "forms": {"弱神": "一柄插在焦土里的残缺断剑，剑身铁锈斑斑，唯有剑格还留着一点暗红微光", "常神": "身披鲜血战甲的独眼战士，手握断剑，断剑处燃烧着暗红色火焰", "强神": "矗立于铁血战云之上的无双战神巨像，断剑燃起照彻百里的暗红星焰，身后万千英魂战旗猎猎"}, "race": "人类（艾森帝国、骑士团及前传艾森公国）", "base": {"880": 1700, "1497": 1800, "1800": 750}, "pre": false, "id": "bargas", "keys": ["战争之主", "巴尔迦斯"], "old": true}, {"name": "暗月·诺克提亚", "form": "立于暗月之晕中的无声黑纱女子剪影，指尖垂落苍白冷月银丝", "forms": {"弱神": "月食时的一轮苍白细月轮廓，冰冷无声，只在无火的深巷阴影中显现", "常神": "立于暗月之晕中的无声黑纱女子剪影，指尖垂落苍白冷月银丝", "强神": "高悬夜空的巨大暗月圣轮，世间一切影子皆听其号令成为潜伏与刺杀的通道"}, "race": "人类（刺客、盗贼、夜行者秘密信仰）", "base": {"880": 160, "1497": 240, "1800": 320}, "pre": false, "id": "noctia", "keys": ["暗月", "诺克提亚"], "old": true}, {"name": "海潮母神·玛瑞尔", "form": "下半身化为海浪的女性轮廓，面容模糊，长发由海藻与泡沫编织，在海上风暴中若隐若现", "forms": {"弱神": "一袭由咸湿海雾织成的浅蓝衣裙背影，只在灯塔熄灭的危难海面上匆匆一现", "常神": "下半身化为海浪的女性轮廓，面容模糊，长发由海藻与泡沫编织，在海上风暴中若隐若现", "强神": "冠以星月潮汐、裙摆化为整片蔚蓝大洋的远洋女皇，浪花为其铺路、海风为其歌喉"}, "race": "人类（沿海居民、船员、海商）", "base": {"880": 1500, "1497": 1400, "1800": 700}, "pre": false, "id": "mariel", "keys": ["海潮母神", "玛瑞尔"], "old": true}, {"name": "星辉之树·艾尔洛维安", "form": "非人形——表现为一棵根系深入大地、树冠触及星空的巨大发光古树幻象", "forms": {"弱神": "一株叶片大半枯落、树皮仅剩点点微弱银星光的幼小树灵虚影", "常神": "非人形——表现为一棵根系深入大地、树冠触及星空的巨大发光古树幻象", "强神": "树冠笼罩半片大陆夜空、每片银叶皆承载一颗星辰的太古世界树圣影"}, "race": "精灵（希尔凡蒂尔核心信仰）", "base": {"880": 1800, "1497": 1600, "1800": 800}, "pre": false, "id": "ellovian", "keys": ["星辉之树", "艾尔洛维安"], "old": true}, {"name": "炉心父神·多恩", "form": "矮壮强壮的男性矮人形象，全身如由玄武岩和熔金铸就，白胡须像两条垂直落下的熔岩", "forms": {"弱神": "一座快要熄灭的石砌小火塘，炭灰深处只剩一颗橘红色的余烬微光", "常神": "矮壮强壮的男性矮人形象，全身如由玄武岩和熔金铸就，白胡须像两条垂直落下的熔岩", "强神": "端坐于火山地核熔炉王座上的太古锻造神王，铁锤每落一击便在天际激起黄金星火"}, "race": "矮人（及主大陆工匠群体）", "base": {"880": 1600, "1497": 1500, "1800": 700}, "pre": false, "id": "dorn", "keys": ["炉心父神", "多恩"], "old": true}, {"name": "奥术之环·薇丝珀拉", "form": "三层嵌套运转的银蓝星象法环，环心悬浮整卷自动推演公式的悬浮魔导典籍", "forms": {"弱神": "一圈缓缓旋转的银蓝色符文环，环心悬浮一枚不断自我改写的星图残页", "常神": "三层嵌套运转的银蓝星象法环，环心悬浮整卷自动推演公式的悬浮魔导典籍", "强神": "横亘星穹的巨型奥术天球仪虚影，万千失传与未诞生法术的符文在其轨迹中流转"}, "race": "人类（时钟塔学者圈·秘密信仰）", "base": {"880": 180, "1497": 280, "1800": 220}, "pre": false, "id": "vespera", "keys": ["奥术之环", "薇丝珀拉", "奥术"], "old": true}, {"name": "齿轮先知·墨彻尔", "form": "悬浮于万千黄铜发条与星轨齿轮中心的无声钟表巨像，双眼是两枚高速演算的蓝金光圈", "forms": {"弱神": "无固定躯体，显现为虚空中咬合旋转的黄金齿轮环，缝隙间流淌着银白色液态机械光", "常神": "悬浮于万千黄铜发条与星轨齿轮中心的无声钟表巨像，双眼是两枚高速演算的蓝金光圈", "强神": "笼罩天穹的永恒星辰机械穹顶，无数齿轮咬合世界规律，时间与力学在其掌中如表盘般可控"}, "race": "人类（机械教团秘奉）", "base": {"880": 0, "1497": 320, "1800": 140}, "pre": false, "id": "mercher", "keys": ["齿轮先知", "墨彻尔"], "old": true}, {"name": "冰祖·科里维坦", "form": "由冰晶构成的远古巨龙骸骨形象，空洞的眼眶中燃烧着蓝白色的冷焰，双翼展开时翼膜是半透明的冰层", "forms": {"弱神": "仅余几根半融化的淡蓝冰肋骨虚影，眼眶中的冷焰微弱摇曳", "常神": "由冰晶构成的远古巨龙骸骨形象，空洞的眼眶中燃烧着蓝白色的冷焰，双翼展开时翼膜是半透明的冰层", "强神": "遮天蔽日的太古冰晶真龙圣骸，每片冰鳞皆映出极光星海，双翼震动便掀起冰川纪元之风"}, "race": "龙裔", "base": {"880": 1200, "1497": 1100, "1800": 900}, "pre": false, "id": "korivitan", "keys": ["冰祖", "科里维坦"], "old": true}, {"name": "大地父·奥姆巴拉", "form": "褐色岩石雕琢的巨人半身像，从腰部以下融入大地，身披青苔和根须", "forms": {"弱神": "一块布满苔藓与裂纹的褐色磐石人形，沉默蹲伏于地脉深处", "常神": "褐色岩石雕琢的巨人半身像，从腰部以下融入大地，身披青苔和根须", "强神": "肩扛大陆山脊、根须贯穿地核的太古磐石神王，每步踏落皆令百里山川共鸣"}, "race": "矮人（及主大陆山区住民）", "base": {"880": 1400, "1497": 1300, "1800": 600}, "pre": false, "id": "ombara", "keys": ["大地父", "奥姆巴拉"], "old": true}, {"name": "无面之主·梅尔克修斯", "form": "黑镜中浮现出不断融化重组的人形轮廓，依然没有五官，周遭空间呈轻微溶解状", "forms": {"弱神": "无面——观者无法记住其轮廓，教团黑镜圣像只映出模糊晃动的暗影", "常神": "黑镜中浮现出不断融化重组的人形轮廓，依然没有五官，周遭空间呈轻微溶解状", "强神": "吞没天穹的无面混沌巨影，所过之处色彩、声音与物理边界一同坍缩归零"}, "race": "无（旧日终焉教团秘密信奉；魔潮为其现世呼吸）", "base": {"880": 120, "1497": 460, "1800": 1200}, "pre": false, "id": "melchius", "keys": ["无面之主", "梅尔克修斯"], "old": true}, {"name": "苍狼大父·库图拉", "form": "体型如小山般的银灰巨狼，背脊生长着骨刺，左眼为血红色，右眼是幽蓝星辉", "forms": {"弱神": "一双在枯草丛后一闪而逝的暗紫色孤狼幽瞳，毛发枯瘦", "常神": "体型如小山般的银灰巨狼，背脊生长着骨刺，左眼为血红色，右眼是幽蓝星辉", "强神": "遮蔽月盘的太古魔狼神尊，每声长嚎皆唤醒百里内所有野兽与战士体内最原始的狩猎之血"}, "race": "兽人（狼族与夜猎部落）", "base": {"880": 1300, "1497": 1250, "1800": 550}, "pre": false, "id": "kutura", "keys": ["苍狼大父", "库图拉", "苍狼"], "old": true}, {"name": "赤日猎主·恩达卡", "form": "金色狮头人身，头顶燃烧着日轮光环，手持炽烈光矛的战神形象", "forms": {"弱神": "一轮苍白暗淡的残日轮廓下，斜插着半截锈蚀的金色猎矛虚影", "常神": "金色狮头人身，头顶燃烧着日轮光环，手持炽烈光矛的战神形象", "强神": "立于正午烈阳中心、浑身披挂炽金战甲的至高狩猎神王，掷出的光矛宛如坠落流星"}, "race": "兽人（草原部落）", "base": {"880": 1200, "1497": 1100, "1800": 500}, "pre": false, "id": "ndaka", "keys": ["赤日猎主", "恩达卡", "赤日"], "old": true}, {"name": "灶火小神·波比", "form": "身披围裙的矮小暖炉精灵虚影，周身环绕金橘色炉火光晕，手持铜制长柄勺", "forms": {"弱神": "一团跳动的橘色火苗，大小不超过拳头，有时火焰中隐约浮现笑脸", "常神": "身披围裙的矮小暖炉精灵虚影，周身环绕金橘色炉火光晕，手持铜制长柄勺", "强神": "坐于永恒金炉王座上的万家灯火化身，头戴麦穗与暖焰王冠，眼神慈爱如晨曦"}, "race": "半身人（升格后可波及人类/多族平民家庭）", "base": {"880": 160, "1497": 220, "1800": 90}, "pre": false, "id": "bobi", "keys": ["灶火小神", "波比", "灶火"], "old": true}, {"name": "洞穴之母·格莉奇", "form": "提着发光菌灯、身披苔藓与地衣斗篷的慈悲母影，身后岩壁延伸出无数安全岔道", "forms": {"弱神": "幽暗岩缝中一个模糊的蜷缩背影，像在瑟瑟发抖，手中护着一盏微弱的发光蘑菇", "常神": "提着发光菌灯、身披苔藓与地衣斗篷的慈悲母影，身后岩壁延伸出无数安全岔道", "强神": "怀抱整片地下暗河与万千避难地穴的地底慈母圣影，菌光如星海照亮绝境求生之路"}, "race": "地精", "base": {"880": 240, "1497": 210, "1800": 180}, "pre": false, "id": "grich", "keys": ["洞穴之母", "格莉奇"], "old": true}, {"name": "泡沫王·布鲁普", "form": "半透明海蓝王冠与流光泡沫凝聚的人鱼王虚影，眼眸如深海珍珠般澄澈", "forms": {"弱神": "未明确记载（信仰被禁止，仅在深水暗礁中化作一串会避开猎食者的微光气泡）", "常神": "半透明海蓝王冠与流光泡沫凝聚的人鱼王虚影，眼眸如深海珍珠般澄澈", "强神": "驾驭万千深海幻泡的渊海共主，周身悬浮无数折射星月的巨大水泡结界"}, "race": "鱼人", "base": {"880": 70, "1497": 45, "1800": 30}, "pre": false, "id": "burup", "keys": ["泡沫王", "布鲁普"], "old": true}, {"name": "丰收与四季之神·奥雷利亚", "form": "身披四季织锦长袍的三位一体女神圣像，春花、夏穗、秋实环绕圣环缓缓流转", "forms": {"弱神": "三位一体的淡金色柔光少女/圣母/暮妪轮替虚影，指尖轻抚初春麦芽与晨露", "常神": "身披四季织锦长袍的三位一体女神圣像，春花、夏穗、秋实环绕圣环缓缓流转", "强神": "冠冕四季星环、足踏金色麦浪的至高丰收圣母，一念可令荒原化良田、寒冬转暖春"}, "race": "人类（880年前传·西境布伦纳麦穗修道院及农耕乡民）", "base": {"880": 360, "1497": 40, "1800": 10}, "pre": true, "id": "aurelia", "keys": ["丰收与四季之神", "奥雷利亚", "四季", "丰收"], "old": false}, {"name": "城垣与工匠之神·阿基洛斯", "form": "披挂银灰石纹宗师甲、背后悬浮七座微型圣塔虚影的筑城主神", "forms": {"弱神": "头戴石砌城冠、手持垂线与白银规尺的庄严建筑宗师圣像，左手按厚重基石", "常神": "披挂银灰石纹宗师甲、背后悬浮七座微型圣塔虚影的筑城主神", "强神": "巍峨如移动要塞的百城守护巨像，右手高举白银规尺定下凡俗不可逾越的城垣法则"}, "race": "人类（880年前传·瓦尔七塔自由城四行会与市民）", "base": {"880": 340, "1497": 60, "1800": 20}, "pre": true, "id": "achilos", "keys": ["城垣与工匠之神", "阿基洛斯"], "old": false}, {"name": "大蛇母·希索拉", "form": "巨大的玉白色巨蛇盘绕在一颗发光卵上，双眼垂直细缝呈金黄色", "forms": {"弱神": "一条藏在湿润苔藓下的玉白色小蛇剪影，鳞片暗淡无光", "常神": "巨大的玉白色巨蛇盘绕在一颗发光卵上，双眼垂直细缝呈金黄色", "强神": "盘绕整座热带雨林天穹的太古翡翠玉蛇母皇，每次呼吸皆令万千药草萌发、百毒俯首"}, "race": "蜥蜴种（乌尔坎主干分支）", "base": {"880": 1300, "1497": 1200, "1800": 550}, "pre": false, "id": "hissora", "keys": ["大蛇母"], "old": false}, {"name": "星晷与航路之神·阿斯特蕾娅", "form": "立于银蓝星轨罗盘之上、双袖流淌星砂与湖雾的星象女神", "forms": {"弱神": "披着深蓝星象长袍、手持黄铜星盘与沙漏的守夜少女剪影，瞳孔倒映北境星轨", "常神": "立于银蓝星轨罗盘之上、双袖流淌星砂与湖雾的星象女神", "强神": "执掌满天星晷与四海航图的星海女皇，所指之处风雪退避、迷雾尽散，再无迷途之人"}, "race": "人类（880年前传·诺德维克伯国与内河航海者）", "base": {"880": 300, "1497": 35, "1800": 15}, "pre": true, "id": "astrea", "keys": ["星晷与航路之神", "阿斯特蕾娅", "星晷"], "old": false}, {"name": "沼牙·克洛索克", "form": "半身沉在浑浊沼泽水中的巨大鳄鱼，背部披满苔藓和枯枝，仅露出眼睛和鼻孔", "forms": {"弱神": "水面上浮出的一对混浊鳄眼微光，随即沉入黑泥", "常神": "半身沉在浑浊沼泽水中的巨大鳄鱼，背部披满苔藓和枯枝，仅露出眼睛和鼻孔", "强神": "身躯如连绵泥沼岛屿般的太古沼泽巨鳄神明，背负森林与腐水领域"}, "race": "蜥蜴种（新大陆泥沼支系）", "base": {"880": 950, "1497": 900, "1800": 400}, "pre": false, "id": "klossok", "keys": ["沼牙", "克洛索克"], "old": false}, {"name": "深渊之潮·涅柔斯", "form": "由深海黑水组成的巨大模糊人形，无面容，身上缠绕着发光的水母触须和沉船锚链", "forms": {"弱神": "一团沉在海底泥沙中的暗黑水涡，偶有铁链拖动般的沉闷水声", "常神": "由深海黑水组成的巨大模糊人形，无面容，身上缠绕着发光的水母触须和沉船锚链", "强神": "坐镇万米海沟之巅的深渊帝皇巨像，周遭海水化为足以碾碎钢铁的漆黑高压领域"}, "race": "鱼人（涅瑞廷正统国教）", "base": {"880": 1400, "1497": 1600, "1800": 950}, "pre": false, "id": "nereus", "keys": ["深渊之潮", "涅柔斯"], "old": false}, {"name": "界碑与契约之神·特米利昂", "form": "披挂法典石碑肩甲、手持天平与界碑长矛的庄严无面仲裁者", "forms": {"弱神": "一尊没有五官的高大灰白石柱立像，柱身镌刻历代诸侯画押的拉丁契文，顶端栖着石雕渡鸦", "常神": "披挂法典石碑肩甲、手持天平与界碑长矛的庄严无面仲裁者", "强神": "耸立于大陆诸国边界线上的通天法典巨碑，凡立于契约与疆界之下者皆受其绝对仲裁"}, "race": "人类（880年前传·卡斯蒂尔关隘诸侯与商路盟约）", "base": {"880": 280, "1497": 20, "1800": 10}, "pre": true, "id": "termilion", "keys": ["界碑与契约之神", "特米利昂", "界碑契约"], "old": false}, {"name": "风灵·希尔菲德", "form": "半透明如风凝成的轻盈人形，无明确性别，周身永远缠绕着缓缓旋转的气流", "forms": {"弱神": "几缕透明无色的微风在空中打转，偶尔发出风铃般的极轻叹息", "常神": "半透明如风凝成的轻盈人形，无明确性别，周身永远缠绕着缓缓旋转的气流", "强神": "翱翔于平流层之上的万里澄澈风神圣影，羽翼一振便令千里乌云散尽、天光大开"}, "race": "翼民（及部分自由法师、信使）", "base": {"880": 1100, "1497": 1000, "1800": 450}, "pre": false, "id": "sylphid", "keys": ["风灵", "希尔菲德", "风灵"], "old": false}, {"name": "铁角灵·巴尔古夫", "form": "体长超六米的巨型公牛，全身铁灰色皮肤无毛。双角为纯黑铁螺旋尖锥，永远在缓慢生长，每百年降临期间由萨满用祭祀锤敲断一次——断角碎屑制成牛族战士护身符。四蹄踏地留焦黑蹄印，周围三寸植物瞬间枯萎", "totem": true, "id": "balguf", "keys": ["铁角灵", "巴尔古夫"], "old": false}, {"name": "巨狼灵·加尔姆", "form": "比战马略大的灰白巨狼，右眼燃烧蓝色冷焰，左眼为正常狼瞳。背部沿着脊柱排列数道渗血的旧伤疤，边缘毛发焦黑，永不愈合。从不静止——即使站立不动，尾巴、耳朵和颈部肌肉也在持续微动", "totem": true, "id": "garm", "keys": ["巨狼灵", "加尔姆"], "old": false}, {"name": "泥牙灵·格罗什", "form": "体型肥硕的巨型野猪，体长超四米，獠牙为泥浆和碎石混合物而非骨质。体表覆盖半干涸灰黑色泥浆而非猪鬃，泥浆中有植物根系缓慢蠕动——这些根系是猪族河谷中所有农作物的微缩版本。愤怒时根系集体暴长，平静时只探出细须触碰周围生命体", "totem": true, "id": "grosh", "keys": ["泥牙灵", "格罗什"], "old": false}, {"name": "巨熊灵·乌尔萨", "form": "可直立行走的棕熊，身高超五米。无武器化特征——前肢为普通熊掌，皮毛厚实柔软，耳圆如熊崽。唯一异常：双眼完全乳白色无瞳孔。被其直视时目标感到被从头到脚看透", "totem": true, "id": "ursa", "keys": ["巨熊灵", "乌尔萨"], "old": false}, {"name": "暗鳞灵·希索拉", "form": "体长超十五米的黑色巨蛇，鳞片暗紫色，每片鳞缘泛微弱幽绿菌丝状光芒。无眼——眼窝覆盖完整鳞片。通过犁鼻器感知，范围远超普通蛇类——可“嗅到”目标的意图、恐惧和谎言。降临期间信子从不收回，始终在空中缓慢摆动", "totem": true, "id": "hissora-dark", "keys": ["暗鳞灵"], "old": false}, {"name": "裂风灵·瑟尔温", "form": "翼展超三十米的巨型猛禽，羽色不定——阴天暗灰、晴日云白、暴风雨中蓝白。永远不落地——即使在降临期间只栖息于最高处石柱顶端，爪子不触地。鹰族萨满解释为：一旦触地会被大地的重量困住", "totem": true, "id": "selwyn", "keys": ["裂风灵", "瑟尔温"], "old": false}], flags=[{"id": "albion", "name": "阿尔比恩", "kind": 1, "alias": ["阿尔比昂"]}, {"id": "empire", "name": "奥尔德南", "kind": 1, "alias": []}, {"id": "kallantia", "name": "卡兰蒂亚", "kind": 1, "alias": ["合众城邦"]}, {"id": "aether", "name": "艾瑟尔", "kind": 1, "alias": []}, {"id": "silvantir", "name": "希尔凡蒂尔", "kind": 1, "alias": []}, {"id": "niflheim", "name": "尼弗海姆", "kind": 1, "alias": []}, {"id": "nereitin", "name": "涅瑞廷", "kind": 1, "alias": []}, {"id": "urgat", "name": "乌尔加特", "kind": 1, "alias": []}, {"id": "dornheim", "name": "多尔海姆", "kind": 1, "alias": []}, {"id": "morgana", "name": "莫尔加纳", "kind": 1, "alias": []}, {"id": "ulkan", "name": "乌尔坎", "kind": 1, "alias": ["羽蛇联合王国", "蜥蜴种帝国"]}, {"id": "world", "name": "世界总旗", "kind": 1, "alias": ["全境", "世界舆图"]}, {"id": "guild", "name": "冒险者公会", "kind": 2, "alias": []}, {"id": "church", "name": "圣光神教会", "kind": 2, "alias": []}, {"id": "clocktower", "name": "时钟塔", "kind": 2, "alias": []}, {"id": "machine", "name": "机械教团", "kind": 2, "alias": []}, {"id": "witches", "name": "魔女会", "kind": 2, "alias": []}, {"id": "trade", "name": "跨国商会", "kind": 2, "alias": []}, {"id": "temple", "name": "城邦诸神殿", "kind": 2, "alias": []}, {"id": "end", "name": "旧日终焉", "kind": 2, "alias": []}, {"id": "war", "name": "帝国军神殿", "kind": 2, "alias": []}], V=window.ISERIA_VISUALS;
const norm=s=>String(s||'').replace(/[\s·【】]/g,'');
const src=id=>'assets/gods/'+id+'.webp?v=31';
const flag=id=>'assets/banners/'+id+'.webp';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const meta=g=>({id:g.id,name:g.name,portrait:src(g.id),crest:g.old?'assets/codex/svg/faith/'+g.id+'.svg':'assets/codex/svg/nav/07-sun.svg'});
function gallery(s){
 const t=norm(s);
 if(String(s).includes('/'))return [...new Map(String(s).split('/').flatMap(gallery).map(g=>[g.id,g])).values()];
 const exact=gods.find(g=>norm(g.name)===t||g.id===s||g.keys.includes(t));if(exact)return [meta(exact)];
 if(t==='星晷奥术界碑契约齿轮先知')return gods.filter(g=>['astrea','vespera','termilion','mercher'].includes(g.id)).map(meta);
 return gods.filter(g=>g.id===s||g.keys.some(k=>t.includes(norm(k)))||(g.totem&&t.includes('图腾诸神')||['hissora','klossok'].includes(g.id)&&t.includes('乌尔坎古神'))).map(meta)
}
function faith(s){
 const t=norm(s); if(!t||/^(无|暂无|未信|无神|无信仰)$/.test(t))return null;
 const f=gods.find(g=>s===g.id||t===norm(g.name)||g.keys.some(k=>norm(k)===t));
 if(f)return meta(f);
 const hits=gallery(s);return hits.length===1?hits[0]:null
}
const org=s=>flags.find(f=>f.kind===2&&(f.id===s||String(s).includes(f.name)));
const region=s=>flags.find(f=>f.kind===1&&(f.id===s||String(s).includes(f.name)||f.alias?.some(a=>String(s).includes(a))));
const previous={...V};
V.resolveFaith=faith;V.resolveFaithGallery=gallery;V.resolveGodImage=s=>faith(s)?.portrait||'';
V.resolveRegionFlag=s=>region(s)?flag(region(s).id):previous.resolveRegionFlag(s);
for(const key of ['resolveBadge','resolveCrest'])V[key]=s=>{
 const f=org(s)||region(s);return f?flag(f.id):previous[key](s)
};
V.resolveCodexVisual=(cat,name)=>{
 const x=previous.resolveCodexVisual(cat,name);
 if(cat==='神明'){
 const list=gallery(name);return {...x,gallery:list,avatar:list[0]?.portrait||'',badge:list[0]?.crest||''}
 }
 if(cat==='组织'||cat==='势力'){const f=org(name)||region(name);if(f)return {...x,badge:flag(f.id)}}
 return x
};
function people(v){
 const out=new Map();
 for(const [group,box] of [['同伴',v.同伴],['主要NPC',v.主要NPC],['家族',v.家族?.成员]]){
 for(const [key,p] of Object.entries(box||{})){
 if(!p||typeof p!=='object')continue;
 const id=window.ST.people?.id(p)||group+'/'+key;
 if(!out.has(id))out.set(id,{n:p.姓名||p.名字||key,lines:[]});
 out.get(id).lines.push([group,p.关系||p.关系分类,p.身份,p.存亡,p.好感度!=null?'好感 '+p.好感度:''].filter(Boolean).join(' · '))
 }}
 return [...out.values()]
}
const text=x=>x==null?'':typeof x==='object'?JSON.stringify(x):String(x);
function snapshot(chat){
 const v=chat?.variables||{},w=v.世界||{}, state=v.$flags?.世界状态||{},alt=w.前传开启||v.前传DLC||w.终焉纪元IF线||v.终焉纪元IF线;
 const sites=alt?[]:[...new Set([...Object.keys(state.势力控制||{}),...Object.keys(state.据点存续||{})])].map(n=>[n,window.ST.siteStatus(v,n)]).filter(x=>x[1]);
 const logs=Array.isArray(chat?.ledgers?.world)?chat.ledgers.world:[];
 return {w,sites,people:people(v),logs,alt,faith:v.主角?.基础信息?.信仰,pool:v.主角?.基础状态?.信仰之池}
}

function level(g,v){
 if(g.totem)return ['弱神 · 氏族图腾',g.form];
 const w=v?.世界||{},year=+(String(w.日期||'').match(/\d{3,4}/)||[1497])[0];
 const pre=w.前传开启||v?.前传DLC,end=w.终焉纪元IF线||v?.终焉纪元IF线;
 if(!v||g.pre&&(!pre||end))return [g.pre?'前传典籍':'常神图例',g.form];
 const raw=w.神明池?.[g.name],has=(typeof raw==='number'||typeof raw==='string'&&!!raw.trim())&&Number.isFinite(+raw);
 const n=has?+raw:g.base[year<1100?880:year>=1700?1800:1497],tier=n>=3000?'强神':n>=500?'常神':'弱神';
 return [tier+' · '+n+(has?' 存档':' 纪元基准'),g.forms[tier]]
}
function history(chat){
 const rows=[];let prev;
 for(const m of chat?.messages||[]){
 const v=m.variablesAfter;
 if(!v || (window.Expedition && window.Expedition.era(v)!==window.Expedition.era(chat.variables))){prev=null;continue}
 const d=[v.世界?.日期,v.世界?.当前地点||v.世界?.当前位置].filter(Boolean).join(' · ');
 if(prev){
 const oldPool=prev.主角?.基础状态?.信仰之池?.当前,nowPool=v.主角?.基础状态?.信仰之池?.当前;
 if(oldPool!=null&&nowPool!=null&&oldPool!==nowPool)rows.push([d,'角色','信仰之池',oldPool+' → '+nowPool]);
 const oldPeople=new Map();
 for(const sub of [prev.同伴,prev.主要NPC,prev.家族?.成员])for(const p of Object.values(sub||{}))if(p?.人物ID)oldPeople.set(p.人物ID,p);
 const done=new Set();
 for(const sub of [v.同伴,v.主要NPC,v.家族?.成员])for(const [n,p] of Object.entries(sub||{})){
 const o=oldPeople.get(p?.人物ID);if(!o||done.has(p.人物ID))continue;
 for(const field of ['关系','好感度','存亡'])if(o[field]!=null&&p[field]!=null&&o[field]!==p[field])rows.push([d,p.姓名||n,field,o[field]+' → '+p[field]]);
 done.add(p.人物ID)
 }

 const a=prev.$flags?.世界状态||{},b=v.$flags?.世界状态||{};
 for(const key of ['势力控制','据点存续'])for(const [name,to] of Object.entries(b[key]||{})){
 const from=a[key]?.[name];if(to!==from&&window.ST.siteStatus(v,name))rows.push([d,name,key,(from??'未记载')+' → '+to])
 }
 for(const g of gods){
 if(g.pre&&(!(v.世界?.前传开启||v.前传DLC)||v.终焉纪元IF线||v.世界?.终焉纪元IF线))continue;const get=x=>x.世界?.神明池?.[g.name];
 if(get(v)!=null&&get(v)!==get(prev))rows.push([d,g.name,'神明池',(get(prev)??'未记载')+' → '+get(v)])
 }
 }
 prev=v
 }
 return rows.reverse()
}
const card=(a,b)=>'<div class="card" style="overflow-wrap:anywhere;margin-bottom:8px"><strong>'+esc(a)+'</strong><div>'+esc(b)+'</div></div>';
function mount(host,go){
 const root=host.querySelector('#ij');if(!root)return;
 let current=0;
 root.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:5px">'+['神殿','旗章','据点','旅途','人脉','变迁','资源检查','神迹与外交','路线','行旅核查','边境推演'].map((s,i)=>'<button type="button" class="btn btn-sm" data-ij="'+i+'">'+s+'</button>').join('')+'</div><p><input aria-label="筛选手卷" type="search" placeholder="输入名字、地点或回合" style="width:100%;padding:9px"></p><div id="ij-list"></div>';
 const q=root.querySelector('input'),box=root.querySelector('#ij-list');
 function draw(){
 const chat=window.ST.store.activeChat(),v=chat?.variables,x=snapshot(chat),w=x.w;
 const hits=(...a)=>a.join(' ').toLowerCase().includes(q.value.trim().toLowerCase());
 const grid=s=>s?'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px">'+s+'</div>':'';
 let s='';
 if(current===0){
 s=grid(gods.filter(g=>hits(g.name,g.id,g.race)).map(g=>{
 const [rank,desc]=level(g,v);
 return '<details class="card"><summary style="cursor:pointer"><img loading="lazy" style="width:100%;aspect-ratio:4/5;object-fit:contain" alt="'+esc(g.name)+'" src="'+src(g.id)+'"><br>'+esc(g.name)+'<br>'+esc(rank)+'</summary>'+esc(desc)+'<hr>'+esc(g.totem?'氏族图腾':g.race+' · 插画按常神绘制')+'</details>'
 }).join(''));
 if(!q.value&&x.faith)s=card('所奉 · '+x.faith,x.pool?'个人信仰之池 '+x.pool.当前+' / '+x.pool.最大:'未记录个人池')+s
 }
 if(current===1)s=grid(flags.filter(f=>hits(f.name,f.id)).map(f=>'<div class="card"><img src="'+flag(f.id)+'" style="width:100%" alt="'+esc(f.name)+'">'+esc(f.name)+(f.kind===1?' <button class="btn btn-sm" type="button" data-jump="'+f.id+'">地图</button>':'')+'</div>').join(''));
 if(current===2)s=x.sites.filter(a=>hits(...a)).map(([n,status])=>card(n,status)).join('')+(x.alt?'该纪元不显示正传控制数据。':'');
 if(current===3){
 const logs=[...x.logs].reverse().map(l=>['第 '+l.turn+' 回合 · '+text(l.date),text(l.loc)+' '+(Array.isArray(l.changes)?l.changes.map(c=>c.field+' '+text(c.from)+' → '+text(c.to)).join(' / '):'')]);
 s=[[w.日期,[w.时间,w.天气,w.当前位置,w.当前地点].filter(Boolean).join(' · ')],...logs].filter(a=>a.some(Boolean)&&hits(...a)).map(a=>card(...a)).join('')
 }
 if(current===4)s=x.people.filter(p=>hits(p.n,...p.lines)).map(p=>card('主角 → '+p.n,p.lines.join(' / '))).join('');
 if(current===5)s=history(chat).filter(a=>hits(...a)).map(a=>card(a[0]+' · '+a[1],a[2]+' '+a[3])).join('');
 if(current===7){
 const news=Object.entries(w.世界见闻?.动态新闻||{});
 const group=(name,re)=>{
 const items=news.map(([n,o])=>[n,typeof o==='string'?o:text(o?.内容)]).filter(a=>a.some(t=>re.test(t))&&hits(...a));
 return items.length?'<h3>'+name+'</h3>'+items.map(a=>card(...a)).join(''):''
 };
 s=group('神迹与信仰传闻',/神迹|神罚|神谕|神降|信仰冲突|宗教战争|异端|神殿/) +group('战争与外交传闻',/结盟|外交|战争|和约|停战|宣战|同盟|围城|易手|条约|使节/);
 if(s)s='<p>按新闻关键词归类，仅供查阅，不代表已结算。</p>'+s
 }
 if(current===8){
 const map=window.ISERIA_MAP||{}, here=[w.当前位置,w.当前地点,w.地图?.当前区域].filter(Boolean).join(' ');
 const routes=Object.entries(w.地图?.路线||{}).filter(a=>hits(...a)).map(([n,o])=>card(n,text(o))).join('');
 const known=Object.keys(map.INDEX||{}).filter(n=>here.includes(n)).sort((a,b)=>b.length-a.length)[0];
 const rid=map.INDEX?.[known]?.region||region(here)?.id;
 const related=(map.REGIONS?.[rid]?.routes||[]).filter(r=>Array.isArray(r)&&(!known||r.slice(0,2).includes(known))&&hits(...r)).map(r=>card(r[0]+' ↔ '+r[1],r[2])).join('');
 s=(routes?'<h3>存档路线</h3>'+routes:'')+(!x.alt&&related?'<h3>地图参考路线</h3>'+related:'');
 if(rid&&map.REGIONS[rid])s='<button type="button" class="btn btn-sm" data-jump="'+esc(rid)+'">当地地图</button>'+s
 }
 if(current===10){
 box.innerHTML='<p>教学沙盘 · 虚构事件与数值，不读取或修改当前世界。拖动时间可回看。</p>'+
 ['人物关系','外交','战争'].map((name,i)=>'<label><input type="checkbox" checked data-sim="'+i+'"> '+name+'　</label>').join('')+
 '<p><input type="range" min="1" max="25" value="18" aria-label="预演日" style="width:100%"></p><section></section>';
 const slider=box.querySelector('[type=range]'),checks=[...box.querySelectorAll('[data-sim]')];
 function preview(){
 const day=Number(slider.value);
 const [relations,diplomacy,war]=checks.map(el=>el.checked);
 const data=window.WorldPreview.replay(window.WorldPreview.example(day),{relations,diplomacy,war});
 box.querySelector('section').innerHTML='<h3>第 '+day+' 日 · '+data.wars.length+' 条活跃战线</h3>'+
 (data.log.filter(e=>hits(e.reason,e.day)).map(e=>card('第 '+e.day+' 日',e.reason)).join('')||'当前没有匹配事件');
 }
 checks.concat(slider).forEach(el=>el.oninput=preview);
 preview();return;
 }
 if(current===9){
 const audit=window.Expedition.inspect(chat);
 const battle=window.Expedition.encounter(chat?.messages?.at(-1));
 const rows=(title,list)=>list.length?'<h3>'+title+'</h3>'+list.map(a=>card(...a)).join(''):'';
 s='<p>只读 · '+esc(audit.timeline)+' · 本次查阅不会推进日期或修改存档。</p>'+
 '<a class="btn btn-sm" href="impact.html" target="_blank" rel="noopener">试演教堂遭遇 · 独立演示</a>'+
 card('最近一楼',battle?'战斗触发 · '+(battle.enemies.join('、')||'旧式面板'):'无待处理的战斗指令')+
 rows('待核对',audit.warnings.filter(n=>hits(n)).map(n=>[n,'未自动修正']))+
 rows('人物索引',audit.roster.filter(a=>hits(a.name,a.id,...a.sources)).map(a=>[a.name+' · '+(a.id||'临时'),a.sources.join(' / ')]))+
 rows('实际控制',audit.sites.filter(a=>hits(a.site,a.owner,a.id)).map(a=>[a.site,a.owner+' · '+(a.id||'势力未确认')]))+
 rows('有据可查的变化',audit.events.filter(e=>hits(e.subject,e.type,e.source)).map(e=>[e.subject+' · '+e.type,e.before+' → '+e.after+' · '+e.source]));
 }
 if(current===6){
 const paths=[...gods.map(g=>src(g.id)),...flags.map(f=>flag(f.id))].filter(p=>hits(p));
 box.innerHTML='<p>58e0ee6 · 图鉴扩展 2　<button type="button" class="btn btn-sm">重新检查</button></p><div>正在检查…</div>';
 box.querySelector('button').onclick=draw;const result=box.querySelector('div');
 Promise.all(paths.map(async p=>{const im=new Image();im.src=p;try{await im.decode();return ''}catch{return p}})).then(r=>{result.innerHTML=card('已载入 '+r.filter(x=>!x).length+' / '+r.length,r.filter(Boolean).join(' · ')||'没有加载失败的文件')});return
 }
 box.innerHTML=s||'没有匹配的记录。';
 box.querySelectorAll('[data-jump]').forEach(el=>el.onclick=()=>go(el.dataset.jump))
 }
 root.querySelectorAll('[data-ij]').forEach(el=>el.onclick=()=>{current=+el.dataset.ij;q.value='';root.querySelectorAll('[data-ij]').forEach(a=>a.classList.toggle('btn-wax',el===a));draw()});
 q.oninput=draw;root.querySelector('[data-ij]').click()
}
document.addEventListener('error',e=>{
 const el=e.target;if(el.tagName!=='IMG'||el.dataset.recovered)return;
 const path=el.getAttribute('src')||'';
 const f=flags.find(x=>flag(x.id)===path);
 if(f){el.dataset.recovered='1';el.src='assets/codex/svg/regions/'+f.id+'.svg'}
 else if(path.startsWith('assets/gods/')){el.dataset.recovered='1';el.title='神像暂不可用 '+path;el.src='assets/codex/svg/nav/07-sun.svg'}
},true);
window.IseriaJournal={mount,level,history,snapshot,gods,flags};
})();
