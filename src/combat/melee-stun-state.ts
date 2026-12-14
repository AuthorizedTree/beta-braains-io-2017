import {
    WEAPON_EFFECT_DURATIONS,
} from "../weapons/weapon-effect-durations.ts";

import type {
    PlayerState,
} from "../players/player-state.ts";

/**
 * Provisional historical stun configuration.
 */

export const MELEE_STUN_CONFIG = Object.freeze({
    durationSeconds:
        WEAPON_EFFECT_DURATIONS.stun.fallbackSeconds,

    maximumSeconds:
        WEAPON_EFFECT_DURATIONS.stun.maximumSeconds,

    immunitySeconds: 0.5,
});

export const MELEE_SLOW_CONFIG = Object.freeze({
    durationSeconds:
        WEAPON_EFFECT_DURATIONS.slow.fallbackSeconds,

    maximumSeconds:
        WEAPON_EFFECT_DURATIONS.slow.maximumSeconds,

    immunitySeconds: 0.5,

    movementMultiplier: 0.5,
});

export type MeleeEffectKind =
    | "stun"
    | "slow";


/**
 * Minimal player information required for
 * stun eligibility.
 */
export type MeleeStunPlayer = Pick<
    PlayerState,
    "alive" | "faction"
>;

/**
 * A physical attacker-target contact pair.
 */
export interface MeleeStunContactPair {
    readonly attackerId: string;

    readonly targetId: string;
}

/**
 * Contact information containing an individual
 * weapon's deterministic generation attributes.
 */

export interface MeleeStunContact
    extends MeleeStunContactPair {

    readonly instanceId: number;

    readonly seed: number;

    readonly chancePercent: number;

    // Individual stun duration.
    readonly durationSeconds?: number;

    // Individual slow statistics.
    readonly slowChancePercent?: number;

    readonly slowDurationSeconds?: number;
}


/**
 * An authoritative stun and recovery window.
 *
 * End ticks are exclusive.
 */
export interface MeleeStunWindow {
    readonly targetId: string;

    readonly startTick: number;

    readonly untilTick: number;

    readonly immuneUntilTick: number;
}

/**
 * Rollback-safe melee stun state.
 */
export interface MeleeStunState {
    activeContacts: MeleeStunContactPair[];

    windows: Record<string, MeleeStunWindow>;
}

/**
 * Initializes an independent stun state
 * for each multiplayer room.
 */
export function createMeleeStunState():
    MeleeStunState {
    return {
        activeContacts: [],

        windows: {},
    };
}

function getTargetKey(
    targetId: string,
): string {
    return `player:${targetId}`;
}

function getContactKey(
    contact: MeleeStunContactPair,
): string {
    return JSON.stringify([
        contact.attackerId,

        contact.targetId,
    ]);
}

/**
 * Stable string comparison without
 * locale-dependent ordering.
 */
function compareStrings(
    first: string,

    second: string,
): number {
    return first < second
        ? -1
        : first > second
            ? 1
            : 0;
}

function compareContacts(
    first: MeleeStunContactPair,

    second: MeleeStunContactPair,
): number {
    return (
        compareStrings(
            first.attackerId,

            second.attackerId,
        ) ||

        compareStrings(
            first.targetId,

            second.targetId,
        )
    );
}

/**
 * Validates an authoritative simulation tick.
 */
function validateTick(
    tick: number,
): void {
    if (
        !Number.isSafeInteger(tick) ||
        tick < 0
    ) {
        throw new RangeError(
            "Stun tick must be a nonnegative safe integer",
        );
    }
}

/**
 * Converts effect duration into simulation ticks.
 */
export function calculateStunDurationTicks(
    seconds: number,

    tickRate: number,
): number {
    if (
        !Number.isFinite(seconds) ||
        seconds < 0 ||
        !Number.isSafeInteger(tickRate) ||
        tickRate <= 0
    ) {
        throw new RangeError(
            "Invalid stun duration or tick rate",
        );
    }

    return Math.ceil(
        seconds * tickRate,
    );
}

/**
 * Generates a deterministic stun probability roll.
 *
 * No global random state, system time, or
 * Math.random() is involved.
 *
 * The same contact event always produces
 * the same numerical result.
 */
export function calculateDeterministicStunRoll(
    contact: MeleeStunContact,

    tick: number,

    effect: MeleeEffectKind = "stun",
): number {
    validateTick(tick);

    const input = JSON.stringify([
        effect === "stun"
            ? "melee-stun-v1"
            : "melee-slow-v1",

        contact.seed,

        contact.instanceId,

        contact.attackerId,

        contact.targetId,

        tick,
    ]);

    // FNV-1a integer hashing.
    let hash = 0x811c9dc5;

    for (
        let index = 0;
        index < input.length;
        index++
    ) {
        hash ^= input.charCodeAt(index);

        hash = Math.imul(
            hash,

            0x01000193,
        );
    }

    // Final integer avalanche.
    hash ^= hash >>> 16;

    hash = Math.imul(
        hash,

        0x85ebca6b,
    );

    hash ^= hash >>> 13;

    hash = Math.imul(
        hash,

        0xc2b2ae35,
    );

    hash ^= hash >>> 16;

    // Convert the unsigned integer into [0, 1).
    return (
        (hash >>> 0) /
        0x100000000
    );
}

/**
 * Tests whether a deterministic stun roll
 * satisfies the weapon's probability.
 */
export function isSuccessfulStunRoll(
    roll: number,

    chancePercent: number,
): boolean {
    if (
        !Number.isFinite(roll) ||
        roll < 0 ||
        roll >= 1
    ) {
        throw new RangeError(
            "Stun roll must be between zero and one",
        );
    }

    if (
        !Number.isFinite(chancePercent) ||
        chancePercent < 0 ||
        chancePercent > 100
    ) {
        throw new RangeError(
            "Stun chance must be between 0 and 100 percent",
        );
    }

    return (
        roll < chancePercent / 100
    );
}

/**
 * Returns the current stun window, if present.
 */
export function getMeleeStunWindow(
    state: MeleeStunState,

    targetId: string,
): MeleeStunWindow | undefined {
    return state.windows[
        getTargetKey(targetId)
    ];
}

/**
 * Determines whether a player is currently stunned.
 */
export function isPlayerStunned(
    state: MeleeStunState,

    playerId: string,

    tick: number,
): boolean {
    const window =
        getMeleeStunWindow(
            state,

            playerId,
        );

    return (
        window !== undefined &&

        tick >= window.startTick &&

        tick < window.untilTick
    );
}

/**
 * Determines whether the target is protected
 * from another stun.
 *
 * Protection includes both the active stun
 * and the subsequent recovery period.
 */
export function isPlayerStunProtected(
    state: MeleeStunState,

    playerId: string,

    tick: number,
): boolean {
    const window =
        getMeleeStunWindow(
            state,

            playerId,
        );

    return (
        window !== undefined &&

        tick >= window.startTick &&

        tick < window.immuneUntilTick
    );
}

/**
 * Returns the remaining active stun duration.
 */
export function getRemainingStunTicks(
    state: MeleeStunState,

    playerId: string,

    tick: number,
): number {
    const window =
        getMeleeStunWindow(
            state,

            playerId,
        );

    if (
        !window ||
        tick < window.startTick
    ) {
        return 0;
    }

    return Math.max(
        0,

        window.untilTick - tick,
    );
}

/**
 * Removes stun state and active contact pairs
 * associated with a disconnected player.
 *
 * Effects already applied to other targets
 * remain active until their normal expiry.
 */
export function clearMeleeStunPlayer(
    state: MeleeStunState,

    playerId: string,
): void {
    delete state.windows[
        getTargetKey(playerId)
    ];

    state.activeContacts =
        state.activeContacts.filter(
            contact =>
                contact.attackerId !== playerId &&

                contact.targetId !== playerId,
        );
}

/**
 * Removes every active stun effect and
 * contact pair.
 */
export function clearAllMeleeStuns(
    state: MeleeStunState,
): void {
    state.activeContacts = [];

    state.windows = {};
}

function isEligibleContact(
    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    contact: MeleeStunContactPair,
): boolean {
    if (
        contact.attackerId ===
        contact.targetId
    ) {
        return false;
    }

    const attacker =
        players[contact.attackerId];

    const target =
        players[contact.targetId];

    return Boolean(
        attacker?.alive &&

        attacker.faction === "human" &&

        target?.alive &&

        target.faction === "zombie"
    );
}

/**
 * Removes expired and invalid stun state.
 */
export function maintainMeleeStunState(
    state: MeleeStunState,

    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    tick: number,

    enabled: boolean,
): void {
    validateTick(tick);

    if (!enabled) {
        clearAllMeleeStuns(state);

        return;
    }

    for (
        const key of Object.keys(
            state.windows,
        ).sort()
    ) {
        const window =
            state.windows[key];

        const target =
            players[window.targetId];

        if (
            !target?.alive ||

            target.faction !== "zombie" ||

            tick >= window.immuneUntilTick
        ) {
            delete state.windows[key];
        }
    }

    state.activeContacts =
        state.activeContacts.filter(
            contact =>
                isEligibleContact(
                    players,

                    contact,
                ),
        );
}

/**
 * Processes newly established melee contacts.
 *
 * This function is called after physics and
 * infection processing.
 *
 * Successful stuns begin on the next
 * simulation tick.
 */
export function processMeleeStunContacts(
    state: MeleeStunState,

    contacts: readonly MeleeStunContact[],

    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    completedTick: number,

    tickRate: number,

    enabled: boolean,

    effect: MeleeEffectKind = "stun",
): readonly MeleeStunWindow[] {
    validateTick(completedTick);

    const startTick =
        completedTick + 1;

    maintainMeleeStunState(
        state,

        players,

        startTick,

        enabled,
    );

    if (!enabled) {
        return [];
    }

    const effectConfig =
        effect === "stun"
            ? MELEE_STUN_CONFIG
            : MELEE_SLOW_CONFIG;

    const immunityTicks =
        calculateStunDurationTicks(
            effectConfig.immunitySeconds,

            tickRate,
        );

    const previousContacts = new Set(
        state.activeContacts.map(
            getContactKey,
        ),
    );

    const nextContacts =
        new Map<string, MeleeStunContactPair>();

    const successfulStuns:
        MeleeStunWindow[] = [];

    const orderedContacts =
        [...contacts].sort(
            (first, second) =>
                compareContacts(
                    first,

                    second,
                ) ||

                first.instanceId -
                second.instanceId,
        );

    for (const contact of orderedContacts) {
        if (
            !isEligibleContact(
                players,

                contact,
            )
        ) {
            continue;
        }

        const key =
            getContactKey(contact);

        // Ignore duplicate physics contacts
        // for the same attacker-target pair.
        if (nextContacts.has(key)) {
            continue;
        }

        nextContacts.set(key, {
            attackerId:
                contact.attackerId,

            targetId:
                contact.targetId,
        });

        // Sustained physical contact does
        // not produce another stun roll.
        if (previousContacts.has(key)) {
            continue;
        }

        if (contact.chancePercent === 0) {
            continue;
        }

        if (
            isPlayerStunProtected(
                state,

                contact.targetId,

                startTick,
            )
        ) {
            continue;
        }

        const roll =
            calculateDeterministicStunRoll(
                contact,

                completedTick,

                effect,
            );

        if (
            !isSuccessfulStunRoll(
                roll,

                contact.chancePercent,
            )
        ) {
            continue;
        }

        // Use the individual weapon's effect duration.
        //
        // Older controlled tests may omit this property,
        // in which case the default duration is used.
        const durationSeconds =
            contact.durationSeconds ??
            effectConfig.durationSeconds;

        if (
            !Number.isFinite(durationSeconds) ||

            durationSeconds <= 0 ||

            durationSeconds >
                effectConfig.maximumSeconds
        ) {
            throw new RangeError(
                "Invalid individual weapon effect duration",
            );
        }

        const durationTicks =
            calculateStunDurationTicks(
                durationSeconds,

                tickRate,
            );


        const untilTick =
            startTick + durationTicks;

        const window: MeleeStunWindow = {
            targetId:
                contact.targetId,

            startTick,

            untilTick,

            immuneUntilTick:
                untilTick + immunityTicks,
        };

        state.windows[
            getTargetKey(
                contact.targetId,
            )
        ] = window;

        successfulStuns.push(window);
    }

    state.activeContacts =
        [...nextContacts.values()].sort(
            compareContacts,
        );

    return successfulStuns;
}

/**
 * Creates a stable, serializable snapshot.
 *
 * Used for prediction fingerprints
 * and rollback verification.
 */
export function createMeleeStunSnapshot(
    state: MeleeStunState,
) {
    return {
        activeContacts:
            [...state.activeContacts]
                .sort(compareContacts)
                .map(contact => ({
                    ...contact,
                })),

        windows:
            Object.keys(state.windows)
                .sort()
                .map(key => ({
                    ...state.windows[key],
                })),
    };
}
