/**
 * Pati Mafyası — Interactive 3D WebGL (Three.js) Tabletop & Physics-Driven FPS Renderer
 * Features:
 *  - Dual Camera Modes: Immersive First-Person Mode (FPS) + Classic 3D Tabletop Orbit Mode
 *  - Sculpted First-Person Mafia Cat Paws (fur textures, tailored pinstripe sleeve, white shirt cuff,
 *    gold cufflink, pink toe beans, articulated fingers & retractable claws) driven by 2-Bone Analytical IK
 *  - Hero 3D Mafia Revolver with rotating 6-chamber cylinder, articulated hammer & trigger, walnut grip,
 *    and 6-DOF Rigid-Body tabletop physics (multi-point felt & mahogany rim collision, bounce, friction, clatter)
 *  - Instant Physics-Driven Table-Grab & Draw Sequence:
 *      Gun rests physically on the emerald felt -> On draw, paw lunges onto grip, wraps fingers & claws,
 *      snatches revolver off the felt with authentic weight & torque, and immediately tracks/aims at target
 *  - Dynamic Recoil Impulse, Muzzle Flash, Gunsmoke Puffs, Ducking behind table rim, Rival Table-Draw
 *  - 3D Clickable Center Loot Objects + 3D Laser Sight Beams + Perspective-projected Nameplates
 */

(function () {
  const CAT_3D_COLORS = {
    don_tekir:      { fur: 0xe67e22, stripe: 0x9c4808, pad: 0xe58a90, accent: 0xc0392b, eye: 0x2ecc71, accessory: "fedora" },
    madam_siyam:    { fur: 0xf2e3cf, stripe: 0x5d4037, pad: 0x7d4c4c, accent: 0x8e44ad, eye: 0x5dade2, accessory: "pearls", mask: 0x5d4037, pawTip: 0x5d4037 },
    kara_pence:     { fur: 0x2b3642, stripe: 0x182028, pad: 0x6b4c56, accent: 0x2980b9, eye: 0xf1c40f, accessory: "shades" },
    pamuk_pasa:     { fur: 0xf4f6f7, stripe: 0xd5dbdb, pad: 0xf5a3b0, accent: 0xe74c3c, eye: 0x3498db, accessory: "tophat" },
    biyikli_sarman: { fur: 0xf1c40f, stripe: 0xc98a0b, pad: 0xe8929a, accent: 0x16a085, eye: 0x27ae60, accessory: "mustache" },
    duman_reis:     { fur: 0x85929e, stripe: 0x566573, pad: 0x8f6b74, accent: 0x1abc9c, eye: 0xf39c12, accessory: "beret" },
    cizgili_boncuk: { fur: 0xf5b041, stripe: 0xb9770e, pad: 0xeb989e, accent: 0xc0392b, eye: 0x16a085, accessory: "scarf" },
    gece_golgesi:   { fur: 0x1c2833, stripe: 0x0d1318, pad: 0x5c424c, accent: 0xf1c40f, eye: 0xaf7ac5, accessory: "monocle" },
  };

  const DRAW_PHASES = new Set([
    "HOLD_UP",
    "KID_AIM",
    "CUNNING_SWAP",
    "GODFATHER_PRIVILEGE",
    "COURAGE",
    "SMART_SWAP",
    "SHOOTOUT_REVEAL",
  ]);

  // Procedural Canvas Texture Generators (Deep Closed Casino Emerald Felt + Dark Noir Brick + Neon Signs)
  function createFeltTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");

    // Deep rich closed casino poker green (kapalı yeşil baize darkening toward the leather rail)
    const grad = ctx.createRadialGradient(512, 512, 35, 512, 512, 520);
    grad.addColorStop(0, "#0a3420");
    grad.addColorStop(0.45, "#062315");
    grad.addColorStop(0.82, "#03150c");
    grad.addColorStop(1, "#020a06");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle casino ornamental rings & diamond marks on the baize
    ctx.save();
    ctx.strokeStyle = "rgba(232, 185, 89, 0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(512, 512, 340, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(232, 185, 89, 0.12)";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(512, 512, 356, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(512, 512, 185, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Fine woven casino baize texture grain
    for (let i = 0; i < 32000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const a = Math.random() * 0.065;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(180,255,210,${a * 0.55})` : `rgba(0,0,0,${a * 1.6})`;
      ctx.fillRect(x, y, 2, 1.5);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createNoirBrickTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#0e0c12";
    ctx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 8;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 20 + Math.floor(Math.random() * 16);
        const redBias = 6 + Math.floor(Math.random() * 10);
        ctx.fillStyle = `rgb(${shade + redBias}, ${shade}, ${shade + 4})`;
        ctx.fillRect(col * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }

    // Dark smoky grime vignette
    const vg = ctx.createLinearGradient(0, 0, 0, 512);
    vg.addColorStop(0, "rgba(0,0,0,0.45)");
    vg.addColorStop(0.5, "rgba(0,0,0,0.08)");
    vg.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 512, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    return tex;
  }

  function createNeonSignTexture(THREE, title, subtitle, mainColor, glowColor) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");

    ctx.clearRect(0, 0, 512, 256);

    // Dark metal backing plate with soft neon spill
    ctx.fillStyle = "rgba(8, 9, 16, 0.86)";
    ctx.beginPath();
    ctx.roundRect(18, 22, 476, 212, 22);
    ctx.fill();

    // Glowing neon outer border tube
    ctx.save();
    ctx.strokeStyle = mainColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 28;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(30, 34, 452, 188, 16);
    ctx.stroke();

    // Bright white-hot inner core of border tube
    ctx.shadowBlur = 8;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    // Glowing main neon text
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 72px 'Barlow Condensed', 'Impact', sans-serif";
    ctx.fillStyle = mainColor;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 32;
    ctx.fillText(title, 256, subtitle ? 112 : 130);
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.86;
    ctx.fillText(title, 256, subtitle ? 112 : 130);

    if (subtitle) {
      ctx.globalAlpha = 1;
      ctx.font = "800 30px 'Outfit', sans-serif";
      ctx.fillStyle = mainColor;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 18;
      ctx.fillText(subtitle, 256, 174);
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  // Custom GLSL Shader: Cinematic Volumetric Overhead God-Ray & Drifting Cigar Smoke Cone
  function createVolumetricBeamShader(THREE) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0xffcf78) },
        uIntensity: { value: 0.24 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalDir = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;

        void main() {
          float fresnel = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
          float edgeSoft = pow(fresnel, 1.9);
          float verticalFade = smoothstep(0.0, 0.36, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
          float ray = 0.78 + 0.22 * sin(vUv.x * 37.699 + uTime * 0.14);
          float w1 = sin(vUv.x * 12.566 + uTime * 0.28 + vUv.y * 4.6) * 0.5 + 0.5;
          float w2 = cos(vUv.x * 18.850 - uTime * 0.22 - vUv.y * 6.2) * 0.5 + 0.5;
          float w3 = sin(vUv.y * 9.0 - uTime * 0.35 + vUv.x * 6.283) * 0.5 + 0.5;
          float smoke = 0.52 + 0.48 * (w1 * 0.45 + w2 * 0.35 + w3 * 0.20);
          vec3 tint = mix(vec3(1.0, 0.78, 0.46), uColor, vUv.y);
          float alpha = edgeSoft * verticalFade * smoke * ray * uIntensity;
          gl_FragColor = vec4(tint, alpha);
        }
      `,
    });
  }

  // Soft radial optical-bloom sprite texture (zero post-processing cost, gorgeous neon & candlelight halos!)
  function createSoftGlowTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
    g.addColorStop(0.22, "rgba(255, 255, 255, 0.55)");
    g.addColorStop(0.55, "rgba(255, 255, 255, 0.14)");
    g.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createBarFogShader(THREE, tintHex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(tintHex) },
        uOpacity: { value: 0.24 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.02;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv;
          float n1 = fbm(vec2(uv.x * 3.2 + uTime * 0.035, uv.y * 2.2 - uTime * 0.018));
          float n2 = fbm(vec2(uv.x * 5.5 - uTime * 0.028, uv.y * 3.0 + uTime * 0.022));
          float cloud = smoothstep(0.32, 0.85, n1 * 0.65 + n2 * 0.35);
          float edgeMask = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x)
                         * smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.72, uv.y);
          gl_FragColor = vec4(uColor, cloud * edgeMask * uOpacity);
        }
      `,
    });
  }

  function createFurTextures(THREE, baseHex, stripeHex, isSiamese = false) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const baseCol = new THREE.Color(baseHex);
    const stripeCol = new THREE.Color(stripeHex);

    ctx.fillStyle = `#${baseCol.getHexString()}`;
    ctx.fillRect(0, 0, 256, 256);

    // Soft velvety tonal shading & subtle tabby/Siamese markings
    if (isSiamese) {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, `#${baseCol.getHexString()}`);
      g.addColorStop(0.7, `#${baseCol.getHexString()}`);
      g.addColorStop(1, `#${stripeCol.getHexString()}`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    } else {
      ctx.fillStyle = `#${stripeCol.getHexString()}`;
      ctx.globalAlpha = 0.16;
      for (let y = 16; y < 256; y += 44) {
        ctx.beginPath();
        ctx.ellipse(128, y, 130, 9 + Math.sin(y) * 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Silky, fine, painterly plush fur strokes (soft & fluffy, never rough bark!)
    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const len = 7 + Math.random() * 12;
      const light = Math.random() > 0.45;
      ctx.strokeStyle = light ? "rgba(255,255,255,0.085)" : "rgba(0,0,0,0.075)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 1.6, y + len);
      ctx.stroke();
    }

    // Ultra-subtle velvety bump map (gives gentle plush sheen without harsh noise)
    const bc = document.createElement("canvas");
    bc.width = 256;
    bc.height = 256;
    const bctx = bc.getContext("2d");
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 114 + Math.floor(Math.random() * 30);
      bctx.strokeStyle = `rgb(${v},${v},${v})`;
      bctx.lineWidth = 1.0;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + (Math.random() - 0.5) * 1.4, y + 7 + Math.random() * 8);
      bctx.stroke();
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
  }

  function createPinstripeTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#171822";
    ctx.fillRect(0, 0, 256, 256);
    // Fine wool grain
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // Crisp mafia chalk pinstripes
    ctx.fillStyle = "rgba(215, 222, 235, 0.22)";
    for (let x = 8; x < 256; x += 22) {
      ctx.fillRect(x, 0, 1.8, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function createWalnutTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4d2814";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const y = (i / 90) * 256;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(26,11,4,0.45)" : "rgba(128,72,34,0.22)";
      ctx.lineWidth = 1.5 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
      ctx.stroke();
    }
    // Diamond checkering overlay in center
    ctx.strokeStyle = "rgba(18,8,3,0.32)";
    ctx.lineWidth = 1;
    for (let d = -256; d < 512; d += 12) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 256, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(d + 256, 0);
      ctx.lineTo(d, 256);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createBillTextures(THREE, value) {
    const palette =
      value >= 20000
        ? { bg: "#d9a72e", dark: "#7a5308", light: "#fff2bd", strap: "#fef5d4", ink: "#5e3c04", tag: "$20K" }
        : value >= 10000
        ? { bg: "#27a560", dark: "#115430", light: "#c8f7dc", strap: "#f9f6ea", ink: "#12522d", tag: "$10K" }
        : { bg: "#3b8bc4", dark: "#17466b", light: "#d0ecff", strap: "#f4f8fc", ink: "#154063", tag: "$5K" };

    // Top face: engraved Mafia banknote
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 148;
    const ctx = c.getContext("2d");

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 256, 148);

    // Subtle guilloché waves
    ctx.strokeStyle = palette.light;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.4;
    for (let y = 16; y < 136; y += 10) {
      ctx.beginPath();
      for (let x = 10; x <= 246; x += 8) {
        const wy = y + Math.sin(x * 0.08 + y * 0.1) * 4;
        if (x === 10) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Ornate double border
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 132);
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 228, 120);

    // Corner medallions
    const corners = [[28, 28], [228, 28], [28, 120], [228, 120]];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = palette.dark;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.light;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", cx, cy + 0.5);
    });

    // Center oval portrait medallion with cat paw emblem
    ctx.fillStyle = palette.dark;
    ctx.beginPath();
    ctx.ellipse(128, 74, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Cute mafia paw silhouette inside medallion
    ctx.fillStyle = palette.light;
    ctx.beginPath();
    ctx.ellipse(128, 82, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-12, 65], [-4, 59], [4, 59], [12, 65]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.ellipse(128 + dx, dy, 4.2, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Denomination stamps left & right (crisp high-contrast currency numerals)
    ctx.font = "900 26px 'Barlow Condensed', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = palette.dark;
    ctx.strokeText(palette.tag, 60, 75);
    ctx.strokeText(palette.tag, 196, 75);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(palette.tag, 60, 75);
    ctx.fillText(palette.tag, 196, 75);

    // Side edges: crisp stacked paper bill layers
    const sc = document.createElement("canvas");
    sc.width = 128;
    sc.height = 64;
    const sctx = sc.getContext("2d");
    sctx.fillStyle = palette.light;
    sctx.fillRect(0, 0, 128, 64);
    for (let y = 0; y < 64; y += 3) {
      sctx.fillStyle = y % 6 === 0 ? palette.dark : palette.bg;
      sctx.globalAlpha = y % 6 === 0 ? 0.36 : 0.22;
      sctx.fillRect(0, y, 128, 1.3);
    }
    sctx.globalAlpha = 1;

    // Paper currency band with HUGE crisp printed denomination right in the center of the banknote!
    const bc = document.createElement("canvas");
    bc.width = 256;
    bc.height = 256;
    const bctx = bc.getContext("2d");
    bctx.fillStyle = palette.strap;
    bctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = palette.bg;
    bctx.fillRect(0, 14, 256, 16);
    bctx.fillRect(0, 226, 256, 16);
    bctx.fillStyle = palette.dark;
    bctx.fillRect(0, 32, 256, 4);
    bctx.fillRect(0, 220, 256, 4);
    bctx.fillStyle = palette.ink;
    bctx.font = "900 84px 'Barlow Condensed', Impact, Georgia, serif";
    bctx.textAlign = "center";
    bctx.textBaseline = "middle";
    bctx.fillText(palette.tag, 128, 130);

    return {
      face: new THREE.CanvasTexture(c),
      edge: new THREE.CanvasTexture(sc),
      strap: new THREE.CanvasTexture(bc),
    };
  }

  function createPaintingArtTexture(THREE, variant = 0) {
    const c = document.createElement("canvas");
    c.width = 192;
    c.height = 240;
    const ctx = c.getContext("2d");
    const v = ((variant % 3) + 3) % 3;

    if (v === 0) {
      // "Mona Kedi" — Renaissance chiaroscuro portrait of a classy mafia cat
      const g = ctx.createLinearGradient(0, 0, 0, 240);
      g.addColorStop(0, "#3a291a");
      g.addColorStop(0.55, "#6b4c28");
      g.addColorStop(1, "#1c130d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 192, 240);

      // Soft misty golden hills behind
      ctx.fillStyle = "rgba(218, 175, 92, 0.25)";
      ctx.beginPath();
      ctx.arc(46, 125, 65, Math.PI, 0);
      ctx.arc(150, 130, 58, Math.PI, 0);
      ctx.fill();

      // Tuxedo shoulders
      ctx.fillStyle = "#14141d";
      ctx.beginPath();
      ctx.ellipse(96, 222, 72, 68, 0, Math.PI, 0);
      ctx.fill();

      // Warm golden cat face & ears
      ctx.fillStyle = "#d9924c";
      ctx.beginPath();
      ctx.arc(96, 118, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(60, 92); ctx.lineTo(56, 52); ctx.lineTo(86, 80); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(132, 92); ctx.lineTo(136, 52); ctx.lineTo(106, 80); ctx.fill();

      // Glowing emerald eyes & pearl necklace
      ctx.fillStyle = "#2ecc71";
      ctx.beginPath(); ctx.ellipse(81, 114, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(111, 114, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111";
      ctx.fillRect(80, 110, 2.5, 8);
      ctx.fillRect(110, 110, 2.5, 8);

      ctx.fillStyle = "#fef7e6";
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(96 + i * 11, 174 + Math.abs(i) * 3, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v === 1) {
      // "Yıldızlı Çatı" — Swirling starry night over speakeasy skyline
      const g = ctx.createLinearGradient(0, 0, 0, 240);
      g.addColorStop(0, "#0b1a3d");
      g.addColorStop(0.65, "#1b467a");
      g.addColorStop(1, "#10182b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 192, 240);

      // Swirling luminous brushstrokes
      ctx.strokeStyle = "rgba(126, 214, 255, 0.45)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(62 + i * 24, 78 + Math.sin(i) * 18, 22 + i * 5, 0.4, Math.PI * 1.6);
        ctx.stroke();
      }

      // Bright golden moon & stars
      ctx.fillStyle = "#ffd86b";
      ctx.beginPath();
      ctx.arc(146, 54, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f254f";
      ctx.beginPath();
      ctx.arc(154, 48, 18, 0, Math.PI * 2);
      ctx.fill();

      [[34, 44], [86, 36], [116, 98], [46, 112]].forEach(([sx, sy]) => {
        ctx.fillStyle = "#fff1a8";
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Dark city rooftops + sitting cat silhouette
      ctx.fillStyle = "#0c0f18";
      ctx.fillRect(0, 175, 192, 65);
      ctx.fillRect(20, 145, 50, 40);
      ctx.fillRect(128, 152, 48, 35);
      ctx.beginPath();
      ctx.arc(96, 165, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(82, 154); ctx.lineTo(80, 138); ctx.lineTo(92, 149); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(110, 154); ctx.lineTo(112, 138); ctx.lineTo(100, 149); ctx.fill();
    } else {
      // "Son Somon" — Rich crimson velvet still life with golden platter & salmon
      const g = ctx.createRadialGradient(96, 110, 15, 96, 120, 150);
      g.addColorStop(0, "#7a1c28");
      g.addColorStop(0.7, "#3a0c15");
      g.addColorStop(1, "#18050a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 192, 240);

      // Emerald table cloth
      ctx.fillStyle = "#16543d";
      ctx.fillRect(0, 158, 192, 82);

      // Ornate golden platter
      ctx.fillStyle = "#e8b959";
      ctx.beginPath();
      ctx.ellipse(96, 168, 66, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gleaming salmon centerpiece
      ctx.fillStyle = "#ff7f50";
      ctx.beginPath();
      ctx.ellipse(92, 152, 44, 18, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(132, 150); ctx.lineTo(156, 136); ctx.lineTo(154, 166); ctx.fill();

      // Golden crown glow above
      ctx.fillStyle = "rgba(255, 224, 128, 0.32)";
      ctx.beginPath();
      ctx.arc(96, 94, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd875";
      ctx.beginPath();
      ctx.moveTo(64, 108); ctx.lineTo(72, 74); ctx.lineTo(88, 94);
      ctx.lineTo(96, 66); ctx.lineTo(104, 94); ctx.lineTo(120, 74);
      ctx.lineTo(128, 108); ctx.closePath();
      ctx.fill();
    }

    return new THREE.CanvasTexture(c);
  }

  class PatiScene3D {
    constructor(containerEl, callbacks = {}) {
      this.container = containerEl;
      this.callbacks = callbacks;
      this.ready = false;

      if (typeof window.THREE === "undefined") {
        console.warn("Three.js not loaded; 3D disabled.");
        return;
      }

      this.THREE = window.THREE;
      this.Phys = window.PatiPhysics3D;
      this.clock = new this.THREE.Clock();
      this.raycaster = new this.THREE.Raycaster();
      this.mouse = new this.THREE.Vector2(0, 0);
      this.pointerDownPos = { x: 0, y: 0 };

      // Camera mode: "fps" (First-Person Cat Paw Mode) or "orbit" (Tabletop Overview)
      const savedMode = localStorage.getItem("pati_cam_mode");
      this.cameraMode = savedMode === "orbit" ? "orbit" : "fps";

      // Orbit camera state (Masa mode — clamped strictly inside the bar walls & neon signs!)
      this.camYaw = 0;
      this.camPitch = 0.64;
      this.camDist = 14.6;
      this.targetCamYaw = 0;
      this.targetCamPitch = 0.64;
      this.targetCamDist = 14.6;

      // FPS camera state (seated comfortably in Seat 0's velvet chair looking across the enlarged emerald table!)
      this.fpsBaseEye = new this.THREE.Vector3(0, 2.95, 9.50);
      this.fpsYawOffset = 0;
      this.fpsPitchOffset = 0;
      this.targetFpsYawOffset = 0;
      this.targetFpsPitchOffset = 0;
      this.fpsFov = 62;
      this.targetFpsFov = 62;
      this.fpsDuckSpring = new this.Phys.SpringValue(0, 14, 0.78);
      this.fpsElimSpring = new this.Phys.SpringValue(0, 9, 0.72);
      this.fpsRecoilPitch = new this.Phys.SpringValue(0, 24, 0.62);
      this.fpsRecoilYaw = new this.Phys.SpringValue(0, 20, 0.68);
      this.fpsRecoilBack = new this.Phys.SpringValue(0, 24, 0.65);

      this.isDragging = false;
      this.shakeTime = 0;
      this.shakeStrength = 1;

      // Scene registries
      this.playerMeshes = new Map();
      this.lootMeshes = [];
      this.beamGroup = new this.THREE.Group();
      this.fxParticles = [];
      this.smokePuffs = [];
      this.hoveredSeatId = null;
      this.domHoveredSeatId = null;
      this.hoveredLootId = null;
      this.lastGameState = null;
      this.viewerId = null;
      this.myAvatarId = "don_tekir";
      this.prevPhase = null;
      this.prevMyTargetId = null;
      this.prevMyStanding = true;
      this.prevMyBulletChosen = false;
      this.drawBurstRings = [];

      // Personal 3D tabletop props (Role Card, BANG!/CLICK Card Stacks, Godfather Crown Token, Collected Loot Stashes)
      this.roleCardProp = null;
      this.bangStackProp = null;
      this.clickStackProp = null;
      this.godfatherTokenProp = null;
      this.personalStashItems = [];
      this.rivalRoleCardHitboxes = [];
      this.myWounds = 0;
      this.myHealedArm = false;
      this.hoveredProp = null;
      this.cardPlayAnim = null;
      this.cylinderSpinAnim = { active: false, timer: 0, duration: 2.35, snapPlayed: false, flickStarted: false };
      this.cylinderSpinVel = 0;
      this.cylinderFreeAngle = 0;
      this._lastCylinderRatchetIdx = 0;
      this.gfCommandAnim = null;
      this._lastRedirectKey = "";
      this._lastInspectSyncAt = 0;
      this._lastInspectSentRot = { x: 0, y: 0 };
      this._lastPersonalCardsSig = "";
      this._lastStashSig = "";
      this._lastRivalCardsSig = "";
      this.myBangOnLeft = true;

      // Physics-driven 3D Object Inspection State (Role Card, Loot, Revolver)
      this.inspectState = {
        active: false,
        kind: null, // "role" | "stash" | "gun" | "card"
        mesh: null,
        origParent: null,
        origPos: new this.THREE.Vector3(),
        origQuat: new this.THREE.Quaternion(),
        origScale: new this.THREE.Vector3(1, 1, 1),
        hand: "left",
        posSpring: new this.Phys.SpringVector3(this.THREE, new this.THREE.Vector3(), 24, 0.78),
        rotEuler: { x: 0, y: 0 },
        angVel: { x: 0, y: 0 },
        distOffset: 0,
        label: "",
      };

      // Articulated 3D Cat-Paw Hand Gesture State (ok, middle, thumbsup, peace, horns, wave)
      this.activeGesture = {
        id: null,
        timer: 0,
        duration: 2.6,
        hand: "left",
      };

      this.interactiveState = {
        clickableSeats: new Map(),
        selectedSeatId: null,
        lootClickable: false,
        bannedCategory: null,
        selectedLootIds: [],
      };

      // Shared procedural textures
      this.textures = {
        felt: createFeltTexture(this.THREE),
        pinstripe: createPinstripeTexture(this.THREE),
        walnut: createWalnutTexture(this.THREE),
        furCache: new Map(),
        bills: {
          5000: createBillTextures(this.THREE, 5000),
          10000: createBillTextures(this.THREE, 10000),
          20000: createBillTextures(this.THREE, 20000),
        },
        paintings: [
          createPaintingArtTexture(this.THREE, 0),
          createPaintingArtTexture(this.THREE, 1),
          createPaintingArtTexture(this.THREE, 2),
        ],
      };

      this._initRenderer();
      this._buildRoomAndTable();
      this._initFPSViewmodelAndPhysics();
      this._bindEvents();
      this.ready = true;
      this._notifyModeChange();
      this._animate();
    }

    _getFurTextures(avatarId) {
      if (this.textures.furCache.has(avatarId)) {
        return this.textures.furCache.get(avatarId);
      }
      const prof = CAT_3D_COLORS[avatarId] || CAT_3D_COLORS.don_tekir;
      const t = createFurTextures(this.THREE, prof.fur, prof.stripe || prof.fur, avatarId === "madam_siyam");
      this.textures.furCache.set(avatarId, t);
      return t;
    }

    _initRenderer() {
      const THREE = this.THREE;
      const w = Math.max(300, this.container.clientWidth);
      const h = Math.max(240, this.container.clientHeight);

      this.scene = new THREE.Scene();
      // Deep moody dark noir underground speakeasy atmosphere (high contrast, zero washed-out glow!)
      this.scene.background = new THREE.Color(0x020207);
      this.scene.fog = new THREE.FogExp2(0x04040b, 0.044);

      this.camera = new THREE.PerspectiveCamera(this.cameraMode === "fps" ? this.fpsFov : 42, w / h, 0.08, 100);

      const isPerfMode = window.BatuI18n && window.BatuI18n.getPerfMode() === "perf";
      this.renderer = new THREE.WebGLRenderer({
        antialias: !isPerfMode,
        powerPreference: "high-performance",
      });
      this.renderer.setSize(w, h);
      const maxDpr = isPerfMode ? 0.85 : w >= 2560 ? 1.25 : 1.5;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      this.renderer.shadowMap.enabled = !isPerfMode;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.04;

      // Rich high-contrast noir PMREM reflection studio (overhead warm pool + vivid magenta/cyan neon tubes + amber bar strips!)
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x05060f);
        const overheadBulb = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 14),
          new THREE.MeshBasicMaterial({ color: 0xffe0a0, side: THREE.DoubleSide })
        );
        overheadBulb.position.set(0, 10, 0);
        overheadBulb.rotation.x = Math.PI / 2;
        envScene.add(overheadBulb);
        const neonPinkPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 5),
          new THREE.MeshBasicMaterial({ color: 0xff1f8a, side: THREE.DoubleSide })
        );
        neonPinkPanel.position.set(-12, 4.5, -8);
        neonPinkPanel.lookAt(0, 1.5, 0);
        envScene.add(neonPinkPanel);
        const neonCyanPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 5),
          new THREE.MeshBasicMaterial({ color: 0x00eaff, side: THREE.DoubleSide })
        );
        neonCyanPanel.position.set(12, 4.5, -8);
        neonCyanPanel.lookAt(0, 1.5, 0);
        envScene.add(neonCyanPanel);
        const amberBarStrip = new THREE.Mesh(
          new THREE.PlaneGeometry(16, 3),
          new THREE.MeshBasicMaterial({ color: 0xff9d3b, side: THREE.DoubleSide })
        );
        amberBarStrip.position.set(0, 3.2, -13);
        amberBarStrip.lookAt(0, 1.5, 0);
        envScene.add(amberBarStrip);
        this.scene.environment = pmrem.fromScene(envScene, 0.035).texture;
        pmrem.dispose();
      } catch (e) {
        // Fallback gracefully if PMREM unavailable
      }

      this.canvas = this.renderer.domElement;
      this.canvas.className = "webgl-canvas";
      this.container.insertBefore(this.canvas, this.container.firstChild);

      // Dramatic dark noir speakeasy lighting: low smoky ambient + razor-crisp 2048px soft shadow overhead pool + rich neon rims!
      const hemi = new THREE.HemisphereLight(0x3a2e56, 0x160c07, 0.48);
      this.scene.add(hemi);

      const spot = new THREE.SpotLight(0xffdca0, 4.35, 42, Math.PI / 3.05, 0.58, 1.15);
      spot.position.set(0, 11.4, 0.7);
      spot.castShadow = !isPerfMode;
      spot.shadow.mapSize.width = 2048;
      spot.shadow.mapSize.height = 2048;
      spot.shadow.bias = -0.00035;
      spot.shadow.normalBias = 0.02;
      this.scene.add(spot);
      this.tableSpotLight = spot;

      // Colored neon bar spill lights from the back/side walls (deep magenta & electric cyan rim highlights!)
      const neonPinkLight = new THREE.PointLight(0xff1a80, 2.35, 32);
      neonPinkLight.position.set(-10.5, 5.4, -12.4);
      this.scene.add(neonPinkLight);
      this.neonPinkLight = neonPinkLight;

      const neonCyanLight = new THREE.PointLight(0x00e8ff, 2.25, 32);
      neonCyanLight.position.set(10.5, 5.4, -12.4);
      this.scene.add(neonCyanLight);
      this.neonCyanLight = neonCyanLight;

      const barAmberLight = new THREE.PointLight(0xff922b, 1.65, 24);
      barAmberLight.position.set(0, 4.4, -13.6);
      this.scene.add(barAmberLight);

      // Focused moody foreground rim so FPS cat paws & revolver steel gleam against the dark shadows
      this.fpsFillLight = new THREE.PointLight(0xffdfb0, 1.25, 11.5);
      this.fpsFillLight.position.set(1.5, 3.3, 7.1);
      this.scene.add(this.fpsFillLight);

      this.playersGroup = new THREE.Group();
      this.lootGroup = new THREE.Group();
      this.personalPropsGroup = new THREE.Group();
      this.rivalCardsGroup = new THREE.Group();
      this.stashGroup = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.fpsGroup = new THREE.Group();
      this.scene.add(this.playersGroup);
      this.scene.add(this.lootGroup);
      this.scene.add(this.personalPropsGroup);
      this.scene.add(this.rivalCardsGroup);
      this.scene.add(this.stashGroup);
      this.scene.add(this.beamGroup);
      this.scene.add(this.fxGroup);
      this.scene.add(this.fpsGroup);

      this._updateCameraPosition(true, 0.016);
    }

    _buildRoomAndTable() {
      const THREE = this.THREE;
      this.shaderUniforms = [];
      this.flickerNeonMeshes = [];

      // Procedural aged warm hardwood plank floor (inspired by Liar's Bar smoky tavern!)
      const floorCanvas = document.createElement("canvas");
      floorCanvas.width = 512;
      floorCanvas.height = 512;
      const fctx = floorCanvas.getContext("2d");
      fctx.fillStyle = "#2b1910";
      fctx.fillRect(0, 0, 512, 512);
      const plankH = 32;
      for (let py = 0; py < 512; py += plankH) {
        const shade = (Math.sin(py * 0.37) * 0.5 + 0.5) * 18;
        fctx.fillStyle = `rgb(${Math.round(44 + shade)}, ${Math.round(25 + shade * 0.58)}, ${Math.round(15 + shade * 0.38)})`;
        fctx.fillRect(0, py + 1, 512, plankH - 2);
        // Subtle wood grain lines
        fctx.strokeStyle = "rgba(18, 9, 4, 0.28)";
        fctx.lineWidth = 1;
        for (let g = 0; g < 4; g++) {
          fctx.beginPath();
          fctx.moveTo(0, py + 5 + g * 7);
          fctx.bezierCurveTo(170, py + 3 + g * 7, 340, py + 8 + g * 7, 512, py + 5 + g * 7);
          fctx.stroke();
        }
        // Plank end joint
        const jx = ((py * 7) % 380) + 60;
        fctx.fillStyle = "#140a06";
        fctx.fillRect(jx, py, 2, plankH);
      }
      const floorTex = new THREE.CanvasTexture(floorCanvas);
      floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
      floorTex.repeat.set(7, 7);
      floorTex.anisotropy = 4;

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(34, 48),
        new THREE.MeshStandardMaterial({ map: floorTex, color: 0x9c7b60, roughness: 0.48, metalness: 0.14, envMapIntensity: 0.9 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.2;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Dark moody tavern brick walls enclosing the speakeasy bar
      const brickTex = createNoirBrickTexture(THREE);
      const barWall = new THREE.Mesh(
        new THREE.CylinderGeometry(20.5, 20.5, 15, 36, 1, true),
        new THREE.MeshStandardMaterial({ map: brickTex, color: 0x705a54, roughness: 0.92, side: THREE.BackSide })
      );
      barWall.position.y = 5.0;
      this.scene.add(barWall);

      // Dark wooden plank ceiling canopy + exposed ceiling beams
      const ceiling = new THREE.Mesh(
        new THREE.CircleGeometry(21, 32),
        new THREE.MeshStandardMaterial({ color: 0x0a090d, roughness: 0.95 })
      );
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = 12.2;
      this.scene.add(ceiling);

      // Shared tavern materials (zero shadow-casting overhead on background decor for high FPS!)
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x26150d, roughness: 0.52, metalness: 0.12 });
      const warmOakMat = new THREE.MeshStandardMaterial({ color: 0x3e2214, roughness: 0.44, metalness: 0.14 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.42, metalness: 0.72 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a846, roughness: 0.28, metalness: 0.85 });
      const sconceGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc46b });
      const labelMat = new THREE.MeshStandardMaterial({ color: 0xeae0c8, roughness: 0.72 });
      const corkMat = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.82 });

      // Brick-framed tavern wall pillars + warm vintage brass sconces + framed tavern paintings around perimeter
      for (let i = 0; i < 8; i++) {
        const pa = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(pa) * 19.3;
        const pz = Math.sin(pa) * 19.3;
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.05, 14, 1.05), darkWoodMat);
        col.position.set(px, 4.5, pz);
        col.lookAt(0, 4.5, 0);
        this.scene.add(col);

        const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.55, 1.26), warmOakMat);
        colBase.position.set(px, -1.92, pz);
        colBase.lookAt(0, -1.92, 0);
        this.scene.add(colBase);

        // Vintage brass wall lantern sconce
        const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.44, 10), sconceGlowMat);
        sconce.position.set(Math.cos(pa) * 18.4, 4.6, Math.sin(pa) * 18.4);
        this.scene.add(sconce);
        const sconceCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 10), brassMat);
        sconceCap.position.set(Math.cos(pa) * 18.4, 4.9, Math.sin(pa) * 18.4);
        this.scene.add(sconceCap);
      }

      // ================================================================
      // REALISTIC LIAR'S BAR-STYLE SPEAKEASY BACK BAR + DETAILED BOTTLES + TAPS + HANGING GLASS RACK
      // ================================================================
      const barGroup = new THREE.Group();
      barGroup.position.set(0, -2.2, -16.8);

      // Paneled carved dark-oak bar counter + glossy varnished bar top + brass footrest rail
      const counter = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.38, 1.85), darkWoodMat);
      counter.position.set(0, 1.19, 1.2);
      barGroup.add(counter);

      for (let p = -3; p <= 3; p++) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 0.10), warmOakMat);
        panel.position.set(p * 2.06, 1.18, 2.13);
        barGroup.add(panel);
      }
      const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(15.7, 0.18, 2.25),
        new THREE.MeshStandardMaterial({ color: 0x472515, roughness: 0.22, metalness: 0.22 })
      );
      counterTop.position.set(0, 2.44, 1.22);
      barGroup.add(counterTop);

      const barFootRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 15.0, 10), brassMat);
      barFootRail.rotation.z = Math.PI / 2;
      barFootRail.position.set(0, 0.34, 2.36);
      barGroup.add(barFootRail);

      // Brass draft taps & whiskey tumbler stacks on the bar counter
      [-2.8, 0.0, 2.8].forEach((tx) => {
        const tapTower = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.65, 10), brassMat);
        tapTower.position.set(tx, 2.84, 1.15);
        const tapHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.32, 8), darkWoodMat);
        tapHandle.position.set(tx, 3.24, 1.22);
        tapHandle.rotation.x = 0.22;
        barGroup.add(tapTower, tapHandle);
      });

      // Ornate back-bar wooden liquor cabinet frame + smoked antique mirror + warm amber under-shelf lighting
      const cabinetBack = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.8, 0.25), darkWoodMat);
      cabinetBack.position.set(0, 4.9, -0.55);
      barGroup.add(cabinetBack);

      const mirrorMat = new THREE.MeshStandardMaterial({
        color: 0x261c17,
        emissive: 0x3b1f0b,
        emissiveIntensity: 0.42,
        roughness: 0.14,
        metalness: 0.82,
      });
      const antiqueMirror = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 4.8), mirrorMat);
      antiqueMirror.position.set(0, 4.9, -0.40);
      barGroup.add(antiqueMirror);

      // Carved cabinet columns + crown molding
      [-6.5, -2.2, 2.2, 6.5].forEach((cx) => {
        const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.6, 0.48), warmOakMat);
        cPil.position.set(cx, 4.9, -0.32);
        barGroup.add(cPil);
      });
      const cabinetCrown = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.36, 0.78), warmOakMat);
      cabinetCrown.position.set(0, 7.82, -0.22);
      barGroup.add(cabinetCrown);

      // Shared realistic multi-part bottle geometries batched into 4 opaque InstancedMeshes (~120 draw calls -> 4!)
      const bBodyGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.50, 9);
      const bNeckGeo = new THREE.CylinderGeometry(0.042, 0.085, 0.26, 8);
      const bCapGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.08, 7);
      const bLabelGeo = new THREE.CylinderGeometry(0.122, 0.124, 0.22, 9);

      const glassBaseMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x1a0c04,
        emissiveIntensity: 0.35,
        roughness: 0.14,
        metalness: 0.26,
      });
      const capInstMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.45,
      });
      const bottlePalette = [0xc26518, 0x227840, 0x6b1822, 0xde9a2a, 0x352218];
      const bottleSlots = [];

      [3.35, 4.65, 5.95].forEach((sy, rowIdx) => {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.14, 0.72), warmOakMat);
        shelf.position.set(0, sy, -0.15);
        barGroup.add(shelf);

        // Warm amber LED/filament bar shelf backlight strip
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(12.2, 0.04, 0.05),
          new THREE.MeshBasicMaterial({ color: 0xffb357 })
        );
        strip.position.set(0, sy + 0.08, -0.38);
        barGroup.add(strip);

        for (let b = -6; b <= 6; b++) {
          if ((b * 2 + rowIdx) % 4 === 0) continue;
          bottleSlots.push({
            x: b * 0.88 + ((rowIdx % 2) * 0.16),
            y: sy + 0.07,
            z: -0.12 + ((b % 2) * 0.08),
            hScale: 0.88 + ((Math.abs(b * 7 + rowIdx) % 4) * 0.09),
            color: bottlePalette[Math.abs(b * 3 + rowIdx * 2) % bottlePalette.length],
            capColor: (b + rowIdx) % 2 === 0 ? 0xd4a44a : 0x8c5a32,
          });
        }
      });

      const bCount = bottleSlots.length;
      const bodyInst = new THREE.InstancedMesh(bBodyGeo, glassBaseMat, bCount);
      const neckInst = new THREE.InstancedMesh(bNeckGeo, glassBaseMat, bCount);
      const capInst = new THREE.InstancedMesh(bCapGeo, capInstMat, bCount);
      const labelInst = new THREE.InstancedMesh(bLabelGeo, labelMat, bCount);
      const bDummy = new THREE.Object3D();
      const bCol = new THREE.Color();
      bottleSlots.forEach((bs, idx) => {
        bCol.setHex(bs.color);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, bs.hScale, 1);

        bDummy.position.set(bs.x, bs.y + 0.25 * bs.hScale, bs.z);
        bDummy.updateMatrix();
        bodyInst.setMatrixAt(idx, bDummy.matrix);
        bodyInst.setColorAt(idx, bCol);

        bDummy.position.set(bs.x, bs.y + 0.62 * bs.hScale, bs.z);
        bDummy.updateMatrix();
        neckInst.setMatrixAt(idx, bDummy.matrix);
        neckInst.setColorAt(idx, bCol);

        bDummy.position.set(bs.x, bs.y + 0.78 * bs.hScale, bs.z);
        bDummy.updateMatrix();
        capInst.setMatrixAt(idx, bDummy.matrix);
        bCol.setHex(bs.capColor);
        capInst.setColorAt(idx, bCol);

        bDummy.position.set(bs.x, bs.y + 0.27 * bs.hScale, bs.z);
        bDummy.updateMatrix();
        labelInst.setMatrixAt(idx, bDummy.matrix);
      });
      bodyInst.instanceMatrix.needsUpdate = true;
      neckInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      labelInst.instanceMatrix.needsUpdate = true;
      if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
      if (neckInst.instanceColor) neckInst.instanceColor.needsUpdate = true;
      if (capInst.instanceColor) capInst.instanceColor.needsUpdate = true;
      barGroup.add(bodyInst, neckInst, capInst, labelInst);

      // Classic leather & brass bar stools in front of the bar
      for (let s = -4; s <= 4; s += 2) {
        const stoolPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.62, 10), brassMat);
        stoolPole.position.set(s * 1.42, 0.81, 2.85);
        const stoolRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 16), brassMat);
        stoolRing.rotation.x = Math.PI / 2;
        stoolRing.position.set(s * 1.42, 0.45, 2.85);
        const stoolSeat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.40, 0.18, 16),
          new THREE.MeshStandardMaterial({ color: 0x6b1420, roughness: 0.56 })
        );
        stoolSeat.position.set(s * 1.42, 1.68, 2.85);
        barGroup.add(stoolPole, stoolRing, stoolSeat);
      }
      this.scene.add(barGroup);

      // ================================================================
      // RAISED WOODEN CORNER STAGE + VINTAGE UPRIGHT PIANO & BENCH + MIC STAND (Liar's Bar Vibe!)
      // ================================================================
      const stageGroup = new THREE.Group();
      stageGroup.position.set(11.6, -2.2, -10.8);
      stageGroup.rotation.y = -0.68;

      const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 4.6), warmOakMat);
      stageDeck.position.set(0, 0.21, 0);
      const stageTrim = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 4.75), brassMat);
      stageTrim.position.set(0, 0.40, 0);
      stageGroup.add(stageDeck, stageTrim);

      // Vintage dark mahogany Upright Piano + ivory keys + cushioned piano bench
      const pianoGroup = new THREE.Group();
      pianoGroup.position.set(0.6, 0.42, -0.8);
      const pBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.75, 1.15), darkWoodMat);
      pBody.position.set(0, 1.38, 0);
      const pKeyShelf = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.22, 0.62), warmOakMat);
      pKeyShelf.position.set(0, 1.32, 0.68);
      const pWhiteKeys = new THREE.Mesh(
        new THREE.BoxGeometry(2.96, 0.06, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.32 })
      );
      pWhiteKeys.position.set(0, 1.45, 0.72);
      const pBlackKeys = new THREE.Mesh(
        new THREE.BoxGeometry(2.76, 0.05, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.28 })
      );
      pBlackKeys.position.set(0, 1.49, 0.62);
      const pBench = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.72), darkWoodMat);
      pBench.position.set(0, 0.88, 1.72);
      [[-0.72, 1.45], [0.72, 1.45], [-0.72, 1.98], [0.72, 1.98]].forEach(([bx, bz]) => {
        const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.11), darkWoodMat);
        bLeg.position.set(bx, 0.44, bz);
        pianoGroup.add(bLeg);
      });
      pianoGroup.add(pBody, pKeyShelf, pWhiteKeys, pBlackKeys, pBench);
      stageGroup.add(pianoGroup);

      // Vintage brass jazz microphone stand on the stage corner
      const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.06, 12), ironMat);
      micBase.position.set(-2.0, 0.45, 0.85);
      const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 2.35, 8), brassMat);
      micPole.position.set(-2.0, 1.62, 0.85);
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), brassMat);
      micHead.scale.set(0.85, 1.25, 0.85);
      micHead.position.set(-2.0, 2.84, 0.85);
      stageGroup.add(micBase, micPole, micHead);
      this.scene.add(stageGroup);

      // ================================================================
      // OAK WHISKEY BARRELS & COZY CORNER TAVERN TABLES (Fills Left/Right Floor Voids!)
      // ================================================================
      const barrelGeo = new THREE.CylinderGeometry(0.66, 0.62, 1.52, 14);
      const hoopGeo = new THREE.TorusGeometry(0.66, 0.032, 6, 16);
      [
        [-12.8, -11.2], [-13.8, -9.8], [-14.2, 4.6], [14.4, 4.8], [-11.5, 11.4], [11.8, 11.2],
      ].forEach(([bx, bz]) => {
        const bWrap = new THREE.Group();
        bWrap.position.set(bx, -2.2, bz);
        const barrel = new THREE.Mesh(barrelGeo, warmOakMat);
        barrel.position.y = 0.76;
        bWrap.add(barrel);
        [0.24, 0.76, 1.28].forEach((hy) => {
          const hoop = new THREE.Mesh(hoopGeo, ironMat);
          hoop.rotation.x = Math.PI / 2;
          hoop.position.y = hy;
          bWrap.add(hoop);
        });
        this.scene.add(bWrap);
      });

      // Cozy round wooden side tables & chairs filling the dark side corners of the tavern
      const glowSpriteTex = createSoftGlowTexture(THREE);
      const sideTableTopGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.14, 18);
      const sideTableLegGeo = new THREE.CylinderGeometry(0.12, 0.24, 1.65, 10);
      [
        [-13.4, -2.4], [13.6, -1.8], [-12.2, 7.6], [12.4, 7.4],
      ].forEach(([tx, tz]) => {
        const tg = new THREE.Group();
        tg.position.set(tx, -2.2, tz);
        const top = new THREE.Mesh(sideTableTopGeo, warmOakMat);
        top.position.y = 1.68;
        const leg = new THREE.Mesh(sideTableLegGeo, darkWoodMat);
        leg.position.y = 0.84;
        // Little amber candle/lantern + warm optical halo on each dark corner table!
        const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.24, 8), sconceGlowMat);
        candle.position.set(0.12, 1.86, -0.08);
        const cHalo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowSpriteTex,
            color: 0xffa040,
            transparent: true,
            opacity: 0.48,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        cHalo.scale.set(1.65, 1.65, 1);
        cHalo.position.set(0.12, 2.02, -0.08);
        tg.add(top, leg, candle, cHalo);
        this.scene.add(tg);
      });

      // ================================================================
      // GLOWING NEON BAR SIGNS + OPTICAL BLOOM HALOS ON BACK & SIDE WALLS
      // ================================================================
      const neonSpecs = [
        { title: "PAW BAR", sub: "SPEAKEASY", color: "#ff3399", glow: "#ff1a75", hex: 0xff1f88, angle: -Math.PI * 0.66, y: 6.4, w: 5.4, h: 2.7, flicker: true },
        { title: "VIP POKER", sub: "CASINO LOUNGE", color: "#2be8ff", glow: "#00c8ff", hex: 0x00e5ff, angle: -Math.PI * 0.34, y: 6.4, w: 5.4, h: 2.7, flicker: false },
        { title: "24/7 LOUNGE", sub: "NOIR CLUB", color: "#ffba3b", glow: "#ff9500", hex: 0xffa826, angle: Math.PI * 0.95, y: 5.8, w: 4.8, h: 2.4, flicker: false },
        { title: "OPEN", sub: "HIGH STAKES", color: "#ff4255", glow: "#ff1e38", hex: 0xff2b45, angle: -Math.PI * 0.05, y: 5.8, w: 4.4, h: 2.2, flicker: true },
      ];

      neonSpecs.forEach((spec) => {
        const tex = createNeonSignTexture(THREE, spec.title, spec.sub, spec.color, spec.glow);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.FrontSide,
          fog: false, // Neon cuts crisply through the smoky bar fog!
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), mat);
        const rad = 18.2;
        sign.position.set(Math.cos(spec.angle) * rad, spec.y, Math.sin(spec.angle) * rad);
        sign.lookAt(0, spec.y - 0.6, 0);
        this.scene.add(sign);

        // Soft optical wall-wash bloom halo behind each neon sign (adds AAA noir bloom at ~0 GPU cost!)
        const bloomMat = new THREE.MeshBasicMaterial({
          map: glowSpriteTex,
          color: spec.hex,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        });
        const bloomPlane = new THREE.Mesh(new THREE.PlaneGeometry(spec.w * 2.15, spec.h * 2.35), bloomMat);
        const brad = 18.7;
        bloomPlane.position.set(Math.cos(spec.angle) * brad, spec.y, Math.sin(spec.angle) * brad);
        bloomPlane.lookAt(0, spec.y - 0.6, 0);
        this.scene.add(bloomPlane);

        if (spec.flicker) {
          this.flickerNeonMeshes.push({ mesh: sign, mat, baseOpacity: 1.0 });
          this.flickerNeonMeshes.push({ mesh: bloomPlane, mat: bloomMat, baseOpacity: 0.34 });
        }
      });

      // ================================================================
      // CLOSED DEEP EMERALD CASINO POKER TABLE (Solid Under-Table Legs, Apron, Cross-Struts & Brass Footrest!)
      // ================================================================
      const underWoodMat = new THREE.MeshStandardMaterial({ color: 0x24120c, roughness: 0.44, metalness: 0.20 });
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 2.75, 2.2, 28),
        underWoodMat
      );
      pedestal.position.y = -1.1;
      this.scene.add(pedestal);

      // Solid under-table wooden apron ring
      const underApron = new THREE.Mesh(
        new THREE.CylinderGeometry(6.92, 6.82, 0.42, 48, 1, true),
        underWoodMat
      );
      underApron.material.side = THREE.DoubleSide;
      underApron.position.y = -0.52;
      this.scene.add(underApron);

      // 8 heavy carved mahogany outer support legs + brass foot ferrules + diagonal cross-struts!
      for (let li = 0; li < 8; li++) {
        const la = (li / 8) * Math.PI * 2 + Math.PI / 8;
        const lr = 5.88;
        const lx = Math.cos(la) * lr;
        const lz = Math.sin(la) * lr;

        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 1.92, 12), underWoodMat);
        leg.position.set(lx, -1.26, lz);
        this.scene.add(leg);

        const legCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.26, 0.12, 12), brassMat);
        legCollar.position.set(lx, -0.44, lz);
        this.scene.add(legCollar);

        const legFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.20, 12), brassMat);
        legFoot.position.set(lx, -2.10, lz);
        this.scene.add(legFoot);

        // Diagonal carved wooden under-table support strut tying each outer leg to the center pedestal
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 4.1), underWoodMat);
        strut.position.set(Math.cos(la) * 3.85, -0.78, Math.sin(la) * 3.85);
        strut.rotation.y = -la + Math.PI / 2;
        this.scene.add(strut);
      }

      // Gleaming brushed-brass circular casino footrest rail connecting all 8 table legs!
      const footRail = new THREE.Mesh(new THREE.TorusGeometry(5.88, 0.068, 12, 64), brassMat);
      footRail.rotation.x = Math.PI / 2;
      footRail.position.y = -1.72;
      this.scene.add(footRail);

      // Padded black leather casino rail + dark mahogany outer trim (enlarged table with glossy neon rim reflection!)
      const leatherRail = new THREE.Mesh(
        new THREE.TorusGeometry(7.32, 0.44, 24, 72),
        new THREE.MeshStandardMaterial({ color: 0x110e12, roughness: 0.28, metalness: 0.18, envMapIntensity: 1.4 })
      );
      leatherRail.rotation.x = Math.PI / 2;
      leatherRail.position.y = 0.11;
      leatherRail.receiveShadow = true;
      this.scene.add(leatherRail);

      const woodSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(7.56, 7.38, 0.55, 64),
        new THREE.MeshStandardMaterial({ color: 0x2a120a, roughness: 0.34, metalness: 0.22, envMapIntensity: 1.15 })
      );
      woodSkirt.position.y = -0.22;
      this.scene.add(woodSkirt);

      // Gleaming brushed-brass inner racetrack ring
      const brassRing = new THREE.Mesh(
        new THREE.TorusGeometry(6.84, 0.06, 14, 72),
        brassMat
      );
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = 0.15;
      this.scene.add(brassRing);

      // Deep dark-emerald casino baize felt with micro-woven wool bump texture!
      const felt = new THREE.Mesh(
        new THREE.CylinderGeometry(7.15, 7.15, 0.22, 72),
        new THREE.MeshStandardMaterial({
          map: this.textures.felt,
          bumpMap: this.textures.felt,
          bumpScale: 0.015,
          color: 0x7da389,
          roughness: 0.94,
          metalness: 0.0,
        })
      );
      felt.position.y = -0.02;
      felt.receiveShadow = true;
      this.scene.add(felt);

      // Subtle golden casino betting ring
      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(3.45, 3.53, 64),
        new THREE.MeshBasicMaterial({ color: 0xe8b959, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.102;
      this.scene.add(innerRing);

      // Classic hanging green-glass & brass casino billiard chandelier
      const lampChain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 10), brassMat);
      lampChain.position.set(0, 10.7, 0);
      this.scene.add(lampChain);

      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(2.25, 1.05, 32, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0x0f5c36,
          emissive: 0x093820,
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.35,
          side: THREE.DoubleSide,
        })
      );
      lampShade.position.set(0, 8.9, 0);
      this.scene.add(lampShade);

      const lampTrim = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.055, 12, 48), brassMat);
      lampTrim.rotation.x = Math.PI / 2;
      lampTrim.position.set(0, 8.38, 0);
      this.scene.add(lampTrim);

      const lampBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff0c4 })
      );
      lampBulb.position.set(0, 8.55, 0);
      this.scene.add(lampBulb);

      const lampGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowSpriteTex,
          color: 0xffd584,
          transparent: true,
          opacity: 0.58,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      lampGlow.scale.set(5.4, 5.4, 1);
      lampGlow.position.set(0, 8.45, 0);
      this.scene.add(lampGlow);

      // ================================================================
      // LIGHTWEIGHT VOLUMETRIC OVERHEAD SPOTLIGHT BEAM (zero heavy FBM overdraw!)
      // ================================================================
      const beamMat = createVolumetricBeamShader(THREE);
      this.shaderUniforms.push(beamMat.uniforms);
      const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 6.2, 8.3, 28, 1, true), beamMat);
      beamCone.position.set(0, 4.35, 0);
      this.scene.add(beamCone);

      // Realistic soft circular bokeh dust motes drifting through the overhead chandelier beam (GPU-rotated, zero per-frame CPU upload!)
      const dustCanvas = document.createElement("canvas");
      dustCanvas.width = 64;
      dustCanvas.height = 64;
      const dctx = dustCanvas.getContext("2d");
      const dgrad = dctx.createRadialGradient(32, 32, 0, 32, 32, 30);
      dgrad.addColorStop(0, "rgba(255, 246, 222, 0.95)");
      dgrad.addColorStop(0.28, "rgba(255, 228, 175, 0.52)");
      dgrad.addColorStop(0.62, "rgba(255, 212, 145, 0.14)");
      dgrad.addColorStop(1, "rgba(255, 200, 120, 0)");
      dctx.fillStyle = dgrad;
      dctx.fillRect(0, 0, 64, 64);
      const dustTex = new THREE.CanvasTexture(dustCanvas);

      const dustGeo = new THREE.BufferGeometry();
      const dustCount = 165;
      const positions = new Float32Array(dustCount * 3);
      const dustSeeds = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        const r = Math.sqrt(Math.random()) * 7.8;
        const a = Math.random() * Math.PI * 2;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = Math.random() * 7.4 + 0.9;
        positions[i * 3 + 2] = Math.sin(a) * r;
        dustSeeds[i * 3] = Math.random() * Math.PI * 2;
        dustSeeds[i * 3 + 1] = 0.08 + Math.random() * 0.16;
        dustSeeds[i * 3 + 2] = 0.18 + Math.random() * 0.32;
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      this._dustSeeds = dustSeeds;
      this.dustPoints = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
          map: dustTex,
          color: 0xffe6ba,
          size: 0.095,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          alphaTest: 0.01,
        })
      );
      this.scene.add(this.dustPoints);
    }

    // ------------------------------------------------------------------
    // Hero FPS 3D Revolver + Articulated Mafia Cat Paws + Physics Engine
    // ------------------------------------------------------------------

    _applyHeroPistolSkin(weaponId) {
      if (!this.heroGun) return;
      const key = weaponId || "weapon-none";
      if (this.heroGunWeaponId === key) return;
      this.heroGunWeaponId = key;

      const isSemiAuto = key !== "weapon-none" && key !== "pistol-classic";
      this.heroGun.isSemiAuto = isSemiAuto;

      const skin = {
        "pistol-gold":     { steel: 0xf6c945, dark: 0xc98f12, grip: 0xf5efe2, accent: 0xffe485, metal: 0.92, rough: 0.16 },
        "pistol-chrome":   { steel: 0xe6eef8, dark: 0x9aa8bc, grip: 0x1e232e, accent: 0xffffff, metal: 0.90, rough: 0.15 },
        "pistol-silenced": { steel: 0x222736, dark: 0x11141e, grip: 0x262c3a, accent: 0x4b566e, metal: 0.56, rough: 0.38 },
        "pistol-crimson":  { steel: 0xc92634, dark: 0x6e121b, grip: 0x181c26, accent: 0xf4c864, metal: 0.58, rough: 0.24 },
        "pistol-laser":    { steel: 0x243b6b, dark: 0x132040, grip: 0x192030, accent: 0x2ad4ff, metal: 0.74, rough: 0.20 },
      }[key] || { steel: 0x6c7f91, dark: 0x3b4856, grip: 0xd8a882, accent: 0xe74c3c, metal: 0.62, rough: 0.26 };

      if (this.heroGun.steelMat) {
        this.heroGun.steelMat.color.setHex(skin.steel);
        this.heroGun.steelMat.metalness = skin.metal;
        this.heroGun.steelMat.roughness = skin.rough;
      }
      if (this.heroGun.darkSteelMat) {
        this.heroGun.darkSteelMat.color.setHex(skin.dark);
      }
      if (this.heroGun.walnutMat) {
        this.heroGun.walnutMat.color.setHex(skin.grip);
      }
      if (this.heroGun.accentMat) {
        this.heroGun.accentMat.color.setHex(skin.accent);
      }
      if (this.heroGun.revolverParts) {
        this.heroGun.revolverParts.forEach((p) => { p.visible = !isSemiAuto; });
      }
      if (this.heroGun.semiAutoGroup) {
        this.heroGun.semiAutoGroup.visible = isSemiAuto;
      }
      if (this.heroGun.suppressorMesh) {
        this.heroGun.suppressorMesh.visible = key === "pistol-silenced";
      }
      if (this.heroGun.laserTipMesh) {
        this.heroGun.laserTipMesh.visible = key === "pistol-laser";
      }
      if (this.heroGun.laserRailMesh) {
        this.heroGun.laserRailMesh.visible = key === "pistol-laser";
      }
      if (this.heroGun.deagleCompMesh) {
        this.heroGun.deagleCompMesh.visible = key === "pistol-gold";
      }
      if (this.heroGun.semiStripeMesh) {
        this.heroGun.semiStripeMesh.visible = key === "pistol-crimson" || key === "pistol-gold";
      }
      if (this.heroGun.muzzleAnchor) {
        this.heroGun.muzzleAnchor.position.set(
          0,
          isSemiAuto ? 0.215 : 0.23,
          key === "pistol-silenced" ? 1.24 : key === "pistol-gold" ? 0.88 : isSemiAuto ? 0.76 : 0.87
        );
      }
    }

    _createHeroRevolver() {
      const THREE = this.THREE;
      // Local coordinate convention:
      //  Origin (0,0,0) = center of walnut grip (paw palm anchor)
      //  +Z = barrel aiming forward toward muzzle
      //  +Y = top (hammer, sights, top rib)
      //  +X = left side when aiming down sights
      const root = new THREE.Group();

      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x6c7f91,
        metalness: 0.62,
        roughness: 0.26,
      });
      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x3b4856,
        metalness: 0.64,
        roughness: 0.34,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xf4c864,
        metalness: 0.78,
        roughness: 0.22,
      });
      const crimsonAccentMat = new THREE.MeshStandardMaterial({
        color: 0xe74c3c,
        metalness: 0.3,
        roughness: 0.32,
      });
      const walnutMat = new THREE.MeshStandardMaterial({
        map: this.textures.walnut,
        color: 0xd8a882,
        roughness: 0.52,
        metalness: 0.08,
      });

      // Sculpted Curved Walnut Revolver Grip (slanted ergonomically: top flows forward into receiver, butt angles backward!)
      const gripGroup = new THREE.Group();
      gripGroup.position.set(0, -0.005, -0.025);
      gripGroup.rotation.x = 0.36; // +X rotation tilts bottom toward -Z (backward into palm) & top into +Z receiver!

      // Blued-steel backstrap spine & upper tang blending seamlessly into the receiver
      const backstrap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.34, 12), darkSteelMat);
      backstrap.scale.set(0.95, 1.0, 0.72);
      backstrap.position.set(0, 0.01, -0.048);
      backstrap.castShadow = true;
      gripGroup.add(backstrap);

      // Rounded flared oval walnut grip core (authentic ergonomic revolver contour, zero boxy edges!)
      const gripCore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.32, 18), walnutMat);
      gripCore.scale.set(0.76, 1.0, 1.08);
      gripCore.position.set(0, -0.01, 0.0);
      gripCore.castShadow = true;
      gripGroup.add(gripCore);

      // Rounded shoulder cap where grip meets the steel frame
      const gripNeck = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), darkSteelMat);
      gripNeck.scale.set(0.84, 0.85, 1.12);
      gripNeck.position.set(0, 0.145, 0.01);
      gripGroup.add(gripNeck);

      // Inset gleaming brass mafia medallions on both sides of the walnut grip
      [-0.054, 0.054].forEach((gx) => {
        const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), brassMat);
        medallion.rotation.z = Math.PI / 2;
        medallion.position.set(gx, 0.03, 0.005);
        gripGroup.add(medallion);
      });

      // Flush rounded brass buttcap at the flared heel
      const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.090, 0.028, 18), brassMat);
      buttCap.scale.set(0.78, 1.0, 1.10);
      buttCap.position.set(0, -0.175, 0.0);
      gripGroup.add(buttCap);
      root.add(gripGroup);

      // Main Revolver Frame / Receiver
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.19, 0.34), steelMat);
      frame.position.set(0, 0.175, 0.14);
      frame.castShadow = true;
      root.add(frame);

      // Top strap & rear iron sight notch
      const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.042, 0.36), darkSteelMat);
      topStrap.position.set(0, 0.278, 0.16);
      root.add(topStrap);

      const rearSightGroup = new THREE.Group();
      [-0.028, 0.028].forEach((sx) => {
        const rearEar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.032), darkSteelMat);
        rearEar.position.set(sx, 0.305, 0.01);
        rearSightGroup.add(rearEar);
        const rearDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.006, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xfef5e7 })
        );
        rearDot.position.set(sx, 0.308, -0.006);
        rearSightGroup.add(rearDot);
      });
      root.add(rearSightGroup);

      // Hinged Left-Side Swing-Out Crane (+X is LEFT of barrel looking toward +Z!) + Detailed 6-Chamber Bullet Drum
      const cylinderSwingPivot = new THREE.Group();
      cylinderSwingPivot.position.set(0.088, 0.105, 0.17);

      // Steel swing-out crane arm linking lower hinge to drum axis
      const craneArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.095, 0.042), steelMat);
      craneArm.position.set(-0.044, 0.040, 0.105);
      craneArm.rotation.z = 0.72;
      cylinderSwingPivot.add(craneArm);

      const cylinderGroup = new THREE.Group();
      cylinderGroup.position.set(-0.088, 0.080, 0);
      const cylDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.100, 0.100, 0.21, 20), darkSteelMat);
      cylDrum.rotation.x = Math.PI / 2;
      cylDrum.castShadow = true;
      cylinderGroup.add(cylDrum);

      // Center stainless ejector star & ratchet pin visible when drum swings open!
      const ejectorPin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.245, 10), steelMat);
      ejectorPin.rotation.x = Math.PI / 2;
      cylinderGroup.add(ejectorPin);

      const holeMat = new THREE.MeshStandardMaterial({ color: 0x090a0e, roughness: 0.9, metalness: 0.1 });
      const primerMat = new THREE.MeshStandardMaterial({ color: 0xd97442, roughness: 0.28, metalness: 0.85 });

      // 6 distinct loading chambers (3 loaded gleaming brass cartridges with copper primers + 3 deep dark empty chambers!)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const cx = Math.cos(a) * 0.058;
        const cy = Math.sin(a) * 0.058;

        // Deep dark recessed chamber bore visible on rear & front faces
        const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.214, 10), holeMat);
        bore.rotation.x = Math.PI / 2;
        bore.position.set(cx, cy, 0);
        cylinderGroup.add(bore);

        // Alternating gleaming brass bullet shells with shiny copper primers seated in the chambers!
        if (i % 2 === 0) {
          const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.023, 0.218, 10), brassMat);
          casing.rotation.x = Math.PI / 2;
          casing.position.set(cx, cy, -0.004);
          cylinderGroup.add(casing);

          const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 8), primerMat);
          primer.rotation.x = Math.PI / 2;
          primer.position.set(cx, cy, -0.114);
          cylinderGroup.add(primer);
        }

        const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 6), steelMat);
        flute.rotation.x = Math.PI / 2;
        flute.position.set(Math.cos(a + Math.PI / 6) * 0.097, Math.sin(a + Math.PI / 6) * 0.097, 0);
        cylinderGroup.add(flute);
      }
      cylinderSwingPivot.add(cylinderGroup);
      root.add(cylinderSwingPivot);

      // Long Heavy Octagonal/Fluted Barrel + Underlug + Ejector Rod
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.062, 0.56, 8), steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.23, 0.56);
      barrel.castShadow = true;
      root.add(barrel);

      // Ventilated top rib along barrel
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.54), darkSteelMat);
      rib.position.set(0, 0.278, 0.55);
      root.add(rib);

      // Underlug + ejector rod
      const underlug = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.065, 0.42), darkSteelMat);
      underlug.position.set(0, 0.175, 0.50);
      root.add(underlug);

      const ejector = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.40, 8), brassMat);
      ejector.rotation.x = Math.PI / 2;
      ejector.position.set(0, 0.15, 0.49);
      root.add(ejector);

      // Signature Pati Mafyası Crimson-Gold Muzzle Collar & Front Sight Blade
      const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.055, 14), crimsonAccentMat);
      muzzleRing.rotation.x = Math.PI / 2;
      muzzleRing.position.set(0, 0.23, 0.825);
      root.add(muzzleRing);

      const muzzleBore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.02, 12),
        new THREE.MeshBasicMaterial({ color: 0x050507 })
      );
      muzzleBore.rotation.x = Math.PI / 2;
      muzzleBore.position.set(0, 0.23, 0.85);
      root.add(muzzleBore);

      // Front iron sight with glowing tritium/gold tip (crystal clear in FPS!)
      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, 0.055), darkSteelMat);
      frontSight.position.set(0, 0.305, 0.805);
      root.add(frontSight);
      const frontDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.011, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff6b6b })
      );
      frontDot.position.set(0, 0.322, 0.785);
      root.add(frontDot);

      // Trigger Guard
      const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 18, Math.PI * 1.25), darkSteelMat);
      guardRing.rotation.y = Math.PI / 2;
      guardRing.rotation.z = -Math.PI * 0.95;
      guardRing.position.set(0, 0.075, 0.16);
      root.add(guardRing);

      // Articulated Trigger
      const triggerPivot = new THREE.Group();
      triggerPivot.position.set(0, 0.115, 0.165);
      const triggerBlade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.082, 0.024), brassMat);
      triggerBlade.position.set(0, -0.04, 0.008);
      triggerBlade.rotation.x = 0.28;
      triggerPivot.add(triggerBlade);
      root.add(triggerPivot);

      // Articulated Hammer (cocks back when locking target, slams forward on shot!)
      const hammerPivot = new THREE.Group();
      hammerPivot.position.set(0, 0.22, 0.02);
      const hammerBody = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.042), brassMat);
      hammerBody.position.set(0, 0.04, -0.025);
      hammerBody.rotation.x = -0.35;
      const hammerSpur = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.048), darkSteelMat);
      hammerSpur.position.set(0, 0.082, -0.052);
      hammerPivot.add(hammerBody, hammerSpur);
      root.add(hammerPivot);

      // Muzzle anchor & volumetric 3D Muzzle Flash Star (hidden until BANG!)
      const muzzleAnchor = new THREE.Object3D();
      muzzleAnchor.position.set(0, 0.23, 0.87);
      root.add(muzzleAnchor);

      const muzzleFlash = new THREE.Group();
      const flashMat = new THREE.MeshBasicMaterial({
        color: 0xffd26a,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const flashCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      muzzleFlash.add(flashCore);
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 6), flashMat);
        const a = (i / 6) * Math.PI * 2;
        spike.rotation.z = a;
        spike.rotation.x = Math.PI / 2 - 0.35;
        spike.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.14);
        muzzleFlash.add(spike);
      }
      muzzleFlash.visible = false;
      muzzleAnchor.add(muzzleFlash);

      const muzzleLight = null;

      // Grip anchor (exact palm seat point)
      const gripAnchor = new THREE.Object3D();
      gripAnchor.position.set(0, 0.0, 0.0);
      root.add(gripAnchor);

      // Multi-point local collider for 6-DOF RigidBody3D table & rim physics
      const colliderPoints = [
        { pos: new THREE.Vector3( 0.06, -0.17, -0.09), radius: 0.032 }, // grip heel left
        { pos: new THREE.Vector3(-0.06, -0.17, -0.09), radius: 0.032 }, // grip heel right
        { pos: new THREE.Vector3( 0.00,  0.00,  0.16), radius: 0.035 }, // trigger guard
        { pos: new THREE.Vector3( 0.10,  0.185, 0.17), radius: 0.035 }, // cylinder left
        { pos: new THREE.Vector3(-0.10,  0.185, 0.17), radius: 0.035 }, // cylinder right
        { pos: new THREE.Vector3( 0.00,  0.30,  0.02), radius: 0.032 }, // hammer/rear sight
        { pos: new THREE.Vector3( 0.055, 0.23,  0.82), radius: 0.035 }, // muzzle left
        { pos: new THREE.Vector3(-0.055, 0.23,  0.82), radius: 0.035 }, // muzzle right
      ];

      // ================================================================
      // SCULPTED 3D SEMI-AUTO PISTOL ASSEMBLY (Chrome 9mm, Silenced 9mm, Crimson, Laser, Golden Deagle!)
      // Replaces the revolver cylinder/barrel whenever a semi-auto pistol is equipped!
      // ================================================================
      const revolverParts = [
        frame, topStrap, rearSightGroup, cylinderSwingPivot,
        barrel, rib, underlug, ejector, muzzleRing, muzzleBore,
        frontSight, frontDot, hammerPivot,
      ];

      const semiAutoGroup = new THREE.Group();
      semiAutoGroup.visible = false;

      // Machined lower tactical frame + Picatinny under-rail + extended magazine baseplate
      const semiLowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.092, 0.66), darkSteelMat);
      semiLowerFrame.position.set(0, 0.148, 0.31);
      semiLowerFrame.castShadow = true;
      semiAutoGroup.add(semiLowerFrame);

      const beaverTail = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.055, 0.14), darkSteelMat);
      beaverTail.position.set(0, 0.168, -0.04);
      semiAutoGroup.add(beaverTail);

      // Removable/visible steel magazine floorplate tucked cleanly at the base of the grip
      const semiMag = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.042, 0.132), darkSteelMat);
      semiMag.position.set(0, -0.20, -0.095);
      semiMag.rotation.x = 0.36;
      semiAutoGroup.add(semiMag);

      // Fixed inner stainless barrel + visible gleaming brass cartridge seated inside the chamber!
      const semiInnerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.56, 14), darkSteelMat);
      semiInnerBarrel.rotation.x = Math.PI / 2;
      semiInnerBarrel.position.set(0, 0.215, 0.44);
      semiAutoGroup.add(semiInnerBarrel);

      const semiChamberBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.125, 12), brassMat);
      semiChamberBrass.rotation.x = Math.PI / 2;
      semiChamberBrass.position.set(0, 0.222, 0.255);
      semiAutoGroup.add(semiChamberBrass);

      const semiMuzzleBore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.02, 12),
        new THREE.MeshBasicMaterial({ color: 0x050507 })
      );
      semiMuzzleBore.rotation.x = Math.PI / 2;
      semiMuzzleBore.position.set(0, 0.215, 0.728);
      semiAutoGroup.add(semiMuzzleBore);

      // Animated Reciprocating Top Slide (blowback on shot + John Wick 2-hand slide rack on inspect!)
      const semiSlideGroup = new THREE.Group();
      const slideFront = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.118, 0.36), steelMat);
      slideFront.position.set(0, 0.232, 0.54);
      slideFront.castShadow = true;
      const slideRear = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.118, 0.24), steelMat);
      slideRear.position.set(0, 0.232, 0.075);
      slideRear.castShadow = true;
      // Left wall bridging across ejection port (keeps right-side ejection port cleanly OPEN so brass chamber gleams!)
      const slideLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.118, 0.19), steelMat);
      slideLeftWall.position.set(0.048, 0.232, 0.28);
      const slideTopBridge = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.026, 0.19), steelMat);
      slideTopBridge.position.set(0.035, 0.278, 0.28);
      semiSlideGroup.add(slideFront, slideRear, slideLeftWall, slideTopBridge);

      // Crisp tactical rear cocking serrations on both sides of slide
      for (let si = 0; si < 5; si++) {
        const sz = 0.015 + si * 0.032;
        [-0.066, 0.066].forEach((sx) => {
          const groove = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.078, 0.012), darkSteelMat);
          groove.position.set(sx, 0.232, sz);
          semiSlideGroup.add(groove);
        });
      }

      // Sleek racing/mafia accent stripe along slide sides (for Crimson & Gold pistols)
      const semiStripeMesh = new THREE.Group();
      [-0.066, 0.066].forEach((sx) => {
        const stBar = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.024, 0.42), crimsonAccentMat);
        stBar.position.set(sx, 0.238, 0.46);
        semiStripeMesh.add(stBar);
      });
      semiStripeMesh.visible = false;
      semiSlideGroup.add(semiStripeMesh);

      // Glowing neon cyan plasma energy rails along slide (for Laser Pistol!)
      const laserRailMat = new THREE.MeshStandardMaterial({
        color: 0x3ce8ff,
        emissive: 0x16c8ff,
        emissiveIntensity: 1.45,
        roughness: 0.15,
      });
      const laserRailMesh = new THREE.Group();
      [-0.067, 0.067].forEach((sx) => {
        const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.022, 0.46), laserRailMat);
        lBar.position.set(sx, 0.242, 0.45);
        laserRailMesh.add(lBar);
      });
      laserRailMesh.visible = false;
      semiSlideGroup.add(laserRailMesh);

      // Tritium night iron sights on semi-auto slide
      [-0.032, 0.032].forEach((sx) => {
        const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.026, 0.028), darkSteelMat);
        rPost.position.set(sx, 0.302, -0.02);
        const rGlow = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), new THREE.MeshBasicMaterial({ color: 0x6dffb3 }));
        rGlow.position.set(sx, 0.305, -0.035);
        semiSlideGroup.add(rPost, rGlow);
      });
      const semiFrontSight = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.042), darkSteelMat);
      semiFrontSight.position.set(0, 0.304, 0.69);
      const semiFrontDot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff6b6b }));
      semiFrontDot.position.set(0, 0.312, 0.67);
      semiSlideGroup.add(semiFrontSight, semiFrontDot);

      semiAutoGroup.add(semiSlideGroup);

      // Heavy Desert Eagle Compensator Muzzle Shroud (for Golden Deagle!)
      const deagleCompMesh = new THREE.Group();
      const dComp = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.145, 0.16), steelMat);
      dComp.position.set(0, 0.220, 0.78);
      const dVent1 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.022, 0.045), darkSteelMat);
      dVent1.position.set(0, 0.295, 0.76);
      const dVent2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.022, 0.045), darkSteelMat);
      dVent2.position.set(0, 0.295, 0.82);
      deagleCompMesh.add(dComp, dVent1, dVent2);
      deagleCompMesh.visible = false;
      semiAutoGroup.add(deagleCompMesh);

      root.add(semiAutoGroup);

      // Matte-black cylindrical tactical suppressor (aligned cleanly to Silenced 9mm muzzle!)
      const suppressorMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.50, 16),
        new THREE.MeshStandardMaterial({ color: 0x161922, metalness: 0.58, roughness: 0.38 })
      );
      suppressorMesh.rotation.x = Math.PI / 2;
      suppressorMesh.position.set(0, 0.215, 0.96);
      suppressorMesh.visible = false;
      root.add(suppressorMesh);

      // Under-barrel tactical laser sight unit + glowing cyan emitter lens (for Laser Pistol!)
      const laserTipMesh = new THREE.Group();
      const lHousing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.18), darkSteelMat);
      lHousing.position.set(0, 0.115, 0.56);
      const lLens = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), laserRailMat);
      lLens.position.set(0, 0.115, 0.655);
      laserTipMesh.add(lHousing, lLens);
      laserTipMesh.visible = false;
      root.add(laserTipMesh);

      return {
        root,
        isSemiAuto: false,
        revolverParts,
        semiAutoGroup,
        semiSlideGroup,
        semiStripeMesh,
        laserRailMesh,
        deagleCompMesh,
        cylinderSwingPivot,
        cylinderGroup,
        triggerPivot,
        hammerPivot,
        muzzleAnchor,
        muzzleFlash,
        muzzleLight,
        gripAnchor,
        steelMat,
        darkSteelMat,
        walnutMat,
        accentMat: crimsonAccentMat,
        suppressorMesh,
        laserTipMesh,
        colliderPoints,
      };
    }

    /**
     * Builds an articulated First-Person Mafia Cat Arm + Paw Rig.
     *  - Upper arm & forearm meshes (driven by 2-Bone IK each frame)
     *  - Pinstripe Mafia suit sleeve + crisp white French shirt cuff + gleaming gold cufflink
     *  - Furry cat wrist & plump paw palm with pink metacarpal toe bean pad
     *  - 4 articulated cat fingers/toes + opposable dewclaw thumb with miniature toe beans & retractable claws
     */
    _createFPSCatArmRig(avatarId, side = "right", cosmetics = null) {
      const THREE = this.THREE;
      const prof = window.PatiCat3D
        ? window.PatiCat3D.resolveProfile(avatarId, cosmetics)
        : (CAT_3D_COLORS[avatarId] || CAT_3D_COLORS.don_tekir);
      const furTex = window.PatiCat3D
        ? window.PatiCat3D.getFurTextures(THREE, prof)
        : this._getFurTextures(avatarId);
      const s = side === "right" ? 1 : -1;
      const outfitId = cosmetics && cosmetics.outfit ? cosmetics.outfit : "outfit-none";
      const accSet = new Set((cosmetics && cosmetics.acc) || []);

      const root = new THREE.Group();

      const suitMat = window.PatiCat3D
        ? window.PatiCat3D.getSuitMaterials(THREE, outfitId, this.textures.pinstripe).sleeve
        : new THREE.MeshStandardMaterial({
            map: this.textures.pinstripe,
            roughness: 0.72,
            metalness: 0.08,
          });
      const shirtMat = new THREE.MeshStandardMaterial({
        color: 0xf4f6f7,
        roughness: 0.55,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffd56b,
        metalness: 0.92,
        roughness: 0.18,
      });
      const isTuxedo = prof.pattern === "tuxedo";
      const furColor = prof.pawTip || (isTuxedo ? 0xf2f4f8 : (prof.furHex || prof.fur));
      const useSolidPaw = Boolean(prof.pawTip || isTuxedo);
      const furMat = new THREE.MeshStandardMaterial({
        color: useSolidPaw ? furColor : 0xffffff,
        map: useSolidPaw ? null : furTex.map,
        bumpMap: furTex.bumpMap,
        bumpScale: 0.0036,
        roughness: 0.84,
        metalness: 0.01,
      });
      const padMat = new THREE.MeshStandardMaterial({
        color: prof.pad || 0xe58a90,
        roughness: 0.42,
        metalness: 0.04,
      });
      const clawMat = new THREE.MeshStandardMaterial({
        color: 0xfef5e7,
        roughness: 0.25,
        metalness: 0.12,
      });

      // Upper Arm segment (aligned along +Z from 0..1; scaled dynamically to IK bone length)
      const upperArmPivot = new THREE.Group();
      const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 1.0, 14), suitMat);
      upperSleeve.rotation.x = Math.PI / 2;
      upperSleeve.position.z = 0.5;
      upperSleeve.castShadow = true;
      upperArmPivot.add(upperSleeve);
      root.add(upperArmPivot);

      // Elbow joint cap (smooth transition between upper arm & forearm)
      const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), suitMat);
      root.add(elbowCap);

      // Forearm segment (tailored Mafia sleeve + white shirt cuff + gold cufflink + furry wrist!)
      const forearmPivot = new THREE.Group();
      const lowerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.78, 14), suitMat);
      lowerSleeve.rotation.x = Math.PI / 2;
      lowerSleeve.position.z = 0.39;
      lowerSleeve.castShadow = true;
      forearmPivot.add(lowerSleeve);

      // Crisp white French shirt cuff peeking out near the wrist
      const shirtCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.098, 0.11, 14), shirtMat);
      shirtCuff.rotation.x = Math.PI / 2;
      shirtCuff.position.z = 0.80;
      forearmPivot.add(shirtCuff);

      // Gleaming gold cufflink on outer side of cuff (+X is left when looking along +Z, so outer right is -X)
      const cufflink = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 12), goldMat);
      cufflink.rotation.z = Math.PI / 2;
      cufflink.position.set(-s * 0.095, 0.01, 0.81);
      forearmPivot.add(cufflink);

      // Furry cat wrist emerging from cuff
      const wristFur = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.090, 0.18, 14), furMat);
      wristFur.rotation.x = Math.PI / 2;
      wristFur.position.z = 0.91;
      wristFur.castShadow = true;
      forearmPivot.add(wristFur);

      // 1-to-1 FPS Gold Wristwatch on left cat wrist when equipped!
      if (side === "left" && accSet.has("watch")) {
        const watchGroup = new THREE.Group();
        watchGroup.position.set(0, 0, 0.89);
        const wBand = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.017, 12, 26), goldMat);
        watchGroup.add(wBand);
        const wBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.028, 20), goldMat);
        wBezel.position.set(0, 0.092, 0);
        watchGroup.add(wBezel);
        const wDial = new THREE.Mesh(
          new THREE.CircleGeometry(0.044, 18),
          new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.25 })
        );
        wDial.rotation.x = -Math.PI / 2;
        wDial.position.set(0, 0.107, 0);
        watchGroup.add(wDial);
        const handMat = new THREE.MeshBasicMaterial({ color: 0x161922 });
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.002, 0.026), handMat);
        h1.position.set(0, 0.109, -0.008);
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.002, 0.006), handMat);
        h2.position.set(0.008, 0.109, 0);
        watchGroup.add(h1, h2);
        forearmPivot.add(watchGroup);
      }
      root.add(forearmPivot);

      // Articulated Cat Paw Group (origin = wrist joint, local +Z = forward toward fingertips, +Y = back of paw)
      const pawGroup = new THREE.Group();
      pawGroup.scale.setScalar(1.04); // Ergonomic plush feline paw proportions tailored to the walnut grip!

      // Seamless rounded wrist-to-palm bridge (no floating torus ring!)
      const wristBridge = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12), furMat);
      wristBridge.scale.set(1.0, 0.82, 1.15);
      wristBridge.position.set(0, 0.002, 0.012);
      pawGroup.add(wristBridge);

      // Plump feline metacarpal palm
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.104, 18, 14), furMat);
      palm.scale.set(1.06, 0.68, 1.20);
      palm.position.set(0, 0.004, 0.078);
      palm.castShadow = true;
      pawGroup.add(palm);

      // Cute heart-shaped Main Metacarpal Toe Bean Pad tucked cleanly on the palm underside
      const mainBeanGroup = new THREE.Group();
      mainBeanGroup.position.set(0, -0.062, 0.080);
      const mainBeanCenter = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), padMat);
      mainBeanCenter.scale.set(1.18, 0.36, 1.0);
      const mainBeanL = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), padMat);
      mainBeanL.scale.set(1.0, 0.36, 0.92);
      mainBeanL.position.set(-0.026, 0, -0.018);
      const mainBeanR = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), padMat);
      mainBeanR.scale.set(1.0, 0.36, 0.92);
      mainBeanR.position.set(0.026, 0, -0.018);
      mainBeanGroup.add(mainBeanCenter, mainBeanL, mainBeanR);
      pawGroup.add(mainBeanGroup);

      // 4 Articulated Cat Toes/Fingers (index, middle, ring, pinky)
      // Looking along +Z (wrist -> fingertips) with +Y dorsal up: +X is LEFT, -X is RIGHT.
      // For a RIGHT paw (s=+1), thumb & index are on the INNER/LEFT side (+X), pinky on OUTER/RIGHT (-X).
      const fingerSpecs = [
        { name: "index",  x:  s * 0.066, y: 0.010, z: 0.148, len1: 0.088, len2: 0.074, r: 0.029, splay:  s * 0.08 },
        { name: "middle", x:  s * 0.021, y: 0.014, z: 0.156, len1: 0.094, len2: 0.078, r: 0.031, splay:  s * 0.02 },
        { name: "ring",   x: -s * 0.024, y: 0.010, z: 0.150, len1: 0.088, len2: 0.072, r: 0.029, splay: -s * 0.04 },
        { name: "pinky",  x: -s * 0.066, y: 0.002, z: 0.136, len1: 0.076, len2: 0.062, r: 0.026, splay: -s * 0.10 },
      ];

      const fingers = [];
      fingerSpecs.forEach((spec) => {
        const basePivot = new THREE.Group();
        basePivot.position.set(spec.x, spec.y, spec.z);
        basePivot.rotation.y = spec.splay;

        const seg1 = new THREE.Mesh(
          new THREE.CapsuleGeometry(spec.r, spec.len1 * 0.65, 6, 10),
          furMat
        );
        seg1.rotation.x = Math.PI / 2;
        seg1.position.z = spec.len1 * 0.5;
        seg1.castShadow = true;
        basePivot.add(seg1);

        const tipPivot = new THREE.Group();
        tipPivot.position.set(0, 0, spec.len1);

        const seg2 = new THREE.Mesh(
          new THREE.CapsuleGeometry(spec.r * 0.92, spec.len2 * 0.55, 6, 10),
          furMat
        );
        seg2.rotation.x = Math.PI / 2;
        seg2.position.z = spec.len2 * 0.45;
        tipPivot.add(seg2);

        // Miniature pink toe bean on fingertip underside!
        const toeBean = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.72, 8, 8), padMat);
        toeBean.scale.set(1.0, 0.55, 1.15);
        toeBean.position.set(0, -spec.r * 0.78, spec.len2 * 0.58);
        tipPivot.add(toeBean);

        // Retractable curved pearlescent cat claw!
        const claw = new THREE.Mesh(new THREE.ConeGeometry(spec.r * 0.32, 0.056, 6), clawMat);
        claw.rotation.x = Math.PI / 2 + 0.42;
        claw.position.set(0, -0.004, spec.len2 * 0.85);
        tipPivot.add(claw);

        basePivot.add(tipPivot);
        pawGroup.add(basePivot);

        fingers.push({ name: spec.name, basePivot, tipPivot, claw, spec });
      });

      // Opposable Dewclaw Thumb (inner side +s*X, wraps over top-left of revolver grip)
      const thumbBase = new THREE.Group();
      thumbBase.position.set(s * 0.092, -0.012, 0.072);
      thumbBase.rotation.y = s * 0.52;
      thumbBase.rotation.z = -s * 0.30;
      const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.030, 0.068, 6, 10), furMat);
      thumbSeg.rotation.x = Math.PI / 2;
      thumbSeg.position.z = 0.045;
      const thumbBean = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), padMat);
      thumbBean.scale.set(1, 0.55, 1.1);
      thumbBean.position.set(0, -0.022, 0.065);
      const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.042, 6), clawMat);
      thumbClaw.rotation.x = Math.PI / 2 + 0.35;
      thumbClaw.position.set(0, -0.004, 0.088);
      thumbBase.add(thumbSeg, thumbBean, thumbClaw);
      pawGroup.add(thumbBase);

      root.add(pawGroup);

      return {
        root,
        side,
        avatarId,
        upperArmPivot,
        elbowCap,
        forearmPivot,
        pawGroup,
        fingers,
        thumbBase,
        thumbClaw,
        upperLen: 1.75,
        lowerLen: 1.65,
      };
    }

    _poseCatPawFingers(armRig, gripAmount, triggerAmount, clawExtend, splayAmount = 0) {
      const s = armRig.side === "right" ? 1 : -1;
      armRig.fingers.forEach((f, idx) => {
        if (f.name === "index") {
          // Index toe extends cleanly toward brass trigger and curls right onto it!
          const baseCurl = 0.16 + gripAmount * 0.34 + triggerAmount * 0.36 - splayAmount * 0.25;
          const tipCurl = 0.14 + gripAmount * 0.68 + triggerAmount * 0.48 - splayAmount * 0.20;
          f.basePivot.rotation.x = baseCurl;
          f.tipPivot.rotation.x = tipCurl;
        } else {
          // Middle, ring, pinky wrap tightly & flush around the curved walnut grip
          const curlBoost = 1 + (idx - 1) * 0.05;
          const baseCurl = (0.24 + gripAmount * 0.96 - splayAmount * 0.35) * curlBoost;
          const tipCurl = (0.20 + gripAmount * 1.12 - splayAmount * 0.26) * curlBoost;
          f.basePivot.rotation.x = baseCurl;
          f.tipPivot.rotation.x = tipCurl;
        }
        f.basePivot.rotation.y = f.spec.splay * (1 + splayAmount * 1.1 - gripAmount * 0.65);
        // Retractable claws slide forward when grabbing/shooting
        const ext = Math.max(0, Math.min(1, clawExtend));
        f.claw.position.z = f.spec.len2 * (0.58 + ext * 0.34);
        f.claw.scale.setScalar(0.50 + ext * 0.52);
      });

      // Thumb wraps snugly over the upper backstrap/side of the walnut grip
      armRig.thumbBase.rotation.x = 0.22 + gripAmount * 0.78 - splayAmount * 0.25;
      armRig.thumbBase.rotation.y = s * (0.48 - gripAmount * 0.36 + splayAmount * 0.30);
      const ext = Math.max(0, Math.min(1, clawExtend));
      armRig.thumbClaw.position.z = 0.064 + ext * 0.028;
      armRig.thumbClaw.scale.setScalar(0.50 + ext * 0.50);
    }

    _applyTwoBoneIK(armRig, shoulderWorld, wristWorld, pawQuatWorld, poleDirWorld) {
      const THREE = this.THREE;
      const { elbow, wrist } = this.Phys.solveTwoBoneIK(
        THREE,
        shoulderWorld,
        wristWorld,
        poleDirWorld,
        armRig.upperLen,
        armRig.lowerLen
      );

      // Position & orient upper arm from shoulder -> elbow
      const upperVec = elbow.clone().sub(shoulderWorld);
      const upperDist = Math.max(0.05, upperVec.length());
      armRig.upperArmPivot.position.copy(shoulderWorld);
      armRig.upperArmPivot.lookAt(elbow);
      armRig.upperArmPivot.scale.set(1, 1, upperDist);

      armRig.elbowCap.position.copy(elbow);

      // Position & orient forearm from elbow -> wrist
      const lowerVec = wrist.clone().sub(elbow);
      const lowerDist = Math.max(0.05, lowerVec.length());
      armRig.forearmPivot.position.copy(elbow);
      armRig.forearmPivot.lookAt(wrist);
      armRig.forearmPivot.scale.set(1, 1, lowerDist);

      // Place sculpted cat paw right at the wrist joint
      armRig.pawGroup.position.copy(wrist);
      armRig.pawGroup.quaternion.copy(pawQuatWorld);
    }

    _initFPSViewmodelAndPhysics() {
      const THREE = this.THREE;
      const Phys = this.Phys;

      this.heroGun = this._createHeroRevolver();
      // Raycast hitbox on hero revolver so clicking it on the table opens Physics Inspection!
      this.heroGunHitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.55, 1.35),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      this.heroGunHitbox.position.set(0, 0.14, 0.36);
      this.heroGunHitbox.userData = { kind: "hero_gun" };
      this.heroGun.root.add(this.heroGunHitbox);
      this.fpsGroup.add(this.heroGun.root);

      // Build both Mafia cat arms (rebuilt automatically if player's avatar changes)
      this.rightArmRig = this._createFPSCatArmRig(this.myAvatarId, "right");
      this.leftArmRig = this._createFPSCatArmRig(this.myAvatarId, "left");
      this.fpsGroup.add(this.rightArmRig.root);
      this.fpsGroup.add(this.leftArmRig.root);

      // Dedicated RIGHT-FRONT zone for the player's revolver on the enlarged table
      this.tableGunRestPos = new THREE.Vector3(1.62, 0.21, 5.48);
      this.tableGunRestQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.0, -2.52, Math.PI / 2, "YXZ") // Lying cleanly on right side, grip toward right paw!
      );

      // 6-DOF RigidBody3D for hero revolver when resting or dropped onto the table
      this.heroGunBody = new Phys.RigidBody3D(THREE, {
        position: this.tableGunRestPos.clone(),
        quaternion: this.tableGunRestQuat.clone(),
        feltRadius: 6.80,
        rimMajorRadius: 7.32,
        mass: 1.15,
        inertia: { x: 0.08, y: 0.14, z: 0.055 },
        restitution: 0.24,
        friction: 0.74,
        linearDamping: 0.9,
        angularDamping: 2.5,
        colliders: this.heroGun.colliderPoints,
        onImpact: (speed, isRim) => {
          if (window.patiAudio && window.patiAudio.playGunDrop) {
            window.patiAudio.playGunDrop(speed, isRim);
          }
        },
      });
      // Let physics settle cleanly onto exact felt contact height
      for (let i = 0; i < 40; i++) this.heroGunBody.step(0.016);
      this.heroGun.root.position.copy(this.heroGunBody.position);
      this.heroGun.root.quaternion.copy(this.heroGunBody.quaternion);

      // Held Revolver 2nd-order Spring-Damper Physics
      this.gunPosSpring = new Phys.SpringVector3(THREE, this.heroGunBody.position, 28, 0.74);
      this.gunQuatSpring = new Phys.SpringQuaternion(THREE, this.heroGunBody.quaternion, 26, 0.70);

      // Paw Spring-Dampers (framing the Role Card, BANG/CLICK cards & Revolver cleanly on the enlarged table!)
      this.rightPawRestPos = new THREE.Vector3(1.92, 0.34, 6.50);
      this.leftPawRestPos = new THREE.Vector3(-1.96, 0.34, 6.50);
      this.rightPawPosSpring = new Phys.SpringVector3(THREE, this.rightPawRestPos, 24, 0.78);
      this.rightPawQuatSpring = new Phys.SpringQuaternion(THREE, new THREE.Quaternion(), 22, 0.76);
      this.leftPawPosSpring = new Phys.SpringVector3(THREE, this.leftPawRestPos, 16, 0.82);
      this.leftPawQuatSpring = new Phys.SpringQuaternion(THREE, new THREE.Quaternion(), 16, 0.82);

      // Articulation Springs
      this.gripSpring = new Phys.SpringValue(0, 32, 0.72);
      this.splaySpring = new Phys.SpringValue(0, 26, 0.75);
      this.triggerSpring = new Phys.SpringValue(0, 38, 0.65);
      this.hammerSpring = new Phys.SpringValue(0, 34, 0.62);
      this.clawSpring = new Phys.SpringValue(0.15, 22, 0.72);
      this.cylinderAngleSpring = new Phys.SpringValue(0, 24, 0.65);
      this.cylinderTargetAngle = 0;

      // Gun State Machine: "ON_TABLE" | "DRAW_REACH" | "DRAW_SNATCH" | "AIMING"
      this.fpsGunState = "ON_TABLE";
      this.drawStateTimer = 0;
      this.muzzleFlashTimer = 0;
      this.liveAimWorldPoint = new THREE.Vector3(0, 1.45, -4.5);
      this.aimYawSpring = new Phys.SpringValue(0, 18, 0.82);
      this.aimPitchSpring = new Phys.SpringValue(0, 18, 0.82);
      this.bulletTapTimer = 0;
    }

    _ensureFPSArmAvatar(avatarId, cosmetics = null) {
      const cosSig = cosmetics ? JSON.stringify({ f: cosmetics.fur, o: cosmetics.outfit, a: cosmetics.acc }) : "";
      if (!avatarId || (avatarId === this.myAvatarId && cosSig === this.myFpsCosSig)) return;
      this.myAvatarId = avatarId;
      this.myFpsCosSig = cosSig;
      if (this.rightArmRig) this.fpsGroup.remove(this.rightArmRig.root);
      if (this.leftArmRig) this.fpsGroup.remove(this.leftArmRig.root);
      this.rightArmRig = this._createFPSCatArmRig(avatarId, "right", cosmetics);
      this.leftArmRig = this._createFPSCatArmRig(avatarId, "left", cosmetics);
      this.fpsGroup.add(this.rightArmRig.root);
      this.fpsGroup.add(this.leftArmRig.root);
    }

    /** Spawn a crisp golden-amber draw sparkle & ring pulse on the felt when snatching the revolver! */
    _spawnDrawBurstFX(worldPos) {
      const THREE = this.THREE;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.32, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd86b,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(worldPos.x, 0.135, worldPos.z);
      this.fxGroup.add(ring);
      this.drawBurstRings.push({ mesh: ring, life: 0.38, maxLife: 0.38 });

      // Crisp golden glint motes lifting off the felt with the gun!
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const mote = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.042, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe484 : 0xffffff })
        );
        mote.position.set(worldPos.x + Math.cos(a) * 0.18, worldPos.y + 0.08, worldPos.z + Math.sin(a) * 0.18);
        const vel = new THREE.Vector3(Math.cos(a) * 1.4, 2.2 + Math.random() * 1.4, Math.sin(a) * 1.4);
        this.fxGroup.add(mote);
        this.fxParticles.push({ mesh: mote, vel, life: 0.42 });
      }
    }

    /**
     * Trigger cinematic automatic physics-driven table grab -> lift -> aim sequence!
     */
    triggerDrawFromTable(fast = false) {
      if (this.fpsGunState === "AIMING" || this.fpsGunState === "DRAW_SNATCH") return;
      this.fpsGunState = "DRAW_REACH";
      this.drawStateTimer = 0;
      this.rightPawPosSpring.omega = fast ? 38 : 30;
      this.rightPawPosSpring.zeta = 0.72;
      this.splaySpring.target = 1.0;
      this.clawSpring.target = 0.78;
      this.gripSpring.target = 0.0;
    }

    /**
     * Release the revolver smoothly back onto the emerald felt using pure 6-DOF rigid-body physics!
     */
    triggerDropToTable(tossHard = false) {
      if (this.fpsGunState === "ON_TABLE") return;

      const THREE = this.THREE;
      // Compute hand release velocity toward table resting spot
      const releasePos = this.heroGun.root.position.clone();
      const targetSpot = this.tableGunRestPos.clone();
      // Gently bias drop position toward front-right felt zone so it never lands off-table
      const dropStart = releasePos.clone().lerp(new THREE.Vector3(targetSpot.x, 0.72, targetSpot.z), 0.58);
      dropStart.y = Math.max(0.55, Math.min(1.15, dropStart.y));

      const toRest = targetSpot.clone().sub(dropStart);
      const releaseVel = new THREE.Vector3(
        toRest.x * 2.1 + (Math.random() - 0.5) * 0.35,
        tossHard ? -2.2 : -1.0,
        toRest.z * 2.1 + (Math.random() - 0.5) * 0.35
      );

      // Start angled slightly on its side so the multi-point rigid body tumbles & settles naturally!
      const dropQuat = this.tableGunRestQuat.clone();
      const tiltNoise = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.4)
      );
      dropQuat.multiply(tiltNoise);

      const angVel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.5) * 3.8,
        (tossHard ? 5.5 : 2.8) * (Math.random() > 0.5 ? 1 : -1)
      );

      this.heroGunBody.setPose(dropStart, dropQuat, releaseVel, angVel);
      this.fpsGunState = "ON_TABLE";
      this.drawStateTimer = 0;

      // Paw springs back open & relaxes onto felt
      this.gripSpring.target = 0.0;
      this.splaySpring.target = 0.25;
      this.clawSpring.target = 0.12;
      this.hammerSpring.target = 0.0;
      this.triggerSpring.target = 0.0;
      this.rightPawPosSpring.snap(dropStart.clone().add(new THREE.Vector3(0.18, 0.15, 0.25)));
      this.rightPawPosSpring.impulse(new THREE.Vector3(0.6, 0.5, 0.8));
    }

    setCameraMode(mode) {
      const next = mode === "orbit" ? "orbit" : "fps";
      if (this.cameraMode === next) return;
      this.cameraMode = next;
      localStorage.setItem("pati_cam_mode", next);
      this.camera.fov = next === "fps" ? this.fpsFov : 42;
      this.camera.updateProjectionMatrix();
      this._applyFPSVisibility();
      this._updateCameraPosition(true, 0.016);
      this._notifyModeChange();
    }

    toggleCameraMode() {
      this.setCameraMode(this.cameraMode === "fps" ? "orbit" : "fps");
    }

    _notifyModeChange() {
      if (this.callbacks.onCameraModeChange) {
        this.callbacks.onCameraModeChange({
          mode: this.cameraMode,
          gunState: this.fpsGunState,
        });
      }
    }

    _applyFPSVisibility() {
      const isFPS = this.cameraMode === "fps";
      this.fpsGroup.visible = isFPS;
      if (this.leftArmRig && this.leftArmRig.root) {
        // 2nd wound: our own left arm is severed in FPS view (restored cleanly if healed via Medkit!)
        this.leftArmRig.root.visible = this.myWounds < 2;
      }
      this.beamGroup.visible = !isFPS; // No neon laser beams in FPS mode — pure natural revolver aiming!

      // Hide viewer's own tabletop figurine in FPS mode so we don't clip inside our own cat head
      for (const [pid, entry] of this.playerMeshes.entries()) {
        if (pid === this.viewerId) {
          entry.root.visible = !isFPS;
        } else {
          entry.root.visible = true;
        }
      }
    }

    // ------------------------------------------------------------------
    // Sculpted High-Detail 3D Mafia Cats (Expressive Faces, Whiskers, Inner Ears, Paws & Swishing Tails!)
    // ------------------------------------------------------------------

    _createCatFigurine(avatarId, cosmetics = null, isKing = false) {
      if (window.PatiCat3D) {
        return window.PatiCat3D.createMafiaCat(this.THREE, {
          avatarId,
          cosmetics,
          isKing,
          mode: "table",
          pinstripeTex: this.textures.pinstripe,
          walnutTex: this.textures.walnut,
        });
      }
      const THREE = this.THREE;
      const prof = CAT_3D_COLORS[avatarId] || CAT_3D_COLORS.don_tekir;
      const furTex = this._getFurTextures(avatarId);

      const root = new THREE.Group();
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      // Selection / Target ring on table felt directly in front of the cat's chair!
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe8b959,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      });
      const hitRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.02, 36), ringMat);
      hitRing.rotation.x = -Math.PI / 2;
      hitRing.position.set(0, 0.12, 2.05);
      root.add(hitRing);

      // Materials
      const furMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: furTex.map,
        bumpMap: furTex.bumpMap,
        bumpScale: 0.0035,
        roughness: 0.82,
        metalness: 0.02,
      });
      const maskMat = new THREE.MeshStandardMaterial({
        color: prof.mask || prof.stripe || prof.fur,
        roughness: 0.84,
      });
      const creamMuzzleMat = new THREE.MeshStandardMaterial({
        color: avatarId === "madam_siyam" ? 0x5d4037 : avatarId === "kara_pence" || avatarId === "gece_golgesi" ? 0x3b4854 : 0xfff3e4,
        roughness: 0.82,
      });
      const innerEarMat = new THREE.MeshStandardMaterial({
        color: prof.pad || 0xf09da4,
        roughness: 0.55,
      });
      const outfitId = cosmetics && cosmetics.outfit ? cosmetics.outfit : "outfit-none";
      const suitMat =
        outfitId === "leather"
          ? new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.28, metalness: 0.26 })
          : outfitId === "varsity"
          ? new THREE.MeshStandardMaterial({ color: 0x172f66, roughness: 0.56, metalness: 0.1 })
          : new THREE.MeshStandardMaterial({
              map: this.textures.pinstripe,
              roughness: 0.62,
              metalness: 0.08,
            });
      const lapelMat = new THREE.MeshStandardMaterial({
        color: 0x12131c,
        roughness: 0.45,
        metalness: 0.12,
      });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.5 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd56b, metalness: 0.86, roughness: 0.2 });
      const accentMat = new THREE.MeshStandardMaterial({ color: prof.accent, roughness: 0.36, metalness: 0.12 });

      // ================================================================
      // SCULPTED 3D VELVET SALON POKER CHAIR — OR GOLDEN ROYAL THRONE (KRAL KOLTUĞU) FOR PREVIOUS WINNER!
      // ================================================================
      const chairGroup = new THREE.Group();
      const chairWoodMat = new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.36, metalness: 0.16 });
      const throneGoldMat = new THREE.MeshStandardMaterial({
        color: 0xf7c948,
        emissive: 0x6b4506,
        emissiveIntensity: 0.24,
        metalness: 0.88,
        roughness: 0.18,
      });
      const throneVelvetMat = new THREE.MeshStandardMaterial({
        color: 0x7a0d1c,
        emissive: 0x240207,
        emissiveIntensity: 0.18,
        roughness: 0.78,
        metalness: 0.06,
      });
      const chairVelvetMat = isKing
        ? throneVelvetMat
        : new THREE.MeshStandardMaterial({ color: 0x8a1c2d, roughness: 0.82, metalness: 0.04 });
      const frameMat = isKing ? throneGoldMat : chairWoodMat;

      // 4 turned legs standing firmly on the parquet floor (y = -2.2 up to seat y = -0.35)
      [[-0.64, -0.58], [0.64, -0.58], [-0.64, 0.56], [0.64, 0.56]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(isKing ? 0.088 : 0.075, isKing ? 0.068 : 0.055, 1.92, 12),
          frameMat
        );
        leg.position.set(lx, -1.24, lz);
        leg.castShadow = true;
        chairGroup.add(leg);
        const footCap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.14, 10), goldMat);
        footCap.position.set(lx, -2.14, lz);
        chairGroup.add(footCap);
      });

      // Carved seat frame + plush crimson velvet cushion
      const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(isKing ? 1.72 : 1.56, isKing ? 0.20 : 0.16, isKing ? 1.54 : 1.44), frameMat);
      seatFrame.position.set(0, -0.26, -0.02);
      seatFrame.castShadow = true;
      seatFrame.receiveShadow = true;
      const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(isKing ? 1.52 : 1.42, 0.22, isKing ? 1.38 : 1.32), chairVelvetMat);
      seatCushion.position.set(0, -0.10, 0.0);
      seatCushion.castShadow = true;
      seatCushion.receiveShadow = true;
      chairGroup.add(seatFrame, seatCushion);

      if (isKing) {
        // 👑 GRAND 3D ROYAL THRONE (KRAL KOLTUĞU) FOR THE REIGNING CHAMPION!
        const backFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.38, 0.20), throneGoldMat);
        backFrame.position.set(0, 1.04, -0.70);
        backFrame.rotation.x = -0.07;
        backFrame.castShadow = true;
        const backCushion = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.08, 0.16), throneVelvetMat);
        backCushion.position.set(0, 1.04, -0.60);
        backCushion.rotation.x = -0.07;

        // Tall gilded arched throne crest
        const backCrownArch = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.20, 24, 1, false, 0, Math.PI), throneGoldMat);
        backCrownArch.rotation.z = Math.PI / 2;
        backCrownArch.rotation.y = Math.PI / 2;
        backCrownArch.scale.set(1, 0.56, 1);
        backCrownArch.position.set(0, 2.20, -0.78);
        const archVelvet = new THREE.Mesh(new THREE.CylinderGeometry(0.71, 0.71, 0.18, 22, 1, false, 0, Math.PI), throneVelvetMat);
        archVelvet.rotation.z = Math.PI / 2;
        archVelvet.rotation.y = Math.PI / 2;
        archVelvet.scale.set(1, 0.54, 1);
        archVelvet.position.set(0, 2.18, -0.71);

        // Tufted gold diamond studs across the crimson velvet throne backrest
        [
          [-0.42, 1.72], [0.0, 1.88], [0.42, 1.72],
          [-0.42, 1.24], [0.0, 1.40], [0.42, 1.24],
          [-0.42, 0.78], [0.42, 0.78],
        ].forEach(([tx, ty]) => {
          const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), throneGoldMat);
          stud.scale.set(1, 1, 0.5);
          stud.position.set(tx, ty, -0.52);
          chairGroup.add(stud);
        });

        // Side gilded throne pillars + royal orb finials
        [-0.86, 0.86].forEach((px) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 2.48, 12), throneGoldMat);
          pillar.position.set(px, 1.02, -0.70);
          pillar.rotation.x = -0.07;
          pillar.castShadow = true;
          const orbFinial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), throneGoldMat);
          orbFinial.position.set(px, 2.28, -0.78);
          const orbTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), throneGoldMat);
          orbTip.position.set(px, 2.46, -0.79);
          chairGroup.add(pillar, orbFinial, orbTip);
        });

        // Sculpted Royal Crown Crest perched atop the throne backrest!
        const crestGroup = new THREE.Group();
        crestGroup.position.set(0, 2.66, -0.82);
        const crestBand = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.12), throneGoldMat);
        crestGroup.add(crestBand);
        const rubyGemMat = new THREE.MeshStandardMaterial({
          color: 0xff2947,
          emissive: 0xb00a24,
          emissiveIntensity: 0.65,
          roughness: 0.12,
          metalness: 0.35,
        });
        [-0.30, -0.15, 0, 0.15, 0.30].forEach((cx, ci) => {
          const h = ci === 2 ? 0.38 : ci === 1 || ci === 3 ? 0.28 : 0.22;
          const tine = new THREE.Mesh(new THREE.ConeGeometry(0.065, h, 4), throneGoldMat);
          tine.position.set(cx, 0.06 + h * 0.5, 0);
          const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.18 }));
          pearl.position.set(cx, 0.08 + h, 0);
          crestGroup.add(tine, pearl);
        });
        const centerRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), rubyGemMat);
        centerRuby.position.set(0, 0.02, 0.07);
        crestGroup.add(centerRuby);

        // Subtle golden royal floor ring under the throne
        const throneBaseRing = new THREE.Mesh(
          new THREE.RingGeometry(0.86, 1.04, 32),
          new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        throneBaseRing.rotation.x = -Math.PI / 2;
        throneBaseRing.position.y = -2.18;

        chairGroup.add(backFrame, backCushion, backCrownArch, archVelvet, crestGroup, throneBaseRing);

        // Gilded royal armrests with plush velvet top pads & golden front lion-orb knobs
        [-0.82, 0.82].forEach((ax) => {
          const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.24), throneGoldMat);
          armRail.position.set(ax, 0.38, -0.06);
          armRail.castShadow = true;
          const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.88), throneVelvetMat);
          armPad.position.set(ax, 0.47, -0.10);
          const armOrb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), throneGoldMat);
          armOrb.position.set(ax, 0.40, 0.56);
          const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.62, 10), throneGoldMat);
          armPost.position.set(ax, 0.06, 0.44);
          chairGroup.add(armRail, armPad, armOrb, armPost);
        });
      } else {
        // Classic High-backed gilded mahogany & crimson-velvet salon chair backrest
        const backFrame = new THREE.Mesh(new THREE.BoxGeometry(1.54, 1.72, 0.16), chairWoodMat);
        backFrame.position.set(0, 0.72, -0.68);
        backFrame.rotation.x = -0.09;
        backFrame.castShadow = true;
        const backCushion = new THREE.Mesh(new THREE.BoxGeometry(1.30, 1.46, 0.14), chairVelvetMat);
        backCushion.position.set(0, 0.74, -0.61);
        backCushion.rotation.x = -0.09;
        const backCrownArch = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.16, 20, 1, false, 0, Math.PI), chairWoodMat);
        backCrownArch.rotation.z = Math.PI / 2;
        backCrownArch.rotation.y = Math.PI / 2;
        backCrownArch.scale.set(1, 0.42, 1);
        backCrownArch.position.set(0, 1.56, -0.76);
        const backGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.055, 0.08), goldMat);
        backGoldTrim.position.set(0, 1.50, -0.68);
        chairGroup.add(backFrame, backCushion, backCrownArch, backGoldTrim);

        // Sculpted wooden armrests + vertical supports
        [-0.74, 0.74].forEach((ax) => {
          const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 1.16), chairWoodMat);
          armRail.position.set(ax, 0.34, -0.08);
          armRail.castShadow = true;
          const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.56, 8), chairWoodMat);
          armPost.position.set(ax, 0.04, 0.40);
          chairGroup.add(armRail, armPost);
        });
      }
      root.add(chairGroup);

      // Tailored Mafia Suit Torso (seated cleanly on the crimson velvet chair cushion!)
      const lowerCoat = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.64, 0.78, 22), suitMat);
      lowerCoat.position.y = 0.36;
      lowerCoat.castShadow = true;
      const upperChest = new THREE.Mesh(new THREE.SphereGeometry(0.54, 20, 16), suitMat);
      upperChest.scale.set(1.12, 0.88, 0.82);
      upperChest.position.y = 0.92;
      upperChest.castShadow = true;
      bodyGroup.add(lowerCoat, upperChest);

      // Crisp White Dress Shirt V-front + Collars + Sculpted Lapels
      const shirtV = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.05, 0.52, 6), shirtMat);
      shirtV.scale.set(1.1, 1.0, 0.45);
      shirtV.position.set(0, 0.94, 0.39);
      bodyGroup.add(shirtV);

      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.08), lapelMat);
        lapel.position.set(side * 0.18, 0.95, 0.41);
        lapel.rotation.z = -side * 0.30;
        lapel.rotation.y = side * 0.28;
        bodyGroup.add(lapel);
      });

      // Silk Pocket Square & Gold Suit Button
      const pocketSq = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.11, 3), accentMat);
      pocketSq.position.set(0.32, 0.96, 0.40);
      pocketSq.rotation.z = -0.22;
      const suitBtn = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), goldMat);
      suitBtn.position.set(0, 0.66, 0.48);
      bodyGroup.add(pocketSq, suitBtn);

      // Classy Silk Bowtie
      const tieCenter = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), accentMat);
      tieCenter.position.set(0, 1.18, 0.45);
      const tieL = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.20, 5), accentMat);
      tieL.rotation.z = -Math.PI / 2;
      tieL.position.set(-0.11, 1.18, 0.45);
      const tieR = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.20, 5), accentMat);
      tieR.rotation.z = Math.PI / 2;
      tieR.position.set(0.11, 1.18, 0.45);
      bodyGroup.add(tieCenter, tieL, tieR);

      // Furry Cat Neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.24, 16), furMat);
      neck.position.y = 1.26;
      bodyGroup.add(neck);

      // Sculpted Left Mafia Cat Arm (resting stylishly forward with white cuff & furry cat paw!)
      const leftArmGroup = new THREE.Group();
      leftArmGroup.position.set(-0.56, 1.06, 0.05);
      const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), suitMat);
      const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.44, 6, 12), suitMat);
      leftSleeve.position.set(-0.08, -0.24, 0.16);
      leftSleeve.rotation.x = 0.52;
      leftSleeve.rotation.z = -0.18;
      leftSleeve.castShadow = true;
      const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.08, 12), shirtMat);
      leftCuff.position.set(-0.12, -0.44, 0.30);
      leftCuff.rotation.x = 0.52;
      const leftPaw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), avatarId === "madam_siyam" ? maskMat : furMat);
      leftPaw.scale.set(1.05, 0.72, 1.22);
      leftPaw.position.set(-0.13, -0.52, 0.38);
      leftPaw.castShadow = true;
      leftArmGroup.add(leftShoulder, leftSleeve, leftCuff, leftPaw);
      bodyGroup.add(leftArmGroup);

      // Sculpted Right Shoulder (paired with the drawing gun arm)
      const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), suitMat);
      rightShoulder.position.set(0.56, 1.06, 0.05);
      bodyGroup.add(rightShoulder);

      // Graceful Curved Furry Cat Tail:
      // 1) Base segment routes cleanly out through the open side gap under the armrest
      //    (above seat y=0.00, below armRail y=0.285, ahead of backFrame z=-0.54, behind armPost z=+0.34).
      // 2) Swishing outer tail pivots OUTSIDE the chair (x=+0.96 > armRail x=+0.81), so wagging never clips!
      const tailMat = avatarId === "madam_siyam" ? maskMat : furMat;
      const tailBaseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.44, 0.14, -0.22),
        new THREE.Vector3(0.68, 0.14, -0.18),
        new THREE.Vector3(0.96, 0.15, -0.14),
      ]);
      const tailBaseMesh = new THREE.Mesh(new THREE.TubeGeometry(tailBaseCurve, 12, 0.074, 10, false), tailMat);
      tailBaseMesh.castShadow = true;
      const tailJoint = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), tailMat);
      tailJoint.position.set(0.96, 0.15, -0.14);
      bodyGroup.add(tailBaseMesh, tailJoint);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0.96, 0.15, -0.14);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.00, 0.00, 0.00),
        new THREE.Vector3(0.18, 0.15, 0.02),
        new THREE.Vector3(0.28, 0.54, 0.06),
        new THREE.Vector3(0.20, 0.94, 0.14),
        new THREE.Vector3(0.08, 1.14, 0.22),
      ]);
      const tailGeo = new THREE.TubeGeometry(tailCurve, 22, 0.074, 10, false);
      const tailMesh = new THREE.Mesh(tailGeo, tailMat);
      tailMesh.castShadow = true;
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.080, 10, 8), tailMat);
      tailTip.position.set(0.08, 1.14, 0.22);
      tailPivot.add(tailMesh, tailTip);
      bodyGroup.add(tailPivot);

      // Cartoon Golden Dizzy Stars (ONLY visible when knocked out / eliminated — clearly distinct from ducking!)
      const dizzyStars = new THREE.Group();
      dizzyStars.position.set(0, 2.55, 0.08);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
        star.scale.set(1, 0.45, 1);
        star.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
        dizzyStars.add(star);
      }
      dizzyStars.visible = false;
      bodyGroup.add(dizzyStars);

      // ================================================================
      // SCULPTED EXPRESSIVE FELINE HEAD GROUP (Real Cat Anatomy!)
      // ================================================================
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.72, 0.02);
      bodyGroup.add(headGroup);

      // Main Cranium (slightly wider feline skull silhouette)
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.56, 26, 20), furMat);
      cranium.scale.set(1.08, 0.92, 0.98);
      cranium.castShadow = true;
      headGroup.add(cranium);

      // Plump Furry Cat Cheeks (gives the unmistakable cute & charismatic feline face shape!)
      [-1, 1].forEach((side) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 14), furMat);
        cheek.scale.set(1.18, 0.82, 0.92);
        cheek.position.set(side * 0.34, -0.16, 0.22);
        cheek.castShadow = true;
        headGroup.add(cheek);

        // Soft cheek fur tufts flaring subtly outward!
        const cheekTuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 5), furMat);
        cheekTuft.position.set(side * 0.59, -0.16, 0.08);
        cheekTuft.rotation.z = -side * 1.32;
        cheekTuft.rotation.y = side * 0.25;
        headGroup.add(cheekTuft);
      });

      // Siamese Chocolate Face Mask (for Madam Siyam)
      if (avatarId === "madam_siyam") {
        const mask = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), maskMat);
        mask.scale.set(1.12, 0.84, 0.65);
        mask.position.set(0, -0.05, 0.36);
        headGroup.add(mask);
      }

      // Forehead Tabby Stripes (cute classic feline "M" forehead bars!)
      if (["don_tekir", "biyikli_sarman", "cizgili_boncuk"].includes(avatarId)) {
        const stripeMat = new THREE.MeshStandardMaterial({ color: prof.stripe, roughness: 0.85 });
        [-0.14, 0, 0.14].forEach((sx, i) => {
          const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.14 - Math.abs(i - 1) * 0.03, 4, 8), stripeMat);
          bar.position.set(sx, 0.32, 0.44 - Math.abs(sx) * 0.35);
          bar.rotation.x = -0.45;
          bar.rotation.z = sx * 0.9;
          headGroup.add(bar);
        });
      }

      // Plump Feline Muzzle Whisker Pads + Chin + Glossy Triangular Cat Nose + Cute Smile!
      [-1, 1].forEach((side) => {
        const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), creamMuzzleMat);
        muzzlePad.scale.set(1.12, 0.88, 0.96);
        muzzlePad.position.set(side * 0.135, -0.17, 0.49);
        headGroup.add(muzzlePad);
      });
      const chin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), creamMuzzleMat);
      chin.scale.set(1.15, 0.72, 0.85);
      chin.position.set(0, -0.29, 0.46);
      headGroup.add(chin);

      // Glossy Triangular Cat Nose
      const noseMat = new THREE.MeshStandardMaterial({
        color: avatarId === "madam_siyam" || avatarId === "kara_pence" || avatarId === "gece_golgesi" ? 0x2b2226 : 0xf08088,
        roughness: 0.22,
        metalness: 0.12,
      });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.095, 3), noseMat);
      nose.rotation.x = Math.PI + 0.15;
      nose.position.set(0, -0.09, 0.62);
      headGroup.add(nose);

      // 6 Sleek Tapered Cat Whiskers (3 on each cheek pad!)
      const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xfefaf4, roughness: 0.4 });
      [-1, 1].forEach((side) => {
        [-0.04, 0, 0.04].forEach((wy, idx) => {
          const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.011, 0.44, 6), whiskerMat);
          wMesh.rotation.z = Math.PI / 2 - side * (idx - 1) * 0.16;
          wMesh.rotation.y = -side * 0.22;
          wMesh.position.set(side * 0.36, -0.16 + wy, 0.50);
          headGroup.add(wMesh);
        });
      });

      // Sculpted Pointy Cat Ears (stored so hats fold ears cleanly & earring attaches directly!)
      const earPivots = {};
      [-1, 1].forEach((side) => {
        const earPivot = new THREE.Group();
        earPivot.position.set(side * 0.37, 0.42, 0.04);
        earPivot.rotation.z = -side * 0.28;
        earPivot.rotation.x = 0.12;
        earPivot.rotation.y = side * 0.18;

        const earOuter = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.52, 12),
          avatarId === "madam_siyam" ? maskMat : furMat
        );
        earOuter.scale.set(1.0, 1.0, 0.58);
        earOuter.position.y = 0.18;
        earOuter.castShadow = true;

        const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 10), innerEarMat);
        earInner.scale.set(1.0, 1.0, 0.32);
        earInner.position.set(0, 0.14, 0.085);

        const earTuft = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 6), avatarId === "madam_siyam" ? maskMat : furMat);
        earTuft.position.set(0, 0.46, 0);

        earPivot.add(earOuter, earInner, earTuft);
        headGroup.add(earPivot);
        earPivots[side < 0 ? "left" : "right"] = earPivot;
      });

      // Expressive Glossy Feline Eyes (Colored Iris + Vertical Cat Slit Pupil + Bright Catchlight + Eyebrows!)
      const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfdfcf8, roughness: 0.15 });
      const irisMat = new THREE.MeshStandardMaterial({
        color: prof.eye,
        emissive: prof.eye,
        emissiveIntensity: 0.28,
        roughness: 0.12,
        metalness: 0.15,
      });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070709 });
      const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const browMat = new THREE.MeshStandardMaterial({ color: prof.stripe || 0x222222, roughness: 0.8 });

      [-1, 1].forEach((side) => {
        const eyeGroup = new THREE.Group();
        eyeGroup.position.set(side * 0.23, 0.08, 0.46);
        eyeGroup.rotation.y = side * 0.24;

        const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), scleraMat);
        eyeball.scale.set(1.08, 1.0, 0.72);
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), irisMat);
        iris.scale.set(1.05, 1.0, 0.55);
        iris.position.z = 0.055;
        // Authentic vertical cat slit pupil!
        const slitPupil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), pupilMat);
        slitPupil.scale.set(0.38, 1.12, 0.42);
        slitPupil.position.z = 0.095;
        // Bright glossy Pixar-style specular catchlight!
        const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), glintMat);
        catchlight.position.set(-0.036, 0.042, 0.112);

        // Expressive angled Mafia Cat eyebrow
        const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.16, 4, 8), browMat);
        brow.rotation.z = Math.PI / 2 - side * 0.22;
        brow.position.set(0, 0.155, 0.08);

        eyeGroup.add(eyeball, iris, slitPupil, catchlight, brow);
        headGroup.add(eyeGroup);
      });

      // ================================================================
      // 1-TO-1 SHOP COSMETICS ON SEATED 3D CATS (Hats, Outfits, Accessories!)
      // ================================================================
      const accList = new Set();
      if (cosmetics) {
        if (cosmetics.hat && cosmetics.hat !== "hat-none") accList.add(cosmetics.hat);
        if (cosmetics.outfit && cosmetics.outfit !== "outfit-none") accList.add(cosmetics.outfit);
        (cosmetics.acc || []).forEach((a) => accList.add(a));
      } else if (prof.accessory) {
        accList.add(prof.accessory);
      }

      // Fold ears neatly below hat brim when wearing full hats so zero clipping occurs
      const hasBrimHat = ["fedora", "beanie", "beret", "cowboy", "captain", "tophat"].some((h) => accList.has(h));
      if (hasBrimHat && earPivots.left && earPivots.right) {
        earPivots.left.position.set(-0.46, 0.24, 0.02);
        earPivots.right.position.set(0.46, 0.24, 0.02);
        earPivots.left.rotation.z = 1.15;
        earPivots.right.rotation.z = -1.15;
        earPivots.left.scale.set(0.85, 0.65, 0.85);
        earPivots.right.scale.set(0.85, 0.65, 0.85);
      }

      const darkClothMat = new THREE.MeshStandardMaterial({ color: 0x222633, roughness: 0.68 });
      const brownLeatherMat = new THREE.MeshStandardMaterial({ color: 0x6b3f23, roughness: 0.56 });
      const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.52 });
      const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x7d1d2d, roughness: 0.62 });
      const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xd95634, roughness: 0.82 });
      const navyMat = new THREE.MeshStandardMaterial({ color: 0x162b5c, roughness: 0.55 });
      const woodPipeMat = new THREE.MeshStandardMaterial({ color: 0x6b381b, roughness: 0.42 });

      // --- HATS ---
      if (accList.has("fedora")) {
        const hatGroup = new THREE.Group();
        hatGroup.position.set(0, 0.44, -0.02);
        hatGroup.rotation.x = -0.1;
        hatGroup.rotation.z = 0.05;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, 0.055, 28), darkClothMat);
        const crownHat = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.52, 0.38, 22), darkClothMat);
        crownHat.position.y = 0.2;
        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.495, 0.525, 0.1, 22), goldMat);
        ribbon.position.y = 0.08;
        hatGroup.add(brim, crownHat, ribbon);
        headGroup.add(hatGroup);
      }
      if (accList.has("cowboy")) {
        const cw = new THREE.Group();
        cw.position.set(0, 0.44, -0.02);
        cw.rotation.x = -0.08;
        const cwBrim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.14, 12, 32), brownLeatherMat);
        cwBrim.rotation.x = Math.PI / 2;
        cwBrim.scale.set(1.16, 1.28, 0.32);
        const cwCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.42, 22), brownLeatherMat);
        cwCrown.position.y = 0.21;
        const cwBand = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.485, 0.09, 22), darkClothMat);
        cwBand.position.y = 0.07;
        cw.add(cwBrim, cwCrown, cwBand);
        headGroup.add(cw);
      }
      if (accList.has("beanie")) {
        const bn = new THREE.Group();
        bn.position.set(0, 0.34, -0.02);
        bn.add(new THREE.Mesh(new THREE.SphereGeometry(0.53, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), terracottaMat));
        const bCuff = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.085, 12, 28), terracottaMat);
        bCuff.rotation.x = Math.PI / 2;
        const bPom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), shirtMat);
        bPom.position.y = 0.58;
        bn.add(bCuff, bPom);
        headGroup.add(bn);
      }
      if (accList.has("beret")) {
        const br = new THREE.Group();
        br.position.set(0.09, 0.48, -0.01);
        br.rotation.z = -0.22;
        const disc = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 14), burgundyMat);
        disc.scale.set(1.12, 0.36, 1.1);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8), burgundyMat);
        stem.position.y = 0.18;
        br.add(disc, stem);
        headGroup.add(br);
      }
      if (accList.has("captain")) {
        const cp = new THREE.Group();
        cp.position.set(0, 0.45, 0.02);
        const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.3, 26), shirtMat);
        cTop.position.y = 0.18;
        const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.11, 26), navyMat);
        cBand.position.y = 0.05;
        const cVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.048, 22, 1, false, -Math.PI * 0.42, Math.PI * 0.84), lapelMat);
        cVisor.position.set(0, 0.01, 0.22);
        const cBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.036, 14), goldMat);
        cBadge.rotation.x = Math.PI / 2;
        cBadge.position.set(0, 0.2, 0.51);
        cp.add(cTop, cBand, cVisor, cBadge);
        headGroup.add(cp);
      }
      if (accList.has("headphones")) {
        const hp = new THREE.Group();
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.048, 12, 32, Math.PI), darkClothMat);
        arc.position.set(0, 0.08, 0);
        hp.add(arc);
        [-1, 1].forEach((side) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.11, 20), darkClothMat);
          cup.rotation.z = Math.PI / 2;
          cup.position.set(side * 0.62, 0.08, 0);
          const trim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 20), goldMat);
          trim.rotation.y = Math.PI / 2;
          trim.position.set(side * 0.675, 0.08, 0);
          hp.add(cup, trim);
        });
        headGroup.add(hp);
      }
      if (accList.has("tophat")) {
        const th = new THREE.Group();
        th.position.set(0, 0.46, -0.02);
        th.rotation.z = -0.05;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.055, 26), darkClothMat);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.39, 0.66, 24), darkClothMat);
        cyl.position.y = 0.35;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.405, 0.12, 24), crimsonMat);
        band.position.y = 0.09;
        th.add(brim, cyl, band);
        headGroup.add(th);
      }
      if (accList.has("crown")) {
        const cr = new THREE.Group();
        cr.position.set(0, 0.46, 0.01);
        cr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.2, 20), goldMat));
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 6), goldMat);
          sp.position.set(Math.sin(a) * 0.26, 0.18, Math.cos(a) * 0.26);
          cr.add(sp);
        }
        headGroup.add(cr);
      }

      // --- EYE & MOUTH ACCESSORIES ---
      if (accList.has("shades") || accList.has("sunglasses")) {
        const lensMat = new THREE.MeshStandardMaterial({ color: 0x0b1019, metalness: 0.92, roughness: 0.08 });
        const shadesGroup = new THREE.Group();
        shadesGroup.position.set(0, 0.08, 0.56);
        [-1, 1].forEach((side) => {
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), lensMat);
          lens.scale.set(1.22, 0.88, 0.28);
          lens.position.set(side * 0.22, 0, -0.01);
          lens.rotation.y = side * 0.22;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.016, 8, 24), goldMat);
          rim.scale.set(1.22, 0.88, 0.7);
          rim.position.set(side * 0.22, 0, -0.01);
          rim.rotation.y = side * 0.22;
          const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 8), goldMat);
          temple.rotation.x = Math.PI / 2;
          temple.position.set(side * 0.42, 0.02, -0.24);
          shadesGroup.add(lens, rim, temple);
        });
        const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), goldMat);
        bridge.rotation.z = Math.PI / 2;
        bridge.position.set(0, 0.04, 0.03);
        shadesGroup.add(bridge);
        headGroup.add(shadesGroup);
      }
      if (accList.has("roundglasses")) {
        const rg = new THREE.Group();
        rg.position.set(0, 0.08, 0.57);
        [-1, 1].forEach((side) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 10, 24), goldMat);
          ring.position.set(side * 0.22, 0, -0.01);
          ring.rotation.y = side * 0.22;
          rg.add(ring);
        });
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.15, 8), goldMat);
        br.rotation.z = Math.PI / 2;
        rg.add(br);
        headGroup.add(rg);
      }
      if (accList.has("monocle")) {
        const mono = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 24), goldMat);
        mono.position.set(0.23, 0.08, 0.58);
        mono.rotation.y = 0.22;
        const lens = new THREE.Mesh(
          new THREE.CircleGeometry(0.145, 20),
          new THREE.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.28, metalness: 0.6, roughness: 0.08, side: THREE.DoubleSide })
        );
        lens.position.set(0.23, 0.08, 0.58);
        lens.rotation.y = 0.22;
        const chainLine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.44, 8), goldMat);
        chainLine.position.set(0.36, -0.14, 0.5);
        chainLine.rotation.z = 0.18;
        headGroup.add(mono, lens, chainLine);
      }
      if (accList.has("eyepatch")) {
        const ep = new THREE.Group();
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), lapelMat);
        pad.position.set(-0.23, 0.08, 0.54);
        pad.scale.set(1.05, 0.9, 0.42);
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.022, 10, 36), lapelMat);
        strap.rotation.x = Math.PI / 2 - 0.18;
        strap.rotation.y = 0.24;
        strap.position.set(0, 0.11, 0.02);
        ep.add(pad, strap);
        headGroup.add(ep);
      }
      if (accList.has("pipe")) {
        // Real 3D curved mahogany pipe with glowing orange ember in the cat's mouth!
        const pipeG = new THREE.Group();
        pipeG.position.set(0.11, -0.22, 0.58);
        pipeG.rotation.y = 0.34;
        pipeG.rotation.z = -0.14;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.36, 10), lapelMat);
        stem.rotation.x = Math.PI / 2;
        stem.position.z = 0.16;
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.06, 0.16, 16), woodPipeMat);
        bowl.position.set(0, 0.04, 0.35);
        const ember = new THREE.Mesh(new THREE.CircleGeometry(0.058, 14), new THREE.MeshBasicMaterial({ color: 0xff6e26 }));
        ember.rotation.x = -Math.PI / 2;
        ember.position.set(0, 0.122, 0.35);
        pipeG.add(stem, bowl, ember);
        headGroup.add(pipeG);
      }
      if (accList.has("rose")) {
        const roseG = new THREE.Group();
        roseG.position.set(-0.1, -0.22, 0.58);
        roseG.rotation.y = -0.38;
        const rStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x2a7a3e }));
        rStem.rotation.x = Math.PI / 2;
        rStem.position.z = 0.18;
        const rBud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 1), crimsonMat);
        rBud.position.set(0, 0.015, 0.38);
        roseG.add(rStem, rBud);
        headGroup.add(roseG);
      }
      if (accList.has("mustache")) {
        const stacheMat = new THREE.MeshStandardMaterial({ color: 0x7c3404, roughness: 0.72 });
        [-1, 1].forEach((side) => {
          const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), stacheMat);
          wing.rotation.z = Math.PI / 2 - side * 0.25;
          wing.position.set(side * 0.18, -0.2, 0.58);
          headGroup.add(wing);
        });
      }
      if (accList.has("earring") && earPivots.left) {
        const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 10, 20), goldMat);
        earRing.position.set(-0.17, 0.13, 0.02);
        earRing.rotation.y = Math.PI / 2;
        earPivots.left.add(earRing);
      }

      // --- BODY, WRIST & BACK ACCESSORIES ---
      if (accList.has("chain") || accList.has("pearls")) {
        const beadMat = accList.has("chain") ? goldMat : new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.16, metalness: 0.22 });
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.28;
          const p = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), beadMat);
          p.position.set(Math.sin(a) * 0.36, 1.24 - Math.abs(i) * 0.028, Math.cos(a) * 0.44);
          bodyGroup.add(p);
        }
        if (accList.has("chain")) {
          const med = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 18), goldMat);
          med.rotation.x = Math.PI / 2;
          med.position.set(0, 1.07, 0.49);
          bodyGroup.add(med);
        }
      }
      if (accList.has("scarf")) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 10, 24), burgundyMat);
        wrap.rotation.x = Math.PI / 2;
        wrap.position.set(0, 1.24, 0.04);
        const tailEnd = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.08), burgundyMat);
        tailEnd.position.set(0.24, 0.96, 0.43);
        tailEnd.rotation.z = -0.18;
        bodyGroup.add(wrap, tailEnd);
      }
      if (accList.has("tie")) {
        const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.04), crimsonMat);
        tieBlade.position.set(0, 0.92, 0.47);
        bodyGroup.add(tieBlade);
      }
      if (accList.has("cape")) {
        const capeMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.85, 1.15, 22, 1, true, Math.PI * 0.65, Math.PI * 0.7),
          new THREE.MeshStandardMaterial({ color: 0x9e1626, roughness: 0.75, side: THREE.DoubleSide })
        );
        capeMesh.position.set(0, 0.66, -0.14);
        bodyGroup.add(capeMesh);
      }
      if (accList.has("watch")) {
        // Real 3D Gold Wristwatch on the seated cat's left wrist!
        const wGroup = new THREE.Group();
        wGroup.position.set(-0.125, -0.47, 0.33);
        wGroup.rotation.x = 0.52;
        const wBand = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 10, 24), goldMat);
        wBand.rotation.x = Math.PI / 2;
        const wBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.036, 16), goldMat);
        wBezel.rotation.x = Math.PI / 2;
        wBezel.position.set(0, 0, 0.135);
        const wDial = new THREE.Mesh(new THREE.CircleGeometry(0.058, 16), shirtMat);
        wDial.position.set(0, 0, 0.155);
        wGroup.add(wBand, wBezel, wDial);
        leftArmGroup.add(wGroup);
      }
      if (accList.has("backpack")) {
        const bp = new THREE.Group();
        const bpMain = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.24), brownLeatherMat);
        bpMain.position.set(0, 0.82, -0.46);
        const bpBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.05), goldMat);
        bpBuckle.position.set(0, 0.82, -0.59);
        bp.add(bpMain, bpBuckle);
        bodyGroup.add(bp);
      }

      // Sculpted Golden Godfather Crown (toggled on/off dynamically!)
      const crown = new THREE.Group();
      const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.20, 16), goldMat);
      crown.add(crownBand);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), goldMat);
        spire.position.set(Math.cos(a) * 0.31, 0.16, Math.sin(a) * 0.31);
        crown.add(spire);
      }
      crown.position.set(0, 2.86, 0);
      crown.visible = false;
      bodyGroup.add(crown);

      // Rival Cat 3D Revolver (transitions smoothly between resting on table felt and drawn in furry paw!)
      const gunPivot = new THREE.Group();
      gunPivot.position.set(0, 1.05, 0);

      const gunModel = new THREE.Group();
      gunModel.position.set(0.56, 0, 0.45);
      const rWeapon = (cosmetics && cosmetics.weapon) || "weapon-none";
      const rSkin = {
        "pistol-gold":     { metal: 0xf6c945, cyl: 0xd49c1a, tip: 0xffdf78, grip: 0xf5efe2 },
        "pistol-chrome":   { metal: 0xe6eef8, cyl: 0xb0bdd0, tip: 0xffffff, grip: 0x202530 },
        "pistol-silenced": { metal: 0x1e222e, cyl: 0x141720, tip: 0x2a3140, grip: 0x262c3a },
        "pistol-crimson":  { metal: 0xc92a35, cyl: 0x7d1620, tip: 0xf6c945, grip: 0x1a1e28 },
        "pistol-laser":    { metal: 0x243b6b, cyl: 0x162547, tip: 0x2ad4ff, grip: 0x1b2233 },
      }[rWeapon] || { metal: 0x5c6e7f, cyl: 0x35424f, tip: 0xe74c3c, grip: null };

      const gunMetal = new THREE.MeshStandardMaterial({ color: rSkin.metal, metalness: 0.78, roughness: 0.22 });
      const gunAccent = new THREE.MeshStandardMaterial({
        color: rSkin.tip,
        emissive: rWeapon === "pistol-laser" ? 0x1ec8ff : 0x000000,
        emissiveIntensity: rWeapon === "pistol-laser" ? 0.9 : 0,
        roughness: 0.3,
        metalness: 0.3,
      });

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, rWeapon === "pistol-silenced" ? 1.12 : 0.82, 12), gunMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.08, rWeapon === "pistol-silenced" ? 0.51 : 0.36);
      barrel.castShadow = true;

      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.11, 12), gunAccent);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(0, 0.08, rWeapon === "pistol-silenced" ? 1.08 : 0.78);

      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 12), new THREE.MeshStandardMaterial({ color: rSkin.cyl, metalness: 0.78, roughness: 0.26 }));
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.05, 0.06);

      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.082, 0.32, 12),
        rSkin.grip
          ? new THREE.MeshStandardMaterial({ color: rSkin.grip, roughness: 0.45 })
          : new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.55 })
      );
      grip.scale.set(0.78, 1, 1.08);
      grip.position.set(0, -0.14, -0.08);
      grip.rotation.x = 0.34;

      // Sculpted furry cat paw + white shirt cuff holding the rival cat's revolver!
      const miniPaw = new THREE.Group();
      const miniPalm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), avatarId === "madam_siyam" ? maskMat : furMat);
      miniPalm.scale.set(1.02, 0.88, 1.15);
      miniPalm.position.set(-0.02, -0.11, -0.09);
      const miniCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.10, 12), shirtMat);
      miniCuff.rotation.x = Math.PI / 2;
      miniCuff.position.set(-0.02, -0.11, -0.22);
      const miniSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.34, 12), suitMat);
      miniSleeve.rotation.x = Math.PI / 2;
      miniSleeve.position.set(-0.02, -0.11, -0.42);
      miniPaw.add(miniPalm, miniCuff, miniSleeve);

      gunModel.add(barrel, tip, cylinder, grip, miniPaw);
      gunPivot.add(gunModel);
      root.add(gunPivot);

      // Generous raycast hitbox
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 3.0, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 1.3;
      root.add(hitbox);

      return { root, chairGroup, bodyGroup, leftArmGroup, headGroup, tailPivot, dizzyStars, gunPivot, gunModel, miniPaw, hitRing, crown, hitbox };
    }

    _create3DLootMesh(card, isGodfather = false, idx = 0) {
      const THREE = this.THREE;
      const g = new THREE.Group();
      let spinNode = null;

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffd56b,
        emissive: 0x8a5b08,
        emissiveIntensity: 0.25,
        metalness: 0.85,
        roughness: 0.2,
      });
      const velvetRedMat = new THREE.MeshStandardMaterial({
        color: 0x8e1624,
        roughness: 0.88,
        metalness: 0.04,
      });
      const velvetNavyMat = new THREE.MeshStandardMaterial({
        color: 0x162238,
        roughness: 0.88,
        metalness: 0.05,
      });

      if (isGodfather) {
        // 👑 Sculpted Royal Godfather Crown resting on a Crimson Velvet & Mahogany Pedestal!
        const woodBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.66, 0.14, 28),
          new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.36, metalness: 0.15 })
        );
        woodBase.position.y = 0.07;
        woodBase.castShadow = true;
        woodBase.receiveShadow = true;

        const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 10, 32), goldMat);
        brassTrim.rotation.x = Math.PI / 2;
        brassTrim.position.y = 0.145;

        const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.50, 24, 14), velvetRedMat);
        cushion.scale.set(1.0, 0.36, 1.0);
        cushion.position.y = 0.18;
        cushion.castShadow = true;
        g.add(woodBase, brassTrim, cushion);

        // Spinning sculpted royal crown with 6 pointed spires, pearls & inlaid gems
        const crownGroup = new THREE.Group();
        crownGroup.position.y = 0.34;

        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.33, 0.22, 24, 1, true), goldMat);
        band.material = goldMat.clone();
        band.material.side = THREE.DoubleSide;
        band.position.y = 0.11;
        band.castShadow = true;
        crownGroup.add(band);

        const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 10, 28), goldMat);
        lowerRing.rotation.x = Math.PI / 2;
        lowerRing.position.y = 0.02;
        crownGroup.add(lowerRing);

        const velvetDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), velvetRedMat);
        velvetDome.scale.set(1, 0.72, 1);
        velvetDome.position.y = 0.16;
        crownGroup.add(velvetDome);

        const rubyMat = new THREE.MeshStandardMaterial({ color: 0xff2e4c, emissive: 0x990a22, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.35 });
        const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71, emissive: 0x0b7a38, emissiveIntensity: 0.4, roughness: 0.12, metalness: 0.35 });
        const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.18, metalness: 0.25 });

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const sx = Math.cos(a) * 0.38;
          const sz = Math.sin(a) * 0.38;

          // Pointed golden crown tine
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 4), goldMat);
          spire.position.set(sx, 0.32, sz);
          spire.rotation.y = -a;
          spire.castShadow = true;
          crownGroup.add(spire);

          // Pearl orb atop each crown point
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), pearlMat);
          orb.position.set(sx, 0.46, sz);
          crownGroup.add(orb);

          // Alternating ruby & emerald jewel set into the crown band
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), i % 2 === 0 ? rubyMat : emeraldMat);
          gem.scale.set(0.85, 1.15, 0.6);
          gem.position.set(Math.cos(a) * 0.385, 0.12, Math.sin(a) * 0.385);
          gem.rotation.y = -a + Math.PI / 2;
          crownGroup.add(gem);
        }

        // Top royal cross/orb finial
        const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), goldMat);
        topOrb.position.y = 0.41;
        crownGroup.add(topOrb);

        g.add(crownGroup);
        spinNode = crownGroup;
      } else if (card.type === "bill") {
        // 💵 Crisp Layered Banknote Bundles ($5K / $10K / $20K) angled directly toward the viewer with bold center denomination!
        const tier = card.value >= 20000 ? 20000 : card.value >= 10000 ? 10000 : 5000;
        const bTex = this.textures.bills[tier] || this.textures.bills[10000];
        const bundles = tier >= 20000 ? 3 : tier >= 10000 ? 2 : 1;

        const edgeMat = new THREE.MeshStandardMaterial({ map: bTex.edge, roughness: 0.72, metalness: 0.04 });
        const faceMat = new THREE.MeshStandardMaterial({ map: bTex.face, roughness: 0.52, metalness: 0.08 });
        const billMats = [edgeMat, edgeMat, faceMat, faceMat, edgeMat, edgeMat];
        const strapMat = new THREE.MeshStandardMaterial({ map: bTex.strap, roughness: 0.48, metalness: 0.04 });

        // Tilted showcase holder so the banknote face & center $20K/$10K/$5K band face directly toward the player!
        const bundleHolder = new THREE.Group();
        bundleHolder.rotation.x = 0.94;
        bundleHolder.position.y = 0.255;

        for (let b = 0; b < bundles; b++) {
          const stackGroup = new THREE.Group();
          const stack = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.135, 0.56), billMats);
          stack.castShadow = true;
          stack.receiveShadow = true;

          // Wide printed currency strap right in the middle of the banknote so value is crystal-clear!
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.145, 0.575), strapMat);
          strap.castShadow = true;

          // Gold seal medallion for $20K luxury stack
          if (tier >= 20000 && b === bundles - 1) {
            const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14), goldMat);
            seal.position.set(0.33, 0.075, 0.15);
            stackGroup.add(seal);
          }

          stackGroup.add(stack, strap);
          stackGroup.position.set(
            (b - (bundles - 1) * 0.5) * 0.035,
            b * 0.128,
            (b - (bundles - 1) * 0.5) * 0.015
          );
          stackGroup.rotation.y = (b - (bundles - 1) * 0.5) * 0.08;
          bundleHolder.add(stackGroup);
        }
        g.add(bundleHolder);
      } else if (card.type === "diamond") {
        // 💎 Brilliant-Cut Multi-Faceted Diamond floating over a Midnight Velvet Jeweler's Cushion with engraved gold plaque!
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.15, 0.74), velvetNavyMat);
        pillow.position.y = 0.075;
        pillow.castShadow = true;
        pillow.receiveShadow = true;
        const pillowRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 8, 4), goldMat);
        pillowRim.rotation.x = Math.PI / 2;
        pillowRim.rotation.z = Math.PI / 4;
        pillowRim.position.y = 0.152;
        g.add(pillow, pillowRim);

        // Diegetic engraved gold value plaque flush on the velvet stand front lip (zero floating sprites!)
        const plaqueCanvas = document.createElement("canvas");
        plaqueCanvas.width = 192;
        plaqueCanvas.height = 64;
        const pctx = plaqueCanvas.getContext("2d");
        pctx.fillStyle = "#c99a32";
        pctx.fillRect(0, 0, 192, 64);
        pctx.strokeStyle = "#3a2505";
        pctx.lineWidth = 6;
        pctx.strokeRect(4, 4, 184, 56);
        pctx.fillStyle = "#1d1203";
        pctx.font = "900 42px 'Barlow Condensed', Impact, sans-serif";
        pctx.textAlign = "center";
        pctx.textBaseline = "middle";
        const dTag = `$${Math.round((card.value || 1000) / 1000)}K`;
        pctx.fillText(dTag, 96, 34);
        const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(0.44, 0.11),
          new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.55 })
        );
        plaque.position.set(0, 0.075, 0.373);
        g.add(plaque);

        const gemScale = card.value >= 10000 ? 1.18 : card.value >= 5000 ? 1.02 : 0.88;
        const gemCol = card.value >= 10000 ? 0x7ef2ff : card.value >= 5000 ? 0x48dbfb : 0x74b9ff;
        const gemMat = new THREE.MeshStandardMaterial({
          color: gemCol,
          emissive: 0x0abde3,
          emissiveIntensity: 0.42,
          roughness: 0.05,
          metalness: 0.72,
          flatShading: true,
        });
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xe6fbff,
          transparent: true,
          opacity: 0.88,
        });

        const gemGroup = new THREE.Group();
        gemGroup.position.y = 0.52;
        gemGroup.scale.setScalar(gemScale);

        // Brilliant-cut Crown (12-facet beveled top + flat table)
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.36, 0.14, 12), gemMat);
        crown.position.y = 0.07;
        crown.castShadow = true;

        // Crisp glowing girdle band
        const girdle = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.032, 12), coreMat);
        girdle.position.y = 0.0;

        // Deep tapered Pavilion (12-facet lower cone)
        const pavilion = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.34, 12), gemMat);
        pavilion.rotation.x = Math.PI;
        pavilion.position.y = -0.17;
        pavilion.castShadow = true;

        // Subtle sparkling star glint floating off upper facet
        const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const glintA = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glintMat);
        glintA.scale.set(0.35, 1.8, 0.35);
        glintA.position.set(0.24, 0.22, 0.14);
        const glintB = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glintMat);
        glintB.scale.set(1.8, 0.35, 0.35);
        glintB.position.set(0.24, 0.22, 0.14);

        gemGroup.add(crown, girdle, pavilion, glintA, glintB);
        g.add(gemGroup);
        spinNode = gemGroup;
      } else if (card.type === "painting") {
        // 🖼️ Ornate Baroque Gold-Framed Mafia Cat Masterpiece propped on a Wooden Gallery Easel!
        const easelWood = new THREE.MeshStandardMaterial({ map: this.textures.walnut, roughness: 0.65 });
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.05, 8), easelWood);
        legL.position.set(-0.24, 0.48, -0.05);
        legL.rotation.z = -0.12;
        legL.rotation.x = -0.18;
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.05, 8), easelWood);
        legR.position.set(0.24, 0.48, -0.05);
        legR.rotation.z = 0.12;
        legR.rotation.x = -0.18;
        const backProp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.96, 8), easelWood);
        backProp.position.set(0, 0.44, -0.28);
        backProp.rotation.x = 0.38;
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.12), easelWood);
        shelf.position.set(0, 0.19, 0.08);
        g.add(legL, legR, backProp, shelf);

        const artGroup = new THREE.Group();
        artGroup.position.set(0, 0.58, 0.02);
        artGroup.rotation.x = -0.22;

        // 4 sculpted baroque gold frame moldings
        const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.085, 0.09), goldMat);
        frameTop.position.set(0, 0.46, 0);
        const frameBot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.085, 0.09), goldMat);
        frameBot.position.set(0, -0.46, 0);
        const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.84, 0.09), goldMat);
        frameL.position.set(-0.38, 0, 0);
        const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.84, 0.09), goldMat);
        frameR.position.set(0.38, 0, 0);
        [frameTop, frameBot, frameL, frameR].forEach((m) => { m.castShadow = true; artGroup.add(m); });

        // Raised corner rosettes
        [[-0.38, 0.46], [0.38, 0.46], [-0.38, -0.46], [0.38, -0.46]].forEach(([rx, ry]) => {
          const ros = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), goldMat);
          ros.scale.set(1, 1, 0.65);
          ros.position.set(rx, ry, 0.032);
          artGroup.add(ros);
        });

        // Backing board + recessed oil-painting masterpiece texture
        const backBoard = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.88, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.8 })
        );
        backBoard.position.z = -0.01;
        const artIdx = (idx + String(card.id || "").length) % this.textures.paintings.length;
        const canvasMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.66, 0.82),
          new THREE.MeshStandardMaterial({
            map: this.textures.paintings[artIdx],
            roughness: 0.45,
            metalness: 0.05,
          })
        );
        canvasMesh.position.z = 0.022;
        artGroup.add(backBoard, canvasMesh);
        g.add(artGroup);
      } else if (card.type === "medkit") {
        // 🩺 Vintage Enamel First-Aid Case with Chrome Latches, Carrying Handle & Raised Medical Cross!
        const enamelMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f9, roughness: 0.28, metalness: 0.12 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.86, roughness: 0.2 });
        const redMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.28, metalness: 0.12 });

        // Lower box + beveled lid
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.26, 0.56), enamelMat);
        body.position.y = 0.13;
        body.castShadow = true;
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.11, 0.58), enamelMat);
        lid.position.y = 0.31;
        lid.castShadow = true;

        // Crimson seal stripe between lid & case
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.83, 0.028, 0.59), redMat);
        stripe.position.y = 0.255;

        // Dual chrome flip latches on front
        [-0.24, 0.24].forEach((lx) => {
          const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.045), chromeMat);
          latch.position.set(lx, 0.25, 0.295);
          g.add(latch);
        });

        // Curved chrome & crimson carrying handle on front/top
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 18, Math.PI), chromeMat);
        handle.position.set(0, 0.365, 0);
        handle.castShadow = true;

        // Circular badge + raised crimson medical cross on top of lid
        const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 20), redMat);
        badge.position.set(0, 0.37, 0);
        const badgeInner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 20), enamelMat);
        badgeInner.position.set(0, 0.372, 0);
        const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.075), redMat);
        const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.22), redMat);
        crossA.position.y = 0.376;
        crossB.position.y = 0.376;

        g.add(body, lid, stripe, handle, badge, badgeInner, crossA, crossB);
      } else if (card.type === "clip") {
        // 🔫 Blued-Steel Revolver Speedloader + 6 Gleaming Brass & Copper Cartridges!
        const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4856, metalness: 0.78, roughness: 0.26 });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xf4c864, metalness: 0.88, roughness: 0.18 });
        const copperMat = new THREE.MeshStandardMaterial({ color: 0xd9733a, metalness: 0.82, roughness: 0.22 });
        const redMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.35 });

        // Tactical circular speedloader base with knurled crimson release knob
        const loaderBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.12, 20), steelMat);
        loaderBase.position.set(-0.12, 0.06, 0.04);
        loaderBase.castShadow = true;
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.12, 12), redMat);
        knob.position.set(-0.12, 0.15, 0.04);
        g.add(loaderBase, knob);

        // 6 detailed standing brass cartridges with copper tips!
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const bx = -0.12 + Math.cos(a) * 0.19;
          const bz = 0.04 + Math.sin(a) * 0.19;
          const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.28, 10), brassMat);
          casing.position.set(bx, 0.24, bz);
          casing.castShadow = true;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), copperMat);
          tip.scale.set(1, 1.55, 1);
          tip.position.set(bx, 0.39, bz);
          g.add(casing, tip);
        }

        // Sleek spare blued-steel clip resting at an angle beside the speedloader
        const spareMag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.14), steelMat);
        spareMag.position.set(0.30, 0.22, -0.08);
        spareMag.rotation.z = -0.26;
        spareMag.rotation.y = 0.35;
        spareMag.castShadow = true;
        const magAccent = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.06, 0.15), redMat);
        magAccent.position.set(0.26, 0.05, -0.08);
        magAccent.rotation.z = -0.26;
        magAccent.rotation.y = 0.35;
        g.add(spareMag, magAccent);
      }

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.68, 28),
        new THREE.MeshBasicMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.02;
      g.add(halo);

      const hitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.42;
      g.add(hitbox);

      return { group: g, halo, hitbox, spinNode };
    }

    // ------------------------------------------------------------------
    // Public Sync API called by app.js on every state update
    // ------------------------------------------------------------------

    syncState(game, viewerId, interactiveState) {
      if (!this.ready || !game) return;
      const THREE = this.THREE;
      this.lastGameState = game;
      this.viewerId = viewerId;
      this.interactiveState = interactiveState || this.interactiveState;
      // Clear DOM hover on state re-render (seat-card innerHTML replacement skips pointerleave!)
      this.domHoveredSeatId = null;

      const players = game.players || [];
      const myIdx = Math.max(0, players.findIndex((p) => p.id === viewerId));
      const rotated = players.slice(myIdx).concat(players.slice(0, myIdx));
      const count = rotated.length;
      const seatRadius = 8.75; // Enlarged spacious table proportioned cleanly for larger 1.28x Mafia Cats!

      const me = players.find((p) => p.id === viewerId) || rotated[0];
      this.myWounds = me ? (me.wounds || 0) : 0;
      this.myHealedArm = Boolean(me && me.healed_arm_bandage);
      const localStudioCos = window.AsoStudio ? window.AsoStudio.getCosmeticsPayload() : null;
      const resolvedMyCos = me && me.cosmetics && Object.keys(me.cosmetics).length > 0 ? me.cosmetics : localStudioCos;
      if (me && me.avatar_id) {
        this._ensureFPSArmAvatar(me.avatar_id, resolvedMyCos);
        this._applyHeroPistolSkin(resolvedMyCos && resolvedMyCos.weapon);
      }

      // Rebuild player meshes if roster changed
      const activeIds = new Set(rotated.map((p) => p.id));
      for (const [pid, obj] of this.playerMeshes.entries()) {
        if (!activeIds.has(pid)) {
          this.playersGroup.remove(obj.root);
          this.playerMeshes.delete(pid);
        }
      }

      rotated.forEach((p, idx) => {
        const angle = Math.PI / 2 + (idx / count) * Math.PI * 2;
        const x = Math.cos(angle) * seatRadius;
        const z = Math.sin(angle) * seatRadius;
        const facingCenter = Math.atan2(-x, -z);

        const pCos = p.id === viewerId ? resolvedMyCos : p.cosmetics;
        const isKing = Boolean(p.is_king || (game.prev_winner_id && p.id === game.prev_winner_id));
        let entry = this.playerMeshes.get(p.id);
        const cosKey = pCos ? JSON.stringify(pCos) : "";
        if (!entry || entry.avatarId !== p.avatar_id || entry.cosKey !== cosKey || entry.isKing !== isKing) {
          if (entry) this.playersGroup.remove(entry.root);
          const fig = this._createCatFigurine(p.avatar_id, pCos, isKing);
          fig.hitbox.userData = { kind: "seat", playerId: p.id };
          const remoteInspectPivot = new THREE.Group();
          remoteInspectPivot.position.set(0.22, 1.38, 0.92);
          remoteInspectPivot.visible = false;
          fig.bodyGroup.add(remoteInspectPivot);
          this.playersGroup.add(fig.root);
          entry = {
            ...fig,
            avatarId: p.avatar_id,
            cosKey,
            isKing,
            currentDuck: 0,
            targetDuck: 0,
            currentElim: 0,
            targetElim: 0,
            currentGunYaw: 0,
            targetGunYaw: 0,
            remoteInspectPivot,
            remoteInspectKey: "",
            remoteInspectRx: 0,
            remoteInspectRy: 0,
            drawSpring: new this.Phys.SpringValue(0, 22, 0.72),
          };
          this.playerMeshes.set(p.id, entry);
        }

        entry.root.position.set(x, 0, z);
        entry.root.scale.setScalar(1.28);
        entry.root.rotation.y = facingCenter;
        entry.baseAngle = facingCenter;
        entry.worldPos = new THREE.Vector3(x, 1.52, z);

        // Trigger visible 3D paw card-picking animation whenever ANY player picks a bullet card!
        const justPickedBullet = Boolean(p.has_chosen_bullet && !entry.prevHasChosenBullet && p.picked_slot);
        if (justPickedBullet) {
          entry.cardPickAnim = {
            slot: p.picked_slot,
            timer: 0.78,
            maxTime: 0.78,
          };
        }
        entry.prevHasChosenBullet = Boolean(p.has_chosen_bullet);
        entry.player = p;

        // Compact 3D tabletop Godfather crown token replaces the oversized floating head crown!
        entry.crown.visible = false;

        // Diegetic 3D Physical Wound & Medkit Bandage States (1 = bloody right eye, 2 = missing left arm, 3 = dead; Medkit = bandages!)
        const pWounds = p.wounds || 0;
        if (entry.rightEyeGroup) entry.rightEyeGroup.visible = pWounds < 1;
        if (entry.rightEyeWoundGroup) entry.rightEyeWoundGroup.visible = pWounds >= 1;
        if (entry.eyeBandageGroup) entry.eyeBandageGroup.visible = pWounds === 0 && Boolean(p.healed_eye_bandage);
        if (entry.leftArmGroup) entry.leftArmGroup.visible = pWounds < 2;
        if (entry.leftArmStumpGroup) entry.leftArmStumpGroup.visible = pWounds >= 2;
        if (entry.armBandageGroup) entry.armBandageGroup.visible = pWounds < 2 && Boolean(p.healed_arm_bandage);

        // Distinct animations: Ducking = crouch down below the table rim; Eliminated = knocked out in chair with dizzy stars!
        const inDuckablePhase = !["CHOOSE_BULLET", "HOLD_UP", "LOBBY"].includes(game.phase);
        if (!p.alive) {
          entry.targetElim = 1.0;
          entry.targetDuck = 0.0;
        } else if (!p.standing && inDuckablePhase) {
          entry.targetElim = 0.0;
          entry.targetDuck = 1.0;
        } else {
          entry.targetElim = 0.0;
          entry.targetDuck = 0.0;
        }
        if (entry.dizzyStars) entry.dizzyStars.visible = !p.alive;

        // Rival cats: draw revolver off table in DRAW_PHASES when alive & standing; otherwise gun rests on table felt!
        const shouldDrawRival = p.alive && p.standing && DRAW_PHASES.has(game.phase);
        entry.drawSpring.target = shouldDrawRival ? 1 : 0;
        entry.gunPivot.visible = p.alive;

        // Hit ring highlight
        const clickMode = this.interactiveState.clickableSeats.get(p.id);
        const isSelected = this.interactiveState.selectedSeatId === p.id;
        const isActiveLoot = game.phase === "LOOT_SHARE" && game.current_loot_picker_id === p.id;
        if (isSelected) {
          entry.hitRing.material.color.setHex(0xffd875);
          entry.hitRing.material.opacity = 0.95;
        } else if (clickMode) {
          entry.hitRing.material.color.setHex(0xff4757);
          entry.hitRing.material.opacity = 0.85;
        } else if (isActiveLoot) {
          entry.hitRing.material.color.setHex(0x2ecc71);
          entry.hitRing.material.opacity = 0.85;
        } else if (p.id === viewerId) {
          entry.hitRing.material.color.setHex(0xe8b959);
          entry.hitRing.material.opacity = 0.42;
        } else {
          entry.hitRing.material.opacity = 0.0;
        }
      });

      // Detect fresh Başkedi redirect command so the Godfather cat waves their paw & gun ("ona çevir!")
      if (game.godfather_redirect && game.godfather_redirect.shooter_id && game.godfather_redirect.new_target_id) {
        const gr = game.godfather_redirect;
        const rKey = `${gr.shooter_id}->${gr.new_target_id}@${gr.ts || game.round_num}`;
        if (rKey !== this._lastRedirectKey) {
          this._lastRedirectKey = rKey;
          this.gfCommandAnim = {
            godfatherId: game.godfather_id,
            shooterId: gr.shooter_id,
            oldTargetId: gr.old_target_id || null,
            newTargetId: gr.new_target_id,
            timer: 2.35,
            maxTime: 2.35,
          };
        }
      } else if (game.phase === "CHOOSE_BULLET") {
        this._lastRedirectKey = "";
      }

      // Sync FPS Cat Paw & Revolver Physics State Machine with Game Phase!
      this._syncFPSGunStateWithGame(game, me);
      this._applyFPSVisibility();
      this._rebuildAimBeams(game, viewerId);
      this._rebuildCenterLoot(game);
      this._rebuildPersonalTableCards(game, me);
      this._rebuildRivalTableCards(game, rotated, viewerId);
      this._rebuildPersonalLootStashes(game, rotated, viewerId);
    }

    _syncFPSGunStateWithGame(game, me) {
      if (!me) return;

      const myPower = me.power ? me.power.id : null;
      const inDuckablePhase = !["CHOOSE_BULLET", "HOLD_UP", "LOBBY"].includes(game.phase);
      const isEliminated = !me.alive;
      const isDucked = me.alive && !me.standing && inDuckablePhase;

      // Separate FPS camera response for ducking under table vs eliminated knockout!
      this.fpsDuckSpring.target = isDucked ? 1.0 : 0.0;
      this.fpsElimSpring.target = isEliminated ? 1.0 : 0.0;

      // Tactile tap on the table revolver when player loads a bullet during CHOOSE_BULLET!
      if (game.phase === "CHOOSE_BULLET" && me.has_chosen_bullet && !this.prevMyBulletChosen) {
        this.bulletTapTimer = 0.34;
        this.cylinderTargetAngle += Math.PI / 3;
        if (this.fpsGunState === "ON_TABLE") {
          this.heroGunBody.wake();
          this.heroGunBody.angularVelocity.y += (Math.random() - 0.5) * 2.2;
          this.heroGunBody.velocity.y += 0.45;
        }
      }
      this.prevMyBulletChosen = Boolean(me.has_chosen_bullet);

      // Automatic gun draw ONLY when it's time to aim / shoot (no manual G key!)
      const wantsDrawn =
        me.alive &&
        !isDucked &&
        (
          (game.phase === "HOLD_UP" && myPower !== "kid") ||
          (game.phase === "KID_AIM" && (myPower === "kid" || me.has_aimed)) ||
          ["CUNNING_SWAP", "GODFATHER_PRIVILEGE", "COURAGE", "SMART_SWAP", "SHOOTOUT_REVEAL"].includes(game.phase)
        );

      if (wantsDrawn) {
        if (this.inspectState.active) this.stopInspect();
        if (this.fpsGunState === "ON_TABLE") {
          this.triggerDrawFromTable(false);
        }
      } else {
        if (this.fpsGunState !== "ON_TABLE") {
          this.triggerDropToTable(isDucked && this.prevMyStanding);
        }
      }

      // Lock-on tactile hammer cock & wrist snap when target changes or locks!
      if (me.target_id && me.target_id !== this.prevMyTargetId && wantsDrawn) {
        this.hammerSpring.target = 1.0;
        if (this.fpsGunState === "AIMING") {
          // Crisp lock-on recoil twitch
          this.gunQuatSpring.angularImpulse(new this.THREE.Vector3(-2.4, 0, 1.1));
          if (window.patiAudio && window.patiAudio.playHammerCock) {
            window.patiAudio.playHammerCock();
          }
        }
      } else if (!me.target_id && this.fpsGunState === "AIMING") {
        this.hammerSpring.target = 0.0;
      }

      this.prevPhase = game.phase;
      this.prevMyTargetId = me.target_id || null;
      this.prevMyStanding = Boolean(me.standing);
    }

    /** Called from app.js when user hovers a floating 2D rival nameplate card */
    setHoveredSeat(playerId) {
      this.domHoveredSeatId = playerId || null;
    }

    /** Called immediately when user clicks a rival cat to aim (zero latency feel!) */
    onLocalAimTrigger(targetPlayerId) {
      const targetEntry = this.playerMeshes.get(targetPlayerId);
      if (targetEntry) {
        this.liveAimWorldPoint.copy(targetEntry.root.position).add(new this.THREE.Vector3(0, 1.48, 0));
      }
      if (this.fpsGunState === "ON_TABLE") {
        this.triggerDrawFromTable(true);
      } else {
        this.hammerSpring.target = 1.0;
        this.gunQuatSpring.angularImpulse(new this.THREE.Vector3(-2.8, 0, 1.2));
        if (window.patiAudio && window.patiAudio.playHammerCock) {
          window.patiAudio.playHammerCock();
        }
      }
    }

    _rebuildAimBeams(game, viewerId) {
      const THREE = this.THREE;
      while (this.beamGroup.children.length > 0) {
        const ch = this.beamGroup.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
      }

      const showBeams = DRAW_PHASES.has(game.phase);

      for (const [pid, entry] of this.playerMeshes.entries()) {
        const p = entry.player;
        if (!showBeams || !p || !p.alive || !p.target_id) {
          entry.targetGunYaw = 0;
          continue;
        }
        const targetEntry = this.playerMeshes.get(p.target_id);
        if (!targetEntry) continue;

        const dx = targetEntry.root.position.x - entry.root.position.x;
        const dz = targetEntry.root.position.z - entry.root.position.z;
        const worldYaw = Math.atan2(dx, dz);
        let relYaw = worldYaw - entry.baseAngle;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        entry.targetGunYaw = relYaw;

        if (!p.standing && game.phase === "SHOOTOUT_REVEAL") continue;

        // In FPS mode, viewer's own aiming laser comes directly from the hero revolver muzzle!
        if (this.cameraMode === "fps" && p.id === viewerId) continue;

        const start = entry.root.position.clone().add(new THREE.Vector3(0, 1.32, 0));
        const end = targetEntry.root.position.clone().add(new THREE.Vector3(0, 1.48, 0));
        const dir = end.clone().sub(start).normalize();
        start.add(dir.clone().multiplyScalar(0.95));
        end.sub(dir.clone().multiplyScalar(0.85));

        const mid = start.clone().add(end).multiplyScalar(0.5);
        mid.y += 0.62;

        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const aimsAtMe = p.target_id === viewerId;
        const isMyAim = p.id === viewerId;
        const color = aimsAtMe ? 0xff4757 : isMyAim ? 0x2ecc71 : 0xf5b041;
        const radius = aimsAtMe ? 0.048 : isMyAim ? 0.042 : 0.03;

        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 22, radius, 6, false),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: aimsAtMe ? 0.92 : 0.72 })
        );
        this.beamGroup.add(tube);

        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 3.4, 0.36, 8),
          new THREE.MeshBasicMaterial({ color })
        );
        cone.position.copy(end);
        const tangent = curve.getTangent(1).normalize();
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        this.beamGroup.add(cone);
      }
    }

    /**
     * Crisp, subtle floating 3D value pill sprite above each center loot item on the emerald table
     * so players can pick directly from the 3D table with zero bottom HTML popup!
     */
    _createLootValueSprite(card, isGodfather, isBanned, isMyTurn) {
      const THREE = this.THREE;
      let text = "";
      let accent = "#ffd875";
      if (isGodfather) {
        text = "👑 Başkedi";
        accent = "#ffe07d";
      } else if (card.type === "bill") {
        const k = Math.round((card.value || 0) / 1000);
        text = `$${k}K`;
        accent = card.value >= 20000 ? "#ffd86b" : card.value >= 10000 ? "#5ce69a" : "#7cc8ff";
      } else if (card.type === "diamond") {
        const k = Math.round((card.value || 0) / 1000);
        text = `💎 $${k}K`;
        accent = "#7ee8ff";
      } else if (card.type === "painting") {
        text = "🎨 Tablo";
        accent = "#ffcf66";
      } else if (card.type === "medkit") {
        text = "🏥 Can";
        accent = "#ff8a8a";
      } else if (card.type === "clip") {
        text = "🔋 Şarjör";
        accent = "#ffb35c";
      } else {
        text = card.label || "";
      }

      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 76;
      const ctx = c.getContext("2d");

      ctx.fillStyle = isBanned ? "rgba(40, 14, 16, 0.72)" : isMyTurn ? "rgba(10, 24, 22, 0.84)" : "rgba(10, 20, 20, 0.64)";
      ctx.beginPath();
      ctx.roundRect(14, 12, 228, 52, 26);
      ctx.fill();

      ctx.strokeStyle = isBanned ? "rgba(255, 90, 90, 0.55)" : isMyTurn ? accent : "rgba(255, 240, 200, 0.28)";
      ctx.lineWidth = isMyTurn ? 3.5 : 2;
      ctx.stroke();

      ctx.fillStyle = isBanned ? "#ff9b9b" : accent;
      ctx.font = "800 30px 'Outfit', 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isBanned ? `⛔ ${text}` : text, 128, 39);

      const tex = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;

      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: isBanned ? 0.45 : isMyTurn ? 0.96 : 0.74,
        depthTest: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(0.96, 0.29, 1);
      sprite.position.set(0, isGodfather ? 1.15 : card.type === "painting" ? 1.12 : 0.76, 0);
      sprite.renderOrder = 10;
      return sprite;
    }

    _rebuildCenterLoot(game) {
      if (this.inspectState.active && this.inspectState.kind === "center_loot") {
        this.stopInspect();
      }
      while (this.lootGroup.children.length > 0) {
        this.lootGroup.remove(this.lootGroup.children[0]);
      }
      this.lootMeshes = [];

      const items = [];
      if (game.godfather_token_available) {
        items.push({ isGodfather: true, card: { id: "__godfather__", type: "godfather", label: "Başkedi Mührü" } });
      }
      (game.center_loot || []).forEach((c) => items.push({ isGodfather: false, card: c }));

      const n = items.length;
      if (n === 0) return;

      const { lootClickable, bannedCategory, selectedLootIds } = this.interactiveState;

      items.forEach((item, idx) => {
        const { group, halo, hitbox, spinNode } = this._create3DLootMesh(item.card, item.isGodfather, idx);
        let x = 0;
        let z = 0;
        if (n === 1) {
          x = 0; z = 0;
        } else if (idx === 0 && item.isGodfather) {
          x = 0; z = 0;
        } else {
          const ringIdx = items[0].isGodfather ? idx - 1 : idx;
          const ringTotal = items[0].isGodfather ? n - 1 : n;
          const a = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 - Math.PI / 2;
          const r = ringTotal <= 4 ? 1.46 : 2.02;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }

        group.position.set(x, 0.11, z);
        group.rotation.y = Math.atan2(-x, -z);
        // Compact, airy center turntable proportions so the emerald poker table stays spacious & uncluttered!
        group.scale.setScalar(0.72);

        const banned = Boolean(lootClickable && bannedCategory && item.card.type === bannedCategory);
        const selected = selectedLootIds.includes(item.card.id);
        const clickable = Boolean(lootClickable && !banned);

        if (selected) {
          halo.material.color.setHex(0x2ecc71);
          halo.material.opacity = 0.95;
        } else if (clickable) {
          halo.material.color.setHex(0xffd875);
          halo.material.opacity = 0.45;
        } else if (banned) {
          group.scale.setScalar(0.56);
          halo.material.color.setHex(0xe74c3c);
          halo.material.opacity = 0.35;
        }

        hitbox.userData = {
          kind: "loot",
          lootId: item.card.id,
          isGodfather: item.isGodfather,
          clickable,
          card: item.card,
          group,
          label: item.card.label,
        };

        this.lootGroup.add(group);
        this.lootMeshes.push({
          group,
          halo,
          hitbox,
          spinNode,
          card: item.card,
          isGodfather: item.isGodfather,
          clickable,
          selected,
          baseY: 0.11,
          phaseOffset: idx * 0.7,
        });
      });
    }

    // ------------------------------------------------------------------
    // Personal 3D Tabletop Cards (Role Card + BANG!/CLICK Stacks) & Accumulated Loot Stashes
    // ------------------------------------------------------------------

    _rebuildPersonalTableCards(game, me) {
      if (!window.PatiTableProps3D || !me) return;
      const THREE = this.THREE;
      const Props = window.PatiTableProps3D;

      const bangs = me.hand ? me.hand.BANG : 0;
      const clicks = me.hand ? me.hand.CLICK : 0;
      const canPick = Boolean(game.phase === "CHOOSE_BULLET" && me.alive && !me.has_chosen_bullet);
      const powerId = me.power ? me.power.id : "none";
      const bangOnLeft = me.bang_on_left !== false;
      const isGodfather = Boolean(me.is_godfather && me.alive);
      this.myBangOnLeft = bangOnLeft;
      const sig = `${powerId}|${bangs}|${clicks}|${canPick}|${bangOnLeft}|${isGodfather ? 1 : 0}`;

      // Do not tear down the card or crown currently held in Physics Inspect mode!
      if (sig === this._lastPersonalCardsSig) return;
      if (
        this.inspectState.active &&
        (this.inspectState.kind === "role" ||
          this.inspectState.kind === "card" ||
          this.inspectState.kind === "godfather_crown")
      ) {
        return;
      }
      this._lastPersonalCardsSig = sig;

      while (this.personalPropsGroup.children.length > 0) {
        this.personalPropsGroup.remove(this.personalPropsGroup.children.pop());
      }
      this.bangStackProp = null;
      this.clickStackProp = null;
      this.godfatherTokenProp = null;

      // 1. LEFT-FRONT ZONE: Compact Ornate 3D Special Role Card (seated FLUSH on enlarged felt y=0.091!)
      const roleProp = Props.createRoleCardProp(THREE, me.power || null);
      roleProp.group.position.set(-1.30, 0.091, 5.88);
      roleProp.group.rotation.y = 0.14;
      roleProp.hitbox.userData = {
        kind: "role_card",
        label: me.power ? `${me.power.badge} ${me.power.name} — Sürükleyerek çevir` : "Rol Kartı — Sürükleyerek çevir",
      };
      this.personalPropsGroup.add(roleProp.group);
      this.roleCardProp = roleProp;

      // 1b. COMPACT BAŞKEDİ (MAJOR) 3D CROWN TOKEN right in front of the local player when they hold Başkedi!
      if (isGodfather) {
        const gfToken = Props.createGodfatherTableToken(THREE);
        gfToken.group.position.set(-1.30, 0.091, 5.08);
        gfToken.group.rotation.y = 0.16;
        gfToken.hitbox.userData = {
          kind: "godfather_crown",
          label: "👑 BAŞKEDİ (Major) — 1 namluyu çevirir & ganimeti ilk seçer",
        };
        this.personalPropsGroup.add(gfToken.group);
        this.godfatherTokenProp = gfToken;
      }

      // 2 & 3. CENTER-FRONT ZONES: Compact Randomized Left/Right 3D BANG! & CLICK Stacks
      // When count reaches 0, the stack disappears completely from the table!
      const bangX = bangOnLeft ? -0.34 : 0.34;
      const clickX = bangOnLeft ? 0.34 : -0.34;

      if (bangs > 0) {
        const bangProp = Props.createBulletStack(THREE, "BANG", bangs, canPick);
        if (bangProp) {
          bangProp.group.position.set(bangX, 0.091, 6.00);
          bangProp.group.rotation.y = bangOnLeft ? 0.04 : -0.04;
          bangProp.hitbox.userData = {
            kind: "bullet_card",
            cardType: "BANG",
            side: bangOnLeft ? "left" : "right",
            count: bangs,
            playable: canPick && bangs > 0,
            label: `💥 BANG! (${bangs})`,
          };
          this.personalPropsGroup.add(bangProp.group);
          this.bangStackProp = bangProp;
        }
      }

      if (clicks > 0) {
        const clickProp = Props.createBulletStack(THREE, "CLICK", clicks, canPick);
        if (clickProp) {
          clickProp.group.position.set(clickX, 0.091, 6.00);
          clickProp.group.rotation.y = bangOnLeft ? -0.04 : 0.04;
          clickProp.hitbox.userData = {
            kind: "bullet_card",
            cardType: "CLICK",
            side: bangOnLeft ? "right" : "left",
            count: clicks,
            playable: canPick && clicks > 0,
            label: `🔫 CLICK (${clicks})`,
          };
          this.personalPropsGroup.add(clickProp.group);
          this.clickStackProp = clickProp;
        }
      }
    }

    /**
     * Renders every rival player's compact 3D Role Card + exact-count FACE-DOWN Black-Paw Bullet Stacks
     * + compact Başkedi (Major) Crown Token if they hold Başkedi!
     */
    _rebuildRivalTableCards(game, rotated, viewerId) {
      if (!window.PatiTableProps3D || !rotated) return;
      const THREE = this.THREE;
      const Props = window.PatiTableProps3D;

      const sig = rotated
        .filter((p) => p.id !== viewerId)
        .map((p) => `${p.id}:${p.alive ? 1 : 0}:${p.is_godfather ? 1 : 0}:${p.power ? p.power.id : "n"}:${p.hand_count}:${p.picked_slot || "0"}`)
        .join("|");
      if (sig === this._lastRivalCardsSig) return;
      if (this.inspectState.active && this.inspectState.kind === "rival_role") return;
      this._lastRivalCardsSig = sig;

      while (this.rivalCardsGroup.children.length > 0) {
        this.rivalCardsGroup.remove(this.rivalCardsGroup.children.pop());
      }
      this.rivalRoleCardHitboxes = [];

      const count = rotated.length;
      const seatRadius = 8.75;

      rotated.forEach((p, seatIdx) => {
        if (p.id === viewerId || !p.alive) return;

        const angle = Math.PI / 2 + (seatIdx / count) * Math.PI * 2;
        const sx = Math.cos(angle) * seatRadius;
        const sz = Math.sin(angle) * seatRadius;
        const facingCenter = Math.atan2(-sx, -sz);

        const seatAnchor = new THREE.Group();
        seatAnchor.position.set(sx, 0.091, sz);
        seatAnchor.rotation.y = facingCenter;

        // 1. Rival's compact Special Role Card (face-up & CLICKABLE to pick up and inspect in 3D!)
        if (p.power) {
          const roleProp = Props.createRoleCardProp(THREE, p.power);
          roleProp.group.scale.setScalar(0.92);
          roleProp.group.position.set(-1.02, 0, 2.48);
          roleProp.group.rotation.y = Math.PI - 0.14;
          if (roleProp.halo) roleProp.halo.visible = false;
          roleProp.hitbox.scale.set(1.25, 1.8, 1.25);
          roleProp.hitbox.userData = {
            kind: "rival_role_card",
            playerId: p.id,
            group: roleProp.group,
            label: `${p.name} • ${p.power.badge} ${p.power.name} — Sürükleyerek çevir`,
          };
          this.rivalRoleCardHitboxes.push(roleProp.hitbox);
          seatAnchor.add(roleProp.group);
        }

        // 1b. Compact Başkedi (Major) 3D Crown Token right in front of the rival who holds Başkedi!
        if (p.is_godfather) {
          const gfToken = Props.createGodfatherTableToken(THREE);
          gfToken.group.position.set(-1.02, 0, 3.16);
          gfToken.group.rotation.y = 0; // Front engraved "BAŞKEDİ ★ MAJOR ★" plaque faces the center table!
          seatAnchor.add(gfToken.group);
        }

        // 2. Rival's 2 FACE-DOWN Black-Paw Bullet Cards — ALWAYS rendered as 1 SINGLE card on left & 1 SINGLE card on right!
        // Other players can NEVER deduce how many cards remain or whether CLICK/BANG has run out!
        const hCount = Math.max(0, p.hand_count || 0);
        const hasLockedCard = Boolean(
          p.picked_slot &&
            ["CHOOSE_BULLET", "HOLD_UP", "KID_AIM", "CUNNING_SWAP", "GODFATHER_PRIVILEGE", "COURAGE", "SMART_SWAP"].includes(
              game.phase
            )
        );
        if (hCount > 0 || hasLockedCard) {
          const leftCard = Props.createHiddenBulletStack(THREE, 1);
          leftCard.position.set(-0.30, 0, 2.34);
          leftCard.rotation.y = Math.PI + 0.04;
          seatAnchor.add(leftCard);

          const rightCard = Props.createHiddenBulletStack(THREE, 1);
          rightCard.position.set(0.30, 0, 2.34);
          rightCard.rotation.y = Math.PI - 0.04;
          seatAnchor.add(rightCard);
        }

        // 3. Rival's Secret Locked Bullet Card slid forward on felt (face-down Black Paw!)
        if (hasLockedCard) {
          const lockedCard = Props.createHiddenBulletStack(THREE, 1);
          const pickX = p.picked_slot === "left" ? -0.30 : 0.30;
          lockedCard.position.set(pickX, 0, 3.08);
          lockedCard.rotation.y = Math.PI + (p.picked_slot === "left" ? 0.08 : -0.08);
          seatAnchor.add(lockedCard);
        }

        this.rivalCardsGroup.add(seatAnchor);
      });
    }

    _rebuildPersonalLootStashes(game, rotated, viewerId) {
      if (!window.PatiTableProps3D || !rotated) return;
      const THREE = this.THREE;
      const Props = window.PatiTableProps3D;

      const sig = rotated
        .map((p) => `${p.id}:${(p.loot_pile || []).map((c) => c.id).join(",")}`)
        .join("|");
      if (sig === this._lastStashSig) return;
      if (this.inspectState.active && this.inspectState.kind === "stash") return;
      this._lastStashSig = sig;

      while (this.stashGroup.children.length > 0) {
        this.stashGroup.remove(this.stashGroup.children.pop());
      }
      this.personalStashItems = [];

      const count = rotated.length;
      const seatRadius = 8.75;

      // Dedicated, tightly-grouped Seat 0 stash slots with a wide emerald felt buffer away from left/right neighbors!
      const myStashSlots = [
        { x: -2.42, z: 5.52, ry: 0.36 },
        { x: -3.14, z: 5.12, ry: 0.48 },
        { x: -2.18, z: 4.74, ry: 0.38 },
        { x: -2.92, z: 4.38, ry: 0.52 },
        { x:  2.42, z: 5.46, ry: -0.36 },
        { x:  3.12, z: 5.06, ry: -0.48 },
        { x:  2.18, z: 4.68, ry: -0.38 },
        { x:  2.90, z: 4.32, ry: -0.52 },
        { x: -3.68, z: 4.65, ry: 0.62 },
      ];

      rotated.forEach((p, seatIdx) => {
        const pile = p.loot_pile || [];
        if (!pile.length) return;

        const isMe = p.id === viewerId;
        const angle = Math.PI / 2 + (seatIdx / count) * Math.PI * 2;
        const sx = Math.cos(angle) * seatRadius;
        const sz = Math.sin(angle) * seatRadius;
        const facingCenter = Math.atan2(-sx, -sz);

        // Group bills into stacked neat bundles so table stays tidy even with 12+ cards!
        const bills = pile.filter((c) => c.type === "bill");
        const others = pile.filter((c) => c.type !== "bill");

        const renderQueue = [];
        // Stack bills up to 4 high per bundle slot
        bills.forEach((b, bIdx) => {
          renderQueue.push({
            card: b,
            slotIdx: Math.floor(bIdx / 4),
            stackTier: bIdx % 4,
            artIdx: bIdx,
          });
        });
        const billSlotsUsed = Math.ceil(bills.length / 4);
        others.forEach((o, oIdx) => {
          renderQueue.push({
            card: o,
            slotIdx: billSlotsUsed + oIdx,
            stackTier: 0,
            artIdx: oIdx,
          });
        });

        renderQueue.forEach((item) => {
          const prop = Props.createStashLootItem(THREE, item.card, this.textures, item.artIdx);
          if (isMe) {
            const slot = myStashSlots[item.slotIdx % myStashSlots.length];
            const extraStack = Math.floor(item.slotIdx / myStashSlots.length);
            const yBase = 0.091 + (item.stackTier + extraStack * 4) * 0.122;
            prop.group.position.set(
              slot.x + (item.stackTier % 2) * 0.025,
              yBase,
              slot.z - (item.stackTier % 2) * 0.02
            );
            prop.group.rotation.y = slot.ry + (item.stackTier - 1) * 0.07;
            prop.hitbox.userData = {
              kind: "stash_item",
              card: item.card,
              group: prop.group,
              label: `${item.card.label || "Ganimet"} — Sürükleyerek çevir`,
            };
            this.personalStashItems.push({ group: prop.group, hitbox: prop.hitbox, card: item.card });
          } else {
            // Place cleanly inside the rival cat's own private sector (wide gap from neighboring players!)
            const localX = -1.58 - (item.slotIdx % 2) * 0.56;
            const localZ = 2.42 + Math.floor(item.slotIdx / 2) * 0.48;
            const cosF = Math.cos(facingCenter);
            const sinF = Math.sin(facingCenter);
            const wx = sx + localX * cosF + localZ * sinF;
            const wz = sz - localX * sinF + localZ * cosF;
            prop.group.position.set(wx, 0.091 + item.stackTier * 0.108, wz);
            prop.group.rotation.y = facingCenter + (item.stackTier - 1) * 0.08;
            prop.group.scale.setScalar(0.78);
          }
          this.stashGroup.add(prop.group);
        });
      });
    }

    // ------------------------------------------------------------------
    // Physics-Driven 3D Object Inspection (Role Card, Collected Loot, Revolver!)
    // ------------------------------------------------------------------

    startInspect({ kind, mesh, hand = "left", label = "Sürükleyerek çevir", subType = null }) {
      if (!mesh) return;
      // One-armed rule: when left arm is severed (wounds >= 2), the surviving RIGHT hand handles all inspections —
      // and cannot inspect another object simultaneously while holding/aiming the revolver!
      const oneArmed = this.myWounds >= 2;
      if (oneArmed && kind !== "gun") {
        if (this.fpsGunState !== "ON_TABLE") {
          return;
        }
        hand = "right";
      }
      if (this.inspectState.active) this.stopInspect();

      const THREE = this.THREE;
      // Exit any hand gesture cleanly when picking up an object
      this.activeGesture.timer = 0;

      const worldPos = new THREE.Vector3();
      const worldQuat = new THREE.Quaternion();
      mesh.getWorldPosition(worldPos);
      mesh.getWorldQuaternion(worldQuat);

      this.inspectState.active = true;
      this.inspectState.kind = kind;
      this.inspectState.subType = subType;
      this.inspectState.mesh = mesh;
      this.inspectState.origParent = mesh.parent;
      this.inspectState.origPos.copy(mesh.position);
      this.inspectState.origQuat.copy(mesh.quaternion);
      this.inspectState.origScale.copy(mesh.scale);
      if ((kind === "center_loot" || kind === "rival_role") && mesh.parent !== this.scene) {
        this.scene.attach(mesh);
        mesh.scale.setScalar(kind === "rival_role" ? 1.0 : 0.92);
      }
      this.inspectState.hand = hand;
      this.inspectState.posSpring.snap(worldPos);
      // Clean heroic side-profile start angle for revolver inspection (no awkward backward/right-edge twist!)
      this.inspectState.rotEuler = kind === "gun" ? { x: 0.06, y: -0.32 } : { x: 0.06, y: 0.0 };
      this.inspectState.angVel = { x: 0, y: kind === "gun" ? 0.25 : 0.85 };
      this.inspectState.distOffset = 0;
      this.cylinderSpinAnim.active = false;
      this.cylinderSpinAnim.timer = 0;
      if (this.heroGun && this.heroGun.cylinderSwingPivot) {
        this.heroGun.cylinderSwingPivot.rotation.z = 0;
      }
      this.inspectState.label = label;

      if (window.patiAudio && window.patiAudio.playTick) {
        window.patiAudio.playTick();
      }
      if (this.callbacks.onInspectChange) {
        this.callbacks.onInspectChange({ active: true, kind, label });
      }
      if (this.callbacks.onInspectSync) {
        this._lastInspectSyncAt = performance.now();
        this._lastInspectSentRot = { x: this.inspectState.rotEuler.x, y: this.inspectState.rotEuler.y };
        this.callbacks.onInspectSync({
          active: true,
          kind,
          sub_type: kind === "card" ? "" : subType || "",
          rx: this.inspectState.rotEuler.x,
          ry: this.inspectState.rotEuler.y,
        });
      }
    }

    stopInspect() {
      if (!this.inspectState.active) return;
      const st = this.inspectState;
      st.active = false;

      if (st.kind === "gun") {
        // Close cylinder or reset slide cleanly & drop pistol back onto the emerald felt with real 6-DOF rigid-body physics!
        this.cylinderSpinAnim.active = false;
        this.cylinderSpinAnim.timer = 0;
        if (this.slideRackAnim) {
          this.slideRackAnim.active = false;
          this.slideRackAnim.timer = 0;
        }
        this._inspectSlidePullZ = 0;
        if (this.heroGun && this.heroGun.cylinderSwingPivot) {
          this.heroGun.cylinderSwingPivot.rotation.z = 0;
        }
        if (this.heroGun && this.heroGun.semiSlideGroup) {
          this.heroGun.semiSlideGroup.position.z = 0;
        }
        this.fpsGunState = "AIMING";
        this.triggerDropToTable(false);
      } else if (st.mesh) {
        if (st.origParent && st.mesh.parent !== st.origParent) {
          st.origParent.add(st.mesh);
        }
        st.mesh.position.copy(st.origPos);
        st.mesh.quaternion.copy(st.origQuat);
        st.mesh.scale.copy(st.origScale);
      }

      st.kind = null;
      st.mesh = null;
      if (this.callbacks.onInspectChange) {
        this.callbacks.onInspectChange({ active: false });
      }
      if (this.callbacks.onInspectSync) {
        this.callbacks.onInspectSync({ active: false });
      }
    }

    /**
     * Builds/updates the miniature 3D prop held by a rival cat while that multiplayer player inspects an item!
     */
    _syncRivalInspectProp(entry, inspectState) {
      if (!entry || !entry.remoteInspectPivot || !window.PatiTableProps3D) return;
      const THREE = this.THREE;
      const Props = window.PatiTableProps3D;

      if (!inspectState || !inspectState.active || inspectState.kind === "gun") {
        entry.remoteInspectPivot.visible = false;
        return;
      }

      const key = `${inspectState.kind}:${inspectState.sub_type || ""}:${entry.player && entry.player.power ? entry.player.power.id : ""}`;
      if (entry.remoteInspectKey !== key) {
        entry.remoteInspectKey = key;
        while (entry.remoteInspectPivot.children.length > 0) {
          entry.remoteInspectPivot.remove(entry.remoteInspectPivot.children.pop());
        }
        let propMesh = null;
        if (inspectState.kind === "role") {
          const rp = Props.createRoleCardProp(THREE, entry.player ? entry.player.power : null);
          if (rp.halo) rp.halo.visible = false;
          rp.group.rotation.x = Math.PI / 2;
          rp.group.scale.setScalar(1.05);
          propMesh = rp.group;
        } else if (inspectState.kind === "card") {
          // Always show a face-down BLACK-PAW card for secret bullet cards (zero ammo leak!)
          const hc = Props.createHiddenBulletStack(THREE, 1);
          hc.rotation.x = Math.PI / 2;
          hc.scale.setScalar(1.05);
          propMesh = hc;
        } else if (inspectState.kind === "godfather_crown") {
          const gf = Props.createGodfatherTableToken(THREE);
          gf.group.scale.setScalar(1.1);
          gf.group.position.y = -0.15;
          propMesh = gf.group;
        } else {
          const sub = inspectState.sub_type || "bill";
          const fakeCard = { type: sub, value: sub === "diamond" ? 10000 : 10000 };
          const item = Props.createStashLootItem(THREE, fakeCard, this.textures, 0);
          item.group.scale.setScalar(sub === "bill" ? 0.95 : 0.85);
          item.group.position.y = sub === "painting" ? -0.28 : -0.12;
          if (sub === "bill") item.group.rotation.x = 0.85;
          propMesh = item.group;
        }
        if (propMesh) entry.remoteInspectPivot.add(propMesh);
      }
      entry.remoteInspectPivot.visible = true;
    }

    // ------------------------------------------------------------------
    // Articulated 3D Cat-Paw Hand Gestures (OK, Middle Finger, Thumbs Up, Peace, Horns, Wave)
    // ------------------------------------------------------------------

    triggerHandGesture(gestureId) {
      if (!gestureId) return;
      const oneArmed = this.myWounds >= 2;
      if (oneArmed && this.fpsGunState !== "ON_TABLE") {
        // Single-hand limit: cannot hold the revolver and perform a separate gesture at the same time!
        return;
      }
      if (this.inspectState.active) this.stopInspect();
      const hand = oneArmed ? "right" : "left";
      this.activeGesture = {
        id: gestureId,
        timer: 2.6,
        duration: 2.6,
        hand,
      };
    }

    /**
     * Zero-Clip Biomechanical Thumb + Index Finger Pinch-Grip Pose!
     * Index/middle/ring/pinky stay flat & gently curved strictly BEHIND the back face of the card/loot,
     * while the opposable thumb wraps around the left edge onto the FRONT face!
     */
    _posePinchGripFingers(armRig, gripThickness = 0.02) {
      const s = armRig.side === "right" ? 1 : -1;
      const spread = Math.max(0, Math.min(0.22, gripThickness * 1.2));
      const setF = (name, baseX, tipX, splayY = 0, claw = 0.06) => {
        const f = armRig.fingers.find((x) => x.name === name);
        if (!f) return;
        f.basePivot.rotation.x = baseX;
        f.tipPivot.rotation.x = tipX;
        f.basePivot.rotation.y = f.spec.splay + splayY;
        f.claw.position.z = f.spec.len2 * (0.48 + claw * 0.25);
        f.claw.scale.setScalar(0.42 + claw * 0.35);
      };

      // All 4 back fingers extend completely flat/slightly back behind the card (ZERO clipping even at 360 deg spin!)
      setF("index",  -0.04, 0.02, -s * 0.02, 0.04);
      setF("middle", -0.02, 0.04,  0,        0.04);
      setF("ring",    0.04, 0.08,  s * 0.03, 0.04);
      setF("pinky",   0.10, 0.12,  s * 0.06, 0.04);

      // Opposable thumb rests cleanly on the outer rim without poking through the card!
      armRig.thumbBase.rotation.x = 0.56 - spread * 0.75;
      armRig.thumbBase.rotation.y = s * 0.24;
      armRig.thumbBase.rotation.z = -s * 0.08;
      armRig.thumbClaw.scale.setScalar(0.38);
    }

    /**
     * Textbook Trigger-Discipline Revolver Inspect Grip:
     * Index finger extends STRAIGHT FORWARD along the steel receiver above the trigger guard,
     * while middle/ring/pinky wrap securely around the walnut handle!
     */
    _poseTriggerDisciplineGrip(armRig) {
      const s = armRig.side === "right" ? 1 : -1;
      const setF = (name, baseX, tipX, splayY = 0, claw = 0.12) => {
        const f = armRig.fingers.find((x) => x.name === name);
        if (!f) return;
        f.basePivot.rotation.x = baseX;
        f.tipPivot.rotation.x = tipX;
        f.basePivot.rotation.y = f.spec.splay + splayY;
        f.claw.position.z = f.spec.len2 * (0.48 + claw * 0.28);
        f.claw.scale.setScalar(0.45 + claw * 0.35);
      };
      // Index finger straight & high along the receiver frame (OFF the trigger!)
      setF("index",  -0.14, 0.02, -s * 0.04, 0.08);
      // Middle, ring, pinky securely gripping the walnut handle
      setF("middle",  1.12, 1.05,  0,        0.18);
      setF("ring",    1.22, 1.12,  s * 0.03, 0.18);
      setF("pinky",   1.28, 1.15,  s * 0.06, 0.18);
      // Thumb resting cleanly along the frame near the cylinder latch
      armRig.thumbBase.rotation.x = 0.52;
      armRig.thumbBase.rotation.y = -s * 0.06;
      armRig.thumbBase.rotation.z = s * 0.08;
      armRig.thumbClaw.scale.setScalar(0.48);
    }

    _poseGestureFingers(armRig, gestureId, t) {
      const s = armRig.side === "right" ? 1 : -1;
      const setF = (name, baseX, tipX, splayY = 0, claw = 0.25) => {
        const f = armRig.fingers.find((x) => x.name === name);
        if (!f) return;
        f.basePivot.rotation.x = baseX;
        f.tipPivot.rotation.x = tipX;
        f.basePivot.rotation.y = f.spec.splay + splayY;
        f.claw.position.z = f.spec.len2 * (0.58 + claw * 0.30);
        f.claw.scale.setScalar(0.50 + claw * 0.45);
      };

      if (gestureId === "middle") {
        // 🖕 Middle finger straight up, all other fingers tightly curled into fist!
        setF("index",  1.35, 1.45, 0, 0.15);
        setF("middle", -0.08, -0.05, 0, 0.55);
        setF("ring",   1.38, 1.48, 0, 0.15);
        setF("pinky",  1.42, 1.48, 0, 0.15);
        armRig.thumbBase.rotation.x = 1.05;
        armRig.thumbBase.rotation.y = s * 0.12;
      } else if (gestureId === "ok") {
        // 👌 Thumb & index form crisp O-ring; middle, ring, pinky fanned cleanly!
        setF("index",  1.05, 1.25, -s * 0.14, 0.15);
        setF("middle", -0.08, 0.02, -s * 0.06, 0.35);
        setF("ring",   -0.06, 0.04, -s * 0.14, 0.35);
        setF("pinky",  -0.04, 0.06, -s * 0.22, 0.35);
        armRig.thumbBase.rotation.x = 0.92;
        armRig.thumbBase.rotation.y = s * 0.32;
      } else if (gestureId === "thumbsup") {
        // 👍 Tight fist with opposable thumb extended confidently!
        setF("index",  1.35, 1.45, 0, 0.15);
        setF("middle", 1.38, 1.48, 0, 0.15);
        setF("ring",   1.40, 1.48, 0, 0.15);
        setF("pinky",  1.42, 1.48, 0, 0.15);
        armRig.thumbBase.rotation.x = -0.35;
        armRig.thumbBase.rotation.y = s * 0.85;
      } else if (gestureId === "peace") {
        // ✌️ Index & middle splayed in crisp V; ring & pinky curled!
        setF("index",  -0.06, 0.0,  s * 0.20, 0.35);
        setF("middle", -0.06, 0.0, -s * 0.20, 0.35);
        setF("ring",   1.38, 1.48, 0, 0.15);
        setF("pinky",  1.42, 1.48, 0, 0.15);
        armRig.thumbBase.rotation.x = 1.05;
        armRig.thumbBase.rotation.y = s * 0.10;
      } else if (gestureId === "horns") {
        // 🤘 Index & pinky extended, middle & ring curled tightly!
        setF("index",  -0.06, 0.0,  s * 0.14, 0.55);
        setF("middle", 1.38, 1.48, 0, 0.15);
        setF("ring",   1.40, 1.48, 0, 0.15);
        setF("pinky",  -0.06, 0.0, -s * 0.14, 0.55);
        armRig.thumbBase.rotation.x = 0.95;
        armRig.thumbBase.rotation.y = s * 0.18;
      } else {
        // 👋 Wave: all fingers splayed open with playful oscillation!
        const w = Math.sin(t * 10) * 0.08;
        setF("index",  -0.06 + w, 0.02,  s * 0.14, 0.25);
        setF("middle", -0.06 - w, 0.02,  s * 0.04, 0.25);
        setF("ring",   -0.06 + w, 0.02, -s * 0.06, 0.25);
        setF("pinky",  -0.06 - w, 0.02, -s * 0.16, 0.25);
        armRig.thumbBase.rotation.x = -0.15;
        armRig.thumbBase.rotation.y = s * 0.72;
      }
    }

    // ------------------------------------------------------------------
    // Dramatic Physics-Driven Shootout FX (Recoil, Muzzle Flash, Smoke, Table-Bouncing Sparks)
    // ------------------------------------------------------------------

    _spawnSmokePuff(worldPos, vel) {
      const THREE = this.THREE;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xd8dce3,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      puff.position.copy(worldPos);
      this.fxGroup.add(puff);
      this.smokePuffs.push({ mesh: puff, vel, life: 1.15, maxLife: 1.15 });
    }

    triggerShootoutFX(events) {
      if (!this.ready || !events) return;
      const THREE = this.THREE;
      let anyBang = false;

      events.forEach((ev) => {
        const isMeShooting = ev.shooter_id === this.viewerId;
        const isMeHit = ev.target_id === this.viewerId && ev.outcome === "BANG";

        // FPS First-Person Revolver Recoil, Hammer Strike, Trigger Pull & Muzzle Flash!
        if (isMeShooting && this.fpsGunState !== "ON_TABLE") {
          this.triggerSpring.snap(1.0);
          this.triggerSpring.target = 0.0;
          this.hammerSpring.snap(0.0);
          this.hammerSpring.target = 0.0;
          this.cylinderTargetAngle += Math.PI / 3;

          const gunFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(this.heroGun.root.quaternion).normalize();
          const gunLeft = new THREE.Vector3(1, 0, 0).applyQuaternion(this.heroGun.root.quaternion).normalize();
          const gunUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.heroGun.root.quaternion).normalize();

          if (ev.outcome === "BANG") {
            // Authentic heavy revolver kickback & muzzle flip!
            this.gunPosSpring.impulse(
              gunFwd.clone().multiplyScalar(-3.1).addScaledVector(gunUp, 0.95)
            );
            this.gunQuatSpring.angularImpulse(
              gunLeft.clone().multiplyScalar(-16.5).addScaledVector(gunFwd, 4.2)
            );
            this.clawSpring.impulse(2.8);
            this.fpsRecoilPitch.impulse(0.14);
            this.fpsRecoilYaw.impulse((Math.random() - 0.5) * 0.07);
            this.fpsRecoilBack.impulse(0.24);
            this.muzzleFlashTimer = 0.085;
            if (this.heroGun && this.heroGun.isSemiAuto) {
              this.slideBlowback = 1.0;
            }

            const muzzleWorld = new THREE.Vector3();
            this.heroGun.muzzleAnchor.getWorldPosition(muzzleWorld);
            for (let s = 0; s < 7; s++) {
              this._spawnSmokePuff(
                muzzleWorld.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08, 0)),
                gunFwd.clone().multiplyScalar(0.6 + Math.random() * 0.9).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.65 + Math.random() * 0.5, (Math.random() - 0.5) * 0.4))
              );
            }
          } else if (ev.outcome === "CLICK") {
            // Crisp mechanical dry-fire hammer twitch
            this.gunQuatSpring.angularImpulse(gunLeft.clone().multiplyScalar(-2.4));
            this.gunPosSpring.impulse(gunFwd.clone().multiplyScalar(-0.32));
          }
        }

        // Hit flinch if viewer gets shot!
        if (isMeHit) {
          this.fpsRecoilPitch.impulse(-0.22);
          this.fpsRecoilYaw.impulse((Math.random() > 0.5 ? 1 : -1) * 0.24);
          this.shakeTime = 0.55;
          this.shakeStrength = 1.65;
        }

        if (ev.outcome !== "BANG") return;
        anyBang = true;
        const shooter = this.playerMeshes.get(ev.shooter_id);
        const target = this.playerMeshes.get(ev.target_id);
        if (!shooter || !target) return;

        // Spawn burst of glowing 3D sparks that bounce physically off the felt table!
        const origin = target.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        for (let i = 0; i < 20; i++) {
          const spark = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 6, 6),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff5e57 : 0xffd875 })
          );
          spark.position.copy(origin);
          const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 7.5,
            Math.random() * 5.2 + 1.5,
            (Math.random() - 0.5) * 7.5
          );
          this.fxGroup.add(spark);
          this.fxParticles.push({ mesh: spark, vel, life: 0.95 });
        }

        // Lightweight glowing muzzle flash sphere at shooter (avoids runtime PointLight shader recompilation stutter!)
        const flashMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xffc455, transparent: true, opacity: 0.92 })
        );
        flashMesh.position.copy(shooter.root.position).add(new THREE.Vector3(0, 1.5, 0));
        this.fxGroup.add(flashMesh);
        this.fxParticles.push({ mesh: flashMesh, vel: new THREE.Vector3(0, 0.8, 0), life: 0.22 });
      });

      if (anyBang) {
        this.shakeTime = Math.max(this.shakeTime, 0.42);
        this.shakeStrength = Math.max(this.shakeStrength, 1.0);
      }
    }

    // ------------------------------------------------------------------
    // FPS Cat Paw & Physics Draw Animation Step (runs every frame)
    // ------------------------------------------------------------------

    _computeAimBasisQuat(fromPos, toPos, rollOffset = 0.08) {
      const THREE = this.THREE;
      const fwd = new THREE.Vector3().subVectors(toPos, fromPos);
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
      else fwd.normalize();

      const worldUp = new THREE.Vector3(0, 1, 0);
      const left = new THREE.Vector3().crossVectors(worldUp, fwd);
      if (left.lengthSq() < 1e-6) left.set(1, 0, 0);
      else left.normalize();
      const up = new THREE.Vector3().crossVectors(fwd, left).normalize();

      // Basis: +X = left, +Y = up, +Z = fwd (matches hero revolver local axes!)
      const mat = new THREE.Matrix4().makeBasis(left, up, fwd);
      const q = new THREE.Quaternion().setFromRotationMatrix(mat);

      if (rollOffset !== 0) {
        const rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rollOffset);
        q.multiply(rollQ);
      }
      return q;
    }

    _updateFPSPhysicsAndPaws(dt, t) {
      if (this.cameraMode !== "fps") return;
      const THREE = this.THREE;
      const game = this.lastGameState;
      const me = game && game.players ? game.players.find((p) => p.id === this.viewerId) : null;

      // Compute camera basis vectors for natural ergonomic shoulder & weapon alignment
      const camPos = this.camera.position.clone();
      const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
      const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();

      // Determine whether the player has an active locked target in a shootout/standoff phase
      let lockedTargetEntry = null;
      const inStandOffPhase = game && DRAW_PHASES.has(game.phase);
      if (
        inStandOffPhase &&
        me &&
        me.target_id &&
        this.playerMeshes.has(me.target_id)
      ) {
        lockedTargetEntry = this.playerMeshes.get(me.target_id);
      }

      const activeHoverSeat = this.domHoveredSeatId || this.hoveredSeatId;
      let targetCatEntry = lockedTargetEntry;
      if (!targetCatEntry && activeHoverSeat && activeHoverSeat !== this.viewerId && this.playerMeshes.has(activeHoverSeat)) {
        targetCatEntry = this.playerMeshes.get(activeHoverSeat);
      }

      // Compute smooth, responsive world aim target with ZERO distance jumps!
      let desiredAimTarget = new THREE.Vector3();
      if (targetCatEntry) {
        desiredAimTarget.copy(targetCatEntry.root.position).add(new THREE.Vector3(0, 1.46, 0));

        // Gently assist FPS head-turn toward locked side-seat rival so wrist stays natural
        if (lockedTargetEntry && !this.isDragging) {
          const toLocked = desiredAimTarget.clone().sub(this.fpsBaseEye);
          const worldYaw = Math.atan2(-toLocked.x, -toLocked.z);
          this.targetFpsYawOffset += (Math.max(-0.5, Math.min(0.5, worldYaw * 0.4)) - this.targetFpsYawOffset) * Math.min(1, dt * 4.5);
        }
      } else {
        // Project cursor ray onto a smooth constant-radius aiming sphere (dist = 10.5) so the gun
        // sweeps cleanly left, right, up & down directly toward your cursor with zero weird jumps!
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const ray = this.raycaster.ray;
        desiredAimTarget.copy(ray.origin).addScaledVector(ray.direction, 10.5);
        // Clamp vertical range comfortably between tabletop loot & cat head height
        desiredAimTarget.y = Math.max(0.35, Math.min(2.95, desiredAimTarget.y));
      }

      this.liveAimWorldPoint.lerp(desiredAimTarget, Math.min(1, dt * 20));

      // Compute ergonomic aim offset metrics for natural shoulder/wrist alignment & inertial sway
      const aimDirFromEye = this.liveAimWorldPoint.clone().sub(camPos).normalize();
      const aimSide = Math.max(-0.85, Math.min(0.85, aimDirFromEye.dot(camRight)));
      const aimVert = Math.max(-0.45, Math.min(0.45, aimDirFromEye.dot(camUp)));
      this.aimYawSpring.target = -aimSide;
      const smoothYaw = this.aimYawSpring.step(dt);
      const aimYawVel = this.aimYawSpring.velocity;

      const duckFactor = this.fpsDuckSpring.value;

      // Tension micro-tremor when rival guns are pointed at you during COURAGE!
      let tremorAmp = 0.003;
      if (game && game.phase === "COURAGE" && me) {
        const threatCount = (game.players || []).filter((p) => p.alive && p.target_id === me.id).length;
        tremorAmp = 0.003 + threatCount * 0.0045;
      }
      const breatheY = Math.sin(t * 2.1) * 0.014;
      const tremorX = Math.sin(t * 17.3) * tremorAmp;
      const tremorY = Math.cos(t * 14.1) * tremorAmp;

      // Shoulders shift naturally with aim direction so forearm, wrist & revolver stay aligned!
      const isAimingNow = this.fpsGunState === "AIMING" || this.fpsGunState === "DRAW_SNATCH";
      const shoulderSideShift = isAimingNow ? aimSide * 0.22 : 0;
      const rightShoulder = camPos
        .clone()
        .addScaledVector(camRight, 0.80 + shoulderSideShift)
        .addScaledVector(camUp, -0.84)
        .addScaledVector(camFwd, -0.10);
      const leftShoulder = camPos
        .clone()
        .addScaledVector(camRight, -0.94)
        .addScaledVector(camUp, -0.88)
        .addScaledVector(camFwd, -0.15);

      const rightPole = camRight.clone().multiplyScalar(0.50).addScaledVector(camUp, -0.86).normalize();
      const leftPole = camRight.clone().multiplyScalar(-0.55).addScaledVector(camUp, -0.85).normalize();

      // ---- RIGHT PAW + HERO REVOLVER STATE MACHINE ----
      let rightWristWorld = new THREE.Vector3();
      let rightPawQuatWorld = new THREE.Quaternion();
      const inspectingGun = this.inspectState.active && this.inspectState.kind === "gun";

      if (inspectingGun) {
        // Right paw holds the Hero Revolver up in Physics Inspection Mode (drag to spin & flip!)
        const st = this.inspectState;
        st.rotEuler.x += st.angVel.x * dt;
        st.rotEuler.y += st.angVel.y * dt;
        const damp = Math.exp(-5.4 * dt);
        st.angVel.x *= damp;
        st.angVel.y *= damp;
        st.rotEuler.x = Math.max(-1.45, Math.min(1.45, st.rotEuler.x));

        const inspectTarget = camPos
          .clone()
          .addScaledVector(camFwd, 1.48 + st.distOffset)
          .addScaledVector(camUp, -0.17 + breatheY * 0.4)
          .addScaledVector(camRight, -0.10);
        st.posSpring.target.copy(inspectTarget);
        const curPos = st.posSpring.step(dt);

        // Step Juicy Tactile 2-Handed Weapon Inspection Action:
        //  - Revolver: Swing-Out 6-Chamber Roulette Cylinder Spin & Snap-Shut!
        //  - Semi-Auto Pistols: John-Wick Slide Pull-Back Press Check (exposes gleaming brass round!) & Forward Slam!
        let cylSwingAngle = 0;
        let slidePullZ = 0;
        let gunRollKick = 0;
        let spinAddYaw = 0;
        let spinAddPitch = 0;
        let spinTremor = 0;

        if (this.slideRackAnim && this.slideRackAnim.active) {
          this.slideRackAnim.timer = Math.max(0, this.slideRackAnim.timer - dt);
          const p = 1 - this.slideRackAnim.timer / this.slideRackAnim.duration;
          const ease = (v) => v * v * (3 - 2 * v);
          if (p < 0.26) {
            // Tilt pistol cleanly toward viewer to admire ejection port & serrations
            const k = ease(p / 0.26);
            spinAddYaw = 0.36 * k;
            spinAddPitch = 0.14 * k;
            gunRollKick = 0.24 * k;
          } else if (p < 0.56) {
            // Left paw grips serrations & pulls slide back exposing the brass cartridge!
            const k = ease((p - 0.26) / 0.30);
            slidePullZ = -0.155 * k;
            spinAddYaw = 0.36 + 0.06 * k;
            spinAddPitch = 0.14 - 0.04 * k;
            gunRollKick = 0.24 + 0.05 * k;
            if (!this.slideRackAnim.pullPlayed && k > 0.08) {
              this.slideRackAnim.pullPlayed = true;
              if (window.patiAudio && window.patiAudio.playSlideRackPull) window.patiAudio.playSlideRackPull();
            }
          } else if (p < 0.72) {
            // Hold open briefly so the player clearly sees the gleaming chambered brass round!
            slidePullZ = -0.155;
            spinAddYaw = 0.42;
            spinAddPitch = 0.10;
            gunRollKick = 0.29;
          } else if (p < 0.86) {
            // Crisp spring-loaded forward SLAM locking the chamber!
            const k = ease((p - 0.72) / 0.14);
            slidePullZ = -0.155 * (1 - k);
            spinAddYaw = 0.42 * (1 - k);
            spinAddPitch = 0.10 * (1 - k);
            gunRollKick = 0.29 * (1 - k) - 0.22 * Math.sin(k * Math.PI);
            if (!this.slideRackAnim.slamPlayed && k > 0.55) {
              this.slideRackAnim.slamPlayed = true;
              this.fpsRecoilPitch.impulse(0.016);
              if (window.patiAudio && window.patiAudio.playSlideRackSlam) window.patiAudio.playSlideRackSlam();
            }
          } else {
            slidePullZ = 0;
            gunRollKick = 0;
          }
          if (this.slideRackAnim.timer <= 0) {
            this.slideRackAnim.active = false;
            slidePullZ = 0;
          }
        } else if (this.cylinderSpinAnim && this.cylinderSpinAnim.active) {
          this.cylinderSpinAnim.timer = Math.max(0, this.cylinderSpinAnim.timer - dt);
          const p = 1 - this.cylinderSpinAnim.timer / this.cylinderSpinAnim.duration;
          const ease = (v) => v * v * (3 - 2 * v);
          if (p < 0.18) {
            // Phase 1: Snappy latch pop & bouncy crane swing OUT to the LEFT (-1.45 rad)!
            const k = ease(p / 0.18);
            const bounce = Math.sin(k * Math.PI) * 0.09;
            cylSwingAngle = -1.45 * k - bounce;
            spinAddYaw = 0.55 * k;
            spinAddPitch = 0.15 * k;
            gunRollKick = 0.28 * k;
          } else if (p < 0.76) {
            // Phase 2: Real decelerating free-spin drum physics + per-chamber ratchet clicks!
            cylSwingAngle = -1.45;
            spinAddYaw = 0.55;
            spinAddPitch = 0.15;
            if (!this.cylinderSpinAnim.flickStarted && p > 0.24) {
              this.cylinderSpinAnim.flickStarted = true;
              this.cylinderSpinVel = 36.0; // Blazing initial flick spin!
            }
            if (this.cylinderSpinVel > 0.05) {
              this.cylinderFreeAngle += this.cylinderSpinVel * dt;
              this.cylinderSpinVel *= Math.exp(-2.15 * dt);
              this.cylinderTargetAngle = this.cylinderFreeAngle;
              this.cylinderAngleSpring.snap(this.cylinderFreeAngle);
              const chamberIdx = Math.floor(this.cylinderFreeAngle / (Math.PI / 3));
              if (chamberIdx !== this._lastCylinderRatchetIdx) {
                this._lastCylinderRatchetIdx = chamberIdx;
                const spdNorm = Math.min(1, this.cylinderSpinVel / 28.0);
                spinTremor = (Math.random() - 0.5) * 0.03 * spdNorm;
                if (window.patiAudio && window.patiAudio.playCylinderRatchet) {
                  window.patiAudio.playCylinderRatchet(spdNorm);
                }
              }
            }
            gunRollKick = 0.28 + spinTremor + Math.sin((p - 0.18) * Math.PI * 3.0) * 0.04;
          } else if (p < 0.90) {
            // Phase 3: Snappy cowboy wrist flick & heavy metallic CLACK shutting the cylinder!
            const k = ease((p - 0.76) / 0.14);
            cylSwingAngle = -1.45 * (1 - k);
            spinAddYaw = 0.55 * (1 - k);
            spinAddPitch = 0.15 * (1 - k);
            gunRollKick = 0.28 * (1 - k) - 0.30 * Math.sin(k * Math.PI);
            if (!this.cylinderSpinAnim.snapPlayed && k > 0.68) {
              this.cylinderSpinAnim.snapPlayed = true;
              this.cylinderSpinVel = 0;
              this.fpsRecoilPitch.impulse(0.014); // Crisp tactile lock-in jolt!
              if (window.patiAudio && window.patiAudio.playCylinderSnapShut) {
                window.patiAudio.playCylinderSnapShut();
              }
            }
          } else {
            cylSwingAngle = 0;
            gunRollKick = 0;
          }
          if (this.cylinderSpinAnim.timer <= 0) {
            this.cylinderSpinAnim.active = false;
            this.cylinderSpinVel = 0;
            cylSwingAngle = 0;
          }
        }
        if (this.heroGun && this.heroGun.cylinderSwingPivot) {
          this.heroGun.cylinderSwingPivot.rotation.z = cylSwingAngle;
        }
        this._inspectSlidePullZ = slidePullZ;

        const baseQ = this.camera.quaternion.clone();
        const spinQ = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(st.rotEuler.x + spinAddPitch, -Math.PI * 0.42 + st.rotEuler.y + spinAddYaw, gunRollKick, "YXZ")
        );
        const curQuat = baseQ.multiply(spinQ);
        this.heroGun.root.position.copy(curPos);
        this.heroGun.root.quaternion.copy(curQuat);

        const wristLocal = new THREE.Vector3(-0.095, -0.04, -0.11);
        rightWristWorld.copy(wristLocal).applyQuaternion(curQuat).add(curPos);
        const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.50);
        const qSlope = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.26);
        rightPawQuatWorld.copy(curQuat).multiply(qSlope.multiply(qRoll));
        this.gripSpring.target = 0.85;
        this.splaySpring.target = 0.0;
        this.clawSpring.target = 0.30;
        this.rightPawPosSpring.snap(rightWristWorld);
        this.rightPawQuatSpring.snap(rightPawQuatWorld);
      } else if (this.fpsGunState === "ON_TABLE") {
        // 1) Step real 6-DOF RigidBody3D for revolver resting/bouncing on the emerald felt!
        this.heroGunBody.step(dt);
        this.heroGun.root.position.copy(this.heroGunBody.position);
        this.heroGun.root.quaternion.copy(this.heroGunBody.quaternion);

        const rightBusyInspectOrGesture = Boolean(
          (this.inspectState.active &&
            this.inspectState.kind !== "gun" &&
            this.inspectState.mesh &&
            (this.myWounds >= 2 || this.inspectState.hand === "right")) ||
            (this.activeGesture.timer > 0 && this.activeGesture.hand === "right")
        );

        // 2) Right paw rests naturally on the felt ONLY when not inspecting or gesturing with the surviving right hand!
        if (!rightBusyInspectOrGesture) {
          if (this.cardPlayAnim && this.cardPlayAnim.hand === "right") {
            this.cardPlayAnim.timer -= dt;
            this.rightPawPosSpring.target.copy(this.cardPlayAnim.targetPos);
            this.splaySpring.target = 0.35;
            this.clawSpring.target = 0.28;
            if (this.cardPlayAnim.timer <= 0) this.cardPlayAnim = null;
          } else if (this.bulletTapTimer > 0) {
            this.bulletTapTimer = Math.max(0, this.bulletTapTimer - dt);
            const tapPos = this.heroGunBody.position.clone().add(new THREE.Vector3(0.16, 0.24, 0.22));
            this.rightPawPosSpring.target.copy(tapPos);
            this.splaySpring.target = 0.35;
            this.clawSpring.target = 0.35;
          } else if (duckFactor > 0.35) {
            // Bracing paw firmly on top of the mahogany rim while crouching behind the enlarged table!
            this.rightPawPosSpring.target.set(1.18, 0.56, 7.16);
            this.splaySpring.target = 0.55;
            this.clawSpring.target = 0.45;
          } else if (
            this.hoveredProp &&
            (this.hoveredProp.kind === "hero_gun" ||
              (this.hoveredProp.kind === "bullet_card" && this.hoveredProp.side === "right"))
          ) {
            const hp = this.hoveredProp.kind === "hero_gun"
              ? this.heroGunBody.position.clone().add(new THREE.Vector3(0.28, 0.24, 0.38))
              : new THREE.Vector3(0.76, 0.36, 6.22);
            this.rightPawPosSpring.target.copy(hp);
            this.splaySpring.target = 0.32;
            this.clawSpring.target = 0.20;
          } else {
            this.rightPawPosSpring.target.set(
              this.rightPawRestPos.x + Math.sin(t * 1.4) * 0.025,
              this.rightPawRestPos.y + breatheY * 0.45,
              this.rightPawRestPos.z + Math.cos(t * 1.1) * 0.02
            );
            this.splaySpring.target = 0.1;
            this.clawSpring.target = 0.12;
          }

          this.rightPawPosSpring.omega = 16;
          this.rightPawPosSpring.zeta = 0.8;
          rightWristWorld.copy(this.rightPawPosSpring.step(dt));

          // Paw faces forward toward the revolver / center of table with palm facing down onto felt
          const lookAtGun = this.heroGunBody.position.clone().add(new THREE.Vector3(-0.35, -0.05, -0.6));
          const restQ = this._computeAimBasisQuat(rightWristWorld, lookAtGun, -0.18);
          this.rightPawQuatSpring.target.copy(restQ);
          rightPawQuatWorld.copy(this.rightPawQuatSpring.step(dt));
        }
      } else if (this.fpsGunState === "DRAW_REACH") {
        // Revolver still physically on the table while cat paw rockets down onto the grip!
        this.heroGunBody.step(dt);
        this.heroGun.root.position.copy(this.heroGunBody.position);
        this.heroGun.root.quaternion.copy(this.heroGunBody.quaternion);

        this.drawStateTimer += dt;
        const gripWorld = new THREE.Vector3();
        this.heroGun.gripAnchor.getWorldPosition(gripWorld);

        // Paw target = slightly behind & above the revolver grip so fingers wrap cleanly onto it
        const grabApproach = gripWorld.clone().add(new THREE.Vector3(0.08, 0.09, 0.14));
        this.rightPawPosSpring.target.copy(grabApproach);
        rightWristWorld.copy(this.rightPawPosSpring.step(dt));

        const grabQ = this._computeAimBasisQuat(rightWristWorld, gripWorld.clone().add(new THREE.Vector3(-0.2, -0.15, -0.4)), -0.35);
        this.rightPawQuatSpring.target.copy(grabQ);
        rightPawQuatWorld.copy(this.rightPawQuatSpring.step(dt));

        const distToGrip = rightWristWorld.distanceTo(grabApproach);
        if (distToGrip < 0.30 || this.drawStateTimer > 0.16) {
          // CINEMATIC AUTOMATIC PHYSICAL GRAB & SNATCH OFF THE TABLE!
          this.fpsGunState = "DRAW_SNATCH";
          this.drawStateTimer = 0;

          // Golden draw-ring & sparkle effect right where the paw snatches the gun off the felt!
          this._spawnDrawBurstFX(this.heroGunBody.position);
          this.cylinderTargetAngle += Math.PI / 3;
          this.fpsRecoilPitch.impulse(0.036); // Crisp confident draw lift feel!

          // Seamless pose handoff from RigidBody3D -> Held Spring Physics (zero pop!)
          this.gunPosSpring.snap(this.heroGunBody.position);
          this.gunQuatSpring.snap(this.heroGunBody.quaternion);
          this.gunPosSpring.omega = 28;
          this.gunPosSpring.zeta = 0.72;
          this.gunQuatSpring.omega = 26;
          this.gunQuatSpring.zeta = 0.68;

          // Authentic upward snatch & barrel-whip angular impulse!
          this.gunPosSpring.impulse(new THREE.Vector3(-0.35, 4.2, 2.4));
          this.gunQuatSpring.angularImpulse(new THREE.Vector3(-3.8, 2.6, -6.8));

          // Fingers snap closed tightly around walnut grip + claws slightly flex
          this.gripSpring.target = 1.0;
          this.splaySpring.target = 0.0;
          this.clawSpring.target = 0.58;

          if (window.patiAudio && window.patiAudio.playGunGrab) {
            window.patiAudio.playGunGrab();
          }
          this._notifyModeChange();
        }
      } else {
        // DRAW_SNATCH or AIMING: Revolver is gripped physically in the cat's right paw!
        this.drawStateTimer += dt;
        if (this.fpsGunState === "DRAW_SNATCH" && this.drawStateTimer > 0.18) {
          this.fpsGunState = "AIMING";
          // Critically-damped smooth weapon handling
          this.gunPosSpring.omega = 24;
          this.gunPosSpring.zeta = 0.84;
          this.gunQuatSpring.omega = 24;
          this.gunQuatSpring.zeta = 0.82;
          this.clawSpring.target = 0.42;
        }

        // Ergonomic FPS hold position that pivots cleanly while rotating fully toward liveAimWorldPoint!
        const aimHoldPos = camPos
          .clone()
          .addScaledVector(camRight, 0.40 + aimSide * 0.14 + tremorX)
          .addScaledVector(camUp, -0.31 + aimVert * 0.14 + breatheY + tremorY)
          .addScaledVector(camFwd, 1.44 - Math.abs(aimSide) * 0.10);

        this.gunPosSpring.target.copy(aimHoldPos);

        // Aim barrel directly from muzzle position toward liveAimWorldPoint (or sweep toward redirected target when Başkedi commands!)
        const muzzleOriginApprox = this.gunPosSpring.value.clone().add(new THREE.Vector3(0, 0.23, 0));
        let gunAimTarget = this.liveAimWorldPoint;
        let extraCommandRoll = 0;

        const isMyGfCmd =
          this.gfCommandAnim &&
          this.gfCommandAnim.timer > 0 &&
          this.gfCommandAnim.godfatherId === this.viewerId;
        const isMyGfChoosing =
          this.lastGameState &&
          this.lastGameState.phase === "GODFATHER_PRIVILEGE" &&
          this.lastGameState.godfather_id === this.viewerId &&
          this.interactiveState.selectedSeatId;

        if (isMyGfCmd) {
          const prog = 1 - this.gfCommandAnim.timer / this.gfCommandAnim.maxTime;
          const shooterEntry = this.playerMeshes.get(this.gfCommandAnim.shooterId);
          const newTargetEntry = this.playerMeshes.get(this.gfCommandAnim.newTargetId);
          if (shooterEntry && newTargetEntry) {
            const sweepK = Math.max(0, Math.min(1, (prog - 0.24) / 0.44));
            const smoothK = sweepK * sweepK * (3 - 2 * sweepK);
            const jab = prog > 0.65 ? Math.sin((prog - 0.65) * Math.PI * 6) * 0.25 : 0;
            gunAimTarget = shooterEntry.worldPos
              .clone()
              .lerp(newTargetEntry.worldPos, smoothK)
              .add(new THREE.Vector3(0, 0.35 + jab, 0));
            extraCommandRoll = -0.35 * Math.sin(prog * Math.PI);
          }
        } else if (isMyGfChoosing) {
          const hoverId = this.hoveredSeatId || this.domHoveredSeatId;
          const hoverEntry = hoverId ? this.playerMeshes.get(hoverId) : null;
          if (hoverEntry) {
            gunAimTarget = hoverEntry.worldPos.clone().add(new THREE.Vector3(0, 0.35, 0));
            extraCommandRoll = -0.18;
          }
        }

        // Subtle natural inertial roll sway when sweeping the gun left/right
        const swayRoll = Math.max(-0.38, Math.min(0.32, 0.06 - aimYawVel * 0.045 + extraCommandRoll));
        const aimQuat = this._computeAimBasisQuat(muzzleOriginApprox, gunAimTarget, swayRoll);
        this.gunQuatSpring.target.copy(aimQuat);

        // Step coupled gun spring-dampers
        const gunPos = this.gunPosSpring.step(dt);
        const gunQuat = this.gunQuatSpring.step(dt);

        this.heroGun.root.position.copy(gunPos);
        this.heroGun.root.quaternion.copy(gunQuat);

        // Couple right cat paw wrist FLUSH against the right face of the curved walnut grip!
        // Right grip face is at x=-0.052, palm pad is at y_paw=-0.062 -> wrist at x=-0.092 keeps palm flush with ZERO poke-through!
        const wristLocalOffset = new THREE.Vector3(-0.092, -0.026, -0.098);
        rightWristWorld.copy(wristLocalOffset).applyQuaternion(gunQuat).add(gunPos);

        // First roll +90 deg around Z (palm faces +X_gun left onto right grip face, index at +Y_gun top, fingers along +Z_gun),
        // then tilt +0.26 rad around gun's +X axis to follow the walnut grip's exact ergonomic slope!
        const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.50);
        const qSlope = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.26);
        const pawGripAlign = qSlope.multiply(qRoll);
        rightPawQuatWorld.copy(gunQuat).multiply(pawGripAlign);

        // Keep rightPawPosSpring synchronized in case we drop the gun
        this.rightPawPosSpring.snap(rightWristWorld);
        this.rightPawQuatSpring.snap(rightPawQuatWorld);
      }

      // ---- OBJECT INSPECTION & HAND GESTURES (Routed cleanly to LEFT hand normally, or surviving RIGHT hand when 1-armed!) ----
      const inspectingObj =
        this.inspectState.active && this.inspectState.kind !== "gun" && this.inspectState.mesh;
      const inspectHand = inspectingObj ? (this.myWounds >= 2 ? "right" : this.inspectState.hand || "left") : null;
      const inspectingWithRight = Boolean(inspectingObj && inspectHand === "right");
      const inspectingWithLeft = Boolean(inspectingObj && inspectHand !== "right");

      let gestureActive = false;
      if (this.activeGesture.timer > 0) {
        this.activeGesture.timer = Math.max(0, this.activeGesture.timer - dt);
        gestureActive = this.activeGesture.timer > 0 && !inspectingObj;
      }
      const rightGestureActive = Boolean(
        gestureActive && this.activeGesture.hand === "right" && this.fpsGunState === "ON_TABLE"
      );
      const leftGestureActive = Boolean(
        gestureActive && this.activeGesture.hand !== "right" && this.myWounds < 2
      );

      let leftWristWorld = this.leftPawPosSpring.value.clone();
      let leftPawQuatWorld = this.leftPawQuatSpring.value.clone();

      if (inspectingObj) {
        // Tabletop Simulator-style 3D Physics Inspection:
        // Works seamlessly with LEFT paw (2 arms) OR surviving RIGHT paw (1 arm left, zero floating objects!)
        const st = this.inspectState;
        st.rotEuler.x += st.angVel.x * dt;
        st.rotEuler.y += st.angVel.y * dt;
        const damp = Math.exp(-5.4 * dt);
        st.angVel.x *= damp;
        st.angVel.y *= damp;
        st.rotEuler.x = Math.max(-1.45, Math.min(1.45, st.rotEuler.x));

        const isCard = st.kind === "role" || st.kind === "rival_role" || st.kind === "card";
        const isCrown = st.kind === "godfather_crown";
        const isLootItem = st.kind === "stash" || st.kind === "center_loot";
        const isBill = isLootItem && st.subType === "bill";
        const isDiamond = isLootItem && st.subType === "diamond";
        const isPainting = isLootItem && st.subType === "painting";
        const isCenterBill = st.kind === "center_loot" && st.subType === "bill";
        const baseDist = isCard ? 1.56 : isCrown ? 1.62 : isBill ? 2.04 : isPainting ? 1.92 : 1.98;
        const vertOffset = isPainting ? -0.44 : isDiamond ? -0.34 : isCrown ? -0.26 : isCenterBill ? -0.36 : -0.16;

        const inspectTarget = camPos
          .clone()
          .addScaledVector(camFwd, baseDist + st.distOffset)
          .addScaledVector(camUp, vertOffset + breatheY * 0.4)
          .addScaledVector(camRight, inspectingWithRight ? -0.22 : 0.02);
        st.posSpring.target.copy(inspectTarget);
        const objPos = st.posSpring.step(dt);

        // Orient inspected object facing cleanly toward the viewer + user's inertial 3D spin!
        const baseOrient = this.camera.quaternion.clone();
        const basePitch = isCard
          ? Math.PI / 2
          : isCrown
          ? 0.22
          : isCenterBill
          ? 0.08
          : isBill
          ? 0.92
          : isPainting
          ? 0.22
          : isDiamond
          ? 0.24
          : 0.14;
        const faceCamQ = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(basePitch + st.rotEuler.x, st.rotEuler.y, 0, "YXZ")
        );
        const objQuat = baseOrient.multiply(faceCamQ);
        st.mesh.position.copy(objPos);
        st.mesh.quaternion.copy(objQuat);

        // Mathematically ZERO-CLIP 360° plane projection using the ACTUAL objQuat:
        // The holding paw ALWAYS stays strictly on the far face away from the camera & strictly outside the card's true rotated edge!
        const isFlatTopObj = isCard || (isBill && !isCenterBill);
        const actualRight = new THREE.Vector3(1, 0, 0).applyQuaternion(objQuat).normalize();
        const actualFront = (isFlatTopObj ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1))
          .applyQuaternion(objQuat)
          .normalize();
        // Whichever normal points AWAY from the camera (dot with camFwd >= 0) is the safe back side!
        const awayNormal = actualFront.dot(camFwd) >= 0 ? actualFront.clone() : actualFront.clone().negate();
        const nearNormal = awayNormal.clone().negate();
        // Choose whichever horizontal edge sits on the holding arm's side (+camRight for right arm, -camRight for left arm)
        const armSide = inspectingWithRight ? 1 : -1;
        const outerEdgeDir =
          actualRight.dot(camRight) * armSide >= 0 ? actualRight.clone() : actualRight.clone().negate();
        const inwardDir = outerEdgeDir.clone().negate();
        let cardUp = new THREE.Vector3().crossVectors(nearNormal, actualRight).normalize();
        if (cardUp.dot(camUp) < 0) cardUp.negate();

        const pawZ = inwardDir.clone().multiplyScalar(0.84).addScaledVector(cardUp, 0.54).normalize();
        const pawY = awayNormal.clone();
        const pawX = new THREE.Vector3().crossVectors(pawY, pawZ).normalize();
        const orthoPawY = new THREE.Vector3().crossVectors(pawZ, pawX).normalize();
        const pawBasisMat = new THREE.Matrix4().makeBasis(pawX, orthoPawY, pawZ);
        const desiredPawQ = new THREE.Quaternion().setFromRotationMatrix(pawBasisMat);

        const halfW = isCard ? 0.27 : isCrown ? 0.21 : isCenterBill ? 0.44 : isBill ? 0.34 : isPainting ? 0.27 : isDiamond ? 0.24 : 0.26;
        const backDepth = isCard ? 0.088 : isCrown ? 0.115 : isBill ? 0.132 : isPainting ? 0.105 : 0.115;
        const edgeY = isCard ? -0.18 : isCrown ? 0.12 : isPainting ? 0.24 : isDiamond ? 0.16 : isCenterBill ? 0.20 : isBill ? -0.06 : 0.02;

        const desiredWrist = objPos
          .clone()
          .addScaledVector(outerEdgeDir, halfW + 0.118)
          .addScaledVector(cardUp, edgeY - 0.04)
          .addScaledVector(awayNormal, backDepth);

        if (inspectingWithRight) {
          this.rightPawPosSpring.omega = 28;
          this.rightPawPosSpring.zeta = 0.78;
          this.rightPawQuatSpring.target.copy(desiredPawQ);
          rightPawQuatWorld.copy(this.rightPawQuatSpring.step(dt));
          this.rightPawPosSpring.target.copy(desiredWrist);
          rightWristWorld.copy(this.rightPawPosSpring.step(dt));
        } else {
          this.leftPawPosSpring.omega = 26;
          this.leftPawPosSpring.zeta = 0.78;
          this.leftPawQuatSpring.target.copy(desiredPawQ);
          leftPawQuatWorld = this.leftPawQuatSpring.step(dt);
          this.leftPawPosSpring.target.copy(desiredWrist);
          leftWristWorld = this.leftPawPosSpring.step(dt);
        }
      } else if (rightGestureActive) {
        // One-armed cat performs hand gestures (1-6) with their surviving RIGHT paw!
        const gId = this.activeGesture.id;
        const waveSway = gId === "wave" ? Math.sin(t * 11) * 0.16 : 0;
        const bounceY = gId === "middle" ? Math.abs(Math.sin(t * 8)) * 0.035 : breatheY;
        const gesturePos = camPos
          .clone()
          .addScaledVector(camRight, gId === "middle" ? 0.14 : 0.18 + waveSway)
          .addScaledVector(camUp, gId === "middle" ? -0.32 + bounceY : -0.26 + bounceY)
          .addScaledVector(camFwd, gId === "middle" ? 1.24 : 1.18);
        this.rightPawPosSpring.omega = 22;
        this.rightPawPosSpring.zeta = 0.78;
        this.rightPawPosSpring.target.copy(gesturePos);
        rightWristWorld.copy(this.rightPawPosSpring.step(dt));

        if (gId === "middle") {
          const pawZ = camUp.clone().multiplyScalar(0.94).addScaledVector(camFwd, 0.34).normalize();
          const pawY = camFwd.clone().multiplyScalar(0.94).addScaledVector(camUp, -0.34).normalize();
          const pawX = new THREE.Vector3().crossVectors(pawY, pawZ).normalize();
          const orthoPawY = new THREE.Vector3().crossVectors(pawZ, pawX).normalize();
          const gestQ = new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(pawX, orthoPawY, pawZ)
          );
          this.rightPawQuatSpring.target.copy(gestQ);
          rightPawQuatWorld.copy(this.rightPawQuatSpring.step(dt));
        } else {
          const upTarget = rightWristWorld.clone().addScaledVector(camUp, 1.2).addScaledVector(camFwd, 0.35);
          const rollAmt = gId === "thumbsup" ? 1.45 : gId === "ok" ? 0.55 : gId === "wave" ? -Math.sin(t * 11) * 0.35 : -0.12;
          const gestQ = this._computeAimBasisQuat(rightWristWorld, upTarget, rollAmt);
          this.rightPawQuatSpring.target.copy(gestQ);
          rightPawQuatWorld.copy(this.rightPawQuatSpring.step(dt));
        }
      } else if (leftGestureActive) {
        // Prominent 3D Cat-Paw Hand Gesture raised right into the FPS foreground!
        const gId = this.activeGesture.id;
        const waveSway = gId === "wave" ? Math.sin(t * 11) * 0.16 : 0;
        const bounceY = gId === "middle" ? Math.abs(Math.sin(t * 8)) * 0.035 : breatheY;
        const gesturePos = camPos
          .clone()
          .addScaledVector(camRight, gId === "middle" ? -0.26 : -0.34 + waveSway)
          .addScaledVector(camUp, gId === "middle" ? -0.32 + bounceY : -0.26 + bounceY)
          .addScaledVector(camFwd, gId === "middle" ? 1.24 : 1.18);
        this.leftPawPosSpring.target.copy(gesturePos);
        leftWristWorld = this.leftPawPosSpring.step(dt);

        if (gId === "middle") {
          // 🖕 Authentic FPS middle-finger perspective:
          //  +Z_paw (middle finger) points UP & slightly toward rival
          //  +Y_paw (back of hand) faces AWAY toward rival -> -Y_paw (PINK TOE-BEAN PALM & curled fingers) faces US!
          const pawZ = camUp.clone().multiplyScalar(0.94).addScaledVector(camFwd, 0.34).normalize();
          const pawY = camFwd.clone().multiplyScalar(0.94).addScaledVector(camUp, -0.34).normalize();
          const pawX = new THREE.Vector3().crossVectors(pawY, pawZ).normalize();
          const orthoPawY = new THREE.Vector3().crossVectors(pawZ, pawX).normalize();
          const gestQ = new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(pawX, orthoPawY, pawZ)
          );
          this.leftPawQuatSpring.target.copy(gestQ);
          leftPawQuatWorld = this.leftPawQuatSpring.step(dt);
        } else {
          // Aim fingers dramatically upward toward the camera/opponent so the sign is crystal clear!
          const upTarget = leftWristWorld
            .clone()
            .addScaledVector(camUp, 1.2)
            .addScaledVector(camFwd, 0.35);
          const rollAmt = gId === "thumbsup" ? -1.45 : gId === "ok" ? -0.55 : gId === "wave" ? Math.sin(t * 11) * 0.35 : 0.12;
          const gestQ = this._computeAimBasisQuat(leftWristWorld, upTarget, rollAmt);
          this.leftPawQuatSpring.target.copy(gestQ);
          leftPawQuatWorld = this.leftPawQuatSpring.step(dt);
        }
      } else {
        // FPS Başkedi Commanding Paw Sweep ("Silahını ona çevir!")
        const isMyGfCmdLeft =
          this.gfCommandAnim &&
          this.gfCommandAnim.timer > 0 &&
          this.gfCommandAnim.godfatherId === this.viewerId;
        const isMyGfChoosingLeft =
          this.lastGameState &&
          this.lastGameState.phase === "GODFATHER_PRIVILEGE" &&
          this.lastGameState.godfather_id === this.viewerId &&
          this.interactiveState.selectedSeatId;

        let leftLookTarget = new THREE.Vector3(0.25, 0.15, 0.8);
        let leftRoll = 0.22;

        if (inspectingGun && this.slideRackAnim && this.slideRackAnim.active && this.myWounds < 2) {
          // Left paw reaches cleanly from the outer-left onto the semi-auto slide serrations, racks it back, then releases!
          const p = 1 - this.slideRackAnim.timer / this.slideRackAnim.duration;
          const slideWorld = new THREE.Vector3();
          if (this.heroGun && this.heroGun.semiSlideGroup) {
            this.heroGun.semiSlideGroup.getWorldPosition(slideWorld);
          } else {
            slideWorld.copy(camPos).addScaledVector(camFwd, 1.35);
          }
          let sideOffset = -0.32;
          let vertOffset = 0.14;
          let fwdOffset = -0.06;
          if (p >= 0.22 && p < 0.72) {
            // Pulls slide rearward in lockstep with slidePullZ!
            const pullK = Math.min(1, Math.max(0, (p - 0.26) / 0.30));
            sideOffset = -0.18 + pullK * 0.08;
            vertOffset = 0.10;
            fwdOffset = -0.04 - pullK * 0.11;
          } else if (p >= 0.72) {
            sideOffset = -0.40;
            vertOffset = -0.20;
            fwdOffset = -0.10;
          }
          this.leftPawPosSpring.target.copy(
            slideWorld
              .clone()
              .addScaledVector(camRight, sideOffset)
              .addScaledVector(camUp, vertOffset)
              .addScaledVector(camFwd, fwdOffset)
          );
          leftLookTarget = slideWorld.clone().addScaledVector(camRight, 0.12);
          leftRoll = 1.32;
        } else if (inspectingGun && this.cylinderSpinAnim && this.cylinderSpinAnim.active && this.myWounds < 2) {
          // Left paw approaches strictly from the OUTER-LEFT & BELOW the swung-out cylinder (ZERO sight/barrel clipping!),
          // flick-spins the open 6-chamber bullet drum, then pushes it cleanly SNAP SHUT!
          const p = 1 - this.cylinderSpinAnim.timer / this.cylinderSpinAnim.duration;
          const cylWorld = new THREE.Vector3();
          if (this.heroGun && this.heroGun.cylinderGroup) {
            this.heroGun.cylinderGroup.getWorldPosition(cylWorld);
          } else {
            cylWorld.copy(camPos).addScaledVector(camFwd, 1.4).addScaledVector(camRight, -0.24);
          }
          let sideOffset = -0.34;
          let vertOffset = -0.24;
          if (p >= 0.22 && p < 0.74) {
            // Crisp flicking swipe brushing the outer-left side of the open bullet drum!
            const fp = (p - 0.22) / 0.52;
            sideOffset = -0.24 - Math.sin(fp * Math.PI) * 0.04;
            vertOffset = -0.14 + Math.sin(fp * Math.PI * 3.0) * 0.11;
          } else if (p >= 0.74 && p < 0.90) {
            // Gentle inward push snapping the cylinder shut back into the frame!
            const sp = (p - 0.74) / 0.16;
            sideOffset = -0.22 + sp * 0.08;
            vertOffset = -0.12;
          } else if (p >= 0.90) {
            // Retreat gracefully back toward table
            sideOffset = -0.42;
            vertOffset = -0.34;
          }
          this.leftPawPosSpring.target.copy(
            cylWorld
              .clone()
              .addScaledVector(camRight, sideOffset)
              .addScaledVector(camUp, vertOffset)
              .addScaledVector(camFwd, -0.05)
          );
          leftLookTarget = cylWorld.clone().addScaledVector(camRight, 0.06).addScaledVector(camUp, 0.04);
          leftRoll = 1.15;
        } else if (isMyGfCmdLeft) {
          const prog = 1 - this.gfCommandAnim.timer / this.gfCommandAnim.maxTime;
          const shooterEntry = this.playerMeshes.get(this.gfCommandAnim.shooterId);
          const newTargetEntry = this.playerMeshes.get(this.gfCommandAnim.newTargetId);
          const sweepK = Math.max(0, Math.min(1, (prog - 0.22) / 0.44));
          const smoothK = sweepK * sweepK * (3 - 2 * sweepK);
          const wave = Math.sin(prog * Math.PI * 5) * 0.06;
          this.leftPawPosSpring.target.copy(
            camPos
              .clone()
              .addScaledVector(camRight, -0.44 + smoothK * 0.28)
              .addScaledVector(camUp, -0.34 + Math.sin(prog * Math.PI) * 0.14 + wave)
              .addScaledVector(camFwd, 1.38)
          );
          if (shooterEntry && newTargetEntry) {
            leftLookTarget = shooterEntry.worldPos
              .clone()
              .lerp(newTargetEntry.worldPos, smoothK)
              .add(new THREE.Vector3(0, 0.45, 0));
          }
          leftRoll = -0.35 + smoothK * 0.55;
        } else if (isMyGfChoosingLeft) {
          const hoverId = this.hoveredSeatId || this.domHoveredSeatId;
          const hoverEntry = hoverId ? this.playerMeshes.get(hoverId) : null;
          this.leftPawPosSpring.target.copy(
            camPos
              .clone()
              .addScaledVector(camRight, -0.36)
              .addScaledVector(camUp, -0.30 + breatheY * 0.6)
              .addScaledVector(camFwd, 1.34)
          );
          if (hoverEntry) {
            leftLookTarget = hoverEntry.worldPos.clone().add(new THREE.Vector3(0, 0.45, 0));
          }
          leftRoll = -0.15;
        } else if (this.cardPlayAnim && this.cardPlayAnim.hand === "left") {
          this.cardPlayAnim.timer -= dt;
          this.leftPawPosSpring.target.copy(this.cardPlayAnim.targetPos);
          if (this.cardPlayAnim.timer <= 0) this.cardPlayAnim = null;
        } else if (duckFactor > 0.35) {
          this.leftPawPosSpring.target.set(-1.16, 0.56, 7.16);
        } else if (
          this.hoveredProp &&
          (this.hoveredProp.kind === "role_card" ||
            this.hoveredProp.kind === "godfather_crown" ||
            this.hoveredProp.kind === "stash_item" ||
            (this.hoveredProp.kind === "bullet_card" && this.hoveredProp.side === "left"))
        ) {
          const lp =
            this.hoveredProp.kind === "role_card"
              ? new THREE.Vector3(-1.42, 0.36, 6.14)
              : this.hoveredProp.kind === "godfather_crown"
              ? new THREE.Vector3(-1.40, 0.38, 5.42)
              : this.hoveredProp.kind === "bullet_card"
              ? new THREE.Vector3(-0.62, 0.36, 6.20)
              : new THREE.Vector3(-2.35, 0.42, 5.38);
          this.leftPawPosSpring.target.copy(lp);
        } else if (this.fpsGunState === "AIMING" || this.fpsGunState === "DRAW_SNATCH") {
          this.leftPawPosSpring.target.set(-1.84, 0.36 + breatheY * 0.6, 6.46);
        } else {
          const tap = Math.max(0, Math.sin(t * 3.1)) * 0.025;
          this.leftPawPosSpring.target.set(
            this.leftPawRestPos.x,
            this.leftPawRestPos.y + tap + breatheY * 0.4,
            this.leftPawRestPos.z
          );
        }
        leftWristWorld = this.leftPawPosSpring.step(dt);
        const leftQ = this._computeAimBasisQuat(leftWristWorld, leftLookTarget, leftRoll);
        this.leftPawQuatSpring.target.copy(leftQ);
        leftPawQuatWorld = this.leftPawQuatSpring.step(dt);
      }

      // Throttled live multiplayer inspection rotation sync (so other players watch you spin cards/loot/gun in real time!)
      if (this.inspectState.active && this.callbacks.onInspectSync) {
        const nowMs = performance.now();
        const st = this.inspectState;
        const deltaRot =
          Math.abs(st.rotEuler.x - this._lastInspectSentRot.x) +
          Math.abs(st.rotEuler.y - this._lastInspectSentRot.y);
        if (nowMs - this._lastInspectSyncAt > 115 && deltaRot > 0.06) {
          this._lastInspectSyncAt = nowMs;
          this._lastInspectSentRot = { x: st.rotEuler.x, y: st.rotEuler.y };
          this.callbacks.onInspectSync({
            active: true,
            kind: st.kind,
            sub_type: st.kind === "card" ? "" : st.subType || "",
            rx: st.rotEuler.x,
            ry: st.rotEuler.y,
          });
        }
      }

      // Step articulation springs & apply mechanical revolver parts
      const gripAmt = Math.max(0, Math.min(1, this.gripSpring.step(dt)));
      const splayAmt = Math.max(0, Math.min(1, this.splaySpring.step(dt)));
      const triggerAmt = Math.max(0, Math.min(1, this.triggerSpring.step(dt)));
      const hammerAmt = Math.max(0, Math.min(1, this.hammerSpring.step(dt)));
      const clawAmt = Math.max(0, Math.min(1, this.clawSpring.step(dt)));

      this.cylinderAngleSpring.target = this.cylinderTargetAngle;
      const cylAngle = this.cylinderAngleSpring.step(dt);

      this.heroGun.cylinderGroup.rotation.z = cylAngle;
      this.heroGun.triggerPivot.rotation.x = -triggerAmt * 0.48;
      this.heroGun.hammerPivot.rotation.x = -hammerAmt * 0.72;

      // Semi-auto slide blowback decay + 2-hand press-check inspect pull
      if (this.slideBlowback > 0) {
        this.slideBlowback = Math.max(0, this.slideBlowback - dt * 11.5);
      }
      if (this.heroGun.semiSlideGroup) {
        const blowZ = -(this.slideBlowback || 0) * 0.145;
        const inspZ = inspectingGun ? (this._inspectSlidePullZ || 0) : 0;
        this.heroGun.semiSlideGroup.position.z = Math.min(blowZ, inspZ);
      }

      // Muzzle flash decay
      if (this.muzzleFlashTimer > 0) {
        this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
        const k = this.muzzleFlashTimer / 0.085;
        this.heroGun.muzzleFlash.visible = true;
        this.heroGun.muzzleFlash.rotation.z += dt * 42;
        this.heroGun.muzzleFlash.scale.setScalar(0.65 + k * 0.75);
        if (this.heroGun.muzzleLight) this.heroGun.muzzleLight.intensity = k * 9.5;
      } else {
        this.heroGun.muzzleFlash.visible = false;
        if (this.heroGun.muzzleLight) this.heroGun.muzzleLight.intensity = 0;
      }

      // Pose articulated toes & claws on both paws (including Trigger Discipline during revolver inspect!)
      const inspectThick = this.inspectState.kind === "stash" && this.inspectState.subType === "bill" ? 0.12 : 0.02;
      if (inspectingGun) {
        this._poseTriggerDisciplineGrip(this.rightArmRig);
      } else if (rightGestureActive) {
        this._poseGestureFingers(this.rightArmRig, this.activeGesture.id, t);
      } else if (inspectingWithRight) {
        this._posePinchGripFingers(this.rightArmRig, inspectThick);
      } else {
        this._poseCatPawFingers(this.rightArmRig, gripAmt, triggerAmt, clawAmt, splayAmt);
      }

      if (leftGestureActive) {
        this._poseGestureFingers(this.leftArmRig, this.activeGesture.id, t);
      } else if (inspectingWithLeft) {
        this._posePinchGripFingers(this.leftArmRig, inspectThick);
      } else {
        this._poseCatPawFingers(this.leftArmRig, duckFactor * 0.45, 0, 0.12 + duckFactor * 0.35, 0.15);
      }

      // Solve Analytical 2-Bone IK for both full Mafia Cat Arms!
      this._applyTwoBoneIK(this.rightArmRig, rightShoulder, rightWristWorld, rightPawQuatWorld, rightPole);
      this._applyTwoBoneIK(this.leftArmRig, leftShoulder, leftWristWorld, leftPawQuatWorld, leftPole);
    }

    // ------------------------------------------------------------------
    // Projection, Camera & Input Controls
    // ------------------------------------------------------------------

    getProjectedSeatPositions() {
      if (!this.ready) return new Map();
      const THREE = this.THREE;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      const out = new Map();
      for (const [pid, entry] of this.playerMeshes.entries()) {
        // In FPS mode, hide viewer's own floating nameplate so it never blocks first-person view
        if (this.cameraMode === "fps" && pid === this.viewerId) {
          out.set(pid, { x: -999, y: -999, visible: false });
          continue;
        }
        const headOffsetY = entry.isKing ? 3.85 : 3.55;
        const pos = entry.root.position.clone().add(new THREE.Vector3(0, headOffsetY, 0));
        pos.project(this.camera);
        const sx = (pos.x * 0.5 + 0.5) * w;
        const sy = (-pos.y * 0.5 + 0.5) * h;
        const onScreen = pos.z < 1 && pos.x > -1.15 && pos.x < 1.15 && pos.y > -1.15 && pos.y < 1.15;
        out.set(pid, { x: sx, y: sy, visible: onScreen });
      }
      return out;
    }

    resetCamera() {
      if (this.cameraMode === "fps") {
        const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
        this.targetFpsYawOffset = 0;
        this.targetFpsPitchOffset = 0;
        this.targetFpsFov = aspect < 1.25 ? 66 : 60;
      } else {
        this.targetCamYaw = 0;
        this.targetCamPitch = 0.64;
        this.targetCamDist = 14.6;
      }
    }

    _updateCameraPosition(instant = false, dt = 0.016) {
      const THREE = this.THREE;

      if (this.cameraMode === "fps") {
        const lerp = instant ? 1 : Math.min(1, dt * 11);
        this.fpsYawOffset += (this.targetFpsYawOffset - this.fpsYawOffset) * lerp;
        this.fpsPitchOffset += (this.targetFpsPitchOffset - this.fpsPitchOffset) * lerp;
        this.fpsFov += (this.targetFpsFov - this.fpsFov) * lerp;
        if (Math.abs(this.camera.fov - this.fpsFov) > 0.05) {
          this.camera.fov = this.fpsFov;
          this.camera.updateProjectionMatrix();
        }

        const duck = this.fpsDuckSpring.step(dt);
        const elim = this.fpsElimSpring.step(dt);
        const recPitch = this.fpsRecoilPitch.step(dt);
        const recYaw = this.fpsRecoilYaw.step(dt);
        const recBack = this.fpsRecoilBack.step(dt);

        // Very gentle head parallax so moving the mouse aims the revolver smoothly without swimming the camera
        const parallaxYaw = -this.mouse.x * 0.035;
        const parallaxPitch = this.mouse.y * 0.022;

        const t = this.clock.elapsedTime;
        const idleBobY = Math.sin(t * 2.0) * 0.018 * (1 - elim);

        const eye = this.fpsBaseEye.clone();
        // DUCK: crouch straight down behind the mahogany table rim for real cover!
        eye.y += idleBobY - duck * 1.62 - elim * 0.58;
        eye.z += -duck * 0.22 + elim * 0.85 + recBack;

        if (this.shakeTime > 0) {
          const amp = (this.shakeTime / 0.42) * 0.16 * this.shakeStrength;
          eye.x += (Math.random() - 0.5) * amp;
          eye.y += (Math.random() - 0.5) * amp;
        }

        this.camera.position.copy(eye);

        // Base sight direction looks smoothly across the emerald felt & seated rival cats
        const totalYaw = this.fpsYawOffset + parallaxYaw + recYaw;
        const totalPitch = -0.25 + this.fpsPitchOffset + parallaxPitch + recPitch - duck * 0.05 + elim * 0.18;
        const clampedPitch = Math.max(-0.72, Math.min(0.32, totalPitch));

        const lookDir = new THREE.Vector3(
          -Math.sin(totalYaw) * Math.cos(clampedPitch),
          Math.sin(clampedPitch),
          -Math.cos(totalYaw) * Math.cos(clampedPitch)
        );
        this.camera.lookAt(eye.clone().add(lookDir));
        // Eliminated knockout gently rolls the camera sideways (distinct from clean upright under-table crouch!)
        if (elim > 0.01) {
          this.camera.rotateZ(elim * 0.28);
        }
        return;
      }

      // Classic 3D Tabletop Orbit Mode (hard room/bar collision bounds so camera NEVER clips behind walls or neon signs!)
      const lerp = instant ? 1 : 0.12;
      this.targetCamPitch = Math.max(0.34, Math.min(1.18, this.targetCamPitch));
      this.targetCamDist = Math.max(10.5, Math.min(15.8, this.targetCamDist));
      this.camYaw += (this.targetCamYaw - this.camYaw) * lerp;
      this.camPitch += (this.targetCamPitch - this.camPitch) * lerp;
      this.camDist += (this.targetCamDist - this.camDist) * lerp;

      let x = Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      let y = Math.sin(this.camPitch) * this.camDist + 0.6;
      let z = Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;

      // Hard interior room collision cylinder (keeps camera strictly in front of 18.2u neon signs & 19.3u walls!)
      const horizR = Math.hypot(x, z);
      const maxRoomR = 14.6;
      if (horizR > maxRoomR) {
        const s = maxRoomR / horizR;
        x *= s;
        z *= s;
      }
      // Keep strictly in front of back speakeasy bar counter & shelves (z = -15.6)
      if (z < -12.6) z = -12.6;
      // Keep cleanly below chandelier ceiling (12.2) & above floor
      y = Math.max(2.4, Math.min(11.2, y));

      this.camera.position.set(x, y, z);
      if (this.shakeTime > 0) {
        this.camera.position.x += (Math.random() - 0.5) * 0.35;
        this.camera.position.y += (Math.random() - 0.5) * 0.25;
      }
      this.camera.lookAt(0, 0.55, 0.2);
    }

    _bindEvents() {
      const el = this.canvas;

      el.addEventListener("pointerdown", (e) => {
        this.isDragging = true;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.lastDrag = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener("pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          this.mouse.x = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
          this.mouse.y = Math.max(-1, Math.min(1, -((e.clientY - rect.top) / rect.height) * 2 + 1));
          this._mouseDirty = true;
        }
        // Clear DOM seat hover if pointer is directly over the 3D canvas (prevents stale hover lock)
        if (e.target === el) {
          this.domHoveredSeatId = null;
        }

        if (this.isDragging) {
          const dx = e.clientX - this.lastDrag.x;
          const dy = e.clientY - this.lastDrag.y;
          this.lastDrag = { x: e.clientX, y: e.clientY };

          if (this.inspectState.active) {
            // Physics momentum drag: spin & flip the inspected Role Card / Loot / Revolver in 3D!
            this.inspectState.angVel.y += dx * 0.045;
            this.inspectState.angVel.x += dy * 0.045;
          } else if (this.cameraMode === "fps") {
            this.targetFpsYawOffset = Math.max(-0.85, Math.min(0.85, this.targetFpsYawOffset + dx * 0.0042));
            this.targetFpsPitchOffset = Math.max(-0.34, Math.min(0.28, this.targetFpsPitchOffset + dy * 0.0032));
          } else {
            this.targetCamYaw -= dx * 0.0065;
            this.targetCamPitch = Math.max(0.28, Math.min(1.28, this.targetCamPitch + dy * 0.0055));
          }
        }
      });

      el.addEventListener("contextmenu", (e) => {
        if (this.inspectState.active) {
          e.preventDefault();
          this.stopInspect();
        }
      });

      window.addEventListener("pointerup", (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
        if (moved < 6) {
          this._handleCanvasClick(e);
        }
      });

      el.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          if (this.inspectState.active) {
            this.inspectState.distOffset = Math.max(-0.35, Math.min(0.45, this.inspectState.distOffset + e.deltaY * 0.0008));
          } else if (this.cameraMode === "fps") {
            this.targetFpsFov = Math.max(40, Math.min(72, this.targetFpsFov + e.deltaY * 0.025));
          } else {
            this.targetCamDist = Math.max(10.5, Math.min(15.8, this.targetCamDist + e.deltaY * 0.010));
          }
        },
        { passive: false }
      );

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }

    _handleCanvasClick(e) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera({ x: nx, y: ny }, this.camera);

      // If currently inspecting an object: clicking revolver swings out & spins cylinder with left paw; clicking elsewhere puts object back!
      if (this.inspectState.active) {
        if (this.inspectState.kind === "gun" && this.heroGunHitbox) {
          const gHits = this.raycaster.intersectObject(this.heroGunHitbox, false);
          if (gHits.length) {
            this.triggerCylinderRouletteSpin();
            return;
          }
        }
        this.stopInspect();
        return;
      }

      const targets = [];
      // Personal interactive 3D tabletop props (highest priority in foreground!)
      if (this.bangStackProp) targets.push(this.bangStackProp.hitbox);
      if (this.clickStackProp) targets.push(this.clickStackProp.hitbox);
      if (this.roleCardProp) targets.push(this.roleCardProp.hitbox);
      if (this.godfatherTokenProp) targets.push(this.godfatherTokenProp.hitbox);
      if (this.cameraMode === "fps" && this.fpsGunState === "ON_TABLE" && this.heroGunHitbox) {
        targets.push(this.heroGunHitbox);
      }
      for (const st of this.personalStashItems) targets.push(st.hitbox);
      for (const rh of this.rivalRoleCardHitboxes) targets.push(rh);

      for (const [pid, entry] of this.playerMeshes.entries()) {
        if (this.cameraMode === "fps" && pid === this.viewerId) continue;
        targets.push(entry.hitbox);
      }
      for (const lm of this.lootMeshes) targets.push(lm.hitbox);

      const hits = this.raycaster.intersectObjects(targets, false);
      if (!hits.length) return;
      const data = hits[0].object.userData;

      if (data.kind === "bullet_card") {
        if (data.playable && this.callbacks.onBulletCardClick) {
          const onLeft = data.side === "left";
          this.cardPlayAnim = {
            hand: this.myWounds >= 2 ? "right" : onLeft ? "left" : "right",
            targetPos: new this.THREE.Vector3(onLeft ? -0.34 : 0.34, 0.28, 6.00),
            timer: 0.34,
          };
          this.callbacks.onBulletCardClick(data.cardType);
        } else if (this.cameraMode === "fps" && data.count > 0) {
          const prop = data.cardType === "BANG" ? this.bangStackProp : this.clickStackProp;
          if (prop && prop.group) {
            this.startInspect({ kind: "card", mesh: prop.group, hand: "left", label: `${data.label} — Sürükleyerek çevir` });
          }
        }
        return;
      }
      if (data.kind === "role_card" && this.roleCardProp) {
        if (this.cameraMode !== "fps") this.setCameraMode("fps");
        this.startInspect({ kind: "role", mesh: this.roleCardProp.group, hand: "left", label: data.label });
        return;
      }
      if (data.kind === "rival_role_card" && data.group) {
        if (this.cameraMode !== "fps") this.setCameraMode("fps");
        this.startInspect({ kind: "rival_role", mesh: data.group, hand: "left", label: data.label });
        return;
      }
      if (data.kind === "godfather_crown" && this.godfatherTokenProp) {
        if (this.cameraMode !== "fps") this.setCameraMode("fps");
        this.startInspect({ kind: "godfather_crown", mesh: this.godfatherTokenProp.group, hand: "left", label: data.label });
        return;
      }
      if (data.kind === "stash_item" && data.group) {
        if (this.cameraMode !== "fps") this.setCameraMode("fps");
        this.startInspect({
          kind: "stash",
          mesh: data.group,
          hand: "left",
          label: data.label,
          subType: data.card ? data.card.type : "bill",
        });
        return;
      }
      if (data.kind === "hero_gun" && this.fpsGunState === "ON_TABLE") {
        this.startInspect({ kind: "gun", mesh: this.heroGun.root, hand: "right", label: "🔫 Silah — Sürükleyerek çevir • Tıkla döndür" });
        return;
      }
      if (data.kind === "seat" && this.callbacks.onSeatClick) {
        this.callbacks.onSeatClick(data.playerId);
      } else if (data.kind === "loot") {
        if (data.clickable && this.callbacks.onLootClick) {
          this.callbacks.onLootClick(data.lootId, data.isGodfather);
        } else if (this.cameraMode === "fps" && data.group && !data.isGodfather) {
          this.startInspect({
            kind: "center_loot",
            mesh: data.group,
            hand: "left",
            label: `${data.label || "Ganimet"} — Sürükleyerek çevir`,
            subType: data.card ? data.card.type : "bill",
          });
        }
      }
    }

    triggerCylinderRouletteSpin() {
      if (!this.inspectState.active || this.inspectState.kind !== "gun") return;
      // Strict 1-hand rule: if left arm is severed (wounds >= 2), player CANNOT perform 2-hand cylinder spin or slide rack — inspect only!
      if (this.myWounds >= 2) return;
      if (this.heroGun && this.heroGun.isSemiAuto) {
        if (this.slideRackAnim && this.slideRackAnim.active) return;
        this.slideRackAnim = { active: true, timer: 1.55, duration: 1.55, pullPlayed: false, slamPlayed: false };
        this.fpsRecoilPitch.impulse(0.008);
        return;
      }
      if (this.cylinderSpinAnim && this.cylinderSpinAnim.active) return;
      this.cylinderFreeAngle = this.cylinderTargetAngle;
      this._lastCylinderRatchetIdx = Math.floor(this.cylinderFreeAngle / (Math.PI / 3));
      this.cylinderSpinVel = 0;
      this.cylinderSpinAnim = { active: true, timer: 2.35, duration: 2.35, snapPlayed: false, flickStarted: false };
      this.fpsRecoilPitch.impulse(0.010);
      if (window.patiAudio && window.patiAudio.playCylinderOpen) window.patiAudio.playCylinderOpen();
    }

    applyGraphicsQuality(mode) {
      if (!this.renderer) return;
      const perf = mode === "perf";
      const w = Math.max(300, this.container ? this.container.clientWidth : 1280);
      const maxDpr = perf ? 0.85 : w >= 2560 ? 1.25 : 1.5;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      this.renderer.shadowMap.enabled = !perf;
      if (this.tableSpotLight) this.tableSpotLight.castShadow = !perf;
      this.resize();
    }

    forceRebuildLanguageCards() {
      this._lastPersonalCardsSig = "";
      this._lastRivalCardsSig = "";
      if (this.lastGameState && this.viewerId) {
        this.syncState(this.lastGameState, this.viewerId, this.interactiveState);
      }
    }

    resize() {
      if (!this.ready) return;
      const w = Math.max(200, this.container.clientWidth);
      const h = Math.max(200, this.container.clientHeight);
      const aspect = w / h;
      this.camera.aspect = aspect;
      if (this.cameraMode === "fps") {
        // Universal auto-scaling FOV for EVERY PC monitor: 4:3 (68°), 16:10 (61°), 16:9 (58°), 21:9 ultrawide (52°)!
        const idealFov =
          aspect < 1.38 ? 68 :
          aspect < 1.55 ? 64 :
          aspect < 1.72 ? 61 :
          aspect > 2.05 ? 52 : 58;
        this.targetFpsFov = idealFov;
        this.fpsFov = idealFov;
        this.camera.fov = idealFov;
      } else {
        this.camera.fov = aspect < 1.38 ? 48 : aspect > 2.05 ? 38 : 42;
      }
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      if (document.hidden || !this.container || this.container.offsetParent === null) {
        this.clock.getDelta();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, this.clock.getDelta()));
      const t = this.clock.elapsedTime;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeStrength = 1;
      }

      // 1) Update camera first so FPS viewmodel shoulders & aim rays use fresh camera transform!
      this._updateCameraPosition(false, dt);
      this.camera.updateMatrixWorld();

      // 2) Throttled hover raycast (only when pointer moved or every 6th frame — cuts raycast CPU ~85%!)
      this._hoverFrame = (this._hoverFrame || 0) + 1;
      if (!this.isDragging && !this.inspectState.active) {
        if (this._mouseDirty || this._hoverFrame % 6 === 0) {
          this._mouseDirty = false;
          this.hoveredSeatId = null;
          this.hoveredLootId = null;
          this.hoveredProp = null;
          this.raycaster.setFromCamera(this.mouse, this.camera);
          const allTargets = [];
          if (this.bangStackProp) allTargets.push(this.bangStackProp.hitbox);
          if (this.clickStackProp) allTargets.push(this.clickStackProp.hitbox);
          if (this.roleCardProp) allTargets.push(this.roleCardProp.hitbox);
          if (this.godfatherTokenProp) allTargets.push(this.godfatherTokenProp.hitbox);
          if (this.cameraMode === "fps" && this.fpsGunState === "ON_TABLE" && this.heroGunHitbox) {
            allTargets.push(this.heroGunHitbox);
          }
          for (const st of this.personalStashItems) allTargets.push(st.hitbox);
          for (const rh of this.rivalRoleCardHitboxes) allTargets.push(rh);
          for (const [pid, entry] of this.playerMeshes.entries()) {
            if (this.cameraMode === "fps" && pid === this.viewerId) continue;
            allTargets.push(entry.hitbox);
          }
          for (const lm of this.lootMeshes) {
            if (lm.clickable || (this.cameraMode === "fps" && !lm.isGodfather)) {
              allTargets.push(lm.hitbox);
            }
          }
          const hits = this.raycaster.intersectObjects(allTargets, false);
          let interactiveHit = false;
          let propHit = false;
          if (hits.length) {
            const ud = hits[0].object.userData;
            if (["bullet_card", "role_card", "rival_role_card", "godfather_crown", "stash_item", "hero_gun"].includes(ud.kind)) {
              this.hoveredProp = ud;
              propHit = true;
              if (ud.kind === "bullet_card" && ud.playable) interactiveHit = true;
            } else if (ud.kind === "seat") {
              this.hoveredSeatId = ud.playerId;
              if (this.interactiveState.clickableSeats.has(ud.playerId)) interactiveHit = true;
            } else if (ud.kind === "loot") {
              this.hoveredLootId = ud.lootId;
              if (ud.clickable) interactiveHit = true;
              else propHit = true;
            }
          }
          const nextCursor = interactiveHit ? "pointer" : propHit ? "grab" : this.cameraMode === "fps" ? "default" : "grab";
          if (this.canvas.style.cursor !== nextCursor) this.canvas.style.cursor = nextCursor;
          if (this.callbacks.onHoverChange) {
            this.callbacks.onHoverChange({
              seatId: this.hoveredSeatId,
              clickable: interactiveHit,
              gunDrawn: this.fpsGunState === "AIMING" || this.fpsGunState === "DRAW_SNATCH",
            });
          }
        }
      } else {
        this.hoveredSeatId = null;
        this.hoveredLootId = null;
        this.hoveredProp = null;
        if (this.canvas.style.cursor !== "grabbing") this.canvas.style.cursor = "grabbing";
      }

      // Grounded Tabletop Simulator feel: cards rest 0.0mm FLUSH on felt (y=0.091) with ZERO mid-air floating!
      // Only gently tilt/peek slightly when directly hovered!
      const smoothCardLift = (prop, isHovered, isPlayable) => {
        if (!prop || !prop.group) return;
        const isHeld = this.inspectState.active && this.inspectState.mesh === prop.group;
        if (prop.halo) prop.halo.visible = !isHeld;
        if (isHeld) return;
        const targetY = 0.091 + (isHovered ? 0.032 : 0.0);
        const targetTiltX = isHovered ? 0.14 : 0.0;
        prop.group.position.y += (targetY - prop.group.position.y) * Math.min(1, dt * 14);
        prop.group.rotation.x += (targetTiltX - prop.group.rotation.x) * Math.min(1, dt * 14);
        if (prop.halo) {
          const targetOp = isHovered ? 0.62 : isPlayable ? 0.24 + Math.sin(t * 3.8) * 0.08 : 0.08;
          prop.halo.material.opacity += (targetOp - prop.halo.material.opacity) * Math.min(1, dt * 12);
        }
      };
      smoothCardLift(
        this.roleCardProp,
        Boolean(this.hoveredProp && this.hoveredProp.kind === "role_card"),
        false
      );
      smoothCardLift(
        this.bangStackProp,
        Boolean(this.hoveredProp && this.hoveredProp.kind === "bullet_card" && this.hoveredProp.cardType === "BANG"),
        Boolean(this.bangStackProp && this.bangStackProp.hitbox.userData.playable)
      );
      smoothCardLift(
        this.clickStackProp,
        Boolean(this.hoveredProp && this.hoveredProp.kind === "bullet_card" && this.hoveredProp.cardType === "CLICK"),
        Boolean(this.clickStackProp && this.clickStackProp.hitbox.userData.playable)
      );

      // Step Başkedi redirect command animation timer
      if (this.gfCommandAnim && this.gfCommandAnim.timer > 0) {
        this.gfCommandAnim.timer = Math.max(0, this.gfCommandAnim.timer - dt);
        if (this.gfCommandAnim.timer <= 0) this.gfCommandAnim = null;
      }

      // 3) Animate seated Mafia Cats: DISTINCT Under-Table Duck Crouch, Chair Knockout, Başkedi Redirect Gesture & Live Multiplayer Inspect!
      for (const entry of this.playerMeshes.values()) {
        entry.currentDuck += (entry.targetDuck - entry.currentDuck) * Math.min(1, dt * 10);
        entry.currentElim += (entry.targetElim - entry.currentElim) * Math.min(1, dt * 7);

        const duck = entry.currentDuck;
        const elim = entry.currentElim;
        const isAliveStanding = entry.player && entry.player.alive && duck < 0.05 && elim < 0.05;
        const breatheY = isAliveStanding ? Math.sin(t * 2.4 + entry.baseAngle) * 0.03 : 0;

        // Check live multiplayer inspection state for this rival cat!
        // One-armed rival cats (wounds >= 2) inspect with their surviving right hand side and never while holding their gun!
        const rivalOneArmed = Boolean(entry.player && (entry.player.wounds || 0) >= 2);
        const rawInsp =
          entry.player && entry.player.id !== this.viewerId && entry.player.inspect_state && entry.player.inspect_state.active
            ? entry.player.inspect_state
            : null;
        const rInsp = rawInsp && (!rivalOneArmed || rawInsp.kind === "gun" || entry.drawSpring.target < 0.5) ? rawInsp : null;
        if (entry.remoteInspectPivot) {
          entry.remoteInspectPivot.position.x = rivalOneArmed ? -0.22 : 0.22;
        }
        this._syncRivalInspectProp(entry, rInsp);

        // Check active Başkedi redirect gesture ("silahını ona çevir!") for this cat
        const isRivalGfCmd = Boolean(
          this.gfCommandAnim &&
            this.gfCommandAnim.timer > 0 &&
            entry.player &&
            entry.player.id === this.gfCommandAnim.godfatherId &&
            entry.player.id !== this.viewerId
        );
        let gfCmdYawOverride = null;
        let gfCmdSweepProg = 0;
        if (isRivalGfCmd) {
          gfCmdSweepProg = 1 - this.gfCommandAnim.timer / this.gfCommandAnim.maxTime;
          const shEntry = this.playerMeshes.get(this.gfCommandAnim.shooterId);
          const ntEntry = this.playerMeshes.get(this.gfCommandAnim.newTargetId);
          if (shEntry && ntEntry && entry.worldPos) {
            const worldYawTo = (dest) =>
              Math.atan2(dest.x - entry.worldPos.x, dest.z - entry.worldPos.z) - entry.baseAngle;
            const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
            const yShooter = norm(worldYawTo(shEntry.worldPos));
            const yNew = norm(worldYawTo(ntEntry.worldPos));
            const sweepK = Math.max(0, Math.min(1, (gfCmdSweepProg - 0.25) / 0.45));
            const smoothK = sweepK * sweepK * (3 - 2 * sweepK);
            const deltaY = norm(yNew - yShooter);
            gfCmdYawOverride = yShooter + deltaY * smoothK;
          }
        }

        // DUCK: scoot the velvet chair back and hunch tightly ON the cushion behind raised paws (zero table/chair clipping!)
        // ELIMINATED: slump limply back against the velvet backrest with spinning dizzy stars!
        if (entry.chairGroup) {
          entry.chairGroup.position.z = -duck * 0.55;
        }
        entry.bodyGroup.position.y = breatheY - duck * 0.02 - elim * 0.06;
        entry.bodyGroup.position.z = -duck * 0.55 - elim * 0.04;
        entry.bodyGroup.scale.y = 1 - duck * 0.26;
        entry.bodyGroup.rotation.x = duck * 0.34 - elim * 0.42;
        entry.bodyGroup.rotation.z = elim * 0.24;

        // Animate rival's held 3D inspected prop in real time matching remote player's exact drag angles!
        if (rInsp && rInsp.kind !== "gun" && entry.remoteInspectPivot) {
          const lerpR = Math.min(1, dt * 12);
          entry.remoteInspectRx += ((rInsp.rx || 0) - entry.remoteInspectRx) * lerpR;
          entry.remoteInspectRy += ((rInsp.ry || 0) - entry.remoteInspectRy) * lerpR;
          entry.remoteInspectPivot.rotation.set(entry.remoteInspectRx, entry.remoteInspectRy, 0);
        }

        // Left paw animations: Başkedi redirect wave > live multiplayer inspect > card pick > emote > duck cover!
        if (entry.leftArmGroup) {
          const hasEmote =
            entry.player &&
            entry.player.last_emote &&
            entry.player.last_emote.ts &&
            Date.now() / 1000 - entry.player.last_emote.ts < 3.5;

          if (isRivalGfCmd && duck < 0.2) {
            // Dramatic Başkedi commanding paw wave ("Hey sen, silahını ONA çevir!")
            const jab = gfCmdSweepProg > 0.58 ? Math.sin((gfCmdSweepProg - 0.58) * Math.PI * 6) * 0.22 : 0;
            entry.leftArmGroup.rotation.x = -1.28 - jab;
            entry.leftArmGroup.rotation.z =
              gfCmdYawOverride !== null ? Math.max(-0.85, Math.min(0.85, -gfCmdYawOverride * 0.85)) : 0;
          } else if (rInsp && rInsp.kind !== "gun" && duck < 0.2) {
            // Rival cat lifts their left paw to hold & rotate the inspected object!
            entry.leftArmGroup.rotation.x = -1.18 + Math.sin(entry.remoteInspectRx) * 0.14;
            entry.leftArmGroup.rotation.z = 0.24 + Math.sin(entry.remoteInspectRy) * 0.12;
          } else if (entry.cardPickAnim && entry.cardPickAnim.timer > 0) {
            entry.cardPickAnim.timer = Math.max(0, entry.cardPickAnim.timer - dt);
            const prog = 1 - entry.cardPickAnim.timer / entry.cardPickAnim.maxTime;
            const reach = Math.sin(prog * Math.PI);
            // Reach smoothly forward onto left or right hidden black-paw card stack!
            entry.leftArmGroup.rotation.x = -1.05 * reach;
            entry.leftArmGroup.rotation.z = (entry.cardPickAnim.slot === "left" ? 0.22 : -0.44) * reach;
            if (entry.cardPickAnim.timer <= 0) entry.cardPickAnim = null;
          } else if (hasEmote && duck < 0.2) {
            entry.leftArmGroup.rotation.x = -1.35 + Math.sin(t * 9) * 0.14;
            entry.leftArmGroup.rotation.z = Math.sin(t * 7) * 0.18;
          } else {
            entry.leftArmGroup.rotation.x = -duck * 1.15;
            entry.leftArmGroup.rotation.z = 0;
          }
        }

        if (entry.tailPivot) {
          const aliveFactor = entry.player && entry.player.alive ? (1 - elim) : 0;
          const wagAmp = aliveFactor * (1 - duck * 0.75);
          entry.tailPivot.rotation.y = Math.sin(t * 2.8 + entry.baseAngle * 2) * 0.24 * wagAmp;
          entry.tailPivot.rotation.z = (Math.cos(t * 2.1 + entry.baseAngle) * 0.07 - 0.05) * aliveFactor - elim * 0.28;
          entry.tailPivot.rotation.x = elim * 0.38;
        }
        if (entry.headGroup) {
          entry.headGroup.position.y = 1.72 - duck * 0.44;
          entry.headGroup.position.z = 0.02 + duck * 0.08;
          const inspectHeadPitch = rInsp ? 0.24 : 0;
          entry.headGroup.rotation.x = duck * 0.36 + inspectHeadPitch;
          if (entry.player && entry.player.alive) {
            const desiredHeadYaw =
              duck > 0.3
                ? 0
                : gfCmdYawOverride !== null
                ? Math.max(-0.78, Math.min(0.78, gfCmdYawOverride * 0.85))
                : rInsp
                ? Math.max(-0.35, Math.min(0.35, (rInsp.ry || 0) * 0.18))
                : Math.max(-0.55, Math.min(0.55, entry.currentGunYaw * 0.55));
            entry.headGroup.rotation.y += (desiredHeadYaw - entry.headGroup.rotation.y) * Math.min(1, dt * 8);
            entry.headGroup.rotation.z = Math.sin(t * 1.4 + entry.baseAngle) * 0.045;
          }
        }
        if (entry.dizzyStars && entry.dizzyStars.visible) {
          entry.dizzyStars.rotation.y = t * 3.4;
        }

        // Smooth rival gun aiming yaw (temporarily swept by Başkedi command gesture when redirecting!)
        const desiredGunYaw = gfCmdYawOverride !== null ? gfCmdYawOverride : entry.targetGunYaw;
        let diff = desiredGunYaw - entry.currentGunYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.currentGunYaw += diff * Math.min(1, dt * (isRivalGfCmd ? 14 : 11));

        // Physics spring transition between revolver resting on the green felt INSIDE the mahogany rim (z=+2.25)
        // and snatched across the rim into the seated cat's aiming paw (z=+0.55, y=1.02)!
        const drawK = Math.max(0, Math.min(1.15, entry.drawSpring.step(dt)));
        const k = Math.max(0, Math.min(1, drawK));

        if (rInsp && rInsp.kind === "gun" && duck < 0.2) {
          // Rival player is inspecting their revolver! Raise it in front of their chest and rotate with rx/ry!
          const lerpG = Math.min(1, dt * 12);
          entry.remoteInspectRx += ((rInsp.rx || 0) - entry.remoteInspectRx) * lerpG;
          entry.remoteInspectRy += ((rInsp.ry || 0) - entry.remoteInspectRy) * lerpG;
          entry.gunPivot.position.set(0, 1.32, 0.85);
          entry.gunPivot.rotation.y = 0;
          entry.gunModel.position.set(0.28, 0, 0.22);
          entry.gunModel.rotation.set(entry.remoteInspectRx, entry.remoteInspectRy, 0);
          entry.miniPaw.visible = true;
        } else {
          const gfTiltZ = isRivalGfCmd ? -0.45 * Math.sin(gfCmdSweepProg * Math.PI) : 0;
          const gfLiftY = isRivalGfCmd ? 0.16 * Math.sin(gfCmdSweepProg * Math.PI) : 0;
          // Scaled 1.28x cat figurine: y=0.135 keeps resting revolver flush on felt (0.135*1.28 = 0.173)
          entry.gunPivot.position.set(0, 0.135 + (1.02 - 0.135) * drawK + gfLiftY, 2.18 - k * 1.63);
          entry.gunPivot.rotation.y = entry.currentGunYaw * k;
          entry.gunModel.position.set(1.18 + (0.56 - 1.18) * k, 0, 0.45);
          entry.gunModel.rotation.x = 0;
          entry.gunModel.rotation.z = (1 - k) * (Math.PI / 2) + gfTiltZ;
          entry.gunModel.rotation.y = (1 - k) * 0.42;
          entry.miniPaw.visible = k > 0.35;
        }

        // Right arm (gun-side arm): visible & posed naturally whenever gun is resting on table (hidden seamlessly when aiming miniPaw takes over!)
        if (entry.rightArmGroup) {
          entry.rightArmGroup.visible = !entry.miniPaw.visible;
          if (entry.rightArmGroup.visible) {
            if (rivalOneArmed && rInsp && rInsp.kind !== "gun" && duck < 0.2) {
              entry.rightArmGroup.rotation.x = -1.16 + Math.sin(entry.remoteInspectRx) * 0.14;
              entry.rightArmGroup.rotation.z = -0.24 + Math.sin(entry.remoteInspectRy) * 0.12;
            } else if (rivalOneArmed && entry.cardPickAnim && entry.cardPickAnim.timer > 0) {
              const prog = 1 - entry.cardPickAnim.timer / entry.cardPickAnim.maxTime;
              const reach = Math.sin(prog * Math.PI);
              entry.rightArmGroup.rotation.x = -1.05 * reach;
              entry.rightArmGroup.rotation.z = (entry.cardPickAnim.slot === "left" ? 0.36 : -0.20) * reach;
            } else {
              entry.rightArmGroup.rotation.x = -duck * 1.15;
              entry.rightArmGroup.rotation.z = 0;
            }
          }
        }
      }

      // Animate golden draw-burst rings on felt
      for (let i = this.drawBurstRings.length - 1; i >= 0; i--) {
        const dr = this.drawBurstRings[i];
        dr.life -= dt;
        if (dr.life <= 0) {
          this.fxGroup.remove(dr.mesh);
          dr.mesh.geometry.dispose();
          dr.mesh.material.dispose();
          this.drawBurstRings.splice(i, 1);
          continue;
        }
        const p = 1 - dr.life / dr.maxLife;
        dr.mesh.scale.setScalar(1 + p * 2.4);
        dr.mesh.material.opacity = (1 - p) * 0.85;
      }

      // 4) Step FPS Cat Paw IK + 6-DOF Table Revolver Physics + Recoil & Draw!
      this._updateFPSPhysicsAndPaws(dt, t);

      // 5) Animate 3D center loot: gentle turntable carousel orbit with camera-facing bills, paintings & diamond plaques!
      if (this.lootGroup) {
        const hoverSlow = this.hoveredLootId || (this.inspectState.active && this.inspectState.kind === "center_loot") ? 0.12 : 1.0;
        this.lootGroup.rotation.y += dt * 0.14 * hoverSlow;
      }
      if (!this._lootWorldPos) this._lootWorldPos = new this.THREE.Vector3();
      const _lootWorldPos = this._lootWorldPos;
      const camX = this.camera.position.x;
      const camZ = this.camera.position.z;
      for (const lm of this.lootMeshes) {
        if (this.inspectState.active && this.inspectState.mesh === lm.group) continue;
        if (lm.spinNode) {
          lm.spinNode.rotation.y += dt * (lm.card.type === "diamond" ? 0.75 : 0.48);
          if (lm.card.type === "diamond") {
            lm.spinNode.position.y = 0.52 + Math.sin(t * 2.4 + lm.phaseOffset) * 0.045;
          }
        }
        if (lm.card.type === "bill" || lm.card.type === "painting" || lm.card.type === "diamond") {
          lm.group.getWorldPosition(_lootWorldPos);
          const toCamYaw = Math.atan2(camX - _lootWorldPos.x, camZ - _lootWorldPos.z);
          lm.group.rotation.y = toCamYaw - this.lootGroup.rotation.y;
        }
        const lift = lm.selected ? 0.32 : lm.clickable ? Math.sin(t * 2.8 + lm.phaseOffset) * 0.05 + 0.05 : 0;
        lm.group.position.y = lm.baseY + lift;
      }

      // 6) Update GLSL volumetric/smoke shaders, subtle neon flicker, ambient dust & shootout FX
      if (this.shaderUniforms && this.shaderUniforms.length) {
        for (const u of this.shaderUniforms) {
          u.uTime.value = t;
        }
      }
      if (this.flickerNeonMeshes && this.flickerNeonMeshes.length) {
        const pulse = Math.sin(t * 23.0) * Math.sin(t * 7.3) > 0.94 ? 0.52 : 1.0;
        for (const fn of this.flickerNeonMeshes) {
          fn.mat.opacity = fn.baseOpacity * pulse;
        }
        if (this.neonPinkLight) {
          this.neonPinkLight.intensity = 1.65 * (0.85 + 0.15 * pulse);
        }
      }
      if (this.dustPoints) {
        this.dustPoints.rotation.y += dt * 0.025;
        this.dustPoints.position.y = Math.sin(t * 0.35) * 0.14;
      }
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const fx = this.fxParticles[i];
        fx.life -= dt;
        if (fx.life <= 0) {
          if (fx.mesh) {
            this.fxGroup.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            fx.mesh.material.dispose();
          }
          if (fx.light) this.fxGroup.remove(fx.light);
          this.fxParticles.splice(i, 1);
          continue;
        }
        if (fx.mesh) {
          fx.vel.y -= 14.5 * dt;
          fx.mesh.position.addScaledVector(fx.vel, dt);
          // Bounce sparks realistically off the emerald felt tabletop!
          if (fx.mesh.position.y < 0.14 && Math.hypot(fx.mesh.position.x, fx.mesh.position.z) < 6.2) {
            fx.mesh.position.y = 0.14;
            fx.vel.y = Math.abs(fx.vel.y) * 0.42;
            fx.vel.x *= 0.72;
            fx.vel.z *= 0.72;
          }
          fx.mesh.scale.setScalar(Math.max(0.05, fx.life));
        }
        if (fx.light) {
          fx.light.intensity = fx.life * 22;
        }
      }

      for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
        const sm = this.smokePuffs[i];
        sm.life -= dt;
        if (sm.life <= 0) {
          this.fxGroup.remove(sm.mesh);
          sm.mesh.geometry.dispose();
          sm.mesh.material.dispose();
          this.smokePuffs.splice(i, 1);
          continue;
        }
        sm.vel.multiplyScalar(Math.exp(-2.2 * dt));
        sm.vel.y += 0.35 * dt;
        sm.mesh.position.addScaledVector(sm.vel, dt);
        const progress = 1 - sm.life / sm.maxLife;
        sm.mesh.scale.setScalar(1 + progress * 4.5);
        sm.mesh.material.opacity = (1 - progress) * 0.38;
      }

      this.renderer.render(this.scene, this.camera);

      // Update 2D floating nameplates locked to 3D cat heads
      if (this.callbacks.onFrameProject) {
        this.callbacks.onFrameProject(this.getProjectedSeatPositions());
      }
    }
  }

  window.PatiScene3D = PatiScene3D;
})();
