import type {
    GameState
} from "../game/game-state.ts";

import {
    clearPlayerKnockback
} from "../combat/player-knockback.ts";

import {
    clearShooterRecoil
} from "../combat/shooter-recoil.ts";

import {
    clearMeleeStunPlayer
} from "../combat/melee-stun-state.ts";

import {
    clearMeleeSlowPlayer
} from "../combat/melee-slow-state.ts";

import {
    clearEquippedMeleeWeapon
} from "../weapons/melee-equipment-state.ts";

import {
    clearEquippedRangedWeapon
} from "../weapons/ranged-equipment-state.ts";

import {
    clearPlayerRangedAmmunition
} from "../weapons/ranged-ammunition-state.ts";

/**
 * Physics cleanup operation supplied by
 * the authoritative simulation.
 */
export type DestroyPlayerBody = (
    bodyId: number
) => void;

/**
 * Remove a connected player and its
 * temporary lifecycle resources.
 *
 * Disconnection does not constitute death.
 *
 * Returns true only when an existing
 * player record has been removed.
 */
export function disconnectPlayer(
    state: GameState,

    playerId: string,

    destroyPlayerBody: DestroyPlayerBody
): boolean {
    // Ignore unknown or previously
    // disconnected players.
    if (
        !Object.prototype.hasOwnProperty.call(
            state.players,
            playerId
        )
    ) {
        return false;
    }

    const player =
        state.players[playerId];

    if (!player) {
        return false;
    }

    const bodyId =
        player.body;

    // Remove the physical body through
    // the simulation's physics adapter.
    destroyPlayerBody(bodyId);

    // Remove temporary player knockback.
    clearPlayerKnockback(
        state.knockbackEffects,

        bodyId
    );

    // Remove temporary shooter recoil.
    clearShooterRecoil(
        state.shooterRecoil,

        bodyId
    );

    // Remove ranged firing cooldowns.
    delete state.rangedFireCooldowns[
        bodyId
    ];

    // Remove consumed firing sequences.
    delete state.rangedConsumedPresses[
        bodyId
    ];

    // Remove consumed reload sequences.
    delete state.rangedReloadPresses[
        bodyId
    ];

    // Remove ammunition and pending reload state.
    clearPlayerRangedAmmunition(
        state.rangedAmmunition,

        bodyId
    );

    // Remove temporary melee equipment.
    clearEquippedMeleeWeapon(
        state.meleeEquipment,

        playerId
    );

    // Remove temporary ranged equipment.
    clearEquippedRangedWeapon(
        state.rangedEquipment,

        playerId
    );

    // Remove stun lifecycle state.
    clearMeleeStunPlayer(
        state.meleeStun,

        playerId
    );

    // Remove slow lifecycle state.
    clearMeleeSlowPlayer(
        state.meleeSlow,

        playerId
    );

    // Remove the authoritative player record.
    delete state.players[playerId];

    return true;
}