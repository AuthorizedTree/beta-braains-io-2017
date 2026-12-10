
export interface MousePoint {
    x: number;
    y: number;
}

export function createMouseTracker(
    canvas: HTMLCanvasElement
) {
    let position: MousePoint | null = null;

    function updatePosition(event: PointerEvent): void {
        position = {
            x: event.clientX,
            y: event.clientY
        };
    }

    function clearPosition(): void {
        position = null;
    }

    canvas.addEventListener(
        "pointermove",
        updatePosition
    );

    canvas.addEventListener(
        "pointerenter",
        updatePosition
    );

    canvas.addEventListener(
        "pointerleave",
        clearPosition
    );

    window.addEventListener(
        "blur",
        clearPosition
    );

    return {
        getPosition(
            viewportWidth: number,
            viewportHeight: number
        ): MousePoint | null {
            if (!position) {
                return null;
            }

            const rect =
                canvas.getBoundingClientRect();

            if (
                rect.width <= 0 ||
                rect.height <= 0 ||
                viewportWidth <= 0 ||
                viewportHeight <= 0
            ) {
                return null;
            }

            return {
                x: (position.x - rect.left) *
                    viewportWidth / rect.width,

                y: (position.y - rect.top) *
                    viewportHeight / rect.height
            };
        },

        dispose(): void {
            canvas.removeEventListener(
                "pointermove",
                updatePosition
            );

            canvas.removeEventListener(
                "pointerenter",
                updatePosition
            );

            canvas.removeEventListener(
                "pointerleave",
                clearPosition
            );

            window.removeEventListener(
                "blur",
                clearPosition
            );

            clearPosition();
        }
    };
}
