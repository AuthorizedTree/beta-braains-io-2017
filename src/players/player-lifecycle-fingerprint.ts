import type {
    GameState
} from "../game/game-state.ts";

/**
 * Create a deterministic fingerprint of a player's
 * authoritative lifecycle state.
 *
 * This operation must never modify the simulation.
 */
export function createPlayerLifecycleFingerprint(
    state: Pick<GameState, "players" | "deathHistory">,

    playerId: string,

    bodyEnabled: boolean | null
): string {
    const player = state.players[playerId];

    if (!player) {
        return "none";
    }

    // Preserve the authoritative event ordering.
    const deathEvents = state.deathHistory
        .filter(event =>
            event.playerId === playerId
        )
        .map(event => [
            event.tick,
            event.playerId,
            event.bodyId,
            event.faction,
            event.characterType
        ]);

    return JSON.stringify([
        player.body,

        player.spawnSlot,

        player.alive,

        player.faction,

        player.characterType,

        player.health,

        player.stamina,

        player.move[0],

        player.move[1],

        player.aim,

        player.fireHeld,

        player.secondaryHeld,

        player.firePress,

        player.secondaryPress,

        bodyEnabled,

        deathEvents
    ]);
}