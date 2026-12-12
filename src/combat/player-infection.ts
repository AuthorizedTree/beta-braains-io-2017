
import {
    getCharacterDefinition
} from "../players/character-registry.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

import type {
    InfectionContact
} from "../players/player-contact.ts";

/**
 * Probability that an infected human
 * becomes a purple zombie.
 *
 * 0.05 = 5% probability.
 */
export const PURPLE_ZOMBIE_INFECTION_CHANCE = 0.05;

export type InfectedCharacterType =
    | "green-zombie"
    | "purple-zombie";

export interface InfectionResult {
    readonly zombieId: string;

    readonly humanId: string;

    readonly characterType: InfectedCharacterType;

    readonly tick: number;
}

/**
 * Generate a deterministic pseudorandom
 * infection roll in the range [0, 1).
 */
export function getInfectionRoll(
    mapId: string,
    tick: number,
    humanId: string
): number {
    if (
        !Number.isSafeInteger(tick) ||
        tick < 0
    ) {
        throw new Error(
            "Invalid infection simulation tick"
        );
    }

    const key = JSON.stringify([
        mapId,
        tick,
        humanId
    ]);

    let hash = 2166136261;

    for (let i = 0; i < key.length; i++) {
        hash ^= key.charCodeAt(i);

        hash = Math.imul(
            hash,
            16777619
        );
    }

    // Mix the hash to improve distribution.
    hash ^= hash >>> 16;

    hash = Math.imul(
        hash,
        0x85ebca6b
    );

    hash ^= hash >>> 13;

    hash = Math.imul(
        hash,
        0xc2b2ae35
    );

    hash ^= hash >>> 16;

    return (hash >>> 0) / 4294967296;
}

/**
 * Select the result of a successful infection.
 */
export function selectInfectedCharacterType(
    roll: number,

    purpleChance: number =
        PURPLE_ZOMBIE_INFECTION_CHANCE

): InfectedCharacterType {
    if (
        !Number.isFinite(roll) ||
        roll < 0 ||
        roll >= 1
    ) {
        throw new Error(
            "Invalid infection roll"
        );
    }

    if (
        !Number.isFinite(purpleChance) ||
        purpleChance < 0 ||
        purpleChance > 1
    ) {
        throw new Error(
            "Invalid purple zombie probability"
        );
    }

    return roll < purpleChance
        ? "purple-zombie"
        : "green-zombie";
}

/**
 * Resolve valid infection contacts.
 *
 * Contact candidates are collected before
 * transformations are applied.
 *
 * This prevents duplicate infections and
 * same-tick chain transformations.
 */
export function applyInfectionContacts(
    players: Record<string, PlayerState>,

    contacts: readonly InfectionContact[],

    mapId: string,

    tick: number,

    allowInfection: boolean,

    purpleChance: number =
        PURPLE_ZOMBIE_INFECTION_CHANCE

): InfectionResult[] {
    if (allowInfection !== true) {
        return [];
    }

    // Validate the configured probability.
    selectInfectedCharacterType(
        0,
        purpleChance
    );

    const candidates =
        new Map<string, string>();

    // Collect eligible infection targets.
    for (const contact of contacts) {
        const { zombieId, humanId } =
            contact;

        if (
            zombieId === humanId ||
            !Object.hasOwn(players, zombieId) ||
            !Object.hasOwn(players, humanId)
        ) {
            continue;
        }

        const zombie = players[zombieId];

        const human = players[humanId];

        if (
            !zombie.alive ||
            !human.alive ||
            zombie.faction !== "zombie" ||
            human.faction !== "human"
        ) {
            continue;
        }

        const existingSource =
            candidates.get(humanId);

        // Deterministic tie breaker if several
        // zombies touch the same human.
        if (
            existingSource === undefined ||
            zombieId < existingSource
        ) {
            candidates.set(
                humanId,
                zombieId
            );
        }
    }

    const results: InfectionResult[] = [];

    const zombieDefinition =
        getCharacterDefinition("zombie");

    // Stable transformation order.
    const humanIds =
        [...candidates.keys()].sort();

    for (const humanId of humanIds) {
        const human = players[humanId];

        const zombieId =
            candidates.get(humanId)!;

        const roll = getInfectionRoll(
            mapId,
            tick,
            humanId
        );

        const characterType =
            selectInfectedCharacterType(
                roll,
                purpleChance
            );

        // Transform the existing player.
        human.faction = "zombie";

        human.characterType = characterType;

        // Retain compatibility with our
        // existing resource state.
        human.health =
            zombieDefinition.maxHealth;

        human.stamina =
            zombieDefinition.maxStamina;

        results.push({
            zombieId,

            humanId,

            characterType,

            tick
        });
    }

    return results;
}
