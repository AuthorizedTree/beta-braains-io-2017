
/**
 * Draws a temporary visual indicator around
 * a player affected by a melee slow effect.
 *
 * This renderer does not modify gameplay state.
 */
export function drawPlayerSlowIndicator(
    ctx: CanvasRenderingContext2D,

    x: number,

    y: number,

    radius: number,
): void {
    if (
        !Number.isFinite(x) ||

        !Number.isFinite(y) ||

        !Number.isFinite(radius) ||

        radius <= 0
    ) {
        return;
    }

    ctx.save();

    ctx.strokeStyle =
        "rgba(96, 165, 250, 0.85)";

    ctx.lineWidth = 2;

    ctx.setLineDash([5, 4]);

    ctx.beginPath();

    ctx.arc(
        x,

        y,

        radius + 5,

        0,

        Math.PI * 2,
    );

    ctx.stroke();

    ctx.restore();
}
