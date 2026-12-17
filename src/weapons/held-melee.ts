
import {
    calculateWeaponAttachmentDistance,
} from "./weapon-attachment.ts";

import {
    calculateMeleeLength,
    getMeleeWeaponDefinition,
    type MeleeWeaponId
} from "./melee-definitions.ts";

import {
    getCharacterDefinition
} from "../players/character-registry.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

import type {
    EnvironmentRenderObject
} from "../environment/object-render-state.ts";

export const MELEE_PUSH_CONFIG = Object.freeze({
    // Gap between player and held weapon.
    holdGap: 0,

    // Maximum additional speed per tick.
    maximumVelocityChange: 45
});

export interface AxisAlignedRectangle {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/**
 * Centre-based oriented rectangle.
 *
 * Width extends along the aiming direction.
 * Height extends perpendicular to aim.
 */
export interface OrientedRectangle {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly angle: number;
}

export interface HeldMeleePose
    extends OrientedRectangle {

    readonly ownerId: string;

    readonly weaponId: MeleeWeaponId;

    readonly ownerX: number;
    readonly ownerY: number;

    readonly directionX: number;
    readonly directionY: number;

    readonly heightBonus: number;

    readonly pushingSpeed: number;

    readonly blocked: boolean;
}

export interface HeldMeleeSettings {
    readonly enabled: boolean;

    readonly weaponId: MeleeWeaponId;

    readonly heightBonus: number;

    readonly scale: number;

    readonly worldWidth: number;
    readonly worldHeight: number;

    readonly walls:
        readonly AxisAlignedRectangle[];
    
    readonly physicalFixture?: boolean;
}

interface MeleePositionWorld {
    bodyOf(bodyId: number): {
        getPosition(): {
            x: number;
            y: number;
        };

        getAngle?(): number;

    } | null | undefined;
}

export interface MeleeDebrisPush {
    readonly ownerId: string;

    readonly bodyId: number;

    readonly directionX: number;
    readonly directionY: number;

    readonly speed: number;
}

type Vector = {
    x: number;
    y: number;
};

function dot(a: Vector, b: Vector): number {
    return a.x * b.x + a.y * b.y;
}

function rectangleAxes(
    rectangle: OrientedRectangle
): [Vector, Vector] {
    const cos = Math.cos(rectangle.angle);
    const sin = Math.sin(rectangle.angle);

    return [
        { x: cos, y: sin },

        { x: -sin, y: cos }
    ];
}

function projectionRadius(
    rectangle: OrientedRectangle,
    axis: Vector
): number {
    const [horizontal, vertical] =
        rectangleAxes(rectangle);

    return (
        Math.abs(dot(horizontal, axis)) *
            rectangle.width / 2 +

        Math.abs(dot(vertical, axis)) *
            rectangle.height / 2
    );
}

/**
 * Separating axis test for rotated rectangles.
 */
export function rectanglesOverlap(
    first: OrientedRectangle,
    second: OrientedRectangle
): boolean {
    const delta = {
        x: second.x - first.x,

        y: second.y - first.y
    };

    const axes = [
        ...rectangleAxes(first),

        ...rectangleAxes(second)
    ];

    for (const axis of axes) {
        const distance =
            Math.abs(dot(delta, axis));

        const combinedRadius =
            projectionRadius(first, axis) +
            projectionRadius(second, axis);

        if (distance > combinedRadius + 1e-8) {
            return false;
        }
    }

    return true;
}

function fitsWorld(
    rectangle: OrientedRectangle,
    width: number,
    height: number
): boolean {
    const extentX =
        projectionRadius(
            rectangle,
            { x: 1, y: 0 }
        );

    const extentY =
        projectionRadius(
            rectangle,
            { x: 0, y: 1 }
        );

    return (
        rectangle.x - extentX >= 0 &&

        rectangle.y - extentY >= 0 &&

        rectangle.x + extentX <= width &&

        rectangle.y + extentY <= height
    );
}

function overlapsWall(
    rectangle: OrientedRectangle,
    walls: readonly AxisAlignedRectangle[]
): boolean {
    return walls.some(wall =>
        rectanglesOverlap(
            rectangle,
            {
                x: wall.x + wall.width / 2,

                y: wall.y + wall.height / 2,

                width: wall.width,

                height: wall.height,

                angle: 0
            }
        )
    );
}

/**
 * Derive the held weapon transform from
 * the synchronized player state.
 */
export function createHeldMeleePoses(
    players: Readonly<
        Record<string, PlayerState>
    >,

    world: MeleePositionWorld,

    settings: HeldMeleeSettings

): HeldMeleePose[] {
    if (!settings.enabled) {
        return [];
    }

    if (
        !Number.isFinite(settings.scale) ||
        settings.scale <= 0 ||
        !Number.isFinite(settings.worldWidth) ||
        settings.worldWidth <= 0 ||
        !Number.isFinite(settings.worldHeight) ||
        settings.worldHeight <= 0
    ) {
        throw new Error(
            "Invalid held melee world settings"
        );
    }

    const definition =
        getMeleeWeaponDefinition(
            settings.weaponId
        );

    const length =
        calculateMeleeLength(
            definition.length,
            settings.heightBonus
        );

    const radius =
        getCharacterDefinition("human")
            .collisionRadius;

    const distance =
        calculateWeaponAttachmentDistance(radius) +
        length / 2;

    const poses: HeldMeleePose[] = [];

    for (const id of Object.keys(players).sort()) {
        const player = players[id];

        if (
            !player.alive ||
            player.faction !== "human"
        ) {
            continue;
        }

        const body =
            world.bodyOf(player.body);

        if (!body) {
            continue;
        }

        const position = body.getPosition();

        const ownerX =
            position.x * settings.scale;

        const ownerY =
            position.y * settings.scale;

        const requestedAngle =
            player.aim * Math.PI * 2 / 65536;

        if (
            settings.physicalFixture &&
            !body.getAngle
        ) {
            throw new Error(
                "Missing physical melee body angle"
            );
        }

        const angle =
            settings.physicalFixture
                ? body.getAngle!()
                : requestedAngle;

        const directionX = Math.cos(angle);

        const directionY = Math.sin(angle);

        const rectangle: OrientedRectangle = {
            x: ownerX + directionX * distance,

            y: ownerY + directionY * distance,

            width: length,

            height: definition.width,

            angle
        };

        /**
         * Conservative obstruction check.
         *
         * Check the full area between the
         * player centre and weapon front.
         */
        const reach =
            distance + length / 2;

        const corridor: OrientedRectangle = {
            x: ownerX + directionX * reach / 2,

            y: ownerY + directionY * reach / 2,

            width: reach,

            height: definition.width,

            angle
        };

        const blocked =
            !settings.physicalFixture &&
            (
                !fitsWorld(
                    corridor,
                    settings.worldWidth,
                    settings.worldHeight
                ) ||

                overlapsWall(
                    corridor,
                    settings.walls
                )
            );

        const forwardMovement = Math.max(
            0,

            Math.min(
                1,

                player.move[0] * directionX +
                player.move[1] * directionY
            )
        );

        poses.push({
            ...rectangle,

            ownerId: id,

            weaponId: definition.id,

            ownerX,
            ownerY,

            directionX,
            directionY,

            heightBonus: settings.heightBonus,

            pushingSpeed:
                settings.physicalFixture
                    ? 0
                    : definition.pushingSpeed *
                        forwardMovement,

            blocked
        });
    }

    return poses;
}

/**
 * Identify actual environmental bodies
 * overlapping the held weapon geometry.
 */
export function collectMeleeDebrisPushes(
    poses: readonly HeldMeleePose[],

    objects: readonly EnvironmentRenderObject[]

): MeleeDebrisPush[] {
    const pushes: MeleeDebrisPush[] = [];

    const orderedPoses = [...poses].sort(
        (a, b) =>
            a.ownerId < b.ownerId
                ? -1
                : a.ownerId > b.ownerId
                    ? 1
                    : 0
    );

    const orderedObjects = [...objects].sort(
        (a, b) => a.bodyId - b.bodyId
    );

    for (const pose of orderedPoses) {
        if (
            pose.blocked ||
            pose.pushingSpeed <= 0
        ) {
            continue;
        }

        for (const object of orderedObjects) {
            const forwardDistance =
                (object.x - pose.ownerX) *
                    pose.directionX +

                (object.y - pose.ownerY) *
                    pose.directionY;

            if (forwardDistance <= 0) {
                continue;
            }

            const rectangle: OrientedRectangle = {
                x: object.x,

                y: object.y,

                width: object.collisionWidth,

                height: object.collisionHeight,

                angle: Math.atan2(
                    object.rotationSin,
                    object.rotationCos
                )
            };

            if (
                !rectanglesOverlap(
                    pose,
                    rectangle
                )
            ) {
                continue;
            }

            pushes.push({
                ownerId: pose.ownerId,

                bodyId: object.bodyId,

                directionX: pose.directionX,

                directionY: pose.directionY,

                speed: pose.pushingSpeed
            });
        }
    }

    return pushes;
}

/**
 * Calculate a bounded additional velocity.
 *
 * Input and output are physics-space velocities.
 */
export function calculateMeleePushVelocity(
    current: Vector,

    push: MeleeDebrisPush,

    scale: number

): Vector {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid melee physics scale"
        );
    }

    const direction = {
        x: push.directionX,

        y: push.directionY
    };

    const currentForwardSpeed =
        dot(current, direction) * scale;

    const increase = Math.min(
        MELEE_PUSH_CONFIG.maximumVelocityChange,

        Math.max(
            0,

            push.speed - currentForwardSpeed
        )
    );

    return {
        x:
            current.x +
            direction.x * increase / scale,

        y:
            current.y +
            direction.y * increase / scale
    };
}
