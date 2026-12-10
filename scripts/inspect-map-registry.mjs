import {
    MAP_REGISTRY,
    getDefaultLobby,
    getDestinationMaps
} from "./map-registry.mjs";

console.table(
    MAP_REGISTRY.map(map => ({
        ID: map.id,
        Name: map.name,
        Role: map.role,
        Status: map.status,
        Tilesets: map.tilesets.length
    }))
);

console.log("\nDefault lobby:");
console.log(getDefaultLobby().name);

console.log("\nGameplay destinations:");

for (const map of getDestinationMaps()) {
    console.log(`- ${map.name}`);
}