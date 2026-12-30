export const MASCOT_MOTION = {
  stepFrames: 8,
  hop: 0.75,
  blinkEvery: 46,
  blinkFrames: 3,
  blinkOffset: 20,
  airShadow: 0.7,
};

export type LeadingLeg = "outer" | "inner";

export type MascotPose = {
  lift: number;
  leadingLeg: LeadingLeg;
  eyesClosed: boolean;
  shadowScale: number;
};

export const mascotPose = (frame: number): MascotPose => {
  const { stepFrames, hop, blinkEvery, blinkFrames, blinkOffset, airShadow } =
    MASCOT_MOTION;
  const elapsed = Math.max(0, frame);
  const height = Math.sin((Math.PI * (elapsed % stepFrames)) / stepFrames);
  const lift = Math.round(height * hop * 1000) / 1000;
  const step = Math.floor(elapsed / stepFrames);
  const blinkPhase = (elapsed + blinkEvery - blinkOffset) % blinkEvery;
  return {
    lift,
    leadingLeg: step % 2 === 0 ? "outer" : "inner",
    eyesClosed: elapsed >= blinkOffset && blinkPhase < blinkFrames,
    shadowScale: 1 - (1 - airShadow) * (lift / hop),
  };
};
