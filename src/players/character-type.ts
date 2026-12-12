import type {
    PlayerFaction
} from "./player-faction.ts";

export const PLAYER_CHARACTER_TYPES = Object.freeze(
    [
        "human",
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ] as const
);

export type PlayerCharacterType =
    typeof PLAYER_CHARACTER_TYPES[number];

export const DEFAULT_PLAYER_CHARACTER_TYPE:
    PlayerCharacterType = "human";

export function isPlayerCharacterType(
    value: unknown
): value is PlayerCharacterType {
    return (
        value === "human" ||
        value === "red-zombie" ||
        value === "green-zombie" ||
        value === "purple-zombie"
    );
}

export function getCharacterFaction(
    characterType: unknown
): PlayerFaction {
    if (!isPlayerCharacterType(characterType)) {
        throw new Error(
            "Invalid player character type"
        );
    }

    return characterType === "human"
        ? "human"
        : "zombie";
}