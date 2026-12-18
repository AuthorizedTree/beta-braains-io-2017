import type {
    PlayerFaction
} from "./player-faction.ts";

import type {
    PlayerCharacterType
} from "./character-type.ts";

/**
 * Historical record of a successful
 * authoritative player death transition.
 */
export interface DeathEvent {
    readonly tick: number;

    readonly playerId: string;

    readonly bodyId: number;

    readonly faction: PlayerFaction;

    readonly characterType: PlayerCharacterType;
}

/**
 * Ordered collection of recorded death events.
 */
export type DeathHistory = DeathEvent[];

/**
 * Create an independent death history for
 * a newly initialized game state.
 */
export function createDeathHistory(): DeathHistory {
    return [];
}