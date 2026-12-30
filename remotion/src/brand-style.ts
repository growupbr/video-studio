import { Easing } from "remotion";

export const timing = {
  exitFrames: 5,
  exitEasing: Easing.in(Easing.quad),
};

export const safeZone = {
  top: 1920 * 0.14,
  bottom: 1920 * 0.2,
  side: 72,
  right: 150,
};

export const captionStyle = {
  centerY: 1344,
  fontSize: 66,
  lineHeight: 1.15,
  maxLines: 2,
  side: safeZone.right,
};
