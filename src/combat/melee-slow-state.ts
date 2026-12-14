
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


export type MeleeSlowState =
    MeleeStunState;


/**
 * Creates an independent status effect state.
 */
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
 * Processes slow chances independently
 * from stun chances.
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
 * Returns the current voluntary movement
 * multiplier associated with slow.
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
