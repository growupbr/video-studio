import assert from "node:assert/strict";
import { test } from "node:test";
import { BREATH_GAIN_DB, clipGain, CutClip, sourceFrameAt } from "./cut-plan";
import { decibelsToGain } from "./sound-plan";

const clip: CutClip = {
  id: "s001",
  segment: 0,
  start_frame: 100,
  end_frame: 120,
  text: "um",
  breaths: [[8, 12]],
};

test("the first and the last frame of a clip are silent", () => {
  assert.equal(clipGain(0, clip), 0);
  assert.equal(clipGain(19, clip), 0);
});

test("a frame of voice inside the clip keeps full volume", () => {
  assert.equal(clipGain(4, clip), 1);
});

test("a frame inside a breath is ducked", () => {
  assert.equal(clipGain(10, clip), decibelsToGain(BREATH_GAIN_DB));
});

test("a fractional frame reads the breath of the frame below it", () => {
  assert.equal(clipGain(11.6, clip), decibelsToGain(BREATH_GAIN_DB));
  assert.equal(clipGain(12.4, clip), 1);
});

test("a plan frame maps to the source frame of its clip", () => {
  const plan = {
    video: "media/source.mp4",
    fps: 24,
    duration_frames: 30,
    clips: [
      { ...clip, id: "s001", start_frame: 100, end_frame: 120 },
      { ...clip, id: "s002", start_frame: 300, end_frame: 310 },
    ],
  };
  assert.equal(sourceFrameAt(plan, 0), 100);
  assert.equal(sourceFrameAt(plan, 19), 119);
  assert.equal(sourceFrameAt(plan, 20), 300);
  assert.equal(sourceFrameAt(plan, 25.6), 305);
  assert.equal(sourceFrameAt(plan, 30), null);
});
