
import {
    mkdirSync,
    writeFileSync
} from "node:fs";

import {
    TWO_HOUSES_OBJECT_DEFINITIONS
} from "../src/environment/object-registry.ts";

const cards =
    TWO_HOUSES_OBJECT_DEFINITIONS.map(
        definition => {
            const sprite = definition.sprite;

            return `
                <article class="object">
                    <div
                        class="sprite"
                        style="
                            background-position:
                                -${sprite.sourceX * 2}px
                                -${sprite.sourceY * 2}px;
                        "
                    ></div>

                    <h2>GID ${definition.gid}</h2>

                    <p>${definition.name}</p>

                    <small>
                        X: ${sprite.sourceX},
                        Y: ${sprite.sourceY}
                    </small>
                </article>
            `;
        }
    ).join("");

const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
    >

    <title>Two Houses Object Catalog</title>

    <style>
        * {
            box-sizing: border-box;
        }

        body {
            background: #161b22;
            color: #e6edf3;
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 32px;
        }

        h1 {
            margin-top: 0;
        }

        .catalog {
            display: grid;
            grid-template-columns:
                repeat(auto-fit, minmax(180px, 1fr));
            gap: 16px;
            max-width: 1200px;
        }

        .object {
            background: #21262d;
            border: 1px solid #30363d;
            border-radius: 8px;
            padding: 16px;
            text-align: center;
        }

        .sprite {
            width: 128px;
            height: 128px;
            margin: 0 auto;

            background-color: #528b63;

            background-image:
                url("../assets/tilesets/two-houses.png");

            background-repeat: no-repeat;

            background-size: 3456px 2560px;

            image-rendering: pixelated;
        }

        h2 {
            font-size: 16px;
        }

        p, small {
            color: #a8b3c2;
        }
    </style>
</head>

<body>
    <h1>Two Houses Environmental Objects</h1>

    <p>
        Recovered historical dynamic object graphics.
        Displayed at 2x source resolution.
    </p>

    <section class="catalog">
        ${cards}
    </section>
</body>
</html>
`;

mkdirSync(".moddio", {
    recursive: true
});

writeFileSync(
    ".moddio/environment-object-catalog.html",
    html,
    "utf8"
);

console.log(
    "Catalog: .moddio/environment-object-catalog.html"
);
