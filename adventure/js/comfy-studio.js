/* ============================================================
   Iseria ComfyUI Live Image Studio (Zero-Backend Local Bridge)
   Supports:
   1. Built-in standard SDXL / SD1.5 / Flux-compatible workflow
   2. Custom ComfyUI Export (API) Workflow JSON import with both
      explicit {{positive}}/{{negative}}/{{seed}} placeholders
      AND automatic graph-traversal node injection
   3. Persistent IndexedDB image cache with instant static fallback
   4. Scene & character prompt builder (offline lexicon + optional LLM)
   ============================================================ */
(function (root) {
  "use strict";

  var CFG_KEY = "iseria.comfy.config.v1";
  var DB_NAME = "iseria_comfy_cache_v1";
  var STORE_NAME = "images";

  var DEFAULTS = {
    enabled: false,
    baseUrl: "http://127.0.0.1:8188",
    mode: "builtin", // "builtin" | "custom"
    preset: "sdxl",  // "sdxl" | "sd15" | "flux"
    checkpoint: "",
    steps: 22,
    cfg: 6.5,
    sampler: "euler_ancestral",
    scheduler: "normal",
    sceneWidth: 1024,
    sceneHeight: 640,
    portraitSize: 768,
    lockCustomSize: false,
    stylePrompt: "pen and ink watercolor fantasy illustration, medieval parchment book art, rich atmospheric lighting, detailed brushwork, masterpiece",
    negativePrompt: "text, watermark, signature, logo, ui overlay, blurry, low quality, bad anatomy, extra limbs, modern clothes",
    customWorkflowJson: "",
    autoScene: false,
    autoPortrait: false,
    useLlmPrompt: true,
    timeoutSec: 120
  };

  var PRESET_PARAMS = {
    sdxl: { steps: 24, cfg: 6.5, sampler: "dpmpp_2m_sde", scheduler: "karras", sceneWidth: 1024, sceneHeight: 640, portraitSize: 768 },
    sd15: { steps: 26, cfg: 7.0, sampler: "euler_ancestral", scheduler: "normal", sceneWidth: 768, sceneHeight: 512, portraitSize: 512 },
    flux: { steps: 20, cfg: 1.0, sampler: "euler", scheduler: "simple", sceneWidth: 1024, sceneHeight: 640, portraitSize: 768 }
  };

  var LEXICON = [
    [/酒馆|酒吧/, "cozy medieval fantasy tavern interior, warm hearth fire, oak tables, hanging lanterns"],
    [/旅店|旅馆|客栈/, "medieval roadside inn, timber beams, candlelight, warm shelter"],
    [/教堂|圣堂|大圣堂|修道院/, "gothic cathedral sanctuary, stained glass sunlight shafts, carved stone arches"],
    [/王宫|王座|王廷|议事厅/, "grand fantasy palace throne hall, marble columns, embroidered banners"],
    [/森林|林地|密林|白桦|松林|祈祷林/, "ancient enchanted forest, dappled sunbeams, mossy roots, misty canopy"],
    [/雪山|冰原|霜|冻土|寒铁|雪/, "snowy mountain frontier, frost-rimmed pines, crisp winter atmosphere"],
    [/沙漠|赤岩|鳞荒/, "sun-scorched desert canyon, sandstone ruins, drifting golden sand"],
    [/港口|码头|海滩|海岸|潮汐|船|甲板/, "bustling medieval harbor port, tall wooden sailing ships, sea mist, gulls"],
    [/废墟|遗迹|地牢|墓穴|陵窟|神殿/, "ancient weathered stone ruins, glowing arcane runes, dramatic shadows"],
    [/城堡|城墙|帝都|王都|城门|广场|市集|街巷/, "walled medieval fantasy city square, cobblestone streets, slate roofs, banners"],
    [/铁匠|锻造|大锻炉/, "dwarven forge workshop, glowing embers, anvil sparks, ornate weaponry"],
    [/图书馆|书库|学院|书房/, "towering arcane library, leather-bound grimoires, floating brass astrolabes"],
    [/火山|熔岩|烬渊/, "volcanic abyss, glowing magma fissures, drifting ash embers"],
    [/沼泽|湿地|泥心/, "misty twilight marshland, gnarled willow trees, eerie glowing lanterns"],
    [/魔王|深渊|黯渊/, "ominous obsidian abyss citadel, crimson eclipse sky, fractured monoliths"],
    [/夜|凌晨|深更/, "moonlit night sky, lantern glow, deep cobalt shadows"],
    [/黄昏|傍晚|日落/, "golden hour dusk, amber horizon clouds, long warm shadows"],
    [/雨|雷/, "falling rain streaks, wet cobblestone reflections, overcast dramatic clouds"],
    [/雾/, "drifting atmospheric mist, soft diffused depth"],
    [/精灵/, "elf character, pointed ears, graceful medieval attire"],
    [/矮人/, "dwarf character, sturdy build, braided hair, runic metalwork"],
    [/兽人/, "orc warrior, strong silhouette, weathered armor"],
    [/猫耳|猫人|猫娘/, "cat-eared kemonomimi fantasy character, expressive eyes"],
    [/狼人|狼族/, "wolf-kin fantasy character, keen eyes, fur-trimmed cloak"],
    [/龙裔/, "dragonborn fantasy character, subtle iridescent scales, noble presence"],
    [/血族|吸血鬼/, "noble vampire aristocrat, crimson eyes, ornate dark velvet coat"],
    [/骑士|圣骑士|守卫|重甲/, "armored fantasy knight, engraved steel pauldrons, heraldic surcoat"],
    [/法师|术士|学者|炼金/, "arcane mage in embroidered robes, glowing runes, leather satchel"],
    [/牧师|神官|修女|主教/, "cleric in ceremonial vestments, golden holy emblem, serene aura"],
    [/刺客|盗贼|游侠|猎人/, "hooded fantasy scout ranger, leather cloak, subtle dagger hilt"],
    [/吟游|诗人/, "traveling bard with lute, feathered cap, expressive smile"],
    [/商人|贵族|伯爵|公爵|少爷/, "wealthy medieval noble merchant, brocade doublet, gold signet ring"],
    [/女|少女|妇人|女子/, "female portrait, bust-up framing, expressive face"],
    [/男|少年|青年|汉子|大叔/, "male portrait, bust-up framing, expressive face"]
  ];

  var config = loadConfig();
  var dbPromise = null;
  var memoryUrls = new Map(); // cacheKey -> objectURL
  var memoryMeta = new Map(); // cacheKey -> { prompt, updatedAt, kind, label }
  var pendingJobs = new Map(); // cacheKey -> Promise
  var availableCheckpoints = [];
  var lastTestInfo = null;
  var listeners = new Set();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function loadConfig() {
    var raw = null;
    try {
      raw = JSON.parse(root.localStorage.getItem(CFG_KEY) || "null");
    } catch (_) {}
    return normalizeConfig(raw);
  }

  function normalizeConfig(raw) {
    var out = Object.assign({}, DEFAULTS, raw && typeof raw === "object" ? raw : {});
    out.enabled = !!out.enabled;
    out.baseUrl = String(out.baseUrl || DEFAULTS.baseUrl).trim().replace(/\/+$/, "");
    out.mode = out.mode === "custom" ? "custom" : "builtin";
    out.preset = PRESET_PARAMS[out.preset] ? out.preset : "sdxl";
    out.checkpoint = String(out.checkpoint || "").trim();
    out.steps = Math.max(1, Math.min(80, Math.round(Number(out.steps) || DEFAULTS.steps)));
    out.cfg = Math.max(1, Math.min(20, Number(out.cfg) || DEFAULTS.cfg));
    out.sampler = String(out.sampler || DEFAULTS.sampler).trim();
    out.scheduler = String(out.scheduler || DEFAULTS.scheduler).trim();
    out.sceneWidth = Math.max(256, Math.min(2048, Math.round((Number(out.sceneWidth) || DEFAULTS.sceneWidth) / 8) * 8));
    out.sceneHeight = Math.max(256, Math.min(2048, Math.round((Number(out.sceneHeight) || DEFAULTS.sceneHeight) / 8) * 8));
    out.portraitSize = Math.max(256, Math.min(1536, Math.round((Number(out.portraitSize) || DEFAULTS.portraitSize) / 8) * 8));
    out.lockCustomSize = !!out.lockCustomSize;
    out.stylePrompt = String(out.stylePrompt != null ? out.stylePrompt : DEFAULTS.stylePrompt).trim();
    out.negativePrompt = String(out.negativePrompt != null ? out.negativePrompt : DEFAULTS.negativePrompt).trim();
    out.customWorkflowJson = String(out.customWorkflowJson || "");
    out.autoScene = !!out.autoScene;
    out.autoPortrait = !!out.autoPortrait;
    out.useLlmPrompt = out.useLlmPrompt !== false;
    out.timeoutSec = Math.max(15, Math.min(600, Math.round(Number(out.timeoutSec) || DEFAULTS.timeoutSec)));
    return out;
  }

  function saveConfig(patch) {
    config = normalizeConfig(Object.assign({}, config, patch || {}));
    try {
      root.localStorage.setItem(CFG_KEY, JSON.stringify(config));
    } catch (_) {}
    emitChange({ type: "config", config: getConfig() });
    return getConfig();
  }

  function getConfig() {
    return Object.assign({}, config);
  }

  function isEnabled() {
    return !!config.enabled;
  }

  function validBaseUrl(url) {
    try {
      var u = new URL(String(url || "").trim());
      return /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.search && !u.hash;
    } catch (_) {
      return false;
    }
  }

  function subscribe(fn) {
    if (typeof fn === "function") listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  function emitChange(evt) {
    listeners.forEach(function (fn) {
      try { fn(evt); } catch (_) {}
    });
  }

  /* ---------------- IndexedDB Image Cache ---------------- */
  function openDb() {
    if (dbPromise) return dbPromise;
    if (!root.indexedDB) return Promise.resolve(null);
    dbPromise = new Promise(function (resolve) {
      try {
        var req = root.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "key" });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function hydrateCache() {
    var db = await openDb();
    if (!db) return 0;
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, "readonly");
        var req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = function () {
          var rows = Array.isArray(req.result) ? req.result : [];
          rows.forEach(function (row) {
            if (!row || !row.key || !row.blob) return;
            if (!memoryUrls.has(row.key)) {
              try {
                memoryUrls.set(row.key, URL.createObjectURL(row.blob));
                memoryMeta.set(row.key, {
                  prompt: row.prompt || "",
                  updatedAt: row.updatedAt || 0,
                  kind: row.kind || "scene",
                  label: row.label || row.key
                });
              } catch (_) {}
            }
          });
          resolve(rows.length);
        };
        req.onerror = function () { resolve(0); };
      } catch (_) {
        resolve(0);
      }
    });
  }

  async function putCachedImage(key, blob, meta) {
    var prev = memoryUrls.get(key);
    if (prev && prev.indexOf("blob:") === 0) {
      try { URL.revokeObjectURL(prev); } catch (_) {}
    }
    var objUrl = URL.createObjectURL(blob);
    memoryUrls.set(key, objUrl);
    memoryMeta.set(key, Object.assign({ updatedAt: Date.now() }, meta || {}));

    var db = await openDb();
    if (db) {
      await new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put({
            key: key,
            blob: blob,
            prompt: (meta && meta.prompt) || "",
            kind: (meta && meta.kind) || "scene",
            label: (meta && meta.label) || key,
            updatedAt: Date.now()
          });
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (_) {
          resolve();
        }
      });
    }
    emitChange({ type: "image", key: key, url: objUrl, meta: memoryMeta.get(key) });
    return objUrl;
  }

  async function deleteCachedImage(key) {
    var prev = memoryUrls.get(key);
    if (prev && prev.indexOf("blob:") === 0) {
      try { URL.revokeObjectURL(prev); } catch (_) {}
    }
    memoryUrls.delete(key);
    memoryMeta.delete(key);
    var db = await openDb();
    if (db) {
      await new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (_) {
          resolve();
        }
      });
    }
    emitChange({ type: "delete", key: key });
  }

  async function clearCache() {
    memoryUrls.forEach(function (u) {
      if (u && u.indexOf("blob:") === 0) {
        try { URL.revokeObjectURL(u); } catch (_) {}
      }
    });
    memoryUrls.clear();
    memoryMeta.clear();
    var db = await openDb();
    if (db) {
      await new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (_) {
          resolve();
        }
      });
    }
    emitChange({ type: "clear" });
  }

  function getCachedUrl(key) {
    return memoryUrls.get(key) || "";
  }

  function getCachedMeta(key) {
    return memoryMeta.get(key) || null;
  }

  function cacheSize() {
    return memoryUrls.size;
  }

  function makeSceneKey(chatId, loc) {
    return "scene:" + String(chatId || "global") + ":" + String(loc || "unknown").trim();
  }

  function makePortraitKey(chatId, name) {
    return "portrait:" + String(chatId || "global") + ":" + String(name || "npc").trim();
  }

  /* ---------------- Prompt Assembly (Offline + Optional LLM) ---------------- */
  function translateLexicon(text) {
    var src = String(text || "");
    var tags = [];
    for (var i = 0; i < LEXICON.length; i++) {
      if (LEXICON[i][0].test(src)) {
        tags.push(LEXICON[i][1]);
      }
    }
    return tags;
  }

  function buildOfflinePrompt(req) {
    var cfg = config;
    var parts = [];
    if (cfg.stylePrompt) parts.push(cfg.stylePrompt);

    if (req.kind === "portrait") {
      parts.push("character portrait, upper body, centered composition, expressive eyes, parchment watercolor vignette");
      var hintText = [req.name, req.info, req.mood, req.context].filter(Boolean).join(" ");
      var mapped = translateLexicon(hintText);
      if (mapped.length) parts.push(mapped.join(", "));
      if (req.mood) parts.push("expression: " + req.mood);
      if (req.name) parts.push("fantasy character " + req.name);
    } else {
      parts.push("wide environmental establishing shot, immersive fantasy landscape, cinematic composition, no characters foreground obstruction");
      var sceneText = [req.location, req.time, req.weather, req.mood, req.context].filter(Boolean).join(" ");
      var sceneMapped = translateLexicon(sceneText);
      if (sceneMapped.length) parts.push(sceneMapped.join(", "));
      else parts.push("medieval fantasy realm landscape, ancient architecture, atmospheric depth");
    }
    if (req.extraPrompt) parts.push(String(req.extraPrompt).trim());
    return parts.filter(Boolean).join(", ");
  }

  async function buildSmartPrompt(req) {
    var fallback = buildOfflinePrompt(req);
    if (!config.useLlmPrompt) return fallback;
    var ST = root.ST;
    var store = ST && ST.store;
    if (!store || !ST.modelRequest) return fallback;
    var settings = (store.state && store.state.settings) || {};
    var api = settings.api || {};
    var sec = api.secondary || {};
    var useSec = !!(sec.enabled && sec.model && (sec.apiKey || api.apiKey));
    var ep = useSec
      ? {
          provider: sec.baseUrl && sec.baseUrl !== api.baseUrl ? "openai" : (api.provider || "openai"),
          baseUrl: sec.baseUrl || api.baseUrl,
          apiKey: sec.apiKey || api.apiKey,
          model: sec.model
        }
      : {
          provider: api.provider || "openai",
          baseUrl: api.baseUrl,
          apiKey: api.apiKey,
          model: api.model
        };
    if (!ep.baseUrl || !ep.apiKey || !ep.model) return fallback;

    var sys = req.kind === "portrait"
      ? "Convert the Chinese fantasy RPG character details into one concise comma-separated English Stable Diffusion/Flux prompt for a bust-up character portrait. Output prompt tags only, under 70 words, no quotes or explanations."
      : "Convert the Chinese fantasy RPG location, weather, time, and story excerpt into one concise comma-separated English Stable Diffusion/Flux environment prompt. Output prompt tags only, under 75 words, no quotes or explanations.";
    var userMsg = req.kind === "portrait"
      ? ("Name: " + (req.name || "") + "\nProfile: " + (req.info || "") + "\nMood: " + (req.mood || "") + "\nExcerpt: " + String(req.context || "").slice(0, 260))
      : ("Location: " + (req.location || "") + "\nTime: " + (req.time || "") + "\nWeather: " + (req.weather || "") + "\nExcerpt: " + String(req.context || "").slice(0, 320));

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 14000);
    try {
      var reqObj = ST.modelRequest(ep, {
        messages: [
          { role: "system", content: sys },
          { role: "user", content: userMsg }
        ],
        temperature: 0.4,
        max_tokens: 180,
        stream: false
      });
      var url = reqObj.url;
      delete reqObj.url;
      var res = await fetch(url, Object.assign({}, reqObj, { method: "POST", signal: ctrl.signal, credentials: "omit", cache: "no-store" }));
      if (!res.ok) return fallback;
      var data = await res.json();
      var text = "";
      if (data.choices && data.choices[0] && data.choices[0].message) text = data.choices[0].message.content || "";
      else if (Array.isArray(data.content) && data.content[0]) text = data.content[0].text || "";
      else if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) {
        text = data.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join("");
      }
      text = String(text || "").replace(/^["'`]+|["'`]+$/g, "").replace(/\s+/g, " ").trim();
      if (!text || text.length < 10) return fallback;
      return config.stylePrompt ? (config.stylePrompt + ", " + text) : text;
    } catch (_) {
      return fallback;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------------- Workflow Builder (Built-in + Custom API JSON) ---------------- */
  function buildBuiltinWorkflow(cfg, req) {
    var seed = Number.isInteger(req.seed) ? req.seed : Math.floor(Math.random() * 2147483647);
    var w = req.width || (req.kind === "portrait" ? cfg.portraitSize : cfg.sceneWidth);
    var h = req.height || (req.kind === "portrait" ? cfg.portraitSize : cfg.sceneHeight);
    var ckpt = cfg.checkpoint || (availableCheckpoints[0] || "v1-5-pruned-emaonly.safetensors");
    return {
      "1": {
        class_type: "CheckpointLoaderSimple",
        inputs: { ckpt_name: ckpt }
      },
      "2": {
        class_type: "CLIPTextEncode",
        inputs: { text: String(req.positive || ""), clip: ["1", 1] }
      },
      "3": {
        class_type: "CLIPTextEncode",
        inputs: { text: String(req.negative || cfg.negativePrompt || ""), clip: ["1", 1] }
      },
      "4": {
        class_type: "EmptyLatentImage",
        inputs: { width: w, height: h, batch_size: 1 }
      },
      "5": {
        class_type: "KSampler",
        inputs: {
          seed: seed,
          steps: cfg.steps,
          cfg: cfg.cfg,
          sampler_name: cfg.sampler,
          scheduler: cfg.scheduler,
          denoise: 1.0,
          model: ["1", 0],
          positive: ["2", 0],
          negative: ["3", 0],
          latent_image: ["4", 0]
        }
      },
      "6": {
        class_type: "VAEDecode",
        inputs: { samples: ["5", 0], vae: ["1", 2] }
      },
      "7": {
        class_type: "SaveImage",
        inputs: { filename_prefix: "iseria_" + (req.kind || "art"), images: ["6", 0] }
      }
    };
  }

  function findSourceTextNode(graph, linkRef, depth) {
    if (!Array.isArray(linkRef) || depth > 8) return null;
    var nodeId = String(linkRef[0]);
    var node = graph[nodeId];
    if (!node || !node.inputs) return null;
    var ct = String(node.class_type || "");
    if (/CLIPTextEncode|TextEncode|Prompt|String/i.test(ct)) {
      if (typeof node.inputs.text === "string") return { id: nodeId, field: "text" };
      if (typeof node.inputs.prompt === "string") return { id: nodeId, field: "prompt" };
      if (typeof node.inputs.clip_l === "string") return { id: nodeId, field: "clip_l" };
      if (typeof node.inputs.t5xxl === "string") return { id: nodeId, field: "t5xxl" };
    }
    var followKeys = ["conditioning", "conditioning_1", "positive", "negative", "guider", "text", "string"];
    for (var i = 0; i < followKeys.length; i++) {
      var val = node.inputs[followKeys[i]];
      if (Array.isArray(val)) {
        var hit = findSourceTextNode(graph, val, depth + 1);
        if (hit) return hit;
      }
    }
    return null;
  }

  function injectCustomWorkflow(rawJson, cfg, req) {
    var seed = Number.isInteger(req.seed) ? req.seed : Math.floor(Math.random() * 2147483647);
    var w = req.width || (req.kind === "portrait" ? cfg.portraitSize : cfg.sceneWidth);
    var h = req.height || (req.kind === "portrait" ? cfg.portraitSize : cfg.sceneHeight);
    var pos = String(req.positive || "");
    var neg = String(req.negative != null ? req.negative : cfg.negativePrompt || "");

    var parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch (e) {
      throw new Error("自定义工作流不是有效的 JSON：" + e.message);
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("自定义工作流应为 ComfyUI Export (API) 对象格式（包含节点 ID 映射）。");
    }
    if (Array.isArray(parsed.nodes) && Array.isArray(parsed.links)) {
      throw new Error("检测到普通 UI 存档格式（含 nodes/links 数组）。请在 ComfyUI 设置开启 Dev Mode 后点击「Save (API Format)」导出。");
    }

    var graph = JSON.parse(JSON.stringify(parsed));
    var usedPositivePlaceholder = false;
    var usedNegativePlaceholder = false;
    var usedSeedPlaceholder = false;

    function replaceValue(val) {
      if (typeof val !== "string") return val;
      if (val === "{{seed}}") { usedSeedPlaceholder = true; return seed; }
      if (val === "{{width}}") return w;
      if (val === "{{height}}") return h;
      if (val === "{{steps}}") return cfg.steps;
      if (val === "{{cfg}}") return cfg.cfg;
      var out = val;
      if (out.indexOf("{{positive}}") >= 0) {
        usedPositivePlaceholder = true;
        out = out.split("{{positive}}").join(pos);
      }
      if (out.indexOf("{{negative}}") >= 0) {
        usedNegativePlaceholder = true;
        out = out.split("{{negative}}").join(neg);
      }
      if (out.indexOf("{{checkpoint}}") >= 0 && cfg.checkpoint) {
        out = out.split("{{checkpoint}}").join(cfg.checkpoint);
      }
      if (out.indexOf("{{seed}}") >= 0) {
        usedSeedPlaceholder = true;
        out = out.split("{{seed}}").join(String(seed));
      }
      return out;
    }

    var ids = Object.keys(graph);
    ids.forEach(function (id) {
      var node = graph[id];
      if (!node || !node.inputs || typeof node.inputs !== "object") return;
      Object.keys(node.inputs).forEach(function (k) {
        node.inputs[k] = replaceValue(node.inputs[k]);
      });
    });

    // Auto-detect sampler -> positive/negative/seed/size when no explicit placeholders were used
    var posTarget = null;
    var negTarget = null;
    ids.forEach(function (id) {
      var node = graph[id];
      if (!node || !node.inputs) return;
      var ct = String(node.class_type || "");
      if (/KSampler|SamplerCustom|BasicGuider|CFGGuider/i.test(ct)) {
        if (!posTarget && Array.isArray(node.inputs.positive)) {
          posTarget = findSourceTextNode(graph, node.inputs.positive, 0);
        }
        if (!posTarget && Array.isArray(node.inputs.conditioning)) {
          posTarget = findSourceTextNode(graph, node.inputs.conditioning, 0);
        }
        if (!negTarget && Array.isArray(node.inputs.negative)) {
          negTarget = findSourceTextNode(graph, node.inputs.negative, 0);
        }
      }
      if (!usedSeedPlaceholder && /KSampler|RandomNoise|SamplerCustom/i.test(ct)) {
        if (typeof node.inputs.seed === "number") node.inputs.seed = seed;
        else if (typeof node.inputs.noise_seed === "number") node.inputs.noise_seed = seed;
      }
      if (!cfg.lockCustomSize && /Empty.*LatentImage/i.test(ct)) {
        if (typeof node.inputs.width === "number") node.inputs.width = w;
        if (typeof node.inputs.height === "number") node.inputs.height = h;
      }
    });

    if (!usedPositivePlaceholder && posTarget) {
      graph[posTarget.id].inputs[posTarget.field] = pos;
    } else if (!usedPositivePlaceholder) {
      // Fallback: first CLIPTextEncode node
      var firstClip = ids.find(function (id) {
        var n = graph[id];
        return n && /CLIPTextEncode/i.test(String(n.class_type || "")) && n.inputs && typeof n.inputs.text === "string";
      });
      if (firstClip) graph[firstClip].inputs.text = pos;
    }
    if (!usedNegativePlaceholder && negTarget && (!posTarget || negTarget.id !== posTarget.id)) {
      graph[negTarget.id].inputs[negTarget.field] = neg;
    }

    return graph;
  }

  function buildWorkflowPayload(cfg, req) {
    if (cfg.mode === "custom" && cfg.customWorkflowJson.trim()) {
      return injectCustomWorkflow(cfg.customWorkflowJson, cfg, req);
    }
    return buildBuiltinWorkflow(cfg, req);
  }

  /* ---------------- ComfyUI Network Client ---------------- */
  function describeFetchError(err, url) {
    var msg = String((err && err.message) || err || "");
    var isHttpsPage = root.location && root.location.protocol === "https:";
    var isHttpTarget = /^http:\/\//i.test(url || "");
    if (err && err.name === "AbortError") {
      return "请求超时，请检查 ComfyUI 是否正在排队或显存渲染耗时较长。";
    }
    if (isHttpsPage && isHttpTarget && !/^http:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/i.test(url)) {
      return "当前页面为 HTTPS，浏览器拦截了对非本机 HTTP 地址的混合内容请求。请改用 http://127.0.0.1:8188 或本地启动静态服务。";
    }
    if (err && (err.name === "TypeError" || /failed to fetch|networkerror|load failed/i.test(msg))) {
      return "无法连接到 ComfyUI 或被浏览器 CORS 拦截。请确认 ComfyUI 已启动并附加参数：--enable-cors-header \"*\"";
    }
    return "连接失败：" + msg;
  }

  async function testConnection(overrideUrl) {
    var base = String(overrideUrl || config.baseUrl || "").trim().replace(/\/+$/, "");
    if (!validBaseUrl(base)) {
      return { ok: false, message: "请填写有效的 ComfyUI 地址，例如 http://127.0.0.1:8188" };
    }
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 8000);
    try {
      var statsRes = await fetch(base + "/system_stats", { method: "GET", signal: ctrl.signal, cache: "no-store" });
      if (!statsRes.ok) {
        return { ok: false, message: "ComfyUI 返回异常状态 HTTP " + statsRes.status };
      }
      var stats = await statsRes.json().catch(function () { return {}; });
      var deviceName = (stats.devices && stats.devices[0] && stats.devices[0].name) || "未知设备";
      var ckpts = [];
      try {
        var infoRes = await fetch(base + "/object_info/CheckpointLoaderSimple", { method: "GET", signal: ctrl.signal, cache: "no-store" });
        if (infoRes.ok) {
          var info = await infoRes.json();
          var list = info && info.CheckpointLoaderSimple && info.CheckpointLoaderSimple.input &&
            info.CheckpointLoaderSimple.input.required && info.CheckpointLoaderSimple.input.required.ckpt_name;
          if (Array.isArray(list) && Array.isArray(list[0])) {
            ckpts = list[0].slice();
          }
        }
      } catch (_) {}
      availableCheckpoints = ckpts;
      if (!config.checkpoint && ckpts.length) {
        saveConfig({ checkpoint: ckpts[0] });
      }
      lastTestInfo = {
        ok: true,
        device: deviceName,
        checkpoints: ckpts,
        message: "已连通 ComfyUI · " + deviceName + (ckpts.length ? (" · 探测到 " + ckpts.length + " 个本地模型") : " · 已就绪（可使用自定义工作流）")
      };
      return lastTestInfo;
    } catch (e) {
      lastTestInfo = { ok: false, message: describeFetchError(e, base) };
      return lastTestInfo;
    } finally {
      clearTimeout(timer);
    }
  }

  function extractOutputImage(historyEntry) {
    if (!historyEntry || !historyEntry.outputs) return null;
    var nodeIds = Object.keys(historyEntry.outputs);
    for (var i = 0; i < nodeIds.length; i++) {
      var out = historyEntry.outputs[nodeIds[i]];
      if (out && Array.isArray(out.images) && out.images.length) {
        return out.images[0];
      }
    }
    return null;
  }

  async function runComfyPrompt(workflow, onProgress) {
    var base = config.baseUrl;
    if (!validBaseUrl(base)) throw new Error("请先在设置中配置正确的 ComfyUI 地址。");

    var clientId = "iseria-" + Math.random().toString(36).slice(2, 10);
    var deadline = Date.now() + config.timeoutSec * 1000;
    if (onProgress) onProgress("正在提交任务至本地 ComfyUI…");

    var submitRes;
    try {
      submitRes = await fetch(base + "/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: workflow, client_id: clientId })
      });
    } catch (e) {
      throw new Error(describeFetchError(e, base));
    }
    if (!submitRes.ok) {
      var errTxt = "";
      try { errTxt = (await submitRes.text()).slice(0, 180); } catch (_) {}
      throw new Error("ComfyUI 拒绝了工作流（HTTP " + submitRes.status + "）：" + (errTxt || "请检查模型名与节点参数"));
    }
    var submitData = await submitRes.json();
    var promptId = submitData && submitData.prompt_id;
    if (!promptId) throw new Error("ComfyUI 未返回 prompt_id，请检查工作流配置。");

    var pollCount = 0;
    while (Date.now() < deadline) {
      pollCount++;
      if (onProgress) onProgress("本地显卡渲染中（" + pollCount + "s）…");
      await new Promise(function (r) { setTimeout(r, 950); });
      var histRes = await fetch(base + "/history/" + encodeURIComponent(promptId), { cache: "no-store" });
      if (!histRes.ok) continue;
      var histJson = await histRes.json().catch(function () { return {}; });
      var entry = histJson && histJson[promptId];
      if (!entry) continue;
      if (entry.status && entry.status.status_str === "error") {
        throw new Error("ComfyUI 执行出错，请在 ComfyUI 终端查看节点报错日志。");
      }
      var imgInfo = extractOutputImage(entry);
      if (imgInfo && imgInfo.filename) {
        if (onProgress) onProgress("正在载入成品图像…");
        var viewUrl = base + "/view?filename=" + encodeURIComponent(imgInfo.filename) +
          "&subfolder=" + encodeURIComponent(imgInfo.subfolder || "") +
          "&type=" + encodeURIComponent(imgInfo.type || "output");
        var imgRes = await fetch(viewUrl, { cache: "no-store" });
        if (!imgRes.ok) throw new Error("拉取成品图失败（HTTP " + imgRes.status + "）");
        return await imgRes.blob();
      }
    }
    throw new Error("生图等待超时（>" + config.timeoutSec + " 秒），可在 ComfyUI 画坊设置调大超时时间。");
  }

  async function generateForKey(cacheKey, req, onProgress) {
    if (pendingJobs.has(cacheKey)) return pendingJobs.get(cacheKey);
    var job = (async function () {
      var positive = req.positive || await buildSmartPrompt(req);
      var workflow = buildWorkflowPayload(config, Object.assign({}, req, { positive: positive }));
      var blob = await runComfyPrompt(workflow, onProgress);
      var url = await putCachedImage(cacheKey, blob, {
        prompt: positive,
        kind: req.kind || "scene",
        label: req.label || req.name || req.location || cacheKey
      });
      return { url: url, prompt: positive, key: cacheKey };
    })();
    pendingJobs.set(cacheKey, job);
    try {
      return await job;
    } finally {
      pendingJobs.delete(cacheKey);
    }
  }

  /* ---------------- High-Level Scene / Portrait Integration ---------------- */
  function currentChatContext() {
    var ST = root.ST;
    var store = ST && ST.store;
    var chat = store && store.activeChat ? store.activeChat() : null;
    var wd = (ST && ST.displayWorld && chat) ? ST.displayWorld(chat, "") : ((chat && chat.variables && chat.variables.世界) || {});
    var msgs = (chat && chat.messages) || [];
    var lastAssistant = null;
    for (var i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i] && msgs[i].role === "assistant") { lastAssistant = msgs[i]; break; }
    }
    var excerpt = lastAssistant
      ? String((lastAssistant.parsed && (lastAssistant.parsed.maintextRolled || lastAssistant.parsed.maintext)) || lastAssistant.content || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 320)
      : "";
    var locFull = (wd.当前位置 ? (wd.当前位置 + " · ") : "") + (wd.当前地点 || "未知境域");
    return { chat: chat, chatId: (chat && chat.id) || "global", world: wd, locFull: locFull, excerpt: excerpt };
  }

  function resolveSceneOverride(chatId, locFull) {
    if (!config.enabled) return "";
    return getCachedUrl(makeSceneKey(chatId, locFull));
  }

  function resolvePortraitOverride(chatId, name) {
    if (!config.enabled) return "";
    return getCachedUrl(makePortraitKey(chatId, name));
  }

  function applyImageToDOM(kind, key, label, url) {
    if (kind === "scene") {
      var landscape = document.getElementById("landscape");
      if (landscape && url) {
        landscape.src = url;
      }
      var sbBg = document.querySelector(".scene-banner .sb-bg");
      if (sbBg && url) {
        sbBg.src = url;
      }
    } else if (kind === "portrait" && label) {
      document.querySelectorAll('img.dlg-av[alt="' + label.replace(/"/g, '\\"') + '"]').forEach(function (img) {
        if (url) img.src = url;
      });
    }
  }

  function openPromptWorkbench(req) {
    if (!root.VELLUM || typeof root.VELLUM.openModal !== "function") return;
    var cacheKey = req.cacheKey;
    var existingMeta = getCachedMeta(cacheKey);
    var existingUrl = getCachedUrl(cacheKey);
    var initialPrompt = (existingMeta && existingMeta.prompt) || buildOfflinePrompt(req);
    var title = req.kind === "portrait"
      ? ("ComfyUI 实时绘像 · " + (req.name || "角色"))
      : ("ComfyUI 实时绘景 · " + (req.location || "当前场景"));

    var html =
      '<div class="card">' +
        '<div class="card-head">' +
          '<span class="card-title">' + esc(req.kind === "portrait" ? "角色立绘提示词" : "场景画幅提示词") + '</span>' +
          '<span class="tag">' + esc(config.mode === "custom" ? "自定义工作流" : ("内置 " + config.preset.toUpperCase())) + '</span>' +
        '</div>' +
        '<div class="field" style="margin-bottom:10px;">' +
          '<label>正面提示词（可自由编辑，或点击智能润色）</label>' +
          '<textarea id="cw-pos" class="comfy-wf-area" style="min-height:92px;">' + esc(initialPrompt) + '</textarea>' +
        '</div>' +
        '<div class="field" style="margin-bottom:10px;">' +
          '<label>负面提示词</label>' +
          '<input id="cw-neg" value="' + esc(config.negativePrompt) + '" />' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">' +
          '<button class="btn btn-sm" id="cw-ai-prompt" type="button">✦ 剧情转译提示词</button>' +
          '<button class="btn btn-wax" id="cw-run" type="button">✦ 立即本地生图</button>' +
          (existingUrl ? '<button class="btn btn-sm" id="cw-revert" type="button">恢复内置原画</button>' : '') +
        '</div>' +
        '<div id="cw-status" class="comfy-status-line">' + (existingUrl ? "当前已应用 ComfyUI 本地缓存成品，可重新生成或恢复内置原画。" : "点击「立即本地生图」调用 " + esc(config.baseUrl) + " 实时绘制。") + '</div>' +
        '<div id="cw-preview" class="comfy-preview-box"' + (existingUrl ? "" : " hidden") + '>' +
          '<img id="cw-preview-img" src="' + esc(existingUrl) + '" alt="" />' +
          '<div class="comfy-preview-meta"><span>已绑定当前旅途并自动持久化</span></div>' +
        '</div>' +
      '</div>';

    var modal = root.VELLUM.openModal(title, html);
    if (!modal) return;
    var body = modal.body;
    var posEl = body.querySelector("#cw-pos");
    var negEl = body.querySelector("#cw-neg");
    var statusEl = body.querySelector("#cw-status");
    var aiBtn = body.querySelector("#cw-ai-prompt");
    var runBtn = body.querySelector("#cw-run");
    var revBtn = body.querySelector("#cw-revert");
    var prevBox = body.querySelector("#cw-preview");
    var prevImg = body.querySelector("#cw-preview-img");

    aiBtn.addEventListener("click", async function () {
      aiBtn.disabled = true;
      statusEl.dataset.tone = "";
      statusEl.textContent = "正在根据当前剧情与档案生成英文提示词…";
      try {
        posEl.value = await buildSmartPrompt(req);
        statusEl.dataset.tone = "ok";
        statusEl.textContent = "提示词已更新，可直接点击「立即本地生图」。";
      } finally {
        aiBtn.disabled = false;
      }
    });

    runBtn.addEventListener("click", async function () {
      runBtn.disabled = true;
      statusEl.dataset.tone = "";
      try {
        var res = await generateForKey(cacheKey, Object.assign({}, req, {
          positive: posEl.value.trim(),
          negative: negEl.value.trim()
        }), function (msg) {
          statusEl.textContent = msg;
        });
        prevImg.src = res.url;
        prevBox.hidden = false;
        statusEl.dataset.tone = "ok";
        statusEl.textContent = "生图完成，已实时应用到当前手卷并写入本地缓存。";
        applyImageToDOM(req.kind, cacheKey, req.name || req.location, res.url);
      } catch (e) {
        statusEl.dataset.tone = "error";
        statusEl.textContent = String((e && e.message) || e);
      } finally {
        runBtn.disabled = false;
      }
    });

    if (revBtn) {
      revBtn.addEventListener("click", async function () {
        await deleteCachedImage(cacheKey);
        prevBox.hidden = true;
        statusEl.dataset.tone = "ok";
        statusEl.textContent = "已清除该项缓存，界面已恢复为内置原画。";
        if (root.IseriaReader && root.ST && root.ST.store) {
          var ctx = currentChatContext();
          if (ctx.chat) root.IseriaReader.sync(ctx.chat, ctx.world);
        }
        if (root.APP && typeof root.APP.applyGameVariables === "function") {
          root.APP.applyGameVariables();
        }
      });
    }
  }

  function triggerSceneWorkbench() {
    var ctx = currentChatContext();
    openPromptWorkbench({
      kind: "scene",
      cacheKey: makeSceneKey(ctx.chatId, ctx.locFull),
      location: ctx.locFull,
      time: ctx.world.时间 || "",
      weather: ctx.world.天气 || "",
      mood: ctx.world.sceneMood || "",
      context: ctx.excerpt,
      label: ctx.locFull
    });
  }

  function triggerPortraitWorkbench(name, mood, speech) {
    var ctx = currentChatContext();
    var vars = (ctx.chat && ctx.chat.variables) || {};
    var actor = (vars.同伴 && vars.同伴[name]) || (vars.主要NPC && vars.主要NPC[name]) || {};
    var infoObj = actor.基础信息 || actor;
    var info = [infoObj.种族, infoObj.性别, infoObj.职业, infoObj.身份, infoObj.外貌, actor.职业].filter(Boolean).join(" · ");
    openPromptWorkbench({
      kind: "portrait",
      cacheKey: makePortraitKey(ctx.chatId, name),
      name: name,
      info: info,
      mood: mood || "",
      context: speech || ctx.excerpt,
      label: name
    });
  }

  /* Auto-generate current scene silently when enabled */
  function maybeAutoGenerateScene(chat, world, locFull) {
    if (!config.enabled || !config.autoScene || !chat) return;
    var key = makeSceneKey(chat.id, locFull);
    if (memoryUrls.has(key) || pendingJobs.has(key)) return;
    var ctx = currentChatContext();
    generateForKey(key, {
      kind: "scene",
      location: locFull,
      time: (world && world.时间) || "",
      weather: (world && world.天气) || "",
      mood: (world && world.sceneMood) || "",
      context: ctx.excerpt,
      label: locFull
    }).then(function (res) {
      applyImageToDOM("scene", key, locFull, res.url);
    }).catch(function () {
      // Silent fallback to built-in art when ComfyUI is offline
    });
  }

  /* ---------------- Settings Tab Renderer (Decoupled from app-shell.js) ---------------- */
  function renderSettingsTab(host, tabsHtml, helpers) {
    var cfg = getConfig();
    var toast = (helpers && helpers.toast) || function () {};
    var rerender = (helpers && helpers.rerender) || function () {};
    var ckptOptions = availableCheckpoints.length
      ? availableCheckpoints.map(function (c) {
          return '<option value="' + esc(c) + '"' + (c === cfg.checkpoint ? " selected" : "") + '>' + esc(c) + '</option>';
        }).join("")
      : "";

    host.innerHTML = tabsHtml +
      '<form id="st-comfy-form" autocomplete="off">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<span class="card-title">ComfyUI 本地实时画坊（纯前端直连 · 断线无感回退）</span>' +
            '<span class="tag ' + (cfg.enabled ? "is-wax" : "") + '">' + (cfg.enabled ? "已开启" : "未开启") + '</span>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;margin-bottom:10px;cursor:pointer;">' +
            '<input type="checkbox" name="enabled"' + (cfg.enabled ? " checked" : "") + ' />' +
            '<span>启用 ComfyUI 本地实时生图（开启后场景横幅与对话头像显示实时绘景/绘像入口）</span>' +
          '</label>' +
          '<div class="grid-2">' +
            '<div class="field" style="grid-column:1/3;">' +
              '<label>ComfyUI 本地服务地址</label>' +
              '<div style="display:flex;gap:8px;align-items:center;">' +
                '<input name="baseUrl" inputmode="url" value="' + esc(cfg.baseUrl) + '" placeholder="http://127.0.0.1:8188" style="flex:1;" />' +
                '<button class="btn btn-sm" type="button" id="comfy-test-btn">测试连通并拉取模型</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div id="comfy-test-status" class="comfy-status-line" style="margin-top:8px;"' + (lastTestInfo ? (' data-tone="' + (lastTestInfo.ok ? "ok" : "error") + '"') : "") + '>' +
            esc(lastTestInfo ? lastTestInfo.message : "未测试。请确保本机已启动 ComfyUI 并开启 CORS 放行。") +
          '</div>' +
          '<div class="comfy-cors-tip">' +
            '<b>本地直连提示：</b>启动 ComfyUI 时附加 <code>--enable-cors-header "*"</code> 即可从浏览器直连本地 8188 端口；若未开启服务，界面会自动回退至伊瑟利亚内置高清美术资产，绝不白屏。' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><span class="card-title">工作流模式</span><span class="tag">' + (cfg.mode === "custom" ? "自定义 API Workflow JSON" : "内置标准工作流") + '</span></div>' +
          '<div class="comfy-mode-switch">' +
            '<button type="button" class="btn btn-sm ' + (cfg.mode === "builtin" ? "btn-wax" : "") + '" data-comfy-mode="builtin">内置标准工作流（开箱即用）</button>' +
            '<button type="button" class="btn btn-sm ' + (cfg.mode === "custom" ? "btn-wax" : "") + '" data-comfy-mode="custom">自定义 Export (API) JSON</button>' +
          '</div>' +
          '<input type="hidden" name="mode" value="' + esc(cfg.mode) + '" />' +

          '<div id="comfy-builtin-pane"' + (cfg.mode === "builtin" ? "" : " hidden") + '>' +
            '<div class="grid-3">' +
              '<div class="field"><label>架构预设</label><select name="preset" id="comfy-preset-sel">' +
                '<option value="sdxl"' + (cfg.preset === "sdxl" ? " selected" : "") + '>SDXL / Illustrious</option>' +
                '<option value="sd15"' + (cfg.preset === "sd15" ? " selected" : "") + '>SD 1.5</option>' +
                '<option value="flux"' + (cfg.preset === "flux" ? " selected" : "") + '>Flux (CFG 1.0)</option>' +
              '</select></div>' +
              '<div class="field"><label>步数 Steps</label><input type="number" name="steps" min="1" max="80" value="' + esc(cfg.steps) + '" /></div>' +
              '<div class="field"><label>引导 CFG</label><input type="number" name="cfg" step="0.5" min="1" max="20" value="' + esc(cfg.cfg) + '" /></div>' +
            '</div>' +
            '<div class="grid-2" style="margin-top:8px;">' +
              '<div class="field" style="grid-column:1/3;"><label>本地主模型 Checkpoint（可先点上方拉取或手填）</label>' +
                (ckptOptions
                  ? '<select name="checkpoint">' + ckptOptions + '</select>'
                  : '<input name="checkpoint" value="' + esc(cfg.checkpoint) + '" placeholder="如：illustriousXL_v10.safetensors" />') +
              '</div>' +
              '<div class="field"><label>采样器 Sampler</label><input name="sampler" value="' + esc(cfg.sampler) + '" /></div>' +
              '<div class="field"><label>调度器 Scheduler</label><input name="scheduler" value="' + esc(cfg.scheduler) + '" /></div>' +
            '</div>' +
          '</div>' +

          '<div id="comfy-custom-pane"' + (cfg.mode === "custom" ? "" : " hidden") + '>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">' +
              '<label class="btn btn-sm" style="margin:0;">导入 API JSON 文件<input type="file" id="comfy-wf-file" accept=".json,application/json" hidden /></label>' +
              '<button type="button" class="btn btn-sm" id="comfy-fill-template">载入内置模板作为起点</button>' +
              '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;"><input type="checkbox" name="lockCustomSize"' + (cfg.lockCustomSize ? " checked" : "") + ' />保留工作流原尺寸</label>' +
            '</div>' +
            '<textarea name="customWorkflowJson" id="comfy-wf-json" class="comfy-wf-area" placeholder="粘贴 ComfyUI Save (API Format) 导出的 JSON。支持 {{positive}} / {{negative}} / {{seed}} / {{width}} / {{height}} 占位符，留空占位符也会自动溯源注入 CLIP 与 KSampler 节点。">' + esc(cfg.customWorkflowJson) + '</textarea>' +
          '</div>' +

          '<div class="grid-3" style="margin-top:10px;">' +
            '<div class="field"><label>场景宽</label><input type="number" name="sceneWidth" step="64" min="256" max="2048" value="' + esc(cfg.sceneWidth) + '" /></div>' +
            '<div class="field"><label>场景高</label><input type="number" name="sceneHeight" step="64" min="256" max="2048" value="' + esc(cfg.sceneHeight) + '" /></div>' +
            '<div class="field"><label>立绘尺寸（方图）</label><input type="number" name="portraitSize" step="64" min="256" max="1536" value="' + esc(cfg.portraitSize) + '" /></div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><span class="card-title">画风词 · 智能触发 · 缓存管理</span><span class="tag">已缓存 ' + cacheSize() + ' 张</span></div>' +
          '<div class="field" style="margin-bottom:8px;"><label>全局画风前缀（默认钢笔水彩西幻风）</label><input name="stylePrompt" value="' + esc(cfg.stylePrompt) + '" /></div>' +
          '<div class="field" style="margin-bottom:10px;"><label>全局负面词</label><input name="negativePrompt" value="' + esc(cfg.negativePrompt) + '" /></div>' +
          '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:10px;">' +
            '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;cursor:pointer;"><input type="checkbox" name="useLlmPrompt"' + (cfg.useLlmPrompt ? " checked" : "") + ' /><span>优先使用已配置的副/主 LLM 接口将当前剧情转译为英文生图提示词（无接口时自动走内置西幻词典）</span></label>' +
            '<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;cursor:pointer;"><input type="checkbox" name="autoScene"' + (cfg.autoScene ? " checked" : "") + ' /><span>切换新地点且无本地缓存时，后台自动静默生图（不阻塞阅读）</span></label>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button class="btn btn-sm" type="button" id="comfy-test-gen">✦ 试画一张当前场景</button>' +
              '<button class="btn btn-sm" type="button" id="comfy-clear-cache">清空画坊缓存</button>' +
            '</div>' +
            '<button class="btn btn-wax" type="submit">保存 ComfyUI 画坊配置</button>' +
          '</div>' +
          '<div id="comfy-live-preview" class="comfy-preview-box" hidden><img id="comfy-live-img" alt="" /><div class="comfy-preview-meta"><span id="comfy-live-cap"></span></div></div>' +
        '</div>' +
      '</form>';

    var form = host.querySelector("#st-comfy-form");
    var testBtn = host.querySelector("#comfy-test-btn");
    var testStatus = host.querySelector("#comfy-test-status");
    var modeInput = form.elements.mode;
    var builtinPane = host.querySelector("#comfy-builtin-pane");
    var customPane = host.querySelector("#comfy-custom-pane");
    var wfArea = host.querySelector("#comfy-wf-json");

    function readFormPatch() {
      var fd = new FormData(form);
      return {
        enabled: !!fd.get("enabled"),
        baseUrl: String(fd.get("baseUrl") || "").trim(),
        mode: String(fd.get("mode") || "builtin"),
        preset: String(fd.get("preset") || "sdxl"),
        checkpoint: String(fd.get("checkpoint") || "").trim(),
        steps: Number(fd.get("steps")) || DEFAULTS.steps,
        cfg: Number(fd.get("cfg")) || DEFAULTS.cfg,
        sampler: String(fd.get("sampler") || DEFAULTS.sampler).trim(),
        scheduler: String(fd.get("scheduler") || DEFAULTS.scheduler).trim(),
        sceneWidth: Number(fd.get("sceneWidth")) || DEFAULTS.sceneWidth,
        sceneHeight: Number(fd.get("sceneHeight")) || DEFAULTS.sceneHeight,
        portraitSize: Number(fd.get("portraitSize")) || DEFAULTS.portraitSize,
        lockCustomSize: !!fd.get("lockCustomSize"),
        stylePrompt: String(fd.get("stylePrompt") || "").trim(),
        negativePrompt: String(fd.get("negativePrompt") || "").trim(),
        customWorkflowJson: String(fd.get("customWorkflowJson") || ""),
        useLlmPrompt: !!fd.get("useLlmPrompt"),
        autoScene: !!fd.get("autoScene")
      };
    }

    host.querySelectorAll("[data-comfy-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var nextMode = btn.getAttribute("data-comfy-mode");
        modeInput.value = nextMode;
        builtinPane.hidden = nextMode !== "builtin";
        customPane.hidden = nextMode !== "custom";
        host.querySelectorAll("[data-comfy-mode]").forEach(function (b) {
          b.classList.toggle("btn-wax", b === btn);
        });
      });
    });

    var presetSel = host.querySelector("#comfy-preset-sel");
    if (presetSel) {
      presetSel.addEventListener("change", function () {
        var p = PRESET_PARAMS[presetSel.value];
        if (!p) return;
        form.elements.steps.value = p.steps;
        form.elements.cfg.value = p.cfg;
        form.elements.sampler.value = p.sampler;
        form.elements.scheduler.value = p.scheduler;
        form.elements.sceneWidth.value = p.sceneWidth;
        form.elements.sceneHeight.value = p.sceneHeight;
        form.elements.portraitSize.value = p.portraitSize;
      });
    }

    var fileInput = host.querySelector("#comfy-wf-file");
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          wfArea.value = String(reader.result || "");
          toast("已导入工作流 JSON", "已载入 " + f.name + "，点击底部保存后生效。", "success");
        };
        reader.readAsText(f, "utf-8");
      });
    }

    var fillBtn = host.querySelector("#comfy-fill-template");
    if (fillBtn) {
      fillBtn.addEventListener("click", function () {
        var sample = buildBuiltinWorkflow(normalizeConfig(readFormPatch()), {
          kind: "scene",
          positive: "{{positive}}",
          negative: "{{negative}}",
          seed: 0
        });
        sample["5"].inputs.seed = "{{seed}}";
        wfArea.value = JSON.stringify(sample, null, 2);
      });
    }

    testBtn.addEventListener("click", async function () {
      testBtn.disabled = true;
      testStatus.dataset.tone = "";
      testStatus.textContent = "正在探测本地 ComfyUI 服务…";
      try {
        var res = await testConnection(form.elements.baseUrl.value);
        testStatus.dataset.tone = res.ok ? "ok" : "error";
        testStatus.textContent = res.message;
        if (res.ok && res.checkpoints && res.checkpoints.length) {
          saveConfig(readFormPatch());
          rerender();
        }
      } finally {
        testBtn.disabled = false;
      }
    });

    var genBtn = host.querySelector("#comfy-test-gen");
    var liveBox = host.querySelector("#comfy-live-preview");
    var liveImg = host.querySelector("#comfy-live-img");
    var liveCap = host.querySelector("#comfy-live-cap");
    genBtn.addEventListener("click", async function () {
      var patch = readFormPatch();
      if (!validBaseUrl(patch.baseUrl)) {
        testStatus.dataset.tone = "error";
        testStatus.textContent = "请先填写有效的 ComfyUI 地址（如 http://127.0.0.1:8188）。";
        return;
      }
      saveConfig(Object.assign({}, patch, { enabled: true }));
      genBtn.disabled = true;
      testStatus.dataset.tone = "";
      try {
        var ctx = currentChatContext();
        var key = makeSceneKey(ctx.chatId, ctx.locFull);
        var result = await generateForKey(key, {
          kind: "scene",
          location: ctx.locFull,
          time: ctx.world.时间 || "",
          weather: ctx.world.天气 || "",
          context: ctx.excerpt,
          label: ctx.locFull
        }, function (msg) {
          testStatus.textContent = msg;
        });
        liveImg.src = result.url;
        liveCap.textContent = "场景：" + ctx.locFull;
        liveBox.hidden = false;
        testStatus.dataset.tone = "ok";
        testStatus.textContent = "试画成功！已同步应用至当前场景并缓存。";
        applyImageToDOM("scene", key, ctx.locFull, result.url);
      } catch (e) {
        testStatus.dataset.tone = "error";
        testStatus.textContent = String((e && e.message) || e);
      } finally {
        genBtn.disabled = false;
      }
    });

    var clrBtn = host.querySelector("#comfy-clear-cache");
    clrBtn.addEventListener("click", async function () {
      await clearCache();
      toast("已清空画坊缓存", "所有本地生图缓存已清除，已恢复内置美术原画。", "info");
      rerender();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var patch = readFormPatch();
      if (patch.enabled && !validBaseUrl(patch.baseUrl)) {
        testStatus.dataset.tone = "error";
        testStatus.textContent = "请填写完整的 http:// 或 https:// ComfyUI 服务地址。";
        form.elements.baseUrl.focus();
        return;
      }
      if (patch.mode === "custom" && patch.customWorkflowJson.trim()) {
        try {
          injectCustomWorkflow(patch.customWorkflowJson, normalizeConfig(patch), { positive: "test", negative: "", kind: "scene" });
        } catch (err) {
          testStatus.dataset.tone = "error";
          testStatus.textContent = err.message;
          return;
        }
      }
      saveConfig(patch);
      toast("ComfyUI 画坊配置已保存", patch.enabled ? "已开启本地实时生图入口。" : "已保存（当前处于关闭状态）。", "success");
      rerender();
    });
  }

  hydrateCache();

  root.IseriaComfyStudio = {
    DEFAULTS: DEFAULTS,
    getConfig: getConfig,
    saveConfig: saveConfig,
    isEnabled: isEnabled,
    validBaseUrl: validBaseUrl,
    subscribe: subscribe,
    hydrateCache: hydrateCache,
    getCachedUrl: getCachedUrl,
    getCachedMeta: getCachedMeta,
    cacheSize: cacheSize,
    clearCache: clearCache,
    deleteCachedImage: deleteCachedImage,
    makeSceneKey: makeSceneKey,
    makePortraitKey: makePortraitKey,
    buildOfflinePrompt: buildOfflinePrompt,
    buildSmartPrompt: buildSmartPrompt,
    buildWorkflowPayload: buildWorkflowPayload,
    testConnection: testConnection,
    generateForKey: generateForKey,
    resolveSceneOverride: resolveSceneOverride,
    resolvePortraitOverride: resolvePortraitOverride,
    maybeAutoGenerateScene: maybeAutoGenerateScene,
    triggerSceneWorkbench: triggerSceneWorkbench,
    triggerPortraitWorkbench: triggerPortraitWorkbench,
    renderSettingsTab: renderSettingsTab
  };
})(window);
