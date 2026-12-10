import {
    FORTRESS_COLLISIONS
} from "./src/world/generated/fortress-collisions";

/**
 * Beta Braains.io 2017
 *
 * Deterministic multiplayer simulation.
 * Players initially spawn in the Fortress lobby.
 *
 * Physics: Planck.js
 * Scale: 30 world pixels per physics metre.
 */

import { defineSim } from "@moddio/sim";
import { planck, pl } from "@moddio/sim/planck";

import {
    GAME_CONFIG
} from "./src/config/game-config";

import {
    createGameState,
    type GameState
} from "./src/game/game-state";

import {
    FORTRESS_LAYOUT
} from "./src/world/fortress-layout";

import {
    createPlayerState,
    decodeMovement
} from "./src/players/player-state";

import {
    buildFortressSpawnSlots,
    findFreeSpawnSlot
} from "./src/players/spawn-slots";

const SCALE = GAME_CONFIG.world.physicsScale;

const TICK_RATE =
    GAME_CONFIG.simulation.tickRate;

const MAX_PLAYERS =
    GAME_CONFIG.simulation.maxPlayers;

const WORLD_WIDTH =
    FORTRESS_LAYOUT.world.width / SCALE;

const WORLD_HEIGHT =
    FORTRESS_LAYOUT.world.height / SCALE;

const PLAYER_RADIUS =
    GAME_CONFIG.player.radius / SCALE;

const PLAYER_SPEED =
    GAME_CONFIG.player.movementSpeed / SCALE;

const SPAWN_SLOTS = buildFortressSpawnSlots(
    FORTRESS_LAYOUT.playerSpawns,
    FORTRESS_LAYOUT.world.tileSize
);

export default defineSim({
    name: GAME_CONFIG.identity.name,

    version: "3",

    tickRate: TICK_RATE,

    maxPlayers: MAX_PLAYERS,

    // Preserve the template's existing input format.
    input: {
        move: ["i8", "i8"],

        aim: "u16",

        mousePress: ["u8", "u8"],

        buttons: {
            flags: [
                "boost",
                "fire",
                "secondary"
            ]
        }
    },


    physics: planck({
        gravity: {
            x: 0,
            y: 0
        },

        canonicalEvery: 100
    }),

    /**
     * Initialize the Fortress world.
     */
    init(ctx): GameState {
        const world = ctx.physics;

        // Static outer world boundaries.
        const boundaries = world.createBody({
            type: "static"
        });

        const corners = [
            pl.Vec2(0, 0),

            pl.Vec2(
                WORLD_WIDTH,
                0
            ),

            pl.Vec2(
                WORLD_WIDTH,
                WORLD_HEIGHT
            ),

            pl.Vec2(
                0,
                WORLD_HEIGHT
            )
        ];

        for (let index = 0; index < 4; index++) {
            boundaries.createFixture(
                pl.Edge(
                    corners[index],
                    corners[(index + 1) % 4]
                ),

                {
                    friction: 0.2,
                    restitution: 0
                }
            );
        }

        // Static Fortress environmental collision body.
        const environment = world.createBody({
            type: "static"
        });

        for (const rectangle of FORTRESS_COLLISIONS) {
            // Convert world pixels into physics metres.
            const halfWidth =
                rectangle.width / (2 * SCALE);

            const halfHeight =
                rectangle.height / (2 * SCALE);

            const centerX =
                (rectangle.x + rectangle.width / 2) /
                SCALE;

            const centerY =
                (rectangle.y + rectangle.height / 2) /
                SCALE;

            environment.createFixture(
                pl.Box(
                    halfWidth,
                    halfHeight,
                    pl.Vec2(centerX, centerY),
                    0
                ),
                {
                    friction: 0,
                    restitution: 0
                }
            );
        }

        return createGameState(
            GAME_CONFIG.world.initialMapId
        );
    },

    /**
     * Create a player when they join the room.
     */
    join(state, id, ctx) {
        if (state.players[id]) {
            return;
        }

        const world = ctx.physics;

        const spawnSlot = findFreeSpawnSlot(
            Object.values(state.players),
            Math.min(
                MAX_PLAYERS,
                SPAWN_SLOTS.length
            )
        );

        if (spawnSlot === -1) {
            throw new Error(
                "No available Fortress spawn slots"
            );
        }

        const spawn = SPAWN_SLOTS[spawnSlot];

        const body = world.createBody({
            type: "dynamic",

            position: pl.Vec2(
                spawn.x / SCALE,
                spawn.y / SCALE
            ),

            fixedRotation: true,

            linearDamping: 0,

            bullet: false
        });

        body.createFixture(
            pl.Circle(PLAYER_RADIUS),

            {
                density: 2,
                friction: 0.2,
                restitution: 0
            }
        );

        state.players[id] = createPlayerState(
            world.idOf(body),
            spawnSlot,
            GAME_CONFIG.player.startingHealth,
            GAME_CONFIG.player.startingStamina
        );
    },

    /**
     * Clean up disconnected players.
     */
    leave(state, id, ctx) {
        const player = state.players[id];

        if (!player) {
            return;
        }

        const world = ctx.physics;

        const body = world.bodyOf(player.body);

        if (body) {
            world.destroyBody(body);
        }

        delete state.players[id];
    },

    /**
     * Process synchronized player input.
     */  
    onInput(state, id, input) {
        const player = state.players[id];

        if (!player || !player.alive) {
            return;
        }

        // Independent keyboard movement.
        player.move = decodeMovement(
            input.move[0],
            input.move[1]
        );

        // Independent mouse aiming.
        player.aim = input.aim;

        // Latest held mouse button states.
        player.fireHeld = input.buttons.fire;

        player.secondaryHeld =
            input.buttons.secondary;

        // Latest mouse press sequences.
        player.firePress = input.mousePress[0];

        player.secondaryPress = input.mousePress[1];
    },

    /**
     * Advance the deterministic simulation.
     */
    step(state, ctx) {
        const world = ctx.physics;

        const playerIds = Object.keys(
            state.players
        ).sort();

        for (const id of playerIds) {
            const player = state.players[id];

            const body = world.bodyOf(
                player.body
            );

            if (!body) {
                continue;
            }

            if (!player.alive) {
                body.setLinearVelocity(
                    pl.Vec2(0, 0)
                );

                continue;
            }

            body.setLinearVelocity(
                pl.Vec2(
                    player.move[0] * PLAYER_SPEED,
                    player.move[1] * PLAYER_SPEED
                )
            );
        }

        world.step(
            1 / TICK_RATE,
            8,
            3
        );

        state.tick++;
    },

    /**
     * Local player prediction fingerprint.
     */
    fingerprint(state, id, { physics }) {
        const player = state.players[id];

        const body =
            player &&
            physics.bodyOf(player.body);

        if (!body) {
            return "none";
        }

        const position = body.getPosition();
        const velocity = body.getLinearVelocity();

        return [
            Math.round(position.x * 100),
            Math.round(position.y * 100),
            Math.round(velocity.x * 100),
            Math.round(velocity.y * 100),

            player.aim,

            Number(player.fireHeld),
            Number(player.secondaryHeld),

            player.firePress,
            player.secondaryPress
        ].join(",");
    },

    /**
     * Serializable data for the browser renderer.
     *
     * Physics positions remain in metres.
     */
    render(state, { physics: world }) {
        const bodies: {
            id: number;
            x: number;
            y: number;
            a: number;
        }[] = [];

        const playerIds = Object.keys(
            state.players
        ).sort();

        for (const id of playerIds) {
            const player = state.players[id];

            const body = world.bodyOf(
                player.body
            );

            if (!body) {
                continue;
            }

            const position = body.getPosition();

            bodies.push({
                id: player.body,

                x: position.x,
                y: position.y,

                a: body.getAngle()
            });
        }

        return {
            mapId: state.mapId,
            tick: state.tick,
            players: state.players,
            bodies
        };
    }
});
