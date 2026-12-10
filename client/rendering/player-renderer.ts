
/**
 * Beta Braains.io 2017
 *
 * Sprite-based player character renderer.
 */

import {
    getSprite
} from "../assets/game-assets";

export interface PlayerRenderOptions {
    x: number;
    y: number;

    radius: number;
    angle: number;

    name: string;

    isLocal: boolean;
    alive: boolean;
}

// Provisional sprite size multiplier.
const SPRITE_SCALE = 1.1;

// The reference sprite appears to face down.
// Our movement angles use zero as right.
const SPRITE_ROTATION_OFFSET = -Math.PI / 2;

export function drawPlayer(
    ctx: CanvasRenderingContext2D,
    options: PlayerRenderOptions
): void {
    const {
        x,
        y,
        radius,
        angle,
        name,
        alive
    } = options;

    if (!alive) {
        return;
    }

    const sprite = getSprite("human");

    // Preserve the original image aspect ratio.
    const scale =
        (radius * 2 * SPRITE_SCALE) /
        Math.max(
            sprite.naturalWidth,
            sprite.naturalHeight
        );

    const width =
        sprite.naturalWidth * scale;

    const height =
        sprite.naturalHeight * scale;

    ctx.save();

    // Position the player in world coordinates.
    ctx.translate(x, y);

    ctx.save();

    // Rotate the sprite toward the facing direction.
    ctx.rotate(
        angle + SPRITE_ROTATION_OFFSET
    );

    ctx.imageSmoothingEnabled = true;

    ctx.drawImage(
        sprite,
        -width / 2,
        -height / 2,
        width,
        height
    );

    ctx.restore();

    // Username remains upright.
    ctx.font = `${Math.round(radius * 0.75)}px Arial`;

    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";

    ctx.fillStyle = "rgba(245, 245, 245, 0.95)";

    ctx.fillText(
        name,
        0,
        -radius - 7
    );

    ctx.restore();
}
