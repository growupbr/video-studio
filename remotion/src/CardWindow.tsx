import { interpolate, useVideoConfig } from "remotion";
import { colors, fonts } from "./brand-identity";
import { enterSpring } from "./motion/timeline";
import { RevealRow } from "./RevealRow";
import { toneStyle } from "./row-tone";
import { CardShot, TimedRow } from "./screen-plan";

const PADDING = 52;
const TITLE_SIZE = 76;
const BADGE_SIZE = 40;
const ROW_SIZE = 58;
const MARK_SIZE = 24;
const BADGE_POP_FROM = 1.3;

const Badge: React.FC<{ badge: TimedRow; frame: number }> = ({
  badge,
  frame,
}) => {
  const { fps } = useVideoConfig();
  if (frame < badge.frame) {
    return null;
  }
  const progress = enterSpring(frame, badge.frame, fps, "playful");
  return (
    <div
      style={{
        padding: "10px 26px",
        borderRadius: 999,
        backgroundColor: colors.accent,
        color: colors.surface,
        fontFamily: fonts.mono,
        fontWeight: 500,
        fontSize: BADGE_SIZE,
        whiteSpace: "nowrap",
        opacity: Math.min(1, progress * 1.6),
        transform: `scale(${interpolate(progress, [0, 1], [BADGE_POP_FROM, 1])})`,
      }}
    >
      {badge.text}
    </div>
  );
};

export const CardWindow: React.FC<{ shot: CardShot; frame: number }> = ({
  shot,
  frame,
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      padding: PADDING,
      display: "flex",
      flexDirection: "column",
      gap: 28,
      backgroundColor: colors.surface,
      color: colors.text,
    }}
  >
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 20,
        paddingBottom: 26,
        borderBottom: `2px solid ${colors.line}`,
      }}
    >
      <div
        style={{
          fontFamily: fonts.title,
          fontWeight: 700,
          fontSize: TITLE_SIZE,
          lineHeight: 1.1,
        }}
      >
        {shot.title}
      </div>
      {shot.badge !== undefined && <Badge badge={shot.badge} frame={frame} />}
    </div>
    {shot.rows.map((row) => (
      <RevealRow
        key={row.frame}
        frame={frame}
        startFrame={row.frame}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          fontFamily: fonts.caption,
          fontWeight: fonts.captionWeight,
          fontSize: ROW_SIZE,
          ...toneStyle(row.tone),
        }}
      >
        <span
          style={{
            flex: "none",
            width: MARK_SIZE,
            height: MARK_SIZE,
            borderRadius: 4,
            backgroundColor: toneStyle(row.tone).color,
          }}
        />
        {row.text}
      </RevealRow>
    ))}
  </div>
);
