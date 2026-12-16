/**
 * Client-only weapon inspection input.
 *
 * This state is not transmitted to the server
 * or included in simulation input packets.
 */
export function createWeaponInspectionKeyTracker(
    target: Window = window,
) {
    let held = false;

    function onKeyDown(
        event: KeyboardEvent,
    ): void {
        if (event.code !== "KeyI") {
            return;
        }

        if (
            event.ctrlKey ||

            event.altKey ||

            event.metaKey
        ) {
            return;
        }

        const element =
            event.target;

        if (
            element instanceof HTMLElement &&

            (
                element.isContentEditable ||

                element.tagName === "INPUT" ||

                element.tagName === "TEXTAREA"
            )
        ) {
            return;
        }

        held = true;
    }

    function onKeyUp(
        event: KeyboardEvent,
    ): void {
        if (event.code === "KeyI") {
            held = false;
        }
    }

    function onBlur(): void {
        held = false;
    }

    target.addEventListener(
        "keydown",

        onKeyDown,
    );

    target.addEventListener(
        "keyup",

        onKeyUp,
    );

    target.addEventListener(
        "blur",

        onBlur,
    );

    return {
        isHeld(): boolean {
            return held;
        },

        dispose(): void {
            target.removeEventListener(
                "keydown",

                onKeyDown,
            );

            target.removeEventListener(
                "keyup",

                onKeyUp,
            );

            target.removeEventListener(
                "blur",

                onBlur,
            );

            held = false;
        },
    };
}
