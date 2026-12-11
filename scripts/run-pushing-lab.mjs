import {
    getTwoHousesPhysicsProfile
} from "../src/environment/object-physics-profiles.ts";

import {
    createServer
} from "node:http";

import {
    readFileSync
} from "node:fs";

import {
    createPushingLab
} from "./lib/pushing-lab.mjs";

const HOST = "127.0.0.1";
const PORT = 8790;

const ORIGIN = `http://${HOST}:${PORT}`;

const html = readFileSync(
    new URL(
        "./lib/pushing-lab.html",
        import.meta.url
    ),
    "utf8"
);

function createLab(gid = 129) {
    return createPushingLab({
        cratePositions: [
            { x: 360, y: 300, gid },
            { x: 445, y: 300, gid: 129 }
        ]
    });
}

let lab = createLab();

function sendJSON(
    response,
    status,
    data
) {
    response.writeHead(status, {
        "Content-Type":
            "application/json; charset=utf-8",

        "Cache-Control": "no-store"
    });

    response.end(
        JSON.stringify(data)
    );
}

const server = createServer(
    async (request, response) => {
        try {
            if (
                request.method === "GET" &&
                request.url === "/"
            ) {
                response.writeHead(200, {
                    "Content-Type":
                        "text/html; charset=utf-8",

                    "Cache-Control": "no-store"
                });

                response.end(html);
                return;
            }

            if (
                request.method === "GET" &&
                request.url === "/state"
            ) {
                sendJSON(
                    response,
                    200,
                    lab.snapshot()
                );

                return;
            }

            if (
                request.method === "POST" &&
                request.url === "/tick"
            ) {
                // Accept only local laboratory requests.
                if (
                    request.headers.origin &&
                    request.headers.origin !== ORIGIN
                ) {
                    sendJSON(response, 403, {
                        error: "Invalid request origin"
                    });

                    return;
                }

                if (
                    request.headers["content-type"] !==
                    "application/json"
                ) {
                    sendJSON(response, 415, {
                        error: "Expected JSON input"
                    });

                    return;
                }

                let body = "";

                for await (const chunk of request) {
                    body += chunk.toString();

                    if (body.length > 1024) {
                        sendJSON(response, 413, {
                            error: "Input is too large"
                        });

                        return;
                    }
                }

                const input = JSON.parse(body);

                if (input.reset === true) {
                    const gid = input.gid ?? 129;

                    if (
                        !Number.isSafeInteger(gid) ||
                        !getTwoHousesPhysicsProfile(gid)
                    ) {
                        sendJSON(response, 400, {
                            error: "Invalid laboratory object GID"
                        });

                        return;
                    }

                    lab = createLab(gid);
                } else {
                    const move = input.move;

                    if (
                        !Array.isArray(move) ||
                        move.length !== 2 ||
                        !move.every(value =>
                            Number.isInteger(value) &&
                            value >= -127 &&
                            value <= 127
                        )
                    ) {
                        sendJSON(response, 400, {
                            error: "Invalid movement input"
                        });

                        return;
                    }

                    lab.step([move]);
                }

                sendJSON(
                    response,
                    200,
                    lab.snapshot()
                );

                return;
            }

            sendJSON(response, 404, {
                error: "Not found"
            });
        } catch (error) {
            console.error(error);

            if (!response.headersSent) {
                sendJSON(response, 500, {
                    error: "Laboratory request failed"
                });
            } else {
                response.end();
            }
        }
    }
);

server.listen(PORT, HOST, () => {
    console.log("");
    console.log("Environmental Physics Laboratory");
    console.log("--------------------------------");
    console.log(`Open ${ORIGIN}/`);
    console.log("Press Ctrl+C to stop");
});
