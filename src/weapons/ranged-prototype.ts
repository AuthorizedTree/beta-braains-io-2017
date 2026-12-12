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

    // Physical impulse applied to movable debris.
    debrisImpulse: 12
});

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

    let shotsFired = 0;

    // Process human shooters in stable ID order.
    for (const id of ids) {
        const player = context.players[id];

        if (
            !player.alive ||
            player.faction !== "human" ||
            !player.fireHeld
        ) {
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
            RANGED_TEST_CONFIG.cooldownTicks;

        shotsFired++;

        const hit = traceRangedShot(
            origin,

            angle,

            RANGED_TEST_CONFIG.range,

            targets,

            context.blockers
        );

        // Handle shots obstructed by walls or debris.
        if (hit.kind === "blocked") {
            if (hit.bodyId !== undefined) {
                context.applyDebrisKnockback(
                    hit.bodyId,

                    Math.cos(angle),

                    Math.sin(angle),

                    RANGED_TEST_CONFIG.debrisImpulse
                );
            }

            // The shot stops at the obstruction.
            continue;
        }

        // Shots that miss have no physical effect.
        if (hit.kind === "miss") {
            continue;
        }

        const target =
            context.players[hit.targetId];

        applyZombieKnockback(
            context.knockbackEffects,

            target,

            Math.cos(angle),

            Math.sin(angle),

            RANGED_TEST_CONFIG.knockbackSpeed,

            context.allowKnockback
        );

    }

    return shotsFired;
}