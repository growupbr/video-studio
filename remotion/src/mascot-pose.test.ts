import assert from "node:assert/strict";
import { test } from "node:test";
import { MASCOT_MOTION, mascotPose } from "./mascot-pose";

const { stepFrames, hop } = MASCOT_MOTION;

test("the mascot stands on the ground when it arrives", () => {
  const pose = mascotPose(0);
  assert.equal(pose.lift, 0);
  assert.equal(pose.eyesClosed, false);
  assert.equal(pose.shadowScale, 1);
});

test("the hop peaks halfway through a step and never leaves its range", () => {
  assert.equal(mascotPose(stepFrames / 2).lift, hop);
  for (let frame = 0; frame < stepFrames * 6; frame += 1) {
    const { lift } = mascotPose(frame);
    assert.ok(lift >= 0 && lift <= hop, `${frame}: ${lift}`);
  }
});

test("the legs swap on every step", () => {
  const first = mascotPose(0).leadingLeg;
  assert.notEqual(mascotPose(stepFrames).leadingLeg, first);
  assert.equal(mascotPose(stepFrames * 2).leadingLeg, first);
});

test("the shadow shrinks while the mascot is in the air", () => {
  const ground = mascotPose(0).shadowScale;
  const air = mascotPose(stepFrames / 2).shadowScale;
  assert.ok(air < ground, `${air} >= ${ground}`);
  assert.ok(air > 0);
});

test("the eyes blink briefly and open again", () => {
  const closed = [...Array(120).keys()].map(
    (frame) => mascotPose(frame).eyesClosed,
  );
  const closedCount = closed.filter(Boolean).length;
  assert.ok(closedCount > 0);
  assert.ok(closedCount <= 120 / 10, `${closedCount}`);
});
