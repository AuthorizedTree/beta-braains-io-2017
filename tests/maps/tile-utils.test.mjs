
import test from "node:test";
import assert from "node:assert/strict";

import {
    decodeGid,
    resolveTileset,
    getTileSourceRect
} from "../../scripts/tile-utils.mjs";

const tilesets = [
    {
        name: "tilesheet",
        firstgid: 1,
        tilecount: 1404,
        columns: 27,
        tilewidth: 64,
        tileheight: 64,
        margin: 0,
        spacing: 0
    },
    {
        name: "1x8",
        firstgid: 1405,
        tilecount: 1,
        columns: 1,
        tilewidth: 448,
        tileheight: 64,
        margin: 0,
        spacing: 0
    }
];

test("decodes an ordinary GID", () => {
    const result = decodeGid(129);

    assert.equal(result.gid, 129);
    assert.equal(result.flipHorizontal, false);
    assert.equal(result.flipVertical, false);
    assert.equal(result.flipDiagonal, false);
});

test("decodes a historical Fortress transformed tile", () => {
    const result = decodeGid(2684355965);

    assert.equal(result.gid, 1405);
    assert.equal(result.flipHorizontal, true);
    assert.equal(result.flipVertical, false);
    assert.equal(result.flipDiagonal, true);
});

test("decodes vertical flip", () => {
    const result = decodeGid(0x40000001);

    assert.equal(result.gid, 1);
    assert.equal(result.flipVertical, true);
});

test("clears the fourth transformation flag", () => {
    const result = decodeGid(0x10000001);

    assert.equal(result.gid, 1);
    assert.equal(result.rotateHex120, true);
});

test("resolves a primary tileset tile", () => {
    const result = resolveTileset(129, tilesets);

    assert.equal(result.tileset.name, "tilesheet");
    assert.equal(result.localId, 128);
});

test("resolves a supplemental tileset tile", () => {
    const result = resolveTileset(1405, tilesets);

    assert.equal(result.tileset.name, "1x8");
    assert.equal(result.localId, 0);
});

test("calculates tile source coordinates", () => {
    const result = getTileSourceRect(129, tilesets);

    assert.equal(result.sourceX, 1280);
    assert.equal(result.sourceY, 256);
    assert.equal(result.sourceWidth, 64);
    assert.equal(result.sourceHeight, 64);
});

test("supports nonuniform tile dimensions", () => {
    const result = getTileSourceRect(1405, tilesets);

    assert.equal(result.sourceWidth, 448);
    assert.equal(result.sourceHeight, 64);
});

test("returns null for empty tiles", () => {
    assert.equal(resolveTileset(0, tilesets), null);
});

test("rejects an unknown GID", () => {
    assert.throws(
        () => resolveTileset(9999, tilesets),
        /No tileset contains GID/
    );
});

test("rejects negative raw GIDs", () => {
    assert.throws(() => decodeGid(-1));
});

test("rejects out-of-range raw GIDs", () => {
    assert.throws(() => decodeGid(0x100000000));
});
