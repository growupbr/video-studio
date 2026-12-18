import assert from "node:assert/strict";
import { test } from "node:test";
import { coverPlacement, GRID_CROP, parseCoverLines } from "./cover-plan";

test("the grid crop is the centered 3:4 window of the 9:16 frame", () => {
  assert.deepEqual(GRID_CROP, { width: 1080, height: 1440, top: 240 });
});

test("a face at the middle of the window puts the text at the bottom", () => {
  assert.equal(coverPlacement(0.5), "bottom");
});

test("a face high in the window puts the text at the bottom", () => {
  assert.equal(coverPlacement(0.3), "bottom");
});

test("a face low in the window puts the text at the top", () => {
  assert.equal(coverPlacement(0.7), "top");
});

test("a face exactly at the low limit keeps the text at the bottom", () => {
  assert.equal(coverPlacement(1104 / 1920), "bottom");
});

test("a face center outside the frame is refused", () => {
  assert.throws(() => coverPlacement(1.2), /faceCenterY/);
  assert.throws(() => coverPlacement(-0.1), /faceCenterY/);
});

test("two or three words across the lines are accepted", () => {
  const lines = [
    { text: "Quem está", accent: false },
    { text: "decidindo?", accent: true },
  ];
  assert.deepEqual(parseCoverLines(lines), lines);
  assert.deepEqual(parseCoverLines([{ text: "Só isso", accent: true }]), [
    { text: "Só isso", accent: true },
  ]);
});

test("one word or more than three are refused", () => {
  assert.throws(
    () => parseCoverLines([{ text: "Quem", accent: true }]),
    /2 ou 3 palavras/,
  );
  assert.throws(
    () =>
      parseCoverLines([
        { text: "Quem está", accent: false },
        { text: "decidindo agora?", accent: true },
      ]),
    /2 ou 3 palavras/,
  );
});

test("a line without text is refused", () => {
  assert.throws(
    () =>
      parseCoverLines([
        { text: "Quem está", accent: false },
        { text: "  ", accent: true },
      ]),
    /linha vazia/,
  );
});
