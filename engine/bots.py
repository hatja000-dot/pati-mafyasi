"""
Smart bluffing AI bots for Pati Mafyası (Ca$h 'n Guns 2nd Edition).
Handles every phase and all 16 official Special Powers without ever stalling.
"""

from __future__ import annotations

import random
from typing import Any

from .constants import MAX_ROUNDS, calculate_painting_score
from .game import GameRoom, Player


def _score_loot_card(room: GameRoom, bot: Player, card: dict[str, Any]) -> float:
    ctype = card["type"]
    if ctype == "bill":
        return float(card["value"])
    if ctype == "diamond":
        # Base value + chasing diamond majority bonus
        my_d = bot.count_diamonds()
        max_other = max((p.count_diamonds() for p in room.alive_players() if p.id != bot.id), default=0)
        bonus = 16_000 if my_d >= max_other - 1 else 7_000
        return float(card["value"]) + bonus
    if ctype == "painting":
        my_p = bot.count_paintings()
        marginal = calculate_painting_score(my_p + 1) - calculate_painting_score(my_p)
        # Hate-drafting value if someone else has 3+ paintings
        max_other_p = max((p.count_paintings() for p in room.alive_players() if p.id != bot.id), default=0)
        block_bonus = 10_000 if max_other_p >= 3 else 0
        return float(marginal + block_bonus)
    if ctype == "medkit":
        if bot.wounds == 0:
            return 1_500.0
        if bot.wounds >= bot.max_wounds - 1:
            return 35_000.0
        return 14_000.0 * bot.wounds
    if ctype == "clip":
        if room.round_num >= MAX_ROUNDS:
            return 500.0
        if bot.discard_bangs > 0 and "CLICK" in bot.hand:
            return 17_000.0
        return 1_000.0
    return 1_000.0


def _score_godfather_token(room: GameRoom, bot: Player) -> float:
    if room.round_num >= MAX_ROUNDS:
        return 0.0
    if bot.id == room.godfather_id:
        return 11_000.0
    return 13_500.0


def _threat_score(room: GameRoom, bot: Player, other: Player) -> float:
    score = 0.0
    # Prefer targeting rich/dangerous players or wounded players close to elimination
    score += other.count_paintings() * 14.0
    score += other.count_diamonds() * 10.0
    score += other.count_bills() * 6.0
    if other.wounds >= other.max_wounds - 1:
        score += 22.0
    if other.id == room.godfather_id:
        score += 10.0
    if other.power == "lucky_man":
        # Avoid piling onto Lucky Man if someone else might already target them
        score -= 8.0
    if other.power == "unbreakable":
        score -= 4.0
    score += random.uniform(0, 12.0)
    return score


def perform_one_bot_action(room: GameRoom) -> bool:
    """
    Finds one pending bot action in the current phase and executes it.
    Returns True if a bot acted, False if no bot has a pending action.
    """
    phase = room.phase

    if phase == "HUSTLER_SWAP":
        hustler = room.find_alive_power_holder("hustler")
        if not hustler or not hustler.is_bot:
            return False
        others = [p for p in room.alive_players() if p.id != hustler.id and p.hand]
        if not others or not hustler.hand:
            room.hustler_swap(hustler.id, None, skip=True)
            return True
        target = max(others, key=lambda o: _threat_score(room, hustler, o))
        # Prefer giving a CLICK if we have one!
        give = "CLICK" if "CLICK" in hustler.hand else hustler.hand[0]
        room.hustler_swap(hustler.id, target.id, give_card=give)
        return True

    if phase == "CHOOSE_BULLET":
        pending = [p for p in room.alive_players() if p.is_bot and p.chosen_bullet is None]
        if not pending:
            return False
        bot = random.choice(pending)
        bangs = bot.hand.count("BANG")
        clicks = bot.hand.count("CLICK")
        if bangs == 0:
            choice = "CLICK"
        elif clicks == 0:
            choice = "BANG"
        else:
            rounds_left = max(1, MAX_ROUNDS - room.round_num + 1)
            base_prob = bangs / rounds_left
            if bot.bot_personality == "aggressive":
                base_prob += 0.18
            elif bot.bot_personality == "cautious":
                base_prob -= 0.12
            elif bot.bot_personality == "chaotic":
                base_prob = 0.5
            if bot.power == "professional":
                base_prob += 0.15
            # High-value loot on table increases bang probability
            big_loot = sum(1 for c in room.center_loot if c.get("value", 0) >= 20_000 or c["type"] == "painting")
            if big_loot >= 3:
                base_prob += 0.12
            choice = "BANG" if random.random() < max(0.1, min(0.9, base_prob)) else "CLICK"
        room.choose_bullet(bot.id, choice)
        return True

    if phase == "HOLD_UP":
        kid = room.find_alive_power_holder("kid")
        pending = [
            p for p in room.alive_players()
            if p.is_bot and p.target_id is None and not (kid and p.id == kid.id)
        ]
        if not pending:
            return False
        bot = random.choice(pending)
        targets = [p for p in room.alive_players() if p.id != bot.id]
        target = max(targets, key=lambda t: _threat_score(room, bot, t))
        room.aim_gun(bot.id, target.id)
        return True

    if phase == "KID_AIM":
        kid = room.find_alive_power_holder("kid")
        if not kid or not kid.is_bot:
            return False
        targets = [p for p in room.alive_players() if p.id != kid.id]
        # Kid can see who aimed at them! Retaliate or target un-aimed rich rival
        aiming_at_me = [p for p in targets if p.target_id == kid.id]
        if aiming_at_me and kid.chosen_bullet == "BANG":
            target = max(aiming_at_me, key=lambda t: _threat_score(room, kid, t))
        else:
            target = max(targets, key=lambda t: _threat_score(room, kid, t))
        room.aim_gun(kid.id, target.id)
        return True

    if phase == "CUNNING_SWAP":
        cunning = room.find_alive_power_holder("cunning")
        if not cunning or not cunning.is_bot:
            return False
        target = room.get_player(cunning.target_id)
        guns_on_target = sum(1 for p in room.alive_players() if p.target_id == cunning.target_id)
        swap = False
        if cunning.chosen_bullet == "BANG" and guns_on_target >= 2:
            # Target will probably duck anyway -> save our BANG!
            swap = True
        elif cunning.chosen_bullet == "CLICK" and guns_on_target == 1 and target and target.wounds >= target.max_wounds - 1:
            # Chance to eliminate target -> switch to BANG!
            swap = True
        room.cunning_swap(cunning.id, swap)
        return True

    if phase == "GODFATHER_PRIVILEGE":
        gf = room.get_player(room.godfather_id)
        if not gf or not gf.is_bot:
            return False
        alive = room.alive_players()
        aiming_at_gf = [p for p in alive if p.id != gf.id and p.target_id == gf.id]
        if aiming_at_gf:
            shooter = random.choice(aiming_at_gf)
            alt_targets = [p for p in alive if p.id != shooter.id and p.id != gf.id]
            if alt_targets:
                new_t = max(alt_targets, key=lambda t: _threat_score(room, gf, t))
                room.godfather_command(gf.id, shooter.id, new_t.id)
                return True
        # Nobody aimed at Godfather -> optionally redirect someone onto the biggest threat
        candidates = [p for p in alive if p.id != gf.id]
        if candidates and random.random() < 0.55:
            shooter = random.choice(candidates)
            alt_targets = [p for p in alive if p.id != shooter.id and p.id != shooter.target_id and p.id != gf.id]
            if alt_targets:
                new_t = max(alt_targets, key=lambda t: _threat_score(room, gf, t))
                room.godfather_command(gf.id, shooter.id, new_t.id)
                return True
        room.godfather_command(gf.id, skip=True)
        return True

    if phase == "COURAGE":
        pending = [p for p in room.alive_players() if p.is_bot and p.courage_choice is None]
        if not pending:
            return False
        bot = random.choice(pending)
        guns_on_me = sum(1 for p in room.alive_players() if p.target_id == bot.id)

        if guns_on_me == 0:
            choice = "STAY"
        elif bot.power == "lucky_man" and guns_on_me >= 2:
            choice = "STAY"
        else:
            duck_prob = 0.0
            if guns_on_me == 1:
                duck_prob = 0.34
            elif guns_on_me == 2:
                duck_prob = 0.78
            else:
                duck_prob = 0.94

            # Wounds pressure
            remaining_hp = bot.max_wounds - bot.wounds
            if remaining_hp == 1:
                duck_prob += 0.38
            elif remaining_hp == 2 and bot.max_wounds == 3:
                duck_prob += 0.14

            # Powers that reward ducking
            if bot.power == "doctor" and bot.wounds > 0:
                duck_prob += 0.28
            if bot.power == "stealthy" and any(
                c["type"] == "bill" and c["value"] == 10_000 for c in room.center_loot
            ):
                duck_prob += 0.32

            # Personality
            if bot.bot_personality == "aggressive":
                duck_prob -= 0.18
            elif bot.bot_personality == "cautious":
                duck_prob += 0.16
            elif bot.bot_personality == "greedy":
                duck_prob -= 0.12

            # Last round desperation: staying can win the game!
            if room.round_num == MAX_ROUNDS and remaining_hp > 1:
                duck_prob -= 0.25

            choice = "DUCK" if random.random() < max(0.05, min(0.97, duck_prob)) else "STAY"

        room.choose_courage(bot.id, choice)
        return True

    if phase == "SMART_SWAP":
        smart = room.find_alive_power_holder("smart")
        if not smart or not smart.is_bot:
            return False
        # Always recover BANG if we played BANG at someone who ducked!
        swap = smart.chosen_bullet == "BANG" and "CLICK" in smart.hand
        room.smart_swap(smart.id, swap)
        return True

    if phase == "DICTATOR_BAN":
        dictator = room.find_alive_power_holder("dictator")
        if not dictator or not dictator.is_bot:
            return False
        cats = room.available_loot_categories()
        picker = room.get_player(room.dictator_pending_for)
        if len(cats) < 2 or not picker:
            room.dictator_ban(dictator.id, skip=True)
            return True

        # Find what category the picker wants most
        best_cat = None
        best_val = -1.0
        for cat in cats:
            if cat == "godfather":
                val = _score_godfather_token(room, picker)
            else:
                matching = [c for c in room.center_loot if c["type"] == cat]
                val = max((_score_loot_card(room, picker, c) for c in matching), default=0.0)
            if val > best_val:
                best_val = val
                best_cat = cat

        if best_cat and best_val >= 14_000:
            room.dictator_ban(dictator.id, category=best_cat)
        else:
            room.dictator_ban(dictator.id, skip=True)
        return True

    if phase == "LOOT_SHARE":
        picker_id = room.current_loot_picker_id()
        picker = room.get_player(picker_id)
        if not picker or not picker.is_bot:
            return False

        banned = room.dictator_banned_category
        legal_cards = [c for c in room.center_loot if c["type"] != banned]
        can_take_gf = room.godfather_token_available and banned != "godfather"

        scored_cards = sorted(
            [(c, _score_loot_card(room, picker, c)) for c in legal_cards],
            key=lambda x: x[1],
            reverse=True,
        )
        gf_score = _score_godfather_token(room, picker) if can_take_gf else -1.0

        # If no legal cards (only godfather token is legal), take godfather
        if not scored_cards:
            room.pick_loot(picker.id, take_godfather=True)
            return True

        # Greedy (Açgözlü) 2-card grab check
        if (
            room.use_powers
            and picker.power == "greedy"
            and picker.loot_picks_this_round == 0
            and len(scored_cards) >= 2
        ):
            top2_val = scored_cards[0][1] + scored_cards[1][1]
            standing_count = sum(1 for p in room.players if p.alive and p.standing and not p.greedy_done)
            if standing_count >= 3 and top2_val >= 30_000:
                room.pick_loot(picker.id, loot_ids=[scored_cards[0][0]["id"], scored_cards[1][0]["id"]])
                return True

        # Godfather token vs top card
        if can_take_gf and gf_score > scored_cards[0][1]:
            room.pick_loot(picker.id, take_godfather=True)
            return True

        best_card, best_val = scored_cards[0]
        # Junk Dealer (Hurdacı) swap if forced to take weak card
        use_junk = False
        future_piles = any(room.loot_piles[i] for i in range(room.round_num, len(room.loot_piles)))
        if (
            room.use_powers
            and picker.power == "junk_dealer"
            and not room.junk_dealer_used_this_round
            and future_piles
            and best_val <= 6_000
        ):
            use_junk = True

        room.pick_loot(picker.id, loot_ids=[best_card["id"]], use_junk_dealer=use_junk)
        return True

    return False
