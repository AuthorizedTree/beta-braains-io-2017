
async function start(): Promise<void> {
    const parameters = new URLSearchParams(
        window.location.search
    );

    if (parameters.get("mapPreview") === "1") {
        const { startMapPreview } = await import(
            "./maps/map-preview"
        );

        await startMapPreview();
        return;
    }

    // Preserve the existing Modd.io legacy template.
    await import("./template-main");
}

void start().catch(error => {
    console.error("Failed to start client:", error);

    const message = document.createElement("pre");

    message.textContent =
        `Failed to start client: ${String(error)}`;

    document.body.appendChild(message);
});
