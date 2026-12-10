import {
    drawFortressOverlay
} from "./world-overlay";

import {
    loadMapManifest,
    loadMap
} from "./map-loader";

import {
    createMapCanvas
} from "./map-renderer";

export async function startMapPreview(): Promise<void> {
    document.body.replaceChildren();

    Object.assign(document.body.style, {
        background: "#161b22",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
        padding: "20px",
        margin: "0",
        display: "block",
        overflow: "auto"
    });

    const heading = document.createElement("h1");
    heading.textContent = "Braains.io — Map Preview";

    const selector = document.createElement("select");

    Object.assign(selector.style, {
        padding: "10px",
        fontSize: "16px",
        marginBottom: "15px"
    });

    const status = document.createElement("p");
    const coordinates = document.createElement("p");
    const container = document.createElement("div");

    document.body.append(
        heading,
        selector,
        status,
        coordinates,
        container
    );

    const manifest = await loadMapManifest();

    for (const definition of manifest) {
        const option = document.createElement("option");

        option.value = definition.id;

        option.textContent =
            definition.name +
            (definition.provisional ? " (Provisional)" : "");

        selector.appendChild(option);
    }

    async function showMap(id: string): Promise<void> {
        const definition = manifest.find(
            entry => entry.id === id
        );

        if (!definition) {
            return;
        }

        selector.disabled = true;
        status.textContent = "Loading map...";
        coordinates.textContent = "";

        try {
            const map = await loadMap(definition);
            const canvas = createMapCanvas(map);

            if (definition.id === "fortress-v1") {
                const context = canvas.getContext("2d");

                if (context) {
                    drawFortressOverlay(context);
                }
            }

            Object.assign(canvas.style, {
                position: "static",
                display: "block",
                width: "auto",
                height: "auto",
                maxWidth: "100%",
                maxHeight: "70vh",
                imageRendering: "pixelated",
                cursor: "crosshair"
            });

            container.replaceChildren(canvas);

            status.textContent =
                `${map.definition.name} | ` +
                `${map.data.width} × ${map.data.height} tiles | ` +
                `${map.pixelWidth} × ${map.pixelHeight} pixels`;

            canvas.addEventListener("mousemove", event => {
                const rect = canvas.getBoundingClientRect();

                const worldX = Math.floor(
                    (event.clientX - rect.left) *
                    canvas.width / rect.width
                );

                const worldY = Math.floor(
                    (event.clientY - rect.top) *
                    canvas.height / rect.height
                );

                const tileX = Math.floor(
                    worldX / map.data.tilewidth
                );

                const tileY = Math.floor(
                    worldY / map.data.tileheight
                );

                coordinates.textContent =
                    `World: (${worldX}, ${worldY}) | ` +
                    `Tile: (${tileX}, ${tileY})`;
            });

        } catch (error) {
            status.textContent =
                `Map loading failed: ${String(error)}`;

            console.error(error);
        } finally {
            selector.disabled = false;
        }
    }

    selector.addEventListener("change", () => {
        void showMap(selector.value);
    });

    selector.value = "fortress-v1";

    await showMap(selector.value);
}
