import type {
    PlayerState
} from "./player-state.ts";

/**
 * Minimal body information required
 * for player rendering eligibility.
 */
export interface PlayerRenderBody {
    readonly id: number;
}

/**
 * Resolve the physics body identifiers
 * of living players that can be rendered.
 *
 * This function does not remove players,
 * modify physics bodies, or change state.
 */
export function createVisiblePlayerBodyIds(
    players: Readonly<Record<string, PlayerState>>,

    bodies: readonly PlayerRenderBody[]
): number[] {
    const availableBodyIds =
        new Set(
            bodies.map(body => body.id)
        );

    const visibleBodyIds =
        new Set<number>();

    const playerIds =
        Object.keys(players).sort();

    for (const playerId of playerIds) {
        const player =
            players[playerId];

        // Dead players must not display
        // ordinary character visuals.
        if (player.alive !== true) {
            continue;
        }

        // Only include players with an
        // available render transform.
        if (
            !availableBodyIds.has(
                player.body
            )
        ) {
            continue;
        }

        visibleBodyIds.add(
            player.body
        );
    }

    return [...visibleBodyIds];
}