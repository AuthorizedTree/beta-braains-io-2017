import {
    createAvailableDiagnosticSection,

    createDisabledDiagnosticSection,

    createUnavailableDiagnosticSection,

    type GameplayDiagnosticSection

} from "./gameplay-debug-snapshot.ts";


/**
 * Existing synchronized death event structure.
 */
export interface LifecycleDeathEventDiagnostic {
    readonly tick: number;

    readonly playerId: string;

    readonly bodyId: number;

    readonly faction: string;

    readonly characterType: string;
}


/**
 * Current physical presence of a body identifier
 * associated with a recorded death event.
 */
export interface LifecycleDeathBodyDiagnostic {
    readonly playerId: string;

    readonly bodyId: number;

    readonly bodyPresent: boolean;
}


/**
 * Player-specific lifecycle information supplied
 * by the synchronized simulation renderer.
 */
export interface LifecyclePlayerDiagnostic {
    readonly bodyId: number;

    readonly spawnSlot: number;

    readonly faction: string;

    readonly characterType: string;

    readonly alive: boolean;

    readonly health: number;

    readonly bodyPresent: boolean;

    readonly bodyEnabled: boolean | null;

    readonly respawnEligible?: boolean;
}


/**
 * Existing lifecycle render diagnostics.
 */
export interface LifecycleDiagnosticsInput {
    readonly tick: number;

    readonly respawnAllowed?: boolean;

    readonly deathHistory:
        readonly LifecycleDeathEventDiagnostic[];

    readonly deathBodyPresence:
        readonly LifecycleDeathBodyDiagnostic[];

    readonly visiblePlayerBodyIds:
        readonly number[];

    readonly players:
        Readonly<
            Record<
                string,
                LifecyclePlayerDiagnostic
            >
        >;
}


/**
 * Create a standardized lifecycle diagnostic section.
 *
 * This collector is read-only and must not trigger
 * death, body activation, or respawn transitions.
 */
export function createPlayerLifecycleDiagnosticSection(
    source:
        LifecycleDiagnosticsInput |
        null |
        undefined,

    localPlayerId: string | null,

    enabled: boolean

): GameplayDiagnosticSection {
    if (!enabled) {
        return createDisabledDiagnosticSection(
            "Lifecycle diagnostics disabled"
        );
    }

    if (!source) {
        return createUnavailableDiagnosticSection(
            "Simulation lifecycle diagnostics unavailable"
        );
    }

    const visibleBodyIds =
        new Set(
            source.visiblePlayerBodyIds
        );

    // Maintain deterministic player ordering.
    const playerIds =
        Object.keys(source.players).sort();

    const players =
        playerIds.map(playerId => {
            const player =
                source.players[playerId];

            return {
                playerId,

                bodyId:
                    player.bodyId,

                spawnSlot:
                    player.spawnSlot,

                isLocal:
                    playerId === localPlayerId,

                faction:
                    player.faction,

                characterType:
                    player.characterType,

                alive:
                    player.alive,

                health:
                    Number.isFinite(player.health)
                        ? player.health
                        : null,

                bodyPresent:
                    player.bodyPresent,

                bodyEnabled:
                    player.bodyEnabled,

                visible:
                    visibleBodyIds.has(
                        player.bodyId
                    ),

                respawnEligible:
                    player.respawnEligible ?? null
            };
        });

    const livingPlayers =
        players.filter(
            player => player.alive
        );

    const deadPlayers =
        players.filter(
            player => !player.alive
        );

    // Preserve authoritative death event order.
    const deathHistory =
        source.deathHistory.map(event => {
            const bodyDiagnostic =
                source.deathBodyPresence.find(
                    entry =>
                        entry.playerId ===
                            event.playerId &&

                        entry.bodyId ===
                            event.bodyId
                );

            // Body identifiers may be reused after
            // their original owners disconnect.
            const currentBodyOwner =
                players.find(
                    player =>
                        player.bodyPresent &&

                        player.bodyId ===
                            event.bodyId
                );

            return {
                tick:
                    event.tick,

                playerId:
                    event.playerId,

                bodyId:
                    event.bodyId,

                faction:
                    event.faction,

                characterType:
                    event.characterType,

                playerRecordPresent:
                    Object.hasOwn(
                        source.players,

                        event.playerId
                    ),

                bodyIdCurrentlyPresent:
                    bodyDiagnostic?.bodyPresent ??
                    null,

                bodyIdCurrentlyAssignedTo:
                    currentBodyOwner?.playerId ??
                    null
            };
        });

    const disconnectedDeathRecords =
        deathHistory.filter(
            event =>
                !event.playerRecordPresent
        );

    const disconnectedPlayerIds =
        [
            ...new Set(
                disconnectedDeathRecords.map(
                    event => event.playerId
                )
            )
        ].sort();

    return createAvailableDiagnosticSection({
        observedTick:
            source.tick,

        localPlayerId,

        respawnAllowed:
            source.respawnAllowed ?? null,

        playerCount:
            players.length,

        aliveCount:
            livingPlayers.length,

        deadCount:
            deadPlayers.length,

        deathEventCount:
            deathHistory.length,

        disconnectedDeathRecordCount:
            disconnectedDeathRecords.length,

        disconnectedPlayerIds,

        visiblePlayerBodyIds:
            [...source.visiblePlayerBodyIds],

        players,

        deathHistory
    });
}