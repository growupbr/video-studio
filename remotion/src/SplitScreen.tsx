import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { activeBrollItem, BrollItem, BrollPlan } from "./broll-plan";
import { cameraFrameAt, CameraPlan } from "./camera-plan";
import { enterProgress, exitProgress } from "./presence";

const PANEL_HEIGHT_RATIO = 0.5;

type SplitScreenProps = {
  plan: BrollPlan | null;
  camera: CameraPlan | null;
  children: React.ReactNode;
};

const itemPresence = (
  items: BrollItem[],
  index: number,
  frame: number,
  totalFrames: number,
): number => {
  const item = items[index];
  const joinsPrevious =
    index > 0 && items[index - 1].end_frame === item.start_frame;
  const joinsNext =
    index < items.length - 1 && items[index + 1].start_frame === item.end_frame;
  const entered = joinsPrevious ? 1 : enterProgress(frame, item.start_frame);
  const exited = joinsNext
    ? 0
    : exitProgress(frame, item.end_frame, totalFrames);
  return entered * (1 - exited);
};

const splitPresence = (
  plan: BrollPlan,
  frame: number,
  totalFrames: number,
): number => {
  const active = activeBrollItem(plan, frame);
  if (active === null || active.layout !== "split") {
    return 0;
  }
  return itemPresence(
    plan.items,
    plan.items.indexOf(active),
    frame,
    totalFrames,
  );
};

const faceCenterY = (
  plan: BrollPlan,
  camera: CameraPlan | null,
  frame: number,
  height: number,
): number => {
  const faceY = plan.person_face_y * height;
  if (camera === null) {
    return faceY;
  }
  const cameraFrame = cameraFrameAt(camera, frame);
  return (
    (faceY - height / 2) * cameraFrame.scale +
    height / 2 +
    cameraFrame.y * height
  );
};

export const SplitScreen: React.FC<SplitScreenProps> = ({
  plan,
  camera,
  children,
}) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  if (plan === null) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const splitHeight = height * PANEL_HEIGHT_RATIO;
  const personShift =
    (splitHeight / 2 - faceCenterY(plan, camera, frame, height)) *
    splitPresence(plan, frame, plan.duration_frames);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateY(${personShift}px)` }}>
        {children}
      </AbsoluteFill>
      {plan.items.map((item, index) => {
        const panelHeight = item.layout === "full" ? height : splitHeight;
        const presence = itemPresence(
          plan.items,
          index,
          frame,
          plan.duration_frames,
        );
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
                top: height - panelHeight * presence,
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
