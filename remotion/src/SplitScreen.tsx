import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BrollPlan, PANEL_HEIGHT_RATIO, personShiftAt } from "./broll-plan";
import { CameraPlan } from "./camera-plan";
import { MotionItem, panelPresenceAt } from "./motion-plan";

type SplitScreenProps = {
  plan: BrollPlan | null;
  camera: CameraPlan | null;
  panels: readonly MotionItem[];
  totalFrames: number;
  children: React.ReactNode;
};

export const SplitScreen: React.FC<SplitScreenProps> = ({
  plan,
  camera,
  panels,
  totalFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  if (plan === null) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const splitHeight = height * PANEL_HEIGHT_RATIO;
  const personShift = personShiftAt(
    plan,
    camera,
    frame,
    height,
    panelPresenceAt(panels, frame, fps, totalFrames),
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${personShift}px)` }}>
        {children}
      </AbsoluteFill>
      {plan.items.map((item) => {
        const panelHeight = item.layout === "full" ? height : splitHeight;
        return (
          <Sequence
            key={item.id}
            name={item.id}
            from={item.start_frame}
            durationInFrames={item.end_frame - item.start_frame}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: height - panelHeight,
                height: panelHeight,
                overflow: "hidden",
                backgroundColor: "black",
              }}
            >
              <Video
                src={staticFile(item.src)}
                trimBefore={item.trim_before_frames}
                muted
                objectFit="cover"
                style={{ width: "100%", height: "100%" }}
              />
            </div>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
