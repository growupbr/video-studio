import { interpolate, useCurrentFrame } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem, MotionPart } from "./motion-plan";
import { enterProgress, exitProgress } from "./presence";

const HookLine: React.FC<{ part: MotionPart; frame: number }> = ({
  part,
  frame,
}) => {
  const progress = enterProgress(frame, part.start_frame);
  if (progress === 0) {
    return null;
  }
  return (
    <div
      style={{
        alignSelf: "center",
        padding: part.accent ? "10px 30px" : "14px 28px",
        borderRadius: 20,
        backgroundColor: part.accent ? colors.accent : colors.surface,
        color: part.accent ? colors.surface : colors.text,
        fontFamily: fonts.title,
        fontWeight: 700,
        fontSize: part.accent ? 96 : 62,
        whiteSpace: "nowrap",
        lineHeight: 1.05,
        textAlign: "center",
        opacity: progress,
        transform: `translateY(${interpolate(progress, [0, 1], [30, 0])}px) scale(${interpolate(progress, [0, 1], [0.94, 1])})`,
      }}
    >
      {part.text}
    </div>
  );
};

export const HookTitle: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + item.start_frame;
  const exit = exitProgress(frame, item.end_frame, totalFrames);
  return (
    <div
      style={{
        position: "absolute",
        top: safeZone.top + 30,
        left: safeZone.side,
        right: safeZone.side,
        display: "flex",
        flexDirection: "column",
        gap: 18,
        opacity: 1 - exit,
      }}
    >
      {item.parts.map((part) => (
        <HookLine key={part.start_frame} part={part} frame={frame} />
      ))}
    </div>
  );
};
