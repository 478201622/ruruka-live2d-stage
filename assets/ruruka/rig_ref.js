(async function () {
  const params = new URLSearchParams(window.location.search);
  const EXPORT_MODE = params.get("export") === "1";
  if (EXPORT_MODE) {
    document.documentElement.classList.add("export-mode");
    document.body.classList.add("export-mode");
  }

  const canvas = document.getElementById("gl-canvas");
  const cfg = await (await fetch("rig_config.json")).json();
  const W = cfg.width;
  const H = cfg.height;
  canvas.width = W;
  canvas.height = H;

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    throw new Error("WebGL2 is not supported in this browser.");
  }

  // ---- Shaders ----
  const texVS = `#version 300 es
    in vec2 aPos;
    in vec2 aUv;
    uniform vec2 uRes;
    out vec2 vUv;
    void main() {
      vec2 clip = (aPos / uRes) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aUv;
    }
  `;
  const texFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform float uOpacity;
    uniform sampler2D uClosed;
    uniform vec2 uSize;
    uniform vec2 uEyes;
    uniform float uBlink;
    out vec4 outColor;
    void main() {
      vec2 p = vUv * uSize;
      vec4 c = texture(uTex, vUv);
      if (uBlink > 0.0 && p.y > 149.0 && p.y < 199.0) {
        float x = p.x - (p.x < 382.0 ? uEyes.x : uEyes.y);
        float side = p.x < 382.0 ? 1.0 : -1.0;
        float k = clamp(uBlink + side * 0.23 * uBlink * (1.0-uBlink), 0.0, 1.0);
        float span = 1.0 - smoothstep(15.0,21.0,abs(x));
        // Inverse mapping closes the aperture before laying down the final
        // curved lash. The top lid travels much farther than the lower lid.
        float fold = 185.6 - 0.012*x*x;
        float scale = 1.0 - 0.89 * smoothstep(0.0,1.0,k);
        float src = fold + (p.y-fold)/scale;
        float weight = span * smoothstep(162.0,168.0,p.y)
                     * (1.0-smoothstep(191.0,197.5,p.y));
        // Integrate over a screen pixel as the iris narrows. One point
        // sample here would turn catchlights into isolated dots.
        vec4 eye = vec4(0.0);
        for (int j = 0; j < 5; j++) {
          float line = src + (float(j)-2.0)*0.2*(1.0/scale-1.0);
          eye += texture(uTex, vec2(vUv.x, clamp(line,163.5,192.0)/uSize.y)) * 0.2;
        }
        vec4 shut = texture(uClosed, vUv);
        float lid = max(smoothstep(0.60,0.84,k),
                        (1.0-smoothstep(162.0,165.0,src))*smoothstep(0.0,0.22,k));
        // The blink mask has cutouts for the crystal and bangs. Fill
        // those with the current face before interpolating in linear alpha.
        vec4 closedFace = shut + c*(1.0-shut.a);
        vec4 covered = mix(eye, closedFace, lid);
        // Preserve each expression's brow and do not move any mouth pixels.
        c = mix(c, covered, weight * shut.a);
        float closure = smoothstep(0.68,0.86,k) * smoothstep(162.0,168.0,p.y)
                      * (1.0-smoothstep(191.0,197.0,p.y)) * shut.a;
        c = mix(c, closedFace, closure);
      }
      outColor = c * uOpacity;
    }
  `;
  const wireVS = `#version 300 es
    in vec2 aPos;
    uniform vec2 uRes;
    void main() {
      vec2 clip = (aPos / uRes) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    }
  `;
  const wireFS = `#version 300 es
    precision highp float;
    uniform vec4 uColor;
    out vec4 outColor;
    void main() { outColor = uColor; }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function makeProgram(vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  const texProg = makeProgram(texVS, texFS);
  const wireProg = makeProgram(wireVS, wireFS);

  // ---- Mesh Grid Setup ----
  const cols = cfg.gridCols || 32;
  const rows = cfg.gridRows || 32;
  const vCount = (cols + 1) * (rows + 1);
  const basePos = new Float32Array(vCount * 2);
  const baseUv = new Float32Array(vCount * 2);
  const triIdx = [];
  const lineIdx = [];

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const i = r * (cols + 1) + c;
      const u = c / cols;
      const v = r / rows;
      basePos[i * 2] = u * W;
      basePos[i * 2 + 1] = v * H;
      baseUv[i * 2] = u;
      baseUv[i * 2 + 1] = v;
      if (r < rows && c < cols) {
        const i00 = i;
        const i10 = i + 1;
        const i01 = i + (cols + 1);
        const i11 = i01 + 1;
        triIdx.push(i00, i10, i01, i10, i11, i01);
        lineIdx.push(i00, i10, i00, i01, i10, i01);
      }
    }
  }

  const deformedPos = new Float32Array(basePos.length);
  const posBuf = gl.createBuffer();
  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, baseUv, gl.STATIC_DRAW);

  const triBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triIdx), gl.STATIC_DRAW);

  const wireBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lineIdx), gl.STATIC_DRAW);

  // ---- Load Textures ----
  async function loadTexture(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return tex;
  }

  const parts = [];
  for (const p of cfg.parts) {
    parts.push({ ...p, tex: await loadTexture(p.file), visible: true });
  }

  // ---- Rig State & Physics ----
  const state = {
    angleX: 0,      // -1..1
    angleY: 0,      // -1..1
    angleZ: 0,      // -1..1
    bodyX: 0,       // -1..1
    bodyZ: 0,       // -1..1
    breath: 0.5,    // 0..1
    eyeBlink: 0,    // 0..1
    hairBack: 0,    // -1..1
    hairFront: 0,   // -1..1
    ribbon: 0,      // -1..1
    ribbonBob: 0,
    hairTip: 0,
    flare: 0,
    follow: 0,
    blush: 0,       // 0..1
    happy: 0,       // 0..1
    pout: 0,        // 0..1
    shy: 0,         // 0..1
    smug: 0,        // 0..1
    thinking: 0,    // 0..1
    surprise: 0,    // 0..1
    angry: 0,       // 0..1
    zoom: 1.0,
    showMesh: false,
    mouseTrack: true,
    autoBlink: true,
  };

  const pivots = cfg.pivots;

  function rotPoint(x, y, pivot, angle) {
    const c = Math.cos(angle), sn = Math.sin(angle);
    const dx = x - pivot[0], dy = y - pivot[1];
    return [pivot[0] + dx*c - dy*sn, pivot[1] + dy*c + dx*sn];
  }

  const clamp = x => Math.max(-1, Math.min(1, x));
  function ease(a, b, x) {
    const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
    return t*t*(3-2*t);
  }

  function deformPart(kind, s) {
    const [cx, cy] = pivots.headCenter;
    const [ox, oy] = pivots.ornament;
    const roll = s.angleZ * 0.135;
    const breathing = s.breath - 0.5;
    const headLayer = kind === "head" || kind === "ornament" || kind === "front_locks";
    for (let i = 0; i < basePos.length; i += 2) {
      const bx = basePos[i], by = basePos[i+1];
      const side = bx < cx ? -1 : 1;
      const lateral = Math.abs(bx - cx);
      let x = bx, y = by;

      if (headLayer || (kind === "back_hair" && by < 290)) {
        // A flat central plateau keeps both eyes and the mouth registered.
        // Turn falls off across the temples, crown and neck in local space.
        const depth = 1 - ease(0.34, 1.12, Math.hypot((bx-cx)/106, (by-cy)/96));
        const pin = 1 - ease(194, 272, by);
        const yaw = s.angleX * (4.1 + 7.6*depth) * pin;
        const pitch = s.angleY * (6.3 + 4.3*depth) * pin;
        const [hx, hy] = rotPoint(bx + yaw, by + pitch, pivots.neck, roll);
        const carry = headLayer ? 1 : 1-ease(161, 290, by);
        x += (hx-bx)*carry;
        y += (hy-by)*carry;
      }
      if (kind === "back_hair") {
        const root = ease(pivots.backHairRootY, 380, by);
        const tail = ease(290, 820, by);
        // Extend the top of the veil just beneath each black ribbon tail.
        y -= 2.3 * (1-ease(150, 180, by)) * ease(36, 61, lateral);
        const outer = ease(72, 247, lateral);
        // Two delayed displacement fields travel from shoulder to veil hem.
        const wave = s.hairBack * (1-tail) + s.hairTip * tail;
        const ripple = Math.sin((by-180)*0.012 + side*0.52);
        const sweep = (7 + 7*outer + 7*tail)*wave + 3.8*ripple*(s.hairBack-s.hairTip);
        const spread = s.flare * (4 + 7*outer) * (1-0.54*tail);
        // Hold the edge hidden under the cuff and release on either side.
        const cuff = ease(470, 550, bx)*(1-ease(27, 92, Math.abs(by-333)));
        x += root * (sweep + side*spread)*(1-0.9*cuff);
        y += root * (side*wave*(1.3+3*outer) - s.flare*(2+3.6*outer)
                     + 1.7*ripple*s.hairTip);
      } else if (kind === "front_locks") {
        const root = side < 0 ? pivots.lockLeftRoot : pivots.lockRightRoot;
        const length = ease(root[1], 286, by);
        const wisp = ease(75, 130, lateral);
        const curl = length*(0.55 + 0.45*length);
        x += s.hairFront*(5.1*curl + 3.8*wisp) + side*s.flare*2.2*length;
        y += side*s.hairFront*(1.65*length + 3.9*wisp) - 1.7*curl*s.ribbonBob;
      } else if (kind === "ornament") {
        // Anchor each bow at its inside seam, and bend the ahoge at its base.
        const length = ease(0, 64, oy-by);
        const tuft = length * (1-ease(31, 54, Math.abs(bx-ox)));
        const ear = ease(37, 88, Math.abs(bx-ox)) * (1-ease(91, 124, by));
        x += (4.4 + 9.5*length)*tuft*s.ribbon + ear*(4.8*s.ribbon + side*1.9*s.ribbonBob);
        y += tuft*(4.6*s.ribbonBob + 2.5*s.ribbon*s.ribbon)
             + ear*(side*3.7*s.ribbon + 4.6*s.ribbonBob);
      }

      // A shared rigid transform through both grips and the entire staff.
      // Attenuate only below its pommel, so the feet stay planted.
      const upper = 1 - ease(702, 917, by);
      [x, y] = rotPoint(x, y, pivots.grip, 0.012*s.follow*upper);
      [x, y] = rotPoint(x, y, pivots.waist, 0.026*s.bodyZ*upper);
      x += s.bodyX * 9.2*upper;
      y -= breathing * 7.4*upper;
      // Pin the top edge when zooming in to inspect the face.
      const focusY = s.zoom > 1 ? 10 : H/2;
      deformedPos[i] = W/2 + (x-W/2)*s.zoom;
      deformedPos[i+1] = focusY + (y-focusY)*s.zoom;
    }
  }

  function drawScene(s) {
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(texProg);
    const blink = parts.find(p => p.kind === "face_blink");
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, blink.tex);
    gl.uniform1i(gl.getUniformLocation(texProg, "uClosed"), 1);
    gl.uniform2f(gl.getUniformLocation(texProg, "uSize"), W, H);
    gl.uniform2f(gl.getUniformLocation(texProg, "uEyes"), pivots.eyeLeft[0], pivots.eyeRight[0]);
    let previous = null;
    for (const part of parts) {
      if (!part.visible || part === blink) continue;
      const face = part.kind.startsWith("face_");
      const opacity = face ? s[part.kind.slice(5)] : part.kind === "blush" ? s.blush : 1;
      if (opacity <= 0.005) continue;
      const geometry = face || part.kind === "blush" ? "head" : part.kind;
      // Identical vertices on each face pass, including fractional poses.
      if (geometry !== previous) {
        deformPart(geometry, s);
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, deformedPos, gl.DYNAMIC_DRAW);
        previous = geometry;
      }
      gl.useProgram(texProg);
      const blinkWeight = blink.visible && (face || part.kind === "head") ? s.eyeBlink : 0;
      gl.uniform1f(gl.getUniformLocation(texProg, "uBlink"), blinkWeight);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      const posLoc = gl.getAttribLocation(texProg, "aPos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      const uvLoc = gl.getAttribLocation(texProg, "aUv");
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(gl.getUniformLocation(texProg, "uRes"), W, H);
      gl.uniform1f(gl.getUniformLocation(texProg, "uOpacity"), opacity);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, part.tex);
      gl.uniform1i(gl.getUniformLocation(texProg, "uTex"), 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
      gl.drawElements(gl.TRIANGLES, triIdx.length, gl.UNSIGNED_SHORT, 0);

      if (s.showMesh && (part.kind === "head" || part.kind === "torso" || part.kind === "back_hair" || part.kind === "front_locks")) {
        gl.useProgram(wireProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        const wPosLoc = gl.getAttribLocation(wireProg, "aPos");
        gl.enableVertexAttribArray(wPosLoc);
        gl.vertexAttribPointer(wPosLoc, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(gl.getUniformLocation(wireProg, "uRes"), W, H);
        gl.uniform4f(gl.getUniformLocation(wireProg, "uColor"), 0.88, 0.58, 0.36, 0.28);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
        gl.drawElements(gl.LINES, lineIdx.length, gl.UNSIGNED_SHORT, 0);
      }
    }
  }

  // Deterministic API for Playwright offline frame baking
  window.renderFrame = function (overrideState) {
    if (EXPORT_MODE) {
      drawScene({ ...state, ...overrideState });
    } else {
      Object.assign(state, overrideState);
      drawScene(state);
    }
    return true;
  };

  if (EXPORT_MODE) {
    drawScene(state);
    window.__rigReady = true;
    return;
  }

  // ---- Interactive Mode Physics & UI ----
  const target = {
    expr: "neutral",
    motion: "idle",
    dragX: 0,
    dragY: 0,
    dragging: false,
    manual: false,
  };

  const spring = {
    hairBack: 0, hairBackV: 0,
    hairFront: 0, hairFrontV: 0,
    ribbon: 0, ribbonV: 0,
    prevAngleX: 0, prevAngleZ: 0, prevAngleY: 0,
    hairTip: 0, hairTipV: 0, ribbonBob: 0, ribbonBobV: 0,
    follow: 0, followV: 0,
  };

  const EXPR_KEYS = ["happy", "pout", "shy", "smug", "thinking", "surprise", "angry"];
  const EXPR_TARGETS = {
    neutral:  { happy: 0, pout: 0, shy: 0, smug: 0, thinking: 0, surprise: 0, angry: 0, blush: 0.05, forceClose: false },
    happy:    { happy: 1, pout: 0, shy: 0, smug: 0, thinking: 0, surprise: 0, angry: 0, blush: 0.30, forceClose: false },
    pout:     { happy: 0, pout: 1, shy: 0, smug: 0, thinking: 0, surprise: 0, angry: 0, blush: 0.40, forceClose: false },
    shy:      { happy: 0, pout: 0, shy: 1, smug: 0, thinking: 0, surprise: 0, angry: 0, blush: 0.55, forceClose: false },
    smug:     { happy: 0, pout: 0, shy: 0, smug: 1, thinking: 0, surprise: 0, angry: 0, blush: 0.14, forceClose: false },
    thinking: { happy: 0, pout: 0, shy: 0, smug: 0, thinking: 1, surprise: 0, angry: 0, blush: 0.05, forceClose: false },
    surprise: { happy: 0, pout: 0, shy: 0, smug: 0, thinking: 0, surprise: 1, angry: 0, blush: 0.20, forceClose: false },
    angry:    { happy: 0, pout: 0, shy: 0, smug: 0, thinking: 0, surprise: 0, angry: 1, blush: 0.26, forceClose: false },
    rest:     { happy: 0.15, pout: 0, shy: 0, smug: 0, thinking: 0, surprise: 0, angry: 0, blush: 0.15, forceClose: true },
  };

  // Build Sliders
  const SLIDER_DEFS = [
    { key: "angleX", label: "头左右 (Angle X)", min: -1, max: 1, step: 0.02 },
    { key: "angleY", label: "头上下 (Angle Y)", min: -1, max: 1, step: 0.02 },
    { key: "angleZ", label: "头倾斜 (Angle Z)", min: -1, max: 1, step: 0.02 },
    { key: "eyeBlink", label: "眨眼闭目 (Blink)", min: 0, max: 1, step: 0.02 },
    { key: "blush", label: "脸颊红晕 (Blush)", min: 0, max: 1, step: 0.02 },
    { key: "bodyX", label: "重心左右 (Body X)", min: -1, max: 1, step: 0.02 },
    { key: "bodyZ", label: "身体倾斜 (Body Z)", min: -1, max: 1, step: 0.02 },
    { key: "breath", label: "呼吸起伏 (Breath)", min: 0, max: 1, step: 0.02 },
    { key: "hairBack", label: "后发物理 (Back Hair)", min: -1, max: 1, step: 0.02 },
    { key: "hairFront", label: "前发束 (Front Hair)", min: -1, max: 1, step: 0.02 },
    { key: "ribbon", label: "发饰丝带 (Ribbon)", min: -1, max: 1, step: 0.02 },
  ];

  const sliderEls = {};
  const sliderContainer = document.getElementById("sliders-box");
  for (const def of SLIDER_DEFS) {
    const row = document.createElement("div");
    row.className = "slider-row";
    row.innerHTML = `
      <div class="slider-head"><span>${def.label}</span><span class="slider-val" id="val-${def.key}">0.00</span></div>
      <input type="range" id="sld-${def.key}" min="${def.min}" max="${def.max}" step="${def.step}" value="${state[def.key]}">
    `;
    sliderContainer.appendChild(row);
    const inp = row.querySelector("input");
    const valEl = row.querySelector(".slider-val");
    inp.addEventListener("input", () => {
      target.manual = true;
      state[def.key] = parseFloat(inp.value);
      valEl.textContent = state[def.key].toFixed(2);
    });
    sliderEls[def.key] = { inp, valEl };
  }

  // Layer visibility toggles
  const layersBox = document.getElementById("layers-box");
  for (const part of parts) {
    const lbl = document.createElement("label");
    lbl.className = "layer-item";
    lbl.innerHTML = `<input type="checkbox" checked> <span>${part.label}</span>`;
    lbl.querySelector("input").addEventListener("change", (e) => {
      part.visible = e.target.checked;
    });
    layersBox.appendChild(lbl);
  }

  // Expression & Motion buttons
  document.querySelectorAll("[data-expr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-expr]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      target.expr = btn.dataset.expr;
      target.manual = false;
    });
  });

  document.querySelectorAll("[data-motion]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-motion]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      target.motion = btn.dataset.motion;
      target.manual = false;
    });
  });

  // Topbar toggles
  const btnTrack = document.getElementById("btn-track");
  const btnBlink = document.getElementById("btn-blink");
  const btnMesh = document.getElementById("btn-mesh");
  const btnBg = document.getElementById("btn-bg");
  const btnReset = document.getElementById("btn-reset");
  const stage = document.getElementById("stage");
  const bgModes = ["", "bg-study", "bg-checker"];
  const bgNames = ["背景: 暗樱", "背景: 柔光", "背景: 透明棋盘"];
  let bgIdx = 0;

  btnTrack.addEventListener("click", () => {
    state.mouseTrack = !state.mouseTrack;
    btnTrack.classList.toggle("active", state.mouseTrack);
  });
  btnBlink.addEventListener("click", () => {
    state.autoBlink = !state.autoBlink;
    btnBlink.classList.toggle("active", state.autoBlink);
  });
  btnMesh.addEventListener("click", () => {
    state.showMesh = !state.showMesh;
    btnMesh.classList.toggle("active", state.showMesh);
  });
  btnBg.addEventListener("click", () => {
    stage.classList.remove("bg-study", "bg-checker");
    bgIdx = (bgIdx + 1) % bgModes.length;
    if (bgModes[bgIdx]) stage.classList.add(bgModes[bgIdx]);
    btnBg.textContent = bgNames[bgIdx];
  });
  btnReset.addEventListener("click", () => {
    target.expr = "neutral";
    target.motion = "idle";
    target.dragX = 0;
    target.dragY = 0;
    target.manual = false;
    state.zoom = 1.0;
    document.querySelectorAll("[data-expr]").forEach((b) => b.classList.toggle("active", b.dataset.expr === "neutral"));
    document.querySelectorAll("[data-motion]").forEach((b) => b.classList.toggle("active", b.dataset.motion === "idle"));
  });

  // Mouse drag & wheel zoom
  canvas.addEventListener("pointerdown", (e) => {
    if (!state.mouseTrack) return;
    target.dragging = true;
    target.manual = false;
    updatePointer(e);
  });
  window.addEventListener("pointermove", (e) => {
    if (target.dragging && state.mouseTrack) updatePointer(e);
  });
  window.addEventListener("pointerup", () => { target.dragging = false; });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.65, Math.min(1.6, state.zoom - e.deltaY * 0.0008));
  }, { passive: false });

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    target.dragX = Math.max(-1, Math.min(1, nx));
    target.dragY = Math.max(-1, Math.min(1, ny));
  }

  // Main Animation Loop
  let lastTs = performance.now();
  let fpsCount = 0;
  let fpsTimer = lastTs;
  let nextBlinkTs = lastTs + 2600;
  const fpsBadge = document.getElementById("fps-badge");

  function stepSpring(val, vel, targetVal, stiffness, damping, dt) {
    const force = (targetVal - val) * stiffness - vel * damping;
    const nVel = vel + force * dt;
    return [val + nVel * dt, nVel];
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const t = now / 1000;

    if (!target.manual) {
      // Smooth expression targets
      const ex = EXPR_TARGETS[target.expr] || EXPR_TARGETS.neutral;
      for (const ek of EXPR_KEYS) {
        state[ek] += ((ex[ek] || 0) - state[ek]) * Math.min(1, dt * 8);
      }
      state.blush += (ex.blush - state.blush) * Math.min(1, dt * 6);

      // Motion curve
      let mAX = Math.sin(t * 0.9) * 0.18;
      let mAY = Math.sin(t * 0.65 + 0.8) * 0.14;
      let mAZ = Math.sin(t * 0.75 + 0.4) * 0.18;
      let mBX = Math.sin(t * 0.75) * 0.16;
      let mBZ = Math.sin(t * 0.75 + 0.3) * 0.15;
      let breeze = Math.sin(t * 1.55) * 0.25 + Math.sin(t * 2.4) * 0.1;

      if (target.motion === "nod") {
        mAY += Math.sin(t * 3.6) * 0.48;
      } else if (target.motion === "tilt") {
        mAZ += 0.55 + Math.sin(t * 1.3) * 0.15;
        mAX += 0.25;
      } else if (target.motion === "breeze") {
        breeze = Math.sin(t * 2.1) * 0.68 + Math.sin(t * 3.4) * 0.22;
      }

      const tx = target.dragging ? target.dragX * 0.9 : mAX;
      const ty = target.dragging ? target.dragY * 0.8 : mAY;
      const tz = target.dragging ? target.dragX * 0.45 : mAZ;

      state.angleX += (tx - state.angleX) * Math.min(1, dt * 6);
      state.angleY += (ty - state.angleY) * Math.min(1, dt * 6);
      state.angleZ += (tz - state.angleZ) * Math.min(1, dt * 5);
      state.bodyX += ((target.dragging ? target.dragX * 0.5 : mBX) - state.bodyX) * Math.min(1, dt * 4);
      state.bodyZ += ((target.dragging ? target.dragX * 0.4 : mBZ) - state.bodyZ) * Math.min(1, dt * 4);
      state.breath = 0.5 + 0.45 * Math.sin(t * 1.9);

      // Natural auto-blink
      if (target.expr === "happy" || (!state.autoBlink && !ex.forceClose)) {
        state.eyeBlink = 0;
      } else if (ex.forceClose) {
        state.eyeBlink += (1.0 - state.eyeBlink) * Math.min(1, dt * 10);
      } else if (state.autoBlink) {
        if (now > nextBlinkTs) {
          const p = (now - nextBlinkTs) / 248;
          if (p >= 1) {
            state.eyeBlink = 0;
            nextBlinkTs = now + 2400 + Math.random() * 2400;
          } else {
            state.eyeBlink = ease(0, 0.31, p) * (1-ease(0.39, 1, p));
          }
        } else {
          state.eyeBlink += (0 - state.eyeBlink) * Math.min(1, dt * 14);
        }
      }

      // Second-order spring hair & ribbon physics driven by head motion + breeze
      const impulse = ((state.angleX - spring.prevAngleX) + (state.angleZ - spring.prevAngleZ)) * 18.0;
      const nod = (state.angleY - spring.prevAngleY) * 21;
      spring.prevAngleY = state.angleY;
      spring.prevAngleX = state.angleX;
      spring.prevAngleZ = state.angleZ;
      spring.hairBackV -= impulse * 0.9;
      spring.hairFrontV -= impulse * 1.1;
      spring.ribbonV -= impulse * 1.3;

      [spring.hairBack, spring.hairBackV] = stepSpring(spring.hairBack, spring.hairBackV, breeze - state.angleZ * 0.35, 38, 5.2, dt);
      [spring.hairFront, spring.hairFrontV] = stepSpring(spring.hairFront, spring.hairFrontV, breeze * 0.9 - state.angleZ * 0.45, 52, 6.0, dt);
      [spring.ribbon, spring.ribbonV] = stepSpring(spring.ribbon, spring.ribbonV, breeze * 1.15 - state.angleZ * 0.65, 65, 6.2, dt);

      spring.ribbonBobV -= nod;
      [spring.hairTip, spring.hairTipV] = stepSpring(spring.hairTip, spring.hairTipV, spring.hairBack, 32, 7.8, dt);
      [spring.ribbonBob, spring.ribbonBobV] = stepSpring(spring.ribbonBob, spring.ribbonBobV,
        0.23*Math.sin(t*3.8-0.9) - 0.2*state.angleY, 112, 8.6, dt);
      [spring.follow, spring.followV] = stepSpring(spring.follow, spring.followV,
        0.7*state.bodyZ - 0.4*state.angleY + 0.23*Math.sin(t*1.9-0.8), 45, 9.2, dt);
      state.hairTip = clamp(spring.hairTip);
      state.ribbonBob = clamp(spring.ribbonBob);
      state.follow = clamp(spring.follow);
      state.flare = Math.min(0.65, 0.17*Math.abs(spring.hairBackV) + 0.22*state.angry);
      state.hairBack = Math.max(-1, Math.min(1, spring.hairBack));
      state.hairFront = Math.max(-1, Math.min(1, spring.hairFront));
      state.ribbon = Math.max(-1, Math.min(1, spring.ribbon));
    }


    // Sync slider UI
    for (const def of SLIDER_DEFS) {
      const ui = sliderEls[def.key];
      ui.inp.value = state[def.key];
      ui.valEl.textContent = state[def.key].toFixed(2);
    }

    drawScene(state);

    fpsCount++;
    if (now - fpsTimer >= 500) {
      const fps = Math.round((fpsCount * 1000) / (now - fpsTimer));
      fpsBadge.textContent = `${fps} FPS`;
      fpsCount = 0;
      fpsTimer = now;
    }

    requestAnimationFrame(tick);
  }

  window.__rigReady = true;
  requestAnimationFrame(tick);
})();
