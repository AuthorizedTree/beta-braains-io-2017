
export function repairChristmasTown(map) {
    if (map.width !== 35 || map.height !== 56) {
        throw new Error("Unexpected Christmas Town dimensions");
    }

    const repairs = [];

    for (const layer of map.layers) {
        if (layer.type !== "tilelayer") {
            continue;
        }

        if (
            layer.width !== map.width ||
            layer.height !== map.height
        ) {
            throw new Error(
                `${layer.name}: unexpected dimensions`
            );
        }

        const expected = layer.width * layer.height;
        const actual = layer.data.length;

        if (actual === expected) {
            continue;
        }

        if (actual !== expected + 385) {
            throw new Error(
                `${layer.name}: unexpected tile count`
            );
        }

        const excess = layer.data.slice(expected);

        if (!excess.every(tile => tile === 0)) {
            throw new Error(
                `${layer.name}: excess tiles contain map data`
            );
        }

        layer.data = layer.data.slice(0, expected);

        repairs.push({
            layer: layer.name,
            before: actual,
            after: expected,
            removed: excess.length
        });
    }

    return repairs;
}
