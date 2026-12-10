
import {
    FORTRESS_COLLISIONS
} from "../../src/world/generated/fortress-collisions";

export function drawCollisionOverlay(
    ctx: CanvasRenderingContext2D
): void {
    ctx.save();

    ctx.fillStyle = "rgba(239, 68, 68, 0.24)";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;

    for (const rectangle of FORTRESS_COLLISIONS) {
        ctx.fillRect(
            rectangle.x,
            rectangle.y,
            rectangle.width,
            rectangle.height
        );

        ctx.strokeRect(
            rectangle.x,
            rectangle.y,
            rectangle.width,
            rectangle.height
        );
    }

    ctx.restore();
}
