import {
    MELEE_SPRITE_LAYOUT
} from "../../src/weapons/melee-sprite-layout.ts";

import {
    MELEE_WEAPON_IDS,
    getMeleeWeaponDefinition,
    type MeleeWeaponId
} from "../../src/weapons/melee-definitions.ts";

import type {
    HeldMeleePose
} from "../../src/weapons/held-melee.ts";

export type MeleeSpriteImages =
    ReadonlyMap<MeleeWeaponId, HTMLImageElement>;

export async function preloadMeleeSprites(
    loadImage: (
        path: string
    ) => Promise<HTMLImageElement>

): Promise<MeleeSpriteImages> {
    const images =
        new Map<MeleeWeaponId, HTMLImageElement>();

    await Promise.all(
        MELEE_WEAPON_IDS.map(async id => {
            const definition =
                getMeleeWeaponDefinition(id);

            try {
                const image =
                    await loadImage(
                        definition.spritePath
                    );

                if (
                    image.naturalWidth <= 0 ||
                    image.naturalHeight <= 0
                ) {
                    throw new Error(
                        "Invalid melee sprite dimensions"
                    );
                }

                images.set(id, image);

            } catch (error) {
                console.warn(
                    `Unable to load melee sprite: ${id}`,
                    error
                );
            }
        })
    );

    return images;
}

/**
 * Draw a held melee weapon using the same
 * geometry as authoritative interaction.
 */
export function drawHeldMelee(
    ctx: CanvasRenderingContext2D,

    pose: HeldMeleePose,

    images: MeleeSpriteImages,

    showDebug: boolean = false

): void {
    ctx.save();

    try {
        // Shared authoritative physical transform.
        ctx.translate(
            pose.x,
            pose.y
        );

        ctx.rotate(pose.angle);

        ctx.imageSmoothingEnabled = false;

        const image =
            images.get(pose.weaponId);

        const layout =
            MELEE_SPRITE_LAYOUT[pose.weaponId];

        const validImage =
            image &&
            image.naturalWidth === layout.imageWidth &&
            image.naturalHeight === layout.imageHeight;

        if (validImage && image) {
            ctx.save();

            try {

                const rotation =
                    layout.rotationDegrees *
                    Math.PI / 180;

                ctx.rotate(rotation);

                const quarterTurn =
                    Math.abs(layout.rotationDegrees)
                        % 180 === 90;

                const drawWidth = quarterTurn
                    ? pose.height
                    : pose.width;

                const drawHeight = quarterTurn
                    ? pose.width
                    : pose.height;

                // Draw only the visible portion
                // of the recovered weapon sprite.
                ctx.drawImage(
                    image,

                    layout.sourceX,
                    layout.sourceY,

                    layout.sourceWidth,
                    layout.sourceHeight,

                    -drawWidth / 2,
                    -drawHeight / 2,

                    drawWidth,
                    drawHeight
                );

            } finally {
                ctx.restore();
            }

        } else {
            // Development fallback retains the
            // authoritative collision geometry.
            ctx.fillStyle = "#aeb8bf";

            ctx.fillRect(
                -pose.width / 2,
                -pose.height / 2,

                pose.width,
                pose.height
            );
        }

        // Preserve the actual physical collision outline.
        if (showDebug) {
            ctx.strokeStyle = "#facc15";

            ctx.lineWidth = 1;

            ctx.setLineDash([4, 3]);

            ctx.strokeRect(
                -pose.width / 2,
                -pose.height / 2,

                pose.width,
                pose.height
            );
        }

    } finally {
        ctx.restore();
    }
}

