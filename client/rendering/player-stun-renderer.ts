
/**
 * Draws a temporary development stun indicator.
 *
 * Coordinates are expressed in world pixels.
 */
export function drawPlayerStunIndicator(
    ctx: CanvasRenderingContext2D,

    x: number,

    y: number,

    radius: number,
): void {
    ctx.save();

    ctx.translate(
        x,

        y - radius - 12,
    );

    ctx.fillStyle = "#facc15";

    ctx.strokeStyle = "#854d0e";

    ctx.lineWidth = 1;

    // Draw three small stars.
    for (const offset of [-10, 0, 10]) {
        ctx.beginPath();

        for (
            let index = 0;
            index < 10;
            index++
        ) {
            const angle =
                -Math.PI / 2 +

                index * Math.PI / 5;

            const distance =
                index % 2 === 0
                    ? 5
                    : 2.2;

            const pointX =
                offset +
                Math.cos(angle) * distance;

            const pointY =
                Math.sin(angle) * distance;

            if (index === 0) {
                ctx.moveTo(
                    pointX,

                    pointY,
                );
            } else {
                ctx.lineTo(
                    pointX,

                    pointY,
                );
            }
        }

        ctx.closePath();

        ctx.fill();

        ctx.stroke();
    }

    ctx.restore();
}
