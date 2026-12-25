/**
 * Painterly 7-Layer Multiplane Canvas Engine — Ayung River to Bali Sunset Coast
 * ---------------------------------------------------------------------------
 * Extended continuous world (4600 x 1360) rendered into 7 cached offscreen
 * Canvas layers (0.20x -> 1.24x parallax), 100% immune to Dark-Reader /
 * Force-Dark color inversion and tuned for instant 60fps mobile Safari:
 *
 *   1. Extended Vertical Entry (y = 0..640, centered at ENTRY_X = 800):
 *      Exact width match (x = 467..1133) directly beneath reflecting_picture.jpg.
 *      Lets the opening photo scroll completely off the top of the screen while
 *      gliding purely vertically down the shadowed forest river before curving
 *      90° right into the Ayung gorge — zero top-edge photo clipping!
 *
 *   2. Deep Shadowed Balinese Gorge & Rapids (x = 1150..2950):
 *      Lush layered dark-green jungle canopies, feathery ferns, ribbed banana
 *      leaves, gnarled banyan trees, bamboo groves, shaded rice terraces, and
 *      faceted mossy volcanic boulders with soft misty rapids.
 *
 *   3. Canopy Parts -> Open Bali Sunset Sky & Sunlit Estuary (x = 2950..4600):
 *      Overhanging canopy lifts away, the sky opens into hazy golden-hour
 *      Bali twilight (#595e5c -> #bfa77e -> #dfc189) matching TrimmedBeach.mov,
 *      distant coastal palms & cliff silhouette frame the left, and the river
 *      widens into sunlit coastal water catching a warm golden sunset shimmer!
 */
(function () {
  "use strict";

  const WORLD_W = 4600;
  const VIEW_H = 1000;      // Visible viewport height in world units
  const VERT_TRAVEL = 360;  // Extra vertical descent runway before horizontal bend
  const WORLD_H = VIEW_H + VERT_TRAVEL; // 1360
  const Y0 = VERT_TRAVEL;   // Horizontal canyon Y origin (360)

  const LEFT_PAD = 360;
  const RIGHT_PAD = 760;
  const ENTRY_X = 800;      // Exact horizontal center of vertical pond entry

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function seeded(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* =========================================================================
     Painterly Botanical & Rock Primitives (Strict Dark Shadowed Palette)
     ========================================================================= */

  function paintFoliageMass(ctx, x0, x1, baseFn, heightFn, step, seedOffset, palette, hangDown) {
    const count = Math.ceil((x1 - x0) / step);
    const dir = hangDown ? 1 : -1;

    ctx.beginPath();
    const anchorY = hangDown ? -40 : WORLD_H + 80;
    ctx.moveTo(x0, anchorY);
    for (let i = 0; i <= count; i++) {
      const x = x0 + (i / count) * (x1 - x0);
      const y = baseFn(x) + dir * heightFn(x) * (0.58 + 0.34 * seeded(i * 1.7 + seedOffset));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(x1, anchorY);
    ctx.closePath();
    ctx.fillStyle = palette[0];
    ctx.fill();

    for (let pass = 0; pass < palette.length; pass++) {
      const col = palette[pass];
      const passScale = 1 - pass * 0.16;
      const yShift = dir * (pass * 14);
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i <= count; i++) {
        const x =
          x0 +
          (i / count) * (x1 - x0) +
          (seeded(i * 3.1 + pass * 19 + seedOffset) - 0.5) * step * 0.85;
        const r1 = seeded(i * 2.3 + pass * 11 + seedOffset);
        const r2 = seeded(i * 5.7 + pass * 7 + seedOffset);
        const h = heightFn(x) * (0.56 + 0.52 * r1) * passScale;
        if (h < 2) continue;
        const cy = baseFn(x) + dir * h * 0.72 + yShift;
        const rx = step * (0.72 + 0.52 * r2);
        const ry = rx * (0.64 + 0.28 * r1);
        ctx.moveTo(x + rx, cy);
        ctx.ellipse(x, cy, rx, ry, (r2 - 0.5) * 0.4, 0, Math.PI * 2);

        const cx2 = x + (r1 - 0.5) * rx * 0.9;
        const cy2 = cy + dir * ry * 0.45;
        const r2x = rx * 0.68;
        const r2y = ry * 0.66;
        ctx.moveTo(cx2 + r2x, cy2);
        ctx.ellipse(cx2, cy2, r2x, r2y, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  function paintFernFrond(ctx, x, y, len, angle, curl, fill, stemColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const tipX = len;
    const tipY = curl * len;
    const cpX = len * 0.52;
    const cpY = curl * len * 0.32;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
    ctx.strokeStyle = stemColor || fill;
    ctx.lineWidth = Math.max(1.4, len * 0.02);
    ctx.stroke();

    const pairs = Math.max(7, Math.round(len / 11));
    ctx.fillStyle = fill;
    for (let i = 1; i < pairs; i++) {
      const t = i / pairs;
      const inv = 1 - t;
      const px = 2 * inv * t * cpX + t * t * tipX;
      const py = 2 * inv * t * cpY + t * t * tipY;
      const tx = 2 * inv * cpX + 2 * t * (tipX - cpX);
      const ty = 2 * inv * cpY + 2 * t * (tipY - cpY);
      const tang = Math.atan2(ty, tx);

      const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const pinnaLen = len * 0.21 * envelope;
      const pinnaW = Math.max(2.2, pinnaLen * 0.24);

      for (const side of [-1, 1]) {
        const pa = tang + side * (1.12 - t * 0.32);
        const ex = px + Math.cos(pa) * pinnaLen;
        const ey = py + Math.sin(pa) * pinnaLen;
        const mx = (px + ex) * 0.5 + Math.cos(tang) * pinnaLen * 0.16;
        const my = (py + ey) * 0.5 + Math.sin(tang) * pinnaLen * 0.16;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(mx - Math.sin(pa) * pinnaW, my + Math.cos(pa) * pinnaW, ex, ey);
        ctx.quadraticCurveTo(mx + Math.sin(pa) * pinnaW, my - Math.cos(pa) * pinnaW, px, py);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function paintBroadLeaf(ctx, x, y, len, width, angle, fill, veinColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.28, -width * 0.85, len * 0.74, -width * 0.72, len, 0);
    ctx.bezierCurveTo(len * 0.74, width * 0.72, len * 0.28, width * 0.85, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.28, width * 0.85, len * 0.74, width * 0.72, len, 0);
    ctx.closePath();
    ctx.fillStyle = "rgba(4, 10, 7, 0.26)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(len * 0.5, -width * 0.04, len * 0.92, 0);
    ctx.strokeStyle = veinColor || "rgba(62, 92, 54, 0.35)";
    ctx.lineWidth = Math.max(1.1, width * 0.055);
    ctx.stroke();

    ctx.restore();
  }

  function paintJungleCluster(ctx, x, y, scale, seed, palette) {
    const r = (k) => seeded(seed * 7.3 + k * 3.1);
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI * 0.86 + (i / 2) * Math.PI * 0.72 + (r(i) - 0.5) * 0.24;
      paintBroadLeaf(
        ctx,
        x + (r(i + 10) - 0.5) * 26 * scale,
        y + 8 * scale,
        (68 + r(i + 20) * 44) * scale,
        (22 + r(i + 30) * 14) * scale,
        ang,
        palette[i % palette.length],
        palette[palette.length - 1]
      );
    }
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI * 0.92 + (i / 3) * Math.PI * 0.84 + (r(i + 40) - 0.5) * 0.18;
      const curl = ang < -Math.PI * 0.5 ? -0.22 : 0.22;
      paintFernFrond(
        ctx,
        x + (r(i + 50) - 0.5) * 32 * scale,
        y + 10 * scale,
        (78 + r(i + 60) * 48) * scale,
        ang,
        curl,
        palette[(i + 1) % palette.length],
        palette[0]
      );
    }
  }

  function paintVolcanicBoulder(ctx, cx, cy, rx, ry, seed, inWater) {
    ctx.save();
    ctx.translate(cx, cy);
    const r = (k) => seeded(seed * 13.7 + k * 5.3);

    const pts = [
      [-rx * 0.98,  ry * 0.18],
      [-rx * 0.92, -ry * (0.28 + r(1) * 0.14)],
      [-rx * (0.58 + r(2) * 0.1), -ry * (0.76 + r(3) * 0.16)],
      [-rx * (0.14 + r(4) * 0.1), -ry * (0.94 + r(5) * 0.12)],
      [ rx * (0.34 + r(6) * 0.1), -ry * (0.86 + r(7) * 0.14)],
      [ rx * (0.76 + r(8) * 0.08), -ry * (0.46 + r(9) * 0.14)],
      [ rx * 0.98,  ry * 0.12],
      [ rx * 0.72,  ry * 0.36],
      [ 0,          ry * 0.42],
      [-rx * 0.72,  ry * 0.34],
    ];

    const traceRock = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        ctx.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5);
      }
      ctx.closePath();
    };

    if (inWater) {
      const sh = ctx.createRadialGradient(0, ry * 0.36, rx * 0.2, 0, ry * 0.36, rx * 1.25);
      sh.addColorStop(0, "rgba(4, 12, 14, 0.72)");
      sh.addColorStop(0.7, "rgba(6, 18, 20, 0.32)");
      sh.addColorStop(1, "rgba(6, 18, 20, 0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(2, ry * 0.34, rx * 1.22, ry * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(0, ry * 0.26, rx * 1.07, ry * 0.30, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.strokeStyle = "rgba(116, 162, 158, 0.26)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      const sh = ctx.createRadialGradient(4, ry * 0.42, rx * 0.1, 4, ry * 0.42, rx * 1.2);
      sh.addColorStop(0, "rgba(4, 10, 7, 0.75)");
      sh.addColorStop(1, "rgba(4, 10, 7, 0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(4, ry * 0.42, rx * 1.18, ry * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    traceRock();
    const rockGrad = ctx.createLinearGradient(-rx * 0.6, -ry, rx * 0.7, ry * 0.5);
    rockGrad.addColorStop(0, "#3a4642");
    rockGrad.addColorStop(0.45, "#232f2e");
    rockGrad.addColorStop(1, "#111919");
    ctx.fillStyle = rockGrad;
    ctx.fill();

    ctx.save();
    traceRock();
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(-rx * 0.25, -ry * 0.08);
    ctx.lineTo(rx * 0.35, -ry * 0.32);
    ctx.lineTo(rx * 1.1, ry * 0.18);
    ctx.lineTo(rx * 0.8, ry * 0.6);
    ctx.lineTo(-rx * 0.95, ry * 0.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(11, 18, 18, 0.72)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-rx * 0.95, ry * 0.12);
    ctx.lineTo(-rx * 0.58, -ry * 0.78);
    ctx.lineTo(rx * 0.05, -ry * 0.45);
    ctx.lineTo(-rx * 0.22, ry * 0.08);
    ctx.closePath();
    ctx.fillStyle = "rgba(74, 88, 80, 0.28)";
    ctx.fill();

    if (inWater) {
      ctx.fillStyle = "rgba(7, 16, 17, 0.65)";
      ctx.fillRect(-rx * 1.1, ry * 0.06, rx * 2.2, ry * 0.5);
    }

    const mossGrad = ctx.createLinearGradient(0, -ry, 0, -ry * 0.05);
    mossGrad.addColorStop(0, "#3d4e29");
    mossGrad.addColorStop(0.55, "#29391d");
    mossGrad.addColorStop(1, "#162413");
    ctx.fillStyle = mossGrad;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, -ry * 0.24);
    ctx.bezierCurveTo(-rx * 0.62, -ry * 1.05, rx * 0.42, -ry * 1.08, rx * 0.72, -ry * 0.28);
    ctx.bezierCurveTo(rx * 0.42, -ry * 0.42, rx * 0.16, -ry * 0.12, -rx * 0.12, -ry * 0.26);
    ctx.bezierCurveTo(-rx * 0.36, -ry * 0.38, -rx * 0.60, -ry * 0.08, -rx * 0.85, -ry * 0.24);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function paintTropicalPalm(ctx, bx, by, h, lean, palette) {
    ctx.save();
    ctx.translate(bx, by);
    const tx = lean * h;
    const ty = -h;
    const cx = tx * 0.36;
    const cy = -h * 0.54;

    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(cx - 6, cy, tx - 3.2, ty);
    ctx.lineTo(tx + 3.2, ty);
    ctx.quadraticCurveTo(cx + 6, cy, 10, 4);
    ctx.closePath();
    ctx.fillStyle = palette.trunk;
    ctx.fill();

    ctx.strokeStyle = "rgba(6, 10, 7, 0.36)";
    ctx.lineWidth = 1.2;
    for (let k = 1; k <= 9; k++) {
      const t = k / 10;
      const inv = 1 - t;
      const rx = 2 * inv * t * cx + t * t * tx;
      const ry = 2 * inv * t * cy + t * t * ty;
      const w = lerp(9, 3.5, t);
      ctx.beginPath();
      ctx.moveTo(rx - w, ry);
      ctx.lineTo(rx + w, ry);
      ctx.stroke();
    }

    const fronds = [
      { ang: -2.75, len: h * 0.44, curl: -0.34, col: palette.dark },
      { ang: -2.22, len: h * 0.50, curl: -0.26, col: palette.mid },
      { ang: -1.62, len: h * 0.46, curl: -0.18, col: palette.light },
      { ang: -0.95, len: h * 0.50, curl:  0.24, col: palette.mid },
      { ang: -0.35, len: h * 0.48, curl:  0.32, col: palette.light },
      { ang:  0.22, len: h * 0.44, curl:  0.38, col: palette.dark },
      { ang:  0.76, len: h * 0.36, curl:  0.42, col: palette.mid },
    ];
    for (const f of fronds) {
      paintFernFrond(ctx, tx, ty, f.len, f.ang, f.curl, f.col, palette.dark);
    }
    ctx.restore();
  }

  function paintBanyanTree(ctx, bx, by, h, spread, seed) {
    ctx.save();
    ctx.translate(bx, by);
    const forkY = -h * 0.52;

    const sh = ctx.createRadialGradient(0, 12, 10, 0, 12, spread * 0.5);
    sh.addColorStop(0, "rgba(4, 9, 6, 0.78)");
    sh.addColorStop(1, "rgba(4, 9, 6, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 12, spread * 0.48, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    const barkGrad = ctx.createLinearGradient(-spread * 0.25, 0, spread * 0.25, 0);
    barkGrad.addColorStop(0, "#2b2319");
    barkGrad.addColorStop(0.5, "#1a150f");
    barkGrad.addColorStop(1, "#0e0b08");

    ctx.beginPath();
    ctx.moveTo(-spread * 0.32, 16);
    ctx.bezierCurveTo(-spread * 0.14, -h * 0.08, -spread * 0.11, -h * 0.34, -spread * 0.09, forkY);
    ctx.lineTo(-spread * 0.46, -h * 0.94);
    ctx.lineTo(-spread * 0.32, -h * 0.98);
    ctx.lineTo(-spread * 0.02, forkY - 16);
    ctx.lineTo(spread * 0.32, -h * 0.98);
    ctx.lineTo(spread * 0.48, -h * 0.92);
    ctx.lineTo(spread * 0.09, forkY);
    ctx.bezierCurveTo(spread * 0.11, -h * 0.32, spread * 0.16, -h * 0.08, spread * 0.34, 16);
    ctx.closePath();
    ctx.fillStyle = barkGrad;
    ctx.fill();

    ctx.strokeStyle = "rgba(9, 17, 12, 0.85)";
    ctx.lineWidth = 2.4;
    for (const [vx1, vx2, vy] of [
      [-spread * 0.48, -spread * 0.14, -h * 0.44],
      [spread * 0.10, spread * 0.48, -h * 0.38],
      [-spread * 0.22, spread * 0.18, -h * 0.56],
    ]) {
      ctx.beginPath();
      ctx.moveTo(vx1, -h * 0.92);
      ctx.quadraticCurveTo((vx1 + vx2) * 0.5, vy, vx2, -h * 0.88);
      ctx.stroke();
    }

    const crownCols = ["#0b1810", "#112217", "#192d1d", "#223824"];
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const cx = (seeded(seed + i * 3.1) - 0.5) * spread * 1.35;
      const cy = -h * (0.76 + seeded(seed + i * 5.7) * 0.34);
      const rx = 54 + seeded(seed + i * 2.3) * 52;
      const ry = rx * (0.58 + seeded(seed + i * 7.1) * 0.24);
      ctx.fillStyle = crownCols[Math.min(crownCols.length - 1, Math.floor(t * crownCols.length))];
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function paintBambooGrove(ctx, bx, by, width, height, seed) {
    ctx.save();
    ctx.translate(bx, by);
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      const ox = t * width;
      const lean = (seeded(i * 2.7 + seed) - 0.45) * 48;
      const sh = height * (0.80 + 0.26 * seeded(i * 5.1 + seed));
      const w = 5.5 + 3.8 * seeded(i * 1.3 + seed);
      const col = i % 3 === 0 ? "#142416" : i % 3 === 1 ? "#1e321e" : "#284026";

      ctx.beginPath();
      ctx.moveTo(ox, 16);
      ctx.quadraticCurveTo(ox + lean * 0.4, -sh * 0.5, ox + lean, -sh);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.stroke();

      for (let n = 1; n <= 6; n++) {
        const nt = n / 7;
        const nx = ox + lean * nt * 0.82;
        const ny = -sh * nt;
        ctx.beginPath();
        ctx.moveTo(nx - w * 0.6, ny);
        ctx.lineTo(nx + w * 0.6, ny);
        ctx.strokeStyle = "#0a130c";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (n >= 4 && i % 2 === 0) {
          const dir = (i + n) % 2 === 0 ? 1 : -1;
          for (let b = 0; b < 3; b++) {
            const ang = (dir > 0 ? -0.35 : -Math.PI + 0.35) + (b - 1) * 0.26;
            paintBroadLeaf(ctx, nx, ny, 28 + b * 6, 4.5, ang, "#1c311d", "#2d482a");
          }
        }
      }
    }
    ctx.restore();
  }

  // Classic weathered mossy Balinese volcanic-stone temple statue (Ubud / Ayung style)
  function paintBalineseStatue(ctx, bx, by, scale) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale || 1, scale || 1);

    // Soft ambient forest shadow grounding the carved stone pedestal
    const sh = ctx.createRadialGradient(0, 6, 12, 0, 6, 78);
    sh.addColorStop(0, "rgba(3, 8, 5, 0.85)");
    sh.addColorStop(0.65, "rgba(4, 10, 6, 0.45)");
    sh.addColorStop(1, "rgba(4, 10, 6, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 6, 76, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const makeStoneGrad = (yTop, yBot) => {
      const g = ctx.createLinearGradient(-44, yTop, 46, yBot);
      g.addColorStop(0, "#464f48");
      g.addColorStop(0.45, "#2b332f");
      g.addColorStop(1, "#141a18");
      return g;
    };

    // 1. Stepped carved Balinese stone lotus pedestal (Padmasana tiers)
    const tiers = [
      { y: -14, w: 108, h: 18 },
      { y: -28, w: 92,  h: 16 },
      { y: -40, w: 78,  h: 14 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = makeStoneGrad(t.y, t.y + t.h);
      ctx.beginPath();
      ctx.moveTo(-t.w * 0.5, t.y + t.h);
      ctx.lineTo(-t.w * 0.46, t.y);
      ctx.lineTo(t.w * 0.46, t.y);
      ctx.lineTo(t.w * 0.5, t.y + t.h);
      ctx.closePath();
      ctx.fill();

      // Subtle carved cornice rim highlight
      ctx.strokeStyle = "rgba(96, 108, 94, 0.32)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-t.w * 0.46, t.y + 1);
      ctx.lineTo(t.w * 0.46, t.y + 1);
      ctx.stroke();

      // Right-side deep shadow plane
      ctx.fillStyle = "rgba(8, 13, 11, 0.48)";
      ctx.fillRect(t.w * 0.14, t.y, t.w * 0.36, t.h);
    }

    // 2. Seated Balinese guardian / Dewi crossed legs & draped sarong base
    ctx.fillStyle = makeStoneGrad(-74, -36);
    ctx.beginPath();
    ctx.moveTo(-40, -38);
    ctx.bezierCurveTo(-44, -56, -28, -68, -14, -70);
    ctx.lineTo(14, -70);
    ctx.bezierCurveTo(28, -68, 44, -56, 40, -38);
    ctx.closePath();
    ctx.fill();

    // Subtle weathered Balinese poleng sacred cloth wrap (muted charcoal & mossy stone plaid — never bright!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-34, -40);
    ctx.bezierCurveTo(-36, -54, -22, -62, 0, -62);
    ctx.bezierCurveTo(22, -62, 36, -54, 34, -40);
    ctx.closePath();
    ctx.clip();
    const cell = 7;
    for (let gx = -36; gx < 36; gx += cell) {
      for (let gy = -64; gy < -38; gy += cell) {
        const even = ((Math.floor((gx + 36) / cell) + Math.floor((gy + 64) / cell)) % 2) === 0;
        ctx.fillStyle = even ? "rgba(18, 22, 20, 0.72)" : "rgba(116, 122, 112, 0.42)";
        ctx.fillRect(gx, gy, cell, cell);
      }
    }
    ctx.restore();

    // 3. Carved torso, shoulders & clasped praying hands (Anjali mudra)
    ctx.fillStyle = makeStoneGrad(-122, -66);
    ctx.beginPath();
    ctx.moveTo(-22, -66);
    ctx.bezierCurveTo(-28, -86, -30, -108, -18, -116);
    ctx.lineTo(18, -116);
    ctx.bezierCurveTo(30, -108, 28, -86, 22, -66);
    ctx.closePath();
    ctx.fill();

    // Draped stone arm contours & serene clasped hands at chest
    ctx.strokeStyle = "rgba(12, 18, 15, 0.65)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-21, -108);
    ctx.quadraticCurveTo(-24, -84, -4, -84);
    ctx.moveTo(21, -108);
    ctx.quadraticCurveTo(24, -84, 4, -84);
    ctx.stroke();

    ctx.fillStyle = "#3c453e";
    ctx.beginPath();
    ctx.moveTo(0, -102);
    ctx.quadraticCurveTo(-7, -91, -4, -81);
    ctx.lineTo(4, -81);
    ctx.quadraticCurveTo(7, -91, 0, -102);
    ctx.closePath();
    ctx.fill();

    // 4. Serene carved head & ornate Balinese ear ornaments (Subeng)
    ctx.fillStyle = makeStoneGrad(-150, -114);
    ctx.beginPath();
    ctx.ellipse(0, -132, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flared ornate carved ear flanges
    ctx.fillStyle = "#323b35";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 13, -142);
      ctx.quadraticCurveTo(side * 24, -146, side * 22, -132);
      ctx.quadraticCurveTo(side * 20, -122, side * 12, -124);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle carved brow & closed meditative eyes
    ctx.strokeStyle = "rgba(14, 20, 17, 0.72)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-7, -134);
    ctx.quadraticCurveTo(-4, -132, -1.5, -134);
    ctx.moveTo(1.5, -134);
    ctx.quadraticCurveTo(4, -132, 7, -134);
    ctx.stroke();

    // 5. Iconic multi-tiered pointed Balinese temple crown (Gelungan / Meru spire)
    ctx.fillStyle = makeStoneGrad(-206, -144);
    ctx.beginPath();
    ctx.moveTo(-19, -144);
    ctx.lineTo(-15, -158);
    ctx.lineTo(-17, -162);
    ctx.lineTo(-11, -174);
    ctx.lineTo(-12, -178);
    ctx.lineTo(-6, -190);
    ctx.lineTo(0, -206); // pointed finial tip
    ctx.lineTo(6, -190);
    ctx.lineTo(12, -178);
    ctx.lineTo(11, -174);
    ctx.lineTo(17, -162);
    ctx.lineTo(15, -158);
    ctx.lineTo(19, -144);
    ctx.closePath();
    ctx.fill();

    // Carved crown tier bands
    ctx.strokeStyle = "rgba(92, 104, 90, 0.34)";
    ctx.lineWidth = 1.2;
    for (const cy of [-152, -166, -180]) {
      const hw = cy === -152 ? 15 : cy === -166 ? 11 : 7;
      ctx.beginPath();
      ctx.moveTo(-hw, cy);
      ctx.lineTo(hw, cy);
      ctx.stroke();
    }

    // 6. Damp dark-green Balinese canyon moss draping naturally on shoulders, crown & plinth!
    const mossSpots = [
      [-16, -114, 10, 5],
      [14, -112, 9, 4.5],
      [-34, -42, 14, 6],
      [30, -40, 12, 5.5],
      [-42, -14, 15, 5],
      [38, -12, 13, 4.5],
      [-6, -164, 7, 3.5],
    ];
    for (const [mx, my, mrx, mry] of mossSpots) {
      const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mrx);
      mg.addColorStop(0, "rgba(56, 76, 38, 0.85)");
      mg.addColorStop(0.65, "rgba(34, 52, 24, 0.58)");
      mg.addColorStop(1, "rgba(20, 34, 18, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, my, mrx, mry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny muted fallen frangipani flower offering resting on the front plinth
    ctx.fillStyle = "rgba(186, 174, 142, 0.72)";
    ctx.beginPath();
    ctx.ellipse(-18, -28, 4.5, 2.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(186, 152, 72, 0.78)";
    ctx.beginPath();
    ctx.arc(-18, -28, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dark riverbank ferns curling gently around the pedestal base
    ctx.strokeStyle = "#162919";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (const [gx, gh, gl] of [
      [-48, 18, -8],
      [-32, 13, 5],
      [34, 15, -5],
      [48, 20, 9],
    ]) {
      ctx.beginPath();
      ctx.moveTo(gx, 4);
      ctx.quadraticCurveTo(gx + gl * 0.5, 4 - gh * 0.5, gx + gl, 4 - gh);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Distinct second weathered Balinese stone statue: mossy seated Ganesha shrine
  // with wide carved ears, graceful curved trunk, lotus plinth & muted temple umbrella (tedung)
  function paintBalineseGaneshaStatue(ctx, bx, by, scale) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale || 1, scale || 1);

    // Ambient dark ground shadow under the carved lotus base
    const sh = ctx.createRadialGradient(0, 6, 12, 0, 6, 86);
    sh.addColorStop(0, "rgba(3, 8, 5, 0.86)");
    sh.addColorStop(0.65, "rgba(4, 10, 6, 0.45)");
    sh.addColorStop(1, "rgba(4, 10, 6, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 6, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Weathered Balinese ceremonial temple umbrella (Tedung) rising behind left shoulder
    ctx.save();
    ctx.translate(-34, -12);
    ctx.rotate(-0.10);
    // Bamboo/wood umbrella pole
    ctx.strokeStyle = "#261d14";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -198);
    ctx.stroke();
    // Tiered muted dark-olive & antique-gold canopy dome (forest-shaded!)
    const umbGrad = ctx.createLinearGradient(-46, -198, 46, -162);
    umbGrad.addColorStop(0, "#3d3924");
    umbGrad.addColorStop(0.55, "#28281a");
    umbGrad.addColorStop(1, "#161912");
    ctx.fillStyle = umbGrad;
    ctx.beginPath();
    ctx.moveTo(-48, -168);
    ctx.quadraticCurveTo(0, -208, 48, -168);
    ctx.quadraticCurveTo(0, -174, -48, -168);
    ctx.closePath();
    ctx.fill();
    // Subtle aged-gold fringe trim along the umbrella rim
    ctx.strokeStyle = "rgba(138, 118, 66, 0.55)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-46, -168);
    ctx.quadraticCurveTo(0, -173, 46, -168);
    ctx.stroke();
    // Pointed finial on top of umbrella
    ctx.fillStyle = "#5c4f2d";
    ctx.beginPath();
    ctx.moveTo(-3.5, -192);
    ctx.lineTo(0, -208);
    ctx.lineTo(3.5, -192);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const makeStoneGrad = (yTop, yBot) => {
      const g = ctx.createLinearGradient(-50, yTop, 52, yBot);
      g.addColorStop(0, "#48514a");
      g.addColorStop(0.48, "#2c3430");
      g.addColorStop(1, "#141a18");
      return g;
    };

    // 2. Broad carved stone lotus pedestal (rounded lotus petals along rim)
    ctx.fillStyle = makeStoneGrad(-34, 4);
    ctx.beginPath();
    ctx.moveTo(-58, 4);
    ctx.lineTo(-52, -16);
    ctx.lineTo(52, -16);
    ctx.lineTo(58, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = makeStoneGrad(-42, -14);
    ctx.beginPath();
    ctx.ellipse(0, -20, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved lotus petal scallops along the plinth
    ctx.strokeStyle = "rgba(96, 108, 94, 0.30)";
    ctx.lineWidth = 1.2;
    for (let px = -38; px <= 38; px += 15) {
      ctx.beginPath();
      ctx.arc(px, -16, 7.5, Math.PI, 0);
      ctx.stroke();
    }

    // 3. Broad seated Ganesha belly & crossed legs
    ctx.fillStyle = makeStoneGrad(-106, -24);
    ctx.beginPath();
    ctx.moveTo(-44, -26);
    ctx.bezierCurveTo(-50, -54, -40, -96, -24, -104);
    ctx.lineTo(24, -104);
    ctx.bezierCurveTo(40, -96, 50, -54, 44, -26);
    ctx.closePath();
    ctx.fill();

    // Soft shadowed right flank & rounded belly contour
    ctx.fillStyle = "rgba(9, 14, 12, 0.44)";
    ctx.beginPath();
    ctx.ellipse(16, -62, 22, 34, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(104, 116, 102, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-4, -64, 24, 0.25 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 4. Iconic wide sculpted elephant ears (distinct silhouette!)
    ctx.fillStyle = makeStoneGrad(-146, -98);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 14, -138);
      ctx.bezierCurveTo(side * 42, -152, side * 48, -112, side * 34, -98);
      ctx.bezierCurveTo(side * 24, -94, side * 16, -104, side * 14, -112);
      ctx.closePath();
      ctx.fill();
      // Inner carved ear ridge
      ctx.strokeStyle = "rgba(12, 18, 16, 0.52)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(side * 26, -120, 10, side > 0 ? -0.9 : Math.PI - 0.9, side > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    }

    // 5. Rounded carved elephant head & graceful curling trunk
    ctx.fillStyle = makeStoneGrad(-154, -104);
    ctx.beginPath();
    ctx.ellipse(0, -126, 20, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Graceful curling trunk curving downward & softly to the left
    ctx.strokeStyle = "#3a433d";
    ctx.lineWidth = 10.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.bezierCurveTo(2, -96, -2, -82, -15, -80);
    ctx.quadraticCurveTo(-22, -80, -21, -87);
    ctx.stroke();

    ctx.strokeStyle = "#202724";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(4, -116);
    ctx.bezierCurveTo(6, -96, 1, -80, -14, -77);
    ctx.stroke();

    // Subtle carved short tusks
    ctx.fillStyle = "rgba(154, 152, 134, 0.55)";
    ctx.beginPath();
    ctx.moveTo(-11, -114);
    ctx.quadraticCurveTo(-18, -108, -14, -103);
    ctx.lineTo(-8, -110);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -114);
    ctx.quadraticCurveTo(16, -109, 13, -106);
    ctx.lineTo(8, -111);
    ctx.closePath();
    ctx.fill();

    // 6. Carved rounded Balinese crown dome (Mahkota)
    ctx.fillStyle = makeStoneGrad(-186, -142);
    ctx.beginPath();
    ctx.moveTo(-17, -142);
    ctx.quadraticCurveTo(-14, -166, 0, -184);
    ctx.quadraticCurveTo(14, -166, 17, -142);
    ctx.closePath();
    ctx.fill();

    // 7. Rich damp dark-green Balinese canyon moss across ears, shoulders & lotus base
    const mossSpots = [
      [-28, -138, 12, 5.5],
      [26, -136, 11, 5],
      [-34, -92, 13, 6],
      [32, -88, 11, 5.5],
      [-44, -22, 16, 6],
      [40, -18, 14, 5.5],
      [-4, -162, 8, 4],
    ];
    for (const [mx, my, mrx, mry] of mossSpots) {
      const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mrx);
      mg.addColorStop(0, "rgba(56, 76, 38, 0.86)");
      mg.addColorStop(0.65, "rgba(34, 52, 24, 0.58)");
      mg.addColorStop(1, "rgba(20, 34, 18, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, my, mrx, mry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small dark-green riverbank ferns curling gently around the stone base
    ctx.strokeStyle = "#162919";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (const [gx, gh, gl] of [
      [-52, 18, -8],
      [-34, 14, 5],
      [36, 15, -5],
      [52, 19, 9],
    ]) {
      ctx.beginPath();
      ctx.moveTo(gx, 4);
      ctx.quadraticCurveTo(gx + gl * 0.5, 4 - gh * 0.5, gx + gl, 4 - gh);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Charming forest-shaded vintage leather travel suitcase resting on the riverbank
  function paintVintageSuitcase(ctx, cx, cy, scale, tiltRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tiltRad || -0.09);
    ctx.scale(scale || 1, scale || 1);

    const w = 96;
    const h = 64;
    const r = 9;

    const roundRect = (x, y, rw, rh, rad) => {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + rw - rad, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + rad);
      ctx.lineTo(x + rw, y + rh - rad);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rad, y + rh);
      ctx.lineTo(x + rad, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    };

    // Soft dark ground contact shadow nestled into the mossy grass
    const sh = ctx.createRadialGradient(2, h * 0.5 + 4, 8, 2, h * 0.5 + 4, w * 0.68);
    sh.addColorStop(0, "rgba(3, 8, 5, 0.86)");
    sh.addColorStop(0.65, "rgba(4, 10, 6, 0.45)");
    sh.addColorStop(1, "rgba(4, 10, 6, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(2, h * 0.5 + 4, w * 0.66, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved leather top handle
    ctx.beginPath();
    ctx.moveTo(-16, -h * 0.5 + 2);
    ctx.bezierCurveTo(-16, -h * 0.5 - 15, 16, -h * 0.5 - 15, 16, -h * 0.5 + 2);
    ctx.strokeStyle = "#362013";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "#5c3923";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Subtle brass handle mounts
    ctx.fillStyle = "#8a6e3e";
    ctx.fillRect(-19, -h * 0.5 - 3, 6, 5);
    ctx.fillRect(13, -h * 0.5 - 3, 6, 5);

    // Slight 3D top depth edge
    roundRect(-w * 0.5 + 3, -h * 0.5 - 4, w, h, r);
    ctx.fillStyle = "#3b2315";
    ctx.fill();

    // Main weathered cognac-espresso leather case body (forest-shaded!)
    const bodyGrad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
    bodyGrad.addColorStop(0, "#633d25");
    bodyGrad.addColorStop(0.45, "#492b19");
    bodyGrad.addColorStop(1, "#2a170d");
    roundRect(-w * 0.5, -h * 0.5, w, h, r);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = "#1c0f08";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vertical leather luggage straps
    for (const sx of [-26, 26]) {
      ctx.fillStyle = "#2b170d";
      ctx.fillRect(sx - 4.5, -h * 0.5 + 1, 9, h - 2);
      ctx.fillStyle = "#4c2c1a";
      ctx.fillRect(sx - 3, -h * 0.5 + 1, 4.5, h - 2);

      // Aged brass buckle on each strap
      ctx.strokeStyle = "#9b7e48";
      ctx.lineWidth = 2.1;
      ctx.strokeRect(sx - 5.2, -6, 10.4, 9);
      ctx.fillStyle = "#6c542c";
      ctx.fillRect(sx - 1, -6, 2, 9);
    }

    // Center brass lock clasp
    ctx.fillStyle = "#8f7342";
    roundRect(-6, -h * 0.5 + 3, 12, 8, 2);
    ctx.fill();

    // Reinforced dark-leather & brass corner caps
    ctx.fillStyle = "#26150c";
    for (const [cx0, cy0, rx0, ry0] of [
      [-w * 0.5, -h * 0.5, 13, 12],
      [w * 0.5 - 13, -h * 0.5, 13, 12],
      [-w * 0.5, h * 0.5 - 12, 13, 12],
      [w * 0.5 - 13, h * 0.5 - 12, 13, 12],
    ]) {
      roundRect(cx0, cy0, rx0, ry0, 4);
      ctx.fill();
    }

    // Muted vintage travel sticker + little hanging luggage tag (charming Bali nod!)
    ctx.save();
    ctx.translate(4, 9);
    ctx.rotate(-0.18);
    ctx.fillStyle = "rgba(182, 152, 106, 0.72)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(74, 48, 28, 0.7)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // Hanging cream-parchment luggage tag off the handle
    ctx.save();
    ctx.translate(15, -h * 0.5 + 2);
    ctx.rotate(0.32);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(4, 14);
    ctx.strokeStyle = "rgba(164, 142, 106, 0.7)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = "rgba(196, 178, 142, 0.78)";
    ctx.beginPath();
    ctx.moveTo(4, 12);
    ctx.lineTo(13, 15);
    ctx.lineTo(11, 26);
    ctx.lineTo(1, 23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle forest shadow wash over lower half so it blends naturally into the canyon shade
    const shade = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
    shade.addColorStop(0, "rgba(8, 16, 12, 0.08)");
    shade.addColorStop(1, "rgba(4, 10, 7, 0.42)");
    roundRect(-w * 0.5, -h * 0.5, w, h, r);
    ctx.fillStyle = shade;
    ctx.fill();

    // A few dark riverbank grass blades curling slightly over the suitcase base
    ctx.strokeStyle = "#162a19";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    for (const [gx, gh, gl] of [
      [-34, 14, -6],
      [-18, 11, 4],
      [14, 13, -4],
      [36, 15, 7],
    ]) {
      ctx.beginPath();
      ctx.moveTo(gx, h * 0.5 + 3);
      ctx.quadraticCurveTo(gx + gl * 0.5, h * 0.5 - gh * 0.5, gx + gl, h * 0.5 - gh);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* =========================================================================
     Balinese Long-Tailed Macaques (5 distinct poses: sitting, hanging,
     climbing, peeking, and grooming pair — forest-shaded painterly style!)
     ========================================================================= */
  function paintMacaqueHead(ctx, hx, hy, r, facing) {
    const f = facing || 1;
    // Rounded ears with muted warm inner ear
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#3f362c";
      ctx.beginPath();
      ctx.arc(hx + side * r * 0.92, hy - r * 0.08, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6c5848";
      ctx.beginPath();
      ctx.arc(hx + side * r * 0.92, hy - r * 0.08, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fluffy grey-brown macaque cheek sideburns & crown fur
    const furGrad = ctx.createRadialGradient(hx - f * r * 0.2, hy - r * 0.3, r * 0.1, hx, hy, r * 1.15);
    furGrad.addColorStop(0, "#6e6150");
    furGrad.addColorStop(0.55, "#4c4236");
    furGrad.addColorStop(1, "#2c251d");
    ctx.fillStyle = furGrad;
    ctx.beginPath();
    ctx.ellipse(hx, hy, r * 1.02, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    // Characteristic bushy pale-grey macaque cheek whiskers
    ctx.fillStyle = "#8a7d6a";
    ctx.beginPath();
    ctx.ellipse(hx - r * 0.52, hy + r * 0.18, r * 0.44, r * 0.34, -0.2, 0, Math.PI * 2);
    ctx.ellipse(hx + r * 0.52, hy + r * 0.18, r * 0.44, r * 0.34, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive warm-tan macaque face & snout
    ctx.fillStyle = "#7a6352";
    ctx.beginPath();
    ctx.ellipse(hx + f * r * 0.14, hy + r * 0.06, r * 0.64, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8a725e";
    ctx.beginPath();
    ctx.ellipse(hx + f * r * 0.20, hy + r * 0.30, r * 0.44, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Little brow ridge
    ctx.strokeStyle = "#2d241c";
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(hx + f * r * 0.14 - r * 0.38, hy - r * 0.18);
    ctx.quadraticCurveTo(hx + f * r * 0.14, hy - r * 0.24, hx + f * r * 0.14 + r * 0.38, hy - r * 0.18);
    ctx.stroke();

    // Curious dark round eyes with tiny glint
    for (const ex of [-0.20, 0.22]) {
      const cx = hx + f * r * 0.14 + ex * r;
      const cy = hy - r * 0.02;
      ctx.fillStyle = "#120e0b";
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(230, 224, 206, 0.68)";
      ctx.beginPath();
      ctx.arc(cx - r * 0.03, cy - r * 0.04, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little nostrils & cheeky grin
    ctx.fillStyle = "#2d221a";
    ctx.beginPath();
    ctx.arc(hx + f * r * 0.14, hy + r * 0.22, r * 0.055, 0, Math.PI * 2);
    ctx.arc(hx + f * r * 0.26, hy + r * 0.22, r * 0.055, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#3a2b20";
    ctx.lineWidth = Math.max(1.0, r * 0.09);
    ctx.beginPath();
    ctx.arc(hx + f * r * 0.20, hy + r * 0.32, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  function paintBalineseMacaque(ctx, x, y, scale, pose, facing) {
    ctx.save();
    ctx.translate(x, y);
    const f = facing || 1;
    const sc = scale || 1;
    ctx.scale(sc, sc);

    const bodyGrad = ctx.createLinearGradient(-18, -32, 18, 16);
    bodyGrad.addColorStop(0, "#645747");
    bodyGrad.addColorStop(0.5, "#463c31");
    bodyGrad.addColorStop(1, "#251f19");

    if (pose === "hanging") {
      // Swinging playfully by one arm from a branch/vine above (y = 0 is grip point!)
      // Iconic long curled macaque tail swinging down
      ctx.strokeStyle = "#3c3329";
      ctx.lineWidth = 4.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-f * 6, 44);
      ctx.bezierCurveTo(-f * 30, 56, -f * 44, 86, -f * 20, 96);
      ctx.quadraticCurveTo(-f * 6, 100, -f * 10, 86);
      ctx.stroke();

      // Raised gripping arm reaching up to branch at (0, 0)
      ctx.strokeStyle = "#483e32";
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(f * 3, 14, f * 4, 28);
      ctx.stroke();

      // Free cheeky dangling arm
      ctx.beginPath();
      ctx.moveTo(-f * 6, 30);
      ctx.quadraticCurveTo(-f * 20, 38, -f * 24, 52);
      ctx.stroke();

      // Dangling curled legs
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(-f * 5, 48);
      ctx.quadraticCurveTo(f * 4, 62, -f * 4, 72);
      ctx.moveTo(f * 6, 48);
      ctx.quadraticCurveTo(f * 16, 58, f * 10, 69);
      ctx.stroke();

      // Rounded torso
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 38, 13, 17, f * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7c705e";
      ctx.beginPath();
      ctx.ellipse(f * 3, 40, 7.5, 11, f * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Gripping hand fingers on the branch
      ctx.fillStyle = "#2c241c";
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();

      paintMacaqueHead(ctx, f * 4, 18, 12.2, f);
    } else if (pose === "climbing") {
      // Hugging & climbing up a tree trunk or bamboo stalk!
      // Long curved balance tail extending outward
      ctx.strokeStyle = "#3a3127";
      ctx.lineWidth = 4.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-f * 10, 12);
      ctx.bezierCurveTo(-f * 36, 18, -f * 52, 42, -f * 34, 58);
      ctx.quadraticCurveTo(-f * 22, 64, -f * 20, 52);
      ctx.stroke();

      // Reaching arms & legs gripping trunk on the +f side
      ctx.strokeStyle = "#483e32";
      ctx.lineWidth = 6.4;
      ctx.beginPath();
      ctx.moveTo(f * 2, -12);
      ctx.quadraticCurveTo(f * 14, -22, f * 22, -18);
      ctx.moveTo(f * 2, 10);
      ctx.quadraticCurveTo(f * 14, 16, f * 20, 10);
      ctx.stroke();

      // Curved climbing torso
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(-f * 2, 0, 13, 19, -f * 0.25, 0, Math.PI * 2);
      ctx.fill();

      paintMacaqueHead(ctx, f * 6, -22, 11.8, f);
    } else if (pose === "peeking") {
      // Cheekily peeking head, ears & tiny gripping hands over ferns/bushes!
      paintMacaqueHead(ctx, 0, -6, 13.0, f);
      // Tiny dark monkey paws gripping the fern edge
      ctx.fillStyle = "#3b3228";
      ctx.beginPath();
      ctx.ellipse(-12, 6, 4.8, 3.4, -0.2, 0, Math.PI * 2);
      ctx.ellipse(12, 6, 4.8, 3.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic seated perched Balinese macaque (sitting on boulder, bank, or temple plinth!)
      // Ambient ground shadow
      ctx.fillStyle = "rgba(4, 9, 6, 0.62)";
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iconic long curling macaque tail sweeping behind
      ctx.strokeStyle = "#3c3329";
      ctx.lineWidth = 4.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-f * 11, 0);
      ctx.bezierCurveTo(-f * 34, 4, -f * 46, -16, -f * 32, -30);
      ctx.quadraticCurveTo(-f * 22, -38, -f * 18, -26);
      ctx.stroke();

      // Seated hunched back & haunches
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(-f * 2, -13, 15, 18, f * 0.16, 0, Math.PI * 2);
      ctx.fill();

      // Lighter pale-grey belly patch
      ctx.fillStyle = "#7c705e";
      ctx.beginPath();
      ctx.ellipse(f * 3, -11, 8.5, 11, f * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Bent knees & resting arms
      ctx.fillStyle = "#3f362c";
      ctx.beginPath();
      ctx.ellipse(f * 10, -4, 9, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#4c4135";
      ctx.lineWidth = 5.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(f * 5, -20);
      ctx.quadraticCurveTo(f * 16, -10, f * 15, 1);
      ctx.stroke();

      paintMacaqueHead(ctx, f * 4, -34, 12.2, f);
    }

    ctx.restore();
  }

  /* =========================================================================
     Build All 7 Cached Offscreen Canvas Layers (Safe <= 3960px for iOS Safari)
     ========================================================================= */
  function createOffscreen(canvasWorldW, worldH, scale) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(canvasWorldW * scale));
    c.height = Math.max(1, Math.round(worldH * scale));
    const ctx = c.getContext("2d", { alpha: true });
    ctx.scale(scale, scale);
    ctx.translate(LEFT_PAD, 0);
    return { canvas: c, ctx };
  }

  function buildAyungCanvasLayers(renderScale) {
    const fgCanvasW = LEFT_PAD + WORLD_W + RIGHT_PAD; // 5720
    const baseCanvasW = LEFT_PAD + WORLD_W + 160;      // 5120
    // Strictly cap max canvas width <= 3960px so iOS Safari never drops textures!
    const maxSafeScale = 3960 / fgCanvasW;
    const sc = clamp(renderScale || 0.68, 0.48, maxSafeScale);

    const layers = [];

    // -----------------------------------------------------------------------
    // LAYER 1 (0.20x) — Deep Jungle Gorge -> Opening Bali Sunset Sky & Sun Glow!
    // NOTE: Because Layer 1 moves at 0.20x, when the camera reaches the right
    // end (camX ~ 3200..4100), Layer 1 shows x ~ 1400..2600. We paint the
    // warm Bali sunset transition right across that parallax range!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(baseCanvasW, WORLD_H, sc);

      // Base deep forest gorge atmosphere
      const darkSky = ctx.createLinearGradient(0, Y0, 0, WORLD_H);
      darkSky.addColorStop(0, "#07110d");
      darkSky.addColorStop(0.32, "#102018");
      darkSky.addColorStop(0.62, "#162a1f");
      darkSky.addColorStop(1, "#091617");
      ctx.fillStyle = darkSky;
      ctx.fillRect(-LEFT_PAD, 0, baseCanvasW, WORLD_H);

      // Opening golden-hour Bali sunset sky fading in smoothly from x = 1150 -> 2400+
      // (aligned with 0.20x parallax so the sky opens right as the canopy parts!)
      const sunsetHorizonY = Y0 + 465;

      // Horizontal sky warmth wash (deep twilight -> dusty coastal slate -> golden horizon)
      const skyOpen = ctx.createLinearGradient(1180, Y0, 2350, Y0);
      skyOpen.addColorStop(0, "rgba(18, 32, 26, 0)");
      skyOpen.addColorStop(0.38, "rgba(62, 74, 70, 0.55)");
      skyOpen.addColorStop(0.72, "rgba(104, 102, 92, 0.88)");
      skyOpen.addColorStop(1, "rgba(112, 106, 94, 0.96)");
      ctx.fillStyle = skyOpen;
      ctx.fillRect(1150, 0, baseCanvasW - 1150, sunsetHorizonY + 40);

      // Vertical sunset gradient matching TrimmedBeach.mov (slate top -> dusty peach-gold horizon)
      ctx.save();
      const sunsetClip = ctx.createLinearGradient(1350, 0, 2150, 0);
      sunsetClip.addColorStop(0, "rgba(255,255,255,0)");
      sunsetClip.addColorStop(1, "rgba(255,255,255,1)");

      const warmBand = ctx.createLinearGradient(0, Y0 + 60, 0, sunsetHorizonY + 30);
      warmBand.addColorStop(0, "rgba(86, 92, 90, 0)");
      warmBand.addColorStop(0.45, "rgba(148, 126, 96, 0.42)");
      warmBand.addColorStop(0.82, "rgba(196, 158, 108, 0.72)");
      warmBand.addColorStop(1, "rgba(222, 186, 126, 0.85)");
      ctx.fillStyle = warmBand;
      ctx.beginPath();
      ctx.rect(1420, Y0, baseCanvasW - 1420, sunsetHorizonY - Y0 + 35);
      ctx.fill();
      ctx.restore();

      // Soft warm coastal sun glow sitting low near the horizon (visible on BOTH mobile & desktop!)
      const sunX = 1880;
      const sunY = sunsetHorizonY - 22;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 560);
      sunHalo.addColorStop(0, "rgba(242, 212, 154, 0.82)");
      sunHalo.addColorStop(0.24, "rgba(218, 178, 118, 0.50)");
      sunHalo.addColorStop(0.55, "rgba(154, 122, 86, 0.22)");
      sunHalo.addColorStop(1, "rgba(22, 40, 34, 0)");
      ctx.fillStyle = sunHalo;
      ctx.fillRect(1260, Y0 - 80, baseCanvasW - 1260, 740);

      // Soft hazy dusk clouds catching golden light in the open coastal sky
      const clouds = [
        { x: 1580, y: Y0 + 165, rx: 190, ry: 26, a: 0.22 },
        { x: 1820, y: Y0 + 120, rx: 240, ry: 30, a: 0.26 },
        { x: 2080, y: Y0 + 190, rx: 210, ry: 24, a: 0.28 },
        { x: 2340, y: Y0 + 140, rx: 250, ry: 30, a: 0.22 },
      ];
      for (const cl of clouds) {
        const cg = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.rx);
        cg.addColorStop(0, `rgba(226, 194, 146, ${cl.a})`);
        cg.addColorStop(0.6, `rgba(164, 142, 116, ${cl.a * 0.45})`);
        cg.addColorStop(1, "rgba(92, 90, 84, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft warm coastal haze over the distant sea below the horizon (matched to TrimmedBeach.mov)
      const seaHaze = ctx.createLinearGradient(0, sunsetHorizonY, 0, WORLD_H);
      seaHaze.addColorStop(0, "#47595d");
      seaHaze.addColorStop(0.35, "#334950");
      seaHaze.addColorStop(1, "#21363c");
      ctx.fillStyle = seaHaze;
      ctx.fillRect(1560, sunsetHorizonY, baseCanvasW - 1560, WORLD_H - sunsetHorizonY);

      // Distant rainforest hill canopy silhouettes (tapering smoothly down toward the open sea!)
      paintFoliageMass(
        ctx, 760, 1780,
        (x) => Y0 + 235 + 26 * Math.sin(x * 0.0022) + smoothstep(1450, 1780, x) * 190,
        (x) => 105 * (1 - smoothstep(1500, 1780, x) * 0.85),
        74, 11, ["#0c1913", "#112118"], false
      );
      paintFoliageMass(
        ctx, 760, 1720,
        (x) => Y0 + 295 + 22 * Math.cos(x * 0.0028 + 1.1) + smoothstep(1420, 1720, x) * 165,
        (x) => 88 * (1 - smoothstep(1450, 1720, x) * 0.85),
        66, 29, ["#09140f", "#0e1c14"], false
      );

      layers.push({ canvas, factor: 0.20 });
    }

    // -----------------------------------------------------------------------
    // LAYER 2 (0.38x) — Shaded Balinese Rice Terraces -> Distant Bali Coastal Cliff!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(baseCanvasW, WORLD_H, sc);

      const farPalmPal = { trunk: "#101b14", dark: "#0c1610", mid: "#132218", light: "#1b2e1f" };
      paintTropicalPalm(ctx, 1180, Y0 + 295, 240, -0.14, farPalmPal);
      paintTropicalPalm(ctx, 1380, Y0 + 285, 270, -0.06, farPalmPal);
      paintTropicalPalm(ctx, 1560, Y0 + 302, 230,  0.12, farPalmPal);
      paintTropicalPalm(ctx, 2040, Y0 + 365, 255,  0.10, farPalmPal);
      paintTropicalPalm(ctx, 2220, Y0 + 408, 235,  0.18, farPalmPal);

      const drawTerraceBlock = (tiers, archBias) => {
        for (const t of tiers) {
          const wallGrad = ctx.createLinearGradient(0, t.y, 0, t.y + t.h + 18);
          wallGrad.addColorStop(0, "#132014");
          wallGrad.addColorStop(1, "#09110b");
          ctx.beginPath();
          ctx.moveTo(t.x0, t.y + 18);
          ctx.quadraticCurveTo(lerp(t.x0, t.x1, archBias), t.y - 22, t.x1, t.y + 14);
          ctx.lineTo(t.x1 + 26, t.y + t.h + 18);
          ctx.lineTo(t.x0 - 16, t.y + t.h + 18);
          ctx.closePath();
          ctx.fillStyle = wallGrad;
          ctx.fill();

          const topGrad = ctx.createLinearGradient(0, t.y - 16, 0, t.y + 34);
          topGrad.addColorStop(0, "#314224");
          topGrad.addColorStop(1, "#1c2b17");
          ctx.beginPath();
          ctx.moveTo(t.x0, t.y + 18);
          ctx.quadraticCurveTo(lerp(t.x0, t.x1, archBias), t.y - 22, t.x1, t.y + 14);
          ctx.quadraticCurveTo(lerp(t.x0, t.x1, archBias), t.y - 3, t.x0, t.y + 32);
          ctx.closePath();
          ctx.fillStyle = topGrad;
          ctx.fill();
        }
      };

      drawTerraceBlock([
        { y: Y0 + 205, x0: 1020, x1: 1620, h: 36 },
        { y: Y0 + 240, x0: 980,  x1: 1680, h: 38 },
        { y: Y0 + 276, x0: 960,  x1: 1740, h: 42 },
        { y: Y0 + 316, x0: 950,  x1: 1800, h: 48 },
        { y: Y0 + 358, x0: 950,  x1: 1860, h: 64 },
      ], 0.45);

      // Distant Balinese coastal headland sloping down toward the sunlit ocean (x = 1800..2420)
      const cliffGrad = ctx.createLinearGradient(1880, Y0 + 260, 2400, Y0 + 520);
      cliffGrad.addColorStop(0, "#1c291b");
      cliffGrad.addColorStop(0.55, "#152117");
      cliffGrad.addColorStop(1, "#0f1914");
      ctx.fillStyle = cliffGrad;
      ctx.beginPath();
      ctx.moveTo(1760, Y0 + 540);
      ctx.bezierCurveTo(1860, Y0 + 335, 2040, Y0 + 318, 2210, Y0 + 372);
      ctx.bezierCurveTo(2300, Y0 + 404, 2370, Y0 + 450, 2445, Y0 + 478);
      ctx.lineTo(2445, Y0 + 540);
      ctx.closePath();
      ctx.fill();

      // Forest gorge shadow veil ONLY over the enclosed gorge (fades out before open sunset coast!)
      const veil = ctx.createLinearGradient(1100, 0, 2150, 0);
      veil.addColorStop(0, "rgba(5, 12, 9, 0.48)");
      veil.addColorStop(0.65, "rgba(8, 18, 13, 0.30)");
      veil.addColorStop(1, "rgba(8, 18, 13, 0)");
      ctx.fillStyle = veil;
      ctx.fillRect(920, Y0, 1280, 520);

      layers.push({ canvas, factor: 0.38 });
    }

    // -----------------------------------------------------------------------
    // LAYER 3 (0.62x) — Dense Jungle Wall, Banyans, Bamboo -> Parting Canopy!
    // Canopy lifts and parts gracefully past x = 2500 so the open Bali sunset
    // sky and warm sunlight flood in cleanly!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(baseCanvasW, WORLD_H, sc);

      // Dense rainforest wall through the canyon, sloping down toward the coastal opening
      paintFoliageMass(
        ctx, 940, 3050,
        (x) => Y0 + 365 + ((x - 940) / 2110) * 125 + smoothstep(2600, 3050, x) * 85,
        (x) => (138 + 34 * Math.sin(x * 0.004)) * (1 - smoothstep(2620, 3050, x) * 0.88),
        62, 47, ["#0b1810", "#112217", "#182d1d"], false
      );

      paintBambooGrove(ctx, 2100, Y0 + 458, 280, 440, 19);
      paintBambooGrove(ctx, 2560, Y0 + 482, 220, 395, 37);

      paintBanyanTree(ctx, 1680, Y0 + 428, 460, 310, 11);
      paintBanyanTree(ctx, 2360, Y0 + 464, 480, 330, 23);

      // Macaques climbing the jungle banyan trunks & bamboo grove!
      paintBalineseMacaque(ctx, 1650, Y0 + 255, 0.92, "climbing", 1);
      paintBalineseMacaque(ctx, 2145, Y0 + 245, 0.86, "climbing", -1);
      paintBalineseMacaque(ctx, 2392, Y0 + 290, 0.90, "climbing", -1);

      // Arched tropical palms — final palms frame the open sunset sky in silhouette!
      const midPalmPal = { trunk: "#1b160f", dark: "#0a1710", mid: "#122418", light: "#1b3220" };
      const sunsetPalmPal = { trunk: "#1a1712", dark: "#0f1b13", mid: "#1a2a1c", light: "#273822" };
      paintTropicalPalm(ctx, 1240, Y0 + 386, 370, -0.14, midPalmPal);
      paintTropicalPalm(ctx, 1440, Y0 + 404, 350,  0.08, midPalmPal);
      paintTropicalPalm(ctx, 1940, Y0 + 440, 360,  0.14, midPalmPal);
      paintTropicalPalm(ctx, 2760, Y0 + 492, 395,  0.16, sunsetPalmPal);
      paintTropicalPalm(ctx, 2980, Y0 + 516, 350,  0.22, sunsetPalmPal);

      // Overhanging dark-green canopy ceiling that LIFTS & PARTS open by x = 2850!
      paintFoliageMass(
        ctx, 980, 2860,
        (x) => Y0 + 82 + 34 * Math.sin(x * 0.0032 + 0.8) - smoothstep(2350, 2860, x) * 190,
        (x) => (96 + 40 * Math.cos(x * 0.0024)) * (1 - smoothstep(2400, 2860, x)),
        66, 71, ["#08130d", "#0e1e15", "#15281a"], true
      );

      layers.push({ canvas, factor: 0.62 });
    }

    // -----------------------------------------------------------------------
    // LAYER 4 (0.88x) — Upper Mossy Riverbank -> Receding Coastal Headland!
    // Curves back inland past x = 3250 so the river opens wide to the Bali sea!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(baseCanvasW, WORLD_H, sc);

      const upperShoreY = (x) => {
        const canyonSlope = Y0 + 348 + (Math.max(0, Math.min(x, 3300) - 1020) / 2280) * 165;
        const estuaryOpen = smoothstep(3250, 3880, x) * 48;
        return canyonSlope - estuaryOpen + 11 * Math.sin(x * 0.0045);
      };

      // Dense dark-green understory wall ending naturally at the coastal headland (x = 3560)
      paintFoliageMass(
        ctx, 960, 3560,
        (x) => upperShoreY(x) - 10 + smoothstep(3260, 3560, x) * 45,
        (x) => (88 + 26 * Math.sin(x * 0.005 + 1.1)) * (1 - smoothstep(3240, 3560, x) * 0.92),
        46, 113, ["#0d1c13", "#15281a", "#1e3420"], false
      );

      const upperBotPal = ["#0f1f14", "#182c1b", "#223922", "#2d4628"];
      for (let x = 1040; x <= 3460; x += 118) {
        const fadeScale = 1 - smoothstep(3200, 3500, x) * 0.55;
        paintJungleCluster(
          ctx,
          x,
          upperShoreY(x) - 6,
          (0.86 + seeded(x * 0.13) * 0.30) * fadeScale,
          x,
          upperBotPal
        );
      }

      // Damp earthy undercut bank terminating cleanly into the Bali coastal point
      const earthGrad = ctx.createLinearGradient(0, Y0 + 320, 0, Y0 + 590);
      earthGrad.addColorStop(0, "#261d14");
      earthGrad.addColorStop(1, "#0f0b07");
      ctx.beginPath();
      ctx.moveTo(980, Y0 + 260);
      ctx.bezierCurveTo(1000, Y0 + 320, 1080, Y0 + 352, 1340, Y0 + 368);
      ctx.bezierCurveTo(1740, Y0 + 394, 2260, Y0 + 440, 2840, Y0 + 488);
      ctx.bezierCurveTo(3140, Y0 + 512, 3360, Y0 + 508, 3580, Y0 + 474);
      ctx.lineTo(3510, Y0 + 528);
      ctx.lineTo(980, Y0 + 445);
      ctx.closePath();
      ctx.fillStyle = earthGrad;
      ctx.fill();

      const turfGrad = ctx.createLinearGradient(0, Y0 + 310, 0, Y0 + 545);
      turfGrad.addColorStop(0, "#24351e");
      turfGrad.addColorStop(0.55, "#162415");
      turfGrad.addColorStop(1, "#0b140d");
      ctx.beginPath();
      ctx.moveTo(980, Y0 + 240);
      ctx.bezierCurveTo(1005, Y0 + 300, 1090, Y0 + 330, 1360, Y0 + 348);
      ctx.bezierCurveTo(1760, Y0 + 374, 2280, Y0 + 420, 2860, Y0 + 468);
      ctx.bezierCurveTo(3160, Y0 + 492, 3380, Y0 + 490, 3600, Y0 + 466);
      ctx.lineTo(3580, Y0 + 478);
      ctx.bezierCurveTo(3360, Y0 + 510, 3140, Y0 + 514, 2840, Y0 + 490);
      ctx.bezierCurveTo(2260, Y0 + 442, 1740, Y0 + 396, 1340, Y0 + 370);
      ctx.bezierCurveTo(1080, Y0 + 354, 1000, Y0 + 322, 980, Y0 + 262);
      ctx.closePath();
      ctx.fillStyle = turfGrad;
      ctx.fill();

      // Classic mossy Balinese temple statue perched on the upper riverbank just past the bend!
      paintBalineseStatue(ctx, 1485, Y0 + 368, 0.92);
      // Cheeky temple macaque sitting right beside the Dewi statue!
      paintBalineseMacaque(ctx, 1554, Y0 + 366, 0.84, "sitting", -1);

      paintVolcanicBoulder(ctx, 1640, Y0 + 392, 64, 36, 41, false);
      // Curious macaque peeking over the upper bank ferns watching the floating suitcase!
      paintBalineseMacaque(ctx, 1845, Y0 + 382, 0.92, "peeking", 1);

      paintVolcanicBoulder(ctx, 2280, Y0 + 442, 98, 56, 53, false);
      // Macaque perched right on top of the big upper mossy boulder!
      paintBalineseMacaque(ctx, 2278, Y0 + 390, 0.90, "sitting", 1);
      paintVolcanicBoulder(ctx, 2368, Y0 + 460, 48, 30, 61, false);

      // Distinct second mossy Balinese Ganesha statue perched on the upper riverbank after "sorry in advance..."!
      paintBalineseGaneshaStatue(ctx, 2635, Y0 + 468, 0.90);
      // Cheeky Uluwatu-style macaque sitting right beside Ganesha!
      paintBalineseMacaque(ctx, 2704, Y0 + 468, 0.84, "sitting", -1);

      paintVolcanicBoulder(ctx, 3420, Y0 + 498, 86, 48, 67, false);
      // Coastal macaque perched on the final boulder looking out toward the Bali sunset!
      paintBalineseMacaque(ctx, 3418, Y0 + 452, 0.88, "sitting", 1);

      layers.push({ canvas, factor: 0.88 });
    }

    // -----------------------------------------------------------------------
    // LAYER 5 (1.00x) — Tall Vertical Pond Entry -> 90° Bend -> Ayung River ->
    //                   Wide Golden-Hour Sunlit Bali Estuary!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(baseCanvasW, WORLD_H, sc);

      // Dark-forest flanking fill matching exact #10120d pond entry so there is zero top box edge!
      ctx.fillStyle = "#0e110c";
      ctx.fillRect(-LEFT_PAD, 0, LEFT_PAD + 500, WORLD_H);

      const traceRiver = () => {
        ctx.beginPath();
        // Tall vertical pond entry centered at ENTRY_X = 800 (x = 467..1133)
        ctx.moveTo(467, -20);
        ctx.lineTo(1133, -20);
        // Right inner shore drops straight down through vertical section, then bends 90° right!
        ctx.bezierCurveTo(1124, 240, 1045, Y0 + 270, 1110, Y0 + 340);
        ctx.bezierCurveTo(1185, Y0 + 382, 1340, Y0 + 384, 1620, Y0 + 406);
        ctx.bezierCurveTo(2040, Y0 + 440, 2600, Y0 + 486, 3260, Y0 + 516);
        // Past x = 3260, river opens out wide to meet the coastal sunset horizon!
        ctx.bezierCurveTo(3640, Y0 + 518, 3960, Y0 + 476, WORLD_W + 160, Y0 + 465);
        ctx.lineTo(WORLD_W + 160, WORLD_H + 40);
        // Lower shore widens cleanly down toward the ocean estuary
        ctx.bezierCurveTo(4050, WORLD_H + 10, 3520, Y0 + 962, 2940, Y0 + 912);
        ctx.bezierCurveTo(2340, Y0 + 860, 1680, Y0 + 738, 1100, Y0 + 642);
        ctx.bezierCurveTo(840, Y0 + 594, 595, Y0 + 582, 520, Y0 + 495);
        ctx.bezierCurveTo(465, Y0 + 390, 467, 220, 467, -20);
        ctx.closePath();
      };

      // 1. Deep pond -> lifted moody Ayung slate-teal -> dusky coastal sea matched to TrimmedBeach.mov
      const waterGrad = ctx.createLinearGradient(500, 100, WORLD_W, WORLD_H - 120);
      waterGrad.addColorStop(0, "#10120d");
      waterGrad.addColorStop(0.10, "#162d2e");
      waterGrad.addColorStop(0.30, "#255153");
      waterGrad.addColorStop(0.58, "#234c50");
      waterGrad.addColorStop(0.82, "#2f4b52");
      waterGrad.addColorStop(1, "#3a5258");
      traceRiver();
      ctx.fillStyle = waterGrad;
      ctx.fill();

      // 2. Clip inside river for organic depth glow, bank shadows, rapids & sunset shimmer
      ctx.save();
      traceRiver();
      ctx.clip();

      ctx.lineCap = "round";
      const drawSoftRiverBand = (widths, colorPrefix, perAlpha, pathFn) => {
        for (let k = 0; k < widths.length; k++) {
          ctx.beginPath();
          pathFn();
          ctx.strokeStyle = `${colorPrefix}${perAlpha})`;
          ctx.lineWidth = widths[k];
          ctx.stroke();
        }
      };

      // Soft shoreline canopy shadows hugging BOTH curving banks (balanced so river reads lighter)
      drawSoftRiverBand([108, 82, 58, 38, 22], "rgba(4, 11, 12, ", 0.125, () => {
        ctx.moveTo(1110, Y0 + 120);
        ctx.bezierCurveTo(1060, Y0 + 270, 1085, Y0 + 340, 1320, Y0 + 378);
        ctx.bezierCurveTo(1800, Y0 + 422, 2600, Y0 + 484, 3420, Y0 + 514);
      });
      drawSoftRiverBand([108, 82, 58, 38, 22], "rgba(4, 11, 12, ", 0.125, () => {
        ctx.moveTo(475, Y0 + 180);
        ctx.bezierCurveTo(495, Y0 + 410, 580, Y0 + 560, 880, Y0 + 610);
        ctx.bezierCurveTo(1440, Y0 + 700, 2240, Y0 + 848, 3040, Y0 + 918);
      });

      // Soft top pond blend (keeps outer edges dark #10120d matching photo bottom while letting center current glow through!)
      const entryGrad = ctx.createLinearGradient(0, 0, 0, Y0 + 170);
      entryGrad.addColorStop(0, "rgba(16, 18, 13, 0.92)");
      entryGrad.addColorStop(0.45, "rgba(16, 18, 13, 0.68)");
      entryGrad.addColorStop(0.80, "rgba(18, 36, 36, 0.22)");
      entryGrad.addColorStop(1, "rgba(18, 36, 36, 0)");
      ctx.fillStyle = entryGrad;
      ctx.fillRect(450, -20, 720, Y0 + 200);

      // Ultra-smooth 14-step feathered midstream current glow (ZERO banding!)
      drawSoftRiverBand(
        [240, 220, 200, 180, 162, 144, 126, 110, 94, 80, 66, 52, 38, 24],
        "rgba(64, 128, 128, ",
        0.025,
        () => {
          ctx.moveTo(800, -20);
          ctx.bezierCurveTo(800, Y0 + 230, 815, Y0 + 435, 995, Y0 + 494);
          ctx.bezierCurveTo(1260, Y0 + 566, 1780, Y0 + 600, 2460, Y0 + 676);
          ctx.bezierCurveTo(3180, Y0 + 754, 3920, Y0 + 750, WORLD_W + 140, Y0 + 730);
        }
      );

      drawSoftRiverBand(
        [120, 102, 86, 70, 56, 42, 28],
        "rgba(92, 152, 150, ",
        0.022,
        () => {
          ctx.moveTo(800, 10);
          ctx.bezierCurveTo(804, Y0 + 260, 845, Y0 + 425, 1020, Y0 + 485);
          ctx.bezierCurveTo(1320, Y0 + 562, 1840, Y0 + 592, 2500, Y0 + 666);
          ctx.bezierCurveTo(3200, Y0 + 740, 3920, Y0 + 738, WORLD_W + 140, Y0 + 716);
        }
      );

      // Warm golden-hour Bali sunset reflection shimmering across the wide estuary (x = 3450..4600)
      // Matches the golden sun shimmer column in TrimmedBeach.mov!
      const sunWaterGlow = ctx.createRadialGradient(4240, Y0 + 650, 30, 4240, Y0 + 650, 620);
      sunWaterGlow.addColorStop(0, "rgba(222, 186, 124, 0.44)");
      sunWaterGlow.addColorStop(0.35, "rgba(192, 152, 98, 0.26)");
      sunWaterGlow.addColorStop(0.7, "rgba(116, 100, 76, 0.12)");
      sunWaterGlow.addColorStop(1, "rgba(36, 59, 65, 0)");
      ctx.fillStyle = sunWaterGlow;
      ctx.fillRect(3400, Y0 + 440, WORLD_W - 3240, 640);

      // Soft horizontal golden sunset water ripples (matching the sunlit sea in TrimmedBeach.mov)
      for (let i = 0; i < 34; i++) {
        const t = i / 33;
        const wy = Y0 + 485 + t * 490;
        const wx = 4230 + (seeded(i * 4.1 + 7) - 0.5) * (90 + t * 220);
        const rw = 52 + t * 145 + seeded(i * 2.9) * 60;
        const rh = 3.2 + t * 5.2;
        const alpha = (0.28 - t * 0.14) * (0.65 + 0.35 * seeded(i * 6.3));
        const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, rw);
        g.addColorStop(0, `rgba(236, 206, 148, ${alpha})`);
        g.addColorStop(0.6, `rgba(196, 158, 102, ${alpha * 0.45})`);
        g.addColorStop(1, "rgba(47, 67, 72, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wx, wy, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft organic shadowed upper-left rapids spilling naturally between the boulders
      const plunge = ctx.createRadialGradient(1480, Y0 + 548, 12, 1480, Y0 + 548, 220);
      plunge.addColorStop(0, "rgba(138, 184, 180, 0.28)");
      plunge.addColorStop(0.5, "rgba(68, 118, 116, 0.14)");
      plunge.addColorStop(1, "rgba(21, 51, 54, 0)");
      ctx.fillStyle = plunge;
      ctx.beginPath();
      ctx.ellipse(1480, Y0 + 548, 220, 58, 0.08, 0, Math.PI * 2);
      ctx.fill();

      const cascades = [
        { x: 1300, y: Y0 + 482, w: 82, h: 64, tilt: 16 },
        { x: 1422, y: Y0 + 464, w: 92, h: 70, tilt: 14 },
        { x: 1548, y: Y0 + 446, w: 80, h: 62, tilt: 12 },
      ];
      for (const c of cascades) {
        const spill = ctx.createRadialGradient(
          c.x + c.w * 0.5 + c.tilt * 0.4, c.y + c.h * 0.38, 6,
          c.x + c.w * 0.5 + c.tilt * 0.4, c.y + c.h * 0.42, c.w * 0.62
        );
        spill.addColorStop(0, "rgba(154, 196, 192, 0.36)");
        spill.addColorStop(0.55, "rgba(86, 136, 134, 0.18)");
        spill.addColorStop(1, "rgba(27, 63, 64, 0)");
        ctx.fillStyle = spill;
        ctx.beginPath();
        ctx.ellipse(c.x + c.w * 0.5 + c.tilt * 0.4, c.y + c.h * 0.42, c.w * 0.56, c.h * 0.58, 0.16, 0, Math.PI * 2);
        ctx.fill();

        const foam = ctx.createRadialGradient(
          c.x + c.w * 0.52 + c.tilt, c.y + c.h * 0.78, 4,
          c.x + c.w * 0.52 + c.tilt, c.y + c.h * 0.78, c.w * 0.56
        );
        foam.addColorStop(0, "rgba(166, 206, 202, 0.34)");
        foam.addColorStop(0.6, "rgba(98, 148, 144, 0.14)");
        foam.addColorStop(1, "rgba(27, 63, 64, 0)");
        ctx.fillStyle = foam;
        ctx.beginPath();
        ctx.ellipse(c.x + c.w * 0.52 + c.tilt, c.y + c.h * 0.78, c.w * 0.58, 20, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end river clip

      // Faceted mossy volcanic boulders sitting naturally in the river
      paintVolcanicBoulder(ctx, 1085, Y0 + 376, 52, 28, 71, true);
      paintVolcanicBoulder(ctx, 1265, Y0 + 512, 60, 32, 73, true);
      paintVolcanicBoulder(ctx, 1392, Y0 + 494, 50, 29, 79, true);
      paintVolcanicBoulder(ctx, 1522, Y0 + 476, 48, 28, 83, true);
      paintVolcanicBoulder(ctx, 1668, Y0 + 450, 74, 42, 89, true);

      paintVolcanicBoulder(ctx, 1770, Y0 + 684, 88, 48, 97, true);
      paintVolcanicBoulder(ctx, 2215, Y0 + 594, 52, 30, 101, true);
      paintVolcanicBoulder(ctx, 2455, Y0 + 682, 68, 38, 103, true);
      paintVolcanicBoulder(ctx, 2480, Y0 + 770, 48, 26, 107, true);
      paintVolcanicBoulder(ctx, 2775, Y0 + 566, 96, 62, 109, true);
      paintVolcanicBoulder(ctx, 2950, Y0 + 626, 56, 31, 113, true);
      paintVolcanicBoulder(ctx, 3360, Y0 + 748, 70, 38, 127, true);

      layers.push({ canvas, factor: 1.00 });
    }

    // -----------------------------------------------------------------------
    // LAYER 6 (1.08x) — Cohesive Left Rainforest Bank -> Sweeping Lower Shore
    //                   Opening Cleanly into the Sunlit Estuary!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(fgCanvasW, WORLD_H, sc);

      const lowerShoreY = (x) =>
        Y0 + 580 + Math.pow(Math.max(0, x - 740) / 3150, 1.15) * 440 + 11 * Math.sin(x * 0.004);

      const lowGrad = ctx.createLinearGradient(0, Y0 + 460, 0, WORLD_H + 20);
      lowGrad.addColorStop(0, "#0b140d");
      lowGrad.addColorStop(0.28, "#182817");
      lowGrad.addColorStop(0.58, "#0f1c12");
      lowGrad.addColorStop(1, "#060e0a");

      ctx.beginPath();
      ctx.moveTo(-LEFT_PAD, Y0 + 180);
      ctx.bezierCurveTo(60, Y0 + 160, 320, Y0 + 150, 466, Y0 + 165);
      ctx.bezierCurveTo(484, Y0 + 305, 496, Y0 + 435, 548, Y0 + 522);
      ctx.bezierCurveTo(604, Y0 + 582, 708, Y0 + 594, 920, Y0 + 608);
      ctx.bezierCurveTo(1320, Y0 + 642, 1860, Y0 + 748, 2480, Y0 + 868);
      ctx.bezierCurveTo(3040, Y0 + 962, 3480, WORLD_H + 15, 3960, WORLD_H + 65);
      ctx.lineTo(-LEFT_PAD, WORLD_H + 80);
      ctx.closePath();
      ctx.fillStyle = lowGrad;
      ctx.fill();

      // Damp shoreline lip along the canyon lower bank
      ctx.beginPath();
      ctx.moveTo(466, Y0 + 165);
      ctx.bezierCurveTo(484, Y0 + 305, 496, Y0 + 435, 548, Y0 + 522);
      ctx.bezierCurveTo(604, Y0 + 582, 708, Y0 + 594, 920, Y0 + 608);
      ctx.bezierCurveTo(1320, Y0 + 642, 1860, Y0 + 748, 2480, Y0 + 868);
      ctx.bezierCurveTo(3040, Y0 + 962, 3480, WORLD_H + 15, 3960, WORLD_H + 65);
      ctx.strokeStyle = "rgba(18, 14, 9, 0.80)";
      ctx.lineWidth = 11;
      ctx.stroke();

      // Cohesive layered dark-green hillside filling the entire left flank (zero horizontal stripe gap!)
      paintFoliageMass(
        ctx, -LEFT_PAD, 475,
        (x) => Y0 + 210 + 40 * Math.sin(x * 0.005),
        () => 135,
        54, 163, ["#07100a", "#0b1911", "#102115"], false
      );
      paintFoliageMass(
        ctx, -LEFT_PAD, 495,
        (x) => Y0 + 410 + 30 * Math.cos(x * 0.006),
        () => 125,
        52, 181, ["#09150e", "#0e1f14", "#152a1b"], false
      );

      // Soft botanical clusters framing the curving left entry bank
      const leftEntryPal = ["#08130c", "#0e1e14", "#15291a"];
      for (let i = 0; i < 7; i++) {
        const y = Y0 + 185 + i * 62;
        const x = 442 + i * 16;
        paintJungleCluster(ctx, x, y, 0.82 + i * 0.05, 700 + i * 19, leftEntryPal);
      }

      // Sweeping lower shore foliage opening cleanly down before the sunset sea (x <= 3950)
      paintFoliageMass(
        ctx, -LEFT_PAD, 3960,
        (x) => lowerShoreY(x) + 46,
        (x) => (76 + 26 * Math.sin(x * 0.0052)) * (1 - smoothstep(3500, 3960, x)),
        46, 211, ["#0a1810", "#112316", "#182d1c"], false
      );

      const lowerBotPal = ["#0b1a11", "#132618", "#1d3320", "#274026"];
      for (let x = 560; x <= 3760; x += 126) {
        const fade = 1 - smoothstep(3400, 3780, x) * 0.7;
        paintJungleCluster(
          ctx,
          x,
          lowerShoreY(x) + 52,
          (0.92 + seeded(x * 0.17) * 0.32) * fade,
          x + 500,
          lowerBotPal
        );
      }

      paintVolcanicBoulder(ctx, 695, Y0 + 682, 92, 52, 131, false);
      // Macaque greeting you on the lower-left bend boulder!
      paintBalineseMacaque(ctx, 692, Y0 + 634, 0.96, "sitting", 1);

      paintVolcanicBoulder(ctx, 1390, Y0 + 762, 128, 74, 137, false);
      paintVolcanicBoulder(ctx, 1275, Y0 + 798, 70, 42, 139, false);
      // Vintage travel suitcase resting naturally on the mossy lower riverbank near the turn!
      paintVintageSuitcase(ctx, 1145, Y0 + 738, 1.08, 0.08);
      // Cheeky macaque sitting right next to the suitcase investigating it!
      paintBalineseMacaque(ctx, 1068, Y0 + 754, 0.94, "sitting", 1);

      // Cute pair of macaques hanging out / grooming together on the mossy lower bank!
      paintBalineseMacaque(ctx, 2030, Y0 + 826, 0.94, "sitting", 1);
      paintBalineseMacaque(ctx, 2076, Y0 + 830, 0.88, "sitting", -1);

      paintVolcanicBoulder(ctx, 2790, Y0 + 916, 118, 64, 149, false);
      // Macaque perched on the lower shore boulder & another peeking from ferns near "find ur swimsuits!"
      paintBalineseMacaque(ctx, 2788, Y0 + 856, 0.92, "sitting", 1);
      paintBalineseMacaque(ctx, 3190, Y0 + 920, 0.94, "peeking", -1);

      layers.push({ canvas, factor: 1.08 });
    }

    // -----------------------------------------------------------------------
    // LAYER 7 (1.24x) — Foreground Banyan Limb, Canopy Ceiling & Bottom Frame
    // Canopy & bottom frame gracefully open out past x = 3500 so the final
    // sunset sea vista is wide, open, and unobstructed!
    // -----------------------------------------------------------------------
    {
      const { canvas, ctx } = createOffscreen(fgCanvasW, WORLD_H, sc);

      // Graceful tapering silhouetted banyan limb draping over the river bend
      ctx.fillStyle = "#050d09";
      ctx.beginPath();
      ctx.moveTo(1320, Y0 - 20);
      ctx.bezierCurveTo(1250, Y0 + 62, 1190, Y0 + 138, 1110, Y0 + 224);
      ctx.quadraticCurveTo(1078, Y0 + 256, 1052, Y0 + 272);
      ctx.quadraticCurveTo(1092, Y0 + 252, 1138, Y0 + 218);
      ctx.bezierCurveTo(1224, Y0 + 152, 1310, Y0 + 72, 1410, Y0 - 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#07120d";
      ctx.beginPath();
      ctx.moveTo(1455, Y0 - 20);
      ctx.bezierCurveTo(1360, Y0 + 48, 1280, Y0 + 102, 1168, Y0 + 158);
      ctx.quadraticCurveTo(1148, Y0 + 168, 1136, Y0 + 174);
      ctx.quadraticCurveTo(1162, Y0 + 166, 1192, Y0 + 154);
      ctx.bezierCurveTo(1310, Y0 + 108, 1410, Y0 + 58, 1525, Y0 - 20);
      ctx.closePath();
      ctx.fill();

      const fgLeafPal = ["#050d09", "#08160e", "#0d2015"];
      for (const [lx, ly, sc2] of [
        [1082, Y0 + 250, 0.62],
        [1140, Y0 + 198, 0.78],
        [1215, Y0 + 132, 0.88],
        [1300, Y0 + 74, 0.96],
        [1405, Y0 + 40, 0.86],
      ]) {
        paintJungleCluster(ctx, lx, ly, sc2, lx, fgLeafPal);
      }

      // Draping dark liana vines across the enclosed gorge
      ctx.strokeStyle = "rgba(5, 13, 9, 0.88)";
      ctx.lineWidth = 3.2;
      for (const [x1, y1, cx, cy, x2, y2] of [
        [1185, Y0 + 128, 1225, Y0 + 250, 1308, Y0 + 156],
        [1315, Y0 + 62, 1385, Y0 + 180, 1475, Y0 + 76],
        [2040, Y0 - 10, 2160, Y0 + 135, 2300, Y0 - 10],
        [2640, Y0 - 10, 2800, Y0 + 145, 2980, Y0 - 10],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
      }

      // Playful macaques swinging from the overhanging bough & liana vines!
      paintBalineseMacaque(ctx, 1235, Y0 + 188, 0.98, "hanging", 1);
      paintBalineseMacaque(ctx, 2168, Y0 + 64, 0.95, "hanging", -1);
      paintBalineseMacaque(ctx, 2805, Y0 + 68, 0.92, "hanging", 1);

      // Foreground top canopy ceiling that LIFTS & OPENS cleanly out before the Bali sunset!
      paintFoliageMass(
        ctx, 1100, 3580,
        (x) => Y0 + 22 + 24 * Math.cos(x * 0.0026) - smoothstep(3020, 3580, x) * 145,
        (x) => (56 + 36 * Math.pow(Math.cos(x * 0.0018), 2)) * (1 - smoothstep(3080, 3580, x)),
        58, 307, ["#040b07", "#07140d"], true
      );

      // Foreground bottom jungle frame that tapers cleanly down before the wide open sea!
      paintFoliageMass(
        ctx, -LEFT_PAD, 4380,
        (x) => WORLD_H + 18 - 88 * Math.pow(Math.cos(((x - 400) / 3600) * Math.PI), 2) + smoothstep(3650, 4380, x) * 145,
        (x) => (68 + 68 * Math.pow(Math.cos(((x - 400) / 3600) * Math.PI), 2)) * (1 - smoothstep(3720, 4380, x)),
        52, 409, ["#040b07", "#07140d", "#0b1c12"], false
      );

      for (let x = -120; x <= 4100; x += 172) {
        const openFade = 1 - smoothstep(3550, 4120, x);
        if (openFade < 0.1) continue;
        const edgeLift = 80 * Math.pow(Math.cos(((x - 400) / 3600) * Math.PI), 2);
        paintJungleCluster(
          ctx,
          x,
          WORLD_H + 8 - edgeLift + smoothstep(3550, 4120, x) * 110,
          (1.12 + seeded(x * 0.21) * 0.42) * openFade,
          x + 900,
          ["#040b07", "#07140d", "#0d1f14"]
        );
      }

      layers.push({ canvas, factor: 1.24 });
    }

    return {
      layers,
      worldW: WORLD_W,
      viewH: VIEW_H,
      vertTravel: VERT_TRAVEL,
      worldH: WORLD_H,
      leftPad: LEFT_PAD,
      entryX: ENTRY_X,
      renderScale: sc,
    };
  }

  window.buildAyungCanvasLayers = buildAyungCanvasLayers;
})();
