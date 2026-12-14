
import type {
    MeleeWeaponId,
} from "./melee-definitions.ts";

import {
    createWeaponInstance,
    MAX_WEAPON_INSTANCE_ID,
    type WeaponInstance,
} from "./weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
    type EffectiveMeleeWeaponStatistics,
} from "./weapon-effective-statistics.ts";

/**
 * Authoritative melee equipment state.
 *
 * The allocator is part of simulation state so
 * that allocation remains deterministic during
 * rollback and replay.
 */
export interface MeleeEquipmentState {
    nextInstanceId: number;

    equipped: Record<string, WeaponInstance>;
}

/**
 * Minimal player information required by the
 * development melee equipment fixture.
 */
export interface MeleeEquipmentPlayer {
    readonly alive: boolean;

    readonly faction: string;
}

/**
 * Initializes independent melee equipment state.
 */
export function createMeleeEquipmentState():
    MeleeEquipmentState {
    return {
        nextInstanceId: 1,

        equipped: {},
    };
}

/**
 * Prefixes player identifiers to avoid collisions
 * with inherited JavaScript object properties.
 */
function getEquipmentKey(
    playerId: string,
): string {
    return `player:${playerId}`;
}

/**
 * Produces a deterministic development seed.
 *
 * This is a temporary development allocation
 * policy, not the final world loot seed policy.
 */
export function createDevelopmentMeleeSeed(
    instanceId: number,
): number {
    return Math.imul(
        instanceId,
        0x9e3779b1,
    ) >>> 0;
}

/**
 * Retrieves a player's currently equipped
 * individual melee weapon.
 */
export function getEquippedMeleeWeapon(
    state: MeleeEquipmentState,
    playerId: string,
): WeaponInstance | undefined {
    return state.equipped[
        getEquipmentKey(playerId)
    ];
}

/**
 * Removes a player's equipped weapon.
 *
 * Instance identifiers are never reused by
 * this development allocator.
 */
export function clearEquippedMeleeWeapon(
    state: MeleeEquipmentState,
    playerId: string,
): void {
    delete state.equipped[
        getEquipmentKey(playerId)
    ];
}

/**
 * Allocates and equips a new deterministic
 * individual melee weapon.
 */
function allocateMeleeWeapon(
    state: MeleeEquipmentState,
    playerId: string,
    weaponId: MeleeWeaponId,
): WeaponInstance {
    const instanceId =
        state.nextInstanceId;

    if (
        !Number.isSafeInteger(instanceId) ||
        instanceId < 1 ||
        instanceId > MAX_WEAPON_INSTANCE_ID
    ) {
        throw new RangeError(
            "Melee weapon instance allocator exhausted or invalid",
        );
    }

    const seed =
        createDevelopmentMeleeSeed(
            instanceId,
        );

    const instance =
        createWeaponInstance(
            instanceId,
            weaponId,
            seed,
        );

    state.nextInstanceId =
        instanceId + 1;

    state.equipped[
        getEquipmentKey(playerId)
    ] = instance;

    return instance;
}

/**
 * Synchronizes an individual player's equipment.
 *
 * Existing weapons are preserved when the
 * configured weapon type remains unchanged.
 */
export function synchronizeDevelopmentMeleeEquipment(
    state: MeleeEquipmentState,
    playerId: string,
    player: MeleeEquipmentPlayer,
    enabled: boolean,
    weaponId: MeleeWeaponId,
): WeaponInstance | undefined {
    if (
        !enabled ||
        !player.alive ||
        player.faction !== "human"
    ) {
        clearEquippedMeleeWeapon(
            state,
            playerId,
        );

        return undefined;
    }

    const existing =
        getEquippedMeleeWeapon(
            state,
            playerId,
        );

    if (
        existing !== undefined &&
        existing.weaponId === weaponId
    ) {
        return existing;
    }

    return allocateMeleeWeapon(
        state,
        playerId,
        weaponId,
    );
}

/**
 * Synchronizes equipment for every player in
 * deterministic player identifier order.
 *
 * Also removes equipment belonging to players
 * who are no longer present in the room.
 */
export function synchronizeAllDevelopmentMeleeEquipment(
    state: MeleeEquipmentState,
    players: Readonly<
        Record<string, MeleeEquipmentPlayer>
    >,
    enabled: boolean,
    weaponId: MeleeWeaponId,
): void {
    const playerIds =
        Object.keys(players).sort();

    const activeKeys = new Set(
        playerIds.map(getEquipmentKey),
    );

    for (
        const key of Object.keys(
            state.equipped,
        ).sort()
    ) {
        if (!activeKeys.has(key)) {
            delete state.equipped[key];
        }
    }

    for (const playerId of playerIds) {
        const player = players[playerId];

        if (player === undefined) {
            continue;
        }

        synchronizeDevelopmentMeleeEquipment(
            state,
            playerId,
            player,
            enabled,
            weaponId,
        );
    }
}

/**
 * Calculates the effective statistics of a
 * player's currently equipped melee weapon.
 */
export function getEquippedMeleeStatistics(
    state: MeleeEquipmentState,
    playerId: string,
): EffectiveMeleeWeaponStatistics | undefined {
    const instance =
        getEquippedMeleeWeapon(
            state,
            playerId,
        );

    if (instance === undefined) {
        return undefined;
    }

    const statistics =
        calculateEffectiveWeaponStatistics(
            instance,
        );

    if (statistics.category !== "melee") {
        throw new Error(
            "Equipped weapon is not a melee weapon",
        );
    }

    return statistics;
}
