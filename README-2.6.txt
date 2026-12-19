覆盖 V2.2-preview 或 V2.5 工程根目录，先备份，强制刷新。旧 battle-round.bundle.js 和 battle-round.css 不再加载。impact.html 独立打开仍为演示，正文遇敌自动载入存档。
主角.资产与能力.角色技能 示例
{"霜刃回响":{"类型":"战技","消耗SP":3,"effects":[{"type":"damage","value":20},{"type":"lifesteal","value":20}]}}
主动 damage 单敌固定伤害、heal 自身回复、lifesteal 本次实际伤害百分比。单项费用使用消耗SP、消耗MP或消耗信仰。被动类型写被动，支持 reflect、dmg_reduce、self_regen。未支持效果禁止释放。
本次仅支持1–2名敌人及首位存活同伴。武器、同伴行动模板仍沿用演示。点击返回正文写回战果。离线测试，未验证真实模型。
