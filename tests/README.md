# 伊瑟利亚 Web 回归测试

从 iseria-web 根目录运行。使用 Node.js、Playwright Core 和 Chromium。本轮验证环境使用 Node.js 24 和 playwright-core 1.62.1。请将浏览器路径指向已安装的可执行文件。

```sh
npm install --no-save --package-lock=false playwright-core@1.62.1
export BROWSER_PATH=/usr/bin/chromium
node tests/adventure.cjs
node tests/web-interactions.cjs
node tests/contract.cjs
node tests/creation-hall.cjs
node tests/model-protocols.cjs
node tests/link.cjs
node tests/mobile-layout.cjs
node tests/level-points.cjs
node tests/long-journey.cjs
```

当前网页从 `adventure/index.html` 启动。浏览器回归通过隔离的 Playwright 页面加载本地源码，模型请求使用模拟响应。具体范围和结果见 [Web 交互与存档审查](WEB-AUDIT.md)。

主流程测试 `tests/adventure.cjs` 在 1280 和 390 像素宽度下加载当前的 VELLUM 网页。按当前世界书数据校验载入条数，逐一检查 9 个开局和 23 章主线，在网页操作存档和装备。战报、账本及家族经济通过真实结算器验证。旧界面专有的交互脚本保留在 Git 历史中，可用 `git show 1ce7e0d:tests/adventure.cjs` 查看。

在仓库根目录用 PowerShell 跑全部 CJS 回归。将 BROWSER_PATH 改为本机实际浏览器路径。

```powershell
$env:BROWSER_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe"
$demo = Join-Path ([System.IO.Path]::GetTempPath()) ("iseria-" + [guid]::NewGuid() + ".html")
node tools/pack-battle-demo.cjs $demo
if ($LASTEXITCODE) { throw "独立战斗页打包失败" }
try {
  $failed = @()
  foreach ($test in Get-ChildItem tests -File -Filter *.cjs) {
    $options = @()
    if ($test.BaseName -match '^battle-(audio|drills|music|offline|status)$') { $options += $demo }
    node $test.FullName @options
    if ($LASTEXITCODE) { $failed += $test.Name }
  }
  if ($failed.Count) { throw ($failed -join ', ') }
} finally {
  Remove-Item -LiteralPath $demo
}
```

长期测试调用正式回合结算器，生成 1000 个回合、2000 个楼层和 50 次重放。序列化再读回，核验各历史用户楼层的流水、身份、物品及货币。只衡量合成数据的逻辑和大小，不衡量真实网络、完整长篇正文和 IndexedDB 千次落盘延迟。

原卡比对需要另有 iseria-card 仓库及 Python 的 Pillow、PyYAML。

```sh
python tests/card-audit.py ../iseria-card
```

本轮使用正式卡 de9e3f3。对照表见 card-audit.md。正文核验不覆盖世界书所有触发和优先级。对照表完整性检查只核实名称覆盖。工具模式需要所选模型及端点支持对应协议的工具调用。
