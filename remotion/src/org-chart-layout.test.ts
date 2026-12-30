import assert from "node:assert/strict";
import { test } from "node:test";
import { captionStyle } from "./brand-style";
import { orgChartLayout } from "./org-chart-layout";

const captionTop =
  captionStyle.centerY -
  (captionStyle.fontSize * captionStyle.lineHeight * captionStyle.maxLines) / 2;

test("five roles under the root stay above the caption band", () => {
  const layout = orgChartLayout(5);
  const last = layout.children.at(-1);
  assert.ok(last !== undefined);
  assert.ok(
    last.top + last.height <= captionTop,
    `${last.top + last.height} > ${captionTop}`,
  );
});

test("each role sits below the previous one without overlap", () => {
  const { root, children } = orgChartLayout(5);
  children.forEach((child, index) => {
    const above = index === 0 ? root : children[index - 1];
    assert.ok(child.top >= above.top + above.height);
  });
});

test("the trunk runs from the root to the last role's middle", () => {
  const { root, children, trunk } = orgChartLayout(3);
  const last = children[2];
  assert.equal(trunk.top, root.top + root.height);
  assert.equal(trunk.bottom, last.top + last.height / 2);
});

test("an org chart with no roles has no trunk length", () => {
  const { root, trunk } = orgChartLayout(0);
  assert.equal(trunk.bottom, root.top + root.height);
});
