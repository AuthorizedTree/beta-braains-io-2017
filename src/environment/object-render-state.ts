
import type {
    EnvironmentState
} from "./object-state.ts";

/**
 * Minimal physics interface required to
 * read environmental body transforms.
 */
interface EnvironmentTransformWorld {
    bodyOf(id: number): {
        getPosition(): {
            x: number;
            y: number;
        };

        getAngle(): number;
    } | null | undefined;
}

/**
 * Read-only environmental rendering data.
 *
 * Positions and dimensions are world pixels.
 * Rotation is represented as a unit vector.
 */
export interface EnvironmentRenderObject {
    readonly id: string;

    readonly bodyId: number;

    readonly definitionId: string;

    readonly mapId: string;

    readonly gid: number;

    readonly x: number;

    readonly y: number;

    readonly rotationCos: number;

    readonly rotationSin: number;

    readonly width: number;

    readonly height: number;

    readonly collisionWidth: number;

    readonly collisionHeight: number;
}

/**
 * Extract current environmental transforms
 * from the authoritative physics world.
 */
export function createEnvironmentRenderObjects(
    environment: EnvironmentState,

    world: EnvironmentTransformWorld,

    scale: number
): EnvironmentRenderObject[] {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid environment rendering scale"
        );
    }

    const objects = Object.values(environment)
        .sort(
            (a, b) =>
                a.historicalId -
                b.historicalId
        );

    const result: EnvironmentRenderObject[] = [];

    const bodyIds = new Set<number>();

    for (const object of objects) {
        // Objects without initialized bodies
        // are not ready for physical rendering.
        if (object.body === null) {
            continue;
        }

        if (bodyIds.has(object.body)) {
            throw new Error(
                `Duplicate environmental body: ${object.body}`
            );
        }

        bodyIds.add(object.body);

        const body = world.bodyOf(object.body);

        if (!body) {
            throw new Error(
                `Missing environmental body: ${object.instanceId}`
            );
        }

        const position = body.getPosition();

        const angle = body.getAngle();

        const x = position.x * scale;

        const y = position.y * scale;

        if (
            ![x, y, angle].every(Number.isFinite)
        ) {
            throw new Error(
                `Invalid environmental transform: ${object.instanceId}`
            );
        }

        result.push({
            id: object.instanceId,

            bodyId: object.body,

            definitionId: object.definitionId,

            mapId: object.mapId,

            gid: object.gid,

            x,

            y,

            rotationCos: Math.cos(angle),

            rotationSin: Math.sin(angle),

            width: object.width,

            height: object.height,

            collisionWidth: object.collisionWidth,

            collisionHeight: object.collisionHeight
        });
    }

    return result;
}

/**
 * Recover a display angle from the
 * interpolated orientation vector.
 */
export function getEnvironmentRenderAngle(
    object: Pick<
        EnvironmentRenderObject,
        "rotationCos" | "rotationSin"
    >
): number {
    return Math.atan2(
        object.rotationSin,
        object.rotationCos
    );
}
