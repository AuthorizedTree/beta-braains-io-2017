
import {
    FORTRESS_LAYOUT
} from "../../src/world/fortress-layout";

export function drawFortressOverlay(
    ctx: CanvasRenderingContext2D
): void {
    ctx.save();

    // Draw provisional player spawn positions.
    FORTRESS_LAYOUT.playerSpawns.forEach(
        (point, index) => {
            ctx.beginPath();

            ctx.arc(
                point.x,
                point.y,
                22,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = "#2563eb";
            ctx.fill();

            ctx.lineWidth = 4;
            ctx.strokeStyle = "#ffffff";
            ctx.stroke();

            ctx.font = "bold 24px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#ffffff";

            ctx.fillText(
                String(index + 1),
                point.x,
                point.y
            );
        }
    );

    const {
        truckStop,
        interactionRadius
    } = FORTRESS_LAYOUT.transportation;

    // Draw the truck interaction region.
    ctx.beginPath();

    ctx.arc(
        truckStop.x,
        truckStop.y,
        interactionRadius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "rgba(249, 115, 22, 0.25)";
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = "#f97316";
    ctx.setLineDash([12, 8]);
    ctx.stroke();

    ctx.setLineDash([]);

    // Draw the truck reference point.
    ctx.beginPath();

    ctx.arc(
        truckStop.x,
        truckStop.y,
        15,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = "#f97316";
    ctx.fill();

    ctx.font = "bold 40px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.lineWidth = 8;
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#ffffff";

    const labelY =
        truckStop.y - interactionRadius - 40;

    ctx.strokeText(
        "Truck Stop",
        truckStop.x,
        labelY
    );

    ctx.fillText(
        "Truck Stop",
        truckStop.x,
        labelY
    );

    ctx.restore();
}
