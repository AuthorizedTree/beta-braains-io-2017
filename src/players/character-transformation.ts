import {
    getCharacterFaction,
    type PlayerCharacterType
} from "./character-type.ts";

import {
    getCharacterDefinition
} from "./character-registry.ts";

import type {
    PlayerState
} from "./player-state.ts";

export type ZombieCharacterType = Exclude<
    PlayerCharacterType,
    "human"
>;

/**
 * Transform an active human into a zombie
 * without replacing their physical body.
 *
 * The caller is responsible for validating
 * gameplay permissions and transformation eligibility.
 */
export function transformHumanToZombie(
    player: PlayerState,

    characterType: ZombieCharacterType
): boolean {
    if (
        getCharacterFaction(characterType) !== "zombie"
    ) {
        throw new Error(
            "Transformation target must be a zombie"
        );
    }

    if (
        !player.alive ||
        player.faction !== "human" ||
        player.characterType !== "human"
    ) {
        return false;
    }

    const humanDefinition =
        getCharacterDefinition("human");

    const zombieDefinition =
        getCharacterDefinition("zombie");

    // Transformations currently preserve
    // the existing physical body.
    if (
        humanDefinition.collisionRadius !==
            zombieDefinition.collisionRadius ||

        humanDefinition.density !==
            zombieDefinition.density
    ) {
        throw new Error(
            "Incompatible transformation physics"
        );
    }

    player.faction = "zombie";

    player.characterType = characterType;

    // Legacy resource compatibility.
    // Health does not determine infection.
    player.health =
        zombieDefinition.maxHealth;

    player.stamina =
        zombieDefinition.maxStamina;

    return true;
}