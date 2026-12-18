import type {
    PlayerState,
} from "./player-state.ts";


/**
 * Derived authoritative player lifecycle classification.
 *
 * PlayerState.alive remains the authoritative
 * source of living status.
 *
 * Lifecycle classifications must not be stored
 * separately in synchronized player state.
 */
export type PlayerLifecycleState =
    | "alive-human"
    | "alive-zombie"
    | "dead";


/**
 * Resolve a player's current lifecycle classification.
 *
 * Infection changes the player's faction and
 * character type without causing ordinary death.
 */
export function getPlayerLifecycleState(
    player: PlayerState
): PlayerLifecycleState {
    if (!player.alive) {
        return "dead";
    }

    if (player.faction === "human") {
        return "alive-human";
    }

    return "alive-zombie";
}


/**
 * Determine whether a connected player is alive.
 *
 * Missing player records cannot participate
 * in active gameplay.
 */
export function isPlayerAlive(
    player: PlayerState | undefined
): boolean {
    return player?.alive === true;
}


/**
 * Determine whether a player exists
 * and has entered the dead lifecycle state.
 *
 * A missing player is not considered dead.
 */
export function isPlayerDead(
    player: PlayerState | undefined
): boolean {
    return player?.alive === false;
}


/**
 * Determine whether a player is a living human.
 *
 * This does not independently authorize combat.
 */
export function isLivingHuman(
    player: PlayerState | undefined
): boolean {
    return (
        player?.alive === true &&

        player.faction === "human"
    );
}


/**
 * Determine whether a player is a living zombie.
 *
 * This does not independently authorize infection.
 */
export function isLivingZombie(
    player: PlayerState | undefined
): boolean {
    return (
        player?.alive === true &&

        player.faction === "zombie"
    );
}


/**
 * Determine whether a player is eligible for
 * active gameplay participation.
 *
 * Additional gameplay permissions, status effects,
 * equipment restrictions and map rules are
 * evaluated separately.
 */
export function canPlayerParticipate(
    player: PlayerState | undefined
): boolean {
    return isPlayerAlive(player);
}

/**
 * Resolve living players eligible for
 * infection contact processing.
 *
 * Player records are not cloned because
 * authoritative infection transformations
 * must update the original player states.
 */
export function getLivingInfectionPlayers(
    players: Readonly<Record<string, PlayerState>>
): Record<string, PlayerState> {
    return Object.fromEntries(
        Object.entries(players).filter(
            ([, player]) =>
                player.alive === true
        )
    );
}