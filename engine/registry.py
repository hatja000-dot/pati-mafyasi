"""
Aso'nun Boardgamesi — Central Multi-Game Registry.
Adding a future game only requires adding an entry here and plugging its engine into HubRoom.
"""

from __future__ import annotations

from typing import Any

from .constants import CAT_AVATARS, MAX_PLAYERS as PM_MAX, MIN_PLAYERS as PM_MIN
from .havpoly.constants import DOG_AVATARS, MAX_PLAYERS as HP_MAX, MIN_PLAYERS as HP_MIN

PLATFORM_NAME = "Aso'nun Boardgamesi"
DEFAULT_GAME_MODE = "pati_mafyasi"

GAMES_CATALOG: dict[str, dict[str, Any]] = {
    "pati_mafyasi": {
        "id": "pati_mafyasi",
        "name": "Pati Mafyası",
        "subtitle": "Ca$h 'n Guns 2. Edisyon • Kedi Mafyası Soygunu",
        "description": "8 tur, 64 ganimet kartı, 3 dolu mermi, 5 blöf. Silahını doğrult, cesaretini test et, masadan en zengin kedi olarak kalk!",
        "badge": "🐱 KEDİ MAFYASI",
        "icon": "🔫",
        "theme": "cats",
        "min_players": PM_MIN,
        "max_players": PM_MAX,
        "avatars": CAT_AVATARS,
        "default_settings": {
            "use_powers": True,
        },
    },
    "havpoly": {
        "id": "havpoly",
        "name": "HavPoly",
        "subtitle": "Köpek Temalı Monopoly • Emlak & Kemik Ticareti",
        "description": "40 karelik köpek mahallesinde zar at, sokakları ve tasma hatlarını satın al, kulübe ve villa dik, rakiplerini iflas ettir!",
        "badge": "🐶 KÖPEK MONOPOLY",
        "icon": "🦴",
        "theme": "dogs",
        "min_players": HP_MIN,
        "max_players": HP_MAX,
        "avatars": DOG_AVATARS,
        "default_settings": {
            "starting_cash": 1500,
            "fast_mode": False,
            "auctions_enabled": True,
        },
    },
}


def get_game_meta(game_mode: str) -> dict[str, Any]:
    if game_mode not in GAMES_CATALOG:
        raise ValueError(f"Bilinmeyen oyun modu: {game_mode}")
    return GAMES_CATALOG[game_mode]


def list_games_public() -> list[dict[str, Any]]:
    return [
        {
            "id": g["id"],
            "name": g["name"],
            "subtitle": g["subtitle"],
            "description": g["description"],
            "badge": g["badge"],
            "icon": g["icon"],
            "theme": g["theme"],
            "min_players": g["min_players"],
            "max_players": g["max_players"],
            "avatars": g["avatars"],
            "default_settings": g["default_settings"],
        }
        for g in GAMES_CATALOG.values()
    ]
