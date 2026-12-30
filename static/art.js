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

let _lootSvgUid = 0;

function renderLootIconSVG(card) {
  const t = card.type;
  const uid = `lsvg_${++_lootSvgUid}`;

  if (t === "bill") {
    const val = card.value || 5000;
    const is20 = val >= 20000;
    const is10 = !is20 && val >= 10000;
    const p = is20
      ? {
          edge: "#7c5308",
          outerA: "#f4d06f",
          outerB: "#c88d19",
          paperA: "#fff9e6",
          paperB: "#f3dfab",
          ink: "#5b3b06",
          bandA: "#a61c24",
          bandB: "#6e0f15",
          denom: "20K",
        }
      : is10
      ? {
          edge: "#124c30",
          outerA: "#58c98a",
          outerB: "#1e7c4d",
          paperA: "#eefcf4",
          paperB: "#c7ebd6",
          ink: "#0f4229",
          bandA: "#d99a1e",
          bandB: "#9b6808",
          denom: "10K",
        }
      : {
          edge: "#174263",
          outerA: "#7ec4eb",
          outerB: "#2d6f9e",
          paperA: "#eef7fc",
          paperB: "#cde3f2",
          ink: "#133a57",
          bandA: "#2b4560",
          bandB: "#182b3d",
          denom: "5K",
        };
    return `
      <svg viewBox="0 0 76 52" width="64" height="44" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_out" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${p.outerA}"/>
            <stop offset="100%" stop-color="${p.outerB}"/>
          </linearGradient>
          <linearGradient id="${uid}_pap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${p.paperA}"/>
            <stop offset="100%" stop-color="${p.paperB}"/>
          </linearGradient>
          <linearGradient id="${uid}_band" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${p.bandA}"/>
            <stop offset="100%" stop-color="${p.bandB}"/>
          </linearGradient>
          <linearGradient id="${uid}_sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>
            <stop offset="45%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.16"/>
          </linearGradient>
        </defs>
        <!-- Soft drop shadow & stacked currency layers -->
        <ellipse cx="39" cy="46" rx="30" ry="4" fill="rgba(0,0,0,0.28)"/>
        <rect x="8" y="12" width="62" height="33" rx="4" fill="${p.edge}" opacity="0.88"/>
        <rect x="6" y="9" width="62" height="33" rx="4" fill="${p.outerB}" stroke="${p.edge}" stroke-width="1"/>
        <!-- Top Crisp Engraved Banknote -->
        <rect x="4" y="6" width="62" height="33" rx="4" fill="url(#${uid}_out)" stroke="${p.edge}" stroke-width="1.3"/>
        <rect x="8" y="9.5" width="54" height="26" rx="2.5" fill="url(#${uid}_pap)" stroke="${p.edge}" stroke-width="0.9"/>
        <rect x="10.5" y="12" width="49" height="21" rx="1.5" fill="none" stroke="${p.ink}" stroke-width="0.6" stroke-dasharray="2 1.2" opacity="0.65"/>
        <!-- Corner filigree rosettes & denominations -->
        <circle cx="13.5" cy="14.5" r="2.2" fill="${p.outerB}" opacity="0.28"/>
        <circle cx="56.5" cy="14.5" r="2.2" fill="${p.outerB}" opacity="0.28"/>
        <circle cx="13.5" cy="30.5" r="2.2" fill="${p.outerB}" opacity="0.28"/>
        <circle cx="56.5" cy="30.5" r="2.2" fill="${p.outerB}" opacity="0.28"/>
        <text x="14" y="17.5" font-size="5.8" font-weight="900" fill="${p.ink}" opacity="0.85">${p.denom}</text>
        <text x="56" y="31.5" text-anchor="end" font-size="5.8" font-weight="900" fill="${p.ink}" opacity="0.85">${p.denom}</text>
        <!-- Central Engraved Medallion -->
        <ellipse cx="35" cy="22.5" rx="10.5" ry="9" fill="${p.outerA}" opacity="0.32" stroke="${p.ink}" stroke-width="0.8"/>
        <ellipse cx="35" cy="22.5" rx="8" ry="6.8" fill="none" stroke="${p.ink}" stroke-width="0.5" stroke-dasharray="1.4 1"/>
        <!-- Bank Strap Wrapping the Stack -->
        <rect x="29.5" y="5.5" width="11" height="39.5" rx="1.2" fill="url(#${uid}_band)" stroke="rgba(0,0,0,0.35)" stroke-width="0.7"/>
        <rect x="31" y="6" width="8" height="33" fill="none" stroke="rgba(255,236,179,0.55)" stroke-width="0.6"/>
        <text x="35" y="26" text-anchor="middle" font-size="11.5" font-weight="900" fill="#fff7dc" style="filter:drop-shadow(0 1px 1px rgba(0,0,0,0.5))">$</text>
        <!-- Paper glossy light sheen -->
        <rect x="4" y="6" width="62" height="33" rx="4" fill="url(#${uid}_sheen)"/>
      </svg>`;
  }

  if (t === "diamond") {
    const big = (card.value || 1000) >= 5000;
    return `
      <svg viewBox="0 0 68 56" width="54" height="44" aria-hidden="true">
        <defs>
          <radialGradient id="${uid}_glow" cx="50%" cy="46%" r="48%">
            <stop offset="0%" stop-color="#a8f5ff" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="${uid}_crown" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="45%" stop-color="#c2f4ff"/>
            <stop offset="100%" stop-color="#56c7f5"/>
          </linearGradient>
          <linearGradient id="${uid}_pavL" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7ce4ff"/>
            <stop offset="100%" stop-color="#1769a6"/>
          </linearGradient>
          <linearGradient id="${uid}_pavC" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e3fbff"/>
            <stop offset="45%" stop-color="#45c4f0"/>
            <stop offset="100%" stop-color="#0f4c81"/>
          </linearGradient>
          <linearGradient id="${uid}_pavR" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3ab5e8"/>
            <stop offset="100%" stop-color="#0b3461"/>
          </linearGradient>
        </defs>
        <circle cx="34" cy="27" r="25" fill="url(#${uid}_glow)"/>
        <ellipse cx="34" cy="50" rx="16" ry="3.2" fill="rgba(0,0,0,0.28)"/>
        <!-- Crown facets -->
        <polygon points="18,9 50,9 60,21 8,21" fill="url(#${uid}_crown)" stroke="#0d3b66" stroke-width="1.2" stroke-linejoin="round"/>
        <polygon points="24,11 44,11 48,19 20,19" fill="#ffffff" opacity="0.72"/>
        <polygon points="18,9 24,11 20,19 8,21" fill="#9deaff" opacity="0.85"/>
        <polygon points="50,9 44,11 48,19 60,21" fill="#46bae8" opacity="0.82"/>
        <!-- Pavilion facets -->
        <polygon points="8,21 22,21 34,49" fill="url(#${uid}_pavL)" stroke="#0d3b66" stroke-width="1" stroke-linejoin="round"/>
        <polygon points="22,21 46,21 34,49" fill="url(#${uid}_pavC)" stroke="#0d3b66" stroke-width="1" stroke-linejoin="round"/>
        <polygon points="46,21 60,21 34,49" fill="url(#${uid}_pavR)" stroke="#0d3b66" stroke-width="1" stroke-linejoin="round"/>
        <!-- Internal specular brilliance -->
        <polygon points="27,21 35,21 34,44" fill="#ffffff" opacity="0.34"/>
        <polygon points="16,21 22,21 30,40" fill="#d9faff" opacity="0.28"/>
        <line x1="8" y1="21" x2="60" y2="21" stroke="#ffffff" stroke-width="1.1" opacity="0.85"/>
        <!-- Star sparkles -->
        <path d="M16,13 L17.3,16.5 L21,17.8 L17.3,19.1 L16,22.6 L14.7,19.1 L11,17.8 L14.7,16.5 Z" fill="#ffffff"/>
        ${big ? `<path d="M51,10 L52,12.5 L54.5,13.5 L52,14.5 L51,17 L50,14.5 L47.5,13.5 L50,12.5 Z" fill="#fff7cc"/>` : ""}
      </svg>`;
  }

  if (t === "painting") {
    const lbl = (card.label || "").toLowerCase();
    let artScene = "";
    if (lbl.includes("çığlık")) {
      // Edvard Munch "The Scream" Tabby
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#2c4870"/>
        <path d="M12,12 L48,12 L48,29 Q35,24 26,30 Q18,34 12,28 Z" fill="#d94e1f"/>
        <path d="M12,17 Q24,13 36,19 Q43,22 48,18 L48,24 Q36,20 24,25 Q17,27 12,23 Z" fill="#f6b93b" opacity="0.9"/>
        <polygon points="12,56 32,33 48,37 48,56" fill="#5e3a22"/>
        <line x1="12" y1="45" x2="35" y2="34" stroke="#8a5a36" stroke-width="1.4"/>
        <ellipse cx="30" cy="41" rx="6.5" ry="7.8" fill="#e67e22" stroke="#4a2305" stroke-width="0.8"/>
        <polygon points="24.5,35 23.5,29.5 28.5,33" fill="#e67e22"/>
        <polygon points="35.5,35 36.5,29.5 31.5,33" fill="#e67e22"/>
        <circle cx="27.8" cy="39.5" r="1.4" fill="#fff"/><circle cx="32.2" cy="39.5" r="1.4" fill="#fff"/>
        <ellipse cx="30" cy="44.2" rx="1.8" ry="2.6" fill="#2c1608"/>
        <path d="M23,56 Q24,45 26,42 M37,56 Q36,45 34,42" stroke="#2c201b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    } else if (lbl.includes("inci")) {
      // Vermeer "Cat with a Pearl Earring"
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#121820"/>
        <path d="M18,56 Q22,42 32,42 Q42,42 44,56 Z" fill="#b78a3e"/>
        <path d="M21,29 Q23,16 34,18 Q44,20 42,33 Q38,24 27,25 Z" fill="#2563a6"/>
        <path d="M35,24 Q45,28 43,40 L37,39 Z" fill="#e0b238"/>
        <ellipse cx="29" cy="34" rx="7.5" ry="7" fill="#d98c45"/>
        <polygon points="23,29 22,23 27,27" fill="#d98c45"/>
        <circle cx="26.5" cy="33.5" r="1.3" fill="#111"/><circle cx="31.5" cy="33.5" r="1.3" fill="#111"/>
        <circle cx="36.5" cy="40.5" r="2.5" fill="#fdfefe" stroke="#c8d6e5" stroke-width="0.6"/>
        <circle cx="35.8" cy="39.8" r="0.8" fill="#ffffff"/>`;
    } else if (lbl.includes("yıldızlı")) {
      // Van Gogh "Starry Rooftop"
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#162c54"/>
        <path d="M14,27 Q23,20 31,26 Q38,31 46,24" stroke="#5da2e0" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M16,32 Q25,26 34,31" stroke="#9ecbf5" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <circle cx="40" cy="19" r="4.2" fill="#f9d452"/><circle cx="40" cy="19" r="6.2" fill="#f9d452" opacity="0.25"/>
        <circle cx="21" cy="18" r="2" fill="#ffe885"/><circle cx="30" cy="16" r="1.5" fill="#ffe885"/>
        <polygon points="12,56 12,43 27,38 48,45 48,56" fill="#0f1726"/>
        <circle cx="28" cy="37" r="4.2" fill="#0b0f17"/>
        <polygon points="24.5,34 24.5,30 27.5,33" fill="#0b0f17"/>
        <polygon points="31.5,34 31.5,30 28.5,33" fill="#0b0f17"/>
        <circle cx="26.7" cy="36.6" r="0.8" fill="#ffd86b"/><circle cx="29.3" cy="36.6" r="0.8" fill="#ffd86b"/>`;
    } else if (lbl.includes("somon")) {
      // Last Salmon Supper
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#4f1c24"/>
        <rect x="16" y="16" width="28" height="14" fill="#2c3e50" opacity="0.55"/>
        <rect x="12" y="38" width="36" height="18" fill="#f4efe6"/>
        <ellipse cx="30" cy="41" rx="13" ry="4.5" fill="#e5b84b" stroke="#8a6012" stroke-width="0.9"/>
        <path d="M21,41 Q30,36 39,41 Q30,45 21,41 Z" fill="#fa8072" stroke="#b84a3e" stroke-width="0.8"/>
        <circle cx="30" cy="27" r="6" fill="#e67e22"/>
        <polygon points="25,23 25,18 28.5,21.5" fill="#e67e22"/><polygon points="35,23 35,18 31.5,21.5" fill="#e67e22"/>`;
    } else if (lbl.includes("dalga")) {
      // Great Wave & Kibble
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#efe2c4"/>
        <polygon points="28,46 36,33 44,46" fill="#29486b"/>
        <polygon points="33.5,37 36,33 38.5,37" fill="#ffffff"/>
        <path d="M12,48 Q16,24 31,26 Q23,31 28,39 Q37,43 48,40 L48,56 L12,56 Z" fill="#1d4d7c"/>
        <path d="M17,31 Q24,23 32,26 Q27,29 24,33" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
        <ellipse cx="36" cy="50" rx="8" ry="3.2" fill="#c0392b"/>`;
    } else if (lbl.includes("gece bekçisi")) {
      // Rembrandt Night Watch Siamese
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#1b1510"/>
        <radialGradient id="${uid}_rem" cx="46%" cy="42%" r="52%">
          <stop offset="0%" stop-color="#f7d58b" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#1b1510" stop-opacity="0"/>
        </radialGradient>
        <rect x="12" y="12" width="36" height="44" fill="url(#${uid}_rem)"/>
        <path d="M17,56 Q22,40 30,40 Q38,40 43,56 Z" fill="#261f1a"/>
        <path d="M23,41 L30,46 L37,41" fill="#f6efe2"/>
        <ellipse cx="30" cy="31" rx="8.5" ry="7.8" fill="#ebd6bc"/>
        <ellipse cx="30" cy="33" rx="4.5" ry="3.4" fill="#4f3626"/>
        <polygon points="23,26 22,18 28,24" fill="#4f3626"/><polygon points="37,26 38,18 32,24" fill="#4f3626"/>
        <circle cx="27.5" cy="31.5" r="1.2" fill="#63c5f2"/><circle cx="32.5" cy="31.5" r="1.2" fill="#63c5f2"/>`;
    } else {
      // Miyav Lisa & classic Renaissance portrait default
      artScene = `
        <rect x="12" y="12" width="36" height="44" fill="#2a3d38"/>
        <path d="M12,35 Q24,29 36,33 Q42,35 48,32 L48,56 L12,56 Z" fill="#4f5e42"/>
        <path d="M16,56 Q20,41 30,40 Q40,41 44,56 Z" fill="#2b1e17"/>
        <ellipse cx="30" cy="30" rx="8.2" ry="7.6" fill="#d98e46"/>
        <path d="M21,31 Q21,19 30,19 Q39,19 39,31 L39,40 Q35,34 30,34 Q25,34 21,40 Z" fill="#3a2315" opacity="0.55"/>
        <polygon points="23,25 22.5,18.5 27.5,23" fill="#d98e46"/><polygon points="37,25 37.5,18.5 32.5,23" fill="#d98e46"/>
        <circle cx="27.5" cy="29.5" r="1.2" fill="#1a120a"/><circle cx="32.5" cy="29.5" r="1.2" fill="#1a120a"/>
        <path d="M27.5,33.5 Q30,35.2 32.5,33.5" stroke="#4a2810" stroke-width="0.9" fill="none"/>`;
    }
    return `
      <svg viewBox="0 0 60 68" width="46" height="52" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_frm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fbe48b"/>
            <stop offset="35%" stop-color="#d49e27"/>
            <stop offset="70%" stop-color="#9e6d0f"/>
            <stop offset="100%" stop-color="#e8bd4c"/>
          </linearGradient>
          <linearGradient id="${uid}_glz" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
            <stop offset="45%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.18"/>
          </linearGradient>
        </defs>
        <!-- Baroque Gold Museum Frame -->
        <rect x="4" y="4" width="52" height="60" rx="4" fill="url(#${uid}_frm)" stroke="#5c3b09" stroke-width="1.6"/>
        <rect x="7.5" y="7.5" width="45" height="53" rx="2" fill="none" stroke="#fff2b2" stroke-width="0.9" opacity="0.7"/>
        <rect x="10" y="10" width="40" height="48" rx="1" fill="#3a2410" stroke="#7c5010" stroke-width="1.2"/>
        <!-- Corner Ornate Gold Studs -->
        <circle cx="7" cy="7" r="1.6" fill="#fff2b2"/><circle cx="53" cy="7" r="1.6" fill="#fff2b2"/>
        <circle cx="7" cy="61" r="1.6" fill="#fff2b2"/><circle cx="53" cy="61" r="1.6" fill="#fff2b2"/>
        <!-- Canvas Artwork -->
        <g>${artScene}</g>
        <!-- Gallery Glass Reflection -->
        <rect x="12" y="12" width="36" height="44" fill="url(#${uid}_glz)"/>
      </svg>`;
  }

  if (t === "medkit") {
    return `
      <svg viewBox="0 0 68 58" width="54" height="46" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_box" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="55%" stop-color="#f0f4f7"/>
            <stop offset="100%" stop-color="#cfd8df"/>
          </linearGradient>
          <linearGradient id="${uid}_red" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ff5e57"/>
            <stop offset="100%" stop-color="#b81d18"/>
          </linearGradient>
        </defs>
        <ellipse cx="34" cy="52" rx="24" ry="3.5" fill="rgba(0,0,0,0.28)"/>
        <!-- Molded handle -->
        <path d="M23,14 L23,9 Q23,6 26,6 L42,6 Q45,6 45,9 L45,14" fill="none" stroke="#c0392b" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M25,13 L25,9.5 Q25,8 27,8 L41,8 Q43,8 43,9.5 L43,13" fill="none" stroke="#ff948e" stroke-width="1" opacity="0.6"/>
        <!-- Enameled steel case -->
        <rect x="7" y="13" width="54" height="36" rx="7" fill="url(#${uid}_box)" stroke="#9aa8b4" stroke-width="1.4"/>
        <line x1="8" y1="20" x2="60" y2="20" stroke="#c4cfd8" stroke-width="1"/>
        <!-- Chrome latches -->
        <rect x="15" y="17" width="6.5" height="6" rx="1.2" fill="#95a5a6" stroke="#536168" stroke-width="0.9"/>
        <rect x="46.5" y="17" width="6.5" height="6" rx="1.2" fill="#95a5a6" stroke="#536168" stroke-width="0.9"/>
        <!-- Raised Red Cross Emblem -->
        <circle cx="34" cy="34" r="11.5" fill="#fff5f5" stroke="#e5b8b8" stroke-width="1"/>
        <rect x="30.5" y="25.5" width="7" height="17" rx="1.5" fill="url(#${uid}_red)"/>
        <rect x="25.5" y="30.5" width="17" height="7" rx="1.5" fill="url(#${uid}_red)"/>
        <rect x="11" y="15" width="46" height="3" rx="1.5" fill="#ffffff" opacity="0.75"/>
      </svg>`;
  }

  if (t === "clip") {
    return `
      <svg viewBox="0 0 68 58" width="54" height="46" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_stl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#303c48"/>
            <stop offset="40%" stop-color="#647587"/>
            <stop offset="100%" stop-color="#1e2730"/>
          </linearGradient>
          <linearGradient id="${uid}_brs" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffe799"/>
            <stop offset="45%" stop-color="#d99b26"/>
            <stop offset="100%" stop-color="#8c5c0c"/>
          </linearGradient>
          <linearGradient id="${uid}_cop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f3a476"/>
            <stop offset="55%" stop-color="#b85627"/>
            <stop offset="100%" stop-color="#6b2b10"/>
          </linearGradient>
        </defs>
        <ellipse cx="34" cy="52" rx="20" ry="3.5" fill="rgba(0,0,0,0.3)"/>
        <!-- Blued-steel magazine body -->
        <path d="M18,9 L45,9 L51,48 L22,50 Z" fill="url(#${uid}_stl)" stroke="#121921" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M21,12 L25,47" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-linecap="round"/>
        <!-- 3 Gleaming Brass & Copper Cartridges visible in window -->
        <g>
          <rect x="24" y="15" width="14" height="6.5" rx="1.4" fill="url(#${uid}_brs)" stroke="#5c3b07" stroke-width="0.7"/>
          <path d="M38,15 L42.5,15.8 Q45,18.2 42.5,20.7 L38,21.5 Z" fill="url(#${uid}_cop)"/>
          <rect x="25.5" y="25" width="14" height="6.5" rx="1.4" fill="url(#${uid}_brs)" stroke="#5c3b07" stroke-width="0.7"/>
          <path d="M39.5,25 L44,25.8 Q46.5,28.2 44,30.7 L39.5,31.5 Z" fill="url(#${uid}_cop)"/>
          <rect x="27" y="35" width="14" height="6.5" rx="1.4" fill="url(#${uid}_brs)" stroke="#5c3b07" stroke-width="0.7"/>
          <path d="M41,35 L45.5,35.8 Q48,38.2 45.5,40.7 L41,41.5 Z" fill="url(#${uid}_cop)"/>
        </g>
        <!-- Floorplate -->
        <rect x="20" y="47" width="33" height="4.5" rx="1.8" fill="#232d38" stroke="#0d131a" stroke-width="1"/>
      </svg>`;
  }

  // Godfather Royal Gold Crown on Crimson Velvet Cushion
  return `
    <svg viewBox="0 0 68 60" width="56" height="48" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}_gld" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff4b8"/>
          <stop offset="35%" stop-color="#f3c13a"/>
          <stop offset="75%" stop-color="#b97b0c"/>
          <stop offset="100%" stop-color="#f7d35e"/>
        </linearGradient>
        <radialGradient id="${uid}_vel" cx="50%" cy="35%" r="60%">
          <stop offset="0%" stop-color="#c92a3e"/>
          <stop offset="100%" stop-color="#690e1c"/>
        </radialGradient>
      </defs>
      <ellipse cx="34" cy="53" rx="25" ry="4" fill="rgba(0,0,0,0.34)"/>
      <!-- Tufted Crimson Velvet Pillow -->
      <path d="M11,44 Q34,37 57,44 Q59,51 52,53 Q34,56 16,53 Q9,51 11,44 Z" fill="url(#${uid}_vel)" stroke="#4a0912" stroke-width="1.3"/>
      <path d="M13,47 Q34,52 55,47" stroke="#f0c14b" stroke-width="1.1" fill="none" stroke-dasharray="2.5 1.8"/>
      <!-- Sculpted 24K Gold Crown -->
      <path d="M14,42 L17,17 L27,28 L34,11 L41,28 L51,17 L54,42 Z" fill="url(#${uid}_gld)" stroke="#6d4704" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M17,40 L19.5,22 L27.5,31 L34,16 L40.5,31 L48.5,22 L51,40 Z" fill="#fff7cc" opacity="0.22"/>
      <!-- Crown Rim Band & Jewels -->
      <rect x="14" y="37.5" width="40" height="6.5" rx="2.5" fill="url(#${uid}_gld)" stroke="#6d4704" stroke-width="1.3"/>
      <ellipse cx="34" cy="40.7" rx="3.4" ry="2.2" fill="#e63946" stroke="#fff3b0" stroke-width="0.7"/>
      <circle cx="22.5" cy="40.7" r="1.9" fill="#2ecc71" stroke="#fff3b0" stroke-width="0.6"/>
      <circle cx="45.5" cy="40.7" r="1.9" fill="#3498db" stroke="#fff3b0" stroke-width="0.6"/>
      <!-- Tip Pearls / Rubies -->
      <circle cx="34" cy="9.5" r="3" fill="#ff4d5a" stroke="#6d4704" stroke-width="1"/>
      <circle cx="33.2" cy="8.7" r="0.9" fill="#ffffff"/>
      <circle cx="17" cy="15.5" r="2.5" fill="#fff4c4" stroke="#6d4704" stroke-width="0.9"/>
      <circle cx="51" cy="15.5" r="2.5" fill="#fff4c4" stroke="#6d4704" stroke-width="0.9"/>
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
