import { interpolate, spring } from "remotion";
import { timing } from "../brand-style";
import { SpringPreset, springPresets } from "./springs";

export type EdgesInput = {
  frame: number;
  fps: number;
  startFrame: number;
  endFrame: number;
  totalFrames: number;
  preset: SpringPreset;
};

export type Edges = {
  enter: number;
  exit: number;
  visibility: number;
};

export const enterSpring = (
  frame: number,
  startFrame: number,
  fps: number,
  preset: SpringPreset,
): number =>
  spring({ frame, fps, delay: startFrame, config: springPresets[preset] });

export const arrival = (
  frame: number,
  startFrame: number,
  fps: number,
  preset: SpringPreset,
): number =>
  startFrame <= 0 ? 1 : enterSpring(frame, startFrame, fps, preset);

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

export const edges = ({
  frame,
  fps,
  startFrame,
  endFrame,
  totalFrames,
  preset,
}: EdgesInput): Edges => {
  const enter = arrival(frame, startFrame, fps, preset);
  const exit = exitProgress(frame, endFrame, totalFrames);
  return { enter, exit, visibility: enter * (1 - exit) };
};

export type Keyframe = {
  frame: number;
  value: number;
  easing?: (progress: number) => number;
};

export const track = (frame: number, keyframes: Keyframe[]): number => {
  const outOfOrder = keyframes.some(
    (keyframe, index) =>
      index > 0 && keyframe.frame <= keyframes[index - 1].frame,
  );
  if (keyframes.length < 2 || outOfOrder) {
    throw new Error(
      "track: keyframes precisam de 2 ou mais quadros crescentes",
    );
  }
  const endIndex = keyframes.findIndex((keyframe) => keyframe.frame >= frame);
  if (endIndex <= 0) {
    return endIndex === 0
      ? keyframes[0].value
      : keyframes[keyframes.length - 1].value;
  }
  const start = keyframes[endIndex - 1];
  const end = keyframes[endIndex];
  return interpolate(
    frame,
    [start.frame, end.frame],
    [start.value, end.value],
    {
      easing: end.easing,
    },
  );
};

export type SwapWindow = {
  fromFrame: number;
  toFrame: number;
  crossFrames: number;
};

export const swapAlpha = (
  frame: number,
  { fromFrame, toFrame, crossFrames }: SwapWindow,
): number =>
  interpolate(
    frame,
    [fromFrame, fromFrame + crossFrames, toFrame, toFrame + crossFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

export type WipeInset = {
  top: number;
  bottom: number;
};

const clampPercent = (value: number): number =>
  Math.min(Math.max(value, 0), 100);

export const wipeInset = (enter: number, exit: number): WipeInset => ({
  top: clampPercent((1 - enter) * 100),
  bottom: clampPercent(exit * 100),
});
