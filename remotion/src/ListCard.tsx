import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem, MotionPart } from "./motion-plan";
import { enterProgress, exitProgress } from "./presence";

const PAST_ITEM_OPACITY = 0.4;

const ListRow: React.FC<{
  part: MotionPart;
  position: number;
  frame: number;
  isCurrent: boolean;
}> = ({ part, position, frame, isCurrent }) => {
  const progress = enterProgress(frame, part.start_frame);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: 28,
        opacity: progress * (isCurrent ? 1 : PAST_ITEM_OPACITY),
        transform: `translateY(${interpolate(progress, [0, 1], [40, 0])}px)`,
      }}
    >
      <span style={{ color: colors.accent, fontSize: 60, minWidth: 84 }}>
        {String(position).padStart(2, "0")}
      </span>
      <span style={{ color: colors.text, fontSize: 74, lineHeight: 1.08 }}>
        {part.text}
      </span>
    </div>
  );
};

export const ListCard: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + item.start_frame;
  const visibility =
    enterProgress(frame, item.start_frame) *
    (1 - exitProgress(frame, item.end_frame, totalFrames));
  const spoken = item.parts.filter((part) => part.start_frame <= frame);
  const current = spoken.at(-1);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.surface,
        opacity: visibility,
        justifyContent: "center",
        paddingTop: safeZone.top,
        paddingBottom: safeZone.bottom,
        paddingLeft: safeZone.side + 24,
        paddingRight: safeZone.right,
        fontFamily: fonts.title,
        fontWeight: 700,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
        {item.parts.map((part, index) => (
          <ListRow
            key={part.start_frame}
            part={part}
            position={index + 1}
            frame={frame}
            isCurrent={part === current}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
