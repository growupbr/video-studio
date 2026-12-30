import assert from "node:assert/strict";
import { test } from "node:test";
import { faceAt, parseFaceTrack } from "./face-track";

const face = (centerX: number) => ({
  center_x: centerX,
  center_y: 0.5,
  width: 0.3,
  height: 0.2,
  eyes_y: 0.45,
  score: 0.9,
});

const rawTrack = (samples: unknown[]) => ({
  video: "media/source.mp4",
  fps: 24,
  every: 6,
  samples,
});

const track = parseFaceTrack(
  rawTrack([
    { frame: 0, face: face(0.1) },
    { frame: 6, face: face(0.2) },
    { frame: 12, face: null },
    { frame: 18, face: face(0.4) },
  ]),
  "test",
);

test("a frame reads the nearest sample", () => {
  assert.equal(faceAt(track, 2)?.center_x, 0.1);
  assert.equal(faceAt(track, 4)?.center_x, 0.2);
});

test("a sample without a face falls back to the nearest one that has it", () => {
  assert.equal(faceAt(track, 12)?.center_x, 0.2);
});

test("a frame past the last sample reads the last one", () => {
  assert.equal(faceAt(track, 500)?.center_x, 0.4);
});

test("a track with no face at all has no face anywhere", () => {
  const empty = parseFaceTrack(
    rawTrack([
      { frame: 0, face: null },
      { frame: 6, face: null },
    ]),
    "test",
  );
  assert.equal(faceAt(empty, 3), null);
});

test("a sample out of the sampling step is rejected", () => {
  assert.throws(
    () =>
      parseFaceTrack(
        rawTrack([
          { frame: 0, face: face(0.1) },
          { frame: 7, face: face(0.2) },
        ]),
        "test",
      ),
    /amostra/,
  );
});

test("a face with a size out of 0..1 is rejected", () => {
  assert.throws(
    () =>
      parseFaceTrack(
        rawTrack([{ frame: 0, face: { ...face(0.1), width: 1.4 } }]),
        "test",
      ),
    /amostra/,
  );
});

test("a track without a positive sampling step is rejected", () => {
  assert.throws(
    () => parseFaceTrack({ ...rawTrack([]), every: 0 }, "test"),
    /every/,
  );
});
