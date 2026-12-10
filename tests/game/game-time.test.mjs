
import test from "node:test";
import assert from "node:assert/strict";

import {
    secondsToTicks,
    ticksToSeconds,
    remainingTicks
} from "../../src/game/game-time.ts";

test("converts seconds into simulation ticks", () => {
    assert.equal(secondsToTicks(100), 2000);
    assert.equal(secondsToTicks(13), 260);
});

test("converts simulation ticks into seconds", () => {
    assert.equal(ticksToSeconds(2000), 100);
    assert.equal(ticksToSeconds(260), 13);
});

test("supports fractional durations", () => {
    assert.equal(secondsToTicks(0.075), 2);
});

test("calculates remaining countdown ticks", () => {
    assert.equal(remainingTicks(500, 2000), 1500);
});

test("prevents negative countdowns", () => {
    assert.equal(remainingTicks(2500, 2000), 0);
});

test("supports alternative tick rates", () => {
    assert.equal(secondsToTicks(10, 60), 600);
});

test("rejects invalid durations", () => {
    assert.throws(() => secondsToTicks(-1));
    assert.throws(() => secondsToTicks(NaN));
});

test("rejects invalid tick rates", () => {
    assert.throws(() => secondsToTicks(10, 0));
    assert.throws(() => ticksToSeconds(100, -1));
});

test("rejects invalid tick counts", () => {
    assert.throws(() => ticksToSeconds(-1));
    assert.throws(() => ticksToSeconds(1.5));
});

