import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem, MotionPart } from "./motion-plan";
import { edges, enterSpring } from "./motion/timeline";

export const CTA_PREFERRED_TOP = 1920 * 0.63;
export const CTA_LEFT = safeZone.side;
export const CTA_MAX_WIDTH = 1080 - safeZone.side - safeZone.right;
const CARD_PADDING_Y = 24;
const PART_GAP = 18;
const LINE_HEIGHT = 1.05;
const ACCENT_FONT_SIZE = 140;
const ACCENT_PADDING_Y = 6;
const TEXT_FONT_SIZE = 64;
const CARD_RISE = 140;
const CARD_SCALE_FROM = 0.86;
const TEXT_RISE = 28;

const partHeight = (part: MotionPart): number =>
  part.accent
    ? ACCENT_FONT_SIZE * LINE_HEIGHT + 2 * ACCENT_PADDING_Y
    : TEXT_FONT_SIZE * LINE_HEIGHT;

export const ctaCardHeight = (parts: MotionPart[]): number =>
  2 * CARD_PADDING_Y +
  parts.reduce((total, part) => total + partHeight(part), 0) +
  PART_GAP * Math.max(parts.length - 1, 0);

export const CtaCard: React.FC<{
  item: MotionItem;
  totalFrames: number;
  top: number;
}> = ({ item, totalFrames, top }) => {
  const frame = useCurrentFrame() + item.start_frame;
  const { fps } = useVideoConfig();
  const card = edges({
    frame,
    fps,
    startFrame: item.start_frame,
    endFrame: item.end_frame,
    totalFrames,
    preset: "playful",
  });
  if (card.enter === 0) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: CTA_LEFT,
        maxWidth: CTA_MAX_WIDTH,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: PART_GAP,
        padding: `${CARD_PADDING_Y}px 38px`,
        borderRadius: 28,
        backgroundColor: colors.surface,
        borderLeft: `10px solid ${colors.accent}`,
        fontFamily: fonts.title,
        fontWeight: 700,
        transformOrigin: "left bottom",
        transform: `translateY(${interpolate(card.enter, [0, 1], [CARD_RISE, 0]) + interpolate(card.exit, [0, 1], [0, CARD_RISE])}px) scale(${interpolate(card.visibility, [0, 1], [CARD_SCALE_FROM, 1])})`,
      }}
    >
      {item.parts.map((part) => {
        const partProgress = enterSpring(
          frame,
          part.start_frame,
          fps,
          "snappy",
        );
        if (partProgress === 0) {
          return null;
        }
        return (
          <span
            key={part.start_frame}
            style={{
              padding: part.accent ? `${ACCENT_PADDING_Y}px 26px` : 0,
              borderRadius: 16,
              backgroundColor: part.accent ? colors.accent : "transparent",
              color: part.accent ? colors.surface : colors.text,
              fontSize: part.accent ? ACCENT_FONT_SIZE : TEXT_FONT_SIZE,
              lineHeight: LINE_HEIGHT,
              display: "inline-block",
              transform: part.accent
                ? `scale(${interpolate(partProgress, [0, 1], [1.3, 1])})`
                : `translateY(${interpolate(partProgress, [0, 1], [TEXT_RISE, 0])}px)`,
            }}
          >
            {part.text}
          </span>
        );
      })}
    </div>
  );
};
