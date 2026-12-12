
import type {
    PlayerCharacterType
} from "../../src/players/character-type.ts";

import {
    CHARACTER_FALLBACK_COLORS,
    getCharacterSprite,
    type CharacterSpriteImages
} from "../assets/character-sprites.ts";

export interface CharacterRenderData {
    readonly x: number;
    readonly y: number;

    readonly radius: number;

    readonly angle: number;

    readonly name: string;

    readonly isLocal: boolean;

    readonly alive: boolean;

    readonly characterType: PlayerCharacterType;
}

/**
 * Initial visual width relative to the
 * player's physical collision radius.
 */
const SPRITE_WIDTH_MULTIPLIER = 2.2;

/**
 * Recovered sprites initially face upward.
 * An additional quarter-turn aligns them
 * with the existing right-facing zero angle.
 */
export const CHARACTER_SPRITE_ANGLE_OFFSET =
    Math.PI / 2;

/**
 * Preserve the original image aspect ratio.
 */
export function calculateCharacterSpriteSize(
    radius: number,
    imageWidth: number,
    imageHeight: number
): { width: number; height: number } {
    if (
        !Number.isFinite(radius) ||
        !Number.isFinite(imageWidth) ||
        !Number.isFinite(imageHeight) ||
        radius <= 0 ||
        imageWidth <= 0 ||
        imageHeight <= 0
    ) {
        throw new Error(
            "Invalid character sprite dimensions"
        );
    }

    const width =
        radius * SPRITE_WIDTH_MULTIPLIER;

    const height =
        width * imageHeight / imageWidth;

    return {
        width,
        height
    };
}

/**
 * Draw a visible character when its
 * original sprite is unavailable.
 */
function drawCharacterFallback(
    ctx: CanvasRenderingContext2D,
    player: CharacterRenderData
): void {
    ctx.beginPath();

    ctx.arc(
        0,
        0,
        player.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        CHARACTER_FALLBACK_COLORS[
            player.characterType
        ] ?? "#94a3b8";

    ctx.fill();

    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Forward direction indicator.
    ctx.beginPath();

    ctx.moveTo(0, 0);

    ctx.lineTo(
        player.radius,
        0
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;

    ctx.stroke();
}

/**
 * Draw a synchronized human or zombie.
 */
export function drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: CharacterRenderData,
    images: CharacterSpriteImages
): void {
    if (
        !player.alive ||
        !Number.isFinite(player.x) ||
        !Number.isFinite(player.y) ||
        !Number.isFinite(player.angle) ||
        !Number.isFinite(player.radius) ||
        player.radius <= 0
    ) {
        return;
    }

    const image = getCharacterSprite(
        player.characterType,
        images
    );

    ctx.save();

    try {
        ctx.translate(
            player.x,
            player.y
        );

        ctx.rotate(player.angle);

        ctx.imageSmoothingEnabled = false;

        if (
            image &&
            image.naturalWidth > 0 &&
            image.naturalHeight > 0 &&
            Number.isFinite(image.naturalWidth) &&
            Number.isFinite(image.naturalHeight)
        ) {
            const size =
                calculateCharacterSpriteSize(
                    player.radius,
                    image.naturalWidth,
                    image.naturalHeight
                );

            ctx.rotate(
                CHARACTER_SPRITE_ANGLE_OFFSET
            );

            ctx.drawImage(
                image,

                -size.width / 2,
                -size.height / 2,

                size.width,
                size.height
            );

        } else {
            drawCharacterFallback(
                ctx,
                player
            );
        }

    } finally {
        ctx.restore();
    }

    // Keep the player label upright.
    ctx.save();

    try {
        ctx.font = "12px Arial";

        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        ctx.fillStyle = player.isLocal
            ? "#facc15"
            : "#ffffff";

        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;

        const labelY =
            player.y - player.radius - 10;

        ctx.strokeText(
            player.name,
            player.x,
            labelY
        );

        ctx.fillText(
            player.name,
            player.x,
            labelY
        );

    } finally {
        ctx.restore();
    }
}
