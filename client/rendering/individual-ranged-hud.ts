import type {
    IndividualRangedHudSnapshot,
} from "../../src/weapons/individual-ranged-hud.ts";

import type {
    WeaponRarityId,
} from "../../src/weapons/weapon-rarity.ts";


export const RANGED_HUD_RARITY_COLORS:
    Readonly<Record<WeaponRarityId, string>> =
    Object.freeze({
        normal: "#d1d5db",

        special: "#22c55e",

        rare: "#60a5fa",

        legendary: "#fbbf24",
    });


const WEAPON_DISPLAY_NAMES:
    Readonly<Record<string, string>> =
    Object.freeze({
        glock: "Glock",

        shotgun: "Shotgun",

        ak47: "AK-47",

        uzi: "Uzi",

        minigun: "Minigun",

        sniper: "Sniper",

        "potato-gun": "Potato Gun",
    });

export function getIndividualRangedHudTitle(
    snapshot: IndividualRangedHudSnapshot,
): string {
    const rarityName =
        snapshot.rarity.charAt(0).toUpperCase() +
        snapshot.rarity.slice(1);

    const weaponName =
        WEAPON_DISPLAY_NAMES[
            snapshot.weaponId
        ] ?? snapshot.weaponId;

    return `${rarityName} ${weaponName}`;
}


export function getIndividualRangedHudAmmoText(
    snapshot: IndividualRangedHudSnapshot,
): string {
    return (
        `${snapshot.loadedAmmo} / ` +
        `${snapshot.reserveAmmo}`
    );
}


/**
 * Draw individual ranged weapon information
 * in the bottom-right screen-space HUD.
 */
export function drawIndividualRangedHud(
    ctx: CanvasRenderingContext2D,

    snapshot:
        IndividualRangedHudSnapshot | null,

    viewportWidth: number,

    viewportHeight: number,
): void {
    if (!snapshot) {
        return;
    }

    const margin = 18;

    const panelWidth = 220;

    const panelHeight =
        snapshot.reloading ? 116 : 82;

    const x =
        Math.max(
            0,
            viewportWidth -
                panelWidth -
                margin,
        );

    const y =
        Math.max(
            0,
            viewportHeight -
                panelHeight -
                margin,
        );

    const padding = 12;

    ctx.save();

    try {
        // Background.
        ctx.fillStyle =
            "rgba(0, 0, 0, 0.65)";

        ctx.fillRect(
            x,

            y,

            panelWidth,

            panelHeight,
        );

        ctx.textAlign = "left";

        ctx.textBaseline = "top";

        // Individual rarity and weapon name.
        ctx.font =
            "bold 15px Arial";

        ctx.fillStyle =
            RANGED_HUD_RARITY_COLORS[
                snapshot.rarity
            ];

        ctx.fillText(
            getIndividualRangedHudTitle(
                snapshot,
            ),

            x + padding,

            y + 9,

            panelWidth - padding * 2,
        );

        // Loaded ammunition and remaining reserve.
        ctx.font =
            "bold 25px Arial";

        ctx.fillStyle =
            snapshot.loadedAmmo === 0
                ? "#f87171"
                : "#ffffff";

        ctx.fillText(
            getIndividualRangedHudAmmoText(
                snapshot,
            ),

            x + padding,

            y + 29,

            panelWidth - padding * 2,
        );

        // Actual individual magazine capacity.
        ctx.font =
            "12px Arial";

        ctx.fillStyle =
            "#d1d5db";

        ctx.fillText(
            `Magazine capacity: ${snapshot.magazineCapacity}`,

            x + padding,

            y + 60,
        );

        if (
            snapshot.reloading &&

            snapshot.reloadProgress !== null
        ) {
            ctx.fillStyle =
                "#fbbf24";

            ctx.fillText(
                `Reloading — ${snapshot.reloadRemainingSeconds.toFixed(2)}s`,

                x + padding,

                y + 80,
            );

            const barWidth =
                panelWidth -
                padding * 2;

            const progress =
                Math.max(
                    0,

                    Math.min(
                        1,

                        snapshot.reloadProgress,
                    ),
                );

            ctx.fillStyle =
                "#4b5563";

            ctx.fillRect(
                x + padding,

                y + 100,

                barWidth,

                5,
            );

            ctx.fillStyle =
                "#fbbf24";

            ctx.fillRect(
                x + padding,

                y + 100,

                barWidth * progress,

                5,
            );
        }
    } finally {
        ctx.restore();
    }
}
