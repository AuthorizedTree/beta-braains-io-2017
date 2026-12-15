import {
    calculateIndividualReloadTicks,
} from "./individual-reload-timing.ts";

import {
    getRangedAmmunitionProfile
} from "./ranged-ammunition-definitions.ts";

import type {
    PlayerRangedAmmunition,
    RangedAmmunitionState
} from "./ranged-ammunition-state.ts";

import type {
    RangedWeaponId
} from "./ranged-definitions.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

/**
 * Last processed reload key sequence,
 * indexed by physical player body ID.
 */
export type RangedReloadPressState =
    Record<number, number>;

/**
 * Convert magazine reload duration
 * into authoritative simulation ticks.
 */
export function getRangedReloadTicks(
    weaponId: RangedWeaponId,

    tickRate: number = 20

): number {
    if (
        !Number.isSafeInteger(tickRate) ||
        tickRate <= 0
    ) {
        throw new Error(
            "Invalid reload tick rate"
        );
    }

    const profile =
        getRangedAmmunitionProfile(weaponId);

    return Math.max(
        1,

        Math.ceil(
            profile.reloadSeconds * tickRate
        )
    );
}

/**
 * Determine whether a weapon
 * is currently reloading.
 */
export function isRangedReloading(
    ammunition: PlayerRangedAmmunition
): boolean {
    return (
        ammunition.reloadStartedTick !== null ||
        ammunition.reloadUntilTick !== null
    );
}

/**
 * Start reloading an equipped weapon.
 *
 * Ammunition remains unchanged until
 * the reload completes.
 */
export function tryStartRangedReload(
    ammunition: PlayerRangedAmmunition,

    currentTick: number,

    tickRate: number = 20

): boolean {
    if (
        !Number.isSafeInteger(currentTick) ||
        currentTick < 0
    ) {
        throw new Error(
            "Invalid reload start tick"
        );
    }

    if (isRangedReloading(ammunition)) {
        return false;
    }

    if (
        !Number.isSafeInteger(
            ammunition.loadedAmmo
        ) ||
        ammunition.loadedAmmo < 0 ||
        ammunition.loadedAmmo >=
            ammunition.magazineCapacity
    ) {
        return false;
    }

    if (
        !Number.isSafeInteger(
            ammunition.reserveAmmo
        ) ||
        ammunition.reserveAmmo <= 0
    ) {
        return false;
    }
    
    const duration =
        ammunition.instanceReloadSeconds !== undefined
            ? calculateIndividualReloadTicks(
                ammunition.instanceReloadSeconds,

                tickRate,
            )
            : getRangedReloadTicks(
                ammunition.weaponId,

                tickRate,
            );

    ammunition.reloadStartedTick =
        currentTick;

    ammunition.reloadUntilTick =
        currentTick + duration;

    return true;
}

/**
 * Start an automatic reload when
 * the magazine becomes completely empty.
 */
export function tryStartAutomaticRangedReload(
    ammunition: PlayerRangedAmmunition,

    currentTick: number,

    tickRate: number = 20

): boolean {
    if (ammunition.loadedAmmo !== 0) {
        return false;
    }

    return tryStartRangedReload(
        ammunition,

        currentTick,

        tickRate
    );
}

/**
 * Complete a reload when its
 * authoritative deadline is reached.
 *
 * Returns the number of transferred rounds.
 */
export function completeRangedReload(
    ammunition: PlayerRangedAmmunition,

    currentTick: number

): number {
    if (
        !Number.isSafeInteger(currentTick) ||
        currentTick < 0
    ) {
        throw new Error(
            "Invalid reload completion tick"
        );
    }

    if (
        ammunition.reloadStartedTick === null ||
        ammunition.reloadUntilTick === null ||
        currentTick < ammunition.reloadUntilTick
    ) {
        return 0;
    }

    const missingAmmo =
        ammunition.magazineCapacity -
        ammunition.loadedAmmo;

    const transfer = Math.max(
        0,

        Math.min(
            missingAmmo,

            ammunition.reserveAmmo
        )
    );

    ammunition.loadedAmmo += transfer;

    ammunition.reserveAmmo -= transfer;

    ammunition.reloadStartedTick = null;

    ammunition.reloadUntilTick = null;

    return transfer;
}

/**
 * Process a synchronized R-key press.
 *
 * Repeated or rejected presses are not
 * queued for future reload attempts.
 */
export function processManualRangedReloadPress(
    ammunitionState: RangedAmmunitionState,

    consumedPresses: RangedReloadPressState,

    player: PlayerState,

    reloadPress: number,

    currentTick: number,

    tickRate: number,

    enabled: boolean

): boolean {
    if (
        !Number.isInteger(reloadPress) ||
        reloadPress < 0 ||
        reloadPress > 255
    ) {
        return false;
    }

    const previousPress =
        consumedPresses[player.body] ?? 0;

    // Consume the input regardless of
    // whether reloading is permitted.
    consumedPresses[player.body] =
        reloadPress;

    if (reloadPress === previousPress) {
        return false;
    }

    if (
        !enabled ||
        !player.alive ||
        player.faction !== "human"
    ) {
        return false;
    }

    const ammunition =
        ammunitionState[player.body];

    if (!ammunition) {
        return false;
    }

    return tryStartRangedReload(
        ammunition,

        currentTick,

        tickRate
    );
}