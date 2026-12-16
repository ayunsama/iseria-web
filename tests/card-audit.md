# 3.9 正式卡对照

基线为 iseria-card de9e3f3。映射按成品 PNG 中的顺序生成。列出 Web 对应入口与差异，未逐项证明与酒馆执行结果等价。文件位于 adventure/js 或其 sillytavern 子目录。

## 正则

| 序号 | 原卡名称 | Web 实现及边界 |
|---|---|---|
| 1 | 思维链内标签防误触 | stream-parser.js、card-round.js / 思考块与动作宏隔离 |
| 2 | 清理AI误输出HTML注释 | stream-parser.js / 丢弃标准 HTML 注释，畸形注释待比对 |
| 3 | 状态栏占位去重 | variables.js / Web 隐藏占位，由独立状态栏显示 |
| 4 | 对话气泡渲染（统一格式） | app.js / 已知角色头像气泡，部分花括号语法待对齐 |
| 5 | 正文与面板共用卷轴 | tavern-ui.js / 共用正文区域 |
| 6 | 正文内嵌角色与战斗 | variables.js、panels.js / 正文内多目标面板 |
| 7 | 正文内独立面板分段 | variables.js / 分段保留，HTML 围栏无独立运行环境 |
| 8 | 清理空正文续段 | card-round.js / 续段转正文，空段不作剧情 |
| 9 | 变量折叠 | variables.js / 解析补丁，变量弹窗单独查看 |
| 10 | 变量折叠·流式更新中 | stream-parser.js / 缓冲变量块，未移植原卡折叠动效 |
| 11 | 心里话 | app.js / pp 心声 |
| 12 | 格式动态剧情 | panels.js / 纪元轨迹文字卡 |
| 13 | 觉醒卡渲染（奥义/权能） | panels.js / 奥义与权能卡，觉醒数值另由规则负责 |
| 14 | 生产结算前端 | panels.js / 生产面板，配方规则待补 |
| 15 | 正文元素渲染（章节头+场景卡） | app.js、panels.js / 章节头与场景文字 |
| 16 | 正文美化·统一（含页签导航） | tavern-ui.js / 正文卷轴，酒馆页签未完全复刻 |
| 17 | 地点卡片渲染 | panels.js / 地点文字卡 |
| 18 | 对AI隐藏UI占位（状态栏/首页） | journey.js / 发送历史去占位符 |
| 19 | 状态栏 | app.js / 角色状态侧栏 |
| 20 | 战斗结算面板 | panels.js、app.js / 正文及战斗页联动 |
| 21 | 数据格式渲染 | panels.js / 游戏数据卡 |
| 22 | NPC/敌人面板 | panels.js / 人物、敌人及同伴面板 |
| 23 | 只发送最近3楼的变量 | journey.js / 发送历史只保留最近三楼变量块 |
| 24 | 英灵与魔王对话框·统一 | app.js / 已知英灵和魔王气泡 |
| 25 | 死亡结算 | panels.js / 死亡与回溯卡，规则需另验 |
| 26 | 去档案 | variables.js、journey.js / 隐藏 Memory 块 |
| 27 | 初始变量移除 | variables.js、release.js / 开局数据独立读取 |
| 28 | 开局 | release.js / 首页为选择大厅 |
| 29 | 图床（无JS修复版） | app.js / 本地场景图，缺失时降级 |
| 30 | 国战渲染 | panels.js / 战争卡，完整国战规则尚缺 |
| 31 | 大招演出 | tavern-ui.js、app.js / 奥义演出 |
| 32 | 法则制定 | panels.js / 法则文字卡，尚无通用执行器 |

## 助手脚本

| 序号 | 原卡名称 | Web 实现及边界 |
|---|---|---|
| 1 | MUV | variables.js、turn.js / Web 变量补丁与事务，尚未覆盖全部 MVU 指令 |
| 2 | 变量结构脚本 | people.js、turn.js / 身份及核心结构检查，非完整原卡 schema |
| 3 | 战斗轮脚本 | card-round.js、actions.js / 骰池、回填、资源预检；独立行动轮及剧情 Boss AI 未完整接入 |
| 4 | 自动升级脚本 | rules-engine.js / 职业等级及成长 |
| 5 | 职业特性注入器 | card-rules.js / 初始化与文本注入，部分特性尚无确定性效果 |
| 6 | 变量注入脚本 | prompt-assembler.js / 变量宏与上下文 |
| 7 | 动态势力控制器 | region.js / 正传地区注入，跨纪元禁用，扩展地区待核 |
| 8 | 三合一悬浮窗 | journey.js、tavern-ui.js / 账本和体检，未复刻所有工具 |
| 9 | 交互地图 | app.js、region.js / 动态归属与旅行草稿，正式移动仍由叙事处理 |
| 10 | 紧张度 | card-rules.js / 新闻与紧张度 |
| 11 | 伊瑟利亚脚本更新器 | 未移植 / 使用本地静态资源和人工发布 |
| 12 | 世界状态 | card-rules.js / 新闻后果与世界状态 |
| 13 | 伊瑟利亚创意工坊 | workshop.js / 本地物品、DLC、英灵、自建开局。在线目录及其余类型待做 |
| 14 | 产业结算脚本 | rules-engine.js / 跨期产业收入与家族结算 |
| 15 | 叙事减负自动化脚本 | card-round.js / 核心宏和状态衰减，复杂叠加待测 |
| 16 | 工具调用增强 | story-tools.js、api-router.js / 三个可选工具，已测模拟接口，真实模型待验 |
