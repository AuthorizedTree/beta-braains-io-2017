import {
    createEnvironmentPhysicsDiagnostics
} from "../../src/environment/object-physics-diagnostics.ts";

import {
    createHiddenItemSlots,
    updateHiddenItemCoverage
} from "../../src/loot/hidden-item-slots.ts";

import {
    createEnvironmentRenderObjects
} from "../../src/environment/object-render-state.ts";

import {
    createTestPhysicsWorld
} from "./test-physics-world.mjs";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createObjectPlacement
} from "../../src/environment/object-placement.ts";

import {
    createEnvironmentState
} from "../../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../../src/physics/object-physics.ts";

import {
    decodeMovement
} from "../../src/players/player-state.ts";

export const LAB_CONFIG = {
    width: 900,
    height: 600,

    scale: 30,
    tickRate: 20,

    playerRadius: 20,
    playerDensity: 2,
    playerSpeed: 180,

    crateSize: 64,

    wallLeft: 640,
    wallWidth: 32,
    wallTop: 80,
    wallHeight: 440
};

/**
 * Create an independent physics laboratory.
 *
 * All laboratory placements are synthetic.
 * Historical map files remain unchanged.
 */
export function createPushingLab({
    playerPositions = [
        { x: 240, y: 300 }
    ],

    cratePositions = [
        { x: 360, y: 300 }
    ],

    includeWall = true
} = {}) {
    const {
        world,
        geometry,
        rawWorld
    } = createTestPhysicsWorld();

    const config = LAB_CONFIG;
    const scale = config.scale;

    const staticRectangles = [];

    let tick = 0;

    function createStaticRectangle(
        x,
        y,
        width,
        height
    ) {
        const body = world.createBody({
            type: "static",

            position: geometry.Vec2(
                (x + width / 2) / scale,
                (y + height / 2) / scale
            )
        });

        body.createFixture(
            geometry.Box(
                width / (2 * scale),
                height / (2 * scale)
            ),
            {
                friction: 0,
                restitution: 0
            }
        );

        staticRectangles.push({
            x,
            y,
            width,
            height
        });

        return body;
    }

    // Outer arena boundaries.
    createStaticRectangle(
        -16, -16,
        config.width + 32, 16
    );

    createStaticRectangle(
        -16, config.height,
        config.width + 32, 16
    );

    createStaticRectangle(
        -16, 0,
        16, config.height
    );

    createStaticRectangle(
        config.width, 0,
        16, config.height
    );

    if (includeWall) {
        createStaticRectangle(
            config.wallLeft,
            config.wallTop,
            config.wallWidth,
            config.wallHeight
        );
    }


    // Synthetic laboratory placements.
    const placements = cratePositions.map(
        (position, index) => {
            const gid = position.gid ?? 129;

            const definition = getObjectDefinition(
                "two-houses",
                gid
            );

            if (!definition) {
                throw new Error(
                    `Missing laboratory object definition: ${gid}`
                );
            }

            const size = config.crateSize;

            return createObjectPlacement(
                {
                    id: index + 1,

                    name: definition.name,

                    type: "dynamic",

                    gid,

                    x: position.x - size / 2,
                    y: position.y + size / 2,

                    width: size,
                    height: size,

                    rotation: 0,

                    visible: true
                },
                definition
            );
        }
    );

    const environment = createEnvironmentState(
        "two-houses",
        placements
    );

    createEnvironmentBodies(
        world,
        geometry,
        environment,
        scale
    );

    // Initialize laboratory hidden item locations.
    const hiddenItemSlots =
        createHiddenItemSlots(environment);

    const objects = Object.values(environment)
        .map(state => ({
            state,

            body: world.bodyOf(state.body)
        }));

    // Reproduce the current gameplay player fixture.
    const players = playerPositions.map(
        (position, index) => {
            const body = world.createBody({
                type: "dynamic",

                position: geometry.Vec2(
                    position.x / scale,
                    position.y / scale
                ),

                fixedRotation: true,
                linearDamping: 0,
                bullet: false
            });

            body.createFixture(
                geometry.Circle(
                    config.playerRadius / scale
                ),
                {
                    density: config.playerDensity,
                    friction: 0.2,
                    restitution: 0
                }
            );

            return {
                id: index + 1,
                body
            };
        }
    );

    /**
     * Advance one fixed simulation tick.
     *
     * Each player receives signed-byte movement
     * input, using our existing movement decoder.
     */
    function step(inputs = []) {
        players.forEach((player, index) => {
            const input = inputs[index] ?? [0, 0];

            const [moveX, moveY] = decodeMovement(
                input[0],
                input[1]
            );

            player.body.setLinearVelocity(
                geometry.Vec2(
                    moveX * config.playerSpeed / scale,
                    moveY * config.playerSpeed / scale
                )
            );
        });

        world.step(
            1 / config.tickRate,
            8,
            3
        );

        tick++;
    }

    /**
     * Return plain pixel-space data for
     * diagnostics and laboratory rendering.
     */
    function snapshot() {
        const currentObjects =
            createEnvironmentRenderObjects(
                environment,
                world,
                scale
            );

        updateHiddenItemCoverage(
            hiddenItemSlots,
            currentObjects
        );

        // NEW: Inspect current physical bodies.
        const physicsDiagnostics =
            createEnvironmentPhysicsDiagnostics(
                environment,

                currentObjects,

                world,

                scale
            );

        return {
            tick,

            // NEW: Detailed physics measurements.
            physicsDiagnostics,

            hiddenItemSlots:
                Object.values(hiddenItemSlots)
                    .map(slot => ({ ...slot })),

            width: config.width,
            height: config.height,

            walls: staticRectangles.map(
                rectangle => ({ ...rectangle })
            ),

            players: players.map(player => {
                const position =
                    player.body.getPosition();

                return {
                    id: player.id,

                    x: position.x * scale,
                    y: position.y * scale,

                    radius: config.playerRadius
                };
            }),

            objects: objects.map(
                ({ state, body }) => {
                    const position =
                        body.getPosition();

                    const velocity =
                        body.getLinearVelocity();

                    const fixture = body.getFixtureList();

                    const x = position.x * scale;
                    const y = position.y * scale;

                    return {
                        id: state.instanceId,

                        gid: state.gid,

                        density: fixture.getDensity(),

                        friction: fixture.getFriction(),

                        linearDamping: body.getLinearDamping(),

                        angularDamping: body.getAngularDamping(),

                        angularSpeed: body.getAngularVelocity(),

                        x,
                        y,

                        initialX: state.initialX,
                        initialY: state.initialY,

                        angle: body.getAngle(),

                        width: state.width,
                        height: state.height,

                        collisionWidth:
                            state.collisionWidth,

                        collisionHeight:
                            state.collisionHeight,

                        mass: body.getMass(),

                        speed: Math.hypot(
                            velocity.x,
                            velocity.y
                        ) * scale,

                        displacement: Math.hypot(
                            x - state.initialX,
                            y - state.initialY
                        )
                    };
                }
            )
        };
    }

    return {
        world,
        rawWorld,
        geometry,

        environment,
        players,
        objects,

        step,
        snapshot
    };
}
