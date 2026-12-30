import assert from "node:assert/strict";
import { test } from "node:test";
import { measureSpring, spring } from "remotion";
import { SpringPreset, springPresets } from "./springs";

const FPS = 24;
const ARRIVAL_THRESHOLD = 0.02;
const MAX_OVERSHOOT = 1.04;
const PRESETS: SpringPreset[] = ["snappy", "default", "heavy", "playful"];

const arrivalFrames = (preset: SpringPreset): number =>
  measureSpring({
    fps: FPS,
    config: springPresets[preset],
    threshold: ARRIVAL_THRESHOLD,
  });

const peak = (preset: SpringPreset): number =>
  Math.max(
    ...Array.from({ length: FPS * 2 }, (_, frame) =>
      spring({ frame, fps: FPS, config: springPresets[preset] }),
    ),
  );

test("snappy and default arrive within the 6 to 8 frame entrance", () => {
  assert.ok(arrivalFrames("snappy") <= 6);
  assert.ok(arrivalFrames("default") <= 8);
});

test("heavy is the slowest preset and still arrives within half a second", () => {
  assert.ok(arrivalFrames("heavy") > arrivalFrames("default"));
  assert.ok(arrivalFrames("heavy") <= FPS / 2);
});

test("snappy arrives before default", () => {
  assert.ok(arrivalFrames("snappy") < arrivalFrames("default"));
});

test("no preset overshoots more than 4 percent", () => {
  for (const preset of PRESETS) {
    assert.ok(
      peak(preset) <= MAX_OVERSHOOT,
      `${preset} peaks at ${peak(preset)}`,
    );
  }
});

test("playful is the only preset with a visible bounce", () => {
  assert.ok(peak("playful") >= 1.02);
  for (const preset of PRESETS.filter((name) => name !== "playful")) {
    assert.ok(peak(preset) < peak("playful"), preset);
  }
});
