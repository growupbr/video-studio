import { SpringConfig } from "remotion";

export type SpringPreset = "snappy" | "default" | "heavy" | "playful";

export const springPresets: Record<SpringPreset, SpringConfig> = {
  snappy: { damping: 22, mass: 0.6, stiffness: 260, overshootClamping: false },
  default: { damping: 22, mass: 0.8, stiffness: 200, overshootClamping: false },
  heavy: { damping: 26, mass: 1.2, stiffness: 160, overshootClamping: false },
  playful: { damping: 17, mass: 0.5, stiffness: 260, overshootClamping: false },
};
