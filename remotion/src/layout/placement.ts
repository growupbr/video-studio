import { Accent, MotionItem } from "../motion-plan";
import { Rect } from "./geometry";
import { requestSlot, verticalCandidates } from "./slots";
import { occupiedZones, Scene, Zone } from "./zones";

export type Footprint = {
  left: number;
  width: number;
  height: number;
  preferredTop: number;
};

type PlacementRequest = {
  scene: Scene;
  items: MotionItem[];
  footprint: (item: MotionItem) => Footprint | null;
  minTop: number;
  maxBottom: number;
  step: number;
};

export const placeItems = ({
  scene,
  items,
  footprint,
  minTop,
  maxBottom,
  step,
}: PlacementRequest): Map<string, number> => {
  const tops = new Map<string, number>();
  for (const item of items) {
    const box = footprint(item);
    if (box === null) {
      continue;
    }
    const slot = requestSlot({
      candidates: verticalCandidates({ ...box, minTop, maxBottom, step }),
      zones: occupiedZones(scene, item.start_frame, item.end_frame),
      purpose: "free",
    });
    if (slot === null) {
      throw new Error(
        `${item.id}: não há lugar livre de rosto e legenda entre ${minTop} e ${maxBottom}`,
      );
    }
    tops.set(item.id, slot.top);
  }
  return tops;
};

export type TimedRect = {
  start_frame: number;
  end_frame: number;
  rect: Rect;
};

export type AccentPlace = {
  left: number;
  top: number;
};

type AccentPlacementRequest = {
  scene: Scene;
  accents: Accent[];
  taken: TimedRect[];
  size: number;
  lefts: number[];
  preferredTop: number;
  minTop: number;
  maxBottom: number;
  step: number;
};

const takenZones = (
  taken: TimedRect[],
  startFrame: number,
  endFrame: number,
): Zone[] =>
  taken
    .filter(
      (entry) => entry.start_frame < endFrame && startFrame < entry.end_frame,
    )
    .map((entry) => ({ kind: "item", rect: entry.rect }));

export const placeAccents = ({
  scene,
  accents,
  taken,
  size,
  lefts,
  preferredTop,
  minTop,
  maxBottom,
  step,
}: AccentPlacementRequest): Map<string, AccentPlace> => {
  const places = new Map<string, AccentPlace>();
  for (const accent of accents) {
    const tops = verticalCandidates({
      left: 0,
      width: size,
      height: size,
      preferredTop,
      minTop,
      maxBottom,
      step,
    });
    const candidates = tops.flatMap((candidate) =>
      lefts.map((left) => ({ ...candidate, left })),
    );
    const slot = requestSlot({
      candidates,
      zones: [
        ...occupiedZones(scene, accent.start_frame, accent.end_frame),
        ...takenZones(taken, accent.start_frame, accent.end_frame),
      ],
      purpose: "free",
    });
    if (slot === null) {
      throw new Error(
        `${accent.id}: não há lugar livre de rosto, legenda e motion para o ícone`,
      );
    }
    places.set(accent.id, { left: slot.left, top: slot.top });
  }
  return places;
};
