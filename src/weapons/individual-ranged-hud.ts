import type {
    WeaponRarityId,
} from "./weapon-rarity.ts";


export interface RangedHudPlayer {
    readonly alive: boolean;

    readonly faction: string;
}


export interface RangedHudWeapon {
    readonly instanceId: number;

    readonly weaponId: string;

    readonly rarity: WeaponRarityId;
}


export interface RangedHudAmmunition {
    readonly weaponId: string;

    readonly weaponInstanceId?: number;

    readonly magazineCapacity: number;

    readonly loadedAmmo: number;

    readonly reserveAmmo: number;

    readonly reloadStartedTick?: number | null;

    readonly reloadUntilTick?: number | null;
}


export interface IndividualRangedHudSnapshot {
    readonly instanceId: number;

    readonly weaponId: string;

    readonly rarity: WeaponRarityId;

    readonly magazineCapacity: number;

    readonly loadedAmmo: number;

    readonly reserveAmmo: number;

    readonly reloading: boolean;

    readonly reloadProgress: number | null;

    readonly reloadRemainingTicks: number;

    readonly reloadRemainingSeconds: number;
}
function isValidAmmunition(
    ammunition: RangedHudAmmunition,
): boolean {
    return (
        Number.isSafeInteger(
            ammunition.magazineCapacity,
        ) &&

        ammunition.magazineCapacity > 0 &&

        Number.isSafeInteger(
            ammunition.loadedAmmo,
        ) &&

        ammunition.loadedAmmo >= 0 &&

        ammunition.loadedAmmo <=
            ammunition.magazineCapacity &&

        Number.isSafeInteger(
            ammunition.reserveAmmo,
        ) &&

        ammunition.reserveAmmo >= 0
    );
}

/**
 * Construct a read-only representation of
 * an individual ranged weapon's HUD.
 */
export function createIndividualRangedHudSnapshot(
    player: RangedHudPlayer | undefined,

    weapon: RangedHudWeapon | undefined,

    ammunition:
        RangedHudAmmunition | undefined,

    tick: number,

    tickRate: number,

    enabled: boolean,
): IndividualRangedHudSnapshot | null {
    if (
        !enabled ||

        !player?.alive ||

        player.faction !== "human" ||

        !weapon ||

        !ammunition
    ) {
        return null;
    }

    // Prevent stale ammunition from another
    // weapon instance appearing in the HUD.
    if (
        weapon.instanceId !==
            ammunition.weaponInstanceId ||

        weapon.weaponId !==
            ammunition.weaponId
    ) {
        return null;
    }

    if (!isValidAmmunition(ammunition)) {
        return null;
    }

    if (
        !Number.isSafeInteger(tick) ||

        tick < 0 ||

        !Number.isSafeInteger(tickRate) ||

        tickRate <= 0
    ) {
        throw new RangeError(
            "Invalid ranged HUD simulation timing",
        );
    }

    const reloadStartedTick =
        ammunition.reloadStartedTick;

    const reloadUntilTick =
        ammunition.reloadUntilTick;

    let reloading = false;

    let reloadProgress: number | null = null;

    let reloadRemainingTicks = 0;

    if (
        typeof reloadStartedTick === "number" &&

        typeof reloadUntilTick === "number" &&

        Number.isSafeInteger(reloadStartedTick) &&

        Number.isSafeInteger(reloadUntilTick) &&

        reloadStartedTick >= 0 &&

        reloadUntilTick > reloadStartedTick &&

        tick >= reloadStartedTick &&

        tick < reloadUntilTick
    ) {
        reloading = true;

        const durationTicks =
            reloadUntilTick -
            reloadStartedTick;

        const elapsedTicks =
            tick -
            reloadStartedTick;

        reloadProgress =
            elapsedTicks /
            durationTicks;

        reloadRemainingTicks =
            reloadUntilTick -
            tick;
    }

    return {
        instanceId:
            weapon.instanceId,

        weaponId:
            weapon.weaponId,

        rarity:
            weapon.rarity,

        magazineCapacity:
            ammunition.magazineCapacity,

        loadedAmmo:
            ammunition.loadedAmmo,

        reserveAmmo:
            ammunition.reserveAmmo,

        reloading,

        reloadProgress,

        reloadRemainingTicks,

        reloadRemainingSeconds:
            reloadRemainingTicks /
            tickRate,
    };
}
