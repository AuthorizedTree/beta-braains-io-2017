import {
    calculateEffectiveWeaponStatistics,
} from "./weapon-effective-statistics.ts";

import {
    getWeaponModifierRange,
    decodeWeaponModifierValue,
} from "./weapon-modifier-ranges.ts";

import type {
    WeaponModifierId,
} from "./weapon-modifier-eligibility.ts";

import type {
    WeaponInstance,
} from "./weapon-instance.ts";

import type {
    WeaponRarityId,
} from "./weapon-rarity.ts";


export interface WeaponInspectionRow {
    readonly id: string;

    readonly label: string;

    readonly value: number;

    readonly unit: string;

    readonly modifierText: string | null;

    readonly modified: boolean;
}


export interface WeaponInspectionSnapshot {
    readonly instanceId: number;

    readonly weaponId:
        WeaponInstance["weaponId"];

    readonly rarity: WeaponRarityId;

    readonly category:
        "melee" | "ranged";

    readonly modifierCount: number;

    readonly rows:
        readonly WeaponInspectionRow[];
}


function formatNumber(
    value: number,
): string {
    return String(
        Number(value.toFixed(3)),
    );
}


/**
 * Format a generated modifier using
 * its actual measurement unit.
 */
export function formatWeaponInspectionModifier(
    instance: WeaponInstance,

    modifierId: WeaponModifierId,
): string | null {
    const modifier =
        instance.modifiers.find(
            entry =>
                entry.modifierId === modifierId,
        );

    if (!modifier) {
        return null;
    }

    const range =
        getWeaponModifierRange(
            modifierId,

            instance.rarity,
        );

    if (range === null) {
        throw new RangeError(
            "Missing weapon modifier range",
        );
    }

    const value =
        decodeWeaponModifierValue(
            modifierId,

            modifier.scaledValue,

            instance.rarity,
        );

    // Duration modifiers are stored in
    // milliseconds but displayed in seconds.
    if (
        modifierId === "stunDuration" ||

        modifierId === "slowDuration"
    ) {
        return `${formatNumber(value / 1000)}s`;
    }

    // Effect chance is an absolute probability,
    // not a relative multiplier.
    if (range.unit === "chancePercent") {
        return `${formatNumber(value)}%`;
    }

    const sign =
        value > 0
            ? "+"
            : "";

    if (range.unit === "percent") {
        return `${sign}${formatNumber(value)}%`;
    }

    // Flat reload modifiers use milliseconds.
    if (modifierId === "reload") {
        return `${sign}${formatNumber(value / 1000)}s`;
    }

    return `${sign}${formatNumber(value)}`;
}

function createInspectionRow(
    instance: WeaponInstance,

    id: string,

    label: string,

    value: number,

    unit = "",

    modifierId?: WeaponModifierId,

    fallbackText: string | null = null,
): WeaponInspectionRow {
    const modifierText =
        modifierId !== undefined
            ? formatWeaponInspectionModifier(
                instance,

                modifierId,
            )
            : null;

    return {
        id,

        label,

        value,

        unit,

        modified:
            modifierText !== null,

        modifierText:
            modifierText ?? fallbackText,
    };
}


/**
 * Construct a serializable inspection snapshot
 * for any individual weapon instance.
 *
 * This function does not require the weapon
 * to be equipped by a player.
 */
export function createWeaponInspectionSnapshot(
    instance: WeaponInstance,
): WeaponInspectionSnapshot {
    const statistics =
        calculateEffectiveWeaponStatistics(
            instance,
        );

    const rows:
        WeaponInspectionRow[] = [];


    function addRow(
        id: string,

        label: string,

        value: number,

        unit = "",

        modifierId?: WeaponModifierId,

        fallbackText: string | null = null,
    ): void {
        rows.push(
            createInspectionRow(
                instance,

                id,

                label,

                value,

                unit,

                modifierId,

                fallbackText,
            ),
        );
    }


    if (statistics.category === "melee") {
        addRow(
            "height",

            "Height bonus",

            statistics.heightBonus,

            "%",

            "height",
        );

        addRow(
            "effectiveLength",

            "Effective length",

            statistics.effectiveLength,
        );

        addRow(
            "width",

            "Width",

            statistics.width,
        );

        addRow(
            "pushingSpeed",

            "Pushing speed",

            statistics.pushingSpeed,
        );
    } else {
        addRow(
            "bulletForce",

            "Bullet force",

            statistics.knockbackSpeed,

            "",

            "bulletForce",
        );

        addRow(
            "magazine",

            "Magazine",

            statistics.magazineCapacity,

            "",

            "magazine",
        );

        addRow(
            "ammoTotal",

            "Starting reserve",

            statistics.startingReserveAmmo,

            "",

            "ammoTotal",
        );

        addRow(
            "reload",

            "Reload duration",

            statistics.reloadSeconds,

            "s",

            "reload",
        );

        addRow(
            "fireRate",

            "Fire rate",

            statistics.fireRateRoundsPerSecond,

            "/s",

            "fireRate",
        );

        addRow(
            "range",

            "Range",

            statistics.range,

            "",

            "range",
        );

        addRow(
            "recoil",

            "Recoil speed",

            statistics.recoilSpeed,

            "",

            "recoil",
        );
    }


    // Statistics shared by both categories.
    addRow(
        "speed",

        "Speed bonus",

        statistics.speedBonus,

        "",

        "speed",
    );

    addRow(
        "stamina",

        "Stamina bonus",

        statistics.staminaBonus,

        "",

        "stamina",
    );

    addRow(
        "stunChance",

        "Stun chance",

        statistics.stunChancePercent,

        "%",

        "stunChance",
    );

    addRow(
        "stunDuration",

        "Stun duration",

        statistics.stunDurationSeconds,

        "s",

        "stunDuration",

        statistics.stunChancePercent > 0
            ? "Default"
            : null,
    );

    addRow(
        "slowChance",

        "Slow chance",

        statistics.slowChancePercent,

        "%",

        "slowChance",
    );

    addRow(
        "slowDuration",

        "Slow duration",

        statistics.slowDurationSeconds,

        "s",

        "slowDuration",

        statistics.slowChancePercent > 0
            ? "Default"
            : null,
    );


    return {
        instanceId:
            instance.instanceId,

        weaponId:
            instance.weaponId,

        rarity:
            instance.rarity,

        category:
            statistics.category,

        modifierCount:
            instance.modifiers.length,

        rows,
    };
}
