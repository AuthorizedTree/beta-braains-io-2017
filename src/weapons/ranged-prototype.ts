import {
    RANGED_RELOAD_SECONDS,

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
    range: 500,

    knockbackSpeed: 240,

    cooldownTicks: 4,

    debrisImpulse: 12,

    // Duration of a visible muzzle flash.
    muzzleFlashTicks: 3
});

/**
 * Convert the selected weapon's reload
 * duration into simulation ticks.
 */
export function getRangedCooldownTicks(
    weaponId?: RangedWeaponId,

    tickRate: number = 20

): number {
    if (
        !Number.isFinite(tickRate) ||
        tickRate <= 0
    ) {
        throw new Error(
            "Invalid ranged weapon tick rate"
        );
    }

    const seconds = weaponId
        ? RANGED_RELOAD_SECONDS[weaponId]
        : RANGED_TEST_CONFIG.cooldownTicks / 20;

    return Math.max(
        1,

        Math.ceil(
            seconds * tickRate
        )
    );
}

/**
 * Next permitted firing tick, indexed
 * by the player's physical body ID.
 */
export type RangedFireState =
    Record<number, number>;

export function createRangedFireState():
    RangedFireState {
    return {};
}

export const POTATO_PROJECTILE_CONFIG =
    Object.freeze({
        speed: 400,

        visualDiameter: 18,

        muzzleHoldGap: 2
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

    impact: RangedImpactProfile;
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
 * Determine whether a recently accepted shot
 * should still display its muzzle flash.
 *
 * The current prototype uses one fixed cooldown
 * for all ranged weapons.
 */
export function hasRecentRangedShot(
    cooldowns: Readonly<RangedFireState>,

    bodyId: number,

    currentTick: number,

    weaponId?: RangedWeaponId,

    tickRate: number = 20

): boolean {
    // Potato guns never produce ordinary gunfire.
    if (weaponId === "potato-gun") {
        return false;
    }

    const nextFireTick =
        cooldowns[bodyId];

    if (nextFireTick === undefined) {
        return false;
    }

    const cooldownTicks =
        getRangedCooldownTicks(
            weaponId,

            tickRate
        );

    const lastShotTick =
        nextFireTick - cooldownTicks;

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

    tickRate?: number;

    knockbackEffects: KnockbackState;

    blockers: readonly RangedBlocker[];

    applyDebrisKnockback: (
        bodyId: number,

        directionX: number,

        directionY: number,

        impulseStrength: number
    ) => void;

    tick: number;

    scale: number;

    enabled: boolean;

    allowKnockback: boolean;
}

function applyRangedHit(
    context: RangedFireContext,

    hit: RangedHit,

    angle: number,

    impact: RangedImpactProfile

): void {
    if (!context.allowKnockback) {
        return;
    }

    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);

    if (hit.kind === "blocked") {
        if (hit.bodyId !== undefined) {
            context.applyDebrisKnockback(
                hit.bodyId,
                directionX,
                directionY,
                impact.debrisImpulse
            );
        }

        return;
    }

    if (hit.kind === "miss") {
        return;
    }

    const target =
        context.players[hit.targetId];

    if (!target) {
        return;
    }

    applyZombieKnockback(
        context.knockbackEffects,
        target,
        directionX,
        directionY,
        impact.knockbackSpeed,
        context.allowKnockback
    );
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

    // Process projectiles in stable ID order.
    const ordered = [...state.active].sort(
        (a, b) => a.id - b.id
    );

    for (const projectile of ordered) {
        const distance = Math.min(
            projectile.speed / tickRate,

            projectile.remainingRange
        );

        if (distance <= 0) {
            continue;
        }

        // Check the entire distance traveled
        // this tick, not only the endpoint.
        const hit = traceRangedShot(
            {
                x: projectile.x,
                y: projectile.y
            },

            projectile.angle,

            distance,

            targets,

            context.blockers
        );

        if (hit.kind !== "miss") {
            applyRangedHit(
                context,
                hit,
                projectile.angle,
                projectile.impact
            );

            // The projectile is consumed
            // immediately upon impact.
            continue;
        }

        projectile.x +=
            Math.cos(projectile.angle) *
            distance;

        projectile.y +=
            Math.sin(projectile.angle) *
            distance;

        projectile.remainingRange -=
            distance;

        // Preserve projectiles that still
        // have distance left to travel.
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

    impact: RangedImpactProfile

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

    const radius =
        getCharacterDefinition(
            "human"
        ).collisionRadius;

    const muzzleDistance =
        radius +
        POTATO_PROJECTILE_CONFIG.muzzleHoldGap +
        definition.visualLength;

    // Prevent weapons from spawning
    // projectiles through walls or debris.
    const muzzleHit = traceRangedShot(
        origin,

        angle,

        muzzleDistance,

        targets,

        context.blockers
    );

    if (muzzleHit.kind !== "miss") {
        applyRangedHit(
            context,

            muzzleHit,

            angle,

            impact
        );

        return;
    }

    const remainingRange =
        RANGED_TEST_CONFIG.range -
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
        const projectileAngle =
            angle +
            offsetDegrees *
            Math.PI / 180;

        state.active.push({
            id: state.nextId++,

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
            }
        });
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

        if (
            !player.alive ||
            player.faction !== "zombie"
        ) {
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

        // Every shot consumes its cooldown,
        // even when blocked or when it misses.
        context.cooldowns[player.body] =
            context.tick +
            getRangedCooldownTicks(
                context.weaponId,

                context.tickRate ?? 20
            );

        shotsFired++;

        // All registered ranged weapons use
        // synchronized traveling projectiles.
        if (context.weaponId !== undefined) {
            spawnRangedProjectiles(
                context,

                id,

                context.weaponId,

                origin,

                angle,

                targets,

                impact
            );

            continue;
        }

        const hit = traceRangedShot(
            origin,

            angle,

            RANGED_TEST_CONFIG.range,

            targets,

            context.blockers
        );

        applyRangedHit(
            context,
            hit,
            angle,
            impact
        );
    }

    return shotsFired;
}