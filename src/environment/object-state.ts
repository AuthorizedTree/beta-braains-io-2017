
import type {
    EnvironmentalObjectPlacement
} from "./object-placement";

/**
 * Authoritative runtime state of an
 * environmental object.
 */
export interface EnvironmentalObjectState {
    instanceId: string;

    definitionId: string;

    mapId: string;

    historicalId: number;

    gid: number;

    // Associated physics body identifier.
    // Null until a physics body is created.
    body: number | null;

    // Original placement information.
    initialX: number;

    initialY: number;

    initialAngle: number;

    // Original graphical dimensions.
    width: number;

    height: number;

    // Physical collision dimensions.
    collisionWidth: number;

    collisionHeight: number;
}

/**
 * All environmental objects belonging
 * to the current simulation.
 */
export type EnvironmentState = Record<
    string,
    EnvironmentalObjectState
>;

/**
 * Initialize an independent runtime object
 * from a converted historical placement.
 */
export function createEnvironmentalObjectState(
    placement: EnvironmentalObjectPlacement
): EnvironmentalObjectState {
    if (
        !Number.isSafeInteger(placement.historicalId) ||
        placement.historicalId <= 0
    ) {
        throw new Error(
            "Invalid historical object ID"
        );
    }

    if (
        !Number.isSafeInteger(placement.gid) ||
        placement.gid <= 0
    ) {
        throw new Error(
            "Invalid object GID"
        );
    }

    const expectedInstanceId =
        `${placement.mapId}:${placement.historicalId}`;

    if (
        !placement.mapId.trim() ||
        placement.instanceId !== expectedInstanceId
    ) {
        throw new Error(
            "Invalid environmental instance ID"
        );
    }

    if (!placement.definitionId.trim()) {
        throw new Error(
            "Missing environmental definition ID"
        );
    }

    const coordinates = [
        placement.centerX,
        placement.centerY,
        placement.angle
    ];

    if (!coordinates.every(Number.isFinite)) {
        throw new Error(
            "Invalid environmental placement coordinates"
        );
    }

    const dimensions = [
        placement.width,
        placement.height,
        placement.collisionWidth,
        placement.collisionHeight
    ];

    if (
        !dimensions.every(
            value =>
                Number.isFinite(value) &&
                value > 0
        )
    ) {
        throw new Error(
            "Invalid environmental object dimensions"
        );
    }

    return {
        instanceId: placement.instanceId,

        definitionId: placement.definitionId,

        mapId: placement.mapId,

        historicalId: placement.historicalId,

        gid: placement.gid,

        // Physics bodies are introduced
        // during Step 6.7.
        body: null,

        initialX: placement.centerX,

        initialY: placement.centerY,

        initialAngle: placement.angle,

        width: placement.width,

        height: placement.height,

        collisionWidth:
            placement.collisionWidth,

        collisionHeight:
            placement.collisionHeight
    };
}

/**
 * Initialize the environmental state
 * for a particular map.
 */
export function createEnvironmentState(
    mapId: string,

    placements:
        readonly EnvironmentalObjectPlacement[] = []
): EnvironmentState {
    if (!mapId.trim()) {
        throw new Error(
            "Missing environment map ID"
        );
    }

    const environment: EnvironmentState = {};

    // Copy before sorting to preserve
    // the original placement array.
    const orderedPlacements = [...placements]
        .sort(
            (a, b) =>
                a.historicalId -
                b.historicalId
        );

    for (const placement of orderedPlacements) {
        if (placement.mapId !== mapId) {
            throw new Error(
                `Object ${placement.instanceId} ` +
                `does not belong to map ${mapId}`
            );
        }

        const state =
            createEnvironmentalObjectState(
                placement
            );

        if (
            Object.hasOwn(
                environment,
                state.instanceId
            )
        ) {
            throw new Error(
                `Duplicate environmental object: ` +
                state.instanceId
            );
        }

        environment[state.instanceId] = state;
    }

    return environment;
}
