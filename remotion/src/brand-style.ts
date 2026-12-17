import { Easing } from "remotion";

export const timing = {
  enterFrames: 7,
  exitFrames: 5,
  enterEasing: Easing.out(Easing.cubic),
  exitEasing: Easing.in(Easing.quad),
};

export const safeZone = {
  top: 1920 * 0.14,
  bottom: 1920 * 0.2,
  side: 72,
  right: 150,
};
