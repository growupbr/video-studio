import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem, MotionPart } from "./motion-plan";
import { enterSpring, exitProgress } from "./motion/timeline";

export const HOOK_PREFERRED_TOP = safeZone.top + 30;
export const HOOK_LEFT = safeZone.side;
export const HOOK_WIDTH = 1080 - 2 * safeZone.side;
const LINE_GAP = 18;
const LINE_HEIGHT = 1.05;
const ACCENT_FONT_SIZE = 96;
const ACCENT_PADDING_Y = 10;
const TEXT_FONT_SIZE = 62;
const TEXT_PADDING_Y = 14;

const lineHeight = (part: MotionPart): number =>
  part.accent
    ? ACCENT_FONT_SIZE * LINE_HEIGHT + 2 * ACCENT_PADDING_Y
    : TEXT_FONT_SIZE * LINE_HEIGHT + 2 * TEXT_PADDING_Y;

export const hookTitleHeight = (parts: MotionPart[]): number =>
  parts.reduce((total, part) => total + lineHeight(part), 0) +
  LINE_GAP * Math.max(parts.length - 1, 0);

const HookLine: React.FC<{ part: MotionPart; frame: number; fps: number }> = ({
  part,
  frame,
  fps,
}) => {
  const progress = enterSpring(frame, part.start_frame, fps, "default");
  if (progress === 0) {
    return null;
  }
  return (
    <div
      style={{
        alignSelf: "center",
        padding: part.accent
          ? `${ACCENT_PADDING_Y}px 30px`
          : `${TEXT_PADDING_Y}px 28px`,
        borderRadius: 20,
        backgroundColor: part.accent ? colors.accent : colors.surface,
        color: part.accent ? colors.surface : colors.text,
        fontFamily: fonts.title,
        fontWeight: 700,
        fontSize: part.accent ? ACCENT_FONT_SIZE : TEXT_FONT_SIZE,
        whiteSpace: "nowrap",
        lineHeight: LINE_HEIGHT,
        textAlign: "center",
        opacity: Math.min(progress, 1),
        transform: `translateY(${interpolate(progress, [0, 1], [30, 0])}px) scale(${interpolate(progress, [0, 1], [0.94, 1])})`,
      }}
    >
      {part.text}
    </div>
  );
};

export const HookTitle: React.FC<{
  item: MotionItem;
  totalFrames: number;
  top: number;
}> = ({ item, totalFrames, top }) => {
  const frame = useCurrentFrame() + item.start_frame;
  const { fps } = useVideoConfig();
  const exit = exitProgress(frame, item.end_frame, totalFrames);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: HOOK_LEFT,
        width: HOOK_WIDTH,
        display: "flex",
        flexDirection: "column",
        gap: LINE_GAP,
        opacity: 1 - exit,
      }}
    >
      {item.parts.map((part) => (
        <HookLine key={part.start_frame} part={part} frame={frame} fps={fps} />
      ))}
    </div>
  );
};
