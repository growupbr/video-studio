import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isAccent,
  isCaptionWord,
  isFullPanel,
  isMotionItem,
  listPanels,
  MotionItem,
  panelPresenceAt,
  parseMotionPlan,
} from "./motion-plan";

const word = { text: "nunca", start_frame: 12, keyword: false };

test("a caption word from a plan made before emphasis existed is still valid", () => {
  assert.equal(isCaptionWord(word), true);
});

test("a caption word accepts a boolean emphasis", () => {
  assert.equal(isCaptionWord({ ...word, emphasis: true }), true);
});

test("a caption word rejects an emphasis that is not a boolean", () => {
  assert.equal(isCaptionWord({ ...word, emphasis: "yes" }), false);
});

test("a caption word accepts a known accent icon beside it", () => {
  assert.equal(isCaptionWord({ ...word, icon: "plane" }), true);
});

test("a caption word accepts the books icon for a guide", () => {
  assert.equal(isCaptionWord({ ...word, icon: "books" }), true);
});

test("a caption word rejects an icon with no asset", () => {
  assert.equal(isCaptionWord({ ...word, icon: "rocket" }), false);
});

const listItem = {
  id: "mo03",
  kind: "list_card" as const,
  start_frame: 0,
  end_frame: 40,
  parts: [{ text: "Decidir preço", accent: false, start_frame: 1 }],
};

test("a list item without a marker is still valid", () => {
  assert.equal(isMotionItem(listItem), true);
});

test("a list item accepts the check marker and rejects any other", () => {
  assert.equal(isMotionItem({ ...listItem, marker: "check" }), true);
  assert.equal(isMotionItem({ ...listItem, marker: "star" }), false);
});

test("only list cards open a panel", () => {
  const item = (id: string, kind: MotionItem["kind"]): MotionItem => ({
    id,
    kind,
    start_frame: 0,
    end_frame: 10,
    parts: [],
  });
  const panels = listPanels([
    item("mo01", "hook_title"),
    item("mo02", "list_card"),
    item("mo04", "cta_card"),
  ]);
  assert.deepEqual(
    panels.map((panel) => panel.id),
    ["mo02"],
  );
});

test("a list item accepts the split and full layouts and rejects any other", () => {
  assert.equal(isMotionItem({ ...listItem, layout: "split" }), true);
  assert.equal(isMotionItem({ ...listItem, layout: "full" }), true);
  assert.equal(isMotionItem({ ...listItem, layout: "side" }), false);
});

test("a full screen list covers the person instead of opening a panel", () => {
  const panels = listPanels([
    { ...listItem, id: "mo02", layout: "full" as const },
    { ...listItem, id: "mo03", layout: "split" as const },
    { ...listItem, id: "mo05" },
  ]);
  assert.deepEqual(
    panels.map((panel) => panel.id),
    ["mo03", "mo05"],
  );
});

const orgChart = {
  ...listItem,
  id: "mo06",
  kind: "org_chart" as const,
  parts: [
    { text: "CLAUDE", accent: true, start_frame: 0 },
    { text: "Copywriter", accent: false, start_frame: 8 },
  ],
};

test("an org chart is a valid motion item", () => {
  assert.equal(isMotionItem(orgChart), true);
});

test("an org chart and a full screen list cover the whole screen", () => {
  assert.equal(isFullPanel(orgChart), true);
  assert.equal(isFullPanel({ ...listItem, layout: "full" as const }), true);
});

test("a split list and a title do not cover the whole screen", () => {
  assert.equal(isFullPanel({ ...listItem, layout: "split" as const }), false);
  assert.equal(isFullPanel(listItem), false);
  assert.equal(
    isFullPanel({ ...listItem, kind: "hook_title" as const }),
    false,
  );
});

test("an org chart covers the person instead of opening a panel", () => {
  assert.deepEqual(listPanels([orgChart]), []);
});

const panelItem = (kind: MotionItem["kind"]): MotionItem => ({
  id: "mo02",
  kind,
  start_frame: 100,
  end_frame: 200,
  parts: [],
});

const presence = (frame: number, kind: MotionItem["kind"] = "list_card") =>
  panelPresenceAt([panelItem(kind)], frame, 24, 400);

test("a list panel is closed before it starts and after it ends", () => {
  assert.equal(presence(99), 0);
  assert.equal(presence(200), 0);
});

test("a list panel is fully open once it settles", () => {
  assert.ok(presence(150) > 0.999, `settled ${presence(150)}`);
});

test("a list panel opens and closes gradually", () => {
  const opening = presence(102);
  const closing = presence(198);
  assert.ok(opening > 0 && opening < 1, `opening ${opening}`);
  assert.ok(closing > 0 && closing < 1, `closing ${closing}`);
});

test("the panel presence never passes fully open", () => {
  for (let frame = 0; frame < 400; frame += 1) {
    const value = presence(frame);
    assert.ok(value >= 0 && value <= 1, `frame ${frame}: ${value}`);
  }
});

test("only a list card opens the panel", () => {
  assert.equal(presence(150, "hook_title"), 0);
});

const accent = { id: "a01", icon: "cup", start_frame: 50, end_frame: 90 };

test("an accent names a known icon and a frame range", () => {
  assert.equal(isAccent(accent), true);
  assert.equal(isAccent({ ...accent, icon: "plane" }), true);
});

test("an accent rejects an unknown icon", () => {
  assert.equal(isAccent({ ...accent, icon: "rocket" }), false);
});

test("an accent rejects an empty frame range", () => {
  assert.equal(isAccent({ ...accent, end_frame: 50 }), false);
});

const planJson = {
  cuts: "cuts_v01.json",
  duration_frames: 400,
  captions: [],
  items: [],
};

test("a plan made before accents existed parses with no accents", () => {
  assert.deepEqual(parseMotionPlan(planJson, "test").accents, []);
});

test("a plan keeps its accents", () => {
  assert.deepEqual(
    parseMotionPlan({ ...planJson, accents: [accent] }, "test").accents,
    [accent],
  );
});

test("a plan with an invalid accent stops with the accent", () => {
  assert.throws(
    () =>
      parseMotionPlan(
        { ...planJson, accents: [{ ...accent, icon: "rocket" }] },
        "test",
      ),
    /rocket/,
  );
});

test("a plan made before screens existed parses with no screens", () => {
  assert.deepEqual(parseMotionPlan(planJson, "test").screens, []);
});

test("a plan with an invalid screen stops with the screen", () => {
  assert.throws(
    () =>
      parseMotionPlan(
        { ...planJson, screens: [{ id: "sc01", shots: [] }] },
        "test",
      ),
    /sc01/,
  );
});

test("an org chart accepts an integer mascot frame and rejects any other", () => {
  const chart = { ...listItem, kind: "org_chart" };
  assert.equal(isMotionItem({ ...chart, mascot_frame: 12 }), true);
  assert.equal(isMotionItem({ ...chart, mascot_frame: 1.5 }), false);
  assert.equal(isMotionItem({ ...chart, mascot_frame: "12" }), false);
});
