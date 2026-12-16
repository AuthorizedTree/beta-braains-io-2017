
import type {
    WeaponInspectionSnapshot,
} from "../../src/weapons/weapon-inspection.ts";

import {
    getWeaponInspectionTitle,
} from "./weapon-inspection-renderer.ts";

import {
    RANGED_HUD_RARITY_COLORS,
} from "./individual-ranged-hud.ts";


/**
 * Resolve the equipped individual melee weapon's
 * HUD title using the existing inspection snapshot.
 */
export function getIndividualMeleeHudText(
    snapshot: WeaponInspectionSnapshot | null,
): string | null {
    if (
        !snapshot ||

        snapshot.category !== "melee"
    ) {
        return null;
    }

    return getWeaponInspectionTitle(
        snapshot,
    );
}


/**
 * Render the equipped individual melee weapon
 * in the bottom-right corner of the screen.
 */
export function drawIndividualMeleeHud(
    ctx: CanvasRenderingContext2D,

    snapshot: WeaponInspectionSnapshot | null,

    viewportWidth: number,

    viewportHeight: number,
): void {
    const title =
        getIndividualMeleeHudText(
            snapshot,
        );

    if (!snapshot || title === null) {
        return;
    }

    const margin = 18;

    const panelWidth =
        Math.min(
            220,

            viewportWidth - margin * 2,
        );

    const panelHeight = 60;

    if (
        panelWidth < 100 ||

        viewportHeight <
            panelHeight + margin
    ) {
        return;
    }

    const padding = 12;

    const x =
        viewportWidth -
        panelWidth -
        margin;

    const y =
        viewportHeight -
        panelHeight -
        margin;


    ctx.save();

    try {
        // Match the ranged ammunition HUD.
        ctx.fillStyle =
            "rgba(0, 0, 0, 0.65)";

        ctx.fillRect(
            x,

            y,

            panelWidth,

            panelHeight,
        );


        // Display rarity and weapon name.
        ctx.font =
            "bold 15px Arial";

        ctx.textAlign = "left";

        ctx.textBaseline = "top";

        ctx.fillStyle =
            RANGED_HUD_RARITY_COLORS[
                snapshot.rarity
            ];

        ctx.fillText(
            title,

            x + padding,

            y + 11,

            panelWidth - padding * 2,
        );


        // Display the weapon category.
        ctx.font =
            "12px Arial";

        ctx.fillStyle =
            "#d1d5db";

        ctx.fillText(
            "Melee weapon",

            x + padding,

            y + 35,

            panelWidth - padding * 2,
        );
    } finally {
        ctx.restore();
    }
}
