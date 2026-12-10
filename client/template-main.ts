
/**
 * Beta Braains.io 2017
 *
 * Fortress multiplayer gameplay renderer.
 *
 * Renders the recovered historical map and
 * synchronized multiplayer player entities.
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

const canvas = document.getElementById(
    "c"
) as HTMLCanvasElement;

const hud = document.getElementById("hud")!;

const view = canvas2d(canvas);
const input = controls(canvas);

// Shared simulation configuration.
const SCALE = GAME_CONFIG.world.physicsScale;

const WORLD_WIDTH = FORTRESS_LAYOUT.world.width;
const WORLD_HEIGHT = FORTRESS_LAYOUT.world.height;

const PLAYER_RADIUS = GAME_CONFIG.player.radius;

// Load the restored historical map.
hud.textContent = "Loading Fortress...";

const gameplayMap = await loadGameplayMap(
    GAME_CONFIG.world.initialMapId
);

// Ensure the visual and physical worlds agree.
if (
    gameplayMap.map.pixelWidth !== WORLD_WIDTH ||
    gameplayMap.map.pixelHeight !== WORLD_HEIGHT
) {
    throw new Error(
        "Gameplay map dimensions do not match simulation"
    );
}

hud.textContent = "Connecting to Fortress...";

// Connect to the multiplayer simulation.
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

// Render synchronized gameplay frames.
game.onFrame(({ state, self }) => {
    const ctx = view.begin("#161b22");

    // Identify the local player's physics body.
    const mine = state?.players[player]?.body;

    // Merge predicted local movement with
    // confirmed multiplayer state.
    const renderState = mergeSelf(
        state,
        self,
        "bodies",
        mine
    );

    if (!renderState) {
        return;
    }

    // The current client only supports Fortress.
    if (
        renderState.mapId !==
        gameplayMap.map.definition.id
    ) {
        hud.textContent = "Unexpected gameplay map";
        return;
    }

    // Temporarily fit the entire map on screen.
    const padding = 30;

    const scale = Math.min(
        Math.max(1, view.width - padding * 2) /
            WORLD_WIDTH,

        Math.max(1, view.height - padding * 2) /
            WORLD_HEIGHT
    );

    const offsetX =
        (view.width - WORLD_WIDTH * scale) / 2;

    const offsetY =
        (view.height - WORLD_HEIGHT * scale) / 2;

    ctx.save();

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.imageSmoothingEnabled = false;

    // Render the cached Fortress map.
    drawGameplayMap(ctx, gameplayMap);

    // Render synchronized multiplayer characters.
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

        // Blue: local player.
        // Green: other multiplayer characters.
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

    // Retrieve local player state.
    const localPlayer =
        renderState.players[player];

    const localBody = renderState.bodies.find(
        (body: { id: number }) =>
            body.id === mine
    );

    const position = localBody
        ? `(${Math.round(localBody.x * SCALE)}, ` +
          `${Math.round(localBody.y * SCALE)})`
        : "Spawning...";

    // Temporary development HUD.
    hud.textContent =
        `Fortress | ` +
        `Players: ${Object.keys(renderState.players).length} | ` +
        `Frame: ${game.frame} | ` +
        `Position: ${position} | ` +
        `Health: ${localPlayer?.health ?? 0} | ` +
        `Stamina: ${localPlayer?.stamina ?? 0}`;
});
