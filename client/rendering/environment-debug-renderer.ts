
import {
    getEnvironmentRenderAngle
} from "../../src/environment/object-render-state.ts";

import type {
    EnvironmentRenderObject
} from "../../src/environment/object-render-state.ts";

/**
 * Draw synchronized environmental
 * body transforms for development.
 *
 * Coordinates are already world pixels.
 */
export function drawEnvironmentDebug(
    ctx: CanvasRenderingContext2D,

    objects: readonly EnvironmentRenderObject[]
): void {
    for (const object of objects) {
        const angle =
            getEnvironmentRenderAngle(object);

        const halfWidth =
            object.collisionWidth / 2;

        const halfHeight =
            object.collisionHeight / 2;

        ctx.save();

        ctx.translate(
            object.x,
            object.y
        );

        ctx.rotate(angle);

        // Temporary body visualization.
        ctx.fillStyle =
            "rgba(174, 133, 77, 0.8)";

        ctx.fillRect(
            -halfWidth,

            -halfHeight,

            object.collisionWidth,

            object.collisionHeight
        );

        // Collision fixture.
        ctx.strokeStyle = "#60a5fa";

        ctx.lineWidth = 2;

        ctx.setLineDash([5, 4]);

        ctx.strokeRect(
            -halfWidth,

            -halfHeight,

            object.collisionWidth,

            object.collisionHeight
        );

        ctx.setLineDash([]);

        // Forward-facing rotation indicator.
        ctx.strokeStyle = "#ffffff";

        ctx.beginPath();

        ctx.moveTo(0, 0);

        ctx.lineTo(halfWidth, 0);

        ctx.stroke();

        // Center point.
        ctx.beginPath();

        ctx.arc(
            0,
            0,
            3,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#facc15";

        ctx.fill();

        ctx.restore();

        // Keep the identifier upright.
        ctx.save();

        ctx.font = "11px Arial";

        ctx.textAlign = "center";

        ctx.fillStyle = "#ffffff";

        ctx.fillText(
            object.id,

            object.x,

            object.y -
                object.height / 2 -
                12
        );

        ctx.restore();
    }
}
