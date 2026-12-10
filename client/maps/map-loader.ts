
import type {
    GameMap,
    MapDefinition,
    LoadedMap
} from "./types";

const MAP_DIRECTORY = "assets/maps/";

async function fetchJson<T>(url: string): Promise<T> {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Failed to load ${url}: HTTP ${response.status}`
        );
    }

    return await response.json() as T;
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve(image);

        image.onerror = () => {
            reject(new Error(`Failed to load image: ${url}`));
        };

        image.src = url;
    });
}

export async function loadMapManifest():
    Promise<MapDefinition[]> {

    return fetchJson<MapDefinition[]>(
        `${MAP_DIRECTORY}manifest.json`
    );
}

export async function loadMap(
    definition: MapDefinition
): Promise<LoadedMap> {
    const mapUrl = new URL(
        `${MAP_DIRECTORY}${definition.file}`,
        document.baseURI
    );

    const data = await fetchJson<GameMap>(mapUrl.href);

    if (data.orientation !== "orthogonal") {
        throw new Error("Unsupported map orientation");
    }

    const tilesets = await Promise.all(
        data.tilesets.map(async tileset => {
            const imageUrl = new URL(
                tileset.image,
                mapUrl
            );

            const texture = await loadImage(imageUrl.href);

            if (
                texture.naturalWidth !== tileset.imagewidth ||
                texture.naturalHeight !== tileset.imageheight
            ) {
                throw new Error(
                    `Unexpected image dimensions: ${tileset.name}`
                );
            }

            return {
                ...tileset,
                texture
            };
        })
    );

    return {
        definition,
        data,
        tilesets,
        pixelWidth: data.width * data.tilewidth,
        pixelHeight: data.height * data.tileheight
    };
}
