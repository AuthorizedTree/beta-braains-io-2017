
import {
    calculatePlayerMovementVelocity,
    type PlayerMovementVelocity
} from "../players/player-movement.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

/**
 * Provisional development settings.
 *
 * Velocities are expressed in world pixels
 * per second, not historical weapon stat units.
 */
export const KNOCKBACK_CONFIG = Object.freeze({
    developmentSpeed: 240,

    maximumSpeed: 900,

    decayPerTick: 0.75,

    minimumSpeed: 1
});

export interface KnockbackVector {
    readonly x: number;

    readonly y: number;
}

/**
 * Sparse collection indexed by physical body ID.
 *
 * Only players with active knockback need entries.
 */
export type KnockbackState =
    Record<number, KnockbackVector>;

export function createKnockbackState():
    KnockbackState {
    return {};
}

/**
 * Retrieve an independent knockback vector.
 */
export function getKnockbackVelocity(
    effects: KnockbackState,

    bodyId: number

): KnockbackVector {
    const effect = effects[bodyId];

    return effect
        ? {
            x: effect.x,
            y: effect.y
        }
        : {
            x: 0,
            y: 0
        };
}

/**
 * Apply directional knockback to an active zombie.
 *
 * The supplied strength is an additional velocity
 * in world pixels per second.
 *
 * Weapon-specific hit validation will be handled
 * by the future weapon systems.
 */
export function applyZombieKnockback(
    effects: KnockbackState,

    target: PlayerState,

    directionX: number,

    directionY: number,

    strength: number,

    allowKnockback: boolean,

    allowHuman: boolean = false

): boolean {
    if (
        allowKnockback !== true ||
        !target.alive ||
        (
            target.faction !== "zombie" &&
            !(allowHuman && target.faction === "human")
        )
    ) {
        return false;
    }

    if (
        !Number.isSafeInteger(target.body) ||
        target.body < 0
    ) {
        throw new Error(
            "Invalid knockback body ID"
        );
    }

    if (
        !Number.isFinite(directionX) ||
        !Number.isFinite(directionY) ||
        !Number.isFinite(strength) ||
        strength < 0
    ) {
        throw new Error(
            "Invalid knockback parameters"
        );
    }

    const directionLength =
        Math.hypot(
            directionX,
            directionY
        );

    if (!Number.isFinite(directionLength)) {
        throw new Error(
            "Invalid knockback direction"
        );
    }

    if (
        directionLength === 0 ||
        strength === 0
    ) {
        return false;
    }

    // Normalize direction so diagonal impacts
    // do not produce additional strength.
    const unitX =
        directionX / directionLength;

    const unitY =
        directionY / directionLength;

    const boundedStrength =
        Math.min(
            strength,
            KNOCKBACK_CONFIG.maximumSpeed
        );

    const current =
        getKnockbackVelocity(
            effects,
            target.body
        );

    let x =
        current.x +
        unitX * boundedStrength;

    let y =
        current.y +
        unitY * boundedStrength;

    const magnitude = Math.hypot(x, y);

    // Cap accumulated knockback.
    if (
        magnitude >
        KNOCKBACK_CONFIG.maximumSpeed
    ) {
        const ratio =
            KNOCKBACK_CONFIG.maximumSpeed /
            magnitude;

        x *= ratio;

        y *= ratio;
    }

    // Opposing impacts may cancel each other.
    if (
        Math.hypot(x, y) <
        KNOCKBACK_CONFIG.minimumSpeed
    ) {
        delete effects[target.body];

    } else {
        effects[target.body] = {
            x,
            y
        };
    }

    // No health or stamina damage.
    return true;
}

/**
 * Combine normal player movement and
 * temporary knockback in physics-space units.
 */
export function calculatePlayerVelocityWithKnockback(
    player: PlayerState,

    scale: number,

    effects: KnockbackState,

    allowKnockback: boolean,

    weaponSpeedBonus: number = 0,
    
    voluntaryMovementMultiplier: number = 1,

): PlayerMovementVelocity {
    if (
        !Number.isFinite(
            voluntaryMovementMultiplier,
        ) ||

        voluntaryMovementMultiplier < 0 ||

        voluntaryMovementMultiplier > 1
    ) {
        throw new RangeError(
            "Voluntary movement multiplier must be between zero and one",
        );
    }

    const requestedMovement =
        calculatePlayerMovementVelocity(
            player,

            scale,

            weaponSpeedBonus,
        );

    const movement = {
        x:
            requestedMovement.x *
            voluntaryMovementMultiplier,

        y:
            requestedMovement.y *
            voluntaryMovementMultiplier,
    };


    if (
        !allowKnockback ||
        !player.alive
    ) {
        return movement;
    }

    const knockback =
        getKnockbackVelocity(
            effects,
            player.body
        );

    return {
        x: movement.x + knockback.x / scale,

        y: movement.y + knockback.y / scale
    };
}

/**
 * Decay temporary knockback once per
 * authoritative simulation tick.
 */
export function advanceKnockback(
    effects: KnockbackState
): void {
    for (const key of Object.keys(effects)) {
        const bodyId = Number(key);

        const current = effects[bodyId];

        const x =
            current.x *
            KNOCKBACK_CONFIG.decayPerTick;

        const y =
            current.y *
            KNOCKBACK_CONFIG.decayPerTick;

        if (
            Math.hypot(x, y) <
            KNOCKBACK_CONFIG.minimumSpeed
        ) {
            delete effects[bodyId];

        } else {
            effects[bodyId] = {
                x,
                y
            };
        }
    }
}

/**
 * Remove temporary effects when a physical
 * player body is removed.
 */
export function clearPlayerKnockback(
    effects: KnockbackState,

    bodyId: number

): void {
    delete effects[bodyId];
}

/**
 * Create an independent render/debug snapshot.
 */
export function createKnockbackSnapshot(
    effects: KnockbackState
): KnockbackState {
    const snapshot =
        createKnockbackState();

    for (const key of Object.keys(effects)) {
        const bodyId = Number(key);

        snapshot[bodyId] =
            getKnockbackVelocity(
                effects,
                bodyId
            );
    }

    return snapshot;
}
