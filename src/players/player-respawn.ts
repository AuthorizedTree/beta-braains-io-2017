import {
    createCharacterPlayerState,

    type PlayerState
} from "./player-state.ts";

import type {
    PlayerCharacterType
} from "./character-type.ts";

/**
 * Latest synchronized input sequence baseline
 * supplied by the authoritative respawn system.
 */
export interface RespawnInputBaseline {
    readonly firePress: number;

    readonly secondaryPress: number;

    readonly reloadPress: number;
}

/**
 * Authoritative instructions for preparing
 * a new living player state.
 */
export interface PlayerRespawnRequest {
    readonly allowed: boolean;

    readonly spawnSlot: number;

    readonly characterType: PlayerCharacterType;

    readonly inputBaseline: RespawnInputBaseline;
}

/**
 * Prepared respawn state.
 *
 * The existing authoritative player record
 * is not modified until the future respawn
 * integration commits this preparation.
 */
export interface PreparedPlayerRespawn {
    readonly player: PlayerState;

    readonly inputBaseline: RespawnInputBaseline;
}

/**
 * Determine whether a player is eligible
 * for an explicitly authorized respawn.
 */
export function canPlayerRespawn(
    player: PlayerState | undefined,

    allowRespawn: boolean = false
): boolean {
    return (
        allowRespawn === true &&

        player !== undefined &&

        player.alive === false
    );
}

/**
 * Validate an unsigned 8-bit input counter.
 */
function isValidInputCounter(
    value: number
): boolean {
    return (
        Number.isInteger(value) &&

        value >= 0 &&

        value <= 255
    );
}

/**
 * Prepare a fresh player lifecycle state
 * without modifying the original dead player.
 */
export function preparePlayerRespawn(
    player: PlayerState | undefined,

    request: PlayerRespawnRequest
): PreparedPlayerRespawn | undefined {
    if (
        !player ||

        !canPlayerRespawn(
            player,
            request.allowed
        )
    ) {
        return undefined;
    }

    // Validate the numerical spawn slot.
    // Actual spawn availability and physical
    // clearance must be checked separately.
    if (
        !Number.isSafeInteger(
            request.spawnSlot
        ) ||

        request.spawnSlot < 0
    ) {
        return undefined;
    }

    const baseline =
        request.inputBaseline;

    if (
        !baseline ||

        !isValidInputCounter(
            baseline.firePress
        ) ||

        !isValidInputCounter(
            baseline.secondaryPress
        ) ||

        !isValidInputCounter(
            baseline.reloadPress
        )
    ) {
        return undefined;
    }

    // Reuse the existing character initialization
    // system to restore default health and stamina.
    const preparedPlayer =
        createCharacterPlayerState(
            player.body,

            request.spawnSlot,

            request.characterType
        );

    // Preserve synchronized input sequence
    // continuity across the lifecycle transition.
    preparedPlayer.firePress =
        baseline.firePress;

    preparedPlayer.secondaryPress =
        baseline.secondaryPress;

    return {
        player: preparedPlayer,

        inputBaseline: {
            firePress:
                baseline.firePress,

            secondaryPress:
                baseline.secondaryPress,

            reloadPress:
                baseline.reloadPress
        }
    };
}