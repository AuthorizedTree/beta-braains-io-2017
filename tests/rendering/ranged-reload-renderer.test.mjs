import test from "node:test";

import assert from "node:assert/strict";

import {
    calculateRangedReloadProgress,

    drawRangedReloadIndicator,

    RANGED_RELOAD_RENDER_CONFIG

} from "../../client/rendering/ranged-reload-renderer.ts";

const activeReload = {
    reloadStartedTick: 100,

    reloadUntilTick: 156
};

/**
 * Minimal canvas mock for verifying
 * drawing without a real browser.
 */
function createMockCanvasContext() {
    const calls = [];

    const ctx = {
        save() {
            calls.push(["save"]);
        },

        restore() {
            calls.push(["restore"]);
        },

        fillRect(x, y, width, height) {
            calls.push([
                "fillRect",
                x,
                y,
                width,
                height
            ]);
        },

        fillText(text, x, y) {
            calls.push([
                "fillText",
                text,
                x,
                y
            ]);
        }
    };

    return {
        ctx,
        calls
    };
}

// 1
test("hides reload progress when no active reload exists", () => {
    assert.equal(
        calculateRangedReloadProgress(
            undefined,
            100
        ),
        null
    );

    assert.equal(
        calculateRangedReloadProgress(
            {
                reloadStartedTick: null,

                reloadUntilTick: null
            },
            100
        ),
        null
    );
});

// 2
test("calculates zero progress at the beginning of a reload", () => {
    const result =
        calculateRangedReloadProgress(
            activeReload,
            100,
            20
        );

    assert.deepEqual(
        result,
        {
            progress: 0,

            remainingTicks: 56,

            totalTicks: 56,

            remainingSeconds: 2.8
        }
    );
});

// 3
test("calculates reload progress directly from synchronized ticks", () => {
    const scenarios = [
        [114, 0.25, 42],

        [128, 0.50, 28],

        [142, 0.75, 14]
    ];

    for (const [
        currentTick,

        expectedProgress,

        expectedRemainingTicks

    ] of scenarios) {
        const result =
            calculateRangedReloadProgress(
                activeReload,

                currentTick,

                20
            );

        assert.equal(
            result.progress,
            expectedProgress
        );

        assert.equal(
            result.remainingTicks,
            expectedRemainingTicks
        );

        assert.equal(
            result.remainingSeconds,

            expectedRemainingTicks / 20
        );
    }
});

// 4
test("hides completed future and invalid reload timers", () => {
    for (const tick of [99, 156, 157]) {
        assert.equal(
            calculateRangedReloadProgress(
                activeReload,
                tick
            ),
            null
        );
    }

    assert.equal(
        calculateRangedReloadProgress(
            {
                reloadStartedTick: 100,
                reloadUntilTick: 99
            },
            100
        ),
        null
    );

    assert.equal(
        calculateRangedReloadProgress(
            {
                reloadStartedTick: 100,
                reloadUntilTick: null
            },
            100
        ),
        null
    );

    assert.equal(
        calculateRangedReloadProgress(
            activeReload,
            128,
            0
        ),
        null
    );
});

// 5
test("does not draw an indicator when the weapon is not reloading", () => {
    const { ctx, calls } =
        createMockCanvasContext();

    drawRangedReloadIndicator(
        ctx,

        100,

        100,

        {
            reloadStartedTick: null,

            reloadUntilTick: null
        },

        100,

        20
    );

    assert.deepEqual(
        calls,
        []
    );
});

// 6
test("draws half-completed reload progress without modifying ammunition", () => {
    const { ctx, calls } =
        createMockCanvasContext();

    const ammunition = {
        ...activeReload,

        loadedAmmo: 10,

        reserveAmmo: 90
    };

    const before = {
        ...ammunition
    };

    drawRangedReloadIndicator(
        ctx,

        100,

        100,

        ammunition,

        128,

        20
    );

    const rectangles =
        calls.filter(
            call => call[0] === "fillRect"
        );

    // Background, progress track
    // and completed progress.
    assert.equal(
        rectangles.length,
        3
    );

    assert.equal(
        rectangles[2][3],

        RANGED_RELOAD_RENDER_CONFIG.width / 2
    );

    assert.ok(
        calls.some(
            call =>
                call[0] === "fillText" &&
                call[1] === "Reloading... 1.4s"
        )
    );

    assert.deepEqual(
        calls[0],
        ["save"]
    );

    assert.deepEqual(
        calls.at(-1),
        ["restore"]
    );

    assert.deepEqual(
        ammunition,
        before
    );
});
// 7
test("supports fractional client rendering ticks during an active reload", () => {
    const ammunition = {
        reloadStartedTick: 100,

        reloadUntilTick: 156
    };

    const renderTick = 128.5;

    const result =
        calculateRangedReloadProgress(
            ammunition,

            renderTick,

            20
        );

    // Fractional client ticks must not
    // hide an otherwise active reload.
    assert.notEqual(
        result,
        null
    );

    assert.equal(
        result.totalTicks,
        56
    );

    assert.equal(
        result.remainingTicks,
        27.5
    );

    assert.equal(
        result.remainingSeconds,
        1.375
    );

    assert.ok(
        Math.abs(
            result.progress -
            28.5 / 56
        ) < 1e-9
    );

    // Verify the indicator disappears
    // after the authoritative deadline.
    assert.equal(
        calculateRangedReloadProgress(
            ammunition,

            156.5,

            20
        ),

        null
    );
});