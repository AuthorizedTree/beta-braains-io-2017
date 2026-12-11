
import {
    isPlayerFaction,
    type PlayerFaction
} from "./player-faction.ts";

/**
 * Shared configuration for a playable
 * human or zombie character.
 *
 * These values describe character properties,
 * not the mutable state of an individual player.
 */
export interface CharacterDefinition {
    readonly faction: PlayerFaction;

    // Health and stamina limits.
    readonly maxHealth: number;
    readonly maxStamina: number;

    // Movement speed in world pixels per second.
    readonly movementSpeed: number;

    // Collision radius in world pixels.
    readonly collisionRadius: number;

    // Physics fixture density.
    readonly density: number;

    // Whether this character supports sprinting.
    readonly canSprint: boolean;
}

/**
 * Determine whether a value is a finite
 * positive number.
 */
function isPositiveNumber(
    value: unknown
): value is number {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
    );
}

/**
 * Determine whether a value is a finite
 * nonnegative number.
 */
function isNonNegativeNumber(
    value: unknown
): value is number {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0
    );
}

/**
 * Validate character configuration data
 * at runtime.
 */
export function isCharacterDefinition(
    value: unknown
): value is CharacterDefinition {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    const definition =
        value as Record<string, unknown>;

    return (
        isPlayerFaction(definition.faction) &&

        isPositiveNumber(
            definition.maxHealth
        ) &&

        isNonNegativeNumber(
            definition.maxStamina
        ) &&

        isPositiveNumber(
            definition.movementSpeed
        ) &&

        isPositiveNumber(
            definition.collisionRadius
        ) &&

        isPositiveNumber(
            definition.density
        ) &&

        typeof definition.canSprint ===
            "boolean"
    );
}

/**
 * Reject invalid character definitions
 * before they are used by gameplay systems.
 */
export function assertCharacterDefinition(
    value: unknown
): asserts value is CharacterDefinition {
    if (!isCharacterDefinition(value)) {
        throw new Error(
            "Invalid character definition"
        );
    }
}
