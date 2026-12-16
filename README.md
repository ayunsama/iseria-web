# 伊瑟利亚大陆 · 星辉魔典（Iseria Web）

> **无需安装酒馆客户端，打开浏览器即可游玩的纯前端西幻重规则 AI-RPG 冒险 Web 端。**

- **在线游玩直链**：[https://ayunsama.github.io/iseria-web/](https://ayunsama.github.io/iseria-web/)
- **GitHub 仓库**：[https://github.com/ayunsama/iseria-web](https://github.com/ayunsama/iseria-web)
- **关联主卡仓库**：[ayunsama/iseria-card](https://github.com/ayunsama/iseria-card)

---

## 一、项目简介

**伊瑟利亚 Web** 是将《伊瑟利亚大陆 3.9》重规则角色卡、世界书（369+ 条目语义图谱）、预设 5.1 与前端交互系统完整移植到浏览器独立运行的前端项目。所有核心逻辑运行在浏览器本地（零必须后端），直接对接 OpenAI 兼容 / Claude / Gemini 等 LLM 接口即可开展多周目西幻冒险。

### 核心特性
1. **双主题西幻视觉重构（最新 `fa2c087`）**：支持**黑曜石金（Obsidian Gold）**与**经典羊皮纸（Parchment）**主题，全矢量 SVG 雪碧图，零第三方重型前端框架依赖。
2. **完整酒馆级规则与变量引擎（`js/sillytavern/`）**：
   - 内置世界书关键词与 EJS 条件激活引擎（`lorebook-engine.js`）、提示词分层组装器（`prompt-assembler.js`）、流式响应与防截断解析（`stream-parser.js`）、确定性战斗/状态结算（`rules-engine.js`、`card-round.js`、`card-rules.js`）；
   - 支援 **预设 5.1 / 4.7** 切换与可选 **Tool Calling（函数调用）** 三轮工具交互（默认关闭，兼容无工具接口）。
3. **丰富子系统与离线资源库**：
   - **舆图与区域钻取**（`world-map.js`）：世界大地图 + 11 大势力区域微缩图 + 据点易主/毁灭状态同步；
   - **破损古卷演武台（`arena/`）**：独立 PVP/PVE 模拟演武与角色对战测试；
   - **本地工坊与账本快照**：支持导入本地 `manifest.json` 扩展包（物品/英灵/开局/DLC）、IndexedDB 多旅途账本增量存档与备份回档；
   - **多人联机与云端同步**（`multiplayer.js`、`cloud-sync.js`）：支持房间轮询同步与可选云端存档（WorkBuddy Cloud SDK）。

---

## 二、近期推送演进记录

| 提交 | 版本 / 主题 | 主要变更 |
| :--- | :--- | :--- |
| `fa2c087` | **UI 双主题重构** | 重构 `style.css` / `refine.css`、`index.html` 与 `arena.js`，落地西幻黑曜石金与羊皮纸双主题体系 |
| `f2982b4` | **R4.3 稳定性补丁** | 修复旅途并发写入互斥、设置合并顺序、备份结构校验、模型中止/超时控制与联机版本同步竞态（详见 [R4.3-交接说明.md](./R4.3-交接说明.md)） |
| `1eb7306` | **R4.2 补丁** | 补强 `card-rules.js`、`people.js`、`rules-engine.js` 与 `prompt-assembler.js` 规则边缘行为 |
| `d70c6ff` | **R4.1 完整源码基线** | 上线完整 `adventure/` 源码、`arena/` 演武台、78 张场景/16 柱英灵/16 位神明资源及 `tests/` 回归套件 |

---

## 三、本地运行与开发

本仓库纯静态运行，不依赖任何后端或打包工具链：

```bash
# 1. 克隆仓库
git clone https://github.com/ayunsama/iseria-web.git
cd iseria-web

# 2. 启动本地静态服务（必须通过 HTTP 服务访问以支持同源 iframe 与本地 JSON 加载）
python -m http.server 8000 --directory adventure
```

启动后在浏览器访问 `http://localhost:8000/` 即可开始游玩（部署到 GitHub Pages 时，由 `gh-pages` 分支托管 `adventure/` 目录）。

---

## 四、自动化回归测试

详见 [tests/README.md](./tests/README.md)。项目内置 Chromium 端到端回归（桌面 1280px + 移动 390px 各 259 项）及 1000 回合长期规则压力测试：

```bash
npm install --no-save --package-lock=false playwright-core@1.62.1
BROWSER_PATH=/path/to/chromium node tests/adventure.cjs
node tests/long-journey.cjs
```

---

## 五、源码与架构导览

关于 `adventure/` 下各个子系统、31 个 `sillytavern/` 核心引擎模块、静态数据表及测试体系的详细拆解，请阅读：

- 👉 **[源码架构说明](./docs/源码架构说明.md)**
- 各版本交付与校验记录：[R4.1-交接说明.md](./R4.1-交接说明.md) ｜ [R4.2-交接说明.md](./R4.2-交接说明.md) ｜ [R4.3-交接说明.md](./R4.3-交接说明.md)
