import { interpolate, useVideoConfig } from "remotion";
import { enterSpring } from "./motion/timeline";

const ROW_SLIDE = 36;

export const RevealRow: React.FC<{
  frame: number;
  startFrame: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, startFrame, style, children }) => {
  const { fps } = useVideoConfig();
  if (frame < startFrame) {
    return null;
  }
  const progress = enterSpring(frame, startFrame, fps, "snappy");
  return (
    <div
      style={{
        ...style,
        opacity: Math.min(1, progress * 1.6),
        transform: `translateX(${interpolate(progress, [0, 1], [-ROW_SLIDE, 0])}px)`,
      }}
    >
      {children}
    </div>
  );
};
