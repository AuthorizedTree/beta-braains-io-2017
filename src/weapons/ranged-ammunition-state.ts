import {
    calculateEffectiveWeaponStatistics,
} from "./weapon-effective-statistics.ts";

import type {
    WeaponInstance,
} from "./weapon-instance.ts";

import {
    getRangedAmmunitionProfile
} from "./ranged-ammunition-definitions.ts";

import {
    isRangedWeaponId,

    type RangedWeaponId,
} from "./ranged-definitions.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

/**
 * Mutable ammunition belonging to one
 * player's equipped ranged weapon.
 */
export interface PlayerRangedAmmunition {
    readonly weaponId: RangedWeaponId;

    readonly magazineCapacity: number;

    loadedAmmo: number;

    reserveAmmo: number;

    reloadStartedTick: number | null;

    reloadUntilTick: number | null;

    /**
     * Identifies the individual weapon owning
     * this ammunition record.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly weaponInstanceId?: number;

    /**
     * Starting reserve ammunition belonging
     * to the individual weapon instance.
     */
    readonly instanceStartingReserveAmmo?: number;

    /**
     * Effective reload duration belonging to
     * this individual ranged weapon.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly instanceReloadSeconds?: number;

    /**
     * Effective interval between accepted shots
     * for this individual ranged weapon.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly instanceFireIntervalMs?: number;

    /**
     * Effective projectile range belonging to
     * this individual ranged weapon.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly instanceRange?: number;

    /**
     * Effective projectile knockback speed
     * belonging to this individual weapon.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly instanceKnockbackSpeed?: number;

    /**
     * Effective shooter recoil speed belonging
     * to this individual ranged weapon.
     *
     * Undefined for legacy base weapon testing.
     */
    readonly instanceRecoilSpeed?: number;
}

/**
 * Sparse ammunition collection indexed
 * by physical player body ID.
 */
export type RangedAmmunitionState =
    Partial<Record<number, PlayerRangedAmmunition>>;

/**
 * Initialize an empty ammunition collection.
 */
export function createRangedAmmunitionState():
    RangedAmmunitionState {

    return {};
}

/**
 * Create independent ammunition for
 * a newly equipped ranged weapon.
 */
export function createPlayerRangedAmmunition(
    weaponId: RangedWeaponId

): PlayerRangedAmmunition {
    const profile =
        getRangedAmmunitionProfile(weaponId);

    return {
        weaponId,

        magazineCapacity:
            profile.magazineCapacity,

        loadedAmmo:
            profile.magazineCapacity,

        reserveAmmo:
            profile.startingReserveAmmo,

        reloadStartedTick: null,

        reloadUntilTick: null
    };
}

/**
 * Retrieve the ammunition belonging
 * to a specific physical player body.
 */
export function getPlayerRangedAmmunition(
    state: RangedAmmunitionState,

    bodyId: number

): PlayerRangedAmmunition | undefined {
    return state[bodyId];
}

/**
 * Attempt to consume one round from
 * a player's equipped ranged weapon.
 *
 * Returns true only when ammunition
 * was successfully consumed.
 */
export function tryConsumeRangedRound(
    state: RangedAmmunitionState,

    bodyId: number,

    weaponId: RangedWeaponId

): boolean {
    const ammunition =
        getPlayerRangedAmmunition(
            state,
            bodyId
        );

    // Reject missing ammunition or
    // mismatched equipped weapons.
    if (
        !ammunition ||
        ammunition.weaponId !== weaponId
    ) {
        return false;
    }

    // Prevent firing during an active reload.
    if (
        ammunition.reloadStartedTick !== null ||
        ammunition.reloadUntilTick !== null
    ) {
        return false;
    }

    // Reject empty or invalid magazines.
    if (
        !Number.isSafeInteger(
            ammunition.loadedAmmo
        ) ||
        ammunition.loadedAmmo <= 0 ||
        ammunition.loadedAmmo >
            ammunition.magazineCapacity
    ) {
        return false;
    }

    // Consume exactly one round.
    ammunition.loadedAmmo -= 1;

    return true;
}

/**
 * Remove ammunition when a player
 * becomes ineligible or disconnects.
 */
export function clearPlayerRangedAmmunition(
    state: RangedAmmunitionState,

    bodyId: number

): void {
    delete state[bodyId];
}

/**
 * Maintain the development weapon's
 * ammunition state without refilling it
 * during ordinary simulation ticks.
 */
export function synchronizeRangedAmmunition(
    state: RangedAmmunitionState,

    player: PlayerState,

    enabled: boolean,

    weaponId: RangedWeaponId

): void {
    if (
        !Number.isSafeInteger(player.body) ||
        player.body < 0
    ) {
        throw new Error(
            "Invalid ammunition body ID"
        );
    }

    // Only active, armed humans receive ammunition.
    if (
        !enabled ||
        !player.alive ||
        player.faction !== "human"
    ) {
        clearPlayerRangedAmmunition(
            state,
            player.body
        );

        return;
    }

    const current = state[player.body];

    // Preserve ammunition already assigned
    // to this equipped weapon.
    if (
        current &&
        current.weaponId === weaponId
    ) {
        return;
    }

    // Initialize a newly equipped
    // development weapon.
    state[player.body] =
        createPlayerRangedAmmunition(
            weaponId
        );
}

/**
 * Create an independent serializable
 * ammunition snapshot for rendering.
 */
export function createRangedAmmunitionSnapshot(
    state: RangedAmmunitionState

): RangedAmmunitionState {
    const snapshot =
        createRangedAmmunitionState();

    const bodyIds = Object.keys(state)
        .map(Number)
        .sort((a, b) => a - b);

    for (const bodyId of bodyIds) {
        const ammunition = state[bodyId];

        if (!ammunition) {
            continue;
        }

        snapshot[bodyId] = {
            ...ammunition
        };
    }

    return snapshot;
}
/**
 * Restore a weapon's ammunition for
 * the beginning of a new match.
 *
 * This must only be called by the
 * authoritative match-start lifecycle.
 */
export function replenishRangedAmmunitionForMatch(
    ammunition: PlayerRangedAmmunition
): void {
    const profile =
        getRangedAmmunitionProfile(
            ammunition.weaponId
        );

    // Restore a full magazine.
    ammunition.loadedAmmo =
        ammunition.magazineCapacity;

    // Restore the individual weapon's starting reserve.
    // Fall back to the base profile for legacy weapons.
    ammunition.reserveAmmo =
        ammunition.instanceStartingReserveAmmo ??
        profile.startingReserveAmmo;

    // Reloads from a previous match
    // must not carry into the next match.
    ammunition.reloadStartedTick = null;

    ammunition.reloadUntilTick = null;
}


/**
 * Synchronizes ammunition belonging to an
 * individual randomized ranged weapon.
 *
 * Existing ammunition is preserved when the
 * equipped instance has not changed.
 */
export function synchronizeIndividualRangedAmmunition(
    state: RangedAmmunitionState,

    player: PlayerState,

    enabled: boolean,

    weapon: WeaponInstance | undefined,
): void {
    // Remove ammunition for ineligible players.
    if (
        !enabled ||

        !player.alive ||

        player.faction !== "human" ||

        !weapon
    ) {
        clearPlayerRangedAmmunition(
            state,

            player.body,
        );

        return;
    }

    if (
        !isRangedWeaponId(
            weapon.weaponId,
        )
    ) {
        throw new RangeError(
            "Individual ammunition requires a ranged weapon",
        );
    }

    const existing =
        getPlayerRangedAmmunition(
            state,

            player.body,
        );

    // Most important requirement:
    // never refill an existing weapon instance.
    if (
        existing &&

        existing.weaponInstanceId ===
            weapon.instanceId &&

        existing.weaponId ===
            weapon.weaponId
    ) {
        return;
    }

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    if (
        statistics.category !== "ranged"
    ) {
        throw new Error(
            "Expected ranged weapon statistics",
        );
    }

    const magazineCapacity =
        statistics.magazineCapacity;

    const startingReserveAmmo =
        statistics.startingReserveAmmo;

    const reloadSeconds =
        statistics.reloadSeconds;

    const fireIntervalMs =
        statistics.fireIntervalMs;

    const range =
        statistics.range;
    
    const knockbackSpeed =
        statistics.knockbackSpeed;

    const recoilSpeed =
        statistics.recoilSpeed;

    if (
        !Number.isFinite(recoilSpeed) ||

        recoilSpeed < 0
    ) {
        throw new RangeError(
            "Invalid individual recoil speed",
        );
    }

    if (
        !Number.isFinite(knockbackSpeed) ||

        knockbackSpeed < 0
    ) {
        throw new RangeError(
            "Invalid individual projectile knockback speed",
        );
    }

    if (
        !Number.isFinite(range) ||

        range <= 0
    ) {
        throw new RangeError(
            "Invalid individual projectile range",
        );
    }

    // Validate ammunition before changing state.
    if (
        !Number.isSafeInteger(
            magazineCapacity,
        ) ||

        magazineCapacity <= 0
    ) {
        throw new RangeError(
            "Invalid individual magazine capacity",
        );
    }

    if (
        !Number.isSafeInteger(
            startingReserveAmmo,
        ) ||

        startingReserveAmmo < 0
    ) {
        throw new RangeError(
            "Invalid individual reserve ammunition",
        );
    }

    // NEW: Validate the individual reload duration.
    if (
        !Number.isFinite(
            reloadSeconds,
        ) ||

        reloadSeconds <= 0
    ) 
    // Validate the individual reload duration.
    if (
        !Number.isFinite(
            reloadSeconds,
        ) ||

        reloadSeconds <= 0
    ) {
        throw new RangeError(
            "Invalid individual reload duration",
        );
    }

    // NEW: Validate the individual firing interval.
    if (
        !Number.isFinite(fireIntervalMs) ||

        fireIntervalMs <= 0
    ) {
        throw new RangeError(
            "Invalid individual firing interval",
        );
    }

    // Use the existing ammunition initializer
    // to preserve the established reload fields.
    const freshState:
        RangedAmmunitionState = {};



    synchronizeRangedAmmunition(
        freshState,

        player,

        true,

        weapon.weaponId,
    );

    const base =
        getPlayerRangedAmmunition(
            freshState,

            player.body,
        );

    if (!base) {
        throw new Error(
            "Failed to initialize individual ammunition",
        );
    }

    // Initialize the newly equipped development
    // weapon with its individual ammunition values.
    state[player.body] = {
        ...base,

        weaponInstanceId:
            weapon.instanceId,

        instanceStartingReserveAmmo:
            startingReserveAmmo,

        instanceReloadSeconds:
            reloadSeconds,

        instanceFireIntervalMs:
            fireIntervalMs,

        instanceRange:
            range,

        instanceKnockbackSpeed:
            knockbackSpeed,

        instanceRecoilSpeed:
            recoilSpeed,

        magazineCapacity,

        loadedAmmo:
            magazineCapacity,

        reserveAmmo:
            startingReserveAmmo,
    };
}
