import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraFrameAt, CameraPlan } from "./camera-plan";

const plan: CameraPlan = {
  cuts: "cuts_v01.json",
  duration_frames: 3,
  frames: [
    { scale: 1, x: 0, y: 0 },
    { scale: 1.1, x: 2, y: 0 },
    { scale: 1.2, x: 4, y: 0 },
  ],
};

test("a fractional frame from a sped-up sequence reads the frame below it", () => {
  assert.equal(cameraFrameAt(plan, 1.7), plan.frames[1]);
});

test("a frame past the plan reads the last frame", () => {
  assert.equal(cameraFrameAt(plan, 3.4), plan.frames[2]);
});
