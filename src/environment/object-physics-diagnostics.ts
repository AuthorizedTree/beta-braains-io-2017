
import {
    getObjectDefinition
} from "./object-registry.ts";

import {
    getEnvironmentRenderAngle
} from "./object-render-state.ts";

import type {
    EnvironmentRenderObject,
    createEnvironmentRenderObjects
} from "./object-render-state.ts";

import type {
    EnvironmentState
} from "./object-state.ts";

/**
 * Reuse the existing environmental
 * transform world interface.
 */
type DiagnosticWorld = Parameters<
    typeof createEnvironmentRenderObjects
>[1];

/**
 * Read-only physical body inspection methods.
 *
 * Optional methods allow compatibility with
 * the SDK and standalone Planck.js worlds.
 */
interface DiagnosticBody {
    getLinearVelocity?(): {
        x: number;
        y: number;
    };

    getAngularVelocity?(): number;

    getMass?(): number;

    isAwake?(): boolean;
}

/**
 * Serializable environmental diagnostic record.
 */
export interface EnvironmentPhysicsDiagnostic {
    id: string;
    bodyId: number;
    definitionId: string;
    mapId: string;
    gid: number;

    x: number;
    y: number;

    initialX: number;
    initialY: number;
    initialAngle: number;

    width: number;
    height: number;

    collisionWidth: number;
    collisionHeight: number;

    angleDegrees: number;
    displacement: number;

    velocityX: number | null;
    velocityY: number | null;
    speed: number | null;

    angularVelocity: number | null;
    mass: number | null;
    awake: boolean | null;

    density: number;
    friction: number;
    restitution: number;

    linearDamping: number;
    angularDamping: number;
    fixedRotation: boolean;

    lootEligible: boolean;
}

/**
 * Preserve valid measurements.
 *
 * Unsupported measurements are represented
 * as null rather than misleading zeroes.
 */
function finiteOrNull(
    value: number | undefined
): number | null {
    return typeof value === "number" &&
        Number.isFinite(value)
        ? value
        : null;
}

/**
 * Read environmental physics diagnostics
 * without modifying the simulation.
 */
export function createEnvironmentPhysicsDiagnostics(
    environment: EnvironmentState,

    objects: readonly EnvironmentRenderObject[],

    world: DiagnosticWorld,

    scale: number,

    resolveDefinition: typeof getObjectDefinition =
        getObjectDefinition
): EnvironmentPhysicsDiagnostic[] {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid diagnostic physics scale"
        );
    }

    return objects.map(object => {
        const state = environment[object.id];

        if (
            !state ||
            state.body !== object.bodyId ||
            state.definitionId !== object.definitionId ||
            state.mapId !== object.mapId
        ) {
            throw new Error(
                `Invalid diagnostic object: ${object.id}`
            );
        }

        const definition = resolveDefinition(
            object.mapId,
            object.gid
        );

        if (
            !definition ||
            definition.id !== object.definitionId
        ) {
            throw new Error(
                `Missing diagnostic definition: ${object.id}`
            );
        }

        const rawBody = world.bodyOf(
            object.bodyId
        );

        if (!rawBody) {
            throw new Error(
                `Missing diagnostic body: ${object.bodyId}`
            );
        }

        const body = rawBody as
            typeof rawBody & DiagnosticBody;

        const velocity =
            body.getLinearVelocity?.();

        const velocityX = finiteOrNull(
            velocity
                ? velocity.x * scale
                : undefined
        );

        const velocityY = finiteOrNull(
            velocity
                ? velocity.y * scale
                : undefined
        );

        const speed =
            velocityX !== null &&
            velocityY !== null
                ? finiteOrNull(
                    Math.hypot(
                        velocityX,
                        velocityY
                    )
                )
                : null;

        const awake = body.isAwake?.();

        return {
            id: object.id,

            bodyId: object.bodyId,

            definitionId: object.definitionId,

            mapId: object.mapId,

            gid: object.gid,

            x: object.x,
            y: object.y,

            initialX: state.initialX,
            initialY: state.initialY,
            initialAngle: state.initialAngle,

            width: object.width,
            height: object.height,

            collisionWidth:
                object.collisionWidth,

            collisionHeight:
                object.collisionHeight,

            angleDegrees:
                getEnvironmentRenderAngle(object) *
                180 / Math.PI,

            displacement: Math.hypot(
                object.x - state.initialX,

                object.y - state.initialY
            ),

            velocityX,

            velocityY,

            speed,

            // Convert radians/sec into degrees/sec.
            angularVelocity: finiteOrNull(
                body.getAngularVelocity
                    ? body.getAngularVelocity() *
                        180 / Math.PI
                    : undefined
            ),

            mass: finiteOrNull(
                body.getMass?.()
            ),

            awake:
                typeof awake === "boolean"
                    ? awake
                    : null,

            // Configured material properties.
            density: definition.physics.density,

            friction: definition.physics.friction,

            restitution:
                definition.physics.restitution,

            linearDamping:
                definition.physics.linearDamping,

            angularDamping:
                definition.physics.angularDamping,

            fixedRotation:
                definition.physics.fixedRotation,

            lootEligible:
                definition.lootEligible
        };
    });
}
