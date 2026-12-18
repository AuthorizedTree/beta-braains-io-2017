import type {
    PlayerState
} from "../../src/players/player-state.ts";

import {
    createAvailableDiagnosticSection,

    createDisabledDiagnosticSection,

    createUnavailableDiagnosticSection,

    type GameplayDiagnosticSection

} from "./gameplay-debug-snapshot.ts";


/**
 * Create a standardized player state diagnostic section.
 *
 * This collector observes synchronized player state
 * without modifying it.
 */
export function createPlayerStateDiagnosticSection(
    players:
        Readonly<
            Record<string, Readonly<PlayerState>>
        > | null | undefined,

    localPlayerId: string | null,

    enabled: boolean

): GameplayDiagnosticSection {
    if (!enabled) {
        return createDisabledDiagnosticSection(
            "Player diagnostics disabled"
        );
    }

    if (!players) {
        return createUnavailableDiagnosticSection(
            "Synchronized player state unavailable"
        );
    }

    // Preserve deterministic player ordering.
    const playerIds =
        Object.keys(players).sort();

    const diagnosticPlayers =
        playerIds.map(playerId => {
            const player =
                players[playerId];

            return {
                playerId,

                bodyId:
                    player.body,

                spawnSlot:
                    player.spawnSlot,

                isLocal:
                    playerId === localPlayerId,

                alive:
                    player.alive,

                faction:
                    player.faction,

                characterType:
                    player.characterType,

                health:
                    Number.isFinite(player.health)
                        ? player.health
                        : null,

                stamina:
                    Number.isFinite(player.stamina)
                        ? player.stamina
                        : null
            };
        });

    const livingPlayers =
        diagnosticPlayers.filter(
            player => player.alive
        );

    const livingHumanCount =
        livingPlayers.filter(
            player =>
                player.faction === "human"
        ).length;

    const livingZombieCount =
        livingPlayers.filter(
            player =>
                player.faction === "zombie"
        ).length;

    return createAvailableDiagnosticSection({
        localPlayerId,

        localPlayerPresent:
            localPlayerId !== null &&

            Object.hasOwn(
                players,
                localPlayerId
            ),

        playerCount:
            diagnosticPlayers.length,

        aliveCount:
            livingPlayers.length,

        deadCount:
            diagnosticPlayers.length -
            livingPlayers.length,

        livingHumanCount,

        livingZombieCount,

        players:
            diagnosticPlayers
    });
}