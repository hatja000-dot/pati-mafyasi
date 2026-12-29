"""
Comprehensive tests for Aso'nun Boardgamesi Hub + HavPoly (Köpek Monopoly).
Verifies:
  - Game Registry & HubRoom mode selection and live lobby mode switching
  - Avatar & bot remapping across Pati Mafyası (cats) <-> HavPoly (dogs)
  - 40-tile HavPoly board, rent calculations, even building, mortgages, auctions, trades, bankruptcy
  - 30 full randomized 2-6 player HavPoly bot games completing without deadlock
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from engine.havpoly.bots import perform_one_havpoly_bot_action
from engine.havpoly.constants import BOARD_TILES, CHANCE_CARDS, CHEST_CARDS, DOG_AVATARS
from engine.havpoly.game import HavPolyGame
from engine.hub import HubRoom
from engine.registry import GAMES_CATALOG, list_games_public


def test_hub_mode_selection_and_switching() -> None:
    catalog = list_games_public()
    assert len(catalog) >= 2
    assert "pati_mafyasi" in GAMES_CATALOG
    assert "havpoly" in GAMES_CATALOG

    # Create room directly in HavPoly mode
    hub = HubRoom("ASO1", "Aso", "kaptan_golden", game_mode="havpoly")
    assert hub.game_mode == "havpoly"
    assert hub.players[0].avatar_id == "kaptan_golden"

    # Add a dog bot
    bot = hub.add_bot(hub.host_id)
    assert bot.avatar_id in {a["id"] for a in DOG_AVATARS}

    # Switch to Pati Mafyası in lobby -> avatars & bot names remap to cats!
    hub.set_game_mode(hub.host_id, "pati_mafyasi")
    assert hub.game_mode == "pati_mafyasi"
    assert hub.players[0].avatar_id == "don_tekir"
    assert hub.players[1].name.startswith("Bot ")

    # Cannot start Pati Mafyası with only 2 players
    try:
        hub.start_game(hub.host_id)
        raise AssertionError("Should fail with <4 players for Pati Mafyası")
    except ValueError:
        pass

    # Add 2 more bots -> now 4 players -> start Pati Mafyası -> return to lobby
    hub.add_bot(hub.host_id)
    hub.add_bot(hub.host_id)
    hub.start_game(hub.host_id)
    assert hub.phase != "LOBBY"
    st_pm = hub.get_state_for_player(hub.host_id)
    assert st_pm["game_mode"] == "pati_mafyasi"

    # Return to lobby, switch to HavPoly, start HavPoly!
    hub.return_to_lobby(hub.host_id)
    assert hub.phase == "LOBBY"
    hub.set_game_mode(hub.host_id, "havpoly")
    hub.update_settings(hub.host_id, {"starting_cash": 2000, "fast_mode": True})
    hub.start_game(hub.host_id)
    st_hp = hub.get_state_for_player(hub.host_id)
    assert st_hp["game_mode"] == "havpoly"
    assert st_hp["phase"] == "ROLL_DICE"
    assert all(p["cash"] == 2000 for p in st_hp["players"])


def test_havpoly_mechanics_rent_build_auction_trade_bankruptcy() -> None:
    assert len(BOARD_TILES) == 40
    assert len(CHANCE_CARDS) == 16
    assert len(CHEST_CARDS) == 16
    assert len(DOG_AVATARS) == 8

    players = [
        {"id": "p1", "name": "Aso", "avatar_id": "kaptan_golden", "is_bot": False},
        {"id": "p2", "name": "Karabas", "avatar_id": "pasa_kangal", "is_bot": False},
        {"id": "p3", "name": "Pati", "avatar_id": "roket_corgi", "is_bot": False},
    ]
    game = HavPolyGame("HV01", "p1", players, {"starting_cash": 1500, "auctions_enabled": True})
    # Force deterministic turn order
    p1 = game.get_player("p1")
    p2 = game.get_player("p2")
    p3 = game.get_player("p3")
    assert p1 and p2 and p3
    game.players = [p1, p2, p3]
    game.current_turn_index = 0

    # 1) Buy property + double rent on brown monopoly + even building
    game.tiles[1].owner_id = p1.id
    assert game.calculate_rent(1, 7) == 2
    game.tiles[3].owner_id = p1.id
    assert game.calculate_rent(1, 7) == 4  # full brown group doubles base rent

    game.build_house(p1.id, 1)
    assert game.tiles[1].houses == 1
    assert game.calculate_rent(1, 7) == 10
    # Even building rule: cannot build 2nd house on tile 1 before tile 3 has 1
    ok, _ = game.can_build_house(p1.id, 1)
    assert not ok
    game.build_house(p1.id, 3)
    assert game.tiles[3].houses == 1

    # Sell houses & mortgage
    game.sell_house(p1.id, 1)
    game.sell_house(p1.id, 3)
    cash_before = p1.cash
    game.mortgage_property(p1.id, 1)
    assert game.tiles[1].mortgaged is True
    assert p1.cash == cash_before + 30
    game.unmortgage_property(p1.id, 1)
    assert game.tiles[1].mortgaged is False

    # 2) Auction flow
    game.pending_buy_tile = 6
    game.phase = "BUY_OR_PASS"
    game.pass_property(p1.id)
    assert game.phase == "AUCTION"
    game.auction_bid(p1.id, 50)
    game.auction_bid(p2.id, 70)
    game.auction_pass(p3.id)
    game.auction_pass(p1.id)
    assert game.tiles[6].owner_id == p2.id
    assert game.phase in ("END_TURN", "ROLL_DICE")

    # 3) Trade flow
    game.phase = "END_TURN"
    game.propose_trade(p1.id, p2.id, offer_cash=100, request_tiles=[6])
    assert game.pending_trade is not None
    game.respond_trade(p2.id, accept=True)
    assert game.tiles[6].owner_id == p1.id
    assert game.pending_trade is None

    # 4) Debt & Bankruptcy transfer to creditor
    p1.cash = 10
    paid = game._charge_player(p1, 500, p2, "Test Kirası")
    assert not paid
    assert game.phase == "DEBT"
    game.declare_bankruptcy(p1.id)
    assert p1.bankrupt is True
    assert game.tiles[1].owner_id == p2.id
    assert game.tiles[3].owner_id == p2.id
    assert game.tiles[6].owner_id == p2.id


def test_30_full_havpoly_bot_simulations() -> None:
    random.seed(2026)
    for idx in range(30):
        count = random.randint(2, 6)
        fast = (idx % 2 == 0)
        auctions = (idx % 3 != 0)
        lobby = [
            {
                "id": f"b{i}",
                "name": f"KöpekBot {i+1}",
                "avatar_id": DOG_AVATARS[i]["id"],
                "is_bot": True,
                "bot_personality": random.choice(["aggressive", "cautious", "greedy", "balanced"]),
            }
            for i in range(count)
        ]
        game = HavPolyGame(
            f"HP{idx}",
            "b0",
            lobby,
            {"starting_cash": 1500, "fast_mode": fast, "auctions_enabled": auctions},
        )
        steps = 0
        while game.phase != "GAME_OVER":
            steps += 1
            assert steps < 4000, f"HavPoly sim {idx} deadlocked in phase {game.phase} turn {game.turn_number}"
            acted = perform_one_havpoly_bot_action(game)
            assert acted, f"No bot acted in HavPoly sim {idx}, phase={game.phase}"

        assert len(game.final_rankings) == count
        assert game.final_rankings[0]["net_worth"] >= 0


if __name__ == "__main__":
    test_hub_mode_selection_and_switching()
    print("[OK] HubRoom multi-game selection & lobby switching verified.")
    test_havpoly_mechanics_rent_build_auction_trade_bankruptcy()
    print("[OK] HavPoly rent, even building, mortgage, auction, trade & bankruptcy verified.")
    test_30_full_havpoly_bot_simulations()
    print("[OK] 30 full 2-6 player HavPoly bot games completed with 0 deadlocks!")
