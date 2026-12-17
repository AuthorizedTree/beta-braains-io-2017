export const MAP_REGISTRY = [
    {
        id: "fortress-v1",
        name: "Fortress",
        role: "lobby",
        source: "Fortress_mapver1.json",
        output: "fortress-v1.json",
        status: "provisional",
        tilesets: [
            "fortress-v1/tilesheet.png",
            "fortress-v1/1x8.png",
            "fortress-v1/2x3.png",
            "fortress-v1/3x4.png",
            "fortress-v1/1x3.png"
        ]
    },
    {
        id: "two-houses",
        name: "Two Houses",
        role: "destination",
        source: "Two_Houses_Old_map.json",
        output: "two-houses.json",
        status: "ready",
        tilesets: ["two-houses.png"]
    },
    {
        id: "lab-escape",
        name: "Lab Escape",
        role: "destination",
        source: "Lab_Escape_map.json",
        output: "lab-escape.json",
        status: "ready",
        tilesets: ["lab-escape.png"]
    },
    {
        id: "halloween",
        name: "Halloween",
        role: "destination",
        source: "Halloween_map.json",
        output: "halloween.json",
        status: "needs-repair",
        tilesets: ["halloween.png"]
    },
    {
        id: "christmas-town",
        name: "Christmas Town",
        role: "destination",
        source: "Christmas_Town_map.json",
        output: "christmas-town.json",
        status: "needs-repair",
        repair: "trim-zero-tail",
        tilesets: ["christmas-town.png"]
    },
    {
        id: "fortress-v2",

        name: "Fortress V2",

        role: "lobby",

        source: "Fortess_mapver2.json",

        output: "fortress-v2.json",

        status: "provisional",

        tilesets: [
            "fortress-v2/tilesheet.png",
        ],
    },
];

export const DEFAULT_LOBBY_ID = "fortress-v2";

export function getMapDefinition(id) {
    return MAP_REGISTRY.find(map => map.id === id);
}

export function getDestinationMaps() {
    return MAP_REGISTRY.filter(
        map => map.role === "destination"
    );
}

export function getDefaultLobby() {
    return getMapDefinition(DEFAULT_LOBBY_ID);
}
