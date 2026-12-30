/**
 * BATU BOARD — Bilingual i18n Engine (Default: English "en", Toggleable: Turkish "tr")
 * Stores language, graphics quality, and audio preferences cleanly in localStorage.
 */
(function () {
  "use strict";

  const STORAGE_LANG = "batu_lang_v1";
  const STORAGE_PERF = "batu_gfx_perf_v1";

  const DICT = {
    en: {
      // Home Navigation & Header
      nav_game: "GAME",
      nav_character: "CHARACTER",
      nav_table: "TABLE",
      join_with_code: "Join Code",
      settings_btn: "Settings",
      made_by_batu: "BATU ORIGINAL",
      play_now: "PLAY",
      customize_cat: "CUSTOMIZE",
      players_meta: "4–8 Players",
      duration_meta: "10–15 Min",
      genre_pm: "CA$H 'N GUNS · BLUFF",
      title_pm: "PAW MAFIA",
      desc_pm: "8 rounds, 64 loot cards, 3 live bullets, 5 bluffs. Aim your revolver, test your nerve, and walk away the richest cat at the table!",
      genre_hp: "BOARD · MONOPOLY",
      title_hp: "HAVPOLY",
      desc_hp: "Roll dice, buy districts, build doghouses, and bankrupt every rival paw on the board.",
      coming_soon: "COMING SOON",

      // Settings Modal
      settings_title: "SETTINGS",
      settings_language: "Language",
      settings_lang_en: "English (Default)",
      settings_lang_tr: "Türkçe",
      settings_graphics: "Graphics & FPS",
      settings_gfx_high: "High (Shaders + Neon)",
      settings_gfx_perf: "Max FPS (Fast)",
      settings_camera: "Default Camera",
      settings_cam_fps: "First Person (FPS)",
      settings_cam_table: "Table Overview",
      settings_sound: "Sound Effects",
      settings_close: "Done",

      // Character & Lobby
      create_room: "Create Room",
      join_room: "Join Room",
      player_name_ph: "Your Name",
      room_code_ph: "Room Code",
      add_bot: "+ Add Bot",
      start_game: "Start Game",
      leave_room: "Leave",
      lobby_waiting: "Waiting for host to start...",
      special_powers_label: "Special Role Cards",
      king_throne_badge: "🏆 Royal Throne",
      host_badge: "👑 Host",
      bot_badge: "🤖 Bot",
      you_badge: "You",
      kick_btn: "Kick",

      // In-Game Bare Phase Banners (Bold White Text, Zero Box!)
      phase_CHOOSE_BULLET: "CHOOSE BULLET",
      phase_HUSTLER_SWAP: "HUSTLER SWAP",
      phase_HOLD_UP: "HOLD UP — AIM",
      phase_KID_AIM: "THE KID — AIM",
      phase_CUNNING_SWAP: "CUNNING SWAP",
      phase_GODFATHER_PRIVILEGE: "BOSS CAT ORDER",
      phase_COURAGE: "STAY OR DUCK",
      phase_SMART_SWAP: "SMART SWAP",
      phase_SHOOTOUT_REVEAL: "SHOOTOUT",
      phase_DICTATOR_BAN: "DICTATOR BAN",
      phase_LOOT_SHARE: "LOOT SHARE",
      phase_GAME_OVER: "GAME OVER",

      // Minimalist Rival Status
      status_dead: "DEAD",
      status_shot: "SHOT",
      status_ducked: "DUCKED",
      status_ready: "READY",
      status_locked: "AIMED",
      status_picked: "PICKED",
      status_picking: "LOOTING",

      // Action Buttons & Controls
      btn_stay: "STAY",
      btn_duck: "DUCK",
      btn_skip: "SKIP",
      btn_confirm: "CONFIRM",
      btn_rematch: "BACK TO LOBBY",
      btn_yes: "YES",
      btn_no: "NO",
      btn_fps: "FPS",
      btn_table: "TABLE",
      round_short: "ROUND",
      stash_title: "My Stash",
      log_title: "Log",

      // 3D Table Cards
      card_role_banner: "SPECIAL ROLE",
      card_bang_sub: "LIVE ROUND",
      card_click_sub: "BLANK BLUFF",
      card_boss_title: "BOSS CAT",
      card_boss_sub: "★ MAJOR ★",
      card_back_sub: "PAW MAFIA",
    },
    tr: {
      // Home Navigation & Header
      nav_game: "OYUN",
      nav_character: "KARAKTER",
      nav_table: "MASA",
      join_with_code: "Kodla Katıl",
      settings_btn: "Ayarlar",
      made_by_batu: "BATU YAPIMI",
      play_now: "OYNA",
      customize_cat: "ÖZELLEŞTİR",
      players_meta: "4–8 Oyuncu",
      duration_meta: "10–15 Dk",
      genre_pm: "CA$H 'N GUNS · BLÖF",
      title_pm: "PATİ MAFYASI",
      desc_pm: "8 tur, 64 ganimet kartı, 3 dolu mermi, 5 blöf. Silahını doğrult, cesaretini test et, masadan en zengin kedi olarak kalk!",
      genre_hp: "MASA · MONOPOLY",
      title_hp: "HAVPOLY",
      desc_hp: "Zar at, semtleri satın al, kulübe dik ve masadaki tüm rakipleri iflas ettir.",
      coming_soon: "YAKINDA",

      // Settings Modal
      settings_title: "AYARLAR",
      settings_language: "Dil / Language",
      settings_lang_en: "English (Varsayılan)",
      settings_lang_tr: "Türkçe",
      settings_graphics: "Grafik & FPS",
      settings_gfx_high: "Yüksek (Shader + Neon)",
      settings_gfx_perf: "Maksimum FPS (Hızlı)",
      settings_camera: "Varsayılan Kamera",
      settings_cam_fps: "Birinci Şahıs (FPS)",
      settings_cam_table: "Masa Görünümü",
      settings_sound: "Ses Efektleri",
      settings_close: "Tamam",

      // Character & Lobby
      create_room: "Oda Kur",
      join_room: "Odaya Katıl",
      player_name_ph: "Oyuncu Adın",
      room_code_ph: "Oda Kodu",
      add_bot: "+ Bot Ekle",
      start_game: "Oyunu Başlat",
      leave_room: "Ayrıl",
      lobby_waiting: "Oda kurucusu oyunu başlatıyor...",
      special_powers_label: "Özel Rol Kartları",
      king_throne_badge: "🏆 Kral Koltuğu",
      host_badge: "👑 Kurucu",
      bot_badge: "🤖 Bot",
      you_badge: "Sen",
      kick_btn: "Çıkar",

      // In-Game Bare Phase Banners (Bold White Text, Zero Box!)
      phase_CHOOSE_BULLET: "MERMİ SEÇ",
      phase_HUSTLER_SWAP: "ÜÇKAĞITÇI TAKASI",
      phase_HOLD_UP: "NİŞAN AL",
      phase_KID_AIM: "ÇIRAK NİŞAN",
      phase_CUNNING_SWAP: "KURNAZ DEĞİŞİM",
      phase_GODFATHER_PRIVILEGE: "BAŞKEDİ EMRİ",
      phase_COURAGE: "CESARET TESTİ",
      phase_SMART_SWAP: "AKILLI DEĞİŞİM",
      phase_SHOOTOUT_REVEAL: "ÇATIŞMA",
      phase_DICTATOR_BAN: "DİKTATÖR YASAĞI",
      phase_LOOT_SHARE: "GANİMET PAYLAŞIMI",
      phase_GAME_OVER: "OYUN BİTTİ",

      // Minimalist Rival Status
      status_dead: "ÖLDÜ",
      status_shot: "VURULDU",
      status_ducked: "EĞİLDİ",
      status_ready: "HAZIR",
      status_locked: "KİLİTLİ",
      status_picked: "SEÇTİ",
      status_picking: "SEÇİYOR",

      // Action Buttons & Controls
      btn_stay: "AYAKTA KAL",
      btn_duck: "EĞİL",
      btn_skip: "PAS GEÇ",
      btn_confirm: "ONAYLA",
      btn_rematch: "LOBİYE DÖN",
      btn_yes: "EVET",
      btn_no: "HAYIR",
      btn_fps: "FPS",
      btn_table: "MASA",
      round_short: "TUR",
      stash_title: "Ganimetlerim",
      log_title: "Günlük",

      // 3D Table Cards
      card_role_banner: "ÖZEL ROL KARTI",
      card_bang_sub: "DOLU MERMİ",
      card_click_sub: "BOŞ BLÖF",
      card_boss_title: "BAŞKEDİ",
      card_boss_sub: "★ MAJOR ★",
      card_back_sub: "PATİ MAFYASI",
    },
  };

  // English translations for Special Role Cards (mapped by power.id)
  const POWER_EN = {
    greedy: { name: "THE GREEDY", desc: "Take 2 loot cards on your first pick during Loot Share, then sit out the rest of that round." },
    collector: { name: "THE COLLECTOR", desc: "Counts as +1 extra Painting toward your painting set bonus at the end of the game." },
    hustler: { name: "THE HUSTLER", desc: "Before Hold Up, you may swap 1 secret card from your hand with another player." },
    cunning: { name: "THE CUNNING", desc: "After aiming, you may secretly swap your played bullet card with another card from your hand." },
    kid: { name: "THE KID", desc: "Wait until everyone else locks their aim, then pick your target last!" },
    lucky_man: { name: "LUCKY PAW", desc: "If hit by 2 or more BANG! shots in the same round, you take ZERO wounds and stay standing!" },
    doctor: { name: "THE VET", desc: "Whenever you take a wound and drop, or duck safely, heal 1 wound immediately." },
    vulture: { name: "THE VULTURE", desc: "Whenever another cat is eliminated, steal 2 random loot cards from their stash." },
    smart: { name: "THE SMART", desc: "After the Courage test, you may swap your played bullet card with one from your hand." },
    dictator: { name: "THE DICTATOR", desc: "During Loot Share, ban 1 loot category for the next player's pick." },
    junk_dealer: { name: "JUNK DEALER", desc: "Once per round during Loot Share, trade a picked loot card for a random future loot card." },
    good_friend: { name: "GOOD FRIEND", desc: "Whenever another cat reloads with an Ammo Clip, you also reload 1 discarded BANG!." },
    stealthy: { name: "THE STEALTHY", desc: "When you duck during Courage, secretly pocket a $10,000 bill from the center if available." },
    bodyguard: { name: "BODYGUARD", desc: "Start with extra protection and priority during shootouts." },
    boss: { name: "THE BOSS", desc: "You start the game as Boss Cat with redirect and first-pick priority." },
  };

  let _lang = (localStorage.getItem(STORAGE_LANG) || "en").toLowerCase();
  if (_lang !== "en" && _lang !== "tr") _lang = "en";

  let _perfMode = localStorage.getItem(STORAGE_PERF) === "perf" ? "perf" : "high";
  const _listeners = new Set();

  function getLang() {
    return _lang;
  }

  function t(key, fallback = "") {
    const tbl = DICT[_lang] || DICT.en;
    return tbl[key] !== undefined ? tbl[key] : DICT.en[key] !== undefined ? DICT.en[key] : fallback || key;
  }

  function translatePower(power) {
    if (!power) return null;
    if (_lang === "tr") return power;
    const en = POWER_EN[power.id];
    if (!en) {
      return {
        ...power,
        name: power.en_name || power.name,
      };
    }
    return {
      ...power,
      name: en.name,
      description: en.desc,
    };
  }

  function applyDOM() {
    document.documentElement.lang = _lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k, el.textContent);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      if (k) el.setAttribute("placeholder", t(k, el.getAttribute("placeholder") || ""));
    });
  }

  function setLang(next) {
    const normalized = next === "tr" ? "tr" : "en";
    _lang = normalized;
    localStorage.setItem(STORAGE_LANG, _lang);
    applyDOM();
    if (window.PatiTableProps3D && window.PatiTableProps3D.clearCaches) {
      window.PatiTableProps3D.clearCaches();
    }
    _listeners.forEach((fn) => {
      try { fn(_lang); } catch (_) {}
    });
  }

  function getPerfMode() {
    return _perfMode;
  }

  function setPerfMode(mode) {
    _perfMode = mode === "perf" ? "perf" : "high";
    localStorage.setItem(STORAGE_PERF, _perfMode);
    _listeners.forEach((fn) => {
      try { fn(_lang, _perfMode); } catch (_) {}
    });
  }

  function onChange(fn) {
    _listeners.add(fn);
  }

  window.BatuI18n = {
    getLang,
    setLang,
    t,
    translatePower,
    applyDOM,
    getPerfMode,
    setPerfMode,
    onChange,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyDOM);
  } else {
    applyDOM();
  }
})();
