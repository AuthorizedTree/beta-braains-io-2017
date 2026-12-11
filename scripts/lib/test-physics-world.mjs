
import pl from "planck-js";

/**
 * Standalone physics world for environmental
 * tests and historical placement validation.
 */
export function createTestPhysicsWorld() {
    const rawWorld = pl.World(
        pl.Vec2(0, 0)
    );

    let nextId = 1;

    const idsByBody = new Map();

    const bodiesById = new Map();

    const world = {
        createBody(options) {
            const body =
                rawWorld.createBody(options);

            const id = nextId++;

            idsByBody.set(body, id);

            bodiesById.set(id, body);

            return body;
        },

        destroyBody(body) {
            const id = idsByBody.get(body);

            const result =
                rawWorld.destroyBody(body);

            idsByBody.delete(body);

            if (id !== undefined) {
                bodiesById.delete(id);
            }

            return result;
        },

        idOf(body) {
            const id = idsByBody.get(body);

            if (id === undefined) {
                throw new Error(
                    "Unknown test physics body"
                );
            }

            return id;
        },

        bodyOf(id) {
            return bodiesById.get(id);
        },

        step(
            dt = 1 / 20,
            velocityIterations = 8,
            positionIterations = 3
        ) {
            rawWorld.step(
                dt,
                velocityIterations,
                positionIterations
            );
        },

        getBodyCount() {
            return rawWorld.getBodyCount();
        }
    };

    return {
        world,

        geometry: pl,

        rawWorld
    };
}
