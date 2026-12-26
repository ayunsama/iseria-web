/* ============================================================
   Iseria Motion Choreographer (Pure Web Runtime)
   Deterministic timeline choreography, sliding bookmark pill,
   tactile wax-seal/gold-foil ripples, staggered option reveals,
   scene transition cues, and lightweight ambient Canvas particles.
   ============================================================ */
(function (root) {
  "use strict";

  var STORAGE_KEY = "iseria.motion.level";
  var LEVELS = ["off", "elegant", "epic"];
  var LEVEL_LABELS = { off: "关闭", elegant: "典雅", epic: "史诗" };

  var level = "elegant";
  var reducedMotionQuery = typeof root.matchMedia === "function"
    ? root.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  var pillEl = null;
  var ambientCanvas = null;
  var ambientCtx = null;
  var ambientRaf = 0;
  var ambientParticles = [];
  var ambientMode = "";
  var initialized = false;
  var railRaf = 0;

  function loadStoredLevel() {
    try {
      var saved = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (LEVELS.indexOf(saved) >= 0) return saved;
    } catch (_) {}
    if (reducedMotionQuery && reducedMotionQuery.matches) return "off";
    return "elegant";
  }

  function getLevel() {
    return level;
  }

  function isEnabled() {
    return level !== "off";
  }

  function setLevel(next, persist) {
    if (LEVELS.indexOf(next) < 0) next = "elegant";
    level = next;
    document.documentElement.setAttribute("data-motion", level);
    if (persist !== false) {
      try { root.localStorage && root.localStorage.setItem(STORAGE_KEY, level); } catch (_) {}
    }
    syncMotionPills();
    syncRailIndicator(true);
    if (level === "epic") startAmbient();
    else stopAmbient();
    return level;
  }

  /**
   * Deterministic timeline choreographer (HyperFrames-inspired sequential/staggered steps).
   * Each step: { el, keyframes, duration, delay, easing, fill }
   */
  function timeline(steps) {
    if (!isEnabled() || !Array.isArray(steps) || !steps.length) {
      return { cancel: function () {}, finished: Promise.resolve() };
    }
    var anims = [];
    var promises = [];
    var cursor = 0;
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      if (!s || !s.el || typeof s.el.animate !== "function") continue;
      var startAt = s.at != null ? Number(s.at) : cursor + (Number(s.delay) || 0);
      var dur = Math.max(16, Number(s.duration) || 260);
      try {
        var anim = s.el.animate(s.keyframes, {
          duration: dur,
          delay: Math.max(0, startAt),
          easing: s.easing || "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: s.fill || "both"
        });
        anims.push(anim);
        if (anim.finished) promises.push(anim.finished.catch(function () {}));
      } catch (_) {}
      cursor = Math.max(cursor, startAt + (s.overlap ? dur * 0.35 : dur));
    }
    return {
      cancel: function () {
        anims.forEach(function (a) { try { a.cancel(); } catch (_) {} });
      },
      finished: Promise.all(promises)
    };
  }

  function pulse(el, kind) {
    if (!isEnabled() || !el || typeof el.animate !== "function") return;
    var scaleTo = kind === "strong" ? 1.035 : 1.018;
    try {
      el.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(" + scaleTo + ")" },
          { transform: "scale(1)" }
        ],
        { duration: 220, easing: "cubic-bezier(0.34, 1.42, 0.64, 1)" }
      );
    } catch (_) {}
  }

  function spawnRipple(target, clientX, clientY, isWax) {
    if (!isEnabled() || !target || !target.isConnected) return;
    var rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var x = clientX ? clientX - rect.left : rect.width / 2;
    var y = clientY ? clientY - rect.top : rect.height / 2;
    var size = Math.max(rect.width, rect.height) * 0.85;
    var dot = document.createElement("span");
    dot.className = "iseria-ripple" + (isWax ? " is-wax" : "");
    dot.style.width = size + "px";
    dot.style.height = size + "px";
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    target.appendChild(dot);
    setTimeout(function () {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
    }, 480);
  }

  /* ---------------- Sliding Bookmark Rail Indicator ---------------- */
  function ensureRailPill() {
    var rail = document.getElementById("bookmark-rail");
    if (!rail) return null;
    if (pillEl && pillEl.isConnected) return pillEl;
    pillEl = document.createElement("div");
    pillEl.className = "bm-glide-pill";
    pillEl.setAttribute("aria-hidden", "true");
    rail.insertBefore(pillEl, rail.firstChild);
    return pillEl;
  }

  function syncRailIndicator(immediate) {
    cancelAnimationFrame(railRaf);
    railRaf = requestAnimationFrame(function () {
      var rail = document.getElementById("bookmark-rail");
      var pill = ensureRailPill();
      if (!rail || !pill) return;
      if (!isEnabled()) {
        pill.style.opacity = "0";
        return;
      }
      var active = rail.querySelector(".bm-btn.is-active");
      if (!active) {
        pill.style.opacity = "0";
        return;
      }
      var compact = root.innerWidth <= 1024;
      if (immediate) pill.style.transition = "none";
      if (compact) {
        pill.style.width = Math.max(36, active.offsetWidth) + "px";
        pill.style.height = Math.max(32, active.offsetHeight) + "px";
        pill.style.transform = "translate3d(" + active.offsetLeft + "px, 0, 0)";
      } else {
        pill.style.width = Math.max(36, active.offsetWidth) + "px";
        pill.style.height = Math.max(38, active.offsetHeight) + "px";
        pill.style.transform = "translate3d(0, " + active.offsetTop + "px, 0)";
      }
      pill.style.opacity = "1";
      if (immediate) {
        pill.getBoundingClientRect();
        pill.style.transition = "";
      }
    });
  }

  /* ---------------- Ambient Canvas Particles (Epic Mode) ---------------- */
  function detectAmbientMode() {
    var pane = document.querySelector(".story-pane");
    if (!pane) return "gold";
    var w = pane.dataset.weather || "";
    var h = pane.dataset.hour || "";
    if (w === "snow") return "snow";
    if (w === "rain") return "rain";
    if (h === "dusk") return "embers";
    return "gold";
  }

  function seedParticles(width, height, mode) {
    var count = mode === "rain" ? 42 : (mode === "snow" ? 36 : 24);
    var out = [];
    for (var i = 0; i < count; i++) {
      out.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: mode === "rain" ? 1.1 : (mode === "snow" ? 1.4 + Math.random() * 2.2 : 1.0 + Math.random() * 1.9),
        vx: mode === "rain" ? -2.2 - Math.random() * 1.2 : (mode === "snow" ? -0.45 + Math.random() * 0.9 : (Math.random() - 0.5) * 0.32),
        vy: mode === "rain" ? 7.5 + Math.random() * 4.5 : (mode === "snow" ? 0.65 + Math.random() * 1.15 : -0.2 - Math.random() * 0.45),
        alpha: 0.16 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2
      });
    }
    return out;
  }

  function ensureAmbientCanvas() {
    var pane = document.querySelector(".story-pane");
    if (!pane) return null;
    if (ambientCanvas && ambientCanvas.isConnected) return ambientCanvas;
    ambientCanvas = document.createElement("canvas");
    ambientCanvas.id = "motion-ambient-canvas";
    ambientCanvas.setAttribute("aria-hidden", "true");
    pane.insertBefore(ambientCanvas, pane.firstChild);
    ambientCtx = ambientCanvas.getContext("2d");
    return ambientCanvas;
  }

  function resizeAmbientCanvas() {
    if (!ambientCanvas) return;
    var pane = ambientCanvas.parentElement;
    if (!pane) return;
    var w = Math.max(1, Math.floor(pane.clientWidth));
    var h = Math.max(1, Math.floor(pane.clientHeight));
    if (ambientCanvas.width !== w || ambientCanvas.height !== h) {
      ambientCanvas.width = w;
      ambientCanvas.height = h;
      ambientMode = detectAmbientMode();
      ambientParticles = seedParticles(w, h, ambientMode);
    }
  }

  function startAmbient() {
    if (level !== "epic") return;
    if (!ensureAmbientCanvas() || !ambientCtx) return;
    resizeAmbientCanvas();
    if (ambientRaf) return;
    var lastTime = performance.now();
    function tick(now) {
      if (level !== "epic" || !ambientCanvas || !ambientCanvas.isConnected) {
        ambientRaf = 0;
        return;
      }
      if (document.hidden) {
        ambientRaf = requestAnimationFrame(tick);
        return;
      }
      var dt = Math.min(34, now - lastTime) / 16.67;
      lastTime = now;
      var nextMode = detectAmbientMode();
      if (nextMode !== ambientMode) {
        ambientMode = nextMode;
        ambientParticles = seedParticles(ambientCanvas.width, ambientCanvas.height, ambientMode);
      }
      var w = ambientCanvas.width;
      var h = ambientCanvas.height;
      var ctx = ambientCtx;
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < ambientParticles.length; i++) {
        var p = ambientParticles[i];
        p.phase += 0.025 * dt;
        p.x += (p.vx + (ambientMode === "snow" ? Math.sin(p.phase) * 0.35 : 0)) * dt;
        p.y += p.vy * dt;

        if (p.y > h + 12) { p.y = -8; p.x = Math.random() * w; }
        if (p.y < -12) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x > w + 12) p.x = -8;
        if (p.x < -12) p.x = w + 8;

        var flicker = ambientMode === "gold" || ambientMode === "embers"
          ? (0.65 + 0.35 * Math.sin(p.phase * 1.4))
          : 1;
        ctx.globalAlpha = p.alpha * flicker;

        if (ambientMode === "rain") {
          ctx.strokeStyle = "rgba(198, 228, 240, 0.72)";
          ctx.lineWidth = p.r;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 14);
          ctx.stroke();
        } else {
          ctx.fillStyle = ambientMode === "snow"
            ? "#f2f8ff"
            : (ambientMode === "embers" ? "#f49f5a" : "#ebd196");
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ambientRaf = requestAnimationFrame(tick);
    }
    ambientRaf = requestAnimationFrame(tick);
  }

  function stopAmbient() {
    if (ambientRaf) {
      cancelAnimationFrame(ambientRaf);
      ambientRaf = 0;
    }
    if (ambientCtx && ambientCanvas) {
      ambientCtx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    }
  }

  /* ---------------- Reading Dialog Integration ---------------- */
  function injectMotionControlsIntoReadDialog() {
    var dlg = document.getElementById("readDialog");
    if (!dlg || dlg.querySelector("#motion-level-group")) return;
    var details = dlg.querySelector("details");
    var wrap = document.createElement("div");
    wrap.className = "motion-row";
    wrap.id = "motion-level-group";
    wrap.innerHTML =
      '<div class="motion-row-head"><span>交互动效强度</span><small id="motion-level-label"></small></div>' +
      '<div class="motion-pills">' +
        '<button type="button" data-motion-pick="off">关闭</button>' +
        '<button type="button" data-motion-pick="elegant">典雅</button>' +
        '<button type="button" data-motion-pick="epic">史诗</button>' +
      '</div>';
    if (details) dlg.insertBefore(wrap, details);
    else dlg.appendChild(wrap);
    wrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest("[data-motion-pick]");
      if (!btn) return;
      setLevel(btn.getAttribute("data-motion-pick"), true);
    });
    syncMotionPills();
  }

  function syncMotionPills() {
    var lbl = document.getElementById("motion-level-label");
    if (lbl) lbl.textContent = LEVEL_LABELS[level] || level;
    document.querySelectorAll("[data-motion-pick]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-motion-pick") === level));
    });
  }

  /* ---------------- Observers for Story, Options, Pane, Modal, Scene ---------------- */
  function bindObservers() {
    var scrollEl = document.getElementById("story-scroll");
    if (scrollEl) {
      var lastFloorCount = scrollEl.querySelectorAll(".floor-card").length;
      new MutationObserver(function () {
        if (!isEnabled()) return;
        var cards = scrollEl.querySelectorAll(".floor-card:not(#live-floor)");
        if (cards.length && cards.length !== lastFloorCount) {
          var latest = cards[cards.length - 1];
          if (latest && !latest.classList.contains("has-battle")) {
            latest.classList.remove("is-motion-enter");
            void latest.offsetWidth;
            latest.classList.add("is-motion-enter");
          }
        }
        lastFloorCount = cards.length;
      }).observe(scrollEl, { childList: true });
    }

    var optEl = document.getElementById("story-options");
    if (optEl) {
      new MutationObserver(function () {
        if (!isEnabled()) return;
        var btns = optEl.querySelectorAll(".opt-btn");
        btns.forEach(function (b, idx) {
          b.style.setProperty("--stagger-i", String(Math.min(idx, 6)));
          b.classList.add("is-motion-stagger");
        });
      }).observe(optEl, { childList: true });
    }

    var cpBody = document.getElementById("cp-body");
    var cpTitle = document.getElementById("cp-title");
    if (cpBody && cpTitle) {
      var lastPaneTitle = cpTitle.textContent || "";
      var paneSwapTimer = 0;
      new MutationObserver(function () {
        var nextTitle = cpTitle.textContent || "";
        if (nextTitle === lastPaneTitle) return;
        lastPaneTitle = nextTitle;
        syncRailIndicator(false);
        if (!isEnabled()) return;
        clearTimeout(paneSwapTimer);
        cpBody.classList.remove("is-motion-swap");
        void cpBody.offsetWidth;
        cpBody.classList.add("is-motion-swap");
        paneSwapTimer = setTimeout(function () {
          cpBody.classList.remove("is-motion-swap");
        }, 320);
      }).observe(cpTitle, { childList: true, characterData: true, subtree: true });
    }

    var paneEl = document.getElementById("companion-pane");
    if (paneEl) {
      var lastHidden = paneEl.hidden;
      var paneOpenTimer = 0;
      new MutationObserver(function () {
        syncRailIndicator(false);
        var nowHidden = paneEl.hidden;
        if (nowHidden === lastHidden) return;
        lastHidden = nowHidden;
        if (!isEnabled()) return;
        clearTimeout(paneOpenTimer);
        if (!nowHidden) {
          paneEl.classList.remove("is-motion-open");
          void paneEl.offsetWidth;
          paneEl.classList.add("is-motion-open");
          paneOpenTimer = setTimeout(function () {
            paneEl.classList.remove("is-motion-open");
          }, 280);
        } else {
          paneEl.classList.remove("is-motion-open");
        }
      }).observe(paneEl, { attributes: true, attributeFilter: ["hidden"] });
    }

    var modalMask = document.getElementById("modal-mask");
    if (modalMask) {
      var lastModalHidden = modalMask.hidden;
      var modalOpenTimer = 0;
      new MutationObserver(function () {
        var nowHidden = modalMask.hidden;
        if (nowHidden === lastModalHidden) return;
        lastModalHidden = nowHidden;
        if (!isEnabled()) return;
        clearTimeout(modalOpenTimer);
        if (!nowHidden) {
          modalMask.classList.remove("is-motion-open");
          void modalMask.offsetWidth;
          modalMask.classList.add("is-motion-open");
          modalOpenTimer = setTimeout(function () {
            modalMask.classList.remove("is-motion-open");
          }, 320);
        } else {
          modalMask.classList.remove("is-motion-open");
        }
      }).observe(modalMask, { attributes: true, attributeFilter: ["hidden"] });
    }

    var storyPane = document.querySelector(".story-pane");
    if (storyPane) {
      new MutationObserver(function () {
        var landscape = document.getElementById("landscape");
        if (landscape && isEnabled()) {
          landscape.classList.remove("is-scene-swap");
          void landscape.offsetWidth;
          landscape.classList.add("is-scene-swap");
        }
      }).observe(storyPane, { attributes: true, attributeFilter: ["data-scene"] });
    }

    var rail = document.getElementById("bookmark-rail");
    if (rail) {
      new MutationObserver(function () {
        syncRailIndicator(false);
      }).observe(rail, { subtree: true, attributes: true, attributeFilter: ["class"] });
    }
  }

  function bindGlobalRipples() {
    document.addEventListener("pointerdown", function (ev) {
      if (!isEnabled()) return;
      var target = ev.target && ev.target.closest("#story-options .opt-btn, .btn-wax, .hero-whisper-card");
      if (!target || target.disabled) return;
      var isWax = target.classList.contains("btn-wax");
      spawnRipple(target, ev.clientX, ev.clientY, isWax);
    }, { passive: true });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    level = loadStoredLevel();
    document.documentElement.setAttribute("data-motion", level);
    ensureRailPill();
    injectMotionControlsIntoReadDialog();
    bindObservers();
    bindGlobalRipples();
    syncRailIndicator(true);
    if (level === "epic") startAmbient();

    root.addEventListener("resize", function () {
      syncRailIndicator(true);
      resizeAmbientCanvas();
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && level === "epic") startAmbient();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  root.IseriaMotion = {
    LEVELS: LEVELS,
    LEVEL_LABELS: LEVEL_LABELS,
    getLevel: getLevel,
    setLevel: setLevel,
    isEnabled: isEnabled,
    timeline: timeline,
    pulse: pulse,
    ripple: spawnRipple,
    syncRail: syncRailIndicator
  };
})(window);
