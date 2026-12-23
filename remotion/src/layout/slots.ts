import { intersects, Rect } from "./geometry";
import { Zone } from "./zones";

export type SlotPurpose = "free" | "focus";

type VerticalCandidatesRequest = {
  left: number;
  width: number;
  height: number;
  preferredTop: number;
  minTop: number;
  maxBottom: number;
  step: number;
};

export const verticalCandidates = ({
  left,
  width,
  height,
  preferredTop,
  minTop,
  maxBottom,
  step,
}: VerticalCandidatesRequest): Rect[] => {
  const maxTop = maxBottom - height;
  if (maxTop < minTop) {
    return [];
  }
  const start = Math.min(Math.max(preferredTop, minTop), maxTop);
  const tops = [start];
  for (
    let distance = step;
    start - distance >= minTop || start + distance <= maxTop;
    distance += step
  ) {
    if (start - distance >= minTop) {
      tops.push(start - distance);
    }
    if (start + distance <= maxTop) {
      tops.push(start + distance);
    }
  }
  return tops.map((top) => ({ left, top, width, height }));
};

type SlotRequest = {
  candidates: Rect[];
  zones: Zone[];
  purpose: SlotPurpose;
};

export const requestSlot = ({
  candidates,
  zones,
  purpose,
}: SlotRequest): Rect | null => {
  const blocking = zones.filter(
    (zone) => purpose === "free" || zone.kind === "face",
  );
  return (
    candidates.find((candidate) =>
      blocking.every((zone) => !intersects(candidate, zone.rect)),
    ) ?? null
  );
};
