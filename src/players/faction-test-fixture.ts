
import {
    DEFAULT_PLAYER_FACTION,
    type PlayerFaction
} from "./player-faction.ts";

import type {
    PlayerCharacterType
} from "./character-type.ts";

/**
 * Select the initial faction for a newly
 * allocated player spawn slot.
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

/**
 * Select a character variant for controlled
 * multiplayer development testing.
 */
export function selectInitialCharacterType(
    spawnSlot: number,
    enableFactionTest: boolean = false
): PlayerCharacterType {
    const faction = selectInitialPlayerFaction(
        spawnSlot,
        enableFactionTest
    );

    if (faction === "human") {
        return "human";
    }

    const variantIndex =
        Math.floor(spawnSlot / 2) % 3;

    switch (variantIndex) {
        case 0:
            return "red-zombie";

        case 1:
            return "green-zombie";

        case 2:
            return "purple-zombie";

        default:
            throw new Error(
                "Invalid zombie variant index"
            );
    }
}
