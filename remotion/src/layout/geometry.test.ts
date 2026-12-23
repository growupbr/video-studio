import assert from "node:assert/strict";
import { test } from "node:test";
import { inflate, intersects, Rect } from "./geometry";

const box: Rect = { left: 100, top: 100, width: 100, height: 100 };

test("overlapping rects intersect", () => {
  assert.equal(
    intersects(box, { left: 150, top: 150, width: 100, height: 100 }),
    true,
  );
});

test("rects that only touch at an edge do not intersect", () => {
  assert.equal(
    intersects(box, { left: 200, top: 100, width: 50, height: 50 }),
    false,
  );
  assert.equal(
    intersects(box, { left: 100, top: 200, width: 50, height: 50 }),
    false,
  );
});

test("a rect inside another intersects it", () => {
  assert.equal(
    intersects(box, { left: 120, top: 120, width: 10, height: 10 }),
    true,
  );
});

test("inflate grows a rect around its center by a share of its size", () => {
  assert.deepEqual(inflate(box, 0.1), {
    left: 90,
    top: 90,
    width: 120,
    height: 120,
  });
});
