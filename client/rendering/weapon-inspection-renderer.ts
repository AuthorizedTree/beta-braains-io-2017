import type {
    WeaponInspectionSnapshot,
    WeaponInspectionRow,
} from "../../src/weapons/weapon-inspection.ts";

import {
    RANGED_HUD_RARITY_COLORS,
} from "./individual-ranged-hud.ts";


const WEAPON_DISPLAY_NAMES:
    Readonly<Record<string, string>> =
    Object.freeze({
        stick: "Stick",

        drumstick: "Drumstick",

        crowbar: "Crowbar",

        bat: "Bat",

        katana: "Katana",

        swordfish: "Swordfish",

        glock: "Glock",

        shotgun: "Shotgun",

        ak47: "AK-47",

        uzi: "Uzi",

        minigun: "Minigun",

        sniper: "Sniper",

        "potato-gun": "Potato Gun",
    });

export function getWeaponInspectionTitle(
    snapshot: WeaponInspectionSnapshot,
): string {
    const rarity =
        snapshot.rarity.charAt(0).toUpperCase() +
        snapshot.rarity.slice(1);

    const weaponName =
        WEAPON_DISPLAY_NAMES[
            snapshot.weaponId
        ] ?? snapshot.weaponId;

    return `${rarity} ${weaponName}`;
}

export function formatWeaponInspectionValue(
    row: WeaponInspectionRow,
): string {
    if (row.unit === "s") {
        return `${row.value.toFixed(2)}s`;
    }

    if (row.unit === "/s") {
        return `${row.value.toFixed(2)}/s`;
    }

    const value =
        Number(
            row.value.toFixed(2),
        );

    return `${value}${row.unit}`;
}


export function drawWeaponInspectionPanel(
    ctx: CanvasRenderingContext2D,

    snapshot:
        WeaponInspectionSnapshot | null,

    viewportWidth: number,

    viewportHeight: number,

    anchorX = 18,

    anchorY = 18,
): void {
    if (!snapshot) {
        return;
    }

    const padding = 14;

    const panelWidth =
        Math.min(
            340,

            viewportWidth - 16,
        );

    const headerHeight = 82;

    const rowHeight = 21;

    const panelHeight =
        headerHeight +

        snapshot.rows.length * rowHeight +

        padding;

    if (
        panelWidth < 200 ||

        viewportHeight < panelHeight
    ) {
        return;
    }

    const x =
        Math.max(
            0,

            Math.min(
                anchorX,

                viewportWidth - panelWidth,
            ),
        );

    const y =
        Math.max(
            0,

            Math.min(
                anchorY,

                viewportHeight - panelHeight,
            ),
        );

    const right =
        x + panelWidth - padding;

    ctx.save();

    try {
        ctx.fillStyle =
            "rgba(18, 20, 18, 0.94)";

        ctx.fillRect(
            x,

            y,

            panelWidth,

            panelHeight,
        );

        ctx.strokeStyle =
            "rgba(255, 255, 255, 0.15)";

        ctx.lineWidth = 1;

        ctx.strokeRect(
            x,

            y,

            panelWidth,

            panelHeight,
        );

        ctx.textBaseline = "top";

        ctx.textAlign = "left";


        // Weapon title and rarity.
        ctx.font =
            "bold 19px Arial";

        ctx.fillStyle =
            RANGED_HUD_RARITY_COLORS[
                snapshot.rarity
            ];

        ctx.fillText(
            getWeaponInspectionTitle(
                snapshot,
            ),

            x + padding,

            y + padding,

            panelWidth - padding * 2,
        );


        // Weapon category and modifier count.
        ctx.font =
            "12px Arial";

        ctx.fillStyle =
            "#bcbcbc";

        ctx.fillText(
            `${snapshot.category === "melee"
                ? "Melee"
                : "Ranged"
            } weapon | ${snapshot.modifierCount} modifiers`,

            x + padding,

            y + 39,
        );


        // Column headings.
        ctx.fillStyle =
            "#aaaaaa";

        ctx.fillText(
            "Statistic",

            x + padding,

            y + 62,
        );

        ctx.textAlign = "right";

        ctx.fillText(
            "Value",

            right - 76,

            y + 62,
        );

        ctx.fillText(
            "Modifier",

            right,

            y + 62,
        );


        // Individual statistic rows.
        for (
            let index = 0;

            index < snapshot.rows.length;

            index++
        ) {
            const row =
                snapshot.rows[index];

            const rowY =
                y +

                headerHeight +

                index * rowHeight;

            if (index % 2 === 0) {
                ctx.fillStyle =
                    "rgba(255, 255, 255, 0.035)";

                ctx.fillRect(
                    x + 5,

                    rowY - 2,

                    panelWidth - 10,

                    rowHeight,
                );
            }

            ctx.font =
                "12px Arial";

            ctx.textAlign = "left";

            ctx.fillStyle =
                "#dddddd";

            ctx.fillText(
                row.label,

                x + padding,

                rowY,

                Math.max(
                    65,

                    panelWidth - 174,
                ),
            );


            ctx.textAlign = "right";

            ctx.fillStyle =
                "#ffffff";

            ctx.fillText(
                formatWeaponInspectionValue(
                    row,
                ),

                right - 76,

                rowY,

                65,
            );


            // Highlight only actual modifiers.
            ctx.fillStyle =
                row.modified
                    ? "#86efac"
                    : "#999999";

            ctx.fillText(
                row.modifierText ?? "—",

                right,

                rowY,

                70,
            );
        }
    } finally {
        ctx.restore();
    }
}
