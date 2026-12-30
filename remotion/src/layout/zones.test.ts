import assert from "node:assert/strict";
import { test } from "node:test";
import { BrollPlan } from "../broll-plan";
import { CameraPlan } from "../camera-plan";
import { CutPlan } from "../cut-plan";
import { CaptionBlock } from "../motion-plan";
import { parseFaceTrack } from "./face-track";
import { FACE_MARGIN, occupiedZones, Scene } from "./zones";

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
    video: "media/source.mp4",
    fps: 24,
    every: 6,
    samples: [0, 6, 12, 18].map((frame) => ({
      frame,
      face: {
        center_x: 0.5,
        center_y: 0.25,
        width: 0.2,
        height: 0.1,
        eyes_y: 0.24,
        score: 0.9,
      },
    })),
  },
  "test",
);

const caption: CaptionBlock = {
  start_frame: 10,
  end_frame: 15,
  words: [{ text: "oi", start_frame: 10, keyword: false }],
};

const scene = (overrides: Partial<Scene>): Scene => ({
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
  ...overrides,
});

const faceRects = (zones: ReturnType<typeof occupiedZones>) =>
  zones.filter((zone) => zone.kind === "face").map((zone) => zone.rect);

const expectedFace = (centerY: number, scale: number) => {
  const width = 200 * scale * (1 + 2 * FACE_MARGIN);
  const height = 200 * scale * (1 + 2 * FACE_MARGIN);
  return {
    left: 500 - width / 2,
    top: centerY - height / 2,
    width,
    height,
  };
};

const assertRectClose = (
  actual: { left: number; top: number; width: number; height: number },
  expected: { left: number; top: number; width: number; height: number },
) => {
  for (const key of ["left", "top", "width", "height"] as const) {
    assert.ok(
      Math.abs(actual[key] - expected[key]) < 1e-6,
      `${key}: ${actual[key]} != ${expected[key]}`,
    );
  }
};

test("without camera the face sits where the source puts it, with a margin", () => {
  const [rect] = faceRects(occupiedZones(scene({}), 0, 1));
  assertRectClose(rect, expectedFace(500, 1));
});

test("a camera zoom grows the face away from the frame center", () => {
  const camera: CameraPlan = {
    cuts: "cuts_v01.json",
    duration_frames: 20,
    frames: Array.from({ length: 20 }, () => ({ scale: 2, x: 0, y: 0 })),
  };
  const [rect] = faceRects(occupiedZones(scene({ camera }), 0, 1));
  assertRectClose(rect, expectedFace(0, 2));
});

test("a camera pan moves the face with it", () => {
  const camera: CameraPlan = {
    cuts: "cuts_v01.json",
    duration_frames: 20,
    frames: Array.from({ length: 20 }, () => ({ scale: 1, x: 0, y: 0.1 })),
  };
  const [rect] = faceRects(occupiedZones(scene({ camera }), 0, 1));
  assertRectClose(rect, expectedFace(700, 1));
});

const broll = (layout: "split" | "full"): BrollPlan => ({
  cuts: "cuts_v01.json",
  duration_frames: 20,
  person_face_y: 0.25,
  items: [
    {
      id: "br01",
      src: "assets/broll/br01.mp4",
      start_frame: 0,
      end_frame: 5,
      trim_before_frames: 0,
      layout,
    },
  ],
});

test("a full-screen b-roll hides the face", () => {
  assert.deepEqual(
    faceRects(occupiedZones(scene({ broll: broll("full") }), 0, 1)),
    [],
  );
});

test("a split screen moves the face to the center of the top panel", () => {
  const [rect] = faceRects(
    occupiedZones(scene({ broll: broll("split") }), 0, 1),
  );
  assertRectClose(rect, expectedFace(500, 1));
});

test("the face is tracked on every frame of the range", () => {
  assert.equal(faceRects(occupiedZones(scene({}), 0, 4)).length, 4);
});

test("no face track means no face zone", () => {
  assert.deepEqual(faceRects(occupiedZones(scene({ faces: null }), 0, 4)), []);
});

test("the caption band is occupied only while a caption is on screen", () => {
  const captionZones = (start: number, end: number) =>
    occupiedZones(scene({ captions: [caption] }), start, end).filter(
      (zone) => zone.kind === "caption",
    );
  assert.equal(captionZones(0, 10).length, 0);
  assert.equal(captionZones(14, 20).length, 1);
});

test("a list panel moves the face to the center of the top panel", () => {
  const [rect] = faceRects(
    occupiedZones(
      scene({
        camera: {
          cuts: "cuts_v01.json",
          duration_frames: 20,
          frames: Array.from({ length: 20 }, () => ({
            scale: 1,
            x: 0,
            y: 0.1,
          })),
        },
        broll: { ...broll("split"), items: [] },
        panels: [
          {
            id: "mo02",
            kind: "list_card",
            start_frame: -100,
            end_frame: 100,
            parts: [],
          },
        ],
      }),
      0,
      1,
    ),
  );
  assertRectClose(rect, expectedFace(500, 1));
});
