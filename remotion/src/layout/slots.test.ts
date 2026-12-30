import assert from "node:assert/strict";
import { test } from "node:test";
import { Rect } from "./geometry";
import { requestSlot, verticalCandidates } from "./slots";
import { Zone } from "./zones";

const slot = (top: number): Rect => ({ left: 0, top, width: 500, height: 100 });

const faceZone: Zone = {
  kind: "face",
  rect: { left: 0, top: 500, width: 500, height: 300 },
};

const captionZone: Zone = {
  kind: "caption",
  rect: { left: 0, top: 1000, width: 500, height: 150 },
};

test("the first candidate is taken when nothing occupies it", () => {
  assert.deepEqual(
    requestSlot({
      candidates: [slot(100), slot(300)],
      zones: [faceZone],
      purpose: "free",
    }),
    slot(100),
  );
});

test("a candidate over the face is skipped for the next free one", () => {
  assert.deepEqual(
    requestSlot({
      candidates: [slot(550), slot(100)],
      zones: [faceZone],
      purpose: "free",
    }),
    slot(100),
  );
});

test("a candidate over the caption band is skipped", () => {
  assert.deepEqual(
    requestSlot({
      candidates: [slot(1020), slot(850)],
      zones: [captionZone],
      purpose: "free",
    }),
    slot(850),
  );
});

test("the request is refused when every candidate collides", () => {
  assert.equal(
    requestSlot({
      candidates: [slot(550), slot(1020)],
      zones: [faceZone, captionZone],
      purpose: "free",
    }),
    null,
  );
});

test("a focus element may sit on the caption band", () => {
  assert.deepEqual(
    requestSlot({
      candidates: [slot(1020)],
      zones: [faceZone, captionZone],
      purpose: "focus",
    }),
    slot(1020),
  );
});

test("a focus element still never covers the face", () => {
  assert.equal(
    requestSlot({
      candidates: [slot(550)],
      zones: [faceZone, captionZone],
      purpose: "focus",
    }),
    null,
  );
});

test("vertical candidates start at the preferred top and move away from it", () => {
  const tops = verticalCandidates({
    left: 0,
    width: 500,
    height: 100,
    preferredTop: 500,
    minTop: 300,
    maxBottom: 800,
    step: 100,
  }).map((rect) => rect.top);
  assert.deepEqual(tops, [500, 400, 600, 300, 700]);
});

test("vertical candidates never leave the safe area", () => {
  const rects = verticalCandidates({
    left: 0,
    width: 500,
    height: 100,
    preferredTop: 900,
    minTop: 300,
    maxBottom: 800,
    step: 100,
  });
  assert.equal(
    rects.every((rect) => rect.top >= 300 && rect.top + rect.height <= 800),
    true,
  );
  assert.equal(rects[0].top, 700);
});

test("an element taller than the safe area has no candidate", () => {
  assert.deepEqual(
    verticalCandidates({
      left: 0,
      width: 500,
      height: 600,
      preferredTop: 300,
      minTop: 300,
      maxBottom: 800,
      step: 100,
    }),
    [],
  );
});
