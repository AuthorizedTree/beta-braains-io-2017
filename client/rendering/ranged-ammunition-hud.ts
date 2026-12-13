import {
    isRangedWeaponId,

    type RangedWeaponId

} from "../../src/weapons/ranged-definitions.ts";

import type {
    RangedAmmunitionState
} from "../../src/weapons/ranged-ammunition-state.ts";

import type {
    PlayerState
} from "../../src/players/player-state.ts";

/**
 * Historical weapon names displayed
 * in the bottom-right ammunition HUD.
 */
export const RANGED_HUD_WEAPON_NAMES:
    Readonly<Record<RangedWeaponId, string>> =
    Object.freeze({
        glock: "Glock",

        shotgun: "Shotgun",

        ak47: "AK-47",

        uzi: "Uzi",

        minigun: "Minigun",

        sniper: "Sniper Rifle",

        "potato-gun": "Potato Gun"
    });

/**
 * Appearance of the historical
 * bottom-right ammunition display.
 */
export const RANGED_AMMUNITION_HUD_CONFIG =
    Object.freeze({
        fontSize: 20,

        fontFamily: "Arial, sans-serif",

        marginRight: 10,

        marginBottom: 10,

        paddingX: 8,

        paddingY: 6,

        backgroundColor:
            "rgba(0, 0, 0, 0.60)",

        textColor: "#ffffff"
    });

/**
 * Build ammunition HUD text from
 * the local player's synchronized state.
 *
 * Returns null when the HUD should
 * not be visible.
 */
export function getRangedAmmunitionHudText(
    player: Pick<
        PlayerState,
        "body" | "alive" | "faction"
    > | undefined,

    weaponId: unknown,

    ammunitionState:
        Readonly<RangedAmmunitionState> | undefined

): string | null {
    // Only active human players may
    // display ranged weapon ammunition.
    if (
        !player ||
        !player.alive ||
        player.faction !== "human" ||
        !isRangedWeaponId(weaponId)
    ) {
        return null;
    }

    // Select only the local player's
    // ammunition using their body ID.
    const ammunition =
        ammunitionState?.[player.body];

    if (
        !ammunition ||
        ammunition.weaponId !== weaponId
    ) {
        return null;
    }

    // Validate synchronized ammunition data.
    //
    // The client may interpolate numerical
    // values between authoritative ticks.
    if (
        !Number.isSafeInteger(
            ammunition.magazineCapacity
        ) ||
        ammunition.magazineCapacity <= 0 ||
        !Number.isFinite(
            ammunition.loadedAmmo
        ) ||
        ammunition.loadedAmmo < 0 ||
        ammunition.loadedAmmo >
            ammunition.magazineCapacity ||
        !Number.isFinite(
            ammunition.reserveAmmo
        ) ||
        ammunition.reserveAmmo < 0 ||
        ammunition.reserveAmmo >
            Number.MAX_SAFE_INTEGER
    ) {
        return null;
    }

    const weaponName =
    RANGED_HUD_WEAPON_NAMES[weaponId];

    // Round interpolated ammunition values
    // for display without modifying state.
    const displayedLoadedAmmo =
        Math.round(ammunition.loadedAmmo);

    const displayedReserveAmmo =
        Math.round(ammunition.reserveAmmo);

    return (
        `${weaponName} ` +
        `${displayedLoadedAmmo} / ` +
        `${displayedReserveAmmo}`
    );
}

/**
 * Draw ammunition in screen space.
 *
 * Call this after restoring the
 * world-space camera transformation.
 */
export function drawRangedAmmunitionHud(
    ctx: CanvasRenderingContext2D,

    text: string | null,

    viewportWidth: number,

    viewportHeight: number

): void {
    if (
        !text ||
        !Number.isFinite(viewportWidth) ||
        !Number.isFinite(viewportHeight) ||
        viewportWidth <= 0 ||
        viewportHeight <= 0
    ) {
        return;
    }

    const config =
        RANGED_AMMUNITION_HUD_CONFIG;

    const availableWidth =
        viewportWidth -
        config.marginRight * 2 -
        config.paddingX * 2;

    const panelHeight =
        config.fontSize +
        config.paddingY * 2;

    if (
        availableWidth <= 0 ||
        viewportHeight <
            panelHeight + config.marginBottom
    ) {
        return;
    }

    ctx.save();

    ctx.font =
        `${config.fontSize}px ` +
        config.fontFamily;

    ctx.textAlign = "right";

    ctx.textBaseline = "middle";

    const textWidth = Math.min(
        ctx.measureText(text).width,

        availableWidth
    );

    const panelWidth =
        textWidth + config.paddingX * 2;

    const right =
        viewportWidth -
        config.marginRight;

    const bottom =
        viewportHeight -
        config.marginBottom;

    const left =
        right - panelWidth;

    const top =
        bottom - panelHeight;

    // Translucent historical background.
    ctx.fillStyle =
        config.backgroundColor;

    ctx.fillRect(
        left,

        top,

        panelWidth,

        panelHeight
    );

    // Right-aligned ammunition text.
    ctx.fillStyle =
        config.textColor;

    ctx.fillText(
        text,

        right - config.paddingX,

        top + panelHeight / 2,

        availableWidth
    );

    ctx.restore();
}