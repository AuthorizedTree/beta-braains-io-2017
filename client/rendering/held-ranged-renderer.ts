import {
    calculateWeaponCenterDistance,
} from "../../src/weapons/weapon-attachment.ts";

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

    readonly muzzleFlash?: boolean;
}


export const RANGED_RENDER_CONFIG =
    Object.freeze({
        muzzleFlashLength: 32,

        muzzleFlashThickness: 16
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
            sourceLength *
            definition.spriteThicknessScale
    };
}

/**
 * Draw the recovered muzzle flash artwork.
 *
 * The canvas is already transformed into
 * the weapon's local aiming coordinates.
 */
export function drawRangedMuzzleFlash(
    ctx: CanvasRenderingContext2D,

    image: HTMLImageElement,

    weaponLength: number

): void {
    const length =
        RANGED_RENDER_CONFIG.muzzleFlashLength;

    const thickness =
        RANGED_RENDER_CONFIG.muzzleFlashThickness;

    const imageWidth = image.naturalWidth;
    const imageHeight = image.naturalHeight;

    if (
        imageWidth <= 0 ||
        imageHeight <= 0
    ) {
        return;
    }

    ctx.save();

    try {
        // Anchor the effect at the muzzle.
        ctx.translate(
            weaponLength / 2,
            0
        );

        // Rotate the upward-facing artwork
        // into the firing direction.
        ctx.rotate(Math.PI / 2);

        ctx.imageSmoothingEnabled = false;

        if (
            imageWidth === 20 &&
            imageHeight === 16
        ) {
            // Use the original calibrated crop.
            ctx.drawImage(
                image,

                6,
                0,
                8,
                16,

                -thickness / 2,
                -length,

                thickness,
                length
            );

        } else {
            // Support other saved image dimensions.
            ctx.drawImage(
                image,

                -thickness / 2,
                -length,

                thickness,
                length
            );
        }

    } finally {
        ctx.restore();
    }
}
/**
 * Draw a ranged weapon in the player's
 * current aiming direction.
 */
export function drawHeldRanged(

    ctx: CanvasRenderingContext2D,

    pose: HeldRangedPose,

    images: RangedSpriteImages,

    showDebug: boolean = false,

    gunfireImage?: HTMLImageElement | null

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
        calculateWeaponCenterDistance(
            pose.ownerRadius,

            size.length,
        );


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

        // Render actual gunfire only after
        // an accepted synchronized shot.
        if (
            definition.projectileType !== "potato" &&
            pose.muzzleFlash &&
            gunfireImage &&
            gunfireImage.naturalWidth > 0 &&
            gunfireImage.naturalHeight > 0
        ) {
            drawRangedMuzzleFlash(
                ctx,

                gunfireImage,

                size.length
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