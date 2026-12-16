# 伊瑟利亚 Web 回归测试

从 iseria-web 根目录运行。使用 Node.js、Playwright Core 和 Chromium。本轮验证环境使用 Node.js 24 和 playwright-core 1.62.1。请将浏览器路径指向已安装的可执行文件。

```sh
npm install --no-save --package-lock=false playwright-core@1.62.1
BROWSER_PATH=/usr/bin/chromium node tests/adventure.cjs
node tests/long-journey.cjs
```

浏览器按桌面 1280 和移动 390 两个宽度运行，每端 259 项。拦截外部请求，使用模拟的模型、云端与联机响应。使用独立浏览器上下文，不操作玩家真实存档。任何失败均返回非零状态。覆盖角色、开局、装备、技能、战报、模拟演武、英灵、职业、家族、工坊、预设、工具调用、地图、账本、回档及备份。

长期测试调用正式回合结算器，生成 1000 个回合、2000 个楼层和 50 次重放。序列化再读回，核验各历史用户楼层的流水、身份、物品及货币。只衡量合成数据的逻辑和大小，不衡量真实网络、完整长篇正文和 IndexedDB 千次落盘延迟。

原卡比对需要另有 iseria-card 仓库及 Python 的 Pillow、PyYAML。

```sh
python tests/card-audit.py ../iseria-card
```

本轮使用正式卡 de9e3f3。对照表见 card-audit.md。正文核验不覆盖世界书所有触发和优先级。对照表完整性检查只核实名称覆盖。工具模式需接口支持 OpenAI 兼容的 tool_calls。
