import {
    calculateWeaponTipDistance,
} from "./weapon-attachment.ts";

import {
    applyShooterRecoil,

    type ShooterRecoilState,
} from "../combat/shooter-recoil.ts";

import type {
    RangedStatusEffectProfile,

    RangedStatusImpact,
} from "../combat/ranged-status-effects.ts";

import {
    calculateIndividualFireIntervalTicks,
} from "./individual-fire-timing.ts";

import {
    calculateRangedSpreadOffset
} from "./ranged-accuracy-definitions.ts";

import {
    getRangedRecoilSpeed
} from "./ranged-recoil-definitions.ts";

import {
    tryStartAutomaticRangedReload
} from "./ranged-reload.ts";

import {
    getRangedWeaponRange
} from "./ranged-range-definitions.ts";

import {
    getRangedFireIntervalMs
} from "./ranged-fire-rates.ts";

import {
    tryConsumeRangedRound,

    type RangedAmmunitionState

} from "./ranged-ammunition-state.ts";

import {

    getRangedImpactProfile,

    getRangedWeaponDefinition,

    type RangedFireMode,

    type RangedWeaponId,

    type RangedImpactProfile
} from "./ranged-definitions.ts";

import {
    applyZombieKnockback,
    type KnockbackState
} from "../combat/player-knockback.ts";

import {
    getCharacterDefinition
} from "../players/character-registry.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

import type {
    EnvironmentRenderObject
} from "../environment/object-render-state.ts";

export const RANGED_TEST_CONFIG = Object.freeze({
    range: 3000,

    knockbackSpeed: 240,

    cooldownTicks: 4,

    debrisImpulse: 12,

    // Duration of a visible muzzle flash.
    muzzleFlashTicks: 3
});


/**
 * Resolves the impact profile belonging to
 * an individual ranged weapon.
 *
 * Bullet force currently modifies player
 * knockback without modifying debris impulse.
 */
export function resolveIndividualRangedImpact(
    baseImpact: RangedImpactProfile,

    individualKnockbackSpeed?: number,
): RangedImpactProfile {
    const knockbackSpeed =
        individualKnockbackSpeed ??
        baseImpact.knockbackSpeed;

    if (
        !Number.isFinite(knockbackSpeed) ||

        knockbackSpeed < 0
    ) {
        throw new RangeError(
            "Invalid individual projectile knockback speed",
        );
    }

    return {
        ...baseImpact,

        knockbackSpeed,
    };
}


/**
 * Resolves the effective recoil speed
 * of an individual ranged weapon.
 *
 * Legacy development weapons continue
 * to use their base recoil configuration.
 */
export function resolveIndividualRangedRecoil(
    weaponId: RangedWeaponId,

    individualRecoilSpeed?: number,
): number {
    const recoilSpeed =
        individualRecoilSpeed ??
        getRangedRecoilSpeed(
            weaponId,
        );

    if (
        !Number.isFinite(recoilSpeed) ||

        recoilSpeed < 0
    ) {
        throw new RangeError(
            "Invalid individual recoil speed",
        );
    }

    return recoilSpeed;
}

/**
 * Calculate the shot interval using
 * thousandths of a simulation tick.
 *
 * Integer arithmetic avoids cumulative
 * floating-point scheduling errors.
 */


function getRangedShotIntervalUnits(
    weaponId?: RangedWeaponId,

    tickRate: number = 20,

    individualFireIntervalMs?: number,
): number {
    if (
        !Number.isFinite(tickRate) ||
        tickRate <= 0
    ) {
        throw new Error(
            "Invalid ranged weapon tick rate"
        );
    }

    const intervalMs =
        individualFireIntervalMs ??
        (
            weaponId
                ? getRangedFireIntervalMs(weaponId)
                : RANGED_TEST_CONFIG.cooldownTicks *
                    1000 / 20
        );

    if (
        !Number.isFinite(intervalMs) ||
        intervalMs <= 0
    ) {
        throw new RangeError(
            "Invalid ranged firing interval"
        );
    }

    return Math.max(
        1000,

        Math.round(
            intervalMs * tickRate,
        ),
    );
}



/**
 * Retrieve the rounded cooldown for an
 * isolated shot.
 *
 * Continuous automatic fire may alternate
 * between shorter and longer tick intervals.
 */
export function getRangedCooldownTicks(
    weaponId?: RangedWeaponId,

    tickRate: number = 20,

    individualFireIntervalMs?: number,
): number {
    // Individual weapon timing takes priority.
    if (
        individualFireIntervalMs !== undefined
    ) {
        return calculateIndividualFireIntervalTicks(
            individualFireIntervalMs,

            tickRate,
        );
    }

    // Preserve legacy weapon timing.
    return Math.ceil(
        getRangedShotIntervalUnits(
            weaponId,

            tickRate
        ) / 1000
    );
}


/**
 * Schedule the next permitted shot.
 *
 * Preserve fractional timing during
 * continuous automatic fire.
 *
 * Restart from the current tick after
 * an interruption instead of accumulating
 * missed shots.
 */

export function getNextRangedFireTick(
    currentTick: number,

    previousNextFireTick: number | undefined,

    weaponId?: RangedWeaponId,

    tickRate: number = 20,

    continuousAutomaticFire: boolean = false,

    individualFireIntervalMs?: number,
): number {
    const intervalUnits =
        getRangedShotIntervalUnits(
            weaponId,

            tickRate,

            individualFireIntervalMs,
        );

    const preserveCadence =
        continuousAutomaticFire &&
        previousNextFireTick !== undefined &&
        Number.isFinite(previousNextFireTick) &&
        currentTick ===
            Math.ceil(previousNextFireTick);

    const baseUnits = preserveCadence
        ? Math.round(
            previousNextFireTick * 1000
        )
        : currentTick * 1000;

    return (
        baseUnits + intervalUnits
    ) / 1000;
}
/**
 * Next permitted firing deadline,
 * indexed by physical player body ID.
 *
 * Deadlines may contain fractional ticks
 * to preserve automatic weapon firing rates.
 */
export type RangedFireState =
    Record<number, number>;

export function createRangedFireState():
    RangedFireState {
    return {};
}

export const POTATO_PROJECTILE_CONFIG =
    Object.freeze({
        speed: 800,

        visualDiameter: 18,

        muzzleHoldGap: 0
    });

export const POTATO_BOUNCE_CONFIG =
    Object.freeze({
        lifetimeSeconds: 1.5,

        firstImpactSpeedMultiplier: 0.25,

        subsequentBounceMultiplier: 0.55,

        dampingPerTick: 0.92,

        minimumSpeed: 5,

        separationDistance: 0.05
    });

export interface RangedProjectileProfile {
    readonly speed: number;

    readonly visualDiameter: number;

    readonly spreadDegrees: readonly number[];
}

function defineProjectileProfile(
    speed: number,

    visualDiameter: number,

    spreadDegrees: readonly number[] = [0]

): RangedProjectileProfile {
    return Object.freeze({
        speed,

        visualDiameter,

        spreadDegrees:
            Object.freeze([...spreadDegrees])
    });
}

export const RANGED_PROJECTILE_PROFILES:
    Readonly<
        Record<RangedWeaponId, RangedProjectileProfile>
    > = Object.freeze({
        glock:
            defineProjectileProfile(
                800,
                3
            ),

        shotgun:
            defineProjectileProfile(
                750,
                2,
                [-12, -6, 0, 6, 12]
            ),

        ak47:
            defineProjectileProfile(
                1000,
                3
            ),

        uzi:
            defineProjectileProfile(
                900,
                3
            ),

        minigun:
            defineProjectileProfile(
                1100,
                3
            ),

        sniper:
            defineProjectileProfile(
                1400,
                4
            ),

        "potato-gun":
            defineProjectileProfile(
                POTATO_PROJECTILE_CONFIG.speed,

                POTATO_PROJECTILE_CONFIG.visualDiameter
            )
    });

export function getRangedProjectileProfile(
    weaponId: RangedWeaponId
): RangedProjectileProfile {
    return RANGED_PROJECTILE_PROFILES[
        weaponId
    ];
}

export interface RangedProjectile {
    id: number;

    ownerId: string;

    weaponId: RangedWeaponId;

    x: number;

    y: number;

    angle: number;

    speed: number;

    remainingRange: number;

    // Present only after a potato has hit something.
    bounceUntilTick?: number;

    impact: RangedImpactProfile;

    statusEffects?: RangedStatusEffectProfile;
}

export interface RangedProjectileState {
    nextId: number;

    active: RangedProjectile[];
}

export function createRangedProjectileState():
    RangedProjectileState {
    return {
        nextId: 1,

        active: []
    };
}

/**
 * Determine whether a recently accepted
 * shot should display a muzzle flash.
 */

export function hasRecentRangedShot(
    cooldowns: Readonly<RangedFireState>,

    bodyId: number,

    currentTick: number,

    weaponId?: RangedWeaponId,

    tickRate: number = 20,

    individualFireIntervalMs?: number,
): boolean {
    if (weaponId === "potato-gun") {
        return false;
    }

    const nextFireTick =
        cooldowns[bodyId];

    if (nextFireTick === undefined) {
        return false;
    }

    const intervalUnits =
        getRangedShotIntervalUnits(
            weaponId,

            tickRate,

            individualFireIntervalMs,
        );

    const lastShotTick = Math.ceil(
        (
            Math.round(nextFireTick * 1000) -
            intervalUnits
        ) / 1000
    );

    const age =
        currentTick - lastShotTick;

    return (
        age >= 1 &&
        age <= RANGED_TEST_CONFIG.muzzleFlashTicks
    );
}


interface Vector {
    x: number;
    y: number;
}

export interface RangedTarget {
    id: string;
    x: number;
    y: number;
    radius: number;
}

export interface RangedBlocker {
    x: number;
    y: number;
    width: number;
    height: number;
    angle: number;

    // Present only for movable debris.
    bodyId?: number;
}

interface StaticWall {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface RangedWorld {
    bodyOf(bodyId: number): {
        getPosition(): Vector;
    } | null | undefined;
}

export type RangedHit =
    | {
        kind: "miss";

        distance: number;
    }
    | {
        kind: "blocked";

        distance: number;

        // Present when movable debris
        // blocks the shot.
        bodyId?: number;
    }
    | {
        kind: "zombie";

        targetId: string;

        distance: number;
    };

/**
 * Calculate the first intersection
 * between a ray and a circular target.
 */
export function rayCircleDistance(
    origin: Vector,

    direction: Vector,

    target: RangedTarget

): number | null {
    const dx = origin.x - target.x;
    const dy = origin.y - target.y;

    const b =
        dx * direction.x +
        dy * direction.y;

    const c =
        dx * dx +
        dy * dy -
        target.radius * target.radius;

    // The ray originates inside the target.
    if (c <= 0) {
        return 0;
    }

    const discriminant = b * b - c;

    if (discriminant < 0) {
        return null;
    }

    const distance =
        -b - Math.sqrt(discriminant);

    return distance >= 0
        ? distance
        : null;
}

/**
 * Calculate the first intersection with
 * a potentially rotated rectangle.
 */
export function rayRectangleDistance(
    origin: Vector,

    direction: Vector,

    rectangle: RangedBlocker

): number | null {
    const cos = Math.cos(rectangle.angle);
    const sin = Math.sin(rectangle.angle);

    const dx = origin.x - rectangle.x;
    const dy = origin.y - rectangle.y;

    // Convert the ray into the rectangle's
    // local coordinate system.
    const localX = dx * cos + dy * sin;

    const localY = -dx * sin + dy * cos;

    const directionX =
        direction.x * cos +
        direction.y * sin;

    const directionY =
        -direction.x * sin +
        direction.y * cos;

    let minimum = 0;

    let maximum = Infinity;

    const axes = [
        [
            localX,
            directionX,
            rectangle.width / 2
        ],
        [
            localY,
            directionY,
            rectangle.height / 2
        ]
    ];

    for (const [position, velocity, halfSize] of axes) {
        // Ray parallel to this rectangle axis.
        if (Math.abs(velocity) < 1e-10) {
            if (Math.abs(position) > halfSize) {
                return null;
            }

            continue;
        }

        let first =
            (-halfSize - position) / velocity;

        let second =
            (halfSize - position) / velocity;

        if (first > second) {
            [first, second] = [second, first];
        }

        minimum = Math.max(minimum, first);

        maximum = Math.min(maximum, second);

        if (maximum < minimum) {
            return null;
        }
    }

    return minimum;
}

/**
 * Find the closest unobstructed target.
 *
 * Blocking geometry takes priority
 * when intersections have equal distances.
 */
export function traceRangedShot(
    origin: Vector,

    angle: number,

    range: number,

    targets: readonly RangedTarget[],

    blockers: readonly RangedBlocker[]

): RangedHit {
    if (
        !Number.isFinite(origin.x) ||
        !Number.isFinite(origin.y) ||
        !Number.isFinite(angle) ||
        !Number.isFinite(range) ||
        range <= 0
    ) {
        throw new Error(
            "Invalid ranged shot parameters"
        );
    }

    const direction = {
        x: Math.cos(angle),

        y: Math.sin(angle)
    };

    let hit: RangedHit = {
        kind: "miss",

        distance: range
    };

    // Evaluate obstructions first.
    for (const blocker of blockers) {
        const distance =
            rayRectangleDistance(
                origin,
                direction,
                blocker
            );

        if (
            distance !== null &&
            distance <= range &&
            (
                hit.kind === "miss" ||
                distance < hit.distance ||

                // Static walls take priority over
                // debris at equal hit distances.
                (
                    distance === hit.distance &&
                    hit.kind === "blocked" &&
                    hit.bodyId !== undefined &&
                    blocker.bodyId === undefined
                )
            )
        ) {
            hit =
                blocker.bodyId === undefined
                    ? {
                        kind: "blocked",

                        distance
                    }
                    : {
                        kind: "blocked",

                        distance,

                        bodyId: blocker.bodyId
                    };
        }
    }

    // Stable target ordering for deterministic
    // resolution of equal-distance hits.
    const orderedTargets = [...targets].sort(
        (a, b) =>
            a.id < b.id ? -1 :
            a.id > b.id ? 1 : 0
    );

    for (const target of orderedTargets) {
        const distance =
            rayCircleDistance(
                origin,
                direction,
                target
            );

        if (
            distance !== null &&
            distance <= range &&
            (
                hit.kind === "miss" ||
                distance < hit.distance
            )
        ) {
            hit = {
                kind: "zombie",

                targetId: target.id,

                distance
            };
        }
    }

    return hit;
}

/**
 * Convert walls and environmental objects
 * into ranged collision rectangles.
 */
export function createRangedBlockers(
    walls: readonly StaticWall[],

    objects: readonly EnvironmentRenderObject[]

): RangedBlocker[] {
    return [
        // Static walls cannot receive knockback.
        ...walls.map(wall => ({
            x: wall.x + wall.width / 2,

            y: wall.y + wall.height / 2,

            width: wall.width,

            height: wall.height,

            angle: 0
        })),

        // Movable debris retains its physical ID.
        ...objects.map(object => ({
            x: object.x,

            y: object.y,

            width: object.collisionWidth,

            height: object.collisionHeight,

            angle: Math.atan2(
                object.rotationSin,
                object.rotationCos
            ),

            bodyId: object.bodyId
        }))
    ];
}

export interface RangedFireContext {
    players: Readonly<
        Record<string, PlayerState>
    >;

    world: RangedWorld;

    cooldowns: RangedFireState;

    consumedPresses: Record<number, number>;

    fireMode: RangedFireMode;

    weaponId?: RangedWeaponId;

    projectiles?: RangedProjectileState;

    // Authoritative ammunition belonging
    // to individual ranged weapon owners.
    ammunition?: RangedAmmunitionState;

    automaticReload?: boolean;

    recoilEnabled?: boolean;

    accuracySpreadEnabled?: boolean;

    tickRate?: number;

    knockbackEffects: KnockbackState;

    shooterRecoilEffects?: ShooterRecoilState;

    blockers: readonly RangedBlocker[];

    applyDebrisKnockback: (
        bodyId: number,

        directionX: number,

        directionY: number,

        impulseStrength: number,

        impactPoint?: {
            x: number;
            y: number;
        }
    ) => void;

    tick: number;

    scale: number;

    enabled: boolean;

    allowKnockback: boolean;

        /**
     * Retrieve the originating individual
     * weapon's status effect configuration.
     */
    getStatusEffects?: (
        ownerId: string,
    ) => RangedStatusEffectProfile | undefined;


    /**
     * Report eligible projectile impacts
     * to the authoritative simulation.
     */
    onStatusImpact?: (
        impact: RangedStatusImpact,
    ) => void;
}

/**
 * Calculate the exact world-space point
 * where the projectile intersects a target.
 */
function calculateRangedImpactPoint(
    origin: Vector,

    angle: number,

    distance: number
): Vector {
    return {
        x:
            origin.x +
            Math.cos(angle) * distance,

        y:
            origin.y +
            Math.sin(angle) * distance
    };
}


/**
 * Report a projectile's first eligible
 * status effect impact.
 */
function reportRangedStatusImpact(
    context: RangedFireContext,

    hit: RangedHit,

    ownerId: string,

    projectileId: number,

    effects:
        RangedStatusEffectProfile |
        undefined,
): void {
    if (
        !context.enabled ||

        !context.allowKnockback ||

        !context.onStatusImpact ||

        !effects ||

        hit.kind !== "zombie"
    ) {
        return;
    }

    const target =
        context.players[hit.targetId];

    if (
        !target?.alive ||

        target.faction !== "zombie" ||

        ownerId === hit.targetId
    ) {
        return;
    }

    if (
        effects.stunChancePercent === 0 &&

        effects.slowChancePercent === 0
    ) {
        return;
    }

    context.onStatusImpact({
        projectileId,

        ownerId,

        targetId:
            hit.targetId,

        effects: {
            ...effects,
        },
    });
}


function applyRangedHit(
    context: RangedFireContext,

    hit: RangedHit,

    angle: number,

    impact: RangedImpactProfile,

    origin: Vector,

    weaponId?: RangedWeaponId
): void {
    if (!context.allowKnockback) {
        return;
    }

    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);

    // Handle wall and debris collisions.
    if (hit.kind === "blocked") {
        if (hit.bodyId !== undefined) {
            const impactPoint =
                calculateRangedImpactPoint(
                    origin,
                    angle,
                    hit.distance
                );

            context.applyDebrisKnockback(
                hit.bodyId,

                directionX,

                directionY,

                impact.debrisImpulse,

                impactPoint
            );
        }

        return;
    }

    if (hit.kind === "miss") {
        return;
    }

    const target =
        context.players[hit.targetId];

    if (!target || !target.alive) {
        return;
    }

    // Only the potato gun is permitted
    // to knock back human players.
    const allowHuman =
        weaponId === "potato-gun";

    applyZombieKnockback(
        context.knockbackEffects,

        target,

        directionX,

        directionY,

        impact.knockbackSpeed,

        context.allowKnockback,

        allowHuman
    );
}

/**
 * Determine which players a particular
 * projectile is allowed to collide with.
 */
function getEligibleRangedTargets(
    context: RangedFireContext,

    targets: readonly RangedTarget[],

    ownerId: string,

    weaponId?: RangedWeaponId
): RangedTarget[] {
    return targets.filter(target => {
        // A projectile must never directly
        // knock back its own shooter.
        if (target.id === ownerId) {
            return false;
        }

        const player =
            context.players[target.id];

        if (!player || !player.alive) {
            return false;
        }

        // Potatoes can hit humans and zombies.
        if (weaponId === "potato-gun") {
            return (
                player.faction === "human" ||
                player.faction === "zombie"
            );
        }

        // All other ranged weapons retain
        // their zombie-only behavior.
        return player.faction === "zombie";
    });
}

/**
 * Calculate the outward normal of
 * a contacted player or rectangle.
 */
function calculateRangedImpactNormal(
    context: RangedFireContext,

    hit: RangedHit,

    origin: Vector,

    angle: number,

    targets: readonly RangedTarget[]
): Vector {
    const direction = {
        x: Math.cos(angle),
        y: Math.sin(angle)
    };

    const point =
        calculateRangedImpactPoint(
            origin,
            angle,
            hit.distance
        );

    let normal: Vector = {
        x: -direction.x,
        y: -direction.y
    };

    if (hit.kind === "zombie") {
        // The existing hit-kind name is retained
        // for compatibility with the ray tests.
        // It can now also identify a human
        // hit by a potato.
        const target = targets.find(
            entry => entry.id === hit.targetId
        );

        if (target) {
            const dx = point.x - target.x;
            const dy = point.y - target.y;

            const length = Math.hypot(dx, dy);

            if (length > 1e-8) {
                normal = {
                    x: dx / length,
                    y: dy / length
                };
            }
        }
    }

    if (hit.kind === "blocked") {
        const blocker =
            context.blockers.find(entry => {
                if (entry.bodyId !== hit.bodyId) {
                    return false;
                }

                const distance =
                    rayRectangleDistance(
                        origin,
                        direction,
                        entry
                    );

                return (
                    distance !== null &&
                    Math.abs(
                        distance - hit.distance
                    ) < 1e-7
                );
            });

        if (blocker) {
            const cos = Math.cos(blocker.angle);
            const sin = Math.sin(blocker.angle);

            const dx = point.x - blocker.x;
            const dy = point.y - blocker.y;

            // Transform into the rectangle's
            // local coordinate system.
            const localX = dx * cos + dy * sin;

            const localY = -dx * sin + dy * cos;

            const halfWidth = blocker.width / 2;
            const halfHeight = blocker.height / 2;

            const edgeX = Math.abs(
                Math.abs(localX) - halfWidth
            );

            const edgeY = Math.abs(
                Math.abs(localY) - halfHeight
            );

            const nx =
                edgeX <= edgeY
                    ? (localX >= 0 ? 1 : -1)
                    : 0;

            const ny =
                edgeX > edgeY
                    ? (localY >= 0 ? 1 : -1)
                    : 0;

            // Rotate the normal back into
            // world coordinates.
            normal = {
                x: nx * cos - ny * sin,

                y: nx * sin + ny * cos
            };
        }
    }

    // Handle unusual cases where the projectile
    // begins inside a collision shape.
    const dot =
        direction.x * normal.x +
        direction.y * normal.y;

    if (dot >= 0) {
        return {
            x: -direction.x,
            y: -direction.y
        };
    }

    return normal;
}

/**
 * Reflect a potato away from the
 * contacted collision surface.
 */
function reflectPotato(
    context: RangedFireContext,

    projectile: RangedProjectile,

    hit: RangedHit,

    targets: readonly RangedTarget[],

    firstImpact: boolean
): void {
    const origin = {
        x: projectile.x,
        y: projectile.y
    };

    const normal =
        calculateRangedImpactNormal(
            context,

            hit,

            origin,

            projectile.angle,

            targets
        );

    const point =
        calculateRangedImpactPoint(
            origin,

            projectile.angle,

            hit.distance
        );

    const directionX =
        Math.cos(projectile.angle);

    const directionY =
        Math.sin(projectile.angle);

    const dot =
        directionX * normal.x +
        directionY * normal.y;

    // Reflection: r = d - 2(d·n)n
    const reflectedX =
        directionX - 2 * dot * normal.x;

    const reflectedY =
        directionY - 2 * dot * normal.y;

    projectile.angle =
        Math.atan2(
            reflectedY,
            reflectedX
        );

    projectile.x =
        point.x +
        normal.x *
        POTATO_BOUNCE_CONFIG.separationDistance;

    projectile.y =
        point.y +
        normal.y *
        POTATO_BOUNCE_CONFIG.separationDistance;

    if (firstImpact) {
        projectile.speed *=
            POTATO_BOUNCE_CONFIG
                .firstImpactSpeedMultiplier;

        projectile.bounceUntilTick =
            context.tick +
            Math.ceil(
                POTATO_BOUNCE_CONFIG.lifetimeSeconds *
                (context.tickRate ?? 20)
            );

    } else {
        projectile.speed *=
            POTATO_BOUNCE_CONFIG
                .subsequentBounceMultiplier;
    }

    // The projectile now uses its bounce
    // lifetime instead of its normal range.
    projectile.remainingRange = 0;
}

function advanceRangedProjectiles(
    context: RangedFireContext,

    targets: readonly RangedTarget[]
): void {
    const state = context.projectiles;

    if (!state || state.active.length === 0) {
        return;
    }

    const tickRate = context.tickRate ?? 20;

    if (
        !Number.isFinite(tickRate) ||
        tickRate <= 0
    ) {
        throw new Error(
            "Invalid projectile tick rate"
        );
    }

    const remaining: RangedProjectile[] = [];

    const ordered = [...state.active].sort(
        (a, b) => a.id - b.id
    );

    for (const projectile of ordered) {
        const eligibleTargets =
            getEligibleRangedTargets(
                context,

                targets,

                projectile.ownerId,

                projectile.weaponId
            );

        const bouncing =
            projectile.bounceUntilTick !==
            undefined;

        // Remove potatoes after their
        // post-impact lifetime expires.
        if (
            projectile.bounceUntilTick !== undefined &&
            context.tick >= projectile.bounceUntilTick
        ) {
            continue;
        }

        // Gradually slow reflected potatoes.
        if (bouncing) {
            projectile.speed *= Math.pow(
                POTATO_BOUNCE_CONFIG.dampingPerTick,
                20 / tickRate
            );

            if (
                projectile.speed <
                POTATO_BOUNCE_CONFIG.minimumSpeed
            ) {
                projectile.speed = 0;

                // Remain visible until expiration,
                // even when completely stationary.
                remaining.push(projectile);

                continue;
            }
        }

        const distance = bouncing
            ? projectile.speed / tickRate
            : Math.min(
                projectile.speed / tickRate,

                projectile.remainingRange
            );

        if (distance <= 0) {
            continue;
        }

        const origin = {
            x: projectile.x,
            y: projectile.y
        };

        const hit = traceRangedShot(
            origin,

            projectile.angle,

            distance,

            eligibleTargets,

            context.blockers
        );

        if (hit.kind !== "miss") {
            if (!bouncing) {
                // Apply combat effects only
                // on the first impact.

                reportRangedStatusImpact(
                    context,

                    hit,

                    projectile.ownerId,

                    projectile.id,

                    projectile.statusEffects,
                );
                applyRangedHit(
                    context,

                    hit,

                    projectile.angle,

                    projectile.impact,

                    origin,

                    projectile.weaponId
                );
            }

            if (
                projectile.weaponId === "potato-gun"
            ) {
                if (
                    bouncing &&
                    hit.distance <= 1e-8
                ) {
                    // Prevent repeated collisions
                    // when geometry traps a potato.
                    projectile.speed = 0;
                } else {
                    reflectPotato(
                        context,

                        projectile,

                        hit,

                        eligibleTargets,

                        !bouncing
                    );
                }

                remaining.push(projectile);
            }

            // Ordinary bullets and pellets
            // are removed on impact.
            continue;
        }

        // Unobstructed projectile movement.
        projectile.x +=
            Math.cos(projectile.angle) *
            distance;

        projectile.y +=
            Math.sin(projectile.angle) *
            distance;

        if (bouncing) {
            remaining.push(projectile);

            continue;
        }

        projectile.remainingRange -= distance;

        if (projectile.remainingRange > 0) {
            remaining.push(projectile);
        }
    }

    state.active = remaining;
}

/**
 * Spawn one or more traveling projectiles
 * at the selected weapon's muzzle.
 */
function spawnRangedProjectiles(
    context: RangedFireContext,

    ownerId: string,

    weaponId: RangedWeaponId,

    origin: Vector,

    angle: number,

    targets: readonly RangedTarget[],

    impact: RangedImpactProfile,

    individualRange?: number,

    statusEffects?: RangedStatusEffectProfile

): void {
    const state = context.projectiles;

    if (!state) {
        throw new Error(
            "Missing ranged projectile state"
        );
    }

    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    const projectileProfile =
        getRangedProjectileProfile(
            weaponId
        );

    // Prefer the originating weapon's
    // individual effective projectile range.
    const effectiveRange =
        individualRange ??
        getRangedWeaponRange(
            weaponId
        );

    if (
        !Number.isFinite(effectiveRange) ||

        effectiveRange <= 0
    ) {
        throw new RangeError(
            "Invalid effective projectile range",
        );
    }

    const radius =
        getCharacterDefinition(
            "human"
        ).collisionRadius;

    const muzzleDistance =
        calculateWeaponTipDistance(
            radius,

            definition.visualLength,
        );


    const eligibleTargets =
        getEligibleRangedTargets(
            context,

            targets,

            ownerId,

            weaponId
        );

    // Prevent weapons from spawning
    // projectiles through walls or debris.
    const muzzleHit = traceRangedShot(
        origin,

        angle,

        Math.min(
            muzzleDistance,
            effectiveRange
        ),

        eligibleTargets,

        context.blockers
    );

    if (muzzleHit.kind !== "miss") {

        // Allocate an impact identity even when
        // a projectile immediately contacts an
        // obstruction at the muzzle.
        const muzzleProjectileId =
            weaponId === "potato-gun" ||
            statusEffects !== undefined
                ? state.nextId++
                : undefined;

        if (muzzleProjectileId !== undefined) {
            reportRangedStatusImpact(
                context,

                muzzleHit,

                ownerId,

                muzzleProjectileId,

                statusEffects,
            );
        }
        applyRangedHit(
            context,

            muzzleHit,

            angle,

            impact,

            origin,

            weaponId
        );
 
        if (weaponId === "potato-gun") {
            // Create the potato even when an
            // obstruction is close to the muzzle.
            const projectile: RangedProjectile = {
                id:
                    muzzleProjectileId ??
                    state.nextId++,

                ownerId,

                weaponId,

                x: origin.x,

                y: origin.y,

                angle,

                speed:
                    projectileProfile.speed,

                remainingRange: 0,

                impact: {
                    ...impact
                },

                // NEW: Preserve individual status effects.
                ...(
                    statusEffects !== undefined
                        ? {
                            statusEffects: {
                                ...statusEffects,
                            },
                        }
                        : {}
                ),
            };

            reflectPotato(
                context,

                projectile,

                muzzleHit,

                eligibleTargets,

                true
            );

            state.active.push(projectile);
        }

        return;
    }

    // Subtract the distance between the
    // firing origin and the weapon's muzzle.
    const remainingRange =
        effectiveRange -
        muzzleDistance;

    if (remainingRange <= 0) {
        return;
    }

    // Every pellet begins at the same
    // physical muzzle position.
    const muzzleX =
        origin.x +
        Math.cos(angle) *
        muzzleDistance;

    const muzzleY =
        origin.y +
        Math.sin(angle) *
        muzzleDistance;

    const projectileCount =
        projectileProfile.spreadDegrees.length;

    // Divide the shot's total impact
    // among all generated projectiles.
    const projectileImpact = {
        knockbackSpeed:
            impact.knockbackSpeed /
            projectileCount,

        debrisImpulse:
            impact.debrisImpulse /
            projectileCount
    };

    // Generate projectiles in stable order.
    for (
        const offsetDegrees of
        projectileProfile.spreadDegrees
    ) {
        const projectileId =
            state.nextId++;

        const accuracyOffset =
            context.accuracySpreadEnabled === true
                ? calculateRangedSpreadOffset(
                    weaponId,
                    context.tick,
                    projectileId
                )
                : 0;

        const finalOffsetDegrees =
            offsetDegrees +
            accuracyOffset;

        const projectileAngle =
            angle +
            finalOffsetDegrees *
            Math.PI / 180;

        state.active.push({
            id: projectileId,

            ownerId,

            weaponId,

            x: muzzleX,

            y: muzzleY,

            angle: projectileAngle,

            speed:
                projectileProfile.speed,

            remainingRange,

            impact: {
                ...projectileImpact
            },

            ...(
                statusEffects !== undefined
                    ? {
                        statusEffects: {
                            ...statusEffects,
                        },
                    }
                    : {}
            ),
        });
    } // Closes the projectile generation loop.
} // Closes spawnRangedProjectiles().


/**
 * Apply backward recoil to the shooter
 * after an accepted ranged shot.
 */

function applyRangedShooterRecoil(
    context: RangedFireContext,

    player: PlayerState,

    angle: number,

): void {
    if (
        !context.enabled ||
        !context.allowKnockback ||
        context.recoilEnabled !== true ||
        !context.weaponId ||
        !player.alive ||
        player.faction !== "human" ||
        !Number.isFinite(angle)
    ) {
        return;
    }

    // Retrieve the individual configuration
    // associated with the current weapon.
    const ammunition =
        context.ammunition?.[player.body];

    const individualRecoilSpeed =
        ammunition?.weaponId === context.weaponId
            ? ammunition.instanceRecoilSpeed
            : undefined;

    // Resolve the individual recoil statistic
    // while preserving legacy weapon support.
    const recoilSpeed =
        resolveIndividualRangedRecoil(
            context.weaponId,

            individualRecoilSpeed,
        );

    // Weapons with zero recoil do not
    // generate a shooter movement effect.
    if (recoilSpeed <= 0) {
        return;
    }

    // NEW: Use the independent shooter recoil system
    // whenever authoritative recoil state is supplied.
    if (context.shooterRecoilEffects !== undefined) {
        applyShooterRecoil(
            context.shooterRecoilEffects,

            player,

            angle,

            recoilSpeed,

            context.allowKnockback,
        );

        return;
    }

    // Preserve compatibility with older
    // isolated ranged weapon test fixtures.
    applyZombieKnockback(
        context.knockbackEffects,

        player,

        -Math.cos(angle),

        -Math.sin(angle),

        recoilSpeed,

        context.allowKnockback,

        true,
    );
}


/**
 * Automatically reload empty ranged
 * weapons belonging to eligible players.
 */
function processAutomaticRangedReloads(
    context: RangedFireContext
): void {
    if (
        !context.enabled ||
        !context.allowKnockback ||
        context.automaticReload !== true ||
        !context.ammunition ||
        !context.weaponId ||
        !context.projectiles
    ) {
        return;
    }

    const ids =
        Object.keys(context.players).sort();

    for (const id of ids) {
        const player =
            context.players[id];

        if (
            !player.alive ||
            player.faction !== "human"
        ) {
            continue;
        }

        const body =
            context.world.bodyOf(
                player.body
            );

        if (!body) {
            continue;
        }

        const ammunition =
            context.ammunition[player.body];

        if (
            !ammunition ||
            ammunition.weaponId !==
                context.weaponId
        ) {
            continue;
        }

        tryStartAutomaticRangedReload(
            ammunition,

            context.tick,

            context.tickRate ?? 20
        );
    }
}

/**
 * Process the development-only ranged weapon.
 *
 * Holding the primary mouse button fires
 * at a fixed, deterministic interval.
 */
export function processDevelopmentRangedFire(
    context: RangedFireContext
): number {
    if (
        !context.enabled ||
        !context.allowKnockback
    ) {
        return 0;
    }

    if (
        !Number.isFinite(context.scale) ||
        context.scale <= 0
    ) {
        throw new Error(
            "Invalid ranged physics scale"
        );
    }

    const ids =
        Object.keys(context.players).sort();

    const targets: RangedTarget[] = [];

    // Collect active zombie collision circles.
    for (const id of ids) {
        const player = context.players[id];

        if (!player.alive) {
            continue;
        }

        const body =
            context.world.bodyOf(player.body);

        if (!body) {
            continue;
        }

        const position = body.getPosition();

        targets.push({
            id,

            x: position.x * context.scale,

            y: position.y * context.scale,

            radius:
                getCharacterDefinition(
                    player.faction
                ).collisionRadius
        });
    }

    // Advance projectiles fired on previous ticks.
    advanceRangedProjectiles(
        context,
        targets
    );

    let shotsFired = 0;

    const impact = context.weaponId
    ? getRangedImpactProfile(
        context.weaponId
    )
    : {
        knockbackSpeed:
            RANGED_TEST_CONFIG.knockbackSpeed,

        debrisImpulse:
            RANGED_TEST_CONFIG.debrisImpulse
    };

    // Process human shooters in stable ID order.
    for (const id of ids) {
        const player = context.players[id];

        if (
            !player.alive ||
            player.faction !== "human"
        ) {
            continue;
        }

        // Compare the synchronized mouse-down
        // sequence with the last processed sequence.
        const previousPress =
            context.consumedPresses[player.body] ?? 0;

        const newPress =
            player.firePress !== previousPress;

        // Consume the press immediately, even if
        // the weapon is currently on cooldown.
        context.consumedPresses[player.body] =
            player.firePress;

        // Semi-automatic weapons require a new press.
        // Automatic weapons can continue firing
        // while the primary button is held.
        const wantsToFire =
            context.fireMode === "automatic"
                ? newPress || player.fireHeld
                : newPress;

        if (!wantsToFire) {
            continue;
        }

        const nextFireTick =
            context.cooldowns[player.body] ?? 0;

        if (context.tick < nextFireTick) {
            continue;
        }

        const body =
            context.world.bodyOf(player.body);

        if (!body) {
            continue;
        }

        const position = body.getPosition();

        const origin = {
            x: position.x * context.scale,

            y: position.y * context.scale
        };

        const angle =
            player.aim * Math.PI * 2 / 65536;
        // Retrieve the individual weapon's
        // authoritative ammunition configuration.
        const individualFireIntervalMs =
            context.ammunition?.[player.body]
                ?.instanceFireIntervalMs;

        // Calculate the individual weapon's firing
        // deadline while preserving fractional cadence.
        const scheduledNextFireTick =
            getNextRangedFireTick(
                context.tick,

                context.cooldowns[player.body],

                context.weaponId,

                context.tickRate ?? 20,

                context.fireMode === "automatic" &&
                    player.fireHeld,

                individualFireIntervalMs,
            );


        // Enforce authoritative ammunition when
        // an ammunition collection is supplied.
        if (context.ammunition !== undefined) {
            // Ammunition-enabled firing requires
            // a valid equipped traveling weapon.
            if (
                context.weaponId === undefined ||
                context.projectiles === undefined
            ) {
                continue;
            }

            const consumed =
                tryConsumeRangedRound(
                    context.ammunition,

                    player.body,

                    context.weaponId
                );

            // Empty magazines, missing ammunition
            // and active reloads cannot fire.
            if (!consumed) {
                continue;
            }
        }

        // Only accepted shots activate cooldowns.
        context.cooldowns[player.body] =
            scheduledNextFireTick;

        shotsFired++;

        // Apply one recoil impulse per accepted shot.
        applyRangedShooterRecoil(
            context,

            player,

            angle
        );

        // All registered ranged weapons use
        // synchronized traveling projectiles.
        if (context.weaponId !== undefined) {
            const ammunition =
                context.ammunition?.[player.body];

            const individualRange =
                ammunition?.instanceRange;

            const individualImpact =
                resolveIndividualRangedImpact(
                    impact,

                    ammunition?.instanceKnockbackSpeed,
                );

            // Capture the originating individual
            // weapon's status effect statistics.
            const statusEffects =
                context.getStatusEffects?.(id);

            spawnRangedProjectiles(
                context,

                id,

                context.weaponId,

                origin,

                angle,

                targets,

                individualImpact,

                individualRange,

                statusEffects,
            );

            continue;
        }


        const hit = traceRangedShot(
            origin,

            angle,

            RANGED_TEST_CONFIG.range,

            getEligibleRangedTargets(
                context,
                targets,
                id,
                context.weaponId
            ),

            context.blockers
        );

        applyRangedHit(
            context,

            hit,

            angle,

            impact,

            origin,

            context.weaponId
        );
    }
    // Automatically reload empty magazines
    // after accepted shots have been processed.
    processAutomaticRangedReloads(
        context
    );

    return shotsFired;
}
