
import {
    getCharacterDefinition
} from "./character-registry.ts";

import {
    getCharacterFaction
} from "./character-type.ts";

import type {
    PlayerState
} from "./player-state.ts";


/**
 * Maximum supported flat weapon movement speed bonus.
 */
export const MAX_WEAPON_SPEED_BONUS = 15;

/**
 * Validates and bounds a weapon movement speed bonus.
 *
 * Weapon bonuses currently represent additional
 * world pixels per second.
 */
export function clampWeaponSpeedBonus(
    bonus: number
): number {
    if (!Number.isFinite(bonus)) {
        throw new RangeError(
            "Weapon speed bonus must be finite"
        );
    }

    return Math.max(
        0,

        Math.min(
            MAX_WEAPON_SPEED_BONUS,
            bonus
        )
    );
}


/**
 * Calculates the effective character movement speed.
 *
 * Both input and output are expressed in
 * world pixels per second.
 */
export function calculateEffectiveMovementSpeed(
    baseMovementSpeed: number,

    weaponSpeedBonus: number = 0
): number {
    if (
        !Number.isFinite(baseMovementSpeed) ||
        baseMovementSpeed < 0
    ) {
        throw new RangeError(
            "Base movement speed must be nonnegative and finite"
        );
    }

    return (
        baseMovementSpeed +
        clampWeaponSpeedBonus(
            weaponSpeedBonus
        )
    );
}


/**
 * Provisional movement speed for the
 * special faster purple zombie.
 *
 * Expressed in world pixels per second.
 */
export const PURPLE_ZOMBIE_MOVEMENT_SPEED = 230;

/**
 * Retrieve the base movement speed
 * for a specific character type.
 */
export function getCharacterMovementSpeed(
    characterType: unknown
): number {
    const faction =
        getCharacterFaction(characterType);

    if (characterType === "purple-zombie") {
        return PURPLE_ZOMBIE_MOVEMENT_SPEED;
    }

    return getCharacterDefinition(faction)
        .movementSpeed;
}

/**
 * Physics-space player velocity.
 */
export interface PlayerMovementVelocity {
    readonly x: number;
    readonly y: number;
}

/**
 * Calculate authoritative movement velocity
 * from normalized player input.
 *
 * Movement speed is converted from world
 * pixels per second to physics metres
 * per second.
 */
export function calculatePlayerMovementVelocity(
    player: Pick<
        PlayerState,
        "characterType" |
        "faction" |
        "move" |
        "alive"
    >,

    scale: number,
    weaponSpeedBonus: number = 0

): PlayerMovementVelocity {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid player movement scale"
        );
    }

    // Inactive players cannot move.
    if (!player.alive) {
        return {
            x: 0,
            y: 0
        };
    }

    const expectedFaction =
        getCharacterFaction(
            player.characterType
        );

    if (player.faction !== expectedFaction) {
        throw new Error(
            "Inconsistent player character faction"
        );
    }

    const [moveX, moveY] = player.move;

    if (
        !Number.isFinite(moveX) ||
        !Number.isFinite(moveY)
    ) {
        throw new Error(
            "Invalid normalized player movement"
        );
    }

    const baseMovementSpeed =
        getCharacterMovementSpeed(
            player.characterType
        );

    // Only eligible living humans receive
    // equipped weapon movement bonuses.
    const applicableWeaponSpeedBonus =
        player.alive &&
        player.faction === "human"
            ? weaponSpeedBonus
            : 0;

    const effectiveMovementSpeed =
        calculateEffectiveMovementSpeed(
            baseMovementSpeed,

            applicableWeaponSpeedBonus
        );

    const speed =
        effectiveMovementSpeed / scale;

    return {
        x: moveX * speed,

        y: moveY * speed
    };
}
