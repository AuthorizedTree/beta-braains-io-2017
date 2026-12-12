
import {
    assertPlayerFaction,
    type PlayerFaction
} from "./player-faction.ts";

import type {
    CharacterDefinition
} from "./character-definition.ts";

import {
    HUMAN_CHARACTER_DEFINITION
} from "./human-definition.ts";

import {
    ZOMBIE_CHARACTER_DEFINITION
} from "./zombie-definition.ts";

/**
 * Complete registry of supported
 * playable character definitions.
 */
export const CHARACTER_DEFINITIONS:
    Readonly<
        Record<
            PlayerFaction,
            CharacterDefinition
        >
    > = Object.freeze({
        human: HUMAN_CHARACTER_DEFINITION,

        zombie: ZOMBIE_CHARACTER_DEFINITION
    });

/**
 * Determine whether a supported faction
 * has a registered character definition.
 */
export function hasCharacterDefinition(
    faction: unknown
): boolean {
    assertPlayerFaction(faction);

    return Object.hasOwn(
        CHARACTER_DEFINITIONS,
        faction
    );
}

/**
 * Retrieve the registered definition
 * for a supported faction.
 */
export function getCharacterDefinition(
    faction: unknown
): CharacterDefinition {
    assertPlayerFaction(faction);

    const definition =
        CHARACTER_DEFINITIONS[faction];

    if (!definition) {
        throw new Error(
            `Character definition not registered: ${faction}`
        );
    }

    return definition;
}
