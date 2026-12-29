/**
 * Pati Mafyası — Bespoke SVG Mafia Cat Avatars & Tabletop Art
 */

const CAT_PROFILES = {
  don_tekir: {
    fur: "#e67e22",
    innerEar: "#f5cba7",
    stripe: "#a04000",
    accessory: "fedora",
    eyeColor: "#2ecc71",
    bowtie: "#c0392b",
  },
  madam_siyam: {
    fur: "#f5e6d3",
    innerEar: "#d7bde2",
    stripe: "#5d4037",
    accessory: "pearls",
    eyeColor: "#5dade2",
    bowtie: "#8e44ad",
    siameseMask: true,
  },
  kara_pence: {
    fur: "#2c3e50",
    innerEar: "#566573",
    stripe: "#17202a",
    accessory: "shades",
    eyeColor: "#f1c40f",
    bowtie: "#2980b9",
  },
  pamuk_pasa: {
    fur: "#f4f6f7",
    innerEar: "#f5b7b1",
    stripe: "#d5dbdb",
    accessory: "tophat",
    eyeColor: "#3498db",
    bowtie: "#e74c3c",
  },
  biyikli_sarman: {
    fur: "#f1c40f",
    innerEar: "#fdebd0",
    stripe: "#b7950b",
    accessory: "mustache",
    eyeColor: "#27ae60",
    bowtie: "#16a085",
  },
  duman_reis: {
    fur: "#85929e",
    innerEar: "#d5d8dc",
    stripe: "#566573",
    accessory: "beret",
    eyeColor: "#f39c12",
    bowtie: "#1abc9c",
  },
  cizgili_boncuk: {
    fur: "#f8c471",
    innerEar: "#fadbd8",
    stripe: "#922b21",
    accessory: "scarf",
    eyeColor: "#16a085",
    bowtie: "#c0392b",
  },
  gece_golgesi: {
    fur: "#1c2833",
    innerEar: "#7f8c8d",
    stripe: "#0b1117",
    accessory: "monocle",
    eyeColor: "#af7ac5",
    bowtie: "#f1c40f",
    tuxedo: true,
  },
};

function renderCatSVG(avatarId, state = "normal", size = 84) {
  const c = CAT_PROFILES[avatarId] || CAT_PROFILES.don_tekir;
  const isDead = state === "eliminated";
  const isDucked = state === "ducked";
  const isShot = state === "shot";

  let eyes = "";
  if (isDead) {
    eyes = `
      <g stroke="#1a1a1a" stroke-width="3.2" stroke-linecap="round">
        <line x1="33" y1="50" x2="43" y2="60"/><line x1="43" y1="50" x2="33" y2="60"/>
        <line x1="57" y1="50" x2="67" y2="60"/><line x1="67" y1="50" x2="57" y2="60"/>
      </g>`;
  } else if (isShot) {
    eyes = `
      <g stroke="#1a1a1a" stroke-width="3" fill="none" stroke-linecap="round">
        <path d="M32 52 L42 56 L32 60"/>
        <path d="M68 52 L58 56 L68 60"/>
      </g>`;
  } else if (isDucked) {
    eyes = `
      <ellipse cx="38" cy="56" rx="5.5" ry="6.5" fill="#fff"/>
      <ellipse cx="62" cy="56" rx="5.5" ry="6.5" fill="#fff"/>
      <circle cx="38" cy="58" r="3" fill="#111"/>
      <circle cx="62" cy="58" r="3" fill="#111"/>
      <path d="M31 48 Q38 44 44 49" stroke="#1a1a1a" stroke-width="2" fill="none"/>
      <path d="M56 49 Q62 44 69 48" stroke="#1a1a1a" stroke-width="2" fill="none"/>`;
  } else if (c.accessory === "shades") {
    eyes = `
      <rect x="27" y="48" width="20" height="12" rx="4" fill="#0d1117" stroke="#e8b959" stroke-width="1.8"/>
      <rect x="53" y="48" width="20" height="12" rx="4" fill="#0d1117" stroke="#e8b959" stroke-width="1.8"/>
      <line x1="47" y1="53" x2="53" y2="53" stroke="#e8b959" stroke-width="2"/>
      <line x1="30" y1="51" x2="36" y2="57" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>
      <line x1="56" y1="51" x2="62" y2="57" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>`;
  } else {
    eyes = `
      <ellipse cx="38" cy="55" rx="6" ry="6.5" fill="${c.eyeColor}" stroke="#1a1a1a" stroke-width="1.5"/>
      <ellipse cx="62" cy="55" rx="6" ry="6.5" fill="${c.eyeColor}" stroke="#1a1a1a" stroke-width="1.5"/>
      <ellipse cx="38" cy="55" rx="2.3" ry="5" fill="#111"/>
      <ellipse cx="62" cy="55" rx="2.3" ry="5" fill="#111"/>
      <circle cx="36" cy="52.5" r="1.5" fill="#fff"/>
      <circle cx="60" cy="52.5" r="1.5" fill="#fff"/>
      <path d="M31 48 L45 51" stroke="#1a1a1a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M69 48 L55 51" stroke="#1a1a1a" stroke-width="2.2" stroke-linecap="round"/>`;
  }

  let hat = "";
  if (c.accessory === "fedora") {
    hat = `
      <ellipse cx="50" cy="30" rx="34" ry="7" fill="#2c2420" stroke="#e8b959" stroke-width="1.3"/>
      <path d="M27 29 Q32 8 50 11 Q68 8 73 29 Z" fill="#3a2f2a"/>
      <rect x="28" y="23" width="44" height="5" rx="2" fill="#c0392b"/>`;
  } else if (c.accessory === "tophat") {
    hat = `
      <ellipse cx="50" cy="29" rx="30" ry="6" fill="#1b1b22" stroke="#e8b959" stroke-width="1.2"/>
      <rect x="31" y="7" width="38" height="22" rx="3" fill="#252530"/>
      <rect x="31" y="22" width="38" height="5" fill="#e8b959"/>`;
  } else if (c.accessory === "beret") {
    hat = `
      <path d="M22 30 Q34 10 64 15 Q80 18 76 31 Q50 26 22 30 Z" fill="#1b4f72" stroke="#85c1e9" stroke-width="1.2"/>
      <line x1="50" y1="13" x2="52" y2="8" stroke="#1b4f72" stroke-width="3" stroke-linecap="round"/>`;
  }

  let extraFace = "";
  if (c.siameseMask) {
    extraFace += `<ellipse cx="50" cy="60" rx="18" ry="13" fill="#5d4037" opacity="0.55"/>`;
  }
  if (c.tuxedo) {
    extraFace += `<path d="M35 66 Q50 58 65 66 Q63 82 50 84 Q37 82 35 66 Z" fill="#ecf0f1"/>`;
  }
  if (c.accessory === "monocle" && !isDead) {
    extraFace += `
      <circle cx="62" cy="55" r="9.5" fill="rgba(232,185,89,0.16)" stroke="#e8b959" stroke-width="2.2"/>
      <path d="M71 58 Q77 70 72 86" stroke="#e8b959" stroke-width="1.4" fill="none" stroke-dasharray="2 2"/>`;
  }
  if (c.accessory === "mustache") {
    extraFace += `
      <path d="M50 67 Q42 63 32 69 Q38 74 50 70 Q62 74 68 69 Q58 63 50 67 Z" fill="#6e2c00"/>`;
  }
  if (c.accessory === "pearls") {
    extraFace += `
      <g fill="#fdfefe" stroke="#d5d8dc" stroke-width="0.8">
        <circle cx="34" cy="84" r="3.4"/><circle cx="42" cy="87" r="3.4"/>
        <circle cx="50" cy="88.5" r="3.6"/><circle cx="58" cy="87" r="3.4"/><circle cx="66" cy="84" r="3.4"/>
      </g>`;
  } else if (c.accessory === "scarf") {
    extraFace += `
      <path d="M27 80 Q50 92 73 80 L76 92 Q50 100 24 92 Z" fill="#c0392b" stroke="#922b21" stroke-width="1.2"/>`;
  } else {
    extraFace += `
      <polygon points="50,86 38,80 38,92" fill="${c.bowtie}" stroke="#1a1a1a" stroke-width="1"/>
      <polygon points="50,86 62,80 62,92" fill="${c.bowtie}" stroke="#1a1a1a" stroke-width="1"/>
      <circle cx="50" cy="86" r="3.2" fill="#e8b959"/>`;
  }

  const mouth = isDead || isShot
    ? `<path d="M43 72 Q50 67 57 72" stroke="#1a1a1a" stroke-width="2.3" fill="none" stroke-linecap="round"/>`
    : `<path d="M43 68 Q46.5 72 50 68 Q53.5 72 57 68" stroke="#1a1a1a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;

  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="cat-svg ${isDead ? "cat-dead" : ""} ${isDucked ? "cat-ducked" : ""}">
      <defs>
        <radialGradient id="bg_${avatarId}" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.16)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0.45)"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="46" fill="url(#bg_${avatarId})" stroke="rgba(232,185,89,0.4)" stroke-width="2"/>
      <!-- Shoulders / Suit -->
      <path d="M18 92 Q25 76 50 76 Q75 76 82 92 Z" fill="#1f1f29" stroke="#111" stroke-width="1.5"/>
      <polygon points="50,78 41,92 59,92" fill="#f8f9f9"/>
      <!-- Ears -->
      <polygon points="24,44 20,17 42,31" fill="${c.fur}" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="76,44 80,17 58,31" fill="${c.fur}" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="26,39 24,23 38,32" fill="${c.innerEar}"/>
      <polygon points="74,39 76,23 62,32" fill="${c.innerEar}"/>
      <!-- Head -->
      <ellipse cx="50" cy="56" rx="28" ry="25" fill="${c.fur}" stroke="#1a1a1a" stroke-width="2"/>
      <!-- Forehead Stripes -->
      <path d="M44 33 L46 41 M50 31 L50 40 M56 33 L54 41" stroke="${c.stripe}" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
      ${extraFace}
      ${eyes}
      <!-- Nose -->
      <polygon points="46,63 54,63 50,67.5" fill="#e57373" stroke="#1a1a1a" stroke-width="1"/>
      ${mouth}
      <!-- Whiskers -->
      <g stroke="#1a1a1a" stroke-width="1.4" opacity="0.7" stroke-linecap="round">
        <line x1="20" y1="60" x2="34" y2="62"/>
        <line x1="18" y1="66" x2="33" y2="66"/>
        <line x1="80" y1="60" x2="66" y2="62"/>
        <line x1="82" y1="66" x2="67" y2="66"/>
      </g>
      ${hat}
    </svg>`;
}

function renderLootIconSVG(card) {
  const t = card.type;
  if (t === "bill") {
    const col = card.value >= 20000 ? "#f1c40f" : card.value >= 10000 ? "#2ecc71" : "#5dade2";
    return `
      <svg viewBox="0 0 64 42" width="54" height="36">
        <rect x="3" y="4" width="58" height="34" rx="5" fill="${col}" stroke="#14221a" stroke-width="2.2"/>
        <rect x="8" y="9" width="48" height="24" rx="3" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="1.5" stroke-dasharray="3 2"/>
        <circle cx="32" cy="21" r="9" fill="rgba(255,255,255,0.28)"/>
        <text x="32" y="25.5" text-anchor="middle" font-size="13" font-weight="900" fill="#14221a">$</text>
      </svg>`;
  }
  if (t === "diamond") {
    return `
      <svg viewBox="0 0 64 52" width="46" height="38">
        <polygon points="32,48 6,20 18,6 46,6 58,20" fill="#48dbfb" stroke="#0c2461" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="32,48 20,20 44,20" fill="#82ccdd"/>
        <polygon points="18,6 20,20 32,6" fill="#c7ecee" opacity="0.8"/>
        <line x1="6" y1="20" x2="58" y2="20" stroke="#0c2461" stroke-width="1.6"/>
      </svg>`;
  }
  if (t === "painting") {
    return `
      <svg viewBox="0 0 56 64" width="42" height="46">
        <rect x="4" y="4" width="48" height="56" rx="4" fill="#d4ac0d" stroke="#5d4037" stroke-width="2.5"/>
        <rect x="11" y="11" width="34" height="42" fill="#2c3e50"/>
        <circle cx="28" cy="27" r="9" fill="#e67e22"/>
        <polygon points="21,22 20,14 26,19" fill="#e67e22"/>
        <polygon points="35,22 36,14 30,19" fill="#e67e22"/>
        <path d="M16 48 Q28 36 40 48 Z" fill="#9b59b6"/>
      </svg>`;
  }
  if (t === "medkit") {
    return `
      <svg viewBox="0 0 60 52" width="46" height="40">
        <rect x="20" y="5" width="20" height="9" rx="3" fill="none" stroke="#ecf0f1" stroke-width="3"/>
        <rect x="6" y="12" width="48" height="34" rx="6" fill="#ecf0f1" stroke="#c0392b" stroke-width="2.5"/>
        <rect x="26" y="19" width="8" height="20" rx="1.5" fill="#e74c3c"/>
        <rect x="20" y="25" width="20" height="8" rx="1.5" fill="#e74c3c"/>
      </svg>`;
  }
  if (t === "clip") {
    return `
      <svg viewBox="0 0 60 52" width="46" height="40">
        <path d="M18 10 L42 10 L46 44 L22 46 Z" fill="#566573" stroke="#17202a" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="23" y="16" width="15" height="6" rx="2" fill="#f39c12"/>
        <rect x="24" y="25" width="15" height="6" rx="2" fill="#f39c12"/>
        <rect x="25" y="34" width="15" height="6" rx="2" fill="#e74c3c"/>
      </svg>`;
  }
  // Godfather seal
  return `
    <svg viewBox="0 0 60 56" width="48" height="44">
      <path d="M8 42 L13 16 L24 27 L30 11 L36 27 L47 16 L52 42 Z" fill="#f1c40f" stroke="#7d5a00" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="10" y="42" width="40" height="7" rx="3" fill="#d4ac0d" stroke="#7d5a00" stroke-width="2"/>
      <circle cx="30" cy="10" r="3.5" fill="#e74c3c"/>
      <circle cx="13" cy="15" r="3" fill="#3498db"/>
      <circle cx="47" cy="15" r="3" fill="#2ecc71"/>
    </svg>`;
}

// =========================================================================
// HavPoly — 8 Bespoke Dog Avatars (Köpek Monopoly)
// =========================================================================

const DOG_PROFILES = {
  kaptan_golden: {
    fur: "#e6a832",
    ear: "#b9770e",
    snout: "#fbe7b2",
    collar: "#c0392b",
    eye: "#3e2723",
    ears: "floppy",
    accessory: "captain",
    bg: "#f39c12",
  },
  baron_husky: {
    fur: "#5d6d7e",
    ear: "#34495e",
    snout: "#f4f6f7",
    collar: "#2980b9",
    eye: "#48dbfb",
    ears: "pointy",
    accessory: "scarf",
    mask: true,
    bg: "#3498db",
  },
  pasa_kangal: {
    fur: "#d5b084",
    ear: "#4a3728",
    snout: "#3d2c20",
    collar: "#8e44ad",
    eye: "#2c1a0e",
    ears: "floppy",
    accessory: "spiked",
    bg: "#a06d3b",
  },
  kontes_poodle: {
    fur: "#f8d7e8",
    ear: "#e884b6",
    snout: "#fff0f6",
    collar: "#e056a0",
    eye: "#2c2c38",
    ears: "fluffy",
    accessory: "bow",
    bg: "#e056a0",
  },
  dedektif_pug: {
    fur: "#d2b48c",
    ear: "#3e2c22",
    snout: "#3e2c22",
    collar: "#27ae60",
    eye: "#1a1a1a",
    ears: "folded",
    accessory: "detective",
    bg: "#27ae60",
  },
  samuray_shiba: {
    fur: "#e07a38",
    ear: "#b8561b",
    snout: "#fff3e0",
    collar: "#c0392b",
    eye: "#2c1a0e",
    ears: "pointy",
    accessory: "bandana",
    bg: "#e74c3c",
  },
  lord_bulldog: {
    fur: "#a1887f",
    ear: "#6d4c41",
    snout: "#efebe9",
    collar: "#f1c40f",
    eye: "#212121",
    ears: "folded",
    accessory: "tophat",
    bg: "#8d6e63",
  },
  roket_corgi: {
    fur: "#e69138",
    ear: "#c46b1a",
    snout: "#ffffff",
    collar: "#16a085",
    eye: "#2c1a0e",
    ears: "corgi",
    accessory: "shades",
    bg: "#1abc9c",
  },
};

function renderDogSVG(avatarId, state = "normal", size = 84) {
  const d = DOG_PROFILES[avatarId] || DOG_PROFILES.kaptan_golden;
  const isBankrupt = state === "bankrupt" || state === "eliminated";
  const isJailed = state === "jail";
  const uid = `dog_${avatarId}_${size}_${Math.floor(Math.random() * 10000)}`;

  let earsSvg = "";
  if (d.ears === "pointy") {
    earsSvg = `
      <polygon points="22,46 18,16 42,32" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="78,46 82,16 58,32" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="25,40 23,23 37,33" fill="#f5cba7" opacity="0.8"/>
      <polygon points="75,40 77,23 63,33" fill="#f5cba7" opacity="0.8"/>`;
  } else if (d.ears === "corgi") {
    earsSvg = `
      <ellipse cx="26" cy="28" rx="11" ry="18" transform="rotate(-18 26 28)" fill="${d.fur}" stroke="#1a1a1a" stroke-width="2"/>
      <ellipse cx="74" cy="28" rx="11" ry="18" transform="rotate(18 74 28)" fill="${d.fur}" stroke="#1a1a1a" stroke-width="2"/>
      <ellipse cx="26" cy="30" rx="6" ry="11" transform="rotate(-18 26 30)" fill="#fadbd8"/>
      <ellipse cx="74" cy="30" rx="6" ry="11" transform="rotate(18 74 30)" fill="#fadbd8"/>`;
  } else if (d.ears === "fluffy") {
    earsSvg = `
      <circle cx="20" cy="48" r="11" fill="${d.ear}" stroke="#1a1a1a" stroke-width="1.8"/>
      <circle cx="19" cy="60" r="10" fill="${d.ear}" stroke="#1a1a1a" stroke-width="1.8"/>
      <circle cx="80" cy="48" r="11" fill="${d.ear}" stroke="#1a1a1a" stroke-width="1.8"/>
      <circle cx="81" cy="60" r="10" fill="${d.ear}" stroke="#1a1a1a" stroke-width="1.8"/>
      <circle cx="50" cy="28" r="12" fill="${d.fur}" stroke="#1a1a1a" stroke-width="1.8"/>`;
  } else if (d.ears === "folded") {
    earsSvg = `
      <path d="M24 38 Q12 36 16 54 Q23 52 28 45 Z" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2"/>
      <path d="M76 38 Q88 36 84 54 Q77 52 72 45 Z" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2"/>`;
  } else {
    // floppy
    earsSvg = `
      <ellipse cx="21" cy="54" rx="10" ry="19" transform="rotate(12 21 54)" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2"/>
      <ellipse cx="79" cy="54" rx="10" ry="19" transform="rotate(-12 79 54)" fill="${d.ear}" stroke="#1a1a1a" stroke-width="2"/>`;
  }

  let eyesSvg = "";
  if (isBankrupt) {
    eyesSvg = `
      <g stroke="#1a1a1a" stroke-width="3" stroke-linecap="round">
        <line x1="33" y1="47" x2="43" y2="57"/><line x1="43" y1="47" x2="33" y2="57"/>
        <line x1="57" y1="47" x2="67" y2="57"/><line x1="67" y1="47" x2="57" y2="57"/>
      </g>`;
  } else if (d.accessory === "shades") {
    eyesSvg = `
      <rect x="26" y="45" width="21" height="12" rx="4" fill="#111" stroke="#ffd875" stroke-width="1.8"/>
      <rect x="53" y="45" width="21" height="12" rx="4" fill="#111" stroke="#ffd875" stroke-width="1.8"/>
      <line x1="47" y1="50" x2="53" y2="50" stroke="#ffd875" stroke-width="2"/>`;
  } else {
    eyesSvg = `
      <circle cx="38" cy="51" r="5.5" fill="${d.eye}" stroke="#111" stroke-width="1.4"/>
      <circle cx="62" cy="51" r="5.5" fill="${d.eye}" stroke="#111" stroke-width="1.4"/>
      <circle cx="36.5" cy="49" r="2" fill="#fff"/>
      <circle cx="60.5" cy="49" r="2" fill="#fff"/>`;
  }

  let accSvg = "";
  if (d.accessory === "captain") {
    accSvg = `
      <path d="M26 32 Q50 18 74 32 L70 22 Q50 12 30 22 Z" fill="#f8f9f9" stroke="#1b2631" stroke-width="2"/>
      <rect x="28" y="30" width="44" height="5" rx="2" fill="#1b2631"/>
      <circle cx="50" cy="24" r="3.2" fill="#f1c40f"/>`;
  } else if (d.accessory === "tophat") {
    accSvg = `
      <rect x="26" y="30" width="48" height="5" rx="2.5" fill="#1a1a22" stroke="#000" stroke-width="1.5"/>
      <rect x="34" y="12" width="32" height="19" rx="3" fill="#22222e" stroke="#000" stroke-width="1.5"/>
      <rect x="34" y="25" width="32" height="4" fill="#e8b959"/>
      <circle cx="62" cy="51" r="8" fill="none" stroke="#ffd875" stroke-width="2"/>`;
  } else if (d.accessory === "bow") {
    accSvg = `
      <polygon points="50,24 38,17 40,29" fill="#e056a0" stroke="#111" stroke-width="1.4"/>
      <polygon points="50,24 62,17 60,29" fill="#e056a0" stroke="#111" stroke-width="1.4"/>
      <circle cx="50" cy="24" r="3.5" fill="#ffd875" stroke="#111" stroke-width="1.2"/>`;
  } else if (d.accessory === "bandana") {
    accSvg = `
      <path d="M25 38 Q50 31 75 38 L73 43 Q50 36 27 43 Z" fill="#c0392b" stroke="#1a1a1a" stroke-width="1.5"/>
      <circle cx="50" cy="37" r="3" fill="#f1c40f"/>`;
  } else if (d.accessory === "detective") {
    accSvg = `
      <path d="M24 35 Q50 20 76 35 Z" fill="#6e5a44" stroke="#1a1a1a" stroke-width="1.8"/>
      <ellipse cx="50" cy="35" rx="28" ry="4" fill="#52412f" stroke="#1a1a1a" stroke-width="1.5"/>`;
  }

  const jailBars = isJailed
    ? `<g stroke="rgba(220,230,240,0.85)" stroke-width="3.2">
         <line x1="25" y1="12" x2="25" y2="92"/>
         <line x1="42" y1="10" x2="42" y2="94"/>
         <line x1="58" y1="10" x2="58" y2="94"/>
         <line x1="75" y1="12" x2="75" y2="92"/>
       </g>`
    : "";

  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="cat-svg dog-svg ${isBankrupt ? "svg-dead" : ""}">
      <defs>
        <radialGradient id="${uid}" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stop-color="${d.bg}" stop-opacity="0.38"/>
          <stop offset="100%" stop-color="#141821" stop-opacity="0.96"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="46" fill="url(#${uid})" stroke="rgba(232,185,89,0.5)" stroke-width="2.2"/>
      <!-- Collar / Body -->
      <path d="M20 92 Q28 77 50 77 Q72 77 80 92 Z" fill="${d.fur}" stroke="#1a1a1a" stroke-width="1.6"/>
      <path d="M30 78 Q50 85 70 78 L68 85 Q50 92 32 85 Z" fill="${d.collar}" stroke="#111" stroke-width="1.4"/>
      <circle cx="50" cy="87" r="4.5" fill="#ffd875" stroke="#5d4037" stroke-width="1.3"/>
      ${earsSvg}
      <!-- Head -->
      <ellipse cx="50" cy="55" rx="27" ry="24" fill="${d.fur}" stroke="#1a1a1a" stroke-width="2"/>
      ${d.mask ? `<path d="M28 52 Q50 38 72 52 Q68 74 50 76 Q32 74 28 52 Z" fill="${d.snout}"/>` : ""}
      <!-- Snout -->
      <ellipse cx="50" cy="64" rx="14" ry="10.5" fill="${d.snout}" stroke="#1a1a1a" stroke-width="1.4"/>
      ${eyesSvg}
      <!-- Dog Nose -->
      <ellipse cx="50" cy="60" rx="6.2" ry="4.4" fill="#1b1b1f"/>
      <ellipse cx="48.5" cy="58.8" rx="1.8" ry="1.1" fill="rgba(255,255,255,0.45)"/>
      <!-- Happy Mouth & Tongue -->
      <path d="M43 67 Q50 72 57 67" stroke="#1a1a1a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${!isBankrupt ? `<path d="M47 69 Q50 76 53 69 Z" fill="#ff7675" stroke="#1a1a1a" stroke-width="1"/>` : ""}
      ${accSvg}
      ${jailBars}
    </svg>`;
}

function renderAvatarSVG(avatarId, state = "normal", size = 84) {
  if (DOG_PROFILES[avatarId]) {
    return renderDogSVG(avatarId, state, size);
  }
  return renderCatSVG(avatarId, state, size);
}

window.PatiArt = { renderCatSVG, renderDogSVG, renderAvatarSVG, renderLootIconSVG };
