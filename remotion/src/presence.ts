import { interpolate } from "remotion";
import { timing } from "./brand-style";

export const enterProgress = (frame: number, startFrame: number): number =>
  interpolate(frame, [startFrame, startFrame + timing.enterFrames], [0, 1], {
    easing: timing.enterEasing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

export const exitProgress = (
  frame: number,
  endFrame: number,
  totalFrames: number,
): number => {
  if (endFrame >= totalFrames) {
    return 0;
  }
  return interpolate(frame, [endFrame - timing.exitFrames, endFrame], [0, 1], {
    easing: timing.exitEasing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};
