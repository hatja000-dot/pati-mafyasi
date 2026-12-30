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
      continue_btn: "CONTINUE",
      customize_cat: "CUSTOMIZE",
      players_meta: "4–8 Players",
      players_suffix: "Players",
      duration_meta: "10–15 Min",
      genre_pm: "CA$H 'N GUNS · BLUFF & DEDUCTION",
      title_pm: "PAW MAFIA",
      desc_pm: "8 rounds, 64 loot cards, 3 live bullets, 5 bluffs. Aim your revolver, test your nerve, and walk away the richest cat at the table!",
      genre_hp: "MONOPOLY · PROPERTY & BONES",
      title_hp: "HAVPOLY",
      desc_hp: "Roll dice across 40 dog districts, buy streets & leash lines, build doghouses, and bankrupt every rival paw!",
      tag_bluff: "BLUFF",
      tag_trade: "TRADE",
      tag_race: "RACE",
      tag_party: "PARTY",
      soon_badge: "SOON",
      coming_soon: "COMING SOON",
      title_pr: "PAW RACING",
      genre_pr: "ARCADE KART RACING",
      desc_pr: "Turbo-drift neon tracks, fire bone rockets, and cross the finish line first.",
      title_bh: "BONE HUNT",
      genre_bh: "CHAOTIC PARTY ARENA",
      desc_bh: "Leap across floating obstacle courses, bump rivals, and grab the golden bone chest.",

      // Step 2: Character & Shop
      fur_label: "Fur",
      your_name_label: "NAME",
      nickname_ph: "Nickname",
      close_btn: "Close",
      tab_shop: "Shop",
      tab_wardrobe: "Wardrobe",
      cat_hat: "Hats",
      cat_outfit: "Outfits",
      cat_acc: "Gear",
      cat_weapon: "Pistols",
      buy_btn: "BUY",
      back_btn: "BACK",
      go_table_btn: "GO TO TABLE",
      buy_hint_ok: "Added to your account & visible in every room",
      buy_hint_need: "more Paw Coins needed",

      // Step 3: Table Setup
      step3_title: "HOST OR JOIN A TABLE",
      step3_create_desc: "Open a multiplayer room, add AI bots, or invite friends with a link.",
      btn_create_lobby: "CREATE LOBBY",
      step3_join_title: "JOIN ROOM",
      step3_join_desc: "Enter the 4-letter room code shared by your friend to join the table.",
      code_ph: "CODE",
      btn_join: "JOIN",
      rules_btn: "Rules",

      // Lobby Screen
      lobby_room_label: "ROOM",
      btn_copy: "📋 Copy",
      lobby_game_label: "🎮 Game",
      lobby_players_heading: "Players",
      lobby_settings_heading: "⚙️ Room Settings",
      lobby_starting_cash: "Starting Cash",
      lobby_auctions: "Auctions",
      lobby_fast_mode: "Fast Mode",
      lobby_character_divider: "CHARACTER",
      lobby_rules_btn: "📖 Rules",
      lobby_leave_btn: "🚪 Leave",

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
      settings_music: "Lounge Music",
      settings_music_vol: "Music Volume",
      settings_display: "Display Mode",
      settings_fullscreen: "Fullscreen (F11)",
      settings_windowed: "Windowed",
      quit_game_btn: "Exit",
      quit_game_full: "Quit Game",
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
      continue_btn: "DEVAM ET",
      customize_cat: "ÖZELLEŞTİR",
      players_meta: "4–8 Oyuncu",
      players_suffix: "Oyuncu",
      duration_meta: "10–15 Dk",
      genre_pm: "CA$H 'N GUNS · BLÖF & ÇIKARIM",
      title_pm: "PATİ MAFYASI",
      desc_pm: "8 tur, 64 ganimet kartı, 3 dolu mermi, 5 blöf. Silahını doğrult, cesaretini test et, masadan en zengin kedi olarak kalk!",
      genre_hp: "MONOPOLY · EMLAK & KEMİK",
      title_hp: "HAVPOLY",
      desc_hp: "40 karelik köpek mahallesinde zar at, sokakları ve tasma hatlarını satın al, kulübe ve villa dik, rakiplerini iflas ettir!",
      tag_bluff: "BLÖF",
      tag_trade: "TİCARET",
      tag_race: "YARIŞ",
      tag_party: "PARTİ",
      soon_badge: "YAKINDA",
      coming_soon: "YAKINDA GELİYOR",
      title_pr: "PATİ YARIŞI",
      genre_pr: "ARCADE KART YARIŞI",
      desc_pr: "Neon pistlerde turbo drift at, kemik roketlerini ateşle ve bitiş çizgisini ilk geçen pati ol.",
      title_bh: "KEMİK AVI",
      genre_bh: "KAOTİK PARTİ ARENASI",
      desc_bh: "Uçan parkurlarda zıpla, rakiplerini it ve altın kemik sandığını kapan ilk takım ol.",

      // Step 2: Character & Shop
      fur_label: "Tüy",
      your_name_label: "ADIN",
      nickname_ph: "Lakabın",
      close_btn: "Kapat",
      tab_shop: "Mağaza",
      tab_wardrobe: "Dolabım",
      cat_hat: "Şapka",
      cat_outfit: "Kıyafet",
      cat_acc: "Aksesuar",
      cat_weapon: "Silah",
      buy_btn: "SATIN AL",
      back_btn: "GERİ",
      go_table_btn: "MASAYA GEÇ",
      buy_hint_ok: "Hesabına eklenir ve tüm odalarda görünür",
      buy_hint_need: "Pati Parası daha gerekli",

      // Step 3: Table Setup
      step3_title: "MASA KUR VEYA KATIL",
      step3_create_desc: "Yeni çok oyunculu oda aç, bot ekle veya arkadaşlarını davet et.",
      btn_create_lobby: "LOBİ KUR",
      step3_join_title: "ODAYA KATIL",
      step3_join_desc: "Arkadaşının paylaştığı 4 harfli oda kodunu girip masaya bağlan.",
      code_ph: "KOD",
      btn_join: "KATIL",
      rules_btn: "Kurallar",

      // Lobby Screen
      lobby_room_label: "ODA",
      btn_copy: "📋 Kopyala",
      lobby_game_label: "🎮 Oyun",
      lobby_players_heading: "Oyuncular",
      lobby_settings_heading: "⚙️ Oda Ayarları",
      lobby_starting_cash: "Başlangıç",
      lobby_auctions: "Açık Artırma",
      lobby_fast_mode: "Hızlı Mod",
      lobby_character_divider: "KARAKTER",
      lobby_rules_btn: "📖 Kurallar",
      lobby_leave_btn: "🚪 Çık",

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
      settings_music: "Arka Plan Müziği",
      settings_music_vol: "Müzik Sesi",
      settings_display: "Ekran Modu",
      settings_fullscreen: "Tam Ekran (F11)",
      settings_windowed: "Pencere",
      quit_game_btn: "Çıkış",
      quit_game_full: "Oyundan Çık",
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
    cute: { name: "THE CUTE", desc: "If you stay standing for Loot Share, grab one $5,000 bill from the table for free before picks begin." },
    hustler: { name: "THE HUSTLER", desc: "At the start of each round, draw 1 random bullet card from a rival and give them 1 of yours." },
    cunning: { name: "THE CUNNING", desc: "After aiming (and after The Kid), you may secretly swap your played bullet card with one from your hand." },
    kid: { name: "THE KID", desc: "Wait until everyone else locks their aim, then pick your target last!" },
    lucky_man: { name: "THE LUCKY MAN", desc: "If hit by 2 or more BANG! shots in the same round, take ZERO wounds and stay standing!" },
    doctor: { name: "THE DOCTOR", desc: "Whenever you duck or get shot and drop (without being eliminated), heal 1 wound immediately." },
    professional: { name: "THE PROFESSIONAL", desc: "If you stay standing with a BANG! and your target ducks, reveal your BANG! to steal 1 random loot from their stash." },
    vulture: { name: "THE VULTURE", desc: "Whenever another cat is eliminated, steal 2 random loot cards from their stash." },
    smart: { name: "THE SMART", desc: "If your target ducks during Courage, take back your played bullet card and discard another from your hand." },
    dictator: { name: "THE DICTATOR", desc: "Once per round while standing, ban 1 loot category for the next player's pick." },
    junk_dealer: { name: "JUNK DEALER", desc: "Once per round during Loot Share, trade a picked loot card for a random future loot card." },
    good_friend: { name: "GOOD FRIEND", desc: "Whenever another cat reloads with an Ammo Clip, you also reclaim 1 discarded BANG!." },
    stealthy: { name: "THE STEALTHY", desc: "When you duck during Courage, secretly pocket a $10,000 bill from the center if available." },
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
