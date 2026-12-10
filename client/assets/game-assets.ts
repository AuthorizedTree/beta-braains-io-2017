
import {
    SPRITE_ASSETS,
    type SpriteAssetId
} from "./asset-registry";

import {
    loadImageAsset
} from "./asset-loader";

const loadedSprites = new Map<
    SpriteAssetId,
    HTMLImageElement
>();

export async function preloadGameAssets():
    Promise<void> {

    const ids = Object.keys(
        SPRITE_ASSETS
    ) as SpriteAssetId[];

    await Promise.all(
        ids.map(async id => {
            const image = await loadImageAsset(
                SPRITE_ASSETS[id]
            );

            loadedSprites.set(id, image);
        })
    );
}

export function getSprite(
    id: SpriteAssetId
): HTMLImageElement {
    const sprite = loadedSprites.get(id);

    if (!sprite) {
        throw new Error(
            `Sprite has not been preloaded: ${id}`
        );
    }

    return sprite;
}

export function hasSprite(
    id: SpriteAssetId
): boolean {
    return loadedSprites.has(id);
}
