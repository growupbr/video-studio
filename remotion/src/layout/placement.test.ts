import assert from "node:assert/strict";
import { test } from "node:test";
import { CutPlan } from "../cut-plan";
import { Accent, MotionItem } from "../motion-plan";
import { parseFaceTrack } from "./face-track";
import { Footprint, placeAccents, placeItems } from "./placement";
import { Scene } from "./zones";

const cuts: CutPlan = {
  video: "media/source.mp4",
  fps: 24,
  duration_frames: 20,
  clips: [
    {
      id: "s001",
      segment: 0,
      start_frame: 0,
      end_frame: 20,
      text: "um",
      breaths: [],
    },
  ],
};

const faces = parseFaceTrack(
  {
    fps: 24,
    every: 6,
    samples: [0, 6, 12, 18].map((frame) => ({
      frame,
      face: {
        center_x: 0.5,
        center_y: 0.5,
        width: 0.2,
        height: 0.1,
        eyes_y: 0.49,
        score: 0.9,
      },
    })),
  },
  "test",
);

const scene: Scene = {
  cuts,
  faces,
  camera: null,
  broll: null,
  captions: [],
  panels: [],
  fps: 24,
  totalFrames: 400,
  width: 1000,
  height: 2000,
};

const item = (id: string, kind: MotionItem["kind"]): MotionItem => ({
  id,
  kind,
  start_frame: 0,
  end_frame: 10,
  parts: [{ text: "oi", accent: false, start_frame: 0 }],
});

const footprintAt =
  (preferredTop: number, height: number) =>
  (motionItem: MotionItem): Footprint | null =>
    motionItem.kind === "list_card"
      ? null
      : { left: 100, width: 800, height, preferredTop };

const bounds = { minTop: 200, maxBottom: 1800, step: 20 };

test("an item that does not touch the face keeps its preferred top", () => {
  const tops = placeItems({
    scene,
    items: [item("mo01", "hook_title")],
    footprint: footprintAt(220, 100),
    ...bounds,
  });
  assert.equal(tops.get("mo01"), 220);
});

test("an item over the face moves to the nearest free top", () => {
  const tops = placeItems({
    scene,
    items: [item("mo01", "cta_card")],
    footprint: footprintAt(900, 100),
    ...bounds,
  });
  const top = tops.get("mo01");
  assert.ok(top !== undefined);
  assert.ok(top + 100 <= 870 || top >= 1130, `top ${top} covers the face`);
  assert.ok(Math.abs(top - 900) <= 260);
});

test("an item without a footprint is not placed", () => {
  const tops = placeItems({
    scene,
    items: [item("mo02", "list_card")],
    footprint: footprintAt(900, 100),
    ...bounds,
  });
  assert.equal(tops.has("mo02"), false);
});

test("an item with no free top stops the render with its id", () => {
  assert.throws(
    () =>
      placeItems({
        scene,
        items: [item("mo04", "cta_card")],
        footprint: footprintAt(900, 1500),
        ...bounds,
      }),
    /mo04/,
  );
});

const accentAt = (startFrame: number, endFrame: number): Accent => ({
  id: "a01",
  icon: "cup",
  start_frame: startFrame,
  end_frame: endFrame,
});

const accentBox = {
  size: 200,
  lefts: [700, 100],
  preferredTop: 900,
  ...bounds,
};

const coversFace = (left: number, top: number): boolean =>
  left < 650 && left + 200 > 350 && top < 1130 && top + 200 > 870;

test("an accent beside the face keeps its preferred top on the first side", () => {
  const places = placeAccents({
    scene,
    accents: [accentAt(0, 10)],
    taken: [],
    ...accentBox,
  });
  assert.deepEqual(places.get("a01"), { left: 700, top: 900 });
});

test("an accent never covers the face", () => {
  const places = placeAccents({
    scene,
    accents: [accentAt(0, 10)],
    taken: [],
    ...accentBox,
    lefts: [400],
  });
  const place = places.get("a01");
  assert.ok(place !== undefined);
  assert.equal(coversFace(place.left, place.top), false);
});

test("an accent never covers the caption band while a caption is on screen", () => {
  const captioned: Scene = {
    ...scene,
    captions: [{ start_frame: 0, end_frame: 10, words: [] }],
  };
  const places = placeAccents({
    scene: captioned,
    accents: [accentAt(0, 10)],
    taken: [],
    ...accentBox,
    preferredTop: 1300,
  });
  const place = places.get("a01");
  assert.ok(place !== undefined);
  assert.ok(
    place.top + 200 <= 1268 || place.top >= 1420,
    `top ${place.top} covers the caption band`,
  );
});

test("an accent moves to the other side when a motion item holds the first", () => {
  const places = placeAccents({
    scene,
    accents: [accentAt(0, 10)],
    taken: [
      {
        start_frame: 5,
        end_frame: 20,
        rect: { left: 650, top: 200, width: 350, height: 1600 },
      },
    ],
    ...accentBox,
  });
  assert.deepEqual(places.get("a01"), { left: 100, top: 900 });
});

test("a motion item that is off screen does not push an accent", () => {
  const places = placeAccents({
    scene,
    accents: [accentAt(0, 10)],
    taken: [
      {
        start_frame: 10,
        end_frame: 20,
        rect: { left: 650, top: 200, width: 350, height: 1600 },
      },
    ],
    ...accentBox,
  });
  assert.deepEqual(places.get("a01"), { left: 700, top: 900 });
});

test("an accent with no free place stops the render with its id", () => {
  assert.throws(
    () =>
      placeAccents({
        scene,
        accents: [accentAt(0, 10)],
        taken: [
          {
            start_frame: 0,
            end_frame: 10,
            rect: { left: 0, top: 0, width: 1000, height: 2000 },
          },
        ],
        ...accentBox,
      }),
    /a01/,
  );
});
