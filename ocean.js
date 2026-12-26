/**
 * Unified Continuous Pond-to-River-to-Sunset-Beach Engine
 * ---------------------------------------------------------------------------
 * 1. Extended Vertical Descent (p: 0.00 -> 0.28):
 *    - reflecting_picture.jpg and the 7-layer Canvas Ayung River world scroll
 *      upward in locked 1:1 vertical motion (heroScrollX = 0 always!).
 *    - Because the Ayung world has a dedicated vertical headwater section
 *      (VERT_TRAVEL = 360 world units), reflecting_picture.jpg scrolls 100%
 *      cleanly off the top of the viewport BEFORE horizontal panning begins —
 *      eliminating any top-edge photo clipping artifact!
 *
 * 2. Lengthened Horizontal Canyon -> Open Sunset Estuary Pan (p: 0.23 -> 0.85):
 *    - Smoothly curves 90° out of the vertical descent into left-to-right
 *      multiplane parallax (0.20x -> 1.24x) across the deep shadowed gorge,
 *      then the canopy parts to reveal an open golden-hour Bali sunset sky &
 *      sunlit estuary matching TrimmedBeach.mov!
 *    - Silky-smooth floating 2D river assets using monotonically integrated
 *      phase (zero frequency-modulation vibration near the rapids!) and a
 *      C1-continuous curved spline centerline.
 *
 * 3. Golden-Hour Dissolve -> Terminal Bali Sunset Video (p: 0.81 -> 0.92):
 *    - Seamless cross-dissolve from the wide sunlit estuary into the living
 *      Bali ocean sunset behind Alex & Alphani's Save the Date details.
 */
(function () {
  "use strict";

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const Y0 = 360;

  // C1-smooth parametric centerline in 4600 x 1360 Ayung world space
  // Evaluates position + smooth finite-difference tangent/normal (ZERO jump at bend!)
  function ayungRawPos(u) {
    const t = clamp(u, 0, 1);
    if (t <= 0.14) {
      const s = t / 0.14;
      const inv = 1 - s;
      // Vertical entry from (800, 140) curving smoothly into (1140, Y0 + 492)
      const x = inv * inv * 800 + 2 * inv * s * 804 + s * s * 1140;
      const y = inv * inv * 140 + 2 * inv * s * (Y0 + 448) + s * s * (Y0 + 492);
      return { x, y, halfW: lerp(175, 98, s) };
    }
    const s = (t - 0.14) / 0.86;
    const x = lerp(1140, 4600, s);
    const y =
      Y0 +
      492 +
      250 * smoothstep(0, 0.72, s) +
      22 * Math.sin(s * Math.PI * 1.4) -
      14 * smoothstep(0.72, 1.0, s);
    const halfW = lerp(98, 185, smoothstep(0.08, 0.92, s));
    return { x, y, halfW };
  }

  function ayungWorldRiverPoint(u) {
    const eps = 0.004;
    const p0 = ayungRawPos(clamp(u - eps, 0, 1));
    const p1 = ayungRawPos(clamp(u + eps, 0, 1));
    const pm = ayungRawPos(u);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: pm.x,
      y: pm.y,
      nx: -dy / len,
      ny: dx / len,
      halfW: pm.halfW,
    };
  }

  // Exact in-water boulder centers & radii from ayung-scene.js Layer 5,
  // paired with the cleanest open-water passSide (-1 = steer above/north, +1 = steer below/south)
  const RIVER_BOULDERS = [
    { x: 1085, y: Y0 + 376, rx: 52, ry: 28, passSide:  1 },
    { x: 1265, y: Y0 + 512, rx: 60, ry: 32, passSide:  1 },
    { x: 1392, y: Y0 + 494, rx: 50, ry: 29, passSide:  1 },
    { x: 1522, y: Y0 + 476, rx: 48, ry: 28, passSide:  1 },
    { x: 1668, y: Y0 + 450, rx: 74, ry: 42, passSide:  1 },
    { x: 1770, y: Y0 + 684, rx: 88, ry: 48, passSide: -1 },
    { x: 2215, y: Y0 + 594, rx: 52, ry: 30, passSide:  1 },
    { x: 2455, y: Y0 + 682, rx: 68, ry: 38, passSide: -1 },
    { x: 2480, y: Y0 + 770, rx: 48, ry: 26, passSide: -1 },
    { x: 2775, y: Y0 + 566, rx: 96, ry: 62, passSide:  1 },
    { x: 2950, y: Y0 + 626, rx: 56, ry: 31, passSide:  1 },
    { x: 3360, y: Y0 + 748, rx: 70, ry: 38, passSide: -1 },
  ];

  // Smooth obstacle-avoiding river trajectory so floating suitcase & swimming ducks
  // curve naturally AROUND every boulder while staying strictly inside the water!
  function ayungSafeRiverPos(u, baseLat, clearancePad) {
    const pt = ayungWorldRiverPoint(clamp(u, 0, 1));
    let x = pt.x + pt.nx * (baseLat * pt.halfW);
    let y = pt.y + pt.ny * (baseLat * pt.halfW);

    for (let i = 0; i < RIVER_BOULDERS.length; i++) {
      const b = RIVER_BOULDERS[i];
      const dx = x - b.x;
      const influenceX = b.rx * 2.15 + 88;
      if (Math.abs(dx) > influenceX * 2.4) continue;

      const wx = Math.exp(-((dx / influenceX) * (dx / influenceX)));
      const safeDistY = b.ry + clearancePad;
      const targetY = b.y + b.passSide * safeDistY;

      // Only push when current path would come closer than safeDistY or on wrong side
      const signedDelta = (y - b.y) * b.passSide;
      if (signedDelta < safeDistY) {
        const deficit = safeDistY - signedDelta;
        y += b.passSide * deficit * wx;
      }
    }

    // Keep smoothly inside the river banks
    const minY = pt.y - pt.halfW * 0.88;
    const maxY = pt.y + pt.halfW * 0.88;
    y = clamp(y, minY, maxY);

    return { x, y };
  }

  /* =========================================================================
     1. HeroReflectionRenderer (WebGL1 + Silky-Smooth file:// Canvas 2D Fallback)
     ========================================================================= */
  class HeroReflectionRenderer {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.imageSrc = options.imageSrc || "./reflecting_picture.jpg";
      this.waterLine = options.waterLineRatio ?? 0.285;
      this.focalX = options.focalX ?? 0.5;
      this.intensity = options.rippleIntensity ?? 1.0;

      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.image = null;
      this.imageReady = false;
      this.useWebGL = false;
      this.gl = null;
      this.ctx2d = null;
      this.scratchCanvas = null;
      this.scratchCtx = null;
      this.program = null;
      this.texture = null;
      this.uniforms = {};

      this.pointer = { x: 0.5, y: 0.7, strength: 0 };

      this._initContext();
      this._loadHeroImage();
    }

    _initContext() {
      if (window.location && window.location.protocol === "file:") {
        this._init2D();
        return;
      }

      const glOpts = {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: false,
      };
      const gl =
        this.canvas.getContext("webgl", glOpts) ||
        this.canvas.getContext("experimental-webgl", glOpts);

      if (gl && this._setupWebGL(gl)) {
        this.gl = gl;
        this.useWebGL = true;
        this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault(), false);
        this.canvas.addEventListener(
          "webglcontextrestored",
          () => {
            if (this._setupWebGL(this.gl) && this.imageReady) {
              this._uploadTexture(this.image);
              this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            }
          },
          false
        );
      } else {
        this._init2D();
      }
    }

    _init2D() {
      this.ctx2d = this.canvas.getContext("2d", { alpha: true });
      this.useWebGL = false;
      this.scratchCanvas = document.createElement("canvas");
      this.scratchCtx = this.scratchCanvas.getContext("2d", { alpha: true });
    }

    _fallbackTo2DCanvas() {
      this.useWebGL = false;
      this.gl = null;
      if (this.canvas && this.canvas.parentNode) {
        const fresh = document.createElement("canvas");
        fresh.id = this.canvas.id;
        fresh.className = this.canvas.className;
        fresh.width = this.canvas.width;
        fresh.height = this.canvas.height;
        this.canvas.parentNode.replaceChild(fresh, this.canvas);
        this.canvas = fresh;
      }
      this._init2D();
      this._resizeScratch();
    }

    _resizeScratch() {
      if (!this.scratchCanvas) return;
      this.scratchCanvas.width = Math.max(1, this.canvas.width);
      this.scratchCanvas.height = Math.max(1, this.canvas.height);
    }

    _setupWebGL(gl) {
      const vertSrc = `
        attribute vec2 aPosition;
        varying vec2 vUv;
        void main() {
          vUv = aPosition * 0.5 + 0.5;
          gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `;

      const fragSrc = `
        precision mediump float;

        varying vec2 vUv;

        uniform sampler2D uTexture;
        uniform vec2 uResolution;
        uniform vec2 uImgSize;
        uniform float uTime;
        uniform float uWaterLine;
        uniform float uFocalX;
        uniform float uScrollY;
        uniform float uScrollX;
        uniform float uIntensity;
        uniform float uOpacity;
        uniform vec2 uPointer;
        uniform float uPointerStrength;

        void mapPhotoUv(vec2 uv, out vec2 imgUv, out float flankMask) {
          float viewAspect = uResolution.x / max(uResolution.y, 1.0);
          float imgAspect = uImgSize.x / max(uImgSize.y, 1.0);
          flankMask = 0.0;

          if (viewAspect <= imgAspect * 1.15) {
            if (viewAspect < imgAspect) {
              float sx = viewAspect / imgAspect;
              float ox = clamp(uFocalX - 0.5 * sx, 0.0, 1.0 - sx);
              imgUv = vec2(ox + uv.x * sx, uv.y);
            } else {
              float sy = imgAspect / viewAspect;
              float oy = clamp(uWaterLine - uWaterLine * sy, 0.0, 1.0 - sy);
              imgUv = vec2(uv.x, oy + uv.y * sy);
            }
          } else {
            float fracW = imgAspect / viewAspect;
            float leftEdge = 0.5 - fracW * 0.5;
            float localX = (uv.x - leftEdge) / max(fracW, 0.001);

            float outsideLeft = 1.0 - smoothstep(-0.08, 0.03, localX);
            float outsideRight = smoothstep(0.97, 1.08, localX);
            flankMask = clamp(max(outsideLeft, outsideRight), 0.0, 1.0);

            float mirroredX = abs(localX);
            if (mirroredX > 1.0) {
              mirroredX = 2.0 - mirroredX;
            }
            imgUv = vec2(clamp(mirroredX, 0.005, 0.995), uv.y);
          }
        }

        void main() {
          if (uOpacity <= 0.002) {
            gl_FragColor = vec4(0.0);
            return;
          }

          vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
          float photoY = screenUv.y + uScrollY;
          float photoX = screenUv.x + uScrollX;

          vec3 pondDark = vec3(0.0627, 0.0706, 0.0510);

          if (photoY < 0.0 || photoY >= 1.0 || photoX < -0.25 || photoX > 1.25) {
            gl_FragColor = vec4(0.0);
            return;
          }

          vec2 imgUv;
          float flankMask;
          mapPhotoUv(vec2(clamp(photoX, 0.0, 1.0), photoY), imgUv, flankMask);

          // Smooth feathered vertical fade-out across lower ~41% so the photo reaches
          // exact 0.0 alpha WELL before photoY = 1.0 (zero hard horizontal edge!)
          float horizMask = (1.0 - smoothstep(1.0, 1.16, photoX)) * smoothstep(-0.16, 0.0, photoX);
          float rawFade = 1.0 - smoothstep(0.56, 0.97, photoY);
          float bottomAlpha = (rawFade * rawFade) * horizMask;

          if (imgUv.y <= uWaterLine) {
            vec3 crisp = texture2D(uTexture, clamp(imgUv, 0.001, 0.999)).rgb;
            if (flankMask > 0.001) {
              vec3 blurSide =
                (texture2D(uTexture, clamp(imgUv + vec2(0.015, 0.0), 0.001, 0.999)).rgb +
                 texture2D(uTexture, clamp(imgUv - vec2(0.015, 0.0), 0.001, 0.999)).rgb +
                 crisp) * 0.3333;
              crisp = mix(crisp, mix(blurSide * 0.25, pondDark, 0.78), flankMask * 0.96);
            }
            float a = bottomAlpha * uOpacity;
            // Premultiply RGB by alpha for WebGL's default premultipliedAlpha compositor!
            gl_FragColor = vec4(crisp * a, a);
            return;
          }

          float depth = clamp((imgUv.y - uWaterLine) / max(1.0 - uWaterLine, 0.001), 0.0, 1.0);
          float shoreFeather = smoothstep(0.0, 0.042, depth);
          float persp = pow(depth + 0.045, 0.54);

          float t = uTime;
          float w1 = sin(persp * 58.0 - t * 1.25 + imgUv.x * 7.2);
          float w2 = sin(persp * 94.0 + t * 0.9 - imgUv.x * 13.0 + 1.3);
          float w3 = sin(persp * 138.0 - t * 1.65 + imgUv.x * 5.4 + sin(imgUv.x * 8.5 + t * 0.38) * 1.1);
          float w4 = cos(imgUv.x * 18.0 + persp * 34.0 - t * 0.72);

          float aspect = uResolution.x / max(uResolution.y, 1.0);
          vec2 pDelta = screenUv - uPointer;
          pDelta.x *= aspect;
          float pDist = length(pDelta);
          float wake = sin(pDist * 36.0 - t * 4.2) * exp(-pDist * 6.5) * uPointerStrength;

          float ampScale = shoreFeather * uIntensity * (0.64 + 0.54 * depth);
          float dx =
            (w1 * 0.46 + w2 * 0.27 + w3 * 0.16 + w4 * 0.11) * 0.0032 * ampScale +
            wake * 0.0044 * shoreFeather;
          float dy =
            (w1 * 0.34 - w2 * 0.24 + w4 * 0.18) * 0.0015 * ampScale +
            wake * 0.0021 * shoreFeather;

          vec2 sampleUv = imgUv + vec2(dx, dy);
          sampleUv.y = clamp(sampleUv.y, uWaterLine + 0.0015, 0.999);
          sampleUv.x = clamp(sampleUv.x, 0.001, 0.999);

          vec3 photoCol = texture2D(uTexture, sampleUv).rgb;

          if (flankMask > 0.001) {
            photoCol = mix(photoCol, mix(photoCol * 0.25, pondDark, 0.80), flankMask * 0.96);
          }

          float crest = max(0.0, w1 * 0.52 + w2 * 0.3 + w3 * 0.18);
          float glint = (crest * crest * crest) * 0.022 * shoreFeather * uIntensity;
          photoCol += vec3(0.56, 0.68, 0.62) * glint;

          // Gently color-match the lower dissolving pond water toward the 2D river's dark teal base (#112223)
          vec3 riverTeal = vec3(0.0667, 0.1333, 0.1373);
          float tealBlend = smoothstep(0.64, 0.96, photoY) * 0.55;
          photoCol = mix(photoCol, riverTeal, tealBlend);

          float finalAlpha = bottomAlpha * uOpacity;
          // Premultiply RGB by alpha so WebGL composites smoothly to 0.0 with ZERO bright additive cutoff!
          gl_FragColor = vec4(photoCol * finalAlpha, finalAlpha);
        }
      `;

      const compile = (type, src) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, vertSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
      if (!vs || !fs) return false;

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return false;
      }

      this.program = program;
      gl.useProgram(program);

      const verts = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      this.uniforms = {
        uTexture: gl.getUniformLocation(program, "uTexture"),
        uResolution: gl.getUniformLocation(program, "uResolution"),
        uImgSize: gl.getUniformLocation(program, "uImgSize"),
        uTime: gl.getUniformLocation(program, "uTime"),
        uWaterLine: gl.getUniformLocation(program, "uWaterLine"),
        uFocalX: gl.getUniformLocation(program, "uFocalX"),
        uScrollY: gl.getUniformLocation(program, "uScrollY"),
        uScrollX: gl.getUniformLocation(program, "uScrollX"),
        uIntensity: gl.getUniformLocation(program, "uIntensity"),
        uOpacity: gl.getUniformLocation(program, "uOpacity"),
        uPointer: gl.getUniformLocation(program, "uPointer"),
        uPointerStrength: gl.getUniformLocation(program, "uPointerStrength"),
      };

      this.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      return true;
    }

    _uploadTexture(img) {
      if (!this.useWebGL || !this.gl || !this.texture) return;
      try {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch (_err) {
        this._fallbackTo2DCanvas();
      }
    }

    _loadHeroImage() {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.image = img;
        this.imageReady = true;
        this._uploadTexture(img);
      };
      img.src = this.imageSrc;
    }

    setPointer(normX, normY) {
      if (normY > this.waterLine) {
        this.pointer.x = normX;
        this.pointer.y = normY;
        this.pointer.strength = Math.min(1, this.pointer.strength + 0.35);
      }
    }

    resize(width, height, dpr) {
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(width * dpr));
      this.canvas.height = Math.max(1, Math.round(height * dpr));
      this._resizeScratch();
      if (this.useWebGL && this.gl) {
        this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    render(time, scrollY, scrollX, opacity, dt) {
      this.pointer.strength = Math.max(0, this.pointer.strength - dt * 1.15);

      if (!this.imageReady || opacity <= 0.002 || scrollY >= 1.02) {
        if (this.canvas.style.opacity !== "0") {
          this.canvas.style.opacity = "0";
        }
        return;
      }

      if (this.canvas.style.opacity !== "1") {
        this.canvas.style.opacity = "1";
      }

      if (this.useWebGL && this.gl) {
        const gl = this.gl;
        gl.useProgram(this.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.uniform1i(this.uniforms.uTexture, 0);
        gl.uniform2f(this.uniforms.uResolution, this.width, this.height);
        gl.uniform2f(
          this.uniforms.uImgSize,
          this.image.naturalWidth || this.image.width,
          this.image.naturalHeight || this.image.height
        );
        gl.uniform1f(this.uniforms.uTime, time);
        gl.uniform1f(this.uniforms.uWaterLine, this.waterLine);
        gl.uniform1f(this.uniforms.uFocalX, this.focalX);
        gl.uniform1f(this.uniforms.uScrollY, scrollY);
        gl.uniform1f(this.uniforms.uScrollX, scrollX);
        gl.uniform1f(this.uniforms.uIntensity, this.intensity);
        gl.uniform1f(this.uniforms.uOpacity, opacity);
        gl.uniform2f(this.uniforms.uPointer, this.pointer.x, this.pointer.y);
        gl.uniform1f(this.uniforms.uPointerStrength, this.pointer.strength);

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (this.ctx2d && this.scratchCtx) {
        this._renderCanvas2DFallback(time, scrollY, scrollX, opacity);
      }
    }

    _renderCanvas2DFallback(time, scrollY, scrollX, opacity) {
      const ctx = this.ctx2d;
      const sctx = this.scratchCtx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const img = this.image;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;

      const viewAspect = cw / ch;
      const imgAspect = iw / ih;
      let dx = 0,
        dw = cw,
        sx = 0,
        sy = 0,
        sw = iw,
        sh = ih;
      let wideFlanks = false;

      if (viewAspect > imgAspect * 1.15) {
        dw = ch * imgAspect;
        dx = (cw - dw) * 0.5;
        wideFlanks = true;
      } else if (viewAspect < imgAspect) {
        sw = ih * viewAspect;
        sx = clamp(this.focalX * iw - sw * 0.5, 0, iw - sw);
      } else {
        sh = iw / viewAspect;
        sy = clamp(this.waterLine * ih - this.waterLine * sh, 0, ih - sh);
      }

      sctx.save();
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(0, 0, cw, ch);

      if (wideFlanks) {
        sctx.fillStyle = "#080d09";
        sctx.fillRect(0, 0, cw, ch);
      }

      const splitY = Math.round(ch * this.waterLine);
      const srcSplitY = sy + sh * this.waterLine;
      sctx.drawImage(img, sx, sy, sw, srcSplitY - sy, dx, 0, dw, splitY);

      const stripH = Math.max(2, Math.round(2 * this.dpr));
      const waterH = ch - splitY;
      for (let y = splitY; y < ch; y += stripH) {
        const d = (y - splitY) / Math.max(1, waterH);
        const feather = smoothstep(0, 0.06, d);
        const persp = Math.pow(d + 0.05, 0.55);
        const shift =
          (Math.sin(persp * 55 - time * 1.25) * 0.65 +
            Math.sin(persp * 95 + time * 0.9) * 0.35) *
          3.4 *
          this.dpr *
          feather *
          this.intensity *
          (0.55 + d * 0.65);
        const srcY = srcSplitY + d * (sy + sh - srcSplitY);
        const srcH = Math.max(1, ((stripH + 1) / waterH) * (sy + sh - srcSplitY));
        sctx.drawImage(img, sx, srcY, sw, srcH, dx + shift, y, dw, stripH + 1);
      }

      if (wideFlanks) {
        const edgeW = Math.max(18, dw * 0.08);
        const lg = sctx.createLinearGradient(dx, 0, dx + edgeW, 0);
        lg.addColorStop(0, "rgba(8, 13, 9, 0.98)");
        lg.addColorStop(1, "rgba(8, 13, 9, 0)");
        sctx.fillStyle = lg;
        sctx.fillRect(dx, 0, edgeW, ch);

        const rg = sctx.createLinearGradient(dx + dw - edgeW, 0, dx + dw, 0);
        rg.addColorStop(0, "rgba(8, 13, 9, 0)");
        rg.addColorStop(1, "rgba(8, 13, 9, 0.98)");
        sctx.fillStyle = rg;
        sctx.fillRect(dx + dw - edgeW, 0, edgeW, ch);
      }

      sctx.globalCompositeOperation = "destination-in";
      const fadeGrad = sctx.createLinearGradient(0, ch * 0.56, 0, ch * 0.97);
      fadeGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
      fadeGrad.addColorStop(0.38, "rgba(255, 255, 255, 0.66)");
      fadeGrad.addColorStop(0.72, "rgba(255, 255, 255, 0.22)");
      fadeGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      sctx.fillStyle = fadeGrad;
      sctx.fillRect(0, 0, cw, ch);
      sctx.restore();

      ctx.save();
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalAlpha = opacity;
      ctx.drawImage(this.scratchCanvas, -scrollX * cw, -scrollY * ch);
      ctx.restore();
    }
  }

  /* =========================================================================
     2. AyungMultiplaneScene (7 Cached Canvas Layers + Smooth Live River FX)
     ========================================================================= */
  class AyungMultiplaneScene {
    constructor(stageEl, options, reducedMotion) {
      this.stageEl = stageEl;
      this.options = options || {};
      this.reducedMotion = reducedMotion;

      this.viewW = 1;
      this.viewH = 1;
      this.dpr = 1;

      this.worldW = 4600;
      this.worldViewH = 1000;
      this.vertTravel = 360;
      this.worldH = 1360;
      this.leftPad = 360;
      this.entryX = 800;
      this.renderScale = 0.68;
      this.layers = [];

      this.canvas = null;
      this.ctx = null;

      if (this.stageEl) {
        this.stageEl.innerHTML = "";
        this.canvas = document.createElement("canvas");
        this.canvas.id = "ayung-canvas";
        this.canvas.className = "ayung-canvas";
        this.stageEl.appendChild(this.canvas);
        this.ctx = this.canvas.getContext("2d", { alpha: true });
      }

      this._initRiverFx();
    }

    _ensureLayersBuilt(w, h, dpr) {
      const targetScale = clamp((h * Math.min(dpr, 1.5)) / this.worldViewH, 0.50, 0.72);
      if (this.layers.length > 0 && Math.abs(targetScale - this.renderScale) < 0.12) {
        return;
      }
      if (typeof window.buildAyungCanvasLayers === "function") {
        const built = window.buildAyungCanvasLayers(targetScale);
        this.layers = built.layers || [];
        this.worldW = built.worldW;
        this.worldViewH = built.viewH;
        this.vertTravel = built.vertTravel;
        this.worldH = built.worldH;
        this.leftPad = built.leftPad;
        this.entryX = built.entryX;
        this.renderScale = built.renderScale;
      }
    }

    _initRiverFx() {
      // Muted forest-shaded water shimmer & gentle rapids foam
      this.foamNodes = [
        { x: 1340, y: Y0 + 534, rx: 44, ry: 14, speed: 1.8, phase: 0.0, strong: true },
        { x: 1465, y: Y0 + 518, rx: 50, ry: 16, speed: 2.0, phase: 1.1, strong: true },
        { x: 1585, y: Y0 + 498, rx: 42, ry: 14, speed: 1.7, phase: 2.3, strong: true },
        { x: 1480, y: Y0 + 554, rx: 66, ry: 16, speed: 1.4, phase: 0.6, strong: false },
        { x: 2480, y: Y0 + 706, rx: 38, ry: 13, speed: 1.5, phase: 1.7, strong: true },
        { x: 2550, y: Y0 + 732, rx: 44, ry: 13, speed: 1.3, phase: 3.1, strong: false },
      ];

      this.sprayDrops = [];
      const spraySources = [
        { x: 1345, y: Y0 + 526 },
        { x: 1465, y: Y0 + 512 },
        { x: 1580, y: Y0 + 492 },
        { x: 2475, y: Y0 + 698 },
      ];
      for (let i = 0; i < 14; i++) {
        const src = spraySources[i % spraySources.length];
        this.sprayDrops.push({
          x: src.x + (Math.random() - 0.5) * 56,
          y: src.y + (Math.random() - 0.5) * 18,
          vx: 12 + Math.random() * 16,
          vy: -(12 + Math.random() * 18),
          r: 1.4 + Math.random() * 1.5,
          cycle: Math.random(),
          speed: 0.65 + Math.random() * 0.45,
        });
      }

      this.ripples = [
        { x: 785,  y: Y0 + 125, maxR: 46, cycle: 0.14, speed: 0.16 },
        { x: 870,  y: Y0 + 455, maxR: 52, cycle: 0.52, speed: 0.17 },
        { x: 1125, y: Y0 + 496, maxR: 48, cycle: 0.10, speed: 0.17 },
        { x: 1770, y: Y0 + 700, maxR: 108, cycle: 0.34, speed: 0.15 },
        { x: 2215, y: Y0 + 608, maxR: 68, cycle: 0.52, speed: 0.16 },
        { x: 2480, y: Y0 + 784, maxR: 64, cycle: 0.22, speed: 0.17 },
        { x: 2775, y: Y0 + 592, maxR: 110, cycle: 0.78, speed: 0.14 },
        { x: 3360, y: Y0 + 762, maxR: 78, cycle: 0.44, speed: 0.16 },
        { x: 3940, y: Y0 + 720, maxR: 64, cycle: 0.66, speed: 0.15 },
      ];

      // Calm, glassy-smooth drifting foliage & fallen petals (integrated phase -> ZERO vibration!)
      const specs = [
        { kind: "leaf",       u: 0.03, lat: -0.22, size: 11,   speed: 0.012, spin:  0.14 },
        { kind: "petalCream", u: 0.08, lat:  0.16, size: 5.0,  speed: 0.013, spin: -0.18 },
        { kind: "banana",     u: 0.13, lat: -0.15, size: 20,   speed: 0.011, spin:  0.09 },
        { kind: "petalPink",  u: 0.19, lat:  0.14, size: 5.2,  speed: 0.014, spin:  0.20 },
        { kind: "leaf",       u: 0.26, lat: -0.08, size: 11.5, speed: 0.014, spin: -0.15 },
        { kind: "petalCream", u: 0.33, lat:  0.20, size: 5.0,  speed: 0.013, spin:  0.18 },
        { kind: "vine",       u: 0.40, lat: -0.16, size: 19,   speed: 0.011, spin:  0.08 },
        { kind: "leaf",       u: 0.48, lat:  0.14, size: 12,   speed: 0.013, spin:  0.14 },
        { kind: "petalPink",  u: 0.55, lat: -0.14, size: 5.2,  speed: 0.014, spin: -0.18 },
        { kind: "banana",     u: 0.63, lat:  0.18, size: 19,   speed: 0.011, spin: -0.10 },
        { kind: "petalCream", u: 0.71, lat: -0.06, size: 4.8,  speed: 0.013, spin:  0.18 },
        { kind: "leaf",       u: 0.78, lat:  0.15, size: 11.5, speed: 0.013, spin: -0.14 },
        { kind: "petalPink",  u: 0.85, lat: -0.14, size: 5.2,  speed: 0.013, spin:  0.16 },
        { kind: "vine",       u: 0.92, lat:  0.08, size: 18,   speed: 0.011, spin: -0.08 },
      ];
      this.drifters = specs.map((d, i) => ({
        ...d,
        angle: i * 1.15,
        bobPhase: i * 1.37,
      }));

      // Floating vintage suitcase drifting downstream (separated from the duck school!)
      this.floatingSuitcase = {
        u: 0.35,
        lat: 0.14,
        speed: 0.0078,
        bobPhase: 0.6,
        rockPhase: 1.4,
        ripplePhase: 0.2,
      };

      // Second smaller school of ducks swimming right at the start of the river (vertical entry -> bend!)
      this.startDuckSchool = {
        u: 0.08,
        lat: 0.10,
        uMin: 0.02,
        uMax: 0.25,
        speed: 0.0062,
        bobPhase: 1.2,
        members: [
          { du:  0.000, dLat:  0.00, scale: 1.60, isMama: true,  phase: 0.0 },
          { du: -0.020, dLat: -0.09, scale: 0.88, isMama: false, phase: 1.0 },
          { du: -0.033, dLat:  0.08, scale: 0.82, isMama: false, phase: 2.1 },
        ],
      };

      // School of ducks (mama duck + 4 ducklings) swimming slowly well downstream of the suitcase!
      this.duckSchool = {
        u: 0.60,
        lat: -0.10,
        uMin: 0.50,
        uMax: 0.90,
        speed: 0.0066,
        bobPhase: 0.0,
        members: [
          { du:  0.000, dLat:  0.00, scale: 1.70, isMama: true,  phase: 0.0 },
          { du: -0.020, dLat:  0.10, scale: 0.92, isMama: false, phase: 0.9 },
          { du: -0.031, dLat: -0.08, scale: 0.85, isMama: false, phase: 1.8 },
          { du: -0.043, dLat:  0.06, scale: 0.88, isMama: false, phase: 2.7 },
          { du: -0.055, dLat: -0.05, scale: 0.82, isMama: false, phase: 3.5 },
        ],
      };

      // Alex & Alphani's cat blissfully floating on her back near the end of the river!
      this.floatingCat = {
        u: 0.79,
        lat: 0.12,
        speed: 0.0058,
        bobPhase: 0.8,
        rockPhase: 1.5,
        ripplePhase: 0.25,
      };
    }

    resize(w, h, dpr) {
      this.viewW = w;
      this.viewH = h;
      this.dpr = dpr;
      this._ensureLayersBuilt(w, h, dpr);

      if (this.canvas && this.ctx) {
        this.canvas.width = Math.max(1, Math.round(w * dpr));
        this.canvas.height = Math.max(1, Math.round(h * dpr));
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    render(time, verticalOffsetPx, camYWorld, panProgress, opacity, dt) {
      if (!this.stageEl || !this.ctx) return;

      this.stageEl.style.opacity = opacity.toFixed(3);
      if (opacity <= 0.002 || verticalOffsetPx >= this.viewH * 1.05) {
        this.stageEl.style.transform = `translate3d(0, ${Math.round(this.viewH * 1.1)}px, 0)`;
        return;
      }

      this.stageEl.style.transform = `translate3d(0, ${verticalOffsetPx.toFixed(2)}px, 0)`;

      if (verticalOffsetPx > 1.5) {
        const featherPct = clamp((verticalOffsetPx / this.viewH) * 22, 6, 18);
        const mask = `linear-gradient(to bottom, transparent 0%, black ${featherPct.toFixed(1)}%, black 100%)`;
        this.stageEl.style.webkitMaskImage = mask;
        this.stageEl.style.maskImage = mask;
      } else if (this.stageEl.style.maskImage) {
        this.stageEl.style.webkitMaskImage = "";
        this.stageEl.style.maskImage = "";
      }

      const ctx = this.ctx;
      const w = this.viewW;
      const h = this.viewH;
      const scale = h / this.worldViewH;
      const visWorldW = w / scale;

      const camStartX = this.entryX - visWorldW * 0.5;
      const camEndX = Math.max(camStartX + 600, this.worldW - visWorldW);
      const panTravel = camEndX - camStartX;
      const pan = clamp(panProgress, 0, 1);
      const camY = clamp(camYWorld, 0, this.vertTravel);
      const drawY = -camY * scale;
      const drawH = (this.worldH / this.worldViewH) * h;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#080d09";
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < this.layers.length; i++) {
        const L = this.layers[i];
        const layerCamX = camStartX + pan * panTravel * L.factor;
        const drawX = -(layerCamX + this.leftPad) * scale;
        const drawW = (L.canvas.width / this.renderScale) * scale;
        ctx.drawImage(L.canvas, drawX, drawY, drawW, drawH);

        // Index 4 is Layer 5 (River): draw live river FX directly on the water & behind banks!
        if (i === 4) {
          const riverCamX = camStartX + pan * panTravel;
          ctx.save();
          ctx.translate(-riverCamX * scale, drawY);
          ctx.scale(scale, scale);
          this._drawSunsetShimmerLive(ctx, time, riverCamX, riverCamX + visWorldW);
          this._drawRapidsAndSpray(ctx, time, dt, riverCamX, riverCamX + visWorldW);
          this._drawBoulderRipples(ctx, dt, riverCamX, riverCamX + visWorldW);
          this._drawRiverDrifters(ctx, time, dt, riverCamX, riverCamX + visWorldW);
          this._drawDuckSchool(ctx, this.startDuckSchool, dt, riverCamX, riverCamX + visWorldW);
          this._drawFloatingSuitcase(ctx, dt, riverCamX, riverCamX + visWorldW);
          this._drawDuckSchool(ctx, this.duckSchool, dt, riverCamX, riverCamX + visWorldW);
          this._drawFloatingCat(ctx, dt, riverCamX, riverCamX + visWorldW);
          ctx.restore();
        }
      }

      // Draw crisp world-anchored riverbank story copy above the foreground foliage
      // so it scrolls organically with the riverbanks and is never hidden behind ferns!
      this._drawBankCaptions(ctx, w, h, scale, camStartX, pan, panTravel, drawY);
    }

    _drawBankCaptions(ctx, w, h, scale, camStartX, pan, panTravel, drawY) {
      const isCompact = w < 640;
      const captions = [
        {
          // 1. Onset of the turn — bottom riverbank right beside the riverbank suitcase
          lines: isCompact
            ? ["prepare for a week", "of adventure!"]
            : ["prepare for a week of adventure!"],
          worldX: 1160,
          worldY: Y0 + 862,
          factor: 1.08,
          tilt: 0.04,
        },
        {
          // 2. Mid-canyon (between PTO days & swimsuits) — top of the upper riverbank
          lines: isCompact
            ? ["thank you for enduring the travel time", "to celebrate us <3"]
            : ["thank you for enduring the travel time to celebrate us <3"],
          worldX: 2040,
          worldY: Y0 + 350,
          factor: 0.88,
          tilt: -0.02,
        },
        {
          // 3. Moved 25% further toward the Bali shore along the bottom riverbank
          lines: isCompact
            ? ["bring lots of", "sunscreen..."]
            : ["bring lots of sunscreen..."],
          worldX: 3030,
          worldY: Y0 + 932,
          factor: 1.08,
          tilt: 0.025,
        },
      ];

      const fontSize = clamp(w * (isCompact ? 0.068 : 0.030), 23, 40);
      const lineHeight = fontSize * 1.24;

      ctx.save();
      ctx.font = `italic 400 ${fontSize.toFixed(1)}px "Cormorant Garamond", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < captions.length; i++) {
        const c = captions[i];
        const layerCamX = camStartX + pan * panTravel * c.factor;
        const sx = (c.worldX - layerCamX) * scale;
        const sy = drawY + c.worldY * scale;

        if (sx < -w * 0.45 || sx > w * 1.45 || sy < -90 || sy > h + 90) continue;

        const edgeX = Math.min(
          smoothstep(-w * 0.25, w * 0.14, sx),
          1 - smoothstep(w * 0.86, w * 1.25, sx)
        );
        const edgeY = Math.min(
          smoothstep(-40, 90, sy),
          1 - smoothstep(h - 40, h + 60, sy)
        );
        const alpha = clamp(edgeX * edgeY, 0, 1);
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(c.tilt);
        ctx.globalAlpha = alpha * 0.94;
        ctx.shadowColor = "rgba(4, 12, 9, 0.90)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = "#f2eadc";

        const startY = -((c.lines.length - 1) * lineHeight) * 0.5;
        for (let li = 0; li < c.lines.length; li++) {
          ctx.fillText(c.lines[li], 0, startY + li * lineHeight, w * 0.88);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // Gentle living sunset water shimmer on the wide Bali estuary (x > 3500)
    _drawSunsetShimmerLive(ctx, time, visMinX, visMaxX) {
      if (visMaxX < 3450) return;
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const wy = Y0 + 505 + t * 420;
        const drift = Math.sin(time * (0.45 + (i % 3) * 0.12) + i * 1.7) * 18;
        const wx = 4235 + drift;
        if (wx + 160 < visMinX || wx - 160 > visMaxX) continue;
        const rw = 55 + t * 115;
        const rh = 3.5 + t * 4.5;
        const pulse = 0.65 + 0.35 * Math.sin(time * 0.8 + i * 2.1);
        const alpha = (0.18 - t * 0.08) * pulse;
        const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, rw);
        g.addColorStop(0, `rgba(244, 214, 158, ${alpha})`);
        g.addColorStop(0.6, `rgba(202, 162, 104, ${alpha * 0.4})`);
        g.addColorStop(1, "rgba(47, 67, 72, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wx, wy, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawRapidsAndSpray(ctx, time, dt, visMinX, visMaxX) {
      for (let i = 0; i < this.foamNodes.length; i++) {
        const f = this.foamNodes[i];
        if (f.x + f.rx < visMinX - 40 || f.x - f.rx > visMaxX + 40) continue;

        const pulse = 0.7 + 0.3 * Math.sin(time * f.speed + f.phase);
        const ox = this.reducedMotion ? 0 : Math.sin(time * f.speed * 0.5 + f.phase) * 3.5;
        const oy = this.reducedMotion ? 0 : Math.cos(time * f.speed * 0.45 + f.phase) * 2.0;

        ctx.save();
        ctx.translate(f.x + ox, f.y + oy);
        ctx.scale(1, f.ry / f.rx);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, f.rx);
        const peak = (f.strong ? 0.22 : 0.13) * pulse;
        grad.addColorStop(0, `rgba(146, 190, 186, ${peak})`);
        grad.addColorStop(0.6, `rgba(74, 124, 122, ${peak * 0.45})`);
        grad.addColorStop(1, "rgba(21, 52, 53, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, f.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < this.sprayDrops.length; i++) {
        const d = this.sprayDrops[i];
        if (!this.reducedMotion) {
          d.cycle = (d.cycle + d.speed * dt) % 1;
        }
        if (d.x < visMinX - 60 || d.x > visMaxX + 60) continue;

        const t = d.cycle;
        const px = d.x + d.vx * t;
        const py = d.y + d.vy * t + 36 * t * t;
        const a = Math.sin(t * Math.PI) * 0.26;
        if (a <= 0.02) continue;

        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(154, 196, 192, ${a})`;
        ctx.fill();
      }
    }

    _drawBoulderRipples(ctx, dt, visMinX, visMaxX) {
      for (let i = 0; i < this.ripples.length; i++) {
        const r = this.ripples[i];
        if (!this.reducedMotion) {
          r.cycle = (r.cycle + r.speed * dt) % 1;
        }
        if (r.x + r.maxR < visMinX - 40 || r.x - r.maxR > visMaxX + 40) continue;

        const a = Math.sin(r.cycle * Math.PI) * 0.22;
        if (a <= 0.01) continue;

        const rx1 = 14 + r.cycle * r.maxR;
        const rx2 = rx1 * 0.66;

        ctx.strokeStyle = `rgba(116, 166, 162, ${a})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rx1, rx1 * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (rx2 > 12) {
          ctx.strokeStyle = `rgba(116, 166, 162, ${a * 0.45})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, rx2, rx2 * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    _drawRiverDrifters(ctx, time, dt, visMinX, visMaxX) {
      for (let i = 0; i < this.drifters.length; i++) {
        const d = this.drifters[i];
        const inRapids = smoothstep(0.18, 0.23, d.u) * (1 - smoothstep(0.28, 0.34, d.u));

        if (!this.reducedMotion) {
          // Smoothly integrated motion & phase — ZERO frequency-modulation vibration!
          d.u += d.speed * (1 + inRapids * 0.45) * dt;
          if (d.u > 1.02) d.u = 0.0;
          d.angle += d.spin * (1 + inRapids * 0.35) * dt;
          d.bobPhase += (0.85 + inRapids * 0.35) * dt;
        }

        // Every floating 2D asset smoothly navigates AROUND every boulder in the river!
        const clearance = Math.max(18, d.size + 12);
        const safePos = ayungSafeRiverPos(clamp(d.u, 0, 1), d.lat, clearance);
        const bob = Math.sin(d.bobPhase) * 3.0;
        const x = safePos.x;
        const y = safePos.y + bob;
        if (x < visMinX - 80 || x > visMaxX + 80) continue;

        const edgeFade = smoothstep(0.0, 0.03, d.u) * (1 - smoothstep(0.95, 1.02, d.u));
        if (edgeFade <= 0.01) continue;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(d.angle);
        ctx.globalAlpha = 0.88 * edgeFade;

        if (d.kind === "banana") {
          ctx.beginPath();
          ctx.moveTo(-d.size, 0);
          ctx.quadraticCurveTo(-d.size * 0.2, -d.size * 0.42, d.size, 0);
          ctx.quadraticCurveTo(-d.size * 0.2, d.size * 0.42, -d.size, 0);
          ctx.closePath();
          ctx.fillStyle = "#243b20";
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-d.size * 0.85, 0);
          ctx.lineTo(d.size * 0.85, 0);
          ctx.strokeStyle = "#3e5932";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else if (d.kind === "vine") {
          ctx.beginPath();
          ctx.moveTo(-d.size, 2);
          ctx.bezierCurveTo(-d.size * 0.3, -6, d.size * 0.3, 6, d.size, -2);
          ctx.strokeStyle = "#1d331d";
          ctx.lineWidth = 1.3;
          ctx.stroke();
          for (let k = -2; k <= 2; k++) {
            const lx = (k / 3) * d.size;
            const side = k % 2 === 0 ? -1 : 1;
            ctx.beginPath();
            ctx.ellipse(lx, side * 5, 5, 2.5, side * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = "#2f4926";
            ctx.fill();
          }
        } else if (d.kind === "petalPink" || d.kind === "petalCream") {
          ctx.beginPath();
          ctx.ellipse(0, 0, d.size, d.size * 0.62, 0, 0, Math.PI * 2);
          ctx.fillStyle = d.kind === "petalPink" ? "#a6797d" : "#a89878";
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-d.size, 0);
          ctx.quadraticCurveTo(0, -d.size * 0.55, d.size, 0);
          ctx.quadraticCurveTo(0, d.size * 0.55, -d.size, 0);
          ctx.closePath();
          ctx.fillStyle = "#304625";
          ctx.fill();
        }

        ctx.restore();
      }

      const customs = this.options && this.options.customDrifters;
      if (Array.isArray(customs) && customs.length > 0) {
        for (let i = 0; i < customs.length; i++) {
          const item = customs[i];
          if (typeof item.draw === "function") {
            const safeCustom = ayungSafeRiverPos(clamp(item.u ?? 0.5, 0, 1), item.lat || 0, 26);
            if (safeCustom.x >= visMinX - 150 && safeCustom.x <= visMaxX + 150) {
              ctx.save();
              ctx.translate(safeCustom.x, safeCustom.y);
              item.draw(ctx, time);
              ctx.restore();
            }
          }
        }
      }
    }

    // Half-submerged runaway vintage suitcase bobbing humorously down the river!
    _drawFloatingSuitcase(ctx, dt, visMinX, visMaxX) {
      const s = this.floatingSuitcase;
      if (!s) return;

      if (!this.reducedMotion) {
        s.u += s.speed * dt;
        // Loop gently through the canyon zone (u: 0.25 -> 0.52) so it stays separated from the ducks!
        if (s.u > 0.54) s.u = 0.24;
        s.bobPhase += 1.05 * dt;
        s.rockPhase += 0.72 * dt;
        s.ripplePhase = (s.ripplePhase + 0.28 * dt) % 1;
      }

      const safePt = ayungSafeRiverPos(clamp(s.u, 0, 1), s.lat, 50);
      const x = safePt.x;
      const y = safePt.y + Math.sin(s.bobPhase) * 2.8;
      if (x < visMinX - 160 || x > visMaxX + 160) return;

      const fade = smoothstep(0.24, 0.28, s.u) * (1 - smoothstep(0.50, 0.54, s.u));
      if (fade <= 0.01) return;

      const rock = -0.14 + Math.sin(s.rockPhase) * 0.07;
      const w = 62;
      const h = 38;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.31, 1.31);
      ctx.globalAlpha = fade;

      // Expanding water ripple rings around the floating suitcase
      const rGrow = 26 + s.ripplePhase * 34;
      const rAlpha = Math.sin(s.ripplePhase * Math.PI) * 0.28;
      ctx.strokeStyle = `rgba(146, 194, 190, ${rAlpha})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 14, rGrow, rGrow * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Dark submerged underwater reflection/shadow
      ctx.fillStyle = "rgba(5, 14, 16, 0.55)";
      ctx.beginPath();
      ctx.ellipse(2, 16, w * 0.58, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clip above the waterline so the lower third sits realistically submerged in the river!
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w, -h * 1.4, w * 2, h * 1.4 + 14);
      ctx.clip();

      ctx.rotate(rock);

      // Leather handle sticking up above the water
      ctx.beginPath();
      ctx.moveTo(-11, -h * 0.5 + 2);
      ctx.bezierCurveTo(-11, -h * 0.5 - 10, 11, -h * 0.5 - 10, 11, -h * 0.5 + 2);
      ctx.strokeStyle = "#341e12";
      ctx.lineWidth = 4.6;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "#5c3923";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Main cognac leather suitcase body
      const grad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
      grad.addColorStop(0, "#6c4329");
      grad.addColorStop(0.55, "#4c2d1b");
      grad.addColorStop(1, "#2a170d");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 6);
      ctx.fill();
      ctx.strokeStyle = "#1c0f08";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Leather straps & aged brass buckles
      for (const sx of [-17, 17]) {
        ctx.fillStyle = "#321b0f";
        ctx.fillRect(sx - 3, -h * 0.5 + 1, 6, h - 2);
        ctx.strokeStyle = "#a0824a";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(sx - 3.6, -4, 7.2, 6.5);
      }

      // Little cream travel sticker & fluttering luggage tag
      ctx.fillStyle = "rgba(196, 172, 128, 0.78)";
      ctx.beginPath();
      ctx.ellipse(2, 4, 8, 5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // end waterline clip

      // Crisp translucent water-wrap meniscus right across the submerged bottom edge
      ctx.beginPath();
      ctx.moveTo(-w * 0.54, 13);
      ctx.quadraticCurveTo(0, 18, w * 0.54, 12);
      ctx.strokeStyle = "rgba(166, 208, 204, 0.42)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.restore();
    }

    // Charming school of ducks (mama duck + ducklings) swimming slowly & steering around rocks!
    _drawDuckSchool(ctx, school, dt, visMinX, visMaxX) {
      if (!school) return;
      const uMin = school.uMin ?? 0.50;
      const uMax = school.uMax ?? 0.90;

      if (!this.reducedMotion) {
        school.u += school.speed * dt;
        if (school.u > uMax) school.u = uMin;
        school.bobPhase += 1.65 * dt;
      }

      const leadPt = ayungWorldRiverPoint(clamp(school.u, 0, 1));
      if (leadPt.x < visMinX - 260 || leadPt.x > visMaxX + 260) return;

      const schoolFade =
        smoothstep(uMin, uMin + 0.035, school.u) *
        (1 - smoothstep(uMax - 0.035, uMax, school.u));
      if (schoolFade <= 0.01) return;

      // Draw back-to-front (ducklings first, mama duck in front)
      for (let i = school.members.length - 1; i >= 0; i--) {
        const m = school.members[i];
        const mu = clamp(school.u + m.du, 0, 1);
        const lat = school.lat + m.dLat;
        const pad = m.isMama ? 40 : 30;

        // Smooth obstacle-avoiding trajectory + tangent angle so ducks visibly steer around boulders!
        const currPos = ayungSafeRiverPos(mu, lat, pad);
        const nextPos = ayungSafeRiverPos(clamp(mu + 0.008, 0, 1), lat, pad);
        const swimAng = Math.atan2(nextPos.y - currPos.y, nextPos.x - currPos.x);

        const bob = Math.sin(school.bobPhase + m.phase) * (m.isMama ? 1.8 : 1.4);
        const dx = currPos.x;
        const dy = currPos.y + bob;
        if (dx < visMinX - 60 || dx > visMaxX + 60) continue;

        ctx.save();
        ctx.translate(dx, dy);
        ctx.globalAlpha = schoolFade;

        // Delicate translucent V-shaped swimming wake trailing behind each duck
        ctx.save();
        ctx.rotate(swimAng);
        const wakeLen = m.isMama ? 34 : 20;
        const wakeSpread = m.isMama ? 12 : 7;
        ctx.strokeStyle = `rgba(154, 198, 194, ${m.isMama ? 0.30 : 0.22})`;
        ctx.lineWidth = m.isMama ? 1.3 : 0.95;
        ctx.beginPath();
        ctx.moveTo(4 * m.scale, 4 * m.scale);
        ctx.quadraticCurveTo(-wakeLen * 0.4, wakeSpread * 0.55, -wakeLen, wakeSpread);
        ctx.moveTo(4 * m.scale, 4 * m.scale);
        ctx.quadraticCurveTo(-wakeLen * 0.4, -wakeSpread * 0.25, -wakeLen, -wakeSpread * 0.55);
        ctx.stroke();
        ctx.restore();

        // Draw duck silhouette facing right-downstream (scaled cleanly for mama vs ducklings)
        ctx.scale(m.scale, m.scale);
        const headBob = Math.sin(school.bobPhase * 1.4 + m.phase) * 0.8;

        // Soft underwater shadow
        ctx.fillStyle = "rgba(5, 14, 16, 0.44)";
        ctx.beginPath();
        ctx.ellipse(0, 7, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rounded floating duck body
        const bodyGrad = ctx.createLinearGradient(-12, -8, 12, 8);
        if (m.isMama) {
          bodyGrad.addColorStop(0, "#6a553d");
          bodyGrad.addColorStop(0.55, "#4d3c2b");
          bodyGrad.addColorStop(1, "#2f2419");
        } else {
          bodyGrad.addColorStop(0, "#b89c52");
          bodyGrad.addColorStop(0.6, "#8c743a");
          bodyGrad.addColorStop(1, "#5c4c24");
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-15, -2);
        ctx.bezierCurveTo(-11, -9, 6, -9, 13, -1);
        ctx.bezierCurveTo(15, 5, 8, 7, -2, 7);
        ctx.bezierCurveTo(-11, 7, -16, 4, -15, -2);
        ctx.closePath();
        ctx.fill();

        // Little upturned tail feather & folded wing accent
        ctx.fillStyle = m.isMama ? "#3d2f22" : "#786230";
        ctx.beginPath();
        ctx.ellipse(-2, 0, 8, 4.2, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Curved neck & round head
        ctx.fillStyle = m.isMama ? "#20463b" : "#b59a4f";
        ctx.beginPath();
        ctx.arc(11 + headBob * 0.4, -9 + headBob, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(7.5, -9 + headBob, 5.5, 8);

        // Little warm ochre duck bill
        ctx.fillStyle = m.isMama ? "#c49244" : "#b87e38";
        ctx.beginPath();
        ctx.moveTo(16 + headBob * 0.4, -10.5 + headBob);
        ctx.quadraticCurveTo(23 + headBob * 0.4, -9 + headBob, 21.5 + headBob * 0.4, -6.5 + headBob);
        ctx.lineTo(15.5 + headBob * 0.4, -7 + headBob);
        ctx.closePath();
        ctx.fill();

        // Tiny bright eye dot
        ctx.fillStyle = "#101614";
        ctx.beginPath();
        ctx.arc(13.2 + headBob * 0.4, -10 + headBob, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Subtle water contact shimmer right beneath the belly
        ctx.beginPath();
        ctx.moveTo(-13, 6.5);
        ctx.quadraticCurveTo(0, 8.8, 13, 6.2);
        ctx.strokeStyle = "rgba(166, 210, 206, 0.36)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
      }
    }

    // Alex & Alphani's tabby/torbie cat blissfully back-floating starfish-style near the end of the river!
    _drawFloatingCat(ctx, dt, visMinX, visMaxX) {
      const cat = this.floatingCat;
      if (!cat) return;

      if (!this.reducedMotion) {
        cat.u += cat.speed * dt;
        // Drift lazily through the wide sunset-lit end of the river (u: 0.70 -> 0.96)
        if (cat.u > 0.96) cat.u = 0.70;
        cat.bobPhase += 0.92 * dt;
        cat.rockPhase += 0.55 * dt;
        cat.ripplePhase = (cat.ripplePhase + 0.22 * dt) % 1;
      }

      const safePt = ayungSafeRiverPos(clamp(cat.u, 0, 1), cat.lat, 48);
      const x = safePt.x;
      const y = safePt.y + Math.sin(cat.bobPhase) * 2.8;
      if (x < visMinX - 150 || x > visMaxX + 150) return;

      const fade = smoothstep(0.70, 0.74, cat.u) * (1 - smoothstep(0.92, 0.96, cat.u));
      if (fade <= 0.01) return;

      const rot = 0.36 + Math.sin(cat.rockPhase) * 0.08;

      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = fade;

      // Soft concentric floating ripples radiating around her
      for (let k = 0; k < 2; k++) {
        const rp = (cat.ripplePhase + k * 0.5) % 1;
        const rx = 38 + rp * 54;
        const ry = rx * 0.42;
        const ra = Math.sin(rp * Math.PI) * 0.26;
        ctx.strokeStyle = `rgba(176, 214, 208, ${ra})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(0, 6, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft submerged underwater shadow matching her starfish silhouette
      ctx.fillStyle = "rgba(6, 16, 20, 0.36)";
      ctx.beginPath();
      ctx.ellipse(-2, 11, 44, 18, 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Perspective-foreshortened back-floating cat (head upper-left, tummy up, arms & legs splayed!)
      ctx.save();
      ctx.scale(1.18, 0.86);
      ctx.rotate(rot);

      const outline = "#261f1a";

      // 1. Splayed back-floating starfish body + outstretched arms & stubby legs
      //    (warm brown-grey tabby back edges + soft creamy-white floating belly!)
      const traceBody = () => {
        ctx.beginPath();
        // Top-right outstretched arm
        ctx.moveTo(4, -12);
        ctx.quadraticCurveTo(18, -22, 26, -24);
        ctx.quadraticCurveTo(30, -24, 28, -19);
        ctx.quadraticCurveTo(22, -12, 14, -5);
        // Right side waist -> right back leg
        ctx.quadraticCurveTo(26, 2, 34, 8);
        ctx.quadraticCurveTo(38, 12, 32, 16);
        ctx.quadraticCurveTo(24, 18, 14, 14);
        // Little split between back legs -> left back leg
        ctx.quadraticCurveTo(11, 22, 14, 29);
        ctx.quadraticCurveTo(13, 35, 6, 33);
        ctx.quadraticCurveTo(-2, 27, -6, 18);
        // Left outstretched arm hanging down-left
        ctx.quadraticCurveTo(-14, 24, -22, 29);
        ctx.quadraticCurveTo(-27, 30, -25, 24);
        ctx.quadraticCurveTo(-20, 14, -12, 6);
        // Back up toward left neck/cheek fluff
        ctx.quadraticCurveTo(-16, -2, -10, -10);
        ctx.closePath();
      };

      // Base tabby grey-brown coat fill
      traceBody();
      const coatGrad = ctx.createLinearGradient(-22, -20, 32, 30);
      coatGrad.addColorStop(0, "#7c6e5d");
      coatGrad.addColorStop(0.55, "#605447");
      coatGrad.addColorStop(1, "#443c33");
      ctx.fillStyle = coatGrad;
      ctx.fill();

      // Clip inside body for her creamy belly, warm golden-tan torbie side patches & tabby arm/leg stripes
      ctx.save();
      traceBody();
      ctx.clip();

      // Soft creamy-white tummy facing the sky (just like the reference!)
      ctx.fillStyle = "#e6dfd0";
      ctx.beginPath();
      ctx.ellipse(6, 6, 18, 13, 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Warm golden-tan torbie flank patches along the belly edges
      ctx.fillStyle = "rgba(182, 144, 96, 0.72)";
      ctx.beginPath();
      ctx.ellipse(22, 6, 10, 5.5, 0.45, 0, Math.PI * 2);
      ctx.ellipse(-2, 19, 9, 5, 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tabby stripes on outstretched arms & legs
      ctx.strokeStyle = "rgba(42, 35, 29, 0.68)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(18, -20); ctx.lineTo(22, -15);
      ctx.moveTo(-18, 17); ctx.lineTo(-14, 22);
      ctx.moveTo(24, 9);   ctx.lineTo(22, 15);
      ctx.moveTo(4, 24);   ctx.lineTo(11, 25);
      ctx.stroke();

      // Subtle cool water-shadow rim on lower submerged edge of limbs
      ctx.fillStyle = "rgba(26, 56, 60, 0.28)";
      ctx.fillRect(-30, 18, 72, 22);
      ctx.restore();

      // Crisp charming illustrative outline around body
      traceBody();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.65;
      ctx.lineJoin = "round";
      ctx.stroke();

      // 2. Round fluffy head tilted blissfully back (upper-left!)
      const hx = -11;
      const hy = -10;

      // Pointed cat ears with soft dusty-pink inner ears
      const drawEar = (x1, y1, tx, ty, x2, y2) => {
        ctx.fillStyle = "#6c5f51";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + tx) * 0.5 - 1, (y1 + ty) * 0.5, tx, ty);
        ctx.quadraticCurveTo((x2 + tx) * 0.5 + 1, (y2 + ty) * 0.5, x2, y2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#c4948c";
        ctx.beginPath();
        ctx.moveTo(x1 + (x2 - x1) * 0.25, y1 + (y2 - y1) * 0.25);
        ctx.lineTo(tx + (x1 + x2 - 2 * tx) * 0.22, ty + (y1 + y2 - 2 * ty) * 0.22);
        ctx.lineTo(x2 - (x2 - x1) * 0.25, y2 - (y2 - y1) * 0.25);
        ctx.closePath();
        ctx.fill();
      };
      // Left ear & top ear angled cleanly with tilted head
      drawEar(hx - 13, hy - 3, hx - 23, hy - 11, hx - 8, hy - 14);
      drawEar(hx - 6, hy - 14, hx - 6, hy - 28, hx + 6, hy - 14);

      // Rounded fluffy tabby head with little cheek tufts
      ctx.beginPath();
      ctx.ellipse(hx, hy, 15.5, 13.5, -0.58, 0, Math.PI * 2);
      const headGrad = ctx.createRadialGradient(hx - 2, hy - 4, 2, hx, hy, 16);
      headGrad.addColorStop(0, "#8d7d6a");
      headGrad.addColorStop(0.6, "#6c5f50");
      headGrad.addColorStop(1, "#4a4036");
      ctx.fillStyle = headGrad;
      ctx.fill();

      // Clip inside head for warm golden-tan forehead patch, creamy lower cheeks & tabby M stripes!
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(hx, hy, 15.5, 13.5, -0.58, 0, Math.PI * 2);
      ctx.clip();

      // Warm torbie tan forehead patch
      ctx.fillStyle = "rgba(186, 146, 94, 0.72)";
      ctx.beginPath();
      ctx.ellipse(hx - 1, hy - 5, 11, 7.5, -0.58, 0, Math.PI * 2);
      ctx.fill();

      // Creamy lower cheeks & chin connecting cleanly to tummy
      ctx.fillStyle = "#e6dfd0";
      ctx.beginPath();
      ctx.ellipse(hx + 5, hy + 6, 12, 8.5, -0.58, 0, Math.PI * 2);
      ctx.fill();

      // Tabby forehead stripes
      ctx.strokeStyle = "rgba(40, 33, 27, 0.78)";
      ctx.lineWidth = 1.25;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx - 7, hy - 11); ctx.lineTo(hx - 4, hy - 6.5);
      ctx.moveTo(hx - 3, hy - 13); ctx.lineTo(hx - 1, hy - 8.0);
      ctx.moveTo(hx + 1, hy - 12); ctx.lineTo(hx + 2, hy - 8.0);
      ctx.stroke();
      ctx.restore();

      // Head outline
      ctx.beginPath();
      ctx.ellipse(hx, hy, 15.5, 13.5, -0.58, 0, Math.PI * 2);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Blissfully shut sleepy eyes (tilted with head!)
      ctx.save();
      ctx.translate(hx + 1, hy + 1);
      ctx.rotate(-0.58);

      ctx.strokeStyle = "#221b16";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-7.2, -1.2);
      ctx.quadraticCurveTo(-4.5, -3.2, -1.8, -1.2);
      ctx.moveTo(1.8, -1.2);
      ctx.quadraticCurveTo(4.5, -3.2, 7.2, -1.2);
      ctx.stroke();

      // Adorable little rosy-pink nose & tiny content ":3" cat mouth!
      ctx.fillStyle = "#dfa092";
      ctx.beginPath();
      ctx.moveTo(-1.8, 1.4);
      ctx.lineTo(1.8, 1.4);
      ctx.lineTo(0, 3.3);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#2b221c";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 3.2);
      ctx.quadraticCurveTo(-1.6, 5.2, -3.2, 4.2);
      ctx.moveTo(0, 3.2);
      ctx.quadraticCurveTo(1.6, 5.2, 3.2, 4.2);
      ctx.stroke();

      ctx.restore();

      ctx.restore(); // end foreshortened body
      ctx.restore();
    }
  }

  /* =========================================================================
     3. TerminalBeachVideoLayer (./TrimmedBeach.mov + Dual-Track Soundscape)
     Independently manages BOTH:
       - Background soundtrack (.mp3) playing throughout the entire page
       - Ocean wave audio from ./TrimmedBeach.mov swelling as you scroll!
     Attempts immediate autoplay on load; if browser autoplay policy requires a
     gesture, unlocks both tracks cleanly on the first tap/click/key with zero
     pointerdown/click double-toggle race condition.
     ========================================================================= */
  class TerminalBeachVideoLayer {
    constructor(videoEl, scrimEl, options, audioOptions, reducedMotion) {
      this.el = videoEl;
      this.scrimEl = scrimEl;
      this.bgAudio = document.getElementById("bg-music");
      this.audioBtn = document.getElementById("audio-toggle");
      this.src = (options && options.src) || "./TrimmedBeach.mov";
      this.focalPosition = (options && options.focalPosition) || "52% 50%";
      this.mobileFocalPosition = (options && options.mobileFocalPosition) || "22% 50%";
      this.playbackRate = (options && options.playbackRate) || 0.92;

      this.bgMusicSrc = (audioOptions && audioOptions.bgMusicSrc) || "";
      this.bgMusicVol = (audioOptions && audioOptions.bgMusicVolume) ?? 0.42;
      this.waveMaxVol = (audioOptions && audioOptions.waveMaxVolume) ?? 0.78;

      this.reducedMotion = reducedMotion;
      this.musicUnlocked = false;
      this.waveUnlocked = false;
      this.userMuted = false;
      this.lastProgress = 0;

      if (this.bgAudio && this.bgMusicSrc) {
        this.bgAudio.src = encodeURI(this.bgMusicSrc);
        this.bgAudio.loop = true;
        this.bgAudio.muted = false;
        this.bgAudio.volume = this.bgMusicVol;
        this.bgAudio.load();
      }

      if (this.el && this.src) {
        this._init();
      }
    }

    updateFraming(w, h) {
      if (!this.el) return;
      const isMobilePortrait = w <= 768 || w < h;
      this.el.style.objectPosition = isMobilePortrait
        ? this.mobileFocalPosition
        : this.focalPosition;
    }

    _isAnythingPlaying() {
      if (this.userMuted) return false;
      const musicPlaying = !!(this.bgAudio && !this.bgAudio.paused && !this.bgAudio.muted);
      const wavePlaying = !!(this.el && !this.el.paused && !this.el.muted);
      return musicPlaying || wavePlaying || this.musicUnlocked || this.waveUnlocked;
    }

    _syncAudioToggleUI() {
      if (!this.audioBtn) return;
      const playing = this._isAnythingPlaying();
      this.audioBtn.classList.add("is-visible");
      this.audioBtn.classList.toggle("is-playing", playing);
      this.audioBtn.classList.toggle("is-muted", this.userMuted);
      const ctaEl = document.getElementById("music-cta");
      if (ctaEl) {
        ctaEl.textContent = this.userMuted ? "paused · click to play" : "click to play ♪";
      }
      this.audioBtn.setAttribute(
        "aria-label",
        playing
          ? "Pause cigarettes of ours and ocean waves"
          : "Click to play cigarettes of ours and ocean waves"
      );
      this.audioBtn.setAttribute("aria-pressed", String(playing));
    }

    _targetWaveVolume(p) {
      if (this.userMuted || p <= 0.02) return 0;
      const early = smoothstep(0.02, 0.28, p) * 0.18;
      const mid = smoothstep(0.24, 0.72, p) * 0.28;
      const shore = smoothstep(0.68, 0.92, p) * 0.42;
      return clamp((early + mid + shore) * (this.waveMaxVol / 0.82), 0, this.waveMaxVol);
    }

    _targetMusicVolume(p) {
      if (this.userMuted) return 0;
      // Gently duck music slightly at the shore so the Bali waves breathe alongside the song
      const shoreDuck = smoothstep(0.76, 0.94, p) * 0.12;
      return clamp(this.bgMusicVol - shoreDuck, 0.18, 0.85);
    }

    _tryPlayMusic() {
      if (!this.bgAudio || !this.bgMusicSrc || this.userMuted || this.reducedMotion) return;
      this.bgAudio.muted = false;
      this.bgAudio.volume = this._targetMusicVolume(this.lastProgress);
      const mp = this.bgAudio.play();
      if (mp && typeof mp.then === "function") {
        mp.then(() => {
          this.musicUnlocked = true;
          this.bgAudio.muted = this.userMuted;
          this.bgAudio.volume = this._targetMusicVolume(this.lastProgress);
          this._syncAudioToggleUI();
        }).catch(() => {
          this._syncAudioToggleUI();
        });
      }
    }

    _tryPlayWaves() {
      if (!this.el || this.userMuted || this.reducedMotion) return;
      this.el.removeAttribute("muted");
      this.el.muted = false;
      this.el.volume = this._targetWaveVolume(this.lastProgress);
      const vp = this.el.play();
      if (vp && typeof vp.then === "function") {
        vp.then(() => {
          this.waveUnlocked = true;
          this.el.muted = this.userMuted;
          this.el.volume = this._targetWaveVolume(this.lastProgress);
          this._syncAudioToggleUI();
        }).catch(() => {
          // Keep video muted if browser blocked unmuted video playback until user gesture
          this.el.muted = true;
          this._syncAudioToggleUI();
        });
      }
    }

    _unlockAllAudio() {
      if (this.reducedMotion || this.userMuted) return;
      if (!this.musicUnlocked || (this.bgAudio && this.bgAudio.paused)) {
        this._tryPlayMusic();
      }
      if (!this.waveUnlocked || (this.el && (this.el.paused || this.el.muted))) {
        this._tryPlayWaves();
      }
    }

    _applyVolumes(p) {
      if (this.bgAudio && this.musicUnlocked) {
        this.bgAudio.muted = this.userMuted;
        this.bgAudio.volume = this._targetMusicVolume(p);
        if (this.userMuted) {
          if (!this.bgAudio.paused) this.bgAudio.pause();
        } else if (this.bgAudio.paused) {
          this.bgAudio.play().catch(() => {});
        }
      }
      if (this.el && this.waveUnlocked) {
        this.el.muted = this.userMuted;
        this.el.volume = this._targetWaveVolume(p);
        if (!this.userMuted && this.el.paused && p > 0.02) {
          this.el.play().catch(() => {});
        }
      }
    }

    _init() {
      const v = this.el;
      v.muted = true;
      v.volume = 0;
      v.loop = true;
      v.playsInline = true;
      this.updateFraming(window.innerWidth, window.innerHeight);
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");

      v.addEventListener("loadeddata", () => {
        try {
          v.playbackRate = this.playbackRate;
        } catch (_e) {}
      });

      // Attempt immediate autoplay on load (succeeds automatically if browser permits it)
      this._tryPlayMusic();
      this._tryPlayWaves();

      // Any tap/click/key anywhere OUTSIDE the music button unlocks both tracks smoothly
      // (skip clicks on #audio-toggle so its own click handler doesn't double-toggle!)
      const onPageGesture = (e) => {
        if (this.audioBtn && e && e.target && this.audioBtn.contains(e.target)) {
          return;
        }
        if (!this.userMuted && (!this.musicUnlocked || !this.waveUnlocked)) {
          this._unlockAllAudio();
        }
        if (this.musicUnlocked && this.waveUnlocked) {
          window.removeEventListener("touchstart", onPageGesture);
          window.removeEventListener("pointerdown", onPageGesture);
          window.removeEventListener("click", onPageGesture);
          window.removeEventListener("keydown", onPageGesture);
        }
      };
      window.addEventListener("touchstart", onPageGesture, { passive: true });
      window.addEventListener("pointerdown", onPageGesture, { passive: true });
      window.addEventListener("click", onPageGesture, { passive: true });
      window.addEventListener("keydown", onPageGesture, { passive: true });

      if (this.audioBtn) {
        this.audioBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const currentlyPlaying = this._isAnythingPlaying();
          if (!currentlyPlaying) {
            this.userMuted = false;
            this._unlockAllAudio();
          } else {
            this.userMuted = true;
            this._applyVolumes(this.lastProgress);
          }
          this._syncAudioToggleUI();
        });
      }

      v.src = this.src;
      v.load();
      this._syncAudioToggleUI();
    }

    update(p, detailsPresence) {
      if (!this.el) return 0;
      this.lastProgress = p;

      const reveal = smoothstep(0.81, 0.92, p);
      this.el.style.opacity = reveal.toFixed(3);

      const pullBack = smoothstep(0.81, 0.96, p);
      const scale = lerp(1.06, 1.0, pullBack);
      const panX = lerp(1.5, 0, pullBack);
      this.el.style.transform = `translate3d(${panX.toFixed(2)}%, 0, 0) scale(${scale.toFixed(4)})`;

      if (this.scrimEl) {
        const scrimAlpha = smoothstep(0.92, 0.99, p) * 0.62 + detailsPresence * 0.35;
        this.scrimEl.style.opacity = clamp(scrimAlpha, 0, 0.88).toFixed(3);
      }

      // Ensure muted visual playback is active when the beach video reveals even if audio isn't unlocked yet
      if (reveal > 0.02 && !this.reducedMotion && this.el.paused) {
        this.el.muted = !this.waveUnlocked || this.userMuted;
        this.el.play().catch(() => {});
      }

      // Update live smooth volumes for both background mp3 & swelling wave track
      this._applyVolumes(p);
      this._syncAudioToggleUI();
      return reveal;
    }
  }

  /* =========================================================================
     4. PondBridgeOverlayRenderer
     Smoothly centered on the reflection photo; scrolls straight vertically off
     with the photo (zero sideways drift, smooth slow sway).
     ========================================================================= */
  class PondBridgeOverlayRenderer {
    constructor(canvas, options, reducedMotion) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.enableTransitionRipples = !(options && options.transitionRipples === false);
      this.reducedMotion = reducedMotion;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;

      this.bridgeFloaters = [
        { kind: "lilypad", lx: -0.37, y: 0.84, rx: 18, ry: 11, angle: 0.45, alpha: 0.78 },
        { kind: "lilypad", lx: -0.42, y: 0.79, rx: 11, ry: 7, angle: 2.2, alpha: 0.68 },
        { kind: "lilypad", lx:  0.36, y: 0.88, rx: 17, ry: 10.5, angle: 3.1, alpha: 0.76 },
        { kind: "leaf",    lx: -0.29, y: 0.92, size: 7.5, angle: 1.1, alpha: 0.74 },
        { kind: "leaf",    lx:  0.28, y: 0.95, size: 7.2, angle: 3.6, alpha: 0.72 },
        { kind: "petal",   lx: -0.32, y: 0.58, size: 3.0, angle: 0.6, alpha: 0.58 },
        { kind: "petal",   lx:  0.34, y: 0.64, size: 2.8, angle: 2.1, alpha: 0.54 },
      ];

      // Subtle organic water-wave ripple crests bridging the photo water into the river channel
      this.waveRipples = [];
      for (let i = 0; i < 16; i++) {
        this.waveRipples.push({
          lx: ((i * 0.37) % 0.74) - 0.37,
          y: 0.62 + (i / 16) * 0.76,
          wFrac: 0.14 + (i % 4) * 0.055,
          speed: 0.032 + (i % 3) * 0.011,
          phase: i * 1.15,
        });
      }
    }

    resize(width, height, dpr) {
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(width * dpr));
      this.canvas.height = Math.max(1, Math.round(height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(time, p, scrollY) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);

      // Warm golden-sunlight bloom flash buffering the 2D estuary -> live Bali shore footage
      if (p > 0.78 && p < 0.96) {
        this._drawShoreLightFlash(ctx, w, h, p);
      }

      const bridgeAlpha = 1 - smoothstep(0.16, 0.23, p);
      if (bridgeAlpha <= 0.01) return;

      const photoW = Math.min(w, h * 0.6665);

      // Silky-smooth single radial-gradient teal current extension reaching UP into
      // reflecting_picture.jpg's lower water (ZERO stepped rings/edges!)
      const stripeTopY = (0.56 - scrollY) * h;
      const stripeBotY = (1.16 - scrollY) * h;
      if (stripeBotY > 0 && stripeTopY < h) {
        const cx = w * 0.5;
        const cy = (stripeTopY + stripeBotY) * 0.5;
        const rx = photoW * 0.28;
        const ry = (stripeBotY - stripeTopY) * 0.5;
        const a = bridgeAlpha * (0.24 + 0.14 * smoothstep(0.0, 0.08, p));

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0.16, 0, 0, 0, 1);
        g.addColorStop(0.0, `rgba(68, 134, 134, ${a.toFixed(4)})`);
        g.addColorStop(0.32, `rgba(60, 122, 122, ${(a * 0.62).toFixed(4)})`);
        g.addColorStop(0.65, `rgba(48, 102, 104, ${(a * 0.24).toFixed(4)})`);
        g.addColorStop(1.0, "rgba(32, 74, 76, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Removable organic wave-ripple shimmer texture bridging the photo water into the river
      if (this.enableTransitionRipples) {
        this._drawTransitionWaveRipples(ctx, w, h, photoW, time, scrollY, bridgeAlpha);
      }

      for (let i = 0; i < this.bridgeFloaters.length; i++) {
        const f = this.bridgeFloaters[i];
        const sy = f.y - scrollY;
        if (sy < -0.15 || sy > 1.15) continue;

        const sway = Math.sin(time * 0.35 + i * 1.4) * 3.5;
        const x = w * 0.5 + f.lx * photoW + sway;
        const y = sy * h;
        if (x < -40 || x > w + 40) continue;

        const a = f.alpha * bridgeAlpha;

        ctx.save();
        ctx.translate(x, y);
        if (f.kind === "lilypad") {
          ctx.beginPath();
          ctx.ellipse(0, 1, f.rx * 1.24, f.ry * 1.26, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(104, 140, 122, ${a * 0.16})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          ctx.save();
          ctx.scale(1, f.ry / f.rx);
          ctx.beginPath();
          ctx.arc(0, 0, f.rx, f.angle + 0.26, f.angle + Math.PI * 2 - 0.26);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fillStyle = `rgba(40, 56, 32, ${a})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(74, 92, 58, ${a * 0.34})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
          ctx.restore();
        } else if (f.kind === "leaf") {
          ctx.rotate(f.angle + Math.sin(time * 0.3 + i) * 0.05);
          ctx.beginPath();
          ctx.moveTo(-f.size, 0);
          ctx.quadraticCurveTo(0, -f.size * 0.56, f.size, 0);
          ctx.quadraticCurveTo(0, f.size * 0.56, -f.size, 0);
          ctx.closePath();
          ctx.fillStyle = `rgba(46, 64, 36, ${a})`;
          ctx.fill();
        } else {
          ctx.rotate(f.angle + Math.sin(time * 0.35 + i) * 0.08);
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size, f.size * 0.62, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(154, 134, 108, ${a})`;
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Removable soft undulating water-ripple glints bridging reflecting_picture.jpg into the river
    _drawTransitionWaveRipples(ctx, w, h, photoW, time, scrollY, bridgeAlpha) {
      ctx.save();
      ctx.lineCap = "round";

      for (let i = 0; i < this.waveRipples.length; i++) {
        const r = this.waveRipples[i];
        const drift = this.reducedMotion ? 0 : (time * r.speed) % 0.76;
        const worldY = 0.60 + ((r.y - 0.60 + drift) % 0.76);
        const sy = (worldY - scrollY) * h;
        if (sy < -30 || sy > h + 30) continue;

        const envY =
          smoothstep(0.60, 0.74, worldY) * (1 - smoothstep(1.22, 1.36, worldY));
        const shimmer = 0.62 + 0.38 * Math.sin(time * 1.15 + r.phase);
        const alpha = envY * shimmer * bridgeAlpha * 0.24;
        if (alpha <= 0.008) continue;

        const cx =
          w * 0.5 +
          r.lx * photoW +
          Math.sin(time * 0.55 + r.phase) * 8;
        const halfSpan = r.wFrac * photoW * 0.5;
        const waveH = 2.6 + Math.sin(time * 0.9 + r.phase) * 1.4;

        // Soft highlight ripple crest
        const grad = ctx.createLinearGradient(cx - halfSpan, sy, cx + halfSpan, sy);
        grad.addColorStop(0, "rgba(130, 186, 182, 0)");
        grad.addColorStop(0.5, `rgba(148, 200, 196, ${alpha.toFixed(4)})`);
        grad.addColorStop(1, "rgba(130, 186, 182, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - halfSpan, sy);
        ctx.quadraticCurveTo(cx - halfSpan * 0.3, sy - waveH, cx, sy);
        ctx.quadraticCurveTo(cx + halfSpan * 0.3, sy + waveH, cx + halfSpan, sy);
        ctx.stroke();

        // Subtle paired trough shadow just beneath the wave glint for watery depth
        ctx.strokeStyle = `rgba(6, 16, 18, ${(alpha * 0.55).toFixed(4)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - halfSpan * 0.82, sy + 3.2);
        ctx.quadraticCurveTo(cx, sy + 3.2 + waveH * 0.7, cx + halfSpan * 0.82, sy + 3.2);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Gentle golden-hour glow flash buffering the 2D sunset estuary into live beach video
    _drawShoreLightFlash(ctx, w, h, p) {
      // Smooth bell curve peaking right at the 2D-to-video crossfade midpoint (p ~ 0.86)
      const rise = smoothstep(0.79, 0.86, p);
      const fall = 1 - smoothstep(0.86, 0.945, p);
      const intensity = rise * fall;
      if (intensity <= 0.004) return;

      // Toned-down warm golden wash (gentle atmospheric buffer, never blinding)
      const washAlpha = intensity * 0.34;
      ctx.fillStyle = `rgba(242, 224, 192, ${washAlpha.toFixed(4)})`;
      ctx.fillRect(0, 0, w, h);

      // Soft sunset bloom radiating gently from the golden horizon
      const cx = w * 0.62;
      const cy = h * 0.48;
      const maxR = Math.hypot(w, h) * (0.45 + intensity * 0.45);
      const bloom = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR);
      bloom.addColorStop(0.0, `rgba(252, 240, 214, ${(intensity * 0.50).toFixed(4)})`);
      bloom.addColorStop(0.38, `rgba(236, 208, 162, ${(intensity * 0.32).toFixed(4)})`);
      bloom.addColorStop(0.74, `rgba(210, 174, 122, ${(intensity * 0.14).toFixed(4)})`);
      bloom.addColorStop(1.0, "rgba(200, 164, 114, 0)");
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /* =========================================================================
     5. OceanStageController — Extended Vertical Descent -> Smooth 90° Bend ->
                               Lengthened Horizontal Pan into Bali Sunset Sea
     ========================================================================= */
  class OceanStageController {
    constructor(config, onProgress) {
      this.config = config;
      this.onProgress = onProgress;
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.stageEl = document.getElementById("ocean-stage");
      this.heroCanvas = document.getElementById("hero-canvas");
      this.ayungStage = document.getElementById("ayung-horizontal");
      this.oceanCanvas = document.getElementById("ocean-canvas");
      this.videoEl = document.getElementById("beach-video");
      this.scrimEl = document.getElementById("video-scrim");
      this.diveTrack = document.getElementById("dive-track");
      this.detailsEl = document.getElementById("details");

      this.hero = new HeroReflectionRenderer(this.heroCanvas, config.hero || {});
      this.ayungScene = new AyungMultiplaneScene(
        this.ayungStage,
        config.ayungRiver || {},
        this.reducedMotion
      );
      this.beachVideo = new TerminalBeachVideoLayer(
        this.videoEl,
        this.scrimEl,
        config.beachVideo || {},
        config.audio || {},
        this.reducedMotion
      );
      this.bridgeOverlay = new PondBridgeOverlayRenderer(
        this.oceanCanvas,
        config.ayungRiver || {},
        this.reducedMotion
      );

      this.targetProgress = 0;
      this.smoothProgress = 0;
      this.detailsPresence = 0;
      this.previewProgress = null;

      try {
        const params = new URLSearchParams(window.location.search);
        if (params.has("p")) {
          const val = parseFloat(params.get("p"));
          if (!Number.isNaN(val)) {
            this.previewProgress = clamp(val, 0, 1);
          }
        }
      } catch (_e) {}

      this.lastWidth = 0;
      this.lastHeight = 0;
      this.lastFrameTime = performance.now();
      this.elapsed = 0;
      this.isVisible = true;

      this._bindEvents();
      this._handleResize(true);
      this._measureScroll(true);
      this._tick(this.lastFrameTime);
    }

    _bindEvents() {
      window.addEventListener("scroll", () => this._measureScroll(false), { passive: true });
      window.addEventListener("resize", () => this._handleResize(false), { passive: true });
      window.addEventListener("orientationchange", () => {
        setTimeout(() => this._handleResize(true), 140);
      });

      const onPointer = (e) => {
        if (this.smoothProgress > 0.22 || this.reducedMotion) return;
        const x = e.clientX / Math.max(1, window.innerWidth);
        const y = e.clientY / Math.max(1, window.innerHeight);
        this.hero.setPointer(x, y);
      };
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("pointerdown", onPointer, { passive: true });

      document.addEventListener("visibilitychange", () => {
        this.isVisible = !document.hidden;
        if (this.isVisible) {
          this.lastFrameTime = performance.now();
        }
      });
    }

    _handleResize(force) {
      const w = window.innerWidth;
      const h = window.innerHeight;

      const heightJump = Math.abs(h - this.lastHeight);
      if (!force && w === this.lastWidth && heightJump < 110) {
        return;
      }

      this.lastWidth = w;
      this.lastHeight = h;

      const isMobile = w < 768;
      const heroDpr = Math.min(window.devicePixelRatio || 1, 2);
      const fxDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

      this.hero.resize(w, h, heroDpr);
      this.ayungScene.resize(w, h, fxDpr);
      this.bridgeOverlay.resize(w, h, fxDpr);
      this.beachVideo.updateFraming(w, h);
      this._measureScroll(false);
    }

    _measureScroll(immediate) {
      if (this.previewProgress !== null) {
        this.targetProgress = this.previewProgress;
        this.smoothProgress = this.previewProgress;
        this.detailsPresence = this.previewProgress >= 0.96 ? 1 : 0;
        return;
      }

      const y = window.scrollY || window.pageYOffset || 0;
      const vh = Math.max(1, window.innerHeight);
      const trackHeight = this.diveTrack ? this.diveTrack.offsetHeight : vh * 7.8;
      const maxDiveScroll = Math.max(1, trackHeight - vh * 0.15);

      this.targetProgress = clamp(y / maxDiveScroll, 0, 1);

      if (this.detailsEl) {
        const rect = this.detailsEl.getBoundingClientRect();
        this.detailsPresence = clamp(1 - rect.top / vh, 0, 1);
      }

      if (immediate) {
        this.smoothProgress = this.targetProgress;
      }
    }

    _tick(now) {
      requestAnimationFrame((t) => this._tick(t));
      if (!this.isVisible) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (!this.reducedMotion) {
        this.elapsed += dt;
      }

      const smoothing = this.reducedMotion ? 1 : 1 - Math.exp(-15.0 * dt);
      this.smoothProgress += (this.targetProgress - this.smoothProgress) * smoothing;

      if (Math.abs(this.targetProgress - this.smoothProgress) < 0.0002) {
        this.smoothProgress = this.targetProgress;
      }

      const p = this.smoothProgress;
      const vh = Math.max(1, this.lastHeight);

      // -------------------------------------------------------------------
      // Extended Locked 1:1 Vertical Descent (p: 0.00 -> 0.29):
      // - verticalAttachOffset = 0.66 vh, plus 0.36 vh inside the tall
      //   Ayung headwater world = 1.02 vh total continuous vertical travel!
      // - reflecting_picture.jpg scrolls 100% straight UP off the top
      //   (heroScrollX = 0 always!) by p = 0.22 — completely gone BEFORE
      //   horizontal pan begins at p = 0.23!
      // -------------------------------------------------------------------
      // Generous vertical overlap (0.58 vh) so the entire feathered bottom 41% of the
      // reflection photo sits cleanly over the 2D river water with zero seam or brightness jump!
      const attachOffset = 0.58;
      const extraVert = this.ayungScene.vertTravel / this.ayungScene.worldViewH; // 0.36
      const totalVert = attachOffset + extraVert; // 0.94

      const vRaw = clamp(p / 0.29, 0, 1);
      const vEased =
        vRaw < 0.76
          ? vRaw
          : 0.76 + 0.24 * smoothstep(0.76, 1.0, vRaw);
      const vertDist = vEased * totalVert;

      let ayungVerticalOffsetPx = 0;
      let camYWorld = 0;
      if (vertDist <= attachOffset) {
        ayungVerticalOffsetPx = (attachOffset - vertDist) * vh;
        camYWorld = 0;
      } else {
        ayungVerticalOffsetPx = 0;
        camYWorld = (vertDist - attachOffset) * this.ayungScene.worldViewH;
      }

      // Photo scrolls purely vertically in 1:1 lockstep and finishes clearing before the bend!
      const heroScrollY = vertDist;
      const heroOpacity = 1 - smoothstep(0.18, 0.23, p);
      this.hero.render(this.elapsed, heroScrollY, 0, heroOpacity, dt);

      // Lengthened horizontal pan across the dark gorge -> opening Bali sunset estuary!
      const ayungPan = smoothstep(0.23, 0.85, p);
      const ayungExitAlpha = 1 - smoothstep(0.81, 0.91, p);
      this.ayungScene.render(
        this.elapsed,
        ayungVerticalOffsetPx,
        camYWorld,
        ayungPan,
        ayungExitAlpha,
        dt
      );

      this.bridgeOverlay.render(this.elapsed, p, heroScrollY);
      this.beachVideo.update(p, this.detailsPresence);

      if (this.onProgress) {
        this.onProgress(p, heroScrollY);
      }
    }
  }

  window.OceanStageController = OceanStageController;
})();
