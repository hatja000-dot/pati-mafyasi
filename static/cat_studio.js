/**
 * Aso'nun Boardgamesi — Account 3D Mafia Cat Studio, Visual Cosmetics Shop & Pati Parası Economy
 * Uses the EXACT SAME unified 3D Mafia Cat builder (window.PatiCat3D) as the live 3D Pati Mafyası table.
 */
(function () {
  const STORAGE_KEY = "aso_boardgame_account_prod_v1";

  const CAT_COATS = {
    tabby:   { label: "Tekir",       enLabel: "Tabby",       avatarId: "don_tekir" },
    tuxedo:  { label: "Smokin",      enLabel: "Tuxedo",      avatarId: "kara_pence" },
    siamese: { label: "Siyam",       enLabel: "Siamese",     avatarId: "madam_siyam" },
    british: { label: "British Gri", enLabel: "British Gray",avatarId: "duman_reis" },
    van:     { label: "Van Kedisi",  enLabel: "Turkish Van", avatarId: "pamuk_pasa" },
  };

  function isTrLang() {
    return window.BatuI18n && window.BatuI18n.getLang() === "tr";
  }

  function itemDisplayName(item) {
    if (!item) return "";
    return isTrLang() ? item.name : (item.enName || item.name);
  }

  const COSMETICS = [
    // HATS
    { id: "hat-none",   cat: "hat", name: "Şapkasız",       enName: "No Hat",         price: 0,   icon: "none" },
    { id: "fedora",     cat: "hat", name: "Fötr Şapka",     enName: "Noir Fedora",    price: 120, icon: "fedora" },
    { id: "beanie",     cat: "hat", name: "Örgü Bere",      enName: "Knit Beanie",    price: 80,  icon: "beanie" },
    { id: "beret",      cat: "hat", name: "Ressam Beresi",  enName: "Velvet Beret",   price: 95,  icon: "beret" },
    { id: "cowboy",     cat: "hat", name: "Kovboy Şapkası", enName: "Outlaw Hat",     price: 140, icon: "cowboy" },
    { id: "captain",    cat: "hat", name: "Kaptan Şapkası", enName: "Captain Cap",    price: 150, icon: "captain" },
    { id: "headphones", cat: "hat", name: "Kulaklık",       enName: "Headphones",     price: 130, icon: "headphones" },
    { id: "tophat",     cat: "hat", name: "Silindir Şapka", enName: "Top Hat",        price: 200, icon: "tophat" },
    { id: "crown",      cat: "hat", name: "Altın Taç",      enName: "Golden Crown",   price: 250, icon: "crown" },

    // OUTFITS
    { id: "outfit-none", cat: "outfit", name: "Klasik Takım",    enName: "Classic Suit",    price: 0,   icon: "none" },
    { id: "bowtie",      cat: "outfit", name: "Kırmızı Papyon",  enName: "Crimson Bowtie",  price: 60,  icon: "bowtie" },
    { id: "tie",         cat: "outfit", name: "Kravat & Yaka",   enName: "Mobster Tie",     price: 85,  icon: "tie" },
    { id: "scarf",       cat: "outfit", name: "Kış Atkısı",      enName: "Winter Scarf",    price: 90,  icon: "scarf" },
    { id: "varsity",     cat: "outfit", name: "Kolej Ceketi",    enName: "Varsity Jacket",  price: 160, icon: "vest" },
    { id: "leather",     cat: "outfit", name: "Deri Ceket",      enName: "Leather Jacket",  price: 170, icon: "leather" },
    { id: "coat",        cat: "outfit", name: "Mafya Trençkotu", enName: "Mafia Trenchcoat",price: 210, icon: "coat" },
    { id: "cape",        cat: "outfit", name: "Kral Pelerini",   enName: "Royal Cape",      price: 240, icon: "cape" },

    // ACCESSORIES
    { id: "sunglasses",   cat: "acc", slot: "eyes",  name: "Güneş Gözlüğü",    enName: "Shades",          price: 90,  icon: "glasses" },
    { id: "roundglasses", cat: "acc", slot: "eyes",  name: "Dedektif Gözlüğü", enName: "Detective Specs", price: 75,  icon: "round" },
    { id: "monocle",      cat: "acc", slot: "eyes",  name: "Altın Monokl",     enName: "Gold Monocle",    price: 115, icon: "monocle" },
    { id: "eyepatch",     cat: "acc", slot: "eyes",  name: "Korsan Bandı",     enName: "Eyepatch",        price: 85,  icon: "eyepatch" },
    { id: "pipe",         cat: "acc", slot: "mouth", name: "Klasik Pipo",      enName: "Classic Pipe",    price: 110, icon: "pipe" },
    { id: "rose",         cat: "acc", slot: "mouth", name: "Kırmızı Gül",      enName: "Red Rose",        price: 70,  icon: "rose" },
    { id: "watch",        cat: "acc", slot: "wrist", name: "Altın Saat",       enName: "Gold Watch",      price: 130, icon: "watch" },
    { id: "chain",        cat: "acc", slot: "neck",  name: "Altın Zincir",     enName: "Gold Chain",      price: 100, icon: "chain" },
    { id: "earring",      cat: "acc", slot: "ear",   name: "Altın Küpe",       enName: "Gold Earring",    price: 65,  icon: "earring" },
    { id: "backpack",     cat: "acc", slot: "back",  name: "Sırt Çantası",     enName: "Heist Pack",      price: 155, icon: "backpack" },

    // PISTOLS ONLY
    { id: "weapon-none",     cat: "weapon", name: "Boş Pati",      enName: "Empty Paw",      price: 0,   icon: "none" },
    { id: "pistol-classic",  cat: "weapon", name: "Altıpatlar",    enName: "Classic .38",    price: 120, icon: "pistolClassic" },
    { id: "pistol-chrome",   cat: "weapon", name: "Krom 9mm",      enName: "Chrome 9mm",     price: 140, icon: "pistolChrome" },
    { id: "pistol-silenced", cat: "weapon", name: "Susturuculu",   enName: "Silenced 9mm",   price: 160, icon: "pistolSilenced" },
    { id: "pistol-crimson",  cat: "weapon", name: "Kırmızı Mafya", enName: "Crimson Enforcer",price: 185, icon: "pistolCrimson" },
    { id: "pistol-laser",    cat: "weapon", name: "Lazer Tabanca", enName: "Laser Pistol",   price: 210, icon: "pistolLaser" },
    { id: "pistol-gold",     cat: "weapon", name: "Altın Tabanca", enName: "Golden Deagle",  price: 260, icon: "pistolGold" },
  ];

  const ICONS_SVG = {
    none: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="20" stroke="rgba(255,255,255,0.28)" stroke-width="3.5"/><path d="M18 18 46 46" stroke="rgba(255,255,255,0.36)" stroke-width="3.5" stroke-linecap="round"/></svg>`,
    fedora: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="43" rx="25" ry="7" fill="#1e2432" stroke="#4f5b75" stroke-width="1.5"/><path d="M15 41 20 19c1.2-4 5.5-5 12-3 6.5-2 10.8-1 12 3l5 22H15Z" fill="#2e384d"/><path d="M16.5 34.5c9 2.5 22 2.5 31 0l1 5.5c-10 2.5-23 2.5-33 0l1-5.5Z" fill="#f5c63c"/></svg>`,
    beanie: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="14" r="6" fill="#f4f6fa"/><path d="M13 42c0-13 8-23 19-23s19 10 19 23H13Z" fill="#d95634"/><rect x="10" y="39" width="44" height="11" rx="5" fill="#b84123"/><path d="M22 39v11M32 39v11M42 39v11" stroke="#912e16" stroke-width="2"/></svg>`,
    beret: `<svg viewBox="0 0 64 64" fill="none"><path d="M31 19 35 12" stroke="#7d1d2d" stroke-width="4" stroke-linecap="round"/><path d="M10 39c3-14 14-21 26-19 12 2 20 9 18 19-10 5-34 5-44 0Z" fill="#a82a40"/><path d="M14 40c10 4 26 4 36 0" stroke="#681424" stroke-width="4" stroke-linecap="round"/></svg>`,
    cowboy: `<svg viewBox="0 0 64 64" fill="none"><path d="M6 36c6 10 46 10 52 0-8 4-44 4-52 0Z" fill="#8f552e"/><path d="M17 39 21 18c2-2 6-1 11 2 5-3 9-4 11-2l4 21H17Z" fill="#784422"/><path d="M18 33c9 2 19 2 28 0l1 5c-10 2-20 2-30 0l1-5Z" fill="#232732"/><rect x="29" y="33" width="6" height="5" rx="1" fill="#f5c63c"/></svg>`,
    captain: `<svg viewBox="0 0 64 64" fill="none"><path d="M11 28 32 16l21 12-5 12H16l-5-12Z" fill="#f4f6fb"/><rect x="16" y="36" width="32" height="7" fill="#182e61"/><path d="M14 43c8 7 28 7 36 0H14Z" fill="#141b2b"/><circle cx="32" cy="28" r="4.5" fill="#f5c63c"/></svg>`,
    headphones: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 35v-4c0-10 8-18 18-18s18 8 18 18v4" stroke="#44526e" stroke-width="6" stroke-linecap="round"/><rect x="8" y="31" width="11" height="20" rx="5" fill="#252d40" stroke="#f5c63c" stroke-width="2"/><rect x="45" y="31" width="11" height="20" rx="5" fill="#252d40" stroke="#f5c63c" stroke-width="2"/></svg>`,
    tophat: `<svg viewBox="0 0 64 64" fill="none"><ellipse cx="32" cy="49" rx="23" ry="5.5" fill="#252d40" stroke="#4e5b78" stroke-width="1.2"/><path d="M18 47 21 14h22l3 33H18Z" fill="#2f3950"/><path d="M19 38h26l.8 7H18.2l.8-7Z" fill="#d92b3a"/></svg>`,
    crown: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 46 14 20l11 10 7-15 7 15 11-10 4 26H10Z" fill="#f6c945" stroke="#c99316" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="37" r="3.5" fill="#d92b3a"/><circle cx="20" cy="38" r="2.8" fill="#2ad4ff"/><circle cx="44" cy="38" r="2.8" fill="#2ad4ff"/></svg>`,
    bowtie: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 20 30 32 10 44V20Z" fill="#e0323f"/><path d="M54 20 34 32 54 44V20Z" fill="#e0323f"/><circle cx="32" cy="32" r="6.5" fill="#ad1c27"/></svg>`,
    tie: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 14h36l-7 10-11-6-11 6-7-10Z" fill="#f4f6fb"/><path d="M27 18h10l-2 7 4 22-7 8-7-8 4-22-2-7Z" fill="#e0323f"/></svg>`,
    scarf: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="16" width="44" height="15" rx="7.5" fill="#a8283e"/><path d="M36 27h13v24l-6.5-4-6.5 4V27Z" fill="#821c2e"/><path d="M36 45h13" stroke="#f5c63c" stroke-width="2.5"/></svg>`,
    vest: `<svg viewBox="0 0 64 64" fill="none"><path d="M17 12h10l5 9 5-9h10l7 14-6 5v21H16V31l-6-5 7-14Z" fill="#203d7d" stroke="#5b7cc2" stroke-width="1.2"/><path d="M16 48h32v4H16v-4Z" fill="#f5c63c"/><path d="M27 12 32 21 37 12" stroke="#f5c63c" stroke-width="3"/></svg>`,
    leather: `<svg viewBox="0 0 64 64" fill="none"><path d="M16 12h32l8 15-7 5v20H15V32l-7-5 8-15Z" fill="#262c3b" stroke="#5c6882" stroke-width="1.5"/><path d="M22 12 32 26 42 12" fill="#3a4357"/><path d="M34 25v27" stroke="#dce4f0" stroke-width="2.8"/></svg>`,
    coat: `<svg viewBox="0 0 64 64" fill="none"><path d="M16 11h32l7 15-6 4v24H15V30l-6-4 7-15Z" fill="#354057" stroke="#687899" stroke-width="1.3"/><path d="M15 36h34v4H15v-4Z" fill="#181d29"/><circle cx="27" cy="27" r="2.5" fill="#f5c63c"/><circle cx="37" cy="27" r="2.5" fill="#f5c63c"/></svg>`,
    cape: `<svg viewBox="0 0 64 64" fill="none"><path d="M21 15h22l11 38H10L21 15Z" fill="#c72034"/><path d="M19 14c4 4 22 4 26 0" stroke="#f4f6fb" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="18" r="4" fill="#f5c63c"/></svg>`,
    glasses: `<svg viewBox="0 0 64 64" fill="none"><rect x="7" y="23" width="21" height="16" rx="5" fill="#141a26" stroke="#667696" stroke-width="2.2"/><rect x="36" y="23" width="21" height="16" rx="5" fill="#141a26" stroke="#667696" stroke-width="2.2"/><path d="M28 29h8" stroke="#f5c63c" stroke-width="3"/><path d="M12 27 18 35" stroke="rgba(255,255,255,0.28)" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    round: `<svg viewBox="0 0 64 64" fill="none"><circle cx="19" cy="32" r="11" fill="rgba(160,220,255,0.18)" stroke="#f5c63c" stroke-width="3"/><circle cx="45" cy="32" r="11" fill="rgba(160,220,255,0.18)" stroke="#f5c63c" stroke-width="3"/><path d="M30 32h4" stroke="#f5c63c" stroke-width="3"/></svg>`,
    monocle: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="26" r="13" fill="rgba(160,225,255,0.22)" stroke="#f5c63c" stroke-width="3.5"/><path d="M45 27c2 10 0 20-7 27" stroke="#f5c63c" stroke-width="2.5" stroke-dasharray="3 3" stroke-linecap="round"/></svg>`,
    eyepatch: `<svg viewBox="0 0 64 64" fill="none"><path d="M8 20 56 42" stroke="#455069" stroke-width="4.5" stroke-linecap="round"/><path d="M18 24h18v11c0 5-4 9-9 9s-9-4-9-9V24Z" fill="#232938" stroke="#6a7794" stroke-width="1.5"/></svg>`,
    pipe: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 26c11 0 14 17 25 17h6c5 0 9-4 9-9v-8H38v10" stroke="#995329" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 26c8 0 11 7 15 12" stroke="#2f3647" stroke-width="5" stroke-linecap="round"/><ellipse cx="44" cy="25" rx="6" ry="2.5" fill="#ff7326"/></svg>`,
    rose: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 50 38 26" stroke="#34a853" stroke-width="4" stroke-linecap="round"/><path d="M24 40c2 5 7 6 10 3" stroke="#34a853" stroke-width="3.5" stroke-linecap="round"/><circle cx="43" cy="21" r="10" fill="#e62e3d"/><path d="M39 20c2-3 7-3 8 1-2 3-7 3-8-1Z" fill="#ff7a86"/></svg>`,
    watch: `<svg viewBox="0 0 64 64" fill="none"><rect x="24" y="8" width="16" height="48" rx="4" fill="#d9a124"/><circle cx="32" cy="32" r="14" fill="#f6c945" stroke="#9a6b06" stroke-width="2"/><circle cx="32" cy="32" r="10" fill="#f5f7fb"/><path d="M32 25v7l5 3" stroke="#1c2230" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    chain: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 15c0 17 8 28 18 28s18-11 18-28" stroke="#f6c945" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 4"/><circle cx="32" cy="46" r="8" fill="#f6c945" stroke="#a67208" stroke-width="2"/></svg>`,
    earring: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="34" r="15" stroke="#f6c945" stroke-width="6"/><path d="M32 13v8" stroke="#f6c945" stroke-width="4" stroke-linecap="round"/></svg>`,
    backpack: `<svg viewBox="0 0 64 64" fill="none"><path d="M23 19v-5a9 9 0 0 1 18 0v5" stroke="#5c6985" stroke-width="4"/><rect x="14" y="18" width="36" height="36" rx="8" fill="#915730"/><rect x="20" y="34" width="24" height="14" rx="4" fill="#6b3e1f"/><rect x="29" y="32" width="6" height="6" rx="1.5" fill="#f5c63c"/></svg>`,
    pistolClassic: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 22h36v9H25l-5 20H10l5-20h-5v-9Z" fill="#63738f" stroke="#b6c6e0" stroke-width="1.6" stroke-linejoin="round"/><rect x="23" y="22" width="12" height="10" rx="2.5" fill="#dce5f2"/><path d="M15 31h9l-4 20h-9l4-20Z" fill="#9c5a2c" stroke="#d4935d" stroke-width="1.2"/><rect x="44" y="23" width="12" height="6" rx="1.5" fill="#4c5a73" stroke="#9eb0cf" stroke-width="1.2"/></svg>`,
    pistolChrome: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 20h42v11H27l-4 21H13l4-21h-7V20Z" fill="#e6eef8" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 31h10l-4 21h-9l3-21Z" fill="#3a4559" stroke="#8595b0" stroke-width="1.2"/><path d="M14 25h34" stroke="#93a4bd" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    pistolSilenced: `<svg viewBox="0 0 64 64" fill="none"><rect x="37" y="22" width="21" height="7" rx="2.5" fill="#525f78" stroke="#a6b5cf" stroke-width="1.4"/><path d="M7 20h31v11H22l-4 21H9l4-21H7V20Z" fill="#343d52" stroke="#8b9ab8" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 31h9l-3.5 21H9l3-21Z" fill="#4a556e"/></svg>`,
    pistolCrimson: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 20h42v11H27l-4 21H13l4-21h-7V20Z" fill="#e03542" stroke="#ff8a93" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 31h10l-4 21h-9l3-21Z" fill="#2e3545" stroke="#7d8ba6" stroke-width="1.2"/><path d="M14 25h34" stroke="#f7d046" stroke-width="3" stroke-linecap="round"/></svg>`,
    pistolLaser: `<svg viewBox="0 0 64 64" fill="none"><path d="M9 19h37l8 6-8 6H25l-4 21H11l4-21H9V19Z" fill="#364f82" stroke="#7cb4ff" stroke-width="1.5" stroke-linejoin="round"/><rect x="17" y="23" width="24" height="5" rx="2.5" fill="#36e2ff"/><circle cx="53" cy="25" r="4" fill="#9cf5ff"/></svg>`,
    pistolGold: `<svg viewBox="0 0 64 64" fill="none"><path d="M10 20h42v11H27l-4 21H13l4-21h-7V20Z" fill="#ffd24c" stroke="#fff0a6" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 31h10l-4 21h-9l3-21Z" fill="#f7f1e3" stroke="#d4b885" stroke-width="1.2"/><path d="M15 25h32" stroke="#c98e0e" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  };

  const defaultAccount = {
    name: "Batu",
    coins: 350,
    fur: "tabby",
    owned: ["hat-none", "outfit-none", "weapon-none"],
    equipped: {
      hat: "hat-none",
      outfit: "outfit-none",
      weapon: "weapon-none",
      acc: [],
    },
    rewardedGames: [],
  };

  function loadAccount() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultAccount));
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(defaultAccount)),
        ...parsed,
        equipped: {
          ...JSON.parse(JSON.stringify(defaultAccount.equipped)),
          ...(parsed.equipped || {}),
        },
      };
    } catch {
      return JSON.parse(JSON.stringify(defaultAccount));
    }
  }

  const account = loadAccount();
  function saveAccount() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    } catch {}
  }

  const ui = {
    panelMode: "shop",
    category: "hat",
    previewItemId: null,
  };

  /* =========================================================
     3D TURNTABLE STUDIO (USES UNIFIED window.PatiCat3D!)
     ========================================================= */
  let threeReady = false;
  let renderer, scene, camera, hostEl;
  let catRoot = null;
  let catRig = null;
  let targetRotY = -0.26;
  let currentRotY = -0.26;
  let targetRightArmX = 0;
  let targetLeftArmX = 0;
  let currentRightArmX = 0;
  let currentLeftArmX = 0;
  let isDragging = false;
  let lastPointerX = 0;

  function getEffectiveCosmetics() {
    const eff = {
      fur: account.fur || "tabby",
      hat: account.equipped.hat || "hat-none",
      outfit: account.equipped.outfit || "outfit-none",
      weapon: account.equipped.weapon || "weapon-none",
      acc: [...(account.equipped.acc || [])],
    };
    if (ui.previewItemId) {
      const item = COSMETICS.find((c) => c.id === ui.previewItemId);
      if (item) {
        if (item.cat === "hat") eff.hat = item.id;
        else if (item.cat === "outfit") eff.outfit = item.id;
        else if (item.cat === "weapon") eff.weapon = item.id;
        else if (item.cat === "acc") {
          if (item.slot) {
            eff.acc = eff.acc.filter((id) => COSMETICS.find((x) => x.id === id)?.slot !== item.slot);
          }
          if (!eff.acc.includes(item.id)) eff.acc.push(item.id);
        }
      }
    }
    return eff;
  }

  function rebuildStudioCat() {
    if (!threeReady || !catRoot || !window.PatiCat3D) return;
    const THREE = window.THREE;

    while (catRoot.children.length > 0) {
      const child = catRoot.children.pop();
      child.traverse((obj) => {
        if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.shared)) {
          obj.geometry.dispose();
        }
      });
    }

    const eff = getEffectiveCosmetics();
    const avatarId = (CAT_COATS[eff.fur] || CAT_COATS.tabby).avatarId;
    catRig = window.PatiCat3D.createMafiaCat(THREE, {
      avatarId,
      cosmetics: eff,
      mode: "studio",
    });
    catRig.root.scale.setScalar(0.62);
    catRoot.add(catRig.root);

    const holdingPistol = eff.weapon && eff.weapon !== "weapon-none";
    targetRightArmX = holdingPistol ? -1.24 : 0.0;
    const showingWatch = ui.previewItemId === "watch";
    targetLeftArmX = showingWatch ? -0.92 : 0.0;

    if (catRig.rightArmGroup) catRig.rightArmGroup.rotation.x = currentRightArmX;
    if (catRig.leftArmGroup) catRig.leftArmGroup.rotation.x = currentLeftArmX;
  }

  function init3D() {
    if (threeReady || typeof window.THREE === "undefined" || !window.PatiCat3D) return;
    hostEl = document.getElementById("char3dHost");
    if (!hostEl) return;
    const THREE = window.THREE;
    const width = hostEl.clientWidth || 500;
    const height = hostEl.clientHeight || 540;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 1.50, 5.85);
    camera.lookAt(0, 1.18, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(width, height);
    if (THREE.SRGBColorSpace && "outputColorSpace" in renderer) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    hostEl.innerHTML = "";
    hostEl.appendChild(renderer.domElement);

    // Moody Liar's Bar Noir 3-point studio lighting (deep contrast, warm amber key + cool rim)
    scene.add(new THREE.HemisphereLight(0xcfd8ef, 0x0b1224, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffe6bd, 1.75);
    keyLight.position.set(2.8, 5.2, 4.4);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x4ac8ff, 1.05);
    rimCyan.position.set(-4.2, 3.6, -3.2);
    scene.add(rimCyan);

    const rimWarm = new THREE.DirectionalLight(0xff6b42, 0.75);
    rimWarm.position.set(3.4, 2.2, -2.8);
    scene.add(rimWarm);

    // Glowing Turntable Pedestal
    const pedGroup = new THREE.Group();
    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.14, 0.22, 48),
      new THREE.MeshStandardMaterial({ color: 0x122044, roughness: 0.42, metalness: 0.24 })
    );
    baseMesh.position.y = 0.11;
    pedGroup.add(baseMesh);

    const feltTop = new THREE.Mesh(
      new THREE.CircleGeometry(1.01, 48),
      new THREE.MeshStandardMaterial({ color: 0x0b3b26, roughness: 0.85 })
    );
    feltTop.rotation.x = -Math.PI / 2;
    feltTop.position.y = 0.222;
    pedGroup.add(feltTop);

    const rimMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.03, 0.025, 16, 64),
      new THREE.MeshStandardMaterial({ color: 0xf5cf46, roughness: 0.22, metalness: 0.86 })
    );
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.22;
    pedGroup.add(rimMesh);

    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 32),
      new THREE.MeshBasicMaterial({ color: 0x050a18, transparent: true, opacity: 0.42 })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.225;
    pedGroup.add(contactShadow);
    scene.add(pedGroup);

    catRoot = new THREE.Group();
    catRoot.position.y = 0.225;
    scene.add(catRoot);

    threeReady = true;
    rebuildStudioCat();

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastPointerX = e.clientX;
      dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      targetRotY += dx * 0.012;
    });
    dom.addEventListener("pointerup", () => { isDragging = false; });
    dom.addEventListener("pointercancel", () => { isDragging = false; });

    window.addEventListener("resize", resize3D);

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      // Pause studio 3D rendering completely when lobby/menu is hidden (e.g., while playing 3D game!)
      if (document.hidden || !hostEl || hostEl.offsetParent === null) return;
      const t = clock.getElapsedTime();
      currentRotY += (targetRotY - currentRotY) * 0.12;
      currentRightArmX += (targetRightArmX - currentRightArmX) * 0.14;
      currentLeftArmX += (targetLeftArmX - currentLeftArmX) * 0.14;

      if (catRoot) {
        catRoot.rotation.y = currentRotY;
        catRoot.position.y = 0.225 + Math.sin(t * 2.0) * 0.008;
      }
      if (catRig) {
        if (catRig.headGroup) catRig.headGroup.rotation.z = Math.sin(t * 1.3) * 0.022;
        if (catRig.tailPivot) {
          catRig.tailPivot.rotation.y = Math.sin(t * 2.2) * 0.18;
          catRig.tailPivot.rotation.z = Math.sin(t * 1.5) * 0.07;
        }
        if (catRig.rightArmGroup) catRig.rightArmGroup.rotation.x = currentRightArmX;
        if (catRig.leftArmGroup) catRig.leftArmGroup.rotation.x = currentLeftArmX;
      }

      renderer.render(scene, camera);
    }
    animate();
  }

  function resize3D() {
    if (!threeReady || !hostEl) return;
    if (!hostEl.clientWidth || !hostEl.clientHeight) return;
    camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
  }

  /* =========================================================
     SHOP UI & ACCOUNT SYNC
     ========================================================= */
  let onAccountChangeCb = null;

  function syncCoinDisplays() {
    document.querySelectorAll("[data-pati-coins]").forEach((el) => {
      el.textContent = account.coins;
    });
    const nameHud = document.getElementById("hud-player-name");
    const avHud = document.getElementById("hud-avatar-letter");
    const nameInput = document.getElementById("input-name");
    if (nameHud) nameHud.textContent = account.name;
    if (avHud) avHud.textContent = (account.name || "B").charAt(0).toUpperCase();
    if (nameInput && document.activeElement !== nameInput) nameInput.value = account.name;
    document.querySelectorAll(".fur-dot").forEach((d) => {
      d.classList.toggle("active", d.dataset.fur === account.fur);
    });
  }

  function isEquipped(item) {
    if (item.cat === "hat") return account.equipped.hat === item.id;
    if (item.cat === "outfit") return account.equipped.outfit === item.id;
    if (item.cat === "weapon") return (account.equipped.weapon || "weapon-none") === item.id;
    return (account.equipped.acc || []).includes(item.id);
  }

  function toggleEquip(item) {
    if (item.cat === "hat") account.equipped.hat = item.id;
    else if (item.cat === "outfit") account.equipped.outfit = item.id;
    else if (item.cat === "weapon") account.equipped.weapon = item.id;
    else if (item.cat === "acc") {
      const idx = account.equipped.acc.indexOf(item.id);
      if (idx >= 0) account.equipped.acc.splice(idx, 1);
      else {
        if (item.slot) {
          account.equipped.acc = account.equipped.acc.filter((id) => COSMETICS.find((x) => x.id === id)?.slot !== item.slot);
        }
        account.equipped.acc.push(item.id);
      }
    }
    ui.previewItemId = null;
    saveAccount();
    rebuildStudioCat();
    renderShop();
    if (onAccountChangeCb) onAccountChangeCb();
  }

  function renderShop() {
    const grid = document.getElementById("cosmeticsGrid");
    const buyBar = document.getElementById("buyBar");
    const previewBanner = document.getElementById("previewBanner");
    if (!grid) return;

    let list = COSMETICS.filter((c) => c.cat === ui.category);
    if (ui.panelMode === "wardrobe") {
      list = list.filter((c) => account.owned.includes(c.id));
    }

    if (list.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:28px 14px;text-align:center;color:var(--aso-text-muted);font-size:13.5px;">Bu kategoride henüz eşyan yok.</div>`;
    } else {
      grid.innerHTML = list
        .map((item) => {
          const owned = account.owned.includes(item.id);
          const equipped = isEquipped(item);
          const previewing = ui.previewItemId === item.id;

          let topStatus = "";
          if (equipped) {
            topStatus = `<span class="item-badge-dot" aria-label="Takılı"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>`;
          } else if (owned) {
            topStatus = `<span class="item-owned-dot" aria-label="Sahipsin"></span>`;
          }

          const bottomChip = owned
            ? `<span style="height:22px;display:inline-flex;align-items:center;font-size:11px;font-weight:700;color:${equipped ? "#45d483" : "rgba(190,206,240,0.45)"};">${equipped ? "✓" : "—"}</span>`
            : `<span class="price-tag"><svg class="paw-coin-svg" width="14" height="14"><use href="#icon-paw-coin" /></svg>${item.price}</span>`;

          return `
            <button class="item-card ${equipped ? "equipped" : ""} ${previewing ? "previewing" : ""}" data-item-id="${item.id}" title="${item.name}" aria-label="${item.name}" type="button">
              ${topStatus}
              <div class="item-art">${ICONS_SVG[item.icon] || ICONS_SVG.none}</div>
              ${bottomChip}
            </button>
          `;
        })
        .join("");

      grid.querySelectorAll(".item-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = COSMETICS.find((c) => c.id === btn.dataset.itemId);
          if (!item) return;
          if (window.patiAudio) window.patiAudio.playTick();
          if (account.owned.includes(item.id)) {
            toggleEquip(item);
          } else {
            ui.previewItemId = ui.previewItemId === item.id ? null : item.id;
            if (ui.previewItemId === "backpack" || ui.previewItemId === "cape") targetRotY = 2.65;
            else if (ui.previewItemId === "watch" || ui.previewItemId === "earring") targetRotY = 0.65;
            else if (item.cat === "weapon") targetRotY = -0.52;
            else if (ui.previewItemId) targetRotY = -0.26;
            rebuildStudioCat();
            renderShop();
          }
        });
      });
    }

    const previewItem = ui.previewItemId ? COSMETICS.find((c) => c.id === ui.previewItemId) : null;
    if (previewItem && !account.owned.includes(previewItem.id)) {
      if (buyBar) buyBar.classList.add("visible");
      if (previewBanner) previewBanner.classList.add("visible");
      const bText = document.getElementById("previewBannerText");
      const bTitle = document.getElementById("buyItemTitle");
      const bPrice = document.getElementById("buyItemPrice");
      const bHint = document.getElementById("buyItemHint");
      const bBtn = document.getElementById("buyConfirmBtn");
      if (bText) bText.textContent = itemDisplayName(previewItem);
      if (bTitle) bTitle.textContent = itemDisplayName(previewItem);
      if (bPrice) bPrice.textContent = previewItem.price;
      const canAfford = account.coins >= previewItem.price;
      if (bBtn) bBtn.disabled = !canAfford;
      if (bHint) {
        bHint.textContent = canAfford
          ? (window.BatuI18n ? window.BatuI18n.t("buy_hint_ok", "Added to your account & visible in every room") : "Added to your account")
          : `${previewItem.price - account.coins} ${window.BatuI18n ? window.BatuI18n.t("buy_hint_need", "more Paw Coins needed") : "more Paw Coins needed"}`;
      }
    } else {
      if (buyBar) buyBar.classList.remove("visible");
      if (previewBanner) previewBanner.classList.remove("visible");
    }
  }

  function wireStudioUI(onAccountChange) {
    onAccountChangeCb = onAccountChange || null;
    syncCoinDisplays();
    renderShop();

    document.querySelectorAll(".fur-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        account.fur = dot.dataset.fur;
        saveAccount();
        syncCoinDisplays();
        rebuildStudioCat();
        if (window.patiAudio) window.patiAudio.playTick();
        if (onAccountChangeCb) onAccountChangeCb();
      });
    });

    const nameInput = document.getElementById("input-name");
    if (nameInput) {
      nameInput.value = account.name;
      nameInput.addEventListener("input", (e) => {
        account.name = e.target.value.trim() || "Batu";
        saveAccount();
        syncCoinDisplays();
        if (onAccountChangeCb) onAccountChangeCb();
      });
    }

    document.querySelectorAll(".mode-switch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.panelMode = btn.dataset.panelMode;
        ui.previewItemId = null;
        document.querySelectorAll(".mode-switch-btn").forEach((b) => b.classList.toggle("active", b === btn));
        if (window.patiAudio) window.patiAudio.playTick();
        rebuildStudioCat();
        renderShop();
      });
    });

    document.querySelectorAll(".cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.category = btn.dataset.cat;
        ui.previewItemId = null;
        document.querySelectorAll(".cat-btn").forEach((b) => b.classList.toggle("active", b === btn));
        if (window.patiAudio) window.patiAudio.playTick();
        rebuildStudioCat();
        renderShop();
      });
    });

    const clearBtn = document.getElementById("clearPreviewBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        ui.previewItemId = null;
        rebuildStudioCat();
        renderShop();
      });
    }

    const buyBtn = document.getElementById("buyConfirmBtn");
    if (buyBtn) {
      buyBtn.addEventListener("click", () => {
        const item = COSMETICS.find((c) => c.id === ui.previewItemId);
        if (!item || account.owned.includes(item.id) || account.coins < item.price) return;
        account.coins -= item.price;
        account.owned.push(item.id);
        toggleEquip(item);
        syncCoinDisplays();
        if (window.patiAudio) window.patiAudio.playCoin();
        if (typeof window.showToast === "function") {
          window.showToast(isTrLang() ? `${itemDisplayName(item)} alındı ve takıldı!` : `${itemDisplayName(item)} purchased & equipped!`);
        }
      });
    }
  }

  function awardMatchCoins(matchKey, didWin) {
    if (!matchKey) return 0;
    account.rewardedGames = account.rewardedGames || [];
    if (account.rewardedGames.includes(matchKey)) return 0;
    const reward = didWin ? 100 : 50;
    account.coins += reward;
    account.rewardedGames.push(matchKey);
    if (account.rewardedGames.length > 40) {
      account.rewardedGames = account.rewardedGames.slice(-40);
    }
    saveAccount();
    syncCoinDisplays();
    renderShop();
    document.querySelectorAll(".coin-pill").forEach((p) => {
      p.classList.add("bump");
      setTimeout(() => p.classList.remove("bump"), 350);
    });
    return reward;
  }

  function getCosmeticsPayload() {
    return {
      fur: account.fur,
      hat: account.equipped.hat || "hat-none",
      outfit: account.equipped.outfit || "outfit-none",
      weapon: account.equipped.weapon || "weapon-none",
      acc: [...(account.equipped.acc || [])],
    };
  }

  function getAvatarIdForFur() {
    return (CAT_COATS[account.fur] || CAT_COATS.tabby).avatarId;
  }

  function getSummaryText() {
    const coatObj = CAT_COATS[account.fur] || CAT_COATS.tabby;
    const coat = isTrLang() ? coatObj.label : coatObj.enLabel;
    const parts = [coat];
    if (account.equipped.hat && account.equipped.hat !== "hat-none") {
      const it = COSMETICS.find((c) => c.id === account.equipped.hat);
      if (it) parts.push(itemDisplayName(it));
    }
    if (account.equipped.outfit && account.equipped.outfit !== "outfit-none") {
      const it = COSMETICS.find((c) => c.id === account.equipped.outfit);
      if (it) parts.push(itemDisplayName(it));
    }
    if (account.equipped.weapon && account.equipped.weapon !== "weapon-none") {
      const it = COSMETICS.find((c) => c.id === account.equipped.weapon);
      if (it) parts.push(itemDisplayName(it));
    }
    (account.equipped.acc || []).forEach((id) => {
      const it = COSMETICS.find((c) => c.id === id);
      if (it) parts.push(itemDisplayName(it));
    });
    return parts.join(" · ");
  }

  function openShopTab() {
    ui.panelMode = "shop";
    document.querySelectorAll(".mode-switch-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.panelMode === "shop");
    });
    renderShop();
  }

  window.AsoStudio = {
    CAT_COATS,
    COSMETICS,
    account,
    wireStudioUI,
    activate3D() {
      requestAnimationFrame(() => {
        init3D();
        resize3D();
        rebuildStudioCat();
        renderShop();
      });
    },
    getCosmeticsPayload,
    getAvatarIdForFur,
    getSummaryText,
    awardMatchCoins,
    syncCoinDisplays,
    openShopTab,
    hasUnboughtPreview() {
      return Boolean(ui.previewItemId && !account.owned.includes(ui.previewItemId));
    },
    getPreviewItemName() {
      const it = COSMETICS.find((c) => c.id === ui.previewItemId);
      return it ? itemDisplayName(it) : "";
    },
    refreshLang() {
      renderShop();
    },
  };
})();
