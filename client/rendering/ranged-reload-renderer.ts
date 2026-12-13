/**
 * The synchronized reload timing fields
 * required by the browser renderer.
 */
export interface RangedReloadTiming {
    readonly reloadStartedTick: number | null;

    readonly reloadUntilTick: number | null;
}

/**
 * Derived visual reload progress.
 *
 * This is presentation data only.
 */
export interface RangedReloadProgress {
    readonly progress: number;

    readonly remainingTicks: number;

    readonly totalTicks: number;

    readonly remainingSeconds: number;
}

/**
 * Calculate reload progress directly
 * from the authoritative simulation ticks.
 */
export function calculateRangedReloadProgress(
    ammunition: RangedReloadTiming | undefined,

    currentTick: number,

    tickRate: number = 20

): RangedReloadProgress | null {
    if (
        !ammunition ||
        !Number.isFinite(currentTick) ||
        currentTick < 0 ||
        !Number.isFinite(tickRate) ||
        tickRate <= 0
    ) {
        return null;
    }

    const start =
        ammunition.reloadStartedTick;

    const end =
        ammunition.reloadUntilTick;

    if (
        start === null ||
        end === null ||
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        end <= start ||
        currentTick < start ||
        currentTick >= end
    ) {
        return null;
    }

    const totalTicks =
        end - start;

    const remainingTicks =
        end - currentTick;

    const progress =
        (currentTick - start) /
        totalTicks;

    return {
        progress,

        remainingTicks,

        totalTicks,

        remainingSeconds:
            remainingTicks / tickRate
    };
}

/**
 * Appearance of the world-space
 * reload indicator.
 */
export const RANGED_RELOAD_RENDER_CONFIG =
    Object.freeze({
        width: 90,

        height: 7,

        padding: 5,

        verticalOffset: 34,

        fontSize: 11,

        backgroundColor:
            "rgba(0, 0, 0, 0.65)",

        trackColor: "#666666",

        progressColor: "#ffffff",

        textColor: "#ffffff"
    });

/**
 * Draw the reload indicator above
 * the selected player.
 *
 * Coordinates are world pixels.
 */
export function drawRangedReloadIndicator(
    ctx: CanvasRenderingContext2D,

    x: number,

    y: number,

    ammunition: RangedReloadTiming | undefined,

    currentTick: number,

    tickRate: number = 20

): void {
    const reload =
        calculateRangedReloadProgress(
            ammunition,
            currentTick,
            tickRate
        );

    if (
        !reload ||
        !Number.isFinite(x) ||
        !Number.isFinite(y)
    ) {
        return;
    }

    const config =
        RANGED_RELOAD_RENDER_CONFIG;

    const left =
        x - config.width / 2;

    const top =
        y - config.verticalOffset -
        config.height;

    const label =
        `Reloading... ${
            (
                Math.ceil(
                    reload.remainingSeconds * 10
                ) / 10
            ).toFixed(1)
        }s`;

    ctx.save();

    // Background behind text and bar.
    ctx.fillStyle =
        config.backgroundColor;

    ctx.fillRect(
        left - config.padding,

        top - config.fontSize - config.padding * 2,

        config.width + config.padding * 2,

        config.height +
            config.fontSize +
            config.padding * 3
    );

    // Empty progress track.
    ctx.fillStyle =
        config.trackColor;

    ctx.fillRect(
        left,

        top,

        config.width,

        config.height
    );

    // Completed portion of the reload.
    ctx.fillStyle =
        config.progressColor;

    ctx.fillRect(
        left,

        top,

        config.width * reload.progress,

        config.height
    );

    // Remaining reload duration.
    ctx.font =
        `${config.fontSize}px Arial`;

    ctx.textAlign = "center";

    ctx.textBaseline = "bottom";

    ctx.fillStyle =
        config.textColor;

    ctx.fillText(
        label,

        x,

        top - config.padding
    );

    ctx.restore();
}