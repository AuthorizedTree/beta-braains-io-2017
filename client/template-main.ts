import {
    calculateFacingAngle
} from "./rendering/player-appearance";

import {
    drawPlayer
} from "./rendering/player-renderer";

import type {
    PlayerState
} from "../src/players/player-state";

import {
    preloadGameAssets
} from "./assets/game-assets";

import {
    drawCollisionOverlay
} from "./rendering/collision-overlay";

/**
 * Beta Braains.io 2017
 *
 * Fortress multiplayer gameplay renderer
 * with a player-following camera.
 */

import {
    canvas2d,
    controls,
    mergeSelf,
    playInWorker
} from "@moddio/client/browser";

import {
    GAME_CONFIG
} from "../src/config/game-config";

import {
    FORTRESS_LAYOUT
} from "../src/world/fortress-layout";

import {
    loadGameplayMap,
    drawGameplayMap
} from "./game/gameplay-map";

import {
    calculateCamera
} from "./rendering/camera";

const canvas = document.getElementById(
    "c"
) as HTMLCanvasElement;

const hud = document.getElementById("hud")!;

const view = canvas2d(canvas);
const input = controls(canvas);

const SCALE = GAME_CONFIG.world.physicsScale;

const WORLD_WIDTH = FORTRESS_LAYOUT.world.width;
const WORLD_HEIGHT = FORTRESS_LAYOUT.world.height;

const PLAYER_RADIUS = GAME_CONFIG.player.radius;

const SHOW_COLLISIONS =
    new URLSearchParams(
        window.location.search
    ).get("collisions") === "1";

// Load Fortress before joining the room.
hud.textContent = "Loading Fortress...";

const gameplayMap = await loadGameplayMap(
    GAME_CONFIG.world.initialMapId
);

if (
    gameplayMap.map.pixelWidth !== WORLD_WIDTH ||
    gameplayMap.map.pixelHeight !== WORLD_HEIGHT
) {
    throw new Error(
        "Gameplay map dimensions do not match simulation"
    );
}

hud.textContent = "Loading game sprites...";

await preloadGameAssets();

hud.textContent = "Connecting to Fortress...";

const game = await playInWorker({
    input: () => {
        const [mx, my] = input.move();

        return {
            move: [
                mx * 127,
                my * 127
            ],

            buttons: {
                boost: false
            }
        };
    }
});

const player = game.player;

const playerFacingAngles = new Map<string, number>();

game.onFrame(({ state, self }) => {
    const ctx = view.begin("#161b22");

    const mine = state?.players[player]?.body;

    const renderState = mergeSelf(
        state,
        self,
        "bodies",
        mine
    );

    if (!renderState) {
        return;
    }

    if (
        renderState.mapId !==
        gameplayMap.map.definition.id
    ) {
        hud.textContent = "Unexpected gameplay map";
        return;
    }

    // Retrieve the predicted local player.
    const localBody = renderState.bodies.find(
        (body: { id: number }) =>
            body.id === mine
    );

    if (!localBody) {
        hud.textContent = "Spawning...";
        return;
    }

    if (view.width <= 0 || view.height <= 0) {
        return;
    }

    const playerPosition = {
        x: localBody.x * SCALE,
        y: localBody.y * SCALE
    };

    // Follow the local player.
    const camera = calculateCamera(
        playerPosition,

        {
            width: view.width,
            height: view.height
        },

        {
            width: WORLD_WIDTH,
            height: WORLD_HEIGHT
        },

        GAME_CONFIG.camera.defaultZoom
    );

    ctx.save();

    // Apply the camera transformation.
    ctx.translate(
        camera.offsetX,
        camera.offsetY
    );

    ctx.scale(
        camera.zoom,
        camera.zoom
    );

    ctx.translate(
        -camera.x,
        -camera.y
    );

    ctx.imageSmoothingEnabled = false;

    // Draw the cached Fortress map.
    drawGameplayMap(ctx, gameplayMap);

    if (SHOW_COLLISIONS) {
        drawCollisionOverlay(ctx);
    }

    
// Associate physics bodies with player states.
const playerEntries = Object.entries(
    renderState.players
) as [string, PlayerState][];

const playersByBody = new Map<
    number,
    {
        id: string;
        state: PlayerState;
    }
>();

for (const [id, state] of playerEntries) {
    playersByBody.set(state.body, {
        id,
        state
    });
}

// Remove disconnected players from the
// orientation cache.
const activePlayerIds = new Set(
    playerEntries.map(([id]) => id)
);

for (const id of playerFacingAngles.keys()) {
    if (!activePlayerIds.has(id)) {
        playerFacingAngles.delete(id);
    }
}

// Sort characters by their vertical positions.
const orderedBodies = [
    ...renderState.bodies
] as {
    id: number;
    x: number;
    y: number;
}[];

orderedBodies.sort(
    (a, b) => a.y - b.y || a.id - b.id
);

    // Render the human sprites.
    for (const body of orderedBodies) {
        const entry = playersByBody.get(body.id);

        if (!entry) {
            continue;
        }

        const {
            id,
            state: playerState
        } = entry;

        const previousAngle =
            playerFacingAngles.get(id) ?? 0;

        const angle = calculateFacingAngle(
            playerState.move,
            previousAngle
        );

        playerFacingAngles.set(id, angle);

        const isLocal = id === player;

        drawPlayer(ctx, {
            x: body.x * SCALE,
            y: body.y * SCALE,

            radius: PLAYER_RADIUS,

            angle,

            name: isLocal
                ? "You"
                : `Player ${id.slice(0, 8)}`,

            isLocal,

            alive: playerState.alive
        });
    }

    ctx.restore();

    const localPlayer =
        renderState.players[player];

    const position =
        `(${Math.round(playerPosition.x)}, ` +
        `${Math.round(playerPosition.y)})`;

    // Development HUD.
    hud.textContent =
        `Fortress | ` +
        `Players: ${Object.keys(renderState.players).length} | ` +
        `Frame: ${game.frame} | ` +
        `Position: ${position} | ` +
        `Zoom: ${camera.zoom.toFixed(1)}x | ` +
        `Health: ${localPlayer?.health ?? 0} | ` +
        `Stamina: ${localPlayer?.stamina ?? 0}`;
});
