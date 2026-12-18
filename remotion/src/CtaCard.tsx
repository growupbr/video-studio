import { interpolate, useCurrentFrame } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem } from "./motion-plan";
import { enterProgress, exitProgress } from "./presence";

const CTA_TOP = 1920 * 0.66;

export const CtaCard: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + item.start_frame;
  const progress = enterProgress(frame, item.start_frame);
  const exit = exitProgress(frame, item.end_frame, totalFrames);
  return (
    <div
      style={{
        position: "absolute",
        top: CTA_TOP,
        left: safeZone.side,
        maxWidth: 1080 - safeZone.side - safeZone.right - 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 18,
        padding: "30px 38px",
        borderRadius: 28,
        backgroundColor: colors.surface,
        borderLeft: `10px solid ${colors.accent}`,
        fontFamily: fonts.title,
        fontWeight: 700,
        opacity: progress * (1 - exit),
        transform: `translateX(${interpolate(progress, [0, 1], [-80, 0])}px)`,
      }}
    >
      {item.parts.map((part) => {
        const partProgress = enterProgress(frame, part.start_frame);
        if (partProgress === 0) {
          return null;
        }
        return (
          <span
            key={part.start_frame}
            style={{
              padding: part.accent ? "4px 26px" : 0,
              borderRadius: 16,
              backgroundColor: part.accent ? colors.accent : "transparent",
              color: part.accent ? colors.surface : colors.text,
              fontSize: part.accent ? 96 : 58,
              lineHeight: 1.05,
              opacity: partProgress,
              transform: `scale(${interpolate(partProgress, [0, 1], [part.accent ? 1.2 : 0.96, 1])})`,
            }}
          >
            {part.text}
          </span>
        );
      })}
    </div>
  );
};
