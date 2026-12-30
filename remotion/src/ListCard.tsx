import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { colors, fonts } from "./brand-identity";
import { PANEL_HEIGHT_RATIO } from "./broll-plan";
import { safeZone } from "./brand-style";
import { DrawnStroke } from "./DrawnStroke";
import { ListMarker, MotionItem, MotionPart, panelEdges } from "./motion-plan";
import { enterSpring, track } from "./motion/timeline";
import { WipePanel } from "./WipePanel";

const PAST_ITEM_OPACITY = 0.4;
const CHECK_PATH = "M14 54 L40 78 L88 24";
const CHECK_DELAY = 6;
const CHECK_FRAMES = 8;
const HALO_PEAK_FRAMES = 4;
const HALO_FRAMES = 14;
const HALO_BLUR = 18;
const PANEL_PADDING_TOP = 40;
const ROW_RISE_PERCENT = 115;

type ListSizes = {
  number: number;
  text: number;
  check: number;
  rowGap: number;
};

const SPLIT_SIZES: ListSizes = { number: 56, text: 70, check: 56, rowGap: 40 };
const FULL_SIZES: ListSizes = { number: 68, text: 86, check: 68, rowGap: 64 };

const haloStrength = (frame: number, drawnFrame: number): number =>
  track(frame, [
    { frame: drawnFrame, value: 0 },
    { frame: drawnFrame + HALO_PEAK_FRAMES, value: 1 },
    {
      frame: drawnFrame + HALO_FRAMES,
      value: 0,
      easing: Easing.out(Easing.quad),
    },
  ]);

const CheckMark: React.FC<{
  frame: number;
  startFrame: number;
  size: number;
}> = ({ frame, startFrame, size }) => {
  const drawStart = startFrame + CHECK_DELAY;
  const halo = haloStrength(frame, drawStart + CHECK_FRAMES);
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{
        display: "inline-block",
        marginLeft: 18,
        verticalAlign: "-0.12em",
        overflow: "visible",
        filter: `drop-shadow(0 0 ${HALO_BLUR * halo}px ${colors.accent})`,
      }}
    >
      <DrawnStroke
        path={CHECK_PATH}
        progress={interpolate(
          frame,
          [drawStart, drawStart + CHECK_FRAMES],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        )}
        color={colors.text}
        strokeWidth={14}
      />
    </svg>
  );
};

const ListRow: React.FC<{
  part: MotionPart;
  position: number;
  frame: number;
  fps: number;
  isCurrent: boolean;
  marker: ListMarker | undefined;
  sizes: ListSizes;
}> = ({ part, position, frame, fps, isCurrent, marker, sizes }) => {
  const progress = enterSpring(frame, part.start_frame, fps, "default");
  const lastSpace = part.text.lastIndexOf(" ");
  const leadingWords = part.text.slice(0, lastSpace + 1);
  const lastWord = part.text.slice(lastSpace + 1);
  return (
    <div
      style={{
        overflow: "hidden",
        paddingBottom: 8,
        opacity: isCurrent ? 1 : PAST_ITEM_OPACITY,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 20,
          transform: `translateY(${interpolate(progress, [0, 1], [ROW_RISE_PERCENT, 0])}%)`,
        }}
      >
        <span
          style={{
            color: part.accent ? colors.accent : colors.text,
            fontSize: sizes.number,
            minWidth: 80,
            flexShrink: 0,
          }}
        >
          {String(position).padStart(2, "0")}
        </span>
        <span
          style={{ color: colors.text, fontSize: sizes.text, lineHeight: 1.06 }}
        >
          {leadingWords}
          <span style={{ whiteSpace: "nowrap" }}>
            {lastWord}
            {marker === "check" && (
              <CheckMark
                frame={frame}
                startFrame={part.start_frame}
                size={sizes.check}
              />
            )}
          </span>
        </span>
      </div>
    </div>
  );
};

export const ListCard: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + item.start_frame;
  const { fps, height } = useVideoConfig();
  const isFull = item.layout === "full";
  const panelHeight = isFull ? height : height * PANEL_HEIGHT_RATIO;
  const sizes = isFull ? FULL_SIZES : SPLIT_SIZES;
  const { enter, exit } = panelEdges(item, frame, fps, totalFrames);
  const spoken = item.parts.filter((part) => part.start_frame <= frame);
  const current = spoken.at(-1);
  return (
    <WipePanel
      enter={enter}
      exit={exit}
      top={height - panelHeight}
      height={panelHeight}
    >
      <AbsoluteFill
        style={{
          backgroundColor: colors.surface,
          justifyContent: "center",
          paddingTop: isFull ? safeZone.top : PANEL_PADDING_TOP,
          paddingBottom: safeZone.bottom,
          paddingLeft: safeZone.side + 24,
          paddingRight: safeZone.right,
          fontFamily: fonts.title,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: sizes.rowGap,
          }}
        >
          {item.parts.map((part, index) => (
            <ListRow
              key={part.start_frame}
              part={part}
              position={index + 1}
              frame={frame}
              fps={fps}
              isCurrent={part === current}
              marker={item.marker}
              sizes={sizes}
            />
          ))}
        </div>
      </AbsoluteFill>
    </WipePanel>
  );
};
