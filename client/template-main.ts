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

    // Draw all synchronized players.
    for (const body of renderState.bodies) {
        const x = body.x * SCALE;
        const y = body.y * SCALE;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            PLAYER_RADIUS,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            body.id === mine
                ? "#38bdf8"
                : "#86efac";

        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;

        ctx.stroke();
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
