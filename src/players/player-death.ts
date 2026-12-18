import type {
    GameState
} from "../game/game-state.ts";

import type {
    PlayerState
} from "./player-state.ts";

import type {
    DeathEvent
} from "./death-history.ts";

/**
 * Transition an existing living player into
 * the authoritative dead state.
 *
 * Returns true only when a new death
 * transition has occurred.
 */
export function transitionPlayerToDead(
    player: PlayerState | undefined
): boolean {
    if (!player) {
        return false;
    }

    if (player.alive !== true) {
        return false;
    }

    player.alive = false;

    player.health = 0;

    player.move = [0, 0];

    player.fireHeld = false;

    player.secondaryHeld = false;

    return true;
}

/**
 * Perform an authoritative death transition
 * and record the resulting historical event.
 *
 * Returns undefined when no new death occurs.
 */
export function recordPlayerDeath(
    state: GameState,
    playerId: string
): DeathEvent | undefined {
    if (
        !Object.prototype.hasOwnProperty.call(
            state.players,
            playerId
        )
    ) {
        return undefined;
    }

    const player = state.players[playerId];

    if (!transitionPlayerToDead(player)) {
        return undefined;
    }

    const event: DeathEvent = {
        tick: state.tick,

        playerId,

        bodyId: player.body,

        faction: player.faction,

        characterType: player.characterType
    };

    state.deathHistory.push(event);

    return event;
}