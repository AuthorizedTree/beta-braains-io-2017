import type {
    PlayerState
} from "../players/player-state.ts";

/**
 * Physics body using the enabled-state API.
 */
interface EnabledCollisionBody {
    isEnabled(): boolean;

    setEnabled(enabled: boolean): void;
}

/**
 * Physics body using the active-state API.
 */
interface ActiveCollisionBody {
    isActive(): boolean;

    setActive(active: boolean): void;
}

/**
 * Supported physics body activation interfaces.
 */
export type PlayerCollisionBody =
    | EnabledCollisionBody
    | ActiveCollisionBody;

/**
 * Synchronize a player's physics participation
 * with its authoritative lifecycle state.
 *
 * Returns true only when the body's
 * activation state changes.
 */
export function synchronizePlayerCollisionBody(
    player: PlayerState,
    body: PlayerCollisionBody | undefined | null
): boolean {
    if (!body) {
        return false;
    }

    const shouldParticipate =
        player.alive === true;

    // Physics engines exposing the enabled API.
    if ("isEnabled" in body) {
        if (
            body.isEnabled() ===
            shouldParticipate
        ) {
            return false;
        }

        body.setEnabled(
            shouldParticipate
        );

        return true;
    }

    // Physics engines exposing the active API.
    if (
        body.isActive() ===
        shouldParticipate
    ) {
        return false;
    }

    body.setActive(
        shouldParticipate
    );

    return true;
}

/**
 * Synchronize all current player physics bodies
 * in deterministic player identifier order.
 *
 * Only existing bodies are modified.
 */
export function synchronizePlayerCollisionBodies(
    players: Readonly<Record<string, PlayerState>>,

    getBody: (
        bodyId: number
    ) => PlayerCollisionBody | undefined | null
): number {
    let changedBodies = 0;

    const playerIds =
        Object.keys(players).sort();

    for (const playerId of playerIds) {
        const player =
            players[playerId];

        if (!player) {
            continue;
        }

        const body =
            getBody(player.body);

        const changed =
            synchronizePlayerCollisionBody(
                player,
                body
            );

        if (changed) {
            changedBodies++;
        }
    }

    return changedBodies;
}

/**
 * Read the current physics participation
 * state without modifying the body.
 *
 * Returns null when the body is missing.
 */
export function getPlayerCollisionBodyEnabled(
    body: PlayerCollisionBody | undefined | null
): boolean | null {
    if (!body) {
        return null;
    }

    if ("isEnabled" in body) {
        return body.isEnabled();
    }

    return body.isActive();
}