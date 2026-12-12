import {
    DEFAULT_PLAYER_CHARACTER_TYPE,
    getCharacterFaction,
    type PlayerCharacterType
} from "./character-type.ts";

import {
    DEFAULT_PLAYER_FACTION,
    type PlayerFaction
} from "./player-faction.ts";

import {
    getCharacterDefinition
} from "./character-registry.ts";

/**
 * Decoded multiplayer input received from
 * the Modd.io input protocol.
 */
export interface PlayerInput {
    move: [number, number];

    aim: number;

    mousePress: [number, number];

    buttons: {
        boost: boolean;
        fire: boolean;
        secondary: boolean;
    };
}

export interface PlayerState {
    body: number;

    spawnSlot: number;

    move: [number, number];

    // Encoded unsigned 16-bit aiming direction.
    aim: number;

    // Mouse button held states.
    fireHeld: boolean;
    secondaryHeld: boolean;

    // Mouse press sequence counters.
    firePress: number;
    secondaryPress: number;

    health: number;
    stamina: number;

    faction: PlayerFaction;

    characterType: PlayerCharacterType;

    alive: boolean;
}


export function createPlayerState(
    body: number,
    spawnSlot: number,
    health: number,
    stamina: number
): PlayerState {
    return {
        body,
        spawnSlot,

        move: [0, 0],

        aim: 0,

        fireHeld: false,
        secondaryHeld: false,

        firePress: 0,
        secondaryPress: 0,

        health,
        stamina,

        faction: DEFAULT_PLAYER_FACTION,

        characterType: DEFAULT_PLAYER_CHARACTER_TYPE,

        alive: true
    };
}

/**
 * Initialize an authoritative player using
 * the registered configuration for its faction.
 */
export function createFactionPlayerState(
    body: number,
    spawnSlot: number,
    faction: PlayerFaction = DEFAULT_PLAYER_FACTION
): PlayerState {
    const definition =
        getCharacterDefinition(faction);

    const player = createPlayerState(
        body,
        spawnSlot,
        definition.maxHealth,
        definition.maxStamina
    );

    player.faction = definition.faction;

    player.characterType =
        faction === "human"
            ? "human"
            : "red-zombie";

    return player;
}

/**
 * Initialize a specific human or zombie character.
 */
export function createCharacterPlayerState(
    body: number,
    spawnSlot: number,
    characterType: PlayerCharacterType
): PlayerState {
    const faction =
        getCharacterFaction(characterType);

    const player = createFactionPlayerState(
        body,
        spawnSlot,
        faction
    );

    player.characterType = characterType;

    return player;
}

export function decodeMovement(
    rawX: number,
    rawY: number
): [number, number] {
    const x = Math.max(
        -127,
        Math.min(127, rawX)
    ) / 127;

    const y = Math.max(
        -127,
        Math.min(127, rawY)
    ) / 127;

    const lengthSquared = x * x + y * y;

    // Prevent diagonal movement from being faster.
    if (lengthSquared > 1) {
        const length = Math.sqrt(lengthSquared);

        return [
            x / length,
            y / length
        ];
    }

    return [x, y];
}

/**
 * Applies decoded multiplayer input to
 * an active player's authoritative state.
 */
export function applyPlayerInput(
    player: PlayerState | undefined,
    input: PlayerInput
): void {
    if (!player || !player.alive) {
        return;
    }

    // Decode and normalize movement.
    player.move = decodeMovement(
        input.move[0],
        input.move[1]
    );

    // Independent mouse aiming.
    player.aim = input.aim;

    // Current held mouse button states.
    player.fireHeld = input.buttons.fire;

    player.secondaryHeld =
        input.buttons.secondary;

    // Latest mouse press sequences.
    player.firePress = input.mousePress[0];

    player.secondaryPress = input.mousePress[1];
}
