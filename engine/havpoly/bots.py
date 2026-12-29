"""
Smart AI Bots for HavPoly (Köpek Monopoly).
Handles dice rolls, jail strategy, property buying, auction bidding,
even house/villa building, unmortgaging, debt liquidation, trade evaluation, and bankruptcy.
"""

from __future__ import annotations

import random

from .constants import BOARD_TILES, JAIL_BAIL, get_group_tile_indices
from .game import HavPolyGame, HavPolyPlayer


def _evaluate_trade_for_bot(game: HavPolyGame, bot: HavPolyPlayer, tr: dict) -> bool:
    """Bot decides whether to accept a trade offer based on property values & monopoly completion."""
    offered_val = tr["offer_cash"]
    requested_val = tr["request_cash"]

    for idx in tr["offer_tiles"]:
        tile = BOARD_TILES[idx]
        st = game.tiles[idx]
        val = tile["mortgage"] if st.mortgaged else tile["price"]
        # Bonus if it completes a color set for bot
        if tile["type"] == "property":
            grp = tile["group"]
            grp_indices = get_group_tile_indices(grp)
            bot_has = sum(1 for i in grp_indices if game.tiles[i].owner_id == bot.id)
            if bot_has + 1 >= len(grp_indices):
                val = int(val * 1.45)
        offered_val += val

    for idx in tr["request_tiles"]:
        tile = BOARD_TILES[idx]
        st = game.tiles[idx]
        val = tile["mortgage"] if st.mortgaged else tile["price"]
        # Extra reluctance if giving away part of a near-monopoly
        if tile["type"] == "property":
            grp = tile["group"]
            grp_indices = get_group_tile_indices(grp)
            bot_has = sum(1 for i in grp_indices if game.tiles[i].owner_id == bot.id)
            if bot_has >= len(grp_indices) - 1:
                val = int(val * 1.35)
        requested_val += val

    # Accept if offered value >= 95% of requested value
    return offered_val >= int(requested_val * 0.95)


def _bot_try_build_or_unmortgage(game: HavPolyGame, bot: HavPolyPlayer) -> bool:
    """Build houses on completed sets or unmortgage if bot has healthy cash buffer."""
    reserve = 220 if bot.bot_personality != "aggressive" else 130

    # 1) Unmortgage if wealthy
    for idx in game.player_owned_tiles(bot.id):
        ok, _ = game.can_unmortgage(bot.id, idx)
        if ok:
            cost = int(round(BOARD_TILES[idx]["mortgage"] * 1.1))
            if bot.cash - cost >= reserve:
                game.unmortgage_property(bot.id, idx)
                return True

    # 2) Build houses on completed color groups
    buildable = []
    for idx in game.player_owned_tiles(bot.id):
        ok, _ = game.can_build_house(bot.id, idx)
        if ok:
            cost = BOARD_TILES[idx]["house_cost"]
            if bot.cash - cost >= reserve:
                buildable.append((cost, idx))
    if buildable:
        buildable.sort(key=lambda x: -x[0])
        _, chosen_idx = buildable[0]
        game.build_house(bot.id, chosen_idx)
        return True

    return False


def _bot_resolve_debt(game: HavPolyGame, bot: HavPolyPlayer) -> bool:
    """Sell houses or mortgage properties to cover debt, or declare bankruptcy if impossible."""
    if not game.debt:
        return False

    if game.max_liquidable_cash(bot) < game.debt["amount"]:
        game.declare_bankruptcy(bot.id)
        return True

    # First mortgage non-monopoly / cheapest properties
    mortgageable = []
    for idx in game.player_owned_tiles(bot.id):
        ok, _ = game.can_mortgage(bot.id, idx)
        if ok:
            tile = BOARD_TILES[idx]
            in_monopoly = tile["type"] == "property" and game.owns_full_group(bot.id, tile["group"])
            mortgageable.append((1 if in_monopoly else 0, tile["mortgage"], idx))
    if mortgageable:
        mortgageable.sort()
        game.mortgage_property(bot.id, mortgageable[0][2])
        return True

    # Otherwise sell a house
    for idx in game.player_owned_tiles(bot.id):
        ok, _ = game.can_sell_house(bot.id, idx)
        if ok:
            game.sell_house(bot.id, idx)
            return True

    # Fallback: declare bankruptcy
    game.declare_bankruptcy(bot.id)
    return True


def perform_one_havpoly_bot_action(game: HavPolyGame) -> bool:
    """Executes at most ONE bot action per tick so humans can follow the board smoothly."""
    if game.phase == "GAME_OVER":
        return False

    # 1) Pending trade targeting a bot
    if game.pending_trade:
        target = game.get_player(game.pending_trade["to_id"])
        if target and target.is_bot:
            accept = _evaluate_trade_for_bot(game, target, game.pending_trade)
            game.respond_trade(target.id, accept)
            return True
        return False

    # 2) Auction turn for a bot
    if game.phase == "AUCTION" and game.auction:
        auc = game.auction
        active = auc["active_bidders"]
        if not active:
            return False
        bidder_id = active[auc["current_bidder_index"]]
        bot = game.get_player(bidder_id)
        if not bot or not bot.is_bot:
            return False

        tile = BOARD_TILES[auc["tile_index"]]
        min_bid = max(10, auc["current_bid"] + 10)
        # Value ceiling based on personality & set completion
        ceiling = int(tile["price"] * (1.15 if bot.bot_personality == "aggressive" else 0.92))
        if tile["type"] == "property":
            grp = tile["group"]
            grp_indices = get_group_tile_indices(grp)
            owned = sum(1 for i in grp_indices if game.tiles[i].owner_id == bot.id)
            if owned == len(grp_indices) - 1:
                ceiling = int(tile["price"] * 1.4)

        max_safe = bot.cash - 100
        if min_bid <= min(ceiling, max_safe) and min_bid <= bot.cash:
            bump = random.choice([0, 0, 10, 20])
            bid = min(bot.cash, min(ceiling, min_bid + bump))
            bid = max(min_bid, (bid // 10) * 10)
            if bid <= bot.cash:
                game.auction_bid(bot.id, bid)
                return True
        game.auction_pass(bot.id)
        return True

    # 3) Debt resolution for a bot
    if game.phase == "DEBT" and game.debt:
        debtor = game.get_player(game.debt["debtor_id"])
        if debtor and debtor.is_bot:
            return _bot_resolve_debt(game, debtor)
        return False

    # 4) Current turn player
    cp = game.current_player()
    if not cp.is_bot:
        return False

    if game.phase == "ROLL_DICE":
        if cp.in_jail:
            if cp.jail_cards > 0:
                game.use_jail_card(cp.id)
                return True
            if cp.cash >= JAIL_BAIL + 250 and game.turn_number < 25:
                game.pay_jail_bail(cp.id)
                return True
        game.roll_dice(cp.id)
        return True

    if game.phase == "BUY_OR_PASS" and game.pending_buy_tile is not None:
        tile = BOARD_TILES[game.pending_buy_tile]
        price = tile["price"]
        min_keep = 60 if cp.bot_personality in ("aggressive", "greedy") else 120
        if cp.cash >= price + min_keep:
            game.buy_property(cp.id)
        elif cp.cash >= price and tile["type"] == "property":
            grp = tile["group"]
            owned = sum(1 for i in get_group_tile_indices(grp) if game.tiles[i].owner_id == cp.id)
            if owned >= 1:
                game.buy_property(cp.id)
            else:
                game.pass_property(cp.id)
        else:
            game.pass_property(cp.id)
        return True

    if game.phase == "END_TURN":
        if _bot_try_build_or_unmortgage(game, cp):
            return True
        game.end_turn(cp.id)
        return True

    return False
