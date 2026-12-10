
/**
 * Beta Braains.io 2017
 *
 * Combines independent input systems into
 * a single multiplayer input object.
 */

import type {
    PlayerInput
} from "../../src/players/player-state";

import type {
    MouseInputSnapshot
} from "./mouse-buttons";

export function buildPlayerInput(
    movement: readonly [number, number],
    aim: number,
    mouse: MouseInputSnapshot
): PlayerInput {
    const [mx, my] = movement;

    return {
        // Encode keyboard movement.
        move: [
            mx * 127,
            my * 127
        ],

        // Preserve the encoded aiming direction.
        aim,

        // Copy mouse press sequences.
        mousePress: [
            mouse.presses[0],
            mouse.presses[1]
        ],

        // Current held button states.
        buttons: {
            boost: false,
            fire: mouse.fire,
            secondary: mouse.secondary
        }
    };
}
