import assert from "node:assert/strict";
import { test } from "node:test";
import { captionStyle } from "./brand-style";
import {
  captionCenterY,
  cursorPoint,
  presenterFrame,
  scrollOffset,
  stageLayout,
  typedLength,
} from "./stage-layout";

const close = (actual: number, expected: number): void =>
  assert.ok(
    Math.abs(actual - expected) < 0.001,
    `${actual} is not ${expected}`,
  );

test("with no stage the presenter fills the frame untouched", () => {
  const frame = presenterFrame(0);
  assert.deepEqual(frame, {
    scale: 1,
    translateX: 0,
    translateY: 0,
    inset: { top: 0, right: 0, bottom: 0, left: 0 },
    radius: 0,
  });
});

test("on stage the face lands on the centre of the card", () => {
  const frame = presenterFrame(1);
  const { card, focus } = stageLayout;
  close(frame.translateX + frame.scale * focus.x, card.left + card.width / 2);
  close(frame.translateY + frame.scale * focus.y, card.top + card.height / 2);
});

test("on stage the clip is the card", () => {
  const { inset, radius } = presenterFrame(1);
  const { card, width, height } = stageLayout;
  close(inset.top, card.top);
  close(inset.left, card.left);
  close(inset.right, width - card.left - card.width);
  close(inset.bottom, height - card.top - card.height);
  close(radius, card.radius);
});

test("on stage the shrunken video still covers the whole card", () => {
  const frame = presenterFrame(1);
  const { card, width, height } = stageLayout;
  assert.ok(frame.translateX <= card.left);
  assert.ok(frame.translateY <= card.top);
  assert.ok(frame.translateX + frame.scale * width >= card.left + card.width);
  assert.ok(frame.translateY + frame.scale * height >= card.top + card.height);
});

test("the card sits above the bottom safe zone and below the window", () => {
  const { card, window, height } = stageLayout;
  assert.ok(card.top + card.height <= height - 1920 * 0.2 + 30);
  assert.ok(card.top > window.top + window.height);
});

test("the caption rises from its place to the gap between window and card", () => {
  assert.equal(captionCenterY(0), captionStyle.centerY);
  close(captionCenterY(1), stageLayout.captionCenterY);
  const { window, card } = stageLayout;
  assert.ok(stageLayout.captionCenterY > window.top + window.height);
  assert.ok(stageLayout.captionCenterY < card.top);
});

test("a command is typed at a steady pace and never past its length", () => {
  assert.equal(typedLength("/ads audit", 9, 10, 0.5), 0);
  assert.equal(typedLength("/ads audit", 14, 10, 0.5), 2);
  assert.equal(typedLength("/ads audit", 400, 10, 0.5), 10);
});

test("a page that fits never scrolls", () => {
  assert.equal(scrollOffset(50, 0, 100, 0), 0);
});

test("a long page scrolls from its top to its overflow within the shot", () => {
  assert.equal(scrollOffset(0, 0, 100, 120), 0);
  assert.equal(scrollOffset(100, 0, 100, 120), 120);
  const middle = scrollOffset(50, 0, 100, 120);
  assert.ok(middle > 0 && middle < 120);
});

const rest = { x: 900, y: 600 };
const highlights = [
  { frame: 30, left: 100, top: 100, width: 200, height: 40 },
  { frame: 60, left: 400, top: 300, width: 100, height: 100 },
];

test("the cursor rests until it travels to the first highlight", () => {
  assert.deepEqual(cursorPoint([], 10, rest), rest);
  assert.deepEqual(cursorPoint(highlights, 0, rest), rest);
  assert.deepEqual(cursorPoint(highlights, 30, rest), { x: 200, y: 120 });
});

test("the cursor moves on to each next highlight and stays on the last", () => {
  assert.deepEqual(cursorPoint(highlights, 45, rest), { x: 200, y: 120 });
  assert.deepEqual(cursorPoint(highlights, 60, rest), { x: 450, y: 350 });
  assert.deepEqual(cursorPoint(highlights, 500, rest), { x: 450, y: 350 });
});
