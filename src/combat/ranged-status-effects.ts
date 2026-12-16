import {
    calculateStunDurationTicks,

    getMeleeStunWindow,

    isSuccessfulStunRoll,

    MELEE_STUN_CONFIG,

    MELEE_SLOW_CONFIG,

    type MeleeStunState,

    type MeleeStunWindow,

    type MeleeStunPlayer,
} from "./melee-stun-state.ts";


export const RANGED_STATUS_EFFECT_CONFIG =
    Object.freeze({
        stun: Object.freeze({
            recoverySeconds: 2,

            defaultDurationSeconds:
                MELEE_STUN_CONFIG.durationSeconds,

            maximumDurationSeconds:
                MELEE_STUN_CONFIG.maximumSeconds,
        }),

        slow: Object.freeze({
            recoverySeconds: 1,

            defaultDurationSeconds:
                MELEE_SLOW_CONFIG.durationSeconds,

            maximumDurationSeconds:
                MELEE_SLOW_CONFIG.maximumSeconds,
        }),
    });


export type RangedStatusEffectKind =
    "stun" | "slow";

/**
 * Immutable individual weapon statistics
 * captured when a projectile is created.
 */
export interface RangedStatusEffectProfile {
    readonly instanceId: number;

    readonly seed: number;

    readonly stunChancePercent: number;

    readonly stunDurationSeconds: number;

    readonly slowChancePercent: number;

    readonly slowDurationSeconds: number;
}


/**
 * One eligible projectile impact event.
 */
export interface RangedStatusImpact {
    readonly projectileId: number;

    readonly ownerId: string;

    readonly targetId: string;

    readonly effects: RangedStatusEffectProfile;
}


/**
 * Produces an independent deterministic
 * probability roll for each projectile
 * and each status effect.
 */
export function calculateRangedStatusRoll(
    impact: RangedStatusImpact,

    completedTick: number,

    effect: RangedStatusEffectKind,
): number {
    if (
        !Number.isSafeInteger(completedTick) ||

        completedTick < 0
    ) {
        throw new RangeError(
            "Invalid ranged status effect tick",
        );
    }

    const input =
        JSON.stringify([
            "ranged-status-v1",

            effect,

            impact.projectileId,

            impact.effects.instanceId,

            impact.effects.seed,

            impact.ownerId,

            impact.targetId,

            completedTick,
        ]);

    // FNV-1a integer hash.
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

    return (
        (hash >>> 0) /
        0x100000000
    );
}


/**
 * Apply one ranged status effect if its
 * probability and recovery requirements
 * are satisfied.
 */
export function tryApplyRangedStatusEffect(
    state: MeleeStunState,

    impact: RangedStatusImpact,

    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    completedTick: number,

    tickRate: number,

    effect: RangedStatusEffectKind,
): MeleeStunWindow | undefined {
    const target =
        players[impact.targetId];

    if (
        !target?.alive ||

        target.faction !== "zombie" ||

        impact.ownerId === impact.targetId
    ) {
        return undefined;
    }

    const configuration =
        RANGED_STATUS_EFFECT_CONFIG[effect];

    const chancePercent =
        effect === "stun"
            ? impact.effects.stunChancePercent
            : impact.effects.slowChancePercent;

    const durationSeconds =
        effect === "stun"
            ? impact.effects.stunDurationSeconds
            : impact.effects.slowDurationSeconds;

    if (
        !Number.isFinite(chancePercent) ||

        chancePercent < 0 ||

        chancePercent > 100
    ) {
        throw new RangeError(
            "Invalid ranged status effect chance",
        );
    }

    if (chancePercent === 0) {
        return undefined;
    }

    if (
        !Number.isFinite(durationSeconds) ||

        durationSeconds <= 0 ||

        durationSeconds >
            configuration.maximumDurationSeconds
    ) {
        throw new RangeError(
            "Invalid ranged status effect duration",
        );
    }

    if (
        !Number.isSafeInteger(completedTick) ||

        completedTick < 0
    ) {
        throw new RangeError(
            "Invalid ranged status effect tick",
        );
    }

    const startTick =
        completedTick + 1;

    const existingWindow =
        getMeleeStunWindow(
            state,

            impact.targetId,
        );

    // Prevent effect stacking, timer refreshing,
    // and reapplication during recovery.
    if (
        existingWindow !== undefined &&

        startTick <
            existingWindow.immuneUntilTick
    ) {
        return undefined;
    }

    const roll =
        calculateRangedStatusRoll(
            impact,

            completedTick,

            effect,
        );

    if (
        !isSuccessfulStunRoll(
            roll,

            chancePercent,
        )
    ) {
        return undefined;
    }

    const durationTicks =
        calculateStunDurationTicks(
            durationSeconds,

            tickRate,
        );

    const recoveryTicks =
        calculateStunDurationTicks(
            configuration.recoverySeconds,

            tickRate,
        );

    const untilTick =
        startTick + durationTicks;

    const window: MeleeStunWindow = {
        targetId:
            impact.targetId,

        startTick,

        untilTick,

        immuneUntilTick:
            untilTick + recoveryTicks,
    };

    state.windows[
        `player:${impact.targetId}`
    ] = window;

    return window;
}



/**
 * Process projectile impact events in
 * deterministic projectile ID order.
 *
 * Stun and slow have independent
 * probability rolls and recovery windows.
 */
export function processRangedStatusImpacts(
    stunState: MeleeStunState,

    slowState: MeleeStunState,

    impacts: readonly RangedStatusImpact[],

    players: Readonly<
        Record<string, MeleeStunPlayer>
    >,

    completedTick: number,

    tickRate: number,

    enabled: boolean,
): void {
    if (!enabled) {
        return;
    }

    const orderedImpacts =
        [...impacts].sort(
            (first, second) =>
                first.projectileId -
                second.projectileId,
        );

    const processedProjectiles =
        new Set<number>();

    for (const impact of orderedImpacts) {
        // Defensive protection against
        // duplicate projectile impact events.
        if (
            processedProjectiles.has(
                impact.projectileId,
            )
        ) {
            continue;
        }

        processedProjectiles.add(
            impact.projectileId,
        );

        tryApplyRangedStatusEffect(
            stunState,

            impact,

            players,

            completedTick,

            tickRate,

            "stun",
        );

        tryApplyRangedStatusEffect(
            slowState,

            impact,

            players,

            completedTick,

            tickRate,

            "slow",
        );
    }
}
