
/**
 * Central registry of browser-accessible game assets.
 *
 * All paths are relative to the game document.
 */

export const SPRITE_ASSETS = {
    human: "assets/sprites/players/human.png"
} as const;

export type SpriteAssetId =
    keyof typeof SPRITE_ASSETS;

export function getSpritePath(
    id: SpriteAssetId
): string {
    return SPRITE_ASSETS[id];
}
