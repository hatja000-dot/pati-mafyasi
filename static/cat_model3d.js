/**
 * Pati Mafyası — Organic Sculpted 3D Noir Mafia Cat Builder (Three.js r147+)
 * Liar's Bar-inspired stylized-realism anthropomorphic tabletop characters:
 *  - High-resolution vertex-sculpted feline skull (overhanging brow ridge, deep almond
 *    eye sockets, sculpted nasal bridge & muzzle pads, layered cheek ruffs, nostril slits)
 *  - Deep rich fur shaders (proper dark sheen control, hand-painted 1024x512 UV face fur,
 *    tabby stripes, crisp tuxedo black/white blaze, Siamese espresso mask, odd-eye Van)
 *  - Athletic V-tapered broad-shouldered torso (no skirt flare, no detached ball joints),
 *    sculpted curved bent sleeves & tapered tailored trousers, articulated 4-fingered paws
 *  - Shared 1-to-1 between the 360° Studio/Shop (cat_studio.js) and 3D Table (scene3d.js)
 */
(function () {
  const COAT_BY_FUR = {
    tabby: {
      fur: "#c46624", furDark: "#542206", furLight: "#edd0a8",
      sheen: "#e89854",
      muzzle: "#f2dec4", chest: "#eed6b8",
      pad: 0xc97b7a, accent: 0xa82028,
      eyeL: "#cdd934", eyeR: "#cdd934", nose: 0xa85258,
      pattern: "tabby", scar: true,
    },
    tuxedo: {
      fur: "#14161d", furDark: "#090a0e", furLight: "#f0f2f6",
      sheen: "#2d3342",
      muzzle: "#f2f4f8", chest: "#f0f2f6",
      pad: 0x5c424a, accent: 0x265e96,
      eyeL: "#7ee034", eyeR: "#7ee034", nose: 0xb8646e,
      pattern: "tuxedo", scar: false,
    },
    siamese: {
      fur: "#dfd0b6", furDark: "#38251c", furLight: "#f2e7d5",
      sheen: "#e8d6bc",
      muzzle: "#38251c", chest: "#e8dac2",
      pad: 0x5c3c3a, accent: 0x7c3280,
      eyeL: "#4db4ff", eyeR: "#4db4ff", nose: 0x261814,
      pattern: "siamese", pawTip: 0x38251c, scar: false,
    },
    british: {
      fur: "#56606e", furDark: "#323842", furLight: "#8691a1",
      sheen: "#7a8799",
      muzzle: "#778291", chest: "#727d8c",
      pad: 0x785e66, accent: 0x168c75,
      eyeL: "#e69222", eyeR: "#e69222", nose: 0x323640,
      pattern: "solid", scar: false,
    },
    van: {
      fur: "#e6e9ef", furDark: "#bcc2cf", furLight: "#ffffff",
      sheen: "#ffffff",
      muzzle: "#ffffff", chest: "#ffffff",
      pad: 0xde8e98, accent: 0xb82432,
      eyeL: "#42b4ff", eyeR: "#e69820", nose: 0xcf727c,
      pattern: "van", scar: false,
    },
  };

  const COAT_BY_AVATAR = {
    don_tekir:      { ...COAT_BY_FUR.tabby,   accessory: "fedora" },
    madam_siyam:    { ...COAT_BY_FUR.siamese, accessory: "pearls" },
    kara_pence:     { ...COAT_BY_FUR.tuxedo,  accessory: "shades" },
    pamuk_pasa:     { ...COAT_BY_FUR.van,     accessory: "tophat" },
    biyikli_sarman: { ...COAT_BY_FUR.tabby,   fur: "#cf8e22", furDark: "#754308", sheen: "#e8b454", eyeL: "#52bd48", eyeR: "#52bd48", accessory: "mustache" },
    duman_reis:     { ...COAT_BY_FUR.british, accessory: "beret" },
    cizgili_boncuk: { ...COAT_BY_FUR.tabby,   fur: "#cc7a2b", furDark: "#6e320a", scar: false, accessory: "scarf" },
    gece_golgesi:   { ...COAT_BY_FUR.tuxedo,  fur: "#11151c", sheen: "#283040", muzzle: "#232a36", chest: "#1c222e", eyeL: "#a868de", eyeR: "#a868de", pattern: "solid", accessory: "monocle" },
  };

  function hexStrToInt(hex) {
    return typeof hex === "number" ? hex : parseInt(String(hex).replace("#", ""), 16);
  }

  function resolveProfile(avatarId, cosmetics) {
    let base;
    let cacheKey;
    if (cosmetics && cosmetics.fur && COAT_BY_FUR[cosmetics.fur]) {
      base = COAT_BY_FUR[cosmetics.fur];
      cacheKey = `fur_${cosmetics.fur}`;
    } else {
      base = COAT_BY_AVATAR[avatarId] || COAT_BY_AVATAR.don_tekir;
      cacheKey = `av_${avatarId || "don_tekir"}`;
    }
    return {
      ...base,
      furHex: hexStrToInt(base.fur),
      stripeHex: hexStrToInt(base.furDark),
      eye: hexStrToInt(base.eyeL),
      cacheKey,
    };
  }

  // =========================================================================
  // SHARED TEXTURE CACHES (Organic Fur, Painted Face UV, Iris, Wool, Leather)
  // =========================================================================
  const _furTexCache = new Map();
  const _headTexCache = new Map();
  const _irisTexCache = new Map();
  let _sharedBumpFur = null;
  let _pinstripeTex = null;
  let _leatherTex = null;
  let _feltHatTex = null;
  let _walnutTex = null;
  let _sharedGeos = null;

  function setSRGB(THREE, tex) {
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function getSharedFurBump(THREE) {
    if (_sharedBumpFur) return _sharedBumpFur;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 10500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const len = 8 + Math.random() * 14;
      const v = 90 + Math.floor(Math.random() * 76);
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 0.8 + Math.random() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 2.2, y + len);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    _sharedBumpFur = tex;
    return tex;
  }

  function getFurTextures(THREE, prof) {
    if (_furTexCache.has(prof.cacheKey)) return _furTexCache.get(prof.cacheKey);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");

    ctx.fillStyle = prof.fur;
    ctx.fillRect(0, 0, 512, 512);

    if (prof.pattern === "tabby") {
      ctx.save();
      ctx.filter = "blur(5px)";
      ctx.fillStyle = prof.furDark;
      ctx.globalAlpha = 0.52;
      for (let y = 24; y < 512; y += 52) {
        ctx.beginPath();
        ctx.ellipse(256, y, 240, 14 + Math.sin(y) * 4, (Math.random() - 0.5) * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (prof.pattern === "siamese") {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, prof.fur);
      g.addColorStop(0.68, prof.fur);
      g.addColorStop(1, prof.furDark);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }

    const isDarkCoat = prof.pattern === "tuxedo" || prof.furHex < 0x303030;
    for (let i = 0; i < 9500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const len = 10 + Math.random() * 18;
      const r = Math.random();
      if (isDarkCoat) {
        ctx.strokeStyle = r > 0.65 ? "rgba(120,130,150,0.09)" : "rgba(0,0,0,0.28)";
      } else {
        ctx.strokeStyle =
          r > 0.65 ? "rgba(255,244,225,0.16)" :
          r > 0.28 ? "rgba(18,12,8,0.18)" :
          prof.furDark;
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 0.9 + Math.random() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3.0, y + len);
      ctx.stroke();
    }

    const map = setSRGB(THREE, new THREE.CanvasTexture(c));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const result = { map, bumpMap: getSharedFurBump(THREE) };
    _furTexCache.set(prof.cacheKey, result);
    return result;
  }

  /**
   * High-detail 1024x512 UV Face Fur Texture aligned to SphereGeometry (u = 0.25 -> +Z front!)
   */
  function getHeadFaceTexture(THREE, prof) {
    if (_headTexCache.has(prof.cacheKey)) return _headTexCache.get(prof.cacheKey);
    const W = 1024;
    const H = 512;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, prof.furDark);
    bg.addColorStop(0.24, prof.fur);
    bg.addColorStop(0.76, prof.fur);
    bg.addColorStop(1, prof.furDark);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.25;
    const softBlob = (x, y, rx, ry, rot, color, alpha, blur = 12) => {
      ctx.save();
      ctx.filter = `blur(${blur}px)`;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    if (prof.pattern === "tuxedo") {
      // Crisp Liar's Bar Tuxedo Cat: deep jet-black upper skull + sharp white nose blaze & lower cheeks/chin!
      ctx.save();
      ctx.filter = "blur(5px)";
      ctx.fillStyle = prof.muzzle;
      ctx.beginPath();
      ctx.moveTo(cx, 198);
      ctx.bezierCurveTo(cx - 18, 242, cx - 72, 268, cx - 96, 314);
      ctx.bezierCurveTo(cx - 82, 386, cx + 82, 386, cx + 96, 314);
      ctx.bezierCurveTo(cx + 72, 268, cx + 18, 242, cx, 198);
      ctx.fill();
      ctx.restore();
      softBlob(cx - 82, 326, 36, 24, -0.22, prof.muzzle, 0.85, 8);
      softBlob(cx + 82, 326, 36, 24, 0.22, prof.muzzle, 0.85, 8);
    } else if (prof.pattern === "tabby") {
      // Gritty Liar's Bar Orange Tabby: rich tiger stripes + cream muzzle + cheek scar!
      softBlob(cx, 312, 82, 58, 0, prof.muzzle, 0.94, 12);
      softBlob(cx - 95, 305, 54, 34, -0.15, prof.furLight, 0.55, 14);
      softBlob(cx + 95, 305, 54, 34, 0.15, prof.furLight, 0.55, 14);

      ctx.save();
      ctx.filter = "blur(3px)";
      ctx.strokeStyle = prof.furDark;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.88;
      [
        [cx, 118, cx, 206, 11],
        [cx - 24, 128, cx - 35, 208, 10],
        [cx + 24, 128, cx + 35, 208, 10],
        [cx - 56, 150, cx - 74, 212, 9],
        [cx + 56, 150, cx + 74, 212, 9],
      ].forEach(([x1, y1, x2, y2, lw]) => {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
      [-1, 1].forEach((side) => {
        [0, 1, 2].forEach((k) => {
          ctx.lineWidth = 8 - k * 1.2;
          ctx.beginPath();
          ctx.moveTo(cx + side * (70 + k * 4), 246 + k * 24);
          ctx.quadraticCurveTo(cx + side * 135, 250 + k * 26, cx + side * 196, 228 + k * 28);
          ctx.stroke();
        });
      });
      ctx.restore();

      if (prof.scar) {
        ctx.save();
        ctx.strokeStyle = "#7a1c1a";
        ctx.lineWidth = 4.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 54, 184);
        ctx.lineTo(cx - 38, 254);
        ctx.stroke();
        ctx.strokeStyle = "#f2b8a8";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 52, 186);
        ctx.lineTo(cx - 36, 252);
        ctx.stroke();
        ctx.restore();
      }
    } else if (prof.pattern === "siamese") {
      softBlob(cx, 265, 118, 92, 0, prof.furDark, 0.94, 18);
      softBlob(cx, 315, 76, 52, 0, "#241612", 0.78, 12);
    } else if (prof.pattern === "van") {
      softBlob(cx - 88, 128, 65, 40, -0.3, "#e3aa74", 0.38, 18);
      softBlob(cx + 88, 128, 65, 40, 0.3, "#e3aa74", 0.38, 18);
    } else {
      softBlob(cx, 312, 74, 48, 0, prof.muzzle, 0.55, 14);
    }

    // Dramatic eye-socket & brow AO
    softBlob(cx - 58, 240, 40, 27, -0.18, "#080608", 0.52, 11);
    softBlob(cx + 58, 240, 40, 27, 0.18, "#080608", 0.52, 11);
    softBlob(cx, 294, 24, 16, 0, "#100a0b", 0.34, 8);

    // Directional layered fur brush strokes (dark-safe so black cats stay truly black!)
    const isDarkCoat = prof.pattern === "tuxedo" || prof.furHex < 0x303030;
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const dx = x - cx;
      const dy = y - 270;
      const ang = Math.atan2(dy, dx);
      const len = 7 + Math.random() * 14;
      const bright = Math.random() > 0.52;
      if (isDarkCoat) {
        ctx.strokeStyle = bright ? "rgba(170,180,200,0.065)" : "rgba(0,0,0,0.22)";
      } else {
        ctx.strokeStyle = bright ? "rgba(255,245,230,0.13)" : "rgba(12,8,6,0.17)";
      }
      ctx.lineWidth = 0.8 + Math.random() * 1.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Whisker-follicle dots
    ctx.fillStyle = "rgba(32, 18, 16, 0.55)";
    [-1, 1].forEach((side) => {
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(cx + side * (26 + k * 14), 300 + r * 11, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Crisp dark feline philtrum & confident noir smirk mouth line
    ctx.strokeStyle = "rgba(16, 10, 10, 0.90)";
    ctx.lineWidth = 4.0;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, 298);
    ctx.lineTo(cx, 325);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 36, 332);
    ctx.quadraticCurveTo(cx - 14, 342, cx, 325);
    ctx.quadraticCurveTo(cx + 18, 342, cx + 42, 324);
    ctx.stroke();

    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    _headTexCache.set(prof.cacheKey, tex);
    return tex;
  }

  function getIrisTexture(THREE, hexColor) {
    const key = String(hexColor);
    if (_irisTexCache.has(key)) return _irisTexCache.get(key);
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#e8e3d8";
    ctx.fillRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const col = new THREE.Color(hexColor);
    const darkCol = col.clone().multiplyScalar(0.28);
    const brightCol = col.clone().lerp(new THREE.Color(0xffffff), 0.32);

    const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, 114);
    g.addColorStop(0, `#${brightCol.getHexString()}`);
    g.addColorStop(0.55, `#${col.getHexString()}`);
    g.addColorStop(0.88, `#${darkCol.getHexString()}`);
    g.addColorStop(1, "#07080b");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.26)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      ctx.lineTo(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106);
      ctx.stroke();
    }

    ctx.fillStyle = "#050608";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 19, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.beginPath();
    ctx.ellipse(cx - 32, cy - 34, 15, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.arc(cx + 34, cy + 32, 7, 0, Math.PI * 2);
    ctx.fill();

    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    _irisTexCache.set(key, tex);
    return tex;
  }

  function getPinstripeTexture(THREE) {
    if (_pinstripeTex) return _pinstripeTex;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#16181f";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.038)" : "rgba(0,0,0,0.11)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
    }
    ctx.fillStyle = "rgba(210, 206, 196, 0.16)";
    for (let x = 14; x < 512; x += 28) {
      ctx.fillRect(x, 0, 2.0, 512);
    }
    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    _pinstripeTex = tex;
    return tex;
  }

  function getLeatherTexture(THREE) {
    if (_leatherTex) return _leatherTex;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#121318";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const v = 12 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const y = Math.random() * 256;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 18, 170, y + (Math.random() - 0.5) * 18, 256, y);
      ctx.stroke();
    }
    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    _leatherTex = tex;
    return tex;
  }

  function getFeltHatTexture(THREE) {
    if (_feltHatTex) return _feltHatTex;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1c1e24";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    _feltHatTex = tex;
    return tex;
  }

  function getWalnutTexture(THREE) {
    if (_walnutTex) return _walnutTex;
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
    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    _walnutTex = tex;
    return tex;
  }

  // =========================================================================
  // ORGANIC VERTEX-SCULPTED SHARED GEOMETRIES
  // =========================================================================
  function getSharedGeometries(THREE) {
    if (_sharedGeos) return _sharedGeos;

    // 1. ORGANIC SCULPTED FELINE SKULL & FACE (64x48)
    const headGeo = new THREE.SphereGeometry(0.54, 64, 48);
    {
      const pos = headGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r = v.length() || 1;
        const nx = v.x / r;
        const ny = v.y / r;
        const nz = v.z / r;

        let x = v.x * 1.10;
        let y = v.y * 0.96;
        let z = v.z * 1.00;

        if (ny > 0.14) {
          const topT = (ny - 0.14) / 0.86;
          x *= 1.0 - 0.16 * topT;
          z *= 1.0 - 0.09 * topT;
        }
        if (ny < -0.22) {
          const jawT = (-ny - 0.22) / 0.78;
          x *= 1.0 - 0.24 * jawT;
        }

        // Cheekbones & layered cheek-ruff fur flares
        const ruffD = Math.hypot((Math.abs(nx) - 0.86) * 1.8, (ny + 0.22) * 2.3, (nz - 0.18) * 1.4);
        const ruffFlare = Math.exp(-ruffD * ruffD * 2.4);
        x += Math.sign(nx) * 0.14 * ruffFlare;
        y -= 0.04 * ruffFlare;
        x += Math.sign(nx) * 0.026 * ruffFlare * Math.sin(ny * 26.0);

        if (nz > 0.15) {
          // Overhanging feline brow ridge
          const browL = Math.hypot((nx + 0.34) * 2.2, (ny - 0.25) * 3.8);
          const browR = Math.hypot((nx - 0.34) * 2.2, (ny - 0.25) * 3.8);
          z += 0.082 * (Math.exp(-browL * browL * 2.2) + Math.exp(-browR * browR * 2.2));
          y += 0.024 * (Math.exp(-browL * browL * 2.2) + Math.exp(-browR * browR * 2.2));

          // Deep-set almond eye sockets
          const eyeL = Math.hypot((nx + 0.36) * 2.8, (ny - 0.07) * 3.4);
          const eyeR = Math.hypot((nx - 0.36) * 2.8, (ny - 0.07) * 3.4);
          z -= 0.092 * (Math.exp(-eyeL * eyeL * 2.6) + Math.exp(-eyeR * eyeR * 2.6));

          // Crisp nasal bridge & feline snout
          const bridgeD = Math.hypot(nx * 4.4, (ny - 0.02) * 2.2);
          z += 0.075 * Math.exp(-bridgeD * bridgeD * 2.2);

          const snoutD = Math.hypot(nx * 2.1, (ny + 0.19) * 2.6);
          z += 0.175 * Math.exp(-snoutD * snoutD * 2.3);

          const padL = Math.hypot((nx + 0.20) * 3.6, (ny + 0.23) * 3.8);
          const padR = Math.hypot((nx - 0.20) * 3.6, (ny + 0.23) * 3.8);
          z += 0.058 * (Math.exp(-padL * padL * 2.4) + Math.exp(-padR * padR * 2.4));

          const chinD = Math.hypot(nx * 3.0, (ny + 0.44) * 3.5);
          z += 0.088 * Math.exp(-chinD * chinD * 2.5);
        }

        if (nz < -0.35 && ny < 0.0) {
          z += 0.03 * (-nz - 0.35);
        }
        pos.setXYZ(i, x, y, z);
      }
      headGeo.computeVertexNormals();
    }

    // 2. HOLLOW CONCAVE SCULPTED FELINE EAR
    const earGeo = new THREE.CylinderGeometry(0.022, 0.25, 0.56, 26, 14, false);
    earGeo.translate(0, 0.25, 0);
    {
      const pos = earGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const t = THREE.MathUtils.clamp((v.y + 0.03) / 0.56, 0, 1);
        let x = v.x * (1.08 - 0.18 * Math.pow(t, 1.4));
        let y = v.y;
        let z = v.z * (0.56 - 0.20 * t);
        z -= Math.pow(t, 1.8) * 0.08;
        if (v.z > 0) {
          const halfW = Math.max(0.02, 0.24 * (1 - t * 0.84));
          const centerMask = Math.max(0, 1.0 - Math.pow(Math.abs(v.x) / halfW, 1.6));
          z -= centerMask * 0.095 * Math.sin(t * Math.PI);
        }
        if (v.x > 0.04 && Math.abs(t - 0.68) < 0.08) {
          x -= 0.022 * (1 - Math.abs(t - 0.68) / 0.08);
        }
        pos.setXYZ(i, x, y, z);
      }
      earGeo.computeVertexNormals();
    }

    // 3. SCULPTED 3D HEART-TRIANGLE FELINE LEATHER NOSE
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, -0.058);
    noseShape.bezierCurveTo(0.052, -0.036, 0.102, 0.016, 0.084, 0.046);
    noseShape.bezierCurveTo(0.058, 0.068, 0.016, 0.054, 0, 0.046);
    noseShape.bezierCurveTo(-0.016, 0.054, -0.058, 0.068, -0.084, 0.046);
    noseShape.bezierCurveTo(-0.102, 0.016, -0.052, -0.036, 0, -0.058);
    const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.020,
      bevelSegments: 5,
    });
    noseGeo.center();

    // 4. ATHLETIC V-TAPERED ANTHROPOMORPHIC TORSO (Broad shoulders -> lean tailored waist & hips, ZERO skirt flare!)
    const torsoPts = [
      new THREE.Vector2(0.02, 0.02),
      new THREE.Vector2(0.42, 0.04), // Tailored hip hem (no skirt!)
      new THREE.Vector2(0.44, 0.22),
      new THREE.Vector2(0.42, 0.48), // Lean athletic waist
      new THREE.Vector2(0.54, 0.80), // Broad ribcage
      new THREE.Vector2(0.62, 1.04), // Broad tailored shoulders
      new THREE.Vector2(0.48, 1.20), // Natural trapezius slope
      new THREE.Vector2(0.28, 1.28), // Collar base
      new THREE.Vector2(0.02, 1.30),
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 40);
    {
      const pos = torsoGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        let x = v.x * 1.12;
        let y = v.y;
        let z = v.z * 0.72;
        if (v.z > 0 && y > 0.56 && y < 1.14) {
          const chestT = Math.sin(((y - 0.56) / 0.58) * Math.PI);
          z += 0.10 * chestT;
        }
        const fold = Math.sin(Math.atan2(v.z, v.x) * 6.0 + y * 5.5) * 0.011;
        x += Math.sign(x) * fold;
        pos.setXYZ(i, x, y, z);
      }
      torsoGeo.computeVertexNormals();
    }

    // 5. ORGANIC SCULPTED CURVED TAILORED SLEEVE (Natural relaxed shoulder-to-elbow-to-wrist contour!)
    const buildSculptedSleeveGeo = (side, seated) => {
      const curve = seated
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.12, -0.14, 0.06),
            new THREE.Vector3(side * 0.15, -0.32, 0.17),
            new THREE.Vector3(side * 0.13, -0.45, 0.30),
          ])
        : new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.11, -0.16, 0.02),
            new THREE.Vector3(side * 0.13, -0.36, 0.06),
            new THREE.Vector3(side * 0.10, -0.54, 0.12),
          ]);
      const geo = new THREE.TubeGeometry(curve, 18, 0.14, 14, false);
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const t = THREE.MathUtils.clamp(-v.y / (seated ? 0.48 : 0.56), 0, 1);
        const center = curve.getPoint(t);
        const rel = v.clone().sub(center);
        // Taper gracefully from broad deltoid (1.15) to slim wrist cuff (0.78) + gentle elbow cloth crease!
        const scale = 1.15 - 0.37 * t + Math.sin(t * Math.PI * 3.0) * 0.03;
        rel.multiplyScalar(scale);
        v.copy(center).add(rel);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      return geo;
    };

    const sleeveStudioL = buildSculptedSleeveGeo(-1, false);
    const sleeveStudioR = buildSculptedSleeveGeo(1, false);
    const sleeveTableL = buildSculptedSleeveGeo(-1, true);

    // 6. SCULPTED TAILORED ATHLETIC TROUSER LEG (Tapered thigh -> knee -> ankle, zero stiff pipe!)
    const legPts = [
      new THREE.Vector2(0.02, 0.05),
      new THREE.Vector2(0.115, 0.06), // Tailored cuff above paw
      new THREE.Vector2(0.128, 0.24), // Calf
      new THREE.Vector2(0.132, 0.38), // Knee
      new THREE.Vector2(0.172, 0.58), // Thigh
      new THREE.Vector2(0.185, 0.68), // Hip blend into torso
      new THREE.Vector2(0.02, 0.70),
    ];
    const legGeo = new THREE.LatheGeometry(legPts, 20);
    {
      const pos = legGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // Subtle natural knee bend forward (+Z) and cloth crease
        const kneeBump = Math.exp(-Math.pow((v.y - 0.36) * 5.0, 2)) * 0.022;
        pos.setXYZ(i, v.x * 0.96, v.y, v.z * 1.06 + kneeBump);
      }
      legGeo.computeVertexNormals();
    }

    // 7. SCULPTED PINCHED-CROWN LIAR'S BAR FEDORA
    const fedoraCrownGeo = new THREE.CylinderGeometry(0.41, 0.52, 0.44, 36, 12);
    fedoraCrownGeo.translate(0, 0.22, 0);
    {
      const pos = fedoraCrownGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const hT = THREE.MathUtils.clamp(v.y / 0.44, 0, 1);
        let x = v.x;
        let y = v.y;
        let z = v.z * 1.10;
        if (z > 0.05 && hT > 0.30) {
          const pinch = Math.exp(-Math.pow((z - 0.28) * 3.8, 2)) * Math.sin(((hT - 0.30) / 0.70) * Math.PI);
          x *= 1.0 - 0.24 * pinch;
        }
        if (hT > 0.84) {
          const crease = Math.exp(-Math.pow(x * 5.2, 2));
          y -= 0.095 * crease * ((hT - 0.84) / 0.16);
        }
        y -= z * 0.06 * hT;
        pos.setXYZ(i, x, y, z);
      }
      fedoraCrownGeo.computeVertexNormals();
    }

    const fedoraBrimGeo = new THREE.CylinderGeometry(0.84, 0.86, 0.042, 44, 4);
    {
      const pos = fedoraBrimGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const rad = Math.hypot(v.x, v.z);
        const edgeT = THREE.MathUtils.clamp((rad - 0.46) / 0.40, 0, 1);
        let x = v.x * 1.04;
        let z = v.z * 1.16;
        let y = v.y;
        if (z > 0) y -= edgeT * edgeT * (z / 0.92) * 0.15;
        else y += edgeT * edgeT * (-z / 0.92) * 0.12;
        y += Math.pow(Math.abs(x) / 0.86, 2) * edgeT * 0.04;
        pos.setXYZ(i, x, y, z);
      }
      fedoraBrimGeo.computeVertexNormals();
    }

    // 8. SCULPTED COWBOY BRIM & WOOL BERET & FUR TUFT
    const cowboyBrimGeo = new THREE.CylinderGeometry(0.88, 0.90, 0.048, 44, 4);
    {
      const pos = cowboyBrimGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const rad = Math.hypot(v.x, v.z);
        const edgeT = THREE.MathUtils.clamp((rad - 0.44) / 0.44, 0, 1);
        const x = v.x * 1.02;
        const z = v.z * 1.18;
        const sideCurl = Math.pow(Math.abs(x) / 0.88, 1.8) * edgeT * 0.24;
        const frontDip = Math.max(0, z / 0.95) * edgeT * 0.10;
        pos.setXYZ(i, x, v.y + sideCurl - frontDip, z);
      }
      cowboyBrimGeo.computeVertexNormals();
    }

    const beretGeo = new THREE.SphereGeometry(0.56, 36, 20);
    {
      const pos = beretGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ang = Math.atan2(v.z, v.x);
        const slump = 1.0 + 0.12 * Math.cos(ang - 0.6) + 0.04 * Math.sin(ang * 5.0);
        const x = v.x * 1.12 * slump;
        const y = v.y * 0.36 + (v.x > 0 ? -v.x * 0.08 : 0);
        const z = v.z * 1.08 * slump;
        pos.setXYZ(i, x, y, z);
      }
      beretGeo.computeVertexNormals();
    }

    const tuftGeo = new THREE.ConeGeometry(0.085, 0.24, 8, 4);
    {
      const pos = tuftGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const t = (v.y + 0.12) / 0.24;
        const bend = t * t * 0.055;
        pos.setXYZ(i, v.x * 0.9, v.y, v.z * 0.55 - bend);
      }
      tuftGeo.computeVertexNormals();
    }

    _sharedGeos = {
      headGeo,
      earGeo,
      noseGeo,
      torsoGeo,
      sleeveStudioL,
      sleeveStudioR,
      sleeveTableL,
      legGeo,
      fedoraCrownGeo,
      fedoraBrimGeo,
      cowboyBrimGeo,
      beretGeo,
      tuftGeo,
    };
    Object.values(_sharedGeos).forEach((g) => {
      g.userData = g.userData || {};
      g.userData.shared = true;
    });
    return _sharedGeos;
  }

  function getSuitMaterials(THREE, outfitId, pinstripeTex) {
    const o = outfitId || "outfit-none";
    if (o === "leather") {
      const lTex = getLeatherTexture(THREE);
      const m = new THREE.MeshPhysicalMaterial({
        map: lTex,
        color: 0x22252e,
        roughness: 0.34,
        metalness: 0.18,
        clearcoat: 0.32,
        clearcoatRoughness: 0.42,
      });
      return {
        torso: m,
        sleeve: m,
        trouser: new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.72, metalness: 0.06 }),
      };
    }
    if (o === "varsity") {
      return {
        torso: new THREE.MeshStandardMaterial({ color: 0x173162, roughness: 0.66, metalness: 0.06 }),
        sleeve: new THREE.MeshStandardMaterial({ color: 0xe2d9c6, roughness: 0.68, metalness: 0.04 }),
        trouser: new THREE.MeshStandardMaterial({ color: 0x162136, roughness: 0.72, metalness: 0.05 }),
      };
    }
    if (o === "coat") {
      return {
        torso: new THREE.MeshStandardMaterial({ map: pinstripeTex, color: 0x424a5a, roughness: 0.72, metalness: 0.08 }),
        sleeve: new THREE.MeshStandardMaterial({ map: pinstripeTex, color: 0x424a5a, roughness: 0.72, metalness: 0.08 }),
        trouser: new THREE.MeshStandardMaterial({ color: 0x191d26, roughness: 0.72, metalness: 0.06 }),
      };
    }
    if (o === "cape") {
      return {
        torso: new THREE.MeshStandardMaterial({ map: pinstripeTex, roughness: 0.68, metalness: 0.08 }),
        sleeve: new THREE.MeshStandardMaterial({ color: 0x7a1624, roughness: 0.66, metalness: 0.06 }),
        trouser: new THREE.MeshStandardMaterial({ map: pinstripeTex, roughness: 0.70, metalness: 0.06 }),
      };
    }
    const ps = new THREE.MeshStandardMaterial({ map: pinstripeTex, roughness: 0.74, metalness: 0.06 });
    return { torso: ps, sleeve: ps, trouser: ps };
  }

  function buildPistol3D(THREE, weaponId, walnutTex) {
    const rWeapon = weaponId || "weapon-none";
    const rSkin = {
      "pistol-gold":     { metal: 0xf4c442, cyl: 0xc99316, tip: 0xffe07d, grip: 0xf2ebe0, metalness: 0.92, roughness: 0.18 },
      "pistol-chrome":   { metal: 0xe6edf6, cyl: 0xaab7c8, tip: 0xffffff, grip: 0x1e222b, metalness: 0.90, roughness: 0.16 },
      "pistol-silenced": { metal: 0x1e222d, cyl: 0x141720, tip: 0x353e50, grip: 0x252a36, metalness: 0.65, roughness: 0.38 },
      "pistol-crimson":  { metal: 0xc72634, cyl: 0x7c1520, tip: 0xf4c442, grip: 0x191d26, metalness: 0.58, roughness: 0.26 },
      "pistol-laser":    { metal: 0x253b69, cyl: 0x162445, tip: 0x2bd6ff, grip: 0x1b2130, metalness: 0.76, roughness: 0.22 },
      "pistol-classic":  { metal: 0x4f5a66, cyl: 0x303842, tip: 0x262c34, grip: null,     metalness: 0.82, roughness: 0.28 },
    }[rWeapon] || { metal: 0x4f5a66, cyl: 0x303842, tip: 0x262c34, grip: null, metalness: 0.82, roughness: 0.28 };

    const g = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: rSkin.metal, metalness: rSkin.metalness, roughness: rSkin.roughness });
    const cylMat = new THREE.MeshStandardMaterial({ color: rSkin.cyl, metalness: rSkin.metalness, roughness: rSkin.roughness + 0.04 });
    const gunAccent = new THREE.MeshStandardMaterial({
      color: rSkin.tip,
      emissive: rWeapon === "pistol-laser" ? 0x1ec8ff : 0x000000,
      emissiveIntensity: rWeapon === "pistol-laser" ? 1.0 : 0,
      roughness: 0.26,
      metalness: 0.4,
    });
    const gripMat = rSkin.grip
      ? new THREE.MeshStandardMaterial({ color: rSkin.grip, roughness: 0.46, metalness: 0.08 })
      : new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.54 });

    const isSilenced = rWeapon === "pistol-silenced";
    const isClassic = rWeapon === "pistol-classic" || rWeapon === "weapon-none";
    const isLaser = rWeapon === "pistol-laser";

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.14, 0.44), gunMetal);
    frame.position.set(0, 0.06, 0.14);
    frame.castShadow = true;
    g.add(frame);

    if (isClassic) {
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.25, 16), cylMat);
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.06, 0.09);
      g.add(cylinder);
    } else {
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.56), gunMetal);
      slide.position.set(0, 0.105, 0.22);
      slide.castShadow = true;
      g.add(slide);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.025, 0.42), gunAccent);
      stripe.position.set(0, 0.105, 0.24);
      g.add(stripe);
    }

    const barrelLen = isSilenced ? 1.08 : 0.72;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, barrelLen, 14), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.09, isSilenced ? 0.56 : 0.40);
    barrel.castShadow = true;
    g.add(barrel);

    const underlug = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.44), cylMat);
    underlug.position.set(0, 0.04, 0.38);
    g.add(underlug);

    const tip = new THREE.Mesh(
      isLaser ? new THREE.SphereGeometry(0.068, 12, 12) : new THREE.CylinderGeometry(0.07, 0.07, 0.09, 14),
      gunAccent
    );
    if (!isLaser) tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.09, isSilenced ? 1.10 : 0.78);
    g.add(tip);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.082, 0.34, 14), gripMat);
    grip.scale.set(0.76, 1, 1.08);
    grip.position.set(0, -0.14, -0.08);
    grip.rotation.x = 0.36;
    grip.castShadow = true;
    g.add(grip);

    return g;
  }

  function buildFelineHand(THREE, pawMat, padMat, side) {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), pawMat);
    palm.scale.set(1.04, 0.72, 1.16);
    palm.castShadow = true;
    hand.add(palm);

    const clawMat = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.35 });
    [-0.068, -0.022, 0.022, 0.066].forEach((fx, idx) => {
      const fLen = idx === 1 || idx === 2 ? 0.11 : 0.09;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, fLen, 6, 10), pawMat);
      finger.rotation.x = Math.PI / 2 + 0.35;
      finger.position.set(fx, -0.024, 0.12);
      finger.castShadow = true;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.040, 6), clawMat);
      claw.rotation.x = Math.PI / 2 + 0.65;
      claw.position.set(fx, -0.052, 0.182);
      hand.add(finger, claw);
    });
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.072, 6, 10), pawMat);
    thumb.rotation.x = Math.PI / 2 + 0.25;
    thumb.rotation.z = side * 0.55;
    thumb.position.set(-side * 0.098, -0.014, 0.072);
    hand.add(thumb);
    return hand;
  }

  function createMafiaCat(THREE, opts = {}) {
    const avatarId = opts.avatarId || "don_tekir";
    const cosmetics = opts.cosmetics || null;
    const mode = opts.mode || "table";
    const isKing = Boolean(opts.isKing);

    const prof = resolveProfile(avatarId, cosmetics);
    const geos = getSharedGeometries(THREE);
    const furTex = getFurTextures(THREE, prof);
    const headTex = getHeadFaceTexture(THREE, prof);
    const pinstripeTex = opts.pinstripeTex || getPinstripeTexture(THREE);
    const walnutTex = opts.walnutTex || getWalnutTexture(THREE);
    const feltHatTex = getFeltHatTexture(THREE);

    const outfitId = (cosmetics && cosmetics.outfit) || "outfit-none";
    const weaponId = (cosmetics && cosmetics.weapon) || "weapon-none";
    const accList = new Set();
    if (cosmetics) {
      if (cosmetics.hat && cosmetics.hat !== "hat-none") accList.add(cosmetics.hat);
      if (outfitId && outfitId !== "outfit-none") accList.add(outfitId);
      (cosmetics.acc || []).forEach((a) => accList.add(a));
    } else if (prof.accessory) {
      accList.add(prof.accessory);
    }

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Rich Dark-Safe Fur Materials (subtle coat-matched sheen so black stays rich velvet black!)
    const furSheenColor = new THREE.Color(prof.sheen || prof.fur);
    const furMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: furTex.map,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.011,
      roughness: 0.90,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.78,
      sheenColor: furSheenColor,
    });
    const headMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: headTex,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.010,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.28,
      sheenRoughness: 0.76,
      sheenColor: furSheenColor,
    });
    const chestFurMat = new THREE.MeshPhysicalMaterial({
      color: prof.chest || prof.furLight,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.90,
      sheen: 0.25,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(prof.chest || "#ffffff"),
    });
    const earOuterMat = new THREE.MeshPhysicalMaterial({
      color: prof.pattern === "siamese" ? prof.furDark : prof.fur,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.009,
      roughness: 0.90,
      sheen: 0.24,
      sheenColor: furSheenColor,
    });
    const pawFurMat = new THREE.MeshPhysicalMaterial({
      color: prof.pattern === "siamese" ? prof.furDark : prof.pattern === "tuxedo" ? prof.muzzle : prof.furLight,
      bumpMap: furTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.88,
      sheen: 0.25,
      sheenColor: new THREE.Color(0xfff4e6),
    });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: prof.pad || 0xc97b7a, roughness: 0.74 });
    const padMat = new THREE.MeshStandardMaterial({ color: prof.pad || 0xc97b7a, roughness: 0.52 });

    const suitMats = getSuitMaterials(THREE, outfitId, pinstripeTex);
    const suitMat = suitMats.torso;
    const sleeveMat = suitMats.sleeve;
    const trouserMat = suitMats.trouser;
    const lapelMat = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.58, metalness: 0.14 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc052, metalness: 0.88, roughness: 0.22 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd0d9e4, metalness: 0.88, roughness: 0.20 });
    const accentMat = new THREE.MeshStandardMaterial({ color: prof.accent || 0xa82028, roughness: 0.50, metalness: 0.08 });
    const feltHatMat = new THREE.MeshStandardMaterial({ map: feltHatTex, color: 0x2a2c34, roughness: 0.86, metalness: 0.04 });
    const brownLeatherMat = new THREE.MeshStandardMaterial({ map: getLeatherTexture(THREE), color: 0x734527, roughness: 0.58, metalness: 0.1 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb01e2a, roughness: 0.58 });
    const burgundyMat = new THREE.MeshStandardMaterial({ color: 0x751826, roughness: 0.70 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc24a28, roughness: 0.86 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x15284e, roughness: 0.64 });
    const woodPipeMat = new THREE.MeshStandardMaterial({ color: 0x562a14, roughness: 0.44 });

    // Optional Velvet Chair & Target Ring (table mode only)
    let chairGroup = null;
    let hitRing = null;
    if (mode === "table") {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8b959, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      hitRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.02, 36), ringMat);
      hitRing.rotation.x = -Math.PI / 2;
      hitRing.position.set(0, 0.12, 2.05);
      root.add(hitRing);

      chairGroup = new THREE.Group();
      const chairWoodMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.40, metalness: 0.14 });
      const throneGoldMat = new THREE.MeshStandardMaterial({
        color: 0xf7c948,
        emissive: 0x6b4506,
        emissiveIntensity: 0.28,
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
        : new THREE.MeshStandardMaterial({ color: 0x751522, roughness: 0.86, metalness: 0.04 });
      const frameMat = isKing ? throneGoldMat : chairWoodMat;

      [[-0.66, -0.58], [0.66, -0.58], [-0.66, 0.56], [0.66, 0.56]].forEach(([lx, lz]) => {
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

      const seatFrame = new THREE.Mesh(
        new THREE.BoxGeometry(isKing ? 1.74 : 1.60, isKing ? 0.20 : 0.16, isKing ? 1.54 : 1.44),
        frameMat
      );
      seatFrame.position.set(0, -0.26, -0.02);
      const seatCushion = new THREE.Mesh(
        new THREE.BoxGeometry(isKing ? 1.54 : 1.46, 0.22, isKing ? 1.38 : 1.32),
        chairVelvetMat
      );
      seatCushion.position.set(0, -0.10, 0.0);
      chairGroup.add(seatFrame, seatCushion);

      if (isKing) {
        // 👑 GRAND 3D GOLDEN ROYAL THRONE (KRAL KOLTUĞU) FOR PREVIOUS MATCH WINNER!
        const backFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 2.42, 0.20), throneGoldMat);
        backFrame.position.set(0, 1.06, -0.70);
        backFrame.rotation.x = -0.07;
        backFrame.castShadow = true;
        const backCushion = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.12, 0.16), throneVelvetMat);
        backCushion.position.set(0, 1.06, -0.60);
        backCushion.rotation.x = -0.07;

        // Tall gilded arched royal backrest crest
        const backCrownArch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.88, 0.88, 0.20, 24, 1, false, 0, Math.PI),
          throneGoldMat
        );
        backCrownArch.rotation.z = Math.PI / 2;
        backCrownArch.rotation.y = Math.PI / 2;
        backCrownArch.scale.set(1, 0.58, 1);
        backCrownArch.position.set(0, 2.24, -0.78);
        const archVelvet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.72, 0.72, 0.18, 22, 1, false, 0, Math.PI),
          throneVelvetMat
        );
        archVelvet.rotation.z = Math.PI / 2;
        archVelvet.rotation.y = Math.PI / 2;
        archVelvet.scale.set(1, 0.54, 1);
        archVelvet.position.set(0, 2.22, -0.70);

        // Tufted gold diamond studs across the crimson velvet throne backrest
        [
          [-0.44, 1.78], [0.0, 1.94], [0.44, 1.78],
          [-0.44, 1.28], [0.0, 1.44], [0.44, 1.28],
          [-0.44, 0.80], [0.44, 0.80],
        ].forEach(([tx, ty]) => {
          const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), throneGoldMat);
          stud.scale.set(1, 1, 0.5);
          stud.position.set(tx, ty, -0.52);
          chairGroup.add(stud);
        });

        // Side gilded throne pillars + royal orb finials
        [-0.88, 0.88].forEach((px) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 2.52, 12), throneGoldMat);
          pillar.position.set(px, 1.04, -0.70);
          pillar.rotation.x = -0.07;
          pillar.castShadow = true;
          const orbFinial = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), throneGoldMat);
          orbFinial.position.set(px, 2.32, -0.78);
          const orbTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.17, 8), throneGoldMat);
          orbTip.position.set(px, 2.50, -0.79);
          chairGroup.add(pillar, orbFinial, orbTip);
        });

        // Sculpted Royal Crown Crest perched atop the throne backrest!
        const crestGroup = new THREE.Group();
        crestGroup.position.set(0, 2.72, -0.82);
        const crestBand = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.15, 0.13), throneGoldMat);
        crestGroup.add(crestBand);
        const rubyGemMat = new THREE.MeshStandardMaterial({
          color: 0xff2947,
          emissive: 0xb00a24,
          emissiveIntensity: 0.72,
          roughness: 0.12,
          metalness: 0.35,
        });
        const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.18 });
        [-0.32, -0.16, 0, 0.16, 0.32].forEach((cx, ci) => {
          const h = ci === 2 ? 0.42 : ci === 1 || ci === 3 ? 0.30 : 0.24;
          const tine = new THREE.Mesh(new THREE.ConeGeometry(0.07, h, 4), throneGoldMat);
          tine.position.set(cx, 0.06 + h * 0.5, 0);
          const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pearlMat);
          pearl.position.set(cx, 0.09 + h, 0);
          crestGroup.add(tine, pearl);
        });
        const centerRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), rubyGemMat);
        centerRuby.position.set(0, 0.02, 0.075);
        crestGroup.add(centerRuby);

        // Subtle golden royal floor ring under the throne
        const throneBaseRing = new THREE.Mesh(
          new THREE.RingGeometry(0.88, 1.08, 32),
          new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
        );
        throneBaseRing.rotation.x = -Math.PI / 2;
        throneBaseRing.position.y = -2.18;

        chairGroup.add(backFrame, backCushion, backCrownArch, archVelvet, crestGroup, throneBaseRing);

        // Gilded royal armrests with plush velvet pads & golden front lion-orb knobs
        [-0.84, 0.84].forEach((ax) => {
          const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.26), throneGoldMat);
          armRail.position.set(ax, 0.38, -0.06);
          armRail.castShadow = true;
          const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.88), throneVelvetMat);
          armPad.position.set(ax, 0.47, -0.10);
          const armOrb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), throneGoldMat);
          armOrb.position.set(ax, 0.40, 0.58);
          const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.62, 10), throneGoldMat);
          armPost.position.set(ax, 0.06, 0.44);
          chairGroup.add(armRail, armPad, armOrb, armPost);
        });
      } else {
        const backFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.72, 0.16), chairWoodMat);
        backFrame.position.set(0, 0.72, -0.68);
        backFrame.rotation.x = -0.09;
        const backCushion = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.46, 0.14), chairVelvetMat);
        backCushion.position.set(0, 0.74, -0.61);
        backCushion.rotation.x = -0.09;
        const backCrownArch = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.16, 20, 1, false, 0, Math.PI), chairWoodMat);
        backCrownArch.rotation.z = Math.PI / 2;
        backCrownArch.rotation.y = Math.PI / 2;
        backCrownArch.scale.set(1, 0.42, 1);
        backCrownArch.position.set(0, 1.56, -0.76);
        const backGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.055, 0.08), goldMat);
        backGoldTrim.position.set(0, 1.50, -0.68);
        chairGroup.add(backFrame, backCushion, backCrownArch, backGoldTrim);

        [-0.76, 0.76].forEach((ax) => {
          const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 1.16), chairWoodMat);
          armRail.position.set(ax, 0.34, -0.08);
          const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.56, 8), chairWoodMat);
          armPost.position.set(ax, 0.04, 0.40);
          chairGroup.add(armRail, armPost);
        });
      }
      root.add(chairGroup);
    }

    const yOff = mode === "studio" ? 0.62 : 0.0;
    const torsoAnchor = new THREE.Group();
    torsoAnchor.position.y = yOff;
    bodyGroup.add(torsoAnchor);

    // Sculpted athletic tapered trousers & feline paws (studio mode)
    if (mode === "studio") {
      [-0.22, 0.22].forEach((lx) => {
        const leg = new THREE.Mesh(geos.legGeo, trouserMat);
        leg.position.set(lx, 0.0, 0);
        leg.rotation.z = lx > 0 ? -0.035 : 0.035;
        leg.castShadow = true;
        bodyGroup.add(leg);
        const foot = buildFelineHand(THREE, pawFurMat, padMat, lx > 0 ? 1 : -1);
        foot.scale.set(1.18, 0.88, 1.28);
        foot.position.set(lx * 1.06, 0.085, 0.09);
        bodyGroup.add(foot);
      });
    }

    // ATHLETIC V-TAPERED ANTHROPOMORPHIC TORSO
    const torsoMesh = new THREE.Mesh(geos.torsoGeo, suitMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    if (outfitId === "coat") {
      torsoMesh.scale.set(1.04, 1.04, 1.05);
      const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.60, 0.42, 28, 1, true), suitMat);
      coatSkirt.position.y = -0.02;
      torsoAnchor.add(coatSkirt);
    }
    torsoAnchor.add(torsoMesh);

    // Fluffy organic chest fur ruff inside open V-collar
    const chestRuff = new THREE.Group();
    chestRuff.position.set(0, 1.15, 0.34);
    [-0.09, -0.035, 0.035, 0.09].forEach((rx, idx) => {
      const t = new THREE.Mesh(geos.tuftGeo, chestFurMat);
      t.position.set(rx, -0.03 - Math.abs(rx) * 0.3, 0.04 - Math.abs(rx) * 0.14);
      t.rotation.x = Math.PI - 0.24;
      t.rotation.z = rx * 1.4;
      t.scale.set(0.78, 0.82 + (idx === 1 || idx === 2 ? 0.18 : 0), 0.7);
      chestRuff.add(t);
    });
    torsoAnchor.add(chestRuff);

    // Outfit-Specific Front Tailoring
    if (outfitId === "leather") {
      const darkTee = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.09, 0.44, 10), lapelMat);
      darkTee.scale.set(1.05, 1.0, 0.44);
      darkTee.position.set(0, 0.96, 0.37);
      torsoAnchor.add(darkTee);
      [-1, 1].forEach((side) => {
        const bLapel = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.48, 0.065), suitMat);
        bLapel.position.set(side * 0.20, 0.98, 0.40);
        bLapel.rotation.z = -side * 0.36;
        bLapel.rotation.y = side * 0.28;
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), silverMat);
        stud.position.set(side * 0.25, 1.10, 0.44);
        torsoAnchor.add(bLapel, stud);
      });
      const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.72, 0.036), silverMat);
      zipper.position.set(0.08, 0.62, 0.45);
      zipper.rotation.z = -0.14;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.47, 0.095, 28), lapelMat);
      belt.scale.set(1.12, 1.0, 0.76);
      belt.position.set(0, 0.24, 0);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.055), silverMat);
      buckle.position.set(0, 0.24, 0.37);
      torsoAnchor.add(zipper, belt, buckle);
    } else if (outfitId === "varsity") {
      const vCollar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.048, 10, 26), goldMat);
      vCollar.rotation.x = Math.PI / 2;
      vCollar.position.set(0, 1.24, 0.04);
      const vHem = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.46, 0.095, 28), goldMat);
      vHem.scale.set(1.12, 1.0, 0.76);
      vHem.position.set(0, 0.12, 0);
      const vPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.88, 0.05), shirtMat);
      vPlacket.position.set(0, 0.66, 0.42);
      const vPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.036, 6), goldMat);
      vPatch.rotation.x = Math.PI / 2;
      vPatch.position.set(0.26, 0.92, 0.40);
      torsoAnchor.add(vCollar, vHem, vPlacket, vPatch);
    } else if (outfitId === "coat") {
      const shirtV = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.05, 0.46, 8), shirtMat);
      shirtV.scale.set(1.05, 1.0, 0.40);
      shirtV.position.set(0, 0.96, 0.38);
      const highCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 24, 1, true, Math.PI * 0.18, Math.PI * 1.64), suitMat);
      highCollar.position.set(0, 1.26, -0.02);
      torsoAnchor.add(shirtV, highCollar);
      [-1, 1].forEach((side) => {
        const stormLapel = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.54, 0.068), suitMat);
        stormLapel.position.set(side * 0.20, 0.96, 0.41);
        stormLapel.rotation.z = -side * 0.30;
        stormLapel.rotation.y = side * 0.26;
        torsoAnchor.add(stormLapel);
        [0.48, 0.68].forEach((by) => {
          const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), goldMat);
          btn.position.set(side * 0.13, by, 0.44);
          torsoAnchor.add(btn);
        });
      });
      const trenchBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.48, 0.095, 28), lapelMat);
      trenchBelt.scale.set(1.12, 1.0, 0.78);
      trenchBelt.position.set(0, 0.36, 0);
      const trenchBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.06), goldMat);
      trenchBuckle.position.set(0, 0.36, 0.38);
      torsoAnchor.add(trenchBelt, trenchBuckle);
    } else {
      // Sleek Liar's Bar Noir Pinstripe Waistcoat & Thin Folded Vintage Shirt Collar!
      const shirtV = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.04, 0.48, 8), shirtMat);
      shirtV.scale.set(1.08, 1.0, 0.38);
      shirtV.position.set(0, 0.97, 0.37);
      torsoAnchor.add(shirtV);

      [-1, 1].forEach((side) => {
        // Thin tailored dress-shirt collar wing (sits snugly against neck, never chunky!)
        const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.024), shirtMat);
        collarWing.position.set(side * 0.145, 1.21, 0.33);
        collarWing.rotation.z = -side * 0.48;
        collarWing.rotation.y = side * 0.42;
        collarWing.rotation.x = 0.22;
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.46, 0.045), lapelMat);
        lapel.position.set(side * 0.185, 0.95, 0.40);
        lapel.rotation.z = -side * 0.30;
        lapel.rotation.y = side * 0.30;
        torsoAnchor.add(collarWing, lapel);
      });

      [0.44, 0.60, 0.74].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), goldMat);
        btn.position.set(0, by, 0.43);
        torsoAnchor.add(btn);
      });
      const pocketSq = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.092, 3), outfitId === "bowtie" ? crimsonMat : accentMat);
      pocketSq.position.set(0.32, 0.95, 0.38);
      pocketSq.rotation.z = -0.22;
      torsoAnchor.add(pocketSq);
    }

    // Neckwear / Outfit Overlays
    if (accList.has("bowtie")) {
      const tieCenter = new THREE.Mesh(new THREE.SphereGeometry(0.070, 12, 10), crimsonMat);
      tieCenter.position.set(0, 1.19, 0.43);
      const tieL = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.21, 6), crimsonMat);
      tieL.rotation.z = -Math.PI / 2;
      tieL.position.set(-0.12, 1.19, 0.43);
      const tieR = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.21, 6), crimsonMat);
      tieR.rotation.z = Math.PI / 2;
      tieR.position.set(0.12, 1.19, 0.43);
      torsoAnchor.add(tieCenter, tieL, tieR);
    }
    if (accList.has("tie")) {
      const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.09, 0.055), crimsonMat);
      tieKnot.position.set(0, 1.17, 0.43);
      const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.50, 0.038), crimsonMat);
      tieBlade.position.set(0, 0.89, 0.45);
      const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.076, 0.105, 4), crimsonMat);
      tieTip.rotation.z = Math.PI;
      tieTip.rotation.y = Math.PI / 4;
      tieTip.scale.set(1, 1, 0.35);
      tieTip.position.set(0, 0.59, 0.45);
      const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.020, 0.048), goldMat);
      tieBar.position.set(0, 0.90, 0.46);
      torsoAnchor.add(tieKnot, tieBlade, tieTip, tieBar);
    }
    if (accList.has("scarf")) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.10, 14, 28), burgundyMat);
      wrap.rotation.x = Math.PI / 2 + 0.14;
      wrap.position.set(0, 1.24, 0.05);
      const bib = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.40, 6), burgundyMat);
      bib.rotation.z = Math.PI;
      bib.scale.set(1.0, 1.0, 0.34);
      bib.position.set(0, 0.99, 0.41);
      const tailEnd = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.068), burgundyMat);
      tailEnd.position.set(0.23, 0.95, 0.40);
      tailEnd.rotation.z = -0.18;
      const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.038, 0.072), goldMat);
      goldStripe.position.set(0.26, 0.79, 0.405);
      goldStripe.rotation.z = -0.18;
      torsoAnchor.add(wrap, bib, tailEnd, goldStripe);
    }
    if (accList.has("cape")) {
      const capeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.86, 1.28, 26, 1, true, Math.PI * 0.60, Math.PI * 0.80),
        new THREE.MeshStandardMaterial({ color: 0x8f1222, roughness: 0.74, side: THREE.DoubleSide })
      );
      capeMesh.position.set(0, 0.60, -0.14);
      const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 12, 26), shirtMat);
      furCollar.rotation.x = Math.PI / 2;
      furCollar.position.set(0, 1.23, 0.0);
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.038, 16), goldMat);
      clasp.rotation.x = Math.PI / 2;
      clasp.position.set(0, 1.20, 0.43);
      torsoAnchor.add(capeMesh, furCollar, clasp);
    }

    // Furry neck merging seamlessly into skull
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.28, 0.28, 18), furMat);
    neck.position.set(0, 1.28, -0.01);
    torsoAnchor.add(neck);

    // ================================================================
    // SCULPTED ORGANIC CURVED ARMS (Blended Shoulders, ZERO Detached Balls!)
    // ================================================================
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.52, 1.07, 0.03);
    const leftSleeve = new THREE.Mesh(mode === "studio" ? geos.sleeveStudioL : geos.sleeveTableL, sleeveMat);
    leftSleeve.castShadow = true;
    const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.118, 0.075, 14), shirtMat);
    const leftPaw = buildFelineHand(THREE, pawFurMat, padMat, -1);

    if (mode === "studio") {
      leftCuff.position.set(-0.10, -0.53, 0.115);
      leftCuff.rotation.x = 0.22;
      leftPaw.position.set(-0.10, -0.61, 0.15);
      leftPaw.rotation.x = 0.65;
    } else {
      leftCuff.position.set(-0.13, -0.45, 0.30);
      leftCuff.rotation.x = 0.56;
      leftPaw.position.set(-0.13, -0.51, 0.39);
    }
    leftArmGroup.add(leftSleeve, leftCuff, leftPaw);

    // Prominent 3D Gold Wristwatch on left wrist
    if (accList.has("watch")) {
      const wGroup = new THREE.Group();
      if (mode === "studio") {
        wGroup.position.set(-0.10, -0.56, 0.125);
        wGroup.rotation.x = 0.22;
      } else {
        wGroup.position.set(-0.13, -0.47, 0.33);
        wGroup.rotation.x = 0.56;
      }
      const wBand = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.024, 12, 26), goldMat);
      wBand.rotation.x = Math.PI / 2;
      const wBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 18), goldMat);
      wBezel.rotation.x = Math.PI / 2;
      wBezel.position.set(-0.02, 0.01, 0.135);
      const wDial = new THREE.Mesh(new THREE.CircleGeometry(0.062, 18), shirtMat);
      wDial.position.set(-0.02, 0.01, 0.157);
      const wHand1 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.038, 0.005), lapelMat);
      wHand1.position.set(-0.02, 0.022, 0.160);
      const wHand2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.005), lapelMat);
      wHand2.position.set(-0.006, 0.01, 0.160);
      wGroup.add(wBand, wBezel, wDial, wHand1, wHand2);
      leftArmGroup.add(wGroup);
    }
    // Medical Arm Bandage Wrap (visible when left arm was healed back via Medkit!)
    const bandageWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.72, metalness: 0.02 });
    const bandageTapeMat = new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.68, metalness: 0.02 });
    const medicalRedMat = new THREE.MeshStandardMaterial({ color: 0xc91e2e, roughness: 0.45 });
    const bloodDarkMat = new THREE.MeshStandardMaterial({
      color: 0x5c050c,
      emissive: 0x240205,
      emissiveIntensity: 0.35,
      roughness: 0.24,
      metalness: 0.08,
    });
    const bloodBrightMat = new THREE.MeshStandardMaterial({
      color: 0xa80b18,
      emissive: 0x3b0308,
      emissiveIntensity: 0.32,
      roughness: 0.16,
      metalness: 0.12,
    });

    const armBandageGroup = new THREE.Group();
    armBandageGroup.position.set(-0.09, -0.22, 0.14);
    armBandageGroup.rotation.x = 0.35;
    const armWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.22, 16), bandageWhiteMat);
    const armCross1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.024, 0.015), medicalRedMat);
    armCross1.position.set(0, 0, 0.144);
    const armCross2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.015), medicalRedMat);
    armCross2.position.set(0, 0, 0.144);
    armBandageGroup.add(armWrap, armCross1, armCross2);
    armBandageGroup.visible = false;
    leftArmGroup.add(armBandageGroup);
    torsoAnchor.add(leftArmGroup);

    // 2nd Wound: Missing Left Arm Bloody Shoulder Stump (replaces leftArmGroup when wounds >= 2!)
    const leftArmStumpGroup = new THREE.Group();
    leftArmStumpGroup.position.set(-0.52, 1.07, 0.03);
    const tornSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.18, 14), sleeveMat);
    tornSleeve.position.set(-0.02, -0.05, 0.02);
    tornSleeve.rotation.z = 0.34;
    const bloodyStump = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), bloodDarkMat);
    bloodyStump.scale.set(1.0, 0.72, 1.0);
    bloodyStump.position.set(-0.05, -0.14, 0.03);
    const bloodDrip1 = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), bloodBrightMat);
    bloodDrip1.rotation.x = Math.PI;
    bloodDrip1.position.set(-0.04, -0.22, 0.09);
    const bloodDrip2 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 8), bloodBrightMat);
    bloodDrip2.rotation.x = Math.PI;
    bloodDrip2.position.set(0.03, -0.20, 0.10);
    leftArmStumpGroup.add(tornSleeve, bloodyStump, bloodDrip1, bloodDrip2);
    leftArmStumpGroup.visible = false;
    torsoAnchor.add(leftArmStumpGroup);

    // Right arm
    let rightArmGroup = null;
    let studioWeaponSocket = null;
    if (mode === "studio") {
      rightArmGroup = new THREE.Group();
      rightArmGroup.position.set(0.52, 1.07, 0.03);
      const rSleeve = new THREE.Mesh(geos.sleeveStudioR, sleeveMat);
      rSleeve.castShadow = true;
      const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.118, 0.075, 14), shirtMat);
      rCuff.position.set(0.10, -0.53, 0.115);
      rCuff.rotation.x = 0.22;
      const rPaw = buildFelineHand(THREE, pawFurMat, padMat, 1);
      rPaw.position.set(0.10, -0.61, 0.15);
      rPaw.rotation.x = 0.65;

      studioWeaponSocket = new THREE.Group();
      studioWeaponSocket.position.set(0.10, -0.59, 0.19);
      studioWeaponSocket.rotation.x = Math.PI / 2;
      if (weaponId && weaponId !== "weapon-none") {
        const pMesh = buildPistol3D(THREE, weaponId, walnutTex);
        pMesh.scale.setScalar(0.76);
        studioWeaponSocket.add(pMesh);
      }

      rightArmGroup.add(rSleeve, rCuff, rPaw, studioWeaponSocket);
      torsoAnchor.add(rightArmGroup);
    } else {
      const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), sleeveMat);
      rightShoulder.scale.set(1.0, 1.05, 0.92);
      rightShoulder.position.set(0.54, 1.05, 0.04);
      torsoAnchor.add(rightShoulder);
    }

    // Organic Swishing Feline Tail
    const tailMat = prof.pattern === "siamese" ? earOuterMat : furMat;
    let tailPivot = new THREE.Group();
    if (mode === "studio") {
      tailPivot.position.set(0, 0.22, -0.36);
      const studioTailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 0.08, -0.34),
        new THREE.Vector3(0.24, 0.44, -0.50),
        new THREE.Vector3(0.18, 0.86, -0.42),
        new THREE.Vector3(0.08, 1.06, -0.30),
      ]);
      const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(studioTailCurve, 24, 0.068, 12, false), tailMat);
      tailMesh.castShadow = true;
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), pawFurMat);
      tailTip.position.set(0.08, 1.06, -0.30);
      tailPivot.add(tailMesh, tailTip);
      torsoAnchor.add(tailPivot);
    } else {
      const tailBaseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.42, 0.14, -0.22),
        new THREE.Vector3(0.70, 0.14, -0.18),
        new THREE.Vector3(0.98, 0.15, -0.14),
      ]);
      const tailBaseMesh = new THREE.Mesh(new THREE.TubeGeometry(tailBaseCurve, 12, 0.072, 10, false), tailMat);
      const tailJoint = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), tailMat);
      tailJoint.position.set(0.98, 0.15, -0.14);
      torsoAnchor.add(tailBaseMesh, tailJoint);

      tailPivot.position.set(0.98, 0.15, -0.14);
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.00, 0.00, 0.00),
        new THREE.Vector3(0.18, 0.15, 0.02),
        new THREE.Vector3(0.28, 0.54, 0.06),
        new THREE.Vector3(0.20, 0.94, 0.14),
        new THREE.Vector3(0.08, 1.14, 0.22),
      ]);
      const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 24, 0.072, 12, false), tailMat);
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), pawFurMat);
      tailTip.position.set(0.08, 1.14, 0.22);
      tailPivot.add(tailMesh, tailTip);
      torsoAnchor.add(tailPivot);
    }

    // Knockout Dizzy Stars (table mode only)
    let dizzyStars = null;
    if (mode === "table") {
      dizzyStars = new THREE.Group();
      dizzyStars.position.set(0, 2.65, 0.08);
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
        star.scale.set(1, 0.45, 1);
        star.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
        dizzyStars.add(star);
      }
      dizzyStars.visible = false;
      torsoAnchor.add(dizzyStars);
    }

    // ================================================================
    // ORGANIC SCULPTED LIAR'S BAR FELINE HEAD
    // ================================================================
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.76, 0.03);
    torsoAnchor.add(headGroup);

    const skullMesh = new THREE.Mesh(geos.headGeo, headMat);
    skullMesh.castShadow = true;
    skullMesh.receiveShadow = true;
    headGroup.add(skullMesh);

    // Multi-layered Organic Cheek Fur Ruffs flanking the jawline
    [-1, 1].forEach((side) => {
      [
        { x: 0.58, y: -0.06, z: 0.04, rz: -1.35, ry: 0.28, s: 1.05 },
        { x: 0.62, y: -0.18, z: 0.08, rz: -1.62, ry: 0.20, s: 1.18 },
        { x: 0.53, y: -0.29, z: 0.14, rz: -1.92, ry: 0.14, s: 0.96 },
      ].forEach((tf) => {
        const tuft = new THREE.Mesh(geos.tuftGeo, furMat);
        tuft.position.set(side * tf.x, tf.y, tf.z);
        tuft.rotation.z = side * tf.rz;
        tuft.rotation.y = side * tf.ry;
        tuft.scale.setScalar(tf.s);
        headGroup.add(tuft);
      });
    });

    // Prominent Sculpted 3D Heart-Triangle Feline Leather Nose + Dark Nostril Slits
    const noseMat = new THREE.MeshPhysicalMaterial({
      color: prof.nose || 0xa85258,
      roughness: 0.34,
      clearcoat: 0.42,
      clearcoatRoughness: 0.32,
    });
    const nose = new THREE.Mesh(geos.noseGeo, noseMat);
    nose.position.set(0, -0.105, 0.695);
    nose.rotation.x = 0.16;
    headGroup.add(nose);

    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x1a0c0e });
    [-0.038, 0.038].forEach((nx) => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), nostrilMat);
      nostril.scale.set(1.25, 0.65, 0.6);
      nostril.position.set(nx, -0.118, 0.722);
      headGroup.add(nostril);
    });

    // Subtle feline upper canine fang peek
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.050, 8), new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.25 }));
    fang.rotation.x = Math.PI;
    fang.position.set(-0.072, -0.242, 0.638);
    headGroup.add(fang);

    // Fine Tapered Whiskers
    const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xf5f2eb, roughness: 0.45, transparent: true, opacity: 0.84 });
    [-1, 1].forEach((side) => {
      [-0.042, 0, 0.042].forEach((wy, idx) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.009, 0.50, 6), whiskerMat);
        wMesh.rotation.z = Math.PI / 2 - side * (idx - 1) * 0.16;
        wMesh.rotation.y = -side * 0.26;
        wMesh.position.set(side * 0.40, -0.18 + wy, 0.58);
        headGroup.add(wMesh);
      });
    });

    // SCULPTED HOLLOW CONCAVE FELINE EARS
    const earPivots = {};
    [-1, 1].forEach((side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.34, 0.36, 0.02);
      earPivot.rotation.z = -side * 0.30;
      earPivot.rotation.x = 0.08;
      earPivot.rotation.y = side * 0.24;

      const earOuter = new THREE.Mesh(geos.earGeo, earOuterMat);
      earOuter.scale.x = side;
      earOuter.castShadow = true;

      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 12), innerEarMat);
      earInner.scale.set(1.0, 1.0, 0.24);
      earInner.position.set(0, 0.20, 0.042);

      const earFur = new THREE.Mesh(geos.tuftGeo, chestFurMat);
      earFur.position.set(-side * 0.08, 0.13, 0.075);
      earFur.rotation.z = -side * 1.15;
      earFur.scale.setScalar(0.55);

      earPivot.add(earOuter, earInner, earFur);
      headGroup.add(earPivot);
      earPivots[side < 0 ? "left" : "right"] = earPivot;
    });

    // SHREWD HALF-LIDDED LIAR'S BAR FELINE EYES
    const darkLidMat = new THREE.MeshStandardMaterial({ color: 0x0c0a0e, roughness: 0.44 });
    const upperLidFurMat = new THREE.MeshPhysicalMaterial({ color: prof.furDark, roughness: 0.88, sheen: 0.20, sheenColor: furSheenColor });
    let rightEyeGroup = null;

    [-1, 1].forEach((side) => {
      const irisTex = getIrisTexture(THREE, side < 0 ? prof.eyeL : prof.eyeR);
      const eyeMat = new THREE.MeshPhysicalMaterial({
        map: irisTex,
        emissive: new THREE.Color(side < 0 ? prof.eyeL : prof.eyeR),
        emissiveIntensity: 0.18,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      });

      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.21, 0.055, 0.472);
      eyeGroup.rotation.y = side * 0.26;

      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 18), eyeMat);
      eyeball.rotation.y = -Math.PI / 2;
      eyeball.scale.set(0.86, 0.94, 1.05);
      eyeGroup.add(eyeball);

      const eyeliner = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.014, 8, 24), darkLidMat);
      eyeliner.scale.set(1.08, 0.84, 0.7);
      eyeliner.position.z = 0.042;
      eyeGroup.add(eyeliner);

      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.130, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
        upperLidFurMat
      );
      upperLid.scale.set(1.06, 0.98, 0.96);
      upperLid.rotation.x = 0.34;
      upperLid.rotation.z = side * 0.24;
      eyeGroup.add(upperLid);

      const lowerLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.126, 18, 10, 0, Math.PI * 2, Math.PI * 0.74, Math.PI * 0.26),
        upperLidFurMat
      );
      lowerLid.scale.set(1.05, 0.96, 0.92);
      lowerLid.rotation.x = -0.18;
      eyeGroup.add(lowerLid);

      headGroup.add(eyeGroup);
      if (side > 0) rightEyeGroup = eyeGroup;
    });

    // 1st Wound: Bloody Shot Right Eye Socket + Crimson Blood Streaks (replaces rightEyeGroup at wounds >= 1!)
    const rightEyeWoundGroup = new THREE.Group();
    rightEyeWoundGroup.position.set(0.21, 0.055, 0.482);
    rightEyeWoundGroup.rotation.y = 0.26;
    const woundSocket = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), bloodDarkMat);
    woundSocket.scale.set(1.12, 0.92, 0.62);
    const woundRing = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.028, 8, 18), bloodBrightMat);
    woundRing.scale.set(1.08, 0.90, 0.7);
    woundRing.position.z = 0.032;
    const streak1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.19, 4, 8), bloodBrightMat);
    streak1.position.set(0.015, -0.16, 0.045);
    streak1.rotation.z = -0.06;
    const streak2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.13, 4, 8), bloodBrightMat);
    streak2.position.set(-0.055, -0.13, 0.048);
    streak2.rotation.z = 0.10;
    const streak3 = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.11, 4, 8), bloodDarkMat);
    streak3.position.set(0.075, -0.11, 0.038);
    streak3.rotation.z = -0.14;
    rightEyeWoundGroup.add(woundSocket, woundRing, streak1, streak2, streak3);
    rightEyeWoundGroup.visible = false;
    headGroup.add(rightEyeWoundGroup);

    // Medkit Healed Eye Bandage ("Yara Bandı" — visible when right eye wound was cured by İlk Yardım!)
    const eyeBandageGroup = new THREE.Group();
    eyeBandageGroup.position.set(0.215, 0.058, 0.525);
    eyeBandageGroup.rotation.y = 0.26;
    const gauzePad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.032), bandageWhiteMat);
    gauzePad.rotation.z = -0.12;
    const tape1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.022), bandageTapeMat);
    tape1.rotation.z = 0.42;
    tape1.position.z = 0.012;
    const tape2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.022), bandageTapeMat);
    tape2.rotation.z = -0.58;
    tape2.position.z = 0.014;
    const redDot1 = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.018, 0.012), medicalRedMat);
    redDot1.position.z = 0.025;
    const redDot2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.062, 0.012), medicalRedMat);
    redDot2.position.z = 0.025;
    eyeBandageGroup.add(gauzePad, tape1, tape2, redDot1, redDot2);
    eyeBandageGroup.visible = false;
    headGroup.add(eyeBandageGroup);

    // Fold ears cleanly beneath brimmed hats
    const hasBrimHat = ["fedora", "beanie", "beret", "cowboy", "captain", "tophat"].some((h) => accList.has(h));
    if (hasBrimHat && earPivots.left && earPivots.right) {
      earPivots.left.position.set(-0.46, 0.21, 0.02);
      earPivots.right.position.set(0.46, 0.21, 0.02);
      earPivots.left.rotation.z = 1.12;
      earPivots.right.rotation.z = -1.12;
      earPivots.left.scale.set(0.86, 0.72, 0.86);
      earPivots.right.scale.set(0.86, 0.72, 0.86);
    }

    // --- HATS (8) ---
    if (accList.has("fedora")) {
      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 0.37, -0.01);
      hatGroup.rotation.x = 0.06;
      hatGroup.rotation.z = 0.06;
      const brim = new THREE.Mesh(geos.fedoraBrimGeo, feltHatMat);
      brim.castShadow = true;
      const crownHat = new THREE.Mesh(geos.fedoraCrownGeo, feltHatMat);
      crownHat.castShadow = true;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.495, 0.525, 0.095, 28), lapelMat);
      ribbon.scale.set(1.0, 1.0, 1.10);
      ribbon.position.y = 0.06;
      const ribbonPin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), goldMat);
      ribbonPin.position.set(0.48, 0.07, 0.16);
      ribbonPin.rotation.y = 1.25;
      hatGroup.add(brim, crownHat, ribbon, ribbonPin);
      headGroup.add(hatGroup);
    }
    if (accList.has("cowboy")) {
      const cw = new THREE.Group();
      cw.position.set(0, 0.39, -0.01);
      cw.rotation.x = -0.03;
      const cwBrim = new THREE.Mesh(geos.cowboyBrimGeo, brownLeatherMat);
      const cwCrown = new THREE.Mesh(geos.fedoraCrownGeo, brownLeatherMat);
      cwCrown.scale.set(0.95, 1.08, 0.96);
      const cwBand = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.495, 0.09, 26), lapelMat);
      cwBand.scale.set(1.0, 1.0, 1.06);
      cwBand.position.y = 0.06;
      cw.add(cwBrim, cwCrown, cwBand);
      headGroup.add(cw);
    }
    if (accList.has("beanie")) {
      const bn = new THREE.Group();
      bn.position.set(0, 0.31, -0.02);
      bn.add(new THREE.Mesh(new THREE.SphereGeometry(0.51, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), terracottaMat));
      const bCuff = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.088, 12, 30), terracottaMat);
      bCuff.rotation.x = Math.PI / 2;
      const bPom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), shirtMat);
      bPom.position.y = 0.55;
      bn.add(bCuff, bPom);
      headGroup.add(bn);
    }
    if (accList.has("beret")) {
      const br = new THREE.Group();
      br.position.set(0.08, 0.43, -0.01);
      br.rotation.z = -0.20;
      const disc = new THREE.Mesh(geos.beretGeo, burgundyMat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.11, 8), burgundyMat);
      stem.position.y = 0.18;
      br.add(disc, stem);
      headGroup.add(br);
    }
    if (accList.has("captain")) {
      const cp = new THREE.Group();
      cp.position.set(0, 0.40, 0.02);
      const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.30, 28), shirtMat);
      cTop.position.y = 0.18;
      const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.11, 28), navyMat);
      cBand.position.y = 0.05;
      const cVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.045, 24, 1, false, -Math.PI * 0.42, Math.PI * 0.84), lapelMat);
      cVisor.position.set(0, 0.01, 0.24);
      const cBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.036, 16), goldMat);
      cBadge.rotation.x = Math.PI / 2;
      cBadge.position.set(0, 0.20, 0.51);
      cp.add(cTop, cBand, cVisor, cBadge);
      headGroup.add(cp);
    }
    if (accList.has("headphones")) {
      const hp = new THREE.Group();
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.048, 12, 32, Math.PI), feltHatMat);
      arc.position.set(0, 0.08, 0);
      hp.add(arc);
      [-1, 1].forEach((side) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.11, 20), feltHatMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.61, 0.08, 0);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 20), goldMat);
        trim.rotation.y = Math.PI / 2;
        trim.position.set(side * 0.665, 0.08, 0);
        hp.add(cup, trim);
      });
      headGroup.add(hp);
    }
    if (accList.has("tophat")) {
      const th = new THREE.Group();
      th.position.set(0, 0.40, -0.02);
      th.rotation.z = -0.05;
      const brim = new THREE.Mesh(geos.fedoraBrimGeo, feltHatMat);
      brim.scale.set(0.88, 1.0, 0.88);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.39, 0.66, 26), feltHatMat);
      cyl.position.y = 0.35;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.405, 0.12, 26), crimsonMat);
      band.position.y = 0.09;
      th.add(brim, cyl, band);
      headGroup.add(th);
    }
    if (accList.has("crown")) {
      const cr = new THREE.Group();
      cr.position.set(0, 0.43, 0.01);
      cr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.27, 0.20, 22), goldMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.20, 6), goldMat);
        sp.position.set(Math.sin(a) * 0.26, 0.18, Math.cos(a) * 0.26);
        cr.add(sp);
      }
      headGroup.add(cr);
    }

    // --- EYE, MOUTH & EAR ACCESSORIES ---
    if (accList.has("shades") || accList.has("sunglasses")) {
      const lensMat = new THREE.MeshStandardMaterial({ color: 0x0b1019, metalness: 0.92, roughness: 0.08 });
      const shadesGroup = new THREE.Group();
      shadesGroup.position.set(0, 0.06, 0.59);
      [-1, 1].forEach((side) => {
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), lensMat);
        lens.scale.set(1.24, 0.82, 0.26);
        lens.position.set(side * 0.21, 0, -0.01);
        lens.rotation.y = side * 0.22;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.015, 8, 24), goldMat);
        rim.scale.set(1.24, 0.82, 0.7);
        rim.position.set(side * 0.21, 0, -0.01);
        rim.rotation.y = side * 0.22;
        const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.50, 8), goldMat);
        temple.rotation.x = Math.PI / 2;
        temple.position.set(side * 0.41, 0.02, -0.24);
        shadesGroup.add(lens, rim, temple);
      });
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.16, 8), goldMat);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, 0.04, 0.03);
      shadesGroup.add(bridge);
      headGroup.add(shadesGroup);
    }
    if (accList.has("roundglasses")) {
      const rg = new THREE.Group();
      rg.position.set(0, 0.06, 0.60);
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xcceeff, transparent: true, opacity: 0.24, roughness: 0.1, metalness: 0.4, side: THREE.DoubleSide });
      [-1, 1].forEach((side) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.017, 10, 24), goldMat);
        ring.position.set(side * 0.21, 0, -0.01);
        ring.rotation.y = side * 0.22;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.132, 18), glassMat);
        lens.position.set(side * 0.21, 0, -0.01);
        lens.rotation.y = side * 0.22;
        rg.add(ring, lens);
      });
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8), goldMat);
      br.rotation.z = Math.PI / 2;
      rg.add(br);
      headGroup.add(rg);
    }
    if (accList.has("monocle")) {
      const mono = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.020, 10, 24), goldMat);
      mono.position.set(0.215, 0.06, 0.60);
      mono.rotation.y = 0.22;
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.138, 20),
        new THREE.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.26, metalness: 0.6, roughness: 0.08, side: THREE.DoubleSide })
      );
      lens.position.set(0.215, 0.06, 0.60);
      lens.rotation.y = 0.22;
      const chainLine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.46, 8), goldMat);
      chainLine.position.set(0.35, -0.16, 0.52);
      chainLine.rotation.z = 0.18;
      headGroup.add(mono, lens, chainLine);
    }
    if (accList.has("eyepatch")) {
      const ep = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), lapelMat);
      pad.position.set(-0.215, 0.06, 0.56);
      pad.scale.set(1.06, 0.88, 0.42);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.022, 10, 36), lapelMat);
      strap.rotation.x = Math.PI / 2 - 0.18;
      strap.rotation.y = 0.24;
      strap.position.set(0, 0.10, 0.02);
      ep.add(pad, strap);
      headGroup.add(ep);
    }
    if (accList.has("pipe")) {
      const pipeG = new THREE.Group();
      pipeG.position.set(0.12, -0.23, 0.63);
      pipeG.rotation.y = 0.36;
      pipeG.rotation.z = -0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.38, 10), lapelMat);
      stem.rotation.x = Math.PI / 2;
      stem.position.z = 0.17;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.062, 0.16, 16), woodPipeMat);
      bowl.position.set(0, 0.04, 0.36);
      const ember = new THREE.Mesh(new THREE.CircleGeometry(0.058, 14), new THREE.MeshBasicMaterial({ color: 0xff6b24 }));
      ember.rotation.x = -Math.PI / 2;
      ember.position.set(0, 0.122, 0.36);
      const smokeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.14, 0.36),
        new THREE.Vector3(0.04, 0.30, 0.34),
        new THREE.Vector3(-0.03, 0.48, 0.32),
        new THREE.Vector3(0.05, 0.66, 0.28),
      ]);
      const smokeWisp = new THREE.Mesh(
        new THREE.TubeGeometry(smokeCurve, 16, 0.018, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xdce6f0, transparent: true, opacity: 0.28, depthWrite: false })
      );
      pipeG.add(stem, bowl, ember, smokeWisp);
      headGroup.add(pipeG);
    }
    if (accList.has("rose")) {
      const roseG = new THREE.Group();
      roseG.position.set(-0.11, -0.23, 0.63);
      roseG.rotation.y = -0.38;
      const rStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x2a7a3e }));
      rStem.rotation.x = Math.PI / 2;
      rStem.position.z = 0.19;
      const rBud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.078, 1), crimsonMat);
      rBud.position.set(0, 0.015, 0.40);
      roseG.add(rStem, rBud);
      headGroup.add(roseG);
    }
    if (accList.has("mustache")) {
      const stacheMat = new THREE.MeshStandardMaterial({ color: 0x6b2c06, roughness: 0.78 });
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.22, 6, 10), stacheMat);
        wing.rotation.z = Math.PI / 2 - side * 0.25;
        wing.position.set(side * 0.17, -0.21, 0.64);
        headGroup.add(wing);
      });
    }
    if (accList.has("earring") && earPivots.left) {
      const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.017, 10, 22), goldMat);
      earRing.position.set(-0.18, 0.16, 0.02);
      earRing.rotation.y = Math.PI / 2;
      earPivots.left.add(earRing);
    }

    // --- BODY & BACK ACCESSORIES ---
    if (accList.has("chain") || accList.has("pearls")) {
      const isChain = accList.has("chain");
      const beadMat = isChain
        ? goldMat
        : new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.16, metalness: 0.22 });
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.24;
        const link = isChain
          ? new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.018, 8, 14), beadMat)
          : new THREE.Mesh(new THREE.SphereGeometry(0.050, 12, 10), beadMat);
        link.position.set(Math.sin(a) * 0.34, 1.24 - Math.abs(i) * 0.032, Math.cos(a) * 0.42);
        if (isChain) link.rotation.y = a + (i % 2 ? 0.5 : -0.5);
        torsoAnchor.add(link);
      }
      if (isChain) {
        const med = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.036, 20), goldMat);
        med.rotation.x = Math.PI / 2;
        med.position.set(0, 1.04, 0.46);
        torsoAnchor.add(med);
      }
    }
    if (accList.has("backpack")) {
      const bp = new THREE.Group();
      const bpMain = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.60, 0.26), brownLeatherMat);
      bpMain.position.set(0, 0.80, -0.45);
      bpMain.castShadow = true;
      const bpPocket = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.24, 0.10), new THREE.MeshStandardMaterial({ color: 0x4d2a16, roughness: 0.64 }));
      bpPocket.position.set(0, 0.68, -0.59);
      const bpBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.05), goldMat);
      bpBuckle.position.set(0, 0.82, -0.59);
      bp.add(bpMain, bpPocket, bpBuckle);
      [-0.25, 0.25].forEach((sx) => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.034, 8, 20), brownLeatherMat);
        strap.rotation.y = Math.PI / 2;
        strap.scale.set(1.1, 1.55, 1);
        strap.position.set(sx, 0.88, -0.14);
        bp.add(strap);
      });
      torsoAnchor.add(bp);
    }

    if (mode === "studio") {
      return {
        root,
        bodyGroup,
        torsoAnchor,
        headGroup,
        leftArmGroup,
        rightArmGroup,
        studioWeaponSocket,
        tailPivot,
        earPivots,
      };
    }

    // --- TABLE MODE EXTRAS ---
    const crown = new THREE.Group();
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.20, 18), goldMat);
    crown.add(crownBand);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), goldMat);
      spire.position.set(Math.cos(a) * 0.31, 0.16, Math.sin(a) * 0.31);
      crown.add(spire);
    }
    crown.position.set(0, 2.92, 0);
    crown.visible = false;
    torsoAnchor.add(crown);

    const gunPivot = new THREE.Group();
    gunPivot.position.set(0, 1.05, 0);
    const gunModel = new THREE.Group();
    gunModel.position.set(0.56, 0, 0.45);

    const pistolMesh = buildPistol3D(THREE, weaponId, walnutTex);
    gunModel.add(pistolMesh);

    const miniPaw = new THREE.Group();
    const miniPalm = buildFelineHand(THREE, pawFurMat, padMat, 1);
    miniPalm.position.set(-0.02, -0.11, -0.09);
    const miniCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.10, 14), shirtMat);
    miniCuff.rotation.x = Math.PI / 2;
    miniCuff.position.set(-0.02, -0.11, -0.22);
    const miniSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.132, 0.36, 14), sleeveMat);
    miniSleeve.rotation.x = Math.PI / 2;
    miniSleeve.position.set(-0.02, -0.11, -0.43);
    miniPaw.add(miniPalm, miniCuff, miniSleeve);

    gunModel.add(miniPaw);
    gunPivot.add(gunModel);
    root.add(gunPivot);

    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 3.0, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 1.3;
    root.add(hitbox);

    return {
      root,
      chairGroup,
      bodyGroup,
      leftArmGroup,
      leftArmStumpGroup,
      armBandageGroup,
      headGroup,
      rightEyeGroup,
      rightEyeWoundGroup,
      eyeBandageGroup,
      tailPivot,
      dizzyStars,
      gunPivot,
      gunModel,
      miniPaw,
      hitRing,
      crown,
      hitbox,
    };
  }

  window.PatiCat3D = {
    COAT_BY_FUR,
    COAT_BY_AVATAR,
    resolveProfile,
    getFurTextures,
    getPinstripeTexture,
    getWalnutTexture,
    getSuitMaterials,
    buildPistol3D,
    createMafiaCat,
  };
})();
