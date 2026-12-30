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
  HUSTLER_SWAP: "🃏 Üçkağıtçı",
  CHOOSE_BULLET: "🔫 Mermi Seç",
  HOLD_UP: "🎯 Nişan Al",
  KID_AIM: "⚡ Çaylak Nişanı",
  CUNNING_SWAP: "🦊 Kurnaz",
  GODFATHER_PRIVILEGE: "👑 Başkedi",
  COURAGE: "🦁 Cesaret",
  SMART_SWAP: "🧠 Zeki",
  SHOOTOUT_REVEAL: "💥 Çatışma",
  DICTATOR_BAN: "👑 Diktatör",
  LOOT_SHARE: "💰 Ganimet",
  GAME_OVER: "🏆 Oyun Bitti",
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

function sendSilentAction(action, payload = {}) {
  if (!state.roomCode || !state.playerId) return;
  fetch(`/api/rooms/${state.roomCode}/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      player_id: state.playerId,
      action,
      payload,
    }),
  }).catch(() => {});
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
  document.body.classList.toggle("aso-dark-view", viewId === "view-home" || viewId === "view-lobby");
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

    // Trigger SFX & 3D FX on key transitions (with per-pistol signature gunshot audio!)
    if (next.phase === "SHOOTOUT_REVEAL") {
      const evs = next.shootout_events || [];
      if (state.scene3d) {
        state.scene3d.triggerShootoutFX(evs);
      }
      const bangEvents = evs.filter((e) => e.outcome === "BANG");
      const hasClick = evs.some((e) => e.outcome === "CLICK");
      if (bangEvents.length) {
        const playersById = new Map((next.players || []).map((p) => [p.id, p]));
        bangEvents.slice(0, 3).forEach((ev, idx) => {
          const shooter = playersById.get(ev.shooter_id);
          const weaponId =
            (shooter && shooter.cosmetics && shooter.cosmetics.weapon) ||
            (ev.shooter_id === state.playerId && window.AsoStudio ? window.AsoStudio.account.equipped.weapon : "pistol-classic");
          if (idx === 0) {
            window.patiAudio.playBang(weaponId);
          } else {
            setTimeout(() => window.patiAudio.playBang(weaponId), idx * 85);
          }
        });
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

function _t(key, fallback = "") {
  return window.BatuI18n ? window.BatuI18n.t(key, fallback) : fallback || key;
}

function getLocalizedGameInfo(gameId, rawGame = null) {
  const isTr = window.BatuI18n && window.BatuI18n.getLang() === "tr";
  if (gameId === "havpoly") {
    return {
      name: isTr ? "HavPoly" : "HavPoly",
      title: _t("title_hp", "HAVPOLY"),
      logoHtml: `HAV<span>POLY</span>`,
      logoClass: "style-pop",
      img: "/assets/havpoly-board.jpg",
      tag: _t("tag_trade", "TRADE"),
      genre: _t("genre_hp", "MONOPOLY · PROPERTY & BONES"),
      desc: _t("desc_hp", rawGame?.description || ""),
    };
  }
  return {
    name: isTr ? "Pati Mafyası" : "Paw Mafia",
    title: _t("title_pm", "PAW MAFIA"),
    logoHtml: isTr ? `PATİ <span>MAFYASI</span>` : `PAW <span>MAFIA</span>`,
    logoClass: "style-noir",
    img: "/assets/pati-mafyasi-board.jpg",
    tag: _t("tag_bluff", "BLUFF"),
    genre: _t("genre_pm", "CA$H 'N GUNS · BLUFF & DEDUCTION"),
    desc: _t("desc_pm", rawGame?.description || ""),
  };
}

function getComingSoonModes() {
  const isTr = window.BatuI18n && window.BatuI18n.getLang() === "tr";
  const pSuf = _t("players_suffix", "Players");
  return [
    {
      id: "pati_yarisi",
      name: isTr ? "Pati Yarışı" : "Paw Racing",
      title: _t("title_pr", "PAW RACING"),
      img: "/assets/pati-yarisi-board.jpg",
      logoHtml: isTr ? `PATİ <span>YARIŞI</span>` : `PAW <span>RACING</span>`,
      logoClass: "style-race",
      players: `2–8 ${pSuf}`,
      tag: _t("tag_race", "RACE"),
      genre: _t("genre_pr", "ARCADE KART RACING"),
      desc: _t("desc_pr", ""),
    },
    {
      id: "kemik_avi",
      name: isTr ? "Kemik Avı" : "Bone Hunt",
      title: _t("title_bh", "BONE HUNT"),
      img: "/assets/kemik-avi-board.jpg",
      logoHtml: isTr ? `KEMİK <span>AVI</span>` : `BONE <span>HUNT</span>`,
      logoClass: "style-lime",
      players: `4–10 ${pSuf}`,
      tag: _t("tag_party", "PARTY"),
      genre: _t("genre_bh", "CHAOTIC PARTY ARENA"),
      desc: _t("desc_bh", ""),
    },
  ];
}

function renderHomeGamePicker() {
  const grid = $("home-games-grid");
  if (!grid) return;

  const pSuf = _t("players_suffix", "Players");
  const soonBadge = _t("soon_badge", "SOON");
  const comingSoonModes = getComingSoonModes();

  const playableCards = state.gamesCatalog.map((g) => {
    const loc = getLocalizedGameInfo(g.id, g);
    const sel = g.id === state.selectedHomeGameMode && !state.selectedHomePreviewSoon;
    return `
      <button type="button" class="aso-mode-tile ${sel ? "selected" : ""}" data-home-game="${g.id}">
        <div class="aso-tile-box">
          <img class="aso-tile-img" src="${loc.img}" alt="${escapeHtml(loc.name)}" />
          <div class="aso-tile-scrim"></div>
          <span class="aso-tile-badge">BATU</span>
          <div class="aso-tile-logo ${loc.logoClass}">${loc.logoHtml}</div>
          <span class="aso-tile-more" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="12" r="2.2"/></svg>
          </span>
        </div>
        <div class="aso-tile-foot">
          <div class="aso-tile-name">${escapeHtml(loc.name)}</div>
          <div class="aso-tile-meta">
            <span>${g.min_players}–${g.max_players} ${pSuf}</span>
            <span class="aso-tile-tag">${loc.tag}</span>
          </div>
        </div>
      </button>`;
  });

  const soonCards = comingSoonModes.map((m) => {
    const sel = m.id === state.selectedHomePreviewSoon;
    return `
      <button type="button" class="aso-mode-tile locked ${sel ? "selected" : ""}" data-soon-game="${m.id}">
        <div class="aso-tile-box">
          <img class="aso-tile-img" src="${m.img}" alt="${escapeHtml(m.name)}" />
          <div class="aso-tile-scrim"></div>
          <span class="aso-tile-badge">BATU</span>
          <span class="aso-tile-soon">${soonBadge}</span>
          <div class="aso-tile-logo ${m.logoClass}">${m.logoHtml}</div>
          <span class="aso-tile-more" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="12" r="2.2"/></svg>
          </span>
        </div>
        <div class="aso-tile-foot">
          <div class="aso-tile-name">${escapeHtml(m.name)}</div>
          <div class="aso-tile-meta">
            <span>${m.players}</span>
            <span class="aso-tile-tag">${m.tag}</span>
          </div>
        </div>
      </button>`;
  });

  grid.innerHTML = playableCards.concat(soonCards).join("");

  grid.querySelectorAll("[data-home-game]").forEach((el) => {
    el.addEventListener("click", () => {
      const nextId = el.dataset.homeGame;
      state.selectedHomePreviewSoon = null;
      if (state.selectedHomeGameMode !== nextId) {
        state.selectedHomeGameMode = nextId;
        const meta = getSelectedHomeGame();
        if (meta && meta.avatars && meta.avatars.length) {
          state.selectedHomeAvatar = meta.avatars[0].id;
        }
      }
      window.patiAudio.playTick();
      renderHomeGamePicker();
      renderHomeAvatarPicker();
    });
    el.addEventListener("dblclick", () => {
      window.patiAudio.playTick();
      setHomeStep(2);
    });
  });

  grid.querySelectorAll("[data-soon-game]").forEach((el) => {
    el.addEventListener("click", () => {
      state.selectedHomePreviewSoon = el.dataset.soonGame;
      window.patiAudio.playTick();
      renderHomeGamePicker();
    });
  });

  // Update Hero Backdrop & Hero Copy (100% localized EN/TR!)
  const soonObj = state.selectedHomePreviewSoon
    ? comingSoonModes.find((m) => m.id === state.selectedHomePreviewSoon)
    : null;
  const cur = getSelectedHomeGame();
  const activeBgId = soonObj ? soonObj.id : (cur ? cur.id : "pati_mafyasi");

  document.querySelectorAll(".aso-hero-img").forEach((img) => {
    img.classList.toggle("active", img.dataset.bgId === activeBgId);
  });

  const btnNext = $("btn-step1-next");
  if (soonObj) {
    if ($("home-hero-genre")) $("home-hero-genre").textContent = soonObj.genre;
    if ($("home-hero-title")) $("home-hero-title").textContent = soonObj.title;
    if ($("home-hero-desc")) $("home-hero-desc").textContent = soonObj.desc;
    if ($("home-hero-players")) $("home-hero-players").textContent = soonObj.players;
    if (btnNext) {
      btnNext.disabled = true;
      btnNext.textContent = _t("coming_soon", "COMING SOON");
    }
  } else if (cur) {
    const loc = getLocalizedGameInfo(cur.id, cur);
    if ($("home-hero-genre")) $("home-hero-genre").textContent = loc.genre;
    if ($("home-hero-title")) $("home-hero-title").textContent = loc.title;
    if ($("home-hero-desc")) $("home-hero-desc").textContent = loc.desc;
    if ($("home-hero-players")) $("home-hero-players").textContent = `${cur.min_players}–${cur.max_players} ${pSuf}`;
    if (btnNext) {
      btnNext.disabled = false;
      btnNext.innerHTML = `${_t("continue_btn", "CONTINUE")} <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`;
    }
    const createTitle = $("home-create-title");
    if (createTitle) createTitle.textContent = loc.title;
    updateHomePlayerSummaries();
  }
}

function updateHomePlayerSummaries() {
  const cur = getSelectedHomeGame();
  const rawName = ($("input-name")?.value || "").trim();
  const displayName = rawName || (window.AsoStudio ? window.AsoStudio.account.name : "Batu");
  const cosSummary = window.AsoStudio ? window.AsoStudio.getSummaryText() : "";

  const pass = $("step3-player-pass");
  if (pass && cur) {
    const loc = getLocalizedGameInfo(cur.id, cur);
    pass.textContent = `${displayName} · ${loc.name}${cosSummary ? " · " + cosSummary : ""}`;
  }
}

function setHomeStep(stepNum) {
  const clamped = Math.max(1, Math.min(3, Number(stepNum) || 1));
  if (clamped > 1 && state.selectedHomePreviewSoon) {
    state.selectedHomePreviewSoon = null;
    renderHomeGamePicker();
  }
  state.homeStep = clamped;
  updateHomePlayerSummaries();

  const homeView = $("view-home");
  if (homeView) homeView.classList.toggle("step-focus", clamped > 1);

  [1, 2, 3].forEach((n) => {
    const pane = $(`home-step-${n}`);
    if (pane) pane.classList.toggle("active", n === clamped);
  });

  document.querySelectorAll(".step-pill[data-home-step]").forEach((btn) => {
    const n = Number(btn.dataset.homeStep);
    btn.classList.toggle("active", n === clamped);
    btn.classList.toggle("done", n < clamped);
  });

  if (clamped === 2 && window.AsoStudio) {
    window.AsoStudio.activate3D();
  }
}

function renderHomeAvatarPicker() {
  updateHomePlayerSummaries();
}

function renderLobby() {
  const g = state.game;
  const me = getMe();
  const isHost = me && me.id === g.host_id;
  const meta = g.game_meta || state.gamesCatalog.find((x) => x.id === g.game_mode) || state.gamesCatalog[0];
  const minP = meta.min_players || 4;
  const maxP = meta.max_players || 8;

  const locMeta = getLocalizedGameInfo(g.game_mode, meta);
  $("lobby-room-code").textContent = g.code;
  $("lobby-player-count").textContent = g.players.length;
  $("lobby-max-players").textContent = maxP;
  $("lobby-min-badge").textContent = `${minP}–${maxP}`;
  $("lobby-game-title").textContent = `${meta.icon || ""} ${locMeta.name}`;
  $("lobby-players-heading").textContent = _t("lobby_players_heading", "Players");

  // Game Mode Switcher bar in Lobby
  const switcher = $("lobby-mode-switcher");
  if (switcher) {
    switcher.innerHTML = state.gamesCatalog
      .map((gm) => {
        const active = gm.id === g.game_mode;
        const gmLoc = getLocalizedGameInfo(gm.id, gm);
        return `
          <button class="btn ${active ? "btn-gold" : "btn-ghost"} lobby-mode-btn"
                  data-switch-mode="${gm.id}"
                  ${!isHost || active ? "disabled" : ""}>
            <span>${gm.icon} ${escapeHtml(gmLoc.name)}</span>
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
    lanBanner.innerHTML = `🌐 <code>${onlineUrl}</code>`;
  } else if (state.serverInfo && state.serverInfo.lan_ips && state.serverInfo.lan_ips.length > 0) {
    const ip = state.serverInfo.lan_ips[0];
    const lanUrl = `http://${ip}:${state.serverInfo.port}/?room=${g.code}`;
    lanBanner.classList.remove("hidden");
    lanBanner.innerHTML = `📡 <code>${lanUrl}</code>`;
  } else {
    lanBanner.classList.add("hidden");
  }

  // Players list
  const list = $("lobby-players-list");
  list.innerHTML = g.players
    .map((p) => {
      const badges = [];
      if (p.is_king || (g.prev_winner_id && p.id === g.prev_winner_id)) {
        badges.push(`<span class="pill pill-gold">${_t("king_throne_badge", "🏆 Royal Throne")}</span>`);
      }
      if (p.is_host) badges.push(`<span class="pill pill-gold">${_t("host_badge", "👑 Host")}</span>`);
      if (p.is_bot) badges.push(`<span class="pill">${_t("bot_badge", "🤖 Bot")}</span>`);
      if (me && p.id === me.id) badges.push(`<span class="pill">${_t("you_badge", "You")}</span>`);
      const canKick = isHost && p.id !== me.id;
      const cosTags = [];
      if (p.cosmetics && window.AsoStudio) {
        const isTr = window.BatuI18n && window.BatuI18n.getLang() === "tr";
        const coat = window.AsoStudio.CAT_COATS[p.cosmetics.fur];
        if (coat) cosTags.push(isTr ? coat.label : (coat.enLabel || coat.label));
        const addCos = (id) => {
          if (!id || id.endsWith("-none")) return;
          const item = window.AsoStudio.COSMETICS.find((x) => x.id === id);
          if (item) cosTags.push(isTr ? item.name : (item.enName || item.name));
        };
        addCos(p.cosmetics.hat);
        addCos(p.cosmetics.outfit);
        addCos(p.cosmetics.weapon);
        (p.cosmetics.acc || []).forEach(addCos);
      }
      return `
        <div class="lobby-player-row">
          <div class="lobby-player-info">
            ${window.PatiArt.renderAvatarSVG(p.avatar_id, "normal", 44)}
            <div>
              <strong>${escapeHtml(p.name)}</strong>
              ${cosTags.length ? `<div class="lobby-cosmetic-tags">${escapeHtml(cosTags.join(" · "))}</div>` : ""}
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
  $("btn-start-game").textContent = `🚀 ${_t("start_game", "Start Game")}`;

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
      sendAction("update_profile", {
        avatar_id: el.dataset.lobbyAv,
        cosmetics: window.AsoStudio ? window.AsoStudio.getCosmeticsPayload() : null,
      });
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

function updateFPSControlsUI(info) {
  const arena = $("felt-arena");
  const btnFps = $("btn-cam-fps");
  const btnOrbit = $("btn-cam-orbit");
  if (!info) return;

  const isFPS = info.mode === "fps";
  if (arena) arena.classList.toggle("mode-fps", isFPS);
  if (btnFps) btnFps.classList.toggle("active", isFPS);
  if (btnOrbit) btnOrbit.classList.toggle("active", !isFPS);
}

function ensureScene3D() {
  if (state.scene3d) return state.scene3d;
  const arena = $("felt-arena");
  if (!arena || typeof window.PatiScene3D === "undefined") return null;

  state.scene3d = new window.PatiScene3D(arena, {
    onSeatClick: (playerId) => handleSeatInteraction(playerId),
    onLootClick: (lootId, isGodfather) => handleLootInteraction(lootId, isGodfather),
    onBulletCardClick: (cardType) => {
      const g = state.game;
      const me = getMe();
      if (!g || !me || g.phase !== "CHOOSE_BULLET" || !me.alive || me.has_chosen_bullet) return;
      window.patiAudio.playClick();
      sendAction("choose_bullet", { card_type: cardType });
    },
    onInspectChange: () => {
      // Zero floating inspect helper textbars on screen (click anywhere or ESC releases!)
      const pill = $("fps-inspect-pill");
      if (pill) pill.classList.add("hidden");
    },
    onInspectSync: (syncData) => {
      sendSilentAction("inspect", syncData);
    },
    onCameraModeChange: (info) => {
      updateFPSControlsUI(info);
      updateEyeWoundOverlay();
    },
    onHoverChange: ({ clickable }) => {
      const ch = $("fps-crosshair");
      if (!ch) return;
      // Keep screen clean (no static reticle/laser); only subtle cursor change on clickable cats
      ch.classList.remove("is-visible", "is-target");
    },
    onFrameProject: (posMap) => {
      const cards = state._cachedSeatCards || document.querySelectorAll(".seat-card[data-seat-id]");
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const pt = posMap.get(el.dataset.seatId);
        if (!pt || !pt.visible) {
          if (el._projVis !== false) {
            el._projVis = false;
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
          }
          continue;
        }
        if (el._projVis !== true) {
          el._projVis = true;
          el.style.opacity = "";
          el.style.pointerEvents = "";
        }
        const rx = Math.round(pt.x);
        const ry = Math.round(pt.y);
        if (el._projX !== rx) {
          el._projX = rx;
          el.style.left = `${rx}px`;
        }
        if (el._projY !== ry) {
          el._projY = ry;
          el.style.top = `${ry}px`;
        }
      }
    },
  });
  return state.scene3d;
}

function handleSeatInteraction(sid) {
  const mode = state.seatClickModes.get(sid);
  if (!mode) return;
  window.patiAudio.playTick();
  if (mode === "aim") {
    if (state.scene3d && state.scene3d.onLocalAimTrigger) {
      state.scene3d.onLocalAimTrigger(sid);
    }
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

const tr = (k, fb = "") => (window.BatuI18n ? window.BatuI18n.t(k, fb) : fb || k);

let _phaseSplashTimers = [];
function triggerPhaseSplash(phase) {
  const el = $("phase-splash-overlay");
  if (!el || !phase || phase === "LOBBY") return;
  _phaseSplashTimers.forEach((id) => clearTimeout(id));
  _phaseSplashTimers = [];

  const title = tr(`phase_${phase}`, PHASE_TITLES[phase] || phase);
  const showText = (txt, isCount = false) => {
    el.textContent = txt;
    el.className = `phase-splash-overlay is-visible ${isCount ? "is-count" : ""}`;
    void el.offsetWidth;
    el.classList.add("is-pop");
  };
  const hideText = () => {
    el.className = "phase-splash-overlay";
  };

  if (["HOLD_UP", "COURAGE", "SHOOTOUT_REVEAL"].includes(phase)) {
    // Real 1-second intervals (1000ms per count: 1 ... 2 ... 3 ... PHASE!)
    showText("1", true);
    _phaseSplashTimers.push(setTimeout(() => showText("2", true), 1000));
    _phaseSplashTimers.push(setTimeout(() => showText("3", true), 2000));
    _phaseSplashTimers.push(setTimeout(() => showText(title, false), 3000));
    _phaseSplashTimers.push(setTimeout(hideText, 4400));
  } else {
    showText(title, false);
    _phaseSplashTimers.push(setTimeout(hideText, 1800));
  }
}

function renderGame() {
  const g = state.game;
  const me = getMe();

  // Bare bold white top HUD (zero pill clutter!)
  $("hud-room-badge").textContent = g.code;
  $("hud-round-badge").textContent = `${tr("round_short", "ROUND")} ${g.round_num}/${g.max_rounds}`;
  $("hud-phase-banner").textContent = tr(`phase_${g.phase}`, PHASE_TITLES[g.phase] || g.phase);
  $("hud-stash-count").textContent = me && me.loot ? me.loot.length : 0;
  $("btn-toggle-mute").textContent = window.patiAudio.muted ? "🔇" : "🔊";

  const splashKey = `${g.round_num}:${g.phase}`;
  if (state._lastSplashKey !== splashKey) {
    state._lastSplashKey = splashKey;
    triggerPhaseSplash(g.phase);
  }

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

      // Bare bold white status text (NO boxes, NO textbars, NO hearts, NO role pills!)
      let miniStateHtml = "";
      if (!p.alive) {
        miniStateHtml = `<span class="seat-mini-state danger">${tr("status_dead", "DEAD")}</span>`;
      } else if (p.shot_this_round && g.phase === "SHOOTOUT_REVEAL") {
        miniStateHtml = `<span class="seat-mini-state danger">${tr("status_shot", "SHOT")}</span>`;
      } else if (!p.standing && ["SMART_SWAP", "SHOOTOUT_REVEAL", "LOOT_SHARE", "DICTATOR_BAN"].includes(g.phase)) {
        miniStateHtml = `<span class="seat-mini-state">${tr("status_ducked", "DUCKED")}</span>`;
      } else if (g.phase === "CHOOSE_BULLET" && p.has_chosen_bullet) {
        miniStateHtml = `<span class="seat-mini-state ok">${tr("status_ready", "READY")}</span>`;
      } else if (g.phase === "HOLD_UP" && p.has_aimed) {
        miniStateHtml = `<span class="seat-mini-state ok">${tr("status_locked", "AIMED")}</span>`;
      } else if (g.phase === "COURAGE" && p.has_chosen_courage) {
        miniStateHtml = `<span class="seat-mini-state ok">${tr("status_picked", "PICKED")}</span>`;
      } else if (isActiveLootTurn) {
        miniStateHtml = `<span class="seat-mini-state turn">${tr("status_picking", "LOOTING")}</span>`;
      }

      const EMOTE_ICONS = { ok: "👌", middle: "🖕", thumbsup: "👍", peace: "✌️", horns: "🤘", wave: "👋" };
      const recentEmote =
        p.last_emote && p.last_emote.ts && Date.now() / 1000 - p.last_emote.ts < 4.5
          ? EMOTE_ICONS[p.last_emote.gesture] || ""
          : "";
      const emoteHtml = recentEmote ? `<span class="seat-emote-bubble">${recentEmote}</span>` : "";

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

      const isKing = p.is_king || (g.prev_winner_id && p.id === g.prev_winner_id);
      return `
        <div class="${classes}"
             data-seat-id="${p.id}"
             data-click-mode="${clickMode}"
             style="left:${px}%; top:${py}%;">
          ${emoteHtml}
          <span class="seat-name" title="${escapeHtml(p.name)}">${isKing ? "🏆 " : ""}${escapeHtml(p.name)}</span>
          ${miniStateHtml}
        </div>`;
    })
    .join("");

  updateEyeWoundOverlay();

  // Bind seat nameplate clicks & FPS hover aim tracking!
  container.querySelectorAll(".seat-card[data-seat-id]").forEach((card) => {
    const sid = card.dataset.seatId;
    const mode = card.dataset.clickMode;
    card.addEventListener("pointerenter", () => {
      if (state.scene3d && state.scene3d.setHoveredSeat) state.scene3d.setHoveredSeat(sid);
    });
    card.addEventListener("pointerleave", () => {
      if (state.scene3d && state.scene3d.setHoveredSeat) state.scene3d.setHoveredSeat(null);
    });
    if (!mode) return;
    card.addEventListener("click", () => handleSeatInteraction(sid));
  });
}

function updateEyeWoundOverlay() {
  const ov = $("fps-eye-wound-overlay");
  if (!ov) return;
  const me = getMe();
  const isFPS = !state.scene3d || state.scene3d.cameraMode === "fps";
  const rightEyeBlind = Boolean(isFPS && me && me.alive && (me.wounds || 0) >= 1);
  ov.classList.toggle("is-blind-right", rightEyeBlind);
}

function drawAimOverlay() {
  // Handled in real-time 3D WebGL by PatiScene3D
}

function formatShootoutRow(e) {
  const s = escapeHtml(e.shooter_name || "");
  const t = escapeHtml(e.target_name || "");
  if (e.outcome === "BANG") {
    return `<span class="shootout-main">💥 ${s} → ${t}</span><span class="shootout-tag bang">BANG</span>`;
  }
  if (e.outcome === "CLICK") {
    return `<span class="shootout-main">🔫 ${s} → ${t}</span><span class="shootout-tag">BOŞ</span>`;
  }
  if (e.outcome === "DUCKED") {
    return `<span class="shootout-main">🐔 ${s}</span><span class="shootout-tag">EĞİLDİ</span>`;
  }
  if (e.outcome === "TARGET_DUCKED") {
    return `<span class="shootout-main">🐔 ${s} → ${t}</span><span class="shootout-tag">EĞİLDİ</span>`;
  }
  if (e.outcome === "PROFESSIONAL_STEAL") {
    return `<span class="shootout-main">🕶️ ${s} → ${t}</span><span class="shootout-tag gold">ÇALDI</span>`;
  }
  if (e.outcome === "LUCKY_DODGE") {
    return `<span class="shootout-main">🍀 ${t}</span><span class="shootout-tag gold">KURTULDU</span>`;
  }
  return `<span class="shootout-main">${escapeHtml(e.text)}</span>`;
}

function renderCenterTable() {
  const g = state.game;
  const me = getMe();
  const tableCenter = $("table-center");
  const header = $("center-header");
  const content = $("center-content");

  const isShootout = g.phase === "SHOOTOUT_REVEAL";

  if (tableCenter) {
    tableCenter.classList.toggle("shootout-right-log", isShootout);
    // Hide the redundant 💰 Ganimet (8) pill completely — only show subtle right-side log during SHOOTOUT_REVEAL!
    tableCenter.classList.toggle("loot-3d-hidden", !isShootout);
    tableCenter.classList.remove("fps-loot-collapsed");
  }

  if (isShootout) {
    header.textContent = tr("phase_SHOOTOUT_REVEAL", "SHOOTOUT");
    const events = g.shootout_events || [];
    content.innerHTML = `
      <div class="shootout-list">
        ${events
          .map((e) => `<div class="shootout-row ${e.outcome}">${formatShootoutRow(e)}</div>`)
          .join("")}
      </div>`;
    return;
  }

  const isMyLootTurn = g.phase === "LOOT_SHARE" && me && g.current_loot_picker_id === me.id;
  const banned = g.dictator_banned_category;

  if (g.phase === "LOOT_SHARE") {
    const picker = getPlayer(g.current_loot_picker_id);
    const banTxt = banned ? ` • ⛔ ${LOOT_CATEGORY_LABELS[banned] || banned}` : "";
    header.textContent = isMyLootTurn
      ? `💰 Ganimet Seç${state.greedyMode ? " (2 Kart)" : ""}${banTxt}`
      : `💰 ${picker ? picker.name : ""}${banTxt}`;
  } else if (g.phase === "DICTATOR_BAN") {
    header.textContent = "👑 Diktatör";
  } else {
    header.textContent = `💰 Ganimet (${g.center_loot.length})`;
  }

  // Render loot cards + Godfather token
  const cardsHtml = g.center_loot
    .map((card) => {
      const isBanned = isMyLootTurn && banned === card.type;
      const isSelected = state.greedySelectedIds.includes(card.id);
      const clickable = isMyLootTurn && !isBanned;

      return `
        <div class="loot-card type-${card.type} ${clickable ? "clickable" : ""} ${isSelected ? "selected" : ""} ${isBanned ? "banned" : ""}"
             data-loot-id="${card.id}">
          ${window.PatiArt.renderLootIconSVG(card)}
          <div class="loot-card-label">${escapeHtml(card.label)}</div>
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
        <div class="loot-card-label">Başkedi</div>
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

  // Role Card & BANG!/CLICK Cards now live physically on the 3D casino table!
  powerBox.innerHTML = "";
  handBox.innerHTML = "";

  const bangs = me.hand ? me.hand.BANG : 0;
  const clicks = me.hand ? me.hand.CLICK : 0;

  // Center: Contextual Phase Controls (minimal & scannable)
  if (!me.alive && g.phase !== "SHOOTOUT_REVEAL" && g.phase !== "GAME_OVER") {
    controls.innerHTML = `<div class="dock-prompt">💀 Elendin</div>`;
    return;
  }

  const myPowerId = me.power ? me.power.id : null;

  if (g.phase === "HUSTLER_SWAP") {
    if (myPowerId === "hustler") {
      if (!state.hustlerTarget) {
        controls.innerHTML = `
          <div class="dock-prompt">🃏 Rakip seç</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost btn-sm" id="btn-hustler-skip">Pas</button>
          </div>`;
        $("btn-hustler-skip").onclick = () => sendAction("hustler_swap", { skip: true });
      } else {
        const tgt = getPlayer(state.hustlerTarget);
        controls.innerHTML = `
          <div class="dock-prompt">🃏 ${escapeHtml(tgt.name)} ↔ ver</div>
          <div class="dock-btn-row">
            <button class="btn btn-slate btn-sm" id="btn-hustler-click" ${clicks === 0 ? "disabled" : ""}>CLICK</button>
            <button class="btn btn-crimson btn-sm" id="btn-hustler-bang" ${bangs === 0 ? "disabled" : ""}>BANG!</button>
            <button class="btn btn-ghost btn-sm" id="btn-hustler-cancel">Geri</button>
          </div>`;
        $("btn-hustler-click").onclick = () => sendAction("hustler_swap", { target_id: state.hustlerTarget, give_card: "CLICK" });
        $("btn-hustler-bang").onclick = () => sendAction("hustler_swap", { target_id: state.hustlerTarget, give_card: "BANG" });
        $("btn-hustler-cancel").onclick = () => { state.hustlerTarget = null; renderGame(); };
      }
    } else {
      controls.innerHTML = `<div class="dock-prompt">🃏 Üçkağıtçı...</div>`;
    }
    return;
  }

  if (g.phase === "CHOOSE_BULLET") {
    if (!me.has_chosen_bullet) {
      // Physical 3D BANG! & CLICK cards sit right on the emerald felt — zero bottom buttons!
      controls.innerHTML = "";
    } else {
      controls.innerHTML = `<div class="dock-prompt">✓ ${me.chosen_bullet} • Bekleniyor...</div>`;
    }
    return;
  }

  if (g.phase === "HOLD_UP") {
    if (myPowerId === "kid") {
      controls.innerHTML = `<div class="dock-prompt">⚡ Çaylak • Bekleniyor...</div>`;
    } else if (!me.has_aimed) {
      controls.innerHTML = `<div class="dock-prompt">🎯 Hedef seç (${me.chosen_bullet})</div>`;
    } else {
      const tgt = getPlayer(me.target_id);
      controls.innerHTML = `<div class="dock-prompt">🎯 ${tgt ? escapeHtml(tgt.name) : ""} • Bekleniyor...</div>`;
    }
    return;
  }

  if (g.phase === "KID_AIM") {
    if (myPowerId === "kid") {
      controls.innerHTML = `<div class="dock-prompt">⚡ Hedef seç</div>`;
    } else {
      controls.innerHTML = `<div class="dock-prompt">⚡ Çaylak...</div>`;
    }
    return;
  }

  if (g.phase === "CUNNING_SWAP") {
    if (myPowerId === "cunning") {
      const opp = me.chosen_bullet === "BANG" ? "CLICK" : "BANG";
      controls.innerHTML = `
        <div class="dock-prompt">🦊 ${me.chosen_bullet} → ${opp}?</div>
        <div class="dock-btn-row">
          <button class="btn btn-gold" id="btn-cunning-yes">🔄 Değiştir</button>
          <button class="btn btn-ghost" id="btn-cunning-no">Kalsın</button>
        </div>`;
      $("btn-cunning-yes").onclick = () => sendAction("cunning_swap", { swap: true });
      $("btn-cunning-no").onclick = () => sendAction("cunning_swap", { swap: false });
    } else {
      controls.innerHTML = `<div class="dock-prompt">🦊 Kurnaz...</div>`;
    }
    return;
  }

  if (g.phase === "GODFATHER_PRIVILEGE") {
    if (me.id === g.godfather_id) {
      if (!state.gfSelectedShooter) {
        controls.innerHTML = `
          <div class="dock-prompt">👑 Nişancı seç</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost" id="btn-gf-skip">Pas</button>
          </div>`;
        $("btn-gf-skip").onclick = () => sendAction("godfather_command", { skip: true });
      } else {
        const sh = getPlayer(state.gfSelectedShooter);
        controls.innerHTML = `
          <div class="dock-prompt">👑 ${escapeHtml(sh.name)} → yeni hedef</div>
          <div class="dock-btn-row">
            <button class="btn btn-ghost btn-sm" id="btn-gf-back">Geri</button>
            <button class="btn btn-ghost btn-sm" id="btn-gf-skip2">Pas</button>
          </div>`;
        $("btn-gf-back").onclick = () => { state.gfSelectedShooter = null; renderGame(); };
        $("btn-gf-skip2").onclick = () => sendAction("godfather_command", { skip: true });
      }
    } else {
      const gf = getPlayer(g.godfather_id);
      controls.innerHTML = `<div class="dock-prompt">👑 ${gf ? escapeHtml(gf.name) : "Başkedi"}...</div>`;
    }
    return;
  }

  if (g.phase === "COURAGE") {
    const gunsOnMe = g.players.filter((p) => p.alive && p.target_id === me.id).length;
    if (!me.has_chosen_courage) {
      const threatHtml =
        gunsOnMe > 0
          ? `<div class="dock-prompt">⚠️ ${gunsOnMe}</div>`
          : "";
      controls.innerHTML = `
        ${threatHtml}
        <div class="dock-btn-row">
          <button class="btn btn-emerald btn-sm" id="btn-stay">${tr("btn_stay", "STAY")}</button>
          <button class="btn btn-slate btn-sm" id="btn-duck">${tr("btn_duck", "DUCK")}</button>
        </div>`;
      $("btn-stay").onclick = () => { window.patiAudio.playTick(); sendAction("choose_courage", { choice: "STAY" }); };
      $("btn-duck").onclick = () => { window.patiAudio.playDuck(); sendAction("choose_courage", { choice: "DUCK" }); };
    } else {
      controls.innerHTML = `<div class="dock-prompt">${me.courage_choice === "STAY" ? tr("btn_stay", "STAY") : tr("btn_duck", "DUCK")}</div>`;
    }
    return;
  }

  if (g.phase === "SMART_SWAP") {
    if (myPowerId === "smart") {
      const opp = me.chosen_bullet === "BANG" ? "CLICK" : "BANG";
      controls.innerHTML = `
        <div class="dock-prompt">🧠 ${me.chosen_bullet} kurtar?</div>
        <div class="dock-btn-row">
          <button class="btn btn-gold" id="btn-smart-yes">Kurtar (${opp} at)</button>
          <button class="btn btn-ghost" id="btn-smart-no">Kalsın</button>
        </div>`;
      $("btn-smart-yes").onclick = () => sendAction("smart_swap", { swap: true });
      $("btn-smart-no").onclick = () => sendAction("smart_swap", { swap: false });
    } else {
      controls.innerHTML = `<div class="dock-prompt">🧠 Zeki...</div>`;
    }
    return;
  }

  if (g.phase === "SHOOTOUT_REVEAL") {
    controls.innerHTML = `
      <div class="dock-btn-row">
        <button class="btn btn-gold" id="btn-confirm-shootout" ${me.ready_to_continue ? "disabled" : ""}>
          ${me.ready_to_continue ? "✓ Bekleniyor..." : "Devam →"}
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
        <div class="dock-prompt">👑 ${tgt ? escapeHtml(tgt.name) : ""} — yasakla</div>
        <div class="dock-btn-row">
          ${cats
            .map((c) => `<button class="btn btn-crimson btn-sm" data-ban="${c}">${LOOT_CATEGORY_LABELS[c] || c}</button>`)
            .join("")}
          <button class="btn btn-ghost btn-sm" id="btn-dict-skip">Pas</button>
        </div>`;
      controls.querySelectorAll("[data-ban]").forEach((btn) => {
        btn.onclick = () => sendAction("dictator_ban", { category: btn.dataset.ban });
      });
      $("btn-dict-skip").onclick = () => sendAction("dictator_ban", { skip: true });
    } else {
      controls.innerHTML = `<div class="dock-prompt">👑 Diktatör...</div>`;
    }
    return;
  }

  if (g.phase === "LOOT_SHARE") {
    const isMyTurn = g.current_loot_picker_id === me.id;
    if (!isMyTurn) {
      const picker = getPlayer(g.current_loot_picker_id);
      controls.innerHTML = `<div class="dock-prompt">💰 ${picker ? escapeHtml(picker.name) : ""} seçiyor...</div>`;
      return;
    }

    const canGreedy = myPowerId === "greedy" && me.loot_picks_this_round === 0 && g.center_loot.length >= 2;
    const canJunk = myPowerId === "junk_dealer" && !g.junk_dealer_used_this_round && g.future_piles_count > 0;

    controls.innerHTML = `
      <div class="dock-prompt">💰 Kart seç</div>
      ${
        canGreedy || canJunk
          ? `<div class="dock-btn-row">
              ${
                canGreedy
                  ? `<button class="btn ${state.greedyMode ? "btn-gold" : "btn-ghost"} btn-sm" id="btn-toggle-greedy">
                      💰 2 Kart ${state.greedyMode ? `(${state.greedySelectedIds.length}/2)` : ""}
                     </button>`
                  : ""
              }
              ${
                canJunk
                  ? `<button class="btn ${state.junkDealerToggle ? "btn-gold" : "btn-ghost"} btn-sm" id="btn-toggle-junk">
                      📦 Değiştir ${state.junkDealerToggle ? "✓" : ""}
                     </button>`
                  : ""
              }
            </div>`
          : ""
      }`;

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

  controls.innerHTML = `<div class="dock-prompt">🏆 Oyun bitti</div>`;
}

function renderLogAndNotices() {
  const g = state.game;
  const logEl = $("game-log");
  const entries = g.log || [];
  logEl.innerHTML = entries
    .map((item) => `<div class="log-entry ${item.kind}">${escapeHtml(item.text)}</div>`)
    .join("");
  logEl.scrollTop = logEl.scrollHeight;

  // Show live ticker only for high-signal events (power/danger/highlight), not routine info text
  const ticker = $("live-log-ticker");
  if (ticker && entries.length > 0) {
    const latest = entries[entries.length - 1];
    const showInTicker = latest && ["danger", "power", "highlight"].includes(latest.kind);
    if (showInTicker && latest.text !== state._lastTickerText) {
      state._lastTickerText = latest.text;
      ticker.textContent = latest.text;
      ticker.className = `live-log-ticker ${latest.kind}`;
      clearTimeout(state._tickerTimer);
      state._tickerTimer = setTimeout(() => {
        ticker.classList.add("hidden");
      }, 2800);
    }
  }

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
      <div><strong>Nakit:</strong> ${fmtMoney(bd.bills)}</div>
      <div><strong>Elmas (${bd.diamond_count}):</strong> ${fmtMoney(bd.diamonds)}</div>
      <div><strong>Tablo (${bd.painting_count}):</strong> ${fmtMoney(bd.paintings)}</div>
      <div style="margin-top:6px;font-size:1.05rem;color:var(--gold-bright)"><strong>Toplam:</strong> ${fmtMoney(bd.total)}</div>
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
  const didIWin = Boolean(winner && me && winner.id === me.id);
  const matchKey = `${g.code}_pm_${g.round || 8}_${winner ? winner.id : "none"}`;
  const earnedCoins = window.AsoStudio ? window.AsoStudio.awardMatchCoins(matchKey, didIWin) : 0;
  const rewardHtml = earnedCoins > 0
    ? `<div class="gameover-coin-reward"><svg class="paw-coin-svg" width="20" height="20"><use href="#icon-paw-coin" /></svg> +${earnedCoins} Pati Parası Kazandın!</div>`
    : "";

  const banner = winner
    ? `<div style="text-align:center;margin-bottom:14px;">
         ${window.PatiArt.renderCatSVG(winner.avatar_id, "normal", 96)}
         <h3 style="color:var(--gold-bright);font-size:1.5rem;margin-top:6px;">👑 ${escapeHtml(winner.name)} KAZANDI!</h3>
         <div class="pill pill-gold" style="margin-top:6px;font-size:1rem;">Toplam Servet: ${fmtMoney(winner.total)}</div>
         <div>${rewardHtml}</div>
       </div>`
    : `<div style="text-align:center;margin-bottom:14px;">
         <h3 style="color:#ff8a80;">💀 Hayatta Kalan Olmadı!</h3>
         <div>${rewardHtml}</div>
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
  if (titleEl) titleEl.textContent = "🏆 Oyun Sonu";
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
      ${isHost ? `<button class="btn btn-gold btn-lg" id="btn-rematch">🔄 Lobiye Dön</button>` : `<span class="muted">Kurucu bekleniyor...</span>`}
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
  const fallbackName = cur && cur.theme === "dogs" ? "Kaptan Batu" : "Don Batu";
  const name = $("input-name").value.trim() || (window.AsoStudio ? window.AsoStudio.account.name : fallbackName);
  const avatarId =
    cur && cur.theme === "cats" && window.AsoStudio
      ? window.AsoStudio.getAvatarIdForFur()
      : state.selectedHomeAvatar;
  const cosmetics = window.AsoStudio ? window.AsoStudio.getCosmeticsPayload() : null;
  try {
    const res = await apiPost("/api/rooms", {
      name,
      avatar_id: avatarId,
      game_mode: state.selectedHomeGameMode,
      cosmetics,
    });
    state.roomCode = res.code;
    state.playerId = res.player_id;
    saveSession();
    applyGameState(res.state);
    connectSSE();
    const locCur = cur ? getLocalizedGameInfo(cur.id, cur) : null;
    const isTr = window.BatuI18n && window.BatuI18n.getLang() === "tr";
    showToast(isTr ? `${locCur ? locCur.name : "Oyun"} lobisi kuruldu! Kod: ${res.code}` : `${locCur ? locCur.name : "Game"} lobby created! Code: ${res.code}`);
  } catch (err) {
    showToast(err.message, true);
  }
}

async function joinRoom() {
  const name = $("input-name").value.trim() || (window.AsoStudio ? window.AsoStudio.account.name : "Oyuncu");
  const code = $("input-room-code").value.trim().toUpperCase();
  if (!code) {
    showToast("Lütfen 4 harfli oda kodunu gir!", true);
    return;
  }
  const avatarId = window.AsoStudio ? window.AsoStudio.getAvatarIdForFur() : state.selectedHomeAvatar;
  const cosmetics = window.AsoStudio ? window.AsoStudio.getCosmeticsPayload() : null;
  try {
    const res = await apiPost(`/api/rooms/${code}/join`, {
      name,
      avatar_id: avatarId,
      cosmetics,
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
  setHomeStep(1);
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
      // Keep server cosmetics synced when restoring into LOBBY
      if (g.phase === "LOBBY" && window.AsoStudio) {
        const localCos = window.AsoStudio.getCosmeticsPayload();
        const meNow = (g.players || []).find((p) => p.id === saved.playerId);
        if (meNow && JSON.stringify(meNow.cosmetics || {}) !== JSON.stringify(localCos)) {
          sendAction("update_profile", {
            avatar_id: window.AsoStudio.getAvatarIdForFur(),
            cosmetics: localCos,
          });
        }
      }
    } else {
      clearSession();
    }
  } catch {
    clearSession();
  }
}

async function init() {
  window.sendAction = sendAction;
  window.showToast = showToast;
  if (window.AsoStudio) {
    window.AsoStudio.wireStudioUI(() => updateHomePlayerSummaries());
  }
  renderHomeGamePicker();
  renderHomeAvatarPicker();

  const btnHudCoins = $("btn-hud-coins");
  if (btnHudCoins) {
    btnHudCoins.onclick = () => {
      window.patiAudio.playTick();
      if (window.AsoStudio) window.AsoStudio.openShopTab();
      setHomeStep(2);
    };
  }
  const btnHudQuickJoin = $("btn-hud-quick-join");
  if (btnHudQuickJoin) {
    btnHudQuickJoin.onclick = () => {
      window.patiAudio.playTick();
      setHomeStep(3);
      setTimeout(() => $("input-room-code")?.focus(), 140);
    };
  }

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

  // Wire Home 3-Step Paw Wizard navigation
  document.querySelectorAll(".step-pill[data-home-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.patiAudio.playTick();
      setHomeStep(Number(btn.dataset.homeStep));
    });
  });
  const btnStep1Next = $("btn-step1-next");
  if (btnStep1Next) btnStep1Next.onclick = () => { window.patiAudio.playTick(); setHomeStep(2); };
  const btnStep2Back = $("btn-step2-back");
  if (btnStep2Back) btnStep2Back.onclick = () => { window.patiAudio.playTick(); setHomeStep(1); };
  const btnStep2Next = $("btn-step2-next");
  if (btnStep2Next) {
    btnStep2Next.onclick = () => {
      window.patiAudio.playTick();
      if (window.AsoStudio && window.AsoStudio.hasUnboughtPreview && window.AsoStudio.hasUnboughtPreview()) {
        showToast(`"${window.AsoStudio.getPreviewItemName()}" henüz alınmadı — kuşanmak için SATIN AL butonuna bas!`, true);
      }
      setHomeStep(3);
    };
  }
  const btnStep3Back = $("btn-step3-back");
  if (btnStep3Back) btnStep3Back.onclick = () => { window.patiAudio.playTick(); setHomeStep(2); };
  const btnQuickJoin = $("btn-home-quick-join");
  if (btnQuickJoin) {
    btnQuickJoin.onclick = () => {
      window.patiAudio.playTick();
      setHomeStep(3);
      setTimeout(() => $("input-room-code")?.focus(), 140);
    };
  }
  const inputName = $("input-name");
  if (inputName) {
    inputName.addEventListener("input", updateHomePlayerSummaries);
    inputName.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        window.patiAudio.playTick();
        setHomeStep(3);
      }
    });
  }
  setHomeStep(1);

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
  const toggleLogBtn = $("btn-toggle-log");
  const closeLogBtn = $("btn-close-log");
  const sideDrawer = $("side-drawer");
  if (toggleLogBtn && sideDrawer) {
    toggleLogBtn.onclick = () => sideDrawer.classList.toggle("is-open");
  }
  if (closeLogBtn && sideDrawer) {
    closeLogBtn.onclick = () => sideDrawer.classList.remove("is-open");
  }
  const resetCamBtn = $("btn-reset-cam");
  if (resetCamBtn) {
    resetCamBtn.onclick = () => {
      if (state.scene3d) state.scene3d.resetCamera();
    };
  }
  const camFpsBtn = $("btn-cam-fps");
  if (camFpsBtn) {
    camFpsBtn.onclick = () => {
      if (state.scene3d) state.scene3d.setCameraMode("fps");
    };
  }
  const camOrbitBtn = $("btn-cam-orbit");
  if (camOrbitBtn) {
    camOrbitBtn.onclick = () => {
      if (state.scene3d) state.scene3d.setCameraMode("orbit");
    };
  }
  // Wire 3D Inspect Exit Button & Keyboard Shortcuts (1-6 for 3D Cat-Paw Hand Gestures!)
  const exitInspectBtn = $("btn-exit-inspect");
  if (exitInspectBtn) {
    exitInspectBtn.onclick = () => {
      if (state.scene3d && state.scene3d.stopInspect) state.scene3d.stopInspect();
    };
  }
  let lastGestureAt = 0;
  const triggerGesture = (gestureId) => {
    if (!state.game || state.game.phase === "LOBBY" || state.game.game_mode === "havpoly") return;
    const now = performance.now();
    if (now - lastGestureAt < 380) return;
    lastGestureAt = now;
    if (state.scene3d && state.scene3d.triggerHandGesture) {
      state.scene3d.triggerHandGesture(gestureId);
    }
    window.patiAudio.playTick();
    sendAction("emote", { gesture: gestureId });
  };

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
    if (!state.game || state.game.phase === "LOBBY" || state.game.game_mode === "havpoly") return;
    if (!state.scene3d) return;
    if (e.key === "v" || e.key === "V") {
      state.scene3d.toggleCameraMode();
    } else if (e.key === "r" || e.key === "R") {
      if (state.scene3d.triggerCylinderRouletteSpin) state.scene3d.triggerCylinderRouletteSpin();
    } else if (e.key === "Escape") {
      if (state.scene3d.stopInspect) state.scene3d.stopInspect();
    } else {
      const gMap = {
        "1": "ok", Digit1: "ok", Numpad1: "ok",
        "2": "middle", Digit2: "middle", Numpad2: "middle",
        "3": "thumbsup", Digit3: "thumbsup", Numpad3: "thumbsup",
        "4": "peace", Digit4: "peace", Numpad4: "peace",
        "5": "horns", Digit5: "horns", Numpad5: "horns",
        "6": "wave", Digit6: "wave", Numpad6: "wave",
      };
      const gest = gMap[e.key] || gMap[e.code];
      if (gest) triggerGesture(gest);
    }
  });
  const syncBgmHudIcons = () => {
    const on = Boolean(window.patiAudio && window.patiAudio.bgmEnabled && !window.patiAudio.muted);
    const label = on ? "🎵" : "🎵";
    const op = on ? "1" : "0.42";
    if ($("btn-toggle-bgm")) {
      $("btn-toggle-bgm").textContent = label;
      $("btn-toggle-bgm").style.opacity = op;
    }
    if ($("hp-btn-toggle-bgm")) {
      $("hp-btn-toggle-bgm").textContent = label;
      $("hp-btn-toggle-bgm").style.opacity = op;
    }
  };
  const toggleMuteAll = () => {
    const muted = window.patiAudio.toggleMute();
    const icon = muted ? "🔇" : "🔊";
    $("btn-toggle-mute").textContent = icon;
    if ($("hp-btn-toggle-mute")) $("hp-btn-toggle-mute").textContent = icon;
    syncBgmHudIcons();
  };
  const toggleBgmOnly = () => {
    if (!window.patiAudio) return;
    window.patiAudio.toggleBgm();
    syncBgmHudIcons();
    syncSettingsModalUI();
  };
  $("btn-toggle-mute").onclick = toggleMuteAll;
  if ($("hp-btn-toggle-mute")) $("hp-btn-toggle-mute").onclick = toggleMuteAll;
  if ($("btn-toggle-bgm")) $("btn-toggle-bgm").onclick = toggleBgmOnly;
  if ($("hp-btn-toggle-bgm")) $("hp-btn-toggle-bgm").onclick = toggleBgmOnly;
  syncBgmHudIcons();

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

  // Main Menu Settings Modal (Language EN/TR, Graphics High/Max FPS, Sound, Fullscreen)
  const toggleFullscreenMode = (forceState = null) => {
    const isFs = Boolean(document.fullscreenElement);
    const wantFs = forceState === null ? !isFs : Boolean(forceState);
    if (wantFs && !isFs) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (!wantFs && isFs) {
      document.exitFullscreen?.().catch(() => {});
    }
  };
  const syncSettingsModalUI = () => {
    const lang = window.BatuI18n ? window.BatuI18n.getLang() : "en";
    const perf = window.BatuI18n ? window.BatuI18n.getPerfMode() : "high";
    const muted = window.patiAudio && window.patiAudio.muted;
    const bgmOn = window.patiAudio ? window.patiAudio.bgmEnabled : true;
    const bgmVolPct = Math.round(((window.patiAudio && typeof window.patiAudio.bgmVolume === "number") ? window.patiAudio.bgmVolume : 0.28) * 100);
    const isFs = Boolean(document.fullscreenElement);
    document.querySelectorAll("[data-set-lang]").forEach((b) => b.classList.toggle("active", b.dataset.setLang === lang));
    document.querySelectorAll("[data-set-perf]").forEach((b) => b.classList.toggle("active", b.dataset.setPerf === perf));
    document.querySelectorAll("[data-set-sound]").forEach((b) => b.classList.toggle("active", b.dataset.setSound === (muted ? "off" : "on")));
    document.querySelectorAll("[data-set-bgm]").forEach((b) => b.classList.toggle("active", b.dataset.setBgm === (bgmOn ? "on" : "off")));
    if ($("setting-bgm-vol")) $("setting-bgm-vol").value = String(bgmVolPct);
    if ($("setting-bgm-vol-val")) $("setting-bgm-vol-val").textContent = `${bgmVolPct}%`;
    document.querySelectorAll("[data-set-display]").forEach((b) => b.classList.toggle("active", b.dataset.setDisplay === (isFs ? "fullscreen" : "windowed")));
    syncBgmHudIcons();
    const fsBtn = $("btn-toggle-fullscreen");
    if (fsBtn) fsBtn.textContent = isFs ? "🗗" : "⛶";
  };
  const quitGameApp = () => {
    window.patiAudio.playTick();
    fetch("/api/quit", { method: "POST" })
      .catch(() => {})
      .finally(() => {
        try { window.close(); } catch (_) {}
      });
  };
  if ($("btn-quit-game")) $("btn-quit-game").onclick = quitGameApp;
  if ($("btn-settings-quit")) $("btn-settings-quit").onclick = quitGameApp;
  if ($("btn-game-quit")) $("btn-game-quit").onclick = quitGameApp;

  if ($("btn-toggle-fullscreen")) {
    $("btn-toggle-fullscreen").onclick = () => toggleFullscreenMode();
  }
  document.addEventListener("fullscreenchange", () => {
    syncSettingsModalUI();
    if (state.scene3d && state.scene3d.resize) {
      setTimeout(() => state.scene3d.resize(), 60);
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.key === "F11") {
      e.preventDefault();
      toggleFullscreenMode();
    }
  });
  if ($("btn-open-settings")) {
    $("btn-open-settings").onclick = () => {
      syncSettingsModalUI();
      $("modal-settings").classList.remove("hidden");
    };
  }
  document.querySelectorAll("[data-set-display]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleFullscreenMode(btn.dataset.setDisplay === "fullscreen");
      setTimeout(syncSettingsModalUI, 80);
    });
  });
  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.BatuI18n) window.BatuI18n.setLang(btn.dataset.setLang);
      syncSettingsModalUI();
      renderHomeGamePicker();
      if (window.AsoStudio && window.AsoStudio.refreshLang) window.AsoStudio.refreshLang();
      if (state.scene3d && state.scene3d.forceRebuildLanguageCards) {
        state.scene3d.forceRebuildLanguageCards();
      }
      if (state.game) {
        if (state.game.phase === "LOBBY") renderLobby();
        else renderGame();
      }
    });
  });
  document.querySelectorAll("[data-set-perf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.BatuI18n) window.BatuI18n.setPerfMode(btn.dataset.setPerf);
      syncSettingsModalUI();
      if (state.scene3d && state.scene3d.applyGraphicsQuality) {
        state.scene3d.applyGraphicsQuality(btn.dataset.setPerf);
      }
    });
  });
  document.querySelectorAll("[data-set-sound]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wantMute = btn.dataset.setSound === "off";
      if (window.patiAudio && Boolean(window.patiAudio.muted) !== wantMute) {
        toggleMuteAll();
      }
      syncSettingsModalUI();
    });
  });
  document.querySelectorAll("[data-set-bgm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wantOn = btn.dataset.setBgm === "on";
      if (window.patiAudio) window.patiAudio.setBgmEnabled(wantOn);
      syncSettingsModalUI();
    });
  });
  if ($("setting-bgm-vol")) {
    $("setting-bgm-vol").addEventListener("input", (e) => {
      const pct = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
      if ($("setting-bgm-vol-val")) $("setting-bgm-vol-val").textContent = `${pct}%`;
      if (window.patiAudio) window.patiAudio.setBgmVolume(pct / 100);
    });
  }
  syncSettingsModalUI();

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
