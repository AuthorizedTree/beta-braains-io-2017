
import type {
    EnvironmentalObjectDefinition
} from "./object-definition";

/**
 * Historical Tiled object placement.
 */
export interface HistoricalTileObject {
    id: number;

    name?: string;

    type?: string;

    class?: string;

    gid: number;

    x: number;

    y: number;

    width: number;

    height: number;

    rotation?: number;

    visible?: boolean;
}

/**
 * Converted environmental object placement.
 *
 * All coordinates and dimensions remain
 * in world pixels until physics initialization.
 */
export interface EnvironmentalObjectPlacement {
    instanceId: string;

    definitionId: string;

    mapId: string;

    historicalId: number;

    historicalName: string;

    gid: number;

    originX: number;

    originY: number;

    centerX: number;

    centerY: number;

    width: number;

    height: number;

    rotationDegrees: number;

    angle: number;

    collisionWidth: number;

    collisionHeight: number;
}

/**
 * Convert a bottom-left Tiled tile object
 * origin into its rotated center.
 */
export function bottomLeftToCenter(
    x: number,

    y: number,

    width: number,

    height: number,

    rotationDegrees: number
): {
    x: number;
    y: number;
} {
    const values = [
        x,
        y,
        width,
        height,
        rotationDegrees
    ];

    if (!values.every(Number.isFinite)) {
        throw new Error(
            "Non-finite object placement values"
        );
    }

    if (width <= 0 || height <= 0) {
        throw new Error(
            "Invalid object dimensions"
        );
    }

    const angle =
        rotationDegrees * Math.PI / 180;

    const cos = Math.cos(angle);

    const sin = Math.sin(angle);

    const offsetX = width / 2;

    const offsetY = -height / 2;

    return {
        x:
            x +
            offsetX * cos -
            offsetY * sin,

        y:
            y +
            offsetX * sin +
            offsetY * cos
    };
}

/**
 * Construct an independent historical
 * environmental object placement.
 */
export function createObjectPlacement(
    object: HistoricalTileObject,

    definition: EnvironmentalObjectDefinition
): EnvironmentalObjectPlacement {
    if (
        !Number.isInteger(object.id) ||
        object.id <= 0
    ) {
        throw new Error(
            "Invalid historical object ID"
        );
    }

    const historicalClass =
        (object.class ?? object.type ?? "")
            .trim()
            .toLowerCase();

    if (historicalClass !== "dynamic") {
        throw new Error(
            `Object ${object.id} is not explicitly dynamic`
        );
    }

    if (object.visible === false) {
        throw new Error(
            `Object ${object.id} is hidden`
        );
    }

    // The recovered Two Houses debris objects
    // do not use GID transformation flags.
    // Reject unexpected transformed GIDs for now.
    if (object.gid !== definition.gid) {
        throw new Error(
            `Unexpected GID for object ${object.id}`
        );
    }

    const rotationDegrees =
        object.rotation ?? 0;

    const center = bottomLeftToCenter(
        object.x,
        object.y,
        object.width,
        object.height,
        rotationDegrees
    );

    const collisionWidth =
        object.width *
        definition.collision.widthScale;

    const collisionHeight =
        object.height *
        definition.collision.heightScale;

    if (
        !Number.isFinite(collisionWidth) ||
        !Number.isFinite(collisionHeight) ||
        collisionWidth <= 0 ||
        collisionHeight <= 0
    ) {
        throw new Error(
            "Invalid object collision dimensions"
        );
    }

    return {
        instanceId:
            `${definition.mapId}:${object.id}`,

        definitionId: definition.id,

        mapId: definition.mapId,

        historicalId: object.id,

        historicalName:
            object.name ?? "",

        gid: object.gid,

        originX: object.x,

        originY: object.y,

        centerX: center.x,

        centerY: center.y,

        width: object.width,

        height: object.height,

        rotationDegrees,

        angle:
            rotationDegrees *
            Math.PI / 180,

        collisionWidth,

        collisionHeight
    };
}
