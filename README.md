<div align="center">

<a href="https://ayunsama.github.io/iseria-web/">
  <img src="./docs/showcase/hero-banner.jpg" alt="伊瑟利亚大陆 · 羊皮手卷 Web 端" width="100%" />
</a>

<br />

<p>
  <a href="https://ayunsama.github.io/iseria-web/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E6%B8%B8%E7%8E%A9-GitHub%20Pages-962920?style=for-the-badge" alt="在线游玩" /></a>
  <a href="https://github.com/ayunsama/iseria-card"><img src="https://img.shields.io/badge/%E5%85%B3%E8%81%94%E4%B8%BB%E5%8D%A1-iseria--card-8b6936?style=for-the-badge" alt="主卡仓库" /></a>
  <img src="https://img.shields.io/badge/%E4%B8%96%E7%95%8C%E4%B9%A6-370%20%E6%9D%A1%E7%9B%AE-5c4632?style=for-the-badge" alt="世界书条目" />
  <img src="https://img.shields.io/badge/%E6%9E%B6%E6%9E%84-%E7%BA%AF%E5%89%8D%E7%AB%AF%E5%85%8D%E5%90%8E%E7%AB%AF-3e3226?style=for-the-badge" alt="纯前端免后端" />
</p>

**无需安装酒馆客户端，打开浏览器配置模型接口，即刻翻开这卷西幻重规则 AI-RPG 手卷。**

[立即游玩](https://ayunsama.github.io/iseria-web/) · [美术画廊](#-美术与资产画廊) · [核心系统](#-核心系统特性) · [本地运行](#-本地运行) · [源码架构](./docs/源码架构说明.md) · [问题反馈](https://github.com/ayunsama/iseria-web/issues)

</div>

---

## 一、项目简介

**伊瑟利亚 Web（Chronicles of Iseria · Web Edition）** 是将《伊瑟利亚大陆 3.9》重规则角色卡、**370 条**世界书语义图谱、**预设 5.1** 与全套交互子系统完整移植到浏览器独立运行的纯前端项目。所有规则判定、世界书激活、变量追踪与存档账本均在本地浏览器运行，支持直连 **OpenAI 兼容 / Claude / Gemini** 等模型接口（含主副双接口与 Tool Calling 可选支持）。

> [!TIP]
> 直接访问在线版：[**https://ayunsama.github.io/iseria-web/**](https://ayunsama.github.io/iseria-web/)  
> 在线站点由 `gh-pages` 分支托管；如刚更新后仍看到旧界面，使用 `Ctrl + Shift + R` 强制刷新即可。

---

## 二、美术与资产画廊

### 钢笔水彩 · 万族众生相

统一 308px 钢笔水彩风格的角色与异种族肖像库，覆盖日常职业、贵族平民与 **27 张**新上线男女及中性异种族头像，并按角色档案、紧邻上文与台词线索自动推断匹配。

<p align="center">
  <img src="./docs/showcase/gallery-portraits.jpg" alt="钢笔水彩 万族众生相" width="100%" />
</p>

### 神明画卷 · 传奇战斗 · 双级舆图

重绘 30 柱神明立绘、121 张战斗立绘库（含三四代传奇觉醒分图、断钢艾莉卡与完整冰龙）以及 60 张手绘 WebP 二级城市建筑地图。

<p align="center">
  <img src="./docs/showcase/gallery-world.jpg" alt="神明画卷 传奇战斗 双级舆图" width="100%" />
</p>

<details>
<summary><b>展开查看离线美术与数据资产统计</b></summary>

<br />

| 资产分类 | 路径 | 数量 | 说明 |
| :--- | :--- | ---: | :--- |
| **角色与异种族肖像** | `adventure/assets/roles/` | 112 | 统一 `308×308` 钢笔水彩风格（含 27 张新上线异种族男女/中性头像） |
| **战斗立绘库** | `adventure/assets/battle/bestiary/` | 121 | 魔物、杂兵、传奇觉醒前后分图、断钢艾莉卡与完整冰龙 |
| **神明立绘** | `adventure/assets/gods/` | 30 | 全新重绘诸神立绘 |
| **手绘双级舆图** | `adventure/assets/maps/` | 72 | 12 张大陆/势力羊皮纸总图 + 60 张二级城市建筑手绘地图 |
| **沉浸场景与风物** | `adventure/assets/places/` · `scenes/` | 138 | 60 处沉浸阅读场景 + 78 张大陆风物插图 |
| **英灵 / 同伴 / NPC** | `heroes/` · `companions/` · `npc/` | 42 | 21 张英灵与觉醒图 + 10 张同伴 + 11 张主要 NPC |
| **势力旗帜与灾兽** | `banners/` · `beasts/` | 40 | 21 面国家/组织旗帜 + 19 张灾兽与迷宫层主原典图 |
| **Codex 纹章图录** | `adventure/assets/codex/` | 598 | 矢量图标、装备道具、品质边框、种族立绘与栖息地绘卷 |
| **世界书条目** | `adventure/data/card39.json` | 370 | 完整内置，支持关键词、EJS 条件与递归控制 |

</details>

---

## 三、核心系统特性

| 模块 | 能力亮点 |
| :--- | :--- |
| **羊皮手卷 UI & 创角工作台** | 明亮羊皮纸对开手卷阅读体验，组件化三栏创角大厅支持职业/加护检索卡片、起源与装备预算联动、独立开档与浏览器本机存档。 |
| **酒馆级规则与提示词引擎** | `js/sillytavern/` 内置世界书 EJS 激活引擎、分层提示词组装器、流式解析防截断、确定性战斗与状态结算、结构化 `.紧张度` 对象与主副双 API 路由。 |
| **双级手绘舆图 & NPC 联动** | 覆盖 125 座城市与 826 处地标的 `[二级地点触发器]`；60 张二级手绘建筑图支持可点击引脚、分队同伴位置追踪与建筑级 NPC 档案展示。 |
| **正文战斗 · 觉醒 · 特效工坊** | 支持 2.4.1 正文战场、首领破韧转阶段、装备/同伴轮换与 JSON 自定义技能；独立附带 `Iseria-Starfall.html` 与 `Iseria-VFX.html` 特效实验场。 |
| **智能头像路由与沉浸阅读** | `js/reader.js` 结合角色档案、紧邻上文与强职业线索自动分配 112 张钢笔水彩头像（无专属时平滑回退 Codex 立绘），提供沉浸/手卷/专注三档阅读模式。 |
| **英灵殿 · 导演室 · 状态栏** | 原版英灵殿弹窗羁绊与共鸣叙事引擎；融合叙事导演推演与变量直改的双核导演室；完整右侧状态栏与 369+ 世界书条目检索浏览。 |
| **演武台 · 联机 · 云端同步** | 内置 `arena/` 模拟演武台、IndexedDB 多旅途账本回档、房间轮询多人联机与可选云端存档（WorkBuddy Cloud SDK）。 |

---

## 四、近期重要更新

| 提交 | 主题 | 主要内容 |
| :--- | :--- | :--- |
| `b8b006d` | **万族异种族头像** | 新增 27 张 `308×308` 统一钢笔水彩异种族头像（含男女/中性），补全血族、混血种、先民、黄金妖精、炎裔路由 |
| `1d4dd76` | **战斗立绘库** | 同步 121 张战斗立绘与图录，包含三四代传奇觉醒分图、断钢艾莉卡与完整冰龙 |
| `9997640` | **水彩角色肖像** | 53 张旧版 256px 肖像全面替换为统一 308px 钢笔水彩角色头像与回退池 |
| `662b57f` | **双级舆图与 NPC** | 60 张手绘二级建筑地图上线，打通分队同伴追踪、建筑级 NPC 档案与提示词注入 |
| `5feea23` | **全量世界书解锁** | 解锁 369+ 条世界书检索预览，统一 23 处地域词条 EJS 模板与 125 城触发器 |
| `34485ae` | **神明与战斗升级** | 更新 30 张神明立绘，接入低生命被动、伤害增幅、吸血及 Starfall 特效工坊 |
| `a5cac92` | **羊皮手卷重构** | 羊皮纸对开手卷、598 项 Codex 资产、双核叙事导演室、移除旧版领地规则壳 |

---

## 五、本地运行

本项目纯静态运行，无需任何后端或编译步骤：

```bash
# 1. 克隆仓库
git clone https://github.com/ayunsama/iseria-web.git
cd iseria-web

# 2. 启动本地静态 HTTP 服务（确保 iframe 与本地 JSON 正常加载）
python -m http.server 8000 --directory adventure
```

浏览器打开 `http://localhost:8000/` 即可体验。

---

## 六、目录与独立页面导览

```text
iseria-web/
├── adventure/              # 主游玩端（gh-pages 部署根目录）
│   ├── index.html          # 羊皮手卷主入口
│   ├── preview-panels.html # 检定 / 锻造 / 战争 / 命运骰面板预览页
│   ├── arena/              # 破损古卷演武台
│   ├── assets/             # 全套离线美术资产（1,000+ 文件）
│   ├── data/               # 3.9 角色卡、世界书、预设 5.1、开局与规则表
│   └── js/                 # 引擎（sillytavern/）、阅读器、状态栏、舆图与 UI 模块
├── docs/                   # 源码架构说明与仓库展示画廊
├── Iseria-Starfall.html    # 独立特效战斗实验页（千星坠落 / 月冕回溯）
├── Iseria-VFX.html         # 独立特效演示场
├── Iseria-Atoms.html       # 独立特效工坊与原子清单
└── tests/                  # Playwright 端到端回归与长程规则压力测试
```

---

## 七、自动化回归测试

详见 [tests/README.md](./tests/README.md)。内置桌面与移动端端到端回归及长程压力测试：

```bash
npm install --no-save --package-lock=false playwright-core@1.62.1
BROWSER_PATH=/path/to/chromium node tests/adventure.cjs
node tests/long-journey.cjs
```

---

## 八、相关链接与文档

- **源码架构拆解**：[docs/源码架构说明.md](./docs/源码架构说明.md)
- **战斗立绘与图录说明**：[adventure/assets/battle/bestiary/README.md](./adventure/assets/battle/bestiary/README.md) ｜ [LEGENDS.md](./adventure/assets/battle/bestiary/LEGENDS.md)
- **关联主卡仓库**：[ayunsama/iseria-card](https://github.com/ayunsama/iseria-card)
- **图床资源仓库**：[ayunsama/iseria-avatars](https://github.com/ayunsama/iseria-avatars)
- **历史交付说明**：[R4.1-交接说明.md](./R4.1-交接说明.md) ｜ [R4.2-交接说明.md](./R4.2-交接说明.md) ｜ [R4.3-交接说明.md](./R4.3-交接说明.md)
