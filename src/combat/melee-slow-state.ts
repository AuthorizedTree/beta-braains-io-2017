
import {
    MELEE_SLOW_CONFIG,

    createMeleeStunState,

    processMeleeStunContacts,

    maintainMeleeStunState,

    isPlayerStunned,

    isPlayerStunProtected,

    getRemainingStunTicks,

    getMeleeStunWindow,

    clearMeleeStunPlayer,

    createMeleeStunSnapshot,

    type MeleeStunState,

    type MeleeStunPlayer,

    type MeleeStunContact,
} from "./melee-stun-state.ts";

/**
 * Slow uses the same serializable effect
 * window format as stun, but maintains
 * completely independent state.
 */
export type MeleeSlowState =
    MeleeStunState;

export function createMeleeSlowState():
    MeleeSlowState {
    return createMeleeStunState();
}

export const maintainMeleeSlowState =
    maintainMeleeStunState;

export const isPlayerSlowed =
    isPlayerStunned;

export const isPlayerSlowProtected =
    isPlayerStunProtected;

export const getRemainingSlowTicks =
    getRemainingStunTicks;

export const getMeleeSlowWindow =
    getMeleeStunWindow;

export const clearMeleeSlowPlayer =
    clearMeleeStunPlayer;

export const createMeleeSlowSnapshot =
    createMeleeStunSnapshot;

/**
 * Processes individual melee slow modifiers.
 */
export function processMeleeSlowContacts(
    state: MeleeSlowState,

    contacts: readonly MeleeStunContact[],

    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    completedTick: number,

    tickRate: number,

    enabled: boolean,
) {
    const slowContacts =
        contacts.map(contact => ({
            ...contact,

            chancePercent:
                contact.slowChancePercent ?? 0,

            durationSeconds:
                contact.slowDurationSeconds ??
                MELEE_SLOW_CONFIG.durationSeconds,
        }));

    return processMeleeStunContacts(
        state,

        slowContacts,

        players,

        completedTick,

        tickRate,

        enabled,

        "slow",
    );
}

/**
 * Returns the voluntary movement multiplier
 * while slow is active.
 */
export function getSlowMovementMultiplier(
    state: MeleeSlowState,

    playerId: string,

    tick: number,
): number {
    return isPlayerSlowed(
        state,

        playerId,

        tick,
    )
        ? MELEE_SLOW_CONFIG.movementMultiplier
        : 1;
}
