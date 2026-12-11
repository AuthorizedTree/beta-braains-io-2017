
import type {
    EnvironmentPhysicsDiagnostic
} from "../../src/environment/object-physics-diagnostics.ts";

/**
 * Scale the velocity vector to represent
 * approximately half a second of movement.
 */
const VECTOR_SECONDS = 0.5;

/**
 * Limit arrow length to avoid excessively
 * large debug graphics.
 */
const MAX_VECTOR_LENGTH = 120;

export function drawEnvironmentPhysicsOverlay(
    ctx: CanvasRenderingContext2D,

    diagnostics:
        readonly EnvironmentPhysicsDiagnostic[]
): void {
    for (const object of diagnostics) {
        ctx.save();

        try {
            // Draw the original physical placement.
            ctx.save();

            ctx.translate(
                object.initialX,
                object.initialY
            );

            ctx.rotate(object.initialAngle);

            ctx.strokeStyle =
                "rgba(255, 255, 255, 0.65)";

            ctx.lineWidth = 2;

            ctx.setLineDash([5, 4]);

            ctx.strokeRect(
                -object.width / 2,
                -object.height / 2,

                object.width,
                object.height
            );

            ctx.restore();

            // Draw displacement from the origin.
            ctx.strokeStyle =
                "rgba(255, 255, 255, 0.6)";

            ctx.setLineDash([4, 4]);

            ctx.beginPath();

            ctx.moveTo(
                object.initialX,
                object.initialY
            );

            ctx.lineTo(
                object.x,
                object.y
            );

            ctx.stroke();

            ctx.setLineDash([]);

            // Draw the current velocity vector.
            if (
                object.velocityX !== null &&
                object.velocityY !== null &&
                object.speed !== null &&
                object.speed > 0.1
            ) {
                const length = Math.min(
                    object.speed * VECTOR_SECONDS,

                    MAX_VECTOR_LENGTH
                );

                const angle = Math.atan2(
                    object.velocityY,

                    object.velocityX
                );

                const endX =
                    object.x +
                    Math.cos(angle) * length;

                const endY =
                    object.y +
                    Math.sin(angle) * length;

                ctx.strokeStyle = "#34d399";

                ctx.lineWidth = 3;

                ctx.beginPath();

                ctx.moveTo(
                    object.x,
                    object.y
                );

                ctx.lineTo(
                    endX,
                    endY
                );

                // Arrowhead.
                ctx.lineTo(
                    endX -
                        9 * Math.cos(angle - 0.5),

                    endY -
                        9 * Math.sin(angle - 0.5)
                );

                ctx.moveTo(endX, endY);

                ctx.lineTo(
                    endX -
                        9 * Math.cos(angle + 0.5),

                    endY -
                        9 * Math.sin(angle + 0.5)
                );

                ctx.stroke();
            }

            // Display physical activity status.
            ctx.fillStyle =
                object.awake === null
                    ? "#94a3b8"
                    : object.awake
                        ? "#34d399"
                        : "#60a5fa";

            ctx.beginPath();

            ctx.arc(
                object.x,
                object.y + object.height / 2 + 8,

                4,
                0,
                Math.PI * 2
            );

            ctx.fill();
        } finally {
            ctx.restore();
        }
    }
}
