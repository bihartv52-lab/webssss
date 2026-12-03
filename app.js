/**
 * ============================================================================
 * RIDDHU — NIGHT SKY HOME + HEART & INFINITY SCROLL STORY (LAG-FREE 60 FPS)
 * ============================================================================
 * Timeline:
 *   0.0s -> 5.0s : Night sky with twinkling stars, half moon, and boy & girl
 *                  holding hands on the hill looking up at the sky.
 *   5.0s -> 8.2s : Stars transition & swirl to form Riddhu's portrait on the
 *                  home page, followed by "Riddhu" in diamond pixels above.
 *   Scroll Down  : Smoothly morphs the diamonds into the Heart page
 *                  (Chapter II) and then the Infinity page (Chapter III).
 * ============================================================================
 */

(function () {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. STORY CHAPTERS (Home Portrait -> Heart -> Infinity)
  // --------------------------------------------------------------------------
  const STORY_CHAPTERS = [
    {
      id: "opening",
      type: "image",
      src: window.DEFAULT_PORTRAIT_DATA_URL || "",
      diamondName: "Riddhu",
      eyebrow: "",
      title: "",
      line: "",
      captionPos: "bottom-left",
      layoutMode: "wide-top",
      pixelStep: 5,
      detailBoost: 1.35,
      shadowCutoff: 0.06,
    },
    {
      id: "heart-constellation",
      type: "heart",
      diamondName: "",
      eyebrow: "Chapter II",
      title: "My Favorite Place",
      line: "No matter how vast the sky gets, my heart always finds its way back to your hand.",
      captionPos: "side-left",
      layoutMode: "side-right",
      pixelStep: 5,
      detailBoost: 1.0,
      shadowCutoff: 0.06,
    },
    {
      id: "love-infinity-finale",
      type: "love_infinity",
      diamondName: "",
      diamondText: "I Love You",
      eyebrow: "Chapter III",
      title: "Always Yours, Riddhu",
      line: "Under this half moon and every sky to come — I love you infinitely.",
      captionPos: "bottom-center",
      layoutMode: "center-upper",
      pixelStep: 4,
      detailBoost: 0.45,
      shadowCutoff: 0.08,
    },
  ];

  const SETTINGS = {
    skyIntroDelay: 3.0, // 3 seconds of shining starry sky, half moon & couple
    formationDuration: 3.0, // 3-second star transition into Riddhu's portrait
    sparkleIntensity: 1.0,
    hoverRadius: 80,
    hoverStrength: 270,
  };

  // --------------------------------------------------------------------------
  // 2. DOM & RUNTIME STATE
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("droneCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const storyTrackEl = document.getElementById("storyTrack");
  const chapterRailEl = document.getElementById("chapterRail");
  const scrollCueEl = document.getElementById("scrollCue");

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let backdropCanvas = null; // pre-rendered half moon + horizon glow + hill + couple silhouette
  let dronePool = [];
  let nameParticles = [];
  let chapterCaptions = [];
  let railDots = [];
  let bgStars = [];
  let fireflies = [];
  let shockwaves = [];

  const loadedImages = new Map();

  let showStartTime = 0;
  let lastFrameTime = 0;
  let nameRevealed = false;
  let nameRevealTime = 0;
  let cueShown = false;
  let userScrolled = false;

  let smoothStoryPos = 0;
  let targetStoryPos = 0;
  let lastActiveRailIdx = -1;

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
  };

  const sprites = createDiamondSprites();
  const halfMoonSprite = createHalfMoonSprite();

  // --------------------------------------------------------------------------
  // 3. PRE-RENDERED DIAMOND & HALF-MOON SPRITES
  // --------------------------------------------------------------------------
  function createDiamondSprites() {
    const dCanvas = document.createElement("canvas");
    dCanvas.width = 64;
    dCanvas.height = 64;
    const dCtx = dCanvas.getContext("2d");

    const cx = 32;
    const cy = 32;
    const top = { x: cx, y: 2 };
    const right = { x: 58, y: cy };
    const bottom = { x: cx, y: 62 };
    const left = { x: 6, y: cy };

    const facets = [
      { p1: top, p2: right, color: "#f8fafc" },
      { p1: right, p2: bottom, color: "#94a3b8" },
      { p1: bottom, p2: left, color: "#cbd5e1" },
      { p1: left, p2: top, color: "#ffffff" },
    ];

    facets.forEach((f) => {
      dCtx.beginPath();
      dCtx.moveTo(cx, cy);
      dCtx.lineTo(f.p1.x, f.p1.y);
      dCtx.lineTo(f.p2.x, f.p2.y);
      dCtx.closePath();
      dCtx.fillStyle = f.color;
      dCtx.fill();
    });

    dCtx.beginPath();
    dCtx.moveTo(cx, 13);
    dCtx.lineTo(47, cy);
    dCtx.lineTo(cx, 51);
    dCtx.lineTo(17, cy);
    dCtx.closePath();
    const tableGrad = dCtx.createLinearGradient(17, 13, 47, 51);
    tableGrad.addColorStop(0, "#ffffff");
    tableGrad.addColorStop(0.55, "#f8fafc");
    tableGrad.addColorStop(1, "#e2e8f0");
    dCtx.fillStyle = tableGrad;
    dCtx.fill();

    dCtx.beginPath();
    dCtx.moveTo(left.x, left.y);
    dCtx.lineTo(top.x, top.y);
    dCtx.lineTo(right.x, right.y);
    dCtx.strokeStyle = "rgba(255, 255, 255, 0.98)";
    dCtx.lineWidth = 2.0;
    dCtx.stroke();

    const gCanvas = document.createElement("canvas");
    gCanvas.width = 64;
    gCanvas.height = 64;
    const gCtx = gCanvas.getContext("2d");
    const glowGrad = gCtx.createRadialGradient(32, 32, 1, 32, 32, 31);
    glowGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    glowGrad.addColorStop(0.25, "rgba(224, 242, 254, 0.45)");
    glowGrad.addColorStop(0.6, "rgba(186, 230, 253, 0.12)");
    glowGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
    gCtx.fillStyle = glowGrad;
    gCtx.fillRect(0, 0, 64, 64);

    const sCanvas = document.createElement("canvas");
    sCanvas.width = 96;
    sCanvas.height = 96;
    const sCtx = sCanvas.getContext("2d");

    function drawRay(angle, length, thickness, alpha) {
      sCtx.save();
      sCtx.translate(48, 48);
      sCtx.rotate(angle);
      const grad = sCtx.createLinearGradient(-length, 0, length, 0);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.35, `rgba(219,234,254,${alpha * 0.45})`);
      grad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      grad.addColorStop(0.65, `rgba(219,234,254,${alpha * 0.45})`);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      sCtx.fillStyle = grad;
      sCtx.beginPath();
      sCtx.ellipse(0, 0, length, thickness, 0, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.restore();
    }

    drawRay(0, 44, 1.4, 0.95);
    drawRay(Math.PI / 2, 46, 1.4, 0.95);
    drawRay(Math.PI / 4, 18, 0.9, 0.5);
    drawRay(-Math.PI / 4, 18, 0.9, 0.5);

    const coreGrad = sCtx.createRadialGradient(48, 48, 0, 48, 48, 12);
    coreGrad.addColorStop(0, "rgba(255,255,255,1)");
    coreGrad.addColorStop(0.45, "rgba(224,242,254,0.65)");
    coreGrad.addColorStop(1, "rgba(255,255,255,0)");
    sCtx.fillStyle = coreGrad;
    sCtx.beginPath();
    sCtx.arc(48, 48, 12, 0, Math.PI * 2);
    sCtx.fill();

    return { diamond: dCanvas, glow: gCanvas, glint: sCanvas };
  }

  function createHalfMoonSprite() {
    const size = 260;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const m = c.getContext("2d");
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = 56;

    const halo = m.createRadialGradient(cx + 12, cy, r * 0.45, cx, cy, size * 0.48);
    halo.addColorStop(0, "rgba(224, 242, 254, 0.34)");
    halo.addColorStop(0.45, "rgba(186, 230, 253, 0.12)");
    halo.addColorStop(1, "rgba(15, 23, 42, 0)");
    m.fillStyle = halo;
    m.fillRect(0, 0, size, size);

    m.save();
    m.translate(cx, cy);
    m.rotate(-0.28);

    m.beginPath();
    m.arc(0, 0, r, 0, Math.PI * 2);
    m.fillStyle = "rgba(15, 23, 42, 0.44)";
    m.fill();

    m.save();
    m.beginPath();
    m.arc(0, 0, r, 0, Math.PI * 2);
    m.clip();

    m.beginPath();
    m.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    m.quadraticCurveTo(-5, 0, 0, -r);
    m.closePath();

    const moonGrad = m.createLinearGradient(-4, -r * 0.4, r, r * 0.4);
    moonGrad.addColorStop(0, "rgba(148, 163, 184, 0.35)");
    moonGrad.addColorStop(0.18, "#cbd5e1");
    moonGrad.addColorStop(0.55, "#f1f5f9");
    moonGrad.addColorStop(1, "#ffffff");
    m.fillStyle = moonGrad;
    m.fill();

    const craters = [
      { x: 18, y: -18, cr: 11, a: 0.12 },
      { x: 30, y: 8, cr: 14, a: 0.1 },
      { x: 14, y: 26, cr: 8, a: 0.14 },
      { x: 34, y: -22, cr: 6, a: 0.09 },
      { x: 22, y: 3, cr: 5, a: 0.12 },
    ];
    craters.forEach((cr) => {
      m.beginPath();
      m.arc(cr.x, cr.y, cr.cr, 0, Math.PI * 2);
      m.fillStyle = `rgba(100, 116, 139, ${cr.a})`;
      m.fill();
    });

    m.restore();
    m.restore();
    return c;
  }

  // --------------------------------------------------------------------------
  // 4. PRE-RENDERED HALF MOON, HORIZON & BOY-AND-GIRL HOLDING HANDS BACKDROP
  // --------------------------------------------------------------------------
  function buildStaticBackdrop() {
    const c = document.createElement("canvas");
    c.width = Math.floor(width * dpr);
    c.height = Math.floor(height * dpr);
    const b = c.getContext("2d", { alpha: true });
    b.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Horizon midnight-indigo twilight glow behind hill so black couple silhouette stands out
    const horizonGrad = b.createLinearGradient(0, height * 0.56, 0, height);
    horizonGrad.addColorStop(0, "rgba(12, 24, 52, 0)");
    horizonGrad.addColorStop(0.6, "rgba(22, 42, 82, 0.24)");
    horizonGrad.addColorStop(1, "rgba(42, 74, 128, 0.34)");
    b.fillStyle = horizonGrad;
    b.fillRect(0, height * 0.54, width, height * 0.46);

    // Glowing Half Moon in upper-right sky
    const moonSize = clamp(Math.min(width, height) * 0.23, 125, 210);
    const moonX = width >= 820 ? width * 0.87 : width * 0.82;
    const moonY = clamp(height * 0.145, 68, 132);
    b.save();
    b.globalCompositeOperation = "lighter";
    b.globalAlpha = 0.94;
    b.drawImage(halfMoonSprite, moonX - moonSize * 0.5, moonY - moonSize * 0.5, moonSize, moonSize);
    b.restore();

    // Rolling dark hilltop horizon
    const coupleX = width >= 820 ? width * 0.14 : width * 0.5;
    const hillY = height * 0.9;

    b.beginPath();
    b.moveTo(-10, height + 20);
    b.lineTo(-10, hillY + 28);
    b.quadraticCurveTo(coupleX, hillY - 12, width + 10, hillY + 34);
    b.lineTo(width + 10, height + 20);
    b.closePath();
    b.fillStyle = "#02040a";
    b.fill();

    // Faint moonlight rim along hill ridge
    b.beginPath();
    b.moveTo(-10, hillY + 28);
    b.quadraticCurveTo(coupleX, hillY - 12, width + 10, hillY + 34);
    b.strokeStyle = "rgba(191, 219, 254, 0.22)";
    b.lineWidth = 1.5;
    b.stroke();

    // Grass tufts along hill ridge
    b.strokeStyle = "#02040a";
    b.lineCap = "round";
    b.lineWidth = 1.6;
    for (let g = -18; g <= 18; g++) {
      const gx = coupleX + g * 11;
      const lean = Math.sin(g * 0.9) * 2.4;
      const gh = 6 + ((Math.abs(g) * 19) % 10);
      const tNorm = clamp(gx / width, 0, 1);
      const baseGy =
        (1 - tNorm) * (1 - tNorm) * (hillY + 28) +
        2 * (1 - tNorm) * tNorm * (hillY - 12) +
        tNorm * tNorm * (hillY + 34);
      b.beginPath();
      b.moveTo(gx, baseGy + 4);
      b.quadraticCurveTo(gx + lean * 0.5, baseGy - gh * 0.5, gx + lean, baseGy - gh);
      b.stroke();
    }

    // Boy & Girl Standing Holding Hands Gazing Up at the Sky
    const coupleH = clamp(height * 0.165, 86, 130);
    const u = coupleH / 100;
    const feetY = hillY + 4;

    b.save();
    b.translate(coupleX, feetY);

    const aura = b.createRadialGradient(0, -52 * u, 6 * u, 0, -52 * u, 88 * u);
    aura.addColorStop(0, "rgba(147, 197, 253, 0.2)");
    aura.addColorStop(1, "rgba(15, 23, 42, 0)");
    b.fillStyle = aura;
    b.beginPath();
    b.arc(0, -52 * u, 88 * u, 0, Math.PI * 2);
    b.fill();

    b.fillStyle = "#010206";
    b.strokeStyle = "rgba(219, 234, 254, 0.36)";
    b.lineWidth = Math.max(1.0, 1.3 * u);

    // BOY
    b.beginPath();
    b.moveTo(-26 * u, 0);
    b.lineTo(-26 * u, -41 * u);
    b.lineTo(-32 * u, -42 * u);
    b.quadraticCurveTo(-34 * u, -57 * u, -29 * u, -73 * u);
    b.quadraticCurveTo(-24 * u, -77 * u, -20 * u, -78 * u);
    b.lineTo(-20 * u, -83 * u);
    b.lineTo(-14 * u, -83 * u);
    b.lineTo(-11 * u, -76 * u);
    b.quadraticCurveTo(-7 * u, -62 * u, -2.5 * u, -47 * u);
    b.lineTo(-0.5 * u, -45 * u);
    b.lineTo(-3.5 * u, -44 * u);
    b.quadraticCurveTo(-9 * u, -57 * u, -13 * u, -67 * u);
    b.lineTo(-12 * u, -42 * u);
    b.lineTo(-11 * u, 0);
    b.lineTo(-17 * u, 0);
    b.lineTo(-19.5 * u, -35 * u);
    b.lineTo(-22 * u, 0);
    b.closePath();
    b.fill();
    b.stroke();

    b.save();
    b.translate(-17 * u, -89.5 * u);
    b.rotate(-0.28);
    b.beginPath();
    b.ellipse(0, 0, 6.8 * u, 8.2 * u, 0, 0, Math.PI * 2);
    b.fill();
    b.stroke();
    b.restore();

    // GIRL
    b.beginPath();
    b.moveTo(14.5 * u, 0);
    b.lineTo(15.5 * u, -24 * u);
    b.lineTo(7.5 * u, -22 * u);
    b.quadraticCurveTo(11 * u, -38 * u, 12.5 * u, -51 * u);
    b.lineTo(11.5 * u, -66 * u);
    b.quadraticCurveTo(6.5 * u, -56 * u, 1 * u, -45 * u);
    b.lineTo(-2 * u, -45 * u);
    b.lineTo(0.5 * u, -48 * u);
    b.quadraticCurveTo(7 * u, -60 * u, 12 * u, -71 * u);
    b.quadraticCurveTo(15 * u, -74 * u, 17 * u, -74 * u);
    b.lineTo(17 * u, -79 * u);
    b.lineTo(22.5 * u, -79 * u);
    b.lineTo(25 * u, -71 * u);
    b.quadraticCurveTo(30.5 * u, -58 * u, 28 * u, -45 * u);
    b.lineTo(25.5 * u, -45 * u);
    b.lineTo(25 * u, -52 * u);
    b.quadraticCurveTo(29 * u, -37 * u, 33 * u, -22 * u);
    b.lineTo(24.5 * u, -24 * u);
    b.lineTo(24 * u, 0);
    b.lineTo(19.5 * u, 0);
    b.lineTo(19 * u, -22 * u);
    b.lineTo(17.5 * u, 0);
    b.closePath();
    b.fill();
    b.stroke();

    b.save();
    b.translate(19 * u, -83.5 * u);
    b.rotate(-0.3);
    b.beginPath();
    b.ellipse(0, 0, 6.2 * u, 7.6 * u, 0, 0, Math.PI * 2);
    b.fill();
    b.stroke();
    b.restore();

    b.beginPath();
    b.moveTo(21 * u, -90 * u);
    b.quadraticCurveTo(32 * u, -83 * u, 33.5 * u, -66 * u);
    b.quadraticCurveTo(35 * u, -55 * u, 29 * u, -49 * u);
    b.quadraticCurveTo(25 * u, -63 * u, 22 * u, -75 * u);
    b.closePath();
    b.fill();
    b.stroke();

    b.globalCompositeOperation = "lighter";
    b.globalAlpha = 0.34;
    b.drawImage(sprites.glow, -1 * u - 14 * u, -46 * u - 14 * u, 28 * u, 28 * u);

    b.restore();
    backdropCanvas = c;
  }

  // --------------------------------------------------------------------------
  // 5. STORY DOM & CHAPTER GEOMETRY
  // --------------------------------------------------------------------------
  function buildStoryDOM() {
    storyTrackEl.innerHTML = "";
    chapterRailEl.innerHTML = "";
    chapterCaptions = [];
    railDots = [];
    document.querySelectorAll(".chapter-caption").forEach((el) => el.remove());

    STORY_CHAPTERS.forEach((chapter, idx) => {
      const section = document.createElement("section");
      section.className = "story-chapter";
      section.dataset.chapter = String(idx);
      storyTrackEl.appendChild(section);

      let captionEl = null;
      if (chapter.title || chapter.line) {
        captionEl = document.createElement("article");
        captionEl.className = `chapter-caption pos-${chapter.captionPos || "bottom-left"}`;
        captionEl.innerHTML = `
          ${chapter.eyebrow ? `<div class="chapter-eyebrow">${escapeHtml(chapter.eyebrow)}</div>` : ""}
          ${chapter.title ? `<h2 class="chapter-title">${escapeHtml(chapter.title)}</h2>` : ""}
          ${chapter.line ? `<p class="chapter-line">${escapeHtml(chapter.line)}</p>` : ""}
        `;
        document.body.appendChild(captionEl);
      }
      chapterCaptions.push(captionEl);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "rail-dot" + (idx === 0 ? " is-active" : "");
      dot.setAttribute("aria-label", chapter.title || chapter.diamondName || `Chapter ${idx + 1}`);
      dot.addEventListener("click", () => scrollToChapter(idx));
      chapterRailEl.appendChild(dot);
      railDots.push(dot);
    });
  }

  function scrollToChapter(index) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const totalChapters = STORY_CHAPTERS.length;
    if (totalChapters <= 1) return;
    const targetY = (index / (totalChapters - 1)) * maxScroll;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }

  function getChapterStageBox(chapter) {
    const mode = chapter.layoutMode || "wide-top";
    if (mode === "side-right" && width >= 820) {
      return {
        x: width * 0.42,
        y: height * 0.1,
        w: width * 0.52,
        h: height * 0.8,
      };
    }
    if (mode === "center-upper") {
      return {
        x: width * 0.08,
        y: height * 0.09,
        w: width * 0.84,
        h: height * 0.66,
      };
    }
    // "wide-top": reserves top for "Riddhu" and bottom corner for couple
    const topReserve = clamp(height * 0.165, 102, 148);
    const bottomReserve = width >= 820 ? height * 0.07 : height * 0.22;
    return {
      x: width >= 820 ? width * 0.12 : width * 0.05,
      y: topReserve,
      w: width >= 820 ? width * 0.78 : width * 0.9,
      h: Math.max(160, height - topReserve - bottomReserve),
    };
  }

  function getFittedRect(srcW, srcH, box) {
    const srcRatio = srcW / srcH;
    const boxRatio = box.w / box.h;
    let drawW, drawH;

    if (srcRatio > boxRatio) {
      drawW = box.w;
      drawH = box.w / srcRatio;
    } else {
      drawH = box.h;
      drawW = box.h * srcRatio;
    }

    return {
      x: box.x + (box.w - drawW) * 0.5,
      y: box.y + (box.h - drawH) * 0.5,
      w: drawW,
      h: drawH,
    };
  }

  // --------------------------------------------------------------------------
  // 6. CHAPTER SAMPLING (PORTRAIT, HEART, INFINITY)
  // --------------------------------------------------------------------------
  function sampleSourceToPoints(source, srcW, srcH, chapter) {
    const box = getChapterStageBox(chapter);
    const rect = getFittedRect(srcW, srcH, box);

    let effectiveStep = chapter.pixelStep || 5;
    const maxCells = 16500;
    const estimatedCells = (rect.w / effectiveStep) * (rect.h / effectiveStep);
    if (estimatedCells > maxCells) {
      effectiveStep = Math.ceil(Math.sqrt((rect.w * rect.h) / maxCells));
    }

    const cols = Math.max(28, Math.floor(rect.w / effectiveStep));
    const rows = Math.max(28, Math.floor(rect.h / effectiveStep));

    const offCanvas = document.createElement("canvas");
    offCanvas.width = cols;
    offCanvas.height = rows;
    const offCtx = offCanvas.getContext("2d");
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = "high";
    offCtx.drawImage(source, 0, 0, cols, rows);

    const imgData = offCtx.getImageData(0, 0, cols, rows).data;
    const lumGrid = new Float32Array(cols * rows);
    const nonZero = [];

    for (let i = 0; i < cols * rows; i++) {
      const idx = i * 4;
      const lum =
        ((0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2]) / 255) *
        (imgData[idx + 3] / 255);
      lumGrid[i] = lum;
      if (lum > 0.02) nonZero.push(lum);
    }

    let hiRef = 0.95;
    if (nonZero.length > 20) {
      nonZero.sort((a, b) => a - b);
      hiRef = Math.max(0.28, nonZero[Math.floor(nonZero.length * 0.985)]);
    }

    // Separable 9x9 local contrast enhancement
    const blurH = new Float32Array(cols * rows);
    const blurV = new Float32Array(cols * rows);
    const rBlur = 4;
    for (let gy = 0; gy < rows; gy++) {
      const rowOff = gy * cols;
      for (let gx = 0; gx < cols; gx++) {
        let sum = 0;
        let cnt = 0;
        const x0 = Math.max(0, gx - rBlur);
        const x1 = Math.min(cols - 1, gx + rBlur);
        for (let x = x0; x <= x1; x++) {
          sum += lumGrid[rowOff + x];
          cnt++;
        }
        blurH[rowOff + gx] = sum / cnt;
      }
    }
    for (let gy = 0; gy < rows; gy++) {
      const y0 = Math.max(0, gy - rBlur);
      const y1 = Math.min(rows - 1, gy + rBlur);
      for (let gx = 0; gx < cols; gx++) {
        let sum = 0;
        let cnt = 0;
        for (let y = y0; y <= y1; y++) {
          sum += blurH[y * cols + gx];
          cnt++;
        }
        blurV[gy * cols + gx] = sum / cnt;
      }
    }

    const points = [];
    const normDenom = Math.max(0.2, hiRef - 0.012);
    const detailBoost = chapter.detailBoost != null ? chapter.detailBoost : 1.0;
    const cutoff = chapter.shadowCutoff != null ? chapter.shadowCutoff : 0.06;

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const i = gy * cols + gx;
        const rawLum = lumGrid[i];
        const normLum = clamp((rawLum - 0.012) / normDenom, 0, 1);
        const normBlur = clamp((blurV[i] - 0.012) / normDenom, 0, 1);
        const localEnhanced = clamp(normLum + (normLum - normBlur) * detailBoost, 0, 1);

        let edge = 0;
        if (gx > 0 && gx < cols - 1 && gy > 0 && gy < rows - 1) {
          const tl = lumGrid[(gy - 1) * cols + (gx - 1)];
          const tc = lumGrid[(gy - 1) * cols + gx];
          const tr = lumGrid[(gy - 1) * cols + (gx + 1)];
          const ml = lumGrid[gy * cols + (gx - 1)];
          const mr = lumGrid[gy * cols + (gx + 1)];
          const bl = lumGrid[(gy + 1) * cols + (gx - 1)];
          const bc = lumGrid[(gy + 1) * cols + gx];
          const br = lumGrid[(gy + 1) * cols + (gx + 1)];
          const sx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const sy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          edge = clamp(Math.hypot(sx, sy) * 0.85, 0, 1);
        }

        if (rawLum < 0.018 && edge < 0.14) continue;

        const intensity = clamp(0.82 * Math.pow(localEnhanced, 0.96) + 0.22 * edge, 0, 1);
        if (intensity < cutoff) continue;

        const tx = rect.x + (gx + 0.5) * (rect.w / cols);
        const ty = rect.y + (gy + 0.5) * (rect.h / rows);
        const baseSize = lerp(effectiveStep * 0.54, effectiveStep * 1.18, Math.pow(intensity, 0.84));
        const baseAlpha = clamp(0.16 + Math.pow(intensity, 1.02) * 0.84, 0.06, 1);

        points.push({
          tx,
          ty,
          nx: (tx - rect.x) / rect.w,
          ny: (ty - rect.y) / rect.h,
          brightness: intensity,
          size: baseSize,
          alpha: baseAlpha,
        });
      }
    }

    points.sort((a, b) => a.nx * 0.65 + a.ny * 0.35 - (b.nx * 0.65 + b.ny * 0.35));
    return { points, rect };
  }

  function generateProceduralShapeCanvas(kind, chapter) {
    if (kind === "love_infinity") {
      const w = 920;
      const h = 560;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");

      g.fillStyle = "#000000";
      g.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const infY = 175;

      function drawLemniscate(scale, lw, alpha) {
        g.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.025) {
          const denom = 1 + Math.sin(t) * Math.sin(t);
          const x = (scale * Math.cos(t)) / denom;
          const y = (scale * Math.sin(t) * Math.cos(t)) / denom;
          const px = cx + x;
          const py = infY + y;
          if (t === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        g.lineWidth = lw;
        g.stroke();
      }

      // Luminous Infinity symbol crowned above "I Love You"
      drawLemniscate(185, 22, 0.16);
      drawLemniscate(185, 11, 0.52);
      drawLemniscate(185, 4.8, 0.98);
      drawLemniscate(156, 2.2, 0.44);

      const cGrad = g.createRadialGradient(cx, infY, 2, cx, infY, 32);
      cGrad.addColorStop(0, "rgba(255,255,255,1)");
      cGrad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = cGrad;
      g.beginPath();
      g.arc(cx, infY, 32, 0, Math.PI * 2);
      g.fill();

      // Crisp diamond-pixel "I Love You" centered beneath the Infinity loop
      const phrase = (chapter && chapter.diamondText) || "I Love You";
      const fontFamily = '"Cinzel", Georgia, "Times New Roman", serif';
      let fontSize = 114;
      g.font = `600 ${fontSize}px ${fontFamily}`;
      const refW = drawTrackedText(g, phrase, cx, 392, fontSize * 0.09, false);
      if (refW > w * 0.84) {
        fontSize *= (w * 0.84) / refW;
        g.font = `600 ${fontSize}px ${fontFamily}`;
      }
      g.fillStyle = "#ffffff";
      drawTrackedText(g, phrase, cx, 392, fontSize * 0.09, true);

      // Subtle outer starry arc framing both Infinity & "I Love You"
      g.strokeStyle = "rgba(255, 255, 255, 0.2)";
      g.lineWidth = 2.6;
      g.beginPath();
      g.ellipse(cx, h * 0.52, 415, 232, 0, 0, Math.PI * 2);
      g.stroke();

      for (let s = 0; s < 48; s++) {
        const ang = (s / 48) * Math.PI * 2;
        const rx = 385 + ((s * 29) % 55);
        const ry = 212 + ((s * 17) % 38);
        const sx = cx + Math.cos(ang) * rx;
        const sy = h * 0.52 + Math.sin(ang) * ry;
        g.fillStyle = "rgba(255, 255, 255, 0.72)";
        g.beginPath();
        g.arc(sx, sy, 2.2, 0, Math.PI * 2);
        g.fill();
      }

      return c;
    }

    const w = 760;
    const h = 580;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");

    g.fillStyle = "#000000";
    g.fillRect(0, 0, w, h);

    if (kind === "heart") {
      const cx = w * 0.5;
      const cy = h * 0.48;

      g.save();
      g.translate(cx, cy + 12);
      g.rotate(-0.2);
      g.strokeStyle = "rgba(255, 255, 255, 0.32)";
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, 0, 290, 88, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();

      function traceHeart(scale) {
        g.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.03) {
          const x = 16 * Math.pow(Math.sin(t), 3);
          const y = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const px = cx + x * scale;
          const py = cy + y * scale;
          if (t === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
      }

      const rad = g.createRadialGradient(cx - 35, cy - 45, 10, cx, cy, 220);
      rad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      rad.addColorStop(0.55, "rgba(215, 225, 240, 0.55)");
      rad.addColorStop(1, "rgba(110, 125, 145, 0.2)");
      traceHeart(11.6);
      g.fillStyle = rad;
      g.fill();

      [11.6, 9.2, 6.6].forEach((sc, idx) => {
        traceHeart(sc);
        g.strokeStyle = `rgba(255, 255, 255, ${0.95 - idx * 0.25})`;
        g.lineWidth = idx === 0 ? 5 : 2.5;
        g.stroke();
      });

      for (let s = 0; s < 55; s++) {
        const ang = (s / 55) * Math.PI * 2;
        const r = 215 + ((s * 37) % 120);
        const sx = cx + Math.cos(ang) * r;
        const sy = cy + Math.sin(ang) * r * 0.68;
        g.fillStyle = "rgba(255, 255, 255, 0.72)";
        g.beginPath();
        g.arc(sx, sy, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // Infinity Halo
      const cx = w * 0.5;
      const cy = h * 0.5;

      function drawLemniscate(scale, lw, alpha) {
        g.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.025) {
          const denom = 1 + Math.sin(t) * Math.sin(t);
          const x = (scale * Math.cos(t)) / denom;
          const y = (scale * Math.sin(t) * Math.cos(t)) / denom;
          const px = cx + x;
          const py = cy + y;
          if (t === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        g.lineWidth = lw;
        g.stroke();
      }

      drawLemniscate(265, 26, 0.16);
      drawLemniscate(265, 13, 0.52);
      drawLemniscate(265, 5, 0.98);
      drawLemniscate(220, 2.5, 0.45);

      g.strokeStyle = "rgba(255, 255, 255, 0.25)";
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, cy, 315, 165, 0, 0, Math.PI * 2);
      g.stroke();

      const cGrad = g.createRadialGradient(cx, cy, 2, cx, cy, 38);
      cGrad.addColorStop(0, "rgba(255,255,255,1)");
      cGrad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = cGrad;
      g.beginPath();
      g.arc(cx, cy, 38, 0, Math.PI * 2);
      g.fill();
    }

    return c;
  }

  // --------------------------------------------------------------------------
  // 7. MASTER DRONE POOL & OPENING DIAMOND-PIXEL NAME ("Riddhu")
  // --------------------------------------------------------------------------
  function buildMasterDronePool(preserveExistingPositions, keepTimeline) {
    const chapterSamples = STORY_CHAPTERS.map((ch, idx) => {
      if (ch.type === "image") {
        const img = loadedImages.get(idx);
        if (!img) return { points: [], rect: { x: 0, y: 0, w: width, h: height } };
        return sampleSourceToPoints(img, img.width, img.height, ch);
      }
      const procCanvas = generateProceduralShapeCanvas(ch.type, ch);
      return sampleSourceToPoints(procCanvas, procCanvas.width, procCanvas.height, ch);
    });

    const maxCount = Math.max(1, ...chapterSamples.map((s) => s.points.length));
    const numChapters = STORY_CHAPTERS.length;

    const chapterSlotTables = chapterSamples.map((sample) => {
      const pts = sample.points;
      const M = pts.length;
      const slots = new Array(maxCount);

      if (M === 0) {
        for (let i = 0; i < maxCount; i++) {
          slots[i] = { tx: width * 0.5, ty: height * 0.5, nx: 0.5, ny: 0.5, brightness: 0, size: 0, alpha: 0, active: false };
        }
        return slots;
      }

      for (let j = 0; j < M; j++) {
        let s = Math.min(maxCount - 1, Math.floor((j * maxCount) / M));
        while (slots[s]) s = (s + 1) % maxCount;
        slots[s] = {
          tx: pts[j].tx,
          ty: pts[j].ty,
          nx: pts[j].nx,
          ny: pts[j].ny,
          brightness: pts[j].brightness,
          size: pts[j].size,
          alpha: pts[j].alpha,
          active: true,
        };
      }

      let fallback = slots.find(Boolean);
      for (let i = 0; i < maxCount; i++) {
        if (slots[i]) fallback = slots[i];
        else {
          slots[i] = {
            tx: fallback.tx,
            ty: fallback.ty,
            nx: fallback.nx,
            ny: fallback.ny,
            brightness: 0,
            size: 0,
            alpha: 0,
            active: false,
          };
        }
      }
      return slots;
    });

    const ch0Rect = chapterSamples[0].rect;
    const c0X = ch0Rect.x + ch0Rect.w * 0.5;
    const c0Y = ch0Rect.y + ch0Rect.h * 0.5;
    const maxRadius = Math.hypot(ch0Rect.w * 0.5, ch0Rect.h * 0.5) || 1;
    const introStart = SETTINGS.skyIntroDelay;
    const duration = SETTINGS.formationDuration;

    const newPool = new Array(maxCount);
    for (let i = 0; i < maxCount; i++) {
      const targets = new Array(numChapters);
      for (let c = 0; c < numChapters; c++) {
        targets[c] = chapterSlotTables[c][i];
      }

      const t0 = targets[0];
      const distNorm = Math.hypot(t0.tx - c0X, t0.ty - c0Y) / maxRadius;
      const delay = introStart + duration * clamp(0.02 + 0.24 * distNorm + Math.random() * 0.08, 0, 0.34);

      const angle = Math.random() * Math.PI * 2;
      const spread = Math.max(width, height) * (0.26 + Math.random() * 0.44);
      const sx = clamp(width * 0.5 + Math.cos(angle) * spread, 10, width - 10);
      const sy = clamp(height * 0.36 + Math.sin(angle) * spread * 0.52, 8, height * 0.78);

      const idx = t0.tx - sx;
      const idy = t0.ty - sy;
      const ilen = Math.hypot(idx, idy) || 1;
      const introArcMag = (0.35 + Math.random() * 0.5) * Math.min(180, ilen * 0.32);

      // Precompute fast perpendicular transition vectors between consecutive chapters (zero trig in loop)
      const morphVecs = new Array(Math.max(1, numChapters - 1));
      for (let c = 0; c < numChapters - 1; c++) {
        const a = targets[c];
        const b = targets[c + 1];
        const dx = b.tx - a.tx;
        const dy = b.ty - a.ty;
        const len = Math.hypot(dx, dy) || 1;
        const arcMag = (Math.random() - 0.5) * 140;
        morphVecs[c] = { px: (-dy / len) * arcMag, py: (dx / len) * arcMag };
      }

      newPool[i] = {
        targets,
        morphVecs,
        sx,
        sy,
        introPerpX: (-idy / ilen) * introArcMag,
        introPerpY: (idx / ilen) * introArcMag,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        delay,
        flightDuration: introStart + duration - delay,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 2.4,
        glintGate: 0.8 + Math.random() * 0.18,
        energy: 0,
        introLocked: preserveExistingPositions,
      };
    }

    dronePool = newPool;
    buildOpeningNameParticles(preserveExistingPositions);

    if (!preserveExistingPositions && !keepTimeline) {
      showStartTime = performance.now();
      nameRevealed = false;
      nameRevealTime = 0;
    }
  }

  function drawTrackedText(tCtx, text, centerX, centerY, trackingPx, draw) {
    const chars = Array.from(text);
    const widths = new Array(chars.length);
    let totalW = 0;
    for (let i = 0; i < chars.length; i++) {
      const w = tCtx.measureText(chars[i]).width;
      widths[i] = w;
      totalW += w;
    }
    if (chars.length > 1) totalW += trackingPx * (chars.length - 1);
    if (!draw) return totalW;

    let cursorX = centerX - totalW * 0.5;
    tCtx.textAlign = "left";
    tCtx.textBaseline = "middle";
    for (let i = 0; i < chars.length; i++) {
      tCtx.fillText(chars[i], cursorX, centerY);
      cursorX += widths[i] + trackingPx;
    }
    return totalW;
  }

  function buildOpeningNameParticles(preserveMotion) {
    const ch0 = STORY_CHAPTERS[0];
    const text = (ch0.diamondName || "").trim();
    if (!text) {
      nameParticles = [];
      return;
    }

    const box = {
      x: width * 0.14,
      y: clamp(height * 0.03, 16, 38),
      w: width * 0.72,
      h: clamp(height * 0.115, 58, 90),
    };

    const nameStep = 3;
    const cols = Math.max(24, Math.floor(box.w / nameStep));
    const rows = Math.max(14, Math.floor(box.h / nameStep));

    const tCanvas = document.createElement("canvas");
    tCanvas.width = cols;
    tCanvas.height = rows;
    const tCtx = tCanvas.getContext("2d");

    const fontFamily = '"Cinzel", Georgia, "Times New Roman", serif';
    let fontSize = rows * 0.74;
    tCtx.font = `600 ${fontSize}px ${fontFamily}`;
    const refW = drawTrackedText(tCtx, text, cols * 0.5, rows * 0.5, fontSize * 0.14, false);
    if (refW > cols * 0.9) {
      fontSize *= (cols * 0.9) / refW;
      tCtx.font = `600 ${fontSize}px ${fontFamily}`;
    }

    const tracking = fontSize * 0.14;
    const finalW = Math.max(1, drawTrackedText(tCtx, text, cols * 0.5, rows * 0.52, tracking, false));
    tCtx.fillStyle = "#ffffff";
    drawTrackedText(tCtx, text, cols * 0.5, rows * 0.52, tracking, true);

    const imgData = tCtx.getImageData(0, 0, cols, rows).data;
    const textLeft = cols * 0.5 - finalW * 0.5;
    const list = [];

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const a = imgData[(gy * cols + gx) * 4 + 3] / 255;
        if (a < 0.22) continue;

        const tx = box.x + (gx + 0.5) * nameStep;
        const ty = box.y + (gy + 0.5) * nameStep;
        const nx = clamp((gx - textLeft) / finalW, 0, 1);
        const brightness = clamp(0.55 + a * 0.42, 0.55, 0.97);

        list.push({
          nx,
          tx,
          ty,
          sx: tx + (Math.random() - 0.5) * 80,
          sy: ty + 24 + Math.random() * 52,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          arcX: (Math.random() - 0.5) * 26,
          delay: 0.04 + nx * 0.48 + Math.random() * 0.06,
          flightDuration: 0.85,
          brightness,
          size: lerp(nameStep * 0.65, nameStep * 1.18, Math.pow(a, 0.78)),
          alpha: clamp(0.24 + brightness * 0.76, 0.24, 1),
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 1.8 + Math.random() * 2.5,
          glintGate: 0.76 + Math.random() * 0.2,
          energy: 0,
          locked: preserveMotion,
        });
      }
    }

    nameParticles = list;
  }

  // --------------------------------------------------------------------------
  // 8. SCROLL MAPPING & OVERLAY SYNC
  // --------------------------------------------------------------------------
  function computeTargetStoryPos() {
    const numChapters = STORY_CHAPTERS.length;
    if (numChapters <= 1) return 0;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const sNorm = clamp(window.scrollY / maxScroll, 0, 1) * (numChapters - 1);
    const base = Math.min(numChapters - 2, Math.floor(sNorm));
    const frac = sNorm - base;

    let morphT = 0;
    if (frac > 0.2) {
      morphT = frac >= 0.8 ? 1 : easeInOutCubic((frac - 0.2) / 0.6);
    }

    return clamp(base + morphT, 0, numChapters - 1);
  }

  function updateStoryOverlays() {
    const activeIdx = Math.round(smoothStoryPos);
    if (activeIdx !== lastActiveRailIdx) {
      lastActiveRailIdx = activeIdx;
      for (let i = 0; i < railDots.length; i++) {
        railDots[i].classList.toggle("is-active", i === activeIdx);
      }
    }

    for (let i = 0; i < chapterCaptions.length; i++) {
      const el = chapterCaptions[i];
      if (!el) continue;

      const delta = i - smoothStoryPos;
      const dist = Math.abs(delta);
      const vis = clamp(1 - dist / 0.36, 0, 1);
      const opacity = easeInOutCubic(vis);

      el.style.opacity = opacity.toFixed(3);
      if (opacity > 0.005) {
        const pos = STORY_CHAPTERS[i].captionPos || "bottom-left";
        const yShift = delta * 32;
        if (pos === "bottom-center") {
          el.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
        } else if (pos === "side-left") {
          if (width <= 820) {
            el.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
          } else {
            el.style.transform = `translate3d(0, calc(-50% + ${yShift.toFixed(1)}px), 0)`;
          }
        } else {
          el.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0)`;
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // 9. STARFIELD & FAST 60 FPS ANIMATION LOOP
  // --------------------------------------------------------------------------
  function createStarfieldAndFireflies() {
    const starCount = Math.floor(clamp((width * height) / 7200, 140, 260));
    bgStars = [];
    for (let i = 0; i < starCount; i++) {
      const isHero = Math.random() < 0.14;
      bgStars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.88,
        size: isHero ? 1.8 + Math.random() * 1.4 : 0.8 + Math.random() * 1.3,
        alpha: isHero ? 0.65 + Math.random() * 0.35 : 0.3 + Math.random() * 0.58,
        speed: 1.1 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        parallax: 0.08 + Math.random() * 0.22,
        hasGlint: isHero || Math.random() < 0.28,
        isHero,
      });
    }

    fireflies = [];
    const coupleX = width >= 820 ? width * 0.14 : width * 0.5;
    const hillY = height * 0.9;
    for (let i = 0; i < 14; i++) {
      fireflies.push({
        x: coupleX + (Math.random() - 0.5) * width * 0.45,
        y: hillY - 6 - Math.random() * 44,
        size: 1.0 + Math.random() * 1.3,
        speed: 1.0 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function animate(now) {
    requestAnimationFrame(animate);

    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.04, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    const elapsedSec = (now - showStartTime) / 1000;
    const timeSec = now / 1000;
    const effectiveElapsed = elapsedSec + (userScrolled ? 5.5 : 0);

    targetStoryPos = computeTargetStoryPos();
    smoothStoryPos += (targetStoryPos - smoothStoryPos) * (1 - Math.exp(-8.5 * dt));
    if (Math.abs(targetStoryPos - smoothStoryPos) < 0.0004) {
      smoothStoryPos = targetStoryPos;
    }

    updateStoryOverlays();

    // 1) Pure midnight-black sky background
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    // 2) Shining & twinkling night sky stars (extra radiant during initial 3s sky)
    const scrollParallax = smoothStoryPos * 120;
    const skyShineMult = effectiveElapsed < SETTINGS.skyIntroDelay ? 1.18 : 0.82;
    const starShineQueue = [];

    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const tw = 0.42 + 0.58 * Math.sin(timeSec * s.speed + s.phase);
      const sy = ((s.y - scrollParallax * s.parallax) % height + height) % height;
      const a = clamp(s.alpha * tw * skyShineMult, 0.12, 1);

      ctx.globalAlpha = a;
      ctx.fillStyle = s.isHero ? "#ffffff" : "#e2e8f0";
      ctx.fillRect(s.x - s.size * 0.5, sy - s.size * 0.5, s.size, s.size);

      if (s.isHero || (s.hasGlint && tw > 0.58)) {
        starShineQueue.push(s.x, sy, s.size, a, tw, s.isHero);
      }
    }

    if (starShineQueue.length > 0) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < starShineQueue.length; i += 6) {
        const sx = starShineQueue[i];
        const sy = starShineQueue[i + 1];
        const size = starShineQueue[i + 2];
        const a = starShineQueue[i + 3];
        const tw = starShineQueue[i + 4];
        const isHero = starShineQueue[i + 5];

        if (isHero) {
          const haloSize = size * (5.5 + 3.0 * tw);
          ctx.globalAlpha = a * 0.45;
          ctx.drawImage(sprites.glow, sx - haloSize * 0.5, sy - haloSize * 0.5, haloSize, haloSize);
        }

        const gSize = size * (isHero ? 9.5 : 7.5) * (0.65 + 0.55 * tw);
        ctx.globalAlpha = clamp(a * (isHero ? 0.92 : 0.72), 0, 1);
        ctx.drawImage(sprites.glint, sx - gSize * 0.5, sy - gSize * 0.5, gSize, gSize);
      }
      ctx.globalCompositeOperation = "source-over";
    }

    // 3) Pre-rendered Half Moon, Moonlit Hill & Boy & Girl Holding Hands
    //    Glides smoothly down out of view as viewer scrolls into Heart & Infinity pages
    const groundOut = easeInOutCubic(clamp(smoothStoryPos / 0.72, 0, 1));
    if (backdropCanvas && groundOut < 0.995) {
      const groundAlpha = 1 - groundOut;
      const dropY = groundOut * height * 0.28;
      ctx.globalAlpha = groundAlpha;
      ctx.drawImage(backdropCanvas, 0, dropY, width, height);

      for (let f = 0; f < fireflies.length; f++) {
        const ff = fireflies[f];
        const fa = (0.16 + 0.42 * (0.5 + 0.5 * Math.sin(timeSec * ff.speed + ff.phase))) * groundAlpha;
        ctx.globalAlpha = fa;
        ctx.fillStyle = "#dbeafe";
        ctx.fillRect(ff.x, ff.y + dropY + Math.sin(timeSec + ff.phase) * 3, ff.size, ff.size);
      }
    }

    pointer.vx *= 0.84;
    pointer.vy *= 0.84;

    for (let w = shockwaves.length - 1; w >= 0; w--) {
      shockwaves[w].radius += shockwaves[w].speed * dt;
      shockwaves[w].alpha -= dt * 1.1;
      if (shockwaves[w].alpha <= 0 || shockwaves[w].radius > shockwaves[w].maxRadius) {
        shockwaves.splice(w, 1);
      }
    }

    // 4) Star-to-Portrait Transition (at 5s) + Scroll Morph (Portrait -> Heart -> Infinity)
    const springK = 44;
    const damp = Math.exp(-13.2 * dt);
    const hoverRad = SETTINGS.hoverRadius;
    const hoverRadSq = hoverRad * hoverRad;
    const totalIntroEnd = SETTINGS.skyIntroDelay + SETTINGS.formationDuration;
    const canInteract = effectiveElapsed > totalIntroEnd * 0.82;
    const hasShockwaves = shockwaves.length > 0;

    const numChapters = STORY_CHAPTERS.length;
    const chA = Math.min(numChapters - 1, Math.floor(smoothStoryPos));
    const chB = Math.min(numChapters - 1, chA + 1);
    const blend = smoothStoryPos - chA;
    const morphEase = easeInOutCubic(blend);
    const morphSin = Math.sin(morphEase * Math.PI);
    const isMorphing = chA !== chB && morphEase > 0.0005;

    const sweepActive = nameRevealed && now - nameRevealTime < 1300 && smoothStoryPos < 0.2;
    const sweepPos = sweepActive ? (now - nameRevealTime) / 1050 : -1;

    const sparkleQueue = [];

    function stepAndDraw(p, baseX, baseY, size, brightness, baseAlpha, alphaMult, sweepBoost) {
      if (canInteract && pointer.active) {
        const dx = baseX + p.ox - pointer.x;
        const dy = baseY + p.oy - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < hoverRadSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const fall = 1 - dist / hoverRad;
          const falloff = fall * fall;
          const invD = 1 / dist;
          const nx = dx * invD;
          const ny = dy * invD;
          const strength = SETTINGS.hoverStrength * falloff * dt;
          p.vx += nx * strength - ny * strength * 0.16 + pointer.vx * falloff * 0.025;
          p.vy += ny * strength + nx * strength * 0.16 + pointer.vy * falloff * 0.025;
          if (falloff * 0.85 > p.energy) p.energy = falloff * 0.85;
        }
      }

      if (hasShockwaves) {
        for (let w = 0; w < shockwaves.length; w++) {
          const sw = shockwaves[w];
          const sdx = baseX + p.ox - sw.x;
          const sdy = baseY + p.oy - sw.y;
          const sdist = Math.hypot(sdx, sdy) || 1;
          const band = Math.abs(sdist - sw.radius);
          if (band < 34) {
            const waveForce = (1 - band / 34) * sw.alpha * 220 * dt;
            p.vx += (sdx / sdist) * waveForce;
            p.vy += (sdy / sdist) * waveForce;
            p.energy = Math.max(p.energy, (1 - band / 34) * 0.7);
          }
        }
      }

      if (p.ox !== 0 || p.oy !== 0 || p.vx !== 0 || p.vy !== 0) {
        p.vx = (p.vx - p.ox * springK * dt) * damp;
        p.vy = (p.vy - p.oy * springK * dt) * damp;
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
        if (Math.abs(p.ox) < 0.02 && Math.abs(p.oy) < 0.02 && Math.abs(p.vx) < 0.05 && Math.abs(p.vy) < 0.05) {
          p.ox = 0;
          p.oy = 0;
          p.vx = 0;
          p.vy = 0;
        }
      }

      if (p.energy > 0) {
        p.energy = Math.max(0, p.energy - dt * 2.2);
      }

      const drawX = baseX + p.ox;
      const drawY = baseY + p.oy;
      const twinkleWave = 0.5 + 0.5 * Math.sin(timeSec * p.twinkleSpeed + p.phase);
      const shineBoost = p.energy * 0.55 + sweepBoost + morphSin * 0.14;
      const alpha = alphaMult * clamp(baseAlpha * (0.86 + 0.14 * twinkleWave) + shineBoost * 0.32, 0.05, 1);
      const drawSize = size * (1 + p.energy * 0.22 + sweepBoost * 0.24);
      if (drawSize < 0.4 || alpha < 0.015) return;

      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites.diamond, drawX - drawSize * 0.5, drawY - drawSize * 0.5, drawSize, drawSize);

      if ((brightness > 0.7 && twinkleWave > p.glintGate) || shineBoost > 0.34) {
        sparkleQueue.push(drawX, drawY, drawSize, shineBoost, twinkleWave);
      }
    }

    // A) Render & Morph Master Drone Pool
    let lockedCount = 0;
    const totalCount = dronePool.length;

    for (let i = 0; i < totalCount; i++) {
      const p = dronePool[i];
      if (!p.introLocked && effectiveElapsed < p.delay) continue;

      const tA = p.targets[chA];
      const tB = p.targets[chB];

      let targetX, targetY, brightness, size, baseAlpha, activeFade;
      if (!isMorphing) {
        if (!tA.active) continue;
        targetX = tA.tx;
        targetY = tA.ty;
        brightness = tA.brightness;
        size = tA.size;
        baseAlpha = tA.alpha;
        activeFade = 1;
      } else {
        if (!tA.active && !tB.active) continue;
        const mv = p.morphVecs[chA];
        targetX = lerp(tA.tx, tB.tx, morphEase) + mv.px * morphSin;
        targetY = lerp(tA.ty, tB.ty, morphEase) + mv.py * morphSin;
        brightness = lerp(tA.brightness, tB.brightness, morphEase);
        size = lerp(tA.size, tB.size, morphEase);
        baseAlpha = lerp(tA.alpha, tB.alpha, morphEase);
        activeFade = lerp(tA.active ? 1 : 0, tB.active ? 1 : 0, morphEase);
      }

      let anchorX, anchorY;
      if (p.introLocked) {
        lockedCount++;
        anchorX = targetX;
        anchorY = targetY;
      } else {
        const prog = clamp((effectiveElapsed - p.delay) / Math.max(0.2, p.flightDuration), 0, 1);
        if (prog < 1) {
          const ease = easeInOutCubic(prog);
          const arcSin = Math.sin(prog * Math.PI);
          anchorX = lerp(p.sx, targetX, ease) + p.introPerpX * arcSin;
          anchorY = lerp(p.sy, targetY, ease) + p.introPerpY * arcSin;
        } else {
          p.introLocked = true;
          lockedCount++;
          anchorX = targetX;
          anchorY = targetY;
        }
      }

      let sweepBoost = 0;
      if (sweepActive && brightness > 0.38) {
        const diag = tA.nx * 0.7 + tA.ny * 0.3;
        const distWave = Math.abs(diag - sweepPos);
        if (distWave < 0.085) sweepBoost = (1 - distWave / 0.085) * 0.45;
      }

      const starIgnite = p.introLocked ? 1 : clamp((effectiveElapsed - p.delay) / 0.42, 0, 1);
      stepAndDraw(p, anchorX, anchorY, size, brightness, baseAlpha, starIgnite * activeFade, sweepBoost);
    }

    // B) Diamond-Pixel Name "Riddhu" above portrait (fades gently when scrolling into Heart page)
    if (nameRevealed && nameParticles.length > 0 && smoothStoryPos < 0.45) {
      const nameElapsed = (now - nameRevealTime) / 1000;
      const scrollOut = easeInOutCubic(clamp(smoothStoryPos / 0.4, 0, 1));
      const scrollFade = 1 - scrollOut;

      for (let i = 0; i < nameParticles.length; i++) {
        const np = nameParticles[i];
        if (nameElapsed < np.delay) continue;

        let anchorX, anchorY;
        if (np.locked) {
          anchorX = np.tx;
          anchorY = np.ty;
        } else {
          const prog = clamp((nameElapsed - np.delay) / Math.max(0.2, np.flightDuration), 0, 1);
          if (prog < 1) {
            const ease = easeInOutCubic(prog);
            const arc = Math.sin(prog * Math.PI) * np.arcX;
            anchorX = lerp(np.sx, np.tx, ease) + arc;
            anchorY = lerp(np.sy, np.ty, ease) - Math.abs(arc) * 0.35;
          } else {
            np.locked = true;
            anchorX = np.tx;
            anchorY = np.ty;
          }
        }

        if (scrollOut > 0) {
          anchorX += (np.nx - 0.5) * scrollOut * 80;
          anchorY -= scrollOut * 48;
        }

        const appearFade = clamp((nameElapsed - np.delay) / 0.3, 0, 1);
        stepAndDraw(np, anchorX, anchorY, np.size, np.brightness, np.alpha, appearFade * scrollFade, 0);
      }
    }

    // Additive sparkle glints batch
    if (sparkleQueue.length > 0) {
      ctx.globalCompositeOperation = "lighter";
      for (let s = 0; s < sparkleQueue.length; s += 5) {
        const sx = sparkleQueue[s];
        const sy = sparkleQueue[s + 1];
        const drawSize = sparkleQueue[s + 2];
        const shineBoost = sparkleQueue[s + 3];
        const twinkleWave = sparkleQueue[s + 4];
        const glintSize = drawSize * (2.6 + 2.0 * (twinkleWave + shineBoost));
        ctx.globalAlpha = clamp(0.32 + shineBoost * 0.65, 0, 1);
        ctx.drawImage(sprites.glint, sx - glintSize * 0.5, sy - glintSize * 0.5, glintSize, glintSize);
      }
    }

    // Trigger Name "Riddhu", chapter dots & scroll cue once stars form the portrait
    if (!nameRevealed && totalCount > 0) {
      const settledRatio = lockedCount / totalCount;
      if (settledRatio >= 0.97 || effectiveElapsed >= totalIntroEnd + 0.1) {
        nameRevealed = true;
        nameRevealTime = now;
        chapterRailEl.classList.add("is-visible");
        setTimeout(() => {
          if (!userScrolled && !cueShown) {
            cueShown = true;
            scrollCueEl.classList.add("is-visible");
          }
        }, 1150);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 10. IMAGE LOADING, RESIZE & BOOTSTRAP
  // --------------------------------------------------------------------------
  function loadChapterImages(onReady) {
    const imageChapters = STORY_CHAPTERS.map((ch, idx) => ({ ch, idx })).filter(
      (item) => item.ch.type === "image" && item.ch.src
    );
    if (imageChapters.length === 0) {
      onReady();
      return;
    }

    let remaining = imageChapters.length;
    imageChapters.forEach(({ ch, idx }) => {
      const img = new Image();
      img.onload = () => {
        loadedImages.set(idx, img);
        remaining--;
        if (remaining === 0) onReady();
      };
      img.onerror = () => {
        remaining--;
        if (remaining === 0) onReady();
      };
      img.src = ch.src;
    });
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildStaticBackdrop();
    createStarfieldAndFireflies();
    if (loadedImages.size > 0 || STORY_CHAPTERS.some((c) => c.type !== "image")) {
      buildMasterDronePool(true, true);
    }
  }

  function bindEvents() {
    window.addEventListener("resize", resizeCanvas);

    window.addEventListener(
      "scroll",
      () => {
        if (window.scrollY > 30 && !userScrolled) {
          userScrolled = true;
          scrollCueEl.classList.add("is-hidden");
        }
      },
      { passive: true }
    );

    window.addEventListener("pointermove", (e) => {
      const nx = e.clientX;
      const ny = e.clientY;
      if (pointer.active) {
        pointer.vx = nx - pointer.x;
        pointer.vy = ny - pointer.y;
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    });

    window.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    window.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest && e.target.closest(".chapter-rail")) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      shockwaves.push({
        x: e.clientX,
        y: e.clientY,
        radius: 10,
        speed: 420,
        alpha: 0.9,
        maxRadius: Math.max(width, height) * 0.4,
      });
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function init() {
    buildStoryDOM();
    smoothStoryPos = computeTargetStoryPos();
    if (window.scrollY > 30) {
      userScrolled = true;
    }

    resizeCanvas();
    bindEvents();

    loadChapterImages(() => {
      buildMasterDronePool(false, false);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (loadedImages.size > 0 || STORY_CHAPTERS.some((c) => c.type !== "image")) {
          buildMasterDronePool(nameRevealed, true);
        } else {
          buildOpeningNameParticles(nameRevealed);
        }
      });
    }

    requestAnimationFrame(animate);
  }

  init();
})();
