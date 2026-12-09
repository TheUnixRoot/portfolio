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
      code: "01",
      short: "Large MoE",
      title: "01 · Large MoE Model (256 experts/layer)",
      caption: "Tokens activate top-k experts per forward pass. Most of the 256 experts stay cold while holding 70 GB in memory.",
      params: 35.0,
      experts: 256,
      bpw: 16.0,
      sizeGb: 70.0,
      durationMs: 4200
    },
    {
      id: 1,
      short: "Prune 256→48",
      title: "02 · Pruned Small MoE (Streaming Weight Surgery)",
      caption: "Router hit counts identify the 48 essential experts. Unused experts are sliced off and kept experts reorder into a dense 8×6 grid.",
      params: 9.0,
      experts: 48,
      bpw: 16.0,
      sizeGb: 18.0,
      durationMs: 4400
    },
    {
      id: 2,
      short: "Healing",
      title: "03 · Healing Training (Router + LoRA / PLE)",
      caption: "A short healing pass aligns the pruned 48-expert weights and router gates, restoring coherence without expanding model size.",
      params: 9.0,
      experts: 48,
      bpw: 16.0,
      sizeGb: 18.0,
      durationMs: 3800
    },
    {
      id: 3,
      short: "1.7 bpw",
      title: "04 · Ternary Quantization (~1.7 bits/weight)",
      caption: "16-bit floating weights collapse into ternary sub-2-bit representations (~1.7 bpw), shrinking footprint by ~9×.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      durationMs: 4400
    },
    {
      id: 4,
      short: "QAT",
      title: "05 · Quantization-Aware Training (KL-QAT)",
      caption: "Teacher logits distill probability alignment into the 1.7 bpw weights, recovering generation quality inside the same tiny footprint.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      durationMs: 3800
    },
    {
      id: 5,
      short: "Target",
      title: "06 · Target Achieved (< 2 GB Edge VRAM)",
      caption: "Pipeline complete: a 35B-class MoE compressed to ~1.9 GB at 1.7 bits/weight, running coherently within a 2 GB VRAM budget.",
      params: 9.0,
      experts: 48,
      bpw: 1.7,
      sizeGb: 1.9,
      durationMs: 4200
    }
  ];

  // Deterministic selection of 48 high-hit experts out of 256 (16x16)
  var KEPT_SET = {};
  var KEPT_LIST = [];
  (function initKeptExperts() {
    var scored = [];
    for (var i = 0; i < 256; i++) {
      var r = Math.floor(i / 16);
      var c = i % 16;
      // Pseudo-realistic concentrated router hit distribution (power-law clusters)
      var h = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      var frac = h - Math.floor(h);
      var centerBias = 1.0 - (Math.abs(r - 7.5) + Math.abs(c - 7.5)) / 22.0;
      var score = frac * 0.72 + centerBias * 0.28;
      scored.push({ idx: i, score: score });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    for (var k = 0; k < 48; k++) {
      var idx = scored[k].idx;
      KEPT_SET[idx] = k;
      KEPT_LIST.push(idx);
    }
  })();

  // Precompute deterministic ternary states (-1, 0, +1) for weight cells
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
    // Animated smoothed display values
    dispParams: STAGES[0].params,
    dispExperts: STAGES[0].experts,
    dispBpw: STAGES[0].bpw,
    dispSize: STAGES[0].sizeGb,
    morphCompact: 0,   // 0 = 256 grid, 1 = 48 compacted grid
    quantProgress: 0,  // 0 = BF16, 1 = 1.7 bpw ternary
    vramFill: 1.0,     // visual gauge
    tokens: [],
    tokenSpawnAcc: 0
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
        bg: "#111827",
        surface: "#1a2335",
        border: "#2c3a52",
        borderStrong: "#405375",
        ink: "#f1efe9",
        inkMuted: "#9aa7bc",
        accent: "#6ea8fe",
        accentSoft: "rgba(110, 168, 254, 0.2)",
        amber: "#f5b855",
        amberSoft: "rgba(245, 184, 85, 0.22)",
        green: "#56d69a",
        greenSoft: "rgba(86, 214, 154, 0.18)",
        cellCold: "#1e293b",
        cellWarm: "#2c4c8a",
        cellHot: "#6ea8fe"
      };
    }
    return {
      bg: "#f9f7f2",
      surface: "#f1ede4",
      border: "#ddd7ca",
      borderStrong: "#b9b1a0",
      ink: "#1b2232",
      inkMuted: "#5e6576",
      accent: "#1e429f",
      accentSoft: "rgba(30, 66, 159, 0.14)",
      amber: "#b45309",
      amberSoft: "rgba(180, 83, 9, 0.16)",
      green: "#0f766e",
      greenSoft: "rgba(15, 118, 110, 0.14)",
      cellCold: "#e5e0d5",
      cellWarm: "#9cb2dc",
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
      var isActive = idx === state.stageIdx;
      var isDone = idx < state.stageIdx;
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-done", isDone);
      btn.setAttribute("aria-current", isActive ? "step" : "false");
    }
  }

  function updateMetricsText() {
    if (metricParamsEl) metricParamsEl.textContent = state.dispParams.toFixed(1).replace(".0", "") + "B";
    if (metricExpertsEl) metricExpertsEl.textContent = Math.round(state.dispExperts) + " / layer";
    if (metricBpwEl) metricBpwEl.textContent = state.dispBpw.toFixed(1) + " bpw";
    if (metricSizeEl) metricSizeEl.textContent = state.dispSize.toFixed(1) + " GB";
  }

  function spawnToken() {
    // Pick 1 of 48 kept experts as primary destination (or any expert in stage 0)
    var targetExpert;
    if (state.stageIdx === 0 && Math.random() < 0.22) {
      targetExpert = Math.floor(Math.random() * 256);
    } else {
      targetExpert = KEPT_LIST[Math.floor(Math.random() * KEPT_LIST.length)];
    }
    state.tokens.push({
      xOffset: (Math.random() - 0.5) * 0.55,
      progress: 0,
      speed: 0.55 + Math.random() * 0.25,
      targetIdx: targetExpert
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
    var h = Math.round(w < 430 ? 410 : 430);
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

  function draw() {
    resizeCanvas();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = canvas.width / dpr;
    var H = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    // Subtle vertical studio backdrop
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    var padX = W < 420 ? 16 : 28;
    var innerW = W - padX * 2;
    var centerX = W / 2;

    // Zone coordinates (strict top-to-bottom vertical flow)
    var routerY = 56;
    var matrixTop = 94;
    var matrixH = 198;
    var quantY = 316;
    var vramY = 368;

    // 1. TOP ZONE: Token Input Stream -> MoE Router Node
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = "center";
    ctx.fillText("INCOMING TOKEN STREAM → TOP-K ROUTER", centerX, 20);

    var routerW = Math.min(220, innerW * 0.72);
    var routerH = 26;
    drawRoundedRect(centerX - routerW / 2, routerY - routerH / 2, routerW, routerH, 5);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = state.stageIdx === 2 ? palette.green : palette.borderStrong;
    ctx.stroke();

    ctx.font = '600 10.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.ink;
    var routerLabel = state.stageIdx === 0
      ? "ROUTER · TOP-8 / 256 EXPERTS"
      : (state.stageIdx === 2
        ? "HEALING · LORA + ROUTER ALIGN"
        : (state.stageIdx === 4 ? "KL-QAT · LOGIT DISTILLATION" : "ROUTER · TOP-8 / 48 EXPERTS"));
    ctx.fillText(routerLabel, centerX, routerY + 3.5);

    // 2. MIDDLE ZONE: Rigorous Expert Matrix (16x16 morphing -> 8x6)
    var morph = easeInOutCubic(state.morphCompact);
    var quant = easeInOutCubic(state.quantProgress);

    var bigSize = Math.min(innerW * 0.88, 250);
    var smallW = Math.min(innerW * 0.72, 224);
    var smallH = 154;

    var grid16X = centerX - bigSize / 2;
    var grid16Y = matrixTop + (matrixH - bigSize * 0.76) / 2;
    var cell16W = bigSize / 16;
    var cell16H = (bigSize * 0.76) / 16;

    var grid8X = centerX - smallW / 2;
    var grid8Y = matrixTop + (matrixH - smallH) / 2;
    var cell8W = smallW / 8;
    var cell8H = smallH / 6;

    // Matrix container frame
    var frameX = lerp(grid16X, grid8X, morph) - 8;
    var frameY = lerp(grid16Y, grid8Y, morph) - 8;
    var frameW = lerp(bigSize, smallW, morph) + 16;
    var frameH = lerp(bigSize * 0.76, smallH, morph) + 16;
    drawRoundedRect(frameX, frameY, frameW, frameH, 7);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = state.stageIdx === 5 ? palette.green : palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Helper to get current screen center of expert i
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

    // Draw animated tokens and routing beams first (behind cells or crisp above)
    for (var ti = 0; ti < state.tokens.length; ti++) {
      var tok = state.tokens[ti];
      var dest = getExpertRect(tok.targetIdx);
      var tx, ty;
      if (tok.progress < 0.35) {
        var p1 = tok.progress / 0.35;
        tx = lerp(centerX + tok.xOffset * 120, centerX, easeInOutCubic(p1));
        ty = lerp(26, routerY - 2, p1);
      } else {
        var p2 = (tok.progress - 0.35) / 0.65;
        var e2 = easeInOutCubic(p2);
        var cx = dest.x + dest.w / 2;
        var cy = dest.y + dest.h / 2;
        tx = lerp(centerX, cx, e2);
        ty = lerp(routerY + routerH / 2, cy, e2);

        // Subtle routing beam
        ctx.beginPath();
        ctx.moveTo(centerX, routerY + routerH / 2);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = state.stageIdx === 2 ? palette.greenSoft : palette.accentSoft;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(tx, ty, 3, 0, Math.PI * 2);
      ctx.fillStyle = state.stageIdx === 2 ? palette.green : palette.amber;
      ctx.fill();
    }

    // Draw cold cells first (fading out during morph)
    var coldAlpha = clamp01(1 - morph * 1.45);
    if (coldAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = coldAlpha;
      for (var ci = 0; ci < 256; ci++) {
        if (KEPT_SET[ci] !== undefined) continue;
        var cr = getExpertRect(ci);
        var shrink = 1 - morph * 0.6;
        var cw = (cr.w - 2) * shrink;
        var ch = (cr.h - 2) * shrink;
        drawRoundedRect(
          cr.x + (cr.w - cw) / 2,
          cr.y + (cr.h - ch) / 2,
          cw,
          ch,
          2
        );
        ctx.fillStyle = palette.cellCold;
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw the 48 kept experts
    var healPulse = state.stageIdx === 2 ? (0.5 + 0.5 * Math.sin(state.globalTime * 4.5)) : 0;
    var qatPulse = state.stageIdx === 4 ? (0.5 + 0.5 * Math.sin(state.globalTime * 5.0)) : 0;

    for (var ki = 0; ki < KEPT_LIST.length; ki++) {
      var expertIdx = KEPT_LIST[ki];
      var rect = getExpertRect(expertIdx);
      var pad = morph < 0.5 ? 1.2 : 2.2;
      var bx = rect.x + pad;
      var by = rect.y + pad;
      var bw = rect.w - pad * 2;
      var bh = rect.h - pad * 2;

      // Quantization wave sweeps across cells 0..47
      var cellQuant = clamp01(quant * 1.35 - (ki / 48) * 0.35);

      drawRoundedRect(bx, by, bw, bh, morph < 0.5 ? 2 : 3.5);

      if (state.stageIdx === 2) {
        ctx.fillStyle = ki % 3 === 0 ? palette.green : palette.cellHot;
        ctx.globalAlpha = 0.72 + 0.28 * Math.sin(state.globalTime * 4 + ki * 0.35);
      } else if (cellQuant > 0.5) {
        // Ternary quantized discrete look
        var tVal = TERNARY_STATES[ki];
        ctx.fillStyle = tVal === 1 ? palette.accent : (tVal === -1 ? palette.amber : palette.cellWarm);
        ctx.globalAlpha = state.stageIdx === 4 ? (0.75 + 0.25 * qatPulse) : 0.92;
      } else {
        ctx.fillStyle = ki < 16 ? palette.cellHot : palette.cellWarm;
        ctx.globalAlpha = 0.9;
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      // Healing / QAT shimmer border
      if (healPulse > 0.1 || qatPulse > 0.1 || state.stageIdx === 5) {
        ctx.strokeStyle = state.stageIdx === 5 ? palette.green : (state.stageIdx === 2 ? palette.green : palette.accent);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Show ternary symbol inside large compacted cells once quantized
      if (morph > 0.85 && cellQuant > 0.65 && bw > 18) {
        var sym = TERNARY_STATES[ki] === 1 ? "+1" : (TERNARY_STATES[ki] === -1 ? "-1" : "0");
        var isDark = document.documentElement.getAttribute("data-theme") === "dark";
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? "#0f172a" : "#f9f7f2";
        if (isDark && TERNARY_STATES[ki] === 0) {
          ctx.fillStyle = "#f1efe9";
        }
        ctx.textAlign = "center";
        ctx.fillText(sym, bx + bw / 2, by + bh / 2 + 3);
      }
    }

    // 3. PRECISION COMPRESSION STRIP (16-bit BF16 -> 1.7 bpw Ternary)
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = "left";
    ctx.fillText("WEIGHT PRECISION", padX, quantY);

    ctx.textAlign = "right";
    ctx.fillStyle = quant > 0.5 ? palette.accent : palette.ink;
    ctx.fillText(quant > 0.5 ? "TERNARY · 1.7 BITS/WEIGHT" : "BF16 · 16.0 BITS/WEIGHT", padX + innerW, quantY);

    var bitBarY = quantY + 9;
    var bitCount = 16;
    var bitGap = 3;
    var bitW = (innerW - bitGap * (bitCount - 1)) / bitCount;
    var activeBits = Math.max(2, Math.round(lerp(16, 2, quant)));
    for (var bi = 0; bi < bitCount; bi++) {
      var active = bi < activeBits;
      drawRoundedRect(padX + bi * (bitW + bitGap), bitBarY, bitW, 12, 2);
      ctx.fillStyle = active
        ? (quant > 0.5 ? (bi === 0 ? palette.accent : palette.amber) : palette.accent)
        : palette.cellCold;
      ctx.globalAlpha = active ? 0.95 : 0.45;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. BOTTOM ZONE: VRAM FOOTPRINT BAR vs 2 GB EDGE TARGET
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = "left";
    ctx.fillText("MEMORY FOOTPRINT", padX, vramY);

    ctx.textAlign = "right";
    var targetMet = state.dispSize <= 2.05;
    ctx.fillStyle = targetMet ? palette.green : palette.ink;
    ctx.fillText(
      state.dispSize.toFixed(1) + " GB" + (targetMet ? " · FITS 2 GB EDGE VRAM ✓" : " (TARGET ≤ 2.0 GB)"),
      padX + innerW,
      vramY
    );

    var gaugeY = vramY + 10;
    var gaugeH = 14;
    drawRoundedRect(padX, gaugeY, innerW, gaugeH, 4);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Logarithmic visual scale so 70 GB -> 18 GB -> 1.9 GB is readable
    var normFill = clamp01(Math.log(1 + state.dispSize) / Math.log(1 + 70));
    var fillW = Math.max(8, innerW * normFill);
    drawRoundedRect(padX, gaugeY, fillW, gaugeH, 4);
    ctx.fillStyle = targetMet ? palette.green : (state.stageIdx === 2 ? palette.amber : palette.accent);
    ctx.fill();

    // 2 GB Edge Threshold marker on gauge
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

      var cur = STAGES[state.stageIdx];
      if (state.stageElapsed >= cur.durationMs) {
        state.stageElapsed = 0;
        state.stageIdx = (state.stageIdx + 1) % STAGES.length;
        cur = STAGES[state.stageIdx];
        syncControls();
      }

      // Smooth metric & visual state interpolation (settles within ~0.7s)
      var k = 1 - Math.exp(-dt * 0.0085);
      state.dispParams = lerp(state.dispParams, cur.params, k);
      state.dispExperts = lerp(state.dispExperts, cur.experts, k);
      state.dispBpw = lerp(state.dispBpw, cur.bpw, k);
      state.dispSize = lerp(state.dispSize, cur.sizeGb, k);

      var targetMorph = state.stageIdx >= 1 ? 1 : 0;
      var targetQuant = state.stageIdx >= 3 ? 1 : 0;
      state.morphCompact = lerp(state.morphCompact, targetMorph, 1 - Math.exp(-dt * 0.0075));
      state.quantProgress = lerp(state.quantProgress, targetQuant, 1 - Math.exp(-dt * 0.0075));

      // Token stream update
      state.tokenSpawnAcc += dt;
      var spawnEvery = state.stageIdx === 5 ? 110 : 170;
      if (state.tokenSpawnAcc >= spawnEvery && state.tokens.length < 22) {
        state.tokenSpawnAcc = 0;
        spawnToken();
      }
      for (var i = state.tokens.length - 1; i >= 0; i--) {
        state.tokens[i].progress += (dt / 1000) * state.tokens[i].speed;
        if (state.tokens[i].progress >= 1) {
          state.tokens.splice(i, 1);
        }
      }

      updateMetricsText();
      draw();
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", draw);
  syncControls();
  updateMetricsText();
  draw();
  requestAnimationFrame(tick);
})();
