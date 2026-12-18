import type {
    GameState
} from "../game/game-state.ts";

import type {
    RangedWeaponId
} from "./ranged-definitions.ts";

import {
    synchronizeAllDevelopmentRangedEquipment,

    getEquippedRangedWeapon,

    clearEquippedRangedWeapon
} from "./ranged-equipment-state.ts";

import {
    getPlayerRangedAmmunition,

    clearPlayerRangedAmmunition
} from "./ranged-ammunition-state.ts";

/**
 * Clear temporary ranged weapon state belonging
 * to players who are no longer alive.
 */
export function clearDeadPlayerRangedState(
    state: GameState
): void {
    const playerIds =
        Object.keys(state.players).sort();

    for (const playerId of playerIds) {
        const player =
            state.players[playerId];

        if (player.alive === true) {
            continue;
        }

        // Remove temporary ranged equipment.
        const equippedWeapon =
            getEquippedRangedWeapon(
                state.rangedEquipment,

                playerId
            );

        if (equippedWeapon) {
            clearEquippedRangedWeapon(
                state.rangedEquipment,

                playerId
            );
        }

        // Remove ammunition and any reload
        // state contained within ammunition.
        const ammunition =
            getPlayerRangedAmmunition(
                state.rangedAmmunition,

                player.body
            );

        if (ammunition) {
            clearPlayerRangedAmmunition(
                state.rangedAmmunition,

                player.body
            );
        }

        // Clear temporary firing cooldowns.
        delete state.rangedFireCooldowns[
            player.body
        ];

        // Clear consumed fire input tracking.
        delete state.rangedConsumedPresses[
            player.body
        ];

        // Clear consumed reload input tracking.
        delete state.rangedReloadPresses[
            player.body
        ];
    }
}

/**
 * Synchronize development ranged equipment
 * without allocating replacement equipment
 * to dead players.
 */
export function synchronizeLivingDevelopmentRangedEquipment(
    state: GameState,

    enabled: boolean,

    weaponId: RangedWeaponId
): void {
    clearDeadPlayerRangedState(state);

    const livingPlayers =
        Object.fromEntries(
            Object.entries(
                state.players
            ).filter(
                ([, player]) =>
                    player.alive === true
            )
        );

    synchronizeAllDevelopmentRangedEquipment(
        state.rangedEquipment,

        state.meleeEquipment,

        livingPlayers,

        enabled,

        weaponId
    );
}