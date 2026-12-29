/**
 * HavPoly (Köpek Monopoly) — Interactive 11x11 Tabletop Controller
 * Part of Aso'nun Boardgamesi multi-game hub.
 */

(function () {
  const PLAYER_COLORS = [
    "#f39c12",
    "#3498db",
    "#e74c3c",
    "#2ecc71",
    "#9b59b6",
    "#1abc9c",
  ];

  const GROUP_HEX = {
    brown: "#8b5a2b",
    lightblue: "#5bc0eb",
    pink: "#e056a0",
    orange: "#f39c12",
    red: "#e74c3c",
    yellow: "#f1c40f",
    green: "#27ae60",
    darkblue: "#2e5cb8",
    station: "#636e72",
    utility: "#00b894",
  };

  let inspectedTileIndex = null;
  let lastDiceKey = "";

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtBones(val) {
    return Number(val || 0).toLocaleString("tr-TR") + " 🦴";
  }

  /**
   * Maps Monopoly tile index 0..39 to CSS Grid (row 1..11, col 1..11)
   * 0 = Bottom-Right (11,11) -> 10 = Bottom-Left (11,1) -> 20 = Top-Left (1,1) -> 30 = Top-Right (1,11)
   */
  function tileToGrid(idx) {
    if (idx >= 0 && idx <= 10) {
      return { row: 11, col: 11 - idx, side: idx === 0 || idx === 10 ? "corner" : "bottom" };
    }
    if (idx <= 20) {
      return { row: 11 - (idx - 10), col: 1, side: idx === 20 ? "corner" : "left" };
    }
    if (idx <= 30) {
      return { row: 1, col: 1 + (idx - 20), side: idx === 30 ? "corner" : "top" };
    }
    return { row: 1 + (idx - 30), col: 11, side: "right" };
  }

  function getPlayerColor(game, playerId) {
    const idx = (game.players || []).findIndex((p) => p.id === playerId);
    return PLAYER_COLORS[(idx >= 0 ? idx : 0) % PLAYER_COLORS.length];
  }

  function renderDieFace(val) {
    const pipMap = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9],
    };
    const pips = pipMap[val] || [5];
    let cells = "";
    for (let i = 1; i <= 9; i++) {
      cells += `<span class="hp-pip ${pips.includes(i) ? "on" : ""}"></span>`;
    }
    return `<div class="hp-die">${cells}</div>`;
  }

  function renderBoard(game, me) {
    const boardEl = $("hp-board");
    if (!boardEl) return;

    const cp = game.players.find((p) => p.id === game.current_player_id);
    const activeTileIdx = cp ? cp.position : -1;

    // Group players by tile position
    const tokensByTile = new Map();
    game.players.forEach((p) => {
      if (p.bankrupt) return;
      if (!tokensByTile.has(p.position)) tokensByTile.set(p.position, []);
      tokensByTile.get(p.position).push(p);
    });

    let tilesHtml = "";
    for (const tile of game.board) {
      const { row, col, side } = tileToGrid(tile.index);
      const isCorner = side === "corner";
      const colorHex = tile.group ? GROUP_HEX[tile.group] || "" : "";
      const ownerColor = tile.owner_id ? getPlayerColor(game, tile.owner_id) : null;
      const ownerObj = tile.owner_id ? game.players.find((p) => p.id === tile.owner_id) : null;
      const isHighlight =
        tile.index === activeTileIdx ||
        tile.index === game.pending_buy_tile ||
        (game.auction && tile.index === game.auction.tile_index);

      let housesHtml = "";
      if (tile.houses > 0) {
        if (tile.houses >= 5) {
          housesHtml = `<span class="hp-villa" title="Villa">🏰</span>`;
        } else {
          housesHtml = `<span class="hp-houses" title="${tile.houses} Kulübe">${"🏠".repeat(tile.houses)}</span>`;
        }
      }

      const playersHere = tokensByTile.get(tile.index) || [];
      const tokensHtml = playersHere
        .map((p) => {
          const pCol = getPlayerColor(game, p.id);
          const isTurn = p.id === game.current_player_id;
          return `
            <div class="hp-token ${isTurn ? "active-token" : ""}" style="border-color:${pCol};" title="${esc(p.name)} (${fmtBones(p.cash)})">
              ${window.PatiArt.renderDogSVG(p.avatar_id, p.in_jail ? "jail" : "normal", 24)}
            </div>`;
        })
        .join("");

      const bandHtml =
        tile.type === "property"
          ? `<div class="hp-color-band" style="background:${colorHex};">${housesHtml}</div>`
          : "";

      const priceLabel = tile.price
        ? `<div class="hp-tile-price">${tile.price}🦴</div>`
        : tile.amount
        ? `<div class="hp-tile-price">-${tile.amount}🦴</div>`
        : "";

      const ownerBar = ownerColor
        ? `<div class="hp-owner-dot" style="background:${ownerColor};" title="Sahibi: ${esc(ownerObj ? ownerObj.name : "")}"></div>`
        : "";

      tilesHtml += `
        <div class="hp-tile hp-side-${side} ${isCorner ? "hp-corner" : ""} ${tile.mortgaged ? "hp-mortgaged" : ""} ${isHighlight ? "hp-tile-active" : ""}"
             style="grid-row:${row};grid-column:${col};${ownerColor ? `--owner-col:${ownerColor};` : ""}"
             data-hp-tile="${tile.index}">
          ${bandHtml}
          <div class="hp-tile-body">
            ${tile.icon ? `<div class="hp-tile-icon">${tile.icon}</div>` : ""}
            <div class="hp-tile-name">${esc(tile.short || tile.name)}</div>
            ${priceLabel}
          </div>
          ${ownerBar}
          ${tile.mortgaged ? `<div class="hp-mort-tag">İPOTEK</div>` : ""}
          ${tokensHtml ? `<div class="hp-token-tray">${tokensHtml}</div>` : ""}
        </div>`;
    }

    // Center hub inside grid rows 2..10, cols 2..10
    const centerHtml = buildCenterPanelHtml(game, me, cp);
    boardEl.innerHTML = tilesHtml + `<div class="hp-board-center">${centerHtml}</div>`;

    // Wire tile clicks -> deed inspector
    boardEl.querySelectorAll("[data-hp-tile]").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = Number(el.dataset.hpTile);
        openTileInspector(game, me, idx);
      });
    });

    wireCenterActions(game, me);
  }

  function buildCenterPanelHtml(game, me, cp) {
    const isMyTurn = me && cp && me.id === cp.id;
    const diceSum = (game.last_dice?.[0] || 1) + (game.last_dice?.[1] || 1);
    const isDoubles = game.last_dice && game.last_dice[0] === game.last_dice[1];

    // Last drawn Chance / Chest card banner
    const cardHtml = game.last_card
      ? `<div class="hp-drawn-card ${game.last_card.deck}">
           <strong>${esc(game.last_card.deck_title)}</strong>
           <p>${esc(game.last_card.text)}</p>
         </div>`
      : "";

    // Pending trade alert
    let tradeHtml = "";
    if (game.pending_trade) {
      const tr = game.pending_trade;
      const fromP = game.players.find((p) => p.id === tr.from_id);
      const toP = game.players.find((p) => p.id === tr.to_id);
      const offerNames = (tr.offer_tiles || []).map((i) => game.board[i]?.name).filter(Boolean);
      const reqNames = (tr.request_tiles || []).map((i) => game.board[i]?.name).filter(Boolean);
      const isTarget = me && me.id === tr.to_id;
      const isProposer = me && me.id === tr.from_id;

      tradeHtml = `
        <div class="hp-action-box hp-trade-alert">
          <h4>🤝 Takas Teklifi: ${esc(fromP?.name)} ➔ ${esc(toP?.name)}</h4>
          <div class="hp-trade-summary">
            <div><strong>Verilen:</strong> ${tr.offer_cash > 0 ? fmtBones(tr.offer_cash) : ""} ${offerNames.join(", ") || (tr.offer_cash > 0 ? "" : "Yok")}</div>
            <div><strong>İstenen:</strong> ${tr.request_cash > 0 ? fmtBones(tr.request_cash) : ""} ${reqNames.join(", ") || (tr.request_cash > 0 ? "" : "Yok")}</div>
          </div>
          <div class="hp-btn-row">
            ${
              isTarget
                ? `<button class="btn btn-emerald btn-sm" id="hp-trade-accept">✅ Kabul Et</button>
                   <button class="btn btn-crimson btn-sm" id="hp-trade-reject">❌ Reddet</button>`
                : isProposer
                ? `<button class="btn btn-ghost btn-sm" id="hp-trade-cancel">Geri Çek</button>`
                : `<span class="muted small">${esc(toP?.name)} karar veriyor...</span>`
            }
          </div>
        </div>`;
    }

    // Main phase action box
    let phaseBox = "";
    if (game.phase === "GAME_OVER") {
      phaseBox = `<div class="hp-action-box"><h4>🏆 Oyun Bitti!</h4><p class="muted">Final sıralamasını görmek için pencereye bak.</p></div>`;
    } else if (game.phase === "AUCTION" && game.auction) {
      const auc = game.auction;
      const tile = game.board[auc.tile_index];
      const curBidder = game.players.find((p) => p.id === auc.current_bidder_id);
      const highBidder = game.players.find((p) => p.id === auc.highest_bidder_id);
      const isMyBid = me && me.id === auc.current_bidder_id;
      const minBid = auc.min_next_bid || 10;

      phaseBox = `
        <div class="hp-action-box hp-auction-box">
          <div class="pill pill-gold">🔨 AÇIK ARTIRMA</div>
          <h4>${esc(tile.name)} <span class="muted small">(Liste: ${fmtBones(tile.price)})</span></h4>
          <p class="small">En Yüksek Teklif: <strong>${auc.current_bid > 0 ? fmtBones(auc.current_bid) : "Henüz yok"}</strong> ${
        highBidder ? `(${esc(highBidder.name)})` : ""
      }</p>
          ${
            isMyBid
              ? `<div class="hp-btn-row">
                   <button class="btn btn-gold btn-sm" data-auc-bid="${minBid}" ${me.cash < minBid ? "disabled" : ""}>+${minBid}🦴</button>
                   <button class="btn btn-gold btn-sm" data-auc-bid="${minBid + 20}" ${me.cash < minBid + 20 ? "disabled" : ""}>${minBid + 20}🦴</button>
                   <button class="btn btn-gold btn-sm" data-auc-bid="${minBid + 50}" ${me.cash < minBid + 50 ? "disabled" : ""}>${minBid + 50}🦴</button>
                   <button class="btn btn-crimson btn-sm" id="hp-auc-pass">Çekil</button>
                 </div>`
              : `<p class="muted small">Sıra: <strong>${esc(curBidder?.name || "...")}</strong> teklif düşünüyor...</p>`
          }
        </div>`;
    } else if (game.phase === "DEBT" && game.debt) {
      const debtor = game.players.find((p) => p.id === game.debt.debtor_id);
      const isDebtor = me && me.id === game.debt.debtor_id;
      phaseBox = `
        <div class="hp-action-box hp-debt-box">
          <h4>⚠️ BORÇ KRİZİ — ${fmtBones(game.debt.amount)}</h4>
          <p class="small">${esc(debtor?.name)}, <strong>${esc(game.debt.reason)}</strong> borcunu kapatmalı (Mevcut: ${fmtBones(debtor?.cash || 0)}).</p>
          ${
            isDebtor
              ? `<p class="muted small">Tahtadaki kendi mülklerine tıklayıp <strong>Kulübe Sat</strong> veya <strong>İpotekle</strong> — nakitin yetince borç otomatik ödenir.</p>
                 <div class="hp-btn-row">
                   <button class="btn btn-crimson btn-sm" id="hp-bankrupt">💀 İflas İlan Et</button>
                 </div>`
              : `<p class="muted small">${esc(debtor?.name)} borcunu kapatmaya çalışıyor...</p>`
          }
        </div>`;
    } else if (game.phase === "BUY_OR_PASS" && game.pending_buy_tile !== null) {
      const tile = game.board[game.pending_buy_tile];
      const colorHex = tile.group ? GROUP_HEX[tile.group] || "#555" : "#555";
      phaseBox = `
        <div class="hp-action-box hp-buy-box">
          <div class="hp-buy-stripe" style="background:${colorHex};"></div>
          <h4>🏷️ ${esc(tile.name)}</h4>
          <p class="small">Fiyat: <strong>${fmtBones(tile.price)}</strong> • İpotek: ${fmtBones(tile.mortgage)}</p>
          ${
            isMyTurn
              ? `<div class="hp-btn-row">
                   <button class="btn btn-emerald" id="hp-btn-buy" ${me.cash < tile.price ? "disabled" : ""}>🏠 Satın Al (${tile.price}🦴)</button>
                   <button class="btn btn-slate" id="hp-btn-pass">${game.settings.auctions_enabled ? "🔨 Pas Geç (Artırma)" : "⏭️ Pas Geç"}</button>
                 </div>`
              : `<p class="muted small">${esc(cp?.name)} satın alıp almayacağına karar veriyor...</p>`
          }
        </div>`;
    } else if (game.phase === "ROLL_DICE") {
      phaseBox = `
        <div class="hp-action-box">
          <h4>${cp?.in_jail ? "🔒 Barınak'tan Çıkış" : game.rolled_doubles ? "🎲 ÇİFT ATTIN! Tekrar Zar At" : `🎲 Sıra: ${esc(cp?.name)}`}</h4>
          ${
            isMyTurn
              ? `<div class="hp-btn-row">
                   <button class="btn btn-gold btn-lg" id="hp-btn-roll" ${game.pending_trade ? "disabled" : ""}>🎲 Zar At!</button>
                   ${
                     me.in_jail
                       ? `<button class="btn btn-emerald btn-sm" id="hp-btn-bail" ${me.cash < 50 || game.pending_trade ? "disabled" : ""}>🔓 50🦴 Kefalet</button>`
                       : ""
                   }
                   ${
                     me.in_jail && me.jail_cards > 0
                       ? `<button class="btn btn-ghost btn-sm" id="hp-btn-jailcard" ${game.pending_trade ? "disabled" : ""}>🎟️ Belge Kullan</button>`
                       : ""
                   }
                 </div>`
              : `<p class="muted small">${esc(cp?.name)} zar atmak üzere...</p>`
          }
        </div>`;
    } else if (game.phase === "END_TURN") {
      phaseBox = `
        <div class="hp-action-box">
          <h4>✅ Hamle Tamamlandı</h4>
          ${
            isMyTurn
              ? `<p class="muted small">İstersen mülklerine tıklayıp kulübe/villa dikebilir veya takas önerebilirsin.</p>
                 <div class="hp-btn-row">
                   <button class="btn btn-gold" id="hp-btn-endturn" ${game.pending_trade ? "disabled" : ""}>⏭️ Turu Bitir</button>
                   <button class="btn btn-ghost btn-sm" id="hp-btn-open-trade" ${game.pending_trade ? "disabled" : ""}>🤝 Takas Öner</button>
                 </div>`
              : `<p class="muted small">${esc(cp?.name)} turunu bitiriyor...</p>`
          }
        </div>`;
    }

    const potBadge =
      game.settings.fast_mode
        ? `<span class="pill pill-gold">🌳 Park Havuzu: ${fmtBones(game.free_parking_pot)}</span>`
        : "";

    return `
      <div class="hp-center-brand">
        <div class="hp-center-sub">ASO'NUN BOARDGAMESİ</div>
        <div class="hp-center-title">🐶 HAVPOLY</div>
        <div class="hp-center-meta">
          <span class="pill">TUR ${game.turn_number}/${game.max_turns}</span>
          ${potBadge}
        </div>
      </div>
      <div class="hp-dice-stage">
        ${renderDieFace(game.last_dice?.[0] || 1)}
        ${renderDieFace(game.last_dice?.[1] || 1)}
        <div class="hp-dice-caption">Toplam: <strong>${diceSum}</strong>${isDoubles ? " • ÇİFT!" : ""}</div>
      </div>
      ${cardHtml}
      ${tradeHtml}
      ${phaseBox}
      <div class="hp-center-hint muted small">💡 Herhangi bir kareye tıklayarak tapu kartını, inşaat ve ipotek seçeneklerini açabilirsin.</div>
    `;
  }

  function wireCenterActions(game, me) {
    const bind = (id, fn) => {
      const el = $(id);
      if (el) el.onclick = fn;
    };
    bind("hp-btn-roll", () => {
      window.patiAudio.playDice();
      window.sendAction("roll_dice");
    });
    bind("hp-btn-bail", () => window.sendAction("pay_jail_bail"));
    bind("hp-btn-jailcard", () => window.sendAction("use_jail_card"));
    bind("hp-btn-buy", () => {
      window.patiAudio.playCoin();
      window.sendAction("buy_property");
    });
    bind("hp-btn-pass", () => window.sendAction("pass_property"));
    bind("hp-btn-endturn", () => {
      window.patiAudio.playTick();
      window.sendAction("end_turn");
    });
    bind("hp-btn-open-trade", () => openTradeModal(game, me));
    bind("hp-bankrupt", () => {
      if (confirm("İflas ilan etmek istediğine emin misin? Tüm mülklerin devredilecek!")) {
        window.sendAction("declare_bankruptcy");
      }
    });
    bind("hp-auc-pass", () => window.sendAction("auction_pass"));
    bind("hp-trade-accept", () => window.sendAction("respond_trade", { accept: true }));
    bind("hp-trade-reject", () => window.sendAction("respond_trade", { accept: false }));
    bind("hp-trade-cancel", () => window.sendAction("respond_trade", { accept: false }));

    document.querySelectorAll("[data-auc-bid]").forEach((btn) => {
      btn.onclick = () => {
        window.patiAudio.playTick();
        window.sendAction("auction_bid", { amount: Number(btn.dataset.aucBid) });
      };
    });
  }

  function renderSidebar(game, me) {
    const playersEl = $("hp-players-list");
    if (playersEl) {
      playersEl.innerHTML = game.players
        .map((p) => {
          const pCol = getPlayerColor(game, p.id);
          const isTurn = p.id === game.current_player_id && game.phase !== "GAME_OVER";
          const isMe = me && p.id === me.id;
          const ownedDots = (p.owned_tiles || [])
            .map((idx) => {
              const t = game.board[idx];
              const hex = t?.group ? GROUP_HEX[t.group] || "#888" : "#888";
              return `<span class="hp-prop-mini" style="background:${hex};${t?.mortgaged ? "opacity:0.35;" : ""}" title="${esc(t?.name)}"></span>`;
            })
            .join("");

          return `
            <div class="hp-player-card ${isTurn ? "hp-turn-now" : ""} ${p.bankrupt ? "hp-bankrupt" : ""}" style="border-left:4px solid ${pCol};">
              <div class="hp-player-top">
                ${window.PatiArt.renderDogSVG(p.avatar_id, p.bankrupt ? "bankrupt" : p.in_jail ? "jail" : "normal", 38)}
                <div class="hp-player-meta">
                  <div class="hp-player-name">
                    <strong>${esc(p.name)}</strong>
                    ${isMe ? `<span class="pill">Sen</span>` : ""}
                    ${isTurn ? `<span class="pill pill-gold">Sıra</span>` : ""}
                    ${p.in_jail ? `<span class="pill" style="background:rgba(231,76,60,0.25)">🔒 Barınak</span>` : ""}
                    ${p.bankrupt ? `<span class="pill">💀 İflas</span>` : ""}
                  </div>
                  <div class="hp-player-cash">
                    <span class="hp-cash-val">${fmtBones(p.cash)}</span>
                    <span class="muted small">Net: ${fmtBones(p.net_worth)}</span>
                    ${p.jail_cards > 0 ? `<span class="small" title="Özgür Pati Belgesi">🎟️×${p.jail_cards}</span>` : ""}
                  </div>
                </div>
              </div>
              ${ownedDots ? `<div class="hp-prop-dots">${ownedDots}</div>` : ""}
            </div>`;
        })
        .join("");
    }

    // Log
    const logEl = $("hp-game-log");
    if (logEl) {
      logEl.innerHTML = (game.log || [])
        .slice()
        .reverse()
        .map((entry) => `<div class="log-entry ${entry.kind || "info"}">${esc(entry.text)}</div>`)
        .join("");
    }

    // Host quick return to lobby button
    const retBtn = $("hp-btn-return-lobby");
    if (retBtn) {
      const isHost = me && me.id === game.host_id;
      retBtn.classList.toggle("hidden", !isHost);
      retBtn.onclick = () => {
        if (confirm("Mevcut HavPoly oyununu bitirip lobiye dönmek istiyor musun?")) {
          window.sendAction("return_to_lobby");
        }
      };
    }

    const tradeTopBtn = $("hp-btn-trade-top");
    if (tradeTopBtn) {
      const canTrade =
        me &&
        me.id === game.current_player_id &&
        (game.phase === "ROLL_DICE" || game.phase === "END_TURN") &&
        !game.pending_trade;
      tradeTopBtn.disabled = !canTrade;
      tradeTopBtn.onclick = () => openTradeModal(game, me);
    }
  }

  function openTileInspector(game, me, tileIndex) {
    inspectedTileIndex = tileIndex;
    const tile = game.board[tileIndex];
    if (!tile) return;

    const modal = $("modal-hp-tile");
    const body = $("hp-tile-modal-body");
    const header = $("hp-tile-modal-title");

    header.textContent = `${tile.icon || "🏠"} ${tile.name}`;
    const owner = tile.owner_id ? game.players.find((p) => p.id === tile.owner_id) : null;
    const isMine = me && tile.owner_id === me.id;
    const canManageNow =
      isMine &&
      ((me.id === game.current_player_id && ["ROLL_DICE", "END_TURN", "BUY_OR_PASS"].includes(game.phase)) ||
        (game.phase === "DEBT" && game.debt && game.debt.debtor_id === me.id));

    let detailsHtml = "";
    if (tile.type === "property") {
      const hex = GROUP_HEX[tile.group] || "#666";
      const grpName = game.color_groups?.[tile.group]?.name || tile.group;
      const rents = tile.rents || [];
      detailsHtml = `
        <div class="hp-deed-header" style="background:${hex};">
          <span>${esc(grpName)} Grubu</span>
          <strong>${esc(tile.name)}</strong>
        </div>
        <div class="hp-deed-grid">
          <div>Fiyat</div><strong>${fmtBones(tile.price)}</strong>
          <div>Temel Kira</div><strong>${fmtBones(rents[0])}</strong>
          <div>Tam Set Kirası</div><strong>${fmtBones(rents[0] * 2)}</strong>
          <div>1 Kulübe 🏠</div><strong>${fmtBones(rents[1])}</strong>
          <div>2 Kulübe 🏠🏠</div><strong>${fmtBones(rents[2])}</strong>
          <div>3 Kulübe 🏠🏠🏠</div><strong>${fmtBones(rents[3])}</strong>
          <div>4 Kulübe 🏠🏠🏠🏠</div><strong>${fmtBones(rents[4])}</strong>
          <div>Villa 🏰</div><strong>${fmtBones(rents[5])}</strong>
          <div>Kulübe Maliyeti</div><strong>${fmtBones(tile.house_cost)}</strong>
          <div>İpotek Değeri</div><strong>${fmtBones(tile.mortgage)}</strong>
        </div>`;
    } else if (tile.type === "station") {
      detailsHtml = `
        <div class="hp-deed-header" style="background:#576574;">
          <span>Tasma Hattı</span><strong>🦮 ${esc(tile.name)}</strong>
        </div>
        <div class="hp-deed-grid">
          <div>Fiyat</div><strong>${fmtBones(tile.price)}</strong>
          <div>1 Hat</div><strong>25 🦴</strong>
          <div>2 Hat</div><strong>50 🦴</strong>
          <div>3 Hat</div><strong>100 🦴</strong>
          <div>4 Hat</div><strong>200 🦴</strong>
          <div>İpotek</div><strong>${fmtBones(tile.mortgage)}</strong>
        </div>`;
    } else if (tile.type === "utility") {
      detailsHtml = `
        <div class="hp-deed-header" style="background:#009432;">
          <span>Köpek Altyapısı</span><strong>${tile.icon} ${esc(tile.name)}</strong>
        </div>
        <div class="hp-deed-grid">
          <div>Fiyat</div><strong>${fmtBones(tile.price)}</strong>
          <div>1 Altyapı</div><strong>Zar × 4 🦴</strong>
          <div>2 Altyapı</div><strong>Zar × 10 🦴</strong>
          <div>İpotek</div><strong>${fmtBones(tile.mortgage)}</strong>
        </div>`;
    } else {
      detailsHtml = `<p style="padding:10px 0;">${esc(tile.name)} — Özel Tahta Karesi.</p>`;
    }

    const statusLine =
      tile.type === "property" || tile.type === "station" || tile.type === "utility"
        ? `<div class="hp-deed-status">
             <span>Sahibi: <strong>${owner ? esc(owner.name) : "Banka (Satılık)"}</strong></span>
             ${tile.houses > 0 ? `<span class="pill pill-gold">${tile.houses >= 5 ? "🏰 Villa" : `🏠 ${tile.houses} Kulübe`}</span>` : ""}
             ${tile.mortgaged ? `<span class="pill" style="background:rgba(231,76,60,0.28)">İpotekli</span>` : ""}
           </div>`
        : "";

    let actionsHtml = "";
    if (canManageNow) {
      const unmortCost = Math.round((tile.mortgage || 0) * 1.1);
      actionsHtml = `<div class="hp-deed-actions">`;
      if (tile.type === "property" && game.phase !== "DEBT") {
        actionsHtml += `<button class="btn btn-emerald btn-sm" id="hp-act-build">🔨 Kulübe/Villa Dik (${tile.house_cost}🦴)</button>`;
      }
      if (tile.type === "property" && tile.houses > 0) {
        actionsHtml += `<button class="btn btn-slate btn-sm" id="hp-act-sell">🏚️ Kulübe Sat (+${Math.floor(tile.house_cost / 2)}🦴)</button>`;
      }
      if (!tile.mortgaged) {
        actionsHtml += `<button class="btn btn-danger-outline btn-sm" id="hp-act-mort">📜 İpotekle (+${tile.mortgage}🦴)</button>`;
      } else if (game.phase !== "DEBT") {
        actionsHtml += `<button class="btn btn-gold btn-sm" id="hp-act-unmort">🔓 İpotek Kaldır (-${unmortCost}🦴)</button>`;
      }
      actionsHtml += `</div>`;
    }

    body.innerHTML = detailsHtml + statusLine + actionsHtml;
    modal.classList.remove("hidden");

    const act = (id, name, sfx) => {
      const b = $(id);
      if (b) {
        b.onclick = () => {
          if (sfx) sfx();
          window.sendAction(name, { tile_index: tileIndex });
          modal.classList.add("hidden");
        };
      }
    };
    act("hp-act-build", "build_house", () => window.patiAudio.playBuild());
    act("hp-act-sell", "sell_house", () => window.patiAudio.playCoin());
    act("hp-act-mort", "mortgage_property", () => window.patiAudio.playCoin());
    act("hp-act-unmort", "unmortgage_property", () => window.patiAudio.playTick());
  }

  function openTradeModal(game, me) {
    if (!me) return;
    const targets = game.players.filter((p) => !p.bankrupt && p.id !== me.id);
    if (!targets.length) return;

    const modal = $("modal-hp-trade");
    const body = $("hp-trade-body");
    let selectedTargetId = targets[0].id;

    const renderForm = () => {
      const target = targets.find((t) => t.id === selectedTargetId) || targets[0];
      const myTiles = (me.owned_tiles || []).map((i) => game.board[i]).filter(Boolean);
      const theirTiles = (target.owned_tiles || []).map((i) => game.board[i]).filter(Boolean);

      body.innerHTML = `
        <div class="form-group">
          <label>Takas Yapılacak Köpek</label>
          <select id="hp-trade-target" class="hp-select">
            ${targets
              .map(
                (t) =>
                  `<option value="${t.id}" ${t.id === target.id ? "selected" : ""}>${esc(t.name)} (${fmtBones(t.cash)})</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="hp-trade-cols">
          <div class="hp-trade-col">
            <h4>Senin Teklifin (${esc(me.name)})</h4>
            <label class="small muted">Nakit Kemik (Maks: ${me.cash})</label>
            <input type="number" id="hp-offer-cash" min="0" max="${me.cash}" step="10" value="0" class="hp-input"/>
            <div class="hp-trade-checklist">
              ${
                myTiles.length
                  ? myTiles
                      .map(
                        (t) =>
                          `<label class="hp-check-row"><input type="checkbox" name="offer_tile" value="${t.index}"/> ${esc(t.name)} (${t.price}🦴)</label>`
                      )
                      .join("")
                  : `<span class="muted small">Mülkün yok</span>`
              }
            </div>
          </div>
          <div class="hp-trade-col">
            <h4>İstediklerin (${esc(target.name)})</h4>
            <label class="small muted">Nakit Kemik (Maks: ${target.cash})</label>
            <input type="number" id="hp-req-cash" min="0" max="${target.cash}" step="10" value="0" class="hp-input"/>
            <div class="hp-trade-checklist">
              ${
                theirTiles.length
                  ? theirTiles
                      .map(
                        (t) =>
                          `<label class="hp-check-row"><input type="checkbox" name="req_tile" value="${t.index}"/> ${esc(t.name)} (${t.price}🦴)</label>`
                      )
                      .join("")
                  : `<span class="muted small">Mülkü yok</span>`
              }
            </div>
          </div>
        </div>
        <div class="hp-btn-row" style="margin-top:14px;">
          <button class="btn btn-gold" id="hp-send-trade">🤝 Teklifi Gönder</button>
          <button class="btn btn-ghost" data-close="modal-hp-trade">İptal</button>
        </div>
      `;

      $("hp-trade-target").onchange = (e) => {
        selectedTargetId = e.target.value;
        renderForm();
      };

      body.querySelectorAll("[data-close]").forEach((el) => {
        el.onclick = () => modal.classList.add("hidden");
      });

      $("hp-send-trade").onclick = () => {
        const offerCash = Math.max(0, parseInt($("hp-offer-cash").value || "0", 10));
        const reqCash = Math.max(0, parseInt($("hp-req-cash").value || "0", 10));
        const offerTiles = Array.from(body.querySelectorAll('input[name="offer_tile"]:checked')).map((i) =>
          Number(i.value)
        );
        const reqTiles = Array.from(body.querySelectorAll('input[name="req_tile"]:checked')).map((i) =>
          Number(i.value)
        );
        window.sendAction("propose_trade", {
          target_id: target.id,
          offer_cash: offerCash,
          request_cash: reqCash,
          offer_tiles: offerTiles,
          request_tiles: reqTiles,
        });
        modal.classList.add("hidden");
      };
    };

    renderForm();
    modal.classList.remove("hidden");
  }

  function renderGameOver(game, me) {
    const isHost = me && me.id === game.host_id;
    const rankings = game.final_rankings || [];
    const winner = rankings[0];

    const banner = winner
      ? `<div style="text-align:center;margin-bottom:14px;">
           ${window.PatiArt.renderDogSVG(winner.avatar_id, "normal", 96)}
           <h3 style="color:var(--gold-bright);font-size:1.5rem;margin-top:6px;">👑 ${esc(winner.name)} ŞAMPİYON!</h3>
           <div class="pill pill-gold" style="margin-top:6px;font-size:1rem;">Net Servet: ${fmtBones(winner.net_worth)}</div>
         </div>`
      : "";

    const rows = rankings
      .map((r, i) => {
        const rankLabel = r.bankrupt ? "💀" : i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
        return `
          <tr class="${i === 0 ? "winner-row" : r.bankrupt ? "dead-row" : ""}">
            <td><strong>${rankLabel}</strong></td>
            <td><strong>${esc(r.name)}</strong>${r.bankrupt ? " <span class='muted small'>(İflas)</span>" : ""}</td>
            <td>${fmtBones(r.cash)}</td>
            <td>${r.property_count} Mülk</td>
            <td>${r.house_count} Yapı</td>
            <td><strong style="color:var(--gold-bright)">${fmtBones(r.net_worth)}</strong></td>
          </tr>`;
      })
      .join("");

    $("gameover-title").textContent = "🏆 HAVPOLY SONUCU — KÖPEK EMLAK SIRALAMASI";
    $("gameover-body").innerHTML = `
      ${banner}
      <table class="score-table">
        <thead>
          <tr><th>#</th><th>Köpek</th><th>Nakit</th><th>Mülkler</th><th>Kulübe/Villa</th><th>NET SERVET</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px;">
        ${
          isHost
            ? `<button class="btn btn-gold btn-lg" id="btn-rematch">🔄 Lobiye Dön (Tekrar Oyna / Oyun Değiştir)</button>`
            : `<span class="muted">Yeni oyun için oda kurucusu bekleniyor...</span>`
        }
      </div>
    `;
    if (isHost) {
      $("btn-rematch").onclick = () => window.sendAction("return_to_lobby");
    }
    $("modal-gameover").classList.remove("hidden");
  }

  function render(game, me) {
    $("hp-room-badge").textContent = `ODA: ${game.code}`;
    $("hp-turn-badge").textContent = `TUR ${game.turn_number}/${game.max_turns}`;

    const cp = game.players.find((p) => p.id === game.current_player_id);
    const phaseMap = {
      ROLL_DICE: `🎲 ${cp?.name || ""} Zar Atıyor`,
      BUY_OR_PASS: `🏷️ ${cp?.name || ""} Mülk Kararı Veriyor`,
      AUCTION: `🔨 Açık Artırma Devam Ediyor!`,
      DEBT: `⚠️ Borç Çözümleme Aşaması`,
      END_TURN: `✅ ${cp?.name || ""} Tur Sonu Yönetimi`,
      GAME_OVER: `🏆 HavPoly Sona Erdi!`,
    };
    $("hp-phase-banner").textContent = phaseMap[game.phase] || game.phase;

    // Dice change sound cue
    const dKey = `${game.turn_number}-${game.last_dice?.join(",")}-${game.phase}`;
    if (dKey !== lastDiceKey && game.phase !== "ROLL_DICE") {
      lastDiceKey = dKey;
    }

    renderBoard(game, me);
    renderSidebar(game, me);

    if (game.phase === "GAME_OVER") {
      renderGameOver(game, me);
    } else {
      $("modal-gameover").classList.add("hidden");
    }
  }

  window.HavPolyUI = { render };
})();
