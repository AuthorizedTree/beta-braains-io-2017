/**
 * Track independent R-key presses.
 *
 * The sequence persists until sampled
 * by the synchronized input system.
 */
export function createReloadKeyTracker(
    target: Window = window
) {
    let sequence = 0;

    function onKeyDown(
        event: KeyboardEvent
    ): void {
        if (
            event.code !== "KeyR" ||
            event.repeat ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey
        ) {
            return;
        }

        // Do not reload while typing
        // into chat or other text fields.
        const element =
            event.target as HTMLElement | null;

        if (
            element?.isContentEditable ||
            element?.tagName === "INPUT" ||
            element?.tagName === "TEXTAREA" ||
            element?.tagName === "SELECT"
        ) {
            return;
        }

        event.preventDefault();

        // Wrap the counter from 255 to 0.
        sequence =
            (sequence + 1) % 256;
    }

    target.addEventListener(
        "keydown",
        onKeyDown
    );

    return {
        snapshot(): number {
            return sequence;
        },

        destroy(): void {
            target.removeEventListener(
                "keydown",
                onKeyDown
            );
        }
    };
}