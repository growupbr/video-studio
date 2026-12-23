import assert from "node:assert/strict";
import { test } from "node:test";
import { activeBrollItem, parseBrollPlan, personShiftAt } from "./broll-plan";

const rawPlan = (items: unknown[]) => ({
  cuts: "cuts_v01.json",
  duration_frames: 200,
  person_face_y: 0.5,
  items,
});

const rawItem = (
  id: string,
  startFrame: number,
  endFrame: number,
  extra: Record<string, unknown>,
) => ({
  id,
  src: `assets/broll/${id}.mp4`,
  start_frame: startFrame,
  end_frame: endFrame,
  trim_before_frames: 0,
  ...extra,
});

test("an item without layout is a split screen", () => {
  const plan = parseBrollPlan(rawPlan([rawItem("br01", 0, 50, {})]), "test");
  assert.equal(plan.items[0].layout, "split");
});

test("an item can fill the whole screen", () => {
  const plan = parseBrollPlan(
    rawPlan([rawItem("br01", 0, 50, { layout: "full" })]),
    "test",
  );
  assert.equal(plan.items[0].layout, "full");
});

test("an unknown layout is rejected", () => {
  assert.throws(
    () =>
      parseBrollPlan(
        rawPlan([rawItem("br01", 0, 50, { layout: "corner" })]),
        "test",
      ),
    /item inválido/,
  );
});

test("the active item is the one covering the frame", () => {
  const plan = parseBrollPlan(
    rawPlan([
      rawItem("br01", 0, 50, {}),
      rawItem("br02", 100, 150, { layout: "full" }),
    ]),
    "test",
  );
  assert.equal(activeBrollItem(plan, 120)?.id, "br02");
  assert.equal(activeBrollItem(plan, 50), null);
});

test("a split screen lifts the face to the center of the top panel", () => {
  const plan = parseBrollPlan(rawPlan([rawItem("br01", 0, 50, {})]), "test");
  assert.equal(personShiftAt(plan, null, 10, 2000, 0), 500 - 1000);
});

test("outside a split screen the person does not move", () => {
  const plan = parseBrollPlan(
    rawPlan([rawItem("br01", 0, 50, { layout: "full" })]),
    "test",
  );
  assert.equal(personShiftAt(plan, null, 10, 2000, 0), 0);
  assert.equal(personShiftAt(plan, null, 60, 2000, 0), 0);
});

test("the split shift follows the camera that moved the face", () => {
  const plan = parseBrollPlan(rawPlan([rawItem("br01", 0, 50, {})]), "test");
  const camera = {
    cuts: "cuts_v01.json",
    duration_frames: 200,
    frames: Array.from({ length: 200 }, () => ({ scale: 2, x: 0, y: 0.1 })),
  };
  assert.equal(personShiftAt(plan, camera, 10, 2000, 0), 500 - 1200);
});

test("an open list panel lifts the face like a split screen", () => {
  const plan = parseBrollPlan(rawPlan([]), "test");
  assert.equal(personShiftAt(plan, null, 10, 2000, 1), 500 - 1000);
});

test("a half open list panel lifts the face halfway", () => {
  const plan = parseBrollPlan(rawPlan([]), "test");
  assert.equal(personShiftAt(plan, null, 10, 2000, 0.5), (500 - 1000) / 2);
});

test("without a list panel the person does not move", () => {
  const plan = parseBrollPlan(rawPlan([]), "test");
  assert.equal(personShiftAt(plan, null, 10, 2000, 0), 0);
});
