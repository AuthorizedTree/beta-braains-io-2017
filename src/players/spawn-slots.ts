
interface SpawnPoint {
    readonly x: number;
    readonly y: number;
}

export function buildFortressSpawnSlots(
    anchors: readonly SpawnPoint[],
    tileSize = 64
): SpawnPoint[] {
    const slots: SpawnPoint[] = anchors.map(
        point => ({
            x: point.x,
            y: point.y
        })
    );

    for (let row = 28; row <= 31; row++) {
        for (let column = 21; column <= 28; column++) {
            const point = {
                x: column * tileSize + tileSize / 2,
                y: row * tileSize + tileSize / 2
            };

            const exists = slots.some(existing =>
                existing.x === point.x &&
                existing.y === point.y
            );

            if (!exists) {
                slots.push(point);
            }
        }
    }

    return slots;
}

export function findFreeSpawnSlot(
    players: readonly {
        spawnSlot: number;
    }[],
    capacity: number
): number {
    const occupied = new Set(
        players.map(player => player.spawnSlot)
    );

    for (let slot = 0; slot < capacity; slot++) {
        if (!occupied.has(slot)) {
            return slot;
        }
    }

    return -1;
}
