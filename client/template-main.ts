
/**
 * Temporary Fortress multiplayer debug renderer.
 *
 * Displays synchronized player positions before
 * integration of the restored tilemap.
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

    // Temporary world background.
    ctx.fillStyle = "#294436";

    ctx.fillRect(
        0,
        0,
        WORLD_WIDTH,
        WORLD_HEIGHT
    );

    // World boundaries.
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 8;

    ctx.strokeRect(
        0,
        0,
        WORLD_WIDTH,
        WORLD_HEIGHT
    );

    // Original Fortress spawn markers.
    for (const point of FORTRESS_LAYOUT.playerSpawns) {
        ctx.beginPath();

        ctx.arc(
            point.x,
            point.y,
            8,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#64748b";
        ctx.fill();
    }

    // Future truck transportation area.
    const {
        truckStop,
        interactionRadius
    } = FORTRESS_LAYOUT.transportation;

    ctx.beginPath();

    ctx.arc(
        truckStop.x,
        truckStop.y,
        interactionRadius,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Synchronized multiplayer characters.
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

    const localBody = renderState.bodies.find(
        (body: { id: number }) =>
            body.id === mine
    );

    const position = localBody
        ? `(${Math.round(localBody.x * SCALE)}, ` +
          `${Math.round(localBody.y * SCALE)})`
        : "Spawning...";

    hud.textContent =
        `Fortress | ` +
        `Players: ${Object.keys(renderState.players).length} | ` +
        `Frame: ${game.frame} | ` +
        `Position: ${position} | ` +
        `Health: ${localPlayer?.health ?? 0} | ` +
        `Stamina: ${localPlayer?.stamina ?? 0}`;
});
