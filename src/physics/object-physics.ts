import {
    COLLISION_BITS
} from "./collision-filters.ts";

import type {
    planck,
    pl
} from "@moddio/sim/planck";

import type {
    EnvironmentState
} from "../environment/object-state";

import {
    getObjectDefinition
} from "../environment/object-registry.ts";

/**
 * Physics world provided by the Modd.io
 * Planck.js adapter.
 */
type PlanckWorld =
    ReturnType<
        ReturnType<typeof planck>["create"]
    >;

type EnvironmentPhysicsWorld = PlanckWorld;

type PhysicsGeometry = Pick<
    typeof pl,
    "Vec2" | "Box"
>;

/**
 * Create dynamic physics bodies for an
 * initialized environmental collection.
 *
 * All placements are validated before
 * modifying the physics world.
 */
export function createEnvironmentBodies(
    world: EnvironmentPhysicsWorld,

    geometry: PhysicsGeometry,

    environment: EnvironmentState,

    scale: number,

    resolveDefinition: typeof getObjectDefinition =
        getObjectDefinition
): number {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid environment physics scale"
        );
    }

    // Deterministic body creation order.
    const objects = Object.values(environment)
        .sort(
            (a, b) =>
                a.historicalId -
                b.historicalId
        );

    // Validate all objects before creating bodies.
    const prepared = objects.map(object => {
        if (object.body !== null) {
            throw new Error(
                `Physics body already exists: ` +
                object.instanceId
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
                `Missing object definition: ` +
                object.definitionId
            );
        }

        if (
            definition.collision.shape !==
            "rectangle"
        ) {
            throw new Error(
                "Unsupported collision shape"
            );
        }

        if (
            ![
                object.initialX,
                object.initialY,
                object.initialAngle
            ].every(Number.isFinite)
        ) {
            throw new Error(
                "Invalid object physics position"
            );
        }

        const halfWidth =
            object.collisionWidth /
            (2 * scale);

        const halfHeight =
            object.collisionHeight /
            (2 * scale);

        if (
            !Number.isFinite(halfWidth) ||
            !Number.isFinite(halfHeight) ||
            halfWidth <= 0 ||
            halfHeight <= 0
        ) {
            throw new Error(
                "Invalid object physics dimensions"
            );
        }

        const physics = definition.physics;

        const nonNegativeValues = [
            physics.friction,
            physics.restitution,
            physics.linearDamping,
            physics.angularDamping
        ];

        if (
            !Number.isFinite(physics.density) ||
            physics.density <= 0 ||
            physics.restitution > 1 ||
            !nonNegativeValues.every(
                value =>
                    Number.isFinite(value) &&
                    value >= 0
            )
        ) {
            throw new Error(
                "Invalid object physics configuration"
            );
        }

        return {
            object,
            physics,
            halfWidth,
            halfHeight
        };
    });

    type CreatedBody =
        ReturnType<PlanckWorld["createBody"]>;

    const createdBodies: CreatedBody[] = [];

    const assignments: {
        object: EnvironmentState[string];
        id: number;
    }[] = [];

    const assignedIds = new Set<number>();

    try {
        for (const entry of prepared) {
            const {
                object,
                physics,
                halfWidth,
                halfHeight
            } = entry;

            // Convert world pixels to physics metres.
            const body = world.createBody({
                type: "dynamic",

                position: geometry.Vec2(
                    object.initialX / scale,
                    object.initialY / scale
                ),

                angle: object.initialAngle,

                linearDamping:
                    physics.linearDamping,

                angularDamping:
                    physics.angularDamping,

                fixedRotation:
                    physics.fixedRotation,

                bullet: false
            });

            createdBodies.push(body);

            // Create the rectangular collision fixture.
            body.createFixture(
                geometry.Box(
                    halfWidth,
                    halfHeight
                ),
                {
                    density: physics.density,

                    friction: physics.friction,

                    restitution: physics.restitution,

                    isSensor: false,

                    filterCategoryBits:
                        COLLISION_BITS.ENVIRONMENT_OBJECT,

                    filterMaskBits:
                        COLLISION_BITS.WALL |
                        COLLISION_BITS.PLAYER |
                        COLLISION_BITS.ENVIRONMENT_OBJECT |
                        COLLISION_BITS.MELEE_WEAPON
                }
            );

            // Obtain the stable physics body ID.
            const bodyId = world.idOf(body);

            if (
                !Number.isSafeInteger(bodyId) ||
                bodyId < 0 ||
                assignedIds.has(bodyId)
            ) {
                throw new Error(
                    "Invalid or duplicate physics body ID"
                );
            }

            assignedIds.add(bodyId);

            assignments.push({
                object,
                id: bodyId
            });
        }
    } catch (error) {
        // Remove partially created bodies if
        // initialization fails.
        for (
            let i = createdBodies.length - 1;
            i >= 0;
            i--
        ) {
            world.destroyBody(createdBodies[i]);
        }

        throw error;
    }

    // Commit references only after every
    // physics body has been created successfully.
    for (const assignment of assignments) {
        assignment.object.body = assignment.id;
    }

    return assignments.length;
}
