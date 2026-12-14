
import {
    createCharacterPlayerState,
    type PlayerState,
} from "./player-state.ts";

/**
 * Maximum stamina modifier in the current
 * provisional weapon generation configuration.
 */
export const MAX_WEAPON_STAMINA_BONUS = 30;

/**
 * Calculated stamina statistics.
 */
export interface PlayerStaminaCapacity {
    readonly baseCapacity: number;

    readonly staminaBonus: number;

    readonly maximumStamina: number;
}

/**
 * Serializable stamina statistics for rendering.
 */
export interface PlayerStaminaSnapshot
    extends PlayerStaminaCapacity {

    readonly currentStamina: number;
}

/**
 * Validates and bounds an individual weapon
 * stamina modifier.
 */
export function clampWeaponStaminaBonus(
    bonus: number,
): number {
    if (!Number.isSafeInteger(bonus)) {
        throw new RangeError(
            "Weapon stamina bonus must be a safe integer",
        );
    }

    return Math.max(
        0,

        Math.min(
            MAX_WEAPON_STAMINA_BONUS,
            bonus,
        ),
    );
}

/**
 * Calculates a maximum stamina capacity.
 */
export function calculateMaximumStamina(
    baseCapacity: number,

    weaponStaminaBonus: number = 0,
): number {
    if (
        !Number.isFinite(baseCapacity) ||
        baseCapacity < 0
    ) {
        throw new RangeError(
            "Base stamina capacity must be nonnegative and finite",
        );
    }

    return (
        baseCapacity +
        clampWeaponStaminaBonus(
            weaponStaminaBonus,
        )
    );
}

/**
 * Retrieves the original stamina capacity
 * for the player's current character type.
 *
 * Until a separate base maximum stamina
 * accessor is established, use the character
 * factory's configured starting stamina.
 *
 * The existing player is never modified here.
 */
export function getBaseStaminaCapacity(
    player: PlayerState,
): number {
    const initialState =
        createCharacterPlayerState(
            player.body,

            player.spawnSlot,

            player.characterType,
        );

    return initialState.stamina;
}

/**
 * Derives a player's current stamina capacity.
 *
 * Only living humans can receive weapon
 * stamina modifiers.
 */
export function getPlayerStaminaCapacity(
    player: PlayerState,

    weaponStaminaBonus: number = 0,
): PlayerStaminaCapacity {
    const baseCapacity =
        getBaseStaminaCapacity(player);

    const staminaBonus =
        player.alive &&
        player.faction === "human"
            ? clampWeaponStaminaBonus(
                weaponStaminaBonus,
            )
            : 0;

    const maximumStamina =
        calculateMaximumStamina(
            baseCapacity,

            staminaBonus,
        );

    return {
        baseCapacity,

        staminaBonus,

        maximumStamina,
    };
}

/**
 * Clamps current stamina to the available
 * capacity without replenishing stamina.
 */
export function clampCurrentStamina(
    currentStamina: number,

    maximumStamina: number,
): number {
    if (!Number.isFinite(currentStamina)) {
        throw new RangeError(
            "Current stamina must be finite",
        );
    }

    if (
        !Number.isFinite(maximumStamina) ||
        maximumStamina < 0
    ) {
        throw new RangeError(
            "Maximum stamina must be nonnegative and finite",
        );
    }

    return Math.max(
        0,

        Math.min(
            currentStamina,

            maximumStamina,
        ),
    );
}

/**
 * Synchronizes the player's authoritative
 * stamina with their effective capacity.
 *
 * Equipping a weapon does not refill stamina.
 * Removing a weapon clamps excess stamina.
 */
export function synchronizePlayerStamina(
    player: PlayerState,

    weaponStaminaBonus: number = 0,
): PlayerStaminaSnapshot {
    const capacity =
        getPlayerStaminaCapacity(
            player,

            weaponStaminaBonus,
        );

    player.stamina =
        clampCurrentStamina(
            player.stamina,

            capacity.maximumStamina,
        );

    return {
        ...capacity,

        currentStamina:
            player.stamina,
    };
}

/**
 * Creates read-only stamina statistics
 * for browser rendering and diagnostics.
 *
 * Unlike synchronization, this function
 * never modifies authoritative state.
 */
export function createPlayerStaminaSnapshot(
    player: PlayerState,

    weaponStaminaBonus: number = 0,
): PlayerStaminaSnapshot {
    return {
        ...getPlayerStaminaCapacity(
            player,

            weaponStaminaBonus,
        ),

        currentStamina:
            player.stamina,
    };
}
