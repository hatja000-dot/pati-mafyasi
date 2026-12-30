"""
Complete Ca$h 'n Guns (Second Edition) Game State Machine for Pati Mafyası.
Supports 4-8 players, exact 64-card loot deck, all 8 round phases,
and all 16 official Second Edition Special Powers.
"""

from __future__ import annotations

import random
import time
import uuid
from dataclasses import dataclass, field
from typing import Any

from .constants import (
    CAT_AVATARS,
    DEFAULT_MAX_WOUNDS,
    DIAMOND_MAJORITY_BONUS,
    LOOT_CATEGORIES,
    MAX_PLAYERS,
    MAX_ROUNDS,
    MIN_PLAYERS,
    SPECIAL_POWERS,
    build_loot_deck,
    calculate_painting_score,
)


@dataclass
class Player:
    id: str
    name: str
    avatar_id: str
    is_bot: bool = False
    bot_personality: str = "balanced"
    connected: bool = True
    cosmetics: dict[str, Any] | None = None

    # In-game state
    alive: bool = True
    wounds: int = 0
    healed_eye_bandage: bool = False
    healed_arm_bandage: bool = False
    power: str | None = None
    hand: list[str] = field(default_factory=list)  # "BANG" or "CLICK"
    discard_bangs: int = 0
    discard_clicks: int = 0
    loot: list[dict[str, Any]] = field(default_factory=list)

    # Per-round transient state
    chosen_bullet: str | None = None
    target_id: str | None = None
    courage_choice: str | None = None  # "STAY" or "DUCK"
    standing: bool = True
    shot_this_round: bool = False
    greedy_done: bool = False
    loot_picks_this_round: int = 0
    ready_to_continue: bool = False
    last_emote: dict[str, Any] | None = None
    inspect_state: dict[str, Any] | None = None
    bang_on_left: bool = True

    @property
    def max_wounds(self) -> int:
        return DEFAULT_MAX_WOUNDS

    def reset_for_game(self) -> None:
        self.alive = True
        self.wounds = 0
        self.healed_eye_bandage = False
        self.healed_arm_bandage = False
        self.hand = ["BANG"] * 3 + ["CLICK"] * 5
        random.shuffle(self.hand)
        self.discard_bangs = 0
        self.discard_clicks = 0
        self.loot = []
        self.reset_for_round()

    def reset_for_round(self) -> None:
        self.chosen_bullet = None
        self.target_id = None
        self.courage_choice = None
        self.standing = self.alive
        self.shot_this_round = False
        self.greedy_done = False
        self.loot_picks_this_round = 0
        self.ready_to_continue = False
        # Randomize each player's BANG/CLICK physical stack side every round so rival paw animations never leak!
        self.bang_on_left = random.choice([True, False])

    def count_diamonds(self) -> int:
        return sum(1 for c in self.loot if c["type"] == "diamond")

    def count_paintings(self) -> int:
        base = sum(1 for c in self.loot if c["type"] == "painting")
        if self.power == "collector":
            base += 1
        return base

    def count_bills(self) -> int:
        return sum(1 for c in self.loot if c["type"] == "bill")

    def score_breakdown(self, has_diamond_bonus: bool = False) -> dict[str, int]:
        bills = sum(c["value"] for c in self.loot if c["type"] == "bill")
        diamonds_val = sum(c["value"] for c in self.loot if c["type"] == "diamond")
        diamond_count = self.count_diamonds()
        diamond_bonus = DIAMOND_MAJORITY_BONUS if has_diamond_bonus else 0
        painting_count = self.count_paintings()
        paintings_val = calculate_painting_score(painting_count)
        total = bills + diamonds_val + diamond_bonus + paintings_val
        return {
            "bills": bills,
            "diamonds": diamonds_val,
            "diamond_count": diamond_count,
            "diamond_bonus": diamond_bonus,
            "painting_count": painting_count,
            "paintings": paintings_val,
            "total": total,
        }


class GameRoom:
    def __init__(self, room_code: str, host_name: str, host_avatar: str | None = None):
        self.code = room_code
        self.created_at = time.time()
        self.updated_at = time.time()
        self.version = 1

        # Settings
        self.use_powers: bool = True

        # Players (ordered clockwise around the table)
        self.players: list[Player] = []
        self.host_id: str = ""

        # Game state
        self.phase: str = "LOBBY"
        self.round_num: int = 0
        self.loot_piles: list[list[dict[str, Any]]] = []  # 8 piles of 8 cards
        self.center_loot: list[dict[str, Any]] = []
        self.godfather_id: str | None = None
        self.godfather_token_available: bool = False
        self.new_godfather_id: str | None = None
        self.prev_winner_id: str | None = None

        # Round/sub-phase metadata
        self.godfather_redirect: dict[str, str] | None = None  # {shooter_id, old_target_id, new_target_id}
        self.shootout_events: list[dict[str, Any]] = []
        self.phase_started_at: float = time.time()

        # Loot share state
        self.loot_turn_order: list[str] = []
        self.loot_turn_index: int = 0
        self.dictator_used_this_round: bool = False
        self.dictator_banned_category: str | None = None
        self.dictator_pending_for: str | None = None  # player_id whose turn is being checked
        self.junk_dealer_used_this_round: bool = False

        # Activity feed & private notices
        self.log: list[dict[str, Any]] = []
        self.private_notices: dict[str, list[str]] = {}
        self.final_rankings: list[dict[str, Any]] = []

        # Create host
        host = self.add_player(host_name, host_avatar)
        self.host_id = host.id

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def touch(self) -> None:
        self.version += 1
        self.updated_at = time.time()

    def get_player(self, player_id: str | None) -> Player | None:
        if not player_id:
            return None
        for p in self.players:
            if p.id == player_id:
                return p
        return None

    def alive_players(self) -> list[Player]:
        return [p for p in self.players if p.alive]

    def find_alive_power_holder(self, power_id: str) -> Player | None:
        if not self.use_powers:
            return None
        for p in self.players:
            if p.alive and p.power == power_id:
                return p
        return None

    def add_log(self, text: str, kind: str = "info") -> None:
        self.log.append({
            "id": len(self.log) + 1,
            "round": self.round_num,
            "kind": kind,
            "text": text,
        })
        if len(self.log) > 80:
            self.log = self.log[-80:]

    def add_private_notice(self, player_id: str, text: str) -> None:
        self.private_notices.setdefault(player_id, []).append(text)
        if len(self.private_notices[player_id]) > 10:
            self.private_notices[player_id] = self.private_notices[player_id][-10:]

    def set_emote(self, player_id: str, gesture: str) -> None:
        p = self.get_player(player_id)
        if not p:
            return
        allowed = {"ok", "middle", "thumbsup", "peace", "horns", "wave"}
        g = gesture.strip().lower()
        if g not in allowed:
            return
        p.last_emote = {"gesture": g, "ts": time.time()}
        self.touch()

    def set_inspect(
        self,
        player_id: str,
        active: bool,
        kind: str = "",
        sub_type: str = "",
        rx: float = 0.0,
        ry: float = 0.0,
    ) -> None:
        p = self.get_player(player_id)
        if not p:
            return
        if not active:
            if p.inspect_state is not None:
                p.inspect_state = None
                self.touch()
            return
        allowed_kinds = {"role", "card", "stash", "center_loot", "gun", "godfather_crown"}
        k = kind.strip().lower()
        if k not in allowed_kinds:
            return
        # Never leak BANG/CLICK identity when inspecting a secret bullet card!
        st = "" if k == "card" else sub_type.strip().lower()
        if st not in {"", "bill", "diamond", "painting", "clip", "medkit"}:
            st = ""
        crx = max(-6.5, min(6.5, float(rx)))
        cry = max(-12.6, min(12.6, float(ry)))
        p.inspect_state = {
            "active": True,
            "kind": k,
            "sub_type": st,
            "rx": round(crx, 3),
            "ry": round(cry, 3),
            "ts": time.time(),
        }
        self.touch()

    def _next_available_avatar(self, preferred: str | None = None) -> str:
        used = {p.avatar_id for p in self.players}
        valid_ids = [a["id"] for a in CAT_AVATARS]
        if preferred and preferred in valid_ids and preferred not in used:
            return preferred
        for aid in valid_ids:
            if aid not in used:
                return aid
        return valid_ids[len(self.players) % len(valid_ids)]

    # ------------------------------------------------------------------
    # Lobby Actions
    # ------------------------------------------------------------------

    def add_player(self, name: str, avatar_id: str | None = None, is_bot: bool = False) -> Player:
        if self.phase != "LOBBY":
            raise ValueError("Oyun çoktan başladı, yeni oyuncu katılamaz.")
        if len(self.players) >= MAX_PLAYERS:
            raise ValueError(f"Oda dolu (en fazla {MAX_PLAYERS} oyuncu).")
        clean_name = (name or "").strip()[:18]
        if not clean_name:
            raise ValueError("Oyuncu adı boş olamaz.")

        # Deduplicate names cleanly
        existing_names = {p.name.lower() for p in self.players}
        final_name = clean_name
        suffix = 2
        while final_name.lower() in existing_names:
            final_name = f"{clean_name[:15]} {suffix}"
            suffix += 1

        chosen_avatar = self._next_available_avatar(avatar_id)
        personalities = ["aggressive", "cunning", "cautious", "chaotic", "greedy"]
        player = Player(
            id=uuid.uuid4().hex[:10],
            name=final_name,
            avatar_id=chosen_avatar,
            is_bot=is_bot,
            bot_personality=random.choice(personalities) if is_bot else "human",
        )
        self.players.append(player)
        self.add_log(f"{player.name} masaya oturdu." + (" (Bot)" if is_bot else ""), "system")
        self.touch()
        return player

    def add_bot(self, requester_id: str) -> Player:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu bot ekleyebilir.")
        used_avatars = {p.avatar_id for p in self.players}
        unused = [a for a in CAT_AVATARS if a["id"] not in used_avatars]
        avatar = unused[0] if unused else CAT_AVATARS[len(self.players) % len(CAT_AVATARS)]
        bot_name = f"Bot {avatar['name']}"
        return self.add_player(bot_name, avatar["id"], is_bot=True)

    def remove_player(self, requester_id: str, target_id: str) -> None:
        if self.phase != "LOBBY":
            raise ValueError("Oyun sırasında oyuncu çıkarılamaz.")
        if requester_id != self.host_id and requester_id != target_id:
            raise ValueError("Bu oyuncuyu çıkarma yetkin yok.")
        target = self.get_player(target_id)
        if not target:
            raise ValueError("Oyuncu bulunamadı.")
        self.players = [p for p in self.players if p.id != target_id]
        self.add_log(f"{target.name} masadan ayrıldı.", "system")
        if self.host_id == target_id and self.players:
            humans = [p for p in self.players if not p.is_bot]
            self.host_id = humans[0].id if humans else self.players[0].id
        self.touch()

    def update_player_profile(self, player_id: str, name: str | None = None, avatar_id: str | None = None) -> None:
        if self.phase != "LOBBY":
            raise ValueError("Oyun başladıktan sonra profil değiştirilemez.")
        p = self.get_player(player_id)
        if not p:
            raise ValueError("Oyuncu bulunamadı.")
        if avatar_id:
            valid_ids = {a["id"] for a in CAT_AVATARS}
            if avatar_id not in valid_ids:
                raise ValueError("Geçersiz kedi avatarı.")
            if any(o.id != p.id and o.avatar_id == avatar_id for o in self.players):
                raise ValueError("Bu kedi başka bir oyuncu tarafından seçilmiş.")
            p.avatar_id = avatar_id
        if name is not None:
            clean = name.strip()[:18]
            if clean:
                p.name = clean
        self.touch()

    def update_settings(self, requester_id: str, use_powers: bool | None = None) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu ayarları değiştirebilir.")
        if self.phase != "LOBBY":
            raise ValueError("Ayarlar sadece lobide değiştirilebilir.")
        if use_powers is not None:
            self.use_powers = bool(use_powers)
        self.touch()

    def return_to_lobby(self, requester_id: str) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu yeni oyun başlatabilir.")
        self.phase = "LOBBY"
        self.round_num = 0
        self.loot_piles = []
        self.center_loot = []
        self.godfather_id = None
        self.godfather_token_available = False
        self.new_godfather_id = None
        self.godfather_redirect = None
        self.shootout_events = []
        self.loot_turn_order = []
        self.loot_turn_index = 0
        self.final_rankings = []
        self.private_notices = {}
        for p in self.players:
            p.power = None
            p.reset_for_game()
        self.add_log("Masa sıfırlandı. Yeni soygun için lobi hazır!", "system")
        self.touch()

    # ------------------------------------------------------------------
    # Start Game & Round Lifecycle
    # ------------------------------------------------------------------

    def start_game(self, requester_id: str) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu oyunu başlatabilir.")
        if self.phase != "LOBBY":
            raise ValueError("Oyun zaten devam ediyor.")
        if len(self.players) < MIN_PLAYERS:
            raise ValueError(f"Oyun en az {MIN_PLAYERS} oyuncuyla başlar (eksik yerlere bot ekleyebilirsin).")
        if len(self.players) > MAX_PLAYERS:
            raise ValueError(f"En fazla {MAX_PLAYERS} oyuncu oynayabilir.")

        # Build & shuffle 64-card deck into 8 piles of 8 cards
        full_deck = build_loot_deck()
        random.shuffle(full_deck)
        self.loot_piles = [full_deck[i * 8 : (i + 1) * 8] for i in range(MAX_ROUNDS)]

        # Deal powers if enabled
        power_ids = list(SPECIAL_POWERS.keys())
        random.shuffle(power_ids)

        self.private_notices = {}
        self.final_rankings = []
        self.log = []

        for idx, p in enumerate(self.players):
            p.reset_for_game()
            p.power = power_ids[idx] if self.use_powers else None

        # Choose initial Godfather randomly
        first_gf = random.choice(self.players)
        self.godfather_id = first_gf.id

        self.round_num = 1
        self.add_log(
            f"Soygun ganimeti masaya döküldü! İlk Başkedi: {first_gf.name}.",
            "highlight",
        )
        self._start_round()
        self.touch()

    def _start_round(self) -> None:
        for p in self.players:
            p.reset_for_round()

        self.center_loot = list(self.loot_piles[self.round_num - 1])
        self.loot_piles[self.round_num - 1] = []
        self.godfather_token_available = True
        self.new_godfather_id = None
        self.godfather_redirect = None
        self.shootout_events = []
        self.loot_turn_order = []
        self.loot_turn_index = 0
        self.dictator_used_this_round = False
        self.dictator_banned_category = None
        self.dictator_pending_for = None
        self.junk_dealer_used_this_round = False
        self.phase_started_at = time.time()

        # Ensure Godfather is alive (in case Godfather died last round and nobody took token)
        gf = self.get_player(self.godfather_id)
        if not gf or not gf.alive:
            alive = self.alive_players()
            if alive:
                self.godfather_id = alive[0].id
                self.add_log(f"Eski Başkedi elendi; yeni Başkedi {alive[0].name} oldu!", "highlight")

        self.add_log(f"--- TUR {self.round_num}/{MAX_ROUNDS}: 8 yeni ganimet kartı açıldı! ---", "round")

        # Check Hustler (Üçkağıtçı) power at start of round
        hustler = self.find_alive_power_holder("hustler")
        other_with_cards = [
            p for p in self.alive_players() if hustler and p.id != hustler.id and len(p.hand) > 0
        ]
        if hustler and len(hustler.hand) > 0 and other_with_cards:
            self.phase = "HUSTLER_SWAP"
        else:
            self.phase = "CHOOSE_BULLET"

    # ------------------------------------------------------------------
    # Phase 1b: HUSTLER_SWAP (Special Power: Üçkağıtçı)
    # ------------------------------------------------------------------

    def hustler_swap(self, player_id: str, target_id: str | None, give_card: str | None = None, skip: bool = False) -> None:
        if self.phase != "HUSTLER_SWAP":
            raise ValueError("Şu an Üçkağıtçı aşamasında değiliz.")
        hustler = self.find_alive_power_holder("hustler")
        if not hustler or hustler.id != player_id:
            raise ValueError("Bu hamleyi sadece Üçkağıtçı yapabilir.")

        if skip or not target_id:
            self.add_log(f"{hustler.name} (Üçkağıtçı) bu tur kart takasını pas geçti.", "power")
            self.phase = "CHOOSE_BULLET"
            self.phase_started_at = time.time()
            self.touch()
            return

        target = self.get_player(target_id)
        if not target or not target.alive or target.id == hustler.id or not target.hand:
            raise ValueError("Geçersiz takas hedefi.")
        if give_card not in ("BANG", "CLICK") or give_card not in hustler.hand:
            raise ValueError("Elinde olmayan bir mermi kartı veremezsin.")

        # Draw 1 random card from target, give chosen card back
        stolen_idx = random.randrange(len(target.hand))
        stolen_card = target.hand.pop(stolen_idx)
        hustler.hand.remove(give_card)
        hustler.hand.append(stolen_card)
        target.hand.append(give_card)

        self.add_log(
            f"🃏 {hustler.name} (Üçkağıtçı), {target.name} ile gizlice 1 mermi kartı takas etti!",
            "power",
        )
        self.add_private_notice(
            hustler.id,
            f"Üçkağıtçı: {target.name} oyuncusundan {stolen_card} çektin, {give_card} verdin.",
        )
        self.add_private_notice(
            target.id,
            f"Üçkağıtçı ({hustler.name}) senden bir {stolen_card} çekti ve yerine {give_card} bıraktı!",
        )

        self.phase = "CHOOSE_BULLET"
        self.phase_started_at = time.time()
        self.touch()

    # ------------------------------------------------------------------
    # Phase 2: CHOOSE_BULLET
    # ------------------------------------------------------------------

    def choose_bullet(self, player_id: str, card_type: str) -> None:
        if self.phase != "CHOOSE_BULLET":
            raise ValueError("Şu an mermi seçme aşamasında değiliz.")
        p = self.get_player(player_id)
        if not p or not p.alive:
            raise ValueError("Oyuncu bulunamadı veya elenmiş.")
        if card_type not in ("BANG", "CLICK"):
            raise ValueError("Geçersiz mermi türü.")
        if card_type not in p.hand:
            raise ValueError(f"Elinde {card_type} kartı kalmadı.")

        p.chosen_bullet = card_type
        self._check_bullets_done()
        self.touch()

    def _check_bullets_done(self) -> None:
        alive = self.alive_players()
        if all(p.chosen_bullet is not None for p in alive):
            # Remove chosen bullet from each player's hand now (it sits face-down in front of them)
            for p in alive:
                p.hand.remove(p.chosen_bullet)  # type: ignore[arg-type]
            self.add_log("Herkes mermisini namluya sürdü! Şimdi NİŞAN ALMA vakti...", "info")
            self.phase = "HOLD_UP"
            self.phase_started_at = time.time()

    # ------------------------------------------------------------------
    # Phase 3: HOLD_UP & KID_AIM & CUNNING_SWAP
    # ------------------------------------------------------------------

    def aim_gun(self, player_id: str, target_id: str) -> None:
        if self.phase not in ("HOLD_UP", "KID_AIM"):
            raise ValueError("Şu an nişan alma aşamasında değiliz.")
        p = self.get_player(player_id)
        if not p or not p.alive:
            raise ValueError("Oyuncu aktif değil.")
        target = self.get_player(target_id)
        if not target or not target.alive or target.id == p.id:
            raise ValueError("Hayattaki başka bir oyuncuya nişan almalısın.")

        kid = self.find_alive_power_holder("kid")
        if self.phase == "HOLD_UP":
            if kid and p.id == kid.id:
                raise ValueError("Çaylak gücü aktif: diğer herkes nişan aldıktan sonra hedefini seçeceksin!")
            p.target_id = target_id
            # Check if all non-Kid alive players have aimed
            non_kids = [pl for pl in self.alive_players() if not (kid and pl.id == kid.id)]
            if all(pl.target_id is not None for pl in non_kids):
                if kid:
                    self.add_log(
                        f"⚡ Herkes silahını doğrulttu! Şimdi {kid.name} (Çaylak) hedefini seçiyor...",
                        "power",
                    )
                    self.phase = "KID_AIM"
                    self.phase_started_at = time.time()
                else:
                    self._after_hold_up()
        elif self.phase == "KID_AIM":
            if not kid or p.id != kid.id:
                raise ValueError("Şu an sadece Çaylak nişan alıyor.")
            p.target_id = target_id
            self.add_log(f"⚡ {kid.name} (Çaylak) silahını {target.name} yönüne çevirdi!", "power")
            self._after_hold_up()

        self.touch()

    def _after_hold_up(self) -> None:
        # Check Cunning (Kurnaz) power
        cunning = self.find_alive_power_holder("cunning")
        if cunning and cunning.chosen_bullet:
            opposite = "CLICK" if cunning.chosen_bullet == "BANG" else "BANG"
            if opposite in cunning.hand:
                self.phase = "CUNNING_SWAP"
                self.phase_started_at = time.time()
                self.add_log(f"🦊 {cunning.name} (Kurnaz) mermisini değiştirmeyi düşünüyor...", "power")
                return

        self._enter_godfather_privilege()

    def cunning_swap(self, player_id: str, swap: bool) -> None:
        if self.phase != "CUNNING_SWAP":
            raise ValueError("Şu an Kurnaz aşamasında değiliz.")
        cunning = self.find_alive_power_holder("cunning")
        if not cunning or cunning.id != player_id:
            raise ValueError("Bu hamleyi sadece Kurnaz yapabilir.")

        if swap and cunning.chosen_bullet:
            opposite = "CLICK" if cunning.chosen_bullet == "BANG" else "BANG"
            if opposite in cunning.hand:
                cunning.hand.remove(opposite)
                cunning.hand.append(cunning.chosen_bullet)
                cunning.chosen_bullet = opposite
                self.add_log(f"🦊 {cunning.name} (Kurnaz) el çabukluğuyla mermisini değiştirdi!", "power")
                self.add_private_notice(cunning.id, f"Kurnaz: Yeni namlu kartın {opposite} oldu.")
        else:
            self.add_log(f"🦊 {cunning.name} (Kurnaz) mermisini değiştirmedi.", "power")

        self._enter_godfather_privilege()
        self.touch()

    # ------------------------------------------------------------------
    # Phase 4: GODFATHER_PRIVILEGE
    # ------------------------------------------------------------------

    def _enter_godfather_privilege(self) -> None:
        alive = self.alive_players()
        # Need at least 3 alive players so someone's aim can actually be redirected to a third player
        if len(alive) < 3:
            self.phase = "COURAGE"
            self.phase_started_at = time.time()
            self.add_log("Cesaret Testi! Ayakta mı kalacaksın, yoksa eğilip kaçacak mısın?", "info")
            return
        self.phase = "GODFATHER_PRIVILEGE"
        self.phase_started_at = time.time()
        gf = self.get_player(self.godfather_id)
        if gf:
            self.add_log(f"👑 Başkedi ({gf.name}) bir oyuncunun namlusunu yönlendirebilir!", "highlight")

    def godfather_command(
        self,
        player_id: str,
        shooter_id: str | None = None,
        new_target_id: str | None = None,
        skip: bool = False,
    ) -> None:
        if self.phase != "GODFATHER_PRIVILEGE":
            raise ValueError("Şu an Başkedi ayrıcalığı aşamasında değiliz.")
        if player_id != self.godfather_id:
            raise ValueError("Bu kararı sadece Başkedi verebilir.")

        gf = self.get_player(self.godfather_id)
        if skip or not shooter_id:
            self.add_log(f"👑 Başkedi ({gf.name if gf else ''}) namlulara karışmadı.", "info")
        else:
            shooter = self.get_player(shooter_id)
            new_target = self.get_player(new_target_id)
            if not shooter or not shooter.alive:
                raise ValueError("Geçersiz nişancı.")
            if not new_target or not new_target.alive:
                raise ValueError("Geçersiz yeni hedef.")
            if new_target.id == shooter.id:
                raise ValueError("Bir oyuncu kendine nişan alamaz.")
            if new_target.id == shooter.target_id:
                raise ValueError("Farklı bir hedef seçmelisin.")

            old_target = self.get_player(shooter.target_id)
            self.godfather_redirect = {
                "shooter_id": shooter.id,
                "old_target_id": shooter.target_id or "",
                "new_target_id": new_target.id,
                "ts": time.time(),
            }
            shooter.target_id = new_target.id
            self.add_log(
                f"👑 Başkedi emretti! {shooter.name}, silahını {old_target.name if old_target else '?'} yerine {new_target.name} yönüne çevirdi!",
                "highlight",
            )

        self.phase = "COURAGE"
        self.phase_started_at = time.time()
        self.add_log("1... 2... 3! Cesaret Testi: Ayakta kal veya eğil!", "info")
        self.touch()

    # ------------------------------------------------------------------
    # Phase 5: COURAGE & SMART_SWAP
    # ------------------------------------------------------------------

    def choose_courage(self, player_id: str, choice: str) -> None:
        if self.phase != "COURAGE":
            raise ValueError("Şu an cesaret testi aşamasında değiliz.")
        p = self.get_player(player_id)
        if not p or not p.alive:
            raise ValueError("Oyuncu aktif değil.")
        if choice not in ("STAY", "DUCK"):
            raise ValueError("Seçim STAY veya DUCK olmalı.")

        p.courage_choice = choice
        alive = self.alive_players()
        if all(pl.courage_choice is not None for pl in alive):
            self._after_courage()
        self.touch()

    def _after_courage(self) -> None:
        # Apply standing/ducking flags & immediate duck powers (Doctor, Stealthy)
        duckers = []
        for p in self.alive_players():
            if p.courage_choice == "DUCK":
                p.standing = False
                duckers.append(p)
                if self.use_powers and p.power == "doctor" and p.wounds > 0:
                    old_w = p.wounds
                    p.wounds -= 1
                    if old_w >= 2 and p.wounds < 2:
                        p.healed_arm_bandage = True
                    if old_w >= 1 and p.wounds < 1:
                        p.healed_eye_bandage = True
                    self.add_log(f"🩺 {p.name} (Veteriner) yere yattı ve 1 yarasını sardı!", "power")
                if self.use_powers and p.power == "stealthy":
                    bill_10k = next(
                        (c for c in self.center_loot if c["type"] == "bill" and c["value"] == 10_000),
                        None,
                    )
                    if bill_10k:
                        self.center_loot.remove(bill_10k)
                        p.loot.append(bill_10k)
                        self.add_log(
                            f"🥷 {p.name} (Sinsi) eğilirken masadan bir $10.000 banknotu gizlice cebe indirdi!",
                            "power",
                        )
            else:
                p.standing = True

        if duckers:
            names = ", ".join(d.name for d in duckers)
            self.add_log(f"🐔 Eğilenler (bu tur ganimetten çekildi): {names}.", "info")
        else:
            self.add_log("🔥 Kimse eğilmedi! Herkes ayakta!", "highlight")

        # Check Smart (Zeki) power: if Smart's target ducked and Smart has another card type in hand
        smart = self.find_alive_power_holder("smart")
        if smart and smart.target_id and smart.chosen_bullet:
            smart_target = self.get_player(smart.target_id)
            opposite = "CLICK" if smart.chosen_bullet == "BANG" else "BANG"
            if smart_target and not smart_target.standing and opposite in smart.hand:
                self.phase = "SMART_SWAP"
                self.phase_started_at = time.time()
                self.add_log(f"🧠 {smart.name} (Zeki) hedefi eğildiği için mermi değişimi düşünüyor...", "power")
                return

        self._resolve_shootout()

    def smart_swap(self, player_id: str, swap: bool) -> None:
        if self.phase != "SMART_SWAP":
            raise ValueError("Şu an Zeki aşamasında değiliz.")
        smart = self.find_alive_power_holder("smart")
        if not smart or smart.id != player_id:
            raise ValueError("Bu hamleyi sadece Zeki yapabilir.")

        if swap and smart.chosen_bullet:
            opposite = "CLICK" if smart.chosen_bullet == "BANG" else "BANG"
            if opposite in smart.hand:
                smart.hand.remove(opposite)
                smart.hand.append(smart.chosen_bullet)
                smart.chosen_bullet = opposite
                self.add_log(f"🧠 {smart.name} (Zeki) mermisini kurtardı ve elinden başka kart attı!", "power")
                self.add_private_notice(
                    smart.id,
                    f"Zeki: Oynadığın kartı eline geri aldın, yerine {opposite} atılacak.",
                )
        else:
            self.add_log(f"🧠 {smart.name} (Zeki) kartını değiştirmedi.", "power")

        self._resolve_shootout()
        self.touch()

    # ------------------------------------------------------------------
    # Phase 6: BANG! BANG! BANG! (Shootout Resolution)
    # ------------------------------------------------------------------

    def _discard_bullet(self, player: Player, card: str) -> None:
        if card == "BANG":
            player.discard_bangs += 1
        else:
            player.discard_clicks += 1

    def _resolve_shootout(self) -> None:
        events: list[dict[str, Any]] = []
        incoming_hits: dict[str, list[Player]] = {}

        for p in self.alive_players():
            card = p.chosen_bullet
            if not card:
                continue
            target = self.get_player(p.target_id)

            # Case 1: Shooter ducked -> discard bullet face-down
            if not p.standing:
                self._discard_bullet(p, card)
                events.append({
                    "shooter_id": p.id,
                    "shooter_name": p.name,
                    "target_id": p.target_id,
                    "target_name": target.name if target else "",
                    "outcome": "DUCKED",
                    "revealed_card": None,  # Secret!
                    "text": f"{p.name} eğildi ve mermisini kapalı attı.",
                })
                continue

            # Case 2: Shooter stayed standing, but target ducked
            if target and not target.standing:
                # Special Power: The Professional (Profesyonel)
                if self.use_powers and p.power == "professional" and card == "BANG":
                    self._discard_bullet(p, card)
                    stolen_label = None
                    if target.loot:
                        stolen_card = target.loot.pop(random.randrange(len(target.loot)))
                        p.loot.append(stolen_card)
                        stolen_label = stolen_card["label"]
                        self.add_log(
                            f"🕶️ {p.name} (Profesyonel) BANG! açtı ve eğilen {target.name} oyuncusundan 1 ganimet çaldı!",
                            "power",
                        )
                        self.add_private_notice(p.id, f"Profesyonel: {target.name} kasasından {stolen_label} çaldın!")
                        self.add_private_notice(target.id, f"Profesyonel ({p.name}) senden {stolen_label} çaldı!")
                    else:
                        self.add_log(
                            f"🕶️ {p.name} (Profesyonel) BANG! açtı ama {target.name} kasasında çalınacak ganimet yoktu!",
                            "power",
                        )
                    events.append({
                        "shooter_id": p.id,
                        "shooter_name": p.name,
                        "target_id": target.id,
                        "target_name": target.name,
                        "outcome": "PROFESSIONAL_STEAL",
                        "revealed_card": "BANG",
                        "text": f"🕶️ {p.name} BANG! gösterdi ve eğilen {target.name} oyuncusundan ganimet çaldı!",
                    })
                else:
                    # Gangster code: never shoot someone who ducked -> discard face-down
                    self._discard_bullet(p, card)
                    events.append({
                        "shooter_id": p.id,
                        "shooter_name": p.name,
                        "target_id": target.id,
                        "target_name": target.name,
                        "outcome": "TARGET_DUCKED",
                        "revealed_card": None,  # Secret!
                        "text": f"{p.name} ateş etmedi ({target.name} eğildi) — mermi kapalı atıldı.",
                    })
                continue

            # Case 3: Standing shooter aiming at Standing target -> REVEAL!
            self._discard_bullet(p, card)
            if card == "BANG" and target:
                incoming_hits.setdefault(target.id, []).append(p)
                events.append({
                    "shooter_id": p.id,
                    "shooter_name": p.name,
                    "target_id": target.id,
                    "target_name": target.name,
                    "outcome": "BANG",
                    "revealed_card": "BANG",
                    "text": f"💥 BANG! {p.name}, {target.name} oyuncusunu vurdu!",
                })
            elif target:
                events.append({
                    "shooter_id": p.id,
                    "shooter_name": p.name,
                    "target_id": target.id,
                    "target_name": target.name,
                    "outcome": "CLICK",
                    "revealed_card": "CLICK",
                    "text": f"🔫 CLICK... {p.name} boş sıktı! {target.name} kurtuldu.",
                })

        # Apply all hits simultaneously
        newly_eliminated: list[Player] = []
        for target_id, shooters in incoming_hits.items():
            target = self.get_player(target_id)
            if not target or not target.alive:
                continue
            hit_count = len(shooters)

            # Special Power: The Lucky Man (Şanslı Pati)
            if self.use_powers and target.power == "lucky_man" and hit_count >= 2:
                self.add_log(
                    f"🍀 İNANILMAZ! {target.name} (Şanslı Pati) {hit_count} BANG! yedi ama mucizevi şekilde 0 yara aldı ve ayakta kaldı!",
                    "power",
                )
                events.append({
                    "shooter_id": None,
                    "target_id": target.id,
                    "target_name": target.name,
                    "outcome": "LUCKY_DODGE",
                    "revealed_card": None,
                    "text": f"🍀 {target.name} (Şanslı Pati) {hit_count} kurşunun arasından sıyrıldı!",
                })
                continue

            target.wounds += hit_count
            if target.wounds >= 1:
                target.healed_eye_bandage = False
            if target.wounds >= 2:
                target.healed_arm_bandage = False
            target.standing = False
            target.shot_this_round = True

            if target.wounds >= target.max_wounds:
                target.alive = False
                newly_eliminated.append(target)
                self.add_log(
                    f"💀 {target.name} {target.wounds}/{target.max_wounds} yaraya ulaştı ve OYUN DIŞI KALDI!",
                    "danger",
                )
            else:
                self.add_log(
                    f"💥 {target.name} {hit_count} yara aldı ({target.wounds}/{target.max_wounds}) ve bu tur ganimetten düştü!",
                    "danger",
                )
                # Special Power: The Doctor (Veteriner) heals 1 wound when laying down from a shot (if not eliminated)
                if self.use_powers and target.power == "doctor" and target.wounds > 0:
                    old_w = target.wounds
                    target.wounds -= 1
                    if old_w >= 2 and target.wounds < 2:
                        target.healed_arm_bandage = True
                    if old_w >= 1 and target.wounds < 1:
                        target.healed_eye_bandage = True
                    self.add_log(
                        f"🩺 {target.name} (Veteriner) yaralanıp yattığı anda 1 yarasını tedavi etti ({target.wounds}/{target.max_wounds})!",
                        "power",
                    )

        # Special Power: The Vulture (Akbaba) steals 2 random loot cards from each newly eliminated player
        if newly_eliminated:
            vulture = self.find_alive_power_holder("vulture")
            if vulture:
                for victim in newly_eliminated:
                    if victim.id == vulture.id:
                        continue
                    stolen = []
                    for _ in range(min(2, len(victim.loot))):
                        card = victim.loot.pop(random.randrange(len(victim.loot)))
                        vulture.loot.append(card)
                        stolen.append(card["label"])
                    if stolen:
                        self.add_log(
                            f"🦅 {vulture.name} (Akbaba), elenen {victim.name} oyuncusunun kasasından {len(stolen)} ganimet kaptı!",
                            "power",
                        )
                        self.add_private_notice(
                            vulture.id,
                            f"Akbaba: {victim.name} kasasından şunları kaptın: {', '.join(stolen)}.",
                        )

        self.shootout_events = events
        self.phase = "SHOOTOUT_REVEAL"
        self.phase_started_at = time.time()
        for p in self.players:
            p.ready_to_continue = p.is_bot or not p.alive

    def confirm_shootout(self, player_id: str | None = None, force: bool = False) -> None:
        if self.phase != "SHOOTOUT_REVEAL":
            return
        if player_id:
            p = self.get_player(player_id)
            if p:
                p.ready_to_continue = True

        humans = [p for p in self.players if not p.is_bot and p.connected]
        if force or all(p.ready_to_continue for p in humans):
            self._start_loot_share()
        self.touch()

    # ------------------------------------------------------------------
    # Phase 7: LOOT_SHARE (+ Cute, Greedy, Dictator, Junk Dealer, Good Friend)
    # ------------------------------------------------------------------

    def _start_loot_share(self) -> None:
        # Check early elimination game over? Wait: in 2nd Ed, even if only 1 player survives a shootout,
        # they STILL collect the loot from this round (or game immediately ends since they're the sole winner!).
        alive = self.alive_players()
        if len(alive) <= 1:
            self._finish_game()
            return

        eligible = [p for p in self.players if p.alive and p.standing]
        if not eligible:
            self.add_log("💨 Kimse ayakta kalmadı! Bu turun tüm ganimeti çöpe gitti.", "highlight")
            self._end_round()
            return

        # Special Power: The Cute (Tatlı Pati) takes a $5,000 bill before sharing begins
        cute = self.find_alive_power_holder("cute")
        if cute and cute in eligible:
            bill_5k = next(
                (c for c in self.center_loot if c["type"] == "bill" and c["value"] == 5_000),
                None,
            )
            if bill_5k:
                self.center_loot.remove(bill_5k)
                cute.loot.append(bill_5k)
                self.add_log(
                    f"🐾 {cute.name} (Tatlı Pati) paylaşım başlamadan bir $5.000 banknotu kaptı!",
                    "power",
                )

        if not self.center_loot:
            self._end_round()
            return

        # Build clockwise order starting from current Godfather
        gf_idx = 0
        for i, p in enumerate(self.players):
            if p.id == self.godfather_id:
                gf_idx = i
                break

        ordered_ids: list[str] = []
        n = len(self.players)
        for offset in range(n):
            pl = self.players[(gf_idx + offset) % n]
            if pl.alive and pl.standing:
                ordered_ids.append(pl.id)

        self.loot_turn_order = ordered_ids
        self.loot_turn_index = 0
        self.phase = "LOOT_SHARE"
        self.phase_started_at = time.time()
        self.add_log("💰 Ganimet paylaşımı başladı! Sırayla masadan payınızı seçin.", "highlight")
        self._prepare_next_loot_turn()

    def current_loot_picker_id(self) -> str | None:
        if self.phase not in ("LOOT_SHARE", "DICTATOR_BAN") or not self.loot_turn_order:
            return None
        return self.loot_turn_order[self.loot_turn_index % len(self.loot_turn_order)]

    def available_loot_categories(self) -> list[str]:
        cats = list(dict.fromkeys(c["type"] for c in self.center_loot))
        if self.godfather_token_available:
            cats.append("godfather")
        return cats

    def _prepare_next_loot_turn(self) -> None:
        self.dictator_banned_category = None
        self.dictator_pending_for = None

        if not self.center_loot:
            self._end_round()
            return

        # Filter out players who finished via Greedy
        active_order = [
            pid for pid in self.loot_turn_order
            if (pl := self.get_player(pid)) and pl.alive and pl.standing and not pl.greedy_done
        ]
        if not active_order:
            self.add_log("Kalan ganimeti alacak kimse kalmadı.", "info")
            self._end_round()
            return

        # Advance index until pointing to an active player
        while True:
            cid = self.loot_turn_order[self.loot_turn_index % len(self.loot_turn_order)]
            pl = self.get_player(cid)
            if pl and pl.alive and pl.standing and not pl.greedy_done:
                break
            self.loot_turn_index = (self.loot_turn_index + 1) % len(self.loot_turn_order)

        picker_id = self.loot_turn_order[self.loot_turn_index % len(self.loot_turn_order)]

        # Check Dictator (Diktatör) interrupt
        dictator = self.find_alive_power_holder("dictator")
        cats = self.available_loot_categories()
        if (
            dictator
            and dictator.standing
            and not self.dictator_used_this_round
            and dictator.id != picker_id
            and len(cats) >= 2
        ):
            self.phase = "DICTATOR_BAN"
            self.dictator_pending_for = picker_id
            self.phase_started_at = time.time()
            return

        self.phase = "LOOT_SHARE"
        self.phase_started_at = time.time()

    def dictator_ban(self, player_id: str, category: str | None = None, skip: bool = False) -> None:
        if self.phase != "DICTATOR_BAN":
            raise ValueError("Şu an Diktatör aşamasında değiliz.")
        dictator = self.find_alive_power_holder("dictator")
        if not dictator or dictator.id != player_id:
            raise ValueError("Bu kararı sadece Diktatör verebilir.")

        target = self.get_player(self.dictator_pending_for)
        if skip or not category:
            self.dictator_banned_category = None
        else:
            cats = self.available_loot_categories()
            if category not in cats:
                raise ValueError("Masada bu ganimet türü yok.")
            if len(cats) < 2:
                raise ValueError("En az bir alternatif ganimet türü kalmalı.")
            self.dictator_banned_category = category
            self.dictator_used_this_round = True
            cat_name = LOOT_CATEGORIES.get(category, category)
            self.add_log(
                f"👑 {dictator.name} (Diktatör), {target.name if target else ''} için '{cat_name}' seçimini YASAKLADI!",
                "power",
            )

        self.phase = "LOOT_SHARE"
        self.phase_started_at = time.time()
        self.touch()

    def pick_loot(
        self,
        player_id: str,
        loot_ids: list[str] | None = None,
        take_godfather: bool = False,
        use_junk_dealer: bool = False,
    ) -> None:
        if self.phase != "LOOT_SHARE":
            raise ValueError("Şu an ganimet seçme aşamasında değiliz.")
        picker_id = self.current_loot_picker_id()
        if player_id != picker_id:
            raise ValueError("Şu an sıra sende değil.")
        p = self.get_player(player_id)
        if not p:
            raise ValueError("Oyuncu bulunamadı.")

        banned = self.dictator_banned_category

        if take_godfather:
            if not self.godfather_token_available:
                raise ValueError("Başkedi Mührü bu tur çoktan alındı.")
            if banned == "godfather":
                raise ValueError("Diktatör bu tur Başkedi Mührü almanı yasakladı!")
            self.godfather_token_available = False
            self.new_godfather_id = p.id
            p.loot_picks_this_round += 1
            self.add_log(f"👑 {p.name} Yeni Başkedi Mührünü aldı! (Gelecek turun Başkedisi)", "highlight")
            self.loot_turn_index = (self.loot_turn_index + 1) % len(self.loot_turn_order)
            self._prepare_next_loot_turn()
            self.touch()
            return

        if not loot_ids:
            raise ValueError("Bir ganimet kartı seçmelisin.")

        # Greedy (Açgözlü) check for 2-card pick
        is_greedy_double = len(loot_ids) == 2
        if is_greedy_double:
            if not (self.use_powers and p.power == "greedy" and p.loot_picks_this_round == 0):
                raise ValueError("Tek seferde 2 kart sadece Açgözlü gücünün ilk sırasında alınabilir.")
            if loot_ids[0] == loot_ids[1]:
                raise ValueError("İki farklı kart seçmelisin.")
        elif len(loot_ids) != 1:
            raise ValueError("1 kart seçmelisin.")

        selected_cards: list[dict[str, Any]] = []
        for lid in loot_ids:
            card = next((c for c in self.center_loot if c["id"] == lid), None)
            if not card:
                raise ValueError("Seçilen ganimet masada bulunamadı.")
            if banned and card["type"] == banned:
                raise ValueError(f"Diktatör bu tur {LOOT_CATEGORIES.get(banned, banned)} almanı yasakladı!")
            selected_cards.append(card)

        # Junk Dealer (Hurdacı) swap with a random card from remaining closed future piles
        future_piles = [i for i in range(self.round_num, len(self.loot_piles)) if self.loot_piles[i]]
        if use_junk_dealer:
            if not (self.use_powers and p.power == "junk_dealer" and not self.junk_dealer_used_this_round):
                raise ValueError("Hurdacı gücünü şu an kullanamazsın.")
            if not future_piles:
                raise ValueError("Takas edilecek kapalı gelecek tur destesi kalmadı.")

        for idx, card in enumerate(selected_cards):
            self.center_loot.remove(card)
            actual_card = card

            if use_junk_dealer and idx == 0 and future_piles:
                pile_idx = random.choice(future_piles)
                pile = self.loot_piles[pile_idx]
                swap_idx = random.randrange(len(pile))
                drawn = pile[swap_idx]
                pile[swap_idx] = card  # Put original card into the closed pile
                actual_card = drawn
                self.junk_dealer_used_this_round = True
                self.add_log(
                    f"📦 {p.name} (Hurdacı), {card['label']} yerine kapalı desteden rastgele bir ganimet çekti!",
                    "power",
                )
                self.add_private_notice(p.id, f"Hurdacı: Kapalı desteden {actual_card['label']} çıktı!")

            self._apply_picked_loot(p, actual_card)

        p.loot_picks_this_round += 1
        if is_greedy_double:
            p.greedy_done = True
            self.add_log(
                f"💰 {p.name} (Açgözlü) tek seferde 2 kart kaptı ve bu turun kalan paylarından çekildi!",
                "power",
            )

        self.loot_turn_index = (self.loot_turn_index + 1) % len(self.loot_turn_order)
        self._prepare_next_loot_turn()
        self.touch()

    def _apply_picked_loot(self, player: Player, card: dict[str, Any]) -> None:
        ctype = card["type"]
        if ctype == "medkit":
            healed = player.wounds
            player.wounds = 0
            if healed >= 1:
                player.healed_eye_bandage = True
            if healed >= 2:
                player.healed_arm_bandage = True
            player.loot.append(card)
            if healed > 0:
                self.add_log(f"🩹 {player.name} İlk Yardım aldı, yara bandıyla yaralarını ({healed}) tamamen iyileştirdi!", "highlight")
            else:
                self.add_log(f"🩹 {player.name} İlk Yardım aldı (zaten yarası yoktu).", "info")
        elif ctype == "clip":
            player.loot.append(card)
            reloaded = self._reload_bang(player)
            if reloaded:
                self.add_log(f"🔋 {player.name} Şarjör aldı ve atılanlardan 1 BANG! kartını eline geri yükledi!", "highlight")
                self.add_private_notice(player.id, "Şarjör: Atılanlardan 1 BANG! eline eklendi (1 CLICK atıldı).")
                # Special Power: The Good Friend (İyi Dost)
                good_friend = self.find_alive_power_holder("good_friend")
                if good_friend and good_friend.id != player.id:
                    if self._reload_bang(good_friend):
                        self.add_log(
                            f"🤝 {good_friend.name} (İyi Dost) sayesinde o da atılanlardan 1 BANG! geri aldı!",
                            "power",
                        )
                        self.add_private_notice(
                            good_friend.id,
                            "İyi Dost: Başkası Şarjör kullandığı için sen de 1 BANG! geri aldın!",
                        )
            else:
                self.add_log(f"🔋 {player.name} Şarjör aldı (geri alınacak BANG! veya değiştirilecek CLICK yoktu).", "info")
        else:
            player.loot.append(card)
            self.add_log(f"💎 {player.name}, {card['label']} aldı.", "info")

    def _reload_bang(self, player: Player) -> bool:
        """Take 1 BANG from discard pile back to hand, discarding 1 CLICK from hand to balance hand size."""
        if player.discard_bangs <= 0:
            return False
        if "CLICK" in player.hand:
            player.hand.remove("CLICK")
            player.hand.append("BANG")
            player.discard_bangs -= 1
            player.discard_clicks += 1
            return True
        return False

    # ------------------------------------------------------------------
    # Phase 8: Round End & Final Scoring
    # ------------------------------------------------------------------

    def _end_round(self) -> None:
        if self.new_godfather_id:
            ngf = self.get_player(self.new_godfather_id)
            if ngf and ngf.alive:
                self.godfather_id = ngf.id

        alive = self.alive_players()
        if self.round_num >= MAX_ROUNDS or len(alive) <= 1:
            self._finish_game()
            return

        self.round_num += 1
        self._start_round()

    def _finish_game(self) -> None:
        self.phase = "GAME_OVER"
        self.phase_started_at = time.time()

        alive = self.alive_players()
        # Determine Diamond Majority Bonus (only among surviving players! Tie = no one gets it per 2nd Ed rulebook)
        diamond_winner_id: str | None = None
        if alive:
            counts = [(p.id, p.count_diamonds()) for p in alive]
            max_d = max(c for _, c in counts)
            if max_d > 0:
                leaders = [pid for pid, c in counts if c == max_d]
                if len(leaders) == 1:
                    diamond_winner_id = leaders[0]

        rankings: list[dict[str, Any]] = []
        for p in self.players:
            has_bonus = p.alive and p.id == diamond_winner_id
            bd = p.score_breakdown(has_diamond_bonus=has_bonus)
            rankings.append({
                "player_id": p.id,
                "name": p.name,
                "avatar_id": p.avatar_id,
                "alive": p.alive,
                "wounds": p.wounds,
                "max_wounds": p.max_wounds,
                "healed_eye_bandage": p.healed_eye_bandage,
                "healed_arm_bandage": p.healed_arm_bandage,
                "power": p.power,
                "breakdown": bd,
                "total": bd["total"] if p.alive else 0,
                "raw_total": bd["total"],
            })

        # Sort: alive first, then highest total, then fewest wounds (2nd Ed tiebreaker!)
        rankings.sort(key=lambda r: (not r["alive"], -r["total"], r["wounds"]))
        self.final_rankings = rankings

        if rankings and rankings[0]["alive"]:
            winner = rankings[0]
            self.prev_winner_id = winner["player_id"]
            self.add_log(
                f"🏆 OYUN BİTTİ! Kazanan: {winner['name']} (${winner['total']:,})!".replace(",", "."),
                "highlight",
            )
        else:
            self.add_log("💀 OYUN BİTTİ! Hayatta kalan kimse olmadı — ganimet polise kaldı!", "danger")

    # ------------------------------------------------------------------
    # Serialization (Strictly hides private info per player)
    # ------------------------------------------------------------------

    def get_state_for_player(self, viewer_id: str | None) -> dict[str, Any]:
        reveal_aims = self.phase in (
            "KID_AIM",
            "CUNNING_SWAP",
            "GODFATHER_PRIVILEGE",
            "COURAGE",
            "SMART_SWAP",
            "SHOOTOUT_REVEAL",
        )
        reveal_courage = self.phase in ("SMART_SWAP", "SHOOTOUT_REVEAL", "LOOT_SHARE", "DICTATOR_BAN")
        reveal_all_loot = self.phase == "GAME_OVER"

        players_view = []
        for p in self.players:
            is_self = p.id == viewer_id
            show_aim = reveal_aims or (self.phase == "HOLD_UP" and is_self)
            show_courage = reveal_courage or (self.phase == "COURAGE" and is_self)

            p_dict: dict[str, Any] = {
                "id": p.id,
                "name": p.name,
                "avatar_id": p.avatar_id,
                "cosmetics": p.cosmetics,
                "is_bot": p.is_bot,
                "is_host": p.id == self.host_id,
                "is_godfather": p.id == self.godfather_id,
                "connected": p.connected,
                "alive": p.alive,
                "wounds": p.wounds,
                "max_wounds": p.max_wounds,
                "healed_eye_bandage": p.healed_eye_bandage,
                "healed_arm_bandage": p.healed_arm_bandage,
                "power": SPECIAL_POWERS[p.power] if (p.power and self.use_powers) else None,
                "hand_count": len(p.hand),
                "has_chosen_bullet": p.chosen_bullet is not None,
                "picked_slot": (
                    ("left" if ((p.chosen_bullet == "BANG") == p.bang_on_left) else "right")
                    if p.chosen_bullet is not None
                    else None
                ),
                "has_aimed": p.target_id is not None,
                "has_chosen_courage": p.courage_choice is not None,
                "target_id": p.target_id if show_aim else None,
                "courage_choice": p.courage_choice if show_courage else None,
                "standing": p.standing,
                "shot_this_round": p.shot_this_round,
                "greedy_done": p.greedy_done,
                "loot_picks_this_round": p.loot_picks_this_round,
                "ready_to_continue": p.ready_to_continue,
                "loot_summary": {
                    "total_cards": len(p.loot),
                    "bills_count": p.count_bills(),
                    "diamonds_count": p.count_diamonds(),
                    "paintings_count": p.count_paintings(),
                },
                "loot_pile": [
                    {
                        "id": c["id"],
                        "type": c["type"],
                        "value": c.get("value", 0) if (is_self or reveal_all_loot or c["type"] != "bill") else 0,
                        "label": c.get("label", "") if (is_self or reveal_all_loot) else (
                            "Nakit" if c["type"] == "bill" else c.get("label", "")
                        ),
                    }
                    for c in p.loot
                ],
                "last_emote": p.last_emote,
                "is_king": p.id == self.prev_winner_id,
                "inspect_state": (
                    p.inspect_state
                    if (p.inspect_state and time.time() - float(p.inspect_state.get("ts", 0)) < 25.0)
                    else None
                ),
            }

            if is_self:
                p_dict["hand"] = {
                    "BANG": p.hand.count("BANG"),
                    "CLICK": p.hand.count("CLICK"),
                }
                p_dict["bang_on_left"] = p.bang_on_left
                p_dict["chosen_bullet"] = p.chosen_bullet
                p_dict["discard_bangs"] = p.discard_bangs
                p_dict["discard_clicks"] = p.discard_clicks
                p_dict["loot"] = p.loot
                p_dict["own_score"] = p.score_breakdown(has_diamond_bonus=False)
            elif reveal_all_loot:
                p_dict["loot"] = p.loot

            players_view.append(p_dict)

        future_piles_count = sum(1 for i in range(self.round_num, len(self.loot_piles)) if self.loot_piles[i])

        return {
            "version": self.version,
            "code": self.code,
            "host_id": self.host_id,
            "viewer_id": viewer_id,
            "use_powers": self.use_powers,
            "phase": self.phase,
            "round_num": self.round_num,
            "max_rounds": MAX_ROUNDS,
            "godfather_id": self.godfather_id,
            "prev_winner_id": self.prev_winner_id,
            "godfather_token_available": self.godfather_token_available,
            "new_godfather_id": self.new_godfather_id,
            "godfather_redirect": self.godfather_redirect,
            "center_loot": self.center_loot,
            "future_piles_count": future_piles_count,
            "shootout_events": self.shootout_events if self.phase == "SHOOTOUT_REVEAL" else [],
            "loot_turn_order": self.loot_turn_order,
            "current_loot_picker_id": self.current_loot_picker_id(),
            "dictator_banned_category": self.dictator_banned_category,
            "dictator_pending_for": self.dictator_pending_for,
            "available_loot_categories": self.available_loot_categories(),
            "junk_dealer_used_this_round": self.junk_dealer_used_this_round,
            "players": players_view,
            "log": self.log[-35:],
            "private_notices": self.private_notices.get(viewer_id or "", []),
            "final_rankings": self.final_rankings,
            "avatars": CAT_AVATARS,
            "all_powers": list(SPECIAL_POWERS.values()),
        }
