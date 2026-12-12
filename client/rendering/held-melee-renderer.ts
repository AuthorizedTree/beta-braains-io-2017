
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
        // Use only the synchronized physical pose.
        ctx.translate(
            pose.x,
            pose.y
        );

        ctx.rotate(pose.angle);

        ctx.imageSmoothingEnabled = false;

        const image =
            images.get(pose.weaponId);

        if (image) {
            if (
                image.naturalWidth >=
                image.naturalHeight
            ) {
                // Horizontal source image.
                ctx.drawImage(
                    image,

                    -pose.width / 2,
                    -pose.height / 2,

                    pose.width,
                    pose.height
                );

            } else {
                // Convert vertical source images
                // into horizontal held weapons.
                ctx.save();

                try {
                    ctx.rotate(Math.PI / 2);

                    ctx.drawImage(
                        image,

                        -pose.height / 2,
                        -pose.width / 2,

                        pose.height,
                        pose.width
                    );

                } finally {
                    ctx.restore();
                }
            }

        } else {
            // Development fallback.
            ctx.fillStyle = "#aeb8bf";

            ctx.fillRect(
                -pose.width / 2,
                -pose.height / 2,

                pose.width,
                pose.height
            );
        }

        // Draw the collision outline using
        // exactly the same position and rotation.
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
