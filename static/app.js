/**
 * Pati Mafyası — Real-Time SSE Client & Interactive Tabletop Controller
 */

const DEFAULT_GAMES_CATALOG = [
  {
    id: "pati_mafyasi",
    name: "Pati Mafyası",
    subtitle: "Ca$h 'n Guns 2. Edisyon • Kedi Mafyası Soygunu",
    description: "8 tur, 64 ganimet kartı, 3 dolu mermi, 5 blöf. Silahını doğrult, cesaretini test et, masadan en zengin kedi olarak kalk!",
    badge: "🐱 KEDİ MAFYASI",
    icon: "🔫",
    theme: "cats",
    min_players: 4,
    max_players: 8,
    avatars: [
      { id: "don_tekir", name: "Don Tekir" },
      { id: "madam_siyam", name: "Madam Siyam" },
      { id: "kara_pence", name: "Kara Pençe" },
      { id: "pamuk_pasa", name: "Pamuk Paşa" },
      { id: "biyikli_sarman", name: "Bıyıklı Sarman" },
      { id: "duman_reis", name: "Duman Reis" },
      { id: "cizgili_boncuk", name: "Çizgili Boncuk" },
      { id: "gece_golgesi", name: "Gece Gölgesi" },
    ],
  },
  {
    id: "havpoly",
    name: "HavPoly",
    subtitle: "Köpek Temalı Monopoly • Emlak & Kemik Ticareti",
    description: "40 karelik köpek mahallesinde zar at, sokakları ve tasma hatlarını satın al, kulübe ve villa dik, rakiplerini iflas ettir!",
    badge: "🐶 KÖPEK MONOPOLY",
    icon: "🦴",
    theme: "dogs",
    min_players: 2,
    max_players: 6,
    avatars: [
      { id: "kaptan_golden", name: "Kaptan Golden" },
      { id: "baron_husky", name: "Baron Husky" },
      { id: "pasa_kangal", name: "Paşa Kangal" },
      { id: "kontes_poodle", name: "Kontes Poodle" },
      { id: "dedektif_pug", name: "Dedektif Pug" },
      { id: "samuray_shiba", name: "Samuray Shiba" },
      { id: "lord_bulldog", name: "Lord Bulldog" },
      { id: "roket_corgi", name: "Roket Corgi" },
    ],
  },
];

const DEFAULT_AVATARS = DEFAULT_GAMES_CATALOG[0].avatars;

const LOOT_CATEGORY_LABELS = {
  bill: "💵 Banknot",
  diamond: "💎 Elmas",
  painting: "🎨 Tablo",
  medkit: "🩹 İlk Yardım",
  clip: "🔋 Şarjör",
  godfather: "👑 Başkedi",
};

const PHASE_TITLES = {
  LOBBY: "Lobi",
  HUSTLER_SWAP: "🃏 Üçkağıtçı Gücü — Gizli Mermi Takası",
  CHOOSE_BULLET: "🔫 ADIM 1: Gizlice Mermi Kartını Seç!",
  HOLD_UP: "🎯 ADIM 2: 1... 2... 3! Silahını Doğrult!",
  KID_AIM: "⚡ Çaylak Gücü — Son Nişan Alınıyor!",
  CUNNING_SWAP: "🦊 Kurnaz Gücü — Mermi Değişimi",
  GODFATHER_PRIVILEGE: "👑 ADIM 3: Başkedi Ayrıcalığı!",
  COURAGE: "🐔 ADIM 4: 1... 2... 3! Cesaret Testi!",
  SMART_SWAP: "🧠 Zeki Gücü — Mermi Kurtarma",
  SHOOTOUT_REVEAL: "💥 ADIM 5: BANG! BANG! BANG!",
  DICTATOR_BAN: "👑 Diktatör Gücü — Ganimet Yasağı",
  LOOT_SHARE: "💰 ADIM 6: Ganimet Paylaşımı",
  GAME_OVER: "🏆 OYUN BİTTİ!",
};

const state = {
  roomCode: null,
  playerId: null,
  selectedHomeGameMode: "pati_mafyasi",
  selectedHomeAvatar: "don_tekir",
  gamesCatalog: DEFAULT_GAMES_CATALOG,
  game: null,
  sse: null,
  serverInfo: null,
  lastVersion: 0,
  lastPhase: null,

  // Local UI selection state
  gfSelectedShooter: null,
  hustlerTarget: null,
  greedyMode: false,
  greedySelectedIds: [],
  junkDealerToggle: false,
  scene3d: null,
  seatClickModes: new Map(),
};

// =========================================================================
// Helpers
// =========================================================================

function $(id) {
  return document.getElementById(id);
}

function fmtMoney(val) {
  return "$" + Number(val || 0).toLocaleString("tr-TR");
}

function showToast(msg, isError = false) {
  const box = $("toast-container");
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " error" : "");
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s";
    setTimeout(() => el.remove(), 260);
  }, 3200);
}

async function apiPost(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "İşlem başarısız.");
  }
  return data;
}

async function sendAction(action, payload = {}) {
  if (!state.roomCode || !state.playerId) return;
  try {
    const res = await apiPost(`/api/rooms/${state.roomCode}/action`, {
      player_id: state.playerId,
      action,
      payload,
    });
    if (res.state) {
      applyGameState(res.state);
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

function getMe() {
  if (!state.game || !state.playerId) return null;
  return state.game.players.find((p) => p.id === state.playerId) || null;
}

function getPlayer(id) {
  if (!state.game) return null;
  return state.game.players.find((p) => p.id === id) || null;
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  $(viewId).classList.add("active");
}

function saveSession() {
  if (state.roomCode && state.playerId) {
    localStorage.setItem(
      "pati_session",
      JSON.stringify({ code: state.roomCode, playerId: state.playerId })
    );
  }
}

function clearSession() {
  localStorage.removeItem("pati_session");
}

// =========================================================================
// SSE Real-time Connection
// =========================================================================

function connectSSE() {
  if (state.sse) {
    state.sse.close();
    state.sse = null;
  }
  if (!state.roomCode || !state.playerId) return;
  const url = `/api/rooms/${state.roomCode}/events?player_id=${encodeURIComponent(state.playerId)}`;
  const es = new EventSource(url);
  es.onmessage = (ev) => {
    try {
      const next = JSON.parse(ev.data);
      applyGameState(next);
    } catch (e) {
      console.error("SSE parse error:", e);
    }
  };
  es.onerror = () => {
    // EventSource reconnects automatically; fetch fresh snapshot as backup
    setTimeout(() => {
      if (state.roomCode && state.playerId) {
        fetch(`/api/rooms/${state.roomCode}/state?player_id=${encodeURIComponent(state.playerId)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((s) => { if (s) applyGameState(s); })
          .catch(() => {});
      }
    }, 1500);
  };
  state.sse = es;
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.roomCode && state.playerId) {
    fetch(`/api/rooms/${state.roomCode}/state?player_id=${encodeURIComponent(state.playerId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s) applyGameState(s); })
      .catch(() => {});
  }
});

function applyGameState(next) {
  if (!next || next.version < state.lastVersion && state.game && state.game.code === next.code) {
    return;
  }

  const prevPhase = state.lastPhase;
  const prevLogLen = state.game ? state.game.log.length : 0;

  state.game = next;
  state.lastVersion = next.version;
  state.lastPhase = next.phase;

  // Reset local temporary selections on phase changes
  if (prevPhase !== next.phase) {
    state.gfSelectedShooter = null;
    state.hustlerTarget = null;
    state.greedyMode = false;
    state.greedySelectedIds = [];
    state.junkDealerToggle = false;

    // Trigger SFX & 3D FX on key transitions
    if (next.phase === "SHOOTOUT_REVEAL") {
      if (state.scene3d) {
        state.scene3d.triggerShootoutFX(next.shootout_events || []);
      }
      const hasBang = (next.shootout_events || []).some((e) => e.outcome === "BANG");
      const hasClick = (next.shootout_events || []).some((e) => e.outcome === "CLICK");
      if (hasBang) {
        window.patiAudio.playBang();
      } else if (hasClick) {
        window.patiAudio.playClick();
      } else {
        window.patiAudio.playDuck();
      }
    } else if (next.phase === "GAME_OVER") {
      window.patiAudio.playFanfare();
    } else if (next.phase === "LOOT_SHARE" && prevPhase === "SHOOTOUT_REVEAL") {
      window.patiAudio.playCoin();
    }
  } else if (next.phase === "LOOT_SHARE" && next.log.length > prevLogLen) {
    window.patiAudio.playCoin();
  }

  // Update Rulebook Powers grid if available
  populateRulesPowers(next.all_powers);

  // Sync catalog if provided
  if (next.games_catalog && next.games_catalog.length) {
    state.gamesCatalog = next.games_catalog;
  }

  if (next.phase === "LOBBY") {
    switchView("view-lobby");
    $("modal-gameover").classList.add("hidden");
    renderLobby();
  } else if (next.game_mode === "havpoly") {
    switchView("view-havpoly");
    if (window.HavPolyUI) {
      window.HavPolyUI.render(next, getMe());
    }
  } else {
    switchView("view-game");
    renderGame();
    if (next.phase === "GAME_OVER") {
      renderGameOverModal();
    } else {
      $("modal-gameover").classList.add("hidden");
    }
  }
}

// =========================================================================
// Home & Lobby Rendering
// =========================================================================

function getSelectedHomeGame() {
  return (
    state.gamesCatalog.find((g) => g.id === state.selectedHomeGameMode) ||
    state.gamesCatalog[0]
  );
}

function renderHomeGamePicker() {
  const grid = $("home-games-grid");
  if (!grid) return;

  const cardsHtml = state.gamesCatalog
    .map((g) => {
      const sel = g.id === state.selectedHomeGameMode;
      return `
        <div class="game-mode-card ${sel ? "selected" : ""}" data-home-game="${g.id}">
          <div class="game-mode-top">
            <span class="game-mode-icon">${g.icon}</span>
            <span class="pill ${sel ? "pill-gold" : ""}">${g.min_players}–${g.max_players} Oyuncu</span>
          </div>
          <div class="game-mode-badge">${escapeHtml(g.badge)}</div>
          <h3>${escapeHtml(g.name)}</h3>
          <p class="muted small">${escapeHtml(g.description)}</p>
        </div>`;
    })
    .join("");

  const comingSoonCard = `
    <div class="game-mode-card coming-soon">
      <div class="game-mode-top">
        <span class="game-mode-icon">✨</span>
        <span class="pill">Yakında</span>
      </div>
      <div class="game-mode-badge">🧩 YENİ OYUNLAR</div>
      <h3>Sıradaki Oyun...</h3>
      <p class="muted small">Aso'nun Boardgamesi tek çatı altında büyümeye hazır! Yeni masa oyunları kolayca eklenebilir.</p>
    </div>`;

  grid.innerHTML = cardsHtml + comingSoonCard;

  grid.querySelectorAll("[data-home-game]").forEach((el) => {
    el.addEventListener("click", () => {
      const nextId = el.dataset.homeGame;
      if (state.selectedHomeGameMode !== nextId) {
        state.selectedHomeGameMode = nextId;
        const meta = getSelectedHomeGame();
        if (meta && meta.avatars && meta.avatars.length) {
          state.selectedHomeAvatar = meta.avatars[0].id;
        }
        window.patiAudio.playTick();
        renderHomeGamePicker();
        renderHomeAvatarPicker();
      }
    });
  });

  // Update Home create box labels to reflect selected game
  const cur = getSelectedHomeGame();
  if (cur) {
    $("home-avatar-heading").textContent =
      cur.theme === "dogs" ? "🐶 Köpek Karakterini Seç" : "🐱 Kedi Karakterini Seç";
    $("home-create-title").textContent = `${cur.icon} ${cur.name} Lobisi Kur`;
    $("home-create-desc").textContent = `${cur.min_players}–${cur.max_players} oyuncu • ${cur.subtitle}`;
    $("btn-create-room").textContent = `👑 ${cur.name} Lobisi Kur`;
  }
}

function renderHomeAvatarPicker() {
  const container = $("home-avatar-picker");
  const cur = getSelectedHomeGame();
  const avatars = (cur && cur.avatars) || DEFAULT_AVATARS;
  if (!avatars.some((a) => a.id === state.selectedHomeAvatar)) {
    state.selectedHomeAvatar = avatars[0].id;
  }

  container.innerHTML = avatars
    .map(
      (av) => `
      <div class="avatar-option ${state.selectedHomeAvatar === av.id ? "selected" : ""}" data-avatar="${av.id}">
        ${window.PatiArt.renderAvatarSVG(av.id, "normal", 56)}
        <span>${av.name}</span>
      </div>`
    )
    .join("");

  container.querySelectorAll(".avatar-option").forEach((el) => {
    el.addEventListener("click", () => {
      state.selectedHomeAvatar = el.dataset.avatar;
      window.patiAudio.playTick();
      renderHomeAvatarPicker();
    });
  });
}

function renderLobby() {
  const g = state.game;
  const me = getMe();
  const isHost = me && me.id === g.host_id;
  const meta = g.game_meta || state.gamesCatalog.find((x) => x.id === g.game_mode) || state.gamesCatalog[0];
  const minP = meta.min_players || 4;
  const maxP = meta.max_players || 8;

  $("lobby-room-code").textContent = g.code;
  $("lobby-player-count").textContent = g.players.length;
  $("lobby-max-players").textContent = maxP;
  $("lobby-min-badge").textContent = `${minP}–${maxP} Oyuncu`;
  $("lobby-brand-badge").textContent = `ASO'NUN BOARDGAMESİ • ${meta.badge || "LOBİ"}`;
  $("lobby-game-title").textContent = `${meta.icon || ""} ${meta.name}`;
  $("lobby-game-subtitle").textContent = meta.subtitle || "";
  $("lobby-players-heading").textContent =
    meta.theme === "dogs" ? "Masadaki Köpekler" : "Masadaki Kediler";

  // Game Mode Switcher bar in Lobby
  const switcher = $("lobby-mode-switcher");
  if (switcher) {
    switcher.innerHTML = state.gamesCatalog
      .map((gm) => {
        const active = gm.id === g.game_mode;
        return `
          <button class="btn ${active ? "btn-gold" : "btn-ghost"} lobby-mode-btn"
                  data-switch-mode="${gm.id}"
                  ${!isHost || active ? "disabled" : ""}>
            <span>${gm.icon} ${escapeHtml(gm.name)}</span>
            <span class="pill" style="font-size:0.72rem;">${gm.min_players}–${gm.max_players}p</span>
          </button>`;
      })
      .join("");

    if (isHost) {
      switcher.querySelectorAll("[data-switch-mode]:not(:disabled)").forEach((btn) => {
        btn.onclick = () => {
          window.patiAudio.playTick();
          sendAction("set_game_mode", { game_mode: btn.dataset.switchMode });
        };
      });
    }
    $("lobby-mode-hint").textContent = isHost
      ? "Oyun modunu dilediğin an değiştir — herkes otomatik yeni oyuna geçer!"
      : "Oyun modunu sadece lobi kurucusu değiştirebilir.";
  }

  // Public Online / LAN invite banner
  const lanBanner = $("lan-info-banner");
  const isRemoteOrigin =
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1" &&
    !window.location.hostname.startsWith("192.168.");
  const publicBase = (state.serverInfo && state.serverInfo.public_url) || (isRemoteOrigin ? window.location.origin : null);

  if (publicBase) {
    const onlineUrl = `${publicBase.replace(/\/$/, "")}/?room=${g.code}`;
    lanBanner.classList.remove("hidden");
    lanBanner.innerHTML = `🌐 <strong>İnternet Davet Linki (Başka Şehirlerden Katılım):</strong> <code>${onlineUrl}</code>`;
  } else if (state.serverInfo && state.serverInfo.lan_ips && state.serverInfo.lan_ips.length > 0) {
    const ip = state.serverInfo.lan_ips[0];
    const lanUrl = `http://${ip}:${state.serverInfo.port}/?room=${g.code}`;
    lanBanner.classList.remove("hidden");
    lanBanner.innerHTML = `📡 Aynı Wi-Fi'deki arkadaşların bu adresten katılabilir: <code>${lanUrl}</code>`;
  } else {
    lanBanner.classList.add("hidden");
  }

  // Players list
  const list = $("lobby-players-list");
  list.innerHTML = g.players
    .map((p) => {
      const badges = [];
      if (p.is_host) badges.push(`<span class="pill pill-gold">👑 Kurucu</span>`);
      if (p.is_bot) badges.push(`<span class="pill">🤖 Bot</span>`);
      if (me && p.id === me.id) badges.push(`<span class="pill">Sen</span>`);
      const canKick = isHost && p.id !== me.id;
      return `
        <div class="lobby-player-row">
          <div class="lobby-player-info">
            ${window.PatiArt.renderAvatarSVG(p.avatar_id, "normal", 44)}
            <div>
              <strong>${escapeHtml(p.name)}</strong>
              <div style="display:flex;gap:5px;margin-top:3px;">${badges.join("")}</div>
            </div>
          </div>
          ${canKick ? `<button class="btn btn-sm btn-danger-outline" data-kick="${p.id}">Çıkar</button>` : ""}
        </div>`;
    })
    .join("");

  list.querySelectorAll("[data-kick]").forEach((btn) => {
    btn.addEventListener("click", () => sendAction("remove_player", { target_id: btn.dataset.kick }));
  });

  // Host controls vs Guest wait
  $("lobby-host-controls").classList.toggle("hidden", !isHost);
  $("lobby-guest-wait").classList.toggle("hidden", isHost);
  $("btn-add-bot").disabled = g.players.length >= maxP;
  $("btn-start-game").disabled = g.players.length < minP || g.players.length > maxP;
  $("btn-start-game").textContent =
    g.game_mode === "havpoly" ? "🎲 HavPoly'yi Başlat!" : "🔫 Soygunu Başlat!";

  // Dynamic game-specific settings panel
  $("lobby-settings-pati_mafyasi").classList.toggle("hidden", g.game_mode !== "pati_mafyasi");
  $("lobby-settings-havpoly").classList.toggle("hidden", g.game_mode !== "havpoly");

  if (g.game_mode === "pati_mafyasi") {
    const toggle = $("toggle-powers");
    toggle.checked = g.settings ? !!g.settings.use_powers : !!g.use_powers;
    toggle.disabled = !isHost;
  } else if (g.game_mode === "havpoly") {
    const s = g.settings || {};
    const cashSel = $("hp-setting-cash");
    const aucToggle = $("hp-setting-auctions");
    const fastToggle = $("hp-setting-fast");
    cashSel.value = String(s.starting_cash || 1500);
    cashSel.disabled = !isHost;
    aucToggle.checked = s.auctions_enabled !== false;
    aucToggle.disabled = !isHost;
    fastToggle.checked = !!s.fast_mode;
    fastToggle.disabled = !isHost;
  }

  // Lobby avatar switcher
  const usedByOthers = new Set(g.players.filter((p) => !me || p.id !== me.id).map((p) => p.avatar_id));
  const avPicker = $("lobby-avatar-picker");
  avPicker.innerHTML = (g.avatars || [])
    .map((av) => {
      const isMine = me && me.avatar_id === av.id;
      const taken = usedByOthers.has(av.id);
      return `
        <div class="avatar-option ${isMine ? "selected" : ""} ${taken ? "taken" : ""}" data-lobby-av="${av.id}">
          ${window.PatiArt.renderAvatarSVG(av.id, "normal", 44)}
          <span>${av.name}</span>
        </div>`;
    })
    .join("");

  avPicker.querySelectorAll(".avatar-option:not(.taken)").forEach((el) => {
    el.addEventListener("click", () => {
      sendAction("update_profile", { avatar_id: el.dataset.lobbyAv });
    });
  });
}

// =========================================================================
// Game Table Rendering
// =========================================================================

function getSeatPositions(count) {
  // Hand-tuned balanced oval coordinates (percent x, y) with Viewer always anchored at bottom (50%, 87%)
  const layouts = {
    4: [
      [50, 86],
      [13, 48],
      [50, 12],
      [87, 48],
    ],
    5: [
      [50, 86],
      [12, 60],
      [25, 14],
      [75, 14],
      [88, 60],
    ],
    6: [
      [50, 86],
      [13, 66],
      [13, 28],
      [50, 12],
      [87, 28],
      [87, 66],
    ],
    7: [
      [50, 86],
      [14, 72],
      [11, 36],
      [33, 12],
      [67, 12],
      [89, 36],
      [86, 72],
    ],
    8: [
      [50, 87],
      [18, 79],
      [11, 47],
      [22, 15],
      [50, 11],
      [78, 15],
      [89, 47],
      [82, 79],
    ],
  };
  return layouts[count] || layouts[8];
}

function ensureScene3D() {
  if (state.scene3d) return state.scene3d;
  const arena = $("felt-arena");
  if (!arena || typeof window.PatiScene3D === "undefined") return null;

  state.scene3d = new window.PatiScene3D(arena, {
    onSeatClick: (playerId) => handleSeatInteraction(playerId),
    onLootClick: (lootId, isGodfather) => handleLootInteraction(lootId, isGodfather),
    onFrameProject: (posMap) => {
      document.querySelectorAll(".seat-card[data-seat-id]").forEach((el) => {
        const pt = posMap.get(el.dataset.seatId);
        if (!pt || !pt.visible) {
          el.style.opacity = "0";
          return;
        }
        el.style.opacity = "";
        el.style.left = `${pt.x}px`;
        el.style.top = `${pt.y}px`;
      });
    },
  });
  return state.scene3d;
}

function handleSeatInteraction(sid) {
  const mode = state.seatClickModes.get(sid);
  if (!mode) return;
  window.patiAudio.playTick();
  if (mode === "aim") {
    sendAction("aim_gun", { target_id: sid });
  } else if (mode === "gf_pick_shooter") {
    state.gfSelectedShooter = sid;
    renderGame();
  } else if (mode === "gf_pick_target") {
    sendAction("godfather_command", {
      shooter_id: state.gfSelectedShooter,
      new_target_id: sid,
    });
  } else if (mode === "hustler_pick") {
    state.hustlerTarget = sid;
    renderGame();
  }
}

function handleLootInteraction(lid, isGodfather) {
  const g = state.game;
  const me = getMe();
  if (!g || !me || g.phase !== "LOOT_SHARE" || g.current_loot_picker_id !== me.id) return;
  window.patiAudio.playTick();
  if (isGodfather) {
    if (!state.greedyMode && g.dictator_banned_category !== "godfather") {
      sendAction("pick_loot", { take_godfather: true });
    }
    return;
  }
  if (state.greedyMode) {
    if (state.greedySelectedIds.includes(lid)) {
      state.greedySelectedIds = state.greedySelectedIds.filter((x) => x !== lid);
    } else if (state.greedySelectedIds.length < 2) {
      state.greedySelectedIds.push(lid);
    }
    if (state.greedySelectedIds.length === 2) {
      const ids = [...state.greedySelectedIds];
      state.greedySelectedIds = [];
      state.greedyMode = false;
      sendAction("pick_loot", { loot_ids: ids });
    } else {
      renderGame();
    }
  } else {
    sendAction("pick_loot", {
      loot_ids: [lid],
      use_junk_dealer: state.junkDealerToggle,
    });
  }
}

function renderGame() {
  const g = state.game;
  const me = getMe();

  // Top HUD
  $("hud-room-badge").textContent = `ODA: ${g.code}`;
  $("hud-round-badge").textContent = `TUR ${g.round_num} / ${g.max_rounds}`;
  $("hud-phase-banner").textContent = PHASE_TITLES[g.phase] || g.phase;
  $("hud-stash-count").textContent = me && me.loot ? me.loot.length : 0;
  $("btn-toggle-mute").textContent = window.patiAudio.muted ? "🔇" : "🔊";

  renderSeats();
  renderCenterTable();
  renderActionDock();
  renderLogAndNotices();

  // Sync 3D WebGL scene
  const s3d = ensureScene3D();
  if (s3d && s3d.ready) {
    s3d.resize();
    const isMyLootTurn = g.phase === "LOOT_SHARE" && me && g.current_loot_picker_id === me.id;
    s3d.syncState(g, state.playerId, {
      clickableSeats: state.seatClickModes,
      selectedSeatId: state.gfSelectedShooter || state.hustlerTarget,
      lootClickable: isMyLootTurn,
      bannedCategory: g.dictator_banned_category,
      selectedLootIds: state.greedySelectedIds,
    });
  }
}

function renderSeats() {
  const g = state.game;
  const me = getMe();
  const container = $("seats-container");

  // Rotate players so "me" sits at index 0 (bottom center)
  const myIdx = Math.max(0, g.players.findIndex((p) => me && p.id === me.id));
  const rotated = g.players.slice(myIdx).concat(g.players.slice(0, myIdx));
  const coords = getSeatPositions(rotated.length);

  // Determine which seats are directly clickable right now
  const myPower = me && me.power ? me.power.id : null;
  const canAimNow =
    me &&
    me.alive &&
    ((g.phase === "HOLD_UP" && myPower !== "kid" && !me.has_aimed) ||
      (g.phase === "KID_AIM" && myPower === "kid" && !me.has_aimed));

  const isGodfatherRedirect = g.phase === "GODFATHER_PRIVILEGE" && me && me.id === g.godfather_id;
  const isHustlerTurn = g.phase === "HUSTLER_SWAP" && me && myPower === "hustler";
  state.seatClickModes = new Map();

  container.innerHTML = rotated
    .map((p, idx) => {
      const [px, py] = coords[idx];
      const isSelf = me && p.id === me.id;

      let catState = "normal";
      if (!p.alive) catState = "eliminated";
      else if (p.shot_this_round) catState = "shot";
      else if (!p.standing && g.phase !== "CHOOSE_BULLET" && g.phase !== "HOLD_UP") catState = "ducked";

      let targetable = false;
      let clickMode = "";
      if (canAimNow && p.alive && !isSelf) {
        targetable = true;
        clickMode = "aim";
      } else if (isGodfatherRedirect && p.alive) {
        if (!state.gfSelectedShooter) {
          targetable = true;
          clickMode = "gf_pick_shooter";
        } else {
          const shooter = getPlayer(state.gfSelectedShooter);
          if (shooter && p.id !== shooter.id && p.id !== shooter.target_id) {
            targetable = true;
            clickMode = "gf_pick_target";
          }
        }
      } else if (isHustlerTurn && p.alive && !isSelf && p.hand_count > 0) {
        targetable = true;
        clickMode = "hustler_pick";
      }
      if (clickMode) state.seatClickModes.set(p.id, clickMode);

      const isActiveLootTurn = g.phase === "LOOT_SHARE" && g.current_loot_picker_id === p.id;
      const isSelectedShooter =
        (isGodfatherRedirect && state.gfSelectedShooter === p.id) ||
        (isHustlerTurn && state.hustlerTarget === p.id);

      // Status badge
      let badgeHtml = "";
      if (!p.alive) {
        badgeHtml = `<span class="seat-status-badge danger">💀 ELENDİ</span>`;
      } else if (p.shot_this_round && g.phase === "SHOOTOUT_REVEAL") {
        badgeHtml = `<span class="seat-status-badge danger">💥 VURULDU</span>`;
      } else if (!p.standing && ["SMART_SWAP", "SHOOTOUT_REVEAL", "LOOT_SHARE", "DICTATOR_BAN"].includes(g.phase)) {
        badgeHtml = `<span class="seat-status-badge">🐔 EĞİLDİ</span>`;
      } else if (g.phase === "CHOOSE_BULLET" && p.has_chosen_bullet) {
        badgeHtml = `<span class="seat-status-badge ok">✓ Hazır</span>`;
      } else if (g.phase === "HOLD_UP" && p.has_aimed) {
        badgeHtml = `<span class="seat-status-badge ok">🎯 Kilitli</span>`;
      } else if (g.phase === "COURAGE" && p.has_chosen_courage) {
        badgeHtml = `<span class="seat-status-badge ok">✓ Seçti</span>`;
      } else if (isActiveLootTurn) {
        badgeHtml = `<span class="seat-status-badge ok">💰 SEÇİYOR</span>`;
      }

      // Wounds hearts
      const remaining = Math.max(0, p.max_wounds - p.wounds);
      const hearts = "❤️".repeat(remaining) + "🖤".repeat(Math.min(p.wounds, p.max_wounds));

      const powerBadge = p.power
        ? `<div class="seat-power-tag" title="${escapeHtml(p.power.description)}">${p.power.badge} ${escapeHtml(p.power.name)}</div>`
        : "";

      const classes = [
        "seat-card",
        isSelf ? "is-self" : "",
        isActiveLootTurn ? "is-active-turn" : "",
        targetable ? "is-targetable" : "",
        isSelectedShooter ? "is-selected-shooter" : "",
        !p.standing && p.alive ? "is-ducked" : "",
        !p.alive ? "is-eliminated" : "",
      ]
        .filter(Boolean)
        .join(" ");

      return `
        <div class="${classes}"
             data-seat-id="${p.id}"
             data-click-mode="${clickMode}"
             style="left:${px}%; top:${py}%;">
          ${badgeHtml}
          <div class="seat-top">
            <div class="seat-avatar-wrap">
              ${p.is_godfather ? `<span class="gf-crown" title="Başkedi (Godfather)">👑</span>` : ""}
              ${window.PatiArt.renderCatSVG(p.avatar_id, catState, 46)}
            </div>
            <div class="seat-meta">
              <div class="seat-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
              <div class="seat-wounds" title="Can: ${remaining}/${p.max_wounds}">${hearts}</div>
              ${powerBadge}
            </div>
          </div>
          <div class="seat-stats">
            <span title="Banknot Kartı">💵 ${p.loot_summary.bills_count}</span>
            <span title="Elmas Kartı">💎 ${p.loot_summary.diamonds_count}</span>
            <span title="Tablo Sayısı">🎨 ${p.loot_summary.paintings_count}</span>
            <span title="Eldeki Mermi">🃏 ${p.hand_count}</span>
          </div>
        </div>`;
    })
    .join("");

  // Bind seat nameplate clicks
  container.querySelectorAll(".seat-card[data-click-mode]").forEach((card) => {
    const mode = card.dataset.clickMode;
    if (!mode) return;
    card.addEventListener("click", () => handleSeatInteraction(card.dataset.seatId));
  });
}

function drawAimOverlay() {
  // Handled in real-time 3D WebGL by PatiScene3D
}

function renderCenterTable() {
  const g = state.game;
  const me = getMe();
  const header = $("center-header");
  const content = $("center-content");

  if (g.phase === "SHOOTOUT_REVEAL") {
    header.textContent = "💥 ÇATIŞMA SONUÇLARI";
    const events = g.shootout_events || [];
    content.innerHTML = `
      <div class="shootout-list">
        ${events
          .map((e) => `<div class="shootout-row ${e.outcome}">${escapeHtml(e.text)}</div>`)
          .join("")}
      </div>`;
    return;
  }

  const isMyLootTurn = g.phase === "LOOT_SHARE" && me && g.current_loot_picker_id === me.id;
  const banned = g.dictator_banned_category;

  if (g.phase === "LOOT_SHARE") {
    const picker = getPlayer(g.current_loot_picker_id);
    const banTxt = banned ? ` • YASAK: ${LOOT_CATEGORY_LABELS[banned] || banned}` : "";
    header.textContent = isMyLootTurn
      ? `💰 SIRA SENDE! Bir ganimet seç${state.greedyMode ? " (AÇGÖZLÜ: 2 KART SEÇ)" : ""}${banTxt}`
      : `💰 ${picker ? picker.name : ""} ganimet seçiyor...${banTxt}`;
  } else if (g.phase === "DICTATOR_BAN") {
    const target = getPlayer(g.dictator_pending_for);
    header.textContent = `👑 DİKTATÖR: ${target ? target.name : ""} için yasak kararı veriyor...`;
  } else {
    header.textContent = `TUR ${g.round_num} GANİMETİ (${g.center_loot.length} Kart)`;
  }

  // Render loot cards + Godfather token
  const cardsHtml = g.center_loot
    .map((card) => {
      const isBanned = isMyLootTurn && banned === card.type;
      const isSelected = state.greedySelectedIds.includes(card.id);
      const clickable = isMyLootTurn && !isBanned;
      const sub =
        card.type === "diamond"
          ? "Elmas Bonusu"
          : card.type === "painting"
          ? "Tablo Seti"
          : card.type === "medkit"
          ? "Tüm Yarayı Sil"
          : card.type === "clip"
          ? "+1 BANG! Geri Al"
          : "Nakit";

      return `
        <div class="loot-card type-${card.type} ${clickable ? "clickable" : ""} ${isSelected ? "selected" : ""} ${isBanned ? "banned" : ""}"
             data-loot-id="${card.id}">
          ${window.PatiArt.renderLootIconSVG(card)}
          <div class="loot-card-label">${escapeHtml(card.label)}</div>
          <div class="loot-card-sub">${sub}</div>
        </div>`;
    })
    .join("");

  let gfHtml = "";
  if (g.godfather_token_available) {
    const gfBanned = isMyLootTurn && banned === "godfather";
    const gfClickable = isMyLootTurn && !gfBanned && !state.greedyMode;
    gfHtml = `
      <div class="loot-card type-godfather ${gfClickable ? "clickable" : ""} ${gfBanned ? "banned" : ""}"
           data-take-gf="1">
        ${window.PatiArt.renderLootIconSVG({ type: "godfather" })}
        <div class="loot-card-label">Başkedi Mührü</div>
        <div class="loot-card-sub">Gelecek Tur Başkedi</div>
      </div>`;
  }

  content.innerHTML = `<div class="loot-grid">${gfHtml}${cardsHtml}</div>`;

  if (isMyLootTurn) {
    content.querySelectorAll(".loot-card.clickable[data-loot-id]").forEach((el) => {
      el.addEventListener("click", () => handleLootInteraction(el.dataset.lootId, false));
    });

    const gfEl = content.querySelector(".loot-card.clickable[data-take-gf]");
    if (gfEl) {
      gfEl.addEventListener("click", () => handleLootInteraction("__godfather__", true));
    }
  }
}

function renderActionDock() {
  const g = state.game;
  const me = getMe();
  const powerBox = $("dock-power-box");
  const controls = $("dock-controls");
  const handBox = $("dock-hand-box");

  if (!me) return;

  // Left: Player's Special Power
  if (me.power) {
    powerBox.innerHTML = `
      <div class="dock-power-card">
        <div class="dock-power-title">${me.power.badge} ${escapeHtml(me.power.name)}</div>
        <div class="dock-power-desc">${escapeHtml(me.power.description)}</div>
      </div>`;
  } else {
    powerBox.innerHTML = `
      <div class="dock-power-card">
        <div class="dock-power-title">🐾 Temel Mod</div>
        <div class="dock-power-desc">Özel karakter güçleri bu masada kapalı. Saf blöf!</div>
      </div>`;
  }

  // Right: Player's Bullet Hand
  const bangs = me.hand ? me.hand.BANG : 0;
  const clicks = me.hand ? me.hand.CLICK : 0;
  const canPickBullet = g.phase === "CHOOSE_BULLET" && me.alive && !me.has_chosen_bullet;

  handBox.innerHTML = `
    <div class="hand-cards">
      <div class="bullet-card bang ${canPickBullet && bangs > 0 ? "playable" : bangs === 0 ? "disabled" : ""}" data-bullet="BANG">
        <div class="bullet-card-title">💥 BANG!</div>
        <div class="bullet-card-count">${bangs} adet elde</div>
      </div>
      <div class="bullet-card click ${canPickBullet && clicks > 0 ? "playable" : clicks === 0 ? "disabled" : ""}" data-bullet="CLICK">
        <div class="bullet-card-title">🔫 CLICK</div>
        <div class="bullet-card-count">${clicks} adet elde</div>
      </div>
    </div>`;

  if (canPickBullet) {
    handBox.querySelectorAll(".bullet-card.playable").forEach((el) => {
      el.addEventListener("click", () => {
        window.patiAudio.playClick();
        sendAction("choose_bullet", { card_type: el.dataset.bullet });
      });
    });
  }

  // Center: Contextual Phase Controls
  if (!me.alive && g.phase !== "SHOOTOUT_REVEAL" && g.phase !== "GAME_OVER") {
    controls.innerHTML = `<div class="dock-prompt">💀 Oyun dışı kaldın. Çetenin kalanını izliyorsun...</div>`;
    return;
  }

  const myPowerId = me.power ? me.power.id : null;

  if (g.phase === "HUSTLER_SWAP") {
    if (myPowerId === "hustler") {
      if (!state.hustlerTarget) {
        controls.innerHTML = `
          <div class="dock-prompt">🃏 Üçkağıtçı: Masadan kart çekmek istediğin rakibe tıkla (veya pas geç).</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost btn-sm" id="btn-hustler-skip">Pas Geç</button>
          </div>`;
        $("btn-hustler-skip").onclick = () => sendAction("hustler_swap", { skip: true });
      } else {
        const tgt = getPlayer(state.hustlerTarget);
        controls.innerHTML = `
          <div class="dock-prompt">🃏 ${escapeHtml(tgt.name)} oyuncusundan rastgele 1 kart çekip hangisini vereceksin?</div>
          <div class="dock-btn-row">
            <button class="btn btn-slate btn-sm" id="btn-hustler-click" ${clicks === 0 ? "disabled" : ""}>CLICK Ver</button>
            <button class="btn btn-crimson btn-sm" id="btn-hustler-bang" ${bangs === 0 ? "disabled" : ""}>BANG! Ver</button>
            <button class="btn btn-ghost btn-sm" id="btn-hustler-cancel">Geri</button>
          </div>`;
        $("btn-hustler-click").onclick = () => sendAction("hustler_swap", { target_id: state.hustlerTarget, give_card: "CLICK" });
        $("btn-hustler-bang").onclick = () => sendAction("hustler_swap", { target_id: state.hustlerTarget, give_card: "BANG" });
        $("btn-hustler-cancel").onclick = () => { state.hustlerTarget = null; renderGame(); };
      }
    } else {
      controls.innerHTML = `<div class="dock-prompt">🃏 Üçkağıtçı gizli bir mermi takası yapıyor...</div>`;
    }
    return;
  }

  if (g.phase === "CHOOSE_BULLET") {
    if (!me.has_chosen_bullet) {
      controls.innerHTML = `
        <div class="dock-prompt">Sağdaki elinden bu tur namluya süreceğin mermi kartına tıkla!</div>
        <div class="dock-btn-row">
          <button class="btn btn-crimson" id="btn-pick-bang" ${bangs === 0 ? "disabled" : ""}>💥 BANG! (${bangs})</button>
          <button class="btn btn-slate" id="btn-pick-click" ${clicks === 0 ? "disabled" : ""}>🔫 CLICK (${clicks})</button>
        </div>`;
      $("btn-pick-bang").onclick = () => { window.patiAudio.playClick(); sendAction("choose_bullet", { card_type: "BANG" }); };
      $("btn-pick-click").onclick = () => { window.patiAudio.playClick(); sendAction("choose_bullet", { card_type: "CLICK" }); };
    } else {
      controls.innerHTML = `<div class="dock-prompt">✓ Namluya <strong>${me.chosen_bullet}</strong> sürdün. Diğer kediler bekleniyor...</div>`;
    }
    return;
  }

  if (g.phase === "HOLD_UP") {
    if (myPowerId === "kid") {
      controls.innerHTML = `<div class="dock-prompt">⚡ Çaylak gücün aktif! Diğer herkes hedef seçtikten sonra sıran gelecek...</div>`;
    } else if (!me.has_aimed) {
      controls.innerHTML = `<div class="dock-prompt">🎯 Masadaki kırmızı çerçeveli kedilerden birine tıklayıp silahını doğrult! (Namlu: <strong>${me.chosen_bullet}</strong>)</div>`;
    } else {
      const tgt = getPlayer(me.target_id);
      controls.innerHTML = `<div class="dock-prompt">🎯 Silahını <strong>${tgt ? escapeHtml(tgt.name) : ""}</strong> yönüne kilitledin. Diğerleri bekleniyor...</div>`;
    }
    return;
  }

  if (g.phase === "KID_AIM") {
    if (myPowerId === "kid") {
      controls.innerHTML = `<div class="dock-prompt">⚡ Çaylak sırası sende! Herkesin namlusunu görüyorsun — şimdi hedefini seç!</div>`;
    } else {
      controls.innerHTML = `<div class="dock-prompt">⚡ Çaylak masayı süzüp son nişanı alıyor...</div>`;
    }
    return;
  }

  if (g.phase === "CUNNING_SWAP") {
    if (myPowerId === "cunning") {
      const opp = me.chosen_bullet === "BANG" ? "CLICK" : "BANG";
      controls.innerHTML = `
        <div class="dock-prompt">🦊 Kurnaz: Namlundaki <strong>${me.chosen_bullet}</strong> kartını elindeki <strong>${opp}</strong> ile değiştirmek ister misin?</div>
        <div class="dock-btn-row">
          <button class="btn btn-gold" id="btn-cunning-yes">🔄 ${opp} ile Değiştir</button>
          <button class="btn btn-ghost" id="btn-cunning-no">Olduğu Gibi Kalsın</button>
        </div>`;
      $("btn-cunning-yes").onclick = () => sendAction("cunning_swap", { swap: true });
      $("btn-cunning-no").onclick = () => sendAction("cunning_swap", { swap: false });
    } else {
      controls.innerHTML = `<div class="dock-prompt">🦊 Kurnaz mermisini değiştirip değiştirmemeyi düşünüyor...</div>`;
    }
    return;
  }

  if (g.phase === "GODFATHER_PRIVILEGE") {
    if (me.id === g.godfather_id) {
      if (!state.gfSelectedShooter) {
        controls.innerHTML = `
          <div class="dock-prompt">👑 Başkedi Sensin! Namlusunu değiştirmek istediğin kediyi seç veya pas geç.</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost" id="btn-gf-skip">Pas Geç (Değiştirme)</button>
          </div>`;
        $("btn-gf-skip").onclick = () => sendAction("godfather_command", { skip: true });
      } else {
        const sh = getPlayer(state.gfSelectedShooter);
        controls.innerHTML = `
          <div class="dock-prompt">👑 <strong>${escapeHtml(sh.name)}</strong> silahını kime çevirsin? Masadan yeni hedefi seç!</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost btn-sm" id="btn-gf-back">Başka Nişancı Seç</button>
            <button class="btn btn-ghost btn-sm" id="btn-gf-skip2">Pas Geç</button>
          </div>`;
        $("btn-gf-back").onclick = () => { state.gfSelectedShooter = null; renderGame(); };
        $("btn-gf-skip2").onclick = () => sendAction("godfather_command", { skip: true });
      }
    } else {
      const gf = getPlayer(g.godfather_id);
      controls.innerHTML = `<div class="dock-prompt">👑 Başkedi (${gf ? escapeHtml(gf.name) : ""}) bir namluyu yönlendirmeyi düşünüyor...</div>`;
    }
    return;
  }

  if (g.phase === "COURAGE") {
    const gunsOnMe = g.players.filter((p) => p.alive && p.target_id === me.id).length;
    if (!me.has_chosen_courage) {
      const threatMsg =
        gunsOnMe === 0
          ? "Sana doğrultulmuş silah YOK! Güvenle ayakta kalabilirsin."
          : `⚠️ Sana tam <strong>${gunsOnMe} silah</strong> doğrultulmuş!`;
      controls.innerHTML = `
        <div class="dock-prompt">${threatMsg}</div>
        <div class="dock-btn-row">
          <button class="btn btn-emerald btn-lg" id="btn-stay">🦁 Ayakta Kal (Ganimete Ortak Ol)</button>
          <button class="btn btn-slate btn-lg" id="btn-duck">🐔 Eğil / Çekil (Güvende Kal)</button>
        </div>`;
      $("btn-stay").onclick = () => { window.patiAudio.playTick(); sendAction("choose_courage", { choice: "STAY" }); };
      $("btn-duck").onclick = () => { window.patiAudio.playDuck(); sendAction("choose_courage", { choice: "DUCK" }); };
    } else {
      controls.innerHTML = `<div class="dock-prompt">Kararın kilitlendi: <strong>${me.courage_choice === "STAY" ? "🦁 Ayakta Kal" : "🐔 Eğil"}</strong>. Diğer kediler bekleniyor...</div>`;
    }
    return;
  }

  if (g.phase === "SMART_SWAP") {
    if (myPowerId === "smart") {
      const opp = me.chosen_bullet === "BANG" ? "CLICK" : "BANG";
      controls.innerHTML = `
        <div class="dock-prompt">🧠 Zeki: Hedefin eğildi! Oynadığın <strong>${me.chosen_bullet}</strong> kartını geri alıp yerine <strong>${opp}</strong> atmak ister misin?</div>
        <div class="dock-btn-row">
          <button class="btn btn-gold" id="btn-smart-yes">🧠 ${me.chosen_bullet} Kurtar (${opp} At)</button>
          <button class="btn btn-ghost" id="btn-smart-no">Hayır, Kalsın</button>
        </div>`;
      $("btn-smart-yes").onclick = () => sendAction("smart_swap", { swap: true });
      $("btn-smart-no").onclick = () => sendAction("smart_swap", { swap: false });
    } else {
      controls.innerHTML = `<div class="dock-prompt">🧠 Zeki kartını kurtarmayı düşünüyor...</div>`;
    }
    return;
  }

  if (g.phase === "SHOOTOUT_REVEAL") {
    controls.innerHTML = `
      <div class="dock-prompt">💥 Çatışma sonuçlandı! (Otomatik geçecek veya hemen devam et)</div>
      <div class="dock-btn-row">
        <button class="btn btn-gold" id="btn-confirm-shootout" ${me.ready_to_continue ? "disabled" : ""}>
          ${me.ready_to_continue ? "✓ Hazırsın, diğerleri bekleniyor..." : "💰 Ganimet Paylaşımına Geç"}
        </button>
      </div>`;
    $("btn-confirm-shootout").onclick = () => sendAction("confirm_shootout");
    return;
  }

  if (g.phase === "DICTATOR_BAN") {
    if (myPowerId === "dictator") {
      const tgt = getPlayer(g.dictator_pending_for);
      const cats = g.available_loot_categories || [];
      controls.innerHTML = `
        <div class="dock-prompt">👑 Diktatör (Turda 1 kez): <strong>${tgt ? escapeHtml(tgt.name) : ""}</strong> hangi ganimet türünü ALAMASIN?</div>
        <div class="dock-btn-row">
          ${cats
            .map((c) => `<button class="btn btn-crimson btn-sm" data-ban="${c}">${LOOT_CATEGORY_LABELS[c] || c} Yasakla</button>`)
            .join("")}
          <button class="btn btn-ghost btn-sm" id="btn-dict-skip">Pas Geç (Sakla)</button>
        </div>`;
      controls.querySelectorAll("[data-ban]").forEach((btn) => {
        btn.onclick = () => sendAction("dictator_ban", { category: btn.dataset.ban });
      });
      $("btn-dict-skip").onclick = () => sendAction("dictator_ban", { skip: true });
    } else {
      controls.innerHTML = `<div class="dock-prompt">👑 Diktatör ganimet yasağı koyup koymamaya karar veriyor...</div>`;
    }
    return;
  }

  if (g.phase === "LOOT_SHARE") {
    const isMyTurn = g.current_loot_picker_id === me.id;
    if (!isMyTurn) {
      const picker = getPlayer(g.current_loot_picker_id);
      controls.innerHTML = `<div class="dock-prompt">💰 <strong>${picker ? escapeHtml(picker.name) : ""}</strong> masadan ganimet seçiyor...</div>`;
      return;
    }

    const canGreedy = myPowerId === "greedy" && me.loot_picks_this_round === 0 && g.center_loot.length >= 2;
    const canJunk = myPowerId === "junk_dealer" && !g.junk_dealer_used_this_round && g.future_piles_count > 0;

    controls.innerHTML = `
      <div class="dock-prompt">💰 Sıra Sende! Ortadaki masadan bir kart (veya Başkedi Mührü) seç!</div>
      <div class="dock-btn-row">
        ${
          canGreedy
            ? `<button class="btn ${state.greedyMode ? "btn-gold" : "btn-ghost"} btn-sm" id="btn-toggle-greedy">
                💰 Açgözlü (2 Kart Al): ${state.greedyMode ? `AÇIK (${state.greedySelectedIds.length}/2)` : "KAPALI"}
               </button>`
            : ""
        }
        ${
          canJunk
            ? `<button class="btn ${state.junkDealerToggle ? "btn-gold" : "btn-ghost"} btn-sm" id="btn-toggle-junk">
                📦 Hurdacı (Kapalı Desteyle Değiştir): ${state.junkDealerToggle ? "AÇIK" : "KAPALI"}
               </button>`
            : ""
        }
      </div>`;

    if (canGreedy) {
      $("btn-toggle-greedy").onclick = () => {
        state.greedyMode = !state.greedyMode;
        state.greedySelectedIds = [];
        renderGame();
      };
    }
    if (canJunk) {
      $("btn-toggle-junk").onclick = () => {
        state.junkDealerToggle = !state.junkDealerToggle;
        renderGame();
      };
    }
    return;
  }

  controls.innerHTML = `<div class="dock-prompt">Oyun tamamlandı!</div>`;
}

function renderLogAndNotices() {
  const g = state.game;
  const logEl = $("game-log");
  logEl.innerHTML = (g.log || [])
    .map((item) => `<div class="log-entry ${item.kind}">${escapeHtml(item.text)}</div>`)
    .join("");
  logEl.scrollTop = logEl.scrollHeight;

  const notices = g.private_notices || [];
  const noticeBox = $("private-notices-box");
  if (notices.length > 0) {
    noticeBox.classList.remove("hidden");
    $("private-notices").innerHTML = notices
      .map((t) => `<div class="private-notice-item">${escapeHtml(t)}</div>`)
      .join("");
  } else {
    noticeBox.classList.add("hidden");
  }
}

// =========================================================================
// Modals (Stash, Game Over, Rulebook)
// =========================================================================

function openStashModal() {
  const me = getMe();
  if (!me) return;
  const bd = me.own_score || { bills: 0, diamonds: 0, diamond_count: 0, painting_count: 0, paintings: 0, total: 0 };
  const body = $("stash-modal-body");

  const cardsHtml = (me.loot || []).length
    ? `<div class="loot-grid" style="margin-top:12px;">
        ${me.loot
          .map(
            (c) => `
          <div class="loot-card type-${c.type}">
            ${window.PatiArt.renderLootIconSVG(c)}
            <div class="loot-card-label">${escapeHtml(c.label)}</div>
          </div>`
          )
          .join("")}
      </div>`
    : `<p class="muted" style="margin-top:12px;">Henüz hiç ganimet toplamadın.</p>`;

  body.innerHTML = `
    <div class="rule-box">
      <div><strong>Nakit Banknotlar:</strong> ${fmtMoney(bd.bills)}</div>
      <div><strong>Elmaslar (${bd.diamond_count} adet):</strong> ${fmtMoney(bd.diamonds)} <span class="muted small">(En çok elmas bonusu +$60.000 oyun sonunda eklenir)</span></div>
      <div><strong>Tablolar (${bd.painting_count} adet):</strong> ${fmtMoney(bd.paintings)}</div>
      <div style="margin-top:6px;font-size:1.05rem;color:var(--gold-bright)"><strong>Şu Anki Tahmini Kasan:</strong> ${fmtMoney(bd.total)}</div>
    </div>
    ${cardsHtml}
  `;
  $("modal-stash").classList.remove("hidden");
}

function renderGameOverModal() {
  const g = state.game;
  const me = getMe();
  const isHost = me && me.id === g.host_id;
  const rankings = g.final_rankings || [];
  const winner = rankings.find((r) => r.alive);

  const banner = winner
    ? `<div style="text-align:center;margin-bottom:14px;">
         ${window.PatiArt.renderCatSVG(winner.avatar_id, "normal", 96)}
         <h3 style="color:var(--gold-bright);font-size:1.5rem;margin-top:6px;">👑 ${escapeHtml(winner.name)} KAZANDI!</h3>
         <div class="pill pill-gold" style="margin-top:6px;font-size:1rem;">Toplam Servet: ${fmtMoney(winner.total)}</div>
       </div>`
    : `<div style="text-align:center;margin-bottom:14px;">
         <h3 style="color:#ff8a80;">💀 Hayatta Kalan Olmadı!</h3>
       </div>`;

  const rows = rankings
    .map((r, i) => {
      const bd = r.breakdown;
      const cls = i === 0 && r.alive ? "winner-row" : !r.alive ? "dead-row" : "";
      const rankLabel = !r.alive ? "💀" : i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
      return `
        <tr class="${cls}">
          <td><strong>${rankLabel}</strong></td>
          <td><strong>${escapeHtml(r.name)}</strong>${!r.alive ? " <span class='muted small'>(Elendi)</span>" : ""}</td>
          <td>${fmtMoney(bd.bills)}</td>
          <td>${fmtMoney(bd.diamonds)} (${bd.diamond_count})${bd.diamond_bonus > 0 ? " <span style='color:#48dbfb'>+$60k!</span>" : ""}</td>
          <td>${fmtMoney(bd.paintings)} (${bd.painting_count})</td>
          <td>${r.wounds}/${r.max_wounds}</td>
          <td><strong style="color:var(--gold-bright)">${r.alive ? fmtMoney(r.total) : "$0"}</strong></td>
        </tr>`;
    })
    .join("");

  const titleEl = $("gameover-title");
  if (titleEl) titleEl.textContent = "🏆 SOYGUN SONUCU — FİNAL SIRALAMASI";
  $("gameover-body").innerHTML = `
    ${banner}
    <table class="score-table">
      <thead>
        <tr>
          <th>#</th><th>Kedi</th><th>Nakit</th><th>Elmas</th><th>Tablo</th><th>Yara</th><th>TOPLAM</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="display:flex;gap:10px;justify-content:center;margin-top:18px;">
      ${isHost ? `<button class="btn btn-gold btn-lg" id="btn-rematch">🔄 Lobiye Dön (Tekrar Oyna / Oyun Değiştir)</button>` : `<span class="muted">Yeni oyun için oda kurucusu bekleniyor...</span>`}
    </div>
  `;

  if (isHost) {
    $("btn-rematch").onclick = () => sendAction("return_to_lobby");
  }
  $("modal-gameover").classList.remove("hidden");
}

let powersPopulated = false;
function populateRulesPowers(powersList) {
  if (powersPopulated || !powersList || !powersList.length) return;
  powersPopulated = true;
  $("rules-powers-grid").innerHTML = powersList
    .map(
      (pw) => `
      <div class="power-rule-card">
        <strong>${pw.badge} ${escapeHtml(pw.name)} <span class="muted small">(${escapeHtml(pw.en_name)})</span></strong>
        <p>${escapeHtml(pw.description)}</p>
      </div>`
    )
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// =========================================================================
// Boot & Event Wiring
// =========================================================================

async function createRoom() {
  const cur = getSelectedHomeGame();
  const fallbackName = cur && cur.theme === "dogs" ? "Kaptan Aso" : "Don Aso";
  const name = $("input-name").value.trim() || fallbackName;
  try {
    const res = await apiPost("/api/rooms", {
      name,
      avatar_id: state.selectedHomeAvatar,
      game_mode: state.selectedHomeGameMode,
    });
    state.roomCode = res.code;
    state.playerId = res.player_id;
    saveSession();
    applyGameState(res.state);
    connectSSE();
    showToast(`${cur ? cur.name : "Oyun"} lobisi kuruldu! Kod: ${res.code}`);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function joinRoom() {
  const name = $("input-name").value.trim() || "Oyuncu";
  const code = $("input-room-code").value.trim().toUpperCase();
  if (!code) {
    showToast("Lütfen 4 harfli oda kodunu gir!", true);
    return;
  }
  try {
    const res = await apiPost(`/api/rooms/${code}/join`, {
      name,
      avatar_id: state.selectedHomeAvatar,
    });
    state.roomCode = res.code;
    state.playerId = res.player_id;
    saveSession();
    applyGameState(res.state);
    connectSSE();
    showToast(`${res.code} odasına katıldın!`);
  } catch (err) {
    showToast(err.message, true);
  }
}

function leaveRoom() {
  if (state.roomCode && state.playerId && state.game && state.game.phase === "LOBBY") {
    sendAction("remove_player", { target_id: state.playerId });
  }
  if (state.sse) {
    state.sse.close();
    state.sse = null;
  }
  clearSession();
  state.roomCode = null;
  state.playerId = null;
  state.game = null;
  state.lastVersion = 0;
  switchView("view-home");
}

async function tryRestoreSession() {
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get("room");
  if (urlRoom) {
    $("input-room-code").value = urlRoom.toUpperCase();
  }

  const raw = localStorage.getItem("pati_session");
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    if (urlRoom && urlRoom.toUpperCase() !== saved.code) return;
    const res = await fetch(`/api/rooms/${saved.code}/state?player_id=${encodeURIComponent(saved.playerId)}`);
    if (!res.ok) {
      clearSession();
      return;
    }
    const g = await res.json();
    if (g.players && g.players.some((p) => p.id === saved.playerId)) {
      state.roomCode = saved.code;
      state.playerId = saved.playerId;
      applyGameState(g);
      connectSSE();
    } else {
      clearSession();
    }
  } catch {
    clearSession();
  }
}

async function init() {
  window.sendAction = sendAction;
  renderHomeGamePicker();
  renderHomeAvatarPicker();

  // Fetch server info (for Online public URL / LAN invite URL + games catalog)
  const fetchInfo = () =>
    fetch("/api/info")
      .then((r) => r.json())
      .then((info) => {
        state.serverInfo = info;
        if (info.games && info.games.length) {
          state.gamesCatalog = info.games;
          renderHomeGamePicker();
          renderHomeAvatarPicker();
        }
        if (state.game && state.game.phase === "LOBBY") renderLobby();
        if (!info.public_url) {
          setTimeout(() => {
            fetch("/api/info")
              .then((r) => r.json())
              .then((info2) => {
                state.serverInfo = info2;
                if (state.game && state.game.phase === "LOBBY") renderLobby();
              })
              .catch(() => {});
          }, 4000);
        }
      })
      .catch(() => {});
  fetchInfo();

  // Wire buttons
  $("btn-create-room").onclick = createRoom;
  $("btn-join-room").onclick = joinRoom;
  $("input-room-code").addEventListener("keydown", (e) => {
    if (e.key === "Enter") joinRoom();
  });

  $("btn-add-bot").onclick = () => sendAction("add_bot");
  $("btn-start-game").onclick = () => sendAction("start_game");
  $("btn-leave-room").onclick = leaveRoom;
  $("toggle-powers").onchange = (e) => sendAction("update_settings", { use_powers: e.target.checked });
  $("hp-setting-cash").onchange = (e) => sendAction("update_settings", { starting_cash: Number(e.target.value) });
  $("hp-setting-auctions").onchange = (e) => sendAction("update_settings", { auctions_enabled: e.target.checked });
  $("hp-setting-fast").onchange = (e) => sendAction("update_settings", { fast_mode: e.target.checked });

  $("btn-copy-invite").onclick = () => {
    const code = state.roomCode;
    const isRemoteOrigin =
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1" &&
      !window.location.hostname.startsWith("192.168.");
    const publicBase =
      (state.serverInfo && state.serverInfo.public_url) ||
      (isRemoteOrigin ? window.location.origin : null);
    const hostUrl = publicBase
      ? `${publicBase.replace(/\/$/, "")}/?room=${code}`
      : state.serverInfo && state.serverInfo.lan_ips && state.serverInfo.lan_ips.length > 0
      ? `http://${state.serverInfo.lan_ips[0]}:${state.serverInfo.port}/?room=${code}`
      : `${window.location.origin}/?room=${code}`;
    navigator.clipboard
      ?.writeText(hostUrl)
      .then(() => showToast(`Davet linki kopyalandı: ${hostUrl}`))
      .catch(() => showToast(`Oda Kodu: ${code}`));
  };

  $("btn-my-stash").onclick = openStashModal;
  const resetCamBtn = $("btn-reset-cam");
  if (resetCamBtn) {
    resetCamBtn.onclick = () => {
      if (state.scene3d) state.scene3d.resetCamera();
    };
  }
  const toggleMuteAll = () => {
    const muted = window.patiAudio.toggleMute();
    const icon = muted ? "🔇" : "🔊";
    $("btn-toggle-mute").textContent = icon;
    if ($("hp-btn-toggle-mute")) $("hp-btn-toggle-mute").textContent = icon;
  };
  $("btn-toggle-mute").onclick = toggleMuteAll;
  if ($("hp-btn-toggle-mute")) $("hp-btn-toggle-mute").onclick = toggleMuteAll;

  // Rulebook modals & tabs
  const openRules = (defaultTabId = null) => {
    $("modal-rules").classList.remove("hidden");
    const targetTab =
      defaultTabId ||
      ((state.game && state.game.game_mode === "havpoly") ||
      (!state.game && state.selectedHomeGameMode === "havpoly")
        ? "rules-havpoly"
        : "rules-flow");
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === targetTab));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === targetTab));
  };
  $("btn-open-rules-home").onclick = () => openRules();
  $("btn-open-rules-lobby").onclick = () => openRules();
  $("btn-open-rules-game").onclick = () => openRules("rules-flow");
  if ($("hp-btn-open-rules")) $("hp-btn-open-rules").onclick = () => openRules("rules-havpoly");

  document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => $(el.dataset.close).classList.add("hidden"));
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(btn.dataset.tab).classList.add("active");
    });
  });

  // Fallback static power list for Home screen before joining any room
  populateRulesPowers([
    { badge: "🎨", name: "Koleksiyoncu", en_name: "The Collector", description: "Oyun sonunda +1 Tablo sayılır." },
    { badge: "🦊", name: "Kurnaz", en_name: "The Cunning", description: "Nişan alma bittikten sonra mermi kartını değiştirebilirsin." },
    { badge: "🐾", name: "Tatlı Pati", en_name: "The Cute", description: "Paylaşımda ayaktaysan başlamadan bir $5.000 kaparsın." },
    { badge: "👑", name: "Diktatör", en_name: "The Dictator", description: "Paylaşımda turda 1 kez rakibe bir ganimet türünü yasaklarsın." },
    { badge: "🩺", name: "Veteriner", en_name: "The Doctor", description: "Eğildiğinde veya vurulup yattığında 1 yara silersin." },
    { badge: "🤝", name: "İyi Dost", en_name: "The Good Friend", description: "Başkası Şarjör kullanınca sen de atılanlardan 1 BANG! alırsın." },
    { badge: "💰", name: "Açgözlü", en_name: "The Greedy", description: "İlk paylaşım sırasında 2 kart birden alırsın, sonra o tur pas geçersin." },
    { badge: "🃏", name: "Üçkağıtçı", en_name: "The Hustler", description: "Her tur başında bir rakipten rastgele 1 mermi çekip 1 kart verirsin." },
    { badge: "📦", name: "Hurdacı", en_name: "The Junk Dealer", description: "Turda 1 kez aldığın kartı kapalı desteden rastgele kartla değiştirirsin." },
    { badge: "⚡", name: "Çaylak", en_name: "The Kid", description: "Diğer herkes nişan aldıktan SONRA hedefini seçersin." },
    { badge: "🍀", name: "Şanslı Pati", en_name: "The Lucky Man", description: "Aynı turda 2+ BANG! yersen 0 yara alırsın ve ayakta kalırsın!" },
    { badge: "🕶️", name: "Profesyonel", en_name: "The Professional", description: "BANG! ile nişan aldığın hedef eğilirse ondan rastgele 1 ganimet çalarsın." },
    { badge: "🧠", name: "Zeki", en_name: "The Smart", description: "Hedefin eğilirse oynadığın mermiyi geri alıp başka kart atabilirsin." },
    { badge: "🥷", name: "Sinsi", en_name: "The Stealthy", description: "Eğildiğinde masada varsa anında bir $10.000 kaparsın." },
    { badge: "🛡️", name: "Yıkılmaz Tekir", en_name: "The Unbreakable", description: "3 yerine 5 yarada elenirsin." },
    { badge: "🦅", name: "Akbaba", en_name: "The Vulture", description: "Bir oyuncu elendiğinde onun kasasından rastgele 2 ganimet çalarsın." },
  ]);

  window.addEventListener("resize", () => {
    if (state.game && state.game.phase !== "LOBBY" && state.game.game_mode !== "havpoly") {
      if (typeof drawAimOverlay === "function") drawAimOverlay();
    }
  });

  await tryRestoreSession();
}

document.addEventListener("DOMContentLoaded", init);
