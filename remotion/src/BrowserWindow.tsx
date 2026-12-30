import { Img, interpolate, staticFile, useVideoConfig } from "remotion";
import { colors } from "./brand-identity";
import { enterSpring } from "./motion/timeline";
import { BrowserShot, Highlight, ShotWindow } from "./screen-plan";
import { cursorPoint, Point, scrollOffset } from "./stage-layout";

const HIGHLIGHT_PAD = 10;
const HIGHLIGHT_BORDER = 5;
const HIGHLIGHT_POP_FROM = 1.12;
const CURSOR_SIZE = 44;
const CURSOR_REST = { x: 0.82, y: 0.12 };

const HighlightBox: React.FC<{
  highlight: Highlight;
  frame: number;
  scale: number;
  offset: number;
}> = ({ highlight, frame, scale, offset }) => {
  const { fps } = useVideoConfig();
  if (frame < highlight.frame) {
    return null;
  }
  const progress = enterSpring(frame, highlight.frame, fps, "snappy");
  return (
    <div
      style={{
        position: "absolute",
        left: highlight.left * scale - HIGHLIGHT_PAD,
        top: highlight.top * scale - offset - HIGHLIGHT_PAD,
        width: highlight.width * scale + HIGHLIGHT_PAD * 2,
        height: highlight.height * scale + HIGHLIGHT_PAD * 2,
        borderRadius: 14,
        border: `${HIGHLIGHT_BORDER}px solid ${colors.accent}`,
        opacity: Math.min(1, progress * 1.6),
        transform: `scale(${interpolate(progress, [0, 1], [HIGHLIGHT_POP_FROM, 1])})`,
      }}
    />
  );
};

const Cursor: React.FC<{ point: Point }> = ({ point }) => (
  <svg
    width={CURSOR_SIZE}
    height={CURSOR_SIZE}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: point.x,
      top: point.y,
      filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.6))",
    }}
  >
    <path
      d="M3 2 L3 19 L8 14.5 L11.5 22 L14.5 20.6 L11 13.4 L18 13.4 Z"
      fill={colors.text}
      stroke={colors.surface}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  </svg>
);

export const BrowserWindow: React.FC<{
  shot: BrowserShot;
  shotSpan: ShotWindow;
  frame: number;
  width: number;
  height: number;
}> = ({ shot, shotSpan, frame, width, height }) => {
  const scale = width / shot.image_width;
  const imageHeight = shot.image_height * scale;
  const slack = Math.max(0, height - imageHeight) / 2;
  const offset =
    scrollOffset(
      frame,
      shotSpan.start_frame,
      shotSpan.end_frame,
      imageHeight - height,
    ) - slack;
  const rest = {
    x: shot.image_width * CURSOR_REST.x,
    y: shot.image_height * CURSOR_REST.y,
  };
  const cursor = cursorPoint(shot.highlights, frame, rest);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        backgroundColor: colors.surface,
      }}
    >
      <Img
        src={staticFile(shot.image)}
        style={{
          position: "absolute",
          left: 0,
          top: -offset,
          width,
          height: imageHeight,
        }}
      />
      {shot.highlights.map((highlight) => (
        <HighlightBox
          key={highlight.frame}
          highlight={highlight}
          frame={frame}
          scale={scale}
          offset={offset}
        />
      ))}
      {shot.highlights.length > 0 && (
        <Cursor point={{ x: cursor.x * scale, y: cursor.y * scale - offset }} />
      )}
    </div>
  );
};
