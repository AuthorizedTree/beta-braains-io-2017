
import {
    GAME_CONFIG
} from "../config/game-config.ts";

import {
    assertCharacterDefinition,
    type CharacterDefinition
} from "./character-definition.ts";

/**
 * Default zombie character configuration.
 *
 * These are provisional development values.
 * Exact historical zombie attributes
 * remain subject to verification.
 */
export const ZOMBIE_CHARACTER_DEFINITION =
    Object.freeze({
        faction: "zombie",

        maxHealth: 150,

        // Zombies do not currently use stamina.
        maxStamina: 0,

        // Provisional zombie movement speed.
        movementSpeed: 190,

        // Preserve existing player collision geometry.
        collisionRadius:
            GAME_CONFIG.player.radius,

        // Preserve existing player fixture density.
        density: 2,

        canSprint: false

    } satisfies CharacterDefinition);

/**
 * Validate the zombie configuration
 * during module initialization.
 */
assertCharacterDefinition(
    ZOMBIE_CHARACTER_DEFINITION
);
