
import {
    getObjectDefinition,
    TWO_HOUSES_OBJECT_DEFINITIONS
} from "../../src/environment/object-registry.ts";

import {
    getSyncTestDefinition
} from "../../src/environment/environment-sync-fixture.ts";

import {
    getEnvironmentRenderAngle
} from "../../src/environment/object-render-state.ts";

import type {
    EnvironmentRenderObject
} from "../../src/environment/object-render-state.ts";

import type {
    EnvironmentalObjectDefinition
} from "../../src/environment/object-definition.ts";

/**
 * Cached environmental tilesheet images.
 */
export type EnvironmentSpriteImages =
    ReadonlyMap<string, HTMLImageElement>;

/**
 * Resolve the graphical definition of a
 * synchronized environmental object.
 */
export function resolveEnvironmentDefinition(
    object: Pick<
        EnvironmentRenderObject,
        "mapId" | "gid" | "definitionId"
    >
): EnvironmentalObjectDefinition | undefined {
    const definition =
        getObjectDefinition(
            object.mapId,
            object.gid
        ) ??
        getSyncTestDefinition(
            object.mapId,
            object.gid
        );

    if (
        !definition ||
        definition.id !== object.definitionId
    ) {
        return undefined;
    }

    return definition;
}

/**
 * Return all unique environmental image paths.
 */
export function getEnvironmentImagePaths(): string[] {
    return [
        ...new Set(
            TWO_HOUSES_OBJECT_DEFINITIONS.map(
                definition =>
                    definition.sprite.imagePath
            )
        )
    ].sort();
}

/**
 * Preload each environmental tilesheet once.
 *
 * Failed assets are handled by the fallback renderer.
 */
export async function preloadEnvironmentSprites(
    loadImage: (
        path: string
    ) => Promise<HTMLImageElement>
): Promise<EnvironmentSpriteImages> {
    const images =
        new Map<string, HTMLImageElement>();

    await Promise.all(
        getEnvironmentImagePaths().map(
            async path => {
                try {
                    const image =
                        await loadImage(path);

                    images.set(path, image);
                } catch (error) {
                    console.warn(
                        `Unable to load environmental sprite: ${path}`,
                        error
                    );
                }
            }
        )
    );

    return images;
}

/**
 * Draw a visible placeholder when a
 * historical graphic is unavailable.
 */
function drawFallback(
    ctx: CanvasRenderingContext2D,

    object: EnvironmentRenderObject
): void {
    ctx.fillStyle = "#ae854d";

    ctx.fillRect(
        -object.width / 2,
        -object.height / 2,

        object.width,
        object.height
    );

    ctx.strokeStyle = "#765432";

    ctx.lineWidth = 2;

    ctx.strokeRect(
        -object.width / 2,
        -object.height / 2,

        object.width,
        object.height
    );
}

/**
 * Draw one synchronized environmental object.
 *
 * Returns true if a historical sprite was drawn.
 * Returns false if fallback graphics were required.
 */
export function drawEnvironmentObject(
    ctx: CanvasRenderingContext2D,

    object: EnvironmentRenderObject,

    images: EnvironmentSpriteImages
): boolean {
    const definition =
        resolveEnvironmentDefinition(object);

    const angle =
        getEnvironmentRenderAngle(object);

    ctx.save();

    try {
        // Position the drawing origin at the
        // synchronized physics body center.
        ctx.translate(
            object.x,
            object.y
        );

        // Apply the synchronized rotation.
        ctx.rotate(angle);

        ctx.imageSmoothingEnabled = false;

        if (definition) {
            const sprite = definition.sprite;

            const image =
                images.get(sprite.imagePath);

            // Validate the source rectangle against
            // the loaded image dimensions.
            if (
                image &&
                sprite.sourceX >= 0 &&
                sprite.sourceY >= 0 &&
                sprite.sourceWidth > 0 &&
                sprite.sourceHeight > 0 &&
                sprite.sourceX + sprite.sourceWidth
                    <= image.naturalWidth &&
                sprite.sourceY + sprite.sourceHeight
                    <= image.naturalHeight
            ) {
                ctx.drawImage(
                    image,

                    // Source tilesheet rectangle.
                    sprite.sourceX,
                    sprite.sourceY,
                    sprite.sourceWidth,
                    sprite.sourceHeight,

                    // Destination rectangle centered
                    // on the physics body.
                    -object.width / 2,
                    -object.height / 2,
                    object.width,
                    object.height
                );

                return true;
            }
        }

        drawFallback(ctx, object);

        return false;
    } finally {
        // Prevent object transforms from
        // affecting subsequent draw operations.
        ctx.restore();
    }
}

/**
 * Draw all synchronized environmental objects.
 *
 * Shared player/object depth sorting will be
 * implemented separately in Step 6.12.
 */
export function drawEnvironmentObjects(
    ctx: CanvasRenderingContext2D,

    objects: readonly EnvironmentRenderObject[],

    images: EnvironmentSpriteImages
): void {
    for (const object of objects) {
        drawEnvironmentObject(
            ctx,
            object,
            images
        );
    }
}
