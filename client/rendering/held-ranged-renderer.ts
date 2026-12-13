import {
    RANGED_WEAPON_IDS,

    getRangedWeaponDefinition,

    type RangedWeaponId
} from "../../src/weapons/ranged-definitions.ts";

export type RangedSpriteImages =
    Map<RangedWeaponId, HTMLImageElement>;

export interface HeldRangedPose {
    readonly weaponId: RangedWeaponId;

    readonly ownerX: number;

    readonly ownerY: number;

    readonly ownerRadius: number;

    readonly angle: number;
}

export const RANGED_RENDER_CONFIG =
    Object.freeze({
        holdGap: 2
    });

/**
 * Load all available ranged weapon sprites.
 *
 * Missing images do not prevent the
 * game from starting.
 */
export async function preloadRangedSprites(
    loadImage: (
        path: string
    ) => Promise<HTMLImageElement>

): Promise<RangedSpriteImages> {
    const images: RangedSpriteImages =
        new Map();

    await Promise.all(
        RANGED_WEAPON_IDS.map(async id => {
            const definition =
                getRangedWeaponDefinition(id);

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
                        "Invalid ranged sprite dimensions"
                    );
                }

                images.set(id, image);

            } catch (error) {
                console.warn(
                    `Unable to load ranged sprite: ${definition.spritePath}`,
                    error
                );
            }
        })
    );

    return images;
}

/**
 * Preserve the sprite's natural aspect
 * ratio while respecting its visual length.
 */
export function calculateRangedSpriteSize(
    weaponId: RangedWeaponId,

    imageWidth: number,

    imageHeight: number

): {
    length: number;
    thickness: number;
} {
    if (
        !Number.isFinite(imageWidth) ||
        !Number.isFinite(imageHeight) ||
        imageWidth <= 0 ||
        imageHeight <= 0
    ) {
        throw new Error(
            "Invalid ranged sprite dimensions"
        );
    }

    const definition =
        getRangedWeaponDefinition(weaponId);

    const quarterTurn =
        definition.spriteRotationDegrees %
            180 === 90;

    const sourceLength = quarterTurn
        ? imageHeight
        : imageWidth;

    const sourceThickness = quarterTurn
        ? imageWidth
        : imageHeight;

    return {
        length:
            definition.visualLength,

        thickness:
            definition.visualLength *
            sourceThickness /
            sourceLength
    };
}

/**
 * Draw a ranged weapon in the player's
 * current aiming direction.
 */
export function drawHeldRanged(
    ctx: CanvasRenderingContext2D,

    pose: HeldRangedPose,

    images: RangedSpriteImages,

    showDebug: boolean = false

): void {
    const definition =
        getRangedWeaponDefinition(
            pose.weaponId
        );

    const image =
        images.get(pose.weaponId);

    const hasImage =
        image !== undefined &&
        image.naturalWidth > 0 &&
        image.naturalHeight > 0;

    const size = hasImage && image
        ? calculateRangedSpriteSize(
            pose.weaponId,
            image.naturalWidth,
            image.naturalHeight
        )
        : {
            length:
                definition.visualLength,

            thickness:
                definition.fallbackThickness
        };

    const distance =
        pose.ownerRadius +
        RANGED_RENDER_CONFIG.holdGap +
        size.length / 2;

    ctx.save();

    try {
        // Anchor the weapon to the player.
        ctx.translate(
            pose.ownerX,
            pose.ownerY
        );

        // Face the aiming direction.
        ctx.rotate(pose.angle);

        // Position the weapon in front.
        ctx.translate(distance, 0);

        ctx.imageSmoothingEnabled = false;

        if (hasImage && image) {
            ctx.save();

            try {
                const rotation =
                    definition.spriteRotationDegrees *
                    Math.PI / 180;

                ctx.rotate(rotation);

                const quarterTurn =
                    definition.spriteRotationDegrees %
                        180 === 90;

                const drawWidth = quarterTurn
                    ? size.thickness
                    : size.length;

                const drawHeight = quarterTurn
                    ? size.length
                    : size.thickness;

                ctx.drawImage(
                    image,

                    -drawWidth / 2,
                    -drawHeight / 2,

                    drawWidth,
                    drawHeight
                );

            } finally {
                ctx.restore();
            }

        } else {
            // Placeholder for missing artwork.
            ctx.fillStyle = "#64748b";

            ctx.fillRect(
                -size.length / 2,
                -size.thickness / 2,

                size.length,
                size.thickness
            );

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1;

            ctx.strokeRect(
                -size.length / 2,
                -size.thickness / 2,

                size.length,
                size.thickness
            );
        }

        if (showDebug) {
            // Visual bounds, not a collision fixture.
            ctx.strokeStyle = "#38bdf8";

            ctx.lineWidth = 1;

            ctx.setLineDash([4, 3]);

            ctx.strokeRect(
                -size.length / 2,
                -size.thickness / 2,

                size.length,
                size.thickness
            );

            // Mark the approximate muzzle position.
            ctx.setLineDash([]);

            ctx.fillStyle = "#facc15";

            ctx.beginPath();

            ctx.arc(
                size.length / 2,
                0,
                2,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

    } finally {
        ctx.restore();
    }
}