
import {
    createHeldMeleePoses,
} from "./held-melee.ts";

import {
    getEquippedMeleeStatistics,
    type MeleeEquipmentState,
} from "./melee-equipment-state.ts";

/**
 * Reuse the existing held melee rendering types.
 *
 * This avoids duplicating the physics world,
 * player state, and pose settings interfaces.
 */
type HeldMeleePlayers =
    Parameters<typeof createHeldMeleePoses>[0];

type HeldMeleeWorld =
    Parameters<typeof createHeldMeleePoses>[1];

type HeldMeleeSettings =
    Parameters<typeof createHeldMeleePoses>[2];

type HeldMeleePoses =
    ReturnType<typeof createHeldMeleePoses>;

/**
 * Creates synchronized melee rendering poses
 * using individual equipped weapon statistics.
 *
 * Rendering is read-only and must never allocate
 * weapon instances or regenerate modifiers.
 */
export function createEquippedMeleePoses(
    players: HeldMeleePlayers,
    world: HeldMeleeWorld,
    equipment: MeleeEquipmentState,
    settings: HeldMeleeSettings,
    randomizedEnabled: boolean,
): HeldMeleePoses {
    if (!settings.enabled) {
        return [];
    }

    // Preserve the original development fixture.
    if (!randomizedEnabled) {
        return createHeldMeleePoses(
            players,
            world,
            settings,
        );
    }

    const poses: HeldMeleePoses = [];

    // Maintain deterministic player ordering.
    const playerIds =
        Object.keys(players).sort();

    for (const playerId of playerIds) {
        const player = players[playerId];

        if (
            player === undefined ||
            !player.alive ||
            player.faction !== "human"
        ) {
            continue;
        }

        const statistics =
            getEquippedMeleeStatistics(
                equipment,
                playerId,
            );

        // An unarmed player must not display
        // a development melee weapon.
        if (statistics === undefined) {
            continue;
        }

        // Preserve the weapon type currently
        // used by the development physics fixture.
        if (
            statistics.weaponId !==
            settings.weaponId
        ) {
            continue;
        }

        // Generate this player's pose using their
        // individual weapon height modifier.
        const playerPoses =
            createHeldMeleePoses(
                {
                    [playerId]: player,
                },

                world,

                {
                    ...settings,

                    heightBonus:
                        statistics.heightBonus,
                },
            );

        poses.push(...playerPoses);
    }

    return poses;
}
