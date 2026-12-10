
/**
 * Beta Braains.io 2017
 *
 * Keyboard movement tracking and input management.
 */

const MOVEMENT_KEYS = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowLeft",
    "ArrowDown",
    "ArrowRight"
]);

export type MovementVector = [number, number];

export function isMovementKey(
    code: string
): boolean {
    return MOVEMENT_KEYS.has(code);
}

/**
 * Independent keyboard state.
 *
 * Contains no browser dependencies, allowing
 * it to be tested with Node.js.
 */
export function createKeyboardState() {
    const pressedKeys = new Set<string>();

    function isPressed(code: string): boolean {
        return pressedKeys.has(code);
    }

    function press(code: string): void {
        if (isMovementKey(code)) {
            pressedKeys.add(code);
        }
    }

    function release(code: string): void {
        pressedKeys.delete(code);
    }

    function clear(): void {
        pressedKeys.clear();
    }

    function move(): MovementVector {
        const up =
            isPressed("KeyW") ||
            isPressed("ArrowUp");

        const down =
            isPressed("KeyS") ||
            isPressed("ArrowDown");

        const left =
            isPressed("KeyA") ||
            isPressed("ArrowLeft");

        const right =
            isPressed("KeyD") ||
            isPressed("ArrowRight");

        return [
            Number(right) - Number(left),
            Number(down) - Number(up)
        ];
    }

    return {
        press,
        release,
        clear,
        move,
        isPressed
    };
}

/**
 * Prevent gameplay movement while interacting
 * with editable fields or interface controls.
 */
function isEditableTarget(
    target: EventTarget | null
): boolean {
    if (!(target instanceof Element)) {
        return false;
    }

    if (
        target.closest(
            "input, textarea, select, button, [role='textbox']"
        )
    ) {
        return true;
    }

    return (
        target instanceof HTMLElement &&
        target.isContentEditable
    );
}

/**
 * Browser keyboard tracker.
 */
export function createKeyboardTracker() {
    const state = createKeyboardState();

    function handleKeyDown(
        event: KeyboardEvent
    ): void {
        if (!isMovementKey(event.code)) {
            return;
        }

        // Preserve browser keyboard shortcuts.
        if (
            event.ctrlKey ||
            event.altKey ||
            event.metaKey
        ) {
            return;
        }

        // Do not move while typing or using UI controls.
        if (
            document.hidden ||
            isEditableTarget(event.target)
        ) {
            return;
        }

        // Prevent arrow keys from scrolling the page.
        event.preventDefault();

        // Ignore operating system key repetition.
        if (event.repeat) {
            return;
        }

        state.press(event.code);
    }

    function handleKeyUp(
        event: KeyboardEvent
    ): void {
        // Always release the key, even if focus changed.
        state.release(event.code);
    }

    function handleBlur(): void {
        state.clear();
    }

    function handleVisibilityChange(): void {
        if (document.hidden) {
            state.clear();
        }
    }

    function handleFocusIn(event: FocusEvent): void {
        if (isEditableTarget(event.target)) {
            state.clear();
        }
    }

    window.addEventListener(
        "keydown",
        handleKeyDown
    );

    window.addEventListener(
        "keyup",
        handleKeyUp
    );

    window.addEventListener(
        "blur",
        handleBlur
    );

    document.addEventListener(
        "visibilitychange",
        handleVisibilityChange
    );

    document.addEventListener(
        "focusin",
        handleFocusIn
    );

    return {
        move: state.move,

        isPressed: state.isPressed,

        clear: state.clear,

        dispose(): void {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );

            window.removeEventListener(
                "keyup",
                handleKeyUp
            );

            window.removeEventListener(
                "blur",
                handleBlur
            );

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            document.removeEventListener(
                "focusin",
                handleFocusIn
            );

            state.clear();
        }
    };
}
