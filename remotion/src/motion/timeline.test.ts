import assert from "node:assert/strict";
import { test } from "node:test";
import { arrival, edges, swapAlpha, track, wipeInset } from "./timeline";

const FPS = 24;
const window = { startFrame: 10, endFrame: 60, totalFrames: 100 };

test("edges is hidden before the start and fully in after the spring arrives", () => {
  assert.equal(
    edges({ ...window, frame: 9, fps: FPS, preset: "snappy" }).enter,
    0,
  );
  assert.ok(
    edges({ ...window, frame: 30, fps: FPS, preset: "snappy" }).enter > 0.99,
  );
});

test("edges starts the exit five frames before the end and finishes on it", () => {
  assert.equal(
    edges({ ...window, frame: 55, fps: FPS, preset: "default" }).exit,
    0,
  );
  assert.ok(
    edges({ ...window, frame: 57, fps: FPS, preset: "default" }).exit > 0,
  );
  assert.equal(
    edges({ ...window, frame: 60, fps: FPS, preset: "default" }).exit,
    1,
  );
});

test("edges never exits an element that lasts until the end of the video", () => {
  const lastWindow = { ...window, endFrame: 100 };
  assert.equal(
    edges({ ...lastWindow, frame: 99, fps: FPS, preset: "heavy" }).exit,
    0,
  );
});

test("edges never enters an element that starts on the video's first frame", () => {
  const openingWindow = { ...window, startFrame: 0 };
  assert.equal(
    edges({ ...openingWindow, frame: 0, fps: FPS, preset: "heavy" }).enter,
    1,
  );
});

test("arrival is complete on the first frame only for what starts there", () => {
  assert.equal(arrival(0, 0, FPS, "default"), 1);
  assert.equal(arrival(10, 10, FPS, "default"), 0);
});

test("edges visibility is the entrance times what is left of the exit", () => {
  const state = edges({ ...window, frame: 58, fps: FPS, preset: "snappy" });
  assert.equal(state.visibility, state.enter * (1 - state.exit));
});

const halo = [
  { frame: 0, value: 0 },
  { frame: 4, value: 1 },
  { frame: 14, value: 0 },
];

test("track holds the first value before the first keyframe and the last after the last", () => {
  assert.equal(track(-5, halo), 0);
  assert.equal(track(40, halo), 0);
});

test("track passes through every keyframe", () => {
  assert.equal(track(0, halo), 0);
  assert.equal(track(4, halo), 1);
  assert.equal(track(14, halo), 0);
});

test("track interpolates linearly inside a segment without easing", () => {
  assert.equal(track(2, halo), 0.5);
  assert.equal(track(9, halo), 0.5);
});

test("track applies the easing of the keyframe that ends the segment", () => {
  const eased = [
    { frame: 0, value: 0 },
    { frame: 10, value: 1, easing: (progress: number) => progress * progress },
  ];
  assert.equal(track(5, eased), 0.25);
});

test("track rejects keyframes out of order", () => {
  assert.throws(
    () =>
      track(0, [
        { frame: 4, value: 0 },
        { frame: 4, value: 1 },
      ]),
    /keyframes/,
  );
});

test("swapAlpha fades a shape in at its start and out after its end", () => {
  const shape = { fromFrame: 24, toFrame: 48, crossFrames: 4 };
  assert.equal(swapAlpha(23, shape), 0);
  assert.equal(swapAlpha(26, shape), 0.5);
  assert.equal(swapAlpha(40, shape), 1);
  assert.equal(swapAlpha(50, shape), 0.5);
  assert.equal(swapAlpha(52, shape), 0);
});

test("swapAlpha of the outgoing and the incoming shape add up to one during the swap", () => {
  const outgoing = { fromFrame: 0, toFrame: 24, crossFrames: 4 };
  const incoming = { fromFrame: 24, toFrame: 48, crossFrames: 4 };
  for (const frame of [24, 25, 26, 27, 28]) {
    assert.equal(swapAlpha(frame, outgoing) + swapAlpha(frame, incoming), 1);
  }
});

test("wipeInset hides everything before the entrance and nothing once it arrives", () => {
  assert.deepEqual(wipeInset(0, 0), { top: 100, bottom: 0 });
  assert.deepEqual(wipeInset(1, 0), { top: 0, bottom: 0 });
});

test("wipeInset rises from the bottom while it enters", () => {
  assert.deepEqual(wipeInset(0.25, 0), { top: 75, bottom: 0 });
});

test("wipeInset keeps rising on the exit, uncovering from the bottom", () => {
  assert.deepEqual(wipeInset(1, 0.5), { top: 0, bottom: 50 });
  assert.deepEqual(wipeInset(1, 1), { top: 0, bottom: 100 });
});

test("wipeInset never opens past the frame when the spring overshoots", () => {
  assert.deepEqual(wipeInset(1.08, 0), { top: 0, bottom: 0 });
});
