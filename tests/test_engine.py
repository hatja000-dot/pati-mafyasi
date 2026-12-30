"""
Comprehensive tests for Pati Mafyası (Ca$h 'n Guns 2nd Edition Engine + Bots).
Verifies:
  - Exact 64-card loot deck & painting table
  - Simultaneous shootout, secret hiding, elimination, tiebreakers
  - Special powers mechanics
  - 50 full randomized 4-8 player bot games completing without deadlock
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from engine.bots import perform_one_bot_action
from engine.constants import DIAMOND_MAJORITY_BONUS, SPECIAL_POWERS, build_loot_deck, calculate_painting_score
from engine.game import GameRoom


def test_exact_64_card_deck() -> None:
    deck = build_loot_deck()
    assert len(deck) == 64
    bills = [c for c in deck if c["type"] == "bill"]
    diamonds = [c for c in deck if c["type"] == "diamond"]
    paintings = [c for c in deck if c["type"] == "painting"]
    medkits = [c for c in deck if c["type"] == "medkit"]
    clips = [c for c in deck if c["type"] == "clip"]

    assert len(bills) == 40
    assert sum(1 for c in bills if c["value"] == 5_000) == 15
    assert sum(1 for c in bills if c["value"] == 10_000) == 15
    assert sum(1 for c in bills if c["value"] == 20_000) == 10
    assert len(diamonds) == 9
    assert sum(1 for c in diamonds if c["value"] == 1_000) == 5
    assert sum(1 for c in diamonds if c["value"] == 5_000) == 3
    assert sum(1 for c in diamonds if c["value"] == 10_000) == 1
    assert len(paintings) == 10
    assert len(medkits) == 2
    assert len(clips) == 3

    expected_paintings = [0, 4000, 12000, 30000, 60000, 100000, 150000, 200000, 300000, 400000, 500000]
    for cnt, val in enumerate(expected_paintings):
        assert calculate_painting_score(cnt) == val

    assert len(SPECIAL_POWERS) == 15


def test_secret_redaction_and_simultaneous_shootout() -> None:
    room = GameRoom("TEST", "Host")
    p2 = room.add_player("Kedi 2")
    p3 = room.add_player("Kedi 3")
    p4 = room.add_player("Kedi 4")
    room.update_settings(room.host_id, use_powers=False)
    room.start_game(room.host_id)
    p1 = room.players[0]

    # Verify private hands are NOT leaked to other players
    room.choose_bullet(p1.id, "BANG")
    view_for_p2 = room.get_state_for_player(p2.id)
    p1_in_p2_view = next(p for p in view_for_p2["players"] if p["id"] == p1.id)
    assert "hand" not in p1_in_p2_view
    assert "chosen_bullet" not in p1_in_p2_view
    assert p1_in_p2_view["has_chosen_bullet"] is True

    room.choose_bullet(p2.id, "BANG")
    room.choose_bullet(p3.id, "CLICK")
    room.choose_bullet(p4.id, "CLICK")
    assert room.phase == "HOLD_UP"

    # p1 <-> p2 mutual BANG!, p3 -> p4 CLICK, p4 -> p3 CLICK
    room.aim_gun(p1.id, p2.id)
    room.aim_gun(p2.id, p1.id)
    room.aim_gun(p3.id, p4.id)
    room.aim_gun(p4.id, p3.id)
    assert room.phase == "GODFATHER_PRIVILEGE"
    room.godfather_command(room.godfather_id, skip=True)
    assert room.phase == "COURAGE"

    # Everyone stays -> p1 & p2 shoot each other simultaneously!
    for p in room.players:
        room.choose_courage(p.id, "STAY")

    assert room.phase == "SHOOTOUT_REVEAL"
    assert p1.wounds == 1 and not p1.standing
    assert p2.wounds == 1 and not p2.standing
    assert p3.wounds == 0 and p3.standing
    assert p4.wounds == 0 and p4.standing

    # Advance to loot share -> only p3 and p4 share the 8 cards
    room.confirm_shootout(force=True)
    assert room.phase == "LOOT_SHARE"
    assert set(room.loot_turn_order) == {p3.id, p4.id}


def test_lucky_man_unbreakable_vulture_and_scoring() -> None:
    room = GameRoom("POWR", "Lucky")
    p2 = room.add_player("Shooter1")
    p3 = room.add_player("Shooter2")
    p4 = room.add_player("Vulture")
    room.update_settings(room.host_id, use_powers=True)
    room.start_game(room.host_id)
    p1 = room.players[0]

    # Force specific powers (Unbreakable removed — max wounds is strictly 3 for all roles!)
    p1.power = "lucky_man"
    p2.power = "greedy"
    p3.power = "collector"
    p4.power = "vulture"
    room.phase = "CHOOSE_BULLET"

    # Give p2 & p3 BANG aimed at Lucky Man p1 -> Lucky Man takes 0 wounds!
    room.choose_bullet(p1.id, "CLICK")
    room.choose_bullet(p2.id, "BANG")
    room.choose_bullet(p3.id, "BANG")
    room.choose_bullet(p4.id, "CLICK")
    room.aim_gun(p1.id, p2.id)
    room.aim_gun(p2.id, p1.id)
    room.aim_gun(p3.id, p1.id)
    room.aim_gun(p4.id, p3.id)
    room.godfather_command(room.godfather_id, skip=True)
    for p in room.players:
        room.choose_courage(p.id, "STAY")

    assert p1.wounds == 0 and p1.standing is True
    assert p2.max_wounds == 3
    from engine.constants import SPECIAL_POWERS
    assert "unbreakable" not in SPECIAL_POWERS
    # Verify Medkit heals 2 wounds -> sets both eye & arm bandages!
    p2.wounds = 2
    room._apply_picked_loot(p2, {"id": "mk_test", "type": "medkit", "value": 0, "label": "İlk Yardım"})
    assert p2.wounds == 0 and p2.healed_eye_bandage is True and p2.healed_arm_bandage is True

    # Test Collector + Diamond Majority Scoring
    p3.loot = [{"id": "d1", "type": "diamond", "value": 5_000, "label": "Elmas"}]
    p1.loot = []
    p2.loot = []
    p4.loot = []
    room._finish_game()
    p3_rank = next(r for r in room.final_rankings if r["player_id"] == p3.id)
    # p3 has 1 diamond ($5k) + diamond majority ($60k) + Collector counts as 1 painting ($4k) = $69k
    assert p3_rank["total"] == 5_000 + DIAMOND_MAJORITY_BONUS + 4_000


def test_50_full_bot_simulations() -> None:
    random.seed(42)
    for game_idx in range(50):
        player_count = random.randint(4, 8)
        use_powers = (game_idx % 5 != 0)  # 40 games with powers, 10 base games
        room = GameRoom(f"SIM{game_idx}", "BotHost")
        room.players[0].is_bot = True
        for _ in range(player_count - 1):
            room.add_bot(room.host_id)
        room.update_settings(room.host_id, use_powers=use_powers)
        room.start_game(room.host_id)

        steps = 0
        while room.phase != "GAME_OVER":
            steps += 1
            assert steps < 2000, f"Game {game_idx} deadlocked in phase {room.phase} round {room.round_num}"
            if room.phase == "SHOOTOUT_REVEAL":
                room.confirm_shootout(force=True)
            else:
                acted = perform_one_bot_action(room)
                assert acted, f"No bot acted in game {game_idx}, phase {room.phase}"

        assert len(room.final_rankings) == player_count
        # Verify dead players always have total == 0 in final rankings
        for r in room.final_rankings:
            if not r["alive"]:
                assert r["total"] == 0


if __name__ == "__main__":
    test_exact_64_card_deck()
    print("[OK] Exact 64-card deck & painting scoring verified.")
    test_secret_redaction_and_simultaneous_shootout()
    print("[OK] Secret redaction & simultaneous shootout verified.")
    test_lucky_man_unbreakable_vulture_and_scoring()
    print("[OK] Special powers & final scoring verified.")
    test_50_full_bot_simulations()
    print("[OK] 50 full 4-8 player bot games completed with 0 deadlocks!")
