
import {
    loadMapManifest,
    loadMap
} from "../maps/map-loader";

import {
    createMapCanvas
} from "../maps/map-renderer";

import type {
    LoadedMap
} from "../maps/types";

export interface GameplayMap {
    map: LoadedMap;
    canvas: HTMLCanvasElement;
}

export async function loadGameplayMap(
    mapId: string
): Promise<GameplayMap> {
    const manifest = await loadMapManifest();

    const definition = manifest.find(
        entry => entry.id === mapId
    );

    if (!definition) {
        throw new Error(
            `Gameplay map not available: ${mapId}`
        );
    }

    const map = await loadMap(definition);

    const canvas = createMapCanvas(map);

    return {
        map,
        canvas
    };
}

export function drawGameplayMap(
    ctx: CanvasRenderingContext2D,
    gameplayMap: GameplayMap
): void {
    ctx.save();

    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(
        gameplayMap.canvas,
        0,
        0
    );

    ctx.restore();
}
