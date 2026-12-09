(function () {
  "use strict";

  var stageRoot = document.getElementById("anim-stage");
  var canvas = document.getElementById("pipeline-canvas");
  if (!stageRoot || !canvas) return;

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var playBtn = stageRoot.querySelector("[data-anim-toggle]");
  var stepBtns = Array.prototype.slice.call(stageRoot.querySelectorAll("[data-anim-step]"));
  var captionEl = stageRoot.querySelector("[data-anim-caption]");
  var stageLabelEl = stageRoot.querySelector("[data-anim-stage-label]");
  var metricParamsEl = stageRoot.querySelector("[data-metric='params']");
  var metricExpertsEl = stageRoot.querySelector("[data-metric='experts']");
  var metricBpwEl = stageRoot.querySelector("[data-metric='bpw']");
  var metricSizeEl = stageRoot.querySelector("[data-metric='size']");

  var STAGES = [
    {
      id: 0,
      title: "01 · Large MoE Model (40 layers · 256 experts)",
      caption: "Each generated token traverses all 40 layers. At every layer, the router picks top-8 of 256 experts while 70 GB sits in memory.",
      params: 35.0,
      experts: 256,
      bpw: 16.0,
      sizeGb: 70.0,
      tokenIntervalMs: 1150,
      durationMs: 4800
    },
    {
      id: 1,
      title: "02 · Pruned Small MoE (Streaming Weight Surgery)",
      caption: "Unused experts are sliced away across all layers. The 48 highest-hit experts reorder and compact into a dense 8×6 grid.",
      params: 9.0,
      experts: 48,
      bpw: 16.0,
      sizeGb: 18.0,
      tokenIntervalMs: 900,
      durationMs: 4800
    },
    {
      id: 2,
      title: "03 · Healing Training (LoRA + Router + PLE)",
      caption: "A brief H100 healing pass sweeps layer-by-layer to realign router gates and pruned experts, restoring coherent next-token predictions.",
      params: 9.0,
      experts: 48,
      bpw: 16.0,
      sizeGb: 18.0,
      tokenIntervalMs: 850,
      durationMs: 4300
    },
    {
      id: 3,
      title: "04 · Ternary Quantization (~1.7 bits/weight)",
      caption: "A quantization pass compresses 16-bit floats into ternary {-1, 0, +1} states across all 40 layers, cutting memory down to ~1.9 GB.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      tokenIntervalMs: 780,
      durationMs: 4800
    },
    {
      id: 4,
      title: "05 · Quantization Training (KL-QAT Distillation)",
      caption: "Teacher logits guide the 1.7 bpw quantized layers so every token distribution matches the unquantized model without extra VRAM.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      tokenIntervalMs: 700,
      durationMs: 4300
    },
    {
      id: 5,
      title: "06 · Target Achieved (Edge Token Generation < 2 GB)",
      caption: "Autoregressive generation runs smoothly token-by-token inside a 2 GB edge GPU: 35B MoE compressed to 1.9 GB at 1.7 bits/weight.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      tokenIntervalMs: 520,
      durationMs: 4800
    }
  ];

  var GENERATED_WORDS = ["Sparse", "MoE", "runs", "coherent", "at", "1.7bpw", "in", "1.9GB", "VRAM."];
  var LAYER_LABELS = ["L1", "L10", "L20", "L30", "L40"];

  // Deterministic selection of 48 high-hit experts out of 256 (16x16)
  var KEPT_SET = {};
  var KEPT_LIST = [];
  (function initKeptExperts() {
    var scored = [];
    for (var i = 0; i < 256; i++) {
      var r = Math.floor(i / 16);
      var c = i % 16;
      var h = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      var frac = h - Math.floor(h);
      var centerBias = 1.0 - (Math.abs(r - 7.5) + Math.abs(c - 7.5)) / 22.0;
      scored.push({ idx: i, score: frac * 0.72 + centerBias * 0.28 });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    for (var k = 0; k < 48; k++) {
      var idx = scored[k].idx;
      KEPT_SET[idx] = k;
      KEPT_LIST.push(idx);
    }
  })();

  var TERNARY_STATES = [];
  for (var t = 0; t < 48; t++) {
    var v = Math.sin(t * 7.31 + 1.9);
    TERNARY_STATES.push(v > 0.25 ? 1 : (v < -0.25 ? -1 : 0));
  }

  var state = {
    playing: true,
    stageIdx: 0,
    stageElapsed: 0,
    globalTime: 0,
    lastFrame: null,
    dispParams: STAGES[0].params,
    dispExperts: STAGES[0].experts,
    dispBpw: STAGES[0].bpw,
    dispSize: STAGES[0].sizeGb,
    morphCompact: 0,
    quantProgress: 0,
    // Autoregressive token state
    tokenTimer: 0,
    emittedCount: 2,
    activePulses: [], // { phase: 0..1, routes: [8 expert indices], wordIdx }
    flashLmHead: 0,
    expertHeat: new Float32Array(256)
  };

  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    state.playing = false;
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function getPalette() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) {
      return {
        isDark: true,
        bg: "#0e1525",
        bgRadial: "rgba(96, 165, 250, 0.08)",
        surface: "#172135",
        surfaceElevated: "#1e2c46",
        border: "#2a3a56",
        borderStrong: "#43597e",
        ink: "#f3f1eb",
        inkMuted: "#98a8c2",
        accent: "#6ea8fe",
        accentGlow: "rgba(110, 168, 254, 0.32)",
        amber: "#f5b855",
        amberGlow: "rgba(245, 184, 85, 0.34)",
        green: "#56d69a",
        greenGlow: "rgba(86, 214, 154, 0.30)",
        cellCold: "#1a2438",
        cellWarm: "#2c4c8a",
        cellHot: "#6ea8fe"
      };
    }
    return {
      isDark: false,
      bg: "#f8f6f0",
      bgRadial: "rgba(30, 66, 159, 0.06)",
      surface: "#efeae0",
      surfaceElevated: "#e6e0d3",
      border: "#dad3c4",
      borderStrong: "#b0a795",
      ink: "#172033",
      inkMuted: "#596173",
      accent: "#1e429f",
      accentGlow: "rgba(30, 66, 159, 0.24)",
      amber: "#b45309",
      amberGlow: "rgba(180, 83, 9, 0.26)",
      green: "#0f766e",
      greenGlow: "rgba(15, 118, 110, 0.24)",
      cellCold: "#e3ddd0",
      cellWarm: "#9bb1dc",
      cellHot: "#1e429f"
    };
  }

  var palette = getPalette();

  var observer = new MutationObserver(function () {
    palette = getPalette();
    draw();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function syncControls() {
    if (playBtn) {
      playBtn.textContent = state.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
    }
    var st = STAGES[state.stageIdx];
    if (stageLabelEl) stageLabelEl.textContent = st.title;
    if (captionEl) captionEl.textContent = st.caption;
    for (var i = 0; i < stepBtns.length; i++) {
      var btn = stepBtns[i];
      var idx = parseInt(btn.getAttribute("data-anim-step"), 10);
      btn.classList.toggle("is-active", idx === state.stageIdx);
      btn.classList.toggle("is-done", idx < state.stageIdx);
      btn.setAttribute("aria-current", idx === state.stageIdx ? "step" : "false");
    }
  }

  function updateMetricsText() {
    if (metricParamsEl) metricParamsEl.textContent = state.dispParams.toFixed(1).replace(".0", "") + "B";
    if (metricExpertsEl) metricExpertsEl.textContent = Math.round(state.dispExperts) + " / layer";
    if (metricBpwEl) metricBpwEl.textContent = state.dispBpw.toFixed(1) + " bpw";
    if (metricSizeEl) metricSizeEl.textContent = state.dispSize.toFixed(1) + " GB";
  }

  function pickTop8Routes() {
    var chosen = [];
    var used = {};
    while (chosen.length < 8) {
      var candidate;
      if (state.stageIdx === 0 && Math.random() < 0.16) {
        candidate = Math.floor(Math.random() * 256);
      } else {
        candidate = KEPT_LIST[Math.floor(Math.random() * KEPT_LIST.length)];
      }
      if (!used[candidate]) {
        used[candidate] = true;
        chosen.push(candidate);
      }
    }
    return chosen;
  }

  function spawnTokenPulse() {
    var routes = pickTop8Routes();
    state.activePulses.push({
      progress: 0,
      speed: state.stageIdx === 5 ? 0.72 : (state.stageIdx >= 1 ? 0.56 : 0.44),
      routes: routes,
      emitted: false
    });
  }

  function jumpToStage(idx) {
    state.stageIdx = idx;
    state.stageElapsed = 0;
    var st = STAGES[idx];
    state.dispParams = st.params;
    state.dispExperts = st.experts;
    state.dispBpw = st.bpw;
    state.dispSize = st.sizeGb;
    state.morphCompact = idx >= 1 ? 1 : 0;
    state.quantProgress = idx >= 3 ? 1 : 0;
    if (state.activePulses.length === 0) {
      spawnTokenPulse();
      state.activePulses[0].progress = 0.52;
    }
    syncControls();
    updateMetricsText();
    draw();
  }

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      state.playing = !state.playing;
      state.lastFrame = null;
      syncControls();
    });
  }

  for (var b = 0; b < stepBtns.length; b++) {
    stepBtns[b].addEventListener("click", function () {
      var idx = parseInt(this.getAttribute("data-anim-step"), 10);
      jumpToStage(idx);
    });
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(300, Math.round(rect.width));
    var h = w < 440 ? 500 : 510;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + "px";
    }
  }

  function drawRoundedRect(x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawGlowCircle(x, y, r, color, glowColor) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
    g.addColorStop(0, glowColor);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function draw() {
    resizeCanvas();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = canvas.width / dpr;
    var H = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    // Cinematic backdrop with subtle centered spotlight
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    var spot = ctx.createRadialGradient(W / 2, 235, 10, W / 2, 235, Math.max(W, H) * 0.55);
    spot.addColorStop(0, palette.bgRadial);
    spot.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    var padX = W < 420 ? 14 : 26;
    var innerW = W - padX * 2;
    var centerX = W / 2;

    var morph = easeInOutCubic(state.morphCompact);
    var quant = easeInOutCubic(state.quantProgress);

    // Vertical layout anchors
    var promptY = 22;
    var layersY = 58;
    var routerY = 128;
    var matrixTop = 152;
    var matrixH = 166;
    var lmHeadY = 344;
    var outputY = 382;
    var quantY = 420;
    var vramY = 468;

    // ---------------------------------------------------------
    // 1. AUTOREGRESSIVE PROMPT + TOKEN STREAM TOP BAR
    // ---------------------------------------------------------
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = palette.inkMuted;
    ctx.fillText('AUTOREGRESSIVE LOOP · INPUT CONTEXT + GENERATED TOKENS', centerX, promptY);

    // ---------------------------------------------------------
    // 2. TRANSFORMER LAYER STACK (L1 -> L10 -> L20 -> L30 -> L40)
    // ---------------------------------------------------------
    var layerCount = LAYER_LABELS.length;
    var layerGap = W < 420 ? 6 : 10;
    var totalLayerW = Math.min(innerW, 430);
    var layerStartX = centerX - totalLayerW / 2;
    var layerBoxW = (totalLayerW - layerGap * (layerCount - 1)) / layerCount;
    var layerBoxH = 26;

    // Determine which layer is currently lit by the leading token pulse
    var activeLayerIdx = -1;
    for (var p = 0; p < state.activePulses.length; p++) {
      var pr = state.activePulses[p].progress;
      if (pr < 0.28) {
        activeLayerIdx = Math.min(layerCount - 1, Math.floor((pr / 0.28) * layerCount));
      } else if (pr < 0.78) {
        activeLayerIdx = 2; // L20 zoomed into Active Layer below
      }
    }

    // Subtle connector line behind layers
    ctx.beginPath();
    ctx.moveTo(layerStartX + layerBoxW / 2, layersY + layerBoxH / 2);
    ctx.lineTo(layerStartX + totalLayerW - layerBoxW / 2, layersY + layerBoxH / 2);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    for (var li = 0; li < layerCount; li++) {
      var lx = layerStartX + li * (layerBoxW + layerGap);
      var isZoomed = li === 2; // L20 expanded below
      var isLit = li === activeLayerIdx;

      drawRoundedRect(lx, layersY, layerBoxW, layerBoxH, 5);
      ctx.fillStyle = isLit ? palette.accent : (isZoomed ? palette.surfaceElevated : palette.surface);
      ctx.fill();
      ctx.lineWidth = isZoomed ? 1.4 : 1;
      ctx.strokeStyle = isLit ? palette.accent : (isZoomed ? palette.accent : palette.borderStrong);
      ctx.stroke();

      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = isLit ? (palette.isDark ? "#0e1525" : "#ffffff") : palette.ink;
      ctx.textAlign = "center";
      ctx.fillText(LAYER_LABELS[li], lx + layerBoxW / 2, layersY + 16.5);
    }

    // Zoom funnel lines from L20 down to Expanded Active Layer
    var l20CenterX = layerStartX + 2 * (layerBoxW + layerGap) + layerBoxW / 2;
    ctx.beginPath();
    ctx.moveTo(l20CenterX - layerBoxW * 0.35, layersY + layerBoxH);
    ctx.lineTo(centerX - 96, routerY - 14);
    ctx.moveTo(l20CenterX + layerBoxW * 0.35, layersY + layerBoxH);
    ctx.lineTo(centerX + 96, routerY - 14);
    ctx.strokeStyle = palette.border;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // ---------------------------------------------------------
    // 3. EXPANDED ACTIVE LAYER: ROUTER + EXPERT MATRIX (16x16 -> 8x6)
    // ---------------------------------------------------------
    var routerW = Math.min(238, innerW * 0.78);
    var routerH = 24;
    drawRoundedRect(centerX - routerW / 2, routerY - routerH / 2, routerW, routerH, 5);
    ctx.fillStyle = palette.surfaceElevated;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = state.stageIdx === 2 ? palette.green : palette.borderStrong;
    ctx.stroke();

    ctx.font = '600 9.8px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.ink;
    ctx.textAlign = "center";
    var routerLabel = state.stageIdx === 0
      ? "LAYER ROUTER · TOP-8 / 256 EXPERTS"
      : (state.stageIdx === 2
        ? "HEALING · ROUTER + LORA ALIGN"
        : (state.stageIdx === 4 ? "KL-QAT · LOGIT ALIGNMENT" : "LAYER ROUTER · TOP-8 / 48 EXPERTS"));
    ctx.fillText(routerLabel, centerX, routerY + 3.5);

    var bigW = Math.min(innerW * 0.84, 240);
    var bigH = 152;
    var smallW = Math.min(innerW * 0.74, 220);
    var smallH = 142;

    var grid16X = centerX - bigW / 2;
    var grid16Y = matrixTop + (matrixH - bigH) / 2;
    var cell16W = bigW / 16;
    var cell16H = bigH / 16;

    var grid8X = centerX - smallW / 2;
    var grid8Y = matrixTop + (matrixH - smallH) / 2;
    var cell8W = smallW / 8;
    var cell8H = smallH / 6;

    var frameX = lerp(grid16X, grid8X, morph) - 8;
    var frameY = lerp(grid16Y, grid8Y, morph) - 8;
    var frameW = lerp(bigW, smallW, morph) + 16;
    var frameH = lerp(bigH, smallH, morph) + 16;

    drawRoundedRect(frameX, frameY, frameW, frameH, 7);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = state.stageIdx === 5 ? palette.green : palette.borderStrong;
    ctx.lineWidth = 1;
    ctx.stroke();

    function getExpertRect(i) {
      var r16 = Math.floor(i / 16);
      var c16 = i % 16;
      var x16 = grid16X + c16 * cell16W;
      var y16 = grid16Y + r16 * cell16H;

      var keptRank = KEPT_SET[i];
      if (keptRank === undefined) {
        return { x: x16, y: y16, w: cell16W, h: cell16H, kept: false, rank: -1 };
      }
      var r8 = Math.floor(keptRank / 8);
      var c8 = keptRank % 8;
      var x8 = grid8X + c8 * cell8W;
      var y8 = grid8Y + r8 * cell8H;

      return {
        x: lerp(x16, x8, morph),
        y: lerp(y16, y8, morph),
        w: lerp(cell16W, cell8W, morph),
        h: lerp(cell16H, cell8H, morph),
        kept: true,
        rank: keptRank
      };
    }

    // Cold experts fade during pruning
    var coldAlpha = clamp01(1 - morph * 1.45);
    if (coldAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = coldAlpha;
      for (var ci = 0; ci < 256; ci++) {
        if (KEPT_SET[ci] !== undefined) continue;
        var cr = getExpertRect(ci);
        var shrink = 1 - morph * 0.6;
        var cw = (cr.w - 1.6) * shrink;
        var ch = (cr.h - 1.6) * shrink;
        drawRoundedRect(cr.x + (cr.w - cw) / 2, cr.y + (cr.h - ch) / 2, cw, ch, 1.5);
        ctx.fillStyle = palette.cellCold;
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw 48 kept experts
    var healPulse = state.stageIdx === 2 ? (0.5 + 0.5 * Math.sin(state.globalTime * 4.5)) : 0;
    var qatPulse = state.stageIdx === 4 ? (0.5 + 0.5 * Math.sin(state.globalTime * 5.0)) : 0;

    for (var ki = 0; ki < KEPT_LIST.length; ki++) {
      var expertIdx = KEPT_LIST[ki];
      var rect = getExpertRect(expertIdx);
      var pad = morph < 0.5 ? 1.0 : 2.0;
      var bx = rect.x + pad;
      var by = rect.y + pad;
      var bw = rect.w - pad * 2;
      var bh = rect.h - pad * 2;

      var heat = state.expertHeat[expertIdx] || 0;
      var cellQuant = clamp01(quant * 1.35 - (ki / 48) * 0.35);

      drawRoundedRect(bx, by, bw, bh, morph < 0.5 ? 2 : 3.5);

      if (state.stageIdx === 2) {
        ctx.fillStyle = ki % 3 === 0 ? palette.green : palette.cellHot;
        ctx.globalAlpha = 0.68 + 0.32 * Math.sin(state.globalTime * 4.5 + ki * 0.35);
      } else if (cellQuant > 0.5) {
        var tVal = TERNARY_STATES[ki];
        ctx.fillStyle = tVal === 1 ? palette.accent : (tVal === -1 ? palette.amber : palette.cellWarm);
        ctx.globalAlpha = state.stageIdx === 4 ? (0.72 + 0.28 * qatPulse) : (0.82 + heat * 0.18);
      } else {
        ctx.fillStyle = ki < 16 ? palette.cellHot : palette.cellWarm;
        ctx.globalAlpha = 0.76 + heat * 0.24;
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      if (heat > 0.15) {
        ctx.strokeStyle = palette.amber;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (healPulse > 0.1 || qatPulse > 0.1 || state.stageIdx === 5) {
        ctx.strokeStyle = state.stageIdx === 5 ? palette.green : (state.stageIdx === 2 ? palette.green : palette.accent);
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      if (morph > 0.85 && cellQuant > 0.65 && bw > 17) {
        var sym = TERNARY_STATES[ki] === 1 ? "+1" : (TERNARY_STATES[ki] === -1 ? "-1" : "0");
        ctx.font = '600 8.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.isDark
          ? (TERNARY_STATES[ki] === 0 ? "#f3f1eb" : "#0e1525")
          : "#f8f6f0";
        ctx.textAlign = "center";
        ctx.fillText(sym, bx + bw / 2, by + bh / 2 + 3);
      }
    }

    // Cinematic scanner beam during Healing (stage 2), Quantization (stage 3), KL-QAT (stage 4)
    if (state.stageIdx === 2 || state.stageIdx === 3 || state.stageIdx === 4) {
      var sweep = (state.globalTime * 0.55) % 1;
      var sweepY = frameY + sweep * frameH;
      var beamGrad = ctx.createLinearGradient(frameX, sweepY - 14, frameX, sweepY + 14);
      var beamClr = state.stageIdx === 2 ? palette.greenGlow : (state.stageIdx === 3 ? palette.amberGlow : palette.accentGlow);
      beamGrad.addColorStop(0, "rgba(0,0,0,0)");
      beamGrad.addColorStop(0.5, beamClr);
      beamGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(frameX, sweepY - 14, frameW, 28);
    }

    // ---------------------------------------------------------
    // 4. LM HEAD & TOKEN-BY-TOKEN ROUTING BEAMS
    // ---------------------------------------------------------
    var lmW = Math.min(200, innerW * 0.64);
    var lmH = 22;
    drawRoundedRect(centerX - lmW / 2, lmHeadY - lmH / 2, lmW, lmH, 5);
    ctx.fillStyle = state.flashLmHead > 0.1 ? palette.accent : palette.surfaceElevated;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = state.flashLmHead > 0.1 ? palette.accent : palette.borderStrong;
    ctx.stroke();

    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = state.flashLmHead > 0.1 ? (palette.isDark ? "#0e1525" : "#ffffff") : palette.ink;
    ctx.textAlign = "center";
    ctx.fillText("LM HEAD · NEXT-TOKEN LOGITS", centerX, lmHeadY + 3.5);

    // Autoregressive t+1 feedback arc on the right side (OUT -> Layer Stack input)
    var loopRightX = Math.min(W - padX + 4, ribbonX + ribbonW + 12);
    if (loopRightX > layerStartX + totalLayerW + 10) {
      ctx.beginPath();
      ctx.moveTo(ribbonX + ribbonW, outputY);
      ctx.lineTo(loopRightX, outputY);
      ctx.lineTo(loopRightX, layersY + layerBoxH / 2);
      ctx.lineTo(layerStartX + totalLayerW + 4, layersY + layerBoxH / 2);
      ctx.strokeStyle = state.flashLmHead > 0.2 ? palette.accent : palette.border;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = state.flashLmHead > 0.2 ? 1.4 : 1;
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead pointing into L1..L40
      ctx.beginPath();
      ctx.moveTo(layerStartX + totalLayerW + 10, layersY + layerBoxH / 2 - 3);
      ctx.lineTo(layerStartX + totalLayerW + 3, layersY + layerBoxH / 2);
      ctx.lineTo(layerStartX + totalLayerW + 10, layersY + layerBoxH / 2 + 3);
      ctx.fillStyle = state.flashLmHead > 0.2 ? palette.accent : palette.borderStrong;
      ctx.fill();
    }

    // Animate each active token pulse along: Layers (0..0.28) -> Top-8 Experts (0.28..0.72) -> LM Head (0.72..1.0)
    for (var pi = 0; pi < state.activePulses.length; pi++) {
      var pulse = state.activePulses[pi];
      var prog = pulse.progress;

      if (prog < 0.28) {
        var lp = prog / 0.28;
        var px = lerp(layerStartX + layerBoxW / 2, layerStartX + totalLayerW - layerBoxW / 2, lp);
        var py = layersY - 6;
        drawGlowCircle(px, py, 3.2, palette.amber, palette.amberGlow);
      } else if (prog < 0.72) {
        var rp = (prog - 0.28) / 0.44;
        var er = easeInOutCubic(rp);
        for (var rIdx = 0; rIdx < pulse.routes.length; rIdx++) {
          var exIdx = pulse.routes[rIdx];
          var dRect = getExpertRect(exIdx);
          var destX = dRect.x + dRect.w / 2;
          var destY = dRect.y + dRect.h / 2;
          var ctrlX = lerp(centerX, destX, 0.35);
          var ctrlY = routerY + routerH / 2 + 24;

          ctx.beginPath();
          ctx.moveTo(centerX, routerY + routerH / 2);
          ctx.quadraticCurveTo(ctrlX, ctrlY, destX, destY);
          ctx.strokeStyle = state.stageIdx === 2 ? palette.greenGlow : palette.accentGlow;
          ctx.lineWidth = rIdx < 3 ? 1.4 : 0.85;
          ctx.stroke();

          // Traveling particle on top-3 primary paths
          if (rIdx < 3) {
            var inv = 1 - er;
            var bx = inv * inv * centerX + 2 * inv * er * ctrlX + er * er * destX;
            var by = inv * inv * (routerY + routerH / 2) + 2 * inv * er * ctrlY + er * er * destY;
            drawGlowCircle(bx, by, 2.6, state.stageIdx === 2 ? palette.green : palette.amber, palette.amberGlow);
          }
        }
      } else {
        var mp = (prog - 0.72) / 0.28;
        var em = easeInOutCubic(mp);
        for (var mIdx = 0; mIdx < 3; mIdx++) {
          var sRect = getExpertRect(pulse.routes[mIdx]);
          var sx = sRect.x + sRect.w / 2;
          var sy = sRect.y + sRect.h / 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(centerX, lmHeadY - lmH / 2);
          ctx.strokeStyle = palette.amberGlow;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          var mx = lerp(sx, centerX, em);
          var my = lerp(sy, lmHeadY - lmH / 2, em);
          drawGlowCircle(mx, my, 2.4, palette.amber, palette.amberGlow);
        }
      }
    }

    // ---------------------------------------------------------
    // 5. GENERATED OUTPUT TOKEN RIBBON (Token-by-Token Production)
    // ---------------------------------------------------------
    var ribbonW = Math.min(innerW, 460);
    var ribbonX = centerX - ribbonW / 2;
    drawRoundedRect(ribbonX, outputY - 12, ribbonW, 24, 5);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Show rolling window of generated tokens so it always fits mobile cleanly
    var maxShown = W < 440 ? 4 : 6;
    var startTok = Math.max(0, state.emittedCount - maxShown);
    var tokensToShow = [];
    for (var ti = startTok; ti < state.emittedCount; ti++) {
      tokensToShow.push(GENERATED_WORDS[ti % GENERATED_WORDS.length]);
    }

    var cursorX = ribbonX + 10;
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = palette.inkMuted;
    ctx.fillText("OUT:", cursorX, outputY + 3.5);
    cursorX += 32;

    for (var wIdx = 0; wIdx < tokensToShow.length; wIdx++) {
      var word = tokensToShow[wIdx];
      var isNewest = wIdx === tokensToShow.length - 1;
      var tw = ctx.measureText(word).width + 10;
      if (cursorX + tw > ribbonX + ribbonW - 10) break;

      drawRoundedRect(cursorX, outputY - 8, tw, 16, 3);
      ctx.fillStyle = isNewest ? palette.accent : palette.surfaceElevated;
      ctx.fill();
      ctx.strokeStyle = isNewest ? palette.accent : palette.borderStrong;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = isNewest ? (palette.isDark ? "#0e1525" : "#ffffff") : palette.ink;
      ctx.fillText(word, cursorX + 5, outputY + 3.2);
      cursorX += tw + 5;
    }

    // ---------------------------------------------------------
    // 6. PRECISION BAR (16.0 -> 1.7 bpw) & VRAM FOOTPRINT vs 2 GB
    // ---------------------------------------------------------
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = "left";
    ctx.fillText("PRECISION", padX, quantY);

    ctx.textAlign = "right";
    ctx.fillStyle = quant > 0.5 ? palette.accent : palette.ink;
    ctx.fillText(quant > 0.5 ? "TERNARY · 1.7 BITS/WEIGHT" : "BF16 · 16.0 BITS/WEIGHT", padX + innerW, quantY);

    var bitBarY = quantY + 7;
    var bitCount = 16;
    var bitGap = 3;
    var bitW = (innerW - bitGap * (bitCount - 1)) / bitCount;
    var activeBits = Math.max(2, Math.round(lerp(16, 2, quant)));
    for (var bi = 0; bi < bitCount; bi++) {
      var active = bi < activeBits;
      drawRoundedRect(padX + bi * (bitW + bitGap), bitBarY, bitW, 10, 2);
      ctx.fillStyle = active
        ? (quant > 0.5 ? (bi === 0 ? palette.accent : palette.amber) : palette.accent)
        : palette.cellCold;
      ctx.globalAlpha = active ? 0.95 : 0.42;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = "left";
    ctx.fillText("VRAM FOOTPRINT", padX, vramY);

    ctx.textAlign = "right";
    var targetMet = state.dispSize <= 2.05;
    ctx.fillStyle = targetMet ? palette.green : palette.ink;
    ctx.fillText(
      state.dispSize.toFixed(1) + " GB" + (targetMet ? " · FITS 2 GB EDGE VRAM ✓" : " (TARGET ≤ 2.0 GB)"),
      padX + innerW,
      vramY
    );

    var gaugeY = vramY + 8;
    var gaugeH = 12;
    drawRoundedRect(padX, gaugeY, innerW, gaugeH, 4);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    var normFill = clamp01(Math.log(1 + state.dispSize) / Math.log(1 + 70));
    var fillW = Math.max(8, innerW * normFill);
    drawRoundedRect(padX, gaugeY, fillW, gaugeH, 4);
    ctx.fillStyle = targetMet ? palette.green : (state.stageIdx === 2 ? palette.amber : palette.accent);
    ctx.fill();

    var edgeX = padX + innerW * (Math.log(1 + 2.0) / Math.log(1 + 70));
    ctx.beginPath();
    ctx.moveTo(edgeX, gaugeY - 3);
    ctx.lineTo(edgeX, gaugeY + gaugeH + 3);
    ctx.strokeStyle = targetMet ? palette.green : palette.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  function tick(ts) {
    if (state.lastFrame === null) state.lastFrame = ts;
    var dt = Math.min(ts - state.lastFrame, 60);
    state.lastFrame = ts;

    if (state.playing) {
      state.globalTime += dt / 1000;
      state.stageElapsed += dt;
      state.flashLmHead = Math.max(0, state.flashLmHead - dt * 0.003);

      for (var h = 0; h < 256; h++) {
        if (state.expertHeat[h] > 0) {
          state.expertHeat[h] = Math.max(0, state.expertHeat[h] - dt * 0.0014);
        }
      }

      var cur = STAGES[state.stageIdx];
      if (state.stageElapsed >= cur.durationMs) {
        state.stageElapsed = 0;
        state.stageIdx = (state.stageIdx + 1) % STAGES.length;
        cur = STAGES[state.stageIdx];
        syncControls();
      }

      var k = 1 - Math.exp(-dt * 0.0085);
      state.dispParams = lerp(state.dispParams, cur.params, k);
      state.dispExperts = lerp(state.dispExperts, cur.experts, k);
      state.dispBpw = lerp(state.dispBpw, cur.bpw, k);
      state.dispSize = lerp(state.dispSize, cur.sizeGb, k);

      var targetMorph = state.stageIdx >= 1 ? 1 : 0;
      var targetQuant = state.stageIdx >= 3 ? 1 : 0;
      state.morphCompact = lerp(state.morphCompact, targetMorph, 1 - Math.exp(-dt * 0.0075));
      state.quantProgress = lerp(state.quantProgress, targetQuant, 1 - Math.exp(-dt * 0.0075));

      state.tokenTimer += dt;
      if (state.tokenTimer >= cur.tokenIntervalMs && state.activePulses.length < 3) {
        state.tokenTimer = 0;
        spawnTokenPulse();
      }

      for (var i = state.activePulses.length - 1; i >= 0; i--) {
        var pulse = state.activePulses[i];
        var prevProg = pulse.progress;
        pulse.progress += (dt / 1000) * pulse.speed;

        if (prevProg < 0.70 && pulse.progress >= 0.70) {
          for (var r = 0; r < pulse.routes.length; r++) {
            state.expertHeat[pulse.routes[r]] = 1.0;
          }
        }
        if (pulse.progress >= 1.0) {
          state.emittedCount += 1;
          state.flashLmHead = 1.0;
          state.activePulses.splice(i, 1);
        }
      }

      updateMetricsText();
      draw();
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", draw);
  spawnTokenPulse();
  state.activePulses[0].progress = 0.45;
  syncControls();
  updateMetricsText();
  draw();
  requestAnimationFrame(tick);
})();
