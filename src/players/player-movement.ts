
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

    scale: number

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

    const speed =
        getCharacterMovementSpeed(
            player.characterType
        ) / scale;

    return {
        x: moveX * speed,

        y: moveY * speed
    };
}
