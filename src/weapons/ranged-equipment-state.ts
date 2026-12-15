
import type {
    PlayerState,
} from "../players/player-state.ts";

import type {
    RangedWeaponId,
} from "./ranged-definitions.ts";

import {
    createWeaponInstance,

    isWeaponInstanceId,

    type WeaponInstance,
} from "./weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,

    type EffectiveRangedWeaponStatistics,
} from "./weapon-effective-statistics.ts";


/**
 * Shared weapon instance allocator.
 */
export interface WeaponInstanceAllocator {
    nextInstanceId: number;
}


/**
 * Authoritative ranged equipment indexed
 * by synchronized player identifiers.
 */
export interface RangedEquipmentState {
    equipped: Record<string, WeaponInstance>;
}


/**
 * Creates an independent ranged equipment state.
 */
export function createRangedEquipmentState():
    RangedEquipmentState {

    return {
        equipped: {},
    };
}


/**
 * Prefix player identifiers to avoid collisions
 * with ordinary object property names.
 */
function getEquipmentKey(
    playerId: string,
): string {
    return `player:${playerId}`;
}


/**
 * Derives a deterministic development seed
 * from the allocated weapon instance ID.
 */
function createDevelopmentRangedSeed(
    instanceId: number,
): number {
    return (
        Math.imul(
            instanceId,
            0x9e3779b1,
        ) ^ 0x85ebca6b
    ) >>> 0;
}


/**
 * Retrieves an individual equipped weapon.
 */
export function getEquippedRangedWeapon(
    state: RangedEquipmentState,

    playerId: string,
): WeaponInstance | undefined {
    return state.equipped[
        getEquipmentKey(playerId)
    ];
}


/**
 * Removes an individual equipped ranged weapon.
 */
export function clearEquippedRangedWeapon(
    state: RangedEquipmentState,

    playerId: string,
): void {
    delete state.equipped[
        getEquipmentKey(playerId)
    ];
}


/**
 * Determines whether the player may hold
 * a development ranged weapon.
 */
function isEligibleRangedPlayer(
    player: PlayerState,

    enabled: boolean,
): boolean {
    return (
        enabled &&

        player.alive &&

        player.faction === "human"
    );
}


/**
 * Synchronizes one player's individual
 * development ranged weapon.
 */
export function synchronizeDevelopmentRangedEquipment(
    state: RangedEquipmentState,

    allocator: WeaponInstanceAllocator,

    playerId: string,

    player: PlayerState,

    enabled: boolean,

    weaponId: RangedWeaponId,
): WeaponInstance | undefined {
    if (
        !isEligibleRangedPlayer(
            player,
            enabled,
        )
    ) {
        clearEquippedRangedWeapon(
            state,
            playerId,
        );

        return undefined;
    }

    const existing =
        getEquippedRangedWeapon(
            state,

            playerId,
        );

    // Preserve the existing individual weapon.
    if (
        existing &&

        existing.weaponId === weaponId
    ) {
        return existing;
    }

    const instanceId =
        allocator.nextInstanceId;

    if (
        !isWeaponInstanceId(instanceId)
    ) {
        throw new RangeError(
            "Weapon instance allocator exhausted",
        );
    }

    const seed =
        createDevelopmentRangedSeed(
            instanceId,
        );

    const weapon =
        createWeaponInstance(
            instanceId,

            weaponId,

            seed,
        );

    allocator.nextInstanceId =
        instanceId + 1;

    state.equipped[
        getEquipmentKey(playerId)
    ] = weapon;

    return weapon;
}


/**
 * Synchronizes ranged equipment in stable
 * player identifier order.
 */
export function synchronizeAllDevelopmentRangedEquipment(
    state: RangedEquipmentState,

    allocator: WeaponInstanceAllocator,

    players: Readonly<
        Record<string, PlayerState>
    >,

    enabled: boolean,

    weaponId: RangedWeaponId,
): void {
    const playerIds =
        Object.keys(players).sort();

    const activeEquipmentKeys =
        new Set(
            playerIds.map(
                getEquipmentKey,
            ),
        );

    // Remove equipment belonging to departed players.
    for (
        const key of Object.keys(
            state.equipped,
        ).sort()
    ) {
        if (
            !activeEquipmentKeys.has(key)
        ) {
            delete state.equipped[key];
        }
    }

    for (const playerId of playerIds) {
        synchronizeDevelopmentRangedEquipment(
            state,

            allocator,

            playerId,

            players[playerId],

            enabled,

            weaponId,
        );
    }
}


/**
 * Retrieves the individual effective statistics
 * of a player's equipped ranged weapon.
 */
export function getEquippedRangedStatistics(
    state: RangedEquipmentState,

    playerId: string,
): EffectiveRangedWeaponStatistics | undefined {
    const weapon =
        getEquippedRangedWeapon(
            state,

            playerId,
        );

    if (!weapon) {
        return undefined;
    }

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    if (statistics.category !== "ranged") {
        throw new Error(
            "Equipped weapon is not a ranged weapon",
        );
    }

    return statistics;
}


/**
 * Creates a stable, independent equipment snapshot.
 */
export function createRangedEquipmentSnapshot(
    state: RangedEquipmentState,
) {
    return Object.keys(state.equipped)
        .sort()
        .map(key => {
            const weapon =
                state.equipped[key];

            return {
                playerKey: key,

                instanceId:
                    weapon.instanceId,

                generationVersion:
                    weapon.generationVersion,

                weaponId:
                    weapon.weaponId,

                rarity:
                    weapon.rarity,

                seed:
                    weapon.seed,

                modifiers:
                    weapon.modifiers.map(
                        modifier => ({
                            modifierId:
                                modifier.modifierId,

                            scaledValue:
                                modifier.scaledValue,
                        }),
                    ),
            };
        });
}
