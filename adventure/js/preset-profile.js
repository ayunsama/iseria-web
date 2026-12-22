/* 伊瑟利亚 Web 端叙事偏好与预设编译器（v5.5）。
   内置 data/preset-web.json 为 Web 专精版，全部静态规则编译为稳定前缀 webStory，
   最大化跨轮 Prompt Cache（KV 缓存）复用率；用户导入的外部自定义 ST 预设原样保留。 */
(function (ST) {
  "use strict";

  var BUILTIN_VERSION = "5.5";

  /* ---------- 单选组：每组只能选一个 ---------- */
  var SINGLES = [
    { key: "intimacy", label: "亲密尺度", desc: "仅适用于自愿互动的成年角色", items: [{"id":"cat-fade","name":"含蓄留白","chars":43,"on":true},{"id":"cat-warm","name":"温柔细腻","chars":61,"on":false},{"id":"cat-slow","name":"舒缓慢热","chars":59,"on":false},{"id":"cat-direct","name":"坦率热烈","chars":90,"on":false}] },
    {
      key: "tone", label: "叙事基调", desc: "决定整场冒险的情绪底色",
      items: [
        { id: "b9c5535c-7060-4a06-a42c-f91792d8d267", name: "王道向", chars: 111 },
        { id: "6ded7c43-2a5a-43bf-9687-192dbf45ff92", name: "轻小说", chars: 124 },
        { id: "9bbd88c3-c07a-4a1c-97c5-f0f65b4d8b4b", name: "无厘头", chars: 127 },
        { id: "09a7ed91-498c-47fa-b820-28424501b5fe", name: "黑深残", chars: 119 },
        { id: "cc84b7f6-347a-43ab-8de5-51eb2e77956a", name: "物哀向", chars: 109 }
      ]
    },
    {
      key: "style", label: "文风", desc: "句法与叙事语言的味道",
      items: [
        { id: "53d054cf-6383-433f-91ff-f097bd6ce0a8", name: "古典西幻", chars: 270 },
        { id: "1e0ac17f-d1c2-48ff-aed1-c85418d300bb", name: "江南", chars: 156 },
        { id: "6006c05e-ca79-433f-94ca-a80a2355aa8d", name: "轻小说", chars: 84 },
        { id: "f92de28a-5842-4160-81b7-b270f6e9144c", name: "网文", chars: 84 },
        { id: "fc57b355-b564-444f-8e34-e3a03d32b5e3", name: "私小说", chars: 80 },
        { id: "5c9a0b9a-b467-407d-8d50-f8619efd17dc", name: "川端康成", chars: 82 },
        { id: "b19368fc-0c24-4946-9db0-ebcfa3f7086f", name: "功能特化", chars: 191 }
      ]
    },
    {
      key: "view", label: "视角", desc: "谁在看这个故事",
      items: [
        { id: "5a71024b-9315-4f47-842a-00de20f4744d", name: "第三人称·叙述者", chars: 76 },
        { id: "45c00a70-91f5-4cf7-924f-1c21540ec0a8", name: "第三人称·受限", chars: 62 },
        { id: "c9a16e15-e848-441b-a7f0-d82521b681ce", name: "第二人称", chars: 68 },
        { id: "00981f7c-51b0-4666-9c97-cd395a60b842", name: "第一人称", chars: 57 },
        { id: "8686e401-91f0-4a10-b48e-a8cf61d2582a", name: "全相视角", chars: 89 }
      ]
    },
    {
      key: "mode", label: "扮演模式", desc: "模型替你写到什么程度",
      items: [
        { id: "668d23fe-225c-4dac-b594-120860e418d9", name: "转述", chars: 79 },
        { id: "86c9ddb9-4172-4b8e-bcee-d8e1d822999f", name: "扮演", chars: 77 },
        { id: "df94a1fa-aadd-41a2-989a-f32e3f981a47", name: "防抢话", chars: 75 },
        { id: "553725e9-6545-4748-8f86-d2b78b680ecd", name: "抢话", chars: 55 }
      ]
    },
    {
      key: "principle", label: "扮演原则", desc: "世界意识对待剧情的张力取向",
      items: [
        { id: "c4921486-db40-4901-b68f-472fa1e72ba9", name: "热血青少年", chars: 65 },
        { id: "c265dedd-a10b-4a56-9f03-447412373916", name: "感情沉浸师", chars: 51 },
        { id: "80af5cae-ea8f-4285-b218-5e28b796d8df", name: "混沌乐子人", chars: 58 },
        { id: "8c788ad7-bb39-458a-ac3d-a59ce75f5325", name: "忠实记录者", chars: 55 }
      ]
    },
    {
      key: "difficulty", label: "难度", desc: "世道有多难走（每个存档各自记录）",
      items: [
        { id: "93d59172-e541-4fdf-9175-7ec4f2a3cb8b", name: "命轨之坪 · 普通", chars: 132 },
        { id: "e03e86b2-7f2a-45e2-bda2-0458cec7e9a2", name: "旅人之风 · 简单", chars: 125 },
        { id: "cff0832f-0a07-45e8-bc78-85ea31edd29a", name: "黑之制裁 · 魂系", chars: 226 },
        { id: "65cf9879-cb34-4c3d-a201-c8783b50c881", name: "噩梦回廊 · 地狱", chars: 244 }
      ]
    }
  ];

  /* ---------- 开关组（Web 端精炼策展） ---------- */
  var TOGGLES = [
    { key: "cat", label: "小猫之神 · 主持规则", items: [{"id":"cat-host","name":"小猫之神 · 召唤术","chars":198,"on":true},{"id":"cat-freedom","name":"自由演绎 · 放开剧情尺度","chars":220,"on":true},{"id":"cat-cast","name":"活人感 · 配角与离场动向","chars":181,"on":true},{"id":"cat-turn","name":"回合衔接 · 落笔前校准","chars":127,"on":true}] },
    {
      key: "guard", label: "文风护栏与机制", items: [
        { id: "web-fuck-hlm", name: "抑古风 · 强西幻（fuck红楼梦）", chars: 727, on: true },
        { id: "web-human-style", name: "呼吸感与活人句法（长短句交错/去堆砌）", chars: 295, on: true },
        { id: "a0cca75f-a497-4811-9f2d-c589d7f820e8", name: "去 AI 腔与反套话（防八股）", chars: 213, on: true },
        { id: "web-hope-despair", name: "命运双骰（2d12 希望/绝望转折）", chars: 289, on: true },
        { id: "e8a669e1-5658-4b58-8994-5db35ebf8c08", name: "去 user 中心化（世界不围着你转）", chars: 78, on: true },
        { id: "793dc8be-adf0-4516-98dd-f98c17385699", name: "招式名徽章渲染（[武技/神术/魔法]）", chars: 218, on: true }
      ]
    },
    {
      key: "flavor", label: "叙事风味（可选）", items: [
        { id: "web-ensemble", name: "群像剧风格（突出同伴与配角高光）", chars: 68, on: false },
        { id: "b50f6970-77b7-46bc-bc9d-b2298c3101d8", name: "阳光向（抑制支配欲与阴暗控制）", chars: 77, on: false },
        { id: "540c2d45-6175-47dd-b814-0fa50169feb2", name: "主角人设校准（防性格跑偏）", chars: 70, on: false }
      ]
    },
    {
      key: "inner", label: "人物内心独白", items: [
        { id: "8b522075-b167-496e-8aae-8801245b5f59", name: "主角内心独白（<pp>）", chars: 68, on: true },
        { id: "ae973dee-98d4-4f9e-9cba-283f8d7db0f7", name: "角色内心独白（<pp>）", chars: 71, on: true }
      ]
    }
  ];

  var SINGLE_DEFAULT = {
    intimacy: "cat-fade",
    tone: "b9c5535c-7060-4a06-a42c-f91792d8d267",
    style: "53d054cf-6383-433f-91ff-f097bd6ce0a8",
    view: "5a71024b-9315-4f47-842a-00de20f4744d",
    mode: "668d23fe-225c-4dac-b594-120860e418d9",
    principle: "c4921486-db40-4901-b68f-472fa1e72ba9",
    difficulty: "93d59172-e541-4fdf-9175-7ec4f2a3cb8b"
  };

  /* ---------- 字数预算 / 采样默认 ---------- */
  var OUTPUT_DEFAULT = {
    language: "简体中文",
    dialogue: "60%",
    minChars: 800,
    maxChars: 2200
  };
  var SAMPLING_DEFAULT = {
    temperature: 1.01,
    topP: 1,
    presencePenalty: 0.5,
    frequencyPenalty: 0,
    maxTokens: 8192
  };

  function baseVars() {
    return {
      语言: OUTPUT_DEFAULT.language,
      对白量: OUTPUT_DEFAULT.dialogue,
      最小字数: OUTPUT_DEFAULT.minChars + "字",
      最大字数: OUTPUT_DEFAULT.maxChars + "字",
      身份: "你是伊瑟利亚大陆的叙事者，客观而富有沉浸感地讲述所发生的一切。",
      NPC自主化: "NPC 遵循自身利益与性格行事，不围绕 <user> 转；<user> 非世界中心。",
      防超游: "土著 NPC 无法感知或说出任何游戏术语；数值与判定在其认知中都是自然现象。",
      防全知: "角色只能知道亲见亲闻与公开常识，不得知道他人未说出口的秘密。",
      防八股: "",
      user去中心化: "",
      内心话: "",
      抢话: "",
      反抢话: "",
      叙事基调: "",
      扮演原则: "",
      难度: "",
      视角: "",
      文风: ""
    };
  }

  /** 读取当前生效的叙事偏好（缺省项自动回落默认） */
  function narrativeOf(settings) {
    var n = (settings && settings.narrative) || {};
    var profile = (settings && settings.presetProfile) || {};
    var style = Object.assign({}, SINGLE_DEFAULT, n.style || {}, profile.singles || {});
    var toggles = {};
    TOGGLES.forEach(function (g) {
      g.items.forEach(function (it) { toggles[it.id] = it.locked ? true : (it.on !== false); });
    });
    Object.keys(toggles).forEach(function (id) {
      if (profile.toggles && profile.toggles[id] !== undefined) toggles[id] = !!profile.toggles[id];
      else if (n.toggles && n.toggles[id] !== undefined) toggles[id] = !!n.toggles[id];
    });
    TOGGLES.forEach(function (g) {
      g.items.forEach(function (it) { if (it.locked) toggles[it.id] = true; });
    });
    var output = Object.assign({}, OUTPUT_DEFAULT, n.output || {}, profile.output || {});
    var sampling = Object.assign({}, SAMPLING_DEFAULT, n.sampling || {});
    return { style: style, toggles: toggles, output: output, sampling: sampling };
  }

  /** 每回合启用的 identifier 集合（供外部自定义预设或设置预览复用） */
  ST.presetEnabled = function (settings) {
    var nv = narrativeOf(settings);
    var map = {};
    SINGLES.forEach(function (g) {
      g.items.forEach(function (it) { map[it.id] = false; });
      var pick = nv.style[g.key];
      if (pick) map[pick] = true;
    });
    Object.keys(nv.toggles).forEach(function (id) { map[id] = !!nv.toggles[id]; });
    return map;
  };

  /** 宏变量表：给用户自定义导入的 ST 预设提供干净的默认变量，不再残留旧骰子池 */
  ST.presetVars = function (settings) {
    var nv = narrativeOf(settings);
    var v = baseVars();
    v.语言 = nv.output.language;
    v.对白量 = nv.output.dialogue;
    v.最小字数 = nv.output.minChars + "字";
    v.最大字数 = nv.output.maxChars + "字";
    SINGLES.forEach(function (g) {
      var pick = (g.items.filter(function (x) { return x.id === nv.style[g.key]; })[0] || {}).name || "";
      if (g.key === "difficulty") v.难度 = pick.split("·")[0].trim() || pick;
      else if (g.key === "tone") v.叙事基调 = pick;
      else if (g.key === "style") v.文风 = pick;
      else if (g.key === "view") v.视角 = pick;
      else if (g.key === "principle") v.扮演原则 = pick;
      else if (g.key === "mode") {
        v.抢话 = pick === "抢话" ? "允许替<user>行动" : "";
        v.反抢话 = pick === "防抢话" ? "禁止替<user>行动" : "";
      }
    });
    v.内心话 = (nv.toggles["8b522075-b167-496e-8aae-8801245b5f59"] || nv.toggles["ae973dee-98d4-4f9e-9cba-283f8d7db0f7"]) ? "开" : "";
    v.防八股 = nv.toggles["a0cca75f-a497-4811-9f2d-c589d7f820e8"] ? "开" : "";
    v.user去中心化 = nv.toggles["e8a669e1-5658-4b58-8994-5db35ebf8c08"] ? "开" : "";
    return v;
  };

  /** 估算当前 Web 内置预设编译后的总字符数 */
  ST.presetCharCount = function (settings) {
    var enabled = ST.presetEnabled(settings);
    var n = 3080 + (settings?.presetProfile?.extraPrompt?.length || 0); // web-core-protocol + web-static-schema + 篇幅头
    SINGLES.forEach(function (g) {
      g.items.forEach(function (it) { if (enabled[it.id]) n += it.chars || 0; });
    });
    TOGGLES.forEach(function (g) {
      g.items.forEach(function (it) { if (enabled[it.id]) n += it.chars || 0; });
    });
    return n;
  };

  /** 判断是否为内置 Web 预设（兼容升级过渡期的 5.1 / 5.3） */
  ST.isBuiltinPreset = function (preset) {
    return !!(preset && (preset.builtinVersion === BUILTIN_VERSION || preset.builtinVersion === "5.4" || preset.builtinVersion === "5.3" || preset.builtinVersion === "5.1"));
  };

  /** 仅编译内置 Web 预设；用户导入的自定义外部 ST 预设保持原样不动 */
  ST.webPreset = function (preset, settings) {
    if (!ST.isBuiltinPreset(preset)) return preset;
    var nv = narrativeOf(settings);
    var rawPrompts = (preset.settings && preset.settings.prompts) || [];
    var source = new Map(rawPrompts.map(function (p) { return [p.identifier, p]; }));

    var chosen = SINGLES.map(function (g) {
      return g.items.find(function (x) { return x.id === nv.style[g.key]; }) || g.items[0];
    });
    var enabled = TOGGLES.reduce(function (acc, g) {
      return acc.concat(g.items.filter(function (it) { return nv.toggles[it.id]; }));
    }, []);

    var blocks = [];
    const catRules = new Set(["cat-host", "cat-freedom", "cat-cast", "cat-turn"]);
    const activeRule = id => nv.toggles[id] ? source.get(id)?.content?.trim() : "";
    for (const id of ["cat-host", "cat-freedom", "cat-cast"]) {
      const rule = activeRule(id);
      if (rule) blocks.push(rule);
    }
    var coreRule = source.get("web-core-protocol");
    if (coreRule && coreRule.content) {
      blocks.push(coreRule.content.trim());
    } else {
      // 极少数未完成迁移的旧缓存兜底核心规范
      blocks.push([
        "【伊瑟利亚 Web 叙事核心协议】依据世界书、当前档案和已发生剧情续写。保留人物独立动机、防超游、防全知与时间线单向推进。",
        "正文包在 <maintext>…</maintext> 内；场景变化时开头写 <scene location=\"地点\" time=\"时段\" mood=\"氛围\"></scene>；对白用 <称呼|神态>台词</称呼>；非战斗回合在 </maintext> 后输出 <选项栏>（3~4 行无编号行动）；掷骰一律写 {{roll 1d20}}。"
      ].join("\n"));
    }

    var formatRule = source.get("web-catgod-format");
    if (formatRule?.content) blocks.push(formatRule.content.trim());
    const extra = settings?.presetProfile?.extraPrompt;
    if (typeof extra === "string" && extra.trim()) blocks.unshift(extra.trim());

    blocks.push(
      "【语言与篇幅】使用" + nv.output.language + "，正文约 " + nv.output.minChars + " 至 " + nv.output.maxChars +
      " 字（对白占比参考 " + nv.output.dialogue + "）。"
    );

    chosen.concat(enabled).forEach(function (item) {
      if (catRules.has(item.id)) return;
      var rule = source.get(item.id);
      if (!rule || !rule.content) return;
      var text = String(rule.content).trim();
      if (text.indexOf("{{") >= 0 && typeof ST.replaceMacros === "function") {
        var vars = {};
        var prose = ST.replaceMacros(text, {}, vars);
        text = Object.keys(vars)
          .filter(function (k) { return k !== "参考书籍" && k !== "参考文风"; })
          .map(function (k) { return vars[k]; })
          .concat(prose)
          .join("\n")
          .replace(/^治疗方式[：:]\s*/gm, "")
          .trim();
      }
      if (text) blocks.push(text);
    });

    var schemaRule = source.get("web-static-schema");
    if (schemaRule && schemaRule.content) {
      blocks.push(schemaRule.content.trim());
    }

    var compiledCore = {
      identifier: "webStory",
      role: "system",
      content: blocks.join("\n\n")
    };
    var anchors = [
      "webStory",
      "personaDescription",
      "charDescription",
      "charPersonality",
      "scenario",
      "worldInfoBefore",
      "dialogueExamples",
      "chatHistory"
    ];
    return Object.assign({}, preset, {
      turnReminder: activeRule("cat-turn") || "",
      settings: Object.assign({}, preset.settings, {
        prompts: [compiledCore],
        prompt_order: anchors.map(function (identifier) { return { identifier: identifier, enabled: true }; })
      })
    });
  };

  ST.BUILTIN_PRESET_VERSION = BUILTIN_VERSION;
  ST.PRESET_PROFILE = {
    version: BUILTIN_VERSION,
    singles: SINGLES,
    toggles: TOGGLES,
    singleDefault: SINGLE_DEFAULT,
    outputDefault: OUTPUT_DEFAULT,
    samplingDefault: SAMPLING_DEFAULT,
    narrativeOf: narrativeOf
  };
})(window.ST);
