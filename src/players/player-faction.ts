
/**
 * Supported playable factions.
 *
 * Keep these values stable because they may
 * appear in synchronized multiplayer state.
 */
export const PLAYER_FACTIONS = Object.freeze(
    ["human", "zombie"] as const
);

/**
 * A player's current gameplay faction.
 */
export type PlayerFaction =
    typeof PLAYER_FACTIONS[number];

/**
 * Newly connected players enter
 * Fortress as humans.
 */
export const DEFAULT_PLAYER_FACTION:
    PlayerFaction = "human";

/**
 * Determine whether an unknown value
 * represents a supported player faction.
 */
export function isPlayerFaction(
    value: unknown
): value is PlayerFaction {
    return (
        value === "human" ||
        value === "zombie"
    );
}

/**
 * Reject unsupported faction values.
 */
export function assertPlayerFaction(
    value: unknown
): asserts value is PlayerFaction {
    if (!isPlayerFaction(value)) {
        throw new Error(
            "Invalid player faction"
        );
    }
}
