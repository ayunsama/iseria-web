const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");
const assert = require("assert");

// 1x1 valid PNG binary (golden parchment pixel) for mock ComfyUI /view response
const MOCK_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH,
    args: ["--no-sandbox", "--disable-gpu"]
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    const dir = path.resolve(process.cwd(), "adventure");
    const errors = [];
    const comfyCalls = [];
    let promptSeq = 0;

    page.on("pageerror", (e) => errors.push(e.stack || String(e)));

    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());

      // Mock local ComfyUI HTTP API
      if (url.hostname === "127.0.0.1" && url.port === "8188") {
        comfyCalls.push(req.method() + " " + url.pathname);
        if (url.pathname === "/system_stats") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ devices: [{ name: "Mock RTX 4090 24GB" }] })
          });
        }
        if (url.pathname === "/object_info/CheckpointLoaderSimple") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              CheckpointLoaderSimple: {
                input: {
                  required: {
                    ckpt_name: [["illustriousXL_v10.safetensors", "flux1-dev-fp8.safetensors"]]
                  }
                }
              }
            })
          });
        }
        if (url.pathname === "/prompt" && req.method() === "POST") {
          promptSeq++;
          const body = JSON.parse(req.postData() || "{}");
          assert(body && body.prompt && typeof body.prompt === "object", "ComfyUI /prompt payload must contain workflow graph");
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ prompt_id: "mock-pid-" + promptSeq })
          });
        }
        if (url.pathname.startsWith("/history/")) {
          const pid = decodeURIComponent(url.pathname.slice("/history/".length));
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              [pid]: {
                status: { status_str: "success", completed: true },
                outputs: {
                  "7": {
                    images: [{ filename: "iseria_mock_" + pid + ".png", subfolder: "", type: "output" }]
                  }
                }
              }
            })
          });
        }
        if (url.pathname === "/view") {
          return route.fulfill({
            status: 200,
            contentType: "image/png",
            body: MOCK_PNG
          });
        }
        return route.fulfill({ status: 404, body: "Not found" });
      }

      // Serve local adventure files
      if (url.host !== "test.local") return route.abort();
      const file = path.resolve(dir, "." + decodeURIComponent(url.pathname));
      if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({ path: file });
    });

    await page.goto("https://test.local/index.html");
    await page.waitForFunction(() => window.ST?.store?.state.initialized && window.IseriaMotion && window.IseriaComfyStudio, null, { timeout: 9000 });

    // Seed a story scene with NPC dialogue and options
    await page.evaluate(() => {
      VELLUM.closeCreationGate();
      VELLUM.closeDrawer();
      const st = ST.store;
      const c = st.activeChat();
      const v = ST.initialStatData();
      Object.assign(v.世界, { 当前位置: "阿尔比恩·西境", 当前地点: "河畔酒馆", 天气: "小雨", 时间: "黄昏" });
      const text = "细雨拍打着河畔酒馆的窗棂。\n\n<吟游诗人|微笑>来一杯热麦酒吗，旅人？</吟游诗人>";
      c.variables = v;
      c.messages = [{
        role: "assistant",
        content: text,
        id: "m-comfy-test",
        parsed: { maintext: text, options: ["点一杯热麦酒", "打听遗迹消息", "起身离开"] },
        variablesAfter: structuredClone(v)
      }];
      st.openModal("motionComfyTest");
    });

    await page.waitForSelector(".opt-btn");

    // 1. Motion Choreographer verification
    const motionInit = await page.evaluate(() => ({
      level: window.IseriaMotion.getLevel(),
      attr: document.documentElement.getAttribute("data-motion"),
      hasPill: !!document.querySelector("#bookmark-rail .bm-glide-pill"),
      staggerCount: document.querySelectorAll("#story-options .opt-btn.is-motion-stagger").length
    }));
    assert.strictEqual(motionInit.level, "elegant");
    assert.strictEqual(motionInit.attr, "elegant");
    assert(motionInit.hasPill, "Bookmark glide indicator should exist");
    assert.strictEqual(motionInit.staggerCount, 3, "Option cards should get staggered animation class");

    // Switch motion levels via #readDialog UI
    await page.click("#reading");
    await page.waitForSelector("[data-motion-pick='epic']");
    await page.click("[data-motion-pick='epic']");
    assert.strictEqual(await page.evaluate(() => document.documentElement.getAttribute("data-motion")), "epic");
    assert(await page.evaluate(() => !!document.getElementById("motion-ambient-canvas")), "Epic mode should mount ambient particle canvas");

    await page.click("[data-motion-pick='off']");
    assert.strictEqual(await page.evaluate(() => document.documentElement.getAttribute("data-motion")), "off");

    await page.click("[data-motion-pick='elegant']");
    await page.click("#readDialog form button");

    // Test timeline API and ripple auto-cleanup
    const timelineOk = await page.evaluate(async () => {
      const btn = document.querySelector(".opt-btn");
      window.IseriaMotion.ripple(btn, 0, 0, false);
      const before = btn.querySelectorAll(".iseria-ripple").length;
      const run = window.IseriaMotion.timeline([
        { el: btn, keyframes: [{ opacity: 0.9 }, { opacity: 1 }], duration: 60 }
      ]);
      await run.finished;
      return before;
    });
    assert(timelineOk >= 1, "Ripple element should spawn on interaction");
    await page.waitForTimeout(550);
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll(".iseria-ripple").length), 0, "Ripple elements must clean up");

    // 2. ComfyUI custom workflow parser & graph-traversal unit checks
    const wfCheck = await page.evaluate(() => {
      const cfg = IseriaComfyStudio.getConfig();

      // A) Explicit placeholders
      const tpl = JSON.stringify({
        "2": { class_type: "CLIPTextEncode", inputs: { text: "style, {{positive}}", clip: ["1", 1] } },
        "3": { class_type: "CLIPTextEncode", inputs: { text: "{{negative}}", clip: ["1", 1] } },
        "5": { class_type: "KSampler", inputs: { seed: "{{seed}}", positive: ["2", 0], negative: ["3", 0] } }
      });
      const outA = IseriaComfyStudio.buildWorkflowPayload(
        Object.assign({}, cfg, { mode: "custom", customWorkflowJson: tpl }),
        { kind: "scene", positive: "golden cathedral", negative: "blurry", seed: 4242 }
      );

      // B) Zero-placeholder Flux/FluxGuidance graph traversal
      const fluxGraph = JSON.stringify({
        "10": { class_type: "CLIPTextEncode", inputs: { text: "old prompt", clip: ["1", 1] } },
        "11": { class_type: "FluxGuidance", inputs: { conditioning: ["10", 0], guidance: 3.5 } },
        "12": { class_type: "CLIPTextEncode", inputs: { text: "old neg", clip: ["1", 1] } },
        "13": { class_type: "EmptySD3LatentImage", inputs: { width: 512, height: 512, batch_size: 1 } },
        "14": { class_type: "KSampler", inputs: { seed: 1, positive: ["11", 0], negative: ["12", 0], latent_image: ["13", 0] } }
      });
      const outB = IseriaComfyStudio.buildWorkflowPayload(
        Object.assign({}, cfg, { mode: "custom", customWorkflowJson: fluxGraph, lockCustomSize: false }),
        { kind: "scene", positive: "moonlit harbor", negative: "bad quality", seed: 777, width: 1024, height: 640 }
      );

      // C) Reject non-API UI workflow format cleanly
      let uiErr = "";
      try {
        IseriaComfyStudio.buildWorkflowPayload(
          Object.assign({}, cfg, { mode: "custom", customWorkflowJson: JSON.stringify({ nodes: [], links: [] }) }),
          { kind: "scene", positive: "test" }
        );
      } catch (e) {
        uiErr = e.message;
      }

      return {
        aPos: outA["2"].inputs.text,
        aNeg: outA["3"].inputs.text,
        aSeed: outA["5"].inputs.seed,
        bPos: outB["10"].inputs.text,
        bNeg: outB["12"].inputs.text,
        bSeed: outB["14"].inputs.seed,
        bW: outB["13"].inputs.width,
        uiErr
      };
    });
    assert.strictEqual(wfCheck.aPos, "style, golden cathedral");
    assert.strictEqual(wfCheck.aNeg, "blurry");
    assert.strictEqual(wfCheck.aSeed, 4242);
    assert.strictEqual(wfCheck.bPos, "moonlit harbor");
    assert.strictEqual(wfCheck.bNeg, "bad quality");
    assert.strictEqual(wfCheck.bSeed, 777);
    assert.strictEqual(wfCheck.bW, 1024);
    assert(wfCheck.uiErr.includes("Save (API Format)"), "Non-API workflow JSON should give clear guidance");

    // 3. ComfyUI Settings UI: test connection, fetch checkpoints, enable & save
    await page.click("#btn-open-settings");
    await page.waitForSelector("[data-stab='comfy']");
    await page.click("[data-stab='comfy']");
    await page.waitForSelector("#comfy-test-btn");
    await page.click("#comfy-test-btn");
    await page.waitForFunction(() => {
      const el = document.getElementById("comfy-test-status");
      return el && el.dataset.tone === "ok" && el.textContent.includes("Mock RTX 4090");
    }, null, { timeout: 6000 });

    await page.check("#st-comfy-form input[name='enabled']");
    await page.click("#st-comfy-form button[type='submit']");
    await page.click("#modal-close");

    // 4. Trigger live scene generation from #placeLine chip
    await page.waitForSelector("#placeLine .comfy-chip");
    await page.click("#placeLine .comfy-chip");
    await page.waitForSelector("#cw-run");
    await page.click("#cw-run");
    await page.waitForFunction(() => {
      const el = document.getElementById("cw-status");
      return el && el.dataset.tone === "ok" && el.textContent.includes("生图完成");
    }, null, { timeout: 8000 });
    assert(await page.evaluate(() => document.getElementById("landscape").src.startsWith("blob:")), "Scene backdrop should switch to ComfyUI blob URL");

    // Revert back to built-in art
    await page.click("#modal-close");
    await page.click("#placeLine .comfy-chip");
    await page.waitForSelector("#cw-revert");
    await page.click("#cw-revert");
    await page.waitForFunction(() => !document.getElementById("landscape").src.startsWith("blob:"), null, { timeout: 5000 });
    await page.click("#modal-close");

    // 5. Trigger live character portrait generation from dialogue avatar badge
    await page.waitForSelector(".comfy-av-btn");
    await page.click(".comfy-av-btn");
    await page.waitForSelector("#cw-run");
    await page.click("#cw-run");
    await page.waitForFunction(() => {
      const el = document.getElementById("cw-status");
      return el && el.dataset.tone === "ok" && el.textContent.includes("生图完成");
    }, null, { timeout: 8000 });
    assert(await page.evaluate(() => document.querySelector(".dlg-av").src.startsWith("blob:")), "Dialogue avatar should switch to ComfyUI blob URL");
    await page.click("#modal-close");

    // 6. Verify mobile layout integrity with ComfyUI controls enabled
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobileOk = await page.evaluate(() => document.body.scrollWidth <= window.innerWidth);
    assert(mobileOk, "390px mobile viewport must not overflow horizontally with ComfyUI chip enabled");

    assert(comfyCalls.includes("POST /prompt"), "Mock ComfyUI /prompt should have been called");
    assert.deepStrictEqual(errors, [], "No uncaught page errors expected");
    console.log("PASS motion-and-comfyui:", { comfyCallsCount: comfyCalls.length, mobileOk });
  } finally {
    await browser.close();
  }
})();
