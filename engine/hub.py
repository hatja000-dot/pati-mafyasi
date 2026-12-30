"""
Aso'nun Boardgamesi — Unified Multi-Game Lobby & Room Orchestrator (HubRoom).
Manages shared rooms, players, bots, avatars, and game mode switching across
Pati Mafyası, HavPoly (Köpek Monopoly), and any future board games.
"""

from __future__ import annotations

import random
import time
import uuid
from dataclasses import dataclass
from typing import Any

from .bots import perform_one_bot_action
from .constants import SPECIAL_POWERS
from .game import GameRoom, Player as PMPlayer
from .havpoly.bots import perform_one_havpoly_bot_action
from .havpoly.game import HavPolyGame
from .registry import (
    DEFAULT_GAME_MODE,
    GAMES_CATALOG,
    PLATFORM_NAME,
    get_game_meta,
    list_games_public,
)


@dataclass
class LobbyPlayer:
    id: str
    name: str
    avatar_id: str
    is_bot: bool = False
    bot_personality: str = "balanced"
    connected: bool = True
    cosmetics: dict[str, Any] | None = None


class HubRoom:
    def __init__(
        self,
        room_code: str,
        host_name: str,
        host_avatar: str | None = None,
        game_mode: str = DEFAULT_GAME_MODE,
        host_cosmetics: dict[str, Any] | None = None,
    ) -> None:
        if game_mode not in GAMES_CATALOG:
            game_mode = DEFAULT_GAME_MODE

        self.code = room_code
        self.created_at = time.time()
        self.updated_at = time.time()
        self.version = 1

        self.game_mode: str = game_mode
        self.players: list[LobbyPlayer] = []
        self.host_id: str = ""
        self.log: list[dict[str, Any]] = []

        # Per-mode persisted settings
        self.settings: dict[str, dict[str, Any]] = {
            gid: dict(meta["default_settings"])
            for gid, meta in GAMES_CATALOG.items()
        }

        # Active game engine instance (None while in LOBBY)
        self.active_game: GameRoom | HavPolyGame | None = None
        self.last_winner_id: str | None = None
        self._last_bot_tick: float = 0.0

        # Create host
        host = self.add_player(host_name, host_avatar, cosmetics=host_cosmetics)
        self.host_id = host.id

    @property
    def phase(self) -> str:
        if self.active_game is None:
            return "LOBBY"
        return self.active_game.phase

    def touch(self) -> None:
        self.version += 1
        self.updated_at = time.time()

    def get_player(self, player_id: str | None) -> LobbyPlayer | None:
        if not player_id:
            return None
        for p in self.players:
            if p.id == player_id:
                return p
        return None

    def set_player_connected(self, player_id: str, connected: bool) -> None:
        lp = self.get_player(player_id)
        if lp and not lp.is_bot:
            lp.connected = connected
        if self.active_game is not None:
            gp = self.active_game.get_player(player_id)
            if gp and not gp.is_bot:
                gp.connected = connected

    def add_log(self, text: str, kind: str = "info") -> None:
        self.log.append({
            "id": len(self.log) + 1,
            "round": 0,
            "kind": kind,
            "text": text,
        })
        if len(self.log) > 60:
            self.log = self.log[-60:]

    def _current_avatars(self) -> list[dict[str, str]]:
        return get_game_meta(self.game_mode)["avatars"]

    def _next_available_avatar(self, preferred: str | None = None) -> str:
        avatars = self._current_avatars()
        valid_ids = [a["id"] for a in avatars]
        used = {p.avatar_id for p in self.players}
        if preferred and preferred in valid_ids and preferred not in used:
            return preferred
        for aid in valid_ids:
            if aid not in used:
                return aid
        return valid_ids[len(self.players) % len(valid_ids)]

    # ------------------------------------------------------------------
    # Lobby Management
    # ------------------------------------------------------------------

    def add_player(
        self,
        name: str,
        avatar_id: str | None = None,
        is_bot: bool = False,
        cosmetics: dict[str, Any] | None = None,
    ) -> LobbyPlayer:
        if self.active_game is not None:
            raise ValueError("Oyun çoktan başladı, yeni oyuncu katılamaz.")
        meta = get_game_meta(self.game_mode)
        if len(self.players) >= meta["max_players"]:
            raise ValueError(f"Oda dolu ({meta['name']} için en fazla {meta['max_players']} oyuncu).")

        clean_name = (name or "").strip()[:18]
        if not clean_name:
            raise ValueError("Oyuncu adı boş olamaz.")

        existing_names = {p.name.lower() for p in self.players}
        final_name = clean_name
        suffix = 2
        while final_name.lower() in existing_names:
            final_name = f"{clean_name[:15]} {suffix}"
            suffix += 1

        chosen_avatar = self._next_available_avatar(avatar_id)
        personalities = ["aggressive", "cunning", "cautious", "chaotic", "greedy"]
        player = LobbyPlayer(
            id=uuid.uuid4().hex[:10],
            name=final_name,
            avatar_id=chosen_avatar,
            is_bot=is_bot,
            bot_personality=random.choice(personalities) if is_bot else "human",
            cosmetics=cosmetics if isinstance(cosmetics, dict) else None,
        )
        self.players.append(player)
        self.add_log(f"{player.name} lobiye katıldı." + (" (Bot)" if is_bot else ""), "system")
        self.touch()
        return player

    def add_bot(self, requester_id: str) -> LobbyPlayer:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu bot ekleyebilir.")
        avatars = self._current_avatars()
        used = {p.avatar_id for p in self.players}
        unused = [a for a in avatars if a["id"] not in used]
        avatar = unused[0] if unused else avatars[len(self.players) % len(avatars)]
        bot_name = f"Bot {avatar['name']}"
        bot_presets = {
            "don_tekir":      {"fur": "tabby",   "hat": "fedora",  "outfit": "coat",    "weapon": "pistol-crimson",  "acc": ["pipe", "watch"]},
            "madam_siyam":    {"fur": "siamese", "hat": "beret",   "outfit": "scarf",   "weapon": "pistol-gold",     "acc": ["chain", "earring"]},
            "kara_pence":     {"fur": "tuxedo",  "hat": "fedora",  "outfit": "leather", "weapon": "pistol-silenced", "acc": ["sunglasses", "pipe", "watch"]},
            "pamuk_pasa":     {"fur": "van",     "hat": "tophat",  "outfit": "tie",     "weapon": "pistol-chrome",   "acc": ["monocle", "chain"]},
            "biyikli_sarman": {"fur": "tabby",   "hat": "cowboy",  "outfit": "varsity", "weapon": "pistol-classic",  "acc": ["pipe", "backpack"]},
            "duman_reis":     {"fur": "british", "hat": "captain", "outfit": "coat",    "weapon": "pistol-silenced", "acc": ["roundglasses", "watch"]},
            "cizgili_boncuk": {"fur": "tabby",   "hat": "beanie",  "outfit": "scarf",   "weapon": "pistol-laser",    "acc": ["sunglasses", "backpack"]},
            "gece_golgesi":   {"fur": "tuxedo",  "hat": "crown",   "outfit": "cape",    "weapon": "pistol-gold",     "acc": ["eyepatch", "chain"]},
        }
        bot_cosmetics = bot_presets.get(avatar["id"]) if self.game_mode == "pati_mafyasi" else None
        return self.add_player(bot_name, avatar["id"], is_bot=True, cosmetics=bot_cosmetics)

    def remove_player(self, requester_id: str, target_id: str) -> None:
        if self.active_game is not None:
            raise ValueError("Oyun sırasında oyuncu çıkarılamaz.")
        if requester_id != self.host_id and requester_id != target_id:
            raise ValueError("Bu oyuncuyu çıkarma yetkin yok.")
        target = self.get_player(target_id)
        if not target:
            raise ValueError("Oyuncu bulunamadı.")
        self.players = [p for p in self.players if p.id != target_id]
        self.add_log(f"{target.name} lobiden ayrıldı.", "system")
        if self.host_id == target_id and self.players:
            humans = [p for p in self.players if not p.is_bot]
            self.host_id = humans[0].id if humans else self.players[0].id
        self.touch()

    def update_player_profile(
        self,
        player_id: str,
        name: str | None = None,
        avatar_id: str | None = None,
        cosmetics: dict[str, Any] | None = None,
    ) -> None:
        if self.active_game is not None:
            raise ValueError("Oyun başladıktan sonra profil değiştirilemez.")
        p = self.get_player(player_id)
        if not p:
            raise ValueError("Oyuncu bulunamadı.")
        if avatar_id:
            valid_ids = {a["id"] for a in self._current_avatars()}
            if avatar_id not in valid_ids:
                raise ValueError("Seçilen oyun modu için geçersiz avatar.")
            if any(o.id != p.id and o.avatar_id == avatar_id for o in self.players):
                raise ValueError("Bu karakter başka bir oyuncu tarafından seçilmiş.")
            p.avatar_id = avatar_id
        if name is not None:
            clean = name.strip()[:18]
            if clean:
                p.name = clean
        if isinstance(cosmetics, dict):
            p.cosmetics = cosmetics
        self.touch()

    def set_game_mode(self, requester_id: str, new_mode: str) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu oyun modunu değiştirebilir.")
        if self.active_game is not None:
            raise ValueError("Oyun devam ederken mod değiştirilemez; önce lobiye dön.")
        if new_mode not in GAMES_CATALOG:
            raise ValueError(f"Bilinmeyen oyun modu: {new_mode}")
        if new_mode == self.game_mode:
            return

        old_avatars = self._current_avatars()
        old_idx_map = {a["id"]: idx for idx, a in enumerate(old_avatars)}
        old_bot_names = {f"Bot {a['name']}" for a in old_avatars}

        self.game_mode = new_mode
        new_avatars = self._current_avatars()

        # Remap player avatars cleanly to the new theme
        used_new: set[str] = set()
        for i, p in enumerate(self.players):
            idx = old_idx_map.get(p.avatar_id, i) % len(new_avatars)
            candidate = new_avatars[idx]
            if candidate["id"] in used_new:
                candidate = next((a for a in new_avatars if a["id"] not in used_new), new_avatars[i % len(new_avatars)])
            p.avatar_id = candidate["id"]
            used_new.add(candidate["id"])
            if p.is_bot and p.name in old_bot_names:
                p.name = f"Bot {candidate['name']}"

        meta = get_game_meta(new_mode)
        self.add_log(f"🎮 Oyun modu değiştirildi: {meta['icon']} {meta['name']} ({meta['subtitle']})", "highlight")
        self.touch()

    def update_settings(self, requester_id: str, payload: dict[str, Any]) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu ayarları değiştirebilir.")
        if self.active_game is not None:
            raise ValueError("Ayarlar sadece lobide değiştirilebilir.")

        cur = self.settings[self.game_mode]
        if self.game_mode == "pati_mafyasi":
            if "use_powers" in payload and payload["use_powers"] is not None:
                cur["use_powers"] = bool(payload["use_powers"])
        elif self.game_mode == "havpoly":
            if "starting_cash" in payload and payload["starting_cash"] is not None:
                val = int(payload["starting_cash"])
                if val in (1000, 1500, 2000, 2500):
                    cur["starting_cash"] = val
            if "fast_mode" in payload and payload["fast_mode"] is not None:
                cur["fast_mode"] = bool(payload["fast_mode"])
            if "auctions_enabled" in payload and payload["auctions_enabled"] is not None:
                cur["auctions_enabled"] = bool(payload["auctions_enabled"])
        self.touch()

    # ------------------------------------------------------------------
    # Game Lifecycle
    # ------------------------------------------------------------------

    def start_game(self, requester_id: str) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu oyunu başlatabilir.")
        if self.active_game is not None:
            raise ValueError("Oyun zaten devam ediyor.")

        meta = get_game_meta(self.game_mode)
        count = len(self.players)
        if count < meta["min_players"]:
            raise ValueError(f"{meta['name']} için en az {meta['min_players']} oyuncu gerekli (şu an {count}).")
        if count > meta["max_players"]:
            raise ValueError(
                f"{meta['name']} en fazla {meta['max_players']} oyuncu destekler (şu an {count} — fazla oyuncuları çıkar)."
            )

        if self.game_mode == "pati_mafyasi":
            first = self.players[0]
            pm = GameRoom(self.code, first.name, first.avatar_id)
            pm.players = [
                PMPlayer(
                    id=p.id,
                    name=p.name,
                    avatar_id=p.avatar_id,
                    is_bot=p.is_bot,
                    bot_personality=p.bot_personality,
                    connected=p.connected,
                    cosmetics=p.cosmetics,
                )
                for p in self.players
            ]
            pm.host_id = self.host_id
            pm.use_powers = bool(self.settings["pati_mafyasi"].get("use_powers", True))
            pm.prev_winner_id = self.last_winner_id
            pm.start_game(requester_id)
            self.active_game = pm
        elif self.game_mode == "havpoly":
            lobby_dicts = [
                {
                    "id": p.id,
                    "name": p.name,
                    "avatar_id": p.avatar_id,
                    "is_bot": p.is_bot,
                    "bot_personality": p.bot_personality,
                    "connected": p.connected,
                }
                for p in self.players
            ]
            hp = HavPolyGame(
                code=self.code,
                host_id=self.host_id,
                lobby_players=lobby_dicts,
                settings=self.settings["havpoly"],
            )
            self.active_game = hp
        else:
            raise ValueError(f"Desteklenmeyen oyun modu: {self.game_mode}")

        self._last_bot_tick = time.time()
        self.touch()

    def return_to_lobby(self, requester_id: str) -> None:
        if requester_id != self.host_id:
            raise ValueError("Sadece oda kurucusu lobiye dönebilir.")
        # Preserve previous match winner so they sit on the Royal Throne (Kral Koltuğu) in the next match!
        if isinstance(self.active_game, GameRoom):
            if self.active_game.phase == "GAME_OVER" and self.active_game.final_rankings:
                top = self.active_game.final_rankings[0]
                if top.get("alive") and top.get("player_id"):
                    self.last_winner_id = str(top["player_id"])
        elif isinstance(self.active_game, HavPolyGame):
            w_id = getattr(self.active_game, "winner_id", None)
            if w_id:
                self.last_winner_id = str(w_id)

        self.active_game = None
        if self.last_winner_id:
            w_player = self.get_player(self.last_winner_id)
            if w_player:
                self.add_log(
                    f"🏆 {w_player.name} bir sonraki oyunda Kral Koltuğu'nda oturacak!",
                    "highlight",
                )
        self.add_log("🏠 Lobiye dönüldü. Aynı oyunla devam edebilir veya yeni oyun seçebilirsiniz!", "system")
        self.touch()

    # ------------------------------------------------------------------
    # Unified Action Router
    # ------------------------------------------------------------------

    def handle_action(self, player_id: str, action: str, payload: dict[str, Any]) -> None:
        # Shared hub/lobby actions
        if action == "add_bot":
            self.add_bot(player_id)
            return
        if action == "remove_player":
            self.remove_player(player_id, str(payload.get("target_id", "")))
            return
        if action == "update_profile":
            self.update_player_profile(
                player_id,
                name=payload.get("name"),
                avatar_id=payload.get("avatar_id"),
                cosmetics=payload.get("cosmetics"),
            )
            return
        if action == "set_game_mode":
            self.set_game_mode(player_id, str(payload.get("game_mode", "")))
            return
        if action == "update_settings":
            self.update_settings(player_id, payload)
            return
        if action == "start_game":
            self.start_game(player_id)
            return
        if action == "return_to_lobby":
            self.return_to_lobby(player_id)
            return

        # Delegate in-game actions to the active engine
        if self.active_game is None:
            raise ValueError(f"Lobide geçersiz aksiyon: {action}")

        if isinstance(self.active_game, GameRoom):
            self._handle_pati_mafyasi_action(self.active_game, player_id, action, payload)
        elif isinstance(self.active_game, HavPolyGame):
            self.active_game.handle_action(player_id, action, payload)
        else:
            raise ValueError("Bilinmeyen oyun motoru.")
        self.touch()

    @staticmethod
    def _handle_pati_mafyasi_action(
        room: GameRoom,
        player_id: str,
        action: str,
        payload: dict[str, Any],
    ) -> None:
        if action == "hustler_swap":
            room.hustler_swap(
                player_id,
                target_id=payload.get("target_id"),
                give_card=payload.get("give_card"),
                skip=bool(payload.get("skip", False)),
            )
        elif action == "choose_bullet":
            room.choose_bullet(player_id, str(payload.get("card_type", "")))
        elif action == "aim_gun":
            room.aim_gun(player_id, str(payload.get("target_id", "")))
        elif action == "cunning_swap":
            room.cunning_swap(player_id, bool(payload.get("swap", False)))
        elif action == "godfather_command":
            room.godfather_command(
                player_id,
                shooter_id=payload.get("shooter_id"),
                new_target_id=payload.get("new_target_id"),
                skip=bool(payload.get("skip", False)),
            )
        elif action == "choose_courage":
            room.choose_courage(player_id, str(payload.get("choice", "")))
        elif action == "smart_swap":
            room.smart_swap(player_id, bool(payload.get("swap", False)))
        elif action == "confirm_shootout":
            room.confirm_shootout(player_id)
        elif action == "dictator_ban":
            room.dictator_ban(
                player_id,
                category=payload.get("category"),
                skip=bool(payload.get("skip", False)),
            )
        elif action == "pick_loot":
            room.pick_loot(
                player_id,
                loot_ids=payload.get("loot_ids"),
                take_godfather=bool(payload.get("take_godfather", False)),
                use_junk_dealer=bool(payload.get("use_junk_dealer", False)),
            )
        elif action == "emote":
            room.set_emote(player_id, str(payload.get("gesture", "")))
        elif action == "inspect":
            room.set_inspect(
                player_id,
                active=bool(payload.get("active", False)),
                kind=str(payload.get("kind", "")),
                sub_type=str(payload.get("sub_type", "")),
                rx=float(payload.get("rx", 0.0) or 0.0),
                ry=float(payload.get("ry", 0.0) or 0.0),
            )
        else:
            raise ValueError(f"Bilinmeyen Pati Mafyası aksiyonu: {action}")

    # ------------------------------------------------------------------
    # Bot & Timer Ticker
    # ------------------------------------------------------------------

    def tick_bots_and_timers(self, now: float) -> bool:
        """Runs scheduled timers and paced bot turns. Returns True if state changed."""
        if self.active_game is None or self.active_game.phase in ("LOBBY", "GAME_OVER"):
            return False

        if isinstance(self.active_game, GameRoom):
            room = self.active_game
            if room.phase == "SHOOTOUT_REVEAL":
                if now - room.phase_started_at >= 7.0:
                    room.confirm_shootout(force=True)
                    self.touch()
                    return True
                return False

            min_delay = 0.65 if room.phase in ("LOOT_SHARE", "DICTATOR_BAN", "GODFATHER_PRIVILEGE") else 0.45
            if now - self._last_bot_tick < min_delay:
                return False

            acted = perform_one_bot_action(room)
            if acted:
                self._last_bot_tick = now
                self.touch()
            return acted

        if isinstance(self.active_game, HavPolyGame):
            hp = self.active_game
            min_delay = 0.70 if hp.phase in ("ROLL_DICE", "BUY_OR_PASS", "AUCTION") else 0.55
            if now - self._last_bot_tick < min_delay:
                return False

            acted = perform_one_havpoly_bot_action(hp)
            if acted:
                self._last_bot_tick = now
                self.touch()
            return acted

        return False

    # ------------------------------------------------------------------
    # Serialization
    # ------------------------------------------------------------------

    def get_state_for_player(self, viewer_id: str | None) -> dict[str, Any]:
        meta = get_game_meta(self.game_mode)

        if self.active_game is not None:
            st = self.active_game.get_state_for_player(viewer_id)
            st["platform_name"] = PLATFORM_NAME
            st["game_mode"] = self.game_mode
            st["game_meta"] = {
                "id": meta["id"],
                "name": meta["name"],
                "subtitle": meta["subtitle"],
                "badge": meta["badge"],
                "icon": meta["icon"],
                "theme": meta["theme"],
                "min_players": meta["min_players"],
                "max_players": meta["max_players"],
            }
            st["games_catalog"] = list_games_public()
            st["version"] = self.version
            st["host_id"] = self.host_id
            st["prev_winner_id"] = self.last_winner_id
            return st

        # LOBBY state
        players_view = [
            {
                "id": p.id,
                "name": p.name,
                "avatar_id": p.avatar_id,
                "cosmetics": p.cosmetics,
                "is_bot": p.is_bot,
                "is_host": p.id == self.host_id,
                "is_king": p.id == self.last_winner_id,
                "connected": p.connected,
            }
            for p in self.players
        ]

        return {
            "platform_name": PLATFORM_NAME,
            "game_mode": self.game_mode,
            "prev_winner_id": self.last_winner_id,
            "game_meta": {
                "id": meta["id"],
                "name": meta["name"],
                "subtitle": meta["subtitle"],
                "description": meta["description"],
                "badge": meta["badge"],
                "icon": meta["icon"],
                "theme": meta["theme"],
                "min_players": meta["min_players"],
                "max_players": meta["max_players"],
            },
            "games_catalog": list_games_public(),
            "version": self.version,
            "code": self.code,
            "host_id": self.host_id,
            "viewer_id": viewer_id,
            "phase": "LOBBY",
            "settings": dict(self.settings[self.game_mode]),
            "use_powers": bool(self.settings["pati_mafyasi"].get("use_powers", True)),
            "players": players_view,
            "avatars": meta["avatars"],
            "all_powers": list(SPECIAL_POWERS.values()),
            "log": self.log[-30:],
        }
