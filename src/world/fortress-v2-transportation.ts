import {
    FORTRESS_V2_LAYOUT,
} from "./fortress-v2-layout.ts";


export function getFortressV2TruckDistance(
    x: number,

    y: number,
): number {
    if (
        !Number.isFinite(x) ||

        !Number.isFinite(y)
    ) {
        return Infinity;
    }

    const point =
        FORTRESS_V2_LAYOUT.transportation
            .interactionPoint;

    return Math.hypot(
        x - point.x,

        y - point.y,
    );
}


export function isWithinFortressV2TruckRange(
    mapId: string,

    x: number,

    y: number,
): boolean {
    if (mapId !== "fortress-v2") {
        return false;
    }

    const {
        interactionRadius,
    } = FORTRESS_V2_LAYOUT.transportation;

    return (
        getFortressV2TruckDistance(
            x,

            y,
        ) <= interactionRadius
    );
}