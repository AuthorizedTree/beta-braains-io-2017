
import {
    DEFAULT_PLAYER_FACTION,
    type PlayerFaction
} from "./player-faction.ts";

/**
 * Select the initial faction for a newly
 * allocated player spawn slot.
 *
 * Ordinary gameplay always defaults to human.
 *
 * The alternating faction assignment is
 * exclusively for controlled development tests.
 */
export function selectInitialPlayerFaction(
    spawnSlot: number,
    enableFactionTest: boolean = false
): PlayerFaction {
    if (
        !Number.isSafeInteger(spawnSlot) ||
        spawnSlot < 0
    ) {
        throw new Error(
            "Invalid player spawn slot"
        );
    }

    if (enableFactionTest !== true) {
        return DEFAULT_PLAYER_FACTION;
    }

    return spawnSlot % 2 === 0
        ? "human"
        : "zombie";
}
