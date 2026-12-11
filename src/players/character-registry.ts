
import {
    assertPlayerFaction,
    type PlayerFaction
} from "./player-faction.ts";

import {
    type CharacterDefinition
} from "./character-definition.ts";

import {
    HUMAN_CHARACTER_DEFINITION
} from "./human-definition.ts";

/**
 * Registered playable character definitions.
 *
 * The registry is temporarily partial because
 * the zombie definition will be added in Step 7.4.
 */
export const CHARACTER_DEFINITIONS:
    Readonly<
        Partial<
            Record<
                PlayerFaction,
                CharacterDefinition
            >
        >
    > = Object.freeze({
        human: HUMAN_CHARACTER_DEFINITION
    });

/**
 * Determine whether a supported faction
 * currently has a registered definition.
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
 * for a supported player faction.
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
