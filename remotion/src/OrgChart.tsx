import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { colors, fonts } from "./brand-identity";
import { safeZone } from "./brand-style";
import { MotionItem, MotionPart, panelEdges } from "./motion-plan";
import { enterSpring } from "./motion/timeline";
import { NodeBox, orgChartLayout } from "./org-chart-layout";
import { PixelMascot } from "./PixelMascot";
import { WipePanel } from "./WipePanel";

const ROOT_LEFT = safeZone.side + 24;
const ROOT_FONT_SIZE = 72;
const CHILD_FONT_SIZE = 54;
const TRUNK_X = ROOT_LEFT + 56;
const CHILD_LEFT = TRUNK_X + 110;
const LINE_WIDTH = 6;
const NODE_SLIDE = 48;
const MASCOT_CELL = 12;
const MASCOT_GAP = 36;

const nodeMiddle = (box: NodeBox): number => box.top + box.height / 2;

const RootNode: React.FC<{
  part: MotionPart;
  box: NodeBox;
  progress: number;
  mascot: React.ReactNode;
}> = ({ part, box, progress, mascot }) => (
  <div
    style={{
      position: "absolute",
      left: ROOT_LEFT,
      top: box.top,
      height: box.height,
      display: "flex",
      alignItems: "center",
      gap: MASCOT_GAP,
    }}
  >
    <div
      style={{
        height: box.height,
        display: "flex",
        alignItems: "center",
        padding: "0 40px",
        borderRadius: box.height / 2,
        backgroundColor: colors.accent,
        color: colors.text,
        fontSize: ROOT_FONT_SIZE,
        opacity: progress,
        transform: `scale(${interpolate(progress, [0, 1], [0.8, 1])})`,
        transformOrigin: "left center",
      }}
    >
      {part.text}
    </div>
    {mascot}
  </div>
);

const ChildNode: React.FC<{
  part: MotionPart;
  box: NodeBox;
  progress: number;
}> = ({ part, box, progress }) => {
  const tone = part.accent ? colors.accent : colors.text;
  const middle = nodeMiddle(box);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: TRUNK_X,
          top: middle - LINE_WIDTH / 2,
          width: CHILD_LEFT - TRUNK_X,
          height: LINE_WIDTH,
          backgroundColor: colors.muted,
          transform: `scaleX(${progress})`,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: CHILD_LEFT,
          top: box.top,
          height: box.height,
          display: "flex",
          alignItems: "center",
          padding: "0 32px",
          borderRadius: box.height / 2,
          border: `4px solid ${tone}`,
          color: tone,
          fontSize: CHILD_FONT_SIZE,
          whiteSpace: "nowrap",
          opacity: progress,
          transform: `translateX(${interpolate(progress, [0, 1], [-NODE_SLIDE, 0])}px)`,
        }}
      >
        {part.text}
      </div>
    </>
  );
};

export const OrgChart: React.FC<{ item: MotionItem; totalFrames: number }> = ({
  item,
  totalFrames,
}) => {
  const frame = useCurrentFrame() + item.start_frame;
  const { fps, height } = useVideoConfig();
  const { enter, exit } = panelEdges(item, frame, fps, totalFrames);
  const [root, ...children] = item.parts;
  if (root === undefined) {
    throw new Error(`${item.id}: o organograma precisa de uma raiz`);
  }
  const layout = orgChartLayout(children.length);
  const progressOf = (part: MotionPart): number =>
    enterSpring(frame, part.start_frame, fps, "default");
  const childProgress = children.map(progressOf);
  const mascotFrame = item.mascot_frame;
  const mascot =
    mascotFrame === undefined || frame < mascotFrame ? null : (
      <PixelMascot
        frame={frame - mascotFrame}
        arrival={enterSpring(frame, mascotFrame, fps, "playful")}
        cell={MASCOT_CELL}
      />
    );
  const trunkBottom = layout.children.reduce((bottom, box, index) => {
    const previous =
      index === 0 ? layout.trunk.top : nodeMiddle(layout.children[index - 1]);
    return bottom + childProgress[index] * (nodeMiddle(box) - previous);
  }, layout.trunk.top);
  return (
    <WipePanel enter={enter} exit={exit} top={0} height={height}>
      <AbsoluteFill
        style={{
          backgroundColor: colors.surface,
          fontFamily: fonts.title,
          fontWeight: 700,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: TRUNK_X - LINE_WIDTH / 2,
            top: layout.trunk.top,
            width: LINE_WIDTH,
            height: trunkBottom - layout.trunk.top,
            backgroundColor: colors.muted,
          }}
        />
        <RootNode
          part={root}
          box={layout.root}
          progress={progressOf(root)}
          mascot={mascot}
        />
        {children.map((part, index) => (
          <ChildNode
            key={part.start_frame}
            part={part}
            box={layout.children[index]}
            progress={childProgress[index]}
          />
        ))}
      </AbsoluteFill>
    </WipePanel>
  );
};
