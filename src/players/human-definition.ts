
import {
    GAME_CONFIG
} from "../config/game-config.ts";

import {
    assertCharacterDefinition,
    type CharacterDefinition
} from "./character-definition.ts";

/**
 * Default human character configuration.
 *
 * These are provisional development values
 * based on our existing Fortress gameplay.
 *
 * Exact historical character attributes
 * remain subject to verification.
 */
export const HUMAN_CHARACTER_DEFINITION =
    Object.freeze({
        faction: "human",

        maxHealth:
            GAME_CONFIG.player.startingHealth,

        maxStamina:
            GAME_CONFIG.player.startingStamina,

        movementSpeed:
            GAME_CONFIG.player.movementSpeed,

        collisionRadius:
            GAME_CONFIG.player.radius,

        // Preserve existing player fixture density.
        density: 2,

        // Sprinting will be implemented later.
        canSprint: true

    } satisfies CharacterDefinition);

/**
 * Validate the registered human configuration
 * when the module is initialized.
 */
assertCharacterDefinition(
    HUMAN_CHARACTER_DEFINITION
);
