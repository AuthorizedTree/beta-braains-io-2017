import type {
    PlayerState
} from "../players/player-state.ts";

import type {
    MeleeWeaponId
} from "./melee-definitions.ts";

import {
    synchronizeAllDevelopmentMeleeEquipment,

    getEquippedMeleeWeapon,

    clearEquippedMeleeWeapon,

    type MeleeEquipmentState
} from "./melee-equipment-state.ts";

/**
 * Resolve living players eligible for
 * further melee equipment processing.
 *
 * Existing faction restrictions remain
 * the responsibility of the equipment system.
 */
export function getLivingMeleePlayers(
    players: Readonly<Record<string, PlayerState>>
): Record<string, PlayerState> {
    return Object.fromEntries(
        Object.entries(players).filter(
            ([, player]) => player.alive === true
        )
    );
}

/**
 * Clear temporary development melee equipment
 * belonging to dead players.
 */
export function clearDeadPlayerMeleeEquipment(
    equipment: MeleeEquipmentState,

    players: Readonly<Record<string, PlayerState>>
): number {
    let clearedCount = 0;

    const playerIds =
        Object.keys(players).sort();

    for (const playerId of playerIds) {
        const player = players[playerId];

        if (player.alive === true) {
            continue;
        }

        const equippedWeapon =
            getEquippedMeleeWeapon(
                equipment,
                playerId
            );

        if (!equippedWeapon) {
            continue;
        }

        clearEquippedMeleeWeapon(
            equipment,
            playerId
        );

        clearedCount++;
    }

    return clearedCount;
}

/**
 * Synchronize development melee equipment
 * without allocating equipment to dead players.
 */
export function synchronizeLivingDevelopmentMeleeEquipment(
    equipment: MeleeEquipmentState,

    players: Readonly<Record<string, PlayerState>>,

    enabled: boolean,

    weaponId: MeleeWeaponId
): void {
    clearDeadPlayerMeleeEquipment(
        equipment,
        players
    );

    const livingPlayers =
        getLivingMeleePlayers(players);

    synchronizeAllDevelopmentMeleeEquipment(
        equipment,
        livingPlayers,
        enabled,
        weaponId
    );
}