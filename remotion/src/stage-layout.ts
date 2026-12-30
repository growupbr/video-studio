import { Easing, interpolate } from "remotion";
import { captionStyle } from "./brand-style";
import { Highlight } from "./screen-plan";

export type Point = { x: number; y: number };

export type Inset = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type PresenterFrame = {
  scale: number;
  translateX: number;
  translateY: number;
  inset: Inset;
  radius: number;
};

export const stageLayout = {
  width: 1080,
  height: 1920,
  tracker: { left: 72, top: 280, width: 936, height: 76 },
  window: { left: 72, top: 384, width: 936, height: 680, bar: 56 },
  captionCenterY: 1160,
  card: { left: 290, top: 1262, width: 500, height: 290, radius: 32 },
  focus: { x: 540, y: 690 },
  presenterScale: 0.55,
};

const CURSOR_TRAVEL_FRAMES = 12;
const SCROLL_HOLD_START = 0.25;
const SCROLL_HOLD_END = 0.1;

export const presenterFrame = (presence: number): PresenterFrame => {
  const { card, focus, width, height, presenterScale } = stageLayout;
  const scale = 1 + (presenterScale - 1) * presence;
  const target = {
    x: focus.x + presence * (card.left + card.width / 2 - focus.x),
    y: focus.y + presence * (card.top + card.height / 2 - focus.y),
  };
  return {
    scale,
    translateX: target.x - scale * focus.x,
    translateY: target.y - scale * focus.y,
    inset: {
      top: presence * card.top,
      right: presence * (width - card.left - card.width),
      bottom: presence * (height - card.top - card.height),
      left: presence * card.left,
    },
    radius: presence * card.radius,
  };
};

export const captionCenterY = (presence: number): number =>
  interpolate(
    presence,
    [0, 1],
    [captionStyle.centerY, stageLayout.captionCenterY],
  );

export const typedLength = (
  text: string,
  frame: number,
  startFrame: number,
  charsPerFrame: number,
): number =>
  Math.min(
    text.length,
    Math.max(0, Math.floor((frame - startFrame) * charsPerFrame)),
  );

export const scrollOffset = (
  frame: number,
  startFrame: number,
  endFrame: number,
  overflow: number,
): number => {
  if (overflow <= 0) {
    return 0;
  }
  const span = endFrame - startFrame;
  return interpolate(
    frame,
    [startFrame + span * SCROLL_HOLD_START, endFrame - span * SCROLL_HOLD_END],
    [0, overflow],
    {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
};

const highlightCenter = (highlight: Highlight): Point => ({
  x: highlight.left + highlight.width / 2,
  y: highlight.top + highlight.height / 2,
});

export const cursorPoint = (
  highlights: readonly Highlight[],
  frame: number,
  rest: Point,
): Point => {
  let position = rest;
  for (const highlight of highlights) {
    const target = highlightCenter(highlight);
    if (frame >= highlight.frame) {
      position = target;
      continue;
    }
    const departure = highlight.frame - CURSOR_TRAVEL_FRAMES;
    if (frame <= departure) {
      return position;
    }
    const travel = interpolate(frame, [departure, highlight.frame], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
    });
    return {
      x: position.x + travel * (target.x - position.x),
      y: position.y + travel * (target.y - position.y),
    };
  }
  return position;
};
