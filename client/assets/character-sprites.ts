
import {
    PLAYER_CHARACTER_TYPES,
    isPlayerCharacterType,
    type PlayerCharacterType
} from "../../src/players/character-type.ts";

/**
 * Runtime character sprite paths.
 */
export const CHARACTER_SPRITE_PATHS:
    Readonly<Record<PlayerCharacterType, string>> =
    Object.freeze({
        human:
            "assets/sprites/characters/human.png",

        "red-zombie":
            "assets/sprites/characters/red-zombie.png",

        "green-zombie":
            "assets/sprites/characters/green-zombie.png",

        "purple-zombie":
            "assets/sprites/characters/purple-zombie.png"
    });

/**
 * Fallback colors when an image is unavailable.
 */
export const CHARACTER_FALLBACK_COLORS:
    Readonly<Record<PlayerCharacterType, string>> =
    Object.freeze({
        human: "#c5a47e",

        "red-zombie": "#b84e4b",

        "green-zombie": "#83a34d",

        "purple-zombie": "#9565b9"
    });

export type CharacterSpriteImages =
    ReadonlyMap<
        PlayerCharacterType,
        HTMLImageElement
    >;

type CharacterImageLoader =
    (path: string) => Promise<HTMLImageElement>;

/**
 * Resolve an image path from a character type.
 */
export function getCharacterSpritePath(
    characterType: unknown
): string {
    if (!isPlayerCharacterType(characterType)) {
        throw new Error(
            "Invalid player character type"
        );
    }

    return CHARACTER_SPRITE_PATHS[characterType];
}

/**
 * Load all supported character sprites before
 * the multiplayer rendering loop begins.
 */
export async function preloadCharacterSprites(
    loadImage: CharacterImageLoader
): Promise<CharacterSpriteImages> {
    const images = new Map<
        PlayerCharacterType,
        HTMLImageElement
    >();

    await Promise.all(
        PLAYER_CHARACTER_TYPES.map(
            async characterType => {
                const path =
                    getCharacterSpritePath(
                        characterType
                    );

                try {
                    const image =
                        await loadImage(path);

                    if (
                        !Number.isFinite(image.naturalWidth) ||
                        !Number.isFinite(image.naturalHeight) ||
                        image.naturalWidth <= 0 ||
                        image.naturalHeight <= 0
                    ) {
                        throw new Error(
                            "Invalid character image dimensions"
                        );
                    }

                    images.set(
                        characterType,
                        image
                    );

                } catch (error) {
                    console.warn(
                        `Unable to load character sprite: ${path}`,
                        error
                    );
                }
            }
        )
    );

    return images;
}

/**
 * Retrieve a preloaded character sprite.
 */
export function getCharacterSprite(
    characterType: PlayerCharacterType,
    images: CharacterSpriteImages
): HTMLImageElement | undefined {
    return images.get(characterType);
}
