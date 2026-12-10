
/**
 * Beta Braains.io 2017
 *
 * Independent mouse button input tracking.
 */

const LEFT_BUTTON = 0;
const RIGHT_BUTTON = 2;

// Unsigned 8-bit sequence counters.
const PRESS_SEQUENCE_SIZE = 256;

export interface MouseInputSnapshot {
    fire: boolean;
    secondary: boolean;
    presses: [number, number];
}

/**
 * Independent mouse button state.
 *
 * Contains no browser dependencies.
 */
export function createMouseButtonState() {
    let fireHeld = false;
    let secondaryHeld = false;

    let firePress = 0;
    let secondaryPress = 0;

    function press(button: number): void {
        if (button === LEFT_BUTTON && !fireHeld) {
            fireHeld = true;

            firePress =
                (firePress + 1) % PRESS_SEQUENCE_SIZE;
        }

        if (
            button === RIGHT_BUTTON &&
            !secondaryHeld
        ) {
            secondaryHeld = true;

            secondaryPress =
                (secondaryPress + 1) %
                PRESS_SEQUENCE_SIZE;
        }
    }

    function release(button: number): void {
        if (button === LEFT_BUTTON) {
            fireHeld = false;
        }

        if (button === RIGHT_BUTTON) {
            secondaryHeld = false;
        }
    }

    function clearHeld(): void {
        fireHeld = false;
        secondaryHeld = false;

        // Preserve sequence counters.
        // Resetting them could be mistaken for
        // a new press by the simulation.
    }

    function snapshot(): MouseInputSnapshot {
        return {
            fire: fireHeld,
            secondary: secondaryHeld,

            presses: [
                firePress,
                secondaryPress
            ]
        };
    }

    return {
        press,
        release,
        clearHeld,
        snapshot
    };
}

/**
 * Browser mouse button tracker.
 */
export function createMouseButtonTracker(
    canvas: HTMLCanvasElement
) {
    const state = createMouseButtonState();

    function handleMouseDown(
        event: MouseEvent
    ): void {
        if (document.hidden) {
            return;
        }

        state.press(event.button);
    }

    function handleMouseUp(
        event: MouseEvent
    ): void {
        state.release(event.button);
    }

    function handleClear(): void {
        state.clearHeld();
    }

    function handleVisibilityChange(): void {
        if (document.hidden) {
            state.clearHeld();
        }
    }

    function handleContextMenu(
        event: MouseEvent
    ): void {
        // Prevent the browser context menu
        // from interrupting gameplay.
        event.preventDefault();
    }

    canvas.addEventListener(
        "mousedown",
        handleMouseDown
    );

    window.addEventListener(
        "mouseup",
        handleMouseUp,
        true
    );

    canvas.addEventListener(
        "mouseleave",
        handleClear
    );

    window.addEventListener(
        "blur",
        handleClear
    );

    document.addEventListener(
        "visibilitychange",
        handleVisibilityChange
    );

    canvas.addEventListener(
        "contextmenu",
        handleContextMenu
    );

    return {
        snapshot: state.snapshot,

        clearHeld: state.clearHeld,

        dispose(): void {
            canvas.removeEventListener(
                "mousedown",
                handleMouseDown
            );

            window.removeEventListener(
                "mouseup",
                handleMouseUp,
                true
            );

            canvas.removeEventListener(
                "mouseleave",
                handleClear
            );

            window.removeEventListener(
                "blur",
                handleClear
            );

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            canvas.removeEventListener(
                "contextmenu",
                handleContextMenu
            );

            state.clearHeld();
        }
    };
}
