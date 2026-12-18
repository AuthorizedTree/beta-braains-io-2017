import type {
    GameState
} from "../game/game-state.ts";

import {
    clearPlayerKnockback
} from "./player-knockback.ts";

import {
    clearShooterRecoil
} from "./shooter-recoil.ts";

import {
    clearMeleeStunPlayer
} from "./melee-stun-state.ts";

import {
    clearMeleeSlowPlayer
} from "./melee-slow-state.ts";

/**
 * Clear temporary combat effects belonging
 * to a player who is no longer alive.
 */
export function clearDeadPlayerCombatEffects(
    state: GameState
): void {
    const playerIds =
        Object.keys(state.players).sort();

    for (const playerId of playerIds) {
        const player =
            state.players[playerId];

        // Preserve all active effects belonging
        // to living humans and zombies.
        if (player.alive === true) {
            continue;
        }

        // Remove residual external knockback.
        clearPlayerKnockback(
            state.knockbackEffects,

            player.body
        );

        // Remove residual shooter recoil.
        clearShooterRecoil(
            state.shooterRecoil,

            player.body
        );

        // Clear stun lifecycle state.
        clearMeleeStunPlayer(
            state.meleeStun,

            playerId
        );

        // Clear slow lifecycle state.
        clearMeleeSlowPlayer(
            state.meleeSlow,

            playerId
        );
    }
}