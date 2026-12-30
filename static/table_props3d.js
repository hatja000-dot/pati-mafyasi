/**
 * BATU BOARD — 3D Tabletop Cards (Role Card, BANG!/CLICK Stacks) & Personal Loot Stash Builder
 * Creates ornate physical 3D cards & non-overlapping personal loot stacks on the emerald felt.
 */
(function () {
  const _roleTexCache = new Map();
  let _cardBackTex = null;
  let _hiddenPawBackTex = null;
  let _cardEdgeTex = null;
  let _godfatherPlaqueTex = null;

  function getCardEdgeTexture(THREE) {
    if (_cardEdgeTex) return _cardEdgeTex;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 32;
    const ctx = c.getContext("2d");
    // Crisp dark hairline top & bottom + bright ivory card core so every stacked card layer separates cleanly!
    ctx.fillStyle = "#1a1714";
    ctx.fillRect(0, 0, 64, 32);
    ctx.fillStyle = "#f2ead8";
    ctx.fillRect(0, 5, 64, 22);
    ctx.fillStyle = "#d8cbb0";
    ctx.fillRect(0, 14, 64, 4);
    _cardEdgeTex = setSRGB(THREE, new THREE.CanvasTexture(c));
    return _cardEdgeTex;
  }

  const _tr = (k, fb) => (window.BatuI18n ? window.BatuI18n.t(k, fb) : fb);
  const _lang = () => (window.BatuI18n ? window.BatuI18n.getLang() : "en");

  function clearCaches() {
    _cardBackTex = null;
    _godfatherPlaqueTex = null;
    _roleTexCache.clear();
    _bulletTexCache.clear();
  }

  function getGodfatherPlaqueTexture(THREE) {
    if (_godfatherPlaqueTex) return _godfatherPlaqueTex;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 256, 96);
    g.addColorStop(0, "#1c1409");
    g.addColorStop(0.5, "#2b1e0c");
    g.addColorStop(1, "#160f06");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#f5cb62";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = "#ffe596";
    ctx.font = "900 40px 'Barlow Condensed', Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(_tr("card_boss_title", "BOSS CAT"), 128, 38);
    ctx.fillStyle = "#d8a846";
    ctx.font = "800 20px 'Outfit', sans-serif";
    ctx.fillText(_tr("card_boss_sub", "★ MAJOR ★"), 128, 72);
    _godfatherPlaqueTex = setSRGB(THREE, new THREE.CanvasTexture(c));
    _godfatherPlaqueTex.anisotropy = 4;
    return _godfatherPlaqueTex;
  }
  const _bulletTexCache = new Map();

  function setSRGB(THREE, tex) {
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function getCardBackTexture(THREE) {
    if (_cardBackTex) return _cardBackTex;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 720;
    const ctx = c.getContext("2d");

    // Deep luxury noir card stock
    const g = ctx.createLinearGradient(0, 0, 512, 720);
    g.addColorStop(0, "#191c28");
    g.addColorStop(0.5, "#11131d");
    g.addColorStop(1, "#0b0d14");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 720);

    // Subtle diamond lattice watermark
    ctx.strokeStyle = "rgba(235, 192, 82, 0.14)";
    ctx.lineWidth = 2;
    for (let d = -512; d < 1200; d += 36) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 512, 720);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(d + 512, 0);
      ctx.lineTo(d, 720);
      ctx.stroke();
    }

    // Ornate double gold casino frame
    ctx.strokeStyle = "#e8bc52";
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 464, 672);
    ctx.strokeStyle = "rgba(255, 228, 148, 0.65)";
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, 432, 640);

    // Center gold crest medallion
    ctx.fillStyle = "#161a26";
    ctx.beginPath();
    ctx.ellipse(256, 360, 128, 152, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2ca63";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Stylized paw emblem
    ctx.fillStyle = "#f2ca63";
    ctx.beginPath();
    ctx.ellipse(256, 376, 40, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-40, 326, -0.35], [-14, 304, -0.1], [14, 304, 0.1], [40, 326, 0.35]].forEach(([dx, dy, rot]) => {
      ctx.save();
      ctx.translate(256 + dx, dy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Brand text
    ctx.fillStyle = "#ffe394";
    ctx.font = "900 42px 'Barlow Condensed', Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BATU BOARD", 256, 130);
    ctx.font = "700 24px 'Outfit', sans-serif";
    ctx.fillStyle = "rgba(255, 227, 148, 0.78)";
    ctx.fillText(_tr("card_back_sub", "PAW MAFIA"), 256, 616);

    _cardBackTex = setSRGB(THREE, new THREE.CanvasTexture(c));
    _cardBackTex.anisotropy = 4;
    // Compensate for BoxGeometry bottom (-Y) face UV flip so text reads right-side-up when card is flipped!
    _cardBackTex.center.set(0.5, 0.5);
    _cardBackTex.rotation = Math.PI;
    return _cardBackTex;
  }

  function getRoleCardFrontTexture(THREE, rawPower) {
    const power = window.BatuI18n ? window.BatuI18n.translatePower(rawPower) : rawPower;
    const key = `${_lang()}_${power ? `${power.id}_${power.name}` : "none"}`;
    if (_roleTexCache.has(key)) return _roleTexCache.get(key);

    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 720;
    const ctx = c.getContext("2d");

    // Rich dark emerald-obsidian velvet gradient
    const g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "#1c2233");
    g.addColorStop(0.55, "#111622");
    g.addColorStop(1, "#0a0d16");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 720);

    // Subtle warm radial spotlight behind emblem
    const rg = ctx.createRadialGradient(256, 260, 20, 256, 260, 220);
    rg.addColorStop(0, "rgba(246, 201, 69, 0.30)");
    rg.addColorStop(1, "rgba(246, 201, 69, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 720);

    // Ornate gold double frame
    ctx.strokeStyle = "#f2c657";
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 472, 680);
    ctx.strokeStyle = "rgba(255, 232, 162, 0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 440, 648);

    // Corner filigree diamonds
    [[44, 44], [468, 44], [44, 676], [468, 676]].forEach(([cx, cy]) => {
      ctx.fillStyle = "#f2c657";
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    // Top banner ribbon
    ctx.fillStyle = "rgba(242, 198, 87, 0.16)";
    ctx.fillRect(76, 56, 360, 44);
    ctx.strokeStyle = "rgba(242, 198, 87, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(76, 56, 360, 44);
    ctx.fillStyle = "#ffe6a0";
    ctx.font = "800 24px 'Outfit', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(_tr("card_role_banner", "SPECIAL ROLE"), 256, 78);

    // Central gold emblem circle
    ctx.fillStyle = "#161d2e";
    ctx.beginPath();
    ctx.arc(256, 245, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2c657";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Big power icon
    ctx.font = "96px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(power ? power.badge || "🐾" : "🐾", 256, 254);

    // Role Title
    const title = power ? String(power.name || "MAFIA").toUpperCase() : (_lang() === "tr" ? "KLASİK KEDİ" : "CLASSIC CAT");
    ctx.fillStyle = "#ffd96b";
    ctx.font = "900 48px 'Barlow Condensed', Impact, sans-serif";
    ctx.fillText(title, 256, 405);

    // Gold divider line
    ctx.strokeStyle = "rgba(242, 198, 87, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(96, 444);
    ctx.lineTo(416, 444);
    ctx.stroke();

    // Wrapped ability description (clean, zero footer clutter!)
    const desc = power
      ? power.description || ""
      : _lang() === "tr"
      ? "Özel güç kapalı — saf blöf ve cesaret!"
      : "Special powers off — pure bluff & nerve!";
    ctx.fillStyle = "#eef4ff";
    ctx.font = "600 28px 'Outfit', sans-serif";
    const lines = wrapLines(ctx, desc, 396);
    const startY = 492;
    lines.slice(0, 5).forEach((line, idx) => {
      ctx.fillText(line, 256, startY + idx * 40);
    });

    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.anisotropy = 4;
    _roleTexCache.set(key, tex);
    return tex;
  }

  /**
   * Face-down secret bullet card back with bold BLACK PAW emblem (for rivals' hidden BANG/CLICK stacks!)
   */
  function getHiddenBulletBackTexture(THREE) {
    if (_hiddenPawBackTex) return _hiddenPawBackTex;
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 720;
    const ctx = c.getContext("2d");

    // Warm antique parchment-ivory card stock so the bold BLACK PAW pops unmistakably across the dark table!
    const g = ctx.createLinearGradient(0, 0, 512, 720);
    g.addColorStop(0, "#ede5d2");
    g.addColorStop(0.55, "#dfd3b8");
    g.addColorStop(1, "#c9b896");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 720);

    // Subtle vintage diagonal weave
    ctx.strokeStyle = "rgba(20, 18, 16, 0.06)";
    ctx.lineWidth = 2;
    for (let d = -512; d < 1200; d += 34) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 512, 720);
      ctx.stroke();
    }

    // Crisp dark noir double border
    ctx.strokeStyle = "#14151a";
    ctx.lineWidth = 14;
    ctx.strokeRect(22, 22, 468, 676);
    ctx.strokeStyle = "#3a352c";
    ctx.lineWidth = 3.5;
    ctx.strokeRect(42, 42, 428, 636);

    // Corner subtle dark diamonds
    [[62, 62], [450, 62], [62, 658], [450, 658]].forEach(([cx, cy]) => {
      ctx.fillStyle = "#14151a";
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center bold BLACK PAW emblem!
    ctx.save();
    ctx.fillStyle = "#0e0f13";
    // Main metacarpal pad
    ctx.beginPath();
    ctx.moveTo(256, 332);
    ctx.bezierCurveTo(188, 332, 152, 392, 162, 444);
    ctx.bezierCurveTo(170, 486, 214, 492, 256, 476);
    ctx.bezierCurveTo(298, 492, 342, 486, 350, 444);
    ctx.bezierCurveTo(360, 392, 324, 332, 256, 332);
    ctx.fill();

    // 4 bold black toe beans
    [
      [152, 304, -0.36, 34, 48],
      [216, 248, -0.12, 34, 52],
      [296, 248,  0.12, 34, 52],
      [360, 304,  0.36, 34, 48],
    ].forEach(([tx, ty, rot, rx, ry]) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    _hiddenPawBackTex = setSRGB(THREE, new THREE.CanvasTexture(c));
    _hiddenPawBackTex.anisotropy = 4;
    return _hiddenPawBackTex;
  }

  /**
   * Builds a face-down hidden bullet card stack with the BLACK PAW back for rival players!
   * Renders the exact number of cards in a clearly countable cascading stack (empty if 0).
   */
  function createHiddenBulletStack(THREE, stackCount = 3) {
    const g = new THREE.Group();
    const visible = Math.max(0, Math.min(8, stackCount));
    if (visible <= 0) return g;
    const backTex = getHiddenBulletBackTexture(THREE);
    const edgeTex = getCardEdgeTexture(THREE);
    const faceMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.45, metalness: 0.05 });
    const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.52 });
    const thickness = 0.019;
    const stepY = 0.023;
    for (let i = 0; i < visible; i++) {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, thickness, 0.68),
        [edgeMat, edgeMat, faceMat, faceMat, edgeMat, edgeMat]
      );
      const offset = i - (visible - 1) * 0.5;
      card.position.set(
        offset * 0.016,
        thickness * 0.5 + i * stepY,
        -offset * 0.011
      );
      card.rotation.y = offset * 0.036;
      card.castShadow = true;
      card.receiveShadow = true;
      g.add(card);
    }
    return g;
  }

  function getBulletCardFrontTexture(THREE, kind, count) {
    const isBang = kind === "BANG";
    const key = `${_lang()}_${kind}_${count}`;
    if (_bulletTexCache.has(key)) return _bulletTexCache.get(key);

    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 720;
    const ctx = c.getContext("2d");

    const g = ctx.createLinearGradient(0, 0, 512, 720);
    if (isBang) {
      g.addColorStop(0, "#a8191e");
      g.addColorStop(0.55, "#6b0d12");
      g.addColorStop(1, "#2a0709");
    } else {
      g.addColorStop(0, "#2f475e");
      g.addColorStop(0.55, "#1d2d3d");
      g.addColorStop(1, "#0f1722");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 720);

    // Subtle starburst lines for BANG! or concentric rings for CLICK
    ctx.save();
    ctx.translate(256, 310);
    if (isBang) {
      ctx.fillStyle = "rgba(255, 214, 102, 0.14)";
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-24, -260);
        ctx.lineTo(24, -260);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = "rgba(180, 216, 245, 0.14)";
      ctx.lineWidth = 4;
      [80, 130, 180].forEach((r) => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    ctx.restore();

    const frameCol = isBang ? "#ffd35c" : "#a8c7e0";
    ctx.strokeStyle = frameCol;
    ctx.lineWidth = 12;
    ctx.strokeRect(22, 22, 468, 676);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, 436, 644);

    // Corner count pips
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px 'Barlow Condensed', Impact, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`×${count}`, 54, 50);
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(`×${count}`, 458, 670);

    // Center emblem
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "140px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(isBang ? "💥" : "🔫", 256, 275);

    // Bold title
    ctx.fillStyle = isBang ? "#ffe47a" : "#e3f2ff";
    ctx.font = "900 94px 'Barlow Condensed', Impact, sans-serif";
    ctx.fillText(isBang ? "BANG!" : "CLICK", 256, 460);

    // Subtitle
    ctx.fillStyle = isBang ? "#ffd6d6" : "#c7deef";
    ctx.font = "700 28px 'Outfit', sans-serif";
    ctx.fillText(isBang ? _tr("card_bang_sub", "LIVE ROUND") : _tr("card_click_sub", "BLANK BLUFF"), 256, 540);

    if (count <= 0) {
      ctx.fillStyle = "rgba(10, 12, 18, 0.72)";
      ctx.fillRect(22, 22, 468, 676);
      ctx.fillStyle = "#ff8a8a";
      ctx.font = "900 54px 'Barlow Condensed', Impact, sans-serif";
      ctx.fillText("TÜKENDİ", 256, 360);
    }

    const tex = setSRGB(THREE, new THREE.CanvasTexture(c));
    tex.anisotropy = 4;
    _bulletTexCache.set(key, tex);
    return tex;
  }

  /**
   * Builds a single crisp 3D physical card mesh (top = front face, bottom = ornate BATU BOARD back)
   */
  function createCardMesh(THREE, frontTex, width = 0.54, height = 0.76, thickness = 0.019) {
    const backTex = getCardBackTexture(THREE);
    const edgeTex = getCardEdgeTexture(THREE);
    const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.45, metalness: 0.15 });
    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.34, metalness: 0.08 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.38, metalness: 0.12 });

    // BoxGeometry material indices: 0:+x, 1:-x, 2:+y (TOP=front), 3:-y (BOTTOM=back), 4:+z, 5:-z
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, thickness, height),
      [edgeMat, edgeMat, frontMat, backMat, edgeMat, edgeMat]
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Builds a compact, visibly layered 3D stack of BANG! or CLICK cards on the table.
   * Renders the EXACT remaining card count (1..8) with distinct fanned edges; empty when count <= 0!
   */
  function createBulletStack(THREE, kind, count, highlightPlayable = false) {
    const g = new THREE.Group();
    const visibleCards = Math.max(0, Math.min(8, count));
    if (visibleCards <= 0) {
      return null;
    }
    const frontTex = getBulletCardFrontTexture(THREE, kind, count);
    const backTex = getCardBackTexture(THREE);
    const edgeTex = getCardEdgeTexture(THREE);
    const baseMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.42 });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      color: kind === "BANG" ? 0xffefd6 : 0xe8f3ff,
      roughness: 0.45,
      metalness: 0.12,
    });

    const thickness = 0.020;
    const stepY = 0.024;
    let topCard = null;
    for (let i = 0; i < visibleCards; i++) {
      const isTop = i === visibleCards - 1;
      const card = isTop
        ? createCardMesh(THREE, frontTex, 0.50, 0.70, thickness)
        : new THREE.Mesh(
            new THREE.BoxGeometry(0.50, thickness, 0.70),
            [edgeMat, edgeMat, baseMat, baseMat, edgeMat, edgeMat]
          );
      // Clear cascading stair-step & gentle fan so 2, 3, 4, 5 cards are instantly countable by eye!
      const offset = i - (visibleCards - 1) * 0.5;
      card.position.set(
        offset * 0.018,
        thickness * 0.5 + i * stepY,
        -offset * 0.012
      );
      card.rotation.y = offset * 0.038;
      card.castShadow = true;
      card.receiveShadow = true;
      g.add(card);
      if (isTop) topCard = card;
    }

    // Subtle glowing selection halo flush on felt when playable
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.82),
      new THREE.MeshBasicMaterial({
        color: kind === "BANG" ? 0xff5e57 : 0x5dade2,
        transparent: true,
        opacity: highlightPlayable && count > 0 ? 0.28 : 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.002;
    g.add(halo);

    // Generous raycast hitbox matched to compact stack height
    const hitH = Math.max(0.20, visibleCards * stepY + 0.14);
    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, hitH, 0.84),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = hitH * 0.5;
    g.add(hitbox);

    return { group: g, topCard, halo, hitbox, count, kind };
  }

  /**
   * Builds the compact ornate physical 3D Role Card resting on the left-front felt
   */
  function createRoleCardProp(THREE, power) {
    const g = new THREE.Group();
    const frontTex = getRoleCardFrontTexture(THREE, power);
    const cardMesh = createCardMesh(THREE, frontTex, 0.54, 0.76, 0.019);
    cardMesh.position.y = 0.010;
    g.add(cardMesh);

    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.86),
      new THREE.MeshBasicMaterial({
        color: 0xffd875,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.002;
    g.add(halo);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.22, 0.86),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 0.11;
    g.add(hitbox);

    return { group: g, cardMesh, halo, hitbox };
  }

  /**
   * Compact, tasteful 3D Royal Godfather Crown Token resting on the felt in front of whoever holds Başkedi (Major)!
   */
  function createGodfatherTableToken(THREE) {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      emissive: 0x7a4f06,
      emissiveIntensity: 0.28,
      metalness: 0.86,
      roughness: 0.20,
    });
    const velvetRedMat = new THREE.MeshStandardMaterial({ color: 0x8e1624, roughness: 0.86, metalness: 0.04 });
    const walnutMat = new THREE.MeshStandardMaterial({ color: 0x2c170d, roughness: 0.42, metalness: 0.14 });
    const rubyMat = new THREE.MeshStandardMaterial({ color: 0xff2e4c, emissive: 0x990a22, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.35 });
    const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.2, metalness: 0.2 });

    // Small walnut & brass pedestal base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.065, 22), walnutMat);
    base.position.y = 0.0325;
    base.castShadow = true;
    base.receiveShadow = true;
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.014, 8, 26), goldMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.066;

    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 12), velvetRedMat);
    cushion.scale.set(1.0, 0.38, 1.0);
    cushion.position.y = 0.082;
    g.add(base, brassRing, cushion);

    // Compact miniature golden royal crown
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.14;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.128, 0.095, 20, 1, true), goldMat.clone());
    band.material.side = THREE.DoubleSide;
    band.position.y = 0.048;
    band.castShadow = true;
    crownGroup.add(band);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.122, 14, 10), velvetRedMat);
    dome.scale.set(1, 0.68, 1);
    dome.position.y = 0.065;
    crownGroup.add(dome);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 0.148;
      const sz = Math.sin(a) * 0.148;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 4), goldMat);
      spire.position.set(sx, 0.13, sz);
      spire.rotation.y = -a;
      crownGroup.add(spire);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), pearlMat);
      pearl.position.set(sx, 0.188, sz);
      crownGroup.add(pearl);

      if (i % 2 === 0) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), rubyMat);
        gem.position.set(Math.cos(a) * 0.15, 0.052, Math.sin(a) * 0.15);
        crownGroup.add(gem);
      }
    }
    const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), goldMat);
    topOrb.position.y = 0.165;
    crownGroup.add(topOrb);
    g.add(crownGroup);

    // Compact angled gold-engraved "BAŞKEDİ ★ MAJOR ★" nameplate right on the front lip!
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.12),
      new THREE.MeshStandardMaterial({ map: getGodfatherPlaqueTexture(THREE), roughness: 0.34, metalness: 0.45 })
    );
    plaque.position.set(0, 0.052, 0.255);
    plaque.rotation.x = -0.32;
    g.add(plaque);

    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 0.21;
    g.add(hitbox);

    return { group: g, crownGroup, hitbox };
  }

  /**
   * Builds a compact 3D loot item for a player's personal accumulated stash pile on the table!
   */
  function createStashLootItem(THREE, card, textures, idx = 0) {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c864, metalness: 0.85, roughness: 0.22 });

    if (card.type === "bill") {
      const val = card.value >= 20000 ? 20000 : card.value >= 10000 ? 10000 : 5000;
      const btex = textures.bills[val] || textures.bills[10000];
      const topMat = new THREE.MeshStandardMaterial({ map: btex.face, roughness: 0.65 });
      const edgeMat = new THREE.MeshStandardMaterial({ map: btex.edge, roughness: 0.8 });
      const strapMat = new THREE.MeshStandardMaterial({ map: btex.strap, roughness: 0.55 });
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.12, 0.38),
        [edgeMat, edgeMat, topMat, topMat, edgeMat, edgeMat]
      );
      stack.position.y = 0.06;
      stack.castShadow = true;
      stack.receiveShadow = true;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.126, 0.39), strapMat);
      strap.position.y = 0.06;
      g.add(stack, strap);
    } else if (card.type === "diamond") {
      const isBig = (card.value || 0) >= 10000;
      const gemScale = isBig ? 0.72 : (card.value || 0) >= 5000 ? 0.62 : 0.54;
      const gemMat = new THREE.MeshPhysicalMaterial({
        color: isBig ? 0x7ef2ff : 0x45c8f5,
        emissive: 0x0e4f6e,
        emissiveIntensity: 0.36,
        roughness: 0.06,
        metalness: 0.25,
        clearcoat: 1.0,
        flatShading: true,
      });
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.08, 0.46),
        new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.85 })
      );
      tray.position.y = 0.04;
      tray.castShadow = true;
      tray.receiveShadow = true;
      const trayTrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.016, 8, 4), goldMat);
      trayTrim.rotation.x = Math.PI / 2;
      trayTrim.rotation.z = Math.PI / 4;
      trayTrim.position.y = 0.082;

      const gemGroup = new THREE.Group();
      gemGroup.position.y = 0.24;
      gemGroup.scale.setScalar(gemScale);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.35, 0.14, 12), gemMat);
      crown.position.y = 0.07;
      crown.castShadow = true;
      const girdle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.355, 0.355, 0.028, 12),
        new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.85 })
      );
      const pavilion = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.32, 12), gemMat);
      pavilion.rotation.x = Math.PI;
      pavilion.position.y = -0.16;
      pavilion.castShadow = true;
      gemGroup.add(crown, girdle, pavilion);
      g.add(tray, trayTrim, gemGroup);
    } else if (card.type === "clip") {
      // Brass ammo clip / magazine box
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.14, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x3b3024, roughness: 0.55, metalness: 0.35 })
      );
      box.position.y = 0.07;
      box.castShadow = true;
      g.add(box);
      for (let i = -1; i <= 1; i++) {
        const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.18, 10), goldMat);
        bullet.position.set(i * 0.095, 0.15, 0);
        g.add(bullet);
      }
    } else if (card.type === "medkit") {
      // Vintage miniature first-aid tin
      const tin = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.14, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.35, metalness: 0.2 })
      );
      tin.position.y = 0.07;
      tin.castShadow = true;
      const redMat = new THREE.MeshStandardMaterial({ color: 0xd92638, roughness: 0.4 });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.06), redMat);
      c1.position.y = 0.145;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.18), redMat);
      c2.position.y = 0.145;
      g.add(tin, c1, c2);
    } else {
      // Framed miniature museum painting resting 0-to-0 FLUSH on the felt with a wooden easel kickstand!
      const artTex = textures.paintings[idx % textures.paintings.length];
      const woodBackMat = new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.78 });
      // Exact trigonometric grounding: halfH=0.32 tilted -0.18 rad -> bottom edge sits exactly at y=0.000!
      const tiltX = -0.18;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.05), goldMat);
      frame.position.set(0, 0.312, 0);
      frame.rotation.x = tiltX;
      frame.castShadow = true;
      frame.receiveShadow = true;
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.54),
        new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.45 })
      );
      art.position.set(0, 0.312, 0.028);
      art.rotation.x = tiltX;
      const backBoard = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56), woodBackMat);
      backBoard.position.set(0, 0.312, -0.027);
      backBoard.rotation.x = tiltX;
      backBoard.rotation.y = Math.PI;
      // Flush bottom stand rail & rear easel kickstand touching y=0.000 solidly on the felt!
      const bottomLip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.022, 0.09), woodBackMat);
      bottomLip.position.set(0, 0.011, 0.045);
      bottomLip.receiveShadow = true;
      const kickProp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.025), woodBackMat);
      kickProp.position.set(0, 0.165, -0.135);
      kickProp.rotation.x = 0.42;
      g.add(frame, art, backBoard, bottomLip, kickProp);
    }

    let hitbox;
    if (card.type === "painting") {
      hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.80, 0.36),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.38;
    } else if (card.type === "diamond") {
      hitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.25;
    } else {
      hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.24, 0.48),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.12;
    }
    g.add(hitbox);

    return { group: g, hitbox };
  }

  window.PatiTableProps3D = {
    clearCaches,
    getCardBackTexture,
    getHiddenBulletBackTexture,
    getRoleCardFrontTexture,
    getBulletCardFrontTexture,
    createCardMesh,
    createBulletStack,
    createHiddenBulletStack,
    createRoleCardProp,
    createGodfatherTableToken,
    createStashLootItem,
  };
})();
