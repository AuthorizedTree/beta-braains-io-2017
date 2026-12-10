
export interface CameraPoint {
    x: number;
    y: number;
}

export interface CameraSize {
    width: number;
    height: number;
}

export interface CameraView {
    x: number;
    y: number;
    zoom: number;

    offsetX: number;
    offsetY: number;

    visibleWidth: number;
    visibleHeight: number;
}

function clamp(
    value: number,
    minimum: number,
    maximum: number
): number {
    return Math.max(
        minimum,
        Math.min(maximum, value)
    );
}

export function calculateCamera(
    target: CameraPoint,
    viewport: CameraSize,
    world: CameraSize,
    zoom = 1
): CameraView {
    if (
        !Number.isFinite(zoom) ||
        zoom <= 0
    ) {
        throw new Error("Invalid camera zoom");
    }

    if (
        !Number.isFinite(target.x) ||
        !Number.isFinite(target.y)
    ) {
        throw new Error("Invalid camera target");
    }

    if (
        !Number.isFinite(viewport.width) ||
        !Number.isFinite(viewport.height) ||
        !Number.isFinite(world.width) ||
        !Number.isFinite(world.height) ||
        viewport.width <= 0 ||
        viewport.height <= 0 ||
        world.width <= 0 ||
        world.height <= 0
    ) {
        throw new Error("Invalid camera dimensions");
    }

    const visibleWidth =
        viewport.width / zoom;

    const visibleHeight =
        viewport.height / zoom;

    const maxX = Math.max(
        0,
        world.width - visibleWidth
    );

    const maxY = Math.max(
        0,
        world.height - visibleHeight
    );

    const x = clamp(
        target.x - visibleWidth / 2,
        0,
        maxX
    );

    const y = clamp(
        target.y - visibleHeight / 2,
        0,
        maxY
    );

    // Center the world if the viewport is
    // larger than the world at the current zoom.
    const offsetX = Math.max(
        0,
        (viewport.width - world.width * zoom) / 2
    );

    const offsetY = Math.max(
        0,
        (viewport.height - world.height * zoom) / 2
    );

    return {
        x,
        y,
        zoom,
        offsetX,
        offsetY,
        visibleWidth,
        visibleHeight
    };
}

export function worldToScreen(
    point: CameraPoint,
    camera: CameraView
): CameraPoint {
    return {
        x: (point.x - camera.x) *
            camera.zoom + camera.offsetX,

        y: (point.y - camera.y) *
            camera.zoom + camera.offsetY
    };
}

export function screenToWorld(
    point: CameraPoint,
    camera: CameraView
): CameraPoint {
    return {
        x: (point.x - camera.offsetX) /
            camera.zoom + camera.x,

        y: (point.y - camera.offsetY) /
            camera.zoom + camera.y
    };
}
