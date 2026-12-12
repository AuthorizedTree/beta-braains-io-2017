
import {
    GAME_CONFIG
} from "../config/game-config.ts";

/**
 * Supported gameplay environments.
 */
export type GameplayMode =
    | "safe-lobby"
    | "development-test"
    | "inactive";

/**
 * Centralized gameplay permissions.
 */
export interface GameplayRules {
    readonly mode: GameplayMode;

    readonly allowZombieCharacters: boolean;

    readonly allowInfectionContactDetection: boolean;

    readonly allowInfection: boolean;

    readonly allowWeaponKnockback: boolean;
}

/**
 * Ordinary Fortress lobby gameplay.
 */
export const SAFE_LOBBY_RULES: GameplayRules =
    Object.freeze({
        mode: "safe-lobby",

        allowZombieCharacters: false,

        allowInfectionContactDetection: false,

        allowInfection: false,

        allowWeaponKnockback: false
    });

/**
 * Controlled human and zombie development testing.
 */
export const DEVELOPMENT_TEST_RULES: GameplayRules =
    Object.freeze({
        mode: "development-test",

        allowZombieCharacters: true,

        allowInfectionContactDetection: true,

        // Infection will be enabled in Step 7.9.
        allowInfection: false,

        // Knockback will be implemented in Step 7.11.
        allowWeaponKnockback: false
    });

/**
 * Maps without an active gameplay implementation.
 */
export const INACTIVE_RULES: GameplayRules =
    Object.freeze({
        mode: "inactive",

        allowZombieCharacters: false,

        allowInfectionContactDetection: false,

        allowInfection: false,

        allowWeaponKnockback: false
    });

/**
 * Resolve gameplay permissions for the current map.
 */
export function getGameplayRules(
    mapId: string,
    enableDevelopmentTest: boolean = false
): GameplayRules {
    if (
        mapId === GAME_CONFIG.world.initialMapId
    ) {
        return enableDevelopmentTest === true
            ? DEVELOPMENT_TEST_RULES
            : SAFE_LOBBY_RULES;
    }

    // Destination match permissions will be
    // introduced with the round system.
    return INACTIVE_RULES;
}
