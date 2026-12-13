import {
    getRangedAmmunitionProfile
} from "./ranged-ammunition-definitions.ts";

import type {
    RangedWeaponId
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

    // Restore the configured starting reserve.
    ammunition.reserveAmmo =
        profile.startingReserveAmmo;

    // Reloads from a previous match
    // must not carry into the next match.
    ammunition.reloadStartedTick = null;

    ammunition.reloadUntilTick = null;
}