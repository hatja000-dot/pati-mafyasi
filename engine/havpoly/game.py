"""
HavPoly — Complete Dog-Themed Monopoly Game Engine for Aso'nun Boardgamesi.
Supports 2-6 players, 40-tile board, doubles/jail rules, buying & auctions,
houses & villas (even building), mortgages, player-to-player trades,
16 Hav Şans & 16 Kemik Sandığı cards, debt resolution & bankruptcy.
"""

from __future__ import annotations

import random
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from .constants import (
    BOARD_TILES,
    CHANCE_CARDS,
    CHEST_CARDS,
    COLOR_GROUPS,
    DEFAULT_STARTING_CASH,
    DOG_AVATARS,
    FREE_PARKING_INDEX,
    GO_SALARY,
    GO_TO_JAIL_INDEX,
    JAIL_BAIL,
    JAIL_INDEX,
    MAX_JAIL_TURNS,
    get_group_tile_indices,
)


@dataclass
class HavPolyPlayer:
    id: str
    name: str
    avatar_id: str
    is_bot: bool = False
    bot_personality: str = "balanced"
    connected: bool = True

    cash: int = DEFAULT_STARTING_CASH
    position: int = 0
    in_jail: bool = False
    jail_turns: int = 0
    jail_cards: int = 0
    bankrupt: bool = False
    bankrupt_order: int = 0  # higher = lasted longer


@dataclass
class TileState:
    owner_id: str | None = None
    houses: int = 0  # 0..4 houses, 5 = villa (hotel)
    mortgaged: bool = False


class HavPolyGame:
    """Self-contained Monopoly engine hosted inside a HubRoom."""

    def __init__(
        self,
        code: str,
        host_id: str,
        lobby_players: list[dict[str, Any]],
        settings: dict[str, Any],
    ) -> None:
        self.code = code
        self.host_id = host_id
        self.version = 1
        self.updated_at = time.time()

        # Settings
        starting_cash = int(settings.get("starting_cash", DEFAULT_STARTING_CASH))
        if starting_cash not in (1000, 1500, 2000, 2500):
            starting_cash = DEFAULT_STARTING_CASH
        self.starting_cash: int = starting_cash
        self.fast_mode: bool = bool(settings.get("fast_mode", False))
        self.auctions_enabled: bool = bool(settings.get("auctions_enabled", True))
        self.max_turns: int = 80 if self.fast_mode else 260

        # Players
        self.players: list[HavPolyPlayer] = [
            HavPolyPlayer(
                id=p["id"],
                name=p["name"],
                avatar_id=p["avatar_id"],
                is_bot=bool(p.get("is_bot", False)),
                bot_personality=p.get("bot_personality", "balanced"),
                connected=bool(p.get("connected", True)),
                cash=self.starting_cash,
            )
            for p in lobby_players
        ]
        random.shuffle(self.players)

        # Board ownership state (tile_index -> TileState)
        self.tiles: dict[int, TileState] = {
            t["index"]: TileState()
            for t in BOARD_TILES
            if t["type"] in ("property", "station", "utility")
        }

        # Decks
        self.chance_deck: list[dict[str, Any]] = list(CHANCE_CARDS)
        random.shuffle(self.chance_deck)
        self.chest_deck: list[dict[str, Any]] = list(CHEST_CARDS)
        random.shuffle(self.chest_deck)

        # Turn / phase state
        self.phase: str = "ROLL_DICE"  # ROLL_DICE, BUY_OR_PASS, AUCTION, DEBT, END_TURN, GAME_OVER
        self.current_turn_index: int = 0
        self.turn_number: int = 1
        self.last_dice: list[int] = [1, 1]
        self.doubles_streak: int = 0
        self.rolled_doubles_this_roll: bool = False
        self.pending_buy_tile: int | None = None
        self.free_parking_pot: int = 100 if self.fast_mode else 0
        self.last_card: dict[str, Any] | None = None
        self.phase_started_at: float = time.time()

        # Auction state
        self.auction: dict[str, Any] | None = None

        # Debt state (when active player has negative/insufficient cash to pay a fee)
        self.debt: dict[str, Any] | None = None  # {debtor_id, creditor_id, amount, reason, resume_after}

        # Pending trade state (non-blocking side offer during ROLL_DICE / END_TURN)
        self.pending_trade: dict[str, Any] | None = None

        # Bankruptcy counter
        self.bankruptcy_count: int = 0
        self.final_rankings: list[dict[str, Any]] = []

        # Log
        self.log: list[dict[str, Any]] = []
        first = self.current_player()
        self.add_log(
            f"🐶 HavPoly başladı! Her köpek {self.starting_cash} 🦴 ile yola çıkıyor. İlk sıra: {first.name}!",
            "highlight",
        )

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def touch(self) -> None:
        self.version += 1
        self.updated_at = time.time()

    def get_player(self, player_id: str | None) -> HavPolyPlayer | None:
        if not player_id:
            return None
        for p in self.players:
            if p.id == player_id:
                return p
        return None

    def current_player(self) -> HavPolyPlayer:
        return self.players[self.current_turn_index]

    def active_players(self) -> list[HavPolyPlayer]:
        return [p for p in self.players if not p.bankrupt]

    def add_log(self, text: str, kind: str = "info") -> None:
        self.log.append({
            "id": len(self.log) + 1,
            "turn": self.turn_number,
            "kind": kind,
            "text": text,
        })
        if len(self.log) > 90:
            self.log = self.log[-90:]

    def player_owned_tiles(self, player_id: str) -> list[int]:
        return [idx for idx, st in self.tiles.items() if st.owner_id == player_id]

    def owns_full_group(self, player_id: str, group: str) -> bool:
        indices = get_group_tile_indices(group)
        if not indices:
            return False
        return all(self.tiles[idx].owner_id == player_id for idx in indices)

    def group_has_any_houses(self, group: str) -> bool:
        return any(self.tiles[idx].houses > 0 for idx in get_group_tile_indices(group))

    def group_has_any_mortgaged(self, group: str) -> bool:
        return any(self.tiles[idx].mortgaged for idx in get_group_tile_indices(group))

    def count_owned_in_group(self, player_id: str, group: str) -> int:
        return sum(
            1
            for idx in get_group_tile_indices(group)
            if self.tiles[idx].owner_id == player_id and not self.tiles[idx].mortgaged
        )

    def net_worth(self, player: HavPolyPlayer) -> int:
        if player.bankrupt:
            return 0
        total = player.cash
        for idx, st in self.tiles.items():
            if st.owner_id == player.id:
                tile = BOARD_TILES[idx]
                if st.mortgaged:
                    total += tile["mortgage"]
                else:
                    total += tile["price"]
                if st.houses > 0:
                    total += st.houses * tile.get("house_cost", 0)
        return total

    def max_liquidable_cash(self, player: HavPolyPlayer) -> int:
        """Maximum cash player could raise by selling all houses and mortgaging all properties."""
        total = player.cash
        for idx, st in self.tiles.items():
            if st.owner_id == player.id:
                tile = BOARD_TILES[idx]
                if st.houses > 0:
                    total += st.houses * (tile.get("house_cost", 0) // 2)
                if not st.mortgaged:
                    total += tile["mortgage"]
        return total

    def calculate_rent(self, tile_index: int, dice_sum: int, multiplier: int = 1, force_util_10x: bool = False) -> int:
        tile = BOARD_TILES[tile_index]
        st = self.tiles.get(tile_index)
        if not st or not st.owner_id or st.mortgaged:
            return 0
        owner_id = st.owner_id
        ttype = tile["type"]
        if ttype == "property":
            if st.houses > 0:
                return tile["rents"][min(st.houses, 5)] * multiplier
            base = tile["rents"][0]
            if self.owns_full_group(owner_id, tile["group"]) and not self.group_has_any_mortgaged(tile["group"]):
                base *= 2
            return base * multiplier
        if ttype == "station":
            cnt = self.count_owned_in_group(owner_id, "station")
            if cnt <= 0:
                return 0
            return (25 * (2 ** (cnt - 1))) * multiplier
        if ttype == "utility":
            if force_util_10x:
                return dice_sum * 10
            cnt = self.count_owned_in_group(owner_id, "utility")
            factor = 10 if cnt >= 2 else 4
            return dice_sum * factor
        return 0

    def can_build_house(self, player_id: str, tile_index: int) -> tuple[bool, str]:
        tile = BOARD_TILES[tile_index]
        if tile["type"] != "property":
            return False, "Sadece renkli mülklere kulübe/villa yapılabilir."
        st = self.tiles[tile_index]
        if st.owner_id != player_id:
            return False, "Bu mülk sana ait değil."
        group = tile["group"]
        if not self.owns_full_group(player_id, group):
            return False, "Önce bu renk grubundaki tüm mülklere sahip olmalısın."
        if self.group_has_any_mortgaged(group):
            return False, "Grupta ipotekli mülk varken inşaat yapılamaz."
        if st.houses >= 5:
            return False, "Bu mülkte zaten Villa var (maksimum seviye)."
        min_h = min(self.tiles[i].houses for i in get_group_tile_indices(group))
        if st.houses > min_h:
            return False, "Eşit inşaat kuralı: Önce gruptaki diğer mülklere kulübe dikmelisin."
        player = self.get_player(player_id)
        if not player or player.cash < tile["house_cost"]:
            return False, f"Yeterli kemik yok ({tile['house_cost']} 🦴 gerekli)."
        return True, ""

    def can_sell_house(self, player_id: str, tile_index: int) -> tuple[bool, str]:
        tile = BOARD_TILES[tile_index]
        if tile["type"] != "property":
            return False, "Bu karede kulübe yok."
        st = self.tiles[tile_index]
        if st.owner_id != player_id or st.houses <= 0:
            return False, "Satılacak kulübe/villa yok."
        group = tile["group"]
        max_h = max(self.tiles[i].houses for i in get_group_tile_indices(group))
        if st.houses < max_h:
            return False, "Eşit satış kuralı: Önce gruptaki en yüksek kulübeyi satmalısın."
        return True, ""

    def can_mortgage(self, player_id: str, tile_index: int) -> tuple[bool, str]:
        st = self.tiles.get(tile_index)
        if not st or st.owner_id != player_id:
            return False, "Bu mülk sana ait değil."
        if st.mortgaged:
            return False, "Mülk zaten ipotekli."
        tile = BOARD_TILES[tile_index]
        if tile["type"] == "property" and self.group_has_any_houses(tile["group"]):
            return False, "İpotek için önce bu renk grubundaki tüm kulübeleri satmalısın."
        return True, ""

    def can_unmortgage(self, player_id: str, tile_index: int) -> tuple[bool, str]:
        st = self.tiles.get(tile_index)
        if not st or st.owner_id != player_id:
            return False, "Bu mülk sana ait değil."
        if not st.mortgaged:
            return False, "Mülk ipotekli değil."
        tile = BOARD_TILES[tile_index]
        cost = int(round(tile["mortgage"] * 1.1))
        player = self.get_player(player_id)
        if not player or player.cash < cost:
            return False, f"İpotek kaldırmak için {cost} 🦴 gerekli."
        return True, ""

    # ------------------------------------------------------------------
    # Core Turn Flow & Actions
    # ------------------------------------------------------------------

    def _ensure_current_turn(self, player_id: str) -> HavPolyPlayer:
        if self.phase == "GAME_OVER":
            raise ValueError("Oyun sona erdi.")
        cp = self.current_player()
        if cp.id != player_id:
            raise ValueError(f"Şu an sıra {cp.name} oyuncusunda.")
        return cp

    def _ensure_no_pending_trade(self) -> None:
        if self.pending_trade is not None:
            raise ValueError("Önce bekleyen takas teklifi sonuçlanmalı.")

    def _post_landing_transition(self) -> None:
        """After landing effects resolve, decide whether player rolls again (doubles) or ends turn."""
        if self.phase in ("GAME_OVER", "BUY_OR_PASS", "AUCTION", "DEBT"):
            return
        cp = self.current_player()
        if cp.bankrupt:
            self._advance_to_next_player()
            return
        if self.rolled_doubles_this_roll and not cp.in_jail:
            self.phase = "ROLL_DICE"
            self.phase_started_at = time.time()
            self.add_log(f"🎲 {cp.name} çift attığı için bir kez daha zar atacak!", "info")
        else:
            self.phase = "END_TURN"
            self.phase_started_at = time.time()

    def _charge_player(
        self,
        payer: HavPolyPlayer,
        amount: int,
        creditor: HavPolyPlayer | None,
        reason: str,
        to_free_parking: bool = False,
        resume_after: str = "post_landing",
    ) -> bool:
        """Charges payer. If insufficient cash, enters DEBT phase. Returns True if paid immediately."""
        if amount <= 0:
            return True
        if payer.cash >= amount:
            payer.cash -= amount
            if creditor and not creditor.bankrupt:
                creditor.cash += amount
            elif to_free_parking and self.fast_mode:
                self.free_parking_pot += amount
            return True

        # Enter DEBT phase so player can liquidate or declare bankruptcy
        self.debt = {
            "debtor_id": payer.id,
            "creditor_id": creditor.id if creditor else None,
            "amount": amount,
            "reason": reason,
            "to_free_parking": to_free_parking,
            "resume_after": resume_after,
        }
        self.phase = "DEBT"
        self.phase_started_at = time.time()
        self.add_log(
            f"⚠️ {payer.name}, {amount} 🦴 tutarındaki '{reason}' borcunu ödeyemiyor! Mülk ipotekle/kulübe sat veya iflas et.",
            "danger",
        )
        return False

    def _check_auto_settle_debt(self) -> None:
        if self.phase != "DEBT" or not self.debt:
            return
        debtor = self.get_player(self.debt["debtor_id"])
        if not debtor:
            return
        amount = self.debt["amount"]
        if debtor.cash >= amount:
            creditor = self.get_player(self.debt["creditor_id"])
            debtor.cash -= amount
            if creditor and not creditor.bankrupt:
                creditor.cash += amount
            elif self.debt.get("to_free_parking") and self.fast_mode:
                self.free_parking_pot += amount
            reason = self.debt["reason"]
            resume = self.debt.get("resume_after", "post_landing")
            self.debt = None
            self.add_log(f"✅ {debtor.name}, {amount} 🦴 '{reason}' borcunu kapattı!", "info")
            if resume == "post_landing":
                self.phase = "END_TURN"
                self._post_landing_transition()
            elif resume == "end_turn":
                self.phase = "END_TURN"
            else:
                self.phase = "ROLL_DICE"

    def pay_jail_bail(self, player_id: str) -> None:
        self._ensure_no_pending_trade()
        cp = self._ensure_current_turn(player_id)
        if self.phase != "ROLL_DICE":
            raise ValueError("Kefalet sadece zar atma aşamasında ödenebilir.")
        if not cp.in_jail:
            raise ValueError("Zaten Barınak'ta değilsin.")
        if cp.cash < JAIL_BAIL:
            raise ValueError(f"Kefalet için {JAIL_BAIL} 🦴 gerekli.")
        cp.cash -= JAIL_BAIL
        if self.fast_mode:
            self.free_parking_pot += JAIL_BAIL
        cp.in_jail = False
        cp.jail_turns = 0
        self.add_log(f"🔓 {cp.name}, {JAIL_BAIL} 🦴 kefalet ödeyerek Barınak'tan çıktı!", "info")
        self.touch()

    def use_jail_card(self, player_id: str) -> None:
        self._ensure_no_pending_trade()
        cp = self._ensure_current_turn(player_id)
        if self.phase != "ROLL_DICE":
            raise ValueError("Çıkış kartı sadece zar atma aşamasında kullanılabilir.")
        if not cp.in_jail:
            raise ValueError("Zaten Barınak'ta değilsin.")
        if cp.jail_cards <= 0:
            raise ValueError("Özgür Pati Belgen yok.")
        cp.jail_cards -= 1
        cp.in_jail = False
        cp.jail_turns = 0
        self.add_log(f"🎟️ {cp.name}, Özgür Pati Belgesi ile Barınak'tan çıktı!", "highlight")
        self.touch()

    def roll_dice(self, player_id: str) -> None:
        self._ensure_no_pending_trade()
        cp = self._ensure_current_turn(player_id)
        if self.phase != "ROLL_DICE":
            raise ValueError("Şu an zar atılamaz.")

        self.last_card = None
        d1 = random.randint(1, 6)
        d2 = random.randint(1, 6)
        self.last_dice = [d1, d2]
        total = d1 + d2
        is_double = (d1 == d2)
        self.rolled_doubles_this_roll = is_double

        # Jail handling
        if cp.in_jail:
            if is_double:
                cp.in_jail = False
                cp.jail_turns = 0
                self.rolled_doubles_this_roll = False  # Monopoly rule: exiting jail on doubles does NOT grant extra roll
                self.doubles_streak = 0
                self.add_log(f"🎲 {cp.name} [{d1}+{d2}] ÇİFT atarak Barınak'tan kaçtı ve {total} adım ilerledi!", "highlight")
                self._move_player_by(cp, total)
            else:
                cp.jail_turns += 1
                if cp.jail_turns >= MAX_JAIL_TURNS:
                    cp.in_jail = False
                    cp.jail_turns = 0
                    self.add_log(
                        f"🔓 {cp.name} [{d1}+{d2}] 3. turda çift atamadı, {JAIL_BAIL} 🦴 kefaletle çıkıp {total} adım ilerledi.",
                        "info",
                    )
                    paid = self._charge_player(cp, JAIL_BAIL, None, "Barınak Kefaleti", to_free_parking=True, resume_after="post_landing")
                    if paid:
                        self._move_player_by(cp, total)
                    else:
                        # Even if entering debt, still move position so board matches dice
                        self._move_position_only(cp, total)
                else:
                    self.add_log(
                        f"🔒 {cp.name} [{d1}+{d2}] Barınak'ta kaldı ({cp.jail_turns}/{MAX_JAIL_TURNS}).",
                        "info",
                    )
                    self.phase = "END_TURN"
                    self.phase_started_at = time.time()
            self.touch()
            return

        # Normal roll: check 3rd consecutive double -> Go to Jail!
        if is_double:
            self.doubles_streak += 1
            if self.doubles_streak >= 3:
                self.doubles_streak = 0
                self.rolled_doubles_this_roll = False
                self.add_log(f"🚨 {cp.name} [{d1}+{d2}] üst üste 3. kez ÇİFT attı! Hız sınırını aştığı için Barınağa gitti!", "danger")
                self._send_to_jail(cp)
                self.phase = "END_TURN"
                self.phase_started_at = time.time()
                self.touch()
                return
        else:
            self.doubles_streak = 0

        double_tag = " (ÇİFT!)" if is_double else ""
        self.add_log(f"🎲 {cp.name} [{d1}+{d2} = {total}]{double_tag} attı.", "info")
        self._move_player_by(cp, total)
        self.touch()

    def _send_to_jail(self, player: HavPolyPlayer) -> None:
        player.position = JAIL_INDEX
        player.in_jail = True
        player.jail_turns = 0
        self.doubles_streak = 0
        self.rolled_doubles_this_roll = False

    def _move_position_only(self, player: HavPolyPlayer, steps: int) -> None:
        old_pos = player.position
        new_pos = (old_pos + steps) % len(BOARD_TILES)
        if steps > 0 and new_pos < old_pos:
            player.cash += GO_SALARY
            self.add_log(f"🐾 {player.name} Pati Meydanı'ndan geçti: +{GO_SALARY} 🦴!", "info")
        player.position = new_pos

    def _move_player_by(self, player: HavPolyPlayer, steps: int) -> None:
        old_pos = player.position
        new_pos = (old_pos + steps) % len(BOARD_TILES)
        if steps > 0 and new_pos < old_pos:
            bonus = GO_SALARY * 2 if (self.fast_mode and new_pos == 0) else GO_SALARY
            player.cash += bonus
            self.add_log(f"🐾 {player.name} Pati Meydanı'ndan geçti: +{bonus} 🦴!", "info")
        player.position = new_pos
        self._resolve_landing(player)

    def _move_player_to(self, player: HavPolyPlayer, target_index: int, collect_go: bool = True, rent_mult: int = 1, force_util_10x: bool = False) -> None:
        old_pos = player.position
        if collect_go and target_index <= old_pos and target_index != old_pos:
            bonus = GO_SALARY * 2 if (self.fast_mode and target_index == 0) else GO_SALARY
            player.cash += bonus
            self.add_log(f"🐾 {player.name} Pati Meydanı'ndan geçti: +{bonus} 🦴!", "info")
        elif collect_go and target_index == 0 and old_pos != 0:
            bonus = GO_SALARY * 2 if self.fast_mode else GO_SALARY
            player.cash += bonus
            self.add_log(f"🐾 {player.name} Pati Meydanı'na ulaştı: +{bonus} 🦴!", "info")
        player.position = target_index
        self._resolve_landing(player, rent_mult=rent_mult, force_util_10x=force_util_10x)

    def _resolve_landing(self, player: HavPolyPlayer, rent_mult: int = 1, force_util_10x: bool = False) -> None:
        tile = BOARD_TILES[player.position]
        ttype = tile["type"]

        if ttype == "go":
            self._post_landing_transition()
            return

        if ttype == "jail":
            self.add_log(f"👀 {player.name} Barınak'ta sadece ziyaretçi olarak dolaşıyor.", "info")
            self._post_landing_transition()
            return

        if ttype == "free_parking":
            if self.fast_mode and self.free_parking_pot > 0:
                pot = self.free_parking_pot
                player.cash += pot
                self.free_parking_pot = 100
                self.add_log(f"🌳 {player.name} Serbest Köpek Parkı'nda biriken {pot} 🦴 kemik havuzunu kaptı!", "highlight")
            else:
                self.add_log(f"🌳 {player.name} Serbest Köpek Parkı'nda keyif yapıyor.", "info")
            self._post_landing_transition()
            return

        if ttype == "go_to_jail":
            self.add_log(f"🚨 {player.name} yakalandı ve doğrudan Barınak'a gönderildi!", "danger")
            self._send_to_jail(player)
            self.phase = "END_TURN"
            self.phase_started_at = time.time()
            return

        if ttype == "tax":
            amount = tile["amount"]
            self.add_log(f"💸 {player.name}, {tile['name']} için {amount} 🦴 ödüyor.", "danger")
            paid = self._charge_player(player, amount, None, tile["name"], to_free_parking=True)
            if paid:
                self._post_landing_transition()
            return

        if ttype in ("chance", "chest"):
            self._draw_card(player, ttype)
            return

        if ttype in ("property", "station", "utility"):
            st = self.tiles[tile["index"]]
            if st.owner_id is None:
                self.pending_buy_tile = tile["index"]
                self.phase = "BUY_OR_PASS"
                self.phase_started_at = time.time()
                self.add_log(
                    f"🏷️ {player.name}, sahipsiz {tile['name']} karesine geldi ({tile['price']} 🦴).",
                    "info",
                )
                return

            if st.owner_id == player.id:
                self.add_log(f"🏡 {player.name} kendi mülkü olan {tile['name']} karesinde dinleniyor.", "info")
                self._post_landing_transition()
                return

            owner = self.get_player(st.owner_id)
            if st.mortgaged or not owner or owner.bankrupt:
                self.add_log(f"📜 {tile['name']} ipotekli olduğu için kira ödenmedi.", "info")
                self._post_landing_transition()
                return

            dice_sum = self.last_dice[0] + self.last_dice[1]
            rent = self.calculate_rent(tile["index"], dice_sum, multiplier=rent_mult, force_util_10x=force_util_10x)
            self.add_log(
                f"💰 {player.name}, {owner.name} oyuncusunun mülkü {tile['name']} için {rent} 🦴 kira ödüyor!",
                "highlight",
            )
            paid = self._charge_player(player, rent, owner, f"{tile['name']} Kirası")
            if paid:
                self._post_landing_transition()
            return

        self._post_landing_transition()

    def _draw_card(self, player: HavPolyPlayer, deck_type: str) -> None:
        deck = self.chance_deck if deck_type == "chance" else self.chest_deck
        card = deck.pop(0)
        deck.append(card)

        deck_title = "❓ Hav Şans" if deck_type == "chance" else "🦴 Kemik Sandığı"
        self.last_card = {
            "deck": deck_type,
            "deck_title": deck_title,
            "text": card["text"],
            "player_name": player.name,
        }
        self.add_log(f"{deck_title} ({player.name}): {card['text']}", "power")

        act = card["action"]
        if act == "gain":
            player.cash += card["amount"]
            self._post_landing_transition()
        elif act == "pay":
            paid = self._charge_player(player, card["amount"], None, deck_title, to_free_parking=True)
            if paid:
                self._post_landing_transition()
        elif act == "jail_card":
            player.jail_cards += 1
            self._post_landing_transition()
        elif act == "go_to_jail":
            self._send_to_jail(player)
            self.phase = "END_TURN"
            self.phase_started_at = time.time()
        elif act == "move_to":
            self._move_player_to(player, card["target"], collect_go=bool(card.get("collect_go", True)))
        elif act == "move_rel":
            new_pos = (player.position + card["delta"]) % len(BOARD_TILES)
            player.position = new_pos
            self._resolve_landing(player)
        elif act == "nearest_station":
            stations = [5, 15, 25, 35]
            nxt = next((s for s in stations if s > player.position), stations[0])
            self._move_player_to(player, nxt, collect_go=True, rent_mult=2 if card.get("double_rent") else 1)
        elif act == "nearest_utility":
            utils = [12, 28]
            nxt = next((u for u in utils if u > player.position), utils[0])
            self._move_player_to(player, nxt, collect_go=True, force_util_10x=True)
        elif act == "repairs":
            h_cnt = 0
            v_cnt = 0
            for idx, st in self.tiles.items():
                if st.owner_id == player.id:
                    if st.houses == 5:
                        v_cnt += 1
                    else:
                        h_cnt += st.houses
            cost = h_cnt * card["house"] + v_cnt * card["hotel"]
            if cost > 0:
                self.add_log(f"🔧 {player.name} ({h_cnt} kulübe, {v_cnt} villa) için {cost} 🦴 bakım ödüyor.", "danger")
                paid = self._charge_player(player, cost, None, "Kulübe/Villa Bakımı", to_free_parking=True)
                if paid:
                    self._post_landing_transition()
            else:
                self._post_landing_transition()
        elif act == "collect_each":
            amt = card["amount"]
            total_got = 0
            for other in self.active_players():
                if other.id != player.id:
                    give = min(other.cash, amt)
                    other.cash -= give
                    total_got += give
            player.cash += total_got
            self._post_landing_transition()
        elif act == "pay_each":
            others = [o for o in self.active_players() if o.id != player.id]
            total_due = card["amount"] * len(others)
            if player.cash >= total_due:
                player.cash -= total_due
                for o in others:
                    o.cash += card["amount"]
                self._post_landing_transition()
            else:
                paid = self._charge_player(player, total_due, None, "Sürü Lideri İkramı", to_free_parking=True)
                if paid:
                    self._post_landing_transition()
        else:
            self._post_landing_transition()

    # ------------------------------------------------------------------
    # Property Purchase & Open Auction
    # ------------------------------------------------------------------

    def buy_property(self, player_id: str) -> None:
        cp = self._ensure_current_turn(player_id)
        if self.phase != "BUY_OR_PASS" or self.pending_buy_tile is None:
            raise ValueError("Şu an satın alınacak mülk yok.")
        tile = BOARD_TILES[self.pending_buy_tile]
        if cp.cash < tile["price"]:
            raise ValueError(f"Bu mülk için {tile['price']} 🦴 gerekli.")
        cp.cash -= tile["price"]
        self.tiles[tile["index"]].owner_id = cp.id
        self.pending_buy_tile = None
        self.add_log(f"🏠 {cp.name}, {tile['name']} mülkünü {tile['price']} 🦴 karşılığında satın aldı!", "highlight")
        self.phase = "END_TURN"
        self._post_landing_transition()
        self.touch()

    def pass_property(self, player_id: str) -> None:
        cp = self._ensure_current_turn(player_id)
        if self.phase != "BUY_OR_PASS" or self.pending_buy_tile is None:
            raise ValueError("Şu an pas geçilecek mülk yok.")
        tile_idx = self.pending_buy_tile
        tile = BOARD_TILES[tile_idx]
        self.pending_buy_tile = None

        bidders = [p.id for p in self.active_players() if p.cash >= 10]
        if self.auctions_enabled and len(bidders) >= 2:
            # Order bidders starting after current player
            order = [p.id for p in self.players if not p.bankrupt and p.cash >= 10]
            self.auction = {
                "tile_index": tile_idx,
                "tile_name": tile["name"],
                "tile_price": tile["price"],
                "current_bid": 0,
                "highest_bidder_id": None,
                "active_bidders": order,
                "current_bidder_index": 0,
                "passed_ids": [],
            }
            self.phase = "AUCTION"
            self.phase_started_at = time.time()
            self.add_log(
                f"🔨 {cp.name}, {tile['name']} mülkünü pas geçti — AÇIK ARTIRMA BAŞLADI!",
                "highlight",
            )
        else:
            self.add_log(f"⏭️ {cp.name}, {tile['name']} mülkünü almadı.", "info")
            self.phase = "END_TURN"
            self._post_landing_transition()
        self.touch()

    def auction_bid(self, player_id: str, amount: int) -> None:
        if self.phase != "AUCTION" or not self.auction:
            raise ValueError("Aktif bir açık artırma yok.")
        auc = self.auction
        active: list[str] = auc["active_bidders"]
        current_bidder_id = active[auc["current_bidder_index"]]
        if player_id != current_bidder_id:
            raise ValueError("Teklif sırası sende değil.")
        player = self.get_player(player_id)
        if not player:
            raise ValueError("Oyuncu bulunamadı.")

        min_bid = max(10, auc["current_bid"] + 10)
        if amount < min_bid:
            raise ValueError(f"En az {min_bid} 🦴 teklif etmelisin.")
        if amount > player.cash:
            raise ValueError("Teklifin mevcut kemiğinden fazla olamaz.")

        auc["current_bid"] = amount
        auc["highest_bidder_id"] = player_id
        self.add_log(f"🔨 {player.name}, {auc['tile_name']} için {amount} 🦴 teklif etti!", "info")

        # Advance to next bidder who can afford min_next
        self._advance_auction_turn()
        self.touch()

    def auction_pass(self, player_id: str) -> None:
        if self.phase != "AUCTION" or not self.auction:
            raise ValueError("Aktif bir açık artırma yok.")
        auc = self.auction
        active: list[str] = auc["active_bidders"]
        current_bidder_id = active[auc["current_bidder_index"]]
        if player_id != current_bidder_id:
            raise ValueError("Sıra sende değil.")
        player = self.get_player(player_id)
        active.pop(auc["current_bidder_index"])
        auc["passed_ids"].append(player_id)
        if player:
            self.add_log(f"🙅 {player.name} açık artırmadan çekildi.", "info")

        if active:
            auc["current_bidder_index"] %= len(active)
        self._check_auction_resolution()
        self.touch()

    def _advance_auction_turn(self) -> None:
        auc = self.auction
        if not auc:
            return
        active: list[str] = auc["active_bidders"]
        if len(active) <= 1:
            self._check_auction_resolution()
            return
        # Remove any other bidders who cannot afford next min bid
        next_min = auc["current_bid"] + 10
        cur_id = active[auc["current_bidder_index"]]
        cur_pos = auc["current_bidder_index"]
        # Rotate to next
        next_pos = (cur_pos + 1) % len(active)
        auc["current_bidder_index"] = next_pos

        # Auto-drop bidders (other than highest bidder) who can't afford next_min
        kept = []
        for pid in active:
            p = self.get_player(pid)
            if pid == auc["highest_bidder_id"] or (p and p.cash >= next_min):
                kept.append(pid)
            else:
                auc["passed_ids"].append(pid)
        if len(kept) != len(active):
            next_target = active[next_pos] if active[next_pos] in kept else (kept[0] if kept else None)
            auc["active_bidders"] = kept
            auc["current_bidder_index"] = kept.index(next_target) if next_target in kept else 0

        self._check_auction_resolution()

    def _check_auction_resolution(self) -> None:
        auc = self.auction
        if not auc:
            return
        active: list[str] = auc["active_bidders"]
        winner_id = auc["highest_bidder_id"]

        if len(active) == 0:
            self.add_log(f"🔨 {auc['tile_name']} için teklif gelmedi, banka elinde kaldı.", "info")
            self.auction = None
            self.phase = "END_TURN"
            self._post_landing_transition()
            return

        if len(active) == 1 and winner_id == active[0]:
            winner = self.get_player(winner_id)
            if winner:
                winner.cash -= auc["current_bid"]
                self.tiles[auc["tile_index"]].owner_id = winner.id
                self.add_log(
                    f"🔨 SATILDI! {winner.name}, {auc['tile_name']} mülkünü {auc['current_bid']} 🦴 ile kazandı!",
                    "highlight",
                )
            self.auction = None
            self.phase = "END_TURN"
            self._post_landing_transition()

    # ------------------------------------------------------------------
    # Building, Selling, Mortgaging
    # ------------------------------------------------------------------

    def _ensure_manage_allowed(self, player_id: str, allow_in_debt: bool = False) -> HavPolyPlayer:
        if self.phase == "GAME_OVER":
            raise ValueError("Oyun bitti.")
        if allow_in_debt and self.phase == "DEBT" and self.debt and self.debt["debtor_id"] == player_id:
            p = self.get_player(player_id)
            if not p:
                raise ValueError("Oyuncu bulunamadı.")
            return p
        cp = self._ensure_current_turn(player_id)
        if self.phase not in ("ROLL_DICE", "END_TURN", "BUY_OR_PASS"):
            raise ValueError("Bu aşamada mülk yönetimi yapılamaz.")
        return cp

    def build_house(self, player_id: str, tile_index: int) -> None:
        cp = self._ensure_manage_allowed(player_id, allow_in_debt=False)
        ok, err = self.can_build_house(cp.id, tile_index)
        if not ok:
            raise ValueError(err)
        tile = BOARD_TILES[tile_index]
        cp.cash -= tile["house_cost"]
        st = self.tiles[tile_index]
        st.houses += 1
        label = "🏰 VİLLA" if st.houses == 5 else f"🏠 {st.houses}. Kulübe"
        self.add_log(f"🔨 {cp.name}, {tile['name']} üzerine {label} dikti (-{tile['house_cost']} 🦴)!", "highlight")
        self.touch()

    def sell_house(self, player_id: str, tile_index: int) -> None:
        p = self._ensure_manage_allowed(player_id, allow_in_debt=True)
        ok, err = self.can_sell_house(p.id, tile_index)
        if not ok:
            raise ValueError(err)
        tile = BOARD_TILES[tile_index]
        refund = tile["house_cost"] // 2
        st = self.tiles[tile_index]
        was_villa = st.houses == 5
        st.houses -= 1
        p.cash += refund
        self.add_log(
            f"🏚️ {p.name}, {tile['name']} üzerinden {'Villa' if was_villa else 'Kulübe'} sattı (+{refund} 🦴).",
            "info",
        )
        self._check_auto_settle_debt()
        self.touch()

    def mortgage_property(self, player_id: str, tile_index: int) -> None:
        p = self._ensure_manage_allowed(player_id, allow_in_debt=True)
        ok, err = self.can_mortgage(p.id, tile_index)
        if not ok:
            raise ValueError(err)
        tile = BOARD_TILES[tile_index]
        self.tiles[tile_index].mortgaged = True
        p.cash += tile["mortgage"]
        self.add_log(f"📜 {p.name}, {tile['name']} mülkünü ipotekledi (+{tile['mortgage']} 🦴).", "info")
        self._check_auto_settle_debt()
        self.touch()

    def unmortgage_property(self, player_id: str, tile_index: int) -> None:
        p = self._ensure_manage_allowed(player_id, allow_in_debt=False)
        ok, err = self.can_unmortgage(p.id, tile_index)
        if not ok:
            raise ValueError(err)
        tile = BOARD_TILES[tile_index]
        cost = int(round(tile["mortgage"] * 1.1))
        p.cash -= cost
        self.tiles[tile_index].mortgaged = False
        self.add_log(f"🔓 {p.name}, {tile['name']} ipoteğini kaldırdı (-{cost} 🦴).", "info")
        self.touch()

    # ------------------------------------------------------------------
    # Player-to-Player Trades
    # ------------------------------------------------------------------

    def propose_trade(
        self,
        player_id: str,
        target_id: str,
        offer_cash: int = 0,
        request_cash: int = 0,
        offer_tiles: list[int] | None = None,
        request_tiles: list[int] | None = None,
    ) -> None:
        self._ensure_no_pending_trade()
        cp = self._ensure_current_turn(player_id)
        if self.phase not in ("ROLL_DICE", "END_TURN"):
            raise ValueError("Takas sadece kendi turunda (zar öncesi veya tur sonunda) önerilebilir.")
        target = self.get_player(target_id)
        if not target or target.bankrupt or target.id == cp.id:
            raise ValueError("Geçersiz takas hedefi.")

        offer_cash = max(0, int(offer_cash or 0))
        request_cash = max(0, int(request_cash or 0))
        offer_tiles = sorted({int(i) for i in (offer_tiles or [])})
        request_tiles = sorted({int(i) for i in (request_tiles or [])})

        if offer_cash == 0 and request_cash == 0 and not offer_tiles and not request_tiles:
            raise ValueError("Boş takas teklifi gönderilemez.")
        if offer_cash > cp.cash:
            raise ValueError("Teklif ettiğin kadar kemiğin yok.")
        if request_cash > target.cash:
            raise ValueError(f"{target.name} oyuncusunda bu kadar kemik yok.")

        for idx in offer_tiles:
            st = self.tiles.get(idx)
            if not st or st.owner_id != cp.id:
                raise ValueError("Teklif ettiğin mülk sana ait değil.")
            tile = BOARD_TILES[idx]
            if tile["type"] == "property" and self.group_has_any_houses(tile["group"]):
                raise ValueError("Üzerinde kulübe bulunan renk grubundaki mülk takas edilemez.")

        for idx in request_tiles:
            st = self.tiles.get(idx)
            if not st or st.owner_id != target.id:
                raise ValueError("İstediğin mülk rakibe ait değil.")
            tile = BOARD_TILES[idx]
            if tile["type"] == "property" and self.group_has_any_houses(tile["group"]):
                raise ValueError("Üzerinde kulübe bulunan renk grubundaki mülk takas edilemez.")

        self.pending_trade = {
            "id": uuid.uuid4().hex[:8],
            "from_id": cp.id,
            "to_id": target.id,
            "offer_cash": offer_cash,
            "request_cash": request_cash,
            "offer_tiles": offer_tiles,
            "request_tiles": request_tiles,
        }
        self.add_log(f"🤝 {cp.name}, {target.name} oyuncusuna takas teklifi gönderdi!", "info")
        self.touch()

    def respond_trade(self, player_id: str, accept: bool) -> None:
        if not self.pending_trade:
            raise ValueError("Bekleyen takas teklifi yok.")
        tr = self.pending_trade
        if player_id == tr["from_id"] and not accept:
            self.pending_trade = None
            self.add_log("🤝 Takas teklifi geri çekildi.", "info")
            self.touch()
            return
        if player_id != tr["to_id"]:
            raise ValueError("Bu takas teklifini sadece hedef oyuncu yanıtlayabilir.")

        proposer = self.get_player(tr["from_id"])
        target = self.get_player(tr["to_id"])
        self.pending_trade = None

        if not accept or not proposer or not target:
            self.add_log(f"❌ {target.name if target else 'Oyuncu'} takas teklifini reddetti.", "info")
            self.touch()
            return

        # Re-verify cash and ownership
        if proposer.cash < tr["offer_cash"] or target.cash < tr["request_cash"]:
            self.add_log("⚠️ Takas nakit yetersizliği nedeniyle iptal oldu.", "danger")
            self.touch()
            return

        proposer.cash = proposer.cash - tr["offer_cash"] + tr["request_cash"]
        target.cash = target.cash - tr["request_cash"] + tr["offer_cash"]
        for idx in tr["offer_tiles"]:
            self.tiles[idx].owner_id = target.id
        for idx in tr["request_tiles"]:
            self.tiles[idx].owner_id = proposer.id

        self.add_log(f"🤝 TAKAS TAMAMLANDI! {proposer.name} ⇄ {target.name}", "highlight")
        self.touch()

    # ------------------------------------------------------------------
    # Bankruptcy & Turn Ending
    # ------------------------------------------------------------------

    def declare_bankruptcy(self, player_id: str) -> None:
        if self.phase != "DEBT" or not self.debt or self.debt["debtor_id"] != player_id:
            # Also allow voluntary surrender only on own turn if stuck
            cp = self._ensure_current_turn(player_id)
            debtor = cp
            creditor = None
        else:
            debtor = self.get_player(player_id)
            creditor = self.get_player(self.debt["creditor_id"])
            if not debtor:
                raise ValueError("Oyuncu bulunamadı.")

        self.debt = None
        self.pending_trade = None
        self.bankruptcy_count += 1
        debtor.bankrupt = True
        debtor.bankrupt_order = self.bankruptcy_count

        # Sell any houses back to cash first
        for idx, st in self.tiles.items():
            if st.owner_id == debtor.id and st.houses > 0:
                tile = BOARD_TILES[idx]
                debtor.cash += st.houses * (tile.get("house_cost", 0) // 2)
                st.houses = 0

        if creditor and not creditor.bankrupt:
            if debtor.cash > 0:
                creditor.cash += debtor.cash
            creditor.jail_cards += debtor.jail_cards
            for idx, st in self.tiles.items():
                if st.owner_id == debtor.id:
                    st.owner_id = creditor.id
            self.add_log(
                f"💀 {debtor.name} İFLAS ETTİ! Tüm mülkleri ve kalan kemikleri {creditor.name} oyuncusuna geçti!",
                "danger",
            )
        else:
            for idx, st in self.tiles.items():
                if st.owner_id == debtor.id:
                    st.owner_id = None
                    st.houses = 0
                    st.mortgaged = False
            self.add_log(f"💀 {debtor.name} İFLAS ETTİ! Tüm mülkleri bankaya geri döndü.", "danger")

        debtor.cash = 0
        debtor.jail_cards = 0

        # Check win condition
        if len(self.active_players()) <= 1:
            self._finish_game()
        else:
            self._advance_to_next_player()
        self.touch()

    def end_turn(self, player_id: str) -> None:
        self._ensure_no_pending_trade()
        self._ensure_current_turn(player_id)
        if self.phase != "END_TURN":
            raise ValueError("Şu an tur bitirilemez.")
        self._advance_to_next_player()
        self.touch()

    def _advance_to_next_player(self) -> None:
        alive = self.active_players()
        if len(alive) <= 1 or self.turn_number >= self.max_turns:
            self._finish_game()
            return

        n = len(self.players)
        for offset in range(1, n + 1):
            nxt = (self.current_turn_index + offset) % n
            if not self.players[nxt].bankrupt:
                self.current_turn_index = nxt
                break

        self.turn_number += 1
        self.doubles_streak = 0
        self.rolled_doubles_this_roll = False
        self.pending_buy_tile = None
        self.phase = "ROLL_DICE"
        self.phase_started_at = time.time()

    def _finish_game(self) -> None:
        self.phase = "GAME_OVER"
        self.phase_started_at = time.time()
        self.auction = None
        self.debt = None
        self.pending_trade = None

        rankings = []
        for p in self.players:
            nw = self.net_worth(p)
            prop_count = len(self.player_owned_tiles(p.id))
            house_count = sum(
                st.houses for st in self.tiles.values() if st.owner_id == p.id
            )
            rankings.append({
                "player_id": p.id,
                "name": p.name,
                "avatar_id": p.avatar_id,
                "bankrupt": p.bankrupt,
                "bankrupt_order": p.bankrupt_order,
                "cash": p.cash,
                "net_worth": nw,
                "property_count": prop_count,
                "house_count": house_count,
            })

        # Sort: active first, then highest net_worth, then later bankrupt_order
        rankings.sort(key=lambda r: (r["bankrupt"], -r["net_worth"], -r["bankrupt_order"]))
        self.final_rankings = rankings

        if rankings:
            w = rankings[0]
            self.add_log(
                f"🏆 HAVPOLY BİTTİ! Şampiyon: {w['name']} (Net Servet: {w['net_worth']} 🦴)!",
                "highlight",
            )

    # ------------------------------------------------------------------
    # Action Dispatcher
    # ------------------------------------------------------------------

    def handle_action(self, player_id: str, action: str, payload: dict[str, Any]) -> None:
        if action == "roll_dice":
            self.roll_dice(player_id)
        elif action == "pay_jail_bail":
            self.pay_jail_bail(player_id)
        elif action == "use_jail_card":
            self.use_jail_card(player_id)
        elif action == "buy_property":
            self.buy_property(player_id)
        elif action == "pass_property":
            self.pass_property(player_id)
        elif action == "auction_bid":
            self.auction_bid(player_id, int(payload.get("amount", 0)))
        elif action == "auction_pass":
            self.auction_pass(player_id)
        elif action == "build_house":
            self.build_house(player_id, int(payload.get("tile_index", -1)))
        elif action == "sell_house":
            self.sell_house(player_id, int(payload.get("tile_index", -1)))
        elif action == "mortgage_property":
            self.mortgage_property(player_id, int(payload.get("tile_index", -1)))
        elif action == "unmortgage_property":
            self.unmortgage_property(player_id, int(payload.get("tile_index", -1)))
        elif action == "propose_trade":
            self.propose_trade(
                player_id,
                target_id=str(payload.get("target_id", "")),
                offer_cash=int(payload.get("offer_cash", 0)),
                request_cash=int(payload.get("request_cash", 0)),
                offer_tiles=payload.get("offer_tiles") or [],
                request_tiles=payload.get("request_tiles") or [],
            )
        elif action == "respond_trade":
            self.respond_trade(player_id, bool(payload.get("accept", False)))
        elif action == "declare_bankruptcy":
            self.declare_bankruptcy(player_id)
        elif action == "end_turn":
            self.end_turn(player_id)
        else:
            raise ValueError(f"Bilinmeyen HavPoly aksiyonu: {action}")

    # ------------------------------------------------------------------
    # Serialization
    # ------------------------------------------------------------------

    def get_state_for_player(self, viewer_id: str | None) -> dict[str, Any]:
        cp = self.current_player()
        tiles_view = []
        for t in BOARD_TILES:
            idx = t["index"]
            entry = dict(t)
            st = self.tiles.get(idx)
            if st:
                entry["owner_id"] = st.owner_id
                entry["houses"] = st.houses
                entry["mortgaged"] = st.mortgaged
            tiles_view.append(entry)

        players_view = []
        for p in self.players:
            players_view.append({
                "id": p.id,
                "name": p.name,
                "avatar_id": p.avatar_id,
                "is_bot": p.is_bot,
                "is_host": p.id == self.host_id,
                "connected": p.connected,
                "cash": p.cash,
                "net_worth": self.net_worth(p),
                "position": p.position,
                "in_jail": p.in_jail,
                "jail_turns": p.jail_turns,
                "jail_cards": p.jail_cards,
                "bankrupt": p.bankrupt,
                "owned_tiles": self.player_owned_tiles(p.id),
            })

        auction_view = None
        if self.auction:
            auc = dict(self.auction)
            active = auc["active_bidders"]
            auc["current_bidder_id"] = active[auc["current_bidder_index"]] if active else None
            auc["min_next_bid"] = max(10, auc["current_bid"] + 10)
            auction_view = auc

        return {
            "game_mode": "havpoly",
            "version": self.version,
            "code": self.code,
            "host_id": self.host_id,
            "viewer_id": viewer_id,
            "phase": self.phase,
            "turn_number": self.turn_number,
            "max_turns": self.max_turns,
            "current_player_id": cp.id,
            "last_dice": self.last_dice,
            "doubles_streak": self.doubles_streak,
            "rolled_doubles": self.rolled_doubles_this_roll,
            "pending_buy_tile": self.pending_buy_tile,
            "free_parking_pot": self.free_parking_pot,
            "last_card": self.last_card,
            "auction": auction_view,
            "debt": self.debt,
            "pending_trade": self.pending_trade,
            "settings": {
                "starting_cash": self.starting_cash,
                "fast_mode": self.fast_mode,
                "auctions_enabled": self.auctions_enabled,
            },
            "board": tiles_view,
            "color_groups": COLOR_GROUPS,
            "players": players_view,
            "log": self.log[-40:],
            "final_rankings": self.final_rankings,
            "avatars": DOG_AVATARS,
        }
