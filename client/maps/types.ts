
export interface Tileset {
    name: string;
    firstgid: number;
    tilecount: number;
    columns: number;
    tilewidth: number;
    tileheight: number;
    image: string;
    imagewidth: number;
    imageheight: number;
    margin?: number;
    spacing?: number;
}

export interface MapObject {
    id: number;
    gid?: number;
    name?: string;
    type?: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
    visible?: boolean;
}

interface BaseLayer {
    name: string;
    visible?: boolean;
    opacity?: number;
    x?: number;
    y?: number;
    offsetx?: number;
    offsety?: number;
}

export interface TileLayer extends BaseLayer {
    type: "tilelayer";
    width: number;
    height: number;
    data: number[];
}

export interface ObjectLayer extends BaseLayer {
    type: "objectgroup";
    draworder?: string;
    objects: MapObject[];
}

export type MapLayer = TileLayer | ObjectLayer;

export interface GameMap {
    width: number;
    height: number;
    tilewidth: number;
    tileheight: number;
    orientation: string;
    layers: MapLayer[];
    tilesets: Tileset[];
}

export interface MapDefinition {
    id: string;
    name: string;
    role: "lobby" | "destination" | "archive";
    file: string;
    provisional: boolean;
}

export interface LoadedTileset extends Tileset {
    texture: HTMLImageElement;
}

export interface LoadedMap {
    definition: MapDefinition;
    data: GameMap;
    tilesets: LoadedTileset[];
    pixelWidth: number;
    pixelHeight: number;
}
