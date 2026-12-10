import type {
    PlayerState
} from "../players/player-state";

export interface GameState {
    mapId: string;
    tick: number;
    players: Record<string, PlayerState>;
}

export function createGameState(
    mapId: string
): GameState {
    return {
        mapId,
        tick: 0,
        players: {}
    };
}
